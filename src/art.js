// The hand-made part of the map. src/data.js is what the survey says; this file is what makes it a picture:
// where trees are cleared, which special trees stand where, and how the ground is painted.
// Real places, real species; only the crowding is thinned so the buildings can be seen.
import { roads, beside, hand } from './waylook.js?v=270102215313';
import { trees as RAW, treeSpecies, buildings } from './data.js?v=270102215313';
import { DOORS, doorStrip, stoneStrip, openGround, pavedGround } from './doors.js?v=270102215313';
import { pointInPoly } from './util.js?v=270102215313';
import { plantings } from './design.js?v=270102215313';

for (const s of ['pine', 'fig', 'bare', 'slim']) if (!treeSpecies.includes(s)) treeSpecies.push(s);
const S = (name) => treeSpecies.indexOf(name);

// ---- clearings: no surveyed trees inside these (x, z in game units)
export const FORECOURT = [[90.5, -33.5], [98, -32.5], [116.5, -32], [136, -30.5], [143, -31.5], [142.5, -57.5], [131, -58.5], [122.5, -55.5], [108.5, -55.5], [100, -58.5], [90, -58]];
export const CLEAR = [
  FORECOURT,
  [[97, -84], [134, -84], [134, -55], [97, -55]],              // the view across Amra Marg to the tower
  [[95, -100], [126, -100], [126, -84], [95, -84]],            // where the camera stands for the opening picture on an upright phone
  [[92, -34], [143, -32], [143, -16.5], [92, -16.5]],          // against the walls
  [[57, 13.2], [69.4, 13.2], [68.2, 28.4], [56.4, 28.4]],      // the Library's entrance, open to the road
  [[56.6, -3], [61.4, -3], [60.2, 34.5], [55.8, 34.5]],        // along its front wall
  [[58.4, -45], [69.6, -45], [70, -14.2], [58.4, -14.2]],      // OPB's front garden
  [[-141, -69], [-131, -75.5], [-121, -68.5], [-112, -59], [-121.5, -43.5], [-131, -47.5]],   // round Sarvam, so its doors and shops can be seen
  [[72, -414.5], [92, -414.5], [92, -402.5], [72, -402.5]],    // in front of the Centre for Neuroscience's terrace
  ...DOORS.map((d) => doorStrip(d, Math.min(2.6, d.len / 2))),   // the way in to every department and hostel
  ...openGround(),                                             // lawns that are open in real photos
  stoneStrip('Supercomputer Education and Research Centre', -1), stoneStrip('Computer Science and Automation', -1),   // name stones on the lawn
  stoneStrip('Centre for Product Design and Manufacturing (CPDM)', 1),
];

// ---- paved yards and drives (src/ways.js lays the bricks and the edging stones). skip: sides without edging
export const PAVED = [
  { poly: [[57.5, 15], [61.2, 15], [60.8, 28], [57.0, 28]], skip: [3] },                                   // the Library's forecourt
  { poly: [[60.9, 19.5], [67.35, 19.5], [67.2, 22.5], [60.8, 22.5]], skip: [1, 3] },                       // the walk to its door
  { poly: [[61.0, -35.0], [70.0, -35.0], [70.1, -32.2], [63.4, -32.2], [63.4, -26.8], [70.3, -26.8], [70.35, -24.0], [61.0, -24.0]], skip: [1, 5, 7], kind: 'drive' },   // OPB's drive: in at one gate, past the porch, out at the other
  { poly: [[58.9, -44.4], [60.95, -44.4], [60.95, -14.6], [58.9, -14.6]], skip: [1, 3], y: 0.021 },        // the strip along its front
  ...pavedGround(),                                           // yards and drives that belong to a building's design
];

// ---- hand-placed trees: [x, z, crown radius, species], after the walk-video stills of the Main Building:
// tall leaning Cook pines off both ends and by the statue, the great weeping fig and mangoes to the east,
// dark green all round and nothing in front of the tower
const PLACED = [
  // Cook pines: two at each front corner of the sand, others behind the roof beside the tower (drone photos)
  [142.8, -53, 1.6, 'pine'], [146.4, -47.2, 1.45, 'pine'], [90.4, -52.6, 1.55, 'pine'], [87.4, -46.4, 1.4, 'pine'],
  [122.6, -13.4, 1.6, 'pine'], [126.4, -10.2, 1.4, 'pine'], [109.2, -12.8, 1.5, 'pine'], [150.6, -29.5, 1.5, 'pine'], [84.6, -29, 1.45, 'pine'],
  // the bare tree on the lawn, the great weeping figs and the mangoes off each end
  [128.8, -60.4, 5.0, 'bare'], [150.6, -40.6, 4.8, 'fig'], [146.6, -34.4, 2.6, 'mango'], [83.2, -40.2, 4.2, 'fig'], [89.6, -25, 2.4, 'mango'],
  [139.8, -61.0, 5.2, 'rain'], [88.6, -61.0, 5.4, 'rain'],
  // the big trees on the lawn across Amra Marg (the view to the tower is left open)
  [78.6, -71.6, 5.0, 'rain'], [87.2, -72.6, 5.2, 'mahogany'], [94.6, -71.8, 4.6, 'rain'], [136.4, -71.4, 4.8, 'mahogany'], [145.2, -72.2, 5.4, 'rain'], [153.6, -71.2, 4.8, 'mahogany'],
  // the Library: two old rain trees on the lawn, one on each side of the door, their branches meeting above it
  [61.0, 9.6, 5.6, 'rain'], [60.4, 31.6, 5.4, 'rain'],
  // OPB: big trees at both ends of the garden, a small one at the left of the porch
  [65.6, -44.4, 4.8, 'mahogany'], [65.0, -15.0, 4.8, 'copperpod'], [60.55, -26.6, 1.45, 'acacia'],
];

// the nearest road edge (or footpath edge): how far away, and the direction to move to get further from it
function nearestEdge(x, z, foot = false) {
  let best = { d: 99, nx: 0, nz: 1, r: null };
  for (const r of roads) {
    if ((r.kind === 'foot') !== foot || r.kind === 'highway') continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), ox = x - ax - t * dx, oz = z - az - t * dz, o = Math.hypot(ox, oz), d = o - r.w / 2;
      if (d < best.d) best = { d, nx: ox / (o || 1), nz: oz / (o || 1), r };
    }
  }
  return best;
}
const nearRoad = (x, z) => nearestEdge(x, z).d;
// trees stand behind the footpath, not on it
function offThePath(t) {
  const e = nearestEdge(t[0], t[1]); if (!e.r) return t;
  const room = e.r.garden ? 2.1 : e.r.walks && e.r.walks.length ? e.r.walkW + 0.65 : 0.55;
  return e.d < room ? [t[0] + e.nx * (room - e.d), t[1] + e.nz * (room - e.d), t[2], t[3]] : t;
}

// a tree placed by hand that landed on a footpath steps just off it
function offTheFootpath(t) {
  const e = nearestEdge(t[0], t[1], true), room = 0.5;
  return e.d < room ? [t[0] + e.nx * (room - e.d), t[1] + e.nz * (room - e.d), ...t.slice(2)] : t;
}

// Thinning: a tree stays only if its crown has room beside the ones already kept. Avenue trees go first, because the
// green tunnels are what IISc is known for; then the biggest crowns.
function compose() {
  const out = PLACED.map(offTheFootpath).map(([x, z, r, s]) => { const e = nearestEdge(x, z); return e.d < 5.5 && s !== 'pine' && s !== 'bare' ? [x, z, r, S(s), Math.atan2(e.nz, -e.nx)] : [x, z, r, S(s)]; });
  const cand = RAW.map(offThePath).filter(([x, z]) => !CLEAR.some((c) => pointInPoly(x, z, c)))
    .map((t, i) => {
      const e = nearestEdge(t[0], t[1]), avenue = e.d > 0.3 && e.d < 5.5, h = Math.sin(i * 12.9898) * 43758.5453;
      if (treeSpecies[t[3]] === 'banyan' && e.d < t[2] * 0.8) t = [t[0], t[1], t[2], S('rain')];   // its hanging roots would stand in the road
      if (avenue) t = [t[0], t[1], t[2], t[3], Math.atan2(e.nz, -e.nx) + (h - Math.floor(h) - 0.5) * 1.1];   // leaning out over the road
      return { t, i, avenue };
    })
    .sort((a, b) => (b.avenue - a.avenue) || b.t[2] - a.t[2] || a.i - b.i);
  const cell = 12, grid = new Map(), key = (x, z) => Math.floor(x / cell) + ',' + Math.floor(z / cell);
  const put = (t) => { const k = key(t[0], t[1]); (grid.get(k) || grid.set(k, []).get(k)).push(t); };
  out.forEach(put);
  for (const { t, avenue } of cand) {
    const gx = Math.floor(t[0] / cell), gz = Math.floor(t[1] / cell); let ok = true;
    for (let a = -1; a <= 1 && ok; a++) for (let b = -1; b <= 1 && ok; b++) for (const o of grid.get((gx + a) + ',' + (gz + b)) || []) {
      if (Math.hypot(o[0] - t[0], o[1] - t[1]) < (o[2] + t[2]) * (avenue ? 0.74 : 0.92)) { ok = false; break; }
    }
    if (ok) { out.push(t); put(t); }
  }
  return out;
}
export const trees = compose();
for (const [x, z, r, kind] of plantings('trees')) trees.push([x, z, r, S(kind)]);   // trees that belong to a building's design (a courtyard, a garden)

// ---- groves: from the air the Main Building stands in a sea of trees, packed solid behind it and off both ends
export const groves = { bushes: [], under: [] };
{ let seed = 5; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const near = buildings.filter((b) => b.poly.some(([x, z]) => x > 60 && x < 175 && z > -75 && z < 45));
  const wall = (x, z) => { let d = 99; for (const b of near) { if (pointInPoly(x, z, b.poly)) return 0;
    for (let i = 0; i < b.poly.length; i++) { const [ax, az] = b.poly[i], [bx, bz] = b.poly[(i + 1) % b.poly.length], dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz)); } } return d; };
  const KINDS = [['rain', 6.2], ['mahogany', 4.4], ['mango', 3.8], ['copperpod', 4.2], ['rain', 5.4], ['mango', 3.2], ['mahua', 3.6]];
  const local = trees.filter(([x, z]) => x > 60 && x < 175 && z > -75 && z < 45);
  for (const zone of [[[80, -15], [160, -13], [160, 24], [80, 24]], [[143.5, -60], [166, -60], [166, -14], [143.5, -14]], [[74, -62], [89, -62], [91.5, -40], [92, -14], [74, -14]]]) {
    const xs = zone.map((p) => p[0]), zs = zone.map((p) => p[1]);
    for (let z = Math.min(...zs); z < Math.max(...zs); z += 4.2) for (let x = Math.min(...xs); x < Math.max(...xs); x += 4.2) {
      const px = x + R() * 3, pz = z + R() * 3, [kind, r0] = KINDS[Math.floor(R() * KINDS.length)], r = r0 * (0.85 + R() * 0.3), road = nearRoad(px, pz);
      if (!pointInPoly(px, pz, zone) || CLEAR.some((c) => pointInPoly(px, pz, c)) || road < 1.2) continue;
      if (R() < 0.75 && wall(px, pz) > 1.2) groves.bushes.push([px + (R() - 0.5) * 2, pz + (R() - 0.5) * 2, 0.5 + R() * 0.6]);
      if (wall(px, pz) < 1.6 + r * 0.45 || local.some((o) => Math.hypot(o[0] - px, o[1] - pz) < (o[2] + r) * 0.52)) continue;
      const t = offTheFootpath([px, pz, r, S(kind)]); if (nearestEdge(t[0], t[1], true).d < 0.3) continue;   // no room between two paths
      trees.push(t); local.push(t);
    }
  }
  groves.bushes = groves.bushes.filter(([x, z]) => nearRoad(x, z) > 1 && wall(x, z) > 1);
  groves.bushes.push(...plantings());   // shrubs that belong to a building's design
}

// ---- the young woods: along the inner roads thin trees and undergrowth stand thick right up to the edge (walk video
// 9:52-12:12). They go wherever the survey already shows trees close together, never in yards or against walls.
{ let seed = 91; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), C = 12;
  const cells = (list, get) => { const m = new Map(); for (const o of list) { const [x0, z0, x1, z1] = get(o); for (let a = Math.floor(x0 / C); a <= Math.floor(x1 / C); a++) for (let b = Math.floor(z0 / C); b <= Math.floor(z1 / C); b++) { const k = a + ',' + b; (m.get(k) || m.set(k, []).get(k)).push(o); } } return m; };
  const at = (m, x, z) => m.get(Math.floor(x / C) + ',' + Math.floor(z / C)) || [];
  const houses = cells(buildings, (b) => { const xs = b.poly.map((p) => p[0]), zs = b.poly.map((p) => p[1]); return [Math.min(...xs) - 3, Math.min(...zs) - 3, Math.max(...xs) + 3, Math.max(...zs) + 3]; });
  const raw = cells(RAW, (t) => [t[0] - 9, t[1] - 9, t[0] + 9, t[1] + 9]), kept = cells(trees, (t) => [t[0] - 2, t[1] - 2, t[0] + 2, t[1] + 2]);
  const ways = []; for (const r of roads) if (r.kind !== 'highway') for (let i = 0; i < r.pts.length - 1; i++) ways.push({ r, a: r.pts[i], b: r.pts[i + 1] });
  const near = cells(ways, ({ a, b }) => [Math.min(a[0], b[0]) - 4, Math.min(a[1], b[1]) - 4, Math.max(a[0], b[0]) + 4, Math.max(a[1], b[1]) + 4]);
  const clear = (x, z, gap) => {
    for (const { r, a, b } of at(near, x, z)) { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) < r.w / 2 + (r.walkW || 0) + gap) return false; }
    for (const h of at(houses, x, z)) { if (pointInPoly(x, z, h.poly)) return false; for (let i = 0; i < h.poly.length; i++) { const a = h.poly[i], b = h.poly[(i + 1) % h.poly.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz) < 1.8) return false; } }
    return !CLEAR.some((c) => pointInPoly(x, z, c)) && !PAVED.some((c) => pointInPoly(x, z, c.poly));
  };
  const added = [];
  for (const r of roads) {
    if (!r.earth && r.surface !== 'slab' && r.surface !== 'dirt') continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], L = Math.hypot(bx - ax, bz - az) || 1, dx = (bx - ax) / L, dz = (bz - az) / L;
      for (let d = R() * 2; d < L; d += 1.5 + R() * 1.1) for (const s of [-1, 1]) {
        const off = s * (r.w / 2 + 0.75 + R() * R() * 7), x = ax + dx * d - dz * off, z = az + dz * d + dx * off;
        let n = 0; for (const t of at(raw, x, z)) if (Math.hypot(t[0] - x, t[1] - z) < 8.5) n++;
        if (n < 3 || !clear(x, z, 0.5)) continue;
        if (R() < 0.62) groves.under.push([x, z, 0.3 + R() * 0.55]);
        if (added.length < 1500 && R() < 0.42 && !at(kept, x, z).some((t) => Math.hypot(t[0] - x, t[1] - z) < 1.5) && !added.some((t) => Math.abs(t[0] - x) < 1.5 && Math.abs(t[1] - z) < 1.5)) added.push([x, z, 1.5 + R() * 0.9, S('slim'), R() * 6.28]);
      }
    }
  }
  trees.push(...added);
}

// ---- the ground: extra paint on top of the aerial view. g is a canvas already in game units.
export function paintGround(g) {
  const poly = (p) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); };
  g.lineJoin = g.lineCap = 'round';
  // lawns in front of the forecourt, then the golden sand itself with a soft worn edge
  g.fillStyle = '#7faa4c'; poly([[84, -62.5], [147, -61.5], [150, -30], [84, -31]]); g.fill();
  for (const [w, a] of [[5, 0.25], [3, 0.4], [1.4, 0.7]]) { g.globalAlpha = a; g.strokeStyle = '#eccb8b'; g.lineWidth = w; poly(FORECOURT); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#f3d08f'; poly(FORECOURT); g.fill();
  // bare earth along the roads and paths that run through the trees
  const line = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); };
  for (const [more, a, c] of [[2.6, 0.28, '#b08a5c'], [1.7, 0.4, '#a87d52'], [0.9, 0.6, '#9a6f49']]) {
    g.globalAlpha = a; g.strokeStyle = c;
    for (const r of roads) { if (!r.earth && r.surface !== 'slab') continue; g.lineWidth = r.w + more * (r.surface ? 0.7 : 1); line(r.pts); g.stroke(); }
  }
  g.globalAlpha = 1;
  // OPB's front lawn, with the drive round it
  g.fillStyle = '#7faa4c'; poly([[61, -46], [69.4, -46], [69.9, -13], [61, -13]]); g.fill();
}
// where no grass grows beside each road: its footpaths, hedges and gutters (src/ground.js). [line, width]
export function bareStrips() {
  const out = [];
  for (const d of DOORS) if (d.to) out.push([[[d.at[0], d.at[1]], [d.at[0] + d.n[0] * d.to, d.at[1] + d.n[1] * d.to]], 1.7]);
  for (const r of roads) {
    if (r.kind === 'highway') continue;
    if (r.kind === 'foot') { out.push([r.pts, r.surface === 'dirt' ? r.w * 0.6 : r.w + 0.3]); continue; }
    out.push([r.pts, r.w + 0.5]); const h = r.w / 2;
    for (const s of r.walks || []) if (r.walkW) out.push([beside(r, s * (h + 0.1 + r.walkW / 2)), r.walkW + 0.35]);
    if (r.garden) { const n = hand(r, 'N'); out.push([beside(r, n * (h + 0.85)), 1.7], [beside(r, -n * (h + 0.45)), 0.9]); }
  }
  return out;
}
export const BUILDINGS = buildings;
