// Gear of Bybrum and Robele: midterm tests, the maths teacher's set square and pair of compasses, and a meadow of flowers
import { Bag, box, cyl, cone, sph, extr, torus, M4 } from '../shape.js';
import { thing } from '../gfx.js';
import { PI, TAU } from '../util.js';
const G = {}, once = (k, f) => G[k] || (G[k] = (() => { const b = new Bag(); f(b); return b.geo(); })()), make = (geo, ow = .024, o = {}) => thing(geo, { own: 1, ow, ...o });
const WH = '#ffffff', INK = '#2b2638', RED = '#ff3b4e', LINE = '#9fb0d6', TEAL = '#25b3a6';
const rand = i => { const x = Math.sin(i * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };

// ---- one page of the midterm test: a title, questions, and a big red cross. It lies flat; both sides are printed ----
const page = (b, m = M4()) => {
  b.add(box(1.5, .05, 2.1), WH, 2, m); for (const s of [-1, 1]) {
    const y = s * .034; b.add(box(.9, .02, .17, 0, y, -.82), INK, 0, m); for (let i = 0; i < 5; i++) { b.add(box(.12, .02, .1, -.56, y, -.5 + i * .29), '#6f7fa8', 0, m); b.add(box(.52 + rand(i + 3) * .36, .02, .06, -.02 + rand(i) * .08, y, -.5 + i * .29), LINE, 0, m); }
    for (const r of [-1, 1]) b.add(box(.13, .03, 1.0), RED, 3, m.clone().multiply(M4(.22, y * 1.2, .28, 0, r * .72, 0))); b.add(torus(.26, .035, 0, 0, 0, 18), RED, 3, m.clone().multiply(M4(.44, y * 1.1, -.72, PI / 2)));
  }
};
export const paperGeo = () => once('page', b => page(b));
// the pile he carries, with a red band around it. Held by the short side, the pages point along +y
export const stack = () => make(once('stack', b => {
  for (let i = 0; i < 7; i++) b.add(box(1.24, .055, 1.72, (rand(i) - .5) * .09, i * .062, (rand(i + 9) - .5) * .1), i % 2 ? '#eef2fb' : WH, 2, M4(0, .5, 0, -PI / 2, 0, 0)); page(b, M4(0, .5, -.45, -PI / 2, 0, 0, .84)); b.add(box(1.36, .5, .24, 0, -.2, 0), RED, 0, M4(0, .7, -.2, 0, 0, 0)); b.add(box(.7, .16, .26, 0, -.2, 0), WH, 0, M4(0, .7, -.2, 0, 0, 0));
}), .024);
// ---- Robele's tools ----
export const squareGeo = () => once('square', b => {
  const bar = (x0, y0, x1, y1, w, c) => { const L = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0); b.add(box(L + w, w, .16), c, 2, M4((x0 + x1) / 2, (y0 + y1) / 2, 0, 0, 0, a)); }; const A = [-1.1, -.8], B = [1.5, -.8], C = [-1.1, 1.5];
  bar(...A, ...B, .4, '#59c8ff'); bar(...A, ...C, .4, '#59c8ff'); bar(...B, ...C, .4, '#7fe0ff'); for (let i = 0; i < 9; i++) { b.add(box(.05, i % 2 ? .12 : .2, .2, -.95 + i * .27, -.92 + (i % 2 ? 0 : .04), 0), WH, 3); b.add(box(i % 2 ? .12 : .2, .05, .2, -1.22 + (i % 2 ? 0 : .04), -.65 + i * .23, 0), WH, 3); } b.add(box(.3, .06, .2, -.73, -.45, 0), WH, 3); b.add(box(.06, .3, .2, -.6, -.58, 0), WH, 3); // the right angle
});
export const square = () => make(squareGeo(), .024);
// a giant pair of compasses: the point stands in the middle, the pencil draws the circle one unit away
export const compassGeo = () => once('compass', b => {
  const leg = (x, c, tip) => { const a = Math.atan2(x, 2.1), L = Math.hypot(x, 2.1); b.add(cyl(.05, .035, L, 0, -L / 2, 0, 8), c, 2, M4(0, 2.2, 0, 0, 0, a)); b.add(cone(.045, .2, 0, -L - .02, 0, 8), tip, 0, M4(0, 2.2, 0, 0, 0, a).multiply(M4(0, 0, 0))); }; leg(0, '#dfe6f2', INK); leg(1, '#ffc531', INK); b.add(cyl(.13, .13, .16, 0, 0, 0, 14), '#ff8a3c', 2, M4(0, 2.2, 0, PI / 2)); b.add(cyl(.05, .05, .4, 0, 2.45, 0, 8), INK); b.add(sph(.08, 0, 2.68, 0, 1, 1, 1, 8, 6), '#ff8a3c', 2); b.add(cyl(.09, .09, .3, 0, 0, 0, 8), '#ff8a3c', 0, M4(.9, .32, 0, 0, 0, .44));
});
// ---- flowers ----
const PET = ['#ff9ec4', '#ffd23f', '#ffffff', '#b99cff', '#ff8f6b', '#8fe0ff'];
const bloom = (b, m, c, r = 1) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(sph(.24 * r, Math.cos(a) * .27 * r, 0, Math.sin(a) * .27 * r, 1, .42, 1, 8, 6), c, 2, m); } b.add(sph(.17 * r, 0, .07 * r, 0, 1, .8, 1, 8, 6), c === '#ffd23f' ? '#ff8a3c' : '#ffd23f', 3, m); };
export const flowerGeo = () => once('flower', b => bloom(b, M4(), PET[0], 1.3));
export const flowerGeo2 = () => once('flower2', b => bloom(b, M4(), PET[2], 1.3));
// a round patch of them, radius 1 (scale it), with stalks and leaves
export const meadow = () => make(once('meadow', b => {
  for (let i = 0; i < 26; i++) { const a = i * 2.4, r = Math.sqrt((i + .5) / 26) * .95, x = Math.cos(a) * r, z = Math.sin(a) * r, y = .16 + rand(i) * .2, tx = (rand(i + 5) - .5) * .5, tz = (rand(i + 8) - .5) * .5; b.add(cyl(.012, .016, y, 0, y / 2, 0, 5), '#3f9b57', 0, M4(x, 0, z)); b.add(sph(.05, .04, y * .45, 0, 1.4, .3, .7, 6, 5), '#59c06a', 0, M4(x, 0, z, 0, a, .4)); bloom(b, M4(x, y, z, tx, a, tz), PET[i % PET.length], .24 + rand(i + 2) * .12); }
}), .012, { cast: 0 });
void TEAL; void extr;
