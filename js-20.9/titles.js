// Titles beside a player's name. "Pro" belongs to everybody at the highest level. All the others are given by the admin:
// state/titles in the database holds { u: { player: ['playtester', 'c3:Own text'] } }. Everybody may read it, only the admin may write it,
// so nobody can put a title on themselves. A player only chooses which of their titles to show ('ti' in their line on the leaderboard)
import { save, store, tt, on, emit, MAXLV } from './util.js';
import { cloud, isCloud, clean } from './account.js';
import * as G from './google.js';
import { sfx } from './audio.js';
import { $, shown, toast } from './ui.js';
import { el } from './skinui.js';
export const MOST = 6, LONG = 16, TONES = 6, NONE = '-', FIXED = ['playtester', 'pro'];
const NAME = { pro: 'Pro', playtester: 'Playtester' };
export const own = (text, tone) => { const t = clean(String(text || '')); return t ? `c${Math.max(0, Math.min(TONES - 1, Math.floor(Number(tone)) || 0))}:${t}` : ''; };
const known = id => typeof id === 'string' && (!!NAME[id] && Object.hasOwn(NAME, id) || /^c[0-5]:./.test(id) && clean(id.slice(3)) === id.slice(3)), fit = L => (Array.isArray(L) ? L : []).filter((id, i, A) => known(id) && A.indexOf(id) === i).slice(0, MOST);
export const wordOf = id => NAME[id] || id.slice(3);
export const badge = id => el('span', `title t-${NAME[id] ? id : id.slice(0, 2)}`, wordOf(id));
let all = {}, got = 0; const web = () => cloud.via === 'google' && cloud.state === 'ready', me = () => web() && isCloud() ? G.user()?.uid : '';
// the titles of a player: the newest gift first, then what the level earns
export const given = uid => fit(all[uid]);
const list = (L, lv) => { const o = [...L].reverse(); if (lv >= MAXLV && !o.includes('pro')) o.push('pro'); return o; }, pick = (L, want) => want === NONE ? '' : L.includes(want) ? want : L[0] || '';
export const titleOf = (uid, lv, want) => pick(list(given(uid), lv), want);
export const mine = () => list(isCloud() ? fit(save.titles) : [], save.lv), myTitle = () => pick(mine(), save.title), choice = () => { const L = mine(); return save.title === NONE || L.includes(save.title) ? save.title : ''; };
// puts the badge behind a name
export const tag = (b, id) => { if (id) b.append(' ', badge(id)); return b; };
const hello = id => { sfx('fanfare', { v: .5 }); toast(tt(`ได้ฉายาใหม่: ${wordOf(id)}! เลือกฉายาที่จะโชว์ได้ในหน้าบัญชี`, `New title: ${wordOf(id)}! You choose which title to show on the account screen.`)); };
export async function fetchTitles(gap = 0) {
  if (!G.on() || !G.loaded() || Date.now() - got < gap) return; got = Date.now(); try { all = await G.titles(); } catch (e) { got = 0; return; }
  const u = me(); if (u) { const L = given(u), old = fit(save.titles), fresh = L.filter(id => !old.includes(id)); if (L.join('\n') !== old.join('\n')) { save.titles = L; store(); } if (fresh.length) hello(fresh.at(-1)); } emit('titles');
}
export async function give(uid, id, yes) { all = await G.setTitles(uid, L => { const o = fit(L).filter(q => q !== id); return yes ? [...o, id].slice(-MOST) : o; }); if (uid === me()) { save.titles = given(uid); store(); } emit('titles'); }
export function choose(id) { save.title = id; store(); sfx('turn', { v: .5 }); emit('titles', 'mine'); }
// the account screen: which one to show
export function drawTitles() {
  const o = $('#acc-title'); if (!o || shown() !== 'account') return; const L = mine(), now = myTitle(), row = el('div', 'titles'); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', tt('ฉายา', 'Title'));
  const add = (id, face, sel) => { const b = el('button', 'tpick'); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', sel); b.id = 'ti-' + (id === NONE ? 'none' : NAME[id] ? id : 'c' + L.indexOf(id)); b.append(face); b.onclick = () => choose(id); row.append(b); };
  if (L.length) { add(NONE, el('span', 'title', tt('ไม่โชว์', 'None')), !now); for (const id of L) add(id, badge(id), now === id); }
  const note = el('p'); for (const t of [L.length ? tt('โชว์ข้างชื่อบนกระดานอันดับ', 'Shown beside your name on the leaderboard.') : tt('ยังไม่มีฉายา', 'You have no title yet.'), ...(L.includes('pro') ? [] : [tt(`เลเวล ${MAXLV.toLocaleString()} จะได้ฉายา Pro`, `Reach level ${MAXLV.toLocaleString()} for the title Pro.`)]), tt('ฉายาอื่นได้จากแอดมิน', 'Other titles come from the admin.')]) note.append(el('span', '', t), ' ');
  o.replaceChildren(el('h3', '', tt('ฉายา', 'Title')), ...(L.length ? [row] : []), note);
}
export function initTitles() {
  on('cloud', s => { if (s === 'ready' || s === 'login') fetchTitles(4000); if (s === 'login') got = 0; }); on('titles', drawTitles); on('account', () => { drawTitles(); fetchTitles(); });
  on('stored', () => { if (save.lv >= MAXLV && !save.pro) { save.pro = 1; hello('pro'); emit('titles', 'mine'); } }); setInterval(() => { if (!document.hidden && web()) fetchTitles(240000); }, 60000);
}
