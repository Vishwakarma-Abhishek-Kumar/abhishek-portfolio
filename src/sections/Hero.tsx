import { useEffect, useState } from 'react'
import { m } from 'framer-motion'
import { ArrowUpRight, Download, Orbit } from 'lucide-react'
import { profile } from '../data/profile'
import { useCoreAnchor } from '../hooks/useCoreAnchor'
import { useIsDesktop } from '../hooks/useMediaQuery'
import { prefersReducedMotion } from '../lib/env'
import { goToSection } from '../lib/scroll'
import { sound } from '../lib/sound'
import { useUniverse } from '../store/universe'
import { MagneticButton } from '../components/ui/MagneticButton'
import { RevealText } from '../components/ui/RevealText'
import { serif } from '../components/ui/SectionHeader'

const ease = [0.16, 1, 0.3, 1] as const

export function Hero() {
  const phase = useUniverse((s) => s.phase)
  const show = phase !== 'loading'
  const anchor = useCoreAnchor('hero')
  const isDesktop = useIsDesktop()
  const [role, setRole] = useState(0)

  useEffect(() => {
    if (prefersReducedMotion()) return
    const id = window.setInterval(() => setRole((r) => (r + 1) % profile.roles.length), 2600)
    return () => window.clearInterval(id)
  }, [])

  const explore = () => {
    sound.whoosh()
    // the warp works in both 3D and 2D (the 2D core dives too); reduced motion just scrolls
    if (prefersReducedMotion()) goToSection('about')
    else useUniverse.getState().startWarp()
  }

  const fade = (delay: number) => ({
    initial: { opacity: 0, y: 24 },
    animate: show ? { opacity: 1, y: 0 } : { opacity: 0, y: 24 },
    transition: { duration: 1.1, ease, delay },
  })

  return (
    <section
      id="hero"
      data-section="hero"
      aria-labelledby="hero-title"
      tabIndex={-1}
      className="relative flex min-h-[100svh] flex-col overflow-hidden outline-none"
    >
      {/* Where the planet lives. The core (3D or 2D) reads this box every frame.
          Desktop: beside the text. Phones/tablets: its own space above the text (see below). */}
      {isDesktop && (
        <div
          ref={anchor}
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 right-[1vw] aspect-square w-[min(74vh,50vw)] -translate-y-1/2"
        />
      )}

      <div className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col justify-end px-5 pt-20 pb-8 md:px-10 md:pb-12 lg:justify-center lg:pt-28 lg:pb-28">
        {!isDesktop && (
          // takes whatever height the text leaves free, so the planet never sits under the name
          <div aria-hidden="true" className="relative -mx-5 mb-3 min-h-[20svh] flex-1 md:-mx-10">
            <div ref={anchor} className="pointer-events-none absolute inset-0" />
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[62%] bg-gradient-to-t from-void via-void/75 to-transparent lg:hidden" />

        <m.p {...fade(0.15)} className="eyebrow caption-box mb-6 flex items-center gap-3 text-fg/80 max-[420px]:gap-2 max-[420px]:tracking-[0.1em]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inset-0 animate-pulse-ring rounded-full bg-cyan" />
            <span className="relative h-2 w-2 rounded-full bg-cyan" />
          </span>
          {profile.eyebrow}
          <span aria-hidden="true" className="animate-blink text-cyan">
            _
          </span>
        </m.p>

        <h1 id="hero-title" className="font-display text-[clamp(3.6rem,12.5vw,11rem)] leading-[0.84] font-bold tracking-[-0.05em]">
          <RevealText as="span" className="block" parts={profile.first} show={show} delay={0.25} />
          <RevealText
            as="span"
            className="hero-outline block text-transparent [-webkit-text-stroke:1.5px_var(--color-fg)] md:[-webkit-text-stroke:2px_var(--color-fg)]"
            parts={profile.last}
            show={show}
            delay={0.38}
          />
        </h1>

        <RevealText
          as="p"
          show={show}
          delay={0.55}
          stagger={0.04}
          className="mt-7 max-w-[34ch] text-[clamp(1.35rem,2.5vw,2.1rem)] leading-[1.15] font-light text-fg/90"
          parts={[{ text: profile.tagline.lead }, { text: profile.tagline.accent, className: serif }]}
        />

        <m.ul {...fade(0.85)} aria-label="Roles" className="mt-8 flex flex-wrap gap-x-7 gap-y-2">
          {profile.roles.map((r, i) => (
            <li
              key={r}
              className={`flex items-center gap-2.5 font-mono text-[12px] tracking-[0.14em] uppercase transition-colors duration-700 ${role === i ? 'text-fg' : 'text-dim'}`}
            >
              <span
                aria-hidden="true"
                className={`h-1.5 w-1.5 rounded-full transition-all duration-700 ${role === i ? 'bg-cyan shadow-[0_0_10px_rgba(45,226,240,0.9)]' : 'bg-white/20'}`}
              />
              {r}
            </li>
          ))}
        </m.ul>

        <m.div {...fade(1)} className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
          <MagneticButton onClick={explore} icon={<Orbit size={18} aria-hidden="true" />}>
            Explore My Universe
          </MagneticButton>
          <MagneticButton
            variant="ghost"
            href="#contact"
            onClick={(e) => {
              e.preventDefault()
              goToSection('contact')
            }}
            icon={<ArrowUpRight size={18} aria-hidden="true" />}
          >
            Let&apos;s Connect
          </MagneticButton>
          {/* quieter than the two CTAs: a text link, so the hero keeps one clear primary action */}
          <MagneticButton
            variant="quiet"
            href={profile.resume.href}
            download={profile.resume.fileName}
            className="self-start py-2 sm:ml-2 sm:self-auto"
            icon={<Download size={18} aria-hidden="true" />}
          >
            Download Resume
          </MagneticButton>
        </m.div>
      </div>

      <m.div
        {...fade(1.2)}
        className="relative z-10 mx-auto hidden w-full max-w-[1440px] items-end justify-between px-10 pb-8 lg:flex"
      >
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="relative block h-12 w-px overflow-hidden bg-white/15">
            <m.span
              className="absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-transparent to-cyan"
              animate={{ y: ['-100%', '200%'] }}
              transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
            />
          </span>
          <span className="eyebrow">Scroll to descend</span>
        </div>
        <p className="eyebrow text-right">
          Currently <span className="text-fg">{profile.current.role}</span> @ {profile.current.company}
        </p>
      </m.div>
    </section>
  )
}
