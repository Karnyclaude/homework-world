// "What's new": the list of changes, from data/changes.json. An entry that waits for a release is only shown once that is out (the admin sees it before, marked as a draft)
import { set, storeSet, store, tt, on } from './util.js';
import { S } from './state.js';
import { flush } from './account.js';
import { released, boss } from './release.js';
import { $, $$, shown, toast } from './ui.js';
import { el } from './skinui.js';
let list = null, asked = 0;
const see = () => (list || []).filter(e => !e.need || released(e.need) || boss()), out = () => see().filter(e => !e.need || released(e.need));
export async function loadNews() { if (list || asked) return; asked = 1; try { const r = await fetch('data/changes.json'); const a = r.ok ? await r.json() : null; if (Array.isArray(a?.list)) { list = a.list; dot(); if (shown() === 'news') drawNews(); } else asked = 0; } catch (e) { asked = 0; } }
function dot() { const d = $('#b-news .dot'), top = out()[0]; if (d) d.hidden = !top || set.news === top.id; }
const day = d => { try { return new Date(d + 'T12:00:00').toLocaleDateString(tt('th-TH-u-ca-gregory', 'en-GB'), { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return d; } };
export function drawNews() {
  loadNews(); const o = $('#newslist'), last = set.news, L = see(); if (!list) { o.replaceChildren(el('p', '', tt('กำลังโหลด…', 'Loading…'))); return; } let fresh = last === undefined ? false : true;
  o.replaceChildren(...L.map(e => { const draft = e.need && !released(e.need); if (e.id === last) fresh = false; const c = el('article', 'news' + (draft ? ' draft' : '')), h = el('header'), u = el('ul'); h.append(el('b', '', e.id), el('h3', '', tt(...e.title)), el('small', '', day(e.date))); if (draft) h.append(el('em', '', tt('ยังไม่ปล่อย เห็นเฉพาะแอดมิน', 'Not released. Only you see this'))); else if (fresh && L.some(q => q.id === last)) h.append(el('em', '', tt('ใหม่', 'New'))); for (const i of e.items) u.append(el('li', '', tt(...i))); c.append(h, u); return c; }));
  const top = out()[0]; if (top && set.news !== top.id) { set.news = top.id; storeSet(); } dot();
}
// a page that stays open for hours, or an old copy in the browser: look now and then whether a newer version is out, and offer it. The folder of the code carries the version
const running = () => /js-([\w.]+)\//.exec(document.querySelector('script[type=module][src*="js-"]')?.src || '')?.[1] || ''; let looked = 0, newer = '';
export async function lookNew(force) {
  const mine = window.RUNS || running(); if (!mine || newer || force !== true && looked && performance.now() - looked < 300000) return; looked = performance.now(); let v = ''; try { const r = await fetch(location.pathname + '?look=' + Date.now(), { cache: 'no-store' }); v = r.ok ? /js-([\w.]+)\/main\.js/.exec(await r.text())?.[1] || '' : ''; } catch (e) { return; }
  if (!v || v === mine) return; newer = v; for (const b of $$('.newver')) b.hidden = false; if (S.screen === 'play') toast(tt('มีเวอร์ชันใหม่แล้ว กดหยุดพักเพื่ออัปเดต', 'A new version is out. Open the pause menu to update.'));
}
export function initNews() { for (const b of $$('.newver')) b.addEventListener('click', async () => { b.disabled = true; store(); try { await Promise.race([flush(), new Promise(r => setTimeout(r, 4000))]); } catch (e) { /* the save on this device is there */ } location.reload(); }); setTimeout(lookNew, 20000); setInterval(lookNew, 600000); document.addEventListener('visibilitychange', () => { if (!document.hidden) lookNew(); }); loadNews(); on('owner', () => { dot(); if (shown() === 'news') drawNews(); }); on('account', () => { if (shown() === 'news') drawNews(); }); }
