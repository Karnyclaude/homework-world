// Trading skins and character tickets with the players on the leaderboard. Only on the game's own website, for players who are signed in with Google.
// What you offer leaves your save in the same step that makes the request, and lies in the request until the other player answers. So nothing is ever there twice, and nobody can take something back that was promised.
// yes: the other player has given what you wanted and got what you offered; your game fetches it. no, or you cancel: what you offered comes back.
import { save, tt, on, emit } from './util.js';
import { SKINS, IDS, shot, label } from './skins.js';
import { TICKETS, ALL, tname, tcolor } from './roster.js';
import { cloud, isCloud, exchange } from './account.js';
import * as G from './google.js';
import { hero } from './heroes/index.js';
import { nameless, sendLine } from './rank.js';
import { pid } from './mail.js';
import { twice } from './accui.js';
import { sfx } from './audio.js';
import { $, $$, show, shown, toast } from './ui.js';
import { el, pic } from './skinui.js';
const MAX = 4, SLOTS = 5, int = v => Math.max(0, Math.floor(Number(v)) || 0), idOf = k => k.slice(2), skin = k => k[0] === 's';

// ---- the things: 's.wemmbu' is a skin, 't.alex' is a ticket ----
const KEYS = [...IDS.map(i => 's.' + i), ...ALL.map(i => 't.' + i)], KNOWN = new Set(KEYS);
const name = k => skin(k) ? label(idOf(k)) : tt(`ตั๋ว${tname(idOf(k))}`, `${tname(idOf(k))} ticket`), tint = k => skin(k) ? SKINS[idOf(k)].c : tcolor(idOf(k)), face = k => { const p = pic(skin(k) ? shot(idOf(k)) : idOf(k), tint(k)); if (!skin(k)) p.classList.add('tk'); return p; };
// how many of it a save can give away. The skin somebody is wearing stays on
const have = (s, k) => { const id = idOf(k); return skin(k) ? Math.max(0, int(s.skins?.[id]) - (s.wear?.[SKINS[id].hero] === id ? 1 : 0)) : int(s.tickets?.[id]); };
const bagOf = s => KEYS.map(k => [k, have(s, k)]).filter(q => q[1]);
export const lineOf = s => bagOf(s).map(([k, n]) => k + ':' + Math.min(n, 99)).join(); // for the leaderboard
const bagIn = t => String(t || '').split(',').map(q => q.split(':')).filter(([k, n]) => KNOWN.has(k) && int(n)).map(([k, n]) => [k, int(n)]);
const list = t => String(t || '').split(',').filter(k => KNOWN.has(k)), count = L => { const c = {}; for (const k of L) c[k] = (c[k] || 0) + 1; return c; }, short = (s, L) => Object.entries(count(L)).filter(([k, n]) => have(s, k) < n).map(q => q[0]);
// both change a save, the one in the game or a copy of it
function take(s, L) { if (!L.length || short(s, L).length) return false; for (const [k, n] of Object.entries(count(L))) { const w = skin(k) ? 'skins' : 'tickets', id = idOf(k), q = { ...s[w] }; q[id] = int(q[id]) - n; if (!q[id]) delete q[id]; s[w] = q; } return true; }
function add(s, L, who) { for (const k of L) { const w = skin(k) ? 'skins' : 'tickets', id = idOf(k), f = !who || skin(k) ? '' : id === 'krit' ? 'kr' : id === 'karn' || id === 'karnx' ? 'kn' : ''; s[w] = { ...s[w], [id]: Math.min(999, int(s[w]?.[id]) + 1) }; if (f) s[f] = [...(s[f] || []), { at: Date.now(), by: 'trade', w: who, ...(id === 'karnx' ? { x: 1 } : {}) }].slice(-6); } return true; }
// the last trades, for the player and for the admin. g: given, r: received, k: yes, no, back
const note = (s, w, g, r, k) => { s.tr = [...(Array.isArray(s.tr) ? s.tr : []), { at: Date.now(), w: String(w || '?').slice(0, 16), g: g.join(), r: r.join(), k }].slice(-10); return true; };
const names = t => { const c = count(list(t)); return Object.entries(c).map(([k, n]) => name(k) + (n > 1 ? ' ×' + n : '')).join(' + ') || '–'; };
export const pastTrades = s => (Array.isArray(s.tr) ? s.tr : []).slice().reverse().map(q => { const d = new Date(int(q.at)).toLocaleDateString(tt('th-TH', 'en-GB'), { day: 'numeric', month: 'short' }), w = String(q.w || '?').slice(0, 16); return q.k === 'yes' ? tt(`${d} · ให้ ${w}: ${names(q.g)} · ได้: ${names(q.r)}`, `${d} · gave ${w} ${names(q.g)} · got ${names(q.r)}`) : tt(`${d} · ${w} ${q.k === 'no' ? 'ไม่แลก' : 'ยังไม่ตอบ ยกเลิกแล้ว'} ได้ ${names(q.g)} คืน`, `${d} · ${q.k === 'no' ? `${w} said no` : `cancelled with ${w}`}, ${names(q.g)} came back`); });

// ---- the requests ----
// off: not signed in · wait · ok · old: the database doesn't know trades yet · net: no connection
let state = 'off', inn = [], out = [], last = 0, asking = false, redo = false, working = false; const told = new Set();
const web = () => cloud.via === 'google' && cloud.state === 'ready' && isCloud();
export const oldRules = () => web() && state === 'old', tradeOn = () => web() && (state === 'ok' || state === 'net'), waiting = () => tradeOn() ? inn.length : 0;
function dots() { const n = waiting(); for (const d of $$('.dot.tr')) { d.hidden = !n; d.textContent = n > 9 ? '9+' : n; } }
const redraw = () => { dots(); emit('tradestate'); if (shown() === 'trade') drawTrade(); else if (shown() === 'rank') emit('traderow'); };
const fine = t => t.st === 'open' && int(t.s) === (save.ss || 0) && list(t.give).length && list(t.want).length && list(t.give).join() === t.give && list(t.want).join() === t.want;
// gap: not again within this time
export async function checkTrades(gap = 0) {
  if (!web()) { if (state !== 'off') { state = 'off'; inn = []; out = []; redraw(); } return; } if (asking) { redo ||= !gap; return; } if (Date.now() - last < gap) return; asking = true; last = Date.now(); const was = state;
  try { const q = await G.trades(), sig = JSON.stringify([inn, out]); if (!web()) { asking = redo = false; return; } inn = q.in.filter(fine).sort((a, b) => b.at - a.at); out = q.out; state = 'ok'; const fresh = inn.filter(t => !told.has(t.id + t.at)); for (const t of fresh) told.add(t.id + t.at); if (fresh.length && shown() !== 'trade') { sfx('ding', { v: .5 }); toast(fresh.length > 1 ? tt(`มีคนขอแลกของ ${fresh.length} รายการ`, `${fresh.length} players want to trade with you`) : tt(`${who(fresh[0].fn)} ขอแลกของกับเรา`, `${who(fresh[0].fn)} wants to trade with you`)); } if (sig !== JSON.stringify([inn, out]) || was !== state) redraw(); } catch (e) { state = /permission/i.test(String(e?.code || '')) ? 'old' : 'net'; if (was !== state) redraw(); }
  asking = false; if (redo) { redo = false; return checkTrades(); } await fetchDone();
}
const who = n => String(n || '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 16) || '?';
// what the admin did since the request was made also counts for what lies in it
function left(L, t) { const A = (cloud.st?.acts || []).filter(a => a.m > int(t.m)); if (int(t.s) !== (save.ss || 0) || A.some(a => a.k === 'reset')) return []; return L.filter(k => !(k === 't.krit' && A.some(a => a.k === 'krit')) && !(/^t\.karnx?$/.test(k) && A.some(a => a.k === 'karn'))); }
// brings home what other players have answered
async function fetchDone() {
  if (working || state !== 'ok') return; for (const t of out.filter(t => t.st !== 'open' || int(t.s) !== (save.ss || 0))) { const L = left(list(t.st === 'yes' ? t.want : t.give), t); if (!L.length) { try { await G.dropTrade(t.id); out = out.filter(q => q !== t); } catch (e) { return; } continue; }
    working = true; const w = who(t.tn), r = await exchange(s => add(s, L, t.st === 'yes' ? w : '') && note(s, w, list(t.give), t.st === 'yes' ? L : [], t.st === 'yes' ? 'yes' : 'no'), G.closeTrade(t)); working = false; if (r === 'ok') { out = out.filter(q => q !== t); if (t.st === 'yes') { sfx('fanfare', { v: .5 }); toast(tt(`${w} ตกลงแลกแล้ว ได้ ${names(L.join())}`, `${w} said yes. You got ${names(L.join())}`)); } else toast(tt(`${w} ไม่แลก ได้ ${names(L.join())} คืน`, `${w} said no. ${names(L.join())} came back to you`)); redraw(); } else return; }
}
const again = () => { last = 0; return checkTrades(); };
const sorry = r => toast(r === 'gone' || r === 'denied' ? tt('คำขอนี้เปลี่ยนไปแล้ว', 'This request has changed') : r === 'no' ? tt('ไม่มีของนี้แล้ว', 'That is not in your inventory any more') : tt('ยังไม่ได้แลก เช็กเน็ตแล้วลองใหม่', 'Nothing was traded. Check your connection and try again.'));
async function job(f) { if (working) return; working = true; redraw(); try { await f(); } finally { working = false; } await again(); redraw(); }
const accept = t => job(async () => { const g = list(t.give), w = list(t.want), n = who(t.fn), r = await exchange(s => take(s, w) && add(s, g, n) && note(s, n, w, g, 'yes'), G.sayYes(t)); if (r !== 'ok') return sorry(r); inn = inn.filter(q => q !== t); sfx('fanfare', { v: .5 }); toast(tt(`แลกแล้ว ได้ ${names(t.give)}`, `Traded. You got ${names(t.give)}`)); });
const refuse = t => job(async () => { try { await G.sayNo(t.id); inn = inn.filter(q => q !== t); sfx('turn', { v: .5 }); toast(tt('ตอบว่าไม่แลกแล้ว', 'You said no')); } catch (e) { sorry(/permission|not-found/i.test(String(e?.code || '')) ? 'gone' : 'net'); } });
const cancel = t => job(async () => { const L = left(list(t.give), t), n = who(t.tn); if (!L.length) { await G.dropTrade(t.id).catch(() => { }); return; } const r = await exchange(s => add(s, L, '') && note(s, n, list(t.give), [], 'back'), G.closeTrade(t)); if (r !== 'ok') return sorry(r); out = out.filter(q => q !== t); sfx('turn', { v: .5 }); toast(tt(`ยกเลิกแล้ว ได้ ${names(L.join())} คืน`, `Cancelled. ${names(L.join())} came back to you`)); });

// ---- a new request ----
let deal = null; // { e: the other player's line on the board, give: [], want: [] }
export function propose(e) { deal = { e, give: [], want: [] }; sfx('turn', { v: .5 }); show('trade'); }
async function sendIt() {
  const d = deal, slot = [0, 1, 2, 3, 4].find(i => !out.some(t => t.id.endsWith('_' + i))); if (!d || !d.give.length || !d.want.length || slot === undefined) return;
  await job(async () => { const r = await exchange(s => take(s, d.give), G.openTrade(slot, { to: d.e.uid, fn: (save.nick || nameless(pid())).slice(0, 16), tn: d.e.name.slice(0, 16), fh: save.hero, th: d.e.hero, give: d.give.join(), want: d.want.join(), s: save.ss || 0, m: save.mo || 0 })); if (r !== 'ok') return sorry(r); if (deal === d) deal = null; sendLine(); sfx('stamp', { v: .6 }); toast(tt(`ส่งคำขอถึง ${d.e.name} แล้ว`, `Your request went to ${d.e.name}`)); $('#tr-body').scrollTo(0, 0); });
}

// ---- the screen ----
const things = (t, cls = '') => { const o = el('div', 'tr-things ' + cls); for (const [k, n] of Object.entries(count(list(t)))) { const g = el('span', 'tr-thing'), p = face(k); if (n > 1) p.append(el('b', 'n', '×' + n)); g.append(p, el('span', '', name(k))); o.append(g); } return o; };
const ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h13M13 3.5L17.5 8 13 12.5M20 16H7M11 11.5L6.5 16l4.5 4.5" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const swapBox = (a, x, b, y) => { const o = el('div', 'tr-swap'), l = el('div'), r = el('div'), m = el('i', 'tr-ar'); m.innerHTML = ARROW; l.append(el('small', '', a), things(x)); r.append(el('small', '', b), things(y)); o.append(l, m, r); return o; };
const button = (id, t, go, cls = '') => { const b = el('button', cls, t); b.type = 'button'; b.id = id; b.disabled = working; b.onclick = go; return b; };
const head = (n, h, small) => { const q = hero(h), o = el('header'), d = el('div'); d.append(el('b', '', n), el('small', '', small)); o.append(pic(q.id, q.color), d); return o; };
const ago = at => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)); return m < 2 ? tt('เมื่อกี้', 'just now') : m < 60 ? tt(`${m} นาทีที่แล้ว`, `${m} min ago`) : m < 2880 ? tt(`${Math.round(m / 60)} ชม. ที่แล้ว`, `${Math.round(m / 60)} h ago`) : tt(`${Math.round(m / 1440)} วันที่แล้ว`, `${Math.round(m / 1440)} days ago`); };
function asked(t) { const c = el('article', 'tr-card'), a = el('div', 'acts'), miss = short(save, list(t.want)); c.append(head(who(t.fn), t.fh, ago(t.at)), swapBox(tt('เราจะได้', 'You get'), t.give, tt('เราต้องให้', 'You give'), t.want)); if (miss.length) c.append(el('p', 'need', tt(`ยังแลกไม่ได้ ไม่มี ${names(miss.join())} เหลือให้`, `You can’t accept: no ${names(miss.join())} to give.`) + (miss.some(k => skin(k) && int(save.skins?.[idOf(k)])) ? tt(' ตัวที่ใส่อยู่ให้ไม่ได้ ถอดก่อนในกระเป๋า', ' You are wearing it. Take it off in the inventory first.') : ''))); else a.append(twice(button('tr-yes-' + t.id, tt('ตกลงแลก', 'Accept'), null, 'yes'), tt('แน่ใจนะ? แตะอีกครั้ง', 'Sure? Tap again'), () => accept(t))); a.append(button('tr-no-' + t.id, tt('ไม่แลก', 'No, thanks'), () => refuse(t))); c.append(a); return c; }
function sentCard(t) { const c = el('article', 'tr-card'), a = el('div', 'acts'); c.append(head(who(t.tn), t.th, t.st === 'open' ? tt('รอคำตอบ · ', 'Waiting for an answer · ') + ago(t.at) : tt('ตอบแล้ว กำลังรับของ…', 'Answered. Fetching it…')), swapBox(tt('เราให้', 'You give'), t.give, tt('เราขอ', 'You get'), t.want)); if (t.st === 'open') { a.append(button('tr-back-' + t.id, tt('ยกเลิกคำขอ', 'Cancel the request'), () => cancel(t))); c.append(a); } return c; }
const block = (h, L, none) => { const o = el('section', 'tr-block'); o.append(el('h3', '', h)); if (L.length) o.append(...L); else o.append(el('p', 'tr-none', none)); return o; };
// the things to choose from. L: [thing, how many], S: what is chosen
function side(id, h, L, S, none, wearing) {
  const o = el('section', 'tr-side'), slots = el('div', 'tr-slots'), g = el('div', 'tr-grid'), c = count(S); o.id = id; o.append(el('h3', '', h)); for (let i = 0; i < MAX; i++) { const k = S[i], b = el('button', k ? 'full' : ''); b.type = 'button'; b.disabled = !k || working; if (k) { b.append(face(k), el('span', 'x2')); b.setAttribute('aria-label', tt('เอาออก: ', 'Take out: ') + name(k)); b.onclick = () => { S.splice(i, 1); sfx('turn', { v: .4 }); drawTrade(); }; } slots.append(b); } o.append(slots);
  for (const [k, n] of L) { const m = c[k] || 0, b = el('button', 'tr-tile' + (m ? ' on' : '')), p = face(k); b.type = 'button'; b.dataset.k = k; b.disabled = working || m >= n || S.length >= MAX; if (n > 1) p.append(el('b', 'n', '×' + n)); if (m) p.append(el('em', '', String(m))); b.append(p, el('span', '', name(k))); b.onclick = () => { S.push(k); sfx('pop', { v: .5 }); drawTrade(); }; g.append(b); }
  o.append(L.length ? g : el('p', 'tr-none', none)); if (wearing) o.append(el('p', 'tr-hint', tt('สกินที่ใส่อยู่ให้ไม่ได้ ถอดก่อนในกระเป๋า', 'A skin you are wearing can’t be given away. Take it off in the inventory first.'))); return o;
}
export function drawTrade() {
  const o = $('#tr-body'), f = $('#tr-foot'), at = o.scrollTop; if (shown() !== 'trade') return; dots(); if (!web() || state === 'old') { deal = null; f.hidden = true; o.replaceChildren(el('p', 'tr-none', state === 'old' ? tt('ระบบแลกของยังไม่เปิด', 'Trading is not open yet.') : tt('ล็อกอินด้วย Google ก่อน แล้วจะแลกของได้', 'Sign in with Google to trade.'))); return; }
  f.hidden = !deal; if (deal) {
    const d = deal, mineB = bagOf(save), theirs = bagIn(d.e.it), full = out.length >= SLOTS, w = el('div', 'tr-new'); w.append(side('tr-give', tt('เราให้', 'You give'), mineB, d.give, tt('ยังไม่มีสกินหรือตั๋วที่แลกได้ ได้จากกาชาในร้าน', 'You have no skins or tickets to trade yet. They come from the gacha shop.'), IDS.some(i => save.wear?.[SKINS[i].hero] === i)), side('tr-want', tt(`ขอจาก ${d.e.name}`, `You get from ${d.e.name}`), theirs, d.want, tt(`${d.e.name} ยังไม่มีสกินหรือตั๋วที่แลกได้`, `${d.e.name} has no skins or tickets to trade right now.`))); o.replaceChildren(head(d.e.name, d.e.hero, tt(`เลเวล ${d.e.lv} · เลือกได้ฝั่งละ 1 ถึง ${MAX} ชิ้น`, `Level ${d.e.lv} · Choose 1 to ${MAX} things on each side`)), w);
    $('#tr-say').textContent = full ? tt(`รอคำตอบอยู่ครบ ${SLOTS} คำขอแล้ว ยกเลิกสักอันก่อน`, `You already have ${SLOTS} open requests. Cancel one first.`) : working ? tt('กำลังส่ง…', 'Sending…') : tt('ของที่ให้จะออกจากกระเป๋าทันที ถ้าไม่ได้แลกจะได้คืน', 'What you give leaves your inventory now. It comes back if there is no trade.'); const b = $('#tr-send'); b.textContent = tt('ส่งคำขอแลก', 'Send the request'); b.disabled = working || full || !d.give.length || !d.want.length; o.scrollTop = at; return;
  }
  const L = [block(tt('มีคนขอแลก', 'Requests for you'), inn.map(asked), state === 'net' ? tt('โหลดไม่ได้ เช็กเน็ตแล้วลองใหม่', 'Could not load them. Check your connection.') : tt('ยังไม่มีใครขอแลก', 'Nobody has asked you for a trade.')), block(tt('คำขอของเรา', 'Your requests'), out.map(sentCard), tt('ยังไม่มีคำขอ กดแลกของข้างชื่อผู้เล่นบนกระดานอันดับ', 'None yet. Press Trade beside a player on the leaderboard.'))], P = pastTrades(save); if (P.length) { const u = el('ul', 'tr-past'); u.append(...P.map(t => el('li', '', t))); L.push(block(tt('ที่แลกไปแล้ว', 'Past trades'), [u])); } o.replaceChildren(...L); o.scrollTop = at;
}
export function initTrade() {
  $('#tr-send').onclick = sendIt; $('#r-trades').addEventListener('click', () => { deal = null; }, true); on('cloud', s => { if (s === 'ready') { last = 0; checkTrades(); } else if (state !== 'off' && s !== 'wait') checkTrades(); }); on('account', () => { deal = null; inn = []; out = []; last = 0; if (state === 'ok') state = 'off'; checkTrades(); }); on('bag', () => { if (shown() === 'trade' && !working) drawTrade(); });
  setInterval(() => { if (!document.hidden) checkTrades(state === 'old' ? 1800000 : 150000); }, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) checkTrades(state === 'old' ? 1800000 : 90000); });
}
