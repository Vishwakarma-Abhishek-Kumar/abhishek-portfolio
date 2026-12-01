import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { X } from 'lucide-react'
import { outerSkills, signalCopy, skills, type Skill } from '../data/skills'
import { useCoreAnchor } from '../hooks/useCoreAnchor'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { prefersReducedMotion } from '../lib/env'
import { sound } from '../lib/sound'
import { useUniverse } from '../store/universe'
import { BrandIcon } from '../components/ui/Icons'
import { SectionHeader, serif } from '../components/ui/SectionHeader'

const ease = [0.16, 1, 0.3, 1] as const

/** Night: brand colours lifted for a dark sky. Paper: true brand colours, nudged toward ink for contrast. */
function useIconColor() {
  const theme = useUniverse((s) => s.theme)
  return (s: Skill) => (theme === 'light' ? `color-mix(in oklab, #${s.icon.hex} 78%, #16132b)` : s.color)
}

const inner = skills.filter((s) => s.ring === 'inner')
const outer = skills.filter((s) => s.ring === 'outer')

interface OrbitProps {
  selected: string | null
  onSelect: (id: string | null) => void
}

/**
 * The orbital system is plain DOM laid over the WebGL energy core, so every planet is a real,
 * focusable button. A rAF loop writes transforms directly (no React re-renders per frame).
 */
function SkillOrbit({ selected, onSelect }: OrbitProps) {
  const isDesktop = useIsDesktop()
  const iconColor = useIconColor()
  const wrap = useRef<HTMLDivElement>(null)
  const items = useRef<Record<string, HTMLButtonElement | null>>({})
  const anchor = useCoreAnchor('skills')
  const state = useRef({ hover: false, focus: false, visible: false, speed: 1, tIn: 0, tOut: 0 })
  const tilt = isDesktop ? 64 : 58
  const squash = Math.cos((tilt * Math.PI) / 180)

  useEffect(() => {
    const el = wrap.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => (state.current.visible = e.isIntersecting), { rootMargin: '10% 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useLayoutEffect(() => {
    const reduced = prefersReducedMotion()
    let raf = 0
    let last = performance.now()
    const place = () => {
      const el = wrap.current
      if (!el) return
      const W = el.clientWidth
      const H = el.clientHeight
      const s = state.current
      const coreR = W * 0.12
      const rings: [Skill[], number, number][] = [
        [inner, W * 0.29, s.tIn],
        [outer, W * 0.45, s.tOut],
      ]
      for (const [list, R, t] of rings) {
        list.forEach((skill, i) => {
          const node = items.current[skill.id]
          if (!node) return
          const a = (i / list.length) * Math.PI * 2 + t + (list === outer ? 0.4 : 0)
          const x = Math.cos(a) * R
          const y = Math.sin(a) * R * squash
          const depth = (Math.sin(a) + 1) / 2
          const behindCore = depth < 0.5 && Math.abs(x) < coreR * 1.25
          const scale = 0.74 + depth * 0.36
          node.style.transform = `translate3d(${W / 2 + x}px, ${H / 2 + y}px, 0) translate(-50%, -50%) scale(${scale})`
          node.style.opacity = String((0.42 + depth * 0.58) * (behindCore ? 0.35 : 1))
          node.style.zIndex = String(Math.round(depth * 100))
        })
      }
    }
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      const s = state.current
      if (s.visible || s.speed > 0.001) {
        const paused = s.hover || s.focus || selected !== null
        s.speed += ((paused ? 0 : 1) - s.speed) * 0.06
        if (!reduced) {
          s.tIn += dt * 0.15 * s.speed
          s.tOut -= dt * 0.09 * s.speed
        }
        place()
      }
      raf = requestAnimationFrame(loop)
    }
    place()
    raf = requestAnimationFrame(loop)
    const ro = new ResizeObserver(place)
    if (wrap.current) ro.observe(wrap.current)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
    }
  }, [selected, squash])

  return (
    <div
      ref={wrap}
      className="relative mx-auto aspect-[1/0.78] w-full max-w-[760px] sm:aspect-[1/0.66]"
      onPointerEnter={() => (state.current.hover = true)}
      onPointerLeave={() => (state.current.hover = false)}
    >
      {/* Orbit rings + the slowly turning ring of everything else on the resume, in the same 3D plane */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ perspective: '2400px' }}>
        <div
          className="absolute top-1/2 left-0 aspect-square w-full -translate-y-1/2"
          style={{ transform: `rotateX(${tilt}deg)` }}
        >
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full overflow-visible">
            <circle cx="50" cy="50" r="29" fill="none" className="orbit-ring" strokeWidth="0.25" />
            <circle cx="50" cy="50" r="45" fill="none" className="orbit-ring" strokeWidth="0.25" />
          </svg>
          <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full animate-spin-slow overflow-visible">
            <defs>
              <path id="dust-ring" d="M50,50 m-49.5,0 a49.5,49.5 0 1,1 99,0 a49.5,49.5 0 1,1 -99,0" />
            </defs>
            <text className="fill-white/35 font-mono" fontSize="2.1" letterSpacing="0.3">
              <textPath href="#dust-ring" textLength="308" lengthAdjust="spacing">
                {outerSkills.join('  ·  ').toUpperCase() + '  ·  '}
              </textPath>
            </text>
          </svg>
        </div>
      </div>

      <div ref={anchor} aria-hidden="true" className="absolute top-1/2 left-1/2 aspect-square w-[24%] -translate-x-1/2 -translate-y-1/2" />

      <ul aria-label="Technologies" className="absolute inset-0">
        {skills.map((s) => {
          const active = selected === s.id
          return (
            <li key={s.id} className="contents">
              <button
                ref={(el) => {
                  items.current[s.id] = el
                }}
                type="button"
                aria-pressed={active}
                aria-label={`${s.name}: show details`}
                onClick={() => onSelect(active ? null : s.id)}
                onFocus={() => (state.current.focus = true)}
                onBlur={() => (state.current.focus = false)}
                onPointerEnter={() => sound.tick()}
                className="group absolute top-0 left-0 will-change-transform"
              >
                <span
                  className={`relative grid h-12 w-12 place-items-center border backdrop-blur-md transition-[box-shadow,background-color,border-color] duration-300 sm:h-[60px] sm:w-[60px] ${s.ring === 'inner' ? 'rounded-2xl' : 'rounded-full'} ${active ? 'bg-white/[0.12]' : 'bg-ink/70 group-hover:bg-white/[0.08]'}`}
                  style={{
                    borderColor: active ? s.color : `${s.color}40`,
                    boxShadow: active
                      ? `0 0 0 1px ${s.color}, 0 0 40px -4px ${s.color}`
                      : `0 0 26px -10px ${s.color}`,
                  }}
                >
                  <BrandIcon icon={s.icon} color={iconColor(s)} size={24} className="sm:h-[28px] sm:w-[28px]" />
                </span>
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-full left-1/2 mt-2 -translate-x-1/2 rounded-full border border-white/10 bg-void/85 px-2.5 py-1 font-mono text-[10px] tracking-[0.14em] whitespace-nowrap text-fg uppercase opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-focus-visible:opacity-100"
                >
                  {s.name}
                </span>
              </button>
            </li>
          )
        })}
      </ul>

      <ul className="sr-only" aria-label="Also on my resume">
        {outerSkills.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </div>
  )
}

function SkillPanel({ skill, onClose }: { skill: Skill | null; onClose: () => void }) {
  const iconColor = useIconColor()
  return (
    <div aria-live="polite" className="glass relative min-h-[300px] overflow-hidden rounded-[28px] p-7">
      <AnimatePresence mode="wait" initial={false}>
        {skill ? (
          <m.div
            key={skill.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.45, ease }}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full opacity-30 blur-3xl"
              style={{ background: skill.color }}
            />
            <div className="flex items-start justify-between gap-4">
              <span
                className="grid h-16 w-16 place-items-center rounded-2xl border bg-ink/80"
                style={{ borderColor: `${skill.color}55`, boxShadow: `0 0 40px -12px ${skill.color}` }}
              >
                <BrandIcon icon={skill.icon} color={iconColor(skill)} size={32} />
              </span>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close details"
                className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-muted transition-colors hover:text-fg"
              >
                <X size={16} />
              </button>
            </div>
            <h3 className="mt-6 font-display text-3xl font-bold tracking-[-0.02em]">{skill.name}</h3>
            <p className="mt-2 flex flex-wrap items-center gap-2 font-mono text-[10.5px] tracking-[0.16em] uppercase">
              <span className="text-muted">{skill.category}</span>
              <span aria-hidden="true" className="text-dim">
                /
              </span>
              <span className="accent-text" style={{ '--accent': skill.color } as CSSProperties}>
                {skill.signal}
              </span>
            </p>
            <p className="mt-4 leading-relaxed text-fg/90">{skill.blurb}</p>
            <p className="mt-6 font-mono text-[10.5px] tracking-[0.16em] text-dim uppercase">Used in</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {skill.usedIn.map((u) => (
                <li key={u} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[12.5px] text-fg/90">
                  {u}
                </li>
              ))}
            </ul>
          </m.div>
        ) : (
          <m.div
            key="empty"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          >
            <p className="eyebrow text-cyan">Inspector</p>
            <p className="mt-4 font-display text-2xl leading-tight font-bold tracking-[-0.02em]">
              Pick any orbiting technology to inspect it.
            </p>
            <p className="mt-3 text-sm leading-relaxed text-muted">
              Hover to read its name. Click, or tab to it and press Enter, for the details.
            </p>
            <dl className="mt-8 space-y-3">
              {(Object.keys(signalCopy) as (keyof typeof signalCopy)[]).map((k) => (
                <div key={k} className="flex items-baseline gap-3 text-sm">
                  <dt className="w-24 font-mono text-[10.5px] tracking-[0.16em] text-fg uppercase">{k}</dt>
                  <dd className="text-muted">{signalCopy[k]}</dd>
                </div>
              ))}
            </dl>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}

export function Skills() {
  const [selected, setSelected] = useState<string | null>(null)
  const skill = skills.find((s) => s.id === selected) ?? null

  useEffect(() => {
    if (!selected) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  const close = () => {
    const id = selected
    setSelected(null)
    if (id) document.querySelector<HTMLButtonElement>(`[aria-label="${skills.find((s) => s.id === id)?.name}: show details"]`)?.focus()
  }

  return (
    <section
      id="skills"
      data-section="skills"
      aria-labelledby="skills-title"
      tabIndex={-1}
      className="relative overflow-x-clip py-28 outline-none md:py-40"
    >
      <div className="mx-auto max-w-[1440px] px-5 md:px-10">
        <SectionHeader
          index="02"
          eyebrow="Skills"
          id="skills-title"
          title={[{ text: 'My technical' }, { text: 'arsenal.', className: serif }]}
        >
          <p className="mt-6 max-w-[52ch] text-muted">
            Eleven tools in orbit around one core. The inner ring is what I use every day; the outer ring is what I ship
            with. Everything else on my resume drifts along the edge.
          </p>
        </SectionHeader>

        <div className="mt-10 grid items-center gap-10 lg:mt-6 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <SkillOrbit selected={selected} onSelect={(id) => setSelected(id)} />
          </div>
          <div className="lg:col-span-4">
            <SkillPanel skill={skill} onClose={close} />
          </div>
        </div>
      </div>
    </section>
  )
}
