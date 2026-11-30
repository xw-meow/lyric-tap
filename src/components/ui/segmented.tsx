import { motion } from 'motion/react'
import { useId, type ReactNode } from 'react'
import { cn } from '../../lib/utils'

export interface SegmentedOption<T extends string> {
  value: T
  label: string
  icon?: ReactNode
}

interface SegmentedProps<T extends string> {
  value: T
  options: SegmentedOption<T>[]
  onChange: (value: T) => void
  ariaLabel: string
  className?: string
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
}: SegmentedProps<T>) {
  const layoutId = useId()
  return (
    <div className={cn('segmented', className)} role="tablist" aria-label={ariaLabel}>
      {options.map((option) => {
        const active = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={cn('segmented-item', active && 'is-active')}
            onClick={(event) => {
              onChange(option.value)
              if (event.detail > 0) event.currentTarget.blur()
            }}
          >
            {active ? (
              <motion.span
                className="segmented-indicator"
                layoutId={`segmented-${layoutId}`}
                transition={{ type: 'spring', stiffness: 520, damping: 38 }}
              />
            ) : null}
            <span className="segmented-inner">
              {option.icon}
              {option.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}
