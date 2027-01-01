// Krit's mathematics: equations as solid 3D things (fractions, roots and powers included), the compass, the protractor, a chess board and a mushroom cloud
import * as THREE from '../lib/three.module.min.js';
import { Bag, V, M4, box, cyl, sph, extr, loft, torus, tube, blob, recolor } from '../shape.js';
import { thing, flockOf } from '../gfx.js';
import { place } from './kit.js';
import { PI, TAU, hsh, rnd, cl, pick } from '../util.js';
import GL from './glyphs.js';
export const GOLD = '#ffd34d', CY = '#8ff0ff', NAVY = '#0e1a4a', CREAM = '#fff2b0';
const H = 131, SIGN = {};
// one sign: faces and sides apart. A digit is 1 high, stands on y = 0 and is 1 deep
function sign(ch) {
  if (SIGN[ch]) return SIGN[ch]; const [w, S] = GL[ch], P = a => { const o = []; for (let i = 0; i < a.length; i += 2) o.push(new THREE.Vector2(a[i] / H, a[i + 1] / H)); return o; };
  const g = new THREE.ExtrudeGeometry(S.map(c => { const s = new THREE.Shape(P(c[0])); s.holes = c.slice(1).map(a => new THREE.Path(P(a))); return s; }), { depth: 1, bevelEnabled: false, curveSegments: 1 }), part = [[], [], []]; g.translate(0, 0, -.5);
  const q = g.attributes.position; for (const r of g.groups) for (let i = r.start; i < r.start + r.count; i++) part[r.materialIndex ? 1 : q.getZ(i) > 0 ? 0 : 2].push(q.getX(i), q.getY(i), q.getZ(i)); const mk = a => { const x = new THREE.BufferGeometry(); x.setAttribute('position', new THREE.Float32BufferAttribute(a, 3)); x.computeVertexNormals(); return x; };
  return SIGN[ch] = { w: w / H, face: mk(part[0]), side: mk(part[1].concat(part[2])) }; // the back is as dark as the sides, which gives a dark ink line
}
// ---- setting an equation: a list of texts and of { up }, { dn }, { frac: [a, b] }, { root }, { col } ----
const OPS = '+−×÷=±≠≈<>()/', T0 = .13; // T0: how thick the lines of a fraction and a root are
function lay(L, tone = 0) {
  if (typeof L === 'string') L = [L]; let x = 0, hi = 1, lo = 0; const P = [], put = (q, dx, dy, s) => { for (const p of q.P) P.push({ ...p, x: p.x * s + dx, y: p.y * s + dy, s: (p.s ?? 1) * s, w: p.w * s, h: p.h * s, pts: p.pts?.map(([a, b]) => [a * s, b * s]) }); hi = Math.max(hi, dy + q.hi * s); lo = Math.min(lo, dy + q.lo * s); };
  for (const t of L) {
    if (typeof t === 'string') { for (const ch of t) { if (ch === ' ') { x += .28; continue; } const g = sign(ch), op = OPS.includes(ch) && !'()'.includes(ch), gap = op ? .1 : .035; x += gap; P.push({ ch, x, y: 0, s: 1, tone: op ? 2 : tone }); if ('∑∫'.includes(ch)) { hi = Math.max(hi, 1.25); lo = Math.min(lo, -.25); } x += g.w + gap; } continue; }
    if (t.up) { const q = lay(t.up, 1); put(q, x, .62, .56); x += q.w * .56 + .04; } else if (t.dn) { const q = lay(t.dn, 1); put(q, x, -.3, .5); x += q.w * .5 + .04; }
    else if (t.frac) { const a = lay(t.frac[0], tone), b = lay(t.frac[1], tone), s = .9, w = Math.max(a.w, b.w) * s + .3; x += .1; put(a, x + (w - a.w * s) / 2, .5 + T0 + .12 - a.lo * s, s); put(b, x + (w - b.w * s) / 2, .5 - T0 - .12 - b.hi * s, s); P.push({ bar: 1, x: x + w / 2, y: .5, w, h: T0 * 1.2, tone: 2 }); x += w + .1; }
    else if (t.root) { const q = lay(t.root, tone), top = q.hi + .22, bot = Math.min(0, q.lo), w = .62; P.push({ x, y: 0, tone: 2, pts: [[0, bot + .5], [.13, bot + .62], [.29, bot + .3], [w - .1, top + T0], [w + q.w + .18, top + T0], [w + q.w + .18, top], [w + .02, top], [.35, bot - .04], [.24, bot - .04], [.1, bot + .42]] }); hi = Math.max(hi, top + T0); put(q, x + w + .06, 0, 1); x += w + q.w + .24; }
  } return { w: x, hi, lo, P };
}
const TONE = { gold: [[GOLD, '#b9771a'], [CY, '#2f7fb4'], ['#ffffff', '#8b9be0']], cyan: [[CY, '#2a78ac'], [CREAM, '#c48a26'], ['#ffffff', '#8b9be0']], red: [['#ff6a5a', '#8e1f2c'], [CREAM, '#c48a26'], ['#ffffff', '#a36a86']], chalk: [['#fffdf2', '#a9b7e8'], [GOLD, '#b9771a'], [CY, '#2f7fb4']], dim: [['#5f8be0', '#26408a'], [CY, '#2f7fb4'], [GOLD, '#b9771a']] };
// adds an equation to a bag. m: where its middle goes, d: how deep, kind 3 = glowing faces
export function write(b, L, m = M4(), { d = .34, look = 'gold', kind = 3 } = {}) {
  const q = lay(L), C = TONE[look], cx = q.w / 2, cy = (q.hi + q.lo) / 2; for (const p of q.P) {
    const [f, s] = C[p.tone || 0]; if (p.ch) { const g = sign(p.ch), k = m.clone().multiply(M4(p.x - cx, p.y - cy, 0, 0, 0, 0, p.s, p.s, d)); b.add(g.side, s, 0, k); b.add(g.face, f, kind, k); }
    else { const g = p.bar ? (z, o) => box(p.w, p.h, z, p.x - cx, p.y - cy, o) : (z, o) => extr(p.pts, z).translate(p.x - cx, p.y - cy, o); b.add(g(d, 0), s, 0, m); b.add(g(.02, d / 2 + .012), f, kind, m); }
  } return { w: q.w, h: q.hi - q.lo };
}
const two = { up: '2' }; // rel, len, mom: what Einstein throws
export const EQ = {
  rel: ['t=', { frac: ['T', [{ root: ['1−v', two, '/c', two] }]] }], mom: ['E', two, '=p', two, 'c', two, '+m', two, 'c', { up: '4' }], len: ['L=x', { root: ['1−v', two, '/c', two] }],
  emc: ['E=mc', two], pyth: ['a', two, '+b', two, '=c', two], quad: ['x=', { frac: [['−b±', { root: ['b', two, '−4ac'] }], '2a'] }], euler: ['e', { up: 'iπ' }, '+1=0'], area: ['A=πr', two], fma: ['F=ma'], sin: ['sin', two, 'θ+cos', two, 'θ=1'],
  sum: ['∑', { dn: 'n=1' }, { frac: ['1', ['n', two]] }, '=', { frac: [['π', two], '6'] }], int: ['∫x', two, 'dx=', { frac: [['x', { up: '3' }], '3'] }, '+C'], line: ['y=mx+c'], root2: [{ root: ['2'] }, '=1.41'], t78: ['7×8=56'], half: [{ frac: ['1', '2'] }, '+', { frac: ['1', '3'] }, '=', { frac: ['5', '6'] }], one: ['1+1=2'], pi: ['π=3.14'], pct: ['99.9%'], inf: ['∞'], err: ['ERROR'], by0: ['÷0'], zero: ['x=0'], xeq: ['x=?'], x3: ['×3'], x2: ['×2'], ln: ['ln e=1'], tan: ['tan 45°=1'], cube: ['V=', { frac: ['4', '3'] }, 'πr', { up: '3' }], bin: ['(a+b)', two, '=a', two, '+2ab+b', two]
};
const made = {}, size = {};
// the solid equation k, its middle at the origin. Read it from the +z side
export function eqGeo(k, o = {}) { const id = k + (o.look || '') + (o.d || ''); if (!made[id]) { const b = new Bag(), s = write(b, EQ[k] || k, M4(), o); made[id] = b.geo(); size[id] = s; } return made[id]; }
export const eqSize = (k, o = {}) => { eqGeo(k, o); return size[k + (o.look || '') + (o.d || '')]; };
export const eq = (k, o = {}) => thing(eqGeo(k, o), { own: 1, ow: o.ow || .05, cast: o.cast });
// ---- loose numbers that fly off when an equation breaks ----
const BITS = ['0', '1', '7', 'x', 'π', '+', '2', '='];
export function Bits(n = 13) {
  const L = []; let F = null; const E = V(0, 1, 0); return {
    burst(p, m, { speed = 13, up = .5, size: s = .8, life = .8, grav = 34, spread = .6 } = {}) { for (let i = 0; i < m; i++) { const a = rnd(TAU), e = rnd(-.3, 1) * (1 - up) + up, h = Math.sqrt(Math.max(.05, 1 - e * e)), v = speed * rnd(.45, 1); if (L.length > n * BITS.length) L.shift(); L.push({ k: Math.floor(rnd(BITS.length)), p: V(p.x + rnd(-spread, spread), p.y + rnd(-spread, spread), p.z + rnd(-spread, spread)), v: V(Math.cos(a) * h * v, e * v, Math.sin(a) * h * v), t: 0, life: life * rnd(.7, 1.2), s: s * rnd(.7, 1.25), g: grav, a: rnd(TAU), b: rnd(TAU), w: rnd(-9, 9) }); } },
    update(dt) { if (!L.length && !(F && F.some(f => f.n))) return; if (!F) F = BITS.map((ch, i) => { const b = new Bag(); write(b, ch, M4(), { look: ['gold', 'chalk', 'cyan'][i % 3], d: .3 }); return flockOf(b.geo(), n); }); for (const f of F) f.begin(); for (let i = L.length - 1; i >= 0; i--) { const o = L[i]; o.t += dt; if (o.t > o.life) { L.splice(i, 1); continue; } o.v.y -= o.g * dt; o.p.addScaledVector(o.v, dt); o.a += o.w * dt; o.b += o.w * .7 * dt; const k = o.t / o.life; place(F[o.k], o.p, o.a, o.b, 0, o.s * Math.min(1, o.t * 14) * (1 - k * k * k)); } for (const f of F) f.end(); void E; },
    clear() { L.length = 0; if (F) for (const f of F) { f.begin(); f.end(); } } };
}
// ---- the compass and the protractor from the movie. The hand is at the origin, the legs of the compass point up ----
export function compass(old) { // old: brass and dark wood, for Einstein
  const b = new Bag(); b.add(loft([{ y: -.62, rx: .07 }, { y: -.56, rx: .13 }, { y: .22, rx: .12 }, { y: .3, rx: .16 }], 12), '#23306e'); for (let i = 0; i < 4; i++) b.add(torus(.135, .03, 0, 0, 0, 14), GOLD, 2, M4(0, -.42 + i * .19, 0, PI / 2)); b.add(sph(.3, 0, .55, 0, 1, 1, .8, 16, 12), GOLD, 2); b.add(cyl(.13, .13, .56, 0, 0, 0, 14), '#ffffff', 2, M4(0, .55, 0, PI / 2)); b.add(torus(.3, .045, 0, .55, 0, 22), '#ffffff', 2);
  for (const s of [-1, 1]) { b.add(loft([{ y: .6, rx: .14, rz: .1, x: s * .1 }, { y: 2.2, rx: .115, rz: .085, x: s * .44 }, { y: 2.9, rx: .08, rz: .07, x: s * .58 }], 12), '#e8edf8', 2); b.add(loft([{ y: 1.35, rx: .16, rz: .13, x: s * .26 }, { y: 1.7, rx: .155, rz: .13, x: s * .335 }], 12), GOLD, 2); }
  b.add(loft([{ y: 2.82, rx: .075, x: -.565 }, { y: 3.85, rx: .006, x: -.76 }], 10), CY, 3); b.add(loft([{ y: 2.7, rx: .13, x: .54 }, { y: 3.3, rx: .13, x: .665 }, { y: 3.62, rx: .012, x: .73 }], 8), '#ff6a4d'); { const P = []; for (let i = 0; i <= 10; i++) { const a = -.44 + i * .088; P.push([Math.sin(a) * 1.05, .55 + Math.cos(a) * 1.05, 0]); } b.add(tube(P, .045, 14, 6), GOLD, 2); }
  return thing(old ? recolor(b.geo(), { '#23306e': '#5b3820', '#e8edf8': '#e9c98a', [GOLD]: '#d9952e', [CY]: '#fff6d8', '#ff6a4d': '#fffdf2' }) : b.geo(), { own: 1, ow: .024 });
}
export function protGeo(b, R = 1.2, m = M4(), kind = 0) { // the half circle: R across, marks every 10 degrees
  const P = [], q = R / 1.2; for (let i = 0; i <= 28; i++) { const a = i / 28 * PI; P.push([Math.cos(a) * R, Math.sin(a) * R]); } for (let i = 18; i >= 0; i--) { const a = i / 18 * PI; P.push([Math.cos(a) * .62 * q, Math.sin(a) * .62 * q + .16 * q]); } b.add(extr(P, .09 * q), CY, kind, m); for (let i = 1; i < 18; i++) { const a = i / 18 * PI, r = 1.13 - (i % 3 ? 0 : .05); b.add(box((i % 3 ? .1 : .2) * q, .024 * q, .115 * q), kind ? '#ffffff' : '#12405e', kind, m.clone().multiply(M4(Math.cos(a) * r * q, Math.sin(a) * r * q, 0, 0, 0, a))); }
  b.add(torus(R, .035 * q, 0, 0, 0, 30, PI), GOLD, kind || 2, m); b.add(cyl(.035 * q, .035 * q, R * 2.02, 0, 0, 0, 8), GOLD, kind || 2, m.clone().multiply(M4(0, 0, 0, 0, 0, PI / 2)));
}
export function protractor(old) { const b = new Bag(); protGeo(b, 1.35, M4(0, -.45)); b.add(torus(.2, .05, 0, 0, 0, 14), GOLD, 2, M4(0, 0, -.12, 0, PI / 2)); return thing(old ? recolor(b.geo(), { [CY]: '#f3e2b4', [GOLD]: '#b9772a' }) : b.geo(), { own: 1, ow: .024 }); }
// ---- "use the pawns": a piece of chess board, and the pawn that turns into Poont ----
export function chess() { const b = new Bag(), n = 5, s = 1.7; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) b.add(box(s - .05, .12, s - .05, (i - 2) * s, 0, (j - 2) * s), (i + j) % 2 ? '#26408a' : CREAM, 3); for (const k of [-1, 1]) { b.add(box(n * s + .5, .18, .26, 0, 0, k * (n * s / 2 + .1)), GOLD, 3); b.add(box(.26, .18, n * s + .5, k * (n * s / 2 + .1), 0, 0), GOLD, 3); } return thing(b.geo(), { own: 1, line: 0, cast: 0 }); }
export function pawn() { const b = new Bag(); b.add(loft([{ y: 0, rx: 1.5 }, { y: .5, rx: 1.55 }, { y: .75, rx: 1.2 }, { y: 1.1, rx: 1.15 }, { y: 1.4, rx: .8 }, { y: 3.2, rx: .52 }, { y: 3.5, rx: .95 }, { y: 3.72, rx: .95 }, { y: 3.95, rx: .5 }], 22), CREAM, 2); b.add(sph(1.02, 0, 4.75, 0, 1, 1, 1, 20, 14), CREAM, 2); b.add(torus(1.42, .12, 0, 0, 0, 26), GOLD, 2, M4(0, .62, 0, PI / 2)); b.add(torus(.95, .09, 0, 0, 0, 24), GOLD, 2, M4(0, 3.6, 0, PI / 2)); return thing(b.geo(), { own: 1, ow: .035 }); }
// ---- the mushroom cloud: a hot stem, a rolling cap and two rings of smoke. About 20 high ----
export function mushroom() {
  const b = new Bag(), W = ['#fff6e2', '#ffe3b0', '#ffc98a'], S = (r, x, y, z, c, k = 0, sy = .92) => b.add(blob(r, x * 3 + y * 7 + z, .16, 2, sy), c, k, M4(x, y, z)); S(2.2, 0, 1.2, 0, '#ff8a2b', 3, .8);
  for (let i = 0; i < 9; i++) { const y = 1 + i * 1.2, r = 2.3 - 1.05 * Math.sin(i / 8 * PI), a = i * 2.4; S(r, Math.cos(a) * .45, y, Math.sin(a) * .45, i < 3 ? '#ffb04a' : i % 2 ? W[1] : W[2], i < 3 ? 3 : 0); }
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = 5 + hsh(i) * .8; S(2.5 + hsh(i * 3) * .7, Math.cos(a) * r, 12.9 + hsh(i * 5) * .8, Math.sin(a) * r, W[i % 2]); S(1.7, Math.cos(a + .26) * (r - 1.2), 11.5, Math.sin(a + .26) * (r - 1.2), i % 3 ? '#ff9a3c' : '#ffcf5a', 3); } for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; S(3 + hsh(i + 20) * .7, Math.cos(a) * 2.7, 15.2 + hsh(i) * .8, Math.sin(a) * 2.7, W[i % 2 ? 0 : 1]); } S(3.4, 0, 16.7, 0, W[0]);
  for (const [R, y, r, n] of [[4, 7.6, .8, 14], [6.4, .9, 1.7, 14]]) for (let i = 0; i < n; i++) { const a = i / n * TAU; S(r * (1 + hsh(i * 7) * .4), Math.cos(a) * R, y + hsh(i) * .3, Math.sin(a) * R, W[i % 3]); } return thing(b.geo(), { own: 1, ow: .09 });
}
// the same signs as a flat picture, for the ability buttons: text from x, standing on y, digits h high
export function sv(t, x, y, h, c, ink = 2) { let o = '', k = h / H; for (const ch of t) { if (ch === '√') { o += `<path transform="translate(${x.toFixed(1)} ${y}) scale(${k.toFixed(4)})" d="M4-60l22-10 26 62L82-140h70" fill="none" stroke="${c}" stroke-width="22"/>`; x += 100 * k; continue; } const [w, S] = GL[ch]; o += `<path transform="translate(${x.toFixed(1)} ${y}) scale(${k.toFixed(4)} ${(-k).toFixed(4)})" d="${S.flat().map(a => { let q = 'M'; for (let i = 0; i < a.length; i += 2) q += (i ? 'L' : '') + a[i] + ' ' + a[i + 1]; return q + 'z'; }).join('')}" fill="${c}" fill-rule="evenodd" stroke="#1a1226" stroke-width="${(ink / k).toFixed(0)}" paint-order="stroke" stroke-linejoin="round"/>`; x += (w + 4) * k; } return o; }
void pick; void cl;
