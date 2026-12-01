import { Box, Square } from 'lucide-react'
import { webglTier } from '../../lib/env'
import { chooseRender } from '../../lib/renderMode'
import { useUniverse } from '../../store/universe'

/**
 * Manual 3D ⇄ 2D switch. The button names the mode it switches TO (in 3D it reads "2D").
 * Disabled (with an explanation) when the browser has no WebGL at all.
 */
export function RenderToggle() {
  const mode = useUniverse((s) => s.renderMode)
  const unsupported = webglTier === 'none'
  const is3d = mode === '3d'
  const label = unsupported
    ? '3D is not supported in this browser, showing the 2D version'
    : is3d
      ? 'Switch to the lighter 2D version'
      : 'Switch to the 3D version'

  return (
    <button
      type="button"
      onClick={() => chooseRender(is3d ? '2d' : '3d')}
      disabled={unsupported}
      aria-label={label}
      title={label}
      className="glass flex h-10 items-center gap-1.5 rounded-full px-3 font-mono text-[11px] tracking-[0.12em] text-muted uppercase transition-colors hover:text-fg disabled:cursor-not-allowed disabled:opacity-60"
    >
      {is3d ? <Square size={13} aria-hidden="true" /> : <Box size={14} aria-hidden="true" />}
      {is3d ? '2D' : '3D'}
    </button>
  )
}
