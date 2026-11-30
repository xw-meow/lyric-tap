import * as DialogPrimitive from '@radix-ui/react-dialog'
import { AnimatePresence, motion } from 'motion/react'
import { Pause, Play, SkipBack, SkipForward, X } from 'lucide-react'
import type { LyricLine, Project } from '../types'
import type { AudioPlayer } from '../hooks/useAudioPlayer'
import { formatTimestamp } from '../lib/format'
import { cn } from '../lib/utils'
import { Brand } from './Brand'
import { Equalizer } from './Equalizer'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'

interface PreviewStageProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  project: Project
  coverSrc: string
  player: AudioPlayer
  line: LyricLine | null
  nextLine: LyricLine | null
  lineIndex: number
  lineCount: number
  onPreviousLine: () => void
  onNextLine: () => void
}

export function PreviewStage({
  open,
  onOpenChange,
  project,
  coverSrc,
  player,
  line,
  nextLine,
  lineIndex,
  lineCount,
  onPreviousLine,
  onNextLine,
}: PreviewStageProps) {
  const progress = player.duration > 0 ? Math.min(1, player.currentTime / player.duration) : 0

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="preview-modal" hideClose>
        <DialogTitle className="sr-only">歌词预览</DialogTitle>
        <DialogDescription className="sr-only">全屏查看歌词与播放进度</DialogDescription>
        <div className={cn('preview-stage', player.isPlaying && 'is-playing')}>
          <div
            className="stage-bg"
            style={{ backgroundImage: `url("${coverSrc}")` }}
            aria-hidden="true"
          />
          <div className="stage-veil" aria-hidden="true" />
          <div className="stage-grain" aria-hidden="true" />

          <header className="stage-header">
            <div className="stage-brand">
              <Brand compact />
              <span className="stage-brand-divider" />
              <span className="stage-kicker">PREVIEW</span>
            </div>
            <DialogPrimitive.Close asChild>
              <button type="button" className="stage-close" aria-label="关闭预览">
                <X size={18} />
              </button>
            </DialogPrimitive.Close>
          </header>

          <div className="stage-body">
            <motion.div
              className="stage-art"
              initial={{ opacity: 0, scale: 0.94, y: 18 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 150, damping: 24, delay: 0.06 }}
            >
              <div className="stage-vinyl" aria-hidden="true">
                <span className="stage-vinyl-label" />
              </div>
              <img src={coverSrc} alt={`${project.title} 封面`} width={800} height={800} />
              <div className="stage-art-meta">
                <span>{project.title}</span>
                <Equalizer playing={player.isPlaying} />
              </div>
            </motion.div>

            <div className="stage-lyrics">
              <div className="stage-context">
                <span>{project.title}</span>
                <span className="stage-context-dot" />
                <span>{project.artist}</span>
              </div>
              <div className="stage-progress-line">
                <span>{String(lineIndex + 1).padStart(2, '0')}</span>
                <span className="stage-progress-rule" />
                <span>{String(lineCount).padStart(2, '0')}</span>
              </div>
              <div className="stage-line-wrap">
                <AnimatePresence mode="wait" initial={false}>
                  <motion.p
                    key={line?.id ?? 'empty'}
                    className={line ? 'stage-line' : 'stage-line is-empty'}
                    initial={{ opacity: 0, y: 30, filter: 'blur(10px)' }}
                    animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                    exit={{ opacity: 0, y: -18, filter: 'blur(5px)' }}
                    transition={{ duration: 0.38, ease: [0.16, 1, 0.3, 1] }}
                  >
                    {line?.text ?? '等待歌词'}
                  </motion.p>
                </AnimatePresence>
              </div>
              <p className="stage-next">{nextLine?.text ?? ''}</p>
            </div>
          </div>

          <footer className="stage-footer">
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
            <div className="stage-progress" aria-hidden="true">
              <span style={{ width: `${progress * 100}%` }} />
            </div>
            <div className="stage-controls">
              <div className="stage-time">
                <span>{formatTimestamp(player.currentTime)}</span>
                <span>/</span>
                <span>{formatTimestamp(player.duration)}</span>
              </div>
              <div className="stage-buttons">
                <button type="button" className="stage-skip" onClick={onPreviousLine} aria-label="上一句">
                  <SkipBack size={18} />
                </button>
                <button
                  type="button"
                  className="stage-play"
                  onClick={() => void player.toggle()}
                  aria-label={player.isPlaying ? '暂停' : '播放'}
                  disabled={!player.isReady}
                >
                  {player.isPlaying ? <Pause size={20} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
                </button>
                <button type="button" className="stage-skip" onClick={onNextLine} aria-label="下一句">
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
