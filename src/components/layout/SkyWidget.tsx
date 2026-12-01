import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { switchComic, switchTheme } from '../../lib/theme'
import { sound } from '../../lib/sound'
import { useUniverse } from '../../store/universe'

const ease = [0.16, 1, 0.3, 1] as const

function Sun() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <g className="origin-center animate-spin-slow" style={{ transformBox: 'fill-box' }}>
        {Array.from({ length: 8 }, (_, i) => (
          <line
            key={i}
            x1="12"
            y1="2.2"
            x2="12"
            y2="4.6"
            stroke="#fbbf24"
            strokeWidth="1.8"
            strokeLinecap="round"
            transform={`rotate(${i * 45} 12 12)`}
          />
        ))}
      </g>
      <circle cx="12" cy="12" r="4.6" fill="#fbbf24" />
      <circle cx="12" cy="12" r="6.6" fill="#fbbf24" opacity="0.18" />
    </svg>
  )
}

function Moon() {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
      <path d="M15.6 3.6a8.4 8.4 0 1 0 4.8 13.6A7 7 0 0 1 15.6 3.6Z" fill="#4c1d95" />
      <circle cx="19.2" cy="5.2" r="0.9" fill="#6d28d9">
        <animate attributeName="opacity" values="1;0.2;1" dur="2.4s" repeatCount="indefinite" />
      </circle>
    </svg>
  )
}

function Cloud({ storming }: { storming: boolean }) {
  return (
    <svg viewBox="0 0 28 24" width="24" height="22" aria-hidden="true" className="overflow-visible">
      <path
        d="M8 16.5h11.2a4.3 4.3 0 0 0 .5-8.57A6.3 6.3 0 0 0 7.6 8.9 3.8 3.8 0 0 0 8 16.5Z"
        className={`transition-[fill] duration-500 ${storming ? 'fill-[#5b6684]' : 'fill-muted/80'}`}
      />
      {storming && (
        <>
          {[9.5, 13.5, 17.5].map((x, i) => (
            <line
              key={x}
              x1={x}
              y1="18.5"
              x2={x - 0.8}
              y2="21.5"
              stroke="var(--color-cyan)"
              strokeWidth="1.3"
              strokeLinecap="round"
              style={{ animation: `drop 0.7s ${i * 0.18}s linear infinite` }}
            />
          ))}
          <path d="M14.5 9.5 12.6 13h2.2l-1.6 3.2" fill="none" stroke="#fbbf24" strokeWidth="1.3" strokeLinejoin="round" className="animate-blink" />
        </>
      )}
    </svg>
  )
}

/** Off: a plain speech bubble. On: a jagged comic "shout" burst. */
function Bubble({ on }: { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" className="overflow-visible">
      {on ? (
        <>
          <path
            d="M12 1.6l2.1 3.6 3.9-1.7-.6 4.2 4.1 1.2-3 3 2.4 3.4-4.2.3-.4 4.2-3.4-2.4-2.6 3.3-1.4-4-4.1 1 1.3-4L2 11.6l3.6-2.2L4.3 5.4l4.2.6z"
            fill="#ffd23f"
            stroke="#15121c"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path d="M12 7.4v4.4" stroke="#15121c" strokeWidth="2" strokeLinecap="round" />
          <circle cx="12" cy="14.6" r="1.15" fill="#15121c" />
        </>
      ) : (
        <>
          <path
            d="M4 6.2C4 4.4 5.4 3 7.2 3h9.6C18.6 3 20 4.4 20 6.2v6.2c0 1.8-1.4 3.2-3.2 3.2H11l-4.6 4v-4H7.2C5.4 15.6 4 14.2 4 12.4Z"
            fill="none"
            className="stroke-muted"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <path d="M12 6.4v3.8" className="stroke-muted" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="12" cy="12.6" r="1" className="fill-muted" />
        </>
      )}
    </svg>
  )
}

/* ---------- Comic-mode hint ----------
   Comic style is the site's hidden gem but lives behind a small icon, so first-time visitors get a
   comic-book callout pointing at it, plus a pulsing dot on the button. Both go away for good once the
   visitor tries comic mode or says "Not now"; clicking elsewhere only hides the callout for this visit. */
const HINT_KEY = 'comic-hint-seen'
const HINT_DELAY_MS = 1800
const HINT_SHOW_MS = 12000

function readHintSeen() {
  try {
    return localStorage.getItem(HINT_KEY) === '1'
  } catch {
    return false
  }
}

function ComicHint({ onTry, onDismiss }: { onTry: () => void; onDismiss: () => void }) {
  return (
    <m.div
      id="comic-hint"
      className="absolute top-full right-0 z-10 mt-4 w-[232px] origin-top-right rounded-[10px] border-2 border-[#15121c] bg-[#ffd23f] px-3.5 pt-2.5 pb-3 text-left text-[#15121c] shadow-[4px_4px_0_#15121c]"
      initial={{ opacity: 0, y: -10, scale: 0.8, rotate: -8 }}
      animate={{ opacity: 1, y: 0, scale: 1, rotate: -2 }}
      exit={{ opacity: 0, y: -6, scale: 0.9, rotate: -4 }}
      transition={{ type: 'spring', stiffness: 420, damping: 22 }}
    >
      {/* tail, pointing up at the comic button */}
      <span
        aria-hidden="true"
        className="absolute -top-[8px] right-[13px] h-3.5 w-3.5 rotate-45 border-t-2 border-l-2 border-[#15121c] bg-[#ffd23f]"
      />
      <p className="text-[22px] leading-none tracking-[0.03em]" style={{ fontFamily: '"Bangers", ui-sans-serif, system-ui, sans-serif' }}>
        Pow! <span className="text-[#d61f2c] [text-shadow:1.5px_1.5px_0_#15121c]">Comic mode</span>
      </p>
      <p className="mt-1.5 text-[12.5px] leading-snug">See this whole site redrawn as a comic book. Switch it on with the speech bubble above.</p>
      <div className="mt-3 flex items-center gap-3">
        <button
          type="button"
          onClick={onTry}
          className="rounded-full border-2 border-[#15121c] bg-[#d61f2c] px-3.5 py-1 text-[12.5px] font-semibold text-white shadow-[2px_2px_0_#15121c] transition-transform hover:-translate-x-px hover:-translate-y-px"
        >
          Try it
        </button>
        <button type="button" onClick={onDismiss} className="text-[12px] underline decoration-[#15121c]/40 underline-offset-2 hover:decoration-[#15121c]">
          Not now
        </button>
      </div>
    </m.div>
  )
}

/**
 * Nav "sky": the sun switches to light (and becomes the moon), the moon switches back, the cloud
 * brings a storm, and the speech bubble turns the comic style on or off (in either light or dark).
 */
export function SkyWidget() {
  const theme = useUniverse((s) => s.theme)
  const comic = useUniverse((s) => s.comic)
  const storming = useUniverse((s) => s.stormAt !== null)
  const introDone = useUniverse((s) => s.phase !== 'loading')
  const group = useRef<HTMLDivElement>(null)
  const sunButton = useRef<HTMLButtonElement>(null)
  const comicButton = useRef<HTMLButtonElement>(null)
  const dark = theme === 'dark'

  const [hintSeen, setHintSeen] = useState(readHintSeen)
  const [hintOpen, setHintOpen] = useState(false)
  const nudge = !comic && !hintSeen

  const retireHint = () => {
    setHintOpen(false)
    setHintSeen(true)
    try {
      localStorage.setItem(HINT_KEY, '1')
    } catch {
      /* storage blocked: the hint may return next visit */
    }
  }

  const toggleComic = () => {
    sound.click()
    if (!comic) retireHint()
    switchComic(!comic, comicButton.current)
  }

  // show the callout once the intro has played, then let it fade on its own
  useEffect(() => {
    if (!introDone || !nudge) return
    const show = window.setTimeout(() => setHintOpen(true), HINT_DELAY_MS)
    const hide = window.setTimeout(() => setHintOpen(false), HINT_DELAY_MS + HINT_SHOW_MS)
    return () => {
      window.clearTimeout(show)
      window.clearTimeout(hide)
    }
  }, [introDone, nudge])

  // a click anywhere else (opening the menu, say) puts it away for this visit
  useEffect(() => {
    if (!hintOpen) return
    const close = (e: PointerEvent) => {
      if (!group.current?.contains(e.target as Node)) setHintOpen(false)
    }
    window.addEventListener('pointerdown', close)
    return () => window.removeEventListener('pointerdown', close)
  }, [hintOpen])

  return (
    <div ref={group} role="group" aria-label="Sky controls" className="glass relative flex h-10 items-center rounded-full px-1">
      <button
        ref={sunButton}
        type="button"
        onClick={() => {
          sound.click()
          switchTheme(dark ? 'light' : 'dark', sunButton.current)
        }}
        aria-label={dark ? 'Switch to light mode' : 'Switch to dark mode'}
        title={dark ? 'Light mode' : 'Dark mode'}
        className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-full transition-colors hover:bg-white/[0.08]"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <m.span
            key={theme}
            className="grid place-items-center"
            initial={{ y: 22, opacity: 0, rotate: -50 }}
            animate={{ y: 0, opacity: 1, rotate: 0 }}
            exit={{ y: 22, opacity: 0, rotate: 50 }}
            transition={{ duration: 0.6, ease }}
          >
            {dark ? <Sun /> : <Moon />}
          </m.span>
        </AnimatePresence>
      </button>
      <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/15" />
      <button
        type="button"
        onClick={() => useUniverse.getState().startStorm()}
        aria-label="Make it rain (plays thunder)"
        title="Make it rain"
        className="grid h-8 w-9 place-items-center rounded-full transition-colors hover:bg-white/[0.08]"
      >
        <Cloud storming={storming} />
      </button>
      <span aria-hidden="true" className="mx-0.5 h-4 w-px bg-white/15" />
      <button
        ref={comicButton}
        type="button"
        onClick={toggleComic}
        aria-pressed={comic}
        aria-label="Comic style"
        aria-describedby={hintOpen ? 'comic-hint' : undefined}
        title={comic ? 'Comic style: on' : 'Comic style: off'}
        className="relative grid h-8 w-8 place-items-center overflow-hidden rounded-full transition-colors hover:bg-white/[0.08]"
      >
        <AnimatePresence initial={false} mode="popLayout">
          <m.span
            key={comic ? 'on' : 'off'}
            className="grid place-items-center"
            initial={{ scale: 0.3, opacity: 0, rotate: -40 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0.3, opacity: 0, rotate: 40 }}
            transition={{ duration: 0.45, ease }}
          >
            <Bubble on={comic} />
          </m.span>
        </AnimatePresence>
      </button>
      {nudge && (
        <span aria-hidden="true" className="pointer-events-none absolute top-[5px] right-[6px] h-2 w-2">
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-[#d61f2c]" />
          <span className="absolute inset-0 rounded-full border border-[#15121c] bg-[#d61f2c]" />
        </span>
      )}
      <AnimatePresence>{hintOpen && <ComicHint onTry={toggleComic} onDismiss={retireHint} />}</AnimatePresence>
    </div>
  )
}
