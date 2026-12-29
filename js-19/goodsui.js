// Small pieces that the bag, the kitchen and the quest book share: icons, what a dish needs, what it does
import { ITEMS, DISH, ORDER, FOES, good, label, has, effects, known, whoDrops, DROPS } from './goods.js';
import { TYPE } from './enemies.js';
import { tt } from './util.js';
export const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.textContent = x; return e; };
export { FOES };
export const ico = (id, c = '') => { const i = el('i', 'gi ' + c), n = ORDER.indexOf(id); i.style.backgroundPosition = `${(n % 8) / 7 * 100}% ${Math.floor(n / 8) / 3 * 100}%`; return i; };
export const foe = (id, c = '') => { const i = el('i', 'fi ' + c); i.style.backgroundPosition = `${FOES.indexOf(id) / (FOES.length - 1) * 100}% 0`; return i; };
export const foeName = id => tt(TYPE[id].th, TYPE[id].en);
export const coinTag = (n, plus) => { const s = el('span', 'price'); s.append(el('i', 'coin'), (plus ? '+' : '') + String(n).replace(/\B(?=(\d{3})+$)/g, ',')); return s; };
// a tile in a grid. o: { n, dim, on, tag, text }
export const tile = (id, key, o = {}) => { const b = el('button', 'tile' + (o.dim ? ' dim' : '')); b.type = 'button'; b.id = key; b.style.setProperty('--c', good(id).c); b.setAttribute('aria-pressed', !!o.on); b.append(ico(id), el('span', '', o.text ?? label(id))); if (o.n) b.append(el('b', 'n', '×' + o.n)); if (o.tag) b.append(el('em', '', o.tag)); return b; };
export const chips = d => { const u = el('ul', 'fx'); for (const [k, t] of effects(d)) u.append(el('li', k, t)); return u; };
// what goes into a dish; missing things are red and say who drops them
export const needs = (id, where = true) => { const u = el('ul', 'needs'); for (const [k, n] of Object.entries(DISH[id].need)) { const li = el('li', has(k) >= n ? 'ok' : ''), d = el('div'); d.append(el('b', '', label(k))); if (where) { const w = el('small'); w.append(tt('ได้จาก', 'From')); for (const f of whoDrops(k).slice(0, 4)) { const i = foe(f); i.title = foeName(f); i.setAttribute('role', 'img'); i.setAttribute('aria-label', foeName(f)); w.append(i); } d.append(w); } li.append(ico(k), d, el('strong', '', `${has(k)}/${n}`)); u.append(li); } return u; };
export const usedIn = id => Object.keys(DISH).filter(k => DISH[k].need?.[id]);
export const dropsOf = type => Object.keys(DROPS[type] || {});
void ITEMS; void known;
