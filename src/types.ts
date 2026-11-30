export type AppMode = 'manual' | 'auto'

export type LyricLineKind = 'lyric' | 'section' | 'spacer'

export interface LyricLine {
  id: string
  /** lyric = timed content, section = [annotation], spacer = visual blank line. */
  kind: LyricLineKind
  text: string
  /** Start time in seconds. Null means the line has not been timed. */
  time: number | null
  /** 0..1 result confidence for automatically aligned lines. */
  confidence?: number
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

export interface Onset {
  time: number
  strength: number
}

export interface AudioAnalysis {
  duration: number
  peaks: Float32Array
  bpm: number
  onsets: Onset[]
  /** RMS activity envelope, normalized 0..1. */
  activity: Float32Array
  /** High-band (roughly 1.2–6 kHz) activity, normalized 0..1. */
  highActivity: Float32Array
  /** Vocal-band (roughly 200 Hz–3.5 kHz) energy, normalized 0..1. */
  vocalActivity: Float32Array
  /** Vocal-band spectral flux, normalized 0..1. */
  vocalFlux: Float32Array
  frameRate: number
  sampleRate: number
}

export interface AlignResult {
  lyrics: LyricLine[]
  averageConfidence: number
  alignedCount: number
  usedOnsets: number
}

export interface AlignRange {
  start: number
  end: number
}
