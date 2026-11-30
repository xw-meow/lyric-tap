import { motion } from 'motion/react'
import { AudioLines, Sparkles } from 'lucide-react'
import type { AlignRange, AppMode, AudioAnalysis, LyricLine, Project } from '../types'
import { formatClock } from '../lib/format'
import { countLyricLines } from '../lib/lyrics'
import { Segmented } from './ui/segmented'
import { SettingsPopover } from './SettingsPopover'
import { AutoPanel } from './AutoPanel'

interface MobileStudioProps {
  project: Project
  coverSrc: string
  mode: AppMode
  onModeChange: (mode: AppMode) => void
  duration: number
  timedCount: number
  offsetMs: number
  onOffsetChange: (value: number) => void
  follow: boolean
  onFollowChange: (checked: boolean) => void
  analysis: AudioAnalysis | null
  analysisLoading: boolean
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
  selectedLine: LyricLine | null
}

export function MobileStudio({
  project,
  coverSrc,
  mode,
  onModeChange,
  duration,
  timedCount,
  offsetMs,
  onOffsetChange,
  follow,
  onFollowChange,
  analysis,
  analysisLoading,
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
  selectedLine,
}: MobileStudioProps) {
  const lineCount = countLyricLines(project.lyrics)

  return (
    <div className="mobile-studio">
      <div className="mobile-studio-row">
        <div className="mobile-track">
          <img className="mobile-cover" src={coverSrc} alt="" width={34} height={34} />
          <div className="mobile-track-text">
            <span className="mobile-title">{project.title}</span>
            <span className="mobile-meta">
              {formatClock(duration)} · {timedCount}/{lineCount}
            </span>
          </div>
        </div>
        <div className="mobile-mode">
          <Segmented
            value={mode}
            onChange={onModeChange}
            ariaLabel="打点方式"
            options={[
              { value: 'manual', label: '打点', icon: <AudioLines size={12} /> },
              { value: 'auto', label: '自动', icon: <Sparkles size={12} /> },
            ]}
          />
        </div>
        <SettingsPopover
          offsetMs={offsetMs}
          onOffsetChange={onOffsetChange}
          follow={follow}
          onFollowChange={onFollowChange}
          compact
        />
      </div>

      {mode === 'auto' ? (
        <motion.div
          className="mobile-auto-wrap"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        >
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
          {selectedLine ? <span className="sr-only">当前选择 {selectedLine.text}</span> : null}
        </motion.div>
      ) : null}
    </div>
  )
}
