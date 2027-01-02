// Animal facility, Earth Sciences, energy, water, old ecology building. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.
// a steel railing from spot a to spot b (each [s, y, o], y = the floor it stands on): n + 1 posts and a few thin rails
const rail = (k, a, b, n = 3, { up = 0.46, rows = 3, color = '#a9adb0', w = 0.02 } = {}) => k.small(() => {
  for (let j = 0; j < rows; j++) { const y = up * (1 - j * 0.3); k.bar([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], j ? w * 0.7 : w * 1.3, j ? w * 0.7 : w * 1.3, color); }
  for (let i = 0; i <= n; i++) { const t = i / n, p = [0, 1, 2].map((q) => a[q] + (b[q] - a[q]) * t); k.bar(p, [p[0], p[1] + up, p[2]], w * 1.2, w * 1.2, color); }
});
// painted kerb stones along a line of spots [s, o]: one colour, then the other
const kerb = (k, line, colors, { len = 0.46, w = 0.13, h = 0.13 } = {}) => {
  let n = 0; for (let i = 0; i < line.length - 1; i++) { const [a, b] = line[i], [c, d] = line[i + 1], L = Math.hypot(c - a, d - b), m = Math.max(1, Math.round(L / len));
    for (let j = 0; j < m; j++) k.bar([a + (c - a) * j / m, h / 2, b + (d - b) * j / m], [a + (c - a) * (j + 1) / m, h / 2, b + (d - b) * (j + 1) / m], w, h, colors[n++ % colors.length]); }
};
// a stone window with closed wooden shutters: a white painted edge, two leaves with louvres, a stone sill and lintel
const shutters = (k, s, y, W, H, color, { dark = '#1f2a26', edge = '#d9d5ca', stone = '#a8a08f' } = {}) => {
  k.box(s - W / 2, s + W / 2, y, y + H, 0, 0.03, edge); k.box(s - W / 2 + 0.05, s + W / 2 - 0.05, y + 0.03, y + H - 0.05, 0.03, 0.05, color);
  k.box(s - W / 2 - 0.12, s + W / 2 + 0.12, y - 0.1, y, 0, 0.12, stone); k.box(s - W / 2 - 0.1, s + W / 2 + 0.1, y + H, y + H + 0.14, 0, 0.07, stone);
  k.small(() => { k.box(s - 0.012, s + 0.012, y + 0.03, y + H - 0.05, 0.05, 0.062, dark); for (const d of [-1, 1]) for (let z = y + 0.12; z < y + H - 0.12; z += 0.085) k.box(s + d * W / 4 - W / 4 + 0.09, s + d * W / 4 + W / 4 - 0.09, z, z + 0.012, 0.05, 0.06, dark); });
};
export const DESIGNS_J = {
  // Centre for Earth Sciences: two floors of warm yellow walls, a red ribbed sheet hood sloping over every row of windows, and a porch two floors
  // high on black stone columns. The name is in brass on a green stone beside it, and in dark letters on a grey board over the glass doors
  'Centre for Earth Sciences': {
    door: 2.7, walk: true, posts: [[1.15, 2.1, 0.3], [4.25, 2.1, 0.3]],
    plants: () => [[-4.1, 1.15, 0.26], [-3.5, 1.2, 0.3], [-2.9, 1.1, 0.24], [-2.3, 1.15, 0.28], [5.2, 0.6, 0.3], [5.8, 0.65, 0.34]],
    build(k) {
      const wall = '#f3dda4', pale = '#f8ebc4', red = '#cc4a45', black = '#22262b', H = k.H, F = k.F, P = 2.7, W = 1.8;   // P: middle of the porch, W: half its width
      k.skin('plaster', wall);
      k.around(() => {
        const { step, edges, mids } = k.bays(1.55), right = k.isFront ? P - W - 0.05 : k.h;   // the rows of windows stop at the porch
        k.box(-k.h, k.h, 0, 0.16, 0, 0.05, '#b9a780'); k.box(-k.h, k.h, H - 0.1, H + 0.1, 0, 0.14, pale);
        for (let f = 0; f < k.floors; f++) {
          const y = f * F, foot = y + 0.52, head = y + 1.2;
          for (const s of mids) { if (s + step / 2 > right + 0.2) continue;
            k.window(s, foot, step - 0.34, head - foot, { frame: '#4c463f', nx: 3, fw: 0.035, glass: '#2c3230', grille: '#3a3632', sill: pale }); }
          // the hood: ribbed red sheet on sloping brackets, cut off at the porch
          for (const [a, b] of k.isFront ? [[-k.h, P - W]] : [[-k.h, k.h]]) { k.prism(a, b, [[0, y + 1.78], [0.62, y + 1.38], [0.62, y + 1.34], [0, y + 1.72]], red, 'sheet'); k.box(a, b, y + 1.24, y + 1.34, 0.44, 0.56, wall); }
          for (const s of edges) if (s < right + 0.01) k.prism(s - 0.07, s + 0.07, [[0, y + 0.86], [0.1, y + 0.86], [0.5, y + 1.26], [0, y + 1.5]], wall);
        }
      });
      // right of the porch: a plain wall with one small window under its own little hood
      k.window(5.3, F + 0.5, 0.42, 0.62, { frame: '#4c463f', nx: 1, glass: '#2c3230', grille: '#3a3632' }); k.prism(4.95, 5.65, [[0, F + 1.48], [0.34, F + 1.26], [0.34, F + 1.22], [0, F + 1.42]], red, 'sheet');
      // the porch: black polished columns, a white ceiling, yellow beams, a skirt of red sheet round the top
      const D = 2.4, top = H - 0.12; for (const s of [P - W + 0.25, P + W - 0.25]) k.box(s - 0.2, s + 0.2, 0, top, D - 0.5, D - 0.1, black, 'slabs');
      k.box(P - W, P + W, top, top + 0.06, 0, D, '#f2ead9'); for (const s of [P - W + 0.08, P + W - 0.08]) k.box(s - 0.08, s + 0.08, top - 0.16, top + 0.2, 0, D, wall); k.box(P - W, P + W, top - 0.02, top + 0.2, D - 0.14, D, wall);
      k.prism(P - W - 0.14, P + W + 0.14, [[0, top + 0.72], [D - 0.5, top + 0.6], [D + 0.22, top + 0.12], [D + 0.22, top + 0.07], [0, top + 0.2]], red, 'sheet');
      // behind it: a glass screen above, the grey name board, four glass doors, a red ramp
      const back = '#d8cba6'; k.box(P - W + 0.1, P + W - 0.1, 0.06, top, 0, 0.03, back);
      k.window(P, 1.72, 2 * W - 0.9, top - 1.9, { frame: '#cfc6b0', nx: 4, ny: 3, fw: 0.04, glass: '#6f6a55', o: 0.045 });
      k.box(P - 1.35, P + 1.35, 1.44, 1.7, 0.03, 0.1, '#8d938f'); k.letters('CENTRE FOR EARTH SCIENCES', P, 1.57, 2.5, 0.17, 0.106, '#2b3233');
      k.window(P, 0.08, 2.7, 1.34, { frame: '#23272a', nx: 4, fw: 0.05, glass: '#59604f', o: 0.045 });
      k.box(P - W - 0.1, P + W + 0.1, 0, 0.05, 0, D + 0.3, '#b7ad9b', 'slabs'); k.prism(P - 0.9, P + 0.9, [[0.1, 0.05], [0.1, 0.13], [0.5, 0.13], [1.9, 0.055], [1.9, 0.05]], '#b4543f');
      if (k.door.to) k.box(P - 1.5, P + 1.5, 0, 0.032, D + 0.3, Math.max(D + 0.4, k.door.to + 0.1), '#a8a093', 'slabs');
      // the name stone: grey granite blocks round a green panel with brass letters
      k.box(-4.35, -2.15, 0, 1, 1.55, 1.8, '#c9c6bf', 'slabs'); k.box(-4.2, -2.3, 0.2, 0.86, 1.8, 1.815, '#27483a'); k.letters('CENTRE FOR\nEARTH SCIENCES', -3.25, 0.54, 1.5, 0.4, 1.822, '#c08f45');
    },
  },

  // Central Animal Facility: a front of black glass, four floors high, with a wide white band like an upside-down U on it and a small low one
  // over the ramp. The door sits deep in the left corner under the grey name board. The side along the drive is a plain pale wall with a bay
  // hanging out of it, and a bridge to a white block that stands on round grey columns. Green and yellow kerb stones go round the lawn.
  // (door: 1 is a spot in the middle of the front, not the door itself, so that no tree grows in front of the white band)
  'Central Animal Facility': {
    door: 1, bare: true, walk: true, front: 0, posts: [[-9.6, -0.9, 0.3], [-9.6, -4.2, 0.3], [-9.6, -7.4, 0.3], [-3.2, 1.9, 0.3], [-1.2, 1.9, 0.3], [0.8, 1.6, 0.4]],
    plants: () => [[-5.9, 3.6, 0.26], [-6.3, 4.5, 0.3], [-7.1, 5.6, 0.28], [-8, 6.7, 0.32], [-9, 7.6, 0.28], [2.6, 1.5, 0.3], [4.3, 1.45, 0.34]],
    build(k) {
      const H = k.H, F = k.F, up = 0.42, white = '#eaeef3', wall = '#dfe0df', grey = '#8f9395', black = '#1a161f', dark = [0, -0.07, 1], steel = '#aeb2b4', yellow = '#d9a32f', green = '#2f7d68';
      // ---- the glass front, pane by pane (so that at night only some rooms are lit); the doorway is left open
      const L = -5.28, R = 5.22, cols = 12, cw = (R - L) / cols, rows = 8, rh = (H - up) / rows, door = [-5.2, -3.53, up, 1.38];
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) { const a = L + i * cw, y = up + j * rh, b = a + cw, t = y + rh; if (b < door[1] + 0.3 && t < 1.75) continue;
        k.face([[a, y, 0], [b, y, 0], [b, t, 0], [a, t, 0]], dark, black, 'glass', k.room(a * 1.9, y) < 0.25 ? 0.3 : 0.8); }   // dark: the panes look a little down, so they mirror the trees, not the sky
      k.small(() => { for (let i = 1; i < cols; i++) k.box(L + i * cw - 0.01, L + i * cw + 0.01, i < 3 ? 2 : up, H, 0, 0.012, '#30363c'); for (let j = 1; j < rows; j++) k.box(j < 2 ? door[1] : L, R, up + j * rh - 0.01, up + j * rh + 0.01, 0, 0.012, '#30363c'); });
      // the white bands, with fine joints between their panels
      const band = (a, b, y, t) => { k.box(a, b, y, t, 0, 0.13, white); k.small(() => { if (b - a > t - y) for (let s = a + 0.75; s < b - 0.2; s += 0.75) k.box(s - 0.006, s + 0.006, y, t, 0.13, 0.134, '#b9b8b3'); else for (let z = y + 0.62; z < t - 0.2; z += 0.62) k.box(a, b, z - 0.006, z + 0.006, 0.13, 0.134, '#b9b8b3'); }); };
      band(L, 1.05, H - 1.12, H - 0.36); band(0.2, 1.05, up, H - 1.12); band(L, -0.25, 1.66, 2.1); band(-0.72, -0.25, up, 1.66);
      k.box(-5.5, L, 0, H + 0.1, -0.02, 0.1, '#c9c8c3'); k.box(R, 5.5, 0, H + 0.1, -0.02, 0.16, grey); k.box(-3.5, -3.36, up, H - 0.36, 0.13, 0.24, '#a3a7a9'); k.box(-5.5, 5.5, H - 0.02, H + 0.1, -0.2, 0.1, '#777b7d');
      // ---- the doorway: a small room cut into the corner, a yellow wall with a yellow notice, a red door frame, the grey board above
      const [a, b, y0, y1] = door, D = -1.05; k.box(L, door[1] + 0.07, y1, 1.66, 0, 0.3, '#7d8284'); k.letters('CENTRAL ANIMAL FACILITY', (L + b) / 2 + 0.02, 1.52, 1.64, 0.15, 0.306, '#f3f3f0');
      k.face([[a, y0, D], [b, y0, D], [b, y1, D], [a, y1, D]], [0, 0, 1], '#c3ab7c'); k.face([[a, y0, D], [a, y0, 0], [a, y1, 0], [a, y1, D]], [1, 0, 0], '#cbb27f'); k.face([[b, y0, D], [b, y0, 0], [b, y1, 0], [b, y1, D]], [-1, 0, 0], '#4a4f52'); k.face([[a, y1, D], [b, y1, D], [b, y1, 0], [a, y1, 0]], [0, -1, 0], '#d5d1c7'); k.face([[a, y0, D], [b, y0, D], [b, y0, 0], [a, y0, 0]], [0, 1, 0], '#6a5a52');
      k.cube(-4.62, -3.62, y0, y0 + 0.9, D, D + 0.06, '#6b2e2a'); k.face([[-4.54, y0 + 0.02, D + 0.075], [-3.7, y0 + 0.02, D + 0.075], [-3.7, y0 + 0.82, D + 0.075], [-4.54, y0 + 0.82, D + 0.075]], [0, 0, 1], '#3b4a42', 'glass', 0.3); k.small(() => k.cube(-4.14, -4.1, y0, y0 + 0.82, D + 0.075, D + 0.1, '#6b2e2a')); k.cube(-5.08, -4.8, 0.82, 1.1, D, D + 0.03, '#d8c43a');
      // ---- landing, five steps down to the lawn, and the ramp: one run along the glass, a turn, one run back
      k.box(-5.5, 5.5, 0, up, 0, 0.3, '#8d8b86'); k.box(-5.45, -3.4, 0, up, 0.3, 0.95, '#7c6f68', 'slabs'); k.steps(-4.45, 1.75, 5, 0.95, { rise: up / 5, run: 0.17, color: '#857871' });
      k.face([[-3.4, up, 0.3], [0.9, 0.22, 0.3], [0.9, 0.22, 0.95], [-3.4, up, 0.95]], [0, 1, 0], '#a09d96'); k.face([[-3.4, 0, 0.95], [0.9, 0, 0.95], [0.9, 0.22, 0.95], [-3.4, up, 0.95]], [0, 0, 1], '#93908a'); k.box(0.9, 1.7, 0, 0.22, 0.3, 1.66, '#a09d96');
      k.face([[-3.2, 0.03, 1], [0.9, 0.22, 1], [0.9, 0.22, 1.62], [-3.2, 0.03, 1.62]], [0, 1, 0], '#a8a59d'); k.face([[-3.2, 0, 1.62], [0.9, 0, 1.62], [0.9, 0.22, 1.62], [-3.2, 0.03, 1.62]], [0, 0, 1], '#93908a');
      const o4 = { rows: 4, color: steel, w: 0.022 }; rail(k, [-3.35, up, 0.92], [0.95, 0.22, 0.92], 5, o4); rail(k, [-3.1, 0.03, 1.6], [1.66, 0.22, 1.6], 6, o4); rail(k, [1.66, 0.22, 0.35], [1.66, 0.22, 1.6], 2, o4); for (const s of [-5.36, -3.54]) { rail(k, [s, up, 0.1], [s, up, 0.95], 1, o4); rail(k, [s, up, 0.95], [s, 0.02, 1.72], 2, o4); }
      k.cube(1.9, 5.4, 0, 0.3, 1.75, 1.9, '#bdb9b0'); k.cube(5.25, 5.4, 0, 0.3, 0.3, 1.75, '#bdb9b0'); k.cube(0.9, 2.3, 0, 0.16, 4.4, 5.1, '#c6c1b5');
      // ---- the other walls: pale plaster; the long wall on the drive is almost blank
      const win = (s, y, W, h, o) => k.window(s, y, W, h, { frame: '#f2f2ee', nx: 1, ny: 2, fw: 0.045, glass: '#7f9a98', surround: ['#eceae4', 0.05, 0.05], ...o });
      for (const i of [1, 2, 3]) { k.at(k.walls[i]); k.face([[-k.h, 0, 0], [k.h, 0, 0], [k.h, H, 0], [-k.h, H, 0]], [0, 0, 1], wall); k.box(-k.h, k.h, H - 0.02, H + 0.2, -0.2, 0.05, '#cfccc4'); k.box(-k.h, k.h, 0, 0.16, 0, 0.04, '#b7b2a6');
        if (i < 3) { k.small(() => { for (let f = 1; f < 4; f++) k.box(-k.h, k.h, f * F - 0.01, f * F + 0.01, 0, 0.008, '#b5b1a7'); }); for (const s of k.bays(2.5).mids) for (let f = 0; f < 4; f++) win(s, f * F + 0.55, 0.62, 0.78); } }
      k.at(k.walls[3]); k.small(() => { for (const y of [1.55, 2.5, 3.5, 4.6, 5.6]) k.box(-0.7, k.h, y, y + 0.014, 0, 0.008, '#b0ada4'); k.bar([-0.6, 2.3, 0.05], [k.h, 2.9, 0.05], 0.025, 0.025, '#5d5f5f'); });
      k.box(-0.86, -0.66, 0, H, 0, 0.14, '#c9c6be'); win(-0.3, 4, 0.34, 0.62); k.box(-3, -0.95, 0.1, 1.5, 0, 0.02, '#6d6a66');
      // the bay hanging out of it, its foot cut off at a slant, a window on both faces of every floor
      k.prism(-3, -0.95, [[0, 1.55], [0.95, 1.95], [0.95, H - 0.5], [0, H - 0.5]], '#e6e3db'); for (const y of [2.55, 4.2]) { win(-1.95, y, 0.62, 0.95, { o: 0.975, surround: null }); for (const d of [0]) { k.face([[-0.935, y, 0.3], [-0.935, y, 0.72], [-0.935, y + 0.95, 0.72], [-0.935, y + 0.95, 0.3]], [1, 0, 0], '#7f9a98', 'glass', 0.8); k.small(() => { for (const o of [0.3, 0.49, 0.68]) k.cube(-0.95, -0.915, y, y + 0.95, o, o + 0.04, '#f2f2ee'); for (const z of [y, y + 0.46, y + 0.91]) k.cube(-0.95, -0.915, z, z + 0.04, 0.3, 0.72, '#f2f2ee'); }); } }
      // the bridge over the drive, and the white block on its columns with a small window in its end wall
      const B = 3.7; k.cube(-4.6, -3.1, 2.9, 4.3, 0, B, '#e6e3db'); k.cube(-3.11, -3.07, 3.45, 3.75, 1.3, 2.4, '#6f8a88'); k.cube(-4.6, 4.5, 2.75, 5.2, B, 7.3, '#e6e3db'); k.cube(-4.7, 4.6, 5.2, 5.32, B - 0.1, 7.4, '#cfccc4');
      for (const s of [3.85, 0.55, -2.65]) { k.cyl(s, B + 0.4, 0, 2.75, 0.2, 0.2, '#a5a8a8', 12); }
      k.cube(4.49, 4.53, 3.8, 4.25, B + 0.4, B + 1.05, '#5f8a92'); for (const s of [2.2, -1]) k.cube(s - 0.4, s + 0.4, 3.7, 4.4, B - 0.03, B + 0.01, '#5f8a92');
      // under the block: a cream ground floor behind a wall with red lattice panels and a blue door
      const c = '#dcc9a6'; k.cube(-4.5, 4.1, 0, 2.75, 6.45, 7.25, '#e0d0b0'); for (const s of [2.9, 0.4, -2.6]) k.cube(s - 0.3, s + 0.3, 1.85, 2.4, 6.42, 6.46, '#6f8a88'); k.cube(-4.5, 4.2, 0, 0.62, 6.1, 6.3, c); k.cube(-4.5, 4.2, 1.45, 1.6, 6.05, 6.35, '#b5695a'); for (let i = 0; i < 6; i++) { const s = 4.1 - i * 1.6; k.cube(s - 0.14, s + 0.14, 0, 1.45, 6.02, 6.36, c); if (i < 5 && i !== 3) k.cube(s - 1.46, s - 0.14, 0.62, 1.45, 6.16, 6.24, '#a2503f', 'jaali'); } k.cube(-2.18, -0.84, 0, 1.45, 6.12, 6.2, '#3d8fa8');
      // the drive between them, its footpath, and the curve out to the road
      k.cube(-4.7, 4.75, 0, 0.05, 0.04, 0.8, '#b3ab9a', 'slabs');
      k.at(k.front); k.raw = true; const drive = [[-7.35, -9.7], [-7.35, 0], [-7.6, 1.8], [-8.6, 4], [-10.3, 6.4], [-11.6, 8], [-12, 9.3]], side = (d) => drive.map(([s, o], i) => { const p = drive[Math.max(0, i - 1)], q = drive[Math.min(drive.length - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [s - (q[1] - p[1]) / l * d, o + (q[0] - p[0]) / l * d]; });
      const l = side(1.05), r = side(-1.05); for (let i = 0; i < drive.length - 1; i++) k.face([[l[i][0], 0.035, l[i][1]], [r[i][0], 0.035, r[i][1]], [r[i + 1][0], 0.035, r[i + 1][1]], [l[i + 1][0], 0.035, l[i + 1][1]]], [0, 1, 0], '#77756f'); k.raw = false;
      kerb(k, [[-6.15, 1.9], ...side(-1.15).slice(3, 6), [-9.9, 8.6], [-8.6, 8.9], [-4.4, 8.9]], [yellow, green], { len: 0.5 });
      // the bed of low orange and green leaves inside the kerb
      const any = (i, n) => { const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453; return v - Math.floor(v); };   // looks like chance, but the same every time
      k.small(() => { for (let i = 0; i < 48; i++) { const s = -9.5 + any(i, 1) * 5, o = 7.75 + any(i, 2) * 0.9, c = ['#a86a44', '#7d8f48', '#b08347', '#748c44', '#6a8240'][Math.floor(any(i, 5) * 5)];
        for (let j = 0; j < 8; j++) { const t = j * 0.79 + i, q = 0.1 + any(i, j) * 0.12; k.bar([s, 0.02, o], [s + Math.cos(t) * q, 0.14 + any(j, i) * 0.16, o + Math.sin(t) * q], 0.05, 0.02, c); } } });
      // ---- the roof: a grey terrace, the glass stair tower in the front corner, cooling boxes
      k.raw = true; k.slab([[-5.5, 0], [5.5, 0], [5, -10], [-6, -9.5]], H - 0.01, H + 0.02, '#c4bfb3'); k.raw = false; const T = H + 1.95; k.cube(-5.4, -1.7, H, T, -4.6, -0.25, '#d3d1ca'); k.cube(-5.48, -1.62, T, T + 0.1, -4.7, -0.16, '#8b8f91');
      for (let i = 0; i < 4; i++) for (const y of [H + 0.1, H + 1.02]) k.face([[-5.3 + i * 0.89, y, -0.235], [-4.43 + i * 0.89, y, -0.235], [-4.43 + i * 0.89, y + 0.89, -0.235], [-5.3 + i * 0.89, y + 0.89, -0.235]], [0, -0.2, 1], black, 'glass', 0.8); k.face([[-1.68, H + 0.2, -0.8], [-1.68, H + 0.2, -3], [-1.68, T - 0.2, -3], [-1.68, T - 0.2, -0.8]], [1, 0, 0], black, 'glass', 0.9);
      for (const [s, o] of [[1.5, -3], [2.9, -3], [1.5, -6.5], [3.4, -7], [-2.5, -7.5]]) k.cube(s - 0.4, s + 0.4, H, H + 0.5, o - 0.3, o + 0.3, '#bfc2c0');
    },
  },

  // Interdisciplinary Centre for Energy Research: cream walls with strips of grey stone blocks running up between the windows and a wide cream
  // band at every floor. The entrance stands forward between two stone piers: two maroon columns from top to bottom, maroon doors set
  // deep behind them, and a maroon board (its words cannot be read in the video, so it is left plain). Near the road the real lawn
  // sign: a maroon frame, a weathered stone panel and big steel letters ICER, behind a low iron fence
  'Interdisciplinary Centre for Energy Research': {
    door: 1.5, posts: [[0.57, 0.55, 0.22], [2.43, 0.55, 0.22], [-0.5, 0.35, 0.3], [3.5, 0.35, 0.3], [-2.5, 8.65, 0.35], [-1.75, 8.65, 0.35], [-1, 8.65, 0.35]],
    plants: () => [[-0.9, 1.1, 0.26], [3.95, 1.1, 0.28], [4.7, 0.9, 0.3], [5.5, 0.95, 0.26], [-3.1, 8, 0.24], [-0.4, 8.1, 0.22]],
    build(k) {
      const cream = '#efe5cb', band = '#f4ecd6', stone = '#b3a997', maroon = '#873539', deep = '#62282b', F = k.F, H = k.H, Q = 1.5;
      k.skin('plaster', cream);
      k.around(() => {
        const { step, edges, mids } = k.bays(2.4), by = (s) => k.isFront && Math.abs(s - Q) < 2.35 + step / 2 - 0.3;   // by: this bay belongs to the entrance
        edges.forEach((s, i) => { if (i % 2 === 0 && !(k.isFront && Math.abs(s - Q) < 2.6)) k.post(s, 0.62, 0, H - 0.1, 0.07, stone, 'ashlar'); });
        k.box(-k.h, k.h, 0, 0.3, 0, 0.09, '#9d9384', 'ashlar'); for (let f = 1; f < k.floors; f++) k.box(-k.h, k.h, f * F - 0.3, f * F + 0.34, 0, 0.13, band); k.box(-k.h, k.h, H - 0.3, H + 0.1, 0, 0.2, band);
        const near = k.w.i > 3 && k.w.i < 11;   // the walls on the road side get the full windows, the others simpler ones
        for (const s of mids) { if (by(s)) continue; for (let f = 0; f < k.floors; f++) { const y = f * F + 0.42, W = step - 0.8;
          if (!near) { k.box(s - W / 2 - 0.07, s + W / 2 + 0.07, y, y + 0.93, 0, 0.03, maroon); k.window(s, y, W, 0.86, { frame: '#d6d1c4', nx: 3, fw: 0.045, glass: '#39454a', o: 0.05 }); continue; }
          k.window(s, y, W, 0.86, { frame: '#d6d1c4', nx: 3, fw: 0.045, glass: '#39454a', sill: band }); k.box(s - W / 2 - 0.07, s + W / 2 + 0.07, y + 0.86, y + 0.93, 0, 0.11, maroon);
          for (const d of [-1, 1]) k.box(s + d * (W / 2 + 0.035) - 0.035, s + d * (W / 2 + 0.035) + 0.035, y, y + 0.86, 0, 0.11, maroon); k.window(s + W / 3 - 0.02, y + 0.04, W / 3 - 0.05, 0.78, { frame: deep, nx: 1, ny: 3, fw: 0.05, glass: '#4a5353', o: 0.07 }); } }   // pale frames, with one dark maroon casement in each
      });
      // ---- the entrance: two stone piers, a cream upper part between them, two maroon columns in front
      const D = 0.55; for (const d of [-1, 1]) k.box(Q + d * 2 - 0.38, Q + d * 2 + 0.38, 0, H + 0.16, 0, D + 0.12, stone, 'ashlar');
      k.box(Q - 1.62, Q + 1.62, F - 0.3, H + 0.12, 0, D, cream); for (let f = 1; f < 4; f++) k.box(Q - 1.62, Q + 1.62, f * F - 0.3, Math.min(f * F + 0.34, H + 0.14), D, D + 0.05, band);
      for (const d of [-1, 1]) k.box(Q + d * 0.93 - 0.12, Q + d * 0.93 + 0.12, 0, H + 0.14, D + 0.05, D + 0.25, maroon);
      for (let f = 1; f < 3; f++) for (const d of [-1, 1]) k.window(Q + d * 1.33, f * F + 0.42, 0.46, 0.86, { frame: deep, nx: 1, ny: 3, fw: 0.05, glass: '#4a5557', o: D + 0.02 });
      k.window(Q, 2 * F + 0.42, 1.5, 0.86, { frame: deep, nx: 3, ny: 2, fw: 0.05, glass: '#4a5557', o: D + 0.02 });
      k.box(Q - 0.79, Q + 0.79, F + 0.44, F + 1.1, D, D + 0.09, '#8a6470'); k.box(Q - 0.76, Q + 0.76, F + 0.47, F + 1.07, D + 0.09, D + 0.102, '#6a3247');   // the board, without its words
      k.box(Q - 1.62, Q + 1.62, F - 0.46, F - 0.3, 0, D + 0.02, '#e3b67c'); k.box(Q - 1.62, Q + 1.62, 0, 0.2, 0, D + 0.3, '#9c5646'); k.box(Q - 1.05, Q + 1.05, 0, 0.1, D + 0.3, D + 0.56, '#9c5646');
      k.box(Q - 1.62, Q - 0.98, 0.2, F - 0.46, 0, 0.05, stone, 'ashlar'); k.box(Q - 0.98, Q - 0.3, 1.02, F - 0.46, 0, 0.06, '#8a2428'); k.box(Q - 0.98, Q - 0.3, 0.2, 1.02, 0, 0.03, '#4a3a34');
      k.window(Q - 0.64, 0.22, 0.62, 0.78, { frame: deep, nx: 1, ny: 2, fw: 0.06, glass: '#6b7673', o: 0.045 }); k.window(Q + 0.42, 0.22, 1.36, 0.98, { frame: deep, nx: 3, ny: 3, fw: 0.06, glass: '#6b7673', o: 0.045 }); k.window(Q + 1.36, 0.22, 0.44, 0.98, { frame: deep, nx: 1, ny: 3, fw: 0.06, glass: '#6b7673', o: 0.045 });
      // ---- the lawn sign: S = its middle, O = its face
      const S = -1.75, O = 8.75, red = '#93423f'; k.cube(S - 1.15, S + 1.15, 0, 0.14, O - 0.5, O + 0.12, '#a5604c', 'brick'); for (const d of [-1, 1]) k.cube(S + d * 1 - 0.11, S + d * 1 + 0.11, 0.14, 1.16, O - 0.42, O, red); k.cube(S - 1.11, S + 1.11, 1.16, 1.36, O - 0.42, O, red); k.cube(S - 1.14, S + 1.14, 1.36, 1.39, O - 0.45, O + 0.03, '#b0605a'); k.cube(S - 0.89, S + 0.89, 0.14, 1.16, O - 0.34, O - 0.16, '#747f84'); k.cube(S - 0.89, S + 0.89, 0.14, 0.42, O - 0.16, O - 0.148, '#8a836d'); k.cube(S - 0.89, S + 0.89, 0.42, 0.6, O - 0.16, O - 0.149, '#7f8179');
      // the four letters cut out of steel sheet, each one a shape standing 0.08 in front of the stone
      const steel = '#aea59b', y = 0.3, h = 0.72, a = O - 0.15, b = O - 0.05, P = (x, l) => l.map(([u, v]) => [x + u, y + v * h]);
      const arc = (r, q, from, to, n) => Array.from({ length: n + 1 }, (_, i) => { const t = (from + (to - from) * i / n) * Math.PI / 180; return [0.21 + Math.cos(t) * r, 0.5 + Math.sin(t) * q]; });
      k.plate(P(S - 0.76, [[0, 0], [0.13, 0], [0.13, 1], [0, 1]]), a, b, steel); k.plate(P(S - 0.55, [...arc(0.21, 0.5, 48, 312, 14), ...arc(0.09, 0.29, 312, 48, 14)]), a, b, steel);
      k.plate(P(S - 0.05, [[0, 0], [0.33, 0], [0.33, 0.18], [0.13, 0.18], [0.13, 0.41], [0.29, 0.41], [0.29, 0.59], [0.13, 0.59], [0.13, 0.82], [0.33, 0.82], [0.33, 1], [0, 1]]), a, b, steel);
      k.plate(P(S + 0.38, [[0, 0], [0.13, 0], [0.13, 0.38], [0.18, 0.38], [0.28, 0], [0.42, 0], [0.3, 0.42], [0.37, 0.52], [0.39, 0.7], [0.36, 0.88], [0.28, 0.98], [0.2, 1], [0, 1]]), a, b, steel, 'plaster', [P(S + 0.38, [[0.13, 0.55], [0.22, 0.55], [0.26, 0.69], [0.22, 0.83], [0.13, 0.83]])]);
      // the low iron fence with gold points, and its two stone posts
      for (const s of [-6.2, 0.45]) { k.cube(s - 0.16, s + 0.16, 0, 0.6, 9.45, 9.77, '#a89f90', 'ashlar'); k.cube(s - 0.22, s + 0.22, 0.6, 0.67, 9.39, 9.83, '#c4beb2'); }
      for (const z of [0.12, 0.42]) k.cube(-6.04, 0.29, z, z + 0.03, 9.6, 9.63, '#6b4334'); k.small(() => { for (let s = -5.9; s < 0.25; s += 0.15) { k.bar([s, 0, 9.615], [s, 0.5, 9.615], 0.016, 0.016, '#6b4334'); k.bar([s, 0.5, 9.615], [s, 0.55, 9.615], 0.022, 0.016, '#a88a42'); } });
    },
  },

  // Interdisciplinary Centre for Water Research: three floors of buff stone blocks with upright piers, a white ledge under every row of windows
  // and white rain pipes. Along the foot stands a cage of blue steel grille under a dusty corrugated sheet roof. The way in: a rough
  // stone wall with a brass plate between two glass doors in brown wood, a ramp with steel rails and pots of big striped leaves
  'Interdisciplinary Centre for Water Research': {
    door: -4.6, posts: [[-4.6, 0.3, 0.35], [-2.4, 0.7, 0.55], [-1.2, 0.7, 0.55], [0, 0.7, 0.55], [1.2, 0.7, 0.55], [2.4, 0.7, 0.55], [3.6, 0.7, 0.55], [4.8, 0.7, 0.55], [5.8, 0.7, 0.55]],
    build(k) {
      const block = '#c0aa8e', pier = '#b39d82', ledge = '#e9e4d8', plaster = '#d9ccb4', F = k.F, H = k.H;
      k.skin('ashlar', block);
      k.around(() => {
        const { step, edges, mids } = k.bays(3.1); k.box(-k.h, k.h, 0, 0.22, 0, 0.06, '#8f8273'); k.box(-k.h, k.h, H - 0.2, H + 0.1, 0, 0.26, plaster);
        edges.forEach((s, i) => { k.post(s, 0.36, 0, H - 0.2, 0.2, pier, 'ashlar'); if (i % 2 && s < k.h - 0.4) k.box(s + 0.2, s + 0.28, 0.1, H - 0.2, 0.1, 0.18, '#eceae3'); });
        for (const s of mids) for (let f = 0; f < k.floors; f++) { const W = step - 0.52, y = f * F + 0.6; if (k.isFront && f === 0) continue;
          k.box(s - step / 2 + 0.18, s + step / 2 - 0.18, y - 0.1, y, 0, 0.17, ledge); k.box(s - step / 2 + 0.18, s + step / 2 - 0.18, y + 0.84, y + 0.98, 0, 0.1, plaster);
          k.window(s, y, W, 0.84, { frame: '#52665b', nx: 4, fw: 0.045, glass: '#4b5a58' }); k.small(() => { for (const d of [-1, 1]) k.box(s + d * W * 0.37 - W * 0.07, s + d * W * 0.37 + W * 0.07, y + 0.05, y + 0.79, 0.028, 0.034, '#c9cfc8'); k.box(s - 0.03, s + 0.03, y, y + 0.84, 0.03, 0.07, '#d9d6cc'); }); }
      });
      // ---- the blue cage: A to B along the wall, D deep; the sheet roof slopes down over it
      const A = -2.88, B = 6.2, D = 1.2, blue = '#3273ba', back = '#64594c', n = 8, w = (B - A) / n; k.box(A, B, 0, 1.66, 0, 0.03, back); for (let i = 0; i < 3; i++) k.window(A + 1.6 + i * 3, 0.6, 2, 0.8, { frame: '#52665b', nx: 4, glass: '#333b3a', o: 0.05 });
      k.prism(A - 0.1, B + 0.05, [[0, 1.93], [D + 0.22, 1.43], [D + 0.22, 1.39], [0, 1.85]], '#d6cbb6', 'sheet'); k.box(A, B, 0, 0.05, 0, D + 0.05, '#a39b8e');
      const bars = (s0, s1, y0, y1, o) => k.box(s0, s1, y0, y1, o, o + 0.045, blue);
      for (let i = 0; i <= n; i++) { const s = Math.min(B - 0.05, A + i * w); bars(s, s + 0.05, 0.05, 1.45, D); } for (const y of [0.05, 1.06, 1.38]) bars(A, B, y, y + 0.05, D);
      for (const s of [A, B - 0.05]) { for (const y of [0.05, 1.06, 1.38]) k.box(s, s + 0.05, y, y + 0.05, 0.04, D, blue); for (const o of [0.4, 0.8]) k.box(s, s + 0.05, 0.05, 1.5, o, o + 0.045, blue); }
      for (const i of [2, 5]) { for (const s of [A + i * w + 0.08, A + (i + 1) * w - 0.06]) bars(s, s + 0.035, 0.1, 1.02, D + 0.046); bars(A + i * w + 0.08, A + (i + 1) * w - 0.02, 0.985, 1.02, D + 0.046); bars(A + i * w + 0.08, A + (i + 1) * w - 0.02, 0.1, 0.135, D + 0.046); }   // two gates
      k.small(() => { const c = '#3a78bd'; for (let s = A + 0.14; s < B; s += 0.142) k.box(s, s + 0.012, 0.1, 1.38, D + 0.015, D + 0.027, c); for (let y = 0.2; y < 1.36; y += 0.142) { k.box(A, B, y, y + 0.012, D + 0.01, D + 0.022, c); for (const s of [A + 0.02, B - 0.03]) k.box(s, s + 0.012, y, y + 0.012, 0.04, D, c); } for (let o = 0.16; o < D; o += 0.142) for (const s of [A + 0.02, B - 0.03]) k.box(s, s + 0.012, 0.1, 1.42, o, o + 0.012, c); });
      // ---- the way in, at the left end
      const up = 0.16, wood = '#4d2f22'; k.box(-5.95, -3.25, 0, F - 0.1, 0, 0.03, '#d5dccf'); k.box(-5.14, -4.06, 0, 1.6, 0, 0.34, '#b0907d', 'rubble'); for (const s of [-5.53, -3.67]) k.window(s, up, 0.74, 1.24, { frame: wood, nx: 1, fw: 0.09, glass: '#a9bdb2', o: 0.045 });
      k.small(() => { for (const s of [-5.28, -3.92]) k.box(s, s + 0.03, 0.62, 0.9, 0.08, 0.11, '#b08d4a'); k.box(-4.62, -4.14, 0.98, 1.2, 0.34, 0.365, '#6d5a30'); k.box(-4.6, -4.16, 1, 1.18, 0.365, 0.372, '#9a8249'); });
      k.box(-6, -3.1, 1.6, 1.74, 0, 1.15, plaster); k.box(-5.95, -3.3, 0, up, 0, 0.95, '#a6a8a0', 'slabs'); k.box(-3.3, -3.02, 0, up / 2, 0, 0.95, '#a6a8a0', 'slabs');
      k.face([[-5.95, up, 0.95], [-3.3, 0.02, 0.95], [-3.3, 0.02, 1.55], [-5.95, up, 1.55]], [0, 1, 0], '#9b9d96'); k.face([[-5.95, 0, 1.55], [-3.3, 0, 1.55], [-3.3, 0.02, 1.55], [-5.95, up, 1.55]], [0, 0, 1], '#8d8f88'); k.box(-6.2, -5.95, 0, up, 0, 1.55, '#a6a8a0', 'slabs');
      for (const o of [0.98, 1.53]) rail(k, [-5.93, up, o], [-3.34, 0.02, o], 4, { up: 0.44, w: 0.028, color: '#b9bcbd' }); rail(k, [-6.16, up, 0.1], [-6.16, up, 1.53], 2, { up: 0.44, w: 0.028, color: '#b9bcbd' });
      k.small(() => { for (const s of [-5, -4.2]) { k.cyl(s, 0.56, up, up + 0.17, 0.08, 0.12, '#8a7263', 8); for (let i = 0; i < 7; i++) { const t = i * 0.9 + s, q = 0.2 + (i % 3) * 0.05, z = up + 0.34 + (i % 3) * 0.1; k.bar([s, up + 0.16, 0.56], [s + Math.cos(t) * q, z, 0.56 + Math.sin(t) * q], i % 2 ? 0.1 : 0.08, 0.015, i % 3 ? '#7fa04c' : '#b6c27a'); } } });
    },
  },

  // Old Ecological Sciences building: three long floors of pinkish-buff blocks. On each floor a wide turquoise-green sunshade above the strip of
  // windows, a thinner green ledge below it, pale posts between the windows and dark red frames set back in the shade
  'Old Center for Ecological Sciences Building': {
    posts: [[-1.45, 1.15, 0.15], [1.45, 1.15, 0.15], [3.4, 1.2, 0.3], [3.9, 1.2, 0.3], [4.7, 1.2, 0.3], [5.2, 1.2, 0.3]],
    plants: () => [[-2.6, 0.75, 0.3], [-3.4, 0.8, 0.26], [-5, 0.75, 0.32], [-7.2, 0.8, 0.28], [-9, 0.75, 0.3], [2.5, 0.75, 0.28], [7.6, 0.8, 0.3], [9.1, 0.75, 0.3]],
    build(k) {
      const block = '#d6bea9', green = '#7cb5a4', low = '#639d8b', post = '#e0d2be', F = k.F, H = k.H, red = '#82453a';
      k.skin('ashlar', block);
      k.around(() => {
        const { step, edges, mids } = k.bays(1.95); k.box(-k.h, k.h, 0.1, 0.17, 0, 0.05, low);
        for (let f = 0; f < k.floors; f++) { const y = f * F, run = k.isFront && f === 0 ? [[-k.h, -1.7], [1.7, k.h]] : [[-k.h, k.h]];
          for (const [a, b] of run) k.box(a, b, y + 0.46, y + 0.6, 0, 0.34, low); k.box(-k.h, k.h, y + 1.33, f === k.floors - 1 ? H + 0.06 : y + F + 0.03, 0, 0.5, green); k.box(-k.h, k.h, y + 1.3, y + 1.33, 0, 0.47, '#e6dccb');
          for (const s of edges) if (!(k.isFront && f === 0 && Math.abs(s) < 1.7)) k.post(s, 0.26, y + 0.6, y + 1.3, 0.3, post);
          for (const s of mids) { if (k.isFront && f === 0 && Math.abs(s) < 1.5) continue; const W = step - 0.26; k.face([[s - W / 2, y + 0.6, 0.02], [s + W / 2, y + 0.6, 0.02], [s + W / 2, y + 1.3, 0.02], [s - W / 2, y + 1.3, 0.02]], [0, 0, 1], '#272b2a', 'glass', k.room(s, y + 1));
            k.window(s, y + 0.62, W * 0.56, 0.5, { frame: red, nx: 2, ny: 2, fw: 0.045, glass: '#4d5553', o: 0.045 }); k.small(() => { for (const z of [1.16, 1.22]) k.box(s - W / 2, s + W / 2, y + z, y + z + 0.012, 0.06, 0.072, '#4a423e'); for (let i = 1; i < 6; i++) k.box(s - W / 2 + i * W / 6, s - W / 2 + i * W / 6 + 0.012, y + 1.13, y + 1.29, 0.06, 0.07, '#4a423e'); }); } }
      });
      // the way in: a green slab on two pale posts, a dark red double door
      k.box(-1.7, 1.7, 1.33, 1.56, 0.5, 1.4, green); for (const s of [-1.45, 1.45]) k.box(s - 0.14, s + 0.14, 0.08, 1.33, 1.02, 1.3, post); k.box(-1.5, 1.5, 0.08, 1.3, 0, 0.03, '#4b3d35'); k.window(0, 0.1, 1.5, 1.14, { frame: red, nx: 2, ny: 3, fw: 0.07, glass: '#39423f', o: 0.045 }); for (const d of [-1.12, 1.12]) k.window(d, 0.5, 0.56, 0.74, { frame: red, nx: 1, ny: 2, fw: 0.05, glass: '#39423f', o: 0.045 }); k.box(-1.75, 1.75, 0, 0.08, 0, 1.5, '#b3aa9b', 'slabs');
      // two red slatted benches with green iron ends on the strip of lawn
      for (const c of [3.65, 4.95]) { for (const d of [-0.5, 0.5]) { k.cube(c + d - 0.03, c + d + 0.03, 0, 0.24, 1, 1.4, '#3c7a5c'); k.cube(c + d - 0.03, c + d + 0.03, 0.24, 0.5, 0.96, 1.03, '#3c7a5c'); } k.small(() => { for (let i = 0; i < 4; i++) k.cube(c - 0.52, c + 0.52, 0.22, 0.245, 1.05 + i * 0.095, 1.12 + i * 0.095, '#a3655a'); for (let i = 0; i < 3; i++) k.cube(c - 0.52, c + 0.52, 0.29 + i * 0.08, 0.35 + i * 0.08, 1.03, 1.055, '#a3655a'); }); }
    },
  },

  // Advanced Facility for Microscopy and Microanalysis: an old house of rough grey-buff stone under a tiled roof. Red and dark green shutters in
  // white painted window edges, stone sills, grey plank doors, a porch on thick stone pillars with a white rain pipe, and brick paving
  // with stone bollards behind a green and white kerb
  'Advanced Facility for Microscopy and Microanalysis': {
    posts: [[-1.55, 1.45, 0.24], [1.55, 1.45, 0.24], [-2.5, 2.1, 0.14], [2.5, 2.1, 0.14], [-4.6, 2.1, 0.14]],
    plants: () => [[3.4, 0.7, 0.3], [4.4, 0.75, 0.34], [5.2, 0.7, 0.28]],
    build(k) {
      const stone = '#ac9f89', smooth = '#a69b87', pale = '#b8ad99', F = k.F, H = k.H, red = '#7d3b38', green = '#31544a', GLASS = '#323d3c';
      k.skin('rubble', stone);
      k.around(() => {
        const { mids } = k.bays(2.1); k.box(-k.h, k.h, 0, 0.26, 0, 0.1, smooth, 'ashlar'); k.box(-k.h, k.h, F - 0.06, F + 0.08, 0, 0.09, pale); k.box(-k.h, k.h, H - 0.2, H - 0.06, 0, 0.14, pale); k.box(-k.h, k.h, H - 0.06, H + 0.03, 0, 0.37, '#6f5f4e');   // the last one: the boards under the eaves
        for (const d of [-1, 1]) k.post(d * k.h, 0.4, 0.26, H - 0.2, 0.06, pale, 'ashlar'); if (k.w.L > 6) k.box(k.h - 0.56, k.h - 0.48, 0.1, H - 0.1, 0.04, 0.12, '#e6e5df');
        mids.forEach((s, i) => { for (let f = 0; f < 2; f++) { if (k.isFront && f === 0 && Math.abs(s) < 1.9) continue; const y = f * F + 0.52, c = (i * 2 + f + k.w.i) % 5 < 2 ? red : green;
          if (k.isFront && f === 0 && i === 1) { k.box(s - 0.58, s + 0.58, 0.02, 1.3, 0, 0.12, '#44474a'); k.box(s - 0.7, s + 0.7, 1.3, 1.46, 0, 0.13, pale); k.small(() => { k.box(s - 0.01, s + 0.01, 0.04, 1.28, 0.12, 0.13, '#26282a'); for (const x of [-0.4, -0.2, 0.2, 0.4]) k.box(s + x, s + x + 0.008, 0.04, 1.28, 0.12, 0.126, '#313437'); k.box(s + 0.05, s + 0.08, 0.6, 0.75, 0.12, 0.16, '#8b8e90'); }); continue; }   // the grey plank doors
          if ((i + f * 2 + k.w.i) % 3) shutters(k, s, y, 0.86, 0.84, c, { stone: pale });
          else { k.window(s, y, 0.86, 0.84, { frame: '#e2dfd5', nx: 2, ny: 2, fw: 0.05, glass: GLASS, surround: ['#dcd8cd', 0.05, 0.03] }); for (const d of [-1, 1]) { k.box(s + d * 0.66 - 0.19, s + d * 0.66 + 0.19, y, y + 0.84, 0.03, 0.08, c); k.small(() => { for (let z = y + 0.1; z < y + 0.76; z += 0.085) k.box(s + d * 0.66 - 0.14, s + d * 0.66 + 0.14, z, z + 0.012, 0.08, 0.088, '#1f2a26'); }); } k.box(s - 0.56, s + 0.56, y - 0.12, y - 0.03, 0, 0.12, pale); } } });
      });
      // ---- the porch: two thick stone pillars, a stone beam, a small tiled roof, a dark doorway behind
      const D = 1.7; for (const s of [-1.55, 1.55]) { k.box(s - 0.24, s + 0.24, 0, 1.42, D - 0.5, D - 0.02, stone, 'rubble'); k.box(s - 0.28, s + 0.28, 0, 0.2, D - 0.54, D + 0.02, smooth); k.box(s - 0.28, s + 0.28, 1.32, 1.42, D - 0.54, D + 0.02, pale); }
      k.box(-1.83, 1.83, 1.42, 1.62, 0, D + 0.02, pale); k.prism(-2, 2, [[0, 2.14], [D + 0.22, 1.66], [D + 0.22, 1.6], [0, 1.64]], '#96553f', 'tiles'); k.box(1.84, 1.92, 0.05, 1.5, D - 0.2, D - 0.12, '#e6e5df');
      k.box(-1.5, 1.5, 0.12, 1.42, 0, 0.13, '#4a443c'); k.box(-0.62, 0.62, 0.14, 1.28, 0.13, 0.19, '#3f4644'); k.small(() => { for (const x of [-0.6, 0.02]) for (const [a, b] of [[0.22, 0.6], [0.68, 1.2]]) k.box(x + 0.05, x + 0.53, a, b, 0.19, 0.2, b > 1 ? '#5c6a66' : '#353b39'); }); for (const d of [-1, 1]) k.window(d * 1.08, 0.55, 0.52, 0.7, { frame: green, nx: 1, ny: 2, fw: 0.05, glass: GLASS, o: 0.14 }); k.box(-1.85, 1.85, 0, 0.12, 0, D + 0.1, '#a7a196', 'slabs');
      // the paved strip, the painted kerb and the stone bollards
      for (const [a, b] of [[-5.9, -1.85], [1.85, 2.9]]) { k.box(a, b, 0, 0.04, 0.1, 2.35, '#b1a28e', 'ashlar'); } kerb(k, [[-5.9, 2.42], [-0.95, 2.42]], ['#4d8a63', '#dedcd2'], { h: 0.16, len: 0.3 }); kerb(k, [[0.95, 2.42], [2.9, 2.42], [2.9, 0.3]], ['#4d8a63', '#dedcd2'], { h: 0.16, len: 0.3 });
      for (const s of [-4.6, -2.5, 2.5]) { k.cyl(s, 2.1, 0, 0.46, 0.085, 0.075, '#a29b8c', 8); k.cyl(s, 2.1, 0.46, 0.5, 0.075, 0.045, '#a29b8c', 8); }
    },
  },
};
