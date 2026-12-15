import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from 'react'
import { useI18n, type MessageKey } from '../lib/i18n'
import { Button } from './ui/button'
import { Kbd } from './ui/kbd'

interface TourStep {
  target: string
  title: string
  body: ReactNode
}

type Translate = (key: MessageKey, params?: Record<string, string | number>) => string

function buildSteps(t: Translate): TourStep[] {
  return [
    {
      target: '[data-tour="lyrics"]',
      title: t('tour.step1Title'),
      body: (
        <>
          {t('tour.step1Before')}
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          {t('tour.step1After')}
        </>
      ),
    },
    {
      target: '[data-tour="dock"]',
      title: t('tour.step2Title'),
      body: (
        <>
          {t('tour.step2Before')}
          <Kbd>Space</Kbd>
          {t('tour.step2Between')}
          <Kbd>K</Kbd>
          {t('tour.step2After')}
        </>
      ),
    },
    {
      target: '[data-tour="selection"]',
      title: t('tour.step3Title'),
      body: (
        <>
          {t('tour.step3Before')}
          <Kbd>[</Kbd>
          <Kbd>]</Kbd>
          {t('tour.step3Between')}
          <Kbd>Shift</Kbd>
          {t('tour.step3After')}
        </>
      ),
    },
    {
      target: '[data-tour="actions"]',
      title: t('tour.step4Title'),
      body: (
        <>
          {t('tour.step4Before')}
          <Kbd>P</Kbd>
          {t('tour.step4After')}
        </>
      ),
    },
  ]
}

interface GuideTourProps {
  open: boolean
  onClose: () => void
}

interface Spot {
  top: number
  left: number
  width: number
  height: number
}

const CARD_WIDTH = 340
const CARD_HEIGHT = 236
const PAD = 20

function measure(target: string): Spot | null {
  const element = document.querySelector(target)
  if (!(element instanceof HTMLElement)) return null
  const rect = element.getBoundingClientRect()
  if (rect.width === 0 || rect.height === 0) return null
  return { top: rect.top, left: rect.left, width: rect.width, height: rect.height }
}

export function GuideTour({ open, onClose }: GuideTourProps) {
  const { t } = useI18n()
  const steps = useMemo(() => buildSteps(t), [t])
  const [index, setIndex] = useState(0)
  const [spot, setSpot] = useState<Spot | null>(null)
  const [viewport, setViewport] = useState({ width: 0, height: 0 })
  const maskId = `tour-mask-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const cardRef = useRef<HTMLDivElement>(null)
  const step = steps[index] ?? steps[0]
  const last = index === steps.length - 1

  useEffect(() => {
    if (!open) return
    setIndex(0)
  }, [open])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    const update = () => {
      if (cancelled) return
      setViewport({ width: window.innerWidth, height: window.innerHeight })
      const element = document.querySelector(step.target)
      if (element instanceof HTMLElement) {
        element.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'smooth' })
      }
      requestAnimationFrame(() => {
        if (!cancelled) setSpot(measure(step.target))
      })
    }
    update()
    const timer = window.setTimeout(update, 260)
    window.addEventListener('resize', update)
    window.addEventListener('scroll', update, true)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
      window.removeEventListener('resize', update)
      window.removeEventListener('scroll', update, true)
    }
  }, [open, index, step.target])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      } else if (event.key === 'ArrowRight' || event.key === 'Enter') {
        event.preventDefault()
        if (last) onClose()
        else setIndex((value) => Math.min(steps.length - 1, value + 1))
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        setIndex((value) => Math.max(0, value - 1))
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    requestAnimationFrame(() => cardRef.current?.focus())
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [open, last, onClose, steps.length])

  const cardPosition = (() => {
    const width = Math.min(CARD_WIDTH, viewport.width - PAD * 2)
    if (!spot) {
      return {
        width,
        top: Math.max(PAD, viewport.height / 2 - CARD_HEIGHT / 2),
        left: Math.max(PAD, viewport.width / 2 - width / 2),
      }
    }
    const left = Math.min(Math.max(PAD, spot.left + spot.width / 2 - width / 2), viewport.width - width - PAD)
    const below = spot.top + spot.height + 16
    const above = spot.top - CARD_HEIGHT - 16
    let top = below + CARD_HEIGHT <= viewport.height - PAD ? below : Math.max(PAD, above)
    if (top < 74) {
      top = Math.min(Math.max(74, spot.top + 12), Math.max(PAD, viewport.height - CARD_HEIGHT - PAD))
    }
    return { width, top, left }
  })()

  if (!open) return null

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label={t('tour.label')}>
      <svg className="tour-mask" aria-hidden="true">
        <defs>
          <mask id={maskId} maskUnits="userSpaceOnUse" x={0} y={0} width={viewport.width} height={viewport.height}>
            <rect x={0} y={0} width={viewport.width} height={viewport.height} fill="white" />
            {spot ? (
              <rect
                x={spot.left - 8}
                y={spot.top - 8}
                width={spot.width + 16}
                height={spot.height + 16}
                rx={20}
                fill="black"
              />
            ) : null}
          </mask>
        </defs>
        <rect x={0} y={0} width="100%" height="100%" fill="rgba(24, 20, 44, 0.46)" mask={`url(#${maskId})`} />
      </svg>

      {spot ? (
        <motion.span
          className="tour-spot"
          initial={false}
          animate={{
            top: spot.top - 8,
            left: spot.left - 8,
            width: spot.width + 16,
            height: spot.height + 16,
          }}
          transition={{ type: 'spring', stiffness: 380, damping: 34 }}
          aria-hidden="true"
        />
      ) : null}

      <motion.div
        ref={cardRef}
        className="tour-card"
        style={{ width: cardPosition.width, top: cardPosition.top, left: cardPosition.left }}
        initial={{ opacity: 0, y: 10, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        tabIndex={-1}
      >
        <div className="tour-head">
          <span className="tour-step">
            {String(index + 1).padStart(2, '0')} / {String(steps.length).padStart(2, '0')}
          </span>
          <span className="tour-dots" aria-hidden="true">
            {steps.map((item, dot) => (
              <i key={item.title} className={dot === index ? 'is-active' : undefined} />
            ))}
          </span>
        </div>
        <h2 className="tour-title">{step.title}</h2>
        <p className="tour-text">{step.body}</p>
        <div className="tour-actions">
          <Button variant="ghost" size="sm" className="tour-skip" onClick={onClose}>
            {t('tour.skip')}
          </Button>
          <span className="tour-spacer" />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
            disabled={index === 0}
          >
            {t('tour.prev')}
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => {
              if (last) onClose()
              else setIndex((value) => Math.min(steps.length - 1, value + 1))
            }}
          >
            {last ? t('tour.start') : t('tour.next')}
          </Button>
        </div>
      </motion.div>

      <AnimatePresence>
        {!spot ? (
          <motion.span
            className="tour-hint"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            {t('tour.hint')}
          </motion.span>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
