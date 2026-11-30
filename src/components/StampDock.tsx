import { motion } from 'motion/react'
import { Pause, Play, Sparkles } from 'lucide-react'
import type { AppMode, LyricLine } from '../types'
import { formatTimestamp } from '../lib/format'
import { cn } from '../lib/utils'

interface StampDockProps {
  mode: AppMode
  selectedLine: LyricLine | null
  isPlaying: boolean
  canPlay: boolean
  onTogglePlay: () => void
  onStamp: () => void
  onAutoRun: () => void
  autoRunning: boolean
  autoDisabled: boolean
  autoProgress: number
}

export function StampDock({
  mode,
  selectedLine,
  isPlaying,
  canPlay,
  onTogglePlay,
  onStamp,
  onAutoRun,
  autoRunning,
  autoDisabled,
  autoProgress,
}: StampDockProps) {
  const hasLine = selectedLine != null
  const canStamp = hasLine && selectedLine.text.trim().length > 0

  return (
    <div className="stamp-dock">
      <button
        type="button"
        className="dock-play"
        onClick={onTogglePlay}
        aria-label={isPlaying ? '暂停' : '播放'}
        disabled={!canPlay}
      >
        {isPlaying ? <Pause size={18} fill="currentColor" /> : <Play size={18} fill="currentColor" />}
      </button>
      <div className="dock-line">
        <span className={cn('dock-time', selectedLine?.time != null && 'has-time')}>
          {formatTimestamp(selectedLine?.time ?? null)}
        </span>
        <span className={cn('dock-text', !hasLine && 'is-muted')}>
          {selectedLine?.text?.trim() || (hasLine ? '空行' : '选择一句歌词')}
        </span>
      </div>
      {mode === 'manual' ? (
        <motion.button
          type="button"
          className="dock-stamp"
          onClick={onStamp}
          disabled={!canStamp}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 520, damping: 30 }}
        >
          打点
          <span className="dock-stamp-key">SPACE</span>
        </motion.button>
      ) : (
        <motion.button
          type="button"
          className="dock-stamp is-auto"
          onClick={onAutoRun}
          disabled={autoDisabled || autoRunning}
          whileTap={{ scale: 0.94 }}
          transition={{ type: 'spring', stiffness: 520, damping: 30 }}
        >
          <Sparkles size={15} />
          {autoRunning ? `${Math.round(autoProgress * 100)}%` : '对齐'}
        </motion.button>
      )}
    </div>
  )
}
