import { AnimatePresence, motion } from 'motion/react'
import { Eraser, Maximize2, Pause, Play } from 'lucide-react'
import type { LyricLine, Project } from '../types'
import type { AudioPlayer } from '../hooks/useAudioPlayer'
import { formatTimestamp } from '../lib/format'
import { cn } from '../lib/utils'
import { Equalizer } from './Equalizer'
import { FollowChip, SettingsPopover } from './SettingsPopover'
import { Tooltip } from './ui/tooltip'

interface NowColumnProps {
  project: Project
  coverSrc: string
  player: AudioPlayer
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
}

const NUDGES = [-100, -10, 10, 100] as const

export function NowColumn({
  project,
  coverSrc,
  player,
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
}: NowColumnProps) {
  const hasTime = selectedLine?.time != null
  const timeText = hasTime ? formatTimestamp(selectedLine?.time ?? null) : '--:--.--'
  const isPlaying = player.isPlaying

  return (
    <section className="now-column" aria-label="曲目与当前句">
      <motion.div
        className={cn('now-card', isPlaying && 'is-playing')}
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: 0.05 }}
      >
        <button
          type="button"
          className="now-art"
          onClick={(event) => {
            onTogglePlay()
            if (event.detail > 0) event.currentTarget.blur()
          }}
          disabled={!player.isReady}
          aria-label={isPlaying ? '暂停' : '播放'}
        >
          <img src={coverSrc} alt="" draggable={false} />
          <span className="now-shade" aria-hidden="true" />
          <span className="now-hover-play" aria-hidden="true">
            {isPlaying ? <Pause size={17} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
          </span>
          <span className="now-eq">
            <Equalizer playing={isPlaying} />
          </span>
        </button>

        <div className="now-caption" aria-hidden="true">
          <p className="now-title">{project.title}</p>
        </div>

        <Tooltip content="全屏预览">
          <button
            type="button"
            className="now-expand glass"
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

      <div className={cn('selection glass', !selectedLine && 'is-empty')} data-tour="selection">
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
                <Eraser size={13} />
              </button>
            </Tooltip>
          ) : null}
        </div>

        <p className={cn('selection-text', !selectedLine?.text?.trim() && 'is-muted')}>
          {selectedLine?.text?.trim() || (selectedLine ? '空行' : '选择一句歌词')}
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
