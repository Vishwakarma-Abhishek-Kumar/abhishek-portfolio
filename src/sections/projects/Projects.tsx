import { useRef, useState } from 'react'
import { AnimatePresence, LayoutGroup } from 'framer-motion'
import { projects, type Project, type ProjectKind } from '../../data/projects'
import { useCoreAnchor } from '../../hooks/useCoreAnchor'
import { useIsDesktop } from '../../hooks/useMediaQuery'
import { ScrollTrigger } from '../../lib/scroll'
import { DEFAULT_ACCENT, useUniverse } from '../../store/universe'
import { SectionHeader, serif } from '../../components/ui/SectionHeader'
import { ProjectCard } from './ProjectCard'

type Filter = 'all' | ProjectKind

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'client', label: 'Client' },
  { id: 'personal', label: 'Independent' },
]

export function Projects() {
  const [filter, setFilter] = useState<Filter>('all')
  const section = useRef<HTMLElement>(null)
  const anchor = useCoreAnchor('projects')
  const isDesktop = useIsDesktop()
  const list = projects.filter((p) => filter === 'all' || p.kind === filter)

  // Hovering a project re-lights the section and re-tints the hologram.
  const onHover = (p: Project | null) => {
    const accent = p?.accent ?? DEFAULT_ACCENT
    section.current?.style.setProperty('--glow', accent)
    useUniverse.getState().setAccent(accent)
  }

  return (
    <section
      ref={section}
      id="projects"
      data-section="projects"
      aria-labelledby="projects-title"
      tabIndex={-1}
      className="glow-host relative py-28 outline-none md:py-40"
    >
      <div
        aria-hidden="true"
        className="glow-field pointer-events-none absolute inset-0 -z-10"
      />
      <div className="mx-auto max-w-[1440px] px-5 md:px-10 lg:grid lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-28">
            <SectionHeader
              index="03"
              eyebrow="Selected work"
              id="projects-title"
              size="md"
              title={[{ text: 'My digital' }, { text: 'creations.', className: serif }]}
            >
              <p className="mt-6 max-w-[40ch] text-muted">
                Client platforms I&apos;ve helped build and things I make on my own. Hover a window to preview it, open it
                for the full story.
              </p>
            </SectionHeader>

            <div className="mt-8 flex items-center justify-between gap-4">
            <div role="group" aria-label="Filter projects" className="glass inline-flex rounded-full p-1">
              {FILTERS.map((f) => {
                const count = f.id === 'all' ? projects.length : projects.filter((p) => p.kind === f.id).length
                const active = filter === f.id
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      setFilter(f.id)
                      window.setTimeout(() => ScrollTrigger.refresh(), 750)
                    }}
                    className={`rounded-full px-4 py-2 text-[13px] transition-colors ${active ? 'bg-white/10 text-fg' : 'text-muted hover:text-fg'}`}
                  >
                    {f.label} <span className="font-mono text-[10px] text-cyan/80">{count}</span>
                  </button>
                )
              })}
            </div>
              {/* Phones/tablets: the projector parks beside the filters, clear of the cards (which would cover it) */}
              {!isDesktop && <div ref={anchor} aria-hidden="true" className="aspect-square w-16 shrink-0 sm:w-20" />}
            </div>

            {isDesktop && (
              <div className="mt-10 flex items-center gap-6">
                <div ref={anchor} aria-hidden="true" className="aspect-square w-36 shrink-0" />
                <p className="eyebrow">
                  Fig. 03
                  <br />
                  <span className="text-dim">Hologram projector</span>
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="mt-14 lg:col-span-8 lg:mt-0">
          <LayoutGroup>
            <div className="space-y-10 md:space-y-14">
              <AnimatePresence mode="popLayout">
                {list.map((p, i) => (
                  <ProjectCard key={p.slug} project={p} index={i} total={list.length} onHover={onHover} />
                ))}
              </AnimatePresence>
            </div>
          </LayoutGroup>
        </div>
      </div>
    </section>
  )
}
