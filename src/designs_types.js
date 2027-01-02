// Buildings without a usable photo: hostels, guest houses, houses, laboratories. Each one gets its own mix of walls, windows, balconies
// and entrance, in the colours seen on the aerial view and in the campus walk video. No name boards: none were seen on them.
// The parts (k.box, k.prism, k.window...) are explained in src/design.js. Sizes are in units of 2 m: s along the wall from its middle,
// y up, o out of the wall.
const GLASS = '#2e3a42', DOOR = 2.3;   // DOOR: this much of the wall on both sides of the middle is left for the entrance

// ---- ways in. D = how far it stands out (never as far as the road)
const WAYS = {
  // a flat slab on two round columns
  slab(k, o, D) { k.box(-1.8, 1.8, 1.42, 1.6, 0, D, o.band); for (const s of [-1.5, 1.5]) k.cyl(s, D - 0.25, 0, 1.42, 0.11, 0.11, o.trim, 10); },
  // a round arch in a wall that stands forward
  arch(k, o, D) { const r = 0.95, top = Array.from({ length: 13 }, (_, i) => [Math.cos(i / 12 * Math.PI) * r, 0.86 + Math.sin(i / 12 * Math.PI) * 0.76]); k.plate([[-1.75, 0], [1.75, 0], [1.75, 2], [-1.75, 2]], 0, D * 0.7, o.trim, 'plaster', [[[r, 0.02], ...top, [-r, 0.02]]]); k.box(-1.9, 1.9, 2, 2.14, 0, D * 0.7 + 0.12, o.band); },
  // a sloping tiled porch on two square posts
  tiles(k, o, D) { k.prism(-1.95, 1.95, [[0, 2.02], [D + 0.15, 1.5], [D + 0.15, 1.42], [0, 1.52]], '#b25b43', 'tiles'); for (const s of [-1.6, 1.6]) k.box(s - 0.11, s + 0.11, 0, 1.44, D - 0.3, D - 0.08, o.trim); },
  // a deep square frame round the doorway
  frame(k, o, D) { for (const s of [-1.7, 1.7]) k.box(s - 0.17, s + 0.17, 0, 1.86, 0, D, o.accent || o.trim); k.box(-1.87, 1.87, 1.86, 2.12, 0, D, o.accent || o.trim); },
  // a slab on one thick wall, the other side open
  wing(k, o, D) { k.box(-1.9, 2.2, 1.5, 1.72, 0, D, o.trim); k.box(-1.9, -1.6, 0, 1.5, 0, D - 0.1, o.accent || o.band); k.box(1.9, 2.06, 0, 1.5, D - 0.32, D - 0.16, o.trim); },
  // open beams over the way in
  beams(k, o, D) { for (const s of [-1.6, 1.6]) { k.box(s - 0.1, s + 0.1, 0, 1.62, D - 0.28, D - 0.08, o.trim); k.box(s - 0.08, s + 0.08, 1.62, 1.78, 0, D + 0.1, o.trim); } for (let i = 0; i < 9; i++) k.box(-1.8 + i * 0.43, -1.73 + i * 0.43, 1.78, 1.88, 0, D + 0.2, o.band); k.box(-1.5, 1.5, 1.4, 1.5, 0, 0.5, o.band); },
};
// ---- windows. y = the floor they are on
const WINDOWS = {
  hood(k, s, y, o) { k.window(s, y + 0.46, 1, 0.84, { frame: o.frame, nx: 2, glass: GLASS, hood: [o.band, 0.36, 0.08, 0.12], sill: o.band }); },
  box(k, s, y, o) { k.window(s, y + 0.46, 1.1, 0.84, { frame: o.frame, nx: 3, glass: GLASS, surround: [o.trim, 0.2, 0.08] }); },
  pair(k, s, y, o) { for (const d of [-0.4, 0.4]) k.window(s + d, y + 0.42, 0.56, 0.92, { frame: o.frame, nx: 1, ny: 2, glass: GLASS }); k.box(s - 0.78, s + 0.78, y + 1.38, y + 1.46, 0, 0.34, o.band); k.box(s - 0.06, s + 0.06, y + 0.42, y + 1.38, 0, 0.12, o.trim); },
  tall(k, s, y, o) { k.box(s - 0.52, s + 0.52, y + 0.1, y + 0.42, 0, 0.05, o.accent || o.band); k.window(s, y + 0.44, 1.04, 0.96, { frame: o.frame, nx: 2, ny: 2, glass: GLASS }); k.box(s - 0.6, s + 0.6, y + 1.42, y + 1.49, 0, 0.26, o.band); },
  wide(k, s, y, o, step) { k.window(s, y + 0.5, step - 0.45, 0.78, { frame: o.frame, nx: 4, glass: GLASS }); k.box(s - step / 2, s + step / 2, y + 1.3, y + 1.4, 0, 0.4, o.band); },
};
function balcony(k, s, y, o) {
  k.box(s - 0.85, s + 0.85, y - 0.1, y + 0.04, 0, 0.78, o.trim); k.window(s, y + 0.06, 0.85, 1.22, { frame: o.frame, nx: 1, ny: 2, glass: GLASS });
  if (o.rail === 'wall') { k.box(s - 0.85, s + 0.85, y + 0.04, y + 0.46, 0.68, 0.78, o.accent || o.band); for (const d of [-1, 1]) k.box(s + d * 0.8 - 0.05, s + d * 0.8 + 0.05, y + 0.04, y + 0.46, 0, 0.68, o.accent || o.band); }
  else k.small(() => { k.box(s - 0.85, s + 0.85, y + 0.44, y + 0.48, 0.73, 0.77, o.bars || '#5b5650'); for (let x = -0.84; x < 0.86; x += 0.168) k.box(s + x - 0.008, s + x + 0.008, y + 0.04, y + 0.44, 0.74, 0.76, o.bars || '#5b5650'); for (const d of [-1, 1]) k.box(s + d * 0.83 - 0.02, s + d * 0.83 + 0.02, y + 0.44, y + 0.48, 0, 0.75, o.bars || '#5b5650'); });
}
function entrance(k, o) {
  const D = Math.max(0.9, Math.min(1.6, (k.door.to || 2.2) - 0.55)), w = o.doorW || 1.8;
  WAYS[o.way || 'slab'](k, o, D);
  k.box(-w / 2 - 0.25, w / 2 + 0.25, 0.08, 1.4, 0, 0.03, '#3b342e'); k.window(0, 0.1, w, 1.2, { frame: o.doorColor || '#6b4b38', nx: w > 2 ? 4 : 2, ny: 2, fw: 0.06, glass: '#2e3633', o: 0.045 }); k.box(-1.8, 1.8, 0, 0.08, 0, D + 0.1, '#b6ad9d', 'slabs');
}
// shrubs by the door, a different handful for every building
const shrubs = (n) => () => Array.from({ length: n * 2 }, (_, i) => { const d = i % 2 ? 1 : -1, j = (i - i % 2) / 2; return [d * (2.7 + j * 0.95 + (i * 7 % 3) * 0.15), 0.75 + (i * 5 % 4) * 0.08, 0.3 + (i * 3 % 5) * 0.035]; });

// ---- a whole building of rooms: hostels, offices, guest houses, houses
const rooms = (o) => ({ plants: shrubs(o.shrubs ?? 3), build(k) {
  const F = k.F, H = k.H; o = { trim: '#f3ead4', band: '#d8cbb0', frame: '#6b5a4c', win: 'hood', ...o };
  k.skin(o.kind || 'plaster', o.wall);
  k.around(() => {
    const { step, edges, mids } = k.bays(o.step || 2.3), door = (s) => k.isFront && Math.abs(s) < DOOR;
    if (o.base) k.box(-k.h, k.h, 0, o.base[0], 0, 0.08, o.base[1], o.base[2]);
    if (o.line) for (let f = 1; f < k.floors; f++) k.box(-k.h, k.h, f * F - 0.07, f * F + 0.06, 0, o.line, o.band);
    k.box(-k.h, k.h, H - 0.14, H + 0.08, 0, 0.16, o.trim);
    if (o.post) for (const s of edges) if (!door(s)) k.post(s, o.postW || 0.24, 0, H - 0.14, o.post, o.trim);
    const st = o.stair && k.w.L > 9 ? (k.w.i * 3 + 1) % mids.length : -1;
    mids.forEach((s, i) => {
      if (i === st && !(k.isFront && Math.abs(s) < DOOR + 0.6)) {   // a stair: one tall strip of lattice or louvres from top to bottom
        if (o.stair === 'jaali') { k.box(s - 0.75, s + 0.75, 0.5, H - 0.3, 0.02, 0.14, o.trim, 'jaali'); for (const d of [-1, 1]) k.box(s + d * 0.85 - 0.1, s + d * 0.85 + 0.1, 0, H - 0.14, 0, 0.26, o.trim); }
        else { k.box(s - 0.95, s + 0.95, 0, H + 0.3, 0, 0.5, o.accent || o.band); k.window(s, 0.9, 0.7, H - 1.3, { frame: o.frame, nx: 1, ny: 12, fw: 0.04, glass: GLASS, o: 0.51 }); }
        return; }
      for (let f = 0; f < k.floors; f++) { if (f === 0 && door(s)) continue; if (o.balcony && f && i % o.balcony === 1 && k.w.L > 6) balcony(k, s, f * F, o); else WINDOWS[o.win](k, s, f * F, o, step); }
    });
  });
  entrance(k, o);
} });
// ---- a workshop or laboratory hall: a strong base, tall steel windows, ribbed sheet above them, a rolling shutter beside the door
const hall = (o) => ({ plants: shrubs(1), build(k) {
  const H = k.H, y = H * 0.66; o = { wall: '#e0d8c6', sheet: '#a9b6bd', trim: '#f0eadc', band: '#8f8a80', frame: '#59636a', shutter: '#7f98a8', ...o };
  k.skin(o.kind || 'plaster', o.wall);
  k.around(() => {
    const { step, edges, mids } = k.bays(3), door = (s) => k.isFront && Math.abs(s) < DOOR;
    k.box(-k.h, k.h, 0, 0.5, 0, 0.1, o.base || '#a39b8d', 'ashlar'); k.box(-k.h, k.h, y, H - 0.1, 0, 0.12, o.sheet, 'sheet'); k.box(-k.h, k.h, H - 0.1, H + 0.08, 0, 0.2, o.trim); k.box(-k.h, k.h, y - 0.1, y, 0, 0.3, o.trim);
    for (const s of edges) if (!door(s)) k.post(s, 0.3, 0, y - 0.1, 0.26, o.trim);
    for (const s of mids) { if (door(s)) continue; k.window(s, 0.8, step - 0.8, y - 1.2, { frame: o.frame, nx: 5, ny: 4, fw: 0.045, glass: GLASS }); k.window(s, y + 0.3, step - 0.8, Math.max(0.4, H - y - 0.8), { frame: o.frame, nx: 5, fw: 0.045, glass: GLASS, o: 0.14 }); }
  });
  if (k.h > 5.5) { const s = 4; k.box(s - 1.35, s + 1.35, 0, 2.3, 0, 0.3, o.trim); k.box(s - 1.15, s + 1.15, 0, 2.1, 0.3, 0.33, o.shutter, 'sheet'); }
  entrance(k, { way: 'slab', doorColor: '#4f5c63', ...o });
} });

const GRANITE = { wall: '#b0aba1', kind: 'ashlar', trim: '#ece4d1', band: '#ddd3bc', frame: '#e6dfd0' };
const CREAM = { wall: '#eedfbb', trim: '#f7eed8', band: '#d9c79c', frame: '#7a6350' };
const NEW = { wall: '#f2ede2', trim: '#faf7ef', band: '#c9c3b6', frame: '#5b6166' };
const PLAIN = { wall: '#ddd3c2', trim: '#eee7d9', band: '#bfb4a2', frame: '#5e5a54' };

export const DESIGNS_T = {
  // hostels
  'Ashwini': rooms({ ...GRANITE, win: 'hood', balcony: 2, line: 0.14, way: 'arch' }),
  'Krithika': rooms({ ...GRANITE, wall: '#b8b0a2', win: 'pair', stair: 'jaali', line: 0.2, way: 'slab' }),
  'Mrigasira (LM-Block)': rooms({ ...GRANITE, wall: '#aaa79f', win: 'box', balcony: 3, rail: 'wall', way: 'tiles' }),
  'Rohini (LR-Block)': rooms({ ...GRANITE, win: 'tall', accent: '#a9604a', balcony: 3, line: 0.12, way: 'frame' }),
  'Bharani (LB-Block)': rooms({ ...GRANITE, wall: '#b5ada0', win: 'hood', stair: 'slit', accent: '#d9cfb8', way: 'wing' }),
  'BPCL hostel': rooms({ ...CREAM, win: 'tall', accent: '#c98a5a', balcony: 3, rail: 'wall', stair: 'jaali', way: 'frame' }),
  'S-Block': rooms({ ...CREAM, wall: '#f0e4c6', win: 'pair', balcony: 4, line: 0.24, way: 'slab' }),
  'N-Block': rooms({ ...CREAM, wall: '#ead7ae', win: 'box', stair: 'slit', accent: '#c7764f', post: 0.14, way: 'arch' }),
  'C Block (approx)': rooms({ ...CREAM, win: 'hood', balcony: 2, bars: '#4d6b5a', line: 0.16, way: 'beams' }),
  'New Hostel Complex - Block 1': rooms({ ...NEW, win: 'box', balcony: 2, rail: 'wall', accent: '#d8a06a', stair: 'slit', way: 'frame' }),
  'New Hostel Complex - Block 2': rooms({ ...NEW, win: 'tall', balcony: 2, accent: '#b8674c', stair: 'jaali', way: 'wing' }),
  'R-Block': rooms({ ...NEW, wall: '#efe6d3', win: 'pair', balcony: 3, rail: 'wall', accent: '#9fb0a8', line: 0.14, way: 'slab' }),
  'Postdoc Block': rooms({ ...NEW, win: 'box', balcony: 2, accent: '#b5745a', rail: 'wall', post: 0.18, way: 'wing' }),
  "Postdoc Block'": rooms({ ...NEW, win: 'box', balcony: 2, accent: '#b5745a', rail: 'wall', post: 0.18, way: 'frame' }),
  'Ramanujan Married Apartments': rooms({ ...NEW, wall: '#f0e2c9', win: 'hood', balcony: 2, accent: '#c9825b', rail: 'wall', way: 'slab' }),
  'Kaveri Married Apartments': rooms({ ...CREAM, wall: '#f1dfc0', win: 'pair', balcony: 2, line: 0.12, way: 'frame', accent: '#b9785a' }),
  'Staff Quarters': rooms({ ...CREAM, wall: '#e9d9b6', win: 'hood', balcony: 2, rail: 'wall', accent: '#cdb98d', stair: 'jaali', way: 'slab' }),
  // guest houses and houses
  'Main Guest House': rooms({ wall: '#efe2c6', trim: '#f8f0dc', band: '#9c3a32', accent: '#9c3a32', frame: '#f2e8d2', win: 'tall', balcony: 3, way: 'tiles', shrubs: 5 }),
  'Centenary Visitors House': rooms({ wall: '#f0e3c8', trim: '#f8f0dc', band: '#8f3a30', accent: '#a5483a', frame: '#f2e8d2', win: 'box', line: 0.18, way: 'arch', shrubs: 4 }),
  'JNC Guest House': rooms({ ...CREAM, win: 'tall', accent: '#b9a77d', way: 'tiles', shrubs: 4, step: 2 }),
  "JNC President's House": rooms({ ...CREAM, wall: '#f3ead2', win: 'pair', balcony: 3, way: 'arch', shrubs: 5 }),
  'Directors Bunglow': rooms({ ...CREAM, wall: '#f2e9d4', win: 'tall', accent: '#8a9a7a', balcony: 3, way: 'tiles', shrubs: 6, base: [0.4, '#a89c86', 'ashlar'] }),
  'bldg -242,280': rooms({ wall: '#aea79b', kind: 'rubble', trim: '#e5937f', band: '#e0897a', frame: '#e0897a', win: 'tall', accent: '#d88471', way: 'tiles', step: 1.9, shrubs: 2 }),
  'bldg -249,290': rooms({ wall: '#aea79b', kind: 'rubble', trim: '#e5937f', band: '#e0897a', frame: '#e0897a', win: 'hood', way: 'beams', step: 1.9, shrubs: 1, doorW: 1.2 }),
  // offices, classrooms, shops
  'Admin offices, CSSP, Choksi Hall': rooms({ ...GRANITE, wall: '#b9b1a1', win: 'tall', accent: '#cfc4ab', post: 0.2, way: 'frame', line: 0.22 }),
  'Lecture Hall Complex, GATE office, CCE': rooms({ ...GRANITE, wall: '#b3aa9a', win: 'wide', post: 0.26, way: 'slab', step: 3 }),
  'Archives and Publication Cell': rooms({ ...GRANITE, win: 'pair', line: 0.2, way: 'arch', shrubs: 4 }),
  'bldg -71,161': rooms({ ...GRANITE, win: 'box', way: 'wing', step: 2 }),
  'bldg 114,162': rooms({ ...CREAM, win: 'hood', line: 0.16, way: 'frame', accent: '#c58a63' }),
  'Janata Bazaar': rooms({ ...CREAM, wall: '#efdcae', win: 'wide', way: 'wing', accent: '#3f7f95', step: 2.6, shrubs: 1 }),
  'BSNL Customer Service Centre': rooms({ ...PLAIN, wall: '#e6ddcb', win: 'wide', line: 0.3, band: '#4d78a3', way: 'wing', accent: '#4d78a3', step: 2.7 }),
  'Oral D': rooms({ ...PLAIN, win: 'pair', line: 0.14, way: 'slab' }),
  'Vaayu Vihar Canteen': rooms({ ...PLAIN, wall: '#e9dcc0', win: 'wide', way: 'tiles', step: 2.4, shrubs: 2 }),
  'International GNSS Service IISC Site': rooms({ ...PLAIN, win: 'box', way: 'slab', shrubs: 1 }),
  // departments and laboratories
  'Solid State and Structural Chemistry Unit': rooms({ wall: '#b25a44', kind: 'brick', trim: '#f0ebe0', band: '#e6dfd1', frame: '#efe9dc', win: 'box', post: 0.3, line: 0.3, way: 'slab', shrubs: 4 }),
  'Organic Chemistry': rooms({ wall: '#aa5a47', kind: 'brick', trim: '#ece6da', band: '#ddd5c5', frame: '#efe9dc', win: 'wide', post: 0.34, line: 0.24, way: 'frame', step: 2.9, shrubs: 4 }),
  'Interdisciplinary Centre for Water Research': rooms({ wall: '#ab8d7c', kind: 'ashlar', trim: '#e9dfcf', band: '#d3c4b0', frame: '#5c3b2b', win: 'hood', post: 0.16, way: 'wing', shrubs: 4 }),
  'Interdisciplinary Centre for Energy Research': rooms({ ...PLAIN, wall: '#e9e4d9', win: 'wide', line: 0.3, post: 0.12, band: '#8fa39a', accent: '#8fa39a', stair: 'slit', way: 'wing', step: 2.9 }),
  'Advanced Facility for Microscopy and Microanalysis': rooms({ wall: '#b8ae9b', kind: 'ashlar', trim: '#efe9dc', band: '#cfc6b4', frame: '#4f5a63', win: 'box', stair: 'slit', accent: '#8f979b', way: 'frame' }),
  'Centre for Earth Sciences': rooms({ ...CREAM, wall: '#eadbb9', win: 'wide', line: 0.28, base: [1.1, '#a98d78', 'ashlar'], way: 'slab', step: 2.6, shrubs: 4 }),
  'Old Center for Ecological Sciences Building': rooms({ wall: '#e6d6b4', trim: '#f2e8cf', band: '#3c7c57', frame: '#efe6d0', win: 'tall', accent: '#3c7c57', way: 'beams', shrubs: 5 }),
  'Turbulent Shear Flow Physics and Engineering Laboratory': rooms({ wall: '#f2efe8', trim: '#fbf9f4', band: '#3f4549', frame: '#cfd3d5', win: 'hood', base: [0.9, '#a79f93', 'ashlar'], way: 'slab' }),
  'Microelectronics And Photonics Lab-Department of Electrical Communication Engineering': rooms({ ...PLAIN, wall: '#e3e0d9', win: 'wide', post: 0.3, line: 0.2, band: '#98a4ab', way: 'frame', accent: '#8796a0', step: 2.6 }),
  'CeNSE Seminar Hall': rooms({ ...PLAIN, wall: '#e9e7e1', trim: '#f4f2ec', win: 'tall', accent: '#9a9da3', way: 'slab', step: 2.6 }),
  'IDR Building': rooms({ ...PLAIN, wall: '#e5ddd0', win: 'box', post: 0.24, postW: 0.34, stair: 'slit', accent: '#b2785c', way: 'frame', step: 2.7 }),
  'Animal Research Complex': rooms({ ...PLAIN, win: 'hood', line: 0.16, way: 'slab' }),
  'Central Animal Facility': rooms({ ...PLAIN, wall: '#d9d1bf', win: 'pair', line: 0.2, way: 'wing' }),
  'Primate Research Laboratory': rooms({ ...PLAIN, wall: '#e2d6bd', win: 'box', way: 'frame', accent: '#a98e6c' }),
  'Green House Facility,IISc': rooms({ ...PLAIN, wall: '#dfe0d2', win: 'wide', band: '#7f9a7c', way: 'beams', step: 2.6, shrubs: 5 }),
  'Centre for Infectious Disease and Biosafety Lab': rooms({ ...PLAIN, wall: '#ecebe6', trim: '#f7f6f2', win: 'wide', line: 0.24, band: '#9fb3bd', accent: '#6f8c9b', stair: 'slit', way: 'wing', step: 2.8 }),
  // workshops and test halls
  'Structures Lab': hall({}), 'Hydraulics Lab': hall({ sheet: '#8fa9b5', shutter: '#5f8aa0' }), 'Soil Mechanics Laboratory': hall({ wall: '#d8cbb0', sheet: '#b6a98f', shutter: '#9a7b58' }),
  'Gas and Steam House': hall({ wall: '#cfc6b4', sheet: '#9aa39c', shutter: '#6b7f74' }), 'Combustion, Gasification and Propulsion Laboratory': hall({ sheet: '#b9a396', shutter: '#a3654a' }),
  'Hangar': hall({ sheet: '#a2b4bd', shutter: '#8797a1' }), 'Diesel Captive Power Station': hall({ wall: '#d6cdbb', sheet: '#98a1a6', shutter: '#5d6a72' }),
  'Low Speed Aerodynamics Lab': hall({ wall: '#ece6d8', sheet: '#aebcc4', shutter: '#7e95a5' }), 'HAL-IISc Skill Development Center': hall({ wall: '#e6ded0', sheet: '#8ea7bb', shutter: '#4f7ea6' }),
};
