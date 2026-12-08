export interface AudioTags {
  title?: string
  artist?: string
  album?: string
  coverUrl?: string
  lyrics?: string
}

const MAX_COVER_BYTES = 6 * 1024 * 1024
const MAX_COVER_SIDE = 640

function readAscii(bytes: Uint8Array, start: number, length: number) {
  let out = ''
  for (let i = start; i < start + length && i < bytes.length; i += 1) out += String.fromCharCode(bytes[i] ?? 0)
  return out
}

function decodeText(bytes: Uint8Array, encoding: number): string {
  if (bytes.length === 0) return ''
  try {
    if (encoding === 1) {
      if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes.subarray(2))
      if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes.subarray(2))
      return new TextDecoder('utf-16le').decode(bytes)
    }
    if (encoding === 2) return new TextDecoder('utf-16be').decode(bytes)
    if (encoding === 3) return new TextDecoder('utf-8').decode(bytes)
    return new TextDecoder('windows-1252').decode(bytes)
  } catch {
    return ''
  }
}

function trimText(value: string) {
  return value.replace(/\u0000+$/g, '').replace(/\u0000/g, '').trim()
}

function readSynchsafe(bytes: Uint8Array, offset: number) {
  return (
    ((bytes[offset] ?? 0) & 0x7f) * 0x200000 +
    ((bytes[offset + 1] ?? 0) & 0x7f) * 0x4000 +
    ((bytes[offset + 2] ?? 0) & 0x7f) * 0x80 +
    ((bytes[offset + 3] ?? 0) & 0x7f)
  )
}

function readUint32(bytes: Uint8Array, offset: number) {
  return (
    ((bytes[offset] ?? 0) << 24) |
    ((bytes[offset + 1] ?? 0) << 16) |
    ((bytes[offset + 2] ?? 0) << 8) |
    (bytes[offset + 3] ?? 0)
  )
}

function readUint64(bytes: Uint8Array, offset: number) {
  return readUint32(bytes, offset) * 0x100000000 + (readUint32(bytes, offset + 4) >>> 0)
}

async function normalizeCover(bytes: Uint8Array, type: string): Promise<string | undefined> {
  if (!bytes.length || bytes.length > MAX_COVER_BYTES) return undefined
  const mime = type.startsWith('image/') ? type : 'image/jpeg'
  const blob = new Blob([bytes as BlobPart], { type: mime })
  try {
    const bitmap = await createImageBitmap(blob)
    const scale = Math.min(1, MAX_COVER_SIDE / Math.max(bitmap.width, bitmap.height))
    const width = Math.max(1, Math.round(bitmap.width * scale))
    const height = Math.max(1, Math.round(bitmap.height * scale))
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height
    const context = canvas.getContext('2d')
    if (!context) throw new Error('no canvas')
    context.drawImage(bitmap, 0, 0, width, height)
    bitmap.close()
    return canvas.toDataURL('image/jpeg', 0.86)
  } catch {
    return new Promise((resolve) => {
      const reader = new FileReader()
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : undefined)
      reader.onerror = () => resolve(undefined)
      reader.readAsDataURL(blob)
    })
  }
}

interface RawPicture {
  bytes: Uint8Array
  mime: string
}

async function parseId3(bytes: Uint8Array): Promise<{ tags: AudioTags; picture?: RawPicture }> {
  const tags: AudioTags = {}
  let picture: RawPicture | undefined
  const major = bytes[3] ?? 4
  const flags = bytes[5] ?? 0
  const tagSize = readSynchsafe(bytes, 6)
  let cursor = 10

  if (flags & 0x40) {
    if (major >= 4) cursor += readSynchsafe(bytes, cursor)
    else cursor += 4 + readUint32(bytes, cursor)
  }

  const end = Math.min(bytes.length, 10 + tagSize)
  const textFrames: Record<string, 'title' | 'artist' | 'album' | 'lyrics'> = {
    TIT2: 'title',
    TT2: 'title',
    TPE1: 'artist',
    TP1: 'artist',
    TALB: 'album',
    TAL: 'album',
    USLT: 'lyrics',
    ULT: 'lyrics',
  }

  while (cursor + 10 <= end) {
    const id =
      major === 2
        ? readAscii(bytes, cursor, 3)
        : readAscii(bytes, cursor, 4)
    if (!/^[A-Z0-9]{3,4}$/.test(id)) break
    const headerSize = major === 2 ? 6 : 10
    const frameSize =
      major === 2
        ? ((bytes[cursor + 3] ?? 0) << 16) | ((bytes[cursor + 4] ?? 0) << 8) | (bytes[cursor + 5] ?? 0)
        : major >= 4
          ? readSynchsafe(bytes, cursor + 4)
          : readUint32(bytes, cursor + 4)
    if (frameSize <= 0 || cursor + headerSize + frameSize > end) break
    const payloadStart = cursor + headerSize
    const payload = bytes.subarray(payloadStart, payloadStart + frameSize)
    cursor = payloadStart + frameSize

    const textKey = textFrames[id]
    if (textKey && payload.length > 0) {
      const encoding = payload[0] ?? 3
      let body = payload.subarray(1)
      if (id === 'USLT' || id === 'ULT') body = body.subarray(4)
      const text = trimText(decodeText(body, encoding))
      if (text) tags[textKey] = text
      continue
    }

    if (id === 'APIC' || id === 'PIC') {
      if (payload.length < 4) continue
      const encoding = payload[0] ?? 3
      let offset = 1
      let mime = 'image/jpeg'
      if (id === 'PIC') {
        const format = readAscii(payload, offset, 3).toLowerCase()
        mime = format === 'png' ? 'image/png' : 'image/jpeg'
        offset += 3
      } else {
        let mimeEnd = offset
        while (mimeEnd < payload.length && payload[mimeEnd] !== 0) mimeEnd += 1
        mime = readAscii(payload, offset, mimeEnd - offset) || 'image/jpeg'
        offset = mimeEnd + 1
      }
      offset += 1
      if (encoding === 1 || encoding === 2) {
        while (offset + 1 < payload.length && !(payload[offset] === 0 && payload[offset + 1] === 0)) offset += 2
        offset += 2
      } else {
        while (offset < payload.length && payload[offset] !== 0) offset += 1
        offset += 1
      }
      const imageBytes = payload.subarray(offset)
      if (imageBytes.length > 0) {
        picture = { bytes: imageBytes, mime }
        break
      }
    }
  }

  return { tags, picture }
}

interface Mp4Box {
  type: string
  start: number
  dataStart: number
  end: number
}

function readMp4Boxes(bytes: Uint8Array, start: number, end: number): Mp4Box[] {
  const boxes: Mp4Box[] = []
  let cursor = start
  while (cursor + 8 <= end) {
    let size = readUint32(bytes, cursor)
    const type = readAscii(bytes, cursor + 4, 4)
    let header = 8
    if (size === 1) {
      if (cursor + 16 > end) break
      size = readUint64(bytes, cursor + 8)
      header = 16
    }
    if (size === 0) size = end - cursor
    if (size < header || cursor + size > end) break
    boxes.push({ type, start: cursor, dataStart: cursor + header, end: cursor + size })
    cursor += size
  }
  return boxes
}

function findBox(boxes: Mp4Box[], type: string) {
  return boxes.find((box) => box.type === type)
}

async function parseMp4(bytes: Uint8Array): Promise<{ tags: AudioTags; picture?: RawPicture }> {
  const tags: AudioTags = {}
  let picture: RawPicture | undefined
  const root = readMp4Boxes(bytes, 0, bytes.length)
  const moov = findBox(root, 'moov')
  if (!moov) return { tags }
  const udta = findBox(readMp4Boxes(bytes, moov.dataStart, moov.end), 'udta')
  if (!udta) return { tags }
  const meta = findBox(readMp4Boxes(bytes, udta.dataStart, udta.end), 'meta')
  if (!meta) return { tags }
  const ilst = findBox(readMp4Boxes(bytes, meta.dataStart + 4, meta.end), 'ilst')
  if (!ilst) return { tags }

  const items = readMp4Boxes(bytes, ilst.dataStart, ilst.end)
  const readItem = (type: string) => {
    const item = findBox(items, type)
    if (!item) return undefined
    const data = findBox(readMp4Boxes(bytes, item.dataStart, item.end), 'data')
    if (!data) return undefined
    return bytes.subarray(data.dataStart + 8, data.end)
  }

  const title = readItem('©nam')
  if (title) tags.title = trimText(new TextDecoder('utf-8').decode(title))
  const artist = readItem('©ART')
  if (artist) tags.artist = trimText(new TextDecoder('utf-8').decode(artist))
  const album = readItem('©alb')
  if (album) tags.album = trimText(new TextDecoder('utf-8').decode(album))
  const lyrics = readItem('©lyr')
  if (lyrics) tags.lyrics = trimText(new TextDecoder('utf-8').decode(lyrics))
  const cover = readItem('covr')
  if (cover && cover.length > 8) {
    const mime = cover[0] === 0x89 && cover[1] === 0x50 ? 'image/png' : 'image/jpeg'
    picture = { bytes: cover, mime }
  }
  return { tags, picture }
}

async function parseFlac(bytes: Uint8Array): Promise<{ tags: AudioTags; picture?: RawPicture }> {
  const tags: AudioTags = {}
  let picture: RawPicture | undefined
  let cursor = 4
  while (cursor + 4 <= bytes.length) {
    const header = bytes[cursor] ?? 0
    const isLast = (header & 0x80) !== 0
    const type = header & 0x7f
    const size = ((bytes[cursor + 1] ?? 0) << 16) | ((bytes[cursor + 2] ?? 0) << 8) | (bytes[cursor + 3] ?? 0)
    const start = cursor + 4
    const end = start + size
    if (end > bytes.length) break
    if (type === 4) {
      let offset = start
      const vendorEnd = offset + 4 + readUint32(bytes, offset)
      offset = vendorEnd
      const count = readUint32(bytes, offset)
      offset += 4
      for (let i = 0; i < count && offset + 4 <= end; i += 1) {
        const length = readUint32(bytes, offset)
        offset += 4
        const entry = new TextDecoder('utf-8').decode(bytes.subarray(offset, offset + length))
        offset += length
        const equals = entry.indexOf('=')
        if (equals < 0) continue
        const key = entry.slice(0, equals).toUpperCase()
        const value = entry.slice(equals + 1)
        if (key === 'TITLE') tags.title = value
        if (key === 'ARTIST') tags.artist = value
        if (key === 'ALBUM') tags.album = value
        if (key === 'LYRICS' || key === 'UNSYNCEDLYRICS') tags.lyrics = value
      }
    } else if (type === 6) {
      let offset = start + 4
      const mimeLength = readUint32(bytes, offset)
      offset += 4
      const mime = readAscii(bytes, offset, mimeLength)
      offset += mimeLength
      const descLength = readUint32(bytes, offset)
      offset += 4 + descLength
      offset += 16
      const imageLength = readUint32(bytes, offset)
      offset += 4
      picture = { bytes: bytes.subarray(offset, offset + imageLength), mime }
    }
    if (isLast) break
    cursor = end
  }
  return { tags, picture }
}

/** Read title/artist/cover/lyrics from the audio container, best effort. */
export async function extractAudioTags(buffer: ArrayBuffer): Promise<AudioTags> {
  const bytes = new Uint8Array(buffer)
  let result: { tags: AudioTags; picture?: RawPicture } = { tags: {} }
  try {
    if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
      result = await parseId3(bytes)
    } else if (bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
      result = await parseMp4(bytes)
    } else if (bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43) {
      result = await parseFlac(bytes)
    }
  } catch {
    result = { tags: {} }
  }

  const tags = result.tags
  if (result.picture) {
    tags.coverUrl = await normalizeCover(result.picture.bytes, result.picture.mime)
  }
  return tags
}

/** Uniform naming for file-based projects. */
export function splitTrackName(fileName: string) {
  const base = fileName.replace(/\.[^.]+$/, '').trim()
  const parts = base.split(/\s+[-–—]\s+/)
  if (parts.length >= 2) {
    return { artist: parts[0].trim(), title: parts.slice(1).join(' - ').trim() || base }
  }
  return { title: base, artist: '' }
}
