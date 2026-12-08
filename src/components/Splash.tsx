import { motion } from 'motion/react'
import { Brand } from './Brand'

export function Splash() {
  return (
    <motion.div
      className="splash"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.42, ease: [0.16, 1, 0.3, 1] } }}
      aria-hidden="true"
    >
      <div className="splash-inner">
        <Brand full animate />
        <div className="splash-line">
          <motion.span
            initial={{ scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{ duration: 1.05, ease: [0.16, 1, 0.3, 1], delay: 0.12 }}
          />
        </div>
      </div>
    </motion.div>
  )
}
