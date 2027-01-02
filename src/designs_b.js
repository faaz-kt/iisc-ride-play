// Designs made from photos of the real buildings, second set. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.

export const DESIGNS_B = {
  // Instrumentation and Applied Physics: brick-red panels and white windows between grey stone uprights, tall white lattice (jaali)
  // on both sides of the entrance, a white canopy with the real blue and white board on its edge, a row of pots
  'Instrumentation and Applied Physics': {
    build(k) {
      const stone = '#bdb8ab', red = '#ab5540', white = '#eff1f1', F = k.F, H = k.H, W = 3.6, D = 1.7, Y = 1.34;
      k.skin('ashlar', stone);
      k.around(() => {
        const { step, edges, mids } = k.bays(2.3);
        for (const s of edges) if (!k.isFront || Math.abs(s) > 3.2) k.post(s, 0.34, 0, H, 0.16, '#c8c3b6', 'ashlar');
        for (const s of mids) for (let f = 0; f < k.floors; f++) { if (k.isFront && Math.abs(s) < 3.6) continue;
          const y = f * F, t = f ? 0.72 : 0.5;
          k.box(s - step / 2 + 0.17, s + step / 2 - 0.17, y + 0.14, y + t, 0, 0.06, red, 'brick');
          k.window(s, y + t + 0.04, step - 0.44, F - t - 0.22, { frame: white, nx: 4, ny: 2, fw: 0.05, glass: '#27303c' }); }
        k.box(-k.h, k.h, H - 0.1, H + 0.05, 0, 0.2, '#cfcabd');
      });
      for (const s of [-1, 1]) {
        k.box(Math.min(s * 1.8, s * 3.15), Math.max(s * 1.8, s * 3.15), 0.3, H - 0.25, 0.02, 0.14, white, 'jaali');
        k.box(s * 1.62 - 0.15, s * 1.62 + 0.15, 0, Y, 0, 0.75, '#cfc6ae', 'ashlar');
        k.small(() => { for (let i = 0; i < 4; i++) { const p = s * (1.98 + i * 0.33); k.cyl(p, 0.4, 0, 0.17, 0.08, 0.11, '#a35d42', 7); k.cyl(p, 0.4, 0.17, 0.46, 0.13, 0.02, '#4e7a39', 6); } });
      }
      k.box(-1.47, 1.47, 0.1, Y, 0, 0.04, '#2b2928'); k.window(-0.2, 0.12, 1.5, 1.08, { frame: '#5a4033', nx: 2, fw: 0.06, glass: '#2b343b', o: 0.06 });
      k.prism(-W / 2, W / 2, [[0, Y - 0.02], [D, Y + 0.12], [D, Y + 0.42], [0, Y + 0.42]], '#ecebe5');
      k.letters('INSTRUMENTATION & APPLIED PHYSICS', 0, Y + 0.27, W - 0.16, 0.25, D + 0.012, '#27407c', { bg: '#f5f6f5' });
      for (let f = 1; f < k.floors; f++) k.window(0, f * F + 0.52, 2.5, 0.9, { frame: white, nx: 4, fw: 0.05, glass: '#2b3541' });
      k.box(-W / 2 - 0.1, W / 2 + 0.1, 0, 0.1, 0, D + 0.1, '#b3aa9b', 'slabs');
    },
  },

  // Electrical Engineering: cream stone blocks, the ground floor standing a little forward under a teal band, slate-blue windows
  // above, a wide thin canopy edged in teal with the name in red letters standing on it, a tall glazed entrance, low stone beds
  'Electrical Engineering': {
    plants: () => { const out = []; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) out.push([s * (3.1 + i * 0.74), 0.72 + (i % 2) * 0.16, 0.28 + (i * 5 % 3) * 0.06]); return out; },
    build(k) {
      const stone = '#cfc1a1', teal = '#4f97a3', blue = '#6485a3', F = k.F, H = k.H, W = 5, D = 1.9, Y = F - 0.32;
      k.skin('ashlar', '#dcd5c4');
      k.around(() => {
        k.box(-k.h, k.h, 0, F - 0.02, 0, 0.22, stone, 'ashlar'); k.box(-k.h, k.h, F - 0.02, F + 0.1, 0, 0.3, teal);
        k.box(-k.h, k.h, H - 0.5, H - 0.42, 0, 0.36, '#ebe5d6'); k.box(-k.h, k.h, H - 0.07, H + 0.06, 0, 0.18, teal);
        k.row({ floors: [1], step: 1.9, W: 0.74, lo: 0.2, hi: 0.72, frame: blue, nx: 2, ny: 2, glass: '#2c3944', sill: '#ebe5d6' });
        k.row({ floors: [0], step: 3.8, W: 1.5, lo: 0.3, hi: 0.72, frame: blue, nx: 4, glass: '#2c3944', o: 0.245, skip: (s) => k.isFront && Math.abs(s) < 6 });
      });
      for (const s of [-1, 1]) { k.box(s * 1.58 - 0.12, s * 1.58 + 0.12, 0, Y, 0.2, 0.5, '#b9a988', 'ashlar'); k.box(Math.min(s * 2.7, s * 9.3), Math.max(s * 2.7, s * 9.3), 0, 0.2, 1.22, 1.38, '#918a7c', 'rubble');
        k.box(Math.min(s * W / 2, s * (W / 2 + 0.05)), Math.max(s * W / 2, s * (W / 2 + 0.05)), Y + 0.02, Y + 0.2, 0.2, D + 0.05, teal); }
      k.window(0, 0.12, 2.9, Y - 0.16, { frame: '#f1f1ec', nx: 5, ny: 2, fw: 0.055, glass: '#2d393f', o: 0.25 });
      k.box(-W / 2, W / 2, Y, Y + 0.17, 0.2, D, '#e6e3da'); k.box(-W / 2, W / 2, Y + 0.02, Y + 0.2, D, D + 0.05, teal);
      k.letters('ELECTRICAL ENGINEERING', 0, Y + 0.33, 4.5, 0.25, D - 0.02, '#b8322c');
      k.box(-2.3, 2.3, 0, 0.12, 0, 1.1, '#b9b2a3', 'slabs');
    },
  },

  // Civil Engineering: grey-buff stone blocks, three tall windows in orange-red frames over the entrance, a ribbed olive-yellow
  // canopy on flat sandy columns with the name in orange-red letters standing on it
  'Civil Engineering': {
    plants: () => [[-3.3, 0.7, 0.4], [3.2, 0.7, 0.36], [4.2, 0.8, 0.42], [-4.5, 0.75, 0.34], [5.6, 0.7, 0.36], [-5.8, 0.75, 0.38]],
    build(k) {
      const F = k.F, H = k.H, W = 4.8, D = 1.5, Y = 1.72;
      k.skin('ashlar', '#bcb29b');
      k.around(() => { k.box(-k.h, k.h, H - 0.14, H + 0.05, 0, 0.14, '#cdc5b0'); k.box(-k.h, k.h, 0, 0.22, 0, 0.07, '#a29982');
        k.row({ step: 2.2, W: 1.15, lo: 0.28, hi: 0.72, frame: '#8c5f4a', nx: 3, glass: '#2d3840', surround: ['#cfc8b5', 0.07, 0.07], hood: ['#cbc4b0', 0.34, 0.07, 0.14], skip: (s) => k.isFront && Math.abs(s) < 3.2 }); });
      for (const s of [-1.06, 0, 1.06]) k.window(s, Y + 0.44, 0.78, H - Y - 0.78, { frame: '#c4562f', nx: 2, ny: 4, fw: 0.06, glass: '#3a4f63', surround: ['#ddd3ba', 0.09, 0.08] });
      k.box(-W / 2, W / 2, Y, Y + 0.26, 0, D, '#b0a660'); k.box(-W / 2 + 0.06, W / 2 - 0.06, Y - 0.03, Y, 0.05, D - 0.06, '#dccdaa');
      k.small(() => { for (const y of [0.07, 0.14, 0.21]) { k.box(-W / 2, W / 2, Y + y - 0.012, Y + y + 0.012, D, D + 0.012, '#6f6a3a'); } });
      k.letters('CIVIL   ENGINEERING', 0, Y + 0.42, 3.9, 0.3, D - 0.08, '#d8502b');
      for (const s of [-1, 1]) { k.box(s * 1.55 - 0.18, s * 1.55 + 0.18, 0.1, Y, D - 0.75, D - 0.4, '#c2a67e'); k.box(s * 1.12 - 0.12, s * 1.12 + 0.12, 0.1, Y, 0, 0.28, '#b89c74'); }
      k.box(-1, 1, 0.1, Y, 0, 0.03, '#25282a'); k.window(0, 0.12, 1.8, Y - 0.2, { frame: '#5f554a', nx: 3, ny: 2, fw: 0.05, glass: '#1f282e', o: 0.045 });
      k.box(-W / 2, W / 2, 0, 0.1, 0, D + 0.3, '#b7ad99', 'slabs');
    },
  },

  // Electrical Communication Engineering: pinkish-beige stone blocks, salmon sunshades along both wings, brown windows, a middle bay
  // standing forward with a salmon canopy
  'Department of Electrical Communication Engineering': {
    plants: () => [[-3.3, 0.9, 0.5], [3.3, 0.9, 0.5], [-4.6, 0.85, 0.42], [4.6, 0.85, 0.44], [5.9, 0.8, 0.36], [-5.9, 0.8, 0.4], [7.2, 0.85, 0.42], [-7.3, 0.85, 0.38]],
    build(k) {
      const stone = '#d8c6b4', salmon = '#df9f83', brown = '#6d4a3b', F = k.F, H = k.H, W = 4, D = 1.6, Y = 1.55, g = 2.6;
      k.skin('ashlar', stone);
      const band = (y0, y1, o, c) => { if (k.isFront) { k.box(-k.h, -g, y0, y1, 0, o, c); k.box(g, k.h, y0, y1, 0, o, c); } else k.box(-k.h, k.h, y0, y1, 0, o, c); };
      k.around(() => {
        band(H - 0.42, H - 0.32, 0.44, salmon); band(F - 0.42, F - 0.32, 0.44, salmon); band(F + 0.38, F + 0.46, 0.14, salmon); k.box(-k.h, k.h, H - 0.06, H + 0.05, 0, 0.08, '#e6d7c6');
        k.row({ step: 1.75, W: 0.78, lo: 0.24, hi: 0.77, frame: brown, nx: 2, ny: 3, glass: '#2b3339', skip: (s) => k.isFront && Math.abs(s) < 3.1 });
      });
      k.box(-g, g, 0, H + 0.06, 0, 0.26, '#dfcdbb', 'ashlar'); for (const s of [-1, 1]) k.box(s * (g - 0.14) - 0.14, s * (g - 0.14) + 0.14, 0, H + 0.06, 0.26, 0.42, '#e3d2c0', 'ashlar');
      for (const [s, w, n] of [[-1.55, 0.5, 1], [0, 1.5, 3], [1.55, 0.5, 1]]) k.window(s, F + 0.36, w, 1.15, { frame: brown, nx: n, ny: 2, glass: '#2b3339', o: 0.285 });
      k.box(-2.05, 2.05, F + 0.2, F + 0.3, 0.26, 0.44, salmon);
      k.box(-W / 2, W / 2, Y, Y + 0.24, 0.2, D, '#e5ad94'); k.letters('ELECTRICAL COMMUNICATION ENGINEERING', 0, Y + 0.33, 3.6, 0.15, D - 0.06, '#b5443a');
      k.box(-1, 1, 0.1, Y - 0.06, 0.26, 0.29, '#2c2624'); k.window(0, 0.12, 1.5, 1.28, { frame: brown, nx: 3, fw: 0.06, glass: '#262d32', o: 0.3 }); k.box(1.25, 1.6, 0.72, 0.98, 0.26, 0.29, '#4a3a34');
      k.box(-W / 2, W / 2, 0, 0.1, 0, D + 0.15, '#b9ab9b', 'slabs');
    },
  },

  // Signal Processing building (ECE): pale bands between long windows, rough dark stone piers, a white canopy with the real green board
  'Signal Processing Lab, ECE': {
    plants: () => [[-2.7, 0.9, 0.42], [-3.6, 1.15, 0.5], [-4.6, 0.9, 0.42], [2.7, 0.9, 0.36], [3.5, 1.1, 0.42], [4.5, 0.9, 0.38], [6.2, 0.8, 0.4], [-6.3, 0.8, 0.36]],
    build(k) {
      const rough = '#938e84', F = k.F, H = k.H, W = 3.8, D = 1.7, Y = 1.22;
      k.skin('plaster', '#d3d5cf');
      k.around(() => {
        const { step, edges, mids } = k.bays(3.1);
        k.box(-k.h, k.h, H - 0.3, H + 0.05, 0, 0.24, '#e2e3de'); k.box(-k.h, k.h, F - 0.22, F + 0.5, 0, 0.14, '#dddfd9');
        edges.forEach((s, i) => { if (k.isFront && Math.abs(s) < W / 2 - 0.3) return; if (i % 2 === 0 || i === edges.length - 1) k.post(s, 0.55, 0, H - 0.1, 0.34, rough, 'rubble'); else k.post(s, 0.22, 0, H - 0.3, 0.2, '#e2e3de'); });
        for (const s of mids) for (let f = 0; f < k.floors; f++) { if (k.isFront && f === 0 && Math.abs(s) < W / 2 + 0.4) continue; k.window(s, f * F + (f ? 0.52 : 0.5), step - 0.66, f ? F - 0.84 : F - 0.74, { frame: '#77736b', nx: 5, fw: 0.045, glass: '#27313a' }); }
      });
      k.box(-W / 2, W / 2, Y, Y + 0.32, 0, D, '#e9eae5'); k.letters('SIGNAL PROCESSING', 0.75, Y + 0.17, 1.9, 0.25, D + 0.012, '#eff5f1', { bg: '#1f7d66' });
      for (const s of [-1, 1]) k.box(s * (W / 2 - 0.25) - 0.18, s * (W / 2 - 0.25) + 0.18, 0, Y, 0, 0.5, rough, 'rubble');
      k.box(-1.4, 1.4, 0.1, Y, 0, 0.03, '#2b2a29'); k.window(0, 0.12, 1.7, 1.02, { frame: '#6b4a35', nx: 3, fw: 0.06, glass: '#2a3338', o: 0.045 });
      k.box(-W / 2, W / 2, 0, 0.1, 0, D, '#b3afa5', 'slabs');
    },
  },

  // Materials Research Centre: rough-cast panels between tall white fins, maroon beams, a sloping edge of red tiles along the top, a
  // raised walkway with white rails on columns beside the entrance, MRC in small red letters on a panel
  'Materials Research Center': {
    plants: () => [[3.6, 0.95, 0.42], [4.7, 1, 0.5], [6, 0.95, 0.4], [-11.6, 1.2, 0.5], [7.4, 1, 0.46], [-12.8, 1, 0.42]],
    build(k) {
      const cast = '#bdbab1', white = '#e9e7e0', maroon = '#84322c', F = k.F, H = k.H, W = 3.8, D = 1.7, Y = 1.3;
      k.skin('plaster', '#8f8d87'); let sign = null;
      k.around(() => {
        const { step, edges, mids } = k.bays(2.5);
        k.box(-k.h, k.h, F - 0.12, F + 0.1, 0, 0.5, maroon); k.box(-k.h, k.h, H - 0.72, H - 0.62, 0, 0.62, maroon);
        k.prism(-k.h, k.h, [[0, H - 0.62], [0.68, H - 0.62], [0.34, H + 0.06], [0, H + 0.06]], '#b5524a', 'tiles');
        for (const s of edges) k.post(s, 0.22, 0, H + 0.04, 0.78, white);
        for (const s of mids) {
          if (!k.isFront || Math.abs(s) > W / 2 + 0.3) k.window(s, 0.28, step - 0.4, F - 0.52, { frame: maroon, nx: 4, fw: 0.05, glass: '#242c31' });
          k.box(s - step / 2 + 0.11, s + step / 2 - 0.6, F + 0.34, H - 0.95, 0, 0.38, cast); k.window(s + step / 2 - 0.36, F + 0.42, 0.44, H - F - 1.5, { frame: '#8c8a84', nx: 1, ny: 4, glass: '#2a343b' });
          if (k.isFront && s > 1 && sign === null) sign = s - 0.25;
        }
      });
      if (sign !== null) k.letters('MRC', sign, F + 0.9, 0.62, 0.2, 0.395, '#b8272c');
      // the entrance under a white slab with a maroon edge
      k.box(-W / 2, W / 2, Y, Y + 0.14, 0, D, white); k.box(-W / 2 - 0.04, W / 2 + 0.04, Y + 0.14, Y + 0.34, 0, D + 0.04, maroon); for (const s of [-1, 1]) k.cyl(s * (W / 2 - 0.25), D - 0.3, 0, Y, 0.13, 0.13, white, 10);
      k.box(-1.5, 1.5, 0.1, Y, 0, 0.03, '#2b2928'); k.window(0, 0.12, 2.2, 1.1, { frame: maroon, nx: 4, fw: 0.05, glass: '#2a3338', o: 0.045 }); k.box(-W / 2, W / 2, 0, 0.1, 0, D + 0.2, '#b2ada3', 'slabs');
      // the raised walkway: a slab at first-floor height, two rails, columns with maroon tops, steps down at its far end
      const a = -Math.min(9, k.h - 2.5), b = -W / 2 - 0.1, o0 = 0.8, o1 = 1.75;
      if (a < b - 3) {
        k.box(a, b, F - 0.1, F + 0.06, o0, o1, maroon); for (const y of [0.24, 0.52]) k.box(a, b, F + y, F + y + 0.13, o1 - 0.1, o1, white);
        for (let s = a + 0.15; s < b; s += (b - a - 0.3) / 3 - 1e-3) { k.box(s - 0.12, s + 0.12, 0, F + 0.86, o1 - 0.16, o1 + 0.1, white); k.box(s - 0.14, s + 0.14, F + 0.86, F + 0.98, o1 - 0.18, o1 + 0.12, maroon); }
        for (let i = 0; i < 9; i++) k.box(a - (i + 1) * 0.2, a - i * 0.2, 0, F + 0.06 - (i + 1) * 0.17, o0 + 0.1, o1 - 0.1, '#c9c5bb', 'slabs');
      }
    },
  },

  // Computer Science and Automation: pale plaster, windows in deep boxes, a stair tower with CSA in red, a white canopy on square
  // columns with the full name in small red letters standing on it
  'Computer Science and Automation': {
    plants: () => [[-3, 0.95, 0.36], [-3.8, 1, 0.42], [-4.7, 0.95, 0.36], [3.2, 0.8, 0.34], [4.1, 0.85, 0.4]],
    build(k) {
      const white = '#ebe8df', F = k.F, H = k.H, D = 1.5, Y = F - 0.18, look = { frame: '#8d8478', nx: 2, glass: '#2b363e', surround: [white, 0.26, 0.07] };
      k.skin('plaster', '#d8d3c6');
      k.around(() => {
        const { edges, mids } = k.bays(2.1); k.box(-k.h, k.h, H - 0.14, H + 0.06, 0, 0.12, white);
        edges.forEach((s, i) => { if (i % 2 === 0 && !(k.isFront && Math.abs(s) < 5)) k.post(s, 0.26, 0, H - 0.14, 0.24, '#e3dfd4'); });
        if (!k.isFront) for (const s of mids) for (let f = 0; f < k.floors; f++) k.window(s, f * F + 0.5, 1, 0.74, look);
      });
      // the stair tower to the left of the entrance, with one long slit of louvred glass
      k.box(-5, -2.5, 0, H - 0.02, 0, 0.62, '#e6e2d8'); k.window(-4.62, 0.9, 0.4, H - 1.5, { frame: '#a39d90', nx: 1, ny: 16, fw: 0.03, glass: '#39454c', o: 0.63 }); k.letters('CSA', -3.45, H - 1.15, 1.15, 0.46, 0.632, '#c43a33');
      for (let f = 1; f < k.floors; f++) for (const s of [-1.35, 0.85, 3.05]) k.window(s, f * F + 0.5, 1.15, 0.78, look); k.window(4, 0.5, 1.1, 0.78, look);
      k.box(-2.3, 2.5, Y, Y + 0.34, 0, D, white); k.letters('COMPUTER SCIENCE & AUTOMATION', 0.1, Y + 0.44, 3.7, 0.18, D - 0.05, '#c8322b');
      for (const s of [-2.1, 2.3]) k.box(s - 0.17, s + 0.17, 0, Y, D - 0.5, D - 0.16, '#dedad0');
      k.box(-1.7, 1.9, 0.08, Y, 0, 0.03, '#34322f'); k.window(0.1, 0.1, 2.1, 1.2, { frame: '#6a5a4b', nx: 4, fw: 0.05, glass: '#29333a', o: 0.045 }); k.box(-2.3, 2.5, 0, 0.08, 0, D + 0.1, '#b6b1a5', 'slabs');
    },
  },
};
