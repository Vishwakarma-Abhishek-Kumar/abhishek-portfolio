import { create } from 'zustand'
import { webglTier } from '../lib/env'

export type SectionId = 'hero' | 'about' | 'skills' | 'projects' | 'experience' | 'contact'

export const SECTIONS: { id: SectionId; index: string; nav: string; title: string }[] = [
  { id: 'hero', index: '00', nav: 'Home', title: 'Enter my universe' },
  { id: 'about', index: '01', nav: 'About', title: 'The human behind the code' },
  { id: 'skills', index: '02', nav: 'Skills', title: 'My technical arsenal' },
  { id: 'projects', index: '03', nav: 'Work', title: 'My digital creations' },
  { id: 'experience', index: '04', nav: 'Journey', title: 'My developer journey' },
  { id: 'contact', index: '05', nav: 'Contact', title: 'Open a portal' },
]

export type Phase = 'loading' | 'intro' | 'ready'

export const DEFAULT_ACCENT = '#2DE2F0'

export type Theme = 'dark' | 'light'

export type RenderMode = '3d' | '2d'
/** Why the 2D version is showing (null when in 3D). */
export type RenderReason = 'unsupported' | 'software' | 'slow' | 'failed' | 'manual' | null

/** Light is the default; the inline script in index.html sets data-theme before first paint. */
const initialTheme = (): Theme =>
  typeof document !== 'undefined' && document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'

/** Comic style is applied before first paint by the inline script in index.html. */
const initialComic = () => typeof document !== 'undefined' && document.documentElement.hasAttribute('data-comic')

const initialRender = (): { renderMode: RenderMode; renderReason: RenderReason } => {
  if (webglTier === 'none') return { renderMode: '2d', renderReason: 'unsupported' }
  let pref: string | null = null
  let slow = false
  try {
    pref = localStorage.getItem('render')
    slow = sessionStorage.getItem('render-slow') === '1'
  } catch {
    /* storage blocked */
  }
  if (pref === '2d') return { renderMode: '2d', renderReason: 'manual' }
  if (pref === '3d') return { renderMode: '3d', renderReason: null }
  if (webglTier === 'software') return { renderMode: '2d', renderReason: 'software' }
  if (slow) return { renderMode: '2d', renderReason: 'slow' }
  return { renderMode: '3d', renderReason: null }
}

interface UniverseState {
  renderMode: RenderMode
  renderReason: RenderReason
  setRender: (mode: RenderMode, reason: RenderReason) => void
  theme: Theme
  /** Comic style: works on top of either theme (newsprint by day, inked noir by night). */
  comic: boolean
  /** performance.now() when the current storm started, or null */
  stormAt: number | null
  setTheme: (t: Theme) => void
  setComic: (on: boolean) => void
  startStorm: () => void
  endStorm: () => void
  phase: Phase
  section: SectionId
  sceneLoaded: boolean
  firstFrame: boolean
  soundOn: boolean
  /** performance.now() timestamp of the current warp, or null */
  warpAt: number | null
  portalHover: boolean
  portalBurstAt: number
  accent: string
  openProject: string | null
  setPhase: (p: Phase) => void
  setSection: (s: SectionId) => void
  markSceneLoaded: () => void
  markFirstFrame: () => void
  setSoundOn: (on: boolean) => void
  startWarp: () => void
  endWarp: () => void
  setPortalHover: (h: boolean) => void
  burstPortal: () => void
  setAccent: (c: string) => void
  setOpenProject: (slug: string | null) => void
}

export const useUniverse = create<UniverseState>((set) => ({
  ...initialRender(),
  setRender: (renderMode, renderReason) => set({ renderMode, renderReason }),
  theme: initialTheme(),
  comic: initialComic(),
  stormAt: null,
  setTheme: (theme) => set({ theme }),
  setComic: (comic) => set({ comic }),
  startStorm: () => set({ stormAt: performance.now() }),
  endStorm: () => set({ stormAt: null }),
  phase: 'loading',
  section: 'hero',
  sceneLoaded: false,
  firstFrame: false,
  soundOn: false,
  warpAt: null,
  portalHover: false,
  portalBurstAt: -Infinity,
  accent: DEFAULT_ACCENT,
  openProject: null,
  setPhase: (phase) => set({ phase }),
  setSection: (section) => set({ section }),
  markSceneLoaded: () => set({ sceneLoaded: true }),
  markFirstFrame: () => set({ firstFrame: true }),
  setSoundOn: (soundOn) => set({ soundOn }),
  startWarp: () => set({ warpAt: performance.now() }),
  endWarp: () => set({ warpAt: null }),
  setPortalHover: (portalHover) => set({ portalHover }),
  burstPortal: () => set({ portalBurstAt: performance.now() }),
  setAccent: (accent) => set({ accent }),
  setOpenProject: (openProject) => set({ openProject }),
}))
