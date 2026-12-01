import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { damp, isLow, motionOn, rig, rng } from './shared'

const vertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
attribute vec3 aColor;
uniform float uTime;
uniform float uTravel;
uniform float uWarp;
uniform float uPx;
uniform float uDpr;
varying vec3 vColor;
varying float vTwinkle;
void main() {
  vec3 p = position;
  p.z = mod(p.z + uTravel + 90.0, 100.0) - 90.0;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float s = aSize * uPx / max(-mv.z, 0.5);
  gl_PointSize = min(s * (1.0 + uWarp * 2.5), 6.0 * uDpr + uWarp * 30.0);
  vTwinkle = 0.65 + 0.35 * sin(uTime * (0.6 + fract(aPhase * 13.0) * 2.2) + aPhase * 6.2831);
  vColor = aColor;
}
`
const fragment = /* glsl */ `
uniform float uWarp;
uniform float uNight;
varying vec3 vColor;
varying float vTwinkle;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float core = 1.0 - smoothstep(0.0, 0.18, d);
  float glow = 1.0 - smoothstep(0.0, 0.5, d);
  float a = (core + glow * 0.35) * vTwinkle * uNight;
  gl_FragColor = vec4(vColor * (1.0 + uWarp), a);
}
`

const PALETTE = ['#ffffff', '#cfd8ff', '#b9a4ff', '#8fe9ff', '#ffffff', '#e6dcff']

export function Starfield() {
  const group = useRef<THREE.Group>(null!)
  const travel = useRef(0)
  const maxScroll = useRef(1)
  const frame = useRef(0)

  const { geo, mat } = useMemo(() => {
    const count = isLow ? 1100 : 2800
    const rand = rng(1337)
    const pos = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const phase = new Float32Array(count)
    const color = new Float32Array(count * 3)
    const c = new THREE.Color()
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * 140
      pos[i * 3 + 1] = (rand() - 0.5) * 90
      pos[i * 3 + 2] = -rand() * 100 + 10
      size[i] = 0.05 + Math.pow(rand(), 3) * 0.22
      phase[i] = rand()
      c.set(PALETTE[Math.floor(rand() * PALETTE.length)])
      color[i * 3] = c.r
      color[i * 3 + 1] = c.g
      color[i * 3 + 2] = c.b
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    geo.setAttribute('aColor', new THREE.BufferAttribute(color, 3))
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uTime: { value: 0 },
        uTravel: { value: 0 },
        uWarp: { value: 0 },
        uPx: { value: rig.px },
        uDpr: { value: 1 },
        uNight: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { geo, mat }
  }, [])

  useFrame((state, dt) => {
    if (frame.current++ % 30 === 0) {
      maxScroll.current = Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
    }
    const progress = window.scrollY / maxScroll.current
    if (motionOn) travel.current += dt * (0.35 + rig.warp * rig.warp * 95)
    mat.uniforms.uTime.value = motionOn ? state.clock.elapsedTime : 0
    mat.uniforms.uTravel.value = travel.current
    mat.uniforms.uWarp.value = rig.warp
    mat.uniforms.uPx.value = rig.px
    mat.uniforms.uDpr.value = state.viewport.dpr
    // comic night keeps a quieter sky so the inked forms read first
    mat.uniforms.uNight.value = (1 - rig.day) * (1 - rig.comic * 0.45)
    const g = group.current
    g.visible = rig.day < 0.999
    g.rotation.x = damp(g.rotation.x, progress * 0.55 + rig.pointerY * 0.04, 2, dt)
    g.rotation.y = damp(g.rotation.y, -rig.pointerX * 0.06 + progress * 0.25, 2, dt)
  })

  return (
    <group ref={group}>
      <points geometry={geo} material={mat} frustumCulled={false} />
    </group>
  )
}
