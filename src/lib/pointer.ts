/**
 * Mutable pointer state shared by the DOM and the WebGL scene.
 * Deliberately not React state: it changes every frame and must never cause re-renders.
 */
export const pointer = {
  /** Client pixels */
  x: typeof window !== 'undefined' ? window.innerWidth / 2 : 0,
  y: typeof window !== 'undefined' ? window.innerHeight / 2 : 0,
  /** Normalised -1..1, y up */
  nx: 0,
  ny: 0,
  active: false,
}

let attached = false

export function attachPointer() {
  if (attached || typeof window === 'undefined') return () => {}
  attached = true
  const update = (x: number, y: number) => {
    pointer.x = x
    pointer.y = y
    pointer.nx = (x / window.innerWidth) * 2 - 1
    pointer.ny = -((y / window.innerHeight) * 2 - 1)
    pointer.active = true
  }
  const onMove = (e: PointerEvent) => update(e.clientX, e.clientY)
  const onLeave = () => {
    pointer.active = false
  }
  window.addEventListener('pointermove', onMove, { passive: true })
  window.addEventListener('pointerdown', onMove, { passive: true })
  document.addEventListener('pointerleave', onLeave)
  return () => {
    attached = false
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerdown', onMove)
    document.removeEventListener('pointerleave', onLeave)
  }
}
