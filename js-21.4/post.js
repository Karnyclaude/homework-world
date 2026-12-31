// The two extra passes of a picture: the sun's shadow picture before it, and glow, sun shafts and colour grading after it
import * as THREE from './lib/three.module.min.js';
import { G, U, Q, SUN } from './gfx.js';
import { cl, mix } from './util.js';

// ---- sun shadows ----
const sun = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 420); sun.layers.set(1);
let map = null, none = null, skip = 0; const c = new THREE.Vector3(), f = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
X.crossVectors(new THREE.Vector3(0, 1, 0), SUN).normalize(); Y.crossVectors(SUN, X).normalize();
const target = n => { const t = new THREE.WebGLRenderTarget(n, n, { format: THREE.RedFormat, depthBuffer: true, stencilBuffer: false, generateMipmaps: false }), d = new THREE.DepthTexture(n, n, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; t.depthTexture = d; return t; };
export function noShadows() { // a tiny empty picture, because the shaders always need one
  if (!none) { none = target(4); G.r.setRenderTarget(none); G.r.clear(true, true, false); G.r.setRenderTarget(null); } U.shT.value = none.depthTexture; U.shK.value.x = 0;
}
function shadows(me) {
  if (!none) noShadows(); if (!Q.sm) { if (map) { map.dispose(); map = null; } noShadows(); return; }
  if (!map || map.width !== Q.sm) {
    map?.dispose(); map = target(Q.sm); skip = 0;
  }
  if (Q.name === 'medium' && skip++ % 2) return; // every other picture is enough there
  const R = Q.smr; G.cam.getWorldDirection(f); f.y = 0; f.normalize(); c.copy(me).addScaledVector(f, R * .62);
  // move in whole pixels, so that shadow edges do not crawl
  const px = R * 2 / Q.sm, a = Math.round(c.dot(X) / px) * px, b = Math.round(c.dot(Y) / px) * px, d = c.dot(SUN); c.set(0, 0, 0).addScaledVector(X, a).addScaledVector(Y, b).addScaledVector(SUN, d);
  sun.left = sun.bottom = -R; sun.right = sun.top = R; sun.position.copy(c).addScaledVector(SUN, 190); sun.up.set(0, 1, 0); sun.lookAt(c); sun.updateProjectionMatrix(); sun.updateMatrixWorld(); sun.matrixWorldInverse.copy(sun.matrixWorld).invert();
  U.shM.value.multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse); U.shK.value.set(1, 1 / Q.sm, R);
  U.shT.value = none.depthTexture; G.r.setRenderTarget(map); G.r.clear(true, true, false); G.r.render(G.scene, sun); G.r.setRenderTarget(null); U.shT.value = map.depthTexture;
}

// ---- glow and grading ----
const tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
const flat = new THREE.Camera(), quad = new THREE.Mesh(tri), qs = new THREE.Scene(); quad.frustumCulled = false; qs.add(quad);
const pass = (u, fs) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: u, vertexShader: 'varying vec2 u;void main(){u=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `precision highp float;varying vec2 u;${fs}` });
const T = () => ({ value: null }), V2 = () => ({ value: new THREE.Vector2() });
const bright = pass({ t: T(), px: V2() }, `uniform sampler2D t;uniform vec2 px;vec3 g(vec2 o){vec3 c=min(texture2D(t,u+o*px).rgb,vec3(4.));float m=max(c.r,max(c.g,c.b));return c*smoothstep(1.02,1.5,m);}void main(){gl_FragColor=vec4((g(vec2(-1.,-1.))+g(vec2(1.,-1.))+g(vec2(-1.,1.))+g(vec2(1.,1.)))*.25,1.);}`);
const down = pass({ t: T(), px: V2() }, `uniform sampler2D t;uniform vec2 px;void main(){vec3 c=texture2D(t,u).rgb*4.;c+=texture2D(t,u+px*vec2(-1.,-1.)).rgb+texture2D(t,u+px*vec2(1.,-1.)).rgb+texture2D(t,u+px*vec2(-1.,1.)).rgb+texture2D(t,u+px*vec2(1.,1.)).rgb;gl_FragColor=vec4(c/8.,1.);}`);
const up = pass({ t: T(), t2: T(), px: V2() }, `uniform sampler2D t,t2;uniform vec2 px;void main(){vec3 c=(texture2D(t,u+px*vec2(-1.,0.)).rgb+texture2D(t,u+px*vec2(1.,0.)).rgb+texture2D(t,u+px*vec2(0.,1.)).rgb+texture2D(t,u+px*vec2(0.,-1.)).rgb)*.17+(texture2D(t,u+px*vec2(-.7)).rgb+texture2D(t,u+px*vec2(.7)).rgb+texture2D(t,u+px*vec2(-.7,.7)).rgb+texture2D(t,u+px*vec2(.7,-.7)).rgb)*.08;gl_FragColor=vec4(texture2D(t2,u).rgb+c*.92,1.);}`);
// look at the end: zoom blur, glow, sun shafts, colour, speed lines, vignette, and the black-and-white frame of a huge hit
export const LOOK = { zoom: 0, speed: 0, hit: 0, sat: 1, dark: 0 };
const last = pass({ t: T(), b: T(), sun: { value: new THREE.Vector3() }, sunC: { value: new THREE.Color('#fff3d0') }, k: { value: new THREE.Vector4() }, k2: { value: new THREE.Vector4(1, 0, 0, 1) }, time: U.time }, `uniform sampler2D t,b;uniform vec3 sun,sunC;uniform vec4 k,k2;uniform float time;
float h(float n){return fract(sin(n*127.1)*43758.5453);}
void main(){vec2 d=u-.5;float r=length(d*vec2(min(k2.w,1.6)/1.2,1.))*1.35;vec3 c;
 if(k.x>.002){c=vec3(0.);for(int i=0;i<7;i++){float q=1.-k.x*float(i)/7.*smoothstep(.1,.8,r);c+=texture2D(t,.5+d*q).rgb;}c/=7.;}else c=texture2D(t,u).rgb;
 vec3 g=texture2D(b,u).rgb;c+=g*.34;
 if(sun.z>.01){vec2 s=(sun.xy-u)/14.;vec2 p=u;float a=0.,w=1.;for(int i=0;i<14;i++){p+=s;vec3 q=texture2D(b,p).rgb;a+=max(q.r,max(q.g,q.b))*w;w*=.93;}c+=sunC*min(a/14.,1.)*sun.z;}
 float m=max(c.r,max(c.g,c.b));if(m>1.)c=mix(c/m,vec3(1.),clamp((m-1.)*.42,0.,1.));
 float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.05*k2.x);c=mix(c,c*c*(3.-2.*c),.22);c+=vec3(.012,.0,.03)*(1.-l);
 if(k.y>.01){float a=atan(d.y,d.x),n=floor(a*46.);float q=step(.62,h(n+floor(time*22.)*7.))*smoothstep(.62-.25*h(n+3.),1.05,r);c=mix(c,vec3(1.),q*k.y*.55);}
 c*=1.-.24*smoothstep(.55,1.25,r)-k2.y*smoothstep(-.1,.9,r);
 if(k.z>.01){float q=smoothstep(.42,.5,l+.12*sin(atan(d.y,d.x)*38.+time*60.)*smoothstep(.1,.7,r));c=mix(c,mix(vec3(.09,.05,.16),vec3(1.),q),k.z);}
 gl_FragColor=vec4(c,1.);}`);
let main = null, L = [], ok = null; const px = new THREE.Vector2();
const half = () => { if (ok === null) { const x = G.r.extensions; ok = !!(x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float')); } return ok; };
function targets(w, h) {
  if (main && main.width === w && main.height === h && main.lv === Q.post) return; main?.dispose(); L.forEach(q => q.dispose()); const o = { type: THREE.HalfFloatType, generateMipmaps: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
  main = new THREE.WebGLRenderTarget(w, h, { ...o, samples: 4, stencilBuffer: true, depthBuffer: true }); main.lv = Q.post; L = []; let a = w, b = h; for (let i = 0; i < (Q.post > 1 ? 5 : 4); i++) { a = Math.max(2, a >> (i ? 1 : 2)); b = Math.max(2, b >> (i ? 1 : 2)); L.push(new THREE.WebGLRenderTarget(a, b, { ...o, depthBuffer: false })); }
}
const go = (m, to) => { quad.material = m; G.r.setRenderTarget(to); G.r.render(qs, flat); };
const v = new THREE.Vector3();
export function draw(me, sunDir, dt = .016) {
  const r = G.r; r.info.reset(); shadows(me); const on = Q.post > 0 && half(); U.hdr.value = on ? 1 : 0; for (const k of ['zoom', 'speed', 'hit', 'dark']) LOOK[k] = Math.max(0, LOOK[k] - dt * (k === 'hit' ? 9 : k === 'dark' ? 1.6 : 2.6));
  if (!on) { r.setRenderTarget(null); r.render(G.scene, G.cam); return; }
  r.getDrawingBufferSize(px); targets(px.x, px.y); r.setRenderTarget(main); r.render(G.scene, G.cam);
  bright.uniforms.t.value = main.texture; bright.uniforms.px.value.set(1 / px.x, 1 / px.y); go(bright, L[0]);
  for (let i = 1; i < L.length; i++) { down.uniforms.t.value = L[i - 1].texture; down.uniforms.px.value.set(1 / L[i - 1].width, 1 / L[i - 1].height); go(down, L[i]); }
  // add the wide glows back on the way up (each level is written into the next bigger one's spare)
  for (let i = L.length - 2; i >= 0; i--) { up.uniforms.t.value = (i === L.length - 2 ? L[i + 1] : L[i + 1].sum).texture; up.uniforms.t2.value = L[i].texture; up.uniforms.px.value.set(1 / L[i + 1].width, 1 / L[i + 1].height); if (!L[i].sum || L[i].sum.width !== L[i].width) L[i].sum = L[i].clone(); go(up, L[i].sum); }
  const u = last.uniforms; u.t.value = main.texture; u.b.value = L[0].sum.texture; u.k.value.set(cl(LOOK.zoom, 0, .5), cl(LOOK.speed), cl(LOOK.hit), 0); u.k2.value.set(LOOK.sat, cl(LOOK.dark, 0, .7), 0, G.w / G.h);
  // sun shafts only while the sun is in view
  v.copy(G.cam.position).addScaledVector(sunDir, 100).project(G.cam); const seen = v.z < 1 && Q.post > 1 && U.night.value < .4; const e = Math.max(Math.abs(v.x), Math.abs(v.y)); u.sun.value.set(v.x * .5 + .5, v.y * .5 + .5, seen ? mix(.55, 0, cl((e - .7) / .9)) : 0); u.sunC.value.copy(U.LC.value);
  go(last, null);
}
