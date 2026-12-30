// The character screen: the hero stands on the training floor, turn them with a drag, and tap an ability to see it for real
import { G, U } from './gfx.js';
import { S } from './state.js';
import { W, setMode } from './world.js';
import { V } from './shape.js';
import { P } from './rig.js';
import { CAM } from './player.js';
import { SETS } from './arena.js';
import { clearFoes, updateFoes } from './enemies.js';
import { clearFx, burst, wave } from './fx.js';
import { clearInput } from './input.js';
import { cl, damp, ss, PI, save, on } from './util.js';
const $ = s => document.querySelector(s), look = V(), pos = V(), a = V(), b = V(), tmp = V(); export const stage = { on: false, play: null };
let spin = 0, vs = 0, k = 0, after = 0, swings = 0, drag = null, view = '';
export function openStage() { if (stage.on) return; stage.on = true; stage.play = null; clearFoes(); clearFx(); S.target = S.boss = null; const me = S.me; me.clear(); me.dead = 0; me.setLevel(Math.max(50, save.lv)); setMode('arena'); home(); k = 0; spin = vs = 0; look.set(1e4, 0, 0); CAM.free = cam; CAM.yaw = PI; SETS.basic(); }
export function endStage() { if (!stage.on) return; stage.on = false; stage.play = null; const me = S.me; me.stopAct(); me.clear(); clearFoes(); clearFx(); me.fresh(); me.setLevel(save.lv); G.cam.clearViewOffset(); view = ''; CAM.free = null; S.target = null; }
// another character steps onto the stage
export function swapStage() { stage.play = null; clearFx(); clearFoes(); SETS.basic(); S.me.setLevel(Math.max(50, save.lv)); home(); spin = vs = 0; burst(tmp.set(0, 3, 7), 14, { shape: 'star', colors: [S.me.h.color, '#ffffff'], size: 1, speed: 9, life: .6 }); mark(); }
function home() { const me = S.me; me.stopAct(); me.clear(); me.place(0, 7, 0); me.ry = PI; me.charge = 1; me.fresh(); me.inv = 0; }
// i: 0 = basic attack, 1..3 = ability
export function tryMove(i) { if (!stage.on) return; clearInput(); const me = S.me; if (stage.play !== null) clearFx(); clearFoes(); SETS.basic(); home(); stage.play = i; after = 0; spin = 0; swings = 0; if (i) { me.skill(i - 1); if (me.act?.charging) me.act.min = 1.7; } mark(); }
const mark = () => { $('#heroes').classList.toggle('playing', stage.play !== null); for (const c of document.querySelectorAll('#heroinfo .skill')) c.setAttribute('aria-pressed', stage.play !== null && +c.dataset.i === stage.play); };
export function stepStage(dt) {
  const me = S.me; if (stage.play === null) { me.state = 'ground'; const t = S.t; me.pose = { ...P.cool, hip: Math.sin(t * 2) * .02, w: [2.0, .2, .1], ...me.h.rest, head: [0, Math.sin(t * .7) * .14 - cl(spin, -.5, .5) * .4, 0] }; me.poseRate = 10; me.finish(dt); me.actor.ex = Math.sin(t * .4) > .3 ? 'smile' : 'open'; updateFoes(dt); if (!drag) { vs *= Math.exp(-3 * dt); spin += vs * dt; } return; }
  me.update(dt); me.h.update(dt); updateFoes(dt); if (stage.play === 0 && !me.act && swings < 4 && me.charge >= 1) { if (!swings) { me.pos.set(0, 0, -2.6); } swings++; me.act = { t: 0, soft: true, ...me.kit.basic(me) }; }
  if (me.act || stage.play === 0 && swings < 4) after = 0; else after += dt; if (after > (stage.play && me.h.skills[stage.play - 1].show || 1.5)) { stage.play = null; home(); mark(); wave(me.pos, 6, '#5fd3ff', .5); burst(tmp.set(0, 3, 7), 10, { shape: 'star', colors: ['#5fd3ff', '#ffffff'], size: .8, speed: 7, life: .6 }); }
}
function cam(dt, c) {
  const me = S.me, el = $('#heroes'), port = G.w < G.h || G.w < 700, box = $('#heroinfo').getBoundingClientRect(), W_ = Math.round(G.w), H_ = Math.round(G.h); // keep the hero in the middle of the free part of the screen
  const dx = port ? 0 : (W_ - box.left) / 2, top = port ? 58 : 40, bot = port ? H_ - box.top + ($('#slots').offsetHeight || 0) + 8 : ($('#slots').offsetHeight || 90) + 26, dy = (bot - top) / 2, key = [W_, H_, dx | 0, dy | 0].join(); if (key !== view && !el.hidden) { view = key; c.setViewOffset(W_, H_, dx, dy, W_, H_); }
  const free = port ? Math.max(.28, (H_ - bot - top) / H_) : Math.max(.5, (H_ - bot - top) / H_), wide = port ? 1 : (W_ - dx * 2) / H_; k = damp(k, stage.play === null ? 0 : 1, 3.2, dt); const f = 2 * Math.tan(c.fov * PI / 360), d0 = 7.4 / (f * free) + .6, d1 = Math.max(21 / (f * free), 25 / (f * Math.max(.4, wide))) * .92, yaw = PI + .32 + spin;
  a.set(Math.sin(yaw) * d0, me.pos.y * (1 - k) + 3.9, 7 + Math.cos(yaw) * d0); b.set(0, 3.15, 7); const hy = me.pos.y, s = ss(0, 1, k), y = 3 + hy * .55, d2 = d1 + hy * .95; tmp.set(Math.sin(.95) * d2, y + d2 * .2, -1.5 + Math.cos(.95) * d2); a.lerp(tmp, s); tmp.set(0, y, -1.5); b.lerp(tmp, s); if (Math.abs(look.x) > 1e3) { look.copy(b); pos.copy(a); } else { const r = 1 - Math.exp(-(stage.play === null ? 9 : 14) * dt); look.lerp(b, r); pos.lerp(a, r); } c.position.copy(pos); if (c.position.y < .6) c.position.y = .6; c.up.set(0, 1, 0); c.lookAt(look); U.see.value.set(0, -999, 0); void W;
}
export function initStage() { const el = $('#heroes'); el.addEventListener('pointerdown', e => { if (!stage.on || e.target !== el) return; drag = e.clientX; try { el.setPointerCapture(e.pointerId); } catch (er) { /* older browsers */ } }); el.addEventListener('pointermove', e => { if (drag === null) return; const d = (e.clientX - drag) * .011; drag = e.clientX; spin -= d; vs = -d * 40; }); const up = () => { drag = null; }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); }
on('trymove', tryMove);
