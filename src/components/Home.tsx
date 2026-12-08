import { motion } from 'motion/react'
import type { CSSProperties } from 'react'
import { ArrowUpRight, Github, History, LoaderCircle, Play, Upload } from 'lucide-react'
import { DEMO_ARTIST, DEMO_COVER_URL, DEMO_TITLE, GITHUB_URL } from '../data/demo'
import { Brand } from './Brand'

interface HomeProps {
  busy: boolean
  sessionTitle: string | null
  onImport: () => void
  onLoadDemo: () => void
  onContinue: () => void
}

const ease = [0.16, 1, 0.3, 1] as const

const TITLE = '词拍，聚焦音乐与歌词'
const TITLE_CHARS = Array.from(TITLE)

export function Home({ busy, sessionTitle, onImport, onLoadDemo, onContinue }: HomeProps) {
  return (
    <div className="home">
      <header className="home-nav">
        <Brand full />
        <a className="github-pill" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
          <Github size={15} />
          <span>GitHub</span>
        </a>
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
            <span>逐句打点</span>
          </motion.div>
          <motion.div
            className="home-float float-b"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.62, duration: 0.8, ease }}
          >
            <span className="float-time">01:24.36</span>
            <span>波形同步</span>
          </motion.div>
          <motion.div
            className="home-float float-c"
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.74, duration: 0.8, ease }}
          >
            <span className="float-tag">LRC</span>
            <span>导出</span>
          </motion.div>
        </div>

        <motion.div
          className="home-hero"
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease }}
        >
          <span className="home-eyebrow">本地 · 歌词打点</span>
          <motion.h1
            className="home-title"
            aria-label={TITLE}
            initial="hidden"
            animate="show"
            variants={{ hidden: {}, show: { transition: { staggerChildren: 0.028, delayChildren: 0.12 } } }}
          >
            <span className="home-title-shadow" aria-hidden="true">
              {TITLE}
            </span>
            <span className="home-title-main">
              {TITLE_CHARS.map((char, index) => {
                const tone = index < 2 ? 'is-ink' : char === '，' ? 'is-comma' : 'is-accent'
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
                      {char}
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
          <p className="home-sub">导入歌曲歌词，然后制作标准的LRC并导出</p>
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
              <span className="home-option-title">导入歌曲</span>
              <span className="home-option-text">MP3 · M4A · WAV · FLAC</span>
            </span>
            <ArrowUpRight className="home-option-arrow" size={18} />
          </motion.button>

          <motion.button
            type="button"
            className="home-option is-demo"
            onClick={onLoadDemo}
            disabled={busy}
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
              <span className="home-option-title">{busy ? '正在加载…' : '查看示例'}</span>
              <span className="home-option-text">
                {DEMO_TITLE} · {DEMO_ARTIST}
              </span>
            </span>
            <ArrowUpRight className="home-option-arrow" size={18} />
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
            <span>继续上次工程</span>
            <strong>{sessionTitle}</strong>
          </motion.button>
        ) : null}
      </main>

      <footer className="home-foot">
        <a className="home-foot-link" href={GITHUB_URL} target="_blank" rel="noreferrer noopener">
          <Github size={14} />
          开源在 GitHub
        </a>
        <span className="home-foot-note">本地运行 · 音频不上传</span>
      </footer>
    </div>
  )
}
