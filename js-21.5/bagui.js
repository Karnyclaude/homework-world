// Things in the bag: the Items tab, the quick-food button, what you just picked up, and the meal that is working
import { S } from './state.js';
import { save, store, tt, on, emit } from './util.js';
import { ITEMS, DISH, good, label, has, eat, sellGood, wait, meal, FULL } from './goods.js';
import { el, ico, foe, foeName, tile, chips, usedIn, coinTag, bulk } from './goodsui.js';
import { whoDrops } from './goods.js';
import { addCoins } from './skins.js';
import { sfx } from './audio.js';
const $ = s => document.querySelector(s); let sel = '', say = () => { };
export const initItems = toast => { say = toast; };
const GROUPS = () => [[tt('อาหาร', 'Food'), Object.keys(DISH)], [tt('วัตถุดิบ', 'Ingredients'), Object.keys(ITEMS).filter(k => !ITEMS[k].gem)], [tt('ของมีค่า', 'Treasures'), Object.keys(ITEMS).filter(k => ITEMS[k].gem)]];
export function drawItems() {
  const box = $('#items'), top = box.scrollTop; box.textContent = ''; const all = GROUPS().map(([t, L]) => [t, L.filter(has)]), mine = all.flatMap(q => q[1]); if (!mine.includes(sel)) sel = mine[0] || '';
  if (!mine.length) { const e = el('div', 'nothing'); e.append(ico('rice', 'ghost'), el('p', '', tt('กระเป๋ายังว่าง ล้มสัตว์ประหลาดแล้วเดินไปเก็บของที่มันทำตก', 'Your bag is empty. Beat monsters and walk over what they drop.'))); box.append(e); }
  for (const [t, L] of all) { if (!L.length) continue; const g = el('div', 'grid'); for (const id of L) { const b = tile(id, 'it-' + id, { n: has(id), on: sel === id, tag: DISH[id] && save.meal === id ? tt('ปุ่มลัด', 'Quick') : '' }); b.onclick = () => { sel = id; sfx('turn', { v: .35 }); drawItems(); }; g.append(b); } box.append(el('h3', '', t), g); if (L.some(k => ITEMS[k]?.gem)) { const J = L.filter(k => !usedIn(k).length), n = J.reduce((s, k) => s + has(k), 0); if (n > 1) box.append(bulk('gem-all', tt(`ขายของมีค่าทั้งหมด ${n} ชิ้น`, `Sell all ${n} treasures`), J.reduce((s, k) => s + has(k) * good(k).sell, 0), () => { const c = J.reduce((s, k) => s + sellGood(k, has(k)), 0); if (!c) return; addCoins(c); store(); sfx('coin', { v: .7 }); say(tt(`ขายแล้ว ได้ ${c.toLocaleString('en-US')} เหรียญ`, `Sold for ${c.toLocaleString('en-US')} coins`)); drawItems(); emit('bag'); })); } /* a treasure that a recipe needs is not in it */ }
  box.scrollTop = top; detail();
}
function detail() {
  const o = $('#item'); o.textContent = ''; o.hidden = !sel; if (!sel) return; const id = sel, g = good(id), d = DISH[id], n = has(id), B = (i, t, f, c = '') => { const b = el('button', c, t); b.type = 'button'; b.id = i; b.onclick = f; acts.append(b); return b; }, acts = el('div', 'acts');
  const H = el('div', 'head'), T = el('div'); H.style.setProperty('--c', g.c); T.append(el('h4', '', label(id)), el('small', '', tt(`มี ${n} ชิ้น`, `You have ${n}`))); H.append(ico(id), T); o.append(H, el('p', '', tt(...g.say)));
  if (d) { o.append(chips(d)); } else { const w = whoDrops(id), u = usedIn(id); if (w.length) { const r = el('div', 'from'); r.append(el('small', '', tt('ได้จาก', 'Dropped by'))); for (const f of w) { const i = foe(f); i.title = foeName(f); i.setAttribute('role', 'img'); i.setAttribute('aria-label', foeName(f)); r.append(i); } o.append(r); } if (u.length) { const r = el('div', 'from'); r.append(el('small', '', tt('ใช้ทำ', 'Used in'))); for (const k of u) { const i = ico(k); i.title = label(k); i.setAttribute('role', 'img'); i.setAttribute('aria-label', label(k)); r.append(i); } o.append(r); } }
  if (d) { if (S.screen === 'play' && !S.arena) B('item-eat', tt('กินเลย', 'Eat'), () => { if (tryEat(id)) drawItems(); }, 'yes'); if (save.meal !== id) B('item-quick', tt('ใส่ปุ่มลัด', 'Quick button'), () => { save.meal = id; store(); sfx('penclick', { v: .5 }); drawItems(); }); }
  const s = q => { const c = sellGood(id, q); if (!c) return; addCoins(c); store(); sfx('coin', { v: .7 }); say(tt(`ขายแล้ว ได้ ${c} เหรียญ`, `Sold for ${c} coins`)); drawItems(); emit('bag'); }; B('item-sell', tt('ขาย 1', 'Sell 1'), () => s(1), 'sell').append(coinTag(g.sell, 1)); if (n > 1) B('item-sellall', tt(`ขายทั้ง ${n}`, `Sell all ${n}`), () => s(n), 'sell').append(coinTag(g.sell * n, 1)); o.append(acts);
}
export const pickItem = id => { sel = id; };
// eating, from the bag or with the button
function tryEat(id) { const me = S.me, d = DISH[id]; if (me.hp >= me.max && !d.min) { say(tt('เลือดเต็มอยู่แล้ว เก็บไว้กินทีหลัง', 'Your health is full. Save it for later.')); sfx('beep', { v: .4, r: .8 }); return false; } const r = eat(id); if (r === 'ok') { say(tt(`อร่อย! ${d.th}`, `Yum! ${d.en}`)); return true; } if (r === 'full') say(tt('เคี้ยวอยู่ รอแป๊บ', 'Still chewing, wait a moment')); sfx('beep', { v: .4, r: .8 }); return false; }
export function quickEat() { const id = quick(); if (!id) { say(tt('ยังไม่มีอาหาร ไปทำที่จุดทำอาหารก่อน', 'No food yet. Cook something at a food station.')); sfx('beep', { v: .4, r: .8 }); return; } tryEat(id); }
const quick = () => { if (save.meal && has(save.meal)) return save.meal; const k = Object.keys(DISH).find(k => has(k)); if (k) save.meal = k; return k || ''; };

// ---- on the screen while you play ----
const now = {}, put = (k, v, f) => { if (now[k] !== v) { now[k] = v; f(v); } }; const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export function foodHud() {
  const id = S.arena ? '' : quick(), n = id ? has(id) : 0, w = wait(), m = meal(); put('q', id, v => { const b = $('#t-eat'); b.classList.toggle('none', !v); b.querySelector('i')?.remove(); if (v) b.prepend(ico(v)); b.setAttribute('aria-label', v ? tt('กิน ', 'Eat ') + label(v) : tt('กินอาหาร', 'Eat')); }); put('n', n, v => { $('#t-eat b').textContent = v || ''; }); put('w', w > 0 ? Math.ceil(w / FULL * 60) / 60 : 0, v => $('#t-eat').style.setProperty('--k', v));
  put('m', m ? m.id : '', v => { const e = $('#meal'); e.hidden = !v; e.querySelector('i')?.remove(); if (v) { e.prepend(ico(v)); e.title = label(v); } }); if (m) put('mt', Math.ceil(m.dur - m.t), v => { $('#meal b').textContent = mmss(v); $('#meal').classList.toggle('low', v < 11); });
}
export const foodReset = () => { for (const k in now) delete now[k]; };
const rows = []; let news = new Set();
on('found', id => news.add(id)); on('gain', (id, n) => {
  const box = $('#gain'), t = performance.now(); let r = rows.find(r => r.id === id && t - r.at < 2600); if (r) { r.n += n; r.at = t; r.b.textContent = `+${r.n}`; r.e.classList.remove('hop'); void r.e.offsetWidth; r.e.classList.add('hop'); } else { const e = el('div', 'got'), b = el('b', '', `+${n}`); e.style.setProperty('--c', good(id).c); e.append(ico(id), b, el('span', '', label(id))); if (news.has(id)) e.append(el('em', '', tt('ใหม่!', 'New!'))); r = { id, n, at: t, e, b }; rows.push(r); box.append(e); while (rows.length > (innerHeight < 431 ? 3 : 5)) rows.shift().e.remove(); } news.delete(id); clearTimeout(r.to); r.to = setTimeout(() => { r.e.classList.add('bye'); setTimeout(() => { r.e.remove(); const i = rows.indexOf(r); if (i >= 0) rows.splice(i, 1); }, 260); }, 2700);
});
on('hungry', id => say(tt(`ฤทธิ์ของ${label(id)}หมดแล้ว`, `${label(id)} has worn off`)));
