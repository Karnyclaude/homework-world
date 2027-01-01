// What the others see of you: everything your character does (body, weapons, shapes, effects, sounds) is written down 20 times a second and drawn again on their screens.
// No ability needs code of its own for this. Everything that arrives is checked: numbers, colours, sizes and lists have limits, so a broken or forged message can't do harm.
import * as THREE from './lib/three.module.min.js';
import { G, MODELS, FACES, loadModel, thing, flockOf } from './gfx.js';
import { Actor, DEF, lp } from './rig.js';
import { S } from './state.js';
import { spark, burst, dust, mark, slash, trail, pillar, SHAPE } from './fx.js';
import { sfx, say } from './audio.js';
import { V } from './shape.js';
import { cl, mix, wrap } from './util.js';
const R = Math.round, KEYS = Object.keys(DEF), HANDS = ['fist', 'open', 'point'], UP = V(0, 1, 0), cc = new THREE.Color();
// everything a character puts into the world while it moves belongs to it
export function initMirror() { const add = THREE.Object3D.prototype.add; G.scene.add = function (...L) { if (S.mine) for (const o of L) o.mine = 1; return add.apply(this, L); }; }

// ---- shapes: each one is sent once, in small numbers ----
const b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const un64 = s => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
const TYPES = [Int8Array, Uint8Array, Int16Array, Uint16Array, Uint32Array];
function pack(geo) {
  const a = []; for (const [k, t] of Object.entries(geo.attributes)) { let d = t.array, s = 0; if (t.isInterleavedBufferAttribute || t.isInstancedBufferAttribute) continue; if (d instanceof Float32Array) { let m = 0, whole = true; for (const v of d) { m = Math.max(m, Math.abs(v)); if (whole && v !== R(v)) whole = false; } const small = whole && m < 128 || ['normal', 'on', 'color'].includes(k), top = small ? 127 : 32767; s = whole && m < 128 ? 1 : (m || 1) / top; d = (small ? Int8Array : Int16Array).from(d, v => R(v / s)); } const T = TYPES.findIndex(T => d instanceof T); if (T < 0) continue; a.push([k, t.itemSize, T, s, t.normalized ? 1 : 0, b64(d)]); }
  const i = geo.index && (geo.attributes.position.count < 65536 ? Uint16Array.from(geo.index.array) : Uint32Array.from(geo.index.array)); return { a, i: i ? [TYPES.findIndex(T => i instanceof T), b64(i)] : 0 };
}
function unpack(o) {
  const g = new THREE.BufferGeometry(); let n = -1; for (const [k, size, T, s, norm, d] of o.a.slice(0, 12)) { if (!/^\w{1,16}$/.test(k) || !(size > 0 && size < 5)) return null; let a = new TYPES[T](un64(d)); const c = a.length / size; if (c !== (c | 0) || n >= 0 && c !== n) return null; n = c; if (s) a = Float32Array.from(a, v => v * s); g.setAttribute(k, new THREE.BufferAttribute(a, size, !!norm)); }
  if (!g.attributes.position || n > 2e5) return null; if (o.i) { const i = new TYPES[o.i[0]](un64(o.i[1])); for (const v of i) if (!(v < n)) return null; g.setIndex(new THREE.BufferAttribute(i, 1)); } g.computeBoundingSphere(); return g;
}

// ---- writing down ----
const hosts = a => [...a.N, a.wp, a.back, ...(a.wp2 ? [a.wp2] : [])], round = (o, n = 100) => { const q = {}; for (const k in o) { const v = o[k]; q[k] = typeof v === 'number' ? R(v * n) / n : v && v.isColor ? '#' + v.getHexString() : v; } return q; };
const look = u => { if (!u?.tint) return 0; const t = u.tint.value, g = u.glowC.value, o = u.over.value, a = [u.alpha.value, u.cut.value, o.x, o.y, o.z, o.w, g.r, g.g, g.b].map(v => R(v * 100)); a.push(t.getHex()); return a[0] === 100 && !a[1] && !a[5] && !a[6] && !a[7] && !a[8] && a[9] === 0xffffff ? 0 : a; };
export class Writer {
  constructor(fast, sure) { this.fast = fast; this.sure = sure; this.ids = new WeakMap(); this.geos = new WeakMap(); this.n = this.gn = this.tick = 0; this.sent = new Map(); this.ev = []; this.marks = []; this.trails = []; this.count = {}; }
  // somebody new has to get everything again
  again() { this.geos = new WeakMap(); this.sent.clear(); }
  geo(g) { let id = this.geos.get(g); if (id !== undefined) return id; for (const k in MODELS) if (MODELS[k].geo === g) { id = 'm' + k; break; } if (!id) { id = ++this.gn; const d = pack(g), size = JSON.stringify(d).length; if (size < 9e5) this.sure({ k: 'geo', id, d }); } this.geos.set(g, id); return id; }
  // L: every part of it, in the same order as the other side builds them
  spec(o, L) {
    const s = {}; L.push(o); if (o.actor) { const H = hosts(o.actor), own = new Set(H); s.a = o.actor.id; s.h = H.map(h => h.children.filter(c => !own.has(c)).map(c => this.spec(c, L))); if (o.actor.wp2) s.w = 1; return s; }
    if (o.flock) { s.f = this.geo(o.geometry); s.n = Math.min(40, o.flock.max); return s; } let kids = o.children;
    if (o.opt && o.body) { const q = o.opt; s.g = this.geo(o.body.geometry); s.o = { dbl: q.dbl ? 1 : 0, alpha: q.alpha ? 1 : 0, win: q.win ? 1 : 0, ow: q.ow || 0, scale: o.u?.sc.value ?? q.scale ?? 0, line: q.line === 0 ? 0 : 1, cast: q.cast === 0 ? 0 : 1 }; kids = kids.filter(c => c !== o.body && c !== o.line && c !== o.cast); }
    else if (o.isInstancedMesh) s.x = 1; else if (o.isMesh) { if (o.material?.defines && o.material.uniforms?.tint) { s.g = this.geo(o.geometry); s.o = { dbl: 1, alpha: o.material.transparent ? 1 : 0, line: 0, cast: 0, scale: o.material.uniforms.sc.value, ow: 0, win: 0 }; } else s.x = 1; }
    if (kids.length) s.k = kids.slice(0, 60).map(c => this.spec(c, L)); return s;
  }
  state(o) {
    const v = o.visible ? 1 : 0; if (o.actor) { const a = o.actor, c = a.cur || {}, p = [v, R(a.pos.x * 50), R(a.pos.y * 50), R(a.pos.z * 50), R(wrap(a.ry) * 100), R(a.s * 200), a.fk || 'open', Math.max(0, HANDS.indexOf(c.gl)), Math.max(0, HANDS.indexOf(c.gr))]; for (const k of KEYS) { const q = c[k] === undefined ? DEF[k] : c[k]; if (typeof q === 'number') p.push(R(q * 100)); else p.push(R(q[0] * 100), R(q[1] * 100), R(q[2] * 100)); } p.push(look(a.u), c.w2 ? c.w2.map(x => R(x * 100)) : 0); return p; }
    if (o.flock) { const n = Math.min(40, o.count), p = [v, n], m = new THREE.Matrix4(), a = V(), q = new THREE.Quaternion(), s = V(); for (let i = 0; i < n; i++) { o.getMatrixAt(i, m); m.decompose(a, q, s); p.push(R(a.x * 50), R(a.y * 50), R(a.z * 50), R(q.x * 99), R(q.y * 99), R(q.z * 99), R(q.w * 99), R(s.x * 100)); } return p; }
    const a = o.position, q = o.quaternion, s = o.scale, u = o.u || o.isMesh && o.material?.uniforms; return [v, R(a.x * 100), R(a.y * 100), R(a.z * 100), R(q.x * 500), R(q.y * 500), R(q.z * 500), R(q.w * 500), R(s.x * 200), R(s.y * 200), R(s.z * 200), look(u)];
  }
  tap(k, ...a) { // called by the effects themselves
    const E = this.ev, top = (n, max) => (this.count[n] = (this.count[n] || 0) + 1) > max; switch (k) {
      case 'm': { const [H, kind, x, z, r, o] = a; if (o.life) { if (!top('m', 8)) E.push(['m', kind, R(x * 10), R(z * 10), R(r * 10), round(o)]); } else if (H.d) this.marks.push({ H, kind, id: ++this.n, len: o.len || 0 }); return; }
      case 't': this.trails.push({ H: a[0], c: a[1], w: a[2], id: ++this.n, last: null }); return;
      case 's': { if (top('s', 9)) return; const [x, y, z, o] = a; E.push(['s', R(x * 10), R(y * 10), R(z * 10), round(o, 10)]); return; }
      case 'b': case 'd': { if (top('b', 7)) return; const v = a[0]; E.push([k, R(v.x * 10), R(v.y * 10), R(v.z * 10), a[1], ...(k === 'd' ? [R(a[2] * 10), round(a[3], 10)] : [round(a[2], 10)])]); return; }
      case 'l': { if (top('l', 6)) return; const [v, ...q] = a; E.push(['l', R(v.x * 10), R(v.y * 10), R(v.z * 10), ...q.map(x => typeof x === 'number' ? R(x * 100) / 100 : x)]); return; }
      case 'p': { if (top('p', 4)) return; const [v, r, h, c, l] = a; E.push(['p', R(v.x * 10), R(v.y * 10), R(v.z * 10), R(r * 10), R(h * 10), c, l]); return; }
      case 'k': if (!top('k', 5)) E.push(['k', a[0], R((a[1].v ?? .7) * 100), R((a[1].r || 1) * 100)]); return;
      case 'v': if (!top('v', 1)) E.push(['v', a[0]]);
    }
  }
  // own: your body · more: what else belongs into this picture (health and so on)
  send(own, more) {
    const T = ++this.tick, D = [], live = []; const put = (o, id) => { const L = [], s = this.spec(o, L), key = JSON.stringify(s); let q = this.sent.get(id); if (!q || q.key !== key) { this.sent.set(id, q = { key, was: [], at: [] }); this.sure({ k: 'new', id, s }); } live.push(id); const c = []; L.forEach((p, i) => { const v = this.state(p), t = JSON.stringify(v); if (t !== q.was[i]) { q.was[i] = t; q.at[i] = T; } if (T - q.at[i] < 4 || (T + i) % 30 === 0) c.push([i, v]); }); if (c.length) D.push([id, c]); };
    put(own.group, 0); let n = 0; for (const o of G.scene.children) { if (!o.mine || !o.visible || o === own.group || o.flock === undefined && o.isInstancedMesh) continue; if (o.flock && !o.count) continue; if (++n > 48) break; let id = this.ids.get(o); if (!id) this.ids.set(o, id = ++this.n); put(o, id); }
    this.marks = this.marks.filter(m => m.H.ok); this.trails = this.trails.filter(t => t.H.ok); const M = this.marks.slice(-24).map(m => { const u = m.H.d.u; return [m.id, m.kind, R(u.c.value.x * 20), R(u.c.value.y * 20), R(u.c.value.z * 20), R(u.r.value.x * 20), R(u.r.value.y * 20), R(u.ang.value * 100), u.col.value.getHex(), R(u.a.value * 100), R(u.k.value * 100), m.H.d.m.visible ? 1 : 0]; });
    const W = this.trails.slice(-8).map(t => { const P = t.H.t.pts, i = t.last ? P.lastIndexOf(t.last) + 1 : 0, N = P.slice(Math.max(i, P.length - 5)); t.last = P[P.length - 1]; return [t.id, t.c, t.w, ...N.flatMap(p => [R(p.x * 20), R(p.y * 20), R(p.z * 20)])]; });
    this.fast({ k: 's', T, ...more, L: live, D, M, W, E: this.ev }); this.ev = []; this.count = {};
  }
}

// ---- drawing it again ----
const num = (v, top = 1e5) => Number.isFinite(v) ? cl(v, -top, top) : 0, col = c => typeof c === 'string' && /^#[0-9a-f]{3,8}$/i.test(c) ? c : '#ffffff', hex = v => '#' + (num(v, 0xffffff) >>> 0 & 0xffffff).toString(16).padStart(6, '0');
const clean = (o, top = 200) => { const q = {}; if (o && typeof o === 'object') for (const k of ['size', 'end', 'life', 'vx', 'vy', 'vz', 'grav', 'drag', 'rot', 'spin', 'alpha', 'speed', 'spread', 'r0', 'ang', 'len', 'fill', 'fade', 'y']) if (o[k] !== undefined) q[k] = num(o[k], k === 'life' ? 6 : top); if (o.up) q.up = true; if (o.color) q.color = col(o.color); if (Array.isArray(o.colors)) q.colors = o.colors.slice(0, 8).map(col); if (Object.hasOwn(SHAPE, String(o.shape))) q.shape = o.shape; return q; };
const MARKS = ['wave', 'zone', 'mark', 'range', 'line', 'blob', 'splat', 'cone', 'paw'], qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), m4 = new THREE.Matrix4(), va = V(), vb = V();
const dye = (u, a) => { if (!u?.tint) return; const d = a || [100, 0, 100, 20, 20, 0, 0, 0, 0, 0xffffff]; u.alpha.value = num(d[0]) / 100; u.cut.value = num(d[1]) / 100; u.over.value.set(num(d[2]) / 100, num(d[3]) / 100, num(d[4]) / 100, num(d[5]) / 100); u.glowC.value.setRGB(num(d[6], 400) / 100, num(d[7], 400) / 100, num(d[8], 400) / 100); u.tint.value.set(hex(d[9])); };
export class Reader {
  constructor(o) { this.o = o; this.roots = new Map(); this.geos = new Map(); this.T = 0; this.gap = .055; this.since = 0; this.marks = new Map(); this.trails = new Map(); this.body = null; this.bytes = 0; } // o.look: the model this player has chosen, other bodies can't be worn
  geo(id, d) { if (this.geos.size > 400) return; let g = null; try { g = unpack(d); } catch (e) { g = null; } this.geos.set(id, g || 0); this.redo(); }
  get(id) { if (typeof id === 'string' && id[0] === 'm') { const k = id.slice(1); if (!/^\w{1,24}$/.test(k)) return 0; if (MODELS[k]) return MODELS[k].geo; this.load(k); return null; } return this.geos.has(id) ? this.geos.get(id) : null; }
  load(k, face) { const q = this.busy ||= new Set(); if (q.has(k)) return; q.add(k); loadModel(k, face ? 1 : 0).then(() => this.redo(), () => { }); }
  redo() { for (const [id, r] of [...this.roots]) if (r.miss) this.make(id, r.s); }
  make(id, s) {
    if (!s || this.roots.size > 160 && !this.roots.has(id)) return; const old = this.roots.get(id), r = { s, parts: [], miss: false, extra: [] }; let n = 0;
    const build = s => {
      if (++n > 400 || !s || typeof s !== 'object') return new THREE.Group(); const i = r.parts.length, P = { o: null, a: null, b: null }; r.parts.push(P); let o;
      if (s.a !== undefined) { const k = String(s.a); if (/^\w{1,24}$/.test(k) && MODELS[k] && FACES[k]) { const a = new Actor(k); a.to({}, 99, 1); o = a.group; if (s.w) a.left(); P.actor = a; const H = hosts(a); (Array.isArray(s.h) ? s.h : []).slice(0, H.length).forEach((L, j) => { for (const c of (Array.isArray(L) ? L : []).slice(0, 40)) H[j].add(build(c)); }); } else { r.miss = true; if (/^\w{1,24}$/.test(k)) this.load(k, 1); o = new THREE.Group(); for (const L of Array.isArray(s.h) ? s.h : []) for (const c of L) build(c); } P.o = o; return o; }
      if (s.f !== undefined) { const g = this.get(s.f); if (g === null) r.miss = true; if (!g) { P.o = new THREE.Group(); return P.o; } const f = flockOf(g, cl(s.n | 0, 1, 40)); for (const x of f.all) { G.scene.remove(x); r.extra.push(x); } P.flock = f; P.o = new THREE.Group(); P.o.add(...f.all); return P.o; }
      if (s.g !== undefined) { const g = this.get(s.g), q = s.o || {}; if (g === null) r.miss = true; o = g ? thing(g, { own: 1, dbl: q.dbl, alpha: q.alpha, win: q.win, ow: num(q.ow, 1), scale: num(q.scale, 1e3) || undefined, line: q.line ? 1 : 0, cast: q.cast ? 1 : 0 }) : new THREE.Group(); } else o = new THREE.Group();
      P.o = o; for (const c of Array.isArray(s.k) ? s.k.slice(0, 60) : []) o.add(build(c)); void i; return o;
    };
    r.o = build(s); r.o.net = 1; if (old) { r.parts.forEach((p, i) => { const q = old.parts[i]; if (q?.b) { p.a = q.a; p.b = q.b; } }); this.drop(id); } G.scene.add(r.o); this.roots.set(id, r); if (id === 0) { this.body = r.parts[0].actor || null; this.o.body?.(this.body); }
  }
  drop(id) { const r = this.roots.get(id); if (!r) return; G.scene.remove(r.o); r.o.traverse(x => { if (x.isInstancedMesh) x.dispose(); else if (x.isMesh && x.material?.uniforms) x.material.dispose(); }); this.roots.delete(id); if (id === 0) this.body = null; }
  ready() { return !!this.body && !this.roots.get(0).miss; }
  take(m, near) {
    if (!(m.T > this.T)) return; this.gap = mix(this.gap, cl(this.since || .05, .03, .2), .15); this.T = m.T; this.since = 0; if (!Array.isArray(m.L) || !Array.isArray(m.D)) return; const live = new Set(m.L); for (const id of [...this.roots.keys()]) if (id !== 0 && !live.has(id)) { const r = this.roots.get(id); r.o.visible = false; if ((r.gone = (r.gone || 0) + 1) > 60) this.drop(id); } else this.roots.get(id).gone = 0;
    for (const [id, c] of m.D) { const r = this.roots.get(id); if (!r || !Array.isArray(c)) continue; for (const [i, v] of c) { const p = r.parts[i]; if (!p || !Array.isArray(v)) continue; p.a = p.b ? this.now(p) : null; p.b = v; p.t = 0; if (!p.a || p.a.length !== v.length) p.a = null; } }
    const M = new Set(); for (const q of (m.M || []).slice(0, 24)) { const id = q[0]; if (!MARKS.includes(q[1])) continue; M.add(id); let H = this.marks.get(id); if (!H || !H.ok) this.marks.set(id, H = mark(q[1], 0, 0, 1, { len: q[1] === 'line' ? 1 : undefined })); if (!H.d) continue; const u = H.d.u; u.c.value.set(num(q[2]) / 20, num(q[3]) / 20, num(q[4]) / 20); u.r.value.set(num(q[5], 4000) / 20, num(q[6], 4000) / 20); u.ang.value = num(q[7]) / 100; u.col.value.set(hex(q[8])); u.a.value = num(q[9]) / 100; u.k.value = num(q[10]) / 100; H.d.m.visible = !!q[11]; } for (const [id, H] of this.marks) if (!M.has(id)) { H.off(); this.marks.delete(id); }
    const W = new Set(); for (const q of (m.W || []).slice(0, 8)) { W.add(q[0]); let t = this.trails.get(q[0]); if (!t) this.trails.set(q[0], t = trail(col(q[1]), num(q[2], 4))); for (let i = 3; i + 2 < Math.min(q.length, 24); i += 3) t.add(V(num(q[i]) / 20, num(q[i + 1]) / 20, num(q[i + 2]) / 20)); } for (const [id, t] of this.trails) if (!W.has(id)) { t.end(); this.trails.delete(id); }
    for (const e of (m.E || []).slice(0, 60)) { const x = num(e[1]) / 10, y = num(e[2]) / 10, z = num(e[3]) / 10; switch (e[0]) {
      case 's': spark(x, y, z, clean(e[4])); break; case 'b': burst(va.set(x, y, z), cl(num(e[4]), 0, 40), clean(e[5])); break; case 'd': dust(va.set(x, y, z), cl(num(e[4]), 0, 40), num(e[5]) / 10, clean(e[6])); break;
      case 'm': if (MARKS.includes(e[1])) mark(e[1], num(e[2]) / 10, num(e[3]) / 10, num(e[4], 1500) / 10, { ...clean(e[5]), life: cl(num(e[5]?.life), .05, 6) }); break;
      case 'l': slash(va.set(x, y, z), num(e[4]), num(e[5]), num(e[6], 60), col(e[7]), cl(num(e[8]), .05, 2), num(e[9], 9), !!e[10], num(e[11], 9)); break; case 'p': pillar(va.set(x, y, z), num(e[4], 400) / 10, num(e[5], 2000) / 10, col(e[6]), cl(num(e[7]) || .5, .05, 4)); break;
      case 'k': if (/^[\w-]{1,24}$/.test(e[1])) sfx(e[1], { v: cl(num(e[2]) / 100, 0, 1), r: cl(num(e[3]) / 100, .3, 3), at: near }); break; case 'v': if (/^[\w-]{1,24}$/.test(e[1])) say('@' + e[1], .6, true); } }
  }
  // where a part is right now, between the last two pictures
  now(p) { if (!p.a || !p.b) return p.b; const k = cl((p.t || 0) / this.gap); if (k >= 1) return p.b; const flat = !p.actor && !p.flock, a = p.a, b = p.b; return b.map((v, i) => typeof v !== 'number' || typeof a[i] !== 'number' ? v : p.actor && i === 4 ? a[4] + wrap((v - a[4]) / 100) * 100 * k : p.actor && (i < 1 || i > 6 && i < 9) || !p.actor && i < (p.flock ? 2 : 1) ? v : flat || p.actor || p.flock ? a[i] + (v - a[i]) * k : v); }
  draw(dt) {
    this.since += dt; for (const r of this.roots.values()) for (const p of r.parts) {
      if (!p.b) { if (p.o) p.o.visible = p !== r.parts[0]; continue; } p.t = (p.t || 0) + dt; const far = p.a && !p.flock && Math.hypot(num(p.b[1]) - num(p.a[1]), num(p.b[3]) - num(p.a[3])) > (p.actor ? 500 : 2400); if (far) p.a = null; const s = this.now(p), vis = !!p.b[0] && !r.gone; p.o.visible = vis; if (!vis) continue;
      if (p.actor) { const a = p.actor; a.pos.set(num(s[1]) / 50, num(s[2]) / 50, num(s[3]) / 50); a.ry = num(s[4]) / 100; a.s = cl(num(s[5]) / 200, .05, 6); const o = { gl: HANDS[p.b[7]], gr: HANDS[p.b[8]] }; let i = 9; for (const k of KEYS) if (typeof DEF[k] === 'number') o[k] = num(s[i++], 900) / 100; else { o[k] = [num(s[i], 900) / 100, num(s[i + 1], 900) / 100, num(s[i + 2], 900) / 100]; i += 3; } dye(a.u, p.b[i]); if (Array.isArray(p.b[i + 1])) o.w2 = p.b[i + 1].map(v => num(v, 900) / 100); a.cur = o; a.pose(o); a.setFace(String(p.b[6])); a.update(0, UP); continue; }
      if (p.flock) { const f = p.flock, n = cl(num(s[1]), 0, f.max); f.begin(); for (let i = 0; i < n; i++) { const j = 2 + i * 8; qa.set(num(s[j + 3]), num(s[j + 4]), num(s[j + 5]), num(s[j + 6])); if (qa.lengthSq() < 1) qa.set(0, 0, 0, 1); f.put(m4.compose(va.set(num(s[j]) / 50, num(s[j + 1]) / 50, num(s[j + 2]) / 50), qa.normalize(), vb.setScalar(num(s[j + 7], 1e4) / 100))); } f.end(); continue; }
      p.o.position.set(num(s[1]) / 100, num(s[2]) / 100, num(s[3]) / 100); if (p.a && p.a[4] * p.b[4] + p.a[5] * p.b[5] + p.a[6] * p.b[6] + p.a[7] * p.b[7] < 0) qb.set(num(p.b[4]), num(p.b[5]), num(p.b[6]), num(p.b[7])); else qb.set(num(s[4]), num(s[5]), num(s[6]), num(s[7])); if (qb.lengthSq() < 1) qb.set(0, 0, 0, 1); p.o.quaternion.copy(qb.normalize()); p.o.scale.set(num(s[8]) / 200, num(s[9]) / 200, num(s[10]) / 200); dye(p.o.u, p.b[11]);
    }
  }
  clear() { for (const id of [...this.roots.keys()]) this.drop(id); for (const H of this.marks.values()) H.off(); for (const t of this.trails.values()) t.end(); this.marks.clear(); this.trails.clear(); for (const g of this.geos.values()) g?.dispose?.(); this.geos.clear(); }
}
void lp; void cc;
