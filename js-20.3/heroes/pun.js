// Poont: netherite sword M1, Triple hit, Elytra mace, Playful massacre
import * as THREE from 'three';
import { G, SUN } from '../gfx.js';
import { V } from '../shape.js';
import { P, keys, lp } from '../rig.js';
import { S } from '../state.js';
import { sword, mace, elytra, crystal } from './gear.js';
import { spark, burst, dust, mark, wave, slash, trail, pillar, num, shake, stop, flash, light, dark } from '../fx.js';
import { floor, h } from '../world.js';
import { hurt, foes, chest } from '../enemies.js';
import { sfx, say } from '../audio.js';
import { cl, mix, ss, eo, back, PI, TAU, rnd, tt, turn } from '../util.js';
const CY = '#5fd3ff', NE = '#8d7f95', GOLD = '#ffd23f'; let PU = '#b18cff', C3 = CY;
// the wemmbu skin: violet swords and mace, and crystals and a crown with every smash
let wem = false; const theme = me => { wem = me?.skin === 'wemmbu'; PU = wem ? '#a54dff' : '#b18cff'; C3 = wem ? '#ff9dfa' : CY; };
const COL = { netherite: { t: '#a79ab0', l: '#7a6a88', n: '#e6dcec', b: ['#4b434d', '#8d8190', '#ffffff'] }, diamond: { t: '#6ff5e6', l: '#2fd8c8', n: '#7df3e4', b: ['#35d6c6', '#d8fffa'] }, wem_n: { t: '#a56bff', l: '#7a3cf0', n: '#d3b4ff', b: ['#5a2fa0', '#8f5cf0', '#ffffff'] }, wem_d: { t: '#ff9dfa', l: '#d83cf0', n: '#ffc4fc', b: ['#e45cf0', '#ffe3ff'] } };
// ---- the numbers (easy to tune) ----
export const N = { atkTime: .625, reach: 6.6, triple: { neth: 1.7, dia: 1.4, cd: 15, lv: 0, range: 46, deflect: .5 }, elytra: { hit: 9, splash: 4, radius: 13, cd: 30, lv: 25, range: 52 }, massacre: { hit: 7, splash: 1.2, radius: 5, cd: 120, lv: 50, range: 56 } };

const fly = []; // everything the hero has thrown
const tmp = V(), t2 = V();
export function update(dt) { for (let i = fly.length - 1; i >= 0; i--) if (fly[i].step(dt) === true) { fly[i].end?.(); fly.splice(i, 1); } }
export const clear = () => { for (const f of fly) f.end?.(); fly.length = 0; };

// ---- M1 ----
export function basic(me) {
  const c = me.charge, full = c > .9, t = S.target, air = me.state === 'air' && me.vel.y < 0, sprint = me.sprint && !air; me.charge = 0; me.combo = (me.combo + 1) % 3; const down = air || me.combo === 2, K = down ? [[0, P.up], [.09, P.up], [.17, P.down], [.36, P.down], [.5, P.ready]] : me.combo ? [[0, P.slashA], [.05, P.slashA], [.15, P.slashB], [.32, P.slashB], [.48, P.ready]] : [[0, P.wind], [.06, P.wind], [.16, P.slashA], [.33, P.slashA], [.48, P.ready]]; let hit = false; const face = t && t.pos.distanceTo(me.pos) < 16 ? Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z) : null; if (face !== null) me.ry = face; const d = t ? t.pos.distanceTo(me.pos) - t.r : 99, lunge = d < 13 && d > 3 ? Math.min(1, (d - 2.6) / 7) * 42 : sprint ? 16 : 5; sfx('slash', { v: .5, r: rnd(.92, 1.1) }); if (full && Math.random() < .3) say(['a1', 'a2', 'a3'][me.combo], .6);
  return { name: 'atk', dur: .48, cancel: .3, step(dt, k) {
    if (k < .16) { me.vel.x = Math.sin(me.ry) * lunge; me.vel.z = Math.cos(me.ry) * lunge; } else { me.vel.x *= .8; me.vel.z *= .8; } me.pose = keys(K, k); me.poseRate = 60; me.actor.ex = 'grit';
    if (!hit && k > .1) { hit = true; const o = me.actor.at(1, 0, .6, .2); slash(o, me.ry, down ? PI / 2 : me.combo ? -.25 : .3, 5.4, full ? wem ? '#d9b8ff' : '#cfe8ff' : '#aab3cc', .22, down ? 2.6 : 3.1, me.combo === 1); strike(me, full, air, sprint, c); }
  } };
}
function strike(me, full, crit, sprint, c) {
  const base = me.atk * (.2 + .8 * c * c), fx = Math.sin(me.ry), fz = Math.cos(me.ry), L = []; for (const e of foes()) { const dx = e.pos.x - me.pos.x, dz = e.pos.z - me.pos.z, d = Math.hypot(dx, dz) - e.r, a = (dx * fx + dz * fz) / (Math.hypot(dx, dz) || 1); if (d < N.reach && (a > .3 || d < 1) && Math.abs(e.pos.y - me.pos.y) < 7) L.push([d + (e === S.target ? -4 : 0), e]); } if (!L.length) return; L.sort((a, b) => a[0] - b[0]);
  L.forEach(([, e], i) => { if (i && (!full || crit || sprint)) return; const dmg = i ? base * .5 : base * (crit && full ? 1.5 : 1); hurt(e, dmg, { from: me.pos, kb: (sprint ? 26 : 11) * (.5 + .5 * c), crit: crit && full && !i, kind: 'sword' }); }); const p = chest(L[0][1]);
  if (crit && full) { burst(p, 12, { shape: 'star', colors: ['#fff3c4', '#ffd23f'], size: .9, speed: 14, life: .5 }); sfx('clang', { v: .35, r: 1.4 }); } else if (full && !sprint) { const m = me.pos.clone().lerp(L[0][1].pos, .7); m.y = me.pos.y + 2.6; slash(m, me.ry, 0, 4.4, '#ffffff', .3, 2.4, false, .3); } sfx(sprint ? 'kick' : 'punch', { v: .55, r: rnd(.95, 1.15) }); burst(p, full ? 9 : 4, { shape: 'pixel', colors: wem ? ['#8f5cf0', '#ffffff', '#ffd23f'] : ['#ff5a5a', '#ffffff', '#ffb0b0'], size: .38, speed: 11, grav: 20 }); shake(full ? .22 : .1); if (full) stop(.045);
}

// ---- 1: Triple hit ----
function throwSword(me, kind, e, i) {
  kind = wem ? kind === 'diamond' ? 'wem_d' : 'wem_n' : kind; const Q = COL[kind], dia = kind.endsWith('d'), m = sword(kind), from = me.actor.at(0, 0, -.55, 1.15), dir = V(Math.sin(me.ry), .1, Math.cos(me.ry)), col = Q.t; m.position.copy(from); m.scale.setScalar(.3); G.scene.add(m); const tr = trail(col, .5), goal = V(), q = new THREE.Quaternion(), up = V(0, 1, 0), dmg = me.atk * N.triple[dia ? 'dia' : 'neth']; let t = 0, stuck = 0, bounce = null, sp = 46; const side = [-.5, .5, 0][i];
  burst(from, 7, { shape: 'dot', colors: ['#d8f6ff', '#ffffff'], size: .5, speed: 9, life: .35 }); sfx('squirt', { v: .7, r: 1.05 + i * .1 }); sfx('shing', { v: .3, r: 1.3 }); light(1, from, Q.l, 10);
  if (!e) goal.copy(me.pos).addScaledVector(dir, 34).setY(me.pos.y + 1.5);
  fly.push({ step(dt) {
    t += dt; if (bounce) { bounce.v.y -= 44 * dt; m.position.addScaledVector(bounce.v, dt); m.rotateX(dt * 19); m.rotateZ(dt * 11); tr.add(m.position); return t > bounce.t; } if (stuck) { m.scale.setScalar(Math.max(.01, 1.05 * cl((stuck - t) * 3))); return t > stuck; }
    m.scale.setScalar(mix(.3, 1.05, eo(t * 7))); if (e) { if (e.dead && !e.gone) { goal.copy(e.pos); e = null; } else if (e.gone) e = null; else chest(e, goal); } const w = goal.clone().sub(m.position), L = w.length(); sp += dt * 60; const v = w.divideScalar(L || 1); if (t < .35) v.addScaledVector(t2.set(Math.cos(me.ry), .35, -Math.sin(me.ry)), side * (1 - t / .35)).normalize(); m.position.addScaledVector(v, Math.min(L, sp * dt)); q.setFromUnitVectors(up, v); m.quaternion.copy(q); m.rotateY(t * 16); tr.add(m.position); if (Math.random() < .5) spark(m.position, { shape: 'pixel', color: col, size: .3, life: .4, grav: 8 }); light(1, m.position, Q.l, 9);
    if (L < 1.7 + (e ? e.r * .6 : 0)) {
      if (!e) { stuck = t + 1.1; tr.end(); m.quaternion.setFromUnitVectors(up, t2.set(v.x * .4, -1, v.z * .4).normalize()); m.position.y = floor(m.position.x, m.position.z, m.position.y + 1) + 2.2; dust(tmp.copy(m.position).setY(m.position.y - 2), 5, .6); sfx('clang', { v: .3 }); return false; }
      if (e.shield > 0 && Math.random() < N.triple.deflect) { // the shield knocks the sword away
        me.deflected = (me.deflected || 0) + 1; bounce = { t: t + 1, v: V(-v.x * 13 + rnd(-8, 8), rnd(17, 23), -v.z * 13 + rnd(-8, 8)) }; e.block = .4; num(m.position, tt('ปัดได้!', 'Blocked!'), 'block'); burst(m.position, 12, { shape: 'streak', colors: ['#fff3c4', '#ffffff'], size: .7, speed: 20, life: .3 }); sfx('clang', { v: .9, r: 1.15 }); if (Math.random() < .5) say('defl'); return false; }
      me.landed = (me.landed || 0) + 1; hurt(e, dmg, { from: from, kb: 8, kind: 'throw', color: Q.n, pierce: true }); burst(m.position, 12, { shape: 'pixel', colors: Q.b, size: .42, speed: 14, grav: 24 }); burst(m.position, 5, { shape: 'streak', color: '#ffffff', size: .8, speed: 24, life: .22 }); sfx('slash', { v: .7, r: 1.2 }); sfx('impact', { v: .3, r: 1.5 }); shake(.25); stop(.03); return true; }
    if (t > 3) return true;
  }, end() { G.scene.remove(m); tr.end(); dark(1); } });
}
function triple(me, e) {
  let n = 0; const T = [.26, .5, .74], K = ['netherite', 'diamond', 'netherite']; say(Math.random() < .5 ? 's1' : 's1b'); if (e) me.ry = Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z);
  return { name: 'triple', dur: 1.05, slow: .3, noTurn: true, step(dt, k) { if (e && !e.dead) me.ry = turn(me.ry, Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z), 14, dt); const i = T.findIndex(q => Math.abs(k - q) < .09), wait = T.some(q => q > k); me.pose = i >= 0 && k >= T[i] - .02 ? P.spit : wait ? P.inhale : P.ready; me.poseRate = 34; me.actor.ex = i >= 0 ? 'spit' : 'wide'; if (n < 3 && k >= T[n]) { throwSword(me, K[n], e && !e.dead ? e : null, n); n++; shake(.12); } } };
}

// ---- 2: Elytra mace ----
function elytraMace(me, e) {
  const goal = V(), from = me.pos.clone(), top = V(), H = 25; let phase = 0, mk = null, tr = null; const aim = () => { if (e && !e.gone) goal.copy(e.pos); else if (!phase && !e) goal.set(me.pos.x + Math.sin(me.ry) * 15, 0, me.pos.z + Math.cos(me.ry) * 15); goal.y = floor(goal.x, goal.z, goal.y + (e ? 1 : 60)); return goal; }; aim(); say('s2'); sfx('powerup', { v: .4, r: 1.2 }); me.hold('mace'); burst(me.actor.at(1, 0, 1, 0), 14, { shape: 'star', colors: [PU, '#ffffff'], size: .9, speed: 9 });
  return { name: 'elytra', dur: 2.35, free: true, inv: true, noTurn: true, end() { mk?.off(); tr?.end(); me.wings = 0; me.hold('sword'); dark(0); }, step(dt, k) {
    const near = e ? e.r * .7 + 1.2 : 0; aim(); me.vel.set(0, 0, 0); me.ry = turn(me.ry, Math.atan2(goal.x - me.pos.x, goal.z - me.pos.z), 12, dt);
    if (k < .4) { me.wings = back(k / .32); me.pose = k < .22 ? P.kneel : P.raise; me.poseRate = 18; me.actor.ex = 'grin'; if (k > .3 && Math.random() < .7) spark(me.pos.x + rnd(-1, 1), me.pos.y + .4, me.pos.z + rnd(-1, 1), { shape: 'puff', color: '#ffffff', size: .8, end: 1.6, life: .4 }); return; }
    if (k < 1.02) { if (phase === 0) { phase = 1; from.copy(me.pos); sfx('jet', { v: .5, r: 1.3 }); sfx('whoosh', { v: .8 }); dust(me.pos, 14, 1); wave(me.pos, 7, '#ffffff'); mk = mark('mark', goal.x, goal.z, N.elytra.radius * .5, { color: '#ff5a5a' }); tr = trail(PU, .9); } const q = (k - .4) / .62, u = eo(q); me.pos.x = mix(from.x, mix(from.x, goal.x, .55), u); me.pos.z = mix(from.z, mix(from.z, goal.z, .55), u); me.pos.y = mix(from.y, Math.max(from.y, goal.y) + H, u); top.copy(me.pos); me.pose = { ...P.hover, rx: -.25 + .9 * (1 - q), hl: [-.6, .6, -.4], hr: [.5, .7, -.4], w: [2.4, 0, 0] }; me.poseRate = 22; me.spin = q < .8 ? q / .8 * TAU : 0; me.flap = Math.sin(k * 26) * .7; me.actor.ex = 'shout'; mk.move(goal.x, goal.z, goal.y); for (let i = 0; i < 2; i++) spark(me.pos.x + rnd(-.6, .6), me.pos.y - .6, me.pos.z + rnd(-.6, .6), { shape: 'pixel', color: [GOLD, '#ff8a5c', '#ffffff'][i], size: .5, vy: -9, life: .5 }); tr.add(me.actor.at(1, 0, .4, -.4)); return; }
    if (k < 1.28) { me.spin = 0; me.pose = P.up; me.poseRate = 26; me.pos.y = top.y + Math.sin((k - 1.02) / .26 * PI) * 1.2; me.flap = 0; me.wings = 1; mk.move(goal.x, goal.z, goal.y); me.actor.ex = 'grit'; if (phase === 1) { phase = 2; sfx('shing', { v: .8 }); say('s2b'); burst(me.actor.at(8, 0, -.2, 0), 8, { shape: 'star', colors: ['#ffffff', '#a9b9ff'], size: 1.2, speed: 6 }); top.copy(me.pos); } return; }
    if (phase === 2) { phase = 3; top.copy(me.pos); sfx('fall', { v: .5, r: 1.6 }); } if (phase === 3) { const q = cl((k - 1.28) / .3), u = q * q, dx = goal.x - top.x, dz = goal.z - top.z, L = Math.hypot(dx, dz) || 1; me.pos.set(goal.x - dx / L * near, 0, goal.z - dz / L * near).lerp(tmp.copy(top).setY(0), 1 - u); me.pos.y = mix(top.y, goal.y + (e ? .3 : 0), u); me.pose = P.dive; me.poseRate = 30; me.wings = .35; me.actor.ex = 'shout'; tr.add(me.actor.at(1, 0, .4, -.4)); light(0, me.pos, wem ? '#8a2cff' : '#7a6aff', 16); if (q >= 1) { phase = 4; mk.off(); slam(me, goal, e); } return; }
    me.pose = P.smash; me.poseRate = 40; me.wings = Math.max(0, me.wings - dt * 2.4); me.actor.ex = 'grin'; me.pos.y = floor(me.pos.x, me.pos.z, me.pos.y + 1); if (k > 1.95) { me.pose = P.ready; me.poseRate = 12; } } };
}
function slam(me, g, e) {
  const A = me.atk; if (e && !e.dead) hurt(e, A * N.elytra.hit, { from: me.pos, kb: 10, kind: 'mace', big: true, smash: true }); let n = 0; for (const q of foes()) if (q !== e) { const d = Math.hypot(q.pos.x - g.x, q.pos.z - g.z) - q.r; if (d < N.elytra.radius && Math.abs(q.pos.y - g.y) < 9) { hurt(q, A * N.elytra.splash * (1 - .4 * cl(d / N.elytra.radius)), { from: g, kb: 30, kind: 'mace', smash: true, up: 14 }); n++; } } me.splashed = n;
  const p = g.clone(); wave(p, N.elytra.radius, '#ffffff', .5, 1); wave(p, N.elytra.radius * 1.35, PU, .7, 1); mark('splat', p.x, p.z, 8, { color: '#5a4f80', life: 2.2, y: p.y }); pillar(p, 4, 26, wem ? '#c38bff' : '#b9a8ff', .55); dust(p, 26, 2, { speed: 24, size: 2.2 }); burst(p.clone().setY(p.y + 1), 34, { shape: 'pixel', colors: wem ? ['#8f5cf0', '#e08bff', '#ffd23f', '#ffffff'] : ['#8a7f9a', '#c4b8d8', '#6d5a4a', '#ffffff'], size: .8, speed: 26, grav: 46, up: true, life: 1.1 }); burst(p.clone().setY(p.y + 2), 12, { shape: 'streak', color: '#ffffff', size: 1.6, speed: 40, life: .3 }); sfx('slam', { v: 1 }); sfx('boom', { v: .7 }); shake(1.2); stop(.11); flash(wem ? '#d9b0ff' : '#ffffff', .5); setTimeout(() => dark(0), 160); if (wem) { crystals(p, 7.5, 11, 1.25); wave(p, N.elytra.radius * 1.7, '#ff9dfa', .8, 1); num(p.clone().setY(p.y + 8), 'MACE ATTACK!', 'big wem'); sfx('glass', { v: .35, r: .8 }); }
}
// a ring of violet crystals shoots up around the spot, then shatters; a golden crown of stars on top
const CRY = []; function crystals(c, r, n, s = 1) {
  const L = []; for (let i = 0; i < n; i++) { const o = CRY.find(q => !q.busy) || (CRY.push(crystal()), CRY[CRY.length - 1]), a = i / n * TAU + rnd(-.12, .12), R = r * rnd(.8, 1.1), x = c.x + Math.sin(a) * R, z = c.z + Math.cos(a) * R, k = s * rnd(.75, 1.25); o.busy = true; o.u.cut.value = 0; o.scale.setScalar(k); o.rotation.set(Math.cos(a) * .42, rnd(TAU), -Math.sin(a) * .42); G.scene.add(o); L.push({ o, x, z, y: floor(x, z, c.y + 2), k, d: i * .012 }); } let t = 0, off = false;
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spark(c.x + Math.sin(a) * 1.6, c.y + 4, c.z + Math.cos(a) * 1.6, { shape: 'star', color: GOLD, size: 1.1 * s, vx: Math.sin(a) * 5, vz: Math.cos(a) * 5, vy: 9, life: .7 }); }
  fly.push({ step(dt) { t += dt; for (const q of L) { const u = eo((t - q.d) * 7); q.o.position.set(q.x, q.y + (u - 1) * 3.4 * q.k, q.z); if (t > .75) q.o.u.cut.value = cl((t - .75) * 4); } if (!off && t > .75) { off = true; for (const q of L) burst(tmp.set(q.x, q.y + 1.6 * q.k, q.z), 4, { shape: 'pixel', colors: ['#b98cff', '#e08bff', '#ffffff'], size: .45, speed: 10, grav: 22, life: .6 }); } return t > 1.02; }, end() { for (const q of L) { G.scene.remove(q.o); q.o.busy = false; } } });
}

// ---- 3: Playful massacre ----
// Which enemy should the next mace hit? The chosen enemy first, as long as it still needs it. A mace it does not need goes to someone else.
export function nextMace(first, list, will) { const need = q => q && !q.dead && q.hp - (will.get(q) || 0) > .5; if (need(first)) return first; const o = list.filter(q => q !== first && need(q)); if (o.length) { const c = first ? first.pos : null; return c ? o.sort((a, b) => a.pos.distanceTo(c) - b.pos.distanceTo(c))[0] : o[0]; } return first && !first.gone ? first : null; }
function massacre(me, e) {
  const from = me.pos.clone(), M = [], will = new Map(), dmg = me.atk * N.massacre.hit, hitAt = [1.35, 1.85, 2.35]; let n = 0, first = e, mk = []; say('s3'); sfx('summon', { v: .5 }); flash('#b18cff', .3); me.hits = [];
  const H = 14, range = () => foes().filter(q => q.pos.distanceTo(from) < N.massacre.range);
  return { name: 'massacre', dur: 3.3, free: true, inv: true, noTurn: true, end() { for (const m of M) if (!m.gone) { G.scene.remove(m.o); m.tr?.end(); } mk.forEach(q => q.off()); me.wings = 0; me.hold('sword'); dark(0); me.vel.y = 0; }, step(dt, k) {
    me.vel.set(0, 0, 0); me.hold(null); const base = floor(from.x, from.z, from.y + 1); me.pos.y = mix(from.y, base + H, eo((k - .15) / .6)) + Math.sin(k * 3) * .35 * ss(.6, 1, k); me.wings = back(k / .35); me.flap = Math.sin(k * 11) * .55; if (first && !first.gone) me.ry = turn(me.ry, Math.atan2(first.pos.x - me.pos.x, first.pos.z - me.pos.z), 8, dt); const th = hitAt.findIndex(q => k > q - .12 && k < q + .2); me.pose = k < .3 ? P.kneel : th >= 0 ? { ...P.cast, fl: [-.28, .35, .15], fr: [.26, .6, .25], hip: 0, al: .5, ar: .6 } : { ...P.raise, fl: [-.28, .35, .15], fr: [.26, .6, .25], al: .5, ar: .6 }; me.poseRate = 16; me.actor.ex = th >= 0 ? 'shout' : 'grin'; light(0, me.pos, '#8a6aff', 26);
    for (let i = 0; i < 3; i++) if (!M[i] && k > .5 + i * .2) { const o = mace(wem ? 'wem' : 'base'); o.scale.setScalar(.1); G.scene.add(o); M[i] = { o, i, t: 0 }; sfx('pop', { v: .8, r: .8 + i * .2 }); sfx('sparkle', { v: .3, r: 1 + i * .15 }); }
    for (const m of M) if (m && !m.go) { m.t += dt; const a = m.i / 3 * TAU + k * 2.6, r = 4.2; m.o.position.set(me.pos.x + Math.cos(a) * r, me.pos.y + 5 + Math.sin(k * 4 + m.i) * .5, me.pos.z + Math.sin(a) * r); m.o.rotation.set(Math.sin(k * 5 + m.i) * .3, k * 5, .3); m.o.scale.setScalar(2 * back(m.t / .3)); if (Math.random() < .35) spark(m.o.position.x + rnd(-1, 1), m.o.position.y + rnd(0, 4), m.o.position.z + rnd(-1, 1), { shape: 'star', color: [PU, '#ffffff', C3][m.i], size: .7, life: .4 }); }
    if (n < 3 && k > hitAt[n]) { const list = range(); if (!first || first.gone || first.dead && !list.includes(first)) first = first && !first.gone ? first : list.sort((a, b) => a.pos.distanceTo(from) - b.pos.distanceTo(from))[0] || null; const q = nextMace(first, list, will), m = M[n]; if (q) will.set(q, (will.get(q) || 0) + dmg); me.hits.push(q); m.go = true; n++; if (n === 2) say('s3b'); toss(me, m, q, dmg, from, () => will.set(q, (will.get(q) || 0) - dmg)); }
    if (k > 2.9) me.wings = mix(1, .3, (k - 2.9) / .4); } };
}
function toss(me, m, e, dmg, from, landed) {
  const a = m.o.position.clone(), g = V(); let t = 0; m.tr = trail([PU, '#ffffff', C3][m.i], 1.3); const spot = () => { if (e && !e.gone) g.copy(e.pos); else if (!g.x) g.set(from.x + Math.sin(me.ry) * 12, 0, from.z + Math.cos(me.ry) * 12); g.y = floor(g.x, g.z, g.y + 3); }; spot(); const mk = mark('mark', g.x, g.z, 3.4, { color: PU, y: g.y }); sfx('whoosh', { v: .9, r: .8 + m.i * .12 });
  fly.push({ step(dt) { t += dt; const k = cl(t / .36), u = k * k * k; spot(); mk.move(g.x, g.z, g.y); const lift = Math.sin(k * PI) * 4; m.o.position.lerpVectors(a, tmp.copy(g).setY(g.y + (e ? e.hgt * .5 : 0)), u); m.o.position.y += lift; m.o.rotation.set(k * 13, 0, PI * .8 * k); m.tr.add(m.o.position); if (k < 1) return; landed(); if (e && !e.dead) hurt(e, dmg, { from: a, kb: 8, kind: 'mace', big: true, smash: true, up: 8 }); for (const q of foes()) if (q !== e && Math.hypot(q.pos.x - g.x, q.pos.z - g.z) - q.r < N.massacre.radius) hurt(q, me.atk * N.massacre.splash, { from: g, kb: 14, kind: 'splash' });
      wave(g, 9, '#ffffff', .45, .5); wave(g, 6, PU, .6, .5); pillar(g, 2.6, 20, PU, .4); mark('splat', g.x, g.z, 4.6, { color: '#5a4f80', life: 1.6, y: g.y }); dust(g, 14, 1.4, { speed: 16, size: 1.7 }); burst(tmp.copy(g).setY(g.y + 1.5), 20, { shape: 'pixel', colors: ['#77738a', '#a9b9ff', '#ffffff'], size: .65, speed: 20, grav: 40, up: true, life: .9 }); if (wem) { crystals(g, 4.4, 6, .85); wave(g, 11, '#ff9dfa', .6, 1); num(tmp.copy(g).setY(g.y + 7), ['MACE!', 'MACE!!', 'MACE ATTACK!'][m.i], 'big wem'); } sfx('slam', { v: .8, r: 1.1 }); sfx('impact', { v: .6, r: .9 + m.i * .1 }); shake(.8); stop(.06); return true; }, end() { m.gone = true; mk.off(); m.tr.end(); G.scene.remove(m.o); } });
}
void SUN; void h; void lp; void NE; void TAU;

const ic = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`;
const blade = (x, y, r, a, b) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-2.6 4V-17L0-21l2.6 4V4z" fill="${a}" stroke="#1a1226" stroke-width="1.6"/><path d="M0 4v-23l2.6 3.4V4z" fill="${b}"/><path d="M-6 3h12v3.4H-6z" fill="${b}" stroke="#1a1226" stroke-width="1.6"/><path d="M-1.6 7h3.2v7h-3.2z" fill="#8a5a34" stroke="#1a1226" stroke-width="1.4"/></g>`;
const mc = (x, y, s, r) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-1.8 0h3.6v18h-3.6z" fill="#9fb0ee" stroke="#1a1226" stroke-width="2"/><path d="M-8-15H8V1H-8z" fill="#77738a" stroke="#1a1226" stroke-width="2.4"/><path d="M-3-10h6v6h-6z" fill="#c9d4ff"/></g>`;
export default {
  id: 'pun', ready: true, model: 'pun', color: CY, name: { th: 'Poont', en: 'Poont' }, tip: ['ถุยดาบ 3 เล่ม', 'spit 3 swords'], role: { th: 'นักดาบสายบล็อก', en: 'Block-sword fighter' },
  about: { th: 'ถุยดาบได้ บินได้ ทุบได้ แต่การบ้านยังไม่ได้ทำ', en: 'Can spit swords, fly and smash. Has not done the homework.' },
  hp: lv => 220 + 32 * lv, atk: lv => 20 + 4 * lv, atkTime: N.atkTime, basic, update, clear, load: theme,
  gear(me) { const v = me.skin === 'wemmbu', s = sword(v ? 'wem_n' : 'netherite'), m = mace(v ? 'wem' : 'base'), w = elytra(v ? 'wem' : 'base'); s.rotation.y = PI / 2; m.scale.setScalar(1.15); me.actor.wp.add(s, m); me.actor.back.add(w); m.visible = false; me.elytra = w; return { sword: s, mace: m }; },
  m1: { name: { th: 'ดาบเนเธอร์ไรต์', en: 'Netherite sword' }, icon: ic(blade(24, 27, 38, '#6a5f6b', '#3a333d')), desc: { th: 'รอหลอดชาร์จเต็มก่อนฟันจะแรงสุด ยืนฟัน = ฟันกวาดโดนหลายตัว กระโดดแล้วฟันตอนตก = คริติคอล 1.5 เท่า วิ่งฟัน = กระเด็นไกล', en: 'Let the charge ring fill for a full-power hit. Standing: sweep that hits a group. Falling: 1.5x critical. Sprinting: big knockback.' } },
  skills: [
    { id: 's1', name: { th: 'ทริปเปิลฮิต', en: 'Triple hit' }, cd: N.triple.cd, lv: N.triple.lv, range: N.triple.range, cast: triple, icon: ic(blade(12, 30, -28, '#6a5f6b', '#3a333d') + blade(36, 30, 28, '#6a5f6b', '#3a333d') + blade(24, 27, 0, '#7df3e4', '#2ab7aa')), desc: { th: 'ถุยดาบ 3 เล่มใส่เป้าหมาย เนเธอร์ไรต์ 2 เพชร 1 ถ้าศัตรูมีโล่ แต่ละเล่มมีโอกาสโดนปัด 50%', en: 'Spits 3 swords at the target: 2 netherite, 1 diamond. An enemy with a shield has a 50% chance to deflect each one.' } },
    { id: 's2', name: { th: 'อีไลตร้าเมซ', en: 'Elytra mace' }, cd: N.elytra.cd, lv: N.elytra.lv, range: N.elytra.range, cast: elytraMace, icon: ic(`<path d="M22 14C12 6 4 12 4 26l6-3 1 6 5-4 2 6 4-9zM26 14c10-8 18-2 18 12l-6-3-1 6-5-4-2 6-4-9z" fill="#b9b3d6" stroke="#1a1226" stroke-width="2"/>` + mc(24, 27, .95, 0)), desc: { th: 'ใส่อีไลตร้าบินขึ้นฟ้า แล้วเอาค้อนทุบเป้าหมายแรงมาก ศัตรูรอบๆ โดนลูกหลงด้วย', en: 'Puts on an elytra, flies up and smashes the target with a mace for massive damage, with splash damage to enemies nearby.' } },
    { id: 's3', name: { th: 'สนุกกันให้ยับ', en: 'Playful massacre' }, cd: N.massacre.cd, lv: N.massacre.lv, range: N.massacre.range, cast: massacre, icon: ic(mc(11, 24, .72, -24) + mc(37, 24, .72, 24) + mc(24, 20, .95, 0)), desc: { th: 'ลอยกลางอากาศด้วยอีไลตร้า แล้วเรียกค้อน 3 อันทุบ 3 ครั้ง ถ้าเป้าหมายใกล้ตายจนไม่ต้องใช้ครบ ค้อนที่เหลือจะไปหาศัตรูตัวอื่นเอง', en: 'Hovers with the elytra while 3 summoned maces hit 3 times. Maces the target does not need fly to other enemies.' } }
  ]
};
