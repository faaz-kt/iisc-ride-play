// Small toolbox shared by the world files: materials, text boards and polygon helpers.
// All positions here are GAME UNITS (1 unit = 2 real metres), x = east, z = south, y = up.
import * as THREE from 'three';

// ---------------------------------------------------------------- materials
const mats = new Map();
// Flat-shaded matte material, cached so the same colour is only made once.
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, flatShading: true, ...extra }));
  return mats.get(key);
}
// For things lying flat on the ground (roads, lawns): pushes them a little towards the camera so they don't flicker.
export function flatMat(color, offset, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -offset, polygonOffsetUnits: -offset, ...extra });
}
export function shadowed(m, cast = true, receive = true) { m.castShadow = cast; m.receiveShadow = receive; return m; }

export function box(w, h, d, color, x = 0, y = 0, z = 0) {
  const m = shadowed(new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color) : color));
  m.position.set(x, y + h / 2, z);
  return m;
}
export function cyl(rTop, rBot, h, color, seg = 10, x = 0, y = 0, z = 0) {
  const m = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), mat(color)));
  m.position.set(x, y + h / 2, z);
  return m;
}

// ---------------------------------------------------------------- text boards
export const FONT = '"Baloo 2", system-ui, sans-serif';
export function drawBoard(canvas, text, { bg = '#5b3a24', fg = '#ffd23f', size = 70, radius = 18, border = null, weight = 800 } = {}) {
  const x = canvas.getContext('2d');
  const w = canvas.width, h = canvas.height;
  x.clearRect(0, 0, w, h);
  if (bg) { x.fillStyle = bg; x.beginPath(); x.roundRect(4, 4, w - 8, h - 8, radius); x.fill(); }   // no bg: only the letters
  if (border) { x.strokeStyle = border; x.lineWidth = 6; x.beginPath(); x.roundRect(10, 10, w - 20, h - 20, Math.max(4, radius - 6)); x.stroke(); }
  x.fillStyle = fg; x.textAlign = 'center'; x.textBaseline = 'middle';
  const lines = text.split('\n'), n = lines.length;   // "\n" in the text starts a new line
  let s = size;   // the biggest letters that fit, both across and up
  do { x.font = `${weight} ${s}px ${FONT}`; s -= 2; } while ((lines.some((t) => x.measureText(t).width > w - 40) || s * n * 0.95 > h * 0.9) && s > 12);
  lines.forEach((t, i) => x.fillText(t, w / 2, h / 2 + s * 0.06 + (i - (n - 1) / 2) * s * 0.92));
}
const boards = []; // redrawn once the web font has loaded
export function textTexture(text, opts = {}) {
  const c = document.createElement('canvas'); c.width = opts.w || 512; c.height = opts.h || 128;
  drawBoard(c, text, opts);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  boards.push([c, text, opts, t]);
  return t;
}
if (document.fonts) document.fonts.load(`800 40px ${FONT}`).then(() => {
  for (const [c, text, opts, t] of boards) { drawBoard(c, text, opts); t.needsUpdate = true; }
}).catch(() => {});

// A flat sign facing local +Z. w, h in units.
export function signBoard(text, w, h, opts = {}) {
  const ratio = w / h;
  const texW = 1024, texH = Math.max(64, Math.round(texW / ratio));
  const map = textTexture(text, { w: texW, h: texH, ...opts });
  const mat = new THREE.MeshStandardMaterial({ map, transparent: true, roughness: 0.8, emissive: '#fff0d4', emissiveMap: map, emissiveIntensity: signGlow, alphaTest: opts.bg === null ? 0.3 : 0.02 });
  SIGNS.add(mat);
  return new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
}
// name boards stay readable after dark (src/daynight.js)
const SIGNS = new Set(); let signGlow = 0;
export function lightSigns(k) { const v = k * 0.42; if (Math.abs(v - signGlow) < 0.005) return; signGlow = v; for (const m of SIGNS) m.emissiveIntensity = v; }

// ---------------------------------------------------------------- polygon helpers
export function area(poly) {
  let a = 0;
  for (let i = 0; i < poly.length; i++) { const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length]; a += x1 * z2 - x2 * z1; }
  return a / 2;
}
export function perimeter(poly) {
  let p = 0;
  for (let i = 0; i < poly.length; i++) { const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length]; p += Math.hypot(x2 - x1, z2 - z1); }
  return p;
}
export function centroid(poly) {
  let cx = 0, cz = 0, a = 0;
  for (let i = 0; i < poly.length; i++) {
    const [x1, z1] = poly[i], [x2, z2] = poly[(i + 1) % poly.length];
    const f = x1 * z2 - x2 * z1; a += f; cx += (x1 + x2) * f; cz += (z1 + z2) * f;
  }
  if (Math.abs(a) < 1e-6) return [poly[0][0], poly[0][1]];
  return [cx / (3 * a), cz / (3 * a)];
}
// outward unit normal of edge i (from vertex i to i+1)
export function edgeNormal(poly, i, sign = Math.sign(area(poly)) || 1) {
  const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
  const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz) || 1;
  return sign > 0 ? [dz / L, -dx / L] : [-dz / L, dx / L];
}
// Grow (d > 0) or shrink (d < 0) a polygon by d units, with mitred corners.
export function offsetPoly(poly, d) {
  const s = Math.sign(area(poly)) || 1, n = poly.length, out = [];
  for (let i = 0; i < n; i++) {
    const [n1x, n1z] = edgeNormal(poly, (i - 1 + n) % n, s), [n2x, n2z] = edgeNormal(poly, i, s);
    const k = Math.max(0.3, 1 + n1x * n2x + n1z * n2z);
    out.push([poly[i][0] + d * (n1x + n2x) / k, poly[i][1] + d * (n1z + n2z) / k]);
  }
  return out;
}
// The edge that best faces a direction (dx, dz), preferring longer edges.
export function faceToward(poly, dx, dz) {
  const s = Math.sign(area(poly)) || 1;
  let best = null, bestScore = -Infinity;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const len = Math.hypot(bx - ax, bz - az);
    const [nx, nz] = edgeNormal(poly, i, s);
    const score = (nx * dx + nz * dz) * 3 + Math.min(len, 10) * 0.25;
    if (score > bestScore) { bestScore = score; best = { a: [ax, az], b: [bx, bz], mid: [(ax + bx) / 2, (az + bz) / 2], n: [nx, nz], len }; }
  }
  return best;
}
// A group sitting on that face, local +Z pointing out of the building, local +X along the wall.
export function groupOnFace(face, along = 0, out = 0) {
  const g = new THREE.Group();
  const [nx, nz] = face.n;
  const tx = -nz, tz = nx; // along the wall
  g.position.set(face.mid[0] + tx * along + nx * out, 0, face.mid[1] + tz * along + nz * out);
  g.rotation.y = Math.atan2(nx, nz);
  return g;
}

// ---------------------------------------------------------------- building geometry
// Walls of a polygon from y0 to y1. UV: u = metres along the wall / 2 (one texture tile = 2 units),
// v = height / vDiv (vDiv = one floor, or the whole height for full-height textures).
export function wallsGeo(poly, y0, y1, vDiv = 1, tileW = 2) {
  const s = Math.sign(area(poly)) || 1;
  const pos = [], nor = [], uv = [];
  let u = 0;
  for (let i = 0; i < poly.length; i++) {
    const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 1e-3) continue;
    const [nx, nz] = edgeNormal(poly, i, s);
    // start each wall on a whole tile so windows don't get cut at the corners
    u = Math.ceil(u - 1e-6);
    const u0 = u, u1 = u + len / tileW;
    const va = 0, vb = (y1 - y0) / vDiv;
    let quad = [[ax, y0, az, u0, va], [bx, y0, bz, u1, va], [bx, y1, bz, u1, vb], [ax, y1, az, u0, vb]];
    // wind so the front face looks outward
    const cx = (bz - az) * (y1 - y0) * -1, cz = (bx - ax) * (y1 - y0); // cross((b-a),(up)) without the y part
    if (cx * nx + cz * nz < 0) quad = [quad[1], quad[0], quad[3], quad[2]];
    for (const k of [0, 1, 2, 0, 2, 3]) { const q = quad[k]; pos.push(q[0], q[1], q[2]); nor.push(nx, 0, nz); uv.push(q[3], q[4]); }
    u = u1;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// Flat polygon at height y, facing up (or down).
export function capGeo(poly, y, down = false) {
  const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x, -z)));
  const g = new THREE.ShapeGeometry(shape);
  g.rotateX(down ? Math.PI / 2 : -Math.PI / 2);
  g.translate(0, y, 0);
  if (down) { g.scale(1, 1, -1); g.translate(0, 0, 0); }
  return g;
}
// Sloping band from an outer ring (at y0) up to an inner ring (at y1): a hip-roof look for any outline.
export function slopeGeo(outer, inner, y0, y1) {
  const pos = [];
  const n = outer.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const A = [outer[i][0], y0, outer[i][1]], B = [outer[j][0], y0, outer[j][1]];
    const C = [inner[j][0], y1, inner[j][1]], D = [inner[i][0], y1, inner[i][1]];
    pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // make every triangle face upward (fix winding where needed)
  const p = g.attributes.position.array;
  for (let t = 0; t < p.length; t += 9) {
    const ux = p[t + 3] - p[t], uy = p[t + 4] - p[t + 1], uz = p[t + 5] - p[t + 2];
    const vx = p[t + 6] - p[t], vy = p[t + 7] - p[t + 1], vz = p[t + 8] - p[t + 2];
    const ny = uz * vx - ux * vz;
    if (ny < 0) for (let k = 0; k < 3; k++) { const a = p[t + 3 + k]; p[t + 3 + k] = p[t + 6 + k]; p[t + 6 + k] = a; }
  }
  g.computeVertexNormals();
  return g;
}

// Soft dark ring on the ground around a building's foot: cheap "contact shadow".
let aoTex = null;
export function contactShadowGeo(poly, width = 1.1) {
  const outer = offsetPoly(poly, width);
  const pos = [], uv = [];
  for (let i = 0; i < poly.length; i++) {
    const j = (i + 1) % poly.length;
    const a = poly[i], b = poly[j], c = outer[j], d = outer[i];
    const quad = [[a, 0], [b, 0], [c, 1], [a, 0], [c, 1], [d, 1]];
    for (const [[x, z], v] of quad) { pos.push(x, 0, z); uv.push(0.5, v); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((_, k) => (k % 3 === 1 ? 1 : 0)), 3));
  return g;
}
export function contactShadowMat() {
  if (!aoTex) {
    const c = document.createElement('canvas'); c.width = 4; c.height = 64;
    const x = c.getContext('2d');
    // pictures are stuck on upside down: the bottom of this one touches the wall, so the dark end starts there.
    // Nearly black, or at night it would be lighter than the grass around it.
    const gr = x.createLinearGradient(0, 64, 0, 0);
    gr.addColorStop(0, 'rgba(6,10,4,0.4)'); gr.addColorStop(0.45, 'rgba(6,10,4,0.15)'); gr.addColorStop(1, 'rgba(6,10,4,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 4, 64);
    aoTex = new THREE.CanvasTexture(c);
  }
  return new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
}
