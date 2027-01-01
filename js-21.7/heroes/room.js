// Domains: places somewhere else. The hero and the enemies near him are moved there; when it is over everybody goes back to where they were.
// N's art room is built here, Krit's math realm in realm.js. A place: { id, build, wipe, label: [th, en], ground, cam (how far the camera may go past the edge), mood, tick }
import * as THREE from '../lib/three.module.min.js';
import { G, thing } from '../gfx.js';
import { V, Bag, M4, box, cyl, sph, extr, loft, torus, blob } from '../shape.js';
import { S } from '../state.js';
import { W, setMode } from '../world.js';
import { CAM } from '../player.js';
import { allies } from '../allies.js';
import { dropShots, hold } from '../enemies.js';
import { PAINT, bucket } from './gear2.js';
import { cl, PI, TAU, hsh, ss, tt } from '../util.js';
const $ = s => document.querySelector(s), SIZE = 27, WALL = 29, TALL = 20;
export const room = { on: false, t: 0, taken: [], stash: [] };
const plane = (w, h) => new THREE.PlaneGeometry(w, h);
function splat(b, m, r, c, seed) { b.add(cyl(r, r, .04, 0, 0, 0, 16), c, 0, m.clone().multiply(M4(0, 0, 0, PI / 2))); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + hsh(seed + i) * .7, d = r * (1.05 + hsh(seed + i * 3) * .45), q = r * (.16 + hsh(seed + i * 5) * .26); b.add(cyl(q, q, .04, 0, 0, 0, 10), c, 0, m.clone().multiply(M4(Math.cos(a) * d, Math.sin(a) * d, 0, PI / 2))); } }
// little paintings of the things in this story
const PICS = [
  (b, m) => { b.add(cyl(1.1, 1.1, .05, 0, 0, 0, 20), '#ffd23f', 0, m(0, .5)); for (let i = 0; i < 10; i++) b.add(box(.18, .7, .05), '#ffb03a', 0, m(Math.cos(i * .628) * 1.6, .5 + Math.sin(i * .628) * 1.6, i * .628 + PI / 2)); b.add(box(5.2, 1.4, .05), '#4fd18b', 0, m(0, -1.6)); },
  (b, m) => { b.add(cyl(1.3, 1.3, .05, 0, 0, 0, 18), '#ff9d5c', 0, m(0, -.2)); for (const s of [-1, 1]) { b.add(extr([[-.5, 0], [.5, 0], [0, 1]], .05), '#ff9d5c', 0, m(s * .8, .8, -s * .3)); b.add(cyl(.16, .16, .08, 0, 0, 0, 10), '#231a2c', 0, m(s * .45, 0)); b.add(box(1.1, .07, .07), '#231a2c', 0, m(s * 1.3, -.5, s * .1)); } b.add(cyl(.14, .14, .08, 0, 0, 0, 8), '#ff5a7a', 0, m(0, -.35)); },
  (b, m) => { b.add(extr([[-1.7, -.2], [0, 1.6], [1.7, -.2]], .05), '#ff5a5a', 0, m(0, .3)); b.add(box(2.6, 2, .05), '#fff1c9', 0, m(0, -.9)); b.add(box(.7, 1.2, .08), '#8a5a34', 0, m(0, -1.3)); b.add(box(.5, .5, .08), '#7fd0ff', 0, m(.85, -.6)); },
  (b, m) => { for (let i = 0; i < 5; i++) b.add(extr([[0, 0], [-.55, 1.1], [0, 1.7], [.55, 1.1]], .05), ['#ff5a7a', '#ff8fb8'][i % 2], 0, m(0, .3, i / 5 * TAU)); b.add(cyl(.45, .45, .08, 0, 0, 0, 14), '#ffd23f', 0, m(0, .3)); b.add(box(.2, 1.7, .04), '#3f9f5a', 0, m(0, -1.6)); },
  (b, m) => { for (let i = 0; i < 6; i++) b.add(torus(2.1 - i * .26, .14, 0, 0, 0, 24, PI), PAINT[i], 0, m(0, -.9)); for (const s of [-1, 1]) b.add(blob(.6, 3, .2, 1), '#ffffff', 0, m(s * 1.6, -1.1)); },
  (b, m) => { b.add(cyl(1.5, 1.5, .05, 0, 0, 0, 20), '#ffffff', 0, m(0, 0)); b.add(torus(1.5, .08, 0, 0, 0, 24), '#231a2c', 0, m(0, 0)); for (let i = 0; i < 3; i++) b.add(box(.14, 1.5, .07), i ? '#7fe3b0' : '#ffd76a', 0, m(Math.cos(i * 2.09) * .7, Math.sin(i * 2.09) * .7, i * 2.09 + PI / 2)); }
];
function build() {
  const g = new THREE.Group(), b = new Bag(), up = M4(0, 0, 0, -PI / 2);
  // floor: warm planks with paint everywhere
  for (let i = 0; i < 15; i++) for (let j = 0; j < 5; j++) { const w = WALL * 2 / 15, d = WALL * 2 / 5, off = i % 2 ? d / 2 : 0, z = -WALL + (j + .5) * d + off; if (z + d / 2 > WALL + d * .6) continue; b.add(plane(w - .1, Math.min(d, WALL * 2) - .1), ['#cfa877', '#c49b69', '#d6b284', '#ba9060'][(i * 3 + j * 5) % 4], 0, M4(-WALL + (i + .5) * w, .01, Math.min(z, WALL - d / 2 + off * .5), -PI / 2)); } b.add(plane(WALL * 2.2, WALL * 2.2), '#9c7348', 0, M4(0, 0, 0, -PI / 2));
  for (let i = 0; i < 16; i++) splat(b, M4((hsh(i) - .5) * 46, .05 + i * .002, (hsh(i + 40) - .5) * 46).multiply(up), 1.2 + hsh(i + 7) * 1.7, PAINT[i % 6], i * 11);
  // four walls that can only be seen from inside, so the camera may look in from anywhere
  for (let s = 0; s < 4; s++) {
    const m = M4(0, 0, 0, 0, s * PI / 2).multiply(M4(0, 0, -WALL)), at = (x, y, z = 0, r = 0) => m.clone().multiply(M4(x, y, z, 0, 0, r)); b.add(plane(WALL * 2, TALL), '#ece0cc', 0, at(0, TALL / 2)); b.add(plane(WALL * 2, 4), ['#7fd0c8', '#ffb7a0', '#a9b8ff', '#ffd98a'][s], 0, at(0, 2, .02)); b.add(plane(WALL * 2, .4), '#ffffff', 0, at(0, 4.1, .05)); b.add(plane(WALL * 2, .8), '#c99a6a', 0, at(0, .4, .06));
    for (let i = 0; i < 4; i++) { const x = -20.5 + i * 13.7, y = 11 + (i % 2) * 1.2, win = s === 1 && (i === 1 || i === 2); if (win) { b.add(plane(8.4, 9.4), '#ffffff', 0, at(x, 11, .08)); b.add(plane(7.6, 8.6), '#9fe0ff', 3, at(x, 11, .1)); for (const [cx, cy] of [[-1.6, 1.2], [1.8, -.8]]) { b.add(plane(2.6, .8), '#ffffff', 3, at(x + cx, 11 + cy, .12)); b.add(plane(1.4, .8), '#ffffff', 3, at(x + cx + .2, 11.5 + cy, .12)); } b.add(plane(.4, 9), '#ffffff', 0, at(x, 11, .14)); b.add(plane(8, .4), '#ffffff', 0, at(x, 11, .14)); continue; }
      const c = ['#d9a066', '#5a3f7a', '#ff8fb8', '#3f7f9f'][(i + s) % 4]; b.add(box(7.2, 6.2, .3), c, 0, at(x, y, .16)); b.add(box(6.2, 5.2, .34), '#fffdf6', 0, at(x, y, .18)); PICS[(i + s * 4) % 6](b, (px, py, r = 0) => at(x + px, y + py, .38, r)); }
    for (let i = 0; i < 5; i++) splat(b, at((hsh(i + s * 9) - .5) * 52, 5 + hsh(i * 3 + s) * 12, .07), .7 + hsh(i + s * 5) * 1.1, PAINT[(i + s) % 6], i * 7 + s * 31);
  }
  // things along the walls: easels, shelves with jars, a paper roll, stools
  for (let i = 0; i < 8; i++) { const s = i % 4, x = i < 4 ? -14 : 13, m = M4(0, 0, 0, 0, s * PI / 2).multiply(M4(x, 0, -WALL + 3.4, 0, i < 4 ? .22 : -.22)), p = (g_, c, k, X, Y, Z, rx = 0, rz = 0) => b.add(g_, c, k, m.clone().multiply(M4(X, Y, Z, rx, 0, rz))); for (const q of [-1, 1]) p(box(.26, 7, .26), '#a8703f', 0, q * 1.35, 3.4, 0, -.12, -q * .09); p(box(.26, 6.6, .26), '#8a5a34', 0, 0, 3.2, -1.1, .24); p(box(4.2, .3, .6), '#a8703f', 0, 0, 2.3, .5); p(box(4, 4.4, .2), '#fffdf6', 0, 0, 4.7, .34, -.12); PICS[(i * 2 + 1) % 6](b, (px, py, r = 0) => m.clone().multiply(M4(px * .72, 4.7 + py * .72, .52, -.12, 0, r, .72))); }
  for (let s = 0; s < 4; s++) { const m = M4(0, 0, 0, 0, s * PI / 2).multiply(M4(0, 0, -WALL + 1.4)); b.add(box(11, .4, 2, 0, 3.4, 0), '#c98f56', 0, m); b.add(box(11, .4, 2, 0, .9, 0), '#c98f56', 0, m); for (const q of [-5.3, 5.3]) b.add(box(.4, 3.6, 2, q, 1.8, 0), '#a8703f', 0, m); for (let i = 0; i < 7; i++) { const x = -4.4 + i * 1.45, c = PAINT[(i + s) % 6]; b.add(cyl(.5, .45, 1.1, x, 4.15, 0, 12), '#e9f6ff', 2, m); b.add(cyl(.53, .48, .62, x, 3.95, 0, 12), c, 0, m); b.add(cyl(.55, .55, .14, x, 4.72, 0, 12), '#39415c', 0, m); if (i % 2) for (let k = 0; k < 3; k++) b.add(box(.12, 1.5, .12, 0, .7, 0), ['#ffc531', '#ff6f61', '#5fb4ee'][k], 0, m.clone().multiply(M4(x + (k - 1) * .22, 4.7, 0, 0, 0, (k - 1) * .2))); b.add(box(1.1, .3, 1.5, x, 1.3 + (i % 3) * .3, 0), PAINT[(i * 2 + s) % 6], 0, m); } }
  // a big palette on the floor in the middle
  b.add(extr(Array.from({ length: 26 }, (_, i) => { const a = i / 26 * TAU; return [Math.cos(a) * 5.4, Math.sin(a) * (4 - (Math.cos(a - .6) > .86 ? 1 : 0))]; }), .14, .03), '#c98f56', 0, M4(0, .09, 0, -PI / 2)); for (let i = 0; i < 6; i++) b.add(sph(.85, 0, 0, 0, 1, .22, 1, 14, 7), PAINT[i], 2, M4(Math.cos(i * .82 + 1.2) * 3.6, .18, Math.sin(i * .82 + 1.2) * 2.5));
  g.add(thing(b.geo(), { own: 1, line: 0, cast: 0 })); for (let i = 0; i < 6; i++) { const k = bucket(PAINT[i]), a = i / 6 * TAU + .5; k.position.set(Math.sin(a) * 25, 0, Math.cos(a) * 25); k.scale.setScalar(1.15); g.add(k); }
  g.visible = false; G.scene.add(g); return g;
}
// ---- the paint that covers the screen while everybody is moved. k: 0 clear, 1 covered, 2 clear again ----
let cover = null, dry = 0; function wipe(k) {
  if (!cover) { cover = document.createElement('div'); cover.id = 'wipe'; for (let i = 0; i < 9; i++) { const e = document.createElement('i'); e.style.background = PAINT[i % 6]; e.style.left = [12, 50, 88, 30, 70, 8, 94, 50, 50][i] + '%'; e.style.top = [14, 8, 18, 50, 46, 84, 82, 92, 50][i] + '%'; cover.append(e); } document.body.append(cover); }
  const on = k > .001 && k < 1.999; cover.hidden = !on; clearTimeout(dry); if (!on) return; dry = setTimeout(() => { cover.hidden = true; }, 900); /* whatever happens, paint never stays on the screen */ [...cover.children].forEach((e, i) => { const d = i * .045, q = k <= 1 ? cl((k - d) / .6) : 1, z = k > 1 ? cl((k - 1 - d * .8) / .62) : 0; e.style.transform = `translate(-50%,-50%) translateY(${(z * z * 170).toFixed(1)}vmax) scale(${(q * (2 - q)).toFixed(3)})`; });
}
export const veil = wipe, ART = { id: 'art', build, wipe, label: ['ห้องศิลปะของเอ็น', "N's art room"], ground: 'wood', cam: 1.2 }, places = {};
const sit = (e, x, z) => { e.pos.set(x, 0, z); e.home.set(x, 0, z); e.vel.set(0, 0, 0); e.g = 0; e.hop = e.type === 'dummy' ? 0 : e.hop; if (e.st === 'back' || e.st === 'idle') e.st = 'chase'; };
export function enterRoom(me, list, T = ART) {
  if (room.on) return false; if (S.duel) return S.duel.domain(me, T); W.room = places[T.id] ||= T.build(); W.place = T; W.wall = SIZE; W.from = W.mode; W.back = me.pos.clone(); room.yaw = CAM.yaw; room.ry = me.ry; room.on = true; room.t = 0; dropShots(); const L = list.slice(0, 14); room.taken = L.map(e => ({ e, pos: e.pos.clone(), home: e.home.clone(), g: e.g, ry: e.ry })); room.stash = S.enemies.filter(e => !L.includes(e));
  for (const e of room.stash) { G.scene.remove(e.m.group); S.enemies.splice(S.enemies.indexOf(e), 1); } if (S.target && !L.includes(S.target)) S.target = null; if (S.boss && !L.includes(S.boss)) { room.boss = S.boss; S.boss = null; } room.hid = []; for (const n of S.npcs || []) for (const g of [n.a?.group, n.f?.group, n.sign]) if (g?.visible) { g.visible = false; room.hid.push(g); }
  setMode('room'); me.stopActKeep = 1; me.pos.set(0, 0, 13); me.vel.set(0, 0, 0); me.push.set(0, 0, 0); me.ry = PI; me.state = 'ground'; CAM.yaw = PI; CAM.look.set(9e3, 0, 0); L.forEach((e, i) => { const n = L.length, row = Math.floor(i / 5), k = Math.min(5, n - row * 5); sit(e, ((i % 5) - (k - 1) / 2) * Math.min(9, 40 / k), -5 - row * 8 - (e.T.boss || e.T.elite ? 4 : 0)); e.ry = 0; hold(e, .8); });
  for (const q of allies) q.pos.set(me.pos.x + 3.6, 0, me.pos.z); const a = $('#area'); if (a) { room.label = a.textContent; a.textContent = tt(...T.label); } return true;
}
// everybody back. quick: no paint on the screen (menu, teleport, another character)
export function leaveRoom(quick) {
  if (!room.on) return; if (S.duel) { S.duel.undomain(quick); return; } room.on = false; const me = S.me; dropShots(); W.place?.rest?.(); setMode(W.from || 'world'); for (const o of room.taken) { const e = o.e; if (e.gone) continue; e.pos.copy(o.pos); e.home.copy(o.home); e.g = o.g; e.ry = o.ry; e.vel.set(0, 0, 0); e.slowT = 0; } for (const e of room.stash) if (!e.gone) { G.scene.add(e.m.group); S.enemies.push(e); } if (room.boss && !room.boss.dead && !S.boss) S.boss = room.boss; room.boss = null; room.taken = []; room.stash = [];
  for (const g of room.hid || []) g.visible = true; room.hid = []; me.pos.copy(W.back); me.vel.set(0, 0, 0); me.push.set(0, 0, 0); me.state = 'air'; me.ry = room.ry; CAM.yaw = room.yaw; CAM.look.set(9e3, 0, 0); me.inv = Math.max(me.inv, .8); for (const q of allies) q.pos.set(me.pos.x + 3, me.pos.y, me.pos.z); const a = $('#area'); if (a && room.label) a.textContent = room.label; if (quick) W.place?.wipe(0);
}
void ss; void loft;
