// Loose things lying around the island and the arena: chairs, crates, rocks... ใจใจ picks up the nearest one with her mind and smashes it on an enemy
import * as THREE from './lib/three.module.min.js';
import { G, Q, thing } from './gfx.js';
import { V, Bag, box, cyl, sph, loft, torus, blob, M4 } from './shape.js';
import { W, solid, floor, hAt, areaAt, clearSpot } from './world.js';
import { CAMPS, BOSSES } from './enemies.js';
import { S } from './state.js';
import { burst, dust, wave, spark } from './fx.js';
import { sfx } from './audio.js';
import { cl, hsh, PI, TAU, back } from './util.js';
export const RESPAWN = 10; // seconds until a used item is back
const WOOD = '#c98a4b', WD = '#9a6234', MT = '#9aa6bd', INK = '#231a2c';
// r: width for bumping into it · h: height · w: weight 0..1 (heavier = more damage and a longer stun) · c: colours of the broken pieces · s: sound when it breaks
export const KIND = {
  chair: { r: .9, h: 2.9, w: .1, c: [WOOD, MT, '#e0b27a'], s: 'clang', f: b => { b.add(box(1.7, .18, 1.6, 0, 1.5, 0), WOOD); b.add(box(1.7, .85, .16, 0, 2.6, -.78), WOOD); for (const x of [-.7, .7]) { b.add(cyl(.08, .08, 1.5, x, .75, .65, 7), MT, 2); b.add(cyl(.08, .08, 3.0, x, 1.5, -.72, 7), MT, 2); b.add(box(.1, .1, 1.3, x, .4, 0), MT, 2); } } },
  desk: { r: 1.5, h: 2.5, w: .35, c: [WOOD, '#e0b27a', MT], s: 'kick', f: b => { b.add(box(3.2, .24, 2.0, 0, 2.4, 0), '#e0b27a'); b.add(box(2.9, .6, 1.6, 0, 1.95, 0), WOOD); b.add(box(2.2, .3, .1, 0, 1.95, .8), INK); for (const x of [-1.3, 1.3]) for (const z of [-.75, .75]) b.add(cyl(.09, .09, 2.2, x, 1.1, z, 7), MT, 2); b.add(box(.9, .1, .7, .5, 2.57, .1), '#fbfaf2'); b.add(box(.9, .12, .7, -.6, 2.58, -.2), '#d9455f'); } },
  crate: { r: 1.2, h: 2.2, w: .5, c: [WOOD, WD, '#e0b27a'], s: 'kick', f: b => { b.add(box(2.1, 2.1, 2.1, 0, 1.06, 0), '#c98a4b'); for (const s of [-1, 1]) { b.add(box(2.26, .32, 2.26, 0, 1.06 + s * .92, 0), WD); for (const q of [-1, 1]) b.add(box(.32, 2.2, .32, s * .98, 1.06, q * .98), WD); } b.add(box(.3, 2.3, .1, 0, 0, 0), WD, 0, M4(0, 1.06, 1.07, 0, 0, .78)); b.add(box(.3, 2.3, .1, 0, 0, 0), WD, 0, M4(0, 1.06, -1.07, 0, 0, .78)); } },
  bin: { r: .9, h: 2.5, w: .2, c: ['#4fae62', '#2f7a45', '#fbfaf2'], s: 'clang', f: b => { b.add(loft([{ y: 0, rx: .78 }, { y: 2.0, rx: 1.0 }, { y: 2.02, rx: 1.06 }, { y: 2.2, rx: 1.06 }], 12), '#4fae62', 2); b.add(loft([{ y: 2.2, rx: 1.1 }, { y: 2.42, rx: .9 }, { y: 2.55, rx: .25 }], 12), '#2f7a45', 2); for (const y of [.5, 1.2]) b.add(torus(.84 + y * .1, .05, 0, 0, 0, 18), '#2f7a45', 2, M4(0, y, 0, PI / 2)); b.add(box(.9, .6, .06, 0, 1.25, .92), '#fbfaf2'); } },
  globe: { r: 1.0, h: 3.0, w: .3, c: ['#3f8fe0', '#58c07f', '#ffd76a'], s: 'glass', f: b => { b.add(loft([{ y: 0, rx: .9 }, { y: .22, rx: .85 }, { y: .4, rx: .2 }], 14), WD); b.add(cyl(.1, .1, .5, 0, .55, 0, 8), '#ffd76a', 2); b.add(torus(1.26, .08, 0, 0, 0, 22, PI * 1.1), '#ffd76a', 2, M4(0, 1.9, 0, 0, 0, -PI * .55)); b.add(sph(1.1, 0, 0, 0, 1, 1, 1, 18, 12), '#3f8fe0', 0, M4(0, 1.9, 0)); for (let i = 0; i < 7; i++) { const a = i * 1.9, y = Math.sin(i * 2.3) * .7, r = Math.sqrt(1 - y * y * .8); b.add(sph(.42 + .16 * hsh(i), 0, 0, 0, 1.25, .8, .28, 9, 6), '#58c07f', 0, new THREE.Matrix4().compose(V(Math.sin(a) * r, 1.9 + y, Math.cos(a) * r), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(Math.sin(a) * r, y, Math.cos(a) * r).normalize()), V(1, 1, 1))); } } },
  books: { r: 1.0, h: 2.4, w: .3, c: ['#d9455f', '#4169c8', '#ffc531', '#fff8e6'], s: 'papers', f: b => { let y = 0; ['#d9455f', '#4169c8', '#ffc531', '#58c07f', '#8f6bff'].forEach((c, i) => { const m = M4(.08 * Math.sin(i * 2), y + .23, .06 * Math.cos(i * 3), 0, .25 * Math.sin(i * 2.4), 0); b.add(box(1.9, .44, 1.4, 0, 0, 0), c, 0, m); b.add(box(1.86, .3, 1.3, .06, 0, .06), '#fff8e6', 0, m); y += .46; }); } },
  rock: { r: 1.4, h: 2.2, w: .8, c: ['#8f97a8', '#6d7486', '#b3bac8'], s: 'boom', f: b => { b.add(blob(1.5, 3, .22, 1, .86), '#8f97a8', 0, M4(0, 1.0, 0)); b.add(blob(.62, 9, .22, 0, .8), '#a7aebd', 0, M4(1.0, .4, .8)); } },
  log: { r: 1.2, h: 1.6, w: .55, c: ['#8a5a34', '#c98a4b', '#e0b27a'], s: 'kick', f: b => { const m = M4(0, .82, 0, 0, 0, PI / 2); b.add(cyl(.8, .86, 3.6, 0, 0, 0, 12), '#8a5a34', 0, m); for (const s of [-1, 1]) { b.add(cyl(.7, .7, .08, 0, s * 1.82, 0, 12), '#e0b27a', 0, m); b.add(torus(.4, .05, 0, 0, 0, 14), '#c98a4b', 0, M4(s * 1.87, .82, 0, 0, PI / 2, 0)); } b.add(cyl(.2, .26, .8, .5, 1.75, .2, 7), '#8a5a34'); b.add(sph(.34, .5, 2.2, .2, 1.2, .8, 1, 8, 6), '#58a84a'); } },
  tire: { r: 1.2, h: 1.1, w: .4, c: ['#2b2733', '#4a4557', '#ffffff'], s: 'pop', f: b => { for (const y of [.5, 1.35]) { b.add(torus(.95, .46, 0, 0, 0, 22), '#2b2733', 0, M4(y > 1 ? .12 : 0, y, 0, PI / 2)); b.add(torus(.95, .1, 0, 0, 0, 22), '#ffffff', 0, M4(y > 1 ? .12 : 0, y + .43, 0, PI / 2)); } } },
  gas: { r: .85, h: 3.4, w: .7, c: ['#ff6f61', '#c23a3a', '#dfe5f2'], s: 'boom', f: b => { b.add(loft([{ y: 0, rx: .8 }, { y: .14, rx: .88 }, { y: 2.3, rx: .88 }, { y: 2.75, rx: .55 }, { y: 2.9, rx: .3 }], 14), '#ff6f61', 2); b.add(cyl(.2, .2, .5, 0, 3.05, 0, 9), '#dfe5f2', 2); b.add(torus(.3, .07, 0, 0, 0, 12), '#ffd76a', 2, M4(0, 3.3, 0, PI / 2)); b.add(box(.9, .7, .1, 0, 1.4, .84), '#ffffff'); b.add(box(.18, .4, .12, 0, 1.48, .86), INK); b.add(box(.18, .12, .12, 0, 1.18, .86), INK); } },
  coconut: { r: 1.1, h: 1.6, w: .45, c: ['#7a4f2c', '#fff8e6', '#5b3a20'], s: 'kick', f: b => { for (const [x, z, y, r] of [[-.6, 0, .7, .72], [.62, .12, .66, .68], [0, .75, .6, .62], [.05, .2, 1.6, .7]]) { b.add(blob(r, x * 7 + 3, .06, 2), '#7a4f2c', 0, M4(x, y, z)); for (let i = 0; i < 3; i++) b.add(sph(.09, 0, 0, 0, 1, 1, .6, 6, 5), INK, 0, M4(x + (i - 1) * .16, y + .2 - (i === 1 ? .2 : 0), z + r * .95)); } } }
};
const GEO = {}; const geo = k => GEO[k] || (GEO[k] = (() => { const b = new Bag(); KIND[k].f(b); return b.geo(); })());
const WHERE = { beach: ['coconut', 'crate', 'rock', 'coconut'], forest: ['log', 'rock', 'log', 'crate'], peak: ['rock', 'crate', 'rock'], lab: ['gas', 'crate', 'globe', 'gas'], hall: ['desk', 'chair', 'books', 'bin'], school: ['chair', 'desk', 'bin', 'globe', 'books'], sweet: ['crate', 'coconut', 'rock', 'crate'] }, ANY = ['crate', 'rock', 'tire', 'chair', 'log', 'desk'];
export const items = [];
function put(k, x, z, arena, seed) {
  const K = KIND[k], p = arena ? { x, z } : clearSpot(x, z), y = arena ? 0 : floor(p.x, p.z, hAt(p.x, p.z) + .2); if (!arena && y < -.6) return; const g = thing(geo(k)); g.position.set(p.x, y - .04, p.z); g.rotation.y = hsh(seed) * TAU; g.visible = false; (arena ? W.arena : W.group).add(g); const c = solid({ x: p.x, z: p.z, r: K.r, top: y + K.h, bot: y - 1, thin: 1 }); c.arena = arena; items.push({ k, K, x: p.x, z: p.z, y, g, c, arena, back: 0, pop: 0 });
}
export function initItems() {
  let n = 0; CAMPS.forEach((c, i) => { const L = WHERE[areaAt(c.x, c.z)?.id] || ANY; for (let j = 0; j < 3; j++) { const a = hsh(i * 7 + j) * TAU, r = 9 + 8 * hsh(i * 3 + j * 5); put(L[(i + j) % L.length], c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, false, ++n); } });
  BOSSES.forEach((c, i) => { const L = WHERE[i ? 'lab' : 'hall']; for (let j = 0; j < 6; j++) { const a = j / 6 * TAU + i, r = i > 1 ? 43 + 4 * hsh(j) : 17 + 7 * hsh(j + i * 9); put(L[j % L.length], c.x + Math.cos(a) * r, c.z + Math.sin(a) * r, false, ++n); } });
  [[-20, 98], [-34, 108], [14, 106], [38, 100], [-14, 132], [18, 134], [44, 126], [-40, 132]].forEach(([x, z], i) => put(WHERE.school[i % 5], x, z, false, ++n)); for (const [x, z] of [[34, 312], [22, 296], [60, 60], [-62, 90], [70, 150]]) put(ANY[n % ANY.length], x, z, false, ++n);
  ['desk', 'crate', 'gas', 'globe', 'chair', 'rock', 'bin', 'tire', 'books', 'log'].forEach((k, i) => { const a = i / 10 * TAU + .32, r = 17 + (i % 3) * 4; put(k, Math.sin(a) * r, Math.cos(a) * r - 3, true, ++n); });
}
// the closest item that is lying there right now
export function nearestItem(p, r) { const ar = W.mode === 'arena'; let b = null, D = r; for (const i of items) { if (i.arena !== ar || i.back > 0 || W.mode === 'room') continue; const d = Math.hypot(i.x - p.x, i.z - p.z) + Math.abs(i.y - p.y) * .5; if (d < D) { D = d; b = i; } } return b; }
// a loose copy that can fly; the one on the ground is gone for ten seconds
export const flying = k => { const g = thing(geo(k), { own: 1 }); G.scene.add(g); return g; };
export function takeItem(i) { i.back = RESPAWN; i.g.visible = false; i.c.off = true; const g = flying(i.k); g.position.copy(i.g.position); g.rotation.copy(i.g.rotation); return g; }
let tick = 0; export function updateItems(dt) {
  const ar = W.mode === 'arena', p = S.me.pos, far = ar ? 200 : Q.name === 'low' ? 55 : 80; tick -= dt; const look = tick < 0; if (look) tick = .2;
  for (const i of items) {
    if (i.back > 0) { i.back -= dt; if (i.back <= 0) { i.back = 0; i.pop = .001; i.c.off = false; if (i.arena === ar && Math.hypot(i.x - p.x, i.z - p.z) < 60) { const v = V(i.x, i.y + .2, i.z); wave(v, i.K.r + 2.4, '#ffd8a8', .4); burst(v.setY(i.y + 1.4), 9, { shape: 'star', colors: ['#ffffff', '#ffd23f', '#ff9d8a'], size: .8, speed: 8, life: .5 }); sfx('pop', { v: .3, r: 1.3, at: i }); } } else continue; }
    if (i.pop > 0) { i.pop += dt * 3.4; const k = cl(i.pop); i.g.scale.setScalar(Math.max(.01, back(k))); if (k >= 1) { i.pop = 0; i.g.scale.setScalar(1); } }
    if (look || i.pop > 0) i.g.visible = i.arena === ar && W.mode !== 'room' && Math.hypot(i.x - p.x, i.z - p.z) < far;
  }
}
// pieces when it breaks
export function smashUp(k, v, big = 1) { const K = KIND[k]; burst(v, Math.round(20 * big), { shape: 'pixel', colors: K.c, size: .75, speed: 20, grav: 40, up: true, life: 1 }); burst(v, 8, { shape: 'streak', colors: ['#ffffff', K.c[0]], size: .9, speed: 24, life: .28 }); if (k === 'books' || k === 'desk' || k === 'bin') burst(v, 12, { shape: 'paper', colors: ['#ffffff', '#fff7d6'], size: .8, speed: 14, grav: 10, drag: 1.5, up: true, life: 1.5 }); if (k === 'gas') { burst(v, 16, { shape: 'puff', colors: ['#ffe27a', '#ff9d2e', '#ff5a2b'], size: 2, end: .3, speed: 14, life: .6 }); sfx('boom', { v: .5, r: 1.2, at: v }); } if (k === 'coconut') burst(v, 14, { shape: 'dot', colors: ['#ffffff', '#e8fbff'], size: .8, speed: 15, grav: 30, up: true }); dust(v, 10, 1.5, { speed: 13, size: 1.6 }); sfx(K.s, { v: .6, r: .85, at: v }); }
void spark;
