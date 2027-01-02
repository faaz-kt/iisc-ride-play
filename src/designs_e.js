// Designs made from photos of the real buildings, fifth set. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.
export const DESIGNS_E = {
  // Aerospace Engineering: smooth cream walls on a pinkish stone base, little red-brown slits in rows, a wooden door up a few red steps,
  // and two leaning brown steel legs that carry a dark canopy high over the entrance (the wing-shaped roofs are in src/buildings.js)
  'Department of Aerospace Engineering': {
    plants: () => [[-2.6, 1.3, 0.42], [-3.5, 1.1, 0.5], [2.7, 1.2, 0.36], [4, 0.9, 0.44], [5.6, 0.8, 0.36]],
    build(k) {
      const cream = '#ecdcb4', stone = '#ad7867', steel = '#57423a', H = k.H;
      k.skin('plaster', cream);
      k.around(() => {
        k.box(-k.h, k.h, 0, 1, 0, 0.09, stone, 'ashlar'); k.box(-k.h, k.h, H - 0.12, H + 0.1, 0, 0.16, '#dcc595');
        k.bays(2.6).mids.forEach((s, i) => { if (k.isFront && Math.abs(s) < 2) return;
          if (i % 2) for (const y of [1.3, 2.5]) for (const d of [-0.5, 0, 0.5]) k.window(s + d, y, 0.2, 0.5, { frame: '#8f3f30', nx: 1, glass: '#3a2a28' });
          else { k.window(s, 2.3, 0.95, 0.85, { frame: '#4a4038', nx: 2, glass: '#2c363c', surround: ['#dcc595', 0.05, 0.06] }); k.window(s, 1.2, 0.95, 0.6, { frame: '#4a4038', nx: 2, glass: '#2c363c', surround: ['#dcc595', 0.05, 0.06] }); } });
      });
      k.box(-1.25, 1.25, 0.4, 2.15, 0, 0.1, '#3a2f28'); for (const s of [-1.15, 1.15]) k.box(s - 0.14, s + 0.14, 0, 2.3, 0, 0.45, cream); k.box(-1.29, 1.29, 2.1, 2.3, 0, 0.45, cream);
      k.window(0, 0.42, 1.6, 1.5, { frame: '#7d442d', nx: 4, ny: 2, fw: 0.07, glass: '#4a3a30', o: 0.11 });
      k.box(-1.2, 1.2, 0, 0.4, 0, 1, '#b25c45', 'slabs'); k.steps(0, 2.1, 4, 1, { rise: 0.1, run: 0.22, color: '#b25c45', cheek: cream, cw: 0.18, up: 0.3 });
      for (const d of [-1, 1]) for (const [o, a, b] of [[1.45, 1.85, 0.42], [0.55, 1.6, 0.42]]) k.plate([[d * a, 0], [d * (a + 0.15), 0], [d * (b + 0.13), 5.5], [d * b, 5.5]], o, o + 0.15, steel);
      k.box(-0.62, 0.62, 5.36, 5.5, 0.5, 1.65, steel); k.slab([[-2.6, 0.3], [-1, -0.9], [1, -0.9], [2.6, 0.3], [1.4, 2.7], [-1.4, 2.7]], 5.5, 5.62, '#34373b');
    },
  },

  // Health Centre: red walls between cream pillars, a thick cream canopy over an open entrance, red letters on its edge
  'Health centre': {
    plants: () => [[2.9, 1.2, 0.36], [3.6, 1.5, 0.42], [4.4, 1.1, 0.34], [-3.2, 0.7, 0.3], [-4.2, 0.7, 0.34]],
    build(k) {
      const red = '#b04a40', cream = '#eee4c8', H = k.H, W = 4.6, D = 2.5;
      k.skin('brick', red);
      k.around(() => { k.box(-k.h, k.h, H - 0.24, H + 0.06, 0, 0.18, cream); k.box(-k.h, k.h, 0, 0.18, 0, 0.06, '#8d7f6c');
        const { edges, mids } = k.bays(2.3); for (const s of edges) if (!(k.isFront && Math.abs(s) < 2)) k.post(s, 0.28, 0, H - 0.24, 0.2, cream);
        for (const s of mids) if (!(k.isFront && Math.abs(s) < W / 2 + 0.4)) k.window(s, 0.72, 1.2, 1.05, { frame: '#e6dfcd', nx: 3, ny: 2, glass: '#2f3a3f', hood: [cream, 0.34, 0.08, 0.1] }); });
      k.prism(-W / 2, W / 2, [[0, 1.66], [D, 1.46], [D, 1.92], [0, 2.02]], cream);
      for (const [s, o] of [[-W / 2 + 0.2, 1.1], [-W / 2 + 0.2, 0.15], [W / 2 - 0.2, 0.15]]) k.box(s - 0.17, s + 0.17, 0, 1.64, o, o + 0.36, cream);
      k.letters('HEALTH CENTRE', 0.95, 1.69, 2, 0.24, D + 0.012, '#c22f2d');
      k.box(-W / 2 + 0.4, W / 2 - 0.4, 0.08, 1.64, 0, 0.03, '#3a2a25'); k.window(-0.7, 0.1, 1.5, 1.35, { frame: '#5f3c2a', nx: 2, ny: 2, fw: 0.07, glass: '#2b3230', o: 0.045 }); k.window(1, 0.5, 1.1, 0.9, { frame: '#5f3c2a', nx: 2, glass: '#2b3230', o: 0.045 });
      k.box(-W / 2, W / 2, 0, 0.08, 0, D + 0.5, '#b3a794', 'slabs');
    },
  },

  // Chemical Engineering: cream walls with brick-red panels between the windows, maroon ledges along every floor, open passages with
  // white railings over the way in. Only "ENGG" of the black letters can be read in the photo; the line above it is the department's name
  'Chemical Engineering': {
    plants: () => [[-3.4, 0.9, 0.4], [-4.4, 0.8, 0.36], [3.5, 0.9, 0.44], [5, 0.85, 0.36], [6.6, 0.8, 0.4], [-7, 0.85, 0.42]],
    build(k) {
      const cream = '#f1e6d0', red = '#b34c3e', ledge = '#ab6257', F = k.F, H = k.H, C = 2.7;
      k.skin('plaster', cream);
      k.around(() => {
        k.box(-k.h, k.h, H - 0.2, H + 0.08, 0, 0.34, '#f5ecda'); const { step, edges, mids } = k.bays(2.3), near = (s) => k.isFront && Math.abs(s) < C + 0.7;
        for (let f = 0; f < k.floors; f++) { const L = (a, b) => k.box(a, b, f * F + 1.34, f * F + 1.43, 0, 0.46, ledge); if (k.isFront) { L(-k.h, -C - 0.1); L(C + 0.1, k.h); } else L(-k.h, k.h);
          for (const s of mids) if (!near(s)) k.window(s, f * F + 0.48, step - 0.95, 0.84, { frame: '#5e544a', nx: 3, glass: '#2f383c', grille: k.isFront ? '#6e665c' : null });
          for (const s of edges) if (!near(s) && Math.abs(s) < k.h - 0.3) k.box(s - 0.3, s + 0.3, f * F + 0.1, f * F + F - 0.05, 0, 0.07, red, 'brick'); }
      });
      for (let f = 1; f < k.floors; f++) { k.box(-C, C, f * F + 0.06, f * F + F - 0.2, 0, 0.02, '#8d7f6e'); k.box(-C, C, f * F - 0.16, f * F + 0.06, 0, 0.8, '#f5ecda');
        k.small(() => { for (const y of [0.18, 0.32, 0.46]) k.box(-C, C, f * F + 0.06 + y, f * F + 0.09 + y, 0.72, 0.76, '#f8f5ee'); for (let s = -C; s < C; s += 0.45) k.box(s, s + 0.03, f * F + 0.06, f * F + 0.54, 0.72, 0.76, '#f8f5ee'); }); k.window(0, f * F + 0.1, 1.1, 1.1, { frame: '#6b5344', nx: 2, glass: '#333c3e' }); }
      for (const s of [-C + 0.1, C - 0.1]) k.box(s - 0.13, s + 0.13, 0, H - 0.2, 0.52, 0.8, '#f5ecda');
      k.box(-C + 0.3, C - 0.3, 0.1, F - 0.16, 0, 0.03, '#3f352d'); k.window(0, 0.12, 2, 1.2, { frame: '#6b5344', nx: 4, fw: 0.06, glass: '#2f383c', o: 0.045 }); k.box(-C, C, 0, 0.1, 0, 1.2, '#b5aa97', 'slabs');
      k.box(-5.15, -3.85, 2 * F + 0.06, 2 * F + 0.1, 0, 0.14, '#cfc3ac'); k.letters('CHEMICAL\nENGG', -4.5, 2 * F + 0.27, 1.2, 0.32, 0.03, '#2c2b2d');
      k.prism(3.2, 6, [[0, 1.5], [1.1, 1.28], [1.1, 1.33], [0, 1.55]], '#bf5348', 'sheet'); for (const s of [3.35, 5.85]) k.box(s - 0.04, s + 0.04, 0, 1.3, 1, 1.06, '#8b8f90');
    },
  },

  // Laboratory for Hypersonic and Shock Wave Research: white walls with big pale blue letters, windows in tall white frames, a white
  // porch with a pointed roof, clipped hedges along the path
  'Laboratory for Hypersonic and Shock Wave Research': {
    plants: (d) => { const out = []; for (let o = 2.4; o < Math.min(11, d.to - 1); o += 0.62) for (const s of [-1.25, 1.25]) out.push([s, o, 0.3]); for (let i = 0; i < 9; i++) out.push([-2.9 - i * 0.66, 0.8, 0.28]); return out; },
    build(k) {
      const white = '#f6f4ee', F = k.F, H = k.H, W = 3.8, D = 1.5, Y = 1.75;
      k.skin('plaster', '#efece3');
      k.around(() => {
        k.box(-k.h, k.h, H - 0.14, H + 0.08, 0, 0.14, white);
        for (const s of k.bays(3.2).mids) { if (k.isFront && Math.abs(s) < W / 2 + 0.9) continue;
          k.box(s - 0.82, s + 0.82, 0.24, 2.16, 0, 0.03, '#8b6a45'); k.window(s, 0.66, 1.64, 0.82, { frame: '#3f3a36', nx: 4, glass: '#2b3136', o: 0.04 }); k.window(s, 1.66, 1.64, 0.42, { frame: '#3f3a36', nx: 4, glass: '#39454d', o: 0.04 });
          for (const d of [-1, 1]) k.box(s + d * 0.9 - 0.09, s + d * 0.9 + 0.09, 0.1, 2.3, 0, 0.24, white); for (const [a, b] of [[2.16, 2.3], [1.5, 1.62], [0.5, 0.62]]) k.box(s - 0.82, s + 0.82, a, b, 0, 0.24, white);
          k.window(s, 2 * F + 0.5, 1.4, 0.72, { frame: '#3f3a36', nx: 3, glass: '#2b3136', hood: [white, 0.3, 0.08, 0.1], sill: white }); }
      });
      if (k.h > 9) k.letters('LABORATORY FOR HYPERSONIC\nAND SHOCK WAVE RESEARCH', -5.9, 2.92, 4.6, 0.72, 0.02, '#7397c8');
      for (const s of [-W / 2 + 0.2, W / 2 - 0.2]) k.box(s - 0.17, s + 0.17, 0, Y, D - 0.4, D - 0.06, white);
      k.plate([[-W / 2 - 0.2, Y], [W / 2 + 0.2, Y], [W / 2 + 0.2, Y + 0.14], [0, Y + 0.8], [-W / 2 - 0.2, Y + 0.14]], 0, D + 0.1, white);
      k.box(-1.4, 1.4, 0.1, Y, 0, 0.03, '#33302d'); k.window(0, 0.12, 1.8, 1.4, { frame: '#4b4640', nx: 2, ny: 5, fw: 0.05, glass: '#33383b', o: 0.045 }); k.box(-W / 2, W / 2, 0, 0.1, 0, D + 0.1, '#b9b3a6', 'slabs');
    },
  },

  // NMR Research Centre: deep pale concrete uprights with brick-red edges, lattice and slats between them, a white canopy with the blue
  // letters, held up by one brick-red post
  'NMR centre': {
    plants: () => [[-3, 0.9, 0.4], [-4, 1, 0.46], [4.6, 0.9, 0.4], [6, 0.95, 0.36]],
    build(k) {
      const pale = '#d8cfc0', red = '#a9573f', F = k.F, H = k.H, W = 3, D = 1.65, Y = 1.46;
      k.skin('plaster', '#a59d91');
      k.around(() => {
        const { step, edges, mids } = k.bays(1.45);
        for (const s of edges) { if (k.isFront && Math.abs(s) < 1.3) continue; k.post(s, 0.15, 0, H, 0.6, pale); const c = Math.max(-k.h + 0.075, Math.min(k.h - 0.075, s)); k.box(c - 0.075, c + 0.075, 0, H, 0.6, 0.64, red); }
        for (const y of [F - 0.1, H - 0.16]) k.box(-k.h, k.h, y, y + 0.22, 0, 0.5, red);
        mids.forEach((s, i) => { for (let f = 0; f < k.floors; f++) { if (k.isFront && f === 0 && Math.abs(s) < W / 2 + 0.3) continue; const y = f * F, w = step - 0.14;
          k.window(s, y + 0.3, w, F - 0.62, { frame: '#6d6459', nx: 1, glass: '#2d3437' });
          if (i % 4 === 1) k.box(s - w / 2, s + w / 2, y + 0.14, y + F - 0.14, 0.3, 0.36, '#ece7dc', 'jaali'); else if (i % 2 === 0) k.small(() => { for (let j = 0; j < 4; j++) k.box(s - w / 2, s + w / 2, y + 0.36 + j * 0.36, y + 0.42 + j * 0.36, 0.22, 0.5, pale); }); } });
      });
      k.box(-W / 2, W / 2, Y, Y + 0.3, 0, D, '#efeee8'); k.letters('NMR RESEARCH CENTRE', 0.1, Y + 0.15, 2.4, 0.22, D + 0.012, '#2b3f86', { bg: '#f8f8f4' }); k.box(-W / 2 - 0.2, -W / 2, 0, Y + 0.4, D - 0.36, D - 0.14, red);
      k.box(-1.2, 1.2, 0.08, Y, 0, 0.03, '#2e2a27'); k.window(0, 0.1, 1.7, 1.2, { frame: '#54493f', nx: 3, fw: 0.06, glass: '#2b3336', o: 0.045 }); k.box(-W / 2, W / 2, 0, 0.08, 0, D, '#b6b0a4', 'slabs');
      k.small(() => { for (const y of [0.3, 0.52]) k.box(1.6, 4.4, y, y + 0.035, 1.2, 1.235, '#c3c8ca'); for (let s = 1.6; s < 4.5; s += 0.69) k.box(s, s + 0.035, 0, 0.55, 1.2, 1.235, '#c3c8ca'); });
    },
  },

  // Faculty Club: long low courses of buff stone with thin dark lines, a deep flat porch, and the real dark blue board along its edge
  'Faculty Club': {
    plants: () => [[3.4, 0.9, 0.4], [4.4, 1, 0.5], [-3.5, 0.9, 0.42], [-4.6, 0.85, 0.36], [6, 0.85, 0.4], [-6.4, 0.9, 0.44]],
    build(k) {
      const buff = '#c3b28f', line = '#5d3d2e', H = k.H, W = 5.4, D = 2.2, Y = 1.5;
      k.skin('ashlar', buff);
      k.around(() => { k.box(-k.h, k.h, 0.34, 0.4, 0, 0.03, line); k.box(-k.h, k.h, H - 0.24, H + 0.06, 0, 0.3, '#e6dfcf'); const out = (s) => k.isFront && Math.abs(s) < W / 2 + 0.7; for (const s of k.bays(2.7).mids) for (const [y, h] of [[0.6, 0.75], [1.95, 0.6]]) if (!out(s)) k.window(s, y, 1.8, h, { frame: '#5f4a3a', nx: 4, glass: '#2e373a', hood: ['#e6dfcf', 0.36, 0.07, 0.1] }); });
      k.box(-W / 2, W / 2, Y, Y + 0.44, 0, D, '#ebe5d6'); k.box(-W / 2, -W / 2 + 0.3, 0, Y, 0, D, buff, 'ashlar'); k.box(W / 2 - 0.3, W / 2, 0, Y, 0, 0.9, buff, 'ashlar');
      for (const [a, b, o] of [[-W / 2, -W / 2 + 0.3, D + 0.012], [W / 2 - 0.3, W / 2, 0.912]]) k.box(a, b, Y - 0.12, Y - 0.06, 0, o, line);
      k.letters('THE  FACULTY  CLUB', -0.5, Y + 0.22, 4, 0.32, D + 0.014, '#f3f5f9', { bg: '#232c66' }); k.box(1.52, 2.5, Y + 0.06, Y + 0.38, D, D + 0.014, '#46a3da');
      k.box(-W / 2 + 0.35, W / 2 - 0.35, 0.1, Y, 0, 0.03, '#a8987a', 'ashlar'); k.window(0.3, 0.12, 1.8, 1.2, { frame: '#3b3630', nx: 3, fw: 0.06, glass: '#232a2d', o: 0.045 }); k.letters('FACULTY CLUB', -1.55, 0.95, 0.62, 0.2, 0.045, '#f3f5f9', { bg: '#2b4f9c' });
      k.box(-W / 2, W / 2, 0, 0.1, 0, D + 0.1, '#b0a590', 'slabs');
    },
  },

  // Central Purchase and Stores, beside OPB: one long low stone house with green doors and green shutters under a pinkish-red tiled roof
  'bldg 84,276': {
    plants: () => [[-4.5, 0.6, 0.3], [5.3, 0.6, 0.34], [-12, 0.6, 0.36], [11, 0.6, 0.3]],
    build(k) {
      const stone = '#aaa08d', green = '#3f7d60', H = k.H;
      k.skin('ashlar', stone);
      k.around(() => { k.box(-k.h, k.h, 0, 0.22, 0, 0.07, '#8d8474', 'ashlar'); k.box(-k.h, k.h, H - 0.12, H + 0.02, 0, 0.14, '#7d5342');
        k.bays(2.4).mids.forEach((s, i) => { if (i % 3 === 1) { k.box(s - 0.62, s + 0.62, 0, 1.62, 0, 0.07, '#c5bca8'); k.window(s, 0.06, 1, 1.46, { frame: green, nx: 2, ny: 3, fw: 0.1, glass: '#35684f', o: 0.08 }); k.box(s - 0.7, s + 0.7, 0, 0.07, 0, 0.5, '#a39a88', 'slabs'); }
          else { k.window(s, 0.66, 0.8, 0.9, { frame: green, nx: 2, ny: 2, fw: 0.06, glass: '#2b3330', sill: '#c5bca8' }); k.small(() => { for (const d of [-1, 1]) { k.box(s + d * 0.62 - 0.2, s + d * 0.62 + 0.2, 0.66, 1.56, 0, 0.05, green, 'sheet'); } }); k.box(s - 0.52, s + 0.52, 1.6, 1.74, 0, 0.06, '#c5bca8'); } }); });
    },
  },
};
