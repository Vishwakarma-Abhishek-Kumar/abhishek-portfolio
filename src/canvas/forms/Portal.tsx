import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { noise, pointsFragment } from '../glsl'
import { PALETTE, isLow, motionOn, rig, rng, nightW } from '../shared'

/** Contact: the core opens into a portal. Hover speeds the vortex up; sending a message makes it flare. */
const discVertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const discFragment = /* glsl */ `
${noise}
uniform float uPhase;
uniform float uTime;
uniform float uHover;
uniform float uBurst;
uniform float uOpacity;
uniform vec3 uA;
uniform vec3 uB;
varying vec2 vUv;
void main() {
  vec2 uv = vUv * 2.0 - 1.0;
  float r = length(uv);
  if (r > 1.0) discard;
  float a = atan(uv.y, uv.x);
  float swirl = a + r * 5.0 - uPhase;
  float n = fbm(vec3(cos(swirl) * r * 1.8, sin(swirl) * r * 1.8, uTime * 0.12));
  float arms = 0.5 + 0.5 * sin(swirl * 3.0 + n * 3.0);
  vec3 col = mix(uA, uB, smoothstep(-0.2, 0.7, n + arms * 0.3));
  col *= (0.3 + arms * 0.95) * smoothstep(0.12, 0.72, r);
  float horizon = 1.0 - smoothstep(0.0, 0.44 - uHover * 0.06, r);
  col = mix(col, vec3(0.006, 0.0, 0.018), horizon * 0.96);
  float rim = smoothstep(0.8, 0.95, r) * (1.0 - smoothstep(0.95, 1.0, r));
  col += uB * rim * (1.1 + uHover * 0.9 + uBurst * 2.5);
  col += uB * uBurst * 0.35 * (1.0 - r);
  float alpha = (1.0 - smoothstep(0.96, 1.0, r)) * uOpacity;
  gl_FragColor = vec4(col, alpha);
}
`
const ringVertex = /* glsl */ `
varying float vAngle;
void main() {
  vAngle = atan(position.y, position.x);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const ringFragment = /* glsl */ `
uniform float uPhase;
uniform float uOpacity;
uniform float uHover;
uniform vec3 uColor;
varying float vAngle;
void main() {
  float pulse = 0.5 + 0.5 * sin(vAngle * 10.0 - uPhase * 4.0);
  gl_FragColor = vec4(uColor * (0.8 + pulse * 1.3 + uHover * 0.8), uOpacity);
}
`
export const spiralVertex = /* glsl */ `
attribute float aAngle;
attribute float aSpeed;
attribute float aOffset;
attribute float aSize;
uniform float uPhase;
uniform float uPx;
uniform float uScale;
varying float vAlpha;
varying float vTint;
void main() {
  float life = fract(aOffset + uPhase * aSpeed);
  float r = mix(1.32, 0.1, life);
  float ang = aAngle + life * 4.5;
  vec3 p = vec3(cos(ang) * r, sin(ang) * r, sin(aAngle * 5.0) * 0.12 * (1.0 - life));
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uScale * uPx / -mv.z, 0.0, 48.0);
  vAlpha = smoothstep(0.0, 0.15, life) * (1.0 - smoothstep(0.75, 1.0, life));
  vTint = life;
}
`

export function Portal() {
  const root = useRef<THREE.Group>(null!)
  const phase = useRef(0)

  const res = useMemo(() => {
    const disc = new THREE.ShaderMaterial({
      vertexShader: discVertex,
      fragmentShader: discFragment,
      uniforms: {
        uPhase: { value: 0 },
        uTime: { value: 0 },
        uHover: { value: 0 },
        uBurst: { value: 0 },
        uOpacity: { value: 0 },
        uA: { value: PALETTE.violet.clone() },
        uB: { value: PALETTE.cyan.clone() },
      },
      transparent: true,
      depthWrite: false,
    })
    const ring = new THREE.ShaderMaterial({
      vertexShader: ringVertex,
      fragmentShader: ringFragment,
      uniforms: {
        uPhase: { value: 0 },
        uOpacity: { value: 0 },
        uHover: { value: 0 },
        uColor: { value: PALETTE.cyan.clone() },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const outer = new THREE.MeshBasicMaterial({
      color: '#a259ff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })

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
      size[i] = 0.012 + rand() * 0.03
    }
    const spiralGeo = new THREE.BufferGeometry()
    spiralGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    spiralGeo.setAttribute('aAngle', new THREE.BufferAttribute(angle, 1))
    spiralGeo.setAttribute('aSpeed', new THREE.BufferAttribute(speed, 1))
    spiralGeo.setAttribute('aOffset', new THREE.BufferAttribute(offset, 1))
    spiralGeo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    spiralGeo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1))
    const spiral = new THREE.ShaderMaterial({
      vertexShader: spiralVertex,
      fragmentShader: pointsFragment,
      uniforms: {
        uPhase: { value: 0 },
        uPx: { value: rig.px },
        uScale: { value: 1 },
        uColorA: { value: PALETTE.cyan.clone() },
        uColorB: { value: PALETTE.violetBright.clone() },
        uOpacity: { value: 0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    return { disc, ring, outer, spiralGeo, spiral }
  }, [])

  useFrame((state, dt) => {
    const w = nightW('portal')
    root.current.visible = w > 0.003
    if (!root.current.visible) return
    const speed = 0.55 + rig.hover * 1.2 + rig.burst * 3
    if (motionOn) phase.current += dt * speed
    const t = motionOn ? state.clock.elapsedTime : 0
    const { disc, ring, outer, spiral } = res
    disc.uniforms.uPhase.value = phase.current
    disc.uniforms.uTime.value = t
    disc.uniforms.uHover.value = rig.hover
    disc.uniforms.uBurst.value = rig.burst
    disc.uniforms.uOpacity.value = w
    ring.uniforms.uPhase.value = phase.current
    ring.uniforms.uHover.value = rig.hover
    ring.uniforms.uOpacity.value = w
    outer.opacity = w * (0.25 + rig.hover * 0.3)
    spiral.uniforms.uPhase.value = phase.current * 1.6
    spiral.uniforms.uPx.value = rig.px
    spiral.uniforms.uScale.value = rig.scale
    spiral.uniforms.uOpacity.value = w
    root.current.scale.setScalar((0.5 + 0.5 * w) * (1 + rig.hover * 0.06 + rig.burst * 0.08))
  })

  return (
    <group ref={root} visible={false}>
      <mesh material={res.disc}>
        <circleGeometry args={[0.92, 96]} />
      </mesh>
      <mesh material={res.ring}>
        <torusGeometry args={[0.94, 0.016, 10, 180]} />
      </mesh>
      <mesh material={res.outer}>
        <torusGeometry args={[1.06, 0.004, 6, 160]} />
      </mesh>
      <points geometry={res.spiralGeo} material={res.spiral} frustumCulled={false} />
    </group>
  )
}
