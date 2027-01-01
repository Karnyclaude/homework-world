// Renderer, cartoon shading, ink outlines, shadows that lie on the hills, and the model loader
import * as THREE from './lib/three.module.min.js';
import { cl, set, emit, again, getJson, storeSet } from './util.js';
THREE.ColorManagement.enabled = false;
export const NB = 16; // most bones a figure may have
export const SUN = new THREE.Vector3(.5, .78, .42).normalize();
const c = s => new THREE.Color(s);
// values shared by every material, changed once per frame
export const U = {
  L: { value: SUN }, LC: { value: c('#fff') }, shade: { value: c('#8f86bd') }, fogC: { value: c('#bfe6ff') }, fogD: { value: new THREE.Vector2(160, 520) }, rimC: { value: c('#fff1d0') }, time: { value: 0 },
  pl: { value: [new THREE.Vector4(0, -999, 0, 1), new THREE.Vector4(0, -999, 0, 1)] }, plc: { value: [c('#000'), c('#000')] },
  hm: { value: null }, hs: { value: 1000 }, shT: { value: null }, shM: { value: new THREE.Matrix4() }, shK: { value: new THREE.Vector3(0, 1 / 1024, 40) }, hdr: { value: 0 }, night: { value: 0 }, flat: { value: 0 }, me: { value: new THREE.Vector3() }, see: { value: new THREE.Vector3(0, -999, 0) }
};
// is this point in the sun? 1 = lit, 0 = in the shadow of something; 'far' is the answer outside the shadow picture
export const SUNAT = `uniform highp sampler2DShadow shT;uniform mat4 shM;uniform vec3 shK;
float sunAt(vec3 w,float far){if(shK.x<.5)return far;vec3 q=(shM*vec4(w,1.)).xyz;float e=max(abs(q.x),abs(q.y));if(e>.97)return far;vec3 p=q*.5+.5;p.z-=.0016;float t=shK.y;
 float s=(texture(shT,p+vec3(-.6*t,-.4*t,0.))+texture(shT,p+vec3(.6*t,.4*t,0.))+texture(shT,p+vec3(-.4*t,.6*t,0.))+texture(shT,p+vec3(.4*t,-.6*t,0.)))*.25;return mix(smoothstep(.28,.72,s),far,smoothstep(.8,.97,e));}`;
const COMMON = `uniform vec3 L,LC,shade,fogC,rimC;uniform float hdr,night;uniform vec2 fogD;uniform vec4 pl[2];uniform vec3 plc[2];
vec3 fogged(vec3 c,vec3 w,float keep){float f=smoothstep(fogD.x,fogD.y,length(cameraPosition-w));return mix(c,fogC,f*(1.-keep));}
vec3 glowAt(vec3 b,vec3 n,vec3 w){vec3 s=vec3(0.);for(int i=0;i<2;i++){vec3 d=pl[i].xyz-w;float a=clamp(1.-length(d)/pl[i].w,0.,1.);s+=plc[i]*smoothstep(0.,.1,dot(n,normalize(d))+.15)*(smoothstep(.0,.2,a)*.45+smoothstep(.45,.5,a)*.55);}return s*(b*.8+.15);}`;
const VS = `attribute vec3 on;attribute vec3 color;attribute vec4 aux;varying vec3 vN,vW,vC,vO;varying vec2 vU;varying vec3 vA;uniform float sc,time,ow;
#ifdef RIG
uniform mat4 bones[${NB}];uniform vec2 hands;uniform float sway,bulge;
#endif
#ifdef PLANAR
uniform vec3 L,gp,gn;
#endif
void main(){vec3 p=position*sc;vC=color;vA=vec3(aux.yz,0.);vU=uv;vO=p;
#ifdef RIG
 int b=int(aux.x+.5);float fl=floor(aux.z+.5);
 if(fl>9.5){float side=b<7?hands.x:hands.y;if(abs(fl-10.-side)>.5)p=vec3(0.);}
 if(fl>1.5&&fl<3.5){float k=clamp(((fl<2.5?-.1:.2)-p.y)/2.2,0.,1.2);p.x+=sway*k*k;p.z-=bulge*k*k;}
 mat4 M=bones[b];
#else
 mat4 M=modelMatrix;
 #ifdef USE_INSTANCING
 M=M*instanceMatrix;
 #endif
#endif
 vec4 w=M*vec4(p,1.);
#ifndef RIG
 if(aux.z>4.5&&aux.z<5.5){float k=max(aux.w,0.)*.02;w.x+=sin(time*1.3+w.x*.08+w.z*.05)*k*1.6;w.z+=cos(time*1.1+w.x*.06)*k;}
 #ifdef USE_INSTANCING
 if(aux.z>5.5&&aux.z<6.5){float a=sin(time*21.+float(gl_InstanceID)*1.7)*.95+.12,r=abs(p.x)-.3;if(r>0.){vec3 q=vec3(sign(p.x)*(.3+r*cos(a)),p.y+r*sin(a),p.z);w=M*vec4(q,1.);}}
 #endif
#endif
 vW=w.xyz;vN=normalize(mat3(M)*normal);
#ifdef PLANAR
 float t=max(dot(w.xyz-gp,gn),0.)/max(dot(L,gn),.25);w.xyz-=L*t;w.xyz+=gn*.06;gl_Position=projectionMatrix*viewMatrix*w;
#elif defined(OUTL)
 vec4 v=viewMatrix*w;vec3 n2=normalize(mat3(viewMatrix)*mat3(M)*on);float d=-v.z;v.xyz+=n2*ow*clamp(.5+d*.05,.5,2.8);v.z-=.003*d;gl_Position=projectionMatrix*v;
#else
 gl_Position=projectionMatrix*viewMatrix*w;
#endif
}`;
const FS = `precision highp float;varying vec3 vN,vW,vC,vO,vA;varying vec2 vU;uniform vec3 tint,glowC;uniform vec4 over;uniform float cut,alpha;
${COMMON}
#ifdef FACE
uniform sampler2D map;uniform vec4 fuv;
#endif
#ifdef SEE
uniform vec3 see;
#endif
${SUNAT}
void main(){
#ifdef SEE // scenery between the camera and the player turns see-through
 if(see.y>-900.){vec3 d=see-cameraPosition,e=vW-cameraPosition;float l=length(d);d/=l;float t=dot(e,d);if(t<l-2.2){float r=length(e-d*max(t,0.)),q=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(q<smoothstep(3.4,1.9,r)*.88)discard;}}
#endif
#ifdef PLANAR
 gl_FragColor=vec4(.10,.07,.24,alpha);
#else
 float dis=1.;if(cut>0.){dis=fract(sin(dot(floor(vO*7.),vec3(12.98,78.2,37.7)))*43758.5)-cut;if(dis<0.)discard;}
#ifdef DEPTH
 gl_FragColor=vec4(1.);
#elif defined(OUTL)
 vec3 c=mix(vC*tint*.22+vec3(.05,.03,.07),vec3(.05,.03,.09),.45);if(vA.x>2.5&&vA.x<3.5)c=vC*.6;c=mix(c,over.rgb,over.a*.6);
 gl_FragColor=vec4(fogged(c,vW,0.),1.);
#else
 vec3 b=vC*tint;float kind=vA.x;
 #ifdef FACE
 if(vA.y>.5&&vA.y<1.5){vec4 t=texture2D(map,vU*fuv.xy+fuv.zw);b=mix(b,t.rgb,t.a);}
 #endif
 vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 v=normalize(cameraPosition-vW);float nl=dot(n,L);
 float lit=smoothstep(-.03,.03,nl+(kind>3.5?.22:.05))*sunAt(vW+n*.16,1.);vec3 sd=shade;
 #ifdef RIG
 sd=mix(shade,LC,.34);
 #endif
 vec3 c=b*mix(sd*(.9+.16*n.y),LC,lit);float nv=max(dot(n,v),0.);
 if(kind>.5&&kind<1.5){float h=dot(n,normalize(v+vec3(0.,.55,0.)));float z=.045*sin(atan(vO.x,vO.z+.2)*31.);c+=smoothstep(0.,.015,.036-abs(h-.875-z))*step(.15,vO.y)*lit*(b*.9+.1);}
 if(kind>1.5&&kind<2.5){vec3 r=reflect(-v,n);float q=smoothstep(.55,.6,r.y)*.5+smoothstep(-.12,-.08,r.y)*(1.-smoothstep(.1,.14,r.y))*.3;c+=q*mix(vec3(1.),b,.4);}
 c+=smoothstep(.64,.7,1.-nv)*smoothstep(-.35,.3,nl)*.42*rimC*(b*.7+.3)*(kind>3.5?.5:1.);
 c+=glowAt(b,n,vW);float gl=0.;if(kind>2.5&&kind<3.5){c=b*(1.12+hdr*(.22+.6*night));gl=.7;}
 #ifdef WIN
 if(b.r>.9&&b.g>.68&&b.b<.7&&b.b<b.g-.12)c=mix(c,b*(1.05+.5*hdr),night);
 #endif
 c+=glowC*(.35+.65*(1.-nv));c=mix(c,over.rgb*(1.+.5*hdr),over.a);if(cut>0.)c=mix(c,vec3(1.,.93,.7)*(1.2+hdr),smoothstep(.16,.02,dis));
 gl_FragColor=vec4(fogged(c,vW,gl),alpha);
#endif
#endif
}`;
const own = () => ({ tint: { value: c('#fff') }, glowC: { value: c('#000') }, over: { value: new THREE.Vector4(1, .2, .2, 0) }, cut: { value: 0 }, alpha: { value: 1 }, sc: { value: 1 }, ow: { value: .03 } });
export const SHARED = ['see', 'L', 'LC', 'shade', 'fogC', 'fogD', 'rimC', 'time', 'pl', 'plc', 'shT', 'shM', 'shK', 'hdr', 'night'];
export function toon(o = {}, uni = own()) {
  const defines = {}; for (const k of ['RIG', 'FACE', 'OUTL', 'PLANAR', 'SEE', 'DEPTH', 'WIN']) if (o[k]) defines[k] = 1;
  const uniforms = { ...uni }; for (const k of SHARED) uniforms[k] = U[k];
  const m = new THREE.ShaderMaterial({ defines, uniforms, vertexShader: VS, fragmentShader: FS, side: o.OUTL ? THREE.BackSide : o.dbl || o.DEPTH ? THREE.DoubleSide : THREE.FrontSide, colorWrite: !o.DEPTH, transparent: !!(o.PLANAR || o.alpha) });
  if (o.PLANAR) Object.assign(m, { depthWrite: false, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  return m;
}
export const ownUniforms = own;
// ---- plain objects: a coloured mesh with an ink line, all sharing two materials ----
export const MAT = { base: toon(), dbl: toon({ dbl: 1 }), line: toon({ OUTL: 1 }), seeBase: toon({ SEE: 1 }), seeLine: toon({ OUTL: 1, SEE: 1 }), cast: toon({ DEPTH: 1 }) };
// a copy that only the sun sees: it draws into the shadow picture (layer 1), never on screen
export const caster = (geo, m = MAT.cast) => { const x = new THREE.Mesh(geo, m); x.layers.set(1); return x; };
export function thing(geo, o = {}) {
  const g = new THREE.Group(); g.opt = o; let m = o.dbl ? MAT.dbl : MAT.base, l = MAT.line;
  if (o.own) { const u = own(); if (o.scale) u.sc.value = o.scale; m = toon({ dbl: o.dbl, alpha: o.alpha, WIN: o.win }, u); if (o.cast !== 0) g.cast = caster(geo, toon({ DEPTH: 1 }, u)); l = toon({ OUTL: 1 }, u); g.u = u; if (o.ow) u.ow.value = o.ow; }
  g.add(g.body = new THREE.Mesh(geo, m)); if (o.line !== 0) { g.add(g.line = new THREE.Mesh(geo, l)); } if (o.cast !== 0) g.add(g.cast = g.cast || caster(geo)); return g;
}
const from64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
export function unpack(j) {
  const b = from64(j.b64), n = j.nv, g = new THREE.BufferGeometry(); let o = 0;
  const A = (k, T, s, by, norm, items = s) => { g.setAttribute(k, new THREE.BufferAttribute(new T(b, o, n * s), items, norm)); o += n * by; };
  A('position', Int16Array, 4, 8, true); A('normal', Int8Array, 4, 4, true); A('on', Int8Array, 4, 4, true); A('color', Uint8Array, 4, 4, true); A('aux', Uint8Array, 4, 4, false); A('uv', Uint16Array, 2, 4, true);
  g.setIndex(new THREE.BufferAttribute(j.big ? new Uint32Array(b.slice(o)) : new Uint16Array(b, o, j.ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), j.scale * 1.8); return g;
}
// ---- many copies of one small model that all move on their own (bats): one body, one ink line, one shadow caster ----
export function flockOf(geo, n) {
  const u = own(), o = { u, n: 0, max: n, all: [] }, mk = (m, layer) => { const x = new THREE.InstancedMesh(geo, m, n); x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); x.frustumCulled = false; x.count = 0; if (layer) x.layers.set(layer); o.all.push(x); return x; };
  u.ow.value = .02; const body = mk(toon({ dbl: 1 }, u)); for (const x of [mk(toon({ OUTL: 1 }, u)), mk(toon({ DEPTH: 1 }, u), 1)]) x.instanceMatrix = body.instanceMatrix; body.flock = o; G.scene.add(...o.all);
  o.begin = () => { o.n = 0; o.near = -1; }; o.far = () => { o.near = o.n; }; /* copies put after far() get no ink line and no shadow */ o.put = m => { if (o.n < n) body.setMatrixAt(o.n++, m); }; o.end = () => { for (const x of o.all) { x.count = x === body || o.near < 0 ? o.n : o.near; x.visible = x.count > 0; } body.instanceMatrix.needsUpdate = true; }; o.end(); return o;
}
// ---- baked models from the movie ----
export const MODELS = {}, FACES = {};
export async function loadModel(id, face, most) {
  const [j, t] = await Promise.all([getJson(`assets/models/${id}.json`, most), face ? again(() => new Promise((ok, no) => new THREE.TextureLoader().load(`assets/models/${id}_face.webp`, ok, null, () => no(Error(id + ' face')))), most) : null]);
  j.geo = unpack(j); delete j.b64; MODELS[id] = j; if (t) { t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; FACES[id] = t; }
}
// ---- the same body with fewer triangles for when it stands far away. Points close together, on the same bone and with the same colour, become one ----
const CELL = [0, .12, .2, .36], FINE = { low: 3, medium: 2.4, high: 2 }; let lodAt = 0; // cell size, and how many pixels a cell may cover before the finer body is needed
export const lodFor = d => { const px = G.h * G.dpr / (2 * Math.max(1, d) * Math.tan(G.cam.fov * Math.PI / 360)), m = FINE[Q.name]; let k = 3; while (k && CELL[k] * px >= m) k--; return k; };
export function lodGeo(j, k) {
  if (!k) return j.geo; const L = j.lods ||= []; if (L[k]) return L[k]; const now = performance.now(); if (now - lodAt < 60) return L[k - 1] || j.geo; lodAt = now; // one at a time, so it is never noticed
  const A = j.geo.attributes, P = A.position.array, C = A.color.array, X = A.aux.array, I = j.geo.index.array, n = j.nv, pal = new Map(), M = new Map(), sum = [], of = new Uint32Array(n), best = [], far = [];
  for (let i = 0; i < n; i++) { const a = i * 4, q = CELL[k] / j.scale * 32767 / (X[a] ? 1 : 1.4), c = C[a] << 16 | C[a + 1] << 8 | C[a + 2]; let h = pal.get(c); if (h === undefined) pal.set(c, h = pal.size); const key = (((((Math.round(P[a] / q) + 64) * 128 + Math.round(P[a + 1] / q) + 64) * 128 + Math.round(P[a + 2] / q) + 64) * 16 + X[a]) * 256 + X[a + 1]) * 16 + X[a + 2] + h * 2 ** 37; let g = M.get(key); if (g === undefined) { M.set(key, g = sum.length); sum.push([0, 0, 0, 0]); best.push(i); far.push(1e18); } of[i] = g; const s = sum[g]; s[0] += P[a]; s[1] += P[a + 1]; s[2] += P[a + 2]; s[3]++; }
  for (let i = 0; i < n; i++) { const g = of[i], s = sum[g], a = i * 4, d = (P[a] - s[0] / s[3]) ** 2 + (P[a + 1] - s[1] / s[3]) ** 2 + (P[a + 2] - s[2] / s[3]) ** 2; if (d < far[g]) { far[g] = d; best[g] = i; } } // the point nearest to the middle of its cell stays
  const O = []; for (let i = 0; i < I.length; i += 3) { const a = of[I[i]], b = of[I[i + 1]], c = of[I[i + 2]]; if (a !== b && b !== c && a !== c) O.push(best[a], best[b], best[c]); }
  const g = new THREE.BufferGeometry(); for (const q in A) g.setAttribute(q, A[q]); g.setIndex(new THREE.BufferAttribute(n > 65535 ? new Uint32Array(O) : new Uint16Array(O), 1)); g.boundingSphere = j.geo.boundingSphere; return L[k] = g;
}
export function prop(id, o = {}) { const j = MODELS[id], g = thing(j.geo, { own: 1, scale: j.scale, ...o }); return g; }

// ---- renderer with automatic resolution ----
export const G = { scene: new THREE.Scene(), cam: new THREE.PerspectiveCamera(55, 1, .3, 1500), r: null, q: 2, dpr: 1, w: 1, h: 1 };
// sm: size of the shadow picture (0 = simple flat shadows) · smr: how far around the player it reaches · post: 0 none, 1 glow and grading, 2 also sun shafts
const QUAL = { low: { dpr: 1, fog: 330, grass: 900, line: 90, shadow: 45, sm: 0, smr: 0, post: 0, lod: 130 }, medium: { dpr: 1.5, fog: 470, grass: 4200, line: 170, shadow: 110, sm: 1024, smr: 38, post: 1, lod: 200 }, high: { dpr: 2, fog: 640, grass: 9600, line: 300, shadow: 130, sm: 2048, smr: 54, post: 2, lod: 320 } };
export let Q = QUAL.medium; let scale = 1, fast = 0;
// what turned out to run smoothly on this device is kept for two days, so the next start is smooth from the first second
const STEP = ['low', 'medium', 'high'], learn = () => { if (set.gfx === 'auto') { set.tune = { q: Q.name, post: Q.post, s: +scale.toFixed(2), at: Date.now() }; storeSet(); } };
const learnt = k => { const t = set.gfx === 'auto' && set.tune, age = t ? Date.now() - t.at : -1; return t && QUAL[t.q] && STEP.indexOf(t.q) <= STEP.indexOf(k) && age >= 0 && age < 1728e5 ? t : null; };
export const quality = () => {
  let k = set.gfx; if (k === 'auto') { const m = navigator.deviceMemory || 4, n = navigator.hardwareConcurrency || 4, phone = matchMedia('(pointer: coarse)').matches; k = phone ? (m >= 6 && n >= 8 ? 'medium' : m <= 2 || n <= 4 && m <= 3 ? 'low' : 'medium') : n >= 8 ? 'high' : 'medium'; }
  const t = learnt(k); if (t) k = t.q; Q = { ...QUAL[k], name: k }; scale = 1; if (t) { if (!t.post) Q.post = 0; scale = Math.min(1, Math.max(.55, +t.s || 1)); } U.fogD.value.set(Q.fog * .3, Q.fog); resize();
};
export function initGfx(canvas) {
  const r = G.r = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
  r.outputColorSpace = THREE.LinearSRGBColorSpace; r.sortObjects = true; r.info.autoReset = false; quality(); addEventListener('resize', resize);
  canvas.addEventListener('webglcontextlost', () => emit('gfxlost')); canvas.addEventListener('webglcontextrestored', () => setTimeout(() => emit('gfxback')));
}
export function resize() {
  if (!G.r) return; const w = Math.max(1, innerWidth), h = Math.max(1, innerHeight); G.w = w; G.h = h; G.dpr = Math.min(devicePixelRatio || 1, Q.dpr) * scale;
  G.r.setPixelRatio(G.dpr); G.r.setSize(w, h, false); G.cam.aspect = w / h; G.cam.fov = w < h ? 68 : 55; G.cam.updateProjectionMatrix();
}
// lower or raise the drawing resolution to keep the game smooth; if that is not enough, drop one quality step
let sum = 0, cnt = 0, before = 0, capped = false;
export function autoScale(dt) {
  sum += dt; cnt++; if (sum < 1.6) return; const a = sum / cnt; sum = cnt = 0; const limit = capped ? 1 / 24 : 1 / 40;
  if (before) { const helped = a < before * .95; before = 0; if (!helped && a < 1 / 27) { capped = true; scale = Math.min(1, scale + .12); resize(); learn(); return; } } // the screen itself runs at 30: fewer pixels do not help
  if (a > limit) { fast = 0; if (scale > .6) { before = a; scale = Math.max(.55, scale - .14); resize(); } else if (Q.post === 1 && scale <= .6 && Q.name === 'medium') { Q.post = 0; scale = .85; resize(); } else if (set.gfx === 'auto' && Q.name !== 'low') { const n = Q.name === 'high' ? 'medium' : 'low'; Q = { ...QUAL[n], name: n }; U.fogD.value.set(Q.fog * .3, Q.fog); scale = .85; resize(); emit('regrass'); } learn(); } else if (a < 1 / 52) { fast += 1.6; if (fast > 14 && scale < 1) { scale = Math.min(1, scale + .08); fast = 0; resize(); learn(); } }
}
