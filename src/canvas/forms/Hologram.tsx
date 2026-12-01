import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { dissolve, noise, surfaceVertex } from '../glsl'
import { motionOn, rig, nightW } from '../shared'

/** Projects: a hologram projector. Its colour follows the hovered project's accent. */
const holoFragment = /* glsl */ `
${noise}
${dissolve}
uniform float uTime;
uniform vec3 uColor;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  float fres = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewW))), 1.5);
  float scan = smoothstep(0.42, 0.5, fract(vObj.y * 16.0 - uTime * 0.9));
  float glitch = step(0.985, fract(sin(floor(uTime * 9.0)) * 43758.5453));
  float a = (fres * 0.85 + scan * 0.3 + 0.05) * (1.0 - glitch * 0.5);
  vec3 col = dissolveEdge(uColor * 1.5, vObj, 3.5);
  gl_FragColor = vec4(col, a);
}
`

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
uniform float uTime;
uniform float uOpacity;
uniform vec3 uColor;
varying float vH;
varying vec3 vNormalW;
varying vec3 vViewW;
void main() {
  float side = pow(1.0 - abs(dot(normalize(vNormalW), normalize(vViewW))), 1.3);
  float lines = 0.72 + 0.28 * sin(vH * 42.0 - uTime * 3.0);
  float a = (1.0 - vH) * smoothstep(0.0, 0.1, vH) * side * lines * 0.24 * uOpacity;
  gl_FragColor = vec4(uColor, a);
}
`

const BEAM_LENGTH = 4.6

export function Hologram() {
  const root = useRef<THREE.Group>(null!)
  const spin = useRef<THREE.Group>(null!)
  const beam = useRef<THREE.Mesh>(null!)

  const res = useMemo(() => {
    const inner = new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: holoFragment,
      uniforms: { uTime: { value: 0 }, uReveal: { value: 0 }, uColor: { value: rig.accent.clone() } },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const edges = new THREE.EdgesGeometry(new THREE.OctahedronGeometry(0.82, 0))
    const edgeMat = new THREE.LineBasicMaterial({
      color: rig.accent.clone(),
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const beamGeo = new THREE.ConeGeometry(1.7, BEAM_LENGTH, 48, 1, true)
    beamGeo.translate(0, -BEAM_LENGTH / 2, 0) // tip at the origin, widening along -Y
    const beamMat = new THREE.ShaderMaterial({
      vertexShader: beamVertex,
      fragmentShader: beamFragment,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0 },
        uLength: { value: BEAM_LENGTH },
        uColor: { value: rig.accent.clone() },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    })
    return { inner, edges, edgeMat, beamGeo, beamMat }
  }, [])

  useFrame((state, dt) => {
    const w = nightW('holo')
    root.current.visible = w > 0.003
    if (!root.current.visible) return
    const t = motionOn ? state.clock.elapsedTime : 0
    res.inner.uniforms.uTime.value = t
    res.inner.uniforms.uReveal.value = w
    res.inner.uniforms.uColor.value.copy(rig.accent)
    res.edgeMat.color.copy(rig.accent)
    res.edgeMat.opacity = w * w * 0.9
    res.beamMat.uniforms.uTime.value = t
    res.beamMat.uniforms.uOpacity.value = w * w
    res.beamMat.uniforms.uColor.value.copy(rig.accent)
    // project toward the cards: to the right on wide layouts, downward when stacked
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
