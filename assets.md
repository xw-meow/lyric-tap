# 素材清单

当前版本没有外部位图依赖，界面所需素材均由 SVG / CSS / 音频内嵌封面组成。

| 文件 | 用途 | 来源 |
| --- | --- | --- |
| `public/brand/mark.svg` | 品牌标记、favicon | 原创 |
| `public/assets/covers/default-cover.svg` | 音频没有内嵌封面时的默认封面 | 原创 |
| `public/assets/covers/suisui-xingchen.jpg` | 示例曲目封面预览（从 mp3 内嵌封面提取） | 示例音频 |
| `public/assets/noise.svg` | 玻璃面板与背景的细颗粒纹理 | 原创 |
| `public/demo/岁岁与星辰.mp3` | 示例音频，内嵌封面、标题、艺人 | 示例素材 |
| `public/demo/岁岁与星辰.txt` | 示例歌词 | 示例素材 |

## 封面读取

导入音频时会在浏览器端解析：

- MP3：ID3v2 `APIC` 封面、`TIT2` 标题、`TPE1` 艺人
- FLAC：`PICTURE` 与 Vorbis Comment
- M4A / MP4：`covr`、`©nam`、`©ART`

封面会缩放到最长边 640px 后以内联 JPEG 保存；没有封面时回退到默认封面。

其余界面视觉（渐变、玻璃、形体、光斑）全部由 CSS 绘制，不需要额外图片素材。
