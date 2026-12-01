import { useState, type CSSProperties, type PointerEvent } from 'react'
import { m, useMotionTemplate, useMotionValue, useSpring } from 'framer-motion'
import { ArrowUpRight, Lock } from 'lucide-react'
import type { Project } from '../../data/projects'
import { useFinePointer } from '../../hooks/useMediaQuery'
import { prefersReducedMotion } from '../../lib/env'
import { openProject } from '../../lib/projectNav'
import { sound } from '../../lib/sound'
import { ProjectArt } from './ProjectArt'

interface Props {
  project: Project
  index: number
  total: number
  onHover: (p: Project | null) => void
}

const ease = [0.16, 1, 0.3, 1] as const

/** A floating holographic window: tilts toward the pointer, glare follows it, details slide up. */
export function ProjectCard({ project, index, total, onHover }: Props) {
  const fine = useFinePointer()
  const interactive = fine && !prefersReducedMotion()
  const [hover, setHover] = useState(false)
  const rx = useMotionValue(0)
  const ry = useMotionValue(0)
  const srx = useSpring(rx, { stiffness: 150, damping: 18 })
  const sry = useSpring(ry, { stiffness: 150, damping: 18 })
  const gx = useMotionValue(50)
  const gy = useMotionValue(30)
  const glare = useMotionTemplate`radial-gradient(500px circle at ${gx}% ${gy}%, rgba(255,255,255,0.13), transparent 45%)`
  const n = String(index + 1).padStart(2, '0')
  const showInfo = hover || !fine

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (!interactive) return
    const r = e.currentTarget.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    ry.set((px - 0.5) * 10)
    rx.set(-(py - 0.5) * 8)
    gx.set(px * 100)
    gy.set(py * 100)
  }
  const onEnter = () => {
    setHover(true)
    onHover(project)
    sound.tick()
  }
  const onLeave = () => {
    setHover(false)
    onHover(null)
    rx.set(0)
    ry.set(0)
  }

  return (
    <m.article
      layout
      layoutId={project.placeholder ? undefined : `project-${project.slug}`}
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.3 } }}
      viewport={{ once: true, margin: '0px 0px -10% 0px' }}
      transition={{ duration: 1, ease }}
      onPointerMove={onMove}
      onPointerEnter={onEnter}
      onPointerLeave={onLeave}
      className="relative"
      style={{ '--accent': project.accent, borderRadius: 28 } as CSSProperties}
    >
      <m.div
        style={{
          rotateX: srx,
          rotateY: sry,
          transformPerspective: 1200,
          boxShadow: hover ? `0 50px 120px -40px ${project.accent}77, var(--card-shadow)` : 'var(--card-shadow)',
        }}
        className="holo-edge glass relative overflow-hidden rounded-[28px] transition-shadow duration-500"
      >
        {/* window chrome */}
        <div className="flex items-center justify-between border-b border-white/[0.07] px-5 py-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            <span className="h-2.5 w-2.5 rounded-full" style={{ background: project.accent }} />
          </div>
          <span className="truncate px-3 font-mono text-[10.5px] tracking-[0.14em] text-dim">~/work/{project.slug}</span>
          <span className="font-mono text-[10.5px] tracking-[0.14em] text-dim">
            {n}/{String(total).padStart(2, '0')}
          </span>
        </div>

        {/* preview */}
        <div className="relative aspect-[16/10] overflow-hidden">
          <m.div
            className="absolute inset-0"
            animate={{ scale: hover ? 1.06 : 1 }}
            transition={{ duration: 1.2, ease }}
          >
            {project.image ? (
              <img src={project.image} alt={`${project.title} screenshot`} className="h-full w-full object-cover" loading="lazy" />
            ) : (
              <ProjectArt art={project.art} accent={project.accent} title={project.title} />
            )}
          </m.div>
          <div aria-hidden="true" className="scanlines pointer-events-none absolute inset-0 opacity-50" />
          {interactive && <m.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: glare }} />}

          {!project.placeholder && (
            <m.div
              className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-void via-void/85 to-transparent px-6 pt-16 pb-5"
              initial={false}
              animate={{ y: showInfo ? '0%' : '101%', opacity: showInfo ? 1 : 0 }}
              transition={{ duration: 0.6, ease }}
            >
              <p className="max-w-[56ch] text-[0.95rem] leading-relaxed text-fg/90">{project.description[0]}</p>
              <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Tech stack">
                {project.stack.map((t) => (
                  <li key={t} className="rounded-full border border-white/12 bg-white/[0.06] px-2.5 py-0.5 font-mono text-[10.5px] tracking-[0.06em] text-fg/85">
                    {t}
                  </li>
                ))}
              </ul>
            </m.div>
          )}
        </div>

        {/* title row */}
        <div className="flex items-end justify-between gap-4 px-6 pt-5 pb-6">
          <div className="min-w-0">
            <p className="accent-text font-mono text-[10.5px] tracking-[0.16em] uppercase">
              {project.kind === 'client' ? 'Client work' : 'Independent'} · {project.subtitle}
            </p>
            <h3 className="mt-2 font-display text-[clamp(1.7rem,3vw,2.5rem)] leading-none font-bold tracking-[-0.03em]">
              {project.title}
            </h3>
            <p className="mt-2 text-muted">{project.tagline}</p>
          </div>
          {project.placeholder ? (
            <span className="shrink-0 rounded-full border border-white/12 px-3 py-1.5 font-mono text-[10.5px] tracking-[0.16em] text-muted uppercase">
              Coming soon
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="grid h-12 w-12 shrink-0 place-items-center rounded-full border border-white/15 transition-[transform,background-color,color] duration-500"
              style={hover ? { background: project.accent, color: '#04030a', transform: 'rotate(45deg)' } : undefined}
            >
              <ArrowUpRight size={20} />
            </span>
          )}
        </div>
        {project.kind === 'client' && !project.placeholder && (
          <span className="absolute top-14 right-4 flex items-center gap-1.5 rounded-full border border-white/10 bg-void/70 px-2.5 py-1 font-mono text-[10px] tracking-[0.12em] text-muted uppercase backdrop-blur">
            <Lock size={11} aria-hidden="true" /> Private codebase
          </span>
        )}
      </m.div>

      {!project.placeholder && (
        <button
          type="button"
          onClick={() => openProject(project.slug)}
          onFocus={onEnter}
          onBlur={onLeave}
          data-cursor="view"
          data-cursor-label="Open"
          aria-label={`Open the ${project.title} case study`}
          className="absolute inset-0 rounded-[28px]"
        />
      )}
    </m.article>
  )
}
