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
import { cn } from '../lib/utils'
import { Brand } from './Brand'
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
        <button type="button" className="brand-button" onClick={onHome} aria-label="返回首页">
          <Brand />
        </button>
        <span className="masthead-divider" aria-hidden="true" />
        <div className="masthead-track">
          {renaming ? (
            <input
              ref={inputRef}
              className="masthead-title-input"
              value={draft}
              aria-label="重命名曲目"
              onChange={(event) => setDraft(event.target.value)}
              onBlur={commitRename}
              onKeyDown={handleRenameKeyDown}
              spellCheck={false}
            />
          ) : (
            <button
              type="button"
              className="masthead-title"
              title="重命名"
              aria-label={`重命名曲目：${project.title}`}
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
            <span className="save-label">{saveState === 'saving' ? '保存中' : '已保存'}</span>
          </span>
        </div>
      </div>

      <div className="masthead-actions" data-tour="actions">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="quiet" size="icon-sm" aria-label="帮助" className="masthead-help">
              <HelpCircle size={15} />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onStartTour}>
              <Sparkles size={14} />
              使用引导
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenShortcuts}>
              <Keyboard size={14} />
              快捷键
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <a
          className="btn btn-quiet btn-icon-sm masthead-github"
          href={GITHUB_URL}
          target="_blank"
          rel="noreferrer noopener"
          aria-label="GitHub 仓库"
        >
          <Github size={15} />
        </a>

        <Tooltip content="全屏预览">
          <Button variant="quiet" size="icon-sm" aria-label="全屏预览" onClick={onPreview}>
            <Maximize2 size={15} />
          </Button>
        </Tooltip>

        <span className="masthead-actions-divider" aria-hidden="true" />

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="secondary" size="sm" className="masthead-import" aria-label="导入">
              <Upload size={14} />
              <span className="action-label">导入</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onOpenAudio}>
              <Music2 size={14} />
              音频
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenLyrics}>
              <FileText size={14} />
              歌词
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onLoadDemo}>
              <Sparkles size={14} />
              示例曲目
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>


        <Tooltip content={canExport ? '复制 LRC' : '暂无已打点歌词'}>
          <Button
            variant="secondary"
            size="sm"
            className="masthead-action"
            aria-label="复制 LRC"
            onClick={onCopy}
            disabled={!canExport}
          >
            <Copy size={14} />
            <span className="action-label">复制</span>
          </Button>
        </Tooltip>

        <Button
          variant="secondary"
          size="sm"
          className="masthead-action"
          onClick={onExport}
          disabled={!canExport}
          aria-label="导出 LRC"
        >
          <Download size={14} />
          <span className="action-label">导出</span>
        </Button>
      </div>
    </header>
  )
}
