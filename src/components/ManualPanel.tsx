import { Eraser, Minus, Plus } from 'lucide-react'
import { motion } from 'motion/react'
import type { LyricLine } from '../types'
import { formatTimestamp } from '../lib/format'
import { Button } from './ui/button'
import { Kbd } from './ui/kbd'
import { Switch } from './ui/switch'
import { Tooltip } from './ui/tooltip'

interface ManualPanelProps {
  selectedLine: LyricLine | null
  selectedIndex: number
  total: number
  timedCount: number
  follow: boolean
  onFollowChange: (checked: boolean) => void
  onNudge: (deltaMs: number) => void
  onClearTime: () => void
  pulseKey: number
}

export function ManualPanel({
  selectedLine,
  selectedIndex,
  total,
  timedCount,
  follow,
  onFollowChange,
  onNudge,
  onClearTime,
  pulseKey,
}: ManualPanelProps) {
  const hasTime = selectedLine?.time != null
  const progress = total > 0 ? timedCount / total : 0

  return (
    <div className="manual-panel mode-panel">
      <div className="panel-heading">
        <span className="panel-title">打点</span>
        <span className="panel-counter">
          {String(timedCount).padStart(2, '0')} <i>/</i> {String(total).padStart(2, '0')}
        </span>
      </div>
      <div className="panel-progress" aria-hidden="true">
        <motion.span
          animate={{ width: `${progress * 100}%` }}
          transition={{ type: 'spring', stiffness: 240, damping: 30 }}
        />
      </div>

      <div className="selected-card">
        <div className="selected-card-top">
          <span className="selected-index">{selectedLine ? String(selectedIndex + 1).padStart(2, '0') : '--'}</span>
          <motion.span
            key={`${selectedLine?.id}-${pulseKey}`}
            className={hasTime ? 'selected-time has-time' : 'selected-time'}
            initial={pulseKey > 0 ? { scale: 1.14, color: '#ff805a' } : false}
            animate={{ scale: 1, color: hasTime ? undefined : undefined }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          >
            {formatTimestamp(selectedLine?.time ?? null)}
          </motion.span>
        </div>
        <p className="selected-text">
          {selectedLine?.text?.trim() ? selectedLine.text : selectedLine ? '空行' : '选择一句歌词'}
        </p>
        <div className="selected-card-bottom">
          <span className="selected-meta">
            {hasTime ? '已记录' : '未打点'}
            {selectedLine?.confidence != null ? ` · ${Math.round(selectedLine.confidence * 100)}%` : ''}
          </span>
          {hasTime ? (
            <Tooltip content="清除时间">
              <button type="button" className="selected-clear" aria-label="清除时间" onClick={onClearTime}>
                <Eraser size={12} />
              </button>
            </Tooltip>
          ) : null}
        </div>
      </div>

      <div className="tap-hint" aria-label="按空格键记录当前时间">
        <Kbd className="tap-key">SPACE</Kbd>
        <span className="tap-copy">
          打点
          <small>下一句</small>
        </span>
      </div>

      <div className="nudge-row" aria-label="微调时间">
        <Tooltip content="提前 100ms">
          <Button variant="outline" size="sm" onClick={() => onNudge(-100)} disabled={!hasTime}>
            <Minus size={11} />
            100
          </Button>
        </Tooltip>
        <Tooltip content="提前 10ms">
          <Button variant="outline" size="sm" onClick={() => onNudge(-10)} disabled={!hasTime}>
            <Minus size={11} />
            10
          </Button>
        </Tooltip>
        <Tooltip content="延后 10ms">
          <Button variant="outline" size="sm" onClick={() => onNudge(10)} disabled={!hasTime}>
            <Plus size={11} />
            10
          </Button>
        </Tooltip>
        <Tooltip content="延后 100ms">
          <Button variant="outline" size="sm" onClick={() => onNudge(100)} disabled={!hasTime}>
            <Plus size={11} />
            100
          </Button>
        </Tooltip>
      </div>

      <label className="tiny-toggle">
        <span>跟随播放</span>
        <Switch checked={follow} onCheckedChange={onFollowChange} aria-label="跟随播放" />
      </label>
    </div>
  )
}
