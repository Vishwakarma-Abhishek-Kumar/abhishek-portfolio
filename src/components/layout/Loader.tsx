import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { profile } from '../../data/profile'
import { prefersReducedMotion } from '../../lib/env'
import { lockScroll, ScrollTrigger } from '../../lib/scroll'
import { useUniverse } from '../../store/universe'

const STATUS = ['Igniting stars', 'Condensing the core', 'Calibrating gravity', 'Opening the universe']
const R = 58
const C = 2 * Math.PI * R

/**
 * Progress is real, not a fake timer: fonts → 3D chunk downloaded → first frame rendered.
 * A minimum duration keeps the intro from flashing; a hard cap keeps slow devices from waiting.
 */
export function Loader() {
  const phase = useUniverse((s) => s.phase)
  const countRef = useRef<HTMLSpanElement>(null)
  const arcRef = useRef<SVGCircleElement>(null)
  const dotRef = useRef<SVGGElement>(null)
  const [status, setStatus] = useState(0)

  useEffect(() => {
    history.scrollRestoration = 'manual'
    window.scrollTo(0, 0)
    lockScroll(true)
    const reduced = prefersReducedMotion()
    const MIN = reduced ? 400 : 1400
    const MAX = 7000
    const start = performance.now()
    let fontsReady = false
    void document.fonts?.ready.then(() => {
      fontsReady = true
    })
    let shown = 0
    let lastStatus = 0
    let raf = 0
    let last = start

    const loop = () => {
      const s = useUniverse.getState()
      const now = performance.now()
      const dt = Math.min((now - last) / 1000, 0.25)
      last = now
      const elapsed = now - start
      const threeD = s.renderMode === '3d'
      const sceneOk = !threeD || s.sceneLoaded
      const frameOk = !threeD || s.firstFrame
      let goal = 0.08 + (fontsReady ? 0.27 : 0) + (sceneOk ? 0.35 : 0) + (frameOk ? 0.3 : 0)
      goal = Math.min(goal, 0.12 + Math.min(1, elapsed / MIN) * 0.88)
      if (elapsed > MAX) goal = 1
      // time-based easing, so a slow frame rate can't stall the counter
      shown += (goal - shown) * (1 - Math.exp(-dt * (reduced ? 30 : 4.5)))
      if (goal - shown < 0.003) shown = goal

      if (countRef.current) countRef.current.textContent = String(Math.round(shown * 100)).padStart(3, '0')
      if (arcRef.current) arcRef.current.style.strokeDashoffset = String(C * (1 - shown))
      if (dotRef.current) dotRef.current.style.transform = `rotate(${shown * 360}deg)`
      const st = Math.min(STATUS.length - 1, Math.floor(shown * STATUS.length))
      if (st !== lastStatus) {
        lastStatus = st
        setStatus(st)
      }
      if (shown >= 0.999) {
        useUniverse.getState().setPhase('intro')
        return
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [])

  const onExitComplete = () => {
    lockScroll(false)
    useUniverse.getState().setPhase('ready')
    ScrollTrigger.refresh()
  }

  return (
    <AnimatePresence onExitComplete={onExitComplete}>
      {phase === 'loading' && (
        <m.div
          key="loader"
          role="status"
          aria-live="polite"
          aria-label="Loading portfolio"
          className="fixed inset-0 z-[80] flex flex-col justify-between bg-void p-6 md:p-10"
          style={{
            WebkitMaskImage: 'radial-gradient(circle at 50% 50%, transparent var(--hole), #000 calc(var(--hole) + 2%))',
            maskImage: 'radial-gradient(circle at 50% 50%, transparent var(--hole), #000 calc(var(--hole) + 2%))',
          }}
          initial={{ '--hole': '0%' } as never}
          exit={{ '--hole': '150%', transition: { duration: 1.2, ease: [0.83, 0, 0.17, 1] } } as never}
        >
          <div className="eyebrow flex items-start justify-between">
            <span>The Developer Universe</span>
            <span className="hidden sm:block">{profile.coordinates}</span>
          </div>

          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <svg width="168" height="168" viewBox="0 0 140 140" aria-hidden="true">
              <defs>
                <linearGradient id="ld-g" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0" stopColor="#a259ff" />
                  <stop offset="1" stopColor="#2de2f0" />
                </linearGradient>
              </defs>
              <circle cx="70" cy="70" r={R} fill="none" stroke="var(--color-white)" strokeOpacity="0.1" strokeWidth="1" />
              <circle
                ref={arcRef}
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke="url(#ld-g)"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeDasharray={C}
                strokeDashoffset={C}
                transform="rotate(-90 70 70)"
              />
              <g ref={dotRef} style={{ transformOrigin: '70px 70px' }}>
                <circle cx="70" cy={70 - R} r="3" fill="#2de2f0" />
                <circle cx="70" cy={70 - R} r="7" fill="#2de2f0" opacity="0.2" />
              </g>
              <circle cx="70" cy="70" r="16" fill="url(#ld-g)" opacity="0.9">
                <animate attributeName="r" values="15;17;15" dur="2.4s" repeatCount="indefinite" />
              </circle>
            </svg>
          </div>

          <div className="flex items-end justify-between gap-6">
            <span
              ref={countRef}
              className="font-display text-[clamp(4.5rem,16vw,12rem)] leading-[0.8] font-bold tracking-[-0.05em] text-fg tabular-nums"
            >
              000
            </span>
            <div className="pb-2 text-right">
              <p className="eyebrow text-cyan">
                {STATUS[status]}
                <span className="animate-blink">_</span>
              </p>
              <p className="mt-2 font-mono text-[11px] tracking-[0.18em] text-dim uppercase">{profile.name}</p>
            </div>
          </div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
