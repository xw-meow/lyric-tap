import { RotateCcw, SlidersHorizontal } from 'lucide-react'
import { formatOffset } from '../lib/format'
import { Button } from './ui/button'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Slider } from './ui/slider'
import { Switch } from './ui/switch'
import { Tooltip } from './ui/tooltip'

interface SettingsPopoverProps {
  offsetMs: number
  onOffsetChange: (value: number) => void
  follow: boolean
  onFollowChange: (value: boolean) => void
  compact?: boolean
}

export function SettingsPopover({
  offsetMs,
  onOffsetChange,
  follow,
  onFollowChange,
  compact,
}: SettingsPopoverProps) {
  return (
    <Popover>
      <Tooltip content="设置">
        <PopoverTrigger asChild>
          <Button
            variant="quiet"
            size={compact ? 'icon-sm' : 'icon'}
            aria-label="设置"
            className="settings-trigger"
          >
            <SlidersHorizontal size={compact ? 15 : 16} />
          </Button>
        </PopoverTrigger>
      </Tooltip>
      <PopoverContent className="settings-popover" align="start">
        <div className="settings-head">
          <span className="settings-title">打点补偿</span>
          <button
            type="button"
            className="settings-reset"
            onClick={() => onOffsetChange(0)}
            aria-label="重置补偿"
          >
            <RotateCcw size={11} />
            归零
          </button>
        </div>
        <div className="settings-offset-row">
          <Slider
            aria-label="打点补偿"
            value={offsetMs}
            onValueChange={(value) => onOffsetChange(Math.round(value))}
            min={-300}
            max={300}
            step={10}
          />
          <span className="settings-offset-value">{formatOffset(offsetMs)}</span>
        </div>
        <label className="settings-toggle">
          <span>跟随播放</span>
          <Switch checked={follow} onCheckedChange={onFollowChange} aria-label="跟随播放" />
        </label>
      </PopoverContent>
    </Popover>
  )
}
