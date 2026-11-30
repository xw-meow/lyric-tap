import type { LyricLineKind, Project } from '../types'

export const DEMO_AUDIO_URL = '/demo/night-flight.m4a'
export const DEMO_DURATION = 60

interface DemoRow {
  kind: LyricLineKind
  text: string
  time?: number
}

const demoRows: DemoRow[] = [
  { kind: 'section', text: '主歌' },
  { kind: 'lyric', text: '夜航的灯 把海面切开', time: 10.42 },
  { kind: 'lyric', text: '风从舷窗 偷走对白', time: 15.42 },
  { kind: 'lyric', text: '我把心事 调成静音', time: 20.42 },
  { kind: 'lyric', text: '等一颗星 落进掌心', time: 25.42 },
  { kind: 'spacer', text: '' },
  { kind: 'section', text: '副歌' },
  { kind: 'lyric', text: '云层之上 没有回音', time: 30.42 },
  { kind: 'lyric', text: '只有耳机 里的呼吸', time: 35.42 },
  { kind: 'lyric', text: '如果城市 也会失眠', time: 40.42 },
  { kind: 'lyric', text: '就让我们 慢一点', time: 45.42 },
  { kind: 'spacer', text: '' },
  { kind: 'section', text: '尾声' },
  { kind: 'lyric', text: '慢一点', time: 50.42 },
]

export const demoProject: Project = {
  id: 'demo-night-flight',
  title: '夜航',
  artist: '词拍 Sample',
  album: 'Night Flight',
  source: 'demo',
  cover: '/assets/covers/night-flight.svg',
  createdAt: 0,
  lyrics: demoRows.map((row, index) => ({
    id: `demo-line-${index}`,
    kind: row.kind,
    text: row.text,
    time: row.time ?? null,
    confidence: row.kind === 'lyric' ? 0.94 : undefined,
  })),
}
