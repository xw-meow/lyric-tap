import { useMemo, useRef, useState, type DragEvent } from 'react'
import { FileText, Upload } from 'lucide-react'
import { parseLyrics } from '../lib/lrc'
import { useI18n } from '../lib/i18n'
import { Button } from './ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from './ui/dialog'
import { cn } from '../lib/utils'

interface LyricsImportDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onImport: (text: string) => void
}

export function LyricsImportDialog({ open, onOpenChange, onImport }: LyricsImportDialogProps) {
  const { t } = useI18n()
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
        <DialogTitle>{t('lyrics.import')}</DialogTitle>
        <DialogDescription className="sr-only">{t('import.description')}</DialogDescription>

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
            aria-label={t('import.contentAria')}
            autoComplete="off"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t('import.placeholder')}
            spellCheck={false}
          />
          {text.length === 0 ? (
            <div className="import-drop-hint" aria-hidden="true">
              <Upload size={15} />
              {t('import.dropHint')}
            </div>
          ) : null}
        </div>

        <div className="import-footer">
          <div className="import-summary">
            {parsed.lyricCount > 0 ? (
              <>
                <span>{t('import.summaryLyrics', { count: parsed.lyricCount })}</span>
                <span className="import-dot" aria-hidden="true" />
                <span>
                  {parsed.hadTimestamps
                    ? t('import.summaryTimed', { count: timedCount })
                    : t('import.summaryPlain')}
                </span>
                {parsed.sectionCount > 0 ? (
                  <>
                    <span className="import-dot" aria-hidden="true" />
                    <span>{t('import.summarySections', { count: parsed.sectionCount })}</span>
                  </>
                ) : null}
                {parsed.spacerCount > 0 ? (
                  <>
                    <span className="import-dot" aria-hidden="true" />
                    <span>{t('import.summarySpacers', { count: parsed.spacerCount })}</span>
                  </>
                ) : null}
              </>
            ) : (
              <span className="import-summary-idle">{t('import.idle')}</span>
            )}
          </div>
          <div className="import-actions">
            <input
              ref={fileRef}
              type="file"
              accept=".lrc,.txt,text/plain"
              className="sr-only"
              aria-label={t('import.chooseFileAria')}
              onChange={(event) => {
                const file = event.target.files?.[0]
                if (file) void readFile(file)
                event.target.value = ''
              }}
            />
            <Button variant="ghost" size="sm" onClick={() => fileRef.current?.click()}>
              <FileText size={14} />
              {t('import.chooseFile')}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button variant="primary" size="sm" onClick={handleImport} disabled={parsed.lyricCount === 0}>
              {t('common.import')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
