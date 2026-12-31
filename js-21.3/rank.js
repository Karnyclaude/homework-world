// The leaderboard: time in the game, and boy coins earned overall.
// Where the numbers come from:
//  1. every account in this browser, always up to date
//  2. score codes that friends send in a chat (HWS-...). They stay on the board of this browser until a newer one comes in
//  3. data/board.json, a list of score codes that comes with the game, the same for everybody
// The game's shared store only lets the owner write while the game is public, so scores cannot travel between devices by themselves
import { save, acc, tt, on, read, write, emit, MAXLV } from './util.js';
import { peek, played, current, clean, cloud, who, isCloud } from './account.js';
import * as G from './google.js';
import { pid } from './mail.js';
import { AB } from './gift.js';
import { hero } from './heroes/index.js';
import { sfx } from './audio.js';
import { $, shown, toast } from './ui.js';
import { el, pic, coin, comma } from './skinui.js';
import { lineOf, tradeOn, propose, checkTrades, waiting } from './trade.js';
import { titleOf, myTitle, choice, tag, fetchTitles } from './titles.js';
const KEY = 'kruboy-homework-world-board', T0 = Math.floor(Date.UTC(2026, 0, 1) / 60000), HERO = ['pun', 'paen', 'prize', 'jai', 'yong', 'thun', 'ari', 'xinn', 'nn', 'krit', 'alex', 'pan', 'namo', 'karn', 'karnx', 'brum']; // new ones at the end, never change the order: score codes use it
const int = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));

// ---- score codes ----
const crc = b => { let c = 0xffff; for (const x of b) { const k = (c >> 15 & 1) ^ x; c = c << 1 & 0xffff; if (k) c ^= 0x1021; } return c; };
// the player's number on the board: made from the mail address, but the address cannot be read from it
const idOf = p => { let h = 2166136261; for (const c of 'board:' + p) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h = Math.imul(h ^ h >>> 15, 2246822507) >>> 0; return (h ^ h >>> 13) >>> 2; };
// letters: one byte for English and Thai, three for everything else
const letters = s => { const o = []; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); if (c > 31 && c < 127) o.push(c); else if (c >= 0xe00 && c < 0xe80) o.push(128 + c - 0xe00); else o.push(1, c >> 8, c & 255); } return o; };
const words = b => { let s = ''; for (let i = 0; i < b.length; i++) { const c = b[i]; if (c > 127) s += String.fromCharCode(0xe00 + c - 128); else if (c === 1) { s += String.fromCharCode((b[i + 1] || 0) << 8 | (b[i + 2] || 0)); i += 2; } else s += String.fromCharCode(c); } return s; };
export function toScore(e) {
  const b = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) b.push(Math.floor(v / 2 ** i) % 2); }, L = letters(e.name).slice(0, 63);
  put(3, 3); put(e.id, 30); put(int(e.at, 2 ** 24 - 1), 24); put(int(e.secs / 60, 2 ** 21 - 1), 21); put(int(e.earned, 2 ** 27 - 1), 27); put(int(e.lv, 1023), 10); put(Math.max(0, HERO.indexOf(e.hero)), 4); put(L.length, 6); for (const c of L) put(c, 8); while ((b.length + 16) % 5) b.push(0); put(crc(b), 16);
  let o = ''; for (let i = 0; i < b.length; i += 5) o += AB[b.slice(i, i + 5).reduce((a, x) => a * 2 + x, 0)]; return 'HWS-' + o.match(/.{1,8}/g).join('-');
}
export function fromScore(t) {
  t = t.toUpperCase().replace(/^HWS-?/, '').replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V'); const b = []; for (const c of t) { const v = AB.indexOf(c); if (v < 0) return null; for (let i = 4; i >= 0; i--) b.push(v >> i & 1); }
  const N = b.length - 16; if (N < 122 || crc(b.slice(0, N)) !== b.slice(N).reduce((a, x) => a * 2 + x, 0)) return null; let p = 0; const get = n => { let v = 0; for (let i = 0; i < n; i++) v = v * 2 + (b[p++] || 0); return v; }; const kind = get(3); if (kind < 1 || kind > 3) return null; /* 1: codes from before level 500, 2: from before level 1000 */
  const e = { id: get(30), at: get(24), secs: get(21) * 60, earned: get(27), lv: Math.min(MAXLV, get([0, 7, 9, 10][kind])), hero: HERO[get(4)] || 'pun' }, n = get(6); e.name = clean(words(Array.from({ length: n }, () => get(8)))) || '?'; return e;
}
// every score code in a piece of text; a whole chat is fine
const find = t => { const m = String(t).slice(0, 2e5).match(/HWS(?:-[0-9A-Z]{8})+(?:-[0-9A-Z]{1,7}(?![0-9A-Z]))?/gi) || []; return m.map(x => { let e = fromScore(x), q = x; while (!e && q.split('-').length > 4) { q = q.slice(0, q.lastIndexOf('-')); e = fromScore(q); } return e; }); };

// ---- who is on the board ----
let friends = {}, shared = []; { const a = read(KEY); if (a && a.v === 1 && a.list) for (const e of Object.values(a.list).slice(0, 300)) if (e && Number.isInteger(e.id) && typeof e.name === 'string') friends[e.id] = { id: e.id, name: clean(e.name) || '?', at: int(e.at, 2 ** 24), secs: int(e.secs, 1e9), earned: int(e.earned, 1e9), lv: int(e.lv, MAXLV), hero: HERO.includes(e.hero) ? e.hero : 'pun' }; }
export const nameless = p => guest(/^[0-9A-Z]{6}$/.test(p || '') ? p : ''); const now = () => Math.max(0, Math.floor(Date.now() / 60000) - T0), guest = p => tt('ผู้เล่น ', 'Player ') + (p ? 1000 + idOf(p) % 9000 : '?');
const entry = (s, name, me) => { const p = s === save ? pid() : /^[0-9A-Z]{6}$/.test(s.pid || '') ? s.pid : ''; return { id: p ? idOf(p) : -1, name: name || guest(p), at: s === save ? now() : int((s.at || 0) / 60000 - T0, 2 ** 24), secs: s.secs || 0, earned: s.earned || 0, lv: s.lv || 0, hero: HERO.includes(s.hero) ? s.hero : 'pun', here: 1, me }; };
export const mine = () => { const q = current(); return entry(save, q && (q.cloud ? save.nick || tt('ฉัน (ออนไลน์)', 'Me (online)') : q.name), 1); };
export function board() {
  const L = [mine()]; for (const q of acc.list) if (q.id !== acc.cur) { const s = peek(q.id); if (s && (played(s) || s.secs)) L.push(entry(s, q.cloud ? s.nick || tt('บัญชีออนไลน์', 'Online account') : q.name)); } if (acc.cur) { const s = peek(''); if (played(s)) L.push(entry(s, '')); }
  const have = new Set(L.map(e => e.id)), rest = {}; if (web()) return [...L, ...online]; for (const e of [...shared, ...Object.values(friends)]) if (!have.has(e.id) && !(rest[e.id]?.at > e.at)) rest[e.id] = e; return [...L, ...Object.values(rest)];
}
export function addScores(text) { const L = find(text); let ok = 0, own = 0; const ids = new Set(board().filter(e => e.here).map(e => e.id)); for (const e of L) { if (!e) continue; if (ids.has(e.id)) { own++; continue; } ok++; if (!(friends[e.id]?.at > e.at)) friends[e.id] = e; } if (ok) { const all = Object.values(friends).sort((a, b) => b.at - a.at).slice(0, 300); friends = Object.fromEntries(all.map(e => [e.id, e])); write(KEY, { v: 1, list: friends }); } return { ok, own, bad: L.filter(e => !e).length, none: !L.length }; }
// on the game's own website everybody who is signed in with Google is on one board
let online = [], got = 0, put = 0, told = ''; const web = () => cloud.via === 'google' && cloud.state === 'ready';
async function share(gap) { if (!web() || !isCloud() || Date.now() - put < gap || !(save.secs || played(save))) return; const e = { ...mine(), name: save.nick || guest(pid()), it: lineOf(save), ti: choice() }, k = [e.name, e.hero, e.lv, Math.round(e.secs / 60), e.earned, e.it, e.ti].join(); if (k === told) return; put = Date.now(); try { await G.putLine(e); told = k; } catch (x) { /* next time */ } }
async function fetchOnline() { if (!web() || Date.now() - got < 30000) return; got = Date.now(); share(20000); try { online = (await G.board()).map(e => ({ id: 'u' + e.uid, uid: e.uid, name: clean(String(e.name || '')) || '?', secs: int(e.secs, 1e9), earned: int(e.earned, 1e12), lv: int(e.lv, MAXLV), hero: HERO.includes(e.hero) ? e.hero : 'pun', it: String(e.it || '').slice(0, 900), ti: String(e.ti || '').slice(0, 24) })); } catch (e) { got = 0; return; } if (shown() === 'rank') drawRank(); }
on('stored', () => share(300000)); on('nick', () => share(0)); on('traded', () => share(4000)); on('titles', own => { if (own) share(0); if (shown() === 'rank') drawRank(); }); on('traderow', () => { if (shown() === 'rank') drawRank(); }); export const sendLine = () => share(0); on('cloud', s => { if (s === 'login') { online = []; got = 0; told = ''; } if (shown() === 'rank') drawRank(); });
const forget = id => { delete friends[id]; write(KEY, { v: 1, list: friends }); };
let asked = 0; async function fetchShared() { if (asked) return; asked = 1; try { const r = await fetch('data/board.json'); if (!r.ok) return; const a = await r.json(); shared = find((Array.isArray(a) ? a : []).join(' ')).filter(Boolean); if (shared.length && shown() === 'rank') drawRank(); } catch (e) { asked = 0; } }

// ---- the screen ----
let tab = 'secs'; const calm = s => { $('#r-msg').textContent = s || ''; };
export const hours = s => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? tt(`${comma(h)} ชม. ${m % 60} นาที`, `${comma(h)} h ${m % 60} min`) : m ? tt(`${m} นาที`, `${m} min`) : tt('ไม่ถึงนาที', 'under 1 min'); };
export function drawRank() {
  fetchShared(); fetchOnline(); fetchTitles(30000); checkTrades(60000); { const b = $('#r-trades'), n = waiting(); b.hidden = !tradeOn(); b.classList.toggle('yes', n > 0); $('#r-trades span').textContent = n ? tt(`คำขอแลกของ ${n} รายการ`, `${n} trade request${n > 1 ? 's' : ''} for you`) : tt('การแลกของของฉัน', 'My trades'); } for (const k of ['secs', 'earned']) $('#r-' + k).setAttribute('aria-selected', k === tab); $('#ranks').setAttribute('aria-labelledby', 'r-' + tab); const L = board().sort((a, b) => b[tab] - a[tab] || b.lv - a.lv); let last = null, place = 0;
  $('#ranks').replaceChildren(...L.map((e, i) => {
    if (e[tab] !== last) { place = i + 1; last = e[tab]; } const r = el('li', (e.me ? 'me' : '') + (place < 4 ? ' p' + place : '')), d = el('div'), h = hero(e.hero), n = el('b', 'pos', String(place)); d.append(tag(el('b', '', e.name), e.me ? myTitle() : e.uid ? titleOf(e.uid, e.lv, e.ti) : ''), el('small', '', `${tt('เลเวล', 'Level')} ${e.lv} · ${tt(h.name.th, h.name.en)}${e.me ? tt(' · ฉัน', ' · you') : e.here ? tt(' · เครื่องนี้', ' · this device') : ''}`)); r.append(n, pic(h.id, h.color), d, tab === 'secs' ? el('strong', '', hours(e.secs)) : coin(int(e.earned, 1e9)));
    if (!e.here && friends[e.id]) { const b = el('button', 'cut', '×'); b.type = 'button'; b.setAttribute('aria-label', tt('เอาออกจากกระดาน: ', 'Take off the board: ') + e.name); b.onclick = () => { forget(e.id); sfx('turn', { v: .5 }); drawRank(); }; r.append(b); } if (e.uid && tradeOn()) { const b = el('button', 'swap', tt('แลกของ', 'Trade')); b.type = 'button'; b.setAttribute('aria-label', tt('ขอแลกของกับ ', 'Ask for a trade: ') + e.name); b.onclick = () => propose(e); r.append(b); } if (e.uid && who.owner) { const b = el('button', 'cut', '×'); b.type = 'button'; b.setAttribute('aria-label', tt('เอาออกจากกระดาน: ', 'Take off the board: ') + e.name); b.onclick = async () => { b.disabled = true; try { await G.dropLine(e.uid); online = online.filter(q => q !== e); } catch (x) { /* stays */ } sfx('turn', { v: .5 }); drawRank(); }; r.append(b); } return r;
  }));
  $('#rankact').hidden = web(); $('#ranknote').textContent = web() ? tt('กระดานรวมของทุกคนที่ล็อกอินด้วย Google ตั้งชื่อที่จะโชว์ได้ในหน้าบัญชี', 'Everyone who is signed in with Google is on this board. You set the name it shows on the account screen.') : G.on() ? tt('ล็อกอินด้วย Google แล้วจะเห็นกระดานรวมของทุกคน', 'Sign in with Google to see the board of all players.') : tt('ทุกบัญชีในเครื่องนี้ขึ้นกระดานเอง ส่วนเพื่อนที่เล่นเครื่องอื่นให้ส่งโค้ดคะแนนมาทางแชต แล้ววางตรงนี้ ส่งโค้ดใหม่เมื่อไหร่ คะแนนก็อัปเดตเมื่อนั้น', 'Every account on this device is on the board by itself. Friends on other devices send you their score code in a chat, and you paste it here. A newer code replaces the old one.'); $('#r-all').hidden = L.length < 2;
}
async function copy(text, done) { const o = $('#r-out'); o.value = text; try { await navigator.clipboard.writeText(text); o.hidden = true; } catch (e) { o.hidden = false; o.focus(); o.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; } if (!ok) { calm(tt('ก็อปเองไม่ได้ เลือกข้อความด้านล่างแล้วก็อปได้เลย', 'Could not copy by itself. Select the text below and copy it.')); return; } } sfx('papers', { v: .6 }); calm(done); toast(done); }
const line = e => `${e.name} · ${tt('เลเวล', 'Level')} ${e.lv} · ${hours(e.secs)} · ${comma(int(e.earned, 1e9))} ${tt('เหรียญ', 'coins')}\n${toScore(e)}`;
export function initRank() {
  for (const k of ['secs', 'earned']) $('#r-' + k).onclick = () => { tab = k; sfx('turn', { v: .5 }); drawRank(); };
  $('#r-mine').onclick = () => copy(tt('คะแนนของฉันในโลกการบ้าน: ', 'My Homework World score: ') + line(mine()), tt('ก็อปแล้ว วางในแชตให้เพื่อนได้เลย', 'Copied. Paste it in a chat for your friends.'));
  $('#r-all').onclick = () => { const L = board().filter(e => e.id >= 0).sort((a, b) => b[tab] - a[tab]); copy(tt('กระดานอันดับโลกการบ้าน', 'Homework World leaderboard') + '\n' + L.map((e, i) => `${i + 1}. ${line(e)}`).join('\n'), tt(`ก็อปคะแนน ${L.length} คนแล้ว เพื่อนวางทีเดียวได้ครบทั้งกระดาน`, `Copied ${L.length} players. Friends paste it once and get the whole board.`)); };
  $('#r-add').onclick = () => { const b = $('#r-box'), v = b.hidden; b.hidden = !v; $('#r-add').setAttribute('aria-expanded', v); sfx('turn', { v: .5 }); if (v) { b.scrollIntoView({ block: 'nearest' }); $('#r-in').focus({ preventScroll: true }); } };
  $('#r-box').addEventListener('submit', e => { e.preventDefault(); const r = addScores($('#r-in').value); if (r.ok) { $('#r-in').value = ''; sfx('ding', { v: .6 }); drawRank(); $('#rank .body').scrollTo({ top: 0 }); calm(tt(`เพิ่มแล้ว ${r.ok} คน`, `Added ${r.ok} player${r.ok > 1 ? 's' : ''}.`) + (r.bad ? tt(` · อ่านไม่ได้ ${r.bad} โค้ด`, ` ${r.bad} code${r.bad > 1 ? 's' : ''} could not be read.`) : '')); toast(tt(`เพิ่มแล้ว ${r.ok} คน`, `Added ${r.ok} player${r.ok > 1 ? 's' : ''}`)); return; } sfx('beep', { v: .4, r: .7 }); calm(r.own ? tt('โค้ดนี้เป็นของบัญชีในเครื่องนี้ อยู่บนกระดานแล้ว', 'This code belongs to an account on this device. It is on the board already.') : r.bad ? tt('โค้ดนี้อ่านไม่ได้ ก็อปมาให้ครบทั้งโค้ดนะ', 'This code cannot be read. Make sure you copied all of it.') : tt('ไม่เจอโค้ดคะแนนในข้อความนี้ โค้ดขึ้นต้นด้วย HWS-', 'There is no score code in this text. Codes start with HWS-')); });
}
on('account', () => { if (shown() === 'rank') drawRank(); }); void emit;
