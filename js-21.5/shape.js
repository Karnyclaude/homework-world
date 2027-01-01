// Building blocks for the game's own models. A Bag collects coloured parts and becomes one geometry.
import * as THREE from './lib/three.module.min.js';
import { mix, hsh } from './util.js';
export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const col = c => new THREE.Color(c);
export const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(sx, sy, sz));
// kinds: 0 matte, 1 hair, 2 metal, 3 glowing, 4 skin · flags: 5 = leaves that move in the wind
export class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.a = []; this.i = []; this.nv = 0; this.bone = 0; this.flag = 0; }
  add(g, color, kind = 0, m = null) {
    if (m) { g = g.clone(); g.applyMatrix4(m); }
    if (!g.attributes.normal) g.computeVertexNormals();
    const P = g.attributes.position, N = g.attributes.normal, b = this.nv, c = col(color);
    for (let i = 0; i < P.count; i++) {
      this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i));
      this.c.push(c.r, c.g, c.b); this.a.push(this.bone, kind, this.flag, 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) this.i.push(b + g.index.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i);
    this.nv += P.count; return this;
  }
  on(bone) { this.bone = bone; return this; }
  geo() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n);
    // outline normals: average of all normals that share a position, so the ink line never breaks at hard edges
    const M = new Map(), on = new Float32Array(this.n.length), key = i => `${this.a[i * 4]},${Math.round(this.p[i * 3] * 300)},${Math.round(this.p[i * 3 + 1] * 300)},${Math.round(this.p[i * 3 + 2] * 300)}`, K = [];
    for (let i = 0; i < this.nv; i++) { const k = K[i] = key(i); let a = M.get(k); if (!a) M.set(k, a = [0, 0, 0]); for (let j = 0; j < 3; j++) a[j] += this.n[i * 3 + j]; }
    for (let i = 0; i < this.nv; i++) { const a = M.get(K[i]), l = Math.hypot(...a) || 1; for (let j = 0; j < 3; j++) on[i * 3 + j] = a[j] / l; }
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3)); g.setAttribute('aux', f(this.a, 4)); g.setAttribute('on', new THREE.BufferAttribute(on, 3));
    g.setIndex(this.i); g.computeBoundingSphere(); return g;
  }
}
// the same shape in other colours: { old: new }, and a size
export function recolor(g, map, s = 1) { const q = g.clone(), a = q.attributes.color, L = Object.entries(map).map(([f, t]) => [col(f), col(t)]); for (let i = 0; i < a.count; i++) for (const [f, t] of L) if (Math.abs(a.getX(i) - f.r) + Math.abs(a.getY(i) - f.g) + Math.abs(a.getZ(i) - f.b) < .006) { a.setXYZ(i, t.r, t.g, t.b); break; } if (s !== 1) q.scale(s, s, s); q.computeBoundingSphere(); return q; }
// loft: rings [{y, rx, rz, x, z, p}] -> closed smooth body
export function loft(R, seg = 12) {
  const P = [], I = [], pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  for (const r of R) for (let j = 0; j < seg; j++) { const a = j / seg * Math.PI * 2, e = 2 / (r.p || 2); P.push((r.x || 0) + pw(Math.sin(a), e) * r.rx, r.y, (r.z || 0) + pw(Math.cos(a), e) * (r.rz === undefined ? r.rx : r.rz)); }
  const up = R[0].y > R[R.length - 1].y;
  for (let i = 0; i < R.length - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg, c = a + seg, d = b + seg; up ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); }
  const cap = (i, flip) => { const r = R[i], n = P.length / 3; P.push(r.x || 0, r.y, r.z || 0); for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; flip ? I.push(n, b, a) : I.push(n, a, b); } };
  cap(0, !up); cap(R.length - 1, up);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}
export const limb = (len, r0, r1, seg = 9) => loft([{ y: r0 * .8, rx: r0 * .5 }, { y: r0 * .2, rx: r0 }, { y: -len / 2, rx: (r0 + r1) / 2 }, { y: -len, rx: r1 }, { y: -len - r1 * .7, rx: r1 * .5 }], seg);
export const sph = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, w = 12, h = 9) => { const g = new THREE.SphereGeometry(r, w, h); g.scale(sx, sy, sz); g.translate(x, y, z); return g; };
export const box = (w, h, d, x = 0, y = 0, z = 0) => { const g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; };
export const cyl = (a, b, h, x = 0, y = 0, z = 0, s = 12) => { const g = new THREE.CylinderGeometry(a, b, h, s, 1); g.translate(x, y, z); return g; };
export const cone = (r, h, x = 0, y = 0, z = 0, s = 10) => { const g = new THREE.ConeGeometry(r, h, s, 1); g.translate(x, y, z); return g; };
export const torus = (R, r, x = 0, y = 0, z = 0, s = 24, arc = Math.PI * 2) => { const g = new THREE.TorusGeometry(R, r, 7, s, arc); g.translate(x, y, z); return g; };
export const tube = (pts, r, n = 20, s = 6, closed = false) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), n, r, s, closed);
export function extr(pts, d, bev = 0) { const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1]))), g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: !!bev, bevelSize: bev, bevelThickness: bev, bevelSegments: 1, curveSegments: 8 }); g.translate(0, 0, -d / 2); return g; }
// bumpy blob for rocks and tree crowns
export function blob(r, seed, amt = .2, det = 1, sy = 1) {
  const g = new THREE.IcosahedronGeometry(r, det), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const k = 1 + amt * (hsh(Math.round(p.getX(i) * 9) * 3.1 + Math.round(p.getY(i) * 9) * 7.7 + Math.round(p.getZ(i) * 9) * 1.3 + seed) - .5) * 2; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * sy, p.getZ(i) * k); }
  g.computeVertexNormals(); return g;
}
// join many placed copies of ready geometries into one (used for scenery, one mesh per map tile)
export function mergePlaced(list) {
  let nv = 0, ni = 0; for (const [g] of list) { nv += g.attributes.position.count; ni += g.index.count; }
  const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), O = new Float32Array(nv * 3), C = new Float32Array(nv * 3), A = new Float32Array(nv * 4), I = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
  let v = 0, i = 0; const a = V(), nm = new THREE.Matrix3();
  for (const [g, m, tint] of list) {
    const at = g.attributes, n = at.position.count; nm.getNormalMatrix(m);
    for (let k = 0; k < n; k++) {
      const q = (v + k) * 3; a.fromBufferAttribute(at.position, k).applyMatrix4(m).toArray(P, q); a.fromBufferAttribute(at.normal, k).applyMatrix3(nm).normalize().toArray(N, q); a.fromBufferAttribute(at.on, k).applyMatrix3(nm).normalize().toArray(O, q);
      const t = tint && at.aux.getZ(k) === 5 ? tint : null; C[q] = at.color.getX(k) * (t ? t[0] : 1); C[q + 1] = at.color.getY(k) * (t ? t[1] : 1); C[q + 2] = at.color.getZ(k) * (t ? t[2] : 1);
      A.set([at.aux.getX(k), at.aux.getY(k), at.aux.getZ(k), at.position.getY(k)], (v + k) * 4);
    }
    for (let k = 0; k < g.index.count; k++) I[i++] = v + g.index.getX(k); v += n;
  }
  const g = new THREE.BufferGeometry(); for (const [k, x, s] of [['position', P, 3], ['normal', N, 3], ['on', O, 3], ['color', C, 3], ['aux', A, 4]]) g.setAttribute(k, new THREE.BufferAttribute(x, s));
  g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); return g;
}
