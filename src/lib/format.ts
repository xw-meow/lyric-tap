function clockParts(seconds: number, precision: 0 | 1 | 2) {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0)
  if (precision === 0) {
    const total = Math.round(safe)
    return {
      minutes: Math.floor(total / 60),
      seconds: total % 60,
      fraction: 0,
    }
  }
  const total = Math.round(safe * 100)
  return {
    minutes: Math.floor(total / 6000),
    seconds: Math.floor((total % 6000) / 100),
    fraction: total % 100,
  }
}

export function formatTime(seconds: number | null, withCentis = true): string {
  if (seconds == null || !Number.isFinite(seconds)) return withCentis ? '--:--.--' : '--:--'
  if (!withCentis) {
    const parts = clockParts(seconds, 0)
    return `${String(parts.minutes).padStart(2, '0')}:${String(parts.seconds).padStart(2, '0')}`
  }
  const parts = clockParts(seconds, 2)
  return `${String(parts.minutes).padStart(2, '0')}:${String(parts.seconds).padStart(2, '0')}.${String(parts.fraction).padStart(2, '0')}`
}

export function formatClock(seconds: number | null): string {
  return formatTime(seconds, false)
}

export function formatTimestamp(seconds: number | null): string {
  return formatTime(seconds, true)
}

export function toLrcTimestamp(seconds: number): string {
  const parts = clockParts(seconds, 2)
  return `[${String(parts.minutes).padStart(2, '0')}:${String(parts.seconds).padStart(2, '0')}.${String(parts.fraction).padStart(2, '0')}]`
}

export function formatOffset(ms: number): string {
  if (ms === 0) return '0 ms'
  return `${ms > 0 ? '+' : ''}${ms} ms`
}

export function formatDurationShort(seconds: number): string {
  const safe = Math.max(0, seconds)
  const minutes = Math.floor(safe / 60)
  const secs = Math.round(safe % 60)
  if (minutes === 0) return `${secs}s`
  return `${minutes}:${String(secs).padStart(2, '0')}`
}
