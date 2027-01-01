// The hand-made part of the map. src/data.js is what the survey says; this file is what makes it a picture:
// where trees are cleared, which special trees stand where, and how the ground is painted.
// Real places, real species; only the crowding is thinned so the buildings can be seen.
import { trees as RAW, treeSpecies, buildings, roads } from './data.js?v=270101200831';
import { pointInPoly } from './util.js?v=270101200831';

for (const s of ['pine', 'fig', 'bare']) if (!treeSpecies.includes(s)) treeSpecies.push(s);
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
  [139.8, -61.4, 5.2, 'rain'], [88.6, -62, 5.4, 'rain'],
  // the Library: two old rain trees on the lawn, one on each side of the door, their branches meeting above it
  [61.0, 9.6, 5.6, 'rain'], [60.4, 31.6, 5.4, 'rain'],
  // OPB: big trees at both ends of the garden, a small one at the left of the porch
  [65.6, -44.4, 4.8, 'mahogany'], [65.0, -15.0, 4.8, 'copperpod'], [60.55, -26.6, 1.45, 'acacia'],
];

function nearRoad(x, z) {
  let best = 99;
  for (const r of roads) {
    if (r.kind === 'foot' || r.kind === 'highway') continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L)), d = Math.hypot(x - ax - t * dx, z - az - t * dz) - r.w / 2;
      if (d < best) best = d;
    }
  }
  return best;
}

// Thinning: a tree stays only if its crown has room beside the ones already kept. Avenue trees go first, because the
// green tunnels are what IISc is known for; then the biggest crowns.
function compose() {
  const out = PLACED.map(([x, z, r, s]) => [x, z, r, S(s)]);
  const cand = RAW.filter(([x, z]) => !CLEAR.some((c) => pointInPoly(x, z, c)))
    .map((t, i) => { const d = nearRoad(t[0], t[1]); return { t, i, avenue: d > 0.3 && d < 5.5 }; })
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

// ---- groves: from the air the Main Building stands in a sea of trees, packed solid behind it and off both ends
export const groves = { bushes: [] };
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
      const t = [px, pz, r, S(kind)]; trees.push(t); local.push(t);
    }
  }
  groves.bushes = groves.bushes.filter(([x, z]) => nearRoad(x, z) > 1 && wall(x, z) > 1);
}

// ---- the ground: extra paint on top of the aerial view. g is a canvas already in game units.
export function paintGround(g) {
  const poly = (p) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); };
  g.lineJoin = g.lineCap = 'round';
  // lawns in front of the forecourt, then the golden sand itself with a soft worn edge
  g.fillStyle = '#7faa4c'; poly([[84, -62.5], [147, -61.5], [150, -30], [84, -31]]); g.fill();
  for (const [w, a] of [[5, 0.25], [3, 0.4], [1.4, 0.7]]) { g.globalAlpha = a; g.strokeStyle = '#eccb8b'; g.lineWidth = w; poly(FORECOURT); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#f3d08f'; poly(FORECOURT); g.fill();
  // brick paving in front of the Library and the path to its door; the drive in front of OPB
  g.fillStyle = '#c9a88c'; poly([[57.6, 15], [61.2, 15], [60.8, 28], [57.1, 28]]); g.fill(); poly([[60, 19.6], [67.6, 19.6], [67.5, 22.4], [60, 22.4]]); g.fill();
  g.fillStyle = '#cdb79a'; poly([[58.6, -44.6], [60.4, -44.6], [60.4, -14.4], [58.6, -14.4]]); g.fill(); poly([[59.6, -33.6], [69.3, -33.6], [69.4, -25.4], [59.6, -25.4]]); g.fill();
  g.fillStyle = '#7faa4c'; poly([[62.4, -31.9], [67.8, -31.6], [67.9, -27.4], [62.4, -27.1]]); g.fill();
}
export const BUILDINGS = buildings;
