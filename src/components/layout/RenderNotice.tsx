import { useEffect, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { X } from 'lucide-react'
import { chooseRender } from '../../lib/renderMode'
import { useUniverse, type RenderReason } from '../../store/universe'

const COPY: Partial<Record<NonNullable<RenderReason>, string>> = {
  unsupported: "Your browser can't run 3D, so you're seeing the 2D version of this universe.",
  software: "Your browser would draw 3D without a graphics card, so you're seeing the smoother 2D version.",
  slow: 'Switched to the 2D version so scrolling stays smooth.',
  failed: 'The 3D view stopped responding, so the 2D version took over.',
}

/** A short, dismissible note whenever the site switches to 2D on its own. Shown once per reason. */
export function RenderNotice() {
  const reason = useUniverse((s) => s.renderReason)
  const phase = useUniverse((s) => s.phase)
  const [open, setOpen] = useState<RenderReason>(null)

  useEffect(() => {
    if (phase !== 'ready' || !reason || reason === 'manual' || !COPY[reason]) return
    const key = `render-notice-${reason}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {
      /* ignore */
    }
    setOpen(reason)
    const id = window.setTimeout(() => setOpen(null), 9000)
    return () => window.clearTimeout(id)
  }, [reason, phase])

  return (
    <AnimatePresence>
      {open && (
        <m.div
          role="status"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
          className="glass-strong fixed right-4 bottom-4 left-4 z-[75] flex items-start gap-3 rounded-2xl p-4 text-sm text-fg sm:left-auto sm:max-w-sm"
        >
          <p className="flex-1 leading-relaxed">
            {COPY[open]}
            {open !== 'unsupported' && (
              <button
                type="button"
                onClick={() => {
                  setOpen(null)
                  chooseRender('3d')
                }}
                className="ml-1 text-cyan underline decoration-cyan/40 underline-offset-4 hover:decoration-cyan"
              >
                Use 3D anyway
              </button>
            )}
          </p>
          <button
            type="button"
            onClick={() => setOpen(null)}
            aria-label="Dismiss"
            className="grid h-7 w-7 shrink-0 place-items-center rounded-full text-muted hover:text-fg"
          >
            <X size={14} />
          </button>
        </m.div>
      )}
    </AnimatePresence>
  )
}
