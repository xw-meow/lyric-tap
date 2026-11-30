import { AnimatePresence, motion } from 'motion/react'
import {
  FileText,
  MoreHorizontal,
  PencilLine,
  Plus,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react'
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
} from 'react'
import type { AppMode, LyricLine } from '../types'
import { countLyricLines, isLyricLine } from '../lib/lyrics'
import { formatTimestamp } from '../lib/format'
import { cn } from '../lib/utils'
import { Button } from './ui/button'
import { Kbd } from './ui/kbd'
import { Tooltip } from './ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

interface LyricEditorProps {
  lines: LyricLine[]
  mode: AppMode
  selectedId: string | null
  editingId: string | null
  activeLineId: string | null
  stampFx: { id: string; key: number } | null
  canUndo: boolean
  timedCount: number
  onSelect: (id: string) => void
  onStartEdit: (id: string) => void
  onFinishEdit: (id: string, text: string) => void
  onCancelEdit: () => void
  onDelete: (id: string) => void
  onSeekToLine: (line: LyricLine) => void
  onAddLine: () => void
  onOpenImport: () => void
  onUndo: () => void
  onClearTimes: () => void
  onOpenAuto: () => void
}

interface LyricRowProps {
  line: LyricLine
  index: number
  selected: boolean
  editing: boolean
  active: boolean
  stampKey: number | null
  onSelect: () => void
  onStartEdit: () => void
  onFinishEdit: (text: string) => void
  onCancelEdit: () => void
  onDelete: () => void
  onSeek: () => void
}

function LyricRow({
  line,
  index,
  selected,
  editing,
  active,
  stampKey,
  onSelect,
  onStartEdit,
  onFinishEdit,
  onCancelEdit,
  onDelete,
  onSeek,
}: LyricRowProps) {
  const [draft, setDraft] = useState(line.text)
  const inputRef = useRef<HTMLInputElement>(null)
  const committedRef = useRef(false)

  useEffect(() => {
    if (!editing) {
      setDraft(line.text)
      committedRef.current = false
      return
    }
    setDraft(line.text)
    committedRef.current = false
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
    return () => cancelAnimationFrame(frame)
  }, [editing, line.text])

  const commit = () => {
    if (committedRef.current) return
    committedRef.current = true
    onFinishEdit(draft)
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    event.stopPropagation()
    if (event.key === 'Enter') {
      event.preventDefault()
      commit()
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      committedRef.current = true
      onCancelEdit()
    }
  }

  const handleRowKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (editing) return
    if (event.key === 'Enter') {
      event.preventDefault()
      event.stopPropagation()
      onStartEdit()
    }
  }

  const handleTimeClick = (event: MouseEvent) => {
    event.stopPropagation()
    onSelect()
    onSeek()
    if (event.detail > 0) (event.currentTarget as HTMLButtonElement).blur()
  }

  return (
    <motion.div
      id={`lyric-${line.id}`}
      className={cn(
        'lyric-row',
        selected && 'is-selected',
        active && 'is-active',
        line.time == null && 'is-untimed',
        editing && 'is-editing',
      )}
      role="listitem"
      aria-current={selected ? 'true' : undefined}
      tabIndex={selected ? 0 : -1}
      initial={{ opacity: 0, y: 7 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: Math.min(index, 9) * 0.016, ease: [0.16, 1, 0.3, 1] }}
      onClick={onSelect}
      onDoubleClick={() => {
        if (!editing) onStartEdit()
      }}
      onKeyDown={handleRowKeyDown}
    >
      {active ? <motion.span className="active-rail" layoutId="active-lyric-rail" /> : null}

      <span className="line-number" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>

      <span className="line-time-wrap">
        <button
          type="button"
          className={cn('line-time', line.time != null && 'has-time')}
          onClick={handleTimeClick}
          aria-label={line.time != null ? `跳转到 ${formatTimestamp(line.time)}` : '未打点'}
        >
          {formatTimestamp(line.time)}
        </button>
        <AnimatePresence>
          {stampKey != null ? (
            <motion.span
              key={stampKey}
              className="stamp-ring"
              initial={{ opacity: 0.8, scale: 0.45 }}
              animate={{ opacity: 0, scale: 2.4 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
              aria-hidden="true"
            />
          ) : null}
        </AnimatePresence>
      </span>

      <span className="line-text-wrap">
        {editing ? (
          <input
            ref={inputRef}
            className="line-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onClick={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onBlur={commit}
            onKeyDown={handleKeyDown}
            aria-label={`编辑第 ${index + 1} 句歌词`}
          />
        ) : (
          <span className={cn('line-text', !line.text.trim() && 'is-empty')}>
            {line.text.trim() || '空行'}
          </span>
        )}
      </span>

      <span className="line-actions">
        {line.time != null ? (
          <span className="line-duration" aria-hidden="true">
            {line.confidence != null ? (
              <span className="confidence-dot" style={{ opacity: 0.35 + line.confidence * 0.65 }} />
            ) : null}
          </span>
        ) : null}
        <Tooltip content="编辑这句">
          <button
            type="button"
            className="line-edit"
            aria-label={`编辑第 ${index + 1} 句`}
            onClick={(event) => {
              event.stopPropagation()
              onStartEdit()
            }}
          >
            <PencilLine size={12} />
          </button>
        </Tooltip>
        <Tooltip content="删除这句">
          <button
            type="button"
            className="line-delete"
            aria-label={`删除第 ${index + 1} 句`}
            onClick={(event) => {
              event.stopPropagation()
              onDelete()
            }}
          >
            <Trash2 size={13} />
          </button>
        </Tooltip>
      </span>
    </motion.div>
  )
}

interface SectionRowProps {
  line: LyricLine
  editing: boolean
  onStartEdit: () => void
  onFinishEdit: (text: string) => void
  onCancelEdit: () => void
  onDelete: () => void
}

function splitSection(text: string) {
  const parts = text.split(/\s+[-–—]\s+/, 2)
  return { name: parts[0]?.trim() || text, description: parts[1]?.trim() || '' }
}

function SectionRow({ line, editing, onStartEdit, onFinishEdit, onCancelEdit, onDelete }: SectionRowProps) {
  const [draft, setDraft] = useState(line.text)
  const inputRef = useRef<HTMLInputElement>(null)
  const committedRef = useRef(false)

  useEffect(() => {
    if (!editing) {
      setDraft(line.text)
      committedRef.current = false
      return
    }
    setDraft(line.text)
    committedRef.current = false
    const frame = requestAnimationFrame(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    })
    return () => cancelAnimationFrame(frame)
  }, [editing, line.text])

  const commit = () => {
    if (committedRef.current) return
    committedRef.current = true
    onFinishEdit(draft)
  }

  const { name, description } = splitSection(line.text)

  return (
    <div
      id={`lyric-${line.id}`}
      className={cn('lyric-section', editing && 'is-editing')}
      role="listitem"
      aria-label={`段落：${line.text}`}
      onDoubleClick={() => {
        if (!editing) onStartEdit()
      }}
    >
      <span className="section-rule" aria-hidden="true" />
      {editing ? (
        <input
          ref={inputRef}
          className="section-input"
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onClick={(event) => event.stopPropagation()}
          onBlur={commit}
          onKeyDown={(event) => {
            event.stopPropagation()
            if (event.key === 'Enter') {
              event.preventDefault()
              commit()
            }
            if (event.key === 'Escape') {
              event.preventDefault()
              committedRef.current = true
              onCancelEdit()
            }
          }}
          aria-label="编辑段落注释"
        />
      ) : (
        <span className="section-label">
          <span className="section-name">{name}</span>
          {description ? <span className="section-desc">{description}</span> : null}
        </span>
      )}
      <span className="section-rule" aria-hidden="true" />
      {!editing ? (
        <span className="section-actions">
          <button
            type="button"
            className="section-action"
            aria-label="编辑段落注释"
            onClick={(event) => {
              event.stopPropagation()
              onStartEdit()
            }}
          >
            <PencilLine size={12} />
          </button>
          <button
            type="button"
            className="section-action"
            aria-label="删除段落注释"
            onClick={(event) => {
              event.stopPropagation()
              onDelete()
            }}
          >
            <Trash2 size={12} />
          </button>
        </span>
      ) : null}
    </div>
  )
}

export function LyricEditor({
  lines,
  mode,
  selectedId,
  editingId,
  activeLineId,
  stampFx,
  canUndo,
  timedCount,
  onSelect,
  onStartEdit,
  onFinishEdit,
  onCancelEdit,
  onDelete,
  onSeekToLine,
  onAddLine,
  onOpenImport,
  onUndo,
  onClearTimes,
  onOpenAuto,
}: LyricEditorProps) {
  const lyricCount = countLyricLines(lines)
  const rendered = useMemo(() => {
    let lyricIndex = 0
    return lines.map((line) => {
      if (!isLyricLine(line)) return { line, index: -1 }
      const index = lyricIndex
      lyricIndex += 1
      return { line, index }
    })
  }, [lines])

  return (
    <section className="lyrics-panel" aria-label="歌词编辑器">
      <div className="lyrics-toolbar">
        <div className="toolbar-heading">
          <span className="toolbar-title">歌词</span>
          <span className="toolbar-count">{String(lyricCount).padStart(2, '0')}</span>
        </div>
        <div className="toolbar-actions">
          {mode === 'manual' ? (
            <Tooltip content="切到自动对齐">
              <Button variant="ghost" size="icon-sm" aria-label="切到自动对齐" onClick={onOpenAuto}>
                <Wand2 size={15} />
              </Button>
            </Tooltip>
          ) : null}
          <Tooltip content="导入歌词">
            <Button variant="ghost" size="icon-sm" aria-label="导入歌词" onClick={onOpenImport}>
              <FileText size={15} />
            </Button>
          </Tooltip>
          <Tooltip content="添加一句">
            <Button variant="ghost" size="icon-sm" aria-label="添加一句" onClick={onAddLine}>
              <Plus size={16} />
            </Button>
          </Tooltip>
          <span className="toolbar-divider" />
          <Tooltip content="撤销">
            <Button variant="ghost" size="icon-sm" aria-label="撤销" onClick={onUndo} disabled={!canUndo}>
              <Undo2 size={15} />
            </Button>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="更多操作">
                <MoreHorizontal size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={onClearTimes} disabled={timedCount === 0}>
                清空所有时间
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onOpenImport}>导入 LRC / 歌词…</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {lines.length === 0 ? (
        <div className="lyrics-empty">
          <div className="empty-line-art" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <span />
            <i />
          </div>
          <p className="empty-title">还没有歌词</p>
          <p className="empty-copy">LRC、纯文本与 [段落注释] 都行</p>
          <Button variant="secondary" size="sm" onClick={onOpenImport}>
            <FileText size={14} />
            导入歌词
          </Button>
        </div>
      ) : (
        <div className="lyrics-list" role="list" aria-label="歌词行">
          {rendered.map(({ line, index }) => {
            if (line.kind === 'spacer') {
              return <div key={line.id} className="lyric-spacer" aria-hidden="true" />
            }
            if (line.kind === 'section') {
              return (
                <SectionRow
                  key={line.id}
                  line={line}
                  editing={line.id === editingId}
                  onStartEdit={() => onStartEdit(line.id)}
                  onFinishEdit={(text) => onFinishEdit(line.id, text)}
                  onCancelEdit={onCancelEdit}
                  onDelete={() => onDelete(line.id)}
                />
              )
            }
            return (
              <LyricRow
                key={line.id}
                line={line}
                index={index}
                selected={line.id === selectedId}
                editing={line.id === editingId}
                active={line.id === activeLineId}
                stampKey={stampFx?.id === line.id ? stampFx.key : null}
                onSelect={() => onSelect(line.id)}
                onStartEdit={() => onStartEdit(line.id)}
                onFinishEdit={(text) => onFinishEdit(line.id, text)}
                onCancelEdit={onCancelEdit}
                onDelete={() => onDelete(line.id)}
                onSeek={() => onSeekToLine(line)}
              />
            )
          })}
          {lyricCount === 0 ? (
            <div className="lyrics-inline-empty">
              <span>还没有歌词行</span>
              <Button variant="ghost" size="sm" onClick={onOpenImport}>
                导入
              </Button>
            </div>
          ) : null}
        </div>
      )}

      <div className="lyrics-footer">
        <div className="footer-hints">
          <span className="footer-mobile-hint">{mode === 'manual' ? '手动打点' : 'TinyAlign'}</span>
          {mode === 'manual' ? (
            <>
              <Kbd>Space</Kbd>
              <span>打点</span>
              <span className="hint-separator" />
            </>
          ) : (
            <>
              <span className="footer-model-dot" />
              <span>TinyAlign</span>
              <span className="hint-separator" />
            </>
          )}
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          <span>选择</span>
          <span className="hint-separator" />
          <Kbd>Enter</Kbd>
          <span>编辑</span>
        </div>
        <div className="footer-progress">
          <span>{String(timedCount).padStart(2, '0')}</span>
          <span className="footer-progress-divider">/</span>
          <span>{String(lyricCount).padStart(2, '0')}</span>
        </div>
      </div>
    </section>
  )
}
