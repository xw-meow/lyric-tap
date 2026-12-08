import { motion } from 'motion/react'
import { assetUrl, cn } from '../lib/utils'

interface BrandMarkProps {
  className?: string
  animate?: boolean
}

export function BrandMark({ className, animate = false }: BrandMarkProps) {
  return (
    <motion.img
      className={cn('brand-mark', className)}
      src={assetUrl('brand/logo.png')}
      alt=""
      aria-hidden="true"
      draggable={false}
      initial={animate ? { scale: 0.8, opacity: 0, rotate: -5 } : false}
      animate={{ scale: 1, opacity: 1, rotate: 0 }}
      transition={animate ? { type: 'spring', stiffness: 280, damping: 20 } : undefined}
    />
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
