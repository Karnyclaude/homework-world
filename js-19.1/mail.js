// Gifts from the admin, in two ways. Gift codes (gift.js) work for everyone: the admin sends them in any chat.
// Letters straight into the game need a rule in the game's store that lets players read "mail"; LIVE is only true once that rule is there
// On the game's own website letters always work: players and the admin sign in with Google there
export let LIVE = false;
// Letters: they are kept in the game's own store: everyone who is logged in to Claude can read the ones for them,
// only the owner of the game can write
import { save, store, emit, on } from './util.js';
import { SKINS, give, addCoins } from './skins.js';
import { TICKETS, giveTicket } from './roster.js';
import { who, isBoss, BOSS, cloud } from './account.js';
import * as G from './google.js';
import { newId, tidy, open, sign } from './gift.js';
// state: codes (letters are not switched on), wait (still asking), off (no login or no connection), ready
export const box = { state: LIVE ? 'wait' : 'codes', list: [], sent: [], book: [], bookOk: false, fresh: 0 }; let db = null, stop = null, stop2 = null, key = null, known = null, asked = '';
// the address other people send to: six letters and digits, made once per save
export function pid() { if (!/^[0-9A-Z]{6}$/.test(save.pid || '')) { save.pid = newId(); store(); } return save.pid; }
export const admin = () => who.owner && isBoss();
const clip = (v, n) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').slice(0, n), whole = (v, m) => Math.max(0, Math.min(m, Math.floor(Number(v)) || 0));
const read = d => { const q = d.data() || {}, skin = SKINS[q.skin] ? q.skin : '', ticket = !skin && TICKETS[q.ticket] ? q.ticket : ''; return { id: d.id, to: clip(q.to, 6), skin, ticket, n: skin || ticket ? Math.max(1, whole(q.n, 99)) : 0, coins: whole(q.coins, 100000), msg: clip(q.msg, 300), at: whole(q.at, 1e14) }; };
export const opened = m => (save.got || []).includes(m.id) || m.at <= (save.upto || 0);
export const unread = () => box.list.filter(m => !opened(m)).length;
const change = () => emit('mail');
export async function initMail() {
  try { if (!window.claude?.use) { if (LIVE) box.state = 'off'; return change(); } db = await claude.use('db'); } catch (e) { db = null; } if (!db) { if (LIVE) box.state = 'off'; return change(); } listen(); if (who.owner) ownerSide();
}
function listen() { // letters for this player and letters for everyone
  if (!db || !LIVE) return; const id = pid(); if (asked === id) return; asked = id; stop?.(); known = null; box.list = []; let late = setTimeout(() => { if (box.state === 'wait') { box.state = 'off'; change(); } }, 12000);
  try { stop = db.collection('mail').where('to', 'in', [id, '*']).onSnapshot(s => { clearTimeout(late); if (asked !== id) return; box.list = s.docs.map(read).sort((a, b) => b.at - a.at); if (!s.metadata.fromCache || s.docs.length) box.state = 'ready'; const now = box.list.filter(m => !opened(m)).map(m => m.id), extra = now.filter(i => !known?.has(i)).length; known = new Set([...(known || []), ...now]); if (extra) { box.fresh = extra; emit('newmail', extra); } change(); }, () => { clearTimeout(late); box.state = 'off'; asked = ''; change(); }); } catch (e) { clearTimeout(late); box.state = 'off'; asked = ''; change(); }
}
on('account', () => { if (db) listen(); change(); }); on('owner', () => { if (db && who.owner) ownerSide(); change(); });
on('cloud', s => { if (cloud.via !== 'google') return; if (s === 'ready' && !db) { db = G.store(); LIVE = true; box.state = 'wait'; asked = ''; listen(); if (who.owner) ownerSide(); change(); } else if (s === 'login') { stop?.(); stop2?.(); stop = stop2 = db = null; asked = ''; LIVE = false; Object.assign(box, { state: 'codes', list: [], sent: [], book: [], bookOk: false, fresh: 0 }); change(); } });
// put what is in the letter into the save; each letter works once
export function claim(m) { if (opened(m)) return false; save.got = [...(save.got || []), m.id].slice(-400); if (m.skin) give(m.skin, m.n); if (m.ticket) giveTicket(m.ticket, m.n); if (m.coins) addCoins(m.coins, false); let t = save.upto || 0; for (const q of [...box.list].reverse()) { if (!opened(q)) break; t = Math.max(t, q.at); } save.upto = t; store(); change(); return true; } // upto: every letter up to this moment is open (this goes into the save code)
// 'ok' with the gift, or why not
export async function redeem(text) { const g = await open(text); if (typeof g === 'string') return { r: g }; if (g.to !== '*' && g.to !== pid()) return { r: 'other' }; if ((save.codes || []).includes(g.id)) return { r: 'used' }; save.codes = [...(save.codes || []), g.id].slice(-400); if (g.skin) give(g.skin, Math.max(1, g.n)); if (g.ticket) giveTicket(g.ticket, Math.max(1, g.n)); if (g.coins) addCoins(g.coins, false); save.gifts = [{ skin: g.skin, ticket: g.ticket || '', n: g.skin || g.ticket ? Math.max(1, g.n) : 0, coins: g.coins, all: g.to === '*', at: Date.now() }, ...(save.gifts || [])].slice(0, 12); store(); change(); return { r: 'ok', g }; }

// ---- the admin's side. The store itself refuses all of this to anyone but the owner of the game ----
const limit = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(Error('timeout')), ms))]);
function ownerSide() {
  if (stop2 || !db) return; const a = LIVE ? db.collection('mail').orderBy('at', 'desc').limit(60).onSnapshot(s => { box.sent = s.docs.map(read); change(); }, () => { }) : db.doc('adm/log').onSnapshot(s => { if (!s.metadata.fromCache) box.logOk = true; const L = s.exists ? s.data().list : []; box.sent = (Array.isArray(L) ? L : []).map((q, i) => ({ ...read({ id: 'c' + i, data: () => q }), code: clip(q?.code, 200) })); change(); }, () => { }), b = db.doc('adm/book').onSnapshot(s => { const L = s.exists ? s.data().list : []; if (!s.metadata.fromCache) box.bookOk = true; box.book = (Array.isArray(L) ? L : []).map(q => ({ id: clip(q?.id, 6), name: clip(q?.name, 24) })).filter(q => q.id); change(); }, () => { }); stop2 = () => { a(); b(); };
}
export const address = t => { const s = String(t).trim(); if (/^(all|everyone|\*|ทุกคน)$/i.test(s)) return '*'; const n = box.book.find(q => q.name && q.name.toLowerCase() === s.toLowerCase()); if (n) return n.id; const id = tidy(s); return id.length === 6 ? id : ''; };
export async function send(m) { if (!admin() || !db || !LIVE) return 'no'; try { await limit(db.collection('mail').add({ to: m.to, skin: m.skin || '', ticket: m.ticket || '', n: m.skin || m.ticket ? Math.max(1, whole(m.n, 99)) : 0, coins: whole(m.coins, 100000), msg: clip(m.msg, 300), at: Date.now(), from: BOSS })); return 'ok'; } catch (e) { return e?.code === 'invalid_argument' ? 'no' : 'net'; } }
export async function recall(id) { if (!admin() || !db) return false; try { await limit(db.doc('mail/' + id).delete()); return true; } catch (e) { return false; } }
export async function keepName(id, name) { if (!admin() || !db || !box.bookOk) return false; const list = [...box.book.filter(q => q.id !== id), ...(name ? [{ id, name: clip(name, 24) }] : [])].slice(-300); try { await limit(db.doc('adm/book').set({ list })); return true; } catch (e) { return false; } }
export async function code(g) { if (!admin() || !db) return null; try { if (!key) { const s = await limit(db.doc('adm/key').get()); key = s.exists ? s.data().jwk : null; } if (!key) return null; const t = await sign(g, { ...key }); if (!LIVE && box.logOk) { const row = q => ({ to: q.to, skin: q.skin || '', ticket: q.ticket || '', n: q.n || 0, coins: q.coins || 0, msg: clip(q.msg, 300), at: q.at, code: q.code }); limit(db.doc('adm/log').set({ list: [row({ ...g, at: Date.now(), code: t }), ...box.sent.map(row)].slice(0, 40) })).catch(() => { }); } return t; } catch (e) { return null; } }
