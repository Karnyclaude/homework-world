// Makes the jobs in js/jobs.js work: what lies around for them, races, wave fights, hide and seek, and the daily homework
import { G, thing, prop, loadModel, MODELS } from './gfx.js';
import { V, Bag, sph, cyl, cone, torus, tube, box, M4 } from './shape.js';
import { S } from './state.js';
import { W, floor, h, clearSpot } from './world.js';
import { clock } from './release.js';
import { save, store, tt, emit, on, cl, mix, rnd, turn, rng, PI, TAU } from './util.js';
import { burst, wave, spark, dust, num } from './fx.js';
import { CAMPS, spawn, remove, lvFor } from './enemies.js';
import { need } from './player.js';
import { addCoins } from './skins.js';
import { sfx, say } from './audio.js';
import { has, put as store_ } from './goods.js';
import { SIDE, DAILY, DAYPAY } from './jobs.js';
const tmp = V(), INK = '#231a2c', dist = (a, b, x, z) => Math.hypot(a - x, b - z);

// ---- how far along a job is. save.side: 0 not taken, 1 + how many are done, 15 finished ----
export const job = id => SIDE.find(q => q.id === id);
const rec = id => save.side?.[id] || 0;
export const state = q => { const r = rec(q.id); return !r ? 'new' : r === 15 ? 'done' : r > q.n || q.k === 'bring' && has(q.item) >= q.n ? 'ready' : 'on'; };
export const count = q => q.main ? Math.min(save.qn, q.n) : q.k === 'bring' ? Math.min(has(q.item), q.n) : cl(rec(q.id) - 1, 0, q.n);
export const active = () => SIDE.filter(q => { const s = state(q); return s === 'on' || s === 'ready'; });
export const openJobs = q => save.quest > (q?.from || 0); // first of all, talk to Karn; some jobs come later in the story
const put = (id, v) => { save.side = { ...save.side, [id]: v }; };
const mask = q => { const m = save.bits?.[q.id] || 0; let n = 0; for (let i = 0; i < 16; i++) n += m >> i & 1; return n === count(q) ? m : (1 << count(q)) - 1; }; // which ones are already collected
const mark = (q, i) => { save.bits = { ...save.bits, [q.id]: mask(q) | 1 << i }; };
export function accept(q) { put(q.id, 1); save.track = q.id; if (save.bits) delete save.bits[q.id]; sfx('open', { v: .5 }); sfx('penclick', { v: .5 }); emit('banner', tt(...q.name), tt('รับงานแล้ว', 'Job accepted')); emit('quest'); store(); }
function add(q, k = 1) { // one more is done
  if (q.main) { emit('advance', q.k); return; } if (state(q) !== 'on') return; const c = Math.min(q.n, count(q) + k); put(q.id, 1 + c);
  if (c < q.n) { emit('toast', `${tt(...q.name)} ${c}/${q.n}`); sfx('ding', { v: .5, r: 1 + c * .05 }); } else if (q.auto) { finish(q); return; } else { const n = S.npcs.find(n => n.id === q.id); emit('banner', tt('ครบแล้ว!', 'All done!'), tt('กลับไปหา ', 'Go back to ') + tt(n.name.th, n.name.en)); sfx('chime', { v: .6 }); } emit('quest'); store();
}
export function finish(q) {
  if (q.k === 'bring') store_(q.item, -q.n); // they get what you cooked
  put(q.id, 15); if (save.bits) delete save.bits[q.id]; if (save.track === q.id) save.track = ''; const me = S.me, x = Math.round(need(me.lv) * .9 + 30); pay(q.coins); me.xp(x); me.heal(1e9); burst(tmp.copy(me.pos).setY(me.pos.y + 4), 26, { shape: 'star', colors: ['#ffd23f', '#ffffff', '#5fd3ff', '#ff9cc2'], size: 1.1, speed: 14, up: true, grav: 12, life: 1.1 }); emit('banner', tt('งานเสร็จ!', 'Job done!'), `+${q.coins} ${tt('เหรียญ', 'coins')} · +${x} XP`); sfx('fanfare', { v: .55 }); say('win'); emit('quest'); store();
}
const pay = n => { addCoins(n); const p = S.me.pos; emit('coins', V(p.x, p.y + 4, p.z), n); num(tmp.copy(p).setY(p.y + 6), `+${n}`, 'coin'); };
export const give = (q, id) => { mark(q, q.to.indexOf(id)); add(q); };
export const wants = id => active().find(q => q.k === 'give' && state(q) === 'on' && q.to.includes(id) && !(mask(q) >> q.to.indexOf(id) & 1)); // is somebody waiting for a delivery?
export const answered = q => add(q);

// ---- things in the world ----
const GEO = {}; const LOOK = {
  ball: b => { b.add(sph(1, 0, 0, 0, 1, 1, 1, 18, 13), '#ff8a3c'); for (const [x, y] of [[0, 0], [PI / 2, 0], [0, PI / 2]]) b.add(torus(1.0, .05, 0, 0, 0, 26), INK, 0, M4(0, 0, 0, x, y)); },
  banana: b => { for (const s of [-1, 0, 1]) { b.add(tube([[s * .5, .9, -.3], [s * .62, .3, .25], [s * .66, -.4, .3], [s * .6, -1.0, -.1]], .3, 14, 8), '#ffd84a', 2); b.add(sph(.2, s * .6, -1.1, -.18), '#7a5326'); } b.add(cyl(.32, .42, .4, 0, 1.0, -.4, 8), '#9a6b2c'); },
  coconut: b => { b.add(sph(.95, 0, 0, 0, 1, 1.08, 1, 14, 10), '#7a4e2c'); for (const [x, y] of [[-.26, .3], [.26, .3], [0, -.1]]) b.add(sph(.15, x, y, .9, 1, 1, .4, 8, 6), '#3a2416'); for (let i = 0; i < 5; i++) b.add(cone(.16, .5, 0, 0, 0, 5), '#a97a4a', 0, M4(Math.sin(i * 1.26) * .2, 1.12, Math.cos(i * 1.26) * .2, Math.cos(i) * .4, 0, Math.sin(i) * .4)); },
  cherry: b => { b.add(sph(1, 0, 0, 0, 1, .95, 1, 18, 12), '#e02845', 2); b.add(sph(.26, -.38, .4, .72, 1.2, .8, .5, 8, 6), '#ffffff', 3); b.add(tube([[0, .8, 0], [.2, 1.6, .1], [.8, 2.2, .1]], .09, 10, 6), '#6b8f3a'); b.add(sph(.5, .5, 1.9, .1, 1.2, .16, .6, 9, 6), '#58c24e', 2); },
  ring: b => { b.add(torus(1, .07, 0, 0, 0, 44), '#ffffff', 3); for (let i = 0; i < 12; i++) b.add(sph(.115, Math.cos(i / 12 * TAU), Math.sin(i / 12 * TAU), 0, 1, 1, 1, 7, 5), '#ffffff', 3); }
};
const make = k => { if (!GEO[k]) { const b = new Bag(); LOOK[k](b); GEO[k] = b.geo(); } const g = thing(GEO[k], { own: 1 }); W.group.add(g); return g; }, off = g => W.group.remove(g);
const glad = (v, c = ['#ffd23f', '#ffffff']) => { burst(v, 18, { shape: 'star', colors: c, size: 1, speed: 12, up: true, grav: 9, life: .8 }); };
const places = q => q.spots || (q.spots = q.at.map(([x, z, top]) => { if (top) return [x, z, floor(x, z, 400)]; const w = h(x, z) < .5, p = w ? { x, z } : clearSpot(x, z); return [p.x, p.z, w ? .5 : floor(p.x, p.z, h(p.x, p.z) + 1)]; }));
const near = L => { const p = S.me.pos; let b = null, D = 1e9; for (const o of L) { const d = dist(o[0], o[1], p.x, p.z); if (d < D) { D = d; b = o; } } return b; };
const KIND = {
  pick(q) { // things to collect
    const L = places(q), m = mask(q), O = L.map((p, i) => m >> i & 1 ? null : { p, i, g: make(q.look), up: h(p[0], p[1]) < .5 ? .2 : 2.2 }); for (const o of O) if (o) o.g.position.set(o.p[0], o.p[2] + o.up, o.p[1]);
    return { spot: () => near(O.filter(Boolean).map(o => o.p)), end() { for (const o of O) if (o) off(o.g); }, step(dt, me) { const p = me.pos; for (const o of O) { if (!o) continue; const g = o.g; g.position.y = o.p[2] + o.up + Math.sin(S.t * 2.2 + o.i) * .28; g.rotation.y += dt * 1.7; if (Math.random() < dt * 1.6 && dist(o.p[0], o.p[1], p.x, p.z) < 90) spark(o.p[0] + rnd(-1.4, 1.4), g.position.y + rnd(-1, 1.4), o.p[1] + rnd(-1.4, 1.4), { shape: 'star', color: '#fff3b0', size: .8, end: .1, vy: 3, life: .6 }); if (dist(o.p[0], o.p[1], p.x, p.z) < 3.6 && Math.abs(g.position.y - p.y - 2.2) < 5.4) { off(g); glad(g.position); sfx('ding', { v: .6 }); O[o.i] = null; if (!q.main) mark(q, o.i); else save.bits = { ...save.bits, [q.id]: mask(q) | 1 << o.i }; add(q); } } } };
  },
  catch(q) { // rabbits: they run when you come near, but not for long
    const L = places(q), m = mask(q), O = []; let gone = false; const start = () => { if (gone) return; L.forEach((p, i) => { if (m >> i & 1) return; const g = prop('bunny'); g.scale.multiplyScalar(1.05); g.u.tint.value.set(['#ffffff', '#ffe1ea', '#f1e2cf', '#e4ddff', '#fff3cf'][i % 5]); W.group.add(g); O.push({ i, g, x: p[0], z: p[1], hx: p[0], hz: p[1], ry: rnd(TAU), ph: rnd(1), st: 1, run: 0, y: p[2], T: 0 }); }); }; if (MODELS.bunny) start(); else loadModel('bunny').then(start, () => { });
    return { spot: () => O.length ? near(O.map(o => [o.x, o.z, o.y])) : near(L), end() { gone = true; for (const o of O) W.group.remove(o.g); O.length = 0; }, step(dt, me) { const p = me.pos; for (let k = O.length - 1; k >= 0; k--) { const o = O[k], d = dist(o.x, o.z, p.x, p.z), away = Math.atan2(o.x - p.x, o.z - p.z), home = dist(o.x, o.z, o.hx, o.hz); o.T -= dt; if (o.st > 0 && d < 15) o.run = .35; o.run -= dt; let v = 0; if (o.run > 0 && o.st > 0) { let a = away + Math.sin(S.t * 2 + o.i * 2) * .7; if (home > 30) a = Math.atan2(o.hx - o.x, o.hz - o.z) + (o.i % 2 ? .9 : -.9); o.ry = turn(o.ry, a, 9, dt); v = 19; o.st -= dt / 2.1; if (o.st <= 0) { o.tired = 1.9; num(tmp.set(o.x, o.y + 4.4, o.z), tt('แฮ่ก', 'Phew'), 'block'); } } else if (o.tired > 0) { o.tired -= dt; if (Math.random() < dt * 8) spark(o.x + rnd(-.6, .6), o.y + 2.6, o.z + rnd(-.6, .6), { shape: 'dot', color: '#9fdcff', size: .4, vy: 4, grav: 16, life: .5 }); if (o.tired <= 0) o.st = 1; } else { o.st = Math.min(1, o.st + dt * .5); if (o.T < 0) { o.T = rnd(1.4, 3.6); o.wa = home > 16 ? Math.atan2(o.hx - o.x, o.hz - o.z) : rnd(TAU); o.wt = rnd(.3, .9); } if ((o.wt = (o.wt || 0) - dt) > 0) { o.ry = turn(o.ry, o.wa, 6, dt); v = 5; } }
          if (v) { const nx = o.x + Math.sin(o.ry) * v * dt, nz = o.z + Math.cos(o.ry) * v * dt; if (h(nx, nz) > 1) { o.x = nx; o.z = nz; } else o.ry += PI * .6; o.ph += dt * (v > 8 ? 3.6 : 2.2); } else o.ph = 0; o.y = mix(o.y, floor(o.x, o.z, o.y + 3), 1 - Math.exp(-14 * dt)); const u = o.ph % 1, up = v ? Math.sin(u * PI) * (v > 8 ? 1.5 : .8) : 0; o.g.position.set(o.x, o.y + up, o.z); o.g.rotation.set(v ? (u - .5) * -.7 : 0, o.ry, 0, 'YXZ'); o.g.scale.y = o.g.scale.x * (1 + (v ? 0 : Math.sin(S.t * 3 + o.i) * .03)); if (d < 2.9 && Math.abs(o.y - p.y) < 5) { W.group.remove(o.g); O.splice(k, 1); glad(tmp.set(o.x, o.y + 2, o.z), ['#ffb3d1', '#ffffff', '#ffd23f']); sfx('pop', { v: .7, r: 1.4 }); sfx('blip', { v: .6, r: 2 }); num(tmp.set(o.x, o.y + 4, o.z), tt('จับได้!', 'Got one!'), 'block big'); mark(q, o.i); add(q); } } } };
  },
  ring(q) { // fly or run through the rings before the time is up; the clock starts at the first one
    const R = q.rings.map(([x, z, y]) => V(x, y ?? Math.max(0, floor(x, z, h(x, z) + 1)) + 3.4, z)), O = [make('ring'), make('ring'), make('ring')], C = ['#ffd23f', '#5fd3ff', '#5fd3ff'], r = q.r || 5; let i = 0, t = 0, run = false; const face = k => { const a = R[k], b = R[k + 1] || null, c = R[k - 1] || null; return b && c ? Math.atan2(b.x - c.x, b.z - c.z) : b ? Math.atan2(b.x - a.x, b.z - a.z) : Math.atan2(a.x - c.x, a.z - c.z); }, reset = () => { i = 0; t = 0; run = false; S.race = null; };
    return { spot: () => [R[i].x, R[i].z, R[i].y - 3], end() { for (const g of O) off(g); S.race = null; }, step(dt, me) { O.forEach((g, k) => { const n = i + k; g.visible = n < R.length && (run || k < 2); if (!g.visible) return; g.position.copy(R[n]); g.rotation.set(0, face(n), S.t * (k ? .3 : 1.2)); g.scale.setScalar(r * (k ? .92 : 1 + .05 * Math.sin(S.t * 7))); g.u.tint.value.set(C[k]); g.u.glowC.value.set(C[k]).multiplyScalar(k ? .12 : .5); });
        if (run) { t += dt; if (t > q.time) { emit('toast', tt('หมดเวลา! ลองใหม่จากห่วงแรก', 'Out of time! Start again at the first ring.')); sfx('sadhorn', { v: .3, r: 1.5 }); reset(); } } const p = me.pos, a = R[i]; if (Math.hypot(p.x - a.x, p.y + 3 - a.y, p.z - a.z) < r + (q.air ? 1.2 : .4) && !me.dead) { if (!i) { run = true; t = 0; } glad(a, [C[0], '#ffffff']); wave(tmp.copy(a), r + 3, C[0], .4); sfx('ring', { v: .55, r: 1 + i * .06 }); i++; if (i >= R.length) { const s = t; reset(); num(tmp.copy(a).setY(a.y + 4), s.toFixed(1) + tt(' วิ', ' s'), 'big'); add(q); return; } } S.race = run ? { left: q.time - t, of: q.time, i, n: R.length } : null; } };
  },
  wave(q) { // hold a place against a few waves; each wave you beat stays beaten
    const c = q.place || (q.place = (() => { const p = q.exact ? { x: q.at[0], z: q.at[1] } : clearSpot(q.at[0], q.at[1]); return V(p.x, floor(p.x, p.z, 200), p.z); })()), camp = { x: c.x, z: c.z, ev: 1 }; let L = null, wait = 0; const drop = () => { for (const e of L || []) if (!e.gone) remove(e); L = null; };
    return { spot: () => [c.x, c.z, c.y], end() { for (const e of L || []) if (!e.gone && !e.dead) remove(e); }, step(dt, me) { const d = dist(c.x, c.z, me.pos.x, me.pos.z), k = count(q); if (L) { if (L.some(e => e.gone && !e.dead) || d > 85 || me.dead) { drop(); wait = 2; return; } for (const e of L) if (!e.dead && e.st === 'back') { e.st = 'chase'; e.t = 0; } if (L.every(e => e.dead)) { L = null; wait = 2.2; if (k + 1 < q.n) emit('banner', tt(`ผ่านระลอกที่ ${k + 1}!`, `Wave ${k + 1} cleared!`), tt('เตรียมตัว…', 'Get ready…')); add(q); } return; } wait -= dt; if (wait > 0 || d > (q.r || 22) || me.dead || Math.abs(me.pos.y - c.y) > 16) return; const T = q.waves[Math.min(k, q.waves.length - 1)]; L = T.map((type, i) => { const a = i / T.length * TAU + k, R = q.out || 13, e = spawn(type, c.x + Math.sin(a) * R, c.z + Math.cos(a) * R, lvFor(q.L, 34), { camp }); e.st = 'chase'; e.cd = 1 + i * .5; return e; }); emit('banner', tt(`ระลอกที่ ${k + 1}/${q.n}`, `Wave ${k + 1} of ${q.n}`), tt('มันมากันแล้ว!', 'Here they come!')); sfx('sting', { v: .4 }); } };
  },
  bounce(q) { return { spot: () => near(W.spots.jelly.map(j => [j.x, j.z, j.y])), end() { S.combo = 0; }, step() { if (S.combo >= q.n) { S.combo = 0; add(q, q.n); } } }; },
  reach(q) { const p = [q.at[0], q.at[1], floor(q.at[0], q.at[1], 400)]; return { spot: () => p, end() { }, step(dt, me) { if (dist(p[0], p[1], me.pos.x, me.pos.z) < q.r && Math.abs(me.pos.y - p[2]) < 9) { glad(tmp.copy(me.pos).setY(me.pos.y + 3)); add(q); } } }; },
  find(q) { // the one who hides is the person who gave you the job
    const L = places(q), n = S.npcs.find(n => n.id === q.id), H = [n.x, n.z, n.y], go = () => { const p = L[Math.min(count(q), L.length - 1)]; [n.x, n.z, n.y] = p; n.hid = true; }; go();
    return { spot: () => { const p = L[Math.min(count(q), L.length - 1)], a = count(q) * 2.4; return [p[0] + Math.sin(a) * 9, p[1] + Math.cos(a) * 9, p[2]]; }, end() { [n.x, n.z, n.y] = H; n.hid = false; }, step(dt, me) { const p = L[Math.min(count(q), L.length - 1)]; if (dist(p[0], p[1], me.pos.x, me.pos.z) < 5.5 && Math.abs(me.pos.y - p[2]) < 6) { num(tmp.set(p[0], p[2] + 5, p[1]), tt('เจอแล้ว!', 'Found you!'), 'block big'); burst(tmp.set(p[0], p[2] + 2, p[1]), 16, { shape: 'puff', colors: ['#ffffff', '#ffd9ec'], size: 2, end: .4, speed: 9, life: .6 }); sfx('pop', { v: .7, r: 1.2 }); sfx('blip', { v: .6, r: 1.8 }); add(q); if (state(q) === 'on') { go(); emit('toast', tt('คำใบ้: ', 'Hint: ') + tt(...q.clue[count(q)])); } } } };
  }
};
const live = {}; let scan = 0, main = null; export const setMain = f => { main = f; };
const running = () => { const L = active().filter(q => state(q) === 'on' && KIND[q.k]), m = main?.(); if (m && KIND[m.k]) L.push(m); return L; };
export function drop() { for (const k in live) { live[k].end(); delete live[k]; } S.race = null; S.combo = 0; } // leaving the island, or another save was opened
export function update(dt) {
  scan -= dt; if (scan < 0) { scan = .25; const L = running(); for (const k in live) if (!L.some(q => q.id === k)) { live[k].end(); delete live[k]; } for (const q of L) if (!live[q.id]) live[q.id] = KIND[q.k](q); }
  const me = S.me; for (const k in live) live[k].step(dt, me); if (S.combo && (me.state === 'ground' || me.state === 'swim' || me.state === 'climb') && !me.sprung) { S.combo = 0; }
}
on('account', () => { drop(); scan = 0; });
// where a job is taking you right now
export function spotOf(q) { if (!q.main) { const s = state(q); if (s !== 'on') { const n = S.npcs.find(n => n.id === q.id); return n ? [n.x, n.z, n.y] : null; } } if (live[q.id]) return live[q.id].spot(); if (q.k === 'give') { const n = S.npcs.filter(n => q.to.includes(n.id) && !(mask(q) >> q.to.indexOf(n.id) & 1)).map(n => [n.x, n.z, n.y]); return near(n); } if (q.k === 'bring' || q.k === 'cook') return near(W.spots.food.map(f => [f.x, f.z, f.y])); if (q.k === 'quiz') { const n = S.npcs.find(n => n.id === q.id); return [n.x, n.z, n.y]; } if (q.k === 'kill') { const C = CAMPS.filter(c => c.n.includes(q.type) || q.type === 'jelly' && c.n.includes('king')); return near(C.map(c => [c.x, c.z])) || q.spot; } return q.spot || null; }
export const lineOf = q => { const s = state(q); if (s === 'ready') { const n = S.npcs.find(n => n.id === q.id); return tt('กลับไปหา ', 'Go back to ') + tt(n.name.th, n.name.en); } const c = q.k === 'bounce' ? S.combo || 0 : count(q); return tt(...q.do) + (q.k === 'find' && s === 'on' ? ' · ' + tt(...q.clue[Math.min(c, q.n - 1)]) : '') + (q.n > 1 ? ` ${Math.min(c, q.n)}/${q.n}` : ''); };

// ---- daily homework: three small tasks, new ones every day ----
export const today = () => { const d = new Date(clock()); return Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5); };
let talked = new Set();
export function daily() { const d = today(); if (save.day?.d > d) save.day.d = d; /* a clock that was ahead: no second set of homework for the same day */ if (save.day?.d !== d) { save.day = { d, p: [0, 0, 0], got: 0 }; talked = new Set(); } const r = rng(d * 7919 + 13); return DAILY.map((L, i) => { const q = L[Math.floor(r() * L.length)]; return { ...q, i, done: Math.min(save.day.p[i], q.n), ok: !!(save.day.got >> i & 1) }; }); }
function day(k, type, by = 1) { if (S.screen !== 'play' || S.arena || W.practice || !openJobs()) return; let hit = false; for (const q of daily()) { if (q.ok || q.k !== k || q.type && q.type !== type) continue; hit = true; save.day.p[q.i] += by; if (save.day.p[q.i] < q.n) continue; save.day.got |= 1 << q.i; pay(DAYPAY.one); S.me.xp(Math.round(need(S.me.lv) * .35 + 15)); emit('toast', tt(`การบ้านวันนี้เสร็จหนึ่งข้อ +${DAYPAY.one}`, `Daily homework done: +${DAYPAY.one}`)); sfx('chime', { v: .6 }); if ((save.day.got & 7) === 7) { save.day.got |= 8; setTimeout(() => { pay(DAYPAY.all); emit('banner', tt('การบ้านวันนี้ครบแล้ว!', 'All of today\'s homework!'), `+${DAYPAY.all} ${tt('เหรียญ', 'coins')}`); sfx('fanfare', { v: .5 }); store(); }, 1500); } } if (hit) { store(); emit('day'); } }
on('kill', e => { if (W.practice || S.arena) return; day('kill', e.type); if (e.T.elite) day('elite'); for (const q of active()) if (q.k === 'kill' && state(q) === 'on' && q.type === e.type) add(q); });
on('cast', () => day('skill')); on('camp', () => day('camp')); on('fan', () => day('fan')); on('boat', () => day('boat')); on('bounce', () => { S.combo = (S.combo || 0) + 1; day('bounce'); const q = active().find(q => q.k === 'bounce' && state(q) === 'on'); if (q) { num(tmp.copy(S.me.pos).setY(S.me.pos.y + 6), `${Math.min(S.combo, q.n)}/${q.n}`, 'block big'); emit('quest'); } });
on('gain', (id, n) => day('gain', '', n)); on('cooked', () => { day('cook'); for (const q of active()) if (q.k === 'cook' && state(q) === 'on') add(q); }); on('goods', id => { if (active().some(q => q.k === 'bring' && q.item === id)) emit('quest'); });
on('talked', id => { if (talked.has(id)) return; talked.add(id); day('talk'); });
void G; void dust; void box;
