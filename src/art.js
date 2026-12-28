// The hand-made part of the map. src/data.js is what the survey says; this file is what makes it a picture:
// where trees are cleared, which special trees stand where, and how the ground is painted.
// Real places, real species; only the crowding is thinned so the buildings can be seen.
import { trees as RAW, treeSpecies, buildings, roads } from './data.js?v=261228214940';
import { pointInPoly } from './util.js?v=261228214940';

if (!treeSpecies.includes('pine')) treeSpecies.push('pine');
const S = (name) => treeSpecies.indexOf(name);

// ---- clearings: no surveyed trees inside these (x, z in game units)
export const FORECOURT = [[90.5, -33.5], [98, -32.5], [116.5, -32], [136, -30.5], [143, -31.5], [142.5, -57.5], [131, -58.5], [122.5, -55.5], [108.5, -55.5], [100, -58.5], [90, -58]];
export const CLEAR = [
  FORECOURT,
  [[97, -84], [134, -84], [134, -55], [97, -55]],              // the view across Amra Marg to the tower
  [[92, -34], [143, -32], [143, -16.5], [92, -16.5]],          // against the walls
];

// ---- hand-placed trees: [x, z, crown radius, species]. Main Building: Cook pines by the wings, giant rain trees
// framing the view, a pink tabebuia by the statue path (positions follow the walk-video stills)
const PLACED = [
  [145.2, -33.5, 1.55, 'pine'], [147.6, -39.5, 1.35, 'pine'], [89.2, -36.5, 1.5, 'pine'],
  [137.5, -60.2, 6.4, 'rain'], [90.2, -61.6, 6.0, 'rain'],
  [98.6, -58.9, 2.5, 'tabebuia'], [128.6, -58.2, 2.3, 'bauhinia'],
  [149.5, -47.5, 4.6, 'mango'], [84.5, -46.5, 4.6, 'mango'],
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

// ---- the ground: extra paint on top of the aerial view. g is a canvas already in game units.
export function paintGround(g) {
  const poly = (p) => { g.beginPath(); p.forEach(([x, z], i) => (i ? g.lineTo(x, z) : g.moveTo(x, z))); g.closePath(); };
  g.lineJoin = g.lineCap = 'round';
  // lawns in front of the forecourt, then the golden sand itself with a soft worn edge
  g.fillStyle = '#8fbd4e'; poly([[84, -62.5], [147, -61.5], [150, -30], [84, -31]]); g.fill();
  for (const [w, a] of [[5, 0.25], [3, 0.4], [1.4, 0.7]]) { g.globalAlpha = a; g.strokeStyle = '#eccb8b'; g.lineWidth = w; poly(FORECOURT); g.stroke(); }
  g.globalAlpha = 1; g.fillStyle = '#f3d08f'; poly(FORECOURT); g.fill();
}
export const BUILDINGS = buildings;
