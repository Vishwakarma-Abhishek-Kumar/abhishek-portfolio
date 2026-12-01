import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { FORM_IDS, type FormId, rig, weights } from '../shared'
import { PLANET_LOOK } from './Planet'

/**
 * Cheap "bloom": one radial sprite behind the core, blended per form. No post-processing pass.
 * Night: additive glow. Day: a soft violet wash with normal blending (additive vanishes on paper).
 */
const LOOK: Record<FormId, { color: string; scale: number; intensity: number }> = {
  planet: { color: PLANET_LOOK.halo, scale: 2.5, intensity: 0.55 },
  crystal: { color: '#a259ff', scale: 2.2, intensity: 0.42 },
  energy: { color: '#2de2f0', scale: 2.6, intensity: 0.7 },
  holo: { color: '#2de2f0', scale: 2.1, intensity: 0.4 },
  comet: { color: '#2de2f0', scale: 2.8, intensity: 0.95 },
  portal: { color: '#7c3aed', scale: 2.7, intensity: 0.6 },
}

function makeHaloTexture() {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.25, 'rgba(255,255,255,0.45)')
  g.addColorStop(0.6, 'rgba(255,255,255,0.08)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  ctx.fillStyle = g
  ctx.fillRect(0, 0, size, size)
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

export function Halo() {
  const night = useRef<THREE.Sprite>(null!)
  const day = useRef<THREE.Sprite>(null!)
  const colors = useMemo(
    () => Object.fromEntries(FORM_IDS.map((f) => [f, new THREE.Color(LOOK[f].color)])) as Record<FormId, THREE.Color>,
    [],
  )
  const { nightMat, dayMat } = useMemo(() => {
    const map = makeHaloTexture()
    const nightMat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
    const dayMat = new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, color: '#8b5cf6' })
    return { nightMat, dayMat }
  }, [])
  const tmp = useMemo(() => new THREE.Color(), [])

  useFrame(() => {
    let total = 0
    let scale = 0
    let intensity = 0
    tmp.setRGB(0, 0, 0)
    for (const f of FORM_IDS) {
      const w = weights[f]
      if (w < 0.001) continue
      total += w
      scale += LOOK[f].scale * w
      intensity += LOOK[f].intensity * w
      const c = f === 'holo' ? rig.accent : colors[f]
      tmp.r += c.r * w
      tmp.g += c.g * w
      tmp.b += c.b * w
    }
    if (total <= 0) return
    const s = scale / total
    nightMat.color.setRGB(tmp.r / total, tmp.g / total, tmp.b / total)
    const plain = 1 - rig.comic // the comic forms bring their own halftone burst
    nightMat.opacity = Math.min(1, intensity) * (1 + rig.hover * 0.4 + rig.burst * 0.8) * (1 - rig.day) * plain
    dayMat.opacity = 0.22 * (1 + rig.hover * 0.5 + rig.burst) * rig.day * plain
    night.current.visible = nightMat.opacity > 0.001
    day.current.visible = dayMat.opacity > 0.001
    night.current.scale.setScalar(s)
    day.current.scale.setScalar(s * 0.9)
  })

  return (
    <>
      <sprite ref={night} material={nightMat} renderOrder={-1} />
      <sprite ref={day} material={dayMat} renderOrder={-1} />
    </>
  )
}
