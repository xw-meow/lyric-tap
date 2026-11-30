import { useCallback, useEffect, useRef, useState } from 'react'

export interface AudioPlayer {
  currentTime: number
  duration: number
  isPlaying: boolean
  isReady: boolean
  error: string | null
  rate: number
  volume: number
  muted: boolean
  play: () => Promise<void>
  pause: () => void
  toggle: () => Promise<void>
  seek: (time: number) => void
  skip: (delta: number) => void
  setRate: (rate: number) => void
  setVolume: (volume: number) => void
  toggleMute: () => void
  getTime: () => number
}

export function useAudioPlayer(src: string | null): AudioPlayer {
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const rafRef = useRef<number | null>(null)
  const [currentTime, setCurrentTime] = useState(0)
  const [duration, setDuration] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isReady, setIsReady] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [rate, setRateState] = useState(1)
  const [volume, setVolumeState] = useState(0.82)
  const [muted, setMuted] = useState(false)
  const volumeRef = useRef(volume)
  const lastPaint = useRef(0)

  useEffect(() => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.volume = volumeRef.current
    audioRef.current = audio

    const onLoaded = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
      setIsReady(true)
      setError(null)
    }
    const onDuration = () => {
      setDuration(Number.isFinite(audio.duration) ? audio.duration : 0)
    }
    const onPlay = () => setIsPlaying(true)
    const onPause = () => setIsPlaying(false)
    const onEnded = () => {
      setIsPlaying(false)
      setCurrentTime(audio.duration || 0)
    }
    const onError = () => {
      setIsReady(false)
      setIsPlaying(false)
      setError('音频无法播放')
    }
    const loop = (timestamp: number) => {
      if (timestamp - lastPaint.current > 32) {
        setCurrentTime(audio.currentTime)
        lastPaint.current = timestamp
      }
      if (!audio.paused) rafRef.current = requestAnimationFrame(loop)
    }
    const startLoop = () => {
      if (rafRef.current == null) rafRef.current = requestAnimationFrame(loop)
    }
    const stopLoop = () => {
      if (rafRef.current != null) {
        cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
      setCurrentTime(audio.currentTime)
    }

    audio.addEventListener('loadedmetadata', onLoaded)
    audio.addEventListener('durationchange', onDuration)
    audio.addEventListener('play', () => {
      onPlay()
      startLoop()
    })
    audio.addEventListener('pause', () => {
      onPause()
      stopLoop()
    })
    audio.addEventListener('ended', () => {
      onEnded()
      stopLoop()
    })
    audio.addEventListener('error', onError)

    return () => {
      stopLoop()
      audio.pause()
      audio.removeAttribute('src')
      audio.load()
      audioRef.current = null
    }
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.pause()
    setCurrentTime(0)
    setIsPlaying(false)
    setIsReady(false)
    setError(null)
    setDuration(0)
    if (src) {
      audio.src = src
      audio.load()
    } else {
      audio.removeAttribute('src')
    }
  }, [src])

  const play = useCallback(async () => {
    const audio = audioRef.current
    if (!audio || !audio.src) return
    try {
      await audio.play()
    } catch {
      setIsPlaying(false)
      setError('点击播放以继续')
    }
  }, [])

  const pause = useCallback(() => {
    audioRef.current?.pause()
  }, [])

  const toggle = useCallback(async () => {
    const audio = audioRef.current
    if (!audio) return
    if (audio.paused) await play()
    else audio.pause()
  }, [play])

  const seek = useCallback((time: number) => {
    const audio = audioRef.current
    if (!audio) return
    const target = Math.max(0, Math.min(audio.duration || 0, time))
    audio.currentTime = target
    setCurrentTime(target)
  }, [])

  const skip = useCallback(
    (delta: number) => {
      seek((audioRef.current?.currentTime ?? 0) + delta)
    },
    [seek],
  )

  const setRate = useCallback((nextRate: number) => {
    const audio = audioRef.current
    if (!audio) return
    audio.playbackRate = nextRate
    setRateState(nextRate)
  }, [])

  const setVolume = useCallback((nextVolume: number) => {
    const audio = audioRef.current
    if (!audio) return
    const clamped = Math.max(0, Math.min(1, nextVolume))
    audio.volume = clamped
    audio.muted = clamped === 0
    setMuted(clamped === 0)
    setVolumeState(clamped)
    volumeRef.current = clamped
  }, [])

  const toggleMute = useCallback(() => {
    const audio = audioRef.current
    if (!audio) return
    audio.muted = !audio.muted
    setMuted(audio.muted)
  }, [])

  const getTime = useCallback(() => audioRef.current?.currentTime ?? 0, [])

  return {
    currentTime,
    duration,
    isPlaying,
    isReady,
    error,
    rate,
    volume,
    muted,
    play,
    pause,
    toggle,
    seek,
    skip,
    setRate,
    setVolume,
    toggleMute,
    getTime,
  }
}
