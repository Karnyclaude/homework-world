// Prize: fights with his head (M1), Shiny bald head, Im so fucking scared, B.E.S.T
import * as THREE from '../lib/three.module.min.js';
import { G } from '../gfx.js';
import { V } from '../shape.js';
import { P, keys } from '../rig.js';
import { S } from '../state.js';
import { elytra } from './gear.js';
import { spark, burst, dust, mark, wave, slash, trail, pillar, num, shake, stop, flash, light, dark } from '../fx.js';
import { floor } from '../world.js';
import { hurt, foes, chest, scare } from '../enemies.js';
import { summon, updateAllies, clearAllies, drawAllies, loadBest, allies, has, wait4 } from '../allies.js';
import { CAM } from '../player.js';
import { I } from '../input.js';
import { sfx, say } from '../audio.js';
import { cl, mix, eo, PI, TAU, rnd, tt, turn, emit } from '../util.js';
const CY = '#8fe6ff', GOLD = '#ffd23f', PK = '#ff7f9f', BL = '#7fa8ff';
// ---- the numbers (easy to tune). Damage is a multiple of the attack stat ----
export const N = {
  atkTime: .66, combo: { nod: .85, sweep: .85, smash: 1.6, side: .7 },
  bald: { min: 1.3, max: 6, full: 1.5, keep: 2.5, near: 13, far: 30, width: 2.7, speed: 92, kb: [18, 46], cd: 12, lv: 0 }, // full: seconds until the bar is full, keep: how long he can hold it
  scared: { cut: .8, time: 8, boss: 4, radius: 16, cd: 30, lv: 25 }, // bosses calm down sooner
  best: { times: 2, life: 15, cd: 60, lv: 50 }
};
const tmp = V(), t2 = V(), top = me => me.actor.at(0, 0, 1.2, .3); // the shiny spot on his head
const twinkle = (v, s = 1.6, c = '#ffffff') => { spark(v, { shape: 'star', color: c, size: s, life: .28, end: 0, rot: 0 }); spark(v, { shape: 'streak', color: c, size: s * 1.3, life: .16, end: 0 }); };

// ---- M1: nod, sweep, and a jump that lands on his head ----
const back = { lean: [-.42, 0, 0], head: [-.5, 0, 0], hl: [-.85, .9, .3], hr: [.85, .9, .3], fl: [-.42, 0, .35], fr: [.42, 0, -.4], hip: -.1 };
const nod = { lean: [.95, 0, 0], head: [.62, 0, 0], hl: [-.8, .55, -.75], hr: [.8, .55, -.75], fl: [-.45, 0, .8], fr: [.45, .1, -.95], hip: -.42, bulge: .3 };
const sideL = { lean: [.75, 1.0, .25], head: [.5, .3, .2], hl: [-.9, .7, -.2], hr: [.7, .9, .3], fl: [-.5, 0, .5], fr: [.5, 0, -.5], hip: -.35 }, sideR = { lean: [.8, -1.0, -.25], head: [.5, -.3, -.2], hl: [-.7, .9, .3], hr: [.9, .7, -.2], fl: [-.5, 0, -.4], fr: [.5, 0, .6], hip: -.35 };
const fold = { rx: .5, lean: [.5, 0, 0], head: [.4, 0, 0], hl: [-.7, .9, -.3], hr: [.7, .9, -.3], fl: [-.3, .9, .3], fr: [.3, .9, .2] }, dive = { rx: 1.95, lean: [.3, 0, 0], head: [.35, 0, 0], hl: [-.55, .5, -.6], hr: [.55, .5, -.6], fl: [-.24, .1, -.5], fr: [.24, .25, -.3], al: .8, ar: .8, bulge: .5 }, plant = { rx: 1.42, lean: [.62, 0, 0], head: [.3, 0, 0], hl: [-.95, .8, .7], hr: [.95, .8, .7], gl: 'open', gr: 'open', fl: [-.3, .5, -.7], fr: [.3, .15, -.9], al: .8, ar: .8 };
export const ready = { hl: [-.6, .75, .62], hr: [.62, .8, .55], lean: [.28, -.12, 0], head: [.12, .1, 0], hip: -.16, fl: [-.4, 0, .32], fr: [.42, 0, -.36] };
// everyone his head reaches; main gets the full amount
function bonk(me, main, r, arc, dmg, o = {}) {
  const fx = Math.sin(me.ry), fz = Math.cos(me.ry); let n = 0; for (const e of foes()) { const dx = e.pos.x - me.pos.x, dz = e.pos.z - me.pos.z, D = Math.hypot(dx, dz); if (D - e.r > r || Math.abs(e.pos.y - me.pos.y) > 7.5) continue; if (D - e.r > 1 && (dx * fx + dz * fz) / (D || 1) < Math.cos(arc)) continue; hurt(e, dmg * (e === main || !main ? 1 : N.combo.side), { from: me.pos, kind: 'sword', ...o, big: o.big && (e === main || !main) }); chest(e, tmp); burst(tmp, 6, { shape: 'star', colors: ['#ffffff', CY, GOLD], size: .8, speed: 13, life: .4 }); n++; }
  if (n) { sfx('punch', { v: .6, r: .72 }); sfx('ding', { v: .16, r: 2.1 }); stop(.045); shake(.28); } return n;
}
export function basic(me) {
  const c = me.charge, pw = me.atk * (.2 + .8 * c * c), full = c > .9, t = S.target && !S.target.dead && !S.target.gone ? S.target : null, high = me.state === 'air' && me.pos.y - floor(me.pos.x, me.pos.z, me.pos.y) > 2; me.charge = 0; if (S.t - (me.lastAtk || -9) > 1.7) me.combo = 2; me.lastAtk = S.t; const n = me.combo = high ? 2 : (me.combo + 1) % 3, dist = t ? Math.hypot(t.pos.x - me.pos.x, t.pos.z - me.pos.z) - t.r : 99; if (t && dist < 16) me.ry = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); if (full && Math.random() < .3) say(['a1', 'a2', 'a3'][n], .6);
  return n === 2 ? smash(me, t, dist, pw, full, high) : butt(me, t, dist, pw, full, n);
}
function butt(me, t, dist, pw, full, n) {
  const K = n ? [[0, sideR], [.08, sideR], [.2, sideL], [.34, sideL], [.48, ready]] : [[0, back], [.08, back], [.16, nod], [.32, nod], [.47, ready]], run = dist < 14 && dist > 2.6 ? Math.min(1, (dist - 2) / 8) * 48 : me.sprint ? 17 : 7, at = n ? .15 : .14; let hit = false; sfx('whoosh', { v: .45, r: n ? 1.05 : 1.3 });
  return { name: 'atk', dur: .47, cancel: .29, step(dt, k) {
    if (k < .16) { me.vel.x = Math.sin(me.ry) * run; me.vel.z = Math.cos(me.ry) * run; } else { me.vel.x *= .78; me.vel.z *= .78; } me.pose = keys(K, k); me.poseRate = 60; me.actor.ex = 'grit';
    if (!hit && k > at) { hit = true; const o = top(me); twinkle(o, 2.2); if (n) slash(tmp.copy(me.pos).setY(me.pos.y + 2.9), me.ry, .06, 5.8, full ? '#ffffff' : '#bcd6e4', .24, 3.6, true); else { wave(tmp.copy(o).setY(me.pos.y + .1), 3.6, CY, .28, .6); slash(tmp.copy(me.pos).setY(me.pos.y + 3), me.ry, PI / 2, 5.2, full ? '#ffffff' : '#bcd6e4', .22, 1.6); } bonk(me, t, n ? 6 : 5.6, n ? 1.5 : .95, pw * (n ? N.combo.sweep : N.combo.nod), { kb: n ? 9 : 8 }); } } };
}
function smash(me, t, dist, pw, full, high) {
  let st = 0, tk = 0; if (!high) me.vel.y = 19; else me.vel.y = Math.max(me.vel.y, 5); sfx('whoosh', { v: .6, r: .8 });
  return { name: 'atk', dur: 3, cancel: 9, step(dt, k) {
    const go = () => { if (!t || t.gone || dist > 16) { me.vel.x = Math.sin(me.ry) * (st ? 8 : 14); me.vel.z = Math.cos(me.ry) * (st ? 8 : 14); return; } const dx = t.pos.x - me.pos.x, dz = t.pos.z - me.pos.z, L = Math.hypot(dx, dz) || 1, v = cl((L - t.r - 1.8) * 9, -6, 66); me.ry = Math.atan2(dx, dz); me.vel.x = dx / L * v; me.vel.z = dz / L * v; };
    if (st === 0) { go(); me.pose = fold; me.poseRate = 24; me.spin = 0; me.actor.ex = 'grit'; if (k > .25) { st = 1; tk = k; twinkle(top(me), 3.4); sfx('shing', { v: .35, r: 1.5 }); } return; }
    if (st === 1) { go(); me.vel.y = -48; me.pose = dive; me.poseRate = 44; me.actor.ex = 'shout'; spark(top(me), { shape: 'puff', color: '#e6fbff', size: 1.2, end: .2, life: .3 }); if (me.pos.y - floor(me.pos.x, me.pos.z, me.pos.y) > 1 && k - tk < 2.2) return; st = 2; tk = k; this.dur = k + .44; this.cancel = k + .24; land(me, t, pw, full); }
    me.vel.x *= .6; me.vel.z *= .6; me.pose = keys([[0, plant], [.2, plant], [.42, ready]], k - tk); me.poseRate = 50; me.actor.ex = 'grit'; } };
}
function land(me, t, pw, full) {
  const c = tmp.set(me.pos.x + Math.sin(me.ry) * 2.8, 0, me.pos.z + Math.cos(me.ry) * 2.8); c.y = floor(c.x, c.z, me.pos.y + 1); const g = c.clone(); wave(g, 7.5, '#ffffff', .4, 1); wave(g, 5.4, CY, .5, 1); if (full) { mark('splat', g.x, g.z, 4.2, { color: '#5d6f86', life: 1.4, y: g.y }); pillar(g, 1.6, 7, CY, .3); } dust(g, 14, 1.4, { speed: 15, size: 1.6 }); burst(g.setY(g.y + 1), 14, { shape: 'star', colors: ['#ffffff', CY, GOLD], size: 1, speed: 17, up: true, life: .6 }); sfx('slam', { v: .55, r: 1.25 }); sfx('ding', { v: .25, r: 1.7 }); shake(.5);
  for (const e of foes()) { const d = Math.hypot(e.pos.x - g.x, e.pos.z - g.z) - e.r; if (d > 6 || Math.abs(e.pos.y - me.pos.y) > 7) continue; hurt(e, pw * (e === t || !t ? N.combo.smash : N.combo.smash * .55), { from: me.pos, kb: 15, kind: full ? 'mace' : 'sword', smash: full, big: full && e === t, up: 5 }); } stop(.05);
}

// ---- 1: Shiny bald head. Hold to fill the bar, let go to ram everything in a straight line ----
const bull = k => ({ lean: [.62 + .18 * k, 0, 0], head: [.42 + .16 * k, 0, 0], hl: [-.75, .45, -.35 - .35 * k], hr: [.75, .45, -.35 - .35 * k], fl: [-.5, 0, .6], fr: [.5, 0, -.7], hip: -.4 - .28 * k, bulge: .2 * k });
const ram = { rx: 1.12, lean: [.28, 0, 0], head: [.12, 0, 0], hl: [-.55, .3, -.75], hr: [.55, .3, -.75], fl: [-.24, .1, -.8], fr: [.24, .3, -.55], al: .8, ar: .8, bulge: .8 };
let bar = null; const showBar = (me, v) => { me.fill = v; };
function bald(me) {
  I.drop = false; let going = false, q = 0, line = null, tr = null, dir = me.ry, left = 0, max = false, stuck = 0, tw = 0; const done = new Set(), C = N.bald; say('s1'); sfx('powerup', { v: .35, r: 1.4 });
  const act = { name: 'bald', dur: 99, slow: .42, noTurn: true, charging: true, min: 0,
    end() { showBar(me, 0); line?.off(); line = null; tr?.end(); tr = null; dark(0); if (!going) me.cd[0] = Math.max(me.cd[0], .8); },
    step(dt, k) {
      if (!going) {
        q = cl(k / C.full); showBar(me, Math.max(.001, q)); const a = I.aim?.hold ? I.aim.dir : null, t = S.target && !S.target.dead && !S.target.gone && S.target.pos.distanceTo(me.pos) < C.far + 14 ? S.target : null, il = Math.hypot(I.x, I.y), want = a ? Math.atan2(-a[0], -a[1]) + CAM.yaw : t ? Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z) : il > .2 && S.screen === 'play' ? Math.atan2(-I.x, -I.y) + CAM.yaw : me.ry; me.ry = turn(me.ry, want, 14, dt);
        me.pose = { ...bull(q), rz: q >= 1 ? Math.sin(k * 60) * .02 : 0 }; me.poseRate = 14; me.actor.ex = q < 1 ? 'grit' : 'angry'; const o = top(me), L = mix(C.near, C.far, q), y = me.pos.y;
        if (!line?.ok) line = mark('line', me.pos.x, me.pos.z, C.width, { color: CY, len: L, ang: me.ry, y }); line.move(me.pos.x, me.pos.z, y); if (line.d) { line.d.u.r.value.set(C.width, L); line.d.u.ang.value = me.ry; line.d.u.k.value = q; line.d.u.col.value.set(q >= 1 ? GOLD : CY); }
        light(0, o, q >= 1 ? '#c9b36a' : '#5fa6bd', 3 + q * 4); tw -= dt; if (tw < 0) { tw = mix(.24, .07, q); twinkle(o, mix(1.2, 3, q), q >= 1 ? '#fff6c8' : '#ffffff'); } if (Math.random() < dt * (14 + 40 * q)) { const b = rnd(TAU), r = rnd(3, 5.5), u = rnd(-.6, .9); spark(o.x + Math.cos(b) * r, o.y + u * r, o.z + Math.sin(b) * r, { shape: 'dot', color: q >= 1 ? GOLD : CY, size: .7, end: .2, vx: -Math.cos(b) * r * 3, vy: -u * r * 3, vz: -Math.sin(b) * r * 3, life: .3 }); }
        if (q >= 1 && !max) { max = true; sfx('ding', { v: .6, r: 1.5 }); sfx('shing', { v: .5, r: 1.2 }); num(t2.copy(o).setY(o.y + 2), tt('เต็มแล้ว!', 'MAX!'), 'big'); wave(tmp.copy(me.pos).setY(y + .1), 6, GOLD, .4); flash('#eafcff', .25); }
        if (I.drop && k > .05) { this.dur = k; sfx('beep', { v: .4, r: .7 }); return; } if (k > .1 && !I.hold.s1 && k >= this.min || k > C.full + C.keep) { // let go
          going = true; act.charging = false; act.inv = true; act.slow = 0; if (I.lastDir) me.ry = Math.atan2(-I.lastDir[0], -I.lastDir[1]) + CAM.yaw; I.lastDir = null; dir = me.ry; left = L; me.wait(0); me.rammed = q; showBar(me, 0); line.off(); line = null; dark(0); tr = trail(q >= 1 ? GOLD : CY, 1.5 + q); say('s1b'); sfx('fly', { v: .5, r: 1.2 }); sfx('bigslash', { v: .4, r: .8 }); dust(me.pos, 12, 1.2, { speed: 14, size: 1.5 }); wave(me.pos, 5 + 4 * q, '#ffffff', .4); shake(.3 + .3 * q); } return; }
      const x0 = me.pos.x, z0 = me.pos.z, s = Math.sin(dir), c = Math.cos(dir); if (left > 0 && floor(x0, z0, me.pos.y) > -1.4 && floor(x0 + s * 3, z0 + c * 3, me.pos.y) < -1.4) { left = .001; me.vel.x = me.vel.z = 0; } /* he stops at the water */ const go = Math.min(C.speed * dt, left); if (left > 0) { me.vel.x = s * go / dt; me.vel.z = c * go / dt; if (me.vel.y > 0) me.vel.y = 0; me.pose = { ...ram, rz: Math.sin(k * 40) * .05 }; me.poseRate = 60; me.actor.ex = 'shout'; left -= go; const o = top(me); tr?.add(o); twinkle(o, 2.4 + q * 2, q >= 1 ? '#fff6c8' : '#ffffff'); for (let i = 0; i < 2; i++) spark(x0 + rnd(-1.6, 1.6), me.pos.y + rnd(.6, 4), z0 + rnd(-1.6, 1.6), { shape: 'streak', color: i ? '#ffffff' : CY, size: 1.6, vx: -s * 22, vz: -c * 22, life: .26 });
        for (const e of foes()) { if (done.has(e)) continue; const dx = e.pos.x - x0, dz = e.pos.z - z0, f = cl(dx * s + dz * c, 0, go + 2.4), d = Math.hypot(dx - s * f, dz - c * f) - e.r; if (d > C.width - .6 || Math.abs(e.pos.y - me.pos.y) > 7) continue; done.add(e); strike(me, e, q, s, c); if (e.T.boss || e.T.elite) { left = 0; me.vel.x = -s * 16; me.vel.z = -c * 16; me.vel.y = 11; break; } } // big ones stop him
        if (me.lastX !== undefined && k > .2 && Math.hypot(x0 - me.lastX, z0 - me.lastZ) < C.speed * dt * .2) { if (++stuck > 2 && left > 1) { left = 0; me.vel.set(-s * 12, 9, -c * 12); sfx('slam', { v: .5, r: 1.2 }); shake(.5); burst(top(me), 10, { shape: 'star', color: '#ffffff', size: 1.1, speed: 12 }); } } else stuck = 0; me.lastX = x0; me.lastZ = z0; if (left <= 0) { this.dur = k + .34; me.lastX = undefined; act.inv = false; me.inv = Math.max(me.inv, .3); tr?.end(); tr = null; if (!done.size) dust(me.pos, 8, 1); } return; }
      me.vel.x *= Math.exp(-9 * dt); me.vel.z *= Math.exp(-9 * dt); me.pose = ready; me.poseRate = 12; me.actor.ex = 'grin'; } };
  return act;
}
function strike(me, e, q, s, c) {
  const C = N.bald, d = me.atk * mix(C.min, C.max, Math.pow(q, 1.35)); chest(e, tmp); const v = tmp.clone(); hurt(e, d, { from: t2.set(e.pos.x - s * 4, 0, e.pos.z - c * 4), kb: mix(C.kb[0], C.kb[1], q), up: 4 + 6 * q, kind: 'mace', smash: q > .5, big: q > .45, crit: q >= 1 }); e.stun = Math.max(e.stun, .5 + .5 * q); // sent flying straight ahead
  burst(v, 12 + Math.round(12 * q), { shape: 'star', colors: ['#ffffff', CY, GOLD], size: 1.2, speed: 20, life: .5 }); wave(v, 5 + 4 * q, '#ffffff', .35, 1); pillar(tmp.copy(e.pos), 1.6 + q, 9, CY, .25); sfx('punch', { v: .8, r: .6 }); sfx('clang', { v: .3 + .3 * q, r: .8 }); if (q > .6) sfx('boom', { v: .4, r: 1.3 }); stop(.05 + .05 * q); shake(.4 + .5 * q);
}

// ---- 2: Im so fucking scared. He gives them the look from the picture; everyone around loses 80% damage and 80% health for a while ----
let cut = null; const FR = 8;
function cutIn() { // the picture that slides in: eight frames of him turning his eyes
  if (!cut) { cut = document.createElement('div'); cut.className = 'cutin'; cut.innerHTML = '<i></i><b>I’M SO FUCKING <em>SCARED</em></b>'; cut.setAttribute('aria-hidden', 'true'); } cut.t = 0; cut.classList.remove('out'); cut.classList.toggle('hair', S.me.skin === 'hair'); document.body.append(cut); cut.style.animation = 'none'; void cut.offsetWidth; cut.style.animation = ''; }
function drawCut(dt) { if (!cut || cut.t === undefined) return; cut.t += dt; const f = matchMedia('(prefers-reduced-motion: reduce)').matches ? FR - 1 : Math.min(FR - 1, Math.floor(cl((cut.t - .16) / .5) * FR)); if (cut.f !== f) { cut.f = f; cut.firstChild.style.backgroundPosition = `${f / (FR - 1) * 100}% 0`; } if (cut.t > 1.25) cut.classList.add('out'); if (cut.t > 1.5) dropCut(); }
const dropCut = () => { if (cut) { cut.t = undefined; cut.remove(); } };
const hug = { hl: [-.12, 1.0, .62], hr: [.12, 1.12, .66], el: [-1, -.2, -.1], er: [1, -.2, -.1], gl: 'fist', gr: 'fist', hip: -.14, fl: [-.2, 0, .05], fr: [.2, 0, -.05] };
function scared(me, e) {
  const C = N.scared, to = () => e && !e.gone ? Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z) : null; let a = to() ?? me.ry, did = false; const side = Math.sin(a - CAM.yaw) > 0 ? -1 : 1, m = mark('range', me.pos.x, me.pos.z, C.radius, { color: BL, y: me.pos.y }); const inside = q => Math.hypot(q.pos.x - me.pos.x, q.pos.z - me.pos.z) - q.r < C.radius && Math.abs(q.pos.y - me.pos.y) < 14, seen = new Set(foes().filter(inside)); cutIn(); say(Math.random() < .5 ? 's2' : 's2b'); sfx('boomlow', { v: .4, r: 1.4 });
  return { name: 'scared', dur: 1.3, slow: 0, noTurn: true, end() { m.off(); dark(0); }, step(dt, k) {
    a = to() ?? a; const u = eo(cl((k - .12) / .34)), sh = Math.sin(k * 70) * .035; me.ry = turn(me.ry, a + side * .95, 12, dt); // the body stays turned away, only the head and the eyes come round
    me.pose = { ...hug, lean: [.06, 0, sh], head: [.04, -side * (.15 + .75 * u), sh * 1.4] }; me.poseRate = 26; me.actor.ex = side > 0 ? 'stare2' : 'stare'; light(0, me.pos, '#3d5cc8', 7 * cl(k * 4)); m.move(me.pos.x, me.pos.z, me.pos.y); if (Math.random() < dt * 16) { const o = me.actor.at(0, rnd(-1, 1), .9, .3); spark(o, { shape: 'dot', color: '#bfe8ff', size: .6, vx: rnd(-4, 4), vy: 4, vz: rnd(-4, 4), grav: 22, life: .5 }); }
    if (!did && k > .5) { did = true; let n = 0; for (const q of [...foes()]) if ((inside(q) || seen.has(q) && !q.dead && !q.gone) && scare(q, q.T.boss ? C.boss : C.time, C.cut)) { n++; chest(q, tmp); num(tmp.setY(tmp.y + q.hgt * .45), '-80%', 'scare'); burst(tmp, 10, { shape: 'dot', colors: ['#cfeaff', BL, '#ffffff'], size: .8, speed: 11, grav: 12, life: .6 }); } me.scaredN = n; wave(me.pos, C.radius * 1.05, BL, .6, 1); wave(me.pos, C.radius * .7, '#ffffff', .45, 1); sfx('freeze', { v: .3, r: .7 }); sfx('sadhorn', { v: .35, r: .75 }); shake(.45); flash('#23306e', .35); m.off(); if (!n) emit('toast', tt('ไม่มีใครอยู่ใกล้ๆ', 'Nobody close enough')); } } };
}

// ---- 3: B.E.S.T. His friend Best comes to fight, twice his level ----
export const bestStats = me => { const lv = me.lv * N.best.times; return { lv, atk: me.h.atk(lv) }; };
function best(me) {
  let did = false; const a = me.ry + .95, p = [me.pos.x + Math.sin(a) * 5, me.pos.z + Math.cos(a) * 5], m = mark('mark', p[0], p[1], 3.2, { color: PK }); say('s3'); sfx('powerup', { v: .5, r: .9 });
  return { name: 'best', dur: 1.15, slow: .3, noTurn: true, end() { m.off(); dark(0); }, step(dt, k) {
    me.pose = k < .5 ? { ...P.raise, hip: Math.sin(k * 12) * .05 } : { ...P.point, gr: 'open', hr: [.8, 1.6, 1.2] }; me.poseRate = 18; me.actor.ex = k < .5 ? 'shout' : 'happy'; light(0, tmp.set(p[0], me.pos.y, p[1]), '#c2487a', 12); if (Math.random() < .7) { const b = rnd(TAU), r = rnd(.5, 3); spark(p[0] + Math.cos(b) * r, me.pos.y + .3, p[1] + Math.sin(b) * r, { shape: 'star', color: Math.random() < .5 ? PK : GOLD, size: 1, end: .2, vy: rnd(9, 18), life: .55 }); }
    if (!did && k > .5) { did = true; m.off(); flash('#ffd3df', .35); if (has('best')) { const s = bestStats(me), i = allies.findIndex(q => q.id === 'best'); if (i >= 0) { const q = allies[i]; q.life = q.max = N.best.life; q.out = 0; q.atk = s.atk; } else summon('best', p[0], p[1], N.best.life, 'best', s); setTimeout(() => say('@best_go', .85, true), 420); } else loadBest(); sfx('summon', { v: .6, r: 1.15 }); sfx('fanfare', { v: .25, r: 1.2 }); shake(.4); } } };
}

let lastT = 0; export function update(dt) { updateAllies(dt); void dt; }
export function clear() { clearAllies(); dropCut(); if (bar) bar.hidden = true; }
// drawn every frame: Best's name tag, the charge bar over his head, the picture
function draw() {
  drawAllies(); const n = performance.now(), dt = Math.min(.1, (n - lastT) / 1000); lastT = n; drawCut(dt); const me = S.me, f = me.act?.name === 'bald' ? me.fill || 0 : 0; if (!f) { if (bar) bar.hidden = true; return; }
  if (!bar) { bar = document.createElement('div'); bar.className = 'fillbar'; bar.innerHTML = '<i><u></u></i>'; document.getElementById('allies').append(bar); } bar.hidden = false; const c = tmp.set(me.pos.x, me.pos.y + 6.4, me.pos.z).project(G.cam); bar.style.transform = `translate(${((c.x * .5 + .5) * G.w).toFixed(1)}px,${((.5 - c.y * .5) * G.h).toFixed(1)}px) translate(-50%,-100%)`; bar.firstChild.firstChild.style.transform = `scaleX(${f.toFixed(3)})`; bar.classList.toggle('max', f >= 1);
}

// ---- icons in the same style as the others' ----
const ic = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`, K = 'stroke="#1a1226"';
const head = (x, y, s, r = 0, eyes = '') => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-12 1c0-9 5-15 12-15S12-8 12 1c0 8-5 13-12 13S-12 9-12 1z" fill="#f3cdab" ${K} stroke-width="2.2"/><path d="M-11.500-1C-11-9-6-13 0-13s11 4 11.500 12C9-5 5-6.500 0-6.500S-9-5-11.500-1z" fill="#b08f7d"/><path d="M2-11.500c3 .4 5.500 2 7 4.500" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/><circle cx="-4.700" cy="1.500" r="3.700" fill="#fff" ${K} stroke-width="1.7"/><circle cx="4.700" cy="1.500" r="3.700" fill="#fff" ${K} stroke-width="1.700"/>${eyes || '<circle cx="-4.700" cy="1.800" r="1.500" fill="#1a1226"/><circle cx="4.700" cy="1.800" r="1.500" fill="#1a1226"/>'}<path d="M-1 1h2" ${K} stroke-width="1.500"/><path d="M-3 9h6" ${K} stroke-width="1.800" stroke-linecap="round"/></g>`;
const star = (x, y, s, c = '#fff') => `<path transform="translate(${x} ${y}) scale(${s})" d="M0-10L2-2 10 0 2 2 0 10-2 2-10 0-2-2z" fill="${c}" ${K} stroke-width="${1.6 / s}" stroke-linejoin="round"/>`;
export default {
  id: 'prize', ready: true, model: 'prize', color: CY, voice: 'prize', reach: 13, bare: true, name: { th: 'ไพรซ์', en: 'Prize' }, rest: { hr: [.42, 2.55, .42], er: [1, .1, -.4], gr: 'open' }, ready, tip: ['กดค้างชาร์จหัวแล้วปล่อยเพื่อพุ่งชน', 'charge your head and ram'],
  hint: { key: ['กด <kbd>1</kbd> ค้างเพื่อชาร์จหัว แล้วปล่อยเพื่อพุ่งชน', 'Hold <kbd>1</kbd> to charge your head, let go to ram'], touch: ['กดปุ่มท่าแรกค้างเพื่อชาร์จ ลากเพื่อเล็ง แล้วปล่อยเพื่อพุ่งชน', 'Hold the first ability to charge, drag to aim, let go to ram'] },
  role: { th: 'หัวเงาวับ สายพุ่งชน', en: 'Shiny head, straight ahead' }, about: { th: 'หน้านิ่ง ใจสั่น กลัวทุกอย่างแต่หัวแข็งกว่ากำแพง มีเบสเป็นเพื่อนที่เก่งกว่าสองเท่า', en: 'Calm face, shaking inside. Scared of everything, but his head is harder than a wall. Best, his friend, is twice as strong.' },
  hp: lv => 250 + 36 * lv, atk: lv => 20 + 4 * lv, atkTime: N.atkTime, basic, update, clear, draw, load: loadBest,
  gear(me) { const s = new THREE.Group(), w = elytra(); me.actor.back.add(w); me.elytra = w; return { sword: s }; },
  m1: { name: { th: 'หัวโหม่ง', en: 'Bald head smash' }, icon: ic(`<path d="M6 41l7-5 3 5 7-6 4 6 6-5 8 5z" fill="#cfd8ea" ${K} stroke-width="2" stroke-linejoin="round"/>` + head(24, 21, 1.12, 158) + star(9, 25, .55, '#ffd23f') + star(40, 24, .5, '#ffd23f')), desc: { th: 'คอมโบ 3 ท่าด้วยหัวล้วนๆ: โขกหน้า เหวี่ยงหัวกวาด แล้วกระโดดเอาหัวทุ่มพื้นจนโล่แตก กลางอากาศทุ่มได้ทันที', en: 'A 3-hit combo with nothing but his head: a headbutt, a wide sweep, then a jump that lands bald head first and breaks shields. In mid-air he smashes right away.' } },
  skills: [
    { id: 's1', hold: true, name: { th: 'หัวโล้นเงาวับ', en: 'Shiny bald head' }, cd: N.bald.cd, lv: N.bald.lv, range: N.bald.far + 8, cast: bald, icon: ic(`<path d="M2 14h13M1 24h11M2 34h13" stroke="#8fe6ff" stroke-width="3.4" stroke-linecap="round"/>` + head(28, 25, 1.25, 78) + star(41, 12, .8)), desc: { th: 'กดค้างเพื่อชาร์จ ยิ่งแถบเต็มยิ่งแรงและพุ่งไกล ปล่อยเพื่อพุ่งเอาหัวชนเป็นเส้นตรง ทุกตัวที่โดนกระเด็น ชาร์จเกินครึ่งทำลายโล่ได้', en: 'Hold to charge: the fuller the bar, the more damage and the longer the dash. Let go to ram in a straight line and send everyone in the way flying. Past half, it breaks shields.' } },
    { id: 's2', show: 3, name: { th: 'Im so fucking scared', en: 'Im so fucking scared' }, cd: N.scared.cd, lv: N.scared.lv, range: N.scared.radius, cast: scared, icon: ic(`<circle cx="24" cy="22" r="20" fill="#5d7fe0" opacity=".55"/>` + head(24, 21, 1.25, -5, '<circle cx="-3.200" cy="2" r="1.600" fill="#1a1226"/><circle cx="6.200" cy="2" r="1.600" fill="#1a1226"/>') + `<path d="M40 9c3 4 4 6 4 8a4 4 0 01-8 0c0-2 1-4 4-8z" fill="#9fdcff" ${K} stroke-width="1.800"/><rect x="5" y="39" width="38" height="7" rx="2" fill="#e23b3b" ${K} stroke-width="1.800"/><path d="M10 42.500h28" stroke="#fff" stroke-width="2.200" stroke-dasharray="4 2.500"/>`), desc: { th: `หันไปมองศัตรูด้วยสายตากลัวสุดขีด ศัตรูทุกตัวในวงรอบตัวเลือดลด 80% และตีเบาลง 80% นาน ${N.scared.time} วินาที (บอส ${N.scared.boss} วินาที) ถ้ายังไม่ตายจะได้เลือดส่วนที่เหลือคืน`, en: `Prize stares at everyone around him, terrified. Every enemy in the circle has 80% less health and deals 80% less damage for ${N.scared.time} seconds (bosses ${N.scared.boss}). Those who survive get the rest of their health back.` } },
    { id: 's3', show: 9, name: { th: 'B.E.S.T', en: 'B.E.S.T' }, cd: N.best.cd, lv: N.best.lv, range: 46, no: () => wait4('best', loadBest), cast: best, icon: ic(`<path d="M9 44V21C9 9 16 4 24 4s15 5 15 17v23h-9V22H18v22z" fill="#231d2c" ${K} stroke-width="2.200" stroke-linejoin="round"/><path d="M14 21c0-8 3-11 10-11s10 3 10 11c0 7-4 12-10 12s-10-5-10-12z" fill="#f3c8a6" ${K} stroke-width="1.800"/><path d="M13 20c1-7 5-10 11-11 6 1 10 4 11 11-1-3-4-7-11-8-7 1-10 5-11 8z" fill="#231d2c"/><circle cx="19.500" cy="21.500" r="3.700" fill="#fff" stroke="#d9998c" stroke-width="1.700"/><circle cx="28.500" cy="21.500" r="3.700" fill="#fff" stroke="#d9998c" stroke-width="1.700"/><circle cx="19.500" cy="21.500" r="1.400" fill="#1a1226"/><circle cx="28.500" cy="21.500" r="1.400" fill="#1a1226"/><path d="M19.500 27.500h9c-.5 2.500-2 3.500-4.500 3.500s-4-1-4.500-3.500z" fill="#fff" ${K} stroke-width="1.400"/>` + star(41, 10, .6, '#ffd23f')), desc: { th: `เรียกเบสมาช่วยสู้ ${N.best.life} วินาที เบสเก่งเท่ากับตัวละครที่เลเวลสูงกว่าสองเท่า ปาตัวอักษร B E S แล้วทุ่มตัว T ยักษ์ใส่ศัตรู`, en: `Calls Best to fight for ${N.best.life} seconds, as strong as a hero of twice your level. She throws the letters B, E and S, then drops a giant T.` } }
  ]
};
void mix;
