import { useMemo, useRef, useState, type DragEvent } from 'react'
import { FileText, Upload } from 'lucide-react'
import { parseLyrics } from '../lib/lrc'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { cn } from '../lib/utils'

interface LyricsImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (text: string) => void
}

export function LyricsImportDialog({ open, onOpenChange, onImport }: LyricsImportDialogProps) {
  const [text, setText] = useState('')
  const [dragging, setDragging] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const parsed = useMemo(() => parseLyrics(text), [text])
  const timedCount = parsed.lines.filter((line) => line.kind === 'lyric' && line.time != null).length

  const readFile = async (file: File) => {
    const content = await file.text()
    setText(content)
  }

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) await readFile(file)
  }

  const handleImport = () => {
    if (parsed.lyricCount === 0) return
    onImport(text)
    onOpenChange(false)
    setText('')
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next)
        if (!next) setText('')
      }}
    >
      <DialogContent
        className="import-dialog"
        onOpenAutoFocus={(event) => {
          if (window.matchMedia('(pointer: fine)').matches) {
            event.preventDefault()
            textareaRef.current?.focus()
          }
        }}
      >
        <DialogTitle>导入歌词</DialogTitle>
        <DialogDescription className="sr-only">
          LRC、增强 LRC 与纯文本。[段落注释] 与空行会保留。
        </DialogDescription>

        <div
          className={cn('import-dropzone', dragging && 'is-dragging')}
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => void handleDrop(event)}
        >
          <textarea
            ref={textareaRef}
            className="import-textarea"
            name="lyrics"
            aria-label="歌词内容"
            autoComplete="off"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={'[00:10.42]夜航的灯 把海面切开\n[00:15.42]风从舷窗 偷走对白\n\n[主歌]\n纯歌词也可以'}
            spellCheck={false}
          />
          {text.length === 0 ? (
            <div className="import-drop-hint" aria-hidden="true">
              <Upload size={15} />
              拖入 .lrc / .txt
            </div>
          ) : null}
        </div>

        <div className="import-footer">
          <div className="import-summary">
            {parsed.lyricCount > 0 ? (
              <>
                <span>{parsed.lyricCount} 句</span>
                <span className="import-dot" aria-hidden="true" />
                <span>{parsed.hadTimestamps ? `${timedCount} 句带时间` : '纯歌词'}</span>
                {parsed.sectionCount > 0 ? (
                  <>
                    <span className="import-dot" aria-hidden="true" />
                    <span>{parsed.sectionCount} 段</span>
                  </>
                ) : null}
                {parsed.spacerCount > 0 ? (
                  <>
                    <span className="import-dot" aria-hidden="true" />
                    <span>{parsed.spacerCount} 空行</span>
                  </>
                ) : null}
              </>
            ) : (
              <span className="import-summary-idle">等待粘贴</span>
            )}
          </div>
          <div className="import-actions">
            <input
              ref={fileRef}
              type="file"
              accept=".lrc,.txt,text/plain"
              className="sr-only"
              aria-label="选择歌词文件"
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void readFile(file)
                event.target.value = ''
              }}
            />
            <Button variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
              <FileText size={14} />
              选择文件
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              取消
            </Button>
            <Button variant="primary" size="sm" onClick={handleImport} disabled={parsed.lyricCount === 0}>
              导入
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
