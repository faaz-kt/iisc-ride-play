// Designs made from photos of the real buildings, third set. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.

// Physics and High Energy Physics share one look: cream plaster over a band of brown stone, small windows with one orange side,
// long open galleries on some sides
const physicsWalls = (k) => {
  const cream = '#eedfc2', F = k.F, H = k.H;
  k.skin('plaster', cream);
  k.around(() => {
    k.box(-k.h, k.h, 0, 1.15, 0, 0.1, '#ab8c7a', 'ashlar'); k.box(-k.h, k.h, H - 0.12, H + 0.12, 0, 0.1, '#f4e9d2');
    if (!k.isFront && k.w.L > 17 && k.w.L < 25) for (let f = 1; f < k.floors; f++) {   // open galleries: a dark passage behind a low wall with a red edge
      k.box(-k.h + 0.9, k.h - 0.9, f * F + 0.3, f * F + F - 0.14, 0, 0.02, '#4d4338'); k.box(-k.h + 0.9, k.h - 0.9, f * F - 0.1, f * F + 0.36, 0, 0.56, '#e8d8ba'); k.box(-k.h + 0.88, k.h - 0.88, f * F + 0.36, f * F + 0.42, 0, 0.58, '#a9523e');
      for (let s = -k.h + 1; s <= k.h - 0.9; s += (2 * k.h - 2) / 5 - 1e-3) k.box(s - 0.11, s + 0.11, f * F + 0.36, f * F + F - 0.1, 0.3, 0.5, '#e8d8ba'); }
    else k.row({ step: 2, W: 0.85, lo: 0.34, hi: 0.8, frame: '#4d4a46', nx: 2, glass: '#2b343a', o: 0.12, skip: (s, f) => k.isFront && Math.abs(s) < 3.3 && f < 2 });
    if (k.isFront || k.w.L <= 17 || k.w.L >= 25) { const n = Math.floor((2 * k.h - 0.3) / 2), a = -(n - 1); for (let f = 1; f < k.floors; f++) for (let i = 0; i < n; i++) { const s = a + i * 2; if (k.isFront && Math.abs(s) < 3.3 && f < 2) continue; k.box(s - 0.6, s - 0.43, (f + 0.34) * F, (f + 0.8) * F, 0, 0.13, '#dc7f47'); } }
  });
};

export const DESIGNS_C = {
  // Materials Engineering: white walls with pinkish-red ribs, a high row of barred windows, a hedge along the foot, black letters on
  // the white wall, and the black and red board standing in a white planter with a red edge
  'Department of Materials Engineering': {
    plants: () => { const out = []; for (let i = 0; i < 13; i++) out.push([-9.7 + i * 0.52, 0.42, 0.4 + (i * 5 % 3) * 0.05]); out.push([3.1, 0.7, 0.36], [3.8, 0.75, 0.4], [4.6, 0.7, 0.34]); return out; },
    build(k) {
      const white = '#eceae5', red = '#b9484c', F = k.F, H = k.H;
      k.skin('plaster', white);
      k.around(() => {
        const { step, edges, mids } = k.bays(1.6), front = k.isFront;
        k.box(-k.h, k.h, H - 0.12, H + 0.06, 0, 0.3, '#f4f2ed'); k.box(-k.h, k.h, 0, 0.3, 0, 0.06, '#b7aea0');
        for (const s of edges) if (!(front && s > -3 && s < 2.6)) k.post(s, 0.26, 0.3, H - 0.12, 0.2, red);
        for (const s of mids) for (let f = 0; f < k.floors; f++) if (!front || s > 2.6 || (f === 2 && s < -3)) k.window(s, f * F + 0.6, step - 0.5, 0.82, { frame: '#9a958a', nx: 3, glass: '#3a3f42', grille: front ? '#77726a' : null });
      });
      k.letters('MATERIALS\nENGINEERING', -2, 2.7, 1.75, 0.46, 0.012, '#26262a');
      k.box(-1.6, 2, 1.4, 1.62, 0, 1.5, white); k.box(-1.63, 2.03, 1.62, 1.75, 0, 1.53, red); for (const s of [-1.32, 1.72]) k.box(s - 0.17, s + 0.17, 0.1, 1.4, 1.05, 1.4, '#cbb792', 'ashlar');
      k.box(-1, 1.5, 0.1, 1.4, 0, 0.03, '#2d2b29'); k.window(0.2, 0.12, 1.9, 1.15, { frame: '#5d564c', nx: 3, fw: 0.06, glass: '#2a3237', o: 0.045 }); k.box(-1.6, 2, 0, 0.1, 0, 1.6, '#b9b3a7', 'slabs');
      // the planter and the real board
      k.box(-6.3, -3.1, 0, 0.4, 1.1, 1.62, white); k.box(-6.33, -3.07, 0.4, 0.5, 1.07, 1.65, red); k.box(-5.25, -4.15, 0.5, 1.06, 1.3, 1.36, red); k.letters('MATERIALS\nENGINEERING', -4.7, 0.79, 0.98, 0.44, 1.372, '#e9e5da', { bg: '#241f1e' });
    },
  },

  // Biological Sciences: a tall glazed hall in black frames between cream piers, doors in red-brown wood under the real red board,
  // wide black and white steps
  'Division of Biological Sciences': {
    plants: () => [[-6.6, 2.6, 0.36], [6.6, 2.6, 0.36], [-7.4, 1.4, 0.4], [7.4, 1.4, 0.4]],
    build(k) {
      const cream = '#f0e7d3', black = '#26282a', F = k.F, H = k.H, up = 0.36, D = 1.4;
      k.skin('plaster', cream);
      k.around(() => {
        k.box(-k.h, k.h, H - 0.16, H + 0.08, 0, 0.16, '#f7f0e0'); if (k.isFront) return;
        for (let f = 1; f < k.floors; f++) k.box(-k.h, k.h, f * F - 0.06, f * F + 0.06, 0, 0.08, '#d8c8a6');
        k.row({ step: 2, W: 1.25, lo: 0.32, hi: 0.8, frame: black, nx: 3, glass: '#2f3b44', sill: '#d8c8a6' });
      });
      const glass = '#57636a';
      for (const s of [-4.2, 4.2]) { k.window(s, up + 0.1, 3.9, 1.3, { frame: black, nx: 5, ny: 2, fw: 0.05, glass }); k.window(s, 2.25, 3.9, 1.75, { frame: black, nx: 5, ny: 3, fw: 0.05, glass }); }
      k.window(0, 2.25, 2.7, 1.75, { frame: black, nx: 4, ny: 3, fw: 0.05, glass }); k.window(0, up + 0.02, 2.7, 1.28, { frame: '#b04a2c', nx: 4, fw: 0.08, glass });
      for (const s of [-1.8, 1.8, -6.55, 6.55]) k.box(s - 0.28, s + 0.28, 0, H - 0.16, 0, 0.3, cream); k.box(-k.h, k.h, 1.72, 2.2, 0, 0.16, cream); k.box(-k.h, k.h, 4.05, H - 0.16, 0, 0.16, cream);
      k.box(-1.42, 1.42, 1.74, 2.18, 0.16, 0.24, '#b93329'); k.letters('Biological Sciences', 0, 1.96, 2.8, 0.4, 0.25, '#fdf4ee', { bg: '#cf3d30' });
      k.box(-6.9, 6.9, 0, up, 0, D, '#cfccc5', 'slabs');
      for (let i = 1; i < 4; i++) { const y = up - i * 0.09, o = D + i * 0.22; k.box(-6.9, 6.9, 0, y - 0.025, 0, o, '#343537'); k.box(-6.9, 6.9, y - 0.025, y, 0, o + 0.02, '#e6e4de'); }
    },
  },

  // Centre for Nano Science and Engineering: one big white block with a grid of deep square openings over a blank foot, a thin flat
  // canopy on slim posts
  'Centre for Nano Science and Engineering': {
    plants: () => { const out = []; for (let i = 0; i < 8; i++) for (const s of [-1, 1]) out.push([s * (2.6 + i * 0.72), 0.95, 0.24 + (i * 5 % 3) * 0.04]); return out; },
    build(k) {
      const white = '#eeece7', F = k.F, H = k.H, n = 7, w = 1.5, g = 0.56, a = -(n - 1) * (w + g) / 2, t = 1.08, out = 0.45, holes = [[[-1.35, 0.08], [1.35, 0.08], [1.35, 1.5], [-1.35, 1.5]]];
      k.skin('plaster', '#dddbd5');
      k.around(() => { if (k.isFront) return; k.box(-k.h, k.h, 0, 2 * F - 0.1, 0, 0.05, '#93949a'); for (let f = 1; f < k.floors; f++) k.box(-k.h, k.h, f * F - 0.1, f * F + 0.08, 0, 0.16, white); k.box(-k.h, k.h, H - 0.2, H + 0.12, 0, 0.16, white);
        k.row({ step: 2, W: 1.25, lo: 0.3, hi: 0.78, frame: '#5f6468', nx: 2, glass: '#2b363e', o: 0.06 }); });
      for (let r = 0; r < 3; r++) for (let i = 0; i < n; i++) { const s = a + i * (w + g), y = 2.55 + r * 1.36; holes.push([[s - w / 2, y], [s + w / 2, y], [s + w / 2, y + t], [s - w / 2, y + t]]); k.window(s, y, w, t, { frame: '#c6cace', nx: 2, ny: 2, fw: 0.04, glass: '#33424d' }); }
      k.plate([[-k.h, 0], [k.h, 0], [k.h, H + 0.14], [-k.h, H + 0.14]], 0, out, white, 'plaster', holes);
      k.window(0, 0.1, 2.6, 1.38, { frame: '#6b7075', nx: 4, ny: 1, fw: 0.05, glass: '#2c373f' });
      k.box(-2, 2, 1.62, 1.75, out, 2.7, white); for (const s of [-1.8, 1.8]) k.cyl(s, 2.5, 0, 1.62, 0.055, 0.055, '#b9bcbe', 8); k.box(-2, 2, 0, 0.08, 0, 2.8, '#b5b1a7', 'slabs');
    },
  },

  // Physics: the big square portal that cars can drive under, red tiles inside, the real PHYSICAL SCIENCES panel, a row of flower pots
  'Department of Physics': {
    plants: () => [[-3.6, 0.8, 0.4], [3.6, 0.8, 0.4], [-4.5, 0.9, 0.45], [4.6, 0.9, 0.42], [6.2, 0.8, 0.4], [-6.4, 0.8, 0.38]],
    build(k) {
      const ochre = '#e3bf8b', W = 5.8, D = 3.1, Y = 1.95, T = 2.66; physicsWalls(k);
      k.box(-W / 2, W / 2, 0, 0.14, 0, D, '#b65a43', 'slabs'); k.box(-W / 2, W / 2, Y, T, 0, D, ochre);
      for (const s of [-1, 1]) { k.box(s * (W / 2 - 0.34) - 0.34, s * (W / 2 - 0.34) + 0.34, 0, Y, D - 0.72, D, ochre); k.box(s * 1.75 - 0.5, s * 1.75 + 0.5, 0, 0.42, D - 0.16, D, ochre); k.box(s * (W / 2 - 0.2) - 0.2, s * (W / 2 - 0.2) + 0.2, 0, Y, 0, 0.4, '#eedfc2'); }
      for (const o of [0.9, 1.7]) k.box(-W / 2 + 0.3, W / 2 - 0.3, Y - 0.14, Y, o, o + 0.14, '#f3e6c9');
      k.box(-2.3, 2.3, 0.14, Y - 0.05, 0, 0.11, '#3b342d'); k.window(0, 0.16, 2.7, 1.35, { frame: '#2c2b2a', nx: 6, ny: 2, fw: 0.05, glass: '#46525a', o: 0.13 });
      k.box(-1.25, 1.25, 2.12, 2.5, D, D + 0.05, '#5d4d46'); k.letters('PHYSICAL SCIENCES', 0, 2.31, 2.4, 0.32, D + 0.06, '#d9cebc', { bg: '#6b5b53' });
      k.small(() => { for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const p = s * (1.1 + i * 0.24); k.cyl(p, D + 0.22, 0, 0.14, 0.07, 0.1, '#a2583d', 6); k.cyl(p, D + 0.22, 0.14, 0.36, 0.11, 0.05, i % 2 ? '#9c3550' : '#56813e', 6); } });
    },
  },
  'Centre for High Energy Physics': {
    build(k) {
      physicsWalls(k);
      k.box(-1.9, 1.9, 1.5, 1.74, 0, 1.3, '#e3bf8b'); for (const s of [-1.65, 1.65]) k.box(s - 0.14, s + 0.14, 0.08, 1.5, 0.95, 1.2, '#e3bf8b');
      k.box(-1.5, 1.5, 0.08, 1.5, 0, 0.11, '#3b342d'); k.window(0, 0.1, 2, 1.25, { frame: '#2c2b2a', nx: 4, fw: 0.05, glass: '#46525a', o: 0.13 }); k.box(-1.9, 1.9, 0, 0.08, 0, 1.4, '#b65a43', 'slabs');
    },
  },

  // Chemical Sciences: peach walls over a burnt-orange ground floor, windows with one orange side, open bridges with railings on
  // white columns between the two blocks, which is where you go in
  'A V Rama Rao Auditorium': {
    plants: () => { const out = []; for (let i = 0; i < 7; i++) out.push([5.1 + i * 0.5, 0.6, 0.26], [-5.1 - i * 0.5, 0.6, 0.26]); return out; },
    build(k) {
      const peach = '#f0d2aa', orange = '#bb683f', F = k.F, H = k.H, B = 4.6;
      k.skin('plaster', peach);
      const look = { frame: '#4e4b48', nx: 3, glass: '#2d373d', o: 0.08 };
      k.around(() => {
        const { mids } = k.bays(2.3), gap = k.isFront ? B : 0;
        const run = (y0, y1, o, c) => { if (gap) { k.box(-k.h, -gap, y0, y1, 0, o, c); k.box(gap, k.h, y0, y1, 0, o, c); } else k.box(-k.h, k.h, y0, y1, 0, o, c); };
        run(0, F + 0.15, 0.06, orange); k.box(-k.h, k.h, H - 0.06, H + 0.06, 0, 0.12, '#a65a3c');
        for (const s of mids) for (let f = 0; f < k.floors; f++) { if (gap && Math.abs(s) < gap + 0.75) continue; const y = f * F + 0.5; k.window(s + 0.14, y, 0.95, 0.85, look); k.box(s - 0.56, s - 0.335, y, y + 0.85, 0, 0.09, f ? '#c4603a' : '#8e4326'); }
      });
      // the bridges
      for (let f = 1; f < k.floors; f++) { k.box(-B, B, f * F + 0.05, f * F + F - 0.05, 0, 0.02, '#87705d'); k.box(-B, B, f * F - 0.2, f * F + 0.05, 0, 0.72, '#f3dcb9');
        k.small(() => { k.box(-B, B, f * F + 0.5, f * F + 0.54, 0.64, 0.68, '#6a4436'); for (let s = -B + 0.1; s < B; s += 0.2) k.box(s, s + 0.016, f * F + 0.05, f * F + 0.5, 0.65, 0.67, '#6a4436'); }); }
      k.box(-B, B, H - 0.3, H + 0.06, 0, 0.74, '#f3dcb9'); for (const s of [-B + 0.14, -B / 3, B / 3, B - 0.14]) k.box(s - 0.13, s + 0.13, 0, H - 0.3, 0.44, 0.7, '#f4efe6');
      k.box(-B + 0.3, B - 0.3, 0.08, F - 0.2, 0, 0.03, '#3a322c'); k.window(0, 0.1, 2.6, 1.25, { frame: '#77736c', nx: 4, fw: 0.05, glass: '#33404a', o: 0.045 }); k.box(-B, B, 0, 0.08, 0, 0.95, '#b9b3a8', 'slabs');
    },
  },
};
