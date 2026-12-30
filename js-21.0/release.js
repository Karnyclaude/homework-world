// What players may see already. The page itself says it, in <meta name="release" content="krit">.
// Until "krit" stands there, only the admin sees Krit and his banner. The button on the admin screen publishes the same page again with the word in it
import { save, emit } from './util.js';
import { who, isBoss } from './account.js';
// when the limited banners end, 23:59 Thai time: Krit's on 3 January, Karn's on 31 January 2027
export const ENDS = { krit: Date.UTC(2027, 0, 3, 16, 59), karn: Date.UTC(2027, 0, 31, 16, 59) }, bannerOf = id => id === 'karnx' ? 'karn' : id;
const tag = () => document.querySelector('meta[name=release]'), words = () => (tag()?.content || '').split(/[\s,]+/).filter(Boolean);
export const released = id => id !== 'krit' || words().includes(id); // only Krit had to wait for the button
export const boss = () => who.owner && isBoss();
// limited characters: seen by everybody once released, before that by the admin only (or by whoever got one from the admin)
export const known = id => released(id) || boss() || !!save.heroes?.[id] || !!save.tickets?.[id];
let off = 0, skew = 0; export const clock = () => Date.now() + skew; // the server's time, whatever this device's clock says
export const now = () => Date.now() + off, over = id => now() >= ENDS[bannerOf(id)];
// a clock that was set back does not make the banner longer: the later one of this device's clock and the server's counts
export async function askTime() { try { const r = await fetch('data/changes.json', { cache: 'no-store' }), d = Date.parse(r.headers.get('date') || ''); if (d) { off = Math.max(0, d - Date.now()); skew = Math.abs(d - Date.now()) > 9e5 ? d - Date.now() : 0; } if (off > 6e4) emit('banner'); } catch (e) { /* the clock of this device it is */ } }
export const open = id => (released(id) || boss()) && !!ENDS[bannerOf(id)] && !over(id);
export const setFlag = on => { const m = tag(); if (m) m.content = on ? 'krit' : ''; }; // for the tests

// ---- the button ----
const FLAG = /<meta name="release" content="[^"]*">/;
// 'ok', or why it did not work: 'who' (not the owner's login, or not allowed here), 'busy' (the page changed a moment ago), 'net'
export async function publish(on) {
  if (!boss()) return 'who'; let a = null, html = ''; try { a = window.claude?.use ? await claude.use('artifact') : null; } catch (e) { a = null; } if (!a?.publish) return 'who';
  try { const r = await fetch('data/page.txt', { cache: 'no-store' }); if (!r.ok) return 'net'; html = await r.text(); } catch (e) { return 'net'; }
  if (!/^<!doctype html>/i.test(html) || !FLAG.test(html) || !/<\/html>\s*$/i.test(html)) return 'net'; html = html.replace(FLAG, `<meta name="release" content="${on ? 'krit' : ''}">`);
  try { await a.publish(html); return 'ok'; } catch (e) { const c = String(e?.code || e?.name || '') + ' ' + String(e?.message || ''); return /conflict/i.test(c) ? 'busy' : /writer|grant|disabled|denied|permission|owner/i.test(c) ? 'who' : 'net'; }
}
