import { AnimatePresence, motion } from 'motion/react'
import { Check, Info, TriangleAlert } from 'lucide-react'
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'

type ToastTone = 'default' | 'success' | 'error'

interface ToastItem {
  id: number
  title: string
  description?: string
  tone: ToastTone
}

interface ToastContextValue {
  toast: (title: string, options?: { description?: string; tone?: ToastTone; duration?: number }) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const idRef = useRef(0)
  const timers = useRef(new Map<number, ReturnType<typeof setTimeout>>())

  const dismiss = useCallback((id: number) => {
    setItems((current) => current.filter((item) => item.id !== id))
    const timer = timers.current.get(id)
    if (timer) clearTimeout(timer)
    timers.current.delete(id)
  }, [])

  const toast = useCallback<ToastContextValue['toast']>((title, options) => {
    const id = ++idRef.current
    const item: ToastItem = {
      id,
      title,
      description: options?.description,
      tone: options?.tone ?? 'default',
    }
    setItems((current) => [...current.slice(-2), item])
    const timer = setTimeout(() => dismiss(id), options?.duration ?? 2800)
    timers.current.set(id, timer)
  }, [dismiss])

  useEffect(() => {
    const currentTimers = timers.current
    return () => {
      currentTimers.forEach((timer) => clearTimeout(timer))
      currentTimers.clear()
    }
  }, [])

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="toast-viewport" aria-live="polite" aria-atomic="false">
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <motion.div
              key={item.id}
              className={`toast toast-${item.tone}`}
              role="status"
              initial={{ opacity: 0, y: 14, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98, transition: { duration: 0.16 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              onClick={() => dismiss(item.id)}
            >
              <span className="toast-icon" aria-hidden="true">
                {item.tone === 'success' ? (
                  <Check size={15} strokeWidth={2.2} />
                ) : item.tone === 'error' ? (
                  <TriangleAlert size={15} strokeWidth={1.9} />
                ) : (
                  <Info size={15} strokeWidth={1.9} />
                )}
              </span>
              <span className="toast-copy">
                <span className="toast-title">{item.title}</span>
                {item.description ? <span className="toast-description">{item.description}</span> : null}
              </span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  )
}

export function useToast() {
  const context = useContext(ToastContext)
  if (!context) throw new Error('useToast must be used inside ToastProvider')
  return context
}
