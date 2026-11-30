import type { AlignRange, AlignResult, AudioAnalysis, LyricLine, Project } from '../types'
import { clamp } from './utils'
import { getLyricLines, getTimedLyricLines, isLyricLine } from './lyrics'

type AnchorKind = 'phrase' | 'vocal' | 'onset'

interface Anchor {
  time: number
  strength: number
  kind: AnchorKind
}

interface Block {
  lines: LyricLine[]
  weight: number
  signature: string
  start: number
  end: number
}

interface Placement {
  time: number
  confidence: number
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

function lineWeight(line: LyricLine): number {
  const cleaned = line.text.replace(/[\s，。！？、,.!?…—·：:；;'"“”‘’()（）]/g, '')
  const characters = Array.from(cleaned).length
  const punctuationPause = /[，。！？…—]$/.test(line.text.trim()) ? 1.4 : 0
  const breathing = /\s/.test(line.text.trim()) ? 0.8 : 0
  return Math.max(3.5, characters + punctuationPause + breathing)
}

function blendedWeights(lines: LyricLine[], globalAverage?: number): number[] {
  const raw = lines.map(lineWeight)
  const average =
    globalAverage ?? raw.reduce((sum, value) => sum + value, 0) / Math.max(1, raw.length)
  return raw.map((weight) => average * 0.7 + weight * 0.3)
}

function activityAt(analysis: AudioAnalysis, time: number): number {
  const activity = analysis.vocalActivity
  if (!activity || activity.length === 0) return 0
  const rate = analysis.frameRate
  const start = Math.max(0, Math.floor((time - 0.12) * rate))
  const end = Math.min(activity.length - 1, Math.ceil((time + 0.48) * rate))
  if (end < start) return 0
  let max = 0
  let sum = 0
  let count = 0
  for (let i = start; i <= end; i += 1) {
    max = Math.max(max, activity[i])
    sum += activity[i]
    count += 1
  }
  return clamp(max * 0.62 + (sum / Math.max(1, count)) * 0.38, 0, 1)
}

/** Vocal-band flux peaks, used as softer anchors for quiet singing. */
function deriveVocalOnsets(analysis: AudioAnalysis): Anchor[] {
  const flux = analysis.vocalFlux
  if (!flux || flux.length === 0) return []
  const rate = analysis.frameRate
  const minGap = Math.max(4, Math.round(rate * 0.13))
  const look = Math.max(4, Math.round(rate * 0.65))
  const anchors: Anchor[] = []
  let last = -Infinity
  let lastStrength = 0

  for (let i = 2; i < flux.length - 2; i += 1) {
    const value = flux[i]
    if (value < 0.08) continue
    if (value < flux[i - 1] || value < flux[i + 1] || value < flux[i - 2] * 0.86) continue
    let mean = 0
    let count = 0
    for (let j = Math.max(0, i - look); j <= Math.min(flux.length - 1, i + look); j += 1) {
      mean += flux[j]
      count += 1
    }
    mean /= Math.max(1, count)
    let variance = 0
    for (let j = Math.max(0, i - look); j <= Math.min(flux.length - 1, i + look); j += 1) {
      const diff = flux[j] - mean
      variance += diff * diff
    }
    const std = Math.sqrt(variance / Math.max(1, count))
    if (value < mean + std * 0.45) continue
    const time = i / rate
    if (i - last < minGap) {
      if (value > lastStrength) {
        anchors.pop()
        anchors.push({ time, strength: Math.min(1, value), kind: 'vocal' })
        last = i
        lastStrength = value
      }
      continue
    }
    anchors.push({ time, strength: Math.min(1, value), kind: 'vocal' })
    last = i
    lastStrength = value
  }
  return anchors
}

interface Phrase {
  start: number
  end: number
  strength: number
}

/** Detect sustained vocal-band phrases. They act as section-start anchors. */
function detectPhrases(analysis: AudioAnalysis): Phrase[] {
  const activity = analysis.vocalActivity
  if (!activity || activity.length === 0) return []
  const rate = analysis.frameRate
  const threshold = 0.26
  const minFrames = Math.max(4, Math.round(rate * 0.5))
  const mergeFrames = Math.max(3, Math.round(rate * 0.28))
  const raw: Array<{ start: number; end: number; strength: number }> = []
  let activeStart = -1

  for (let i = 0; i < activity.length; i += 1) {
    if (activity[i] >= threshold) {
      if (activeStart < 0) activeStart = i
    } else if (activeStart >= 0 && activity[i] < threshold - 0.06) {
      if (i - activeStart >= minFrames) {
        let peak = 0
        let sum = 0
        for (let j = activeStart; j < i; j += 1) {
          peak = Math.max(peak, activity[j])
          sum += activity[j]
        }
        raw.push({
          start: activeStart / rate,
          end: i / rate,
          strength: clamp(peak * 0.55 + (sum / Math.max(1, i - activeStart)) * 0.45, 0, 1),
        })
      }
      activeStart = -1
    }
  }
  if (activeStart >= 0 && activity.length - activeStart >= minFrames) {
    let peak = 0
    let sum = 0
    for (let j = activeStart; j < activity.length; j += 1) {
      peak = Math.max(peak, activity[j])
      sum += activity[j]
    }
    raw.push({
      start: activeStart / rate,
      end: analysis.duration,
      strength: clamp(peak * 0.55 + (sum / Math.max(1, activity.length - activeStart)) * 0.45, 0, 1),
    })
  }

  const merged: Phrase[] = []
  for (const phrase of raw) {
    const previous = merged[merged.length - 1]
    if (previous && phrase.start - previous.end <= mergeFrames / rate) {
      previous.end = phrase.end
      previous.strength = Math.max(previous.strength, phrase.strength)
    } else {
      merged.push({ ...phrase })
    }
  }
  return merged
}

function buildAnchors(analysis: AudioAnalysis): Anchor[] {
  const phrases = detectPhrases(analysis)
  const anchors: Anchor[] = [
    ...phrases.map((phrase) => ({
      time: phrase.start,
      strength: clamp(0.62 + phrase.strength * 0.38, 0, 1),
      kind: 'phrase' as const,
    })),
    ...deriveVocalOnsets(analysis),
    ...analysis.onsets.map((onset) => ({
      time: onset.time,
      strength: Math.min(1, onset.strength * 0.9),
      kind: 'onset' as const,
    })),
  ]

  anchors.sort((a, b) => a.time - b.time)
  const deduped: Anchor[] = []
  for (const anchor of anchors) {
    const previous = deduped[deduped.length - 1]
    if (previous && anchor.time - previous.time < 0.065) {
      const previousRank = previous.strength + (previous.kind === 'phrase' ? 0.2 : previous.kind === 'vocal' ? 0.1 : 0)
      const anchorRank = anchor.strength + (anchor.kind === 'phrase' ? 0.2 : anchor.kind === 'vocal' ? 0.1 : 0)
      if (anchorRank > previousRank) deduped[deduped.length - 1] = anchor
      continue
    }
    deduped.push(anchor)
  }
  return deduped
}

function anchorBonus(kind: AnchorKind): number {
  if (kind === 'phrase') return 0.19
  if (kind === 'vocal') return 0.1
  return 0
}

function chooseAnchor(
  target: number,
  lower: number,
  upper: number,
  anchors: Anchor[],
  used: Set<number>,
  radius: number,
  analysis: AudioAnalysis,
): Anchor | null {
  let best: Anchor | null = null
  let bestScore = -Infinity
  for (const anchor of anchors) {
    if (anchor.time < lower || anchor.time > upper) continue
    const distance = Math.abs(anchor.time - target)
    if (distance > radius) continue
    const reusePenalty = used.has(Math.round(anchor.time * 1000)) ? 0.9 : 0
    const score =
      (1 - distance / Math.max(0.1, radius)) * 0.45 +
      anchor.strength * 0.36 +
      anchorBonus(anchor.kind) +
      activityAt(analysis, anchor.time) * 0.18 -
      reusePenalty
    if (score > bestScore) {
      best = anchor
      bestScore = score
    }
  }
  return best
}

function confidenceFor(
  time: number,
  target: number,
  radius: number,
  anchor: Anchor | null,
  analysis: AudioAnalysis,
  extra = 0,
): number {
  const support = activityAt(analysis, time)
  const distanceScore = 1 - Math.min(1, Math.abs(time - target) / Math.max(0.1, radius))
  const anchorScore = anchor?.strength ?? 0
  const bonus = anchor ? anchorBonus(anchor.kind) : 0
  return clamp(0.4 + support * 0.24 + anchorScore * 0.18 + distanceScore * 0.12 + bonus + extra, 0.36, 0.98)
}

function normalizeSignature(lines: LyricLine[]): string {
  return lines
    .map((line) => line.text.replace(/[\s，。！？、,.!?…—·：:；;'"“”‘’()（）]/g, ''))
    .join('|')
}

function buildBlocks(lines: LyricLine[], globalAverage?: number): Block[] {
  const blocks: Block[] = []
  let current: LyricLine[] = []
  const push = () => {
    if (current.length === 0) return
    const weights = blendedWeights(current, globalAverage)
    blocks.push({
      lines: current,
      weight: weights.reduce((sum, value) => sum + value, 0),
      signature: normalizeSignature(current),
      start: 0,
      end: 0,
    })
    current = []
  }
  for (const line of lines) {
    if (line.kind === 'lyric') current.push(line)
    else push()
  }
  push()
  return blocks
}

function estimateStartFromStructure(project: Project, analysis: AudioAnalysis, start: number, end: number): number {
  const lyricLines = getLyricLines(project.lyrics)
  if (lyricLines.length === 0) return start
  const blocks = buildBlocks(project.lyrics)
  if (blocks.length <= 1) return start

  const firstSection = project.lyrics.find((line) => line.kind === 'section' && line.text.trim())
  const firstLyricIndex = project.lyrics.findIndex(isLyricLine)
  if (
    firstSection &&
    firstLyricIndex > 0 &&
    /intro|前奏|序曲/i.test(firstSection.text) &&
    project.lyrics
      .slice(0, firstLyricIndex)
      .every((line) => line.kind !== 'lyric')
  ) {
    // A named intro before the first lyric is a strong hint that the first
    // sung line is not at the very beginning. Pull the start to the first
    // sustained phrase after the detected activity onset when possible.
    const phrases = detectPhrases(analysis)
    const candidate = phrases.find((phrase) => phrase.start > start + 1.2 && phrase.start < end - 2)
    const maxIntro = Math.min(end - start, analysis.duration * 0.35)
    if (candidate && candidate.start - start <= maxIntro) {
      return Math.max(start, candidate.start - 0.15)
    }
  }
  return start
}

/**
 * TinyAlign 2: section-aware, vocal-band-aware alignment.
 *
 * The model aligns only lyric rows. [section] annotations and blank spacers
 * are structural separators, not sung lines. Lyric blocks are anchored on
 * vocal-band phrase starts, then line starts are distributed by text weight
 * and snapped to nearby vocal/full-spectrum onsets. Repeated blocks reuse the
 * first block's internal rhythm.
 */
export function alignLyrics(
  project: Project,
  analysis: AudioAnalysis,
  range: AlignRange,
  preserveTimed: boolean,
): AlignResult {
  const start = clamp(range.start, 0, Math.max(0, analysis.duration - 0.5))
  const end = clamp(range.end, start + 0.5, analysis.duration)
  const allLines = project.lyrics.map((line) => ({ ...line }))
  const lyricLines = allLines.filter(isLyricLine)
  const results = new Map<string, Placement>()
  const used = new Set<number>()
  const anchors = buildAnchors(analysis)
  const globalAverageWeight =
    lyricLines.reduce((sum, line) => sum + lineWeight(line), 0) / Math.max(1, lyricLines.length)

  if (lyricLines.length === 0) {
    return {
      lyrics: allLines,
      averageConfidence: 0,
      alignedCount: 0,
      usedOnsets: 0,
    }
  }

  const setPlacement = (line: LyricLine, placement: Placement) => {
    results.set(line.id, placement)
  }

  const placeGroup = (
    group: LyricLine[],
    lower: number,
    upper: number,
    lockedStart: number | null = null,
    copiedRelative: number[] | null = null,
    copiedConfidence: number | null = null,
  ) => {
    if (group.length === 0) return
    const groupLower = clamp(lower, 0, end)
    const groupUpper = clamp(Math.max(groupLower + 0.2, upper), groupLower + 0.2, end)
    const span = Math.max(0.3, groupUpper - groupLower)

    if (copiedRelative && lockedStart != null) {
      const baseConfidence = copiedConfidence ?? 0.72
      group.forEach((line, index) => {
        const time = clamp(lockedStart + (copiedRelative[index] ?? 0), 0, end)
        setPlacement(line, {
          time: Number(time.toFixed(3)),
          confidence: clamp(baseConfidence + 0.04, 0.5, 0.98),
        })
      })
      return
    }

    const weights = blendedWeights(group, globalAverageWeight)
    const totalWeight = weights.reduce((sum, value) => sum + value, 0)
    const minimumGap = Math.min(0.82, Math.max(0.2, (span / group.length) * 0.28))
    let previous = groupLower - minimumGap
    let accumulated = 0

    group.forEach((line, index) => {
      const target =
        index === 0 && lockedStart != null
          ? lockedStart
          : groupLower + (accumulated / Math.max(0.001, totalWeight)) * span
      const nextTarget =
        groupLower + ((accumulated + weights[index]) / Math.max(0.001, totalWeight)) * span
      accumulated += weights[index]

      const radius = Math.min(1.05, Math.max(0.32, span / Math.max(1, group.length) * 0.34))
      const lowerBound = Math.max(groupLower, previous + minimumGap)
      const upperBound = Math.min(
        groupUpper - 0.04,
        Math.max(lowerBound + 0.04, nextTarget - 0.06),
      )
      const anchor =
        index === 0 && lockedStart != null
          ? chooseAnchor(lockedStart, lowerBound, upperBound, anchors, used, Math.max(radius, 0.5), analysis)
          : chooseAnchor(target, lowerBound, upperBound, anchors, used, radius, analysis)
      const time = anchor
        ? anchor.time
        : clamp(index === 0 && lockedStart != null ? lockedStart : target, lowerBound, upperBound)
      const safeTime = Math.max(time, previous + minimumGap)
      if (anchor) used.add(Math.round(anchor.time * 1000))
      const confidence = confidenceFor(safeTime, target, radius, anchor, analysis)
      setPlacement(line, { time: Number(safeTime.toFixed(3)), confidence })
      previous = safeTime
    })
  }

  if (!preserveTimed) {
    const blocks = buildBlocks(project.lyrics, globalAverageWeight)
    const totalBlockWeight = blocks.reduce((sum, block) => sum + block.weight, 0)
    const structureStart = start
    const span = Math.max(0.5, end - structureStart)
    let cumulative = 0

    blocks.forEach((block, index) => {
      const predicted =
        index === 0
          ? structureStart
          : structureStart + (cumulative / Math.max(0.001, totalBlockWeight)) * span
      cumulative += block.weight
      const prevStart = index > 0 ? blocks[index - 1].start : structureStart - 0.8
      const radius = index === 0 ? 0.8 : Math.min(2.4, Math.max(0.65, (span / blocks.length) * 0.28))
      const anchor = chooseAnchor(
        predicted,
        Math.max(structureStart + 0.1, prevStart + 0.85, predicted - radius),
        Math.min(end - 0.2, predicted + radius),
        anchors,
        used,
        radius,
        analysis,
      )
      block.start = clamp(
        anchor ? anchor.time : Math.max(predicted, prevStart + 0.85),
        structureStart + 0.1,
        end - 0.2,
      )
    })

    blocks.forEach((block, index) => {
      block.end = index + 1 < blocks.length ? blocks[index + 1].start : end
      if (block.end <= block.start) block.end = Math.min(end, block.start + 1)
      placeGroup(block.lines, block.start, block.end, block.start)
    })

    // Repeated lyric blocks share the first occurrence's internal rhythm.
    const signatures = new Map<string, Block>()
    blocks.forEach((block) => {
      const primary = signatures.get(block.signature)
      if (!primary && block.signature.length > 8) {
        signatures.set(block.signature, block)
        return
      }
      if (!primary || block.lines.length < 2) return
      const primaryTimes = primary.lines.map((line) => results.get(line.id)?.time)
      if (primaryTimes.some((time) => time == null)) return
      const base = primaryTimes[0] as number
      const relative = primaryTimes.map((time) => (time as number) - base)
      const primaryConfidence =
        primary.lines.reduce((sum, line) => sum + (results.get(line.id)?.confidence ?? 0.6), 0) /
        primary.lines.length
      const anchor = chooseAnchor(
        block.start,
        Math.max(structureStart, block.start - 1.8),
        Math.min(block.end, block.start + 1.8),
        anchors,
        used,
        Math.min(2.2, Math.max(0.7, (block.end - block.start) * 0.25)),
        analysis,
      )
      const repeatedStart = anchor ? anchor.time : block.start
      if (anchor) used.add(Math.round(anchor.time * 1000))
      const repeatedConfidence = clamp(
        primaryConfidence + (anchor ? 0.05 : 0.01),
        0.5,
        0.98,
      )
      block.lines.forEach((line, lineIndex) => {
        const time = clamp(repeatedStart + (relative[lineIndex] ?? 0), 0, end)
        setPlacement(line, {
          time: Number(time.toFixed(3)),
          confidence: repeatedConfidence,
        })
      })
    })
  } else {
    let cursor = 0
    let previousAnchor = start
    while (cursor < lyricLines.length) {
      if (lyricLines[cursor].time != null) {
        previousAnchor = lyricLines[cursor].time ?? previousAnchor
        cursor += 1
        continue
      }
      const groupStart = cursor
      while (cursor < lyricLines.length && lyricLines[cursor].time == null) cursor += 1
      const group = lyricLines.slice(groupStart, cursor)
      let nextAnchor = end
      for (let i = cursor; i < lyricLines.length; i += 1) {
        if (lyricLines[i].time != null) {
          nextAnchor = lyricLines[i].time ?? end
          break
        }
      }
      placeGroup(group, previousAnchor + 0.18, Math.max(previousAnchor + 0.5, nextAnchor - 0.18))
    }
  }

  let confidenceSum = 0
  let alignedCount = 0
  for (const line of allLines) {
    if (!isLyricLine(line)) continue
    const placement = results.get(line.id)
    if (!placement) continue
    line.time = placement.time
    line.confidence = placement.confidence
    confidenceSum += placement.confidence
    alignedCount += 1
  }

  return {
    lyrics: allLines,
    averageConfidence: alignedCount > 0 ? confidenceSum / alignedCount : 0,
    alignedCount,
    usedOnsets: used.size,
  }
}

export function estimateAlignRange(project: Project, analysis: AudioAnalysis): AlignRange {
  const times = getTimedLyricLines(project.lyrics).map((line) => line.time)

  if (times.length >= 2) {
    const gaps: number[] = []
    for (let i = 1; i < times.length; i += 1) gaps.push(times[i] - times[i - 1])
    const typicalGap = median(gaps)
    return {
      start: Math.max(0, times[0] - 0.35),
      end: Math.min(
        analysis.duration,
        Math.max(times[times.length - 1] + Math.max(2.4, typicalGap * 0.9), times[times.length - 1] + 1.2),
      ),
    }
  }

  const high = analysis.highActivity
  const windowFrames = Math.max(4, Math.round(analysis.frameRate * 0.85))
  let first = -1
  let last = -1
  let rolling = 0
  for (let i = 0; i < high.length; i += 1) {
    rolling += high[i]
    if (i >= windowFrames) rolling -= high[i - windowFrames]
    const average = rolling / Math.min(i + 1, windowFrames)
    if (i > windowFrames && average > 0.3 && high[i] > 0.35) {
      if (first < 0) first = i
      last = i
    }
  }

  let start = first >= 0 ? Math.max(0, first / analysis.frameRate - 0.45) : 0
  let end = last >= 0 ? Math.min(analysis.duration, last / analysis.frameRate + 1.1) : analysis.duration

  const strongOnset = analysis.onsets.find(
    (onset) => onset.strength > 0.35 && onset.time >= start - 0.35 && onset.time <= start + 1.8,
  )
  if (strongOnset && start > 1) start = Math.max(0, strongOnset.time - 0.05)
  if (end - start < 3) {
    start = 0
    end = analysis.duration
  }
  const adjustedStart = estimateStartFromStructure(project, analysis, start, end)
  return { start: adjustedStart, end }
}
