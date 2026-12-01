import { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { anchors } from '../lib/anchors'
import { pointer } from '../lib/pointer'
import { useUniverse, type SectionId } from '../store/universe'
import {
  BlueprintComet,
  BlueprintCometTrail,
  BlueprintCrystal,
  BlueprintEnergy,
  BlueprintHolo,
  BlueprintPlanet,
  BlueprintPortal,
} from './forms/Blueprint'
import { Comet, CometTrail } from './forms/Comet'
import { Crystal } from './forms/Crystal'
import { EnergyCore } from './forms/EnergyCore'
import { Halo } from './forms/Halo'
import { Hologram } from './forms/Hologram'
import { Planet } from './forms/Planet'
import { Portal } from './forms/Portal'
import { FORM_IDS, type FormId, damp, motionOn, rig, smoothstep, weights } from './shared'

// Comic forms are their own chunk: only visitors who switch comic style on download and compile them.
const ComicForms = lazy(() => import('./forms/Comic').then((mod) => ({ default: mod.ComicForms })))
const ComicTrail = lazy(() => import('./forms/Comic').then((mod) => ({ default: mod.ComicCometTrail })))

const SECTION_FORM: Record<SectionId, FormId> = {
  hero: 'planet',
  about: 'crystal',
  skills: 'energy',
  projects: 'holo',
  experience: 'comet',
  contact: 'portal',
}

const FOV = 35
const CAM_Z = 10
const VIS_H = 2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)) * CAM_Z

/**
 * The guide. Every frame it reads the active section's anchor element, converts its
 * screen rect to world space, and flies there. Long damping right after a section change
 * (the journey), tight damping once it has arrived (glued to the layout while you read).
 */
export function CoreRig() {
  const group = useRef<THREE.Group>(null!)
  const tilt = useRef<THREE.Group>(null!)
  const local = useRef({ section: 'hero' as SectionId, since: 0, init: false })
  const target = useMemo(() => new THREE.Vector3(), [])
  const accentTarget = useMemo(() => new THREE.Color(), [])
  const comicOn = useUniverse((s) => s.comic)
  // once loaded, the comic forms stay mounted so switching back and forth is instant
  const [comicMounted, setComicMounted] = useState(comicOn)
  useEffect(() => {
    if (comicOn) setComicMounted(true)
  }, [comicOn])

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 1 / 20)
    const { section, portalHover, portalBurstAt, accent, theme, comic } = useUniverse.getState()
    const l = local.current
    const dayTarget = theme === 'light' ? 1 : 0
    // first frame: start in the saved theme without a transition
    rig.day = l.init ? damp(rig.day, dayTarget, motionOn ? 2.4 : 40, dt) : dayTarget
    // Comic: the normal forms hold until the comic ones are compiled, then the two dissolve across.
    // On a load that starts in comic style the normal forms never show; the comic ones fade in when ready.
    const comicTarget = comic ? 1 : 0
    if (!l.init) rig.comic = comicTarget
    else if (!comic || rig.comicReady) rig.comic = damp(rig.comic, comicTarget, motionOn ? 2.4 : 40, dt)
    rig.comicIn = damp(rig.comicIn, rig.comicReady ? 1 : 0, motionOn ? 3 : 40, dt)
    if (section !== l.section) {
      l.section = section
      l.since = 0
    } else l.since += dt

    const { width, height } = state.size
    const visW = (VIS_H * width) / height
    rig.px = state.gl.domElement.height / (2 * Math.tan(THREE.MathUtils.degToRad(FOV / 2)))

    // smoothed pointer for every consumer
    rig.pointerX = damp(rig.pointerX, pointer.nx, 3, dt)
    rig.pointerY = damp(rig.pointerY, pointer.ny, 3, dt)

    const g = group.current
    let radius = g.scale.x
    const el = anchors.get(section)
    if (el) {
      const r = el.getBoundingClientRect()
      if (r.width > 0 && r.height > 0) {
        target.set(((r.left + r.width / 2) / width - 0.5) * visW, (0.5 - (r.top + r.height / 2) / height) * VIS_H, 0)
        radius = (Math.min(r.width, r.height) / height) * VIS_H * 0.5
      }
    }
    if (section === 'hero') {
      target.x += rig.pointerX * 0.16
      target.y += rig.pointerY * 0.1
    }

    if (!l.init && el) {
      g.position.copy(target)
      g.scale.setScalar(radius)
      l.init = true
    }

    const lambda = motionOn ? THREE.MathUtils.lerp(2.8, 16, smoothstep(0.7, 1.6, l.since)) : 60
    const k = 1 - Math.exp(-lambda * dt)
    g.position.lerp(target, k)
    g.scale.setScalar(THREE.MathUtils.lerp(g.scale.x, radius, k))
    rig.scale = g.scale.x

    const active = SECTION_FORM[section]
    for (const f of FORM_IDS) weights[f] = damp(weights[f], f === active ? 1 : 0, motionOn ? 3.2 : 14, dt)

    const t = tilt.current
    t.rotation.y = damp(t.rotation.y, rig.pointerX * 0.45, 2.5, dt)
    t.rotation.x = damp(t.rotation.x, -rig.pointerY * 0.3, 2.5, dt)

    rig.hover = damp(rig.hover, portalHover ? 1 : 0, 4, dt)
    rig.burst = Math.exp(-(performance.now() - portalBurstAt) / 500)
    accentTarget.set(accent)
    rig.accent.lerp(accentTarget, 1 - Math.exp(-4 * dt))
  })

  return (
    <>
      <group ref={group}>
        <group ref={tilt}>
          <Halo />
          <Planet />
          <Crystal />
          <EnergyCore />
          <Hologram />
          <Portal />
          <Comet />
          <BlueprintPlanet />
          <BlueprintCrystal />
          <BlueprintEnergy />
          <BlueprintHolo />
          <BlueprintPortal />
          <BlueprintComet />
          {comicMounted && (
            <Suspense fallback={null}>
              <ComicForms />
            </Suspense>
          )}
        </group>
      </group>
      <CometTrail />
      <BlueprintCometTrail />
      {comicMounted && (
        <Suspense fallback={null}>
          <ComicTrail />
        </Suspense>
      )}
    </>
  )
}
