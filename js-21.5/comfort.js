// Comforts of the device: full screen, a screen that stays awake while you play, and a buzz when you are hit
import { set, on } from './util.js';
import { S } from './state.js';
import { I } from './input.js';
const d = document, root = d.documentElement;
// ---- full screen: phones with Android, tablets and computers. An iPhone does not let a page do that, so the switch is not shown there ----
export const canFull = () => !!(d.fullscreenEnabled || d.webkitFullscreenEnabled) && !!(root.requestFullscreen || root.webkitRequestFullscreen);
export const isFull = () => !!(d.fullscreenElement || d.webkitFullscreenElement);
export const goFull = async v => { try { if (v && !isFull()) await (root.requestFullscreen ? root.requestFullscreen({ navigationUI: 'hide' }) : root.webkitRequestFullscreen()); else if (!v && isFull()) await (d.exitFullscreen ? d.exitFullscreen() : d.webkitExitFullscreen()); } catch (e) { /* the browser said no: the switch shows how it is */ } return isFull(); };
export const watchFull = f => { for (const e of ['fullscreenchange', 'webkitfullscreenchange']) d.addEventListener(e, f); };
// ---- a tablet or laptop dims its screen when nobody touches it, also in the middle of a fight with a controller ----
let lock = null, busy = false, last = 0;
const used = () => { last = performance.now(); };
export const awake = async v => { if (busy || !navigator.wakeLock || !!lock === v) return; busy = true; try { if (v) { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } else { const l = lock; lock = null; await l.release(); } } catch (e) { lock = null; /* low battery: the device decides */ } busy = false; };
export const isAwake = () => !!lock;
export const check = () => { if (I.mode === 'pad' && (I.x || I.y || I.lx || I.ly || Object.values(I.hold).some(Boolean))) used(); return awake(S.screen === 'play' && I.on && !d.hidden && performance.now() - last < 240000); };
// ---- a buzz: the phone itself or the controller ----
let next = 0;
export const buzz = (ms, k = .5) => {
  if (!set.buzz) return; const t = performance.now(); if (t < next) return; next = t + ms + 90;
  try { if (I.mode === 'pad') { for (const g of navigator.getGamepads?.() || []) g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: k, weakMagnitude: k * .8 })?.catch?.(() => { }); } else navigator.vibrate?.(ms); } catch (e) { /* nothing to shake */ }
};
export const canBuzz = () => 'vibrate' in navigator || 'getGamepads' in navigator;
export function initComfort() {
  // browsers clean up what websites have stored when space runs out. Ask to keep the save; Firefox would open a question for that, so it is left alone
  const hold = () => { if (S.screen === 'play' && !/Firefox/.test(navigator.userAgent)) { clearInterval(ht); try { navigator.storage?.persist?.().catch(() => { }); } catch (e) { /* not possible here */ } } }, ht = setInterval(hold, 20000);
  for (const e of ['pointerdown', 'keydown', 'touchstart', 'mousemove']) addEventListener(e, used, { passive: true, capture: true });
  setInterval(check, 15000); on('ouch', () => buzz(45, .45)); on('para', t => t && buzz(220, .8)); on('ko', () => buzz(380, 1));
}
