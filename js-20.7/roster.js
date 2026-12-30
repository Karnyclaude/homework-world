// The /12 gacha: character tickets, and which characters you have. Play money only, like everything here
import { MODELS, FACES, loadModel } from './gfx.js';
import { save, store, emit, tt } from './util.js';
import { coins, dice, int, pay, addCoins, veiled } from './skins.js';
import { HEROES } from './heroes/index.js';
import { over } from './release.js';
// odds: chance in percent (they add up to 100) · sell: coins for one ticket you do not need
export const TICKETS = {
  nn: { odds: 1, sell: 600, tier: { th: 'ตำนาน /12', en: 'Mythic /12' } }, xinn: { odds: 20, sell: 45, tier: { th: 'หายาก', en: 'Epic' } }, yong: { odds: 20, sell: 45, tier: { th: 'หายาก', en: 'Epic' } }, ari: { odds: 29, sell: 30, tier: { th: 'พิเศษ', en: 'Rare' } }, thun: { odds: 30, sell: 30, tier: { th: 'พิเศษ', en: 'Rare' } },
  krit: { odds: .1, sell: 5000, limited: 1, tier: { th: 'ลิมิเต็ด', en: 'Limited' } }, // only from his own banner, see below
  // the /10 gacha, see below. up: not a new character but a better version of this one
  karn: { odds: .05, sell: 10000, set: 10, tier: { th: 'ลับสุดยอด', en: 'Top secret' } }, alex: { odds: 9.95, sell: 90, set: 10, tier: { th: 'หายาก', en: 'Epic' } }, orbital: { odds: 20, sell: 45, set: 10, up: 'pun', tier: { th: 'ตั๋วอัปเกรด', en: 'Upgrade ticket' } }, pan: { odds: 30, sell: 30, set: 10, tier: { th: 'พิเศษ', en: 'Rare' } }, namo: { odds: 40, sell: 25, set: 10, tier: { th: 'พิเศษ', en: 'Rare' } }
};
export const PLUS = { orbital: { name: { th: 'ปุ๊น เวอร์ชันวงโคจร', en: 'Poont: orbital version' }, color: '#5fd3ff', role: { th: 'อัปเกรดปุ๊น', en: 'Upgrade for Poont' }, about: { th: 'ท่าที่ 3 ของปุ๊นเปลี่ยนเป็นปืนใหญ่วงโคจร กดค้างชาร์จแล้วปล่อยยิงจากบนฟ้า ยิ่งชาร์จยิ่งแรง ใช้ได้ตั้งแต่เลเวล 50', en: 'Poont\'s 3rd ability becomes the orbital cannon: hold to charge, let go, and it fires from the sky. The longer the charge, the harder it hits. From level 50.' } } };
export const ALL = Object.keys(TICKETS), TIDS = ALL.filter(id => !TICKETS[id].limited && !TICKETS[id].set), X10 = ALL.filter(id => TICKETS[id].set === 10), T1 = 150, T10 = 1350, K1 = 200, K10 = 1800, PITY = 1000, PITY10 = 2000;
const by = id => PLUS[id] || HEROES.find(h => h.id === id); export const plays = id => TICKETS[id]?.up || id; // which character a ticket is for
export const tname = id => veiled(id) ? '???' : tt(by(id).name.th, by(id).name.en), tcolor = id => by(id).color;
export const tickets = id => int(save.tickets?.[id], 999), allTickets = () => ALL.reduce((n, id) => n + tickets(id), 0);
// the first four are there from the start; the others need a ticket
export const isOpen = id => !TICKETS[id] || !!save.heroes?.[id];
export const redeemable = () => ALL.filter(id => tickets(id) && !isOpen(id));
const kr = (q, k = 'kr') => { save[k] = [...(save[k] || []), { at: Date.now(), ...q }].slice(-6); }; // how Krit (kr) and ??? (kn) came, for the admin
export function giveTicket(id, n = 1, by = 'gift') { if (!TICKETS[id]) return false; if (id === 'krit') kr({ by }); if (id === 'karn') kr({ by }, 'kn'); save.tickets = { ...save.tickets, [id]: Math.min(999, tickets(id) + int(n, 999)) }; store(); emit('bag'); return true; }
export function redeemTicket(id) { if (!tickets(id) || isOpen(id)) return false; save.tickets = { ...save.tickets, [id]: tickets(id) - 1 }; save.heroes = { ...save.heroes, [id]: 1 }; store(); emit('bag'); emit('roster', id); if (TICKETS[id].up) emit('kit'); return true; }
// tickets of characters you already have can be sold; the one you still need stays with you
export const spare = id => Math.max(0, tickets(id) - (isOpen(id) ? 0 : 1));
export function sellTicket(id, n = 1) { const k = Math.min(int(n, 999), spare(id)); if (k < 1) return 0; save.tickets = { ...save.tickets, [id]: tickets(id) - k }; const c = k * TICKETS[id].sell; addCoins(c, false); store(); emit('bag'); return c; }
export function rollTicket(d = dice()) { for (const id of TIDS) { if (d < TICKETS[id].odds) return id; d -= TICKETS[id].odds; } return TIDS[TIDS.length - 1]; }
export function pull(n) { if (!pay(n === 10 ? T10 : T1 * n)) return null; const have = {}, L = []; for (let i = 0; i < n; i++) { const id = rollTicket(); have[id] = have[id] ?? tickets(id); L.push({ id, fresh: !have[id]++ && !isOpen(id) }); } save.tickets = { ...save.tickets, ...have }; save.pulls = int(save.pulls) + n; store(); emit('bag'); return L; }
void coins;
// ---- the limited banner: Krit 0.1%, nothing 99.9%. The 1000th summon in a row without him is Krit for sure ----
export const pity = () => int(save.pity, PITY - 1);
export function summonKrit(n, d = dice) { if (over() || !pay(n === 10 ? K10 : K1 * n)) return null; const L = []; let p = pity(), have = tickets('krit'); for (let i = 0; i < n; i++) { const win = ++p >= PITY || d() < TICKETS.krit.odds; L.push({ id: win ? 'krit' : '', sure: win && p >= PITY, fresh: win && !have && !isOpen('krit') }); if (win) { p = 0; have++; } } save.pity = p; if (have !== tickets('krit')) kr({ by: 'summon', n: int(save.pulls) + n, sure: L.some(q => q.sure) ? 1 : 0 }); if (have !== tickets('krit')) save.tickets = { ...save.tickets, krit: Math.min(999, have) }; save.pulls = int(save.pulls) + n; store(); emit('bag'); return L; }

// ---- the /10 gacha: every summon is a ticket. ??? is 0.05%, and the 2000th summon in a row without ??? is ??? for sure ----
export const pity10 = () => int(save.pity10, PITY10 - 1);
export function roll10(d = dice()) { for (const id of X10) { if (d < TICKETS[id].odds) return id; d -= TICKETS[id].odds; } return X10[X10.length - 1]; }
export function pull10(n, d = dice) { if (!pay(n === 10 ? T10 : T1 * n)) return null; const have = {}, L = []; let p = pity10(); for (let i = 0; i < n; i++) { const sure = ++p >= PITY10, id = sure ? 'karn' : roll10(d()); have[id] = have[id] ?? tickets(id); if (id === 'karn') { p = 0; kr({ by: 'summon', n: int(save.pulls) + i + 1, sure: sure ? 1 : 0 }, 'kn'); } L.push({ id, sure: sure || undefined, fresh: !have[id]++ && !isOpen(id) }); } for (const k in have) have[k] = Math.min(999, have[k]); save.pity10 = p; save.tickets = { ...save.tickets, ...have }; save.pulls = int(save.pulls) + n; store(); emit('bag'); return L; }

// ---- the bigger bodies are fetched only when somebody wants to see them ----
const NEED = { xinn: ['xinn', 'meili'], nn: ['nn', 'freya'], alex: ['alexd'], namo: ['namog'], karn: ['karns'], orbital: [] }, bodies = id => TICKETS[id] ? NEED[id] || [id] : [], busy = {};
const here = m => !!MODELS[m] && !!FACES[m]; export const there = id => bodies(id).every(here);
export const fetchHero = id => there(id) ? Promise.resolve(true) : busy[id] || (busy[id] = Promise.all(bodies(id).filter(m => !here(m)).map(m => loadModel(m, 1))).then(() => true, () => false).then(v => { delete busy[id]; return v; }));
