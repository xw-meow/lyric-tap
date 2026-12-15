import { motion } from 'motion/react'
import {
  ChevronDown,
  Eraser,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { AudioAnalysis, LyricLine } from '../types'
import type { AudioPlayer } from '../hooks/useAudioPlayer'
import { formatTimestamp } from '../lib/format'
import { useI18n } from '../lib/i18n'
import { cn } from '../lib/utils'
import { Button } from './ui/button'
import { Kbd } from './ui/kbd'
import { Tooltip } from './ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Slider } from './ui/slider'
import { Waveform } from './Waveform'

interface TransportDockProps {
  player: AudioPlayer
  analysis: AudioAnalysis | null
  analysisLoading: boolean
  lines: LyricLine[]
  activeLineId: string | null
  selectedLine: LyricLine | null
  stampKey: number
  canStamp: boolean
  onSeek: (time: number) => void
  onStamp: () => void
  onNudge: (deltaMs: number) => void
  onClearTime: () => void
}

const RATES = [0.75, 0.9, 1, 1.1, 1.25]

export function TransportDock({
  player,
  analysis,
  analysisLoading,
  lines,
  activeLineId,
  selectedLine,
  stampKey,
  canStamp,
  onSeek,
  onStamp,
  onNudge,
  onClearTime,
}: TransportDockProps) {
  const { t } = useI18n()
  const hasTime = selectedLine?.time != null
  const volume = player.muted ? 0 : player.volume

  return (
    <motion.footer
      className="dock glass"
      data-tour="dock"
      aria-label={t('dock.label')}
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'spring', stiffness: 260, damping: 30, delay: 0.24 }}
    >
      <div className="dock-now">
        <span className={cn('dock-now-time', hasTime && 'has-time')}>
          {formatTimestamp(selectedLine?.time ?? null)}
        </span>
        <span className={cn('dock-now-text', !selectedLine?.text?.trim() && 'is-muted')}>
          {selectedLine?.text?.trim() || (selectedLine ? t('common.emptyLine') : t('common.notSelected'))}
        </span>
        {hasTime ? (
          <button
            type="button"
            className="dock-now-clear"
            aria-label={t('now.clearTime')}
            onClick={(event) => {
              onClearTime()
              if (event.detail > 0) event.currentTarget.blur()
            }}
          >
            <Eraser size={12} />
          </button>
        ) : null}
      </div>

      <div className="dock-bar">
        <motion.button
          type="button"
          className="dock-play"
          onClick={(event) => {
            void player.toggle()
            if (event.detail > 0) event.currentTarget.blur()
          }}
          aria-label={player.isPlaying ? t('player.pause') : t('player.play')}
          disabled={!player.isReady}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 480, damping: 26 }}
        >
          {player.isPlaying ? (
            <Pause size={18} fill="currentColor" />
          ) : (
            <Play size={19} fill="currentColor" />
          )}
        </motion.button>

        <div className="dock-time">
          <span className="dock-time-current">{formatTimestamp(player.currentTime)}</span>
          <span className="dock-time-total">/ {formatTimestamp(player.duration)}</span>
        </div>

        <div className="dock-wave">
          <Waveform
            peaks={analysis?.peaks ?? null}
            duration={player.duration || analysis?.duration || 0}
            currentTime={player.currentTime}
            lines={lines}
            activeLineId={activeLineId}
            selectedLineId={selectedLine?.id ?? null}
            loading={analysisLoading}
            onSeek={onSeek}
          />
        </div>

        <div className="dock-tools">
          <div className="dock-skip">
            <Tooltip content={t('dock.back5')}>
              <Button
                variant="quiet"
                size="icon-sm"
                aria-label={t('dock.back5')}
                onClick={() => player.skip(-5)}
                disabled={!player.isReady}
              >
                <SkipBack size={14} />
              </Button>
            </Tooltip>
            <Tooltip content={t('dock.forward5')}>
              <Button
                variant="quiet"
                size="icon-sm"
                aria-label={t('dock.forward5')}
                onClick={() => player.skip(5)}
                disabled={!player.isReady}
              >
                <SkipForward size={14} />
              </Button>
            </Tooltip>
          </div>

          <span className="dock-divider" aria-hidden="true" />

          <DropdownMenu>
            <Tooltip content={t('dock.speed')}>
              <DropdownMenuTrigger asChild>
                <Button variant="quiet" size="sm" className="rate-button" aria-label={t('dock.speed')}>
                  {player.rate}×
                  <ChevronDown size={11} />
                </Button>
              </DropdownMenuTrigger>
            </Tooltip>
            <DropdownMenuContent align="end">
              {RATES.map((rate) => (
                <DropdownMenuItem
                  key={rate}
                  onSelect={() => player.setRate(rate)}
                  className={player.rate === rate ? 'is-active' : undefined}
                >
                  <span>{rate}×</span>
                  {player.rate === rate ? <span className="menu-dot" /> : null}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <Popover>
            <Tooltip content={t('dock.volume')}>
              <PopoverTrigger asChild>
                <Button variant="quiet" size="icon-sm" aria-label={t('dock.volume')}>
                  {volume === 0 ? <VolumeX size={15} /> : <Volume2 size={15} />}
                </Button>
              </PopoverTrigger>
            </Tooltip>
            <PopoverContent className="volume-popover" align="end">
              <div className="volume-row">
                <VolumeX size={13} className="volume-icon" />
                <Slider
                  aria-label={t('dock.volume')}
                  value={volume}
                  onValueChange={player.setVolume}
                  min={0}
                  max={1}
                  step={0.02}
                />
                <span className="volume-value">{Math.round(volume * 100)}</span>
              </div>
            </PopoverContent>
          </Popover>

          {analysis?.bpm ? (
            <span className="dock-bpm" aria-label={t('dock.bpmAria', { bpm: analysis.bpm })}>
              {analysis.bpm}
              <small>BPM</small>
            </span>
          ) : null}
        </div>

        <div className="dock-nudges">
          <button
            type="button"
            className="dock-nudge"
            disabled={!hasTime}
            onClick={(event) => {
              onNudge(-10)
              if (event.detail > 0) event.currentTarget.blur()
            }}
            aria-label={t('now.nudgeEarlierAria', { ms: 10 })}
          >
            −10
          </button>
          <button
            type="button"
            className="dock-nudge"
            disabled={!hasTime}
            onClick={(event) => {
              onNudge(10)
              if (event.detail > 0) event.currentTarget.blur()
            }}
            aria-label={t('now.nudgeLaterAria', { ms: 10 })}
          >
            +10
          </button>
        </div>

        <motion.button
          type="button"
          className="dock-stamp"
          onClick={onStamp}
          disabled={!canStamp}
          whileTap={{ scale: 0.965 }}
          transition={{ type: 'spring', stiffness: 560, damping: 30 }}
        >
          <span className="dock-stamp-label">{t('dock.stamp')}</span>
          <Kbd className="dock-stamp-key">SPACE</Kbd>
          {stampKey > 0 ? (
            <motion.span
              key={stampKey}
              className="dock-stamp-ripple"
              initial={{ opacity: 0.5, scale: 0.72 }}
              animate={{ opacity: 0, scale: 1.55 }}
              transition={{ duration: 0.62, ease: 'easeOut' }}
              aria-hidden="true"
            />
          ) : null}
        </motion.button>
      </div>
    </motion.footer>
  )
}
