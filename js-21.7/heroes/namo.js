// Namo: a big bottle of school glue (M1), Nam daeng, Glue flood, Glue pool
import { G } from '../gfx.js';
import { V } from '../shape.js';
import { P } from '../rig.js';
import { S } from '../state.js';
import { elytra } from './gear.js';
import { glue, soda, blobGeo, dome, puddle } from './gear3.js';
import { ic, K, Later, Shots, near, face, flat, legs, live, target, yawTo, stream, closest } from './kit.js';
import { spark, burst, mark, wave, num, shake, stop, light, dark } from '../fx.js';
import { floor } from '../world.js';
import { hurt, foes, chest, hold, slow, burn, finish } from '../enemies.js';
import { sfx, say } from '../audio.js';
import { cl, mix, eo, back, ss, PI, TAU, rnd, pick, tt, turn } from '../util.js';
const WH = '#ffffff', PL = '#dfe9fb', BL = '#9cc0ff', CAP = '#ff8a2a';
// the white glue skin: the red soda becomes a white cream soda, and the glue glitters
let RED, STAIN, GLUE, FIZZ, white = false; const theme = me => { white = me?.skin === 'glue'; RED = white ? '#ffd9a8' : '#ff3b4e'; STAIN = white ? '#fff3dc' : '#ff6a78'; GLUE = white ? [WH, WH, PL, '#ffd9b0'] : [WH, WH, PL]; FIZZ = white ? [WH, '#fff3dc', '#ffe6c2', WH] : [RED, '#ff8a94', '#ff5f6c', '#ffd0d4']; };
// ---- the numbers (easy to tune). Damage is a multiple of the attack stat ----
export const N = {
  atkTime: .4, reach: 24, m1: { hit: .85, big: 1.6, splash: .8, radius: 4.2, speed: 50, slow: .35 },
  red: { hit: 2.4, burn: 1.1, time: 6, reach: 22, half: .42, cd: 14, lv: 0 },
  flood: { boss: 7, near: 2.2, radius: 8, cd: 20, lv: 25, range: 30 }, // boss: what bosses and elites take, in attacks
  pool: { radius: 9, pull: 24, time: 2.5, boss: 8, cd: 40, lv: 50, range: 38 }
};
const later = Later(), blobs = Shots(blobGeo, 40), tmp = V(), t2 = V(), t3 = V();
const splat = (p, n = 8, s = 11, C = GLUE) => burst(p, n, { shape: 'dot', colors: C, size: 1, end: .5, speed: s, grav: 26, up: true, life: .55 });
const stain = (p, r, life = 2, color = '#f4f8ff') => mark('splat', p.x, p.z, r, { color, life, y: floor(p.x, p.z, p.y + 1) });
const nozzle = me => me.gear.sword.localToWorld(V(0, .1, 2.8));
const goo = (e, t) => { if (slow(e, t, N.m1.slow)) e.paint = '#ffffff'; };

// ---- M1: squeeze, squeeze, and one big blob that sticks to everybody near ----
const SHOULDER = { hr: [1, 1.5, .35], hl: [-.7, .35, .3], w: [-2.1, 0, -.1] }, aim = { hr: [.42, 2.0, .8], hl: [-.12, 1.9, 1.0], er: [.6, -.6, -.4], el: [-.6, -.6, -.4], lean: [.08, 0, 0], w: [0, 0, 0], fl: [-.38, 0, .35], fr: [.38, 0, -.35], hip: -.14 }, squeeze = { ...aim, hr: [.4, 2.05, .6], hl: [-.1, 1.95, .8], w: [-.16, 0, 0], lean: [.02, 0, 0] }, lift = { ...aim, hr: [.36, 2.4, .4], hl: [-.2, 2.3, .5], w: [-.75, 0, 0], lean: [-.16, 0, 0] };
export function basic(me) {
  const c = me.charge, pw = me.atk * (.25 + .75 * c * c), t = target(me); me.charge = 0; if (S.t - (me.lastAtk || -9) > 1.4) me.combo = 2; me.lastAtk = S.t; const n = me.combo = (me.combo + 1) % 3, big = n === 2; let done = 0; if (t) face(me, t); if (c > .9 && Math.random() < .16) say(['a1', 'a2', 'a3'][n], .6);
  return { name: 'atk', dur: big ? .46 : .3, cancel: .26, walk: .8, step(dt, k) {
    if (t) face(me, t, dt, 20); me.pose = legs(me, big && k < .16 ? lift : k < (big ? .3 : .16) ? squeeze : aim, dt); me.poseRate = 48; me.actor.ex = big ? 'shout' : 'grit'; if (done || k < (big ? .17 : .06)) return; done = 1; const o = nozzle(me), d = t ? flat(t.pos, o) : 18, T = Math.max(.1, d / N.m1.speed), v = t ? chest(t, V()).sub(o).divideScalar(T) : V(Math.sin(me.ry) * 40, 2, Math.cos(me.ry) * 40), g = 16; v.y += g * T / 2; sfx('squirt', { v: big ? .6 : .4, r: big ? .7 : rnd(1.1, 1.3) }); burst(o, 4, { shape: 'dot', colors: GLUE, size: .7, speed: 8, life: .25 });
    blobs.add({ p: o, v, g, r: big ? 1.1 : .55, s: big ? 2.3 : 1.15, life: 1.1, e: t, home: t ? 3 : 0, hit: e => { hurt(e, pw * (big ? N.m1.big : N.m1.hit), { from: me.pos, kb: big ? 8 : 2, kind: big ? 'mace' : 'sword', smash: big, big, color: PL }); goo(e, big ? 2.4 : 1); if (big) near(e.pos, N.m1.radius, q => { if (q !== e) { hurt(q, pw * N.m1.splash, { from: e.pos, kb: 4, kind: 'splash' }); goo(q, 1.6); } }); return 0; }, off: s => { splat(s.p, big ? 14 : 5, big ? 15 : 9); stain(s.p, big ? 3.6 : 1.5, big ? 2.4 : 1.2); sfx('splat', { v: big ? .5 : .25, r: big ? .8 : 1.4, at: s.p }); if (big) wave(t2.copy(s.p).setY(floor(s.p.x, s.p.z, s.p.y) + .1), 5, WH, .35); }, fx: s => { if (white && Math.random() < .35) spark(s.p, { shape: 'star', color: pick([CAP, WH, '#ffd23f']), size: big ? 1.3 : .8, end: .2, life: .35 }); if (Math.random() < .5) spark(s.p, { shape: 'dot', color: WH, size: big ? 1.1 : .55, end: .1, grav: 14, life: .3 }); } }); } };
}

// ---- 1: Nam daeng. A big gulp of red soda, and out it comes ----
function red(me, e) {
  const R = N.red; let n = 0; const seen = new Set(); say(Math.random() < .6 ? 's1' : 's1b', 1); const cup = me.cup; cup.visible = true;
  return { name: 'red', dur: 1.18, slow: .3, noTurn: true, end() { cup.visible = false; }, step(dt, k) {
    if (e) face(me, e, dt, 12); if (k < .42) { me.pose = { hl: [-.14, 2.02, .86], hr: SHOULDER.hr, w: SHOULDER.w, lean: [-.22, 0, 0], head: [-.4, 0, 0], fl: [-.4, 0, .2], fr: [.4, 0, -.2], w2: [-1.0, 0, 0] }; me.poseRate = 26; me.actor.ex = 'wide'; if (Math.floor(k * 12) !== n) { n = Math.floor(k * 12); sfx('bubble', { v: .4, r: 1 + n * .1 }); } return; }
    if (n < 100) { n = 100; cup.visible = false; sfx('spray', { v: .7, r: .9 }); sfx('squirt', { v: .5, r: .7 }); shake(.2); } if (k > .98) { me.pose = SHOULDER; me.poseRate = 14; return; }
    me.pose = { ...P.spit, hr: [1.05, 1.3, .1], w: SHOULDER.w }; me.poseRate = 44; me.actor.ex = 'spit'; const o = me.actor.at(0, 0, -.55, 1.1), s = Math.sin(me.ry), c = Math.cos(me.ry), dy = e && live(e) ? (chest(e, tmp).y - o.y) / Math.max(5, flat(e.pos, o)) : -.04; for (let i = 0; i < 9; i++) { const a = me.ry + rnd(-1, 1) * R.half * .8, v = rnd(34, 62); spark(o, { shape: i % 4 ? 'dot' : 'puff', color: pick(FIZZ), size: rnd(.8, 1.7), end: rnd(.2, 1.4), vx: Math.sin(a) * v, vy: dy * v + rnd(-3, 6), vz: Math.cos(a) * v, grav: 14, drag: 1.4, life: .45 }); }
    if (k > .5) for (const q of foes()) { if (seen.has(q)) continue; const dx = q.pos.x - me.pos.x, dz = q.pos.z - me.pos.z, L = Math.hypot(dx, dz); if (L - q.r > Math.min(R.reach, (k - .44) * 90) || (dx * s + dz * c) / (L || 1) < Math.cos(R.half) && L > q.r + 2 || Math.abs(q.pos.y - me.pos.y) > 11) continue; seen.add(q); hurt(q, me.atk * R.hit, { from: me.pos, kb: 9, kind: 'splash', big: true, color: RED }); burn(q, R.time, me.atk * R.burn, { color: RED }); splat(chest(q, t2), 12, 14, FIZZ); stain(q.pos, 2.6, 2.4, STAIN); sfx('sizzle', { v: .4, at: q.pos }); num(chest(q, t2).add(t3.set(0, q.hgt * .5 + 1.4, 0)), tt('ซ่า!', 'Burning!'), 'block'); } } };
}

// ---- 2: Glue flood. The whole bottle over one enemy, until nothing moves any more ----
let DOME = null;
function flood(me, e) {
  const F = N.flood; let pour = 0, w = 0; const boss = e.T.boss, D = DOME ||= dome(); for (const x of [...later.L]) if (x.flood) { x.end(); later.L.splice(later.L.indexOf(x), 1); } const at = V(e.pos.x, e.pos.y, e.pos.z), R = boss ? 4.2 : Math.max(2.3, Math.max(e.r, e.hgt * .52) + .7); let t = 0, st = 0, q = 0; G.scene.add(D); D.scale.setScalar(.01); D.u.cut.value = 0; say(Math.random() < .6 ? 's2' : 's2b');
  later.add({ flood: 1, step(dt) { t += dt; if (live(e)) { at.copy(e.pos); if (st < 2) hold(e, .25); } q = st < 2 ? eo(cl((t - .3) / .85)) : 1; const wob = Math.sin(t * 22) * .05 * (st < 2 ? 1 : 0), y = at.y + (boss ? .4 : e.hgt * .42); D.position.set(at.x, y, at.z); if (st < 2) D.scale.set(R * q * (1 + wob) + .01, R * q * (1 - wob) + .01, R * q * (1 + wob) + .01); if (st < 1 && t > .3) { st = 1; stain(at, R + 2.4, 3.4); }
    if (st === 1 && Math.random() < .6) { const a = rnd(TAU); spark(at.x + Math.cos(a) * R, at.y + .4, at.z + Math.sin(a) * R, { shape: 'dot', color: pick(GLUE), size: 1.3, vx: Math.cos(a) * 7, vz: Math.sin(a) * 7, vy: 5, grav: 26, life: .5 }); }
    if (st === 1 && t > 1.22) { st = 2; sfx('freeze', { v: .5, r: .8 }); sfx('splat', { v: .7, r: .6 }); if (live(e)) finish(e, me.atk * F.boss, { from: me.pos, kb: 0 }); near(at, F.radius, x => { if (x === e) return; hurt(x, me.atk * F.near, { from: at, kb: 7, up: 4, kind: 'splash', big: true }); goo(x, 3); }); wave(t2.copy(at).setY(at.y + .1), F.radius, WH, .5, 1); splat(t2.copy(at).setY(at.y + 2), 30, 20); shake(.6); stop(.07); }
    if (st === 2) { const u = cl((t - 1.35) / .5); D.scale.set(R * (1 + .25 * u), R * (1 - .75 * u), R * (1 + .25 * u)); D.position.y = at.y + (boss ? .4 : e.hgt * .42) * (1 - u); D.u.cut.value = cl((t - 1.5) / .45); } return t > 2; }, end() { G.scene.remove(D); } });
  return { name: 'flood', dur: 1.3, slow: .15, noTurn: true, step(dt, k) {
    face(me, live(e) ? e : null, dt, 14); me.pose = legs(me, k < .2 ? lift : { ...squeeze, hr: [.38 + Math.sin(k * 40) * .03, 2.05, .6], hl: [-.08 - Math.sin(k * 40) * .03, 1.95, .8] }, dt); me.poseRate = 34; me.actor.ex = k < .2 ? 'grin' : 'shout'; if (k < .2 || k > 1.15) return; const o = nozzle(me), g = t3.copy(at).setY(at.y + (boss ? 2.4 : e.hgt * .5)); pour += dt; for (let i = 0; i < 5; i++) stream(o, g, pick(GLUE), { life: .2, spread: .35, size: 1.5, end: 1.2 }); if (pour > .11) { pour = 0; sfx('squirt', { v: .4, r: .8 + w++ * .05 }); } shake(.06); } };
}

// ---- 3: Glue pool. A white lake that pulls everybody under ----
let POOL = null;
function pool(me, e) {
  const R = N.pool, at = e ? V(e.pos.x, 0, e.pos.z) : V(me.pos.x + Math.sin(me.ry) * 14, 0, me.pos.z + Math.cos(me.ry) * 14); at.y = floor(at.x, at.z, (e ? e.pos.y : me.pos.y) + 2) + .08; let on = 0; say(Math.random() < .6 ? 's3' : 's3b');
  return { name: 'pool', dur: .95, slow: 0, noTurn: true, step(dt, k) { me.ry = turn(me.ry, yawTo(me.pos, at), 12, dt); me.pose = k < .32 ? P.up : { ...P.down, hip: -.6 }; me.poseRate = 34; me.actor.ex = k < .32 ? 'grit' : 'shout'; if (on || k < .4) return; on = 1; sfx('squirt', { v: .7, r: .5 }); sfx('splash', { v: .6, r: .7 }); shake(.4); splat(me.actor.at(1, 0, 0, 1.4), 12, 12); open(); } };
  function open() {
    const D = POOL ||= puddle(), under = new Set(), inside = new Map(); for (const x of [...later.L]) if (x.pool) { x.end(); later.L.splice(later.L.indexOf(x), 1); } G.scene.add(D); D.position.copy(at); D.u.cut.value = 0; let t = 0, rim = mark('zone', at.x, at.z, R.pull, { color: BL, y: at.y, alpha: .4 }), s0 = 0; wave(at, R.pull, WH, .6, 2);
    later.add({ pool: 1, step(dt) {
      t += dt; const q = back(cl(t / .4)) * (1 - ss(R.time, R.time + .5, t)); D.scale.set(Math.max(.01, R.radius * q), 1, Math.max(.01, R.radius * q)); D.rotation.y += dt * 1.6; if (rim.d) rim.d.u.k.value = 1 - cl(t / R.time); s0 -= dt; if (s0 < 0 && t < R.time) { s0 = .28; sfx('bubble', { v: .4, r: rnd(.6, .9), at }); }
      for (let i = 0; i < 2; i++) { const a = rnd(TAU), r = rnd(R.radius * .3, R.radius) * q; spark(at.x + Math.cos(a) * r, at.y + .2, at.z + Math.sin(a) * r, { shape: 'dot', color: pick(GLUE), size: rnd(.7, 1.5), vx: -Math.cos(a) * 6, vz: -Math.sin(a) * 6, vy: rnd(3, 9), grav: 24, life: .5 }); }
      if (t < R.time) for (const x of foes()) { const d = flat(x.pos, at); if (d - x.r > R.pull || Math.abs(x.pos.y - at.y) > 12 || x.T.still && x.type !== 'dummy') continue; hold(x, .3); const boss = x.T.boss, dx = at.x - x.pos.x, dz = at.z - x.pos.z, v = (boss ? .5 : 1) * Math.min(d / Math.max(dt, .01), 9 + t * 16) * dt / (d || 1); x.pos.x += (dx - dz * .35) * v; x.pos.z += (dz + dx * .35) * v; x.vel.set(0, x.vel.y, 0); if (d < R.radius * .8 + (boss ? 3 : 0)) { const u = (inside.get(x) || 0) + dt; inside.set(x, u); x.sink = Math.min(boss ? 1.6 : x.hgt * .85, u * (boss ? 1.4 : x.hgt * .55)); if (Math.random() < .3) splat(t2.set(x.pos.x, at.y + .2, x.pos.z), 2, 7); } }
      if (t >= R.time && !under.size) { let any = 0; for (const [x] of inside) { under.add(x); if (!live(x)) continue; any = 1; finish(x, me.atk * R.boss, { from: at, kb: 0 }); if (x.T.boss) x.sink = 0; else if (!x.dead) x.sink = 0; } under.add(0); if (any) { sfx('splat', { v: .8, r: .5 }); sfx('boom', { v: .4, r: 1.3 }); shake(.7); stop(.06); splat(t2.copy(at).setY(at.y + .5), 34, 24); wave(at, R.radius + 3, WH, .5, 1); } rim.off(); }
      return t > R.time + .55; }, end() { rim.off(); for (const [x] of inside) if (!x.dead) x.sink = 0; G.scene.remove(D); } });
  }
}
theme();
export function update(dt) { later.update(dt); blobs.update(dt); }
export function clear() { later.clear(); blobs.clear(); }
void mix; void closest; void light; void dark; void PI;
const bott = (x, y, r, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-2-24h4l2.500 9h-9z" fill="#ff8a2e" ${K} stroke-width="1.800" stroke-linejoin="round"/><path d="M-5.500-15h11v4h-11z" fill="#ff8a2e" ${K} stroke-width="1.800"/><path d="M-5-11h10c4 2 5 4 5 7v18a3 3 0 01-3 3H-7a3 3 0 01-3-3V-4c0-3 1-5 5-7z" fill="#fff" ${K} stroke-width="2.200" stroke-linejoin="round"/><path d="M-9.500-1h19V10h-19z" fill="#3f86e8"/><circle cy="4.500" r="3.600" fill="#fff"/></g>`, blobI = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" ${K} stroke-width="1.800"/>`;
export default {
  id: 'namo', ready: true, ticket: true, model: 'namog', color: '#ff6b7a', voice: 'namo', reach: N.reach, name: { th: 'นะโม', en: 'Namo' }, tip: ['รวมศัตรูไว้เยอะๆ แล้วเปิดบ่อกาว', 'gather a crowd, then open the glue pool'], role: { th: 'เจ้าพ่อกาวขาว', en: 'Master of white glue' },
  about: { th: 'กาวขวดยักษ์กับน้ำแดงหนึ่งแก้ว บีบกาวจนศัตรูเดินไม่ออก พ่นน้ำแดงใส่จนแสบ แล้วดูดทุกคนลงบ่อกาว', en: 'A giant bottle of glue and a glass of red soda. He sticks everyone to the floor, spits fizzy fire, and pulls the whole crowd into a pool of glue.' },
  hp: lv => 230 + 34 * lv, atk: lv => 20 + 4.05 * lv, atkTime: N.atkTime, basic, update, clear, load: theme, rest: SHOULDER, stance: { ...SHOULDER, fl: [-.4, 0, .25], fr: [.42, 0, -.3], hip: -.1 },
  gear(me) { const s = glue(), w = elytra('base'), c = soda(me.skin === 'glue'); s.scale.setScalar(1.05); me.actor.wp.add(s); me.actor.left().add(c); c.visible = false; c.scale.setScalar(1.15); me.actor.back.add(w); me.elytra = w; me.cup = c; return { sword: s }; },
  m1: { name: { th: 'บีบกาว', en: 'Glue squirt' }, icon: ic(bott(17, 29, 42, .95) + blobI(35, 13, 4.5) + blobI(42, 6, 3) + blobI(43, 19, 2.4)), desc: { th: 'บีบกาวขาวใส่ศัตรู 2 ที แล้วปิดด้วยก้อนใหญ่ที่กระจายโดนรอบๆ และทำลายโล่ คนที่เปื้อนกาวเดินช้าลง', en: 'Two squirts of white glue, then a big blob that hits everyone near it and breaks shields. Sticky enemies move slower.' } },
  skills: [
    { id: 's1', name: { th: 'น้ำแดง', en: 'Nam daeng' }, cd: N.red.cd, lv: N.red.lv, range: N.red.reach, cast: red, icon: ic(`<path d="M12 9h24l-4 33H16z" fill="${RED}" ${K} stroke-width="2.400" stroke-linejoin="round"/><path d="M13.400 20h21.200l-1.200 10H14.600z" fill="#fff"/><path d="M26 14l5-12 7 2" fill="none" stroke="#1a1226" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><path d="M26 14l5-12 7 2" fill="none" stroke="#ffe27a" stroke-width="2.400" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="15" r="2" fill="#ffd0d4"/><circle cx="29" cy="36" r="2" fill="#ffd0d4"/>`), desc: { th: `กระดกน้ำแดงแล้วพ่นใส่ทุกตัวข้างหน้า ติดไฟแสบซ่าต่ออีก ${N.red.time} วินาที`, en: `Gulps down red soda and spits it at everyone in front. They burn for another ${N.red.time} seconds.` } },
    { id: 's2', need: true, name: { th: 'กาวท่วม', en: 'Glue flood' }, cd: N.flood.cd, lv: N.flood.lv, range: N.flood.range, cast: flood, icon: ic(`<path d="M5 41c0-17 7-27 19-27s19 10 19 27z" fill="#fff" ${K} stroke-width="2.400" stroke-linejoin="round"/><path d="M3 41c3-4 7-2 9-1 3-3 8-3 11 0 4-3 8-3 11 0 3-2 8-2 11 1z" fill="${PL}" ${K} stroke-width="1.800" stroke-linejoin="round"/><circle cx="18" cy="28" r="2.600" fill="#1a1226"/><circle cx="30" cy="28" r="2.600" fill="#1a1226"/><path d="M20 35q4-4 8 0" fill="none" ${K} stroke-width="2.200" stroke-linecap="round"/><path d="M24 14V3" stroke="${BL}" stroke-width="5" stroke-linecap="round"/>`), desc: { th: `เทกาวทั้งขวดใส่ศัตรูตัวเดียวจนท่วมหัว แล้วปิดฉากทันที ตัวรอบๆ โดนกาวกระเด็น (บอสกับตัวใหญ่พิเศษโดน ${Math.round(N.flood.boss * 100)}% ของพลังโจมตีแทน)`, en: `Pours the whole bottle over one enemy until it is covered, which finishes it. Everyone near gets splashed. (Bosses and elites take ${Math.round(N.flood.boss * 100)}% of his attack instead.)` } },
    { id: 's3', show: 3.6, name: { th: 'บ่อกาว', en: 'Glue pool' }, cd: N.pool.cd, lv: N.pool.lv, range: N.pool.range, cast: pool, icon: ic(`<ellipse cx="24" cy="32" rx="21" ry="10" fill="#fff" ${K} stroke-width="2.400"/><ellipse cx="24" cy="32" rx="13" ry="5.500" fill="none" stroke="${BL}" stroke-width="2"/><ellipse cx="24" cy="32" rx="6" ry="2.500" fill="${BL}"/><path d="M9 6c2 6 1 10 5 14M39 6c-2 6-1 10-5 14M24 3v17" fill="none" stroke="${BL}" stroke-width="3.600" stroke-linecap="round"/><path d="M10 16l4.500 5 1-6.500M38 16l-4.500 5-1-6.500M20 16l4 5 4-5" fill="none" stroke="${BL}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`), desc: { th: `เปิดบ่อกาวใต้เท้าศัตรู ดูดทุกตัวรอบๆ เข้ามาจมหายไป (บอสกับตัวใหญ่พิเศษโดนตรึงไว้และโดน ${Math.round(N.pool.boss * 100)}% ของพลังโจมตี)`, en: `Opens a pool of glue under the enemies and pulls everyone around it under. (Bosses and elites are held in place and take ${Math.round(N.pool.boss * 100)}% of his attack.)` } }
  ]
};
