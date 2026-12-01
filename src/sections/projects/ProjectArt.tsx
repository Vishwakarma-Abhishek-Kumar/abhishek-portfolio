import { useId, type ReactNode } from 'react'
import type { ArtKey } from '../../data/projects'
import { useUniverse, type Theme } from '../../store/universe'

/**
 * Generative preview "screenshots" until real ones exist. Each one sketches the product's
 * core interaction in the project's accent colour. Set `image` in data/projects.ts to replace.
 */
interface Palette {
  bg: string
  card: string
  ink: string
  sea: string
}
// Night: screens glowing in the dark. Paper: the same sketches drawn in ink on a drafting sheet.
const PALETTES: Record<Theme, Palette> = {
  dark: { bg: '#0a0817', card: '#151130', ink: 'white', sea: '#0f1a2e' },
  light: { bg: '#f3f0e7', card: '#fffdf8', ink: '#16132b', sea: '#e3edf3' },
}

function qrCells(seed: string) {
  let h = 2166136261
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  const cells: [number, number][] = []
  for (let y = 0; y < 11; y++)
    for (let x = 0; x < 11; x++) {
      const finder = (x < 3 && y < 3) || (x > 7 && y < 3) || (x < 3 && y > 7)
      if (finder) continue
      h = Math.imul(h ^ (x * 31 + y), 2654435761) >>> 0
      if (h % 100 < 46) cells.push([x, y])
    }
  return cells
}

const scenes: Record<ArtKey, (a: string, P: Palette) => ReactNode> = {
  post: (a, P) => (
    <>
      {[0, 1, 2].map((i) => (
        <g key={i} transform={`translate(${62 + i * 20} ${118 + i * 24}) rotate(${-9 + i * 5} 95 62)`}>
          <rect width="190" height="124" rx="12" fill={P.card} stroke={P.ink} strokeOpacity="0.12" />
          <path d="M8 10 L95 74 L182 10" fill="none" stroke={a} strokeOpacity={i === 2 ? 0.95 : 0.3} strokeWidth="2.5" strokeLinejoin="round" />
          {i === 2 && <rect x="132" y="88" width="40" height="22" rx="4" fill={a} fillOpacity="0.25" stroke={a} strokeOpacity="0.6" />}
        </g>
      ))}
      <g transform="translate(330 64)">
        <rect width="252" height="272" rx="16" fill={P.card} stroke={P.ink} strokeOpacity="0.1" />
        <rect x="20" y="22" width="96" height="9" rx="4.5" fill={P.ink} fillOpacity="0.55" />
        <rect x="20" y="40" width="60" height="6" rx="3" fill={P.ink} fillOpacity="0.2" />
        <rect x="20" y="64" width="212" height="12" rx="6" fill={P.ink} fillOpacity="0.06" />
        <rect x="20" y="64" width="148" height="12" rx="6" fill={a} />
        {[0, 1, 2, 3].map((i) => (
          <g key={i} transform={`translate(20 ${100 + i * 38})`}>
            <circle cx="9" cy="9" r="9" fill={i < 2 ? a : P.ink} fillOpacity={i < 2 ? 0.85 : 0.12} />
            <rect x="28" y="2" width={110 - i * 12} height="6" rx="3" fill={P.ink} fillOpacity="0.4" />
            <rect x="28" y="13" width={70 + i * 8} height="5" rx="2.5" fill={P.ink} fillOpacity="0.15" />
          </g>
        ))}
        <g transform="translate(196 216)">
          <circle r="24" fill={a} fillOpacity="0.12" stroke={a} strokeWidth="2" />
          <path d="M-9 1 L-3 7 L10 -7" fill="none" stroke={a} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
    </>
  ),
  drinks: (a, P) => {
    const cells = qrCells('nb-drinks')
    const finder = (x: number, y: number) => (
      <g transform={`translate(${x} ${y})`}>
        <rect width="42" height="42" rx="6" fill="none" stroke={a} strokeWidth="6" />
        <rect x="13" y="13" width="16" height="16" rx="3" fill={a} />
      </g>
    )
    return (
      <>
        <g transform="translate(64 96)">
          <rect x="-16" y="-16" width="208" height="208" rx="20" fill={P.card} stroke={P.ink} strokeOpacity="0.1" />
          {cells.map(([x, y]) => (
            <rect key={`${x}-${y}`} x={x * 16} y={y * 16} width="13" height="13" rx="2.5" fill={P.ink} fillOpacity="0.75" />
          ))}
          {finder(0, 0)}
          {finder(134, 0)}
          {finder(0, 134)}
          <line x1="-16" x2="192" y1="88" y2="88" stroke={a} strokeWidth="2" strokeOpacity="0.9">
            <animate attributeName="y1" values="0;176;0" dur="3.2s" repeatCount="indefinite" />
            <animate attributeName="y2" values="0;176;0" dur="3.2s" repeatCount="indefinite" />
          </line>
        </g>
        <g transform="translate(306 70)">
          {['All', 'Classics', 'Mocktails'].map((p, i) => (
            <rect key={p} x={i * 84} y="0" width="74" height="24" rx="12" fill={i === 1 ? a : P.ink} fillOpacity={i === 1 ? 0.9 : 0.08} />
          ))}
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(0 ${44 + i * 88})`}>
              <rect width="262" height="74" rx="14" fill={P.card} stroke={P.ink} strokeOpacity="0.1" />
              <path d="M22 20 L54 20 L48 56 L28 56 Z" fill={a} fillOpacity={0.2 + i * 0.25} stroke={a} strokeOpacity="0.8" />
              <rect x="72" y="22" width={120 - i * 20} height="8" rx="4" fill={P.ink} fillOpacity="0.55" />
              <rect x="72" y="40" width="80" height="6" rx="3" fill={P.ink} fillOpacity="0.18" />
              <circle cx="236" cy="37" r="12" fill="none" stroke={P.ink} strokeOpacity="0.25" />
            </g>
          ))}
        </g>
      </>
    )
  },
  ocean: (a, P) => (
    <>
      <path
        d="M0 300 C80 270 120 310 190 280 S310 240 340 268 S430 330 520 300 S610 250 640 262 L640 400 L0 400 Z"
        fill={P.sea}
        stroke={a}
        strokeOpacity="0.25"
      />
      {[60, 120, 180, 240].map((y) => (
        <line key={y} x1="0" x2="640" y1={y} y2={y} stroke={a} strokeOpacity="0.06" />
      ))}
      <path d="M70 230 C160 150 240 210 320 140 S470 90 560 120" fill="none" stroke={a} strokeWidth="2.5" strokeDasharray="7 9" strokeOpacity="0.85">
        <animate attributeName="stroke-dashoffset" values="0;-32" dur="1.6s" repeatCount="indefinite" />
      </path>
      {[
        [70, 230, 10],
        [320, 140, -35],
        [560, 120, 10],
      ].map(([x, y, r], i) => (
        <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
          <path d="M-9 6 L0 -12 L9 6 Z" fill={i === 1 ? a : P.ink} fillOpacity={i === 1 ? 1 : 0.6} />
        </g>
      ))}
      <g transform="translate(320 140)">
        {[18, 34, 50].map((r, i) => (
          <circle key={r} r={r} fill="none" stroke={a} strokeOpacity={0.5 - i * 0.14}>
            <animate attributeName="r" values={`${r};${r + 16};${r}`} dur="2.8s" repeatCount="indefinite" />
          </circle>
        ))}
      </g>
      <g transform="translate(424 210)">
        <rect width="176" height="96" rx="14" fill={P.card} stroke={P.ink} strokeOpacity="0.12" />
        <rect x="16" y="16" width="60" height="7" rx="3.5" fill={P.ink} fillOpacity="0.5" />
        <polyline points="16,76 40,62 62,68 86,44 110,52 134,30 160,36" fill="none" stroke={a} strokeWidth="2.5" strokeLinejoin="round" />
      </g>
    </>
  ),
  ayurveda: (a, P) => (
    <>
      <g transform="translate(180 200)">
        {Array.from({ length: 12 }, (_, i) => (
          <ellipse key={i} rx="20" ry="64" cy="-60" fill={a} fillOpacity="0.07" stroke={a} strokeOpacity="0.45" transform={`rotate(${i * 30})`} />
        ))}
        {[34, 58, 120].map((r, i) => (
          <circle key={r} r={r} fill="none" stroke={a} strokeOpacity={0.6 - i * 0.18} strokeDasharray={i === 2 ? '3 6' : undefined} />
        ))}
        <circle r="14" fill={a} />
      </g>
      <g transform="translate(350 104)">
        <rect width="230" height="16" rx="8" fill={P.ink} fillOpacity="0.75" />
        <rect y="28" width="170" height="16" rx="8" fill={P.ink} fillOpacity="0.75" />
        <rect y="66" width="220" height="7" rx="3.5" fill={P.ink} fillOpacity="0.22" />
        <rect y="82" width="196" height="7" rx="3.5" fill={P.ink} fillOpacity="0.22" />
        <rect y="98" width="150" height="7" rx="3.5" fill={P.ink} fillOpacity="0.22" />
        <rect y="134" width="128" height="38" rx="19" fill={a} />
        <rect x="140" y="134" width="90" height="38" rx="19" fill="none" stroke={P.ink} strokeOpacity="0.25" />
        <path d="M200 -36 C230 -60 268 -40 262 -6 C230 -4 206 -14 200 -36 Z" fill={a} fillOpacity="0.5" />
      </g>
    </>
  ),
  daybook: (a, P) => (
    <>
      <g transform="translate(60 56)">
        {Array.from({ length: 7 }, (_, i) => (
          <g key={i} transform={`translate(${i * 76} 0)`}>
            <rect width="64" height="56" rx="14" fill={i === 3 ? a : P.card} fillOpacity={i === 3 ? 0.9 : 1} stroke={P.ink} strokeOpacity="0.1" />
            <rect x="20" y="16" width="24" height="6" rx="3" fill={P.ink} fillOpacity={i === 3 ? 0.9 : 0.3} />
            <rect x="16" y="30" width="32" height="10" rx="5" fill={P.ink} fillOpacity={i === 3 ? 0.95 : 0.5} />
          </g>
        ))}
      </g>
      {[0, 1, 2].map((c) => (
        <g key={c} transform={`translate(${60 + c * 178} 136)`}>
          <rect width="164" height="208" rx="16" fill={P.card} stroke={P.ink} strokeOpacity="0.1" />
          <circle cx="26" cy="28" r="10" fill={a} fillOpacity={0.3 + c * 0.25} />
          <rect x="44" y="23" width="80" height="9" rx="4.5" fill={P.ink} fillOpacity="0.6" />
          {[0, 1, 2, 3].map((t) => {
            const done = t < 3 - c
            return (
              <g key={t} transform={`translate(16 ${60 + t * 34})`}>
                <rect width="16" height="16" rx="4" fill={done ? a : 'none'} stroke={done ? a : P.ink} strokeOpacity={done ? 1 : 0.3} />
                {done && <path d="M4 8 L7 11 L12 5" fill="none" stroke={P.bg} strokeWidth="2" strokeLinecap="round" />}
                <rect x="26" y="5" width={92 - t * 10} height="6" rx="3" fill={P.ink} fillOpacity={done ? 0.25 : 0.5} />
              </g>
            )
          })}
        </g>
      ))}
    </>
  ),
  signal: (a, P) => (
    <>
      {[0, 1, 2, 3, 4].map((i) => {
        const amp = 18 + i * 14
        const d = Array.from({ length: 33 }, (_, k) => {
          const x = k * 20
          const y = 200 + Math.sin(k * 0.55 + i) * amp * Math.sin((k / 32) * Math.PI)
          return `${k === 0 ? 'M' : 'L'}${x} ${y.toFixed(1)}`
        }).join(' ')
        return <path key={i} d={d} fill="none" stroke={a} strokeOpacity={0.75 - i * 0.13} strokeWidth={2.4 - i * 0.35} />
      })}
      <g transform="translate(320 200)">
        <circle r="46" fill={P.bg} stroke={a} strokeOpacity="0.6" />
        <circle r="46" fill="none" stroke={a} strokeOpacity="0.3">
          <animate attributeName="r" values="46;90" dur="2.4s" repeatCount="indefinite" />
          <animate attributeName="stroke-opacity" values="0.4;0" dur="2.4s" repeatCount="indefinite" />
        </circle>
        {/* tuner readout (Dhun switches scenes on an FM dial) */}
        <text textAnchor="middle" dy="4" fill={a} fontFamily="Geist Mono, monospace" fontSize="21" letterSpacing="1">
          98.3
        </text>
        <text textAnchor="middle" dy="22" fill={a} fillOpacity="0.7" fontFamily="Geist Mono, monospace" fontSize="10" letterSpacing="3">
          FM
        </text>
      </g>
    </>
  ),
}

export function ProjectArt({ art, accent, title }: { art: ArtKey; accent: string; title: string }) {
  const uid = useId().replace(/:/g, '')
  const P = PALETTES[useUniverse((s) => s.theme)]
  return (
    <svg
      viewBox="0 0 640 400"
      preserveAspectRatio="xMidYMid slice"
      className="h-full w-full"
      role="img"
      aria-label={`Illustrated preview of ${title}`}
    >
      <defs>
        <radialGradient id={`gl-${uid}`} cx="78%" cy="12%" r="85%">
          <stop offset="0" stopColor={accent} stopOpacity="0.32" />
          <stop offset="1" stopColor={accent} stopOpacity="0" />
        </radialGradient>
        <pattern id={`gr-${uid}`} width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" fill="none" stroke={P.ink} strokeOpacity="0.05" />
        </pattern>
      </defs>
      <rect width="640" height="400" fill={P.bg} />
      <rect width="640" height="400" fill={`url(#gr-${uid})`} />
      <rect width="640" height="400" fill={`url(#gl-${uid})`} />
      {scenes[art](accent, P)}
    </svg>
  )
}
