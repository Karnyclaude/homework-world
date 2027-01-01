// The crossing on the banana boat: about ten seconds, or press jump to skip
import * as THREE from './lib/three.module.min.js';
import { S } from './state.js';
import { W } from './world.js';
import { HARBOUR } from './sweet.js';
import { V } from './shape.js';
import { P } from './rig.js';
import { CAM } from './player.js';
import { I, clearInput } from './input.js';
import { emit, tt, turn, cl, ss, rnd, PI } from './util.js';
import { sfx, say } from './audio.js';
import { spark, wave } from './fx.js';
export const ride = { on: false }; const a = V(), b = V(), look = V(), up = V(0, 1, 0);
// open water between two jetties: around the big island, the short way
const path = (A, B) => { const a0 = Math.atan2(A.z, A.x), a1 = Math.atan2(B.z, B.x); let d = Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)); if (Math.abs(d) > 3.1) d = Math.abs(d); const n = Math.max(2, Math.round(Math.abs(d) / .3)), P = [new THREE.Vector3(A.x, 0, A.z)]; for (let i = 1; i < n; i++) { const a = a0 + d * i / n, r = 494 + 12 * Math.sin(i / n * PI); P.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r)); } P.push(new THREE.Vector3(B.x, 0, B.z)); return P; };
const curtain = v => document.getElementById('fade').classList.toggle('on', v);
export function sail(k, to_ = k === 'home' ? 'sweet' : 'home') {
  const me = S.me; if (ride.on || !me || me.dead || W.mode !== 'world') return false; const from = HARBOUR[k], to = HARBOUR[to_], g = from.g, man = S.npcs.find(n => n.id === 'captain'), C = new THREE.CatmullRomCurve3(path(from.boat, to.boat), false, 'centripetal'), D = cl(C.getLength() / 46, 10, 19);
  me.stopAct(); me.clear(); clearInput(); S.target = null; ride.on = true; from.busy = true; to.g.visible = false; let gone = 0, said = 0, wake = 0, ry = from.ry; sfx('horn', { v: .7 }); say('glide');
  const act = me.act = { name: 'boat', t: 0, dur: D, free: true, inv: true, look, end() { ride.on = false; from.busy = false; g.position.set(from.boat.x, .15, from.boat.z); g.rotation.set(0, from.ry, 0, 'YXZ'); to.g.visible = true; curtain(false); if (act.t < D - .01) return; me.place(to.end.x, to.end.z, to.end.y); me.ry = to.ry + PI; me.inv = 1.5; CAM.yaw = me.ry; CAM.look.set(9e3, 0, 0); emit('boat', to_); sfx('horn', { v: .35, r: 1.25 }); }, step(dt, t) {
    if (t > 1.2 && t < D - .7 && me.jumpT > 0) { me.jumpT = 0; act.t = t = D - .6; } const q = cl(t / (D - .3)), s = q < .12 ? q * q / .12 * .5 : q > .9 ? 1 - .06 - (1 - q) * .4 : q, e = ss(0, 1, q) * .35 + s * .65; C.getPointAt(cl(e), a); C.getPointAt(cl(e + .012), b); if (b.distanceToSquared(a) > .01) ry = turn(ry, Math.atan2(b.x - a.x, b.z - a.z), 3, dt);
    const bob = Math.sin(S.t * 1.7) * .22, lean = Math.sin(S.t * 1.1) * .05, c = Math.cos(ry), n = Math.sin(ry); g.position.set(a.x, .15 + bob, a.z); g.rotation.set(-.05 + Math.sin(S.t * 1.7 + 1) * .035, ry, lean, 'YXZ'); me.vel.set(0, 0, 0); me.pos.set(a.x + n * 2.6, 1.25 + bob, a.z + c * 2.6); me.ry = ry; me.pose = { ...P.cool, hl: [-1.0, 1.2, .3], hr: [1.0, 1.2, .3], hip: Math.sin(S.t * 3) * .03, head: [0, Math.sin(S.t * .8) * .35, 0], rz: -lean }; me.poseRate = 8; me.actor.ex = 'happy'; look.set(a.x, 5.4, a.z);
    if (man?.f) { man.f.pos.set(a.x - n * 3.3, 1.2 + bob, a.z - c * 3.3); man.f.ry = ry; man.f.live(dt, -9, up, false, false); man.x = man.f.pos.x; man.z = man.f.pos.z; } if (!I.lx && !I.ly) CAM.yaw = turn(CAM.yaw, ry + .45, .8, dt);
    wake -= dt; if (wake < 0 && q > .03) { wake = .07; for (const s of [-1, 1]) { spark(a.x + n * 5 + c * s * 2, .4, a.z + c * 5 - n * s * 2, { shape: 'dot', color: s > 0 ? '#ffffff' : '#c8f2ff', size: rnd(.6, 1.2), vx: c * s * 6 - n * 5, vy: rnd(5, 9), vz: -n * s * 6 - c * 5, grav: 24, life: .7 }); } wave(b.set(a.x - n * 5, .08, a.z - c * 5), 5, '#ffffff', 1.1, 1.4); }
    if (!said && t > 1.3) { said = 1; emit('toast', I.mode === 'touch' ? tt('กดกระโดดเพื่อข้าม', 'Press jump to skip') : tt('กด Space เพื่อข้าม', 'Press Space to skip')); } if (!gone && t > D - .45) { gone = 1; curtain(true); }
  } }; return true;
}
