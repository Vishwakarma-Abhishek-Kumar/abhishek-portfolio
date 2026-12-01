import{Kt as e,Wt as t,Yt as n}from"./index-CvGkAw54.js";import{A as r,C as i,D as a,E as o,F as s,I as c,M as l,N as u,O as d,P as f,S as p,T as m,_ as h,a as g,b as _,c as v,d as y,f as b,g as x,h as ee,i as S,j as C,k as w,l as te,m as T,n as E,o as D,p as O,r as ne,s as k,u as re,v as ie,w as A,x as ae,y as j}from"./CoreCanvas-DUmsOh1c.js";var M=n(e(),1),N=t(),P={uCell:{value:6},uTime:{value:0},uOutline:{value:.02}},F=new c(-.5,.62,.6).normalize(),I=new _(`#0b0a14`),L=new _(`#f6eed8`),R=new _(`#ffd23f`),z={violet:[`#8b5cf6`,`#4c1d95`,`#efe6ff`],yellow:[`#ffd23f`,`#d97706`,`#fff7cc`],red:[`#ff4b3e`,`#9f1209`,`#ffd0ca`],blue:[`#3b82f6`,`#1e3a8a`,`#dbeafe`],cyan:[`#5cc8ff`,`#0c5a94`,`#e6f7ff`],green:[`#22c55e`,`#14532d`,`#d1fae5`],orange:[`#fb8c1f`,`#9a3a07`,`#ffe1bf`],purple:[`#a855f7`,`#581c87`,`#f3e8ff`],steel:[`#a9b6d3`,`#3f4a68`,`#f1f5ff`],copper:[`#e07a2e`,`#6f2f0d`,`#ffd8b0`],gold:[`#f5b301`,`#7c4a03`,`#fff1b8`]},B=`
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
`,oe=`
${y}
${B}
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
`,se=`
uniform float uOutline;
uniform float uThickMul;
varying vec3 vObj;
void main() {
  vObj = position;
  vec3 p = position + normalize(normal) * uOutline * uThickMul;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
`,ce=`
${y}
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
`;function V(e){return new w({vertexShader:b,fragmentShader:oe,uniforms:{uReveal:{value:0},uEdge:{value:R.clone()},uCell:P.uCell,uTime:P.uTime,uLight:{value:F},uBase:{value:new _(e.tone[0])},uShade:{value:new _(e.tone[1])},uHi:{value:new _(e.tone[2])},uInk:{value:I.clone()},uBandCol:{value:new _(e.bandCol??e.tone[0])},uBands:{value:e.bands??0},uDots:{value:e.dots??1},uSpec:{value:e.spec??.8},uDis:{value:e.dis??3}}})}function H(e,t,n=3){return new w({vertexShader:se,fragmentShader:ce,uniforms:{uReveal:{value:0},uOutline:P.uOutline,uThickMul:{value:t},uColor:{value:new _(e)},uDis:{value:n}},side:+(t>0)})}var U=(e=1,t=3)=>H(I,e,t);function W(e){let t=e.index?e.toNonIndexed():e.clone(),n=t.attributes.position,r=t.attributes.normal,i=new Map,a=e=>`${n.getX(e).toFixed(4)},${n.getY(e).toFixed(4)},${n.getZ(e).toFixed(4)}`;for(let e=0;e<n.count;e++){let t=a(e),n=i.get(t)??new c;n.x+=r.getX(e),n.y+=r.getY(e),n.z+=r.getZ(e),i.set(t,n)}i.forEach(e=>e.normalize());for(let e=0;e<n.count;e++){let t=i.get(a(e));r.setXYZ(e,t.x,t.y,t.z)}return t}function G(e){let t=e.map(e=>e.index?e.toNonIndexed():e),n=t.reduce((e,t)=>e+t.attributes.position.count,0),r=new Float32Array(n*3),i=new Float32Array(n*3),a=new Float32Array(n*2),o=0;for(let e of t)r.set(e.attributes.position.array,o*3),i.set(e.attributes.normal.array,o*3),e.attributes.uv&&a.set(e.attributes.uv.array,o*2),o+=e.attributes.position.count;let s=new h;return s.setAttribute(`position`,new x(r,3)),s.setAttribute(`normal`,new x(i,3)),s.setAttribute(`uv`,new x(a,2)),s}var K=(e,t,n,r)=>new ee(e,t,n).applyMatrix4(r),q=(e,t)=>{for(let n of e)n.uniforms.uReveal.value=t},J=(e,t)=>(e.visible=t>.003,e.visible);function Y({geometry:e,hull:t,cel:n,outline:r,...i}){return(0,N.jsxs)(`group`,{...i,children:[(0,N.jsx)(`mesh`,{geometry:e,material:n}),(0,N.jsx)(`mesh`,{geometry:t??e,material:r})]})}function le(){let e=document.createElement(`canvas`);e.width=e.height=256;let t=e.getContext(`2d`);t.fillStyle=`#fff`;for(let e=-128;e<=128;e+=10)for(let n=-128;n<=128;n+=10){let r=(n-e)*.7071,i=(n+e)*.7071,a=Math.hypot(r,i)/128;if(a>=1)continue;let o=4.4*(1-a)**.85;o<.4||(t.beginPath(),t.arc(128+r,128+i,o,0,Math.PI*2),t.fill())}let n=new ie(e);return n.colorSpace=d,n}var ue={planet:`#8b5cf6`,crystal:`#f5b301`,energy:`#5cc8ff`,holo:`#5cc8ff`,comet:`#ffd23f`,portal:`#fb8c1f`};function de(){let e=(0,M.useRef)(null),{mat:t,colors:n,tmp:r}=(0,M.useMemo)(()=>({mat:new u({map:le(),transparent:!0,depthWrite:!1}),colors:Object.fromEntries(S.map(e=>[e,new _(ue[e])])),tmp:new _}),[]);return O((i,a)=>{let o=v.comic*v.comicIn;if(e.current.visible=o>.003,!e.current.visible)return;let s=0;r.setRGB(0,0,0);for(let e of S){let t=re[e];if(t<.001)continue;let i=e===`holo`?v.accent:n[e];r.r+=i.r*t,r.g+=i.g*t,r.b+=i.b*t,s+=t}s>0&&t.color.setRGB(r.r/s,r.g/s,r.b/s),t.opacity=o*(.42-v.day*.12)*(1+v.hover*.4+v.burst*.8),k&&(t.rotation+=a*.04),e.current.scale.setScalar(2.7*(1+v.burst*.12))}),(0,N.jsx)(`sprite`,{ref:e,material:t,renderOrder:-1,position:[0,0,-.7]})}var fe=`
${y}
${B}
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
`,pe=[z.red,z.cyan,z.orange];function me({cfg:e,tone:t}){let n=(0,M.useRef)(null),r=(0,M.useMemo)(()=>({geo:new l(e.size*1.5,20,16),cel:V({tone:t,dots:.7,spec:1,dis:12}),hull:U(.6,12),arcGeo:new f(e.r,.006,6,40,.55),arcMat:new m({color:I.clone(),transparent:!0,opacity:0,depthWrite:!1}),arcRot:e.speed>0?-.63:.08}),[e,t]);return O(t=>{let i=g(`planet`),a=k?t.clock.elapsedTime:0;n.current.rotation.z=e.phase+a*e.speed,q([r.cel,r.hull],i),r.arcMat.color.lerpColors(L,I,v.day),r.arcMat.opacity=i*.75}),(0,N.jsx)(`group`,{rotation:[e.tilt[0],e.tilt[1],e.tilt[2]],children:(0,N.jsxs)(`group`,{ref:n,children:[(0,N.jsx)(Y,{geometry:r.geo,cel:r.cel,outline:r.hull,position:[e.r,0,0]}),(0,N.jsx)(`mesh`,{geometry:r.arcGeo,material:r.arcMat,rotation:[0,0,r.arcRot]})]})})}function he(){let e=(0,M.useRef)(null),t=(0,M.useRef)(null),n=(0,M.useMemo)(()=>{let e=.66,t=.98;return{geo:new l(.5,D?48:80,D?32:56),cel:V({tone:z.violet,bands:1,bandCol:`#b9a0ff`,spec:.7}),hull:U(1),ringGeo:new a(e,t,D?96:160,1),ring:new w({vertexShader:b,fragmentShader:fe,uniforms:{uReveal:{value:0},uEdge:{value:R.clone()},uCell:P.uCell,uFill:{value:new _(z.yellow[0])},uFill2:{value:new _(z.orange[0])},uInk:{value:I.clone()},uInner:{value:e},uOuter:{value:t}},side:2})}},[]);return O((r,i)=>{let a=g(`planet`);J(e.current,a)&&(q([n.cel,n.hull,n.ring],a),k&&(t.current.rotation.y+=i*.06),e.current.scale.setScalar(.55+.45*a))}),(0,N.jsxs)(`group`,{ref:e,visible:!1,children:[(0,N.jsx)(`group`,{ref:t,rotation:[.25,0,.18],children:(0,N.jsx)(Y,{geometry:n.geo,cel:n.cel,outline:n.hull})}),(0,N.jsx)(`group`,{rotation:[E[0],E[1],E[2]],children:(0,N.jsx)(`mesh`,{geometry:n.ringGeo,material:n.ring,rotation:[-Math.PI/2,0,0]})}),ne.map((e,t)=>(0,N.jsx)(me,{cfg:e,tone:pe[t]},e.color))]})}var ge=[z.purple,z.blue,z.red,z.yellow,z.orange,z.green];function _e(){let e=[new s(1e-4,-.2),new s(.165,0),new s(.112,.085),new s(1e-4,.085)],t=new p(e,8).toNonIndexed();return t.translate(0,.0575,0),t.computeVertexNormals(),t}function ve({tone:e,angle:t,geo:n,hull:r}){let i=(0,M.useRef)(null),a=(0,M.useMemo)(()=>({cel:V({tone:e,dots:.8,spec:1,dis:9}),outline:U(.7,9)}),[e]);O((e,n)=>{let r=g(`crystal`);q([a.cel,a.outline],r),k&&(i.current.rotation.y+=n*.5),i.current.position.z=k?Math.sin(e.clock.elapsedTime*1.3+t*2)*.03:0});let o=.5;return(0,N.jsx)(`group`,{position:[Math.cos(t)*o,Math.sin(t)*o,.04],rotation:[Math.PI/2-.42,0,0],scale:1.18,children:(0,N.jsx)(`group`,{ref:i,rotation:[0,t,0],children:(0,N.jsx)(Y,{geometry:n,hull:r,cel:a.cel,outline:a.outline})})})}function ye(){let e=(0,M.useRef)(null),t=(0,M.useRef)(null),n=(0,M.useMemo)(()=>{let e=_e();return{geo:e,hull:W(e),settingGeo:new f(.5,.045,14,96),setting:V({tone:z.gold,dots:.9,spec:.9}),settingHull:U(.8)}},[]);return O((r,i)=>{let a=g(`crystal`);J(e.current,a)&&(q([n.setting,n.settingHull],a),k&&(t.current.rotation.z+=i*.12),e.current.scale.setScalar(.7+.3*a))}),(0,N.jsx)(`group`,{ref:e,visible:!1,rotation:[.18,-.12,0],children:(0,N.jsxs)(`group`,{ref:t,children:[(0,N.jsx)(Y,{geometry:n.settingGeo,cel:n.setting,outline:n.settingHull}),ge.map((e,t)=>(0,N.jsx)(ve,{tone:e,angle:Math.PI/2+t*Math.PI/3,geo:n.geo,hull:n.hull},t))]})})}var be=`
${y}
${B}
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
`;function xe(){let e=(0,M.useRef)(null),t=(0,M.useRef)(null),n=(0,M.useMemo)(()=>{let e=[],t=new A,n=new o,r=new c(0,0,1);for(let i=0;i<10;i++){let a=i/10*Math.PI*2;n.setFromAxisAngle(r,a),t.compose(new c(Math.cos(a)*.6,Math.sin(a)*.6,0),n,new c(1,1,1)),e.push(K(.27,.1,.27,t))}let i=G(e);return{casingGeo:new f(.6,.11,18,72),casing:V({tone:z.steel,dots:1,spec:1}),casingHull:U(1),coilGeo:i,coilHull:W(i),coil:V({tone:z.copper,dots:.8,spec:.8,dis:5}),coilOutline:U(.9,5),innerGeo:new f(.36,.04,12,64),inner:V({tone:[`#6b7899`,`#262d45`,`#c9d3ea`],dots:1,spec:.6}),innerHull:U(.8),coreGeo:new l(.29,40,24),core:new w({vertexShader:b,fragmentShader:be,uniforms:{uReveal:{value:0},uEdge:{value:R.clone()},uCell:P.uCell,uHot:{value:new _(`#ffffff`)},uGlow:{value:new _(`#9be7ff`)},uDeep:{value:new _(`#1f7ae0`)},uPulse:{value:0}}}),coreHull:U(1,4)}},[]);return O((r,i)=>{let a=g(`energy`);J(e.current,a)&&(q([n.casing,n.casingHull,n.coil,n.coilOutline,n.inner,n.innerHull,n.core,n.coreHull],a),n.core.uniforms.uPulse.value=k?.5+.5*Math.sin(r.clock.elapsedTime*2.4):.5,k&&(t.current.rotation.z-=i*.22),e.current.scale.setScalar(.6+.4*a))}),(0,N.jsxs)(`group`,{ref:e,visible:!1,rotation:[.12,-.18,0],children:[(0,N.jsxs)(`group`,{ref:t,children:[(0,N.jsx)(Y,{geometry:n.casingGeo,cel:n.casing,outline:n.casingHull}),(0,N.jsx)(Y,{geometry:n.coilGeo,hull:n.coilHull,cel:n.coil,outline:n.coilOutline})]}),(0,N.jsx)(Y,{geometry:n.innerGeo,cel:n.inner,outline:n.innerHull}),(0,N.jsx)(Y,{geometry:n.coreGeo,cel:n.core,outline:n.coreHull,scale:[1,1,.55]})]})}function Se(){let e=(0,M.useRef)(null),t=(0,M.useRef)(null),n=(0,M.useRef)(null),r=(0,M.useRef)(null),i=(0,M.useRef)(null),a=(0,M.useMemo)(()=>{let e=new A,t=new o,n=new c(0,0,1),r=new c(1,1,1),i=[];for(let a=0;a<24;a++){let o=a/24*Math.PI*2;t.setFromAxisAngle(n,o),e.compose(new c(Math.cos(o)*.68,Math.sin(o)*.68,0),t,r),i.push(K(a%6==0?.11:.06,.022,.02,e))}let a=[],s=.66,u=.24,d=.05;for(let[t,n]of[[1,1],[-1,1],[-1,-1],[1,-1]])e.makeTranslation(t*.5650000000000001,n*s,0),a.push(K(u,d,.04,e)),e.makeTranslation(t*s,n*.5650000000000001,0),a.push(K(d,u,.04,e));let p=G(i),m=G(a),h=e=>V({tone:[`#5cc8ff`,`#0c5a94`,`#e6f7ff`],dots:e,spec:.5});return{arcGeo:new f(.86,.028,8,48,1.5),arc:h(.4),arcHull:U(.7),tickGeo:p,tickHull:W(p),tick:h(0),tickOutline:U(.5,6),bracketGeo:m,bracketHull:W(m),bracket:h(.3),bracketOutline:U(.8),globeGeo:new l(.3,40,28),globe:h(1),globeHull:U(.9),latGeo:new f(.3,.011,6,64),lat:H(I,0),shade:new _,hi:new _,white:new _(`#ffffff`),black:new _(`#000000`)}},[]);return O((o,s)=>{let c=g(`holo`);if(!J(e.current,c))return;let l=k?o.clock.elapsedTime:0,u=[a.arc,a.tick,a.bracket,a.globe];a.shade.copy(v.accent).lerp(a.black,.55),a.hi.copy(v.accent).lerp(a.white,.6);for(let e of u)e.uniforms.uBase.value.copy(v.accent),e.uniforms.uShade.value.copy(a.shade),e.uniforms.uHi.value.copy(a.hi);q([...u,a.arcHull,a.tickOutline,a.bracketOutline,a.globeHull,a.lat],c),k&&(t.current.rotation.z-=s*.5,n.current.rotation.z+=s*.18,r.current.rotation.y+=s*.7),i.current.scale.setScalar(1+(k?Math.sin(l*2.2)*.035:0)),e.current.scale.setScalar(.6+.4*c)}),(0,N.jsxs)(`group`,{ref:e,visible:!1,children:[(0,N.jsx)(`group`,{ref:t,children:[0,Math.PI*2/3,Math.PI*4/3].map(e=>(0,N.jsx)(Y,{geometry:a.arcGeo,cel:a.arc,outline:a.arcHull,rotation:[0,0,e]},e))}),(0,N.jsx)(`group`,{ref:n,children:(0,N.jsx)(Y,{geometry:a.tickGeo,hull:a.tickHull,cel:a.tick,outline:a.tickOutline})}),(0,N.jsx)(`group`,{ref:i,children:(0,N.jsx)(Y,{geometry:a.bracketGeo,hull:a.bracketHull,cel:a.bracket,outline:a.bracketOutline})}),(0,N.jsxs)(`group`,{ref:r,rotation:[.35,0,-.2],children:[(0,N.jsx)(Y,{geometry:a.globeGeo,cel:a.globe,outline:a.globeHull}),(0,N.jsx)(`mesh`,{geometry:a.latGeo,material:a.lat,rotation:[Math.PI/2,0,0],scale:1.01}),(0,N.jsx)(`mesh`,{geometry:a.latGeo,material:a.lat,rotation:[Math.PI/2,0,0],position:[0,.16,0],scale:.86}),(0,N.jsx)(`mesh`,{geometry:a.latGeo,material:a.lat,rotation:[Math.PI/2,0,0],position:[0,-.16,0],scale:.86}),(0,N.jsx)(`mesh`,{geometry:a.latGeo,material:a.lat,scale:1.01})]})]})}function X(e,t,n){let i=new r;for(let r=0;r<=e*2;r++){let a=r%2==0?t:n,o=r/(e*2)*Math.PI*2+Math.PI/2,s=Math.cos(o)*a,c=Math.sin(o)*a;r===0?i.moveTo(s,c):i.lineTo(s,c)}return new C(i)}function Ce(){let e=(0,M.useRef)(null),t=(0,M.useRef)(null),n=(0,M.useMemo)(()=>({headGeo:new l(.3,36,24),head:V({tone:z.yellow,dots:.9,spec:1,dis:4}),headHull:U(1.2,4),starGeo:X(10,.6,.42),starInkGeo:X(10,.66,.47),starFill:H(z.red[0],0,4),starInk:H(I,0,4)}),[]);return O((r,i)=>{let a=g(`comet`);J(e.current,a)&&(q([n.head,n.headHull,n.starFill,n.starInk],a),k&&(t.current.rotation.z+=i*.4),e.current.scale.setScalar(.3+.7*a))}),(0,N.jsxs)(`group`,{ref:e,visible:!1,children:[(0,N.jsxs)(`group`,{ref:t,position:[0,0,-.12],children:[(0,N.jsx)(`mesh`,{geometry:n.starInkGeo,material:n.starInk,position:[0,0,-.005]}),(0,N.jsx)(`mesh`,{geometry:n.starGeo,material:n.starFill})]}),(0,N.jsx)(Y,{geometry:n.headGeo,cel:n.head,outline:n.headHull})]})}var Z=D?20:32,Q=[{off:-.19,w:.035},{off:0,w:.06},{off:.19,w:.035}];function $(){let e=(0,M.useRef)(null),{geo:t,mat:n,history:r,perp:a,dir:o,prevPerp:s}=(0,M.useMemo)(()=>{let e=Q.length*Z*2,t=new h;t.setAttribute(`position`,new x(new Float32Array(e*3),3).setUsage(ae));let n=[];for(let e=0;e<Q.length;e++){let t=e*Z*2;for(let e=0;e<Z-1;e++){let r=t+e*2;n.push(r,r+1,r+2,r+1,r+3,r+2)}}return t.setIndex(n),{geo:t,mat:new m({color:L.clone(),transparent:!0,opacity:0,depthWrite:!1,side:2}),history:Array.from({length:Z},()=>new c),perp:new c,dir:new c,prevPerp:new c(0,1,0)}},[]);return O(()=>{r[0].copy(v.cometWorld);let c=0;for(let e=1;e<Z;e++)r[e].lerp(r[e-1],.42),c+=r[e].distanceTo(r[e-1]);let l=Math.max(v.scale,.001),u=g(`comet`)*i.smoothstep(c/l,.15,.9);if(e.current.visible=u>.01,!e.current.visible)return;n.opacity=u*.9,n.color.lerpColors(L,I,v.day);let d=t.attributes.position.array;for(let e=0;e<Z;e++){let t=r[Math.max(0,e-1)],n=r[Math.min(Z-1,e+1)];o.subVectors(t,n),o.lengthSq()>1e-10?(a.set(-o.y,o.x,0).normalize(),s.copy(a)):a.copy(s);let i=1-e/(Z-1);for(let t=0;t<Q.length;t++){let{off:n,w:o}=Q[t],s=o*l*i*.5,c=r[e].x+a.x*n*l,u=r[e].y+a.y*n*l,f=(t*Z+e)*6;d[f]=c+a.x*s,d[f+1]=u+a.y*s,d[f+2]=-.05,d[f+3]=c-a.x*s,d[f+4]=u-a.y*s,d[f+5]=-.05}}t.attributes.position.needsUpdate=!0}),(0,N.jsx)(`mesh`,{ref:e,geometry:t,material:n,frustumCulled:!1,visible:!1})}var we=`
${y}
${B}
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
`,Te=`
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
`,Ee=`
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
`;function De(){let e=(0,M.useRef)(null),t=(0,M.useRef)(0),n=(0,M.useMemo)(()=>{let e=D?140:300,t=te(77),n=t=>new x(Float32Array.from({length:e},t),1),r=new h;return r.setAttribute(`position`,new x(new Float32Array(e*3),3)),r.setAttribute(`aAngle`,n(()=>t()*Math.PI*2)),r.setAttribute(`aRate`,n(()=>.45+t()*.7)),r.setAttribute(`aOffset`,n(()=>t())),r.setAttribute(`aSize`,n(()=>.06+t()*.08)),r.setAttribute(`aDrift`,n(()=>.04+t()*.28)),{discGeo:new j(.86,96),disc:new w({vertexShader:b,fragmentShader:we,uniforms:{uReveal:{value:0},uEdge:{value:R.clone()},uCell:P.uCell,uPhase:{value:0},uHover:{value:0},uBurst:{value:0},uDeep:{value:new _(`#14072e`)},uMid:{value:new _(`#6d28d9`)},uGlow:{value:new _(`#ffb347`)},uInk:{value:I.clone()}}}),ringGeo:new f(.9,.045,12,120),ring:V({tone:z.orange,dots:.6,spec:1}),ringHull:U(.9),sparkGeo:r,spark:new w({vertexShader:Te,fragmentShader:Ee,uniforms:{uTime:P.uTime,uPhase:{value:0},uPx:{value:v.px},uScale:{value:1},uHot:{value:new _(`#fff6c2`)},uWarm:{value:new _(`#ff9a1f`)},uInk:{value:I.clone()},uOpacity:{value:0}},transparent:!0,depthWrite:!1})}},[]);return O((r,i)=>{let a=g(`portal`);J(e.current,a)&&(k&&(t.current+=i*(.6+v.hover*1.4+v.burst*3)),q([n.disc,n.ring,n.ringHull],a),n.disc.uniforms.uPhase.value=t.current,n.disc.uniforms.uHover.value=v.hover,n.disc.uniforms.uBurst.value=v.burst,n.spark.uniforms.uPhase.value=t.current*1.3,n.spark.uniforms.uPx.value=v.px,n.spark.uniforms.uScale.value=v.scale,n.spark.uniforms.uOpacity.value=a,e.current.scale.setScalar((.5+.5*a)*(1+v.hover*.06+v.burst*.08)))}),(0,N.jsxs)(`group`,{ref:e,visible:!1,children:[(0,N.jsx)(`mesh`,{geometry:n.discGeo,material:n.disc}),(0,N.jsx)(Y,{geometry:n.ringGeo,cel:n.ring,outline:n.ringHull}),(0,N.jsx)(`points`,{geometry:n.sparkGeo,material:n.spark,frustumCulled:!1})]})}function Oe(){let e=(0,M.useRef)(null),{gl:t,camera:n,scene:r,invalidate:a}=T();return(0,M.useEffect)(()=>{let i=!0,o=0,s=e.current,c=[];s.traverse(e=>{e.visible||=(c.push(e),!0)});let l=t.compileAsync(s,n,r);return c.forEach(e=>e.visible=!1),l.catch(()=>{}).finally(()=>{if(i&&(v.comicReady=!0,!k)){let e=performance.now()+1500,t=()=>{a(),performance.now()<e&&(o=requestAnimationFrame(t))};t()}}),()=>{i=!1,cancelAnimationFrame(o),v.comicReady=!1}},[t,n,r,a]),O(e=>{let t=e.gl.getPixelRatio();P.uCell.value=5.5*t,P.uTime.value=k?e.clock.elapsedTime:0;let n=Math.max(1,v.scale*v.px/10),r=i.clamp(n*.012,1.6*t,4.5*t);P.uOutline.value=r/n}),(0,N.jsxs)(`group`,{ref:e,children:[(0,N.jsx)(de,{}),(0,N.jsx)(he,{}),(0,N.jsx)(ye,{}),(0,N.jsx)(xe,{}),(0,N.jsx)(Se,{}),(0,N.jsx)(Ce,{}),(0,N.jsx)(De,{})]})}export{$ as ComicCometTrail,Oe as ComicForms};