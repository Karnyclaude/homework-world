// ใจใจ: a katana (M1), Tele-smash, Bat flutter, Bat summon
import * as THREE from '../lib/three.module.min.js';
import { G, flockOf } from '../gfx.js';
import { V } from '../shape.js';
import { P, keys } from '../rig.js';
import { S } from '../state.js';
import { katana, saya, elytra, batGeo, BAT } from './gear.js';
import { spark, burst, dust, mark, wave, slash, trail, pillar, num, shake, stop, light, dark } from '../fx.js';
import { floor, h, W } from '../world.js';
import { hurt, foes, chest, stun } from '../enemies.js';
import { nearestItem, takeItem, flying, smashUp, KIND } from '../items.js';
import { sfx, say } from '../audio.js';
import { cl, mix, ss, eo, PI, TAU, rnd, pick, tt, turn } from '../util.js';
const CORAL = '#ff7a6b', GOLD = '#ffd23f', LILAC = '#b18cff'; let CO = CORAL, PE = '#ffd9c2';
// the sports day look: red, white and gold, and paper confetti instead of petals
let sport = false; const theme = me => { sport = me?.skin === 'sport'; CO = sport ? '#ff4b3e' : CORAL; PE = sport ? '#ffe27a' : '#ffd9c2'; };
// ---- the numbers (easy to tune). Damage is a multiple of the attack stat ----
export const N = {
  atkTime: .6, combo: { draw: .9, back: .9, flash: 1.65, spin: 1.1, side: .7 },
  smash: { min: 3.4, max: 5, stun: [1, 3], near: .5, radius: 5.5, look: 60, range: 38, cd: 13, lv: 0 }, // look: how far away an item can be; a heavier item hits harder and stuns longer
  flutter: { bats: [8, 10], hit: .7, range: 44, cd: 30, lv: 25 },
  bats: { max: 9, hit: .32, every: 1.15, def: .5, dmg: .5, cool: .35, cd: 20, lv: 50, hp: .45, out: 8 } // def, dmg and cool are the most three bats of one kind give together
};
const tmp = V(), t2 = V(), t3 = V(), fly = [];

// ---- M1: draw cut, back cut, and a dash cut that opens a moment later; in the air a full spin ----
const iai = { lean: [.42, .75, 0], hip: -.5, hr: [-.5, .75, .75], hl: [-.62, .42, .3], w: [2.5, .9, .6], fl: [-.45, 0, -.5], fr: [.5, 0, .75], head: [-.2, -.55, 0], bulge: .2 };
const drawn = { lean: [.2, -.8, 0], hip: -.42, hr: [1.3, 1.35, .4], hl: [-.7, .45, .1], fl: [-.45, 0, -.55], fr: [.5, 0, .85], head: [-.05, .6, 0], w: [1.2, -1.3, -.3], bulge: .3 };
const low = { lean: [.75, .5, 0], hip: -.75, hr: [-.42, .6, .7], hl: [-.6, .4, .35], w: [2.6, .9, .6], fl: [-.5, 0, .85], fr: [.5, .05, -.95], head: [-.45, -.4, 0], bulge: .4 };
const past = { lean: [.5, -.6, 0], hip: -.62, hr: [1.15, 1.2, .75], hl: [-.8, .6, -.4], w: [1.5, -1.1, 0], fl: [-.45, 0, .9], fr: [.45, 0, -.9], head: [-.2, .4, 0], bulge: .4 };
const sheath = { lean: [.12, .5, 0], hip: -.3, hr: [-.3, .8, .7], hl: [-.55, .55, .35], w: [2.7, .8, .6], fl: [-.42, 0, .35], fr: [.42, 0, -.4], head: [.18, -.3, 0] };
const petals = (v, n, sp = 12) => sport ? burst(v, Math.round(n * 1.5), { shape: 'pixel', colors: ['#ff4b3e', '#ffffff', '#ffd23f', '#3f7dff', '#4fd18b'], size: .5, speed: sp * 1.15, grav: 11, drag: 1.5, up: true, life: 1.1 }) : burst(v, n, { shape: 'dot', colors: ['#ffc2cf', '#ff9db0', '#ffffff'], size: .5, speed: sp, grav: 9, drag: 1.6, life: .8 });
function cut(me, main, o, r, arc, dmg, opt = {}) { // everyone the blade reaches; main gets the full amount
  const fx = Math.sin(me.ry), fz = Math.cos(me.ry); let n = 0; for (const e of foes()) { const dx = e.pos.x - o.x, dz = e.pos.z - o.z, D = Math.hypot(dx, dz); if (D - e.r > r || Math.abs(e.pos.y - o.y) > 7.5) continue; if (arc < 3 && D - e.r > 1 && (dx * fx + dz * fz) / (D || 1) < Math.cos(arc)) continue; hurt(e, dmg * (e === main || !main ? 1 : N.combo.side), { from: me.pos, kind: 'sword', ...opt }); chest(e, tmp); petals(tmp, 5); burst(tmp, 4, { shape: 'streak', colors: ['#ffffff', PE], size: .7, speed: 20, life: .2 }); n++; }
  if (n) { sfx('shing', { v: .22, r: 1.5 }); sfx('impact', { v: .35, r: 1.35 }); stop(.04); shake(.2); } return n;
}
export function basic(me) {
  const c = me.charge, pw = me.atk * (.2 + .8 * c * c), full = c > .9, t = S.target && !S.target.dead && !S.target.gone ? S.target : null, high = me.state === 'air' && me.pos.y - floor(me.pos.x, me.pos.z, me.pos.y) > 1.6; me.charge = 0; if (S.t - (me.lastAtk || -9) > 1.7) me.combo = 2; me.lastAtk = S.t; const n = me.combo = high ? 1 : (me.combo + 1) % 3, dist = t ? Math.hypot(t.pos.x - me.pos.x, t.pos.z - me.pos.z) - t.r : 99; if (t && dist < 17) me.ry = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); if (full && Math.random() < .3) say(['a1', 'a2', 'a3'][n], .6);
  return high ? whirl(me, t, dist, pw, full) : n === 2 ? flashCut(me, t, dist, pw, full) : stroke(me, t, dist, pw, full, n);
}
function stroke(me, t, dist, pw, full, n) {
  const K = n ? [[0, P.wind], [.07, P.wind], [.15, P.slashA], [.32, P.slashA], [.47, P.ready]] : [[0, iai], [.08, iai], [.15, drawn], [.32, drawn], [.47, P.ready]], run = dist < 15 && dist > 2.8 ? Math.min(1, (dist - 2.2) / 8) * 50 : me.sprint ? 17 : 6, at = .1; let hit = false; sfx('slash', { v: .5, r: n ? 1.05 : 1.25 });
  return { name: 'atk', dur: .46, cancel: .28, step(dt, k) {
    if (k < .15) { me.vel.x = Math.sin(me.ry) * run; me.vel.z = Math.cos(me.ry) * run; } else { me.vel.x *= .8; me.vel.z *= .8; } me.pose = keys(K, k); me.poseRate = 62; me.actor.ex = 'grit';
    if (!hit && k > at) { hit = true; const o = me.actor.at(1, 0, .4, .2); slash(o, me.ry, n ? .5 : -.12, 6.4, full ? '#ffffff' : '#c9c2cc', .2, 3.2, n === 0, .3); slash(o, me.ry, n ? .42 : -.04, 5.7, CO, .26, 2.9, n === 0, .16); cut(me, t, me.pos, 6.2, 1.4, pw * (n ? N.combo.back : N.combo.draw), { kb: 7 }); } } };
}
function whirl(me, t, dist, pw, full) {
  let hit = 0; me.vel.y = Math.max(me.vel.y, 7); sfx('slash', { v: .5, r: 1.1 }); sfx('whoosh', { v: .35, r: 1.4 }); const go = t && dist < 15 ? Math.min(34, dist * 3.4) : 9;
  return { name: 'atk', dur: .5, cancel: .34, end() { me.spin = 0; }, step(dt, k) {
    const q = cl(k / .32); if (q < 1) { me.vel.x = Math.sin(me.ry) * go; me.vel.z = Math.cos(me.ry) * go; me.vel.y = Math.max(me.vel.y, -4); } me.spin = q < 1 ? -TAU * 1.5 * q : 0; me.pose = q < 1 ? { ...drawn, rx: .18, fl: [-.35, .4, .4], fr: [.35, .5, -.3] } : P.fall; me.poseRate = 44; me.actor.ex = 'grit';
    if (hit < 2 && k > .06 + hit * .14) { hit++; const o = me.actor.at(1, 0, .2, 0); slash(o, me.ry + hit * 2, hit > 1 ? -.2 : .2, 6.4, hit > 1 ? CO : full ? '#ffffff' : '#c9c2cc', .24, 6, true, .26); cut(me, t, me.pos, 6.2, 9, pw * N.combo.spin * .5, { kb: hit > 1 ? 9 : 2 }); } } };
}
function flashCut(me, t, dist, pw, full) {
  const WAIT = .13, RUN = .12, OPEN = .13; let st = 0, len = 0, x0 = 0, z0 = 0, y0 = 0, tr = null; const s = Math.sin(me.ry), c = Math.cos(me.ry), hitL = [];
  const far = () => { const want = t && dist < 17 ? cl(dist + t.r * 2 + 4, 7, 22) : 9, y = me.pos.y; let d = 0; for (; d < want; d += 1.5) { const f = floor(me.pos.x + s * d, me.pos.z + c * d, y + 1); if (y - f > 5 || f < -1.4 && W.mode === 'world') break; } return Math.max(0, d); };
  sfx('sparkle', { v: .16, r: 1.8 });
  return { name: 'atk', dur: WAIT + RUN + .42, cancel: WAIT + RUN + .26, end() { tr?.end(); tr = null; }, step(dt, k) {
    if (k < WAIT) { me.vel.x *= .6; me.vel.z *= .6; me.pose = low; me.poseRate = 46; me.actor.ex = 'grit'; if (Math.random() < .5) spark(me.actor.at(5, 0, 0, .5), { shape: 'star', color: '#ffffff', size: 1.2, life: .14, end: 0, rot: 0 }); return; }
    if (st === 0) { st = 1; len = far(); x0 = me.pos.x; z0 = me.pos.z; y0 = me.pos.y; me.inv = Math.max(me.inv, .16); tr = trail(CO, 1.1); sfx('fly', { v: .35, r: 1.7 }); sfx('bigslash', { v: .4, r: 1.4 }); dust(me.pos, 7, .8); }
    if (st === 1) { const q = Math.min(dt, Math.max(0, WAIT + RUN - (k - dt))); me.vel.x = s * len / RUN * (q / dt); me.vel.z = c * len / RUN * (q / dt); me.pose = past; me.poseRate = 60; me.actor.ex = 'shout'; tr?.add(me.actor.at(1, 0, .2, 0)); if (k >= WAIT + RUN) { st = 2; me.vel.x = me.vel.z = 0; tr?.end(); tr = null; const x1 = me.pos.x, z1 = me.pos.z, L = Math.max(1, Math.hypot(x1 - x0, z1 - z0)); for (const e of foes()) { const u = cl(((e.pos.x - x0) * (x1 - x0) + (e.pos.z - z0) * (z1 - z0)) / (L * L), 0, 1), d = Math.hypot(e.pos.x - x0 - (x1 - x0) * u, e.pos.z - z0 - (z1 - z0) * u) - e.r; if (d < 3.2 && Math.abs(e.pos.y - y0) < 7.5) hitL.push(e); } } return; }
    me.vel.x *= .6; me.vel.z *= .6; me.pose = keys([[0, past], [.1, past], [.24, sheath], [.42, P.ready]], k - WAIT - RUN); me.poseRate = 40; me.actor.ex = 'smile';
    if (st === 2 && k > WAIT + RUN + OPEN) { st = 3; if (!hitL.length) { const o = tmp.set((x0 + me.pos.x) / 2, y0 + 2.8, (z0 + me.pos.z) / 2); slash(o, me.ry, .1, 6, CO, .2, 2.6, false, .14); return; } for (const e of hitL) { if (e.dead || e.gone) continue; const v = chest(e, V()); for (let i = 0; i < 3; i++) slash(v, me.ry + PI + (i - 1) * .5, [.7, -.75, .05][i], 4.4 + e.r, i === 2 ? '#ffffff' : i ? PE : CO, .26, 3.6, i === 1, .16); petals(v, 12, 16); burst(v, 6, { shape: 'streak', color: '#ffffff', size: 1.1, speed: 26, life: .24 }); hurt(e, pw * (e === t || !t ? N.combo.flash : N.combo.flash * .6), { from: t3.set(x0, y0, z0), kb: 8, up: 4, kind: full ? 'mace' : 'sword', smash: full, big: full && e === t }); } sfx('shing', { v: .4, r: 1.2 }); sfx('impact', { v: .5, r: 1.1 }); shake(.35); stop(.06); } } };
}

// ---- 1: Tele-smash. The nearest item lifts off, flies over the enemy and comes down on it ----
const lift = { hl: [-.7, 2.2, .75], gl: 'open', el: [-1, 0, -.2], hr: [.8, .5, .2], w: [1.6, 0, 0], lean: [-.14, .3, 0], head: [-.22, .1, 0], fl: [-.42, 0, .3], fr: [.42, 0, -.35], hip: -.08 }, throwDown = { hl: [-.2, .9, 1.4], gl: 'open', hr: [.85, .5, -.2], w: [1.6, 0, 0], lean: [.45, .1, 0], head: [-.2, 0, 0], fl: [-.5, 0, .7], fr: [.45, 0, -.6], hip: -.35, bulge: .3 };
function tele(me, e) {
  const it = nearestItem(me.pos, N.smash.look), k0 = it ? it.k : 'rock', K = KIND[k0], g = it ? takeItem(it) : flying('rock'), p = g.position, from = V(), over = V(), a = me.ry + 1.1; if (!it) { p.set(me.pos.x + Math.sin(a) * 5, me.pos.y - 2.4, me.pos.z + Math.cos(a) * 5); p.y = floor(p.x, p.z, me.pos.y + 2) - 2.4; const m = tmp.set(p.x, p.y + 2.5, p.z); wave(m, 4, '#c9b79a', .5); dust(m, 14, 1.6, { speed: 9, size: 1.5 }); sfx('slam', { v: .35, r: 1.4 }); }
  me.lastItem = k0; from.copy(p); const far = Math.hypot(p.x - e.pos.x, p.z - e.pos.z), T1 = .34, T2 = T1 + cl(far / 95, .2, .5), T3 = T2 + .13, tr = trail(CO, .9), sc = 1.25, H = 9 + e.hgt * .4; let t = 0, landed = false, last = V(e.pos.x, e.g ?? e.pos.y, e.pos.z); g.u.glowC.value.set(CO).multiplyScalar(.5); say(Math.random() < .55 ? 's1' : 's1b'); sfx('summon', { v: .3, r: 1.7 }); sfx('sparkle', { v: .3, r: .7 }); me.ry = Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z);
  fly.push({ item: true, step(dt) {
    t += dt; if (!landed && (e.dead || e.gone)) { const q = foes().filter(x => x.pos.distanceTo(last) < 16).sort((x, y) => x.pos.distanceTo(last) - y.pos.distanceTo(last))[0]; if (q) e = q; } if (!e.dead && !e.gone) last.set(e.pos.x, e.g ?? e.pos.y, e.pos.z);
    over.set(last.x, last.y + H, last.z); g.scale.setScalar(mix(1, sc, cl(t / T1)));
    if (Math.random() < dt * 50) { const b = rnd(TAU), r = K.r + 1; spark(p.x + Math.cos(b) * r, p.y + rnd(0, K.h), p.z + Math.sin(b) * r, { shape: Math.random() < .3 ? 'star' : 'dot', color: pick([CO, LILAC, '#ffffff']), size: .6, vy: 5, life: .4 }); }
    if (t < T1) { const k = eo(t / T1); p.set(from.x + Math.sin(t * 60) * .06, from.y + 4.6 * k, from.z + Math.cos(t * 53) * .06); g.rotation.x = Math.sin(t * 9) * .25; g.rotation.z = Math.cos(t * 8) * .25; from.w = p.y; return false; }
    if (t < T2) { const k = ss(0, 1, (t - T1) / (T2 - T1)); p.set(mix(from.x, over.x, k), mix(from.w, over.y, k) + Math.sin(k * PI) * 3, mix(from.z, over.z, k)); g.rotation.x += dt * 11; g.rotation.z += dt * 7; tr.add(t2.copy(p).setY(p.y + K.h * .5)); return false; }
    if (t < T3) { if (!this.down) { this.down = 1; sfx('fall', { v: .3, r: 1.5 }); } const k = (t - T2) / (T3 - T2); p.set(last.x, mix(over.y, last.y + Math.max(.2, e.hgt * .35), k * k), last.z); g.rotation.x += dt * 16; tr.add(t2.copy(p).setY(p.y + K.h * .5)); return false; }
    landed = true; crash(me, e, k0, last); return true; }, end() { tr.end(); G.scene.remove(g); if (!landed && it) it.back = Math.min(it.back, .01); } });
  return { name: 'tele', dur: T3 + .16, slow: .4, noTurn: true, end() { dark(0); }, step(dt, k) { me.pose = k < T2 ? { ...lift, hip: Math.sin(k * 12) * .03 } : throwDown; me.poseRate = k < T2 ? 18 : 48; me.actor.ex = k < T2 ? 'grit' : 'shout'; me.ry = turn(me.ry, Math.atan2(last.x - me.pos.x, last.z - me.pos.z), 14, dt); light(0, p, '#b8506a', 9); if (Math.random() < .5) { const o = me.actor.at(5, 0, -.3, .3); spark(o, { shape: 'dot', color: Math.random() < .5 ? CO : LILAC, size: .6, vy: 3, life: .3 }); } } };
}
function crash(me, e, k0, at) {
  const K = KIND[k0], w = K.w, sec = mix(N.smash.stun[0], N.smash.stun[1], w), dmg = me.atk * mix(N.smash.min, N.smash.max, w), g = at.clone().setY(at.y + .1), c = V(at.x, at.y + 2, at.z);
  if (!e.dead && !e.gone) { hurt(e, dmg, { from: me.pos, kb: 5, up: 3, kind: 'mace', smash: true, big: true, crit: true }); if (stun(e, sec)) { me.lastStun = sec; num(chest(e, tmp).setY(e.pos.y + e.hgt + 2.4), tt(`มึน ${sec.toFixed(1)} วิ`, `Stunned ${sec.toFixed(1)}s`), 'block big'); } }
  for (const q of foes()) if (q !== e && Math.hypot(q.pos.x - g.x, q.pos.z - g.z) - q.r < N.smash.radius && Math.abs(q.pos.y - g.y) < 8) hurt(q, dmg * N.smash.near, { from: g, kb: 13, up: 4, kind: 'splash' });
  smashUp(k0, c); wave(g, 8, '#ffffff', .4, 1); wave(g, 10, CO, .55, 1); pillar(g, 2.6, 13, CO, .4); mark('splat', g.x, g.z, 5, { color: '#6d4a5a', life: 1.6, y: g.y }); burst(c, 10, { shape: 'star', colors: [GOLD, '#ffffff', CO], size: 1.2, speed: 18, life: .5 }); sfx('slam', { v: .6 }); sfx('impact', { v: .6, r: .8 }); shake(.75); stop(.08);
}

// ---- 2: Bat flutter. Eight to ten small bats, one after the other ----
let small = null; const flurry = []; const M = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), SC = V();
const place = (f, p, ry, rx, rz, s) => { s *= Math.max(.02, ss(3.5, 8.5, p.distanceTo(G.cam.position))); /* one that flies into the camera gets out of the way */ EU.set(rx, ry, rz); f.put(M.compose(p, QT.setFromEuler(EU), SC.set(s, s, s))); };
const nextFoe = p => foes().filter(x => x.pos.distanceTo(p) < 46).sort((x, y) => x.pos.distanceTo(p) - y.pos.distanceTo(p))[0] || null;
function flutter(me, e) {
  const n = N.flutter.bats[0] + Math.floor(Math.random() * (N.flutter.bats[1] - N.flutter.bats[0] + 1)); let out = 0; me.lastBats = n; me.batHits = 0; say(Math.random() < .5 ? 's2' : 's2b'); sfx('bats', { v: .6 }); me.ry = Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z);
  return { name: 'flutter', dur: 1.05, slow: .3, noTurn: true, end() { dark(0); while (out < n) batOut(me, e, out++, n); }, step(dt, k) {
    if (!e.dead && !e.gone) me.ry = turn(me.ry, Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z), 12, dt); me.pose = k < .3 ? { ...P.arms, hip: -.2, lean: [.3, 0, 0], head: [.3, 0, 0] } : { ...P.raise, hr: [1.05, 1.9, .7], hl: [-1.05, 1.9, .7], w: [.8, 0, -.5], hip: Math.sin(k * 20) * .04 }; me.poseRate = 22; me.actor.ex = k < .3 ? 'glare' : 'shout'; light(0, me.pos, '#5a3aa0', 13); if (Math.random() < .6) { const b = rnd(TAU), r = rnd(1, 3); spark(me.pos.x + Math.cos(b) * r, me.pos.y + rnd(.3, 4), me.pos.z + Math.sin(b) * r, { shape: 'puff', color: pick(['#3d2d63', '#1f1634', LILAC]), size: 1.3, end: .2, vy: rnd(3, 9), life: .6 }); } while (out < n && k > .16 + out * .055) batOut(me, e, out++, n); } };
}
function batOut(me, e, i, n) {
  const a0 = me.ry + PI + (i / n) * TAU, side = i % 2 ? 1 : -1, p = me.actor.at(1, 0, .4, -.4), v = V(Math.sin(a0) * 16, rnd(8, 14), Math.cos(a0) * 16); if (i % 3 === 0) sfx('bat', { v: .3, r: rnd(.9, 1.3), at: p });
  flurry.push({ me, e, p, v, t: 0, side, seed: rnd(9), go: .26 + i * .03, s: rnd(.78, 1), ry: a0 });
}
function moveFlurry(dt) {
  if (flurry.length && !small) small = flockOf(batGeo(3), 40); if (!small || !flurry.length && !small.n) return; small.begin();
  for (let i = flurry.length - 1; i >= 0; i--) {
    const b = flurry[i], p = b.p; b.t += dt; if (b.e && (b.e.dead || b.e.gone)) b.e = nextFoe(p); let done = b.t > 3.2;
    if (b.t < b.go || !b.e) { const o = t2.copy(b.me.pos).setY(b.me.pos.y + 5).sub(p); b.v.addScaledVector(o, dt * 5); b.v.x += Math.cos(b.t * 9 + b.seed) * 60 * dt; b.v.z += Math.sin(b.t * 9 + b.seed) * 60 * dt; if (!b.e && b.t > b.go + .8) done = true; }
    else { chest(b.e, tmp).sub(p); const L = tmp.length(); if (L < b.e.r + 1.3) { hurt(b.e, b.me.atk * N.flutter.hit, { from: p, kb: 1.5, kind: 'ally', color: LILAC }); b.me.batHits = (b.me.batHits || 0) + 1; burst(p, 4, { shape: 'bat', colors: ['#5a4488', '#2f2350', LILAC], size: 1.1, speed: 10, rot: 0, life: .45 }); burst(p, 5, { shape: 'puff', colors: ['#3d2d63', LILAC], size: 1.1, end: .2, speed: 7, life: .4 }); sfx('punch', { v: .3, r: rnd(1.3, 1.7), at: p }); if (i % 2) sfx('bat', { v: .22, r: rnd(1.1, 1.5), at: p }); shake(.12); done = true; } else { tmp.divideScalar(L); const w = b.t - b.go; t3.set(-tmp.z, 0, tmp.x).multiplyScalar(b.side * Math.sin(w * 12 + b.seed) * .55); tmp.add(t3).normalize().multiplyScalar(46); b.v.lerp(tmp, 1 - Math.exp(-(6 + w * 26) * dt)); } }
    p.addScaledVector(b.v, dt); b.ry = turn(b.ry, Math.atan2(b.v.x, b.v.z), 14, dt); if (done) { if (!b.e || b.t > 3.2) burst(p, 4, { shape: 'puff', color: '#3d2d63', size: 1, end: .1, speed: 4, life: .4 }); flurry.splice(i, 1); continue; } if (Math.random() < dt * 14) spark(p, { shape: 'puff', color: '#4a3678', size: .8, end: .1, life: .35, alpha: .7 }); place(small, p, b.ry, -.1 - b.v.y * .012, Math.sin(b.t * 14 + b.seed) * .25, b.s);
  } small.end();
}

// ---- 3: Bat summon. One more bat for good: fighter, protector, buffer, fighter... up to nine ----
// Each place has its own bats: the ones from the island stay until you close the game, whoever you play in between
const flocks = { world: [], arena: [], stage: [] }; let big = null, chip = null, shown = null, guardT = 0; export const flockOn = () => flocks[S.screen !== 'play' ? 'stage' : S.arena ? 'arena' : 'world'];
const count = (L, k) => L.reduce((n, b) => n + (b.k === k ? 1 : 0), 0);
export function buff() { const L = S.me?.h.id === 'jai' ? flockOn() : [], d = Math.min(3, count(L, 1)) / 3, p = Math.min(3, count(L, 2)) / 3; return L.length ? { def: d * N.bats.def, dmg: p * N.bats.dmg, cd: p * N.bats.cool } : NO; } const NO = { def: 0, dmg: 0, cd: 0 };
export const KINDS = [{ th: 'ค้างคาวนักสู้', en: 'Attack bat', w: ['ช่วยสู้', 'fights with you'] }, { th: 'ค้างคาวผู้พิทักษ์', en: 'Defense bat', w: ['ป้องกันเพิ่ม', 'more defense'] }, { th: 'ค้างคาวบัฟ', en: 'Buffer bat', w: ['แรงขึ้น คูลดาวน์ไวขึ้น', 'more damage, faster cooldowns'] }];
function addBat(me, L, at) { const k = L.length % 3, b = { k, p: at.clone(), v: V(rnd(-6, 6), 12, rnd(-6, 6)), ry: me.ry, seed: rnd(9), born: .001, hp: 1, out: 0, st: 0, t: rnd(.5), e: null, i: L.length }; L.push(b); pillar(at.clone().setY(at.y - 3), 1.4, 9, BAT[k].c, .5); wave(at.clone().setY(at.y - 3), 5, BAT[k].c, .5); burst(at, 14, { shape: 'bat', colors: [BAT[k].wing, BAT[k].fur, BAT[k].c], size: 1.1, speed: 9, rot: 0, life: .6 }); burst(at, 8, { shape: 'star', colors: ['#ffffff', BAT[k].c], size: 1, speed: 11, life: .5 }); sfx('bat', { v: .55, r: [1, .8, 1.25][k] }); sfx('summon', { v: .45, r: 1.2 }); num(at.clone().setY(at.y + 1.6), tt(KINDS[k].th, KINDS[k].en), 'block big'); return b; }
function call(me) {
  const L = flockOn(), st = S.screen !== 'play', many = st ? 3 : 1; let n = 0; const m = mark('mark', me.pos.x, me.pos.z, 4, { color: LILAC, y: me.pos.y }); say(Math.random() < .5 ? 's3' : 's3b'); sfx('powerup', { v: .4, r: 1.2 });
  return { name: 'batcall', dur: st ? 2 : .95, slow: .25, noTurn: true, end() { m.off(); dark(0); }, step(dt, k) {
    me.pose = { ...P.raise, hl: [-.5, 2.6, .5], hr: [.75, .7, .3], w: [1.4, 0, 0], hip: Math.sin(k * 11) * .04, head: [-.35, .1, 0] }; me.poseRate = 18; me.actor.ex = k < .45 ? 'shout' : 'happy'; light(0, me.pos, '#6a44b8', 12); if (Math.random() < .6) { const b = rnd(TAU), r = rnd(1.5, 4); spark(me.pos.x + Math.cos(b) * r, me.pos.y + .3, me.pos.z + Math.sin(b) * r, { shape: Math.random() < .25 ? 'bat' : 'puff', color: pick([LILAC, '#3d2d63', '#5a4488']), size: 1, end: .2, vy: rnd(8, 15), life: .6, rot: 0 }); }
    while (n < many && k > .42 + n * .5 && L.length < N.bats.max) { n++; addBat(me, L, me.actor.at(3, 0, 0, 0).setY(me.pos.y + 6.2)); shake(.25); } } };
}
function full() { return flockOn().length >= N.bats.max ? tt(`ค้างคาวครบ ${N.bats.max} ตัวแล้ว`, `You already have all ${N.bats.max} bats`) : ''; }
// where each one likes to be: fighters in front of her, protectors in a slow ring around her, buffers over her head
function home(me, b, L, o) { const same = L.filter(q => q.k === b.k), j = same.indexOf(b), n = same.length, t = S.t; if (b.k === 1) { const a = t * 1.1 + j / n * TAU; return o.set(me.pos.x + Math.sin(a) * 3.6, me.pos.y + 2.9 + Math.sin(t * 2 + j) * .3, me.pos.z + Math.cos(a) * 3.6); } if (b.k === 2) { const a = -t * .9 + j / n * TAU; return o.set(me.pos.x + Math.sin(a) * 1.9, me.pos.y + 8 + Math.sin(t * 2.4 + j * 2) * .3, me.pos.z + Math.cos(a) * 1.9); } const a = me.ry + PI + (j - (n - 1) / 2) * .95; return o.set(me.pos.x + Math.sin(a) * 3.9, me.pos.y + 5.6 + Math.sin(t * 2.7 + j * 1.7) * .45, me.pos.z + Math.cos(a) * 3.9); }
function moveFlock(dt, me) {
  const L = flockOn(); if (L !== shown) { shown = L; for (const b of L) { b.p.copy(me.pos).setY(me.pos.y + 7); b.v.set(0, 0, 0); b.st = 0; b.e = null; } } if (!L.length && !big) return; if (!big) big = [0, 1, 2].map(k => flockOf(batGeo(k), 3)); for (const f of big) f.begin();
  const D = buff().def; for (const b of L) {
    b.born = Math.min(1, b.born + dt * 2.4); b.t -= dt; if (b.p.distanceTo(me.pos) > 70) b.p.copy(me.pos).setY(me.pos.y + 8); home(me, b, L, t2); let want = t2, sp = 9, face = me.ry;
    if (b.out > 0) { b.out -= dt; t2.set(me.pos.x + Math.sin(b.i * 2.1) * 1.6, me.pos.y + 6.9, me.pos.z + Math.cos(b.i * 2.1) * 1.6); if (Math.random() < dt * 9) spark(b.p.x + rnd(-.6, .6), b.p.y + .9, b.p.z + rnd(-.6, .6), { shape: 'star', color: GOLD, size: .6, life: .3 }); if (b.out <= 0) { b.hp = 1; sfx('bat', { v: .3, r: 1.2, at: b.p }); burst(b.p, 8, { shape: 'star', color: '#ffffff', size: .7, speed: 7, life: .4 }); } } else { b.hp = Math.min(1, b.hp + dt * .04);
      if (b.k === 0 && !S.talk && !me.dead) { const T = S.target; if (b.e && (b.e.dead || b.e.gone || b.e.rest || b.e.pos.distanceTo(me.pos) > 46)) { b.e = null; b.st = 0; } if (b.st === 0 && b.t < 0) { const near = foes().filter(x => x.pos.distanceTo(me.pos) - x.r < 34 && (x.st !== 'idle' || x === T && S.combat > 0)); b.e = T && near.includes(T) ? T : near.sort((x, y) => x.pos.distanceTo(me.pos) - y.pos.distanceTo(me.pos))[0] || null; if (b.e) b.st = 1; else b.t = .25; }
        if (b.st === 1 && b.e) { chest(b.e, t2); sp = 30; face = Math.atan2(t2.x - b.p.x, t2.z - b.p.z); if (b.p.distanceTo(t2) < b.e.r + 1.5) { bite(me, b, D); b.st = 2; b.t = .34; b.v.set(rnd(-14, 14), 13, rnd(-14, 14)); } } else if (b.st === 2) { sp = 5; if (b.e) { chest(b.e, t2); t2.y += 5; } if (b.t < 0) { b.st = 0; b.t = N.bats.every - .6 + rnd(-.1, .2); } } } }
    const d = t3.copy(want).sub(b.p), L_ = d.length(); d.multiplyScalar(Math.min(1, L_ / 2.5) * sp * (1 + L_ * .05) / (L_ || 1)); if (b.st !== 1) { d.x += me.vel.x * .9; d.z += me.vel.z * .9; } b.v.lerp(d, 1 - Math.exp(-(b.st === 1 ? 9 : b.st === 2 ? 1.6 : 5) * dt)); b.p.addScaledVector(b.v, dt); const f = h(b.p.x, b.p.z) + 1; if (b.p.y < f) b.p.y = f; b.ry = turn(b.ry, b.st === 1 ? face : me.ry, 9, dt); const s = (b.k === 0 ? .92 : .8) * (b.born < 1 ? Math.max(.05, 1 + Math.sin(b.born * 9) * .3 * (1 - b.born)) * ss(0, .5, b.born) : 1); place(big[b.k], b.p, b.ry, b.st === 1 ? .35 : .05, b.out > 0 ? Math.sin(S.t * 7) * .5 : Math.sin(S.t * 3 + b.seed) * .1, s);
    if (b.k === 2 && Math.random() < dt * 2.2) spark(b.p.x, b.p.y - .5, b.p.z, { shape: 'star', color: GOLD, size: .55, vy: -3, life: .6 }); if (b.k === 0 && b.st === 1 && Math.random() < dt * 22) spark(b.p, { shape: 'puff', color: BAT[0].wing, size: .7, end: .1, life: .25, alpha: .7 });
  } for (const f of big) f.end(); guardT = Math.max(0, guardT - dt);
}
function bite(me, b, def) {
  const e = b.e; hurt(e, me.atk * N.bats.hit, { from: b.p, kb: 1, kind: 'ally', color: BAT[0].c }); me.bites = (me.bites || 0) + 1; slash(b.p, b.ry, rnd(-.9, .9), 2.4, '#ffd0c4', .18, 2.4, Math.random() < .5, .3); burst(b.p, 4, { shape: 'star', color: '#ffffff', size: .7, speed: 9, life: .3 }); sfx('bat', { v: .16, r: rnd(1.2, 1.6), at: b.p }); sfx('punch', { v: .2, r: 1.6, at: b.p });
  if (!e.T.still && !(e.dizzy > 0) && !(e.para > 0) && Math.random() < .3) { b.hp -= (15 + 2.5 * e.lvl) * e.T.dmg * .8 * (1 - def) / (me.max * N.bats.hp); if (b.hp <= 0) { b.hp = 0; b.out = N.bats.out; b.st = 0; b.e = null; burst(b.p, 9, { shape: 'puff', color: '#ffffff', size: 1, end: .2, speed: 7, life: .4 }); sfx('sadhorn', { v: .12, r: 2, at: b.p }); } } // enemies hit back; a bat that is knocked out rests over her head and comes back
}
// a hit on her: the protectors flash and take part of it
function guard(me) { if (guardT > 0) return; guardT = .3; for (const b of flockOn()) if (b.k === 1) { spark(b.p, { shape: 'ring', color: '#9fd8ff', size: 1.4, end: 3, life: .3 }); } wave(tmp.copy(me.pos).setY(me.pos.y + .2), 5, '#5fb8ff', .35, 2); sfx('clang', { v: .2, r: 1.7 }); }
const pc = v => Math.round(v * 100);
function drawChip() { // how many of each, and what they give, under the health bar
  if (!chip) { chip = document.createElement('div'); chip.id = 'flock'; document.getElementById('hud')?.append(chip); } const L = S.screen === 'play' ? flockOn() : [], b = buff(), key = L.map(q => q.k + (q.out > 0 ? 'x' : '')).join() + pc(b.def) + document.documentElement.lang; if (chip.key === key) return; chip.key = key; chip.hidden = !L.length; document.body.classList.toggle('flock', L.length > 0); if (!L.length) return;
  chip.innerHTML = [0, 1, 2].map(k => `<span style="--c:${BAT[k].c}" class="${L.some(q => q.k === k && q.out > 0) ? 'ko' : ''}">${ic(batIcon(24, 27, 1.05, k))}<b>${count(L, k)}</b></span>`).join('') + `<small>${tt('ป้องกัน', 'DEF')} +${pc(b.def)}% · ${tt('แรง', 'DMG')} +${pc(b.dmg)}% · ${tt('คูลดาวน์', 'CD')} -${pc(b.cd)}%</small>`;
}
export function update(dt) { const me = S.me; for (let i = fly.length - 1; i >= 0; i--) if (fly[i].step(dt) === true) { fly[i].end?.(); fly.splice(i, 1); } moveFlurry(dt); moveFlock(dt, me); }
// the bats themselves are never thrown away here: they only hide while she is not the one playing
export function clear() { for (const f of fly) f.end?.(); fly.length = 0; flurry.length = 0; for (const f of [small, ...(big || [])]) if (f) { f.begin(); f.end(); } shown = null; flocks.stage.length = 0; if (S.screen !== 'play' || !S.arena) flocks.arena.length = 0; if (chip) { chip.hidden = true; chip.key = ''; } document.body.classList.remove('flock'); }

// ---- icons in the same style as the others' ----
const ic = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`, K = 'stroke="#1a1226"';
const kat = (x, y, r, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-2.400 2C-3-10-4.500-20-8.500-30c5 5 9.500 17 11 32z" fill="#eef3fb" ${K} stroke-width="2" stroke-linejoin="round"/><path d="M-.6 1C-1-9-3-18-6-25" fill="none" stroke="#aebad0" stroke-width="1.400"/><ellipse cx="0" cy="3" rx="6.500" ry="2.300" fill="#ffd23f" ${K} stroke-width="1.800"/><path d="M-2.200 5h4.600l1 13h-5z" fill="#ff6f61" ${K} stroke-width="1.800"/><path d="M-1.600 8l4 3m-4 1l4.200 3" stroke="#fff" stroke-width="1.300"/></g>`;
const FUR = [['#b8455c', '#7a2f45'], ['#4f86d8', '#2f4f8f'], ['#e0a32e', '#9a6a1e'], ['#7355b8', '#3d2d63']];
const batIcon = (x, y, s, k = 3) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-3-3C-8-12-15-12-21-9c3 2 4 5 4 9 3-2 5-1 7 2 2-2 4-2 7 0M3-3C8-12 15-12 21-9c-3 2-4 5-4 9-3-2-5-1-7 2-2-2-4-2-7 0" fill="${FUR[k][0]}" ${K} stroke-width="1.800" stroke-linejoin="round"/><path d="M-6-6l-1-8 5 4h4l5-4-1 8c2 6 0 14-6 14S-8 0-6-6z" fill="${FUR[k][1]}" ${K} stroke-width="1.800" stroke-linejoin="round"/><circle cx="-2.600" cy="-2.500" r="2.100" fill="#fff"/><circle cx="2.600" cy="-2.500" r="2.100" fill="#fff"/><circle cx="-2.300" cy="-2.300" r="1" fill="#1a1226"/><circle cx="2.300" cy="-2.300" r="1" fill="#1a1226"/><path d="M-1.800 2l.7 2 1.100-1.500L1.100 4l.7-2" fill="#fff" ${K} stroke-width=".8"/></g>`;
export default {
  id: 'jai', ready: true, model: 'jai', color: CORAL, voice: 'jai', reach: 17, name: { th: 'ใจใจ', en: 'Jaijai' }, tip: ['ยกของใกล้ตัวทุ่มใส่ศัตรู', 'smash the nearest item on an enemy'], role: { th: 'คาตานะกับฝูงค้างคาว', en: 'Katana, mind power and bats' },
  about: { th: 'ชอบถ่ายคลิป ยกของได้โดยไม่ต้องจับ และมีค้างคาวเป็นแก๊งส่วนตัว', en: 'Always filming, lifts things without touching them, and has her own gang of bats.' },
  hp: lv => 210 + 31 * lv, atk: lv => 20 + 4 * lv, atkTime: N.atkTime, basic, update, clear, draw: drawChip, buff, guard, flutterN: () => flurry.length,
  load: theme,
  gear(me) { const k = me.skin === 'sport' ? 'sport' : 'base', s = katana(k), w = elytra(), c = saya(k); s.rotation.y = PI / 2; me.actor.wp.add(s); me.actor.back.add(w); c.position.set(-.52, .12, .1); c.rotation.set(1.15, .15, -.28); me.actor.N[2].add(c); me.elytra = w; me.extra = [c]; return { sword: s }; },
  m1: { name: { th: 'คาตานะสามจังหวะ', en: 'Katana slash' }, icon: ic(`<path d="M5 33C9 16 24 6 43 8 29 11 17 19 12 37z" fill="${CORAL}" opacity=".85"/>` + kat(27, 29, 38, 1.02)), desc: { th: 'คอมโบ 3 ท่า: ชักดาบฟัน ฟันสวน แล้วพุ่งผ่านศัตรู แผลจะเปิดหลังจากนั้นแป๊บเดียว (ทำลายโล่ได้) กลางอากาศหมุนฟันรอบตัว', en: 'A 3-hit combo: a draw cut, a back cut, then a dash straight through the enemy. The cuts open a moment later and break shields. In mid-air she spins and cuts everything around her.' } },
  skills: [
    { id: 's1', need: true, name: { th: 'เทเลสแมช', en: 'Tele-smash' }, cd: N.smash.cd, lv: N.smash.lv, range: N.smash.range, cast: tele, icon: ic(`<ellipse cx="24" cy="38" rx="17" ry="5.500" fill="#ffd23f" ${K} stroke-width="2"/><path d="M13 5l3 9M24 2v10M35 5l-3 9" stroke="#ff7a6b" stroke-width="3.200" stroke-linecap="round"/><g transform="rotate(-14 24 23)"><path d="M12 14h24v18H12z" fill="#e0b27a" ${K} stroke-width="2.200" stroke-linejoin="round"/><path d="M12 14h24v5H12zM12 27h24v5H12z" fill="#c98a4b" ${K} stroke-width="1.700"/><path d="M15 27l18-8" stroke="#9a6234" stroke-width="3"/></g><path d="M5 36l4-3M43 36l-4-3" ${K} stroke-width="2.400" stroke-linecap="round"/>`), desc: { th: `ใช้พลังจิตยกของชิ้นที่ใกล้ที่สุดทุ่มใส่ศัตรู มึน ${N.smash.stun[0]}-${N.smash.stun[1]} วินาที ของยิ่งหนักยิ่งแรงและมึนนาน ทำลายโล่ได้ ของที่ใช้ไปจะกลับมาใน 10 วินาที ถ้าไม่มีของแถวนั้นจะงัดหินขึ้นจากพื้น`, en: `Lifts the nearest item with her mind and smashes it on the enemy, stunning it for ${N.smash.stun[0]} to ${N.smash.stun[1]} seconds. Heavier items hit harder and stun longer, and they break shields. The item is back after 10 seconds. With nothing around, she pulls a rock out of the ground.` } },
    { id: 's2', need: true, show: 1.8, name: { th: 'ฝูงค้างคาว', en: 'Bat flutter' }, cd: N.flutter.cd, lv: N.flutter.lv, range: N.flutter.range, cast: flutter, icon: ic(batIcon(15, 14, .62) + batIcon(35, 18, .72) + batIcon(20, 34, .92) + `<path d="M36 34l6 4M33 39l5 4" stroke="#b18cff" stroke-width="3" stroke-linecap="round"/>`), desc: { th: `เรียกค้างคาว ${N.flutter.bats[0]}-${N.flutter.bats[1]} ตัวพุ่งชนศัตรูทีละตัว แต่ละตัวแรงนิดหน่อย ถ้าศัตรูล้มแล้ว ตัวที่เหลือจะไปหาตัวถัดไป`, en: `Sends ${N.flutter.bats[0]} to ${N.flutter.bats[1]} bats into the enemy, each dealing a little damage. If it falls, the rest go for the next one.` } },
    { id: 's3', no: full, show: 6.5, name: { th: 'เรียกค้างคาว', en: 'Bat summon' }, cd: N.bats.cd, lv: N.bats.lv, range: 46, cast: call, icon: ic(batIcon(12, 33, .66, 0) + batIcon(36, 33, .66, 1) + batIcon(24, 17, .98, 2)), desc: { th: `เรียกค้างคาวมาอยู่ข้างตัวทีละตัว อยู่ยาวจนกว่าจะออกจากเกม มาวนกันตามลำดับ: นักสู้ช่วยตี ผู้พิทักษ์เพิ่มป้องกันให้ใจใจและฝูง (รวมสูงสุด ${pc(N.bats.def)}%) บัฟเพิ่มดาเมจสูงสุด ${pc(N.bats.dmg)}% และลดคูลดาวน์สูงสุด ${pc(N.bats.cool)}% มีได้มากสุด ${N.bats.max} ตัว`, en: `Calls one bat that stays by her side until you leave the game. They come in turn: an attack bat that fights, a defense bat that protects her and the flock (up to ${pc(N.bats.def)}% together), and a buffer bat that adds damage (up to ${pc(N.bats.dmg)}%) and shortens cooldowns (up to ${pc(N.bats.cool)}%). Up to ${N.bats.max} bats.` } }
  ]
};
