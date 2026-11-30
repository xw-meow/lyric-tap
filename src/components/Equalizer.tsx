import { cn } from '../lib/utils'

export function Equalizer({ playing, className }: { playing: boolean; className?: string }) {
  return (
    <span className={cn('equalizer', playing && 'is-playing', className)} aria-hidden="true">
      <span />
      <span />
      <span />
      <span />
    </span>
  )
}
