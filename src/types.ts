export type LyricLineKind = 'lyric' | 'section' | 'spacer'

export interface LyricLine {
  id: string
  /** lyric = timed content, section = [annotation], spacer = visual blank line. */
  kind: LyricLineKind
  text: string
  /** Start time in seconds. Null means the line has not been timed. */
  time: number | null
}

export interface Project {
  id: string
  title: string
  artist: string
  album: string
  lyrics: LyricLine[]
  source: 'demo' | 'file'
  fileName?: string
  cover?: string
  createdAt: number
}

export interface AudioAnalysis {
  duration: number
  peaks: Float32Array
  bpm: number
}
