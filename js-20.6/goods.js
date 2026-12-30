// Everything that goes into the bag: what monsters drop, the dishes you can cook, and what a meal does for you
import { S } from './state.js';
import { W } from './world.js';
import { save, store, tt, emit, on, cl } from './util.js';
// ---- what monsters drop. sell: boy coins for one ----
export const ITEMS = {
  rice: { th: 'ข้าวสาร', en: 'Rice', c: '#f4ead2', sell: 3, say: ['ถุงเล็กๆ แต่หุงแล้วเต็มหม้อ', 'A small bag that fills a whole pot.'] },
  egg: { th: 'ไข่ไก่', en: 'Egg', c: '#ffd9a8', sell: 3, say: ['ฟองนี้ไม่ได้สอบตกนะ มันเกิดมาเป็นเลขศูนย์', 'It is not a zero on a test. It was born that shape.'] },
  herb: { th: 'ใบกะเพรา', en: 'Holy basil', c: '#6fcf5a', sell: 3, say: ['กลิ่นนี้ลอยมาเมื่อไหร่ ทั้งห้องหิวพร้อมกัน', 'One whiff and the whole class gets hungry.'] },
  chili: { th: 'พริก', en: 'Chili', c: '#ff5a4a', sell: 3, say: ['ห้าเม็ดเผ็ดน้อย สิบเม็ดเผ็ดเท่าคะแนนสอบ', 'Five is mild. Ten hurts like a test score.'] },
  lime: { th: 'มะนาว', en: 'Lime', c: '#a9dd4a', sell: 3, say: ['เปรี้ยวจนลืมว่าลืมทำการบ้าน', 'So sour you forget you forgot your homework.'] },
  noodle: { th: 'เส้นก๋วยเตี๋ยว', en: 'Noodles', c: '#ffe9a8', sell: 4, say: ['ยาวกว่าเรียงความ 43 หน้านิดนึง', 'Slightly longer than a 43-page essay.'] },
  meat: { th: 'หมูสด', en: 'Pork', c: '#ff9c9c', sell: 5, say: ['อัศวินพกไว้เป็นเสบียง ตอนนี้เป็นของเราแล้ว', 'The knight packed it for lunch. It is yours now.'] },
  shrimp: { th: 'กุ้งสด', en: 'Shrimp', c: '#ffa56b', sell: 5, say: ['ยังงงอยู่ว่าไปอยู่ในบีกเกอร์ได้ไง', 'Still wondering how it got into a beaker.'] },
  mango: { th: 'มะม่วงสุก', en: 'Ripe mango', c: '#ffc531', sell: 6, say: ['โกเลมซ่อนไว้ในลิ้นชัก สุกพอดีเลย', 'The golem kept it in a drawer. It is just ripe.'] },
  sugar: { th: 'น้ำตาล', en: 'Sugar', c: '#ffffff', sell: 4, say: ['หวานกว่าคำว่า "วันนี้ไม่มีการบ้าน" ไม่ได้หรอก', 'Nothing is sweeter than "no homework today", but this is close.'] },
  coco: { th: 'กะทิ', en: 'Coconut milk', c: '#fff3dc', sell: 5, say: ['คั้นสดจากมะพร้าวเกาะขนมหวาน', 'Fresh from the coconuts of Dessert Island.'] },
  flour: { th: 'แป้งข้าวเจ้า', en: 'Rice flour', c: '#e9e4ff', sell: 4, say: ['ฟุ้งนิดเดียว ขาวไปทั้งชุดนักเรียน', 'One puff and your whole uniform is white.'] },
  jelly: { th: 'วุ้นใส', en: 'Clear jelly', c: '#ff8fb6', sell: 5, say: ['ยังเด้งอยู่ แต่ไม่โกรธแล้ว', 'Still bouncy, no longer angry.'] },
  // only to sell
  star: { th: 'สติกเกอร์ดาวทอง', en: 'Gold star sticker', c: '#ffd23f', sell: 25, gem: 1, say: ['รางวัลเด็กดี ขายได้ราคาดี', 'A prize for good pupils. It sells well.'] },
  redpen: { th: 'ปากกาแดงของครูบอย', en: 'Kru Boy\'s red pen', c: '#ff4747', sell: 160, gem: 1, say: ['หมึกยังไม่แห้ง อย่าให้เขารู้ว่าอยู่ที่เรา', 'The ink is still wet. Do not tell him you have it.'] },
  tube: { th: 'หลอดเรืองแสงของครูพี', en: 'Krupee\'s glowing tube', c: '#7dff9a', sell: 180, gem: 1, say: ['ห้ามดม ห้ามชิม ห้ามถาม', 'Do not smell it, taste it or ask about it.'] },
  crown: { th: 'มงกุฎวุ้น', en: 'Jelly crown', c: '#ff9ccb', sell: 90, gem: 1, say: ['ใส่แล้วหัวเหนียว แต่ดูดี', 'Makes your hair sticky, but it looks great.'] }
};
// ---- dishes. need: what goes in · heal: share of your health at once · min: how long the effect lasts
// dmg, def, cd: like the helpers of a character · xp: more XP · run: faster feet · st: less tired · regen: health every second ----
export const DISH = {
  omelet: { th: 'ข้าวไข่เจียว', en: 'Omelette on rice', c: '#ffcf4a', need: { egg: 2, rice: 1 }, heal: .45, sell: 14, say: ['เมนูแรกของทุกคน กรอบนอก นุ่มใน', 'Everyone\'s first dish. Crisp outside, soft inside.'] },
  basil: { th: 'ข้าวกะเพราไข่ดาว', en: 'Basil pork on rice', c: '#ff8a4a', need: { rice: 1, meat: 1, herb: 1, chili: 1 }, heal: .3, dmg: .2, min: 3, sell: 26, say: ['คิดไม่ออกก็สั่งอันนี้ ถูกเสมอ', 'When you cannot decide, order this. It is always right.'] },
  tomyum: { th: 'ต้มยำกุ้ง', en: 'Tom yum shrimp', c: '#ff6a3c', need: { shrimp: 2, lime: 1, chili: 1, herb: 1 }, heal: .6, def: .2, min: 3, sell: 34, say: ['ซดคำแรก เหงื่อออก ซดคำที่สอง หายป่วย', 'First sip: sweat. Second sip: cured.'] },
  padthai: { th: 'ผัดไทยกุ้งสด', en: 'Pad thai', c: '#ffb35a', need: { noodle: 2, shrimp: 1, egg: 1, lime: 1 }, heal: .35, st: .5, min: 4, sell: 32, say: ['พลังเส้น วิ่งได้ทั้งวัน', 'Noodle power. You could run all day.'] },
  boat: { th: 'ก๋วยเตี๋ยวเรือ', en: 'Boat noodles', c: '#a5603a', need: { noodle: 2, meat: 1, herb: 1 }, heal: .4, def: .15, min: 4, sell: 28, say: ['ชามเล็ก แต่ไม่เคยมีใครกินชามเดียว', 'The bowl is small, but nobody ever stops at one.'] },
  skewer: { th: 'หมูปิ้ง', en: 'Grilled pork skewers', c: '#d9743a', need: { meat: 2, sugar: 1 }, heal: .25, dmg: .12, min: 5, sell: 24, say: ['ยืนกินหน้าประตูโรงเรียน อร่อยที่สุด', 'Best eaten standing at the school gate.'] },
  soda: { th: 'มะนาวโซดา', en: 'Lime soda', c: '#c9f06a', need: { lime: 2, sugar: 1 }, heal: .15, cd: .15, min: 3, sell: 18, say: ['ซ่าถึงสมอง คิดท่าใหม่ออกทันที', 'Fizzes right to your brain. New moves come faster.'] },
  sticky: { th: 'ข้าวเหนียวมะม่วง', en: 'Mango sticky rice', c: '#ffd23f', need: { mango: 1, rice: 1, coco: 1, sugar: 1 }, heal: 1, regen: .01, min: 2, sell: 38, say: ['กินแล้วยิ้มทุกคน แม้แต่ครูบอย', 'Everybody smiles after this, even Kru Boy.'] },
  khrok: { th: 'ขนมครก', en: 'Coconut pancakes', c: '#ffe3b0', need: { flour: 1, coco: 1, sugar: 1 }, heal: .3, regen: .02, min: 1.5, sell: 26, say: ['ร้อนมาก เป่าก่อน... บอกแล้วไง', 'Very hot, so blow on it... told you.'] },
  agar: { th: 'วุ้นกะทิ', en: 'Coconut jelly', c: '#ff9ccb', need: { jelly: 2, coco: 1 }, heal: .3, xp: .3, min: 5, sell: 26, say: ['ใสเหมือนสมองหลังสอบเสร็จ', 'As clear as your head after an exam.'] },
  ice: { th: 'น้ำแข็งไสรวมมิตร', en: 'Shaved ice', c: '#9fe3ff', need: { jelly: 1, sugar: 1, mango: 1 }, heal: .25, run: .18, min: 4, sell: 28, say: ['เย็นขึ้นสมอง ขาวิ่งเอง', 'Brain freeze. Your legs start running by themselves.'] },
  feast: { th: 'ชุดใหญ่กู้เกรด', en: 'The grade-saver feast', c: '#ffd23f', need: { rice: 2, meat: 1, shrimp: 1, mango: 1, jelly: 1, star: 1 }, heal: 1, dmg: .3, def: .2, cd: .1, min: 5, sell: 120, after: 6, say: ['อาหารทั้งโต๊ะ เกรดยังไม่ขึ้น แต่แรงขึ้นแน่', 'A whole table of food. Your grades stay the same, but you do not.'] },
  burnt: { th: 'ก้อนไหม้ปริศนา', en: 'Mystery burnt lump', c: '#4a4152', need: null, heal: .12, sell: 1, say: ['ไม่มีใครกล้าถามว่าเดิมมันคืออะไร', 'Nobody dares ask what it used to be.'] }
};
// the order of the pictures in assets/foes.webp and of the save code: new ones go at the end
export const FOES = ['slime', 'ball', 'knight', 'lancer', 'beaker', 'golem', 'jelly', 'floss', 'king', 'boy', 'wit', 'tome', 'bulb', 'prof', 'piggy', 'john', 'eraser', 'clock', 'stapler', 'paint', 'magnet', 'ghost', 'donut', 'crab', 'calc', 'hilite', 'xlet', 'cell', 'helix', 'seq'];
export const COOKS = Object.keys(DISH).filter(k => DISH[k].need);
export const good = id => ITEMS[id] || DISH[id], label = id => tt(good(id).th, good(id).en);
export const ORDER = [...Object.keys(ITEMS), ...Object.keys(DISH)]; // the order of the icons and of the save code: new things go at the end
// ---- what each monster can leave behind, and how likely (bigger number = more often) ----
export const DROPS = {
  slime: { rice: 4, egg: 4, noodle: 3, herb: 2, star: .3 }, ball: { noodle: 4, egg: 3, herb: 3, sugar: 2, lime: 2, star: .3 },
  knight: { meat: 5, rice: 3, chili: 2, sugar: 1, star: .7 }, lancer: { chili: 4, shrimp: 4, herb: 2, lime: 2, star: .5 }, beaker: { lime: 4, shrimp: 4, chili: 3, star: .5 },
  golem: { meat: 4, mango: 4, rice: 2, star: 2 }, jelly: { jelly: 5, coco: 3, sugar: 2, mango: 1, star: .3 }, floss: { sugar: 5, flour: 4, coco: 2, mango: 2, star: .3 },
  king: { jelly: 4, mango: 3, coco: 3, star: 2 }, boy: { meat: 3, rice: 3, egg: 2, star: 3 }, wit: { shrimp: 3, lime: 3, mango: 2, star: 3 },
  tome: { noodle: 4, rice: 3, egg: 3, star: .4 }, bulb: { lime: 4, sugar: 3, chili: 3, star: .4 }, prof: { meat: 4, mango: 3, herb: 3, star: 3 }, piggy: { rice: 2, sugar: 2, coco: 2 }, john: { star: 8, meat: 2, mango: 2 },
  eraser: { flour: 4, sugar: 3, egg: 3, star: .3 }, clock: { egg: 4, noodle: 3, rice: 3, star: .5 }, stapler: { meat: 4, chili: 3, noodle: 3, star: .5 }, paint: { mango: 4, lime: 3, chili: 3, star: .5 }, magnet: { meat: 3, shrimp: 4, chili: 3, star: .7 }, ghost: { rice: 3, herb: 4, noodle: 3, star: .7 },
  donut: { flour: 5, sugar: 5, egg: 2, star: .4 }, crab: { shrimp: 5, coco: 5, flour: 2, star: .4 }, calc: { noodle: 3, egg: 3, meat: 3, star: .5 }, hilite: { lime: 4, mango: 4, herb: 2, star: .5 }, xlet: { herb: 3, lime: 3, shrimp: 3, star: .8 }, cell: { jelly: 4, coco: 3, egg: 3, star: .5 }, helix: { mango: 3, shrimp: 3, meat: 3, star: 4 }, seq: { meat: 2, mango: 2, star: 6 }
};
export const PRIZE = { boy: 'redpen', wit: 'tube', king: 'crown' /*, new prizes: as an item in ITEMS first */ }; // always in there
export const roll = t => { let n = 0; for (const k in t) n += t[k]; n *= Math.random(); for (const k in t) if ((n -= t[k]) < 0) return k; return Object.keys(t)[0]; };
export function lootOf(e) { const t = DROPS[e.type]; if (!t) return []; const n = e.type === 'john' ? 12 : e.T.boss ? 6 : e.T.elite ? 4 : Math.random() < .4 ? 2 : 1, L = Array.from({ length: n }, () => roll(t)); if (PRIZE[e.type]) L.push(PRIZE[e.type]); return L; }
export const whoDrops = id => Object.keys(DROPS).filter(k => DROPS[k][id] || PRIZE[k] === id);

// ---- the bag ----
export const MAXN = 99, has = id => save.bag?.[id] || 0;
export function put(id, n = 1) { if (!good(id)) return 0; const o = has(id), v = cl(o + n, 0, MAXN); save.bag = { ...save.bag, [id]: v }; if (!v) delete save.bag[id]; if (v > o && !save.seen?.[id]) { save.seen = { ...save.seen, [id]: 1 }; emit('found', id); } emit('goods', id, v - o); return v - o; }
export const known = id => !!save.seen?.[id] || has(id) > 0; // was it ever in the bag?
export function sellGood(id, n) { n = Math.min(n, has(id)); if (!n) return 0; put(id, -n); return n * good(id).sell; }

// ---- cooking: save.cook[dish] = [times cooked, how many were perfect] ----
export const made = id => save.cook?.[id]?.[0] || 0, perfect = id => save.cook?.[id]?.[1] || 0, kinds = () => COOKS.filter(k => made(k)).length, AUTO = 3;
export const locked = id => (DISH[id].after || 0) > kinds();
export const portions = id => locked(id) ? 0 : Math.min(...Object.entries(DISH[id].need).map(([k, n]) => Math.floor(has(k) / n)));
export function cooked(id, how, extra = 0) { // how: 0 burnt, 1 good, 2 perfect
  for (const [k, n] of Object.entries(DISH[id].need)) put(k, -n); const got = how ? how + extra : 1, what = how ? id : 'burnt'; if (how) { save.cook = { ...save.cook, [id]: [Math.min(255, made(id) + 1), Math.min(255, perfect(id) + (how > 1 ? 1 : 0))] }; } put(what, got); if (how && !save.meal) save.meal = id; store(); if (how) emit('cooked', id, got); return { what, got };
}
// ---- the meal you had last. It counts only out in the world, not in the training arena ----
export const FULL = 6; // seconds before you can eat again
export const meal = () => W.practice || S.arena || S.screen !== 'play' ? null : S.fed || null;
export const wait = () => Math.max(0, (S.ate ?? -99) + FULL - S.t);
export const effects = d => { const o = [], p = v => Math.round(v * 100); if (d.heal) o.push(['heal', tt(`เติมเลือด ${p(d.heal)}%`, `Heals ${p(d.heal)}%`)]); if (d.dmg) o.push(['dmg', tt(`โจมตี +${p(d.dmg)}%`, `Attack +${p(d.dmg)}%`)]); if (d.def) o.push(['def', tt(`เจ็บน้อยลง ${p(d.def)}%`, `${p(d.def)}% less damage taken`)]); if (d.cd) o.push(['cd', tt(`คูลดาวน์สั้นลง ${p(d.cd)}%`, `Cooldowns ${p(d.cd)}% shorter`)]); if (d.regen) o.push(['regen', tt(`ฟื้นเลือด ${p(d.regen)}% ทุกวินาที`, `Restores ${p(d.regen)}% health every second`)]); if (d.run) o.push(['run', tt(`วิ่งเร็วขึ้น ${p(d.run)}%`, `Runs ${p(d.run)}% faster`)]); if (d.st) o.push(['st', tt(`เหนื่อยช้าลง ${p(d.st)}%`, `Uses ${p(d.st)}% less stamina`)]); if (d.xp) o.push(['xp', tt(`ได้ XP เพิ่ม ${p(d.xp)}%`, `${p(d.xp)}% more XP`)]); if (d.min) o.push(['min', tt(`นาน ${d.min} นาที`, `Lasts ${d.min} min`)]); return o; };
export function eat(id) { // 'ok', or why not
  const d = DISH[id], me = S.me; if (!d || !has(id)) return 'none'; if (!me || me.dead || S.arena || W.practice) return 'no'; if (wait() > 0) return 'full'; put(id, -1); S.ate = S.t; me.heal(me.max * d.heal); if (d.min) S.fed = { ...d, id, t: 0, dur: d.min * 60 }; if (!has(id) && save.meal === id) save.meal = Object.keys(DISH).find(k => k !== 'burnt' && has(k)) || ''; emit('ate', id, d); store(); return 'ok';
}
on('account', () => { S.fed = null; });
export function digest(dt) { const m = S.fed; if (!m) return; m.t += dt; if (m.regen && S.me && !S.me.dead) S.me.heal(S.me.max * m.regen * dt); if (m.t >= m.dur) { S.fed = null; emit('hungry', m.id); } }
