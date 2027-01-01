// Krit's domain: the math realm. A floor of graph paper in the middle of nowhere, with a ruler around it and the whole school book floating outside
import * as THREE from '../lib/three.module.min.js';
import { G, U, thing, flockOf } from '../gfx.js';
import { V, Bag, M4, box, cyl, extr, torus } from '../shape.js';
import { write, EQ, GOLD, CY, CREAM, compass, protGeo } from './math.js';
import { place } from './kit.js';
import { cl, PI, TAU, hsh } from '../util.js';
const SIZE = 27, EDGE = 29.4, PK = '#ff7ab8', up = -PI / 2;
// a flat strip along points on the floor
function strip(P, w, y) { const A = [], I = [], n = P.length; for (let i = 0; i < n; i++) { const a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2; A.push(P[i][0] - nx, y, P[i][1] - nz, P[i][0] + nx, y, P[i][1] + nz); if (i) { const k = i * 2; I.push(k - 2, k - 1, k, k, k - 1, k + 1); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(A, 3)); g.setIndex(I); g.computeVertexNormals(); if (g.attributes.normal.getY(0) < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; } g.computeVertexNormals(); } return g; }
const curve = (f, a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => f(a + (b - a) * i / n));
// a solid with bright edges
function solid(geo, c, e, r = .07) { const b = new Bag(); b.add(geo.index ? geo.toNonIndexed() : geo, c, 2); const E = new THREE.EdgesGeometry(geo, 12).attributes.position, a = V(), z = V(), q = new THREE.Quaternion(), Y = V(0, 1, 0); for (let i = 0; i < E.count; i += 2) { a.fromBufferAttribute(E, i); z.fromBufferAttribute(E, i + 1); const L = a.distanceTo(z), m = new THREE.Matrix4().compose(a.clone().add(z).multiplyScalar(.5), q.setFromUnitVectors(Y, z.clone().sub(a).normalize()).clone(), V(1, 1, 1)); b.add(cyl(r, r, L, 0, 0, 0, 6), e, 3, m); } return thing(b.geo(), { own: 1, ow: .09, cast: 0 }); }
const move = []; let sky = null, dust = null;
function build() {
  const g = new THREE.Group(), b = new Bag();
  // ---- the floor: squares, thin lines, thick lines, two axes with numbers, and a few famous curves ----
  for (let i = 0; i < 10; i++) for (let j = 0; j < 10; j++) b.add(box(5.94, .2, 5.94, (i - 4.5) * 6, -.1, (j - 4.5) * 6), (i + j) % 2 ? '#142158' : '#0f1945', 0); b.add(box(61, .3, 61, 0, -.35, 0), '#0a1033');
  for (let i = -20; i <= 20; i++) { const big = i % 2 === 0, c = big ? '#3f6fe8' : '#22409a', w = big ? .1 : .06, L = big ? 150 : 60; if (i === 0) continue; if (Math.abs(i) > 9 && !big) continue; b.add(box(w, .02, L, i * 3, .02, 0), c, 3); b.add(box(L, .02, w, 0, .021, i * 3), c, 3); }
  b.add(box(.24, .03, 64, 0, .045, 0), GOLD, 3); b.add(box(64, .03, .24, 0, .046, 0), GOLD, 3); for (const [x, z, a] of [[0, -32.6, 0], [32.6, 0, -PI / 2]]) b.add(extr([[-.75, -.9], [.75, -.9], [0, .9]], .06), GOLD, 3, M4(x, .06, z).multiply(M4(0, 0, 0, up, 0, a)));
  for (let i = -4; i <= 4; i++) { if (!i) continue; const f = (x, z) => M4(x, .06, z).multiply(M4(0, 0, 0, up, 0, 0, 1.15)); write(b, (i < 0 ? '−' : '') + Math.abs(i), f(i * 6, 1.25), { d: .05 }); write(b, (i < 0 ? '−' : '') + Math.abs(i), f(-1.35, -i * 6), { d: .05 }); b.add(box(.14, .03, 1, i * 6, .05, 0), GOLD, 3); b.add(box(1, .03, .14, 0, .05, i * 6), GOLD, 3); }
  b.add(strip(curve(x => [x, -Math.sin(x * .42) * 6], -29, 29, 90), .34, .075), CY, 3); b.add(strip(curve(x => [x, -x * x * .16 + 4], -14.4, 14.4, 60), .34, .085), PK, 3); b.add(strip(curve(a => [Math.cos(a) * 12, Math.sin(a) * 12], 0, TAU, 80), .22, .065), '#ffffff', 3);
  { const s = curve(a => { const r = .9 * Math.exp(.306 * a); return [Math.cos(a) * r, Math.sin(a) * r]; }, 0, 11, 110); b.add(strip(s, .3, .095), GOLD, 3); }
  for (const [k, x, z, s] of [['y=sin x', 21, 8.2, 1.1], [['y=x', { up: '2' }], -15.5, -21, 1.1]]) write(b, k, M4(x, .07, z).multiply(M4(0, 0, 0, up, 0, 0, s)), { d: .05, look: 'cyan' });
  // ---- the frame: four school rulers ----
  for (let s = 0; s < 4; s++) { const m = M4(0, 0, 0, 0, s * PI / 2).multiply(M4(0, 0, -EDGE - .5)); b.add(box(EDGE * 2 + 2, 1.5, .8, 0, .75, 0), '#ffcf4a', 0, m); b.add(box(EDGE * 2 + 2.1, .14, .9, 0, 1.52, 0), '#fff2b0', 3, m); for (let i = 0; i <= 56; i++) { const q = i % 7 === 0; b.add(box(.12, q ? .8 : .42, .05, -EDGE + i * 1.05, 1.42 - (q ? .4 : .21), .43), '#23306e', 0, m); if (q && i < 56) write(b, String(i / 7 + s * 8), m.clone().multiply(M4(-EDGE + i * 1.05 + .75, .5, .44, 0, 0, 0, .55)), { d: .05, look: 'chalk' }); } }
  // ---- far away: the protractor that rises like a sun, equations all around ----
  protGeo(b, 30, M4(0, -1, -78), 0); b.add(cyl(13.5, 13.5, .4, 0, 0, 0, 48), '#c4762c', 3, M4(0, 7.4, -78.6, PI / 2)); for (let i = 0; i < 13; i++) { const a = i / 12 * PI; b.add(box(.7, 7 + (i % 2) * 4, .3), '#b98a24', 3, M4(Math.cos(a) * (36 + (i % 2) * 2), Math.sin(a) * (36 + (i % 2) * 2) - 1, -78, 0, 0, a - PI / 2)); }
  [['quad', .62, 60, 17, 5.2], ['emc', 1.2, 52, 10, 5], ['pyth', 1.75, 58, 21, 4.8], ['sum', 2.3, 50, 9, 4.6], ['euler', 2.62, 62, 26, 5.2], ['int', 3.74, 56, 13, 4.6], ['sin', 4.2, 60, 24, 4.4], ['bin', 4.62, 58, 11, 4.3], ['cube', 5.05, 56, 20, 4.6], ['area', 5.6, 52, 9, 4.8]].forEach(([k, a, R, y, s], i) => write(b, EQ[k], M4(Math.sin(a) * R, y, Math.cos(a) * R, 0, a + PI, 0, s), { d: .4, look: ['gold', 'dim', 'cyan'][i % 3] }));
  g.add(thing(b.geo(), { own: 1, line: 0, cast: 0 }));
  // ---- things that turn and float ----
  move.length = 0; const put = (o, x, y, z, s, spin) => { o.position.set(x, y, z); o.scale.setScalar(s); g.add(o); move.push({ o, y, spin, p: hsh(x + z) * 9 }); };
  put(solid(new THREE.BoxGeometry(2, 2, 2), '#3f6fe8', CREAM), -40, 15, -34, 3.4, [.3, .42]); put(solid(new THREE.TetrahedronGeometry(1.6), '#ff7ab8', CREAM), 41, 19, -36, 4, [.4, .3]); put(solid(new THREE.DodecahedronGeometry(1.5), '#8f6bff', CREAM), -45, 21, 22, 4.2, [.22, .35]); put(solid(new THREE.OctahedronGeometry(1.6), '#2fc6a8', CREAM), 44, 13, 26, 3.8, [.3, .5]); put(solid(new THREE.IcosahedronGeometry(1.5), '#ff9a3c', CREAM), 8, 26, 50, 4.2, [.35, .25]); { const k = new Bag(); k.add(new THREE.TorusKnotGeometry(1.3, .3, 90, 10), CY, 2); put(thing(k.geo(), { own: 1, ow: .09, cast: 0 }), -10, 30, -52, 3.6, [.2, .5]); }
  for (const s of [-1, 1]) { const c = compass(); c.scale.setScalar(8.5); c.position.set(s * 39, 32, -8 + s * 6); c.rotation.set(0, s * -.9, PI); g.add(c); const r = thing((() => { const q = new Bag(); q.add(torus(9, .16, 0, 0, 0, 60), GOLD, 3); q.add(torus(6, .1, 0, 0, 0, 50), CY, 3); return q.geo(); })(), { own: 1, line: 0, cast: 0 }); r.position.set(s * 39, .1, -8 + s * 6); r.rotation.x = up; g.add(r); }
  // ---- the sky: night blue, graph lines on a ball, stars ----
  const S = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: sky = { t: { value: 0 }, hdr: U.hdr }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `precision highp float;varying vec3 d;uniform float t,hdr;float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);}
float ln(float x,float w){float f=abs(fract(x-.5)-.5)/max(fwidth(x),1e-4);return 1.-smoothstep(w,w+1.,f);}
void main(){vec3 n=normalize(d);float y=n.y;vec3 c=mix(vec3(.16,.13,.42),vec3(.035,.05,.19),smoothstep(-.05,.55,y));c=mix(c,vec3(.02,.03,.12),smoothstep(0.,-.4,y));c+=vec3(.75,.42,.22)*.3*exp(-pow(length(vec2(atan(n.x,-n.z),(y-.02)*1.6)),2.)*2.6);
 float a=atan(n.x,n.z)*3.8197+t*.02,b=asin(clamp(y,-1.,1.))*7.6394;float fade=smoothstep(1.35,.5,abs(asin(clamp(y,-1.,1.))));c+=vec3(.16,.36,.95)*(ln(a,.35)*fade+ln(b,.35))*.34;
 vec2 q=vec2(a,b)*7.;vec2 i=floor(q),f=fract(q)-.5;float r=h(i);vec2 o=vec2(h(i+3.),h(i+7.))-.5;float s=step(.86,r)*smoothstep(.13,.02,length(f-o*.7))*(.55+.45*sin(t*2.+r*60.));c+=mix(vec3(.7,.9,1.),vec3(1.,.9,.6),step(.94,r))*s*(1.+hdr);gl_FragColor=vec4(c,1.);}` });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(230, 40, 24), S); dome.renderOrder = -5; g.add(dome); g.visible = false; G.scene.add(g); return g;
}
// digits that rise slowly all around the floor
const RI = Array.from({ length: 34 }, (_, i) => ({ a: hsh(i) * TAU, r: 31 + hsh(i + 50) * 15, y: hsh(i + 90) * 30, v: 1.2 + hsh(i + 20) * 2, s: .9 + hsh(i + 70) * 1.3, k: i % 3 })), at = V(); let riN = 0;
function tick(dt, t) {
  sky.t.value = t; for (const m of move) { m.o.rotation.x += m.spin[0] * dt; m.o.rotation.y += m.spin[1] * dt; m.o.position.y = m.y + Math.sin(t * .6 + m.p) * 1.6; }
  if (!dust) dust = ['7', 'π', '√'].map((c, i) => { const b = new Bag(); write(b, c === '√' ? [{ root: ['x'] }] : c, M4(), { look: ['gold', 'cyan', 'chalk'][i] }); return flockOf(b.geo(), 12); }); for (const f of dust) f.begin(); for (const o of RI) { o.y += o.v * dt; if (o.y > 32) o.y -= 32; const a = o.a + t * .03; at.set(Math.sin(a) * o.r, o.y, Math.cos(a) * o.r); place(dust[o.k], at, 0, a + PI + Math.sin(t + o.r) * .5, 0, o.s * Math.min(1, o.y / 4, (32 - o.y) / 6)); } for (const f of dust) f.end(); riN = 1;
}
const rest = () => { if (riN && dust) { for (const f of dust) { f.begin(); f.end(); } riN = 0; } };
// ---- a sheet of graph paper closes over the screen square by square. k: 0 clear, 1 covered, 2 clear again ----
const CX = 9, CY_ = 6; let cover = null, dry = 0; const TXT = { 13: '√', 16: 'π', 20: '∑', 24: '∞', 29: '+', 33: '∫', 38: '=', 41: 'x²', 4: '7', 48: '%' };
export function wipe(k) {
  if (!cover) { if (!k) return; cover = document.createElement('div'); cover.id = 'mwipe'; for (let i = 0; i < CX * CY_; i++) { const e = document.createElement('i'); if (TXT[i]) e.textContent = TXT[i]; e.style.left = (i % CX) / CX * 100 + '%'; e.style.top = Math.floor(i / CX) / CY_ * 100 + '%'; cover.append(e); } document.body.append(cover); }
  const on = k > .001 && k < 1.999; cover.hidden = !on; clearTimeout(dry); if (!on) return; dry = setTimeout(() => { cover.hidden = true; }, 900); // it never stays on the screen, whatever happens
  [...cover.children].forEach((e, i) => { const x = i % CX, y = Math.floor(i / CX), d = (Math.hypot(x - (CX - 1) / 2, y - (CY_ - 1) / 2) / 4.9) * .55, q = k <= 1 ? cl((k - (.55 - d)) / .4) : 1 - cl((k - 1 - d) / .4); e.style.transform = `scale(${(q * (2 - q)).toFixed(3)}) rotate(${((1 - q) * 90).toFixed(1)}deg)`; });
}
export const REALM = { id: 'math', build, wipe, label: ['โลกคณิตศาสตร์', 'Math realm'], ground: 'stone', cam: 13, tick, mood() { U.shade.value.set('#5f6cc8'); U.LC.value.set('#e9eeff'); U.rimC.value.set(CY); U.night.value = .6; }, rest };
