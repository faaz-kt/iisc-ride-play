// Draws designed buildings with plain arithmetic: no browser and no graphics chip, so it is easy on the laptop (one processor core, a second or two
// per picture). It runs the real design code and works out colours, stone, tiles, glass, sun and shadow the way the game does. Started by peek.py.
// What it leaves out: grass, real trees (they show as pale ghosts), people, parked cycles, and the clutter on flat roofs.
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';

const T0 = performance.now(), tick = (s) => { if (process.env.PEEK_TIME) console.log(  +Math.round(performance.now() - T0)+' ms: '+s); };
const job = JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), ROOT = job.root, url = (f) => pathToFileURL(path.join(ROOT, f)).href;
registerHooks({ resolve(name, ctx, next) {
  if (name === 'three') return { url: url('lib/three/three.module.js'), format: 'module', shortCircuit: true };
  if (name.startsWith('three/addons/')) return { url: url('lib/three/addons/' + name.slice(13)), format: 'module', shortCircuit: true };
  const r = next(name, ctx); return r.url.startsWith('file:') ? { ...r, format: 'module' } : r; } });

// ---- a pretend web page: pictures are never painted, only the words on boards are remembered
const sizeOf = (font) => +(/([\d.]+)px/.exec(font) || [0, 10])[1], ADV = 0.6, widthOf = (t, s) => [...t].reduce((a, c) => a + (c === ' ' ? 0.3 : /[ilI.,'|]/.test(c) ? 0.32 : /[mwMW]/.test(c) ? 0.86 : ADV), 0) * s;
const context = (c) => { const own = { canvas: c, font: '10px x', fillStyle: '#000', clearRect() { c.bg = null; c.words = []; }, roundRect() { c.round = true; }, fill() { if (c.round) c.bg = own.fillStyle; c.round = false; },
  measureText: (t) => ({ width: widthOf(t, sizeOf(own.font)) }), fillText(t, x, y) { (c.words ||= []).push({ t, x, y, s: sizeOf(own.font), color: own.fillStyle, w: widthOf(t, sizeOf(own.font)) }); } };
  return new Proxy(own, { get: (o, k) => k in o ? o[k] : () => new Proxy({}, { get: () => () => {} }), set: (o, k, v) => { o[k] = v; return true; } }); };
const element = () => { const c = { width: 300, height: 150, style: {}, getContext() { return c.ctx ||= context(c); }, addEventListener() {}, appendChild() {}, setAttribute() {}, classList: { add() {}, toggle() {} } }; return c; };
globalThis.window = globalThis; globalThis.location = { search: '', hash: '' }; globalThis.document = { createElement: element, getElementById: () => null, addEventListener() {}, body: element() }; globalThis.addEventListener ||= () => {};

const V = '?v=' + job.stamp, load = (f) => import(url('src/' + f) + V);
const THREE = await import(url('lib/three/three.module.js')), { buildings } = await load('data.js'), { roads } = await load('waylook.js'), kit = await load('kit.js'), { DOORS, doorOf } = await load('doors.js'), { DESIGN, Kit } = await load('design.js');
const { trees, PAVED } = await load('art.js'), { pointInPoly } = await load('util.js');
// the tables that say which roof and wall colour a building has, straight from the game's file
const src = fs.readFileSync(path.join(ROOT, 'src/buildings.js'), 'utf8').replace(/\r/g, ''), from = src.indexOf('const ROOF = {'), upto = src.indexOf('// ---------------------------------------------------------------- one building');
const { roofOf, roofTone, WALL_OF, TRIM } = new Function('DESIGN', 'THREE', 'area', src.slice(from, upto) + '\nreturn { roofOf, roofTone, WALL_OF, TRIM };')(DESIGN, THREE, kit.area);
const TINT = { nbh: '#e6dfd0', granite: '#b7b0a3', cream: '#e8dcbf', hostel: '#ead7a0', white: '#efebe3', mess: '#ebdfc6', school: '#f0d79a', plain: '#ddd3c2', court: '#8aa7a0' }, floorsOf = (h) => Math.max(1, Math.round(h / 1.6 - 0.01));

tick('the game\'s files are read');
// ---- the triangles of a scene
const lin = (v) => v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), LIN = Float32Array.from({ length: 256 }, (_, i) => lin(i / 255));
const rgb = (hex) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };   // already amounts of light
class Scene {
  constructor() { this.n = 0; this.size = 0; this.boards = []; this.grow(20000); }
  grow(s) { const more = (o, T, k) => { const t = new T(s * k); if (o) t.set(o); return t; }; this.size = s; this.p = more(this.p, Float32Array, 9); this.nn = more(this.nn, Float32Array, 3); this.c = more(this.c, Float32Array, 3); this.look = more(this.look, Float32Array, 1); this.code = more(this.code, Uint8Array, 1); this.cast = more(this.cast, Uint8Array, 1); this.board = more(this.board, Int32Array, 1); }
  add(ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz, r, g, b, look, code, cast, board = 0) {
    if (this.n >= this.size) this.grow(this.size * 2); const i = this.n++; this.p.set([ax, ay, az, bx, by, bz, cx, cy, cz], i * 9); this.nn.set([nx, ny, nz], i * 3); this.c.set([r, g, b], i * 3); this.look[i] = look; this.code[i] = code; this.cast[i] = cast; this.board[i] = board; }
  bag(B, cast) {
    const s = (v) => (v << 24) >> 24;
    for (let i = 0; i < B.m; i += 3) { const [a, b, c] = [B.t[i], B.t[i + 1], B.t[i + 2]], A = B.a[a], A2 = B.a[b], A3 = B.a[c], C = B.c[a], p = B.p, look = s(A >> 24) * Math.PI / 120;
      let nx = s(A) + s(A2) + s(A3), ny = s(A >> 8) + s(A2 >> 8) + s(A3 >> 8), nz = s(A >> 16) + s(A2 >> 16) + s(A3 >> 16); const l = Math.hypot(nx, ny, nz) || 1;
      this.add(p[a * 3], p[a * 3 + 1], p[a * 3 + 2], p[b * 3], p[b * 3 + 1], p[b * 3 + 2], p[c * 3], p[c * 3 + 1], p[c * 3 + 2], nx / l, ny / l, nz / l, LIN[C & 255], LIN[C >> 8 & 255], LIN[C >> 16 & 255], look, C >>> 24, cast); }
  }
  geo(g, hex, code = 0) {   // an ordinary three.js shape of one colour
    if (g.index) g = g.toNonIndexed(); const p = g.attributes.position.array, c = rgb(hex);
    for (let i = 0; i < p.length; i += 9) { const ux = p[i + 3] - p[i], uy = p[i + 4] - p[i + 1], uz = p[i + 5] - p[i + 2], vx = p[i + 6] - p[i], vy = p[i + 7] - p[i + 1], vz = p[i + 8] - p[i + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z); if (l < 1e-9) continue; x /= l; y /= l; z /= l;
      this.add(...p.subarray(i, i + 9), x, y, z, ...c, Math.atan2(x, z), code, 1); }
  }
  words(group) {   // boards: two triangles each, with the words on them
    group.updateMatrixWorld(true); group.traverse((m) => { if (!m.isMesh || !m.material.map) return; const c = m.material.map.image, { width: w, height: h } = m.geometry.parameters, e = (x, y) => new THREE.Vector3(x * w / 2, y * h / 2, 0).applyMatrix4(m.matrixWorld);
      const q = [e(-1, -1), e(1, -1), e(1, 1), e(-1, 1)], n = new THREE.Vector3(0, 0, 1).transformDirection(m.matrixWorld), id = this.boards.push({ w: c.width, h: c.height, bg: c.bg ? rgb(c.bg) : null, words: (c.words || []).map((o) => ({ ...o, rgb: rgb(o.color) })) });
      for (const [i, j, k, f] of [[0, 1, 2, 0], [0, 2, 3, 1]]) this.add(...q[i].toArray(), ...q[j].toArray(), ...q[k].toArray(), ...n.toArray(), 1, 1, 1, 0, 0, 0, id * 2 + f); });
  }
}
// letters as 5 x 7 dots: enough to see what a board says and how big it is
const DOTS = { A: '0e11111f111111', B: '1e11111e11111e', C: '0e11101010110e', D: '1e11111111111e', E: '1f10101e10101f', F: '1f10101e101010', G: '0e11101711110f', H: '1111111f111111', I: '0e04040404040e', J: '0702020202120c', K: '11121418141211', L: '1010101010101f', M: '111b1515111111', N: '11111915131111', O: '0e11111111110e', P: '1e11111e101010', Q: '0e11111115120d', R: '1e11111e141211', S: '0f10100e01011e', T: '1f040404040404', U: '1111111111110e', V: '11111111110a04', W: '1111111515150a', X: '11110a040a1111', Y: '1111110a040404', Z: '1f01020408101f',
  0: '0e11131519110e', 1: '040c040404040e', 2: '0e11010204081f', 3: '1f02040201110e', 4: '02060a121f0202', 5: '1f101e0101110e', 6: '0608101e11110e', 7: '1f010204080808', 8: '0e11110e11110e', 9: '0e11110f01020c', '&': '0c12140815120d', '-': '0000001f000000', '.': '00000000000c0c', ',': '00000000060604', "'": '0c040800000000', '/': '00010204081000', '(': '02040808080402', ')': '08040202020408', ':': '000c0c000c0c00' };
const ink = (B, u, v) => {   // null: nothing here (the wall shows through)
  const X = u * B.w, Y = (1 - v) * B.h;
  for (const o of B.words) { const y0 = o.y - o.s * 0.36, fy = (Y - y0) / (o.s * 0.68); if (fy < 0 || fy >= 1) continue; let x = o.x - o.w / 2; if (X < x || X > x + o.w) continue;
    for (const ch of o.t) { const w = widthOf(ch, o.s); if (X < x + w) { const d = DOTS[ch.toUpperCase()]; if (ch === ' ') break; const fx = (X - x) / (w * 0.84); if (fx >= 1) break; if (!d) return o.rgb; const row = Math.floor(fy * 7), bits = parseInt(d.substr(row * 2, 2), 16); if (bits >> (4 - Math.floor(fx * 5)) & 1) return o.rgb; break; } x += w; } }
  return B.bg; };

function roof(S, b) {
  const [kind, rise, c0, inset0] = roofOf(b), own = DESIGN[b.key] && DESIGN[b.key].roof, color = own && own[2] ? own[2] : b.roof ? roofTone(b) : c0, style = WALL_OF[b.key] || b.style, trim = TRIM[style] || TRIM[b.style] || '#e3dccb', h = b.h;
  if (kind === 'flat') { const lip = kit.offsetPoly(b.poly, 0.16), slab = kit.offsetPoly(b.poly, -0.32); S.geo(kit.wallsGeo(lip, h - 0.32, h + 0.22, 1), trim); S.geo(kit.capGeo(lip, h + 0.22), trim); if (Math.abs(kit.area(slab)) > 1) S.geo(kit.capGeo(slab, h + 0.24), color || '#cfc8ba'); return; }
  const c = color || (kind === 'tile' ? '#c9573d' : '#8ea4ae'), eave = kit.offsetPoly(b.poly, 0.38), inset = inset0 || Math.min(1.8, 0.85 * Math.abs(kit.area(b.poly)) / kit.perimeter(b.poly)), top = kit.offsetPoly(b.poly, -inset);
  S.geo(kit.wallsGeo(eave, h - 0.12, h + 0.08, 1), c); S.geo(kit.slopeGeo(eave, top, h + 0.08, h + rise), c); S.geo(kit.capGeo(top, h + rise), c);
}
const errors = [], counts = {};
function put(S, b, full) {
  const q = DESIGN[b.key];
  if (!q) { const style = WALL_OF[b.key] || b.style; S.geo(kit.wallsGeo(b.poly, 0, b.h, 1), TINT[style] || TRIM[style] || '#ddd3c2'); roof(S, b); return; }
  for (const part of full ? ['big', 'fine'] : ['big']) {
    const k = new Kit(b, floorsOf(b.h), part); try { q.build(k); } catch (e) { errors.push(`${b.key} (${part}): ${e.message} at ${(e.stack.split('\n')[1] || '').trim().slice(-70)}`); }
    for (let i = 0; i < k.main.n * 3; i++) if (!Number.isFinite(k.main.p[i])) { errors.push(`${b.key} (${part}): a corner is not a number`); break; }
    if (full) (counts[b.key] ||= {})[part] = k.main.m / 3; S.bag(k.main, part === 'big' ? 1 : 0); S.words(k.extra);
  }
  if (!q.bare) roof(S, b);
}

if (job.all) {   // build every design once without drawing anything: errors, and which ones are heavy
  const rowsOut = []; let n = 0;
  for (const b of buildings) { if (!DESIGN[b.key] || b.kind === 'construction') continue; n++; put(new Scene(), b, true); const c = counts[b.key], d = doorOf.get(b.key); rowsOut.push({ key: b.key, big: c.big, fine: c.fine, w: b.poly.reduce((s, p, i) => s + Math.hypot(p[0] - b.poly[(i + 1) % b.poly.length][0], p[1] - b.poly[(i + 1) % b.poly.length][1]), 0), posts: !DESIGN[b.key].posts && d ? 'no posts given' : '' }); }
  console.log(`${n} designed buildings, ${buildings.length - n} without`); console.log('heaviest: ' + rowsOut.sort((a, b) => b.big + b.fine - a.big - a.fine).slice(0, 14).map((r) => `${r.key} ${r.big}+${r.fine}`).join(' | ')); console.log('big parts over 9000: ' + (rowsOut.filter((r) => r.big > 9000).map((r) => `${r.key} ${r.big}`).join(' | ') || 'none')); console.log('empty: ' + (rowsOut.filter((r) => r.big < 20).map((r) => `${r.key} ${r.big}`).join(' | ') || 'none'));
  console.log('without a design: ' + buildings.filter((b) => !DESIGN[b.key]).map((b) => b.key + (b.kind === 'construction' ? ' (building site)' : '')).join(' | ')); console.log('errors: ' + (errors.join(' | ') || 'none')); process.exit(0);
}
// ---- drawing
const SS = job.fine || 1.5, W = Math.round(900 * SS), H = Math.round(560 * SS);
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a + (b - a) * t, fract = (x) => x - Math.floor(x);
function view(S, C, near = 0.06) {   // which triangle is seen in each dot, and how far away (1 / distance)
  const id = new Int32Array(W * H).fill(-1), zb = new Float32Array(W * H), f = H / 2 / Math.tan(C.f * Math.PI / 360), F = unit(sub(C.t, C.p)), R = unit(cross(F, [0, 1, 0])), U = cross(R, F), P = S.p, E = C.p, hx = W / 2, hy = H / 2;
  const q = new Float64Array(9), poly = [];
  for (let i = 0; i < S.n; i++) {
    for (let j = 0; j < 3; j++) { const x = P[i * 9 + j * 3] - E[0], y = P[i * 9 + j * 3 + 1] - E[1], z = P[i * 9 + j * 3 + 2] - E[2]; q[j * 3] = x * R[0] + y * R[1] + z * R[2]; q[j * 3 + 1] = x * U[0] + y * U[1] + z * U[2]; q[j * 3 + 2] = x * F[0] + y * F[1] + z * F[2]; }
    if (q[2] < near && q[5] < near && q[8] < near) continue; poly.length = 0; const B = S.board[i];
    const uv = B ? ((B & 1) ? [[0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 0], [1, 1]]) : null;
    for (let j = 0; j < 3; j++) { const k = (j + 1) % 3, az = q[j * 3 + 2], bz = q[k * 3 + 2], a = [q[j * 3], q[j * 3 + 1], az, uv ? uv[j][0] : 0, uv ? uv[j][1] : 0]; if (az >= near) poly.push(a); if ((az >= near) !== (bz >= near)) { const t = (near - az) / (bz - az); poly.push([mix(a[0], q[k * 3], t), mix(a[1], q[k * 3 + 1], t), near, uv ? mix(a[3], uv[k][0], t) : 0, uv ? mix(a[4], uv[k][1], t) : 0]); } }
    for (let j = 1; j < poly.length - 1; j++) {
      const a = poly[0], b = poly[j], c = poly[j + 1], ax = hx + f * a[0] / a[2], ay = hy - f * a[1] / a[2], bx = hx + f * b[0] / b[2], by = hy - f * b[1] / b[2], cx = hx + f * c[0] / c[2], cy = hy - f * c[1] / c[2], D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay); if (D >= -1e-9) continue;   // looks away
      const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 0.5)), x1 = Math.min(W - 1, Math.floor(Math.max(ax, bx, cx) - 0.5)), y0 = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 0.5)), y1 = Math.min(H - 1, Math.floor(Math.max(ay, by, cy) - 0.5)), ia = 1 / a[2], ib = 1 / b[2], ic = 1 / c[2];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const px = x + 0.5, py = y + 0.5, wb = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / D, wc = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / D, wa = 1 - wb - wc; if (wa < 0 || wb < 0 || wc < 0) continue;
        const z = wa * ia + wb * ib + wc * ic, o = y * W + x; if (z <= zb[o]) continue;
        if (B && !ink(S.boards[(B >> 1) - 1], (wa * ia * a[3] + wb * ib * b[3] + wc * ic * c[3]) / z, (wa * ia * a[4] + wb * ib * b[4] + wc * ic * c[4]) / z)) continue; zb[o] = z; id[o] = i; }
    }
  }
  return { id, zb, f, F, R, U };
}
// the sun of that hour (moveSun in src/world.js, KEYS in src/daynight.js)
function daylight(h) {
  const st = (x, a, b) => smooth(a, b, x), east = h < 5.25 ? 0 : 1 - st(h, 11.7, 12.7), dir = unit([mix(-52, 50, east), 50 - 20 * (1 - st(h, 6.2, 8.6)) * (h > 5.25 ? 1 : 0) - 20 * st(h, 16.2, 18.2) * (1 - st(h, 19, 19.6)), -42]);
  const text = fs.readFileSync(path.join(ROOT, 'src/daynight.js'), 'utf8').replace(/\r/g, ''), KEYS = new Function(text.slice(text.indexOf('const KEYS = ['), text.indexOf('];', text.indexOf('const KEYS = [')) + 2) + 'return KEYS;')();
  let i = 0; while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++; const A = KEYS[i], B = KEYS[i + 1], t = Math.max(0, Math.min(1, (h - A[0]) / (B[0] - A[0] || 1))), col = (k) => { const a = rgb(A[k]), b = rgb(B[k]); return a.map((v, j) => mix(v, b[j], t)); }, num = (k) => mix(A[k], B[k], t);
  return { dir, top: col(1), hor: col(2), sky: col(4), gnd: col(5), hk: num(6) / Math.PI, sun: col(7), sk: num(8) / Math.PI, exp: num(9), dark: num(10) };
}
function shadows(S, L, c, R) {   // how near the sun each spot of a fine grid is covered
  const N = 1800, z = new Float32Array(N * N).fill(-1e9), D = L.dir, X = unit(cross([0, 1, 0], D)), Y = cross(D, X), k = N / (2 * R), at = (x, y, w) => { x -= c[0]; w -= c[1]; return [(x * X[0] + y * X[1] + w * X[2]) * k + N / 2, (x * Y[0] + y * Y[1] + w * Y[2]) * k + N / 2, x * D[0] + y * D[1] + w * D[2]]; };
  for (let i = 0; i < S.n; i++) { if (!S.cast[i]) continue; const p = S.p, o = i * 9, a = at(p[o], p[o + 1], p[o + 2]), b = at(p[o + 3], p[o + 4], p[o + 5]), d = at(p[o + 6], p[o + 7], p[o + 8]), E = (b[0] - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (b[1] - a[1]); if (Math.abs(E) < 1e-9) continue;
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], d[0]))), x1 = Math.min(N - 1, Math.floor(Math.max(a[0], b[0], d[0]))), y0 = Math.max(0, Math.ceil(Math.min(a[1], b[1], d[1]))), y1 = Math.min(N - 1, Math.floor(Math.max(a[1], b[1], d[1])));
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const wb = ((x - a[0]) * (d[1] - a[1]) - (d[0] - a[0]) * (y - a[1])) / E, wd = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / E, wa = 1 - wb - wd; if (wa < 0 || wb < 0 || wd < 0) continue; const h = wa * a[2] + wb * b[2] + wd * d[2], j = y * N + x; if (h > z[j]) z[j] = h; } }
  return (x, y, w) => { const [u, v, h] = at(x, y, w); let s = 0; for (const [i, j] of [[0, 0], [1.4, 0], [0, 1.4], [-1.4, 0], [0, -1.4]]) { const a = Math.round(u + i), b = Math.round(v + j); if (a < 0 || b < 0 || a >= N || b >= N || z[b * N + a] < h + 0.03) s++; } return s / 5; };
}
// the patterns of src/design.js (stone, brick, lattice, sheet, tiles, glass), written out here once more
const dh = (x, y) => { let a = fract(x * 0.1031), b = fract(y * 0.1031), c = fract(x * 0.1031); const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33); a += d; b += d; c += d; return fract((a + b) * c); };
const dn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g); return mix(mix(dh(i, j), dh(i + 1, j), f), mix(dh(i, j + 1), dh(i + 1, j + 1), f), g); };
const rows = (x, y, bx, by, vary, gap, px) => { const r = Math.floor(y / by), u = x / bx + dh(r, 3.7) * 7; let c = Math.floor(u); const fx = u - c, fy = fract(y / by), w = 0.22 * (dh(c, r + 9) - 0.5); if (fx < w) c--; const e = Math.min(Math.min(Math.abs(fx - w), 1 - fx + Math.max(0, w)) * bx, Math.min(fy, 1 - fy) * by), t = (1 + (dh(c, r) - 0.5) * vary) * mix(0.72, 1, smooth(gap, gap + px + 0.006, e)) * (1 + 0.1 * (fy - 0.5)); return mix(t, 0.95, smooth(0.3, 0.8, px / by)); };
const out = new Float64Array(6);   // colour factor (3) and own light (3)
function pattern(code, x, y, z, nx, ny, nz, look, px, vx, vy, vz, dark) {
  const ax = Math.sin(look), az = Math.cos(look), lx = az, lz = -ax, s = x * lx + z * lz, o = x * ax + z * az, nl = Math.abs(nx * lx + nz * lz), na = Math.abs(nx * ax + nz * az); let qx, qy;
  if (Math.abs(ny) > 0.8) { if (nl > na + 0.1) { qx = o; qy = s; } else { qx = s; qy = o; } } else if (nl > 0.7) { qx = o; qy = y; } else { qx = s; qy = y + (Math.abs(ny) > 0.25 ? o : 0); }
  const run = x + z, soft = 0.94 + 0.12 * dn(run * 0.55, y * 0.7), room = Math.max(0, code - 8) / 240; let m = 1; out[3] = out[4] = out[5] = 0; out[0] = out[1] = out[2] = 1;
  if (code === 0) m = soft * (1 - 0.07 * smooth(0.5, 0.9, dn(run * 2.6, 3 + Math.floor(y))));
  else if (code === 1) m = soft * rows(qx, qy, 0.30, 0.14, 0.42, 0.010, px) * (0.94 + 0.12 * dn(qx * 21, qy * 21));
  else if (code === 2) m = soft * rows(qx, qy, 0.28, 0.13, 0.2, 0.005, px);
  else if (code === 3) m = soft * rows(qx, qy, 0.12, 0.045, 0.22, 0.003, px);
  else if (code === 4) { const gx = fract(qx / 0.15) - 0.5, gy = fract(qy / 0.15) - 0.5; let h = 1 - smooth(0.30, 0.33 + px / 0.15, Math.hypot(gx, gy)); h = Math.max(h, 1 - smooth(0.10, 0.13 + px / 0.15, Math.hypot(Math.abs(gx) - 0.5, Math.abs(gy) - 0.5))); h = mix(h, 0.34, smooth(0.25, 0.7, px / 0.15)); m = mix(1, 0.17 + 0.16 * gy, h); }
  else if (code === 5) m = soft * mix(0.84 + 0.24 * (0.5 + 0.5 * Math.sin(qx * 62.8)), 0.96, smooth(0.02, 0.06, px));
  else if (code === 6) { const far = smooth(0.03, 0.09, px), w = 0.5 + 0.5 * Math.sin(qx * 52), t = fract(qy / 0.17); m = soft * mix((0.8 + 0.25 * w) * (0.78 + 0.27 * smooth(0, 0.3, t)) * (0.9 + 0.2 * dh(Math.floor(qx * 8.28), Math.floor(qy / 0.17))), 0.94, far); }
  else if (code === 7) m = soft * rows(qx, qy, 0.52, 0.36, 0.2, 0.012, px);
  else if (room > 1.005 && room < 1.012) m = soft * rows(qx, qy, 0.4, 0.075, 0.24, 0.006, px);
  else if (room > 1.005) { const k = 0.25 + 2.2 * smooth(0.25, 0.9, dark); out[3] = out[4] = out[5] = -k; }   // a lamp: times its own colour
  else { const vn = vx * nx + vy * ny + vz * nz, rx = vx - 2 * vn * nx, ry = vy - 2 * vn * ny, rz = vz - 2 * vn * nz, tops = 0.13 + 0.09 * Math.sin(rx * 8 + x * 0.4) * Math.sin(rz * 7 + z * 0.4) + 0.05 * dn(rx * 24, rz * 24), day = 1 - 0.93 * dark, k = smooth(0.1, 0.7, ry), g = smooth(tops, tops + 0.05, ry), fres = 0.10 + 0.6 * Math.pow(1 - Math.abs(vn), 3), blind = fract(room * 7.7) >= 0.62 ? 1 : 0;
    m = mix(0.55, 1.5, blind * (fract(qy) >= fract(room * 3.1) * 0.7 ? 1 : 0)); const on = (room <= 0.46 ? 1 : 0) * mix(0.35, 0.95, fract(room * 5.3)) * smooth(0.25, 0.9, dark) * (0.8 + 0.3 * smooth(0, 1, fract(qy))), cold = fract(room * 13.7) >= 0.2;
    const seen = [mix(0.07, mix(0.62, 0.20, k), g), mix(0.13, mix(0.74, 0.38, k), g), mix(0.05, mix(0.82, 0.62, k), g)], lamp = cold ? [0.70, 0.84, 0.86] : [1, 0.60, 0.22]; for (let i = 0; i < 3; i++) out[3 + i] = seen[i] * fres * day + lamp[i] * on; }
  out[0] = out[1] = out[2] = m;
  if (code < 8) { const d = smooth(0.7, 0.05, y) * (0.3 + 0.4 * dn(run * 1.7, 9)); out[0] *= mix(1, 0.72, d); out[1] *= mix(1, 0.68, d); out[2] *= mix(1, 0.60, d); }
}
// the game's own colour curve (src/main.js), then to screen numbers
const ENC = Uint8Array.from({ length: 4097 }, (_, i) => { const v = i / 4096; return Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); });
function show(r, g, b, e, D, o) {
  r *= e * 1.08; g *= e * 1.08; b *= e * 1.08; const l = r * 0.2126 + g * 0.7152 + b * 0.0722; r = Math.max(0, mix(l, r, 1.14)); g = Math.max(0, mix(l, g, 1.14)); b = Math.max(0, mix(l, b, 1.14)); const t = smooth(0.02, 0.5, l); r *= mix(0.93, 1.035, t); g *= mix(0.98, 1, t); b *= mix(1.12, 0.95, t);
  const p = Math.max(r, g, b), s = 0.72; if (p > s) { const d = 1 - s, n = 1 - d * d / (p + d - s), k = 1 / (0.16 * (p - n) + 1); r = mix(n, r * n / p, k); g = mix(n, g * n / p, k); b = mix(n, b * n / p, k); }
  D[o] = ENC[Math.max(0, Math.min(4096, r * 4096 | 0))]; D[o + 1] = ENC[Math.max(0, Math.min(4096, g * 4096 | 0))]; D[o + 2] = ENC[Math.max(0, Math.min(4096, b * 4096 | 0))];
}
const GRASS = rgb('#6f8b40'), DRY = rgb('#8f8256'), ROAD = rgb('#77757a'), FOOT = rgb('#b3a08c'), BRICK = rgb('#a58a78'), DRIVE = rgb('#a8a195');
// each square of the map remembers which roads are near it, so a dot of grass need not ask all of them
function groundAt(G, x, z) {
  const key = Math.floor(x / 2) * 4096 + Math.floor(z / 2); let near = (G.cells ||= new Map()).get(key);
  if (!near) { near = []; const mx = (Math.floor(x / 2) + 0.5) * 2, mz = (Math.floor(z / 2) + 0.5) * 2; for (const r of G.ways) for (let i = 0; i < r.pts.length - 1; i++) { const q = [r, ...r.pts[i], ...r.pts[i + 1]]; if (toLine(q, mx, mz) < r.w / 2 + (r.walkW || 0) + 2.2) near.push(q); } G.cells.set(key, near); }
  let best = null; for (const q of near) { const r = q[0], d = toLine(q, x, z) - r.w / 2; if (d < 0 && r.kind !== 'foot') return ROAD; if (d < 0 || (r.walks && r.walks.length && d < r.walkW)) best = FOOT; else if (!best && r.kind !== 'foot' && d < 0.7) best = DRY; }
  if (best === FOOT) return FOOT;
  for (const p of G.paved) if (pointInPoly(x, z, p.poly)) return p.kind === 'asphalt' ? ROAD : p.kind === 'drive' ? DRIVE : BRICK;
  for (const d of G.doors) { if ((DESIGN[d.b.key] || {}).walk) continue; const a = (x - d.at[0]) * d.n[0] + (z - d.at[1]) * d.n[1], s = (x - d.at[0]) * d.n[1] - (z - d.at[1]) * d.n[0]; if (d.to && a > 0 && a < d.to && Math.abs(s) < 0.9) return BRICK; }
  return best || GRASS;
}
const toLine = (q, x, z) => { const dx = q[3] - q[1], dz = q[4] - q[2], t = Math.max(0, Math.min(1, ((x - q[1]) * dx + (z - q[2]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - q[1] - t * dx, z - q[2] - t * dz); };
function paint(S, G, L, sh, C, ghosts) {
  const Q = view(S, C), T = ghosts.n ? view(ghosts, C) : null, D = Buffer.alloc(W * H * 3), { f, F, R, U, id, zb } = Q, E = C.p;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const o = y * W + x, a = (x + 0.5 - W / 2) / f, b = (H / 2 - y - 0.5) / f; let vx = F[0] + R[0] * a + U[0] * b, vy = F[1] + R[1] * a + U[1] * b, vz = F[2] + R[2] * a + U[2] * b; let d = zb[o] ? 1 / zb[o] : Infinity, i = id[o]; const gd = vy < 0 ? -E[1] / vy : Infinity; let r, g, bl;
    if (gd < d && gd < 400) { d = gd; i = -2; } const len = Math.hypot(vx, vy, vz), X = E[0] + vx * d, Y = E[1] + vy * d, Z = E[2] + vz * d;
    if (i === -1) { const t = Math.pow(smooth(0, 0.75, Math.max(0, vy / len)), 0.6); r = mix(L.hor[0], L.top[0], t); g = mix(L.hor[1], L.top[1], t); bl = mix(L.hor[2], L.top[2], t); const k = 1 - 0.8 * L.dark; r *= k; g *= k; bl *= k; }
    else { let nx = 0, ny = 1, nz = 0, cr, cg, cb, er = 0, eg = 0, eb = 0;
      if (i === -2) { const c = groundAt(G, X, Z), v = 0.9 + 0.2 * dn(X * 1.3, Z * 1.3); cr = c[0] * v; cg = c[1] * v; cb = c[2] * v; }
      else { nx = S.nn[i * 3]; ny = S.nn[i * 3 + 1]; nz = S.nn[i * 3 + 2]; cr = S.c[i * 3]; cg = S.c[i * 3 + 1]; cb = S.c[i * 3 + 2]; const B = S.board[i];
        if (B) { const t = S.boards[(B >> 1) - 1], p = S.p, k = i * 9, f1 = B & 1, e = [p[k + 3] - p[k], p[k + 4] - p[k + 1], p[k + 5] - p[k + 2]], h = [p[k + 6] - p[k], p[k + 7] - p[k + 1], p[k + 8] - p[k + 2]], w = [X - p[k], Y - p[k + 1], Z - p[k + 2]], across = f1 ? [e[0] - h[0], e[1] - h[1], e[2] - h[2]] : e, upw = f1 ? h : [h[0] - e[0], h[1] - e[1], h[2] - e[2]], c = ink(t, dot(w, across) / dot(across, across), dot(w, upw) / dot(upw, upw)) || [0.5, 0.5, 0.5]; cr = c[0]; cg = c[1]; cb = c[2]; er = cr * 0.42 * L.dark; eg = cg * 0.4 * L.dark; eb = cb * 0.34 * L.dark; }
        else { const vn = Math.abs(vx * nx + vy * ny + vz * nz) / len; pattern(S.code[i], X, Y, Z, nx, ny, nz, S.look[i], d / f / (vn + 0.15), vx / len, vy / len, vz / len, L.dark); cr *= out[0]; cg *= out[1]; cb *= out[2]; if (out[3] < 0) { er = -cr * out[3]; eg = -cg * out[4]; eb = -cb * out[5]; } else { er = out[3]; eg = out[4]; eb = out[5]; }
          if (L.dark > 0.02 && S.code[i] < 8) for (const q of G.lamps) { const ux = q[0] - X, uy = q[1] - Y, uz = q[2] - Z, rr = ux * ux + uy * uy + uz * uz + 0.04, k = q[3] * Math.max(0, nx * ux + ny * uy + nz * uz) / Math.sqrt(rr) / (1 + rr * 0.3) * smooth(0.25, 0.9, L.dark); er += cr * 0.8 * k; eg += cg * 0.93 * k; eb += cb * k; } } }
      const nl = nx * L.dir[0] + ny * L.dir[1] + nz * L.dir[2], lit = nl > 0 ? nl * L.sk * sh(X + nx * 0.05, Y + ny * 0.05, Z + nz * 0.05) : 0, k = (0.5 * ny + 0.5);
      r = cr * (L.sun[0] * lit + mix(L.gnd[0], L.sky[0], k) * L.hk) + er; g = cg * (L.sun[1] * lit + mix(L.gnd[1], L.sky[1], k) * L.hk) + eg; bl = cb * (L.sun[2] * lit + mix(L.gnd[2], L.sky[2], k) * L.hk) + eb; }
    if (T && T.zb[o] && 1 / T.zb[o] < d) { const t = T.id[o], k = 0.55 + 0.45 * Math.max(0, ghosts.nn[t * 3 + 1]), q = 0.3; r = mix(r, ghosts.c[t * 3] * k * L.hk * 2.2, q); g = mix(g, ghosts.c[t * 3 + 1] * k * L.hk * 2.2, q); bl = mix(bl, ghosts.c[t * 3 + 2] * k * L.hk * 2.2, q); }
    show(r, g, bl, L.exp, D, o * 3);
  }
  return D;
}

const C8 = 'N NE E SE S SW W NW'.split(' '), way = (n) => C8[(Math.round(Math.atan2(n[0], -n[1]) * 4 / Math.PI) + 8) % 8], find = (q) => buildings.find((b) => b.key === q) || buildings.find((b) => b.key.toLowerCase().includes(q.toLowerCase()));
const LEAF = rgb('#4f7f2a'), ball = new THREE.IcosahedronGeometry(1, 1).toNonIndexed().attributes.position.array;
for (const J of job.jobs) {
  const centre = J.key ? find(J.key) : null; if (J.key && !centre) { console.log('no such building: ' + J.key); continue; }
  const [cx, cz] = centre ? kit.centroid(centre.poly) : J.at, S = new Scene(), ghosts = new Scene(), L = daylight(J.hour), reach = centre ? Math.max(...centre.poly.map((p) => Math.hypot(p[0] - cx, p[1] - cz))) : 10, far = (b) => Math.min(...b.poly.map((p) => Math.hypot(p[0] - cx, p[1] - cz)));
  for (const b of buildings) { const d = far(b); if (b.kind === 'construction' || d > reach + 45) continue; put(S, b, b === centre || (!centre && d < 25)); }
  for (const t of trees) { if (Math.hypot(t[0] - cx, t[1] - cz) > reach + 26) continue; const r = t[2], y = 1.4 + r * 0.75; for (let i = 0; i < ball.length; i += 9) { const q = []; for (let j = 0; j < 9; j += 3) q.push(t[0] + ball[i + j] * r, y + ball[i + j + 1] * r * 0.55, t[1] + ball[i + j + 2] * r); ghosts.add(...q, 0, ball[i + 1], 0, ...LEAF, 0, 0, 0); } ghosts.geo(new THREE.BoxGeometry(0.3, y, 0.3).translate(t[0], y / 2, t[1]), '#5a4632'); }
  const close = (pts, m) => pts.some(([x, z]) => Math.hypot(x - cx, z - cz) < m), G = { ways: roads.filter((r) => r.kind !== 'highway' && r.pts.some(([x, z], i) => { const q = r.pts[i + 1]; if (!q) return false; const dx = q[0] - x, dz = q[1] - z, t = Math.max(0, Math.min(1, ((cx - x) * dx + (cz - z) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(cx - x - t * dx, cz - z - t * dz) < reach + 45; })), paved: PAVED.filter((p) => close(p.poly, reach + 40)), doors: DOORS.filter((d) => close([d.at], reach + 40)), lamps: [] };
  for (const d of G.doors) { const q = DESIGN[d.b.key] || {}, [s, o, y] = q.lamp || [q.door || 0, 1.3, 1.2]; G.lamps.push([d.mid[0] + d.n[1] * s + d.n[0] * o, y, d.mid[1] - d.n[0] * s + d.n[1] * o, 1]); }
  let front = null, walls = [];
  if (centre) { const P = centre.poly, sg = Math.sign(kit.area(P)) || 1; walls = P.map((a, i) => { const c = P[(i + 1) % P.length]; return { i, L: Math.hypot(c[0] - a[0], c[1] - a[1]), m: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2], n: kit.edgeNormal(P, i, sg) }; }); const d = doorOf.get(centre.key); front = walls[0]; if (d) for (const w of walls) if (Math.hypot(w.m[0] - d.mid[0], w.m[1] - d.mid[1]) < 0.01) front = w;
    if (!job.quiet) console.log(`${centre.key}: height ${centre.h} = ${floorsOf(centre.h)} floors, road ${d && d.to ? d.to.toFixed(1) + ' out from the front wall' : 'not straight in front'}; walls ` + walls.map((w) => `${w === front ? 'FRONT ' : ''}w${w.i}: ${w.L.toFixed(1)} ${way(w.n)} (${w.m.map((v) => v.toFixed(0))})`).join('; ')); }
  tick(S.n + ' triangles made, ' + ghosts.n + ' of trees'); const sh = shadows(S, L, [cx, cz], reach + 24); tick('shadows');
  for (const v of J.views) { const w = v.wall === undefined || v.wall === null ? front : walls[v.wall], at = (q) => v.map ? q : [w.m[0] + w.n[1] * q[0] + w.n[0] * q[2], q[1], w.m[1] - w.n[0] * q[0] + w.n[1] * q[2]]; fs.writeFileSync(v.out, paint(S, G, L, sh, { p: at(v.p), t: at(v.t), f: v.f }, job.trees === false ? new Scene() : ghosts)); tick('a picture'); }
}
console.log('triangles (big, fine): ' + Object.entries(counts).map(([k, v]) => `${k} ${v.big || 0}, ${v.fine || 0}`).join(' | ')); console.log('errors: ' + (errors.join(' | ') || 'none')); console.log(`size ${W} ${H}`);
