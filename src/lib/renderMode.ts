import { webglTier } from './env'
import { useUniverse, type RenderMode, type RenderReason } from '../store/universe'

/** A visitor's explicit choice. Remembered, and it overrides the automatic slow-device fallback. */
export function chooseRender(mode: RenderMode) {
  if (mode === '3d' && webglTier === 'none') return
  try {
    localStorage.setItem('render', mode)
    sessionStorage.removeItem('render-slow')
  } catch {
    /* storage blocked: choice lasts for this page only */
  }
  useUniverse.getState().setRender(mode, mode === '2d' ? 'manual' : null)
}

/** Automatic switch to 2D. A 'slow' fallback is remembered for this browser session only. */
export function fallbackTo2D(reason: Exclude<RenderReason, 'manual' | null>) {
  const s = useUniverse.getState()
  if (s.renderMode === '2d') return
  if (reason === 'slow') {
    try {
      if (localStorage.getItem('render') === '3d') return // the visitor asked for 3D explicitly
      sessionStorage.setItem('render-slow', '1')
    } catch {
      /* ignore */
    }
  }
  s.setRender('2d', reason)
  // the 3D layer is gone, so whatever the loader was waiting for is now "ready"
  s.markSceneLoaded()
  s.markFirstFrame()
}
