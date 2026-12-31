// More homework monsters for the first two islands: rubber, stapler, alarm clock, paint tube, magnet and paper ghost at school; doughnut and pancake crab on Dessert Island
import { V, M4, Bag, box, cyl, cone, sph, loft, limb, torus, tube, extr, blob } from './shape.js';
import { S } from './state.js';
import { W, h, floor } from './world.js';
import { BRAIN, model, eyes, go, snd, zone, shoot, shock, lob, done } from './enemies.js';
import { burst, spark, dust, wave, mark, shake, slash } from './fx.js';
import { mix, eo, cl, turn, rnd, emit, PI, TAU } from './util.js';
const tmp = V(), INK = '#231a2c', at = (x, z, o = tmp) => o.set(x, h(x, z), z), k01 = (t, a, b) => cl((t - a) / (b - a)), ease = (a, b, dt, r) => mix(a, b, 1 - Math.exp(-r * dt));
const SG = {}, shot = (k, f) => SG[k] || (SG[k] = (() => { const b = new Bag(); f(b); return b.geo(); })());
const mouth = (b, x, y, z, w = .3) => { b.add(sph(w, x, y, z, 1.25, .8, .45, 10, 7), INK); b.add(sph(w * .6, x, y - w * .3, z + w * .24, 1.2, .55, .5, 8, 6), '#ff8fa8'); };
const feet = (b, n, w, c, sole = '#2b2638') => { for (const i of [n, n + 1]) { b.on(i); b.add(limb(.55, .2, .17), c); b.add(sph(.36, 0, -.66, .14, 1, .6, 1.4, 9, 7), sole); } void w; };
const step = (N, i, x, y, ph, k = .7) => { const s = Math.sin(ph); N[i].position.set(x, y + Math.max(0, s) * .18, 0); N[i + 1].position.set(-x, y + Math.max(0, -s) * .18, 0); N[i].rotation.x = s * k; N[i + 1].rotation.x = -s * k; };
// may a monster stand here?
const dry = (x, z) => W.mode !== 'world' || h(x, z) > 1;

// ---- the rubber: it slides at you and whatever it touches is gone ----
const RUB = [['#ff8fb0', '#3f6fd8', '#ffffff'], ['#7fd6c2', '#ff7a4a', '#fff3d0'], ['#ffd98a', '#7a5cf0', '#ffffff']];
BRAIN.eraser = {
  model: () => { const c = Math.floor(rnd(3)), [r, a, s] = RUB[c]; return model('eraser' + c, 3, b => {
    b.add(loft([{ y: .55, rx: 1.35, rz: .8, p: 4 }, { y: .75, rx: 1.5, rz: .95, p: 4 }, { y: 3.2, rx: 1.5, rz: .95, p: 4 }, { y: 3.75, rx: 1.36, rz: .84, p: 3.4, x: -.05 }, { y: 4.0, rx: .85, rz: .5, p: 3, x: -.12 }], 20), r); b.add(sph(.5, .92, 3.62, .3, 1.1, .5, .9, 9, 6), '#6b6472');
    b.add(loft([{ y: .85, rx: 1.58, rz: 1.03, p: 4 }, { y: 2.05, rx: 1.58, rz: 1.03, p: 4 }], 20), a); b.add(loft([{ y: 1.2, rx: 1.61, rz: 1.06, p: 4 }, { y: 1.62, rx: 1.61, rz: 1.06, p: 4 }], 20), s); b.add(box(1.5, .2, .06, 0, 1.41, 1.05), INK);
    eyes(b, .52, 2.95, .92, .27); mouth(b, 0, 2.42, .96, .24); for (const s of [-1, 1]) b.add(sph(.17, s * .98, 2.52, .84, 1.2, .7, .4, 8, 5), '#ff6f8f'); feet(b, 1, .6, '#6b6472', a);
  }); },
  start(e, d, a, D) { e.len = Math.min(26, d + 9); zone('line', e.pos.x, e.pos.z, 1.9, .75, 0, { owner: e, ang: a, len: e.len, color: '#ff8fb0' }); snd(e, 'penclick', { v: .4, r: .7 }); },
  act(e, dt, me, d, a, D) {
    const p = e.pos; if (e.t < .75) { e.ry = e.a; return; } const T = e.len / 44; if (e.t < .75 + T) {
      e.vel.x = Math.sin(e.a) * 44; e.vel.z = Math.cos(e.a) * 44; if (e.t - dt < .75) { snd(e, 'spray', { v: .4, r: .6 }); e.trk = .06; } if (Math.random() < .7) spark(p.x + rnd(-1, 1), p.y + .4, p.z + rnd(-1, 1), { shape: 'puff', color: '#ffffff', size: 1.4, end: .3, vy: 3, life: .5 });
      if ((e.trk -= dt) < 0) { e.trk = .12; zone('zone', p.x, p.z, 2.2, .02, D * .4, { color: '#ffffff', stay: 1.5 }); } if (!e.did && d < 3.4 && Math.abs(me.pos.y - p.y) < 4) { e.did = 1; emit('hurtme', D, p, { kb: 22 }); } return; }
    if (e.t - dt < .75 + T) burst(tmp.copy(p).setY(p.y + .5), 12, { shape: 'dot', colors: ['#6b6472', '#c9c2cf', '#ffffff'], size: .6, speed: 11, grav: 22, up: true, life: .6 }); if (e.t > 1.5 + T) done(e, 2.1);
  },
  pose(e, dt, sp, t) { const m = e.m, w = e.st === 'wind', T = (e.len || 0) / 44, dash = w && e.t > .75 && e.t < .75 + T; step(m.N, 1, .62, .78, e.ph * 6); m.rx = ease(m.rx, w && e.t < .75 ? -.38 : dash ? .95 : 0, dt, 16); m.rz = w ? 0 : Math.sin(e.ph * 6) * .1; e.hop = dash ? .35 : 0; m.sq = w && e.t < .75 ? .1 * Math.sin(e.t * 40) : Math.sin(t * 3) * .03; }
};
// ---- the stapler: long jaws, three bites in a row ----
const STAP = ['#e2543f', '#2f9a86', '#3b5bb5'];
BRAIN.stapler = {
  model: () => { const c = Math.floor(rnd(3)); return model('stapler' + c, 6, b => {
    b.add(loft([{ y: -2.6, rx: .8, rz: .22 }, { y: -2.3, rx: 1.0, rz: .3 }, { y: 1.9, rx: .9, rz: .3 }, { y: 2.6, rx: .5, rz: .22 }], 14), '#3a4158', 2, M4(0, .95, 0, PI / 2)); b.add(box(1.1, .1, 3.8, 0, 1.24, .1), '#c3cad8', 2); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.add(cone(.13, .42, s * .5, 1.45, 1.9 - i * .5, 5), '#ffffff', 2); b.add(box(.9, .14, 1.0, 0, 1.3, 1.6), '#ff8fa8');
    b.on(1); b.add(loft([{ y: -.35, rx: .85, rz: .5 }, { y: .2, rx: .98, rz: .62 }, { y: 2.4, rx: .95, rz: .6 }, { y: 3.9, rx: .72, rz: .46 }, { y: 4.35, rx: .3, rz: .22 }], 16), STAP[c], 0, M4(0, .35, 0, PI / 2)); b.add(box(.9, .12, 3.6, 0, -.16, 2.1), '#c3cad8', 2); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) b.add(cone(.14, .46, 0, 0, 0, 5), '#ffffff', 2, M4(s * .5, -.38, 3.6 - i * .55, PI)); for (const s of [-1, 1]) { b.add(sph(.46, s * .48, 1.12, 1.2, 1, 1.05, 1, 12, 9), STAP[c]); b.add(sph(.32, s * .5, 1.24, 1.5, 1, 1.15, .6, 10, 7), '#ffffff', 3); b.add(sph(.17, s * .48, 1.22, 1.72, 1, 1.2, .5, 8, 6), INK); b.add(box(.72, .16, .16, 0, 0, 0), INK, 0, M4(s * .5, 1.62, 1.56, 0, 0, s * .42)); b.add(sph(.12, s * .3, .66, 4.02, 1, .8, .8, 6, 5), INK); } b.add(box(.5, .1, 1.1, 0, .98, 3.0), '#ffffff', 0);
    for (const i of [2, 3, 4, 5]) { b.on(i); b.add(limb(.55, .24, .2), '#3a4158'); b.add(sph(.32, 0, -.64, .14, 1, .6, 1.3, 8, 6), STAP[c]); }
  }); },
  start(e, d, a, D) { e.bite = -1; },
  act(e, dt, me, d, a, D) {
    const p = e.pos, c = .66, i = Math.floor(e.t / c), k = e.t - i * c; if (i > 2) { if (e.t > 3 * c + .5) done(e, 2); return; }
    if (e.bite !== i) { e.bite = i; e.a = a; e.did = 0; zone('cone', p.x + Math.sin(a) * 3, p.z + Math.cos(a) * 3, 6.4, .42, D * .62, { owner: e, ang: a, color: STAP[0], boom: q => { const v = at(q.x + Math.sin(q.ang) * 3.4, q.z + Math.cos(q.ang) * 3.4).clone(); v.y += 1.6; snd(e, 'clang', { v: .4, r: 1.5 }); burst(v, 8, { shape: 'streak', colors: ['#ffffff', '#c3cad8'], size: .7, speed: 15, life: .25 }); } }); }
    e.ry = turn(e.ry, e.a, 16, dt); if (k > .3 && k < .44) { e.vel.x = Math.sin(e.a) * 30; e.vel.z = Math.cos(e.a) * 30; }
  },
  pose(e, dt, sp, t) { const N = e.m.N, w = e.st === 'wind', k = w ? e.t % .66 : 0, s = Math.sin(e.ph * 7), open = w && e.t < 1.98 ? (k < .4 ? .95 * eo(k / .3) : .95 * (1 - eo(cl((k - .4) / .06)))) : .12 + .1 * Math.max(0, Math.sin(t * 2.2)); N[1].position.set(0, 1.35, -2.1); N[1].rotation.x = -open; for (const [i, x, z, q] of [[2, .75, 1.3, 1], [3, -.75, 1.3, -1], [4, .75, -1.5, -1], [5, -.75, -1.5, 1]]) { N[i].position.set(x, .78 + Math.max(0, s * q) * .16, z); N[i].rotation.x = s * q * .7; } e.m.rz = s * .05; e.hop = w ? .1 : Math.abs(s) * .12; }
};
// ---- the alarm clock: it rings, and the ringing runs over the ground ----
BRAIN.clock = {
  model: () => model('clock', 6, b => {
    b.add(cyl(1.75, 1.75, 1.1, 0, 0, 0, 26), '#ff6f61', 2, M4(0, 2.6, 0, PI / 2)); b.add(torus(1.72, .2, 0, 2.6, .55, 30), '#ffd23f', 2); b.add(cyl(1.55, 1.55, .12, 0, 0, 0, 26), '#fffaf0', 0, M4(0, 2.6, .56, PI / 2)); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; b.add(box(i % 3 ? .08 : .14, i % 3 ? .2 : .34, .06, 0, 0, 0), INK, 0, M4(Math.sin(a) * 1.28, 2.6 + Math.cos(a) * 1.28, .64, 0, 0, -a)); } eyes(b, .55, 2.95, .66, .27); mouth(b, 0, 2.02, .68, .3);
    for (const s of [-1, 1]) { b.add(sph(.78, 0, 0, 0, 1, .72, 1, 16, 9), '#ffd23f', 2, M4(s * 1.02, 4.45, 0, 0, 0, -s * .5)); b.add(cyl(.1, .1, .5, s * .86, 4.0, 0, 6), '#8790aa', 2); } b.add(torus(.42, .09, 0, 4.95, 0, 14, PI), '#8790aa', 2); feet(b, 1, .8, '#8790aa', '#ff6f61');
    b.on(3); b.add(cyl(.07, .07, .85, 0, .42, 0, 6), '#8790aa', 2); b.add(sph(.26, 0, .95, 0, 1, 1, 1, 9, 7), '#3a4158', 2); b.on(4); b.add(box(.16, .95, .08, 0, .42, 0), INK); b.on(5); b.add(box(.11, 1.3, .08, 0, .58, 0), '#e2543f');
  }),
  start(e) { e.did = 0; snd(e, 'beep', { v: .3, r: 1.2 }); },
  act(e, dt, me, d, a, D) { const p = e.pos; e.ry = turn(e.ry, a, 7, dt); e.tick = (e.tick || 0) - dt; if (e.t > .2 && e.t < 2.05 && e.tick < 0) { e.tick = .11; snd(e, 'ding', { v: .2, r: 1.7 + rnd(.2) }); } if (e.did < 2 && e.t > .9 + e.did * .75) { e.did++; const c = p.clone(); wave(c, 40, '#ffd23f', 1.3, 1); shock(c, D); snd(e, 'chime', { v: .45, r: .8 }); shake(.25); } if (e.t > 2.5) done(e, 2.6); },
  pose(e, dt, sp, t) { const N = e.m.N, w = e.st === 'wind' && e.t < 2.05; step(N, 1, .85, 1.0, e.ph * 6); N[3].position.set(0, 4.0, 0); N[3].rotation.z = w ? Math.sin(e.t * 60) * .62 : Math.sin(t * 2) * .12; N[4].position.set(0, 2.6, .7); N[4].rotation.z = -t * .25; N[5].position.set(0, 2.6, .74); N[5].rotation.z = -t * (w ? 14 : 1.6); e.m.rz = w ? Math.sin(e.t * 55) * .07 : Math.sin(e.ph * 6) * .08; e.hop = w ? Math.abs(Math.sin(e.t * 26)) * .3 : 0; e.m.sq = w ? .05 * Math.sin(e.t * 50) : 0; }
};
// ---- the paint tube: it squeezes itself, and the colours stay on the ground ----
const PAINT = [['#ff4f8a', '#ffb3cf'], ['#2fa8ff', '#b5e2ff'], ['#ffb52e', '#ffe6a8']];
BRAIN.paint = {
  model: () => { const c = Math.floor(rnd(3)), [a] = PAINT[c], m = model('paint' + c, 3, b => {
    b.add(loft([{ y: .55, rx: 1.35, rz: .16 }, { y: 1.0, rx: 1.36, rz: .2 }, { y: 2.0, rx: 1.28, rz: .8 }, { y: 3.3, rx: 1.12, rz: 1.05 }, { y: 3.8, rx: .95, rz: .92 }, { y: 4.1, rx: .5, rz: .5 }], 22), '#f4f6fb', 2); b.add(box(2.8, .5, .36, 0, .78, 0), '#aeb6cc', 2); for (let i = 0; i < 6; i++) b.add(box(.08, .42, .4, -1.1 + i * .44, .78, 0), '#8790aa'); b.add(loft([{ y: 1.55, rx: 1.35, rz: .56 }, { y: 2.0, rx: 1.31, rz: .83 }, { y: 2.7, rx: 1.24, rz: 1.0 }], 22), a); b.add(cyl(.42, .5, .62, 0, 4.35, 0, 12), '#aeb6cc', 2); b.add(blob(.44, 3 + c, .14, 1), a, 2, M4(0, 4.85, 0)); b.add(sph(.2, .42, 4.55, .16, 1, 1.6, 1, 8, 6), a, 2); b.add(sph(.15, -.36, 4.42, .3, 1, 1.5, 1, 7, 5), a, 2); eyes(b, .46, 3.2, 1.0, .27); mouth(b, 0, 2.62, 1.02, .22);
    for (const i of [1, 2]) { b.on(i); b.add(limb(.8, .16, .14), '#aeb6cc'); b.add(sph(.28, 0, -.95, 0, 1, 1, 1, 9, 7), a); }
  }); m.hue = PAINT[c]; return m; },
  start(e) { snd(e, 'squirt', { v: .3, r: .7 }); },
  act(e, dt, me, d, a, D) {
    const p = e.pos, c = e.m.hue; e.ry = turn(e.ry, a, 8, dt); if (e.did < 4 && e.t > .6 + e.did * .24) { const n = e.did++, T = .95, g = 36, b = e.seed + n * 2.2, r = n ? 5.5 : 0, x = me.pos.x + me.vel.x * .4 + Math.sin(b) * r, z = me.pos.z + me.vel.z * .4 + Math.cos(b) * r, f = V(p.x, p.y + 5, p.z), to = V(x, h(x, z), z); shoot('blob', f, lob(f, to, T, g), { g, geo: shot('blob' + c[0], q => { q.add(blob(.62, 2, .18, 1), c[0], 2); q.add(sph(.2, -.2, .32, .4, 1, 1, .5, 7, 5), '#ffffff', 3); }), dmg: D * .7, s: 1.2, dust: c[0], land: q => { zone('zone', q.x, q.z, 3.7, .04, D * .7, { color: c[0], stay: 2.6 }); burst(q, 9, { shape: 'dot', colors: c, size: .9, speed: 11, grav: 24, up: true, life: .5 }); snd(e, 'splat', { v: .35, r: 1.2 }); } }); zone('zone', x, z, 3.7, T, 0, { owner: e, color: c[0] }); snd(e, 'squirt', { v: .4, r: 1 + n * .1 }); }
    if (e.t > 2) done(e, 2.8);
  },
  pose(e, dt, sp, t) { const N = e.m.N, w = e.st === 'wind' && e.t < 1.7, s = Math.sin(e.ph * 6), k = w ? Math.max(0, Math.sin((e.t - .45) / .24 * PI)) : 0; e.m.sq = w ? .14 * k : .03 * Math.sin(t * 3); e.hop = Math.abs(s) * .4; e.m.rz = s * .16; for (const [i, q] of [[1, -1], [2, 1]]) { N[i].position.set(q * 1.22, 2.95, .1); N[i].rotation.set(w ? -.5 : s * q * .5, 0, q * (w ? .7 + k * .6 : .6)); } e.m.rx = w ? .22 : 0; }
};
// ---- the magnet: it wants everything, you too ----
BRAIN.magnet = {
  model: () => model('magnet', 3, b => {
    const arc = (r0, r1, a0, a1, n = 18) => { const P = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; P.push([Math.cos(a) * r1, Math.sin(a) * r1]); } for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; P.push([Math.cos(a) * r0, Math.sin(a) * r0]); } return P; };
    b.add(extr(arc(.85, 2.0, PI, TAU), 1.1, .08), '#e2373f', 2, M4(0, 2.5, 0)); for (const s of [-1, 1]) { b.add(box(1.24, 1.0, 1.24, s * 1.42, 2.95, 0), '#e2373f', 2); b.add(box(1.28, .85, 1.28, s * 1.42, 3.85, 0), '#eef2fa', 2); b.add(box(.9, .16, .06, s * 1.42, 3.88, .68), INK); if (s > 0) b.add(box(.16, .56, .06, s * 1.42, 3.88, .68), INK); }
    b.add(sph(.98, 0, 2.62, 0, 1, 1, .8, 18, 13), '#2b2f4a'); eyes(b, .38, 2.86, .72, .27); mouth(b, 0, 2.28, .74, .24); for (const i of [1, 2]) { b.on(i); b.add(extr([[-.12, .8], [.42, .8], [.12, .16], [.5, .16], [-.28, -.9], [0, -.1], [-.42, -.1]], .16), '#5fd3ff', 3); }
  }),
  start(e, d, a, D) { snd(e, 'powerup', { v: .3, r: 1.4 }); const p = e.pos; zone('zone', p.x, p.z, 7.6, 1.55, D * 1.1, { owner: e, color: '#5fd3ff', tick: (dt, q) => { const me = S.me, x = q.x - me.pos.x, z = q.z - me.pos.z, l = Math.hypot(x, z); if (l < 27 && l > 1.5 && !me.inv && !me.dead) { const k = 7.5 * dt * 6; me.push.x += x / l * k; me.push.z += z / l * k; } if (Math.random() < .8) { const b = rnd(TAU), r = rnd(8, 20); spark(q.x + Math.cos(b) * r, h(q.x, q.z) + rnd(.5, 3), q.z + Math.sin(b) * r, { shape: 'streak', color: '#9fe6ff', size: .9, vx: -Math.cos(b) * 32, vz: -Math.sin(b) * 32, life: .4 }); } }, boom: q => { const v = at(q.x, q.z).clone(); wave(v, 10, '#5fd3ff', .4); burst(v.setY(v.y + 1), 14, { shape: 'streak', colors: ['#5fd3ff', '#ffffff'], size: 1, speed: 20, up: true, life: .3 }); snd(e, 'clang', { v: .55, r: .7 }); shake(.3); } }); },
  act(e, dt, me, d, a, D) { e.ry = turn(e.ry, a, 6, dt); if (e.t > 2.2) done(e, 2.8); },
  pose(e, dt, sp, t) { const N = e.m.N, w = e.st === 'wind' && e.t < 1.55; for (const i of [1, 2]) { const q = i > 1 ? 1 : -1; N[i].position.set(q * 1.42, 5.1 + .15 * Math.sin(t * 5 + i), 0); N[i].rotation.y = t * 3; N[i].scale.setScalar(w ? 1 + .3 * Math.sin(e.t * 40) : .001); } e.m.rz = w ? Math.sin(e.t * 45) * .05 : Math.sin(t * 2) * .1; e.m.rx = w ? .3 : .06; e.hop = .7 + .3 * Math.sin(t * 2.4); e.m.u.glowC.value.setRGB(.05, .2, .3).multiplyScalar(w ? 1 : 0); }
};
// ---- overdue homework: a paper ghost. It lies down flat, slides behind you and stands up again ----
BRAIN.ghost = {
  model: () => model('ghost', 4, b => {
    const P = [[-1.5, 4.9], [1.05, 4.9], [1.5, 4.45], [1.5, .5]]; for (let i = 0; i <= 12; i++) { const x = 1.5 - i * .25; P.push([x, .5 + (i % 4 === 2 ? -.5 : i % 2 ? -.28 : 0)]); } b.add(extr(P, .26, .03), '#f6f1ff'); b.add(extr([[1.05, 4.9], [1.5, 4.45], [1.05, 4.45]], .34), '#cdbff0'); for (let i = 0; i < 5; i++) b.add(box(2.4, .07, .05, 0, 1.0 + i * .42, .17), '#a9bdf0'); b.add(box(.07, 3.6, .05, -1.12, 2.8, .17), '#ff9aa8');
    for (const s of [-1, 1]) { b.add(sph(.36, s * .5 + .08, 3.62, .16, 1, 1.45, .35, 12, 9), INK); b.add(sph(.13, s * .5 + .12, 3.72, .28, 1, 1, .5, 8, 6), '#b98cff', 3); } b.add(sph(.34, .08, 2.72, .16, 1, 1.35, .35, 12, 8), INK); b.add(torus(.56, .09, 0, 0, 0, 20), '#ff3b4a', 0, M4(.78, 1.28, .2, 0, 0, .3)); b.add(box(.66, .13, .06, 0, 0, 0), '#ff3b4a', 0, M4(.78, 1.28, .22, 0, 0, .75)); b.add(box(.13, .3, .06, 0, 0, 0), '#ff3b4a', 0, M4(.7, 1.42, .22, 0, 0, .2));
    for (const i of [1, 2]) { const s = i > 1 ? 1 : -1; b.on(i); b.add(extr([[0, .3], [s * 1.0, .55], [s * 1.5, .1], [s * 1.2, -.3], [s * .9, -.1], [0, -.35]], .2, .02), '#f6f1ff'); } b.on(3); for (let i = 0; i < 3; i++) b.add(torus(.26, .06, 0, 0, 0, 12), '#8790aa', 2, M4(0, -i * .42, 0, 0, i % 2 ? PI / 2 : 0, 0, .8, 1.2, 1));
  }),
  start(e) { e.did = 0; snd(e, 'papers', { v: .4, r: .7 }); },
  act(e, dt, me, d, a, D) {
    const p = e.pos; if (e.t < .45) { e.ry = turn(e.ry, a, 9, dt); return; } if (e.t < 1.15) { if (!e.did) { e.did = 1; const b = me.ry + PI, L = 5.4, x = me.pos.x + Math.sin(b) * L, z = me.pos.z + Math.cos(b) * L; e.goal = dry(x, z) ? V(x, 0, z) : V(p.x, 0, p.z); } const k = 1.15 - e.t + .05; e.vel.x = cl((e.goal.x - p.x) / k, -70, 70); e.vel.z = cl((e.goal.z - p.z) / k, -70, 70); if (Math.random() < .5) spark(p.x, p.y + .3, p.z, { shape: 'dot', color: '#b98cff', size: .9, life: .5, vy: 2 }); return; }
    e.vel.x *= 1 - 10 * dt; e.vel.z *= 1 - 10 * dt; if (e.did < 2) { e.did = 2; e.a = a; e.ry = a; zone('cone', p.x, p.z, 8, .6, D, { owner: e, ang: a, color: '#b98cff', boom: () => { slash(tmp.set(p.x, p.y + 2.8, p.z), a, -.2, 7.5, '#d9c4ff', .28); snd(e, 'whoosh', { v: .5, r: .7 }); } }); snd(e, 'rip', { v: .3, r: .8 }); } if (e.t > 2.3) done(e, 2.4);
  },
  pose(e, dt, sp, t) { const N = e.m.N, w = e.st === 'wind', flat = w ? k01(e.t, .15, .42) * (1 - k01(e.t, 1.12, 1.32)) : 0, hit = w && e.t > 1.7 ? 1 - k01(e.t, 1.75, 2.1) : 0, up = w && e.t > 1.2 && e.t < 1.75 ? 1 : 0; e.m.rx = -1.45 * flat + .3 * hit + .08 * Math.sin(t * 1.7); e.hop = mix(.9 + .35 * Math.sin(t * 2.2), .15, flat); e.m.rz = Math.sin(t * 1.4) * .08 * (1 - flat); for (const [i, s] of [[1, -1], [2, 1]]) { N[i].position.set(s * 1.45, 3.1, 0); N[i].rotation.set(0, s * (hit * 1.3 - .3), s * (.25 * Math.sin(t * 3 + i) + up * 1.1)); } N[3].position.set(-1.1, .5, .1); N[3].rotation.z = .3 * Math.sin(t * 2.6); e.m.u.glowC.value.setRGB(.16, .08, .3).multiplyScalar(.45 + .25 * Math.sin(t * 3)); }
};
// ---- the doughnut: it rolls through you, turns round and does it again ----
const ICING = [['#ff7fb8', '#fff0f7'], ['#7a4a2c', '#ffd98a'], ['#8fd8ff', '#ffffff']];
BRAIN.donut = {
  model: () => { const c = Math.floor(rnd(3)), [a, l] = ICING[c]; return model('donut' + c, 2, b => {
    b.add(sph(1.0, 0, 0, 0, 1, 1, .8, 18, 13), '#fff3d8', 2); eyes(b, .4, .22, .76, .27); mouth(b, 0, -.34, .8, .24); for (const s of [-1, 1]) b.add(sph(.15, s * .66, -.22, .68, 1.2, .7, .4, 7, 5), '#ff9aa8');
    b.on(1); b.add(torus(1.62, .72, 0, 0, 0, 30), '#e0a35c'); b.add(torus(1.62, .66, 0, 0, .16, 30), a, 2); b.add(torus(1.62, .66, 0, 0, -.16, 30), a, 2); const S_ = ['#ffd23f', '#5fd3ff', '#7dff9a', '#ff5f6d', l]; for (let i = 0; i < 26; i++) { const q = i * 2.399, r = 1.62 + .42 * Math.sin(i * 1.7), z = (i % 2 ? 1 : -1) * (.16 + Math.sqrt(Math.max(0, .66 * .66 - (r - 1.62) ** 2))); b.add(box(.1, .34, .1), S_[i % 5], 2, M4(Math.cos(q) * r, Math.sin(q) * r, z, 0, 0, i * 1.3)); }
  }); },
  start(e, d, a, D) { e.roll = -1; e.dir = 0; },
  act(e, dt, me, d, a, D) {
    const p = e.pos, c = 1.12, i = Math.floor(e.t / c), k = e.t - i * c; if (i > 1) { done(e, 2.2); return; } if (e.roll !== i) { e.roll = i; e.hitd = 0; e.a = a; e.len = Math.min(24, d + 9); zone('line', p.x, p.z, 1.8, .55, 0, { owner: e, ang: a, len: e.len, color: '#ff7fb8' }); }
    e.ry = turn(e.ry, e.a, 18, dt); if (k > .55 && k < .55 + e.len / 50) { e.vel.x = Math.sin(e.a) * 50; e.vel.z = Math.cos(e.a) * 50; if (k - dt <= .55) snd(e, 'spin', { v: .35, r: 1.3 }); if (Math.random() < .6) spark(p.x, p.y + .4, p.z, { shape: 'dot', color: ['#ff7fb8', '#ffd23f', '#5fd3ff'][Math.floor(rnd(3))], size: .7, vy: 6, grav: 18, life: .5 }); if (!e.hitd && d < 3.4 && Math.abs(me.pos.y - p.y) < 4) { e.hitd = 1; emit('hurtme', D * .75, p, { kb: 22 }); } }
  },
  pose(e, dt, sp, t) { const N = e.m.N, w = e.st === 'wind', k = w ? e.t % 1.12 : 0; e.rl = (e.rl || 0) + dt * (w && k < .55 ? 22 : sp * .42); N[0].position.set(0, 2.35, 0); N[0].rotation.z = Math.sin(t * 2) * .1; N[0].scale.setScalar(.95); N[1].position.set(0, 2.35, 0); N[1].rotation.set(0, PI / 2 * .82, 0); N[1].rotation.order = 'YXZ'; N[1].rotation.z = e.rl; e.hop = w && k < .55 ? .2 * Math.abs(Math.sin(e.t * 30)) : Math.abs(Math.sin(e.ph * 3)) * .5; e.m.sq = e.hop < .06 && sp > 2 ? .1 : 0; }
};
// ---- the pancake crab: walks sideways, throws hot pancakes, pinches ----
BRAIN.crab = {
  model: () => model('crab', 9, b => {
    b.add(loft([{ y: .9, rx: 1.0 }, { y: 1.05, rx: 1.6, rz: 1.35 }, { y: 1.7, rx: 2.15, rz: 1.75 }, { y: 2.15, rx: 2.2, rz: 1.8 }, { y: 2.2, rx: .3 }], 24), '#c98a46'); b.add(loft([{ y: 2.0, rx: 2.08, rz: 1.68 }, { y: 2.6, rx: 1.75, rz: 1.4 }, { y: 2.95, rx: 1.0, rz: .8 }, { y: 3.02, rx: .1 }], 22), '#fffdf2', 2); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; b.add(sph(.2, Math.sin(a) * 2.12, 2.14, Math.cos(a) * 1.72, 1.2, .7, 1, 7, 5), '#8f5a28'); } for (let i = 0; i < 7; i++) { const a = i * 2.4, r = .3 + (i % 3) * .42; b.add(box(.2, .09, .09), i % 2 ? '#5fbf52' : '#ffd76a', 0, M4(Math.sin(a) * r, 2.98 - r * .12, Math.cos(a) * r, 0, a)); }
    for (const s of [-1, 1]) { b.add(cyl(.09, .09, .8, s * .5, 3.1, .95, 6), '#c98a46'); b.add(sph(.34, s * .5, 3.62, 1.0, 1, 1.15, .8, 11, 8), '#ffffff', 3); b.add(sph(.18, s * .48, 3.6, 1.26, 1, 1.2, .5, 8, 6), INK); b.add(box(.72, .16, .16, 0, 0, 0), INK, 0, M4(s * .5, 4.02, 1.1, 0, 0, s * .4)); b.add(sph(.2, s * 1.05, 1.62, 1.42, 1.2, .7, .4, 8, 5), '#ff9aa8'); } mouth(b, 0, 1.6, 1.62, .3);
    for (const i of [1, 2]) { const s = i > 1 ? 1 : -1; b.on(i); b.add(limb(.9, .24, .2), '#e07a4a', 0, M4(0, 0, 0, -PI / 2)); b.add(sph(.72, 0, .05, 1.35, .7, .95, 1, 13, 10), '#ff8a5a', 2); b.add(cone(.36, 1.2, 0, 0, 0, 7), '#ff8a5a', 2, M4(0, .52, 2.1, PI / 2 - .35)); b.add(cone(.28, 1.0, 0, 0, 0, 7), '#ff8a5a', 2, M4(0, -.42, 2.0, PI / 2 + .35)); void s; } for (let i = 3; i < 9; i++) { b.on(i); b.add(limb(1.15, .15, .1), '#e07a4a'); }
  }),
  start(e, d, a, D) { e.near = d < 8.5; const p = e.pos; if (e.near) zone('cone', p.x, p.z, 9, .7, D, { owner: e, ang: a, color: '#ff8a5a', boom: () => { slash(tmp.set(p.x, p.y + 1.8, p.z), a, 0, 8, '#ffd0b0', .22); snd(e, 'clang', { v: .4, r: 1.2 }); } }); else snd(e, 'sizzle', { v: .5 }); },
  act(e, dt, me, d, a, D) {
    const p = e.pos; if (e.near) { e.ry = e.a; if (e.t > 1.35) done(e, 1.8); return; } e.ry = turn(e.ry, a, 9, dt); const s = e.seed > 5 ? 1 : -1; e.vel.x = Math.sin(a + PI / 2 * s) * 9; e.vel.z = Math.cos(a + PI / 2 * s) * 9; if (e.did < 3 && e.t > .5 + e.did * .32) { const n = e.did++, T = .8, g = 34, x = me.pos.x + me.vel.x * .5 + (n - 1) * 1.5, z = me.pos.z + me.vel.z * .5 + (n - 1) * -1.5, f = V(p.x, p.y + 3.6, p.z), to = V(x, h(x, z), z); shoot('cake', f, lob(f, to, T, g), { g, geo: shot('cake', b => { b.add(loft([{ y: -.3, rx: .5 }, { y: .1, rx: .85 }, { y: .14, rx: .8 }], 14), '#c98a46'); b.add(sph(.76, 0, .1, 0, 1, .4, 1, 13, 7), '#fffdf2', 2); }), dmg: D * .75, s: 1.1, dust: '#ffb35a', land: q => { zone('zone', q.x, q.z, 3.2, .04, D * .75, { color: '#ff9a4a', stay: 1.2 }); burst(q, 7, { shape: 'puff', colors: ['#ffffff', '#ffd9a8'], size: 1.3, speed: 7, up: true, life: .5 }); snd(e, 'sizzle', { v: .3, r: 1.3 }); } }); zone('zone', x, z, 3.2, T, 0, { owner: e, color: '#ff9a4a' }); snd(e, 'whoosh', { v: .35, r: 1.3 }); }
    if (e.t > 1.9) done(e, 2.4);
  },
  pose(e, dt, sp, t) { const N = e.m.N, w = e.st === 'wind', s = e.ph * 7, pinch = w && e.near ? (e.t < .7 ? eo(k01(e.t, 0, .5)) : 1 - eo(k01(e.t, .7, .85))) : 0, th = w && !e.near ? Math.max(0, Math.sin((e.t - .34) / .32 * PI)) : 0; for (const [i, q] of [[1, -1], [2, 1]]) { N[i].position.set(q * 1.75, 1.95, 1.1); N[i].rotation.set(-.5 - pinch * .6 - th * 1.1 + .1 * Math.sin(t * 3 + i), q * (.35 + pinch * .9), 0); } for (let i = 0; i < 6; i++) { const q = i < 3 ? 1 : -1, j = i % 3, k = Math.sin(s + j * 2 + (q > 0 ? 0 : 1)); N[i + 3].position.set(q * 1.5, 1.35, .7 - j * .75); N[i + 3].rotation.set((j - 1) * .3, 0, q * (.85 + .28 * k)); } e.hop = .12 * Math.abs(Math.sin(s)); e.m.rz = .05 * Math.sin(s); }
};
void tube; void mark; void dust; void floor; void go;
