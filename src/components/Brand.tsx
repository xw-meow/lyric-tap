import { motion } from 'motion/react'
import { cn } from '../lib/utils'

interface BrandMarkProps {
  className?: string
  animate?: boolean
}

const BARS = [
  { x: 3, y: 9, height: 10 },
  { x: 10.5, y: 3.5, height: 21 },
  { x: 18, y: 11, height: 6 },
]

export function BrandMark({ className, animate = false }: BrandMarkProps) {
  return (
    <svg className={cn('brand-mark', className)} viewBox="0 0 30 28" fill="none" aria-hidden="true">
      {BARS.map((bar, index) => (
        <motion.rect
          key={bar.x}
          x={bar.x}
          y={bar.y}
          width={3}
          height={bar.height}
          rx={1.5}
          fill="currentColor"
          style={{ transformOrigin: `${bar.x + 1.5}px 14px` }}
          initial={animate ? { scaleY: 0.1, opacity: 0 } : false}
          animate={{ scaleY: 1, opacity: 1 }}
          transition={
            animate
              ? { delay: 0.06 * index, type: 'spring', stiffness: 320, damping: 20 }
              : undefined
          }
        />
      ))}
      <motion.circle
        cx={25.4}
        cy={14}
        r={2.7}
        fill="var(--accent)"
        style={{ transformOrigin: '25.4px 14px' }}
        initial={animate ? { scale: 0, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ delay: animate ? 0.28 : 0, type: 'spring', stiffness: 380, damping: 16 }}
      />
    </svg>
  )
}

interface BrandProps {
  compact?: boolean
  full?: boolean
  animate?: boolean
  className?: string
}

export function Brand({ compact = false, full = false, animate = false, className }: BrandProps) {
  return (
    <span className={cn('brand', compact && 'is-compact', className)} aria-label="词拍 LyricTap">
      <BrandMark animate={animate} className="brand-svg" />
      {!compact ? (
        <span className="brand-copy">
          <span className="brand-word">词拍</span>
          {full ? <span className="brand-en">LYRICTAP</span> : null}
        </span>
      ) : null}
    </span>
  )
}
