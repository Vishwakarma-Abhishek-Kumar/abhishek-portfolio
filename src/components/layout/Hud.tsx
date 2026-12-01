import { AnimatePresence, m } from 'framer-motion'
import { profile } from '../../data/profile'
import { goToSection } from '../../lib/scroll'
import { SECTIONS, useUniverse } from '../../store/universe'

/** Desktop heads-up display: a section rail (mouse shortcut) and a "you are here" readout. */
export function Hud() {
  const section = useUniverse((s) => s.section)
  const phase = useUniverse((s) => s.phase)
  const current = SECTIONS.find((s) => s.id === section)!
  if (phase === 'loading') return null

  return (
    <div className="pointer-events-none fixed inset-0 z-30 hidden lg:block" aria-hidden="true">
      <div className="pointer-events-auto absolute top-1/2 right-6 flex -translate-y-1/2 flex-col items-end gap-3">
        {SECTIONS.map((s) => {
          const active = s.id === section
          return (
            <button
              key={s.id}
              type="button"
              tabIndex={-1}
              onClick={() => goToSection(s.id)}
              className="group flex items-center gap-3 py-0.5"
            >
              <span className="font-mono text-[10px] tracking-[0.2em] text-muted uppercase opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                {s.nav}
              </span>
              <span
                className={`block h-[2px] rounded-full transition-all duration-500 ${active ? 'w-8 bg-cyan shadow-[0_0_10px_rgba(45,226,240,0.8)]' : 'w-3 bg-white/25 group-hover:w-5 group-hover:bg-white/60'}`}
              />
            </button>
          )
        })}
      </div>

      {/* Vertical readout in the left gutter, so it never sits on top of content */}
      <div
        className={`absolute top-1/2 left-3 origin-center -translate-x-1/2 -translate-y-1/2 -rotate-90 font-mono text-[10px] tracking-[0.24em] whitespace-nowrap text-dim uppercase transition-opacity duration-500 ${section === 'hero' ? 'opacity-0' : 'opacity-100'}`}
        style={{ left: 18 }}
      >
        <AnimatePresence mode="wait">
          <m.p
            key={current.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.4 }}
          >
            <span className="text-cyan">Sector {current.index}</span> — {current.title}
            <span className="ml-6 opacity-70">Origin {profile.coordinates}</span>
          </m.p>
        </AnimatePresence>
      </div>
    </div>
  )
}
