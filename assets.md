# 素材清单

当前版本运行时除品牌图标外没有外部位图依赖，其余视觉素材由 SVG / CSS / 音频内嵌封面组成。

| 文件 | 用途 | 来源 |
| --- | --- | --- |
| `public/brand/logo.png` | 品牌图标（UI 内使用，logo-e 裁切适配版） | Codex 生图模型生成 |
| `public/brand/favicon.png` | favicon（64 / 128 圆角透明） | 同上裁切 |
| `public/brand/apple-touch-icon.png` | iOS 主屏图标 | 同上裁切 |
| `public/assets/covers/default-cover.svg` | 音频没有内嵌封面时的默认封面 | 原创 |
| `public/assets/covers/suisui-xingchen.jpg` | 示例曲目封面预览（从 mp3 内嵌封面提取） | 示例音频 |
| `public/assets/noise.svg` | 玻璃面板与背景的细颗粒纹理 | 原创 |
| `public/demo/岁岁与星辰.mp3` | 示例音频，内嵌封面、标题、艺人 | 示例素材 |
| `public/demo/岁岁与星辰.txt` | 示例歌词 | 示例素材 |
| `screenshots/*.png` | README 使用的产品截图 | 本项目界面实拍 |

## 封面读取

导入音频时会在浏览器端解析：

- MP3：ID3v2 `APIC` 封面、`TIT2` 标题、`TPE1` 艺人
- FLAC：`PICTURE` 与 Vorbis Comment
- M4A / MP4：`covr`、`©nam`、`©ART`

封面会缩放到最长边 640px 后以内联 JPEG 保存；没有封面时回退到默认封面。

其余界面视觉（渐变、玻璃、形体、光斑）全部由 CSS 绘制，不需要额外图片素材。
