import { AudioLines, Keyboard, Pause, Play, Sparkles } from 'lucide-react'
import { motion } from 'motion/react'
import type { AlignRange, AppMode, AudioAnalysis, LyricLine, Project } from '../types'
import type { AudioPlayer } from '../hooks/useAudioPlayer'
import { formatClock, formatDurationShort } from '../lib/format'
import { countLyricLines, getTimedLyricLines } from '../lib/lyrics'
import { Button } from './ui/button'
import { Segmented } from './ui/segmented'
import { Tooltip } from './ui/tooltip'
import { AutoPanel } from './AutoPanel'
import { CoverArt } from './CoverArt'
import { Equalizer } from './Equalizer'
import { ManualPanel } from './ManualPanel'
import { SettingsPopover } from './SettingsPopover'

interface SidebarProps {
  project: Project
  coverSrc: string
  player: AudioPlayer
  analysis: AudioAnalysis | null
  analysisLoading: boolean
  mode: AppMode
  onModeChange: (mode: AppMode) => void
  selectedLine: LyricLine | null
  selectedIndex: number
  timedCount: number
  follow: boolean
  onFollowChange: (checked: boolean) => void
  onNudge: (deltaMs: number) => void
  onClearTime: () => void
  offsetMs: number
  onOffsetChange: (value: number) => void
  autoRange: AlignRange
  onAutoRangeChange: (range: AlignRange) => void
  preserveTimed: boolean
  onPreserveChange: (checked: boolean) => void
  autoRunning: boolean
  autoProgress: number
  autoStage: string
  autoResult: { confidence: number; count: number } | null
  untimedCount: number
  onAutoRun: () => void
  onOpenShortcuts: () => void
  pulseKey: number
}

export function Sidebar({
  project,
  coverSrc,
  player,
  analysis,
  analysisLoading,
  mode,
  onModeChange,
  selectedLine,
  selectedIndex,
  timedCount,
  follow,
  onFollowChange,
  onNudge,
  onClearTime,
  offsetMs,
  onOffsetChange,
  autoRange,
  onAutoRangeChange,
  preserveTimed,
  onPreserveChange,
  autoRunning,
  autoProgress,
  autoStage,
  autoResult,
  untimedCount,
  onAutoRun,
  onOpenShortcuts,
  pulseKey,
}: SidebarProps) {
  const lineCount = countLyricLines(project.lyrics)
  const avgGap =
    timedCount > 1
      ? (() => {
          const times = getTimedLyricLines(project.lyrics).map((line) => line.time)
          return times.length > 1 ? (times[times.length - 1] - times[0]) / (times.length - 1) : 0
        })()
      : 0

  return (
    <aside className="sidebar">
      <section className="track-card">
        <button
          type="button"
          className="cover-button"
          onClick={(event) => {
            void player.toggle()
            if (event.detail > 0) event.currentTarget.blur()
          }}
          disabled={!player.isReady}
          aria-label={player.isPlaying ? '暂停' : '播放'}
        >
          <CoverArt src={coverSrc} alt={`${project.title} 封面`} />
          <span className="cover-veil" />
          <span className="cover-action">
            {player.isPlaying ? <Pause size={16} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
          </span>
          {project.source === 'demo' ? <span className="cover-demo">DEMO</span> : null}
          <span className="cover-eq">
            <Equalizer playing={player.isPlaying} />
          </span>
        </button>

        <div className="track-info">
          <h2 className="track-title" title={project.title}>
            {project.title}
          </h2>
          <p className="track-artist">{project.artist}</p>
          <div className="track-facts">
            <span>{formatClock(player.duration || analysis?.duration || 0)}</span>
            <span className="fact-dot" />
            <span>{analysis?.bpm ? `${analysis.bpm} BPM` : 'BPM --'}</span>
            <span className="fact-dot" />
            <span>{lineCount} 句</span>
          </div>
          {avgGap > 0 ? (
            <div className="track-subfact">
              <span>平均间隔</span>
              <span>{formatDurationShort(avgGap)}</span>
            </div>
          ) : null}
        </div>
      </section>

      <div className="mode-switch-wrap">
        <Segmented
          value={mode}
          onChange={onModeChange}
          ariaLabel="打点方式"
          options={[
            { value: 'manual', label: '打点', icon: <AudioLines size={13} /> },
            { value: 'auto', label: '自动', icon: <Sparkles size={13} /> },
          ]}
        />
      </div>

      <motion.div
        key={mode}
        className="mode-panel-wrap"
        initial={{ opacity: 0, y: 5 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        {mode === 'manual' ? (
          <ManualPanel
            selectedLine={selectedLine}
            selectedIndex={selectedIndex}
            total={lineCount}
            timedCount={timedCount}
            follow={follow}
            onFollowChange={onFollowChange}
            onNudge={onNudge}
            onClearTime={onClearTime}
            pulseKey={pulseKey}
          />
        ) : (
          <AutoPanel
            analysis={analysis}
            analysisLoading={analysisLoading}
            range={autoRange}
            onRangeChange={onAutoRangeChange}
            preserveTimed={preserveTimed}
            onPreserveChange={onPreserveChange}
            running={autoRunning}
            progress={autoProgress}
            stage={autoStage}
            result={autoResult}
            untimedCount={untimedCount}
            lineCount={lineCount}
            onRun={onAutoRun}
          />
        )}
      </motion.div>

      <div className="sidebar-footer">
        <SettingsPopover
          offsetMs={offsetMs}
          onOffsetChange={onOffsetChange}
          follow={follow}
          onFollowChange={onFollowChange}
        />
        <Tooltip content="快捷键">
          <Button variant="quiet" size="icon" aria-label="快捷键" onClick={onOpenShortcuts}>
            <Keyboard size={16} />
          </Button>
        </Tooltip>
        <span className="sidebar-footer-spacer" />
        <span className="sidebar-footnote">{timedCount}/{lineCount}</span>
      </div>
    </aside>
  )
}
