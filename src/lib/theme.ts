import { flushSync } from 'react-dom'
import { useUniverse, type Theme } from '../store/universe'
import { prefersReducedMotion } from './env'

/** Browser-chrome colour for each look (kept in sync with the inline script in index.html). */
const META = {
  dark: '#04030a',
  light: '#f6f4ee',
  comicDark: '#0c1230',
  comicLight: '#f4ead2',
}

function syncMeta() {
  const root = document.documentElement
  const light = root.dataset.theme === 'light'
  const comic = root.hasAttribute('data-comic')
  const color = comic ? (light ? META.comicLight : META.comicDark) : light ? META.light : META.dark
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', color)
}

function remember(key: string, value: string | null) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, value)
  } catch {
    /* private mode: the choice just isn't remembered */
  }
}

function commitTheme(next: Theme) {
  const root = document.documentElement
  root.dataset.theme = next
  root.style.colorScheme = next
  syncMeta()
  remember('theme', next)
  flushSync(() => useUniverse.getState().setTheme(next))
}

function commitComic(on: boolean) {
  document.documentElement.toggleAttribute('data-comic', on)
  syncMeta()
  remember('comic', on ? '1' : null)
  flushSync(() => useUniverse.getState().setComic(on))
}

/**
 * Apply a change with a wipe that grows out of the button that was clicked (View Transitions API).
 * Browsers without it, and reduced-motion visitors, switch instantly.
 * The WebGL core then re-draws itself in the new style with its own dissolve.
 */
function wipe(commit: () => void, origin?: HTMLElement | null) {
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void> }
  }
  if (!doc.startViewTransition || prefersReducedMotion()) {
    commit()
    return
  }
  const r = origin?.getBoundingClientRect()
  const x = r ? r.left + r.width / 2 : window.innerWidth - 60
  const y = r ? r.top + r.height / 2 : 30
  const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y))
  const transition = doc.startViewTransition(commit)
  transition.ready
    .then(() => {
      document.documentElement.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 900, easing: 'cubic-bezier(0.83, 0, 0.17, 1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    .catch(() => {})
}

/** Light/dark: the "sunrise" wipe from the sun/moon button. */
export function switchTheme(next: Theme, origin?: HTMLElement | null) {
  wipe(() => commitTheme(next), origin)
}

/** Comic style on/off, independent of light/dark. */
export function switchComic(on: boolean, origin?: HTMLElement | null) {
  wipe(() => commitComic(on), origin)
}
