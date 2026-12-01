import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { dissolve, noise, surfaceVertex } from '../glsl'
import { PALETTE, motionOn, nightW } from '../shared'

/**
 * About: "engineering shell, creative core".
 * A faceted, semi-transparent icosahedron (structure) around a molten, shifting inner glow (imagination).
 */
const crystalFragment = /* glsl */ `
${noise}
${dissolve}
uniform float uTime;
uniform vec3 uA;
uniform vec3 uB;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(vViewW);
  vec3 L = normalize(vec3(-0.4, 0.7, 0.6));
  float fres = pow(1.0 - abs(dot(n, v)), 2.2);
  float band = 0.5 + 0.5 * sin(dot(n, vec3(2.1, 3.3, 1.7)) * 3.0 + uTime * 0.6);
  vec3 col = mix(uA, uB, band);
  col *= 0.32 + 0.9 * max(dot(n, L), 0.0);
  col += mix(uB, vec3(1.0), 0.3) * fres * 1.25;
  float spec = pow(max(dot(reflect(-v, n), L), 0.0), 28.0);
  col += spec * 0.9;
  float alpha = clamp(0.34 + fres * 0.6 + spec, 0.0, 1.0);
  col = dissolveEdge(col, vObj, 2.4);
  gl_FragColor = vec4(col, alpha);
}
`

const innerVertex = /* glsl */ `
${noise}
uniform float uTime;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying float vNoise;
void main() {
  float n = snoise(normal * 1.8 + uTime * 0.45);
  vNoise = n;
  vec3 p = position + normal * n * 0.07;
  vObj = p;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vViewW = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`
const innerFragment = /* glsl */ `
${noise}
${dissolve}
uniform vec3 uA;
uniform vec3 uB;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying float vNoise;
void main() {
  float fres = pow(1.0 - max(dot(normalize(vNormalW), normalize(vViewW)), 0.0), 1.6);
  vec3 col = mix(uA, uB, smoothstep(-0.5, 0.6, vNoise)) * (0.8 + fres * 1.6);
  col = dissolveEdge(col, vObj, 4.0);
  gl_FragColor = vec4(col, 1.0);
}
`

export function Crystal() {
  const root = useRef<THREE.Group>(null!)
  const shell = useRef<THREE.Group>(null!)
  const scaffold = useRef<THREE.LineSegments>(null!)

  const res = useMemo(() => {
    const base = new THREE.IcosahedronGeometry(0.72, 0)
    const ico = base.index ? base.toNonIndexed() : base // flat-shaded facets need unshared vertices
    ico.computeVertexNormals()
    const edges = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.722, 0))
    const scaffoldGeo = new THREE.EdgesGeometry(new THREE.IcosahedronGeometry(0.98, 1))
    const crystal = new THREE.ShaderMaterial({
      vertexShader: surfaceVertex,
      fragmentShader: crystalFragment,
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uA: { value: new THREE.Color('#2a1a6e') },
        uB: { value: PALETTE.cyan.clone() },
      },
      transparent: true,
      depthWrite: false,
    })
    const inner = new THREE.ShaderMaterial({
      vertexShader: innerVertex,
      fragmentShader: innerFragment,
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uA: { value: PALETTE.violet.clone() },
        uB: { value: PALETTE.magenta.clone() },
      },
    })
    const edgeMat = new THREE.LineBasicMaterial({
      color: '#9ff6ff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const scaffoldMat = new THREE.LineBasicMaterial({
      color: '#a259ff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    return { ico, edges, scaffoldGeo, crystal, inner, edgeMat, scaffoldMat }
  }, [])

  useFrame((state, dt) => {
    const w = nightW('crystal')
    root.current.visible = w > 0.003
    if (!root.current.visible) return
    const t = motionOn ? state.clock.elapsedTime : 0
    res.crystal.uniforms.uTime.value = t
    res.crystal.uniforms.uReveal.value = w
    res.inner.uniforms.uTime.value = t
    res.inner.uniforms.uReveal.value = Math.min(1, w * 1.15)
    res.edgeMat.opacity = w * w * 0.75
    res.scaffoldMat.opacity = w * w * 0.16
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
        <mesh geometry={res.ico} material={res.crystal} renderOrder={2} />
        <lineSegments geometry={res.edges} material={res.edgeMat} renderOrder={3} />
      </group>
      <lineSegments ref={scaffold} geometry={res.scaffoldGeo} material={res.scaffoldMat} />
    </group>
  )
}
