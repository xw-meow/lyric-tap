import type { LyricLine, LyricLineKind, Project } from '../types'

const BRACKET_SECTION_RE = /^\[([^\]]+)\]$/

export function stripSectionBrackets(text: string): string {
  const match = text.trim().match(BRACKET_SECTION_RE)
  return (match?.[1] ?? text).trim()
}

export function looksLikeSection(text: string): boolean {
  return BRACKET_SECTION_RE.test(text.trim())
}

export function inferLineKind(text: string): LyricLineKind {
  const trimmed = text.trim()
  if (!trimmed) return 'spacer'
  if (looksLikeSection(trimmed)) return 'section'
  return 'lyric'
}

export function normalizeLyricLine(line: LyricLine | (Partial<LyricLine> & { id: string; text: string })): LyricLine {
  const rawText = typeof line.text === 'string' ? line.text : ''
  const kindFromLine = (line as Partial<LyricLine>).kind
  let kind: LyricLineKind =
    kindFromLine === 'section' || kindFromLine === 'spacer' || kindFromLine === 'lyric'
      ? kindFromLine
      : inferLineKind(rawText)

  let text = rawText
  if (kind === 'section') {
    text = stripSectionBrackets(rawText)
    if (!text) kind = 'spacer'
  }
  if (kind === 'spacer') text = ''
  if (kind === 'lyric' && !text.trim()) kind = 'spacer'

  return {
    ...line,
    id: line.id,
    kind,
    text: kind === 'spacer' ? '' : text,
    time: kind === 'lyric' ? (line.time ?? null) : null,
    confidence: kind === 'lyric' ? line.confidence : undefined,
  }
}

export function normalizeProject(project: Project): Project {
  return {
    ...project,
    lyrics: project.lyrics.map((line) => normalizeLyricLine(line)),
  }
}

export function isLyricLine(line: LyricLine): boolean {
  return line.kind === 'lyric'
}

export function isTimedLyric(line: LyricLine): line is LyricLine & { time: number } {
  return line.kind === 'lyric' && line.time != null
}

export function getLyricLines(lines: LyricLine[]): LyricLine[] {
  return lines.filter(isLyricLine)
}

export function getTimedLyricLines(lines: LyricLine[]): Array<LyricLine & { time: number }> {
  return lines
    .filter(isTimedLyric)
    .slice()
    .sort((a, b) => a.time - b.time)
}

export function countLyricLines(lines: LyricLine[]): number {
  return lines.reduce((count, line) => (line.kind === 'lyric' ? count + 1 : count), 0)
}

export function lyricIndexById(lines: LyricLine[], id: string | null): number {
  if (!id) return -1
  let index = 0
  for (const line of lines) {
    if (line.kind !== 'lyric') continue
    if (line.id === id) return index
    index += 1
  }
  return -1
}

export function firstLyricLine(lines: LyricLine[]): LyricLine | null {
  return lines.find(isLyricLine) ?? null
}

export function createSpacerLine(id: string): LyricLine {
  return { id, kind: 'spacer', text: '', time: null }
}
