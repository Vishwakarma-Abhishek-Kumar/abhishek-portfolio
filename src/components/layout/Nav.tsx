import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { Menu, X } from 'lucide-react'
import { profile } from '../../data/profile'
import { goToSection, lockScroll } from '../../lib/scroll'
import { SECTIONS, useUniverse, type SectionId } from '../../store/universe'
import { LogoMark } from '../ui/Icons'
import { MagneticButton } from '../ui/MagneticButton'
import { RenderToggle } from './RenderToggle'
import { SkyWidget } from './SkyWidget'
import { SoundToggle } from './SoundToggle'

const LINKS = SECTIONS.filter((s) => s.id !== 'hero')

export function Nav() {
  const section = useUniverse((s) => s.section)
  const phase = useUniverse((s) => s.phase)
  const [scrolled, setScrolled] = useState(false)
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const firstLink = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!open) return
    lockScroll(true)
    firstLink.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      lockScroll(false)
      menuButton.current?.focus()
    }
  }, [open])

  const go = (id: SectionId) => (e: MouseEvent) => {
    e.preventDefault()
    setOpen(false)
    // let the menu close (and unlock scroll) before travelling
    requestAnimationFrame(() => goToSection(id))
  }

  return (
    <>
      <m.header
        className="fixed inset-x-0 top-0 z-50"
        initial={{ y: -90, opacity: 0 }}
        animate={phase === 'loading' ? { y: -90, opacity: 0 } : { y: 0, opacity: 1 }}
        transition={{ duration: 1.1, ease: [0.16, 1, 0.3, 1], delay: 0.5 }}
      >
        <div
          className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-[120%] bg-void/75 backdrop-blur-xl transition-opacity duration-500 [mask-image:linear-gradient(to_bottom,#000_70%,transparent)] ${scrolled ? 'opacity-100' : 'opacity-0'}`}
        />
        <nav aria-label="Primary" className="mx-auto flex max-w-[1440px] items-center justify-between gap-4 px-5 py-4 md:px-10">
          <a href="#hero" onClick={go('hero')} className="flex rounded-[14px]" aria-label={`${profile.name}, back to top`}>
            <LogoMark size={46} />
          </a>

          <ul className="glass hidden items-center gap-1 rounded-full px-1.5 py-1.5 lg:flex">
            {LINKS.map((s) => {
              const active = section === s.id
              return (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    onClick={go(s.id)}
                    aria-current={active ? 'location' : undefined}
                    className={`relative block rounded-full px-4 py-2 text-[13px] transition-colors ${active ? 'text-fg' : 'text-muted hover:text-fg'}`}
                  >
                    {active && (
                      <m.span
                        layoutId="nav-pill"
                        className="absolute inset-0 rounded-full bg-white/[0.09] shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                      />
                    )}
                    <span className="relative">
                      <span className="mr-1.5 font-mono text-[10px] text-cyan/80">{s.index}</span>
                      {s.nav}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>

          <div className="flex items-center gap-2">
            <SkyWidget />
            {/* narrow phones: these two move into the menu so the bar never overflows */}
            <span className="hidden min-[400px]:contents">
              <RenderToggle />
              <SoundToggle />
            </span>
            <span className="hidden md:inline-flex">
              <MagneticButton size="sm" href="#contact" onClick={(e) => go('contact')(e)}>
                Let&apos;s talk
              </MagneticButton>
            </span>
            <button
              ref={menuButton}
              type="button"
              className="glass grid h-10 w-10 place-items-center rounded-full lg:hidden"
              aria-expanded={open}
              aria-controls="mobile-menu"
              aria-label={open ? 'Close menu' : 'Open menu'}
              onClick={() => setOpen((o) => !o)}
            >
              {open ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </nav>
      </m.header>

      <AnimatePresence>
        {open && (
          <m.div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="Site menu"
            className="glass-strong fixed inset-0 z-40 flex flex-col justify-end px-6 pt-24 pb-10"
            initial={{ clipPath: 'circle(0% at calc(100% - 44px) 36px)' }}
            animate={{ clipPath: 'circle(150% at calc(100% - 44px) 36px)' }}
            exit={{ clipPath: 'circle(0% at calc(100% - 44px) 36px)' }}
            transition={{ duration: 0.7, ease: [0.83, 0, 0.17, 1] }}
          >
            <ul className="space-y-2">
              {SECTIONS.map((s, i) => (
                <m.li
                  key={s.id}
                  initial={{ opacity: 0, y: 30 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.25 + i * 0.05, duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
                >
                  <a
                    ref={i === 0 ? firstLink : undefined}
                    href={`#${s.id}`}
                    onClick={go(s.id)}
                    aria-current={section === s.id ? 'location' : undefined}
                    className="flex items-baseline gap-4 py-1 font-display text-[2.6rem] leading-none font-bold tracking-[-0.03em]"
                  >
                    <span className="font-mono text-xs font-normal text-cyan">{s.index}</span>
                    <span className={section === s.id ? 'text-aurora' : 'text-fg'}>{s.nav}</span>
                  </a>
                </m.li>
              ))}
            </ul>
            <div className="mt-10 flex items-center gap-2 min-[400px]:hidden">
              <RenderToggle />
              <SoundToggle />
            </div>
            <p className="eyebrow mt-6 min-[400px]:mt-10">{profile.email}</p>
          </m.div>
        )}
      </AnimatePresence>
    </>
  )
}
