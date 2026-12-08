import { AnimatePresence, motion } from 'motion/react'
import { Eraser, Maximize2, Pause, Play } from 'lucide-react'
import type { AudioAnalysis, LyricLine, Project } from '../types'
import type { AudioPlayer } from '../hooks/useAudioPlayer'
import { formatClock, formatTimestamp } from '../lib/format'
import { getLyricLines } from '../lib/lyrics'
import { cn } from '../lib/utils'
import { Equalizer } from './Equalizer'
import { FollowChip, SettingsPopover } from './SettingsPopover'
import { Tooltip } from './ui/tooltip'

interface NowColumnProps {
  project: Project
  coverSrc: string
  player: AudioPlayer
  analysis: AudioAnalysis | null
  previewLine: LyricLine | null
  previewIndex: number
  timedCount: number
  selectedLine: LyricLine | null
  selectedIndex: number
  follow: boolean
  offsetMs: number
  onOffsetChange: (value: number) => void
  onFollowChange: (checked: boolean) => void
  onTogglePlay: () => void
  onOpenStage: () => void
  onNudge: (deltaMs: number) => void
  onClearTime: () => void
  onSelectLine: (id: string) => void
}

const NUDGES = [-100, -10, 10, 100] as const

export function NowColumn({
  project,
  coverSrc,
  player,
  analysis,
  previewLine,
  previewIndex,
  timedCount,
  selectedLine,
  selectedIndex,
  follow,
  offsetMs,
  onOffsetChange,
  onFollowChange,
  onTogglePlay,
  onOpenStage,
  onNudge,
  onClearTime,
  onSelectLine,
}: NowColumnProps) {
  const lyricLines = getLyricLines(project.lyrics)
  const total = lyricLines.length
  const hasTime = selectedLine?.time != null
  const timeText = hasTime ? formatTimestamp(selectedLine?.time ?? null) : '--:--.--'
  const progress = player.duration > 0 ? Math.min(1, player.currentTime / player.duration) : 0
  const captionIndex = previewIndex >= 0 ? previewIndex + 1 : 0

  return (
    <section className="now-column" aria-label="曲目与当前句">
      <motion.div
        className={cn('now-card', player.isPlaying && 'is-playing')}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.06 }}
      >
        <button
          type="button"
          className="now-art"
          onClick={(event) => {
            onTogglePlay()
            if (event.detail > 0) event.currentTarget.blur()
          }}
          disabled={!player.isReady}
          aria-label={player.isPlaying ? '暂停' : '播放'}
        >
          <img src={coverSrc} alt="" draggable={false} />
          <span className="now-shade" aria-hidden="true" />
          <span className="now-hover-play" aria-hidden="true">
            {player.isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </span>
          <span className="now-eq">
            <Equalizer playing={player.isPlaying} />
          </span>
        </button>

        <div className="now-caption" aria-hidden="true">
          <div className="now-caption-head">
            <span className="now-kicker">
              {captionIndex > 0 ? String(captionIndex).padStart(2, '0') : '--'}
              <i>/</i>
              {String(total).padStart(2, '0')}
            </span>
            {hasTime ? <span className="now-time">{timeText}</span> : null}
          </div>
          <div className="now-lyric-wrap">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={previewLine?.id ?? 'empty'}
                className="now-lyric"
                initial={{ opacity: 0, y: 12, filter: 'blur(6px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                exit={{ opacity: 0, y: -8, filter: 'blur(4px)' }}
                transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
              >
                {previewLine?.text?.trim() || '等待歌词'}
              </motion.p>
            </AnimatePresence>
          </div>
          <div className="now-progress">
            <span style={{ width: `${progress * 100}%` }} />
          </div>
        </div>

        <Tooltip content="全屏预览">
          <button
            type="button"
            className="now-expand"
            aria-label="全屏预览"
            onClick={(event) => {
              onOpenStage()
              if (event.detail > 0) event.currentTarget.blur()
            }}
          >
            <Maximize2 size={13} />
          </button>
        </Tooltip>
      </motion.div>

      <div className="track-block">
        <h2 className="track-title" title={project.title}>
          {project.title}
        </h2>
        <p className="track-artist">{project.artist}</p>
        <div className="track-meta">
          <span>{formatClock(player.duration || analysis?.duration || 0)}</span>
          <span className="meta-dot" aria-hidden="true" />
          <span>{analysis?.bpm ? `${analysis.bpm} BPM` : '— BPM'}</span>
        </div>
      </div>

      <div className="coverage" aria-label={`已打点 ${timedCount} / ${total}`}>
        <div className="coverage-ticks" aria-hidden="true">
          {lyricLines.map((line, index) => (
            <button
              key={line.id}
              type="button"
              tabIndex={-1}
              className={cn(
                'coverage-tick',
                line.time != null && 'is-timed',
                line.id === selectedLine?.id && 'is-selected',
                line.id === previewLine?.id && 'is-preview',
              )}
              style={{ transitionDelay: `${Math.min(index, 16) * 10}ms` }}
              onClick={(event) => {
                onSelectLine(line.id)
                if (event.detail > 0) event.currentTarget.blur()
              }}
              title={`第 ${index + 1} 句`}
            />
          ))}
          {total === 0 ? <span className="coverage-empty" /> : null}
        </div>
      </div>

      <div className={cn('selection', !selectedLine && 'is-empty')}>
        <div className="selection-top">
          <span className="selection-index">
            {selectedIndex >= 0 ? String(selectedIndex + 1).padStart(2, '0') : '—'}
          </span>
          <span className="selection-time">
            <AnimatePresence mode="popLayout" initial={false}>
              <motion.span
                key={hasTime ? timeText : 'empty'}
                initial={{ opacity: 0, y: 9 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -9 }}
                transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
                className={cn('selection-time-text', hasTime && 'has-time')}
              >
                {timeText}
              </motion.span>
            </AnimatePresence>
          </span>
          {hasTime ? (
            <Tooltip content="清除时间">
              <button
                type="button"
                className="selection-clear"
                aria-label="清除时间"
                onClick={(event) => {
                  onClearTime()
                  if (event.detail > 0) event.currentTarget.blur()
                }}
              >
                <Eraser size={12} />
              </button>
            </Tooltip>
          ) : null}
        </div>

        <p className={cn('selection-text', !selectedLine?.text?.trim() && 'is-muted')}>
          {selectedLine?.text?.trim() || (selectedLine ? '空行' : '未选择')}
        </p>

        <div className="nudge" aria-label="微调时间">
          {NUDGES.map((delta) => (
            <button
              key={delta}
              type="button"
              className="nudge-btn"
              disabled={!hasTime}
              onClick={(event) => {
                onNudge(delta)
                if (event.detail > 0) event.currentTarget.blur()
              }}
              title={delta < 0 ? `提前 ${-delta}ms` : `延后 ${delta}ms`}
              aria-label={delta < 0 ? `提前 ${-delta} 毫秒` : `延后 ${delta} 毫秒`}
            >
              {delta < 0 ? '−' : '+'}
              {Math.abs(delta)}
            </button>
          ))}
        </div>
      </div>

      <div className="now-controls">
        <SettingsPopover offsetMs={offsetMs} onOffsetChange={onOffsetChange} />
        <FollowChip follow={follow} onChange={onFollowChange} />
      </div>
    </section>
  )
}
