import {
  Copy,
  Download,
  FileText,
  Github,
  HelpCircle,
  Keyboard,
  Maximize2,
  Music2,
  Sparkles,
  Upload,
} from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import type { Project } from '../types'
import { GITHUB_URL } from '../data/demo'
import { useI18n } from '../lib/i18n'
import { cn } from '../lib/utils'
import { Brand } from './Brand'
import { LanguageSwitch } from './LanguageSwitch'
import { Button } from './ui/button'
import { Tooltip } from './ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

interface AppHeaderProps {
  project: Project
  saveState: 'idle' | 'saving' | 'saved'
  canExport: boolean
  onHome: () => void
  onOpenAudio: () => void
  onOpenLyrics: () => void
  onLoadDemo: () => void
  onCopy: () => void
  onExport: () => void
  onPreview: () => void
  onOpenShortcuts: () => void
  onStartTour: () => void
  onRenameTitle: (title: string) => void
}

export function AppHeader({
  project,
  saveState,
  canExport,
  onHome,
  onOpenAudio,
  onOpenLyrics,
  onLoadDemo,
  onCopy,
  onExport,
  onPreview,
  onOpenShortcuts,
  onStartTour,
  onRenameTitle,
}: AppHeaderProps) {
  const { lang, setLanguage, t } = useI18n()
  const [renaming, setRenaming] = useState(false)
  const [draft, setDraft] = useState(project.title)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setDraft(project.title)
  }, [project.title])

  useEffect(() => {
    if (!renaming) return
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
    return () => cancelAnimationFrame(frame)
  }, [renaming])

  const commitRename = () => {
    const next = draft.replace(/\s+/g, ' ').trim()
    if (next && next !== project.title) onRenameTitle(next)
    setRenaming(false)
  }

  const handleRenameKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commitRename()
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      setDraft(project.title)
      setRenaming(false)
    }
  }

  return (
    <header className="masthead glass">
      <div className="masthead-left">
        <button type="button" className="brand-button" onClick={onHome} aria-label={t('header.backHome')}>
          <Brand />
        </button>
        <span className="masthead-divider" aria-hidden="true" />
        <div className="masthead-track">
          {renaming ? (
            <input
              ref={inputRef}
              className="masthead-title-input"
              value={draft}
              aria-label={t('header.renameTrack')}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={commitRename}
              onKeyDown={handleRenameKeyDown}
              spellCheck={false}
            />
          ) : (
            <button
              type="button"
              className="masthead-title"
              title={t('header.rename')}
              aria-label={t('header.renameTrackWithTitle', { title: project.title })}
              onClick={(event) => {
                setDraft(project.title)
                setRenaming(true)
                event.currentTarget.blur()
              }}
            >
              {project.title}
            </button>
          )}
          <span className={cn('save-state', `is-${saveState}`)} aria-live="polite">
            <span className="save-dot" aria-hidden="true" />
            <span className="save-label">
              {saveState === 'saving' ? t('header.saving') : t('header.saved')}
            </span>
          </span>
        </div>
      </div>

      <div className="masthead-actions" data-tour="actions">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="quiet" size="icon-sm" aria-label={t('header.help')} className="masthead-help">
              <HelpCircle size={15} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onStartTour}>
              <Sparkles size={14} />
              {t('header.tour')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenShortcuts}>
              <Keyboard size={14} />
              {t('header.shortcuts')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => setLanguage('zh')}
              className={lang === 'zh' ? 'is-active' : undefined}
            >
              <span>{t('lang.zhName')}</span>
              {lang === 'zh' ? <span className="menu-dot" /> : null}
            </DropdownMenuItem>
            <DropdownMenuItem
              onSelect={() => setLanguage('en')}
              className={lang === 'en' ? 'is-active' : undefined}
            >
              <span>{t('lang.enName')}</span>
              {lang === 'en' ? <span className="menu-dot" /> : null}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <LanguageSwitch className="masthead-lang" />

        <a
          className="btn btn-quiet btn-icon-sm masthead-github"
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer noopener"
          aria-label={t('header.githubRepo')}
        >
          <Github size={15} />
        </a>

        <Tooltip content={t('common.fullscreenPreview')}>
          <Button variant="quiet" size="icon-sm" aria-label={t('common.fullscreenPreview')} onClick={onPreview}>
            <Maximize2 size={15} />
          </Button>
        </Tooltip>

        <span className="masthead-actions-divider" aria-hidden="true" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="sm" className="masthead-import" aria-label={t('header.import')}>
              <Upload size={14} />
              <span className="action-label">{t('header.import')}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onOpenAudio}>
              <Music2 size={14} />
              {t('header.audio')}
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenLyrics}>
              <FileText size={14} />
              {t('header.lyrics')}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onLoadDemo}>
              <Sparkles size={14} />
              {t('header.demoTrack')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Tooltip content={canExport ? t('header.copyLrc') : t('header.noTimedLyrics')}>
          <Button
            variant="secondary"
            size="sm"
            className="masthead-action"
            aria-label={t('header.copyLrc')}
            onClick={onCopy}
            disabled={!canExport}
          >
            <Copy size={14} />
            <span className="action-label">{t('header.copy')}</span>
          </Button>
        </Tooltip>

        <Button
          variant="secondary"
          size="sm"
          className="masthead-action"
          onClick={onExport}
          disabled={!canExport}
          aria-label={t('header.exportLrc')}
        >
          <Download size={14} />
          <span className="action-label">{t('header.export')}</span>
        </Button>
      </div>
    </header>
  )
}
