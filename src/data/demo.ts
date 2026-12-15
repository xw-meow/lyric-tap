import type { Project } from '../types'
import { assetUrl } from '../lib/utils'

export const GITHUB_URL = 'https://github.com/xw-meow/lyric-tap'
export const TOUR_STORAGE_KEY = 'lyric-tap:tour-v1'

export const DEMO_TITLE = '岁岁与星辰'
export const DEMO_ARTIST = 'Ant Antilmid'
export const DEMO_AUDIO_URL = assetUrl(`demo/${encodeURIComponent('岁岁与星辰.m4a')}`)
export const DEMO_LYRICS_URL = assetUrl(`demo/${encodeURIComponent('岁岁与星辰.txt')}`)
export const DEMO_COVER_URL = assetUrl('assets/covers/suisui-xingchen.jpg')

export function createEmptyProject(id: string, title = '未命名'): Project {
  return {
    id,
    title,
    artist: '',
    album: '',
    source: 'demo',
    lyrics: [],
    createdAt: Date.now(),
  }
}
