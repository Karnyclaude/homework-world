// Small helpers the /12 characters share: icons, legs that keep running under an aiming body, thrown things, and long-lived effects
import * as THREE from '../lib/three.module.min.js';
import { G, flockOf, thing } from '../gfx.js';
import { V, Bag, cyl } from '../shape.js';
import { run, walk, DEF } from '../rig.js';
import { S } from '../state.js';
import { spark } from '../fx.js';
import { foes, chest } from '../enemies.js';
import { h } from '../world.js';
import { ss, turn, mix } from '../util.js';
const tmp = V(), M = new THREE.Matrix4(), QT = new THREE.Quaternion(), EU = new THREE.Euler(0, 0, 0, 'YXZ'), SC = V(), Z = V(0, 0, 1);
export const ic = d => `<svg viewBox="0 0 48 48" aria-hidden="true">${d}</svg>`, K = 'stroke="#1a1226"';
// one copy of a flock at p; anything that comes too close to the camera shrinks away
export const place = (f, p, rx, ry, rz, s = 1, soft = 1) => { if (soft) s *= Math.max(.02, ss(2.5, 7, p.distanceTo(G.cam.position))); EU.set(rx, ry, rz); f.put(M.compose(p, QT.setFromEuler(EU), SC.set(s, s, s))); };
export const placeQ = (f, p, q, s = 1) => { s *= Math.max(.02, ss(2.5, 7, p.distanceTo(G.cam.position))); f.put(M.compose(p, q, SC.set(s, s, s))); };
export const alongQ = (v, spin = 0) => QT.setFromUnitVectors(Z, tmp.copy(v).normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(Z, spin));
// the top half does something, the legs run or walk with the speed
export function legs(me, pose, dt) { const v = Math.hypot(me.vel.x, me.vel.z); if (me.state !== 'ground') return { ...pose, fl: [-.3, .5, .35], fr: [.3, .3, -.3] }; if (v < 1.4) return pose; me.ph += v * dt * (v > 10 ? .062 : .1); const back = Math.sin(me.ry) * me.vel.x + Math.cos(me.ry) * me.vel.z < 0 ? -1 : 1, r = v > 9 ? run(me.ph * back, .85, 1) : walk(me.ph * back, 1); return { ...pose, fl: r.fl, fr: r.fr, al: r.al, ar: r.ar, hip: (r.hip || 0) + (pose.hip || 0) * .4 }; }
export const live = e => e && !e.dead && !e.gone && !e.rest;
export const target = me => live(S.target) ? S.target : null;
export const yawTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const face = (me, e, dt, r = 16) => { if (live(e)) me.ry = dt ? turn(me.ry, yawTo(me.pos, e.pos), r, dt) : yawTo(me.pos, e.pos); };
// everyone around a point
export function near(p, r, f, tall = 9) { let n = 0; for (const e of foes()) if (flat(e.pos, p) - e.r < r && Math.abs(e.pos.y - p.y) < tall) { f(e); n++; } return n; }
export const closest = (p, r, not) => { let b = null, D = r; for (const e of foes()) { if (not?.includes(e)) continue; const d = flat(e.pos, p) - e.r; if (d < D) { D = d; b = e; } } return b; };
// effects that go on after the move itself is over
export function Later() { const L = []; return { L, add(o) { L.push(o); return o; }, update(dt) { for (let i = L.length - 1; i >= 0; i--) if (L[i].step(dt) === true) { const [o] = L.splice(i, 1); o.end?.(); } }, clear() { for (const o of L.splice(0)) o.end?.(); } }; }
// things that fly: { p, v, r, life, home (turn rate towards e), e, g (gravity), pierce, hit(e, shot), land(p), look: 'v' points along the way, or 'spin', s, fx(shot, dt) }
export function Shots(geo, n = 24) {
  let f = null; const L = []; return {
    L, add(o) { const s = { t: 0, r: .5, life: 1.6, s: 1, look: 'v', seen: [], a: 0, ...o, p: o.p.clone(), v: o.v.clone() }; if (L.length >= n) L.shift(); L.push(s); return s; },
    update(dt) {
      if (!L.length && !(f && f.n)) return; if (!f) f = flockOf(geo(), n); f.begin();
      for (let i = L.length - 1; i >= 0; i--) {
        const s = L[i]; if (!(s.wait > 0)) s.t += dt; if (s.wait > 0) { s.wait -= dt; s.hold?.(s, dt); placeOne(s, dt); continue; } if (s.home) { if (!live(s.e)) s.e = s.find ? s.find(s) : null; if (s.e) { const V0 = s.v.length(), k = 1 - Math.exp(-s.home * (1 + s.t * 2) * dt); chest(s.e, tmp).sub(s.p).normalize().multiplyScalar(V0); s.v.lerp(tmp, k).setLength(V0); } } if (s.g) s.v.y -= s.g * dt;
        s.p.addScaledVector(s.v, dt); s.fx?.(s, dt); let gone = s.t > s.life; if (!gone) for (const e of foes()) { if (s.seen.includes(e)) continue; const dx = e.pos.x - s.p.x, dz = e.pos.z - s.p.z, c = e.pos.y + e.hgt * .5 + (e.hop || 0), R = e.r + s.r; if (dx * dx + dz * dz < R * R && Math.abs(s.p.y - c) < e.hgt * .5 + s.r + .7) { s.seen.push(e); if (s.hit(e, s) !== 'on' && !s.pierce) { gone = true; break; } } }
        if (!gone && s.p.y < h(s.p.x, s.p.z) + (s.low ?? .15)) { if (s.land?.(s) !== 'on') gone = true; } if (gone) { s.off?.(s); L.splice(i, 1); continue; } placeOne(s, dt);
      } f.end();
      function placeOne(s, dt) { if (s.put) s.put(f, s, dt); else if (s.look === 'v') placeQ(f, s.p, alongQ(s.v), s.s); else { s.a += dt * (s.spin || 14); place(f, s.p, s.a, s.ry || 0, s.a * .4, s.s); } }
    }, clear() { L.length = 0; if (f) { f.begin(); f.end(); } } };
}
// little lights that travel from one place to another (life, power)
export function stream(a, b, color, o = {}) { const T = o.life || .45, k = o.spread ?? .8, r = () => (Math.random() - .5) * 2 * k; spark(a.x + r(), a.y + r(), a.z + r(), { shape: o.shape || 'dot', color, size: o.size || .8, end: o.end ?? .3, life: T, vx: (b.x - a.x) / T, vy: (b.y - a.y) / T + (o.arc || 0), vz: (b.z - a.z) / T, grav: (o.arc || 0) * 2 / T, rot: 0 }); }
export const grow = (o, k, s = 1) => o.scale.setScalar(Math.max(.001, k * s));
// the same pose for the other hand: left and right change places
const mx = v => [-v[0], v[1], v[2]], mr = v => [v[0], -v[1], -v[2]], of = (p, q) => p[q] || DEF[q];
export const flip = p => ({ ...p, hl: mx(of(p, 'hr')), hr: mx(of(p, 'hl')), el: mx(of(p, 'er')), er: mx(of(p, 'el')), fl: mx(of(p, 'fr')), fr: mx(of(p, 'fl')), lean: mr(of(p, 'lean')), head: mr(of(p, 'head')), w: p.w2 ? mr(p.w2) : of(p, 'w'), w2: mr(of(p, 'w')), gl: p.gr, gr: p.gl, al: p.ar, ar: p.al, rz: -(p.rz || 0) });
// a beam of light from a to b, w wide. Every colour is built once and used again, or each beam would leave three shapes behind
const RODS = {};
export function ray(c1, c2 = '#ffffff') { const g = new THREE.Group(), rod = (r, c) => { const b = new Bag(); b.add(cyl(r, r, 1, 0, .5, 0, 14), c, 3); return b.geo(); }, mk = (r, c) => { return thing(RODS[r + c] ||= rod(r, c), { own: 1, line: 0, cast: 0 }); }, L = [mk(1, c1), mk(.62, '#ffffff'), mk(.3, c2)], d = V(), up = V(0, 1, 0); L[0].u.alpha && (L[0].u.alpha.value = .5); g.add(...L); g.set = (a, b, w) => { d.copy(b).sub(a); const l = d.length() || .01; g.position.copy(a); g.quaternion.setFromUnitVectors(up, d.divideScalar(l)); g.scale.set(w, l, w); }; return g; }
// the bar that fills over the head while a move is charging. f: 0 hides it, 1 is full
let bar = null; export function chargeBar(me, f) { if (!f) { if (bar) bar.hidden = true; return; } if (!bar) { bar = document.createElement('div'); bar.className = 'fillbar'; bar.innerHTML = '<i><u></u></i>'; document.getElementById('allies').append(bar); } bar.hidden = false; const c = tmp.set(me.pos.x, me.pos.y + 6.4, me.pos.z).project(G.cam); bar.style.transform = `translate(${((c.x * .5 + .5) * G.w).toFixed(1)}px,${((.5 - c.y * .5) * G.h).toFixed(1)}px) translate(-50%,-100%)`; bar.firstChild.firstChild.style.transform = `scaleX(${f.toFixed(3)})`; bar.classList.toggle('max', f >= 1); }
export const pullTo = (e, x, z, y) => { if (e.net) { S.duel?.pull(e, x, z); return; } e.pos.x = x; e.pos.z = z; if (y !== undefined) e.pos.y = y; e.vel.set(0, 0, 0); };
void mix;
