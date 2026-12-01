import { useCallback } from 'react'
import { anchors } from '../lib/anchors'
import type { SectionId } from '../store/universe'

/**
 * Ref callback that registers an element as the core's landing spot for a section.
 * Uses React 19 ref cleanup, so swapping anchors between breakpoints never leaves a stale entry.
 */
export function useCoreAnchor(id: SectionId) {
  return useCallback(
    (el: HTMLElement | null) => {
      if (!el) return
      anchors.set(id, el)
      return () => {
        if (anchors.get(id) === el) anchors.delete(id)
      }
    },
    [id],
  )
}
