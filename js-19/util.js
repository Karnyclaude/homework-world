// Small maths helpers, seeded noise, language and the save file
export const PI = Math.PI, TAU = PI * 2;
export const MAXLV = 100;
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

// ---- settings and saves. Every player account has its own save; without an account the first key is used ----
const KEY = 'kruboy-homework-world', dev = (navigator.language || 'th').toLowerCase().startsWith('th') ? 'th' : 'en';
const touch = matchMedia('(pointer: coarse)').matches;
export const DEF_SET = { lang: dev, gfx: 'auto', music: .6, sfx: .8, voice: 1, cam: 1, invert: false, btn: 1, shake: !matchMedia('(prefers-reduced-motion: reduce)').matches, auto: true, nums: true, fps: false };
const NEW = () => ({ v: 1, hero: 'pun', lv: 0, xp: 0, pencils: [], chests: [], way: ['school'], quest: 0, qn: 0, pos: null, bosses: {}, kills: 0, time: .32, intro: false, coins: 0, skins: {}, wear: {}, tickets: {}, heroes: {}, pity: 0, pid: '', got: [], codes: [], gifts: [], side: {}, bits: {}, track: '', day: null, bag: {}, seen: {}, meal: '', cook: {}, beat: {}, claim: {}, secs: 0, earned: 0 }); // side: jobs for friends, bits: what was already collected for them, track: the job you follow, day: today's homework · got: letters already opened, codes: gift codes already used
// secs: time played, earned: every boy coin ever earned by playing (both are for the leaderboard)
// bag: { item: how many }, seen: items you ever had, meal: the food on the quick button, cook: { dish: [times, perfect] }, beat: { monster: how many }, claim: rewards already taken from the quest book
export let save = NEW(), set = { ...DEF_SET };
export const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
export const write = (k, o) => { try { localStorage.setItem(k, JSON.stringify(o)); return true; } catch (e) { return false; } };
// acc.cur: the account that is signed in ('' = none) · acc.list: { id, name, pin, hero, lv }
export const acc = { v: 1, cur: '', list: [] }; { const a = read(KEY + '-acc'); if (a && a.v === 1 && Array.isArray(a.list)) { acc.list = a.list.filter(q => q && q.id && typeof q.name === 'string'); acc.cur = acc.list.some(q => q.id === a.cur) ? a.cur : ''; } }
export const storeAcc = () => write(KEY + '-acc', acc);
const slot = id => KEY + (id ? '-acc-' + id : ''), fit = a => a && a.v === 1 ? { ...NEW(), ...a, earned: a.earned ?? guess(a) } : null;
// a save from before the leaderboard: count the coins from what was beaten, opened and finished
export function guess(a) { const n = v => Object.values(v || {}).reduce((s, x) => s + (Number(x) || 0), 0), boss = n(a.bosses); return Math.round(Math.max(0, (a.kills || 0) - boss) * 6 + boss * 120 + (a.chests?.length || 0) * 50 + Object.values(a.side || {}).filter(x => x === 15).length * 95 + Math.max(0, (a.quest || 0) - 9) * 60); }
{ const a = fit(read(slot(acc.cur))), b = read(KEY + '-set'); if (a) save = a; if (b) set = { ...set, ...b }; }
export const store = () => { save.at = Date.now(); const q = acc.list.find(q => q.id === acc.cur); if (q && (q.lv !== save.lv || q.hero !== save.hero)) { q.lv = save.lv; q.hero = save.hero; storeAcc(); } const ok = write(slot(acc.cur), save); emit('stored', ok); return ok; };
// change to the save of another account; give replaces what is in it
export const openSlot = (id, give) => { acc.cur = id; storeAcc(); save = fit(give) || fit(read(slot(id))) || NEW(); if (give) store(); return save; };
export const peek = id => fit(read(slot(id)));
export const dropSlot = id => { try { localStorage.removeItem(slot(id)); } catch (e) { /* nothing stored */ } };
export const played = a => !!a && !!(a.lv || a.xp || a.quest || a.chests?.length || a.pencils?.length || a.kills || a.coins || Object.keys(a.skins || {}).length || Object.keys(a.tickets || {}).length || Object.keys(a.heroes || {}).length || Object.keys(a.side || {}).length || Object.keys(a.bag || {}).length || Object.keys(a.cook || {}).length);
export const storeSet = () => { try { localStorage.setItem(KEY + '-set', JSON.stringify(set)); } catch (e) { /* private mode: settings last until the page closes */ } };
export const resetSave = () => { const { pid, secs, earned } = save; save = { ...NEW(), pid, secs, earned }; store(); }; // the mail address and the numbers on the leaderboard stay the same
export const isTouch = () => touch;
export const tt = (th, en) => set.lang === 'th' ? th : en;

// ---- tiny event bus ----
const subs = {};
export const on = (k, f) => { (subs[k] = subs[k] || []).push(f); };
export const emit = (k, ...a) => { for (const f of subs[k] || []) f(...a); };
