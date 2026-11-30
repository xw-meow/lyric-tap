import type { AppMode, Project } from '../types'
import { normalizeProject } from './lyrics'

const DB_NAME = 'lyric-tap'
const DB_VERSION = 2
const STORE = 'session'
const PROJECT_KEY = 'project'
const AUDIO_KEY = 'audio'
const PREFS_KEY = 'lyric-tap:prefs'

export interface StoredSession {
  version: 1
  project: Project
  audioBlob: Blob | null
  savedAt: number
}

export interface Preferences {
  offsetMs: number
  follow: boolean
  autoPreserve: boolean
  mode: AppMode
}

export const defaultPreferences: Preferences = {
  offsetMs: 0,
  follow: true,
  autoPreserve: false,
  mode: 'manual',
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'))
      return
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION)
    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE)
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error ?? new Error('Failed to open IndexedDB'))
  })
}

function readKey<T>(db: IDBDatabase, key: string): Promise<T | undefined> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readonly')
    const request = tx.objectStore(STORE).get(key)
    request.onsuccess = () => resolve(request.result as T | undefined)
    request.onerror = () => reject(request.error ?? new Error('Failed to read session'))
  })
}

function writeKey(db: IDBDatabase, key: string, value: unknown): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).put(value, key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to write session'))
  })
}

function deleteKey(db: IDBDatabase, key: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite')
    tx.objectStore(STORE).delete(key)
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error ?? new Error('Failed to clear session'))
  })
}

export async function saveProjectSession(project: Project): Promise<void> {
  try {
    const db = await openDb()
    await writeKey(db, PROJECT_KEY, {
      version: 1,
      project,
      savedAt: Date.now(),
    })
    db.close()
  } catch {
    // Saving is a convenience, not a gate for the editor.
  }
}

export async function saveAudioBlob(blob: Blob | null): Promise<void> {
  try {
    const db = await openDb()
    if (blob) await writeKey(db, AUDIO_KEY, blob)
    else await deleteKey(db, AUDIO_KEY)
    db.close()
  } catch {
    // Ignore storage failures.
  }
}

export async function loadSession(): Promise<StoredSession | null> {
  try {
    const db = await openDb()
    const storedProject = await readKey<{ version: 1; project: Project; savedAt: number }>(db, PROJECT_KEY)
    const audioBlob = (await readKey<Blob>(db, AUDIO_KEY)) ?? null
    db.close()
    if (!storedProject || storedProject.version !== 1 || !storedProject.project) return null
    return {
      version: 1,
      project: normalizeProject(storedProject.project),
      audioBlob,
      savedAt: storedProject.savedAt,
    }
  } catch {
    return null
  }
}

export function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY)
    if (!raw) return defaultPreferences
    const parsed = JSON.parse(raw) as Partial<Preferences>
    return {
      offsetMs: typeof parsed.offsetMs === 'number' ? parsed.offsetMs : defaultPreferences.offsetMs,
      follow: typeof parsed.follow === 'boolean' ? parsed.follow : defaultPreferences.follow,
      autoPreserve:
        typeof parsed.autoPreserve === 'boolean' ? parsed.autoPreserve : defaultPreferences.autoPreserve,
      mode: parsed.mode === 'auto' ? 'auto' : 'manual',
    }
  } catch {
    return defaultPreferences
  }
}

export function savePreferences(preferences: Preferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(preferences))
  } catch {
    // Ignore quota/privacy failures.
  }
}
