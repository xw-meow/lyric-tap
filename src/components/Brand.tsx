import { motion } from 'motion/react'
import { cn } from '../lib/utils'

interface BrandMarkProps {
  className?: string
  animate?: boolean
}

export function BrandMark({ className, animate = false }: BrandMarkProps) {
  return (
    <svg className={cn('brand-mark', className)} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <motion.rect
        x={4}
        y={4}
        width={56}
        height={56}
        rx={16}
        fill="#1d1b2e"
        style={{ transformOrigin: '32px 32px' }}
        initial={animate ? { scale: 0.8, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={animate ? { type: 'spring', stiffness: 300, damping: 22 } : undefined}
      />
      <motion.path
        d="M16 38h32"
        fill="none"
        stroke="#fff6ec"
        strokeWidth={4}
        strokeLinecap="round"
        initial={animate ? { pathLength: 0, opacity: 0 } : false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={animate ? { duration: 0.55, delay: 0.12, ease: [0.16, 1, 0.3, 1] } : undefined}
      />
      <motion.circle
        cx={48}
        cy={38}
        r={5}
        fill="var(--accent)"
        style={{ transformOrigin: '48px 38px' }}
        initial={animate ? { scale: 0, opacity: 0 } : false}
        animate={{ scale: 1, opacity: 1 }}
        transition={animate ? { delay: 0.42, type: 'spring', stiffness: 380, damping: 16 } : undefined}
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
