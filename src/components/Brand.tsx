import { cn } from '../lib/utils'

interface BrandProps {
  compact?: boolean
  className?: string
}

export function Brand({ compact = false, className }: BrandProps) {
  return (
    <div className={cn('brand', compact && 'is-compact', className)} aria-label="词拍 LyricTap">
      <img className="brand-mark" src="/brand/mark.svg" alt="" width={30} height={30} />
      <span className="brand-copy">
        <span className="brand-wordmark">词拍</span>
        {!compact && <span className="brand-en">LYRICTAP</span>}
      </span>
    </div>
  )
}
