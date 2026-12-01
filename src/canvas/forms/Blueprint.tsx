import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { aaLine, facetFragment, pointsFragment, surfaceVertex, topoFragment } from '../glsl'
import { BP, dayW, isLow, makePointsMaterial, motionOn, rig, rng } from '../shared'
import { RING_TILT, SATELLITES, makeRingGeo, makeTrailGeo, type SatelliteCfg } from './Planet'
import { spiralVertex } from './Portal'

/**
 * Day mode: every form of the core re-drawn as an architect's plate. Ink contours, dashed orbits,
 * paper facets. Each mirrors its night twin's size and motion, and fades in with the same dissolve.
 */

interface TopoOpts {
  freq?: number
  noiseScale?: number
  speed?: number
  grid?: number
  rim?: number
  alpha?: number
  ink?: THREE.Color
  line?: THREE.Color
  transparent?: boolean
}

function makeTopo(o: TopoOpts = {}) {
  const transparent = o.transparent ?? false
  return new THREE.ShaderMaterial({
    vertexShader: surfaceVertex,
    fragmentShader: topoFragment,
    uniforms: {
      uTime: { value: 0 },
      uReveal: { value: 0 },
      uSpeed: { value: o.speed ?? 0.035 },
      uFreq: { value: o.freq ?? 9 },
      uNoiseScale: { value: o.noiseScale ?? 2.1 },
      uGrid: { value: o.grid ?? 0 },
      uRim: { value: o.rim ?? 1 },
      uAlpha: { value: o.alpha ?? 1 },
      uPaper: { value: BP.paper.clone() },
      uShade: { value: BP.shade.clone() },
      uInk: { value: (o.ink ?? BP.ink).clone() },
      uLine: { value: (o.line ?? BP.violet).clone() },
      uEdge: { value: BP.edge.clone() },
    },
    transparent,
    depthWrite: !transparent,
  })
}

const inkLine = (color: THREE.Color) =>
  new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })
const inkMesh = (color: THREE.Color) =>
  new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })
const inkPoints = (a = BP.ink, b = BP.violet) => makePointsMaterial(a, b, 0, THREE.NormalBlending)

/** A dashed circle in the XY plane (orbits, guides). */
function dashedCircle(r: number, color: THREE.Color, dash = 0.035, gap = 0.03) {
  const pts: THREE.Vector3[] = []
  for (let i = 0; i <= 160; i++) {
    const a = (i / 160) * Math.PI * 2
    pts.push(new THREE.Vector3(Math.cos(a) * r, Math.sin(a) * r, 0))
  }
  const geo = new THREE.BufferGeometry().setFromPoints(pts)
  const mat = new THREE.LineDashedMaterial({ color, dashSize: dash, gapSize: gap, transparent: true, opacity: 0, depthWrite: false })
  const line = new THREE.Line(geo, mat)
  line.computeLineDistances()
  return { line, mat }
}

const show = (root: THREE.Object3D, w: number) => {
  root.visible = w > 0.003
  return root.visible
}

/* ---------- Planet: a topographic survey of the night planet ---------- */

function BPSatellite({ cfg }: { cfg: SatelliteCfg }) {
  const spin = useRef<THREE.Group>(null!)
  const res = useMemo(() => {
    const dot = inkMesh(BP.ink)
    const trail = inkPoints()
    const orbit = dashedCircle(cfg.r, BP.ink)
    return { dot, trail, trailGeo: makeTrailGeo(cfg), orbit }
  }, [cfg])

  useFrame((state) => {
    const w = dayW('planet')
    const t = motionOn ? state.clock.elapsedTime : 0
    spin.current.rotation.z = cfg.phase + t * cfg.speed
    res.dot.opacity = w
    res.trail.uniforms.uOpacity.value = w * 0.5
    res.trail.uniforms.uPx.value = rig.px
    res.trail.uniforms.uScale.value = rig.scale
    res.orbit.mat.opacity = w * 0.35
  })

  return (
    <group rotation={[cfg.tilt[0], cfg.tilt[1], cfg.tilt[2]]}>
      <primitive object={res.orbit.line} />
      <group ref={spin}>
        <mesh position={[cfg.r, 0, 0]} material={res.dot}>
          <sphereGeometry args={[cfg.size * 0.8, 16, 16]} />
        </mesh>
        <points geometry={res.trailGeo} material={res.trail} />
      </group>
    </group>
  )
}

export function BlueprintPlanet() {
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Mesh>(null!)
  const ring = useRef<THREE.Group>(null!)
  const res = useMemo(
    () => ({
      surface: makeTopo({ freq: 9, grid: 1, rim: 1 }),
      ringMat: inkPoints(BP.ink, BP.violet),
      ringGeo: makeRingGeo(),
      outline: dashedCircle(0.62, BP.violet, 0.02, 0.025),
    }),
    [],
  )

  useFrame((state, dt) => {
    const w = dayW('planet')
    if (!show(root.current, w)) return
    res.surface.uniforms.uTime.value = motionOn ? state.clock.elapsedTime : 0
    res.surface.uniforms.uReveal.value = w
    res.ringMat.uniforms.uOpacity.value = w * 0.85
    res.ringMat.uniforms.uPx.value = rig.px
    res.ringMat.uniforms.uScale.value = rig.scale
    res.outline.mat.opacity = w * 0.45
    if (motionOn) {
      body.current.rotation.y += dt * 0.06
      ring.current.rotation.y += dt * 0.035
      res.outline.line.rotation.z -= dt * 0.04
    }
    root.current.scale.setScalar(0.55 + 0.45 * w)
  })

  return (
    <group ref={root} visible={false}>
      <mesh ref={body} material={res.surface} rotation={[0.25, 0, 0.18]}>
        <sphereGeometry args={[0.5, isLow ? 48 : 96, isLow ? 32 : 64]} />
      </mesh>
      <primitive object={res.outline.line} />
      <group rotation={[RING_TILT[0], RING_TILT[1], RING_TILT[2]]}>
        <group ref={ring}>
          <points geometry={res.ringGeo} material={res.ringMat} />
        </group>
      </group>
      {SATELLITES.map((s) => (
        <BPSatellite key={s.color} cfg={s} />
      ))}
    </group>
  )
}

/* ---------- Crystal: paper facets, ink edges, a contoured creative core inside ---------- */

export function BlueprintCrystal() {
  const root = useRef<THREE.Group>(null!)
  const shell = useRef<THREE.Group>(null!)
  const scaffold = useRef<THREE.LineSegments>(null!)
  const res = useMemo(() => {
    const base = new THREE.IcosahedronGeometry(0.72, 0)
    const ico = base.index ? base.toNonIndexed() : base
    ico.computeVertexNormals()
    const faces = new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: facetFragment,
      uniforms: {
        uReveal: { value: 0 },
        uEdge: { value: BP.edge.clone() },
        uPaper: { value: BP.paper.clone() },
        uShade: { value: BP.shade.clone() },
        uAlpha: { value: 0.55 },
      },
      transparent: true,
      depthWrite: false,
    })
    return {
      ico,
      faces,
      edges: new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.722, 0)),
      scaffoldGeo: new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.98, 1)),
      edgeMat: inkLine(BP.ink),
      scaffoldMat: inkLine(BP.violet),
      inner: makeTopo({ freq: 6, speed: 0.45, ink: BP.violet, line: BP.magenta, rim: 0.9 }),
    }
  }, [])

  useFrame((state, dt) => {
    const w = dayW('crystal')
    if (!show(root.current, w)) return
    res.faces.uniforms.uReveal.value = w
    res.inner.uniforms.uReveal.value = Math.min(1, w * 1.15)
    res.inner.uniforms.uTime.value = motionOn ? state.clock.elapsedTime : 0
    res.edgeMat.opacity = w * w * 0.9
    res.scaffoldMat.opacity = w * w * 0.3
    if (motionOn) {
      shell.current.rotation.y += dt * 0.22
      shell.current.rotation.x += dt * 0.08
      scaffold.current.rotation.y -= dt * 0.05
      scaffold.current.rotation.z += dt * 0.03
    }
    root.current.scale.setScalar(0.7 + 0.3 * w)
  })

  return (
    <group ref={root} visible={false}>
      <mesh material={res.inner} renderOrder={1}>
        <sphereGeometry args={[0.3, 48, 48]} />
      </mesh>
      <group ref={shell}>
        <mesh geometry={res.ico} material={res.faces} renderOrder={2} />
        <lineSegments geometry={res.edges} material={res.edgeMat} renderOrder={3} />
      </group>
      <lineSegments ref={scaffold} geometry={res.scaffoldGeo} material={res.scaffoldMat} />
    </group>
  )
}

/* ---------- Energy core: fast-moving contours, gyroscope rings in ink ---------- */

export function BlueprintEnergy() {
  const root = useRef<THREE.Group>(null!)
  const ringA = useRef<THREE.Mesh>(null!)
  const ringB = useRef<THREE.Mesh>(null!)
  const res = useMemo(
    () => ({
      core: makeTopo({ freq: 12, noiseScale: 2.6, speed: 0.25, line: BP.teal, rim: 1 }),
      ringA: inkMesh(BP.teal),
      ringB: inkMesh(BP.violet),
    }),
    [],
  )

  useFrame((state, dt) => {
    const w = dayW('energy')
    if (!show(root.current, w)) return
    res.core.uniforms.uTime.value = motionOn ? state.clock.elapsedTime : 0
    res.core.uniforms.uReveal.value = w
    res.ringA.opacity = w * w * 0.8
    res.ringB.opacity = w * w * 0.7
    if (motionOn) {
      ringA.current.rotation.z += dt * 0.5
      ringB.current.rotation.z -= dt * 0.35
    }
    root.current.scale.setScalar(0.6 + 0.4 * w)
  })

  return (
    <group ref={root} visible={false}>
      <mesh material={res.core}>
        <sphereGeometry args={[0.55, isLow ? 56 : 96, isLow ? 56 : 96]} />
      </mesh>
      <group rotation={[1.2, 0.3, 0]}>
        <mesh ref={ringA} material={res.ringA}>
          <torusGeometry args={[0.86, 0.006, 6, 160]} />
        </mesh>
      </group>
      <group rotation={[0.5, -0.9, 0.4]}>
        <mesh ref={ringB} material={res.ringB}>
          <torusGeometry args={[0.95, 0.005, 6, 160]} />
        </mesh>
      </group>
    </group>
  )
}

/* ---------- Hologram: an ink projector, tinted by the hovered project ---------- */

const beamVertex = /* glsl */ `
uniform float uLength;
varying float vH;
varying vec3 vNormalW;
varying vec3 vViewW;
void main() {
  vH = -position.y / uLength;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vViewW = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`
const beamFragment = /* glsl */ `
${aaLine}
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;
varying float vH;
varying vec3 vNormalW;
varying vec3 vViewW;
void main() {
  float side = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewW))), 1.3);
  float hatch = aaLine(vH * 24.0 - uTime * 0.6, 0.8);
  float a = (1.0 - vH) * smoothstep(0.0, 0.1, vH) * (side * 0.14 + hatch * 0.06) * uOpacity;
  gl_FragColor = vec4(uColor, a);
  #include <colorspace_fragment>
}
`
const BEAM_LENGTH = 4.6

export function BlueprintHolo() {
  const root = useRef<THREE.Group>(null!)
  const spin = useRef<THREE.Group>(null!)
  const beam = useRef<THREE.Mesh>(null!)
  const res = useMemo(() => {
    const beamGeo = new THREE.ConeGeometry(1.7, BEAM_LENGTH, 48, 1, true)
    beamGeo.translate(0, -BEAM_LENGTH / 2, 0)
    return {
      inner: makeTopo({ freq: 8, speed: 0.1, rim: 1 }),
      edges: new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.82, 0)),
      edgeMat: inkLine(BP.ink),
      beamGeo,
      beamMat: new THREE.ShaderMaterial({
        vertexShader: beamVertex,
        fragmentShader: beamFragment,
        uniforms: {
          uTime: { value: 0 },
          uOpacity: { value: 0 },
          uLength: { value: BEAM_LENGTH },
          uColor: { value: BP.violet.clone() },
        },
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
      }),
      tint: new THREE.Color(),
    }
  }, [])

  useFrame((state, dt) => {
    const w = dayW('holo')
    if (!show(root.current, w)) return
    const t = motionOn ? state.clock.elapsedTime : 0
    res.tint.copy(rig.accent).lerp(BP.ink, 0.45)
    res.inner.uniforms.uTime.value = t
    res.inner.uniforms.uReveal.value = w
    res.inner.uniforms.uLine.value.copy(res.tint)
    res.edgeMat.color.copy(res.tint)
    res.edgeMat.opacity = w * w
    res.beamMat.uniforms.uTime.value = t
    res.beamMat.uniforms.uOpacity.value = w * w
    res.beamMat.uniforms.uColor.value.copy(res.tint)
    beam.current.rotation.z = state.size.width >= 1024 ? Math.PI / 2 : 0
    if (motionOn) spin.current.rotation.y += dt * 0.6
    root.current.scale.setScalar(0.6 + 0.4 * w)
  })

  return (
    <group ref={root} visible={false}>
      <group ref={spin}>
        <mesh material={res.inner}>
          <sphereGeometry args={[0.46, 40, 40]} />
        </mesh>
        <lineSegments geometry={res.edges} material={res.edgeMat} />
      </group>
      <mesh ref={beam} geometry={res.beamGeo} material={res.beamMat} />
    </group>
  )
}

/* ---------- Comet: an ink plot point with a dotted path ---------- */

export function BlueprintComet() {
  const root = useRef<THREE.Group>(null!)
  const res = useMemo(() => ({ head: inkMesh(BP.ink), ring: inkMesh(BP.violet) }), [])
  useFrame(() => {
    const w = dayW('comet')
    if (!show(root.current, w)) return
    res.head.opacity = w
    res.ring.opacity = w * 0.8
    root.current.scale.setScalar(0.3 + 0.7 * w)
  })
  return (
    <group ref={root} visible={false}>
      <mesh material={res.head}>
        <sphereGeometry args={[0.34, 24, 24]} />
      </mesh>
      <mesh material={res.ring}>
        <torusGeometry args={[0.7, 0.035, 8, 64]} />
      </mesh>
    </group>
  )
}

const TRAIL_COUNT = isLow ? 26 : 48

export function BlueprintCometTrail() {
  const ref = useRef<THREE.Points>(null!)
  const { geo, mat, history } = useMemo(() => {
    const pos = new Float32Array(TRAIL_COUNT * 3)
    const size = new Float32Array(TRAIL_COUNT)
    const alpha = new Float32Array(TRAIL_COUNT)
    const tint = new Float32Array(TRAIL_COUNT)
    for (let i = 0; i < TRAIL_COUNT; i++) {
      const f = i / TRAIL_COUNT
      size[i] = 0.55 * (1 - f * 0.7)
      alpha[i] = Math.pow(1 - f, 1.3)
      tint[i] = f
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1))
    geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1))
    return { geo, mat: inkPoints(), history: Array.from({ length: TRAIL_COUNT }, () => new THREE.Vector3()) }
  }, [])

  useFrame(() => {
    const w = dayW('comet')
    history[0].copy(rig.cometWorld)
    for (let i = 1; i < TRAIL_COUNT; i++) history[i].lerp(history[i - 1], 0.42)
    ref.current.visible = w > 0.02
    if (!ref.current.visible) return
    const arr = geo.attributes.position.array as Float32Array
    for (let i = 0; i < TRAIL_COUNT; i++) {
      arr[i * 3] = history[i].x
      arr[i * 3 + 1] = history[i].y
      arr[i * 3 + 2] = history[i].z
    }
    geo.attributes.position.needsUpdate = true
    mat.uniforms.uOpacity.value = w
    mat.uniforms.uPx.value = rig.px
    mat.uniforms.uScale.value = rig.scale
  })

  return <points ref={ref} geometry={geo} material={mat} frustumCulled={false} />
}

/* ---------- Portal: a spiral drafted in ink, dashed guide rings, particles drawn inward ---------- */

const discVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const discFragment = /* glsl */ `
${aaLine}
uniform float uPhase;
uniform float uHover;
uniform float uBurst;
uniform float uOpacity;
uniform vec3 uPaper;
uniform vec3 uInk;
uniform vec3 uLine;
varying vec2 vUv;
void main() {
  vec2 uv = vUv * 2.0 - 1.0;
  float r = length(uv);
  if (r > 1.0) discard;
  float a = atan(uv.y, uv.x);
  // sin() keeps the spiral continuous across atan's seam
  float s = sin((a + r * 5.0 - uPhase) * 6.0);
  float arms = (1.0 - smoothstep(0.0, fwidth(s) * 1.6, abs(s))) * smoothstep(0.14, 0.4, r);
  float rings = aaLine(r * 9.0, 0.7);
  vec3 col = uPaper;
  col = mix(col, uLine, rings * 0.35);
  col = mix(col, uInk, arms * (0.7 + uHover * 0.25));
  col = mix(col, uInk, 1.0 - smoothstep(0.15, 0.17, r));
  col = mix(col, uInk, 1.0 - smoothstep(0.0, 0.012, abs(r - 0.95)));
  col = mix(col, uLine, uBurst * 0.45 * (1.0 - r));
  float alpha = (1.0 - smoothstep(0.97, 1.0, r)) * uOpacity;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}
`

export function BlueprintPortal() {
  const root = useRef<THREE.Group>(null!)
  const phase = useRef(0)
  const res = useMemo(() => {
    const count = isLow ? 220 : 520
    const rand = rng(42)
    const pos = new Float32Array(count * 3)
    const angle = new Float32Array(count)
    const speed = new Float32Array(count)
    const offset = new Float32Array(count)
    const size = new Float32Array(count)
    const alpha = new Float32Array(count).fill(1)
    for (let i = 0; i < count; i++) {
      angle[i] = rand() * Math.PI * 2
      speed[i] = 0.06 + rand() * 0.09
      offset[i] = rand()
      size[i] = 0.01 + rand() * 0.022
    }
    const spiralGeo = new THREE.BufferGeometry()
    spiralGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    spiralGeo.setAttribute('aAngle', new THREE.BufferAttribute(angle, 1))
    spiralGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1))
    spiralGeo.setAttribute('aOffset', new THREE.BufferAttribute(offset, 1))
    spiralGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    spiralGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1))
    return {
      disc: new THREE.ShaderMaterial({
        vertexShader: discVertex,
        fragmentShader: discFragment,
        uniforms: {
          uPhase: { value: 0 },
          uHover: { value: 0 },
          uBurst: { value: 0 },
          uOpacity: { value: 0 },
          uPaper: { value: BP.paper.clone() },
          uInk: { value: BP.ink.clone() },
          uLine: { value: BP.violet.clone() },
        },
        transparent: true,
        depthWrite: false,
      }),
      ring: inkMesh(BP.ink),
      guide: dashedCircle(1.08, BP.violet, 0.05, 0.04),
      spiralGeo,
      spiral: new THREE.ShaderMaterial({
        vertexShader: spiralVertex,
        fragmentShader: pointsFragment,
        uniforms: {
          uPhase: { value: 0 },
          uPx: { value: rig.px },
          uScale: { value: 1 },
          uColorA: { value: BP.violet.clone() },
          uColorB: { value: BP.ink.clone() },
          uOpacity: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
      }),
    }
  }, [])

  useFrame((_, dt) => {
    const w = dayW('portal')
    if (!show(root.current, w)) return
    if (motionOn) phase.current += dt * (0.55 + rig.hover * 1.2 + rig.burst * 3)
    res.disc.uniforms.uPhase.value = phase.current
    res.disc.uniforms.uHover.value = rig.hover
    res.disc.uniforms.uBurst.value = rig.burst
    res.disc.uniforms.uOpacity.value = w
    res.ring.opacity = w
    res.guide.mat.opacity = w * (0.45 + rig.hover * 0.4)
    if (motionOn) res.guide.line.rotation.z -= dt * (0.08 + rig.hover * 0.3)
    res.spiral.uniforms.uPhase.value = phase.current * 1.6
    res.spiral.uniforms.uPx.value = rig.px
    res.spiral.uniforms.uScale.value = rig.scale
    res.spiral.uniforms.uOpacity.value = w * 0.9
    root.current.scale.setScalar((0.5 + 0.5 * w) * (1 + rig.hover * 0.06 + rig.burst * 0.08))
  })

  return (
    <group ref={root} visible={false}>
      <mesh material={res.disc}>
        <circleGeometry args={[0.92, 96]} />
      </mesh>
      <mesh material={res.ring}>
        <torusGeometry args={[0.94, 0.01, 8, 180]} />
      </mesh>
      <primitive object={res.guide.line} />
      <points geometry={res.spiralGeo} material={res.spiral} frustumCulled={false} />
    </group>
  )
}
