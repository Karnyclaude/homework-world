// Gear of the /10 characters: the giant cutter, the glue bottle and the red soda, toy planes, and the orbital cannon
import * as THREE from 'three';
import { Bag, box, cyl, cone, sph, extr, loft, torus, tube, M4 } from '../shape.js';
import { thing } from '../gfx.js';
import { PI, TAU } from '../util.js';
const G = {}, once = (k, f) => G[k] || (G[k] = (() => { const b = new Bag(); f(b); return b.geo(); })()), make = (geo, ow = .024, o = {}) => thing(geo, { own: 1, ow, ...o });
const OR = '#ff9f45', DK = '#2b2d3a', ST = '#cdd6e4', WH = '#ffffff', RED = '#ff3b4e';

// ---- Pun's box cutter, as long as he is tall. The hand holds the origin, the blade points along +y and cuts towards +x ----
const plate = (P, d, z = 0, bev = .02) => extr(P, d, bev).translate(0, 0, z - d / 2);
export const cutterGeo = () => once('cutter', b => {
  b.add(plate([[-.5, -1.5], [-.34, -1.72], [.34, -1.72], [.5, -1.5], [.5, 2.3], [.4, 2.62], [-.4, 2.62], [-.5, 2.3]], .5), OR); b.add(plate([[-.56, -1.56], [-.36, -1.84], [.36, -1.84], [.56, -1.56], [.56, -.96], [-.56, -.96]], .58), DK); // the casing and its end cap
  for (const s of [-1, 1]) { b.add(box(.3, 2.9, .06, 0, .86, s * .27), DK); b.add(box(.36, .5, .16, 0, 1.55, s * .32), '#ffe27a', 2); for (let i = 0; i < 3; i++) b.add(box(.38, .06, .2, 0, 1.42 + i * .13, s * .33), '#c98a1a'); for (let i = 0; i < 4; i++) b.add(box(.1, .3, .08, .4, -.5 + i * .42, s * .24), '#d97a1e'); }
  b.add(plate([[-.4, 2.5], [.4, 2.5], [.4, 3.3], [-.4, 3.3]], .3), ST, 2); b.add(plate([[-.33, 3.1], [.35, 3.1], [.35, 7.15], [-.33, 6.2]], .1, 0, .008), '#eaf1fb', 2); // the rail and the blade with its slanted tip
  b.add(plate([[.24, 3.32], [.38, 3.32], [.38, 7.2], [.24, 7.0]], .06, 0, 0), WH, 3); for (let i = 0; i < 4; i++) b.add(box(.86, .05, .13, 0, 0, 0), '#8b9bb5', 0, M4(0, 3.75 + i * .72, 0, 0, 0, .95)); // the edge and the lines where it snaps off
});
export const cutter = () => make(cutterGeo(), .026);
// ---- Namo's glue. The nozzle points along +z, the way he aims ----
export const glue = () => make(once('glue', b => {
  const m = M4(0, .1, -.9, PI / 2); b.add(loft([{ y: -.05, rx: .4, rz: .3 }, { y: .1, rx: .62, rz: .46 }, { y: 2.0, rx: .62, rz: .46 }, { y: 2.45, rx: .34, rz: .3 }, { y: 2.6, rx: .28, rz: .26 }], 18), '#fbfcff', 2, m); b.add(loft([{ y: .55, rx: .645, rz: .48 }, { y: 1.65, rx: .645, rz: .48 }], 18), '#3f86e8', 0, m); b.add(loft([{ y: .48, rx: .65, rz: .485 }, { y: .6, rx: .65, rz: .485 }], 18), '#ffd23f', 0, m); b.add(loft([{ y: 1.6, rx: .65, rz: .485 }, { y: 1.72, rx: .65, rz: .485 }], 18), '#ffd23f', 0, m);
  b.add(loft([{ y: 2.5, rx: .36 }, { y: 2.8, rx: .36 }, { y: 2.86, rx: .27 }, { y: 3.5, rx: .12 }, { y: 3.56, rx: .09 }], 16), '#ff8a2e', 0, m); for (let i = 0; i < 8; i++) b.add(box(.05, .26, .05, Math.sin(i / 8 * TAU) * .36, 2.65, Math.cos(i / 8 * TAU) * .36), '#d96a12', 0, m); b.add(sph(.1, 0, 3.6, 0, 1, 1, 1, 8, 6), '#ffb15c', 0, m);
  b.add(sph(.26, 0, 1.15, .47, 1, 1, .2, 12, 8), WH, 0, m); for (const s of [-1, 1]) b.add(sph(.045, s * .09, 1.2, .53, 1, 1.4, .5, 6, 5), DK, 0, m); b.add(torus(.11, .022, 0, 0, 0, 10, PI), DK, 0, M4(0, .1, -.9, PI / 2).multiply(M4(0, 1.13, .525, 0, 0, PI))); // a smiling label
}), .022);
export const soda = () => make(once('soda', b => { b.add(loft([{ y: -.5, rx: .3 }, { y: -.42, rx: .36 }, { y: .4, rx: .4 }, { y: .5, rx: .42 }], 16), RED, 2); b.add(loft([{ y: -.12, rx: .395 }, { y: .22, rx: .405 }], 16), WH); b.add(cyl(.4, .4, .04, 0, .5, 0, 16), '#ff8a94', 3); b.add(tube([[.1, -.2, 0], [.14, .7, 0], [.2, 1.1, 0], [.42, 1.26, 0]], .05, 12, 6), '#ffe27a'); for (const [x, z] of [[-.12, .1], [.08, -.16]]) b.add(box(.16, .16, .16, x, .54, z), '#ffd6da', 3); }), .02);
export const blobGeo = () => once('gblob', b => { b.add(sph(.42, 0, 0, 0, 1, 1, 1.35, 11, 8), '#fdfeff', 2); b.add(sph(.2, .06, .05, -.6, 1, 1, 1.2, 8, 6), '#f0f5ff', 2); b.add(sph(.11, -.06, 0, -.95, 1, 1, 1, 7, 5), '#ffffff', 2); });
export const dome = () => make(once('gdome', b => { b.add(sph(1, 0, 0, 0, 1, 1, 1, 26, 18), '#fdfeff', 2); for (const [x, y, z, r] of [[-.52, .52, .62, .16], [.6, .3, .68, .1], [.2, .8, .5, .12], [-.75, -.1, .6, .1], [.7, .6, -.3, .14], [-.4, .3, -.85, .15]]) b.add(sph(r, x, y, z, 1, 1, .6, 9, 7), '#ffffff', 3); }), .035);
export const puddle = () => make(once('gpool', b => { const n = 40, P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, r = 1 + .06 * Math.sin(a * 5) + .04 * Math.sin(a * 8 + 1); P.push([Math.sin(a) * r, Math.cos(a) * r]); } b.add(extr(P, .02, .012), '#fbfdff', 2, M4(0, 0, 0, -PI / 2)); for (let i = 1; i < 4; i++) b.add(torus(i * .26, .014, 0, 0, 0, 40), i % 2 ? '#dbe7fb' : '#c6d8f5', 0, M4(0, .045, 0, PI / 2)); }), .012, { cast: 0 });

// ---- Karn's toy planes: a small one that crashes, and one big enough to ride. They fly along +z ----
const body = (b, c1, c2, c3) => {
  b.add(loft([{ y: -2.3, rx: .16 }, { y: -1.7, rx: .4 }, { y: -.2, rx: .72 }, { y: 1.3, rx: .74 }, { y: 1.9, rx: .6 }], 16), c1, 0, M4(0, 0, 0, PI / 2)); b.add(loft([{ y: 1.86, rx: .62 }, { y: 2.12, rx: .56 }, { y: 2.2, rx: .3 }], 16), c2, 0, M4(0, 0, 0, PI / 2)); b.add(loft([{ y: .98, rx: .75 }, { y: 1.26, rx: .755 }], 16), c3, 0, M4(0, 0, 0, PI / 2));
  const wing = (w, l, z, y) => { b.add(extr([[-w, -l / 2], [-w + .25, -l / 2 - .12], [w - .25, -l / 2 - .12], [w, -l / 2], [w, l / 2 - .2], [w - .4, l / 2], [-w + .4, l / 2], [-w, l / 2 - .2]], .16, .03), c1, 0, M4(0, y, z, PI / 2)); for (const s of [-1, 1]) b.add(box(.5, .2, l * .96, s * (w - .62), y - .08, z), c2); }; wing(2.9, 1.25, .5, -.14); wing(1.15, .75, -1.85, .12);
  b.add(extr([[-.45, 0], [.42, 0], [.05, 1.15], [-.4, 1.15]], .14, .02), c2, 0, M4(.07, .22, -1.85, 0, PI / 2)); for (const s of [-1, 1]) { b.add(sph(.15, s * .4, .3, 1.62, 1, 1.3, .7, 8, 6), WH, 3); b.add(sph(.08, s * .42, .3, 1.74, 1, 1.4, .6, 6, 5), DK); } // two eyes, it is a toy
};
export const planeGeo = () => once('plane1', b => { body(b, '#ffffff', '#3fa9ff', '#ffd23f'); b.add(sph(.42, 0, .55, .15, 1, .9, 1.4, 12, 8), '#8fe0ff', 3); b.add(cyl(.95, .95, .04, 0, 0, 0, 20), '#dbe8f6', 0, M4(0, 0, 2.34, PI / 2)); b.add(sph(.2, 0, 0, 2.34, 1, 1, 1.3, 9, 7), '#ff5b4d'); });
export function bigPlane() { const g = make(once('plane2', b => { body(b, '#fdfdff', '#34259a', '#ffd23f'); b.add(loft([{ y: 0, rx: .5, rz: .62 }, { y: .12, rx: .54, rz: .68 }], 18), '#2b2148', 0, M4(0, .6, -.1)); b.add(extr([[-.46, 0], [.46, 0], [.34, .42], [-.34, .42]], .05), '#bfeaff', 3, M4(0, .66, .62, -.45)); const S = Array.from({ length: 10 }, (_, i) => { const a = i / 10 * TAU, r = i % 2 ? .16 : .38; return [Math.sin(a) * r, Math.cos(a) * r]; }); for (const s of [-1, 1]) b.add(extr(S, .04), '#ffd23f', 2, M4(s * 2.1, .06, .5, -PI / 2)); }), .012), p = make(once('prop', b => { for (const a of [0, PI / 2]) b.add(box(2.5, .24, .07, 0, 0, 0), '#ffd23f', 2, M4(0, 0, 0, 0, 0, a)); b.add(sph(.24, 0, 0, .05, 1, 1, 1.4, 10, 8), '#ff5b4d'); }), .012); p.position.set(0, 0, 2.3); g.add(p); g.prop = p; return g; }

// ---- the orbital cannon: it hangs in the sky and looks down (its barrel points along -y) ----
export function station() {
  const g = make(once('station', b => {
    b.add(loft([{ y: 3.2, rx: 1.0 }, { y: 2.9, rx: 1.7 }, { y: .6, rx: 1.9 }, { y: .2, rx: 1.5 }], 20), '#e6ecf7', 2); b.add(loft([{ y: .3, rx: 1.35 }, { y: -.4, rx: 1.15 }, { y: -4.2, rx: .92 }, { y: -4.4, rx: 1.25 }, { y: -5.0, rx: 1.35 }, { y: -5.1, rx: 1.0 }], 20), '#59637c', 2); for (let i = 0; i < 4; i++) b.add(torus(1.2, .13, 0, 0, 0, 24), '#5fd3ff', 3, M4(0, -.9 - i * .85, 0, PI / 2)); b.add(cyl(.95, .95, .06, 0, -5.06, 0, 18), '#d6f7ff', 3); // the barrel with its light rings
    b.add(torus(2.7, .2, 0, 0, 0, 36), '#ffd23f', 2, M4(0, 1.6, 0, PI / 2)); for (let i = 0; i < 4; i++) b.add(box(.22, .22, 1.2, Math.sin(i * PI / 2) * 2.2, 1.6, Math.cos(i * PI / 2) * 2.2).applyMatrix4(new THREE.Matrix4()), '#59637c'); for (const s of [-1, 1]) { b.add(box(2.2, .24, .24, s * 3.4, 1.8, 0), '#59637c'); b.add(box(5, .12, 2.6, s * 6.8, 1.8, 0), '#2347a8', 2); for (let i = 0; i < 5; i++) b.add(box(.08, .16, 2.64, s * (4.6 + i * 1.1), 1.8, 0), '#cfe0ff'); b.add(box(5.04, .16, .1, s * 6.8, 1.8, 0), '#cfe0ff'); }
    b.add(cone(1.1, .7, 0, 3.9, 0, 16), '#b18cff', 2); b.add(cyl(.05, .05, 1.6, 0, 4.7, 0, 6), '#59637c'); b.add(sph(.2, 0, 5.5, 0, 1, 1, 1, 8, 6), '#ff5b6a', 3);
  }), .05, { cast: 0 }); return g;
}
