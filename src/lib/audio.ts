import type { AudioAnalysis } from '../types'

let sharedContext: AudioContext | null = null

export function getAudioContext(): AudioContext {
  if (!sharedContext) {
    const Ctor =
      window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    sharedContext = new Ctor()
  }
  return sharedContext
}

export async function decodeAudio(arrayBuffer: ArrayBuffer): Promise<AudioBuffer> {
  const ctx = getAudioContext()
  // decodeAudioData can detach the buffer in Chromium; hand over a copy.
  return ctx.decodeAudioData(arrayBuffer.slice(0))
}

export async function decodeAudioUrl(url: string): Promise<AudioBuffer> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`音频加载失败 (${response.status})`)
  return decodeAudio(await response.arrayBuffer())
}

function downmix(buffer: AudioBuffer, targetRate: number): { mono: Float32Array; rate: number } {
  const rate = Math.min(targetRate, buffer.sampleRate)
  const ratio = buffer.sampleRate / rate
  const length = Math.max(1, Math.floor(buffer.length / ratio))
  const mono = new Float32Array(length)
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c))

  for (let i = 0; i < length; i += 1) {
    const start = Math.floor(i * ratio)
    const end = Math.max(start + 1, Math.floor((i + 1) * ratio))
    let sum = 0
    let count = 0
    for (let j = start; j < end && j < buffer.length; j += 1) {
      for (let c = 0; c < channels.length; c += 1) sum += channels[c][j]
      count += channels.length
    }
    mono[i] = count > 0 ? sum / count : 0
  }
  return { mono, rate }
}

export function pickPeaks(buffer: AudioBuffer, count = 1400): Float32Array {
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, c) => buffer.getChannelData(c))
  const peaks = new Float32Array(count)
  const bucket = buffer.length / count
  const stride = Math.max(1, Math.floor(bucket / 180))
  let maximum = 1e-8
  for (let i = 0; i < count; i += 1) {
    const start = Math.floor(i * bucket)
    const end = Math.min(buffer.length, Math.floor((i + 1) * bucket))
    let peak = 0
    for (let j = start; j < end; j += stride) {
      for (let c = 0; c < channels.length; c += 1) {
        const abs = Math.abs(channels[c][j])
        if (abs > peak) peak = abs
      }
    }
    peaks[i] = peak
    if (peak > maximum) maximum = peak
  }
  for (let i = 0; i < peaks.length; i += 1) peaks[i] = Math.min(1, peaks[i] / maximum)
  return peaks
}

/** Plain radix-2 in-place FFT. */
function fft(real: Float32Array, imag: Float32Array) {
  const n = real.length
  for (let i = 1, j = 0; i < n; i += 1) {
    let bit = n >> 1
    for (; j & bit; bit >>= 1) j ^= bit
    j ^= bit
    if (i < j) {
      const tr = real[i]
      real[i] = real[j]
      real[j] = tr
      const ti = imag[i]
      imag[i] = imag[j]
      imag[j] = ti
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const angle = (-2 * Math.PI) / len
    const wRe = Math.cos(angle)
    const wIm = Math.sin(angle)
    for (let i = 0; i < n; i += len) {
      let curRe = 1
      let curIm = 0
      for (let j = 0; j < len / 2; j += 1) {
        const uRe = real[i + j]
        const uIm = imag[i + j]
        const vRe = real[i + j + len / 2] * curRe - imag[i + j + len / 2] * curIm
        const vIm = real[i + j + len / 2] * curIm + imag[i + j + len / 2] * curRe
        real[i + j] = uRe + vRe
        imag[i + j] = uIm + vIm
        real[i + j + len / 2] = uRe - vRe
        imag[i + j + len / 2] = uIm - vIm
        const nextRe = curRe * wRe - curIm * wIm
        curIm = curRe * wIm + curIm * wRe
        curRe = nextRe
      }
    }
  }
}

function normalize(values: Float32Array, ratio = 0.96): Float32Array {
  const sorted = Array.from(values).sort((a, b) => a - b)
  const max = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * ratio))] ?? 0
  const out = new Float32Array(values.length)
  if (max <= 1e-8) return out
  for (let i = 0; i < values.length; i += 1) out[i] = Math.min(1, values[i] / max)
  return out
}

function detectBpm(flux: Float32Array, frameRate: number): number {
  const minLag = Math.max(2, Math.floor((60 / 190) * frameRate))
  const maxLag = Math.min(flux.length - 2, Math.ceil((60 / 55) * frameRate))
  if (maxLag <= minLag) return 0
  let bestLag = minLag
  let bestScore = -Infinity
  for (let lag = minLag; lag <= maxLag; lag += 1) {
    let sum = 0
    for (let i = 0; i < flux.length - lag; i += 1) sum += flux[i] * flux[i + lag]
    const score = sum / Math.max(1, flux.length - lag)
    if (score > bestScore) {
      bestScore = score
      bestLag = lag
    }
  }
  if (bestScore <= 0) return 0
  let bpm = (60 * frameRate) / bestLag
  while (bpm < 70) bpm *= 2
  while (bpm > 168) bpm /= 2
  return Math.round(bpm)
}

/** Peak envelope + tempo. Runs entirely in the browser. */
export async function analyzeAudio(buffer: AudioBuffer): Promise<AudioAnalysis> {
  const { mono, rate } = downmix(buffer, 22_050)
  const frameSize = 1024
  const hop = 512
  const frameRate = rate / hop
  const frameCount = Math.max(1, Math.floor((mono.length - frameSize) / hop) + 1)
  const window = new Float32Array(frameSize)
  for (let i = 0; i < frameSize; i += 1) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (frameSize - 1))

  const fluxRaw = new Float32Array(frameCount)
  const previousMagnitude = new Float32Array(frameSize / 2)
  const real = new Float32Array(frameSize)
  const imag = new Float32Array(frameSize)

  for (let frame = 0; frame < frameCount; frame += 1) {
    const start = frame * hop
    for (let i = 0; i < frameSize; i += 1) {
      real[i] = (mono[start + i] ?? 0) * window[i]
      imag[i] = 0
    }
    fft(real, imag)

    let flux = 0
    for (let bin = 1; bin < frameSize / 2; bin += 1) {
      const magnitude = Math.sqrt(real[bin] * real[bin] + imag[bin] * imag[bin])
      const diff = magnitude - previousMagnitude[bin]
      if (diff > 0) flux += diff
      previousMagnitude[bin] = magnitude
    }
    fluxRaw[frame] = flux

    if (frame % 240 === 0) await new Promise((resolve) => setTimeout(resolve, 0))
  }

  const peaks = pickPeaks(buffer)
  const bpm = detectBpm(normalize(fluxRaw, 0.965), frameRate)

  return { duration: buffer.duration, peaks, bpm }
}
