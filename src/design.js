// Buildings designed one by one from photos. src/buildings.js pulls a building's outline up into plain walls; a design here adds
// what makes it that building: its stone, window bands, hoods, columns, lattice screens, steps and entrance.
// Every part is placed on a wall: s = along the wall from its middle (to the right as you stand facing it), y = up, o = out of
// the wall. 1 unit = 2 m. All parts of a building end up in two meshes: the big ones, and the fine ones drawn only close by.
import * as THREE from 'three';
import { area, edgeNormal, faceToward, signBoard } from './kit.js?v=270102140909';
import { frontDir, doorOf } from './doors.js?v=270102140909';
import { DESIGNS_A } from './designs_a.js?v=270102140909';
import { DESIGNS_B } from './designs_b.js?v=270102140909';
import { DESIGNS_C } from './designs_c.js?v=270102140909';
import { DESIGNS_D } from './designs_d.js?v=270102140909';
import { DESIGNS_E } from './designs_e.js?v=270102140909';
import { DESIGNS_T } from './designs_types.js?v=270102140909';

export const DESIGN = { ...DESIGNS_T, ...DESIGNS_A, ...DESIGNS_B, ...DESIGNS_C, ...DESIGNS_D, ...DESIGNS_E };   // building key -> { build(k), plants: [[s, o, radius], ...], walk: true if it lays its own path }
export const DARK = { value: 0 };         // 0 day .. 1 night, set with NIGHT in src/buildings.js

// ---------------------------------------------------------------- one material for everything
// The pattern of each face is worked out in the shader, so stone, brick, lattice and glass need no pictures and share one draw call.
const KIND = { plaster: 0, rubble: 1, ashlar: 2, brick: 3, jaali: 4, sheet: 5, tiles: 6, slabs: 7, glass: 8 };
let material = null;
function designMat() {
  if (material) return material;
  material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uDark = DARK;
    sh.vertexShader = 'attribute vec4 aK; varying vec4 vK; varying vec3 vWp, vWn;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vK = aK; vWp = position; vWn = normal;');
    sh.fragmentShader = `uniform float uDark; varying vec4 vK; varying vec3 vWp, vWn;
      float dh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float dn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(dh(i), dh(i + vec2(1.0, 0.0)), f.x), mix(dh(i + vec2(0.0, 1.0)), dh(i + vec2(1.0, 1.0)), f.x), f.y); }
      // rows of blocks: each a little lighter or darker than the next, with darker joints. Too far to see them: one even tone
      float rows(vec2 q, vec2 b, float vary, float gap, float px){
        float r = floor(q.y / b.y), x = q.x / b.x + dh(vec2(r, 3.7)) * 7.0, c = floor(x), fx = x - c, fy = fract(q.y / b.y);
        float w = 0.22 * (dh(vec2(c, r + 9.0)) - 0.5); if (fx < w) { c -= 1.0; }
        float e = min(min(abs(fx - w), 1.0 - fx + max(0.0, w)) * b.x, min(fy, 1.0 - fy) * b.y);
        float t = (1.0 + (dh(vec2(c, r)) - 0.5) * vary) * mix(0.72, 1.0, smoothstep(gap, gap + px + 0.006, e)) * (1.0 + 0.10 * (fy - 0.5));
        return mix(t, 0.95, smoothstep(0.3, 0.8, px / b.y)); }\n` + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { float kind = floor(vK.x + 0.5); vec2 q = vK.yz; float px = max(fwidth(q.x), fwidth(q.y));
        float run = vWp.x + vWp.z, soft = 0.94 + 0.12 * dn(vec2(run * 0.55, vWp.y * 0.7));
        if (kind < 0.5) diffuseColor.rgb *= soft * (1.0 - 0.07 * smoothstep(0.5, 0.9, dn(vec2(run * 2.6, 3.0 + floor(vWp.y)))));
        else if (kind < 1.5) diffuseColor.rgb *= soft * rows(q, vec2(0.30, 0.14), 0.42, 0.010, px) * (0.94 + 0.12 * dn(q * 21.0));
        else if (kind < 2.5) diffuseColor.rgb *= soft * rows(q, vec2(0.28, 0.13), 0.2, 0.005, px);
        else if (kind < 3.5) diffuseColor.rgb *= soft * rows(q, vec2(0.12, 0.045), 0.22, 0.003, px);
        else if (kind < 4.5) { vec2 g = fract(q / 0.15) - 0.5; float hole = 1.0 - smoothstep(0.30, 0.30 + px / 0.15 + 0.03, length(g));
          hole = max(hole, 1.0 - smoothstep(0.10, 0.10 + px / 0.15 + 0.03, length(abs(g) - 0.5))); hole = mix(hole, 0.34, smoothstep(0.25, 0.7, px / 0.15));
          diffuseColor.rgb *= mix(1.0, 0.17 + 0.16 * g.y, hole); }
        else if (kind < 5.5) { float w = 0.5 + 0.5 * sin(q.x * 62.8); diffuseColor.rgb *= soft * mix(0.84 + 0.24 * w, 0.96, smoothstep(0.02, 0.06, px)); }
        else if (kind < 6.5) { float far = smoothstep(0.03, 0.09, px), w = 0.5 + 0.5 * sin(q.x * 52.0), t = fract(q.y / 0.17); diffuseColor.rgb *= soft * mix((0.8 + 0.25 * w) * (0.78 + 0.27 * smoothstep(0.0, 0.3, t)) * (0.9 + 0.2 * dh(floor(vec2(q.x * 8.28, q.y / 0.17)))), 0.94, far); }
        else if (kind < 7.5) diffuseColor.rgb *= soft * rows(q, vec2(0.52, 0.36), 0.2, 0.012, px);
        else {   // glass: dark rooms behind, and the sky and the tree tops mirrored in it
          vec3 V = normalize(vWp - cameraPosition), N = normalize(vWn), R = reflect(V, N);
          float tops = 0.13 + 0.09 * sin(R.x * 8.0 + vWp.x * 0.4) * sin(R.z * 7.0 + vWp.z * 0.4) + 0.05 * dn(R.xz * 24.0), day = 1.0 - 0.93 * uDark;
          vec3 sky = mix(vec3(0.62, 0.74, 0.82), vec3(0.20, 0.38, 0.62), smoothstep(0.1, 0.7, R.y));
          vec3 seen = mix(vec3(0.07, 0.13, 0.05), sky, smoothstep(tops, tops + 0.05, R.y));
          float fres = 0.10 + 0.6 * pow(1.0 - abs(dot(V, N)), 3.0), room = vK.w, blind = step(0.62, fract(room * 7.7));
          diffuseColor.rgb *= mix(0.55, 1.5, blind * step(fract(room * 3.1) * 0.7, fract(q.y)));
          totalEmissiveRadiance += seen * fres * day;
          float on = step(room, 0.46); vec3 lamp = mix(vec3(1.0, 0.56, 0.17), vec3(0.72, 0.80, 0.86), step(0.66, fract(room * 13.7)));
          totalEmissiveRadiance += lamp * on * mix(0.35, 0.95, fract(room * 5.3)) * smoothstep(0.25, 0.9, uDark) * (0.8 + 0.3 * smoothstep(0.0, 1.0, fract(q.y))); }
        if (kind < 7.5) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.68, 0.60), smoothstep(0.7, 0.05, vWp.y) * (0.3 + 0.4 * dn(vec2(run * 1.7, 9.0)))); }`);
  };
  material.customProgramCacheKey = () => 'design';
  return material;
}

// ---------------------------------------------------------------- a bag of faces that becomes one mesh
const cols = new Map(), C3 = (hex) => { if (!cols.has(hex)) { const c = new THREE.Color(hex); cols.set(hex, [c.r, c.g, c.b]); } return cols.get(hex); };
class Bag {
  constructor() { this.p = []; this.n = []; this.c = []; this.k = []; }
  tri(a, b, c, n, col, kind, ua, ub, uc, room) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { [b, c] = [c, b]; [ub, uc] = [uc, ub]; }   // the front must face out
    this.p.push(...a, ...b, ...c); for (const u of [ua, ub, uc]) { this.n.push(...n); this.c.push(...col); this.k.push(kind, u[0], u[1], room); }
  }
  mesh() {
    const g = new THREE.BufferGeometry(), A = (name, list, n) => g.setAttribute(name, new THREE.Float32BufferAttribute(list, n));
    A('position', this.p, 3); A('normal', this.n, 3); A('color', this.c, 3); A('aK', this.k, 4);
    const m = new THREE.Mesh(g, designMat()); m.receiveShadow = true; return m;
  }
}

// ---------------------------------------------------------------- the kit a design works with
export class Kit {
  constructor(b, floors) {
    this.b = b; this.H = b.h; this.floors = floors; this.F = b.h / floors; this.big = new Bag(); this.fine = new Bag(); this.bag = this.big; this.extra = new THREE.Group();
    this.seed = 7; for (const c of b.key) this.seed = (this.seed * 31 + c.charCodeAt(0)) % 9973;
    const P = b.poly, sg = Math.sign(area(P)) || 1, N = P.length, norm = P.map((_, i) => edgeNormal(P, i, sg));
    this.walls = P.map((a, i) => {
      const c = P[(i + 1) % N], n = norm[i], r = [n[1], -n[0]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), toC = r[0] * (c[0] - a[0]) + r[1] * (c[1] - a[1]) > 0;
      const turn = (m) => THREE.MathUtils.clamp((m[0] * r[0] + m[1] * r[1]) / Math.max(0.25, 1 + m[0] * n[0] + m[1] * n[1]), -2, 2);   // how far a band must run on to meet the next wall's
      return { i, L, h: L / 2, m: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], n, r, right: turn(norm[(toC ? i + 1 : i - 1 + N) % N]), left: -turn(norm[(toC ? i - 1 + N : i + 1) % N]) };
    });
    const f = faceToward(P, ...frontDir(P)); this.front = this.walls.find((w) => Math.hypot(w.m[0] - f.mid[0], w.m[1] - f.mid[1]) < 0.01) || this.walls[0];
    this.door = doorOf.get(b.key) || { to: 0 }; this.at(this.front);
  }
  at(w) { this.w = w; this.h = w.h; this.isFront = w === this.front; return this; }   // work on this wall from now on. k.h = half its length
  around(fn) { for (const w of this.walls) if (w.L > 0.4) { this.at(w); fn(w); } this.at(this.front); }
  small(fn) { this.bag = this.fine; fn(); this.bag = this.big; }   // parts made in here are drawn only close by
  X(s, o) { const w = this.w; return s > w.h - 1e-3 ? s + w.right * o : s < -w.h + 1e-3 ? s - w.left * o : s; }   // a part that runs to the end of a wall meets the next one
  P(s, y, o) { const w = this.w, x = this.X(s, o); return [w.m[0] + w.r[0] * x + w.n[0] * o, y, w.m[1] + w.r[1] * x + w.n[1] * o]; }
  // one flat face: 3 or 4 corners [s, y, o] and the way it looks [s, y, o]
  face(pts, n, color, kind = 'plaster', room = 0) {
    const w = this.w, l = Math.hypot(...n) || 1, [a, b, c] = n.map((v) => v / l), N = [w.r[0] * a + w.n[0] * c, b, w.r[1] * a + w.n[1] * c], col = C3(color), k = KIND[kind] ?? 0;
    const uv = Math.abs(b) > 0.8 ? (p) => [p[0], p[2]] : Math.abs(a) > 0.7 ? (p) => [p[2], p[1]] : (p) => [p[0], p[1] + (Math.abs(b) > 0.25 ? p[2] : 0)];
    const q = pts.map((p) => this.P(...p)), u = pts.map(uv);
    for (let i = 1; i < pts.length - 1; i++) this.bag.tri(q[0], q[i], q[i + 1], N, col, k, u[0], u[i], u[i + 1], room);
  }
  // a block from s0 to s1 along the wall, y0 to y1 up, o0 to o1 out
  box(s0, s1, y0, y1, o0, o1, color, kind = 'plaster') {   // most parts are boxes, so their faces are written out here: much quicker than prism()
    const { n, r } = this.w, B = this.bag, c = C3(color), t = KIND[kind] ?? 0, P = (s, y, o) => this.P(s, y, o);
    const quad = (a, b, d, e, N, ua, ub, ud, ue) => { B.tri(a, b, d, N, c, t, ua, ub, ud, 0); B.tri(a, d, e, N, c, t, ua, ud, ue, 0); };
    const a = P(s0, y0, o1), b = P(s1, y0, o1), d = P(s1, y1, o1), e = P(s0, y1, o1), a1 = P(s0, y0, o0), b1 = P(s1, y0, o0), d1 = P(s1, y1, o0), e1 = P(s0, y1, o0), S = [o0, y0], T = [o1, y0], U = [o1, y1], V = [o0, y1];
    quad(a, b, d, e, [n[0], 0, n[1]], [s0, y0], [s1, y0], [s1, y1], [s0, y1]); quad(e, d, d1, e1, [0, 1, 0], [s0, o1], [s1, o1], [s1, o0], [s0, o0]);
    quad(a1, a, e, e1, [-r[0], 0, -r[1]], S, T, U, V); quad(b1, b, d, d1, [r[0], 0, r[1]], S, T, U, V);
    if (y0 > 1e-3) quad(a, b, b1, a1, [0, -1, 0], [s0, o1], [s1, o1], [s1, o0], [s0, o0]);      // the underside, and the back if it does not touch the wall
    if (o0 > 1e-3) quad(a1, b1, d1, e1, [-n[0], 0, -n[1]], [s0, y0], [s1, y0], [s1, y1], [s0, y1]);
  }
  // a shape seen from the side, [[o, y], ...], pulled along the wall: hoods, cornices, ramps, side walls of steps
  prism(s0, s1, side, color, kind) {
    let A = 0; side.forEach(([o, y], i) => { const [p, z] = side[(i + 1) % side.length]; A += o * z - p * y; }); const pr = A < 0 ? side.slice().reverse() : side;
    pr.forEach(([o, y], i) => { const [p, z] = pr[(i + 1) % pr.length]; if ((o < 1e-3 && p < 1e-3) || (y < 1e-3 && z < 1e-3) || Math.hypot(p - o, z - y) < 1e-4) return;   // hidden against the wall or the ground
      this.face([[s0, y, o], [s1, y, o], [s1, z, p], [s0, z, p]], [0, -(p - o), z - y], color, kind); });
    const tr = THREE.ShapeUtils.triangulateShape(pr.map((q) => new THREE.Vector2(...q)), []);
    for (const [s, d] of [[s0, -1], [s1, 1]]) for (const t of tr) this.face(t.map((i) => [s, pr[i][1], pr[i][0]]), [d, 0, 0], color, kind);
  }
  // a shape seen from the front, [[s, y], ...], standing from o0 out to o1, with holes: gables, arches, lattice panels
  plate(shape, o0, o1, color, kind, holes = []) {
    const V = (l) => l.map((q) => new THREE.Vector2(...q)), all = shape.concat(...holes);
    for (const t of THREE.ShapeUtils.triangulateShape(V(shape), holes.map(V))) this.face(t.map((i) => [all[i][0], all[i][1], o1]), [0, 0, 1], color, kind);
    for (const [ring, out] of [[shape, 1], ...holes.map((r) => [r, -1])]) { let A = 0; ring.forEach(([x, y], i) => { const [p, z] = ring[(i + 1) % ring.length]; A += x * z - p * y; }); const g = Math.sign(A) * out;
      ring.forEach(([x, y], i) => { const [p, z] = ring[(i + 1) % ring.length]; if (y < 1e-3 && z < 1e-3) return; this.face([[x, y, o0], [p, z, o0], [p, z, o1], [x, y, o1]], [(z - y) * g, -(p - x) * g, 0], color, kind === 'jaali' ? 'plaster' : kind); }); }
  }
  // a shape seen from above, [[s, o], ...], standing from y0 up to y1: curved sunshades, odd-shaped canopies
  slab(shape, y0, y1, color, kind) {
    for (const t of THREE.ShapeUtils.triangulateShape(shape.map((q) => new THREE.Vector2(...q)), [])) { this.face(t.map((i) => [shape[i][0], y1, shape[i][1]]), [0, 1, 0], color, kind); if (y0 > 1e-3) this.face(t.map((i) => [shape[i][0], y0, shape[i][1]]), [0, -1, 0], color, kind); }
    let A = 0; shape.forEach(([x, o], i) => { const [p, z] = shape[(i + 1) % shape.length]; A += x * z - p * o; }); const g = Math.sign(A);
    shape.forEach(([x, o], i) => { const [p, z] = shape[(i + 1) % shape.length]; if (o < 1e-3 && z < 1e-3) return; this.face([[x, y0, o], [p, y0, z], [p, y1, z], [x, y1, o]], [(z - o) * g, 0, -(p - x) * g], color, kind); });
  }
  // a round column, pot or post standing at s, o
  cyl(s, o, y0, y1, r0, r1, color, seg = 8) {
    for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, m = (a + b) / 2, p = (t, r, y) => [s + Math.cos(t) * r, y, o + Math.sin(t) * r];
      this.face([p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1)], [Math.cos(m), 0, Math.sin(m)], color); this.face([[s, y1, o], p(a, r1, y1), p(b, r1, y1)], [0, 1, 0], color); }
  }
  // plain walls all round, of one material
  skin(kind, color, y0 = 0, y1 = this.H) { this.around(() => this.face([[-this.h, y0, 0], [this.h, y0, 0], [this.h, y1, 0], [-this.h, y1, 0]], [0, 0, 1], color, kind)); }
  room(s, y) { const v = Math.sin(this.seed * 1.7 + this.w.i * 41.3 + Math.floor(s / 2.9) * 12.9898 + Math.floor(y / this.F) * 78.233) * 43758.5453; return v - Math.floor(v); }   // windows of one room are lit together
  // a window: s = its middle, y = its foot. nx, ny: panes across and up. surround: a raised border [colour, out, width].
  // hood: a sunshade [colour, out, thickness, extra width]. sill, grille: colours
  window(s, y, W, H, { frame = '#e9e4d8', fw = 0.05, nx = 2, ny = 1, glass = '#33424d', surround, hood, sill, grille, o = 0.025 } = {}) {
    const a = s - W / 2, b = s + W / 2, t = y + H;
    this.face([[a, y, o], [b, y, o], [b, t, o], [a, t, o]], [0, 0, 1], glass, 'glass', this.room(s, y + H / 2));
    if (surround) { const [c, d, w] = surround; this.box(a - w, b + w, t, t + w, 0, d, c); this.box(a - w, b + w, y - w, y, 0, d, c); this.box(a - w, a, y, t, 0, d, c); this.box(b, b + w, y, t, 0, d, c); }
    if (hood) { const [c, d, h, w] = hood; this.box(a - w, b + w, t + 0.05, t + 0.05 + h, 0, d, c); }
    this.small(() => {
      const d = o + 0.035; this.box(a, b, t - fw, t, o, d, frame); this.box(a, b, y, y + fw, o, d, frame);
      for (let i = 0; i <= nx; i++) { const x = a + (b - a - fw) * i / nx; this.box(x, x + fw, y + fw, t - fw, o, d, frame); }
      for (let j = 1; j < ny; j++) { const z = y + H * j / ny; this.box(a + fw, b - fw, z - fw * 0.35, z + fw * 0.35, o, d, frame); }
      if (sill) this.box(a - 0.06, b + 0.06, y - 0.06, y, 0, 0.11, sill);
      if (grille) for (let x = a + 0.09; x < b - 0.04; x += 0.1) this.box(x, x + 0.012, y + fw, t - fw, d, d + 0.012, grille);
    });
  }
  // windows side by side: on these floors, lo..hi = foot and head as parts of a floor, step = distance between them
  row({ s0 = -this.h, s1 = this.h, step = 1.6, W = 0.8, lo = 0.3, hi = 0.75, floors = null, skip = null, ...look } = {}) {
    const n = Math.floor((s1 - s0 - 0.3) / step); if (n < 1) return; const a = (s0 + s1) / 2 - (n - 1) * step / 2;
    for (const f of floors || Array.from({ length: this.floors }, (_, i) => i)) for (let i = 0; i < n; i++) { const s = a + i * step; if (!skip || !skip(s, f)) this.window(s, (f + lo) * this.F, W, (hi - lo) * this.F, look); }
  }
  // cuts the wall into bays about `want` wide: step = their width, edges = where uprights stand, mids = the middle of each bay
  bays(want) { const n = Math.max(1, Math.round(2 * this.h / want)), step = 2 * this.h / n; return { step, edges: Array.from({ length: n + 1 }, (_, i) => -this.h + i * step), mids: Array.from({ length: n }, (_, i) => -this.h + (i + 0.5) * step) }; }
  // an upright at s, kept inside the ends of the wall
  post(s, w, y0, y1, out, color, kind) { const c = Math.max(-this.h + w / 2, Math.min(this.h - w / 2, s)); this.box(c - w / 2, c + w / 2, y0, y1, 0, out, color, kind); }
  // steps going down and out from a landing n steps high, whose edge is at o; cheek: colour of the sloping side walls
  steps(s, W, n, o, { rise = 0.085, run = 0.16, color = '#b9b3a6', cheek = null, cw = 0.16, up = 0.34 } = {}) {
    for (let i = 0; i < n - 1; i++) this.box(s - W / 2, s + W / 2, 0, (n - 1 - i) * rise, o + i * run, o + (i + 1) * run, color, 'slabs');
    const e = o + (n - 1) * run, T = n * rise; if (cheek) for (const d of [-1, 1]) this.prism(s + d * (W / 2 + cw / 2) - cw / 2, s + d * (W / 2 + cw / 2) + cw / 2, [[o - 0.1, 0], [e + 0.12, 0], [e + 0.12, up], [e, up], [o, T + up], [o - 0.1, T + up]], cheek);
    return e;
  }
  // real lettering only, at its real size: h = height of the whole block of text; lean = how far its top leans back (radians)
  letters(text, s, y, w, h, o, color, { lean = 0, bg = null } = {}) {
    const m = signBoard(text, w, h, { bg, fg: color, size: 220, radius: 2 }), p = this.P(s, y, o), g = new THREE.Group();
    g.position.set(...p); g.rotation.y = Math.atan2(this.w.n[0], this.w.n[1]); m.rotation.x = -lean; g.add(m); this.extra.add(g);
  }
  done() {
    const g = this.extra; g.name = 'design';
    if (this.big.p.length) { const m = this.big.mesh(); m.castShadow = true; g.add(m); }
    if (this.fine.p.length) { const m = this.fine.mesh(); m.userData.fine = true; g.add(m); }
    return g;
  }
}
// where a design plants shrubs, as [x, z, radius] on the map (src/art.js)
export function plantings() {
  const out = [];
  for (const d of doorOf.values()) { const q = DESIGN[d.b.key]; if (!q || !q.plants) continue;
    for (const [s, o, r] of q.plants(d)) out.push([d.mid[0] + d.n[1] * s + d.n[0] * o, d.mid[1] - d.n[0] * s + d.n[1] * o, r]); }
  return out;
}
