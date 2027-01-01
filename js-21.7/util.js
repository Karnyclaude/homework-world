// Small maths helpers, seeded noise, language and the save file
export const PI = Math.PI, TAU = PI * 2;
export const MAXLV = 1000;
export const cl = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const mix = (a, b, k) => a + (b - a) * k;
export const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const hsh = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
export const damp = (a, b, r, dt) => mix(a, b, 1 - Math.exp(-r * dt));
export const wrap = a => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
export const turn = (a, b, r, dt) => a + wrap(b - a) * (1 - Math.exp(-r * dt));
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const eo = x => 1 - Math.pow(1 - cl(x), 3);
export const back = x => { x = cl(x); const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };

const h2 = (x, y) => { let n = Math.imul(x, 374761393) + Math.imul(y, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y) => {
  const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v);
  return mix(mix(h2(i, j), h2(i + 1, j), a), mix(h2(i, j + 1), h2(i + 1, j + 1), a), b) * 2 - 1;
};
export const fbm = (x, y, o = 4) => { let s = 0, a = .5; for (let i = 0; i < o; i++) { s += a * noise(x, y); x = x * 2.03 + 17.3; y = y * 2.03 - 9.1; a *= .5; } return s; };
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// ---- files over a weak connection: what does not arrive is asked for again, with longer and longer breaks. A file that does not exist (404) is not ----
export const again = async (get, most = 6) => { for (let n = 0; ; n++) try { return await get(n); } catch (e) { if (e?.gone || n + 1 >= most) throw e; emit('weak', n); await new Promise(r => { const t = setTimeout(r, Math.min(6000, 500 * 2 ** n) * (.75 + Math.random() * .5)); if (!navigator.onLine) addEventListener('online', () => { clearTimeout(t); r(); }, { once: true }); }); } };
export const getJson = (u, most) => again(n => fetch(u, n > 1 ? { cache: 'reload' } : {}).then(r => { if (r.ok) return r.json(); const e = Error(u.split('/').pop() + ' ' + r.status); e.gone = r.status === 404; throw e; }), most);

// ---- settings and saves. Every player account has its own save; without an account the first key is used ----
const KEY = 'kruboy-homework-world', dev = (navigator.language || 'th').toLowerCase().startsWith('th') ? 'th' : 'en';
const touch = matchMedia('(pointer: coarse)').matches;
export const DEF_SET = { lang: dev, gfx: 'auto', music: .6, sfx: .8, voice: 1, cam: 1, invert: false, btn: 1, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, auto: true, keep: false, nums: true, fps: false, buzz: false }; // auto: the camera swings behind you (touch, controller), keep: go on sprinting after a dash
// season: how often the admin has started the game over for everyone. A save from an earlier season starts at 0
export let season = 0; try { season = Math.max(0, Math.floor(Number(JSON.parse(localStorage.getItem(KEY + '-season')))) || 0); } catch (e) { /* the first one */ }
const NEW = () => ({ v: 1, hero: 'pun', lv: 0, xp: 0, pencils: [], chests: [], way: ['school'], quest: 0, qn: 0, pos: null, bosses: {}, kills: 0, time: .32, intro: false, coins: 0, skins: {}, wear: {}, tickets: {}, heroes: {}, pity: 0, pity10: 0, pid: '', got: [], codes: [], gifts: [], side: {}, bits: {}, track: '', day: null, bag: {}, seen: {}, meal: '', cook: {}, beat: {}, claim: {}, secs: 0, earned: 0, pulls: 0, spins: 0, swaps: 0, tr: [], rest: {}, paid: 0, extra: 0, k0: 0, kr: [], kn: [], ss: season, mo: 0 }); // side: jobs for friends, bits: what was already collected for them, track: the job you follow, day: today's homework · got: letters already opened, codes: gift codes already used
// secs: time played, earned: every boy coin ever earned by playing (both are for the leaderboard)
// what the admin looks at: pulls and spins: summons made, swaps: steps of trades, tr: the last trades, paid: coins spent, extra: coins from gifts and sold things, k0: what was there before these were counted, kr: how Krit came, kn: how ??? came, ss: season, mo: the last thing the admin did to this save, g: the Google account (n name, e email, t first sign-in), only for the admin's list
// rest: who is beaten or hurt right now, by the real clock: { boy: { back } or { left, stage, until }, 'x,z of a strong monster': { back }, rush (the coin rush on the farm): { until, back } }
// bag: { item: how many }, seen: items you ever had, meal: the food on the quick button, cook: { dish: [times, perfect] }, beat: { monster: how many }, claim: rewards already taken from the quest book
export let save = NEW(), set = { ...DEF_SET };
export const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
export const write = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); return true; } catch (e) { return false; } };
// acc.cur: the account that is signed in ('' = none) · acc.list: { id, name, pin, hero, lv }
export const acc = { v: 1, cur: '', list: [] }; { const a = read(KEY + '-acc'); if (a && a.v === 1 && Array.isArray(a.list)) { acc.list = a.list.filter(q => q && q.id && typeof q.name === 'string'); acc.cur = acc.list.some(q => q.id === a.cur) ? a.cur : ''; } }
export const storeAcc = () => !gone && write(KEY + '-acc', acc);
// whatever is broken in a save (a number where a list belongs, text where a number belongs) is left out, so one bad field never stops the game or the admin's list of players
const MORE = { nick: '', title: '', titles: [], tips: [], hunts: 0, huntLv: 0, upto: 0, at: 0, g: {} }, isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export const sound = a => { const B = { ...NEW(), ...MORE }; for (const k of Object.keys(a)) { if (!Object.hasOwn(B, k)) continue; const v = a[k], d = B[k]; if (k === 'pos' ? v === null || Array.isArray(v) || isObj(v) : k === 'day' ? v === null || isObj(v) && Array.isArray(v.p) && Number.isFinite(v.d) : Array.isArray(d) ? Array.isArray(v) : isObj(d) ? isObj(v) : typeof d === 'number' ? Number.isFinite(v) && (v >= 0 || k === 'k0') : typeof d === 'boolean' || typeof v === typeof d) continue; delete a[k]; } for (const k of ['kr', 'kn', 'tr', 'gifts']) if (a[k]) a[k] = a[k].filter(isObj); return a; };
const slot = id => KEY + (id ? '-acc-' + id : ''), fit = a => isObj(a) && a.v === 1 && sound(a) ? { ...NEW(), ss: 0, ...a, earned: a.earned ?? guess(a), k0: a.k0 ?? start0(a) } : null;
export const start0 = a => Math.round((a.coins || 0) + (a.paid || 0) - (a.extra || 0) - (a.earned ?? guess(a))); // coins that were there before the counting began
export const made = a => (a?.pulls || 0) + (a?.spins || 0) + (a?.swaps || 0); // summons of all kinds and steps of trades: this number only goes up
// a save from before the leaderboard: count the coins from what was beaten, opened and finished
export function guess(a) { const n = v => Object.values(v || {}).reduce((s, x) => s + (Number(x) || 0), 0), boss = n(a.bosses); return Math.round(Math.max(0, (a.kills || 0) - boss) * 6 + boss * 120 + (a.chests?.length || 0) * 50 + Object.values(a.side || {}).filter(x => x === 15).length * 95 + Math.max(0, (a.quest || 0) - 9) * 60); }
// one tab plays at a time: the newest one. A tab that was left open stops and stores nothing any more; its old save would wipe out what was played in the new one
const TAB = Math.random().toString(36).slice(2, 10), OWNER = KEY + '-tab'; let gone = false, last = false, wrote = false; write(OWNER, TAB);
const leave = v => { if (gone) return; if (v) { last = true; emit('lastkeep'); last = false; } gone = true; emit('away'); };
export const away = () => { if (!gone) { const t = read(OWNER); if (t && t !== TAB) leave(); } return gone; };
addEventListener('storage', e => { if (e.key === OWNER) { if (e.newValue && read(OWNER) !== TAB) leave(true); } else if (e.key === slot(acc.cur) && !gone && !wrote) { const k = fit(read(e.key)); if (k && (k.at || 0) > (save.at || 0)) { save = k; emit('account'); } /* the last seconds of the tab that has just stopped */ } }); addEventListener('pageshow', e => { if (e.persisted) away(); });
{ const a = fit(read(slot(acc.cur))), b = read(KEY + '-set'); if (a) save = a; if (b) set = { ...set, ...b }; }
// force: an older state is put back on purpose. Otherwise a second tab with an older save can't bring back coins that were spent in the first one
export const store = force => { if (!last && away()) return false; wrote = true; if (!force) { const k = read(slot(acc.cur)); if (k && k.v === 1 && made(k) > made(save) && (k.mo || 0) >= (save.mo || 0) && (k.ss || 0) >= (save.ss || 0)) { save = fit(k); emit('othertab'); return false; } } save.at = Date.now(); const q = acc.list.find(q => q.id === acc.cur); if (q && (q.lv !== save.lv || q.hero !== save.hero)) { q.lv = save.lv; q.hero = save.hero; storeAcc(); } const ok = write(slot(acc.cur), save); emit('stored', ok); return ok; };
// change to the save of another account; give replaces what is in it
export const openSlot = (id, give) => { acc.cur = id; storeAcc(); save = fit(give) || fit(read(slot(id))) || NEW(); if (give) store(true); return save; };
export const peek = id => fit(read(slot(id)));
export const dropSlot = id => { if (!gone) try { localStorage.removeItem(slot(id)); } catch (e) { /* nothing stored */ } };
export const played = a => !!a && !!(a.lv || a.xp || a.quest || a.chests?.length || a.pencils?.length || a.kills || a.coins || Object.keys(a.skins || {}).length || Object.keys(a.tickets || {}).length || Object.keys(a.heroes || {}).length || Object.keys(a.side || {}).length || Object.keys(a.bag || {}).length || Object.keys(a.cook || {}).length);
export const storeSet = () => { try { localStorage.setItem(KEY + '-set', JSON.stringify(set)); } catch (e) { /* private mode: settings last until the page closes */ } };
export const resetSave = () => { const { pid, g, secs, earned, pulls, spins, swaps, tr, paid, extra, ss, mo, got, codes, upto } = save; save = { ...NEW(), pid, ...(g ? { g } : {}), secs, earned, pulls, spins, swaps, tr, paid, extra, ss, mo, got, codes, upto }; save.k0 = start0(save); store(true); };
// back to 0 by the admin: only the address, the name and which gifts were opened stay
export const blank = s => ({ ...NEW(), hero: 'pun', mo: s.mo || 0, ...(s.pid ? { pid: s.pid } : {}), ...(s.nick ? { nick: s.nick } : {}), ...(s.g ? { g: s.g } : {}), got: s.got || [], codes: s.codes || [], ...(s.upto ? { upto: s.upto } : {}) });
// a new season: every save on this device from an earlier one goes. true if there was progress
export function newSeason(n) {
  if (!(n > season)) return false; season = n; write(KEY + '-season', n); let had = played(save) && (save.ss || 0) < n; for (const id of ['', ...acc.list.map(q => q.id)]) { const s = read(slot(id)); if (id === acc.cur || !s || (s.ss || 0) >= n) continue; had ||= played(s); dropSlot(id); }
  acc.list = acc.list.filter(q => q.cloud || q.id === acc.cur); if ((save.ss || 0) < n) { save = blank(save); store(true); } storeAcc(); return had;
}
export const swap = s => { save = fit(s) || NEW(); store(true); return save; }; // the mail address and the numbers on the leaderboard stay the same
export const isTouch = () => touch;
export const tt = (th, en) => set.lang === 'th' ? th : en;

// ---- tiny event bus ----
const subs = {};
export const on = (k, f) => { (subs[k] = subs[k] || []).push(f); };
export const emit = (k, ...a) => { for (const f of subs[k] || []) try { f(...a); } catch (e) { console.error(k, e); } }; // one listener that fails must not stop the others
// 950 · 12,345 · 123K · 4.56M: big numbers stay readable
export const short = n => { n = Math.round(n) || 0; if (Math.abs(n) < 1e5) return n.toLocaleString('en-US'); for (const [v, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) { const q = n / v; if (q >= .9995) return (q >= 99.95 ? q.toFixed(0) : q >= 9.995 ? q.toFixed(1) : q.toFixed(2)).replace(/\.0+$|(\.\d*?)0+$/, '$1') + s; } return String(n); };
