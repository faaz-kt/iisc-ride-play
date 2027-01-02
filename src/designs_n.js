// C and D Mess and the New Girls Hostel, from real photos and frames of campus videos. The parts (k.box, k.prism, k.window...) are explained in
// src/design.js. Sizes are in units of 2 m: s along the wall from its middle, y up, o out of the wall.

// ---------------------------------------------------------------- small helpers of this file
// a wall of our own between two spots on the map, a = its left end and b = its right end as you stand facing it. All parts of the kit then work on it
const packed = (x, y, z, look) => { const q = (v) => Math.round(v * 127) & 255; return q(x) | q(y) << 8 | q(z) << 16 | (look & 255) << 24; };
function own(k, a, b, i = 50) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-r[1], r[0]], look = Math.round(Math.atan2(n[0], n[1]) / Math.PI * 120), way = (s, y, o) => packed(r[0] * s + n[0] * o, y, r[1] * s + n[1] * o, look);
  return k.at({ i, L, h: L / 2, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n, r, look, left: 0, right: 0, N: { front: way(0, 0, 1), back: way(0, 0, -1), up: way(0, 1, 0), down: way(0, -1, 0), left: way(-1, 0, 0), right: way(1, 0, 0) } });
}
const onMap = (k) => own(k, [-1, 0], [1, 0], 49);   // s and o are now simply the map's x and z
const spot = (w, s, o) => [w.m[0] + w.r[0] * s + w.n[0] * o, w.m[1] + w.r[1] * s + w.n[1] * o];   // from a wall's s, o to the map
const pane = (k, s0, s1, y0, y1, o, color, kind, room) => k.face([[s0, y0, o], [s1, y0, o], [s1, y1, o], [s0, y1, o]], [0, 0, 1], color, kind, room);   // a flat rectangle facing out
const glass = (k, s0, s1, y0, y1, o, color = '#39423f') => pane(k, s0, s1, y0, y1, o, color, 'glass', k.room((s0 + s1) / 2, (y0 + y1) / 2));
const rect = (s0, s1, y0, y1) => [[s0, y0], [s1, y0], [s1, y1], [s0, y1]];
const ring = (s, y, r, n = 20) => Array.from({ length: n }, (_, i) => [s + Math.cos(i / n * 6.2832) * r, y + Math.sin(i / n * 6.2832) * r]);
const flat = (k, poly, y, color, kind) => { onMap(k); k.face(poly.map(([x, z]) => [x, y, z]), [0, 1, 0], color, kind); };   // a level floor or roof, corners on the map
// rows of solar panels on a roof, tilted to the south. Corners on the map
function solar(k, x0, x1, z0, z1, y, step = 1.15) {
  onMap(k); for (let z = z0; z + 0.8 <= z1; z += step) { k.face([[x0, y + 0.16, z + 0.8], [x1, y + 0.16, z + 0.8], [x1, y + 0.42, z], [x0, y + 0.42, z]], [0, 1, 0.33], '#35425c', 'slabs'); k.face([[x0, y + 0.15, z + 0.8], [x1, y + 0.15, z + 0.8], [x1, y + 0.41, z], [x0, y + 0.41, z]], [0, -1, -0.33], '#a9adb0');
    k.small(() => { for (let x = x0 + 0.3; x < x1; x += 1.5) k.cube(x, x + 0.04, y, y + 0.38, z + 0.06, z + 0.1, '#a9adb0'); }); }
}
const tank = (k, x, z, y, color = '#2c2e2f', r = 0.34) => { onMap(k); k.cyl(x, z, y, y + 0.62, r, r, color, 10); k.cyl(x, z, y + 0.62, y + 0.72, r * 0.8, r * 0.3, color, 10); };
// a wheel standing at [s, y, o]; a = the way the cycle points (0 = along the wall)
const disc = (k, s, y, o, r, a, color, n = 10) => { const c = Math.cos(a), d = Math.sin(a), was = k.raw; k.raw = true; for (const q of [1, -1]) k.face(Array.from({ length: n }, (_, i) => { const t = i / n * 6.2832; return [s + Math.cos(t) * r * c - d * 0.03 * q, y + Math.sin(t) * r, o + Math.cos(t) * r * d + c * 0.03 * q]; }), [-d * q, 0, c * q], color); k.raw = was; };
// a parked motorbike (1 unit = 2 m, so it is about 1 long)
function moto(k, s, o, a, color) {
  const c = Math.cos(a), d = Math.sin(a), p = (u, y) => [s + u * c, y, o + u * d];
  for (const u of [-0.33, 0.33]) { disc(k, s + u * c, 0.17, o + u * d, 0.16, a, '#232425'); disc(k, s + u * c, 0.17, o + u * d, 0.07, a, '#8f9496', 6); }
  k.bar(p(-0.14, 0.24), p(0.14, 0.24), 0.13, 0.17, '#3a3c3e'); k.bar(p(-0.05, 0.42), p(0.2, 0.44), 0.13, 0.12, color); k.bar(p(-0.42, 0.42), p(-0.05, 0.4), 0.12, 0.05, '#1f2021'); k.bar(p(-0.46, 0.34), p(-0.2, 0.33), 0.1, 0.08, color);
  k.bar(p(0.33, 0.17), p(0.2, 0.56), 0.04, 0.04, '#a7abad'); k.bar([s + 0.2 * c - d * 0.17, 0.57, o + 0.2 * d + c * 0.17], [s + 0.2 * c + d * 0.17, 0.57, o + 0.2 * d - c * 0.17], 0.03, 0.03, '#2b2c2d');
}
// a parked bicycle
function cycle(k, s, o, a, color) {
  const c = Math.cos(a), d = Math.sin(a), p = (u, y) => [s + u * c, y, o + u * d];
  for (const u of [-0.25, 0.25]) for (let i = 0; i < 10; i++) { const t = i * 0.62832, v = t + 0.62832; k.bar(p(u + Math.cos(t) * 0.165, 0.175 + Math.sin(t) * 0.165), p(u + Math.cos(v) * 0.165, 0.175 + Math.sin(v) * 0.165), 0.022, 0.018, '#242526'); }
  for (const [u, y, v, z, w, q] of [[-0.25, 0.175, -0.03, 0.17, 0.018, color], [-0.25, 0.175, -0.1, 0.4, 0.018, color], [-0.03, 0.17, -0.11, 0.46, 0.022, color], [-0.1, 0.4, 0.17, 0.42, 0.028, color], [-0.03, 0.17, 0.18, 0.36, 0.028, color], [0.25, 0.175, 0.16, 0.52, 0.022, color], [-0.17, 0.48, -0.03, 0.48, 0.05, '#222']]) k.bar(p(u, y), p(v, z), w, w, q);
  k.bar([s + 0.16 * c - d * 0.14, 0.53, o + 0.16 * d + c * 0.14], [s + 0.16 * c + d * 0.14, 0.53, o + 0.16 * d - c * 0.14], 0.02, 0.02, '#333'); k.bar(p(-0.38, 0.38), p(-0.12, 0.38), 0.07, 0.015, '#333');
}

// ---------------------------------------------------------------- the hostel's walls
// Measured from the evening photo: a floor is 3 m. Grey stone tiles up to the third floor, warm yellow above
const F = 1.45, fy = (f) => f * F + 0.15, D = 0.62, STONE = 4.55, YELLOW = '#ecd093', GREY = '#a6a8a5', CREAM = '#efe3c4', BACK = '#dcbd8b', REVEAL = '#dda64c', LIP = 0.36;
const LINTEL = ['#6f9cc6', '#e5b93c', '#cf8a63'];   // the painted edge over the balconies: blue on the ground floor, then yellow, then clay red
const twoTone = (k, s0, s1, y0, y1, o0, o1, line = STONE, top = YELLOW) => { if (y0 < line) k.box(s0, s1, y0, Math.min(y1, line), o0, o1, GREY, 'slabs'); if (y1 > line) k.box(s0, s1, Math.max(y0, line), y1, o0, o1, top); };
// one side of the hostel from spot a to spot b: pieces from left to right, [kind, width, floors, options]. Kinds:
//   B balconies (n = how many side by side), P plain wall with small square windows, S stair tower, O open dark landing, X deep slot
function side(k, a, b, pieces, id) {
  const w = own(k, a, b, id).w, sum = pieces.reduce((t, p) => t + p[1], 0); let s0 = -w.h;
  for (const [kind, width, top, q = {}] of pieces) {
    k.at(w); const s1 = s0 + width * w.L / sum, roof = fy(top), out = q.out || 0, lip = q.lip === undefined ? LIP : q.lip, from = q.from || 0, line = q.stone === undefined ? STONE : q.stone, W = s1 - s0;
    if (kind === 'B') {
      const n = q.n || 1, step = W / n, half = q.pier || 0.3, y0 = from ? fy(from) - 0.42 : 0, long = q.long || 99;
      pane(k, s0, s1, y0, roof, -D, BACK);
      for (let f = from; f <= top; f++) { const lo = f ? fy(f) - 0.42 : 0, hi = f === top ? roof : fy(f) + (f >= long ? 0.5 : 0.06), stone = hi < line + 0.3; k.box(s0, s1, lo, hi, -D, 0, stone ? GREY : YELLOW, stone ? 'slabs' : 'plaster'); }
      for (let i = 0; i <= n; i++) { const c = s0 + i * step, l = i ? c - half : c, r = i < n ? c + half : c; twoTone(k, l, r, y0, roof, -D, 0.012, line); }
      for (let i = 0; i < n; i++) {
        const l = s0 + i * step + half, r = s0 + (i + 1) * step - half, m = (l + r) / 2, wide = r - l, t = wide / 2.25;
        // warm yellow inner sides of the lower openings
        const yl = Math.max(y0, 0.2), yh = Math.min(line, roof); if (yh > yl) { k.face([[l + 0.006, yl, -D], [l + 0.006, yl, 0], [l + 0.006, yh, 0], [l + 0.006, yh, -D]], [1, 0, 0], REVEAL); k.face([[r - 0.006, yl, -D], [r - 0.006, yl, 0], [r - 0.006, yh, 0], [r - 0.006, yh, -D]], [-1, 0, 0], REVEAL); }
        for (let f = from; f < top; f++) { const y = fy(f) + 0.06, h = F - 0.48, v = (i * 2 + f + (id || 0)) % 3, o = -D + 0.02;
          if (f >= long) continue;
          if (f < 3) pane(k, l, r, y + h - 0.01, y + h + 0.07, 0.016, LINTEL[f]);
          // the rooms behind: a dark strip at the top, windows and a pale door
          pane(k, l + 0.12, r - 0.12, y + h - 0.13, y + h - 0.03, o, '#4a3f38');
          const at = v === 0 ? [-0.78, -0.22, 0.34, 0.86] : v === 1 ? [0.78, 0.2, -0.36, -0.86] : [-0.6, 0.62, 0.02, 1.0];
          glass(k, m + (at[0] - 0.22) * t, m + (at[0] + 0.22) * t, y + 0.3, y + h - 0.19, o); glass(k, m + (at[1] - 0.22) * t, m + (at[1] + 0.22) * t, y + 0.3, y + h - 0.19, o);
          pane(k, m + (at[2] - 0.17) * t, m + (at[2] + 0.17) * t, y, y + h - 0.19, o, f % 2 ? '#7c5a44' : '#eadfc6'); if (wide > 1.8) pane(k, m + (at[3] - 0.1) * t, m + (at[3] + 0.1) * t, y + 0.3, y + h - 0.19, o, '#6b5344');
          pane(k, m - 0.06, m + 0.06, y, y + 0.46, -0.02, CREAM);   // the short pale post in the middle of the rail
          k.small(() => { for (const e of [at[0], at[1]]) pane(k, m + e * t - 0.015, m + e * t + 0.015, y + 0.3, y + h - 0.19, o + 0.02, '#d9d2c2');
            if (f < 5) for (let s = l + 0.07; s < r - 0.03; s += 0.13) if (Math.abs(s - m) > 0.08) pane(k, s, s + 0.016, y, y + 0.44, -0.04, '#6a5148');
            if ((i * 5 + f * 3 + (id || 0)) % 7 === 2) { pane(k, l + 0.25, l + 0.6, y + 0.1, y + 0.47, -0.012, '#e8e6df'); pane(k, l + 0.66, l + 0.9, y + 0.16, y + 0.47, -0.012, '#6f93b8'); } });
        }
        // the narrow windows in the piers
        if (half > 0.24) for (let f = from; f < Math.min(top, long); f++) for (const c of i ? [l - half * 0.55] : [l - half * 0.55, ...(n > 1 ? [] : [r + half * 0.55])]) { pane(k, c - 0.1, c + 0.1, fy(f) + 0.3, fy(f) + 0.86, 0.022, f < 3 ? REVEAL : '#c98f55'); glass(k, c - 0.03, c + 0.085, fy(f) + 0.32, fy(f) + 0.83, 0.034, '#3b3430'); }
      }
      // above the balconies: long open galleries with a closed parapet, a round window in the wall behind, one small shutter
      if (long < top) { const m = (s0 + s1) / 2, y = fy(top - 1); k.face(ring(m - 0.1, y + 0.72, 0.2).map(([s, t]) => [s, t, -D + 0.02]), [0, 0, 1], '#26292a'); for (let f = long; f < top; f++) pane(k, s1 - half - 0.5, s1 - half - 0.18, fy(f) + 0.55, fy(f) + 0.88, -D + 0.02, '#b8643a'); }
      k.small(() => { for (let f = from; f < Math.min(top, long); f++) { const y = fy(f) + 0.06; for (let i = 0; i < n; i++) { const l = s0 + i * step + half, r = s0 + (i + 1) * step - half; k.box(l, r, y + 0.44, y + 0.475, -0.06, -0.025, '#6a5148'); k.box(l, r, y + 0.05, y + 0.07, -0.055, -0.03, '#6a5148'); if (f >= 5) k.box(l, r, y + 0.24, y + 0.26, -0.055, -0.03, '#6a5148'); } } });
    } else if (kind === 'P' || kind === 'S') {
      twoTone(k, s0, s1, from ? fy(from) - 0.42 : 0, roof, -D, out, line);
      if (kind === 'P') for (const e of q.win || [0.5]) for (let f = q.win0 === undefined ? from : q.win0; f < top; f++) { const c = s0 + e * W, g = q.size || 0.19; pane(k, c - g - 0.03, c + g + 0.03, fy(f) + 0.42, fy(f) + 0.88, out + 0.014, '#d5c39c'); glass(k, c - g, c + g, fy(f) + 0.45, fy(f) + 0.85, out + 0.028); if (q.hood) k.box(c - g - 0.08, c + g + 0.08, fy(f) + 0.9, fy(f) + 0.95, out, out + 0.16, f < 3 ? LINTEL[f] : YELLOW); }
      else { const m = s0 + W * 0.55, g = 0.27;   // two flat piers stand forward, tall windows one over the other between them
        for (const [p0, p1] of [[s0 + 0.12, m - g], [m + g, s1 - 0.12]]) twoTone(k, p0, p1, 0, fy(top - 1) + 0.25, out, out + 0.2, line + 0.45);
        twoTone(k, s0, s1, fy(top - 1) + 0.25, roof, out, out + 0.2, line);
        for (let f = 0; f < top - 1; f++) { pane(k, m - g, m + g, fy(f) + 0.02, fy(f) + 0.28, out + 0.012, f < 3 ? '#e3c48b' : '#f0d79d'); glass(k, m - g + 0.03, m + g - 0.03, fy(f) + 0.32, fy(f) + 1.2, out + 0.016); k.small(() => pane(k, m - 0.015, m + 0.015, fy(f) + 0.32, fy(f) + 1.2, out + 0.03, '#d9d2c2')); }
        pane(k, m - 0.2, m + 0.2, fy(top - 1) + 0.5, fy(top - 1) + 0.9, out + 0.214, REVEAL); glass(k, m - 0.16, m + 0.2, fy(top - 1) + 0.5, fy(top - 1) + 0.86, out + 0.226, '#3b3430'); }
    } else if (kind === 'O') {   // big dark openings, floor above floor: an open landing
      pane(k, s0, s1, 0, roof, -D, '#59493b'); for (let f = 0; f <= top; f++) { const lo = f ? fy(f) - 0.42 : 0, hi = f === top ? roof : fy(f) + 0.06, st = hi < line + 0.3; k.box(s0, s1, lo, hi, -D, 0, st ? GREY : YELLOW, st ? 'slabs' : 'plaster'); }
      for (const [l, r] of [[s0, s0 + 0.14], [s1 - 0.14, s1]]) twoTone(k, l, r, 0, roof, -D, 0.012, line);
      k.small(() => { for (let f = 0; f < top; f++) for (const y of [0.2, 0.36, 0.5]) k.box(s0 + 0.14, s1 - 0.14, fy(f) + y, fy(f) + y + 0.025, -0.07, -0.04, '#6a5148'); });
    } else { pane(k, s0, s1, 0, roof, -D, '#3a3029'); for (let f = 1; f <= top; f++) k.box(s0, s1, fy(f) - 0.3, f === top ? roof : fy(f), -D, -0.14, YELLOW); }   // X
    if (lip) k.box(s0, s1, roof, roof + lip, -0.14, out + (kind === 'S' ? 0.2 : 0), q.red ? YELLOW : YELLOW); if (q.red) k.box(s0, s1, roof + 0.02, roof + 0.1, 0, 0.03, '#b4523a');
    s0 = s1;
  }
}

export const DESIGNS_N = {
  // C and D Mess. The entrance block is white stone tile: a blue band over a wide, deep way in with wood and glass doors; over it a big opening with
  // yellow sides and an orange-brown wooden balcony; yellow squares and panels beside it; a tall dark stair window set back at the right. The dining
  // halls behind have a brick-red roof, and along the main road stands a cream part two floors higher with solar panels
  'Mess C, D': {
    bare: true, front: 9, door: 0.1, walk: true, posts: [[-2.55, 1.75, 0.08]], lamp: [0, -0.5, 1.4], open: [[-2.9, 4.6, 0, 2.9]],
    plants: () => [[-2.7, 0.5, 0.32], [-3.2, 0.9, 0.36], [-3.1, 1.5, 0.3], [-3.7, 0.3, 0.42], [5.1, 0.2, 0.36], [5.6, -0.6, 0.4]],
    build(k) {
      const white = '#e6e3da', grey = '#b3b3ac', cream = '#ead9b4', yellow = '#e9b94e', wood = '#a9562b', brown = '#5d3327', blue = '#3b86d6', T = 4.7, H = 4.1, top = 7.5, red = '#b0705c';
      const panel = (s, y, o = 0.014, tall = 0.64) => { pane(k, s - 0.11, s + 0.11, y + 0.84, y + 1.1, o, yellow); pane(k, s - 0.11, s + 0.11, y, y + tall, o, yellow); };
      // a wooden balcony front: rails, uprights, and a small diamond in each part
      const lattice = (s0, s1, y0, y1, o, color = wood) => { const n = Math.max(2, Math.round((s1 - s0) / 0.44)), st = (s1 - s0) / n; k.box(s0, s1, y1 - 0.045, y1, o - 0.05, o + 0.01, color); k.box(s0, s1, y0, y0 + 0.035, o - 0.05, o + 0.01, color);
        for (let i = 0; i <= n; i++) { const c = Math.min(s1 - 0.025, Math.max(s0 + 0.025, s0 + i * st)); k.box(c - 0.025, c + 0.025, y0, y1, o - 0.05, o, color); }
        k.small(() => { const m = (y0 + y1) / 2; for (let i = 0; i < n; i++) { const c = s0 + (i + 0.5) * st; for (const d of [-0.13, -0.065, 0.065, 0.13]) k.box(c + d - 0.01, c + d + 0.01, y0, y1, o - 0.04, o - 0.015, color); for (const [a, b] of [[-1, 0], [0, 1], [1, 0], [0, -1]]) k.bar([c + a * 0.075, m + b * 0.1, o - 0.02], [c - b * 0.075 * (a ? 1 : -1) * (a || 1), m + (a ? Math.abs(a) * 0.1 * a : 0), o - 0.02], 0.022, 0.022, color); } }); };
      // an opening with yellow sides set into a wall: what you see inside it. doors: wood and glass doors with a balcony front; otherwise dark glass
      const inside = (s0, s1, y0, y1, d, doors) => { pane(k, s0, s1, y0, y1, -d, '#e7c987'); for (const [a, b, x] of [[s0, s0 + 0.02, 1], [s1 - 0.02, s1, -1]]) k.cube(a, b, y0, y1, -d, -0.006, yellow); k.cube(s0, s1, y1 - 0.02, y1, -d, -0.006, yellow);
        if (doors) { const m = y0 + (y1 - y0) * 0.57; glass(k, s0 + 0.04, s1 - 0.08, m + 0.13, y1 - 0.06, -d + 0.02, '#3f4136'); k.small(() => { for (let i = 0; i <= 3; i++) { const c = s0 + 0.05 + (s1 - s0 - 0.14) * i / 3; k.box(c - 0.012, c + 0.012, m + 0.13, y1 - 0.06, -d + 0.02, -d + 0.05, '#55564c'); } });
          const n = Math.round((s1 - s0 - 0.1) / 0.41), st = (s1 - s0 - 0.12) / n; for (let i = 0; i < n; i++) { const a = s0 + 0.05 + i * st; pane(k, a, a + st - 0.01, y0, m, -d + 0.02, i % 2 ? wood : '#8e4522'); glass(k, a + 0.06, a + st - 0.07, y0 + 0.3, m - 0.06, -d + 0.034, '#4b4a3f'); }
          k.small(() => { for (let i = 0; i < n; i++) { const c = s0 + 0.05 + (i + 0.5) * st; for (const u of [-0.07, 0, 0.07]) k.box(c + u - 0.008, c + u + 0.008, y0 + 0.3, m - 0.06, -d + 0.04, -d + 0.055, wood); } });
          lattice(s0 + 0.03, s1 - 0.03, y0, y0 + 0.44, -0.03); }
        else { glass(k, s0 + 0.05, s1 - 0.05, y0 + 0.02, y1 - 0.05, -d + 0.02, '#3c423d'); k.small(() => { const n = Math.max(2, Math.round((s1 - s0) / 0.5)); for (let i = 0; i <= n; i++) { const c = s0 + 0.05 + (s1 - s0 - 0.1) * i / n; k.box(c - 0.015, c + 0.015, y0 + 0.02, y1 - 0.05, -d + 0.02, -d + 0.06, brown); } const c = y0 + (y1 - y0) * 0.68; k.box(s0 + 0.05, s1 - 0.05, c, c + 0.03, -d + 0.02, -d + 0.06, brown); }); } };
      // a tall dark stair window in a grey stone frame, with the stairs as slanting lines behind the glass
      const stair = (s0, s1, y0, y1, h, w0, w1, o = 0) => { k.plate(rect(s0, s1, 0, h), o, o + 0.24, grey, 'slabs', [rect(w0, w1, y0, y1)]); glass(k, w0, w1, y0, y1, o + 0.03, '#433f2f'); k.box(w0, w1, y1 - 0.01, y1 + 0.05, o + 0.24, o + 0.27, yellow);
        for (const e of [0.34, 0.67]) { const c = w0 + (w1 - w0) * e; k.box(c - 0.018, c + 0.018, y0, y1, o + 0.05, o + 0.09, '#2d2a24'); } const n = Math.round((y1 - y0) / 0.95); for (let i = 1; i < n; i++) { const y = y0 + (y1 - y0) * i / n; k.box(w0, w1, y - 0.016, y + 0.016, o + 0.05, o + 0.085, '#2d2a24'); }
        for (let y = y0 + 0.1, i = 0; y + 1 < y1; y += 1.05, i++) { const a = i % 2 ? w1 - 0.04 : w0 + 0.04, b = i % 2 ? w0 + 0.04 : w1 - 0.04; k.face([[a, y, o + 0.042], [b, y + 0.95, o + 0.042], [b, y + 1.08, o + 0.042], [a, y + 0.13, o + 0.042]], [0, 0, 1], '#7d6b52'); } };

      // ---- the entrance block
      const fr = k.front; k.at(fr);
      k.plate(rect(-2, 2, 1.86, T), -0.5, 0, white, 'slabs', [rect(-1.06, 1.07, 2.25, 3.88)]); k.cube(-2, 2, 1.86, T - 0.02, -3.5, -0.5, white, 'slabs'); k.cube(-2.02, 2.02, T, T + 0.05, -3.5, 0.03, '#d9d5ca');
      inside(-1.06, 1.07, 2.25, 3.88, 0.49, true); k.cube(-1.1, 1.1, 2.2, 2.25, -0.4, 0.05, '#d3cfc3'); panel(1.52, 2.62); panel(-1.52, 2.62);
      k.cube(-2.03, 2.03, 1.76, 1.86, -0.5, 0.06, blue); k.cube(-2, 2, 1.72, 1.77, -1.0, -0.02, '#d9d3c2');
      // below it: side pillars with grey inner sides, and the way in behind them
      for (const [a, b, c] of [[-2, -1.64, 1], [1.62, 2, -1]]) { k.cube(a, b, 0, 1.76, -3.5, 0, white, 'slabs'); const x = c > 0 ? b : a; k.face([[x + c * 0.01, 0, -1], [x + c * 0.01, 0, -0.02], [x + c * 0.01, 1.74, -0.02], [x + c * 0.01, 1.74, -1]], [c, 0, 0], grey, 'slabs'); }
      const B = -1.0; k.cube(-1.64, 1.62, 1.32, 1.76, B - 0.1, B, '#dccb9f'); glass(k, -1.6, 1.58, 1.5, 1.64, B + 0.015, '#33342f'); k.small(() => { for (let i = 0; i <= 9; i++) { const c = -1.6 + i * 0.353; k.box(Math.max(-1.6, c - 0.012), c + 0.012, 1.5, 1.64, B + 0.015, B + 0.04, '#6c6454'); } });
      k.cube(-1.64, 1.62, 0, 0.24, -3.4, -0.3, '#a9a496', 'slabs');
      pane(k, -1.64, 1.62, 0.24, 1.32, B - 0.02, '#22262a');
      const leaf = (a, b) => { k.cube(a, b, 1.25, 1.32, B - 0.02, B + 0.04, brown); for (const c of [a, b - 0.05]) k.cube(c, c + 0.05, 0.24, 1.26, B - 0.02, B + 0.04, brown); k.cube(a + 0.05, b - 0.05, 0.24, 0.42, B - 0.02, B + 0.02, '#6d3d2c'); glass(k, a + 0.05, b - 0.05, 0.42, 1.25, B, '#4b4d48');
        k.small(() => { const n = Math.round((b - a) / 0.11); for (let i = 1; i < n; i++) { const c = a + (b - a) * i / n; k.cube(c - 0.01, c + 0.01, 0.42, 1.25, B, B + 0.03, '#4a2a22'); } k.cube(a, b, 0.8, 0.84, B, B + 0.035, brown); }); };
      leaf(-1.62, -1.02); leaf(0.16, 0.9); leaf(0.96, 1.6); k.cube(-0.14, 0.14, 0.24, 1.32, B - 0.02, B + 0.06, '#4b2b23'); k.cube(-1.02, 0.96, 1.25, 1.32, B - 0.02, B + 0.05, brown); k.cube(-1.06, -1, 0.24, 1.3, B - 0.02, B + 0.06, brown);
      k.small(() => { for (const [y, h, c] of [[1.02, 0.16, '#e9e4d8'], [0.84, 0.12, '#d8d0bf'], [0.62, 0.17, '#ece8de']]) k.cube(-0.07, 0.07, y, y + h, B + 0.06, B + 0.07, c); k.lamp(0, 1.7, 1.2, 0.05, -0.6); });
      // three steps between two low stone blocks; the small notice on the left pillar
      for (let i = 0; i < 3; i++) k.cube(-1.02, 1.04, 0, 0.24 - i * 0.08, -0.35 + i * 0.16, -0.19 + i * 0.16, '#b7b2a5', 'slabs'); for (const [a, b] of [[-2, -1.02], [1.04, 1.64]]) { k.cube(a, b, 0, 0.42, -0.3, 0.12, '#c6c0ae', 'slabs'); k.cube(a - 0.02, b + 0.02, 0.42, 0.46, -0.32, 0.14, '#dcd7c9'); }
      k.small(() => { k.cube(-1.97, -1.67, 0.62, 0.84, 0, 0.02, '#ece9e0'); k.face(ring(-1.75, 0.73, 0.06, 12).map(([s, y]) => [s, y, 0.024]), [0, 0, 1], '#b8433c'); k.face(ring(-1.75, 0.73, 0.04, 12).map(([s, y]) => [s, y, 0.028]), [0, 0, 1], '#ece9e0'); k.cube(1.66, 1.71, 0.9, 1.2, 0, 0.02, '#b8433c'); k.cube(-0.1, 0.12, 1.885, 1.92, 0.02, 0.12, '#d5d6d4'); });

      // ---- the stair window at the right, set back, and the low walls beside the block
      own(k, [-92.55, 0.3], [-95.6, 0.1], 60); stair(-1.52, 1.52, 0.4, 4.3, 4.72, -1.15, 0.55, -0.2); k.cube(-1.52, 1.52, 0, 4.7, -3, -0.2, grey, 'slabs'); k.cube(-1.55, 1.55, 4.7, 4.76, -3, 0.07, '#cfcdc4');
      own(k, [-86.5, 0.5], [-89, 0.5], 61); k.cube(-1.25, 1.25, 0, H + 0.3, -3, 0, white, 'slabs'); k.cube(-1.27, 1.27, H + 0.3, H + 0.35, -3, 0.03, '#d9d5ca'); glass(k, -0.7, 0.2, 2.3, 3.4, 0.02); k.box(-0.76, 0.26, 3.4, 3.46, 0, 0.1, yellow); panel(0.75, 2.5);

      // ---- the two-floor dining halls with the brick-red roof
      flat(k, [[-95.9, 0.6], [-96, 6], [-93.5, 6], [-94.4, 16.6], [-75.9, 16.6], [-75, 3.4], [-86.5, 3], [-86.5, 0.6]].slice(0, 3).concat([[-93.5, 0.6]]), H, red);
      flat(k, [[-93.5, 0.6], [-94.35, 16.6], [-75.9, 16.6], [-75, 3.4]], H, red); flat(k, [[-93.5, 0.6], [-75, 3.4], [-86.5, 3], [-86.5, 0.6]], H - 0.004, red);
      for (const [x0, x1, z0, z1] of [[-92.2, -89.1, 6, 15.6], [-84.6, -81.4, 4.3, 9.1], [-78.3, -76, 4.4, 9]]) { onMap(k); k.cube(x0, x1, H, H + 0.03, z0, z1, '#a08b79'); }
      onMap(k); k.cube(-92.75, -92.55, H, H + 0.34, 5, 16.4, '#eceae2'); for (const [x, z] of [[-87.4, 12.4], [-85.9, 12.4], [-79.8, 13.6]]) { k.cube(x, x + 0.9, H, H + 0.5, z, z + 0.7, '#c9c6bd'); k.cyl(x + 0.45, z + 0.35, H + 0.5, H + 0.62, 0.26, 0.26, '#8f9394', 8); }
      // the wall towards the hostel road: white tile, tall windows in pairs under a blue band, yellow panels, a dark way in for the kitchen
      const hall = (a, b, id, holes, s2) => { const w = own(k, a, b, id).w; k.plate(rect(-w.h, w.h, 0, H + 0.34), -0.4, 0, white, 'slabs', holes.map(([x0, x1, y0, y1]) => rect(x0, x1, y0, y1))); k.cube(-w.h, w.h, H + 0.34, H + 0.39, -0.42, 0.03, '#d9d5ca'); for (const [x0, x1, y0, y1, d] of holes) inside(x0, x1, y0, y1, 0.39, d); s2(w); };
      const E = [[-5.7, -4.1, 2.4, 3.7, 1], [-3.1, -1.5, 2.4, 3.7, 0], [0.4, 2, 2.4, 3.7, 1], [3, 4.6, 2.4, 3.7, 0], [-5.7, -4.1, 0.45, 1.6, 0], [-3.1, -1.5, 0.45, 1.6, 0], [0.4, 2, 0.06, 1.6, 0], [3, 4.6, 0.45, 1.6, 0]];
      hall([-75.9, 16.6], [-75, 3.4], 62, E, (w) => { for (const [a, b] of [[-5.9, -1.3], [0.2, 4.8]]) k.box(a, b, 1.72, 1.82, 0, 0.16, blue); for (const s of [-3.6, 2.5, 5.2, -6.1]) panel(s, 2.5); stair(-1.15, 0.05, 0.5, 3.9, H + 0.5, -0.95, -0.2); });
      hall([-75, 3.4], [-86.5, 3], 63, [[-4.9, -3.1, 2.4, 3.7, 1], [-2.1, -0.3, 2.4, 3.7, 0], [0.7, 2.5, 2.4, 3.7, 1], [-4.9, -3.1, 0.45, 1.6, 0], [-2.1, -0.3, 0.45, 1.6, 0], [0.7, 2.5, 0.45, 1.6, 0]], () => { k.box(-5.1, 2.7, 1.72, 1.82, 0, 0.16, blue); for (const s of [-5.3, -2.6, 0.2, 3]) panel(s, 2.5); });
      hall([-93.5, 6], [-94.35, 16.6], 64, [[-4.6, -2.6, 2.4, 3.7, 1], [-1.2, 0.8, 2.4, 3.7, 0], [2.2, 4.2, 2.4, 3.7, 1], [-4.6, -2.6, 0.45, 1.6, 0], [-1.2, 0.8, 0.45, 1.6, 0], [2.2, 4.2, 0.45, 1.6, 0]], () => { for (const s of [-1.9, 1.5, 4.7]) panel(s, 2.5); });
      hall([-95.5, 0.1], [-96, 6], 65, [[-1.9, -0.5, 2.4, 3.7, 0], [0.8, 2.2, 2.4, 3.7, 0], [0.8, 2.2, 0.45, 1.6, 0]], () => { panel(0.15, 2.5); panel(-2.4, 2.5); }); own(k, [-96, 6], [-93.5, 6], 66); k.cube(-1.25, 1.25, 0, H + 0.34, -0.3, 0, white, 'slabs');
      // the small white concrete grid in the corner east of the entrance
      onMap(k); for (const [x, z] of [[-83.1, 0.9], [-83.1, 2.7], [-86.2, 0.9]]) k.cube(x - 0.09, x + 0.09, 0, 2.5, z - 0.09, z + 0.09, '#e6e3da'); for (let i = 0; i < 4; i++) k.cube(-86.45, -82.7, 2.5, 2.72, 0.7 + i * 0.68, 0.8 + i * 0.68, '#ebe9e1'); for (let i = 0; i < 5; i++) k.cube(-86.3 + i * 0.85, -86.2 + i * 0.85, 2.53, 2.69, 0.55, 3, '#ebe9e1');
      // long white beams on posts along the west side
      for (const x of [-96.9, -95.9, -94.95]) { const off = x < -96 ? 0 : 0; k.bar([x + off, 3.3, 6.2], [x - 0.55, 3.3, 24.4], 0.16, 0.26, '#eceae2'); } for (let i = 0; i < 6; i++) { const z = 7 + i * 2.35, x = -(z - 6.2) * 0.03; k.cube(-97 + x, -94.6 + x, 3.02, 3.18, z - 0.06, z + 0.06, '#dedbd1'); k.cube(-96.98 + x, -96.82 + x, 0, 3.1, z - 0.08, z + 0.08, '#dedbd1'); }

      // ---- the higher cream part along the main road
      const SW = [-94.7, 25.1], SE = [-76.5, 26], NE = [-75.9, 16.6], NW = [-94.35, 16.6]; flat(k, [NW, SW, SE, NE], top, '#c9b9a4');
      const deep = 0.45, tall = (a, b, id, low, high, more) => { const w = own(k, a, b, id).w; if (low) k.plate(rect(-w.h, w.h, 0, 4.1), -deep, 0, white, 'slabs', low.map(([a0, b0, c, d]) => rect(a0, b0, c, d))); k.plate(rect(-w.h, w.h, 4.1, top + 0.34), -deep, low ? 0.03 : 0, cream, 'plaster', high.map(([a0, b0, c, d]) => rect(a0, b0, c, d)));
        k.box(-w.h, w.h, top + 0.34, top + 0.42, -deep, 0.08, '#e9e2d0'); for (const [a0, b0, c, d, e] of [...(low || []), ...high]) inside(a0, b0, c, d, deep - 0.01, e === 1); more && more(w);
        // the upper balconies: thin dark rails
        k.small(() => { for (const [a0, b0, c, , e] of high) if (e === 2) { for (const y of [0.1, 0.27, 0.44]) k.box(a0, b0, c + y, c + y + 0.022, -0.08, -0.05, '#5f4a3f'); for (let s = a0 + 0.12; s < b0; s += 0.16) k.box(s, s + 0.014, c, c + 0.44, -0.07, -0.055, '#5f4a3f'); } }); };
      const three = [-4.3, -0.4, 4.6];
      tall(SW, SE, 67, [...three.flatMap((c, i) => [[c - 1.45, c + 1.45, 2.35, 3.68, i === 1 ? 0 : 1], [c - 1.45, c + 1.45, 0.5, 1.62, 0]]), [6.95, 7.35, 0.6, 3.5, 0], [7.85, 8.25, 0.6, 3.5, 0]],
        [[-5.75, -2.85, 4.5, 5.55, 2], [-5.75, -4.75, 6.05, 7.05, 0], [-3.85, -2.85, 6.05, 7.05, 0], [-1.85, 1.05, 6.05, 7.05, 2], [-1.85, -0.85, 4.5, 5.5, 0], [0.05, 1.05, 4.5, 5.5, 0], [3.15, 6.05, 4.5, 5.55, 2], [3.15, 4.15, 6.05, 7.05, 0], [5.05, 6.05, 6.05, 7.05, 0], [6.95, 8.25, 6.05, 7.05, 0], [6.95, 7.35, 4.4, 5.5, 0], [7.85, 8.25, 4.4, 5.5, 0]],
        () => { stair(-8.5, -6.5, 0.5, 7, top + 0.6, -8.1, -6.9); for (const c of three) { k.box(c - 1.62, c + 1.62, 1.74, 1.85, 0, 0.3, blue); for (const d of [-1.45, 1.45]) k.box(c + d - 0.06, c + d + 0.06, 0, 0.5, 0, 0.12, '#c6c0ae'); } for (const s of [-2.35, 1.6, 2.6, 6.5]) panel(s, 2.5); for (const s of [-2.35, 1.6, 2.6, 6.5]) pane(k, s - 0.11, s + 0.11, 4.6, 6.9, 0.044, yellow); k.box(-6.4, 9, 4.06, 4.14, 0.03, 0.1, '#d9d5ca'); });
      tall(SE, NE, 68, [[-3.9, -2.1, 2.35, 3.68, 1], [-3.9, -2.1, 0.5, 1.62, 0], [0.9, 2.7, 2.35, 3.68, 0], [0.9, 2.7, 0.5, 1.62, 0]], [[-3.9, -2.1, 4.5, 5.55, 2], [-3.9, -2.1, 6.05, 7.05, 0], [0.9, 2.7, 4.5, 5.5, 0], [0.9, 2.7, 6.05, 7.05, 2]],
        () => { stair(-1.45, 0.25, 0.5, 7, top + 0.6, -1.15, -0.05); for (const c of [-3, 1.8]) k.box(c - 1.1, c + 1.1, 1.74, 1.85, 0, 0.16, blue); for (const s of [3.3, -4.3]) { panel(s, 2.5); pane(k, s - 0.11, s + 0.11, 4.6, 6.9, 0.044, yellow); } });
      tall(NW, SW, 69, [[-2.6, -0.8, 2.35, 3.68, 1], [0.8, 2.6, 2.35, 3.68, 0], [-2.6, -0.8, 0.5, 1.62, 0]], [[-2.6, -0.8, 4.5, 5.55, 2], [0.8, 2.6, 4.5, 5.5, 0], [-2.6, -0.8, 6.05, 7.05, 0], [0.8, 2.6, 6.05, 7.05, 2]], () => { panel(0, 2.5); pane(k, -0.11, 0.11, 4.6, 6.9, 0.044, yellow); });
      tall(NE, NW, 70, null, [-7.4, -4.6, -1.8, 1, 3.8, 6.6].flatMap((c, i) => [[c - 0.7, c + 0.7, 4.75, 5.5, 0], [c - 0.7, c + 0.7, 6.05, 7.05, i % 2 ? 2 : 0]]));
      // on its roof: a stair room, rows of solar panels, water tanks
      onMap(k); k.cube(-93.6, -89.8, top, top + 1.2, 21.6, 24.4, cream); k.cube(-93.75, -89.65, top + 1.2, top + 1.3, 21.45, 24.55, '#d9cdb5'); solar(k, -93.6, -86, 17.3, 21.2, top); solar(k, -88.8, -80.6, 21.4, 25.2, top); solar(k, -81.6, -77.2, 17.4, 21, top); for (const [x, z] of [[-79.4, 22.6], [-78.4, 22.6], [-79.4, 23.7], [-78.4, 23.7], [-84.6, 18], [-83.7, 18]]) tank(k, x, z, top);

      // ---- the ground in front: stone paving, rows of motorbikes and cycles, the old green lamp post
      k.at(fr); const to = fr === k.front && k.door.to ? k.door.to : 2.6; k.cube(-2.4, 4.4, 0, 0.08, 0.13, to, '#b4aea1', 'slabs'); k.cube(2.05, 4.9, 0, 0.1, -1.4, 0.13, '#a39d90', 'slabs');
      const green = '#4a8270'; k.bar([-2.55, 0, 1.75], [-2.55, 2.45, 1.75], 0.11, 0.11, green); k.bar([-2.55, 2.42, 1.75], [-2.2, 2.68, 1.75], 0.05, 0.05, '#6b655c'); k.bar([-2.22, 2.67, 1.75], [-1.65, 2.98, 1.75], 0.12, 0.06, '#8d8a84');
      k.small(() => { const C = ['#2b2d30', '#a8322e', '#3b3f45', '#b9bcbe', '#2b2d30', '#31557f', '#8f2c2a']; for (let i = 0; i < 5; i++) moto(k, -2.05 + i * 0.3, 1.45 + (i % 2) * 0.05, 1.25, C[i]); for (let i = 0; i < 5; i++) moto(k, 1.75 + i * 0.36, 1.25, 1.75, C[(i + 3) % 7]); for (let i = 0; i < 3; i++) cycle(k, 3.7 + i * 0.3, 1.2, 1.7, ['#2c5f8f', '#c2452f', '#333'][i]); });
      k.at(fr);
    },
  },

  // The New Girls Hostel: warm yellow towers of different heights, six to nine floors, deep balconies with thin dark rails and a pale post in each,
  // grey stone tiles on the lower floors, a round window high up, and its north end standing on pillars over the path
  'Girls hostel': {
    bare: true, front: 28, door: 0, walk: true, posts: [], lamp: [0, 4.6, 3.4],
    build(k) {
      const clay = '#bd8672', pale = '#d8cbb3', P = k.b.poly, mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      // ---- the wing beside the mess road, as in the evening photo: low north end, stair tower, balconies with two galleries above, dark slot, tall tower
      const A = mix(P[0], P[1], 0.3), A2 = mix(P[33], P[32], 0.36), W8 = fy(8), N6 = fy(6);
      side(k, P[0], A, [['B', 4.2, 6, { from: 2, pier: 0.42, stone: 4.9 }]], 1);
      side(k, A, P[1], [['S', 2.3, 7, { out: 0.55 }], ['B', 4.3, 8, { n: 1, pier: 0.34, long: 6 }], ['X', 0.65, 8], ['P', 2.6, 9, { out: 0.45, win: [0.55] }]], 2);
      side(k, P[33], P[0], [['B', 6, 6, { n: 2, from: 2, stone: 4.9 }]], 3);
      side(k, P[32], A2, [['P', 2.2, 8, { win: [0.3, 0.7] }], ['B', 4.2, 8, { n: 2 }]], 4); side(k, A2, P[33], [['B', 3.6, 6, { from: 2, stone: 4.9 }]], 5);
      flat(k, [P[0], A, A2, P[33]], N6, clay); flat(k, [A, P[1], [-66, 1.75], A2], W8, clay); onMap(k); k.face([P[0], A, A2, P[33]].map(([x, z]) => [x, fy(2) - 0.42, z]), [0, -1, 0], '#cfc3a8');
      own(k, A2, A, 6); k.cube(-3, 3, N6, W8 + LIP, -0.2, 0, YELLOW); for (const s of [-1.4, 1.2]) glass(k, s - 0.25, s + 0.25, N6 + 0.5, N6 + 1.1, 0.02);   // above the lower roof
      // the tower's own block above the roof, a lower shoulder next to it
      onMap(k); k.cube(-72.35, -69.3, W8, fy(9), -1.05, 1.66, YELLOW); k.terrace(-72.35, -69.3, -1.05, 1.66, fy(9) + 0.02, { lip: 0.3, edge: YELLOW, floor: clay }); k.cube(-69.3, -67.6, W8, W8 + 0.75, -0.9, 1.5, YELLOW);
      // under the north end: stone pillars, a dark wall at the back, and the low curved yellow wall
      for (const [x, z] of [[-71.1, -12.1], [-66, -11.65], [-68.5, -11.9], [-66.1, -8.8]]) { onMap(k); k.cube(x - 0.28, x + 0.28, 0, fy(2) - 0.4, z - 0.28, z + 0.28, GREY, 'slabs'); }
      own(k, A2, A, 7); pane(k, -3, 3, 0, fy(2) - 0.4, 0.01, '#8b8880', 'slabs'); glass(k, -1.9, -0.9, 0.15, 1.25, 0.03); glass(k, 0.3, 1.5, 0.15, 1.25, 0.03);
      const arc = Array.from({ length: 8 }, (_, i) => { const t = Math.PI * (0.02 + i / 7 * 0.96); return [-71.9 - Math.sin(t) * 1.15, -10.3 + Math.cos(t) * -1.75]; }); for (let i = 0; i < 7; i++) { own(k, arc[i], arc[i + 1], 8); k.box(-k.h, k.h, 0.34, 0.95, -0.1, 0, '#e6c682'); k.box(-k.h, k.h, 0, 0.34, -0.3, -0.16, '#77756f'); k.small(() => k.box(-k.h, k.h, 1.05, 1.08, -0.07, -0.04, '#8a8c8b')); }

      // ---- the part that joins it to the long wing, the lower part behind the steps
      side(k, P[1], [-60.6, 2], [['P', 2.9, 9, { win: [0.5], out: 0, lip: 0 }], ['B', 8.5, 7, { n: 3 }]], 9); side(k, [-61, -2], P[32], [['B', 5, 7, { n: 2 }]], 10);
      flat(k, [[-66, -2], [-66, 1.8], [-60.6, 2], [-61, -2]], fy(7), clay);
      side(k, P[29], P[30], [['B', 9.5, 5, { n: 3 }]], 11); side(k, P[30], P[31], [['P', 2.5, 5, { win: [0.5] }]], 12); flat(k, [[-51, -4], [-60.5, -4.5], [-61, 2.2], [-51, 2.4]], fy(5), clay); own(k, [-57, 2.3], [-51, 2.4], 13); k.cube(-3, 3, 0, fy(5) + LIP, -0.2, 0, YELLOW); for (let f = 0; f < 5; f++) for (const s of [-2, 0, 2]) glass(k, s - 0.35, s + 0.35, fy(f) + 0.3, fy(f) + 0.95, 0.02);
      for (const x of [-59, -58.1, -57.2]) { onMap(k); k.cube(x - 0.07, x + 0.07, fy(5) + 0.5, fy(5) + 0.72, -3.9, 2.2, '#dcc98f'); }

      // ---- the long wing: plain shoulder, dark open landings, five bays of balconies under a thin red line
      side(k, [-60.5, 2], [-61, 21.5], [['P', 2.5, 8, { win: [0.13], lip: 1.1 }], ['O', 2.6, 8], ['B', 14.4, 8, { n: 5, red: true }]], 14);
      flat(k, [[-60.5, 2], [-61, 25.8], [-57, 25.9], [-57, 2.2]], W8, clay); own(k, [-57, 9], [-57, 2.2], 15); k.cube(-3.4, 3.4, 0, W8 + LIP, -0.2, 0, YELLOW); for (let f = 0; f < 8; f++) for (const s of [-2.2, 0, 2.2]) glass(k, s - 0.35, s + 0.35, fy(f) + 0.3, fy(f) + 0.95, 0.02);
      own(k, [-57, 2.25], [-60.5, 2.05], 16); k.cube(-1.75, 1.75, fy(5), W8 + LIP, -0.2, 0, YELLOW); own(k, [-57, 26], [-57, 9], 17); k.cube(-8.5, 8.5, fy(5), W8 + LIP, -0.2, 0, YELLOW);
      side(k, [-54, 23.5], [-54, 15.5], [['P', 1.5, 7, { win: [0.5] }], ['B', 6.5, 7, { n: 2 }]], 18); side(k, [-54, 15.5], [-56, 15.5], [['P', 2, 7]], 19); side(k, [-56, 15.5], [-55.5, 12], [['P', 3.5, 6, { win: [0.3, 0.7] }]], 20);
      flat(k, [[-57, 15.5], [-57, 26], [-54, 25.95], [-54, 15.5]], fy(7), pale); flat(k, [[-57, 12], [-57, 15.5], [-56, 15.5], [-55.5, 12]], fy(6), clay);

      // ---- the block on the corner of the mess road and the main road, and its front towards the main road
      side(k, P[8], P[9], [['B', 9, 7, { n: 3 }]], 21); side(k, P[9], [-52.5, 26], [['B', 5.6, 7, { n: 2 }], ['P', 1.5, 7, { win: [0.5], hood: true }], ['B', 4.2, 7, { n: 2, pier: 0.26 }], ['S', 2.1, 8, { out: 0.4 }], ['B', 2.9, 8], ['P', 3.2, 7, { win: [0.3, 0.72], hood: true }]], 22);
      side(k, P[7], P[8], [['P', 3.5, 7, { win: [0.3, 0.7] }]], 23); side(k, P[6], P[7], [['P', 2.5, 7]], 24); side(k, [-61, 19.6], P[6], [['B', 7.4, 7, { n: 3, pier: 0.26 }]], 25);
      flat(k, [[-72, 16.5], [-72, 25.5], [-68.5, 25.6], [-68.5, 16.5]], fy(7), pale); flat(k, [[-68.5, 19], [-68.5, 25.6], [-61, 25.8], [-61, 19.6]], fy(7), pale);
      side(k, [-52.5, 26], [-52, 24], [['P', 2, 7]], 26); side(k, [-52, 24], [-54, 23.5], [['P', 2, 7]], 27); flat(k, [[-54, 23.5], [-54, 26], [-52.5, 26], [-52, 24]], fy(7), pale);
      own(k, [-61, 25.8], [-61, 19.5], 28); own(k, [-61, 19.6], [-61, 25.8], 28); k.cube(-3.1, 3.1, fy(7), W8 + LIP, -0.2, 0, YELLOW); own(k, [-61, 25.8], [-57, 25.9], 29); k.cube(-2, 2, fy(7), W8, -0.2, -0.01, YELLOW); k.cube(-2, 2, W8, W8 + LIP, -0.14, -0.01, YELLOW);

      // ---- south of the inner courtyard, and the low white part beside it
      side(k, [-55.5, 12], P[16], [['B', 12, 6, { n: 4 }]], 30); flat(k, [[-57, 9], [-57, 12], [-43.5, 12.5], [-43.5, 9]], fy(6), clay); own(k, [-43.5, 9], [-57, 9], 31); k.cube(-6.75, 6.75, 0, fy(6) + LIP, -0.2, 0, YELLOW); for (let f = 0; f < 6; f++) for (let s = -5.5; s < 6; s += 2.2) glass(k, s - 0.35, s + 0.35, fy(f) + 0.3, fy(f) + 0.95, 0.02);
      flat(k, [[-50, -0.4], [-50, 9], [-42.5, 9], [-42, -0.4]], fy(4), '#e9e4d4'); own(k, [-50, 0], [-50, 9], 32); k.cube(-4.5, 4.5, 0, fy(4) + LIP, -0.2, 0, CREAM); for (let f = 0; f < 4; f++) for (const s of [-3, -1, 1, 3]) glass(k, s - 0.35, s + 0.35, fy(f) + 0.3, fy(f) + 0.95, 0.02);
      side(k, P[24], P[25], [['P', 7.5, 4, { win: [0.15, 0.4, 0.65, 0.9] }]], 33); flat(k, [[-57, 2.2], [-57, 9], [-50, 9], [-50, 2.3]], 0.06, '#8d9a63');

      // ---- the east wing
      side(k, P[16], P[17], [['P', 2, 7]], 34); side(k, P[17], P[18], [['P', 3, 7, { win: [0.3, 0.7] }]], 35); side(k, P[18], P[19], [['B', 8.6, 8, { n: 3 }], ['S', 2.1, 8, { out: 0.2 }], ['P', 1.8, 8]], 36);
      side(k, P[19], P[20], [['P', 3.5, 7, { win: [0.3, 0.7] }]], 37); side(k, P[20], P[21], [['B', 5, 7, { n: 2, pier: 0.26 }]], 38); side(k, P[21], P[22], [['B', 5.6, 7, { n: 2 }], ['P', 2, 8, { win: [0.3, 0.7], hood: true }], ['B', 2.9, 8]], 39);
      side(k, P[22], P[23], [['B', 5.8, 8, { n: 2 }], ['P', 2.2, 9, { out: 0.3, win: [0.5] }], ['B', 8.6, 8, { n: 3 }], ['S', 2.1, 8, { out: 0.3 }], ['P', 1.8, 8]], 40); side(k, P[23], P[24], [['B', 6, 8, { n: 2 }], ['P', 3, 7, { win: [0.3, 0.7] }]], 41);
      flat(k, [[-40.5, 7.1], [-41.2, 27.6], [-34.5, 28], [-33.5, 7.5]], W8, clay); flat(k, [[-43.5, 7], [-43.5, 10.5], [-40.5, 10.5], [-40.5, 7.1]], fy(7), clay); flat(k, [[-44.5, 22.5], [-45, 27.5], [-41.1, 27.7], [-41, 23]], fy(7), pale);
      own(k, [-40.5, 7.1], [-40.6, 10.5], 42); k.cube(-1.7, 1.7, fy(7), W8 + LIP, -0.2, 0, YELLOW); own(k, [-41, 23], [-41.2, 27.7], 43); k.cube(-2.35, 2.35, fy(7), W8 + LIP, -0.2, 0, YELLOW); onMap(k); k.cube(-36.4, -34.1, W8, fy(9), 19.8, 22.1, YELLOW); k.terrace(-36.4, -34.1, 19.8, 22.1, fy(9) + 0.02, { lip: 0.3, edge: YELLOW, floor: clay });

      // ---- the north-east block, seen over the steps: its long front looks at the lawn and the road
      side(k, P[27], P[28], [['B', 5.8, 8, { n: 2 }], ['P', 2.2, 9, { out: 0.3, win: [0.5] }], ['B', 5.8, 8, { n: 2 }], ['S', 2.1, 8, { out: 0.35 }], ['B', 2.9, 8]], 44); side(k, P[28], P[29], [['P', 5.5, 8, { win: [0.22, 0.5, 0.8], win0: 2 }]], 45);
      side(k, P[26], P[27], [['B', 5.8, 8, { n: 2 }], ['P', 3.2, 8, { win: [0.3, 0.7], hood: true }]], 46); side(k, P[25], P[26], [['P', 2.4, 8, { win: [0.5] }], ['B', 8.1, 8, { n: 3 }]], 47); own(k, [-51, -3.8], [-42, -0.45], 48);
      flat(k, [P[28], [-51, -0.5], [-31.5, 0], P[27]], W8, clay); own(k, [-51, -0.5], [-42, -0.5], 48); k.cube(-4.5, 4.5, 0, W8 + LIP, -0.2, 0, YELLOW); own(k, [-51, -4], [-51, -0.5], 48); k.cube(-1.75, 1.75, fy(5), W8 + LIP, -0.2, 0, YELLOW);
      onMap(k); k.cube(-40.6, -38.2, W8, fy(9), -9, -6.6, YELLOW); k.terrace(-40.6, -38.2, -9, -6.6, fy(9) + 0.02, { lip: 0.3, edge: YELLOW, floor: clay });

      // ---- on the roofs: water tanks, solar panels, steel water heaters
      for (const [x, z, y, c] of [[-59.9, 5.2, W8 + 0.5, '#d2a03c'], [-59.1, 5.2, W8 + 0.5, '#d2a03c'], [-70.6, -5, W8], [-69.6, -5, W8], [-35.6, 17.6, W8], [-36.6, 17.6, W8], [-35.2, -3, W8], [-36.2, -3, W8], [-48.4, -2.4, W8], [-63.6, 20.8, fy(7)], [-62.6, 20.8, fy(7)]]) tank(k, x, z, y, c);
      onMap(k); k.cube(-60.3, -58.7, W8, W8 + 0.5, 4.8, 5.6, '#8b8d8a'); solar(k, -60.2, -57.5, 14, 24.6, W8); solar(k, -71.2, -62.4, 21.6, 25, fy(7)); solar(k, -70.9, -67.5, -4, -1.2, W8); solar(k, -40.6, -35, 11, 16.6, W8); solar(k, -47.5, -41.5, -5.4, -1.6, W8); solar(k, -56.4, -54.4, 17, 23, fy(7));
      // ---- the paved ground under the north end
      onMap(k); k.cube(-71.6, -65.6, 0, 0.08, -12.2, -8.3, '#a9a59b', 'slabs'); k.at(k.front);
    },
  },

  // The famous steps of the New Girls Hostel. Wide stone steps climb between stepped pillars and a big grey stone wall with two round windows, under a
  // white concrete grid on tall yellow posts that throws striped shadows
  'bldg (sat) -116,376': {
    bare: true, walk: true, posts: [],
    build(k) {
      const W = k.walls[1], grey = '#abaca8', dark = '#7f817e', yellow = '#e9b44a', post = '#ecc27c', white = '#e9e6db', T = 1.62, N = 18, run = 0.165, foot = -4.7, head = foot - N * run, X = 0.98;   // s: to the south, o: less than 0 is further in, up the steps
      k.at(W);
      // the steps: wider at the foot than at the top
      const left = (o) => -1.12 * (o - head) / (foot - head);
      for (let i = 0; i < N; i++) { const o1 = foot - i * run, y = (i + 1) * T / N; k.cube(left(o1) - 0.12, X, y - T / N - (i ? 0.02 : 0), y, head - 0.02, o1, '#a79f90', 'slabs'); k.small(() => k.cube(left(o1) - 0.05, X, y - 0.022, y + 0.004, o1 - 0.05, o1 + 0.012, '#c2baaa')); }
      k.cube(-0.6, X, 0, T, -9.3, head, '#a79f90', 'slabs');
      // the stepped pillars on their left, the nearest one a low broad block; yellow on the side that looks at the steps
      for (const [o0, o1, w, h, y] of [[-5.75, -4.55, 0.42, 0.82, 0], [-6.25, -5.75, 0.44, 1.56, 1], [-6.75, -6.25, 0.4, 1.88, 1], [-7.25, -6.75, 0.38, 2.2, 0], [-7.9, -7.25, 0.36, 2.52, 0]]) { const r = left((o0 + o1) / 2) - 0.02; k.cube(r - w, r, 0, h, o0, o1, grey, 'slabs'); k.cube(r - w - 0.03, r + 0.03, h, h + 0.05, o0 - 0.02, o1 + 0.03, dark); if (y) k.face([[r + 0.008, 0.3, o0 + 0.05], [r + 0.008, 0.3, o1], [r + 0.008, h - 0.02, o1], [r + 0.008, h - 0.02, o0 + 0.05]], [1, 0, 0], yellow); }
      // from there a curved wall runs on beside the path: upright recesses above, small openings with a yellow side below
      const curve = [[-0.42, -7.7], [-0.78, -8.2], [-1.16, -8.8], [-1.48, -9.5], [-1.74, -10.3], [-1.92, -11.1], [-2.02, -11.9]].map(([s, o]) => spot(W, s, o));
      for (let i = curve.length - 1; i > 0; i--) { own(k, curve[i], curve[i - 1], 80 + i); const h = k.h, top = 2.5; k.plate(rect(-h, h, 0, top), -0.24, 0, grey, 'slabs', [rect(-h + 0.13, h - 0.13, 1.32, 2.2), rect(-h + 0.2, h - 0.2, 0.42, 0.95)]); pane(k, -h, h, 1.25, 2.3, -0.16, '#8f8c80'); pane(k, -h, h, 0.35, 1, -0.2, '#2a2c2c'); k.cube(h - 0.25, h - 0.2, 0.42, 0.95, -0.2, 0.01, yellow); k.cube(-h + 0.13, h - 0.13, 2.14, 2.2, -0.18, -0.02, '#d9b76a');
        k.cube(-h - 0.01, h + 0.01, top, top + 0.07, -0.3, 0.05, dark); k.small(() => { for (let s = -h + 0.22; s < h - 0.16; s += 0.12) k.cube(s, s + 0.035, 1.32, 2.14, -0.15, -0.08, '#a9a697'); for (let s = -h + 0.28; s < h - 0.26; s += 0.09) k.cube(s, s + 0.02, 0.42, 0.95, -0.12, -0.1, '#5d4a3a'); }); }
      k.at(W); k.slab([[-0.4, -7.8], [-0.78, -8.35], [-1.1, -8.95], [-1.4, -9.6], [-1.64, -10.4], [-1.8, -11.9], [X, -11.9], [X, -7.8]], T - 0.06, T - 0.01, '#a79f90', 'slabs');
      // the stone room at the top with its door, a yellow beam over the door, a dark red rail high up behind
      k.cube(-0.95, X + 1.6, T - 0.1, 3.5, -11.9, -9.3, grey, 'slabs'); k.cube(-1, X + 1.6, 3.5, 3.56, -11.9, -9.25, dark); k.window(0.56, T, 0.56, 0.98, { frame: '#7c3f2a', nx: 3, ny: 4, fw: 0.045, glass: '#5b5b4e', lit: true, o: -9.27 }); k.cube(0.24, 0.9, T + 0.98, T + 1.06, -9.3, -9.16, yellow);
      k.small(() => { k.cube(-0.42, -0.1, T + 0.55, T + 0.78, -9.3, -9.28, '#e9e2d2'); k.cube(-0.2, -0.14, T + 0.6, T + 0.72, -9.28, -9.275, '#b8433c'); k.bar([-0.45, T + 1.35, -9.3], [-0.45, T + 1.35, -9.12], 0.06, 0.05, '#3a3c3d'); }); k.cube(-0.9, X + 1.6, 3.72, 3.84, -10.6, -10.52, '#8a3a2c'); k.cube(-0.9, X + 1.6, 3.95, 4, -10.6, -10.54, '#8a3a2c');

      // ---- the big wall at the right with its two round windows, seen from the steps
      const L = 11.3, a = spot(W, X, -11.9), b = spot(W, X, -11.9 + L), at = (o) => o + 11.9 - L / 2, q = own(k, a, b, 90).w, rims = [[at(-4.95), 1.02], [at(-3.7), 1.04]], R = 0.46;
      k.plate([[-q.h, 0], [q.h, 0], [q.h, 2.78], [-q.h, 2.42]], -0.26, 0, grey, 'slabs', rims.map(([s, y]) => ring(s, y, R))); k.bar([-q.h, 2.45, -0.13], [q.h, 2.81, -0.13], 0.34, 0.07, dark);
      for (const [s, y] of rims) { k.plate(ring(s, y, R + 0.02), -0.24, 0.09, yellow, 'plaster', [ring(s, y, R - 0.085)]); pane(k, s - R, s + R, y - R, y + R, -0.235, '#2b2320'); for (let i = -3; i <= 3; i++) { const u = i * 0.112, v = Math.sqrt(Math.max(0, (R - 0.08) ** 2 - u * u)); k.cube(s + u - 0.024, s + u + 0.024, y - v, y + v, -0.1, -0.05, '#9a4a2b'); } }
      // the terrace behind it, up to the hostel, and the end of the wall
      k.at(W); k.cube(X + 0.26, 2.75, 0, T, -11.9, -0.62, '#a5a199', 'slabs'); k.cube(2.5, 2.75, T, T + 0.5, -11.9, -0.62, grey, 'slabs');

      // ---- the white grid over everything: beams both ways, pale sheets laid across with gaps between them, yellow posts
      const Y = 4.5, far = -11.85, near = -0.3, along = [-2.05, -0.93, 0.2, 1.33, 2.5];
      for (const s of along) k.cube(s - 0.06, s + 0.06, Y, Y + 0.36, far, near, white); for (let i = 0; i <= 9; i++) { const o = near - 0.06 - i * (near - far - 0.12) / 9; k.cube(-2.05, 2.5, Y + 0.02, Y + 0.34, o - 0.05, o + 0.05, white); }
      for (let o = far + 0.1; o < near - 0.1; o += 0.33) k.cube(-2.1, 2.55, Y + 0.38, Y + 0.41, o, o + 0.17, '#d6d8d4');
      for (const [s, o, y] of [[1.4, -0.75, T], [1.4, -3.05, T], [1.4, -5.5, T], [1.4, -7.95, T], [1.4, -10.6, 3.5], [0.0, -10.6, 3.5], [-1.25, -10.9, T]]) k.cube(s - 0.15, s + 0.15, y, Y + 0.01, o - 0.15, o + 0.15, post);

      // ---- the paved court at the foot, and the cycles that always stand there
      k.cube(-1.9, X, 0, 0.08, foot, 1.8, '#b3afa5', 'slabs'); k.small(() => { cycle(k, 0.55, -4.3, 2.5, '#c23a33'); cycle(k, 0.62, -3.95, 2.45, '#b52f35'); cycle(k, 0.66, -3.3, 2.7, '#3a4a4c'); moto(k, 0.5, -2.3, 2.8, '#2b2d30'); moto(k, 0.48, -1.75, 2.8, '#3a3c40'); });
      k.at(k.front);
    },
  },
};
