// The /12 gacha: character tickets, and which characters you have. Play money only, like everything here
import { MODELS, FACES, loadModel } from './gfx.js';
import { save, store, emit, tt } from './util.js';
import { coins, dice, int, pay, addCoins } from './skins.js';
import { HEROES } from './heroes/index.js';
import { over } from './release.js';
// odds: chance in percent (they add up to 100) · sell: coins for one ticket you do not need
export const TICKETS = {
  nn: { odds: 1, sell: 600, tier: { th: 'ตำนาน /12', en: 'Mythic /12' } }, xinn: { odds: 20, sell: 45, tier: { th: 'หายาก', en: 'Epic' } }, yong: { odds: 20, sell: 45, tier: { th: 'หายาก', en: 'Epic' } }, ari: { odds: 29, sell: 30, tier: { th: 'พิเศษ', en: 'Rare' } }, thun: { odds: 30, sell: 30, tier: { th: 'พิเศษ', en: 'Rare' } },
  krit: { odds: .1, sell: 5000, limited: 1, tier: { th: 'ลิมิเต็ด', en: 'Limited' } } // only from his own banner, see below
};
export const ALL = Object.keys(TICKETS), TIDS = ALL.filter(id => !TICKETS[id].limited), T1 = 150, T10 = 1350, K1 = 200, K10 = 1800, PITY = 1000;
const by = id => HEROES.find(h => h.id === id);
export const tname = id => tt(by(id).name.th, by(id).name.en), tcolor = id => by(id).color;
export const tickets = id => int(save.tickets?.[id], 999), allTickets = () => ALL.reduce((n, id) => n + tickets(id), 0);
// the first four are there from the start; the others need a ticket
export const isOpen = id => !TICKETS[id] || !!save.heroes?.[id];
export const redeemable = () => ALL.filter(id => tickets(id) && !isOpen(id));
const kr = q => { save.kr = [...(save.kr || []), { at: Date.now(), ...q }].slice(-6); }; // how Krit came, for the admin
export function giveTicket(id, n = 1, by = 'gift') { if (!TICKETS[id]) return false; if (id === 'krit') kr({ by }); save.tickets = { ...save.tickets, [id]: Math.min(999, tickets(id) + int(n, 999)) }; store(); emit('bag'); return true; }
export function redeemTicket(id) { if (!tickets(id) || isOpen(id)) return false; save.tickets = { ...save.tickets, [id]: tickets(id) - 1 }; save.heroes = { ...save.heroes, [id]: 1 }; store(); emit('bag'); emit('roster', id); return true; }
// tickets of characters you already have can be sold; the one you still need stays with you
export const spare = id => Math.max(0, tickets(id) - (isOpen(id) ? 0 : 1));
export function sellTicket(id, n = 1) { const k = Math.min(int(n, 999), spare(id)); if (k < 1) return 0; save.tickets = { ...save.tickets, [id]: tickets(id) - k }; const c = k * TICKETS[id].sell; addCoins(c, false); store(); emit('bag'); return c; }
export function rollTicket(d = dice()) { for (const id of TIDS) { if (d < TICKETS[id].odds) return id; d -= TICKETS[id].odds; } return TIDS[TIDS.length - 1]; }
export function pull(n) { if (!pay(n === 10 ? T10 : T1 * n)) return null; const have = {}, L = []; for (let i = 0; i < n; i++) { const id = rollTicket(); have[id] = have[id] ?? tickets(id); L.push({ id, fresh: !have[id]++ && !isOpen(id) }); } save.tickets = { ...save.tickets, ...have }; save.pulls = int(save.pulls) + n; store(); emit('bag'); return L; }
void coins;
// ---- the limited banner: Krit 0.1%, nothing 99.9%. The 1000th summon in a row without him is Krit for sure ----
export const pity = () => int(save.pity, PITY - 1);
export function summonKrit(n, d = dice) { if (over() || !pay(n === 10 ? K10 : K1 * n)) return null; const L = []; let p = pity(), have = tickets('krit'); for (let i = 0; i < n; i++) { const win = ++p >= PITY || d() < TICKETS.krit.odds; L.push({ id: win ? 'krit' : '', sure: win && p >= PITY, fresh: win && !have && !isOpen('krit') }); if (win) { p = 0; have++; } } save.pity = p; if (have !== tickets('krit')) kr({ by: 'summon', n: int(save.pulls) + n, sure: L.some(q => q.sure) ? 1 : 0 }); if (have !== tickets('krit')) save.tickets = { ...save.tickets, krit: Math.min(999, have) }; save.pulls = int(save.pulls) + n; store(); emit('bag'); return L; }

// ---- the bigger bodies are fetched only when somebody wants to see them ----
const NEED = { xinn: ['xinn', 'meili'], nn: ['nn', 'freya'] }, bodies = id => TICKETS[id] ? NEED[id] || [id] : [], busy = {};
const here = m => !!MODELS[m] && !!FACES[m]; export const there = id => bodies(id).every(here);
export const fetchHero = id => there(id) ? Promise.resolve(true) : busy[id] || (busy[id] = Promise.all(bodies(id).filter(m => !here(m)).map(m => loadModel(m, 1))).then(() => true, () => false).then(v => { delete busy[id]; return v; }));
