// N, S and R blocks and the new hostel complex. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall (o below 0 = inside the building's outline).

// ---- single faces, cheaper than whole blocks: one that looks forward, one that looks sideways (d = 1 right, -1 left), one that looks up or down
const front = (k, s0, s1, y0, y1, o, c, kind) => k.face([[s0, y0, o], [s1, y0, o], [s1, y1, o], [s0, y1, o]], [0, 0, 1], c, kind);
const side = (k, s, d, y0, y1, o0, o1, c, kind) => k.face([[s, y0, o0], [s, y0, o1], [s, y1, o1], [s, y1, o0]], [d, 0, 0], c, kind);
const flat = (k, s0, s1, o0, o1, y, d, c, kind) => k.face([[s0, y, o0], [s1, y, o0], [s1, y, o1], [s0, y, o1]], [0, d, 0], c, kind);
// a line going up the outside of a wall, [[o, y, colour of the piece below this point], ...], pulled along the whole wall: ledges, bands, eaves
const course = (k, line) => { for (let i = 1; i < line.length; i++) { const [o, y] = line[i - 1], [p, z, c] = line[i]; if (c) k.face([[-k.h, y, o], [k.h, y, o], [k.h, z, p], [-k.h, z, p]], [0, o - p, z - y], c); } };
// a spot on the map as [s, o] of the front wall, for roofs drawn from above
const local = (k, [x, z]) => { const { m, r, n } = k.front; return [(x - m[0]) * r[0] + (z - m[1]) * r[1], (x - m[0]) * n[0] + (z - m[1]) * n[1]]; };

// Walls of our own along any line of map spots (going to the right as you face the building), so a wall can be bent. They work like the real ones: k.at(wall)
function ring(k, pts) {
  const n8 = (v) => Math.round(v * 127) & 255, N = pts.length;
  const w = pts.map((a, i) => { const c = pts[(i + 1) % N], L = Math.hypot(c[0] - a[0], c[1] - a[1]), r = [(c[0] - a[0]) / L, (c[1] - a[1]) / L]; return { i, L, h: L / 2, m: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], r, n: [-r[1], r[0]] }; });
  w.forEach((q, i) => {
    const { r, n } = q, look = q.look = Math.round(Math.atan2(n[0], n[1]) / Math.PI * 120), way = (s, y, o) => n8(r[0] * s + n[0] * o) | n8(y) << 8 | n8(r[1] * s + n[1] * o) << 16 | (look & 255) << 24;
    const turn = (m) => Math.max(-2, Math.min(2, (m[0] * r[0] + m[1] * r[1]) / Math.max(0.25, 1 + m[0] * n[0] + m[1] * n[1])));
    q.N = { front: way(0, 0, 1), back: way(0, 0, -1), up: way(0, 1, 0), down: way(0, -1, 0), left: way(-1, 0, 0), right: way(1, 0, 0) }; q.right = turn(w[(i + 1) % N].n); q.left = -turn(w[(i + N - 1) % N].n);
  });
  return w;
}
// the building's outline in that order
const outline = (k) => { const P = k.b.poly, w = k.walls[0]; return (P[1][0] - P[0][0]) * w.r[0] + (P[1][1] - P[0][1]) * w.r[1] > 0 ? P.slice() : P.slice().reverse(); };
// a stair room with black water tanks on a flat roof; s, o = its middle, seen from the front wall
function stairRoom(k, s, o, y, wall, tanks = 3) {
  k.cube(s - 1.3, s + 1.3, y, y + 1.4, o - 1.1, o + 1.1, wall); k.cube(s - 1.45, s + 1.45, y + 1.4, y + 1.52, o - 1.25, o + 1.25, '#cfc7b6');
  for (let i = 0; i < tanks; i++) { const x = s + (i - (tanks - 1) / 2) * 0.88; k.cyl(x, o, y + 1.52, y + 2.3, 0.38, 0.38, '#2a2d30', 10); k.cyl(x, o, y + 2.3, y + 2.44, 0.38, 0.14, '#2a2d30', 10); }
}

// ------------------------------------------------------------------ N and S blocks
// The wall they share: on every floor a long ledge with a dark sloping underside, and on it a close row of square openings between thin upright
// fins. Two openings with glass, then two closed with a cream panel that has a small dark hole for air, and so on. Plain cream wall between the rows.
const OLD = { wall: '#e6dabc', pale: '#f2e8cd', under: '#a08a66', plinth: '#8f745d', fin: '#efe2c0', panel: '#eadfbf', frame: '#cdbf9c' };
function rows(k, o, { first = 0, skipGround = false, want = 0.87, solid = null } = {}) {
  const { mids, edges, step } = k.bays(want), B = o.back, F = k.F, H = k.H;
  for (let f = 0; f < k.floors; f++) {
    const y = f * F, S = y + o.sill, T = y + o.head, out = f ? o.ledge : 0.1;
    if (f || !skipGround) {
      const was = f ? y - F + o.head : 0, low = f ? o.wall : o.plinth;
      course(k, [[0, was], [0, S - (f ? 0.27 : 0.16), low], [out, S - 0.08, o.under], [out, S, o.pale], [B, S, o.pale]]); course(k, [[B, T], [0, T, o.under]]);
      edges.forEach((e, i) => { const a = i ? e - 0.075 : e, b = i < edges.length - 1 ? e + 0.075 : e; front(k, a, b, S, T, -0.01, o.fin); if (i) side(k, a, -1, S, T, B, -0.01, o.fin); if (i < edges.length - 1) side(k, b, 1, S, T, B, -0.01, o.fin); });
      mids.forEach((s, i) => { const W = step - 0.15, n = first + i;
        if (solid ? solid(s, i, f) : n % 4 > 1) { front(k, s - W / 2, s + W / 2, S, T, B + 0.14, o.panel); const d = n % 2 ? 0.1 : -0.1; front(k, s + d - 0.15, s + d + 0.15, S + 0.07, S + 0.25, B + 0.155, '#4b4338'); }
        else k.window(s, S, W, T - S, { frame: o.frame, nx: 2, fw: 0.045, glass: (n * 7 + f * 3 + k.w.i) % 11 === 0 ? '#2c4434' : (n * 5 + f) % 5 === 0 ? '#4d382b' : '#262b28', o: B + 0.02 }); });
    }
  }
  const T = (k.floors - 1) * F + o.head;   // over the top row: a short wall and the thin edge of the roof
  course(k, [[0, T], [0, H - o.eave[0], o.wall], [o.eave[1], H - o.eave[0] + 0.03, o.under], [o.eave[1], H + o.eave[2], o.pale], [0, H + o.eave[2], o.pale]]);
}

// ------------------------------------------------------------------ the new hostel complex
// A smooth grey wall with thin dark joints, cut open from top to bottom for the balconies: behind them a cream wall with a white sliding window on every floor
const NHC = { grey: '#c0c3c3', joint: '#6a7077', white: '#f1f1ef', cream: '#ece4d4', shade: '#cfc6b5', yellow: '#e2c268', stone: '#8f959a', frame: '#f4f4f2', glass: '#2a3338', below: '#cdd8e4' };
const BACK = -0.36, TOP = 0.5, LINES = [-0.47, 0.11];   // how deep the openings are, how far the walls rise over the roof, where the joints run on every floor
function joints(k, s0, s1, o, y0 = 0.3, y1 = k.H + TOP) { for (let f = 0; f <= k.floors; f++) for (const d of LINES) { const y = f * k.F + d; if (y > y0 && y < y1 - 0.1) front(k, s0, s1, y - 0.014, y + 0.014, o + 0.013, NHC.joint); } }
function pier(k, s0, s1, { y0 = 0, lines = true } = {}) { if (s1 - s0 < 0.02) return; front(k, s0, s1, y0, k.H + TOP, 0, NHC.grey); if (lines) joints(k, s0, s1, 0, y0 + 0.3); }
// one stack of balconies: white boxes whose sides slant in, a low wall on the ground, and a box like the others at the roof. g = how far the low wall stands out
function stack(k, s, W, { g = 0.45, out = 0.64, dir = 1 } = {}) {
  const a = s - W / 2, b = s + W / 2, F = k.F, H = k.H, t = 0.13, line = 0.33;
  front(k, a, b, 0, H, BACK, NHC.cream); side(k, a, 1, 0, H, BACK, 0, NHC.cream); side(k, b, -1, 0, H, BACK, 0, NHC.cream);
  for (let f = 0; f < k.floors; f++) { const w = W * 0.62; k.window(s + dir * (W - w - 0.16) / 2, f * F + 0.34, w, 0.8, { frame: NHC.frame, nx: 2, fw: 0.05, glass: NHC.glass, o: BACK + 0.025 }); }
  const e = Math.min(0.12, g * 0.3); k.face([[a + e, 0, g], [b - e, 0, g], [b - e, 0.82, g], [a + e, 0.82, g]], [0, 0, 1], NHC.white);
  for (const [x, z, d] of [[a, a + e, -1], [b, b - e, 1]]) k.face([[x, 0, 0], [z, 0, g], [z, 0.82, g], [x, 0.82, 0]], [d * g, 0, e], NHC.white); flat(k, a + e, b - e, g - 0.1, g, 0.82, 1, NHC.white);
  for (let f = 1; f <= k.floors; f++) { const y = f * F - 0.22, z = f < k.floors ? y + 0.94 : y + 0.9;
    k.face([[a + t, y, out], [b - t, y, out], [b - t, z, out], [a + t, z, out]], [0, 0, 1], NHC.white); k.face([[a, y, 0], [b, y, 0], [b - t, y, out], [a + t, y, out]], [0, -1, 0], NHC.below);
    k.face([[a, z, 0], [b, z, 0], [b - t, z, out], [a + t, z, out]], [0, 1, 0], '#dcdcd8'); flat(k, a, b, BACK, 0, y, -1, NHC.below);
    for (const [x, q, d] of [[a, a + t, -1], [b, b - t, 1]]) { k.face([[x, y, 0], [q, y, out], [q, z, out], [x, z, 0]], [d * out, 0, t], NHC.white); k.small(() => k.face([[x + d * 0.012, y + line - 0.012, 0], [q + d * 0.012, y + line - 0.012, out], [q + d * 0.012, y + line + 0.012, out], [x + d * 0.012, y + line + 0.012, 0]], [d * out, 0, t], NHC.joint)); }
    front(k, a + t, b - t, y + line - 0.013, y + line + 0.013, out + 0.013, NHC.joint);
    if (f < k.floors) k.small(() => { flat(k, a + t + 0.07, b - t - 0.07, 0, out - 0.08, z + 0.012, 1, '#8f9192'); flat(k, s - 0.06, s + 0.06, out * 0.4, out * 0.4 + 0.12, y - 0.012, -1, '#ffffff'); }); }   // the hollow of the balcony, and a small lamp under it
}
// small windows under a flat hood, one over the other: bathrooms, on the narrow walls
function slits(k, s) { for (let f = 0; f < k.floors; f++) { const y = f * k.F + 1.25, z = y - 0.64; front(k, s - 0.36, s + 0.36, z - 0.05, y - 0.03, 0.026, NHC.frame); k.face([[s - 0.3, z, 0.042], [s + 0.3, z, 0.042], [s + 0.3, z + 0.55, 0.042], [s - 0.3, z + 0.55, 0.042]], [0, 0, 1], NHC.glass, 'glass', k.room(s, z)); front(k, s - 0.48, s + 0.48, y, y + 0.06, 0.34, NHC.white); flat(k, s - 0.48, s + 0.48, 0, 0.34, y, -1, NHC.below); } }
// the inside of the low wall round the roof, seen from the air only
function rim(k, s0 = -k.h, s1 = k.h) { flat(k, s0, s1, -0.2, 0, k.H + TOP, 1, NHC.white); k.face([[s0, k.H, -0.2], [s1, k.H, -0.2], [s1, k.H + TOP, -0.2], [s0, k.H + TOP, -0.2]], [0, 0, -1], NHC.grey); }
// a whole side: `list` = the stacks as [middle, width, which side the window is on], grey wall between them from s0 to s1
function wing(k, list, s0, s1, look) { let at = s0; for (const [s, W, dir] of list) { pier(k, at, s - W / 2); stack(k, s, W, { ...look, dir }); at = s + W / 2; } pier(k, at, s1); }

// ------------------------------------------------------------------ R block
const R = { stone: '#bcb4a2', band: '#e9dfc2', cream: '#e6dcc2', dark: '#3b352f', frame: '#6b5a48', glass: '#2b3130' };
// one opening between two stone walls: dark windows set back, a cream parapet with a little ledge above, a low wall below
function rOpen(k, a, b, o = 0) {
  const s = (a + b) / 2, W = b - a, B = o - 0.5; side(k, a, 1, 0, 3.2, B, o, R.stone, 'ashlar'); side(k, b, -1, 0, 3.2, B, o, R.stone, 'ashlar'); front(k, a, b, 0, 3.2, B, '#cfc2a6');
  k.window(s, 1.95, W - 0.2, 1.0, { frame: R.frame, nx: 3, ny: 1, fw: 0.045, glass: R.glass, o: B + 0.03 }); k.window(s, 0.45, W - 0.3, 0.9, { frame: R.frame, nx: 3, fw: 0.045, glass: R.glass, o: B + 0.03 });
  k.box(a, b, 1.84, 2.24, o - 0.12, o + 0.26, R.cream); k.box(a, b, 0, 0.36, o - 0.3, o - 0.16, R.stone, 'ashlar');
}
function rWall(k, s0, s1, { want = 3.5, stone = 1.85, o = 0, first = 0 } = {}) {   // stone walls and openings taking turns
  const n = Math.max(1, Math.round((s1 - s0) / want)), step = (s1 - s0) / n; let at = s0;
  for (let i = 0; i < n; i++) { const m = s0 + (i + 0.5) * step + first, w = Math.min(step - 1, step - stone) / 2; if (w < 0.5) continue; front(k, at, m - w, 0, 3.2, o, R.stone, 'ashlar'); rOpen(k, m - w, m + w, o); at = m + w; }
  front(k, at, s1, 0, 3.2, o, R.stone, 'ashlar');
}
const rBands = (k, s0, s1, o = 0, low = true) => { k.box(s0, s1, k.H - 0.5, k.H + 0.28, 0, o + 0.4, R.band); if (low) k.box(s0, s1, 1.44, 1.84, 0, o + 0.2, R.band); };
const CYCLES = ['#2f6f86', '#8a3030', '#3a3d40', '#3f7a52', '#b0703a', '#54598c'];
// a parked cycle, pointing at the wall: two thin wheels, a frame, a handlebar
function cycleAt(k, s, o, c, lean = 0) {
  const ring8 = (m) => { for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, b = (i + 1) / 9 * 6.283, p = (t, r) => [s + lean * r * Math.sin(t), 0.17 + Math.sin(t) * r, m + Math.cos(t) * r]; for (const d of [-1, 1]) k.face([p(a, 0.145), p(a, 0.172), p(b, 0.172), p(b, 0.145)], [d, 0, 0], '#26282a'); } };
  ring8(o - 0.28); ring8(o + 0.28); const bar = (a, b, w = 0.03) => k.bar([s, a[1], o + a[0]], [s, b[1], o + b[0]], w, w, c);
  bar([-0.28, 0.17], [-0.1, 0.42]); bar([-0.1, 0.42], [0.2, 0.44]); bar([0.02, 0.15], [0.2, 0.44]); bar([0.02, 0.15], [-0.12, 0.5]); bar([-0.28, 0.17], [0.02, 0.15]); bar([0.28, 0.17], [0.18, 0.54]);
  k.bar([s - 0.13, 0.54, o + 0.17], [s + 0.13, 0.54, o + 0.17], 0.022, 0.022, '#3a3c3e'); k.box(s - 0.04, s + 0.04, 0.5, 0.53, o - 0.2, o - 0.05, '#2a2a2a');
}

// where N-Block's long bend runs: part of a circle from one end of its front to the other, just ahead of the corner the map has there
function bend(k) {
  const P = outline(k), i = P.findIndex((p) => p[0] === -159.5 && p[1] === -32), A = P[(i + P.length - 1) % P.length], B = P[(i + 1) % P.length], M = [P[i][0] + 0.25, P[i][1] - 0.43];
  const d = 2 * (A[0] * (M[1] - B[1]) + M[0] * (B[1] - A[1]) + B[0] * (A[1] - M[1])), q = (p) => p[0] * p[0] + p[1] * p[1];
  const C = [(q(A) * (M[1] - B[1]) + q(M) * (B[1] - A[1]) + q(B) * (A[1] - M[1])) / d, (q(A) * (B[0] - M[0]) + q(M) * (A[0] - B[0]) + q(B) * (M[0] - A[0])) / d], rad = Math.hypot(A[0] - C[0], A[1] - C[1]);
  const at = (p) => Math.atan2(p[1] - C[1], p[0] - C[0]), a = at(A); let b = at(B) - a; while (b > Math.PI) b -= 2 * Math.PI; while (b < -Math.PI) b += 2 * Math.PI;
  const n = Math.round(Math.abs(b) * rad / 0.87), line = Array.from({ length: n + 1 }, (_, j) => [C[0] + Math.cos(a + b * j / n) * rad, C[1] + Math.sin(a + b * j / n) * rad]);
  let m = at(M) - a; while (m > Math.PI) m -= 2 * Math.PI; while (m < -Math.PI) m += 2 * Math.PI;
  return { n, line, door: Math.round(m / b * n), rest: P.slice(i + 2).concat(P.slice(0, Math.max(0, i - 1))) };
}

export const DESIGNS_H = {
  // N-Block: three floors of warm cream bent in one long curve along the road. Ledge, row of small square openings, plain wall, ledge again, all
  // the way round the bend. In the middle of the bend a thin flat canopy over a stone wall and a wide dark doorway
  'N-Block': {
    bare: true, walk: true, door: 10.4, posts: [[10.5, 0.1, 0.45]],
    build(k) {
      const o = { ...OLD, back: -0.3, sill: 0.62, head: 1.36, ledge: 0.24, eave: [0.14, 0.3, 0.06] }, { n, line, door, rest } = bend(k), walls = ring(k, line.concat(rest)), H = k.H;
      walls.forEach((w, i) => { k.at(w); const bent = i < n; rows(k, o, { first: bent ? i : 0, skipGround: bent && Math.abs(i - door + 0.5) < 3.1 }); });
      // the doorway, on a straight line between two spots of the bend: s runs from -2.6 to 2.6
      const E = ring(k, [line[door - 3], line[door + 3], [line[door][0] - 50, line[door][1] + 90]])[0]; k.at(E); k.raw = true;
      const h = E.h, top = 1.36; flat(k, -h, h, -2.2, 0.1, top, -1, '#8d7a5c');
      k.cube(-h, -0.5, 0, top, -0.5, -0.14, '#b7a47f', 'ashlar'); k.cube(1.35, h, 0, top, -0.5, -0.14, '#8f7a58'); front(k, -0.5, 1.35, 0, top, -2, '#3a322a'); side(k, -0.5, 1, 0, top, -2, -0.5, '#6e5f48'); side(k, 1.35, -1, 0, top, -2, -0.5, '#6e5f48');
      for (const d of [-1, 1]) k.cube(d * h - 0.1, d * h + 0.1, 0, top, -0.7, -0.02, o.wall);
      flat(k, -0.5, 1.35, -2, 0, 0.05, 1, '#8b8171', 'slabs'); k.window(0.42, 0.08, 1.5, 1.2, { frame: '#5a4a3a', nx: 3, glass: '#4a4a40', o: -1.96 });
      k.small(() => { for (let x = -0.42; x < 0.2; x += 0.12) k.box(x, x + 0.015, 0.05, 1.05, -0.5, -0.485, '#8c8f90'); k.box(-0.45, 0.2, 1.05, 1.08, -0.5, -0.48, '#8c8f90'); });   // one half of the steel gate
      k.slab([[-h - 0.5, -0.1], [-h + 0.3, 1.0], [h - 0.2, 1.0], [h + 0.25, -0.1]], top + 0.02, top + 0.2, '#84714f'); k.slab([[-h - 0.6, -0.1], [-h + 0.25, 1.07], [h - 0.15, 1.07], [h + 0.35, -0.1]], top + 0.2, top + 0.25, '#cdb88e');
      k.raw = false; k.at(k.front); k.raw = true;
      // cycles in the hollow of the bend, then the flat roof
      k.cube(-4.2, 4.6, 0, 0.045, -1.15, -0.05, '#a8a093', 'slabs'); k.small(() => { for (let i = 0; i < 15; i++) if (i % 6 !== 4) cycleAt(k, -3.8 + i * 0.56, -0.58 + (i % 3) * 0.04, CYCLES[i * 5 % 6], ((i * 7) % 5 - 2) * 0.06); });
      const edge = line.concat(rest).map((p) => local(k, p)); k.slab(edge, H + 0.02, H + 0.07, '#cbbfa9'); k.raw = false; stairRoom(k, 7.2, -4.2, H + 0.07, o.wall);
    },
  },
  // S-Block: no photo of it. It stands near N-Block and is given the same kind of wall: ledges, rows of small openings between fins. Here the front is straight,
  // three windows come after each other before a closed panel, two lattice stair towers stand out, and the canopy rests on two square posts
  'S-Block': {
    walk: true, posts: [[-2.1, 1.75, 0.2], [2.1, 1.75, 0.2]], plants: () => [[-4.6, 0.95, 0.3], [-5.5, 1, 0.34], [-6.5, 0.9, 0.28], [4.7, 0.95, 0.32], [5.7, 1, 0.3], [6.6, 0.9, 0.34]],
    build(k) {
      const o = { ...OLD, wall: '#e9dfc4', back: -0.32, sill: 0.55, head: 1.19, ledge: 0.28, eave: [0.31, 0.36, 0.27] }, H = k.H, F = k.F, h = 2.9, top = 1.2;
      k.around((w) => {
        const fr = k.isFront, L = k.h;
        // the front is done in two halves, so the ground floor can stay open at the entrance
        if (!fr) { rows(k, o, { want: 0.98, solid: (s, i) => i % 4 === 3 }); return; }
        rows(k, o, { want: 0.98, skipGround: true, solid: (s, i) => i % 4 === 3 });
        for (const d of [-1, 1]) { const half = (L - h) / 2, m = d * (h + half), part = { ...w, L: 2 * half, h: half, m: [w.m[0] + w.r[0] * m, w.m[1] + w.r[1] * m], left: d < 0 ? w.left : 0, right: d > 0 ? w.right : 0 }; k.at(part); rows({ __proto__: k, floors: 1, H: -9 }, o, { want: 0.98, solid: (s, i) => i % 4 === 3 }); k.at(w); }
      });
      k.at(k.front);
      for (const s of [-11.2, 11.2]) { k.box(s - 0.95, s + 0.95, 0, H + 0.6, -0.3, 0.5, o.wall); k.box(s - 1.05, s + 1.05, H + 0.6, H + 0.72, -0.4, 0.62, o.pale); k.box(s - 0.62, s + 0.62, 0.7, H + 0.1, 0.5, 0.515, o.pale, 'jaali'); }
      flat(k, -h, h, -2, 0, top, -1, '#8d7a5c'); k.cube(-h, -0.9, 0, top, -0.5, -0.1, '#b9a683', 'ashlar'); k.cube(0.9, h, 0, top, -0.5, -0.1, '#b9a683', 'ashlar');
      front(k, -0.9, 0.9, 0, top, -1.8, '#3a322a'); side(k, -0.9, 1, 0, top, -1.8, -0.5, '#6e5f48'); side(k, 0.9, -1, 0, top, -1.8, -0.5, '#6e5f48'); flat(k, -0.9, 0.9, -1.8, 0, 0.06, 1, '#8b8171', 'slabs'); k.window(0, 0.08, 1.6, 1.06, { frame: '#5a4a3a', nx: 4, glass: '#4a4a40', o: -1.76 });
      k.cube(-2.7, 2.7, top + 0.14, top + 0.34, 0, 2.05, '#8d7b5b'); k.cube(-2.8, 2.8, top + 0.34, top + 0.39, 0, 2.12, '#d3c19a'); for (const s of [-2.1, 2.1]) k.cube(s - 0.15, s + 0.15, 0, top + 0.14, 1.6, 1.9, o.pale);
      k.box(-2.4, 2.4, 0, 0.06, 0, 2, '#b3a995', 'slabs'); if (k.door.to) k.box(-1.3, 1.3, 0, 0.035, 2, k.door.to + 0.1, '#a8a093', 'slabs');
    },
  },
  // R-Block: two low floors under one long flat edge. Walls of grey stone blocks with dark openings between them, a cream band at each floor, and in the
  // middle a wide dark entrance as high as the building, up a few steps. Cycles stand beside it
  'R-Block': {
    front: 0, door: 0.1, walk: true, posts: [],
    build(k) {
      const H = k.H, A = -2.2, B = 2.2, D = -3.4, y = 0.5;
      k.around((w) => {
        if (k.isFront) return; if (w.L < 3.2) front(k, -k.h, k.h, 0, 3.2, 0, R.stone, 'ashlar'); else rWall(k, -k.h, k.h);
        rBands(k, -k.h, k.h);
      });
      // the front: left part flat, right part with a piece that stands forward
      rWall(k, -k.h, A, { first: -0.15 }); rBands(k, -k.h, A); k.box(A, B, H - 0.5, H + 0.28, 0, 0.4, R.band); rBands(k, B, 6.6);
      // right of the entrance: a stone wall upstairs, and under it an open dark space with a cream post
      front(k, B, 4.5, 1.84, 3.2, 0, R.stone, 'ashlar'); side(k, B, 1, 0, 1.44, D, 0, R.stone, 'ashlar'); front(k, B, 4.5, 0, 1.44, -1.9, '#4a4239'); flat(k, B, 4.5, -1.9, 0, 1.44, -1, '#7a705f'); flat(k, B, 4.5, -1.9, 0, 0.05, 1, '#8f877a', 'slabs'); side(k, 4.5, -1, 0, 1.44, -1.9, 0, R.stone, 'ashlar'); k.window(3.3, 0.1, 1.1, 1.15, { frame: R.frame, nx: 2, glass: R.glass, o: -1.86 });
      k.cube(3.1, 3.34, 0, 1.44, -0.3, -0.06, R.cream); k.cube(4.5, 4.52, 0, 3.2, -0.5, 0, R.stone);
      rWall(k, 4.52, 6.6, { want: 2.1, stone: 0.4 }); side(k, 6.6, -1, 0, 3.2, 0, 0.55, R.stone, 'ashlar'); rWall(k, 6.6, 10.6, { o: 0.55, want: 4, stone: 2.3 }); side(k, 10.6, 1, 0, 3.2, 0, 0.55, R.stone, 'ashlar'); rBands(k, 6.6, 10.6, 0.55); rWall(k, 10.6, k.h, { want: 2, stone: 0.5 }); rBands(k, 10.6, k.h);
      // the entrance: a raised floor behind cream steps, stone side walls, glass doors far back in the shade
      side(k, A, 1, 0, H - 0.5, D, 0, R.stone, 'ashlar'); side(k, B, -1, 0, H - 0.5, D, 0, R.stone, 'ashlar'); front(k, A, B, 0, H, D, '#3f362d'); flat(k, A, B, D, 0.1, H - 0.5, -1, '#6d6251'); k.cube(A, B, 0, y, D, 0.02, '#cdbf9f');
      k.window(-0.35, y + 0.02, 1.9, 1.3, { frame: '#3c332b', nx: 4, ny: 2, glass: '#2b2f2c', o: D + 0.04 }); k.window(0.1, 2.15, 3.2, 0.7, { frame: '#3c332b', nx: 5, glass: '#2c302f', o: D + 0.04 });
      front(k, 1.0, 1.75, y + 0.55, y + 1.05, D + 0.04, '#d8d2c0'); k.cube(A, A + 0.85, 1.44, 1.84, -0.6, 0.18, R.band); k.cube(A + 0.6, A + 0.85, y, 1.44, -0.4, -0.15, R.cream);
      k.steps(0.45, B - A - 1, 5, 0.02, { rise: 0.1, run: 0.2, color: '#d5c8a9' });
      // the forecourt, the cycles and their steel rail
      const to = Math.max(4, (k.door.to || 6) + 0.1); k.box(-1, 1.2, 0, 0.04, 2.4, to, '#a19f99', 'slabs'); k.box(-9.6, 2.5, 0, 0.13, 0.5, 2.4, '#a8a298', 'slabs');
      k.small(() => {
        for (let i = 0; i < 13; i++) { if (i === 7) continue; cycleAt(k, -9.1 + i * 0.52, 1.5 + (i % 3) * 0.05, CYCLES[i * 5 % 6], ((i * 7) % 5 - 2) * 0.06); }
        k.box(-5.2, -2.3, 0.62, 0.65, 0.95, 0.98, '#b9bdbf'); k.box(-5.2, -2.3, 0.36, 0.38, 0.95, 0.98, '#b9bdbf'); for (let s = -5.2; s < -2.2; s += 0.72) k.box(s, s + 0.03, 0, 0.65, 0.95, 0.98, '#b9bdbf');
      });
    },
  },
  // New Hostel Complex, like Aryabhatta hostel in the same complex: five floors of smooth grey wall with thin dark joints, stacks of white balcony boxes, and
  // a lower, set back middle with a yellow band, yellow columns and a yellow canopy on grey stone columns. Steps, a planter and a red ramp lead up to it
  'New Hostel Complex - Block 1': {
    bare: true, walk: true, door: 1.1, posts: [[-0.05, 1.2, 0.34], [2.35, 1.2, 0.34], [1.1, 1.65, 0.3], [0.5, 1.65, 0.3], [1.75, 1.65, 0.3]],
    build(k) {
      const H = k.H, a = -0.6, b = 4.2, D = -1.7, Y = '#f4d468', high = H + TOP;   // this front is in the shade most of the day, so its yellow is lighter
      k.around((w) => {
        rim(k); if (k.isFront) return; const L = w.L;
        if (L < 3.4) { pier(k, -k.h, k.h); if (L > 1.8) slits(k, 0); return; }
        const n = Math.max(1, Math.round(L / 3.7)), step = L / n, W = Math.min(1.9, L * 0.5);   // two stacks close together, then one alone
        wing(k, Array.from({ length: n }, (_, i) => [-k.h + (i + 0.5) * step + (n > 1 ? [0.7, -0.7, 0][n % 3 === 1 && i === n - 1 ? 2 : i % 3] : 0), W, i % 2 ? -1 : 1]), -k.h, k.h);
      });
      wing(k, [[-9.05, 1.9, 1], [-6.85, 1.9, -1], [-3.3, 2, 1]], -k.h, a); wing(k, [[5.85, 1.7, 1], [9.05, 1.9, 1]], b, k.h);
      // the set back middle: side walls, the wall above its roof, its roof with a grey edge
      for (const [s, d] of [[a, 1], [b, -1]]) { side(k, s, d, 0, high, D, 0, '#c6cacd'); k.small(() => { for (let f = 2; f <= 5; f++) for (const q of LINES) { const y = f * k.F + q; side(k, s + d * 0.012, d, y - 0.014, y + 0.014, D, 0, NHC.joint); } }); }
      front(k, a, b, 5.6, high, D, NHC.grey); joints(k, a, b, D, 5.8); for (const s of [0.6, 1.8, 3]) k.window(s, 6.25, 0.8, 0.8, { frame: NHC.frame, nx: 2, glass: NHC.glass, o: D + 0.02 });
      k.cube(a, b, 5.05, 5.72, D, -0.18, NHC.grey); flat(k, a, b, D, -0.2, 5.035, -1, '#f0eee8'); front(k, a, b, 5.16, 5.19, -0.166, NHC.joint);
      // the top floor behind yellow columns, and the broad yellow band with its white line
      front(k, a, b, 3.6, 5.05, -1.45, '#efebe1'); for (const s of [0.35, 1.8, 3.25]) k.window(s, 4.0, 0.84, 0.82, { frame: '#ffffff', nx: 2, fw: 0.06, glass: '#4a5f72', o: -1.42 }); for (const s of [-0.38, 1.08, 2.52, 3.98]) k.cyl(s, -0.42, 3.7, 5.05, 0.11, 0.11, Y, 10);
      k.cube(a, b, 2.74, 3.74, -1.45, -0.08, Y); front(k, a, b, 2.98, 3.05, -0.066, '#f4efe0'); flat(k, a, b, -1.45, -0.1, 2.725, -1, '#eeeae0');
      // the big windows over the canopy, the doors below it
      front(k, a, b, 0, 2.74, -1, '#ece8de'); for (const s of [0.25, 1.8, 3.35]) k.window(s, 1.84, 1.2, 0.84, { frame: NHC.frame, nx: 3, fw: 0.05, glass: '#232c2c', o: -0.97 }); for (const s of [-0.55, 1.02, 2.58, 4.14]) k.cube(s - 0.1, s + 0.1, 1.7, 2.72, -1, -0.86, '#f4f1ea');
      k.cube(a, b, 0, 0.5, -1, 0.95, '#9b9fa1', 'slabs'); k.cube(-1.7, a, 0, 0.5, 0.01, 0.95, '#9b9fa1', 'slabs');
      k.window(0.55, 0.52, 1.3, 0.84, { frame: NHC.frame, nx: 3, fw: 0.05, glass: '#232c2c', o: -0.97 }); k.cube(1.24, 1.95, 0.5, 1.36, -1, -0.94, '#4d2b27'); k.window(3.3, 0.56, 1.05, 0.8, { frame: NHC.frame, nx: 2, fw: 0.05, glass: '#232c2c', o: -0.97 });
      k.cube(-1.35, 3.15, 1.5, 1.74, -1, 1.9, Y); k.cube(-1.15, 2.95, 1.34, 1.5, -1, 1.7, '#eeebe3'); k.small(() => { k.cube(-1.362, 3.162, 1.61, 1.625, 0, 1.912, '#6b5a2a'); });
      for (const s of [-0.05, 2.35]) { k.cube(s - 0.26, s + 0.26, 0, 1.34, 0.95, 1.46, NHC.stone); for (const y of [0.3, 0.62, 0.94, 1.24]) k.cube(s - 0.272, s + 0.272, y, y + 0.018, 0.94, 1.472, '#5d6368'); }
      // the planter with two clipped bushes, the steps, and the red ramp along the left wing with its steel rails
      k.cube(0.3, 2.05, 0, 0.6, 1.3, 1.95, '#e6e3dc'); k.cube(0.36, 1.99, 0.6, 0.64, 1.36, 1.89, '#5f8a3c'); for (const s of [0.75, 1.55]) { k.cyl(s, 1.62, 0.64, 0.82, 0.03, 0.03, '#5d4a38', 5); k.cyl(s, 1.62, 0.8, 0.92, 0.1, 0.2, '#4f7d33'); k.cyl(s, 1.62, 0.92, 1.06, 0.2, 0.17, '#5b8b3a'); k.cyl(s, 1.62, 1.06, 1.14, 0.17, 0.07, '#67983f'); }
      k.steps(-1.02, 1.36, 6, 0.95, { rise: 0.083, run: 0.16, color: '#7f8689' });
      k.plate([[-7.2, 0], [-1.7, 0], [-1.7, 0.5]], 0.68, 1.36, '#a9adaf'); k.face([[-7.1, 0.02, 0.72], [-1.7, 0.51, 0.72], [-1.7, 0.51, 1.32], [-7.1, 0.02, 1.32]], [-0.09, 1, 0], '#c06a5c');
      k.small(() => {
        const steel = '#a3a8ab', y = (s) => (s + 7.2) / 5.5 * 0.5; for (const o of [0.72, 1.33]) { for (const u of [0.22, 0.42]) k.bar([-7.1, u, o], [-1.7, 0.5 + u, o], 0.024, 0.024, steel); for (let s = -7.1; s < -1.6; s += 0.9) k.cyl(s, o, y(s), y(s) + 0.43, 0.014, 0.014, steel, 5); }
        for (const s of [-1.68, -0.36]) { k.bar([s, 0.95, 0.95], [s, 0.45, 1.8], 0.026, 0.026, steel); k.cyl(s, 1.78, 0, 0.46, 0.015, 0.015, steel, 5); k.cyl(s, 0.97, 0.5, 0.95, 0.015, 0.015, steel, 5); }
      });
      k.box(-1.8, 4.2, 0, 0.1, 0.95, 2.2, '#c2ab9b', 'slabs'); k.box(4.2, 8.8, 0, 0.1, 0.05, 2.2, '#c2ab9b', 'slabs');
      // the roof, with a notch where the middle is set back
      const P = outline(k).map((p) => local(k, p)), i = P.findIndex((p) => Math.hypot(p[0] + k.h, p[1]) < 0.05); P.splice(i + 1, 0, [a, 0], [a, D], [b, D], [b, 0]); k.raw = true; k.slab(P, H - 0.05, H, '#a79c8d', 'slabs'); k.raw = false;
      for (const p of [[-133, -137], [-149, -152]]) { const [s, o] = local(k, p); stairRoom(k, s, o, H, '#dfe0de', 2); }
    },
  },
  // The second block of the same complex: the same grey walls and white boxes, but broad and narrow stacks take turns, with small bathroom windows between
  // them. Its entrance is cut into the front behind two stone columns, in a yellow frame two floors high, with long white balconies over it
  'New Hostel Complex - Block 2': {
    bare: true, walk: true, door: 5.2, posts: [],
    build(k) {
      const H = k.H, a = 3, b = 7.4, D = -2.1, Y = NHC.yellow, high = H + TOP, close = new Set([8, 9, 10, 11, 16, 17]);   // walls with a road or path right beside them
      k.around((w) => {
        rim(k); if (k.isFront) return; const L = w.L, look = { g: close.has(w.i) ? 0.14 : 0.45 };
        if (L < 3.4) { pier(k, -k.h, k.h); slits(k, 0); return; }
        const n = Math.max(1, Math.round(L / 3.6)), step = L / n; wing(k, Array.from({ length: n }, (_, i) => [-k.h + (i + 0.5) * step, i % 2 ? 1.5 : Math.min(2.3, L * 0.55), i % 2 ? -1 : 1]), -k.h, k.h, look);
        for (let i = 1; i < n; i += 2) slits(k, -k.h + i * step + 0.2);
      });
      wing(k, [[-7.3, 2.3, 1], [-3.9, 1.5, -1], [-0.5, 2.3, 1]], -k.h, a, { g: 0.14 }); slits(k, 1.85); pier(k, b, k.h); slits(k, 8.3);
      for (const [s, d] of [[a, 1], [b, -1]]) side(k, s, d, 0, H, D, 0, '#c6cacd');
      // upstairs: three long balconies between the side walls
      for (let f = 2; f < 5; f++) { const y = f * k.F; front(k, a, b, y, y + k.F, -1.3, NHC.cream); for (const s of [3.95, 5.2, 6.45]) k.window(s, y + 0.34, 0.95, 0.86, { frame: NHC.frame, nx: 2, fw: 0.05, glass: NHC.glass, o: -1.27 }); if (f > 2) { k.cube(a, b, y - 0.2, y + 0.62, -0.2, -0.08, NHC.white); flat(k, a, b, -1.3, -0.2, y - 0.2, -1, NHC.cream); front(k, a, b, y + 0.12, y + 0.146, -0.066, NHC.joint); } }
      k.cube(a, b, H - 0.3, high, -1.3, -0.04, NHC.grey); joints(k, a, b, -0.04, H - 0.2);
      // the yellow frame, the windows in it, the canopy, the columns, the doors
      for (const s of [a + 0.16, b - 0.16]) k.cube(s - 0.16, s + 0.16, 0, 3.05, -0.9, 0.06, Y); k.cube(a, b, 3.05, 3.62, -0.9, 0.06, Y); front(k, a, b, 3.18, 3.24, 0.074, '#f4efe0');
      front(k, a, b, 1.5, 3.05, -0.8, '#ece8de'); for (const s of [4.05, 5.2, 6.35]) k.window(s, 1.86, 1.0, 1.0, { frame: NHC.frame, nx: 3, fw: 0.05, glass: '#232c2c', o: -0.77 });
      k.cube(a + 0.32, b - 0.32, 1.46, 1.68, -0.8, 0.36, Y); flat(k, a, b, D, -0.02, 1.445, -1, '#eeebe3');
      for (const s of [4.05, 6.35]) { k.cube(s - 0.22, s + 0.22, 0, 1.45, -0.62, -0.18, NHC.stone); for (const y of [0.3, 0.62, 0.94, 1.26]) k.cube(s - 0.232, s + 0.232, y, y + 0.018, -0.632, -0.168, '#5d6368'); }
      front(k, a, b, 0, 1.5, D, '#e4dfd3'); k.cube(a, b, 0, 0.3, D, -1, '#9b9fa1', 'slabs'); k.steps(5.2, 1.7, 3, -1, { rise: 0.1, run: 0.17, color: '#7f8689' }); k.window(5.2, 0.32, 1.9, 1.04, { frame: NHC.frame, nx: 4, fw: 0.05, glass: '#232c2c', o: D + 0.03 }); k.window(3.65, 0.5, 0.7, 0.7, { frame: NHC.frame, nx: 1, glass: '#232c2c', o: D + 0.03 }); k.window(6.75, 0.5, 0.7, 0.7, { frame: NHC.frame, nx: 1, glass: '#232c2c', o: D + 0.03 });
      flat(k, a, b, -1, 0, 0.03, 1, '#b9a394', 'slabs'); k.box(4.1, 6.3, 0, 0.035, 0, 0.9, '#b9a394', 'slabs');
      k.raw = true; k.slab(outline(k).map((p) => local(k, p)), H - 0.05, H, '#a79c8d', 'slabs'); k.raw = false; for (const p of [[-111, -134], [-95, -148]]) { const [s, o] = local(k, p); stairRoom(k, s, o, H, '#dfe0de', 2); }
    },
  },
};