import { useEffect, useRef, type CSSProperties } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Lock, X } from 'lucide-react'
import { findProject, projects } from '../../data/projects'
import { closeProject, switchProject, syncProjectFromUrl } from '../../lib/projectNav'
import { goToSection, lockScroll } from '../../lib/scroll'
import { useUniverse } from '../../store/universe'
import { GithubIcon } from '../../components/ui/Icons'
import { MagneticButton } from '../../components/ui/MagneticButton'
import { ProjectArt } from './ProjectArt'

const ease = [0.16, 1, 0.3, 1] as const
const openable = projects.filter((p) => !p.placeholder)

/** Full-screen case study. Shares a layoutId with its card, so the window expands out of the gallery. */
export function ProjectDetail() {
  const slug = useUniverse((s) => s.openProject)
  const phase = useUniverse((s) => s.phase)
  const project = findProject(slug)
  const dialog = useRef<HTMLDivElement>(null)
  const closeBtn = useRef<HTMLButtonElement>(null)
  const origin = useRef<string | null>(null)
  const slugRef = useRef(slug)
  slugRef.current = slug
  if (project && !origin.current) origin.current = project.slug

  // deep links + Back button
  useEffect(() => {
    if (phase !== 'ready') return
    syncProjectFromUrl()
    window.addEventListener('popstate', syncProjectFromUrl)
    return () => window.removeEventListener('popstate', syncProjectFromUrl)
  }, [phase])

  const isOpen = !!project
  useEffect(() => {
    if (!isOpen) return
    const previous = document.activeElement as HTMLElement | null
    lockScroll(true)
    requestAnimationFrame(() => closeBtn.current?.focus({ preventScroll: true }))

    const step = (dir: 1 | -1) => {
      const i = openable.findIndex((p) => p.slug === slugRef.current)
      const next = openable[(i + dir + openable.length) % openable.length]
      switchProject(next.slug)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        closeProject()
      } else if (e.key === 'ArrowRight') step(1)
      else if (e.key === 'ArrowLeft') step(-1)
      else if (e.key === 'Tab' && dialog.current) {
        const f = dialog.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])')
        if (f.length === 0) return
        const first = f[0]
        const last = f[f.length - 1]
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault()
          last.focus()
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault()
          first.focus()
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lockScroll(false)
      previous?.focus({ preventScroll: true })
    }
  }, [isOpen])

  const i = project ? openable.findIndex((p) => p.slug === project.slug) : 0
  const prev = openable[(i - 1 + openable.length) % openable.length]
  const next = openable[(i + 1) % openable.length]

  return (
    <AnimatePresence onExitComplete={() => (origin.current = null)}>
      {project && (
        <div className="fixed inset-0 z-[60]" key="project-detail">
          <m.div
            className="absolute inset-0 bg-void/70 backdrop-blur-md"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5 }}
            onClick={closeProject}
          />
          <m.div
            ref={dialog}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pd-title"
            layoutId={`project-${origin.current ?? project.slug}`}
            transition={{ duration: 0.7, ease }}
            className="glass-strong holo-edge absolute inset-2 overflow-hidden rounded-[28px] md:inset-5 lg:inset-x-[7vw] lg:inset-y-6"
            style={{ '--accent': project.accent } as CSSProperties}
          >
            <div data-lenis-prevent className="h-full overflow-y-auto overscroll-contain">
              <div className="sticky top-0 z-10 flex items-center justify-between gap-4 border-b border-white/[0.07] bg-ink/80 px-5 py-3 backdrop-blur-xl md:px-8">
                <p className="truncate font-mono text-[11px] tracking-[0.16em] text-muted uppercase">
                  ~/work/<span className="accent-text">{project.slug}</span>
                </p>
                <button
                  ref={closeBtn}
                  type="button"
                  onClick={closeProject}
                  aria-label="Close case study"
                  className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/12 text-fg transition-colors hover:border-white/30"
                >
                  <X size={18} />
                </button>
              </div>

              <AnimatePresence mode="wait">
                <m.div
                  key={project.slug}
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.7, ease, delay: 0.15 } }}
                  exit={{ opacity: 0, y: -16, transition: { duration: 0.25 } }}
                  className="px-5 pt-8 pb-12 md:px-10 md:pt-12"
                >
                  <p className="accent-text font-mono text-[11px] tracking-[0.18em] uppercase">
                    {project.kind === 'client' ? 'Client work' : 'Independent build'} · {project.subtitle}
                  </p>
                  <h2
                    id="pd-title"
                    className="mt-3 font-display text-[clamp(2.8rem,8vw,7rem)] leading-[0.9] font-bold tracking-[-0.045em]"
                  >
                    {project.title}
                  </h2>
                  <p className="mt-4 font-serif text-[clamp(1.4rem,2.6vw,2.2rem)] text-fg/90 italic">{project.tagline}</p>

                  <div
                    className="relative mt-10 aspect-[16/9] overflow-hidden rounded-3xl border border-white/10"
                    style={{ boxShadow: `0 60px 140px -60px ${project.accent}` }}
                  >
                    {project.image ? (
                      <img src={project.image} alt={`${project.title} screenshot`} className="h-full w-full object-cover" />
                    ) : (
                      <ProjectArt art={project.art} accent={project.accent} title={project.title} />
                    )}
                    <div aria-hidden="true" className="scanlines pointer-events-none absolute inset-0 opacity-40" />
                  </div>

                  <div className="mt-12 grid gap-12 lg:grid-cols-12">
                    <div className="lg:col-span-7">
                      <h3 className="eyebrow">The story</h3>
                      {project.description.map((d) => (
                        <p key={d} className="mt-4 text-[1.1rem] leading-relaxed text-fg/90">
                          {d}
                        </p>
                      ))}
                      {project.features.length > 0 && (
                        <>
                          <h3 className="eyebrow mt-10">Key features</h3>
                          <ul className="mt-4 space-y-3">
                            {project.features.map((f) => (
                              <li key={f} className="flex gap-3 text-fg/90">
                                <span
                                  className="accent-text mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full"
                                  style={{ background: `${project.accent}22` }}
                                >
                                  <Check size={12} aria-hidden="true" />
                                </span>
                                {f}
                              </li>
                            ))}
                          </ul>
                        </>
                      )}
                    </div>

                    <aside className="space-y-8 lg:col-span-5">
                      <div>
                        <h3 className="eyebrow">Context</h3>
                        <p className="mt-3 text-fg">{project.context}</p>
                      </div>
                      <div>
                        <h3 className="eyebrow">Built with</h3>
                        <ul className="mt-3 flex flex-wrap gap-2">
                          {project.stack.map((t) => (
                            <li key={t} className="rounded-full border border-white/12 bg-white/[0.05] px-3 py-1 text-[13px] text-fg/90">
                              {t}
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="eyebrow">Links</h3>
                        {project.links.live || project.links.github ? (
                          <div className="mt-4 flex flex-wrap gap-3">
                            {project.links.live && (
                              <MagneticButton href={project.links.live} external icon={<ArrowUpRight size={16} aria-hidden="true" />}>
                                {/* a client's link is their real product site, not a demo */}
                                {project.kind === 'client' ? 'Visit site' : 'Live demo'}
                              </MagneticButton>
                            )}
                            {project.links.github && (
                              <MagneticButton
                                variant="ghost"
                                href={project.links.github}
                                external
                                icon={<GithubIcon size={16} />}
                              >
                                View on GitHub
                              </MagneticButton>
                            )}
                          </div>
                        ) : (
                          <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-4">
                            <p className="flex items-center gap-2 text-fg">
                              <Lock size={14} aria-hidden="true" className="text-muted" />
                              {project.kind === 'client' ? 'Private client codebase' : 'Not public yet'}
                            </p>
                            <p className="mt-1.5 text-sm text-muted">
                              {project.kind === 'client'
                                ? 'No public demo or repo, but I’m happy to walk you through the work on a call.'
                                : 'There’s no public demo yet, but I’m happy to walk you through it on a call.'}
                            </p>
                            <button
                              type="button"
                              onClick={() => {
                                closeProject()
                                window.setTimeout(() => goToSection('contact'), 450)
                              }}
                              className="mt-3 text-sm text-cyan underline decoration-cyan/40 underline-offset-4 hover:decoration-cyan"
                            >
                              Ask me about it
                            </button>
                          </div>
                        )}
                      </div>
                    </aside>
                  </div>

                  <nav aria-label="More projects" className="mt-16 flex items-center justify-between gap-4 border-t border-white/[0.07] pt-6">
                    <button
                      type="button"
                      onClick={() => switchProject(prev.slug)}
                      className="group flex items-center gap-3 text-left text-muted transition-colors hover:text-fg"
                    >
                      <ArrowLeft size={18} aria-hidden="true" className="transition-transform group-hover:-translate-x-1" />
                      <span>
                        <span className="block font-mono text-[10px] tracking-[0.16em] uppercase">Previous</span>
                        {prev.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => switchProject(next.slug)}
                      className="group flex items-center gap-3 text-right text-muted transition-colors hover:text-fg"
                    >
                      <span>
                        <span className="block font-mono text-[10px] tracking-[0.16em] uppercase">Next</span>
                        {next.title}
                      </span>
                      <ArrowRight size={18} aria-hidden="true" className="transition-transform group-hover:translate-x-1" />
                    </button>
                  </nav>
                </m.div>
              </AnimatePresence>
            </div>
          </m.div>
        </div>
      )}
    </AnimatePresence>
  )
}
