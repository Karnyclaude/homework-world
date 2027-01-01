// Alex: green bolts (M1), Doom laser, Doom dance, Doom! Fire!
import { G } from '../gfx.js';
import { V, sph, Bag } from '../shape.js';
import { P } from '../rig.js';
import { S } from '../state.js';
import { elytra } from './gear.js';
import { ic, K, Later, Shots, near, face, flat, legs, live, ray, target, yawTo, flip, closest } from './kit.js';
import { spark, burst, dust, mark, wave, pillar, num, shake, stop, flash, light, dark } from '../fx.js';
import { floor, h } from '../world.js';
import { hurt, foes, chest, scare, groove } from '../enemies.js';
import { sfx, say } from '../audio.js';
import { cl, mix, eo, PI, TAU, rnd, pick, tt, turn } from '../util.js';
const GO = '#ffd24a', INKS = { base: ['#4dff62', '#12b53f', '#dcffe2', '#8dff9a', '#7dff4d', '#b6ff5a', '#c8ffd0', '#b8ffc4'], blue: ['#45b4ff', '#1d5fe0', '#dff2ff', '#8ad2ff', '#5fd6ff', '#9ad8ff', '#cfe9ff', '#b9e0ff'] };
// the blue skin: everything that is green turns blue
let [GR, DG, PA, LT, F1, F2, FL, FM] = INKS.base, COL = [GR, PA, LT, DG], bolts = null; const theme = me => { const b = me?.skin === 'blue'; [GR, DG, PA, LT, F1, F2, FL, FM] = INKS[b ? 'blue' : 'base']; COL = [GR, PA, LT, DG]; bolts = b ? boltsB : boltsA; };
// ---- the numbers (easy to tune). Damage is a multiple of the attack stat ----
export const N = {
  atkTime: .44, reach: 24, m1: { hit: 1.05, big: 1.85, splash: .8, radius: 4, speed: 74 },
  laser: { tick: .62, every: .11, ticks: 14, len: 48, wide: 1.7, cd: 10, lv: 0 },
  dance: { cut: .5, miss: .5, time: 10, radius: 28, show: 2.9, cd: 20, lv: 25 },
  fire: { times: 3, every: .7, radius: 13, time: 12, cd: 60, lv: 50 } // three times a basic attack, every 0.7 seconds
};
const later = Later(), boltGeo = c => () => { const b = new Bag(); b.add(sph(.34, 0, 0, 0, 1, 1, 3, 10, 8), c, 3); b.add(sph(.2, 0, 0, .3, 1, 1, 3.2, 8, 6), '#ffffff', 3); return b.geo(); }, boltsA = Shots(boltGeo(INKS.base[0]), 30), boltsB = Shots(boltGeo(INKS.blue[0]), 30), tmp = V(), t2 = V(), t3 = V();
const palm = (me, s) => me.actor.at(s < 0 ? 5 : 8, 0, -.05, .35);
const zap = (p, n = 7, s = 12) => { burst(p, n, { shape: 'streak', colors: COL, size: 1, speed: s * 1.5, life: .2 }); burst(p, n, { shape: 'dot', colors: COL, size: .8, speed: s, life: .4 }); };

// ---- M1: a bolt from the right hand, one from the left, and a big one from both ----
const right = { hr: [.24, 1.72, 1.5], gr: 'open', rr: [1.35, 0, 0], hl: [-.62, .7, .1], lean: [.1, .38, 0], head: [0, -.3, 0], fl: [-.42, 0, .5], fr: [.42, 0, -.5], hip: -.18 }, charge = { hr: [.85, 1.4, -.35], hl: [-.5, 1.2, .8], gr: 'open', gl: 'open', lean: [-.02, -.45, 0], head: [0, .35, 0], fl: [-.42, 0, .3], fr: [.42, 0, -.4], hip: -.12 };
export function basic(me) {
  const c = me.charge, pw = me.atk * (.25 + .75 * c * c), t = target(me); me.charge = 0; if (S.t - (me.lastAtk || -9) > 1.4) me.combo = 2; me.lastAtk = S.t; const n = me.combo = (me.combo + 1) % 3, big = n === 2; let done = 0; if (t) face(me, t); if (c > .9 && Math.random() < .16) say(['a1', 'a2', 'a3'][n], .6);
  const p0 = big ? P.inhale : n ? flip(charge) : charge, p1 = big ? P.cast : n ? flip(right) : right;
  return { name: 'atk', dur: big ? .5 : .32, cancel: .26, walk: .7, step(dt, k) {
    if (t) face(me, t, dt, 20); me.pose = legs(me, k < (big ? .16 : .07) ? p0 : p1, dt); me.poseRate = 54; me.actor.ex = 'grit'; const sd = n ? -1 : 1; if (k < .16 && big) spark(palm(me, k * 40 % 2 < 1 ? 1 : -1), { shape: 'dot', color: GR, size: 1.2, end: .2, life: .12 }); if (done || k < (big ? .17 : .08)) return; done = 1;
    const o = big ? palm(me, 1).add(palm(me, -1)).multiplyScalar(.5) : palm(me, sd), v = t ? chest(t, V()).sub(o).normalize() : V(Math.sin(me.ry), 0, Math.cos(me.ry)); v.multiplyScalar(N.m1.speed); zap(o, big ? 9 : 4, 9); sfx('laser', { v: big ? .5 : .32, r: big ? .8 : rnd(1.35, 1.55) }); if (big) shake(.2);
    bolts.add({ p: o, v, r: big ? 1.1 : .5, s: big ? 2.3 : 1.15, life: .55, e: t, home: t ? 4 : 0, hit: e => { hurt(e, pw * (big ? N.m1.big : N.m1.hit), { from: me.pos, kb: big ? 14 : 3, kind: big ? 'mace' : 'sword', smash: big, big, color: GR }); if (big) near(e.pos, N.m1.radius, q => { if (q !== e) hurt(q, pw * N.m1.splash, { from: e.pos, kb: 8, kind: 'splash' }); }); return 0; }, off: s => { zap(s.p, big ? 10 : 4, big ? 15 : 9); if (big) wave(t2.copy(s.p).setY(floor(s.p.x, s.p.z, s.p.y) + .1), 5, GR, .35); sfx('impact', { v: big ? .45 : .22, r: big ? 1 : 1.5, at: s.p }); }, fx: s => { if (Math.random() < .8) spark(s.p, { shape: 'dot', color: pick(COL), size: big ? 1.5 : .7, end: .1, life: .2 }); } }); } };
}

// ---- 1: Doom laser. Both hands, one long green beam; he can turn it slowly ----
function laser(me, e) {
  const L = N.laser, R = [ray(DG, GR), ray(GR, '#ffffff')], orb = V(), far = V(); let n = 0, on = 0; say(Math.random() < .55 ? 's1' : 's1b'); sfx('powerup', { v: .4, r: 1.5 }); for (const r of R) { G.scene.add(r); r.visible = false; }
  const T = .42, D = L.ticks * L.every;
  return { name: 'laser', dur: T + D + .22, slow: .22, noTurn: true, end() { for (const r of R) G.scene.remove(r); dark(0); }, step(dt, k) {
    const t = live(e) ? e : e = live(S.target) ? S.target : closest(me.pos, L.len) || null; if (t) me.ry = turn(me.ry, yawTo(me.pos, t.pos), k < T ? 16 : 3.2, dt); const s = Math.sin(me.ry), c = Math.cos(me.ry); orb.copy(palm(me, 1)).add(palm(me, -1)).multiplyScalar(.5); orb.x += s * .7; orb.z += c * .7; light(0, orb, GR, k < T ? 4 + k * 14 : 13);
    if (k < T) { me.pose = legs(me, { ...P.inhale, hl: [-.3, .9, -.2], hr: [.75, .9, -.35], lean: [-.12, -.5, 0], head: [0, .45, 0] }, dt); me.poseRate = 24; me.actor.ex = 'grin'; for (let i = 0; i < 3; i++) { const a = rnd(TAU), y = rnd(-1, 1), r = rnd(2, 5); spark(orb.x + Math.cos(a) * r, orb.y + y * r, orb.z + Math.sin(a) * r, { shape: 'dot', color: pick(COL), size: .8, end: .2, vx: -Math.cos(a) * r * 4, vy: -y * r * 4, vz: -Math.sin(a) * r * 4, life: .24 }); } return; }
    if (!on) { on = 1; sfx('laser', { v: .7, r: .6 }); sfx('boom', { v: .35, r: 1.6 }); flash(FL, .3); shake(.5); wave(t2.copy(me.pos).setY(me.pos.y + .1), 7, GR, .4); } const u = k - T, open = Math.min(eo(u / .1), 1) * (1 - cl((u - D) / .18)), w = L.wide * open * (1 + Math.sin(u * 70) * .08), dy = t ? cl((chest(t, t2).y - orb.y) / Math.max(4, flat(t.pos, me.pos)), -.7, .7) : 0, len = L.len * Math.min(1, u / .1); far.set(orb.x + s * len, orb.y + dy * len, orb.z + c * len);
    me.pose = legs(me, { ...P.cast, lean: [.16, 0, 0] }, dt); me.poseRate = 40; me.actor.ex = 'shout'; for (const r of R) r.visible = open > .02; R[0].set(orb, far, Math.max(.01, w)); R[1].set(orb, far, Math.max(.01, w * .55)); shake(.1); for (let i = 0; i < 3; i++) { const z = rnd(len), a = rnd(TAU); spark(orb.x + s * z + Math.cos(a) * w * c, orb.y + dy * z + Math.sin(a) * w, orb.z + c * z - Math.cos(a) * w * s, { shape: i ? 'streak' : 'dot', color: pick(COL), size: rnd(.8, 1.5), vx: s * 30 + rnd(-6, 6), vy: rnd(-5, 7), vz: c * 30 + rnd(-6, 6), life: .28 }); } if (t) spark(chest(t, t2), { shape: 'star', color: PA, size: 2, end: .3, life: .14 });
    while (n < L.ticks && u > n * L.every) { n++; const last = n === L.ticks; if (n % 2) sfx('laser', { v: .22, r: 1 + n * .03 }); for (const q of foes()) { const dx = q.pos.x - me.pos.x, dz = q.pos.z - me.pos.z, f = dx * s + dz * c, side = Math.abs(dx * c - dz * s) - q.r; if (f < -1 || f > L.len || side > L.wide + .8 || Math.abs(q.pos.y + q.hgt * .5 - (orb.y + dy * f)) > q.hgt * .6 + 3.5) continue; hurt(q, me.atk * L.tick * (last ? 2.4 : 1), { from: me.pos, kb: last ? 22 : 1, kind: 'mace', smash: last, big: last }); zap(chest(q, t3), last ? 8 : 2, 10); } } } };
}

// ---- 2: Doom dance. Everybody around has to dance along: half of their hits miss, and they are half as strong ----
const A = { hl: [-.95, 2.35, .25], gl: 'open', hr: [.62, .62, .32], lean: [0, .3, .2], head: [-.05, -.15, -.16], fl: [-.5, 0, .1], fr: [.36, 0, -.05], hip: -.2, w: [0, 0, 0] }, B = { hl: [-.26, 1.25, .95], hr: [.3, 1.62, .8], lean: [.12, .28, .06], head: [.1, -.2, .1], fl: [-.42, .3, .35], fr: [.36, 0, -.1], hip: -.24 }, C = { hr: [.85, 2.75, .35], gr: 'point', hl: [-.68, .6, .2], lean: [-.12, -.25, -.16], head: [-.25, 0, .1], fl: [-.42, 0, 0], fr: [.85, .32, .3], hip: -.16 };
const STEPS = [A, flip(A), A, flip(A), B, flip(B), C, flip(C)], TUNE = [1, 1.19, 1.5, 1.33, 1, 1.78, 1.5, 2];
function dance(me) {
  const D = N.dance, beat = D.show / 8.4; let b = -1, m = mark('zone', me.pos.x, me.pos.z, D.radius, { color: GR, y: me.pos.y, alpha: .6 }), seen = 0; say(Math.random() < .55 ? 's2' : 's2b');
  return { name: 'dance', dur: D.show, slow: .3, noTurn: true, end() { m.off(); me.spin = 0; }, step(dt, k) {
    const i = Math.min(8, Math.floor(k / beat)), u = k / beat - i; m.move(me.pos.x, me.pos.z, me.pos.y); if (m.d) m.d.u.k.value = .35 + .5 * (1 - u); me.pose = i > 7 ? { ...P.roar, gl: 'open', gr: 'open' } : { ...STEPS[i], hip: (STEPS[i].hip || 0) - .14 * Math.sin(u * PI), sq: .05 * Math.sin(u * PI) }; me.poseRate = 20; me.actor.ex = 'grin'; me.spin = i === 5 ? eo(u) * TAU : 0;
    if (i !== b) { b = i; sfx('kick', { v: .5, r: i % 2 ? 1.25 : .8 }); if (i < 8) { sfx('chime', { v: .35, r: TUNE[i] * .8 }); sfx('blip', { v: .2, r: TUNE[i] }); } wave(t2.copy(me.pos).setY(me.pos.y + .1), i % 2 ? 9 : 14, i % 2 ? PA : GR, .4, 1); for (let j = 0; j < 8; j++) { const a = j / 8 * TAU + i; spark(me.pos.x + Math.cos(a) * 3, me.pos.y + 1, me.pos.z + Math.sin(a) * 3, { shape: 'star', color: pick([GR, PA, GO]), size: 1.1, vx: Math.cos(a) * 9, vy: 9, vz: Math.sin(a) * 9, grav: 16, life: .6 }); }
      if (!seen) { seen = 1; num(tmp.copy(me.pos).setY(me.pos.y + 8), 'DOOM DANCE', 'crit big'); } near(me.pos, D.radius, q => { const first = !(q.missT > 0); if (scare(q, D.time, D.cut)) { groove(q, D.time, D.miss); if (first) { num(chest(q, tmp).add(t3.set(0, q.hgt * .5 + 1, 0)), tt('ต้องเต้นตาม! −50%', 'Has to dance! −50%'), 'block'); burst(chest(q, tmp), 6, { shape: 'star', colors: [GR, GO], size: .9, speed: 9, life: .5 }); } } }, 16); } } };
}

// ---- 3: Doom! Fire! A ring of green fire goes with him ----
const fireIcon = `<path d="M24 3c3 8 13 12 13 25a13 13 0 01-26 0c0-6 3-9 5-13 1 4 3 5 4 5 1-6 0-11 4-17z" fill="${DG}" ${K} stroke-width="2.400" stroke-linejoin="round"/><path d="M24 20c2 4 7 7 7 12a7 7 0 01-14 0c0-5 5-7 7-12z" fill="#c9ffd2" ${K} stroke-width="1.800"/>`;
const flames = (x, y, z, s = 1) => spark(x, y + .8, z, { shape: 'flame', color: pick([GR, GR, F1, F2]), size: rnd(1.3, 2.4) * s, end: .25, vy: rnd(5, 11) * s, rot: rnd(-.25, .25), life: rnd(.35, .65) });
function fire(me) {
  const F = N.fire; let on = 0; say(Math.random() < .55 ? 's3' : 's3b'); sfx('powerup', { v: .5, r: .8 });
  return { name: 'fire', dur: 1.05, slow: 0, inv: true, noTurn: true, step(dt, k) {
    me.pose = k < .5 ? { ...P.raise, hip: -.1 } : P.roar; me.poseRate = 22; me.actor.ex = 'shout'; for (let i = 0; i < 3; i++) { const a = rnd(TAU), r = 2 + k * 6; flames(me.pos.x + Math.cos(a) * r, me.pos.y + .3, me.pos.z + Math.sin(a) * r); } if (on || k < .5) return; on = 1; const show = S.screen !== 'play'; let tick = 0, m = null, a0 = 0;
    num(tmp.copy(me.pos).setY(me.pos.y + 8), 'DOOM! FIRE!', 'crit big'); pillar(me.pos, 4, 26, GR, .7); wave(me.pos, F.radius + 3, '#ffffff', .45, 1); wave(me.pos, F.radius, GR, .6, 1); flash(FM, .45); shake(.8); stop(.05); sfx('boom', { v: .7 }); sfx('spray', { v: .5, r: .6 }); dust(me.pos, 18, 2, { speed: 20, size: 1.8 });
    me.setMode({ id: 'fire', stack: true, name: { th: 'DOOM! FIRE!', en: 'DOOM! FIRE!' }, icon: ic(fireIcon.replace(INKS.base[1], DG).replace('#c9ffd2', PA)), color: GR, glow: GR, dur: F.time, step(d, q) {
      if (show && this.t > 3.2) { q.endMode(); return; } if (!m || !m.d) m = mark('zone', q.pos.x, q.pos.z, F.radius, { color: GR, alpha: .7 }); const g = floor(q.pos.x, q.pos.z, q.pos.y + 1); m.move(q.pos.x, q.pos.z, g); if (m.d) m.d.u.k.value = .35 + .25 * Math.sin(this.t * 9); light(0, t2.set(q.pos.x, q.pos.y + 2, q.pos.z), GR, 15 + Math.sin(this.t * 13) * 2); a0 += d * 3.4; for (let i = 0; i < 4; i++) { const a = a0 + i / 4 * TAU + rnd(-.3, .3), R = F.radius * rnd(.9, 1), x = q.pos.x + Math.cos(a) * R, z = q.pos.z + Math.sin(a) * R; flames(x, h(x, z) + .3, z, 1.15); }
      tick -= d; if (tick > 0) return; tick += F.every; let any = 0; near(q.pos, F.radius, e => { any = 1; hurt(e, q.atk * N.m1.hit * F.times, { from: q.pos, kb: 2, kind: 'mace', big: true, color: GR }); const c = chest(e, tmp); for (let i = 0; i < 6; i++) flames(c.x + rnd(-1, 1) * e.r, e.pos.y + rnd(0, e.hgt * .6), c.z + rnd(-1, 1) * e.r, 1.1); burst(c, 4, { shape: 'star', colors: [PA, GR], size: 1, speed: 12, life: .35 }); }, 12); wave(t2.set(q.pos.x, g + .1, q.pos.z), F.radius, any ? PA : GR, .5, 2); sfx('spray', { v: any ? .4 : .2, r: .8 }); if (any) { sfx('boom', { v: .25, r: 1.7 }); shake(.15); } }, end(q) { m?.off(); dark(0); wave(q.pos, F.radius, GR, .4, 4); } }); } };
}
export function update(dt) { later.update(dt); boltsA.update(dt); boltsB.update(dt); }
export function clear() { later.clear(); boltsA.clear(); boltsB.clear(); dark(0); }
void mix; theme();
export default {
  id: 'alex', ready: true, ticket: true, model: 'alexd', color: '#4fe06a', voice: 'alex', reach: N.reach, bare: true, name: { th: 'อเล็กซ์', en: 'Alex' }, tip: ['เปิด Doom! Fire! แล้วเดินเข้าไปกลางวง', 'turn on Doom! Fire! and walk right into the crowd'], role: { th: 'ผู้ครองเลเซอร์เขียว', en: 'Lord of the green laser' },
  about: { th: 'เกราะเหล็ก ผ้าคลุมเขียว ยิงเลเซอร์จากมือ เต้นจนศัตรูตีไม่โดน แล้วจุดไฟเขียวรอบตัว', en: 'Steel armour, a green cape, lasers from both hands. He dances until the enemies miss, then sets everything around him on green fire.' },
  hp: lv => 225 + 33 * lv, atk: lv => 21 + 4.15 * lv, atkTime: N.atkTime, basic, update, clear, load: theme, rest: { hl: [-.62, .55, .2], hr: [.62, .55, .2] },
  gear(me) { const w = elytra('base'); me.actor.back.add(w); me.elytra = w; return { sword: { visible: true } }; },
  m1: { name: { th: 'ลำแสงเขียว', en: 'Green bolts' }, icon: ic(`<path d="M5 32L30 19" stroke="${DG}" stroke-width="11" stroke-linecap="round"/><path d="M5 32L30 19" stroke="${PA}" stroke-width="4.500" stroke-linecap="round"/><path d="M33 6l2.600 6.400 6.900.5-5.300 4.500 1.700 6.700-5.900-3.600-5.900 3.600 1.700-6.700-5.300-4.500 6.900-.5z" fill="${GR}" ${K} stroke-width="2" stroke-linejoin="round"/>`), desc: { th: 'ยิงลำแสงจากมือขวา มือซ้าย แล้วปิดด้วยลูกใหญ่จากสองมือที่ระเบิดโดนรอบๆ และทำลายโล่', en: 'A bolt from the right hand, one from the left, then a big one from both hands that hits everyone near it and breaks shields.' } },
  skills: [
    { id: 's1', name: { th: 'ดูมเลเซอร์', en: 'Doom laser' }, cd: N.laser.cd, lv: N.laser.lv, range: N.laser.len - 4, cast: laser, icon: ic(`<path d="M3 24h30" stroke="${DG}" stroke-width="17" stroke-linecap="round"/><path d="M3 24h30" stroke="${GR}" stroke-width="10" stroke-linecap="round"/><path d="M3 24h30" stroke="#fff" stroke-width="4" stroke-linecap="round"/><circle cx="36" cy="24" r="8.500" fill="${PA}" ${K} stroke-width="2.200"/><path d="M36 9v5M36 34v5M46 24h-4" stroke="${GR}" stroke-width="3" stroke-linecap="round"/>`), desc: { th: `ยิงลำแสงเขียวเส้นใหญ่ใส่ทุกตัวในแนวเดียวกัน ${N.laser.ticks} ครั้งติด ครั้งสุดท้ายแรงสุดและทำลายโล่`, en: `Fires one huge green beam that hits everyone in the line ${N.laser.ticks} times. The last hit is the strongest and breaks shields.` } },
    { id: 's2', name: { th: 'ดูมแดนซ์', en: 'Doom dance' }, cd: N.dance.cd, lv: N.dance.lv, range: 0, cast: dance, icon: ic(`<path d="M17 45l4-12-2-9 9 0 1 9 7 11" fill="none" stroke="#1a1226" stroke-width="7.500" stroke-linecap="round" stroke-linejoin="round"/><path d="M17 45l4-12-2-9 9 0 1 9 7 11" fill="none" stroke="#8d9bb0" stroke-width="3.800" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 24L8 12M28 24l10 2 4-8" fill="none" stroke="#1a1226" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 24L8 12M28 24l10 2 4-8" fill="none" stroke="${GR}" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/><circle cx="24" cy="13" r="6.500" fill="#ffd9b8" ${K} stroke-width="2.200"/>`), desc: { th: `เต้นจนศัตรูรอบตัวต้องเต้นตาม ${N.dance.time} วินาที: ตีพลาด 50% เลือดและดาเมจลด 50%`, en: `Dances until every enemy around has to dance along for ${N.dance.time} seconds: half of their attacks miss, and they have 50% less health and damage.` } },
    { id: 's3', show: 3.6, name: { th: 'ดูม! ไฟเออร์!', en: 'Doom! Fire!' }, cd: N.fire.cd, lv: N.fire.lv, range: 0, cast: fire, icon: ic(fireIcon), desc: { th: `วงไฟเขียวตามตัวไป ${N.fire.time} วินาที ศัตรูทุกตัวในวงโดนแรง 3 เท่าของท่าตีธรรมดาทุก 0.7 วินาที`, en: `A ring of green fire goes with him for ${N.fire.time} seconds. Every enemy inside takes 3x his basic attack every 0.7 seconds.` } }
  ]
};
