import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { PerformanceMonitor } from '@react-three/drei'
import * as THREE from 'three'
import { fallbackTo2D } from '../lib/renderMode'
import { useUniverse } from '../store/universe'
import { CoreRig } from './CoreRig'
import { Dust } from './Dust'
import { Starfield } from './Starfield'
import { isLow, motionOn, rig } from './shared'

const easeIn = (t: number) => t * t * t
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)

/** "Explore My Universe": dive into the planet, flash, arrive in About. DOM side lives in WarpOverlay. */
function WarpController() {
  useFrame((state) => {
    const at = useUniverse.getState().warpAt
    const cam = state.camera as THREE.PerspectiveCamera
    let z = 10
    let fov = 35
    let warp = 0
    if (at !== null && motionOn) {
      const t = (performance.now() - at) / 1000
      if (t < 0.85) {
        const k = easeIn(t / 0.85)
        z = 10 - 7.4 * k
        fov = 35 + 32 * k
        warp = k
      } else if (t < 1.9) {
        const k = easeOut((t - 0.85) / 1.05)
        z = 17 - 7 * k
        fov = 67 - 32 * k
        warp = 1 - k
      }
    }
    rig.warp = warp
    cam.position.z = z
    if (Math.abs(cam.fov - fov) > 1e-3) {
      cam.fov = fov
      cam.updateProjectionMatrix()
    }
  })
  return null
}

/**
 * Compile every form's shaders up front (KHR_parallel_shader_compile where available), so the
 * first trip to About/Skills/... doesn't hitch while the GPU compiles a program mid-transition.
 */
function Precompile() {
  const { gl, scene, camera } = useThree()
  useEffect(() => {
    const hidden: THREE.Object3D[] = []
    scene.traverse((o) => {
      if (!o.visible) {
        hidden.push(o)
        o.visible = true
      }
    })
    // compileAsync collects materials synchronously, so visibility can be restored immediately
    void gl.compileAsync(scene, camera).catch(() => {})
    hidden.forEach((o) => (o.visible = false))
  }, [gl, scene, camera])
  return null
}

/**
 * If the 3D can't hold ~30 fps for four seconds (while the page is focused and idle-ish),
 * swap to the 2D core for the rest of the session. Skipped when the visitor chose 3D explicitly.
 */
function FpsGuard() {
  const acc = useRef({ t: 0, frames: 0, since: -1 })
  useFrame((_, dt) => {
    const s = useUniverse.getState()
    const a = acc.current
    const now = performance.now()
    const measurable = s.phase === 'ready' && s.warpAt === null && !document.hidden && document.hasFocus()
    if (!measurable) {
      a.t = 0
      a.frames = 0
      a.since = -1
      return
    }
    if (a.since < 0) a.since = now
    if (now - a.since < 2500) return // warm-up: shader compiles and the intro settle first
    a.t += dt
    a.frames++
    if (a.t >= 4) {
      const fps = a.frames / a.t
      a.t = 0
      a.frames = 0
      if (fps < 30) fallbackTo2D('slow')
    }
  })
  return null
}

function FirstFrame() {
  const done = useRef(false)
  useFrame(() => {
    if (done.current) return
    done.current = true
    requestAnimationFrame(() => useUniverse.getState().markFirstFrame())
  })
  return null
}

/** Reduced motion renders on demand: only when something actually changes. */
function DemandInvalidator() {
  const invalidate = useThree((s) => s.invalidate)
  useEffect(() => {
    let until = 0
    let raf = 0
    const pump = () => {
      invalidate()
      if (performance.now() < until) raf = requestAnimationFrame(pump)
    }
    const burst = (ms = 600) => {
      until = performance.now() + ms
      cancelAnimationFrame(raf)
      pump()
    }
    const onEvent = () => burst()
    window.addEventListener('scroll', onEvent, { passive: true })
    window.addEventListener('resize', onEvent)
    const unsub = useUniverse.subscribe(() => burst(1200))
    burst(1200)
    return () => {
      window.removeEventListener('scroll', onEvent)
      window.removeEventListener('resize', onEvent)
      unsub()
      cancelAnimationFrame(raf)
    }
  }, [invalidate])
  return null
}

export default function CoreCanvas() {
  const [dprMax, setDprMax] = useState(isLow ? 1.25 : 1.75)
  const firstFrame = useUniverse((s) => s.firstFrame)

  useEffect(() => {
    useUniverse.getState().markSceneLoaded()
  }, [])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-0 h-lvh transition-opacity duration-[1600ms]"
      style={{ opacity: firstFrame ? 1 : 0 }}
    >
      <Canvas
        dpr={[1, dprMax]}
        camera={{ position: [0, 0, 10], fov: 35, near: 0.1, far: 200 }}
        gl={{ antialias: !isLow, alpha: true, powerPreference: 'high-performance', stencil: false }}
        frameloop={motionOn ? 'always' : 'demand'}
        onCreated={({ gl }) => {
          gl.setClearColor(0x000000, 0)
          // GPU reset, driver crash, too many contexts: carry on in 2D instead of a blank sky
          gl.domElement.addEventListener(
            'webglcontextlost',
            (e) => {
              e.preventDefault()
              fallbackTo2D('failed')
            },
            { once: true },
          )
        }}
      >
        <PerformanceMonitor onDecline={() => setDprMax(1)} flipflops={3} onFallback={() => setDprMax(1)} />
        <Starfield />
        <Dust />
        <CoreRig />
        <WarpController />
        <Precompile />
        <FirstFrame />
        <FpsGuard />
        {!motionOn && <DemandInvalidator />}
      </Canvas>
    </div>
  )
}
