// Skins, boy coins and the capsule machine. Everything here is play money: coins come from chests and beaten monsters only
import { MODELS, FACES, loadModel } from './gfx.js';
import { save, store, emit, tt } from './util.js';
// odds: chance in percent (they add up to 100) · sell: coins for one extra copy
// set: which of the two skin gachas it comes from · also: a second model that belongs to the look (Freya comes with N)
export const SKINS = {
  cat: { set: 1, hero: 'paen', model: 'paen_cat', odds: 5, sell: 300, tier: { th: 'สุดยอด', en: 'Legendary' }, c: '#ff7fae', name: { th: 'แปนแคทบอย', en: 'Pan catboy' }, about: { th: 'หูแมว หาง ถุงมืออุ้งเท้า กับผ้ากันเปื้อนคาเฟ่แมว เอฟเฟกต์เป็นอุ้งเท้า เพื่อนที่เรียกมาก็ใส่ชุดคาเฟ่แมวด้วย', en: 'Cat ears, a tail, paw gloves and a cat café apron. Paw effects, and the friends he summons dress up too.' } },
  wemmbu: { set: 1, hero: 'pun', model: 'pun_wem', odds: 15, sell: 100, tier: { th: 'หายาก', en: 'Epic' }, c: '#a56bff', name: { th: 'Poont wemmbu', en: 'Poont wemmbu' }, about: { th: 'ผมม่วง เขา มงกุฎทอง ดาบกับค้อนสีม่วง ทุบทีคริสตัลพุ่งขึ้นจากพื้น', en: 'Violet hair, horns, a golden crown, violet swords and mace. Every smash makes crystals shoot out of the ground.' } },
  hair: { set: 1, hero: 'prize', model: 'prize_hair', odds: 80, sell: 25, tier: { th: 'ธรรมดา', en: 'Common' }, c: '#6fa8ff', name: { th: 'ไพรซ์ผมเต็มหัว', en: 'Prize full hair' }, about: { th: 'ผมไพรซ์ขึ้นแล้ว! หนา นุ่ม และภูมิใจมาก', en: 'Prize grew his hair back. Thick, soft and very proud of it.' } },
  wedding: { set: 2, hero: 'nn', model: 'nn_wed', also: 'freya_wed', odds: 5, sell: 300, tier: { th: 'สุดยอด', en: 'Legendary' }, c: '#ffb52e', name: { th: 'เอ็น & เฟรยา ชุดแต่งงานอินเดีย', en: 'N Indian wedding' }, about: { th: 'เอ็นใส่เชอร์วานีกับผ้าโพกหัวแดงทอง พอเรียกเฟรยามา เธอก็มาในชุดเลเฮงกาแดงทองด้วย สีที่สาดเป็นสีดาวเรือง มีพลุฉลองตอนรวมคู่', en: 'N in an ivory sherwani and a red and gold turban. Call Freya and she arrives in a red and gold lehenga. Marigold colours, and fireworks when the duo forms.' } },
  suit: { set: 2, hero: 'thun', model: 'thun_suit', odds: 15, sell: 100, tier: { th: 'หายาก', en: 'Epic' }, c: '#5a78d8', name: { th: 'ธันใส่สูท', en: 'Thun suit' }, about: { th: 'สูทเข้ม ไทด์ทอง นาฬิกาทอง บลาสเตอร์ดำทอง และรถถังสีดำประจำตัว', en: 'A dark suit, a gold tie and a gold watch. His blasters turn black and gold, and so does the tank.' } },
  sport: { set: 2, hero: 'jai', model: 'jai_sport', odds: 80, sell: 25, tier: { th: 'ธรรมดา', en: 'Common' }, c: '#ff6b5e', name: { th: 'ใจใจเสื้อกีฬาสี', en: 'Jaijai sports day shirt' }, about: { th: 'เสื้อกีฬาสีแดงเบอร์ 12 แทนชุดนักเรียน พร้อมผ้าคาดหัว ฟันทีกระดาษสีปลิวทั้งสนาม', en: 'A red sports day shirt with number 12 instead of the usual uniform, and a headband. Every cut throws confetti.' } }
};
export const IDS = Object.keys(SKINS), ONE = 100, TEN = 900, inSet = n => IDS.filter(id => SKINS[id].set === n); // in a set, the rarest one comes first
export const DROP = { small: [4, 8], elite: 25, boss: { boy: 1000, wit: 1000, john: 2500 }, chest: [40, 60] };
export const int = (v, max = 1e6) => Math.max(0, Math.min(max, Math.floor(Number(v)) || 0));
export const owned = id => int(save.skins?.[id], 999);
export const total = () => IDS.reduce((n, id) => n + owned(id), 0);
export const extras = () => IDS.reduce((n, id) => n + Math.max(0, owned(id) - 1), 0);
export const dress = h => { const id = save.wear?.[h]; return id && SKINS[id]?.hero === h && owned(id) ? id : null; }; // what the save says he wears
const bodies = id => [SKINS[id].model, SKINS[id].also].filter(Boolean), there = id => bodies(id).every(m => MODELS[m] && FACES[m]), busy = {};
export const fetchSkin = id => there(id) ? Promise.resolve() : busy[id] || (busy[id] = Promise.all(bodies(id).filter(m => !MODELS[m] || !FACES[m]).map(m => loadModel(m, 1))).catch(() => 0).then(() => { delete busy[id]; }));
// what can be shown right now; a look that is not here yet is fetched and put on when it arrives
export function worn(h) { const id = dress(h); if (!id) return null; if (there(id)) return id; if (!busy[id]) fetchSkin(id).then(() => { if (there(id)) emit('skin', h); }); return null; }
// the ??? of the /10 gacha: nobody sees who it is before they have the ticket
export const SECRET = 'karn', veiled = id => id === SECRET && !save.heroes?.[SECRET] && !save.tickets?.[SECRET];
const FACE = { alex: 'alexd', namo: 'namog', karn: 'karns' }; export const art = id => veiled(id) ? 'secret' : FACE[id] || id; // some of them were villagers first, and that portrait has the plain name
export const picture = h => `assets/${dress(h.id) ? SKINS[dress(h.id)].model : art(h.id)}.png`;
export function wear(h, id) { save.wear = { ...save.wear }; if (id && owned(id) && SKINS[id].hero === h) save.wear[h] = id; else delete save.wear[h]; store(); emit('skin', h); }
export function give(id, n = 1) { if (!SKINS[id]) return false; save.skins = { ...save.skins, [id]: Math.min(999, owned(id) + int(n, 999)) }; store(); emit('bag'); return true; }
// one copy always stays: only extra ones can be sold
export function sell(id, n = 1) { const k = Math.min(int(n, 999), owned(id) - 1); if (k < 1) return 0; save.skins = { ...save.skins, [id]: owned(id) - k }; const c = k * SKINS[id].sell; save.coins = int((save.coins || 0) + c); save.extra = (save.extra || 0) + c; store(); emit('bag'); return c; }
export const coins = () => int(save.coins); // play: coins that were earned by playing count for the leaderboard; gifts and tickets that were sold do not
export function addCoins(n, play = true) { n = Math.round(n); save.coins = int(coins() + n); if (!play) save.extra = (save.extra || 0) + n; if (play && n > 0) save.earned = Math.min(1e8, (save.earned || 0) + n); emit('bag'); }
export const pay = n => { if (coins() < n) return false; save.coins = coins() - n; save.paid = (save.paid || 0) + n; return true; };
// a fair number from 0 to 100, from the browser's own random source
export const dice = () => { const a = new Uint32Array(2); crypto.getRandomValues(a); return (a[0] * 2 ** 21 + (a[1] >>> 11)) / 2 ** 53 * 100; };
export function roll(d = dice(), set = 1) { const L = inSet(set); for (const id of L) { if (d < SKINS[id].odds) return id; d -= SKINS[id].odds; } return L[L.length - 1]; }
// pays, rolls and saves at once; the machine on the screen only shows what came out
export function spin(n, set = 1) { if (!pay(n === 10 ? TEN : ONE * n)) return null; const have = {}, L = []; for (let i = 0; i < n; i++) { const id = roll(undefined, set); have[id] = have[id] ?? owned(id); L.push({ id, fresh: !have[id]++ }); } save.skins = { ...save.skins, ...have }; save.spins = int(save.spins) + n; store(); emit('bag'); return L; }
export const label = id => tt(SKINS[id].name.th, SKINS[id].name.en);
