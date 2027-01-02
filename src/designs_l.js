// Houses and other buildings without a name. Nobody has photos of them from the road, so they are not copies: each one gets a quiet, ordinary
// design of a type that stands on this campus. Which type it is comes from its outline, its height and the colour of its roof on the aerial
// pictures. Those pictures also gave the shapes: pairs of flats joined by a stair, houses in steps with terraces painted red, sheds of blue-grey sheet.
// The parts (k.box, k.prism, k.face...) are explained in src/design.js. Sizes are in units of 2 m: s along the wall from its middle,
// y up, o out of the wall.
import { buildings, trees, BOUNDARY } from './data.js?v=270102215313';
import { roads } from './waylook.js?v=270102215313';
import { pointInPoly } from './util.js?v=270102215313';

// ---------------------------------------------------------------- small helpers
// A fixed "dice" made from the building's key: r(5) is always the same number from 0 to 1, r(5, list) always the same thing from the list.
// So neighbours differ, but a building looks the same every time you ride past.
const dice = (key) => { let h = 2166136261; for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (n, list) => { let t = Math.imul(h ^ Math.imul(n + 1, 2654435761), 1597334677); t = Math.imul(t ^ t >>> 15, 2246822519); t = ((t ^ t >>> 13) >>> 0) / 4294967296; return list ? list[Math.floor(t * list.length)] : t; }; };
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const mix = (a, b, t) => { const p = rgb(a), q = rgb(b); return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// The kit knows the walls of the outline. These designs are often made of two or three blocks (a house, its stair, a lower wing), and every block
// needs walls of its own to put windows on. wall() makes one, mass() the four walls of a block: f front, r right, b back, l left.
const b8 = (v) => Math.round(v * 127) & 255, pack = (x, y, z, l) => b8(x) | b8(y) << 8 | b8(z) << 16 | (l & 255) << 24;
function wall(m, n, L, i) {
  const r = [n[1], -n[0]], look = Math.round(Math.atan2(n[0], n[1]) / Math.PI * 120), way = (s, y, o) => pack(r[0] * s + n[0] * o, y, r[1] * s + n[1] * o, look);
  return { i, L, h: L / 2, m, n, r, look, left: 1, right: 1, N: { front: way(0, 0, 1), back: way(0, 0, -1), up: way(0, 1, 0), down: way(0, -1, 0), left: way(-1, 0, 0), right: way(1, 0, 0) } };
}
function mass(w, s0, s1, o0, o1, id = 0) {   // s0..s1 along wall w, o0..o1 out of it (less than 0 = inside)
  if (s0 > s1) [s0, s1] = [s1, s0]; const { m, n, r } = w, at = (s, o) => [m[0] + r[0] * s + n[0] * o, m[1] + r[1] * s + n[1] * o], s = (s0 + s1) / 2, o = (o0 + o1) / 2, back = [-n[0], -n[1]], left = [-r[0], -r[1]];
  return { s0, s1, o0, o1, L: s1 - s0, D: o1 - o0, f: wall(at(s, o1), n, s1 - s0, id * 4), r: wall(at(s1, o), r, o1 - o0, id * 4 + 1), b: wall(at(s, o0), back, s1 - s0, id * 4 + 2), l: wall(at(s0, o), left, o1 - o0, id * 4 + 3) };
}
const four = (m) => [m.f, m.r, m.b, m.l];

// how far you can go out of a wall before a road, a path, a tree or another building is in the way (at most 2.6)
const known = new Map();
function room(k, w) {
  const id = k.b.key + '|' + w.m.map((v) => v.toFixed(1)) + '|' + w.look; if (known.has(id)) return known.get(id);
  const [mx, mz] = w.m, R = w.h + 4, close = (x, z, r) => Math.hypot(x - mx, z - mz) < R + r, lines = [];
  for (const q of roads) for (let i = 0; i < q.pts.length - 1; i++) { const [a, b] = [q.pts[i], q.pts[i + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (close((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, L / 2 + 2)) lines.push([a, b, L, q.w / 2 + (q.walks && q.walks.length ? q.walkW : 0)]); }
  const other = buildings.filter((q) => q !== k.b && q.poly.some((p) => close(p[0], p[1], 20))), trunks = trees.filter((t) => close(t[0], t[1], 0));
  const shut = (x, z) => other.some((q) => pointInPoly(x, z, q.poly)) || trunks.some((t) => Math.hypot(t[0] - x, t[1] - z) < 0.5)
    || lines.some(([a, b, L, half]) => { const t = clamp(((x - a[0]) * (b[0] - a[0]) + (z - a[1]) * (b[1] - a[1])) / (L * L || 1), 0, 1); return Math.hypot(x - a[0] - t * (b[0] - a[0]), z - a[1] - t * (b[1] - a[1])) < half; });
  let free = 2.6; const n = Math.max(2, Math.ceil(w.L / 0.9));
  for (let o = 0.2; o < 2.6; o += 0.2) { let hit = false; for (let i = 0; i <= n && !hit; i++) { const s = -w.h + w.L * i / n; hit = shut(w.m[0] + w.r[0] * s + w.n[0] * o, w.m[1] + w.r[1] * s + w.n[1] * o); } if (hit) { free = o - 0.2; break; } }
  known.set(id, free); return free;
}
// the outline as one block. long: start from a long side, even if a short one looks at the road
function whole(k, long = false) {
  let w = k.front; if (long) { const most = Math.max(...k.walls.map((q) => q.L)); if (w.L < most * 0.8) w = k.walls.filter((q) => q.L > most * 0.8).sort((a, b) => room(k, b) - room(k, a))[0]; }
  const out = k.b.poly.map(([x, z]) => (x - w.m[0]) * w.n[0] + (z - w.m[1]) * w.n[1]).sort((a, b) => a - b); return { w, S: w.h, D: -(out[0] + out[1]) / 2 };
}

// ---------------------------------------------------------------- parts used by many of them
const GLASS = '#34434c';
const flat = (k, a, b, y0, y1, o, color, kind, lit) => k.face([[a, y0, o], [b, y0, o], [b, y1, o], [a, y1, o]], [0, 0, 1], color, kind, lit);   // one thin sheet on the wall
function shell(k, m, y0, y1, c, kind = c.kind, skip = []) { for (const w of four(m)) if (!skip.includes(w)) { k.at(w); flat(k, -w.h, w.h, y0, y1, 0, c.wall, kind); } }
function plinth(k, m, c, y = 0.2, skip = []) { for (const w of four(m)) if (!skip.includes(w)) { k.at(w); k.box(-w.h, w.h, 0, y, 0, 0.06, c.base, 'ashlar'); } }
// a wall with openings that go d deep: real shade behind them. Each opening { a, b, lo, hi, d, back } has a back wall, sides, a floor and a ceiling
function pierced(k, w, y0, y1, holes, c, kind = c.kind) {
  k.at(w); let s = -w.h; const W = c.wall, face = (p, n, col = W) => k.face(p, n, col, kind);
  for (const { a, b, lo, hi, d, back, skin } of holes.slice().sort((p, q) => p.a - q.a)) {
    if (a > s + 1e-3) flat(k, s, a, y0, y1, 0, W, kind); if (lo > y0 + 1e-3) flat(k, a, b, y0, lo, 0, W, kind); if (hi < y1 - 1e-3) flat(k, a, b, hi, y1, 0, W, kind);
    flat(k, a, b, lo, hi, -d, back || W, skin || kind); face([[a, lo, 0], [a, lo, -d], [a, hi, -d], [a, hi, 0]], [1, 0, 0]); face([[b, lo, -d], [b, lo, 0], [b, hi, 0], [b, hi, -d]], [-1, 0, 0]);
    k.face([[a, hi, 0], [b, hi, 0], [b, hi, -d], [a, hi, -d]], [0, -1, 0], c.trim); if (lo > 0.01) k.face([[a, lo, 0], [b, lo, 0], [b, lo, -d], [a, lo, -d]], [0, 1, 0], '#a9826d', 'slabs'); s = b; }
  if (s < w.h - 1e-3) flat(k, s, w.h, y0, y1, 0, W, kind);
}
// a window: a painted frame, glass, a concrete sunshade; close by also its bars, its sill and the grille
function win(k, s, y, W, H, c, { o = 0, hood = c.hood, nx = W > 0.75 ? 3 : 2, ny = 1, grille = c.grille, sill = true } = {}) {
  const a = s - W / 2, b = s + W / 2, t = y + H, e = 0.055;
  flat(k, a - e, b + e, y - e, t + e, o + 0.02, c.frame); flat(k, a, b, y, t, o + 0.04, GLASS, 'glass', k.room(s, y + H / 2));
  const shade = () => { if (hood === 'slab') k.box(a - 0.15, b + 0.15, t + 0.09, t + 0.15, o, o + 0.36, c.trim); if (hood === 'slope') k.prism(a - 0.15, b + 0.15, [[0, t + 0.27], [0.4, t + 0.12], [0.4, t + 0.07], [0, t + 0.17]], c.hoodColor); };
  if (c.big) k.small(shade); else shade();   // on big buildings there are so many that they are only drawn close by
  k.small(() => { for (let i = 1; i < nx; i++) { const x = a + W * i / nx; flat(k, x - 0.02, x + 0.02, y, t, o + 0.055, c.frame); } for (let j = 1; j < ny; j++) { const z = y + H * j / ny; flat(k, a, b, z - 0.018, z + 0.018, o + 0.055, c.frame); }
    if (sill) k.box(a - 0.1, b + 0.1, y - 0.11, y - 0.055, o, o + 0.11, c.trim); if (grille) for (let x = a + 0.1; x < b - 0.03; x += 0.11) flat(k, x, x + 0.014, y, t, o + 0.07, c.rail); });
}
// a door: a frame and a leaf, close by its panels and its handle. two: two leaves, fan: a small window over it
function door(k, s, y, c, { o = 0, W = 0.52, H = 1.08, two = false, fan = false, color = c.door, skin } = {}) {
  const a = s - W / 2, b = s + W / 2; flat(k, a - 0.06, b + 0.06, y, y + H + (fan ? 0.34 : 0.06), o + 0.02, c.frame); flat(k, a, b, y, y + H, o + 0.045, color, skin); if (fan) flat(k, a, b, y + H + 0.05, y + H + 0.29, o + 0.045, GLASS, 'glass', k.room(s, y));
  k.small(() => { const dark = mix(color, '#1d1a17', 0.35), n = two ? 2 : 1, w = W / n; if (!skin) for (let i = 0; i < n; i++) for (const [p, q] of [[0.1, 0.42], [0.54, 0.94]]) flat(k, a + i * w + 0.07, a + (i + 1) * w - 0.07, y + p * H, y + q * H, o + 0.058, dark);
    if (two) flat(k, s - 0.012, s + 0.012, y, y + H, o + 0.058, dark); k.box(s + (two ? 0.05 : W * 0.32), s + (two ? 0.08 : W * 0.32 + 0.03), y + 0.46, y + 0.6, o + 0.045, o + 0.09, '#b9b4a8'); });
}
// windows all along a wall, n floors of height F. bath: this one is a small bathroom window; skip(s, floor): leave it out
function windows(k, w, F, n, c, { step = 2.3, W = 0.8, lo = 0.34, hi = 0.76, bath = -1, skip = null, y = 0, ...look } = {}) {
  if (w.L < 1.25) return; k.at(w); k.bays(step).mids.forEach((s, i) => { for (let f = 0; f < n; f++) if (!skip || !skip(s, f)) { if (i === bath) win(k, s, y + (f + 0.58) * F, 0.34, 0.22 * F, c, { ...look, hood: null, nx: 1 }); else win(k, s, y + (f + lo) * F, Math.min(W, w.L - 0.5), (hi - lo) * F, c, look); } });
}
// a railing of thin bars (only close by) between a and b, standing at o; its top rail can be seen from further away
function railing(k, a, b, y, o, c, h = 0.44) { k.cube(a, b, y + h - 0.045, y + h, o - 0.04, o, c.rail); k.small(() => { for (let x = a + 0.07; x < b - 0.03; x += 0.15) { flat(k, x, x + 0.018, y, y + h, o - 0.01, c.rail); } k.cube(a, b, y + 0.06, y + 0.085, o - 0.035, o - 0.005, c.rail); }); }
// a balcony that stands out: a slab with a low wall or a railing
function balcony(k, s, y, W, D, c, solid) {
  const a = s - W / 2, b = s + W / 2; k.box(a, b, y - 0.1, y + 0.03, 0, D, c.trim);
  if (solid) { k.box(a, b, y + 0.03, y + 0.42, D - 0.07, D, c.accent); for (const [p, q] of [[a, a + 0.07], [b - 0.07, b]]) k.box(p, q, y + 0.03, y + 0.42, 0, D - 0.07, c.accent); k.small(() => k.box(a - 0.02, b + 0.02, y + 0.42, y + 0.46, D - 0.1, D + 0.03, c.trim)); }
  else { railing(k, a, b, y + 0.03, D, c); k.small(() => { for (const x of [a + 0.02, b - 0.02]) k.box(x - 0.02, x + 0.02, y + 0.44, y + 0.47, 0, D, c.rail); }); }
}
// a flat roof you can walk on, with a low wall round it and a coping that stands out a little
function deck(k, m, y, c, { lip = 0.36, floor = c.floor, skip = [] } = {}) {
  const was = k.raw; k.at(m.f); k.raw = true; k.face([[-m.L / 2, y, 0], [m.L / 2, y, 0], [m.L / 2, y, -m.D], [-m.L / 2, y, -m.D]], [0, 1, 0], floor, 'slabs'); k.raw = was;
  for (const w of four(m)) { if (skip.includes(w)) continue; k.at(w); flat(k, -w.h, w.h, y, y + lip, 0, c.wall, c.kind); k.box(-w.h, w.h, y + lip - 0.09, y + lip, 0, 0.06, c.trim); k.raw = true;
    k.face([[-w.h, y + lip, 0], [w.h, y + lip, 0], [w.h, y + lip, -0.11], [-w.h, y + lip, -0.11]], [0, 1, 0], c.trim); k.face([[-w.h, y, -0.11], [w.h, y, -0.11], [w.h, y + lip, -0.11], [-w.h, y + lip, -0.11]], [0, 0, -1], c.trim); k.raw = was; }
}
// a sloping roof on a block: hipped (four slopes) or gabled (two slopes and a pointed wall at each end). e = how far the eaves stand out
function pitched(k, m, y, rise, c, { e = 0.42, gable = false, color = c.tile, kind = 'tiles', cap = c.cap, edge = c.trim } = {}) {
  const was = k.raw; k.at(m.f); k.raw = true;
  const S = m.L / 2, D = m.D, long = m.L >= D, half = Math.min(S, D / 2), low = y - e * rise / half, top = y + rise, a = -S - e, b = S + e, f = e, n = -D - e, z = -D / 2;
  const run = (long ? m.L : D) / 2 + e, ins = gable ? 0 : Math.min(half + e, run - 0.15), up = gable ? rise : rise;
  const p = long ? [a + ins, top, z] : [0, top, n + ins], q = long ? [b - ins, top, z] : [0, top, f - ins];   // the two ends of the ridge
  const A = [a, low, f], B = [b, low, f], C = [b, low, n], E = [a, low, n], hh = half + e;
  const slopes = long ? [[[A, B, q, p], [0, hh, up]], [[C, E, p, q], [0, hh, -up]], [[E, A, p], [-up, ins, 0]], [[B, C, q], [up, ins, 0]]] : [[[E, A, q, p], [-up, hh, 0]], [[B, C, p, q], [up, hh, 0]], [[A, B, q], [0, ins, up]], [[C, E, p], [0, ins, -up]]];
  const drop = (v) => v.map((t) => [t[0], t[1] - 0.07, t[2]]);
  slopes.forEach(([v, d], i) => { if (gable && i > 1) return; k.face(v, d, color, kind); if (gable) k.face(drop(v), d.map((t) => -t), mix(color, '#3a3029', 0.45)); });
  if (!gable) k.face(drop([A, B, C, E]), [0, -1, 0], mix(edge, '#5a5248', 0.3));
  // the edge boards
  for (const [u, v, d] of [[A, B, [0, 0, 1]], [B, C, [1, 0, 0]], [C, E, [0, 0, -1]], [E, A, [-1, 0, 0]]]) { const side = long ? d[0] : d[2]; if (gable && side) { const r = side > 0 ? q : p, [g] = drop([r]), [u2, v2] = drop([u, v]); k.face([u2, u, r, g], d, edge); k.face([v2, v, r, g], d, edge); continue; } const [u2, v2] = drop([u, v]); k.face([u2, v2, v, u], d, edge); }
  if (gable) for (const g of [-1, 1]) { const w = long ? [[g * S, y, 0], [g * S, y, -D], [g * S, top - 0.07, z]] : [[-S, y, g > 0 ? 0 : -D], [S, y, g > 0 ? 0 : -D], [0, top - 0.07, g > 0 ? 0 : -D]]; k.face(w, long ? [g, 0, 0] : [0, 0, g], c.gable || c.wall, c.gableKind || c.kind); }
  if (cap) { const up2 = (v) => [v[0], v[1] + 0.02, v[2]]; k.bar(up2(p), up2(q), 0.17, 0.09, cap); k.small(() => { if (!gable) for (const [u, v] of long ? [[A, p], [E, p], [B, q], [C, q]] : [[A, q], [B, q], [C, p], [E, p]]) k.bar(up2(u), up2(v), 0.13, 0.07, cap); }); }
  k.raw = was;
}
// a plain sheet roof that slopes down to the back; the front wall is higher than the back one
function leanTo(k, m, yf, yb, c, { e = 0.35, color = c.sheet } = {}) {
  const was = k.raw; k.at(m.f); k.raw = true; const S = m.L / 2, D = m.D, g = (yf - yb) / D, a = -S - 0.2, b = S + 0.2, F = yf + g * e, N = yb - g * 0.25, n = -D - 0.25, t = 0.05;
  k.face([[a, F, e], [b, F, e], [b, N, n], [a, N, n]], [0, D, -(yf - yb)], color, 'sheet'); k.face([[a, F - t, e], [b, F - t, e], [b, N - t, n], [a, N - t, n]], [0, -1, 0], mix(color, '#3c3c3c', 0.4));
  k.face([[a, F - t, e], [b, F - t, e], [b, F, e], [a, F, e]], [0, 0, 1], color); for (const [x, d] of [[a, -1], [b, 1]]) k.face([[x, F - t, e], [x, N - t, n], [x, N, n], [x, F, e]], [d, 0, 0], color);
  for (const d of [-1, 1]) k.face([[d * S, yb, 0], [d * S, yf, 0], [d * S, yb, -D]], [d, 0, 0], c.wall, c.kind); k.raw = was; return m;
}
// a black plastic water tank on its stand
const tank = (k, s, o, y, r = 0.34) => { k.cyl(s, o, y, y + 0.66, r, r, '#2b2e31', 8); k.small(() => { k.cyl(s, o, y + 0.66, y + 0.78, r, r * 0.4, '#2b2e31', 8); k.cyl(s + r + 0.06, o, y - 0.1, y + 0.5, 0.025, 0.025, '#b9b6ae', 5); }); };
// a solar water heater: a dark tilted panel with a small steel drum at its top, on many roofs in Bengaluru
const heater = (k, s, o, y) => k.small(() => { const was = k.raw; k.raw = true; k.face([[s - 0.5, y + 0.1, o + 0.4], [s + 0.5, y + 0.1, o + 0.4], [s + 0.5, y + 0.62, o - 0.35], [s - 0.5, y + 0.62, o - 0.35]], [0, 0.75, 0.5], '#26323f', 'glass', 0.9); k.raw = was; k.bar([s - 0.58, y + 0.72, o - 0.42], [s + 0.58, y + 0.72, o - 0.42], 0.24, 0.24, '#d4d5d2'); for (const d of [-0.45, 0.45]) k.cube(s + d - 0.02, s + d + 0.02, y, y + 0.62, o - 0.44, o - 0.4, '#8d8d88'); });
const pipe = (k, s, y0, y1, color = '#c3bba9') => k.small(() => k.box(s - 0.03, s + 0.03, y0, y1, 0.03, 0.09, color));   // rain pipe down the wall
const cooler = (k, s, y) => k.small(() => { k.box(s - 0.22, s + 0.22, y, y + 0.34, 0.04, 0.24, '#dad8d1'); flat(k, s - 0.15, s + 0.09, y + 0.05, y + 0.29, 0.255, '#6d706f'); });   // the outdoor box of an air conditioner
const pot = (k, s, o) => k.small(() => { k.cyl(s, o, 0, 0.16, 0.07, 0.1, '#a9684c', 7); k.cyl(s, o, 0.15, 0.42, 0.15, 0.03, '#4f7a3c', 6); });
// two steps and a short paved way out of a door at s, as far as there is room
function way(k, s, W, y, o, free, c) { if (free > o + 0.3) { const n = Math.max(1, Math.round(y / 0.09)); k.steps(s, W, n + 1, o, { rise: y / (n + 1), run: 0.15, color: c.step }); } if (free > o + 1) k.box(s - W * 0.4, s + W * 0.4, 0, 0.035, o + 0.3, free, '#b3a998', 'slabs'); }

// ---------------------------------------------------------------- the types
// Pump room, switch room, store: one small room of plaster with a metal door, an air vent of lattice and a few pipes
function hut(k, r, c) {
  const { w, S, D } = whole(k), m = mass(w, -S, S, -D, 0), H = 1.4, free = room(k, w), roof = r(10, ['slab', 'slab', 'lean', 'lean', 'gable']), g = r(11) < 0.5 ? 1 : -1, big = S > 2.2;
  shell(k, m, 0, H, c); plinth(k, m, c, 0.14);
  if (roof === 'slab') { k.at(m.f); k.cube(-S - 0.28, S + 0.28, H, H + 0.13, -D - 0.28, 0.28, c.trim); k.cube(-S - 0.1, S + 0.1, H + 0.13, H + 0.2, -D - 0.1, 0.1, mix(c.floor, '#a49c8d', 0.4)); }
  else if (roof === 'lean') { k.at(m.f); flat(k, -S, S, H, H + 0.32, 0, c.wall, c.kind); leanTo(k, m, H + 0.32, H, c, { e: Math.min(0.5, free) }); }
  else pitched(k, m, H, 0.3 * Math.min(S, D / 2) + 0.16, c, { gable: true, e: 0.3, color: c.sheet, kind: 'sheet', cap: null, edge: c.sheet });
  k.at(m.f); const s = -g * S * 0.42; door(k, s, 0.14, c, { two: r(12) < 0.6, W: r(12) < 0.6 ? 0.8 : 0.5, skin: 'sheet' }); k.box(s - 0.55, s + 0.55, 0, 0.1, 0, Math.min(0.45, free), c.step, 'slabs');
  flat(k, g * S * 0.45 - 0.36, g * S * 0.45 + 0.36, 0.62, 1.08, 0.02, c.trim, 'jaali'); if (big) win(k, g * S * 0.02, 0.55, 0.5, 0.5, c, { hood: null });
  windows(k, m.r, H, 1, c, { step: 2.4, W: 0.5, lo: 0.42, hi: 0.78 }); k.at(m.l); flat(k, -0.4, 0.4, 0.95, 1.2, 0.02, c.trim, 'jaali'); k.at(m.b); k.bays(2.2).mids.forEach((q) => flat(k, q - 0.3, q + 0.3, 0.9, 1.15, 0.02, c.trim, 'jaali'));
  if (r(13) < 0.55) k.small(() => {   // a pump room: a green pipe comes out, turns down and runs along the wall, with a hand wheel
    k.at(g > 0 ? m.r : m.l); const a = -k.h + 0.3, b = k.h - 0.3, p = '#5f7f6b'; k.box(a, b, 0.2, 0.3, 0.1, 0.2, p); k.box(a, a + 0.1, 0.3, 0.8, 0.1, 0.2, p); k.box(a, a + 0.1, 0.72, 0.8, 0, 0.1, p); k.cyl(b - 0.5, 0.15, 0.3, 0.44, 0.03, 0.03, p, 6); k.cyl(b - 0.5, 0.15, 0.44, 0.47, 0.11, 0.11, '#8f4a3c', 8); });
  else k.small(() => { k.at(m.f); const x = s + 0.72 * g; k.box(x - 0.13, x + 0.13, 0.7, 1.06, 0, 0.12, '#9aa09d'); k.box(x - 0.015, x + 0.015, 1.06, H, 0, 0.03, '#77736b'); });   // or an electricity box
}

// A row of garages or stores: one low building, a wide metal door in every bay, one of them open, a sheet roof falling to the back
function garage(k, r, c) {
  const { w, S, D } = whole(k, true), m = mass(w, -S, S, -D, 0), H = 1.5, free = room(k, w), n = Math.max(3, Math.round(2 * S / 1.55)), step = 2 * S / n, open = Math.floor(r(10) * n), rolled = r(11) < 0.5;
  for (const q of [m.r, m.b, m.l]) { k.at(q); flat(k, -q.h, q.h, 0, H, 0, c.wall, c.kind); k.box(-q.h, q.h, 0, 0.14, 0, 0.06, c.base, 'ashlar'); }
  const mids = Array.from({ length: n }, (_, i) => -S + (i + 0.5) * step);
  pierced(k, m.f, 0, H + 0.36, mids.map((s, i) => ({ a: s - step / 2 + 0.16, b: s + step / 2 - 0.16, lo: 0, hi: 1.24, d: i === open ? Math.min(1.5, D * 0.6) : 0.14, back: i === open ? '#5b564e' : (i * 7 + 3) % 5 === 0 ? mix(c.shutter, '#8a5f48', 0.5) : c.shutter, skin: i === open ? undefined : 'sheet' })), c);
  k.box(-S, S, 1.24, 1.33, 0, 0.1, c.trim); leanTo(k, m, H + 0.36, H, c, { e: clamp(free - 0.1, 0.2, 0.55) }); k.at(m.f); k.box(-S, S, 0, 0.035, 0, Math.min(1, free), '#aba392', 'slabs');
  k.small(() => { mids.forEach((s, i) => { flat(k, s - 0.28, s + 0.28, 1.4, 1.62, 0.02, c.trim, 'jaali'); if (i === open) { k.cube(s - 0.35, s + 0.25, 0, 0.42, -1.1, -0.7, '#8a7454'); k.cube(s - 0.3, s + 0.1, 0.42, 0.72, -1.05, -0.75, '#a08a68'); return; }
    if (rolled) { k.box(s - step / 2 + 0.16, s + step / 2 - 0.16, 1.12, 1.24, 0, 0.08, mix(c.shutter, '#3c3c3c', 0.2)); } else flat(k, s - 0.012, s + 0.012, 0.03, 1.22, -0.12, mix(c.shutter, '#2a2a2a', 0.45));
    k.cube(s + 0.06, s + 0.14, 0.55, 0.6, -0.14, -0.08, '#4b4a47'); }); });
  for (const q of [m.r, m.l]) { k.at(q); if (q.L > 1.8) win(k, 0, 0.7, 0.5, 0.45, c); } k.at(m.b); k.bays(3).mids.forEach((s) => flat(k, s - 0.35, s + 0.35, 0.95, 1.2, 0.02, c.trim, 'jaali')); pipe(k, -S + 0.3, 0, H);
}

// A store or workshop shed: plaster walls below, ribbed sheet above, a wide sliding door on a rail, high windows and a low gabled sheet roof
function shed(k, r, c) {
  const { w, S, D } = whole(k), m = mass(w, -S, S, -D, 0), H = clamp(k.H * 0.68, 1.7, 2.9), half = Math.min(S, D / 2), rise = clamp(half * 0.32, 0.45, 1.2), free = room(k, w), low = H * 0.46; c = { ...c, gable: c.sheet, gableKind: 'sheet' };
  shell(k, m, 0, H, c); plinth(k, m, c, 0.18); pitched(k, m, H, rise, c, { gable: true, e: 0.34, color: c.roofSheet, kind: 'sheet', cap: mix(c.roofSheet, '#e6e6e0', 0.35), edge: mix(c.sheet, '#55595a', 0.35) });
  const dw = clamp(S * 0.62, 1.1, 2), dh = Math.min(H - 0.28, 1.95), ds = S > 3.4 ? (r(10) < 0.5 ? -1 : 1) * (S - dw - 0.7) * 0.6 : 0;
  for (const q of four(m)) { k.at(q); const at = q === m.f; k.face([[-q.h, low, 0.04], [q.h, low, 0.04], [q.h, H, 0.04], [-q.h, H, 0.04]], [0, 0, 1], c.sheet, 'sheet'); k.box(-q.h, q.h, low - 0.07, low, 0, 0.07, c.trim);
    const { mids, step } = k.bays(at ? 2.2 : 2.6); for (const s of mids) { if (at && Math.abs(s - ds) < dw / 2 + step * 0.5) continue; win(k, s, H - 0.72, Math.min(1.3, step - 0.5), 0.44, c, { o: 0.04, hood: null, nx: 4 }); }
    if (q.L > 5) k.small(() => { for (const s of k.bays(2.6).edges.slice(1, -1)) k.box(s - 0.05, s + 0.05, 0.18, H, 0.04, 0.1, c.trim); }); }
  k.at(m.f); flat(k, ds - dw / 2 - 0.1, ds + dw / 2 + 0.1, 0.03, dh + 0.08, 0.06, mix(c.trim, '#8d867a', 0.3)); k.box(ds - dw / 2, ds + dw / 2, 0.06, dh, 0.07, 0.15, c.shutter, 'sheet'); k.box(ds - dw / 2 - 0.15, ds + dw * 1.05 + 0.1, dh + 0.02, dh + 0.1, 0.07, 0.2, '#6d6f6e');
  k.box(ds - dw / 2 - 0.2, ds + dw / 2 + 0.2, 0, 0.05, 0, Math.min(1.1, free), '#aba392', 'slabs');
  k.small(() => { const e = mix(c.shutter, '#2c2f31', 0.35); flat(k, ds - 0.02, ds + 0.02, 0.08, dh, 0.162, e); for (const y of [0.1, dh * 0.5, dh - 0.07]) flat(k, ds - dw / 2, ds + dw / 2, y, y + 0.05, 0.162, e); k.box(ds + 0.08, ds + 0.11, 0.8, 1.05, 0.15, 0.2, '#c9c6bd'); });
  if (S > 3.4) { const s = ds > 0 ? -S + 1 : S - 1; door(k, s, 0.1, c, { o: 0.045 }); k.box(s - 0.45, s + 0.45, 1.28, 1.35, 0, 0.4, c.trim); } else { k.at(m.b); door(k, -m.b.h * 0.4, 0.1, c, { o: 0.045 }); }
  k.small(() => { k.at(m.f); const long = m.L >= D; for (const t of [-0.5, 0, 0.5]) { const p = long ? [t * m.L * 0.7, -D / 2] : [0, -D / 2 + t * D * 0.7]; k.cyl(p[0], p[1], H + rise - 0.05, H + rise + 0.2, 0.09, 0.09, '#a9adab', 7); k.cyl(p[0], p[1], H + rise + 0.2, H + rise + 0.36, 0.17, 0.13, '#c3c6c3', 8); } });   // wind-turned ventilators
}

// An old bungalow: thick plaster walls, a hipped or gabled roof of red tiles (or a plain concrete one), and a deep veranda in the front with
// simple posts, a low wall, the front door and two windows in its shade. The bigger ones have a second veranda above the first
function bungalow(k, r, c) {
  const { w, S, D } = whole(k), m = mass(w, -S, S, -D, 0), L = 2 * S, n = k.H > 4 ? 2 : 1, F = 1.72, H = n * F, free = room(k, w), rise = clamp(Math.min(S, D / 2) * 0.52, 0.6, 1.5), solid = r(10) < 0.55, round = r(11) < 0.4;
  for (const q of [m.r, m.b, m.l]) { k.at(q); flat(k, -q.h, q.h, 0, H, 0, c.wall, c.kind); } plinth(k, m, c, 0.2);
  const deep = L > 3.4, vw = deep ? clamp(L * r(12, [0.45, 0.55, 0.62]), 2, L - 1.1) : 0, side = r(13, [-1, 1, L > 7 ? 0 : 1]), vs = side * (L - vw - 0.5) / 2, d = clamp(D * 0.26, 0.7, 1.1), a = vs - vw / 2, b = vs + vw / 2, ds = vs + side * vw * 0.18;
  for (let f = 0; f < n; f++) { const y = f * F, lo = y + (f ? 0.03 : 0.2), hi = y + F - 0.24;
    pierced(k, m.f, y, y + F, deep ? [{ a, b, lo, hi, d }] : [], c);
    if (!deep) { const s = -S * 0.35 * side; door(k, s, lo, c, { fan: true }); k.box(s - 0.55, s + 0.55, y + 1.62, y + 1.69, 0, Math.min(0.6, free), c.trim); win(k, S * 0.45 * side, y + 0.62, 0.6, 0.66, c); continue; }
    // in the shade of the veranda: the door between two windows
    if (f) k.small(() => win(k, ds, lo + 0.02, 0.6, 1.16, c, { o: -d, hood: null, ny: 2, grille: false })); else door(k, ds, lo, c, { o: -d, fan: true }); for (const t of [-1, 1]) { const s = ds + t * 0.95; if (s - 0.4 > a && s + 0.4 < b) win(k, s, lo + 0.42, 0.6, 0.72, c, { o: -d, hood: null }); }
    const gaps = Math.max(1, Math.round(vw / 1.35)), sp = vw / gaps; for (let i = 0; i <= gaps; i++) { const s = clamp(a + i * sp, a + 0.09, b - 0.09); if (round) k.cyl(s, -0.12, lo, hi, 0.09, 0.075, c.trim, 7); else k.cube(s - 0.085, s + 0.085, lo, hi, -0.2, -0.02, c.trim); if (!round) k.small(() => k.cube(s - 0.13, s + 0.13, hi - 0.1, hi, -0.24, 0.02, c.trim)); }
    for (let i = 0; i < gaps; i++) { const p = a + i * sp, q = p + sp; if (!f && ds > p - 0.01 && ds < q + 0.01) { way(k, clamp((p + q) / 2, p, q), sp - 0.2, 0.2, 0.02, free, c); pot(k, p + 0.02, 0.2); pot(k, q - 0.02, 0.2); continue; } if (solid) k.cube(p, q, lo, lo + 0.34, -0.16, -0.05, f ? c.accent : c.wall); else railing(k, p, q, lo, -0.06, c, 0.4); }
    // the rest of the front: windows
    for (const [p, q] of [[-S, a], [b, S]]) if (q - p > 1.1) { const t = q - p > 3.4 ? [-0.25, 0.25] : [0]; for (const u of t) win(k, (p + q) / 2 + u * (q - p), y + 0.6, Math.min(0.85, q - p - 0.45), 0.72, c); } }
  if (c.tiled) pitched(k, m, H, rise, c, { gable: r(14) < 0.4, e: Math.min(0.5, free + 0.15) }); else { k.at(m.f); k.cube(-S - 0.3, S + 0.3, H, H + 0.13, -D - 0.3, 0.3, c.trim); k.cube(-S - 0.02, S + 0.02, H + 0.13, H + 0.34, -D - 0.02, 0.02, c.wall); k.cube(-S + 0.1, S - 0.1, H + 0.3, H + 0.355, -D + 0.1, -0.1, c.floor, 'slabs'); tank(k, -side * S * 0.5, -D * 0.6, H + 0.45); }
  if (n > 1) for (const q of [m.r, m.b, m.l]) { k.at(q); k.box(-q.h, q.h, F - 0.06, F + 0.04, 0, 0.05, c.trim); }
  if (c.tiled && deep && free > 0.6) { k.at(m.f); for (let f = 0; f < n; f++) if (f < n - 1) k.prism(a - 0.2, b + 0.2, [[0, f * F + F + 0.02], [0.5, f * F + F - 0.2], [0.5, f * F + F - 0.25], [0, f * F + F - 0.06]], c.tile, 'tiles'); }   // a strip of tiles over the lower veranda
  windows(k, m.r, F, n, c, { bath: 0 }); windows(k, m.l, F, n, c, { step: 2.5 }); windows(k, m.b, F, n, c, { step: 2.2, bath: 1, skip: (s, f) => !f && Math.abs(s + S * 0.5) < 1 }); k.at(m.b); door(k, -S * 0.5, 0.2, c); k.box(-S * 0.5 - 0.5, -S * 0.5 + 0.5, 0, 0.14, 0, 0.4, c.step, 'slabs');
  pipe(k, S - 0.2, 0, H - 0.1); k.at(m.r); pipe(k, k.h - 0.15, 0, H - 0.1); if (r(15) < 0.5) cooler(k, k.h - 0.6, n * F - 0.62);
}

// One block of flats or a two-storey house of the 1970s, seen from the front: verandas one above the other at the stair end (t = -1 left, 1 right),
// a bay that stands forward at the other end, plain windows between. A walk-on roof with a low pale wall, painted red against the rain
function unit(k, w, s0, s1, o0, t, c, r, { id = 1, H = k.H, n = 2, free = 1, side = true } = {}) {
  const m = mass(w, s0, s1, o0, 0, id), F = H / n, W = m.L, S = W / 2, vw = clamp(W * 0.36, 1.5, 2.3), vc = t * (S - vw / 2 - 0.28), d = clamp(m.D * 0.2, 0.6, 0.95), bw = clamp(W * 0.34, 1.5, 2.4), bc = -t * (S - bw / 2 - 0.3), out = clamp(free - 0.2, 0, 0.34), solid = r(20) < 0.5;
  for (const q of [m.r, m.b, m.l]) { k.at(q); flat(k, -q.h, q.h, 0, H, 0, c.wall, c.kind); } plinth(k, m, c, 0.18);
  for (let f = 0; f < n; f++) { const y = f * F, lo = y + (f ? 0.04 : 0.18), hi = y + F - 0.22;
    pierced(k, m.f, y, y + F, [{ a: vc - vw / 2, b: vc + vw / 2, lo, hi, d, back: f ? c.accentWall : undefined }], c);
    win(k, vc + t * vw * 0.2, lo, 0.5, 1.12, c, { o: -d, hood: null, nx: 1, ny: 2, grille: false }); win(k, vc - t * vw * 0.2, lo + 0.42, 0.55, 0.7, c, { o: -d, hood: null, nx: 2 });
    if (out > 0.2 && f) k.box(vc - vw / 2 - 0.1, vc + vw / 2 + 0.1, y - 0.1, y + 0.035, 0, out + 0.1, c.trim); const e = f && out > 0.2 ? out + 0.06 : -0.03;
    if (solid || !f) k.cube(vc - vw / 2, vc + vw / 2, lo, lo + 0.38, e - 0.08, e, f ? c.accent : c.wall); else railing(k, vc - vw / 2, vc + vw / 2, lo, e, c);
    if (f && e > 0) for (const x of [vc - vw / 2, vc + vw / 2 - 0.06]) { if (solid) k.cube(x, x + 0.06, lo, lo + 0.38, 0, e - 0.08, c.accent); else k.small(() => k.cube(x, x + 0.04, lo + 0.4, lo + 0.44, 0, e, c.rail)); }
    if (!f && !solid) k.small(() => { for (let x = vc - vw / 2 + 0.12; x < vc + vw / 2; x += 0.14) flat(k, x, x + 0.014, lo + 0.38, hi, -0.06, c.rail); });   // ground floor: a grille up to the ceiling
    const mid = (vc - t * vw / 2 + bc + t * bw / 2) / 2, left = Math.abs((vc - t * vw / 2) - (bc + t * bw / 2)); if (left > 1) win(k, mid, y + 0.34 * F, Math.min(0.8, left - 0.4), 0.42 * F, c); }
  // the bay
  if (out > 0.15) { k.at(m.f); k.box(bc - bw / 2, bc + bw / 2, 0.18, H - 0.02, 0, out, c.bay, c.bayKind); }
  for (let f = 0; f < n; f++) win(k, bc, (f + 0.34) * F, Math.min(1.25, bw - 0.5), 0.42 * F, c, { o: out > 0.15 ? out : 0, hood: 'slab', nx: 3 });
  k.small(() => { k.at(m.f); k.box(-S, S, F - 0.05, F + 0.05, 0, 0.03, c.trim); });
  deck(k, m, H, c);
  if (side) windows(k, t > 0 ? m.l : m.r, F, n, c, { step: 2.4, bath: 0 }); windows(k, m.b, F, n, c, { step: 2.3, bath: r(21) < 0.5 ? 0 : 1 });
  k.at(m.b); pipe(k, S - 0.15, 0, H); pipe(k, S - 0.28, 0, H, '#9a9a94'); if (r(22 + id) < 0.5) cooler(k, 0.1, F + 0.15); k.at(m.f); if (r(24 + id) < 0.6) heater(k, -t * S * 0.3, -m.D * 0.5, H);
  return m;
}
// the stair between two blocks: higher than the roof, lit through lattice, a door at its foot under a small slab, the water tanks on top
function stair(k, w, s0, s1, o0, o1, c, { H = k.H, F = k.F, id = 9, free = 1, tanks = 1, sides = false } = {}) {
  const m = mass(w, s0, s1, o0, o1, id), T = H + 0.95, W = m.L, back = { ...c, wall: c.stairWall }; shell(k, m, 0, T, back); k.at(m.f);
  flat(k, -W / 2 + 0.28, W / 2 - 0.28, 1.75, T - 0.35, 0.03, c.trim, 'jaali'); k.box(-W / 2 + 0.16, -W / 2 + 0.28, 1.68, T - 0.28, 0, 0.1, c.trim); k.box(W / 2 - 0.28, W / 2 - 0.16, 1.68, T - 0.28, 0, 0.1, c.trim);
  door(k, 0, 0.18, c, { two: W > 1.5, W: W > 1.5 ? 0.84 : 0.56 }); const e = Math.min(-o1 + free - 0.1, 0.8); k.box(-W / 2 + 0.05, W / 2 - 0.05, 1.46, 1.56, 0, Math.max(0.3, e), c.trim); way(k, 0, Math.min(1.1, W - 0.3), 0.18, 0.02, -o1 + free, c);
  k.at(m.b); flat(k, -W / 2 + 0.3, W / 2 - 0.3, 1.6, T - 0.4, 0.03, c.trim, 'jaali'); for (const q of sides ? [m.l, m.r] : []) { k.at(q); k.box(-q.h, q.h, 0, 0.18, 0, 0.06, c.base, 'ashlar'); for (let y = F; y < T - 0.5; y += F) k.box(-q.h, q.h, y - 0.06, y + 0.05, 0, 0.05, c.trim);
    for (let y = 0.62 * F; y < T - 0.6; y += F) { win(k, q.h * 0.35, y, 0.34, 0.6, c, { hood: 'slab', nx: 1, ny: 3 }); if (y > F) flat(k, -q.h * 0.6, -q.h * 0.1, y - 0.1, y + 0.7, 0.03, c.trim, 'jaali'); } pipe(k, -q.h + 0.15, 0, H); }
  k.at(m.f); k.cube(-W / 2 - 0.12, W / 2 + 0.12, T, T + 0.1, -m.D - 0.12, 0.12, c.trim); for (let i = 0; i < tanks; i++) tank(k, (i - (tanks - 1) / 2) * 0.8, -m.D * 0.5, T + 0.18, Math.min(0.34, W * 0.25));
}
// A staff house: one such block, with its stair at the end where the twin house stands
function house(k, r, c) {
  const { w, S, D } = whole(k, true), m = mass(w, -S, S, -D, 0), L = room(k, m.l), R = room(k, m.r), t = Math.abs(L - R) > 0.3 ? (L < R ? -1 : 1) : r(10) < 0.5 ? -1 : 1, W = 1.5, free = room(k, w), n = Math.max(2, Math.round(k.H / 1.75));
  unit(k, w, t > 0 ? -S : -S + W - 0.02, t > 0 ? S - W + 0.02 : S, -D, t, c, r, { free, n }); stair(k, w, t > 0 ? S - W : -S, t > 0 ? S : -S + W, -D + 0.5, -0.35, c, { free, F: k.H / n, sides: true });
}
// A pair of blocks of flats joined by an open stair: the mirror image of each other, the stair set back between them
function pair(k, r, c) {
  const { w, S, D } = whole(k, true), W = clamp(S * 0.26, 1.7, 2.3) / 2, free = room(k, w), n = Math.max(2, Math.round(k.H / 1.75));
  unit(k, w, -S, -W, -D, 1, c, r, { free, n, id: 1 }); unit(k, w, W, S, -D, -1, { ...c, floor: r(11) < 0.3 ? '#cdc3b2' : c.floor }, r, { free, n, id: 2 }); stair(k, w, -W - 0.02, W + 0.02, -D + 0.9, -0.8, c, { free, F: k.H / n, tanks: 2 });
}

// A professor's house in steps: a two-storey part, a lower wing with a terrace on it, and a deep veranda on posts in front
function stepped(k, r, c) {
  const { w, S, D } = whole(k), g = r(10) < 0.5 ? 1 : -1, span = (a, b) => (g > 0 ? [a, b] : [-b, -a]), F = Math.min(1.8, k.H / 2), H = 2 * F, cut = S * r(11, [0.05, 0.18, 0.3]), vd = clamp(D * 0.18, 1.3, 1.7), free = room(k, w), solid = r(12) < 0.5;
  const big = mass(w, ...span(-S, cut), -D, -vd, 1), low = mass(w, ...span(cut - 0.02, S), -D + clamp(D * 0.14, 0.7, 1.4), 0, 2), wing = { ...c, wall: r(13) < 0.4 ? c.accentWall : c.wall, floor: r(14) < 0.5 ? '#cfc6b6' : c.floor };
  const inner = g > 0 ? low.l : low.r, outer = g > 0 ? low.r : low.l, far = g > 0 ? big.l : big.r, near = g > 0 ? big.r : big.l;
  shell(k, big, 0, H, c); plinth(k, big, c, 0.2, [near]); shell(k, low, 0, F + 0.05, wing); plinth(k, low, c, 0.2); deck(k, low, F + 0.05, wing, { lip: 0.42 });
  if (c.tiled) pitched(k, big, H, clamp(Math.min(big.L, big.D) * 0.24, 0.8, 1.3), c, { e: 0.42 }); else deck(k, big, H, c, { lip: 0.34 });
  // the veranda: a slab on posts with a balcony on it
  const a = -big.L / 2 + 0.15, b = big.L / 2 - 0.05, e = vd - 0.1; k.at(big.f); k.box(a, b, 0, 0.2, 0, e, c.base, 'slabs'); k.box(a - 0.12, b, F - 0.16, F, 0, e + 0.15, c.trim); const n = Math.max(2, Math.round((b - a) / 1.7)), sp = (b - a) / n, dk = Math.floor(n / 2), ds = a + (dk + 0.5) * sp;
  for (let i = 0; i <= n; i++) { const s = clamp(a + i * sp, a + 0.1, b - 0.1); if (r(15) < 0.5) k.cube(s - 0.1, s + 0.1, 0.2, F - 0.16, e - 0.24, e - 0.04, c.trim); else k.cyl(s, e - 0.14, 0.2, F - 0.16, 0.11, 0.1, c.trim, 8); }
  for (let i = 0; i < n; i++) { const p = a + i * sp; if (i === dk) way(k, ds, sp - 0.3, 0.2, e + 0.02, free + vd, c); else if (solid) k.cube(p, p + sp, 0.2, 0.54, e - 0.2, e - 0.08, c.wall); else railing(k, p, p + sp, 0.2, e - 0.1, c, 0.4); }
  if (solid) k.cube(a - 0.12, b, F, F + 0.38, e + 0.06, e + 0.15, c.accent); else railing(k, a - 0.1, b, F, e + 0.12, c);
  k.cube(g > 0 ? a - 0.12 : b - 0.08, g > 0 ? a - 0.04 : b, F, F + 0.38, 0, e + 0.06, solid ? c.accent : c.trim);
  door(k, ds, 0.2, c, { two: true, W: 0.8, fan: true }); for (let i = 0; i < n; i++) if (i !== dk) win(k, a + (i + 0.5) * sp, 0.62, Math.min(0.95, sp - 0.5), 0.74, c, { hood: null }); for (let i = 0; i < n; i++) { const s = a + (i + 0.5) * sp; if (i === dk) { win(k, s, F + 0.04, 0.8, 1.2, c, { ny: 2, grille: false }); } else win(k, s, F + 0.55, Math.min(0.95, sp - 0.5), 0.72, c); }
  // the other walls
  k.at(low.f); const lw = low.L; win(k, 0, 0.58, Math.min(1.5, lw - 0.8), 0.78, c, { nx: 4 }); windows(k, outer, F, 1, c, { step: 2.6, bath: 1 }); windows(k, far, F, 2, c, { step: 2.5, bath: 1 }); windows(k, big.b, F, 2, c, { step: 2.4, bath: 1, skip: (s, f) => !f && Math.abs(s) < 0.6 }); k.at(big.b); door(k, 0, 0.2, c); windows(k, low.b, F, 1, c, { step: 2.4 });
  k.at(near); const nh = k.h; win(k, 0, F + 0.55, 0.9, 0.72, c); win(k, -nh * 0.6, F + 0.55, 0.6, 0.72, c); pipe(k, nh - 0.3, F + 0.1, H);
  // beams over a part of the terrace, and the water on the roof
  k.at(low.f); const y = F + 0.47; if (r(16) < 0.55) { for (const s of [-lw * 0.36, lw * 0.36]) for (const o of [-0.5, -2.4]) k.cube(s - 0.06, s + 0.06, F + 0.05, y + 0.85, o - 0.12, o, c.trim); for (const o of [-0.5, -2.4]) k.cube(-lw * 0.42, lw * 0.42, y + 0.85, y + 0.95, o - 0.12, o, c.trim); k.small(() => { for (let s = -lw * 0.4; s < lw * 0.41; s += 0.3) k.cube(s, s + 0.06, y + 0.95, y + 1.03, -2.7, -0.3, c.trim); }); } else heater(k, 0, -low.D * 0.45, F + 0.05);
  k.at(big.f); if (!c.tiled) { const ts = -g * big.L * 0.22, to = -big.D * 0.7; k.cube(ts - 0.85, ts + 0.85, H, H + 1.15, to - 0.75, to + 0.75, c.stairWall); k.cube(ts - 0.97, ts + 0.97, H + 1.15, H + 1.24, to - 0.87, to + 0.87, c.trim); tank(k, ts, to, H + 1.34); }
}

// A bigger block of flats: every floor a mix of plain windows and balconies, a stair in a tall strip of lattice, thin slabs along each floor.
// Its roof, with the stair rooms and tanks, is the ordinary flat one
function flats(k, r, c) {
  const F = k.F, n = k.floors, H = k.H, large = k.walls.reduce((a, w) => a + w.L, 0) * n > 110, solid = large || r(10) < 0.5, every = r(11, [2, 3]), far = k.walls.length > 12 ? 2.9 : 2.5; k.skin(c.kind, c.wall);
  k.around((w) => {
    const { mids, step } = k.bays(far); k.box(-w.h, w.h, 0, 0.2, 0, 0.06, c.base, 'ashlar'); if (w.L < 1.4) return;
    for (let f = 1; f < n; f++) k.box(-w.h, w.h, f * F - 0.06, f * F + 0.05, 0, 0.07, c.trim);
    const st = w.L > 8 ? Math.floor(mids.length / 2) : -1, way0 = k.isFront ? (st < 0 ? 0 : st) : -1, free = room(k, w);
    mids.forEach((s, i) => {
      if (i === st) { const e = clamp(free - 0.1, 0.06, 0.45); k.box(s - 0.9, s + 0.9, 0, H + 0.4, 0, e, c.stairWall); flat(k, s - 0.6, s + 0.6, 1.75, H - 0.15, e + 0.02, c.trim, 'jaali'); if (k.isFront) { door(k, s, 0.12, c, { o: e, two: true, W: 0.9 }); k.box(s - 1.1, s + 1.1, 1.46, 1.58, e, e + clamp(free - e - 0.1, 0.2, 0.9), c.trim); k.box(s - 0.8, s + 0.8, 0, 0.12, e, e + 0.5, c.step, 'slabs'); } return; }
      for (let f = 0; f < n; f++) { const y = f * F; if (i === way0 && !f) { door(k, s, 0.12, c, { two: true, W: 0.9 }); k.box(s - 0.9, s + 0.9, 1.34, 1.44, 0, 0.8, c.trim); continue; }
        if (f && i % every === (st < 0 ? 0 : 1) && free > 0.7 && w.L > 4) { flat(k, s - 0.95, s + 0.95, y + 0.05, y + F - 0.1, 0.015, c.accentWall); win(k, s - 0.3, y + 0.05, 0.6, 1.12, c, { o: 0.015, hood: null, ny: 2, grille: false }); balcony(k, s, y, 1.9, 0.6, c, solid); }
        else win(k, s, y + 0.3 * F, i % 3 === 2 ? 0.55 : 1, 0.44 * F, c, { hood: n * mids.length > 24 ? null : 'slab', grille: c.grille && !f && !large, sill: !large }); }
    });
    if (n * mids.length > 24) for (let f = 0; f < n; f++) k.box(-w.h, w.h, (f + 0.8) * F, (f + 0.8) * F + 0.06, 0, 0.3, c.trim);   // on long walls one sunshade runs over all windows
    pipe(k, -w.h + 0.2, 0, H);
  });
}

// An old range of laboratories or stores from the institute's first decades: stone or ochre walls, tall windows with pale borders, a long tiled roof,
// and along the front a veranda with a tiled lean-to roof on posts, or round arches with a shaded passage behind them
function range(k, r, c) {
  const square = k.b.poly.length === 4, n = k.H > 4.4 ? 2 : 1, rr = square ? whole(k, true) : null, m = square ? mass(rr.w, -rr.S, rr.S, -rr.D, 0) : null, rise = square ? clamp(rr.D * 0.24, 0.9, 1.9) : 0, H = square ? Math.max(1.9 * n, k.H - rise * 0.9) : k.H, F = H / n, front = square ? m.f : k.front, free = room(k, front);
  const walls = square ? four(m) : k.walls, arch = square && m.D > 4.2 && r(10) < 0.5, D1 = clamp(free - 0.3, 0, 1.35), lean = !arch && D1 > 0.75, py = 1.5;
  for (const w of walls) { k.at(w); if (w.L < 0.5) continue; const at = w === front, { mids, edges, step } = k.bays(2), mid = mids.length >> 1;
    if (at && arch) {   // the passage: a plate with round arches, its back wall 1 unit further in
      const q = Math.max(3, Math.round(w.L / 2)), st = w.L / q, rad = st / 2 - 0.24, top = Math.min(1.62, F - 0.3) - rad; pierced(k, w, 0, F, [{ a: -w.h + 0.16, b: w.h - 0.16, lo: 0.16, hi: F - 0.04, d: 1, back: mix(c.wall, '#5a5045', 0.42) }], c); k.at(w);
      const holes = Array.from({ length: q }, (_, i) => { const s = -w.h + (i + 0.5) * st; return [[s + rad, 0.17], ...Array.from({ length: 9 }, (_, j) => [s + Math.cos(j / 8 * Math.PI) * rad, top + Math.sin(j / 8 * Math.PI) * rad]), [s - rad, 0.17]]; });
      k.plate([[-w.h + 0.02, 0.16], [w.h - 0.02, 0.16], [w.h - 0.02, F - 0.02], [-w.h + 0.02, F - 0.02]], -0.18, 0.05, c.wall, c.kind, holes); k.box(-w.h, w.h, F - 0.02, F + 0.08, 0, 0.12, c.trim); k.box(-w.h, w.h, 0, 0.17, 0, 0.3, c.base, 'slabs');
      for (let i = 0; i < q; i++) { const s = -w.h + (i + 0.5) * st, at2 = (j, R) => [s + Math.cos(j / 8 * Math.PI) * R, top + Math.sin(j / 8 * Math.PI) * R, 0.065], R = rad + 0.13; for (let j = 0; j < 8; j++) k.face([at2(j, rad), at2(j, R), at2(j + 1, R), at2(j + 1, rad)], [0, 0, 1], c.trim); k.small(() => { for (const d of [-1, 1]) k.box(s + d * (rad + 0.065) - 0.1, s + d * (rad + 0.065) + 0.1, top - 0.1, top, 0.05, 0.11, c.trim); }); }
      for (let i = 0; i < q; i++) { const s = -w.h + (i + 0.5) * st; if (i === q >> 1 || (q > 7 && i % 4 === 1)) door(k, s, 0.17, c, { o: -1, two: true, W: 0.8, fan: true }); else win(k, s, 0.62, 0.7, 0.86, c, { o: -1, hood: null, ny: 2 }); }
    } else { flat(k, -w.h, w.h, 0, F, 0, c.wall, c.kind); k.box(-w.h, w.h, 0, 0.3, 0, 0.08, c.base, 'ashlar'); }
    if (n > 1) { flat(k, -w.h, w.h, F, H, 0, c.wall, c.kind); k.box(-w.h, w.h, F - 0.07, F + 0.06, 0, 0.06, c.trim); }
    if (w.L > 1.3) mids.forEach((s, i) => { for (let f = at && arch ? 1 : 0; f < n; f++) { const y = f * F, W = Math.min(0.72, step - 0.6), hh = Math.min(1.2, F * 0.58); if (!f && ((at && (i === mid || (mids.length > 7 && i % 4 === 1))) || (w === (square ? m.b : null) && i === 1))) { door(k, s, 0.2, c, { two: true, W: 0.8, fan: true }); continue; }
      flat(k, s - W / 2 - 0.17, s + W / 2 + 0.17, y + 0.5, y + 0.7 + hh, 0.012, c.trim); win(k, s, y + 0.62, W, hh - 0.06, c, { hood: null, ny: 2 }); k.small(() => k.box(s - W / 2 - 0.2, s + W / 2 + 0.2, y + 0.62 + hh, y + 0.76 + hh, 0, lean && at && !f ? 0.04 : 0.12, c.trim)); } });
    if (w.L > 5 && c.kind !== 'plaster') k.small(() => { for (const s of [edges[0] + 0.14, edges[edges.length - 1] - 0.14]) k.box(s - 0.14, s + 0.14, 0.3, H, 0, 0.04, c.trim, 'ashlar'); }); pipe(k, -w.h + 0.4, 0, H, '#8a6a58'); }
  if (square) { const gable = r(11) < 0.45; pitched(k, m, H, rise, c, { gable, e: 0.45 }); if (gable) for (const w of m.L >= m.D ? [m.l, m.r] : [m.f, m.b]) { k.at(w); flat(k, -0.42, 0.42, H + 0.12, H + 0.12 + rise * 0.42, 0.02, c.trim, 'jaali'); } }
  if (lean) { k.at(front); const S = front.h - 0.1, q = Math.max(2, Math.round(2 * S / 1.9)), Y = Math.min(F + 0.1, 2.05); k.prism(-S, S, [[0, Y], [D1 + 0.15, py + 0.08], [D1 + 0.15, py], [0, Y - 0.1]], c.tile, 'tiles'); k.box(-S, S, 0, 0.16, 0, D1 + 0.05, c.base, 'slabs'); k.box(-S, S, py - 0.1, py, D1 - 0.16, D1 - 0.04, c.door);
    for (let i = 0; i <= q; i++) { const s = clamp(-S + 2 * S * i / q, -S + 0.07, S - 0.07); k.cube(s - 0.06, s + 0.06, 0.16, py - 0.1, D1 - 0.16, D1 - 0.04, c.door); } k.small(() => { for (let i = 0; i < q; i++) if (i !== q >> 1) railing(k, -S + 2 * S * i / q, -S + 2 * S * (i + 1) / q, 0.16, D1 - 0.08, c, 0.38); }); }
}

// A small laboratory of the 1970s: flat roof, bands of steel windows between upright fins or under one long slab, a double door under a canopy,
// pipes and ducts on the outside
function lab(k, r, c) {
  const n = Math.max(1, Math.round(k.H / 1.75)), F = k.H / n, H = k.H, fins = r(10) < 0.5, g = r(11) < 0.5 ? 1 : -1; k.skin(c.kind, c.wall); let side = 0;
  k.around((w) => {
    k.box(-w.h, w.h, 0, 0.26, 0, 0.07, c.base, 'ashlar'); if (w.L < 1.3) return; const { mids, edges, step } = k.bays(fins ? 1.9 : 2.6), free = room(k, w), o = clamp(free - 0.1, 0.08, 0.3), in0 = k.isFront ? (mids.length >> 1) : -1;
    for (let f = 0; f < n; f++) { const y = f * F; if (!fins) k.box(-w.h, w.h, y + 0.8 * F, y + 0.8 * F + 0.08, 0, o + 0.1, c.trim);
      mids.forEach((s, i) => { if (!f && i === in0) { door(k, s, 0.12, c, { two: true, W: 0.9, fan: true }); return; } win(k, s, y + 0.36 * F, step - (fins ? 0.5 : 0.35), 0.4 * F, c, { hood: null, nx: fins ? 3 : 4, ny: 2, grille: c.grille && !f && k.isFront }); flat(k, s - step / 2 + 0.2, s + step / 2 - 0.2, y + 0.14 * F, y + 0.32 * F, 0.02, c.accentWall); }); }
    if (fins) for (const s of edges) k.post(s, 0.16, 0.2, H - 0.3, o, c.trim);
    if (k.isFront) { const s = mids[in0], e = clamp(free - 0.15, 0.4, 1.2); k.box(s - 1, s + 1, 1.62, 1.76, 0, e, c.trim); k.box(s - 0.95, s + 0.95, 0, 0.12, 0, e, c.step, 'slabs'); if (e > 0.9) for (const d of [-0.85, 0.85]) k.cube(s + d - 0.06, s + d + 0.06, 0.12, 1.62, e - 0.2, e - 0.08, c.trim); return; }
    if (side++ === 0) {   // a sheet-metal duct from a fume hood goes up this wall and over the roof
      const s = g * Math.min(w.h - 0.3, edges[1] === undefined ? 0 : Math.abs(edges[1])); k.box(s - 0.13, s + 0.13, F * 0.5, H + 0.85, 0.3, 0.56, '#b3b7b4'); k.small(() => { k.box(s - 0.13, s + 0.13, F * 0.5, F * 0.5 + 0.26, 0.05, 0.3, '#b3b7b4'); for (let y = F * 0.5 + 0.6; y < H + 0.8; y += 0.6) k.box(s - 0.15, s + 0.15, y, y + 0.03, 0.28, 0.58, '#8f9491'); k.cyl(s, 0.43, H + 0.85, H + 1.05, 0.2, 0.06, '#9ba09d', 8); }); }
    else if (side === 2) { cooler(k, edges[1] || 0, 0.3); cooler(k, (edges[1] || 0) + 0.02, F * 0.86); k.small(() => k.box(-w.h + 0.1, w.h - 0.1, F * 0.93, F * 0.93 + 0.06, 0.08, 0.16, '#a8a59b')); }
    pipe(k, w.h - 0.12, 0, H);
  });
}

// A gate lodge or watchman's post: one room with windows on three sides and a counter, under a slab that is much bigger than the room
function lodge(k, r, c) {
  const { w, S, D } = whole(k), g = r(10) < 0.5 ? 1 : -1, free = room(k, w), p = clamp(2 * S * 0.34, 0.9, 1.8), m = g > 0 ? mass(w, -S, S - p, -D, 0) : mass(w, -S + p, S, -D, 0), H = 1.5, e = clamp(free, 0.15, 0.45);
  shell(k, m, 0, H, c); plinth(k, m, c, 0.16); k.at(w); k.cube(-S - 0.25, S + 0.25, H, H + 0.16, -D - 0.25, e, c.trim); k.cube(-S + 0.1, S - 0.1, H + 0.16, H + 0.24, -D + 0.1, -0.1, c.floor); const x = g * (S - 0.12);   // the open part: floor, two posts, a bench
  k.cube(Math.min(g * (S - p), g * S), Math.max(g * (S - p), g * S), 0, 0.12, -D, 0, c.step, 'slabs'); for (const o of [-0.1, -D + 0.3]) k.cube(x - 0.08, x + 0.08, 0.12, H, o - 0.16, o, c.trim); k.cube(x - g * 0.1 - 0.16, x - g * 0.1 + 0.16, 0.34, 0.4, -D + 0.5, -0.4, '#8d6a4c');
  for (const q of four(m)) { k.at(q); k.box(-q.h, q.h, 0.52, 0.62, 0, 0.05, c.accent); } k.at(m.f); win(k, 0, 0.66, clamp(m.L - 0.6, 0.5, 1.8), 0.62, c, { hood: null, nx: 4, grille: false }); k.box(-m.L / 2 + 0.15, m.L / 2 - 0.15, 0.56, 0.62, 0.05, 0.24, c.trim);
  const inner = g > 0 ? m.r : m.l, outer = g > 0 ? m.l : m.r; k.at(inner); door(k, 0, 0.16, c); k.at(outer); win(k, 0, 0.66, clamp(outer.L - 0.9, 0.5, 1.2), 0.62, c, { hood: null }); windows(k, m.b, H, 1, c, { step: 2.4, W: 0.5, lo: 0.5, hi: 0.8, hood: null });
}

// The very large new building at the north end, still being finished when the newest aerial picture was taken: long curved wings on several levels,
// pale concrete with ochre panels and bands of windows
function complex(k, r, c) {
  const F = k.F, n = k.floors, H = k.H; k.skin('plaster', c.wall);
  k.around((w) => {
    k.box(-w.h, w.h, 0, 0.3, 0, 0.08, c.base, 'slabs'); for (let f = 1; f < n; f++) k.box(-w.h, w.h, f * F - 0.14, f * F + 0.08, 0, w.L > 6 ? 0.34 : 0.12, c.trim); if (w.L < 2) return;
    const { mids, edges, step } = k.bays(w.L > 14 ? 4.2 : 3.4); for (let f = 0; f < n; f++) for (const s of mids) { const y = f * F; if (!f && k.isFront && s === mids[mids.length >> 1]) { k.window(s, 0.1, step - 0.6, 1.1, { frame: '#5b6063', nx: 4, glass: '#3b4a52' }); k.box(s - step / 2, s + step / 2, 1.24, 1.36, 0, 1.2, c.trim); continue; } win(k, s, y + 0.34 * F, step - 0.3, 0.46 * F, { ...c, frame: '#6a6e70' }, { hood: null, nx: 4, grille: false, sill: false }); }
    if (w.L > 6) for (const s of edges) k.post(s, 0.5, 0.3, H - 0.2, 0.1, c.accent);
  });
}

// ---------------------------------------------------------------- which building is what
const size = (P) => {   // longer side, shorter side and area of an outline
  let A = 0, best = null; P.forEach(([x, z], i) => { const [p, q] = P[(i + 1) % P.length]; A += x * q - p * z; const L = Math.hypot(p - x, q - z); if (L < 0.01) return; const u = [(p - x) / L, (q - z) / L], s = P.map((t) => t[0] * u[0] + t[1] * u[1]), o = P.map((t) => t[1] * u[0] - t[0] * u[1]), a = Math.max(...s) - Math.min(...s), b = Math.max(...o) - Math.min(...o); if (!best || a * b < best[0]) best = [a * b, Math.max(a, b), Math.min(a, b)]; });
  return { A: Math.abs(A / 2), long: best[1], short: best[2] }; };
const toWall = ([x, z]) => Math.min(...BOUNDARY.map((a, i) => { const b = BOUNDARY[(i + 1) % BOUNDARY.length], dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a[0] - t * dx, z - a[1] - t * dz); }));   // how far a spot is from the campus wall
const reddish = (hex) => { if (!hex) return false; const [R, G, B] = rgb(hex); return R - B > 34 && R - G > 22; }, bluish = (hex) => { if (!hex) return false; const [R, , B] = rgb(hex); return B >= R - 3; };
// these were looked up one by one on the aerial pictures
const SEEN = { '(sat) -372,179': 'flats', '(sat) -267,-623': 'flats', '124,-89': 'bungalow', '389,9': 'bungalow', '448,180': 'stepped', '793,442': 'shed', '823,507': 'shed', '(sat) 793,195': 'shed',
  '(sat) 479,-491': 'shed', '(sat) -138,-200': 'shed', '(sat) 123,-778': 'garage', '(sat) 80,-784': 'shed', '(sat) 116,-866': 'shed', '(sat) -104,-835': 'shed', '(sat) -278,-790': 'garage' };
function typeOf(b, r) {
  const { A, long, short } = size(b.poly), slim = long / short, red = reddish(b.roof), [x, z] = b.poly[0], site = x > -110 && x < 45 && z < -560;   // site: round the big new building, where sheds stand
  if (A > 2000) return 'complex'; if (b.poly.length > 4) return b.key === 'bldg 90,-25' ? 'range' : 'flats'; const own = SEEN[b.key.replace('bldg ', '')]; if (own) return own;
  if (b.style === 'cream') return A > 60 && slim < 1.35 ? 'stepped' : long > 11.5 ? 'pair' : long > 7.95 && short > 4.1 ? 'house' : 'bungalow';
  if (short < 3.3 && slim > 2.5) return 'garage'; if (A < 46 && toWall(b.poly[0]) < 9 && !red) return 'lodge'; if (A < 25) return 'hut';
  if (site || bluish(b.roof) || A > 400) return b.h < 2 ? 'hut' : 'shed'; if (b.h < 2) return 'bungalow'; if (b.h > 3.9) return red || slim > 1.8 ? 'range' : 'lab';
  return red ? 'bungalow' : A < 45 ? 'bungalow' : r(30) < 0.35 ? 'shed' : 'lab';
}
const CREAM = ['#e9dfc8', '#e4d2a6', '#ebe5d8', '#e2cfa4', '#ead9bd', '#d8d6c6', '#e6dfd2', '#dcc3a0', '#e7d4ae'], GREY = ['#dcd4c4', '#d2cec3', '#e1d8c2', '#d9c9a6', '#cccabf', '#e2d2b0'], OCHRE = ['#dcc9a0', '#d8c6a4', '#e0cfab'];
function paint(b, type, r) {
  const red = reddish(b.roof), stone = type === 'range' && r(1) < 0.65, wall = stone ? r(2, ['#aaa295', '#b1a694', '#a59f95', '#b5aa97']) : type === 'flats' ? r(2, ['#ebe7dc', '#e6dfcf', '#e9e3d4']) : type === 'complex' ? '#e9e5da' : r(2, b.style === 'cream' ? CREAM : type === 'range' ? OCHRE : GREY), trim = stone ? r(3, ['#e3dac6', '#ddd3bd']) : r(3, ['#f0eadc', '#ece4d2', '#f1ede3', '#e9e1cf']);
  const accent = type === 'complex' ? '#b98c5f' : r(4, ['#c9b591', '#b98a6c', '#a9ad97', '#bda07c', '#b0a894', '#a9765f']), sheet = b.key === 'bldg 793,442' ? '#8fb09c' : bluish(b.roof) ? mix(b.roof, '#93a0aa', 0.5) : r(5, ['#a3aaa9', '#9aa59f', '#aba79c', '#98a4ac']);
  return { wall, trim, accent, kind: stone ? r(6, ['rubble', 'rubble', 'ashlar']) : 'plaster', base: r(7, ['#a19889', '#989083', '#a6947f']), step: '#b5ab9b', frame: stone ? r(8, ['#6f5340', '#5c6f5f', '#e7dfcd']) : r(8, ['#ece5d6', '#ece5d6', '#7a5c46', '#5f7464', '#8b8f8d', '#d9d2c2']), door: r(9, ['#5b7360', '#6e4f3a', '#5d4434', '#5d737c', '#7d5d44', '#6b4438']),
    hood: r(31, ['slab', 'slab', 'slope']), hoodColor: r(32) < 0.5 ? trim : '#a9684f', rail: r(33, ['#5a5752', '#59685d', '#6d5a4b']), grille: r(34) < 0.6, cap: r(35, ['#d5c7b0', '#a9614a', '#cdbfa9']), shutter: r(36, ['#7f8f92', '#6f8577', '#8d7f6c', '#7d8896', '#88725f']), sheet, roofSheet: mix(sheet, '#b9bdb8', 0.25), big: ['pair', 'stepped', 'flats', 'house'].includes(type), tiled: type === 'range' || (type === 'bungalow' && (red || (b.style === 'cream' && r(37) < 0.45))) || (type === 'stepped' && red && r(37) < 0.7),
    tile: mix(red ? b.roof : '#a3604a', '#a2563f', 0.55), floor: red ? mix(b.roof, '#ad6852', 0.6) : b.style === 'cream' && r(38) < 0.35 ? '#ad6c56' : mix(b.roof || '#c8bfae', '#cbc2b2', 0.55), accentWall: mix(wall, accent, 0.45), stairWall: r(39) < 0.4 ? mix(wall, accent, 0.6) : mix(wall, trim, 0.5), bay: r(40) < 0.3 ? mix(wall, accent, 0.5) : r(40) < 0.45 ? '#b3ab9d' : wall, bayKind: r(40) >= 0.3 && r(40) < 0.45 ? 'ashlar' : 'plaster' };
}
const BUILD = { hut, garage, shed, bungalow, house, pair, stepped, flats, range, lab, lodge, complex }, ORDINARY_ROOF = new Set(['flats', 'lab', 'complex']);   // the last ones keep the plain flat roof with its stair room and tanks
export const TYPES = {};   // key -> type, for checking
export const DESIGNS_L = {};
for (const b of buildings) {
  if (b.label || b.kind === 'construction') continue; const r = dice(b.key), type = typeOf(b, r), c = paint(b, type, r), bare = !ORDINARY_ROOF.has(type) && b.poly.length === 4; TYPES[b.key] = type;
  DESIGNS_L[b.key] = { bare, build: (k) => BUILD[type](k, r, c), roof: c.tiled ? ['tile', 1, c.tile] : type === 'shed' || type === 'garage' ? ['flat', 0, c.roofSheet] : ['flat', 0, c.floor] };
}
