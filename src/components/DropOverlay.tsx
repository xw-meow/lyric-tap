import { motion } from 'motion/react'
import { Upload } from 'lucide-react'

export function DropOverlay() {
  return (
    <motion.div
      className="drop-overlay"
      initial={{ opacity: 0, scale: 0.99 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.995 }}
      transition={{ duration: 0.2 }}
      aria-hidden="true"
    >
      <div className="drop-inner">
        <span className="drop-icon">
          <Upload size={22} />
        </span>
        <span className="drop-title">松手导入</span>
        <span className="drop-copy">音频 · LRC · 文本</span>
      </div>
    </motion.div>
  )
}
