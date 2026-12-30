// The orbital cannon: Poont's third ability after the upgrade (hold to charge), and the strike that Karn borrows for his finale
import { G } from '../gfx.js';
import { V } from '../shape.js';
import { P } from '../rig.js';
import { S } from '../state.js';
import { I } from '../input.js';
import { station } from './gear3.js';
import { near, flat, live, ray, yawTo, legs, closest } from './kit.js';
import { spark, burst, dust, mark, wave, pillar, num, shake, stop, flash, light, dark } from '../fx.js';
import { floor } from '../world.js';
import { hurt } from '../enemies.js';
import { sfx, say } from '../audio.js';
import { cl, mix, eo, ss, PI, TAU, rnd, pick, tt, turn } from '../util.js';
// min and max: damage of a tap and of a full charge as a multiple of the attack stat · full: seconds until the bar is full · keep: how long he can hold it then
export const N = { min: 8, max: 55, edge: .6, full: 3.2, keep: 3, radius: [8, 16], cd: 20, lv: 50, range: 64 };
const CY = '#5fd3ff', PA = '#e2faff', VI = '#a98bff', COL = [CY, PA, '#ffffff', VI], tmp = V(), t2 = V(), HIGH = 22.5;
// the light falls from `top` onto the ground at c. q: 0..1, how strong. Returns a step function that is true when it is over
export function strike(top, c, q, land) {
  const R = [ray('#2f8fff', CY), ray(CY, '#ffffff')], g = c.clone(), a = V(), r = mix(N.radius[0], N.radius[1], q), W = mix(1.6, 5.2, q); let t = 0, hit = 0, w = 0; for (const x of R) { x.visible = false; G.scene.add(x); } sfx('laser', { v: .8, r: .45 }); sfx('jet', { v: .6, r: .6 });
  return { step(dt) {
    t += dt; const T = .55 + q * .5, open = eo(cl(t / .09)) * (1 - ss(T - .22, T, t)), wd = W * open * (1 + Math.sin(t * 80) * .06); a.copy(top()); for (const x of R) x.visible = open > .02; R[0].set(a, g, Math.max(.01, wd)); R[1].set(a, g, Math.max(.01, wd * .6)); light(0, tmp.copy(g).setY(g.y + 3), CY, (20 + q * 22) * open);
    if (!hit && t > .08) { hit = 1; land(g, r); flash('#dff8ff', .4 + .3 * q); shake(.8 + q * .8); stop(.06 + q * .08); sfx('boom', { v: .8, r: 1.1 - q * .35 }); sfx(q > .6 ? 'nuke' : 'slam', { v: .8 }); pillar(g, r * .45, 40, PA, .8); mark('splat', g.x, g.z, r * .9, { color: '#33456b', life: 3.4, y: g.y }); dust(g, 20, 3, { speed: 16 + 16 * q, size: 2.2 }); burst(tmp.copy(g).setY(g.y + 1.5), 34, { shape: 'pixel', colors: ['#8fb3d8', CY, '#ffffff', '#5b6a85'], size: .9, speed: 26, grav: 42, up: true, life: 1.1 }); }
    while (w < 3 && t > .08 + w * .13) { wave(g, r * [1, 1.35, 1.7][w], ['#ffffff', CY, VI][w], .55 + w * .1, 1); w++; } if (open > .3) for (let i = 0; i < 4; i++) { const b = rnd(TAU), d = wd * rnd(.8, 1.6); spark(g.x + Math.cos(b) * d, g.y + rnd(0, 22), g.z + Math.sin(b) * d, { shape: i % 2 ? 'streak' : 'dot', color: pick(COL), size: rnd(.9, 1.8), vy: -26, vx: Math.cos(b) * 7, vz: Math.sin(b) * 7, life: .35 }); } return t > T; }, end() { for (const x of R) G.scene.remove(x); dark(0); } };
}
let ST = null; const sky = () => ST ||= station();
const point = { ...P.raise, hr: [.55, 2.7, .55], gr: 'point', hl: [-.55, .7, .45], gl: 'fist', w: [2.2, 0, 0], lean: [-.1, .1, 0], head: [-.28, 0, 0] }, give = { ...P.down, hr: [.25, 1.0, 1.4], gr: 'point', hl: [-.7, .8, -.3], w: [2.2, 0, 0], hip: -.3 };
export function orbital(later) { return (me, e) => { // hold to charge, let go to fire
  I.drop = false; for (const x of [...later]) if (x.orbital) { x.end(); later.splice(later.indexOf(x), 1); } const O = sky(), at = V(), look = V(); let going = false, q = 0, m = null, max = 0, hum = 0, t = 0, gone = 0, spin = 0; me.hold(null); if (e) at.copy(e.pos); else at.set(me.pos.x + Math.sin(me.ry) * 22, 0, me.pos.z + Math.cos(me.ry) * 22); at.y = floor(at.x, at.z, (e ? e.pos.y : me.pos.y) + 2) + .1; say('orb', 1); sfx('summon', { v: .5, r: .7 }); G.scene.add(O); O.scale.setScalar(.01); look.copy(me.pos).setY(me.pos.y + 5);
  // the station stays for a moment after the shot and then flies away
  const sat = { orbital: 1, t: 0, step(dt) { this.t += dt; const up = gone ? (S.t - gone) : 0, y = at.y + HIGH + 46 * (1 - eo(cl(this.t / .8))) + (up > .5 ? (up - .5) ** 2 * 60 : 0) + Math.sin(this.t * 2) * .4 + (going ? 1.6 * Math.exp(-up * 5) : 0); spin += dt * (going ? .4 : .5 + q * 5); O.position.set(at.x, y, at.z); O.rotation.set(Math.sin(this.t * 1.3) * .03, spin, Math.cos(this.t * 1.1) * .03); O.scale.setScalar(1.3); O.u.glowC.value.set(CY).multiplyScalar(.05 + .3 * q * (going ? Math.exp(-up * 3) : 1)); return !!gone && up > 1.6; }, end() { G.scene.remove(O); m?.off(); } }; later.push(sat); const muzzle = () => t2.set(O.position.x, O.position.y - 6.4, O.position.z);
  const act = { name: 'orbital', dur: 99, slow: .3, noTurn: true, charging: true, min: 0, far: 0, tilt: .07, look, end() { m?.off(); m = null; me.fill = 0; me.hold('sword'); dark(0); if (!going) { me.cd[2] = Math.max(me.cd[2], 1.2); gone ||= S.t - .5; } }, step(dt, k) {
    t += dt; this.far = 25 * cl(k / .6); look.set(mix(me.pos.x, at.x, .4), me.pos.y + 4.4 + 9.6 * cl(k / .6), mix(me.pos.z, at.z, .4)); me.ry = turn(me.ry, yawTo(me.pos, at), 10, dt);
    if (!going) {
      q = cl((k - .15) / N.full); me.fill = Math.max(.001, q); if (!live(e)) e = live(S.target) && flat(S.target.pos, me.pos) < N.range ? S.target : closest(at, 16) || null; if (e) { const f = 1 - Math.exp(-9 * dt); at.x = mix(at.x, e.pos.x, f); at.z = mix(at.z, e.pos.z, f); at.y = floor(at.x, at.z, e.pos.y + 2) + .1; } me.pose = legs(me, point, dt); me.poseRate = 20; me.actor.ex = q < 1 ? 'grin' : 'shout'; const r = mix(N.radius[0], N.radius[1], q); if (!m?.d) m = mark('mark', at.x, at.z, r, { color: CY, y: at.y }); m.move(at.x, at.z, at.y); if (m.d) { m.d.u.r.value.set(r, r); m.d.u.k.value = q; }
      const z = muzzle(); light(0, z, CY, 5 + q * 18); for (let i = 0; i < 2 + q * 3; i++) { const a = rnd(TAU), d = rnd(4, 9), y = rnd(-3, 5); spark(z.x + Math.cos(a) * d, z.y + y, z.z + Math.sin(a) * d, { shape: 'dot', color: pick(COL), size: 1.3, end: .2, vx: -Math.cos(a) * d * 3, vy: -y * 3, vz: -Math.sin(a) * d * 3, life: .32 }); } spark(z, { shape: 'dot', color: q >= 1 ? '#ffffff' : CY, size: 1.5 + q * 5, end: .5, life: .1 }); if (Math.random() < .5) spark(at.x, at.y + rnd(1, HIGH - 8), at.z, { shape: 'streak', color: PA, size: .8, vy: -20, life: .3 });
      hum -= dt; if (hum < 0) { hum = .22; sfx('blip', { v: .18 + q * .2, r: .7 + q * 1.4 }); } if (q >= 1 && !max) { max = 1; sfx('ding', { v: .6, r: 1.3 }); num(tmp.copy(me.pos).setY(me.pos.y + 8), tt('เต็มแล้ว!', 'MAX!'), 'big'); flash('#c8f2ff', .25); }
      if (I.drop && k > .05) { this.dur = k; sfx('beep', { v: .4, r: .7 }); return; }
      if (k > .75 && !I.hold.s3 && k >= this.min || k > N.full + N.keep) { going = true; this.charging = false; this.inv = true; this.slow = 0; I.lastDir = null; me.wait(2); me.fill = 0; m?.off(); m = null; gone = S.t; me.fired = q; say('orb2', 1, true); this.dur = k + 1.15 + q * .4; later.push(strike(muzzle, at.clone(), q, (g, r) => { me.struck = near(g, r, x => { const main = x === e, k_ = Math.pow(q, 1.25); hurt(x, me.atk * mix(N.min, N.max, k_) * (main ? 1 : N.edge), { from: g, kb: 26, up: x.T.boss ? 0 : 13, kind: 'mace', smash: true, big: true, crit: main && q >= 1, color: CY }); }, 24); num(tmp.copy(g).setY(g.y + 10), q >= 1 ? 'ORBITAL CANNON!' : 'BOOM!', 'crit big'); })); } return; }
    me.pose = give; me.poseRate = 30; me.actor.ex = 'grin'; } };
  return act;
}; }
void PI;
