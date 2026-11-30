import { cn } from '../lib/utils'

interface CoverArtProps {
  src: string
  alt: string
  className?: string
  draggable?: boolean
}

export function CoverArt({ src, alt, className, draggable = false }: CoverArtProps) {
  return (
    <img
      className={cn('cover-art', className)}
      src={src}
      alt={alt}
      width={800}
      height={800}
      draggable={draggable}
    />
  )
}
