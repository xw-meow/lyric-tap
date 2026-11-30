# 词拍 LyricTap

![桌面工作台](screenshots/desktop.png)

把歌词拍到音乐上的本地工具。导入音频与歌词，手动打点或自动对齐，实时预览，复制 / 导出 LRC。

![全屏歌词预览](screenshots/preview.png)

段落注释与空行不会被算成歌词行，但会保留在编辑器中作为结构分隔：

![段落与空行](screenshots/structure.png)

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

- **手动打点**：播放音乐，选择歌词行，按 `Space` 记录当前时间，自动选下一句。
- **自动对齐**：TinyAlign 2 在浏览器本地分析人声频段活动、频谱起音与段落结构；按歌词块锚定段首，再分配每一句并吸附到最近的起音点。相同歌词块（如重复副歌）复用第一次的内部节奏。音频不会上传。
- **歌词导入**：支持标准 LRC、增强 LRC（行内时间戳会被忽略）、纯文本；支持 `.lrc` / `.txt` 拖入。`[Verse - ...]` 这类方括号行会作为段落注释；空行会保留为视觉分隔。二者都不计入歌词行数、不参与自动对齐。LRC 的 `[ti:]` / `[ar:]` 会同步到曲目信息。
- **精修**：`↑` / `↓` 选行，`[` / `]` 微调 10ms，`Shift` + 括号微调 100ms，`Delete` 清除当前时间。
- **预览**：右侧实时预览 + 全屏歌词舞台；播放时逐句过渡、唱片旋转。
- **导出**：复制或下载 UTF-8（带 BOM）LRC；只写入已打点的歌词行，段落注释和空行保留在工程中、不写入标准 LRC。
- **保存**：工程与音频 Blob 自动保存在 IndexedDB，刷新后恢复。
- **响应式**：桌面三栏、短屏紧凑侧栏、移动端底部打点 Dock。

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
| `⌘Z` / `Ctrl+Z` | 撤销 |
| `Esc` | 退出编辑 / 关闭浮层 |

## 自动对齐说明

![自动对齐结果](screenshots/auto-result.png)

`src/lib/audio.ts` 用 Web Audio 解码音频，计算全频段与 200Hz–3.5kHz 人声频段的频谱通量、活动包络、起音点、BPM 与波形峰值；`src/lib/autoAlign.ts` 只对真正的歌词行做结构分块，用人声短语起点作为段首锚点，再按字符权重和换气停顿分配每一句，并吸附到附近的起音点。重复歌词块会复用第一块的时间纹理。置信度综合锚点强度、人声活动、位置偏移与结构位置计算。整个过程端侧运行，无云端依赖。

它对清晰的演唱、人声靠前的混音效果最好。纯器乐、极端混响或说唱密集段落建议手动复查；自动结果会显示平均置信度，并可直接用打点 / 微调修正。

后续如果换成真正的端侧小模型（如 VAD + Whisper tiny / 强制对齐），只需替换 `autoAlign` 的入口，UI 和 LRC 数据层不需要改。

## 结构行约定

```text
[Intro - 前奏描述]   ← 段落注释，不计数、不参与对齐
                      ← 空行，保留为视觉分隔，不计数
[Verse 1]             ← 段落注释
真正的歌词行            ← 参与计数 / 打点 / 自动对齐
```

LRC 导出只包含有时间戳的歌词行；注释和空行不会变成假的时间戳。

## 素材

- 图像素材与完整 GPT-Image-2.5 提示词：`assets.md`
- 原创 SVG：`public/brand/mark.svg`、`public/assets/covers/night-flight.svg`、`public/assets/noise.svg`
- 图标：`lucide-react`（ISC）
- 示例曲目《夜航》由 `scripts/generate-demo-audio.py` 纯代码合成，无第三方版权素材。

## 结构

```text
src/
  components/        界面与自建组件层（Radix primitives + CSS）
  components/ui/     Button / Dialog / Slider / Toast / Segmented…
  hooks/             音频播放器
  lib/               LRC、音频分析、自动对齐、IndexedDB、封面生成
  data/demo.ts       示例工程
  styles/            tokens / base / ui / app
public/
  demo/              示例音频
  assets/            SVG 素材与位图约定路径
scripts/
  generate-demo-audio.py
```
