// Gift codes: a gift that can be sent in any chat. The admin signs it; the game only knows the public half of the key,
// so nobody can make a working code by reading these files
import { IDS } from './skins.js';
import { TICKETS } from './roster.js';
const PUB = { kty: 'EC', crv: 'P-256', x: 'b2Fy8NpvBP67Wg_bpwopUWU8ZlqGP1RYBUiJ-k-57Yg', y: 'DrcIRvxGrUFAwb0seMFOhlxKxtop53ObtKk8RGYrh8o' }, EC = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
export const AB = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', HEAD = 'HWGIFT'; const ORDER = ['', 'cat', 'wemmbu', 'hair', 'wedding', 'suit', 'sport'], ORDER2 = ['', 'yong', 'thun', 'ari', 'xinn', 'nn', 'krit'], ORDER3 = ['', 'alex', 'pan', 'namo', 'orbital', 'karn', 'karnx', 'brum'], ORDER4 = ['blue', 'mini', 'glue', 'jet', 'field', 'robe', 'puff', 'ein'], LISTS = [ORDER, ORDER, ORDER2, ORDER3, ORDER4]; // never change the order: old codes use it
export const tidy = t => String(t).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1').replace(/U/g, 'V');
export const newId = (n = 6) => [...crypto.getRandomValues(new Uint8Array(n))].map(x => AB[x & 31]).join('');
const num = id => [...id].reduce((v, c) => v * 32 + AB.indexOf(c), 0), str = v => { let s = ''; for (let i = 0; i < 6; i++) { s = AB[v % 32] + s; v = Math.floor(v / 32); } return s; };
const to32 = b => { let o = '', v = 0, n = 0; for (const x of b) { v = v << 8 | x; n += 8; while (n >= 5) { n -= 5; o += AB[v >> n & 31]; } v &= (1 << n) - 1; } return n ? o + AB[v << 5 - n & 31] : o; };
const from32 = t => { const o = []; let v = 0, n = 0; for (const c of t) { const x = AB.indexOf(c); if (x < 0) return null; v = v << 5 | x; n += 5; if (n >= 8) { n -= 8; o.push(v >> n & 255); v &= (1 << n) - 1; } } return new Uint8Array(o); };
// 11 bytes: version 4 bits (1 and 4: with a skin, 2 and 3: with character tickets), number of the code 30, player 30 (0 = everyone), skin 3, copies 4, coins 17
function pack(g) { const b = [], put = (v, n) => { for (let i = n - 1; i >= 0; i--) b.push(Math.floor(v / 2 ** i) % 2); }; const k = g.ticket ? ORDER3.includes(g.ticket) ? 3 : 2 : ORDER4.includes(g.skin) ? 4 : 1; put(k, 4); put(num(g.id), 30); put(g.to === '*' ? 0 : num(g.to), 30); put(Math.max(0, LISTS[k].indexOf(g.ticket || g.skin || '')), 3); put(Math.min(15, g.n || 0), 4); put(Math.min(131071, g.coins || 0), 17); const o = new Uint8Array(11); b.forEach((x, i) => { o[i >> 3] |= x << 7 - i % 8; }); return o; }
function unpack(o) { let p = 0; const get = n => { let v = 0; for (let i = 0; i < n; i++, p++) v = v * 2 + (o[p >> 3] >> 7 - p % 8 & 1); return v; }; const k = get(4); if (k < 1 || k > 4) return null; const id = str(get(30)), to = get(30), s = LISTS[k][get(3)] || ''; return { id, to: to ? str(to) : '*', skin: (k === 1 || k === 4) && IDS.includes(s) ? s : '', ticket: (k === 2 || k === 3) && TICKETS[s] ? s : '', n: get(4), coins: get(17) }; }
export async function sign(gift, jwk) { const g = { ...gift, id: newId() }, b = pack(g), k = await crypto.subtle.importKey('jwk', jwk, EC, false, ['sign']), s = new Uint8Array(await crypto.subtle.sign(SIG, k, b)), all = new Uint8Array(b.length + s.length); all.set(b); all.set(s, b.length); return HEAD + '-' + to32(all); }
// the gift inside a code (a whole chat message around it is fine, as long as the code comes last), or 'bad' (mistyped or not from the admin) or 'old' (this browser cannot check it)
export async function open(text) {
  let t = String(text).toUpperCase().replace(/[^0-9A-Z]/g, ''); const i = t.lastIndexOf(HEAD); if (i < 0) return 'bad'; t = tidy(t.slice(i + HEAD.length)); if (t.length !== 120) return 'bad'; const b = from32(t); if (!b || b.length !== 75) return 'bad'; if (!crypto.subtle) return 'old';
  try { const k = await crypto.subtle.importKey('jwk', PUB, EC, false, ['verify']); return await crypto.subtle.verify(SIG, k, b.slice(11), b.slice(0, 11)) && unpack(b) || 'bad'; } catch (e) { return 'old'; }
}
