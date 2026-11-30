import { AnimatePresence, motion } from 'motion/react'
import { Maximize2, Pause, Play, SkipBack, SkipForward } from 'lucide-react'
import type { LyricLine, Project } from '../types'
import type { AudioPlayer } from '../hooks/useAudioPlayer'
import { formatTimestamp } from '../lib/format'
import { countLyricLines } from '../lib/lyrics'
import { Button } from './ui/button'
import { Tooltip } from './ui/tooltip'
import { Equalizer } from './Equalizer'

interface PreviewPanelProps {
  project: Project
  coverSrc: string
  player: AudioPlayer
  line: LyricLine | null
  previousLine: LyricLine | null
  nextLine: LyricLine | null
  timedCount: number
  averageConfidence: number
  onOpenStage: () => void
  onPreviousLine: () => void
  onNextLine: () => void
}

export function PreviewPanel({
  project,
  coverSrc,
  player,
  line,
  previousLine,
  nextLine,
  timedCount,
  averageConfidence,
  onOpenStage,
  onPreviousLine,
  onNextLine,
}: PreviewPanelProps) {
  const progress = player.duration > 0 ? Math.min(1, player.currentTime / player.duration) : 0
  const lyricCount = countLyricLines(project.lyrics)
  const coverage = lyricCount > 0 ? timedCount / lyricCount : 0

  return (
    <aside className="preview-panel" aria-label="歌词预览">
      <div className="preview-heading">
        <span className="preview-label">预览</span>
        <Tooltip content="全屏预览">
          <Button variant="quiet" size="icon-sm" aria-label="全屏预览" onClick={onOpenStage}>
            <Maximize2 size={14} />
          </Button>
        </Tooltip>
      </div>

      <div className="preview-card">
        <div className="preview-bg" style={{ backgroundImage: `url("${coverSrc}")` }} aria-hidden="true" />
        <div className="preview-veil" aria-hidden="true" />
        <div className="preview-content">
          <div className="preview-track">
            <img className="preview-cover" src={coverSrc} alt="" width={42} height={42} />
            <div className="preview-track-text">
              <p className="preview-title">{project.title}</p>
              <p className="preview-artist">{project.artist}</p>
            </div>
            <Equalizer playing={player.isPlaying} className="preview-eq" />
          </div>

          <div className="preview-lyric-area">
            <span className="preview-timecode">{formatTimestamp(line?.time ?? null)}</span>
            <p className="preview-prev">{previousLine?.text ?? ''}</p>
            <div className="preview-line-wrap">
              <AnimatePresence mode="wait" initial={false}>
                <motion.p
                  key={line?.id ?? 'empty'}
                  className={line ? 'preview-line' : 'preview-line is-empty'}
                  initial={{ opacity: 0, y: 12, filter: 'blur(5px)' }}
                  animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, y: -8, filter: 'blur(3px)' }}
                  transition={{ duration: 0.26, ease: [0.16, 1, 0.3, 1] }}
                >
                  {line?.text ?? '等待歌词'}
                </motion.p>
              </AnimatePresence>
            </div>
            <p className="preview-next">{nextLine?.text ?? ''}</p>
          </div>

          <div className="preview-progress" aria-hidden="true">
            <span style={{ width: `${progress * 100}%` }} />
          </div>
          <div className="preview-times">
            <span>{formatTimestamp(player.currentTime)}</span>
            <span>{formatTimestamp(player.duration)}</span>
          </div>
          <div className="preview-controls">
            <Tooltip content="上一句">
              <Button variant="quiet" size="icon-sm" aria-label="上一句" onClick={onPreviousLine}>
                <SkipBack size={14} />
              </Button>
            </Tooltip>
            <button
              type="button"
              className="preview-play"
              onClick={() => void player.toggle()}
              aria-label={player.isPlaying ? '暂停' : '播放'}
              disabled={!player.isReady}
            >
              {player.isPlaying ? <Pause size={15} fill="currentColor" /> : <Play size={15} fill="currentColor" />}
            </button>
            <Tooltip content="下一句">
              <Button variant="quiet" size="icon-sm" aria-label="下一句" onClick={onNextLine}>
                <SkipForward size={14} />
              </Button>
            </Tooltip>
          </div>
        </div>
      </div>

      <div className="preview-summary">
        <div className="summary-item">
          <span className="summary-label">打点</span>
          <span className="summary-value">
            {String(timedCount).padStart(2, '0')}
            <i> / {String(lyricCount).padStart(2, '0')}</i>
          </span>
        </div>
        <div className="summary-item">
          <span className="summary-label">覆盖</span>
          <span className="summary-value">{Math.round(coverage * 100)}%</span>
        </div>
        <div className="summary-item">
          <span className="summary-label">置信</span>
          <span className="summary-value">
            {averageConfidence > 0 ? `${Math.round(averageConfidence * 100)}%` : '--'}
          </span>
        </div>
        <div className="summary-bar" aria-hidden="true">
          <span style={{ width: `${coverage * 100}%` }} />
        </div>
      </div>
    </aside>
  )
}
