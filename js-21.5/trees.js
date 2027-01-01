// Leafy crowns: every tree carries a few dozen little cards that always face you, each showing a clump of leaves,
// but lit as if they were one round crown. That gives soft, fluffy trees for fewer triangles than solid balls.
import * as THREE from './lib/three.module.min.js';
import { SHARED, SUNAT, U, ownUniforms } from './gfx.js';
import { V } from './shape.js';
import { hsh, mix, PI, TAU } from './util.js';

// ---- the leaf picture: left half broad leaves, right half needles; red = light and dark leaves, alpha = shape ----
function leafTexture() {
  const S = 256, cv = document.createElement('canvas'); cv.width = S * 3; cv.height = S; const c = cv.getContext('2d'); let q = 0; const R = () => hsh(q++ * 1.37 + 5);
  const leaf = (x, y, a, l, w, v) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = `rgb(${v},${v},${v})`; c.beginPath(); c.moveTo(-l, 0); c.quadraticCurveTo(-l * .2, -w, l, 0); c.quadraticCurveTo(-l * .2, w, -l, 0); c.fill(); c.restore(); };
  // drawn from the rim inwards, so leaves overlap like shingles
  for (let i = 0; i < 210; i++) { const k = i / 210, a = R() * TAU, r = Math.pow(1 - k, .55) * S * .39, x = S / 2 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r; leaf(x, y, a + (R() - .5) * 1.5, 13 + R() * 11, 8 + R() * 6, 112 + 118 * Math.pow(R(), .8) * (.55 + .45 * k) | 0); }
  for (let i = 0; i < 230; i++) { const k = i / 230, a = R() * TAU, r = Math.pow(1 - k, .6) * S * .33, x = S * 1.5 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r * .9; leaf(x, y, PI / 2 + (x - S * 1.5) / S * -1.5 + (R() - .5) * .5, 22 + R() * 16, 3.4 + R() * 2.4, 108 + 120 * R() | 0); }
  // third cell: cotton candy, soft round puffs
  for (let i = 0; i < 120; i++) { const k = i / 120, a = R() * TAU, r = Math.pow(1 - k, .6) * S * .32, x = S * 2.5 + Math.cos(a) * r, y = S / 2 + Math.sin(a) * r, v = 150 + 95 * Math.pow(R(), .6) * (.7 + .3 * k) | 0, q_ = 16 + R() * 20, g = c.createRadialGradient(x - q_ * .3, y - q_ * .4, 1, x, y, q_); g.addColorStop(0, `rgb(${Math.min(255, v + 28)},${v},${v})`); g.addColorStop(1, `rgb(${v - 18},${v},${v})`); c.fillStyle = g; c.beginPath(); c.arc(x, y, q_, 0, 7); c.fill(); }
  const t = new THREE.CanvasTexture(cv); t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.premultiplyAlpha = false; return t;
}

// ---- crowns ----
export const CROWN = {}; // name -> flat list of cards: x y z, normal, size, tone, cell, white
function crown(k, balls, o = {}) {
  const L = [], mid = V(); let W = 0; for (const [x, y, z, r] of balls) { mid.add(V(x, y, z).multiplyScalar(r)); W += r; } mid.divideScalar(W); const top = Math.max(...balls.map(b => b[1] + b[3])), low = Math.min(...balls.map(b => b[1] - b[3])); let q = k.length * 31;
  for (const [x, y, z, r] of balls) { const n = Math.round((o.n || 1.9) * r * r) + 5; for (let i = 0; i < n; i++) { // even points on a ball
    const e = 1 - 2 * (i + .5) / n, h = Math.sqrt(1 - e * e), a = i * 2.39996 + q, d = V(Math.cos(a) * h, e, Math.sin(a) * h), p = V(x, y, z).addScaledVector(d, r * .74); p.y -= (1 - .85) * d.y * r; if (e < -.72) continue;
    if (balls.some(b => b[0] !== x && p.distanceTo(V(b[0], b[1], b[2])) < b[3] * .52)) continue; q++; const m = p.clone().sub(mid).normalize().lerp(d, .5); m.y += .18; m.normalize(); L.push([p.x, p.y, p.z, m.x, m.y, m.z, r * (o.size || .8) * (.85 + .35 * hsh(q)) + .5, mix(.62, 1.12, (p.y - low) / (top - low)) * (.93 + .14 * hsh(q + 3)), 0, 0]); } }
  // a darker heart that hides the gaps
  for (const [x, y, z, r] of balls) L.push([x, y, z, 0, .3, 1, r * 1.55, .5, 0, 0]); CROWN[k] = L;
}
crown('tree', [[0, 8.7, 0, 4.0], [2.5, 7.5, .9, 2.7], [-2.4, 7.9, -1, 2.8], [.4, 11.3, .3, 2.7], [-.6, 7.4, 2.4, 2.4], [.8, 7.7, -2.5, 2.4]]);
crown('tree2', [[0, 7.7, 0, 3.5], [.3, 10.4, .2, 2.9], [0, 12.9, 0, 2.0]]);
crown('bush', [[0, .9, 0, 1.55], [1.3, .6, .35, 1.1], [-1.1, .55, .55, 1.15]], { n: 3.2, size: .8 });
crown('hedge', [[-2.6, .9, 0, 1.25], [-1.3, 1.0, .1, 1.3], [0, .95, 0, 1.3], [1.3, 1.0, -.1, 1.3], [2.6, .9, 0, 1.25]], { n: 2.8, size: .75 });
{ const L = []; let q = 9; for (let t = 0; t < 6; t++) { const y = 3.6 + t * 1.95, r = 3.1 * (1 - t / 6.6), n = Math.max(3, Math.round(9 - t * 1.2)); for (let i = 0; i < n; i++) { const a = i / n * TAU + t * .7, x = Math.cos(a) * r * .72, z = Math.sin(a) * r * .72; q++; L.push([x, y, z, Math.cos(a) * .8, .55, Math.sin(a) * .8, 1.5 + r * .34, (.7 + .08 * t) * (.92 + .16 * hsh(q)), 1, 0]); if ((i + t) % 2 === 0) L.push([x * 1.02, y + .75, z * 1.02, Math.cos(a) * .5, .8, Math.sin(a) * .5, 1.1 + r * .22, 1.05, 1, 1]); } L.push([0, y, 0, 0, .3, 1, r * 1.1 + .7, .55, 1, 0]); } L.push([0, 15.4, 0, 0, .9, .2, 1.1, 1.1, 1, 1]); CROWN.pine = L; }
crown('floss', [[0, 8.6, 0, 3.7], [2.3, 7.7, .7, 2.6], [-2.2, 8.0, -.8, 2.7], [.2, 11.4, .1, 2.7], [-.4, 7.5, 2.2, 2.3], [.7, 7.8, -2.3, 2.3], [.3, 13.6, 0, 1.5]], { n: 1.7, size: .9 }); for (const q of CROWN.floss) { q[7] = .84 + (q[7] - .62) * .42; q[8] = 2; }
const BASE = { floss: '#ff9cc8', tree: '#6fc653', tree2: '#4fb574', bush: '#6cc558', hedge: '#58b35a', pine: '#3a9477' };

// list of [kind, matrix, tint] -> one geometry
export function mergeLeaves(list) {
  let n = 0; for (const [k] of list) n += CROWN[k].length; const P = new Float32Array(n * 12), N = new Int8Array(n * 16), C = new Uint8Array(n * 16), U4 = new Float32Array(n * 16), I = n * 4 > 65535 ? new Uint32Array(n * 6) : new Uint16Array(n * 6), a = V(), b = V(), nm = new THREE.Matrix3(), col = new THREE.Color(); let v = 0, i = 0;
  for (const [k, m, tint] of list) { nm.getNormalMatrix(m); const s = m.getMaxScaleOnAxis(), base = col.set(BASE[k]).clone(); if (tint) base.setRGB(base.r * tint[0], base.g * tint[1], base.b * tint[2]);
    for (const [x, y, z, nx, ny, nz, r, tone, cell, white] of CROWN[k]) { a.set(x, y, z).applyMatrix4(m); b.set(nx, ny, nz).applyMatrix3(nm).normalize(); const c = white ? [.96, .99, 1] : [base.r * tone, base.g * tone, base.b * tone];
      for (let j = 0; j < 4; j++) { const w = v + j; P.set([a.x, a.y, a.z], w * 3); N.set([b.x * 127, b.y * 127, b.z * 127, 0], w * 4); C.set([Math.min(255, c[0] * 255), Math.min(255, c[1] * 255), Math.min(255, c[2] * 255), 255], w * 4); U4.set([j & 1, j >> 1, r * s, cell + y / 40], w * 4); } I.set([v, v + 1, v + 2, v + 2, v + 1, v + 3], i); v += 4; i += 6; } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('card', new THREE.BufferAttribute(U4, 4)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.boundingSphere.radius += 4; return g;
}
const VS = `attribute vec4 color,card;varying vec3 vN,vW,vC;varying vec2 u;uniform float time;
void main(){vec4 w=vec4(position,1.);float cell=floor(card.w),hi=fract(card.w)*2.;w.x+=sin(time*1.25+w.x*.08+w.z*.05)*hi*.75;w.z+=cos(time*1.05+w.x*.06)*hi*.45;w.y+=sin(time*2.3+w.x*.7+w.z*.9)*.07;
 vec2 q=card.xy-.5;float a=sin(position.x*3.1+position.y*5.7+position.z*2.3)*(cell>.5?.45:3.14)+sin(time*1.9+position.x+position.z*.7)*.07;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;
 vW=w.xyz;vN=normal;vC=color.rgb;u=vec2((card.x*.98+.01+cell)/3.,card.y);vec4 v=viewMatrix*w;v.xy+=q*card.z*1.5;v.z+=card.z*.25;gl_Position=projectionMatrix*v;}`;
const FS = `precision highp float;varying vec3 vN,vW,vC;varying vec2 u;uniform sampler2D leaf;uniform vec3 L,LC,shade,fogC,rimC,see;uniform vec2 fogD;uniform vec4 pl[2];uniform vec3 plc[2];uniform float time;${SUNAT}
void main(){vec4 t=texture2D(leaf,u);
#ifdef DEPTH
 if(t.a<.45)discard;gl_FragColor=vec4(1.);
#else
 float a=clamp((t.a-.42)/max(fwidth(t.a),.001)+.5,0.,1.);if(a<.1)discard;
 if(see.y>-900.){vec3 d=see-cameraPosition,e=vW-cameraPosition;float l=length(d);d/=l;float k=dot(e,d);if(k<l-2.2){float r=length(e-d*max(k,0.)),q=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(q<smoothstep(3.6,1.9,r)*.9)discard;}}
 vec3 n=normalize(vN),v=normalize(cameraPosition-vW);float nl=dot(n,L)+(t.r-.6)*.55,s=sunAt(vW+n*1.1,1.);float lit=(smoothstep(-.12,.0,nl)*.62+smoothstep(.36,.46,nl)*.38)*mix(.25,1.,s);
 vec3 c=vC*mix(.8,1.16,t.r);c*=mix(shade*(.92+.12*n.y),LC*1.04,lit);c+=vC*LC*pow(max(dot(-v,L),0.),3.)*.35*t.r;c+=smoothstep(.62,.8,1.-max(dot(n,v),0.))*smoothstep(-.3,.4,dot(n,L))*.16*rimC*vC;
 for(int i=0;i<2;i++){float q=clamp(1.-length(pl[i].xyz-vW)/pl[i].w,0.,1.);c+=plc[i]*(c*.8+.05)*smoothstep(0.,.6,q);}
 gl_FragColor=vec4(mix(c,fogC,smoothstep(fogD.x,fogD.y,length(cameraPosition-vW))),a);
#endif
}`;
let mats = null;
export function leafMats() { // screen material and shadow material
  if (mats) return mats; const u = { leaf: { value: leafTexture() } }; for (const k of SHARED) u[k] = U[k]; const mk = d => new THREE.ShaderMaterial({ defines: d ? { DEPTH: 1 } : {}, uniforms: u, vertexShader: VS, fragmentShader: FS, side: THREE.DoubleSide, alphaToCoverage: !d, colorWrite: !d }); return mats = { leaf: mk(0), cast: mk(1) };
}
void ownUniforms;
