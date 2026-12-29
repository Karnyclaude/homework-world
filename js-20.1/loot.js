// What a beaten monster leaves behind: it pops out, lies there turning, and comes to you when you walk up to it
import { G, Q } from './gfx.js';
import { V } from './shape.js';
import { S } from './state.js';
import { W, floor, hAt } from './world.js';
import { model } from './goods3d.js';
import { ITEMS, lootOf, put, has, label, MAXN, good, roll as pickOne } from './goods.js';
import { burst, spark, wave } from './fx.js';
import { sfx } from './audio.js';
import { on, emit, rnd, cl, back, store, tt, PI, TAU } from './util.js';
const L = [], MAX = 34, LIFE = 150, tmp = V(); let told = -99; export const lying = L;
const off = o => { G.scene.remove(o.g); };
const ground = (x, z, y) => W.mode === 'world' ? Math.max(floor(x, z, y + 1), hAt(x, z) < 0 ? .1 : -99) : 0;
export function drop(p, ids, room = W.mode === 'room') {
  ids.forEach((id, i) => { if (L.length >= MAX) take(L[0]); const g = model(id), a = i / ids.length * TAU + rnd(1), v = ids.length > 1 ? rnd(4, 8) : rnd(1, 4); g.position.copy(p); g.u.ow.value = .04; if (ITEMS[id]?.gem) { g.u.glowC.value.set(ITEMS[id].c).multiplyScalar(.3); } G.scene.add(g); L.push({ id, g, x: p.x, y: p.y, z: p.z, vx: Math.sin(a) * v, vy: rnd(11, 16), vz: Math.cos(a) * v, t: -i * .05, ry: rnd(TAU), room, ph: rnd(TAU), down: 0, fly: 0, gem: ITEMS[id]?.gem }); });
}
function take(o) { const i = L.indexOf(o); if (i >= 0) L.splice(i, 1); off(o); const n = put(o.id, 1); if (n) emit('gain', o.id, n); return n; }
export const clearLoot = keep => { if (keep) { let n = 0; for (const o of [...L]) n += put(o.id, 1); if (n) store(); } for (const o of L) off(o); L.length = 0; };
export function updateLoot(dt) {
  bites(dt); if (!L.length) return; const me = S.me, p = me.pos, inRoom = W.mode === 'room', alive = !me.dead && S.screen === 'play'; for (let i = L.length - 1; i >= 0; i--) {
    const o = L[i], g = o.g; o.t += dt; if (o.room !== inRoom) { if (o.room) { take(o); continue; } g.visible = false; continue; } const dx = p.x - o.x, dy = p.y + 2.4 - o.y, dz = p.z - o.z, d = Math.hypot(dx, dz), full = has(o.id) >= MAXN; g.scale.setScalar(.72 * back(cl(o.t * 4 + .3)) * (o.fly ? cl(1.15 - o.fly * .7, .35) : 1));
    if (!o.fly) {
      if (!o.down) { o.vy -= 40 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; const f = ground(o.x, o.z, o.y) + .35; if (o.y < f && o.vy < 0) { o.y = f; if (o.vy < -7) { o.vy *= -.36; o.vx *= .5; o.vz *= .5; } else { o.down = 1; o.f = f; if (o.gem) { wave(tmp.set(o.x, f, o.z), 3, ITEMS[o.id].c, .5); } } } }
      else { o.y = o.f + .28 + Math.sin(S.t * 2.6 + o.ph) * .2; if (o.gem && Math.random() < dt * 5) spark(o.x + rnd(-.9, .9), o.y + rnd(0, 1.8), o.z + rnd(-.9, .9), { shape: 'star', color: ITEMS[o.id].c, size: .7, end: .1, vy: 2.5, life: .7 }); }
      o.ry += dt * 1.6; if (o.t > LIFE) { L.splice(i, 1); off(o); continue; } g.visible = o.t < LIFE - 6 || Math.sin(o.t * 14) > -.3;
      if (alive && o.t > .75 && (d < 6.5 && Math.abs(dy) < 9 || o.room)) { if (full) { if (d < 4 && S.t - told > 9) { told = S.t; emit('toast', tt(`${label(o.id)}เต็มกระเป๋าแล้ว`, `Your bag cannot hold more ${label(o.id).toLowerCase()}`)); } } else o.fly = .001; }
    } else { o.fly += dt; const D = Math.hypot(dx, dy, dz) || 1, v = 16 + o.fly * 75, k = Math.min(1, v * dt / D); o.x += dx * k; o.y += dy * k + (o.fly < .16 ? 9 * dt : 0); o.z += dz * k; o.ry += dt * 12; if (D < 1.6 || k >= 1) { const id = o.id; if (take(o)) { burst(tmp.set(o.x, o.y, o.z), 7, { shape: 'star', colors: ['#ffffff', good(id).c], size: .8, speed: 7, life: .35 }); sfx('pop', { v: .32, r: 1.35 + rnd(.3) }); } continue; } }
    g.position.set(o.x, o.y, o.z); g.rotation.set(0, o.ry, 0); const far = G.cam.position.distanceTo(g.position); g.line.visible = far < Q.line * .6; g.cast.visible = Q.sm > 0 && far < 40;
  }
}
on('kill', e => { if (W.practice || S.arena) return; const I = lootOf(e); if (I.length) drop(tmp.set(e.pos.x, e.pos.y + e.hgt * .5, e.pos.z).clone(), I); });
on('account', () => clearLoot());
// a chest also holds something to cook with
on('chestloot', v => { const T = W.isle === 'sweet' ? { sugar: 4, coco: 4, flour: 4, jelly: 3, mango: 3, star: 1 } : { rice: 3, egg: 3, noodle: 3, meat: 3, shrimp: 3, lime: 2, chili: 2, herb: 2, star: 1.5 }; drop(v, [pickOne(T), pickOne(T), pickOne(T)]); });
// ---- eating: the food appears in front of you and is gone in three bites ----
const M = []; on('ate', id => { const g = model(id, { cast: 0 }); G.scene.add(g); M.push({ g, t: 0, n: 0, c: good(id).c }); sfx('munch', { v: .75 }); });
function bites(dt) { const me = S.me; for (let i = M.length - 1; i >= 0; i--) { const o = M[i]; o.t += dt; const k = o.t / .62, n = Math.floor(k * 3), a = me.ry; o.g.position.set(me.pos.x + Math.sin(a) * 1.5, me.pos.y + 3.5 + Math.sin(cl(o.t * 6) * PI / 2) * .5, me.pos.z + Math.cos(a) * 1.5); o.g.scale.setScalar(.8 * back(cl(o.t * 7 + .2)) * (1 - .27 * n)); o.g.rotation.y += dt * 5; if (n > o.n) { o.n = n; burst(o.g.position, 7, { shape: 'pixel', colors: [o.c, '#ffffff'], size: .4, speed: 6, up: true, grav: 22, life: .5 }); } if (k >= 1) { G.scene.remove(o.g); M.splice(i, 1); burst(tmp.copy(me.pos).setY(me.pos.y + 3), 18, { shape: 'star', colors: ['#7ee08a', '#ffffff', o.c], size: 1, speed: 8, life: .7 }); wave(me.pos, 6, '#7ee08a', .5); sfx('heal', { v: .4 }); } } }
