import { useEffect, useLayoutEffect, useRef } from 'react'
import { animate, useInView } from 'framer-motion'
import { ArrowUpRight, Trophy } from 'lucide-react'
import { roles } from '../data/experience'
import { profile, yearsSince } from '../data/profile'
import { useCoreAnchor } from '../hooks/useCoreAnchor'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { prefersReducedMotion } from '../lib/env'
import { goToSection, gsap, ScrollTrigger } from '../lib/scroll'
import { SectionHeader, serif } from '../components/ui/SectionHeader'

function Counter({ value, suffix = '', label }: { value: number; suffix?: string; label: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -10% 0px' })

  useEffect(() => {
    if (!inView || !ref.current) return
    if (prefersReducedMotion()) {
      ref.current.textContent = `${value}${suffix}`
      return
    }
    const controls = animate(0, value, {
      duration: 1.9,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        if (ref.current) ref.current.textContent = `${Math.round(v)}${suffix}`
      },
    })
    return () => controls.stop()
  }, [inView, value, suffix])

  return (
    <div className="border-l border-white/10 pl-5">
      <span ref={ref} className="block font-display text-[clamp(2.6rem,4.6vw,4.2rem)] leading-none font-bold tracking-[-0.04em] text-fg tabular-nums" aria-hidden="true">
        0{suffix}
      </span>
      <span className="sr-only">
        {value}
        {suffix}
      </span>
      <span className="mt-2 block font-mono text-[10.5px] tracking-[0.16em] text-muted uppercase">{label}</span>
    </div>
  )
}

/**
 * Desktop: the section pins and the timeline scrolls sideways; the comet rides the progress head.
 * Phones / reduced motion: a vertical timeline with the same head travelling down the line.
 */
export function Experience() {
  const isDesktop = useIsDesktop()
  const horizontal = isDesktop && !prefersReducedMotion()
  const section = useRef<HTMLElement>(null)
  const pin = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const head = useCoreAnchor('experience')
  const years = yearsSince(profile.careerStart)

  useLayoutEffect(() => {
    const trackEl = track.current
    const pinEl = pin.current
    if (!trackEl || !pinEl) return
    const nodes = Array.from(trackEl.querySelectorAll<HTMLElement>('[data-node]'))
    // node centre in track coordinates (rect deltas, so the track's own transform cancels out)
    const nodeAt = (n: HTMLElement, axis: 'x' | 'y') => {
      const nr = n.getBoundingClientRect()
      const tr = trackEl.getBoundingClientRect()
      return axis === 'x' ? nr.left + nr.width / 2 - tr.left : nr.top + nr.height / 2 - tr.top
    }
    const setActive = (pos: number, axis: 'x' | 'y') => {
      for (const n of nodes) {
        n.closest<HTMLElement>('[data-milestone]')?.toggleAttribute('data-active', pos >= nodeAt(n, axis) - 6)
      }
    }

    const ctx = gsap.context(() => {
      if (horizontal) {
        const distance = () => Math.max(0, trackEl.scrollWidth - window.innerWidth)
        const startX = nodes[0] ? nodeAt(nodes[0], 'x') : 0
        trackEl.style.setProperty('--head', `${startX}px`)
        gsap.to(trackEl, {
          x: () => -distance(),
          ease: 'none',
          scrollTrigger: {
            trigger: pinEl,
            start: 'top top',
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              // the head glides from the first milestone to ~72% across the screen while the track slides
              const first = nodes[0] ? nodeAt(nodes[0], 'x') : 0
              const headX = first + self.progress * (distance() + window.innerWidth * 0.72 - first)
              trackEl.style.setProperty('--head', `${headX}px`)
              setActive(headX, 'x')
            },
          },
        })
      } else {
        ScrollTrigger.create({
          trigger: trackEl,
          start: 'top 62%',
          end: 'bottom 62%',
          scrub: true,
          onUpdate: (self) => {
            const y = self.progress * trackEl.offsetHeight
            trackEl.style.setProperty('--head', `${y}px`)
            setActive(y, 'y')
          },
        })
      }
    }, section)
    return () => ctx.revert()
  }, [horizontal])

  return (
    <section
      ref={section}
      id="experience"
      data-section="experience"
      aria-labelledby="experience-title"
      tabIndex={-1}
      className="relative outline-none"
    >
      <div
        ref={pin}
        className={`relative flex flex-col justify-center overflow-hidden ${horizontal ? 'h-[100svh] min-h-[660px]' : 'py-28 md:py-40'}`}
      >
        <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-10 px-5 md:px-10 lg:flex-row lg:items-end lg:justify-between">
          <SectionHeader
            index="04"
            eyebrow="Experience"
            id="experience-title"
            size="md"
            title={[{ text: 'My developer' }, { text: 'journey.', className: serif }]}
          />
          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:gap-x-10">
            <Counter value={years} suffix="+" label="Years shipping UI" />
            <Counter value={profile.featuredProjects} suffix="+" label="Projects featured" />
            <Counter value={profile.roleCount} label="Roles so far" />
            <Counter value={profile.publicRepos} suffix="+" label="Public repos" />
          </div>
        </div>

        <div
          ref={track}
          className={`relative mt-14 ${horizontal ? 'flex w-max items-start gap-0 pr-[28vw] pl-[max(2.5rem,calc((100vw-1440px)/2+2.5rem))] lg:mt-20' : 'mx-5 flex flex-col gap-14 pl-12 md:mx-10'}`}
          style={{ ['--head' as string]: '0px' }}
        >
          {/* the line, its glowing fill, and the head the comet rides */}
          {horizontal ? (
            <>
              <span aria-hidden="true" className="absolute top-[34px] right-0 left-0 h-px bg-white/10" />
              <span
                aria-hidden="true"
                className="absolute top-[34px] left-0 h-[2px] -translate-y-1/2 bg-gradient-to-r from-violet/0 via-violet to-cyan shadow-[0_0_14px_rgba(45,226,240,0.7)]"
                style={{ width: 'var(--head)' }}
              />
              <span
                ref={head}
                aria-hidden="true"
                className="absolute top-[34px] h-10 w-10 -translate-x-1/2 -translate-y-1/2"
                style={{ left: 'var(--head)' }}
              />
            </>
          ) : (
            <>
              <span aria-hidden="true" className="absolute top-0 bottom-0 left-[15px] w-px bg-white/10" />
              <span
                aria-hidden="true"
                className="absolute top-0 left-[15px] w-[2px] -translate-x-1/2 bg-gradient-to-b from-violet/0 via-violet to-cyan shadow-[0_0_14px_rgba(45,226,240,0.7)]"
                style={{ height: 'var(--head)' }}
              />
              <span
                ref={head}
                aria-hidden="true"
                className="absolute left-[15px] h-9 w-9 -translate-x-1/2 -translate-y-1/2"
                style={{ top: 'var(--head)' }}
              />
            </>
          )}

          <ol className={horizontal ? 'flex' : 'contents'}>
            {roles.map((r) => (
              <li
                key={r.id}
                data-milestone
                data-active={horizontal ? undefined : ''}
                className={`group relative ${horizontal ? 'w-[min(31rem,36vw)] shrink-0 pr-14' : ''} ${horizontal ? '' : 'data-[active]:opacity-100'}`}
              >
                <div className={`flex items-center gap-4 ${horizontal ? 'h-[68px]' : 'mb-4'}`}>
                  <span
                    data-node
                    aria-hidden="true"
                    className={`grid h-4 w-4 place-items-center rounded-full border border-white/25 bg-void transition-all duration-500 group-data-[active]:border-cyan group-data-[active]:shadow-[0_0_16px_rgba(45,226,240,0.9)] ${horizontal ? '' : 'absolute top-1 -left-[41px]'}`}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white/30 transition-colors duration-500 group-data-[active]:bg-cyan" />
                  </span>
                  <span className="font-mono text-[11px] tracking-[0.16em] text-muted uppercase">
                    {r.start} — <span className={r.current ? 'text-cyan' : ''}>{r.end}</span>
                  </span>
                </div>
                <article
                  className={`glass rounded-3xl p-6 transition-[opacity,transform,border-color] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)] sm:p-7 ${horizontal ? 'translate-y-6 opacity-30 group-data-[active]:translate-y-0 group-data-[active]:opacity-100' : ''} ${r.current ? 'border-cyan/25' : ''}`}
                >
                  <p className="font-mono text-[11px] tracking-[0.16em] text-cyan/85 uppercase">{r.company}</p>
                  <h3 className="mt-2 font-display text-[1.6rem] leading-tight font-bold tracking-[-0.02em]">{r.role}</h3>
                  {r.awards && r.awards.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-2" aria-label="Awards">
                      {r.awards.map((a) => (
                        <li key={a.title} className="award-badge inline-flex items-center gap-2 rounded-full py-1 pr-1.5 pl-3 text-[12.5px] font-medium">
                          <Trophy size={14} aria-hidden="true" className="shrink-0" />
                          {a.title}
                          {a.times && a.times > 1 ? (
                            <>
                              <span aria-hidden="true" className="award-count rounded-full px-2 py-px font-mono text-[11px]">
                                ×{a.times}
                              </span>
                              <span className="sr-only">, {a.times === 2 ? 'twice' : `${a.times} times`}</span>
                            </>
                          ) : (
                            <span aria-hidden="true" className="w-0.5" />
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                  <ul className="mt-4 space-y-2.5">
                    {r.points.map((p) => (
                      <li key={p} className="flex gap-3 text-[0.95rem] leading-relaxed text-fg/85">
                        <span aria-hidden="true" className="mt-[0.6rem] h-px w-3 shrink-0 bg-cyan/60" />
                        {p}
                      </li>
                    ))}
                  </ul>
                  <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tags">
                    {r.tags.map((t) => (
                      <li key={t} className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 font-mono text-[10.5px] text-fg/80">
                        {t}
                      </li>
                    ))}
                  </ul>
                </article>
              </li>
            ))}
            <li
              data-milestone
              data-active={horizontal ? undefined : ''}
              className={`group relative ${horizontal ? 'w-[min(26rem,30vw)] shrink-0' : ''}`}
            >
              <div className={`flex items-center gap-4 ${horizontal ? 'h-[68px]' : 'mb-4'}`}>
                <span
                  data-node
                  aria-hidden="true"
                  className={`h-4 w-4 rounded-full border border-dashed border-white/30 transition-colors duration-500 group-data-[active]:border-cyan ${horizontal ? '' : 'absolute top-1 -left-[41px]'}`}
                />
                <span className="font-mono text-[11px] tracking-[0.16em] text-muted uppercase">Next orbit</span>
              </div>
              <div
                className={`rounded-3xl border border-dashed border-white/15 p-7 transition-[opacity,transform] duration-700 ${horizontal ? 'translate-y-6 opacity-30 group-data-[active]:translate-y-0 group-data-[active]:opacity-100' : ''}`}
              >
                <p className="font-display text-[1.6rem] leading-tight font-bold tracking-[-0.02em]">
                  Your team, <span className={serif}>maybe?</span>
                </p>
                <p className="mt-3 text-muted">I&apos;m always up for a conversation about ambitious frontend work.</p>
                <button
                  type="button"
                  onClick={() => goToSection('contact')}
                  className="mt-5 inline-flex items-center gap-2 text-cyan underline decoration-cyan/40 underline-offset-4 hover:decoration-cyan"
                >
                  Start the conversation <ArrowUpRight size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          </ol>
        </div>
      </div>
    </section>
  )
}
