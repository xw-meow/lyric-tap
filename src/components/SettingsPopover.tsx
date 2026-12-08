import { LocateFixed, SlidersHorizontal, RotateCcw } from 'lucide-react'
import { formatOffset } from '../lib/format'
import { cn } from '../lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Slider } from './ui/slider'

interface SettingsPopoverProps {
  offsetMs: number
  onOffsetChange: (value: number) => void
}

export function SettingsPopover({ offsetMs, onOffsetChange }: SettingsPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn('now-chip', offsetMs !== 0 && 'is-on')}
          aria-label={`打点补偿 ${formatOffset(offsetMs)}`}
          onClick={(event) => {
            if (event.detail > 0) event.currentTarget.blur()
          }}
        >
          <SlidersHorizontal size={12} />
          <span className="now-chip-value">{formatOffset(offsetMs)}</span>
        </button>
      </PopoverTrigger>
      <PopoverContent className="settings-popover" align="start" side="top">
        <div className="settings-head">
          <span className="settings-title">打点补偿</span>
          <span className="settings-value">{formatOffset(offsetMs)}</span>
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
        </div>
        <div className="settings-foot">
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
      </PopoverContent>
    </Popover>
  )
}

export function FollowChip({
  follow,
  onChange,
}: {
  follow: boolean
  onChange: (checked: boolean) => void
}) {
  return (
    <button
      type="button"
      className={cn('now-chip', follow && 'is-on')}
      aria-pressed={follow}
      aria-label="跟随播放"
      onClick={(event) => {
        onChange(!follow)
        if (event.detail > 0) event.currentTarget.blur()
      }}
    >
      <LocateFixed size={12} />
      <span className="now-chip-value">跟随</span>
    </button>
  )
}

