import { motion } from 'motion/react'
import {
  ChevronDown,
  Pause,
  Play,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
} from 'lucide-react'
import type { AudioAnalysis, LyricLine } from '../types'
import type { AudioPlayer } from '../hooks/useAudioPlayer'
import { formatTimestamp } from '../lib/format'
import { Button } from './ui/button'
import { Tooltip } from './ui/tooltip'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from './ui/dropdown-menu'
import { Popover, PopoverContent, PopoverTrigger } from './ui/popover'
import { Slider } from './ui/slider'
import { Waveform } from './Waveform'

interface TransportProps {
  player: AudioPlayer
  analysis: AudioAnalysis | null
  analysisLoading: boolean
  lines: LyricLine[]
  activeLineId: string | null
  selectedLineId: string | null
  onSeek: (time: number) => void
}

const RATES = [0.75, 0.9, 1, 1.1, 1.25]

export function Transport({
  player,
  analysis,
  analysisLoading,
  lines,
  activeLineId,
  selectedLineId,
  onSeek,
}: TransportProps) {
  return (
    <section className="transport" aria-label="播放控制">
      <div className="transport-left">
        <motion.button
          type="button"
          className="play-button"
          aria-label={player.isPlaying ? '暂停' : '播放'}
          onClick={(event) => {
            void player.toggle()
            if (event.detail > 0) event.currentTarget.blur()
          }}
          disabled={!player.isReady}
          whileTap={{ scale: 0.92 }}
          transition={{ type: 'spring', stiffness: 500, damping: 28 }}
        >
          {player.isPlaying ? <Pause size={19} fill="currentColor" /> : <Play size={20} fill="currentColor" />}
        </motion.button>
        <div className="time-readout">
          <span className="time-current">{formatTimestamp(player.currentTime)}</span>
          <span className="time-total">/ {formatTimestamp(player.duration)}</span>
        </div>
      </div>

      <div className="transport-center">
        <Waveform
          peaks={analysis?.peaks ?? null}
          duration={player.duration || analysis?.duration || 0}
          currentTime={player.currentTime}
          lines={lines}
          activeLineId={activeLineId}
          selectedLineId={selectedLineId}
          loading={analysisLoading}
          onSeek={onSeek}
        />
      </div>

      <div className="transport-right">
        <div className="transport-skip">
          <Tooltip content="后退 5 秒">
            <Button
              variant="quiet"
              size="icon-sm"
              aria-label="后退 5 秒"
              onClick={() => player.skip(-5)}
              disabled={!player.isReady}
            >
              <RotateCcw size={15} />
            </Button>
          </Tooltip>
          <Tooltip content="前进 5 秒">
            <Button
              variant="quiet"
              size="icon-sm"
              aria-label="前进 5 秒"
              onClick={() => player.skip(5)}
              disabled={!player.isReady}
            >
              <RotateCw size={15} />
            </Button>
          </Tooltip>
        </div>

        <span className="transport-divider" />

        <DropdownMenu>
          <Tooltip content="播放速度">
            <DropdownMenuTrigger asChild>
              <Button variant="quiet" size="sm" className="rate-button" aria-label="播放速度">
                {player.rate}×
                <ChevronDown size={12} />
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
          <Tooltip content="音量">
            <PopoverTrigger asChild>
              <Button variant="quiet" size="icon-sm" aria-label="音量">
                {player.muted || player.volume === 0 ? <VolumeX size={16} /> : <Volume2 size={16} />}
              </Button>
            </PopoverTrigger>
          </Tooltip>
          <PopoverContent className="volume-popover">
            <div className="volume-row">
              <VolumeX size={13} className="volume-icon" />
              <Slider
                aria-label="音量"
                value={player.muted ? 0 : player.volume}
                onValueChange={player.setVolume}
                min={0}
                max={1}
                step={0.02}
              />
              <span className="volume-value">{Math.round((player.muted ? 0 : player.volume) * 100)}</span>
            </div>
          </PopoverContent>
        </Popover>

        {analysis?.bpm ? (
          <span className="transport-bpm" aria-label={`速度 ${analysis.bpm} BPM`}>
            {analysis.bpm}
            <small>BPM</small>
          </span>
        ) : null}
      </div>
    </section>
  )
}
