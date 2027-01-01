// "Continue with Google" for the version of the game on its own website (Firebase sign-in and Firestore).
// data/web.json holds the address of that website and the public settings of the Firebase project; without them, or inside Claude, there is no Google button.
// What is stored online is only the save, under the player's own number. The name and mail address of the Google account are never written into it.
import { sound, again } from './util.js';
const V = './vendor/firebase-'; let cfg = null, web = '', lib = null, loading = null, auth = null, base = null; const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
let misses = 0, tell = () => { }; export const offline = () => misses > 0 && !cfg, onMiss = f => { tell = f; if (misses) f(); };
// settings: { apiKey, authDomain, projectId, appId }
const get = (n = 0) => fetch('data/web.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).catch(e => { if (n > 3) throw e; misses++; tell(); return new Promise(r => setTimeout(r, 1200 * 2 ** n)).then(() => get(n + 1)); }); // a bad connection at the start must not cost the sign-in for the whole visit
const settings = get().then(c => { web = /^https:\/\//.test(c?.url || '') ? c.url : ''; const g = c?.google; cfg = !window.claude?.use && g?.apiKey && g.projectId ? g : null; return cfg; }).catch(() => null);
export const ask = () => settings, home = () => web, on = () => !!cfg, user = () => auth?.currentUser || null;
// Google does not allow its sign-in window inside the browsers of chat apps
const UA = navigator.userAgent; export const inApp = /\bLine\//i.test(UA) ? 'LINE' : /Instagram/i.test(UA) ? 'Instagram' : /FBAN|FBAV|FB_IAB|Messenger/i.test(UA) ? 'Facebook' : /TikTok|musical_ly|BytedanceWebview/i.test(UA) ? 'TikTok' : /; wv\)/.test(UA) ? 'app' : '';
const nap = ms => new Promise(r => setTimeout(r, ms));
// Firebase gives the browser 2.5 seconds to find the sign-in on this device. While the island is being built a slow phone needs longer than that, and the player would look signed out. So wait until the game stands still for a moment
async function calm() { const end = performance.now() + 20000; while (!window.ready && performance.now() < end) await nap(120); const stop = performance.now() + 5000; /* a device that is always slow never gets calm; it is tried again if the sign-in was not found in time */ while (performance.now() < stop) { const t = performance.now(); await nap(100); if (performance.now() - t < 220) return; } }
// is there a sign-in stored on this device, whatever Firebase says?
const stored = () => new Promise(ok => { try { const r = indexedDB.open('firebaseLocalStorageDb'); r.onupgradeneeded = () => r.transaction.abort(); r.onerror = () => ok(false); r.onsuccess = () => { const d = r.result, end = v => { d.close(); ok(v); }; try { const q = d.transaction('firebaseLocalStorage').objectStore('firebaseLocalStorage').getAllKeys(); q.onsuccess = () => end(q.result.some(k => String(k).startsWith('firebase:authUser:'))); q.onerror = () => end(false); } catch (e) { end(false); } }; } catch (e) { ok(false); } });
export function load() {
  return loading ||= settings.then(async c => {
    if (!c) return false; await Promise.all(['app.js', 'auth.js', 'firestore-lite.js'].map(f => again(() => fetch(new URL(V + f, import.meta.url)).then(r => { if (!r.ok) throw Error(f); return r.arrayBuffer(); })))); const [A, U, F] = await Promise.all([import(V + 'app.js'), import(V + 'auth.js'), import(V + 'firestore-lite.js')]); await calm(); for (let go = 0; ; go++) { const app = A.initializeApp({ apiKey: c.apiKey, authDomain: c.authDomain || `${c.projectId}.firebaseapp.com`, projectId: c.projectId, appId: c.appId });
    // three places to remember the sign-in, the first one that works is used
    auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence, U.inMemoryPersistence], popupRedirectResolver: U.browserPopupRedirectResolver }); base = F.getFirestore(app); lib = { U, F };
    if (local && c.emulator) { U.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(base, '127.0.0.1', 8085); }
    auth.languageCode = document.documentElement.lang || 'th'; await auth.authStateReady(); if (auth.currentUser || go > 2 || !await Promise.race([stored(), nap(6000).then(() => false)])) return true; auth = null; await A.deleteApp(app); await nap(600); await calm(); /* it is there, but it was not found in time */ }
  }).catch(e => { loading = null; throw e; });
}
export const loaded = () => !!auth;
// has to be called straight from a tap, or the browser blocks the window. fake: only for the tests on this computer
export async function signIn(fake) { const { U } = lib; if (fake && local && cfg.emulator) return (await U.signInWithCredential(auth, U.GoogleAuthProvider.credential(JSON.stringify(fake)))).user; const p = new U.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return (await U.signInWithPopup(auth, p)).user; }
export const signOut = () => auth ? lib.U.signOut(auth) : Promise.resolve();
// the save: one document per player. The time of the last change tells when another device has saved in between
const ref = () => lib.F.doc(base, 'saves', auth.currentUser.uid), open = s => { try { const d = s.exists() ? JSON.parse(s.data().data) : null; return d && d.v === 1 ? sound(d) : null; } catch (e) { return null; } };
// lv: only a check field, the real level is in data; rules from before level 1000 stop at 500. n: summons made, s: season, m: the last thing the admin did to this save. The rules check them, so an old save can't be put back. legacy: rules from before that don't know these fields
let legacy = false; export const old = () => legacy;
const pack = s => ({ v: 1, at: Math.round(s.at || Date.now()), lv: Math.min(500, Math.round(s.lv || 0)), data: JSON.stringify(s), ...(legacy ? {} : { n: Math.round((s.pulls || 0) + (s.spins || 0) + (s.swaps || 0)), s: s.ss || 0, m: s.mo || 0 }) });
export const read = async () => open(await lib.F.getDoc(ref()));
// a trade: the save and the trade change in one step, or not at all. move does the trade's side and gives back a word if that is no longer possible
export const deal = (s, mine, move) => lib.F.runTransaction(base, async t => { const r = ref(), d = open(await t.get(r)); if (!d || !mine.has(d.at || 0)) return 'other'; const no = await move(t); if (no) return no; t.set(r, pack(s)); return 'ok'; });
// writes the save, unless another device has saved in between: then that save is given back and nothing is written. mine: the times of the saves this device knows
// alive: false once the game has given up on this write, so that a later try can't store it after all
export const write = (s, mine, alive) => lib.F.runTransaction(base, async t => { const r = ref(), d = open(await t.get(r)); if (alive && !alive()) throw Error('given up'); if (mine && d && !mine.has(d.at || 0)) return d; t.set(r, pack(s)); return null; });
export async function erase() { await dropLine().catch(() => { }); await trades().then(q => Promise.all(q.out.map(t => dropTrade(t.id)))).catch(() => { }); await lib.F.deleteDoc(ref()); try { await lib.U.deleteUser(auth.currentUser); } catch (e) { await signOut(); } }

// ---- what the players share: letters from the admin and the leaderboard. Who may do what is decided by firestore.rules, not here ----
// the admin is whoever the rules name, or whoever has a document in "admins" (made by hand in the Firebase console)
export async function isAdmin() { try { await lib.F.getDoc(lib.F.doc(base, 'adm', 'book')); return true; } catch (e) { return false; } } // the rules let only the admin read this one
// the same few calls as the store of the Claude version, so mail.js works with both. Letters are looked for every three minutes
export function store() {
  const F = lib.F, D = (...p) => F.doc(base, ...p), box = to => to === '*' ? 'all' : to, L = to => F.collection(base, 'mail', box(to), 'letters'), all = new Set(), snap = (id, d) => ({ id, exists: !!d, data: () => d, metadata: {} });
  const watch = (get, cb, err, every) => { let on = true, t = 0; const go = async () => { clearTimeout(t); if (!on) return; if (!document.hidden) try { const r = await get(); if (on) cb(r); } catch (e) { if (on) err?.(e); return; } if (on && every) t = setTimeout(go, every); }; all.add(go); go(); return () => { on = false; clearTimeout(t); all.delete(go); }; }, again = () => { for (const f of all) f(); };
  const sent = async () => (await F.getDoc(D('adm', 'sent'))).data()?.list || [], keep = list => F.setDoc(D('adm', 'sent'), { list: list.slice(0, 60) });
  return {
    doc(path) { const [a, b] = path.split('/'); if (a === 'mail') return { async delete() { const [to, id] = b.split('.'); await F.deleteDoc(D('mail', to, 'letters', id)); await keep((await sent()).filter(q => q.id !== b)); again(); } }; const get = async () => { const s = await F.getDoc(D(a, b)); return snap(b, s.exists() ? s.data() : null); }; return { get, async set(d) { await F.setDoc(D(a, b), JSON.parse(JSON.stringify(d))); again(); }, onSnapshot: (cb, err) => watch(get, cb, err) }; },
    collection() { return {
      where: (f, op, to) => ({ onSnapshot: (cb, err) => watch(async () => { const r = await Promise.all(to.map(async k => (await F.getDocs(F.query(L(k), F.orderBy('at', 'desc'), F.limit(30)))).docs.map(q => snap(box(k) + '.' + q.id, q.data())))); return { docs: r.flat(), metadata: {} }; }, cb, err, 180000) }),
      orderBy: () => ({ limit: () => ({ onSnapshot: (cb, err) => watch(async () => ({ docs: (await sent()).map(q => snap(q.id, q)) }), cb, err) }) }),
      async add(m) { const r = await F.addDoc(L(m.to), m); await keep([{ ...m, id: box(m.to) + '.' + r.id }, ...await sent()]); again(); }
    }; }
  };
}
// ---- moderation. standing: the season, and what the admin did to the player who is signed in ----
const int = v => Math.max(0, Math.floor(Number(v)) || 0), denied = e => /permission/i.test(String(e?.code || '')), mark = d => { const q = d?.data?.() || {}; return { m: int(q.m), ban: q.ban === true, why: String(q.why || '').slice(0, 160), acts: (Array.isArray(q.acts) ? q.acts : []).map(a => ({ m: int(a?.m), k: String(a?.k || ''), why: String(a?.why || '').slice(0, 160), at: int(a?.at) })) }; };
export async function standing() { const F = lib.F, st = { season: 0, m: 0, ban: false, why: '', acts: [] }; try { const d = await F.getDoc(F.doc(base, 'state', 'game')); legacy = false; if (d.exists()) st.season = int(d.data().season); } catch (e) { if (!denied(e)) throw e; legacy = true; return st; } const u = auth.currentUser; return u ? { ...st, ...mark(await F.getDoc(F.doc(base, 'mods', u.uid))) } : st; }
// the admin's side: 100 saves at a time, the newest first
export async function people(after) { const F = lib.F, r = await F.getDocs(F.query(F.collection(base, 'saves'), F.orderBy('at', 'desc'), ...(after ? [F.startAfter(after)] : []), F.limit(100))); return { list: r.docs.map(d => { const o = d.data(); return { uid: d.id, s: open(d) || sound({ v: 1, at: o.at, lv: o.lv, ss: o.s, mo: o.m, broken: 1 }) }; }), last: r.docs.length === 100 ? r.docs[99] : null }; }
export async function marks() { const r = await lib.F.getDocs(lib.F.collection(base, 'mods')); return new Map(r.docs.map(d => [d.id, mark(d)])); }
// Firebase never answers when the sign-in can't be renewed in the middle of a change (no connection), so the admin's changes give up after 20 seconds
const firm = go => Promise.race([lib.F.runTransaction(base, go), new Promise((_, no) => setTimeout(() => no(Error('timeout')), 20000))]);
// k: krit (take Krit away), karn (take ??? away), reset (back to 0), ban, unban
export const punish = (uid, k, why = '') => firm(async t => { const r = lib.F.doc(base, 'mods', uid), q = mark(await t.get(r)); if (k === 'ban' || k === 'unban') { q.ban = k === 'ban'; q.why = q.ban ? why : ''; } else { q.m++; q.acts = [...q.acts, { m: q.m, k, why, at: Date.now() }].slice(-20); } t.set(r, q); return q; });
export async function startOver() { const F = lib.F, n = await firm(async t => { const r = F.doc(base, 'state', 'game'), d = await t.get(r), s = (d.exists() ? int(d.data().season) : 0) + 1; t.set(r, { season: s, at: Date.now() }); return s; }); for (let i = 0; i < 20; i++) { const r = await F.getDocs(F.query(F.collection(base, 'board'), F.limit(100))); await Promise.all(r.docs.map(d => F.deleteDoc(d.ref))); if (r.docs.length < 100) break; } try { for (let i = 0; i < 20; i++) { const r = await F.getDocs(F.query(F.collection(base, 'trades'), F.limit(100))); await Promise.all(r.docs.map(d => F.deleteDoc(d.ref))); if (r.docs.length < 100) break; } } catch (e) { /* rules from before trading */ } return n; }
export const board = async () => { const F = lib.F, get = k => F.getDocs(F.query(F.collection(base, 'board'), F.orderBy(k, 'desc'), F.limit(50))), all = new Map(), me = auth.currentUser.uid; for (const s of await Promise.all([get('secs'), get('earned')])) for (const d of s.docs) if (d.id !== me) all.set(d.id, { ...d.data(), uid: d.id }); return [...all.values()]; };
// it: what this player could trade, ti: which of their titles they show. Rules from before level 1000 and trading refuse that and every level above 500, so then the line goes without them until the new rules are published
let low = false; export const putLine = async e => { const line = (lv, more) => lib.F.setDoc(lib.F.doc(base, 'board', auth.currentUser.uid), { name: e.name.slice(0, 16), hero: e.hero, lv, secs: Math.round(e.secs), earned: Math.round(e.earned), at: lib.F.serverTimestamp(), ...more }), lv = Math.round(e.lv), old = () => line(Math.min(500, lv)); if (low) return old(); try { await line(lv, { it: String(e.it || '').slice(0, 900), ti: String(e.ti || '').slice(0, 24) }); } catch (x) { if (!denied(x)) throw x; await old(); low = true; } };
// ---- titles: one document that everybody may read and only the admin may write ----
const titleRef = () => lib.F.doc(base, 'state', 'titles'), titleMap = d => { const u = d.exists() ? d.data().u : null; return u && typeof u === 'object' && !Array.isArray(u) ? u : {}; };
export const titles = async () => titleMap(await lib.F.getDoc(titleRef()));
export const setTitles = (uid, change) => firm(async t => { const u = { ...titleMap(await t.get(titleRef())) }, L = change(u[uid] || []); if (L.length) u[uid] = L; else delete u[uid]; t.set(titleRef(), { u }); return u; });
export const dropLine = uid => lib.F.deleteDoc(lib.F.doc(base, 'board', uid || auth.currentUser.uid));
// ---- trades: one document per request, trades/{who asks}_{0 to 4}. give and want: 's.<skin>' or 't.<ticket>', up to four of them with commas. st: open, yes, no ----
const card = d => ({ id: d.id, ...d.data(), at: d.data().at?.toMillis?.() || 0 }), tradeRef = id => lib.F.doc(base, 'trades', id);
export const trades = async () => { const F = lib.F, u = auth.currentUser.uid, get = (k, n) => F.getDocs(F.query(F.collection(base, 'trades'), F.where(k, '==', u), F.limit(n))), [a, b] = await Promise.all([get('to', 40), get('from', 10)]); return { in: a.docs.map(card), out: b.docs.map(card) }; };
export const dropTrade = id => lib.F.deleteDoc(tradeRef(id));
export const sayNo = id => lib.F.updateDoc(tradeRef(id), { st: 'no' });
// the moves that go together with a change of the save
export const openTrade = (i, q) => async t => { t.set(tradeRef(auth.currentUser.uid + '_' + i), { ...q, from: auth.currentUser.uid, st: 'open', at: lib.F.serverTimestamp() }); };
const still = async (t, q) => { const d = await t.get(tradeRef(q.id)), n = d.exists() ? d.data() : null; return n && n.give === q.give && n.want === q.want && n.from === q.from && n.to === q.to && n.st === q.st; };
export const sayYes = q => async t => { if (!await still(t, q)) return 'gone'; t.update(tradeRef(q.id), { st: 'yes' }); };
export const closeTrade = q => async t => { if (!await still(t, q)) return 'gone'; t.delete(tradeRef(q.id)); };
// ---- rooms for player vs player: only the place where the players find each other. The fight itself goes straight from browser to browser (net.js) ----
// rooms/{code}: who waits for whom. rooms/{code}/in/{uid}: the two halves of a connection, readable only for the host and for that player, deleted as soon as it stands
const room = code => lib.F.doc(base, 'rooms', code), door = (code, u) => lib.F.doc(base, 'rooms', code, 'in', u || auth.currentUser.uid), stampOf = d => d?.at?.toMillis?.() || 0;
export const rooms = {
  me: () => auth?.currentUser?.uid || '',
  // ok: does the database know rooms already? Rules from before 21.7 refuse this question (people.js shows the admin a box then)
  ok: async () => { try { await lib.F.getDoc(lib.F.doc(base, 'rules', '4')); return true; } catch (e) { return !/permission/i.test(String(e?.code || '')); } },
  // false: somebody else is using this code right now
  make: async (code, d) => { const F = lib.F, ok = await F.runTransaction(base, async t => { const q = await t.get(room(code)); if (q.exists() && q.data().host !== auth.currentUser.uid && Date.now() - stampOf(q.data()) < 200000) return false; t.set(room(code), { ...d, host: auth.currentUser.uid, at: F.serverTimestamp() }); return true; }); if (ok) try { const L = await F.getDocs(F.collection(base, 'rooms', code, 'in')); await Promise.all(L.docs.map(q => F.deleteDoc(q.ref))); } catch (e) { /* nobody was there */ } return ok; },
  keep: (code, d) => lib.F.setDoc(room(code), { ...d, host: auth.currentUser.uid, at: lib.F.serverTimestamp() }),
  get: async code => { const q = await lib.F.getDoc(room(code)); return q.exists() ? { ...q.data(), code, at: stampOf(q.data()) } : null; },
  list: async () => { const F = lib.F, r = await F.getDocs(F.query(F.collection(base, 'rooms'), F.orderBy('at', 'desc'), F.limit(25))); return r.docs.map(q => ({ ...q.data(), code: q.id, at: stampOf(q.data()) })); },
  close: code => lib.F.deleteDoc(room(code)),
  knock: (code, d) => lib.F.setDoc(door(code), { ...d, at: lib.F.serverTimestamp() }),
  mine: async code => { const q = await lib.F.getDoc(door(code)); return q.exists() ? q.data() : null; },
  seen: async code => (await lib.F.getDocs(lib.F.collection(base, 'rooms', code, 'in'))).docs.map(q => ({ ...q.data(), uid: q.id })),
  answer: (code, u, ans) => lib.F.updateDoc(door(code, u), { ans }),
  leave: code => lib.F.deleteDoc(door(code))
};
