// Which key does what, and the list in the settings where players change it. A changed key is kept on this device only
import { set, storeSet, tt, emit } from './util.js';
// first the key that is shown to the player, then the others that do the same
export const KEYS = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', Space: 'jump', ShiftLeft: 'dash', ShiftRight: 'dash', KeyJ: 'atk', Digit1: 's1', Digit2: 's2', Digit3: 's3', KeyQ: 's1', KeyE: 's2', KeyR: 's3', KeyF: 'use', KeyT: 'target', Tab: 'target', Mouse1: 'target', KeyM: 'map', Escape: 'menu', KeyP: 'menu', ArrowLeft: 'camL', ArrowRight: 'camR', ArrowDown: 'down', KeyC: 'drop', KeyL: 'log', KeyB: 'bag', KeyI: 'bag', KeyG: 'eat' };
const MAIN = {}; for (const c in KEYS) MAIN[KEYS[c]] ??= c;
const LIST = [['up', 'เดินหน้า', 'Walk forward'], ['down', 'ถอยหลัง', 'Walk back'], ['left', 'ไปทางซ้าย', 'Walk left'], ['right', 'ไปทางขวา', 'Walk right'], ['jump', 'กระโดด / กางปีก', 'Jump / glide'], ['dash', 'พุ่งหลบ / วิ่งเร็ว', 'Dash / sprint'], ['atk', 'ตี (นอกจากคลิกซ้าย)', 'Attack (besides left click)'], ['s1', 'ท่าที่ 1', 'Ability 1'], ['s2', 'ท่าที่ 2', 'Ability 2'], ['s3', 'ท่าที่ 3', 'Ability 3'], ['target', 'เปลี่ยนเป้า', 'Switch target'], ['use', 'คุย / เปิดหีบ', 'Talk / open'], ['eat', 'กินอาหาร', 'Eat'], ['bag', 'กระเป๋า', 'Bag'], ['log', 'สมุดเควสต์', 'Quest book'], ['map', 'แผนที่', 'Map']];
const CAN = new Set(LIST.map(l => l[0])), GOOD = /^(Key[A-Z]|Digit\d|Space|Tab|Shift(Left|Right)|Arrow(Up|Down|Left|Right)|Numpad(\d|Add|Subtract|Multiply|Decimal)|Backquote|Minus|Equal|Bracket(Left|Right)|Backslash|Semicolon|Quote|Comma|Period|IntlBackslash|Insert|Delete|Home|End|Page(Up|Down)|Mouse[1-4])$/;
// live: what every key does right now, mine: the key of every action
let live = {}, mine = {}; export const actionOf = code => Object.hasOwn(live, code) ? live[code] : undefined;
export function remap() {
  const k = set.keys && typeof set.keys === 'object' ? set.keys : {}, mix = {}; mine = { ...MAIN }; for (const a of CAN) if (typeof k[a] === 'string' && GOOD.test(k[a])) mine[a] = k[a];
  for (const c in KEYS) if (mine[KEYS[c]] === MAIN[KEYS[c]]) mix[c] = KEYS[c]; for (const a in mine) mix[mine[a]] = a; mix.Mouse0 = 'atk'; live = mix;
}
remap(); export const changed = a => mine[a] !== MAIN[a];
const SAY = { ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', ShiftLeft: 'Shift', ShiftRight: 'Shift', Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', PageUp: 'PgUp', PageDown: 'PgDn', NumpadAdd: 'Num +', NumpadSubtract: 'Num -', NumpadMultiply: 'Num *', NumpadDecimal: 'Num .' };
const label = c => c[0] === 'M' ? tt(...[['คลิกกลาง', 'Middle click'], ['คลิกขวา', 'Right click'], ['เมาส์ 4', 'Mouse 4'], ['เมาส์ 5', 'Mouse 5']][c[5] - 1]) : SAY[c] || c.replace(/^(Key|Digit)/, '').replace('Numpad', 'Num ');
export const keyOf = a => label(mine[a]);
// the key caps in a text written for the usual keys
const CAP = {}; for (const a of CAN) if (a !== 'atk') CAP[label(MAIN[a])] = a;
export const capOf = s => CAP[s] ? keyOf(CAP[s]) : s, recap = html => html.replace(/<kbd>([^<]+)<\/kbd>/g, (_, s) => `<kbd>${capOf(s)}</kbd>`);
// the key caps on the play screen
export const caps = () => { for (const e of document.querySelectorAll('#hud kbd[data-key]')) { const s = keyOf(e.dataset.key); if (e.textContent !== s) { e.textContent = s; e.classList.toggle('wide', s.length > 5); } } };
// ---- the list in the settings ----
let wait = null; export const stopKeys = () => { const w = wait; wait = null; w?.(); };
export function keyList(box, note) {
  stopKeys(); box.textContent = ''; const rows = {}, draw = () => { for (const [a, th, en] of LIST) { const [b, k] = rows[a]; k.textContent = keyOf(a); b.classList.toggle('new', changed(a)); b.setAttribute('aria-label', `${tt(th, en)}: ${keyOf(a)}`); } back.hidden = !LIST.some(l => changed(l[0])); };
  const keep = () => { const k = {}; for (const a of CAN) if (changed(a)) k[a] = mine[a]; if (Object.keys(k).length) set.keys = k; else delete set.keys; storeSet(); caps(); emit('keys'); draw(); };
  const give = (a, c) => { const other = live[c], was = mine[a]; if (c === was) return; if (CAN.has(other) && mine[other] === c) mine[other] = was; mine[a] = c; set.keys = { ...mine }; remap(); keep(); };
  const ask = a => {
    stopKeys(); const [b, k] = rows[a], t0 = performance.now(); b.classList.add('ask'); k.textContent = tt('กดปุ่มใหม่…', 'Press a key…'); note(tt('กดปุ่มใหม่ที่อยากใช้ หรือคลิกขวา/ปุ่มข้างเมาส์ กด Esc เพื่อยกเลิก', 'Press the new key, or the right or side button of the mouse. Esc cancels'));
    const stop = e => { e.preventDefault(); e.stopImmediatePropagation(); }, take = c => { if (!GOOD.test(c)) { note(tt('ปุ่มนี้ใช้ไม่ได้ ลองปุ่มอื่น', 'This key cannot be used. Try another one')); return; } stopKeys(); give(a, c); note(''); };
    const key = e => { stop(e); if (e.repeat) return; if (e.code === 'Escape') { stopKeys(); note(''); } else take(e.ctrlKey || e.metaKey || e.altKey ? '' : e.code); }, mouse = e => { if (e.button) { stop(e); take('Mouse' + e.button); } else if (performance.now() - t0 > 250 && !b.contains(e.target)) { stopKeys(); note(''); } }, menu = e => e.preventDefault(), L = [['keydown', key], ['mousedown', mouse], ['blur', stopKeys]]; for (const [n, f] of L) addEventListener(n, f, true);
    wait = () => { for (const [n, f] of L) removeEventListener(n, f, true); b.classList.remove('ask'); draw(); addEventListener('contextmenu', menu, true); /* the same key going up again must not press the button, or open a menu, or leave the page */ for (const n of ['keyup', 'mouseup', 'auxclick']) addEventListener(n, n === 'keyup' ? e => e.preventDefault() : e => { if (e.button) e.preventDefault(); }, { capture: true, once: true }); setTimeout(() => removeEventListener('contextmenu', menu, true), 600); }; addEventListener('contextmenu', menu, { capture: true, once: true });
  };
  for (const [a, th, en] of LIST) { const b = document.createElement('button'), s = document.createElement('span'), k = document.createElement('kbd'); b.type = 'button'; b.id = 'key-' + a; s.textContent = tt(th, en); b.append(s, k); b.onclick = e => { if (!b.classList.contains('ask')) ask(a); else if (!e.detail) return; }; rows[a] = [b, k]; box.append(b); }
  const back = document.createElement('button'); back.type = 'button'; back.id = 'key-back'; back.className = 'back'; back.textContent = tt('ใช้ปุ่มเดิมทั้งหมด', 'Use the usual keys again'); back.onclick = () => { stopKeys(); delete set.keys; remap(); keep(); note(''); }; box.append(back); draw();
}
