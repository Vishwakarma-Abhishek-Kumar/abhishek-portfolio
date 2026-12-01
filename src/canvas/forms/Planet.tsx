import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { dissolve, noise, surfaceVertex } from '../glsl'
import { PALETTE, isLow, makePointsMaterial, motionOn, nightW, rig, rng } from '../shared'

/* ---------- Colourways (night) ---------- */

export interface PlanetLook {
  label: string
  deep: string
  mid: string
  band: string
  grid: string
  rimA: string
  rimB: string
  atmosphere: string
  halo: string
}

export const PLANET_LOOKS = {
  original: {
    label: 'Original',
    deep: '#140b34',
    mid: '#7c3aed',
    band: '#2de2f0',
    grid: '#2de2f0',
    rimA: '#7c3aed',
    rimB: '#2de2f0',
    atmosphere: '#6d8bff',
    halo: '#6a3df0',
  },
  amethyst: {
    label: 'Amethyst',
    deep: '#1c0b33',
    mid: '#8b5cf6',
    band: '#d8c8ff',
    grid: '#2de2f0',
    rimA: '#a78bfa',
    rimB: '#efe7ff',
    atmosphere: '#9d7bff',
    halo: '#7c3aed',
  },
  nebula: {
    label: 'Nebula',
    deep: '#1d0a26',
    mid: '#a21caf',
    band: '#f0abfc',
    grid: '#2de2f0',
    rimA: '#c026d3',
    rimB: '#f5d0fe',
    atmosphere: '#d052f0',
    halo: '#a21caf',
  },
  ultraviolet: {
    label: 'Ultraviolet',
    deep: '#0d0920',
    mid: '#6d28d9',
    band: '#2dd4bf',
    grid: '#2dd4bf',
    rimA: '#7c3aed',
    rimB: '#b9a3ff',
    atmosphere: '#7c3aed',
    halo: '#6d28d9',
  },
} satisfies Record<string, PlanetLook>

export type PlanetLookId = keyof typeof PLANET_LOOKS

/** Chosen colourway. The others stay here so the look can be swapped by changing this one line. */
const ACTIVE_LOOK: PlanetLookId = 'amethyst'
export const PLANET_LOOK: PlanetLook = PLANET_LOOKS[ACTIVE_LOOK]

const surfaceFragment = /* glsl */ `
${noise}
${dissolve}
uniform float uTime;
uniform vec3 uLight;
uniform vec3 uColA;
uniform vec3 uColB;
uniform vec3 uColC;
uniform vec3 uGridCol;
uniform vec3 uRimA;
uniform vec3 uRimB;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  vec3 p = normalize(vObj);
  float n = fbm(p * 2.1 + vec3(0.0, uTime * 0.035, uTime * 0.02));
  float bands = sin((p.y + n * 0.42) * 13.0) * 0.5 + 0.5;
  vec3 base = mix(uColA, uColB, smoothstep(-0.45, 0.65, n));
  base = mix(base, uColC, pow(bands, 7.0) * 0.5);

  vec3 nrm = normalize(vNormalW);
  float diff = max(dot(nrm, normalize(uLight)), 0.0);
  float night = 1.0 - smoothstep(0.0, 0.3, diff);

  // faint lat/long grid: the "digital" half of the planet
  vec2 g = abs(fract(vUv * vec2(40.0, 20.0)) - 0.5);
  float grid = 1.0 - smoothstep(0.0, 0.035, min(g.x, g.y));

  vec3 col = base * (0.16 + diff * 1.1);
  col += uGridCol * grid * (0.05 + night * 0.28);
  float sparks = smoothstep(0.78, 0.86, snoise(p * 26.0)) * night;
  col += mix(uGridCol, vec3(1.0), 0.4) * sparks * 0.9;

  float fres = pow(1.0 - max(dot(nrm, normalize(vViewW)), 0.0), 2.6);
  col += mix(uRimA, uRimB, fres) * fres * 1.4;

  col = dissolveEdge(col, p, 3.0);
  gl_FragColor = vec4(col, 1.0);
}
`

const atmosphereVertex = /* glsl */ `
varying vec3 vNormalV;
void main() {
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const atmosphereFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec3 vNormalV;
void main() {
  float i = pow(clamp(-vNormalV.z * 1.8, 0.0, 1.0), 2.2);
  gl_FragColor = vec4(uColor * i * 1.5, i * uOpacity);
}
`

const glowFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  vec3 n = normalize(vNormalW);
  float l = max(dot(n, normalize(vec3(-0.5, 0.5, 0.7))), 0.0);
  float fres = pow(1.0 - max(dot(n, normalize(vViewW)), 0.0), 2.0);
  vec3 col = uColor * (0.25 + 0.9 * l) + uColor * fres * 1.2;
  gl_FragColor = vec4(col, uOpacity);
}
`

/* ---------- Shared geometry (night + blueprint use identical layouts) ---------- */

export const SATELLITES = [
  { r: 0.74, speed: 0.5, size: 0.034, color: '#2de2f0', tilt: [1.32, 0.2, 0.32] as const, phase: 0.4 },
  { r: 0.88, speed: -0.3, size: 0.05, color: '#c084fc', tilt: [1.0, -0.1, -0.52] as const, phase: 2.2 },
  { r: 1.0, speed: 0.2, size: 0.026, color: '#7dd3fc', tilt: [1.62, 0.3, 0.12] as const, phase: 4.1 },
]
export type SatelliteCfg = (typeof SATELLITES)[number]
export const RING_TILT = [1.16, 0, -0.32] as const
const TRAIL = isLow ? 16 : 30

export function makeTrailGeo(cfg: SatelliteCfg) {
  const pos = new Float32Array(TRAIL * 3)
  const size = new Float32Array(TRAIL)
  const alpha = new Float32Array(TRAIL)
  const tint = new Float32Array(TRAIL)
  const dir = Math.sign(cfg.speed)
  for (let i = 0; i < TRAIL; i++) {
    const a = -dir * (i + 1) * 0.04
    pos[i * 3] = Math.cos(a) * cfg.r
    pos[i * 3 + 1] = Math.sin(a) * cfg.r
    pos[i * 3 + 2] = 0
    const f = i / TRAIL
    size[i] = cfg.size * 1.6 * (1 - f * 0.75)
    alpha[i] = Math.pow(1 - f, 1.7) * 0.85
    tint[i] = f
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1))
  geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1))
  return geo
}

export function makeRingGeo() {
  const count = isLow ? 380 : 900
  const rand = rng(7)
  const pos = new Float32Array(count * 3)
  const size = new Float32Array(count)
  const alpha = new Float32Array(count)
  const tint = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const band = rand()
    const r = 0.66 + Math.pow(band, 1.4) * 0.4
    const a = rand() * Math.PI * 2
    pos[i * 3] = Math.cos(a) * r
    pos[i * 3 + 1] = (rand() - 0.5) * 0.02
    pos[i * 3 + 2] = Math.sin(a) * r
    size[i] = 0.006 + rand() * 0.014
    alpha[i] = 0.35 + rand() * 0.65
    tint[i] = rand()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
  geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1))
  geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1))
  return geo
}

/* ---------- Night planet ---------- */

function Satellite({ cfg }: { cfg: SatelliteCfg }) {
  const spin = useRef<THREE.Group>(null!)
  const { glowMat, trailMat, trailGeo } = useMemo(() => {
    const glowMat = new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: glowFragment,
      uniforms: { uColor: { value: new THREE.Color(cfg.color) }, uOpacity: { value: 1 } },
      transparent: true,
    })
    const trailMat = makePointsMaterial(new THREE.Color(cfg.color), PALETTE.violetBright, 1)
    return { glowMat, trailMat, trailGeo: makeTrailGeo(cfg) }
  }, [cfg])

  useFrame((state) => {
    const w = nightW('planet')
    const t = motionOn ? state.clock.elapsedTime : 0
    spin.current.rotation.z = cfg.phase + t * cfg.speed
    glowMat.uniforms.uOpacity.value = w
    trailMat.uniforms.uOpacity.value = w
    trailMat.uniforms.uPx.value = rig.px
    trailMat.uniforms.uScale.value = rig.scale
  })

  return (
    <group rotation={[cfg.tilt[0], cfg.tilt[1], cfg.tilt[2]]}>
      <group ref={spin}>
        <mesh position={[cfg.r, 0, 0]} material={glowMat}>
          <sphereGeometry args={[cfg.size, 20, 20]} />
        </mesh>
        <points geometry={trailGeo} material={trailMat} />
      </group>
    </group>
  )
}

export function Planet() {
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Mesh>(null!)
  const ring = useRef<THREE.Group>(null!)
  const light = useMemo(() => new THREE.Vector3(-0.55, 0.45, 0.7), [])

  const { surface, atmosphere, ringMat, ringGeo } = useMemo(() => {
    const L = PLANET_LOOK
    const surface = new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: surfaceFragment,
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 1 },
        uLight: { value: light },
        uColA: { value: new THREE.Color(L.deep) },
        uColB: { value: new THREE.Color(L.mid) },
        uColC: { value: new THREE.Color(L.band) },
        uGridCol: { value: new THREE.Color(L.grid) },
        uRimA: { value: new THREE.Color(L.rimA) },
        uRimB: { value: new THREE.Color(L.rimB) },
      },
    })
    const atmosphere = new THREE.ShaderMaterial({
      vertexShader: atmosphereVertex,
      fragmentShader: atmosphereFragment,
      uniforms: { uColor: { value: new THREE.Color(L.atmosphere) }, uOpacity: { value: 1 } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const ringMat = makePointsMaterial(new THREE.Color(L.grid), PALETTE.violetBright, 1)
    return { surface, atmosphere, ringMat, ringGeo: makeRingGeo() }
  }, [light])

  useFrame((state, dt) => {
    const w = nightW('planet')
    root.current.visible = w > 0.003
    if (!root.current.visible) return
    const t = motionOn ? state.clock.elapsedTime : 0
    surface.uniforms.uTime.value = t
    surface.uniforms.uReveal.value = w
    light.set(-0.55 + rig.pointerX * 0.5, 0.45 + rig.pointerY * 0.35, 0.7).normalize()
    if (motionOn) {
      body.current.rotation.y += dt * 0.06
      ring.current.rotation.y += dt * 0.035
    }
    atmosphere.uniforms.uOpacity.value = w
    ringMat.uniforms.uOpacity.value = w
    ringMat.uniforms.uPx.value = rig.px
    ringMat.uniforms.uScale.value = rig.scale
    // the orbiting system collapses into the planet as it dissolves
    root.current.scale.setScalar(0.55 + 0.45 * w)
  })

  return (
    <group ref={root}>
      <mesh ref={body} material={surface} rotation={[0.25, 0, 0.18]}>
        <sphereGeometry args={[0.5, isLow ? 48 : 96, isLow ? 32 : 64]} />
      </mesh>
      <mesh material={atmosphere} scale={1.2}>
        <sphereGeometry args={[0.5, 48, 32]} />
      </mesh>
      <group rotation={[RING_TILT[0], RING_TILT[1], RING_TILT[2]]}>
        <group ref={ring}>
          <points geometry={ringGeo} material={ringMat} />
        </group>
      </group>
      {SATELLITES.map((s) => (
        <Satellite key={s.color} cfg={s} />
      ))}
    </group>
  )
}
