// Moderation on the game's own website: who plays, what looks wrong, and what the admin can do about it.
// The rules of the database let only the admin read these saves; what is decided here is carried out by account.js of that player
import { save, tt, on, played, blank, start0, season } from './util.js';
import { hero } from './heroes/index.js';
import { who } from './account.js';
import * as G from './google.js';
import { sfx } from './audio.js';
import { $, shown, toast } from './ui.js';
import { el, pic, coin, comma } from './skinui.js';
import { hours, nameless } from './rank.js';
import { twice } from './accui.js';
const has = s => !!(s.heroes?.krit || s.tickets?.krit), n0 = v => Math.max(0, Number(v) || 0);
// signs that something was not played for. Never a proof: the admin decides
export function signs(s, q) {
  const L = [], earned = n0(s.earned), extra = n0(s.extra), paid = n0(s.paid), mins = n0(s.secs) / 60, k0 = s.k0 ?? start0(s), kr = s.kr || [];
  const twin = q && s.pid && played(s) ? list.find(o => o.uid !== q.uid && o.s.pid === s.pid && played(now(o))) : null; if (twin) L.push(['twin', tt(`ID ซ้ำกับ ${nameOf(twin.s)} อาจเป็นเซฟที่ก็อปกัน`, `Same ID as ${nameOf(twin.s)}, maybe a copied save`)]);
  if (has(s) && !kr.length) L.push(['krit', s.imp ? tt('มีกิตมาจากเซฟเวอร์ชันเก่า ไม่มีบันทึกว่าได้มายังไง', 'Krit came with a save from the old version, no record of how') : tt(`มีกิตหลังอัญเชิญแค่ ${comma(n0(s.pulls))} ครั้ง ไม่มีบันทึกว่าได้มายังไง`, `Has Krit after ${comma(n0(s.pulls))} summons, no record of how`)]);
  if (n0(s.coins) + paid - extra - earned - k0 > 300 || k0 > 300) L.push(['coins', tt('มีเหรียญมากกว่าที่หาได้', 'Has more coins than were earned')]);
  if (n0(s.pulls) * 135 + n0(s.spins) * 90 > earned * 1.2 + extra + Math.max(0, k0) + 3000) L.push(['pulls', tt('อัญเชิญมากกว่าที่เหรียญจะพอ', 'More summons than the coins could pay for')]);
  if (earned > 30000 && earned > Math.max(1, mins) * 6000) L.push(['fast', tt('หาเหรียญเร็วเกินไป', 'Earned coins too fast')]);
  return L;
}
const how = s => { const k = (s.kr || []).at(-1); if (!has(s)) return tt('ไม่มีกิต', 'No Krit'); if (!k) return tt('มีกิต ได้มาก่อนเริ่มเก็บบันทึก', 'Has Krit, from before records were kept'); const d = new Date(k.at).toLocaleDateString(tt('th-TH', 'en-GB'), { day: 'numeric', month: 'short' }); return k.by === 'summon' ? tt(`ได้กิตจากการอัญเชิญ ${d} (อัญเชิญรวม ${comma(n0(k.n))} ครั้ง${k.sure ? ' ครบการันตี' : ''})`, `Got Krit from a summon on ${d} (${comma(n0(k.n))} summons in total${k.sure ? ', guaranteed one' : ''})`) : k.by === 'admin' ? tt(`เสกโดยแอดมิน ${d}`, `Spawned by the admin on ${d}`) : tt(`ได้กิตเป็นของขวัญ ${d}`, `Krit was a gift on ${d}`); };
// how the save looks once the player's game has carried out what was decided
function now(q) { let s = q.s; const m = marks.get(q.uid); if ((s.ss || 0) < season) s = blank(s); for (const a of m?.acts || []) { if (a.m <= (s.mo || 0)) continue; if (a.k === 'reset') s = blank(s); else if (a.k === 'krit') { s = { ...s, heroes: { ...s.heroes }, tickets: { ...s.tickets }, kr: [] }; delete s.heroes.krit; delete s.tickets.krit; if (s.hero === 'krit') s.hero = 'pun'; } } return s; }
const ago = at => { const m = Math.max(0, Math.round((Date.now() - at) / 60000)); return m < 2 ? tt('เมื่อกี้', 'just now') : m < 60 ? tt(`${m} นาทีที่แล้ว`, `${m} min ago`) : m < 2880 ? tt(`${Math.round(m / 60)} ชม. ที่แล้ว`, `${Math.round(m / 60)} h ago`) : tt(`${Math.round(m / 1440)} วันที่แล้ว`, `${Math.round(m / 1440)} days ago`); };
let list = [], marks = new Map(), last = null, state = '', tab = 'all', open = '', find = '', busy = false, start = 0;
const nameOf = s => s.nick || nameless(s.pid);
async function load(more) {
  if (state === 'wait') return; state = 'wait'; draw(); try { const [p, m] = await Promise.all([G.people(more ? last : null), more ? marks : G.marks()]), ids = new Set(more ? list.map(q => q.uid) : []); list = [...(more ? list : []), ...p.list.filter(q => !ids.has(q.uid))]; marks = m; last = p.last; state = 'ok'; } catch (e) { state = /permission/i.test(String(e?.code || '')) ? 'rules' : 'net'; } draw();
}
async function act(q, k, why) { if (busy) return; busy = true; draw(); try { marks.set(q.uid, await G.punish(q.uid, k, why)); if (k !== 'unban') await G.dropLine(q.uid).catch(() => { }); sfx('stamp', { v: .6 }); toast({ krit: tt('เอากิตออกแล้ว', 'Krit was taken away'), reset: tt('รีเซ็ตเป็น 0 แล้ว', 'Set back to 0'), ban: tt('แบนแล้ว', 'Banned'), unban: tt('เลิกแบนแล้ว', 'No longer banned') }[k]); } catch (e) { toast(tt('ทำไม่ได้ เช็กเน็ตแล้วลองใหม่', 'That did not work. Check your connection and try again.')); } busy = false; draw(); }
const btn = (id, t, go, cls = '') => { const b = el('button', cls, t); b.type = 'button'; b.id = id; b.disabled = busy; b.onclick = go; return b; };
function card(q) {
  const sure = tt('แน่ใจนะ? แตะอีกครั้ง', 'Sure? Tap again'), go = k => () => act(q, k, reason.trim()), s = now(q), m = marks.get(q.uid), L = signs(s, q), li = el('li', (m?.ban ? 'ban' : L.length ? 'odd' : '') + (open === q.uid ? ' open' : '')), top = el('button', 'who'), d = el('span'), h = hero(s.hero), me = q.uid === G.user()?.uid; top.type = 'button'; top.id = 'pp-' + q.uid; top.setAttribute('aria-expanded', open === q.uid);
  d.append(el('b', '', nameOf(s) + (me ? tt(' (คุณ)', ' (you)') : '')), el('small', '', `${tt('เลเวล', 'Level')} ${s.lv || 0} · ${hours(s.secs || 0)} · ${ago(q.s.at || 0)}`)); if (m?.ban) d.append(el('em', 'bad', tt('โดนแบน', 'Banned'))); if (has(s)) d.append(el('em', 'k', tt('มีกิต', 'Krit'))); for (const [, t] of L) d.append(el('em', 'bad', t)); top.append(pic(h.id, h.color), d, coin(s.coins || 0)); top.onclick = () => { open = open === q.uid ? '' : q.uid; reason = ''; sfx('turn', { v: .4 }); draw(); }; li.append(top);
  const ban = id => m?.ban ? twice(btn(id, tt('เลิกแบน', 'Unban')), sure, go('unban')) : twice(btn(id, tt('แบน', 'Ban'), null, 'red'), sure, go('ban')); if (open !== q.uid) { if (!me) li.append(ban('pb-' + q.uid)); return li; } const b = el('div', 'more'), f = [[tt('บัญชี Google', 'Google account'), s.g?.e ? [s.g.n, s.g.e].filter(Boolean).join(' · ') : tt('จะเห็นเมื่อผู้เล่นเข้าเกมครั้งหน้า', 'Shown after this player’s next visit')], ...(s.g?.t ? [[tt('ล็อกอินครั้งแรก', 'First sign-in'), new Date(s.g.t).toLocaleString(tt('th-TH', 'en-GB'), { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })]] : []), [tt('ID ผู้เล่น', 'Player ID'), s.pid || '–'], [tt('เหรียญที่หาได้ทั้งหมด', 'Coins earned in total'), comma(n0(s.earned))], [tt('เหรียญที่ใช้ไป', 'Coins spent'), comma(n0(s.paid))], [tt('เหรียญจากของขวัญและการขาย', 'Coins from gifts and selling'), comma(n0(s.extra))], [tt('อัญเชิญทั้งหมด', 'Summons in total'), comma(n0(s.pulls) + n0(s.spins))], [tt('กิต', 'Krit'), how(s)]], dl = el('dl'); for (const [a, v] of f) dl.append(el('dt', '', a), el('dd', '', v)); if (s.imp) dl.append(el('dt', '', tt('ที่มา', 'Where from')), el('dd', '', tt('ย้ายเซฟมาจากเวอร์ชันเก่า', 'Save moved from the old version'))); b.append(dl);
  const wait = (m?.acts || []).some(a => a.m > (q.s.mo || 0)); if (wait) b.append(el('p', 'note', tt('จะมีผลเมื่อผู้เล่นคนนี้ออนไลน์ครั้งหน้า', 'Takes effect as soon as this player is online again.'))); if (m?.ban && m.why) b.append(el('p', 'note', tt('เหตุผล: ', 'Reason: ') + m.why));
  const lab = el('label'), i = el('input'); i.id = 'pp-why'; i.type = 'text'; i.maxLength = 120; i.autocomplete = 'off'; i.value = reason; i.oninput = () => { reason = i.value; }; lab.htmlFor = 'pp-why'; lab.append(el('span', '', tt('เหตุผล (ผู้เล่นจะเห็น ไม่ใส่ก็ได้)', 'Reason (the player sees it, optional)')), i); b.append(lab);
  const r = el('div', 'acts'); if (has(s)) r.append(twice(btn('pp-krit', tt('เอากิตออก', 'Take Krit away')), sure, go('krit'))); if (played(s)) r.append(twice(btn('pp-reset', tt('รีเซ็ตเป็น 0', 'Set back to 0')), sure, go('reset'))); if (!me) r.append(ban(m?.ban ? 'pp-unban' : 'pp-ban'));
  if (s.pid) r.append(btn('pp-mail', tt('ส่งจดหมาย', 'Send mail'), () => { adTab('t'); $('#ad-to').value = s.pid; $('#ad-name').value = s.nick || ''; $('#ad-mail').scrollIntoView({ block: 'start' }); })); b.append(r); li.append(b); return li;
}
let reason = '';
const TABS = [['all', 'ทั้งหมด', 'All', () => true], ['odd', 'น่าสงสัย', 'Looks wrong', q => signs(now(q), q).length], ['krit', 'มีกิต', 'Has Krit', q => has(now(q))], ['ban', 'โดนแบน', 'Banned', q => marks.get(q.uid)?.ban]];
// two pages for the admin on the website: the players, and everything else
let page = 'p'; const adTab = k => { page = k; const on = G.on() && who.owner; if (!on) page = 't'; $('#ad-tabs').hidden = !on; for (const q of ['p', 't']) { $('#ad-' + q).hidden = q !== page; $('#at-' + q).setAttribute('aria-selected', q === page); } if (!on) page = 'p'; };
export function drawPeople() { const o = $('#ad-people'), z = $('#ad-over'); o.hidden = z.hidden = !G.on() || !who.owner; adTab(page); if (o.hidden) return; if (!state) { load(); return; } draw(); }
function draw() {
  if (shown() !== 'admin') return; const o = $('#pp-list'), hit = document.activeElement?.id === 'pp-why'; $('#pp-tabs').replaceChildren(...TABS.map(([k, th, en, f]) => { const b = btn('pt-' + k, tt(th, en) + (list.length ? ` ${list.filter(f).length}` : ''), () => { tab = k; sfx('turn', { v: .4 }); draw(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', tab === k); return b; }));
  const t = find.trim().toLowerCase(), F = TABS.find(q => q[0] === tab)[3], L = list.filter(F).filter(q => !t || nameOf(q.s).toLowerCase().includes(t) || [q.s.pid, q.s.g?.n, q.s.g?.e].some(x => String(x || '').toLowerCase().includes(t))); o.replaceChildren(...L.map(card)); $('#pp-more').hidden = !last || state !== 'ok'; $('#pp-load').disabled = state === 'wait';
  $('#pp-note').textContent = state === 'wait' ? tt('กำลังโหลด…', 'Loading…') : state === 'rules' ? tt('ฐานข้อมูลยังไม่ให้ดู: วางกฎใหม่ในหน้า Rules ของ Firestore แล้วกด Publish จากนั้นกดโหลดใหม่', 'The database does not allow this yet. Paste the new rules on the Firestore Rules page, press Publish, then press Reload here.') : state === 'net' ? tt('โหลดไม่ได้ เช็กเน็ตแล้วกดโหลดใหม่', 'Could not load. Check your connection and press Reload.') : L.length ? '' : tt('ไม่มีใครในรายการนี้', 'Nobody in this list.'); if (hit) $('#pp-why')?.focus();
  $('#ov-go').disabled = start === 1 || $('#ov-in').value.trim().toUpperCase() !== 'RESET';
}
export function initPeople2() {
  for (const k of ['p', 't']) $('#at-' + k).onclick = () => { sfx('turn', { v: .5 }); adTab(k); $('#admin .body').scrollTo(0, 0); };
  $('#pp-find').oninput = e => { find = e.target.value; draw(); }; $('#pp-load').onclick = () => { sfx('turn', { v: .5 }); load(); }; $('#pp-more').onclick = () => load(true); $('#ov-in').oninput = () => draw();
  $('#ad-over').addEventListener('submit', async e => { e.preventDefault(); if (start || $('#ov-go').disabled) return; start = 1; $('#ov-msg').textContent = tt('กำลังรีเซ็ต…', 'Working…'); draw(); try { await G.startOver(); $('#ov-in').value = ''; $('#ov-msg').textContent = tt('เรียบร้อย ทุกคนเริ่มใหม่จาก 0 แล้ว กำลังโหลดเกมใหม่…', 'Done. Everyone starts from 0. The game reloads now…'); sfx('fanfare', { v: .5 }); setTimeout(() => location.reload(), 1800); } catch (x) { start = 0; $('#ov-msg').textContent = /permission/i.test(String(x?.code || '')) ? tt('วางกฎใหม่ในหน้า Rules ของ Firestore ก่อน แล้วลองอีกครั้ง', 'Publish the new rules on the Firestore Rules page first, then try again.') : tt('ไม่สำเร็จ เช็กเน็ตแล้วลองใหม่', 'It did not work. Check your connection and try again.'); draw(); } });
  on('owner', () => { if (!who.owner) { state = ''; list = []; marks = new Map(); last = null; open = ''; } });
}
void save;
