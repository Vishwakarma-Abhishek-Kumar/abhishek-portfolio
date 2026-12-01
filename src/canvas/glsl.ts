/**
 * Shared GLSL chunks.
 * Simplex noise: Ian McEwan / Stefan Gustavson (Ashima Arts), MIT licence.
 */
export const noise = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;
  i = mod289(i);
  vec4 p = permute(permute(permute(
            i.z + vec4(0.0, i1.z, i2.z, 1.0))
          + i.y + vec4(0.0, i1.y, i2.y, 1.0))
          + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}

float fbm(vec3 p) {
  float a = 0.5;
  float s = 0.0;
  for (int i = 0; i < 4; i++) {
    s += a * snoise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return s;
}
`

/**
 * Noise-threshold dissolve shared by every form of the core.
 * uReveal 0 → fully dissolved, 1 → fully solid. The leading edge glows cyan,
 * which is what makes one form read as "becoming" the next instead of a plain crossfade.
 */
export const dissolve = /* glsl */ `
uniform float uReveal;
vec3 dissolveEdge(vec3 col, vec3 p, float scale) {
  float n = snoise(p * scale) * 0.5 + 0.5;
  float threshold = uReveal * 1.16 - 0.08;
  if (n > threshold) discard;
  float edge = 1.0 - smoothstep(0.0, 0.07, threshold - n);
  float transitioning = 1.0 - step(0.999, uReveal);
  return col + edge * transitioning * vec3(0.45, 0.95, 1.0) * 2.2;
}
`

/* ---------- Blueprint (day) chunks ---------- */

/** Anti-aliased repeating line of the scalar field f (one line per integer step). */
export const aaLine = /* glsl */ `
float aaLine(float f, float width) {
  float w = max(fwidth(f), 1e-4);
  float d = abs(fract(f - 0.5) - 0.5) / w;
  return 1.0 - clamp(d / width, 0.0, 1.0);
}
`

/** Same dissolve as the night forms, but the leading edge is drawn in violet ink instead of glowing. */
export const inkDissolve = /* glsl */ `
uniform float uReveal;
uniform vec3 uEdge;
vec3 inkDissolve(vec3 col, vec3 p, float scale) {
  float n = snoise(p * scale) * 0.5 + 0.5;
  float threshold = uReveal * 1.16 - 0.08;
  if (n > threshold) discard;
  float edge = 1.0 - smoothstep(0.0, 0.07, threshold - n);
  return mix(col, uEdge, edge * (1.0 - step(0.999, uReveal)));
}
`

/**
 * A sphere drawn like a topographic survey: paper shading, contour lines of the same noise field
 * the night planet uses, an optional lat/long graticule, and an ink outline at the silhouette.
 */
export const topoFragment = /* glsl */ `
${noise}
${aaLine}
${inkDissolve}
uniform float uTime;
uniform float uSpeed;
uniform float uFreq;
uniform float uNoiseScale;
uniform float uGrid;
uniform float uRim;
uniform float uAlpha;
uniform vec3 uPaper;
uniform vec3 uShade;
uniform vec3 uInk;
uniform vec3 uLine;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  vec3 p = normalize(vObj);
  vec3 n = normalize(vNormalW);
  float ndv = max(dot(n, normalize(vViewW)), 0.0);
  float diff = max(dot(n, normalize(vec3(-0.5, 0.6, 0.6))), 0.0);
  vec3 col = mix(uShade, uPaper, 0.3 + 0.7 * diff);
  float h = fbm(p * uNoiseScale + vec3(0.0, uTime * uSpeed, uTime * uSpeed * 0.6));
  float minor = aaLine(h * uFreq, 0.9);
  float major = aaLine(h * uFreq * 0.25, 1.3);
  col = mix(col, uLine, minor * 0.5);
  col = mix(col, uInk, major * 0.75);
  vec2 g = vUv * vec2(24.0, 12.0);
  float grid = max(aaLine(g.x, 0.7), aaLine(g.y, 0.7)) * uGrid;
  col = mix(col, uLine, grid * 0.3);
  float rim = 1.0 - smoothstep(0.08, 0.28, ndv);
  col = mix(col, uInk, rim * uRim);
  col = inkDissolve(col, p, 3.0);
  gl_FragColor = vec4(col, uAlpha);
  #include <colorspace_fragment>
}
`

/** Flat paper facets, lit from the top-left. */
export const facetFragment = /* glsl */ `
${noise}
${inkDissolve}
uniform vec3 uPaper;
uniform vec3 uShade;
uniform float uAlpha;
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  float diff = max(dot(normalize(vNormalW), normalize(vec3(-0.4, 0.7, 0.6))), 0.0);
  vec3 col = mix(uShade, uPaper, 0.25 + 0.75 * diff);
  col = inkDissolve(col, vObj, 2.4);
  gl_FragColor = vec4(col, uAlpha);
  #include <colorspace_fragment>
}
`

export const surfaceVertex = /* glsl */ `
varying vec3 vObj;
varying vec3 vNormalW;
varying vec3 vViewW;
varying vec2 vUv;
void main() {
  vObj = position;
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vNormalW = normalize(mat3(modelMatrix) * normal);
  vViewW = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}
`

/** Soft round additive points; size is in world units and attenuates with depth. */
export const pointsVertex = /* glsl */ `
attribute float aSize;
attribute float aAlpha;
attribute float aTint;
uniform float uPx;
uniform float uScale;
varying float vAlpha;
varying float vTint;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(aSize * uScale * uPx / -mv.z, 0.0, 64.0);
  vAlpha = aAlpha;
  vTint = aTint;
}
`

export const pointsFragment = /* glsl */ `
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform float uOpacity;
varying float vAlpha;
varying float vTint;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = 1.0 - smoothstep(0.0, 0.5, d);
  a *= a;
  gl_FragColor = vec4(mix(uColorA, uColorB, vTint), a * vAlpha * uOpacity);
}
`
