// Gear drawn for this game: blocky swords, the mace, the elytra wings, the broom blade and the grappling line
import * as THREE from '../lib/three.module.min.js';
import { Bag, box, cyl, cone, sph, extr, loft, torus, M4 } from '../shape.js';
import { thing } from '../gfx.js';
import { PI } from '../util.js';
const PAL = { // edge, dark, mid, light, shine
  netherite: ['#1d1a20', '#352f37', '#4b434d', '#6a5f6b', '#8d8190'], diamond: ['#0e4a47', '#1f9c93', '#35d6c6', '#7df3e4', '#d8fffa'],
  wem_n: ['#150a26', '#33195c', '#5a2fa0', '#8f5cf0', '#d3b4ff'], wem_d: ['#4a0f52', '#a02ab0', '#e45cf0', '#ff9dfa', '#ffe3ff'] // the violet look
};
const G = {};
// a sword drawn on a diagonal 16 x 16 pixel grid, one little cube per pixel, then turned upright
function swordGeo(kind) {
  if (G[kind]) return G[kind]; const p = PAL[kind], b = new Bag(), px = {}, set = (x, y, c, d = 1) => { px[x + ',' + y] = [x, y, c, d]; };
  for (let s = 9; s <= 29; s++) for (let x = 0; x < 16; x++) { const y = s - x, d = x - y; if (y < 0 || y > 15) continue; if (Math.abs(d) <= 1) set(x, y, d < 0 ? p[3] : d > 0 ? p[1] : s % 5 === 0 ? p[4] : p[2]); else if (Math.abs(d) === 2 && s < 28) set(x, y, p[0]); } // blade
  set(15, 15, p[4]); set(14, 15, p[3]); set(15, 14, p[2]);
  for (let k = -4; k <= 4; k++) { set(4 + Math.ceil(k / 2) + 1, 4 - Math.floor(k / 2) + 0, Math.abs(k) > 3 ? p[0] : p[2], 1.7); set(4 + Math.ceil(k / 2), 4 - Math.floor(k / 2), Math.abs(k) > 3 ? p[0] : p[1], 1.7); } // guard
  for (let i = 0; i < 4; i++) { set(i + 1, i + 1, i % 2 ? '#8a5a34' : '#6b4226', 1.1); set(i + 1, i, '#4a2c18', 1.1); } set(0, 0, p[2], 1.6); set(1, 0, p[1], 1.6); set(0, 1, p[3], 1.6);
  const u = .2, m = new THREE.Matrix4().makeRotationZ(PI / 4).multiply(new THREE.Matrix4().makeTranslation(-2.4 * u, -2.4 * u, 0));
  for (const k in px) { const [x, y, c, d] = px[k]; b.add(box(u, u, u * 1.1 * d, x * u, y * u, 0), c, 2, m); } return G[kind] = b.geo();
}
const MACE = { base: { rod: ['#6f7fc4', '#9fb0ee', '#d7e0ff'], end: '#4c4a5e', neck: '#5c596e', head: '#77738a', band: '#4c4a5e', glow: '#a9b9ff' }, wem: { rod: ['#e8b53a', '#ffd76a', '#fff0b8'], end: '#8f5cf0', neck: '#e8b53a', head: '#4a2391', band: '#26123f', glow: '#e79bff' } };
function maceGeo(k = 'base') { // heavy cube head on a wind-rod handle
  const id = 'mace' + k, C = MACE[k]; if (G[id]) return G[id]; const b = new Bag(); for (let i = 0; i < 9; i++) b.add(box(.2, .24, .2, 0, -.55 + i * .24, 0), C.rod[i % 3], 2); b.add(box(.32, .22, .32, 0, -.75, 0), C.end, 2); b.add(box(.5, .22, .5, 0, 1.62, 0), C.neck, 2);
  b.add(box(1.24, 1.24, 1.24, 0, 2.3, 0), C.head, 2); for (const s of [-1, 1]) { b.add(box(1.38, .24, 1.38, 0, 2.3 + s * .54, 0), C.band, 2); for (const q of [-1, 1]) b.add(box(.26, 1.3, .26, s * .58, 2.3, q * .58), C.band, 2); }
  for (const [x, z] of [[.66, 0], [-.66, 0], [0, .66], [0, -.66]]) b.add(box(x ? .1 : .46, .46, z ? .1 : .46, x, 2.3, z), C.glow, 3); b.add(box(.5, .16, .5, 0, 2.98, 0), C.glow, 3);
  if (k === 'wem') { for (const s of [-1, 1]) for (const q of [-1, 1]) b.add(cone(.17, .62, s * .5, 3.22, q * .5, 4), '#ffd23f', 2); for (const s of [-1, 1]) b.add(loft([{ y: 0, rx: .24 }, { y: .4, rx: .17, x: s * .16 }, { y: .85, rx: .03, x: s * .12 }], 8), '#26123f', 2, M4(s * .66, 2.35, 0, 0, 0, -s * .95)); } // a crown and two horns
  return G[id] = b.geo();
}
const WING = { base: ['#9a93b8', '#b9b3d6', '#6d668f'], wem: ['#5b32a8', '#9464ea', '#ffd23f'] };
function wingGeo(k = 'base') { // one wing; the hinge is at the origin and it spreads to +x
  const id = 'wing' + k, C = WING[k]; if (G[id]) return G[id]; const b = new Bag(), P = [[0, .25], [.9, .55], [1.9, .3], [2.7, -.5], [3.0, -1.6], [2.75, -2.9], [2.2, -3.7], [1.9, -3.1], [1.5, -3.9], [1.15, -3.1], [.75, -3.3], [.35, -2.2], [0, -1.0]]; b.add(extr(P, .1), C[0]); b.add(extr(P.map(([x, y]) => [x * .8 + .12, y * .8 - .16]), .14), C[1]);
  for (const [x, y] of [[2.62, -.6], [2.8, -2.4], [1.95, -3.0], [1.15, -2.9]]) { const l = Math.hypot(x, y), a = Math.atan2(y, x); b.add(box(l, .11, .2, l / 2, 0, 0), C[2], 0, M4(0, 0, 0, 0, 0, a)); } b.add(box(.34, .7, .3, 0, -.15, 0), C[2]); return G[id] = b.geo();
}
export const sword = kind => { const g = thing(swordGeo(kind), { own: 1, ow: .022 }); return g; };
export const mace = k => thing(maceGeo(k), { own: 1, ow: .024 });
export function elytra(k) { // both wings, folded (0) to spread (1)
  const g = new THREE.Group(), W = [-1, 1].map(s => { const h = new THREE.Group(), w = thing(wingGeo(k), { own: 1, dbl: 1, ow: .024 }); h.add(w); if (s < 0) h.scale.x = -1; g.add(h); return h; });
  g.open = 0; g.set = (k, flap = 0, back = 0) => { g.open = k; W.forEach(h => { const s = h.scale.x; h.position.set(s * .16, 0, 0); h.rotation.set(.12 + .25 * back, s * (1.15 - .95 * k + flap * .25), s * (-.55 + .75 * k + flap * .12), 'YXZ'); }); g.visible = k > .02; const z = .55 + .55 * k; W.forEach(h => { h.scale.set(Math.sign(h.scale.x) * z, z, z); }); }; g.set(0); return g;
}
// แปน's giant broom blade: a wide steel cleaver with a bundle of straw on it. The hand is at the origin, the blade points up
const BROOM = { base: { steel: '#e9eef8', edge: '#ffffff', straw: ['#dba53a', '#f6cf6a'], band: '#e8505b', gem: '#ffd76a', wood: '#b97a3d', wrap: ['#3f9a68', '#58c07f'] }, cat: { steel: '#ffd3e2', edge: '#ffffff', straw: ['#f0c48c', '#ffe6bd'], band: '#ff7fae', gem: '#fffaf2', wood: '#fffaf2', wrap: ['#ff7fae', '#ffc4d8'] } };
function broomGeo(k = 'base') {
  const id = 'broom' + k, C = BROOM[k]; if (G[id]) return G[id]; const b = new Bag(), P = [[-.42, 1.5], [.42, 1.5], [1.12, 4.0], [1.0, 5.2], [-1.12, 4.25]]; b.add(extr(P, .13, .03), C.steel, 2); b.add(extr([[1.12, 4.0], [1.0, 5.2], [-1.12, 4.25], [-1.0, 3.86], [.86, 4.72], [.92, 3.96]], .15, .02), C.edge, 2);
  for (let i = 0; i < 9; i++) { const u = (i - 4) / 4, x0 = u * .3, x1 = u * .74, y1 = 3.72 + .42 * u - .16 * (i % 2); b.add(extr([[x0 - .05, 1.55], [x0 + .05, 1.55], [x1 + .11, y1 - .3], [x1, y1], [x1 - .11, y1 - .3]], .36 + .1 * (i % 2)), C.straw[i % 2]); } // straw
  for (const [y, w] of [[1.62, .96], [2.3, 1.18]]) { b.add(box(w, .26, .62, 0, y, 0), C.band); b.add(box(.24, .24, .7, 0, y, 0), C.gem, 2); }
  b.add(loft([{ y: -1.35, rx: .1 }, { y: -1.28, rx: .14 }, { y: 1.5, rx: .14 }], 9), C.wood); for (let i = 0; i < 4; i++) b.add(box(.31, .1, .31, 0, -.75 + i * .24, 0), C.wrap[(i + 1) % 2]); b.add(torus(.2, .06, 0, -1.55, 0, 14), '#ffd76a', 2);
  if (k === 'cat') for (const s of [-1, 1]) { b.add(sph(.3, 0, 0, 0, 1.15, .95, .3), '#ff7fae', 0, M4(0, 3.0, s * .3)); for (const [x, y] of [[-.4, .24], [-.15, .46], [.15, .46], [.4, .24]]) b.add(sph(.13, 0, 0, 0, 1, 1.15, .5), '#ff7fae', 0, M4(x, 3.0 + y, s * .3)); } // a paw print on both sides
  return G[id] = b.geo();
}
export const broom = k => thing(broomGeo(k), { own: 1, ow: .026 });
// the grappling line: a rope with a three-pronged hook at the end
function hookGeo() { if (G.hook) return G.hook; const b = new Bag(); b.add(loft([{ y: -.35, rx: .1 }, { y: .2, rx: .13 }], 7), '#ffd76a', 2); for (let i = 0; i < 3; i++) { const m = new THREE.Matrix4().makeRotationY(i / 3 * PI * 2); b.add(extr([[.06, .1], [.42, -.1], [.6, -.52], [.5, -.12], [.4, .16], [.08, .34]], .13), '#58c07f', 2, m); } return G.hook = b.geo(); }
export function rope() {
  const g = new THREE.Group(), l = thing(G.rope = G.rope || (() => { const b = new Bag(); b.add(loft([{ y: 0, rx: .075 }, { y: 1, rx: .075 }], 6), '#8df0b4', 3); return b.geo(); })(), { own: 1, cast: 0, ow: .03 }), h = thing(hookGeo(), { own: 1, ow: .03 }), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); g.add(l, h); h.scale.setScalar(1.35);
  g.set = (a, b) => { d.copy(b).sub(a); const L = d.length() || .01; l.position.copy(a); l.scale.set(1, L, 1); l.quaternion.setFromUnitVectors(up, d.divideScalar(L)); h.position.copy(b); h.quaternion.copy(l.quaternion); }; return g;
}
// ใจใจ's katana and its scabbard: a slim curved blade with a bright edge. The hand is at the origin, the blade points up
const CURVE = y => -.02 * y * y * .55; // how far the blade leans back at height y
const BLADE = { base: { tape: '#ff6f61', gem: '#fff3e6', saya: '#5a2333' }, sport: { tape: '#ffffff', gem: '#ff4b3e', saya: '#262c5c' } }; // sport: ใจใจ's sports day look
function katanaGeo(k = 'base') {
  if (G['kat' + k]) return G['kat' + k]; const q = BLADE[k], b = new Bag(), Y = [.62, 1.4, 2.2, 3.0, 3.8, 4.5], back = Y.map(y => [CURVE(y) - .13, y]), edge = Y.map(y => [CURVE(y) + .15, y]), tip = [CURVE(5.1) - .06, 5.1];
  b.add(extr([...edge, tip, ...back.slice().reverse()], .09, .012), '#c9d3e6', 2); b.add(extr([...edge.map(([x, y]) => [x + .012, y]), [tip[0] + .02, tip[1]], ...edge.slice().reverse().map(([x, y]) => [x - .1 + .02 * Math.sin(y * 9), y])], .1), '#ffffff', 2);
  b.add(cyl(.42, .42, .09, 0, .56, 0, 14), '#2a2230', 2); b.add(torus(.42, .05, 0, 0, 0, 18), '#ffd76a', 2, M4(0, .56, 0, PI / 2)); b.add(box(.3, .16, .2, 0, .68, 0), '#ffd76a', 2);
  b.add(loft([{ y: -1.15, rx: .15, rz: .12 }, { y: .5, rx: .15, rz: .12 }], 10), q.tape); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.add(extr([[-.1, 0], [0, -.13], [.1, 0], [0, .13]], .03), q.gem, 0, M4(0, -.95 + i * .32, s * .125)); b.add(cyl(.17, .17, .14, 0, -1.2, 0, 10), '#ffd76a', 2); return G['kat' + k] = b.geo();
}
export const katana = k => thing(katanaGeo(k), { own: 1, ow: .022 });
function sayaGeo(k = 'base') { // the scabbard: opening at the origin, hanging down behind her
  if (G['saya' + k]) return G['saya' + k]; const q = BLADE[k], b = new Bag(), R = [0, .8, 1.6, 2.4, 3.2, 3.9]; b.add(loft(R.map(y => ({ y: -y, rx: .2, rz: .14, x: CURVE(y) * 1.1 })), 10), q.saya); b.add(loft([{ y: .06, rx: .23, rz: .17 }, { y: -.16, rx: .23, rz: .17 }], 10), '#ffd76a', 2); b.add(loft([{ y: -3.75, rx: .22, rz: .16, x: CURVE(3.8) * 1.1 }, { y: -4.0, rx: .2, rz: .14, x: CURVE(3.9) * 1.1 }], 10), '#ffd76a', 2);
  b.add(torus(.24, .07, 0, 0, 0, 14), q.tape, 0, M4(-.01, -.62, 0, PI / 2)); for (const s of [-1, 1]) b.add(loft([{ y: 0, rx: .06 }, { y: -.75, rx: .09, x: s * .08 }], 6), q.tape, 0, M4(.2, -.66, s * .08)); return G['saya' + k] = b.geo();
}
export const saya = k => thing(sayaGeo(k), { own: 1, ow: .022 });
// ---- bats. kind: 0 fights, 1 protects, 2 makes stronger, 3 the small ones of the flurry. The wings (flag 6) flap in the shader ----
export const BAT = [{ fur: '#7a2f45', wing: '#b8455c', in_: '#ffb3a6', c: '#ff6f61' }, { fur: '#2f4f8f', wing: '#4f86d8', in_: '#cfe6ff', c: '#5fb8ff' }, { fur: '#9a6a1e', wing: '#e0a32e', in_: '#fff0b8', c: '#ffd23f' }, { fur: '#3d2d63', wing: '#7355b8', in_: '#e3d2ff', c: '#b18cff' }];
export function batGeo(k) {
  const id = 'bat' + k; if (G[id]) return G[id]; const c = BAT[k], b = new Bag(), INK = '#1d1526';
  b.add(sph(.62, 0, 0, 0, 1, .98, .9, 14, 10), c.fur); b.add(sph(.36, 0, -.18, .4, 1.05, .9, .5, 10, 8), c.in_); for (const s of [-1, 1]) { b.add(extr([[-.2, 0], [.2, 0], [.05, .62], [-.05, .62]], .16, .02), c.fur, 0, M4(s * .33, .42, 0, 0, 0, -s * .28)); b.add(extr([[-.11, .06], [.11, .06], [0, .46]], .05), c.in_, 0, M4(s * .34, .42, .1, 0, 0, -s * .28)); b.add(sph(.17, s * .23, .12, .5, 1, 1.15, .5, 10, 8), '#ffffff', 3); b.add(sph(.09, s * .21, .1, .575, 1, 1.2, .5, 8, 6), INK); b.add(cone(.045, .14, 0, 0, 0, 5), '#ffffff', 0, M4(s * .1, -.2, .57, PI)); b.add(sph(.09, s * .16, -.6, .08, .8, 1.1, 1.1, 7, 6), INK); }
  b.add(box(.3, .05, .05, 0, -.12, .57), INK);
  if (k === 0) { b.add(torus(.6, .1, 0, 0, 0, 18), '#ff4f4f', 0, M4(0, .34, 0, PI / 2 - .1)); for (const s of [-1, 1]) b.add(extr([[0, 0], [.45, -.12], [.4, .1]], .05), '#ff4f4f', 0, M4(0, .36, -.55, 0, PI / 2 + s * .35, 0)); for (const s of [-1, 1]) b.add(box(.26, .07, .07, 0, 0, 0), INK, 0, M4(s * .23, .3, .56, 0, 0, s * .4)); }
  if (k === 1) { b.add(extr([[-.34, .3], [.34, .3], [.34, -.06], [0, -.42], [-.34, -.06]], .1, .03), '#e9f3ff', 2, M4(0, -.42, .66)); b.add(extr([[-.22, .2], [.22, .2], [.22, -.03], [0, -.27], [-.22, -.03]], .12, .02), '#5fb8ff', 3, M4(0, -.42, .7)); b.add(loft([{ y: .3, rx: .66, rz: .6 }, { y: .56, rx: .5, rz: .46 }, { y: .68, rx: .2, rz: .18 }], 12), '#c9d6ea', 2); }
  if (k === 2) { b.add(torus(.66, .07, 0, 0, 0, 18, PI), '#3a2a18', 0, M4(0, .06, 0)); for (const s of [-1, 1]) b.add(cyl(.2, .2, .16, 0, 0, 0, 12), '#fff3c4', 3, M4(s * .66, .02, 0, 0, 0, PI / 2)); const st = []; for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2, r = i % 2 ? .1 : .23; st.push([Math.sin(a) * r, Math.cos(a) * r]); } b.add(extr(st, .08), '#fff6b0', 3, M4(0, -.3, .6)); }
  b.flag = 6; for (const s of [-1, 1]) { const W = [[.3, .16], [.8, .62], [1.55, .66], [2.0, .2], [1.72, .02], [1.55, -.34], [1.24, -.06], [.98, -.44], [.72, -.1], [.3, -.3]].map(([x, y]) => [s * x, y * .9]); if (s < 0) W.reverse(); b.add(extr(W, .05), c.wing); for (const [x, y] of [[1.55, .62], [1.98, .2], [1.54, -.3], [.98, -.38]]) { const l = Math.hypot(x - .5, y - .3), a = Math.atan2(y * .9 - .3, x - .5); b.add(box(l, .05, .09, l / 2, 0, 0), c.fur, 0, s > 0 ? M4(.5, .28, 0, 0, 0, a) : M4(-.5, .28, 0, 0, PI, a)); } }
  return G[id] = b.geo();
}
// ---- a tail that swings behind whoever wears it (the cat café look) ----
export function tail(c = '#2a2433', tip = '#fff3df') {
  const g = new THREE.Group(), N = 7, L = .34, J = []; let o = g; for (let i = 0; i < N; i++) { const k = 'tail' + c + (i === N - 1 ? 1 : 0); if (!G[k]) { const b = new Bag(); b.add(loft([{ y: -.06, rx: .1 }, { y: 0, rx: .15 }, { y: L, rx: .15 }, { y: L + .08, rx: .1 }], 9), i === N - 1 ? tip : c, 1); G[k] = b.geo(); } const j = new THREE.Group(); j.position.y = i ? L : 0; o.add(j); const m = thing(G[k], { own: 1, ow: .02 }); j.add(m); J.push(j); o = j; }
  g.rotation.x = -2.0; g.sway = (t, v = 0) => J.forEach((j, i) => { j.rotation.set(i ? .34 - i * .015 + Math.sin(t * 2.1 - i * .5) * .05 - v * .06 : 0, 0, Math.sin(t * 2.6 - i * .55) * .16); }); g.sway(0); g.cut = v => { for (const q of J) for (const m of q.children) if (m.u) m.u.cut.value = v; }; return g;
}
// ---- the cat café outfit for the friends แปน calls: ears on the head; bow, long apron, big bow at the back and a tail on the body ----
export function catEars() { if (!G.ears) { const b = new Bag(); for (const s of [-1, 1]) { const m = M4(s * .62, 1.1, .04, -.08, s * .22, -s * .3, 1.35); b.add(extr([[-.34, -.12], [.34, -.12], [.2, .3], [.03, .66], [-.03, .66], [-.24, .3]], .16, .04), '#fff6ea', 1, m); b.add(extr([[-.2, -.02], [.2, -.02], [.11, .24], [0, .46], [-.13, .24]], .05, .012), '#ff9dbb', 0, m.clone().multiply(M4(0, .02, .12))); } for (let i = 0; i <= 14; i++) { const a = (i / 14 - .5) * 2.7; b.add(sph(.085, Math.sin(a) * 1.2, Math.cos(a) * 1.2 - .02, .3, 1, 1, 1, 8, 6), '#ffffff'); } G.ears = b.geo(); } return thing(G.ears, { own: 1, ow: .022 }); }
export function cafeApron() {
  if (!G.apron) {
    const b = new Bag(), W = '#fffaf2', P = '#ff8fb3'; b.add(extr([[-.24, 1.24], [.24, 1.24], [.33, .62], [-.33, .62]], .05, .012), W, 0, M4(0, 0, .41)); b.add(extr([[-.36, .5], [.36, .5], [.52, -.52], [-.52, -.52]], .05, .012), W, 0, M4(0, 0, .43, -.12)); b.add(loft([{ y: .66, rx: .52, rz: .43 }, { y: .48, rx: .53, rz: .44 }], 20), P);
    for (let i = 0; i < 9; i++) b.add(sph(.085, 0, 0, 0, 1, 1, .5, 8, 6), P, 0, M4(-.5 + i * .125, -.55, .56)); for (let i = 0; i < 5; i++) b.add(sph(.065, 0, 0, 0, 1, 1, .5, 8, 6), P, 0, M4(-.22 + i * .11, 1.26, .43)); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) b.add(sph(.075, 0, 0, 0, .6, 1, 1, 8, 6), W, 0, M4(s * (.36 + i * .03), 1.3 + i * .09, .34 - i * .12));
    b.add(sph(.12, 0, 0, 0, 1.15, .95, .3), P, 0, M4(0, .02, .53, -.12)); for (const [x, y] of [[-.16, .1], [-.055, .18], [.055, .18], [.16, .1]]) b.add(sph(.048, 0, 0, 0, 1, 1.15, .4, 8, 6), P, 0, M4(x, .02 + y, .53, -.12));
    for (const s of [-1, 1]) { b.add(extr([[0, .035], [s * .23, .14], [s * .25, -.13], [0, -.035]], .08, .014), P, 0, M4(0, 1.46, .4, -.12)); b.add(extr([[0, .05], [s * .42, .24], [s * .46, -.2], [0, -.05]], .1, .02), P, 0, M4(0, .6, -.5)); b.add(extr([[0, 0], [s * .1, 0], [s * .3, -.72], [s * .12, -.72]], .06), P, 0, M4(0, .58, -.48, .1)); } b.add(sph(.075, 0, 1.46, .47), '#ffd23f', 2); b.add(sph(.1, 0, .6, -.52), '#ffd6e2'); G.apron = b.geo();
  } return thing(G.apron, { own: 1, ow: .02 });
}
// violet crystals that shoot out of the ground (Poont wemmbu)
export function crystal() { if (!G.cry) { const b = new Bag(); for (const [x, z, h, r, a] of [[0, 0, 3.2, .52, 0], [.55, .1, 2.1, .36, -.32], [-.5, .15, 1.8, .34, .36], [.1, -.5, 1.5, .3, .1]]) b.add(loft([{ y: -.6, rx: r }, { y: h * .72, rx: r * .92 }, { y: h, rx: .02 }], 6), h > 3 ? '#b98cff' : h > 2 ? '#8f5cf0' : '#e08bff', h > 3 ? 3 : 2, M4(x, 0, z, z * .5, 0, a)); G.cry = b.geo(); } return thing(G.cry, { own: 1, ow: .03 }); }
