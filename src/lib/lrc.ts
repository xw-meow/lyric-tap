import type { LyricLine, LyricLineKind, Project } from '../types'
import { uid } from './utils'
import { toLrcTimestamp } from './format'
import { countLyricLines, isLyricLine, normalizeLyricLine, stripSectionBrackets } from './lyrics'

const STAMP_RE = /\[(\d{1,3}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g
const META_RE = /^\[(ti|ar|al|au|by|offset|re|ve|length):(.*)\]$/i
const WORD_STAMP_RE = /<\d{1,3}:\d{1,2}(?:[.:]\d{1,3})?>/g
const SECTION_RE = /^\[([^\]]+)\]$/

export interface ParsedLyrics {
  lines: LyricLine[]
  title?: string
  artist?: string
  album?: string
  hadTimestamps: boolean
  lyricCount: number
  sectionCount: number
  spacerCount: number
}

interface ParsedEntry {
  order: number
  kind: LyricLineKind
  text: string
  time: number | null
  anchor: number
}

function normalizeText(value: string) {
  return value.replace(WORD_STAMP_RE, '').replace(/\s+/g, ' ').trim()
}

function stampToSeconds(match: RegExpMatchArray): number {
  const minutes = Number(match[1] ?? 0)
  const seconds = Number(match[2] ?? 0)
  const fractionRaw = match[3] ?? '0'
  const fraction = Number(`0.${fractionRaw}`)
  return minutes * 60 + seconds + fraction
}

/**
 * Accepts standard LRC, enhanced LRC (word stamps are stripped), and plain
 * lyrics with [section annotations] and blank visual separators.
 *
 * - A [mm:ss.xx] bracket is a timestamp.
 * - Any other full-line [bracket] is a section annotation.
 * - Blank lines become spacer rows: visible, but not counted or aligned.
 */
export function parseLyrics(source: string): ParsedLyrics {
  const text = source.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')
  const entries: ParsedEntry[] = []
  const meta: Record<string, string> = {}
  let hadTimestamps = false
  let sawContent = false

  text.split('\n').forEach((raw) => {
    const line = raw.trim()

    if (!line) {
      if (sawContent) {
        entries.push({
          order: entries.length,
          kind: 'spacer',
          text: '',
          time: null,
          anchor: 0,
        })
      }
      return
    }

    const metaMatch = line.match(META_RE)
    if (metaMatch) {
      meta[metaMatch[1].toLowerCase()] = metaMatch[2].trim()
      return
    }

    const stamps = [...line.matchAll(STAMP_RE)]
      .map((stamp) => ({ stamp, time: stampToSeconds(stamp) }))
      .sort((a, b) => a.time - b.time)

    if (stamps.length > 0) {
      hadTimestamps = true
      sawContent = true
      const content = normalizeText(line.replace(STAMP_RE, ''))
      if (!content) return

      const sectionMatch = content.match(SECTION_RE)
      if (sectionMatch) {
        entries.push({
          order: entries.length,
          kind: 'section',
          text: sectionMatch[1].trim(),
          time: null,
          anchor: stamps[0].time,
        })
        return
      }

      for (const { time } of stamps) {
        entries.push({
          order: entries.length,
          kind: 'lyric',
          text: content,
          time,
          anchor: time,
        })
      }
      return
    }

    const sectionMatch = line.match(SECTION_RE)
    if (sectionMatch) {
      sawContent = true
      entries.push({
        order: entries.length,
        kind: 'section',
        text: stripSectionBrackets(sectionMatch[1]),
        time: null,
        anchor: 0,
      })
      return
    }

    sawContent = true
    const content = normalizeText(line.replace(STAMP_RE, ''))
    if (content) {
      entries.push({
        order: entries.length,
        kind: 'lyric',
        text: content,
        time: null,
        anchor: 0,
      })
    }
  })

  // Trim purely visual blank rows at the outer edges. Interior blank lines stay.
  while (entries[0]?.kind === 'spacer') entries.shift()
  while (entries[entries.length - 1]?.kind === 'spacer') entries.pop()

  if (hadTimestamps) {
    const timedTimes = entries
      .filter((entry) => entry.kind === 'lyric' && entry.time != null)
      .map((entry) => entry.time as number)
    const lastTimedTime = timedTimes.length > 0 ? Math.max(...timedTimes) : null
    let nextTimed: number | null = null
    for (let i = entries.length - 1; i >= 0; i -= 1) {
      const entry = entries[i]
      if (entry.kind === 'lyric' && entry.time != null) {
        nextTimed = entry.time
        entry.anchor = entry.time
      } else {
        entry.anchor =
          nextTimed ?? (lastTimedTime ?? 0) + (entries.length - i) * 0.001
      }
    }
    entries.sort((a, b) => {
      const timeDiff = a.anchor - b.anchor
      if (timeDiff !== 0) return timeDiff
      // A section or spacer sits immediately before the lyric it introduces.
      if ((a.time == null) !== (b.time == null)) return a.time == null ? -1 : 1
      return a.order - b.order
    })
  }

  const lines = entries.map((entry) =>
    normalizeLyricLine({
      id: uid(),
      kind: entry.kind,
      text: entry.text,
      time: entry.time,
    }),
  )

  return {
    lines,
    title: meta.ti || undefined,
    artist: meta.ar || meta.au || undefined,
    album: meta.al || undefined,
    hadTimestamps,
    lyricCount: countLyricLines(lines),
    sectionCount: lines.filter((line) => line.kind === 'section').length,
    spacerCount: lines.filter((line) => line.kind === 'spacer').length,
  }
}

export interface LrcExport {
  content: string
  included: number
  omitted: number
}

export function buildLrc(project: Project): LrcExport {
  const lyrics = project.lyrics.filter(isLyricLine)
  const timed = lyrics
    .filter((line) => line.time != null)
    .slice()
    .sort((a, b) => (a.time ?? 0) - (b.time ?? 0))
  const omitted = lyrics.length - timed.length

  const cleanTag = (value: string) => value.replace(/[\r\n[\]]/g, ' ').trim()
  const header = [
    `[ti:${cleanTag(project.title)}]`,
    `[ar:${cleanTag(project.artist)}]`,
    `[al:${cleanTag(project.album)}]`,
    `[by:词拍 LyricTap]`,
    `[offset:0]`,
  ].join('\n')

  const body = timed.map((line) => `${toLrcTimestamp(line.time ?? 0)}${line.text}`).join('\n')

  return {
    content: `${header}\n\n${body}${body ? '\n' : ''}`,
    included: timed.length,
    omitted,
  }
}

export function projectToLrc(project: Project): string {
  return buildLrc(project).content
}
