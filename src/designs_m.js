// Two buildings that face each other across Bank Road, from Faaz's own night videos, and two more from a daytime walk video. The parts (k.cube, k.bar, k.window...) are explained in
// src/design.js. Sizes are in units of 2 m: s along the front from its middle, y up, o out of the wall (less than 0: behind it).

// a tiled roof over a block: a slope to the front and one to the back. At each end either a third slope ('hip') or an upright three-cornered wall ('gable')
function tiled(k, s0, s1, o0, o1, y, rise, color, { e = 0.32, left = 'hip', right = 'hip', wall = '#d9a794', edge = '#b98574', verge = '#ddd5c8' } = {}) {
  const a = s0 - e, b = s1 + e, c = o1 + e, d = o0 - e, m = (c + d) / 2, half = (c - d) / 2, t = y + rise, r0 = a + (left === 'hip' ? half : 0), r1 = b - (right === 'hip' ? half : 0), was = k.raw;
  k.raw = true; k.cube(a, b, y - 0.09, y, d, c, edge);   // raw: keep the exact corners. The thin slab is the edge of the eaves and their underside
  k.face([[a, y, c], [b, y, c], [r1, t, m], [r0, t, m]], [0, half, rise], color, 'tiles'); k.face([[b, y, d], [a, y, d], [r0, t, m], [r1, t, m]], [0, half, -rise], color, 'tiles');
  for (const [kind, x, r, in1, way] of [[left, a, r0, s0, -1], [right, b, r1, s1, 1]]) {
    if (kind === 'hip') k.face([[x, y, d], [x, y, c], [r, t, m]], [way * rise, half, 0], color, 'tiles');
    else { k.face([[in1, y, d + e], [in1, y, c - e], [in1, t - rise * e / half, m]], [way, 0, 0], wall); for (const q of [c, d]) k.bar([x - way * 0.05, y + 0.03, q], [x - way * 0.05, t + 0.03, m], 0.14, 0.1, verge); }
  }
  k.small(() => k.bar([r0, t + 0.02, m], [r1, t + 0.02, m], 0.13, 0.09, '#8d5340')); k.raw = was;   // the ridge tiles
}
// a clipped bush in layers, like a spinning top (two stand before the pink building)
const layers = (k, s, o, tall) => { const leaf = '#5f8d3c', deep = '#4c7733'; k.cyl(s, o, 0, 0.16 * tall, 0.06, 0.06, '#6b5640', 6);
  for (const [y0, y1, r0, r1, c] of [[0.1, 0.24, 0.3, 0.42, deep], [0.24, 0.34, 0.42, 0.3, leaf], [0.38, 0.47, 0.28, 0.37, deep], [0.47, 0.56, 0.37, 0.27, leaf], [0.6, 0.68, 0.27, 0.34, deep], [0.68, 0.88, 0.34, 0.2, leaf], [0.88, 1, 0.2, 0.02, leaf]]) k.cyl(s, o, y0 * tall, y1 * tall, r0, r1, c, 10); };
// a clipped hedge from spot a to spot b, each [s, o]: a darker body and a lighter, slightly rounded top
const hedge = (k, a, b, h, w, body, top) => { k.bar([a[0], h * 0.45, a[1]], [b[0], h * 0.45, b[1]], w, h * 0.9, body); k.bar([a[0], h * 0.95, a[1]], [b[0], h * 0.95, b[1]], w * 0.78, h * 0.12, top); };

export const DESIGNS_M = {
  // The pink house opposite the Faculty Club: two low wings under red-brown tiles with the entrance between them, stone blocks at the corner, clipped
  // bushes on the lawn, a blue car shed at the side, and a taller pale grey block behind. The white sign on the wall is real
  'Archives and Publication Cell': {
    bare: true, door: -1.9, lamp: [-1.9, -0.55, 1.2], posts: [[-2.9, -0.5, 0.16], [-0.9, -0.5, 0.16]], open: [[-7.6, 7.8, 0, 5.4]],
    plants: () => [[0.9, 0.62, 0.34], [1.7, 0.6, 0.3], [2.5, 0.64, 0.36], [3.3, 0.6, 0.32], [4.1, 0.62, 0.36], [4.9, 0.6, 0.3], [5.7, 0.64, 0.36], [6.5, 0.6, 0.32], [8.3, 1.2, 0.5], [-4.1, 0.62, 0.28], [-6.9, 0.6, 0.28]],
    build(k) {
      const pink = '#dba693', foot = '#d8ccb4', tile = '#a5664e', maroon = '#6d3a31', grey = '#c6c3b9', Y = 1.56, back = -4.6;
      // the two wings, on a cream foot
      for (const [a, b] of [[-7.5, -3.2], [-0.6, 7.5]]) { k.cube(a, b, 0.46, Y, back, 0, pink); k.cube(a - 0.03, b + 0.03, 0, 0.46, back - 0.03, 0.03, foot); }
      tiled(k, -7.5, -3.2, back, 0, Y, 1, tile, { right: 'gable', wall: pink }); tiled(k, -0.6, 7.5, back, 0, Y, 1, tile, { left: 'gable', wall: pink });
      // between them, set back: the entrance under a lower roof, white posts, a lit ceiling, glass doors
      k.cube(-3.2, -0.6, 0, Y - 0.12, back, -1.3, '#e9dfd0'); tiled(k, -3.1, -0.7, back + 0.3, -0.45, Y - 0.12, 0.72, tile, { e: 0.02, left: 'gable', right: 'gable', wall: pink });
      k.cube(-3.2, -0.6, 0, 0.16, -1.3, 0.25, '#b5ada0', 'slabs'); for (const s of [-2.9, -0.9]) k.cube(s - 0.08, s + 0.08, 0.16, Y - 0.2, -0.58, -0.42, '#efebe2');
      k.window(-1.9, 0.18, 1.5, 1.14, { frame: maroon, nx: 3, fw: 0.06, glass: '#55605c', lit: true, o: -1.27 }); k.lamp(-1.9, Y - 0.3, 1.1, 0.09, -1.2);
      k.cube(-1.2, -0.72, 0.16, 1.3, -1.3, -1.26, '#8c3b34');
      // windows with brown-red frames: two in the left wing; in the right wing one near the door, then the plain wall with the sign
      for (const s of [-6.3, -4.5]) k.window(s, 0.56, 0.62, 0.78, { frame: maroon, nx: 2, fw: 0.06, glass: '#2b2a29', lit: false, grille: '#d9d2c6' });
      k.window(0.1, 0.52, 0.8, 0.86, { frame: '#54332d', nx: 2, fw: 0.05, glass: '#2f3534', grille: '#e6e1d6' });
      k.box(2.1, 3.3, 0.92, 1.38, 0, 0.05, '#f4f3ed'); k.small(() => { k.letters('Archives & Publication Cell', 2.72, 1.285, 1.02, 0.1, 0.056, '#3d5b3a');
        for (const [a, b, c, o] of [[1.235, 1.14, '#9a9265', 0.056], [1.17, 1.07, '#b4583f', 0.058], [1.03, 0.995, '#55803f', 0.056]]) k.face([[2.3, 1.262, o], [3.24, b, o], [3.24, a, o]], [0, 0, 1], c); });
      // stone blocks up the corner, long and short in turn
      for (let i = 0; i < 6; i++) { const w = i % 2 ? 0.2 : 0.36; k.box(7.5 - w, 7.52, 0.06 + i * 0.245, 0.285 + i * 0.245, 0, 0.05, '#cfc9bd'); }
      // the grey block behind: a lower part with a long row of windows under thin slats, and a taller plain part
      k.cube(-3.6, 1.2, 0, 3, -11.5, -6.9, grey); k.terrace(-3.6, 1.2, -11.5, -6.9, 3, { lip: 0.16, edge: '#cfccc3', floor: '#bd8a80' });
      k.cube(1.2, 7.5, 0, 3.85, -11.5, -6.6, grey); k.terrace(1.2, 7.5, -11.5, -6.6, 3.85, { lip: 0.16, edge: '#cfccc3', floor: '#bd8a80' });
      for (let i = 0; i < 5; i++) k.window(-2.95 + i * 0.84, 2.1, 0.7, 0.56, { frame: '#ece9e1', nx: 1, glass: '#2d3638', o: -6.87 });
      k.small(() => { for (let i = 0; i < 4; i++) k.cube(-3.3, 1, 2.76, 2.79, -6.85 + i * 0.14, -6.78 + i * 0.14, '#8b8d8a'); });
      k.cube(2, 2.9, 2.98, 3.06, -6.6, -6.25, '#c98f80'); k.window(2.45, 2.5, 0.66, 0.44, { frame: '#e2ddd2', nx: 2, glass: '#2d3638', o: -6.57 });
      k.cube(-3.2, 7.2, 0, 1.45, -6.95, back, '#cdbfae');   // what joins it to the wings
      // the sides and the back
      const S = k.walls[(k.front.i + 1) % 4], E = k.walls[(k.front.i + 2) % 4], N = k.walls[(k.front.i + 3) % 4];
      k.at(S); k.window(-3.4, 0.56, 0.7, 0.78, { frame: maroon, nx: 2, fw: 0.06, glass: '#2b2a29' }); for (const y of [0.6, 2.2]) for (const s of [1.9, 3.3, 4.7]) k.window(s, y, 0.72, 0.8, { frame: '#e2ddd2', nx: 2, glass: '#2d3638', hood: [grey, 0.28, 0.05, 0.08] });
      // the blue car shed: a thin sloping sheet on posts
      k.face([[-5.3, 1.34, 0.1], [-1.5, 1.34, 0.1], [-1.5, 1.14, 2.7], [-5.3, 1.14, 2.7]], [0, 1, 0.08], '#6f9cc4', 'sheet'); k.face([[-5.3, 1.32, 0.1], [-1.5, 1.32, 0.1], [-1.5, 1.12, 2.7], [-5.3, 1.12, 2.7]], [0, -1, -0.08], '#5d7f9d'); for (const s of [-5.2, -3.4, -1.6]) k.cube(s - 0.03, s + 0.03, 0, 1.14, 2.55, 2.61, '#9aa3a8');
      k.at(E); for (const y of [0.6, 2.05]) for (let s = -6.6; s < 3.2; s += 1.55) k.window(s, y, 0.9, 0.8, { frame: '#e2ddd2', nx: 2, glass: '#2d3638', hood: [grey, 0.28, 0.05, 0.08] });
      k.at(N); for (const s of [2.3, 4.5]) k.window(s, 0.56, 0.62, 0.78, { frame: maroon, nx: 2, fw: 0.06, glass: '#2b2a29' }); for (const s of [-4.4, -2.6]) for (const y of [0.6, 2.05]) k.window(s, y, 0.9, 0.8, { frame: '#e2ddd2', nx: 2, glass: '#2d3638', o: -3.87 });
      // the lawn in front: clipped bushes, dark red hedges beside the way in, a stone edge, steel rails beside the ramp
      k.at(k.front); layers(k, -7.1, 1.9, 1.5); layers(k, 0.5, 2.3, 1.55); k.cube(-0.2, 7.5, 0, 0.07, 4.3, 4.42, '#cfc8ba');
      hedge(k, [-8.2, 3.6], [-3.5, 1.75], 0.42, 0.42, '#6a4043', '#8a5350'); hedge(k, [-6.4, 1.3], [-3.5, 1.3], 0.34, 0.3, '#6a4043', '#8a5350');
      k.small(() => { for (const o of [0.45, 1.05]) { k.bar([-6.2, 0.42, o], [-3, 0.62, o], 0.03, 0.03, '#c9cdce'); k.bar([-6.2, 0.26, o], [-3, 0.46, o], 0.025, 0.025, '#c9cdce'); for (let i = 0; i < 5; i++) { const s = -6.2 + i * 0.8; k.cube(s - 0.015, s + 0.015, 0, 0.42 + i * 0.05, o - 0.015, o + 0.015, '#c9cdce'); } } });
      k.prism(-6.2, -3, [[0.42, 0], [1.08, 0], [1.08, 0.1], [0.42, 0.1]], '#b5ada0', 'slabs');
    },
  },

  // Faculty Club: one long low storey of thin buff stones with two dark lines, a flat pale roof, a deep porch cut into its left end under the real blue
  // board, a clipped hedge, and more low rooms round a courtyard with big trees
  'Faculty Club': {
    bare: true, roof: ['flat', 0, '#e2dccf', 0], door: 1.2, lamp: [1.2, -1.5, 1.2], posts: [], open: [[-3.4, 10.5, 0, 3]],
    plants: () => [[-3.5, -0.4, 0.44], [-4.4, -0.9, 0.5], [-5.4, -0.5, 0.4], [-6.6, -1.1, 0.5], [-8, -0.7, 0.44], [-9.4, -1, 0.5]],
    trees: () => [[-4.2, -11.2, 4.6, 'rain'], [0.6, -12, 4.2, 'mango'], [-0.9, -18.4, 3.6, 'rain']],
    build(k) {
      const buff = '#c6b088', line = '#54382b', pale = '#e6e0d2', navy = '#262f78', H = k.H, Y = H - 0.54, a = -2.7, b = 2.5, e = k.h, back = -2.4;
      const room = (s0, s1, o0, o1) => { k.cube(s0, s1, 0, H - 0.05, o0, o1, buff, 'courses'); k.cube(s0 - 0.08, s1 + 0.08, H - 0.05, H + 0.05, o0 - 0.08, o1 + 0.08, pale); };
      // the long front room and the rooms round the courtyard, all with flat pale roofs
      room(b, e, -8.5, 0); room(a, b, -4.4, back); room(-e, -5.2, -16.4, -4.8); room(2.2, 9, -17, -13); room(-5.2, -4, -16.4, -15.2); k.cube(a, b, 0, 0.05, -7.4, -4.4, '#b0583f', 'slabs');
      k.cube(a, a + 0.3, 0, H - 0.05, back, 0, buff, 'courses'); k.cube(a - 0.08, b + 0.1, H - 0.05, H + 0.05, back, 0.08, pale);   // the porch: its left wall and its roof
      for (const y of [0.62, Y]) { k.cube(b, e, y - 0.02, y + 0.02, 0, 0.02, line); k.cube(a + 0.3, b, y - 0.02, y + 0.02, back, back + 0.02, line); k.cube(a - 0.02, a + 0.3, y - 0.02, y + 0.02, back, 0.02, line); }
      k.cube(a + 0.3, b, Y, Y + 0.03, back, -0.02, '#dfc9a0'); k.cube(a + 0.3, b, Y, H - 0.05, -0.16, 0, '#dcd6c8'); k.cube(a, b, 0, 0.08, back, 0.35, '#b3a995', 'slabs');
      // the board along its edge: a pale blue strip with the dark blue board on it
      k.cube(a + 0.34, 1.6, Y + 0.05, H - 0.09, 0, 0.03, '#b4c8ea'); k.cube(1.6, b - 0.04, Y + 0.05, H - 0.09, 0, 0.03, '#62b1df'); k.cube(a + 0.34, a + 0.42, Y + 0.05, H - 0.09, 0.03, 0.04, navy);
      const m = (Y + H) / 2 - 0.02, r = 0.15; k.plate([[-1.28, m - r], [1.72, m - r], [1.84, m - r * 0.5], [1.84, m + r * 0.5], [1.72, m + r], [-1.28, m + r], [-1.4, m + r * 0.5], [-1.4, m - r * 0.5]], 0.03, 0.05, navy);
      k.letters('FACULTY CLUB', 0.42, m, 2, 0.25, 0.056, '#f4f6fa'); k.small(() => { k.box(-0.93, -0.79, m - 0.1, m + 0.1, 0.05, 0.056, '#cfd6ea'); for (const y of [m - r + 0.025, m + r - 0.025]) k.box(-1.3, 1.74, y - 0.006, y + 0.006, 0.05, 0.056, '#dfe4f2'); });
      // inside the porch: a small blue board on the back wall, and the lit glass doors at the right
      k.letters('FACULTY CLUB', -1.4, 0.92, 1.1, 0.22, back + 0.03, '#f4f6fa', { bg: '#2c55a5' }); k.cube(0.1, 2.3, 1.08, 1.2, back, back + 0.4, '#e9e6dc'); k.cube(0.1, 0.16, 0.08, 1.08, back, back + 0.4, '#dfe3e2');
      k.window(0.46, 0.1, 0.56, 0.96, { frame: '#d7dcdb', nx: 1, ny: 2, fw: 0.045, glass: '#8d9a9c', lit: true, o: back + 0.34 }); k.window(1, 0.1, 0.44, 0.96, { frame: '#4a4f50', nx: 1, fw: 0.05, glass: '#2a3032', lit: false, o: back + 0.34 });
      k.window(1.58, 0.1, 0.6, 0.96, { frame: '#d7dcdb', nx: 1, ny: 2, fw: 0.045, glass: '#8d9a9c', lit: true, o: back + 0.34 }); k.lamp(2.1, 0.58, 0.3, 0.96, back + 0.35, '#f2f7f6'); k.lamp(-0.2, Y - 0.06, 1, 0.06, -1.1);
      // the long wall: one small dark window, and a clipped hedge in front
      k.window(6.4, 0.66, 0.8, 0.6, { frame: '#4b3a2e', nx: 2, glass: '#272d2f', lit: false }); hedge(k, [3.3, 1.15], [10.7, 1.15], 0.5, 0.7, '#3f6a2c', '#5b8a3a');
      for (const s of [-9.6, -7.8, -6.2]) k.window(s, 0.62, 1, 0.72, { frame: '#6a5646', nx: 3, glass: '#2f3a3d', o: -4.77 });
      // the sides and the back: a garden wall where there are no rooms, and a few windows
      for (const w of k.walls) { if (w === k.front) continue; k.at(w); k.cube(-k.h, k.h, 0, 1, -0.16, 0, buff, 'courses'); k.cube(-k.h, k.h, 1, 1.06, -0.2, 0.04, pale); }
      k.at(k.walls[(k.front.i + 7) % 8]); for (const s of [1.6, 3.6, 5.6]) k.window(s, 0.66, 1, 0.72, { frame: '#6a5646', nx: 3, glass: '#2f3a3d' });
      k.at(k.front);
    },
  },

  // Hoysala House, a guest house of three storeys: yellow walls with leaning grey fins on the south side, a red stair tower behind a thick grey wall at the
  // corner, the entrance under a canopy that carries the real board, and long open corridors with green doors along the lane
  'x3': {
    bare: true, front: 4, door: 3.9, lamp: [4.2, 1.1, 1.2], open: [[7.2, 17, -14, 2.6]],
    posts: [[5.95, 1.5, 0.14], [3.25, 1.45, 0.14], ...Array.from({ length: 5 }, (_, i) => [8, 0.3 + i * 0.27, 0.16]), ...Array.from({ length: 15 }, (_, i) => (i < 8 ? [-6.4 + i * 0.44, 10.6 - i * 0.72, 0.35] : [-3.05 + (i - 8) * 0.92, 5.1 - (i - 8) * 0.5, 0.35]))],
    paved: [{ poly: [[2.9, 0], [2.9, 3.2], [7.2, 2.4], [7.2, 0]], edge: false }, { poly: [[7, -13], [15.5, -12.6], [15.5, 0.6], [7, 2.2]], edge: false }],
    trees: () => [[11.8, -0.8, 4.6, 'rain']],
    plants: () => [[-5.7, 10.15, 0.3], [-5.25, 9.4, 0.26], [-4.8, 8.7, 0.3], [-4.35, 7.95, 0.26], [-3.9, 7.2, 0.3], [-3.4, 6.4, 0.28], [-2.75, 5.45, 0.28], [-1.8, 4.9, 0.3], [-0.9, 4.45, 0.26], [0.1, 3.9, 0.3], [1.1, 3.35, 0.26], [2.1, 2.8, 0.28], [-5, 1, 0.5], [-3.4, 1.2, 0.42], [-1.6, 1, 0.5], [0.2, 1.1, 0.4]],
    build(k) {
      const yellow = '#e5c877', cream = '#cfbd98', grey = '#7f8385', dark = '#6c7072', maroon = '#8c3b33', red = '#b03530', green = '#1f5b43', tile = '#c0674e', rail = '#dd9f24', H = k.H, F = k.F, S = k.walls[3], W = k.walls[4], N = k.walls[5];
      // a wing of open corridors: rooms set back, a cream wall along the edge of each floor, tall grey columns, green doors and shutters
      const corridor = (s0, s1, back, step) => {
        k.cube(s0, s1, 0, H, back, -0.85, '#cdbd99'); k.cube(s0, s1, H - 0.3, H, -0.85, 0, cream);
        for (let f = 0; f < 3; f++) { const y = f * F; k.cube(s0, s1, f ? y - 0.08 : 0, y + 0.05, -0.85, f ? -0.08 : 0.06, '#aaa59a', 'slabs'); if (f) k.cube(s0, s1, y - 0.1, y + 0.46, -0.08, 0, cream); }
        const n = Math.round((s1 - s0) / step), d = (s1 - s0) / n; for (let i = 0; i <= n; i++) { const s = Math.max(s0 + 0.09, Math.min(s1 - 0.09, s0 + i * d)); k.cube(s - 0.09, s + 0.09, 0, H, -0.1, 0.1, grey); }
        for (let f = 0; f < 3; f++) for (let i = 0; i < n; i++) { const s = s0 + (i + 0.28) * d, y = f * F + 0.05, o = -0.84; k.face([[s - 0.23, y, o], [s + 0.23, y, o], [s + 0.23, y + 1.05, o], [s - 0.23, y + 1.05, o]], [0, 0, 1], green);
          k.window(s + d * 0.42, y + 0.45, 0.72, 0.58, { frame: green, nx: 2, fw: 0.07, glass: '#2c4038', o: -0.84 }); if (i % 2 === 0) k.lamp(s + d * 0.2, y + 1.3, 0.36, 0.05, -0.8); }
      };
      // the wing at the back and the one that joins it to the front block
      k.at(N); corridor(-5.5, 5.4, -4.9, 2.2); k.cube(5.4, 12, 0, H, -4.9, -0.02, yellow); k.at(W); corridor(-7, 0.9, -3.72, 2.0);
      k.at(N); tiled(k, -5.5, 12, -5.2, 0, H, 0.95, tile); k.at(W); tiled(k, -9.4, 3, -3.8, 0, H, 0.78, tile, { left: 'gable', right: 'gable', e: 0.26 });
      // the other sides of these wings: plain, with maroon sunshades
      for (const i of [0, 1, 2, 6, 7, 8, 9]) { k.at(k.walls[i]); k.face([[-k.h, 0, 0], [k.h, 0, 0], [k.h, H, 0], [-k.h, H, 0]], [0, 0, 1], i === 6 ? cream : yellow); if (k.h > 2) k.row({ step: 2.1, W: 0.84, lo: 0.34, hi: 0.76, frame: '#8d918f', nx: 2, glass: '#2f3a39', hood: [maroon, 0.3, 0.05, 0.1] }); }
      // the front block: its south side in three bays between leaning fins, a thin maroon sunshade over the windows of each floor
      k.at(S); k.cube(-6.4, 6.5, 0, H, -6.15, 0, yellow); tiled(k, -4.4, 6.5, -6.35, 0, H, 1, tile);
      for (let f = 0; f < 3; f++) { const y = f * F; for (const [a, b] of [[-6.3, -2.02], [-1.78, 1.98], [2.22, 6.18]]) { k.prism(a, b, [[0, y + 1.4], [0.36, y + 1.27], [0.36, y + 1.32], [0, y + 1.5]], maroon); if (f) k.box(a, b, y - 0.05, y, 0, 0.03, '#d4b463'); }
        for (const s of [-5, -3.3, -0.8, 1.0, 3.2, 5.1]) k.window(s, y + 0.5, 0.78, 0.7, { frame: '#8d918f', nx: 2, fw: 0.05, glass: '#2b3634' }); }
      for (const s of [-1.9, 2.1, 6.3]) k.prism(s - 0.12, s + 0.12, [[0, 0], [0.86, 0], [0.24, H + 0.14], [0, H + 0.14]], grey);
      // the corner on the lane: red stair tower with a strip of windows, the thick grey wall with its slanted edge, a lower grey part
      k.at(W); k.cube(2.5, 6.6, 0, H + 1, -2.9, 0.1, red); k.cube(2.42, 6.68, H + 1, H + 1.08, -2.98, 0.18, '#8f2b28'); k.cube(0.9, 2.5, 0, 3.3, -2.9, 0.3, dark); k.cube(0.84, 2.56, 3.3, 3.38, -2.96, 0.36, '#8b8f90'); k.raw = true;
      k.plate([[4.75, 0], [8.05, 0], [7.3, H + 0.5], [4.75, H + 0.5]], 0, 0.22, grey); k.raw = false; k.cube(4.3, 4.42, 1.7, H + 1, 0.1, 0.16, '#e6cf96');
      for (const y of [1.85, 2.95, 4.05]) k.window(3.9, y, 0.56, 0.92, { frame: '#d9dcd8', nx: 2, ny: 2, fw: 0.045, glass: '#2b3436', o: 0.12 });
      // the entrance: glass doors under a flat canopy, with HOYSALA HOUSE on its two outer edges
      k.cube(2.6, 4.75, 0, 0.1, 0.1, 1.6, '#a8a296', 'slabs'); k.window(3.9, 0.12, 1.1, 1.12, { frame: '#5b5f60', nx: 2, fw: 0.05, glass: '#5c6a68', lit: true, o: 0.12 }); k.lamp(4.0, 1.33, 1.1, 0.05, 0.9); k.cube(3.1, 6.06, 1.36, 1.68, 1.56, 1.64, '#cfd5d0');
      k.letters('HOYSALA HOUSE', 4.6, 1.52, 2, 0.21, 1.652, '#39474a'); for (const s of [3.25, 5.95]) k.cube(s - 0.07, s + 0.07, 0, 1.36, 1.4, 1.54, grey);
      k.at(S); k.cube(-8.14, -6.4, 1.36, 1.44, -3.85, -0.94, '#85898a'); k.cube(-8.16, -6.4, 1.36, 1.68, -0.95, -0.88, '#cfd5d0'); k.letters('HOYSALA HOUSE', -7.45, 1.52, 1.34, 0.17, -0.868, '#39474a');
      // in front of it a yellow screen wall full of square holes, with a small dark blue sign
      k.cube(-8, -6.66, 0, 0.1, 0.9, 1.04, yellow); k.cube(-8, -6.66, 0.1, 0.86, 0.92, 1.02, '#ecd07a', 'jaali'); k.cube(-8.06, -6.66, 0.86, 0.92, 0.88, 1.06, yellow); k.cube(-8.08, -7.96, 0, 0.92, 0.88, 1.06, yellow); k.cube(-7.7, -7.05, 0.7, 0.79, 1.02, 1.045, '#28356c');
      // along the lane a low dark red wall with yellow rails
      k.at(W); const line = [[-6.4, 10.6], [-3.05, 5.1], [2.5, 2.1]];
      for (let i = 0; i < 2; i++) { const a = line[i], b = line[i + 1], n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.25);
        k.bar([a[0], 0.16, a[1]], [b[0], 0.16, b[1]], 0.16, 0.32, '#8a2b31'); k.bar([a[0], 0.34, a[1]], [b[0], 0.34, b[1]], 0.21, 0.05, '#cfc6b8'); k.bar([a[0], 0.76, a[1]], [b[0], 0.76, b[1]], 0.06, 0.06, rail);
        k.small(() => { k.bar([a[0], 0.46, a[1]], [b[0], 0.46, b[1]], 0.04, 0.04, rail); for (let j = 0; j <= n; j++) { const s = a[0] + (b[0] - a[0]) * j / n, o = a[1] + (b[1] - a[1]) * j / n; k.cube(s - 0.05, s + 0.05, 0.34, 0.76, o - 0.05, o + 0.05, rail); } }); }
      // the big tree in the yard stands in a kerb ring painted orange and black
      for (let i = 0; i < 12; i++) { const p = (j) => [11.8 + 0.78 * Math.cos(j / 12 * 6.2832), 0.12, -0.8 + 0.78 * Math.sin(j / 12 * 6.2832)]; k.bar(p(i), p(i + 1), 0.13, 0.24, i % 2 ? '#2b2a28' : '#e0902a'); }
    },
  },

  // The Alumni house (Office of Development and Alumni Affairs): one low storey of grey-brown stone under an orange band. An open corner porch on square
  // stone columns runs on down the side as a veranda; a ramp with steel rails, a lower part with small windows, and a cream block at the right
  'bldg 114,162': {
    bare: true, front: 1, door: -4.35, walk: true, lamp: [-4.3, -0.9, 1.3], open: [[-8.5, 8.5, 0, 9]],
    posts: [[-5.55, -0.2, 0.2], [-3.1, -0.2, 0.2], ...Array.from({ length: 8 }, (_, i) => [-2.6 + i * 0.6, 0.55, 0.36])],
    paved: [{ poly: [[-6.2, 0.3], [-6.2, 2.6], [-3.4, 4.6], [-2.6, 12.8], [0.2, 12.8], [-0.4, 4.4], [1.2, 2.9], [6, 2.9], [6, 0.3]], kind: 'asphalt', skip: [3, 7, 8] }],
    trees: () => [[-6.4, 6.6, 4.8, 'rain'], [8.4, 3.4, 4.4, 'rain']],
    plants: () => [[-4.3, 6.2, 0.26], [-4, 7.1, 0.24], [-3.8, 8, 0.26], [-3.7, 8.9, 0.24], [-3.6, 9.8, 0.26], [-3.5, 10.7, 0.24], [-5.1, 5.3, 0.26], [-6, 4.5, 0.26], [-5.7, 6.1, 0.3], [-7.1, 6.2, 0.3], [-6.9, 7.3, 0.28], [-5.8, 7.3, 0.3], [-9.5, 9.6, 0.6], [7.8, 2.8, 0.26], [9, 3.9, 0.28]],
    build(k) {
      const stone = '#93887a', pale = '#b4ac9e', orange = '#efbb6e', under = '#8b8d92', cream = '#ecd9bb', flat = '#b9b2a6', steel = '#c9cdce', H = k.H, S = k.walls[2], T = H - 0.24, V = 1.5, L = 1.34;   // T, V, L: where the orange band starts on the main part, the veranda and the lower part
      const room = (s0, s1, o0, o1, y, c = stone, kind = 'brick') =>   // small squared stones in even rows
        { k.cube(s0, s1, 0, y, o0, o1, c, kind); k.cube(s0, s1, y - 0.01, y + 0.02, o0, o1, flat); };
      const band = (spots, y, h) => { for (let i = 0; i < spots.length - 1; i++) { const [a, b] = spots[i], [c, d] = spots[i + 1]; for (const [t, y0, y1, color] of [[0.08, y, y + h, orange], [0.05, y - 0.08, y, under]]) k.cube(Math.min(a, c) - t, Math.max(a, c) + t, y0, y1, Math.min(b, d) - t, Math.max(b, d) + t, color); } };
      // the main part, set back at the left; the lower part and the cream block in front of it
      room(-4.5, 5.6, -13.9, -4.4, T); room(-4.5, -0.9, -4.4, -1.9, T); room(-2.9, -0.9, -1.9, -0.2, T); room(-0.9, 3.3, -4.4, 0, L); room(3.3, 5.7, -4.4, 0.14, T, cream, 'plaster');
      band([[-2.9, -0.24], [-0.94, -0.24], [-0.94, -4.4], [3.3, -4.4]], T, 0.24); band([[5.56, -4.4], [5.56, -13.86], [-4.46, -13.86], [-4.46, -1.94], [-2.86, -1.94], [-2.86, -0.24]], T, 0.24); band([[-0.9, -0.04], [3.3, -0.04]], L, 0.19); k.cube(3.26, 5.74, T, T + 0.13, -4.44, 0.18, '#f0c482'); k.cube(3.34, 5.66, T + 0.1, T + 0.14, -4.36, 0.1, flat);
      // the porch and the veranda: a flat roof on square stone columns, a low floor, pots between the columns
      k.cube(-5.8, -4.5, V, V + 0.06, -12.6, 0.04, flat); k.cube(-4.5, -2.9, V, V + 0.06, -1.9, 0.04, flat); k.cube(-5.76, -4.5, V - 0.1, V, -12.5, 0, '#a9abae'); k.cube(-4.5, -2.9, V - 0.1, V, -1.9, 0, '#a9abae'); band([[-2.98, 0], [-5.74, 0], [-5.74, -12.5], [-4.6, -12.5]], V, 0.19);
      k.cube(-5.84, -4.5, 0, 0.14, -12.5, 0.1, '#aaa294', 'slabs'); k.cube(-4.5, -2.9, 0, 0.14, -1.9, 0.1, '#aaa294', 'slabs');
      for (const [s, o] of [[-5.55, -0.2], [-3.1, -0.2], ...Array.from({ length: 8 }, (_, i) => [-5.55, -1.85 - i * 1.5])]) k.cube(s - 0.17, s + 0.17, 0.14, V - 0.1, o - 0.17, o + 0.17, pale, 'rubble');
      // tall dark doors and windows in the shade behind the columns
      k.window(-4.0, 0.14, 0.66, 1.18, { frame: '#3c322b', nx: 2, ny: 3, glass: '#252b2c', lit: true, o: -1.87 }); k.window(-3.22, 0.34, 0.42, 0.94, { frame: '#3c322b', nx: 1, ny: 3, glass: '#252b2c', o: -1.87 }); k.lamp(-4.3, V - 0.13, 0.7, 0.06, -0.9);
      k.at(S); for (let i = 0; i < 5; i++) k.window(4.1 - i * 2.2, i % 2 ? 0.14 : 0.42, i % 2 ? 0.6 : 0.76, i % 2 ? 1.14 : 0.84, { frame: '#3c322b', nx: 2, ny: 2, glass: '#252b2c', o: -1.18 });
      // small windows high up in the lower part, a steel pipe, a red box for the fire hose
      k.at(k.front); k.window(-0.35, 0.74, 0.36, 0.42, { frame: '#4a4039', nx: 1, glass: '#22282a', grille: '#7c7468' }); for (const s of [1.55, 2.6]) k.window(s, 0.86, 0.4, 0.34, { frame: '#5d5347', nx: 1, ny: 4, glass: '#2a2f30' });
      k.small(() => { for (const s of [1.05, 2.15]) k.cube(s - 0.02, s + 0.02, 0.1, L, 0, 0.04, '#cfccc4'); k.cube(1.45, 1.72, 0.12, 0.42, 0, 0.1, '#a33a32'); k.bar([3.45, 1.42, 0.16], [4.5, 0.3, 0.16], 0.025, 0.025, '#8f8a80'); k.cyl(-5.8, 0.08, 0, V, 0.035, 0.035, '#d9d8d2', 6);
        for (let i = 0; i < 9; i++) { const [s, o] = i < 2 ? [-4.9 + i * 1.1, 0.02] : [-5.68, -1.1 - (i - 2) * 1.5]; k.cyl(s, o, 0.14, 0.32, 0.09, 0.12, '#8d5a44', 7); k.cyl(s, o, 0.32, 0.62, 0.16, 0.04, '#5b8a3c', 6); } });
      // the ramp along the front with its steel rails, and low steps at the far end
      k.plate([[-2.95, 0], [1.9, 0], [-2.95, 0.16]], 0.2, 0.92, '#b7b1a6', 'slabs'); k.cube(1.9, 5.6, 0, 0.07, 0.14, 0.95, '#a79f92', 'slabs'); k.cube(2.5, 5.6, 0, 0.13, 0.14, 0.6, '#a79f92', 'slabs');
      for (const o of [0.24, 0.9]) { k.bar([-2.9, 0.68, o], [1.8, 0.48, o], 0.035, 0.035, steel); k.small(() => { for (const y of [0.24, 0.39]) k.bar([-2.9, y + 0.12, o], [1.8, y - 0.06, o], 0.022, 0.022, steel); for (let i = 0; i <= 5; i++) { const s = -2.9 + i * 0.94; k.cube(s - 0.018, s + 0.018, 0, 0.68 - i * 0.04, o - 0.018, o + 0.018, steel); } }); }
      // a little yellow chimney with a cap
      k.cube(1.5, 1.86, L, T + 0.55, -5.3, -4.94, '#dfae5c'); for (const s of [1.5, 1.8]) for (const o of [-5.3, -5]) k.cube(s, s + 0.06, T + 0.55, T + 0.72, o, o + 0.06, '#dfae5c'); k.cube(1.42, 1.94, T + 0.72, T + 0.8, -5.38, -4.86, '#e6b25c');
      // the back and the far side
      for (const i of [0, 3]) { k.at(k.walls[i]); k.face([[-k.h, 0, 0], [k.h, 0, 0], [k.h, T, 0], [-k.h, T, 0]], [0, 0, 1], stone, 'brick'); k.row({ step: 2.3, W: 0.7, lo: 0.34, hi: 0.72, frame: '#4a4039', nx: 2, glass: '#2a3132', hood: ['#a8a195', 0.22, 0.05, 0.08] }); } k.at(k.front);
      // the green lamp post at the edge of the lawn
      k.cyl(-4.3, 5.2, 0, 0.16, 0.1, 0.09, '#5b5d5c', 8); k.cyl(-4.3, 5.2, 0.16, 1.95, 0.035, 0.03, '#2c7a50', 6); k.cyl(-4.3, 5.2, 1.95, 2.13, 0.05, 0.2, '#a9aaa4', 8); k.small(() => k.cyl(-4.3, 5.2, 2.13, 2.17, 0.21, 0.19, '#7f817d', 8));
    },
  },
};
