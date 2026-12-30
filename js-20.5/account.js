// Player accounts. Three ways to keep progress:
//  1. accounts in this browser: a name and, if wanted, a 4-digit PIN; every account has its own save
//  2. the online save: with a Google account on the game's own website (google.js), or in the store of the page for the signed-in Claude user
//  3. a save code that can be typed in on another device
import { ORDER, COOKS, FOES, MAXN } from './goods.js';
import * as G from './google.js';
import { save, store, acc, storeAcc, openSlot, peek, dropSlot, played, emit, on, guess, MAXLV, made, blank, newSeason, season, swap } from './util.js';

// ---- accounts in this browser ----
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const salt = () => hex(crypto.getRandomValues(new Uint8Array(8)));
async function lock(pin, s) { const t = new TextEncoder().encode(s + ':' + pin); if (crypto.subtle) return hex(await crypto.subtle.digest('SHA-256', t)); let h = 2166136261; for (let i = 0; i < 4000; i++) for (const c of t) h = Math.imul(h ^ c, 16777619) >>> 0; return h.toString(16); }
export const current = () => acc.list.find(q => q.id === acc.cur) || null;
// the admin: this name belongs to the owner of the game. It only counts together with the owner's own Claude login, and nobody else can take it
export const BOSS = 'Karnyparama', who = { owner: false }; const plainName = n => String(n).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), taken = n => plainName(n) === plainName(BOSS);
export const isBoss = (q = current()) => !!q && (q.cloud ? who.owner : taken(q.name));
export async function askOwner() { if (!window.claude?.use) return; try { const u = window.claude?.use ? await claude.use('user') : null; who.owner = !!u && await u.isOwner() === true; } catch (e) { who.owner = false; } if (who.owner) emit('owner'); }
export const clean = n => n.replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
// the progress made without an account moves into the first account that is created
export async function create(name, pin) {
  name = clean(name); if (!name) return 'name'; if (taken(name) && !who.owner) return 'boss'; if (acc.list.some(q => q.name.toLowerCase() === name.toLowerCase())) return 'taken'; if (pin && !/^\d{4}$/.test(pin)) return 'pin'; if (acc.list.length > 11) return 'full';
  store(); const id = hex(crypto.getRandomValues(new Uint8Array(4))), q = { id, name, hero: save.hero, lv: 0 }; if (pin) { q.s = salt(); q.pin = await lock(pin, q.s); } const guest = !acc.cur && played(save) ? { ...save } : null; acc.list.push(q); openSlot(id, guest || undefined); if (guest) dropSlot(''); store(); if (!storeAcc()) { acc.list.pop(); acc.cur = ''; return 'store'; } emit('account'); return 'ok';
}
const tries = {}; export async function signIn(id, pin) {
  const q = acc.list.find(q => q.id === id); if (!q) return 'gone'; if (q.pin) { const t = tries[id] || (tries[id] = { n: 0, at: 0 }); if (Date.now() < t.at) return 'wait'; if (await lock(pin || '', q.s) !== q.pin) { if (++t.n % 5 === 0) t.at = Date.now() + 30000; return 'wrong'; } t.n = 0; }
  store(); openSlot(id); emit('account'); return 'ok';
}
export async function signOut() { store(); const g = cloud.via === 'google' && isCloud(); if (g && cloud.state === 'ready' && !cloud.newer && !same(save, cloud.remote)) dirty = true; const last = flush(); openSlot(''); emit('account'); if (g) { await last; await leave(); } }
async function leave() { try { await G.signOut(); } catch (e) { /* the next sign-in asks again anyway */ } cloud.remote = cloud.newer = null; cloud.me = cloud.mail = ''; seen.clear(); if (who.owner) { who.owner = false; emit('owner'); } setState('login'); }
export function remove(id) { const i = acc.list.findIndex(q => q.id === id); if (i < 0) return; acc.list.splice(i, 1); if (acc.cur === id) { openSlot(''); dropSlot(id); emit('account'); } else { dropSlot(id); storeAcc(); } }

// ---- save code: the whole progress in 78 letters and digits, with a checksum. Older codes (26: before the skins, 46: before the /12 characters, 55: before Dessert Island) still work ----
const AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', HERO = ['pun', 'paen', 'prize', 'jai', 'yong', 'thun', 'ari', 'xinn', 'nn', 'krit'], TK = ['yong', 'thun', 'ari', 'xinn', 'nn'], /* never change the order */ TK2 = ['krit'], /* new characters go at the end of this one */ SK = [['cat', 'paen'], ['wemmbu', 'pun'], ['hair', 'prize']], /* new skins go at the end of this one */ SK2 = [['wedding', 'nn'], ['suit', 'thun'], ['sport', 'jai']], WAY = ['school', 'meadow', 'forest', 'beach', 'peak', 'lab', 'hall'];
const DAY0 = Math.floor(Date.UTC(2026, 0, 1) / 60000), DAYS0 = Math.floor(Date.UTC(2026, 0, 1) / 864e5); const crc = b => { let c = 0x2a5; for (const x of b) { const k = (c >> 13 & 1) ^ x; c = c << 1 & 0x3fff; if (k) c ^= 0x1a2b & 0x3fff; } return c; };
const crc16 = b => { let c = 0xffff; for (const x of b) { const k = (c >> 15 & 1) ^ x; c = c << 1 & 0xffff; if (k) c ^= 0x1021; } return c; };
const mask = (a, n) => { const o = Array(n).fill(0); for (const i of a) if (i >= 0 && i < n) o[i] = 1; return o; };
const SIDES = ['tem', 'kee', 'ploen', 'peem', 'great', 'dylan', 'kit', 'pudh', 'alex', 'manta', 'chub', 'khrok', 'bua', 'sai', 'captain', 'elder'], SIDES2 = ['laong', 'namo', 'karn']; WAY.push('sweet', 'farm', 'cram', 'dna'); // new jobs go at the end of SIDES2
// From version 5 on the code has no fixed length: after the first 374 bits come lists that say how long they are, so a list can grow later.
// A number is written in groups of 3 bits, and 0 takes one bit only
const num = (b, v) => { v = Math.max(0, Math.min(4095, Math.round(v) || 0)); if (!v) { b.push(0); return; } b.push(1); do { b.push(v >> 2 & 1, v >> 1 & 1, v & 1); v >>= 3; b.push(v ? 1 : 0); } while (v); };
function more(b, s) {
  const put = (v, n) => { for (let i = n - 1; i >= 0; i--) b.push(v >> i & 1); }; put(ORDER.length, 7); for (const k of ORDER) { const n = s.bag?.[k] || 0; num(b, n); if (!n) b.push(s.seen?.[k] ? 1 : 0); } put(ORDER.indexOf(s.meal) + 1, 7);
  put(COOKS.length, 5); for (const k of COOKS) { const c = s.cook?.[k]; num(b, c?.[0]); if (c?.[0]) { num(b, c[1]); b.push(s.claim?.[k] ? 1 : 0); } } b.push(s.claim?.chef ? 1 : 0); put(FOES.length, 5); for (const k of FOES) { const n = s.beat?.[k] || 0; num(b, n); if (n) put(Math.min(3, s.claim?.[k] || 0), 2); } put(SIDES2.length, 5); for (const k of SIDES2) put(Math.min(15, s.side?.[k] || 0), 4);
  put(3, 3); put(SK2.length, 5); for (const [k, h] of SK2) { num(b, s.skins?.[k]); b.push(s.wear?.[h] === k ? 1 : 0); } put(s.lv, 9); put(Math.min(2 ** 18 - 1, s.xp), 18); put(Math.min(2 ** 24 - 1, Math.round((s.secs || 0) / 10)), 24); put(Math.min(2 ** 27 - 1, Math.round(s.earned || 0)), 27); put(TK2.length, 5); for (const k of TK2) { num(b, s.tickets?.[k]); b.push(s.heroes?.[k] ? 1 : 0); } put(Math.min(1023, s.pity || 0), 10); b.push(...mask(s.chests.map(i => i - 32), 24), ...mask(s.pencils.map(i => i - 40), 24)); for (const k of ['john', 'boy', 'wit']) num(b, s.bosses?.[k]); put(Math.min(255, Math.floor((s.coins || 0) / 2 ** 20)), 8); put(Math.min(4095, Math.floor((s.kills || 0) / 4096)), 12); while ((b.length + 16) % 5) b.push(0); // level 100, the second skin gacha, time played (in 10 seconds) and coins earned; the limited characters and the summons without luck; from kind 3 on: level 500, the chests and pencils of the later islands, how often each boss lost, and what is left over of the coins and the monsters
}
function rest(get, s, left) {
  const num = () => { if (!get(1)) return 0; let v = 0, i = 0, m; do { v += get(3) << i; i += 3; m = get(1); } while (m && i < 15); return v; }; s.bag = {}; s.seen = {}; s.cook = {}; s.beat = {}; s.claim = {};
  for (let i = 0, n = get(7); i < n; i++) { const v = num(), k = ORDER[i], q = v || get(1); if (!k) continue; if (v) s.bag[k] = Math.min(MAXN, v); if (q) s.seen[k] = 1; } s.meal = ORDER[get(7) - 1] || ''; for (let i = 0, n = get(5); i < n; i++) { const v = num(), k = COOKS[i]; if (v) { const p = num(), c = get(1); if (k) { s.cook[k] = [v, p]; if (c) s.claim[k] = 1; } } } if (get(1)) s.claim.chef = 1;
  for (let i = 0, n = get(5); i < n; i++) { const v = num(), k = FOES[i]; if (v) { const c = get(2); if (k) { s.beat[k] = v; if (c) s.claim[k] = c; } } } for (let i = 0, n = get(5); i < n; i++) { const v = get(4), k = SIDES2[i]; if (v && k) s.side[k] = v; }
  if (left() < 80) return; const k = get(3); if (!k) return; for (let i = 0, n = get(5); i < n; i++) { const v = num(), on = get(1), k = SK2[i]; if (!k || !v) continue; s.skins[k[0]] = Math.min(999, v); if (on) s.wear[k[1]] = k[0]; } s.lv = Math.min(MAXLV, get(k > 2 ? 9 : 7)); s.xp = get(k > 2 ? 18 : 14); s.secs = get(24) * 10; s.earned = get(27); if (k < 2) return; for (let i = 0, n = get(5); i < n; i++) { const v = num(), on = get(1), k = TK2[i]; if (!k) continue; if (v) s.tickets[k] = Math.min(999, v); if (on) s.heroes[k] = 1; } s.pity = Math.min(999, get(10)); if (k < 3) return; // codes from before this end here
  for (const [q, o] of [['chests', 32], ['pencils', 40]]) for (let i = 0; i < 24; i++) if (get(1)) s[q].push(o + i); for (const k of ['john', 'boy', 'wit']) { const n = num(); if (n) s.bosses[k] = n; } s.coins += get(8) * 2 ** 20; s.kills += get(12) * 4096;
}
export function toCode(s = save) {
  const b = [], put = (v, n) => { v = Math.max(0, Math.min(2 ** n - 1, Math.round(v) || 0)); for (let i = n - 1; i >= 0; i--) b.push(Math.floor(v / 2 ** i) % 2); }; put(5, 3); put(Math.max(0, HERO.indexOf(s.hero)), 4); put(s.lv, 6); put(s.xp, 12); put(s.quest, 6); put(s.qn, 6); b.push(...mask(s.chests, 32), ...mask(s.pencils, 40), ...Array.from({ length: 12 }, (_, i) => s.way.includes(WAY[i]) ? 1 : 0)); put(s.bosses.boy || 0, 4); put(s.bosses.wit || 0, 4); put((s.kills || 0) % 4096, 12); put(s.intro ? 1 : 0, 1);
  put((s.coins || 0) % 2 ** 20, 20); for (const [k] of SK) put(Math.min(127, s.skins?.[k] || 0), 7); for (const [k, h] of SK) put(s.wear?.[h] === k ? 1 : 0, 1); { const p = /^[0-9A-Z]{6}$/.test(s.pid || '') ? s.pid : '000000'; for (const c of p) put(AB.indexOf(c), 5); } put((s.upto || 0) / 60000 - DAY0, 24); for (const k of TK) put(Math.min(127, s.tickets?.[k] || 0), 7); for (const k of TK) put(s.heroes?.[k] ? 1 : 0, 1); // coins, skins, what is worn, the mail address, up to when the letters are open, tickets, characters
  for (const k of SIDES) put(s.side?.[k] || 0, 4); const d = s.day; put(d ? d.d - DAYS0 : 0, 14); for (let i = 0; i < 3; i++) put(d?.p?.[i] || 0, 4); put(d?.got || 0, 4); while (b.length < 374) b.push(0); more(b, s); put(crc16(b), 16); // jobs for friends, today's homework
  let o = ''; for (let i = 0; i < b.length; i += 5) o += AB[b.slice(i, i + 5).reduce((a, x) => a * 2 + x, 0)]; return o.match(/.{1,6}/g).join('-');
}
export function fromCode(t) {
  t = t.toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V'); const ver = { 26: 1, 46: 2, 55: 3, 78: 4 }[t.length] || (t.length > 90 ? 5 : 0); if (!ver) return null; const b = [], v2 = ver > 1, v4 = ver > 3, N = [0, 116, 214, 259, 374][ver] || t.length * 5 - 16; for (const c of t) { const v = AB.indexOf(c); if (v < 0) return null; for (let i = 4; i >= 0; i--) b.push(v >> i & 1); }
  let p = 0; const get = n => { let v = 0; for (let i = 0; i < n; i++) v = v * 2 + b[p++]; return v; }, bits = n => { const o = []; for (let i = 0; i < n; i++) if (b[p++]) o.push(i); return o; }; if ((v2 ? crc16 : crc)(b.slice(0, N)) !== b.slice(N).reduce((a, x) => a * 2 + x, 0)) return null; if (get(3) !== ver) return null;
  const s = { v: 1, hero: HERO[get(ver > 2 ? 4 : 2)] || 'pun', lv: Math.min(60, get(6)), xp: get(12), quest: get(v4 ? 6 : 4), qn: get(v4 ? 6 : 4), chests: bits(v4 ? 32 : 24), pencils: bits(v4 ? 40 : 32), way: bits(v4 ? 12 : 8).map(i => WAY[i]).filter(Boolean), bosses: {}, kills: 0, intro: false, pos: null, time: .32 }; const x = get(4), y = get(4); if (x) s.bosses.boy = x; if (y) s.bosses.wit = y; s.kills = get(12); s.intro = !!get(1); if (!s.way.length) s.way = ['school']; if (s.intro) s.tips = ['move', 'atk', 's1', 'talk', 'map', 'fly', 'dash'];
  if (v2) { s.coins = get(20); s.skins = {}; s.wear = {}; for (const [k] of SK) { const n = get(7); if (n) s.skins[k] = n; } for (const [k, h] of SK) if (get(1) && s.skins[k]) s.wear[h] = k; let p = ''; for (let i = 0; i < 6; i++) p += AB[get(5)]; if (p !== '000000') s.pid = p; const u = get(24); if (u) s.upto = (u + DAY0) * 60000 + 59999; } if (ver > 2) { s.tickets = {}; s.heroes = {}; for (const k of TK) { const n = get(7); if (n) s.tickets[k] = n; } for (const k of TK) if (get(1)) s.heroes[k] = 1; if (TK.includes(s.hero) && !s.heroes[s.hero]) s.hero = 'pun'; }
  if (v4) { s.side = {}; for (const k of SIDES) { const n = get(4); if (n) s.side[k] = n; } const d = get(14), q = [get(4), get(4), get(4)], got = get(4); if (d) s.day = { d: d + DAYS0, p: q, got }; if (ver > 4) { p = 374; rest(get, s, () => N - p); } } if (TK2.includes(s.hero) && !s.heroes?.[s.hero]) s.hero = 'pun'; s.earned ??= guess(s); return s;
}
export function useCode(s) { if (s.pid && s.pid === save.pid) { s.secs = Math.max(s.secs || 0, save.secs || 0); s.earned = Math.max(s.earned || 0, save.earned || 0); } for (const k of ['got', 'codes']) s[k] = [...new Set([...(save[k] || []), ...(s[k] || [])])].slice(-400); openSlot(acc.cur, s); emit('account'); }

// ---- the online save, where the page is allowed to have one ----
// via: google or claude · state: wait (still asking), login (nobody is signed in with Google yet), off (not possible here, or no connection), ready, refused · newer: an online save that differs, the player chooses · mail: only for the account screen of this player
export const cloud = { state: 'idle', via: '', remote: null, newer: null, err: 0, me: '', mail: '', why: '', st: null, ban: null, note: [] }; const seen = new Set(); let doc = null, busy = false, dirty = false, last = 0, timer = 0;
const setState = s => { if (cloud.state !== s) { cloud.state = s; emit('cloud', s); } };
const plain = s => JSON.parse(JSON.stringify(s)), limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('timeout')), ms))]), rank = s => (s.lv || 0) * 1e5 + (s.xp || 0) + (s.quest || 0) * 1e3;
const tag = id => { let h = 2166136261; for (const c of String(id)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return 'c' + h.toString(36); }; export const isCloud = () => !!current()?.cloud;
export async function connect() {
  if (cloud.state === 'wait' || cloud.state === 'ready') return; setState('wait');
  try {
    if (!window.claude?.use) return await connectGoogle(); cloud.via = 'claude'; const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]); if (!db || !user) return setState('off'); const id = await user.id(); if (!id || await user.can('data.write') === false) return setState('off');
    doc = db.doc(`data/users/${id}/save`); const snap = await limit(doc.get(), 10000); if (!snap.exists && snap.metadata?.fromCache) return setState('off'); const d = snap.exists ? snap.data() : null; cloud.remote = d && d.v === 1 ? plain(d) : null; cloud.me = tag(id); setState('ready');
    if (isCloud()) { if (acc.cur !== cloud.me) { openSlot(''); emit('account'); } else compare(); }
  } catch (e) { cloud.why = /permission|not-found|failed-precondition/i.test(String(e?.code || '')) ? 'rules' : 'net'; setState('off'); } // rules: the database answered, but it does not let anybody in (its rules are missing), or it is not there
}
// ---- what the admin decided ----
// takes over everything the admin did since this save was last looked at
function obey(s, st) { const did = []; for (const a of st.acts) { if (a.m <= (s.mo || 0)) continue; if (a.k === 'krit') { if (s.heroes?.krit || s.tickets?.krit) did.push(a); s.heroes = { ...s.heroes }; s.tickets = { ...s.tickets }; delete s.heroes.krit; delete s.tickets.krit; s.kr = []; if (s.hero === 'krit') s.hero = 'pun'; } else if (a.k === 'reset') { if (played(s)) did.push(a); const at = s.at, b = blank(s); for (const k in s) delete s[k]; Object.assign(s, b, { at }); } } s.mo = Math.max(s.mo || 0, st.m); return did; }
function judged(L) { cloud.note = [...cloud.note, ...L].slice(-6); emit('judged'); }
function over(n) { if (!(n > season)) return; emit('halt'); const had = newSeason(n); emit('account'); if (had) judged([{ k: 'season' }]); }
async function thrownOut(id, why) { emit('halt'); dirty = false; clearTimeout(timer); const here = acc.cur === id; acc.list = acc.list.filter(q => q.id !== id); if (here) openSlot(''); storeAcc(); dropSlot(id); cloud.ban = { why }; cloud.why = 'ban'; await leave(); emit('account'); emit('judged'); }
// the online save has summons that this device doesn't know about: it is always the one that counts
const behind = r => cloud.via === 'google' && !!r && made(r) > made(save); function catchUp(r) { seen.add(r.at || 0); cloud.newer = null; cloud.remote = r; emit('halt'); swap(r); emit('account'); emit('caughtup'); }
// the store said no: the admin did something, or another device has made summons since. Ask again how things stand
let asked = 0; async function again() { if (Date.now() - asked < 20000) { cloud.err = 1; emit('cloud', cloud.state); clearTimeout(timer); timer = setTimeout(send, 60000); dirty = true; return; } asked = Date.now(); cloud.state = 'idle'; await connect(); }
const card = s => { const u = G.user(), e = String(u?.email || '').slice(0, 80); return { n: String(u?.displayName || '').slice(0, 60), e, t: s.g?.e === e && s.g.t || Date.now() }; }, tagMe = () => { if (cloud.via !== 'google' || !isCloud() || cloud.newer || !G.user()) return; const g = card(save); if (JSON.stringify(g) !== JSON.stringify(save.g)) { save.g = g; store(); } };
async function connectGoogle() {
  if (!await G.ask()) return setState('off'); cloud.via = 'google'; await limit(G.load(), 25000); const u = G.user(); if (!u) { limit(G.standing(), 12000).then(st => over(st.season), () => { }); return setState('login'); }
  const [r0, st] = await limit(Promise.all([G.read(), G.standing()]), 15000), id = tag('g' + u.uid); cloud.st = st; cloud.ban = null; cloud.why = ''; if (st.ban) return thrownOut(id, st.why); over(st.season); let r = r0 && plain(r0); const told = []; if (r && (r.ss || 0) < season) { if (played(r) && acc.cur !== id) told.push({ k: 'season' }); r = blank(r); } if (r) told.push(...obey(r, st)); cloud.remote = r; seen.clear(); if (r) seen.add(r.at || 0); cloud.me = id; cloud.mail = u.email || '';
  if (r && JSON.stringify(r) !== JSON.stringify(r0)) await limit(G.write(r, null), 15000); // what the admin did is written down at once
  if (acc.cur === id && (save.mo || 0) < st.m) { emit('halt'); const s = plain(save), did = obey(s, st); swap(s); if (!told.length) told.push(...did); emit('account'); } if (told.length) judged(told); const own = await limit(G.isAdmin(), 8000).catch(() => false); setState('ready'); if (who.owner !== own) { who.owner = own; emit('owner'); }
  if (isCloud()) { if (acc.cur !== cloud.me) { openSlot(''); emit('account'); } else { compare(); tagMe(); } }
}
// the Google window. Call it straight from a tap. 'ok', 'closed', 'blocked', 'net', 'domain', or 'fail'
export async function google(fake) {
  if (!G.loaded()) return 'net'; try { await G.signIn(fake); } catch (e) { const c = String(e?.code || ''); return /popup-closed|cancelled-popup|user-cancelled/.test(c) ? 'closed' : /popup-blocked|operation-not-supported/.test(c) ? 'blocked' : /network|timeout/.test(c) ? 'net' : /unauthorized-domain|configuration-not-found|operation-not-allowed/.test(c) ? 'domain' : 'fail'; }
  cloud.state = 'idle'; await connect(); return cloud.state === 'ready' ? 'ok' : cloud.why || 'net';
}
export const switchGoogle = async () => { if (isCloud()) await signOut(); else await leave(); };
// takes the online save and the sign-in away; the save on this device becomes a normal one again
export async function forget() { if (cloud.via !== 'google' || cloud.state !== 'ready') return false; const s = isCloud() ? plain(save) : null; if (s) delete s.g; dirty = false; clearTimeout(timer); try { await limit(G.erase(), 15000); } catch (e) { return false; } const id = cloud.me; await leave(); if (s) { acc.list = acc.list.filter(q => q.id !== id); openSlot('', s); dropSlot(id); emit('account'); } return true; }
// the same account may have been played on another device since
function compare() { const r = cloud.remote; if (!r) return push(true); if (behind(r)) return catchUp(r); const dt = (r.at || 0) - (save.at || 0), newer = dt > 3000, ahead = rank(r) > rank(save); if (newer || ahead) { cloud.newer = r; emit('cloudnewer', newer && rank(r) >= rank(save)); } else if (dt < -3000) push(true); }
// one write at a time, not more often than every 15 seconds, and only when something changed
const same = (a, b) => !!a && !!b && JSON.stringify({ ...a, at: 0 }) === JSON.stringify({ ...b, at: 0 });
function push(now) { if (!isCloud() || cloud.state !== 'ready' || cloud.newer || !busy && same(save, cloud.remote)) return; dirty = true; if (busy) return; clearTimeout(timer); const wait = now ? 0 : Math.max(0, last + (cloud.via === 'google' ? 25000 : 15000) - Date.now()); if (wait) { timer = setTimeout(send, wait); return; } send(); }
let turn = 0; const put = async (s, mine) => { if (cloud.via !== 'google') return void await limit(doc.set(s), 15000); seen.add(s.at || 0); const n = turn; return limit(G.write(s, mine ? seen : null, () => n === turn), 15000); };
async function send() { let good = false; if (!dirty || busy || !(doc || cloud.via === 'google') || !isCloud()) return; busy = true; dirty = false; last = Date.now(); const s = plain(save); try { const other = await put(s, true); if (other) { busy = false; cloud.remote = other; if (behind(other)) { catchUp(other); return false; } cloud.newer = other; emit('cloudnewer', rank(other) >= rank(s)); return false; } cloud.remote = s; good = true; if (cloud.err) { cloud.err = 0; emit('cloud', cloud.state); } } catch (e) { if (cloud.via === 'google' && /permission/i.test(String(e?.code || ''))) { busy = false; await again(); return false; } if (e?.code === 'invalid_argument') setState('refused'); else { dirty = true; cloud.err = 1; emit('cloud', cloud.state); clearTimeout(timer); timer = setTimeout(send, 60000); } } busy = false; if (dirty && !cloud.err) push(); return good; }
// writes the save right now; true once it is stored online
export async function sync(ms = 9000) { if (navigator.onLine === false) return false; const end = Date.now() + ms, wait = t => new Promise(r => setTimeout(r, t)); while (busy && Date.now() < end) await wait(150); if (busy || !isCloud() || cloud.state !== 'ready' || cloud.newer) return false; if (same(save, cloud.remote)) return true; clearTimeout(timer); dirty = true; const ok = await Promise.race([send(), wait(Math.max(1500, end - Date.now()))]) === true; if (!ok) turn++; return ok; }
export const flush = () => { if (dirty) { clearTimeout(timer); return send(); } };
on('stored', () => push());
// keep: 'here' = the progress on this device, 'online' = the one already stored online
export async function signCloud(keep) {
  if (cloud.state !== 'ready') return 'off'; const id = cloud.me, loc = peek(id), from = acc.cur, guest = !from, mine = (cloud.via === 'google' ? !isCloud() : guest) && played(save) ? plain(save) : null, nick = mine && !guest ? current()?.name : ''; let r = cloud.remote; if (loc && (!r || (loc.at || 0) > (r.at || 0) && rank(loc) >= rank(r) && made(loc) >= made(r))) r = loc; if (r && mine?.imp && played(r)) keep = 'online'; /* a save from the old version never replaces one that is online */ if (r && mine && !keep && !(cloud.via === 'google' && same({ ...r, nick: 0 }, { ...mine, nick: 0 }))) return 'ask'; const own = mine && (!r || keep === 'here'), s = own ? mine : r || { v: 1, hero: save.hero }; if (own && nick) s.nick ||= nick; if (cloud.via === 'google') { if (made(s) < made(cloud.remote)) s.pulls = (s.pulls || 0) + made(cloud.remote) - made(s); s.ss = season; const did = obey(s, cloud.st || { m: 0, acts: [] }); if (did.length) judged(did); }
  if (s !== cloud.remote) { if (cloud.via === 'google') s.g = card(s); try { s.at = Date.now(); await put(plain(s)); cloud.remote = plain(s); } catch (e) { if (e?.code === 'invalid_argument') setState('refused'); if (/permission/i.test(String(e?.code || ''))) { cloud.state = 'idle'; connect(); } return 'off'; } }
  store(); if (!acc.list.some(q => q.id === id)) acc.list.unshift({ id, name: 'Online', cloud: 1, hero: s.hero, lv: s.lv || 0 }); cloud.newer = null; last = Date.now(); openSlot(id, s); if (own && guest) dropSlot(''); else if (own && cloud.via === 'google' && cloud.remote) { const i = acc.list.findIndex(q => q.id === from && !q.cloud); if (i >= 0) { acc.list.splice(i, 1); dropSlot(from); storeAcc(); } } tagMe(); emit('account'); return 'ok';
}
export function settle(keep) { const r = cloud.newer; cloud.newer = null; if (r) seen.add(r.at || 0); if (r && keep === 'online') { openSlot(acc.cur, r); emit('account'); } else { if (r) store(); push(true); } emit('cloud', cloud.state); }
export { peek, played };
export const rename = n => { n = clean(n); if (taken(n) && !who.owner) return false; save.nick = n; store(); emit('account'); emit('nick'); return true; };
