// Buildings designed one by one from photos. src/buildings.js pulls a building's outline up into plain walls; a design here adds
// what makes it that building: its stone, window bands, hoods, columns, lattice screens, steps and entrance.
// Every part is placed on a wall: s = along the wall from its middle (to the right as you stand facing it), y = up, o = out of
// the wall. 1 unit = 2 m. All parts of a building end up in two meshes: the big ones, and the fine ones (thin bars and frames), which are
// made only when you are close. So a design is run twice: once for its big parts, and once more, later, for its fine ones.
import * as THREE from 'three';
import { area, edgeNormal, faceToward, signBoard } from './kit.js?v=270102215313';
import { frontDir, doorOf } from './doors.js?v=270102215313';
import { DESIGN } from './designs.js?v=270102215313';
export { DESIGN };

export const DARK = { value: 0 };         // 0 day .. 1 night, set with NIGHT in src/buildings.js

// the street lamps (the first 6) and entrance lamps (the other 4) nearest to the rider: x, y, z, strength. They light the walls after dark; src/props.js keeps the list
export const LIGHTS = { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, -99, 0, 0)) };

// ---------------------------------------------------------------- one material for everything
// The pattern of each face is worked out in the shader, so stone, brick, lattice and glass need no pictures and share one draw call.
const KIND = { plaster: 0, rubble: 1, ashlar: 2, brick: 3, jaali: 4, sheet: 5, tiles: 6, slabs: 7, glass: 8, courses: 8, lamp: 8 };   // courses: long thin stones. The last three share a number and differ in the next one
let material = null;
function designMat() {
  if (material) return material;
  material = new THREE.MeshLambertMaterial({ vertexColors: true });
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uDark = DARK; sh.uniforms.uLights = LIGHTS;
    sh.vertexShader = 'attribute vec4 aN; varying vec4 vK; varying vec3 vWp, vWn;\n' + sh.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vColor.rgb = mix(color.rgb * 0.0773993808, pow(color.rgb * 0.9478672986 + 0.0521327014, vec3(2.4)), step(0.04045, color.rgb));   // from screen colour to amount of light
`).replace('#include <begin_vertex>', `#include <begin_vertex>
      { float turn = aN.w * 3.324852, code = floor(color.a * 255.0 + 0.5);   // aN.w: which way the wall looks. color.a: the material, and for glass the room behind it
        vec2 ahead = vec2(sin(turn), cos(turn)), along = vec2(ahead.y, -ahead.x); float s = dot(position.xz, along), o = dot(position.xz, ahead), y = position.y;
        vec2 q = abs(normal.y) > 0.8 ? (abs(dot(normal.xz, along)) > abs(dot(normal.xz, ahead)) + 0.1 ? vec2(o, s) : vec2(s, o)) : abs(dot(normal.xz, along)) > 0.7 ? vec2(o, y) : vec2(s, y + (abs(normal.y) > 0.25 ? o : 0.0));   // the spot on the pattern
        vK = vec4(min(code, 8.0), q, max(0.0, code - 8.0) / 240.0); vWp = position; vWn = normal; }
`);
    sh.fragmentShader = `uniform float uDark; uniform vec4 uLights[10]; varying vec4 vK; varying vec3 vWp, vWn;
      float dh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float dn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(dh(i), dh(i + vec2(1.0, 0.0)), f.x), mix(dh(i + vec2(0.0, 1.0)), dh(i + vec2(1.0, 1.0)), f.x), f.y); }
      // rows of blocks: each a little lighter or darker than the next, with darker joints. Too far to see them: one even tone
      float rows(vec2 q, vec2 b, float vary, float gap, float px){
        float r = floor(q.y / b.y), x = q.x / b.x + dh(vec2(r, 3.7)) * 7.0, c = floor(x), fx = x - c, fy = fract(q.y / b.y);
        float w = 0.22 * (dh(vec2(c, r + 9.0)) - 0.5); if (fx < w) { c -= 1.0; }
        float e = min(min(abs(fx - w), 1.0 - fx + max(0.0, w)) * b.x, min(fy, 1.0 - fy) * b.y);
        float t = (1.0 + (dh(vec2(c, r)) - 0.5) * vary) * mix(0.72, 1.0, smoothstep(gap, gap + px + 0.006, e)) * (1.0 + 0.10 * (fy - 0.5));
        return mix(t, 0.95, smoothstep(0.3, 0.8, px / b.y)); }\n` + sh.fragmentShader.replace('#include <color_fragment>', `diffuseColor.rgb *= vColor.rgb;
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
        else if (vK.w > 1.005 && vK.w < 1.012) diffuseColor.rgb *= soft * rows(q, vec2(0.4, 0.075), 0.24, 0.006, px);
        else if (vK.w > 1.005) { totalEmissiveRadiance += diffuseColor.rgb * (0.25 + 2.2 * smoothstep(0.25, 0.9, uDark)); }   // a lamp: shines after dark
        else {   // glass: dark rooms behind, and the sky and the tree tops mirrored in it
          vec3 V = normalize(vWp - cameraPosition), N = normalize(vWn), R = reflect(V, N);
          float tops = 0.13 + 0.09 * sin(R.x * 8.0 + vWp.x * 0.4) * sin(R.z * 7.0 + vWp.z * 0.4) + 0.05 * dn(R.xz * 24.0), day = 1.0 - 0.93 * uDark;
          vec3 sky = mix(vec3(0.62, 0.74, 0.82), vec3(0.20, 0.38, 0.62), smoothstep(0.1, 0.7, R.y));
          vec3 seen = mix(vec3(0.07, 0.13, 0.05), sky, smoothstep(tops, tops + 0.05, R.y));
          float fres = 0.10 + 0.6 * pow(1.0 - abs(dot(V, N)), 3.0), room = vK.w, blind = step(0.62, fract(room * 7.7));
          diffuseColor.rgb *= mix(0.55, 1.5, blind * step(fract(room * 3.1) * 0.7, fract(q.y)));
          totalEmissiveRadiance += seen * fres * day;
          float on = step(room, 0.46); vec3 lamp = mix(vec3(1.0, 0.60, 0.22), vec3(0.70, 0.84, 0.86), step(0.2, fract(room * 13.7)));   // four rooms out of five have cold white tube lights
          totalEmissiveRadiance += lamp * on * mix(0.35, 0.95, fract(room * 5.3)) * smoothstep(0.25, 0.9, uDark) * (0.8 + 0.3 * smoothstep(0.0, 1.0, fract(q.y))); }
        if (uDark > 0.02 && (kind < 7.5 || (vK.w > 1.005 && vK.w < 1.012))) { vec3 N = normalize(vWn); float lit = 0.0;
          for (int i = 0; i < 10; i++) { vec3 d = uLights[i].xyz - vWp; float r = dot(d, d) + 0.04; lit += uLights[i].w * max(0.0, dot(N, d)) * inversesqrt(r) / (1.0 + r * (i < 6 ? 0.03 : 0.3)); }
          totalEmissiveRadiance += diffuseColor.rgb * vec3(0.80, 0.93, 1.0) * lit * smoothstep(0.25, 0.9, uDark); }
        if (kind < 7.5) diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.72, 0.68, 0.60), smoothstep(0.7, 0.05, vWp.y) * (0.3 + 0.4 * dn(vec2(run * 1.7, 9.0)))); }`);
  };
  material.customProgramCacheKey = () => 'design';
  return material;
}

// ---------------------------------------------------------------- a bag of faces that becomes one mesh
// A corner takes 20 bytes: its place (3 numbers), the way it faces and the way its wall looks (4 small ones), its colour and material (4 small ones).
const cols = new Map(), small8 = (v) => Math.round(v * 127) & 255;
const facing = (x, y, z, look) => small8(x) | small8(y) << 8 | small8(z) << 16 | (look & 255) << 24;   // four small numbers packed into one
function tint(hex, kind, room = 0) {
  let c = cols.get(hex); if (c === undefined) { const h = new THREE.Color(hex).getHex(); c = h >> 16 | h & 0xff00 | (h & 255) << 16; cols.set(hex, c); }
  const k = KIND[kind] ?? 0; return c | (k < 8 ? k : kind === 'lamp' ? 252 : kind === 'courses' ? 250 : 8 + Math.round(room * 240)) << 24;
}
class Bag {
  constructor() { this.n = this.m = 0; this.grow(4096); }   // n corners so far, m numbers in the list of triangles
  grow(size) { const more = (old, List, len) => { const t = new List(len); if (old) t.set(old); return t; };
    this.size = size; this.p = more(this.p, Float32Array, size * 3); this.a = more(this.a, Int32Array, size); this.c = more(this.c, Int32Array, size); this.t = more(this.t, Uint32Array, size * 3); }
  empty() { this.n = this.m = 0; return this; }
  // four corners, anticlockwise as you look at the face
  quad(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, N, C) {
    if (this.n + 4 > this.size || this.m + 6 > this.t.length) this.grow(this.size * 2);
    const { p, a, c, t, n, m } = this, i = n * 3;
    p[i] = ax; p[i + 1] = ay; p[i + 2] = az; p[i + 3] = bx; p[i + 4] = by; p[i + 5] = bz; p[i + 6] = cx; p[i + 7] = cy; p[i + 8] = cz; p[i + 9] = dx; p[i + 10] = dy; p[i + 11] = dz;
    a[n] = a[n + 1] = a[n + 2] = a[n + 3] = N; c[n] = c[n + 1] = c[n + 2] = c[n + 3] = C;
    t[m] = t[m + 3] = n; t[m + 1] = n + 1; t[m + 2] = t[m + 4] = n + 2; t[m + 5] = n + 3; this.n = n + 4; this.m = m + 6;
  }
  // any flat shape with its corners in order; x, y, z = the way it must face
  fan(q, x, y, z, N, C) {
    while (this.n + q.length > this.size || this.m + 3 * q.length > this.t.length) this.grow(this.size * 2);
    const { p, a, c, t, n } = this, A = q[0]; for (let j = 0; j < q.length; j++) { const i = n + j; p[i * 3] = q[j][0]; p[i * 3 + 1] = q[j][1]; p[i * 3 + 2] = q[j][2]; a[i] = N; c[i] = C; }
    for (let j = 1; j < q.length - 1; j++) { const E = q[j], G = q[j + 1], ux = E[0] - A[0], uy = E[1] - A[1], uz = E[2] - A[2], vx = G[0] - A[0], vy = G[1] - A[1], vz = G[2] - A[2];
      const back = (uy * vz - uz * vy) * x + (uz * vx - ux * vz) * y + (ux * vy - uy * vx) * z < 0;   // its front would face in: turn it round
      t[this.m++] = n; t[this.m++] = n + (back ? j + 1 : j); t[this.m++] = n + (back ? j : j + 1); }
    this.n = n + q.length;
  }
  corner(x, y, z, N, C) { const i = this.n * 3; this.p[i] = x; this.p[i + 1] = y; this.p[i + 2] = z; this.a[this.n] = N; this.c[this.n++] = C; }
  tri(a, b, c) { this.t[this.m++] = a; this.t[this.m++] = b; this.t[this.m++] = c; }
  mesh() {
    const g = new THREE.BufferGeometry(), v = this.n, a = new THREE.BufferAttribute(new Int8Array(this.a.slice(0, v).buffer), 4, true), few = v < 65536;
    g.setAttribute('position', new THREE.BufferAttribute(this.p.slice(0, v * 3), 3)); g.setAttribute('normal', a); g.setAttribute('aN', a);
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(this.c.slice(0, v).buffer), 4, true));
    g.setIndex(new THREE.BufferAttribute((few ? Uint16Array : Uint32Array).from(this.t.subarray(0, this.m)), 1));
    const m = new THREE.Mesh(g, designMat()); m.receiveShadow = true; return m;
  }
}
const MAIN = new Bag(), HULL = new Bag();   // used again for every building, one after the other

// ---------------------------------------------------------------- the kit a design works with
export class Kit {
  constructor(b, floors, part = 'big') {   // part: 'big' makes walls, bands, columns and porches, 'fine' the thin bars and frames
    this.b = b; this.H = b.h; this.floors = floors; this.F = b.h / floors; this.part = part; this.main = MAIN.empty(); this.hull = HULL.empty(); this.bag = part === 'big' ? this.main : null; this.extra = new THREE.Group();
    this.seed = 7; for (const c of b.key) this.seed = (this.seed * 31 + c.charCodeAt(0)) % 9973;
    const P = b.poly, sg = Math.sign(area(P)) || 1, N = P.length, norm = P.map((_, i) => edgeNormal(P, i, sg));
    this.walls = P.map((a, i) => {
      const c = P[(i + 1) % N], n = norm[i], r = [n[1], -n[0]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), toC = r[0] * (c[0] - a[0]) + r[1] * (c[1] - a[1]) > 0;
      const turn = (m) => THREE.MathUtils.clamp((m[0] * r[0] + m[1] * r[1]) / Math.max(0.25, 1 + m[0] * n[0] + m[1] * n[1]), -2, 2);   // how far a band must run on to meet the next wall's
      const look = Math.round(Math.atan2(n[0], n[1]) / Math.PI * 120), way = (s, y, o) => facing(r[0] * s + n[0] * o, y, r[1] * s + n[1] * o, look);
      return { i, L, h: L / 2, m: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], n, r, look, N: { front: way(0, 0, 1), back: way(0, 0, -1), up: way(0, 1, 0), down: way(0, -1, 0), left: way(-1, 0, 0), right: way(1, 0, 0) }, right: turn(norm[(toC ? i + 1 : i - 1 + N) % N]), left: -turn(norm[(toC ? i - 1 + N : i + 1) % N]) };
    });
    const f = doorOf.get(b.key) || faceToward(P, ...frontDir(P)); this.front = this.walls.find((w) => Math.hypot(w.m[0] - f.mid[0], w.m[1] - f.mid[1]) < 0.01) || this.walls[0];
    this.door = doorOf.get(b.key) || { to: 0 }; this.at(this.front);
  }
  at(w) { this.w = w; this.h = w.h; this.isFront = w === this.front; return this; }   // work on this wall from now on. k.h = half its length
  around(fn) { for (const w of this.walls) if (w.L > 0.4) { this.at(w); fn(w); } this.at(this.front); }
  small(fn) { if (this.part !== 'fine') return; const was = this.bag; this.bag = this.main; fn(); this.bag = was; }   // parts made in here are drawn only close by
  X(s, o) { const w = this.w; return s > w.h - 1e-3 ? s + w.right * o : s < -w.h + 1e-3 ? s - w.left * o : s; }   // a part that runs to the end of a wall meets the next one
  P(s, y, o) { const w = this.w, x = this.raw ? s : this.X(s, o); return [w.m[0] + w.r[0] * x + w.n[0] * o, y, w.m[1] + w.r[1] * x + w.n[1] * o]; }
  // one flat face: 3 or 4 corners [s, y, o] and the way it looks [s, y, o]
  face(pts, n, color, kind = 'plaster', room = 0) {
    if (!this.bag) return; const w = this.w, l = Math.hypot(n[0], n[1], n[2]) || 1, a = n[0] / l, b = n[1] / l, c = n[2] / l, x = w.r[0] * a + w.n[0] * c, z = w.r[1] * a + w.n[1] * c;
    this.bag.fan(pts.map((p) => this.P(p[0], p[1], p[2])), x, b, z, facing(x, b, z, w.look), tint(color, kind, room));
  }
  // a block from s0 to s1 along the wall, y0 to y1 up, o0 to o1 out. Most parts are blocks, so this one is written out to be quick
  box(s0, s1, y0, y1, o0, o1, color, kind = 'plaster') { if (this.bag) { this.block(this.bag, s0, s1, y0, y1, o0, o1, tint(color, kind)); this.bulk(s0, s1, y0, y1, o0, o1); } }
  block(B, s0, s1, y0, y1, o0, o1, C) {
    if (s0 > s1) [s0, s1] = [s1, s0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (o0 > o1) [o0, o1] = [o1, o0];
    const { m, r, n, N } = this.w, a = this.X(s0, o0), b = this.X(s1, o0), c = this.X(s0, o1), d = this.X(s1, o1);   // a, b: its two ends at the wall; c, d: further out
    const ax = m[0] + r[0] * a + n[0] * o0, az = m[1] + r[1] * a + n[1] * o0, bx = m[0] + r[0] * b + n[0] * o0, bz = m[1] + r[1] * b + n[1] * o0;
    const cx = m[0] + r[0] * c + n[0] * o1, cz = m[1] + r[1] * c + n[1] * o1, dx = m[0] + r[0] * d + n[0] * o1, dz = m[1] + r[1] * d + n[1] * o1;
    B.quad(cx, y0, cz, dx, y0, dz, dx, y1, dz, cx, y1, cz, N.front, C); B.quad(cx, y1, cz, dx, y1, dz, bx, y1, bz, ax, y1, az, N.up, C);
    B.quad(ax, y0, az, cx, y0, cz, cx, y1, cz, ax, y1, az, N.left, C); B.quad(dx, y0, dz, bx, y0, bz, bx, y1, bz, dx, y1, dz, N.right, C);
    if (y0 > 1e-3) B.quad(ax, y0, az, bx, y0, bz, dx, y0, dz, cx, y0, cz, N.down, C);      // the underside, and the back if it does not touch the wall
    if (o0 > 1e-3) B.quad(bx, y0, bz, ax, y0, az, ax, y1, az, bx, y1, bz, N.back, C);
  }
  // one upright rectangle that looks out of the wall, standing o out: the thin bars of window frames, whose sides nobody can see
  strip(s0, s1, y0, y1, o, color, kind) {
    if (!this.bag) return; const { m, r, n, N } = this.w, a = this.X(s0, o), b = this.X(s1, o), x = m[0] + n[0] * o, z = m[1] + n[1] * o;
    this.bag.quad(x + r[0] * a, y0, z + r[1] * a, x + r[0] * b, y0, z + r[1] * b, x + r[0] * b, y1, z + r[1] * b, x + r[0] * a, y1, z + r[1] * a, N.front, tint(color, kind));
  }
  // a raised border round an opening a..b, y..t: w wide, standing d out of the wall. Its front, its outer sides and its inner sides
  ring(a, b, y, t, w, d, color, kind) {
    if (!this.bag) return; const { m, r, n, N } = this.w, C = tint(color, kind), out = [[a - w, y - w], [b + w, y - w], [b + w, t + w], [a - w, t + w]], inn = [[a, y], [b, y], [b, t], [a, t]], sides = [N.down, N.right, N.up, N.left];
    const at = ([s, v], o) => { const q = this.X(s, o); return [m[0] + r[0] * q + n[0] * o, v, m[1] + r[1] * q + n[1] * o]; }, four = (A, B, E, F, way) => this.bag.quad(...A, ...B, ...E, ...F, way, C);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4, p = at(out[i], d), q = at(out[j], d), u = at(inn[i], d), v = at(inn[j], d);
      four(p, q, v, u, N.front); four(at(out[i], 0), at(out[j], 0), q, p, sides[i]); four(u, v, at(inn[j], 0), at(inn[i], 0), sides[(i + 2) % 4]); }
  }
  // ---- parts that need not touch the wall. They keep their exact ends (no meeting at corners), and o may be less than 0: inside the outline
  // a block with all its sides: wings, towers, boxes of a building that makes its own shape (bare: true)
  cube(s0, s1, y0, y1, o0, o1, color, kind = 'plaster') {
    if (!this.bag) return; if (s0 > s1) [s0, s1] = [s1, s0]; if (y0 > y1) [y0, y1] = [y1, y0]; if (o0 > o1) [o0, o1] = [o1, o0]; this.bulk(s0, s1, y0, y1, o0, o1);
    const { m, r, n, N } = this.w, B = this.bag, C = tint(color, kind), x = (s, o) => m[0] + r[0] * s + n[0] * o, z = (s, o) => m[1] + r[1] * s + n[1] * o;
    const ax = x(s0, o0), az = z(s0, o0), bx = x(s1, o0), bz = z(s1, o0), cx = x(s0, o1), cz = z(s0, o1), dx = x(s1, o1), dz = z(s1, o1);
    B.quad(cx, y0, cz, dx, y0, dz, dx, y1, dz, cx, y1, cz, N.front, C); B.quad(bx, y0, bz, ax, y0, az, ax, y1, az, bx, y1, bz, N.back, C); B.quad(cx, y1, cz, dx, y1, dz, bx, y1, bz, ax, y1, az, N.up, C);
    B.quad(ax, y0, az, cx, y0, cz, cx, y1, cz, ax, y1, az, N.left, C); B.quad(dx, y0, dz, bx, y0, bz, bx, y1, bz, dx, y1, dz, N.right, C); if (y0 > 1e-3) B.quad(ax, y0, az, bx, y0, bz, dx, y0, dz, cx, y0, cz, N.down, C);
  }
  // a flat roof over such a block, with a low wall round it: lip = its height, w = its thickness, edge and floor = colours
  terrace(s0, s1, o0, o1, y, { lip = 0.2, w = 0.12, edge = '#e3dccb', floor = '#c9c2b4' } = {}) {
    this.cube(s0, s1, y - 0.02, y + 0.02, o0, o1, floor); if (!lip) return;
    this.cube(s0, s1, y, y + lip, o1 - w, o1, edge); this.cube(s0, s1, y, y + lip, o0, o0 + w, edge); this.cube(s0, s0 + w, y, y + lip, o0 + w, o1 - w, edge); this.cube(s1 - w, s1, y, y + lip, o0 + w, o1 - w, edge);
  }
  // a straight bar from spot a to spot b, each [s, y, o]: leaning columns, sloping rails, masts, braces. w, h = its two thicknesses
  // (an upright one: along the wall and out of it; a lying one: sideways and up)
  bar(a, b, w, h, color, kind = 'plaster') {
    if (!this.bag) return; const was = this.raw; this.raw = true;
    const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); }, X = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
    const t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]), u = Math.abs(t[1]) > 0.7 ? unit([1 - t[0] * t[0], -t[0] * t[1], -t[0] * t[2]]) : unit(X(t, [0, 1, 0])), v = X(u, t);
    const at = (e, i, j) => [0, 1, 2].map((q) => e[q] + u[q] * i * w / 2 + v[q] * j * h / 2), flip = (q) => q.map((c) => -c);
    for (const [i0, j0, i1, j1, n] of [[-1, 1, 1, 1, v], [1, -1, -1, -1, flip(v)], [1, 1, 1, -1, u], [-1, -1, -1, 1, flip(u)]]) this.face([at(a, i0, j0), at(a, i1, j1), at(b, i1, j1), at(b, i0, j0)], n, color, kind);
    this.face([at(a, -1, -1), at(a, 1, -1), at(a, 1, 1), at(a, -1, 1)], flip(t), color, kind); this.face([at(b, -1, -1), at(b, 1, -1), at(b, 1, 1), at(b, -1, 1)], t, color, kind); this.raw = was;
  }
  // cloth or bent sheet stretched over rows of spots [s, y, o] (every row as long as the others), smooth and seen from both sides: tents, curved roofs
  cloth(rows, color, kind = 'plaster') {
    if (!this.bag) return; const w = this.w, C = tint(color, kind), R = rows.length - 1, Q = rows[0].length - 1, at = (i, j) => rows[Math.max(0, Math.min(R, i))][Math.max(0, Math.min(Q, j))];
    for (const B of this.part === 'big' ? [this.bag, this.hull] : [this.bag]) for (const side of [1, -1]) {
      while (B.n + (R + 1) * (Q + 1) > B.size || B.m + R * Q * 6 > B.t.length) B.grow(B.size * 2); const first = B.n;
      for (let i = 0; i <= R; i++) for (let j = 0; j <= Q; j++) {
        const p = rows[i][j], a = at(i + 1, j), b = at(i - 1, j), c = at(i, j + 1), d = at(i, j - 1), us = c[0] - d[0], uy = c[1] - d[1], uo = c[2] - d[2], vs = a[0] - b[0], vy = a[1] - b[1], vo = a[2] - b[2];
        let s = uy * vo - uo * vy, y = uo * vs - us * vo, o = us * vy - uy * vs; const l = Math.hypot(s, y, o); if (l < 1e-6) { s = o = 0; y = side; } else { s *= side / l; y *= side / l; o *= side / l; }
        B.corner(w.m[0] + w.r[0] * p[0] + w.n[0] * p[2], p[1], w.m[1] + w.r[1] * p[0] + w.n[1] * p[2], facing(w.r[0] * s + w.n[0] * o, y, w.r[1] * s + w.n[1] * o, w.look), C);
      }
      for (let i = 0; i < R; i++) for (let j = 0; j < Q; j++) { const k = first + i * (Q + 1) + j, e = k + Q + 1; if (side > 0) { B.tri(k, k + 1, e + 1); B.tri(k, e + 1, e); } else { B.tri(k, e + 1, k + 1); B.tri(k, e, e + 1); } }
    }
  }
  // parts that stand far out of the wall can come between you and the camera: a plain copy of them is what the see-through check looks at
  bulk(s0, s1, y0, y1, o0, o1) { if (this.part === 'big' && o1 > 0.7) this.block(this.hull, s0, s1, y0, y1, o0, o1, 0); }
  bulkOf(ss, ys, os) { this.bulk(Math.min(...ss), Math.max(...ss), Math.min(...ys), Math.max(...ys), Math.min(...os), Math.max(...os)); }
  // a shape seen from the side, [[o, y], ...], pulled along the wall: hoods, cornices, ramps, side walls of steps
  prism(s0, s1, side, color, kind) {
    if (!this.bag) return; this.bulkOf([s0, s1], side.map((q) => q[1]), side.map((q) => q[0]));
    let A = 0; side.forEach(([o, y], i) => { const [p, z] = side[(i + 1) % side.length]; A += o * z - p * y; }); const pr = A < 0 ? side.slice().reverse() : side;
    pr.forEach(([o, y], i) => { const [p, z] = pr[(i + 1) % pr.length]; if ((o < 1e-3 && p < 1e-3) || (y < 1e-3 && z < 1e-3) || Math.hypot(p - o, z - y) < 1e-4) return;   // hidden against the wall or the ground
      this.face([[s0, y, o], [s1, y, o], [s1, z, p], [s0, z, p]], [0, -(p - o), z - y], color, kind); });
    const tr = THREE.ShapeUtils.triangulateShape(pr.map((q) => new THREE.Vector2(...q)), []);
    for (const [s, d] of [[s0, -1], [s1, 1]]) for (const t of tr) this.face(t.map((i) => [s, pr[i][1], pr[i][0]]), [d, 0, 0], color, kind);
  }
  // a shape seen from the front, [[s, y], ...], standing from o0 out to o1, with holes: gables, arches, lattice panels
  plate(shape, o0, o1, color, kind, holes = []) {
    if (!this.bag) return; if (!holes.length) this.bulkOf(shape.map((q) => q[0]), shape.map((q) => q[1]), [o0, o1]);
    const V = (l) => l.map((q) => new THREE.Vector2(...q)), all = shape.concat(...holes);
    for (const t of THREE.ShapeUtils.triangulateShape(V(shape), holes.map(V))) this.face(t.map((i) => [all[i][0], all[i][1], o1]), [0, 0, 1], color, kind);
    for (const [ring, out] of [[shape, 1], ...holes.map((r) => [r, -1])]) { let A = 0; ring.forEach(([x, y], i) => { const [p, z] = ring[(i + 1) % ring.length]; A += x * z - p * y; }); const g = Math.sign(A) * out;
      ring.forEach(([x, y], i) => { const [p, z] = ring[(i + 1) % ring.length]; if (y < 1e-3 && z < 1e-3) return; this.face([[x, y, o0], [p, z, o0], [p, z, o1], [x, y, o1]], [(z - y) * g, -(p - x) * g, 0], color, kind === 'jaali' ? 'plaster' : kind); }); }
  }
  // a shape seen from above, [[s, o], ...], standing from y0 up to y1: curved sunshades, odd-shaped canopies
  slab(shape, y0, y1, color, kind) {
    if (!this.bag) return; this.bulkOf(shape.map((q) => q[0]), [y0, y1], shape.map((q) => q[1]));
    for (const t of THREE.ShapeUtils.triangulateShape(shape.map((q) => new THREE.Vector2(...q)), [])) { this.face(t.map((i) => [shape[i][0], y1, shape[i][1]]), [0, 1, 0], color, kind); if (y0 > 1e-3) this.face(t.map((i) => [shape[i][0], y0, shape[i][1]]), [0, -1, 0], color, kind); }
    let A = 0; shape.forEach(([x, o], i) => { const [p, z] = shape[(i + 1) % shape.length]; A += x * z - p * o; }); const g = Math.sign(A);
    shape.forEach(([x, o], i) => { const [p, z] = shape[(i + 1) % shape.length]; if (o < 1e-3 && z < 1e-3) return; this.face([[x, y0, o], [p, y0, z], [p, y1, z], [x, y1, o]], [(z - o) * g, 0, -(p - x) * g], color, kind); });
  }
  // a round column, pot or post standing at s, o
  cyl(s, o, y0, y1, r0, r1, color, seg = 8) {
    if (!this.bag) return; const was = this.raw; this.raw = true;
    for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, m = (a + b) / 2, p = (t, r, y) => [s + Math.cos(t) * r, y, o + Math.sin(t) * r];
      this.face([p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1)], [Math.cos(m), 0, Math.sin(m)], color); this.face([[s, y1, o], p(a, r1, y1), p(b, r1, y1)], [0, 1, 0], color); }
    this.raw = was;
  }
  // plain walls all round, of one material
  skin(kind, color, y0 = 0, y1 = this.H) { this.around(() => this.face([[-this.h, y0, 0], [this.h, y0, 0], [this.h, y1, 0], [-this.h, y1, 0]], [0, 0, 1], color, kind)); }
  room(s, y) { const v = Math.sin(this.seed * 1.7 + this.w.i * 41.3 + Math.floor(s / 2.9) * 12.9898 + Math.floor(y / this.F) * 78.233) * 43758.5453; return v - Math.floor(v); }   // windows of one room are lit together
  // a window: s = its middle, y = its foot. nx, ny: panes across and up. surround: a raised border [colour, out, width].
  // hood: a sunshade [colour, out, thickness, extra width]. sill, grille: colours. lit: true = always lit at night, false = never, not given = by chance
  window(s, y, W, H, { frame = '#e9e4d8', fw = 0.05, nx = 2, ny = 1, glass = '#33424d', surround, hood, sill, grille, lit, o = 0.025 } = {}) {
    const a = s - W / 2, b = s + W / 2, t = y + H;
    this.face([[a, y, o], [b, y, o], [b, t, o], [a, t, o]], [0, 0, 1], glass, 'glass', lit === undefined ? this.room(s, y + H / 2) : lit ? 0.35 : 0.9);
    if (surround) { const [c, d, w] = surround; this.ring(a, b, y, t, w, d, c); }
    if (hood) { const [c, d, h, w] = hood; this.box(a - w, b + w, t + 0.05, t + 0.05 + h, 0, d, c); }
    this.small(() => {
      const d = o + 0.035; this.strip(a, b, t - fw, t, d, frame); this.strip(a, b, y, y + fw, d, frame);
      for (let i = 0; i <= nx; i++) { const x = a + (b - a - fw) * i / nx; this.strip(x, x + fw, y + fw, t - fw, d, frame); }
      for (let j = 1; j < ny; j++) { const z = y + H * j / ny; this.strip(a + fw, b - fw, z - fw * 0.35, z + fw * 0.35, d, frame); }
      if (sill) this.box(a - 0.06, b + 0.06, y - 0.06, y, 0, 0.11, sill);
      if (grille) for (let x = a + 0.09; x < b - 0.04; x += 0.1) this.strip(x, x + 0.014, y + fw, t - fw, d + 0.012, grille);
    });
  }
  // a tube light or lit panel at s, y (its middle), shining after dark
  lamp(s, y, w, h, o = 0.04, color = '#eef4f2') { this.raw = true; this.face([[s - w / 2, y - h / 2, o], [s + w / 2, y - h / 2, o], [s + w / 2, y + h / 2, o], [s - w / 2, y + h / 2, o]], [0, 0, 1], color, 'lamp'); this.raw = false; }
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
    if (!this.bag) return; const m = signBoard(text, w, h, { bg, fg: color, size: 220, radius: 2 }), p = this.P(s, y, o), g = new THREE.Group();
    g.position.set(...p); g.rotation.y = Math.atan2(this.w.n[0], this.w.n[1]); m.rotation.x = -lean; g.add(m); this.extra.add(g);
  }
  done() {
    const g = this.extra; g.name = this.part;
    if (this.main.n) { const m = this.main.mesh(); m.castShadow = this.part === 'big'; m.raycast = () => {}; g.add(m); }   // taps and the see-through check use the plain walls
    if (this.hull.n) { const m = this.hull.mesh(); m.visible = false; g.add(m); }                                        // and this rough copy instead: far fewer faces
    return g;
  }
}
// where a design plants shrubs (what = 'plants': [x, z, radius] on the map) or trees ('trees': and the kind of tree). Used in src/art.js
export function plantings(what = 'plants') {
  const out = [];
  for (const d of doorOf.values()) { const q = DESIGN[d.b.key]; if (!q || !q[what]) continue;
    for (const [s, o, r, kind] of q[what](d)) out.push([d.mid[0] + d.n[1] * s + d.n[0] * o, d.mid[1] - d.n[0] * s + d.n[1] * o, r, kind]); }
  return out;
}
