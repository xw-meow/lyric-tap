import { AnimatePresence, motion } from 'motion/react'
import { Eraser, FileText, MoreHorizontal, PencilLine, Play, Plus, Trash2, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react'
import type { LyricLine } from '../types'
import { countLyricLines, isLyricLine } from '../lib/lyrics'
import { formatTimestamp } from '../lib/format'
import { cn } from '../lib/utils'
import { Button } from './ui/button'
import { Tooltip } from './ui/tooltip'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from './ui/dropdown-menu'

interface LyricsPanelProps {
  lines: LyricLine[]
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
  onAddSection: () => void
  onOpenImport: () => void
  onUndo: () => void
  onRequestClearTimes: () => void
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

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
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

  const handleTimeClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.stopPropagation()
    onSelect()
    onSeek()
    event.currentTarget.blur()
  }

  return (
    <motion.div
      id={`lyric-${line.id}`}
      layout="position"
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
      onClick={(event) => {
        onSelect()
        if (event.detail > 0) event.currentTarget.blur()
      }}
      onDoubleClick={() => {
        if (!editing) onStartEdit()
      }}
      onKeyDown={handleRowKeyDown}
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -4, transition: { duration: 0.16 } }}
      transition={{ duration: 0.34, delay: Math.min(index, 8) * 0.018, ease: [0.16, 1, 0.3, 1] }}
    >
      {active ? <span className="row-live-rail" aria-hidden="true" /> : null}

      <span className="row-index" aria-hidden="true">
        {String(index + 1).padStart(2, '0')}
      </span>

      <span className="row-time-wrap">
        <button
          type="button"
          className={cn('row-time', line.time != null && 'has-time')}
          onClick={handleTimeClick}
          aria-label={line.time != null ? `跳转到 ${formatTimestamp(line.time)}` : '未打点'}
        >
          {line.time != null ? <Play size={8} className="row-time-icon" aria-hidden="true" /> : null}
          <span>{formatTimestamp(line.time)}</span>
        </button>
        {stampKey != null ? (
          <motion.span
            key={stampKey}
            className="row-stamp-ring"
            initial={{ opacity: 0.75, scale: 0.5 }}
            animate={{ opacity: 0, scale: 2.3 }}
            transition={{ duration: 0.55, ease: 'easeOut' }}
            aria-hidden="true"
          />
        ) : null}
      </span>

      <span className="row-text-wrap">
        <span className={cn('row-text', !line.text.trim() && 'is-muted', editing && 'is-ghost')}>
          {line.text.trim() || '空行'}
        </span>
        {editing ? (
          <input
            ref={inputRef}
            className="row-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onClick={(event) => event.stopPropagation()}
            onDoubleClick={(event) => event.stopPropagation()}
            onBlur={commit}
            onKeyDown={handleInputKeyDown}
            aria-label={`编辑第 ${index + 1} 句歌词`}
          />
        ) : null}
      </span>

      <span className="row-actions">
        <Tooltip content="编辑">
          <button
            type="button"
            className="row-action"
            aria-label={`编辑第 ${index + 1} 句`}
            onClick={(event) => {
              event.stopPropagation()
              event.currentTarget.blur()
              onStartEdit()
            }}
          >
            <PencilLine size={12} />
          </button>
        </Tooltip>
        <Tooltip content="删除">
          <button
            type="button"
            className="row-action row-action-delete"
            aria-label={`删除第 ${index + 1} 句`}
            onClick={(event) => {
              event.stopPropagation()
              event.currentTarget.blur()
              onDelete()
            }}
          >
            <Trash2 size={12} />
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

  const handleSectionKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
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

  const { name, description } = splitSection(line.text)

  return (
    <motion.div
      id={`lyric-${line.id}`}
      layout="position"
      className={cn('section-row', editing && 'is-editing')}
      role="listitem"
      aria-label={`段落：${line.text}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.14 } }}
      transition={{ duration: 0.3 }}
      onDoubleClick={() => {
        if (!editing) onStartEdit()
      }}
    >
      <span className="section-dot" aria-hidden="true" />
      <span className="section-label">
        <span className={cn('section-name', editing && 'is-ghost')}>{name || (editing ? '段落' : name)}</span>
        {description ? <span className={cn('section-desc', editing && 'is-ghost')}>{description}</span> : null}
        {editing ? (
          <input
            ref={inputRef}
            className="section-input"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onClick={(event) => event.stopPropagation()}
            onBlur={commit}
            onKeyDown={handleSectionKeyDown}
            aria-label="编辑段落注释"
          />
        ) : null}
      </span>
      <span className="section-rule" aria-hidden="true" />
      <span className="section-actions">
        {!editing ? (
          <>
            <button
              type="button"
              className="row-action"
              aria-label="编辑段落注释"
              onClick={(event) => {
                event.stopPropagation()
                event.currentTarget.blur()
                onStartEdit()
              }}
            >
              <PencilLine size={12} />
            </button>
            <button
              type="button"
              className="row-action row-action-delete"
              aria-label="删除段落注释"
              onClick={(event) => {
                event.stopPropagation()
                event.currentTarget.blur()
                onDelete()
              }}
            >
              <Trash2 size={12} />
            </button>
          </>
        ) : null}
      </span>
    </motion.div>
  )
}

export function LyricsPanel({
  lines,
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
  onAddSection,
  onOpenImport,
  onUndo,
  onRequestClearTimes,
}: LyricsPanelProps) {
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
    <section className="lyrics glass" data-tour="lyrics" aria-label="歌词编辑器">
      <div className="lyrics-head">
        <div className="lyrics-heading">
          <h2 className="lyrics-label">歌词</h2>
          <span className="lyrics-count" aria-label={`已打点 ${timedCount} / ${lyricCount}`}>
            <b>{String(timedCount).padStart(2, '0')}</b>
            <i>/</i>
            {String(lyricCount).padStart(2, '0')}
          </span>
        </div>
        <div className="lyrics-tools">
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
          <span className="lyrics-tool-divider" aria-hidden="true" />
          <Tooltip content="撤销">
            <Button variant="ghost" size="icon-sm" aria-label="撤销" onClick={onUndo} disabled={!canUndo}>
              <Undo2 size={15} />
            </Button>
          </Tooltip>
          <Tooltip content="清空全部打点">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="清空全部打点"
              onClick={onRequestClearTimes}
              disabled={timedCount === 0}
            >
              <Eraser size={15} />
            </Button>
          </Tooltip>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label="更多操作">
                <MoreHorizontal size={16} />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onSelect={onAddSection}>添加段落</DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={onOpenImport}>导入歌词…</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {lines.length === 0 ? (
        <div className="lyrics-empty">
          <div className="empty-mark" aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <i />
          </div>
          <p className="empty-title">还没有歌词</p>
          <Button variant="primary" size="sm" onClick={onOpenImport}>
            <FileText size={14} />
            导入歌词
          </Button>
        </div>
      ) : (
        <div className="lyrics-list" role="list" aria-label="歌词行">
          <AnimatePresence initial={false}>
            {rendered.map(({ line, index }) => {
              if (line.kind === 'spacer') {
                return (
                  <motion.div
                    key={line.id}
                    layout="position"
                    className="row-spacer"
                    aria-hidden="true"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                  />
                )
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
          </AnimatePresence>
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
    </section>
  )
}
