import { motion } from 'motion/react'
import { Upload } from 'lucide-react'
import { useI18n } from '../lib/i18n'

export function DropOverlay() {
  const { t } = useI18n()
  return (
    <motion.div
      className="drop-overlay"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.16 } }}
      transition={{ duration: 0.18 }}
      aria-hidden="true"
    >
      <motion.div
        className="drop-frame"
        initial={{ scale: 0.985, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 320, damping: 26 }}
      >
        <span className="drop-icon">
          <Upload size={22} />
        </span>
        <p className="drop-title">{t('drop.title')}</p>
      </motion.div>
    </motion.div>
  )
}
