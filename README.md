# 词拍 LyricTap

把歌词拍到音乐上的本地工具。导入一首歌，逐句记录时间，预览，导出标准 LRC。

![首页](screenshots/home.png)

## 开始

```bash
npm install
npm run dev
```

打开 `http://localhost:4173`。生产构建：

```bash
npm run build
npm run preview
```

## 首页

进入后有两个入口：

- **导入歌曲**：选择本地音频，自动读取内嵌封面、标题、艺人与内嵌歌词（如果存在）。
- **查看示例**：载入示例曲目《岁岁与星辰》与歌词。

如果有上次编辑的工程，首页会额外显示「继续上次工程」。

![工作台](screenshots/desktop.png)

## 第一次使用

进入工作台后会自动开始一次 4 步的聚焦式引导：

1. 选一句歌词
2. 播放并打点
3. 微调毫秒
4. 复制 / 导出

引导只会在第一次进入时自动出现；之后可以通过右上角 **? → 使用引导** 随时重看。

![使用引导](screenshots/tour.png)

## 功能

- **打点**：播放音乐，选中一句，按 `Space` 记录当前时间并自动跳到下一句。
- **精修**：`↑` / `↓` 选句，`[` / `]` 微调 10ms，`Shift` + 括号微调 100ms；左侧面板可 ±10 / ±100ms 微调，并支持打点补偿。
- **清除时间**：`Delete` / `Backspace` 清除当前句时间并自动选中上一句，可连续按；工具栏的清空按钮可以一次性移除全部时间，执行前二次确认，且仍可撤销。
- **歌词导入**：支持标准 LRC、增强 LRC（行内时间戳会被忽略）、纯文本；支持 `.lrc` / `.txt` 拖入。`[Verse - ...]` 这类方括号行会作为段落注释；空行会保留为视觉分隔，二者都不计入歌词行数。LRC 的 `[ti:]` / `[ar:]` 会同步到曲目信息。
- **封面与元数据**：优先解析音频文件内嵌的封面、标题与艺人（MP3 / FLAC / M4A），没有封面时使用默认封面；封面上的文字只显示歌曲名，并带遮罩保证可读性。
- **预览**：全屏歌词舞台，逐字入场，唱片随播放旋转；亮色玻璃与柔和渐变。
- **复制 / 导出**：同为次级按钮，复制或下载 UTF-8（带 BOM）LRC；只写入已打点的歌词行。
- **保存**：工程与音频自动保存在 IndexedDB，刷新后恢复；曲目名可在标题栏内联修改。
- **布局**：外壳固定，只有歌词区域滚动；播放 / 打点 Dock 始终停留在底部。
- **开源**：首页与工作台都提供 GitHub 入口。

![全屏预览](screenshots/preview.png)

<img src="screenshots/mobile.png" width="272" alt="移动端工作台" /> <img src="screenshots/mobile-preview.png" width="272" alt="移动端预览" />

## 快捷键

| 键 | 动作 |
| --- | --- |
| `Space` | 给当前行打点 |
| `K` | 播放 / 暂停 |
| `↑` / `↓` | 上一句 / 下一句 |
| `Enter` | 编辑当前歌词 |
| `[` / `]` | 微调 10ms |
| `Shift` + `[` / `]` | 微调 100ms |
| `J` / `L` | 快退 / 快进 2 秒 |
| `Delete` / `Backspace` | 清除当前时间，选中上一句 |
| `P` | 全屏预览 |
| `?` | 快捷键一览 |
| `⌘Z` / `Ctrl+Z` | 撤销 |
| `Esc` | 退出编辑 / 关闭浮层 |

## 示例曲目

- 《岁岁与星辰》 — Ant Antilmid
- 音频：`public/demo/岁岁与星辰.mp3`（内嵌封面与标题）
- 歌词：`public/demo/岁岁与星辰.txt`
- 示例歌词默认未打点，方便跟着引导练习。

## 结构行约定

```text
[Intro - 前奏描述]   ← 段落注释，不计数
                      ← 空行，保留为视觉分隔，不计数
[Verse 1]             ← 段落注释
真正的歌词行            ← 参与计数 / 打点
```

LRC 导出只包含有时间戳的歌词行；注释和空行不会变成假的时间戳。

## 设计

- 亮色毛玻璃 + 柔和渐变背景，浮动光斑与细颗粒纹理；所有面板使用统一的玻璃层、描边与柔和投影。
- 宋体承担歌词展示，等宽字体承担时间码，界面文字使用 Instrument Sans / 系统中文无衬线。
- 微交互：首页入场与浮动卡片、文件夹悬浮、打点涟漪与数字滚动、选中滑轨、逐字预览入场、完成庆祝。
- 动效遵循 `prefers-reduced-motion`。
- 品牌图标由 Codex 内置图像生成模型生成（最终选用 logo-e：手写歌词线 + 橙色拍点；为了 24px 下的辨识度做了裁切与描边适配），网页内使用 PNG，不使用手绘 SVG。

## 本地与隐私

音频解码、波形 / BPM 分析、封面与标签解析全部在浏览器本地完成，不上传任何数据。

## 结构

```text
src/
  components/        Home / GuideTour / AuroraBackground / 工作台组件
  components/ui/     Button / Dialog / Slider / Toast / Popover…
  hooks/             音频播放器
  lib/               LRC、音频分析、音频标签与封面解析、IndexedDB
  data/demo.ts       示例与链接常量
  styles/            tokens / base / ui / app
public/
  demo/              示例音频与歌词
  assets/            默认封面、示例封面、噪点纹理
```

## 素材

素材清单：`assets.md`

- 品牌图标：`public/brand/logo.png`（Codex 生图模型生成，含 favicon 版本）
- 示例封面：`public/assets/covers/suisui-xingchen.jpg`（从示例音频内嵌封面提取）
- 默认封面：`public/assets/covers/default-cover.svg`
- 噪点纹理：`public/assets/noise.svg`
- 图标：`lucide-react`（ISC）

## 链接

- GitHub：https://github.com/xw-meow/lyric-tap
