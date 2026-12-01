import { useEffect, useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { profile } from '../../data/profile'
import { goToSection } from '../../lib/scroll'
import { LogoMark } from '../ui/Icons'

function LocalTime() {
  const fmt = () =>
    new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: profile.timezone }).format(
      new Date(),
    )
  const [time, setTime] = useState(fmt)
  useEffect(() => {
    const id = window.setInterval(() => setTime(fmt()), 15_000)
    return () => window.clearInterval(id)
  }, [])
  return (
    <span>
      Daltonganj · <time className="text-fg tabular-nums">{time}</time> IST
    </span>
  )
}

export function Footer() {
  return (
    <footer className="relative z-10 overflow-hidden border-t border-white/[0.07] pt-14">
      <div className="mx-auto flex max-w-[1440px] flex-col gap-8 px-5 md:px-10 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-4">
          <LogoMark size={30} />
          <p className="text-sm text-muted">
            © {new Date().getFullYear()} {profile.name}. Designed &amp; engineered in React, Three.js and GLSL.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 font-mono text-[11px] tracking-[0.14em] text-muted uppercase">
          <LocalTime />
          <a href={profile.links.github} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
            GitHub
          </a>
          <a href={profile.links.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-fg">
            LinkedIn
          </a>
          <a href={profile.resume.href} download={profile.resume.fileName} className="hover:text-fg">
            Resume
          </a>
          <button type="button" onClick={() => goToSection('hero')} className="flex items-center gap-2 hover:text-fg">
            Back to orbit <ArrowUp size={14} aria-hidden="true" />
          </button>
        </div>
      </div>
      <p
        aria-hidden="true"
        className="pointer-events-none mt-10 -mb-[0.18em] text-center font-display text-[15.5vw] leading-[0.8] font-bold tracking-[-0.06em] whitespace-nowrap text-transparent select-none [-webkit-text-stroke:1px_color-mix(in_oklab,var(--color-fg)_16%,transparent)]"
      >
        {profile.name.toUpperCase()}
      </p>
    </footer>
  )
}
