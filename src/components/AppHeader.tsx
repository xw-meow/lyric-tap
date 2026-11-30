import { ClipboardCopy, Download, FileText, Maximize2, Music2, Sparkles, Upload } from 'lucide-react'
import type { Project } from '../types'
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
  onOpenAudio: () => void
  onOpenLyrics: () => void
  onLoadDemo: () => void
  onCopy: () => void
  onExport: () => void
  onPreview: () => void
}

export function AppHeader({
  project,
  saveState,
  canExport,
  onOpenAudio,
  onOpenLyrics,
  onLoadDemo,
  onCopy,
  onExport,
  onPreview,
}: AppHeaderProps) {
  return (
    <header className="app-header">
      <div className="header-left">
        <Brand />
        <span className="header-separator" aria-hidden="true" />
        <div className="project-meta">
          <span className="project-name">{project.title}</span>
          <span className="save-state" aria-live="polite">
            <span className={saveState === 'saving' ? 'save-dot is-saving' : 'save-dot'} />
            {saveState === 'saving' ? '保存中…' : '已保存'}
          </span>
        </div>
      </div>

      <div className="header-actions">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" aria-label="导入">
              <Upload size={15} />
              <span className="header-action-label">导入</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={onOpenAudio}>
              <Music2 size={14} />
              音频
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={onOpenLyrics}>
              <FileText size={14} />
              LRC / 歌词
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={onLoadDemo}>
              <Sparkles size={14} />
              示例曲目
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Tooltip content={canExport ? '复制 LRC' : '暂无已打点歌词'}>
          <Button variant="ghost" size="icon-sm" aria-label="复制 LRC" onClick={onCopy} disabled={!canExport}>
            <ClipboardCopy size={15} />
          </Button>
        </Tooltip>

        <Tooltip content="导出 LRC">
          <Button
            variant="primary"
            size="sm"
            onClick={onExport}
            disabled={!canExport}
            className="export-button"
          >
            <Download size={14} />
            <span className="header-action-label">导出</span>
          </Button>
        </Tooltip>

        <Tooltip content="全屏预览">
          <Button variant="ghost" size="icon-sm" aria-label="全屏预览" onClick={onPreview}>
            <Maximize2 size={15} />
          </Button>
        </Tooltip>
      </div>
    </header>
  )
}
