import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { dissolve, noise } from '../glsl'
import { PALETTE, isLow, motionOn, nightW } from '../shared'

/** Skills: the reactor the technologies orbit. Living surface, luminous veins, gyroscope rings. */
const coreVertex = /* glsl */ `
${noise}
uniform float uTime;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying float vDisp;
void main() {
  float d = snoise(normal * 1.5 + uTime * 0.35) * 0.06 + snoise(normal * 3.4 - uTime * 0.5) * 0.025;
  vDisp = d;
  vec3 p = position + normal * d;
  vObj = p;
  vec4 wp = modelMatrix * vec4(p, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vViewW = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`
const coreFragment = /* glsl */ `
${noise}
${dissolve}
uniform float uTime;
uniform vec3 uDeep;
uniform vec3 uVein;
uniform vec3 uRim;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying float vDisp;
void main() {
  vec3 p = normalize(vObj);
  float fres = pow(1.0 - max(dot(normalize(vNormalW), normalize(vViewW)), 0.0), 2.0);
  float plasma = fbm(p * 2.6 + vec3(uTime * 0.18, -uTime * 0.12, 0.0));
  float veins = 1.0 - smoothstep(0.0, 0.025, abs(plasma));
  vec3 col = uDeep * (0.7 + vDisp * 6.0);
  col += uVein * veins * 1.6;
  col += uVein * smoothstep(0.2, 0.7, plasma) * 0.35;
  col += mix(uVein, uRim, fres) * fres * 1.8;
  col *= 0.92 + 0.08 * sin(uTime * 2.2);
  col = dissolveEdge(col, p, 3.2);
  gl_FragColor = vec4(col, 1.0);
}
`
const shellVertex = /* glsl */ `
varying vec3 vNormalV;
void main() {
  vNormalV = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const shellFragment = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacity;
varying vec3 vNormalV;
void main() {
  float i = pow(clamp(-vNormalV.z * 1.7, 0.0, 1.0), 2.4);
  gl_FragColor = vec4(uColor * i * 1.6, i * uOpacity);
}
`

export function EnergyCore() {
  const root = useRef<THREE.Group>(null!)
  const ringA = useRef<THREE.Mesh>(null!)
  const ringB = useRef<THREE.Mesh>(null!)

  const res = useMemo(() => {
    const core = new THREE.ShaderMaterial({
      vertexShader: coreVertex,
      fragmentShader: coreFragment,
      uniforms: {
        uTime: { value: 0 },
        uReveal: { value: 0 },
        uDeep: { value: new THREE.Color('#1a0c46') },
        uVein: { value: PALETTE.cyan.clone() },
        uRim: { value: new THREE.Color('#d8f9ff') },
      },
    })
    const shell = new THREE.ShaderMaterial({
      vertexShader: shellVertex,
      fragmentShader: shellFragment,
      uniforms: { uColor: { value: PALETTE.cyan.clone() }, uOpacity: { value: 0 } },
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const ring = new THREE.MeshBasicMaterial({
      color: '#7ff0ff',
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
    const ring2 = ring.clone()
    ring2.color = new THREE.Color('#b98cff')
    return { core, shell, ring, ring2 }
  }, [])

  useFrame((state, dt) => {
    const w = nightW('energy')
    root.current.visible = w > 0.003
    if (!root.current.visible) return
    const t = motionOn ? state.clock.elapsedTime : 0
    res.core.uniforms.uTime.value = t
    res.core.uniforms.uReveal.value = w
    res.shell.uniforms.uOpacity.value = w
    res.ring.opacity = w * w * 0.55
    res.ring2.opacity = w * w * 0.45
    if (motionOn) {
      ringA.current.rotation.z += dt * 0.5
      ringB.current.rotation.z -= dt * 0.35
    }
    root.current.scale.setScalar(0.6 + 0.4 * w)
  })

  const seg = isLow ? 56 : 112
  return (
    <group ref={root} visible={false}>
      <mesh material={res.core}>
        <sphereGeometry args={[0.55, seg, seg]} />
      </mesh>
      <mesh material={res.shell} scale={1.26}>
        <sphereGeometry args={[0.55, 40, 30]} />
      </mesh>
      <group rotation={[1.2, 0.3, 0]}>
        <mesh ref={ringA} material={res.ring}>
          <torusGeometry args={[0.86, 0.005, 6, 160]} />
        </mesh>
      </group>
      <group rotation={[0.5, -0.9, 0.4]}>
        <mesh ref={ringB} material={res.ring2}>
          <torusGeometry args={[0.95, 0.004, 6, 160]} />
        </mesh>
      </group>
    </group>
  )
}
