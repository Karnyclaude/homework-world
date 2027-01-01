// Player against player: 1v1 and 2v2. Everybody's own game decides what hits them and how much health they have; the host keeps the score.
// For a fair fight everybody is level 100, food does not count, and one rule turns the damage of every ability into a share of health: strong moves hurt more, but nobody falls in one blow
import { S } from './state.js';
import { G } from './gfx.js';
import { W, setMode } from './world.js';
import { V } from './shape.js';
import { I } from './input.js';
import { CAM, pickTarget } from './player.js';
import { HEROES, hero } from './heroes/index.js';
import { isOpen, there, fetchHero } from './roster.js';
import { SKINS, worn, picture } from './skins.js';
import { loadModel, MODELS, FACES } from './gfx.js';
import { room, ART } from './heroes/room.js';
import { REALM } from './heroes/realm.js';
import { num, wave, pillar, burst } from './fx.js';
import { sfx, music } from './audio.js';
import { Net, waiting, can } from './net.js';
import { Writer, Reader } from './mirror.js';
import { on as web, user as signed } from './google.js';
import { mine as myLine } from './rank.js';
import { admin } from './mail.js';
import { save, tt, on, emit, cl, damp, rnd, PI, set } from './util.js';
import { $, toast, show, shown } from './ui.js';
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
const TEAM = [{ th: 'ทีมฟ้า', en: 'Blue team', c: '#4fb7ff' }, { th: 'ทีมแดง', en: 'Red team', c: '#ff6b5e' }], WIN = 2, TIME = 99, PLACES = { art: ART, math: REALM }, tmp = V();
const pool = id => id === 'karnx' ? 'karn' : id; // the admin version fights as the normal one
const D = { at: 'home', mode: 1, net: null, seats: [null, null, null, null], won: [0, 0], msg: '', busy: false };
const myHero = () => { const id = pool(hero(save.hero).id); return isOpen(save.hero) ? id : 'pun'; }, mySkin = id => worn(id) || '';
const me = () => D.net ? D.seats[D.net.seat] : null, full = () => D.mode * 2, there2 = () => D.seats.filter(Boolean), side = t => D.seats.filter(q => q && q.team === t);
const nameOf = () => { let n = ''; try { n = myLine().name; } catch (e) { n = ''; } return String(n || save.nick || tt('ผู้เล่น', 'Player')).slice(0, 16); };
const lookOf = q => q.skin && SKINS[q.skin] ? SKINS[q.skin].model : hero(q.hero).model, face = q => { const h = hero(q.hero); return q.skin && SKINS[q.skin]?.pic ? SKINS[q.skin].pic : picture(h); };
// what somebody else says about themselves is only taken if it can be true
const sane = (q, seat) => { const id = HEROES.some(h => h.ready && h.id === q?.hero) ? pool(q.hero) : 'pun', skin = SKINS[q?.skin]?.hero === id ? q.skin : ''; return { seat, name: String(q?.name || '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').slice(0, 16) || tt('ผู้เล่น', 'Player'), hero: id, skin, team: q?.team === 1 ? 1 : 0 }; };

// ---- finding each other ----
const say = m => { D.msg = m; drawDuel(); };
const on_ = { join(s, name) { D.seats[s] = { ...sane({ name }, s), team: side(0).length > side(1).length ? 1 : 0, wait: true }; sfx('ding'); if (shown() !== 'duel') toast(tt(`${D.seats[s].name} เข้าห้องแล้ว! กลับไปที่ สู้กับผู้เล่น`, `${D.seats[s].name} joined your room! Go back to Player vs player`)); tellRoom(); }, msg: got, left(s) { const q = D.seats[s]; D.seats[s] = null; if (q) toast(tt(`${q.name} ออกไปแล้ว`, `${q.name} has left`)); if (S.duel) S.duel.gone(s, q); else if (D.at === 'load') { D.at = 'room'; } D.auto = 0; tellRoom(); }, lost(why) { const was = S.duel || D.at === 'load'; quit(); say(why === 'net' ? tt('ติดต่อฐานข้อมูลไม่ได้ เช็กเน็ตแล้วลองใหม่', 'Could not reach the database. Check your connection and try again.') : why === 'tired' ? tt('รอนานแล้วยังไม่มีใครมา ลองใหม่อีกทีนะ', 'Nobody came for a while. Try again later.') : tt('หลุดจากห้องแล้ว เจ้าของห้องออกไป หรือเน็ตขาด', 'Disconnected: the host left, or the connection broke.')); if (was) toast(D.msg); } };
const fail = e => { const r = /permission/i.test(String(e?.code || '')); quit(); say(r ? admin() ? 'rules' : tt('โหมดนี้จะเปิดเมื่อแอดมินเผยแพร่กฎใหม่ของฐานข้อมูลแล้ว', 'This mode opens as soon as the admin has published the new database rules.') : tt('เชื่อมต่อไม่ได้ เช็กเน็ตแล้วลองใหม่', 'Could not connect. Check your connection and try again.')); if (!r) console.warn(e); };
async function host(pub) { if (D.busy) return; D.busy = true; D.at = 'find'; say(''); try { D.net = new Net(on_); D.pub = pub; D.seats = [{ ...sane({ name: nameOf(), hero: myHero(), skin: mySkin(myHero()) }, 0), team: 0 }, null, null, null]; D.won = [0, 0]; const n = D.net; await n.open({ name: nameOf(), mode: D.mode, pub }, full()); if (D.net !== n) return; D.at = 'room'; D.msg = ''; } catch (e) { fail(e); } finally { D.busy = false; drawDuel(); } }
async function enter(code) { const n = D.net = new Net(on_); const ok = await n.enter(code, nameOf()); if (D.net !== n) return null; if (!ok) { n.close(); D.net = null; } return ok ? true : n.why || 'silent'; }
async function join(code) {
  code = code.toUpperCase().replace(/[^A-Z]/g, ''); if (D.busy) return; if (code.length !== 4) { say(tt('โค้ดห้องมีตัวอักษรอังกฤษ 4 ตัว', 'A room code has 4 letters.')); return; } D.busy = true; D.at = 'find'; say(tt('กำลังเข้าห้อง ', 'Joining room ') + code + '…');
  try { const { rooms } = await import('./google.js'), q = await rooms.get(code); if (D.at !== 'find') return; if (!q || Date.now() - q.at > 300000) { D.at = 'home'; say(tt('ไม่มีห้องนี้ ลองเช็กโค้ดอีกที', 'There is no such room. Check the code.')); return; } if (q.v !== 'p1') { D.at = 'home'; say(tt('เกมคนละเวอร์ชัน ให้ทั้งคู่รีเฟรชหน้าเกมก่อน', 'Different versions of the game. Both of you, please refresh the page.')); return; } if (!q.open) { D.at = 'home'; say(tt('ห้องนี้เต็มหรือกำลังสู้กันอยู่', 'This room is full or in the middle of a fight.')); return; } D.mode = q.mode === 2 ? 2 : 1; const r = await enter(code); if (r === null) return; if (r !== true) { D.at = 'home'; say(r === 'wall' ? WALL() : tt('เจ้าของห้องไม่ตอบ ลองใหม่อีกที', 'The host did not answer. Try again.')); } } catch (e) { fail(e); } finally { D.busy = false; drawDuel(); }
}
const WALL = () => tt('เน็ตสองฝั่งต่อถึงกันตรงๆ ไม่ได้ ลองใช้ Wi-Fi เดียวกัน หรือสลับเป็นเน็ตมือถือ', 'These two networks can’t reach each other directly. Try the same Wi-Fi, or switch one of you to mobile data.');
async function quick() {
  if (D.busy) return; D.busy = true; D.at = 'find'; D.skip ||= new Set(); say(tt('กำลังหาคู่…', 'Looking for players…'));
  try { const L = (await waiting(D.mode)).filter(r => !D.skip.has(r.code + r.host)).slice(0, 3); for (const r of L) { if (D.at !== 'find') return; const k = await enter(r.code); if (k === true || k === null) return; D.skip.add(r.code + r.host); } D.busy = false; if (D.at === 'find') await host(true); } catch (e) { fail(e); } finally { D.busy = false; drawDuel(); }
}
export function quit() { const n = D.net; D.net = null; D.at = 'home'; D.auto = 0; D.msg = ''; D.seats = [null, null, null, null]; D.won = [0, 0]; if (S.duel) S.duel.stop(); n?.close(); }
on('endduel', () => { if (D.net) quit(); });
// ---- the room. The host owns the list and sends it to everybody ----
const tellRoom = () => { if (!D.net?.host) return; if (D.at === 'room' && !D.net.closed && D.pub && !D.played && ready() && there2().length === full()) D.auto ||= Date.now() + 9000; else if (!ready()) D.auto = 0; D.net.say({ k: 'room', mode: D.mode, pub: D.pub ? 1 : 0, code: D.net.code, seats: D.seats, won: D.won, auto: D.auto ? D.auto - Date.now() : 0 }); drawDuel(); };
const ready = () => side(0).length > 0 && side(1).length > 0 && side(0).length <= D.mode && side(1).length <= D.mode && !there2().some(q => q.wait);
function pickFor(id) { const q = me(); if (!q || D.at !== 'room') return; q.hero = id; q.skin = mySkin(id); save.hero = Object.is(pool(save.hero), id) ? save.hero : id; tell(); }
const tell = () => { const q = me(); if (!q) return; if (D.net.host) tellRoom(); else { D.net.say({ k: 'i', q }, 0); drawDuel(); } };
function got(from, m) {
  const N = D.net; if (!N) return; if (N.host) {
    if (m.k === 'i') { const q = D.seats[from]; if (!q || D.at !== 'room') return; const t = side(m.q?.team === 1 ? 1 : 0).filter(x => x !== q).length < D.mode ? m.q?.team : q.team; D.seats[from] = { ...sane({ ...m.q, team: t }, from) }; tellRoom(); return; } if (m.k === 'ready') { S.duel ? 0 : 0; D.ok?.add(from); return; } if (m.k === 'down') { S.duel?.down(from); return; }
  } else if (from === 0) {
    if (m.k === 'room') { const first = N.seat < 0; D.mode = m.mode === 2 ? 2 : 1; D.pub = !!m.pub; D.auto = m.auto > 0 ? Date.now() + m.auto : 0; D.won = (Array.isArray(m.won) ? m.won : [0, 0]).map(v => v | 0); if (first && m.you === undefined) { N.say({ k: 'who' }, 0); } const old = me(); D.seats = [0, 1, 2, 3].map(i => m.seats?.[i] ? { ...sane(m.seats[i], i), wait: !!m.seats[i].wait } : null); void old; if (D.at === 'find') { D.at = 'room'; D.msg = ''; } drawDuel(); return; }
    if (m.k === 'you') { if (N.seat >= 0 || !(m.s > 0 && m.s < 4)) return; N.seat = m.s; D.at = 'room'; D.msg = ''; const id = myHero(); N.say({ k: 'i', q: { name: nameOf(), hero: id, skin: mySkin(id), team: m.team } }, 0); drawDuel(); return; }
    if (m.k === 'load') { D.seats = [0, 1, 2, 3].map(i => m.seats?.[i] ? sane(m.seats[i], i) : null); load(); return; } if (m.k === 'round') { S.duel?.round(m.n | 0, m.score || [0, 0]); return; } if (m.k === 'end') { S.duel?.ended(m.win, m.score || [0, 0], m.over, m.won); return; } if (m.k === 'gone') { const q = D.seats[m.s]; D.seats[m.s] = null; S.duel?.gone(m.s, q); return; }
  }
  if (m.k === 'who' && N.host) { N.say({ k: 'you', s: from, team: D.seats[from]?.team || 0 }, from); return; } if (D.R && D.R[from]) { const r = D.R[from]; if (m.k === 'geo') r.geo(m.id, m.d); else if (m.k === 'new') r.make(m.id, m.s); else if (m.k === 's') S.duel?.pic(from, m); else S.duel?.msg(from, m); } else if (m.k === 'geo' || m.k === 'new') (D.early ||= []).push([from, m]);
}
// ---- loading: every body, and a first picture of everybody, before the first round ----
async function load() {
  if (D.at === 'load' || S.duel) return; const N = D.net; D.at = 'load'; D.auto = 0; D.ok = new Set(); drawDuel(); const q = me(); if (!q) { quit(); return; } const need = there2().map(x => lookOf(x)).filter(k => !(MODELS[k] && FACES[k])); await Promise.all([...new Set(need)].map(k => loadModel(k, 1).catch(() => { }))); if (!there(q.hero)) await fetchHero(q.hero); if (D.net !== N || D.at !== 'load') return; if (!there(q.hero)) { quit(); say(tt('โหลดตัวละครไม่ได้ เช็กเน็ตแล้วลองใหม่', 'Could not load a character. Check your connection and try again.')); return; }
  S.duel = new Duel(); const early = D.early || []; D.early = null; for (const [f, m] of early) got(f, m);
}
const spot = q => { const L = side(q.team), i = L.indexOf(q), x = L.length > 1 ? (i ? 7 : -7) : 0, z = q.team ? -21 : 21; return { x, z, ry: q.team ? 0 : PI }; };

// ---- a fight ----
class Duel {
  constructor() {
    const N = this.net = D.net; this.q = me(); this.live = false; this.n = 0; this.score = [0, 0]; this.left = TIME; this.t = 0; this.acc = 0; this.out = new Map(); this.took = []; this.pulls = new Map(); this.healed = []; this.slowT = this.weakT = this.free = 0; this.dom = null; this.seenT = new Map(); D.R = {}; this.F = {}; this.wait = 0; this.born = performance.now();
    emit('duelring', { hero: this.q.hero, ...spot(this.q) }); if (D.won[0] + D.won[1] === 0 && !D.played) sfx('fanfare', { v: .4 }); D.played = 1;
    for (const q of there2()) if (q !== this.q) { const e = this.fighter(q); this.F[q.seat] = e; D.R[q.seat] = new Reader({ look: lookOf(q), body: a => { if (a) { e.m = a; a.pos.copy(e.pos); } } }); if (e.foe) S.enemies.push(e); }
    this.w = new Writer(m => N.say(m, -1, false), m => N.say(m)); S.tap = (...a) => this.w.tap(...a); I.on = false; this.hud(); drawDuel();
  }
  fighter(q) { const h = hero(q.hero), sp = spot(q), foe = q.team !== this.q.team, max = Math.round(h.hp(100)), tag = el('div', 'duelist' + (foe ? ' foe' : '')); tag.append(el('b', '', q.name), el('i')); tag.lastChild.append(el('u')); tag.style.setProperty('--c', foe ? '#ff6b5e' : '#7dffb0'); tag.style.opacity = 0; $('#allies').append(tag); return { net: 1, seat: q.seat, q, foe, tag, type: 'rival', T: { th: q.name, en: q.name, boss: 1, elite: 1, r: 1.2, hgt: 6.2, tough: 1, hp: 1, dmg: 1, xp: 0 }, m: { group: { visible: true }, u: {}, N: [] }, lvl: 100, r: 1.2, hgt: 6.2, max, max0: max, hp: max, pos: V(sp.x, 0, sp.z), vel: V(), ry: sp.ry, home: V(sp.x, 0, sp.z), st: 'move', t: 0, cd: 1, flash: 0, block: 0, stun: 0, dead: 0, born: 0, shield: 0, hasShield: false, combo: 0, seed: q.seat, ph: 0, ring: 0, n: V(0, 1, 0), g: 0, xp: 0, phase: 1, stage: 1, hop: 0, big: 1 }; }
  // ---- you hit somebody ----
  hit(e, dmg, o = {}) {
    if (!this.live || e.dead || !e.foe) return 0; if (e.safe) { const t = this.seenT.get(e.seat) || 0; if (S.t - t > .5) { this.seenT.set(e.seat, S.t); num(tmp.copy(e.pos).setY(e.pos.y + 6.5), tt('หลบ!', 'Dodged!'), 'block'); } return 0; }
    const m = Math.max(0, dmg / Math.max(1, S.me.atk0)); let p = o.exec ? 30 : Math.min(26, 2.5 * Math.sqrt(m)); if (this.weakT > 0) p *= .7; if (this.dom?.by === this.net.seat) p *= .6; if (!(p > .01)) return 0; const q = this.out.get(e.seat) || { p: 0, kb: 0, x: 0, z: 0 }; q.p += p; if ((o.kb || 0) >= q.kb) { q.kb = Math.min(14, o.kb || 0); const f = o.from || S.me.pos; q.x = f.x; q.z = f.z; } this.out.set(e.seat, q); const d = Math.max(1, Math.round(p / 100 * e.max)); e.flash = .16; S.combat = 5; emit('hit', e, d, o); num(tmp.copy(e.pos).setY(e.pos.y + 5.6), String(d), o.big || p > 9 ? 'big' : o.crit ? 'crit big' : p < 1 ? 'small' : ''); return d;
  }
  cc(e, k, t, v = .5) { if (!this.live || e.dead || e.safe || !e.foe) return false; const id = e.seat + k, was = this.seenT.get(id) || -9; if (S.t - was < (k === 'slow' ? .2 : .35)) return true; this.seenT.set(id, S.t); this.net.say({ k: 'cc', c: k, t: Math.round(t * 100) / 100, v }, e.seat); return true; }
  pull(e, x, z) { if (this.live && e.foe) this.pulls.set(e.seat, [Math.round(x * 10) / 10, Math.round(z * 10) / 10]); }
  // ---- somebody hits you ----
  msg(from, m) {
    const e = this.F[from], me = S.me; if (!e) return; if (m.k === 'dom') { if (m.on) this.scene(m.on); else if (this.dom && this.dom.by === from) this.scene(null); if (this.dom) this.dom.by = from; return; } if (!this.live || !e.foe || me.dead) return;
    if (m.k === 'h') { let p = cl(Number(m.p) || 0, 0, 32); const now = S.t; this.took = this.took.filter(q => now - q[0] < 3); const sum = this.took.reduce((a, q) => a + q[1], 0); p = Math.min(p, Math.max(.4, 36 - sum)); if (me.inv > 0 || me.act?.inv) return; const was = me.hp, ratio = cl(me.max / 3600, .88, 1.14), kb = cl(Number(m.kb) || 0, 0, 14); const soft = now - (this.stagT || -9) < .9; if (kb && !soft) this.stagT = now; me.hurt(p / 100 * me.max / ratio, { x: Number(m.x) || 0, y: 0, z: Number(m.z) || 0 }, { inv: 0, kb: soft ? 0 : kb }); if (me.hp < was) this.took.push([now, (was - me.hp) / me.max * 100]); this.by = from; return; }
    if (m.k === 'cc') { const t = cl(Number(m.t) || 0, 0, 8); if (m.c === 'slow') { this.slowT = Math.min(2.5, Math.max(this.slowT, t)); this.slowK = cl(Number(m.v) || .5, 0, .6); } else if (m.c === 'weak') this.weakT = Math.min(5, Math.max(this.weakT, t)); else if (m.c === 'stop' && t > .25 && S.t > this.free && !(me.inv > 0) && !me.act?.inv) { const T = Math.min(1.4, .35 + t * .35); this.free = S.t + T + 4; me.paralyze(T); } return; }
    if (m.k === 'pull') { const x = cl(Number(m.x) || 0, -60, 60), z = cl(Number(m.z) || 0, -60, 60), dx = x - me.pos.x, dz = z - me.pos.z, d = Math.hypot(dx, dz) || 1; if (me.inv > 0 || me.act?.inv || me.act?.free) return; const s = Math.min(22, d * 5); me.push.x = damp(me.push.x, dx / d * s, 12, .05); me.push.z = damp(me.push.z, dz / d * s, 12, .05); }
  }
  heal(n) { if (!this.live) return n >= S.me.max ? 0 : 0; const now = S.t; this.healed = this.healed.filter(q => now - q[0] < 12); const room = Math.max(0, 18 - this.healed.reduce((a, q) => a + q[1], 0)), p = Math.min(room, n / S.me.max * 100 * .3); if (p > 0) this.healed.push([now, p]); return p / 100 * S.me.max; }
  pace() { return this.slowT > 0 ? 1 - this.slowK : 1; }
  // ---- domains: everybody is taken into them, for a shorter time than against monsters ----
  domain(me, T) { if (!this.live || this.dom) return false; this.net.say({ k: 'dom', on: T.id }); this.scene(T.id); this.dom.by = this.net.seat; return true; }
  undomain() { if (!this.dom) { room.on = false; return; } if (this.dom.by === this.net.seat) this.net.say({ k: 'dom', on: 0 }); this.scene(null); }
  scene(id) {
    const T = PLACES[id]; if (id && !T || !!id === !!this.dom) return; const was = S.mine; S.mine = 0; if (T) { this.T = T; W.room = (this.built ||= {})[id] ||= T.build(); W.place = T; W.wall = 27; W.from = 'arena'; room.on = true; room.t = 0; this.dom = { id, t: 0, by: -1 }; setMode('room'); } else { const P = W.place; room.on = false; this.dom = null; P?.rest?.(); setMode('arena'); if (this.T) this.T.wipe(0); } S.mine = was; const p = S.me.pos; if (T) { p.x = cl(p.x, -26, 26); p.z = cl(p.z, -26, 26); } CAM.look.set(9e3, 0, 0);
  }
  // ---- 20 pictures a second go out ----
  pic(from, m) { const e = this.F[from]; if (!e) return; D.R[from].take(m, e.pos); if (Number.isFinite(m.hp)) { const hp = cl(m.hp, 0, 1) * e.max; e.hp = hp; } e.safe = !!m.safe; if (m.dead && !e.dead) { e.dead = .001; if (S.target === e) S.target = null; } else if (!m.dead && e.dead) e.dead = 0; if (from === 0 && Number.isFinite(m.left)) this.left = m.left; }
  out_() { for (const [s, q] of this.out) this.net.say({ k: 'h', p: Math.round(q.p * 100) / 100, kb: q.kb, x: Math.round(q.x * 10) / 10, z: Math.round(q.z * 10) / 10 }, s); this.out.clear(); for (const [s, [x, z]] of this.pulls) this.net.say({ k: 'pull', x, z }, s, false); this.pulls.clear(); const me = S.me; this.w.send(me.actor, { hp: Math.round(me.hp / me.max * 1000) / 1000, safe: me.inv > 0 || me.act?.inv || !this.live ? 1 : 0, dead: me.dead ? 1 : 0, ...(this.net.host ? { left: Math.round(this.left * 10) / 10 } : {}) }); }
  step(dt) {
    this.slowT = Math.max(0, this.slowT - dt); this.weakT = Math.max(0, this.weakT - dt); const me = S.me; if (this.dom) { this.dom.t += dt; if (this.dom.t > 14 && this.dom.by === this.net.seat && me.mode) { let m = me.mode; while (m && !/^(realm|art)$/.test(m.id)) m = m.prev; if (m) me.dropMode(m); if (this.dom) this.undomain(); } else if (this.dom.t > 17) this.scene(null); }
    if (me.dead && !this.told && this.live) { this.told = 1; if (this.net.host) this.down(0); else this.net.say({ k: 'down' }, 0); }
  }
  // where the camera looks: at yourself, or at a friend while you are out
  seen() { const me = S.me; if (!me.dead || me.dead < 1.6) return null; const f = Object.values(this.F).find(e => !e.foe && !e.dead) || null; if (!f) return null; this.eye ||= { pos: V(), state: 'ground', act: null, ry: 0 }; this.eye.pos.copy(f.pos); this.eye.ry = f.ry; return this.eye; }
  draw(dt, raw) {
    for (const s in this.F) { const e = this.F[s], r = D.R[s]; r.draw(raw); const b = r.body; if (b) { e.pos.copy(b.pos); e.ry = b.ry; if (e.flash > 0) { e.flash -= raw; b.u.over.value.set(1, .25, .2, .62 * cl(e.flash / .1)); } } if (e.dead) e.dead += raw; this.tag(e); }
    this.acc += raw; if (this.acc > .048) { this.acc = Math.min(.05, this.acc - .05); if (this.acc < 0) this.acc = 0; this.out_(); } this.host(raw); this.bars();
  }
  // ---- rounds ----
  host(raw) {
    if (!this.in && Object.values(D.R).every(r => r.ready())) { this.in = 1; if (this.net.host) D.ok.add(0); else this.net.say({ k: 'ready' }, 0); } const now = performance.now(); if (!this.n && now - this.born > 30000 && !this.net.host) { quit(); show('duel', true); say(tt('โหลดสนามไม่สำเร็จ ลองใหม่อีกที', 'The fight could not be loaded. Try again.')); return; }
    if (this.live) this.left = Math.max(0, this.left - raw); if (!this.net.host) return; if (!this.n) { const L = there2().map(q => q.seat); if (L.every(s => D.ok.has(s))) this.next(); else if (now - this.born > 25000) { for (const s of L) if (!D.ok.has(s)) { if (s === 0) { quit(); show('duel', true); return; } this.net.kick(s); const q = D.seats[s]; D.seats[s] = null; this.gone(s, q); } } return; }
    if (this.live && this.left <= 0) { const v = [0, 1].map(t => this.sum(t)); this.finish(Math.abs(v[0] - v[1]) < .005 ? -1 : v[0] > v[1] ? 0 : 1); }
  }
  sum(t) { const L = side(t); return L.reduce((a, q) => a + (q === this.q ? cl(S.me.hp / S.me.max) : (this.F[q.seat]?.dead ? 0 : (this.F[q.seat]?.hp || 0) / (this.F[q.seat]?.max || 1))), 0) / Math.max(1, L.length); }
  next() { clearTimeout(this.nt); const m = { k: 'round', n: this.n + 1, score: this.score }; this.net.say(m); this.round(m.n, m.score); }
  round(n, score) {
    this.n = n; this.score = score; this.left = TIME; this.live = false; this.told = 0; this.outs = new Set(); this.took = []; this.healed = []; this.slowT = this.weakT = this.free = 0; this.out.clear(); if (this.dom) this.scene(null); emit('duelround', spot(this.q)); for (const s in this.F) { const e = this.F[s]; e.dead = 0; e.hp = e.max; e.burn = null; } S.target = Object.values(this.F).find(e => e.foe) || null; I.on = false; $('#duelmenu').hidden = true; emit('duellock'); let i = 3; clearInterval(this.ct); const big = (a, b) => { $('#duelsay').replaceChildren(el('b', '', a), el('span', '', b || '')); $('#duelsay').className = 'on'; };
    const tick = () => { if (S.duel !== this) { clearInterval(this.ct); return; } if (i > 0) { big(String(i), tt(`ยกที่ ${n}`, `Round ${n}`)); sfx('beep', { v: .5 }); i--; return; } clearInterval(this.ct); big(tt('สู้!', 'Fight!')); sfx('fanfare', { v: .35, r: 1.2 }); setTimeout(() => { if (S.duel === this && this.live) $('#duelsay').className = ''; }, 800); this.live = true; I.on = $('#duelmenu').hidden; if (I.on) emit('duellock'); }; tick(); this.ct = setInterval(tick, 900);
  }
  down(s) { if (!this.net.host || !this.live) return; this.outs.add(s); for (const t of [0, 1]) if (side(t).length && side(t).every(q => this.outs.has(q.seat))) { this.finish(1 - t); return; } }
  finish(win) { if (!this.live) return; if (win >= 0) this.score = this.score.map((v, i) => v + (i === win ? 1 : 0)); const over = this.score.some(v => v >= WIN) || this.n >= 7; if (over) { const w = this.score[0] === this.score[1] ? -1 : this.score[0] > this.score[1] ? 0 : 1; if (w >= 0) D.won = D.won.map((v, i) => v + (i === w ? 1 : 0)); } const m = { k: 'end', win, score: this.score, over: over ? 1 : 0, won: D.won }; this.net.say(m); this.ended(win, this.score, over, D.won); if (over) this.nt = setTimeout(() => { if (S.duel === this) this.home(); }, 5200); else this.nt = setTimeout(() => { if (S.duel === this) this.next(); }, 3400); }
  ended(win, score, over, won) {
    this.live = false; this.score = score; if (won) D.won = won; const mine = this.q.team, good = over ? score[mine] > score[1 - mine] : win === mine, tie = over ? score[0] === score[1] : win < 0; $('#duelsay').replaceChildren(el('b', good ? 'good' : tie ? '' : 'bad', over ? tie ? tt('เสมอ', 'Draw') : good ? tt('ชนะ!', 'You win!') : tt('แพ้แล้ว', 'You lose') : tie ? tt('ยกนี้เสมอ', 'Round drawn') : good ? tt('ชนะยกนี้!', 'Round won!') : tt('แพ้ยกนี้', 'Round lost')), el('span', '', `${score[mine]} : ${score[1 - mine]}`)); $('#duelsay').className = 'on'; sfx(good ? 'fanfare' : 'sadhorn', { v: .5 }); if (good && !S.me.dead) { S.me.pose = null; pillar(S.me.pos, 3, 18, '#ffd23f', .9); burst(tmp.copy(S.me.pos).setY(S.me.pos.y + 4), 24, { shape: 'star', colors: ['#ffd23f', '#ffffff', TEAM[mine].c], size: 1, speed: 13, life: .9 }); wave(S.me.pos, 9, '#ffd23f', .6); }
    if (over && !this.net.host) this.nt = setTimeout(() => { if (S.duel === this) this.home(); }, 5200);
  }
  gone(s, q) { const e = this.F[s]; if (e) { e.tag.remove(); e.gone = true; const i = S.enemies.indexOf(e); if (i >= 0) S.enemies.splice(i, 1); if (S.target === e) S.target = null; delete this.F[s]; } D.R[s]?.clear(); delete D.R[s]; if (this.dom?.by === s) this.scene(null); if (!this.net.host) return; this.net.say({ k: 'gone', s }); this.outs?.add(s); if (q && !side(q.team).length) { clearTimeout(this.nt); this.live = true; this.score[1 - q.team] = WIN - 1; this.finish(1 - q.team); } else if (this.live) this.down(s); }
  // back to the room, where everybody can go again
  home() { this.stop(); if (D.net) { D.at = 'room'; D.auto = 0; if (D.net.host) { D.net.closed = false; D.net.tell(); tellRoom(); } drawDuel(); } show('duel', true); }
  stop() { if (S.duel !== this) return; clearInterval(this.ct); clearTimeout(this.nt); if (this.dom) this.scene(null); this.live = false; S.me.stopAct(); S.me.clear(); S.tap = null; S.duel = null; room.on = false; for (const s in this.F) this.F[s].tag.remove(); for (const s in D.R) D.R[s].clear(); D.R = null; S.enemies.length = 0; S.target = null; for (const k in this.built || {}) { G.scene.remove(this.built[k]); } W.room = null; $('#duelhud').hidden = true; $('#duelsay').className = ''; $('#duelmenu').hidden = true; emit('duelout'); emit('account'); show('duel', true); }
  // ---- what you see on top ----
  hud() { const o = $('#duelhud'); o.hidden = false; this.B = {}; for (const t of [0, 1]) { const mine = t === this.q.team, b = $(mine ? '#duel-us' : '#duel-them'); b.replaceChildren(...side(t).filter(q => q !== this.q).map(q => { const p = el('p'), i = el('i', 'face'), d = el('div'), bar = el('u'); i.style.backgroundImage = `url(${picture(hero(q.hero))})`; i.style.setProperty('--c', TEAM[t].c); bar.append(el('s')); d.append(el('b', '', q.name), bar); p.append(i, d); this.B[q.seat] = [p, bar.firstChild, -1]; return p; })); b.style.setProperty('--c', TEAM[t].c); } $('#duelsay').replaceChildren(el('b', 'small', tt('กำลังเตรียมสนาม…', 'Getting ready…'))); $('#duelsay').className = 'on'; }
  bars() { for (const s in this.B) { const q = this.B[s], e = this.F[s], own = +s === this.net.seat, k = own ? cl(S.me.hp / S.me.max) : e ? e.dead ? 0 : cl(e.hp / e.max) : 0, v = Math.round(k * 200); if (q[2] === v) continue; q[2] = v; q[1].style.transform = `scaleX(${v / 200})`; q[0].classList.toggle('out', v <= 0); } const mine = this.q.team, t = `${Math.ceil(this.left)}|${this.score[mine]}|${this.score[1 - mine]}`; if (t !== this.ht) { this.ht = t; $('#dueltime').textContent = Math.ceil(this.left); $('#duelscore').textContent = `${this.score[mine]} : ${this.score[1 - mine]}`; $('#dueltime').classList.toggle('low', this.live && this.left < 11); } }
  tag(e) { const c = tmp.set(e.pos.x, e.pos.y + 7.2, e.pos.z).project(G.cam), s = e.tag.style; if (c.z > 1 || Math.abs(c.x) > 1.05 || Math.abs(c.y) > 1.05 || e.dead) { s.opacity = 0; return; } s.opacity = 1; s.transform = `translate(${((c.x * .5 + .5) * G.w).toFixed(1)}px,${((.5 - c.y * .5) * G.h).toFixed(1)}px) translate(-50%,-100%)`; const k = cl(e.hp / e.max).toFixed(2); if (e.tk !== k) { e.tk = k; e.tag.lastChild.firstChild.style.transform = `scaleX(${k})`; } }
  // the fight goes on behind this: nobody can stop it for the others
  menu(soft) { const o = $('#duelmenu'), open = o.hidden; if (soft && !open) return; o.hidden = !open; I.on = !open && this.live; if (open) { if (document.pointerLockElement) document.exitPointerLock(); } else emit('duellock'); }
}

// ---- the screen in the menu ----
export function drawDuel() {
  const o = $('#duel-body'); if (!o || shown() !== 'duel') return; const L = [], btn = (id, text, f, c) => { const b = el('button', c || '', text); b.type = 'button'; b.id = id; b.onclick = () => { sfx('turn', { v: .5 }); f(); }; return b; }, note = D.msg && D.msg !== 'rules' ? el('p', 'duelmsg', D.msg) : null; if (note) note.setAttribute('role', 'status'); const keep = $('#duel-code')?.value || '', focus = document.activeElement?.id;
  if (!can()) L.push(el('p', 'duelmsg', tt('เบราว์เซอร์นี้ต่อกับผู้เล่นคนอื่นไม่ได้ ลองใช้ Chrome หรือ Safari', 'This browser can’t connect to other players. Try Chrome or Safari.'))); else if (!web() || !signed()) { L.push(el('p', 'duelmsg', web() ? tt('ล็อกอินด้วย Google ก่อน แล้วมาสู้กับผู้เล่นคนอื่นได้เลย', 'Sign in with Google first, then fight other players.') : tt('ต้องต่ออินเทอร์เน็ตและเล่นบนเว็บไซต์ของเกม', 'You need an internet connection and the game’s own website for this.'))); if (web()) L.push(btn('duel-sign', tt('ไปล็อกอิน', 'Sign in'), () => show('account'), 'big')); }
  else if (D.at === 'home') {
    if (D.msg === 'rules') { const p = el('p', 'duelmsg', tt('ต้องเผยแพร่กฎใหม่ของฐานข้อมูลก่อน (เธอเป็นแอดมิน กดปุ่มนี้ได้เลย)', 'The new database rules have to be published first. You are the admin, so this button takes you there.')); const a = el('a', 'duellink', tt('เปิดหน้าตั้งค่า', 'Open the setup page')); a.href = 'setup/#' + (signed()?.uid || ''); a.target = '_blank'; a.rel = 'noopener'; L.push(p, a); } else if (note) L.push(note);
    const row = el('div', 'duelmodes'); for (const m of [1, 2]) { const b = btn('duel-m' + m, '', () => { D.mode = m; D.msg = ''; drawDuel(); }); b.append(el('b', '', m + ' v ' + m), el('small', '', m === 1 ? tt('ตัวต่อตัว', 'One on one') : tt('ทีมละ 2 คน', 'Teams of two'))); b.setAttribute('aria-pressed', D.mode === m); row.append(b); } L.push(row, btn('duel-quick', tt('หาคู่เลย', 'Quick match'), quick, 'big'));
    const f = el('form', 'duelcode'), i = el('input'); i.id = 'duel-code'; i.maxLength = 4; i.autocomplete = 'off'; i.spellcheck = false; i.placeholder = 'ABCD'; i.value = keep; i.setAttribute('aria-label', tt('โค้ดห้องของเพื่อน', 'Room code of a friend')); i.oninput = () => { i.value = i.value.toUpperCase().replace(/[^A-Z]/g, ''); }; const g = el('button', '', tt('เข้าห้อง', 'Join')); g.id = 'duel-join'; f.append(i, g); f.onsubmit = e => { e.preventDefault(); sfx('turn', { v: .5 }); i.blur(); join(i.value); }; L.push(el('h3', '', tt('เล่นกับเพื่อน', 'Play with friends')), btn('duel-make', tt('สร้างห้อง แล้วส่งโค้ดให้เพื่อน', 'Create a room and share its code'), () => host(false)), f);
    L.push(el('p', 'duelinfo', tt('ทุกคนเลเวล 100 เท่ากัน ชนะ 2 ยกก่อนเป็นผู้ชนะ ไม่มีผลกับเซฟ ผู้เล่นในห้องเดียวกันต่อถึงกันโดยตรง จึงเห็นที่อยู่เน็ต (IP) ของกันได้', 'Everybody is level 100. First to win 2 rounds wins. Nothing here changes your save. Players in a room are connected directly, so they can technically see each other’s internet address (IP).')));
  } else if (D.at === 'find') L.push(el('div', 'duelspin'), el('p', 'duelmsg', D.msg || tt('กำลังเตรียมห้อง…', 'Getting the room ready…')), btn('duel-stop', tt('ยกเลิก', 'Cancel'), () => { quit(); D.busy = false; drawDuel(); }));
  else if (D.at === 'load') L.push(el('div', 'duelspin'), el('p', 'duelmsg', tt('กำลังเตรียมสนาม…', 'Loading the fight…')));
  else {
    const q = me(), N = D.net, hostin = N.host; const head = el('div', 'duelroom'); head.append(el('b', '', D.mode + ' v ' + D.mode)); if (D.pub) head.append(el('span', '', there2().length < full() ? tt('กำลังรอผู้เล่น…', 'Waiting for players…') : tt('ครบแล้ว!', 'Everybody is here!'))); else { const c = btn('duel-copy', tt('โค้ดห้อง ', 'Room code ') + N.code, async () => { try { await navigator.clipboard.writeText(N.code); toast(tt('ก็อปโค้ดแล้ว', 'Code copied')); } catch (e) { toast(N.code); } }); head.append(c); } if (D.won[0] + D.won[1]) head.append(el('span', '', tt('ชนะ ', 'Wins ') + `${D.won[0]} : ${D.won[1]}`)); L.push(head); if (note) L.push(note);
    const two = el('div', 'duelteams'); for (const t of [0, 1]) { const b = el('div', 'duelteam'); b.style.setProperty('--c', TEAM[t].c); b.append(el('h3', '', tt(TEAM[t].th, TEAM[t].en))); const S_ = side(t); for (let i = 0; i < D.mode; i++) { const x = S_[i], p = el('p', x ? '' : 'free'), f = el('i', 'face'); if (x) { f.style.backgroundImage = `url(${picture(hero(x.hero))})`; f.style.backgroundColor = hero(x.hero).color; const d = el('div'); d.append(el('b', '', x.name + (x === q ? tt(' (ฉัน)', ' (you)') : '')), el('small', '', tt(hero(x.hero).name.th, hero(x.hero).name.en))); p.append(f, d); } else { p.append(f, el('div', '', tt('ว่าง', 'Free'))); } b.append(p); } if (q && q.team !== t && S_.length < D.mode) b.append(btn('duel-t' + t, tt('ย้ายมาทีมนี้', 'Join this team'), () => { q.team = t; tell(); })); two.append(b); } L.push(two);
    const H = el('div'); H.id = 'duelpick'; for (const h of HEROES) { if (!h.ready || h.id === 'karnx' || !isOpen(h.id) && !(h.id === 'karn' && isOpen('karnx'))) continue; const b = el('button', 'face'); b.type = 'button'; b.id = 'dp-' + h.id; b.style.setProperty('--c', h.color); b.style.backgroundImage = `url(${picture(h)})`; b.setAttribute('aria-pressed', q?.hero === h.id); b.setAttribute('aria-label', tt(h.name.th, h.name.en)); b.title = tt(h.name.th, h.name.en); b.onclick = () => { sfx('turn', { v: .5 }); pickFor(h.id); }; H.append(b); } L.push(el('h3', '', tt('ตัวละครของฉัน', 'My character')), H);
    const go = el('div', 'duelgo'); go.append(btn('duel-leave', tt('ออกจากห้อง', 'Leave'), () => { quit(); drawDuel(); })); if (hostin) { const b = btn('duel-start', tt('เริ่มสู้', 'Start'), start, 'big'); b.disabled = !ready(); go.append(b); } else go.append(el('p', 'duelinfo', tt('เจ้าของห้องเป็นคนกดเริ่ม', 'The host starts the fight'))); L.push(go); if (D.auto) { const p = el('p', 'duelmsg'); p.id = 'duel-auto'; L.push(p); }
  }
  const sc = $('#duelpick')?.scrollLeft || 0; o.replaceChildren(...L); if ($('#duelpick')) $('#duelpick').scrollLeft = sc; if (focus && focus !== document.activeElement?.id) document.getElementById(focus)?.focus({ preventScroll: true }); count();
}
function start() { if (!D.net?.host || !ready() || D.at !== 'room') return; D.auto = 0; D.net.closed = true; D.net.tell(); D.net.say({ k: 'load', seats: D.seats }); load(); }
function count() { const p = $('#duel-auto'); if (!D.auto) return; const s = Math.ceil((D.auto - Date.now()) / 1000); if (p) p.textContent = tt(`เริ่มใน ${Math.max(0, s)} วินาที`, `Starting in ${Math.max(0, s)} s`); if (s <= 0) { D.auto = 0; if (D.net?.host) start(); } } setInterval(count, 400);
export function initDuel() {
  $('#duel-on').onclick = () => S.duel?.menu(); $('#duel-out').onclick = () => { quit(); }; on('account', () => drawDuel()); on('cloud', () => drawDuel()); addEventListener('pagehide', () => { if (D.net) D.net.close(true); });
  // leaving the screen does not leave the room: a mark in the menu leads back
  on('showduel', drawDuel);
}
export const duelState = D;
void pickTarget; void rnd; void set; void music; void emit;
