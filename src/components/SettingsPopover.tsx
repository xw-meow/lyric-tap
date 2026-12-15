import { LocateFixed, SlidersHorizontal, RotateCcw } from 'lucide-react'
import { formatOffset } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { cn } from '../lib/utils'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Slider } from './ui/slider'

interface SettingsPopoverProps {
  offsetMs: number
  onOffsetChange: (value: number) => void
}

export function SettingsPopover({ offsetMs, onOffsetChange }: SettingsPopoverProps) {
  const { t } = useI18n()
  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn('now-chip', offsetMs !== 0 && 'is-on')}
          aria-label={t('settings.offsetAria', { offset: formatOffset(offsetMs) })}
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
          <span className="settings-title">{t('settings.offset')}</span>
          <span className="settings-value">{formatOffset(offsetMs)}</span>
        </div>
        <div className="settings-offset-row">
          <Slider
            aria-label={t('settings.offset')}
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
            aria-label={t('settings.resetOffset')}
          >
            <RotateCcw size={11} />
            {t('settings.zero')}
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
  const { t } = useI18n()
  return (
    <button
      type="button"
      className={cn('now-chip', follow && 'is-on')}
      aria-pressed={follow}
      aria-label={t('settings.followAria')}
      onClick={(event) => {
        onChange(!follow)
        if (event.detail > 0) event.currentTarget.blur()
      }}
    >
      <LocateFixed size={12} />
      <span className="now-chip-value">{t('settings.follow')}</span>
    </button>
  )
}

