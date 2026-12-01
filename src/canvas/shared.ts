import * as THREE from 'three'
import { prefersReducedMotion, quality } from '../lib/env'
import { pointsFragment, pointsVertex } from './glsl'

export type FormId = 'planet' | 'crystal' | 'energy' | 'holo' | 'comet' | 'portal'
export const FORM_IDS: FormId[] = ['planet', 'crystal', 'energy', 'holo', 'comet', 'portal']

/** Visibility weight of each form, 0..1. Written by CoreRig, read by the forms. */
export const weights: Record<FormId, number> = {
  planet: 1,
  crystal: 0,
  energy: 0,
  holo: 0,
  comet: 0,
  portal: 0,
}

/** Frame-level rig state shared across scene components (never React state). */
export const rig = {
  /** 0 = night (cosmos), 1 = day (blueprint). Damped, so the core re-draws itself between styles. */
  day: 0,
  /** 0 = normal forms, 1 = comic forms (which handle day/night themselves). Damped like `day`. */
  comic: 0,
  /** Comic forms fade in only once their lazy chunk has loaded and compiled. */
  comicIn: 0,
  comicReady: false,
  scale: 1,
  hover: 0,
  burst: 0,
  warp: 0,
  pointerX: 0,
  pointerY: 0,
  accent: new THREE.Color('#2de2f0'),
  cometWorld: new THREE.Vector3(),
  /** Pixels per world unit at distance 1, for point sizing. */
  px: 1000,
}

export const motionOn = !prefersReducedMotion()
export const isLow = quality === 'low'

export const damp = (current: number, target: number, lambda: number, dt: number) =>
  THREE.MathUtils.lerp(current, target, 1 - Math.exp(-lambda * dt))

export const smoothstep = (a: number, b: number, x: number) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}

export const PALETTE = {
  void: new THREE.Color('#04030a'),
  indigo: new THREE.Color('#140b34'),
  violet: new THREE.Color('#7c3aed'),
  violetBright: new THREE.Color('#a259ff'),
  cyan: new THREE.Color('#2de2f0'),
  azure: new THREE.Color('#4c8dff'),
  magenta: new THREE.Color('#e879f9'),
  white: new THREE.Color('#ffffff'),
}

/** Blueprint (day) inks, matched to the CSS paper theme. */
export const BP = {
  paper: new THREE.Color('#f6f4ee'),
  shade: new THREE.Color('#d8d2c3'),
  ink: new THREE.Color('#1d1a36'),
  violet: new THREE.Color('#6d28d9'),
  teal: new THREE.Color('#0a7584'),
  magenta: new THREE.Color('#a21caf'),
  edge: new THREE.Color('#7c3aed'),
}

/** Night, day (Blueprint) and comic visibility of a form. */
export const nightW = (f: FormId) => weights[f] * (1 - rig.day) * (1 - rig.comic)
export const dayW = (f: FormId) => weights[f] * rig.day * (1 - rig.comic)
export const comicW = (f: FormId) => weights[f] * rig.comic * rig.comicIn

export function makePointsMaterial(
  colorA: THREE.Color,
  colorB: THREE.Color,
  opacity = 1,
  blending: THREE.Blending = THREE.AdditiveBlending,
) {
  return new THREE.ShaderMaterial({
    vertexShader: pointsVertex,
    fragmentShader: pointsFragment,
    uniforms: {
      uPx: { value: rig.px },
      uScale: { value: 1 },
      uColorA: { value: colorA.clone() },
      uColorB: { value: colorB.clone() },
      uOpacity: { value: opacity },
    },
    transparent: true,
    depthWrite: false,
    blending,
  })
}

/** Small seeded PRNG so the generated scene is identical on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}
