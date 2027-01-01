// Start-up, the game loop, and moving between the menu, the island and the training arena
import * as THREE from './lib/three.module.min.js';
import { G, U, initGfx, loadModel, autoScale, Q, MODELS } from './gfx.js';
import { S } from './state.js';
import { save, set, store, away, on, emit, tt, cl, mix, PI, hsh } from './util.js';
import { initPadMenu, padMenu } from './padmenu.js';
import { initKeep } from './keep.js';
import { initComfort } from './comfort.js';
import { initInput, pollInput, I, took, clearInput, lock, unlock } from './input.js';
import { build, setMode, regrass, areaAt, update as updateWorld, W, h, floor, normal, clearSpot, ground } from './world.js';
import { initFx, updateFx, clearFx, FXS, mark, dark, pillar, wave } from './fx.js';
import { initDuel } from './duel.js';
import { initMirror } from './mirror.js';
import { Player, camera, CAM, pickTarget, nextTarget } from './player.js';
import { updateFoes, clearFoes, camps, resetCamps, foes, chest, spawn, TYPE, tired, danger, freshBosses, missed } from './enemies.js';
import { initPeople, updateWorldThings, nearUse, refresh, nextLine, choose, last } from './quest.js';
import { openArena, closeArena, updateArena, SETS, stats } from './arena.js';
import * as ui from './ui.js';
import { draw, LOOK, noShadows } from './post.js';
import * as audio from './audio.js';
import { initMarks, updateMarks, clearMarks } from './marks.js';
import { stage, openStage, endStage, stepStage, initStage, swapStage } from './stage.js';
import { hero } from './heroes/index.js';
import { isOpen, there, fetchHero } from './roster.js';
import { P } from './rig.js';
import * as skins from './skins.js';
import { worn, dress, SKINS } from './skins.js';
import { leaveRoom } from './heroes/room.js';
import { initItems, updateItems, items } from './items.js';
import { inWorld, isleAt } from './isles.js';
import { drop as dropJobs } from './side.js';
import { initFood, updateFood, fry, startFry, stopFry, serve } from './food.js';
import { updateLoot, clearLoot, drop as dropLoot } from './loot.js';
import { digest } from './goods.js';
import * as goods from './goods.js';
import { V } from './shape.js';
import { updateFarm, farm, farmTest, startRush } from './harvest.js';
import './cramfoes.js';
import './schoolfoes.js';
import './labfoes.js';
import { updateJohn, hideJohn, johnTest } from './john.js';
const $ = ui.$, bar = (k, s) => { $('#loadbar').style.width = Math.round(k * 100) + '%'; if (s) $('#loadmsg').textContent = s; };
// ---- the character you play ----
let asked = ''; // the character that is still on the way
const cast = {}, bodyKey = (id, skin) => id + (skin ? ':' + skin : ''); // one body per character and skin, kept so switching back is instant
function setHero(id) {
  id = hero(id).id; if (S.screen === 'play' && !isOpen(id)) id = 'pun'; if (!there(id)) { asked = id; fetchHero(id).then(ok => { if (asked !== id) return; asked = ''; if (ok) { if (S.screen === 'play') swap(id); else emit('pickhero', id); } else ui.toast(tt('โหลดตัวละครไม่ได้ เช็กเน็ตแล้วลองใหม่', 'Could not load this character. Check your connection and try again.')); }); return S.me || setHero('pun'); } asked = ''; const o = S.me, skin = worn(id), key = bodyKey(id, skin); if (o && o.h.id === id && o.skin === skin) return o; let m = cast[key]; if (o) { o.stopAct(); o.clear(); cast[bodyKey(o.h.id, o.skin)] = o; o.left = S.t; G.scene.remove(o.actor.group); } if (m) { const gone = S.t - (m.left ?? S.t); m.cd = m.cd.map(c => Math.max(0, c - gone)); G.scene.add(m.actor.group); } else m = cast[key] = new Player(id, skin); if (o && o.h.id === id) m.cd = o.cd.slice();
  S.me = m; m.dead = 0; m.st = m.stMax; m.held = null; m.hold('sword'); m.h.load?.(m); kit(); audio.voice(m.h.voice); emit('hero', id); return m;
}
const kit = () => { I.charge = S.me.kit.skills.map(s => !!s?.hold); ui.buttons(); }; on('kit', kit);
on('account', () => { freshBosses(); if (S.screen === 'menu') { setHero(save.hero); if (!stage.on) menuScene(); } });
// change character in the middle of the game: same place, same share of health
const swap = id => { const o = S.me, k = o.hp / o.max, m = setHero(id); if (m === o) return; m.setLevel(o.lv); m.hp = Math.max(1, Math.round(m.max * k)); m.place(o.pos.x, o.pos.z, o.pos.y); m.state = o.state === 'swim' ? 'swim' : 'air'; m.ry = o.ry; m.inv = 1; if (o.para > 0) { m.para = o.para; m.para0 = o.para0; } /* XX XY holds whoever takes over, too */ clearInput(); pillar(m.pos, 3, 16, m.h.color, .7); wave(m.pos, 7, m.h.color, .5); audio.say('sel'); }; on('swap', swap);
// a skin was put on or taken off: the same character in another body
on('skin', id => { if (!S.me || S.me.h.id !== id || S.me.skin === worn(id)) return; if (S.screen === 'play') { swap(id); return; } setHero(id); if (stage.on) swapStage(); else menuScene(); });
on('pickhero', id => { const m = setHero(id); if (stage.on) swapStage(); else if (S.screen === 'menu') menuScene(); return m; });
on('weak', () => { if (!window.ready) $('#loadmsg').textContent = navigator.onLine ? tt('เน็ตไม่ค่อยดี กำลังลองใหม่…', 'Weak connection, trying again…') : tt('ไม่มีเน็ต รอเน็ตกลับมาอยู่…', 'No connection. Waiting for it to come back…'); });
let paused = false, near = null, tmark = null, rmark = null, prev = 0, slowmo = 1; const tmp = V(), nv = V();

async function boot() {
  window.booted = 1; initKeep(); initComfort(); try { initGfx($('#view')); initMirror(); } catch (e) { bar(0, tt('เครื่องนี้เปิดภาพ 3 มิติไม่ได้ ลองอัปเดตเบราว์เซอร์หรือใช้เบราว์เซอร์อื่น', 'This browser cannot show 3D graphics (WebGL 2). Please update it or try another browser.')); return; }
  if (!isOpen(hero(save.hero).id)) save.hero = 'pun'; await fetchHero(save.hero); const L = [['pun', 1], ['school'], ['shrine'], ['tank'], ['pen'], ['ttube'], ...Object.keys(SKINS).filter(k => k === dress(save.hero)).map(k => [SKINS[k].model, 1])]; /* only what the first picture needs: friends, bosses and other skins come while the menu is open, or when they are needed */ let n = 0; bar(.03, tt('กำลังเรียกเพื่อน…', 'Calling your friends…'));
  await Promise.all(L.map(([a, b]) => loadModel(a, b, 1e9).then(() => bar(.03 + .5 * ++n / L.length)))); bar(.55, tt('กำลังปั้นเกาะ…', 'Building the island…')); await build(k => bar(.55 + .4 * k)); initFood(); initFx(); initMarks(); initInput(); initPadMenu(); initStage(); initItems(); ui.initUi(); initDuel(); setHero(save.hero); initPeople(); toMenu(); noShadows(); G.r.compile(G.scene, G.cam); bar(1); $('#load').hidden = true; requestAnimationFrame(loop); document.fonts?.ready.then(() => 0); window.ready = true; try { sessionStorage.removeItem('hw-tries'); } catch (e) { /* not kept */ }
  if (!navigator.connection?.saveData) setTimeout(async () => { for (const k of ['boy', 'wit']) if (!MODELS[k]) await loadModel(k, 1, 3).catch(() => { }); }, 6000); // the first two bosses, while there is time
}
// ---- the menu picture: your character in the school yard, camera drifting ----
on('stage', v => { if (v) { clearMarks(); openStage(); } else if (stage.on) { endStage(); if (S.screen === 'menu') { if (!isOpen(S.me.h.id)) setHero(isOpen(save.hero) ? save.hero : 'pun'); asked = ''; menuScene(); } } });
function menuScene() { setMode('world'); const me = S.me; me.clear(); me.dead = 0; me.setLevel(save.lv); me.place(2, 118); me.ry = .1; W.time = .4; CAM.free = menuCam; }
function toMenu() { stopFry(); clearLoot(true); S.me?.stopAct(); dropJobs(); S.me?.clear(); endStage(); clearMarks(); S.screen = 'menu'; S.arena = false; paused = false; I.on = false; unlock(); closeArena(); clearFoes(); clearFx(); hideJohn(); S.target = S.boss = null; S.talk = null; emit('talk'); menuScene(); ui.show('menu', true); audio.music('menu'); ui.askLater(); ui.broughtSave(); }
function menuCam(dt, c) { U.see.value.set(0, -999, 0); const t = S.t * .12, port = G.w < G.h * .9, asp = G.w / G.h, off = port ? 0 : -(asp > 1.9 ? .56 : .5) * Math.tan(c.fov * PI / 360) * 13.5 * asp, a = Math.sin(t) * .16 + (port ? 0 : .34), d = port ? 17 : 13.5, x = 2 + Math.sin(a) * d, z = 118 + Math.cos(a) * d, y = S.me.pos.y; c.position.set(x, y + (port ? 4.4 : 3.2) + Math.sin(t * 1.3) * .3, z); c.lookAt(2 + off * Math.cos(a), y + (port ? 4.6 : 4.4), 118 - off * Math.sin(a)); }
function enter(arena) { emit('endduel'); // a room you were waiting in is closed
  clearLoot(true); audio.start(); endStage(); clearMarks(); dropJobs(); S.arena = arena; S.screen = 'play'; document.body.classList.toggle('inarena', arena); CAM.free = null; paused = false; I.on = true; clearInput(); clearFoes(); clearFx(); hideJohn(); ui.hudReset(); const me = setHero(save.hero); me.dead = 0; me.st = me.stMax; me.stopAct(); me.clear(); me.fresh(); me.para = 0; setMode(arena ? 'arena' : 'world'); if (arena) { $('#area').textContent = tt('สนามฝึก', 'Training arena'); me.setLevel(set.alv ?? 50); me.place(0, 10, 0); me.ry = PI; CAM.yaw = PI; CAM.pitch = .32; openArena($('#arena')); audio.music('arena'); } else { closeArena(); refresh(); resetCamps(); me.setLevel(save.lv); W.time = save.time; const p = save.pos; if (p && inWorld(p[0], p[1])) me.place(p[0], p[1]); else me.place(3, 124); me.ry = p ? me.ry : PI; CAM.yaw = p ? p[2] || 0 : PI; CAM.pitch = .26; audio.music(p && isleAt(p[0], p[1])?.ID || (W.night > .5 ? 'night' : 'world')); if (!save.intro) { save.intro = true; setTimeout(() => ui.banner(tt('โลกการบ้าน', 'Homework World'), tt('หาทางไม่ทำการบ้านให้ได้', 'Find a way out of doing homework')), 300); } } CAM.look.set(9e3, 0, 0); CAM.d = 24; ui.quest(); ui.show(null, true); audio.say('sel'); if (!arena) lock();
}
function pause(scr = 'pause') { if (S.duel) { S.duel.menu(); return; } if (S.screen !== 'play' || S.me.dead) return; stopFry(); paused = true; I.on = false; unlock(); clearInput(); keep(); ui.show(scr, true); }
function resume() { if (S.screen !== 'play') { ui.show('menu', true); return; } paused = false; I.on = true; clearInput(); ui.show(null, true); if (!S.arena) lock(); }
// into the ring against other players: level 100 for everybody, nothing of it touches the save
on('duelring', o => { clearLoot(true); audio.start(); endStage(); clearMarks(); dropJobs(); S.screen = 'menu'; CAM.free = null; paused = false; closeArena(); clearFoes(); clearFx(); hideJohn(); S.target = S.boss = null; const me = setHero(o.hero); S.arena = true; S.screen = 'play'; I.on = true; clearInput(); document.body.classList.add('inarena', 'induel'); ui.hudReset(); setMode('arena'); $('#area').textContent = tt('สู้กับผู้เล่น', 'Player vs player'); fresh(o); audio.music('arena'); ui.quest(); ui.show(null, true); S.ready = me; });
// back to the start of a round
const fresh = o => { const me = S.me; me.stopAct(); me.clear(); me.fresh(); me.dead = 0; me.para = 0; me.inv = 0; me.st = me.stMax; me.setLevel(100); me.place(o.x, o.z, 0); me.push.set(0, 0, 0); me.ry = o.ry; me.actor.ex = 'open'; CAM.free = null; CAM.yaw = o.ry; CAM.pitch = .3; CAM.look.set(9e3, 0, 0); clearFx(); clearInput(); }; on('duelround', fresh);
on('duelout', () => { document.body.classList.remove('induel'); toMenu(); }); on('duellock', () => { if (S.duel && I.mode === 'key') lock(); });
const keep = () => { if (S.screen === 'play' && !S.arena && S.me?.dead) store(); if (S.screen === 'play' && !S.arena && S.me && !S.me.dead) { const p = W.mode === 'room' ? W.back : S.me.pos; if (W.mode === 'room' || h(p.x, p.z) > -2) save.pos = [+p.x.toFixed(1), +p.z.toFixed(1), +CAM.yaw.toFixed(2)]; save.time = +W.time.toFixed(4); store(); } };
on('go', async g => { audio.start(); if (/^enter/.test(g)) { if (!isOpen(save.hero)) save.hero = 'pun'; if (!there(save.hero)) { ui.toast(tt('กำลังเรียกตัวละคร…', 'Calling your character…')); if (!await fetchHero(save.hero)) save.hero = 'pun'; } } if (g === 'enterWorld') enter(false); else if (g === 'enterArena') enter(true); else if (g === 'resume') resume(); else if (g === 'quit') { keep(); toMenu(); } });
on('openlog', () => { if (!S.arena) pause('log'); });
// food stations: the recipes first, then the pan. While you cook the mouse stays free for the buttons
on('kitchen', f => { S.kitchen = f; pause('cook'); }); on('cook', id => { const f = S.kitchen; if (!f || S.screen !== 'play') return; paused = false; I.on = true; clearInput(); ui.show(null, true); if (!startFry(f, id)) resume(); }); on('leavefry', () => { stopFry(); clearInput(); if (S.screen === 'play' && !paused) lock(); }); on('talk', () => { if (S.screen !== 'play') return; if (S.talk?.ask) unlock(); else if (!S.talk && !paused && !S.arena) lock(); });
on('halt', () => { if (S.screen === 'play') toMenu(); }); on('admin', () => { if (S.screen === 'play') pause('admin'); else ui.show('admin'); });
on('leaveroom', () => leaveRoom(true)); on('warp', () => { CAM.look.set(9e3, 0, 0); CAM.yaw = S.me.ry; clearFoes(); resetCamps(); });
on('ko', () => { if (S.duel) return; setTimeout(() => { if (S.me.dead) { const b = tired(), p = $('#ko-msg'); p.hidden = !b; if (b) p.textContent = tt(`${TYPE[b.type].th}เหลือพลัง ${Math.max(1, Math.round(b.left * 100))}% กลับไปสู้ต่อภายใน 5 นาที พลังจะยังไม่เต็ม`, `${TYPE[b.type].en} has ${Math.max(1, Math.round(b.left * 100))}% health left. Go back within 5 minutes and it stays that way.`); unlock(); ui.show('ko', true); } }, 1500); });
$('#b-revive').addEventListener('click', () => { const me = S.me; leaveRoom(true); clearFoes(); me.dead = 0; me.hp = me.max; me.inv = 2; if (S.arena) { me.place(0, 10, 0); SETS.basic(); } else { let b = W.spots.ways[0], d = 1e9; for (const w of W.spots.ways) if (save.way.includes(w.id)) { const q = Math.hypot(w.x - me.pos.x, w.z - me.pos.z); if (q < d) { d = q; b = w; } } me.place(b.x + 5, b.z + 5); resetCamps(); } CAM.look.set(9e3, 0, 0); resume(); });
on('regrass', regrass); on('hurtme', (d, from, o) => { if (!missed(o, S.me.pos)) S.me.hurt(d, from, o); }); on('unlocked', () => { if (S.duel) { S.duel.menu(1); return; } if (S.arena) { if (!paused && S.screen === 'play' && !S.me.dead) ui.toast(tt('เมาส์ว่างแล้ว กดแผงฝึกได้ · คลิกสนามเพื่อเล่นต่อ', 'Mouse is free for the panel. Click the arena to play on.')); return; } if (!paused && S.screen === 'play' && !S.talk && !S.me.dead && !fry.on) pause(); });
on('key', a => { if (away()) return; audio.start(); if (S.screen !== 'play') { if (a === 'menu' && ui.shown() !== 'menu') ui.back(); return; } if (S.duel) { if (a === 'menu') S.duel.menu(); else if (a === 'target') nextTarget(S.me); return; } if (a === 'menu') { if (S.arena && !paused && document.pointerLockElement) unlock(); else if (paused) { if (ui.shown() === 'pause') resume(); else ui.back(); } else if (fry.on) emit('leavefry'); else pause(); } else if (paused) { if (a === ui.shown() && ['map', 'log', 'bag'].includes(a)) resume(); } else if (fry.on) { if (a === 'use' || a === 'atk' || a === 'jump') { if (fry.phase === 'go') serve(); else ui.fryKey(); } } else if (S.talk && /^s\d$/.test(a)) choose(+a[1] - 1); else if (a === 'map' || a === 'log' || a === 'bag') { if (!S.arena && !S.talk) pause(a); } else if (a === 'eat') { if (!S.arena && !S.talk) ui.quickEat(); } else if (a === 'target') nextTarget(S.me); else if (a === 'use' || a === 'jump' && S.talk || a === 'atk' && S.talk) { if (S.talk) nextLine(); else if (near && a === 'use') near.f(); } });
for (const e of ['pointerdown', 'keydown', 'touchend']) addEventListener(e, () => audio.start(), { passive: true });
// tap or click an enemy to mark it
on('tap', (x, y, mouse) => { if (S.screen !== 'play' || paused || fry.on) return; if (S.talk) { if (!S.talk.ask || !last(S.talk)) nextLine(); return; } if (mouse && document.pointerLockElement) return; let b = null, D = 74; for (const e of foes()) { chest(e, tmp).project(G.cam); if (tmp.z > 1) continue; const d = Math.hypot((tmp.x * .5 + .5) * G.w - x, (.5 - tmp.y * .5) * G.h - y); if (d < D) { D = d; b = e; } } if (b) S.target = b; });
// a phone can take the graphics away (another app, too little memory). The game waits for them; if they do not come back it saves and starts again, at most three times in a row
let lostT = 0; const lostN = v => { try { if (v === undefined) return +sessionStorage.getItem('hw-lost') || 0; sessionStorage.setItem('hw-lost', v); } catch (e) { return 9; } };
on('gfxlost', () => {
  if (!window.ready) return; if (!paused) pause(); keep(); $('#load').hidden = false; bar(1, tt('ภาพหยุดไปแป๊บ กำลังเปิดใหม่…', 'The picture stopped. Starting it again…')); clearInterval(lostT); let n = 0;
  lostT = setInterval(() => { if (document.hidden || ++n < 6) return; clearInterval(lostT); if (lostN() < 3) { lostN(lostN() + 1); location.reload(); } else bar(1, tt('ภาพ 3 มิติหยุดทำงาน ปิดแอปอื่นแล้วรีเฟรชหน้านี้', 'The 3D picture stopped working. Close other apps and refresh this page.')); }, 1000);
});
on('gfxback', () => { if (!window.ready) return; clearInterval(lostT); $('#load').hidden = true; setTimeout(lostN, 120000, 0); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { keep(); audio.pause(true); if (S.screen === 'play' && !paused && !S.duel) pause(); } else if (!away()) audio.pause(false); });
// the game was opened in a second tab: this one stands still. "Play here" loads the newest save and stops the other one
const stopTab = () => { emit('endduel'); const d = $('#tab'); if (S.screen === 'play' && !paused) pause(); paused = true; I.on = false; unlock(); audio.pause(true); if (!d.open) d.showModal(); }; on('away', stopTab); on('lastkeep', () => { if (!document.hidden && S.screen === 'play') keep(); });
$('#tab').addEventListener('close', stopTab); $('#tab button').addEventListener('click', () => location.reload());
addEventListener('pagehide', keep); document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());

// time in the game, for the leaderboard: it runs while you play, not in the menus, and stops when nobody has touched anything for three minutes
let idle = 0; for (const e of ['keydown', 'pointerdown', 'pointermove', 'touchstart', 'touchmove', 'wheel']) addEventListener(e, () => { idle = 0; }, { passive: true }); const clock = raw => { if (S.screen !== 'play') return; idle = I.x || I.y || I.lx || I.ly || Object.values(I.hold).some(Boolean) ? 0 : idle + raw; if (idle < 180) save.secs = (save.secs || 0) + raw; };
let keepT = 0, musT = 0; function marks() {
  const t = S.target; if (t && (t.dead || t.gone || t.pos.distanceTo(S.me.pos) > 75)) S.target = null; const e = S.target; if (e) { if (!tmark || !tmark.ok) tmark = mark('mark', e.pos.x, e.pos.z, e.r + 1.5, { color: '#ff3b3b', y: e.g }); tmark.move(e.pos.x, e.pos.z, e.g); if (tmark.d) tmark.d.u.r.value.set(e.r + 1.5, e.r + 1.5); } else if (tmark) { tmark.off(); tmark = null; }
  if (I.aim && !I.aim.hold) { const i = +I.aim.a[1] - 1, r = S.me.range(i); if (!rmark) rmark = mark('range', S.me.pos.x, S.me.pos.z, r, { color: '#5fd3ff' }); rmark.move(S.me.pos.x, S.me.pos.z, S.me.pos.y); if (I.aim.dir) { const q = pickTarget(S.me, r, I.aim.dir); if (q) S.target = q; } } else if (rmark) { rmark.off(); rmark = null; }
}
export function step(dt) { // one slice of game time
  S.t += dt; updateItems(dt); S.combat = Math.max(0, S.combat - dt); pollInput(dt); const me = S.me; if (S.screen === 'play') { near = nearUse(); marks(); if (!S.arena) digest(dt); S.mine = 1; try { me.update(dt); me.h.update(dt); } finally { S.mine = 0; } updateFoes(dt); S.duel?.step(dt); updateJohn(dt); if (!S.arena) updateFarm(dt); if (S.arena) updateArena(dt); else if (W.mode !== 'room') { camps(dt); updateWorldThings(dt); updateFood(dt); } if (!S.arena) updateLoot(dt); } else if (stage.on) { S.mine = 1; try { stepStage(dt); } finally { S.mine = 0; } } else { me.state = 'ground'; me.pose = { ...P.cool, hip: Math.sin(S.t * 2) * .02, w: [2.0, .2, .1], ...me.h.rest, head: [0, Math.sin(S.t * .7) * .14, 0] }; me.poseRate = 10; me.actor.ex = Math.sin(S.t * .4) > .3 ? 'smile' : 'open'; me.finish(dt); updateWorldThings(dt); updateFood(dt); }
}
let still = 0; function loop(now) {
  requestAnimationFrame(loop); const raw = Math.min(.25, (now - prev) / 1000 || .016); prev = now; let dt = Math.min(raw, .05); try { padMenu(raw); } catch (e) { rescue(e); } if (paused) { if (now - still > 200) { still = now; draw(S.me.pos, W.sun, 0); } return; } /* nothing moves behind a menu: a few pictures a second are enough, and the battery lasts longer */ still = 0; clock(raw); if (!window.__noauto) autoScale(raw); if (FXS.stop > 0) { FXS.stop -= dt; dt *= .06; } dt *= slowmo;
  const n = dt > .026 ? 2 : 1; try { for (let i = 0; i < n; i++) step(dt / n); } catch (e) { rescue(e); } try { frame(dt, raw); } catch (e) { rescue(e); }
}
// one mistake in the code must never freeze the game: drop the move that went wrong, bring everybody back and play on
let slips = 0; function rescue(e) { if (slips++ < 5) console.error(e); const me = S.me; for (const f of [() => me.stopAct(), () => me.clear(), () => leaveRoom(true), () => clearFx(), () => { S.target = null; }]) try { f(); } catch (x) { if (slips < 5) console.error(x); } }
export function frame(dt, raw = dt) { camera(dt, S.duel?.seen() || S.me); S.duel?.draw(dt, raw); window.__yaw = CAM.yaw; updateWorld(dt, S.t, S.me.pos); updateFx(dt); S.mine = 1; try { S.me.h.draw?.(); } finally { S.mine = 0; } hear(raw); if (S.screen === 'play') { updateMarks(dt); ui.hud(dt, near); ui.barks(dt); keepT += dt; if (keepT > 8) { keepT = 0; if (S.arena) store(); else keep(); } musT -= dt; if (musT < 0) { musT = .5; audio.music(S.arena ? (S.boss ? S.boss.type : 'arena') : S.boss ? S.boss.type : foes().some(e => ['chase', 'wind'].includes(e.st)) ? 'fight' : W.isle ? W.isle : W.night > .5 ? 'night' : 'world'); } } draw(S.me.pos, W.sun, raw); if (set.fps) { fpsN++; fpsT += raw; if (fpsT > .5) { $('#fps').textContent = `${Math.round(fpsN / fpsT)} FPS · ${G.r.info.render.calls} · ${Math.round(G.r.info.render.triangles / 1000)}k · ${Q.name}`; fpsN = fpsT = 0; } } else if ($('#fps').textContent) $('#fps').textContent = ''; }
// ---- what the island sounds like where you stand ----
let earT = 0; function hear(dt) { const p = S.me.pos, y = S.screen === 'play' ? CAM.yaw : 0; audio.ear.x = p.x; audio.ear.z = p.z; audio.ear.rx = Math.cos(y); audio.ear.rz = -Math.sin(y); earT -= dt; if (earT > 0) return; earT = .3; if (W.mode !== 'world') { audio.ambience({ wind: W.mode === 'room' ? 0 : .1, birds: W.mode === 'room' ? 0 : .12, sea: 0, night: 0 }); return; } let sea = 0; for (let i = 0; i < 8; i++) for (const r of [6, 30, 62, 100]) if (h(p.x + Math.cos(i * .785) * r, p.z + Math.sin(i * .785) * r) < -.6) { sea = Math.max(sea, 1 - r / 125); break; } const a = areaAt(p.x, p.z)?.id, bare = ['peak', 'lab', 'hall', 'sweet', 'cram', 'dna'].includes(a), up = cl((p.y - 18) / 110), fly = S.me.state === 'glide' ? .45 : S.me.state === 'air' ? .12 : 0; audio.ambience({ wind: .1 + up * .55 + fly, birds: (1 - W.night) * (bare ? .04 : a === 'forest' ? .5 : a === 'beach' ? .16 : .34) * (1 - up), sea: sea * sea * .6, night: W.night * (bare ? .05 : .24) * (1 - up) }); }
let fpsN = 0, fpsT = 0;
// only on the computer where the game is made: on a real address this would let players change anything
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) && new URLSearchParams(location.search).has('test')) window.GAME = { S, G, W, CAM, I, U, get save() { return save; }, set, step, frame, enter, pause, resume, toMenu, SETS, stats, spawn, foes, LOOK, clearSpot, ground, ui, audio, fetchHero, fry, startFry, serve, stopFry, goods, dropLoot, FXS, clearFoes, clearFx, danger, freshBosses, farm, farmTest, startRush, johnTest, setHero, h, floor, items, skins, stopLoop: () => { paused = true; }, stage, THREE };
boot().catch(e => { console.error(e); bar(0, tt('โหลดไม่สำเร็จ ลองรีเฟรชอีกที', 'Could not load. Please refresh.') + ' (' + e.message + ')'); });
void floor; void normal; void nv; void cl; void mix; void hsh; void dark; void took;
