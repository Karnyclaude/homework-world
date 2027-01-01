// ปั้น (Pun): a box cutter as tall as he is (M1), Cutter cut, This guy, Ok bro
import * as THREE from '../lib/three.module.min.js';
import { G } from '../gfx.js';
import { V } from '../shape.js';
import { P, keys, walk } from '../rig.js';
import { S } from '../state.js';
import { elytra } from './gear.js';
import { cutter } from './gear3.js';
import { ic, K, Later, near, face, flat, live, target, yawTo } from './kit.js';
import { spark, burst, dust, mark, wave, slash, trail, pillar, num, shake, stop, flash } from '../fx.js';
import { floor } from '../world.js';
import { hurt, foes, chest, hold, stun, finish, health } from '../enemies.js';
import { summon, updateAllies, clearAllies, drawAllies, leave } from '../allies.js';
import { sfx, say } from '../audio.js';
import { cl, mix, eo, back, PI, TAU, rnd, pick, tt, turn } from '../util.js';
const WH = '#ffffff', ST = '#dbe8fa', YE = '#ffe27a';
// the small cutter: another colour, and the two who come to help carry one as well
let OR = '#ff9f45', COL = [WH, ST, OR, YE], small = false; const theme = me => { small = me?.skin === 'mini'; OR = small ? '#ffc53a' : '#ff9f45'; COL = [WH, ST, OR, YE]; };
// ---- the numbers (easy to tune). Damage is a multiple of the attack stat ----
export const N = {
  atkTime: .7, reach: 8.6, m1: [1.25, 1.25, 2.1],
  cut: { hit: 2.1, last: 3.2, radius: 9.5, dash: 26, turns: 3, cd: 12, lv: 0, range: 34 },
  guy: { n: 2, time: 15, cd: 30, lv: 25 },
  bro: { radius: 24, boss: 14, cd: 50, lv: 50 } // boss: what bosses and elites take, in attacks
};
const later = Later(), tmp = V(), t2 = V();
const snap = p => { burst(p, 5, { shape: 'pixel', colors: [ST, WH], size: .5, speed: 12, grav: 26, life: .6 }); };
// two hands on the handle, the blade far out
const two = { gl: 'fist' }, W0 = { ...P.wind, ...two, hl: [.5, 1.2, .2], hr: [.95, 1.3, -.45] }, S1 = { ...P.slashA, ...two, hl: [-.5, .95, 1.1] }, S2 = { ...P.slashB, ...two, hl: [.55, 1.35, .75] }, UP = { ...P.up, hl: [.2, 2.45, .6] }, DN = { ...P.down };

// ---- M1: two wide cuts, then one straight down that breaks shields ----
export function basic(me) {
  const c = me.charge, pw = me.atk * (.22 + .78 * c * c), t = S.target, air = me.state === 'air' && me.vel.y < 0; me.charge = 0; me.combo = ((me.combo || 0) + 1) % 3; const n = air ? 2 : me.combo, down = n === 2, near_ = live(t) && flat(t.pos, me.pos) < 18; if (near_) face(me, t); const d = near_ ? flat(t.pos, me.pos) - t.r : 99, lunge = d < 16 && d > 4.5 ? Math.min(1, (d - 4) / 8) * 44 : 5; let done = 0; sfx('slash', { v: .5, r: down ? .7 : rnd(.78, .9) }); if (c > .9 && Math.random() < .22) say(['a1', 'a2', 'a3'][n], .6);
  const KEY = down ? [[0, UP], [.12, UP], [.2, DN], [.42, DN], [.56, P.ready]] : n ? [[0, S1], [.07, S1], [.18, S2], [.36, S2], [.54, P.ready]] : [[0, W0], [.08, W0], [.19, S1], [.37, S1], [.54, P.ready]];
  return { name: 'atk', dur: .54, cancel: .34, step(dt, k) {
    if (k < .18) { me.vel.x = Math.sin(me.ry) * lunge; me.vel.z = Math.cos(me.ry) * lunge; } else { me.vel.x *= .8; me.vel.z *= .8; } me.pose = keys(KEY, k); me.poseRate = 60; me.actor.ex = 'grit'; if (done || k < .13) return; done = 1; const o = me.actor.at(1, 0, .6, .2); slash(o, me.ry, down ? PI / 2 : n ? -.2 : .22, 8.2, c > .9 ? ST : '#aab3cc', .26, down ? 2.6 : 3.5, n === 1, .5); slash(o, me.ry, down ? PI / 2 : n ? -.2 : .22, 6.4, OR, .2, down ? 2.2 : 3, n === 1, .16);
    const s = Math.sin(me.ry), q = Math.cos(me.ry); let hit = 0; for (const e of foes()) { const dx = e.pos.x - me.pos.x, dz = e.pos.z - me.pos.z, L = Math.hypot(dx, dz), a = (dx * s + dz * q) / (L || 1); if (L - e.r > N.reach || a < (down ? .72 : .1) && L - e.r > 1 || Math.abs(e.pos.y - me.pos.y) > 8) continue; hit++; hurt(e, pw * N.m1[n], { from: me.pos, kb: down ? 16 : 11, up: down ? 5 : 0, kind: down ? 'mace' : 'sword', smash: down, big: down, crit: air && c > .9 }); snap(chest(e, tmp)); burst(tmp, 4, { shape: 'streak', color: WH, size: 1, speed: 22, life: .2 }); } if (down) { const g = t2.set(me.pos.x + s * 5, 0, me.pos.z + q * 5); g.y = floor(g.x, g.z, me.pos.y + 2); wave(g, 6, OR, .35, 1); dust(g, 7, 1, { speed: 9 }); sfx('kick', { v: .4, r: .8 }); } if (hit) { sfx('punch', { v: .5, r: .9 }); sfx('shing', { v: .25, r: 1.2 }); shake(down ? .4 : .24); stop(down ? .06 : .045); } } };
}

// ---- 1: Cutter cut. He rushes at the target and spins the cutter around himself ----
function cut(me, e) {
  const C = N.cut, at = [.62, .8, .98]; let n = 0, clicks = 0, tr = null, dir = e ? yawTo(me.pos, e.pos) : me.ry, start = 0; say(Math.random() < .55 ? 's1' : 's1b');
  return { name: 'cut', dur: 1.32, slow: 0, drive: true, noTurn: true, end() { me.spin = 0; tr?.end(); me.gear.sword.scale.setScalar(1); me.gear.sword.visible = true; }, step(dt, k) {
    if (k < .34) { while (clicks < 4 && k > .05 + clicks * .07) { clicks++; sfx('penclick', { v: .7, r: 1 + clicks * .1 }); spark(me.gear.sword.localToWorld(tmp.set(0, small ? 1.8 : 6, 0)), { shape: 'star', color: WH, size: 1.6, end: .2, life: .15 }); } me.gear.sword.scale.setScalar(1 + .25 * cl(k / .3)); if (live(e)) dir = yawTo(me.pos, e.pos); me.ry = turn(me.ry, dir, 18, dt); me.vel.x *= .8; me.vel.z *= .8; me.pose = { ...W0, hip: -.4 }; me.poseRate = 26; me.actor.ex = 'grin'; return; }
    if (!start) { start = 1; sfx('jet', { v: .4, r: 1.4 }); sfx('whoosh', { v: .7 }); dust(me.pos, 10, 1, { speed: 12 }); tr = trail(ST, .9); }
    if (k < .58) { if (live(e)) dir = yawTo(me.pos, e.pos); const d = live(e) ? flat(e.pos, me.pos) - e.r - 2.4 : 14, v = d > .8 ? Math.min(C.dash / .24, d / Math.max(.03, .58 - k)) : 0; me.ry = dir; me.vel.x = Math.sin(dir) * v; me.vel.z = Math.cos(dir) * v; me.pose = { ...P.dash, hr: [.95, 1.1, -.5], hl: [.3, 1.1, -.1], w: [-.4, 0, -1.2] }; me.poseRate = 40; me.actor.ex = 'shout'; me.inv = Math.max(me.inv, .1); spark(me.pos.x + rnd(-1, 1), me.pos.y + rnd(1, 5), me.pos.z + rnd(-1, 1), { shape: 'streak', color: pick(COL), size: 1.3, vx: -me.vel.x * .3, vz: -me.vel.z * .3, life: .25 }); return; }
    me.vel.x *= .7; me.vel.z *= .7; const u = cl((k - .58) / .56); const s0 = me.spin; me.spin = eo(u) * TAU * C.turns; me.pose = { ...S1, hr: [.9, 1.15, .95], hl: [.45, 1.1, 1.0], lean: [.12, .2, 0], w: [1.55, 0, -.25], hip: -.42, fl: [-.65, 0, .3], fr: [.62, 0, -.3] }; me.poseRate = 40; me.actor.ex = 'shout'; me.inv = Math.max(me.inv, .1); if (u < 1) for (let i = 1; i < 5; i++) { const a = me.ry + mix(s0, me.spin, i / 4) + .7; tr.add(t2.set(me.pos.x + Math.sin(a) * 8.4, me.pos.y + 2.7, me.pos.z + Math.cos(a) * 8.4)); }
    if (n < 3 && k > at[n]) { const last = n === 2; n++; const g = tmp.copy(me.pos).setY(me.pos.y + 2.6); slash(g.clone(), me.ry + n * 2.1, n % 2 ? .1 : -.1, C.radius, last ? OR : ST, .34, 6.1, false, last ? .55 : .4); wave(tmp.setY(me.pos.y + .1), C.radius, last ? OR : WH, .4, 2); sfx('bigslash', { v: last ? .7 : .45, r: 1 + n * .1 }); shake(last ? .7 : .3); let any = 0; near(me.pos, C.radius, q => { any = 1; hurt(q, me.atk * (last ? C.last : C.hit), { from: me.pos, kb: last ? 26 : -4, up: last ? 9 : 0, kind: last ? 'mace' : 'sword', smash: last, big: last, pierce: true }); snap(chest(q, t2)); }); if (any) stop(last ? .08 : .04); if (last) dust(me.pos, 16, 3, { speed: 18, size: 1.6 }); }
    if (u >= 1) { me.spin = 0; me.pose = P.ready; me.poseRate = 14; me.gear.sword.scale.setScalar(mix(1.25, 1, cl((k - 1.14) / .15))); } } };
}

// ---- 2: This guy. Two more of him ----
function guy(me) {
  let on = 0; say(Math.random() < .7 ? 's2' : 's2b'); sfx('summon', { v: .4, r: 1.2 });
  return { name: 'guy', dur: .95, slow: .1, noTurn: true, step(dt, k) {
    me.pose = k < .38 ? { hr: [.35, 1.35, .55], hl: [-.62, .5, .2], gr: 'point', rr: [0, 0, 1.4], w: [2.2, 0, .4], lean: [-.12, 0, 0], head: [-.18, 0, .12], fl: [-.36, 0, .1], fr: [.36, 0, 0] } : { ...P.raise, w: [-.2, 0, .3] }; me.poseRate = 24; me.actor.ex = 'grin'; if (on || k < .4) return; on = 1; num(tmp.copy(me.pos).setY(me.pos.y + 8), 'THIS GUY!', 'crit big'); leave('guy');
    for (let i = 0; i < N.guy.n; i++) { const s = i ? 1 : -1, x = me.pos.x + Math.cos(me.ry) * s * 4 + Math.sin(me.ry) * 1.5, z = me.pos.z - Math.sin(me.ry) * s * 4 + Math.cos(me.ry) * 1.5, q = summon('pan', x, z, N.guy.time, 'guy', { atk: me.atk, slot: i, look: small ? 'pan_mini' : 'pan' }); q.ry = me.ry; }
    sfx('pop', { v: .7, r: .9 }); sfx('fanfare', { v: .2, r: 1.4 }); shake(.25); } };
}

// ---- 3: Ok bro. One cut nobody sees. Everyone who is hurt already is finished, and he just walks away ----
const prey = me => foes().filter(e => flat(e.pos, me.pos) - e.r < N.bro.radius && Math.abs(e.pos.y - me.pos.y) < 14 && (health(e) < .999 || S.screen !== 'play')), cool = { hr: [.66, .35, .1], hl: [-.5, .55, .32], w: [2.5, 0, .2], lean: [-.04, 0, 0], head: [.34, 0, 0], fl: [-.3, 0, 0], fr: [.3, 0, .05] };
function bro(me) {
  const L = prey(me), c = V(); for (const e of L) c.add(e.pos); c.divideScalar(L.length || 1); const away = yawTo(c, me.pos), m = mark('zone', me.pos.x, me.pos.z, N.bro.radius, { color: '#ff5b5b', y: me.pos.y, alpha: .55 }), tags = []; let st = 0, ph = 0; say('s3'); sfx('penclick', { v: .8, r: .7 });
  return { name: 'bro', dur: 2.75, slow: 0, drive: true, inv: true, noTurn: true, end() { m.off(); if (st < 2) end(); }, step(dt, k) {
    for (const e of L) if (st < 2 && live(e)) hold(e, .3); me.vel.x *= .8; me.vel.z *= .8;
    if (k < .5) { if (m.d) m.d.u.k.value = k * 2; me.ry = turn(me.ry, yawTo(me.pos, c), 12, dt); me.pose = cool; me.poseRate = 18; me.actor.ex = 'sleepy'; return; }
    if (k < .72) { if (!st) { st = 1; m.off(); sfx('shing', { v: 1, r: .8 }); flash('#ffffff', .5); stop(.1); for (const e of L) { const p = chest(e, V()); slash(p, rnd(TAU), rnd(-.6, .6), e.r * 1.4 + 3, WH, .5, 3.6, false, .16); tags.push(p); } slash(tmp.copy(me.pos).setY(me.pos.y + 2.6), me.ry, .05, 15, WH, .35, 6.1, false, .12); } me.pose = { ...S1, lean: [.25, .75, 0], hip: -.35 }; me.poseRate = 70; me.actor.ex = 'open'; return; }
    me.ry = turn(me.ry, away, 7, dt); const u = cl((k - .85) / .3), v = 6.4 * u; ph += v * dt * .1; me.vel.x = Math.sin(me.ry) * v; me.vel.z = Math.cos(me.ry) * v; me.pose = u > 0 ? { ...walk(ph, 1), hl: cool.hl, hr: cool.hr, w: cool.w, head: [.16, 0, 0] } : cool; me.poseRate = 16; me.actor.ex = 'sleepy'; if (st < 2 && k > 1.35) { st = 2; end(); } } };
  function end() { st = 2; let n = 0; for (const e of L) { if (!live(e)) continue; const p = chest(e, V()); finish(e, me.atk * N.bro.boss, { from: me.pos, kb: 6 }); n++; burst(p, 12, { shape: 'pixel', colors: COL, size: .7, speed: 18, grav: 26, life: .8 }); burst(p, 6, { shape: 'streak', color: WH, size: 1.4, speed: 30, life: .25 }); pillar(t2.set(p.x, e.pos.y, p.z), 1.6, 15, '#ff5b5b', .5); } if (!n) return; num(tmp.copy(me.pos).setY(me.pos.y + 7.4), 'ok bro', 'big'); sfx('slam', { v: .8 }); sfx('boom', { v: .5, r: 1.2 }); sfx('glass', { v: .3 }); shake(1); say('s3b', .9); }
}
export function update(dt) { later.update(dt); updateAllies(dt); }
export function clear() { later.clear(); clearAllies(); }
void THREE; void G; void back; void stun; void target;
const ct = (x, y, r, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-4-2L4-2 4-19-4-25z" fill="#eaf1fb" ${K} stroke-width="1.800" stroke-linejoin="round"/><path d="M-4-7l8-3M-4-13l8-3" stroke="#8b9bb5" stroke-width="1.400"/><path d="M-5.500-3h11V19a3 3 0 01-3 3h-5a3 3 0 01-3-3z" fill="${OR}" ${K} stroke-width="2" stroke-linejoin="round"/><path d="M-1.800 1h3.600v12h-3.600z" fill="#2b2d3a"/><path d="M-2.600 4h5.200v4h-5.200z" fill="${YE}"/></g>`;
export default {
  id: 'pan', ready: true, ticket: true, model: 'pan', color: OR, voice: 'pan', reach: 16, name: { th: 'ปั้น', en: 'Pun' }, tip: ['ตีให้โดนทุกตัวก่อน แล้วค่อย Ok bro', 'hurt everyone a little first, then use Ok bro'], role: { th: 'จอมคัตเตอร์ยักษ์', en: 'Giant cutter swordsman' },
  about: { th: 'คัตเตอร์อันเท่าตัว ฟันเป็นวงกว้าง เรียกตัวเองมาช่วยอีก 2 คน และปิดงานแบบไม่หันกลับไปมอง', en: 'A box cutter as tall as he is, wide cuts, two more of himself to help, and an ending he does not even turn around for.' },
  hp: lv => 235 + 35 * lv, atk: lv => 21 + 4.2 * lv, atkTime: N.atkTime, basic, update, clear, load: theme, draw: drawAllies, rest: { hr: [.7, .5, .3], hl: [-.6, .4, .2], w: [2.4, 0, .25] },
  gear(me) { const s = cutter(me.skin === 'mini'), w = elytra('base'); s.rotation.y = -PI / 2; me.actor.wp.add(s); me.actor.back.add(w); me.elytra = w; return { sword: s }; },
  m1: { name: { th: 'คัตเตอร์ยักษ์', en: 'Giant cutter' }, icon: ic(`<path d="M5 34C10 12 27 5 43 9" fill="none" stroke="${ST}" stroke-width="4.500" stroke-linecap="round" opacity=".8"/>` + ct(25, 27, 38, .95)), desc: { th: 'ฟันกวาดกว้าง 2 ที แล้วสับลงตรงๆ จนโล่แตก โดนทุกตัวที่อยู่ในระยะ กลางอากาศสับลงได้ทันที', en: 'Two wide cuts, then one straight down that breaks shields. Hits everyone in reach. In mid-air he cuts straight down at once.' } },
  skills: [
    { id: 's1', name: { th: 'คัตเตอร์คัต', en: 'Cutter cut' }, cd: N.cut.cd, lv: N.cut.lv, range: N.cut.range, cast: cut, icon: ic(`<path d="M24 5a19 19 0 11-16 9" fill="none" stroke="${ST}" stroke-width="5" stroke-linecap="round"/><path d="M12 4L7 16l12 1z" fill="${ST}" ${K} stroke-width="1.600" stroke-linejoin="round"/>` + ct(25, 26, 45, .8)), desc: { th: 'เลื่อนใบมีดยาวขึ้น พุ่งเข้าใส่ แล้วหมุนคัตเตอร์ฟันเป็นวงกลม 3 ครั้ง ครั้งสุดท้ายแรงสุดและทำลายโล่', en: 'Slides out more blade, rushes in and cuts in a full circle 3 times. The last cut is the strongest and breaks shields.' } },
    { id: 's2', show: 4.6, name: { th: 'ดิสกาย', en: 'This guy' }, cd: N.guy.cd, lv: N.guy.lv, range: 0, cast: guy, icon: ic([[13, .72, '#ffcf9a'], [35, .72, '#ffcf9a'], [24, 1, OR]].map(([x, s, c]) => `<g transform="translate(${x} ${s < 1 ? 26 : 27}) scale(${s})"><path d="M-12 18c0-9 5-12 12-12s12 3 12 12z" fill="${c}" ${K} stroke-width="2.200"/><circle cy="-3" r="9" fill="#ffe1c4" ${K} stroke-width="2.200"/><path d="M-9.500-4l1-8 3 2 1.500-5 3 4 3-5 1.500 5 4-2 1 9c-5-4-13-4-18 0z" fill="#1c1824" ${K} stroke-width="1.400" stroke-linejoin="round"/></g>`).join('')), desc: { th: `ชี้ตัวเองแล้วพูดว่า "This guy!" ปั้นอีก 2 คนโผล่มาช่วยฟันศัตรู ${N.guy.time} วินาที`, en: `Points at himself, says "This guy!", and two more of him fight the enemies for ${N.guy.time} seconds.` } },
    { id: 's3', no: me => prey(me).length ? '' : tt('ยังไม่มีศัตรูที่เจ็บอยู่ในระยะ ตีก่อนสักที', 'Nobody in range is hurt yet. Hit them first.'), name: { th: 'โอเคโบร', en: 'Ok bro' }, cd: N.bro.cd, lv: N.bro.lv, range: 0, cast: bro, icon: ic(`<path d="M4 38L44 10" stroke="#ff5b5b" stroke-width="7" stroke-linecap="round" opacity=".55"/><path d="M4 38L44 10" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M15 44c0-10 3-15 9-15s9 5 9 15z" fill="#23252f" ${K} stroke-width="2.200"/><circle cx="24" cy="20" r="8.500" fill="#1c1824" ${K} stroke-width="2"/><path d="M16 17l1-7 3 3 3-6 3 5 4-4 1 9" fill="#1c1824" ${K} stroke-width="1.400" stroke-linejoin="round"/>`), desc: { th: `ศัตรูทุกตัวในระยะที่เลือดไม่เต็มโดนปิดฉากทันที แล้วปั้นก็เดินจากไปอย่างเย็นชา (บอสกับตัวใหญ่พิเศษโดน ${Math.round(N.bro.boss * 100)}% ของพลังโจมตีแทน)`, en: `Finishes every enemy in range that is not at full health in one hit, and walks away coldly. (Bosses and elites take ${Math.round(N.bro.boss * 100)}% of his attack instead.)` } }
  ]
};
