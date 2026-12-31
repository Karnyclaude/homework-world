// The /12 gacha: character tickets, and which characters you have. Play money only, like everything here
import { MODELS, FACES, loadModel } from './gfx.js';
import { save, store, emit, on, tt } from './util.js';
import { coins, dice, int, pay, addCoins } from './skins.js';
import { HEROES } from './heroes/index.js';
import { over, boss } from './release.js';
// odds: chance in percent (they add up to 100) · sell: coins for one ticket you do not need
export const TICKETS = {
  nn: { odds: 1, sell: 600, tier: { th: 'ตำนาน /12', en: 'Mythic /12' } }, xinn: { odds: 20, sell: 45, tier: { th: 'หายาก', en: 'Epic' } }, yong: { odds: 20, sell: 45, tier: { th: 'หายาก', en: 'Epic' } }, ari: { odds: 29, sell: 30, tier: { th: 'พิเศษ', en: 'Rare' } }, thun: { odds: 30, sell: 30, tier: { th: 'พิเศษ', en: 'Rare' } },
  krit: { odds: .1, sell: 5000, limited: 1, tier: { th: 'ลิมิเต็ด', en: 'Limited' } }, // only from his own banner, see below
  // Karn's banner: the normal version, and the version of the one who made the game
  karn: { odds: .1, sell: 5000, limited: 1, tier: { th: 'ลิมิเต็ด', en: 'Limited' } }, karnx: { odds: .001, sell: 50000, limited: 1, tier: { th: 'เวอร์ชันแอดมิน', en: 'Admin version' } },
  // the /10 gacha, see below. up: not a new character but a better version of this one
  brum: { odds: 1, sell: 600, set: 10, tier: { th: 'ตำนาน /10', en: 'Mythic /10' } }, alex: { odds: 9, sell: 90, set: 10, tier: { th: 'หายาก', en: 'Epic' } }, orbital: { odds: 20, sell: 45, set: 10, up: 'pun', tier: { th: 'ตั๋วอัปเกรด', en: 'Upgrade ticket' } }, pan: { odds: 30, sell: 30, set: 10, tier: { th: 'พิเศษ', en: 'Rare' } }, namo: { odds: 40, sell: 25, set: 10, tier: { th: 'พิเศษ', en: 'Rare' } }
};
export const PLUS = { orbital: { name: { th: 'ปุ๊น เวอร์ชันวงโคจร', en: 'Poont: orbital version' }, color: '#5fd3ff', role: { th: 'อัปเกรดปุ๊น', en: 'Upgrade for Poont' }, about: { th: 'ท่าที่ 3 ของปุ๊นเปลี่ยนเป็นปืนใหญ่วงโคจร กดค้างชาร์จแล้วปล่อยยิงจากบนฟ้า ยิ่งชาร์จยิ่งแรง ใช้ได้ตั้งแต่เลเวล 50', en: 'Poont\'s 3rd ability becomes the orbital cannon: hold to charge, let go, and it fires from the sky. The longer the charge, the harder it hits. From level 50.' } } };
export const ALL = Object.keys(TICKETS), TIDS = ALL.filter(id => !TICKETS[id].limited && !TICKETS[id].set), X10 = ALL.filter(id => TICKETS[id].set === 10), T1 = 150, T10 = 1350, K1 = 200, K10 = 1800;
const by = id => PLUS[id] || HEROES.find(h => h.id === id); export const plays = id => TICKETS[id]?.up || id; // which character a ticket is for
export const tname = id => tt(by(id).name.th, by(id).name.en), tcolor = id => by(id).color;
export const tickets = id => int(save.tickets?.[id], 999), allTickets = () => ALL.reduce((n, id) => n + tickets(id), 0);
// the first four are there from the start; the others need a ticket
export const isOpen = id => !TICKETS[id] || !!save.heroes?.[id];
export const redeemable = () => ALL.filter(id => tickets(id) && !isOpen(id));
const isKarn = id => id === 'karn' || id === 'karnx', kr = (q, k = 'kr') => { save[k] = [...(save[k] || []), { at: Date.now(), ...q }].slice(-6); }; // how Krit (kr) and Karn (kn, x: the admin version) came, for the admin
export function giveTicket(id, n = 1, by = 'gift') { if (!TICKETS[id]) return false; if (id === 'krit') kr({ by }); if (isKarn(id)) kr({ by, ...(id === 'karnx' ? { x: 1 } : {}) }, 'kn'); save.tickets = { ...save.tickets, [id]: Math.min(999, tickets(id) + int(n, 999)) }; store(); emit('bag'); return true; }
export function redeemTicket(id) { if (!tickets(id) || isOpen(id)) return false; save.tickets = { ...save.tickets, [id]: tickets(id) - 1 }; save.heroes = { ...save.heroes, [id]: 1 }; store(); emit('bag'); emit('roster', id); if (TICKETS[id].up) emit('kit'); return true; }
// tickets of characters you already have can be sold; the one you still need stays with you
export const spare = id => Math.max(0, tickets(id) - (isOpen(id) ? 0 : 1));
export function sellTicket(id, n = 1) { const k = Math.min(int(n, 999), spare(id)); if (k < 1) return 0; save.tickets = { ...save.tickets, [id]: tickets(id) - k }; const c = k * TICKETS[id].sell; addCoins(c, false); store(); emit('bag'); return c; }
export function rollTicket(d = dice()) { for (const id of TIDS) { if (d < TICKETS[id].odds) return id; d -= TICKETS[id].odds; } return TIDS[TIDS.length - 1]; }
export function pull(n) { if (!pay(n === 10 ? T10 : T1 * n)) return null; const have = {}, L = []; for (let i = 0; i < n; i++) { const id = rollTicket(); have[id] = have[id] ?? tickets(id); L.push({ id, fresh: !have[id]++ && !isOpen(id) }); } save.tickets = { ...save.tickets, ...have }; save.pulls = int(save.pulls) + n; store(); emit('bag'); return L; }
void coins;
// ---- the limited banners: mostly nothing at all. pity: that summon in a row without the character is the character for sure; key: where the count is kept; top: the rarer version with a count of its own ----
export const LIMIT = { krit: { pity: 1000, key: 'pity', log: 'kr', odds: [['krit', TICKETS.krit.odds]] }, karn: { pity: 2000, key: 'pity10', log: 'kn', top: { id: 'karnx', pity: 10000, key: 'pityx' }, odds: [['karnx', TICKETS.karnx.odds], ['karn', TICKETS.karn.odds]] } };
export const pityOf = k => int(save[LIMIT[k].key], LIMIT[k].pity - 1), topOf = k => { const X = LIMIT[k].top; return X ? int(save[X.key] ?? save[LIMIT[k].key], X.pity - 1) : 0; }, /* before it had a count of its own: the summons that were counted for the normal version */ failOf = k => String(Math.round((100 - LIMIT[k].odds.reduce((n, q) => n + q[1], 0)) * 1000) / 1000);
export function summon(k, n, d = dice) {
  const Q = LIMIT[k], X = Q.top; if (over(k) || !pay(n === 10 ? K10 : K1 * n)) return null; const L = [], have = {}; let p = pityOf(k), t = topOf(k);
  for (let i = 0; i < n; i++) { let r = d(), id = ''; for (const [w, o] of Q.odds) { if (r < o) { id = w; break; } r -= o; } let sure = false; p++; t++; if (X && t >= X.pity && id !== X.id) { id = X.id; sure = true; } else if (!id && p >= Q.pity) { id = k; sure = true; } if (id === k) p = 0; if (X && id === X.id) t = 0; let fresh = false; if (id) { have[id] ??= tickets(id); fresh = !have[id]++ && !isOpen(id); kr({ by: 'summon', n: int(save.pulls) + i + 1, sure: sure ? 1 : 0, ...(id === 'karnx' ? { x: 1 } : {}) }, Q.log); } L.push({ id, sure, fresh }); }
  for (const id in have) have[id] = Math.min(999, have[id]); save[Q.key] = p; if (X) save[X.key] = t; save.tickets = { ...save.tickets, ...have }; save.pulls = int(save.pulls) + n; store(); emit('bag'); return L;
}
// the admin version belongs to the admin: the admin's own account always has it
const mine = () => { if (!boss() || save.heroes?.karnx) return; save.heroes = { ...save.heroes, karnx: 1 }; kr({ by: 'admin', x: 1 }, 'kn'); store(); emit('roster', 'karnx'); }; on('owner', mine); on('account', mine);

// ---- the /10 gacha: every summon is a ticket ----
export function roll10(d = dice()) { for (const id of X10) { if (d < TICKETS[id].odds) return id; d -= TICKETS[id].odds; } return X10[X10.length - 1]; }
export function pull10(n, d = dice) { if (!pay(n === 10 ? T10 : T1 * n)) return null; const have = {}, L = []; for (let i = 0; i < n; i++) { const id = roll10(d()); have[id] = have[id] ?? tickets(id); L.push({ id, fresh: !have[id]++ && !isOpen(id) }); } for (const k in have) have[k] = Math.min(999, have[k]); save.tickets = { ...save.tickets, ...have }; save.pulls = int(save.pulls) + n; store(); emit('bag'); return L; }

// ---- the bigger bodies are fetched only when somebody wants to see them ----
const NEED = { yong: ['yong_uni'], xinn: ['xinn', 'meili'], nn: ['nn', 'freya'], alex: ['alexd'], namo: ['namog'], karn: ['karns'], karnx: ['karna'], brum: ['brum', 'robele'], orbital: [] }, bodies = id => TICKETS[id] ? NEED[id] || [id] : [], busy = {};
const here = m => !!MODELS[m] && !!FACES[m]; export const there = id => bodies(id).every(here);
export const fetchHero = id => there(id) ? Promise.resolve(true) : busy[id] || (busy[id] = Promise.all(bodies(id).filter(m => !here(m)).map(m => loadModel(m, 1))).then(() => true, () => false).then(v => { delete busy[id]; return v; }));
