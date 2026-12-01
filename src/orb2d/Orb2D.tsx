import { useEffect, useRef, type CSSProperties } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { anchors } from '../lib/anchors'
import { hasFinePointer, prefersReducedMotion, quality } from '../lib/env'
import { pointer } from '../lib/pointer'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { useUniverse, type SectionId } from '../store/universe'
import { CometComic, GemsComic, HudComic, PlanetComic, PortalComic, ReactorComic } from './comicForms'
import { Comet2D, Crystal2D, Energy2D, Holo2D, Planet2D, Portal2D, type FormProps } from './forms'

type Form2D = 'planet' | 'crystal' | 'energy' | 'holo' | 'comet' | 'portal'

const SECTION_FORM: Record<SectionId, Form2D> = {
  hero: 'planet',
  about: 'crystal',
  skills: 'energy',
  projects: 'holo',
  experience: 'comet',
  contact: 'portal',
}

const FORMS: Record<Form2D, (p: FormProps) => React.ReactElement> = {
  planet: Planet2D,
  crystal: Crystal2D,
  energy: Energy2D,
  holo: Holo2D,
  comet: Comet2D,
  portal: Portal2D,
}

const COMIC_FORMS: Record<Form2D, (p: FormProps) => React.ReactElement> = {
  planet: PlanetComic,
  crystal: GemsComic,
  energy: ReactorComic,
  holo: HudComic,
  comet: CometComic,
  portal: PortalComic,
}

const ease = [0.16, 1, 0.3, 1] as const
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const smoothstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** Static starfield drawn once per resize (night only), drifting with scroll via transform. */
function Stars2D({ canvasRef }: { canvasRef: React.RefObject<HTMLCanvasElement | null> }) {
  useEffect(() => {
    const c = canvasRef.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const w = window.innerWidth
      const h = window.innerHeight * 1.3
      c.width = Math.round(w * dpr)
      c.height = Math.round(h * dpr)
      c.style.width = `${w}px`
      c.style.height = `${h}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      let s = 1337
      const rand = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646
      const tints = ['255,255,255', '207,216,255', '196,172,255', '160,236,255']
      const count = Math.round(((w * h) / 9000) * (quality === 'low' ? 0.6 : 1))
      for (let i = 0; i < count; i++) {
        const r = Math.pow(rand(), 3) * 1.4 + 0.3
        ctx.fillStyle = `rgba(${tints[Math.floor(rand() * tints.length)]}, ${0.25 + rand() * 0.65})`
        ctx.beginPath()
        ctx.arc(rand() * w, rand() * h, r, 0, Math.PI * 2)
        ctx.fill()
      }
    }
    draw()
    window.addEventListener('resize', draw)
    return () => window.removeEventListener('resize', draw)
  }, [canvasRef])
  return <canvas ref={canvasRef} className="orb2d-stars absolute top-0 left-0" />
}

/**
 * The 2D core. Same choreography as the WebGL version: it reads the active section's anchor,
 * flies there (slow right after a section change, glued once it arrives) and changes form.
 * Position is a transform; size only changes while travelling, so the SVG stays sharp.
 */
export default function Orb2D() {
  const section = useUniverse((s) => s.section)
  const accent = useUniverse((s) => s.accent)
  const comic = useUniverse((s) => s.comic)
  const isDesktop = useIsDesktop()
  const wrap = useRef<HTMLDivElement>(null)
  const tilt = useRef<HTMLDivElement>(null)
  const stars = useRef<HTMLCanvasElement>(null)
  const tailRef = useRef<SVGGElement>(null)
  const armsRef = useRef<SVGGElement>(null)
  const motion = !prefersReducedMotion()
  const form = SECTION_FORM[section]
  const Form = (comic ? COMIC_FORMS : FORMS)[form]

  useEffect(() => {
    const s = useUniverse.getState()
    s.markSceneLoaded()
    s.markFirstFrame()
  }, [])

  useEffect(() => {
    const reduced = !motion
    const fine = hasFinePointer()
    let raf = 0
    let last = performance.now()
    let init = false
    let x = window.innerWidth / 2
    let y = window.innerHeight / 2
    let size = 300
    let shownSize = -1
    let since = 0
    let lastSection: SectionId | null = null
    let px = 0
    let py = 0
    let prevX = x
    let prevY = y
    let vx = 0
    let vy = 0
    let armAngle = 0
    let armSpeed = 35

    const loop = (now: number) => {
      // real (capped) time step, so throttled tabs still converge
      const dt = Math.min((now - last) / 1000, 0.25)
      last = now
      const st = useUniverse.getState()
      if (st.section !== lastSection) {
        lastSection = st.section
        since = 0
      } else since += dt

      const el = anchors.get(st.section)
      let tx = x
      let ty = y
      let ts = size
      if (el) {
        const r = el.getBoundingClientRect()
        if (r.width > 0 && r.height > 0) {
          tx = r.left + r.width / 2
          ty = r.top + r.height / 2
          ts = Math.min(r.width, r.height)
        }
      }
      if (st.section === 'hero' && fine && !reduced) {
        tx += pointer.nx * 14
        ty -= pointer.ny * 9
      }
      if (!init && el) {
        x = tx
        y = ty
        size = ts
        init = true
      }
      const lambda = reduced ? 60 : lerp(2.8, 16, smoothstep(0.7, 1.6, since))
      const k = 1 - Math.exp(-lambda * dt)
      x += (tx - x) * k
      y += (ty - y) * k
      size += (ts - size) * k

      // "Explore" warp: dive in, then arrive
      let scale = 1
      let opacity = 1
      if (st.warpAt !== null && !reduced) {
        const t = (now - st.warpAt) / 1000
        if (t < 0.85) {
          const e = Math.pow(t / 0.85, 3)
          scale = 1 + e * 3
          opacity = 1 - e * 0.8
        } else if (t < 1.9) {
          const e = 1 - Math.pow(1 - (t - 0.85) / 1.05, 3)
          scale = 0.6 + 0.4 * e
          opacity = 0.2 + 0.8 * e
        }
      }
      const burst = Math.exp(-(now - st.portalBurstAt) / 500)
      scale *= 1 + burst * 0.08 + (st.portalHover ? 0.05 : 0)

      const w = wrap.current
      if (w) {
        if (Math.abs(size - shownSize) > 0.5) {
          w.style.width = `${size}px`
          w.style.height = `${size}px`
          shownSize = size
        }
        w.style.transform = `translate3d(${x - size / 2}px, ${y - size / 2}px, 0) scale(${scale})`
        w.style.opacity = String(opacity)
      }

      if (fine && !reduced && tilt.current) {
        const kt = 1 - Math.exp(-3 * dt)
        px += (pointer.nx - px) * kt
        py += (pointer.ny - py) * kt
        tilt.current.style.transform = `perspective(900px) rotateX(${py * 10}deg) rotateY(${px * 14}deg)`
      }

      // comet tail points away from the direction of travel and stretches with speed
      const ivx = (x - prevX) / Math.max(dt, 1e-3)
      const ivy = (y - prevY) / Math.max(dt, 1e-3)
      prevX = x
      prevY = y
      vx = lerp(vx, ivx, 0.15)
      vy = lerp(vy, ivy, 0.15)
      if (tailRef.current) {
        const speed = Math.hypot(vx, vy)
        const angle = speed > 4 ? (Math.atan2(vy, vx) * 180) / Math.PI + 180 : 180
        const stretch = Math.min(1.2, Math.max(0.25, speed / 450))
        tailRef.current.setAttribute('transform', `rotate(${angle.toFixed(1)}) scale(${stretch.toFixed(3)} 1)`)
      }

      // portal spin speeds up on hover and on a sent message
      if (armsRef.current && !reduced) {
        const target = (st.portalHover ? 120 : 38) + burst * 300
        armSpeed += (target - armSpeed) * (1 - Math.exp(-4 * dt))
        armAngle += armSpeed * dt
        armsRef.current.setAttribute('transform', `rotate(${armAngle.toFixed(2)})`)
      }

      if (stars.current) {
        const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
        stars.current.style.transform = `translate3d(0, ${-(window.scrollY / max) * window.innerHeight * 0.28}px, 0)`
      }

      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [motion])

  const props: FormProps = { motion, tailRef, armsRef, beamDown: !isDesktop }

  return (
    <div
      aria-hidden="true"
      className="orb2d pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{ '--o-accent': accent } as CSSProperties}
    >
      <Stars2D canvasRef={stars} />
      <div ref={wrap} className="absolute top-0 left-0 origin-center" style={{ width: 0, height: 0 }}>
        <div className="orb2d-halo absolute -inset-[30%] rounded-full" data-form={form} />
        <div ref={tilt} className="absolute inset-0">
          <AnimatePresence initial={false}>
            <m.div
              key={`${comic ? 'comic' : 'plain'}-${form}`}
              className="absolute inset-0"
              initial={{ opacity: 0, scale: 0.55, rotate: -30, clipPath: 'circle(0% at 50% 50%)' }}
              animate={{
                opacity: 1,
                scale: 1,
                rotate: 0,
                clipPath: 'circle(80% at 50% 50%)',
                transitionEnd: { clipPath: 'none' },
              }}
              exit={{ opacity: 0, scale: 1.3, rotate: 20 }}
              transition={{ duration: motion ? 0.9 : 0.01, ease }}
            >
              <Form {...props} />
            </m.div>
          </AnimatePresence>
        </div>
      </div>
    </div>
  )
}
