// Bybrum: the midterm test (M1), Amplify homework, Robele combo, Life is beautiful
import { G } from '../gfx.js';
import { V } from '../shape.js';
import { P } from '../rig.js';
import { S } from '../state.js';
import { elytra } from './gear.js';
import { stack, paperGeo, meadow, flowerGeo, flowerGeo2 } from './gear4.js';
import { ic, K, Later, Shots, near, face, legs, live, target, place, yawTo } from './kit.js';
import { spark, burst, mark, wave, num, shake, stop, light, dark, flash, pillar } from '../fx.js';
import { floor } from '../world.js';
import { hurt, chest, hold, finish } from '../enemies.js';
import { allies, summon, leave, has, updateAllies, clearAllies, drawAllies, loadRobele } from '../allies.js';
import { sfx, say } from '../audio.js';
import { cl, mix, eo, back, ss, PI, TAU, rnd, pick, tt, turn } from '../util.js';
const TE = '#25b3a6', RED = '#ff3b4e', WH = '#ffffff', GO = '#ffd23f', PK = '#ff9ec4', INKS = [WH, WH, '#dfe8ff', RED], PETAL = [PK, GO, WH, '#b99cff', '#ff8f6b', '#8fe0ff'];
// ---- the numbers (easy to tune). Damage is a multiple of the attack stat; +5 = +500% ----
export const N = {
  atkTime: .42, reach: 26, m1: { hit: 1, two: .58, big: 1.8, splash: .9, radius: 4.6, speed: 54 },
  amp: { m1: .6, time: 5, burst: 8.5, cd: 12, lv: 0 },
  duo: { time: 15, cd: 35, dmg: 1, hp: 1.5, heal: .02, share: .5, lv: 0 }, // Robele: +100% of Bybrum's attack and health; takes half of every hit for him
  life: { dmg: 1, boss: 15, time: 12, range: 34, cd: 90, lv: 0 }
};
const later = Later(), pages = Shots(paperGeo, 40), pinks = Shots(flowerGeo, 24), whites = Shots(flowerGeo2, 24), tmp = V(), t2 = V(), t3 = V();
const form = (me, id) => { let m = me.mode; while (m && m.id !== id) m = m.prev; return m; };
const paper = (p, n = 8, s = 13) => burst(p, n, { shape: 'paper', colors: INKS, size: .85, speed: s, grav: 10, drag: 1.5, up: true, life: 1 });
const m1 = me => form(me, 'amp') ? 1 + N.amp.m1 : 1;

// ---- M1: the midterm test. One page, two pages, and then the whole test at once ----
const CARRY = { hr: [.72, .75, .6], hl: [-.6, .35, .38], w: [.35, -.2, .1] };
const inA = { hr: [-.45, 1.75, 1.0], hl: [-.6, .5, -.2], lean: [.02, -.6, 0], head: [0, .55, 0], w: [.2, 1.2, .3], fl: [-.4, 0, -.3], fr: [.42, 0, .4], hip: -.16 }, outA = { hr: [1.15, 1.75, 1.0], hl: [-.8, .7, .1], lean: [.14, .5, 0], head: [-.04, -.4, 0], w: [.2, -.9, .1], fl: [-.45, 0, .6], fr: [.44, 0, -.5], hip: -.24 };
const inB = { hr: [1.15, 1.9, .1], hl: [-.5, 1.0, .7], lean: [-.05, .7, 0], head: [0, -.55, 0], w: [.1, -1, .2], fl: [-.44, 0, .5], fr: [.42, 0, -.4], hip: -.16 }, outB = { hr: [-.1, 1.7, 1.4], hl: [-.9, .7, -.2], lean: [.16, -.45, 0], head: [-.04, .4, 0], w: [.2, .6, 0], fl: [-.42, 0, -.4], fr: [.46, 0, .6], hip: -.24 };
const inC = { hr: [.35, 2.75, -.1], hl: [-.3, 2.6, .2], gl: 'open', lean: [-.3, 0, 0], head: [-.2, 0, 0], w: [-.9, 0, 0], fl: [-.42, 0, .3], fr: [.42, 0, -.35], hip: -.05 }, outC = { hr: [.2, 1.0, 1.45], hl: [-.3, 1.0, 1.35], gl: 'open', lean: [.6, 0, 0], head: [-.35, 0, 0], w: [1.5, 0, 0], fl: [-.5, 0, .85], fr: [.5, 0, -.75], hip: -.42 };
const spin = (f, s, dt) => { s.a += dt * 17; place(f, s.p, s.tilt || .22, s.a, s.roll || .12, s.s); };
function hitPage(me, pw, m, amp) { return e => { hurt(e, pw * m, { from: me.pos, kb: 3, kind: 'sword', color: amp ? GO : WH, crit: amp }); if (amp) near(e.pos, 3.6, q => { if (q !== e) hurt(q, pw * m * .5, { from: e.pos, kb: 3, kind: 'splash' }); }); return 0; }; }
export function basic(me) {
  const c = me.charge, amp = !!form(me, 'amp'), pw = me.atk * (.25 + .75 * c * c) * m1(me), t = target(me); me.charge = 0; if (S.t - (me.lastAtk || -9) > 1.4) me.combo = 2; me.lastAtk = S.t; const n = me.combo = (me.combo + 1) % 3, big = n === 2, A = [[inA, outA], [inB, outB], [inC, outC]][n]; let done = 0; if (t) face(me, t); if (c > .9 && Math.random() < .15) say(['a1', 'a2', 'a3'][n], .6);
  const fly = (side, s, o) => { const from = me.actor.at(8, 0, .1, .9), d = t ? chest(t, V()).sub(from) : V(Math.sin(me.ry), .02, Math.cos(me.ry)); d.normalize().applyAxisAngle(t3.set(0, 1, 0), side).multiplyScalar(N.m1.speed); pages.add({ p: from, v: d, r: .55 * s, s, life: .75, e: t, home: t ? 7 : 0, put: spin, tilt: rnd(.1, .4), roll: rnd(-.2, .3), fx: q => { if (Math.random() < (amp ? .8 : .25)) spark(q.p, { shape: amp ? 'star' : 'paper', color: amp ? pick([GO, RED, WH]) : WH, size: amp ? 1 : .55, grav: amp ? 0 : 8, life: .4 }); }, off: q => { paper(q.p, amp ? 7 : 4, 10); sfx('page', { v: .3, r: rnd(1.1, 1.5), at: q.p }); }, ...o }); };
  return { name: 'atk', dur: big ? .56 : .34, cancel: big ? .4 : .28, walk: .8, step(dt, k) {
    if (t) face(me, t, dt, 20); const w = big ? .17 : .08; me.pose = legs(me, k < w ? A[0] : A[1], dt); me.poseRate = 46; me.actor.ex = big ? 'shout' : 'grit'; if (done || k < w + .03) return; done = 1; const z = amp ? 1.6 : 1.05;
    if (!big) { sfx('whoosh', { v: .4, r: rnd(1.3, 1.5) }); sfx('page', { v: .5, r: amp ? .8 : 1.1 }); if (n === 0) fly(0, z, { hit: hitPage(me, pw, N.m1.hit, amp) }); else for (const s of [-.13, .13]) fly(s, z, { hit: hitPage(me, pw, N.m1.two, amp) }); if (amp) for (const s of [-.34, .34]) fly(s, z * .8, { hit: hitPage(me, pw, N.m1.two * .5, amp) }); return; }
    sfx('papers', { v: .7, r: amp ? .8 : 1 }); sfx('whoosh', { v: .5, r: .8 }); fly(0, amp ? 3.6 : 2.5, { r: 1.2, hit: () => 0, off: q => { const p = q.p, y = floor(p.x, p.z, p.y) + .1, R = N.m1.radius * (amp ? 1.45 : 1); near(p, R, e => { const main = e === t || !t; hurt(e, pw * (main ? N.m1.big : N.m1.splash), { from: p, kb: 9, up: 3, kind: 'mace', smash: true, big: true, crit: amp, color: RED }); if (main) num(chest(e, t2).add(t3.set(0, e.hgt * .5 + 1.2, 0)), pick(['0/20', '3/20', 'F']), 'hurt'); }); wave(t2.set(p.x, y, p.z), R + 1, amp ? GO : WH, .4, 1); wave(t2.set(p.x, y, p.z), R * .7, RED, .3); paper(p, amp ? 26 : 16, 20); burst(p, 8, { shape: 'star', colors: [RED, GO], size: 1, speed: 14, life: .45 }); sfx('stamp', { v: .7, r: .8, at: p }); sfx('impact', { v: .4, at: p }); shake(amp ? .5 : .28); if (amp) stop(.03); } });
  } };
}

// ---- 1: Amplify homework. The whole pile lights up: a boost for the midterm test for a while ----
const RAISED = { ...P.up, hr: [.5, 2.7, .4], hl: [-.55, 2.55, .4], gl: 'open', lean: [-.2, 0, 0], head: [-.25, 0, 0], w: [-.2, 0, 0] };
const ampIcon = `<path d="M9 7l21-4 6 31-21 4z" fill="#fff" ${K} stroke-width="2.200" stroke-linejoin="round"/><path d="M14 13l11-2M15 18l12-2.300M16 23l9-1.700" stroke="#9fb0d6" stroke-width="2.200" stroke-linecap="round"/><path d="M22 22l9 9M31 21l-7 11" stroke="${RED}" stroke-width="3.400" stroke-linecap="round"/><path d="M38 45V31h-6l9-12 7 12h-5v14z" fill="${GO}" ${K} stroke-width="2" stroke-linejoin="round"/><path d="M4 45V36H1l5-7 5 7H8v9z" fill="${GO}" ${K} stroke-width="1.700" stroke-linejoin="round"/>`;
function amplify(me) {
  const A = N.amp; let on = 0; say(Math.random() < .6 ? 's1' : 's1b'); sfx('papers', { v: .7, r: .9 });
  return { name: 'amp', dur: .62, slow: .35, end() { me.gear.sword.scale.setScalar(1); }, step(dt, k) {
    me.pose = k < .34 ? RAISED : { ...P.cast, hr: [1.0, 1.7, .9], hl: [-1.0, 1.7, .9] }; me.poseRate = 30; me.actor.ex = k < .3 ? 'grit' : 'shout'; me.gear.sword.scale.setScalar(1 + .6 * Math.sin(cl(k / .55) * PI)); if (Math.random() < .7) { const a = rnd(TAU), r = rnd(2, 4.4); spark(me.pos.x + Math.cos(a) * r, me.pos.y + rnd(.2, 2), me.pos.z + Math.sin(a) * r, { shape: 'paper', color: pick(INKS), size: .9, vx: -Math.cos(a) * 7, vz: -Math.sin(a) * 7, vy: rnd(7, 14), life: .5 }); }
    if (on || k < .32) return; on = 1; const old = form(me, 'amp'); if (old) old.t = 0; else me.setMode({ id: 'amp', stack: true, name: { th: 'ข้อสอบกลางภาคแรงขึ้น', en: 'MIDTERM AMPLIFIED' }, icon: ic(ampIcon), color: RED, glow: GO, dur: A.time, left() { return `M1 +${Math.round(N.amp.m1 * 100)}%`; }, step(d, m) { if (Math.random() < d * 14) spark(m.pos.x + rnd(-1.5, 1.5), m.pos.y + rnd(.4, 6), m.pos.z + rnd(-1.5, 1.5), { shape: Math.random() < .5 ? 'star' : 'paper', color: pick([GO, RED, WH]), size: .8, vy: 5, life: .6 }); } });
    const p = me.pos; near(p, A.burst, e => { hurt(e, me.atk * m1(me), { from: p, kb: 8, up: 4, kind: 'splash', big: true, color: RED }); }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pages.add({ p: t2.set(p.x + Math.sin(a) * 1.4, p.y + 2.6, p.z + Math.cos(a) * 1.4), v: t3.set(Math.sin(a) * 24, 3, Math.cos(a) * 24), g: 14, life: .55, s: .9, put: spin, tilt: .2, hit: () => 'on', off: s => paper(s.p, 2, 6) }); }
    wave(t2.copy(p).setY(p.y + .1), A.burst, RED, .5, 1); wave(t2, A.burst * .7, GO, .4); pillar(p, 2.4, 14, RED, .5); num(t2.copy(p).setY(p.y + 8.4), `+${Math.round(A.m1 * 100)}%`, 'crit big'); sfx('powerup', { v: .5, r: 1.1 }); sfx('stamp', { v: .6, r: .7 }); shake(.4); flash('#ffd9d0', .2);
  } };
}

// ---- 2: Robele combo. Another maths teacher joins, stronger than Bybrum (N.duo), and heals a little every second ----
const mate = () => allies.find(q => q.id === 'robele' && !q.out);
function robele(me) {
  const D = N.duo; let did = 0; const a = me.ry + .95, p = V(me.pos.x + Math.sin(a) * 5, me.pos.y, me.pos.z + Math.cos(a) * 5), m = mark('mark', p.x, p.z, 3.4, { color: '#ffa04a' }); say(Math.random() < .6 ? 's2' : 's2b'); sfx('chalk', { v: .7 });
  return { name: 'robele', dur: 1.05, slow: .3, noTurn: true, end() { m.off(); dark(0); }, step(dt, k) {
    me.pose = k < .45 ? { ...P.raise, w: [0, 0, 0] } : { ...P.point, gl: 'point', hl: [-.9, 1.6, 1.15], hr: [.7, .8, .6], w: CARRY.w }; me.poseRate = 20; me.actor.ex = k < .45 ? 'shout' : 'happy'; light(0, tmp.set(p.x, p.y, p.z), '#c2703a', 12); if (Math.random() < .8) { const b = rnd(TAU), r = 3.2; spark(p.x + Math.cos(b) * r, p.y + .3, p.z + Math.sin(b) * r, { shape: Math.random() < .5 ? 'star' : 'pixel', color: pick(['#ffa04a', '#7fe0ff', WH]), size: .9, vy: rnd(8, 16), life: .5 }); }
    if (did || k < .45) return; did = 1; m.off(); sfx('summon', { v: .6, r: 1 }); shake(.4); if (!has('robele')) { loadRobele(); return; } const old = mate(), hp = me.max * (1 + D.hp); if (old) { old.life = old.max = D.time; old.hp = old.hp0 = hp; return; }
    const q = summon('robele', p.x, p.z, D.time, 'robele', { atk: me.atk * (1 + D.dmg), hp }); let tick = 1; setTimeout(() => say('@robele_in', .85, true), 380); q.bye = () => { if (!me.dead) say('@robele_bye', .8, true); };
    later.add({ step(d) { if (q.out || !allies.includes(q)) return true; q.atk = me.atk * (1 + D.dmg); if (me.dead) { leave('robele'); return true; } if ((tick -= d) < 0) { tick += 1; const h0 = me.hp; me.heal(me.max * D.heal); if (me.hp > h0) num(t2.copy(me.pos).setY(me.pos.y + 7), '+' + Math.round(me.hp - h0), 'heal'); for (let i = 0; i < 6; i++) spark(me.pos.x + rnd(-1.3, 1.3), me.pos.y + rnd(.6, 3), me.pos.z + rnd(-1.3, 1.3), { shape: 'heart', color: '#7dffb0', size: .9, vy: rnd(4, 7), life: .8 }); sfx('heal', { v: .16, r: 1.2 }); } return false; } });
  } };
}
// Robele stands in front of him: half of every hit goes there, as long as there is health left
function share(me, d) { const q = mate(); if (!q || !(q.hp > 0)) return d; const part = Math.round(d * N.duo.share); q.hp -= part; num(t2.copy(q.pos).setY(q.pos.y + 6.4), '-' + part, 'hurt'); burst(t2.setY(q.pos.y + 3), 5, { shape: 'star', color: '#ffa04a', size: .9, speed: 9, life: .35 }); if (q.hp <= 0) { q.hp = 0; leave('robele'); } return d - part; }

// ---- 3: Life is beautiful. One question, and there are only flowers left. Works on everybody ----
let MEADOW = null; const OPEN = { hl: [-1.05, 1.75, .65], hr: [1.05, 1.75, .65], gl: 'open', gr: 'open', lean: [-.12, 0, 0], head: [-.14, 0, 0], fl: [-.38, 0, .12], fr: [.38, 0, -.12], w: [.3, -.6, 0] }, HEART = { hl: [-.18, 1.35, .75], hr: [.18, 1.35, .75], gl: 'open', gr: 'open', lean: [.06, 0, 0], head: [.1, 0, .12], w: [.4, .5, 0] };
const petals = (p, n, r = 1, v = 6) => { for (let i = 0; i < n; i++) { const a = rnd(TAU), q = rnd(r); spark(p.x + Math.cos(a) * q, p.y + rnd(.2, 2), p.z + Math.sin(a) * q, { shape: Math.random() < .25 ? 'heart' : 'dot', color: pick(PETAL), size: rnd(.6, 1.2), end: .2, vx: rnd(-v, v), vz: rnd(-v, v), vy: rnd(3, 10), grav: 5, drag: 1.2, life: rnd(.7, 1.4) }); } };
function beautiful(me, e) {
  const L = N.life; let st = 0, w = 0, t = 0; const at = V().copy(e.pos), R = Math.max(3.4, e.r + 2.4), D = MEADOW ||= meadow(); for (const x of [...later.L]) if (x.life) { x.end(); later.L.splice(later.L.indexOf(x), 1); } say('s3'); sfx('twinkle', { v: .6 }); num(t2.copy(me.pos).setY(me.pos.y + 8.6), 'LIFE IS BEAUTIFUL?', 'bloom big');
  const over = { r: 0, g: 0, b: 0 }; G.scene.add(D); D.scale.setScalar(.01); D.u.cut.value = 0; at.y = floor(at.x, at.z, at.y + 2) + .02;
  later.add({ life: 1, step(dt) { t += dt; const T = 1.5; if (st < 2 && live(e)) { at.x = e.pos.x; at.z = e.pos.z; at.y = floor(at.x, at.z, e.pos.y + 2) + .02; e.vel.set(0, e.vel.y, 0); hold(e, .3); const g = cl((t - .3) / 1.1); e.m.u?.over?.value.set(1, .86, .95, .85 * g * g); } D.position.copy(at); const q = st < 2 ? eo(cl((t - .25) / 1.0)) : 1; D.scale.set(R * q + .01, (3.2 + R * .5) * q + .01, R * q + .01); D.rotation.y += dt * .35; D.u.cut.value = cl((t - 5.2) / .7);
    if (t < T && Math.random() < .9) petals(at, 2, R, 3); if (st < 1 && t > .3) { st = 1; wave(at, R + 3, PK, .8, 1); }
    if (st === 1 && t > .3 && t < T) { const a = t * 9; for (const s of [0, PI]) { const r = R * (1 - .5 * t / T); (s ? pinks : whites).L.length < 20 && spark(at.x + Math.cos(a + s) * r, at.y + (t - .3) * e.hgt * .8, at.z + Math.sin(a + s) * r, { shape: 'heart', color: pick(PETAL), size: 1.2, vy: 2, life: .6 }); } }
    if (st === 1 && t > T) { st = 2; const p = V().copy(at).setY(at.y + e.hgt * .45), big = e.T.boss; if (live(e)) finish(e, me.atk * L.boss, { from: me.pos, kind: 'mace', big: true, crit: true, color: PK }); e.m.u?.over?.value.set(1, .86, .95, .85); flash('#fff0f6', .55); pillar(at, R * .8, 30, PK, 1); pillar(at, R * .45, 40, WH, .8); wave(at, 16, GO, .8, 1); wave(at, 11, PK, .6); petals(p, big ? 90 : 54, 1.5, 17); num(p.setY(at.y + e.hgt + 2.4), tt('สวยงาม', 'Beautiful.'), 'bloom big');
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, v = t3.set(Math.sin(a) * rnd(7, 13), rnd(11, 18), Math.cos(a) * rnd(7, 13)); (i % 2 ? pinks : whites).add({ p: t2.set(at.x, at.y + e.hgt * .4, at.z), v, g: 17, life: 2.6, s: rnd(.9, 1.5), hit: () => 'on', put: (f, s, d) => { s.a += d * 5; place(f, s.p, .5 + Math.sin(s.a) * .4, s.a, .2, s.s * (1 - ss(1.9, 2.6, s.t))); }, land: s => { s.v.set(0, 0, 0); s.g = 0; s.p.y += .12; return 'on'; } }); } sfx('chime', { v: .8 }); sfx('sparkle', { v: .7, r: .8 }); sfx('fanfare', { v: .3, r: 1.2 }); shake(.5); stop(.09); }
    if (st === 2 && t < 5 && Math.random() < .25) petals(at, 1, R, 1.5); return t > 6; }, end() { G.scene.remove(D); if (!e.dead && !e.gone) e.m.u?.over?.value.set(0, 0, 0, 0); } });
  void over;
  return { name: 'life', dur: 2.0, slow: 0, inv: true, noTurn: true, step(dt, k) {
    me.ry = turn(me.ry, yawTo(me.pos, at), 12, dt); me.pose = k < .5 ? HEART : { ...OPEN, hip: Math.sin(k * 5) * .04 }; me.poseRate = 12; me.actor.ex = k < .5 ? 'smile' : k < 1.5 ? 'talk' : 'happy'; if (Math.random() < .5) petals(t2.copy(me.pos), 1, 1.6, 2);
    if (w || k < 1.56) return; w = 1; const old = form(me, 'life'); if (old) old.t = 0; else me.setMode({ id: 'life', stack: true, name: { th: 'LIFE IS BEAUTIFUL', en: 'LIFE IS BEAUTIFUL' }, icon: ic(lifeIcon), color: PK, glow: PK, dur: L.time, buff: { dmg: L.dmg }, left() { return `+${Math.round(L.dmg * 100)}%`; }, step(d, m) { if (Math.random() < d * 14) spark(m.pos.x + rnd(-1.5, 1.5), m.pos.y + rnd(.4, 5.4), m.pos.z + rnd(-1.5, 1.5), { shape: Math.random() < .4 ? 'heart' : 'dot', color: pick(PETAL), size: .8, vy: 3, life: .8 }); } });
    num(t2.copy(me.pos).setY(me.pos.y + 8.4), `+${Math.round(L.dmg * 100)}%`, 'crit big'); sfx('powerup', { v: .5, r: 1.3 }); wave(t2.copy(me.pos).setY(me.pos.y + .1), 9, PK, .5, 1); } };
}
export function update(dt) { later.update(dt); pages.update(dt); pinks.update(dt); whites.update(dt); updateAllies(dt); }
export function clear() { later.clear(); pages.clear(); pinks.clear(); whites.clear(); clearAllies(); }
void mix; void back;
const test = (x, y, r, s, m = `<path d="M-1 3l8 8M7 2l-7 10" stroke="${RED}" stroke-width="3.200" stroke-linecap="round"/>`) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-11-14h22v29h-22z" fill="#fff" ${K} stroke-width="2.200" stroke-linejoin="round"/><path d="M-6-10H6" ${K} stroke-width="2.400" stroke-linecap="round"/><path d="M-7-4h11M-7 1h7M-7 6h5" stroke="#9fb0d6" stroke-width="2" stroke-linecap="round"/>${m}</g>`;
const flowerI = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})">${[0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-6" rx="4.200" ry="5.400" transform="rotate(${a})" fill="${c}" ${K} stroke-width="1.700"/>`).join('')}<circle r="3.400" fill="${GO}" ${K} stroke-width="1.500"/></g>`;
const lifeIcon = `<path d="M24 45C9 34 3 26 3 17 3 10 8 5 14 5c4 0 8 2 10 6 2-4 6-6 10-6 6 0 11 5 11 12 0 9-6 17-21 28z" fill="#ffd9e8" ${K} stroke-width="2.400" stroke-linejoin="round"/>` + flowerI(24, 21, 1.15, PK) + flowerI(12, 15, .62, '#b99cff') + flowerI(37, 15, .62, '#fff');
const robIcon = `<path d="M3 43V15l27 28z" fill="#7fe0ff" ${K} stroke-width="2.400" stroke-linejoin="round"/><path d="M9 37V28l9 9z" fill="#1a3a4a" ${K} stroke-width="1.600" stroke-linejoin="round"/><path d="M19 22c0-9 5-14 13-14s13 5 13 14c0 7-5 12-13 12s-13-5-13-12z" fill="#d9a47b" ${K} stroke-width="2.200"/><path d="M18 21c-3-6 0-10 3-11 1-5 6-7 10-5 4-3 9-2 11 2 4 1 6 6 4 13-2-3-3-6-6-7-4 2-8 1-10-1-4 1-9 3-12 9z" fill="#8a5232" ${K} stroke-width="1.700"/><circle cx="27" cy="22" r="4" fill="#fff" ${K} stroke-width="1.700"/><circle cx="37.500" cy="22" r="4" fill="#fff" ${K} stroke-width="1.700"/><circle cx="27" cy="22.400" r="1.500" fill="#1a1226"/><circle cx="37.500" cy="22.400" r="1.500" fill="#1a1226"/><path d="M28 28.500q4 3 8 0" fill="none" ${K} stroke-width="2" stroke-linecap="round"/>`;
export default {
  id: 'brum', ready: true, ticket: true, model: 'brum', color: TE, voice: 'brum', reach: N.reach, load: loadRobele, share, draw: drawAllies, name: { th: 'บายบรัม', en: 'Bybrum' }, tip: ['เก็บ Life is beautiful ไว้ใช้กับบอส', 'save Life is beautiful for a boss'], role: { th: 'อาจารย์ผู้ออกข้อสอบ', en: 'He writes the midterm' },
  about: { th: 'แจกข้อสอบกลางภาคแบบไม่ทันตั้งตัว มีโรเบเลครูคณิตอีกคนคอยช่วยและรักษา และถ้าเขาถามว่า "ชีวิตนี้สวยงามไหม" ศัตรูตรงหน้าจะเหลือแค่ดอกไม้', en: 'He hands out midterm tests when nobody is ready. Robele, another maths teacher, fights beside him and heals him. And when he asks "Life is beautiful?", only flowers are left of the enemy in front of him.' },
  hp: lv => 260 + 37 * lv, atk: lv => 21 + 4.2 * lv, atkTime: N.atkTime, basic, update, clear, rest: CARRY, stance: { ...CARRY, fl: [-.38, 0, .2], fr: [.4, 0, -.25], hip: -.08 },
  gear(me) { const s = stack(), w = elytra('base'); me.actor.wp.add(s); me.actor.back.add(w); me.elytra = w; return { sword: s }; },
  m1: { name: { th: 'สอบกลางภาค', en: 'Midterm test' }, icon: ic(test(31, 21, 16, .92, '') + test(18, 25, -12, 1.12)), desc: { th: 'ปาข้อสอบ 1 แผ่น 2 แผ่น แล้วฟาดทั้งชุดลงไปทีเดียว ระเบิดเป็นวงและทำลายโล่', en: 'Throws one test page, then two, then slams down the whole test at once. That one hits everyone near and breaks shields.' } },
  skills: [
    { id: 's1', name: { th: 'ขยายการบ้าน', en: 'Amplify homework' }, cd: N.amp.cd, lv: N.amp.lv, range: N.amp.burst, cast: amplify, icon: ic(ampIcon), desc: { th: `ข้อสอบกลางภาคแรงขึ้น +${Math.round(N.amp.m1 * 100)}% นาน ${N.amp.time} วินาที แผ่นใหญ่ขึ้น ปาได้มากขึ้น และโดนตัวข้างๆ ด้วย ตอนกดใช้กระดาษจะกระจายใส่ทุกตัวรอบๆ`, en: `The midterm test hits +${Math.round(N.amp.m1 * 100)}% harder for ${N.amp.time} seconds: bigger pages, more of them, and they hit the neighbours too. A blast of paper strikes everyone near when it starts.` } },
    { id: 's2', show: 9, name: { th: 'คอมโบโรเบเล', en: 'Robele combo' }, cd: N.duo.cd, lv: N.duo.lv, range: 46, cast: robele, icon: ic(robIcon), desc: { th: `เรียกโรเบเล ครูคณิตอีกคน มาสู้ด้วย ${N.duo.time} วินาที พลังโจมตี +${Math.round(N.duo.dmg * 100)}% เลือด +${Math.round(N.duo.hp * 100)}% ฟื้นเลือดให้คุณ ${Math.round(N.duo.heal * 100)}% ทุกวินาที และรับความเสียหายแทนครึ่งหนึ่ง`, en: `Calls Robele, another maths teacher, for ${N.duo.time} seconds, with +${Math.round(N.duo.dmg * 100)}% damage and +${Math.round(N.duo.hp * 100)}% health. Robele heals you ${Math.round(N.duo.heal * 100)}% every second and takes half of every hit for you.` } },
    { id: 's3', need: true, show: 6, name: { th: 'ชีวิตนี้สวยงาม', en: 'Life is beautiful' }, cd: N.life.cd, lv: N.life.lv, range: N.life.range, cast: beautiful, icon: ic(lifeIcon), desc: { th: `ถามศัตรูว่า "ชีวิตนี้สวยงามไหม" แล้วศัตรูตัวนั้นกลายเป็นดอกไม้ทันที บอสกับตัวใหญ่พิเศษโดน ${Math.round(N.life.boss * 100)}% ของพลังโจมตีแทน จากนั้นความเสียหายของคุณ +${Math.round(N.life.dmg * 100)}% นาน ${N.life.time} วินาที`, en: `Asks one enemy "Life is beautiful?" and turns it into flowers at once. Bosses and elites take ${Math.round(N.life.boss * 100)}% of your attack instead. After that you deal +${Math.round(N.life.dmg * 100)}% damage for ${N.life.time} seconds.` } }
  ]
};
