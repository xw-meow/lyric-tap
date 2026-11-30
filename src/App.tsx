import { AnimatePresence } from 'motion/react'
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type DragEvent,
} from 'react'
import { AppHeader } from './components/AppHeader'
import { ConfirmDialog } from './components/ConfirmDialog'
import { DropOverlay } from './components/DropOverlay'
import { LyricsImportDialog } from './components/LyricsImportDialog'
import { LyricEditor } from './components/LyricEditor'
import { MobileStudio } from './components/MobileStudio'
import { PreviewPanel } from './components/PreviewPanel'
import { PreviewStage } from './components/PreviewStage'
import { ShortcutsDialog } from './components/ShortcutsDialog'
import { Sidebar } from './components/Sidebar'
import { Splash } from './components/Splash'
import { StampDock } from './components/StampDock'
import { Transport } from './components/Transport'
import { useToast } from './components/ui/toast'
import { demoProject, DEMO_AUDIO_URL } from './data/demo'
import { useAudioPlayer } from './hooks/useAudioPlayer'
import { analyzeAudio, decodeAudioUrl } from './lib/audio'
import { estimateAlignRange, alignLyrics } from './lib/autoAlign'
import { getProjectCover } from './lib/artwork'
import { buildLrc, parseLyrics } from './lib/lrc'
import {
  firstLyricLine,
  getLyricLines,
  getTimedLyricLines,
  isLyricLine,
  stripSectionBrackets,
  lyricIndexById,
} from './lib/lyrics'
import {
  loadPreferences,
  loadSession,
  saveAudioBlob,
  savePreferences,
  saveProjectSession,
} from './lib/storage'
import { clamp, isEditableTarget, uid } from './lib/utils'
import type { AlignRange, AppMode, AudioAnalysis, LyricLine, Project } from './types'

const AUDIO_EXTENSIONS = /\.(mp3|m4a|aac|wav|ogg|oga|flac|opus|webm)$/i
const TEXT_EXTENSIONS = /\.(lrc|txt)$/i

function wait(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function isAudioFile(file: File) {
  return file.type.startsWith('audio/') || AUDIO_EXTENSIONS.test(file.name)
}

function isTextFile(file: File) {
  return file.type.startsWith('text/') || TEXT_EXTENSIONS.test(file.name)
}

function inferTrackMeta(file: File): { title: string; artist: string } {
  const base = file.name.replace(/\.[^.]+$/, '').trim()
  const parts = base.split(/\s+[-–—]\s+/)
  if (parts.length >= 2) {
    return {
      title: parts.slice(1).join(' - ').trim() || base,
      artist: parts[0].trim() || '本地音频',
    }
  }
  return { title: base || '未命名音频', artist: '本地音频' }
}

function sanitizeFilename(value: string) {
  return value.replace(/[\\/:*?"<>|]/g, '').trim() || 'lyric-tap'
}

function copyWithFallback(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(text)
  return new Promise((resolve, reject) => {
    const textarea = document.createElement('textarea')
    textarea.value = text
    textarea.style.position = 'fixed'
    textarea.style.opacity = '0'
    document.body.appendChild(textarea)
    textarea.select()
    try {
      if (document.execCommand('copy')) resolve()
      else reject(new Error('Copy failed'))
    } catch (error) {
      reject(error)
    } finally {
      textarea.remove()
    }
  })
}

export default function App() {
  const preferences = useMemo(() => loadPreferences(), [])
  const { toast } = useToast()

  const [project, setProject] = useState<Project>(demoProject)
  const projectRef = useRef(project)
  projectRef.current = project

  const [audioUrl, setAudioUrl] = useState<string>(DEMO_AUDIO_URL)
  const player = useAudioPlayer(audioUrl)
  const coverSrc = useMemo(() => getProjectCover(project), [project])

  const [analysis, setAnalysis] = useState<AudioAnalysis | null>(null)
  const analysisRef = useRef<AudioAnalysis | null>(analysis)
  analysisRef.current = analysis
  const [analysisLoading, setAnalysisLoading] = useState(true)
  const [autoRange, setAutoRange] = useState<AlignRange>({ start: 0, end: 60 })
  const [autoRunning, setAutoRunning] = useState(false)
  const [autoProgress, setAutoProgress] = useState(0)
  const [autoStage, setAutoStage] = useState('读取')
  const [autoResult, setAutoResult] = useState<{ confidence: number; count: number } | null>(null)
  const autoRunningRef = useRef(false)

  const [mode, setMode] = useState<AppMode>(preferences.mode)
  const [offsetMs, setOffsetMs] = useState(preferences.offsetMs)
  const [follow, setFollow] = useState(preferences.follow)
  const [preserveTimed, setPreserveTimed] = useState(preferences.autoPreserve)

  const [selectedId, setSelectedId] = useState<string | null>(firstLyricLine(demoProject.lyrics)?.id ?? null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [stampFx, setStampFx] = useState<{ id: string; key: number } | null>(null)
  const [historyVersion, setHistoryVersion] = useState(0)
  const historyRef = useRef<LyricLine[][]>([])

  const [previewOpen, setPreviewOpen] = useState(false)
  const [lyricsDialogOpen, setLyricsDialogOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [replaceConfirmOpen, setReplaceConfirmOpen] = useState(false)
  const pendingReplaceRef = useRef<(() => void) | null>(null)
  const [dragging, setDragging] = useState(false)
  const dragDepthRef = useRef(0)

  const [booted, setBooted] = useState(false)
  const hydratedRef = useRef(false)
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved'>('saved')

  const audioInputRef = useRef<HTMLInputElement>(null)
  const objectUrlRef = useRef<string | null>(null)
  const lastAudioErrorRef = useRef<string | null>(null)

  const lyricLines = useMemo(() => getLyricLines(project.lyrics), [project.lyrics])
  const lyricCount = lyricLines.length
  const timedLines = useMemo(() => getTimedLyricLines(project.lyrics), [project.lyrics])
  const timedCount = timedLines.length
  const untimedCount = lyricCount - timedCount

  const selectedLine = useMemo(() => {
    if (!selectedId) return null
    const line = project.lyrics.find((item) => item.id === selectedId)
    return line && isLyricLine(line) ? line : null
  }, [project.lyrics, selectedId])
  const selectedIndex = lyricIndexById(project.lyrics, selectedId)

  const activeLine = useMemo(() => {
    let candidate: LyricLine | null = null
    for (const line of timedLines) {
      if (line.time <= player.currentTime + 0.04) candidate = line
      else break
    }
    return candidate
  }, [timedLines, player.currentTime])
  const activeLineId = activeLine?.id ?? null

  const previewLine = useMemo(() => {
    if (player.isPlaying && activeLine) return activeLine
    return selectedLine ?? activeLine ?? timedLines[0] ?? firstLyricLine(project.lyrics)
  }, [player.isPlaying, activeLine, selectedLine, timedLines, project.lyrics])

  const previewLineIndex = lyricIndexById(project.lyrics, previewLine?.id ?? null)

  const previousLine = useMemo(() => {
    if (!previewLine) return null
    if (previewLine.time != null) {
      return [...timedLines].reverse().find((line) => line.time < (previewLine.time ?? 0) - 0.001) ?? null
    }
    const index = lyricLines.findIndex((line) => line.id === previewLine.id)
    return lyricLines[index - 1] ?? null
  }, [previewLine, timedLines, lyricLines])

  const nextLine = useMemo(() => {
    if (!previewLine) return null
    if (previewLine.time != null) {
      return timedLines.find((line) => line.time > (previewLine.time ?? 0) + 0.001) ?? null
    }
    const index = lyricLines.findIndex((line) => line.id === previewLine.id)
    return lyricLines[index + 1] ?? null
  }, [previewLine, timedLines, lyricLines])

  const averageConfidence = useMemo(() => {
    const values = lyricLines
      .map((line) => line.confidence)
      .filter((value): value is number => value != null)
    if (values.length === 0) return 0
    return values.reduce((sum, value) => sum + value, 0) / values.length
  }, [lyricLines])

  const canExport = timedCount > 0

  const applyLyrics = useCallback((updater: (lines: LyricLine[]) => LyricLine[], record = true) => {
    const current = projectRef.current
    const nextLyrics = updater(current.lyrics)
    if (nextLyrics === current.lyrics) return
    if (record) {
      historyRef.current.push(current.lyrics.map((line) => ({ ...line })))
      if (historyRef.current.length > 80) historyRef.current.shift()
      setHistoryVersion((version) => version + 1)
    }
    const nextProject = { ...current, lyrics: nextLyrics }
    projectRef.current = nextProject
    setProject(nextProject)
    setAutoResult(null)
  }, [])

  const scrollToLine = useCallback((id: string) => {
    requestAnimationFrame(() => {
      document.getElementById(`lyric-${id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
    })
  }, [])

  // --------------------------------------------------------------- boot / restore
  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      const started = performance.now()
      const session = await Promise.race([loadSession(), wait(900).then(() => null)])
      if (cancelled) return
      if (session?.project) {
        let next = session.project
        if (next.source === 'file' && session.audioBlob) {
          const url = URL.createObjectURL(session.audioBlob)
          objectUrlRef.current = url
          setAudioUrl(url)
        } else if (next.source === 'file' && !session.audioBlob) {
          next = demoProject
          setAudioUrl(DEMO_AUDIO_URL)
        } else {
          setAudioUrl(DEMO_AUDIO_URL)
        }
        projectRef.current = next
        setProject(next)
        setSelectedId(firstLyricLine(next.lyrics)?.id ?? null)
      }
      const elapsed = performance.now() - started
      if (elapsed < 500) await wait(500 - elapsed)
      if (cancelled) return
      hydratedRef.current = true
      setBooted(true)
    }
    void boot().catch(() => {
      if (!cancelled) {
        hydratedRef.current = true
        setBooted(true)
      }
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current)
    }
  }, [])

  // ------------------------------------------------------------------- analysis
  useEffect(() => {
    if (!booted || !audioUrl) return
    let cancelled = false
    setAnalysis(null)
    setAnalysisLoading(true)
    const run = async () => {
      try {
        const buffer = await decodeAudioUrl(audioUrl)
        if (cancelled) return
        const result = await analyzeAudio(buffer)
        if (cancelled) return
        setAnalysis(result)
        setAnalysisLoading(false)
        const nextRange = estimateAlignRange(projectRef.current, result)
        setAutoRange({
          start: clamp(nextRange.start, 0, result.duration),
          end: clamp(nextRange.end, 0, result.duration),
        })
      } catch {
        if (cancelled) return
        setAnalysisLoading(false)
        toast('音频分析失败', { description: '播放仍然可用', tone: 'error' })
      }
    }
    void run()
    return () => {
      cancelled = true
    }
  }, [audioUrl, booted, toast])

  useEffect(() => {
    if (player.error && player.error !== lastAudioErrorRef.current) {
      lastAudioErrorRef.current = player.error
      toast(player.error, { tone: 'error' })
    }
  }, [player.error, toast])

  // -------------------------------------------------------------- persistence
  useEffect(() => {
    if (!hydratedRef.current) return
    setSaveState('saving')
    const timer = window.setTimeout(() => {
      void saveProjectSession(project).then(() => setSaveState('saved'))
    }, 480)
    return () => window.clearTimeout(timer)
  }, [project])

  useEffect(() => {
    savePreferences({ offsetMs, follow, autoPreserve: preserveTimed, mode })
  }, [offsetMs, follow, preserveTimed, mode])

  useEffect(() => {
    document.title = `${project.title} · 词拍 LyricTap`
    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: project.title,
        artist: project.artist,
        album: project.album,
        artwork: [{ src: coverSrc, sizes: '512x512', type: 'image/svg+xml' }],
      })
    }
  }, [project, coverSrc])

  useEffect(() => {
    if (selectedId && !lyricLines.some((line) => line.id === selectedId)) {
      setSelectedId(firstLyricLine(project.lyrics)?.id ?? null)
    }
    if (editingId && !project.lyrics.some((line) => line.id === editingId)) {
      setEditingId(null)
    }
  }, [project.lyrics, lyricLines, selectedId, editingId])

  // ---------------------------------------------------------------- playback UI
  useEffect(() => {
    if (!follow || !player.isPlaying || !activeLineId || editingId) return
    document.getElementById(`lyric-${activeLineId}`)?.scrollIntoView({ block: 'center', behavior: 'smooth' })
  }, [activeLineId, follow, player.isPlaying, editingId])

  const seek = useCallback(
    (time: number) => {
      player.seek(time)
    },
    [player],
  )

  const goToLine = useCallback(
    (direction: -1 | 1) => {
      if (!previewLine) return
      const currentTime = previewLine.time ?? player.currentTime
      const target =
        direction === 1
          ? timedLines.find((line) => line.time > currentTime + 0.02)
          : [...timedLines].reverse().find((line) => line.time < currentTime - 0.02)
      if (target) {
        player.seek(target.time)
        setSelectedId(target.id)
        setEditingId(null)
      }
    },
    [previewLine, timedLines, player],
  )

  // ------------------------------------------------------------------- editing
  const stampSelected = useCallback(() => {
    if (!player.isReady) {
      toast('等待音频', { tone: 'error' })
      return
    }
    const current = projectRef.current
    const line = current.lyrics.find((item) => item.id === selectedId)
    if (!line || !isLyricLine(line)) {
      toast('先选择一句歌词')
      return
    }
    if (!line.text.trim()) {
      toast('先写下歌词')
      return
    }
    const duration = player.duration || analysisRef.current?.duration || 0
    if (duration <= 0) return
    const time = clamp(player.getTime() + offsetMs / 1000, 0, duration)
    const currentLyrics = getLyricLines(current.lyrics)
    const beforeTimed = currentLyrics.filter((item) => item.time != null).length
    applyLyrics((lines) =>
      lines.map((item) =>
        item.id === line.id
          ? { ...item, time: Number(time.toFixed(3)), confidence: undefined }
          : item,
      ),
    )
    setStampFx({ id: line.id, key: Date.now() })
    if (typeof navigator.vibrate === 'function') navigator.vibrate(8)
    const index = currentLyrics.findIndex((item) => item.id === line.id)
    const next = currentLyrics[index + 1]
    if (next) {
      setSelectedId(next.id)
      scrollToLine(next.id)
    }
    if (beforeTimed < currentLyrics.length && beforeTimed + 1 >= currentLyrics.length) {
      toast('全曲打点完成', { tone: 'success' })
    }
  }, [applyLyrics, offsetMs, player, scrollToLine, selectedId, toast])

  const moveSelection = useCallback(
    (delta: number) => {
      const lines = getLyricLines(projectRef.current.lyrics)
      if (lines.length === 0) return
      const currentIndex = lines.findIndex((line) => line.id === selectedId)
      const nextIndex = clamp(currentIndex < 0 ? 0 : currentIndex + delta, 0, lines.length - 1)
      const next = lines[nextIndex]
      if (!next) return
      setSelectedId(next.id)
      setEditingId(null)
      scrollToLine(next.id)
    },
    [scrollToLine, selectedId],
  )

  const nudgeSelected = useCallback(
    (deltaMs: number) => {
      const current = projectRef.current
      const line = current.lyrics.find((item) => item.id === selectedId)
      if (!line || line.time == null) return
      const duration = player.duration || analysisRef.current?.duration || 0
      const time = clamp(line.time + deltaMs / 1000, 0, duration || Number.MAX_SAFE_INTEGER)
      applyLyrics((lines) =>
        lines.map((item) =>
          item.id === line.id ? { ...item, time: Number(time.toFixed(3)), confidence: undefined } : item,
        ),
      )
    },
    [applyLyrics, player.duration, selectedId],
  )

  const clearSelectedTime = useCallback(() => {
    if (!selectedId) return
    applyLyrics((lines) =>
      lines.map((line) =>
        line.id === selectedId ? { ...line, time: null, confidence: undefined } : line,
      ),
    )
  }, [applyLyrics, selectedId])

  const clearAllTimes = useCallback(() => {
    if (timedCount === 0) return
    applyLyrics((lines) => lines.map((line) => ({ ...line, time: null, confidence: undefined })))
    toast('已清空时间')
  }, [applyLyrics, timedCount, toast])

  const finishEdit = useCallback(
    (id: string, text: string) => {
      const current = projectRef.current
      const line = current.lyrics.find((item) => item.id === id)
      if (!line) {
        setEditingId(null)
        return
      }
      const normalized = text.replace(/\s+/g, ' ').trim()
      const trimmed = line.kind === 'section' ? stripSectionBrackets(normalized) : normalized
      if (!trimmed) {
        const index = current.lyrics.findIndex((item) => item.id === id)
        const remaining = current.lyrics.filter((item) => item.id !== id)
        const nextLyric =
          remaining.slice(index).find(isLyricLine) ??
          remaining.slice(0, index).reverse().find(isLyricLine) ??
          null
        applyLyrics(() => remaining)
        setSelectedId(nextLyric?.id ?? null)
        setEditingId(null)
        return
      }
      if (trimmed !== line.text) {
        applyLyrics((lines) => lines.map((item) => (item.id === id ? { ...item, text: trimmed } : item)))
      }
      setEditingId(null)
    },
    [applyLyrics],
  )

  const addLine = useCallback(() => {
    const line: LyricLine = { id: uid('line'), kind: 'lyric', text: '', time: null }
    const current = projectRef.current
    const selectedArrayIndex = current.lyrics.findIndex((item) => item.id === selectedId)
    const insertAt = selectedArrayIndex >= 0 ? selectedArrayIndex + 1 : current.lyrics.length
    applyLyrics((lines) => [...lines.slice(0, insertAt), line, ...lines.slice(insertAt)])
    setSelectedId(line.id)
    setEditingId(line.id)
    scrollToLine(line.id)
  }, [applyLyrics, scrollToLine, selectedId])

  const deleteLine = useCallback(
    (id: string) => {
      const current = projectRef.current
      const index = current.lyrics.findIndex((line) => line.id === id)
      const remaining = current.lyrics.filter((line) => line.id !== id)
      const nextLyric =
        remaining.slice(index).find(isLyricLine) ??
        remaining.slice(0, index).reverse().find(isLyricLine) ??
        null
      applyLyrics(() => remaining)
      setSelectedId(nextLyric?.id ?? null)
      setEditingId(null)
      toast('已删除', { description: '⌘Z / Ctrl+Z 可撤销' })
    },
    [applyLyrics, toast],
  )

  const undo = useCallback(() => {
    const previous = historyRef.current.pop()
    if (!previous) return
    const current = projectRef.current
    const next = { ...current, lyrics: previous }
    projectRef.current = next
    setProject(next)
    setAutoResult(null)
    setHistoryVersion((version) => version + 1)
    setEditingId(null)
    toast('已撤销')
  }, [toast])

  // -------------------------------------------------------------------- imports
  const openAudioPicker = useCallback(() => {
    requestAnimationFrame(() => audioInputRef.current?.click())
  }, [])

  const importAudioFile = useCallback(
    async (file: File) => {
      if (!isAudioFile(file)) {
        toast('不支持这个音频', { tone: 'error' })
        return
      }
      if (objectUrlRef.current) {
        const previous = objectUrlRef.current
        window.setTimeout(() => URL.revokeObjectURL(previous), 1000)
      }
      const url = URL.createObjectURL(file)
      objectUrlRef.current = url
      const meta = inferTrackMeta(file)
      const nextProject: Project = {
        id: uid('project'),
        title: meta.title,
        artist: meta.artist,
        album: '本地音频',
        source: 'file',
        fileName: file.name,
        lyrics: [],
        createdAt: Date.now(),
      }
      projectRef.current = nextProject
      setProject(nextProject)
      setAudioUrl(url)
      setAnalysis(null)
      setAnalysisLoading(true)
      setAutoRange({ start: 0, end: 0 })
      setAutoResult(null)
      setAutoRunning(false)
      autoRunningRef.current = false
      setSelectedId(null)
      setEditingId(null)
      setMode('manual')
      historyRef.current = []
      setHistoryVersion(0)
      setSaveState('saving')
      void saveAudioBlob(file)
      toast('音频已载入', { description: file.name, duration: 3000 })
    },
    [toast],
  )

  const importLyricsText = useCallback(
    (text: string) => {
      const parsed = parseLyrics(text)
      if (parsed.lyricCount === 0) {
        toast('没有读到歌词', { tone: 'error' })
        return
      }
      const current = projectRef.current
      const nextProject = {
        ...current,
        lyrics: parsed.lines,
        title: parsed.title?.trim() || current.title,
        artist: parsed.artist?.trim() || current.artist,
      }
      applyLyrics(() => parsed.lines)
      if (nextProject.title !== current.title || nextProject.artist !== current.artist) {
        projectRef.current = nextProject
        setProject(nextProject)
      }
      const nextSelection =
        parsed.lines.find((line) => line.kind === 'lyric' && line.time == null) ??
        firstLyricLine(parsed.lines)
      if (!nextSelection) return
      setSelectedId(nextSelection.id)
      setEditingId(null)
      setMode('manual')
      if (analysisRef.current) {
        const range = estimateAlignRange(nextProject, analysisRef.current)
        setAutoRange({ start: range.start, end: range.end })
      }
      scrollToLine(nextSelection.id)
      toast(`已载入 ${parsed.lyricCount} 句歌词`, {
        description: parsed.hadTimestamps
          ? `${parsed.lines.filter((line) => line.kind === 'lyric' && line.time != null).length} 句带时间`
          : `${parsed.lyricCount} 句待打点`,
        tone: 'success',
      })
    },
    [applyLyrics, scrollToLine, toast],
  )

  const loadDemo = useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
    const next = demoProject
    projectRef.current = next
    setProject(next)
    setAudioUrl(DEMO_AUDIO_URL)
    setAutoRange({ start: 0, end: 60 })
    setAutoResult(null)
    setAutoRunning(false)
    autoRunningRef.current = false
    setSelectedId(firstLyricLine(next.lyrics)?.id ?? null)
    setEditingId(null)
    setMode('manual')
    historyRef.current = []
    setHistoryVersion(0)
    void saveAudioBlob(null)
    toast('已载入示例曲目', { tone: 'success' })
  }, [toast])

  const needsReplaceConfirm = useCallback(() => projectRef.current.source === 'file', [])

  const requestReplace = useCallback((action: () => void) => {
    if (!needsReplaceConfirm()) {
      action()
      return
    }
    pendingReplaceRef.current = action
    setReplaceConfirmOpen(true)
  }, [needsReplaceConfirm])

  const performFiles = useCallback(
    async (files: File[]) => {
      const audio = files.find(isAudioFile)
      const text = files.find(isTextFile)
      if (!audio && !text) {
        toast('不支持的文件', { description: '拖入音频或 LRC / 文本', tone: 'error' })
        return
      }
      if (audio) await importAudioFile(audio)
      if (text) {
        const content = await text.text()
        if (content.trim()) importLyricsText(content)
      }
    },
    [importAudioFile, importLyricsText, toast],
  )

  const processFiles = useCallback(
    (files: File[]) => {
      const audio = files.find(isAudioFile)
      if (audio && needsReplaceConfirm()) {
        pendingReplaceRef.current = () => void performFiles(files)
        setReplaceConfirmOpen(true)
        return
      }
      void performFiles(files)
    },
    [needsReplaceConfirm, performFiles],
  )

  // --------------------------------------------------------------------- auto
  const runAutoAlign = useCallback(async () => {
    if (autoRunningRef.current) return
    const currentAnalysis = analysisRef.current
    if (!currentAnalysis) {
      toast('音频还在分析', { tone: 'error' })
      return
    }
    const current = projectRef.current
    const currentLyrics = getLyricLines(current.lyrics)
    if (currentLyrics.length === 0) {
      toast('先导入歌词', { tone: 'error' })
      return
    }
    if (preserveTimed && currentLyrics.every((line) => line.time != null)) {
      toast('已全部打点')
      return
    }
    const runProjectId = current.id
    autoRunningRef.current = true
    setAutoRunning(true)
    setAutoProgress(0.08)
    setAutoStage('读取')
    try {
      await wait(160)
      if (projectRef.current.id !== runProjectId) return
      setAutoProgress(0.32)
      setAutoStage('节拍')
      await wait(250)
      if (projectRef.current.id !== runProjectId) return
      setAutoProgress(0.64)
      setAutoStage('对齐')
      await wait(220)
      if (projectRef.current.id !== runProjectId) return
      setAutoProgress(0.88)
      const result = alignLyrics(current, currentAnalysis, autoRange, preserveTimed)
      if (result.alignedCount === 0) {
        toast('没有需要补齐的行')
        return
      }
      setAutoProgress(1)
      setAutoStage('完成')
      applyLyrics(() => result.lyrics)
      setSelectedId(firstLyricLine(result.lyrics)?.id ?? null)
      setMode('auto')
      setAutoResult({ confidence: result.averageConfidence, count: result.alignedCount })
      setAutoProgress(0)
      toast('对齐完成', {
        description: `${result.alignedCount} 句 · 置信 ${Math.round(result.averageConfidence * 100)}%`,
        tone: 'success',
      })
    } catch {
      toast('对齐失败', { description: '调整范围后再试一次', tone: 'error' })
    } finally {
      autoRunningRef.current = false
      setAutoRunning(false)
    }
  }, [applyLyrics, autoRange, preserveTimed, toast])

  // -------------------------------------------------------------------- export
  const buildCurrentLrc = useCallback(() => buildLrc(projectRef.current), [])

  const handleCopy = useCallback(async () => {
    const result = buildCurrentLrc()
    if (result.included === 0) {
      toast('还没有已打点的歌词', { tone: 'error' })
      return
    }
    try {
      await copyWithFallback(result.content)
      toast(`已复制 ${result.included} 句`, {
        description: result.omitted > 0 ? `${result.omitted} 句未打点已跳过` : 'LRC 已就绪',
        tone: 'success',
      })
    } catch {
      toast('复制失败', { description: '检查剪贴板权限后再试', tone: 'error' })
    }
  }, [buildCurrentLrc, toast])

  const handleExport = useCallback(() => {
    const result = buildCurrentLrc()
    if (result.included === 0) {
      toast('还没有已打点的歌词', { tone: 'error' })
      return
    }
    const blob = new Blob([`\uFEFF${result.content}`], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `${sanitizeFilename(projectRef.current.title)}.lrc`
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 1000)
    toast(`已导出 ${result.included} 句`, {
      description: result.omitted > 0 ? `${result.omitted} 句未打点已跳过` : 'LRC 文件已下载',
      tone: 'success',
    })
  }, [buildCurrentLrc, toast])

  // ------------------------------------------------------------------ hotkeys
  const hotkeyActions = useRef({
    stamp: stampSelected,
    move: moveSelection,
    nudge: nudgeSelected,
    clear: clearSelectedTime,
    undo,
    edit: () => setEditingId(selectedId),
    toggle: () => void player.toggle(),
    skip: (delta: number) => player.skip(delta),
  })
  hotkeyActions.current = {
    stamp: stampSelected,
    move: moveSelection,
    nudge: nudgeSelected,
    clear: clearSelectedTime,
    undo,
    edit: () => setEditingId(selectedId),
    toggle: () => void player.toggle(),
    skip: (delta: number) => player.skip(delta),
  }
  const modalOpenRef = useRef(false)
  modalOpenRef.current = previewOpen || lyricsDialogOpen || shortcutsOpen || replaceConfirmOpen

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || modalOpenRef.current) return
      const target = event.target
      const targetElement = target instanceof HTMLElement ? target : null
      const insideRow = targetElement?.closest('.lyric-row') ?? null
      const insideTimeButton = targetElement?.closest('.line-time') ?? null
      if (isEditableTarget(target) && !(insideRow && insideTimeButton)) return
      if (targetElement?.closest('[role="menu"], [role="dialog"]')) return
      if (
        targetElement?.closest('[role="slider"]') &&
        !targetElement.closest('.waveform')
      ) {
        return
      }
      const actions = hotkeyActions.current
      const key = event.key
      if ((event.metaKey || event.ctrlKey) && key.toLowerCase() === 'z') {
        event.preventDefault()
        actions.undo()
        return
      }
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.code === 'Space') {
        if (event.repeat) return
        event.preventDefault()
        actions.stamp()
        return
      }
      if (key === 'ArrowUp' || key === 'ArrowDown') {
        event.preventDefault()
        actions.move(key === 'ArrowUp' ? -1 : 1)
        return
      }
      if (key === 'Enter') {
        event.preventDefault()
        actions.edit()
        return
      }
      if (key === 'Backspace' || key === 'Delete') {
        event.preventDefault()
        actions.clear()
        return
      }
      if (key === '[' || key === ']') {
        event.preventDefault()
        actions.nudge((key === '[' ? -10 : 10) * (event.shiftKey ? 10 : 1))
        return
      }
      if (key.toLowerCase() === 'k') {
        event.preventDefault()
        actions.toggle()
        return
      }
      if (key.toLowerCase() === 'j') {
        event.preventDefault()
        actions.skip(-2)
        return
      }
      if (key.toLowerCase() === 'l') {
        event.preventDefault()
        actions.skip(2)
        return
      }
      if (key === 'Escape') {
        setEditingId(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  // ----------------------------------------------------------------- drag/drop
  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    if (!event.dataTransfer.types.includes('Files')) return
    event.preventDefault()
    dragDepthRef.current += 1
    setDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setDragging(false)
  }

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    if (event.dataTransfer.types.includes('Files')) event.preventDefault()
  }

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    dragDepthRef.current = 0
    setDragging(false)
    const files = Array.from(event.dataTransfer.files)
    if (files.length > 0) void processFiles(files)
  }

  const autoDisabled = !analysis || lyricCount === 0 || (preserveTimed && untimedCount === 0)

  return (
    <div
      className="app"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.aac,.wav,.ogg,.flac,.opus"
        className="sr-only"
        aria-label="选择音频文件"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) requestReplace(() => void importAudioFile(file))
        }}
      />
      <a className="skip-link" href="#main-editor">跳到编辑器</a>
      <h1 className="sr-only">{project.title} · 词拍 LyricTap</h1>
      <div className="app-glow" aria-hidden="true" />

      <div className="app-inner">
        <AppHeader
          project={project}
          saveState={saveState}
          canExport={canExport}
          onOpenAudio={openAudioPicker}
          onOpenLyrics={() => setLyricsDialogOpen(true)}
          onLoadDemo={() => requestReplace(loadDemo)}
          onCopy={() => void handleCopy()}
          onExport={handleExport}
          onPreview={() => setPreviewOpen(true)}
        />

        <main className="app-main" id="main-editor" tabIndex={-1}>
          <Transport
            player={player}
            analysis={analysis}
            analysisLoading={analysisLoading}
            lines={project.lyrics}
            activeLineId={activeLineId}
            selectedLineId={selectedId}
            onSeek={seek}
          />

          <MobileStudio
            project={project}
            coverSrc={coverSrc}
            mode={mode}
            onModeChange={setMode}
            duration={player.duration || analysis?.duration || 0}
            timedCount={timedCount}
            offsetMs={offsetMs}
            onOffsetChange={setOffsetMs}
            follow={follow}
            onFollowChange={setFollow}
            analysis={analysis}
            analysisLoading={analysisLoading}
            autoRange={autoRange}
            onAutoRangeChange={setAutoRange}
            preserveTimed={preserveTimed}
            onPreserveChange={setPreserveTimed}
            autoRunning={autoRunning}
            autoProgress={autoProgress}
            autoStage={autoStage}
            autoResult={autoResult}
            untimedCount={untimedCount}
            onAutoRun={() => void runAutoAlign()}
            selectedLine={selectedLine}
          />

          <div className="workspace">
            <Sidebar
              project={project}
              coverSrc={coverSrc}
              player={player}
              analysis={analysis}
              analysisLoading={analysisLoading}
              mode={mode}
              onModeChange={setMode}
              selectedLine={selectedLine}
              selectedIndex={selectedIndex}
              timedCount={timedCount}
              follow={follow}
              onFollowChange={setFollow}
              onNudge={nudgeSelected}
              onClearTime={clearSelectedTime}
              offsetMs={offsetMs}
              onOffsetChange={setOffsetMs}
              autoRange={autoRange}
              onAutoRangeChange={setAutoRange}
              preserveTimed={preserveTimed}
              onPreserveChange={setPreserveTimed}
              autoRunning={autoRunning}
              autoProgress={autoProgress}
              autoStage={autoStage}
              autoResult={autoResult}
              untimedCount={untimedCount}
              onAutoRun={() => void runAutoAlign()}
              onOpenShortcuts={() => setShortcutsOpen(true)}
              pulseKey={stampFx?.key ?? 0}
            />

            <LyricEditor
              lines={project.lyrics}
              mode={mode}
              selectedId={selectedId}
              editingId={editingId}
              activeLineId={activeLineId}
              stampFx={stampFx}
              canUndo={historyVersion > 0}
              timedCount={timedCount}
              onSelect={(id) => {
                setSelectedId(id)
                setEditingId(null)
              }}
              onStartEdit={setEditingId}
              onFinishEdit={finishEdit}
              onCancelEdit={() => setEditingId(null)}
              onDelete={deleteLine}
              onSeekToLine={(line) => {
                if (line.time != null) player.seek(line.time)
              }}
              onAddLine={addLine}
              onOpenImport={() => setLyricsDialogOpen(true)}
              onUndo={undo}
              onClearTimes={clearAllTimes}
              onOpenAuto={() => setMode('auto')}
            />

            <PreviewPanel
              project={project}
              coverSrc={coverSrc}
              player={player}
              line={previewLine}
              previousLine={previousLine}
              nextLine={nextLine}
              timedCount={timedCount}
              averageConfidence={averageConfidence}
              onOpenStage={() => setPreviewOpen(true)}
              onPreviousLine={() => goToLine(-1)}
              onNextLine={() => goToLine(1)}
            />
          </div>
        </main>
      </div>

      {lyricCount > 0 ? (
        <StampDock
          mode={mode}
          selectedLine={selectedLine}
          isPlaying={player.isPlaying}
          canPlay={player.isReady}
          onTogglePlay={() => void player.toggle()}
          onStamp={stampSelected}
          onAutoRun={() => void runAutoAlign()}
          autoRunning={autoRunning}
          autoDisabled={autoDisabled}
          autoProgress={autoProgress}
        />
      ) : null}

      <PreviewStage
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        project={project}
        coverSrc={coverSrc}
        player={player}
        line={previewLine}
        nextLine={nextLine}
        lineIndex={previewLineIndex}
        lineCount={lyricCount}
        onPreviousLine={() => goToLine(-1)}
        onNextLine={() => goToLine(1)}
      />

      <LyricsImportDialog
        open={lyricsDialogOpen}
        onOpenChange={setLyricsDialogOpen}
        onImport={importLyricsText}
      />

      <ShortcutsDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />

      <ConfirmDialog
        open={replaceConfirmOpen}
        onOpenChange={(open) => {
          setReplaceConfirmOpen(open)
          if (!open) pendingReplaceRef.current = null
        }}
        title="替换当前项目？"
        description="当前音频、歌词和打点会被新项目替换。"
        confirmLabel="替换"
        onConfirm={() => {
          const action = pendingReplaceRef.current
          pendingReplaceRef.current = null
          setReplaceConfirmOpen(false)
          action?.()
        }}
      />

      <AnimatePresence>{!booted ? <Splash key="splash" /> : null}</AnimatePresence>
      <AnimatePresence>{dragging ? <DropOverlay key="drop" /> : null}</AnimatePresence>
    </div>
  )
}
