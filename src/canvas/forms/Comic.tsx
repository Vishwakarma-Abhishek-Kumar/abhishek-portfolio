import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree, type ThreeElements } from '@react-three/fiber'
import * as THREE from 'three'
import { noise, surfaceVertex } from '../glsl'
import { FORM_IDS, type FormId, comicW, isLow, motionOn, rig, rng, weights } from '../shared'
import { RING_TILT, SATELLITES, type SatelliteCfg } from './Planet'

/**
 * Comic style: every form of the core re-drawn as original comic-book hero tech. Flat cel
 * shading in three tones, Ben-Day halftone dots in the shadows (screen-space, like print), and
 * bold ink outlines (inverted hulls). Same choreography and dissolve as the other two styles.
 * This module is its own chunk and only loads once a visitor switches comic style on.
 */

/* ---------- Shared state ---------- */

const shared = {
  /** Halftone cell, in device pixels. */
  uCell: { value: 6 },
  uTime: { value: 0 },
  /** Ink outline thickness in object units for a unit-scale form (kept at a few screen pixels). */
  uOutline: { value: 0.02 },
}

const LIGHT = new THREE.Vector3(-0.5, 0.62, 0.6).normalize()
const INK = new THREE.Color('#0b0a14')
const CREAM = new THREE.Color('#f6eed8')
const EDGE = new THREE.Color('#ffd23f')

type Tone = readonly [base: string, shade: string, hi: string]
const T = {
  violet: ['#8b5cf6', '#4c1d95', '#efe6ff'],
  yellow: ['#ffd23f', '#d97706', '#fff7cc'],
  red: ['#ff4b3e', '#9f1209', '#ffd0ca'],
  blue: ['#3b82f6', '#1e3a8a', '#dbeafe'],
  cyan: ['#5cc8ff', '#0c5a94', '#e6f7ff'],
  green: ['#22c55e', '#14532d', '#d1fae5'],
  orange: ['#fb8c1f', '#9a3a07', '#ffe1bf'],
  purple: ['#a855f7', '#581c87', '#f3e8ff'],
  steel: ['#a9b6d3', '#3f4a68', '#f1f5ff'],
  copper: ['#e07a2e', '#6f2f0d', '#ffd8b0'],
  gold: ['#f5b301', '#7c4a03', '#fff1b8'],
} satisfies Record<string, Tone>

/* ---------- Shaders ---------- */

const comicChunk = /* glsl */ `
uniform float uReveal;
uniform vec3 uEdge;
uniform float uCell;
// Ben-Day dots on a 45° grid, sized by \`amount\` (0 = none, 1 = touching)
float halftone(float amount) {
  vec2 p = mat2(0.7071, -0.7071, 0.7071, 0.7071) * gl_FragCoord.xy / uCell;
  vec2 f = fract(p) - 0.5;
  float r = sqrt(clamp(amount, 0.0, 1.0)) * 0.7;
  float d = length(f);
  float aa = max(fwidth(d), 1e-3);
  return (1.0 - smoothstep(r - aa, r + aa, d)) * smoothstep(0.0, 0.04, amount);
}
vec3 comicDissolve(vec3 col, vec3 p, float scale) {
  float n = snoise(p * scale) * 0.5 + 0.5;
  float threshold = uReveal * 1.16 - 0.08;
  if (n > threshold) discard;
  float edge = 1.0 - smoothstep(0.0, 0.07, threshold - n);
  return mix(col, uEdge, edge * (1.0 - step(0.999, uReveal)));
}
`

const celFragment = /* glsl */ `
${noise}
${comicChunk}
uniform float uTime;
uniform vec3 uLight;
uniform vec3 uBase;
uniform vec3 uShade;
uniform vec3 uHi;
uniform vec3 uInk;
uniform vec3 uBandCol;
uniform float uBands;
uniform float uDots;
uniform float uSpec;
uniform float uDis;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  vec3 n = normalize(vNormalW);
  vec3 v = normalize(vViewW);
  float diff = dot(n, uLight);
  float aa = max(fwidth(diff), 1e-3);
  vec3 base = uBase;
  if (uBands > 0.0) {
    vec3 p = normalize(vObj);
    float s = sin((p.y + fbm(p * 1.7 + vec3(0.0, uTime * 0.03, 0.0)) * 0.24) * 10.0);
    float sw = max(fwidth(s), 1e-3);
    base = mix(base, uBandCol, smoothstep(0.42 - sw, 0.42 + sw, s) * uBands);
  }
  // three flat tones: shadow, base, lit
  vec3 col = mix(uShade, base, smoothstep(-0.1 - aa, -0.1 + aa, diff));
  col = mix(col, mix(base, uHi, 0.5), smoothstep(0.5 - aa, 0.5 + aa, diff));
  // a hard specular blip
  float h = pow(max(dot(reflect(-uLight, n), v), 0.0), 20.0);
  float hw = max(fwidth(h), 1e-3);
  col = mix(col, vec3(1.0), smoothstep(0.5 - hw, 0.5 + hw, h) * uSpec);
  // halftone grows into the shadow side
  col = mix(col, uInk, halftone((1.0 - smoothstep(-0.6, 0.3, diff)) * uDots) * 0.6);
  col = comicDissolve(col, vObj, uDis);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

/** Inverted hull: the back faces pushed outward along the normal, drawn in flat ink. */
const hullVertex = /* glsl */ `
uniform float uOutline;
uniform float uThickMul;
varying vec3 vObj;
void main() {
  vObj = position;
  vec3 p = position + normalize(normal) * uOutline * uThickMul;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`
/** Flat colour with the comic dissolve (used for hulls, and with uThickMul 0 for flat shapes). */
const flatFragment = /* glsl */ `
${noise}
uniform float uReveal;
uniform vec3 uColor;
uniform float uDis;
varying vec3 vObj;
void main() {
  float n = snoise(vObj * uDis) * 0.5 + 0.5;
  if (n > uReveal * 1.16 - 0.08) discard;
  gl_FragColor = vec4(uColor, 1.0);
  #include <colorspace_fragment>
}
`

/* ---------- Material + geometry helpers ---------- */

interface CelOpts {
  tone: Tone
  dots?: number
  spec?: number
  bands?: number
  bandCol?: string
  dis?: number
}

function makeCel(o: CelOpts) {
  return new THREE.ShaderMaterial({
    vertexShader: surfaceVertex,
    fragmentShader: celFragment,
    uniforms: {
      uReveal: { value: 0 },
      uEdge: { value: EDGE.clone() },
      uCell: shared.uCell,
      uTime: shared.uTime,
      uLight: { value: LIGHT },
      uBase: { value: new THREE.Color(o.tone[0]) },
      uShade: { value: new THREE.Color(o.tone[1]) },
      uHi: { value: new THREE.Color(o.tone[2]) },
      uInk: { value: INK.clone() },
      uBandCol: { value: new THREE.Color(o.bandCol ?? o.tone[0]) },
      uBands: { value: o.bands ?? 0 },
      uDots: { value: o.dots ?? 1 },
      uSpec: { value: o.spec ?? 0.8 },
      uDis: { value: o.dis ?? 3 },
    },
  })
}

/** Ink outline (thickMul > 0, back faces) or a flat filled shape (thickMul 0, front faces). */
function makeFlat(color: THREE.Color | string, thickMul: number, dis = 3) {
  return new THREE.ShaderMaterial({
    vertexShader: hullVertex,
    fragmentShader: flatFragment,
    uniforms: {
      uReveal: { value: 0 },
      uOutline: shared.uOutline,
      uThickMul: { value: thickMul },
      uColor: { value: new THREE.Color(color) },
      uDis: { value: dis },
    },
    side: thickMul > 0 ? THREE.BackSide : THREE.FrontSide,
  })
}
const makeHull = (thickMul = 1, dis = 3) => makeFlat(INK, thickMul, dis)

/**
 * Hull geometry for flat-shaded shapes: same vertices, but normals averaged across every face that
 * shares a corner, so pushing outward makes a closed outline instead of cracking at the edges.
 */
function hullGeo(src: THREE.BufferGeometry) {
  const g = src.index ? src.toNonIndexed() : src.clone()
  const pos = g.attributes.position
  const nor = g.attributes.normal
  const acc = new Map<string, THREE.Vector3>()
  const key = (i: number) => `${pos.getX(i).toFixed(4)},${pos.getY(i).toFixed(4)},${pos.getZ(i).toFixed(4)}`
  for (let i = 0; i < pos.count; i++) {
    const k = key(i)
    const n = acc.get(k) ?? new THREE.Vector3()
    n.x += nor.getX(i)
    n.y += nor.getY(i)
    n.z += nor.getZ(i)
    acc.set(k, n)
  }
  acc.forEach((n) => n.normalize())
  for (let i = 0; i < pos.count; i++) {
    const n = acc.get(key(i))!
    nor.setXYZ(i, n.x, n.y, n.z)
  }
  return g
}

/** Concatenate geometries (each already transformed) into one non-indexed geometry. */
function mergeGeos(parts: THREE.BufferGeometry[]) {
  const flat = parts.map((p) => (p.index ? p.toNonIndexed() : p))
  const count = flat.reduce((n, p) => n + p.attributes.position.count, 0)
  const pos = new Float32Array(count * 3)
  const nor = new Float32Array(count * 3)
  const uv = new Float32Array(count * 2)
  let o = 0
  for (const p of flat) {
    pos.set(p.attributes.position.array as Float32Array, o * 3)
    nor.set(p.attributes.normal.array as Float32Array, o * 3)
    if (p.attributes.uv) uv.set(p.attributes.uv.array as Float32Array, o * 2)
    o += p.attributes.position.count
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

const box = (w: number, h: number, d: number, m: THREE.Matrix4) => new THREE.BoxGeometry(w, h, d).applyMatrix4(m)

const setReveal = (mats: THREE.ShaderMaterial[], w: number) => {
  for (const m of mats) m.uniforms.uReveal.value = w
}
const show = (root: THREE.Object3D, w: number) => {
  root.visible = w > 0.003
  return root.visible
}

/** A solid with its ink outline. */
function Inked({
  geometry,
  hull,
  cel,
  outline,
  ...props
}: {
  geometry: THREE.BufferGeometry
  hull?: THREE.BufferGeometry
  cel: THREE.Material
  outline: THREE.Material
} & Omit<ThreeElements['group'], 'children'>) {
  return (
    <group {...props}>
      <mesh geometry={geometry} material={cel} />
      <mesh geometry={hull ?? geometry} material={outline} />
    </group>
  )
}

/* ---------- Halftone burst behind the core ---------- */

function makeBurstTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff'
  const step = 10
  const c = size / 2
  for (let gy = -c; gy <= c; gy += step) {
    for (let gx = -c; gx <= c; gx += step) {
      // 45° grid, like the dots on the page
      const x = (gx - gy) * 0.7071
      const y = (gx + gy) * 0.7071
      const d = Math.hypot(x, y) / c
      if (d >= 1) continue
      const r = 4.4 * Math.pow(1 - d, 0.85)
      if (r < 0.4) continue
      ctx.beginPath()
      ctx.arc(c + x, c + y, r, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

const BURST: Record<FormId, string> = {
  planet: '#8b5cf6',
  crystal: '#f5b301',
  energy: '#5cc8ff',
  holo: '#5cc8ff',
  comet: '#ffd23f',
  portal: '#fb8c1f',
}

function ComicHalo() {
  const sprite = useRef<THREE.Sprite>(null!)
  const { mat, colors, tmp } = useMemo(
    () => ({
      mat: new THREE.SpriteMaterial({ map: makeBurstTexture(), transparent: true, depthWrite: false }),
      colors: Object.fromEntries(FORM_IDS.map((f) => [f, new THREE.Color(BURST[f])])) as Record<FormId, THREE.Color>,
      tmp: new THREE.Color(),
    }),
    [],
  )
  useFrame((_, dt) => {
    const v = rig.comic * rig.comicIn
    sprite.current.visible = v > 0.003
    if (!sprite.current.visible) return
    let total = 0
    tmp.setRGB(0, 0, 0)
    for (const f of FORM_IDS) {
      const w = weights[f]
      if (w < 0.001) continue
      const c = f === 'holo' ? rig.accent : colors[f]
      tmp.r += c.r * w
      tmp.g += c.g * w
      tmp.b += c.b * w
      total += w
    }
    if (total > 0) mat.color.setRGB(tmp.r / total, tmp.g / total, tmp.b / total)
    // softer on newsprint, a touch stronger on the night page
    mat.opacity = v * (0.42 - rig.day * 0.12) * (1 + rig.hover * 0.4 + rig.burst * 0.8)
    if (motionOn) mat.rotation += dt * 0.04
    sprite.current.scale.setScalar(2.7 * (1 + rig.burst * 0.12))
  })
  // pushed back so flat forms (portal, HUD) never z-fight with it
  return <sprite ref={sprite} material={mat} renderOrder={-1} position={[0, 0, -0.7]} />
}

/* ---------- Planet: a banded hero-world with a printed ring ---------- */

const ringFragment = /* glsl */ `
${noise}
${comicChunk}
uniform vec3 uFill;
uniform vec3 uFill2;
uniform vec3 uInk;
uniform float uInner;
uniform float uOuter;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  float r = length(vObj.xy);
  float t = (r - uInner) / (uOuter - uInner);
  float fw = max(fwidth(r), 1e-4);
  vec3 col = mix(uFill, uFill2, step(0.62, t));
  col = mix(col, uInk, halftone(smoothstep(0.62, 1.0, t) * 0.5) * 0.55);
  float edge = max(1.0 - smoothstep(fw, fw * 2.5, r - uInner), 1.0 - smoothstep(fw, fw * 2.5, uOuter - r));
  float gap = 1.0 - smoothstep(fw * 0.6, fw * 1.8, abs(t - 0.62) * (uOuter - uInner));
  col = mix(col, uInk, max(edge, gap));
  col = comicDissolve(col, vObj, 3.0);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

const SAT_TONES: Tone[] = [T.red, T.cyan, T.orange]

function ComicSatellite({ cfg, tone }: { cfg: SatelliteCfg; tone: Tone }) {
  const spin = useRef<THREE.Group>(null!)
  const res = useMemo(() => {
    const arc = 0.55
    return {
      geo: new THREE.SphereGeometry(cfg.size * 1.5, 20, 16),
      cel: makeCel({ tone, dots: 0.7, spec: 1, dis: 12 }),
      hull: makeHull(0.6, 12),
      arcGeo: new THREE.TorusGeometry(cfg.r, 0.006, 6, 40, arc),
      arcMat: new THREE.MeshBasicMaterial({ color: INK.clone(), transparent: true, opacity: 0, depthWrite: false }),
      // the motion line trails behind the direction of travel
      arcRot: cfg.speed > 0 ? -(arc + 0.08) : 0.08,
    }
  }, [cfg, tone])

  useFrame((state) => {
    const w = comicW('planet')
    const t = motionOn ? state.clock.elapsedTime : 0
    spin.current.rotation.z = cfg.phase + t * cfg.speed
    setReveal([res.cel, res.hull], w)
    res.arcMat.color.lerpColors(CREAM, INK, rig.day)
    res.arcMat.opacity = w * 0.75
  })

  return (
    <group rotation={[cfg.tilt[0], cfg.tilt[1], cfg.tilt[2]]}>
      <group ref={spin}>
        <Inked geometry={res.geo} cel={res.cel} outline={res.hull} position={[cfg.r, 0, 0]} />
        <mesh geometry={res.arcGeo} material={res.arcMat} rotation={[0, 0, res.arcRot]} />
      </group>
    </group>
  )
}

function ComicPlanet() {
  const root = useRef<THREE.Group>(null!)
  const body = useRef<THREE.Group>(null!)
  const res = useMemo(() => {
    const inner = 0.66
    const outer = 0.98
    return {
      geo: new THREE.SphereGeometry(0.5, isLow ? 48 : 80, isLow ? 32 : 56),
      cel: makeCel({ tone: T.violet, bands: 1, bandCol: '#b9a0ff', spec: 0.7 }),
      hull: makeHull(1),
      ringGeo: new THREE.RingGeometry(inner, outer, isLow ? 96 : 160, 1),
      ring: new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: ringFragment,
        uniforms: {
          uReveal: { value: 0 },
          uEdge: { value: EDGE.clone() },
          uCell: shared.uCell,
          uFill: { value: new THREE.Color(T.yellow[0]) },
          uFill2: { value: new THREE.Color(T.orange[0]) },
          uInk: { value: INK.clone() },
          uInner: { value: inner },
          uOuter: { value: outer },
        },
        side: THREE.DoubleSide,
      }),
    }
  }, [])

  useFrame((_, dt) => {
    const w = comicW('planet')
    if (!show(root.current, w)) return
    setReveal([res.cel, res.hull, res.ring], w)
    if (motionOn) body.current.rotation.y += dt * 0.06
    root.current.scale.setScalar(0.55 + 0.45 * w)
  })

  return (
    <group ref={root} visible={false}>
      <group ref={body} rotation={[0.25, 0, 0.18]}>
        <Inked geometry={res.geo} cel={res.cel} outline={res.hull} />
      </group>
      <group rotation={[RING_TILT[0], RING_TILT[1], RING_TILT[2]]}>
        <mesh geometry={res.ringGeo} material={res.ring} rotation={[-Math.PI / 2, 0, 0]} />
      </group>
      {SATELLITES.map((s, i) => (
        <ComicSatellite key={s.color} cfg={s} tone={SAT_TONES[i]} />
      ))}
    </group>
  )
}

/* ---------- About: six cut gems in a gold setting ---------- */

const GEM_TONES: Tone[] = [T.purple, T.blue, T.red, T.yellow, T.orange, T.green]

function makeGemGeo() {
  const profile = [
    new THREE.Vector2(0.0001, -0.2),
    new THREE.Vector2(0.165, 0.0),
    new THREE.Vector2(0.112, 0.085),
    new THREE.Vector2(0.0001, 0.085),
  ]
  const lathe = new THREE.LatheGeometry(profile, 8)
  const g = lathe.toNonIndexed()
  g.translate(0, 0.0575, 0) // centre it, so the gem spins about its middle
  g.computeVertexNormals() // non-indexed → one normal per facet
  return g
}

function Gem({ tone, angle, geo, hull }: { tone: Tone; angle: number; geo: THREE.BufferGeometry; hull: THREE.BufferGeometry }) {
  const spin = useRef<THREE.Group>(null!)
  const res = useMemo(() => ({ cel: makeCel({ tone, dots: 0.8, spec: 1, dis: 9 }), outline: makeHull(0.7, 9) }), [tone])
  useFrame((state, dt) => {
    const w = comicW('crystal')
    setReveal([res.cel, res.outline], w)
    if (motionOn) spin.current.rotation.y += dt * 0.5
    spin.current.position.z = motionOn ? Math.sin(state.clock.elapsedTime * 1.3 + angle * 2) * 0.03 : 0
  })
  const r = 0.5
  return (
    <group position={[Math.cos(angle) * r, Math.sin(angle) * r, 0.04]} rotation={[Math.PI / 2 - 0.42, 0, 0]} scale={1.18}>
      <group ref={spin} rotation={[0, angle, 0]}>
        <Inked geometry={geo} hull={hull} cel={res.cel} outline={res.outline} />
      </group>
    </group>
  )
}

function ComicGems() {
  const root = useRef<THREE.Group>(null!)
  const cluster = useRef<THREE.Group>(null!)
  const res = useMemo(() => {
    const geo = makeGemGeo()
    return {
      geo,
      hull: hullGeo(geo),
      settingGeo: new THREE.TorusGeometry(0.5, 0.045, 14, 96),
      setting: makeCel({ tone: T.gold, dots: 0.9, spec: 0.9 }),
      settingHull: makeHull(0.8),
    }
  }, [])

  useFrame((_, dt) => {
    const w = comicW('crystal')
    if (!show(root.current, w)) return
    setReveal([res.setting, res.settingHull], w)
    if (motionOn) cluster.current.rotation.z += dt * 0.12
    root.current.scale.setScalar(0.7 + 0.3 * w)
  })

  return (
    <group ref={root} visible={false} rotation={[0.18, -0.12, 0]}>
      <group ref={cluster}>
        <Inked geometry={res.settingGeo} cel={res.setting} outline={res.settingHull} />
        {GEM_TONES.map((tone, i) => (
          <Gem key={i} tone={tone} angle={Math.PI / 2 + (i * Math.PI) / 3} geo={res.geo} hull={res.hull} />
        ))}
      </group>
    </group>
  )
}

/* ---------- Skills: a chest-reactor style power core ---------- */

const coreFragment = /* glsl */ `
${noise}
${comicChunk}
uniform vec3 uHot;
uniform vec3 uGlow;
uniform vec3 uDeep;
uniform float uPulse;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  float ndv = max(dot(normalize(vNormalW), normalize(vViewW)), 0.0);
  float aa = max(fwidth(ndv), 1e-3);
  vec3 col = mix(uDeep, uGlow, smoothstep(0.25 - aa, 0.25 + aa, ndv));
  col = mix(col, uHot, smoothstep(0.62 - uPulse * 0.12 - aa, 0.62 - uPulse * 0.12 + aa, ndv));
  col = mix(col, uDeep, halftone((1.0 - smoothstep(0.1, 0.5, ndv)) * 0.7) * 0.7);
  col = comicDissolve(col, vObj, 4.0);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

function ComicReactor() {
  const root = useRef<THREE.Group>(null!)
  const casing = useRef<THREE.Group>(null!)
  const res = useMemo(() => {
    const coils: THREE.BufferGeometry[] = []
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const z = new THREE.Vector3(0, 0, 1)
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2
      q.setFromAxisAngle(z, a)
      m.compose(new THREE.Vector3(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0), q, new THREE.Vector3(1, 1, 1))
      coils.push(box(0.27, 0.1, 0.27, m))
    }
    const coilGeo = mergeGeos(coils)
    return {
      casingGeo: new THREE.TorusGeometry(0.6, 0.11, 18, 72),
      casing: makeCel({ tone: T.steel, dots: 1, spec: 1 }),
      casingHull: makeHull(1),
      coilGeo,
      coilHull: hullGeo(coilGeo),
      coil: makeCel({ tone: T.copper, dots: 0.8, spec: 0.8, dis: 5 }),
      coilOutline: makeHull(0.9, 5),
      innerGeo: new THREE.TorusGeometry(0.36, 0.04, 12, 64),
      inner: makeCel({ tone: ['#6b7899', '#262d45', '#c9d3ea'], dots: 1, spec: 0.6 }),
      innerHull: makeHull(0.8),
      coreGeo: new THREE.SphereGeometry(0.29, 40, 24),
      core: new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: coreFragment,
        uniforms: {
          uReveal: { value: 0 },
          uEdge: { value: EDGE.clone() },
          uCell: shared.uCell,
          uHot: { value: new THREE.Color('#ffffff') },
          uGlow: { value: new THREE.Color('#9be7ff') },
          uDeep: { value: new THREE.Color('#1f7ae0') },
          uPulse: { value: 0 },
        },
      }),
      coreHull: makeHull(1, 4),
    }
  }, [])

  useFrame((state, dt) => {
    const w = comicW('energy')
    if (!show(root.current, w)) return
    setReveal([res.casing, res.casingHull, res.coil, res.coilOutline, res.inner, res.innerHull, res.core, res.coreHull], w)
    res.core.uniforms.uPulse.value = motionOn ? 0.5 + 0.5 * Math.sin(state.clock.elapsedTime * 2.4) : 0.5
    if (motionOn) casing.current.rotation.z -= dt * 0.22
    root.current.scale.setScalar(0.6 + 0.4 * w)
  })

  return (
    <group ref={root} visible={false} rotation={[0.12, -0.18, 0]}>
      <group ref={casing}>
        <Inked geometry={res.casingGeo} cel={res.casing} outline={res.casingHull} />
        <Inked geometry={res.coilGeo} hull={res.coilHull} cel={res.coil} outline={res.coilOutline} />
      </group>
      <Inked geometry={res.innerGeo} cel={res.inner} outline={res.innerHull} />
      <Inked geometry={res.coreGeo} cel={res.core} outline={res.coreHull} scale={[1, 1, 0.55]} />
    </group>
  )
}

/* ---------- Work: a heads-up targeting display, tinted by the hovered project ---------- */

function ComicHud() {
  const root = useRef<THREE.Group>(null!)
  const arcs = useRef<THREE.Group>(null!)
  const ticks = useRef<THREE.Group>(null!)
  const globe = useRef<THREE.Group>(null!)
  const brackets = useRef<THREE.Group>(null!)
  const res = useMemo(() => {
    const m = new THREE.Matrix4()
    const q = new THREE.Quaternion()
    const z = new THREE.Vector3(0, 0, 1)
    const one = new THREE.Vector3(1, 1, 1)
    const tickParts: THREE.BufferGeometry[] = []
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2
      q.setFromAxisAngle(z, a)
      m.compose(new THREE.Vector3(Math.cos(a) * 0.68, Math.sin(a) * 0.68, 0), q, one)
      tickParts.push(box(i % 6 === 0 ? 0.11 : 0.06, 0.022, 0.02, m))
    }
    const bracketParts: THREE.BufferGeometry[] = []
    const c = 0.66
    const len = 0.24
    const th = 0.05
    for (const [sx, sy] of [
      [1, 1],
      [-1, 1],
      [-1, -1],
      [1, -1],
    ]) {
      m.makeTranslation(sx * (c - len / 2 + th / 2), sy * c, 0)
      bracketParts.push(box(len, th, 0.04, m))
      m.makeTranslation(sx * c, sy * (c - len / 2 + th / 2), 0)
      bracketParts.push(box(th, len, 0.04, m))
    }
    const tickGeo = mergeGeos(tickParts)
    const bracketGeo = mergeGeos(bracketParts)
    const accentCel = (dots: number) => makeCel({ tone: ['#5cc8ff', '#0c5a94', '#e6f7ff'], dots, spec: 0.5 })
    return {
      arcGeo: new THREE.TorusGeometry(0.86, 0.028, 8, 48, 1.5),
      arc: accentCel(0.4),
      arcHull: makeHull(0.7),
      tickGeo,
      tickHull: hullGeo(tickGeo),
      tick: accentCel(0),
      tickOutline: makeHull(0.5, 6),
      bracketGeo,
      bracketHull: hullGeo(bracketGeo),
      bracket: accentCel(0.3),
      bracketOutline: makeHull(0.8),
      globeGeo: new THREE.SphereGeometry(0.3, 40, 28),
      globe: accentCel(1),
      globeHull: makeHull(0.9),
      latGeo: new THREE.TorusGeometry(0.3, 0.011, 6, 64),
      lat: makeFlat(INK, 0),
      shade: new THREE.Color(),
      hi: new THREE.Color(),
      white: new THREE.Color('#ffffff'),
      black: new THREE.Color('#000000'),
    }
  }, [])

  useFrame((state, dt) => {
    const w = comicW('holo')
    if (!show(root.current, w)) return
    const t = motionOn ? state.clock.elapsedTime : 0
    const cels = [res.arc, res.tick, res.bracket, res.globe]
    res.shade.copy(rig.accent).lerp(res.black, 0.55)
    res.hi.copy(rig.accent).lerp(res.white, 0.6)
    for (const m of cels) {
      m.uniforms.uBase.value.copy(rig.accent)
      m.uniforms.uShade.value.copy(res.shade)
      m.uniforms.uHi.value.copy(res.hi)
    }
    setReveal([...cels, res.arcHull, res.tickOutline, res.bracketOutline, res.globeHull, res.lat], w)
    if (motionOn) {
      arcs.current.rotation.z -= dt * 0.5
      ticks.current.rotation.z += dt * 0.18
      globe.current.rotation.y += dt * 0.7
    }
    // brackets "lock on": a slow breathe in and out
    brackets.current.scale.setScalar(1 + (motionOn ? Math.sin(t * 2.2) * 0.035 : 0))
    root.current.scale.setScalar(0.6 + 0.4 * w)
  })

  return (
    <group ref={root} visible={false}>
      <group ref={arcs}>
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((a) => (
          <Inked key={a} geometry={res.arcGeo} cel={res.arc} outline={res.arcHull} rotation={[0, 0, a]} />
        ))}
      </group>
      <group ref={ticks}>
        <Inked geometry={res.tickGeo} hull={res.tickHull} cel={res.tick} outline={res.tickOutline} />
      </group>
      <group ref={brackets}>
        <Inked geometry={res.bracketGeo} hull={res.bracketHull} cel={res.bracket} outline={res.bracketOutline} />
      </group>
      <group ref={globe} rotation={[0.35, 0, -0.2]}>
        <Inked geometry={res.globeGeo} cel={res.globe} outline={res.globeHull} />
        <mesh geometry={res.latGeo} material={res.lat} rotation={[Math.PI / 2, 0, 0]} scale={1.01} />
        <mesh geometry={res.latGeo} material={res.lat} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.16, 0]} scale={0.86} />
        <mesh geometry={res.latGeo} material={res.lat} rotation={[Math.PI / 2, 0, 0]} position={[0, -0.16, 0]} scale={0.86} />
        <mesh geometry={res.latGeo} material={res.lat} scale={1.01} />
      </group>
    </group>
  )
}

/* ---------- Journey: a comet with a burst behind it and speed lines (trail lives in world space) ---------- */

function starShape(points: number, outer: number, inner: number) {
  const s = new THREE.Shape()
  for (let i = 0; i <= points * 2; i++) {
    const r = i % 2 === 0 ? outer : inner
    const a = (i / (points * 2)) * Math.PI * 2 + Math.PI / 2
    const x = Math.cos(a) * r
    const y = Math.sin(a) * r
    if (i === 0) s.moveTo(x, y)
    else s.lineTo(x, y)
  }
  return new THREE.ShapeGeometry(s)
}

function ComicComet() {
  const root = useRef<THREE.Group>(null!)
  const star = useRef<THREE.Group>(null!)
  const res = useMemo(
    () => ({
      headGeo: new THREE.SphereGeometry(0.3, 36, 24),
      head: makeCel({ tone: T.yellow, dots: 0.9, spec: 1, dis: 4 }),
      headHull: makeHull(1.2, 4),
      starGeo: starShape(10, 0.6, 0.42),
      starInkGeo: starShape(10, 0.66, 0.47),
      starFill: makeFlat(T.red[0], 0, 4),
      starInk: makeFlat(INK, 0, 4),
    }),
    [],
  )
  useFrame((_, dt) => {
    const w = comicW('comet')
    if (!show(root.current, w)) return
    setReveal([res.head, res.headHull, res.starFill, res.starInk], w)
    if (motionOn) star.current.rotation.z += dt * 0.4
    root.current.scale.setScalar(0.3 + 0.7 * w)
  })
  return (
    <group ref={root} visible={false}>
      <group ref={star} position={[0, 0, -0.12]}>
        <mesh geometry={res.starInkGeo} material={res.starInk} position={[0, 0, -0.005]} />
        <mesh geometry={res.starGeo} material={res.starFill} />
      </group>
      <Inked geometry={res.headGeo} cel={res.head} outline={res.headHull} />
    </group>
  )
}

const TRAIL = isLow ? 20 : 32
const LINES = [
  { off: -0.19, w: 0.035 },
  { off: 0, w: 0.06 },
  { off: 0.19, w: 0.035 },
]

/** Three speed lines that stream behind the comet while it moves and vanish when it rests. */
export function ComicCometTrail() {
  const ref = useRef<THREE.Mesh>(null!)
  const { geo, mat, history, perp, dir, prevPerp } = useMemo(() => {
    const verts = LINES.length * TRAIL * 2
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts * 3), 3).setUsage(THREE.DynamicDrawUsage))
    const index: number[] = []
    for (let l = 0; l < LINES.length; l++) {
      const o = l * TRAIL * 2
      for (let i = 0; i < TRAIL - 1; i++) {
        const a = o + i * 2
        index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      }
    }
    geo.setIndex(index)
    const mat = new THREE.MeshBasicMaterial({ color: CREAM.clone(), transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })
    return {
      geo,
      mat,
      history: Array.from({ length: TRAIL }, () => new THREE.Vector3()),
      perp: new THREE.Vector3(),
      dir: new THREE.Vector3(),
      prevPerp: new THREE.Vector3(0, 1, 0),
    }
  }, [])

  useFrame(() => {
    history[0].copy(rig.cometWorld)
    let length = 0
    for (let i = 1; i < TRAIL; i++) {
      history[i].lerp(history[i - 1], 0.42)
      length += history[i].distanceTo(history[i - 1])
    }
    const scale = Math.max(rig.scale, 1e-3)
    const vis = comicW('comet') * THREE.MathUtils.smoothstep(length / scale, 0.15, 0.9)
    ref.current.visible = vis > 0.01
    if (!ref.current.visible) return
    mat.opacity = vis * 0.9
    mat.color.lerpColors(CREAM, INK, rig.day)
    const arr = geo.attributes.position.array as Float32Array
    for (let i = 0; i < TRAIL; i++) {
      const a = history[Math.max(0, i - 1)]
      const b = history[Math.min(TRAIL - 1, i + 1)]
      dir.subVectors(a, b)
      if (dir.lengthSq() > 1e-10) {
        perp.set(-dir.y, dir.x, 0).normalize()
        prevPerp.copy(perp)
      } else perp.copy(prevPerp)
      const taper = 1 - i / (TRAIL - 1)
      for (let l = 0; l < LINES.length; l++) {
        const { off, w } = LINES[l]
        const half = w * scale * taper * 0.5
        const cx = history[i].x + perp.x * off * scale
        const cy = history[i].y + perp.y * off * scale
        const k = (l * TRAIL + i) * 6
        arr[k] = cx + perp.x * half
        arr[k + 1] = cy + perp.y * half
        arr[k + 2] = -0.05
        arr[k + 3] = cx - perp.x * half
        arr[k + 4] = cy - perp.y * half
        arr[k + 5] = -0.05
      }
    }
    geo.attributes.position.needsUpdate = true
  })

  return <mesh ref={ref} geometry={geo} material={mat} frustumCulled={false} visible={false} />
}

/* ---------- Contact: a ring of sparks around a swirling gateway ---------- */

const portalFragment = /* glsl */ `
${noise}
${comicChunk}
uniform float uPhase;
uniform float uHover;
uniform float uBurst;
uniform vec3 uDeep;
uniform vec3 uMid;
uniform vec3 uGlow;
uniform vec3 uInk;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  vec2 uv = vObj.xy / 0.86;
  float r = length(uv);
  float a = atan(uv.y, uv.x);
  vec3 col = mix(uDeep, uMid, smoothstep(0.1, 0.95, r));
  float s = sin((a + r * 5.0 - uPhase) * 5.0);
  float arms = (1.0 - smoothstep(0.0, max(fwidth(s), 1e-3) * 1.6, abs(s - 0.6))) * smoothstep(0.18, 0.5, r);
  col = mix(col, uInk, arms * 0.8);
  col = mix(col, uGlow, halftone(smoothstep(0.62, 1.0, r) * (0.5 + uHover * 0.25 + uBurst * 0.35)));
  float fw = max(fwidth(r), 1e-4);
  col = mix(col, uInk, 1.0 - smoothstep(fw, fw * 2.5, 1.0 - r));
  col = comicDissolve(col, vObj, 3.0);
  gl_FragColor = vec4(col, 1.0);
  #include <colorspace_fragment>
}
`

const sparkVertex = /* glsl */ `
attribute float aAngle;
attribute float aRate;
attribute float aOffset;
attribute float aSize;
attribute float aDrift;
uniform float uTime;
uniform float uPhase;
uniform float uPx;
uniform float uScale;
varying float vLife;
void main() {
  float life = fract(uTime * aRate + aOffset);
  float ang = aAngle + uPhase + life * 0.9;
  float rad = 0.9 + life * aDrift;
  vec4 mv = modelViewMatrix * vec4(cos(ang) * rad, sin(ang) * rad, 0.02, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * (1.0 - life * 0.7) * uScale * uPx / -mv.z, 0.0, 48.0);
  vLife = life;
}
`
const sparkFragment = /* glsl */ `
uniform vec3 uHot;
uniform vec3 uWarm;
uniform vec3 uInk;
uniform float uOpacity;
varying float vLife;
void main() {
  vec2 q = abs(gl_PointCoord - 0.5) * 2.0;
  float s = pow(q.x, 0.7) + pow(q.y, 0.7); // four-point star: < 1 inside
  if (s > 1.0) discard;
  vec3 col = mix(uWarm, uHot, 1.0 - smoothstep(0.35, 0.7, s));
  col = mix(col, uInk, smoothstep(0.8, 0.94, s));
  gl_FragColor = vec4(col, uOpacity * (1.0 - vLife * 0.6));
  #include <colorspace_fragment>
}
`

function ComicPortal() {
  const root = useRef<THREE.Group>(null!)
  const phase = useRef(0)
  const res = useMemo(() => {
    const count = isLow ? 140 : 300
    const rand = rng(77)
    const attr = (fn: () => number) => new THREE.BufferAttribute(Float32Array.from({ length: count }, fn), 1)
    const sparkGeo = new THREE.BufferGeometry()
    sparkGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
    sparkGeo.setAttribute('aAngle', attr(() => rand() * Math.PI * 2))
    sparkGeo.setAttribute('aRate', attr(() => 0.45 + rand() * 0.7))
    sparkGeo.setAttribute('aOffset', attr(() => rand()))
    sparkGeo.setAttribute('aSize', attr(() => 0.06 + rand() * 0.08))
    sparkGeo.setAttribute('aDrift', attr(() => 0.04 + rand() * 0.28))
    return {
      discGeo: new THREE.CircleGeometry(0.86, 96),
      disc: new THREE.ShaderMaterial({
        vertexShader: surfaceVertex,
        fragmentShader: portalFragment,
        uniforms: {
          uReveal: { value: 0 },
          uEdge: { value: EDGE.clone() },
          uCell: shared.uCell,
          uPhase: { value: 0 },
          uHover: { value: 0 },
          uBurst: { value: 0 },
          uDeep: { value: new THREE.Color('#14072e') },
          uMid: { value: new THREE.Color('#6d28d9') },
          uGlow: { value: new THREE.Color('#ffb347') },
          uInk: { value: INK.clone() },
        },
      }),
      ringGeo: new THREE.TorusGeometry(0.9, 0.045, 12, 120),
      ring: makeCel({ tone: T.orange, dots: 0.6, spec: 1 }),
      ringHull: makeHull(0.9),
      sparkGeo,
      spark: new THREE.ShaderMaterial({
        vertexShader: sparkVertex,
        fragmentShader: sparkFragment,
        uniforms: {
          uTime: shared.uTime,
          uPhase: { value: 0 },
          uPx: { value: rig.px },
          uScale: { value: 1 },
          uHot: { value: new THREE.Color('#fff6c2') },
          uWarm: { value: new THREE.Color('#ff9a1f') },
          uInk: { value: INK.clone() },
          uOpacity: { value: 0 },
        },
        transparent: true,
        depthWrite: false,
      }),
    }
  }, [])

  useFrame((_, dt) => {
    const w = comicW('portal')
    if (!show(root.current, w)) return
    if (motionOn) phase.current += dt * (0.6 + rig.hover * 1.4 + rig.burst * 3)
    setReveal([res.disc, res.ring, res.ringHull], w)
    res.disc.uniforms.uPhase.value = phase.current
    res.disc.uniforms.uHover.value = rig.hover
    res.disc.uniforms.uBurst.value = rig.burst
    res.spark.uniforms.uPhase.value = phase.current * 1.3
    res.spark.uniforms.uPx.value = rig.px
    res.spark.uniforms.uScale.value = rig.scale
    res.spark.uniforms.uOpacity.value = w
    root.current.scale.setScalar((0.5 + 0.5 * w) * (1 + rig.hover * 0.06 + rig.burst * 0.08))
  })

  return (
    <group ref={root} visible={false}>
      <mesh geometry={res.discGeo} material={res.disc} />
      <Inked geometry={res.ringGeo} cel={res.ring} outline={res.ringHull} />
      <points geometry={res.sparkGeo} material={res.spark} frustumCulled={false} />
    </group>
  )
}

/* ---------- Root: compiles everything, then lets the rig fade the comic forms in ---------- */

export function ComicForms() {
  const group = useRef<THREE.Group>(null!)
  const { gl, camera, scene, invalidate } = useThree()

  useEffect(() => {
    let alive = true
    let raf = 0
    const g = group.current
    const hidden: THREE.Object3D[] = []
    g.traverse((o) => {
      if (!o.visible) {
        hidden.push(o)
        o.visible = true
      }
    })
    // compileAsync collects materials synchronously, so visibility can be restored straight away
    const compiled = gl.compileAsync(g, camera, scene)
    hidden.forEach((o) => (o.visible = false))
    compiled
      .catch(() => {})
      .finally(() => {
        if (!alive) return
        rig.comicReady = true
        if (!motionOn) {
          // on-demand rendering: keep frames coming while the styles cross over
          const until = performance.now() + 1500
          const pump = () => {
            invalidate()
            if (performance.now() < until) raf = requestAnimationFrame(pump)
          }
          pump()
        }
      })
    return () => {
      alive = false
      cancelAnimationFrame(raf)
      rig.comicReady = false
    }
  }, [gl, camera, scene, invalidate])

  useFrame((state) => {
    const dpr = state.gl.getPixelRatio()
    shared.uCell.value = 5.5 * dpr
    shared.uTime.value = motionOn ? state.clock.elapsedTime : 0
    // outlines: ~1.2% of the form's on-screen radius, clamped to 1.6–4.5 CSS px
    const pxPerUnit = Math.max(1, (rig.scale * rig.px) / 10)
    const target = THREE.MathUtils.clamp(pxPerUnit * 0.012, 1.6 * dpr, 4.5 * dpr)
    shared.uOutline.value = target / pxPerUnit
  })

  return (
    <group ref={group}>
      <ComicHalo />
      <ComicPlanet />
      <ComicGems />
      <ComicReactor />
      <ComicHud />
      <ComicComet />
      <ComicPortal />
    </group>
  )
}
