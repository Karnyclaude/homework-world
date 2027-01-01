// แปน: a giant broom blade with a grappling line (M1), Rizz, Summoner rizz, Ultimate rizz
import * as THREE from '../lib/three.module.min.js';
import { G, U } from '../gfx.js';
import { V } from '../shape.js';
import { P, keys } from '../rig.js';
import { S } from '../state.js';
import { broom, rope, elytra, tail } from './gear.js';
import { spark, burst, dust, mark, wave, slash, trail, pillar, shake, stop, flash, light, dark } from '../fx.js';
import { floor } from '../world.js';
import { hurt, foes, chest, paralyze, release } from '../enemies.js';
import { summon, choose, updateAllies, clearAllies, drawAllies, leave, allies, loadGirls, wait4 } from '../allies.js';
import { sfx, say } from '../audio.js';
import { cl, eo, PI, TAU, rnd, tt, turn, emit } from '../util.js';
const GOLD = '#ffc53d', PK = '#ff6fb5', VI = '#b18cff'; let GR = '#58c07f', HI = '#ffe9a8', DU = ['#f6cf6a', '#dba53a', '#ffffff'];
// the catboy skin: paws in place of hearts, claw marks, a paw print where he lands, a tail, and a meow here and there
let cat = false; const theme = me => { cat = me?.skin === 'cat'; GR = cat ? '#ff8fb3' : '#58c07f'; HI = cat ? '#ffe0ea' : '#ffe9a8'; DU = cat ? ['#ff8fb3', '#ffd6e2', '#ffffff'] : ['#f6cf6a', '#dba53a', '#ffffff']; }, HE = () => cat ? 'paw' : 'heart', meow = (v = .5, p = 1) => { if (cat && Math.random() < p) sfx('meow', { v, r: rnd(.92, 1.15) }); };
function claws(e) { chest(e, t2); for (let i = 0; i < 3; i++) slash(V(t2.x, t2.y + (i - 1) * .85, t2.z), S.me.ry + PI, .75, 3 + e.r, i === 1 ? '#ffffff' : '#ff8fb3', .28, 2.2, false, .14); }
// ---- the numbers (easy to tune). Damage is a multiple of the attack stat; hook: how far the line reaches ----
export const N = { atkTime: .74, hook: 24, combo: { slash: 1.0, swing: .5, smash: 1.6, side: .7 }, rizz: { tick: .34, every: .2, last: .8, time: 2.8, cd: 10, lv: 0, range: 42 }, one: { cd: 50, lv: 25, life: 30, range: 46 }, three: { cd: 150, lv: 50, life: 60, range: 46, ring: 7, tick: .22, every: .5 } };
const tmp = V(), t2 = V(); let line = null, beam = null, ring = null;

// ---- the grappling line ----
function shoot(me, to, hold) { if (!line) line = { g: rope() }; if (!line.on) G.scene.add(line.g); line.on = true; line.me = me; line.to = to; line.t = 0; line.hold = hold; }
const reel = () => { if (line?.on) { line.on = false; G.scene.remove(line.g); } };
function updateLine(dt) { if (!line?.on) return; line.t += dt; const a = line.me.actor.at(5, 0, -.2, .1), b = line.to(tmp); if (!b || line.t > line.hold + .16) { reel(); return; } const k = line.t < .09 ? eo(line.t / .09) : line.t > line.hold ? 1 - (line.t - line.hold) / .16 : 1; line.g.set(a, t2.copy(a).lerp(b, k)); }

// ---- M1: hook in and slash, swing around, smash ----
const spinOf = { hr: [.95, .95, .75], hl: [-.9, 1.1, .5], w: [1.55, -.5, 0], lean: [.15, 0, 0], hip: -.25, fl: [-.4, .1, .35], fr: [.4, .25, -.4] };
export function basic(me) {
  const c = me.charge, pw = me.atk * (.2 + .8 * c * c), full = c > .9, t = S.target && !S.target.dead && !S.target.gone ? S.target : null, high = me.state === 'air' && me.pos.y - floor(me.pos.x, me.pos.z, me.pos.y) > 2; me.charge = 0; if (S.t - (me.lastAtk || -9) > 1.7) me.combo = 2; me.lastAtk = S.t; const n = me.combo = high ? 2 : (me.combo + 1) % 3, dist = t ? Math.hypot(t.pos.x - me.pos.x, t.pos.z - me.pos.z) - t.r : 99; if (t && dist < N.hook) me.ry = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); if (full && Math.random() < .3) say(['a1', 'a2', 'a3'][n], .6);
  const aim = t && dist < N.hook ? (o = V()) => t.gone ? null : chest(t, o) : null; return n === 0 ? hookSlash(me, t, aim, dist, pw, full) : n === 1 ? swing(me, t, aim, dist, pw, full) : smash(me, t, aim, dist, pw, full, high);
}
// everyone the blade reaches; main gets the full amount
function cut(me, main, r, arc, dmg, side, o = {}) {
  const fx = Math.sin(me.ry), fz = Math.cos(me.ry); let n = 0; for (const e of foes()) { const dx = e.pos.x - me.pos.x, dz = e.pos.z - me.pos.z, D = Math.hypot(dx, dz), d = D - e.r; if (d > r || Math.abs(e.pos.y - me.pos.y) > 7.5) continue; if (arc < 3 && d > 1 && (dx * fx + dz * fz) / (D || 1) < Math.cos(arc)) continue; hurt(e, dmg * (e === main || !main ? 1 : side), { from: me.pos, kind: 'sword', ...o }); burst(chest(e, tmp), 7, { shape: 'pixel', colors: [DU[0], '#ffffff', GR], size: .42, speed: 13, grav: 20 }); if (cat && (e === main || !main)) claws(e); n++; } if (n) { sfx('punch', { v: .55, r: .8 }); stop(.045); shake(.25); } return n;
}
function hookSlash(me, t, aim, dist, pw, full) {
  const zip = aim && dist > 5, T = zip ? cl(dist / 95, .1, .24) : 0, a0 = zip ? .1 : 0, hitAt = a0 + T + .07; let hit = false, go = false; if (zip) { shoot(me, aim, a0 + T); sfx('whoosh', { v: .5, r: 1.5 }); sfx('clang', { v: .18, r: 1.8 }); } else sfx('bigslash', { v: .45, r: 1.15 });
  return { name: 'atk', dur: hitAt + .36, cancel: hitAt + .2, step(dt, k) {
    if (zip && k < a0) { me.pose = { ...P.point, hl: [-.2, 1.5, 1.5], gl: 'point', hr: [.95, 1.2, -.6], w: [-.6, 0, -.8] }; me.vel.x *= .7; me.vel.z *= .7; me.poseRate = 50; return; }
    if (zip && k < a0 + T) { if (!go) { go = true; sfx('fly', { v: .4, r: 1.5 }); dust(me.pos, 7, .7); } const L = t.gone ? 0 : Math.hypot(t.pos.x - me.pos.x, t.pos.z - me.pos.z) - t.r - 2.4, w = Math.max(dt, a0 + T - k); if (!t.gone) me.ry = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); const v = cl(L / w, 0, 130); me.vel.x = Math.sin(me.ry) * v; me.vel.z = Math.cos(me.ry) * v; me.vel.y = cl(((t.gone ? me.pos.y : t.pos.y + .6) - me.pos.y) / w, -20, 34); me.pose = { ...P.dash, hr: [.95, 1.35, -.75], w: [-.7, 0, -.9], hl: [-.3, 1.5, 1.2] }; me.poseRate = 50; me.actor.ex = 'grin'; spark(me.pos.x + rnd(-1, 1), me.pos.y + rnd(1, 4), me.pos.z + rnd(-1, 1), { shape: 'streak', color: '#dfffe9', size: 1.3, vx: -me.vel.x * .3, vz: -me.vel.z * .3, life: .22 }); return; }
    const q = k - a0 - T; if (!zip && q < .12) { me.vel.x = Math.sin(me.ry) * 20; me.vel.z = Math.cos(me.ry) * 20; } else { me.vel.x *= .72; me.vel.z *= .72; } me.pose = keys([[0, P.wind], [.05, P.wind], [.13, P.slashA], [.3, P.slashA], [.44, P.ready]], q); me.poseRate = 55; me.actor.ex = 'grit';
    if (!hit && k > hitAt) { hit = true; const o = me.actor.at(1, 0, .5, .2); slash(o, me.ry, .2, 7.2, full ? HI : cat ? '#d9b8c4' : '#cdbf96', .26, 3.3); slash(o, me.ry, .2, 5.4, GR, .2, 3); if (zip) sfx('bigslash', { v: .5, r: 1.1 }); cut(me, t, 7, 1.45, pw * N.combo.slash, N.combo.side, { kb: 10 }); } } };
}
function swing(me, t, aim, dist, pw, full) {
  const on = aim && dist < 13, dir = me.side = -(me.side || 1), D = .4; let h = 0, a0 = 0, R = 0; if (on) { shoot(me, aim, D); a0 = Math.atan2(me.pos.x - t.pos.x, me.pos.z - t.pos.z); R = Math.max(t.r + 3, Math.min(dist + t.r, t.r + 7)); } me.vel.y = Math.max(me.vel.y, 8.5); sfx('spin', { v: .3, r: 1.5 }); sfx('whoosh', { v: .5, r: .9 });
  return { name: 'atk', dur: .62, cancel: .46, step(dt, k) {
    const q = cl(k / D); if (on && q < 1 && !t.gone) { const a = a0 + dir * 2.5 * q, x = t.pos.x + Math.sin(a) * R, z = t.pos.z + Math.cos(a) * R; me.vel.x = cl((x - me.pos.x) / dt, -70, 70); me.vel.z = cl((z - me.pos.z) / dt, -70, 70); me.ry = Math.atan2(t.pos.x - me.pos.x, t.pos.z - me.pos.z); } else if (q < 1) { me.vel.x = Math.sin(me.ry) * 17; me.vel.z = Math.cos(me.ry) * 17; } else { me.vel.x *= .75; me.vel.z *= .75; }
    me.spin = q < 1 ? dir * TAU * 1.5 * q : 0; me.pose = q < 1 ? spinOf : P.ready; me.poseRate = 34; me.actor.ex = 'grin'; if (q < 1 && Math.random() < .8) { const b = me.ry + me.spin; spark(me.pos.x + Math.sin(b) * 4, me.pos.y + 3, me.pos.z + Math.cos(b) * 4, { shape: 'pixel', color: Math.random() < .5 ? DU[0] : GR, size: .4, vy: 3, grav: 12, life: .5 }); }
    if (h < 2 && k > .12 + h * .17) { h++; slash(me.actor.at(1, 0, .3, 0), me.ry + me.spin, h > 1 ? -.12 : .12, 7, h > 1 ? GR : full ? HI : cat ? '#d9b8c4' : '#cdbf96', .26, 6, dir < 0, .35); sfx('slash', { v: .4, r: .75 + h * .1 }); cut(me, t, 7, 9, pw * N.combo.swing, N.combo.side, { kb: h > 1 ? 9 : 2 }); } } };
}
function smash(me, t, aim, dist, pw, full, high) {
  let st = 0, tk = 0; if (aim && dist > 7) shoot(me, aim, .22); if (!high) me.vel.y = 19; else me.vel.y = Math.max(me.vel.y, 5); sfx('whoosh', { v: .6, r: .8 });
  return { name: 'atk', dur: 3, cancel: 9, step(dt, k) {
    const go = () => { if (!t || t.gone || !aim) { me.vel.x = Math.sin(me.ry) * (st ? 6 : 15); me.vel.z = Math.cos(me.ry) * (st ? 6 : 15); return; } const dx = t.pos.x - me.pos.x, dz = t.pos.z - me.pos.z, L = Math.hypot(dx, dz) || 1, v = cl((L - t.r - 2.2) * 9, -6, 74); me.ry = Math.atan2(dx, dz); me.vel.x = dx / L * v; me.vel.z = dz / L * v; };
    if (st === 0) { go(); me.pose = P.up; me.poseRate = 30; me.spin = 0; me.actor.ex = 'grit'; if (k > .24) { st = 1; tk = k; } return; }
    if (st === 1) { go(); me.vel.y = -46; me.pose = { ...P.dive, w: [-.5, 0, 0], hr: [.35, 2.4, .7] }; me.poseRate = 40; me.actor.ex = 'shout'; spark(me.actor.at(8, 0, .5, .5), { shape: 'puff', color: HI, size: 1.2, end: .2, life: .3 }); if (me.pos.y - floor(me.pos.x, me.pos.z, me.pos.y) > 1 && k - tk < 2.2) return; st = 2; tk = k; this.dur = k + .42; this.cancel = k + .22; land(me, t, pw, full); }
    me.vel.x *= .6; me.vel.z *= .6; me.pose = keys([[0, P.smash], [.24, P.smash], [.42, P.ready]], k - tk); me.poseRate = 50; me.actor.ex = 'grit'; } };
}
function land(me, t, pw, full) {
  const c = tmp.set(me.pos.x + Math.sin(me.ry) * 2.6, 0, me.pos.z + Math.cos(me.ry) * 2.6); c.y = floor(c.x, c.z, me.pos.y + 1); const g = c.clone(); wave(g, 7, HI, .4, 1); wave(g, 5, GR, .5, 1); if (cat) { mark('paw', g.x, g.z, 5.4, { color: '#ff7fae', life: 1.3, y: g.y, ang: me.ry }); burst(V(g.x, g.y + 1, g.z), 7, { shape: 'paw', colors: ['#ff8fb3', '#ffffff'], size: 1.2, speed: 11, up: true, rot: 0, spin: 0, life: .8 }); meow(.4, .35); } else if (full) mark('splat', g.x, g.z, 4.4, { color: '#7a6438', life: 1.4, y: g.y }); dust(g, 14, 1.4, { speed: 15, size: 1.6 }); burst(g.setY(g.y + 1), 16, { shape: 'pixel', colors: DU, size: .6, speed: 18, grav: 38, up: true, life: .8 }); sfx('slam', { v: .55, r: 1.15 }); shake(.5);
  let main = t; for (const e of foes()) { const d = Math.hypot(e.pos.x - g.x, e.pos.z - g.z) - e.r; if (d > 6 || Math.abs(e.pos.y - me.pos.y) > 7) continue; hurt(e, pw * (e === main || !main ? N.combo.smash : N.combo.smash * .55), { from: me.pos, kb: 14, kind: full ? 'mace' : 'sword', smash: full, big: full && e === main, up: 5 }); } stop(.05);
}

// ---- 1: Rizz. A beam at one enemy that cannot move while it lasts; a hit on แปน ends it at once ----
function beamMesh() {
  const n = 28, p = [], id = []; for (let i = 0; i <= n; i++) { p.push(i / n, -1, 0, i / n, 1, 0); if (i < n) { const q = i * 2; id.push(q, q + 1, q + 2, q + 2, q + 1, q + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(id);
  const u = { a: { value: V() }, b: { value: V() }, k: { value: 0 }, w: { value: 1 }, t: { value: 0 }, hdr: U.hdr }, m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: u, vertexShader: `uniform vec3 a,b;uniform float k,w,t;varying vec2 u;void main(){u=position.xy;float x=position.x;vec4 v=viewMatrix*vec4(mix(a,b,x*k),1.),q=viewMatrix*vec4(b-a,0.);vec2 n=normalize(vec2(-q.y,q.x)+vec2(1e-5));float s=w*(.82+.18*sin(x*30.-t*26.))*(.35+.65*smoothstep(0.,.16,x));v.xy+=n*(position.y*s+sin(x*9.-t*9.)*.22*x*(1.-x)*4.);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `precision highp float;uniform float t,hdr;varying vec2 u;void main(){float d=abs(u.y),f=fract(u.x*5.-t*3.4);vec3 c=mix(vec3(1.),vec3(1.,.30,.62),smoothstep(.10,.26,d));c=mix(c,vec3(1.,.80,.26),smoothstep(.56,.62,d)*(1.-smoothstep(.70,.76,d)));float a=d<.76?.96:(1.-d)/.24*.5;if(d>.76)c=vec3(1.,.36,.66);c=mix(c,vec3(1.,.72,.86),step(.8,f)*.7*step(d,.56));gl_FragColor=vec4(c*(1.+hdr*.18),a);}` })); m.frustumCulled = false; m.renderOrder = 7; m.u = u; return m;
}
const hearts = (v, n, o = {}) => burst(v, n, { shape: HE(), colors: cat ? [PK, '#ffffff', '#ffb8cf'] : [PK, '#ff9ccb', '#ffd23f'], size: 1.1, speed: 9, rot: 0, spin: 0, life: .7, ...o });
function rizz(me, e) {
  const T0 = .32, T1 = T0 + N.rizz.time; let nx = T0 + .08, on = false, last = false; me.ry = Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z); say(Math.random() < .5 ? 's1' : 's1b'); sfx('shing', { v: .4, r: 1.5 }); meow(.5); me.hold('back'); const from = V(), to = V();
  const off = () => { if (beam) { G.scene.remove(beam); } if (on) release(e); on = false; dark(1); };
  return { name: 'rizz', dur: T1 + .3, slow: 0, noTurn: true, end() { off(); me.hold('sword'); },
    broken() { say('brk'); sfx('glass', { v: .6 }); sfx('sadhorn', { v: .3, r: 1.5 }); hearts(from, 12, { colors: ['#9a8aa0', '#c8b8c8', PK], grav: 24, speed: 12 }); emit('toast', tt('โดนตี! ลำแสงขาดแล้ว', 'You got hit! The beam broke')); me.brokeN = (me.brokeN || 0) + 1; },
    step(dt, k) {
      if ((e.dead || e.gone) && k < T1) { if (on) { off(); hearts(from, 6); } this.dur = Math.min(this.dur, k + .22); nx = 99; last = true; } else me.ry = turn(me.ry, Math.atan2(e.pos.x - me.pos.x, e.pos.z - me.pos.z), 20, dt); me.poseRate = 18;
      if (k < T0) { me.pose = { hr: [.42, 2.55, .35], gr: 'open', er: [1, .2, -.3], hl: [-.62, .55, -.1], el: [-1, -.1, -.4], lean: [-.12, .25, .06], head: [-.12, -.2, .14], fl: [-.38, 0, .1], fr: [.4, 0, -.15] }; me.actor.ex = 'smile'; if (Math.random() < .5) spark(me.actor.at(0, rnd(-1, 1), rnd(0, 1.2), .8), { shape: 'star', color: '#ffffff', size: .8, life: .35 }); return; } // the hair flick
      if (k < T1 && !e.dead && !e.gone) {
        if (!on) { on = true; if (!beam) beam = beamMesh(); G.scene.add(beam); sfx('laser', { v: .55, r: .8 }); sfx('twinkle', { v: .4 }); hearts(chest(e, tmp), 10); shake(.25); } paralyze(e, .3); const q = k - T0; me.pose = { ...P.point, hr: [.3, 1.62, 1.55], lean: [-.1, .4, .05], head: [-.05, -.35, .12 + .04 * Math.sin(q * 9)], hl: [-.62, .6, -.05], el: [-1, -.1, -.4], hip: Math.sin(q * 9) * .03 }; me.actor.ex = 'grin';
        from.copy(me.actor.at(8, 0, -.45, .05)); chest(e, to); beam.u.a.value.copy(from); beam.u.b.value.copy(to); beam.u.k.value = eo(q / .12); beam.u.w.value = 1.2 + .14 * Math.sin(q * 30); beam.u.t.value = S.t; light(1, to, '#c23a7c', 9); if (q > .1 && Math.random() < dt * 34) { const u = rnd(.05, .9); spark(from.x + (to.x - from.x) * u + rnd(-.5, .5), from.y + (to.y - from.y) * u + rnd(-.5, .5), from.z + (to.z - from.z) * u + rnd(-.5, .5), { shape: HE(), color: Math.random() < .7 ? PK : cat ? '#ffffff' : '#ffd23f', size: rnd(.6, 1), vy: 3, life: .6, rot: 0, end: .2 }); }
        if (Math.random() < dt * 26) { const a = S.t * 5 + Math.floor(rnd(3)) / 3 * TAU; spark(e.pos.x + Math.cos(a) * (e.r + .8), e.pos.y + e.hgt + 1.1, e.pos.z + Math.sin(a) * (e.r + .8), { shape: HE(), color: PK, size: .9, life: .22, rot: 0, end: .7 }); }
        if (k > nx) { nx += N.rizz.every; hurt(e, me.atk * N.rizz.tick, { kind: 'beam', color: PK, pierce: true }); if (e.para === 0) paralyze(e, .3); hearts(to, 3, { size: .8, speed: 7, life: .45 }); sfx('beep', { v: .16, r: 1.1 + (k - T0) * .28 }); } return; }
      if (!last) { last = true; hurt(e, me.atk * N.rizz.last, { from: me.pos, kb: 12, kind: 'beam', big: true, pierce: true }); chest(e, to); hearts(to, 18, { speed: 15, size: 1.4 }); burst(to, 8, { shape: 'star', color: '#ffffff', size: 1.1, speed: 14 }); wave(tmp.copy(e.pos).setY(e.g ?? e.pos.y), 6, PK, .45); sfx('impact', { v: .6 }); sfx('ding', { v: .5, r: 1.2 }); shake(.4); stop(.05); off(); } me.pose = { ...P.cool, hr: [.45, 1.75, .95], gr: 'point', er: [1, -.3, -.4], head: [-.1, .1, .1] }; me.actor.ex = 'smile'; } };
}

// ---- 2 and 3: the girls' shadows come to help ----
const spot = (me, i, n) => { const a = me.ry + (n === 1 ? .9 : (i - 1) * 1.15), r = n === 1 ? 5 : 6.5; return [me.pos.x + Math.sin(a) * r, me.pos.z + Math.cos(a) * r]; };
const callOut = (id, v = .8) => setTimeout(() => say('@' + id + '_go', v, true), 620);
function one(me) {
  let did = false; const L = choose(1); say(Math.random() < .5 ? 's2' : 's2b'); sfx('sparkle', { v: .4, r: .8 }); me.hold('back'); const p = spot(me, 0, 1), m = mark('mark', p[0], p[1], 3, { color: VI });
  return { name: 'one', dur: .95, slow: .35, noTurn: true, end() { m.off(); me.hold('sword'); }, step(dt, k) { me.pose = k < .34 ? { ...P.raise, hl: [-.62, .6, -.05], el: [-1, -.1, -.4], hr: [.7, 2.6, .3], gr: 'point' } : { ...P.point, gr: 'point', hr: [.75, 1.5, 1.25] }; me.poseRate = 20; me.actor.ex = 'grin'; light(0, me.pos, '#4a3490', 11); if (!did && k > .34) { did = true; if (L[0]) { summon(L[0], p[0], p[1], N.one.life, 'one'); callOut(L[0]); me.lastGirls = L; } sfx('summon', { v: .55 }); meow(.5); shake(.3); m.off(); } if (k > .7) dark(0); } };
}
function three(me) {
  const L = choose(3); let n = 0; say('s3'); sfx('powerup', { v: .5, r: .8 }); flash('#8a5ad8', .35); me.hold('back'); const M = L.map((_, i) => { const p = spot(me, i, 3); return { p, m: mark('mark', p[0], p[1], 3, { color: VI }) }; }); me.lastGirls = L;
  return { name: 'three', dur: 1.9, slow: 0, inv: true, noTurn: true, end() { M.forEach(q => q.m.off()); me.hold('sword'); dark(0); }, step(dt, k) {
    me.pose = k < 1.35 ? { ...P.raise, hip: Math.sin(k * 8) * .04 } : { ...P.point, hl: [-.62, .6, -.05], el: [-1, -.1, -.4] }; me.poseRate = 16; me.actor.ex = k < 1.35 ? 'shout' : 'grin'; light(0, me.pos, '#5a3aa0', 15); if (Math.random() < .7) { const a = rnd(TAU), r = rnd(1, 6); spark(me.pos.x + Math.cos(a) * r, me.pos.y + .3, me.pos.z + Math.sin(a) * r, { shape: Math.random() < .3 ? HE() : 'puff', color: Math.random() < .5 ? VI : '#4a3a80', size: 1, end: .2, vy: rnd(8, 16), life: .6, rot: 0 }); }
    if (n < L.length && k > .55 + n * .27) { const q = M[n]; summon(L[n], q.p[0], q.p[1], N.three.life - n * .27, 'three'); q.m.off(); sfx('summon', { v: .5, r: .9 + n * .14 }); shake(.35); if (n === 0) callOut(L[0]); n++; if (n === L.length) { startRing(me); say('s3b'); meow(.6); } } } };
}
function startRing(me) { ring?.m.off(); ring = { me, tk: 0, t: 0, m: mark('mark', me.pos.x, me.pos.z, N.three.ring, { color: PK, y: me.pos.y, alpha: .9 }) }; wave(me.pos, N.three.ring * 1.6, PK, .6, 1); hearts(tmp.copy(me.pos).setY(me.pos.y + 2), 22, { speed: 15, up: true, size: 1.3 }); pillar(me.pos, 3.4, 22, PK, .7); sfx('boom', { v: .5, r: 1.4 }); shake(.6); }
export const ringOn = () => !!ring;
function updateRing(dt) {
  if (!ring) return; const me = ring.me; if (me.dead || !allies.some(q => q.group === 'three' && !q.out)) { ring.m.off(); ring = null; return; } ring.t += dt; ring.tk += dt; if (!ring.m.ok) ring.m = mark('mark', me.pos.x, me.pos.z, N.three.ring, { color: PK, alpha: .9 }); const y = floor(me.pos.x, me.pos.z, me.pos.y + 1); ring.m.move(me.pos.x, me.pos.z, y); const R = N.three.ring; if (ring.m.d) { const r = R * (1 + .025 * Math.sin(ring.t * 6)); ring.m.d.u.r.value.set(r, r); }
  if (Math.random() < dt * 26) { const a = rnd(TAU), r = R * Math.sqrt(rnd(.25, 1)); spark(me.pos.x + Math.cos(a) * r, y + .4, me.pos.z + Math.sin(a) * r, { shape: Math.random() < .4 ? HE() : 'dot', color: Math.random() < .7 ? PK : VI, size: rnd(.5, .9), end: .1, vy: rnd(4, 9), life: .55, rot: 0 }); }
  if (ring.tk > N.three.every) { ring.tk = 0; let n = 0; for (const e of foes()) if (Math.hypot(e.pos.x - me.pos.x, e.pos.z - me.pos.z) - e.r < R && Math.abs(e.pos.y - y) < 8 && me.pos.y - y < 9) { hurt(e, me.atk * N.three.tick, { from: me.pos, kb: 2, kind: 'splash' }); n++; } if (n) { wave(me.pos, R, PK, .3, R * .6); me.ringHits = (me.ringHits || 0) + n; } }
}
export function update(dt) { updateLine(dt); updateAllies(dt); updateRing(dt); }
export function clear() { reel(); if (beam) G.scene.remove(beam); clearAllies(); ring?.m.off(); ring = null; }

// ---- icons in the same style as Poont's ----
const ic = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`, K = 'stroke="#1a1226"';
const br = (x, y, r, s = 1) => `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})"><path d="M-1.8 2h3.6v18h-3.6z" fill="#b97a3d" ${K} stroke-width="1.8"/><path d="M-4.5 3L-10-15l19-7 1 7L4.5 3z" fill="#e9eef8" ${K} stroke-width="2" stroke-linejoin="round"/><path d="M-3.4 2L-7-12l12-4.5 2 3L3.4 2z" fill="#f6cf6a"/><path d="M-2 1L-3.5-12M1 1L1.5-14" stroke="#c98a2b" stroke-width="1.6"/><path d="M-5.2.5h10.4v4H-5.2z" fill="#e8505b" ${K} stroke-width="1.6"/></g>`;
const hrt = (x, y, s, c = PK) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 9C-13 0-9-9-4-9c2.4 0 4 2 4 3.4C0-7 1.6-9 4-9c5 0 9 9-4 18z" fill="${c}" ${K} stroke-width="${2 / s}" stroke-linejoin="round"/>`;
const girl = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M-12 1C-13-12-7-17 0-17S13-12 12 1c0 6 3 10 1 15-3 2-6 1-8-1H-5c-2 2-5 3-8 1-2-5 1-9 1-15z" fill="#8f78d8" ${K} stroke-width="2.2" stroke-linejoin="round"/><path d="M-7 21c0-7 2-10 7-10s7 3 7 10z" fill="#f4efff" ${K} stroke-width="2"/><path d="M-8.5 0C-9-7-5-9 0-9s9 2 8.5 9C8 7 4 10.5 0 10.500S-8 7-8.5 0z" fill="#3a2c6c" ${K} stroke-width="1.8"/><path d="M-9.5-2C-9-10-4-12 0-12s9 2 9.5 10C6-3 5-5 4-8 1-4-5-2-9.5-2z" fill="#a994ee"/><ellipse cx="-3.6" cy="2.2" rx="2" ry="2.8" fill="${c}"/><ellipse cx="3.6" cy="2.2" rx="2" ry="2.8" fill="${c}"/><path d="M5-14l5-4 1 5 4 3-5 2z" fill="${c}" ${K} stroke-width="1.6" stroke-linejoin="round"/></g>`;
export default {
  id: 'paen', ready: true, model: 'paen', color: GOLD, voice: 'paen', reach: N.hook, name: { th: 'แปน', en: 'Pan' }, rest: { hr: [.95, .9, .3], w: [.2, 1.2, -.45] }, tip: ['ยิงลำแสงริซ อย่าให้โดนตีระหว่างยิง', 'fire the Rizz beam, and do not get hit meanwhile'], role: { th: 'นักริซสายไม้กวาด', en: 'Rizz and a big broom' },
  about: { th: 'ปากเก่ง ชอบก่อเรื่อง แต่ขี้กลัวครู เลยให้เสน่ห์กับไม้กวาดสู้แทน', en: 'Big mouth, always in trouble, scared of teachers. Lets charm and a broom do the fighting.' },
  hp: lv => 235 + 33 * lv, atk: lv => 20 + 4 * lv, atkTime: N.atkTime, basic, update, clear, load(me) { theme(me); loadGirls(); },
  draw() { const T = S.me.tail; if (T) T.sway(S.t, cl(Math.hypot(S.me.vel.x, S.me.vel.z) / 20)); drawAllies(); },
  gear(me) { const kit = me.skin === 'cat' ? 'cat' : 'base'; if (kit === 'cat') { me.tail = tail('#2a2433', '#ffb3c9'); me.tail.position.set(0, .06, -.32); me.actor.N[2].add(me.tail); } const s = broom(kit), b = broom(kit), w = elytra(), o = new THREE.Group(); s.rotation.y = PI / 2; b.scale.setScalar(.82); b.position.set(.55, -1.7, -.42); b.rotation.set(0, 0, .32); o.add(b); me.actor.wp.add(s); me.actor.back.add(w, o); o.visible = false; me.elytra = w; return { sword: s, back: o }; },
  m1: { name: { th: 'ดาบไม้กวาดยักษ์กับตะขอ', en: 'Broom blade and hook' }, icon: ic(br(25, 25, 34, 1.06) + `<path d="M7 40c4-1 6-4 6-8" fill="none" stroke="#58c07f" stroke-width="3" stroke-linecap="round"/><path d="M4 36l3 5 5 1" fill="none" ${K} stroke-width="3" stroke-linecap="round"/>`), desc: { th: 'คอมโบ 3 ท่า: เกี่ยวตะขอพุ่งเข้าไปฟัน เหวี่ยงรอบศัตรู แล้วทุบจนโล่แตก กลางอากาศทุบได้ทันที', en: 'A 3-hit combo: hook in with a slash, swing around the enemy, then smash and break shields. In mid-air you smash right away.' } },
  skills: [
    { id: 's1', need: true, name: { th: 'ริซ', en: 'Rizz' }, cd: N.rizz.cd, lv: N.rizz.lv, range: N.rizz.range, cast: rizz, icon: ic(`<path d="M3 27L31 14v20z" fill="#ffd1e6"/><path d="M3 27L31 18v12z" fill="#ff6fb5" ${K} stroke-width="1.6"/>` + hrt(33, 24, 1.25) + `<path d="M3 21l6 6-6 6z" fill="#ffd23f" ${K} stroke-width="1.6"/>`), desc: { th: 'ยิงลำแสงริซใส่ศัตรู 1 ตัว เป้าหมายขยับไม่ได้และโดนดาเมจตลอดที่อยู่ในลำแสง แต่ระหว่างยิงแปนโดนตีได้ ถ้าโดนตีลำแสงจะขาดทันที', en: 'A rizz beam at one enemy. The target is paralyzed and takes damage for as long as the beam holds. Pan can be hit while using it, and any hit breaks the beam at once.' } },
    { id: 's2', show: 9, name: { th: 'ซัมมอนเนอร์ริซ', en: 'Summoner rizz' }, cd: N.one.cd, lv: N.one.lv, range: N.one.range, no: () => wait4('', loadGirls), cast: one, icon: ic(girl(23, 23, 1.05, '#ff9ec4') + hrt(40, 34, .55)), desc: { th: `สุ่มเรียกเงาผู้หญิงในเรื่อง 1 คน (ใจใจ อึ้งย้ง มันตา เพลิน หรือละออง) มาช่วยสู้ ${N.one.life} วินาที แต่ละคนมีท่าของตัวเอง`, en: `Summons the shadow of one random girl from the story (Jaijai, Ungyong, Manta, Ploen or La-ong) to fight beside you for ${N.one.life} seconds. Each has her own moves.` } },
    { id: 's3', show: 11, name: { th: 'อัลติเมทริซ', en: 'Ultimate rizz' }, cd: N.three.cd, lv: N.three.lv, range: N.three.range, no: () => wait4('', loadGirls), cast: three, icon: ic(`<circle cx="24" cy="24" r="21" fill="none" stroke="#ff6fb5" stroke-width="3.5" stroke-dasharray="10 5"/>` + girl(12, 25, .62, '#54c8ff') + girl(36, 25, .62, '#4fe0a0') + girl(24, 23, .84, '#ff9ec4')), desc: { th: 'สุ่มเรียกเงาผู้หญิงในเรื่อง 3 คนมาช่วยสู้ 1 นาที ระหว่างนั้นจะมีวงดาเมจเล็กๆ รอบตัวแปนด้วย', en: 'Summons the shadows of 3 random girls from the story to fight for 1 minute. While they are here, a small ring around Pan damages enemies.' } }
  ]
};
void trail; void leave; void VI;
