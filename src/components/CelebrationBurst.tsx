import { motion } from 'motion/react'
import { useEffect, useMemo, useState } from 'react'

export interface CelebrationPoint {
  key: number
  x: number
  y: number
}

interface CelebrationBurstProps {
  burst: CelebrationPoint | null
}

const CREAM = '#f0e8db'
const EMBER = '#ff6a3d'

export function CelebrationBurst({ burst }: CelebrationBurstProps) {
  const [active, setActive] = useState<CelebrationPoint | null>(null)

  useEffect(() => {
    if (!burst) return
    setActive(burst)
    const timer = window.setTimeout(() => setActive(null), 1800)
    return () => window.clearTimeout(timer)
  }, [burst])

  const particles = useMemo(() => {
    if (!active) return []
    return Array.from({ length: 30 }, (_, index) => {
      const spread = ((index % 15) - 7) / 7
      const angle = (-90 + spread * 46) * (Math.PI / 180)
      const distance = 130 + ((index * 47) % 230)
      return {
        id: `${active.key}-${index}`,
        x: Math.cos(angle) * distance,
        y: Math.sin(angle) * distance,
        delay: (index % 6) * 0.024,
        rotate: spread * 180 + (index % 3) * 40,
        height: 10 + ((index * 19) % 22),
        width: index % 4 === 0 ? 3.5 : 2,
        color: index % 4 === 0 ? EMBER : CREAM,
        duration: 0.9 + ((index * 7) % 45) / 100,
      }
    })
  }, [active])

  if (!active) return null

  return (
    <div
      className="celebration"
      style={{ left: active.x, top: active.y }}
      aria-hidden="true"
    >
      <motion.span
        className="celebration-flash"
        initial={{ opacity: 0.55, scale: 0.5 }}
        animate={{ opacity: 0, scale: 1.9 }}
        transition={{ duration: 0.85, ease: 'easeOut' }}
      />
      <motion.span
        className="celebration-ring"
        initial={{ opacity: 0.65, scale: 0.15 }}
        animate={{ opacity: 0, scale: 2.4 }}
        transition={{ duration: 0.72, ease: 'easeOut' }}
      />
      {particles.map((particle) => (
        <motion.span
          key={particle.id}
          className="celebration-particle"
          style={{
            width: particle.width,
            height: particle.height,
            background: particle.color,
          }}
          initial={{ x: 0, y: 0, opacity: 0, scale: 0.55, rotate: 0 }}
          animate={{
            x: particle.x,
            y: particle.y,
            opacity: [0, 1, 1, 0],
            scale: [0.55, 1, 0.85],
            rotate: particle.rotate,
          }}
          transition={{
            duration: particle.duration,
            delay: particle.delay,
            ease: [0.16, 1, 0.3, 1],
          }}
        />
      ))}
    </div>
  )
}
