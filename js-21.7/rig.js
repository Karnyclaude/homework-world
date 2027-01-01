// A person from the movie: 15 rigid parts posed with simple inverse kinematics, one draw call per pass
import * as THREE from './lib/three.module.min.js';
import { NB, caster, toon, ownUniforms, MODELS, FACES, G, Q, lodFor, lodGeo } from './gfx.js';
import { V } from './shape.js';
import { cl, mix, PI, hsh } from './util.js';
const aimQ = (() => { const x = V(), y = V(), z = V(), m = new THREE.Matrix4(); return (o, a, b, pole) => { y.copy(a).sub(b); y.divideScalar(y.length() || 1); z.copy(pole).addScaledVector(y, -pole.dot(y)); if (z.lengthSq() < 1e-6) z.set(0, 0, 1); z.normalize(); x.crossVectors(y, z).normalize(); m.makeBasis(x, y, z); o.quaternion.setFromRotationMatrix(m); o.position.copy(a); }; })();
function ik(a, b, l1, l2, pole, k, e) { // knee/elbow into k, hand/foot into e
  const d = V().copy(b).sub(a); let L = d.length(); const M = (l1 + l2) * .999; if (L > M) { d.multiplyScalar(M / L); L = M; } if (L < Math.abs(l1 - l2) + .02) { L = Math.abs(l1 - l2) + .02; d.setLength(L); }
  e.copy(a).add(d); const u = d.divideScalar(L), c = cl((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), p = V().copy(pole).addScaledVector(u, -pole.dot(u)); if (p.lengthSq() < 1e-6) p.set(0, 0, -1).addScaledVector(u, u.z); p.normalize();
  k.copy(a).addScaledVector(u, l1 * c).addScaledVector(p, l1 * Math.sqrt(1 - c * c));
}
export const DEF = { hl: [-.74, .16, .12], hr: [.74, .16, .12], fl: [-.27, 0, 0], fr: [.27, 0, .04], lean: [0, 0, 0], head: [0, 0, 0], w: [0, 0, 0], el: [-.35, -.2, -.95], er: [.35, -.2, -.95], rl: [0, 0, 0], rr: [0, 0, 0], hip: 0, rx: 0, rz: 0, sway: 0, bulge: 0, al: 0, ar: 0, sq: 0 };
// blend two poses
export const lp = (a, b, k) => { const o = {}; for (const q in DEF) { const x = a[q] === undefined ? DEF[q] : a[q], y = b[q] === undefined ? DEF[q] : b[q]; o[q] = typeof x === 'number' ? mix(x, y, k) : [mix(x[0], y[0], k), mix(x[1], y[1], k), mix(x[2], y[2], k)]; } if (a.w2 || b.w2) { const x = a.w2 || mir(a.w), y = b.w2 || mir(b.w); o.w2 = [mix(x[0], y[0], k), mix(x[1], y[1], k), mix(x[2], y[2], k)]; } o.gl = (k < .5 ? a : b).gl; o.gr = (k < .5 ? a : b).gr; return o; };
const mir = w => w ? [w[0], -w[1], -w[2]] : [0, 0, 0]; // the left hand copies the right one unless a pose says otherwise (w2)
const HT = { fist: 0, open: 1, point: 2 };
const D2R = (o, v) => o.rotation.set(v[0], v[1], v[2], 'YXZ');
export class Actor {
  constructor(id, o = {}) {
    const j = this.j = MODELS[id]; this.id = id; this.D = j.D; this.T = j.T; this.cy = j.cy; this.face_ = j.face; this.s = o.s || 1; this.seed = hsh(id.charCodeAt(0) * 3 + id.length * 7 + (o.seed || 0)) * 9;
    const u = this.u = ownUniforms(); u.sc.value = j.scale; u.ow.value = .026; this.bones = new Float32Array(NB * 16); u.bones = { value: this.bones }; u.hands = { value: new THREE.Vector2() }; u.sway = { value: 0 }; u.bulge = { value: 0 }; u.map = { value: FACES[id] }; u.fuv = { value: new THREE.Vector4(1, 1, 0, 0) }; u.gp = { value: V() }; u.gn = { value: V(0, 1, 0) };
    const mk = (m, r = 0) => { const x = new THREE.Mesh(j.geo, m); x.frustumCulled = false; x.renderOrder = r; return x; };
    this.group = new THREE.Group(); this.group.actor = this; this.mesh = mk(toon({ RIG: 1, FACE: 1 }, u)); this.line = mk(toon({ RIG: 1, OUTL: 1 }, u)); const su = { ...u, alpha: { value: .36 } }; this.sh = mk(toon({ RIG: 1, PLANAR: 1 }, su), 3); this.group.add(this.mesh, this.line, this.sh, this.cast = caster(j.geo, toon({ RIG: 1, DEPTH: 1 }, u))); this.cast.frustumCulled = false;
    // bones: 0 head 1 torso 2 body 3-5 left arm 6-8 right arm 9-11 left leg 12-14 right leg
    const N = this.N = Array.from({ length: 15 }, () => new THREE.Object3D()), R = this.root = new THREE.Object3D(); this.group.add(R); R.add(N[2]); N[2].add(N[1]); N[1].add(N[0]); N[0].scale.setScalar(j.D.hs);
    for (const i of [3, 4, 5, 6, 7, 8]) N[1].add(N[i]); for (const i of [9, 10, 11, 12, 13, 14]) R.add(N[i]);
    this.wp = new THREE.Object3D(); this.back = new THREE.Object3D(); N[1].add(this.wp, this.back); this.back.position.set(0, 1.35, -.3);
    this.arms = [-1, 1].map(s => ({ s, H: V(), E: V() })); this.pos = R.position; this.ry = 0; this.ex = 'open'; this.blinkT = 1 + Math.random() * 3; this.cur = null; this.pose({}); this.setFace('open');
  }
  setFace(k) { if (k === this.fk) return; const f = this.face_; let i = f.keys.indexOf(k); if (i < 0) i = f.keys.indexOf({ smile: 'happy', grit: 'angry', spit: 'shout', wide: 'shout', grin: 'happy', shout: 'talk' }[k]); if (i < 0) i = 0; this.fk = k; this.u.fuv.value.set(1 / f.n, 1 / f.rows, (i % f.n) / f.n, 1 - (Math.floor(i / f.n) + 1) / f.rows); }
  face(dt, talk) { this.blinkT -= dt; let k = this.ex; if (talk) k = Math.sin(performance.now() * .02) > 0 ? 'talk' : k; else if (this.blinkT < .11 && ['open', 'smile', 'grin'].includes(k)) k = 'blink'; if (this.blinkT < 0) this.blinkT = 2 + Math.random() * 3; this.setFace(k); }
  left() { if (!this.wp2) { this.wp2 = new THREE.Object3D(); this.N[1].add(this.wp2); } return this.wp2; } // what the left hand holds
  // move smoothly towards a pose
  to(p, r, dt) { this.cur = this.cur ? lp(this.cur, p, 1 - Math.exp(-r * dt)) : lp(p, p, 1); this.cur.gl = p.gl; this.cur.gr = p.gr; this.pose(this.cur); }
  pose(o) {
    const D = this.D, N = this.N, R = this.root, s = this.s, k = this.T, g = q => o[q] || DEF[q], sq = o.sq || 0;
    R.scale.set(s * (1 + sq * .35), s * (1 - sq), s * (1 + sq * .35)); R.rotation.set(o.rx || 0, this.ry, o.rz || 0, 'YXZ');
    this.off = this.off || V(); const piv = (o.rx || o.rz) ? V(0, D.hip * s, 0).sub(V(0, D.hip * s, 0).applyEuler(R.rotation)) : null; this.base = this.base || V(); // spin around the hips, not the feet
    const H = v => k ? [v[0] * 1.24, v[1] * 1.25, v[2] * 1.27] : v, F = v => k ? [v[0] * 1.12, v[1] * 1.4, v[2] * 1.4] : v;
    N[2].position.set(0, D.hip + (o.hip || 0) * (k ? 1.42 : 1), 0); D2R(N[1], g('lean')); N[0].position.set(0, D.tor + (.05 - this.cy) * D.hs, .06); D2R(N[0], g('head'));
    for (const a of this.arms) {
      const L = a.s < 0, i = L ? 3 : 6, h = H(g(L ? 'hl' : 'hr')), S = V(a.s * D.sh, D.tor - .22, 0), pl = V(...g(L ? 'el' : 'er')), r = g(L ? 'rl' : 'rr'); ik(S, V(...h), D.a1, D.a2, pl, a.E, a.H); aimQ(N[i], S, a.E, pl); aimQ(N[i + 1], a.E, a.H, pl);
      N[i + 2].position.copy(a.H); N[i + 2].quaternion.copy(N[i + 1].quaternion); if (r[0]) N[i + 2].rotateX(r[0]); if (r[1]) N[i + 2].rotateY(r[1]); if (r[2]) N[i + 2].rotateZ(r[2]);
    }
    for (const sd of [-1, 1]) {
      const L = sd < 0, i = L ? 9 : 12, f = F(g(L ? 'fl' : 'fr')), hp = V(sd * D.hx, -.12, 0).add(N[2].position), an = V(f[0], f[1] + .14, f[2]), pl = V(sd * .12 + (f[0] - sd * D.hx) * .3, .1, 1), kn = V(), e = V();
      ik(hp, an, D.l1, D.l2, pl, kn, e); aimQ(N[i], hp, kn, pl); aimQ(N[i + 1], kn, e, pl); N[i + 2].position.copy(e); N[i + 2].rotation.set((L ? o.al : o.ar) || 0, sd * .12, 0, 'YXZ');
    }
    const A = this.arms[1], d = V().copy(A.H).sub(A.E).normalize(); this.wp.position.copy(A.H).addScaledVector(d, .16); D2R(this.wp, g('w')); if (this.wp2) { const B = this.arms[0], q = V().copy(B.H).sub(B.E).normalize(); this.wp2.position.copy(B.H).addScaledVector(q, .16); D2R(this.wp2, o.w2 || mir(o.w)); }
    this.u.hands.value.set(HT[o.gl] || 0, HT[o.gr] || 0); this.u.sway.value = o.sway || 0; this.u.bulge.value = o.bulge || 0; this.piv = piv;
  }
  // write the bone matrices; call once per frame after pose() and moving pos
  update(ground, normal) {
    if (this.piv) this.root.position.add(this.piv); this.root.updateMatrixWorld(true); if (this.piv) this.root.position.sub(this.piv);
    for (let i = 0; i < 15; i++) this.bones.set(this.N[i].matrixWorld.elements, i * 16);
    const d = G.cam.position.distanceTo(this.root.position); this.line.visible = d < Q.line * .8; const p = this.root.position; this.cast.visible = Q.sm > 0 && d < Q.smr * 1.7; this.sh.visible = d < Q.shadow && d > Q.smr * 1.25 && ground !== undefined && p.y - ground < 30 && ground > -.5;
    let k = this.full ? 0 : lodFor(d / this.s); if (k > this.lod && lodFor(d / this.s * .93) <= this.lod) k = this.lod; this.lod = k; /* a little margin, so nobody flickers between two shapes */ const g = lodGeo(this.j, k); this.mesh.geometry = this.line.geometry = this.cast.geometry = g; if (this.sh.visible) this.sh.geometry = lodGeo(this.j, Math.max(2, k));
    if (this.sh.visible) { this.u.gp.value.set(p.x, ground, p.z); this.u.gn.value.copy(normal || UP); }
  }
  at(i, x = 0, y = 0, z = 0) { return this.N[i].localToWorld(V(x, y, z)); }
}
const UP = V(0, 1, 0);
// ---- the movie's fighting poses ----
export const P = {
  idle: { bulge: .02 }, cool: { hl: [-.6, .35, .38], hr: [.6, .35, .38], lean: [-.05, 0, 0], fl: [-.36, 0, .05], fr: [.36, 0, -.05] },
  ready: { hl: [-.72, .4, .35], hr: [.8, .45, .45], w: [1.05, -.25, .15], lean: [.1, -.18, 0], hip: -.12, fl: [-.4, 0, .3], fr: [.42, 0, -.35], head: [0, .15, 0] },
  wind: { lean: [-.05, -.85, 0], hip: -.3, hr: [.95, 1.35, -.75], hl: [-.15, 1.2, 1.0], fl: [-.45, 0, .6], fr: [.5, 0, -.6], head: [0, .7, 0], w: [-.7, 0, -.9] },
  slashA: { lean: [.3, .7, 0], hip: -.4, hr: [-.35, .9, 1.35], hl: [-.85, .7, -.3], fl: [-.5, 0, .85], fr: [.45, 0, -.8], head: [-.1, -.5, 0], w: [1.5, .8, .4], bulge: .3 },
  slashB: { lean: [.1, -.75, 0], hip: -.35, hr: [1.25, 1.4, .3], hl: [-.4, .7, .7], fl: [-.45, 0, -.5], fr: [.5, 0, .75], head: [-.05, .6, 0], w: [.9, -1.3, -.4], bulge: .25 },
  up: { hr: [.55, 2.55, .55], hl: [.1, 2.35, .9], lean: [-.25, -.1, 0], hip: -.1, fl: [-.5, 0, .35], fr: [.5, 0, -.4], w: [-.7, 0, -.2], head: [-.12, 0, 0] },
  down: { hr: [.1, .55, 1.25], hl: [-.15, .7, 1.15], lean: [.55, .25, 0], hip: -.5, fl: [-.5, 0, .9], fr: [.5, 0, -.7], w: [1.7, 0, .1], head: [-.35, 0, 0], bulge: .4 },
  cast: { hl: [-.24, 1.45, 1.38], hr: [.24, 1.45, 1.38], gl: 'open', gr: 'open', rl: [1.3, 0, 0], rr: [1.3, 0, 0], lean: [.1, 0, 0], hip: -.35, fl: [-.55, 0, .7], fr: [.5, 0, -.75] },
  inhale: { hl: [-1.0, .9, -.35], hr: [1.0, .9, -.35], lean: [-.42, 0, 0], head: [-.35, 0, 0], hip: -.12, fl: [-.45, 0, .3], fr: [.45, 0, -.3], sq: -.06 },
  spit: { hl: [-.95, .6, -.75], hr: [.95, .6, -.75], lean: [.55, 0, 0], head: [-.3, 0, 0], hip: -.35, fl: [-.5, 0, .7], fr: [.5, 0, -.6], bulge: .5, sq: .05 },
  raise: { hl: [-.95, 2.55, .35], hr: [.95, 2.55, .35], gl: 'open', gr: 'open', lean: [-.18, 0, 0], fl: [-.42, 0, .1], fr: [.42, 0, -.1], head: [-.25, 0, 0] },
  roar: { hl: [-1.05, .75, .35], hr: [1.05, .75, .35], lean: [-.2, 0, 0], hip: -.25, fl: [-.6, 0, .1], fr: [.6, 0, -.1], head: [-.25, 0, 0] },
  point: { hr: [.25, 1.5, 1.5], gr: 'point', hl: [-.7, .5, -.1], lean: [.08, .35, 0], head: [0, -.3, 0], fl: [-.32, 0, .25], fr: [.32, 0, -.2] },
  hurt: { hl: [-1.0, 1.35, .9], hr: [1.0, 1.2, .95], gl: 'open', gr: 'open', lean: [-.45, .2, 0], head: [-.35, .2, .1], hip: -.12, fl: [-.35, .25, .6], fr: [.3, .1, .35] },
  jump: { hl: [-1.0, 1.5, .3], hr: [.95, 1.2, .35], w: [.6, 0, -.5], lean: [.08, 0, 0], head: [-.1, 0, 0], fl: [-.3, .75, .5], fr: [.3, .25, -.35], bulge: .1 },
  fall: { hl: [-1.15, 1.8, .1], hr: [1.1, 1.7, .1], gl: 'open', w: [.2, 0, -.7], lean: [.14, 0, 0], head: [.1, 0, 0], fl: [-.35, .35, .35], fr: [.35, .55, -.25], bulge: -.3 },
  glide: { hl: [-1.3, 1.5, -.1], hr: [1.3, 1.5, -.1], gl: 'open', w: [1.4, 0, -1.2], lean: [.1, 0, 0], head: [-.7, 0, 0], fl: [-.24, .1, -.3], fr: [.24, .1, -.45], al: .8, ar: .8, bulge: .5 },
  hover: { hl: [-1.2, 1.9, .3], hr: [1.2, 1.9, .3], gl: 'open', gr: 'open', lean: [-.08, 0, 0], head: [.25, 0, 0], fl: [-.28, .35, .15], fr: [.26, .6, .25], al: .5, ar: .6, bulge: .1 },
  dive: { hr: [.3, 2.5, .5], hl: [.05, 2.5, .6], lean: [.25, 0, 0], head: [-.45, 0, 0], fl: [-.26, .3, -.45], fr: [.26, .5, -.2], al: .6, ar: .6, w: [-.8, 0, 0], bulge: -.5 },
  smash: { hr: [.12, .35, 1.2], hl: [-.12, .45, 1.15], lean: [.75, 0, 0], hip: -.85, fl: [-.6, 0, .6], fr: [.55, 0, -.75], head: [-.5, 0, 0], w: [2.0, 0, 0], bulge: .6 },
  swim: { hl: [-.6, 1.9, 1.0], hr: [.6, 1.9, 1.0], gl: 'open', gr: 'open', lean: [.2, 0, 0], head: [-.9, 0, 0], fl: [-.24, .2, -.5], fr: [.24, .2, -.4], al: .9, ar: .9 },
  climb: { hl: [-.5, 2.2, .7], hr: [.5, 1.5, .7], gl: 'open', gr: 'open', lean: [.1, 0, 0], head: [-.35, 0, 0], fl: [-.35, .9, .55], fr: [.35, .3, .55] },
  lie: { hl: [-1.15, 1.2, .1], hr: [1.2, 1.75, .15], gl: 'open', gr: 'open', fl: [-.45, 0, .1], fr: [.5, .05, .12], head: [0, .25, .15] },
  kneel: { hip: -.95, lean: [.35, .1, 0], hl: [-.45, .3, .75], hr: [.62, -.35, .6], fl: [-.35, 0, .65], fr: [.35, .1, -.75], ar: .9, head: [.25, 0, 0] },
  happy: { hl: [-.95, 2.4, .25], hr: [.95, 2.4, .25], lean: [-.1, 0, 0], head: [-.15, 0, 0] },
  dash: { lean: [.75, 0, 0], hip: -.45, hl: [-.7, .7, -1.0], hr: [.7, .8, -.9], fl: [-.24, .1, -.9], fr: [.24, .3, .7], head: [-.45, 0, 0], w: [2.4, 0, 0], bulge: .7 },
  wave: { hr: [1.0, 2.45, .3], gr: 'open', hl: [-.6, .35, .38], lean: [-.04, 0, .06], head: [0, 0, .12], fl: [-.32, 0, .03], fr: [.32, 0, 0] },
  arms: { hl: [-.25, .95, .62], hr: [.25, 1.02, .66], el: [-1, -.1, -.2], er: [1, -.1, -.2], lean: [-.06, 0, 0], fl: [-.34, 0, .05], fr: [.34, 0, 0] }
};
export const run = (ph, k = 1, sword = 0) => { const a = ph * PI * 2, s = Math.sin(a), c = Math.cos(a), ft = x => [0, Math.max(0, Math.cos(x)) * .62 * k, Math.sin(x) * .98 * k], A = ft(a), B = ft(a + PI); return { lean: [.34 * k, -.2 * s, 0], hip: -.14 + .1 * Math.abs(c), head: [-.2 * k, .11 * s, 0], hl: [-.62, .95 - .12 * s, .25 - .85 * s * k], hr: sword ? [.75, .6, -.35 + .3 * s * k] : [.62, .95 + .12 * s, .25 + .85 * s * k], w: [2.1, .1, 0], fl: [-.24, A[1], A[2]], fr: [.24, B[1], B[2]], al: -.5 * s, ar: .5 * s, sway: .1 * s, bulge: .45 * k }; };
export const walk = (ph, sword = 0) => { const a = ph * PI * 2, s = Math.sin(a), c = Math.cos(a); return { lean: [.04, -.08 * s, 0], hip: -.04 + .04 * Math.abs(c), hl: [-.76, .18, -.4 * s], hr: sword ? [.78, .3, .25 + .2 * s] : [.76, .18, .4 * s], w: [1.6, 0, 0], fl: [-.24, Math.max(0, c) * .22, s * .5], fr: [.24, Math.max(0, -c) * .22, -s * .5], al: -.25 * s, ar: .25 * s }; };
// keyframed action: K = [[time, pose], ...]
export const keys = (K, t) => { if (t <= K[0][0]) return K[0][1]; for (let i = 1; i < K.length; i++) if (t < K[i][0]) { const k = (t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]); return lp(K[i - 1][1], K[i][1], 1 - Math.pow(1 - k, 2.4)); } return K[K.length - 1][1]; };
