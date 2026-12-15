import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'

export type Language = 'zh' | 'en'

type PluralMessage = { one: string; other: string }
type MessageValue = string | PluralMessage

const zh = {
  'common.cancel': '取消',
  'common.import': '导入',
  'common.undo': '撤销',
  'common.close': '关闭',
  'common.emptyLine': '空行',
  'common.notSelected': '未选择',
  'common.loading': '正在加载…',
  'common.fullscreenPreview': '全屏预览',
  'common.playbackProgress': '播放进度',

  'app.homeTitle': '词拍 LyricTap',
  'app.studioTitle': '{title} · 词拍 LyricTap',
  'app.metaDescription': '词拍 — 导入歌曲歌词，制作并导出标准 LRC。',
  'app.chooseAudioFile': '选择音频文件',
  'app.skipToLyrics': '跳到歌词',

  'project.untitled': '未命名',
  'project.untitledAudio': '未命名音频',

  'lang.switch': '切换语言',
  'lang.zhName': '中文',
  'lang.enName': 'English',

  'player.play': '播放',
  'player.pause': '暂停',
  'player.cannotPlay': '音频无法播放',
  'player.clickToPlay': '点击播放以继续',

  'toast.analysisFailed': '音频分析失败',
  'toast.audioNotReady': '音频未就绪',
  'toast.selectLineFirst': '先选择一句',
  'toast.writeLyricsFirst': '先写下歌词',
  'toast.allDone': '全部完成',
  'toast.timesCleared': '已清空时间',
  'toast.undone': '已撤销',
  'toast.unsupportedAudio': '不支持这个音频',
  'toast.songLoaded': '歌曲已载入',
  'toast.audioReadFailed': '音频读取失败',
  'toast.noLyricsFound': '没有读到歌词',
  'toast.lyricsLoaded': '已载入 {count} 句',
  'toast.demoFailed': '示例加载失败',
  'toast.audioExpired': '音频文件已失效',
  'toast.unsupportedFile': '不支持的文件',
  'toast.importSongFirst': '先导入歌曲',
  'toast.noTimedLyrics': '还没有已打点的歌词',
  'toast.copied': '已复制 {count} 句',
  'toast.copyFailed': '复制失败',
  'toast.exported': '已导出 {count} 句',

  'header.backHome': '返回首页',
  'header.renameTrack': '重命名曲目',
  'header.rename': '重命名',
  'header.renameTrackWithTitle': '重命名曲目：{title}',
  'header.saving': '保存中',
  'header.saved': '已保存',
  'header.help': '帮助',
  'header.tour': '使用引导',
  'header.shortcuts': '快捷键',
  'header.githubRepo': 'GitHub 仓库',
  'header.import': '导入',
  'header.audio': '音频',
  'header.lyrics': '歌词',
  'header.demoTrack': '示例曲目',
  'header.copyLrc': '复制 LRC',
  'header.noTimedLyrics': '暂无已打点歌词',
  'header.copy': '复制',
  'header.exportLrc': '导出 LRC',
  'header.export': '导出',

  'home.title': '词拍，聚焦音乐与歌词',
  'home.float.lineTiming': '逐句打点',
  'home.float.waveSync': '波形同步',
  'home.float.export': '导出',
  'home.eyebrow': '本地 · 歌词打点',
  'home.sub': '导入歌曲歌词，然后制作标准的LRC并导出',
  'home.importSong': '导入歌曲',
  'home.viewDemo': '查看示例',
  'home.loadingDemo': '正在加载示例…',
  'home.continueSession': '继续上次工程',
  'home.openSource': '开源在 GitHub',

  'now.sectionLabel': '曲目与当前句',
  'now.clearTime': '清除时间',
  'now.selectLine': '选择一句歌词',
  'now.nudgeLabel': '微调时间',
  'now.nudgeEarlier': '提前 {ms}ms',
  'now.nudgeLater': '延后 {ms}ms',
  'now.nudgeEarlierAria': '提前 {ms} 毫秒',
  'now.nudgeLaterAria': '延后 {ms} 毫秒',

  'settings.offsetAria': '打点补偿 {offset}',
  'settings.offset': '打点补偿',
  'settings.resetOffset': '重置补偿',
  'settings.zero': '归零',
  'settings.followAria': '跟随播放',
  'settings.follow': '跟随',

  'dock.label': '播放与打点',
  'dock.back5': '后退 5 秒',
  'dock.forward5': '前进 5 秒',
  'dock.speed': '播放速度',
  'dock.volume': '音量',
  'dock.bpmAria': '速度 {bpm} BPM',
  'dock.stamp': '打点',

  'lyrics.label': '歌词编辑器',
  'lyrics.title': '歌词',
  'lyrics.countAria': '已打点 {timed} / {total}',
  'lyrics.import': '导入歌词',
  'lyrics.addLine': '添加一句',
  'lyrics.clearAll': '清空全部打点',
  'lyrics.more': '更多操作',
  'lyrics.addSection': '添加段落',
  'lyrics.importEllipsis': '导入歌词…',
  'lyrics.emptyTitle': '还没有歌词',
  'lyrics.listAria': '歌词行',
  'lyrics.noLines': '还没有歌词行',

  'row.jumpTo': '跳转到 {time}',
  'row.untimed': '未打点',
  'row.editLyricAria': '编辑第 {index} 句歌词',
  'row.edit': '编辑',
  'row.editLineAria': '编辑第 {index} 句',
  'row.delete': '删除',
  'row.deleteLineAria': '删除第 {index} 句',

  'section.aria': '段落：{text}',
  'section.placeholder': '段落',
  'section.editAria': '编辑段落注释',
  'section.deleteAria': '删除段落注释',

  'preview.waiting': '等待歌词',
  'preview.title': '歌词预览',
  'preview.description': '全屏查看歌词与播放进度',
  'preview.close': '关闭预览',
  'preview.coverAlt': '{title} 封面',
  'preview.previous': '上一句',
  'preview.next': '下一句',

  'import.description': 'LRC、增强 LRC 与纯文本。[段落注释] 与空行会保留。',
  'import.contentAria': '歌词内容',
  'import.placeholder': '[00:10.42]夜航的灯 把海面切开\n[00:15.42]风从舷窗 偷走对白\n\n[主歌]\n纯歌词也可以',
  'import.dropHint': '拖入 .lrc / .txt',
  'import.summaryLyrics': '{count} 句',
  'import.summaryTimed': '{count} 句带时间',
  'import.summaryPlain': '纯歌词',
  'import.summarySections': '{count} 段',
  'import.summarySpacers': '{count} 空行',
  'import.idle': '等待粘贴',
  'import.chooseFileAria': '选择歌词文件',
  'import.chooseFile': '选择文件',

  'shortcuts.title': '快捷键',
  'shortcuts.description': '编辑器键盘快捷键一览',
  'shortcuts.groupPlayback': '播放',
  'shortcuts.groupTiming': '打点',
  'shortcuts.groupEdit': '编辑',
  'shortcuts.playPause': '播放 / 暂停',
  'shortcuts.skip': '快退 / 快进',
  'shortcuts.stamp': '给当前句打点',
  'shortcuts.prevNext': '上一句 / 下一句',
  'shortcuts.nudge10': '微调 10ms',
  'shortcuts.nudge100': '微调 100ms',
  'shortcuts.clearAndPrev': '清除时间并选上一句',
  'shortcuts.editCurrent': '编辑当前句',
  'shortcuts.overview': '快捷键一览',
  'shortcuts.closeOverlay': '关闭浮层',

  'tour.label': '使用引导',
  'tour.step1Title': '选一句歌词',
  'tour.step1Before': '点击任意一行，或按 ',
  'tour.step1After': ' 切换当前句。',
  'tour.step2Title': '播放并打点',
  'tour.step2Before': '播放时按 ',
  'tour.step2Between': ' 记录时间并跳到下一句，',
  'tour.step2After': ' 播放 / 暂停。',
  'tour.step3Title': '微调毫秒',
  'tour.step3Before': '按 ',
  'tour.step3Between': ' 微调 10ms，',
  'tour.step3After': ' + 括号微调 100ms。',
  'tour.step4Title': '带走成果',
  'tour.step4Before': '按 ',
  'tour.step4After': ' 全屏预览，复制或导出标准 LRC。',
  'tour.skip': '跳过',
  'tour.prev': '上一步',
  'tour.next': '下一步',
  'tour.start': '开始使用',
  'tour.hint': '目标区域暂不可见，继续下一步',

  'drop.title': '松手导入',

  'confirm.replaceTitle': '替换当前项目？',
  'confirm.replaceDescription': '当前音频与歌词会被替换。',
  'confirm.replace': '替换',
  'confirm.clearTitle': '清空全部打点？',
  'confirm.clearDescription': '所有已记录的时间都会被清除。',
  'confirm.clear': '清空',
} as const

export type MessageKey = keyof typeof zh

const en: Record<MessageKey, MessageValue> = {
  'common.cancel': 'Cancel',
  'common.import': 'Import',
  'common.undo': 'Undo',
  'common.close': 'Close',
  'common.emptyLine': 'Empty line',
  'common.notSelected': 'Not selected',
  'common.loading': 'Loading…',
  'common.fullscreenPreview': 'Fullscreen preview',
  'common.playbackProgress': 'Playback progress',

  'app.homeTitle': 'LyricTap',
  'app.studioTitle': '{title} · LyricTap',
  'app.metaDescription': 'LyricTap — Import a song and its lyrics, time every line, and export standard LRC.',
  'app.chooseAudioFile': 'Choose audio file',
  'app.skipToLyrics': 'Skip to lyrics',

  'project.untitled': 'Untitled',
  'project.untitledAudio': 'Untitled audio',

  'lang.switch': 'Switch language',
  'lang.zhName': 'Chinese',
  'lang.enName': 'English',

  'player.play': 'Play',
  'player.pause': 'Pause',
  'player.cannotPlay': 'Audio cannot be played',
  'player.clickToPlay': 'Click play to continue',

  'toast.analysisFailed': 'Audio analysis failed',
  'toast.audioNotReady': 'Audio is not ready',
  'toast.selectLineFirst': 'Select a line first',
  'toast.writeLyricsFirst': 'Write some lyrics first',
  'toast.allDone': 'All done',
  'toast.timesCleared': 'Timestamps cleared',
  'toast.undone': 'Undone',
  'toast.unsupportedAudio': 'Unsupported audio file',
  'toast.songLoaded': 'Song loaded',
  'toast.audioReadFailed': 'Failed to read audio',
  'toast.noLyricsFound': 'No lyrics found',
  'toast.lyricsLoaded': { one: 'Loaded {count} line', other: 'Loaded {count} lines' },
  'toast.demoFailed': 'Failed to load sample',
  'toast.audioExpired': 'Audio file is no longer available',
  'toast.unsupportedFile': 'Unsupported file',
  'toast.importSongFirst': 'Import a song first',
  'toast.noTimedLyrics': 'No timed lyrics yet',
  'toast.copied': { one: 'Copied {count} line', other: 'Copied {count} lines' },
  'toast.copyFailed': 'Copy failed',
  'toast.exported': { one: 'Exported {count} line', other: 'Exported {count} lines' },

  'header.backHome': 'Back to home',
  'header.renameTrack': 'Rename track',
  'header.rename': 'Rename',
  'header.renameTrackWithTitle': 'Rename track: {title}',
  'header.saving': 'Saving',
  'header.saved': 'Saved',
  'header.help': 'Help',
  'header.tour': 'Guide',
  'header.shortcuts': 'Shortcuts',
  'header.githubRepo': 'GitHub repository',
  'header.import': 'Import',
  'header.audio': 'Audio',
  'header.lyrics': 'Lyrics',
  'header.demoTrack': 'Sample track',
  'header.copyLrc': 'Copy LRC',
  'header.noTimedLyrics': 'No timed lyrics yet',
  'header.copy': 'Copy',
  'header.exportLrc': 'Export LRC',
  'header.export': 'Export',

  'home.title': 'Lyrics, on the beat.',
  'home.float.lineTiming': 'Line-by-line',
  'home.float.waveSync': 'Waveform sync',
  'home.float.export': 'Export',
  'home.eyebrow': 'LOCAL · LYRIC TIMING',
  'home.sub': 'Import a song and its lyrics, then build and export standard LRC.',
  'home.importSong': 'Import song',
  'home.viewDemo': 'View sample',
  'home.loadingDemo': 'Loading sample…',
  'home.continueSession': 'Continue last session',
  'home.openSource': 'Open source on GitHub',

  'now.sectionLabel': 'Track and current line',
  'now.clearTime': 'Clear time',
  'now.selectLine': 'Select a lyric line',
  'now.nudgeLabel': 'Adjust time',
  'now.nudgeEarlier': '{ms}ms earlier',
  'now.nudgeLater': '{ms}ms later',
  'now.nudgeEarlierAria': '{ms} ms earlier',
  'now.nudgeLaterAria': '{ms} ms later',

  'settings.offsetAria': 'Timing offset {offset}',
  'settings.offset': 'Timing offset',
  'settings.resetOffset': 'Reset offset',
  'settings.zero': 'Zero',
  'settings.followAria': 'Follow playback',
  'settings.follow': 'Follow',

  'dock.label': 'Playback and timing',
  'dock.back5': 'Back 5 seconds',
  'dock.forward5': 'Forward 5 seconds',
  'dock.speed': 'Playback speed',
  'dock.volume': 'Volume',
  'dock.bpmAria': 'Tempo {bpm} BPM',
  'dock.stamp': 'Stamp',

  'lyrics.label': 'Lyrics editor',
  'lyrics.title': 'Lyrics',
  'lyrics.countAria': 'Timed {timed} of {total}',
  'lyrics.import': 'Import lyrics',
  'lyrics.addLine': 'Add line',
  'lyrics.clearAll': 'Clear all timestamps',
  'lyrics.more': 'More actions',
  'lyrics.addSection': 'Add section',
  'lyrics.importEllipsis': 'Import lyrics…',
  'lyrics.emptyTitle': 'No lyrics yet',
  'lyrics.listAria': 'Lyric lines',
  'lyrics.noLines': 'No lyric lines yet',

  'row.jumpTo': 'Jump to {time}',
  'row.untimed': 'Untimed',
  'row.editLyricAria': 'Edit lyric line {index}',
  'row.edit': 'Edit',
  'row.editLineAria': 'Edit line {index}',
  'row.delete': 'Delete',
  'row.deleteLineAria': 'Delete line {index}',

  'section.aria': 'Section: {text}',
  'section.placeholder': 'Section',
  'section.editAria': 'Edit section note',
  'section.deleteAria': 'Delete section note',

  'preview.waiting': 'Waiting for lyrics',
  'preview.title': 'Lyrics preview',
  'preview.description': 'View lyrics and playback progress in fullscreen',
  'preview.close': 'Close preview',
  'preview.coverAlt': '{title} cover',
  'preview.previous': 'Previous line',
  'preview.next': 'Next line',

  'import.description': 'LRC, enhanced LRC, and plain text. [Section notes] and blank lines are preserved.',
  'import.contentAria': 'Lyrics content',
  'import.placeholder':
    '[00:10.42]Lights on the night sea cut through the dark\n[00:15.42]The wind steals the words from the window\n\n[Verse]\nPlain lyrics work too',
  'import.dropHint': 'Drop .lrc / .txt here',
  'import.summaryLyrics': { one: '{count} line', other: '{count} lines' },
  'import.summaryTimed': { one: '{count} timed line', other: '{count} timed lines' },
  'import.summaryPlain': 'Plain lyrics',
  'import.summarySections': { one: '{count} section', other: '{count} sections' },
  'import.summarySpacers': { one: '{count} blank line', other: '{count} blank lines' },
  'import.idle': 'Waiting for paste',
  'import.chooseFileAria': 'Choose lyrics file',
  'import.chooseFile': 'Choose file',

  'shortcuts.title': 'Keyboard shortcuts',
  'shortcuts.description': 'Editor keyboard shortcuts at a glance',
  'shortcuts.groupPlayback': 'Playback',
  'shortcuts.groupTiming': 'Timing',
  'shortcuts.groupEdit': 'Editing',
  'shortcuts.playPause': 'Play / Pause',
  'shortcuts.skip': 'Skip back / forward',
  'shortcuts.stamp': 'Stamp current line',
  'shortcuts.prevNext': 'Previous / next line',
  'shortcuts.nudge10': 'Nudge 10 ms',
  'shortcuts.nudge100': 'Nudge 100 ms',
  'shortcuts.clearAndPrev': 'Clear time and select previous line',
  'shortcuts.editCurrent': 'Edit current line',
  'shortcuts.overview': 'Shortcut list',
  'shortcuts.closeOverlay': 'Close overlay',

  'tour.label': 'Guide',
  'tour.step1Title': 'Pick a lyric line',
  'tour.step1Before': 'Click any line, or press ',
  'tour.step1After': ' to change the current line.',
  'tour.step2Title': 'Play and stamp',
  'tour.step2Before': 'While playing, press ',
  'tour.step2Between': ' to record the time and jump to the next line; ',
  'tour.step2After': ' toggles play / pause.',
  'tour.step3Title': 'Fine-tune milliseconds',
  'tour.step3Before': 'Press ',
  'tour.step3Between': ' to nudge 10 ms, or ',
  'tour.step3After': ' + bracket to nudge 100 ms.',
  'tour.step4Title': 'Take it with you',
  'tour.step4Before': 'Press ',
  'tour.step4After': ' for fullscreen preview, then copy or export standard LRC.',
  'tour.skip': 'Skip',
  'tour.prev': 'Back',
  'tour.next': 'Next',
  'tour.start': 'Get started',
  'tour.hint': 'Target area is off-screen; continue to the next step',

  'drop.title': 'Drop to import',

  'confirm.replaceTitle': 'Replace current project?',
  'confirm.replaceDescription': 'The current audio and lyrics will be replaced.',
  'confirm.replace': 'Replace',
  'confirm.clearTitle': 'Clear all timestamps?',
  'confirm.clearDescription': 'All recorded timestamps will be cleared.',
  'confirm.clear': 'Clear',
}

const dictionaries: Record<Language, Record<MessageKey, MessageValue>> = {
  zh,
  en,
}

const LANGUAGE_STORAGE_KEY = 'lyric-tap:lang'

const pluralRules: Record<Language, Intl.PluralRules> = {
  zh: new Intl.PluralRules('zh'),
  en: new Intl.PluralRules('en'),
}

function detectLanguage(): Language {
  try {
    const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (stored === 'zh' || stored === 'en') return stored
  } catch {
    // Ignore storage failures.
  }
  return 'zh'
}

function translate(
  lang: Language,
  key: MessageKey,
  params?: Record<string, string | number>,
): string {
  const entry = dictionaries[lang][key]
  let template: string
  if (typeof entry === 'string') {
    template = entry
  } else {
    template = pluralRules[lang].select(Number(params?.count ?? 0)) === 'one' ? entry.one : entry.other
  }
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    const value = params?.[name]
    return value == null ? `{${name}}` : String(value)
  })
}

interface I18nContextValue {
  lang: Language
  setLanguage: (next: Language) => void
  t: (key: MessageKey, params?: Record<string, string | number>) => string
}

const I18nContext = createContext<I18nContextValue | null>(null)

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Language>(() => detectLanguage())

  const setLanguage = useCallback((next: Language) => {
    setLang(next)
  }, [])

  const t = useCallback(
    (key: MessageKey, params?: Record<string, string | number>) => translate(lang, key, params),
    [lang],
  )

  useEffect(() => {
    document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en'
    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, lang)
    } catch {
      // Ignore storage failures.
    }
    const meta = document.querySelector('meta[name="description"]')
    if (meta) meta.setAttribute('content', translate(lang, 'app.metaDescription'))
  }, [lang])

  const value = useMemo<I18nContextValue>(() => ({ lang, setLanguage, t }), [lang, setLanguage, t])

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext)
  if (!context) throw new Error('useI18n must be used inside I18nProvider')
  return context
}
