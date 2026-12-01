import Lenis from 'lenis'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { prefersReducedMotion } from './env'

gsap.registerPlugin(ScrollTrigger)

let lenis: Lenis | null = null

const expoOut = (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t))

export function initSmoothScroll() {
  if (prefersReducedMotion()) return () => {}

  lenis = new Lenis({ lerp: 0.085, smoothWheel: true, wheelMultiplier: 0.95 })
  lenis.on('scroll', ScrollTrigger.update)
  const tick = (time: number) => lenis?.raf(time * 1000)
  gsap.ticker.add(tick)
  gsap.ticker.lagSmoothing(0)

  return () => {
    gsap.ticker.remove(tick)
    lenis?.destroy()
    lenis = null
  }
}

type Target = string | HTMLElement | number

export function scrollToTarget(target: Target, opts: { immediate?: boolean; offset?: number; onComplete?: () => void } = {}) {
  const { immediate = false, offset = 0, onComplete } = opts
  if (lenis) {
    lenis.scrollTo(target, { offset, immediate, duration: 1.6, easing: expoOut, force: true, onComplete })
    return
  }
  let top = 0
  if (typeof target === 'number') top = target
  else {
    const el = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target
    if (!el) return
    top = el.getBoundingClientRect().top + window.scrollY
  }
  window.scrollTo({ top: top + offset, behavior: immediate || prefersReducedMotion() ? 'auto' : 'smooth' })
  onComplete?.()
}

/** Scroll to a section and move keyboard focus there without a second jump. */
export function goToSection(id: string, opts: { immediate?: boolean } = {}) {
  const el = document.getElementById(id)
  if (!el) return
  scrollToTarget(el, {
    immediate: opts.immediate,
    onComplete: () => el.focus({ preventScroll: true }),
  })
  if (!lenis) el.focus({ preventScroll: true })
}

export function lockScroll(locked: boolean) {
  if (lenis) {
    if (locked) lenis.stop()
    else lenis.start()
  }
  document.documentElement.style.overflow = locked ? 'hidden' : ''
}

export function getScrollProgress() {
  const max = document.documentElement.scrollHeight - window.innerHeight
  return max > 0 ? window.scrollY / max : 0
}

export { ScrollTrigger, gsap }
