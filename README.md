# 词拍 LyricTap

![桌面工作台](screenshots/desktop.png)

把歌词拍到音乐上的本地工具。导入音频与歌词，逐句打点，实时预览，复制或导出 LRC。

![全屏歌词预览](screenshots/preview.png)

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

## 功能

- **打点**：播放音乐，选中一句，按 `Space` 记录当前时间并自动跳到下一句。
- **精修**：`↑` / `↓` 选句，`[` / `]` 微调 10ms，`Shift` + 括号微调 100ms；左侧面板可 ±10 / ±100ms 微调，并支持打点补偿。
- **清除时间**：`Delete` / `Backspace` 清除当前句时间并自动选中上一句，可连续按；`⌘Z` / `Ctrl+Z` 撤销。
- **清空打点**：歌词工具栏的清空按钮会移除全部时间，执行前二次确认，且仍可撤销。
- **歌词导入**：支持标准 LRC、增强 LRC（行内时间戳会被忽略）、纯文本；支持 `.lrc` / `.txt` 拖入。`[Verse - ...]` 这类方括号行会作为段落注释；空行会保留为视觉分隔，二者都不计入歌词行数。LRC 的 `[ti:]` / `[ar:]` 会同步到曲目信息。
- **预览**：左侧卡片实时显示当前句；全屏舞台播放时逐字入场，唱片随播放旋转。`P` 直接打开。
- **导出**：复制或下载 UTF-8（带 BOM）LRC；只写入已打点的歌词行。
- **保存**：工程与音频自动保存在 IndexedDB，刷新后恢复；曲目名可在标题栏内联修改。
- **布局**：外壳固定，只有歌词区域滚动；播放 / 打点 Dock 始终停留在底部。
- **响应式**：桌面双区工作台、平板两栏、移动端底部打点 Dock。

<img src="screenshots/mobile.png" width="272" alt="移动端工作台" /> <img src="screenshots/mobile-preview.png" width="272" alt="移动端歌词预览" />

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

## 结构行约定

```text
[Intro - 前奏描述]   ← 段落注释，不计数
                      ← 空行，保留为视觉分隔，不计数
[Verse 1]             ← 段落注释
真正的歌词行            ← 参与计数 / 打点
```

LRC 导出只包含有时间戳的歌词行；注释和空行不会变成假的时间戳。

## 设计

- 墨色底、米白字、余烬橙信号色；宋体承担标题与歌词展示，等宽字体承担时间码。
- 微交互：打点涟漪与数字滚动、选中滑轨、封面唱片出鞘、全屏预览逐字入场、完成后的小庆祝。
- 所有动效遵循 `prefers-reduced-motion`；关键操作保留键盘与触控两种入口。

## 本地与隐私

音频解码、波形与 BPM 分析全部在浏览器本地完成，不上传任何数据。

## 结构

```text
src/
  components/        界面与自建组件层（Radix primitives + CSS）
  components/ui/     Button / Dialog / Slider / Toast / Popover…
  hooks/             音频播放器
  lib/               LRC、音频分析、IndexedDB、封面生成
  data/demo.ts       示例工程
  styles/            tokens / base / ui / app
public/
  demo/              示例音频与 LRC
  assets/            SVG 素材与纹理
scripts/
  generate-demo-audio.py
```

## 素材

- 图像素材与 GPT-Image-2.5 提示词：`assets.md`
- 原创 SVG：`public/brand/mark.svg`、`public/assets/covers/night-flight.svg`、`public/assets/noise.svg`
- 图标：`lucide-react`（ISC）
- 示例曲目《夜航》由 `scripts/generate-demo-audio.py` 纯代码合成，无第三方版权素材。
