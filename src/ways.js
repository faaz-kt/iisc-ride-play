// Roads and footpaths, drawn the way they really are (src/waylook.js says how each one looks): asphalt with worn white
// lines, brick footpaths with stone edging, concrete-slab paths through the trees, bare-earth trails, the red and yellow
// paving of Madhura Marg, and the hedge, lamp pillars and brick walk along Amra Marg.
// The flat surfaces are simple strips and the bricks, joints and dry leaves are drawn in the shader, so they cost very
// little and never look blurred. Anything solid (edging stones, hedges, posts) is only drawn near you.
import * as THREE from 'three';
import { roads, hand } from './waylook.js?v=270101203338';
import { FORECOURT, PAVED, groves } from './art.js?v=270101203338';
import { pointInPoly } from './util.js?v=270101203338';
import { leafMaterial } from './foliage.js?v=270101203338';
import { puff } from './greens.js?v=270101203338';
import { NIGHT } from './buildings.js?v=270101203338';
import { isTouch } from './controls.js?v=270101203338';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// ---------------------------------------------------------------- the lines the roads follow
// The survey has some roads twice, side by side. Draw each once: the second copy only where it goes its own way.
function onceEach() {
  const kept = [], out = [];
  const covered = (x, z, dx, dz, foot) => kept.some((k) => k.foot === foot && k.segs.some(([ax, az, ex, ez, L]) => {
    const t = (x - ax) * ex + (z - az) * ez; if (t < -0.01 || t > L + 0.01) return false;   // beside it, not just beyond its end
    return Math.hypot(x - ax - t * ex, z - az - t * ez) < (foot ? 1.25 : 2.5) && Math.abs(ex * dx + ez * dz) > 0.94;
  }));
  for (const r of roads) {
    if (r.kind === 'highway') continue;
    const foot = r.kind === 'foot', runs = []; let run = null, cut = false;
    const near = kept.filter((k) => k.foot === foot).length;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L < 1e-3) continue;
      const dx = (bx - ax) / L, dz = (bz - az) / L, n = Math.max(1, Math.ceil(L / 1.5));
      for (let k = 0; k < n; k++) {
        const u0 = k / n * L, u1 = (k + 1) / n * L, um = (u0 + u1) / 2;
        if (near && covered(ax + dx * um, az + dz * um, dx, dz, foot)) { if (run) run.push([ax + dx * u1, az + dz * u1]); run = null; cut = true; continue; }   // (each piece reaches a little into the other, so they join)
        if (!run) { const u = cut ? Math.max(0, u0 - 1.5) : u0; run = [[ax + dx * u, az + dz * u]]; runs.push(run); }
        const p = [ax + dx * u1, az + dz * u1];
        if (run.length > 1 && k > 0) run[run.length - 1] = p; else run.push(p);   // along one straight piece, just make it longer
      }
    }
    const segs = [];
    for (let i = 0; i < r.pts.length - 1; i++) { const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az); if (L > 1e-3) segs.push([ax, az, (bx - ax) / L, (bz - az) / L, L]); }
    kept.push({ foot, segs });
    const whole = runs.length === 1 && runs[0].length >= 2;
    for (const pts of runs) {
      const len = pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
      if (len > (whole ? 0.5 : 2.5)) out.push({ ...r, pts });
    }
  }
  return out;
}

// round the corners of a surveyed line a little
function smooth(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, az] = pts[i - 1], [bx, bz] = pts[i], [cx, cz] = pts[i + 1];
    const l0 = Math.hypot(bx - ax, bz - az), l1 = Math.hypot(cx - bx, cz - bz);
    if (l0 < 1e-3) continue;
    const ang = l1 < 1e-3 ? 0 : Math.acos(clamp(((bx - ax) * (cx - bx) + (bz - az) * (cz - bz)) / (l0 * l1), -1, 1));
    if (ang < 0.07) { out.push([bx, bz]); continue; }
    const t = Math.min(l0 * 0.46, l1 * 0.46, 3.4), n = ang < 0.35 ? 2 : ang < 0.9 ? 4 : 7;
    const px = bx + (ax - bx) / l0 * t, pz = bz + (az - bz) / l0 * t, qx = bx + (cx - bx) / l1 * t, qz = bz + (cz - bz) / l1 * t;
    for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; out.push([v * v * px + 2 * u * v * bx + u * u * qx, v * v * pz + 2 * u * v * bz + u * u * qz]); }
  }
  out.push(pts[pts.length - 1]);
  return out.filter((p, i) => !i || Math.hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > 1e-3);
}
// each point with the sideways direction (to the right as you go) and the distance so far
function frames(pts) {
  const P = smooth(pts), F = []; let s = 0;
  for (let i = 0; i < P.length; i++) {
    const a = P[Math.max(0, i - 1)], p = P[i], b = P[Math.min(P.length - 1, i + 1)];
    const l0 = Math.hypot(p[0] - a[0], p[1] - a[1]), l1 = Math.hypot(b[0] - p[0], b[1] - p[1]);
    let d0 = l0 ? [(p[0] - a[0]) / l0, (p[1] - a[1]) / l0] : null, d1 = l1 ? [(b[0] - p[0]) / l1, (b[1] - p[1]) / l1] : null;
    d0 = d0 || d1; d1 = d1 || d0; s += l0;
    const tx = d0[0] + d1[0], tz = d0[1] + d1[1], t = Math.hypot(tx, tz) || 1;
    F.push({ x: p[0], z: p[1], nx: -tz / t, nz: tx / t, k: Math.min(1.5, 1 / Math.max(0.6, (tx * d1[0] + tz * d1[1]) / t)), s });
  }
  return F;
}
const at = (f, o) => [f.x + f.nx * f.k * o, f.z + f.nz * f.k * o];

// ---------------------------------------------------------------- flat surfaces
class Flat {
  constructor() { this.p = []; this.a = []; this.ix = []; this.n = 0; }
  // a strip from offset a to offset b beside the line; the pattern is measured from `from`, over a width of `W`
  strip(F, a, b, y, from = a, W = b - a) {
    for (let i = 0; i < F.length; i++) {
      const A = at(F[i], a), B = at(F[i], b);
      this.p.push(A[0], y, A[1], B[0], y, B[1]); this.a.push(F[i].s, a - from, W, F[i].s, b - from, W);
      if (i) { const k = this.n + i * 2; this.ix.push(k - 2, k - 1, k, k, k - 1, k + 1); }
    }
    this.n += F.length * 2;
  }
  // a rounded end
  cap(f, dir, r, y, W) {
    const a0 = Math.atan2(f.nz, f.nx), c = this.n; this.p.push(f.x, y, f.z); this.a.push(f.s, W / 2, W);
    for (let i = 0; i <= 8; i++) { const t = a0 + dir * Math.PI * i / 8; this.p.push(f.x + Math.cos(t) * r, y, f.z + Math.sin(t) * r); this.a.push(f.s + Math.sin(Math.PI * i / 8) * r * -dir, W / 2, W);
      if (i) { if (dir > 0) this.ix.push(c, c + i + 1, c + i); else this.ix.push(c, c + i, c + i + 1); } }
    this.n += 10;
  }
  poly(pts, y) {
    const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)))), p = g.attributes.position, c = this.n;
    for (let i = 0; i < p.count; i++) { this.p.push(p.getX(i), y, -p.getY(i)); this.a.push(p.getX(i), -p.getY(i) + 1000, 4000); }
    for (const i of g.index.array) this.ix.push(c + i);
    this.n += p.count;
  }
  // a flat rectangle: centre, direction, length, width
  rect(x, z, dx, dz, L, W, y) {
    const c = this.n;
    for (const [u, v] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { this.p.push(x + dx * u * L / 2 - dz * v * W / 2, y, z + dz * u * L / 2 + dx * v * W / 2); this.a.push(u * L / 2, (v + 1) / 2 * W, W); }
    this.ix.push(c, c + 1, c + 2, c + 2, c + 1, c + 3); this.n += 4;
  }
  mesh(material) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(this.a, 3)); g.setIndex(this.ix);
    const m = new THREE.Mesh(g, material); m.receiveShadow = true; return m;
  }
}

const V = (hex) => { const c = new THREE.Color(hex); return `vec3(${c.r.toFixed(4)}, ${c.g.toFixed(4)}, ${c.b.toFixed(4)})`; };
const COMMON = `
  varying vec3 vS; varying vec2 vW;
  float h21(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  float vn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y); }
  // little dry leaves lying about: how much of this spot is leaf, and its colour
  float leaves(vec2 w, float dens, out vec3 lc){
    vec2 p = w * 2.7, i = floor(p), f = p - i - 0.5; float r = h21(i), a = r * 471.0, soft = fwidth(p.x) + fwidth(p.y);
    vec2 q = f - (vec2(h21(i + 3.7), h21(i + 9.1)) - 0.5) * 0.6; q = vec2(cos(a) * q.x + sin(a) * q.y, cos(a) * q.y - sin(a) * q.x);
    float t = h21(i + 17.3); lc = mix(${V('#6d4a2c')}, ${V('#d0a23c')}, t * t);
    return step(r, dens) * (1.0 - smoothstep(0.8, 1.15, length(q * vec2(4.8, 9.5)))) * (1.0 - smoothstep(0.2, 0.55, soft));
  }
  // bricks: len along, wid across. Returns the brick's own random number and how much of this spot is joint
  float brick(vec2 uv, vec2 size, float gap, out float joint, out vec2 id, out float show){
    vec2 b = uv / size; float row = floor(b.y); b.x += 0.5 * mod(row, 2.0); id = vec2(floor(b.x), row);
    vec2 f = fract(b), d = min(f, 1.0 - f) * size; float px = fwidth(uv.x) + fwidth(uv.y);
    show = 1.0 - smoothstep(size.y * 0.3, size.y * 0.8, px);
    joint = (1.0 - smoothstep(gap, gap + max(gap, px * 0.7), min(d.x, d.y))) * show; return h21(id);
  }`;
const PAINT = {
  asphalt: `float n = vn(vW * 0.31) * 0.6 + vn(vW * 1.3 + 7.0) * 0.4, e = min(vS.y, vS.z - vS.y), px = fwidth(vW.x) + fwidth(vW.y);
    c = ${V('#949086')} * (0.88 + 0.22 * n); c *= 1.0 + (h21(floor(vW * 30.0)) - 0.5) * 0.13 * (1.0 - smoothstep(0.015, 0.05, px));
    c = mix(c, ${V('#b39a76')}, (1.0 - smoothstep(0.02, 0.5, e + (n - 0.5) * 0.5)) * 0.42);
    vec3 lc; float l = leaves(vW, 0.03 + 0.1 * (1.0 - smoothstep(0.0, 0.9, e)), lc); c = mix(c, lc, l);`,
  line: `c = mix(${V('#f1ece0')}, ${V('#b5afa2')}, smoothstep(0.5, 0.85, vn(vW * 2.3) * 0.7 + h21(floor(vW * 18.0)) * 0.3) * 0.75);`,
  pavers: `float j, show; vec2 id; float r = brick(vS.xy, vec2(0.25, 0.125), 0.006, j, id, show), n = vn(vW * 0.55);
    c = mix(${V('#a39585')}, ${V('#bfae98')}, mix(0.5, r, show)); c = mix(c, ${V('#ad8168')}, step(0.84, h21(id + 5.0)) * 0.6 * show);
    c *= (0.9 + 0.2 * n) * (1.0 - 0.45 * j); vec3 lc; float l = leaves(vW + 31.0, 0.035, lc); c = mix(c, lc, l);`,
  bands: `float j, show; vec2 id; float r = brick(vS.xy, vec2(0.25, 0.1025), 0.005, j, id, show), q = mod(id.y, 4.0);
    c = q < 0.5 || q > 2.5 ? ${V('#e0ab3a')} : ${V('#c4573c')}; c *= (0.86 + 0.24 * mix(0.5, r, show)) * (0.9 + 0.2 * vn(vW * 0.6)) * (1.0 - 0.4 * j); vec3 lc; float l = leaves(vW, 0.06, lc); c = mix(c, lc, l);`,
  drive: `float j, show; vec2 id; float r = brick(vS.xy, vec2(0.34, 0.17), 0.007, j, id, show), n = vn(vW * 0.5);
    c = mix(${V('#9c968b')}, ${V('#b9b1a2')}, mix(0.5, r, show)); c = mix(c, ${V('#a58a74')}, step(0.9, h21(id + 2.0)) * 0.5 * show); c *= (0.88 + 0.24 * n) * (1.0 - 0.42 * j); vec3 lc; float l = leaves(vW + 11.0, 0.03, lc); c = mix(c, lc, l);`,
  slab: `float j, show; vec2 id; float r = brick(vS.xy, vec2(0.56, 0.2834), 0.012, j, id, show), n = vn(vW * 0.7);
    c = mix(${V('#98938a')}, ${V('#bdb7aa')}, mix(0.5, r, show)) * (0.88 + 0.24 * n); c = mix(c, ${V('#56603f')}, j * 0.75); vec3 lc; float l = leaves(vW, 0.11, lc); c = mix(c, lc, l);`,
  dirt: `float n = vn(vW * 0.8) * 0.55 + vn(vW * 2.6) * 0.45, e = min(vS.y, vS.z - vS.y); diffuseColor.a = smoothstep(0.0, 0.26, e + (n - 0.5) * 0.42);
    c = mix(${V('#a8784c')}, ${V('#cfa271')}, n); c *= 1.0 - 0.18 * step(0.93, h21(floor(vW * 11.0))) * (1.0 - smoothstep(0.03, 0.09, fwidth(vW.x) + fwidth(vW.y))); vec3 lc; float l = leaves(vW, 0.16, lc); c = mix(c, lc, l);`,
  earth: `float n = vn(vW * 0.9) * 0.55 + vn(vW * 2.9) * 0.45; c = mix(${V('#8d5f3e')}, ${V('#b07f55')}, n); vec3 lc; float l = leaves(vW, 0.2, lc); c = mix(c, lc, l);`,
  kerb: `float j = abs(fract(vS.x) - 0.5); c = ${V('#bcb6a9')} * (0.86 + 0.28 * vn(vW * 1.1)) * (1.0 - 0.3 * smoothstep(0.47, 0.49, j) * (1.0 - smoothstep(0.03, 0.08, fwidth(vS.x))));`,
};
function surface(kind, off) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off, transparent: kind === 'dirt', depthWrite: kind !== 'dirt' });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute vec3 aS; varying vec3 vS; varying vec2 vW;\n' + sh.vertexShader.replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0.0, 1.0, 0.0);').replace('#include <begin_vertex>', 'vec3 transformed = position; vS = aS; vW = position.xz;');
    sh.fragmentShader = COMMON + '\n' + sh.fragmentShader.replace('#include <color_fragment>', `{ vec3 c; ${PAINT[kind]} diffuseColor.rgb = c; }`)
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vec3(1.10, 1.01, 0.82);');
  };
  m.customProgramCacheKey = () => 'way-' + kind;
  return m;
}

// ---------------------------------------------------------------- solid things, drawn only near you
const CELL = 12;
export class Near {
  // items: [x, y, z, turn, size along, up, across, colour]
  constructor(root, geo, material, items, { R = 40, max = 800, shadow = true } = {}) {
    this.R = R; this.cells = new Map(); const c = new THREE.Color();
    for (const t of items) { const k = Math.floor(t[0] / CELL) + ',' + Math.floor(t[2] / CELL); c.set(t[7]); t[7] = [c.r, c.g, c.b]; (this.cells.get(k) || this.cells.set(k, []).get(k)).push(t); }
    this.im = new THREE.InstancedMesh(geo, material, Math.min(max, Math.max(1, items.length))); this.max = this.im.instanceMatrix.count;
    this.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3);
    this.im.count = 0; this.im.frustumCulled = false; this.im.castShadow = shadow; this.im.receiveShadow = true; root.add(this.im); this.last = null;
  }
  update(px, pz, far) {
    this.im.visible = !far; if (far) return;
    if (this.last && Math.hypot(px - this.last[0], pz - this.last[1]) < 4) return;
    this.last = [px, pz];
    const R = this.R, e = this.im.instanceMatrix.array, col = this.im.instanceColor.array, x0 = Math.floor((px - R) / CELL), x1 = Math.floor((px + R) / CELL), z0 = Math.floor((pz - R) / CELL), z1 = Math.floor((pz + R) / CELL);
    let j = 0;
    for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) for (const t of this.cells.get(a + ',' + b) || []) {
      if (j >= this.max || (t[0] - px) ** 2 + (t[2] - pz) ** 2 > R * R) continue;
      const c = Math.cos(t[3]), s = Math.sin(t[3]), o = j * 16;
      e[o] = c * t[4]; e[o + 1] = 0; e[o + 2] = -s * t[4]; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = t[5]; e[o + 6] = 0; e[o + 7] = 0;
      e[o + 8] = s * t[6]; e[o + 9] = 0; e[o + 10] = c * t[6]; e[o + 11] = 0; e[o + 12] = t[0]; e[o + 13] = t[1]; e[o + 14] = t[2]; e[o + 15] = 1;
      col[j * 3] = t[7][0]; col[j * 3 + 1] = t[7][1]; col[j * 3 + 2] = t[7][2]; j++;
    }
    this.im.count = j; this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true;
  }
}
// a block with its top edges taken off a little, sitting on the ground: 1 x 1 x 1
function stoneGeo(b = 0.16) {
  const P = [], q = (a, c, d, e) => P.push(...a, ...c, ...d, ...a, ...d, ...e), h = 0.5, t = h - b;
  const B = [[-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]], M = [[-h, 1 - b, -h], [h, 1 - b, -h], [h, 1 - b, h], [-h, 1 - b, h]], T = [[-h, 1, -t], [h, 1, -t], [h, 1, t], [-h, 1, t]];
  q(T[0], T[3], T[2], T[1]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(B[i], M[i], M[j], B[j]); q(M[i], T[i], T[j], M[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}

// ---------------------------------------------------------------- put it all together
export function buildWays(root, wind) {
  const WAYS = onceEach(), R = rnd(31);
  const S = {}; const flat = (k) => (S[k] = S[k] || new Flat());
  const stones = [], kerbs = [], posts = [], lanterns = [], hedge = [], walls = [], colliders = [];
  // a quick way to ask "is this spot on another road?"
  const grid = new Map(), G = 8;
  for (const r of WAYS) for (let i = 0; i < r.pts.length - 1; i++) {
    const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], m = r.w / 2 + 1.2, L2 = (bx - ax) ** 2 + (bz - az) ** 2 || 1, seg = { r, ax, az, dx: bx - ax, dz: bz - az, L2 };
    for (let gx = Math.floor((Math.min(ax, bx) - m) / G); gx <= Math.floor((Math.max(ax, bx) + m) / G); gx++) for (let gz = Math.floor((Math.min(az, bz) - m) / G); gz <= Math.floor((Math.max(az, bz) + m) / G); gz++) {
      const k = gx + ',' + gz; (grid.get(k) || grid.set(k, []).get(k)).push(seg);
    }
  }
  const blocked = (x, z, self, gap, feet) => {
    for (const s of grid.get(Math.floor(x / G) + ',' + Math.floor(z / G)) || []) {
      if (s.r === self || (s.r.kind === 'foot' && !feet)) continue;
      const t = clamp(((x - s.ax) * s.dx + (z - s.az) * s.dz) / s.L2, 0, 1);
      if (Math.hypot(x - s.ax - t * s.dx, z - s.az - t * s.dz) < s.r.w / 2 + gap) return true;
    }
    return PAVED.some((p) => p.open && pointInPoly(x, z, p.poly));
  };
  // steps along a line beside the road, leaving out the mouths of other roads and paths. fn(x, z, dx, dz, n: steps since
  // the last gap, left: steps to the next one)
  function along(r, F, off, step, { gap = 0.1, feet = false, skip = null } = {}, fn) {
    const pts = []; let carry = step / 2;
    for (let i = 0; i < F.length - 1; i++) {
      const a = at(F[i], off), b = at(F[i + 1], off), L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-4) continue;
      const dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      for (; carry < L; carry += step) { const x = a[0] + dx * carry, z = a[1] + dz * carry; pts.push([x, z, dx, dz, !blocked(x, z, r, gap, feet) && !(skip && skip(x, z))]); }
      carry -= L;
    }
    let n = 0; const left = new Array(pts.length); for (let i = pts.length - 1, c = 0; i >= 0; i--) { c = pts[i][4] ? c + 1 : 0; left[i] = c - 1; }
    pts.forEach(([x, z, dx, dz, ok], i) => { if (ok) fn(x, z, dx, dz, n++, left[i]); else n = 0; });
  }
  const turn = (dx, dz) => Math.atan2(-dz, dx);
  const EDGE = ['#b89c80', '#a98b6f', '#c2a88c', '#9f8970'], GREY = ['#a9a49a', '#99948a', '#b6b0a4', '#8d887f'];
  const edging = (r, F, off, tones, opt = {}) => along(r, F, off, 0.5, { gap: 0.02, feet: true, ...opt }, (x, z, dx, dz) => stones.push([x, 0, z, turn(dx, dz) + (R() - 0.5) * 0.06, 0.47 + R() * 0.02, 0.085 + R() * 0.025, 0.1, tones[Math.floor(R() * 4)]]));
  const inYard = (x, z) => pointInPoly(x, z, FORECOURT);

  for (const r of WAYS) {
    const F = frames(r.pts), end = F[F.length - 1], h = r.w / 2;
    if (r.kind === 'foot') {
      const far = (x, z) => inYard(x, z);
      // the sand in front of the Main Building is one open space, so paths stop at its edge
      const runs = []; let run = [];
      for (const f of frames(densify(smooth(r.pts)))) { if (far(f.x, f.z)) { if (run.length > 1) runs.push(run); run = []; } else run.push(f); }
      if (run.length > 1) runs.push(run);
      for (const q of runs) { const Q = q.length > 3 ? thin(q) : q; flat(r.surface).strip(Q, -h, h, 0.024); flat(r.surface).cap(Q[0], 1, h, 0.024, r.w); flat(r.surface).cap(Q[Q.length - 1], -1, h, 0.024, r.w); }
      if (r.surface !== 'dirt') for (const s of [-1, 1]) edging(r, F, s * (h + 0.05), r.surface === 'pavers' ? EDGE : GREY, { skip: far });
      if (r.surface === 'slab') for (const s of [-1, 1]) along(r, F, s * (h + 0.3), 5.5, { gap: 0.3, feet: true }, (x, z, dx, dz, n) => { posts.push([x, 0, z, 0, 0.3, 0.44, 0.3, GREY[n % 4]]); colliders.push({ x, z, r: 0.14 }); });
      continue;
    }
    // footpaths first, then the road on top of them: a side road then cuts cleanly through the footpath
    for (const s of r.walks) {
      const a = h + 0.1, b = a + (r.walk === 'gutter' ? 0.34 : r.walkW);
      flat(r.walk === 'gutter' ? 'kerb' : r.walk).strip(F, s > 0 ? a : -b, s > 0 ? b : -a, 0.029);
      if (r.walk === 'pavers') edging(r, F, s * (b + 0.05), EDGE, { gap: 0.15 });
      if (r.walk === 'bands') along(r, F, s * (b + 0.07), 0.98, { gap: 0.15, feet: true }, (x, z, dx, dz) => kerbs.push([x, 0, z, turn(dx, dz), 0.95, 0.13, 0.13, GREY[Math.floor(R() * 3)]]));
    }
    if (r.walks.length || r.garden) flat('kerb').strip(F, -h - 0.1, h + 0.1, 0.033);
    // kerb stones painted yellow and black where side roads join
    if (r.walk === 'pavers') for (const s of r.walks) along(r, F, s * (h + 0.06), 0.42, { gap: 0.1 }, (x, z, dx, dz, n, left) => { if (n < 7 || left < 7) kerbs.push([x, 0, z, turn(dx, dz), 0.4, 0.1, 0.11, (n < 7 ? n : left) % 2 ? '#e3b32f' : '#33312f']); });
    flat('asphalt').strip(F, -h, h, 0.038, -h, r.w); flat('asphalt').cap(F[0], 1, h, 0.038, r.w); flat('asphalt').cap(end, -1, h, 0.038, r.w);
    if (r.line) {   // a white band with asphalt again inside it leaves two thin lines, and side roads break them by themselves
      const o = h - 0.17, i = o - 0.075; flat('line').strip(F, -o, o, 0.042);
      flat('inner').strip(F, -i, i, 0.046, -h, r.w); flat('inner').cap(F[0], 1, i, 0.046, r.w); flat('inner').cap(end, -1, i, 0.046, r.w);
    }
    if (r.dash) along(r, F, 0, 3.0, { gap: 0.6 }, (x, z, dx, dz) => flat('dash').rect(x, z, dx, dz, 1.25, 0.085, 0.05));
    if (r.wall) { const s = hand(r, r.wall);   // the low rubble wall that holds back the bank
      for (const [row, y] of [[0, 0], [1, 0.19]]) along(r, F, s * (h + 0.75), 0.46, { gap: 0.9, feet: true }, (x, z, dx, dz) => walls.push([x + (R() - 0.5) * 0.03, y, z + (R() - 0.5) * 0.03, turn(dx, dz) + (R() - 0.5) * 0.08, 0.44 + R() * 0.05 - row * 0.02, 0.2 + R() * 0.03, 0.3 + R() * 0.05, ['#8f8a82', '#a09a8f', '#7f7b75', '#a89d8c'][Math.floor(R() * 4)]]));
      along(r, F, s * (h + 0.75), 0.6, { gap: 0.9, feet: true }, (x, z) => colliders.push({ x, z, r: 0.22 })); }
    if (r.garden) amraMarg(r, F, h);
  }

  // Amra Marg, along the lawns of the Main Building: a clipped golden hedge behind a brick kerb on the building's side; on the
  // other a strip of young plants with little lamp pillars, and a brick walk
  function amraMarg(r, F, h) {
    const n = hand(r, 'N'), s = -n, lo = (a, b) => (a < b ? [a, b] : [b, a]);
    flat('earth').strip(F, ...lo(n * (h + 0.1), n * (h + 0.62)), 0.026); flat('earth').strip(F, ...lo(s * (h + 0.1), s * (h + 0.8)), 0.026);
    flat('pavers').strip(F, ...lo(n * (h + 0.7), n * (h + 1.6)), 0.029);
    for (const o of [0.65, 1.65]) edging(r, F, n * (h + o), EDGE, { gap: 0.1 });
    edging(r, F, s * (h + 0.13), ['#a8674c', '#98583f', '#b5755a', '#8c5340'], { gap: 0.1 });
    along(r, F, s * (h + 0.5), 0.36, { gap: 0.45, feet: true }, (x, z, dx, dz) => hedge.push([x + (R() - 0.5) * 0.05, 0.2, z + (R() - 0.5) * 0.05, R() * 6.28, 0.3 + R() * 0.05, 0.27 + R() * 0.05, 0.28, ['#8fa23c', '#7f9838', '#a1ab45', '#6d8c34'][Math.floor(R() * 4)]]));
    along(r, F, n * (h + 0.36), 1.25, { gap: 0.5, feet: true }, (x, z, dx, dz, i) => {
      if (i % 6 === 3) { posts.push([x, 0, z, turn(dx, dz), 0.26, 0.62, 0.26, '#5f564c']); lanterns.push([x, 0.62, z, turn(dx, dz), 0.2, 0.24, 0.2, '#fff6df']); posts.push([x, 0.86, z, turn(dx, dz), 0.27, 0.05, 0.27, '#5f564c']); colliders.push({ x, z, r: 0.15 }); }
      else if (R() < 0.8) hedge.push([x, 0.2 + R() * 0.1, z, R() * 6.28, 0.2 + R() * 0.07, 0.26 + R() * 0.2, 0.2, ['#7fa53c', '#8fae44', '#659036', '#739a38'][i % 4]]);
    });
  }

  // paved yards and drives in front of the landmarks, with the same stone edging
  for (const p of PAVED) {
    flat(p.kind || 'pavers').poly(p.poly, p.y || 0.022);
    if (p.edge !== false) for (let i = 0; i < p.poly.length; i++) {
      if (p.skip && p.skip.includes(i)) continue;
      const a = p.poly[i], b = p.poly[(i + 1) % p.poly.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L;
      for (let d = 0.25; d < L; d += 0.5) { const x = a[0] + dx * d, z = a[1] + dz * d; if (!blocked(x, z, null, 0.1, true) || p.open) stones.push([x, 0, z, turn(dx, dz) + (R() - 0.5) * 0.05, 0.47, 0.085 + R() * 0.02, 0.1, EDGE[Math.floor(R() * 4)]]); }
    }
  }
  // the raised crossing on Gulmohar Marg, near Parkia Path
  { const r = WAYS.find((w) => w.name === 'Gulmohar Marg'), F = frames(densify(r.pts)), f = F.reduce((a, b) => (Math.abs(b.z + 123) < Math.abs(a.z + 123) ? b : a)), dx = f.nz, dz = -f.nx;
    for (let i = -3; i <= 3; i++) flat('dash').rect(f.x + f.nx * i * 0.44, f.z + f.nz * i * 0.44, dx, dz, 1.5, 0.22, 0.051); }

  const ORDER = { earth: 1, dirt: 1, slab: 2, pavers: 2, drive: 3, bands: 2, kerb: 3, asphalt: 4, line: 5, inner: 6, dash: 7 };
  for (const k of Object.keys(S)) { const m = S[k].mesh(surface(k === 'inner' ? 'asphalt' : k === 'dash' ? 'line' : k, ORDER[k])); m.renderOrder = k === 'dirt' ? 1 : 0; root.add(m); }

  const stone = stoneGeo(), flatStone = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  const glass = new THREE.MeshLambertMaterial({ color: '#ffffff', emissive: '#ffd58a', emissiveIntensity: 0.15 });
  const k = isTouch ? 0.72 : 1;
  const near = [
    new Near(root, stone, flatStone, stones, { R: 34 * k, max: isTouch ? 700 : 1600, shadow: !isTouch }),
    new Near(root, stone, flatStone, kerbs, { R: 46 * k, max: 420, shadow: false }),
    new Near(root, stone, flatStone, walls, { R: 60 * k, max: 420 }),
    new Near(root, postGeo(), flatStone, posts, { R: 55 * k, max: 140 }),
    new Near(root, new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), glass, lanterns, { R: 90 * k, max: 24, shadow: false }),
    new Near(root, puff(isTouch ? 0 : 1, isTouch ? 20 : 54, 0.62), leafMaterial({ windUniform: wind, wind: 0 }), hedge, { R: 62 * k, max: isTouch ? 260 : 420 }),
  ];
  // undergrowth in the woods along the inner roads
  const U = ['#4f7f35', '#3f6c2e', '#63913c', '#587a33'], wild = groves.under.map(([x, z, r], i) => [x, r * 0.5, z, i * 2.4, r, r * (0.75 + (i % 5) * 0.12), r, U[i % 4]]);
  near.push(new Near(root, puff(0, isTouch ? 18 : 44, 0.7), leafMaterial({ windUniform: wind, wind: 0 }), wild, { R: 58 * k, max: isTouch ? 260 : 620, shadow: !isTouch }));
  // warm light round the lamp pillars at night
  const glow = lampGlow(root, lanterns);
  return {
    colliders,
    update(px, pz, high) { for (const n of near) n.update(px, pz, high); glass.emissiveIntensity = 0.15 + NIGHT.k * 2.4; glow.material.opacity = NIGHT.k * 0.8; glow.visible = NIGHT.k > 0.02 && !high; },
  };
}

// a short post: eight sides, slightly domed
function postGeo() { const g = new THREE.CylinderGeometry(0.44, 0.5, 0.94, 8).translate(0, 0.47, 0).toNonIndexed(), t = new THREE.ConeGeometry(0.44, 0.06, 8, 1, true).translate(0, 0.97, 0).toNonIndexed();
  const P = [...g.attributes.position.array, ...t.attributes.position.array], o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.computeVertexNormals(); return o; }
function lampGlow(root, lanterns) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,210,130,0.8)'); g.addColorStop(1, 'rgba(255,190,100,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(4.6, 4.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }), Math.max(1, lanterns.length));
  const m = new THREE.Matrix4(); lanterns.forEach((l, i) => im.setMatrixAt(i, m.makeTranslation(l[0], 0.065, l[2]))); im.renderOrder = 2; im.computeBoundingSphere(); root.add(im); return im;
}
// more points along a line (so it can be cut at a boundary), and back to fewer
function densify(pts) { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [ax, az] = pts[i], [bx, bz] = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5)); for (let k = 0; k < n; k++) o.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]); } o.push(pts[pts.length - 1]); return o; }
function thin(F) { const o = [F[0]]; for (let i = 1; i < F.length - 1; i++) { const a = o[o.length - 1], b = F[i], c = F[i + 1]; if (Math.abs((b.x - a.x) * (c.z - b.z) - (b.z - a.z) * (c.x - b.x)) > 0.004 || b.s - a.s > 12) o.push(b); } o.push(F[F.length - 1]); return o; }
