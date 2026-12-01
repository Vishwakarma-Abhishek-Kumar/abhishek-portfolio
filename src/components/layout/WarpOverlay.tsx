import { useEffect } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { goToSection, lockScroll } from '../../lib/scroll'
import { useUniverse } from '../../store/universe'

/**
 * DOM half of the "Explore" warp. The canvas dives into the planet while this layer
 * flashes; under cover of the flash we jump to About, then the camera "arrives".
 */
export function WarpOverlay() {
  const warpAt = useUniverse((s) => s.warpAt)

  useEffect(() => {
    if (warpAt === null) return
    lockScroll(true)
    const jump = window.setTimeout(() => goToSection('about', { immediate: true }), 820)
    const end = window.setTimeout(() => {
      lockScroll(false)
      useUniverse.getState().endWarp()
    }, 1900)
    return () => {
      window.clearTimeout(jump)
      window.clearTimeout(end)
      lockScroll(false)
    }
  }, [warpAt])

  return (
    <AnimatePresence>
      {warpAt !== null && (
        <m.div key={warpAt} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[65] overflow-hidden">
          <m.div
            className="absolute inset-[-50%]"
            style={{
              background:
                'repeating-conic-gradient(from 0deg at 50% 50%, rgba(160,220,255,0.0) 0deg, rgba(160,220,255,0.16) 0.6deg, rgba(160,220,255,0.0) 1.4deg, rgba(0,0,0,0) 4deg)',
              maskImage: 'radial-gradient(circle at 50% 50%, transparent 8%, #000 55%)',
              WebkitMaskImage: 'radial-gradient(circle at 50% 50%, transparent 8%, #000 55%)',
            }}
            initial={{ opacity: 0, scale: 0.6 }}
            animate={{ opacity: [0, 0.9, 0], scale: [0.6, 1.6, 2.4] }}
            transition={{ duration: 1.2, times: [0, 0.6, 1], ease: 'easeIn' }}
          />
          <m.div
            className="absolute inset-0"
            style={{
              background:
                'radial-gradient(circle at 50% 50%, rgba(255,255,255,0.96) 0%, rgba(190,160,255,0.9) 22%, rgba(124,58,237,0.65) 45%, rgba(4,3,10,0.95) 85%)',
            }}
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 0, 1, 1, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1.9, times: [0, 0.28, 0.42, 0.48, 1], ease: 'easeInOut' }}
          />
        </m.div>
      )}
    </AnimatePresence>
  )
}
