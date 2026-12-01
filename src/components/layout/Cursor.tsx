import { useEffect, useRef, useState } from 'react'
import { hasFinePointer, prefersReducedMotion } from '../../lib/env'
import { pointer } from '../../lib/pointer'
import { useUniverse } from '../../store/universe'

const INTERACTIVE = '[data-cursor], a, button, [role="button"], input, textarea, select, label'

/** Orbit speed of the space cursor's satellite, in degrees per second. */
const SAT_SPEED = { idle: 80, link: 300 }

/* Click effects. Static markup only (no user data), coloured by the --cur-* variables in index.css. */
const BURST = `<svg viewBox="-26 -26 52 52" width="52" height="52" aria-hidden="true">
  <polygon points="${star(10, 23, 13)}" class="fx-burst-outer"/>
  <polygon points="${star(10, 11, 6)}" class="fx-burst-inner"/>
</svg>`

function star(points: number, outer: number, inner: number) {
  return Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer
    const a = -Math.PI / 2 + (i * Math.PI) / points
    return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`
  }).join(' ')
}

/**
 * Desktop-only cursor, a miniature of the site's core.
 * Space (dark and light): a bright point with a small satellite orbiting it. Over a link the orbit
 * widens and the satellite speeds up; a click sends out a shockwave.
 * Comic: a targeting reticle. Over a link the brackets snap inward and turn red (lock-on); a click
 * pops an impact burst.
 * data-cursor="view" (with data-cursor-label) turns either one into a labelled lens. The exact
 * click point (the dot) always stays visible, and reduced-motion visitors get no click effects.
 */
export function Cursor() {
  const [enabled] = useState(() => hasFinePointer())
  const comic = useUniverse((s) => s.comic)
  const layer = useRef<HTMLDivElement>(null)
  const dot = useRef<HTMLDivElement>(null)
  const follow = useRef<HTMLDivElement>(null)
  const label = useRef<HTMLSpanElement>(null)
  const sat = useRef<SVGGElement>(null)
  const fx = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!enabled) return
    const root = document.documentElement
    root.classList.add('cursor-on')
    const reduced = prefersReducedMotion()
    let rx = pointer.x
    let ry = pointer.y
    let mode = ''
    let raf = 0
    let last = performance.now()
    let angle = -40
    let speed = SAT_SPEED.idle

    const onOver = (e: PointerEvent) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(INTERACTIVE)
      let next = ''
      if (el) next = el.dataset.cursor ?? (el.matches('input, textarea, select') ? 'text' : 'link')
      if (next === mode) return
      mode = next
      if (layer.current) layer.current.dataset.mode = mode
      if (label.current) label.current.textContent = el?.dataset.cursorLabel ?? ''
    }

    const spawn = (x: number, y: number) => {
      const host = fx.current
      if (!host) return
      // keep it light if someone clicks rapidly
      while (host.childElementCount > 5) host.firstElementChild?.remove()
      const el = document.createElement('div')
      el.className = 'cursor-fx'
      el.style.transform = `translate3d(${x}px, ${y}px, 0)`
      host.append(el)
      let done: Promise<unknown>
      if (root.hasAttribute('data-comic')) {
        el.innerHTML = BURST
        done = el.firstElementChild!.animate(
          // per-step easing: a fast pop, a short hold, then a fade
          [
            { transform: 'translate(-50%, -50%) scale(0.3) rotate(-14deg)', opacity: 1, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
            { transform: 'translate(-50%, -50%) scale(1.08) rotate(3deg)', opacity: 1, offset: 0.5, easing: 'ease-in' },
            { transform: 'translate(-50%, -50%) scale(1.2) rotate(8deg)', opacity: 0 },
          ],
          { duration: 460 },
        ).finished
      } else {
        const ring = document.createElement('span')
        ring.className = 'fx-ripple'
        el.append(ring)
        const anims = [
          ring.animate(
            [
              { transform: 'translate(-50%, -50%) scale(0.2)', opacity: 0.9 },
              { transform: 'translate(-50%, -50%) scale(2.4)', opacity: 0 },
            ],
            { duration: 650, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
          ),
        ]
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 + Math.random() * 0.6
          const d = 20 + Math.random() * 14
          const speck = document.createElement('span')
          speck.className = 'fx-speck'
          el.append(speck)
          anims.push(
            speck.animate(
              [
                { transform: 'translate(-50%, -50%) translate(0, 0) scale(1)', opacity: 1 },
                { transform: `translate(-50%, -50%) translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(0.3)`, opacity: 0 },
              ],
              { duration: 560 + Math.random() * 160, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' },
            ),
          )
        }
        done = Promise.all(anims.map((a) => a.finished))
      }
      done.catch(() => {}).finally(() => el.remove())
    }

    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' && e.pointerType !== 'pen') return
      if (layer.current) layer.current.dataset.down = ''
      if (!reduced) spawn(e.clientX, e.clientY)
    }
    const onUp = () => layer.current?.removeAttribute('data-down')

    const loop = (now: number) => {
      // time-based follow: same feel at 60 Hz, 144 Hz or a throttled tab
      const dt = Math.min((now - last) / 1000, 0.25)
      last = now
      const ease = reduced ? 1 : 1 - Math.exp(-14 * dt)
      rx += (pointer.x - rx) * ease
      ry += (pointer.y - ry) * ease
      const visible = pointer.active ? '1' : '0'
      if (dot.current) {
        dot.current.style.transform = `translate3d(${pointer.x}px, ${pointer.y}px, 0)`
        dot.current.style.opacity = visible
      }
      if (follow.current) {
        follow.current.style.transform = `translate3d(${rx}px, ${ry}px, 0)`
        follow.current.style.opacity = visible
      }
      if (sat.current && !reduced) {
        const target = mode === 'link' ? SAT_SPEED.link : SAT_SPEED.idle
        speed += (target - speed) * (1 - Math.exp(-5 * dt))
        angle = (angle + speed * dt) % 360
        sat.current.setAttribute('transform', `rotate(${angle.toFixed(1)})`)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    document.addEventListener('pointerover', onOver)
    window.addEventListener('pointerdown', onDown)
    window.addEventListener('pointerup', onUp)
    return () => {
      root.classList.remove('cursor-on')
      cancelAnimationFrame(raf)
      document.removeEventListener('pointerover', onOver)
      window.removeEventListener('pointerdown', onDown)
      window.removeEventListener('pointerup', onUp)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div ref={layer} aria-hidden="true" data-mode="" data-style={comic ? 'comic' : 'space'} className="cursor-layer pointer-events-none fixed inset-0 z-[90]">
      <div ref={fx} className="absolute inset-0" />
      <div ref={follow} className="absolute top-0 left-0 opacity-0 transition-opacity duration-300">
        <div className="cursor-shape">
          <span className="cursor-lens" />
          {comic ? (
            <svg viewBox="-18 -18 36 36" className="cursor-svg">
              <g className="c-brackets">
                {[
                  [1, 1],
                  [-1, 1],
                  [-1, -1],
                  [1, -1],
                ].map(([sx, sy]) => (
                  <g key={`${sx}${sy}`} transform={`scale(${sx} ${sy})`}>
                    <path d="M 15 7 V 15 H 7" className="c-bracket-ink" />
                    <path d="M 15 7 V 15 H 7" className="c-bracket" />
                  </g>
                ))}
              </g>
            </svg>
          ) : (
            <svg viewBox="-18 -18 36 36" className="cursor-svg">
              <circle r="13" className="c-orbit" />
              <g ref={sat} transform="rotate(-40)">
                <circle cx="13" r="2.4" className="c-sat" />
              </g>
            </svg>
          )}
        </div>
        <span ref={label} className="cursor-label" />
      </div>
      <div ref={dot} className="cursor-dot absolute top-0 left-0 opacity-0" />
    </div>
  )
}
