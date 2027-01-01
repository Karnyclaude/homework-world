// What you do on Boy Coin Farm: run through the coin plants, chase the piggy banks, keep the combo going and start the coin rush
import { flockOf, G } from './gfx.js';
import { V, M4, Bag, extr, cyl, sph, blob } from './shape.js';
import { FIELDS, PIGS, PLACE, C_, coinGeo, pigGeo } from './farm.js';
import { S } from './state.js';
import { W, floor, hAt } from './world.js';
import { BRAIN, model, go, CAMPS, nap, still } from './enemies.js';
import { burst, spark, wave, num, shake, pillar } from './fx.js';
import { sfx, say } from './audio.js';
import { addCoins } from './skins.js';
import { cl, mix, back, turn, hsh, rnd, on, emit, tt, store, PI, TAU } from './util.js';
import * as THREE from './lib/three.module.min.js';
const GROW = 34, WORTH = 3, GOLD = 30, GOLDEN = .04, WINDOW = 5, STEPS = [[160, 3], [80, 2], [30, 1.5], [0, 1]], RUSH = 45, REST = 150, tmp = V(), t2 = V(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), eu = new THREE.Euler(), sc = V();
const plants = []; { let n = 0; for (const [fx, fz, ry] of FIELDS) { const c = Math.cos(ry), s = Math.sin(ry); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const v = (i - 1.5) * 3.7, u = -9.9 + j * 6.6 + (i % 2 ? 1.2 : -1.2); plants.push({ x: fx + u * c + v * s, z: fz - u * s + v * c, y: 8.05, g: 1, gold: hsh(n * 3.3 + 1) < GOLDEN, ph: hsh(n * 1.7) * 6, s: .9 + hsh(n + 5) * .25 }); n++; } } }
// the rush and the rest after it go by the real clock and stand in the save (rest.rush: { until, back }), so opening the page again changes nothing
export const farm = { combo: 0, hold: 0, mult: 1, trip: 0, rush: 0, wait: 0, on: false }; const F = farm;
const fly = [], eye = V(); let awake = 0, stalk = null, coin = null, pend = 0, popT = 0, popN = 0, log = [], since = 0, away = 9, dirt = 0;
function build() {
  let b = new Bag(); b.add(cyl(.09, .14, 2.1, 0, 1.0, 0, 6), '#5fae3f'); for (const [y, a, k] of [[.5, .3, 1], [.8, 2.4, .95], [1.2, 4.4, .8], [1.5, 1.4, .6]]) b.add(extr([[0, 0], [.55, .28], [1.25, .12], [.6, -.2]].map(p => p.map(v => v * k)), .07), y > 1 ? '#a4e06a' : '#7fca45', 0, M4(0, y, 0, 0, a, .42)); b.add(blob(.34, 3, .2, 0), '#7a4a26', 0, M4(0, .02, 0, 0, 0, 0, 1.4, .6, 1.4)); stalk = flockOf(b.geo(), plants.length);
  b = new Bag(); coinGeo(b, .8, M4()); coin = flockOf(b.geo(), plants.length + 110);
}
const put = (f, x, y, z, ry, s, rx = 0) => { if (s < .02) return; m4.compose(t2.set(x, y, z), q4.setFromEuler(eu.set(rx, ry, 0)), sc.set(s, s, s)); f.put(m4); };
const steps = n => STEPS.find(q => n >= q[0])[1];
// coins that were earned here: they count at once, the picture of them flies to the player afterwards
function gain(n, combo, from, k) {
  const old = F.mult; F.combo += combo; F.hold = WINDOW; F.mult = steps(F.combo); const c = n * F.mult; pend += c; popN += c; if (F.mult > old) { num(tmp.copy(S.me.pos).setY(S.me.pos.y + 7.4), '×' + F.mult, 'block big'); sfx('powerup', { v: .4, r: 1.2 + F.mult * .1 }); burst(tmp.copy(S.me.pos).setY(S.me.pos.y + 3), 14, { shape: 'star', colors: ['#ffd23f', '#ffffff'], size: 1, speed: 12, life: .6 }); }
  for (let i = 0; i < k && fly.length < 100; i++) fly.push({ x: from.x, y: from.y, z: from.z, vx: rnd(-6, 6) * (k > 1 ? 1.4 : 1), vy: rnd(9, 15), vz: rnd(-6, 6) * (k > 1 ? 1.4 : 1), t: -i * .02, r: rnd(TAU) }); return c;
}
export function startRush() { if (F.wait > 0 || F.rush > 0) return; const now = Date.now(); awake = 1; F.rush = RUSH; F.wait = REST + RUSH; nap('rush', { until: now + RUSH * 1e3, back: now + F.wait * 1e3 }); store(); const b = W.spots.bank; if (b) b.hop = 1.4; for (const p of plants) if (p.g < 1) p.g = Math.max(p.g, .55); for (const c of CAMPS) if (c.tame) c.wait = 0; emit('banner', tt('เหรียญแตก!', 'Coin rush!'), tt('45 วินาที ต้นเหรียญงอกเร็วมาก', '45 seconds: the plants grow back at once')); sfx('fanfare', { v: .6 }); sfx('coin', { v: .8, r: .8 }); say('chest'); const v = V(PLACE.bank.x, 24, PLACE.bank.z); burst(v, 50, { shape: 'star', colors: ['#ffd23f', '#fff3b8', '#ffb52e'], size: 1.7, speed: 34, grav: 26, up: true, life: 1.8 }); pillar(v.clone().setY(9), 9, 40, '#ffd23f', 1.1); shake(.5); }
export const rushNear = p => { const d = Math.hypot(p.x - PLACE.bank.x, p.z - PLACE.bank.z); if (d > 17 || F.rush > 0) return null; const s = Math.ceil(F.wait); return { d: d - 8, label: s > 0 ? tt(`กระปุกหมูยักษ์พักอยู่ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`, `The piggy bank rests ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`) : tt('ทุบกระปุก: เหรียญแตก!', 'Hit the piggy bank: coin rush!'), f: () => { if (F.wait > 0) sfx('beep', { v: .4, r: .8 }); else startRush(); } }; };
export function updateFarm(dt) {
  if (!awake) { awake = 1; F.rush = still('rush', 'until', RUSH * 1e3) / 1e3; } F.wait = still('rush', 'back', (REST + RUSH) * 1e3) / 1e3; if (F.rush > 0) { F.rush = Math.max(0, F.rush - dt); if (!F.rush) { nap('rush', { back: Date.now() + REST * 1e3 }); store(); emit('toast', tt('เหรียญแตกจบแล้ว กระปุกหมูขอพักแป๊บนึง', 'The coin rush is over. The piggy bank needs a break.')); sfx('chime', { v: .5 }); } }
  const me = S.me, p = me.pos, far = Math.hypot(p.x - C_.x, p.z - C_.z), here = W.mode === 'world' && far < 330 && !S.arena; for (const q of plants) if (q.g < 1) { q.g = Math.min(1, q.g + dt / (F.rush > 0 ? 4.5 : GROW)); if (q.g >= 1) { q.gold = Math.random() < (F.rush > 0 ? .13 : GOLDEN); q.pop = 1; } } else if (q.pop > 0) q.pop = Math.max(0, q.pop - dt * 3);
  if (!here) { if (stalk?.n) { stalk.begin(); stalk.end(); coin.begin(); coin.end(); } fly.length = 0; } else { if (!stalk) build(); }
  const inside = here && far < 200 && S.screen === 'play'; away = inside ? 0 : away + dt; if (away > 4 && (F.trip || F.on)) { if (F.trip > 0) { emit('toast', tt(`รอบนี้ได้ ${F.trip.toLocaleString()} เหรียญ`, `${F.trip.toLocaleString()} coins on this trip`)); store(); } F.trip = 0; F.combo = 0; F.mult = 1; log = []; F.on = false; }
  if (inside) {
    if (!F.on) { F.on = true; since = S.t; } const busy = me.dashT > 0 || !!me.act || me.state === 'glide', R = busy ? 6 : 3.7; if (!me.dead && !S.talk && p.y < 14.5) for (const q of plants) if (q.g >= 1) { const dx = q.x - p.x, dz = q.z - p.z; if (dx * dx + dz * dz < R * R) { q.g = 0; const v = tmp.set(q.x, q.y + 2.6, q.z); gain(q.gold ? GOLD : WORTH, 1, v, q.gold ? 8 : 1); burst(v.clone(), q.gold ? 16 : 3, { shape: 'star', colors: ['#ffd23f', '#fff3b8'], size: q.gold ? 1.3 : .7, speed: q.gold ? 14 : 7, life: .4 }); if (q.gold) { sfx('ding', { v: .7, r: 1.2 }); num(v.clone().setY(v.y + 2), '+' + Math.round(GOLD * F.mult), 'coin'); } } }
    if (F.hold > 0 && !(F.rush > 0) && !S.talk) { F.hold -= dt; if (F.hold <= 0) { if (F.combo >= 30) sfx('beep', { v: .3, r: .6 }); F.combo = 0; F.mult = 1; } }
    if (pend >= 1 && (dirt += dt) > .25) { dirt = 0; const n = Math.floor(pend); pend -= n; addCoins(n); F.trip += n; log.push([S.t, n]); } while (log.length && S.t - log[0][0] > 60) log.shift(); popT -= dt; if (popT <= 0 && popN >= 1) { popT = .7; num(tmp.copy(p).setY(p.y + 6.4), '+' + Math.round(popN), 'coin'); popN = 0; }
    if (F.rush > 0 && Math.random() < dt * 30) { const a = rnd(TAU), r = rnd(4, 26); spark(p.x + Math.cos(a) * r, p.y + 24, p.z + Math.sin(a) * r, { shape: 'star', color: Math.random() < .5 ? '#ffd23f' : '#fff3b8', size: 1.2, vy: -16, life: 1.5, spin: 6 }); }
  }
  for (let i = fly.length - 1; i >= 0; i--) { const o = fly[i]; o.t += dt; if (o.t < 0) continue; const dx = p.x - o.x, dy = p.y + 3 - o.y, dz = p.z - o.z, D = Math.hypot(dx, dy, dz) || 1, k = cl(o.t * 2.6), v = 14 + o.t * 90; o.vy -= 26 * dt; o.x += o.vx * dt * (1 - k) + dx / D * v * k * dt; o.y += o.vy * dt * (1 - k) + dy / D * v * k * dt; o.z += o.vz * dt * (1 - k) + dz / D * v * k * dt; if (D < 1.8 || o.t > 1.6) { fly.splice(i, 1); sfx('coin', { v: .22, r: 1 + Math.min(.6, F.combo * .004) + rnd(.06) }); } }
  if (here && stalk) { stalk.begin(); coin.begin(); const t = S.t, c = G.cam.position; G.cam.getWorldDirection(eye); for (const o of fly) if (o.t >= 0) put(coin, o.x, o.y, o.z, o.r + o.t * 14, .8);
    for (const far of [false, true]) { if (far) { stalk.far(); coin.far(); } for (const q of plants) { const cx = q.x - c.x, cz = q.z - c.z, d = Math.hypot(cx, cz); if (d > 62 !== far || d > 16 && cx * eye.x + cz * eye.z < d * .3 * Math.hypot(eye.x, eye.z)) continue; /* behind the camera */ const w = Math.sin(t * 1.6 + q.ph) * .06, g = q.g; put(stalk, q.x, q.y, q.z, q.ph, q.s * (.34 + .66 * g), w); if (g >= 1) { const k = back(1 - (q.pop || 0)), s = (q.gold ? 1.75 : 1) * k; put(coin, q.x, q.y + 2.75 * q.s + (q.gold ? .7 : 0) + Math.sin(t * 2 + q.ph) * .1, q.z, t * 1.8 + q.ph, s); if (q.gold && Math.random() < dt * 5) spark(q.x + rnd(-1.4, 1.4), q.y + rnd(2, 5), q.z + rnd(-1.4, 1.4), { shape: 'star', color: '#fff3b8', size: .9, end: .1, life: .5 }); } } } stalk.end(); coin.end(); } hud();
}
// ---- the panel at the top: coins of this trip, the combo and how long it lasts ----
let el = null, was = {}; const set = (k, v, f) => { if (was[k] !== v) { was[k] = v; f(v); } };
function hud() {
  if (!el) { el = document.getElementById('farm'); if (!el) return; } const on = F.on && S.screen === 'play' && W.mode === 'world' && away < 1; set('on', on, v => { el.hidden = !v; document.body.classList.toggle('onfarm', v); }); if (!on) return; const q = s => el.querySelector(s);
  set('n', F.trip, v => { q('b').textContent = v.toLocaleString(); }); set('m', F.mult, v => { const e = q('em'); e.textContent = '×' + v; e.className = v >= 3 ? 'hot' : v > 1 ? 'on' : ''; }); set('c', F.combo, v => { q('span').textContent = v ? tt(`คอมโบ ${v}`, `Combo ${v}`) : tt('วิ่งเก็บต้นเหรียญ', 'Run through the coin plants'); }); const run = S.t - since, rate = Math.round(log.reduce((a, x) => a + x[1], 0) / cl(run, 15, 60) * 60 / 10) * 10; set('r', Math.floor(S.t) % 2 ? was.r : rate, v => { q('small').textContent = v ? tt(`${v.toLocaleString()} ต่อนาที`, `${v.toLocaleString()} per minute`) : ''; });
  set('u', F.rush > 0 ? Math.ceil(F.rush) : 0, v => { el.classList.toggle('rush', v > 0); q('strong').textContent = v ? tt(`เหรียญแตก ${v}`, `Coin rush ${v}`) : ''; }); q('i').style.transform = `scaleX(${F.rush > 0 ? cl(F.rush / RUSH).toFixed(3) : cl(F.hold / WINDOW).toFixed(3)})`;
}
// ---- the piggy banks: they never hurt anybody, they only run ----
const pig = gold => model(gold ? 'pigG' : 'pig', 1, b => pigGeo(b, gold ? .8 : .7, ...(gold ? ['#ffc62e', '#f29a1e'] : [])));
const brain = gold => ({
  model: () => pig(gold),
  tame(e, dt, me, d, a) {
    if (e.stun > 0) { e.stun -= dt; e.vel.x *= 1 - 3 * dt; e.vel.z *= 1 - 3 * dt; return; } const p = e.pos, hx = e.home.x - p.x, hz = e.home.z - p.z, H = Math.hypot(hx, hz), wet = floor(p.x, p.z, p.y) < 1.5; if (e.st === 'chase' || e.st === 'back') { e.st = 'run'; e.t = 0; e.quick = 1; }
    if (e.st !== 'run') { if (d < (gold ? 20 : 13) && !me.dead) { e.st = 'run'; e.t = 0; num(tmp.set(p.x, p.y + 4.6, p.z), '!', 'alert'); return; } if (e.t > 2.6) { e.t = rnd(1.2); e.wa = H > 9 ? Math.atan2(hx, hz) : rnd(TAU); e.wt = rnd(.4, 1.2); } e.wt = (e.wt || 0) - dt; if (e.wt > 0) { e.ry = turn(e.ry, e.wa, 5, dt); go(e, e.wa, 3.2, dt); } else go(e, 0, 0, dt); return; }
    let q = a + PI + Math.sin(S.t * 2.2 + e.seed) * .7; if (wet) q = Math.atan2(hx, hz); else if (H > 26) { const h = Math.atan2(hx, hz); q += Math.atan2(Math.sin(h - q), Math.cos(h - q)) * cl((H - 26) / 22); } e.ry = turn(e.ry, q, 10, dt); go(e, e.ry, e.T.sp * (e.quick && e.t < 1.2 ? 1.25 : 1) * (1 - .25 * cl(e.t / 8)), dt); if (Math.random() < dt * 5) spark(p.x, p.y + .5, p.z, { shape: 'puff', color: '#f4e2b0', size: 1, end: 1.5, life: .4, vy: 2, alpha: .7 }); if (d > 34 && e.t > 1.5) { e.st = 'idle'; e.t = 0; e.quick = 0; }
  },
  pose(e, dt, sp, t) { const m = e.m; if (sp > 1) { const k = (e.ph * 2.4) % 1; m.sq = k < .3 ? .16 * Math.sin(k / .3 * PI) : -.05; e.hop = k < .3 ? 0 : Math.sin((k - .3) / .7 * PI) * .8; m.rz = Math.sin(e.ph * 7.5) * .09; } else { e.hop = 0; m.rz = 0; m.sq = .03 * Math.sin(t * 3); } if (gold && Math.random() < dt * 9) spark(e.pos.x + rnd(-1.6, 1.6), e.pos.y + rnd(.5, 4), e.pos.z + rnd(-1.6, 1.6), { shape: 'star', color: '#fff3b8', size: 1, end: .1, life: .5 }); },
  ko(e, p) { sfx('glass', { v: .5, r: 1.1 }); sfx('coin', { v: .8, r: gold ? .8 : 1 }); burst(p, 14, { shape: 'pixel', colors: gold ? ['#ffc62e', '#fff3b8'] : ['#ff9db8', '#ff7a9e', '#ffffff'], size: .8, speed: 15, grav: 30, up: true }); burst(p, gold ? 24 : 10, { shape: 'star', colors: ['#ffd23f', '#fff3b8'], size: 1.2, speed: 14, life: .7 }); wave(e.pos, gold ? 12 : 7, '#ffd23f', .5); if (gold) { shake(.4); sfx('fanfare', { v: .5, r: 1.2 }); } if (W.practice || S.arena) return; const n = gain(gold ? 100 : 12, 5, p, gold ? 26 : 9); num(p.clone().setY(p.y + 2.4), '+' + Math.round(n), 'coin'); }
});
BRAIN.piggy = brain(false); BRAIN.goldpig = brain(true);
export const farmTest = { plants, gain, fly }; void mix; void hAt; void sph; void PIGS;
