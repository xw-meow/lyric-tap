import { AnimatePresence, motion } from 'motion/react'
import { LoaderCircle, Sparkles } from 'lucide-react'
import type { AlignRange, AudioAnalysis } from '../types'
import { Button } from './ui/button'
import { Switch } from './ui/switch'
import { TimeField } from './TimeField'

interface AutoPanelProps {
  analysis: AudioAnalysis | null
  analysisLoading: boolean
  range: AlignRange
  onRangeChange: (range: AlignRange) => void
  preserveTimed: boolean
  onPreserveChange: (checked: boolean) => void
  running: boolean
  progress: number
  stage: string
  result: { confidence: number; count: number } | null
  untimedCount: number
  lineCount: number
  onRun: () => void
}

export function AutoPanel({
  analysis,
  analysisLoading,
  range,
  onRangeChange,
  preserveTimed,
  onPreserveChange,
  running,
  progress,
  stage,
  result,
  untimedCount,
  lineCount,
  onRun,
}: AutoPanelProps) {
  const noWork = preserveTimed && untimedCount === 0 && lineCount > 0
  const disabled = !analysis || lineCount === 0 || running || analysisLoading || noWork

  return (
    <div className="auto-panel mode-panel">
      <div className="model-head">
        <div className="model-name">
          <motion.span
            className={running ? 'model-spark is-running' : 'model-spark'}
            animate={running ? { rotate: 360 } : { rotate: 0 }}
            transition={running ? { duration: 2.4, repeat: Infinity, ease: 'linear' } : { duration: 0.2 }}
          >
            <Sparkles size={14} />
          </motion.span>
          <span>TinyAlign</span>
        </div>
        <span className="model-local">本地</span>
      </div>

      <div className="range-grid">
        <label className="range-field">
          <span>起</span>
          <TimeField
            label="对齐起始时间"
            value={range.start}
            min={0}
            max={analysis?.duration ?? 0}
            disabled={!analysis || running}
            onChange={(start) => onRangeChange({ ...range, start: Math.min(start, range.end - 0.5) })}
          />
        </label>
        <label className="range-field">
          <span>止</span>
          <TimeField
            label="对齐结束时间"
            value={range.end}
            min={0}
            max={analysis?.duration ?? 0}
            disabled={!analysis || running}
            onChange={(end) => onRangeChange({ ...range, start: range.start, end: Math.max(end, range.start + 0.5) })}
          />
        </label>
      </div>

      <label className="tiny-toggle">
        <span>保留已打点</span>
        <Switch
          checked={preserveTimed}
          onCheckedChange={onPreserveChange}
          aria-label="保留已打点"
          disabled={running}
        />
      </label>

      <Button variant="primary" size="md" className="align-button" onClick={onRun} disabled={disabled}>
        {running ? (
          <LoaderCircle size={15} className="spin" />
        ) : (
          <Sparkles size={15} />
        )}
        {running ? '对齐中…' : noWork ? '已全部打点' : preserveTimed ? `补齐 ${untimedCount} 句` : '自动对齐'}
      </Button>

      <AnimatePresence initial={false}>
        {running ? (
          <motion.div
            className="align-status"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="align-track">
              <motion.span animate={{ width: `${Math.max(4, progress * 100)}%` }} transition={{ duration: 0.25 }} />
            </div>
            <div className="align-stage">
              <span>{stage}</span>
              <span>{Math.round(progress * 100)}%</span>
            </div>
          </motion.div>
        ) : result ? (
          <motion.div
            className="align-result"
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.24 }}
          >
            <span>{result.count} 句</span>
            <span className="result-divider" />
            <span>置信 {Math.round(result.confidence * 100)}%</span>
          </motion.div>
        ) : analysisLoading ? (
          <div className="align-stage is-idle">分析音频</div>
        ) : (
          <div className="align-stage is-idle">{lineCount === 0 ? '等待歌词' : '就绪'}</div>
        )}
      </AnimatePresence>
    </div>
  )
}
