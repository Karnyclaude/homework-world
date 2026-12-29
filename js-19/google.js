// "Continue with Google" for the version of the game on its own website (Firebase sign-in and Firestore).
// data/web.json holds the address of that website and the public settings of the Firebase project; without them, or inside Claude, there is no Google button.
// What is stored online is only the save, under the player's own number. The name and mail address of the Google account are never written into it.
const V = './vendor/firebase-'; let cfg = null, web = '', lib = null, loading = null, auth = null, base = null; const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
// settings: { apiKey, authDomain, projectId, appId, owner (the number of the admin) }
const settings = fetch('data/web.json', { cache: 'no-cache' }).then(r => r.ok ? r.json() : null).then(c => { web = /^https:\/\//.test(c?.url || '') ? c.url : ''; const g = c?.google; cfg = !window.claude?.use && g?.apiKey && g.projectId ? g : null; return cfg; }).catch(() => null);
export const ask = () => settings, home = () => web, on = () => !!cfg, owner = () => cfg?.owner || '', user = () => auth?.currentUser || null;
// Google does not allow its sign-in window inside the browsers of chat apps
const UA = navigator.userAgent; export const inApp = /\bLine\//i.test(UA) ? 'LINE' : /Instagram/i.test(UA) ? 'Instagram' : /FBAN|FBAV|FB_IAB|Messenger/i.test(UA) ? 'Facebook' : /TikTok|musical_ly|BytedanceWebview/i.test(UA) ? 'TikTok' : /; wv\)/.test(UA) ? 'app' : '';
export function load() {
  return loading ||= settings.then(async c => {
    if (!c) return false; const [A, U, F] = await Promise.all([import(V + 'app.js'), import(V + 'auth.js'), import(V + 'firestore-lite.js')]); const app = A.initializeApp({ apiKey: c.apiKey, authDomain: c.authDomain || `${c.projectId}.firebaseapp.com`, projectId: c.projectId, appId: c.appId });
    // three places to remember the sign-in, the first one that works is used
    auth = U.initializeAuth(app, { persistence: [U.indexedDBLocalPersistence, U.browserLocalPersistence, U.inMemoryPersistence], popupRedirectResolver: U.browserPopupRedirectResolver }); base = F.getFirestore(app); lib = { U, F };
    if (local && c.emulator) { U.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true }); F.connectFirestoreEmulator(base, '127.0.0.1', 8085); }
    auth.languageCode = document.documentElement.lang || 'th'; await auth.authStateReady(); return true;
  }).catch(e => { loading = null; throw e; });
}
export const loaded = () => !!auth;
// has to be called straight from a tap, or the browser blocks the window. fake: only for the tests on this computer
export async function signIn(fake) { const { U } = lib; if (fake && local && cfg.emulator) return (await U.signInWithCredential(auth, U.GoogleAuthProvider.credential(JSON.stringify(fake)))).user; const p = new U.GoogleAuthProvider(); p.setCustomParameters({ prompt: 'select_account' }); return (await U.signInWithPopup(auth, p)).user; }
export const signOut = () => auth ? lib.U.signOut(auth) : Promise.resolve();
// the save: one document per player. The time of the last change tells when another device has saved in between
const ref = () => lib.F.doc(base, 'saves', auth.currentUser.uid), open = s => { try { const d = s.exists() ? JSON.parse(s.data().data) : null; return d && d.v === 1 ? d : null; } catch (e) { return null; } };
const pack = s => ({ v: 1, at: Math.round(s.at || Date.now()), lv: Math.round(s.lv || 0), data: JSON.stringify(s) });
export const read = async () => open(await lib.F.getDoc(ref()));
// writes the save, unless another device has saved in between: then that save is given back and nothing is written. mine: the times of the saves this device knows
export const write = (s, mine) => lib.F.runTransaction(base, async t => { const r = ref(), d = open(await t.get(r)); if (mine && d && !mine.has(d.at || 0)) return d; t.set(r, pack(s)); return null; });
export async function erase() { await lib.F.deleteDoc(ref()); try { await lib.U.deleteUser(auth.currentUser); } catch (e) { await signOut(); } }
