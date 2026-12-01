import { useEffect } from 'react'
import { useUniverse, type SectionId } from '../store/universe'

/**
 * The section crossing the middle of the viewport is "active": it drives the core, nav and HUD.
 * Measured on scroll (rAF-throttled) rather than with an IntersectionObserver, which can miss
 * large programmatic jumps (nav links, the Explore warp) across a pinned section.
 */
export function useSectionTracker() {
  useEffect(() => {
    let raf = 0
    const measure = () => {
      raf = 0
      const mid = window.innerHeight / 2
      const sections = document.querySelectorAll<HTMLElement>('[data-section]')
      let found: SectionId | null = null
      for (const s of sections) {
        const r = s.getBoundingClientRect()
        if (r.top <= mid && r.bottom > mid) {
          found = s.dataset.section as SectionId
          break
        }
      }
      // past the last section (footer): keep the closest one above
      if (!found && sections.length) {
        const last = sections[sections.length - 1]
        if (last.getBoundingClientRect().bottom <= mid) found = last.dataset.section as SectionId
      }
      if (found && found !== useUniverse.getState().section) useUniverse.getState().setSection(found)
    }
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(measure)
    }
    measure()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
    }
  }, [])
}
