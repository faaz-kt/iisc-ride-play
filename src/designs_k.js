// Guest houses, Janata Bazaar, the tent canteen, the aerodynamics hall, Little Elly. The parts (k.box, k.prism, k.window...) are explained in src/design.js.
// Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.

// ---- helpers for a building made of many blocks that all stand square to each other
// The four sides of a block, as walls the kit can work on. `base` is a real wall that looks the same way as the block's front (side 'F');
// 'B' = back, 'L' and 'R' = left and right as you face the front. `like` = real walls that look (almost) those ways, for their light
const sidesOf = (k, base, like) => {
  const [rx, rz] = base.r, [nx, nz] = base.n, way = { F: [nx, nz], B: [-nx, -nz], L: [-rx, -rz], R: [rx, rz] }; let count = 100;
  return (side, [s0, s1, o0, o1]) => {
    const n = way[side], L = side === 'F' || side === 'B' ? s1 - s0 : o1 - o0, s = side === 'L' ? s0 : side === 'R' ? s1 : (s0 + s1) / 2, o = side === 'F' ? o1 : side === 'B' ? o0 : (o0 + o1) / 2;
    return { i: count++, L, h: L / 2, m: [base.m[0] + rx * s + nx * o, base.m[1] + rz * s + nz * o], n, r: [n[1], -n[0]], look: like[side].look, N: like[side].N, left: 0, right: 0 };
  };
};
// a flat roof with a low wall round it, on top of a block that ends at y. Its floor stays inside the low wall, so no two faces share a place
const flatRoof = (k, s0, s1, o0, o1, y, { lip, w, edge, floor }) => {
  k.cube(s0 + w / 2, s1 - w / 2, y, y + 0.02, o0 + w / 2, o1 - w / 2, floor); k.cube(s0, s1, y, y + lip, o1 - w, o1, edge); k.cube(s0, s1, y, y + lip, o0, o0 + w, edge);
  k.cube(s0, s0 + w, y, y + lip, o0 + w, o1 - w, edge); k.cube(s1 - w, s1, y, y + lip, o0 + w, o1 - w, edge);
};
const rect = (a, b, y0, y1) => [[a, y0], [b, y0], [b, y1], [a, y1]];
// a plastic chair; turn = 1, -1 (facing out or in) or 0 (facing right) or 2 (left)
const chair = (k, s, o, turn, color) => {
  const w = 0.2, h = 0.23, leg = (x, z) => k.cube(x - 0.014, x + 0.014, 0.05, h, z - 0.014, z + 0.014, color);
  k.cube(s - w / 2, s + w / 2, h, h + 0.025, o - w / 2, o + w / 2, color); for (const a of [-0.08, 0.08]) for (const b of [-0.08, 0.08]) leg(s + a, o + b);
  const back = turn === 1 ? [s - w / 2, s + w / 2, o - w / 2 - 0.02, o - w / 2] : turn === -1 ? [s - w / 2, s + w / 2, o + w / 2, o + w / 2 + 0.02] : turn === 0 ? [s - w / 2 - 0.02, s - w / 2, o - w / 2, o + w / 2] : [s + w / 2, s + w / 2 + 0.02, o - w / 2, o + w / 2];
  k.cube(back[0], back[1], h, h + 0.24, back[2], back[3], color);
};
const table = (k, s, o, color = '#c9c6bf') => { k.cube(s - 0.24, s + 0.24, 0.36, 0.385, o - 0.24, o + 0.24, color); for (const a of [-0.2, 0.2]) for (const b of [-0.2, 0.2]) k.cube(s + a - 0.012, s + a + 0.012, 0.05, 0.36, o + b - 0.012, o + b + 0.012, '#8b8f90'); };
// a round shape seen from above, for k.slab
const disc = (s, o, r, n = 18, from = 0, to = 6.2832) => Array.from({ length: n }, (_, i) => { const a = from + (to - from) * i / (to - from > 6.2 ? n : n - 1); return [s + Math.cos(a) * r, o + Math.sin(a) * r]; });

export const DESIGNS_K = {
  // Centenary Visitors House: soft peach plaster, made of square blocks that step up and down, flat roofs with a thin brown edge, little pairs
  // of slots near the corners of every roof wall, a tall tower with a deep niche, and a wide porch under a heavy beam
  'Centenary Visitors House': {
    front: 87, door: 2.4, walk: true, bare: true,
    plants: () => [[1.2, 3.1, 0.34], [0.5, 3.0, 0.3], [-0.3, 3.1, 0.36], [-1.2, 0.8, 0.34], [-2, 0.7, 0.3], [-2.8, 0.8, 0.36]],
    build(k) {
      const wall = '#eecbac', pale = '#f5d8bc', edge = '#a87866', slot = '#8c6252', roof = '#c6b3a4', P = 7.8, floor = 1.67;
      const base = k.walls[76], side = sidesOf(k, base, { F: base, B: k.walls[38], L: k.walls[87], R: k.walls[80] });
      // every block: from s0 to s1 and from o0 to o1, measured on the long north wall, and its height
      const B = [
        [-16.7, -11.6, -3.5, 3.2, 8, 0.6],                                                                          // the tower
        [-16.69, -9.5, 3.2, P, 3.75], [-11.6, -9.52, -3.5, 3.2, 4.3], [-19.9, -16.7, -8.2, -2.6, 3.75], [-16.7, -9.8, -8.25, -3.5, 5.4],   // round it
        [-25.1, -19.9, -9.4, -1.0, 5.4], [-26.8, -25.1, -8.3, -3.1, 4.2], [-32.1, -26.8, -9.4, -1.5, 3.75], [-35.2, -32.1, -8.4, -3.1, 5.4], [-41.6, -35.2, -9.5, -1.6, 3.75],   // the long wing east
        [-50.5, -41.6, -1.6, 4.3, 5.4], [-48.1, -42.8, 4.3, 7.5, 3.75], [-49.7, -41.4, 7.5, 12.3, 4.4], [-48.4, -43.1, 12.3, 13.4, 2.3], [-47.3, -41.6, -5.2, -1.6, 3.75], [-44, -41.6, -8.9, -5.2, 5.4],
        [-9.6, -6, -6.1, -1.05, 5.4], [-6, 1, -6.2, 0, 3.75], [1, 6, -6.2, 0, 4.4], [6, 10.3, -6, -0.9, 3.75], [3.7, 10.3, -10, -6, 5.4],   // and west
        [-9.7, -4.2, -14, -6.1, 3.75], [-9.5, -3.5, -21, -14, 5.4], [-3.5, 0, -20.8, -13.9, 3.75]];
      const inside = (me, s, o, y) => B.some((b) => b !== me && s > b[0] && s < b[1] && o > b[2] && o < b[3] && b[4] > y);   // is this spot hidden in another block?
      for (const b of B) {
        const [s0, s1, o0, o1, h, t = 0.2] = b; k.at(base); k.cube(s0 + t, s1 - t, 0, h - 0.28, o0 + t, o1 - t, roof);
        for (const d of 'FBLR') {
          const w = side(d, b), out = (x, y) => { const g = [0.3, x]; return d === 'F' ? inside(b, (s0 + s1) / 2 + x, o1 + g[0], y) : d === 'B' ? inside(b, (s0 + s1) / 2 - x, o0 - g[0], y) : d === 'L' ? inside(b, s0 - g[0], (o0 + o1) / 2 + x, y) : inside(b, s1 + g[0], (o0 + o1) / 2 - x, y); };
          const H = w.h, holes = [], wins = []; let shown = false; for (let x = -H + 0.1; x <= H; x += 0.5) if (!out(x, h - 0.05)) { shown = true; break; } if (!shown) continue;
          k.at(w); const tower = b === B[0], n = Math.floor((w.L - 0.5) / 1.8), floors = Math.round((h - 0.4) / floor), porch = (x, y) => d === 'F' && b === B[1] && y < 2.6;
          // the tall niche with a balcony on each floor: on the tower and on the other high blocks
          const deep = (tower && d !== 'B') || (h === 5.4 && w.L > 4.6 && !out(0, 2)), ns = tower ? 0.2 : 0, nw = tower ? 0.72 : 0.62;
          if (deep) { holes.push(rect(ns - nw, ns + nw, tower ? 3.95 : 1.85, h - 0.75)); k.face([[ns - nw, 1.8, 0.02 - t], [ns + nw, 1.8, 0.02 - t], [ns + nw, h - 0.7, 0.02 - t], [ns - nw, h - 0.7, 0.02 - t]], [0, 0, 1], '#c98f72'); }
          for (let f = 0; f < floors; f++) {
            const y = f * floor + 0.62;
            if (deep && f > 0) { const z = f * floor + 0.2; if (z > (tower ? 4.2 : 1.8)) k.box(ns - nw, ns + nw, z, z + 0.42, -0.12, 0.05, pale); if (z > (tower ? 4.2 : 1.8)) k.window(ns, z + 0.45, 0.8, 0.72, { frame: '#5b4a40', nx: 2, glass: '#2b2f31', o: 0.03 - t }); }
            for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * 1.8; if (deep && Math.abs(x - ns) < 1.25 && f > 0) continue; if (out(x, y + 0.5) || porch(x, y)) continue; holes.push(rect(x - 0.38, x + 0.38, y, y + 0.84)); wins.push([x, y]); }
          }
          k.plate(rect(-H, H, 0, h), -t, 0, wall, 'plaster', holes); for (const [x, y] of wins) k.window(x, y, 0.76, 0.84, { frame: '#4d443f', nx: 2, ny: 1, fw: 0.04, glass: '#333b40', o: 0.03 - t, sill: pale });
          k.box(-H - 0.03, H + 0.03, h, h + 0.06, -0.25, 0.03, edge);                                                // the thin brown edge
          for (const c of [-H + 0.4, H - 0.4]) for (const x of [c - 0.1, c + 0.1]) if (!out(x, h - 0.4)) k.face([[x - 0.045, h - 0.48, 0.012], [x + 0.045, h - 0.48, 0.012], [x + 0.045, h - 0.17, 0.012], [x - 0.045, h - 0.17, 0.012]], [0, 0, 1], slot);
        }
      }
      // the porch: a heavy beam on a solid side block and a slim pier, glass doors in the dark behind
      k.at(base); const a = -16.9, e = -10.1, D = 11.3, top = 1.62, H = 2.5;
      k.cube(a, e, top, H - 0.15, P, D, wall); flatRoof(k, a, e, P, D, H - 0.15, { lip: 0.15, w: 0.16, edge: wall, floor: roof });
      k.cube(a - 0.03, e + 0.03, H, H + 0.06, D - 0.2, D + 0.03, edge); k.cube(a - 0.03, a + 0.2, H, H + 0.06, P, D - 0.2, edge); k.cube(e - 0.2, e + 0.03, H, H + 0.06, P, D - 0.2, edge);
      k.cube(a, a + 0.3, 0, top, D - 0.35, D, wall); k.cube(a, a + 0.3, 0, top, P, D - 1.35, wall); k.cube(e - 0.45, e, 0, top, D - 0.45, D, pale); k.cube(e - 0.3, e, 0, top, P, P + 1.5, wall);
      for (const s of [a + 0.5, a + 0.72, a + 1.25, a + 1.47, e - 0.5, e - 0.72]) k.cube(s - 0.045, s + 0.045, 2.0, 2.3, D, D + 0.012, slot);
      for (const o of [D - 0.4, D - 0.62, P + 0.9, P + 0.68]) k.cube(a - 0.012, a, 2.0, 2.3, o - 0.045, o + 0.045, slot);
      for (const [s, d] of [[a, -1], [e - 0.62, 1]]) { k.bar([s, 1.25, D - 0.3], [s + d * 0.02, 0.72, D - 1.9], 0.5, 0.07, pale); }   // sloping slabs beside the openings
      k.cube(a + 0.3, e - 0.1, 0.02, top, P + 0.01, P + 0.06, '#9a7460'); k.at(side('F', [a + 0.3, e, P, P + 0.06])); k.window(0.2, 0.08, 4.2, 1.32, { frame: '#4f4038', nx: 7, fw: 0.045, glass: '#2f3a3b', o: 0.03 });
      // the lower block on its left, with the small side door and a slit
      k.at(base); const low = [-18.5, -16.9, 4.6, 9.8]; k.cube(low[0], low[1], 0, 1.95, low[2], low[3], wall); flatRoof(k, ...low, 1.95, { lip: 0.2, w: 0.14, edge: wall, floor: roof });
      k.cube(low[0] - 0.03, low[0] + 0.16, 2.15, 2.21, low[2] - 0.03, low[3] + 0.03, edge); k.cube(low[0], low[1], 2.15, 2.21, low[3] - 0.16, low[3] + 0.03, edge);
      k.at(side('L', low)); k.box(-0.35, 0.35, 0.05, 1.12, 0, 0.012, '#6b4e42'); k.window(1.0, 0.5, 0.18, 0.62, { frame: '#4d443f', nx: 1, glass: '#333b40', o: 0.014 }); k.window(-1.5, 0.55, 0.76, 0.7, { frame: '#4d443f', nx: 2, glass: '#333b40', o: 0.014 });
      k.box(-0.55, 0.55, 1.2, 1.27, 0, 0.5, pale); for (const s of [2.05, 2.25, -2.05, -2.25]) k.box(s - 0.045, s + 0.045, 1.7, 2.0, 0, 0.012, slot);
      // the drive up to the porch, a kerb, and two round lamps on green poles
      k.at(base); k.cube(a + 0.1, e, 0, 0.045, P, 13.2, '#a9a196', 'slabs'); k.cube(-15.2, -11.6, 0.045, 0.12, P, P + 0.9, '#b9ab9b', 'slabs');
      k.raw = true; for (const s of [a - 0.9, e + 0.6]) { k.cyl(s, 12, 0, 1.9, 0.035, 0.03, '#3d6a55', 6); k.cyl(s, 12, 1.88, 1.96, 0.07, 0.15, '#eeeae0', 12); k.cyl(s, 12, 1.96, 2.1, 0.15, 0.15, '#f4f1e8', 12); k.cyl(s, 12, 2.1, 2.19, 0.15, 0.07, '#f8f5ee', 12); } k.raw = false;
    },
  },

  // Janata Bazaar: cream-yellow, three floors of wide sliding windows between square piers, grey stone at both ends. In front of it a low row of
  // shops under a red tiled roof on white columns, with one small gable, and SUPER MARKET in green on a white board over the steps
  'Janata Bazaar': {
    door: 0.2, walk: true, posts: [[-3.5, 2.05, 0.15], [-1.55, 2.05, 0.15], [0.9, 2.05, 0.15], [2.9, 2.05, 0.15], [4.95, 2.05, 0.15]],
    plants: () => [[-1.7, 2.5, 0.22], [1.7, 2.6, 0.24], [3.6, 2.6, 0.3], [-4.4, 2.7, 0.2]],
    build(k) {
      const wall = '#f3d8a2', beam = '#fae6b9', white = '#f3f0e9', tile = '#c47f70', grey = '#cbc5bc', H = k.H, Z = 0.3, level = [0, 2.2, 3.6, H];   // the shops' floor is higher than the two above
      k.skin('plaster', wall);
      k.around(() => {
        const { step, edges, mids } = k.bays(1.44), front = k.isFront, long = k.w.L > 7, n = mids.length;
        k.box(-k.h, k.h, 0, 0.22, 0, 0.05, '#b49a78');
        for (let f = 1; f < 4; f++) k.box(-k.h, k.h, level[f] - 0.2, level[f] + (f === 3 ? 0.14 : 0.08), 0, f === 3 ? 0.4 : 0.3, beam);
        for (const s of edges) k.post(s, 0.24, front ? 2.2 : 0, H, 0.24, beam);
        mids.forEach((s, i) => { for (let f = front ? 1 : 0; f < 3; f++) { const y = level[f], top = level[f + 1];
          if (long && (i === 0 || i === n - 1)) { k.box(s - step / 2 + 0.1, s + step / 2 - 0.1, y + (f ? 0.08 : 0.22), top - 0.2, 0, 0.06, grey, 'ashlar'); continue; }   // grey stone in the end bays
          k.window(s, f ? y + 0.3 : 0.85, step - 0.26, f ? 0.82 : 0.95, { frame: '#dedad0', nx: 4, fw: 0.03, glass: '#4a5a60', sill: beam }); } });
      });
      // the row of shops: floor, back wall, white columns, beam, tiled roof. It runs a little past the ends of the wall, so its parts keep their exact ends
      k.raw = true;
      const a = -k.h - 0.1, b = k.h + 0.1, D = 2.05, E = 2.42, eave = 1.58, rise = 2.44, G = -2.5, W = 1.22;
      k.cube(a, b, 0, Z, 0.02, E - 0.05, '#b3a796', 'slabs'); k.cube(a + 0.1, b - 0.1, Z, 1.98, 0.055, 0.075, '#efd6a0');
      for (const s of [a + 0.14, -3.5, -1.55, 0.9, 2.9, b - 0.14]) { k.cube(s - 0.1, s + 0.1, Z, eave - 0.14, D - 0.1, D + 0.1, white); k.cube(s - 0.13, s + 0.13, Z, Z + 0.1, D - 0.13, D + 0.13, '#d8d2c6'); }
      k.cube(a, b, eave - 0.16, eave + 0.02, D - 0.1, D + 0.1, beam); k.cube(a, b, eave + 0.02, eave + 0.05, 0.02, D, '#e9dcc0');
      for (const [s0, s1] of [[a - 0.1, G - W + 0.05], [G + W - 0.05, b + 0.1]]) { k.prism(s0, s1, [[0, rise], [E, eave + 0.06], [E, eave - 0.04], [0, rise - 0.16]], tile, 'tiles'); k.cube(s0, s1, eave - 0.1, eave + 0.05, E, E + 0.05, beam); }
      // the gable: two tiled slopes running out from the wall, a wide cream edge, a recessed triangle with a vent
      const peak = 2.74, foot = 1.48, O = 2.62; for (const d of [-1, 1]) { const q = (x, o) => [G + d * x, peak - (peak - foot) * x / W, o];
        k.face([q(0, 0), q(0, O), q(W, O), q(W, 0)], [d * 0.7, 0.7, 0], tile, 'tiles'); k.face([q(0, 0.1), q(0, O), q(W, O), q(W, 0.1)].map(([s, y, o]) => [s, y - 0.06, o]), [-d * 0.7, -0.7, 0], beam); }
      k.plate([[G - W - 0.04, foot - 0.14], [G - W + 0.16, foot - 0.14], [G, peak - 0.2], [G + W - 0.16, foot - 0.14], [G + W + 0.04, foot - 0.14], [G + W + 0.04, foot + 0.02], [G, peak + 0.05], [G - W - 0.04, foot + 0.02]], O, O + 0.08, beam);
      k.plate([[G - W + 0.2, foot], [G + W - 0.2, foot], [G, peak - 0.26]], D - 0.3, D - 0.2, '#f1dcb0'); k.cube(G - 0.06, G + 0.06, 2.1, 2.22, D - 0.2, D - 0.18, '#57483a');
      // the shops, from the left: a grey shutter, a barred window, the glass doors of the super market, two more windows, two more shutters
      for (const [s, w] of [[-4.3, 1.25], [3.2, 1.0], [4.4, 1.0]]) { k.cube(s - w / 2, s + w / 2, Z, 1.36, 0.075, 0.125, '#8e8c88'); k.small(() => { for (let y = Z + 0.08; y < 1.34; y += 0.08) k.cube(s - w / 2, s + w / 2, y, y + 0.02, 0.125, 0.14, '#73716d'); }); }
      k.room = () => 0.27;   // the super market is open in the evening: its windows are always lit after dark
      for (const [s, w] of [[-2.7, 1.25], [1.75, 0.95]]) k.window(s, 0.66, w, 0.7, { frame: '#55504a', nx: 3, glass: '#3a4040', grille: '#4a4641', o: 0.09 }); k.window(0.55, 0.95, 0.5, 0.34, { frame: '#55504a', nx: 2, glass: '#3a4040', o: 0.09 });
      k.window(-0.72, Z + 0.02, 1.45, 1.0, { frame: '#3c2f33', nx: 4, fw: 0.05, glass: '#353a40', o: 0.09 }); delete k.room; k.cube(-1.4, -0.45, 1.36, 1.48, 0.075, 0.135, '#3b3a40');
      k.cube(-0.98, 0.34, eave - 0.36, eave - 0.18, D + 0.1, D + 0.13, '#f3f2ec'); k.letters('SUPER MARKET', -0.32, eave - 0.27, 1.22, 0.13, D + 0.136, '#1f7a55');
      // things that stand there: notice boards with papers, benches, trolleys
      k.cube(-4.1, -3.72, Z + 0.06, Z + 0.95, 0.7, 0.76, '#2b2d2f'); k.cube(-2.02, -1.56, Z + 0.35, Z + 0.95, 0.12, 0.2, '#b8352c');
      k.small(() => { for (let i = 0; i < 12; i++) k.cube(-4.06 + (i % 3) * 0.12, -3.97 + (i % 3) * 0.12, Z + 0.14 + Math.floor(i / 3) * 0.2, Z + 0.28 + Math.floor(i / 3) * 0.2, 0.76, 0.768, '#e4e2da'); for (let i = 0; i < 6; i++) k.cube(-1.98 + (i % 3) * 0.14, -1.88 + (i % 3) * 0.14, Z + 0.42 + Math.floor(i / 3) * 0.25, Z + 0.58 + Math.floor(i / 3) * 0.25, 0.2, 0.208, '#e9e5da');
        for (let i = 0; i < 4; i++) { const s = -2.35 + i * 0.24; k.cube(s, s + 0.2, Z + 0.2, Z + 0.23, 1.2, 1.42, '#d9d2b4'); k.cube(s, s + 0.2, Z + 0.23, Z + 0.45, 1.2, 1.22, '#d9d2b4'); } k.cube(-2.35, -1.43, Z + 0.1, Z + 0.2, 1.28, 1.32, '#8f9193');
        for (let i = 0; i < 4; i++) { const s = -3.3 + i * 0.2; for (const [y0, y1] of [[0.2, 0.22], [0.42, 0.44]]) k.cube(s, s + 0.17, Z + y0, Z + y1, 0.95, 1.3, '#8f9498'); for (const x of [s, s + 0.15]) for (const o of [0.95, 1.28]) k.cube(x, x + 0.02, Z + 0.04, Z + 0.44, o, o + 0.02, '#8f9498'); } });
      // the wide steps with their stone edges, and a path across the grass to the road
      const S = 0.3, w = 2.1; for (let i = 0; i < 3; i++) k.cube(S - w / 2, S + w / 2, 0, Z - 0.085 * (i + 0) - 0.05, E - 0.05 + i * 0.3, E + 0.25 + i * 0.3, i % 2 ? '#9c8a80' : '#b08d80', 'slabs');
      for (const d of [-1, 1]) for (let i = 0; i < 2; i++) { const s = S + d * (w / 2 + 0.14); k.cube(s - 0.12, s + 0.12, 0, Z + 0.05 - i * 0.14, E - 0.04 + i * 0.45, E + 0.41 + i * 0.45, '#a9a49b', 'ashlar'); }
      if (k.door.to) k.cube(S - 0.9, S + 0.9, 0, 0.034, E + 0.85, k.door.to + 0.1, '#bfb09c', 'slabs');
      k.raw = false;
    },
  },

  // Vaayu Vihar Canteen: a big white tent pulled up to one high point, its edges held by bent steel tubes that come down to the ground in
  // between. Under it a raised floor, a yellow back wall, a counter, a red fridge; red boards over the opening; tables and chairs on the paving
  'Vaayu Vihar Canteen': {
    front: 2, walk: true, bare: true, posts: [[-3.4, 1.0, 0.2], [3.6, 1.0, 0.2]], plants: () => [[-4.9, 1.2, 0.3], [5.4, 0.9, 0.34], [6.1, 0.4, 0.3]],
    build(k) {
      const white = '#f1efe9', tube = '#b7ab95', cream = '#e4dac4', Z = 0.34, peak = [-0.5, 6.2, -2.6];
      // the feet of the tent, going round, and how high the edge rises on its way to the next foot
      const feet = [[-3.4, 1.0, 2.0], [3.6, 1.0, 1.45], [5.5, -1.5, 1.7], [3.9, -6.0, 1.7], [-3.8, -6.0, 1.7], [-5.4, -1.4, 1.4]], n = 12, rim = [];
      feet.forEach(([s, o, h], i) => { const [p, z] = feet[(i + 1) % feet.length]; for (let j = 0; j < n; j++) { const u = j / n, m = Math.sin(Math.PI * u), x = s + (p - s) * u, q = o + (z - o) * u, l = Math.hypot(x - peak[0], q - peak[2]); rim.push([x + (x - peak[0]) / l * m * 0.45, 0.16 + (h - 0.16) * m ** 0.7, q + (q - peak[2]) / l * m * 0.45]); } });
      rim.push(rim[0]); const rows = []; for (let i = 0; i <= 11; i++) { const t = 1 - i / 11 * 0.95, g = ((1 - t) / 0.95) ** 2.0; rows.push(rim.map(([s, y, o]) => [peak[0] + (s - peak[0]) * t, y + (peak[1] - y) * g, peak[2] + (o - peak[2]) * t])); }
      k.cyl(peak[0], peak[2], Z, 6.25, 0.1, 0.07, '#9d9687', 8); k.cyl(peak[0], peak[2], 6.1, 6.3, 0.24, 0.16, '#d8d4ca', 10);
      for (const [s, o] of feet) k.cube(s - 0.2, s + 0.2, 0, 0.2, o - 0.2, o + 0.2, '#c9c0ae');                       // concrete feet
      for (const d of [-1, 1]) k.bar([0.75, Z, 0.62], [0.75 + d * 0.42, 1.98, 1.28], 0.09, 0.09, tube); k.bar([-5.9, 0.1, 0.5], [-4.75, 1.2, 0.1], 0.09, 0.09, tube); k.cube(-6.05, -5.75, 0, 0.16, 0.35, 0.65, '#c9c0ae');   // the leaning props
      // the raised floor, its low front wall, the back wall and what stands there
      k.raw = true; k.cube(-3.1, 3.3, 0, Z, -5.4, 0.55, '#c2b7a3', 'slabs'); k.cube(-0.1, 1.5, Z, Z + 0.22, 0.4, 0.56, '#d9d0bd'); k.cube(-3.1, -0.6, Z, Z + 0.12, 0.42, 0.56, '#d9d0bd');
      k.steps(2.4, 1.5, 3, 0.55, { rise: 0.11, run: 0.18, color: '#b9ad99' });
      k.cube(-2.7, 2.4, Z, 1.7, -4.6, -4.45, '#dcb766'); for (const [s0, s1] of [[-2.7, -1.8], [-1.1, -0.5], [1.5, 2.1]]) k.cube(s0, s1, Z, 1.6, -4.45, -4.42, '#efebe1'); for (const [s0, s1] of [[-1.7, -1.2], [0.1, 0.9]]) k.cube(s0, s1, Z, 1.5, -4.45, -4.42, '#45382d');
      const lit = (s0, s1, y0, y1, o, room) => k.face([[s0, y0, o], [s1, y0, o], [s1, y1, o], [s0, y1, o]], [0, 0, 1], '#4a4138', 'glass', room); lit(-1.68, -1.22, Z + 0.3, 1.45, -4.4, 0.03); lit(0.12, 0.88, Z + 0.3, 1.45, -4.4, 0.27); lit(-2.6, 1.0, 1.0, 1.06, -2.66, 0.27); k.cube(-2.65, 1.05, 0.98, 1.08, -2.72, -2.68, '#8b857a');   // lamps and hatches, lit at night
      k.cube(-2.9, 1.3, Z, Z + 0.5, -3.1, -2.7, '#4a4038'); k.cube(-2.95, 1.35, Z + 0.5, Z + 0.55, -3.15, -2.6, '#2f2c2a'); k.cube(0.95, 1.4, Z, Z + 1.05, -1.2, -0.8, '#b7342d'); k.cube(1.0, 1.35, Z + 0.1, Z + 0.72, -0.8, -0.785, '#6d4a44'); k.cube(1.5, 2.0, Z, Z + 1.0, -1.25, -0.85, '#4f3a33');
      k.cube(2.55, 4.2, Z - 0.3, 1.6, -1.9, -1.8, '#a5683f'); k.small(() => { for (let i = 0; i < 6; i++) { const s = 2.8 + (i % 3) * 0.5, y = 0.75 + Math.floor(i / 3) * 0.45; k.plate(Array.from({ length: 10 }, (_, j) => [s + Math.cos(j * 0.628) * 0.15, y + Math.sin(j * 0.628) * 0.17]), -1.8, -1.785, '#2f2724'); k.plate(Array.from({ length: 8 }, (_, j) => [s + Math.cos(j * 0.785) * 0.09, y + Math.sin(j * 0.785) * 0.1]), -1.785, -1.775, '#b9a78d'); } });
      // the boards over the opening: a red one and a white one with Kannada (left plain), and the dark red one
      const y = 1.86, o = 1.56; k.cube(-0.55, 0.62, y, y + 0.44, o, o + 0.05, '#b3272f'); k.cube(0.64, 1.36, y, y + 0.44, o, o + 0.05, '#d9d7d2'); k.cube(1.38, 2.7, y, y + 0.44, o, o + 0.05, '#6f2527');
      k.letters('VAYU VIHAR', 1.0, y + 0.12, 0.64, 0.12, o + 0.056, '#34343a'); k.letters('VAYU VIHAR', 2.04, y + 0.22, 1.2, 0.24, o + 0.056, '#ecdfc9'); for (const s of [-0.5, 1.37, 2.65]) k.bar([s, y + 0.02, o], [s, 1.62, 1.3], 0.04, 0.04, '#6b655c');
      // the white hut with its chimney on the left, and a wall that curls round in front of it
      k.cube(-8.2, -5.9, 0, 1.75, -4.9, -2.3, '#ebe8e0'); flatRoof(k, -8.2, -5.9, -4.9, -2.3, 1.75, { lip: 0.1, w: 0.1, edge: '#f2efe8', floor: '#bdb8ad' }); k.cube(-7.0, -6.75, 0.75, 1.25, -2.3, -2.28, '#3b4146'); k.cube(-6.5, -6.1, 0.05, 1.1, -2.3, -2.28, '#8a8378'); k.cyl(-6.3, -3.2, 1.75, 2.6, 0.08, 0.08, '#8e9699', 8); k.cyl(-6.3, -3.2, 2.6, 2.7, 0.15, 0.13, '#4b4f50', 8);
      for (let i = 0; i < 9; i++) { const p = (j) => { const t = 3.14 + j * 0.17; return [-6.4 + Math.cos(t) * 2.3, 0, -1.6 - Math.sin(t) * 1.9]; }, A = p(i), C = p(i + 1), hy = 0.8; A[1] = C[1] = hy / 2; k.bar(A, C, 0.1, hy, '#ebe8e0'); }
      // a small white window in the left corner of the tent, and the green lamp post that stands in front
      k.cube(-5.0, -4.1, 0.25, 1.15, -0.62, -0.56, '#eceae4'); k.small(() => { for (const s of [-4.94, -4.7, -4.46, -4.22]) k.cube(s, s + 0.03, 0.3, 1.1, -0.56, -0.545, '#565f73'); });
      k.cyl(2.0, 2.3, 0, 2.5, 0.045, 0.04, '#2f7a66', 8); k.cyl(2.0, 2.3, 2.5, 2.6, 0.06, 0.3, '#4b4643', 12); k.cyl(2.0, 2.3, 2.6, 2.8, 0.3, 0.14, '#6a625c', 12);
      // the paved yard, tables and chairs: brown and blue plastic
      k.cube(-6, 5, 0, 0.1, 0.55, 5.2, '#c4b9a6', 'slabs');
      k.small(() => { const br = '#8a7a73', bl = '#31548a', dk = '#2e3136';
        for (const [s, o2, c] of [[-4.1, 2.6, br], [-2.3, 2.9, dk], [-0.6, 2.4, br], [1.5, 3.1, bl], [-3.2, 4.2, br], [0.4, 4.3, dk]]) { table(k, s, o2); chair(k, s - 0.42, o2, 0, c); chair(k, s + 0.42, o2, 2, c === dk ? bl : c); chair(k, s, o2 - 0.42, 1, br); if (c !== dk) chair(k, s + 0.05, o2 + 0.42, -1, c); }
        for (const s of [-2.4, -1.4, -0.4, 0.5]) { table(k, s, -0.9, '#5b5148'); }
        for (const s of [-1.9, -0.95, 0]) k.cube(s, s + 0.04, Z, Z + 0.55, 0.47, 0.51, '#5f5952'); k.cube(-1.9, 0.04, Z + 0.53, Z + 0.57, 0.47, 0.51, '#5f5952'); k.cube(-1.9, 0.04, Z + 0.33, Z + 0.36, 0.48, 0.5, '#5f5952'); });
      for (let i = 0; i < rim.length - 1; i++) k.bar(rim[i], rim[i + 1], 0.09, 0.09, tube); k.cloth(rows, white); k.raw = false;   // the cloth last: it is one big sheet of small faces
    },
  },

  // Low Speed Aerodynamics Lab: a long low cream hall. Broad piers stand out between tall windows that have a beam across them, the foot of the
  // wall is orange-brown, and a grey ribbed sheet curls down over the top of the wall. The name stands in small dark letters under that edge
  'Low Speed Aerodynamics Lab': {
    door: 1.25, walk: true, bare: true,
    plants: () => [[-9.9, 0.42, 0.3], [-9.3, 0.4, 0.26], [-7.5, 0.42, 0.34], [-5.1, 0.4, 0.28], [-2.4, 0.42, 0.3], [4.9, 0.42, 0.32], [7.6, 0.4, 0.28], [10, 0.42, 0.3]],
    build(k) {
      const wall = '#efdfb6', pale = '#f4e8c8', foot = '#ad7553', sheet = '#b9bbba', T = 2.62, t = 0.2;
      k.around(() => {
        const long = k.w.L > 20, { step, mids } = k.bays(2.5), holes = [];
        k.face([[-k.h, 0, 0.01], [k.h, 0, 0.01], [k.h, T, 0.01], [-k.h, T, 0.01]], [0, 0, 1], '#d9c296');
        mids.forEach((s, i) => {
          const W = 0.8, door = k.isFront && i === 5; holes.push(rect(s - W, s + W, door ? 0.03 : 0.12, 1.98));
          if (door) { k.box(s - W, s + W, 0.03, 1.55, 0.01, 0.06, '#6f7f86', 'sheet'); k.box(s - 0.02, s + 0.02, 0.03, 1.55, 0.06, 0.075, '#4c565b'); k.window(s, 1.6, 2 * W, 0.38, { frame: '#77706a', nx: 4, glass: '#39403f', o: 0.03 }); return; }
          k.box(s - W, s + W, 0.12, 0.6, 0.01, 0.08, foot); k.box(s - W, s + W, 0.6, 0.67, 0.01, 0.17, pale);               // brown under the window, and the sill
          k.window(s, 0.67, 2 * W, 0.78, { frame: '#8b7f72', nx: 4, fw: 0.04, glass: '#4a4a44', o: 0.03 }); k.window(s, 1.55, 2 * W, 0.43, { frame: '#8b7f72', nx: 4, fw: 0.04, glass: '#4a4a44', o: 0.03 }); k.box(s - W, s + W, 1.45, 1.55, 0.01, 0.16, pale);
          k.small(() => { for (let y = 0.74; y < 1.42; y += 0.075) k.box(s - W + 0.04, s + W - 0.04, y, y + 0.02, 0.03, 0.05, '#9a9387'); });
        });
        k.plate(rect(-k.h - (long ? 0 : t), k.h + (long ? 0 : t), 0, T), 0.012, t, wall, 'plaster', holes);
        for (const s of mids) for (const d of [-1, 1]) k.box(s + d * 0.87 - 0.07, s + d * 0.87 + 0.07, 0, 2.05, t, t + 0.06, '#ecd3ab');            // the raised edge round each window
        k.box(-k.h, k.h, 0, 0.2, t, t + 0.025, '#b98a5f'); k.box(-k.h, k.h, 2.2, 2.215, t, t + 0.012, '#c9b78e');
      });
      // the roof: an upright edge of ribbed sheet that leans back a little, a soft bend, then a low curved roof; cream ends under it
      const D = (k.walls[0].L + k.walls[2].L) / 2, half = [[0.36, 2.48], [0.3, 3.22], [0.22, 3.36], [0.02, 3.45]], over = [[0.02, 3.45], [-1.2, 3.64], [-D * 0.3, 3.95], [-D / 2, 4.06]], e = k.h + 0.3, back = (l) => l.map(([o, y]) => [-D - o, y]);
      k.raw = true; const bend = (l, n) => { for (let i = 0; i < l.length - 1; i++) { const [o, y] = l[i], [p, z] = l[i + 1]; k.face([[-e, y, o], [e, y, o], [e, z, p], [-e, z, p]], [0, Math.abs(p - o) + 0.01, (z - y) * n], sheet, 'sheet'); } };
      bend(half, 1); bend(back(half), -1); k.cube(-e, e, 2.48, 2.54, t + 0.012, 0.35, '#a7a59e'); k.cube(-e, e, 2.48, 2.54, -D - 0.35, -D - t - 0.012, '#a7a59e');
      const end = [[0.15, T - 0.1], ...half.slice(1).map(([o, y]) => [Math.min(0.15, o - 0.06), y - 0.04]), ...over.slice(1).map(([o, y]) => [o, y - 0.04])], ends = end.concat(back(end.slice(0, -1)).reverse());
      for (const [s0, s1] of [[-k.h - 0.19, -k.h - 0.07], [k.h + 0.07, k.h + 0.19]]) k.prism(s0, s1, ends, wall);
      const top = half.concat(over.slice(1)), lip = top.concat(back(top.slice(0, -1)).reverse()); for (const s of [-e, e]) for (let i = 0; i < lip.length - 1; i++) k.bar([s, lip[i][1] - 0.02, lip[i][0]], [s, lip[i + 1][1] - 0.02, lip[i + 1][0]], 0.05, 0.08, '#8f9292');   // the cut edge of the sheet
      k.small(() => { for (let s = -e; s <= e + 0.01; s += 2 * e / 84) for (const d of [1, -1]) { const g = (o) => (d > 0 ? o : -D - o); k.bar([s, 2.49, g(0.375)], [s, 3.22, g(0.315)], 0.035, 0.03, '#cfd1d0'); } });
      k.raw = false;
      k.small(() => { for (const s of [-10, -2.5, 5, 10]) { k.box(s - 0.05, s + 0.05, 2.3, 2.42, t, t + 0.16, '#6a6862'); } for (const s of [-k.h + 0.5, k.h - 0.5]) k.box(s - 0.03, s + 0.03, 0.1, 2.5, t, t + 0.06, '#c9bb97'); });
      k.letters('LOW SPEED AERODYNAMICS LABORATORY', -6.9, 2.34, 6.4, 0.24, t + 0.014, '#3b332c');
      k.box(0.3, 2.2, 1.62 + 0.42, 2.12, t, 0.72, pale); k.box(0.45, 2.05, 0, 0.05, t, 0.9, '#aaa193', 'slabs');
      k.cloth([-e, e].map((s) => over.concat(back(over.slice(0, -1)).reverse()).map(([o, y]) => [s, y, o])), sheet, 'sheet');
      // the old jet on show on the grass at the road end, with its stone blocks and plain notice panel
      k.at(k.walls[2]); const s0 = 0.6, o0 = 4.3, Y = 1.3, grey = '#b4babb', ring = (x, r, y, f = 1) => Array.from({ length: 13 }, (_, i) => { const a = i / 12 * 6.2832; return [s0 + Math.cos(a) * r * f, y + Math.sin(a) * r, o0 + x]; });
      k.cloth([ring(2.5, 0.01, Y - 0.02), ring(2.2, 0.1, Y), ring(1.6, 0.19, Y + 0.02), ring(0.9, 0.25, Y + 0.08, 0.95), ring(0.3, 0.27, Y + 0.08, 1.1), ring(-0.8, 0.27, Y + 0.05, 1.1), ring(-1.8, 0.21, Y + 0.04), ring(-2.3, 0.15, Y + 0.04)], grey);
      k.cloth([ring(1.5, 0.02, Y + 0.24), ring(1.2, 0.1, Y + 0.27), ring(0.8, 0.11, Y + 0.3), ring(0.3, 0.03, Y + 0.33)], '#3f4d55');
      for (const d of [-1, 1]) { k.slab([[s0 + d * 0.2, o0 + 0.7], [s0 + d * 2.0, o0 - 0.5], [s0 + d * 2.0, o0 - 0.9], [s0 + d * 0.2, o0 - 0.8]], Y - 0.02, Y + 0.03, grey); k.slab([[s0 + d * 0.12, o0 - 1.5], [s0 + d * 0.85, o0 - 2.0], [s0 + d * 0.85, o0 - 2.3], [s0 + d * 0.12, o0 - 2.2]], Y + 0.06, Y + 0.1, grey); k.cube(s0 + d * 0.26, s0 + d * 0.42, Y - 0.12, Y + 0.12, o0 - 0.2, o0 + 0.75, '#7f8688'); }
      k.prism(s0 - 0.025, s0 + 0.025, [[o0 - 1.2, Y + 0.2], [o0 - 1.95, Y + 0.95], [o0 - 2.35, Y + 0.95], [o0 - 2.25, Y + 0.15]], '#8f9699'); k.cube(s0 - 0.12, s0 + 0.12, 0, Y - 0.2, o0 - 0.15, o0 + 0.15, '#3f7a72'); k.cube(s0 - 0.6, s0 + 0.6, 0, 0.1, o0 - 0.6, o0 + 0.6, '#b9ac98', 'slabs');
      k.cube(-5.42, -5.34, 0, 1.15, 2.96, 3.04, '#2f7d74'); k.cube(-5.75, -5.0, 0.9, 1.08, 3.04, 3.07, '#2f7d78'); k.cube(-5.75, -5.1, 0.68, 0.84, 3.04, 3.07, '#2f7d78'); k.cube(-5.6, -5.16, 0, 0.14, 2.82, 3.18, '#a3543f');   // a teal road sign (its words cannot be read in the frame)
      k.plate([[s0 - 0.24, 0.12], [s0 + 0.24, 0.12], [s0 + 0.36, 1.0], [s0 - 0.36, 1.0]], o0 + 2.9, o0 + 2.96, '#3c4b45'); k.plate([[s0 - 0.19, 0.18], [s0 + 0.19, 0.18], [s0 + 0.3, 0.94], [s0 - 0.3, 0.94]], o0 + 2.96, o0 + 2.975, '#d5cfbf'); for (const d of [-1, 1]) k.cube(s0 + d * 0.62 - 0.22, s0 + d * 0.62 + 0.22, 0, 0.42, o0 + 2.7, o0 + 3.1, '#c2b195', 'ashlar');
    },
  },

  // JNC Guest House (after the frame of the Jawahar Guest House): one floor of pale concrete blocks with a row of small holes under the top,
  // a taller block with a white door frame, a plain peach upper room behind, and a garden with a round flower bed, stone path and chained posts
  'JNC Guest House': {
    walk: true, bare: true, posts: [[-1.35, 8.2, 0.12], [1.35, 8.2, 0.12], [-2.9, 7.4, 0.12], [2.9, 7.4, 0.12], [0, 4.3, 0.8]],
    plants: () => { const out = []; for (let i = 0; i < 9; i++) { out.push([-5 + i * 0.5, 0.5, 0.26 + (i * 5 % 3) * 0.05]); if (i > 1) out.push([-3.6 - (i % 2) * 0.35, 0.7 + i * 0.75, 0.3 + (i % 3) * 0.05], [3.5 + (i % 2) * 0.35, 0.7 + i * 0.75, 0.28 + (i % 3) * 0.06]); } out.push([1.3, 0.5, 0.25], [1.9, 0.45, 0.3], [3.9, 0.5, 0.3]); return out; },
    build(k) {
      k.raw = true;
      const block = '#e2d8bd', pale = '#e9e3d2', dark = '#4a4640', peach = '#f1cca4', white = '#efece4', h = 1.5, W = k.h;
      // the front: garden walls that run on past the house, a tall pier block with the door
      const band = (a, b, y, o) => { k.cube(a, b, y, y + 0.06, o - 0.2, o + 0.03, pale); k.cube(a, b, y - 0.2, y - 0.16, o, o + 0.02, pale); k.small(() => { for (let s = a + 0.1; s < b - 0.06; s += 0.15) k.cube(s, s + 0.07, y - 0.15, y - 0.04, o, o + 0.008, '#6d675b'); }); };
      k.cube(-5.4, -0.62, 0, h, -0.2, 0, block, 'ashlar'); band(-5.4, -0.62, h, 0); k.cube(0.95, 2.2, 0, h, -0.2, 0, block, 'ashlar'); k.cube(4.0, 4.7, 0, h, -0.2, 0, block, 'ashlar'); k.cube(2.2, 4.0, h - 0.32, h, -0.2, 0, block, 'ashlar'); band(0.95, 4.7, h, 0);
      for (const s of [2.65, 2.95, 3.3]) k.cube(s, s + 0.13, 0, h - 0.32, -0.2, 0, block, 'ashlar'); k.cube(2.2, 4.0, 0, h - 0.32, -0.24, -0.21, dark);
      for (let i = 0; i < 12; i++) k.cube(-3.9 + i * 0.2, -3.83 + i * 0.2, 0.98, 1.22, 0, 0.012, dark);                                // tall narrow slits in the left wall
      k.cube(-0.62, 0.95, 1.62, 1.95, -0.24, 0.12, block, 'ashlar'); k.cube(-0.62, -0.32, 0, 1.62, -0.24, 0.12, block, 'ashlar'); band(-0.64, 0.97, 1.95, 0.12);
      for (const s of [-0.14, 0.78]) k.cube(s - 0.08, s + 0.08, 0, 1.42, 0.5, 0.66, white); k.cube(-0.3, 0.95, 1.42, 1.56, 0.1, 0.72, white); k.cube(-0.36, 1.01, 1.56, 1.62, 0.1, 0.78, white); k.cube(-0.32, 0.95, 0, 1.62, -0.24, -0.2, '#4b4238');
      k.cube(-0.05, 0.68, 0.06, 1.2, -0.2, -0.17, '#6a4b34'); k.small(() => { for (const s of [-0.03, 0.33]) { k.cube(s, s + 0.33, 0.14, 0.6, -0.17, -0.155, '#83603f'); k.cube(s, s + 0.33, 0.68, 1.12, -0.17, -0.155, '#83603f'); } });
      k.cube(-0.32, 0.95, 0, 0.06, -0.2, 0.95, '#c4bba8', 'slabs');
      // the house behind: block walls with windows, flat roof, the peach upper room and the white tank room
      const body = [-W + 0.02, W - 0.02, -6.4, -0.25]; k.cube(...body.slice(0, 2), 0, h - 0.1, body[2], body[3], '#d8ceb4', 'ashlar'); flatRoof(k, ...body, h - 0.1, { lip: 0.16, w: 0.14, edge: pale, floor: '#bcb5a6' });
      k.cube(-2.5, 2.3, h - 0.1, 2.62, -5.6, -1.7, peach); flatRoof(k, -2.5, 2.3, -5.6, -1.7, 2.62, { lip: 0.1, w: 0.12, edge: '#f2d7ba', floor: '#bcb5a6' }); k.cube(0.9, 2.1, 2.6, 3.0, -4.6, -3.2, white);
      const win = { frame: '#6a5f50', nx: 2, fw: 0.04, glass: '#39413f', grille: '#55504a', sill: pale, o: 0.04 };
      k.around(() => { if (k.isFront) return; const back = k.w.i === 0; for (const s of back ? [-2.2, 0, 2.2] : [-2, 0.1, 2.1]) { k.window(s, 0.5, 0.85, 0.66, win); k.box(s - 0.55, s + 0.55, 1.22, 1.28, 0, 0.22, pale); } k.small(() => { for (let s = -k.h + 0.2; s < k.h - 0.1; s += 0.15) k.box(s, s + 0.07, h - 0.2, h - 0.12, 0, 0.012, '#6d675b'); }); });
      // the garden: a path of flat stones, a ring round the flower bed, posts with hanging chains
      const stone = '#c0ad93', sand = '#c49a6c'; k.slab([[-3.2, 0.9], [3.2, 0.9], [3.3, 3], [2.6, 8], [-2.6, 8], [-3.3, 3]], 0, 0.05, sand); k.slab(disc(0, 4.3, 1.7, 22), 0, 0.115, stone, 'slabs'); k.cube(-0.45, 0.95, 0, 0.11, 0.95, 2.9, stone, 'slabs');
      k.slab([[-0.75, 5.7], [0.75, 5.7], [0.85, 7], [2.1, 8.8], [-2.1, 8.8], [-0.85, 7]], 0, 0.08, stone, 'slabs'); k.cyl(0, 4.3, 0, 0.2, 0.86, 0.82, '#a98a6c', 16); k.cyl(0, 4.3, 0.2, 0.24, 0.76, 0.7, '#5b4a34', 16);
      // a leafy plant: a fan of small blades round one spot. Green, and the dark red ones of the frame in clay pots
      const plant = (s, o, y, r, h, n, colors) => { for (let i = 0; i < n; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / n), t = y + h * (1.05 - 0.75 * q * q); k.bar([s + Math.cos(a) * r * q * 0.55, t - h * 0.35, o + Math.sin(a) * r * q * 0.4], [s + Math.cos(a) * r * q, t, o + Math.sin(a) * r * q], 0.085, 0.022, colors[i % colors.length]); } };
      k.small(() => { const green = ['#5d8f3c', '#6f9f45', '#4c7d36'], red = ['#6b2a33', '#7d3138', '#58242c', '#8a4038']; plant(0, 4.3, 0.2, 0.8, 0.26, 54, green); plant(0, 4.3, 0.34, 0.5, 0.26, 30, ['#a8492c', '#b85f33', '#7b3a30']);
        for (const [s, o] of [[3.0, 6.9], [3.55, 6.4], [3.2, 7.6], [-3.1, 7.0], [-3.6, 6.5], [1.5, 0.75], [-1.3, 0.75], [3.4, 2.2], [-3.3, 2.4]]) { k.cyl(s, o, 0.04, 0.24, 0.12, 0.17, '#a3593f', 8); plant(s, o, 0.2, 0.3, 0.42, 26, red); } });
      const posts = [[-2.9, 7.4], [-1.35, 8.2], [1.35, 8.2], [2.9, 7.4]]; for (const [s, o] of posts) { k.cyl(s, o, 0, 0.62, 0.05, 0.05, '#2c4038', 8); k.cyl(s, o, 0.62, 0.66, 0.065, 0.055, '#22302b', 8); }
      k.small(() => { for (const [A, C] of [[posts[0], posts[1]], [posts[1], posts[2]], [posts[2], posts[3]]]) for (const top of [0.58, 0.3]) for (let i = 0; i < 10; i++) { const p = (u) => [A[0] + (C[0] - A[0]) * u, top - 0.66 * u * (1 - u), A[1] + (C[1] - A[1]) * u]; k.bar(p(i / 10), p((i + 1) / 10), 0.022, 0.022, '#37393a'); } });
      k.raw = false;
    },
  },

  // Little Elly, a small preschool. We have no photo of it: a quiet cream bungalow with two low floors, a tiled veranda on white posts,
  // a few coloured window bars, and a low garden wall with a gate
  'Little Elly': {
    walk: true, posts: [[-3.4, 1.45, 0.1], [-1.15, 1.45, 0.1], [1.15, 1.45, 0.1], [3.4, 1.45, 0.1]],
    plants: () => [[-5, 0.55, 0.34], [-4.3, 0.5, 0.28], [4.3, 0.5, 0.28], [5, 0.55, 0.34], [-4.9, 2.1, 0.26], [-3.9, 2.15, 0.28], [-2.8, 2.1, 0.24], [2.8, 2.1, 0.24], [3.9, 2.15, 0.28], [4.9, 2.1, 0.26]],
    build(k) {
      const wall = '#efe2c2', white = '#f1ede3', tile = '#a65f4c', wood = '#7a5a41', F = k.F, H = k.H, bars = ['#5f86a8', '#c9a24a', '#6f9a66', '#b8614f'];
      k.skin('plaster', wall);
      const win = (s, y, W, h, c) => { k.window(s, y, W, h, { frame: white, nx: 2, fw: 0.045, glass: '#3b464b', surround: [white, 0.07, 0.07] }); k.small(() => { for (let x = s - W / 2 + 0.1, i = 0; x < s + W / 2 - 0.04; x += 0.11, i++) k.box(x, x + 0.022, y + 0.05, y + h - 0.05, 0.065, 0.085, c || bars[i % 4]); }); };
      k.around(() => {
        k.box(-k.h, k.h, 0, 0.22, 0, 0.06, '#a98d70', 'ashlar'); k.box(-k.h, k.h, F - 0.04, F + 0.05, 0, 0.09, white); k.box(-k.h, k.h, H - 0.12, H, 0, 0.1, white);
        for (const s of [-k.h + 0.12, k.h - 0.12]) k.box(s - 0.12, s + 0.12, 0.22, H - 0.12, 0, 0.05, white);
        const { mids } = k.bays(1.9); for (const s of mids) { win(s, F + 0.38, 0.85, 0.62, '#8d8577'); if (!k.isFront) { win(s, 0.42, 0.85, 0.62, '#8d8577'); k.prism(s - 0.56, s + 0.56, [[0, 1.19], [0.3, 1.1], [0.3, 1.07], [0, 1.12]], tile, 'tiles'); } }
      });
      // the veranda: a low floor, white posts, a tiled roof with a cream beam, a wooden door and two wide windows behind
      const A = 3.55, D = 1.45; k.box(-A, A, 0, 0.14, 0, D + 0.15, '#b08a74', 'slabs'); k.prism(-A - 0.15, A + 0.15, [[0, 1.5], [D + 0.3, 1.16], [D + 0.3, 1.1], [0, 1.4]], tile, 'tiles'); k.box(-A, A, 1.04, 1.13, D - 0.06, D + 0.06, white);
      for (const s of [-3.4, -1.15, 1.15, 3.4]) { k.box(s - 0.07, s + 0.07, 0.14, 1.06, D - 0.07, D + 0.07, white); k.box(s - 0.11, s + 0.11, 0.14, 0.26, D - 0.11, D + 0.11, '#d9cdb5'); }
      k.box(-0.42, 0.42, 0.14, 1.12, 0, 0.05, white); k.box(-0.36, 0.36, 0.14, 1.06, 0.05, 0.075, wood); k.small(() => { for (const s of [-0.17, 0.17]) { k.box(s - 0.12, s + 0.12, 0.24, 0.56, 0.075, 0.09, '#8c6a4d'); k.box(s - 0.12, s + 0.12, 0.64, 0.98, 0.075, 0.09, '#8c6a4d'); } });
      for (const s of [-2.2, 2.2]) win(s, 0.42, 1.3, 0.6);
      k.small(() => { for (const [a, b] of [[-3.33, -1.22], [1.22, 3.33]]) { k.box(a, b, 0.5, 0.54, D - 0.02, D + 0.02, wood); for (let s = a + 0.1; s < b; s += 0.16) k.box(s, s + 0.025, 0.14, 0.5, D - 0.012, D + 0.012, white); } });
      k.steps(0, 1.5, 2, D + 0.15, { rise: 0.07, run: 0.18, color: '#b9a48f' });
      // the garden wall with its gate, and the short path to the road
      const G = 2.75, w = k.h + 0.3; for (const d of [-1, 1]) { k.cube(d * 0.95, d * w, 0, 0.42, G, G + 0.12, wall); k.cube(d * 0.93, d * (w + 0.02), 0.42, 0.47, G - 0.02, G + 0.14, '#a98d70'); k.box(d * 0.95 - 0.12, d * 0.95 + 0.12, 0, 0.72, G - 0.05, G + 0.17, white); k.box(d * 0.95 - 0.15, d * 0.95 + 0.15, 0.72, 0.78, G - 0.08, G + 0.2, '#a98d70'); }
      k.small(() => { for (const d of [-1, 1]) { const a = [d * 0.83, G + 0.06], b = [d * 0.83 - d * 0.25, G - 0.72]; for (const y of [0.12, 0.52]) k.bar([a[0], y, a[1]], [b[0], y, b[1]], 0.03, 0.03, '#3f6f63'); for (let i = 0; i <= 6; i++) { const u = i / 6; k.bar([a[0] + (b[0] - a[0]) * u, 0.06, a[1] + (b[1] - a[1]) * u], [a[0] + (b[0] - a[0]) * u, 0.6, a[1] + (b[1] - a[1]) * u], 0.02, 0.02, '#3f6f63'); } } });
      if (k.door.to) k.box(-0.75, 0.75, 0, 0.036, D + 0.3, k.door.to + 0.1, '#b3a08c', 'slabs');
    },
  },
};
