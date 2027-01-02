// IDR and the nano science buildings. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.

// The four upright sides of a block that stands at s0..s1, o0..o1 (measured on the front wall), as if they were walls of their own, so that
// bands and windows can be put on any part of a building: k.at(side.left) and so on. It fits buildings whose corners are right angles
function sidesOf(k, s0, s1, o0, o1) {
  const f = k.front, { m, n, r } = f, spot = (s, o) => [m[0] + r[0] * s + n[0] * o, m[1] + r[1] * s + n[1] * o], s = (s0 + s1) / 2, o = (o0 + o1) / 2;
  const like = (q) => k.walls.reduce((a, b) => (b.n[0] * q[0] + b.n[1] * q[1] > a.n[0] * q[0] + a.n[1] * q[1] ? b : a));
  const side = (at, q, L) => ({ ...like(q), m: at, n: q, r: [q[1], -q[0]], L, h: L / 2, left: 1, right: 1 });
  return { front: side(spot(s, o1), n, s1 - s0), back: side(spot(s, o0), [-n[0], -n[1]], s1 - s0), left: side(spot(s0, o), [-r[0], -r[1]], o1 - o0), right: side(spot(s1, o), r, o1 - o0) };
}
// a place on the ground with its own direction: at = its spot on the map, ahead = the way it looks. Only for bar, cloth, cyl and face
function stand(k, at, ahead) { const l = Math.hypot(...ahead), n = [ahead[0] / l, ahead[1] / l]; const near = k.walls.reduce((a, b) => (b.n[0] * n[0] + b.n[1] * n[1] > a.n[0] * n[0] + a.n[1] * n[1] ? b : a)); return { ...near, m: at, n, r: [n[1], -n[0]], L: 20, h: 10, left: 0, right: 0, look: Math.round(Math.atan2(n[0], n[1]) / Math.PI * 120) }; }
// a wall that follows a line of spots [s, o] seen from above, t thick, from y0 up to y1
function curved(k, line, t, y0, y1, color, kind) {
  const was = k.raw; k.raw = true;
  const side = (d) => line.map(([s, o], i) => { const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [s - (b[1] - a[1]) / l * d, o + (b[0] - a[0]) / l * d]; });
  const A = side(-t / 2), B = side(t / 2), N = line.length - 1;
  for (let i = 0; i < N; i++) { const [a, b, c, d] = [A[i], A[i + 1], B[i + 1], B[i]], n = [d[0] - a[0], d[1] - a[1]];
    k.face([[a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]]], [-n[0], 0, -n[1]], color, kind); k.face([[d[0], y0, d[1]], [c[0], y0, c[1]], [c[0], y1, c[1]], [d[0], y1, d[1]]], [n[0], 0, n[1]], color, kind);
    for (const [y, up] of [[y1, 1], [y0, -1]]) if (y > 0.01) k.face([a, b, c, d].map((q) => [q[0], y, q[1]]), [0, up, 0], color); }
  for (const [i, j] of [[0, 1], [N, N - 1]]) k.face([[A[i][0], y0, A[i][1]], [B[i][0], y0, B[i][1]], [B[i][0], y1, B[i][1]], [A[i][0], y1, A[i][1]]], [line[i][0] - line[j][0], 0, line[i][1] - line[j][1]], color, kind);
  k.raw = was;
}
// a long band of glass from a to b, with n dark sunshade fins running along it. lit: which room's lamps it shows (the same everywhere)
function ribbon(k, a, b, y0, y1, glass, { n = 3, out = 0.15, fin = '#3a4049', from = 0, cut = 2.4, pane = 0.62, lit } = {}) {
  const m = Math.max(1, Math.round((b - a) / cut)), w = (b - a) / m;
  for (let i = 0; i < m; i++) { const s = a + i * w; k.face([[s, y0, 0.03], [s + w, y0, 0.03], [s + w, y1, 0.03], [s, y1, 0.03]], [0, 0, 1], glass, 'glass', lit ?? k.room(s + 0.1, (y0 + y1) / 2)); }
  for (let i = 0; i < n; i++) { const y = y0 + (y1 - y0) * (from + (1 - from) * (i + 0.5) / n); k.box(a, b, y - 0.03, y + 0.035, 0.045, out, fin); }
  k.small(() => { const c = Math.max(1, Math.round((b - a) / pane)); for (let i = 1; i < c; i++) { const s = a + (b - a) * i / c; k.box(s - 0.015, s + 0.015, y0, y1, 0.03, 0.06, '#59636d'); } });
}
// one line of window panes in a pale frame, set in a wall
function strip(k, a, b, y0, y1, { frame = '#cfc9bb', glass = '#3c5660', panes = 5, out = 0.1 } = {}) {
  ribbon(k, a, b, y0, y1, glass, { n: 0, pane: 99 }); k.box(a - 0.08, b + 0.08, y1, y1 + 0.09, 0, out, frame); k.box(a - 0.08, b + 0.08, y0 - 0.09, y0, 0, out, frame); for (const s of [a - 0.04, b + 0.04]) k.box(s - 0.04, s + 0.04, y0, y1, 0, out, frame);
  k.small(() => { for (let i = 1; i < panes; i++) { const s = a + (b - a) * i / panes; k.box(s - 0.025, s + 0.025, y0, y1, 0.03, 0.08, '#e9e6de'); } });
}
// a clipped hedge: a low core with uneven round tufts along it
function hedge(k, s0, s1, o, w, h, color, dark, c = [color, '#96604a', dark, color, '#7d7a45']) {
  k.cube(s0, s1, 0, h * 0.6, o - w * 0.36, o + w * 0.36, dark);
  k.small(() => { for (let s = s0 + 0.1, i = 0; s < s1; s += 0.26, i++) for (const e of [-1, 1]) { const a = ((i * 7 + e * 2 + 9) % 5) / 5, r = w * (0.3 + a * 0.1), q = o + e * w * 0.24, y = h * (0.62 + ((i * 3 + e + 1) % 4) * 0.08), C = c[(i * 3 + e + 1) % 5], S = s + e * 0.06;
    k.cyl(S, q, 0.04, y * 0.5, r * 0.8, r * 1.1, C, 6); k.cyl(S, q, y * 0.5, y, r * 1.1, r, C, 6); k.cyl(S, q, y, y + r * 0.6, r, r * 0.4, C, 6); } });
}
// thin roofs and beams beside a road: parts made in here do not turn the building see-through when they pass between you and the camera
function airy(k, fn) { const p = k.part; if (p === 'big') k.part = 'airy'; fn(); k.part = p; }
// a clump of feathery palms: thin stems, and leaves that bend over
function palm(k, s, o, tall, n = 4) {
  k.small(() => { for (let i = 0; i < n; i++) { const a = i * 2.4, S = s + Math.cos(a) * 0.3, O = o + Math.sin(a) * 0.2, y = tall * (0.62 + (i * 3 % 4) * 0.12); k.bar([s + Math.cos(a) * 0.1, 0, o + Math.sin(a) * 0.08], [S, y, O], 0.06, 0.06, '#8d8a55');
    for (let j = 0; j < 8; j++) { const b = j * 0.785 + i, R = (0.62 + (j * 5 % 3) * 0.12) * tall / 2.4, c = Math.cos(b), d = Math.sin(b) * 0.8, P = (t, w) => [S + c * R * t - d * w, y + 0.42 * t - 0.75 * t * t, O + d * R * t + c * w];
      k.cloth([[P(0, 0.01), P(0.35, 0.13), P(0.7, 0.14), P(1, 0.02)], [P(0, -0.01), P(0.35, -0.13), P(0.7, -0.14), P(1, -0.02)]], ['#4d7a35', '#5f8c3c', '#3f6a30'][(i + j) % 3]); } } });
}
// a parked cycle seen from the side along o, at s
function cycle(k, s, o, color) {
  const ring = (c) => { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283; k.bar([s, 0.175 + Math.sin(a) * 0.16, c + Math.cos(a) * 0.16], [s, 0.175 + Math.sin(b) * 0.16, c + Math.cos(b) * 0.16], 0.022, 0.022, '#26272a'); } };
  ring(o - 0.26); ring(o + 0.26); const bar = (a, b, c = color) => k.bar([s, ...a], [s, ...b], 0.025, 0.025, c);
  bar([0.175, o - 0.26], [0.42, o - 0.1]); bar([0.17, o - 0.04], [0.48, o - 0.13]); bar([0.17, o - 0.04], [0.43, o + 0.16]); bar([0.42, o - 0.1], [0.44, o + 0.16]); bar([0.175, o + 0.26], [0.53, o + 0.14]); k.bar([s - 0.13, 0.53, o + 0.13], [s + 0.13, 0.53, o + 0.13], 0.025, 0.025, '#303236'); k.bar([s, 0.49, o - 0.2], [s, 0.5, o - 0.05], 0.06, 0.03, '#26272a');
}

// the bright hedges along the CeNSE drive: the middle of each on the map, the way it looks, its length
const DRIVE = [[-5.95, -426.5, -0.814, 0.581, 2.6], [-16.6, -434.95, -0.21, 0.978, 5.5], [-10.75, -427.15, 0.814, -0.581, 3.4]];
// spots along them, a step apart, as [s, o] on the hall's front wall, whose middle is at -4.25, -427.75 on the map
const HEDGE = (step) => DRIVE.flatMap(([x, z, ax, az, long]) => Array.from({ length: Math.round(long / step) }, (_, i) => { const d = (i + 0.5) * step - long / 2, X = x + az * d + 4.25, Z = z - ax * d + 427.75; return [X * 0.8396 + Z * 0.5433, Z * 0.8396 - X * 0.5433]; }));
const NOTHING = { bare: true, build() {} };   // hides a plain block that the satellite map shows, but that is really a piece of the building next to it

export const DESIGNS_I = {
  // IDR (Interdisciplinary Research), ten floors. Its foot is two to three floors of red-orange brick. On the road side a porch five columns long
  // and four floors high is cut into it, with wide grey steps, and the white tower stands over the porch on those columns. Every tower floor
  // is a cream band and a band of blue glass behind dark fins. A big box framed in brick red hangs over the right end, and a curved brick beam
  // runs on from the foot across the road, like a gate
  'IDR Building': {
    bare: true, walk: true, door: -1.1, posts: [[-20.85, 8.3, 0.35], [-21.1, 8.8, 0.35], [-19.1, 0.6, 0.35], [-19.15, 1.4, 0.35], [-19.25, 2.2, 0.35], ...Array.from({ length: 15 }, (_, i) => [-11.4 + i * 1.15, 1.2, 0.75])],
    plants: () => [[-13.4, 1.3, 0.34], [11.9, 1, 0.5], [12.9, 0.9, 0.42], [14.6, 0.7, 0.36], [16.8, 0.8, 0.4]],
    build(k) {
      const inFront = (part) => (...q) => { const w = k.w; k.at(k.front); k[part](...q); k.at(w); }, cube = inFront('cube'), terrace = inFront('terrace');   // blocks are always measured on the front wall
      const brick = '#c27c5c', dark = '#a8644a', red = '#ab5f48', cream = '#f4ecc9', white = '#e9ece6', grey = '#c9c5b8', stone = '#cfd0cb', blue = '#4a7ba8', sky = '#a9e6f6', green = '#3d8474', Y = 3.2, S = 6.3, T = 14.5, f = (T - S) / 6, on = (w) => k.at(w);
      const A = -17.8, B = -10.6, C = 10.6, E = 19, back = -36.3, D = -12;   // A..B the left foot, B..C the porch, C..E the right foot. D: how deep the tower is
      // ---- the foot: brick blocks with flat roofs
      cube(-15.6, B, 0, Y, -6, 0, brick, 'brick'); cube(-18.9, -15.6, 0, Y, -0.8, 0, brick, 'brick'); cube(-18.9, -15.6, 2.72, Y, -3.4, -0.8, grey); cube(-18.9, -15.6, 0, Y, back, -3.4, brick, 'brick');
      cube(-15.6, C, 0, Y, back, -6, brick, 'brick'); cube(C, E, 0, 4.75, -20, 0, brick, 'brick'); cube(C, E, 0, Y, back, -20, brick, 'brick');
      terrace(-15.6, C, back, D, Y, { lip: 0.24, w: 0.16, edge: '#c9b9a4', floor: '#bdb3a2' }); terrace(C, E, back, -27, Y, { lip: 0.24, w: 0.16, edge: '#c9b9a4', floor: '#bdb3a2' }); terrace(-18.9, -15.6, back, -27, Y, { lip: 0.12, w: 0.16, edge: '#c9b9a4', floor: '#bdb3a2' });
      // the curved wall along the north side. It ends in a solid piece past the corner, then only its top runs on, over the road, to a pier on the other side
      const line = [[-19.06, -3.4], [-19.06, 0], [-19.1, 1.4], [-19.2, 2.8]], over = [[-19.2, 2.8], [-19.47, 4.2], [-19.85, 5.6], [-20.34, 7], [-20.75, 8.05], [-21.15, 8.95]];
      curved(k, [[-19.06, back], [-19.06, -3.4]], 0.3, 0, 3.42, brick, 'brick'); curved(k, [[-19.06, -3.4], [-19.06, -0.8]], 0.3, 2.72, 3.42, brick, 'brick'); curved(k, [[-19.06, -0.8], ...line.slice(1)], 0.3, 0, 3.42, brick, 'brick'); curved(k, over, 0.3, 2.78, 3.42, brick, 'brick'); curved(k, over.slice(-2), 0.3, 0, 2.78, brick, 'brick');
      curved(k, over.slice(0, -1), 0.4, 2.62, 2.78, '#cbc8c0'); curved(k, [[-19.06, back], ...line, ...over.slice(1)], 0.36, 3.42, 3.5, '#d8d4ca'); curved(k, [[-19.1, -3.5], [-19.1, -0.7]], 0.36, 2.58, 2.74, '#cbc8c0');
      // the way in under that wall: brick sides, a dark door at the back
      const foot = sidesOf(k, -18.9, E, back, 0); on({ ...foot.left, m: sidesOf(k, -15.6, 0, back, 0).left.m }); k.box(16, 17, 0, 1.3, 0, 0.05, '#4b4642'); k.face([[16.1, 0.05, 0.06], [16.9, 0.05, 0.06], [16.9, 1.2, 0.06], [16.1, 1.2, 0.06]], [0, 0, 1], '#33413f', 'glass', 0.125); k.box(14.75, 17.35, 0, 0.03, 0, 6.6, '#b9aa98', 'slabs');
      // ---- left foot: a line of windows in pale frames that turns the corner, glass with fins on the two floors above
      on(sidesOf(k, A, B, -6, 0).front); strip(k, -k.h + 0.7, k.h, 2, 2.55, { panes: 8 }); k.box(-k.h, k.h, Y - 0.06, Y + 0.05, 0, 0.06, grey); k.box(-k.h, k.h, 1.42, 1.46, 0, 0.012, dark);
      k.box(-2.9, -0.7, 1.1, 1.2, 0, 0.16, '#d5cebd'); k.box(-2.8, -0.8, 0.45, 1.1, 0, 0.04, '#b5b0a5', 'sheet'); k.box(-2.9, -0.7, 0.36, 0.45, 0, 0.12, '#d5cebd');
      on(sidesOf(k, A, B, -2.6, 0).right); strip(k, -k.h, k.h, 2, 2.55, { panes: 4 }); k.box(-k.h, k.h, Y - 0.06, Y + 0.05, 0, 0.06, grey);
      cube(A, B, Y, S, D, -0.06, white); const low = sidesOf(k, A, B, D, -0.06), fins = { n: 7, out: 0.15 };
      on(low.front); ribbon(k, -k.h, k.h, Y + 0.05, S - 0.02, blue, fins); k.box(k.h - 0.14, k.h, Y, S, 0, 0.12, '#d9d6cc'); on({ ...low.right, ...sidesOf(k, A, B, -2.6, -0.06).right }); ribbon(k, -k.h, k.h, Y + 0.05, S - 0.02, green, fins);
      // ---- the porch: hall floor, steps in two flights, cream walls with bands of glass, five tall columns
      cube(B, C, 0, 0.85, -6, -1, stone, 'slabs'); for (let i = 1; i < 5; i++) cube(B, C, 0, 0.85 - i * 0.085, -1, -1 + i * 0.22, i % 2 ? '#c6c6c1' : stone);
      for (let i = 0; i < 5; i++) cube(B - 0.9 - i * 0.3, C - 0.2, 0, 0.425 - i * 0.085, i ? 0.02 : -0.1, 1.2 + i * 0.24, i % 2 ? '#c8c8c3' : '#d4d4cf');
      k.small(() => { for (let i = 0; i < 5; i++) cube(B - 0.92 - i * 0.3, C - 0.2, 0.41 - i * 0.085, 0.43 - i * 0.085, 1.19 + i * 0.24, 1.215 + i * 0.24, '#96968f'); });
      cube(B - 0.02, B + 1.6, 0.425, 0.8, -0.4, 0.5, '#8f9296', 'slabs');
      cube(B, C, 2.75, S, -6, -2.6, '#6c675c'); cube(B, -5.4, 0.85, 2.75, -6, -2.6, cream); cube(5.2, C, 0.85, 2.75, -6, -2.6, cream); cube(-5.4, 5.2, 0.85, 2.75, -6, -5.94, '#5a5148');   // the hall: open in front, dark inside
      on(sidesOf(k, B, C, -6, -2.6).front); for (const s of [-5.4, -2.7, 0, 2.7, 5.2]) k.box(s - 0.17, s + 0.17, 0.85, 2.75, 0, 0.1, '#d8ccab'); k.face([[0.3, 0.86, -3.3], [4.9, 0.86, -3.3], [4.9, 2.6, -3.3]], [0, 0, 1], '#8c3a2b');
      k.box(-6.9, -6, 0.85, 2.4, 0.01, 0.05, '#8c8a84'); k.box(-k.h, k.h, 2.72, 2.86, 0, 0.42, '#d8ccab'); k.box(-k.h, k.h, 2.86, 3.5, 0, 0.6, cream); k.box(-k.h, k.h, 4.62, 5.14, 0, 0.6, cream); ribbon(k, -k.h, k.h, 3.5, 4.62, sky, { n: 2, out: 0.14, cut: 1.8 }); ribbon(k, -k.h, k.h, 5.14, S, green, { n: 2, out: 0.14, cut: 1.8 });
      const at = [-6.5, -2.25, 2, 6.25, 10.3]; for (const s of at) { cube(s - 0.29, s + 0.29, 0.2, S, -0.5, 0.08, '#f5f0dc'); cube(s - 0.12, s + 0.12, S - 0.2, S, -2.6, -0.5, '#cfc19b'); }
      cube(-1.7, 1.4, 0.425, 0.86, 0.15, 0.85, '#efe9dc'); cube(-1.6, 1.3, 0.84, 0.88, 0.22, 0.78, '#7a5f45');
      k.small(() => { for (let i = 0; i < 8; i++) { const s = -1.4 + i * 0.37, h = 0.35 + (i * 3 % 4) * 0.1; k.cyl(s, 0.5, 0.86, 0.88 + h * 0.6, 0.06, 0.2, '#4f7a3a', 6); k.cyl(s, 0.5, 0.88 + h * 0.6, 0.9 + h, 0.2, 0.04, '#5e8c43', 6); } });
      cube(B - 1.7, C + 0.4, 0, 0.05, 1.2, Math.max(2.6, (k.door.to || 4.4) + 0.1), '#dccbb0', 'slabs');
      // ---- right foot: three floors of brick, two lines of windows, one floor of glass with fins
      on(sidesOf(k, C, E, -20, 0).front); strip(k, -k.h, k.h - 0.9, 3.66, 4.16, { panes: 9 }); strip(k, -1.6, 0.5, 1.9, 2.42, { panes: 4, frame: '#d8d2c4' }); k.box(-k.h, k.h, 4.69, 4.8, 0, 0.06, grey);
      on(sidesOf(k, C, E, -2.6, 0).left); strip(k, -k.h, k.h, 3.66, 4.16, { panes: 4 });
      cube(C, E - 0.3, 4.75, S, D, -0.06, white); const high = sidesOf(k, C, E - 0.3, D, -0.06); on(high.front); ribbon(k, -k.h, k.h, 4.8, S - 0.02, blue, { n: 4, out: 0.16 }); on(high.right); ribbon(k, -k.h, k.h, 4.8, S - 0.02, blue, { n: 4, out: 0.16 }); on(sidesOf(k, C, E, -2.6, -0.06).left); ribbon(k, -k.h, k.h, 4.8, S - 0.02, green, { n: 4 });
      // ---- the tower: six floors, each a cream band and a glass band with fins. Its north side is a white wall with short lines of windows
      const floors = (a, b, n, y = S) => { for (let i = 0; i < n; i++) { const z = y + i * f; k.box(a, b, z, z + 0.5, 0, 0.13, cream); k.box(a, b, z + 0.5, z + 0.55, 0, 0.19, '#d9cba4'); ribbon(k, a, b, z + 0.55, z + f, blue, { n: 3, from: 0.36, out: 0.11, fin: '#434c57' }); } };
      const ends = sidesOf(k, A, E, D, 0.1); cube(A, E, S, T, D, 0.1, white); cube(A - 0.06, E + 0.06, T, T + 0.42, D - 0.06, 0.16, cream); terrace(A + 0.1, E - 0.1, D + 0.1, 0, T + 0.43, { lip: 0.05, edge: cream, floor: '#cfc8ba' });
      on(ends.front); floors(-k.h, k.h, 6); on(ends.right); floors(-k.h, k.h, 6);
      const short = (y, h) => { for (const [a, b, c] of [[-3.3, -2.1, 0], [-2, -1.1, 1], [-1, 0.5, 0]]) if (c) k.box(a, b, y, y + h, 0, 0.03, '#a8a79f', 'sheet'); else ribbon(k, a, b, y, y + h, blue, { n: 0, pane: 0.5 }); };
      on(ends.left); const corner = k.h - 4.4; floors(corner, k.h, 6); for (let i = 0; i < 6; i++) { short(S + i * f + 0.62, 0.36); k.box(-k.h, corner - 0.02, S + i * f - 0.012, S + i * f + 0.012, 0, 0.014, '#b9bab2'); } k.box(-k.h, corner - 0.02, S, T, 0, 0.012, white);
      on(low.left); ribbon(k, corner, k.h, Y + 0.05, S - 0.02, blue, fins); k.box(corner - 0.14, corner, Y, S, 0, 0.14, '#d9d6cc'); short(Y + 0.35, 0.42); short(Y + 1.9, 0.42);
      on(ends.back); for (let i = 0; i < 6; i++) { k.box(-k.h, k.h, S + i * f, S + i * f + 0.4, 0, 0.1, cream); ribbon(k, -k.h + 1.5, k.h - 1.5, S + i * f + 0.6, S + i * f + 1.1, blue, { n: 0, cut: 3, pane: 1 }); } cube(B, C, Y, S, D, D + 0.3, white); on(sidesOf(k, B, C, D, 0).back); ribbon(k, -k.h + 0.4, k.h - 0.4, Y + 0.5, S - 0.6, green, { n: 2, cut: 3 });
      // the box that hangs over the right end: a deep frame, and inside it glass behind a great many fins
      const a = 6.25, b = E + 0.5, y0 = 6.02, y1 = 12.6, out = 1.75; cube(a, b, y0, y0 + 0.34, 0.24, out, red); cube(a, b, y1 - 0.34, y1, 0.24, out, red); cube(a, a + 0.34, y0 + 0.34, y1 - 0.34, 0.24, out, red); cube(b - 0.34, b, y0 + 0.34, y1 - 0.34, 0.24, out, red); cube(a + 0.34, b - 0.34, y0 + 0.34, y1 - 0.34, 0.24, 1, '#39424e');
      on(sidesOf(k, a + 0.34, b - 0.34, 0, 1).front); ribbon(k, -k.h + 0.01, k.h - 0.01, y0 + 0.34, y1 - 0.34, '#5f8cb8', { n: 13, out: 0.16, cut: 2.2, fin: '#4d5762' }); cube(E + 0.2, b, y0, y1, -0.5, 0.24, red);
      // ---- behind the tower: a strip of blue glass, and a stepped wing with a round concrete shaft at its corner
      cube(A + 0.35, -14, Y, T, D - 1.9, D, '#8fa3b5'); on(sidesOf(k, A + 0.35, -14, D - 1.9, D).left); ribbon(k, -k.h, k.h, Y + 0.1, T - 0.05, '#3f7fb4', { n: 0, cut: 1.2, pane: 0.6 }); k.small(() => { for (let y = Y + 0.8; y < T; y += 0.68) k.box(-k.h, k.h, y, y + 0.03, 0.03, 0.06, '#59636d'); });
      const W0 = -18.8, W1 = -9; cube(W0, W1, Y, S, -25, D - 1.9, white); cube(W0, W1, S, S + 2 * f, -25, D - 1.9, white); cube(W0, W1, S + 2 * f, S + 5 * f, -20.5, D - 1.9, white); terrace(W0, W1, -25, -20.5, S + 2 * f, { lip: 0.3, edge: cream }); terrace(W0, W1, -20.5, D - 1.9, S + 5 * f, { lip: 0.35, edge: cream });
      const wing = sidesOf(k, W0, W1, -25, D - 1.9), top = sidesOf(k, W0, W1, -20.5, D - 1.9); on(wing.left); floors(-k.h, k.h - 1.1, 2); ribbon(k, -k.h, k.h - 1.1, Y + 0.05, S - 0.15, blue, { n: 6, out: 0.16 }); k.box(-k.h - 0.3, k.h - 1, S - 0.16, S, 0, 0.9, '#6e6a66'); on(top.left); floors(-k.h, k.h - 1.1, 3, S + 2 * f);
      on(wing.back); floors(-k.h, k.h, 2); on(top.back); floors(-k.h, k.h, 3, S + 2 * f); on(wing.front); k.small(() => { for (let i = 1; i < 6; i++) k.box(-k.h, k.h, S + i * f - 0.012, S + i * f + 0.012, 0, 0.012, '#b9bab2'); }); k.cyl(k.w.r[0] ? -k.h - 0.1 : 0, -0.5, Y, S + 0.1, 0.62, 0.62, '#c9c8c1', 14);
      on(wing.right); for (let i = 0; i < 2; i++) ribbon(k, -k.h + 0.5, k.h - 0.5, S + i * f + 0.55, S + i * f + 1.1, blue, { n: 0 });
      // the wing on the other side, over the brick, and the stair tower whose lines of windows shine all night
      cube(9.5, E - 0.1, Y, 4.75, -27, D, white); cube(9.5, E - 0.1, 4.75, S + 5 * f, -27, D, white); terrace(9.5, E - 0.1, -27, D, S + 5 * f, { lip: 0.35, edge: cream }); const far = sidesOf(k, 9.5, E - 0.1, -27, D); on(far.right); floors(-k.h, k.h, 5); ribbon(k, -k.h + 7.8, k.h, 4.8, S - 0.02, blue, { n: 4 }); on(far.back); floors(-k.h, k.h, 5); on(far.left); for (let i = 0; i < 5; i++) ribbon(k, -k.h + 0.5, k.h - 0.5, S + i * f + 0.55, S + i * f + 1.1, blue, { n: 0 });
      cube(E - 0.1, E + 0.9, 0, T + 0.6, -14.6, -11.6, '#dcd8cc'); on(sidesOf(k, E - 0.1, E + 0.9, -14.6, -11.6).right); for (let i = 0; i < 7; i++) for (let j = 0; j < 4; j++) { const y = 3.5 + i * 1.5 + j * 0.27; k.face([[-0.75, y, 0.02], [0.75, y, 0.02], [0.75, y + 0.2, 0.02], [-0.75, y + 0.2, 0.02]], [0, 0, 1], '#9fb4bd', 'glass', 0.125); }
      k.box(-1.5, 1.5, 0, 2.3, 0, 0.05, '#a33a2e'); k.box(-0.5, 0.5, 0, 1.15, 0.05, 0.08, '#4b4642');
      // ---- south side, as it looks at night: a door set deep in a pale concrete frame, a long dark opening over it, one small window, a line of windows
      on(foot.right); const d = -k.h + 1.1; k.box(d, d + 0.28, 0, 1.75, 0, 0.16, '#d3cdbf'); k.box(d + 1.9, d + 2.18, 0, 1.75, 0, 0.16, '#d3cdbf'); k.box(d, d + 2.18, 1.75, 2.02, 0, 0.16, '#d3cdbf'); k.box(d + 0.28, d + 1.9, 0.02, 1.75, 0, 0.02, '#8b867c'); k.box(d + 0.4, d + 0.95, 0.02, 1.25, 0.02, 0.05, '#3d3a37');
      k.box(d + 0.1, d + 4.6, 2.35, 2.78, 0, 0.03, '#2b2a2a'); k.box(d, d + 4.7, 2.28, 2.35, 0, 0.1, grey); k.box(d, d + 4.7, 2.78, 2.85, 0, 0.1, grey); k.window(d + 2.6, 3.12, 0.42, 0.42, { frame: '#d8d2c4', nx: 1, glass: '#8fa6ac' }); strip(k, -k.h + 0.9, -k.h + 11, 3.75, 4.25, { panes: 16, glass: '#5c7a80' });
      for (let s = -2.5; s < k.h - 2; s += 3) { strip(k, s, s + 2, 1.9, 2.4, { panes: 3 }); } k.box(-k.h, k.h, 1.42, 1.46, 0, 0.012, dark); k.box(-k.h, -k.h + 20, 4.69, 4.8, 0, 0.06, grey);
      k.small(() => { for (const y of [0.25, 0.5]) k.box(d + 0.3, d + 5.4, y, y + 0.025, 0.55, 0.575, '#4b4541'); for (let s = d + 0.3; s < d + 5.5; s += 0.3) k.box(s, s + 0.02, 0, 0.52, 0.55, 0.575, '#4b4541'); });
      // the paved yard there, with squares inside squares of darker stone
      k.box(-k.h + 0.2, -k.h + 15, 0, 0.03, 0, 5.2, '#b3a793', 'slabs'); for (let i = 0; i < 4; i++) for (const r of [0.45, 0.85, 1.25]) { const s = -k.h + 2.4 + i * 3.4, o = 3.2; for (const e of [-1, 1]) { k.box(s - r, s + r, 0, 0.045, o + e * r - 0.07, o + e * r + 0.07, '#8d8272'); k.box(s + e * r - 0.07, s + e * r + 0.07, 0, 0.045, o - r + 0.07, o + r - 0.07, '#8d8272'); } }
      // ---- north and back of the foot: small windows high in the brick, a white slab over a side door
      on(foot.left); for (let s = -k.h + 2; s < 8; s += 3.4) strip(k, s, s + 1.6, 1.9, 2.4, { panes: 3, out: 0.24 }); k.box(-k.h, k.h - 3.6, 1.42, 1.46, 0, 0.17, dark);
      on(foot.back); for (let s = -k.h + 1.4; s < k.h - 2; s += 3.3) strip(k, s, s + 2.1, 1.95, 2.5, { panes: 4 }); k.box(-1.4, 1.4, 0, 1.5, 0, 0.05, '#4b4642'); k.box(-2, 2, 1.62, 1.76, 0, 1.2, '#dcd8cf'); k.box(-k.h, k.h, 1.42, 1.46, 0, 0.012, dark);
      // ---- on the roof: machine rooms, tanks, pipes
      on(k.front); cube(-12, -6, T + 0.4, T + 1.5, -9.5, -5, white); cube(8, 15, T + 0.4, T + 1.35, -9.6, -5.2, '#d6d2c6'); k.small(() => { for (let i = 0; i < 5; i++) k.cyl(-2 + i * 1.5, -8.5, T + 0.45, T + 1.2, 0.5, 0.45, '#2f3133', 10); for (let i = 0; i < 6; i++) cube(-3 + i * 1.5, -2 + i * 1.5, T + 0.45, T + 0.95, -5, -4, '#b9bcbc'); });
    },
  },
 // CeNSE, four floors round a small court at the end of its own drive. In the court, from left to right: a cream block under a mustard yellow top,
  // with a white pier and dark windows; a coral-red strip with the real white ceNSE sign at its top; a yellow tower; a grey link; then a long
  // wing, cream above and coral below, with open corners under white awnings, and grey walls behind it. A thin white canopy on square posts
  // runs across in front, and cycles stand under curved cream cloth beside the drive
  'Centre for Nano Science and Engineering': {
    front: 10, door: -4.72, walk: true, posts: [[-5.6, 2.6, 0.15], [-3.9, 2.6, 0.15], [-0.9, 2.6, 0.15], [1.7, 2.6, 0.15], [-7.7, 2.9, 0.15]],
    plants: () => [[2.3, 0.7, 0.3], [1.6, 0.9, 0.34], [0.9, 0.7, 0.3], [-0.2, 1, 0.3]],
    build(k) {
      const cream = '#e2edca', yellow = '#eeb640', coral = '#cb5543', grey = '#a39b90', dark = '#8f877d', white = '#f1f2ea', H = k.H, F = 1.5, W = k.walls, lit = { frame: '#55595a', fw: 0.035, glass: '#34424c' };
      const ledge = (a, b, y, c = cream, o = 0.24) => k.box(a, b, y - 0.05, y + 0.04, 0, o, c), top = (c, y = H - 0.35, o = 0.2) => k.box(-k.h, k.h, y, H + 0.26, 0, o, c);
      const pane = (s, y, w, h, n = 2, more = {}) => k.window(s, y, w, h, { ...lit, nx: n, ...more });
      // an awning of white sheet on thin struts, over an open balcony corner
      const awning = (a, b, y) => { k.prism(a, b, [[0.02, y + 0.42], [0.95, y + 0.1], [0.95, y + 0.06], [0.02, y + 0.36]], white, 'sheet'); k.small(() => { for (const s of [a + 0.08, b - 0.08]) k.bar([s, y - 0.5, 0.06], [s, y + 0.1, 0.9], 0.035, 0.035, '#dcdcd4'); }); };
      const open = (a, b, y) => { k.box(a, b, y, y + 0.98, 0, 0.03, '#3a3833'); k.box(a, b, y - 0.12, y + 0.24, 0.03, 0.12, cream); k.box(a, a + 0.3, y + 0.24, y + 0.42, 0.03, 0.12, cream); k.box(b - 0.3, b, y + 0.24, y + 0.42, 0.03, 0.12, cream); };
      // ---- the sides away from the court: grey walls, with pieces that are cream above and coral below
      for (const w of W) { if ([8, 9, 10, 11].includes(w.i) || w.L < 1) continue; k.at(w); const { step, edges, mids } = k.bays(5), two = (i) => w.L > 9 && w.i !== 15 && (i + w.i) % 3 === 1;
        k.face([[-k.h, 0, 0], [k.h, 0, 0], [k.h, H, 0], [-k.h, H, 0]], [0, 0, 1], grey); top(grey);
        mids.forEach((m, i) => { const a = edges[i], b = edges[i + 1], c = two(i), o = c ? 0.3 : 0; if (c) { k.box(a, b, 0, 3.1, 0, 0.3, coral); k.box(a, b, 3.1, H + 0.3, 0, 0.3, cream); for (const y of [4.42, 5.92]) ledge(a + 0.1, b - 0.1, y, white, 0.55); }
          const n = Math.max(1, Math.round(step / 2.3)); for (let f = 0; f < 4; f++) for (let j = 0; j < n; j++) { const s = a + step * (j + 0.5) / n; pane(s, f * F + 0.5, 0.62, 0.72, 2, { o: o + 0.025, surround: null, sill: null }); k.box(s - 0.4, s + 0.4, f * F + 1.25, f * F + 1.31, o, o + 0.22, c ? white : '#b6aea3'); } }); }
      // ---- the long wing on the right of the court (wall 9), its corner, and the grey block beyond it (wall 8)
      const wing = (w) => { k.at(w); k.face([[-k.h, 0, 0], [k.h, 0, 0], [k.h, 3.15, 0], [-k.h, 3.15, 0]], [0, 0, 1], coral); k.face([[-k.h, 3.15, 0], [k.h, 3.15, 0], [k.h, H, 0], [-k.h, H, 0]], [0, 0, 1], cream); };
      wing(W[9]); top(cream); for (const y of [3.35, 4.85]) { for (const [s, w] of [[-2.9, 0.34], [-2.1, 0.34], [-1.25, 0.36], [0.05, 0.62]]) pane(s, y + 0.25, w, 0.66, w > 0.5 ? 2 : 1, { surround: null }); ledge(-k.h, 0.6, y + 1.07, white, 0.3); open(1.5, 3, y + 0.1); awning(1.35, 3.15, y + 1.02); }
      wing(W[8]); k.box(-k.h, -k.h + 2.3, H - 0.35, H + 0.26, 0, 0.2, cream); for (const y of [3.35, 4.85]) { open(-k.h + 0.35, -k.h + 1.75, y + 0.1); awning(-k.h + 0.2, -k.h + 1.9, y + 1.02); }
      pane(-k.h + 0.55, 2.35, 0.34, 0.36, 1, { glass: '#4d93b5', surround: [white, 0.05, 0.04] }); pane(-k.h + 1.5, 0.95, 0.3, 0.95, 1, { glass: '#4d93b5', surround: [white, 0.05, 0.04] });
      k.box(-k.h + 2.3, 1.4, 0, H + 0.62, 0, 0.95, grey); k.box(-k.h + 2.3, 1.4, H + 0.62, H + 0.72, 0, 1, '#b3aba0'); k.small(() => { for (const y of [1.55, 3.05, 4.55, 6.05]) k.box(-k.h + 2.31, 1.39, y, y + 0.025, 0.95, 0.962, dark); });
      for (const s of [-4.9, -2.7, -0.3]) for (let f = 0; f < 4; f++) if (f || s < -4) pane(s, f * F + 0.5, 0.6, 0.72, 2, { o: 0.975, surround: null }); for (const s of [-4.9, -2.7, -0.3]) for (let f = 0; f < 4; f++) if (f || s < -4) { for (const d of [-0.34, 0.34]) k.box(s + d - 0.03, s + d + 0.03, f * F + 0.46, f * F + 1.26, 0.95, 1.03, white); k.box(s - 0.4, s + 0.4, f * F + 1.24, f * F + 1.3, 0.95, 1.14, white); k.box(s - 0.4, s + 0.4, f * F + 0.43, f * F + 0.49, 0.95, 1.05, white); }
      k.box(-1.6, 0.9, 0.03, 1.5, 0.95, 0.97, '#3b3834'); k.box(-0.42, -0.22, 0, 1.5, 0.95, 1.12, '#b3aba0'); k.box(-1.75, 1.05, 1.5, 1.6, 0.95, 1.3, '#b3aba0');
      k.box(1.4, k.h, H - 0.35, H + 0.26, 0, 0.2, cream); for (const y of [4.42, 5.92]) ledge(1.5, k.h, y, white, 0.3); for (let f = 0; f < 4; f++) for (const s of [2.5, 4.1, 5.7, 7.2]) pane(s, f * F + 0.45, 0.66, 0.74, 2);
      // ---- the entrance block: cream floors and yellow top (wall 11), then coral, yellow tower and grey link (wall 10)
      k.at(W[11]); const c = k.h; k.face([[-c, 0, 0], [c, 0, 0], [c, 6, 0], [-c, 6, 0]], [0, 0, 1], cream); k.box(-c, c, 6, H + 0.3, 0, 0.24, yellow); k.box(0.36, 0.66, 0, 6, 0, 0.3, cream); k.box(0.35, 0.67, 6, H + 0.34, 0, 0.34, yellow);
      for (const y of [3, 4.5, 6]) { ledge(-c, 0.36, y - 0.02, cream, 0.3); ledge(0.66, c, y - 0.02, cream, 0.3); } k.box(0.66, c, 1.9, 2.95, 0, 0.02, '#efe0c0');
      for (let f = 1; f < 4; f++) { for (const s of [-2, -0.55]) k.window(s, f * F + 0.78, 1.05, 0.5, { ...lit, frame: '#d9dcd2', nx: 4 }); k.window(1.95, f * F + 0.5, 1.2, 0.86, { ...lit, nx: 2, glass: '#3c4450', surround: ['#5a5d5c', 0.05, 0.04] }); } for (const s of [-2, -0.55]) k.window(s, 0.5, 1.05, 0.72, { ...lit, frame: '#d9dcd2', nx: 4 });
      k.at(W[10]); const e = k.h; k.face([[-0.1, 0, 0], [e, 0, 0], [e, H, 0], [-0.1, H, 0]], [0, 0, 1], grey); k.box(-0.1, e, H - 0.35, H + 0.26, 0, 0.2, grey); k.box(-e, -1.6, 0, 6, 0, 0.1, coral); k.box(-e, -1.6, 6, H + 0.3, 0, 0.24, yellow);
      k.box(-1.6, -0.1, 0, 7.8, 0, 0.3, yellow); k.box(-1.6, -0.1, H, 7.8, -2, 0, yellow); for (let f = 1; f < 4; f++) k.window(-0.9, f * F + 0.55, 0.6, 0.62, { ...lit, nx: 2, o: 0.325, surround: null }); for (let f = 1; f < 4; f++) { k.box(-1.28, -0.52, f * F + 0.46, f * F + 0.53, 0.3, 0.4, yellow); k.box(-1.28, -0.52, f * F + 1.2, f * F + 1.27, 0.3, 0.42, yellow); }
      for (let f = 0; f < 4; f++) { pane(0.5, f * F + 0.6, 0.62, 0.5, 2, { surround: null }); ledge(0.1, 0.95, f * F + 1.2, white, 0.2); }
      // the real sign: a white square in a red line, dark letters with a red N, and a little red pattern of cubes over them
      const S = -2.3; k.box(S - 0.67, S + 0.67, 4.62, 5.94, 0.1, 0.17, '#c8402f'); k.box(S - 0.63, S + 0.63, 4.66, 5.9, 0.17, 0.19, '#f4f5f6');
      k.letters('ce', S - 0.27, 5.15, 1.2, 0.3, 0.2, '#2b2d33'); k.letters('N', S - 0.03, 5.15, 1.2, 0.3, 0.204, '#d0392c'); k.letters('SE', S + 0.23, 5.15, 1.2, 0.3, 0.208, '#2b2d33');
      for (const [x, y, q] of [[0.1, 5.38, 0.07], [0.2, 5.42, 0.07], [0.3, 5.38, 0.07], [0.15, 5.48, 0.06], [0.25, 5.49, 0.06], [0.2, 5.56, 0.05]]) k.face([[S + x, y - q * 0.6, 0.2], [S + x + q * 0.6, y, 0.2], [S + x, y + q * 0.6, 0.2], [S + x - q * 0.6, y, 0.2]], [0, 0, 1], '#d0392c');
      // the parts from here on stand out in the court
      // ---- the way in: three dark steps, glass doors under a solid roof, a dark board, a planter; the canopy of white beams runs on to both sides
      const Y = 2.02, D = 2.75; k.cube(-5.6, -1.7, 0, 0.1, 0.1, D + 0.25, '#8b8a86'); k.cube(-5.5, -1.7, 0.1, 0.19, 0.1, D, '#a5a39d'); k.cube(-5.4, -1.7, 0.19, 0.28, 0.1, D - 0.25, '#bdbab2', 'slabs');
      k.cube(-5.6, -1.7, Y - 0.02, Y + 0.2, 0.24, D + 0.1, white); k.cube(-5.45, -1.85, 1.86, Y - 0.02, 0.3, D - 0.2, '#e9ebdd'); k.cube(-5.35, -1.75, 0.28, 1.9, 0.3, 0.4, '#eceada'); k.cube(-5.45, -5.3, 0.28, 1.9, 0.3, 1.3, cream); k.cube(-1.85, -1.7, 0.28, 1.9, 0.3, 1.3, yellow);
      k.window(-4.1, 0.3, 1.7, 1.25, { ...lit, frame: '#2a2c2e', nx: 4, glass: '#26302f', o: 0.425 }); k.window(-2.45, 0.7, 0.75, 0.82, { ...lit, frame: '#2a2c2e', nx: 1, glass: '#26302f', o: 0.425 }); k.cube(-2.72, -2.18, 0.28, 1.02, 1.1, 1.15, '#2c2d30'); k.letters('CENSE', -2.45, 0.86, 0.42, 0.1, 1.16, '#e8e8e4');
      airy(k, () => {
      const beam = [[-9.2, 1.9], [-7.9, 2.9], [-5.9, D], [-1.6, D], [-0.4, D + 0.15], [2.2, D + 0.15]]; for (let i = 0; i < beam.length - 1; i++) { const [a, o] = beam[i], [b, q] = beam[i + 1]; k.bar([a, Y + 0.09, o], [b, Y + 0.09, q], 0.16, 0.24, white); }
      for (const [a, b] of [[-8.6, -5.7], [-1.5, 2.1]]) { k.bar([a, Y + 0.08, 0.7], [b, Y + 0.08, 0.7], 0.12, 0.2, white); for (let s = a; s <= b; s += 0.42) k.cube(s, s + 0.07, Y + 0.02, Y + 0.16, 0.35, 2.8, '#e4e6da'); }
      for (const s of [-7.7, -5.6, -3.9, -0.9, 1.7]) k.cube(s - 0.1, s + 0.1, 0, Y, D - 0.18, D + 0.02, white);
      k.cube(-5.7, -4.75, 0, 0.3, D + 0.35, D + 0.75, '#a4503c'); k.small(() => { for (let i = 0; i < 4; i++) k.cyl(-5.55 + i * 0.22, D + 0.55, 0.25, 0.62 + (i % 2) * 0.1, 0.2, 0.12, i % 2 ? '#5f8f3c' : '#4f7f35', 6); });
      palm(k, -0.9, 0.95, 3.9, 6); palm(k, 0.5, 1, 3.1, 5); palm(k, -8.1, 1.3, 3.6, 5); palm(k, -9, 0.9, 2.8, 4);
      k.cube(-7.2, 1.9, 0, 0.03, D + 0.25, 6.6, '#cfb592', 'slabs');
      // ---- the cycle shelter beside the drive: curved cream cloth over white ribs, in four pieces, each a little higher than the last
      const was = k.w; k.w = stand(k, [-5.5, -418.05], [0.814, -0.581]); const N = 7, arch = (i, lift) => { const t = i / N; return [1.42 + lift + Math.sin(t * 2.6 + 0.35) * 0.38 - t * 0.1, -0.95 + t * 1.9]; };
      for (let b = 0; b < 4; b++) { const a = b * 1.75, e = a + 1.72, lift = b * 0.09; k.cloth([a, (a + e) / 2, e].map((s) => Array.from({ length: N + 1 }, (_, i) => [s, ...arch(i, lift)])), '#f6eed8');
        for (const s of [a + 0.06, e - 0.06]) { k.bar([s, 0, -0.9], [s, arch(0, lift)[0], -0.93], 0.05, 0.05, white); k.bar([s, 0, 0.86], [s, arch(N, lift)[0], 0.93], 0.05, 0.05, white); } k.small(() => { for (const s of [a, (a + e) / 2, e]) for (let i = 0; i < N; i++) k.bar([s, arch(i, lift)[0] + 0.015, arch(i, lift)[1]], [s, arch(i + 1, lift)[0] + 0.015, arch(i + 1, lift)[1]], 0.035, 0.035, '#f6f5ee'); }); }
      k.bar([7.35, 0, 0.75], [7.1, 2.25, 0.5], 0.09, 0.09, white); k.bar([7.1, 2.25, 0.5], [5.4, 2.05, 0], 0.04, 0.04, white); k.bar([7.1, 0.1, 0.75], [7.6, 0.1, 0.75], 0.4, 0.2, '#a4503c');
      k.small(() => { for (let i = 0; i < 12; i++) cycle(k, 0.3 + i * 0.57, 0.25 + (i * 3 % 4) * 0.05, ['#2d4f7c', '#8f2f2a', '#3b3d40', '#2f6b4b', '#4a4c50'][i * 3 % 5]); for (const o of [-0.2, 0.2]) k.bar([6.72, 0, 1.15 + o], [6.72, 0.6, 1.15 + o], 0.03, 0.03, '#b9bcbe'); });
      k.bar([6.72, 0.68, 0.83], [6.72, 0.68, 1.47], 0.03, 0.28, '#27467f'); k.w = stand(k, [-8.48, -424.2], [-0.581, -0.814]); k.letters('BICYCLE', 0, 0.73, 0.52, 0.11, 0.02, '#eef1f6');   // the blue board at its end
      k.w = was; });
    },
  },

  // the hall beside the CeNSE drive: pale green-cream, its long front leaning out over the garden, with three rows of six big blue panes set
  // deep in a grid. Below them the wall is plain, with a red-brown hedge at its foot and a bright green one along the drive
  'CeNSE Seminar Hall': {
    door: 1.6, walk: true, plants: () => [[-3.9, 1.7, 0.3], [-2.2, 1.6, 0.34]], posts: HEDGE(0.7).map(([s, o]) => [s, o, 0.28]),
    build(k) {
      const wall = '#e6f3cc', edge = '#f4f7e4', H = 5.34, lean = (y) => 0.1 + 0.19 * y, L = k.h, foot = 1.3, rowH = 1.08, gap = 0.22, n = 6, w = 1.28, post = 0.27, left = -L + 0.5;
      const band = (a, b, y0, y1, c = wall) => k.prism(a, b, [[0, y0], [lean(y0), y0], [lean(y1), y1], [0, y1]], c);
      k.skin('plaster', wall); k.at(k.front); const dr = 1.6;
      band(-L, dr - 0.5, 0, foot); band(dr + 0.5, L, 0, foot); band(dr - 0.5, dr + 0.5, 1.12, foot); k.window(dr, 0.06, 1, 1.06, { frame: '#39423f', nx: 2, glass: '#24403c' });
      for (let r = 0; r < 3; r++) { const y = foot + r * (rowH + gap), t = y + rowH; band(-L, L, t, r < 2 ? t + gap : H); band(-L, left, y, t); band(left + n * (w + post) - post, L, y, t);
        for (let i = 0; i < n; i++) { const a = left + i * (w + post), b = a + w, o = (v) => lean(v) - 0.26; if (i < n - 1) band(b, b + post, y, t);
          k.face([[a, y, o(y)], [b, y, o(y)], [b, t, o(t)], [a, t, o(t)]], [0, -0.19, 1], ['#27443f', '#2f5a5c', '#3c9fce'][r], 'glass', k.room(a, y + 0.3));
          k.small(() => { const q = 0.02, z = y + rowH * 0.72; for (const s of [a + w * 0.36, a + w * 0.72]) k.bar([s, y, o(y) + q], [s, t, o(t) + q], 0.022, 0.022, '#27343a'); k.bar([a, z, o(z) + q], [b, z, o(z) + q], 0.022, 0.022, '#27343a'); }); } }
      band(-L - 0.04, L + 0.04, H, H + 0.07, edge);
      // the other sides: the same pale wall with fewer, flatter windows
      k.around((q) => { if (k.isFront) return; k.box(-k.h, k.h, 4.66, 5.34, 0, 0.19, wall); const { mids } = k.bays(2.4); for (const s of mids) for (let r = 0; r < 3; r++) k.window(s, 1.24 + r * 1.12, 1.28, 0.94, { frame: '#27343a', nx: 3, fw: 0.03, glass: ['#27443f', '#2f5a5c', '#3c8fb5'][r], surround: [wall, 0.16, 0.12] }); });
      // hedges, and a lamp: a white globe on a green pole
      k.at(k.front); hedge(k, -L + 0.2, dr - 0.8, 0.8, 0.5, 0.48, '#9a574c', '#7d4741'); hedge(k, dr + 0.8, L - 0.3, 0.8, 0.5, 0.48, '#9a574c', '#7d4741'); k.box(dr - 0.5, dr + 0.5, 0, 0.035, 0.1, (k.door.to || 3.2) + 0.1, '#c2b8a4', 'slabs');
      for (const [x, z, ax, az, long] of DRIVE) { k.w = stand(k, [x, z], [ax, az]); hedge(k, -long / 2, long / 2, 0, 0.44, 0.38, '#a9b84a', '#8aa040', ['#a9b84a', '#bcc45a', '#8aa040', '#9db046', '#7d9a3c']); } k.at(k.front);
      const x = L - 0.25, o = 1.9; k.cyl(x, o, 0, 1.75, 0.045, 0.035, '#1f6b57', 8); k.cyl(x, o, 1.75, 1.87, 0.1, 0.2, '#f6f5ef', 10); k.cyl(x, o, 1.87, 1.98, 0.2, 0.17, '#f6f5ef', 10); k.cyl(x, o, 1.98, 2.06, 0.17, 0.04, '#f6f5ef', 10);
    },
  },
  'bldg (sat) -65,-286': NOTHING, 'bldg (sat) -61,-267': NOTHING,
};
