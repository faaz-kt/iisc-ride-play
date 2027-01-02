// Designs made from photos of the real buildings, first set. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.
export const DESIGNS_A = {
  // Mechanical Engineering: rough grey stone, a sloping cream hood along every floor, a deep hooded porch with the name in small
  // red letters, a wide flight of steps between cream side walls, a paved walk with a planted strip and posts with chains
  'Mechanical Engineering': {
    walk: true,
    plants: (d) => { const out = []; for (let o = 3.9; o < d.to - 0.6; o += 0.95) for (const s of [-1, 1]) out.push([s * (2.0 + (o * 7 % 1) * 0.5), o, 0.34 + (o * 3 % 1) * 0.22]); for (const s of [-1, 1]) out.push([s * 2.7, 2.2, 0.55], [s * 3.5, 1.1, 0.45], [s * 4.6, 0.95, 0.5]); return out; },
    build(k) {
      const cream = '#e4d9a9', stone = '#94938d', F = k.F, W = 3.8, D = 2.1, up = 0.85, low = 2.3, top = 2.95;
      k.skin('rubble', stone);
      const hood = (a, b, y) => k.prism(a, b, [[0, y - 0.06], [0.2, y - 0.06], [0.52, y - 0.48], [0.46, y - 0.52], [0, y - 0.48]], cream);
      k.around(() => {
        for (let f = 1; f <= k.floors; f++) { if (k.isFront && f < 3) { const g = f === 1 ? W / 2 : 1.6; hood(-k.h, -g, f * F); hood(g, k.h, f * F); } else hood(-k.h, k.h, f * F); }
        if (!k.isFront) k.box(-k.h, k.h, 0, 0.24, 0, 0.1, '#cfc59c');
        k.row({ step: 1.45, W: 0.72, lo: 0.16, hi: 0.65, frame: '#4a3d33', nx: 2, ny: 2, grille: k.isFront ? '#3d342e' : null, surround: ['#a9a8a1', 0.06, 0.06], skip: (s, f) => k.isFront && Math.abs(s) < 2.5 && f < 3 });
      });
      // the landing, two stone piers, and a roof whose edges slope down and out on three sides
      const b = W / 2 + 0.3, t = W / 2 - 0.25, o1 = D + 0.3, o2 = D - 0.25;
      k.box(-W / 2, W / 2, 0, up, 0, D, '#a5a196', 'rubble'); k.box(-W / 2 - 0.05, W / 2 + 0.05, up - 0.06, up, 0, D + 0.02, '#cbc4b2');
      for (const s of [-1, 1]) { k.box(s * (W / 2 - 0.32) - 0.3, s * (W / 2 - 0.32) + 0.3, up, low, D - 0.8, D - 0.12, stone, 'rubble'); k.box(s * (W / 2 - 0.1) - 0.1, s * (W / 2 - 0.1) + 0.1, up, low, 0, 0.5, '#d9d3c0'); }
      k.face([[-b, low, o1], [b, low, o1], [t, top, o2], [-t, top, o2]], [0, o1 - o2, top - low], cream);
      for (const s of [-1, 1]) k.face([[s * b, low, 0], [s * b, low, o1], [s * t, top, o2], [s * t, top, 0]], [s * (top - low), b - t, 0], cream);
      k.face([[-t, top, 0], [t, top, 0], [t, top, o2], [-t, top, o2]], [0, 1, 0], '#cdc49c'); k.face([[-b, low, 0], [b, low, 0], [b, low, o1], [-b, low, o1]], [0, -1, 0], '#bfb794');
      k.letters('MECHANICAL       \n       ENGINEERING', -0.15, (low + top) / 2, 1.9, 0.44, D + 0.045, '#9c3b36', { lean: Math.atan2(o1 - o2, top - low) });
      // the entrance, and over the porch a plain white wall with one big window
      k.box(-1.5, 1.5, up, low, 0, 0.04, '#3c3a37'); k.window(0, up + 0.02, 1.3, 1.1, { frame: '#6b4f3a', nx: 3, fw: 0.06, glass: '#3b454b', o: 0.06 });
      k.small(() => { for (const s of [-1, 1]) for (let o = 0.6; o < D - 0.85; o += 0.13) k.cyl(s * (W / 2 - 0.1), o, up, up + 0.34, 0.03, 0.03, '#d9c48a', 5); for (const s of [-1, 1]) k.box(s * (W / 2 - 0.1) - 0.05, s * (W / 2 - 0.1) + 0.05, up + 0.34, up + 0.4, 0.5, D - 0.8, '#d9c48a'); });
      k.box(-1.6, 1.6, top, k.H, 0, 0.12, '#dddacf'); k.window(0, top + 0.5, 1.35, 0.8, { frame: '#f3f3ef', nx: 4, ny: 3, fw: 0.04, glass: '#8fabba', o: 0.14 });
      const e = k.steps(0, W - 0.5, 10, D, { rise: up / 10, run: 0.17, color: '#c0baab', cheek: '#e2d58e', cw: 0.2, up: 0.3 }), to = k.door.to;
      if (to > e + 1) {
        for (const s of [-1, 1]) k.box(Math.min(s * 0.13, s * 1.2), Math.max(s * 0.13, s * 1.2), 0, 0.035, e, to, '#aaa091', 'slabs');
        k.box(-0.13, 0.13, 0, 0.06, e, to, '#56753a');
        k.small(() => { for (const s of [-1, 1]) for (let o = e + 0.3, last = 0; o < to - 0.2; o += 1.3) { k.cyl(s * 1.36, o, 0, 0.44, 0.035, 0.035, '#6b2b30', 6);
          if (last) { const m = (o + last) / 2; k.prism(s * 1.36 - 0.008, s * 1.36 + 0.008, [[last, 0.38], [m, 0.24], [o, 0.38], [o, 0.4], [m, 0.26], [last, 0.4]], '#d8d4c8'); } last = o; } });
      }
    },
  },

  // SERC and Computational & Data Sciences: orange-ochre rough plaster, maroon window strips between upright fins, a maroon name
  // panel low on the wall, a flat porch on ochre columns
  'Supercomputer Education and Research Centre': {
    plants: (d) => { const out = []; for (let i = 0; i < 7; i++) for (const s of [-1, 1]) out.push([s * (2.4 + i * 0.62), 0.7, 0.3 + (i * 5 % 3) * 0.05]); return out; },
    build(k) {
      const ochre = '#dfa76c', dark = '#843430', F = k.F, H = k.H, W = 4.2, D = 2.4, Y = 1.5;
      k.skin('plaster', ochre);
      k.around(() => {
        k.box(-k.h, k.h, H - 0.3, H + 0.02, 0, 0.16, '#d79c62'); k.box(-k.h, k.h, 0, 0.3, 0, 0.08, '#b87a4e');
        const n = Math.floor((2 * k.h - 1.6) / 1.75), a = -(n - 1) * 0.875;
        for (let i = 0; i < n; i++) { const s = a + i * 1.75, low = k.isFront && s > -5.2 && s < 2.9 ? 2 : 0;   // plain wall behind the porch and the name panel
          k.box(s - 0.46, s + 0.46, low * F + 0.42, H - 0.5, 0, 0.03, dark);
          for (const d of [-1, 1]) k.box(s + d * 0.53 - 0.07, s + d * 0.53 + 0.07, low * F + 0.3, H - 0.3, 0, 0.3, ochre);
          for (let f = low; f < k.floors; f++) k.window(s, f * F + 0.62, 0.66, 0.78, { frame: '#5d2420', nx: 2, ny: 2, fw: 0.045, glass: '#38444c', o: 0.05 });
        }
      });
      // porch: a flat slab with a maroon underside on four columns
      k.box(-W / 2, W / 2, Y, Y + 0.34, 0, D, ochre); k.box(-W / 2 + 0.08, W / 2 - 0.08, Y - 0.03, Y, 0.05, D - 0.08, dark);
      for (const s of [-1, 1]) for (const o of [D - 0.3, 0.9]) k.box(s * (W / 2 - 0.3) - 0.15, s * (W / 2 - 0.3) + 0.15, 0.1, Y, o - 0.15, o + 0.15, '#d79c62');
      k.box(-W / 2, W / 2, 0, 0.1, 0, D + 0.2, '#a9a094', 'slabs'); k.window(0, 0.12, 1.9, 1.2, { frame: '#4b2a22', nx: 4, fw: 0.05, glass: '#39454c' });
      // the real name panel: three short lines on maroon, low on the wall beside the porch
      const s = -W / 2 - 1.6; if (k.h > W / 2 + 2.8) { k.box(s - 0.95, s + 0.95, 1.72, 2.42, 0, 0.34, dark); k.letters('SUPERCOMPUTER\nEDUCATION AND\nRESEARCH CENTRE', s, 2.07, 1.8, 0.62, 0.35, '#cdb3a4'); }
    },
  },

  // Molecular Biophysics: deep white bands over shaded ribbons of windows, grey columns between, a wide flat canopy over a dark
  // glass entrance, the name in small red letters on the first band
  'Molecular Biophysics': {
    plants: () => [[3.2, 0.8, 0.4], [4.1, 0.7, 0.32], [-3.3, 0.8, 0.4], [5.2, 0.8, 0.36]],
    build(k) {
      const white = '#d9d9d3', grey = '#b9b9b2', F = k.F, W = 4.6, D = 1.9;
      k.skin('plaster', '#c6c6bf');
      k.around(() => {
        for (let f = 1; f <= k.floors; f++) k.box(-k.h, k.h, f * F - 0.42, f === k.floors ? f * F + 0.1 : f * F + 0.3, 0, 0.46, white);
        const n = Math.max(1, Math.round(2 * k.h / 3)), step = 2 * k.h / n;
        for (let i = 0; i <= n; i++) { const s = Math.max(-k.h + 0.14, Math.min(k.h - 0.14, -k.h + i * step)); if (!(k.isFront && Math.abs(s) < W / 2 - 0.1)) k.box(s - 0.13, s + 0.13, 0, k.H - 0.42, 0, 0.36, grey); }
        for (let f = 0; f < k.floors; f++) for (let i = 0; i < n; i++) { const s = -k.h + (i + 0.5) * step; if (k.isFront && f === 0 && Math.abs(s) < W / 2 + 0.4) continue;
          k.window(s, f * F + (f ? 0.3 : 0.52), step - 0.42, f ? F - 0.72 : F - 0.94, { frame: '#ddd6bd', nx: Math.max(3, Math.round(step * 2)), fw: 0.045, glass: '#27323a' }); }
      });
      k.box(-W / 2, W / 2, 1.1, 1.5, 0, D, '#c9cac4'); k.box(-W / 2 + 0.1, W / 2 - 0.1, 1.06, 1.1, 0.05, D - 0.1, '#8f8f89'); k.box(-W / 2, W / 2, 0, 0.1, 0, D + 0.15, '#a8a399', 'slabs');
      k.box(-W / 2 + 0.3, W / 2 - 0.3, 0.1, 1.1, 0, 0.05, '#2e2b29'); k.window(0.2, 0.12, 2.6, 0.94, { frame: '#3d2a22', nx: 5, fw: 0.05, glass: '#2f3a40', o: 0.07 });
      for (const s of [-W / 2 + 0.3, W / 2 - 0.3]) k.box(s - 0.17, s + 0.17, 0.1, 1.06, D - 0.5, D - 0.16, '#6a3b2c', 'brick');
      if (k.h > W / 2 + 2.8) k.letters('MOLECULAR BIOPHYSICS', W / 2 + 1.55, F + 0.02, 2.5, 0.2, 0.475, '#a8322e');
    },
  },
};
