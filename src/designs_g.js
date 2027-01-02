// The older stone hostels: Mrigasira, Krithika, Rohini, Ashwini, Bharani. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.

// ---------------------------------------------------------------- helpers
// the walls of any outline [[s, o], ...] (measured on the front wall), made like the kit's own, so k.at(wall) works on them too.
// Krithika needs it: its tall part has another outline than the map's, because the front wing is only one floor high
function wallsOf(k, outline) {
  k.at(k.front); const was = k.raw; k.raw = true; const P = outline.map(([s, o]) => { const p = k.P(s, 0, o); return [p[0], p[2]]; }); k.raw = was;
  const N = P.length, e8 = (v) => Math.round(v * 127) & 255; let A = 0; P.forEach(([x, z], i) => { const [p, q] = P[(i + 1) % N]; A += x * q - p * z; });
  const norm = P.map((a, i) => { const c = P[(i + 1) % N], L = Math.hypot(c[0] - a[0], c[1] - a[1]), g = Math.sign(A) || 1; return [(c[1] - a[1]) / L * g, -(c[0] - a[0]) / L * g]; });
  return P.map((a, i) => {
    const c = P[(i + 1) % N], n = norm[i], r = [n[1], -n[0]], L = Math.hypot(c[0] - a[0], c[1] - a[1]), toC = r[0] * (c[0] - a[0]) + r[1] * (c[1] - a[1]) > 0, next = norm[(i + 1) % N], last = norm[(i - 1 + N) % N];
    const turn = (m) => Math.max(-2, Math.min(2, (m[0] * r[0] + m[1] * r[1]) / Math.max(0.25, 1 + m[0] * n[0] + m[1] * n[1])));
    const look = Math.round(Math.atan2(n[0], n[1]) / Math.PI * 120), way = (s, y, o) => e8(r[0] * s + n[0] * o) | e8(y) << 8 | e8(r[1] * s + n[1] * o) << 16 | (look & 255) << 24;
    return { i, L, h: L / 2, m: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], n, r, look, N: { front: way(0, 0, 1), back: way(0, 0, -1), up: way(0, 1, 0), down: way(0, -1, 0), left: way(-1, 0, 0), right: way(1, 0, 0) }, right: turn(toC ? next : last), left: -turn(toC ? last : next) };
  });
}
// a flat top at height y over all these walls, `inset` in from them
function cap(k, walls, y, inset, color, kind) {
  const f = k.front, pts = walls.map((w) => { k.at(w); const p = k.P(w.h, y, -inset), x = p[0] - f.m[0], z = p[2] - f.m[1]; return [x * f.r[0] + z * f.r[1], x * f.n[0] + z * f.n[1]]; });
  k.at(f); const was = k.raw; k.raw = true; k.slab(pts, y - 0.03, y, color, kind); k.raw = was;
}
// a tiled roof: its edge stands `out` from the walls at height y, the tiles climb `rise` while they go `inset` in, then a flat top
function tiled(k, walls, y, out, inset, rise, tile, edge, flat, kind = 'slabs', ends = true) {
  for (const w of walls) { k.at(w); k.box(-k.h, k.h, y - 0.1, y, 0, out, edge); k.box(-k.h, k.h, y, y + 0.08, 0, out + 0.05, tile); k.face([[-k.h, y + 0.08, out + 0.05], [k.h, y + 0.08, out + 0.05], [k.h, y + rise, -inset], [-k.h, y + rise, -inset]], [0, inset + out, rise], tile, 'tiles');
    // the open ends of the curved tiles: a row of small dark hollows along the edge
    if (ends) k.small(() => { const o = out + 0.062, a = -k.h - w.left * o, n = Math.round((k.h + w.right * o - a) / 0.14), was = k.raw; k.raw = true; for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * (k.h + w.right * o - a) / n; k.face([[s - 0.045, y + 0.004, o], [s + 0.045, y + 0.004, o], [s + 0.026, y + 0.055, o], [s - 0.026, y + 0.055, o]], [0, 0, 1], '#4e3d34'); } k.raw = was; }); }
  cap(k, walls, y + rise, inset, flat, kind);
}
// a small room on the roof (the stairs end there) with black plastic water tanks on it. s, o on the front wall, y = the roof
function tanks(k, s, o, y, color) {
  k.at(k.front); const was = k.raw; k.raw = true; k.cube(s - 1.3, s + 1.3, y, y + 1.05, o - 0.9, o + 0.9, color); k.cube(s - 1.42, s + 1.42, y + 1.05, y + 1.15, o - 1.02, o + 1.02, '#cfc6b3');
  for (const d of [-0.85, 0, 0.85]) { k.cyl(s + d, o, y + 1.15, y + 1.85, 0.36, 0.36, '#2a2d30', 9); k.cyl(s + d, o, y + 1.85, y + 1.98, 0.36, 0.16, '#2a2d30', 9); }
  k.raw = was;
}
// a parked cycle, its front wheel towards the wall: two thin rings, a few tubes, a saddle and a handlebar
function cycle(k, s, o, lean, color) {
  const r = 0.17, at = (x, y) => [s + y * lean, y, o + x], ring = (x) => { for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283, b = (i + 1) / 14 * 6.283, q = (t, g) => at(x + Math.cos(t) * g, r + Math.sin(t) * g), pts = [q(a, r), q(b, r), q(b, r - 0.022), q(a, r - 0.022)]; k.face(pts, [1, 0, 0], '#26282a'); k.face(pts, [-1, 0, 0], '#26282a'); } };
  ring(-0.27); ring(0.27); const tube = (a, b, c = color, t = 0.022) => k.bar(at(...a), at(...b), t, t, c);
  tube([-0.27, 0.17], [-0.17, 0.46]); tube([-0.18, 0.4], [0.1, 0.38]); tube([-0.19, 0.36], [0.03, 0.17]); tube([0.03, 0.17], [0.12, 0.46]); tube([0.27, 0.17], [0.1, 0.36]); tube([0.27, 0.17], [0.03, 0.17]);
  k.box(s + 0.46 * lean - 0.022, s + 0.46 * lean + 0.022, 0.465, 0.49, o + 0.06, o + 0.18, '#1f2022'); k.box(s + 0.48 * lean - 0.13, s + 0.48 * lean + 0.13, 0.47, 0.49, o - 0.19, o - 0.17, '#4a4d50');
}

// ---------------------------------------------------------------- the granite family, after the P Block frame
// One wall of it: rough-cut granite standing forward, and between the stone narrow upright strips. In a strip, from the ground up on
// every floor: a yellow panel, a cream box, a barred window, a thin stone lintel.
// cuts = the strips as [middle, width], open = [from, to]: a gap left for an entrance or a stair
const YELLOW = '#f0d592', CREAM = '#f4e6c4';
function graniteWall(k, cuts, { stone, out = 0.26, open = null, skip = null, top = k.H } = {}) {
  const F = k.F, holes = cuts.map(([s, w]) => [s - w / 2, s + w / 2]); if (open) holes.push(open); holes.sort((a, b) => a[0] - b[0]);
  let a = -k.h; for (const [x, z] of [...holes, [k.h, k.h]]) { if (x - a > 0.02) { k.box(a, x, 0, top - 0.16, 0, out, stone, 'ashlar'); k.box(a, x, 0, 0.14, 0, out + 0.07, '#ad9e82'); } a = z; }
  for (const [x, z] of open ? [[-k.h, open[0]], [open[1], k.h]] : [[-k.h, k.h]]) { k.face([[x, 0, 0], [z, 0, 0], [z, top, 0], [x, top, 0]], [0, 0, 1], YELLOW); k.box(x, z, top - 0.3, top - 0.08, 0, out + 0.05, CREAM); }
  for (const [s, w] of cuts) for (let f = 0; f < k.floors; f++) { const y = f * F, a = s - w / 2, b = s + w / 2; if (skip && skip(s, f)) continue;
    k.box(a, b, y + 0.32, y + 0.52, 0, out - 0.04, CREAM); if (!f) k.box(a, b, 0.22, 0.31, 0, 0.02, '#3a3128');
    bars(k, s, y + 0.53, w, 0.64); k.box(a - 0.03, b + 0.03, y + 1.18, y + 1.25, 0, out + 0.05, '#c9bda4'); }
}
// a window with iron bars across it: dark glass, a thin grey frame, five lying bars
function bars(k, s, y, w, h, o = 0.03, nx = 2) {
  k.window(s, y, w, h, { frame: '#8d8b84', nx, fw: 0.03, glass: '#3b454c', o });
  k.small(() => { for (let i = 1; i < 7; i++) k.face([[s - w / 2, y + h * i / 7 - 0.008, o + 0.05], [s + w / 2, y + h * i / 7 - 0.008, o + 0.05], [s + w / 2, y + h * i / 7 + 0.008, o + 0.05], [s - w / 2, y + h * i / 7 + 0.008, o + 0.05]], [0, 0, 1], '#55575a'); });
}
// strips spread evenly over a wall: about `want` apart, `w` wide; twin: two strips close together at each place
const spread = (k, want, w, twin = 0) => { const m = k.w.L < 1.6 ? [] : k.bays(want).mids; return twin ? m.flatMap((s) => [[s - twin / 2, w], [s + twin / 2, w]]) : m.map((s) => [s, w]); };
// grey streaks that the rain leaves on paint: [middle, width, length], hanging down from height y
const stains = (k, list, y, o, color = '#cfc8b0') => k.small(() => { for (const [s, w, l] of list) k.face([[s - w / 2, y, o], [s + w / 2, y, o], [s + w * 0.15, y - l, o], [s - w * 0.2, y - l * 0.9, o]], [0, 0, 1], color); });
// a tower of stone that stands forward with cut corners
const tower = (k, a, b, y, out, color) => k.slab([[a, 0], [a + 0.34, out], [b - 0.34, out], [b, 0]], 0, y, color, 'ashlar');

export const DESIGNS_G = {
  // Mrigasira: two long low floors under a sloping roof of pale old tiles. Cream uprights close together with square windows between them, a broad
  // band of buff stone between the floors, a brown foot. Over the entrance a long cream slab with the real dark blue board; under it brown
  // lattice of wavy strips on both sides of the glass doors. A paved path comes in between two granite posts with beams on top
  'Mrigasira (LM-Block)': {
    bare: true, walk: true, posts: [[-0.98, 1.72, 0.12], [0.98, 1.72, 0.12]],
    plants: () => [[-4.4, 0.8, 0.26], [-5.3, 0.85, 0.22], [4.5, 0.8, 0.24]],
    build(k) {
      const cream = '#ecdcb6', stone = '#e0cca0', foot = '#80584a', dark = '#2f2a26', E = 3.5, y1 = 1.3, y2 = 2.3, y3 = 3.06, top = 3.24;   // E: half the entrance, y1..y2: the stone band, y3: head of the upper windows
      k.around((w) => {
        const { step, edges, mids } = k.bays(0.94), hall = (s) => k.isFront && Math.abs(s) < E + 0.3, n = mids.length;
        k.face([[-k.h, 0, 0], [k.h, 0, 0], [k.h, k.H, 0], [-k.h, k.H, 0]], [0, 0, 1], cream);
        for (const [a, b] of [[0.3, y1 - 0.07], [y2 + 0.07, y3]]) k.face([[-k.h, a, 0.012], [k.h, a, 0.012], [k.h, b, 0.012], [-k.h, b, 0.012]], [0, 0, 1], '#c9b68f');   // in the shade behind the uprights
        k.box(-k.h, k.h, 0, 0.26, 0, 0.36, foot); k.box(-k.h, k.h, 0.26, 0.31, 0, 0.3, cream);
        k.box(-k.h, k.h, y1, y2, 0, 0.38, stone, 'ashlar'); k.box(-k.h, k.h, y1 - 0.07, y1, 0, 0.3, cream); k.box(-k.h, k.h, y2, y2 + 0.07, 0, 0.5, '#a8967f'); k.box(-k.h, k.h, y3, top - 0.1, 0, 0.34, cream);
        for (const s of edges) { k.post(s, 0.13, y2 + 0.07, y3, 0.32, cream); if (!hall(s)) k.post(s, 0.15, 0.31, y1 - 0.07, 0.27, cream); }
        mids.forEach((s, i) => {
          const W = step - 0.2, c = (i * 7 + w.i * 3) % 11;
          k.window(s, y2 + 0.09, W, y3 - y2 - 0.12, { frame: '#4a443d', nx: 2, fw: 0.035, glass: c === 4 || c === 9 ? '#171615' : '#56625f' });
          if (c === 4 || c === 9) k.small(() => { for (const [d, t, h] of [[-0.24, '#24242a', 0.4], [0.02, '#39435a', 0.3], [0.24, '#8b9093', 0.36]]) k.box(s + d - 0.1, s + d + 0.1, y3 - 0.1 - h, y3 - 0.1, 0.1, 0.13, t); });   // washing hung up to dry
          if (hall(s)) return;
          if (i % 3 === 2) k.window(s, 0.36, W - 0.1, 0.38, { frame: '#4a443d', nx: 1, fw: 0.035, glass: '#2c3330' });   // every third one is small and low
          else k.window(s, 0.33, W + 0.02, y1 - 0.44, { frame: '#5b564e', nx: 2, fw: 0.035, glass: '#454e50' });
        });
      });
      tiled(k, k.walls, top, 0.55, 1.75, 1.6, '#dccdb2', '#e2d3b0', '#cbbda3', 'tiles', false);
      for (const w of k.walls) { k.at(w); for (let i = 1; i < 7; i++) { const u = i / 7, o = 0.6 - 2.35 * u, y = top + 0.08 + 1.52 * u + 0.014; k.face([[-k.h, y, o], [k.h, y, o], [k.h, y + 0.03, o - 0.045], [-k.h, y + 0.03, o - 0.045]], [0, 2.35, 1.55], '#9b8e7b'); } } k.at(k.front);   // rows of tiles, lying one over the next
      // the entrance: dark inside, glass doors with a pale leaf in the middle, a notice board; lattice left and right
      k.box(-E, E, 0, 0.1, 0, 0.72, '#8d7f72', 'slabs'); k.box(-1.08, 1.08, 0.1, y1, 0, 0.03, dark); k.window(0.05, 0.11, 1.5, 1.12, { frame: '#c9c6bd', nx: 3, fw: 0.045, glass: '#4b524f', o: 0.045 });
      for (const [a, b, c] of [[-1.02, -0.78, '#d9d4c6'], [0.86, 1.0, '#a5564a']]) k.box(a, b, 0.72, 1.08, 0.03, 0.06, c);
      for (const d of [-1, 1]) {
        const a = d < 0 ? -E : 1.06, b = d < 0 ? -1.06 : E; k.box(a, b, 0.1, y1, 0, 0.56, '#3d2c24');
        const n = 22, p = (b - a) / n, m = 7, q = (y1 - 0.14) / m;   // n wavy strips; neighbours bend opposite ways, which leaves the eye-shaped holes
        for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const x = a + (i + 0.5) * p, g = (t) => x + ((i + t) % 2 ? 1 : -1) * p * 0.18, y = 0.12 + j * q, h = p * 0.36; k.face([[g(j) - h, y, 0.6], [g(j) + h, y, 0.6], [g(j + 1) + h, y + q, 0.6], [g(j + 1) - h, y + q, 0.6]], [0, 0, 1], i % 2 ? '#b8916c' : '#ab855f'); }
        k.box(d * E - 0.07, d * E + 0.07, 0, y1, 0, 0.66, cream); k.box(d * 1.08 - 0.05, d * 1.08 + 0.05, 0, y1, 0, 0.66, '#8a7a6a');
      }
      k.box(-E - 0.15, E + 0.15, y1, y1 + 0.24, 0, 1.06, '#f0dca9'); k.box(-E - 0.22, E + 0.22, y1 + 0.24, y1 + 0.33, 0, 1.0, '#a8967f');
      k.letters('MRIGASIRA', 0, y1 + 0.125, 1.3, 0.25, 1.072, '#f2f4f6', { bg: '#27395f' });
      // granite posts, a beam across them and short beams running back to the building
      const post = '#a59d90'; for (const d of [-0.98, 0.98]) { k.box(d - 0.09, d + 0.09, 0, 2.02, 1.63, 1.81, post, 'ashlar'); k.box(d - 0.06, d + 0.06, 2.02, 2.14, 0.38, 2.0, post); }
      k.box(-1.3, 1.3, 2.14, 2.24, 1.65, 1.79, post); for (let i = 0; i < 6; i++) k.box(-1.05 + i * 0.42 - 0.03, -1.05 + i * 0.42 + 0.03, 2.24, 2.32, 0.38, 1.95, post);
      // the path of big paving stones with a kerb, low granite benches beside it
      const e = Math.max(1.9, k.door.to - 0.05); k.box(-0.86, 0.86, 0, 0.08, 0.72, e, '#cdb4a4', 'slabs'); for (const d of [-0.9, 0.9]) k.box(d - 0.05, d + 0.05, 0, 0.115, 0.72, e, '#948777');
      for (const s of [-2.5, 2.6]) { k.box(s - 0.5, s + 0.5, 0.2, 0.28, 1.35, 1.7, '#aaa193'); for (const d of [-0.34, 0.34]) k.box(s + d - 0.09, s + d + 0.09, 0, 0.2, 1.4, 1.65, '#94795f'); }
    },
  },

  // Krithika: in front a wing only one floor high: brown-grey stone in long flat courses, small dark windows high up, and over it a deep white
  // band that stands far out on white posts, with a row of cycles in its shade. The entrance is at its left end, under a lower white slab with
  // the real blue board. Behind and beside it stands the tall part, pale stone with small windows
  'Krithika': {
    bare: true, door: -2, walk: true, posts: [[-0.72, 0.3, 0.12], [4.34, 0.3, 0.12]],
    build(k) {
      const white = '#eceeec', brown = ['#a2917e', '#988774', '#a79684'], pale = '#cfc3ad', F = k.F, H = k.H, D = 0.44, S = -1, B = -2.7;   // the road is only 0.6 from the outline here, so the white band ends at D, the stone wall of the wing stands back at S, the tall part begins at B
      // the tall part
      const T = wallsOf(k, [[5, -18.5], [5, -14.5], [-0.5, -14.5], [-4.5, -10], [-1, -5.5], [4, -5.5], [4, B], [-3.1, B], [-3.1, 0], [-4, 0], [-10, -5.5], [-10, -11], [-3.5, -18.5]]);
      for (const w of T) { k.at(w); const { mids } = k.bays(2);
        for (let j = 0; j < 30; j++) { const y = j * H / 30, z = y + H / 30; k.face([[-k.h, y, 0], [k.h, y, 0], [k.h, z, 0], [-k.h, z, 0]], [0, 0, 1], ['#d2c6b0', '#c8bba4', '#cdc0aa'][(j * 2 + (j >> 2)) % 3]); k.small(() => k.face([[-k.h, y, 0.012], [k.h, y, 0.012], [k.h, y + 0.014, 0.012], [-k.h, y + 0.014, 0.012]], [0, 0, 1], '#a99b85')); }   // long flat courses
        k.box(-k.h, k.h, 0, 0.3, 0, 0.06, '#a3927f', 'ashlar'); k.box(-k.h, k.h, H - 0.34, H + 0.16, 0, 0.14, white); k.box(-k.h, k.h, H - 0.3, H + 0.16, -0.14, -0.01, white);
        for (let f = 1; f < k.floors; f++) k.box(-k.h, k.h, f * F - 0.06, f * F + 0.03, 0, 0.05, '#bcae97');
        if (w.L > 2) for (const s of mids) for (let f = 0; f < k.floors; f++) { if (f === 0 && (w.i === 6 || w.i === 7)) continue;
          const y = f * F + 0.5; k.window(s, y, 0.86, 0.66, { frame: '#5c5a56', nx: 3, fw: 0.03, glass: '#36404a', sill: '#d9d2c2' }); k.box(s - 0.55, s + 0.55, y + 0.72, y + 0.79, 0, 0.3, '#dcd8cd'); }
        if (w.L > 5) k.small(() => { const s = mids[0] + 1; k.box(s - 0.03, s + 0.03, 0.1, H - 0.3, 0.02, 0.09, '#c9c4b8'); });
      }
      cap(k, T, H + 0.02, 0.1, '#a68675', 'slabs'); tanks(k, -6.2, -8, H + 0.02, '#d9d0bd');
      k.at(k.front);
      // the low wing, course by course: every course a little further out or in than the next, so the light draws the lines
      const L = -0.9, R = 4, top = 1.74, n = 14, c = top / n, hole = [0.86, 1.3], win = [[0.35, 1.0], [1.5, 1.0], [2.85, 1.0]];
      k.cube(L, R, 0, top, B, S, '#6b5d50'); k.cube(-3.1, L, 0, top, B, -1.9, '#4a423a');
      const course = (a, b, j, o) => k.cube(a, b, j * c, (j + 1) * c - 0.012, o, o + 0.04 + (j % 2) * 0.018, brown[j % 3]);
      for (let j = 0; j < n; j++) { const mid = j * c + c / 2, cut = mid > hole[0] && mid < hole[1]; let a = L; if (cut) for (const [s, w] of win) { course(a, s - w / 2, j, S); a = s + w / 2; } course(a, R + 0.04, j, S); k.cube(R, R + 0.04 + (j % 2) * 0.018, j * c, (j + 1) * c - 0.012, B, S, brown[j % 3]); }
      for (const [s, w] of win) k.window(s, hole[0] - 0.01, w, hole[1] - hole[0] + 0.05, { frame: '#3b3d40', nx: 4, fw: 0.035, glass: '#4a545c', o: S + 0.02 });
      // the deep white band: it stands out over the cycles and round the right end, beams under it, two white posts
      k.terrace(L - 0.1, R + 0.5, B, D, top, { lip: 0.62, w: 0.13, edge: white, floor: '#c5c3bb' });
      k.small(() => { for (const [a, b, h] of [[-0.6, 0.3, 0.05], [0.9, 1.3, 0.1], [1.3, 2.2, 0.04], [2.9, 3.2, 0.13], [3.2, 4.3, 0.05]]) k.cube(a, b, top + 0.62 - h, top + 0.622, D, D + 0.012, '#cdc8bd'); });   // rain stains along its upper edge
      for (const s of [-0.72, 1.8, 4.34]) k.cube(s - 0.08, s + 0.08, top - 0.16, top - 0.02, S, D - 0.02, '#d8dad6'); for (const s of [-0.72, 4.34]) k.cube(s - 0.1, s + 0.1, 0, top - 0.02, D - 0.24, D - 0.04, white);
      // the entrance: a dark recess with doors, a lower slab with a round end over it, the board on its edge
      const Y = 1.3, lid = [[-0.95, -1.9], [-0.95, 0.44], [-2.6, 0.42], [-3.3, 0.32], [-3.8, 0.18], [-4.02, 0], [-3.1, 0], [-3.1, -1.9]]; const raw = k.raw; k.raw = true; k.slab(lid, Y, Y + 0.25, white); k.raw = raw; k.cube(-3.1, L, top - 0.1, top + 0.16, -2.68, -0.02, white);
      k.cube(-3.1, -1, 0, 0.09, -1.9, 0.42, '#a8a196', 'slabs'); k.cube(-3.1, -2.5, 0.09, Y, -1.1, -1, brown[0], 'ashlar');
      k.cube(-1.28, L, 0, top, -1.9, -0.94, '#8f806f', 'ashlar'); 
      const was = k.raw; k.raw = true; k.face([[-2.9, 0.1, -1.88], [-1.3, 0.1, -1.88], [-1.3, 1.25, -1.88], [-2.9, 1.25, -1.88]], [0, 0, 1], '#3f4a4c', 'glass', 0.2); k.raw = was;
      k.small(() => { for (let i = 0; i < 4; i++) k.cube(-2.9 + i * 0.52, -2.84 + i * 0.52, 0.1, 1.25, -1.87, -1.83, '#5a3c2e'); k.cube(-2.9, -1.3, 1.2, 1.26, -1.87, -1.83, '#5a3c2e'); });
      for (const [a, y, c] of [[-1.24, 0.7, '#e4e0d4'], [-1.1, 0.86, '#ece9df']]) k.cube(a, a + 0.12, y, y + 0.2, -0.94, -0.925, c);
      k.letters('KRITHIKA', -1.55, Y + 0.125, 1, 0.24, 0.455, '#eef1f5', { bg: '#35507f' });
      // ground: a strip of old concrete with a stone kerb, and the cycles
      k.cube(-0.95, R + 0.5, 0, 0.075, S, D, '#a59a8b', 'slabs'); k.cube(-0.95, R + 0.5, 0, 0.11, D, D + 0.1, '#8f8372', 'ashlar');
      k.small(() => { const tint = ['#3a3d42', '#c8c9c8', '#2f4a6e', '#b3322c', '#4a4d50', '#d7d6d0', '#25282c', '#5a7a4a', '#9ba0a3', '#37393d', '#34548a', '#3f4246']; for (let i = 0; i < 12; i++) cycle(k, -0.35 + i * 0.37, -0.48 + (i * 5 % 3) * 0.05, (i * 7 % 5 - 2) * 0.09, tint[i]); });
    },
  },

  // Rohini: the granite family round a deep forecourt. Strips in twos, balconies with low cream walls over the forecourt, and a low white porch on
  // square posts like the one of Krithika next door. No photo of it is known, so the layout is a guess in the style of its neighbours
  'Rohini (LR-Block)': {
    bare: true, posts: [[-1.9, 1.5, 0.12], [1.9, 1.5, 0.12]],
    plants: () => [[-3, 0.8, 0.34], [-3.8, 0.85, 0.3], [3, 0.8, 0.32], [3.8, 0.85, 0.36], [-4.6, 0.8, 0.28], [4.6, 0.8, 0.3]],
    build(k) {
      const stone = '#d3c09a', H = k.H, F = k.F, white = '#e6e4da', court = (w) => w.i === 4 || w.i === 6;
      k.around((w) => {
        if (k.isFront) { graniteWall(k, [[-4.75, 0.66], [-3.85, 0.66], [-1.5, 0.66], [-0.6, 0.66], [0.6, 0.66], [1.5, 0.66], [3.85, 0.66], [4.75, 0.66]], { stone, skip: (s, f) => !f && Math.abs(s) < 2 }); return; }
        graniteWall(k, spread(k, w.L > 20 ? 3.5 : 2.9, 0.66, 0.9), { stone });
      });
      // balconies: over the forecourt, and one on the end wall towards the road
      k.around((w) => { const at = k.isFront ? [-4.3, 4.3] : court(w) ? k.bays(2.9).mids : w.i === 7 ? k.bays(2.9).mids.slice(0, 1) : [];
        for (const s of at) for (let f = 1; f < k.floors; f++) { const y = f * F; k.box(s - 1.02, s + 1.02, y - 0.02, y + 0.1, 0.26, 0.95, white); k.box(s - 1.02, s + 1.02, y + 0.1, y + 0.5, 0.86, 0.95, CREAM); for (const d of [-0.975, 0.975]) k.box(s + d - 0.045, s + d + 0.045, y + 0.1, y + 0.5, 0.26, 0.86, CREAM); k.box(s - 1.05, s + 1.05, y + 0.5, y + 0.55, 0.83, 0.98, '#c9bda4'); k.box(s - 0.77, s - 0.13, y + 0.1, y + 1.17, 0, 0.1, '#6b4a38'); k.box(s - 0.7, s - 0.2, y + 0.6, y + 1.08, 0.1, 0.112, '#82604a'); } });   // behind each: a brown door
      tiled(k, k.walls, H, 0.5, 1.35, 1.2, '#b07a64', CREAM, '#a98d7d'); tanks(k, 3.6, -5.5, H + 1.2, '#dccfae'); tanks(k, -5, -9, H + 1.2, '#dccfae');
      // the porch
      k.box(-2.2, 2.2, 1.34, 1.84, 0.26, 1.7, white); k.box(-2.28, 2.28, 1.84, 1.92, 0.26, 1.78, '#c9c2b2'); for (const s of [-1.9, 1.9]) k.box(s - 0.11, s + 0.11, 0, 1.34, 1.36, 1.58, white); k.box(-2.2, 2.2, 0, 0.09, 0.26, 1.85, '#aaa295', 'slabs');
      stains(k, [[-2.0, 0.1, 0.3], [-1.5, 0.3, 0.09], [-0.9, 0.08, 0.2], [0.1, 0.4, 0.07], [0.95, 0.07, 0.26], [1.55, 0.2, 0.1], [2.05, 0.08, 0.36]], 1.84, 1.712, '#cfcbc0');
      k.box(-2.05, 2.05, 0.09, 1.34, 0.262, 0.3, '#a2917e', 'ashlar'); k.box(-1.15, 1.15, 0.09, 1.3, 0.3, 0.32, '#2c2723'); k.window(0, 0.1, 2, 1.14, { frame: '#5f4031', nx: 4, ny: 2, fw: 0.05, glass: '#3a4340', o: 0.335 });
    },
  },

  // Ashwini: the longest of the granite family, laid out like P Block: stone towers with cut corners, strips between them, and in the middle a
  // tall cream bay with wide windows over a heavy stone lintel, a dark way in and a ramp with a rail. No photo of it is known
  'Ashwini': {
    bare: true, walk: true, posts: [[-1.32, 0.8, 0.14], [1.32, 0.8, 0.14]],
    plants: () => [[-2.5, 0.75, 0.28], [2.5, 0.75, 0.3], [3.3, 0.8, 0.26], [-4, 0.72, 0.24], [6.9, 0.85, 0.28]],
    build(k) {
      const stone = '#d8c8a2', H = k.H, F = k.F, C = 1.2, pale = '#f0e3bf';
      k.around(() => {
        if (!k.isFront) { graniteWall(k, k.w.L < 2 ? [] : [[-k.w.L / 2 * 0.42, 0.62], [k.w.L / 2 * 0.42, 0.62]], { stone }); return; }
        graniteWall(k, [-1, 1].flatMap((d) => [[d * 2.2, 0.72], [d * 3.55, 0.72], [d * 4.5, 0.92], [d * 7.15, 0.72], [d * 8.1, 0.92]]), { stone, open: [-C, C] });
        for (const d of [-1, 1]) tower(k, d < 0 ? -6.6 : 5.0, d < 0 ? -5.0 : 6.6, H - 0.08, 0.62, stone);
      });
      tiled(k, k.walls, H, 0.52, 1.0, 1.05, '#a8937f', CREAM, '#b5aa98'); tanks(k, 5.4, -5, H + 1.05, '#e0d6bd');
      // the middle bay: two fins, windows across, yellow below each, a deep hood; it is higher than the eaves
      for (const d of [-1, 1]) k.box(d * 1.32 - 0.13, d * 1.32 + 0.13, 0, H + 0.34, 0, 0.72, pale); k.box(-1.45, 1.45, H - 0.14, H + 0.34, 0, 0.72, pale); k.box(-1.55, 1.55, H + 0.34, H + 0.42, 0, 0.82, '#c9bda4'); k.cube(-1.4, 1.4, H - 0.1, H + 0.34, -1.1, 0, pale);
      stains(k, [[-1.39, 0.08, 1.3], [-1.26, 0.05, 0.7], [-0.7, 0.1, 0.16], [0.25, 0.16, 0.12], [0.8, 0.07, 0.2], [1.24, 0.06, 0.9], [1.34, 0.07, 1.7], [1.42, 0.04, 1.1]], H + 0.34, 0.732);
      k.face([[-C, F, 0], [C, F, 0], [C, H, 0], [-C, H, 0]], [0, 0, 1], YELLOW);
      for (let f = 1; f < k.floors; f++) { k.box(-C + 0.01, C - 0.01, f * F + 0.06, f * F + 0.5, 0, 0.42, YELLOW); k.window(0, f * F + 0.52, 2 * C - 0.1, 0.7, { frame: '#77736a', nx: 4, ny: 2, fw: 0.035, glass: '#46525a', o: 0.2 }); if (f < k.floors - 1) k.box(-C + 0.01, C - 0.01, (f + 1) * F - 0.24, (f + 1) * F - 0.14, 0, 0.66, CREAM); }
      // the stone lintel with its grooves, the way in, cream inside walls
      const Y = 1.3; k.box(-1.95, 1.95, Y, Y + 0.28, 0, 0.98, '#a89c86'); k.small(() => { for (let s = -1.9; s < 1.94; s += 0.1) k.box(s, s + 0.03, Y + 0.02, Y + 0.26, 0.98, 0.995, '#968a75'); });
      k.cube(-C, C, 0, 0.1, -1.6, 0.3, '#a59c8e', 'slabs'); const was = k.raw; k.raw = true;
      k.face([[-C, 0.1, -1.6], [C, 0.1, -1.6], [C, Y, -1.6], [-C, Y, -1.6]], [0, 0, 1], '#5a5042'); k.face([[-C, Y - 0.001, -1.6], [C, Y - 0.001, -1.6], [C, Y - 0.001, 0.1], [-C, Y - 0.001, 0.1]], [0, -1, 0], '#8b7d62');
      for (const d of [-1, 1]) k.face([[d * C, 0, -1.6], [d * C, 0, 0.1], [d * C, Y, 0.1], [d * C, Y, -1.6]], [-d, 0, 0], '#cdb27c'); k.face([[-0.35, 0.1, -1.58], [0.75, 0.1, -1.58], [0.75, 1.15, -1.58], [-0.35, 1.15, -1.58]], [0, 0, 1], '#3a3f3c', 'glass', 0.1); k.raw = was;
      k.cube(0.72, 1.12, 0.42, 0.47, -0.5, -0.1, '#7a3a2c'); for (const s of [0.75, 1.06]) k.cube(s, s + 0.04, 0.1, 0.42, -0.45, -0.15, '#7a3a2c');
      k.prism(-0.85, 0.85, [[0.3, 0], [0.3, 0.1], [1.5, 0.02], [1.5, 0]], '#a8a093', 'slabs'); k.box(-k.h, -1.45, 0, 0.085, 0.3, 0.6, '#aaa294', 'slabs'); k.box(1.45, k.h, 0, 0.085, 0.3, 0.6, '#aaa294', 'slabs');
      k.small(() => { for (const y of [0.3, 0.52]) k.bar([-0.9, y + 0.08, 0.75], [-0.9, y, 1.46], 0.025, 0.025, '#b9bcbd'); for (let i = 0; i < 5; i++) k.bar([-0.9, 0.02, 0.78 + i * 0.165], [-0.9, 0.59 - i * 0.018, 0.78 + i * 0.165], 0.022, 0.022, '#b9bcbd'); });
      if (k.door.to > 1.7) for (const s of [3.9]) { k.box(s - 1, s + 1, 0, 0.26, 0.75, 1.35, '#a39a8b'); k.box(s - 0.88, s + 0.88, 0.26, 0.28, 0.87, 1.23, '#7a5d45'); }   // a low concrete bed
    },
  },

  // Bharani: the small one of the granite family, two eight-sided halves joined by a neck. On the road side an open stair: you see its flights go
  // up from floor to floor behind low cream walls, and you walk in under them, beside a wall of stone. No photo of it is known
  'Bharani (LB-Block)': {
    bare: true, door: 0.9, walk: true, posts: [[2.12, 0.7, 0.12]],
    plants: () => [[-2.2, 0.7, 0.3], [-3, 0.75, 0.26]],
    build(k) {
      const stone = '#ccbf9f', H = k.H, F = k.F, a = -0.5, b = 2.35, Z = -1.7, pale = '#efe2c0';   // a..b: the stair, Z: its back wall
      k.around((w) => { if (k.isFront) graniteWall(k, [[-2.9, 0.6], [-1.55, 0.6]], { stone, open: [a, b] }); else graniteWall(k, spread(k, 1.75, 0.6), { stone }); });
      tiled(k, k.walls, H, 0.5, 1.3, 1.2, '#ad7561', CREAM, '#ab8f80'); tanks(k, -0.6, -6.5, H + 1.2, '#dccfae');
      // the well of the stair: back wall, two side walls, a cream beam over it
      const was = k.raw; k.raw = true;
      k.face([[a, 0, Z], [b, 0, Z], [b, H, Z], [a, H, Z]], [0, 0, 1], YELLOW); k.face([[a, 0, Z], [a, 0, 0], [a, H, 0], [a, H, Z]], [1, 0, 0], CREAM); k.face([[b, 0, Z], [b, 0, 0], [b, H, 0], [b, H, Z]], [-1, 0, 0], CREAM); k.face([[a, H - 0.1, Z], [b, H - 0.1, Z], [b, H - 0.1, 0.1], [a, H - 0.1, 0.1]], [0, -1, 0], '#cdbd94');
      k.raw = was; k.box(a, b, H - 0.3, H - 0.1, 0, 0.31, CREAM);
      for (const s of [a, b]) k.box(s - 0.11, s + 0.11, 0, H - 0.1, 0, 0.44, pale);
      // flights: the back one climbs to the right up to a half landing, the front one back to the left up to the next floor
      for (let f = 0; f < k.floors; f++) { const y = f * F, m = y + F / 2, l = a + 0.62, r = b - 0.55; if (f) k.cube(a, l, y - 0.1, y, Z, 0.1, pale);
        if (f < k.floors - 1) { k.cube(r, b, m - 0.1, m, Z, 0.1, pale); k.bar([l, y - 0.05, Z + 0.42], [r, m - 0.05, Z + 0.42], 0.8, 0.1, '#d6c8a2'); k.bar([r, m - 0.05, -0.42], [l, y + F - 0.05, -0.42], 0.8, 0.1, '#d6c8a2');
          k.plate([[r, m - 0.12], [r, m + 0.42], [l, y + F + 0.42], [l, y + F - 0.12]], -0.02, 0.06, pale); k.box(r, b, m - 0.12, m + 0.42, 0, 0.08, pale); }
        if (f) k.box(a, l, y - 0.12, y + 0.42, 0, 0.08, pale); }
      for (let f = 0; f < k.floors; f++) { const y = f * F + (f ? 0 : 0.08); k.cube(a + 0.13, a + 0.61, y, y + 1.08, Z + 0.01, Z + 0.05, '#6b4a38'); k.face([[1, f * F + 1.22, Z + 0.04], [1.6, f * F + 1.22, Z + 0.04], [1.6, f * F + 1.27, Z + 0.04], [1, f * F + 1.27, Z + 0.04]], [0, 0, 1], '#dfe3e2', 'glass', 0.05); k.small(() => { k.cube(a + 0.08, a + 0.66, y + 1.08, y + 1.14, Z + 0.01, Z + 0.08, pale); if (f < k.floors - 1) for (let i = 0; i < 9; i++) { const l = a + 0.62, d = (b - a - 1.17) / 9, z = f * F; k.cube(l + i * d, l + (i + 1) * d, z + i * F / 18, z + (i + 1) * F / 18, Z + 0.03, Z + 0.82, '#bfb195'); } }); }   // a door on every floor, and the steps of the back flights
      // the way in: a slab on a stone side wall and one post
      const lid = (x) => [[a - 0.35, 0], [a - 0.35, x], [1.3, x], [2.34, x - 0.56], [2.34, 0]]; k.cube(a + 0.05, b - 0.05, 0, 0.08, Z, 0, '#aaa195', 'slabs'); k.slab(lid(1.3), 0, 0.08, '#aaa195', 'slabs');   // cut off on the right, where the road bends close
      k.slab(lid(1.42), 1.28, 1.5, '#cfc4ab'); k.box(a - 0.35, a - 0.05, 0, 1.28, 0.26, 1.34, stone, 'ashlar'); k.box(2.02, 2.22, 0, 1.28, 0.6, 0.8, pale);
    },
  },
};
