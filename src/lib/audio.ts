import type { AudioAnalysis, Onset } from '../types'

let sharedContext: AudioContext | null = null

export function getAudioContext(): AudioContext {
  if (!sharedContext) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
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

function percentile(values: ArrayLike<number>, ratio: number): number {
  if (values.length === 0) return 0
  const sorted = Array.from(values).sort((a, b) => a - b)
  const index = Math.min(sorted.length - 1, Math.max(0, Math.floor(sorted.length * ratio)))
  return sorted[index] ?? 0
}

function normalizeEnvelope(values: Float32Array, ratio = 0.95): Float32Array {
  const max = percentile(values, ratio)
  const out = new Float32Array(values.length)
  if (max <= 1e-8) return out
  for (let i = 0; i < values.length; i += 1) out[i] = Math.min(1, values[i] / max)
  return out
}

function smooth(values: Float32Array, radius: number): Float32Array {
  if (radius <= 0) return values
  const out = new Float32Array(values.length)
  for (let i = 0; i < values.length; i += 1) {
    let sum = 0
    let count = 0
    for (let j = Math.max(0, i - radius); j <= Math.min(values.length - 1, i + radius); j += 1) {
      sum += values[j]
      count += 1
    }
    out[i] = sum / Math.max(1, count)
  }
  return out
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

export async function analyzeAudio(
  buffer: AudioBuffer,
  onProgress?: (progress: number) => void,
): Promise<AudioAnalysis> {
  onProgress?.(0.04)
  const { mono, rate } = downmix(buffer, 22_050)
  const frameSize = 1024
  const hop = 256
  const frameRate = rate / hop
  const frameCount = Math.max(1, Math.floor((mono.length - frameSize) / hop) + 1)
  const window = new Float32Array(frameSize)
  for (let i = 0; i < frameSize; i += 1) window[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / (frameSize - 1))

  const fluxRaw = new Float32Array(frameCount)
  const rmsRaw = new Float32Array(frameCount)
  const highRaw = new Float32Array(frameCount)
  const vocalFluxRaw = new Float32Array(frameCount)
  const vocalEnergyRaw = new Float32Array(frameCount)
  const previousMagnitude = new Float32Array(frameSize / 2)
  const real = new Float32Array(frameSize)
  const imag = new Float32Array(frameSize)

  for (let frame = 0; frame < frameCount; frame += 1) {
    const start = frame * hop
    let rms = 0
    for (let i = 0; i < frameSize; i += 1) {
      const value = mono[start + i] ?? 0
      rms += value * value
      real[i] = value * window[i]
      imag[i] = 0
    }
    rmsRaw[frame] = Math.sqrt(rms / frameSize)
    fft(real, imag)

    let flux = 0
    let high = 0
    let vocalFlux = 0
    let vocalEnergy = 0
    for (let bin = 1; bin < frameSize / 2; bin += 1) {
      const re = real[bin]
      const im = imag[bin]
      const magnitude = Math.sqrt(re * re + im * im)
      const diff = magnitude - previousMagnitude[bin]
      if (bin >= 8 && bin <= 310) {
        if (diff > 0) flux += diff
        if (bin >= 56) high += magnitude * magnitude
      }
      if (bin >= 10 && bin <= 160) {
        if (diff > 0) vocalFlux += diff
        vocalEnergy += magnitude * magnitude
      }
      previousMagnitude[bin] = magnitude
    }
    fluxRaw[frame] = flux
    highRaw[frame] = Math.sqrt(high)
    vocalFluxRaw[frame] = vocalFlux
    vocalEnergyRaw[frame] = Math.sqrt(vocalEnergy)

    if (frame % 120 === 0) {
      onProgress?.(0.08 + (frame / frameCount) * 0.88)
      await new Promise((resolve) => setTimeout(resolve, 0))
    }
  }

  const flux = smooth(normalizeEnvelope(fluxRaw, 0.965), 1)
  const activity = smooth(normalizeEnvelope(rmsRaw, 0.95), 4)
  const highActivity = smooth(normalizeEnvelope(highRaw, 0.95), 6)
  const vocalActivity = smooth(normalizeEnvelope(vocalEnergyRaw, 0.95), 4)
  const vocalFlux = smooth(normalizeEnvelope(vocalFluxRaw, 0.965), 1)

  // Adaptive peak picking over the spectral flux curve.
  const onsets: Onset[] = []
  const lookAhead = Math.round(frameRate * 1.1)
  const minimumGapFrames = Math.max(4, Math.round(frameRate * 0.11))
  let lastFrame = -Infinity
  let lastStrength = 0
  let maxFlux = 0
  for (let i = 0; i < flux.length; i += 1) maxFlux = Math.max(maxFlux, flux[i])

  for (let i = 2; i < flux.length - 2; i += 1) {
    const value = flux[i]
    if (value < 0.035) continue
    if (value < flux[i - 1] || value < flux[i + 1] || value < flux[i - 2] * 0.86) continue
    let mean = 0
    let variance = 0
    let count = 0
    for (let j = Math.max(0, i - lookAhead); j <= Math.min(flux.length - 1, i + lookAhead); j += 1) {
      mean += flux[j]
      count += 1
    }
    mean /= Math.max(1, count)
    for (let j = Math.max(0, i - lookAhead); j <= Math.min(flux.length - 1, i + lookAhead); j += 1) {
      const diff = flux[j] - mean
      variance += diff * diff
    }
    const std = Math.sqrt(variance / Math.max(1, count))
    if (value < mean + std * 0.55) continue

    const time = (i * hop + frameSize / 2) / rate
    const strength = value / Math.max(1e-6, maxFlux)
    if (i - lastFrame < minimumGapFrames) {
      if (strength > lastStrength) {
        onsets.pop()
        onsets.push({ time, strength })
        lastFrame = i
        lastStrength = strength
      }
      continue
    }
    onsets.push({ time, strength })
    lastFrame = i
    lastStrength = strength
  }

  const peaks = pickPeaks(buffer)
  const bpm = detectBpm(flux, frameRate)
  onProgress?.(1)

  return {
    duration: buffer.duration,
    peaks,
    bpm,
    onsets,
    activity,
    highActivity,
    vocalActivity,
    vocalFlux,
    frameRate,
    sampleRate: rate,
  }
}
