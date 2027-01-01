// Only on the game's own website: sw.js keeps the files of the game on this device, so the next visit starts at once.
// It starts when the game stands and has been calm for a moment, so it never slows the first start down.
const v = (import.meta.url.match(/\/js-([^/]+)\//) || [])[1], base = new URL('./', location.href).href;
async function start() {
  const reg = await navigator.serviceWorker.register('sw.js');
  const have = () => [...new Set(performance.getEntriesByType('resource').map(r => r.name.split(/[?#]/)[0]).filter(u => u.startsWith(base)).map(u => decodeURIComponent(u.slice(base.length))))], tell = w => w?.postMessage({ v, have: have() });
  const watch = w => { if (!w) return; if (w.state === 'installing') w.addEventListener('statechange', () => { if (w.state === 'installed') tell(w); }); else tell(w); };
  watch(reg.waiting); watch(reg.installing); if (!reg.waiting && !reg.installing) watch(reg.active); reg.addEventListener('updatefound', () => watch(reg.installing));
  if (!reg.installing && !reg.waiting) await reg.update(); // ask for a new sw.js: by itself the browser waits until the page is quiet, and a game never is
}
export function initKeep() { if (!v || !('serviceWorker' in navigator) || window.claude?.use) return; performance.setResourceTimingBufferSize?.(900); const go = () => { if (window.ready) setTimeout(() => start().catch(() => { }), window.__soon ? 0 : 5000); else setTimeout(go, 500); }; go(); }
