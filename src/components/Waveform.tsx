import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react'
import type { LyricLine } from '../types'
import { formatTimestamp } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { clamp, cn } from '../lib/utils'

interface WaveformProps {
  peaks: Float32Array | null
  duration: number
  currentTime: number
  lines: LyricLine[]
  activeLineId: string | null
  selectedLineId: string | null
  loading?: boolean
  onSeek: (time: number) => void
}

const BASE_COLOR = 'rgba(29, 27, 46, 0.26)'
const PLAYED_COLOR = '#5b68ff'

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3)
}

export function Waveform({
  peaks,
  duration,
  currentTime,
  lines,
  activeLineId,
  selectedLineId,
  loading,
  onSeek,
}: WaveformProps) {
  const { t } = useI18n()
  const containerRef = useRef<HTMLDivElement>(null)
  const baseRef = useRef<HTMLCanvasElement>(null)
  const overlayRef = useRef<HTMLCanvasElement>(null)
  const [hover, setHover] = useState<number | null>(null)
  const [dragging, setDragging] = useState(false)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const progress = duration > 0 ? clamp(currentTime / duration, 0, 1) : 0

  const timedLines = useMemo(
    () =>
      lines.filter(
        (line): line is LyricLine & { time: number } => line.time != null && line.time <= duration,
      ),
    [lines, duration],
  )
  const skeleton = useMemo(
    () => Array.from({ length: 64 }, (_, i) => 0.16 + Math.abs(Math.sin(i * 1.71)) * 0.62),
    [],
  )

  useEffect(() => {
    const element = containerRef.current
    if (!element) return
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect
      if (rect) setSize({ width: rect.width, height: rect.height })
    })
    observer.observe(element)
    setSize({ width: element.clientWidth, height: element.clientHeight })
    return () => observer.disconnect()
  }, [])

  const draw = useCallback(
    (reveal = 1) => {
      if (!peaks || peaks.length === 0 || size.width === 0 || size.height === 0) return
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const bars = Math.max(24, Math.min(720, Math.floor(size.width / 4)))
      const step = size.width / bars
      const barWidth = Math.max(1, Math.min(1.9, step * 0.42))
      const mid = size.height / 2 + 1

      const paint = (canvas: HTMLCanvasElement, color: string) => {
        canvas.width = Math.floor(size.width * dpr)
        canvas.height = Math.floor(size.height * dpr)
        canvas.style.width = `${size.width}px`
        canvas.style.height = `${size.height}px`
        const ctx = canvas.getContext('2d')
        if (!ctx) return
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, size.width, size.height)
        ctx.fillStyle = color
        for (let i = 0; i < bars; i += 1) {
          const start = Math.floor((i / bars) * peaks.length)
          const end = Math.max(start + 1, Math.floor(((i + 1) / bars) * peaks.length))
          let peak = 0
          for (let j = start; j < end; j += 1) peak = Math.max(peak, peaks[j])
          const amplitude = Math.max(0.7, Math.pow(peak, 0.82) * size.height * 0.42) * reveal
          const x = i * step + (step - barWidth) / 2
          ctx.fillRect(x, mid - amplitude, barWidth, amplitude * 2)
        }
      }

      if (baseRef.current) paint(baseRef.current, BASE_COLOR)
      if (overlayRef.current) paint(overlayRef.current, PLAYED_COLOR)
    },
    [peaks, size],
  )

  useEffect(() => {
    if (!peaks || size.width === 0) return
    let frame = 0
    const start = performance.now()
    const durationMs = 780
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs)
      draw(easeOutCubic(t))
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [draw, peaks, size.width])

  const seekFromEvent = (event: PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0 || duration <= 0) return
    onSeek(clamp((event.clientX - rect.left) / rect.width, 0, 1) * duration)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (duration <= 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
    seekFromEvent(event)
  }

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const rect = containerRef.current?.getBoundingClientRect()
    if (!rect || rect.width === 0) return
    setHover(clamp((event.clientX - rect.left) / rect.width, 0, 1))
    if (dragging) seekFromEvent(event)
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragging) return
    seekFromEvent(event)
    setDragging(false)
    event.currentTarget.blur()
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (duration <= 0) return
    const step = event.shiftKey ? 10 : 2
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      event.stopPropagation()
      onSeek(Math.max(0, currentTime - step))
    } else if (event.key === 'ArrowRight') {
      event.preventDefault()
      event.stopPropagation()
      onSeek(Math.min(duration, currentTime + step))
    } else if (event.key === 'Home') {
      event.preventDefault()
      onSeek(0)
    } else if (event.key === 'End') {
      event.preventDefault()
      onSeek(duration)
    }
  }

  const style = { '--progress': `${progress * 100}%` } as CSSProperties
  const isEmpty = !peaks || peaks.length === 0

  return (
    <div className="waveform-shell">
      <div
        ref={containerRef}
        className={cn('waveform', (loading || isEmpty) && 'is-loading', dragging && 'is-dragging')}
        style={style}
        role="slider"
        tabIndex={0}
        aria-label={t('common.playbackProgress')}
        aria-valuemin={0}
        aria-valuemax={Math.round(duration)}
        aria-valuenow={Math.round(currentTime)}
        aria-valuetext={formatTimestamp(currentTime)}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => setDragging(false)}
        onPointerLeave={() => {
          setHover(null)
          if (!dragging) setDragging(false)
        }}
        onKeyDown={handleKeyDown}
      >
        {isEmpty ? (
          <div className="waveform-skeleton" aria-hidden="true">
            {skeleton.map((height, index) => (
              <span key={index} style={{ height: `${height * 100}%` }} />
            ))}
            {loading ? <span className="waveform-shimmer" /> : null}
          </div>
        ) : (
          <>
            <canvas ref={baseRef} className="waveform-canvas" aria-hidden="true" />
            <canvas
              ref={overlayRef}
              className="waveform-canvas waveform-canvas-played"
              style={{ clipPath: `inset(0 ${Math.max(0, 100 - progress * 100)}% 0 0)` }}
              aria-hidden="true"
            />
          </>
        )}

        <div className="waveform-marks" aria-hidden="true">
          {timedLines.map((line) => (
            <span
              key={line.id}
              className={cn(
                'waveform-mark',
                line.id === activeLineId && 'is-active',
                line.id === selectedLineId && 'is-selected',
              )}
              style={{ left: `${duration > 0 ? ((line.time ?? 0) / duration) * 100 : 0}%` }}
            />
          ))}
        </div>

        {duration > 0 ? (
          <span className="waveform-playhead" aria-hidden="true">
            <span className="waveform-playhead-line" />
            <span className="waveform-playhead-dot" />
          </span>
        ) : null}

        {hover != null && duration > 0 && !dragging ? (
          <span className="waveform-hover" style={{ left: `${hover * 100}%` }} aria-hidden="true">
            <span className="waveform-hover-line" />
            <span className="waveform-hover-time">{formatTimestamp(hover * duration)}</span>
          </span>
        ) : null}
      </div>
    </div>
  )
}
