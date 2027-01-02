// Where each ordinary building's entrance is (the side facing its road), and the straight path from the door to that road.
// Shared by the building parts (src/facades.js), the paths (src/ways.js), the trees and the grass, so nothing grows on the way in.
import { buildings } from './data.js?v=270102140909';
import { roads } from './waylook.js?v=270102140909';
import { centroid, faceToward } from './kit.js?v=270102140909';
import { pointInPoly } from './util.js?v=270102140909';

// these have their own detailed models, entrances included
export const MODELLED = new Set(['Main Building', 'Library', 'Nesara', 'Kabini', 'OPB', 'Student Council Office', 'Sarvam Complex', 'UG office', 'UG labs', 'E Block', 'x8', 'Canara Bank', 'bldg -51,184', 'Girls hostel', 'Mess C, D']);

// the direction (dx, dz) from a building to the nearest road: where its front is
export function frontDir(poly) {
  const [cx, cz] = centroid(poly); let best = [0, -1], bd = Infinity;
  for (const r of roads) {
    if (r.kind === 'highway' || (r.kind === 'foot' && r.surface === 'dirt')) continue;
    const far = r.kind === 'foot' ? 6 : 0;   // a real road counts more than a footpath
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1], dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L2)), qx = ax + t * dx, qz = az + t * dz, d = Math.hypot(qx - cx, qz - cz);
      if (d + far < bd && d > 0.01) { bd = d + far; best = [(qx - cx) / d, (qz - cz) / d]; }
    }
  }
  return best;
}

const onWay = (x, z) => {   // the edge of a road (1) or path (2) at this spot, or 0
  let hit = 0;
  for (const r of roads) {
    if (r.kind === 'highway') continue; const m = r.w / 2 + (r.walks && r.walks.length ? r.walkW : 0);
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1]; if (Math.min(ax, bx) - 3 > x || Math.max(ax, bx) + 3 < x || Math.min(az, bz) - 3 > z || Math.max(az, bz) + 3 < z) continue;
      const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < m) { if (r.kind !== 'foot') return 1; hit = 2; }
    }
  }
  return hit;
};
// { b, mid, n, len, from, to }: the path runs from `from` to `to` units out from the wall; to = 0 if no road is in reach
export const DOORS = [];
for (const b of buildings) {
  if (!b.label || b.h <= 1.8 || b.kind === 'construction' || MODELLED.has(b.key) || b.style === 'court' || b.style === 'school') continue;
  const f = faceToward(b.poly, ...frontDir(b.poly)); if (!f || f.len < 3.2) continue;
  let to = 0;
  for (let d = 1.9; d < 24; d += 0.25) {
    const x = f.mid[0] + f.n[0] * d, z = f.mid[1] + f.n[1] * d;
    if (d > 2.2 && buildings.some((o) => o !== b && pointInPoly(x, z, o.poly))) break;
    if (onWay(x, z)) { to = d; break; }
  }
  DOORS.push({ b, mid: f.mid, n: f.n, len: f.len, from: 1.75, to });
}
// the porch over an entrance: its width, how far it comes out, and the height of its roof
export const porchOf = (h, len) => ({ W: Math.min(4.4, len * 0.55), D: 1.45, Y: Math.min(1.62, h * 0.72) });
export const doorOf = new Map(DOORS.map((d) => [d.b.key, d]));
// the grass in front of a name stone beside the path (lawnSign in src/buildings.js), kept open so it can be read from the road
export const stoneStrip = (key, side) => { const d = doorOf.get(key); if (!d) return [[0, 0], [0, 0], [0, 0]];
  const { W } = porchOf(d.b.h, d.len), p = (along, out) => [d.mid[0] - d.n[1] * along * side + d.n[0] * out, d.mid[1] + d.n[0] * along * side + d.n[1] * out];
  return [p(W / 2 + 0.5, 1.6), p(W / 2 + 4, 1.6), p(W / 2 + 4, 8), p(W / 2 + 0.5, 8)]; };
// the strip of ground the path takes, a little wider than the paving, as a polygon (no path: a few metres, so the door can be seen)
export const doorStrip = (d, half = 1.0) => { const ux = d.n[1] * half, uz = -d.n[0] * half, p = (o, s) => [d.mid[0] + d.n[0] * o + ux * s, d.mid[1] + d.n[1] * o + uz * s], e = d.to ? Math.max(d.to, 2.6) : 8; return [p(0, -1), p(0, 1), p(e, 1), p(e, -1)]; };
