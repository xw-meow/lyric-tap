import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { formatTimestamp } from '../lib/format'
import { clamp } from '../lib/utils'

interface TimeFieldProps {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  label: string
  disabled?: boolean
}

function parseTimeInput(raw: string): number | null {
  const value = raw.trim().replace(',', '.')
  if (!value) return null
  if (value.includes(':')) {
    const [minutesPart, secondsPart] = value.split(':')
    const minutes = Number(minutesPart)
    const seconds = Number(secondsPart)
    if (!Number.isFinite(minutes) || !Number.isFinite(seconds)) return null
    return minutes * 60 + seconds
  }
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : null
}

export function TimeField({ value, onChange, min = 0, max = Number.POSITIVE_INFINITY, label, disabled }: TimeFieldProps) {
  const [text, setText] = useState(formatTimestamp(value))
  const [focused, setFocused] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!focused) setText(formatTimestamp(value))
  }, [value, focused])

  const commit = () => {
    const parsed = parseTimeInput(text)
    if (parsed == null) {
      setText(formatTimestamp(value))
      return
    }
    const next = clamp(parsed, min, max)
    onChange(next)
    setText(formatTimestamp(next))
  }

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      commit()
      inputRef.current?.blur()
    }
    if (event.key === 'Escape') {
      setText(formatTimestamp(value))
      inputRef.current?.blur()
    }
  }

  return (
    <input
      ref={inputRef}
      className="time-input"
      value={text}
      aria-label={label}
      disabled={disabled}
      name="time"
      inputMode="decimal"
      autoComplete="off"
      spellCheck={false}
      onFocus={(event) => {
        setFocused(true)
        event.currentTarget.select()
      }}
      onBlur={() => {
        setFocused(false)
        commit()
      }}
      onChange={(event) => setText(event.target.value)}
      onKeyDown={onKeyDown}
    />
  )
}
