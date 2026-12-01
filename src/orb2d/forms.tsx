import { useId, type CSSProperties, type RefObject } from 'react'

/**
 * The six forms of the core as SVG, for browsers that can't (or shouldn't) run WebGL.
 * Every colour is a CSS variable (see `.orb2d` in index.css), so the same drawing renders as
 * glowing amethyst at night and as ink line-work on paper in Blueprint mode.
 * Coordinate system: viewBox -100..100, the anchor's radius = 100 units. Overflow is visible.
 */

export interface FormProps {
  motion: boolean
  tailRef: RefObject<SVGGElement | null>
  armsRef: RefObject<SVGGElement | null>
  beamDown: boolean
}

const v = (name: string) => `var(${name})`
const stroke = (color: string, extra: CSSProperties = {}): CSSProperties => ({ stroke: v(color), fill: 'none', ...extra })
const dashed: CSSProperties = { strokeDasharray: 'var(--o-dash) var(--o-dash-gap)' }

/** Wobbly closed contour, deterministic. */
function blob(cx: number, cy: number, r: number, seed: number, wobble = 0.12) {
  const pts: string[] = []
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2
    const rr = r * (1 + wobble * Math.sin(3 * a + seed) + wobble * 0.6 * Math.sin(5 * a + seed * 2.1))
    pts.push(`${(cx + Math.cos(a) * rr).toFixed(2)},${(cy + Math.sin(a) * rr).toFixed(2)}`)
  }
  return `M${pts.join('L')}Z`
}

const ellipsePath = (rx: number, ry: number) => `M ${rx} 0 A ${rx} ${ry} 0 1 1 ${-rx} 0 A ${rx} ${ry} 0 1 1 ${rx} 0`

function Spin({ motion, dur, from = 0, to = 360 }: { motion: boolean; dur: number; from?: number; to?: number }) {
  if (!motion) return null
  return <animateTransform attributeName="transform" type="rotate" from={`${from}`} to={`${to}`} dur={`${dur}s`} repeatCount="indefinite" />
}

function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg viewBox="-100 -100 200 200" className="h-full w-full overflow-visible" aria-hidden="true" focusable="false">
      {children}
    </svg>
  )
}

/* ---------- Planet ---------- */

const BANDS = [
  ...[8, 16, 25, 35, 46, 58].map((r, i) => blob(-14, -10, r, 1.3 + i * 0.4)),
  ...[6, 12, 19, 27].map((r, i) => blob(24, 20, r, 4.1 + i * 0.5, 0.16)),
  ...[5, 10].map((r, i) => blob(-26, 28, r, 2.2 + i, 0.2)),
]
const SATS = [
  { rx: 74, ry: 22, tilt: -14, r: 3.2, dur: 11, color: '--o-cyan' },
  { rx: 88, ry: 30, tilt: 22, r: 4.4, dur: 17, color: '--o-rim' },
  { rx: 98, ry: 18, tilt: -32, r: 2.6, dur: 24, color: '--o-line' },
]

export function Planet2D({ motion }: FormProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg>
      <defs>
        <radialGradient id={`${id}b`} cx="36%" cy="32%" r="72%">
          <stop offset="0" style={{ stopColor: v('--o-mid') }} />
          <stop offset="0.62" style={{ stopColor: v('--o-deep') }} />
          <stop offset="1" style={{ stopColor: v('--o-deep') }} />
        </radialGradient>
        <radialGradient id={`${id}s`} cx="30%" cy="26%" r="85%">
          <stop offset="0.55" stopColor="transparent" />
          <stop offset="1" style={{ stopColor: v('--o-shadow') }} />
        </radialGradient>
        <clipPath id={`${id}c`}>
          <circle r="50" />
        </clipPath>
      </defs>
      <ellipse rx="86" ry="17" transform="rotate(-16)" style={stroke('--o-line', { ...dashed, opacity: 0.28 })} strokeWidth="1" />
      <circle r="50" fill={`url(#${id}b)`} />
      <g clipPath={`url(#${id}c)`}>
        <g>
          {BANDS.map((d, i) => (
            <path
              key={i}
              d={d}
              style={{ fill: 'none', stroke: v('--o-band'), strokeWidth: 'var(--o-band-w)', opacity: 'var(--o-band-op)' }}
            />
          ))}
          {motion && (
            <animateTransform attributeName="transform" type="translate" values="0 0; -6 2; 0 0" dur="18s" repeatCount="indefinite" />
          )}
        </g>
      </g>
      <circle r="50" fill={`url(#${id}s)`} />
      <circle r="50" style={stroke('--o-rim')} strokeWidth="1.4" />
      <circle r="53" style={stroke('--o-rim', { opacity: 'calc(var(--o-glow-op) * 0.22)' })} strokeWidth="5" />
      <circle r="57" style={stroke('--o-rim', { opacity: 'calc(var(--o-glow-op) * 0.08)' })} strokeWidth="7" />
      {SATS.map((s) => (
        <g key={s.dur} transform={`rotate(${s.tilt})`}>
          <path d={ellipsePath(s.rx, s.ry)} style={stroke('--o-line', { ...dashed, opacity: 0.22 })} strokeWidth="0.8" />
          <circle r={s.r} cx={motion ? 0 : s.rx} style={{ fill: v(s.color) }}>
            {motion && <animateMotion dur={`${s.dur}s`} repeatCount="indefinite" path={ellipsePath(s.rx, s.ry)} />}
          </circle>
        </g>
      ))}
    </Svg>
  )
}

/* ---------- Crystal ---------- */

const pt = (r: number, deg: number): [number, number] => [Math.cos((deg * Math.PI) / 180) * r, Math.sin((deg * Math.PI) / 180) * r]
const HEX = Array.from({ length: 6 }, (_, k) => pt(70, -90 + 60 * k))
const TRI = Array.from({ length: 3 }, (_, k) => pt(34, -90 + 120 * k))
const FACETS: [number, number][][] = [
  [TRI[0], TRI[1], TRI[2]],
  ...[0, 1, 2].flatMap((i) => {
    const t0 = TRI[i]
    const t1 = TRI[(i + 1) % 3]
    const h0 = HEX[2 * i]
    const h1 = HEX[2 * i + 1]
    const h2 = HEX[(2 * i + 2) % 6]
    return [
      [t0, h0, h1],
      [t0, h1, t1],
      [t1, h1, h2],
    ]
  }),
]
const LIGHT = [-0.55, -0.83]
const facetShade = (f: [number, number][]) => {
  const cx = (f[0][0] + f[1][0] + f[2][0]) / 3
  const cy = (f[0][1] + f[1][1] + f[2][1]) / 3
  const len = Math.hypot(cx, cy) || 1
  return 0.35 + 0.65 * Math.max(0, (cx / len) * LIGHT[0] + (cy / len) * LIGHT[1]) * Math.min(1, len / 30)
}

export function Crystal2D({ motion }: FormProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg>
      <defs>
        <radialGradient id={`${id}g`}>
          <stop offset="0" style={{ stopColor: v('--o-core') }} />
          <stop offset="1" style={{ stopColor: v('--o-core'), stopOpacity: 0 }} />
        </radialGradient>
      </defs>
      <g>
        <polygon
          points={Array.from({ length: 6 }, (_, k) => pt(93, -60 + 60 * k).join(',')).join(' ')}
          style={stroke('--o-rim', { strokeDasharray: '3 6', opacity: 0.35 })}
          strokeWidth="1"
        />
        <Spin motion={motion} dur={70} to={-360} />
      </g>
      <g>
        <circle r="24" fill={`url(#${id}g)`} style={{ opacity: 'var(--o-glow-op)' }}>
          {motion && <animate attributeName="r" values="20;27;20" dur="3.2s" repeatCount="indefinite" />}
        </circle>
        {[7, 13, 19].map((r) => (
          <circle key={r} r={r} style={stroke('--o-core', { opacity: 'var(--o-rings-op)' })} strokeWidth="1" />
        ))}
        {FACETS.map((f, i) => {
          const pts = f.map((p) => p.join(',')).join(' ')
          const b = facetShade(f)
          return (
            <g key={i}>
              <polygon points={pts} style={{ fill: v('--o-mid'), opacity: `calc(var(--o-facet-op) * ${0.45 + b * 0.55})` }} />
              <polygon points={pts} style={{ fill: v('--o-deep'), opacity: (1 - b) * 0.55 }} />
              <polygon points={pts} style={stroke('--o-ink', { opacity: 0.75, strokeLinejoin: 'round' })} strokeWidth="1.1" />
            </g>
          )
        })}
        <Spin motion={motion} dur={48} />
      </g>
    </Svg>
  )
}

/* ---------- Energy core ---------- */

const VEINS = [blob(0, 0, 14, 0.7, 0.22), blob(0, 0, 23, 2.4, 0.16), blob(0, 0, 31, 4.2, 0.1)]

export function Energy2D({ motion }: FormProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg>
      <defs>
        <radialGradient id={`${id}c`}>
          <stop offset="0" style={{ stopColor: v('--o-deep') }} />
          <stop offset="0.78" style={{ stopColor: v('--o-deep') }} />
          <stop offset="1" style={{ stopColor: v('--o-cyan') }} />
        </radialGradient>
      </defs>
      <circle r="38" fill={`url(#${id}c)`} />
      {VEINS.map((d, i) => (
        <g key={i}>
          <path d={d} style={stroke('--o-cyan', { opacity: 0.75 })} strokeWidth="1.3" />
          <Spin motion={motion} dur={9 + i * 5} to={i % 2 ? -360 : 360} />
        </g>
      ))}
      <circle r="38" style={stroke('--o-cyan')} strokeWidth="1.4" />
      {motion && (
        <circle r="38" style={stroke('--o-cyan')} strokeWidth="1">
          <animate attributeName="r" values="38;70" dur="2.6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0.6;0" dur="2.6s" repeatCount="indefinite" />
        </circle>
      )}
      <g>
        <ellipse rx="64" ry="15" style={stroke('--o-cyan', { opacity: 0.6 })} strokeWidth="1" />
        <Spin motion={motion} dur={14} from={28} to={388} />
      </g>
      <g>
        <ellipse rx="72" ry="20" style={stroke('--o-rim', { opacity: 0.5 })} strokeWidth="1" />
        <Spin motion={motion} dur={20} from={-35} to={-395} />
      </g>
    </Svg>
  )
}

/* ---------- Hologram projector ---------- */

export function Holo2D({ motion, beamDown }: FormProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg>
      <defs>
        <linearGradient id={`${id}b`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: v('--o-acc'), stopOpacity: 0.32 }} />
          <stop offset="1" style={{ stopColor: v('--o-acc'), stopOpacity: 0 }} />
        </linearGradient>
        <pattern id={`${id}p`} width="200" height="4" patternUnits="userSpaceOnUse" x="-100">
          <rect width="200" height="1.2" style={{ fill: v('--o-acc') }} opacity="0.7" />
          {motion && <animateTransform attributeName="patternTransform" type="translate" values="0 0; 0 4" dur="0.8s" repeatCount="indefinite" />}
        </pattern>
      </defs>
      <polygon points="0,0 280,-100 280,100" fill={`url(#${id}b)`} transform={beamDown ? 'rotate(90)' : undefined} />
      <circle r="24" fill={`url(#${id}p)`} />
      <circle r="24" style={stroke('--o-acc')} strokeWidth="1.2" />
      <g>
        <path d="M0 -66 L46 0 L0 66 L-46 0 Z M0 -66 L0 66" style={stroke('--o-acc', { strokeLinejoin: 'round' })} strokeWidth="1.4" />
        <ellipse rx="46" ry="10" style={stroke('--o-acc', { opacity: 0.6 })} strokeWidth="1" />
        {motion && <animateTransform attributeName="transform" type="scale" values="1 1; 0.2 1; 1 1" dur="3.6s" repeatCount="indefinite" />}
      </g>
    </Svg>
  )
}

/* ---------- Comet ---------- */

export function Comet2D({ tailRef }: FormProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg>
      <defs>
        <linearGradient id={`${id}t`} x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" style={{ stopColor: v('--o-cyan'), stopOpacity: 0.9 }} />
          <stop offset="1" style={{ stopColor: v('--o-cyan'), stopOpacity: 0 }} />
        </linearGradient>
      </defs>
      <g ref={tailRef}>
        <path d="M0 -9 L150 0 L0 9 Z" fill={`url(#${id}t)`} />
      </g>
      <circle r="24" style={{ fill: v('--o-cyan'), opacity: 'calc(var(--o-glow-op) * 0.4)' }} />
      <circle r="30" style={stroke('--o-rim', dashed)} strokeWidth="1.2" />
      <circle r="13" style={{ fill: v('--o-comet') }} />
    </Svg>
  )
}

/* ---------- Portal ---------- */

const spiral = (k: number) => {
  const pts: string[] = []
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    const r = 14 + t * 72
    const a = k * 60 + t * 200
    const [x, y] = pt(r, a)
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`)
  }
  return `M${pts.join('L')}`
}
const ARMS = Array.from({ length: 6 }, (_, k) => spiral(k))
const INWARD = ARMS.map((d) => {
  // the same spiral, traced from the rim toward the centre (for particles falling in)
  const pts = d.slice(1).split('L').reverse()
  return `M${pts.join('L')}`
})

export function Portal2D({ motion, armsRef }: FormProps) {
  const id = useId().replace(/:/g, '')
  return (
    <Svg>
      <defs>
        <radialGradient id={`${id}d`}>
          <stop offset="0" style={{ stopColor: v('--o-hole') }} />
          <stop offset="0.3" style={{ stopColor: v('--o-hole') }} />
          <stop offset="0.75" style={{ stopColor: v('--o-deep') }} />
          <stop offset="1" style={{ stopColor: v('--o-mid') }} />
        </radialGradient>
      </defs>
      <circle r="88" fill={`url(#${id}d)`} />
      {[32, 52, 72].map((r) => (
        <circle key={r} r={r} style={stroke('--o-line', { ...dashed, opacity: 0.16 })} strokeWidth="0.8" />
      ))}
      <g ref={armsRef}>
        {ARMS.map((d, i) => (
          <g key={i}>
            <path d={d} style={stroke('--o-rim', { opacity: 'calc(var(--o-glow-op) * 0.35)' })} strokeWidth="5" strokeLinecap="round" />
            <path d={d} style={stroke('--o-cyan', { opacity: 0.85 })} strokeWidth="1.5" strokeLinecap="round" />
          </g>
        ))}
      </g>
      {motion &&
        INWARD.map((d, i) => (
          <circle key={i} r="1.8" style={{ fill: v('--o-cyan') }}>
            <animateMotion dur={`${3 + (i % 3)}s`} begin={`${i * 0.45}s`} repeatCount="indefinite" path={d} />
            <animate attributeName="opacity" values="0;1;0" dur={`${3 + (i % 3)}s`} begin={`${i * 0.45}s`} repeatCount="indefinite" />
          </circle>
        ))}
      <circle r="15" style={{ fill: v('--o-hole') }} />
      <circle r="89" style={stroke('--o-cyan')} strokeWidth="2" />
      <g>
        <circle r="99" style={stroke('--o-rim', { strokeDasharray: '4 7', opacity: 0.45 })} strokeWidth="1" />
        <Spin motion={motion} dur={40} to={-360} />
      </g>
    </Svg>
  )
}
