import type { SectionId } from '../store/universe'

/**
 * DOM elements the morphing core flies to, one per section.
 * The WebGL rig reads their bounding rects every frame, so the orb stays glued to the layout.
 */
export const anchors = new Map<SectionId, HTMLElement>()
