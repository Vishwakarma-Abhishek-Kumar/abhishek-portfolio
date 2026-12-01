import { useId, type CSSProperties, type ReactNode } from 'react'
import type { FormProps } from './forms'

/**
 * Comic style for the 2D core: the same six forms as the WebGL comic set, drawn as flat SVG
 * with ink outlines and Ben-Day dots. Print colours are fixed; the ink, dots and speed lines come
 * from `--k-*` variables (see `.orb2d` in index.css) so they work on the night page and on newsprint.
 * Coordinate system: viewBox -100..100, like the other 2D forms.
 */

type Tone = readonly [base: string, shade: string, hi: string]
const T = {
  violet: ['#8b5cf6', '#4c1d95', '#efe6ff'],
  yellow: ['#ffd23f', '#d97706', '#fff7cc'],
  red: ['#ff4b3e', '#9f1209', '#ffd0ca'],
  blue: ['#3b82f6', '#1e3a8a', '#dbeafe'],
  cyan: ['#5cc8ff', '#0c5a94', '#e6f7ff'],
  green: ['#22c55e', '#14532d', '#d1fae5'],
  orange: ['#fb8c1f', '#9a3a07', '#ffe1bf'],
  purple: ['#a855f7', '#581c87', '#f3e8ff'],
} satisfies Record<string, Tone>

const INK = 'var(--k-line)'
/** Ink outlines stay a fixed width on screen at any orb size. */
const ink = (width = 2.6, extra: CSSProperties = {}): CSSProperties => ({
  stroke: INK,
  strokeWidth: width,
  vectorEffect: 'non-scaling-stroke',
  strokeLinejoin: 'round',
  ...extra,
})

const pt = (r: number, deg: number): [number, number] => [
  Math.cos((deg * Math.PI) / 180) * r,
  Math.sin((deg * Math.PI) / 180) * r,
]
const poly = (pts: [number, number][]) => pts.map((p) => p.map((n) => n.toFixed(2)).join(',')).join(' ')

function Svg({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="-100 -100 200 200" className="h-full w-full overflow-visible" aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

function Spin({ motion, dur, to = 360, cx = 0, cy = 0 }: { motion: boolean; dur: number; to?: number; cx?: number; cy?: number }) {
  if (!motion) return null
  return (
    <animateTransform
      attributeName="transform"
      type="rotate"
      from={`0 ${cx} ${cy}`}
      to={`${to} ${cx} ${cy}`}
      dur={`${dur}s`}
      repeatCount="indefinite"
    />
  )
}

/** Ben-Day dot pattern (45° grid). */
function Dots({ id, cell = 6, r = 1.35, color = 'var(--k-dot)' }: { id: string; cell?: number; r?: number; color?: string }) {
  return (
    <pattern id={id} width={cell} height={cell} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
      <circle cx={cell / 2} cy={cell / 2} r={r} style={{ fill: color }} />
    </pattern>
  )
}

/** A cel-shaded ball: shadow tone, an offset lit disc, dots in the shadow, a hard highlight, ink outline. */
function CelBall({ uid, r, tone, children }: { uid: string; r: number; tone: Tone; children?: ReactNode }) {
  const lit = { cx: -r * 0.2, cy: -r * 0.2, r: r * 0.9 }
  return (
    <g>
      <defs>
        <clipPath id={`${uid}c`}>
          <circle r={r} />
        </clipPath>
        <mask id={`${uid}m`}>
          <circle r={r} fill="#fff" />
          <circle {...lit} fill="#000" />
        </mask>
        <Dots id={`${uid}d`} />
      </defs>
      <circle r={r} fill={tone[1]} />
      <g clipPath={`url(#${uid}c)`}>
        <circle {...lit} fill={tone[0]} />
        {children}
        <circle cx={-r * 0.36} cy={-r * 0.36} r={r * 0.42} fill={tone[2]} opacity="0.45" />
      </g>
      <circle r={r} fill={`url(#${uid}d)`} mask={`url(#${uid}m)`} />
      <ellipse cx={-r * 0.4} cy={-r * 0.42} rx={r * 0.17} ry={r * 0.1} transform={`rotate(-35 ${-r * 0.4} ${-r * 0.42})`} fill="#fff" />
      <circle r={r} fill="none" style={ink(3)} />
    </g>
  )
}

/* ---------- Planet ---------- */

const ellipse = (rx: number, ry: number) => `M ${rx} 0 A ${rx} ${ry} 0 1 1 ${-rx} 0 A ${rx} ${ry} 0 1 1 ${rx} 0`
const annulus = (rx: number, ry: number, ix: number, iy: number) => `${ellipse(rx, ry)} ${ellipse(ix, iy)}`
const SATS = [
  { rx: 74, ry: 22, tilt: -14, r: 5.5, dur: 11, tone: T.red },
  { rx: 86, ry: 30, tilt: 24, r: 6.5, dur: 17, tone: T.cyan },
  { rx: 97, ry: 18, tilt: -34, r: 4.5, dur: 24, tone: T.orange },
]

function Ring({ half }: { half?: 'back' | 'front' }) {
  const id = useId().replace(/:/g, '')
  return (
    <g transform="rotate(-16)">
      <defs>
        <clipPath id={`${id}h`}>
          <rect x="-120" y={half === 'front' ? 0 : -120} width="240" height="120" />
        </clipPath>
        <Dots id={`${id}d`} cell={5} r={1.2} />
      </defs>
      <g clipPath={half ? `url(#${id}h)` : undefined}>
        <path d={annulus(94, 28, 70, 19)} fillRule="evenodd" fill={T.yellow[0]} />
        <path d={annulus(94, 28, 84, 24.5)} fillRule="evenodd" fill={T.orange[0]} />
        <path d={annulus(94, 28, 84, 24.5)} fillRule="evenodd" fill={`url(#${id}d)`} />
        <path d={ellipse(94, 28)} fill="none" style={ink(2.6)} />
        <path d={ellipse(84, 24.5)} fill="none" style={ink(1.6)} />
        <path d={ellipse(70, 19)} fill="none" style={ink(2.6)} />
      </g>
    </g>
  )
}

export function PlanetComic({ motion }: FormProps) {
  const uid = useId().replace(/:/g, '')
  return (
    <Svg>
      <Ring half="back" />
      <CelBall uid={uid} r={50} tone={T.violet}>
        <g fill="#b9a0ff">
          <path d="M-60 -18 C -30 -26, 0 -8, 30 -16 S 60 -22, 70 -14 L 70 -4 C 40 -12, 20 2, -10 -4 S -50 -6, -60 -6 Z" />
          <path d="M-60 16 C -36 8, -10 24, 18 14 S 52 12, 70 20 L 70 28 C 46 22, 22 34, -6 28 S -44 24, -60 28 Z" />
          {motion && <animateTransform attributeName="transform" type="translate" values="0 0; -8 1; 0 0" dur="16s" repeatCount="indefinite" />}
        </g>
      </CelBall>
      <Ring half="front" />
      {SATS.map((s) => (
        <g key={s.dur} transform={`rotate(${s.tilt})`}>
          <path d={ellipse(s.rx, s.ry)} fill="none" style={{ stroke: 'var(--k-speed)', strokeWidth: 1, vectorEffect: 'non-scaling-stroke', strokeDasharray: '3 5', opacity: 0.35 }} />
          <g transform={motion ? undefined : `translate(${s.rx} 0)`}>
            <circle r={s.r} fill={s.tone[0]} style={ink(2)} />
            <circle cx={-s.r * 0.35} cy={-s.r * 0.35} r={s.r * 0.3} fill="#fff" opacity="0.8" />
            {motion && <animateMotion dur={`${s.dur}s`} repeatCount="indefinite" path={ellipse(s.rx, s.ry)} />}
          </g>
        </g>
      ))}
    </Svg>
  )
}

/* ---------- About: six cut gems in a gold setting ---------- */

const GEM_TONES: Tone[] = [T.purple, T.blue, T.red, T.yellow, T.orange, T.green]
const OCT = (r: number) => Array.from({ length: 8 }, (_, k) => pt(r, 22.5 + 45 * k))

function Gem({ tone, x, y }: { tone: Tone; x: number; y: number }) {
  const outer = OCT(17)
  const table = OCT(8.5)
  // lower-right facets in shadow
  const shadow = [outer[0], outer[1], outer[2], outer[3], table[3], table[2], table[1], table[0]]
  return (
    <g transform={`translate(${x} ${y})`}>
      <polygon points={poly(outer)} fill={tone[0]} />
      <polygon points={poly(shadow)} fill={tone[1]} opacity="0.85" />
      <polygon points={poly(table)} fill={tone[2]} opacity="0.9" />
      {outer.map((p, i) => (
        <line key={i} x1={table[i][0]} y1={table[i][1]} x2={p[0]} y2={p[1]} style={ink(1, { opacity: 0.55 })} />
      ))}
      <polygon points={poly(table)} fill="none" style={ink(1.2, { opacity: 0.7 })} />
      <polygon points={poly(outer)} fill="none" style={ink(2.4)} />
      <path d="M-6 -10 l1.4 3.6 3.6 1.4 -3.6 1.4 -1.4 3.6 -1.4 -3.6 -3.6 -1.4 3.6 -1.4z" fill="#fff" />
    </g>
  )
}

export function GemsComic({ motion }: FormProps) {
  return (
    <Svg>
      <g transform="rotate(-8)">
        <circle r="54" fill="none" style={{ stroke: INK, strokeWidth: 14 }} />
        <circle r="54" fill="none" stroke="#f5b301" strokeWidth="8.5" />
        <circle r="54" fill="none" stroke="#fff1b8" strokeWidth="2" strokeDasharray="8 14" opacity="0.8" transform="rotate(-30)" />
        {GEM_TONES.map((tone, k) => {
          const [x, y] = pt(54, -90 + 60 * k)
          return <Gem key={k} tone={tone} x={x} y={y} />
        })}
        <Spin motion={motion} dur={50} />
      </g>
    </Svg>
  )
}

/* ---------- Skills: a chest-reactor style power core ---------- */

export function ReactorComic({ motion }: FormProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.5" stopColor="#ffffff" />
          <stop offset="0.62" stopColor="#9be7ff" />
          <stop offset="1" stopColor="#1f7ae0" />
        </radialGradient>
        <mask id={`${id}m`}>
          <circle r="34" fill="#fff" />
          <circle r="25" fill="#000" />
        </mask>
        <Dots id={`${id}d`} cell={4.5} r={1.1} />
      </defs>
      {motion && (
        <circle r="34" fill="none" stroke="#9be7ff" strokeWidth="6">
          <animate attributeName="r" values="34;58" dur="2.4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.7;0" dur="2.4s" repeatCount="indefinite" />
        </circle>
      )}
      <g>
        <circle r="66" fill="none" style={{ stroke: INK, strokeWidth: 26 }} />
        <circle r="66" fill="none" stroke="#a9b6d3" strokeWidth="21" />
        <circle r="66" fill="none" stroke="#3f4a68" strokeWidth="21" strokeDasharray="0 104 104 0" opacity="0.5" transform="rotate(10)" />
        {Array.from({ length: 10 }, (_, k) => (
          <g key={k} transform={`rotate(${k * 36}) translate(66 0)`}>
            <rect x="-14" y="-6.5" width="28" height="13" rx="2.5" fill="#e07a2e" style={ink(2)} />
            <rect x="-14" y="0" width="28" height="6.5" fill="#6f2f0d" opacity="0.55" />
          </g>
        ))}
        <Spin motion={motion} dur={28} to={-360} />
      </g>
      <circle r="44" fill="none" style={{ stroke: INK, strokeWidth: 10 }} />
      <circle r="44" fill="none" stroke="#6b7899" strokeWidth="6.5" />
      <circle r="34" fill={`url(#${id}g)`} />
      <circle r="34" fill={`url(#${id}d)`} mask={`url(#${id}m)`} opacity="0.6" />
      <circle r="34" fill="none" style={ink(3)} />
      <ellipse cx="-10" cy="-12" rx="7" ry="4" transform="rotate(-35 -10 -12)" fill="#fff" />
    </Svg>
  )
}

/* ---------- Work: a heads-up targeting display, tinted by the hovered project ---------- */

const ACC = 'var(--o-accent, #5cc8ff)'
const arc = (r: number, a0: number, a1: number) => {
  const [x0, y0] = pt(r, a0)
  const [x1, y1] = pt(r, a1)
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
}

export function HudComic({ motion }: FormProps) {
  const uid = useId().replace(/:/g, '')
  const corners: [number, number][] = [
    [1, 1],
    [-1, 1],
    [-1, -1],
    [1, -1],
  ]
  return (
    <Svg>
      <g>
        {[0, 120, 240].map((a) => (
          <g key={a}>
            <path d={arc(86, a, a + 84)} fill="none" style={{ stroke: INK, strokeWidth: 10, strokeLinecap: 'round' }} />
            <path d={arc(86, a, a + 84)} fill="none" style={{ stroke: ACC, strokeWidth: 6, strokeLinecap: 'round' }} />
          </g>
        ))}
        <Spin motion={motion} dur={12} to={-360} />
      </g>
      <g>
        <circle r="70" fill="none" style={{ stroke: ACC, strokeWidth: 6, strokeDasharray: '1.6 7.56' }} />
        <Spin motion={motion} dur={34} />
      </g>
      <g>
        {corners.map(([sx, sy]) => (
          <g key={`${sx}${sy}`} transform={`scale(${sx} ${sy})`}>
            <path d="M 66 42 V 66 H 42" fill="none" style={{ stroke: INK, strokeWidth: 12, strokeLinecap: 'square' }} />
            <path d="M 66 42 V 66 H 42" fill="none" style={{ stroke: ACC, strokeWidth: 7, strokeLinecap: 'square' }} />
          </g>
        ))}
        {motion && <animateTransform attributeName="transform" type="scale" values="1;1.05;1" dur="2.8s" repeatCount="indefinite" />}
      </g>
      <CelBall uid={uid} r={30} tone={['var(--o-accent, #5cc8ff)', '#0c5a94', '#ffffff']}>
        <g style={{ fill: 'none', stroke: INK, strokeWidth: 1.3, vectorEffect: 'non-scaling-stroke' }}>
          <ellipse rx="30" ry="9" />
          <ellipse cy="-15" rx="26" ry="7" />
          <ellipse cy="15" rx="26" ry="7" />
          <ellipse rx="12" ry="30">
            {motion && <animate attributeName="rx" values="30;2;30" dur="3.6s" repeatCount="indefinite" />}
          </ellipse>
        </g>
      </CelBall>
    </Svg>
  )
}

/* ---------- Journey: a comet with speed lines and an impact burst ---------- */

const star = (points: number, outer: number, inner: number) =>
  poly(Array.from({ length: points * 2 }, (_, i) => pt(i % 2 ? inner : outer, -90 + (i * 180) / points)))

export function CometComic({ motion, tailRef }: FormProps) {
  const uid = useId().replace(/:/g, '')
  return (
    <Svg>
      <g ref={tailRef}>
        {[
          { y: -13, w: 2.4, dash: '54 10 26 9' },
          { y: 0, w: 3.6, dash: '80 12 30 10' },
          { y: 13, w: 2.4, dash: '40 12 34 8' },
        ].map((l) => (
          <line
            key={l.y}
            x1="24"
            y1={l.y}
            x2="160"
            y2={l.y * 1.3}
            style={{ stroke: 'var(--k-speed)', strokeWidth: l.w, vectorEffect: 'non-scaling-stroke', strokeLinecap: 'round', strokeDasharray: l.dash, opacity: 0.85 }}
          />
        ))}
        <path d="M 10 -16 Q 60 -8 120 0 Q 60 8 10 16 Z" fill={T.yellow[0]} style={ink(2.2)} opacity="0.95" />
      </g>
      <g>
        <polygon points={star(10, 40, 28)} fill={T.red[0]} style={ink(2.4)} />
        <Spin motion={motion} dur={14} />
      </g>
      <CelBall uid={uid} r={20} tone={T.yellow} />
    </Svg>
  )
}

/* ---------- Contact: a ring of sparks around a swirling gateway ---------- */

const swirl = (k: number) => {
  const pts: string[] = []
  for (let i = 0; i <= 32; i++) {
    const t = i / 32
    const [x, y] = pt(12 + t * 70, k * 72 + t * 210)
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  }
  return `M${pts.join('L')}`
}
const SWIRLS = Array.from({ length: 5 }, (_, k) => swirl(k))
const SPARK = 'M0 -7 L1.8 -1.8 L7 0 L1.8 1.8 L0 7 L-1.8 1.8 L-7 0 L-1.8 -1.8Z'

export function PortalComic({ motion, armsRef }: FormProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" stopColor="#14072e" />
          <stop offset="0.35" stopColor="#14072e" />
          <stop offset="1" stopColor="#6d28d9" />
        </radialGradient>
        <radialGradient id={`${id}rm`}>
          <stop offset="0.55" stopColor="#000" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <mask id={`${id}m`}>
          <circle r="86" fill={`url(#${id}rm)`} />
        </mask>
        <Dots id={`${id}d`} cell={6} r={2} color="#ffb347" />
      </defs>
      <circle r="86" fill={`url(#${id}g)`} />
      <g ref={armsRef}>
        {SWIRLS.map((d, i) => (
          <path key={i} d={d} fill="none" style={{ stroke: '#0b0a14', strokeWidth: 3.2, strokeLinecap: 'round', opacity: 0.85 }} />
        ))}
      </g>
      <circle r="86" fill={`url(#${id}d)`} mask={`url(#${id}m)`} />
      <circle r="90" fill="none" style={{ stroke: INK, strokeWidth: 13 }} />
      <circle r="90" fill="none" stroke="#fb8c1f" strokeWidth="8" />
      <circle r="90" fill="none" stroke="#ffe1bf" strokeWidth="1.6" strokeDasharray="10 16" />
      <g>
        {Array.from({ length: 14 }, (_, k) => {
          const [x, y] = pt(92 + (k % 3) * 4, k * (360 / 14))
          return (
            <path key={k} d={SPARK} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${0.7 + (k % 4) * 0.18})`} fill="#ffd23f" style={ink(1.2)}>
              {motion && (
                <animate attributeName="opacity" values="1;0.2;1" dur={`${0.6 + (k % 5) * 0.17}s`} repeatCount="indefinite" />
              )}
            </path>
          )
        })}
        <Spin motion={motion} dur={5} />
      </g>
      <g>
        {Array.from({ length: 9 }, (_, k) => {
          const [x, y] = pt(101, k * 40 + 20)
          return <path key={k} d={SPARK} transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(0.55)`} fill="#fb8c1f" style={ink(1)} />
        })}
        <Spin motion={motion} dur={9} to={-360} />
      </g>
    </Svg>
  )
}
