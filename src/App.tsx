import { AnimatePresence } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react'
import { AppHeader } from './components/AppHeader'
import { CelebrationBurst, type CelebrationPoint } from './components/CelebrationBurst'
import { ConfirmDialog } from './components/ConfirmDialog'
import { DropOverlay } from './components/DropOverlay'
import { LyricsImportDialog } from './components/LyricsImportDialog'
import { LyricsPanel } from './components/LyricEditor'
import { NowColumn } from './components/NowColumn'
import { PreviewStage } from './components/PreviewStage'
import { ShortcutsDialog } from './components/ShortcutsDialog'
import { Splash } from './components/Splash'
import { TransportDock } from './components/TransportDock'
import { useToast } from './components/ui/toast'
import { DEMO_AUDIO_URL, demoProject } from './data/demo'
import { useAudioPlayer } from './hooks/useAudioPlayer'
import { analyzeAudio, decodeAudioUrl } from './lib/audio'
import { getProjectCover } from './lib/artwork'
import { buildLrc, parseLyrics } from './lib/lrc'
import {
  firstLyricLine,
  getLyricLines,
  getTimedLyricLines,
  isLyricLine,
  lyricIndexById,
  stripSectionBrackets,
} from './lib/lyrics'
import {
  loadPreferences,
  loadSession,
  saveAudioBlob,
  savePreferences,
  saveProjectSession,
} from './lib/storage'
import { clamp, isEditableTarget, uid } from './lib/utils'
import type { AudioAnalysis, LyricLine, Project } from './types'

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
  const [analysisLoading, setAnalysisLoading] = useState(true)

  const [offsetMs, setOffsetMs] = useState(preferences.offsetMs)
  const [follow, setFollow] = useState(preferences.follow)

  const [selectedId, setSelectedId] = useState<string | null>(firstLyricLine(demoProject.lyrics)?.id ?? null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [stampFx, setStampFx] = useState<{ id: string; key: number } | null>(null)
  const [celebration, setCelebration] = useState<CelebrationPoint | null>(null)
  const [historyVersion, setHistoryVersion] = useState(0)
  const historyRef = useRef<LyricLine[][]>([])

  const [previewOpen, setPreviewOpen] = useState(false)
  const [lyricsDialogOpen, setLyricsDialogOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [replaceConfirmOpen, setReplaceConfirmOpen] = useState(false)
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)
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
  const previewIndex = lyricIndexById(project.lyrics, previewLine?.id ?? null)

  const nextLine = useMemo(() => {
    if (!previewLine) return null
    if (previewLine.time != null) {
      return timedLines.find((line) => line.time > (previewLine.time ?? 0) + 0.001) ?? null
    }
    const index = lyricLines.findIndex((line) => line.id === previewLine.id)
    return lyricLines[index + 1] ?? null
  }, [previewLine, timedLines, lyricLines])

  const canExport = timedCount > 0
  const canStamp = selectedLine != null && selectedLine.text.trim().length > 0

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
      if (elapsed < 520) await wait(520 - elapsed)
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
      } catch {
        if (cancelled) return
        setAnalysisLoading(false)
        toast('音频分析失败', { tone: 'error' })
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
    savePreferences({ offsetMs, follow })
  }, [offsetMs, follow])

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
      toast('音频未就绪', { tone: 'error' })
      return
    }
    const current = projectRef.current
    const line = current.lyrics.find((item) => item.id === selectedId)
    if (!line || !isLyricLine(line)) {
      toast('先选择一句')
      return
    }
    if (!line.text.trim()) {
      toast('先写下歌词')
      return
    }
    const duration = player.duration || analysis?.duration || 0
    if (duration <= 0) return
    const time = clamp(player.getTime() + offsetMs / 1000, 0, duration)
    const currentLyrics = getLyricLines(current.lyrics)
    const beforeTimed = currentLyrics.filter((item) => item.time != null).length
    applyLyrics((lines) =>
      lines.map((item) => (item.id === line.id ? { ...item, time: Number(time.toFixed(3)) } : item)),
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
      const rect = document.querySelector('.dock-stamp')?.getBoundingClientRect()
      setCelebration({
        key: Date.now(),
        x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
        y: rect ? rect.top + rect.height / 2 : window.innerHeight - 120,
      })
      toast('全部完成', { tone: 'success' })
      if (typeof navigator.vibrate === 'function') navigator.vibrate([12, 40, 18])
    }
  }, [analysis, applyLyrics, offsetMs, player, scrollToLine, selectedId, toast])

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
      const duration = player.duration || analysis?.duration || 0
      const time = clamp(line.time + deltaMs / 1000, 0, duration || Number.MAX_SAFE_INTEGER)
      applyLyrics((lines) =>
        lines.map((item) => (item.id === line.id ? { ...item, time: Number(time.toFixed(3)) } : item)),
      )
    },
    [analysis?.duration, applyLyrics, player.duration, selectedId],
  )

  const clearSelectedTime = useCallback(() => {
    if (!selectedId) return
    applyLyrics((lines) => lines.map((line) => (line.id === selectedId ? { ...line, time: null } : line)))
  }, [applyLyrics, selectedId])

  const clearAllTimes = useCallback(() => {
    if (timedCount === 0) return
    applyLyrics((lines) => lines.map((line) => ({ ...line, time: null })))
    toast('已清空时间')
  }, [applyLyrics, timedCount, toast])

  const requestClearTimes = useCallback(() => {
    if (timedCount === 0) return
    setClearConfirmOpen(true)
  }, [timedCount])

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

  const addSection = useCallback(() => {
    const line: LyricLine = { id: uid('section'), kind: 'section', text: '', time: null }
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
        [...remaining.slice(0, index)].reverse().find(isLyricLine) ??
        remaining.slice(index).find(isLyricLine) ??
        null
      applyLyrics(() => remaining)
      setSelectedId(nextLyric?.id ?? null)
      setEditingId(null)
      if (nextLyric) scrollToLine(nextLyric.id)
    },
    [applyLyrics, scrollToLine],
  )

  const clearTimeAndPrevious = useCallback(() => {
    if (!selectedId) return
    const lines = getLyricLines(projectRef.current.lyrics)
    const index = lines.findIndex((line) => line.id === selectedId)
    if (index < 0) return
    const current = lines[index]
    if (current?.time != null) {
      applyLyrics((prev) =>
        prev.map((line) => (line.id === selectedId ? { ...line, time: null } : line)),
      )
    }
    const previous = index > 0 ? lines[index - 1] : lines[0]
    if (previous) {
      setSelectedId(previous.id)
      setEditingId(null)
      scrollToLine(previous.id)
    }
  }, [applyLyrics, scrollToLine, selectedId])

  const renameProject = useCallback((title: string) => {
    const current = projectRef.current
    if (current.title === title) return
    const next = { ...current, title }
    projectRef.current = next
    setProject(next)
  }, [])

  const undo = useCallback(() => {
    const previous = historyRef.current.pop()
    if (!previous) return
    const current = projectRef.current
    const next = { ...current, lyrics: previous }
    projectRef.current = next
    setProject(next)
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
      setSelectedId(null)
      setEditingId(null)
      historyRef.current = []
      setHistoryVersion(0)
      setSaveState('saving')
      void saveAudioBlob(file)
      toast('音频已载入', { tone: 'success' })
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
      scrollToLine(nextSelection.id)
      toast(`已载入 ${parsed.lyricCount} 句`, { tone: 'success' })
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
    setSelectedId(firstLyricLine(next.lyrics)?.id ?? null)
    setEditingId(null)
    historyRef.current = []
    setHistoryVersion(0)
    void saveAudioBlob(null)
    toast('已载入示例曲目', { tone: 'success' })
  }, [toast])

  const needsReplaceConfirm = useCallback(() => projectRef.current.source === 'file', [])

  const requestReplace = useCallback(
    (action: () => void) => {
      if (!needsReplaceConfirm()) {
        action()
        return
      }
      pendingReplaceRef.current = action
      setReplaceConfirmOpen(true)
    },
    [needsReplaceConfirm],
  )

  const performFiles = useCallback(
    async (files: File[]) => {
      const audio = files.find(isAudioFile)
      const text = files.find(isTextFile)
      if (!audio && !text) {
        toast('不支持的文件', { tone: 'error' })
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
      toast(`已复制 ${result.included} 句`, { tone: 'success' })
    } catch {
      toast('复制失败', { tone: 'error' })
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
    toast(`已导出 ${result.included} 句`, { tone: 'success' })
  }, [buildCurrentLrc, toast])

  // ------------------------------------------------------------------ hotkeys
  const hotkeyActions = useRef({
    stamp: stampSelected,
    move: moveSelection,
    nudge: nudgeSelected,
    clear: clearTimeAndPrevious,
    undo,
    edit: () => setEditingId(selectedId),
    toggle: () => void player.toggle(),
    skip: (delta: number) => player.skip(delta),
    preview: () => setPreviewOpen(true),
    shortcuts: () => setShortcutsOpen(true),
  })
  hotkeyActions.current = {
    stamp: stampSelected,
    move: moveSelection,
    nudge: nudgeSelected,
    clear: clearTimeAndPrevious,
    undo,
    edit: () => setEditingId(selectedId),
    toggle: () => void player.toggle(),
    skip: (delta: number) => player.skip(delta),
    preview: () => setPreviewOpen(true),
    shortcuts: () => setShortcutsOpen(true),
  }
  const modalOpenRef = useRef(false)
  modalOpenRef.current =
    previewOpen || lyricsDialogOpen || shortcutsOpen || replaceConfirmOpen || clearConfirmOpen

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || modalOpenRef.current) return
      const target = event.target
      const targetElement = target instanceof HTMLElement ? target : null
      const insideRow = targetElement?.closest('.lyric-row') ?? null
      const insideTimeButton = targetElement?.closest('.row-time') ?? null
      if (isEditableTarget(target) && !(insideRow && insideTimeButton)) return
      if (targetElement?.closest('[role="menu"], [role="dialog"]')) return
      if (targetElement?.closest('[role="slider"]') && !targetElement.closest('.waveform')) return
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
      if (key.toLowerCase() === 'p') {
        event.preventDefault()
        actions.preview()
        return
      }
      if (key === '?') {
        event.preventDefault()
        actions.shortcuts()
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
      <a className="skip-link" href="#main-editor">
        跳到编辑器
      </a>
      <h1 className="sr-only">{project.title} · 词拍 LyricTap</h1>
      <div className="app-glow" aria-hidden="true" />

      <div className="app-frame">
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
          onOpenShortcuts={() => setShortcutsOpen(true)}
          onRenameTitle={renameProject}
        />

        <main className="app-main" id="main-editor" tabIndex={-1}>
          <NowColumn
            project={project}
            coverSrc={coverSrc}
            player={player}
            analysis={analysis}
            previewLine={previewLine}
            previewIndex={previewIndex}
            timedCount={timedCount}
            selectedLine={selectedLine}
            selectedIndex={selectedIndex}
            follow={follow}
            offsetMs={offsetMs}
            onOffsetChange={setOffsetMs}
            onFollowChange={setFollow}
            onTogglePlay={() => void player.toggle()}
            onOpenStage={() => setPreviewOpen(true)}
            onNudge={nudgeSelected}
            onClearTime={clearSelectedTime}
            onSelectLine={(id) => {
              setSelectedId(id)
              setEditingId(null)
              scrollToLine(id)
            }}
          />

          <LyricsPanel
            lines={project.lyrics}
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
            onAddSection={addSection}
            onOpenImport={() => setLyricsDialogOpen(true)}
            onUndo={undo}
            onRequestClearTimes={requestClearTimes}
          />
        </main>

        <TransportDock
          player={player}
          analysis={analysis}
          analysisLoading={analysisLoading}
          lines={project.lyrics}
          activeLineId={activeLineId}
          selectedLine={selectedLine}
          stampKey={stampFx?.key ?? 0}
          canStamp={canStamp}
          onSeek={seek}
          onStamp={stampSelected}
          onNudge={nudgeSelected}
          onClearTime={clearSelectedTime}
        />
      </div>

      <PreviewStage
        open={previewOpen}
        onOpenChange={setPreviewOpen}
        project={project}
        coverSrc={coverSrc}
        player={player}
        line={previewLine}
        nextLine={nextLine}
        lines={project.lyrics}
        lineIndex={previewIndex}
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
        description="当前音频与歌词会被替换。"
        confirmLabel="替换"
        onConfirm={() => {
          const action = pendingReplaceRef.current
          pendingReplaceRef.current = null
          setReplaceConfirmOpen(false)
          action?.()
        }}
      />

      <ConfirmDialog
        open={clearConfirmOpen}
        onOpenChange={setClearConfirmOpen}
        title="清空全部打点？"
        description="所有已记录的时间都会被清除。"
        confirmLabel="清空"
        danger
        onConfirm={() => {
          setClearConfirmOpen(false)
          clearAllTimes()
        }}
      />

      <CelebrationBurst burst={celebration} />
      <AnimatePresence>{!booted ? <Splash key="splash" /> : null}</AnimatePresence>
      <AnimatePresence>{dragging ? <DropOverlay key="drop" /> : null}</AnimatePresence>
    </div>
  )
}
