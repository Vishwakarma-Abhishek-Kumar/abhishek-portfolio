import { useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { BP, isLow, motionOn, rig, rng } from './shared'

/**
 * Interactive background particles. Drift slowly, scroll with a parallax offset,
 * and part around the pointer. All displacement happens in the vertex shader.
 */
const vertex = /* glsl */ `
attribute float aSize;
attribute float aPhase;
uniform float uTime;
uniform float uScroll;
uniform vec2 uPointer;
uniform vec2 uBounds;
uniform float uPx;
varying float vAlpha;
varying float vTint;
void main() {
  vec3 p = position;
  p.x += sin(uTime * 0.12 + aPhase * 6.2831) * 0.35;
  p.y += cos(uTime * 0.1 + aPhase * 4.0) * 0.3;
  // scroll parallax with wrap-around so particles never run out
  p.y = mod(p.y + uScroll * (0.6 + aPhase * 0.8) + uBounds.y, uBounds.y * 2.0) - uBounds.y;
  vec2 d = p.xy - uPointer;
  float dist = length(d);
  float force = 1.0 - smoothstep(0.0, 1.7, dist);
  p.xy += normalize(d + 1e-4) * force * 0.75;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = aSize * uPx / -mv.z;
  vAlpha = (0.25 + 0.75 * fract(aPhase * 7.0)) * (0.6 + force * 0.9);
  vTint = fract(aPhase * 3.0);
}
`
const fragment = /* glsl */ `
uniform vec3 uColA;
uniform vec3 uColB;
uniform float uOpacity;
varying float vAlpha;
varying float vTint;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.0, 0.5, d);
  vec3 col = mix(uColA, uColB, vTint);
  gl_FragColor = vec4(col, a * a * vAlpha * 0.55 * uOpacity);
}
`

export function Dust() {
  const { geo, mat, dayMat, pointerWorld } = useMemo(() => {
    const count = isLow ? 320 : 850
    const rand = rng(99)
    const pos = new Float32Array(count * 3)
    const size = new Float32Array(count)
    const phase = new Float32Array(count)
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (rand() - 0.5) * 16
      pos[i * 3 + 1] = (rand() - 0.5) * 10
      pos[i * 3 + 2] = -3 + rand() * 5
      size[i] = 0.012 + Math.pow(rand(), 2) * 0.03
      phase[i] = rand()
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phase, 1))
    const mat = new THREE.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uPointer: { value: new THREE.Vector2(99, 99) },
        uBounds: { value: new THREE.Vector2(8, 5) },
        uPx: { value: rig.px },
        uColA: { value: new THREE.Color(0.64, 0.35, 1.0) },
        uColB: { value: new THREE.Color(0.18, 0.89, 0.94) },
        uOpacity: { value: 1 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    // Day: the same particles as ink specks on paper (normal blending), sharing every uniform but colour.
    const dayMat = mat.clone()
    dayMat.blending = THREE.NormalBlending
    dayMat.uniforms = { ...mat.uniforms, uColA: { value: BP.ink.clone() }, uColB: { value: BP.violet.clone() }, uOpacity: { value: 0 } }
    return { geo, mat, dayMat, pointerWorld: new THREE.Vector2(99, 99) }
  }, [])

  useFrame((state, dt) => {
    const { viewport } = state
    mat.uniforms.uTime.value = motionOn ? state.clock.elapsedTime : 0
    mat.uniforms.uScroll.value = (window.scrollY / window.innerHeight) * 1.6
    mat.uniforms.uPx.value = rig.px
    mat.uniforms.uBounds.value.set(viewport.width * 0.6, viewport.height * 0.6)
    // pointer in world units on the z=0 plane
    const tx = (rig.pointerX * viewport.width) / 2
    const ty = (rig.pointerY * viewport.height) / 2
    const k = 1 - Math.exp(-8 * dt)
    pointerWorld.x += (tx - pointerWorld.x) * k
    pointerWorld.y += (ty - pointerWorld.y) * k
    mat.uniforms.uPointer.value.copy(pointerWorld)
    mat.uniforms.uOpacity.value = 1 - rig.day
    dayMat.uniforms.uOpacity.value = rig.day * 1.4
  })

  return (
    <>
      <points geometry={geo} material={mat} frustumCulled={false} visible={true} />
      <points geometry={geo} material={dayMat} frustumCulled={false} />
    </>
  )
}
