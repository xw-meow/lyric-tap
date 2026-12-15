<div align="center">

<img src="public/brand/favicon-128.png" width="76" height="76" alt="词拍 LyricTap" />

# 词拍 LyricTap

**把歌词，拍到音乐上。**

导入音频与歌词，逐句打点、精修、预览，导出标准 LRC。全程在浏览器本地完成。

<sub>A local-first lyric timing studio for LRC. No upload, no account.</sub>

**官网 / 在线体验**：[we.miework.cn/lyric-tap/index.html](https://we.miework.cn/lyric-tap/index.html)

<br />

[![License: MIT](https://img.shields.io/badge/license-MIT-4f63ff?style=flat-square)](LICENSE) [![React 19](https://img.shields.io/badge/React-19-4f63ff?style=flat-square&logo=react&logoColor=white)](https://react.dev) [![Vite 7](https://img.shields.io/badge/Vite-7-7a4fe0?style=flat-square&logo=vite&logoColor=white)](https://vite.dev) [![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178c6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org) [![Local-first](https://img.shields.io/badge/local--first-no%20upload-ff6a3d?style=flat-square)](#本地优先) [![Deploy](https://github.com/xw-meow/lyric-tap/actions/workflows/deploy-cos.yml/badge.svg)](https://github.com/xw-meow/lyric-tap/actions/workflows/deploy-cos.yml)

</div>

![词拍工作台](screenshots/workspace.png)

*工作台：左侧是曲目、封面与逐句微调，中间是歌词列表，底部固定播放与打点。*

## 简介

词拍（LyricTap）把「听歌对时间」压缩成一个循环：选中一句，播放，按下 `Space`；当前时间写入这一行，选中自动跳到下一句，音乐不中断。打偏了就用 `[` / `]` 精修毫秒，或者按 `Delete` 清掉重来。

它不需要账号，也不上传音频。解码、波形与 BPM 分析、封面和标签读取、工程保存，全部在浏览器内完成。

## 功能

- **逐句打点**：`Space` 记录当前行并跳到下一句，连续按键即可完成整首。
- **毫秒精修**：`[` / `]` 每次 10ms，`Shift` 加速到 100ms；左侧面板提供 ±10 / ±100 按钮。
- **打点补偿**：全局 ±300ms 偏移，补偿蓝牙耳机或设备延迟。
- **歌词导入**：标准 LRC、增强 LRC、纯文本；支持粘贴、选择文件或拖入 `.lrc` / `.txt`。
- **音频元数据**：读取 MP3 / FLAC / M4A 的内嵌封面、标题与艺人；缺失时回退默认封面。
- **全屏预览**：逐字入场、唱片旋转、响应式舞台，适合投屏或现场对拍。
- **复制与导出**：一键复制或下载 LRC；导出文件为 UTF-8（带 BOM），只写入已经打点的行。
- **自动保存**：工程与音频存入 IndexedDB，刷新或重新打开后继续编辑。
- **中英切换**：界面文案、提示与使用引导支持中文 / English 即时切换，语言偏好保存在浏览器本地。
- **响应式**：桌面、平板与手机共用一套界面，移动端也能直接打点。

## 快速开始

需要 Node.js 20.19+ 或 22.12+，以及 npm。

```bash
git clone https://github.com/xw-meow/lyric-tap.git
cd lyric-tap
npm install
npm run dev
```

打开 <http://localhost:4173>。生产构建与本地预览：

```bash
npm run build
npm run preview
```

项目没有后端、数据库或环境变量，构建产物是纯静态文件。若部署在子路径，需要在 `vite.config.ts` 中设置 `base`。

## 使用

### 导入

首页点击「导入歌曲」选择本地音频，或点击「查看示例」载入《岁岁与星辰》。支持 MP3、M4A、AAC、WAV、FLAC、OGG、OPUS，实际解码能力取决于浏览器。歌曲封面、标题与艺人会尽量从音频标签中读取；存在未完成工程时，首页会额外显示「继续上次工程」。

歌词可以通过工具栏的导入按钮粘贴、选择文件，或直接把 `.lrc` / `.txt` 拖进窗口。

![首页](screenshots/home.png)

### 打点

播放后选中一句，按 `Space` 记录当前时间并自动跳到下一句；播放不会中断。`K` 播放 / 暂停，`J` / `L` 快退 / 快进 2 秒，`↑` / `↓` 切换当前句。

每一行的时间都可以在左侧面板里继续微调。清空单行时间按 `Delete` / `Backspace`，它会清除当前行并选中上一句；清空全部时间需要二次确认，执行后仍可撤销。

### 预览与导出

按 `P` 打开全屏预览：当前句逐字入场，封面唱片随播放旋转，`Esc` 退出。预览与工作台共用同一份时间数据，改完即可检查。

复制与导出是同级操作：复制写入剪贴板，导出下载 `.lrc`。导出文件使用 UTF-8 编码并带 BOM，只包含有时间戳的歌词行。

![全屏预览](screenshots/preview.png)

### 首次引导

第一次进入工作台时会出现 4 步聚焦引导：选句、打点、微调、复制 / 导出。可以随时跳过；之后通过右上角 **? → 使用引导** 重新打开。

![使用引导](screenshots/tour.png)

### 语言

首页右上角与工作台顶栏都可以在「中 / EN」之间切换，界面文案、提示、快捷键说明与使用引导会立即更新；语言偏好保存在浏览器本地，刷新后保持。窄屏下可从工作台右上角的 **?** 菜单切换语言。

## 快捷键

| 快捷键 | 动作 |
| --- | --- |
| `Space` | 给当前句打点 |
| `K` | 播放 / 暂停 |
| `J` / `L` | 快退 / 快进 2 秒 |
| `↑` / `↓` | 上一句 / 下一句 |
| `Enter` | 编辑当前句 |
| `[` / `]` | 微调 10ms |
| `Shift` + `[` / `]` | 微调 100ms |
| `Delete` / `Backspace` | 清除当前时间并选中上一句 |
| `P` | 全屏预览 |
| `?` | 快捷键一览 |
| `⌘Z` / `Ctrl+Z` | 撤销 |
| `Esc` | 退出编辑 / 关闭浮层 |

焦点在输入框、菜单或对话框内时，快捷键不会拦截按键。

## 歌词格式

```text
[Intro - 前奏描述]

[Verse 1]
指针在木质时钟里轻挪脚步
```

不以时间戳开头的方括号行是段落注释，空行是视觉分隔；只有普通文本行会被计数和打点。

- `[mm:ss.cc]` 是时间戳；其他整行方括号会识别为段落注释。
- 增强 LRC 的 `<mm:ss.cc>` 逐字时间戳在导入时会被忽略，导出仍为逐行 LRC。
- `[ti:]`、`[ar:]`、`[al:]` 会同步到曲目信息。
- 同一句带多个时间戳时，会展开成多行。
- 导出只包含有时间戳的歌词行；注释与空行不会生成假的时间戳。

## 本地优先

音频解码、波形与 BPM 分析、封面与标签解析、LRC 生成都在浏览器内完成。没有上传接口，没有账号体系，也没有统计脚本。

工程与音频保存在当前浏览器的 IndexedDB 中。清理站点数据、切换浏览器或使用无痕模式，都可能丢失工程；需要长期保存时请导出 LRC。

## 浏览器支持

支持现代浏览器：Chrome、Edge、Safari、Firefox。应用依赖 Web Audio API 与 IndexedDB；不支持 Internet Explorer。

## 移动端

工作台、歌词导入与预览共用同一套布局。窄屏下会收起次要操作，播放、波形与打点固定在底部，单手也能完成逐句打点。

<p align="center">
  <img src="screenshots/mobile.png" width="280" alt="移动端工作台" />
  <img src="screenshots/mobile-preview.png" width="280" alt="移动端预览" />
</p>

## 设计

亮色毛玻璃与柔和极光渐变，叠加浮动光斑和细颗粒纹理；歌词使用宋体，时间码使用等宽字体。打点涟漪、数字滚动、逐字预览入场等微交互都遵循 `prefers-reduced-motion`。

## 技术栈

| 类别 | 技术 |
| --- | --- |
| 界面 | React 19 · TypeScript |
| 构建 | Vite 7 |
| 动效 | Motion |
| 组件原语 | Radix UI |
| 图标 | Lucide |
| 音频 | Web Audio API |
| 存储 | IndexedDB |
| 字体 | Instrument Sans · JetBrains Mono · 宋体 |

## 项目结构

```text
src/
  components/       首页、工作台、预览、引导与各面板
  components/ui/    Button / Dialog / Slider / Toast / Popover…
  hooks/            音频播放器
  lib/              LRC、音频分析、标签与封面解析、IndexedDB、中英文案
  data/             示例与链接常量
  styles/           设计变量、基础样式、组件样式
public/
  brand/            Logo 与 favicon
  demo/             示例音频与歌词
  assets/           默认封面、示例封面、噪点纹理
screenshots/        README 产品图
.github/workflows/  COS 自动部署工作流
```

## 开发

```bash
npm run dev        # 开发服务器，端口 4173
npm run lint       # TypeScript 类型检查
npm run build      # 类型检查 + 生产构建
npm run preview    # 预览构建产物
```

提交前请确保 `npm run lint` 与 `npm run build` 通过。当前项目以类型检查和手动回归为主，尚未配置自动化测试。

## 部署

`main` 分支每次 push 都会通过 GitHub Actions 构建并同步到腾讯云 COS，工作流见 [`.github/workflows/deploy-cos.yml`](.github/workflows/deploy-cos.yml)。

在仓库的 **Settings → Secrets and variables → Actions** 中准备：

| 类型 | 名称 | 说明 |
| --- | --- | --- |
| Secret | `COS_SECRET_ID` | 腾讯云 API 密钥 SecretId |
| Secret | `COS_SECRET_KEY` | 腾讯云 API 密钥 SecretKey |
| Variable | `COS_BUCKET` | 存储桶完整名称，例如 `lyric-tap-1250000000` |
| Variable | `COS_PREFIX` | 部署目录，例如 `lyric-tap`；留空表示桶根目录 |
| Variable | `COS_REGION` | 地域，例如 `ap-shanghai` |
| Variable | `COS_PRUNE` | 可选。设为 `true` 时清理旧文件 |
| Variable | `COS_FORCE_MEDIA` | 可选。设为 `true` 时强制重新上传 `public/demo` 中的示例媒体 |

Secret 可以在组织级配置，仓库会继承。用于部署的密钥至少需要目标桶的上传权限（例如 `cos:PutObject`）；开启 `COS_PRUNE` 后还需要列目录与删除权限（例如 `cos:GetBucket`、`cos:DeleteObject`）。

`public/demo` 中的示例音视频体积较大，工作流会根据最后一次成功部署的提交，只在上传内容发生变化时上传示例媒体（也可以用 `COS_FORCE_MEDIA=true` 或手动运行工作流时勾选 `force_demo` 强制上传）。其余小体积静态资源与 `index.html` 每次都会正常更新。

COS 侧需要开启静态网站，并把索引文档设为 `index.html`；对象需允许公开读取。不要用 COS 默认对象域名打开 HTML，浏览器会把它当成下载；请使用静态网站域名（`<bucket>.cos-website.<region>.myqcloud.com`）或绑定自定义域名 / CDN。当前官方站点：<https://we.miework.cn/lyric-tap/index.html>。

默认只上传、不删除旧文件；开启 `COS_PRUNE` 后，工作流会清理 `COS_PREFIX` 下不在本次构建中的对象，此时请不要与其他站点共用同一目录。

`COS_PREFIX` 非空时，工作流会把 Vite 的 `base` 设为 `/<COS_PREFIX>/`，并同步调整页面里的静态资源路径。请使用 ASCII 路径，例如 `lyric-tap`。手动构建子路径：

```bash
VITE_BASE=/lyric-tap/ npm run build
```

工作流会先上传静态资源，再切换 `index.html`，最后按需清理旧文件。

## 参与贡献

欢迎提交 Issue 与 Pull Request。

- 报告问题时请附上浏览器、操作系统、复现步骤；界面问题请附截图。
- 提交 PR 前先开 Issue 讨论较大的改动，避免重复实现。
- 保持现有视觉语言与简短文案；涉及界面的改动请附前后对比截图。
- 不要提交受版权保护的音频或歌词。示例素材仅用于功能演示。

## 已知限制

- 只处理逐行 LRC，不导出逐字（增强 LRC）时间戳。
- 内嵌封面与标签支持常见 MP3 / FLAC / M4A；异常文件会回退到默认封面。
- 工程只保存在当前浏览器，暂不提供云同步或跨设备迁移。
- 移动端可以打点，但大量精修仍建议使用桌面端。

## 致谢

- 示例曲目《岁岁与星辰》—— Ant Antilmid
- [React](https://react.dev)、[Vite](https://vite.dev)、[Motion](https://motion.dev)、[Radix UI](https://www.radix-ui.com)、[Lucide](https://lucide.dev)
- Instrument Sans 与 JetBrains Mono，SIL Open Font License

## 许可

本项目以 [MIT License](LICENSE) 发布，可自由使用、修改与分发，请保留版权声明。示例音频与歌词版权归原作者所有。
