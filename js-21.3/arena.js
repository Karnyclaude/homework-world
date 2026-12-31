// Training arena: set any level, switch cooldowns off, and hit dummies
import { S } from './state.js';
import { spawn, clearFoes, foes, TYPE } from './enemies.js';
import { tt, on, cl, set, storeSet, MAXLV } from './util.js';
import { sfx } from './audio.js';
import { MODELS, loadModel } from './gfx.js';
let log = [], total = 0, best = 0, el;
const put = (type, x, z, lv, o) => { const e = spawn(type, x, z, lv, o); if (type === 'dummy') { e.ry = 0; e.hop = 0; } else { e.home.set(x, 0, z); } return e; };
const MORE = ['ball', 'lancer', 'beaker', 'eraser', 'clock', 'stapler', 'paint', 'magnet', 'ghost', 'donut', 'crab', 'calc', 'hilite', 'xlet', 'cell', 'helix', 'seq'];
// the bodies of the bosses are only loaded when somebody needs them
const teacher = (type, z) => { const go = () => { if (!S.arena || type === 'john' && S.enemies.some(e => e.type === 'john')) return; const e = put(type, 0, z, S.me.lv); e.home.set(0, 0, 0); }; if (MODELS[type]) go(); else loadModel(type, 1).then(go, () => emit('toast', tt('โหลดบอสไม่ได้ เช็กเน็ตแล้วลองใหม่', 'Could not load this boss. Check your connection and try again.'))); };
const callFoe = type => { const n = TYPE[type].elite ? 1 : type === 'xlet' ? 4 : 3; for (let i = 0; i < n; i++) put(type, (i - (n - 1) / 2) * 9, -20, S.me.lv); };
export const SETS = {
  basic: () => { put('dummy', 0, -8, S.me.lv, { shield: 0 }).endless = 1; for (const s of [-1, 1]) put('dummy', s * 9, -11, S.me.lv, { shield: 0 }).endless = 1; },
  shield: () => { for (const x of [-7, 7]) put('dummy', x, -12, S.me.lv, { shield: 1 }).endless = 1; },
  weak: () => { for (let i = 0; i < 4; i++) put('dummy', -12 + i * 8, -20, S.me.lv, { shield: 0, hp: .08 }); },
  slime: () => { for (let i = 0; i < 5; i++) put('slime', Math.cos(i * 1.26) * 14, -14 + Math.sin(i * 1.26) * 10, S.me.lv); },
  knight: () => { for (const x of [-6, 6]) put('knight', x, -20, S.me.lv); }, jelly: () => { for (let i = 0; i < 4; i++) put(i % 2 ? 'floss' : 'jelly', -12 + i * 8, -20, S.me.lv); }, king: () => put('king', 0, -24, S.me.lv), golem: () => put('golem', 0, -24, S.me.lv), boy: () => teacher('boy', -24), wit: () => teacher('wit', -24),
  cram: () => { for (let i = 0; i < 4; i++) put(i % 2 ? 'bulb' : 'tome', -12 + i * 8, -20, S.me.lv); }, prof: () => put('prof', 0, -24, S.me.lv),
  john: () => teacher('john', -20)
};
export function openArena(root) {
  el = root; log = []; total = best = 0; const b = (k, th, en) => `<button data-set="${k}" id="ar-${k}">${tt(th, en)}</button>`;
  el.innerHTML = `<button id="ar-t" aria-expanded="true">${tt('แผงฝึก', 'Training panel')}</button><div><label for="ar-lv">${tt('เลเวลทดลอง', 'Test level')} <output id="ar-out"></output></label><input type="range" id="ar-lv" min="0" max="${MAXLV}"><div class="two"><button id="ar-cd" aria-pressed="false">${tt('ไม่มีคูลดาวน์', 'No cooldowns')}</button><button id="ar-god" aria-pressed="false">${tt('อมตะ', 'Take no damage')}</button></div><p class="dps"><span>DPS</span><output id="ar-dps">0</output></p><p class="dps"><span>${tt('ดาเมจรวม', 'Total damage')}</span><output id="ar-sum">0</output></p><div class="two">${b('basic', 'หุ่นซ้อม', 'Dummies')}${b('shield', 'หุ่นมีโล่', 'Shield dummies')}${b('weak', 'หุ่นเลือดน้อย', 'Low-HP dummies')}${b('slime', 'กระดาษเดือด', 'Exam sheets')}${b('knight', 'อัศวินมีโล่', 'Knights')}${b('jelly', 'แก๊งขนม', 'Sweets')}${b('golem', 'โกเลม', 'Golem')}${b('king', 'พญาวุ้น', 'King Jelly')}${b('boy', 'ครูบอย', 'Kru Boy')}${b('wit', 'ครูพี', 'Krupee')}${b('cram', 'แก๊งติวเตอร์', 'Books and bulbs')}${b('prof', 'ศาสตราจารย์ฮูก', 'Professor Hoot')}${b('john', 'จอห์นรัฟ', 'Johnruf')}</div><label for="ar-foe">${tt('สัตว์ประหลาดตัวอื่น', 'More monsters')}</label><div class="two"><select id="ar-foe">${MORE.map(k => `<option value="${k}">${tt(TYPE[k].th, TYPE[k].en)}</option>`).join('')}</select><button id="ar-call">${tt('เรียกออกมา', 'Bring it on')}</button><button id="ar-clear">${tt('ล้างสนาม', 'Clear')}</button><button id="ar-reset">${tt('รีเซ็ตดาเมจ', 'Reset damage')}</button></div><p class="only-key"><kbd>Esc</kbd> ${tt('ปล่อยเมาส์มากดแผงนี้', 'frees the mouse for this panel')}</p></div>`;
  const $ = s => el.querySelector(s), lv = $('#ar-lv'), show = () => { $('#ar-out').textContent = 'Lv ' + S.me.lv; lv.style.setProperty('--v', S.me.lv / MAXLV * 100 + '%'); }; lv.value = S.me.lv; show(); lv.oninput = () => { S.me.setLevel(+lv.value); set.alv = +lv.value; storeSet(); show(); };
  $('#ar-t').onclick = () => { el.classList.toggle('shut'); $('#ar-t').setAttribute('aria-expanded', !el.classList.contains('shut')); }; const tog = (q, k) => { const x = $(q); x.setAttribute('aria-pressed', S.cheats[k]); x.onclick = () => { S.cheats[k] = !S.cheats[k]; x.setAttribute('aria-pressed', S.cheats[k]); if (k === 'cd' && S.cheats.cd) S.me.cd.fill(0); sfx('beep', { v: .4 }); }; }; tog('#ar-cd', 'cd'); tog('#ar-god', 'god');
  for (const x of el.querySelectorAll('[data-set]')) x.onclick = () => { if (foes().length > 14) clearFoes(); SETS[x.dataset.set](); sfx('pop', { v: .6 }); }; $('#ar-call').onclick = () => { if (foes().length > 14) clearFoes(); callFoe($('#ar-foe').value); sfx('pop', { v: .6 }); }; $('#ar-clear').onclick = () => { clearFoes(); sfx('rip', { v: .4 }); }; $('#ar-reset').onclick = () => { total = best = 0; log = []; }; if (innerHeight < 560 || innerWidth < 560) { el.classList.add('shut'); } else el.classList.remove('shut'); el.hidden = false; clearFoes(); SETS.basic(); SETS.shield();
}
export const closeArena = () => { if (el) el.hidden = true; S.cheats.cd = S.cheats.god = false; };
on('hit', (e, d) => { if (!el || el.hidden) return; total += d; log.push([S.t, d]); });
let tick = 0; export function updateArena(dt) { tick -= dt; if (tick > 0 || !el || el.hidden) return; tick = .2; while (log.length && S.t - log[0][0] > 5) log.shift(); const d = log.reduce((a, b) => a + b[1], 0) / cl(log.length ? S.t - log[0][0] : 1, 1, 5); best = Math.max(best, d); el.querySelector('#ar-dps').textContent = Math.round(d); el.querySelector('#ar-sum').textContent = total; }
export const stats = () => ({ total, log: log.length });
