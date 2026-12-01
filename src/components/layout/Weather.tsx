import { useEffect, useRef } from 'react'
import { prefersReducedMotion, quality } from '../../lib/env'
import { sound } from '../../lib/sound'
import { useUniverse } from '../../store/universe'

const DURATION = 8000

interface Drop {
  x: number
  y: number
  len: number
  speed: number
  alpha: number
}

/**
 * One ~8 s storm: rain, one or two lightning strikes, thunder after each.
 * Everything sits BEHIND the page content (between the 3D layer and the text), so rain never
 * covers what you're reading. Flashes are soft, at most two pulses in under half a second,
 * and reduced-motion visitors get the rain and thunder without any flashes or bolts.
 */
export function Weather() {
  const stormAt = useUniverse((s) => s.stormAt)
  const theme = useUniverse((s) => s.theme)
  const canvas = useRef<HTMLCanvasElement>(null)
  const flash = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (stormAt === null) return
    const c = canvas.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const reduced = prefersReducedMotion()
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
    const resize = () => {
      c.width = Math.round(window.innerWidth * dpr)
      c.height = Math.round(window.innerHeight * dpr)
    }
    resize()
    window.addEventListener('resize', resize)

    const W = () => c.width
    const H = () => c.height
    const count = reduced ? 90 : quality === 'low' ? 150 : 320
    const spawn = (initial: boolean): Drop => {
      const depth = 0.45 + Math.random() * 0.55
      return {
        x: Math.random() * (W() + 300 * dpr) - 100 * dpr,
        y: initial ? Math.random() * -H() : -40 * dpr,
        len: (12 + Math.random() * 20) * depth * dpr,
        speed: (reduced ? 520 : 1000 + Math.random() * 600) * depth * dpr,
        alpha: (0.18 + Math.random() * 0.4) * depth,
      }
    }
    const drops = Array.from({ length: count }, () => spawn(true))
    const light = document.documentElement.dataset.theme === 'light'
    const rgb = light ? '38, 44, 104' : '190, 215, 255'

    // lightning: a bolt drawn for a few frames + a soft sky flash; thunder arrives later (sound is slower)
    let bolt: { pts: [number, number][]; until: number } | null = null
    const strike = (strength: number) => {
      if (!reduced) {
        const pts: [number, number][] = []
        let x = W() * (0.2 + Math.random() * 0.6)
        let y = 0
        while (y < H() * (0.45 + Math.random() * 0.2)) {
          pts.push([x, y])
          x += (Math.random() - 0.5) * 70 * dpr
          y += (24 + Math.random() * 36) * dpr
        }
        bolt = { pts, until: performance.now() + 170 }
        flash.current?.animate([{ opacity: 0 }, { opacity: 0.9 }, { opacity: 0.15 }, { opacity: 0.6 }, { opacity: 0 }], {
          duration: 460,
          easing: 'ease-out',
        })
      }
      window.setTimeout(() => sound.thunder(strength), 350 + Math.random() * 600)
    }
    const timers = [
      window.setTimeout(() => strike(1), 1200 + Math.random() * 600),
      window.setTimeout(() => strike(0.75), 4300 + Math.random() * 1300),
    ]
    void sound.storm(DURATION).catch(() => {})

    let raf = 0
    let last = performance.now()
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const t = now - stormAt
      const env = Math.min(1, t / 900) * Math.min(1, Math.max(0, (DURATION - t) / 1800))
      ctx.clearRect(0, 0, W(), H())
      ctx.lineCap = 'round'
      ctx.lineWidth = 1.1 * dpr
      const visible = Math.floor(count * env)
      for (let i = 0; i < count; i++) {
        const d = drops[i]
        d.y += d.speed * dt
        d.x -= d.speed * 0.16 * dt
        if (d.y - d.len > H()) Object.assign(d, spawn(false))
        if (i >= visible) continue
        ctx.strokeStyle = `rgba(${rgb}, ${d.alpha})`
        ctx.beginPath()
        ctx.moveTo(d.x, d.y)
        ctx.lineTo(d.x + d.len * 0.16, d.y - d.len)
        ctx.stroke()
      }
      if (bolt && now < bolt.until) {
        ctx.save()
        ctx.strokeStyle = light ? 'rgba(76, 29, 149, 0.85)' : 'rgba(235, 240, 255, 0.95)'
        ctx.shadowColor = light ? 'rgba(124, 58, 237, 0.6)' : 'rgba(160, 200, 255, 0.9)'
        ctx.shadowBlur = 18 * dpr
        ctx.lineWidth = 2 * dpr
        ctx.beginPath()
        bolt.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)))
        ctx.stroke()
        ctx.restore()
      }
      if (t < DURATION) raf = requestAnimationFrame(loop)
      else {
        ctx.clearRect(0, 0, W(), H())
        useUniverse.getState().endStorm()
      }
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      timers.forEach((id) => window.clearTimeout(id))
      window.removeEventListener('resize', resize)
      ctx.clearRect(0, 0, W(), H())
    }
  }, [stormAt])

  const overcast = theme === 'light' ? 'rgba(22, 19, 43, 0.12)' : 'rgba(2, 3, 14, 0.4)'

  return (
    <div aria-hidden="true">
      <div
        className="pointer-events-none fixed inset-0 z-[5] transition-opacity duration-[1400ms]"
        style={{ opacity: stormAt !== null ? 1 : 0, background: overcast }}
      />
      <div
        ref={flash}
        className="pointer-events-none fixed inset-0 z-[5] opacity-0"
        style={{
          background:
            theme === 'light'
              ? 'radial-gradient(120% 80% at 50% 0%, rgba(255,255,255,0.85), rgba(255,255,255,0.2) 55%, transparent)'
              : 'radial-gradient(120% 80% at 50% 0%, rgba(225,232,255,0.45), rgba(225,232,255,0.08) 60%, transparent)',
        }}
      />
      <canvas ref={canvas} className="pointer-events-none fixed inset-0 z-[6] h-full w-full" />
    </div>
  )
}
