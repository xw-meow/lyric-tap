import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { ArrowUpRight, Github, History, LoaderCircle, Play, Upload } from 'lucide-react'
import { DEMO_ARTIST, DEMO_COVER_URL, DEMO_TITLE, GITHUB_URL } from '../data/demo'
import { useI18n } from '../lib/i18n'
import { cn } from '../lib/utils'
import { Brand } from './Brand'
import { LanguageSwitch } from './LanguageSwitch'

interface HomeProps {
  busy: boolean
  demoProgress: number
  sessionTitle: string | null
  onImport: () => void
  onLoadDemo: () => void
  onContinue: () => void
}

const ease = [0.16, 1, 0.3, 1] as const

export function Home({ busy, demoProgress, sessionTitle, onImport, onLoadDemo, onContinue }: HomeProps) {
  const { lang, t } = useI18n()
  const title = t('home.title')
  const titleChars = Array.from(title)
  const inkCount = lang === 'zh' ? 2 : 6
  const progress = Math.min(100, Math.max(0, Math.round(demoProgress)))

  return (
    <div className="home">
      <header className="home-nav">
        <Brand full />
        <div className="home-nav-actions">
          <LanguageSwitch />
          <a className="github-pill" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
            <Github size={15} />
            <span>GitHub</span>
          </a>
        </div>
      </header>

      <main className="home-main">
        <div className="home-floats" aria-hidden="true">
          <motion.div
            className="home-float float-a"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.8, ease }}
          >
            <span className="float-bars">
              <i />
              <i />
              <i />
              <i />
            </span>
            <span>{t('home.float.lineTiming')}</span>
          </motion.div>
          <motion.div
            className="home-float float-b"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.62, duration: 0.8, ease }}
          >
            <span className="float-time">01:24.36</span>
            <span>{t('home.float.waveSync')}</span>
          </motion.div>
          <motion.div
            className="home-float float-c"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.74, duration: 0.8, ease }}
          >
            <span className="float-tag">LRC</span>
            <span>{t('home.float.export')}</span>
          </motion.div>
        </div>

        <motion.div
          className="home-hero"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease }}
        >
          <span className="home-eyebrow">{t('home.eyebrow')}</span>
          <motion.h1
            className={cn('home-title', lang === 'en' && 'is-en')}
            aria-label={title}
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.028, delayChildren: 0.12 } } }}
          >
            <span className="home-title-shadow" aria-hidden="true">
              {title}
            </span>
            <span className="home-title-main">
              {titleChars.map((char, index) => {
                const isComma = char === '，' || char === ','
                const tone = isComma ? 'is-comma' : index < inkCount ? 'is-ink' : 'is-accent'
                return (
                  <motion.span
                    key={`${char}-${index}`}
                    className={`home-title-wrap ${tone}`}
                    variants={{
                      hidden: { opacity: 0, y: 16, filter: 'blur(5px)' },
                      show: { opacity: 1, y: 0, filter: 'blur(0px)' },
                    }}
                    transition={{ duration: 0.62, ease }}
                  >
                    <span className="home-title-char" style={{ '--i': index } as CSSProperties}>
                      {char === ' ' ? '\u00A0' : char}
                    </span>
                  </motion.span>
                )
              })}
            </span>
            <span className="home-title-wave" aria-hidden="true">
              <svg viewBox="0 0 640 28" preserveAspectRatio="xMidYMid meet">
                <defs>
                  <linearGradient id="home-title-wave-gradient" x1="0" x2="1">
                    <stop stopColor="var(--primary)" />
                    <stop offset="0.58" stopColor="var(--primary-2)" />
                    <stop offset="1" stopColor="var(--accent)" />
                  </linearGradient>
                </defs>
                <motion.path
                  d="M4 16 C 92 5, 166 24, 256 13 S 414 21, 512 10 S 598 12, 634 7"
                  fill="none"
                  stroke="url(#home-title-wave-gradient)"
                  strokeWidth={3.5}
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                  initial={{ pathLength: 0, opacity: 0 }}
                  animate={{ pathLength: 1, opacity: 0.9 }}
                  transition={{ delay: 0.62, duration: 1.05, ease }}
                />
                <motion.circle
                  cx={634}
                  cy={7}
                  r={4.5}
                  fill="var(--accent)"
                  initial={{ scale: 0, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 1.45, type: 'spring', stiffness: 340, damping: 18 }}
                  style={{ transformOrigin: '634px 7px' }}
                />
              </svg>
            </span>
          </motion.h1>
          <p className="home-sub">{t('home.sub')}</p>
        </motion.div>

        <motion.div
          className="home-options"
          initial="hidden"
          animate="show"
          variants={{ show: { transition: { staggerChildren: 0.09, delayChildren: 0.2 } } }}
        >
          <motion.button
            type="button"
            className="home-option is-primary"
            onClick={onImport}
            variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.7, ease }}
            whileHover={{ y: -4 }}
            whileTap={{ scale: 0.985 }}
          >
            <span className="home-option-icon">
              <Upload size={22} strokeWidth={1.8} />
            </span>
            <span className="home-option-copy">
              <span className="home-option-title">{t('home.importSong')}</span>
              <span className="home-option-text">MP3 · M4A · WAV · FLAC</span>
            </span>
            <ArrowUpRight className="home-option-arrow" size={18} />
          </motion.button>

          <motion.button
            type="button"
            className={cn('home-option is-demo', busy && 'is-loading')}
            onClick={onLoadDemo}
            disabled={busy}
            aria-busy={busy}
            variants={{ hidden: { opacity: 0, y: 24 }, show: { opacity: 1, y: 0 } }}
            transition={{ duration: 0.7, ease }}
            whileHover={busy ? undefined : { y: -4 }}
            whileTap={busy ? undefined : { scale: 0.985 }}
          >
            <span className="home-option-cover">
              <img src={DEMO_COVER_URL} alt="" />
              <span className="home-option-play">
                {busy ? <LoaderCircle size={13} className="spin" /> : <Play size={13} fill="currentColor" />}
              </span>
            </span>
            <span className="home-option-copy">
              <span className="home-option-title">
                {busy ? t('home.loadingDemo') : t('home.viewDemo')}
              </span>
              <span className="home-option-text">
                {DEMO_TITLE} · {DEMO_ARTIST}
              </span>
              {busy ? (
                <span className="home-option-progress-row">
                  <span
                    className="home-option-progress"
                    role="progressbar"
                    aria-label={t('home.loadingDemo')}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={progress}
                  >
                    <span
                      className="home-option-progress-fill"
                      style={{ width: `${progress}%` }}
                    />
                  </span>
                  <span className="home-option-progress-value">{progress}%</span>
                </span>
              ) : null}
            </span>
            <ArrowUpRight
              className={cn('home-option-arrow', busy && 'is-hidden')}
              size={18}
            />
          </motion.button>
        </motion.div>

        {sessionTitle ? (
          <motion.button
            type="button"
            className="home-continue"
            onClick={onContinue}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8, duration: 0.6 }}
          >
            <History size={14} />
            <span>{t('home.continueSession')}</span>
            <strong>{sessionTitle}</strong>
          </motion.button>
        ) : null}
      </main>

      <footer className="home-foot">
        <a className="home-foot-link" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
          <Github size={14} />
          {t('home.openSource')}
        </a>
      </footer>
    </div>
  )
}
