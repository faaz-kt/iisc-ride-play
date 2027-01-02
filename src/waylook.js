// How each road and path really looks: how wide it is, how it is marked and what runs along it. Noted from a walk-through
// video of the campus (Oct 2025). src/data.js only knows where they go. main.js imports this first, so everything else
// (traffic, lamps, trees, the map) already works with the real widths.
import { roads } from './data.js?v=270102215313';

export const wayName = (r) => r.name.replace(/'+$/, '').replace(/ \d+$/, '');

// w: width of the asphalt (1 = 2 m), line: white edge lines, dash: broken centre line,
// walk: what the footpath beside it is made of, sides: where it runs ('both' or a compass side), walkW: its width,
// slim: slim grey street lamps (Faaz's night video), not the green ones, wall: a low granite wall on that side, earth: bare red earth and dry leaves along the edge
const BRICK = { walk: 'pavers', walkW: 0.75, line: true };
const LOOK = {
  'Gulmohar Marg': { w: 3.5, line: true, dash: true, walk: 'pavers', walkW: 0.9, sides: 'both' },
  "Gulmohar Marg''": { w: 3.5, line: true, dash: true, walk: 'pavers', walkW: 0.9, sides: 'E', wall: 'W' },
  'Amra Marg': { w: 2.5, garden: true },                                              // hedge, lamp pillars and a brick path: see ways.js
  'Madhura Marg': { w: 2.4, line: true, walk: 'bands', walkW: 0.82, sides: 'both' },   // red and yellow paving on both sides
  'Silver Oak Marg': { w: 2.8, line: true, dash: true, walk: 'gutter', walkW: 0.36, sides: 'N', earth: true },
  'Tala Marg': { w: 2.9, ...BRICK, sides: 'W' }, 'Mahogany Marg': { w: 2.9, ...BRICK, sides: 'N' },
  'Madhuka Marg': { w: 2.9, ...BRICK, sides: 'N' }, 'Mandhara Marg': { w: 2.9, ...BRICK, sides: 'S' },
  'Student Council Rd': { w: 2.9, ...BRICK, sides: 'S' }, 'Arjuna Marg': { w: 2.9, ...BRICK, sides: 'N' },
  'Bank Rd': { w: 2.9, ...BRICK, sides: 'E', slim: true }, 'IISc Rd': { w: 2.9, ...BRICK, sides: 'S' },
};
const MAIN = { w: 2.6, line: true, earth: true }, MINOR = { w: 2.1, earth: true };

// footpaths: brick in the middle of campus, concrete slabs through the trees and round the hostels, bare earth across the
// old gardens and through the far woods
const EARTH = new Set(['foot 250,-35', 'foot 235,195', 'foot 333,43', 'foot -130,-667', 'foot 310,-778']);
function footLook(r) {
  const L = r.pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - r.pts[i - 1][0], p[1] - r.pts[i - 1][1]) : 0), 0), [x, z] = r.pts[r.pts.length >> 1];
  if (EARTH.has(r.name)) return { w: 0.95, surface: 'dirt' };
  if (x > 52 && x < 176 && z > -140 && z < 110) return { w: 0.9, surface: 'pavers' };
  if (L > 60 && (z < -250 || x > 180)) return { w: 0.9, surface: 'dirt' };
  return { w: 0.85, surface: 'slab' };
}

const COMPASS = { E: [1, 0], W: [-1, 0], S: [0, 1], N: [0, -1] };
// which hand a compass side is on when you go along the road: 1 = right, -1 = left
export function hand(r, side) {
  const a = r.pts[0], b = r.pts[r.pts.length - 1], [cx, cz] = COMPASS[side];
  return -(b[1] - a[1]) * cx + (b[0] - a[0]) * cz >= 0 ? 1 : -1;
}

// the line that runs beside a road, `off` to the right of its middle (negative: to the left)
export function beside(r, off) {
  return r.pts.map((p, i) => {
    const a = r.pts[Math.max(0, i - 1)], b = r.pts[Math.min(r.pts.length - 1, i + 1)], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
    return [p[0] - dz / l * off, p[1] + dx / l * off];
  });
}

for (const r of roads) {
  if (r.kind === 'highway') continue;
  if (r.kind === 'foot') { Object.assign(r, footLook(r)); continue; }
  const look = LOOK[r.name] || LOOK[wayName(r)] || (r.kind === 'main' ? MAIN : MINOR);
  Object.assign(r, { walkW: 0 }, look);
  r.walks = !look.walk ? [] : look.sides === 'both' ? [-1, 1] : [hand(r, look.sides)];
  if (look.walk === 'gutter') r.walkW = 0;     // just a drain cover at the edge: nothing needs to keep clear of it
}
export { roads };
