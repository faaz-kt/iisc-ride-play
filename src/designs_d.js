// Designs made from photos of the real buildings, fourth set. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.

// a sunshade that bulges out in the middle, as on the Centre for Atmospheric and Oceanic Sciences
const bow = (k, s, w, y0, y1, out, color) => k.slab([[s - w / 2, 0], ...Array.from({ length: 7 }, (_, i) => { const t = i / 3 - 1; return [s + t * w / 2, out * (1 - 0.45 * t * t)]; }), [s + w / 2, 0]], y0, y1, color);
// a pointed gable standing out of a long low wall, with its own tiled roof running back
const gable = (k, s, w, eave, top, out, color, kind, roof) => {
  k.plate([[s - w / 2, 0], [s + w / 2, 0], [s + w / 2, eave], [s, top], [s - w / 2, eave]], 0, out, color, kind);
  for (const d of [-1, 1]) { const a = [s + d * (w / 2 + 0.22), eave - 0.06], n = [d * (top - eave), w / 2, 0];
    k.face([[a[0], a[1], out + 0.2], [s, top + 0.1, out + 0.2], [s, top + 0.1, -2.4], [a[0], a[1], -2.4]], n, roof, 'tiles'); k.face([[a[0], a[1] - 0.07, out + 0.2], [s, top + 0.02, out + 0.2], [s, top + 0.1, out + 0.2], [a[0], a[1], out + 0.2]], [0, 0, 1], '#8b4a38'); }
};
// a window under a small sloping green metal shade, as on the old stone workshops and laboratories
const shaded = (k, s, y, W, H, frame, shade) => { k.window(s, y, W, H, { frame, nx: 2, ny: 3, fw: 0.06, glass: '#2a3331' }); k.prism(s - W / 2 - 0.12, s + W / 2 + 0.12, [[0, y + H + 0.16], [0.46, y + H - 0.14], [0.46, y + H - 0.19], [0, y + H + 0.1]], shade, 'sheet'); };

export const DESIGNS_D = {
  // CPDM, the old Central Workshop: buff stone under a red tiled roof, green windows with green metal shades, a heavy stone porch with
  // C P D M in red, and the real brick and black stone that says DESIGN AND MANUFACTURING
  'Centre for Product Design and Manufacturing (CPDM)': {
    plants: () => [[-2.7, 0.8, 0.36], [2.7, 0.8, 0.34], [-3.6, 0.9, 0.3], [-7.2, 0.7, 0.34], [8.3, 0.7, 0.36]],
    build(k) {
      const buff = '#bfb292', dark = '#9c937a', green = '#2f5d4d', W = 3.5, D = 1.45, Y = 1.55;
      k.skin('ashlar', buff);
      k.around(() => { k.box(-k.h, k.h, k.H - 0.1, k.H + 0.02, 0, 0.14, '#80523d'); k.box(-k.h, k.h, 0, 0.3, 0, 0.08, '#a2977b', 'ashlar'); const { mids } = k.bays(1.9); for (const s of mids) if (!k.isFront || Math.abs(s) > W / 2 + 0.6) shaded(k, s, 0.55, 0.85, 1.1, green, '#3c7a62'); });
      for (const s of [-1, 1]) for (const [x, o] of [[1.42, D - 0.2], [0.92, D - 0.2], [1.42, 0.2]]) { k.box(s * x - 0.15, s * x + 0.15, 0.16, Y - 0.12, o - 0.15, o + 0.15, '#a89f86'); k.box(s * x - 0.2, s * x + 0.2, Y - 0.12, Y, o - 0.2, o + 0.2, '#b0a78e'); }
      k.box(-W / 2, W / 2, Y, 2.12, 0, D, dark, 'ashlar'); k.box(-W / 2 - 0.12, W / 2 + 0.12, 2.12, 2.26, 0, D + 0.12, '#a89f86'); k.box(-1.5, 1.5, 2.26, 2.86, -0.3, 0.5, dark, 'ashlar');
      k.letters('C  P  D  M', 0, 2.4, 1.5, 0.27, D - 0.04, '#9a342c');
      k.box(-0.95, 0.95, 0.16, Y, 0, 0.03, '#33291f'); k.window(0, 0.18, 1.4, 1.3, { frame: '#5b3a2a', nx: 2, ny: 3, fw: 0.09, glass: '#3b2a20', o: 0.045 });
      k.box(-W / 2, W / 2, 0, 0.16, 0, D + 0.1, '#a79e88', 'slabs'); k.box(-1.2, 1.2, 0, 0.08, D + 0.1, D + 0.3, '#a79e88', 'slabs');
      if (k.h > 7.4) { k.box(3.5, 7.1, 0, 0.32, 1.5, 1.9, '#b9674b', 'brick'); k.box(3.62, 6.98, 0.32, 0.74, 1.58, 1.82, '#25252a'); k.letters('DESIGN AND MANUFACTURING', 5.3, 0.53, 3.1, 0.22, 1.83, '#d8a94a'); }
    },
  },

  // The old Inorganic and Physical Chemistry building: honey-coloured stone, tiled gables, blue-green shades, and a square stone
  // portico with the name in white letters along its top and red steps inside
  'Inorganic and Physical Chemistry': {
    plants: () => [[-3, 0.9, 0.42], [3, 0.9, 0.42], [-3.9, 1, 0.5], [3.9, 1, 0.46], [-8.6, 0.8, 0.4], [8.6, 0.8, 0.4], [10.2, 0.8, 0.36], [-10.4, 0.8, 0.38]],
    build(k) {
      const honey = '#d2a86c', wall = '#bd9468', W = 4.2, D = 1.7, Y = 1.55;
      k.skin('ashlar', wall);
      const G = [-16.5, -6.2, 6.2, 16.5];
      k.around(() => { k.box(-k.h, k.h, k.H - 0.1, k.H + 0.02, 0, 0.16, '#84503a'); k.box(-k.h, k.h, 0, 0.26, 0, 0.07, '#a88052', 'ashlar'); const { mids } = k.bays(1.9); for (const s of mids) { if (k.isFront && (Math.abs(s) < W / 2 + 0.7 || G.some((g) => Math.abs(s - g) < 2.6))) continue; shaded(k, s, 0.55, 0.8, 1.05, '#57422f', '#5f8f8c'); } });
      for (const g of G) if (Math.abs(g) < k.h - 2.4) { gable(k, g, 3.8, k.H - 0.05, 3.25, 0.4, wall, 'ashlar', '#b25f46'); for (const d of [-0.75, 0.75]) k.window(g + d, 0.55, 0.8, 1.15, { frame: '#57422f', nx: 2, ny: 3, fw: 0.06, glass: '#2a3331', o: 0.43 }); k.window(g, 2.25, 0.5, 0.45, { frame: '#57422f', nx: 2, glass: '#2a3331', o: 0.43 }); }
      for (const s of [-1, 1]) for (const o of [D - 0.28, 0.28]) { k.box(s * (W / 2 - 0.3) - 0.28, s * (W / 2 - 0.3) + 0.28, 0, Y, o - 0.28, o + 0.28, honey, 'ashlar'); }
      k.box(-W / 2, W / 2, Y, 1.98, 0, D, honey, 'ashlar'); k.box(-W / 2 - 0.14, W / 2 + 0.14, 1.98, 2.22, 0, D + 0.14, '#c39a60'); k.box(-W / 2 + 0.35, W / 2 - 0.35, 2.22, 2.62, 0, D - 0.15, honey, 'ashlar'); k.box(-W / 2 + 0.28, W / 2 - 0.28, 2.62, 2.7, 0, D - 0.08, '#c39a60');
      k.letters('INORGANIC & PHYSICAL CHEMISTRY', 0, 2.1, 4, 0.18, D + 0.155, '#f4efe4');
      for (let i = 0; i < 4; i++) k.box(-1.45, 1.45, 0, 0.32 - i * 0.08, 0.55 + i * 0.22, 0.77 + i * 0.22, '#a9533d', 'slabs'); k.box(-1.45, 1.45, 0, 0.32, 0, 0.55, '#a9533d', 'slabs');
      k.box(-1.45, 1.45, 0.32, Y, 0, 0.03, '#2c241d'); k.window(0, 0.34, 1.9, 1.1, { frame: '#3f2c20', nx: 4, ny: 2, fw: 0.06, glass: '#2b3230', o: 0.045 });
    },
  },

  // Mathematics: a pavilion with a veranda on the upper floor, reached by a wide flight of steps straight up from the garden; the wings
  // have white uprights with brown-red panels between; a round pond in the lawn
  'Department of Mathematics': {
    plants: () => { const out = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) out.push([s * 1.75, 1.7 + i * 0.5, 0.3 + (i % 2) * 0.06]); out.push([-3.6, 1.9, 0.42], [3.4, 1.9, 0.4], [-4.4, 2.3, 0.46]); return out; },
    build(k) {
      const cream = '#efe6c8', white = '#ecebe4', brown = '#84483a', F = k.F, H = k.H, D = 1.3, n = 12;
      k.skin('plaster', cream);
      k.around(() => {
        k.box(-k.h, k.h, H - 0.22, H + 0.05, 0, 0.3, white); if (k.isFront) return; k.box(-k.h, k.h, F - 0.12, F + 0.12, 0, 0.22, white);
        const { step, edges, mids } = k.bays(1.5);
        for (const s of edges) k.post(s, 0.2, 0, H - 0.22, 0.36, white);
        for (const s of mids) for (let f = 0; f < k.floors; f++) { k.box(s - step / 2 + 0.1, s + step / 2 - 0.1, f * F + 0.12, f * F + F - 0.12, 0, 0.05, brown); k.window(s, f * F + 0.62, step - 0.5, 0.75, { frame: '#e6e2d4', nx: 2, glass: '#2f3a3f', o: 0.07 }); }
      });
      // ground floor in the shade under the veranda, the veranda with its columns and railing, a shallow hipped roof over it
      k.box(-4.6, 4.6, 0, F - 0.16, 0, 0.02, '#4a433a'); k.box(-4.7, 4.7, F - 0.18, F + 0.02, 0, D, white); k.box(-4.5, 4.5, F + 0.02, H - 0.2, 0, 0.02, '#e9ddb9');
      for (const s of [-4.5, -2.9, -1.35, 1.35, 2.9, 4.5]) { k.box(s - 0.13, s + 0.13, 0, F - 0.18, D - 0.34, D - 0.08, cream); k.box(s - 0.13, s + 0.13, F + 0.02, H - 0.2, D - 0.34, D - 0.08, '#f4edd4'); }
      k.window(0, F + 0.04, 1.5, 1.2, { frame: '#6b4a38', nx: 3, fw: 0.06, glass: '#39443f', o: 0.045 }); for (const s of [-3.3, 3.3]) k.window(s, F + 0.45, 1.3, 0.8, { frame: '#6b4a38', nx: 3, glass: '#39443f', o: 0.045 });
      k.prism(-4.9, 4.9, [[0, H - 0.2], [D + 0.25, H - 0.2], [D + 0.25, H - 0.06], [-1.2, H + 0.85], [-1.2, H - 0.2]], '#a5654d', 'tiles');
      k.small(() => { for (const d of [-1, 1]) { k.box(Math.min(d * 1.35, d * 4.5), Math.max(d * 1.35, d * 4.5), F + 0.42, F + 0.47, D - 0.24, D - 0.19, white); for (let s = 1.5; s < 4.45; s += 0.16) k.box(d * s - 0.01, d * s + 0.01, F + 0.02, F + 0.42, D - 0.225, D - 0.205, white); } });
      k.steps(0, 2.3, n, D, { rise: F / n, run: 0.2, color: '#a8a296', cheek: white, cw: 0.22, up: 0.24 });
      // the pond: a stone ring with green water
      if (k.door.to > 6) { k.cyl(3.3, 4.6, 0, 0.17, 1.05, 1, '#8f8a7f', 18); k.cyl(3.3, 4.6, 0.17, 0.185, 0.78, 0.78, '#31524a', 18); }
    },
  },

  // Electronic Systems Engineering: pebble-grey wings with narrow windows in threes, and a deep three-storey bay between brick-red
  // walls with white slats across the top, white balconies, and the real orange board over the door
  'Department of Electronic Systems Engineering': {
    plants: () => [[-1.9, 2.5, 0.34], [1.9, 2.5, 0.34], [-2.9, 2.9, 0.5], [3, 2.9, 0.48], [-4, 2.5, 0.72], [4.1, 2.4, 0.78], [-5.2, 0.8, 0.36], [5.4, 0.8, 0.36], [-6.4, 0.8, 0.3], [6.8, 0.8, 0.32]],
    build(k) {
      const pale = '#dbdacf', brick = '#a8513c', white = '#e9e7de', F = k.F, H = k.H, C = 3.2;
      k.skin('plaster', pale);
      k.around(() => {
        k.box(-k.h, k.h, H - 0.14, H + 0.08, 0, 0.14, white);
        const { mids, step } = k.bays(2);
        for (const s of mids) { if (k.isFront && Math.abs(s) < C + 1) continue;
          for (let f = 0; f < k.floors - 1; f++) { const y = f * F + 0.42; for (const d of [-0.5, 0, 0.5]) k.window(s + d, y, 0.34, 0.9, { frame: '#5a4a42', nx: 1, glass: '#2c3a46' }); k.box(s - 0.72, s + 0.72, y + 0.9, y + 1, 0, 0.1, '#b0492f'); k.box(s - 0.72, s + 0.72, y - 0.1, y, 0, 0.1, white); for (const d of [-0.75, -0.25, 0.25, 0.75]) k.box(s + d - 0.05, s + d + 0.05, y, y + 0.9, 0, 0.16, white); }
          k.window(s, (k.floors - 1) * F + 0.8, step - 0.3, 0.5, { frame: '#5a4a42', nx: 4, glass: '#2f4355' }); k.box(s - step / 2, s + step / 2, (k.floors - 1) * F + 0.66, (k.floors - 1) * F + 0.76, 0, 0.12, white); }
      });
      for (const s of [-1, 1]) k.box(s * C - 0.24, s * C + 0.24, 0, H + 0.1, 0, 1.6, brick, 'brick');
      k.box(-C + 0.24, C - 0.24, H - 0.3, H + 0.1, 1.2, 1.6, '#b5503f'); for (let i = 0; i < 7; i++) k.box(-C + 0.24, C - 0.24, H - 0.42 - i * 0.1, H - 0.36 - i * 0.1, 1.05 - i * 0.16, 1.15 - i * 0.16, white);
      k.box(-C + 0.24, C - 0.24, 2 * F - 0.1, 2 * F + 0.34, 0, 0.05, brick, 'brick'); k.window(0, 2 * F + 0.38, 2 * C - 0.7, 0.62, { frame: '#4a4440', nx: 9, ny: 3, fw: 0.04, glass: '#333a3c' });
      k.box(-C + 0.24, C - 0.24, F + 0.12, F + 0.46, 0, 0.95, white); k.box(-C + 0.5, C - 0.5, F + 0.74, F + 1.02, 0, 0.6, white);
      // the door: white glazing behind two dark red columns, and the board on the edge of the canopy
      k.window(0, 0.24, 2 * C - 0.8, 1.2, { frame: '#ecece7', nx: 9, ny: 2, fw: 0.045, glass: '#39454d' });
      k.box(-1.35, 1.35, F - 0.2, F + 0.24, 0, 1.8, '#b04632'); for (const s of [-1.1, 1.1]) k.box(s - 0.11, s + 0.11, 0.24, F - 0.2, 1.4, 1.62, '#9c3a31');
      k.letters('DESE', -0.95, F + 0.02, 0.72, 0.4, 1.812, '#f4f7fb', { bg: '#2a5ea8' }); k.letters('Department of Electronic\nSystems Engineering', 0.38, F + 0.02, 1.9, 0.4, 1.812, '#fdf3ea', { bg: '#d2602f' });
      k.box(-2.5, 2.5, 0, 0.24, 0, 1.9, '#b3aca0', 'slabs'); k.steps(0, 2.7, 3, 1.9, { rise: 0.08, run: 0.22, color: '#a79f92' });
    },
  },

  // Atmospheric and Oceanic Sciences: pale yellow plaster, dark windows, grey sunshades that bulge out like a bow, and the real bronze
  // board high on the corner
  'Centre for Atmospheric and Oceanic Sciences': {
    plants: () => [[-3, 0.9, 0.42], [3, 0.9, 0.4], [-4.4, 0.8, 0.36], [4.2, 0.9, 0.44], [5.6, 0.8, 0.34], [-6, 0.85, 0.4]],
    build(k) {
      const yellow = '#eee0b4', shade = '#b7ada6', F = k.F, H = k.H, W = 3.2, D = 1.5, Y = 1.36;
      k.skin('plaster', yellow);
      k.around(() => {
        k.box(-k.h, k.h, H - 0.1, H + 0.08, 0, 0.16, '#d9cfae'); const { step, edges, mids } = k.bays(2.5);
        edges.forEach((s, i) => { if (!(k.isFront && Math.abs(s) < 1.9)) k.post(s, 0.5, 0, H - 0.1, 0.14, '#f2e6c0'); });
        mids.forEach((s, i) => { for (let f = 0; f < k.floors; f++) { if (k.isFront && f === 0 && Math.abs(s) < W / 2 + 0.5) continue; const y = f * F + 0.5;
          k.window(s, y, 1.15, 0.86, { frame: '#4b3f3a', nx: 2, glass: '#2a2f31', surround: ['#d9cc9f', 0.05, 0.05] });
          if (f % 2 === 0 || i % 3 === 1) bow(k, s, Math.min(step - 0.5, 1.8), y + 1.0, y + 1.14, 0.56, shade); else k.prism(s - 0.68, s + 0.68, [[0, y + 1.06], [0.3, y + 0.9], [0.3, y + 0.86], [0, y + 1]], '#7f9088'); } });
      });
      k.box(-W / 2, W / 2, Y, Y + 0.16, 0, D, '#dcd3b8'); for (const s of [-1.4, 1.4]) k.box(s - 0.1, s + 0.1, 0.08, Y, D - 0.35, D - 0.15, '#e6d9b2');
      k.box(-1.2, 1.2, 0.08, Y, 0, 0.03, '#3a3029'); k.window(0, 0.1, 1.8, 1.14, { frame: '#5a4335', nx: 3, fw: 0.06, glass: '#2c3335', o: 0.045 }); k.box(-W / 2, W / 2, 0, 0.08, 0, D + 0.1, '#b9af9a', 'slabs');
      const s = -k.h + 1.15; k.box(s - 0.85, s + 0.85, 3.02, 3.86, 0.14, 0.2, '#6f5735'); k.letters('CENTRE FOR\nATMOSPHERIC AND\nOCEANIC SCIENCES', s, 3.44, 1.62, 0.76, 0.212, '#2f2719', { bg: '#a48452' });
    },
  },

  // Neuroscience: white walls, wide white windows under grey hoods. Its porch, terrace and pavilion roof are in src/buildings.js (EXTRAS)
  'Centre for Neuroscience': {
    plants: () => { const out = []; for (let i = 0; i < 8; i++) for (const s of [-1, 1]) out.push([s * (3.2 + i * 0.62), 0.75, 0.3 + (i * 5 % 3) * 0.04]); return out; },
    build(k) {
      const white = '#eceeed', F = k.F, H = k.H, W = 6.4;
      k.skin('plaster', '#e3e5e3');
      k.around(() => { k.box(-k.h, k.h, H - 0.12, H + 0.08, 0, 0.12, white); k.box(-k.h, k.h, F - 0.05, F + 0.05, 0, 0.06, '#cfd2d0');
        k.row({ step: 2.5, W: 1.55, lo: 0.28, hi: 0.68, frame: '#f7f7f4', nx: 3, glass: '#31404a', hood: ['#b7bbba', 0.4, 0.08, 0.16], skip: (s, f) => k.isFront && Math.abs(s) < W / 2 + 0.6 }); });
      k.window(0, F + 0.06, 2.2, 1.3, { frame: '#f7f7f4', nx: 4, glass: '#31404a' }); k.window(0, 0.1, 2.8, 1.4, { frame: '#f7f7f4', nx: 5, fw: 0.05, glass: '#31404a' }); for (const s of [-2.4, 2.4]) k.window(s, 0.5, 1.2, 0.95, { frame: '#f7f7f4', nx: 2, glass: '#31404a' }); k.box(-W / 2, W / 2, 0, 0.08, 0, 1.6, '#b7b8b4', 'slabs');
    },
  },
};
