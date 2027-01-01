// Things that float over the world: enemy health bars, XP orbs, the arrow to the next goal, first-time tips and boss titles
import { lying } from './loot.js';
import { COOKS, DISH, portions, has } from './goods.js';
import { fry } from './food.js';
import * as THREE from './lib/three.module.min.js';
import { G, U } from './gfx.js';
import { S } from './state.js';
import { W, h, floor } from './world.js';
import { V } from './shape.js';
import { I } from './input.js';
import { recap } from './keys.js';
import { questSpot } from './quest.js';
import { CAM } from './player.js';
import { sfx } from './audio.js';
import { spark } from './fx.js';
import { cl, damp, rnd, ss, tt, on, emit, save, store, set, PI, TAU } from './util.js';
const $ = s => document.querySelector(s), tmp = V(), qd = new THREE.PlaneGeometry(1, 1);
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const quads = (n, attrs, mat, order) => { const g = new THREE.InstancedBufferGeometry(), A = {}; g.index = qd.index; g.setAttribute('position', qd.attributes.position); g.setAttribute('uv', qd.attributes.uv); for (const k in attrs) g.setAttribute(k, A[k] = new THREE.InstancedBufferAttribute(new Float32Array(n * attrs[k]), attrs[k]).setUsage(THREE.DynamicDrawUsage)); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = order; G.scene.add(m); return { g, A, m }; };

// ---- health bars ----
const MAXB = 32; const LV = [], USED = []; let slot, bars, orbs, scr = new THREE.Vector2(1, 1);
function initBars() {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const tex = new THREE.CanvasTexture(cv); tex.generateMipmaps = true; tex.minFilter = THREE.LinearMipmapLinearFilter;
  const cell = i => { const c = cv.getContext('2d'), v = LV[i], x = (i % 8) * 128 + 64, y = (i >> 3) * 64 + 33; c.clearRect(x - 64, y - 33, 128, 64); if (v === undefined) return; c.font = `900 ${v > 99 ? 37 : 44}px Kanit, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.strokeStyle = '#1a1226'; c.lineWidth = v > 99 ? 11 : 13; c.strokeText('Lv ' + v, x, y); c.fillStyle = '#fff'; c.fillText('Lv ' + v, x, y); tex.needsUpdate = true; }, paint = () => { for (let i = 0; i < 64; i++) cell(i); };
  // the picture has room for 64 labels: a level gets the one that was not used for the longest time
  slot = v => { let i = LV.indexOf(v); if (i < 0) { i = 0; for (let k = 1; k < 64; k++) if ((USED[k] || 0) < (USED[i] || 0)) i = k; LV[i] = v; cell(i); } USED[i] = S.t + .001; return i; };
  paint(); document.fonts?.load?.('900 44px Kanit').then(paint).catch(() => { });
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, uniforms: { t: { value: tex }, scr: { value: scr } }, vertexShader: `attribute vec4 a,b;uniform vec2 scr;varying vec2 u;varying vec4 vB;varying float vA;void main(){u=vec2(uv.x,uv.y);vB=b;vec4 c=projectionMatrix*viewMatrix*vec4(a.xyz,1.);float s=clamp(34./c.w,.62,1.25);vA=a.w;c.xy+=position.xy*vec2(92.,46.)*s*2./scr*c.w;gl_Position=c;}`,
    fragmentShader: `precision highp float;uniform sampler2D t;varying vec2 u;varying vec4 vB;varying float vA;float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}void main(){vec2 p=(u-.5)*vec2(92.,46.);vec4 o=vec4(0.);if(u.y>.42){float l=floor(vB.w+.5);vec2 q=vec2((u.x-.5)*92./54.+.5,(u.y-.42)/.58);if(q.x>0.&&q.x<1.)o=texture2D(t,(vec2(mod(l,8.),7.-floor(l/8.))+vec2(q.x,q.y))/8.);}
vec2 b=p-vec2(0.,-10.);float d=box(b,vec2(42.,6.5),5.);if(d<.8){float x=(b.x+38.5)/77.;vec3 c=vec3(.17,.10,.16);if(d<-2.6){if(x<vB.y)c=vec3(1.,.93,.75);if(x<vB.x)c=mix(vec3(1.,.36,.30),vec3(1.,.56,.42),step(-.2,b.y));}else c=vec3(.10,.07,.15);if(vB.z>.5&&d>-2.6)c=vec3(1.,.72,.25);o=vec4(c,1.-smoothstep(0.,.8,d));}if(o.a<.02)discard;gl_FragColor=vec4(o.rgb,o.a*vA);}` });
  bars = quads(MAXB, { a: 4, b: 4 }, mat, 60);
}
function drawBars(dt) {
  let n = 0; const A = bars.A.a.array, B = bars.A.b.array, me = S.me.pos; scr.set(G.w, G.h); for (const e of S.enemies) { if (e.T.boss || n >= MAXB) continue; const d = e.pos.distanceTo(me), hot = e.hp < e.max || e.st === 'chase' || e.st === 'wind' || S.target === e, k = !e.dead && !e.gone && hot && d < 75 ? 1 : 0; e.barA = damp(e.barA || 0, k, k ? 12 : 7, dt); const f = cl(e.hp / e.max); e.lag = e.lag === undefined || f > e.lag ? f : damp(e.lag, f, 5, dt); if (e.barA < .02) continue; A[n * 4] = e.pos.x; A[n * 4 + 1] = e.pos.y + e.hgt + 1.1 + (e.type === 'ball' ? 1 : 0); A[n * 4 + 2] = e.pos.z; A[n * 4 + 3] = e.barA * (1 - ss(58, 75, d)); B[n * 4] = f; B[n * 4 + 1] = e.lag; B[n * 4 + 2] = e.shield > 0 ? 1 : 0; B[n * 4 + 3] = slot(e.lvl); n++; }
  bars.g.instanceCount = n; bars.m.visible = n > 0 && !fry.on; bars.A.a.needsUpdate = bars.A.b.needsUpdate = true;
}

// ---- XP orbs fly out, then into you ----
const MAXO = 90, O = []; let got = 0, gold; // gold: the coins, drawn like the orbs but as spinning discs
function initOrbs() {
  orbs = quads(MAXO, { a: 4 }, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, hdr: U.hdr }, vertexShader: `attribute vec4 a;varying vec2 u;varying float s;void main(){u=uv*2.-1.;s=a.w;vec4 v=viewMatrix*vec4(a.xyz,1.);v.xy+=position.xy*a.w;gl_Position=projectionMatrix*v;}`, fragmentShader: `precision highp float;varying vec2 u;varying float s;uniform float time,hdr;void main(){float r=length(u);if(r>1.)discard;vec3 c=mix(vec3(.72,1.,.30),vec3(.25,.80,.35),smoothstep(.1,.62,r));c=mix(vec3(1.),c,smoothstep(.12,.34,length(u-vec2(-.18,.2))));float a=r<.62?1.:(1.-smoothstep(.62,1.,r))*.5;if(r>.5&&r<.62)c=vec3(.10,.32,.16);gl_FragColor=vec4(c*(1.+hdr*.35),a);}` }), 9);
  gold = quads(40, { a: 4 }, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { time: U.time, hdr: U.hdr }, vertexShader: `attribute vec4 a;uniform float time;varying vec2 u;void main(){u=uv*2.-1.;float f=cos(time*7.+a.w*40.);vec4 v=viewMatrix*vec4(a.xyz,1.);v.xy+=position.xy*a.w*1.5*vec2(max(abs(f),.16),1.);gl_Position=projectionMatrix*v;}`, fragmentShader: `precision highp float;varying vec2 u;uniform float hdr;void main(){float r=length(u);if(r>1.)discard;vec3 c=r>.82?vec3(.36,.18,.05):r>.66?vec3(1.,.72,.16):vec3(1.,.84,.28);float b=step(abs(u.x+.16),.10)*step(abs(u.y),.42);b+=step(abs(length((u-vec2(-.06,.20))/vec2(1.3,1.))-.17),.07)*step(-.06,u.x);b+=step(abs(length((u-vec2(-.06,-.20))/vec2(1.45,1.))-.17),.07)*step(-.06,u.x);if(r<.62&&b>.5)c=vec3(.62,.34,.06);gl_FragColor=vec4(c*(1.+hdr*.12),1.);}` }), 9);
}
export function orbsFrom(p, n, coin = 0) { for (let i = 0; i < n && O.length < MAXO; i++) { const a = rnd(TAU), s = rnd(5, 12); O.push({ x: p.x, y: p.y, z: p.z, vx: Math.sin(a) * s, vy: rnd(9, 18), vz: Math.cos(a) * s, t: -rnd(.25), s: rnd(.75, 1.15), coin }); } }
function moveOrbs(dt) {
  const A = orbs.A.a.array, p = S.me.pos; got = Math.max(0, got - dt * 1.4); for (let i = O.length - 1; i >= 0; i--) { const o = O[i]; o.t += dt; const dx = p.x - o.x, dy = p.y + 2.6 - o.y, dz = p.z - o.z, d = Math.hypot(dx, dy, dz) || 1; if (o.t < .5) { o.vy -= 38 * dt; const g = h(o.x, o.z) + .6; if (o.y < g && o.vy < 0) { o.y = g; o.vy *= -.45; o.vx *= .6; o.vz *= .6; } } else { const v = 18 + (o.t - .5) * 90, k = 1 - Math.exp(-11 * dt); o.vx += (dx / d * v - o.vx) * k; o.vy += (dy / d * v - o.vy) * k; o.vz += (dz / d * v - o.vz) * k; } o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.t > .5 && d < Math.max(1.8, Math.hypot(o.vx, o.vy, o.vz) * dt * 1.5) || o.t > 4) { O.splice(i, 1); got = Math.min(1, got + .09); if (o.coin) sfx('coin', { v: .22, r: .95 + got * .35 }); else sfx('orb', { v: .3, r: .9 + got * .7 }); spark(p.x + rnd(-1, 1), p.y + rnd(2, 4), p.z + rnd(-1, 1), { shape: 'star', color: o.coin ? '#ffd23f' : '#c8ff7a', size: .7, life: .35, vy: 4 }); } }
  const B = gold.A.a.array; let n = 0, m = 0; for (const o of O) { if (o.coin && m >= 40) continue; const T = o.coin ? B : A, i = (o.coin ? m++ : n++) * 4; T[i] = o.x; T[i + 1] = o.y; T[i + 2] = o.z; T[i + 3] = o.s * cl(o.t * 6 + 1.6, 0, 1); } for (const [q, k] of [[orbs, n], [gold, m]]) { q.g.instanceCount = k; q.m.visible = k > 0; q.A.a.needsUpdate = true; }
}
on('kill', e => { if (W.practice) return; tmp.set(e.pos.x, e.pos.y + e.hgt * .5, e.pos.z); orbsFrom(tmp, e.T.boss ? 40 : e.T.elite ? 16 : 6); }); on('orbs', (p, n) => orbsFrom(p, n)); on('coins', (p, n) => orbsFrom(p, Math.min(14, 1 + Math.ceil(n / 5)), 1));

// ---- arrows to the goal and to your own marker ----
const near = 26; let goalKey = '', goalY = 0;
// real: y is the height of the thing itself. Then the arrow stays when you stand right under it, and says so
function pointTo(el, x, y, z, on_, real) {
  const me = S.me.pos, d = Math.hypot(x - me.x, z - me.z), over = real && y - me.y > 14 && y - me.y > d * .6, show = on_ && (d > 9 || over) && !S.talk; if (el.hidden === show) el.hidden = !show; if (!show) return; const c = G.cam; tmp.set(x, y, z).applyMatrix4(c.matrixWorldInverse); const back = tmp.z > -1; tmp.applyMatrix4(c.projectionMatrix); let u = tmp.x, v = tmp.y; if (back) { u = -u; v = -v; const m = Math.max(Math.abs(u), Math.abs(v), .01); u = u / m * 4; v = -Math.abs(v / m) * 4; }
  const touch = I.mode === 'touch', L = 46, R = G.w - (touch && G.w > G.h ? 325 * set.btn : 46), T = G.w < 560 ? 210 : 150, B = G.h - (touch ? (G.w < G.h ? 300 : 120) : 150); let sx = (u * .5 + .5) * G.w, sy = (.5 - v * .5) * G.h; const cx = G.w / 2, cy = (T + B) / 2, off = back || sx < L || sx > R || sy < T || sy > B; if (off) { const dx = sx - cx, dy = sy - cy, k = Math.min(dx ? ((dx > 0 ? R : L) - cx) / dx : 1e9, dy ? ((dy > 0 ? B : T) - cy) / dy : 1e9); sx = cx + dx * k; sy = cy + dy * k; el.style.setProperty('--a', Math.atan2(dy, dx) + 'rad'); } el.classList.toggle('off', off); el.style.transform = `translate(${sx.toFixed(1)}px,${sy.toFixed(1)}px)`; el.style.opacity = off || over ? 1 : cl((d - 9) / 14, .25, 1); const s = Math.round((over ? y - me.y : d) / 4) + tt(' ม.', ' m') + (over ? ' ▲' : ''); if (el.txt !== s) { el.txt = s; el.lastElementChild.textContent = s; }
}
function goals() { const play = S.screen === 'play' && !S.arena && !S.me.dead, q = play ? questSpot() : null, k = q ? q[0] + ',' + q[1] : ''; if (k !== goalKey) { goalKey = k; if (q) goalY = q[2] !== undefined ? q[2] + 3 : Math.max(0, floor(q[0], q[1], 300)) + 8; } pointTo($('#goal'), q ? q[0] : 0, goalY, q ? q[1] : 0, !!q && S.combat <= 0, q?.[2] !== undefined); const p = S.pin; pointTo($('#goto'), p ? p.x : 0, p ? p.y + 6 : 0, p ? p.z : 0, play && !!p); if (p && Math.hypot(p.x - S.me.pos.x, p.z - S.me.pos.z) < 9) { S.pin = null; sfx('ding', { v: .5 }); } }

// ---- short tips, each shown once, until you have done it ----
const did = {}, T = () => S.t - tipAt; let tip = null, tipAt = 0, rest = 1.5, from = null; const foeNear = () => S.enemies.some(e => !e.dead && !e.rest && e.pos.distanceTo(S.me.pos) < near);
const TIPS = [
  { id: 'move', when: () => 1, done: () => from && Math.hypot(S.me.pos.x - from.x, S.me.pos.z - from.z) > 14, key: ['<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> เดิน · ขยับเมาส์หมุนกล้อง', '<kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> to walk · move the mouse to look'], touch: ['ลากฝั่งซ้ายเพื่อเดิน · ลากฝั่งขวาเพื่อหมุนกล้อง', 'Drag on the left to walk · drag on the right to look'] },
  { id: 'atk', when: foeNear, done: () => did.hit, key: ['คลิกซ้ายเพื่อฟัน · รอวงแหวนเต็มก่อนจะแรงที่สุด', 'Left click to attack · wait for the full ring for the most damage'], touch: ['แตะปุ่มใหญ่เพื่อฟัน · รอวงแหวนเต็มก่อนจะแรงที่สุด', 'Tap the big button to attack · wait for the full ring for the most damage'] },
  { id: 's1', when: () => foeNear() && did.hit, done: () => did.cast, key: ['กด <kbd>1</kbd> {s1}', 'Press <kbd>1</kbd> to {s1}'], touch: ['แตะปุ่มท่าแรกเพื่อ{s1} · กดค้างแล้วลากเพื่อเล็ง', 'Tap the first ability to {s1} · hold and drag to aim'] },
  { id: 'hold', when: () => S.me.h.hint && foeNear() && S.me.can(0), done: () => S.me.rammed > .6, key: ['', ''], touch: ['', ''] }, // heroes whose first ability is charged by holding
  { id: 'talk', when: () => save.quest === 0, done: () => save.quest > 0, key: ['เดินไปหากานต์ตามเครื่องหมาย ! แล้วกด <kbd>F</kbd>', 'Follow the ! to Karn, then press <kbd>F</kbd>'], touch: ['เดินไปหากานต์ตามเครื่องหมาย ! แล้วแตะปุ่มคุย', 'Follow the ! to Karn, then tap Talk'] },
  { id: 'map', when: () => save.quest > 0, done: () => did.map, key: ['กด <kbd>M</kbd> เปิดแผนที่ คลิกตรงไหนก็เทเลพอร์ตไปได้', 'Press <kbd>M</kbd> for the map · click anywhere to teleport there'], touch: ['แตะแผนที่มุมขวาบน แตะตรงไหนก็เทเลพอร์ตไปได้', 'Tap the map in the top right · tap anywhere on it to teleport'] },
  { id: 'fly', when: () => save.quest > 0 && !foeNear(), done: () => S.me.state === 'glide', key: ['<kbd>Space</kbd> กระโดด · กดอีกครั้งกลางอากาศ = กางปีก', '<kbd>Space</kbd> to jump · press again in mid-air to glide'], touch: ['แตะปุ่มกระโดด · แตะอีกครั้งกลางอากาศ = กางปีก', 'Tap jump · tap again in mid-air to glide'] },
  { id: 'dash', when: () => save.quest > 0, done: () => S.me.dashT > 0, key: ['<kbd>Shift</kbd> พุ่งหลบ · กดค้างเพื่อวิ่งเร็ว', '<kbd>Shift</kbd> to dash · hold it to sprint'], touch: ['แตะปุ่มลูกศรคู่เพื่อพุ่งหลบ · กดค้างเพื่อวิ่งเร็ว', 'Tap the double arrow to dash · hold it to sprint'] },
  { id: 'loot', when: () => lying.length > 0, done: () => did.gain, key: ['สัตว์ประหลาดทำของตก เดินทับเพื่อเก็บ', 'Monsters drop things. Walk over them to pick them up'], touch: ['สัตว์ประหลาดทำของตก เดินทับเพื่อเก็บ', 'Monsters drop things. Walk over them to pick them up'] },
  { id: 'cook', when: () => save.quest > 0 && COOKS.some(portions) && !foeNear(), done: () => did.cook, key: ['วัตถุดิบพอทำอาหารแล้ว! กด <kbd>M</kbd> แล้วหาหมุดรูปกระทะ', 'You have enough to cook! Press <kbd>M</kbd> and look for a pan pin'], touch: ['วัตถุดิบพอทำอาหารแล้ว! เปิดแผนที่แล้วหาหมุดรูปกระทะ', 'You have enough to cook! Open the map and look for a pan pin'] },
  { id: 'eat', when: () => Object.keys(DISH).some(has) && S.me.hp < S.me.max * .6, done: () => did.eat, key: ['กด <kbd>G</kbd> กินอาหารเพื่อเติมเลือด', 'Press <kbd>G</kbd> to eat and heal'], touch: ['แตะปุ่มอาหารเพื่อกินและเติมเลือด', 'Tap the food button to eat and heal'] },
  { id: 'book', when: () => save.kills > 5 && !foeNear(), done: () => did.book, key: ['กด <kbd>L</kbd> เปิดสมุดเควสต์ มีรางวัลให้กดรับด้วย', 'Press <kbd>L</kbd> for the quest book. There are rewards to collect in it'], touch: ['แตะรายการมุมซ้ายบนเพื่อเปิดสมุดเควสต์ มีรางวัลให้กดรับด้วย', 'Tap the to-do list for the quest book. There are rewards to collect in it'] }
];
on('hit', () => { did.hit = 1; }); on('cast', () => { did.cast = 1; }); on('mapsel', () => { did.map = 1; }); on('warp', () => { did.map = 1; }); on('gain', () => { did.gain = 1; }); on('kitchen', () => { did.cook = 1; }); on('ate', () => { did.eat = 1; }); on('claimed', () => { did.book = 1; }); on('openbook', () => { did.book = 1; });
const words = t => { const w = I.mode === 'touch' ? t.touch : t.key; if (['s1', 'hold'].includes(tip?.id) && S.me.h.hint) { const q = I.mode === 'touch' ? S.me.h.hint.touch : S.me.h.hint.key; return recap(tt(q[0], q[1])); } return recap(tt(w[0], w[1])).replace('{s1}', tt(...S.me.h.tip)); };
function tips(dt) {
  const el = $('#tip'); if (S.screen !== 'play' || S.arena || S.me.dead) { if (tip) { el.classList.remove('on'); tip = null; } rest = 1.5; return; } if (!from) from = S.me.pos.clone(); save.tips = save.tips || []; if (save.kills > 12 && !save.tips.length) save.tips = ['move', 'atk', 's1', 'talk', 'fly', 'dash'];
  if (tip) { const ok = tip.done(); if (S.talk || tip.id === 'hold' && !S.me.h.hint || ok && T() > 1.2 || T() > 15 || T() > 3 && !tip.when() || el.lang_ !== set.lang + I.mode) { el.classList.remove('on'); if (ok || T() > 15) { save.tips.push(tip.id); store(); } if (ok) sfx('ding', { v: .25, r: 1.3 }); tip = null; rest = ok ? 1.2 : 4; } return; }
  rest -= dt; if (rest > 0 || S.talk) return; const t = TIPS.find(t => !save.tips.includes(t.id) && t.when()); if (!t) { rest = .5; return; } if (t.done()) { save.tips.push(t.id); return; } tip = t; tipAt = S.t; el.innerHTML = words(t); el.lang_ = set.lang + I.mode; el.classList.add('on');
}

// ---- the camera shows a boss before the fight ----
const INTRO = { boy: ['เรียงความ 43 หน้า ส่งวันนี้', 'A 43-page essay, due today', '#ff4747'], wit: ['รายงาน 50 หน้า ส่งวันนี้', 'A 50-page report, due today', '#38b26a'], john: ['สอบโครโมโซม XX XY เริ่มได้', 'The XX XY exam starts now', '#2f7dff'] };
const card = (e, a, b) => { const c = $('#bossin'); c.querySelector('b').textContent = tt(e.T.th, e.T.en); c.querySelector('span').textContent = tt(a, b); c.style.setProperty('--c', INTRO[e.type][2]); c.classList.remove('on'); void c.offsetWidth; c.classList.add('on'); };
on('bossstage', e => { const t = e.T['title' + e.stage]; if (t && S.boss === e) card(e, t.th, t.en); });
const seen = {}; on('boss', e => { if (S.boss !== e) return; card(e, ...INTRO[e.type]); if (seen[e.type] || calm.matches || S.arena) return; seen[e.type] = 1; const me = S.me, old = CAM.free, p0 = G.cam.position.clone(), l0 = CAM.look.clone(), L = V(), a = V(), b = V(); let t = 0; me.inv = Math.max(me.inv, 2.6); document.body.classList.add('cine');
  CAM.free = (dt, cam) => { t += dt; I.lx = I.ly = I.zoom = 0; const k = t < 1.7 ? ss(0, .45, t) : 1 - ss(1.7, 2.15, t), y = e.ry + .5 - t * .12, r = 11.5 - t * .8; a.set(e.pos.x + Math.sin(y) * r, e.pos.y + 3.4, e.pos.z + Math.cos(y) * r); const g = floor(a.x, a.z, a.y + 6) + 1.2; if (a.y < g) a.y = g; b.set(e.pos.x, e.pos.y + 4.9, e.pos.z); if (t > 1.7) { l0.set(me.pos.x, me.pos.y + 4.4, me.pos.z); const q = Math.cos(CAM.pitch) * CAM.dist; p0.set(l0.x - Math.sin(CAM.yaw) * q, l0.y + Math.sin(CAM.pitch) * CAM.dist, l0.z - Math.cos(CAM.yaw) * q); } cam.position.lerpVectors(p0, a, k); L.lerpVectors(l0, b, k); cam.up.set(0, 1, 0); cam.lookAt(L); U.see.value.set(0, -999, 0); if (t > 2.15 || S.screen !== 'play' || e.dead) { CAM.free = null; document.body.classList.remove('cine'); CAM.look.copy(l0); } }; void old; });
on('stage', () => document.body.classList.remove('cine'));

export function initMarks() { initBars(); initOrbs(); }
export function updateMarks(dt) { drawBars(dt); moveOrbs(dt); goals(); tips(dt); }
export const clearMarks = () => { O.length = 0; from = null; document.body.classList.remove('cine'); $('#bossin').classList.remove('on'); $('#tip').classList.remove('on'); tip = null; $('#goal').hidden = $('#goto').hidden = true; if (bars) { bars.m.visible = orbs.m.visible = gold.m.visible = false; } };
void emit; void PI;
