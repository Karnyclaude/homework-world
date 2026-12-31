// Karn's airliners: the A320s that crash into things and the A350 he rides. They fly along +z; one unit is the radius of the cabin
import * as THREE from '../lib/three.module.min.js';
import { Bag, box, cyl, cone, sph, extr, loft, torus, M4 } from '../shape.js';
import { thing } from '../gfx.js';
import { PI, TAU } from '../util.js';
const WH = '#fcfdff', GLASS = '#1c2334', GREY = '#c3ccdc', STEEL = '#8e99ae', NAVY = '#2a2186', GOLD = '#ffd23f', SKY = '#2f9bff', G = {}, once = (k, f) => G[k] || (G[k] = (() => { const b = new Bag(); b.plain = []; f(b); const g = b.geo(), on = g.attributes.on.array; for (const [i, j] of b.plain) on.fill(0, i * 3, j * 3); return g; })()); // plain: parts without an ink line of their own
const along = M4(0, 0, 0, PI / 2); // a body that is drawn upwards, laid down so that its top becomes the nose
// letters made of little squares, for the name on the side
const PIX = { A: '010101111101101', 3: '110001010001110', 2: '110001010100111', 0: '010101101101010', 5: '111100110001110' };
const write = (b, t, z0, up, s, c) => { const n = b.nv; for (const side of [-1, 1]) [...t].forEach((ch, i) => { for (let k = 0; k < 15; k++) if (PIX[ch][k] === '1') { const a = up - (Math.floor(k / 3) - 2) * s; b.add(box(.04, s * 1.03, s * 1.03), c, 0, M4(side * Math.cos(a) * 1.005, Math.sin(a) * 1.005, z0 - side * (((i - (t.length - 1) / 2) * 4) + (k % 3) - 1) * s, 0, 0, side * a)); } }); b.plain.push([n, b.nv]); };
const star = (r, k = .42, n = 5) => Array.from({ length: n * 2 }, (_, i) => { const a = i / n * PI, q = i % 2 ? r * k : r; return [Math.sin(a) * q, Math.cos(a) * q]; });
// a wing: points seen from above [x out from the cabin, z forward], tilted up by rise
const wing = (P, d, rise, s) => extr(P.map(([x, z]) => [x * s, z]), d, .03).rotateX(PI / 2).rotateZ(s * rise);
const fin = (P, d) => extr(P, d, .02).rotateY(-PI / 2); // points [z, y]
// the nose: [how far behind the tip, radius, how far it droops], and glass that lies on it: everything between the heights lo and hi, back to the slanted line from..to
const NOSE = [[0, .08, -.2], [.16, .36, -.18], [.55, .63, -.13], [1.15, .85, -.07], [1.9, .97, -.02], [2.7, 1, 0]], at = d => { let i = 1; while (i < NOSE.length - 1 && d > NOSE[i][0]) i++; const [a, r, y] = NOSE[i - 1], [b, q, w] = NOSE[i], k = Math.min(1, (d - a) / (b - a)); return [r + (q - r) * k, y + (w - y) * k]; };
function glass(H, lo, hi, from, to, off) { const P = [], I = [], ny = 5, nz = 12; for (const s of [-1, 1]) for (let j = 0; j <= ny; j++) { const y = lo + (hi - lo) * j / ny, w = d => { const [r, c] = at(d); return r * r - (y - c) ** 2; }; let a = 0, b = 2.7; for (let k = 0; k < 24; k++) { const m = (a + b) / 2; w(m) > 0 ? b = m : a = m; } const back = from + (to - from) * j / ny; for (let i = 0; i <= nz; i++) { const u = i / nz, d = b + (back - b) * u * u, x = Math.sqrt(Math.max(0, w(d))); P.push(s * x * (1 + off), y + off * .6, H - d + off); } }
  const row = nz + 1; for (const [q, f] of [[0, 1], [(ny + 1) * row, 0]]) for (let j = 0; j < ny; j++) for (let i = 0; i < nz; i++) { const a = q + j * row + i, b = a + 1, c = a + row, d = c + 1; f ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
// H: half the length · W: half the span · e: engine size
function airliner(b, { H, W, e, c, c2, mask, tip, name }) {
  b.add(loft([{ y: -H, rx: .1, z: -.66 }, { y: -H + .25, rx: .2, z: -.63 }, { y: -H + 1.4, rx: .5, z: -.43 }, { y: -H + 3, rx: .83, z: -.17 }, { y: -H + 4.6, rx: 1 }, { y: H - 2.7, rx: 1 }, { y: H - 1.9, rx: .97, z: .02 }, { y: H - 1.15, rx: .85, z: .07 }, { y: H - .55, rx: .63, z: .13 }, { y: H - .16, rx: .36, z: .18 }, { y: H, rx: .08, z: .2 }], 22), WH, 2, along);
  b.add(loft([{ y: -H + 4.4, rx: .93, z: .1 }, { y: H - 2.8, rx: .93, z: .1 }], 22), GREY, 0, along); b.add(sph(1, 0, -.62, .3, .86, .5, 2.7, 16, 10), GREY); // the belly
  b.add(loft([{ y: -H + 1.5, rx: .53, z: -.415 }, { y: -H + 3, rx: .84, z: -.17 }, { y: -H + 3.5, rx: .9, z: -.115 }], 22), c, 0, along); b.add(loft([{ y: -H + 3.48, rx: .905, z: -.115 }, { y: -H + 3.75, rx: .935, z: -.09 }], 22), c2, 0, along); // the painted tail
  const n0 = b.nv; if (mask) { b.add(glass(H, .1, .66, 2.0, 1.75, .02), '#14151e'); b.add(glass(H, .24, .55, 1.72, 1.5, .045), '#3d5680', 3); b.add(box(.05, .5, .8, 0, .42, H - .72), '#14151e'); } else { b.add(glass(H, .2, .58, 1.72, 1.5, .025), GLASS, 2); b.add(box(.05, .5, .6, 0, .4, H - .66), WH); } for (const s of [-1, 1]) for (const [x, z, r] of mask ? [[.47, .86, .55], [.71, 1.2, .95]] : [[.44, .84, .55], [.69, 1.2, .95]]) b.add(box(.045, .44, .13, 0, 0, 0), mask ? '#14151e' : WH, 0, M4(s * x, .4, H - z, -.3, s * r)); b.plain.push([n0, b.nv]);
  for (const s of [-1, 1]) { for (let z = H - 2.75; z > -H + 4.2; z -= .36) b.add(box(.05, .2, .17, s * .985, .2, z), GLASS); for (const z of [H - 2.35, .9, -H + 3.95]) { b.add(box(.04, .78, .4, s * (z < -1 ? .95 : .985), .02, z), STEEL); b.add(box(.06, .7, .32, s * (z < -1 ? .95 : .985), .02, z), WH); } }
  write(b, name, H - 4.6, .7, .135, c);
  for (const s of [-1, 1]) {
    b.add(wing([[.5, 2.3], [2.6, .75], [W, -2.5], [W, -3.05], [2.7, -1.5], [.5, -1.75]], .2, .085, s).translate(0, -.5, 0), '#e4e9f2', 2); b.add(wing([[2.9, -1.34], [W - .5, -2.72], [W - .5, -3.02], [2.9, -1.68]], .23, .085, s).translate(0, -.5, 0), STEEL); // the wing and its flaps
    const ty = -.5 + W * .085; if (tip) for (let i = 0; i < 4; i++) { const a = .35 + i * .3, r = .36; b.add(extr([[-.3 + i * .05, 0], [.26 - i * .02, 0], [.14 - i * .05, r * 1.15], [-.42 + i * .03, r * 1.15]], .1, .01).rotateY(-PI / 2).rotateZ(-s * (PI / 2 - a)), i > 1 ? c2 : c, 0, M4(s * (W - .06 + [0, .36, .62, .78][i]), ty + [0, .13, .36, .68][i], -2.78 - i * .24)); } else b.add(fin([[-.5, 0], [.12, 0], [-.42, 1.35], [-.82, 1.35]], .08).rotateZ(-s * .16), c, 0, M4(s * W, ty, -2.62)); // the tips
    const ex = W * .36, ey = -.62 - e * .62, ez = 1.55, m = M4(s * ex, ey, ez, PI / 2); b.add(loft([{ y: -1.0 * e, rx: .56 * e }, { y: -.35 * e, rx: .86 * e }, { y: 1.0 * e, rx: .94 * e }, { y: 1.5 * e, rx: .9 * e }], 20), c, 0, m); b.add(loft([{ y: 1.42 * e, rx: .94 * e }, { y: 1.62 * e, rx: .88 * e }], 20), GREY, 2, m); b.add(loft([{ y: -1.7 * e, rx: .12 * e }, { y: -.95 * e, rx: .4 * e }], 14), STEEL, 2, m);
    b.add(cyl(.76 * e, .76 * e, .06, 0, 0, 0, 20), '#262b3a', 0, M4(s * ex, ey, ez + 1.62 * e, PI / 2)); for (let i = 0; i < 9; i++) b.add(box(.1 * e, .62 * e, .03, 0, .4 * e, 0), '#6d7892', 0, M4(s * ex, ey, ez + 1.66 * e, 0, 0, i / 9 * TAU)); b.add(sph(.2 * e, s * ex, ey, ez + 1.66 * e, 1, 1, 1.3, 9, 7), WH); b.add(box(.12, e * .9, 1.5, s * ex, ey + e * .95, ez - .35), GREY);
    b.add(wing([[.1, .75], [W * .36, -.75], [W * .36, -1.15], [.1, -.55]], .12, .1, s).translate(0, .42, -H + 1.55), '#e4e9f2', 2);
  }
  b.add(fin([[-H + 3.5, .72], [-H + 2.7, 1.02], [-H + 1.05, 3.5], [-H + .3, 3.5], [-H + .62, .6]], .2), c, 0); b.add(fin([[-H + .72, 1.0], [-H + .5, 3.2], [-H + .22, 3.2], [-H + .42, 1.0]], .24), c2); for (const s of [-1, 1]) b.add(extr(star(.46), .05).rotateY(s * PI / 2), GOLD, 3, M4(s * .13, 2.25, -H + 1.3));
}
export const a320Geo = () => once('a320', b => { airliner(b, { H: 7.2, W: 6.6, e: .72, c: SKY, c2: '#ffffff', name: 'A320' }); const s = .5, p = b.p; for (let i = 0; i < p.length; i++) p[i] *= s; });
// the A350: the dark windscreen, the curved wing tips and the big engines. wheels: out when it is close to the ground
export const a320 = () => thing(a320Geo()); // one of them alone, for pictures
export function a350(gold) {
  const R = 1.35, g = thing(once(gold ? 'a350g' : 'a350', b => { airliner(b, { H: 8.6, W: 8.4, e: 1, c: gold ? NAVY : SKY, c2: gold ? GOLD : NAVY, mask: 1, tip: 1, name: 'A350' }); for (let i = 0; i < b.p.length; i++) b.p[i] *= R; }), { own: 1, ow: .016 });
  const w = thing(once('a350w', b => { for (const [x, z] of [[0, 6.2], [-1.15, -.7], [1.15, -.7]]) { b.add(cyl(.09, .09, 1.1, x, -1.15, z, 8), STEEL); for (const [i, j] of x ? [[-1, -1], [-1, 1], [1, -1], [1, 1]] : [[-1, 0], [1, 0]]) b.add(cyl(.27, .27, .17, 0, 0, 0, 14), '#232633', 0, M4(x + i * .2, -1.72, z + j * .3, 0, 0, PI / 2)); } for (let i = 0; i < b.p.length; i++) b.p[i] *= R; }), { own: 1, ow: .016 });
  g.add(w); g.wheels = w; g.top = R; void torus; void THREE; return g;
}
// ---- the skin "modern plane": a wing and a body in one piece, engines on its back and lines of light. The same directions and sizes as above
const NEON = '#3ff0ff', PINKN = '#ff5ad9', DARK = '#1b2133', HULL = '#d5deee';
function next(b, K) {
  const body = [[-6.2, .5, .14, .25], [-5.2, 1.3, .36, .16], [-3, 2.15, .66, .04], [0, 1.95, .86, 0], [2.6, 1.35, .88, 0], [4.8, .92, .72, .04], [6.4, .5, .42, .1], [7.3, .2, .17, .15], [7.6, .04, .04, .16]].map(([y, rx, rz, z]) => ({ y, rx, rz, z })); b.add(loft(body, 24), HULL, 2, along); b.add(loft(body.slice(1, 8).map(r => ({ ...r, rx: r.rx * .93, rz: r.rz * .9, z: r.z + r.rz * .16 })), 24), DARK, 0, along); // the hull and its dark belly
  b.add(sph(1, 0, .42, 4.9, .62, .42, 1.5, 16, 10), '#101625', 2); b.add(sph(1, 0, .47, 5.0, .5, .39, 1.32, 16, 10), '#2b6f94', 3); // the cockpit: one piece of dark glass
  for (const s of [-1, 1]) {
    b.add(wing([[.9, 3.5], [2.6, .9], [7.6, -3.5], [7.6, -4.2], [3, -3.1], [1.1, -3.9]], .2, .05, s).translate(0, -.02, 0), HULL, 2); const n0 = b.nv; b.add(wing([[1.2, 3.12], [2.66, .92], [7.6, -3.42], [7.6, -3.62], [2.7, .62], [1.2, 2.72]], .25, .05, s).translate(0, .005, 0), NEON, 3); b.add(wing([[3.0, -2.72], [7.1, -3.9], [7.1, -4.04], [3.0, -3.0]], .25, .05, s).translate(0, .005, 0), PINKN, 3); b.plain.push([n0, b.nv]); // the wing, light along its front and its back
    b.add(fin([[-.45, 0], [.42, 0], [-.7, 1.5], [-1.1, 1.5]], .1).rotateZ(-s * .5), DARK, 2, M4(s * 7.55, .36, -3.75)); b.add(fin([[.3, .1], [.44, .1], [-.66, 1.5], [-.8, 1.5]], .13).rotateZ(-s * .5), NEON, 3, M4(s * 7.55, .36, -3.75)); // wing tips
    b.add(fin([[-.9, 0], [1.0, 0], [-.55, 2.0], [-1.25, 2.0]], .16).rotateZ(-s * .62), HULL, 2, M4(s * .95, .3, -4.6)); b.add(fin([[-1.0, 1.55], [-.38, 1.55], [-.55, 2.03], [-1.27, 2.03]], .19).rotateZ(-s * .62), PINKN, 3, M4(s * .95, .3, -4.6)); // the V of the tail
    const m = M4(s * .98, .72, -2.9, PI / 2); b.add(loft([{ y: -1.5, rx: .4, rz: .36 }, { y: -.5, rx: .58, rz: .5 }, { y: 1.1, rx: .56, rz: .46 }, { y: 1.5, rx: .48, rz: .36 }], 18), '#c9d3e6', 2, m); b.add(cyl(.44, .44, .06, 0, 0, 0, 18), DARK, 0, M4(s * .98, .72, -1.38, PI / 2)); b.add(cyl(.33, .33, .1, 0, 0, 0, 16), NEON, 3, M4(s * .98, .72, -4.42, PI / 2)); b.add(cone(.3, 1.5, 0, 0, 0, 14), '#2fa9d8', 3, M4(s * .98, .72, -5.2, -PI / 2)); // an engine on its back, with a blue flame
    const n1 = b.nv; for (let i = 0; i < 9; i++) b.add(box(.05, .13, .3, 0, 0, 0), NEON, 3, M4(s * (1.05 + .1 * i - (i > 5 ? .06 * (i - 5) : 0)), .5 - i * .012, 3.3 - i * .55, 0, -s * .17, s * .5)); b.plain.push([n1, b.nv]); // windows
  }
  b.add(box(.16, .06, 5.4, 0, .86, 0), NEON, 3); for (let i = 0; i < b.p.length; i++) b.p[i] *= K;
}
export const nextGeo = () => once('next', b => next(b, .5));
export function nextBig() {
  const R = 1.5, g = thing(once('nextB', b => next(b, R)), { own: 1, ow: .016 }), w = thing(once('nextW', b => { for (const [x, z] of [[0, 4.6], [-1.5, -1.6], [1.5, -1.6]]) { b.add(cyl(.09, .09, .9, x, -.95, z, 8), STEEL); b.add(torus(.3, .1, 0, 0, 0, 16), '#232633', 0, M4(x, -1.5, z, 0, PI / 2)); b.add(torus(.3, .03, 0, 0, 0, 16), NEON, 3, M4(x + .11, -1.5, z, 0, PI / 2)); b.add(torus(.3, .03, 0, 0, 0, 16), NEON, 3, M4(x - .11, -1.5, z, 0, PI / 2)); } for (let i = 0; i < b.p.length; i++) b.p[i] *= R; }), { own: 1, ow: .016 });
  g.add(w); g.wheels = w; g.top = R * .86; return g;
}
