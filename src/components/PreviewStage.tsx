import * as DialogPrimitive from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'motion/react'
import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import { useEffect, useMemo, useRef } from 'react'
import type { LyricLine, Project } from '../types'
import type { AudioPlayer } from '../hooks/useAudioPlayer'
import { formatTimestamp } from '../lib/format'
import { cn } from '../lib/utils'
import { Brand } from './Brand'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'

interface PreviewStageProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project
  coverSrc: string
  player: AudioPlayer
  line: LyricLine | null
  nextLine: LyricLine | null
  lines: LyricLine[]
  lineIndex: number
  lineCount: number
  onPreviousLine: () => void
  onNextLine: () => void
}

const charVariants = {
  hidden: { opacity: 0, y: 22, filter: 'blur(9px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -12, filter: 'blur(5px)' },
}

export function PreviewStage({
  open,
  onOpenChange,
  project,
  coverSrc,
  player,
  line,
  nextLine,
  lines,
  lineIndex,
  lineCount,
  onPreviousLine,
  onNextLine,
}: PreviewStageProps) {
  const progress = player.duration > 0 ? Math.min(1, player.currentTime / player.duration) : 0
  const chars = useMemo(() => Array.from(line?.text ?? '等待歌词'), [line?.text])
  const timedMarks = useMemo(
    () => lines.filter((item) => item.time != null && item.time <= player.duration),
    [lines, player.duration],
  )

  const actionsRef = useRef({ toggle: player.toggle, onPreviousLine, onNextLine })
  actionsRef.current = { toggle: player.toggle, onPreviousLine, onNextLine }

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      if (target instanceof HTMLElement && target.closest('input, textarea, [contenteditable="true"]')) return
      if (event.code === 'Space') {
        event.preventDefault()
        void actionsRef.current.toggle()
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        actionsRef.current.onPreviousLine()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        actionsRef.current.onNextLine()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [open])

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="stage-dialog"
        hideClose
        tabIndex={-1}
        onOpenAutoFocus={(event) => {
          event.preventDefault()
          const target = event.target
          if (target instanceof HTMLElement) target.focus()
        }}
      >
        <DialogTitle className="sr-only">歌词预览</DialogTitle>
        <DialogDescription className="sr-only">全屏查看歌词与播放进度</DialogDescription>

        <div className={cn('stage', player.isPlaying && 'is-playing')}>
          <div className="stage-backdrop" style={{ backgroundImage: `url("${coverSrc}")` }} aria-hidden="true" />
          <div className="stage-glow" aria-hidden="true" />
          <div className="stage-veil" aria-hidden="true" />
          <div className="stage-grain" aria-hidden="true" />

          <header className="stage-head">
            <div className="stage-brand">
              <Brand />
              <span className="stage-brand-divider" aria-hidden="true" />
              <span className="stage-kicker">LYRICTAP</span>
            </div>
            <div className="stage-track">
              <span className="stage-track-title">{project.title}</span>
              <span className="stage-track-dot" aria-hidden="true" />
              <span className="stage-track-artist">{project.artist}</span>
            </div>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                className="stage-close"
                aria-label="关闭预览"
                onClick={(event) => event.currentTarget.blur()}
              >
                <X size={18} />
              </button>
            </DialogPrimitive.Close>
          </header>

          <div className="stage-body">
            <motion.div
              className="stage-art"
              initial={{ opacity: 0, scale: 0.94, y: 26 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 130, damping: 22, delay: 0.08 }}
            >
              <div className="stage-vinyl" aria-hidden="true">
                <span className="stage-vinyl-gloss" />
                <span className="stage-vinyl-label" />
              </div>
              <div className="stage-cover">
                <img src={coverSrc} alt={`${project.title} 封面`} width={800} height={800} />
                <span className="stage-cover-shine" aria-hidden="true" />
              </div>
            </motion.div>

            <div className="stage-lyrics">
              <div className="stage-index">
                <span>{lineIndex >= 0 ? String(lineIndex + 1).padStart(2, '0') : '--'}</span>
                <span className="stage-index-rule" aria-hidden="true" />
                <span>{String(lineCount).padStart(2, '0')}</span>
              </div>

              <div className="stage-line-wrap">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={line?.id ?? 'empty'}
                    className={cn('stage-line', !line && 'is-empty')}
                    initial="hidden"
                    animate="show"
                    exit="exit"
                    variants={{ show: { transition: { staggerChildren: 0.028 } } }}
                  >
                    {chars.map((char, index) => (
                      <motion.span key={`${char}-${index}`} variants={charVariants}>
                        {char === ' ' ? '\u00A0' : char}
                      </motion.span>
                    ))}
                  </motion.p>
                </AnimatePresence>
              </div>

              <p className="stage-next">{nextLine?.text ?? ''}</p>
            </div>
          </div>

          <footer className="stage-foot">
            <div className="stage-timeline">
              <div className="stage-timeline-track" aria-hidden="true">
                <span className="stage-timeline-fill" style={{ width: `${progress * 100}%` }} />
                {timedMarks.map((item) => (
                  <span
                    key={item.id}
                    className="stage-timeline-mark"
                    style={{ left: `${((item.time ?? 0) / (player.duration || 1)) * 100}%` }}
                  />
                ))}
              </div>
              <input
                className="stage-scrubber"
                type="range"
                min={0}
                max={player.duration || 0}
                step={0.01}
                value={player.currentTime}
                onChange={(event) => player.seek(Number(event.target.value))}
                aria-label="播放进度"
              />
            </div>

            <div className="stage-controls">
              <div className="stage-time">
                <span className="stage-time-current">{formatTimestamp(player.currentTime)}</span>
                <span className="stage-time-total">/ {formatTimestamp(player.duration)}</span>
              </div>

              <div className="stage-buttons">
                <button
                  type="button"
                  className="stage-skip"
                  onClick={(event) => {
                    onPreviousLine()
                    if (event.detail > 0) event.currentTarget.blur()
                  }}
                  aria-label="上一句"
                >
                  <SkipBack size={18} />
                </button>
                <motion.button
                  type="button"
                  className="stage-play"
                  onClick={(event) => {
                    void player.toggle()
                    if (event.detail > 0) event.currentTarget.blur()
                  }}
                  aria-label={player.isPlaying ? '暂停' : '播放'}
                  disabled={!player.isReady}
                  whileTap={{ scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 26 }}
                >
                  {player.isPlaying ? (
                    <Pause size={20} fill="currentColor" />
                  ) : (
                    <Play size={21} fill="currentColor" />
                  )}
                </motion.button>
                <button
                  type="button"
                  className="stage-skip"
                  onClick={(event) => {
                    onNextLine()
                    if (event.detail > 0) event.currentTarget.blur()
                  }}
                  aria-label="下一句"
                >
                  <SkipForward size={18} />
                </button>
              </div>

              <span className="stage-hint">ESC</span>
            </div>
          </footer>
        </div>
      </DialogContent>
    </Dialog>
  )
}
