import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { surfaceVertex } from '../glsl'
import { PALETTE, isLow, makePointsMaterial, rig, nightW } from '../shared'

/** Experience: the core shrinks into a comet that rides the timeline's progress head. */
const cometFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  float ndv = max(dot(normalize(vNormalW), normalize(vViewW)), 0.0);
  vec3 col = mix(uColor, vec3(1.0), pow(ndv, 3.0)) * 1.6;
  gl_FragColor = vec4(col, uOpacity);
}
`

export function Comet() {
  const root = useRef<THREE.Group>(null!)
  const head = useRef<THREE.Mesh>(null!)
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: cometFragment,
        uniforms: { uColor: { value: PALETTE.cyan.clone() }, uOpacity: { value: 0 } },
        transparent: true,
      }),
    [],
  )

  useFrame(() => {
    const w = nightW('comet')
    head.current.getWorldPosition(rig.cometWorld)
    root.current.visible = w > 0.003
    if (!root.current.visible) return
    mat.uniforms.uOpacity.value = w
    root.current.scale.setScalar(0.3 + 0.7 * w)
  })

  return (
    <group ref={root} visible={false}>
      <mesh ref={head} material={mat}>
        <sphereGeometry args={[0.4, 32, 32]} />
      </mesh>
    </group>
  )
}

const COUNT = isLow ? 26 : 48

/** World-space particle trail behind the comet: a spring chain that collapses when the comet rests. */
export function CometTrail() {
  const pointsRef = useRef<THREE.Points>(null!)
  const { geo, mat, history } = useMemo(() => {
    const pos = new Float32Array(COUNT * 3)
    const size = new Float32Array(COUNT)
    const alpha = new Float32Array(COUNT)
    const tint = new Float32Array(COUNT)
    for (let i = 0; i < COUNT; i++) {
      const f = i / COUNT
      size[i] = 0.9 * (1 - f * 0.85)
      alpha[i] = Math.pow(1 - f, 1.5)
      tint[i] = f
    }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1))
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(alpha, 1))
    geo.setAttribute('aTint', new THREE.BufferAttribute(tint, 1))
    const mat = makePointsMaterial(PALETTE.cyan, PALETTE.violetBright, 0)
    const history = Array.from({ length: COUNT }, () => new THREE.Vector3())
    return { geo, mat, history }
  }, [])

  useFrame(() => {
    const w = nightW('comet')
    history[0].copy(rig.cometWorld)
    for (let i = 1; i < COUNT; i++) history[i].lerp(history[i - 1], 0.42)
    pointsRef.current.visible = w > 0.02
    if (!pointsRef.current.visible) return
    const arr = geo.attributes.position.array as Float32Array
    for (let i = 0; i < COUNT; i++) {
      arr[i * 3] = history[i].x
      arr[i * 3 + 1] = history[i].y
      arr[i * 3 + 2] = history[i].z
    }
    geo.attributes.position.needsUpdate = true
    mat.uniforms.uOpacity.value = w
    mat.uniforms.uPx.value = rig.px
    mat.uniforms.uScale.value = rig.scale
  })

  return <points ref={pointsRef} geometry={geo} material={mat} frustumCulled={false} />
}
