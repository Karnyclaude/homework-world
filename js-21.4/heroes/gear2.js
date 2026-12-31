// Gear of the /12 characters: fans, twin blades, the salt shaker, the toy hammer, volleyballs and nets, foam blasters, the big brush, and what Ari puts on after a meal
import * as THREE from '../lib/three.module.min.js';
import { Bag, box, cyl, cone, sph, extr, loft, torus, tube, M4, blob, recolor } from '../shape.js';
import { thing } from '../gfx.js';
import { PI, TAU, hsh } from '../util.js';
const G = {}, once = (k, f) => G[k] || (G[k] = (() => { const b = new Bag(); f(b); return b.geo(); })());
const star = (r, q = .45, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * TAU, s = i % 2 ? r * q : r; return [Math.sin(a) * s, Math.cos(a) * s]; });
const make = (geo, ow = .024, o = {}) => thing(geo, { own: 1, ow, ...o });

// ---- อึ้งย้ง's fans. The hand holds the rivet at the origin, the fan opens upwards ----
// colours: pleats, second pleats, edge, ribs, picture. The other looks come out of the portals
export const FAN = {
  jade: ['#38c98d', '#1f9c70', '#ffd76a', '#7a2f3f', '#fff6dc'], fire: ['#ff7a3c', '#e0402e', '#ffe27a', '#5a1f1f', '#fff1b0'], ice: ['#9fe4ff', '#5fb4ee', '#ffffff', '#2b4a8a', '#ffffff'], night: ['#4a3a9a', '#2b2266', '#d6b8ff', '#ffd23f', '#fff6b0'],
  candy: ['#ff9dc6', '#ff6fa6', '#ffffff', '#8a3fa0', '#fff27a'], paper: ['#fffdf4', '#e8e2cf', '#ff5a5a', '#3b5bb5', '#7f9bd8'], gold: ['#ffd23f', '#f2a92e', '#fff6cf', '#a5312f', '#a5312f']
};
export function fanGeo(k = 'jade') {
  return once('fan' + k, b => {
    const [A, B, E, R, M] = FAN[k], n = 12, w = 2.45, r0 = .8, r1 = 2.25, r2 = 2.46, at = (r, a) => [Math.sin(a) * r, Math.cos(a) * r];
    for (let i = 0; i < n; i++) { const a = -w / 2 + i / n * w, c = a + w / n, m = (a + c) / 2, d = i % 2 ? .07 : .12, g = extr([at(r0, a), at(r1, a), at(r1, c), at(r0, c)], d); b.add(g, i % 2 ? B : A, 0); b.add(extr([at(r1, a), at(r2, a), at(r2 + .05, m), at(r2, c), at(r1, c)], d + .04), E, 2); }
    for (let i = 0; i <= n; i += 1) { const a = -w / 2 + i / n * w, big = i === 0 || i === n; b.add(box(big ? .13 : .07, big ? 2.4 : 1.1, big ? .2 : .15, 0, big ? 1.2 : .55, 0), R, 2, M4(0, 0, 0, 0, 0, -a)); }
    for (const s of [-1, 1]) { b.add(cyl(.42, .42, .03, 0, 0, 0, 20), M, k === 'night' || k === 'fire' ? 3 : 0, M4(0, 1.55, s * .075, PI / 2)); for (const [x, y, r] of [[-.72, 1.36, .13], [-.55, 1.28, .17], [-.36, 1.24, .13], [.45, 1.8, .11], [.62, 1.74, .15], [.8, 1.66, .11]]) b.add(cyl(r, r, .035, 0, 0, 0, 12), M, 0, M4(x, y, s * .075, PI / 2)); }
    b.add(sph(.17, 0, 0, 0, 1, 1, 1.1, 10, 8), E, 2); b.add(loft([{ y: -.12, rx: .05 }, { y: -.55, rx: .05, x: .06 }], 6), R); b.add(loft([{ y: -.5, rx: .1, x: .06 }, { y: -.62, rx: .14, x: .07 }, { y: -1.15, rx: .17, x: .1 }], 8), '#ff5a5a', 0);
  });
}
export const fan = (k = 'jade') => make(fanGeo(k), .022, { dbl: 1 });
// the line of the grapple fan: a silk rope with a fan as its head
export function fanRope() {
  const g = new THREE.Group(), l = make(once('silk', b => { b.add(loft([{ y: 0, rx: .1 }, { y: 1, rx: .1 }], 7), '#ffd76a', 3); }), .03, { cast: 0 }), f = fan('jade'), d = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0); f.scale.setScalar(1.15); g.add(l, f);
  g.set = (a, b, spin = 0) => { d.copy(b).sub(a); const L = d.length() || .01; l.position.copy(a); l.scale.set(1, L, 1); l.quaternion.setFromUnitVectors(up, d.divideScalar(L)); f.position.copy(b); f.quaternion.copy(l.quaternion); f.rotateY(spin); }; return g;
}
// a round door to another world
export function portal(c1, c2) {
  const g = make(once('portal' + c1, b => {
    b.add(torus(2.35, .26, 0, 0, 0, 30), c1, 3); b.add(torus(2.72, .1, 0, 0, 0, 30), '#ffffff', 3); b.add(cyl(2.3, 2.3, .04, 0, 0, 0, 30), '#140c26', 0, M4(0, 0, 0, PI / 2));
    for (let j = 0; j < 3; j++) { const P = []; for (let i = 0; i <= 12; i++) { const a = j / 3 * TAU + i * .34, r = .15 + i * .175; P.push([Math.cos(a) * r, Math.sin(a) * r, .06]); } b.add(tube(P, .12, 16, 5), j % 2 ? c2 : c1, 3); } for (let i = 0; i < 9; i++) { const a = hsh(i) * TAU, r = .4 + hsh(i + 9) * 1.7; b.add(sph(.07, Math.cos(a) * r, Math.sin(a) * r, .08, 1, 1, .5, 6, 5), '#ffffff', 3); }
  }), .03, { dbl: 1, cast: 0 }); return g;
}

// ---- Ari: twin blades. The hand is at the origin, the blade points up, the edge faces +x ----
export const twin = puff => make(puff ? G.twinP ||= recolor(twinGeo(), { '#d9d3f2': '#ffd3e2', '#a57bff': '#ff5f95', '#ffd76a': '#ffe27a', '#26305c': '#ea2f4c', '#c9a4ff': '#ff9ec4', '#ff8fb8': '#ffffff' }) : twinGeo(), .02);
const twinGeo = () => once('twin', b => {
  b.add(extr([[-.13, .42], [.16, .42], [.24, 1.4], [.22, 2.5], [.02, 3.25], [-.1, 2.6], [-.15, 1.4]], .1, .014), '#d9d3f2', 2); b.add(extr([[.13, .5], [.17, .5], [.27, 1.4], [.25, 2.5], [.02, 3.3], [.16, 2.45], [.16, 1.4]], .115), '#ffffff', 2); b.add(extr([[-.03, .7], [.05, .7], [.06, 2.1], [0, 2.4], [-.05, 2.1]], .13), '#a57bff', 3);
  b.add(extr([[-.46, .3], [-.2, .24], [.2, .24], [.5, .34], [.36, .46], [-.34, .46]], .2, .03), '#ffd76a', 2); b.add(sph(.11, 0, .35, .12, 1, 1, .6, 8, 6), '#ff8fb8', 3); b.add(loft([{ y: -.62, rx: .11 }, { y: .24, rx: .12 }], 9), '#26305c'); for (let i = 0; i < 3; i++) b.add(torus(.125, .035, 0, 0, 0, 12), '#c9a4ff', 0, M4(0, -.42 + i * .25, 0, PI / 2 + .25)); b.add(sph(.15, 0, -.7, 0, 1, .9, 1, 8, 6), '#ffd76a', 2);
});
export const shaker = () => make(once('shaker', b => { // holes down: it is held upside down
  b.add(loft([{ y: -.55, rx: .34 }, { y: -.4, rx: .42 }, { y: .5, rx: .36 }], 14), '#e6f4ff', 2); b.add(loft([{ y: -.3, rx: .37 }, { y: .1, rx: .355 }], 14), '#ffffff'); b.add(loft([{ y: .46, rx: .4 }, { y: .62, rx: .4 }, { y: .82, rx: .22 }], 14), '#c3cad8', 2); for (let i = 0; i < 6; i++) b.add(sph(.045, Math.cos(i) * .16, .8, Math.sin(i) * .16, 1, .5, 1, 5, 4), '#2a2433'); b.add(extr([[-.12, .16], [.14, .16], [.14, .08], [-.03, .08], [-.03, .03], [.14, .03], [.14, -.17], [-.12, -.17], [-.12, -.09], [.05, -.09], [.05, -.04], [-.12, -.04]], .04), '#ff5a5a', 0, M4(0, .08, .4));
}), .024);
// the hole a salted enemy falls into: a rim of rocks, lava and little flames
export const pit = () => make(once('pit', b => {
  b.add(cyl(1, 1, .02, 0, .02, 0, 34), '#2a0c14'); b.add(cyl(.86, .86, .02, 0, .035, 0, 34), '#7a1414', 3); b.add(cyl(.62, .62, .02, 0, .05, 0, 30), '#ff6a1f', 3); b.add(cyl(.34, .34, .02, 0, .065, 0, 24), '#ffd23f', 3);
  for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, r = .98 + hsh(i) * .08; b.add(blob(.1 + hsh(i + 4) * .06, i + 1, .25, 0), i % 3 ? '#4a2a34' : '#6b3b3f', 0, M4(Math.cos(a) * r, .03, Math.sin(a) * r)); }
}), .02, { cast: 0 });
export const devil = () => make(once('devil', b => { // a cartoon hand that waves from below
  b.add(loft([{ y: -1, rx: .2 }, { y: .5, rx: .26 }], 9), '#d8323c'); b.add(sph(.42, 0, .85, 0, 1, 1, .6, 10, 8), '#ee4a4a'); for (let i = 0; i < 4; i++) { const a = (i - 1.5) * .34; b.add(loft([{ y: 0, rx: .13 }, { y: .62, rx: .11 }], 7), '#ee4a4a', 0, M4(Math.sin(a) * .38, .85 + Math.cos(a) * .3, 0, 0, 0, -a)); b.add(cone(.1, .24, 0, 0, 0, 6), '#2a1420', 0, M4(Math.sin(a) * 1.08, .85 + Math.cos(a) * 1.02, 0, 0, 0, -a)); } b.add(loft([{ y: 0, rx: .13 }, { y: .45, rx: .1 }], 7), '#ee4a4a', 0, M4(.34, .75, 0, 0, 0, -1.2));
}), .03);
// the giant toy hammer
export const hammer = () => make(once('hammer', b => {
  for (let i = 0; i < 6; i++) b.add(loft([{ y: -.9 + i * .72, rx: .17 }, { y: -.9 + (i + 1) * .72, rx: .17 }], 10), i % 2 ? '#fff3dc' : '#ff6f9c'); b.add(sph(.27, 0, -1.0, 0, 1, .8, 1, 9, 7), '#ffd23f', 2); const m = M4(0, 4.3, 0, 0, 0, PI / 2);
  b.add(loft([{ y: -1.75, rx: 1.05 }, { y: -1.6, rx: 1.2 }, { y: 0, rx: 1.32 }, { y: 1.6, rx: 1.2 }, { y: 1.75, rx: 1.05 }], 20), '#b9713d', 0, m); for (const y of [-1.35, 1.35]) b.add(loft([{ y: y - .2, rx: 1.33 }, { y: y + .2, rx: 1.33 }], 20), '#ffd23f', 2, m); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; b.add(box(.05, 2.3, .06, Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3), '#8f5227', 0, m); }
  for (const s of [-1, 1]) { b.add(cyl(.98, .98, .1, 0, s * 1.76, 0, 20), '#ffe9c4', 0, m); b.add(extr(star(.72), .1, .02), '#ff6f9c', 2, m.clone().multiply(M4(0, s * 1.84, 0, PI / 2))); }
}), .03);

// ---- Xinn and Meili: the ball and the net ----
export const ballGeo = () => once('volley', b => { const C = ['#ffffff', '#7fe3b0', '#ffffff', '#ffd76a', '#ffffff', '#7fe3b0']; for (let i = 0; i < 6; i++) b.add(new THREE.SphereGeometry(.62, 4, 12, i / 6 * TAU, TAU / 6), C[i], 2); for (let i = 0; i < 3; i++) b.add(torus(.625, .018, 0, 0, 0, 26), '#3b4a5a', 0, M4(0, 0, 0, 0, i / 3 * PI)); b.add(torus(.625, .018, 0, 0, 0, 26), '#3b4a5a', 0, M4(0, 0, 0, PI / 2)); });
export const teamGeo = () => G.volleyT ||= recolor(ballGeo(), { '#7fe3b0': '#2f7dff', '#ffd76a': '#ffd23f' }), ball = team => make(team ? teamGeo() : ballGeo(), .02);
export const NET = { r: 7, h: 6.4 };
export const net = () => make(once('net', b => { // one side of the square, seen from its middle; two posts are shared at the corners
  const w = NET.r * 2, H = NET.h, t = .07; b.add(cyl(.24, .28, H + .5, -w / 2, (H + .5) / 2, 0, 10), '#ffd76a', 2); b.add(sph(.34, -w / 2, H + .6, 0, 1, 1, 1, 9, 7), '#ff8a5c', 2); b.add(loft([{ y: 0, rx: .5 }, { y: 1.9, rx: .5 }], 12), '#3f7f9f', 0, M4(-w / 2, .1, 0));
  b.add(box(w, .5, .16, 0, H - .25, 0), '#ffffff'); b.add(box(w, .22, .14, 0, 1.0, 0), '#ffffff'); for (let i = 1; i < 14; i++) b.add(box(t, H - 1.3, t, -w / 2 + i, 1 + (H - 1.3) / 2, 0), '#eafff4', 3); for (let i = 1; i < 6; i++) b.add(box(w, t, t, 0, 1 + i * .82, 0), '#eafff4', 3);
}), .018, { dbl: 1 });

// ---- Thun: foam blasters. Bright, chunky toys that shoot glowing balls ----
const FOAM = { base: ['#3f7dff', '#ff8a2e', '#f7f9ff', '#39415c'], suit: ['#232a42', '#f3bd3c', '#4a5474', '#14121a'] }; let BL, OR, WH, GR; // suit: black and gold, for Thun's suit
const foam = (k, name, f, ow) => { [BL, OR, WH, GR] = FOAM[k] || FOAM.base; return make(once(name + k, f), ow); };
const grip = (b, z, r = .22) => b.add(box(.3, .8, .42, 0, 0, 0), GR, 0, M4(0, -.36, z, r)); // blasters point along +z
export const blaster = (k = 'base') => foam(k, 'blaster', b => {
  b.add(box(.46, .56, 1.5, 0, .28, .5), BL); b.add(box(.5, .2, 1.1, 0, .56, .42), WH); b.add(box(.52, .16, .5, 0, .2, .15), OR); b.add(cyl(.2, .2, .6, 0, 0, 0, 12), WH, 0, M4(0, .32, 1.45, PI / 2)); b.add(cyl(.27, .27, .26, 0, 0, 0, 12), OR, 2, M4(0, .32, 1.78, PI / 2)); b.add(cyl(.13, .13, .04, 0, 0, 0, 10), '#1d1526', 0, M4(0, .32, 1.92, PI / 2)); b.add(box(.12, .16, .16, 0, .74, .95), OR); b.add(torus(.17, .05, 0, 0, 0, 12, PI), GR, 0, M4(0, -.02, .42, 0, PI / 2, PI)); b.add(sph(.13, 0, .3, -.26, 1, 1, 1, 8, 6), OR, 2); grip(b, 0);
}, .022);
export const smg = (k = 'base') => foam(k, 'smg', b => {
  b.add(box(.54, .62, 2.1, 0, .3, .55), OR); b.add(box(.58, .2, 1.7, 0, .62, .5), WH); b.add(box(.6, .14, .9, 0, .12, .7), BL); b.add(cyl(.17, .17, 1.0, 0, 0, 0, 12), WH, 0, M4(0, .36, 1.95, PI / 2)); for (let i = 0; i < 3; i++) b.add(cyl(.24, .24, .12, 0, 0, 0, 12), BL, 2, M4(0, .36, 1.75 + i * .25, PI / 2)); b.add(cyl(.28, .28, .26, 0, 0, 0, 12), OR, 2, M4(0, .36, 2.52, PI / 2)); b.add(cyl(.14, .14, .04, 0, 0, 0, 10), '#1d1526', 0, M4(0, .36, 2.66, PI / 2));
  b.add(box(.32, 1.15, .42, 0, -.42, .95), BL, 0); b.add(box(.36, .14, .46, 0, -.95, .95), WH); for (let i = 0; i < 3; i++) b.add(sph(.13, .17, -.2 - i * .28, .95, .5, 1, 1, 7, 6), '#ffe27a', 3); b.add(box(.24, .22, .9, 0, .3, -.85), GR); b.add(box(.3, .7, .2, 0, .14, -1.3), WH); b.add(cyl(.12, .12, .5, 0, 0, 0, 10), GR, 0, M4(0, .92, .4, PI / 2)); grip(b, .1);
}, .022);
export const mortar = (k = 'base') => foam(k, 'mortar', b => { // stands on the ground, the tube points up along +y before it is tilted
  b.add(cyl(1.1, 1.25, .24, 0, .12, 0, 18), GR, 2); b.add(torus(1.12, .1, 0, 0, 0, 20), OR, 2, M4(0, .24, 0, PI / 2)); const m = M4(0, .3, 0, .5); b.add(loft([{ y: 0, rx: .62 }, { y: 3.1, rx: .54 }], 16), BL, 0, m); b.add(sph(.62, 0, .3, 0, 1, .8, 1, 12, 8), GR); for (const y of [.5, 1.6]) b.add(loft([{ y, rx: .68 }, { y: y + .24, rx: .68 }], 16), WH, 2, m); b.add(loft([{ y: 2.85, rx: .7 }, { y: 3.2, rx: .7 }], 16), OR, 2, m); b.add(cyl(.48, .48, .05, 0, 3.19, 0, 14), '#1d1526', 0, m); for (const s of [-1, 1]) b.add(loft([{ y: 0, rx: .1 }, { y: 2.4, rx: .1 }], 7), WH, 2, M4(s * .95, .1, 1.75, -.34, 0, s * .3));
}, .028);
export const shell = (k = 'base') => foam(k, 'shell', b => { b.add(loft([{ y: -.7, rx: .2 }, { y: -.35, rx: .42 }, { y: .3, rx: .44 }, { y: .8, rx: .2 }, { y: .95, rx: .03 }], 14), OR, 2); b.add(loft([{ y: -.12, rx: .455 }, { y: .1, rx: .455 }], 14), WH); for (let i = 0; i < 4; i++) b.add(box(.06, .5, .42, 0, 0, .28), BL, 0, new THREE.Matrix4().makeRotationY(i * PI / 2).multiply(M4(0, -.78, 0))); for (const s of [-1, 1]) b.add(sph(.08, s * .16, .42, .36, 1, 1.3, .5, 6, 5), '#1d1526'); }, .03);
export const pelletGeo = () => once('pellet', b => { b.add(sph(.3, 0, 0, 0, 1, 1, 1.5, 9, 7), '#ffe27a', 3); b.add(sph(.16, 0, 0, .1, 1, 1, 1.6, 7, 6), '#ffffff', 3); });

// ---- N: the brush, his marigold garland, and paint ----
export const PAINT = ['#ff5a7a', '#ffb03a', '#ffe14a', '#4fd18b', '#3fa9ff', '#a66bff'];
export const brush = (c = '#3fa9ff', k = '') => make(once('brush' + c + k, b => {
  const [wood, tie] = k ? ['#a81f3c', '#ffd24a'] : ['#f2b45c', '#ff5a7a'];
  b.add(loft([{ y: -1.5, rx: .07 }, { y: -1.3, rx: .12 }, { y: 0, rx: .17 }, { y: 1.5, rx: .13 }], 10), wood); b.add(loft([{ y: -.5, rx: .19 }, { y: -.3, rx: .185 }], 10), tie); b.add(torus(.1, .035, 0, -1.55, 0, 10), tie); b.add(loft([{ y: 1.4, rx: .17 }, { y: 1.7, rx: .27 }, { y: 2.15, rx: .29 }], 12), '#cfd6e4', 2); for (const y of [1.62, 1.95]) b.add(loft([{ y, rx: .3 }, { y: y + .08, rx: .3 }], 12), '#8c96ac', 2);
  b.add(loft([{ y: 2.1, rx: .28 }, { y: 2.5, rx: .43 }, { y: 2.95, rx: .4 }, { y: 3.2, rx: .3 }], 12), '#5a3a2a'); b.add(loft([{ y: 2.72, rx: .435 }, { y: 3.0, rx: .42 }, { y: 3.45, rx: .24, x: .05 }, { y: 3.85, rx: .03, x: .16 }], 12), c, 2); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(sph(.12, Math.cos(a) * .4, 2.68, Math.sin(a) * .4, .8, 1.5, .8, 6, 5), c, 2); }
}), .022);
export const garland = () => make(once('garland', b => { // around the neck, over the shirt
  for (let i = 0; i < 30; i++) { const a = i / 30 * TAU, s = Math.sin(a), c = Math.cos(a), front = Math.max(0, c); b.add(blob(.15, i + 2, .22, 1), i % 4 === 0 ? '#ff5a3c' : i % 2 ? '#ffc23a' : '#ff9a2e', 0, M4(s * .62, 1.62 - front * front * 1.02 - .05, -.04 + c * .4 + front * .16)); } b.add(blob(.24, 9, .2, 1), '#ff5a3c', 0, M4(0, .5, .56)); b.add(blob(.15, 12, .2, 1), '#ffe27a', 0, M4(0, .5, .72));
}), .018);
export const sash = () => make(once('sash', b => { b.add(loft([{ y: .42, rx: .56, rz: .46 }, { y: .2, rx: .57, rz: .47 }], 20), '#ffc23a', 2); for (const s of [-.16, .1]) b.add(extr([[-.13, 0], [.13, 0], [.2, -1.15], [-.2, -1.05]], .05, .01), '#ffc23a', 2, M4(.42 + s, .32, .3, -.08, .5, s)); b.add(sph(.15, .42, .32, .34, 1, 1, .7, 8, 6), '#ff5a3c', 2); }), .018);
export const dropGeo = c => once('drop' + c, b => { b.add(sph(.4, 0, 0, 0, 1, 1, 1, 9, 7), c, 2); b.add(sph(.2, .36, .2, .1, 1, 1, 1, 7, 5), c, 2); b.add(sph(.14, -.3, -.3, .2, 1, 1, 1, 7, 5), c, 2); });
export const bucket = c => make(once('bucket' + c, b => { b.add(loft([{ y: 0, rx: .9 }, { y: 2, rx: 1.15 }], 16), '#e3e8f2', 2); b.add(loft([{ y: 1.95, rx: 1.22 }, { y: 2.12, rx: 1.22 }], 16), '#aab4c8', 2); b.add(cyl(1.08, 1.08, .06, 0, 2.1, 0, 16), c, 2); for (let i = 0; i < 4; i++) b.add(loft([{ y: 2.1, rx: .2 }, { y: 1.5 - hsh(i) * .8, rx: .17 }, { y: 1.35 - hsh(i) * .8, rx: .08 }], 7), c, 2, M4(Math.cos(i * 1.3) * 1.12, 0, Math.sin(i * 1.3) * 1.12)); }), .03);

// ---- Ari after a meal: a little costume for every enemy. On the head, unless it says back ----
const HAT = {
  slime: b => { b.add(extr([[-1.05, 0], [1.05, 0], [0, 1.25]], .75, .04), '#fbfaf2'); b.add(extr([[-1.35, 0], [1.35, 0], [1.05, .42], [-1.05, .42]], .95, .04), '#ffffff'); for (let i = 0; i < 2; i++) b.add(box(1.7, .06, 1.02, 0, .14 + i * .15, 0), '#7f9bd8'); b.add(extr(star(.24), .84), '#ff5a5a', 0, M4(0, .72, 0)); },
  ball: b => { for (const [x, y, z, r] of [[0, .42, 0, .58], [-.7, .2, .1, .4], [.7, .24, 0, .42]]) b.add(blob(r, 3 + x * 5 | 0, .2, 0), '#ffffff', 0, M4(x, y, z)); },
  knight: b => { b.add(loft([{ y: -.55, rx: 1.3, rz: 1.24 }, { y: .1, rx: 1.24, rz: 1.18 }, { y: .75, rx: .8, rz: .76 }, { y: 1.0, rx: .2, rz: .2 }], 16), '#aeb6cc', 2, M4(0, .18, -.12)); b.add(loft([{ y: -.42, rx: 1.34, rz: 1.28 }, { y: -.62, rx: 1.34, rz: 1.28 }], 16), '#ffd23f', 2, M4(0, .18, -.12)); for (let i = 0; i < 5; i++) b.add(blob(.26 - i * .02, i + 3, .2, 0), '#ff5a5a', 0, M4(0, 1.3 + Math.sin(i * .7) * .25, .1 - i * .3)); },
  lancer: b => { b.add(cyl(.34, .34, 1.1, 0, .75, 0, 6), '#ffc531', 0, M4(0, 0, .35, .25)); b.add(cone(.34, .8, 0, 1.7, 0, 6), '#f3d3a2', 0, M4(0, 0, .35, .25)); b.add(cone(.14, .34, 0, 1.96, 0, 6), '#231a2c', 0, M4(0, 0, .35, .25)); b.add(cyl(.38, .38, .24, 0, .12, 0, 8), '#dfe5f2', 2, M4(0, 0, .35, .25)); for (const s of [-1, 1]) b.add(extr([[0, 0], [s * 1.1, .7], [s * 1.0, .1], [s * .6, -.25]], .08), '#ffffff', 0, M4(s * .95, .1, -.2)); },
  beaker: b => { b.add(torus(1.22, .12, 0, 0, 0, 26), '#39415c', 0, M4(0, -.05, -.05, PI / 2 + .1)); for (const s of [-1, 1]) { b.add(torus(.4, .11, s * .47, 0, 0, 18), '#39415c', 0, M4(0, .12, 1.12, -.28)); b.add(cyl(.38, .38, .08, 0, 0, 0, 16), '#8dff6a', 3, M4(s * .47, .12, 1.12, PI / 2 - .28)); } b.add(loft([{ y: .7, rx: .34 }, { y: .95, rx: .4 }, { y: 1.5, rx: .16 }, { y: 1.8, rx: .16 }, { y: 1.86, rx: .22 }], 12), '#bfeaf2', 2); b.add(loft([{ y: .78, rx: .41 }, { y: 1.1, rx: .36 }], 12), '#8dff6a', 3); },
  golem: b => { b.add(box(1.7, .36, 1.3, 0, .55, -.1), '#d9455f'); b.add(box(1.62, .24, 1.34, .05, .55, -.1), '#fff4d8'); b.add(box(1.4, .32, 1.15, .1, .9, -.1), '#2f6a7a'); b.add(box(1.33, .2, 1.19, .15, .9, -.1), '#fff4d8'); for (const s of [-1, 1]) b.add(cone(.24, .95, 0, 0, 0, 7), '#ffc531', 2, M4(s * 1.05, .75, 0, 0, 0, -s * .55)); },
  jelly: b => { b.add(loft([{ y: -.1, rx: 1.24, rz: 1.18 }, { y: .5, rx: 1.12, rz: 1.06 }, { y: .95, rx: .7, rz: .66 }, { y: 1.12, rx: .1, rz: .1 }], 18), '#ff7ba6', 2, M4(0, .1, -.1)); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; b.add(sph(.26, Math.sin(a) * 1.16, -.05, Math.cos(a) * 1.1 - .1, 1, 1.5, 1, 7, 6), '#ff9cc0', 2); } b.add(sph(.16, -.4, .85, .55, 1.4, .8, .6, 7, 5), '#ffffff', 3); },
  floss: b => { for (const [x, y, z, r, c] of [[0, .75, -.1, .82, '#ffb3e0'], [-.8, .35, 0, .5, '#e3c6ff'], [.8, .4, 0, .52, '#ffd0ee'], [0, 1.35, -.1, .5, '#ffd0ee'], [.35, .5, .55, .42, '#e3c6ff'], [-.35, .55, .5, .4, '#ffb3e0']]) b.add(blob(r, 3 + x * 5 | 0, .2, 1), c, 0, M4(x, y, z)); },
  king: b => { b.add(loft([{ y: .1, rx: 1.02 }, { y: .5, rx: 1.0 }], 20), '#ffd23f', 2, M4(0, .3, -.1)); for (let i = 0; i < 7; i++) { const a = i / 7 * PI * 2; b.add(cone(.24, .7, 0, 0, 0, 7), '#ffd23f', 2, M4(Math.sin(a) * .96, 1.1, Math.cos(a) * .96 - .1)); b.add(sph(.15, Math.sin(a) * .96, 1.5, Math.cos(a) * .96 - .1), i % 2 ? '#ff5f93' : '#7fe0ff', 2); } b.add(sph(.78, 0, .72, -.1, 1, .8, 1, 14, 9), '#ff5f93', 2); },
  dummy: b => { b.add(cyl(.72, .72, .14, 0, 0, 0, 22), '#ffffff', 0, M4(0, 1.1, .1, PI / 2)); b.add(cyl(.5, .5, .18, 0, 0, 0, 20), '#ff5a5a', 0, M4(0, 1.1, .1, PI / 2)); b.add(cyl(.24, .24, .22, 0, 0, 0, 14), '#ffffff', 0, M4(0, 1.1, .1, PI / 2)); b.add(loft([{ y: -.2, rx: .1 }, { y: .5, rx: .1 }], 7), '#8a5a34', 0, M4(0, .2, .1)); },
  boy: b => { b.add(extr([[-1.05, 0], [1.05, 0], [1.05, .14], [-1.05, .14]], .95, .03), '#26305c', 0, M4(0, .9, -.1)); b.add(loft([{ y: .3, rx: .85 }, { y: .92, rx: .78 }], 14), '#26305c', 0, M4(0, 0, -.1)); b.add(loft([{ y: 0, rx: .04 }, { y: -.75, rx: .05 }], 6), '#ffd23f', 2, M4(.98, .98, .3)); b.add(sph(.13, .98, .2, .3), '#ffd23f', 2); b.add(cyl(.11, .11, 1.7, 0, 0, 0, 8), '#ff3b3b', 2, M4(1.18, .1, .15, PI / 2 - .3)); b.add(cone(.11, .28, 0, 0, 0, 8), '#ffffff', 2, M4(1.18, -.16, 1.1, PI / 2 - .3)); },
  wit: b => { b.add(torus(1.22, .11, 0, 0, 0, 26), '#ffffff', 0, M4(0, .3, -.1, PI / 2 + .3)); b.add(cyl(.4, .4, .12, 0, 0, 0, 18), '#eef3fb', 2, M4(0, .75, 1.0, PI / 2 - .5)); b.add(cyl(.14, .14, .16, 0, 0, 0, 12), '#ff4ad0', 3, M4(0, .75, 1.02, PI / 2 - .5)); for (const s of [-1, 1]) { b.add(cyl(.2, .2, .95, 0, 0, 0, 10), '#cfeefa', 2, M4(s * .72, 1.05, -.2, 0, 0, -s * .3)); b.add(cyl(.215, .215, .5, 0, -.2, 0, 10), s > 0 ? '#ff7bd0' : '#8dff6a', 3, M4(s * .72, 1.05, -.2, 0, 0, -s * .3)); } }
};
export const hat = k => make(once('hat' + k, HAT[k] || HAT.slime), .022);
export const smallShield = () => make(once('kshield', b => { b.add(extr([[-.9, 1.0], [.9, 1.0], [.9, -.15], [0, -1.25], [-.9, -.15]], .22, .04), '#ff9f45'); b.add(extr([[-.62, .72], [.62, .72], [.62, -.06], [0, -.9], [-.62, -.06]], .27, .02), '#ffd98a'); b.add(box(.16, 1.0, .3, 0, 0, 0), '#ff6f61'); b.add(box(.8, .16, .3, 0, .2, 0), '#ff6f61'); }), .024);
export const heartGeo = () => once('heart', b => { const P = []; for (let i = 0; i < 26; i++) { const t = i / 26 * TAU; P.push([.062 * 16 * Math.sin(t) ** 3, .062 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]); } b.add(extr(P.reverse(), .3, .08), '#ff6f9c', 2); });
export const bigHeart = () => make(heartGeo(), .03);
