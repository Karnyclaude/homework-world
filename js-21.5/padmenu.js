// Menus without a mouse or a finger: the arrow keys or a game controller move a ring from button to button.
// Controller: stick or cross to move, A to press, B back, Start closes the menu, the shoulder buttons change the tab or turn the page, the right stick scrolls (and moves the map)
import { I, padRead } from './input.js';
import { S } from './state.js';
import { emit, tt } from './util.js';
import { panMap, zoomMap } from './map.js';
import { sfx } from './audio.js';
const $ = s => document.querySelector(s), PICK = 'button:not([disabled]),a[href],input:not([disabled]),select:not([disabled])', memo = {};
const seen = e => { const r = e.getClientRects()[0]; return !!r && r.width > 1 && getComputedStyle(e).visibility !== 'hidden' && !e.closest('[inert],[hidden]'); };
// where the ring may go: the open screen, or the answers in a talk
function area() {
  const d = $('dialog[open]'); if (d) return d;
  const s = [...document.querySelectorAll('section.scr:not([hidden])')].find(q => q.id !== 'load'); if (s) { const w = s.querySelector('#won:not([hidden])'); return w && w.querySelector(PICK) ? w : s; }
  return S.screen === 'play' && S.talk?.ask && $('#talk-1') ? $('#talk') : null;
}
export const busy = () => !!area();
const list = root => { const m = root.id === 'map' ? $('#bigmap').getBoundingClientRect() : null; return [...root.querySelectorAll(PICK)].filter(e => { if (!seen(e)) return false; if (!m || !e.closest('#pins')) return true; const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x > m.left && x < m.right && y > m.top && y < m.bottom; }); };
const show = on => document.body.classList.toggle('ring', on);
function put(e, root) {
  if (!e) return; show(true); e.focus({ preventScroll: true }); if (e.id) memo[root.id] = e.id; if (!e.closest('#pins')) e.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  // the last button of a list also shows what stands below it
  const b = e.closest('.body'); if (b && b.scrollHeight > b.clientHeight + 4) { const r = e.getBoundingClientRect(), q = b.getBoundingClientRect(); if (r.bottom > q.bottom - 30) b.scrollTop += 60; else if (r.top < q.top + 30) b.scrollTop -= 60; }
}
const start = (root, L) => L.find(e => e.id && e.id === memo[root.id]) || L.find(e => e.classList.contains('big')) || L.find(e => !e.classList.contains('x')) || L[0];
const now = (root, L) => { const e = document.activeElement; return e && root.contains(e) && L.includes(e) ? e : null; };
// what can be scrolled here: around the button you are on, otherwise the first long part of the screen
function roll(root, e) { let s = e; while (s && s !== root && !(s.scrollHeight > s.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(s).overflowY))) s = s.parentElement; return s && s !== root ? s : [...root.querySelectorAll('.body,.list,.info,.roll,.pg')].find(q => seen(q) && q.scrollHeight > q.clientHeight + 4); }
// one step in a direction: the nearest button that way, and rather one in the same row or column
export function step(dx, dy) {
  const root = area(); if (!root) return false; const L = list(root), e = now(root, L); if (!L.length) return false; if (!e) { put(start(root, L), root); return true; } if (dx && e.matches('input[type=range]')) { const v = +e.value; e.value = v + dx * (+e.step || 1) * 2; if (+e.value !== v) e.dispatchEvent(new Event('input', { bubbles: true })); return true; }
  const a = e.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2; let best = null, D = 1e9; for (const q of L) {
    if (q === e) continue; const r = q.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2, gap = dx > 0 ? r.left - a.right : dx < 0 ? a.left - r.right : dy > 0 ? r.top - a.bottom : a.top - r.bottom, go = dx ? (x - ax) * dx : (y - ay) * dy; if (go < 4 || gap < -Math.min(dx ? a.width : a.height, dx ? r.width : r.height) * .5) continue;
    const off = dx ? Math.max(0, r.top - a.bottom, a.top - r.bottom) : Math.max(0, r.left - a.right, a.left - r.right), mid = dx ? Math.abs(y - ay) : Math.abs(x - ax), d = Math.max(0, gap) + off * 3 + mid * .3; if (d < D) { D = d; best = q; } }
  if (best) { put(best, root); sfx('penclick', { v: .12, r: 1.5 }); } else if (dy) { const s = roll(root, e); if (s) s.scrollTop += dy * 130; } return true;
}
function press() { const root = area(); if (!root) return; const L = list(root), e = now(root, L); if (!e) { put(start(root, L), root); return; } if (e.matches('select')) { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; e.dispatchEvent(new Event('change', { bubbles: true })); return; } if (e.matches('input[type=range]')) return; e.click(); }
function tab(d) { const root = area(); if (!root) return; if (root.id === 'map') { zoomMap(d > 0 ? 1.4 : 1 / 1.4); return; } if (root.id === 'log') { dispatchEvent(new KeyboardEvent('keydown', { key: d > 0 ? 'ArrowRight' : 'ArrowLeft' })); return; } const T = [...root.querySelectorAll('[role=tablist]')].find(t => seen(t)); if (!T) return; const L = [...T.querySelectorAll('[role=tab]')].filter(seen), i = L.findIndex(t => t.getAttribute('aria-selected') === 'true'), n = L[(i + d + L.length) % L.length]; if (n) { n.click(); put(document.getElementById(n.id) || n, root); } }
let held = 0, dir = '', last = '', pin = null, fresh = false; // the repeat of a held direction, and the screen of the last frame
// every picture, also while the game stands still
export function padMenu(dt) {
  const root = area(); I.nav = !!root; const key = root?.id || ''; if (key !== last) { last = key; pin = null; held = .25; fresh = I.mode === 'pad'; } if (!root) return; const p = padRead(); if (!p) return; for (const b of p.down) { if (I.mode !== 'pad') { I.mode = 'pad'; document.body.dataset.input = 'pad'; emit('input', 'pad'); } if (b === 0) press(); else if (b === 1 || b === 9) { if (key !== 'ko' && key !== 'talk') emit('key', 'menu'); return; } else if (b === 4) tab(-1); else if (b === 5) tab(1); else if (b === 8 && key === 'map') emit('key', 'map'); else if (b >= 12 && b <= 15) { step(b === 14 ? -1 : b === 15 ? 1 : 0, b === 12 ? -1 : b === 13 ? 1 : 0); dir = 'b' + b; held = .4; } }
  const a = p.axes, x = p.on(14) ? -1 : p.on(15) ? 1 : Math.abs(a[0]) > .55 && Math.abs(a[0]) >= Math.abs(a[1]) ? Math.sign(a[0]) : 0, y = x ? 0 : p.on(12) ? -1 : p.on(13) ? 1 : Math.abs(a[1]) > .55 ? Math.sign(a[1]) : 0, k = x + ',' + y; if (!x && !y) { dir = ''; held = 0; } else { held -= dt; if (dir !== k && dir[0] !== 'b') { dir = k; held = .4; step(x, y); } else if (held <= 0) { dir = k; held = .13; step(x, y); } }
  const rx = Math.abs(a[2]) > .2 ? a[2] : 0, ry = Math.abs(a[3]) > .2 ? a[3] : 0; if (rx || ry) { if (key === 'map') panMap(-rx * dt * 900, -ry * dt * 900); else { const s = roll(root, now(root, list(root))); if (s) s.scrollTop += ry * dt * 1100; } }
  if (I.mode === 'pad' && (fresh || document.body.classList.contains('ring'))) { fresh = false; const L = list(root); if (L.length && !now(root, L)) { const e = start(root, L); if (e !== pin) { pin = e; put(e, root); } } }
}
export function initPadMenu() {
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey) return; const root = area(); if (!root) return; const t = e.target, d = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.key]; if (!d || t.matches?.('select,textarea,input:not([type=range])') || t.matches?.('input[type=range]') && d[0] || root.id === 'log' && d[0]) return; if (step(...d)) e.preventDefault(); });
  for (const k of ['pointerdown', 'mousemove', 'touchstart']) addEventListener(k, e => { if (k !== 'mousemove' || Math.abs(e.movementX) + Math.abs(e.movementY) > 2) show(false); }, { passive: true });
  addEventListener('gamepadconnected', () => { emit('toast', tt('ต่อจอยแล้ว ใช้ได้ทั้งในเกมและในเมนู', 'Controller connected. It works in the game and in the menus.')); });
}
