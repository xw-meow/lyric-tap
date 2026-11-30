import type { Project } from '../types'
import { hashString } from './utils'

const palettes = [
  { a: '#15191d', b: '#2d2523', glow: '#d98a62', ink: '#f2efe7' },
  { a: '#11151a', b: '#263136', glow: '#91a99f', ink: '#f2efe7' },
  { a: '#181418', b: '#332224', glow: '#d5785b', ink: '#f2efe7' },
  { a: '#151611', b: '#313027', glow: '#c8ac73', ink: '#f2efe7' },
  { a: '#101318', b: '#202a39', glow: '#7f97b9', ink: '#f2efe7' },
]

function escapeXml(value: string) {
  return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function makeGeneratedCover(title: string, seed = title): string {
  const hash = hashString(`${seed}:${title}`)
  const palette = palettes[hash % palettes.length]
  const initial = Array.from(title.trim())[0] ?? '词'
  const rotate = (hash % 70) - 35
  const circleX = 300 + (hash % 190)
  const circleY = 220 + (hash % 150)
  const accentOpacity = 0.2 + ((hash >> 4) % 12) / 100
  const safeInitial = escapeXml(initial)
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 800">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="800" y2="800" gradientUnits="userSpaceOnUse">
        <stop stop-color="${palette.a}"/><stop offset=".55" stop-color="${palette.b}"/><stop offset="1" stop-color="${palette.a}"/>
      </linearGradient>
      <radialGradient id="r" cx="0" cy="0" r="1" gradientTransform="translate(${circleX} ${circleY}) rotate(90) scale(340)" gradientUnits="userSpaceOnUse">
        <stop stop-color="${palette.glow}" stop-opacity="${accentOpacity + 0.12}"/><stop offset="1" stop-color="${palette.glow}" stop-opacity="0"/>
      </radialGradient>
      <filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".86" numOctaves="3" seed="${hash % 97}" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope=".09"/></feComponentTransfer></filter>
    </defs>
    <rect width="800" height="800" fill="url(#g)"/>
    <rect width="800" height="800" fill="url(#r)"/>
    <circle cx="${circleX}" cy="${circleY}" r="${140 + (hash % 40)}" fill="${palette.glow}" opacity=".2"/>
    <g transform="rotate(${rotate} 400 400)">
      <circle cx="${circleX}" cy="${circleY}" r="198" fill="none" stroke="${palette.ink}" stroke-opacity=".13"/>
      <circle cx="${circleX}" cy="${circleY}" r="276" fill="none" stroke="${palette.ink}" stroke-opacity=".065"/>
    </g>
    <path d="M-60 630L860 390V860H-60V630Z" fill="#050506" opacity=".2"/>
    <path d="M-60 612L860 372" stroke="${palette.glow}" stroke-opacity=".34" stroke-width="1.5"/>
    <path d="M-60 648L860 408" stroke="${palette.ink}" stroke-opacity=".07" stroke-width="1"/>
    <circle cx="672" cy="150" r="7" fill="${palette.glow}" opacity=".8"/>
    <text x="72" y="96" fill="${palette.ink}" fill-opacity=".38" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" letter-spacing="3.2">LYRICTAP</text>
    <text x="728" y="96" fill="${palette.ink}" fill-opacity=".24" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10" text-anchor="end" letter-spacing="2.2">LOCAL</text>
    <text x="66" y="684" fill="${palette.ink}" fill-opacity=".92" font-family="PingFang SC, Noto Sans SC, sans-serif" font-size="270" font-weight="600" letter-spacing=".01em">${safeInitial}</text>
    <rect width="800" height="800" filter="url(#n)" opacity=".55"/>
    <rect x="1" y="1" width="798" height="798" fill="none" stroke="${palette.ink}" stroke-opacity=".09"/>
  </svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

export function getProjectCover(project: Project): string {
  return project.cover ?? makeGeneratedCover(project.title, project.id)
}
