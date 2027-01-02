// The hostels of cream concrete: BPCL, C Block, New Boys Hostel. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.

const WHITE = '#efede8', RED = '#8c3229', STEEL = '#8f8c88';
const dice = (i) => { const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453; return v - Math.floor(v); };   // always the same "random" number for the same i
const exact = (k, fn) => { const was = k.raw; k.raw = true; fn(); k.raw = was; };                         // faces in here keep their exact ends
const spot = (k, [x, z]) => { const { m, r, n } = k.w, a = x - m[0], b = z - m[1]; return [a * r[0] + b * r[1], a * n[0] + b * n[1]]; };   // a place on the map, as [s, o] on this wall

// ---------------------------------------------------------------- small things that stand about
// a round wheel: c = its middle [s, y, o], (c1, d1) = the way it rolls
function wheel(k, c, c1, d1, r, color = '#26262a', seg = 10) {
  for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, p = (t, q) => [c[0] + Math.cos(t) * q * c1, c[1] + Math.sin(t) * q, c[2] + Math.cos(t) * q * d1];
    for (const g of [1, -1]) k.face([p(a, r), p(b, r), p(b, r * 0.8), p(a, r * 0.8)], [-d1 * g, 0, c1 * g], color); }
}
// a parked cycle at s, o; a = the way it points (0 = along the wall)
function bike(k, s, o, a, color) {
  const c = Math.cos(a), d = Math.sin(a), p = (u, y, v = 0) => [s + u * c - v * d, y + 0.08, o + u * d + v * c], t = 0.028;
  for (const u of [-0.27, 0.27]) wheel(k, p(u, 0.17), c, d, 0.17);
  k.bar(p(-0.05, 0.19), p(-0.1, 0.44), t, t, color); k.bar(p(-0.04, 0.19), p(0.19, 0.42), t, t, color); k.bar(p(-0.09, 0.4), p(0.19, 0.44), t, t, color);
  k.bar(p(-0.27, 0.17), p(-0.09, 0.4), t * 0.8, t * 0.8, color); k.bar(p(0.27, 0.17), p(0.18, 0.5), t, t, color);
  k.bar(p(0.17, 0.5, -0.13), p(0.17, 0.5, 0.13), t, t, '#2b2b2e'); k.bar(p(-0.18, 0.46), p(-0.02, 0.46), 0.07, 0.03, '#1f1f22');
}
// a parked scooter
function scooter(k, s, o, a, color) {
  const c = Math.cos(a), d = Math.sin(a), p = (u, y, v = 0) => [s + u * c - v * d, y + 0.08, o + u * d + v * c];
  for (const u of [-0.31, 0.33]) wheel(k, p(u, 0.13), c, d, 0.13, '#1d1d20', 8);
  k.bar(p(-0.46, 0.33), p(-0.06, 0.24), 0.16, 0.15, color); k.bar(p(-0.44, 0.43), p(0, 0.38), 0.14, 0.06, '#1f1f22'); k.bar(p(-0.08, 0.15), p(0.2, 0.14), 0.15, 0.05, '#333337');
  k.bar(p(0.24, 0.14), p(0.18, 0.5), 0.2, 0.04, color); k.bar(p(0.33, 0.2), p(0.18, 0.56), 0.05, 0.05, '#9a9a98'); k.bar(p(0.17, 0.57, -0.18), p(0.17, 0.57, 0.18), 0.05, 0.05, '#26262a'); k.bar(p(0.2, 0.54), p(0.26, 0.53), 0.1, 0.09, '#dcdcd8');
}
// a parked motorbike
function moto(k, s, o, a, color) {
  const c = Math.cos(a), d = Math.sin(a), p = (u, y, v = 0) => [s + u * c - v * d, y + 0.08, o + u * d + v * c];
  for (const u of [-0.34, 0.36]) wheel(k, p(u, 0.16), c, d, 0.16, '#1d1d20', 8);
  k.bar(p(-0.14, 0.2), p(0.14, 0.22), 0.13, 0.2, '#4a4b4f'); k.bar(p(0, 0.42), p(0.24, 0.44), 0.14, 0.13, color); k.bar(p(-0.42, 0.44), p(0, 0.4), 0.13, 0.07, '#1c1c1f'); k.bar(p(-0.46, 0.4), p(-0.3, 0.36), 0.1, 0.07, color);
  k.bar(p(0.36, 0.16), p(0.24, 0.56), 0.05, 0.05, '#a3a3a1'); k.bar(p(0.22, 0.57, -0.2), p(0.22, 0.57, 0.2), 0.035, 0.035, '#26262a'); k.bar(p(0.28, 0.5), p(0.33, 0.5), 0.11, 0.11, '#d8d8d4');
}// steel rails on posts from a to b (spots on the ground [s, y, o])
function rail(k, a, b, n = 4, tops = [0.5, 0.34, 0.18]) {
  for (const y of tops) k.bar([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.035, 0.035, STEEL);
  for (let i = 0; i <= n; i++) { const q = [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * i / n); k.bar(q, [q[0], q[1] + tops[0], q[2]], 0.035, 0.035, STEEL); }
}
// a clump of palms: arching fronds, each a spine with narrow leaves on both sides. fan: short round fans on stalks instead
function palm(k, s, o, h, L, n, seed, greens = ['#5d8a3c', '#4b7a35', '#719a45', '#3f6b30']) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + seed, up = h * (0.55 + 0.45 * dice(i + seed * 7)), l = L * (0.75 + 0.4 * dice(i * 3 + seed)), ca = Math.cos(a), sa = Math.sin(a), col = greens[i % greens.length];
    const at = (t) => { const r = l * (0.15 + 0.85 * t) * t; return [s + ca * r, 0.25 + up * (1.9 * t - 1.05 * t * t) + 0.1 * t, o + sa * r]; };
    for (let j = 2; j < 17; j++) { const t = j / 17, p = at(t), q = at(t + 0.032), w = l * 0.34 * Math.sin(Math.min(1, t * 1.25) * 2.9 + 0.1) + 0.05;
      for (const g of [1, -1]) { const e = [p[0] - sa * w * g + ca * 0.12, p[1] - 0.1 - w * 0.25, p[2] + ca * w * g + sa * 0.12]; k.face([p, q, e], [0, 1, 0], col); k.face([p, q, e], [0, -1, 0], greens[(i + 1) % greens.length]); } }
  }
}
// fan palms: round fans of stiff leaves on stalks, in a dome
function fans(k, s, o, r, h, n, greens) {
  for (let i = 0; i < n; i++) {
    const a = i * 2.4 + s, v = 0.08 + 0.92 * (i + 0.5) / n, q = r * Math.sqrt(1 - v * v * 0.8), x = s + Math.cos(a) * q, z = o + Math.sin(a) * q * 0.75, y = h * v, l = 0.36 + 0.14 * dice(i * 7 + s), c = Math.cos(a), d = Math.sin(a), lean = 0.25 + 0.6 * v, col = greens[i % greens.length];
    for (let j = 0; j < 11; j++) { const t = (j / 10 - 0.5) * 4.6, tip = (w, e) => { const u = Math.sin(t + w) * l * e, g = Math.cos(t + w) * l * e; return [x - d * u + c * g * (1 - lean * 0.6), y + g * lean - 0.1 * e, z + c * u + d * g * (1 - lean * 0.6)]; }, A = [x, y, z], B = tip(-0.17, 0.75), C = tip(0, 1.05), E = tip(0.17, 0.75);
      k.face([A, B, C, E], [c * 0.5, 1, d * 0.5], col); k.face([A, B, C, E], [-c * 0.5, -1, -d * 0.5], greens[(i + 1) % greens.length]); }
  }
}
// a leafy bush: a dark core with leaves all over it
function bush(k, s, o, r, h, cols, n = 90) {
  n = Math.round(n * 1.7);
  k.cyl(s, o, 0, h * 0.75, r * 0.45, r * 0.35, cols[0], 7);
  for (let i = 0; i < n; i++) { const a = dice(i + s * 3) * 6.2832, v = dice(i * 1.7 + 9), q = r * Math.sqrt(1 - Math.pow(Math.max(0, v - 0.35) / 0.66, 2)) * (0.8 + 0.3 * dice(i * 5.1)), x = s + Math.cos(a) * q, z = o + Math.sin(a) * q, y = h * (0.05 + 0.95 * v), c = Math.cos(a), d = Math.sin(a), e = 0.045 + 0.04 * dice(i * 2.3);
    k.face([[x + d * e, y, z - c * e], [x - d * e, y, z + c * e], [x + c * e, y + e * 1.9, z + d * e]], [c, 0.5, d], cols[1 + i % (cols.length - 1)]); }
}

// ---------------------------------------------------------------- the concrete patchwork that BPCL and C Block share
// rain has left grey runs down the concrete: wide at the top, narrower below
function streaks(k, a, b, c, d, o, color, id, n = 5) {
  if (color) k.small(() => { for (let i = 0; i < n; i++) { const x = a + (b - a) * (i + 0.15 + 0.7 * dice(id + i * 3.3)) / n, w = (b - a) / n * (0.12 + 0.3 * dice(id * 2 + i)), y = d - (d - c) * (0.2 + 0.75 * dice(id * 5 + i * 1.9)); k.face([[x - w, d, o], [x + w, d, o], [x + w * 0.6, y, o], [x - w * 0.5, y, o]], [0, 0, 1], color); } });
}
// one column and one floor of it: p = a blank panel standing forward, w = a deep balcony window with red sides, l = a wide dark louvred opening
// g: 1 = its shutter is on the right, -1 = on the left. O: how far out the wall stands. look: the paints
function cell(k, type, x0, x1, y0, y1, O, g, look, id) {
  const { wall, tones } = look, F = (a, b, c, d, o, col) => k.face([[a, c, o], [b, c, o], [b, d, o], [a, d, o]], [0, 0, 1], col);
  if (type === 'p') { F(x0, x1, y0, y1, O, look.joint); k.box(x0 + 0.03, x1 - 0.03, y0 + 0.025, y1 - 0.025, O, O + 0.12, tones[Math.floor(dice(id) * tones.length)]); streaks(k, x0 + 0.05, x1 - 0.05, y0 + 0.05, y1 - 0.03, O + 0.132, look.stain, id); return; }
  if (type === '.') { F(x0, x1, y0, y1, O, wall); return; }
  const deep = type === 'w', D = deep ? 0.8 : 0.22, sw = deep ? 0.27 : 0, m = deep ? 0.1 : 0.07;
  const a = x0 + m + (g < 0 ? sw : 0), b = x1 - m - (g > 0 ? sw : 0), c = deep ? y0 + 0.06 : y0 + 0.5, d = y1 - 0.1, in1 = deep ? RED : '#57443a';
  F(x0, a, y0, y1, O, wall); F(b, x1, y0, y1, O, wall); F(a, b, y0, c, O, wall); F(a, b, d, y1, O, wall);
  k.face([[a, c, O], [a, d, O], [a, d, O - D], [a, c, O - D]], [1, 0, 0], in1); k.face([[b, c, O], [b, d, O], [b, d, O - D], [b, c, O - D]], [-1, 0, 0], in1);
  k.face([[a, d, O], [b, d, O], [b, d, O - D], [a, d, O - D]], [0, -1, 0], in1); k.face([[a, c, O], [b, c, O], [b, c, O - D], [a, c, O - D]], [0, 1, 0], '#a89f8f');
  F(a, b, c, d, O - D, deep ? RED : '#6f6c62');
  if (deep) {
    const w = (b - a) * 0.66, mid = g > 0 ? a + w / 2 + 0.05 : b - w / 2 - 0.05;
    k.window(mid, c + 0.02, w, (d - c) * 0.84, { frame: WHITE, nx: 2, ny: 1, fw: 0.05, glass: '#46525a', o: O - D + 0.025 });
    k.box(a, b, c + 0.5, c + 0.57, O - 0.12, O - 0.05, WHITE);                                         // the white rail across
    const x = g > 0 ? b : a - sw; k.box(x + 0.02, x + sw - 0.02, c + 0.42, d, O, O + 0.06, WHITE);     // the shutter
    k.small(() => {
      for (let y = c + 0.5; y < d - 0.05; y += 0.075) F(x + 0.055, x + sw - 0.055, y, y + 0.03, O + 0.072, '#98847a');
      for (let q = a + 0.07; q < b - 0.03; q += 0.085) F(q, q + 0.018, c, c + 0.5, O - 0.08, '#d5d2cb');
      for (const q of [a, b - 0.05]) k.box(q, q + 0.05, c, d, O - 0.13, O - 0.04, WHITE);
    });
  } else {
    const x = g > 0 ? b - 0.24 : a; F(x, x + 0.24, c, d, O - 0.13, '#6b4a3f');                          // a brown louvre at one side, dark fine bars over the rest
    k.small(() => { for (let y = c + 0.05; y < d; y += 0.07) F(x + 0.02, x + 0.22, y, y + 0.025, O - 0.118, '#3b2c27');
      for (let q = a + 0.04; q < b; q += 0.065) if (q < x - 0.02 || q > x + 0.25) F(q, q + 0.02, c, d, O - 0.12, '#45423b');
      k.box(a, b, c, c + 0.035, O - 0.11, O - 0.06, '#7d766a'); k.box(a, b, d - 0.035, d, O - 0.11, O - 0.06, '#7d766a'); k.box((a + b) / 2 - 0.02, (a + b) / 2 + 0.02, c, d, O - 0.11, O - 0.06, '#8d877b'); });
  }
}
// n columns of it between a and b. The pattern comes back after four columns: one floor has its window pair where the next has its two panels
function patchwork(k, a, b, n, O, look, { H = k.H, from = 0, plain = null } = {}) {
  const w = (b - a) / n, ys = [0.42, H * 0.362, H * 0.685, H], rows = ['pllp', 'wppw', 'pwwp'];
  k.face([[a, 0, O], [b, 0, O], [b, ys[0], O], [a, ys[0], O]], [0, 0, 1], look.wall);
  for (let f = 0; f < 3; f++) for (let i = 0; i < n; i++) { const c = (i + from) % 4; cell(k, plain && plain(i, f) ? 'p' : rows[f][c], a + i * w, a + (i + 1) * w, ys[f], ys[f + 1], O, c % 2 ? 1 : -1, look, i * 7 + f * 31 + k.w.i * 101 + 1); }
}
// a white-framed window of several panes with a cross bar above the middle, in a wall standing at O
function pane(k, a, b, c, d, O, nx = 2, bar = 0.66) {
  k.window((a + b) / 2, c, b - a, d - c, { frame: WHITE, nx, fw: 0.055, glass: '#54626a', o: O + 0.025 });
  k.small(() => k.box(a, b, c + (d - c) * bar, c + (d - c) * bar + 0.05, O + 0.025, O + 0.06, WHITE));
}
const tank = (k, s, o, y) => { k.cyl(s, o, y, y + 0.55, 0.36, 0.36, '#26272a', 10); k.cyl(s, o, y + 0.55, y + 0.68, 0.3, 0.12, '#26272a', 10); };

export const DESIGNS_F = {
  // BPCL Ladies Hostel: grey-cream concrete put together from big wall panels, some a little forward of the others, with deep red balcony
  // windows in pairs that change places from floor to floor. To its left long open corridors behind palms, then the entrance: a flat canopy,
  // a glass door, a red plaque, a ramp with steel rails, and a corner window that goes round the corner. Cycles and scooters stand in front.
  // The real white board BPCL LADIES HOSTEL BLOCK is round the right-hand corner
  'BPCL hostel': {
    bare: true, walk: true, door: 5, posts: [[-14.2, 0.2, 0.3], [-12.6, 0.2, 0.3], [-11, 0.2, 0.3], [-3.5, 0.4, 0.3], [-1.5, 0.4, 0.3], [0.5, 0.4, 0.3], [2.5, 0.4, 0.3]],
    build(k) {
      const look = { wall: '#e2dfd5', joint: '#a19b8d', tones: ['#e8e5dc', '#e2dfd5', '#dcd9ce', '#e6e2d6'], stain: '#dbd8cc' }, H = k.H, wall = look.wall, [west, south, east] = k.walls, P = 4.6, C = -5.5, E = -8.5, B = -1.4, h = k.h;
      const F = (a, b, c, d, o, col, kind) => k.face([[a, c, o], [b, c, o], [b, d, o], [a, d, o]], [0, 0, 1], col, kind);
      const side = (s, g, o0, o1, y0, y1, col) => k.face([[s, y0, o0], [s, y1, o0], [s, y1, o1], [s, y0, o1]], [g, 0, 0], col);
      exact(k, () => {
        const back = k.b.poly.slice(1, 3).map((p) => spot(k, p));   // the two corners behind
        k.slab([[-h, B], [E, B], [E, 0], [C, 0], [C, -0.9], [P, -0.9], [P, 0], [h, 0], back[0], back[1]], H - 0.16, H - 0.12, '#bdb6a8');
        // the patchwork, right
        patchwork(k, P + 0.14, h - 0.1, 8, 0, look); for (const [a, b] of [[P, P + 0.14], [h - 0.1, h]]) F(a, b, 0, H, 0, wall);
        side(P, -1, -2.6, 0, 0, H, wall); k.cube(P, h, H - 0.14, H + 0.05, -0.16, 0.03, '#cbc4b4');
        // the corridors: bands of concrete with dark gaps between them
        const R = -2.6, out = -0.9; F(C, P, 0, H, R, '#8f8678');
        for (const [y0, y1] of [[1.3, 2.25], [2.95, 3.88], [4.48, H]]) { k.cube(C + 0.01, P - 0.01, y0, y1, out - 0.16, out, look.tones[1]); if (y0 < 4) k.cube(C + 0.01, P - 0.01, y0 + 0.1, y0 + 0.24, R, out - 0.16, '#b5ad9e'); }
        k.cube(C + 0.01, P - 0.01, 4.72, 4.84, R, out - 0.16, '#b5ad9e'); k.cube(C, P, H, H + 0.05, out - 0.2, out + 0.03, '#cbc4b4');
        for (let i = 0; i < 3; i++) { const s = C + 1.9 + i * 3.1; for (const y of [0, 1.54, 3.19]) { k.cube(s - 0.15, s + 0.15, y, y + 1.4, out - 0.5, out - 0.2, wall); F(s + 0.9, s + 1.5, y + 0.05, y + 1.1, R + 0.02, '#5a3a30'); F(s + 1.7, s + 2.3, y + 0.4, y + 1.1, R + 0.02, '#3d444a'); } }
        // the piece with the corner window. It stands forward and its window turns the corner
        F(E, C, 0, H, 0, wall); side(E, -1, B, 0, 0, H, wall); side(C, 1, -2.6, 0, 0, H, wall); k.cube(E, C, H - 0.14, H + 0.22, -2.4, 0, wall);
        for (const [a, b, c, d] of [[E + 0.03, C - 0.03, 3.45, H + 0.2], [E + 0.03, C - 1.35, 1.85, 3.4], [E + 0.03, C - 0.03, 0.42, 1.78]]) k.cube(a, b, c, d, 0, 0.07, look.tones[0]);
        pane(k, C - 1.25, C, 1.95, 3.3, 0, 2, 0.62); k.face([[C + 0.025, 1.95, 0.025], [C + 0.025, 3.3, 0.025], [C + 0.025, 3.3, -0.8], [C + 0.025, 1.95, -0.8]], [1, 0, 0], '#54626a', 'glass', 0.3);
        k.cube(C - 0.03, C + 0.05, 1.95, 3.3, -0.02, 0.06, WHITE); k.cube(C, C + 0.05, 2.78, 2.83, -0.8, 0, WHITE); k.cube(C, C + 0.05, 1.95, 3.3, -0.84, -0.78, WHITE);
        // the entrance wall: a big opening with a glass front and a light cream room behind it
        const d0 = -14.5, d1 = -12, up = 0.34, top = 1.62; for (const [a, b, c, d] of [[-h, d0, 0, H], [d1, E, 0, H], [d0, d1, top, H], [d0, d1, 0, up]]) F(a, b, c, d, B, wall);
        const r = B - 1.3; F(d0, d1, up, top, r, '#f1e7cb'); side(d0, 1, r, B, up, top, '#e9dfc4'); side(d1, -1, r, B, up, top, '#d4dccb'); k.face([[d0, up, r], [d1, up, r], [d1, up, B], [d0, up, B]], [0, 1, 0], '#c9bfa8'); k.face([[d0, top, r], [d1, top, r], [d1, top, B], [d0, top, B]], [0, -1, 0], '#f3ecd8');
        k.window(d0 + 0.75, up + 0.05, 1, 0.85, { frame: WHITE, nx: 3, glass: '#4a545a', o: r + 0.03 }); k.cube(d0 + 0.35, d0 + 1.25, up, up + 0.34, B - 0.9, B - 0.55, '#5c4438');
        k.small(() => { for (const y of [0.62, 0.78, 1.28]) k.box(d0 + 0.5, d1 - 0.05, y, y + 0.035, B - 0.1, B - 0.06, '#dfe2dd'); for (const s of [d0 + 0.5, d0 + 1.2, d0 + 1.9, d1 - 0.05]) k.box(s - 0.02, s + 0.02, up, top, B - 0.11, B - 0.05, '#dfe2dd'); });
        k.cube(d0 - 0.35, d1 + 0.75, 1.72, 1.78, B, 0.1, '#4a3029'); k.cube(d0 - 0.4, d1 + 0.8, 1.78, 1.92, B, 0.15, '#d9d2c3');   // the canopy, dark brown below
        k.cube(d0 - 1, d0 - 0.45, 0.82, 1.32, B, B + 0.04, '#9a4038'); k.cyl(d0 - 0.5, B + 0.03, 1.42, 1.45, 0.02, 0.02, WHITE, 6); k.plate(Array.from({ length: 10 }, (_, i) => [d0 - 0.6 + Math.cos(i * 0.6283) * 0.1, 1.5 + Math.sin(i * 0.6283) * 0.1]), B, B + 0.03, '#eceae6');
        k.cube(d1 + 0.35, d1 + 0.85, 0.78, 1.26, B, B + 0.04, '#2f3335');
        pane(k, -h + 0.25, -h + 1.75, 2.1, 3.2, B, 2); pane(k, d1 - 0.15, d1 + 1.25, 2, 3.25, B, 2, 0.5); pane(k, -9.9, -8.85, 0.55, 1.45, B, 2); pane(k, -14.2, -12.9, 3.72, 4.6, B, 2); pane(k, -10.9, -9.6, 3.72, 4.6, B, 2);
        for (const [a, b, c, d] of [[-14.5, -12.3, 2.02, 3.3], [-h + 0.05, -14.35, 3.4, H], [-12.75, -11.05, 3.4, H], [-9.45, E - 0.05, 3.4, H], [-10.6, E - 0.05, 1.95, 3.3], [d1 + 1, -10.05, 0.4, 1.85]]) k.cube(a, b, c, d, B, B + 0.07, look.tones[2]);
        k.cube(-h, E, H - 0.14, H + 0.05, B - 0.16, B + 0.1, '#cbc4b4');
        // the landing, the ramp going down to the right, the low cream wall in front
        k.cube(-h + 0.1, d1 + 0.3, 0, up, B, -0.12, '#b9a695', 'slabs'); k.face([[d1 + 0.3, up, B], [d1 + 0.3, up, -0.12], [E, 0.03, -0.12], [E, 0.03, B]], [0.1, 1, 0], '#ad6a55'); k.face([[d1 + 0.3, 0, -0.12], [E, 0, -0.12], [E, 0.03, -0.12], [d1 + 0.3, up, -0.12]], [0, 0, 1], '#c9c0ae');
        k.plate([[-h + 0.1, 0], [-10.4, 0], [-10.4, 0.16], [-11.6, 0.46], [-15.6, 0.46], [-h + 0.1, 0.16]], -0.1, 0.12, '#e6d9bb');
        k.small(() => { rail(k, [d1 + 0.3, up, -0.2], [E + 0.1, 0.04, -0.2], 4); rail(k, [d1 + 0.5, up, B + 0.12], [E - 0.2, 0.06, B + 0.12], 4); });
        // the ground: earth by the entrance, a planted bed under the palms, paving along the patchwork
        const edge = (s) => 2.3 + s * 0.038;
        k.slab([[-h, 0.12], [C - 0.05, 0.12], [C - 0.05, edge(C)], [-h, edge(-h)]], 0, 0.08, '#a9805f');
        k.cube(C, P, 0, 0.16, out, 0.5, '#6d5240'); k.cube(C, P + 0.02, 0, 0.32, 0.5, 0.66, '#a9a297', 'slabs');
        k.slab([[C - 0.05, 0.66], [h + 0.1, 0.66], [h + 0.1, edge(h)], [C - 0.05, edge(C)]], 0, 0.08, '#bcab8f', 'slabs'); k.slab([[P, 0], [h + 0.1, 0], [h + 0.1, 0.66], [P, 0.66]], 0, 0.08, '#bcab8f', 'slabs');
        k.small(() => {
          [[-4.6, 0, 1.5, 1.1], [-2.9, -0.2, 2.1, 1.3], [-0.9, -0.1, 1.9, 1.3], [1.1, -0.2, 2.2, 1.4], [2.9, 0, 1.7, 1.1], [3.9, 0.05, 2.5, 1]].forEach(([s, o, t, l], i) => palm(k, s, o, t, l, 13, i * 1.3 + 0.4, i === 5 ? ['#a98f45', '#6f8a3c', '#b79a4c', '#5d8a3c'] : undefined));
          const purple = ['#2a2024', '#47303a', '#3b2830', '#553b44', '#465232']; for (let i = 0; i < 9; i++) bush(k, C + 0.5 + i * 1.12, 0.2, 0.42, 0.5 + 0.2 * dice(i), purple, 34);
          const cols = ['#c98a3a', '#c23a6b', '#3b3d42', '#2c6f9a', '#a93a34', '#3b3d42', '#d0cfc9'];
          for (let i = 0; i < 7; i++) bike(k, P + 0.1 + i * 0.62 + 0.2 * dice(i), 1.15, 0.95 + 0.4 * (dice(i * 3) - 0.5), cols[i]);
          [[9.6, '#2e3036'], [10.5, '#35373d'], [12.6, '#c8c9c6'], [13.5, '#8f9196'], [14.3, '#2e3036'], [15.1, '#33506f']].forEach(([s, c], i) => scooter(k, s, 1.2, 1.5 + 0.5 * (dice(i + 3) - 0.5), c));
          [-4.4, -3.2, -1.8, -0.4, 1, 2.4, 3.6].forEach((s, i) => (i % 3 === 1 ? scooter(k, s, 1.3, 1.7, '#2b2d33') : bike(k, s, 1.25, 0.95 + 0.5 * (dice(i + 9) - 0.5), cols[(i * 2 + 1) % 7])));
          for (let i = 0; i < 4; i++) k.box(P + 0.3, h - 0.2, 0.395 + i * 1e-4, 0.42, 0, 0.03, '#8b8375');
        });
        // on the roof: the head of the stairs with its window, tanks, a block further back
        k.cube(9.8, 12.6, H - 0.12, H + 0.85, -4.2, -1.6, look.tones[0]); F(10.5, 11.9, H + 0.3, H + 0.68, -1.58, '#4f4a42'); k.cube(-3.5, 2.6, H - 0.12, H + 0.75, -7.5, -4.2, look.tones[1]);
        for (const s of [-13, -12.1, -11.2]) tank(k, s, -5, H - 0.12);
      });
      // the end wall round the right corner: the board, two small stair windows above each other, a grey block with a flat roof over a low door
      k.at(west); { const L = west.h, a = -L; exact(k, () => {
        F(a, a + 5.6, 0, H, 0, wall); k.cube(a + 0.16, a + 5.58, 0, 1.78, 0, 0.05, look.tones[0]);
        k.cube(a + 0.38, a + 1.24, 1.92, 2.6, 0, 0.05, '#efeeea'); k.cube(a + 0.34, a + 1.28, 1.87, 1.91, 0, 0.09, '#4a4742'); k.letters('BPCL\nLADIES HOSTEL\nBLOCK', a + 0.81, 2.26, 0.8, 0.6, 0.058, '#27304f', { bg: '#efeeea' });
        for (const y of [2.5, 3.7]) { k.cube(a + 2.4, a + 2.95, y, y + 0.62, 0, 0.03, '#c3bcad'); k.window(a + 2.675, y + 0.05, 0.45, 0.52, { frame: '#d7d3c8', nx: 1, glass: '#8b979b', o: 0.035 }); }
        k.cube(a + 2.55, a + 3.7, 0, 1.28, 0, 0.75, '#a7a49c'); k.cube(a + 2.42, a + 3.83, 1.28, 1.35, 0, 0.9, '#8d8a83'); F(a + 1.85, a + 2.4, 0.05, 1.05, 0.06, '#6a4d41'); k.cube(a + 5.6, a + 5.75, 0, H, 0, 0.12, look.tones[2]);
        patchwork(k, a + 5.75, L - 0.1, 8, 0, look, { from: 1 }); F(L - 0.1, L, 0, H, 0, wall);
        k.small(() => { const purple = ['#2a2024', '#4b323d', '#3b2830', '#5c424c', '#4f423c']; bush(k, a + 0.7, 1.15, 0.55, 0.95, purple, 130); bush(k, a + 1.6, 1.2, 0.5, 0.8, ['#33402a', '#6f8f3a', '#8aa33f', '#4b323d'], 110); });
      }); k.box(-L, L, H - 0.14, H + 0.05, -0.16, 0.03, '#cbc4b4'); }
      k.at(south); { const L = south.h; exact(k, () => { patchwork(k, -L + 0.1, -4, 9, 0, look); patchwork(k, 4, L - 0.1, 9, 0, look, { from: 3 }); F(-L, -L + 0.1, 0, H, 0, wall); F(L - 0.1, L, 0, H, 0, wall);
        F(-4, 4, 0, H, 0, '#8d8577'); for (const [y0, y1] of [[1.3, 2.25], [2.95, 3.88], [4.48, H]]) k.cube(-4, 4, y0, y1, 0, 0.5, look.tones[1]); for (const s of [-2.6, 0, 2.6]) k.cube(s - 0.15, s + 0.15, 0, 4.5, 0.15, 0.42, wall); });
        k.box(-L, L, H - 0.14, H + 0.05, -0.16, 0.03, '#cbc4b4'); }
      k.at(east); { const L = east.h; exact(k, () => { patchwork(k, -L + 0.1, L - 4.3, 10, 0, look); F(-L, -L + 0.1, 0, H, 0, wall); F(L - 4.3, L + B, 0, H, 0, wall);
        for (const [a, b, c, d] of [[L - 4.25, L + B - 0.03, 0.42, 1.78], [L - 4.25, L - 2.9, 1.85, 3.4], [L - 4.25, L + B - 0.03, 3.45, H]]) k.cube(a, b, c, d, 0, 0.07, look.tones[0]); pane(k, L - 2.8, L - 1.6, 1.98, 3.2, 0); k.cube(-L, L + B, H - 0.14, H + 0.05, -0.16, 0.03, '#cbc4b4'); }); }
      k.at(k.front);
    },
  },

  // C Block: the same concrete patchwork on the left. On the right the wall steps back and has big square windows with white frames, each
  // at its own height. The entrance is under a wide thin canopy, brown below: a red ramp with steel rails climbs to it from the left, a
  // green mound between two sloping walls lies in front, and steps come up on the far side
  'C Block (approx)': {
    bare: true, walk: true, door: 6, posts: [[-2.6, 3.45, 0.2], [4.9, 2.4, 0.25], [4.9, 3.4, 0.25], [8.5, 2.4, 0.25], [8.5, 3.4, 0.25], [6.6, 2.2, 0.8]],
    plants: () => [[9.4, 3.9, 0.3], [10.4, 4.1, 0.34]],
    build(k) {
      const look = { wall: '#ece7da', joint: '#aaa392', tones: ['#f0ebdf', '#ebe6d9', '#e5e0d2', '#eee9dc'], stain: '#e4dfd1' }, H = k.H, h = k.h, wall = look.wall, M = -1, O = -0.8, T = 4.72, Q = 7.2, low = 3.4, [front, east, south, west] = k.walls;
      const F = (a, b, c, d, o, col, kind) => k.face([[a, c, o], [b, c, o], [b, d, o], [a, d, o]], [0, 0, 1], col, kind);
      const side = (s, g, o0, o1, y0, y1, col) => k.face([[s, y0, o0], [s, y1, o0], [s, y1, o1], [s, y0, o1]], [g, 0, 0], col);
      const cope = '#d3ccbc', floor = '#b9b2a4', D = 11.5;
      exact(k, () => {
        // left: the patchwork, standing forward and a little higher
        patchwork(k, -h + 0.1, M - 0.35, 8, 0, look); F(-h, -h + 0.1, 0, H, 0, wall); F(M - 0.35, M, 0, H, 0, wall); side(M, 1, O, 0, 0, H, wall);
        k.cube(-h, M, H - 0.16, H - 0.12, -D, -0.1, floor); k.cube(-h, M, H - 0.14, H + 0.04, -0.15, 0.03, cope);
        // right: three floors, then two with a terrace
        F(M, Q, 0, T, O, wall); F(Q, h, 0, low, O, wall); k.cube(M, Q, T - 0.14, T - 0.1, -D, O - 0.1, floor); k.cube(M, Q, T - 0.12, T + 0.04, O - 0.15, O + 0.03, cope); k.cube(Q, h, low - 0.14, low - 0.1, -3.9, O - 0.1, floor); k.cube(Q, h, low - 0.12, low + 0.04, O - 0.15, O + 0.03, cope);
        side(Q, 1, -3.9, O, low - 0.1, T, wall); F(Q, h, low - 0.1, T, -3.9, look.tones[2]); pane(k, Q + 0.6, h - 0.8, low + 0.35, T - 0.35, -3.9, 5); k.cube(Q, h, T - 0.14, T + 0.04, -D, -3.9, cope);
        pane(k, 0.69, 1.89, 3.38, 4.45, O); pane(k, 4.9, 6.1, 3.38, 4.45, O); pane(k, -0.92, 0.4, 1.95, 3.1, O); pane(k, 2.1, 4.5, 1.95, 3.05, O, 4); pane(k, 7.75, 9.95, 1.95, 3, O, 4); pane(k, 0.4, 1.75, 0.32, 1.45, O); pane(k, 10.2, 11.3, 0.62, 1.42, O);
        for (const [a, b, c, d, t] of [[M + 0.04, 0.62, 3.25, T - 0.03, 0], [1.96, 3.35, 3.25, T - 0.03, 1], [3.4, 4.82, 3.25, T - 0.03, 2], [6.18, Q - 0.02, 3.25, T - 0.03, 0], [0.48, 2.03, 1.75, 3.2, 0], [4.58, 5.85, 1.95, 3.2, 1], [5.9, Q, 1.95, 3.2, 2],
          [M + 0.04, 0.32, 0.3, 1.68, 1], [1.83, 3.7, 0.3, 1.68, 0], [10.03, h - 0.03, 1.75, low - 0.05, 0], [8.2, 10.1, 0.3, 1.68, 1]]) k.cube(a, b, c, d, O, O + 0.1, look.tones[t]);
        k.small(() => { k.bar([3.38, 0, O + 0.15], [3.38, T, O + 0.15], 0.06, 0.06, '#8f887b'); k.bar([5.87, 1.95, O + 0.15], [5.87, 3.25, O + 0.15], 0.05, 0.05, '#8f887b'); for (const y of [1.2, 2.55, 4.1]) k.bar([M, y, O + 0.13], [Q, y - 0.05, O + 0.13], 0.014, 0.014, '#57534c'); });
        // the entrance
        const d0 = 4.95, d1 = 7.35, up = 0.42, top = 1.62, r = O - 1.5;
        F(d0, d1, up, top, O + 0.012, '#3a3530'); F(d0 + 0.04, d1 - 0.04, up, top - 0.03, O + 0.024, '#f0e9d6'); pane(k, d0 + 0.12, d0 + 0.62, up + 0.03, top - 0.1, O + 0.03, 1); pane(k, d0 + 1.45, d1 - 0.1, up + 0.42, top - 0.1, O + 0.03, 2); F(d0 + 0.68, d0 + 1.38, up, top - 0.05, O + 0.05, '#2b2a2a');
        for (const s of [d0 + 0.66, d0 + 1.4]) k.cube(s - 0.03, s + 0.03, up, top, O, O + 0.5, '#e7ece8');   // the two glass doors stand open
        k.cube(d0 + 1.5, d1 - 0.05, up, up + 0.36, O + 0.35, O + 0.65, '#3b3632'); k.cube(d0 - 0.62, d0 - 0.1, 0.82, 1.36, O, O + 0.045, '#2c2b27'); k.small(() => { for (let i = 0; i < 6; i++) F(d0 - 0.54 + (i % 3) * 0.03, d0 - 0.18 - (i % 2) * 0.05, 1.22 - i * 0.065, 1.235 - i * 0.065, O + 0.055, '#b89b52'); });
        k.cube(d0 - 0.9, d1 + 0.4, 1.74, 1.78, O, 0.95, '#7d4433'); k.cube(d0 - 0.95, d1 + 0.45, 1.78, 1.9, O, 1, '#dcd6c8');
        // the landing; the ramp from the left; the green mound between its two walls; the steps on the right
        k.cube(d0 - 0.5, 8.6, 0, up, O, 1, '#b5604a', 'slabs');
        const A = [-0.9, 0.09, 5.2], A2 = [1.9, 0.09, 5.5], Z = [d0 - 0.5, up, -0.4], Z2 = [d0 - 0.1, up, 1]; k.face([A, A2, Z2, Z], [0, 1, 0], '#bf6650', 'plaster');
        k.face([A2, [A2[0], 0, A2[2]], [Z2[0], 0, Z2[2]], Z2], [0.8, 0, 0.6], '#cfc4b0'); k.face([A, [A[0], 0, A[2]], [Z[0], 0, Z[2]], Z], [-0.7, 0, -0.7], '#cfc4b0');
        k.small(() => { rail(k, [A[0], A[1], A[2]], [Z[0], Z[1], Z[2]], 8); rail(k, [A2[0] + 0.9, 0.12, A2[2] - 1.15], [Z2[0], Z2[1], Z2[2]], 3); });
        const grass = '#9dc55e', e = 5.1; k.prism(d0 + 0.1, 8.5, [[1, 0], [1, up + 0.02], [1.5, up], [e, 0.04], [e, 0]], grass);
        for (const s of [d0, 8.55]) k.prism(s - 0.09, s + 0.09, [[0.95, 0], [0.95, up + 0.16], [1.5, up + 0.14], [e + 0.1, 0.13], [e + 0.1, 0]], '#eadfc4');
        k.slab([[A2[0] + 0.1, 5.5], [d0 - 0.09, 1.2], [d0 - 0.09, e + 0.15]], 0, 0.09, grass);
        for (let i = 0; i < 5; i++) k.cube(8.64, h - 0.2, 0, up - i * 0.084, (i ? 0.2 + i * 0.3 : O), 0.5 + i * 0.3, i % 2 ? '#a85a47' : '#9a5040', 'slabs');
        k.slab([[8.64, 2], [h, 2], [h, 5.6], [8.64, 5.4]], 0, 0.08, '#c3b295', 'slabs'); k.slab([[-h, 0], [M, 0], [M, O], [3.6, O], [A[0], 5.25], [-h, 4.95]], 0, 0.08, '#c3b295', 'slabs');
        k.cube(-2.75, -2.45, 0, 0.42, 3.3, 3.6, '#d8c48e'); k.bar([-2.6, 0.42, 3.45], [-2.6, 5.4, 3.45], 0.09, 0.09, '#a3a6a8'); k.small(() => k.bar([-2.6, 5.4, 3.45], [-2.6, 5.55, 4.2], 0.14, 0.06, '#3a3c40'));
        // a teal board on a post in the lawn, a small dark blue one beside the rails
        k.cube(3.95, 4.4, 1, 1.32, 3.25, 3.3, '#2f8a80'); k.cube(2.72, 2.95, 1, 1.35, 3.9, 3.94, '#2a3566'); k.small(() => { k.bar([4.17, 0, 3.24], [4.17, 1, 3.24], 0.04, 0.04, '#3a6a56'); k.bar([2.83, 0, 3.89], [2.83, 1, 3.89], 0.045, 0.045, '#2e2e30'); k.box(4, 4.35, 1.2, 1.22, 3.3, 3.31, '#cfe0da'); k.box(4, 4.25, 1.1, 1.12, 3.3, 3.31, '#cfe0da'); });
        k.small(() => {
          const cols = ['#3aa0c9', '#c9316b', '#4a4c50', '#2f63b5', '#d9d9d6', '#b8323a', '#3aa0c9', '#7a3f8f', '#4a4c50', '#35a05a', '#c9316b', '#d9d9d6'];
          for (let i = 0; i < 13; i++) bike(k, -11 + i * 0.72 + 0.2 * dice(i), 1.35 + 0.15 * dice(i * 2), 1 + 0.6 * (dice(i * 3) - 0.5), cols[i % 12]);
          for (let i = 0; i < 6; i++) bike(k, -0.9 + i * 0.7, 0.35 + 0.1 * dice(i), 0.9 + 0.5 * (dice(i * 7) - 0.5), cols[(i * 5 + 1) % 12]); for (const [s, c] of [[-7.4, '#26272b'], [-5.6, '#2b2d33']]) scooter(k, s, 2.5, 0.9, c);
          for (let i = 0; i < 3; i++) bike(k, 9.3 + i * 0.7, 2.8, 1.5 + 0.3 * (dice(i * 7) - 0.5), cols[i + 1]);
        });
        k.cube(-9, -6.6, H - 0.12, H + 0.8, -4.4, -2, look.tones[0]); F(-8.4, -7.2, H + 0.25, H + 0.62, -1.98, '#4f4a42'); for (const s of [1, 1.9, 2.8]) tank(k, s, -6, T - 0.1); k.cube(3.6, 6.2, T - 0.12, T + 1.2, -7.5, -4.6, look.tones[0]); pane(k, 4.2, 5.4, T + 0.35, T + 0.95, -4.6);
      });
      k.at(east); { const L = east.h; exact(k, () => { F(L - 2.6, L, 0, H, 0, wall); for (const [c, d] of [[0.42, 1.78], [1.84, 3.4], [3.46, H]]) k.cube(L - 2.55, L - 0.05, c, d, 0, 0.09, look.tones[c > 2 ? 1 : 0]); patchwork(k, -L + 0.1, L - 2.6, 7, 0, look); F(-L, -L + 0.1, 0, H, 0, wall); }); k.box(-L, L, H - 0.14, H + 0.04, -0.15, 0.03, cope); }
      k.at(south); { const L = south.h; exact(k, () => { F(-L, -Q + 0, 0, T, 0, wall); for (const [a, b, c, d] of [[-L + 0.05, -9.6, 0.42, 1.75], [-9.5, -Q, 1.84, 3.2], [-L + 0.05, -9.4, 3.3, T]]) k.cube(a, b, c, d, 0, 0.09, look.tones[1]); pane(k, -11.3, -9.9, 2, 3.05, 0); pane(k, -9, -7.7, 0.5, 1.5, 0); pane(k, -9, -7.7, 3.45, 4.4, 0);
        patchwork(k, -Q, 1, 6, 0, look, { H: T }); patchwork(k, 1, L - 0.1, 8, 0, look, { from: 2 }); F(L - 0.1, L, 0, H, 0, wall); k.cube(-L, 1, T - 0.14, T + 0.04, -0.15, 0.03, cope); k.cube(1, L, H - 0.14, H + 0.04, -0.15, 0.03, cope); }); }
      k.at(west); { const L = west.h, f = -L - O; exact(k, () => { F(f, L, 0, low, 0, wall); F(-L + 3.9, L, low, T, 0, wall); for (const [a, b, c, d] of [[f + 0.05, -1.6, 0.42, 1.68], [f + 0.05, -3.4, 1.75, 3.3], [-0.1, 2.6, 1.75, 3.2], [2.7, L - 0.05, 0.42, 1.68], [0.8, 3.6, 3.3, T]]) k.cube(a, b, c, d, 0, 0.09, look.tones[0]);
        pane(k, -3.2, -1.9, 1.95, 3, 0); pane(k, -1.4, 0, 0.5, 1.5, 0); pane(k, 2.9, 4.3, 1.95, 3, 0); pane(k, 1, 2.2, 0.5, 1.5, 0); pane(k, -1, 0.3, 3.5, 4.4, 0); pane(k, 4, 5.2, 3.5, 4.4, 0); k.cube(f, -L + 3.9, low - 0.12, low + 0.04, -0.15, 0.03, cope); k.cube(-L + 3.9, L, T - 0.14, T + 0.04, -0.15, 0.03, cope); }); }
      k.at(front);
    },
  },

  // New Boys Hostel: six floors. The lower ones are clad in grey stone slabs, the upper ones are painted yellow and cream. Open balconies set
  // deep into the walls, each floor with its own colour at the edges: blue, yellow, salmon, green. On the road to the west, a stone tower with
  // a garage below; beside it wide steps climb between grey walls, under a white concrete grid on yellow posts, past a round barred window
  // with a yellow rim. Motorbikes stand all along it
  'New Boys Hostel': {
    front: 4, walk: true, posts: [[-4, 13.9, 0.3], [-2.15, 13.9, 0.3], [-4, 10.4, 0.3], [-5.6, 12.2, 0.4], [-3.1, 12.8, 0.5], [2.2, 14.3, 0.5], [2.2, 13.2, 0.5], [3.3, 15.4, 0.4]],
    build(k) {
      const stone = '#c9cac9', joint = '#adaeae', cream = '#f2e3bb', yellow = '#eec069', H = k.H, F = H / 6, D = 0.62, top = H + 0.02;
      const EDGE = ['#5d86b8', '#e9bf35', '#cf7a63', '#a8644f', '#5d9a78', '#d08a66'], IN = ['#dfb262', '#e5b04c', '#c9705a', '#b5735c', '#7fa585', '#d4906a'];   // floor by floor: the edge over a balcony, and its sides
      const f = (a, b, c, d, o, col, kind) => k.face([[a, c, o], [b, c, o], [b, d, o], [a, d, o]], [0, 0, 1], col, kind);
      const side = (s, g, o0, o1, y0, y1, col, kind) => k.face([[s, y0, o0], [s, y1, o0], [s, y1, o1], [s, y0, o1]], [g, 0, 0], col, kind);
      const inner = new Set([14, 17, 18, 20, 31, 40, 46]);   // walls that no road looks at: fewer joints and bars
      // the thin joints between the stone slabs, on a face given by at(across, up), W wide, from y0 to y1
      const joints = (at, n, W, y0, y1, tall = 0.42, wide = 0.7) => k.small(() => { const r = Math.round((y1 - y0) / tall), e = (y1 - y0) / r; for (let i = 0; i < r; i++) { const y = y0 + i * e; if (i) k.face([at(0, y), at(W, y), at(W, y + 0.014), at(0, y + 0.014)], n, joint);
        if (W > 1) for (let x = wide * (0.25 + 0.5 * dice(i + W)); x < W - 0.1; x += wide) k.face([at(x, y), at(x + 0.014, y), at(x + 0.014, y + e), at(x, y + e)], n, joint); } });
      // a stretch of wall, stone below and painted above
      const clad = (a, b, y0, y1, o, cut, up = cream) => { if (y0 < cut) { f(a, b, y0, Math.min(y1, cut), o, stone); if (y1 - y0 > 2 && b - a > 0.45 && !inner.has(k.w.i)) joints((x, y) => [a + x, y, o + 0.014], [0, 0, 1], b - a, y0, Math.min(y1, cut), 0.56, 0.9); } if (y1 > cut) f(a, b, Math.max(y0, cut), y1, o, up); };
      // one column of balconies between a and b, over all floors, with doors and windows behind.
      const balconies = (a, b, cut) => {
        side(a, 1, -D, 0, 0, H, yellow); side(b, -1, -D, 0, 0, H, yellow); f(a, b, 0, H, -D, '#a9714f');
        const gap = inner.has(k.w.i) ? 0.34 : 0.22;
        for (let i = 0; i < 6; i++) { const y = i * F, c = y + 0.12, d = y + F - 0.2, m = (a + b) / 2;
          clad(a, b, d, Math.min(H, d + 0.32), 0, cut); if (!i) { f(a, b, 0, c, 0, stone); k.face([[a, c, 0], [b, c, 0], [b, c, -D], [a, c, -D]], [0, 1, 0], '#b5aa98'); } f(a, b, d - 0.1, d, 0.03, EDGE[i]);
          k.face([[a, d - 0.1, 0.03], [b, d - 0.1, 0.03], [b, d - 0.1, -D], [a, d - 0.1, -D]], [0, -1, 0], IN[i]);
          for (const g of [-1, 1]) { const x = m + g * (b - a) * 0.25; k.face([[x - 0.05, c + 0.36, -D + 0.015], [x + 0.5, c + 0.36, -D + 0.015], [x + 0.5, c + 1.02, -D + 0.015], [x - 0.05, c + 1.02, -D + 0.015]], [0, 0, 1], '#3b454b', 'glass', k.room(x, y)); }
          k.small(() => { side(a + 0.012, 1, -D, 0, c, d, IN[i]); side(b - 0.012, -1, -D, 0, c, d, IN[i]); f(m - 0.09, m + 0.09, c, c + 0.56, 0.012, IN[i]);
            f(a, b, c + 0.54, c + 0.58, -0.01, '#5a3a33'); for (let s = a + 0.09; s < b; s += gap) if (Math.abs(s - m) > 0.1) f(s, s + 0.022, c, c + 0.54, -0.03, '#5a3a33');
            for (const g of [-1, 1]) { const x = m + g * (b - a) * 0.25; f(x - 0.52, x - 0.14, c, c + 1.02, -D + 0.015, '#4c3026'); f(x - 0.5, x + 0.5, c + 1.1, c + 1.26, -D + 0.016, '#3a2b25'); f(x + 0.205, x + 0.245, c + 0.36, c + 1.02, -D + 0.03, '#e6e1d4'); }
            if (dice(a * 3 + i * 5 + k.w.i) < 0.4) { const x = a + 0.25 + (b - a - 1) * dice(i + a), w = 0.25 + 0.3 * dice(i * 3 + a); f(x, x + w, c + 0.2, c + 0.58, 0.012, ['#d8d9cf', '#6f9bbd', '#b9c7a5', '#c8b6a0'][Math.floor(dice(a + i * 9) * 4)]); } });   // washing over the rail
        }
      };      // a window with a thin hood in the floor's colour, and a narrow slit with a coloured inside
      const win = (s, i, w = 0.95) => { const y = i * F + 0.55; k.face([[s - w / 2, y, 0.02], [s + w / 2, y, 0.02], [s + w / 2, y + 0.72, 0.02], [s - w / 2, y + 0.72, 0.02]], [0, 0, 1], '#3b454b', 'glass', k.room(s, y)); k.face([[s - w / 2 - 0.05, y + 0.84, 0], [s + w / 2 + 0.05, y + 0.84, 0], [s + w / 2 + 0.05, y + 0.74, 0.18], [s - w / 2 - 0.05, y + 0.74, 0.18]], [0, 1, 0.6], EDGE[i]); k.face([[s - w / 2 - 0.05, y + 0.78, 0], [s + w / 2 + 0.05, y + 0.78, 0], [s + w / 2 + 0.05, y + 0.74, 0.18], [s - w / 2 - 0.05, y + 0.74, 0.18]], [0, -1, 0], EDGE[i]); k.small(() => { f(s - w / 2, s + w / 2, y + 0.02, y + 0.06, 0.04, '#8a6a58'); for (let q = s - w / 2 + 0.1; q < s + w / 2; q += 0.2) f(q, q + 0.02, y, y + 0.72, 0.035, '#8a6a58'); }); };
      const slit = (s, i) => k.small(() => { const y = i * F + 0.5; f(s - 0.15, s + 0.15, y, y + 0.66, 0.015, IN[i % 2 ? 2 : 1]); f(s - 0.06, s + 0.15, y, y + 0.6, 0.03, '#4a3a30'); });

      // every wall: balconies where there is room, windows on the quiet sides, blank stone with a yellow stair strip where it is short
      const quiet = new Set([1, 3, 9, 15, 41, 43, 19]);
      k.around((w) => { const i = w.i, h = w.h; if (i === 4 || i === 6) return;
        exact(k, () => {
          const cut = (i % 3 === 1 ? 3 : 4) * F;
          if (w.L < 2.9) { clad(-h, h, 0, H, 0, cut, yellow); return; }
          if (w.L < 3.9 || quiet.has(i)) { const n = Math.max(1, Math.floor(w.L / 2.6)), st = w.L / n; clad(-h, h, 0, H, 0, 3 * F, i % 2 ? yellow : cream); for (let q = 0; q < n; q++) for (let j = 0; j < 6; j++) if (j % 2 || q || w.L > 4) win(-h + (q + 0.5) * st, j, Math.min(0.95, st - 0.5)); return; }
          const n = Math.max(1, Math.round((w.L - 0.6) / 4.5)), st = (w.L - 0.6) / n, half = Math.min(1.6, st / 2 - 0.42); let x = -h;
          for (let q = 0; q < n; q++) { const m = -h + 0.3 + (q + 0.5) * st; clad(x, m - half, 0, H, 0, cut); for (let j = 0; j < 6; j++) if (m - half - x > 0.45) slit((x + m - half) / 2, j); balconies(m - half, m + half, cut); x = m + half; }
          clad(x, h, 0, H, 0, cut);
        }); });

      // ---- the west side by the road: balconies on the right, a strip of stair openings, the stone tower with its garage
      k.at(k.walls[6]); exact(k, () => {
        const h = k.h, a = -h - 0.5, b = 0.1, out = 0.75, cut = 3.55 * F; clad(b, b + 0.5, 0, H, 0, 0, yellow); balconies(b + 1.15, h - 0.42, 4 * F); clad(b + 0.5, b + 1.15, 0, H, 0, 4 * F); clad(h - 0.42, h, 0, H, 0, 4 * F);
        for (let i = 0; i < 6; i++) { f(b + 0.06, b + 0.5, i * F + 0.25, i * F + 1.3, 0.015, '#39332f'); slit(b + 0.84, i); }
        k.cube(b, b + 0.14, 0, H + 0.1, 0, out - 0.1, '#e6ac3c');
        const g0 = -1.35, g1 = -0.1, gh = 1.5;   // the garage
        for (const [p, q, c, d] of [[a, g0, 0, cut], [g1, b, 0, cut], [g0, g1, gh, cut]]) f(p, q, c, d, out, stone); joints((x, y) => [a + x, y, out + 0.014], [0, 0, 1], b - a, gh + 0.1, cut, 0.45, 0.8); joints((x, y) => [a + x, y, out + 0.014], [0, 0, 1], g0 - a, 0, gh + 0.1, 0.45, 0.8); f(a, b, cut, H + 0.5, out, '#f0cf87');
        side(a, -1, -3, out, 0, cut, stone); joints((x, y) => [a - 0.014, y, out - x], [-1, 0, 0], 3 + out, 0, cut, 0.45, 0.8); side(a, -1, -3, out, cut, H + 0.5, yellow); side(b, 1, 0, out, 0, H + 0.5, '#c9b58d'); k.cube(a, b, H + 0.26, H + 0.5, -3, out - 0.01, '#f0cf87'); k.cube(a - 0.02, b, cut - 0.03, cut + 0.03, -3, out + 0.03, '#a9a6a0');
        f(g0, g1, 0, gh, out - 0.7, '#211f1f'); side(g0, 1, out - 0.7, out, 0, gh, '#e0a844'); side(g1, -1, out - 0.7, out, 0, gh, '#8d8a86'); k.face([[g0, gh, out], [g1, gh, out], [g1, gh, out - 0.7], [g0, gh, out - 0.7]], [0, -1, 0], '#57534e'); k.cube(g0, g1, gh, gh + 0.09, out, out + 0.03, EDGE[0]);
        k.cube(-2.1, -1.75, 3.1, 3.42, out, out + 0.03, '#d9d9d6'); f(-2.05, -1.8, 3.15, 3.37, out + 0.045, '#33383b');
        k.cube(-h - 0.4, h, 0, 0.08, out, 1.75, '#b3a58f', 'slabs');
        k.small(() => { const cols = ['#26272b', '#3d78b8', '#2b2d33', '#a32f35', '#26272b', '#44474d', '#26272b']; for (let i = 0; i < 7; i++) if (i !== 3) (i % 3 ? moto : scooter)(k, -3.1 + i * 1.02, 1.3, 1.1 + 0.4 * (dice(i) - 0.5), cols[i]);
          k.cyl(-3.35, 1.05, 0.08, 1.3, 0.34, 0.1, '#33472b', 7); fans(k, -3.35, 1.05, 1, 1.9, 62, ['#7fa163', '#668c4e', '#93b272', '#557a44']); });
      });

      // ---- the entrance: at the back of the court, up the steps. o runs out towards the road
      k.at(k.front); const h = k.h, land = 1.1; exact(k, () => {
        // the back of the court: grey stone with the door in a yellow frame, balconies above
        const s0 = -h, s1 = h; f(s0, s1, 0, 3 * F, 0, stone); joints((x, y) => [s0 + x, y, 0.014], [0, 0, 1], 2 * h, land, 3 * F); f(s0, s1, 3 * F, H, 0, yellow); for (let i = 3; i < 6; i++) { win(-1.7, i, 1.4); win(1.4, i, 1.4); } win(-2, 2, 1.1); win(1.9, 2, 1.1);
        k.cube(-0.95, 0.95, land, land + 1.5, 0, 0.1, '#e9b23c'); k.window(0, land + 0.02, 1.6, 1.32, { frame: '#5b3a2a', nx: 4, ny: 2, fw: 0.07, glass: '#39332e', o: 0.12 });
        // the landing and the steps
        const e0 = 9.2, n = 13, w0 = -1.75, w1 = 1.7; k.cube(-4.3, w1, 0, land, 0, e0, '#b5b0a6', 'slabs'); for (let i = 0; i < n - 1; i++) k.cube(w0, w1, 0, land - (i + 1) * land / n, e0 + i * 0.34, e0 + (i + 1) * 0.34, i % 2 ? '#b9b0a0' : '#aea594');
        const end = e0 + (n - 1) * 0.34;
        // the high wall on the right, with the round window
        const W = [w1, 2.85, end + 0.6, 3.25]; k.cube(W[0], W[1], 0, W[3], 3, W[2], stone); joints((x, y) => [w1 - 0.014, y, W[2] - x], [-1, 0, 0], W[2] - 3, 0, W[3], 0.45, 0.8); joints((x, y) => [w1 + x, y, W[2] + 0.014], [0, 0, 1], W[1] - w1, 0, W[3], 0.45, 0.8); k.cube(W[0] - 0.05, W[1] + 0.02, W[3], W[3] + 0.1, 3, W[2] + 0.05, '#9a9790');
        const o = W[2] - 1.25, y = 1.35, ring = (r, x, seg = 20) => Array.from({ length: seg }, (_, i) => [x, y + Math.sin(i / seg * 6.2832) * r, o + Math.cos(i / seg * 6.2832) * r]);
        k.face(ring(0.5, w1 - 0.02), [-1, 0, 0], '#3c1d17'); for (let i = 0; i < 20; i++) { const A = ring(0.66, w1 - 0.14), B = ring(0.48, w1 - 0.14), C = ring(0.66, w1), E = ring(0.48, w1), j = (i + 1) % 20, t = (i + 0.5) / 20 * 6.2832; k.face([A[i], A[j], B[j], B[i]], [-1, 0, 0], '#ecb332'); k.face([A[i], A[j], C[j], C[i]], [0, Math.sin(t), Math.cos(t)], '#dca02a'); k.face([B[i], B[j], E[j], E[i]], [0, -Math.sin(t), -Math.cos(t)], '#c98f25'); }
        k.small(() => { for (let i = -2; i <= 2; i++) { const q = i * 0.16, l = Math.sqrt(0.48 * 0.48 - q * q); k.bar([w1 - 0.05, y - l, o + q], [w1 - 0.05, y + l, o + q], 0.045, 0.045, '#c2623a'); } });
        // the walls on the left: stone piers stepping down, one with a yellow side, then a low wall that curves away, with upright slats in it
        k.cube(w0 - 0.7, w0, 0, land + 0.95, e0 - 0.4, e0 + 0.9, stone); k.cube(w0 - 0.78, w0 + 0.04, land + 0.95, land + 1.05, e0 - 0.46, e0 + 0.96, '#9a9790'); k.cube(w0 - 0.85, w0 - 0.02, 0, 1.45, e0 + 0.9, e0 + 2.4, stone); k.cube(w0 - 0.9, w0 + 0.04, 1.45, 1.55, e0 + 0.85, e0 + 2.45, '#9a9790'); k.cube(w0 - 0.04, w0 + 0.015, 0.25, 1.42, e0 + 1, e0 + 2.3, '#e9b23c');
        k.cube(w0 - 1.5, w0 - 0.02, 0, 0.72, e0 + 2.4, end + 0.5, stone); k.cube(w0 - 1.56, w0 + 0.04, 0.72, 0.8, e0 + 2.35, end + 0.56, '#9a9790');
        for (let i = 0; i < 5; i++) { const p = (q) => { const t = q / 5 * 1.35; return [w0 - 0.9 - 2.9 * Math.sin(t), e0 - 0.9 + 2.7 * Math.cos(t)]; }, A = p(i), B = p(i + 1), H0 = 2.1, l = Math.hypot(B[0] - A[0], B[1] - A[1]), nx = -(B[1] - A[1]) / l, no = (B[0] - A[0]) / l, g = no < 0 ? -1 : 1, at = (t, y, q) => [A[0] + (B[0] - A[0]) * t + nx * g * q, y, A[1] + (B[1] - A[1]) * t + no * g * q];
          k.slab([[A[0], A[1]], [B[0], B[1]], [B[0] - nx * g * 0.3, B[1] - no * g * 0.3], [A[0] - nx * g * 0.3, A[1] - no * g * 0.3]], 0, H0, stone);
          k.face([at(0.16, 0.7, 0.02), at(0.84, 0.7, 0.02), at(0.84, 1.85, 0.02), at(0.16, 1.85, 0.02)], [nx * g, 0, no * g], '#3d3b38'); k.small(() => { for (let j = 0; j < 5; j++) k.bar(at(0.22 + j * 0.14, 0.7, 0.05), at(0.22 + j * 0.14, 1.85, 0.05), 0.055, 0.055, '#d2d0c8'); k.bar(at(0, H0 + 0.03, 0), at(1, H0 + 0.03, 0), 0.34, 0.08, '#9a9790'); }); }
        // the white concrete grid on yellow posts
        const P0 = -4.35, P1 = 2.95, O0 = 3, O1 = 14.1, Y = 4.75, white = '#ece9df';
        for (const s of [P0, -2.27, 0.35, P1 - 0.24]) k.cube(s, s + 0.24, Y - 0.42, Y, O0, O1, white); for (let i = 0; i < 6; i++) { const q = O0 + i * (O1 - O0 - 0.24) / 5; k.cube(P0, P1, Y - 0.4, Y + 0.02, q, q + 0.24, white); }
        k.cube(P0 - 0.12, P1, Y - 0.5, Y + 0.14, O1, O1 + 0.16, '#dedacd'); k.cube(P0 - 0.16, P0, Y - 0.5, Y + 0.14, O0, O1, '#dedacd');
        for (let i = 0; i < 22; i++) { const q = O0 + 0.3 + i * (O1 - O0 - 0.4) / 22; k.cube(P0, P1, Y - 0.14, Y - 0.02, q, q + 0.09, '#f1eee4'); }
        for (const [s, q, y0] of [[-4, 13.7, 0], [-2.15, 13.75, 0], [-4, 10.2, 0], [-2.15, 8.3, land], [-4, 6.6, land], [2.2, 13.4, 3.35], [2.2, 9.6, 3.35], [2.2, 5.8, 3.35]]) k.cube(s - 0.17, s + 0.17, y0, Y - 0.4, q - 0.17, q + 0.17, '#f5c76c');
        k.slab([[-4.5, end - 0.1], [3, end - 0.1], [3, 15.2], [-4.5, 15.2]], 0, 0.07, '#b3a58f', 'slabs');
        k.small(() => { bike(k, 1.15, end + 0.35, 1.2, '#b3262c'); bike(k, 0.5, end + 0.7, 1, '#2d5f9e'); const cols = ['#26272b', '#a32f35', '#44474d', '#26272b', '#3d78b8']; for (let i = 0; i < 4; i++) moto(k, -4.3 + i * 0.68, 14.6, 1.2 + 0.3 * (dice(i * 3) - 0.5), cols[i]); });
      });
      k.at(k.front);
    },
  },
};