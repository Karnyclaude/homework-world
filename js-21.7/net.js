// The line between players: straight from browser to browser (WebRTC), so a fight costs no server and has almost no delay. The database is only used to shake hands.
// One player is the host; the others are connected to the host, who passes everything on. Every message is an array: [from, to, what]. to -1: everybody
import { rooms } from './google.js';
const VER = 'p1'; // goes up when old and new versions of the game can no longer play together
const ICE = { iceServers: [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }] }, nap = ms => new Promise(r => setTimeout(r, ms)), A = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
export const can = () => typeof RTCPeerConnection === 'function';
const code = () => [...crypto.getRandomValues(new Uint8Array(4))].map(v => A[v % A.length]).join('');
// all ways to reach this browser in one go, instead of one letter for each
const gather = pc => pc.iceGatheringState === 'complete' ? Promise.resolve() : new Promise(r => { const t = setTimeout(r, 3500); pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); r(); } }); });
class Wire {
  constructor(got, gone) {
    this.pc = new RTCPeerConnection(ICE); this.r = this.pc.createDataChannel('r', { negotiated: true, id: 1 }); this.u = this.pc.createDataChannel('u', { negotiated: true, id: 2, ordered: false, maxRetransmits: 0 }); this.last = performance.now(); this.got = got; this.gone = gone;
    for (const c of [this.r, this.u]) c.onmessage = e => { this.last = performance.now(); if (typeof e.data !== 'string' || e.data.length > 1e6) return; if (e.data === '.') return; let m; try { m = JSON.parse(e.data); } catch (x) { return; } if (Array.isArray(m) && m.length === 3 && m[2] && typeof m[2] === 'object') this.got(m, c === this.r); };
    this.r.onclose = () => this.end(); this.pc.onconnectionstatechange = () => { if (['failed', 'closed'].includes(this.pc.connectionState)) this.end(); }; this.opened = new Promise(r => { this.r.onopen = () => { this.up = true; this.last = performance.now(); r(true); }; });
    this.parts = new Map(); this.t = setInterval(() => { if (!this.up) return; try { this.r.send('.'); } catch (e) { this.end(); } if (performance.now() - this.last > 12000) this.end(); }, 1500);
  }
  send(s, sure) { const c = sure ? this.r : this.u; if (c.readyState !== 'open' || !sure && c.bufferedAmount > 120000) return; try { c.send(s); } catch (e) { /* too big or just closed */ } }
  end() { if (this.over) return; this.over = true; clearInterval(this.t); try { this.pc.close(); } catch (e) { /* already closed */ } if (this.up) this.gone?.(); }
}
// big shapes go in slices, so that they don't block the rest and fit every browser
const CUT = 14000;
export class Net {
  // on: { join(seat, hello), msg(from, what), left(seat), lost() }
  constructor(on) { this.on = on; this.wires = new Map(); this.seat = -1; this.code = ''; this.host = false; this.live = true; this.slices = new Map(); this.sn = 0; }
  // ---- host ----
  async open(d, seats) {
    this.host = true; this.seat = 0; this.max = seats; this.d = d; for (let i = 0; i < 6; i++) { this.code = code(); if (await rooms.make(this.code, { ...d, v: VER, n: 1, open: true })) { this.beat = Date.now(); this.watch(); return this.code; } } throw Error('busy');
  }
  get n() { return 1 + this.wires.size; }
  async tell(more = {}) { if (!this.live || !this.host) return; Object.assign(this.d, more); this.beat = Date.now(); try { await rooms.keep(this.code, { ...this.d, v: VER, n: Math.min(4, this.n), open: this.taking() }); } catch (e) { /* again with the next beat */ } }
  taking() { return this.n < this.max && !this.closed; }
  async watch() {
    const done = new Set(), since = Date.now(); let slow = 0; while (this.live) { await nap(slow > 40 ? 3500 : 1900); if (!this.live) return; if (!this.taking()) { if (Date.now() - this.beat > 100000) await this.tell(); continue; } slow++; if (Date.now() - since > 15 * 60000 && this.n === 1) { this.on.lost?.('tired'); return; } if (Date.now() - this.beat > 25000) this.tell();
      let L = []; try { L = await rooms.seen(this.code); this.bad = 0; } catch (e) { if ((this.bad = (this.bad || 0) + 1) > 8) { this.on.lost?.('net'); return; } continue; } for (const q of L) { if (done.has(q.uid + q.n) || q.ans || !this.taking()) continue; done.add(q.uid + q.n); this.let_in(q).catch(() => { }); } }
  }
  async let_in(q) {
    const s = [1, 2, 3].find(i => !this.wires.has(i)); if (!s) return; let w; const gone = () => { if (this.wires.get(s) !== w) return; this.wires.delete(s); if (w.hi) this.on.left?.(s); this.tell(); }; w = new Wire((m, sure) => this.pass(s, m, sure), gone); this.wires.set(s, w); w.name = String(q.name || '');
    try { await w.pc.setRemoteDescription({ type: 'offer', sdp: q.offer }); await w.pc.setLocalDescription(await w.pc.createAnswer()); await gather(w.pc); await rooms.answer(this.code, q.uid, w.pc.localDescription.sdp); } catch (e) { w.end(); this.wires.delete(s); return; }
    if (!await Promise.race([w.opened, nap(20000)])) { w.end(); if (this.wires.get(s) === w) this.wires.delete(s); return; } w.hi = true; this.on.join?.(s, w.name); this.tell();
  }
  pass(s, [, to, what], sure) { if (to === 0 || to === -1) this.take(s, what); if (to !== 0) { const t = JSON.stringify([s, to, what]); for (const [i, w] of this.wires) if (i !== s && (to === -1 || to === i)) w.send(t, sure); } }
  kick(s) { const w = this.wires.get(s); this.wires.delete(s); w?.end(); this.tell(); }
  // ---- guest ----
  async enter(c, name) {
    this.code = c; const w = new Wire(([from, , what]) => this.take(from, what), () => { if (this.live) this.on.lost?.('host'); }); this.wires.set(0, w); await w.pc.setLocalDescription(await w.pc.createOffer()); await gather(w.pc); await rooms.knock(c, { name, offer: w.pc.localDescription.sdp, n: Math.random().toString(36).slice(2, 12) }); const end = performance.now() + 26000;
    try { for (; ;) { await nap(1300); if (!this.live) return false; const q = await rooms.mine(c); if (q?.ans) { await w.pc.setRemoteDescription({ type: 'answer', sdp: q.ans }); break; } if (!q || performance.now() > end) { this.why = 'silent'; return false; } } if (!await Promise.race([w.opened, nap(18000)])) { this.why = 'wall'; return false; } return this.live; } finally { rooms.leave(c).catch(() => { }); }
  }
  // ---- both ----
  take(from, what) { if (what.k === 'cut') { const k = from + ':' + what.id, q = this.slices.get(k) || []; if (!(what.i >= 0 && what.i < 90 && what.n > 0 && what.n <= 90)) return; q[what.i] = String(what.s); this.slices.set(k, q); if (q.filter(x => x !== undefined).length < what.n) return; this.slices.delete(k); try { what = JSON.parse(q.join('')); } catch (e) { return; } if (!what || typeof what !== 'object') return; } this.on.msg?.(from, what); }
  say(what, to = -1, sure = true) { let t = JSON.stringify([this.seat, to, what]); const go = t => { for (const [i, w] of this.wires) if (!this.host || to === -1 || to === i) w.send(t, sure); }; if (sure && t.length > CUT + 200) { const s = JSON.stringify(what), n = Math.ceil(s.length / CUT), id = ++this.sn; for (let i = 0; i < n; i++) go(JSON.stringify([this.seat, to, { k: 'cut', id, i, n, s: s.slice(i * CUT, (i + 1) * CUT) }])); } else if (t.length < 60000) go(t); t = null; }
  close(now) { if (!this.live) return; this.live = false; for (const w of this.wires.values()) { w.gone = null; if (now) w.end(); else setTimeout(() => w.end(), 250); } if (this.host && this.code) rooms.close(this.code).catch(() => { }); }
}
// rooms of strangers that wait for somebody right now
export const waiting = async mode => { const now = Date.now(), L = await rooms.list(), top = Math.max(now, ...L.map(r => r.at)); return L.filter(r => r.pub && r.open && r.mode === mode && r.v === VER && r.host !== rooms.me() && top - r.at < 75000); };
