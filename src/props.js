// Small life around campus: the J.N. Tata statue, bus stop, post box, cycle repair stand, kiosks,
// parked cycles and scooters, street lamps, the Sarvam gazebo, goalposts and the campus wall.
// Everything that repeats (cycles, lamps...) is instanced so tablets stay smooth.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, box, cyl, shadowed, centroid, faceToward, edgeNormal, area, FONT } from './kit.js?v=270102215313';
import { trees, CLEAR } from './art.js?v=270102215313';
import { points, roads, buildings, lawns, BOUNDARY, g } from './data.js?v=270102215313';
import { isTouch } from './controls.js?v=270102215313';
import { pointInPoly } from './util.js?v=270102215313';
import { loadModel, instanceModel } from './models.js?v=270102215313';
import { NIGHT } from './buildings.js?v=270102215313';
import { LIGHTS, DESIGN } from './design.js?v=270102215313';
import { DOORS } from './doors.js?v=270102215313';

const UP = new THREE.Vector3(0, 1, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);

// nearest road (not a footpath) to a point: returns its direction angle and which side we are on
function nearestRoad(x, z, gates = false) {   // gates: paths count, highways (outside the wall) don't
  let best = { d: Infinity, ang: 0, nx: 0, nz: 1 };
  for (const r of roads) {
    if (gates ? r.kind === 'highway' : r.kind === 'foot') continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const qx = ax + t * dx, qz = az + t * dz, d = Math.hypot(x - qx, z - qz);
      if (d < best.d) best = { d, ang: Math.atan2(dx, dz), nx: (x - qx) / (d || 1), nz: (z - qz) / (d || 1), w: r.w, qx, qz };
    }
  }
  return best;
}
// a group at (x, z) whose local +Z faces the nearest road. If the map point sits on the road itself,
// the prop is moved to the roadside so it never blocks the way.
function facingRoad(x, z) {
  let r = nearestRoad(x, z);
  const keep = r.w / 2 + 2.4;
  if (r.d < keep) {
    let nx = r.nx, nz = r.nz;
    if (r.d < 0.05) { nx = Math.cos(r.ang); nz = -Math.sin(r.ang); } // exactly on the centre line: pick a side
    x = r.qx + nx * keep; z = r.qz + nz * keep;
    r = nearestRoad(x, z);
  }
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(-r.nx, -r.nz);
  return g;
}
const inBuilding = (x, z) => buildings.some((b) => pointInPoly(x, z, b.poly));
// true if (x, z) is on any road or footpath (with a little margin)
function onAnyPath(x, z) {
  for (const r of roads) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      if (Math.min(ax, bx) - 5 > x || Math.max(ax, bx) + 5 < x || Math.min(az, bz) - 5 > z || Math.max(az, bz) + 5 < z) continue;
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      if (Math.hypot(x - ax - t * dx, z - az - t * dz) < r.w / 2 + 0.5) return true;
    }
  }
  return false;
}

// ---------------------------------------------------------------- one-off props
// The Founder's memorial (Gilbert Bayes, 1922): J.N. Tata in bronze holding a small Main Building, on a tall pedestal
// with curved steps, two seated figures at its sides and a bronze rail with a lamp in front. He faces the Main Building.
function statue(root, colliders, polys) {
  const [x, z] = points['Tata statue'];
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const soft = (geo, color, px = 0, py = 0, pz = 0, parent = g) => { const m = shadowed(new THREE.Mesh(geo, mat(color, { flatShading: false, roughness: 0.6 }))); m.position.set(px, py, pz); parent.add(m); return m; };
  const STONE = '#e6d6b4', STONE2 = '#d3c09a', BRONZE = '#6e4f3a', BRONZE2 = '#8a6446';
  for (let i = 0; i < 3; i++) { const r = 3.3 - i * 0.62; soft(new THREE.CylinderGeometry(r, r + 0.05, 0.22, 40), i % 2 ? STONE2 : STONE, 0, 0.11 + i * 0.22, 0.35); }
  g.add(box(2.1, 0.45, 2.0, STONE2, 0, 0.66, 0)); g.add(box(1.55, 2.3, 1.45, STONE, 0, 1.11, 0)); g.add(box(1.9, 0.22, 1.8, STONE2, 0, 3.4, 0)); g.add(box(1.3, 0.2, 1.2, STONE, 0, 3.62, 0));
  g.add(box(0.95, 1.05, 0.06, BRONZE2, 0, 1.75, 0.74));                                        // the inscription tablet
  for (const sx of [-1, 1]) {
    g.add(box(0.95, 1.25, 1.2, STONE, sx * 1.4, 0.66, 0)); g.add(box(1.05, 0.14, 1.3, STONE2, sx * 1.4, 1.9, 0));   // wing walls
    soft(new THREE.CapsuleGeometry(0.21, 0.42, 6, 14), BRONZE, sx * 1.4, 2.42, 0.1); soft(new THREE.SphereGeometry(0.16, 16, 12), BRONZE, sx * 1.4, 2.93, 0.12);
    soft(new THREE.CapsuleGeometry(0.16, 0.4, 6, 12).rotateX(Math.PI / 2 - 0.2), BRONZE, sx * 1.4, 2.16, 0.36);
    soft(new THREE.TorusGeometry(0.16, 0.03, 8, 24), BRONZE2, sx * 0.62, 1.06, 2.05);          // the rail with its rings
  }
  soft(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 10).rotateZ(Math.PI / 2), BRONZE2, 0, 1.26, 2.05); soft(new THREE.CylinderGeometry(0.035, 0.035, 2.4, 10).rotateZ(Math.PI / 2), BRONZE2, 0, 0.86, 2.05);
  soft(new THREE.SphereGeometry(0.13, 14, 10), '#ffcf5a', 0, 1.46, 2.05); soft(new THREE.ConeGeometry(0.12, 0.24, 12), BRONZE2, 0, 1.3, 2.05);
  // Tata: long coat, beard, Parsi hat, the little Main Building in his hands
  soft(new THREE.CylinderGeometry(0.27, 0.42, 1.25, 18), BRONZE, 0, 4.42, 0); soft(new THREE.SphereGeometry(0.31, 18, 12).scale(1.12, 0.9, 0.85), BRONZE, 0, 5.03, 0);
  soft(new THREE.SphereGeometry(0.2, 18, 14), BRONZE, 0, 5.46, 0.02); soft(new THREE.SphereGeometry(0.15, 14, 10).scale(1, 1.2, 0.8), BRONZE, 0, 5.33, 0.11); soft(new THREE.CylinderGeometry(0.17, 0.2, 0.26, 16), BRONZE2, 0, 5.68, 0);
  for (const sx of [-1, 1]) { const arm = soft(new THREE.CapsuleGeometry(0.095, 0.5, 5, 10), BRONZE, sx * 0.29, 4.82, 0.2); arm.rotation.set(-1.05, 0, sx * -0.35); }
  g.add(box(0.5, 0.13, 0.17, BRONZE2, 0, 4.72, 0.46)); g.add(box(0.1, 0.32, 0.1, BRONZE2, 0, 4.85, 0.46));
  // the wide wall behind him, a pavilion at each end with a bronze panel and a planter on its roof
  for (const s of [-1, 1]) {
    const w = box(3.6, 1.25, 0.4, STONE, s * 2.95, 0, -1.35); w.rotation.y = s * -0.16; g.add(w); const cp = box(3.8, 0.14, 0.56, STONE2, s * 2.95, 1.25, -1.35); cp.rotation.y = s * -0.16; g.add(cp);
    g.add(box(2.3, 0.3, 1.7, STONE2, s * 5.5, 0, -0.75)); g.add(box(2.0, 1.75, 1.35, STONE, s * 5.5, 0.3, -0.75)); g.add(box(2.4, 0.2, 1.75, STONE2, s * 5.5, 2.05, -0.75)); g.add(box(2.1, 0.22, 1.45, '#8c5a40', s * 5.5, 2.25, -0.75));
    g.add(box(1.35, 1.15, 0.05, '#4a3a38', s * 5.5, 0.6, -0.06)); g.add(box(1.0, 0.8, 0.06, BRONZE2, s * 5.5, 0.78, -0.05));
    for (const e of [-0.82, 0.82]) soft(new THREE.CylinderGeometry(0.12, 0.13, 1.6, 12), STONE2, s * 5.5 + e, 1.15, 0.0);
    g.add(box(1.35, 1.15, 0.05, STONE2, s * 5.5, 0.6, -1.45));
  }
  // terraces of flowers curving round the steps: violet, red, white and gold (as in every photo of the memorial)
  const beds = [], fl = [], prof = [[3.45, 0.02], [3.45, 0.66], [3.9, 0.64], [3.92, 0.5], [4.38, 0.48], [4.4, 0.34], [4.86, 0.32], [4.88, 0.18], [5.4, 0.16], [5.45, 0]].map(([r, y]) => new THREE.Vector2(r, y));
  for (const s of [-1, 1]) beds.push(new THREE.LatheGeometry(prof, 26, s > 0 ? 0.36 : -1.2, 0.84).translate(0, 0, 0.35));
  for (const s of [-1, 1]) for (const a of [s > 0 ? 0.36 : -1.2, s > 0 ? 1.2 : -0.36]) {   // closed ends
    beds.push(new THREE.ShapeGeometry(new THREE.Shape([...prof, new THREE.Vector2(3.45, 0)])).toNonIndexed().rotateY(a - Math.PI / 2).translate(0, 0, 0.35)); }
  const bed = shadowed(new THREE.Mesh(mergeGeometries(beds.map((b) => (b.index ? b.toNonIndexed() : b))), mat('#5c8a42', { flatShading: false, side: THREE.DoubleSide }))); g.add(bed);
  const ROWS = [[3.6, 0.72, ['#8f6fd8', '#a58be6', '#7a5cc6'], 0.13], [3.78, 0.71, ['#8f6fd8', '#a58be6'], 0.12], [4.08, 0.55, ['#d9304c', '#e8415f'], 0.12], [4.26, 0.55, ['#e8415f', '#f06a86'], 0.12], [4.56, 0.39, ['#fff6ea', '#ffffff'], 0.11], [4.74, 0.39, ['#fff6ea', '#ffe9f0'], 0.11], [5.04, 0.23, ['#ffb82e', '#ffcf4d'], 0.11], [5.24, 0.22, ['#ffcf4d', '#ff9f38'], 0.11]];
  for (const [r, y, cols, k] of ROWS) for (const s of [-1, 1]) { const n = Math.round(r * 0.8 / (isTouch ? 0.12 : 0.085)); for (let i = 0; i < n; i++) { const a = s * (0.38 + (i + Math.random()) / n * 0.8), rr = r + (Math.random() - 0.5) * 0.2; fl.push([Math.sin(a) * rr, y + Math.random() * 0.07, 0.35 + Math.cos(a) * rr, k * (0.45 + Math.random() * 0.35), Math.random() < 0.12 ? '#6f9c4a' : cols[i % cols.length]]); } }
  // planters on the pavilions, and a flower hedge along the back, facing the road
  for (const s of [-1, 1]) for (let i = 0; i < 70; i++) fl.push([s * 5.5 + (Math.random() - 0.5) * 1.9, 2.56, -0.75 + (Math.random() - 0.5) * 1.25, 0.085, ['#8f6fd8', '#ffcf4d', '#4f8a3c', '#e8415f'][i % 4]]);
  g.add(box(8.4, 0.5, 0.7, '#5c8a42', 0, 0, -2.1));
  for (let i = 0; i < 120; i++) fl.push([(Math.random() - 0.5) * 8.2, 0.54 + Math.random() * 0.06, -2.1 + (Math.random() - 0.5) * 0.6, 0.11, ['#e8415f', '#ffcf4d', '#fff6ea', '#ff7fa8', '#8f6fd8'][i % 5]]);
  const fm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), mat('#ffffff', { flatShading: false }), fl.length), fc = new THREE.Color();
  fl.forEach(([fx, fy, fz, k, col], i) => { fm.setMatrixAt(i, _m.compose(_p.set(fx, fy, fz), _q.identity(), new THREE.Vector3(k, k * 0.85, k))); fm.setColorAt(i, fc.set(col)); });
  fm.receiveShadow = true; fm.computeBoundingSphere(); g.add(fm);
  root.add(g);
  polys.push([[-6.7, -2.4], [6.7, -2.4], [6.7, 0.6], [5.4, 2.6], [3.4, 4.9], [1.6, 5.8], [1.5, 3.8], [-1.5, 3.8], [-1.6, 5.8], [-3.4, 4.9], [-5.4, 2.6], [-6.7, 0.6]].map(([px, pz]) => [x + px, z + pz]));
  forecourt(root, polys);
}

// Stone balustrade along the lawn side of the forecourt, with clipped hedges and red and pink flowers behind it
// (walk videos, 0:20 to 2:10). Gaps are left where the paths come through.
function forecourt(root, polys) {
  const STONE = mat('#e3d2ad', { flatShading: false }), CAPS = mat('#f0e3c4', { flatShading: false }), HEDGE = mat('#5f9446', { flatShading: false });
  const runs = [[[91, -56.6], [107.2, -56.6]], [[123.8, -56.6], [141.5, -56.6]]];
  const balls = [], posts = [], rails = [], flowers = [];
  const put = (list, x, y, z, sx, sy, sz, ry = 0) => list.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), ry), new THREE.Vector3(sx, sy, sz)));
  const inst = (geo, m, list, cast = true) => { const im = new THREE.InstancedMesh(geo, m, list.length); list.forEach((k, i) => im.setMatrixAt(i, k)); im.castShadow = cast; im.receiveShadow = true; im.computeBoundingSphere(); root.add(im); return im; };
  const caps = [], hedge = [];
  for (const [[ax, az], [bx, bz]] of runs) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.round(L / 3.2), ry = -Math.atan2(bz - az, bx - ax);
    for (let i = 0; i <= n; i++) { const t = i / n; put(posts, ax + (bx - ax) * t, 0.5, az + (bz - az) * t, 0.42, 1.0, 0.42, ry); put(caps, ax + (bx - ax) * t, 1.05, az + (bz - az) * t, 0.54, 0.12, 0.54, ry); }
    put(rails, (ax + bx) / 2, 0.88, (az + bz) / 2, L, 0.13, 0.3, ry); put(rails, (ax + bx) / 2, 0.12, (az + bz) / 2, L, 0.2, 0.34, ry);
    const k = Math.round(L / 0.46); for (let i = 0; i < k; i++) { const t = (i + 0.5) / k; put(balls, ax + (bx - ax) * t, 0.51, az + (bz - az) * t, 1, 1, 1); }
    put(hedge, (ax + bx) / 2, 0.36, az - 1.25, L - 0.6, 0.72, 0.85, ry);
    for (let i = 0; i < L * 5; i++) put(flowers, ax + 0.5 + Math.random() * (L - 1), 0.72 + Math.random() * 0.08, az - 1.25 + (Math.random() - 0.5) * 0.7, 0.7 + Math.random() * 0.6, 0.7, 0.7 + Math.random() * 0.6);
    polys.push([[ax, az - 1.8], [bx, bz - 1.8], [bx, bz + 0.25], [ax, az + 0.25]]);
  }
  const lathe = new THREE.LatheGeometry([[0.06, -0.3], [0.1, -0.27], [0.055, -0.2], [0.115, -0.04], [0.06, 0.16], [0.09, 0.26], [0.06, 0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 8);
  inst(lathe, STONE, balls); inst(new THREE.BoxGeometry(1, 1, 1), STONE, posts); inst(new THREE.BoxGeometry(1, 1, 1), CAPS, caps); inst(new THREE.BoxGeometry(1, 1, 1), CAPS, rails); inst(new THREE.BoxGeometry(1, 1, 1), HEDGE, hedge);
  const fl = inst(new THREE.IcosahedronGeometry(0.11, 0), mat('#ffffff', { flatShading: false }), flowers, false), c = new THREE.Color(), pal = ['#e8415f', '#ff7fa8', '#ffd25e', '#fff3e2', '#e8415f'];
  for (let i = 0; i < flowers.length; i++) fl.setColorAt(i, c.set(pal[i % pal.length]));
}

function busStop(root, colliders) {
  const [x, z] = points['Bus stop'];
  const g = facingRoad(x, z);
  for (const sx of [-2.4, 2.4]) g.add(box(0.15, 2.6, 0.15, '#3a5f7d', sx, 0, 0.6));
  g.add(box(5.4, 0.2, 2.0, '#2f9e83', 0, 2.6, 0));
  g.add(box(5.0, 1.8, 0.1, '#cfe6ee', 0, 0.5, -0.35));
  g.add(box(4.0, 0.15, 0.7, '#8a6a4a', 0, 0.55, 0));
  root.add(g);
  loadModel('bus_stop').then((m) => {
    if (!m) return;
    for (const o of g.children) o.visible = false;
    m.traverse((o) => { if (o.userData && o.userData.sign) o.visible = false; });   // the words on it were invented: a plain blue edge instead
    m.scale.setScalar(1.45); g.add(m);
  });
  colliders.push({ x: g.position.x, z: g.position.z, r: 1.6 });
}

function postBox(root, colliders) {
  const [x, z] = points['Post box'];
  const g = facingRoad(x, z);
  g.add(cyl(0.38, 0.38, 1.3, '#d7262e', 14));
  const top = shadowed(new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#d7262e'))); top.position.y = 1.3; g.add(top);
  g.add(box(0.4, 0.06, 0.06, '#1b1b1b', 0, 1.05, 0.37));
  root.add(g);
  colliders.push({ x: g.position.x, z: g.position.z, r: 0.5 });
}

// A small campus shop, like the kiosks in the campus tour video: cream walls, a counter under a half-raised rolling shutter, shelves with goods, and a
// red tiled or a blue-grey sheet roof that comes forward over the counter on two thin posts. Nothing is written on it: no photo shows a name.
// All its parts are one mesh, each with its own colour. more(block, round): what makes this shop different
const paint = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
function kiosk(root, colliders, name, { wall = '#e9dcbf', roof = '#b9614a', tiled = true, goods = ['#b8433c', '#d9a441', '#4f7f9a', '#6b8f4e', '#e6e0d2'] } = {}, more = () => {}) {
  if (!points[name]) return;
  const g = facingRoad(...points[name]), parts = [];
  const put = (geo, color) => { const q = geo.index ? geo.toNonIndexed() : geo, n = q.attributes.position.count, c = new THREE.Color(color), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } q.setAttribute('color', new THREE.BufferAttribute(a, 3)); q.deleteAttribute('uv'); parts.push(q); };
  const block = (w, h, d, color, x, y, z, tilt = 0) => put(new THREE.BoxGeometry(w, h, d).rotateX(tilt).translate(x, y + h / 2, z), color);   // y: its foot, +z: towards the road
  const round = (r0, r1, h, color, x, y, z, seg = 10) => put(new THREE.CylinderGeometry(r1, r0, h, seg).translate(x, y + h / 2, z), color);
  block(2.9, 0.09, 2.7, '#a9a294', 0, 0, 0.4);                                                              // the floor it stands on
  block(2.3, 1.46, 0.08, wall, 0, 0.09, -0.76); for (const s of [-1, 1]) block(0.08, 1.4, 1.52, wall, s * 1.11, 0.09, 0); block(0.52, 1.36, 0.08, wall, -0.89, 0.09, 0.72);
  block(2.34, 0.3, 0.1, '#8f4a3c', 0, 0.05, -0.77); for (const s of [-1, 1]) block(0.1, 0.3, 1.54, '#8f4a3c', s * 1.115, 0.05, 0);   // a darker foot all round
  block(1.66, 0.52, 0.3, wall, 0.3, 0.09, 0.62); block(1.72, 0.05, 0.44, '#8a6648', 0.3, 0.61, 0.66);          // the counter
  block(2.1, 1.3, 0.02, '#3b3733', 0, 0.1, -0.7); for (let i = 0; i < 3; i++) { block(1.96, 0.03, 0.24, '#7b6650', 0.02, 0.44 + i * 0.3, -0.57); for (let j = 0; j < 9; j++) block(0.15, 0.13 + ((i * 7 + j * 5) % 4) * 0.03, 0.14, goods[(i * 3 + j * 2) % goods.length], -0.84 + j * 0.215, 0.47 + i * 0.3, -0.56); }
  block(1.64, 0.32, 0.05, '#98a2a6', 0.3, 1.1, 0.72); for (let i = 0; i < 5; i++) block(1.64, 0.014, 0.07, '#79858a', 0.3, 1.12 + i * 0.06, 0.725); block(1.7, 0.12, 0.17, '#879196', 0.3, 1.4, 0.7);   // the shutter
  const T = 0.16, y = (z) => 1.56 - Math.tan(T) * (z - 0.3);                                                 // the roof slopes down to the road
  block(2.84, 0.05, 2.5, roof, 0, 1.56, 0.3, T); for (let i = 0; i < (tiled ? 12 : 18); i++) { if (tiled) block(2.88, 0.03, 0.05, '#a3523d', 0, y(-0.84 + i * 0.208) + 0.045, -0.84 + i * 0.208, T); else block(0.05, 0.03, 2.5, '#8b9ba6', -1.36 + i * 0.16, 1.605, 0.3, T); }
  for (const s of [-1.28, 1.28]) block(0.07, y(1.42) - 0.08, 0.07, '#6b6f70', s, 0.09, 1.42);
  more(block, round, put); const m = shadowed(new THREE.Mesh(mergeGeometries(parts), paint)); g.add(m); root.add(g);
  colliders.push({ x: g.position.x, z: g.position.z, r: 1.4 });
  return g;
}

function gazebo(root, colliders) {
  const park = lawns.find((l) => l.name === 'park -276,268');
  if (!park) return;
  const [x, z] = centroid(park.poly);
  const g = new THREE.Group(); g.position.set(x, 0, z);
  g.add(cyl(2.2, 2.3, 0.3, '#d8d1c2', 8));
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; g.add(cyl(0.12, 0.12, 2.3, '#c0392b', 6, Math.cos(a) * 1.8, 0.3, Math.sin(a) * 1.8)); }
  const roof = shadowed(new THREE.Mesh(new THREE.ConeGeometry(2.7, 1.4, 6), mat('#c0392b'))); roof.position.y = 3.3; g.add(roof);
  root.add(g);
  colliders.push({ x, z, r: 2.3 });
}

function goalposts(root) {
  const ground = lawns.find((l) => l.surface === 'dirt');
  if (!ground) return;
  const xs = ground.poly.map((p) => p[0]), zs = ground.poly.map((p) => p[1]);
  const cz = (Math.min(...zs) + Math.max(...zs)) / 2;
  for (const x of [Math.min(...xs) + 2.5, Math.max(...xs) - 2.5]) {
    const g = new THREE.Group(); g.position.set(x, 0, cz);
    for (const s of [-1.6, 1.6]) g.add(box(0.14, 1.3, 0.14, '#f7f7f2', 0, 0, s));
    g.add(box(0.14, 0.14, 3.34, '#f7f7f2', 0, 1.3, 0));
    root.add(g);
  }
}

// the cycle repair shop: a sheet roof, tyres on the wall and in a pile, a tool box, a foot pump
function repairStand(root, colliders) {
  kiosk(root, colliders, 'Bicycle Repair Shop', { wall: '#cfd3cf', roof: '#9fb0ba', tiled: false, goods: ['#2f3133', '#8a8f92', '#b8433c', '#3c6f9c', '#55585a'] }, (block, round, put) => {
    const tyre = (x, y, z, flat) => put(new THREE.TorusGeometry(0.27, 0.035, 5, 16)[flat ? 'rotateX' : 'rotateY'](Math.PI / 2).translate(x, y, z), '#232425');
    for (const [y, z] of [[1.05, -0.35], [1.02, 0.25], [0.55, -0.1]]) tyre(1.2, y, z, false); for (let i = 0; i < 4; i++) tyre(-1.1, 0.13 + i * 0.07, 1.15, true);
    block(0.42, 0.18, 0.22, '#3c6f9c', 0.75, 0.09, 1.2); block(0.42, 0.03, 0.04, '#c9ccce', 0.75, 0.3, 1.2); round(0.03, 0.03, 0.42, '#b8433c', 0.2, 0.09, 1.25, 6); block(0.22, 0.03, 0.03, '#2f3133', 0.2, 0.51, 1.25);
  });
}

// ---------------------------------------------------------------- instanced things
const BIKE = 0.7;   // parked cycles and scooters are drawn at the same scale as the rider's cycle
function bikeGeometries() {
  // a toy bicycle pointing along local Z: two wheels, a frame, a seat and a handlebar
  const wheel = (z) => new THREE.TorusGeometry(0.42, 0.06, 5, 14).rotateY(Math.PI / 2).translate(0, 0.42, z);
  const bar = (len, y, z, rx) => new THREE.CylinderGeometry(0.05, 0.05, len, 5).rotateX(rx).translate(0, y, z);
  const wheels = mergeGeometries([wheel(0.62), wheel(-0.62)]);
  const frame = mergeGeometries([
    bar(1.05, 0.78, 0.02, Math.PI / 2 - 0.12),      // top tube
    bar(0.8, 0.62, -0.3, 0.55),                      // seat tube
    bar(0.8, 0.62, 0.42, -0.45),                     // down tube
    bar(0.55, 1.0, 0.58, -0.25),                     // stem
    new THREE.BoxGeometry(0.2, 0.07, 0.34).translate(0, 1.1, -0.42),                       // seat
    new THREE.CylinderGeometry(0.04, 0.04, 0.6, 5).rotateZ(Math.PI / 2).translate(0, 1.25, 0.64), // handlebar
  ]);
  wheels.scale(BIKE, BIKE, BIKE); frame.scale(BIKE, BIKE, BIKE);
  return { wheels, frame };
}
function scooterGeometries() {
  const body = mergeGeometries([
    new THREE.BoxGeometry(0.5, 0.45, 1.2).translate(0, 0.55, -0.1),
    new THREE.BoxGeometry(0.45, 0.85, 0.22).translate(0, 0.75, 0.55),
    new THREE.BoxGeometry(0.75, 0.08, 0.08).translate(0, 1.2, 0.55),
  ]);
  const dark = mergeGeometries([
    new THREE.CylinderGeometry(0.26, 0.26, 0.16, 10).rotateZ(Math.PI / 2).translate(0, 0.26, 0.62),
    new THREE.CylinderGeometry(0.26, 0.26, 0.16, 10).rotateZ(Math.PI / 2).translate(0, 0.26, -0.55),
    new THREE.BoxGeometry(0.42, 0.12, 0.62).translate(0, 0.84, -0.25),
  ]);
  body.scale(BIKE, BIKE, BIKE); dark.scale(BIKE, BIKE, BIKE);
  return { body, dark };
}

// rows of parked things: [x, z, angle-of-the-row, count, spacing]
function parkingRows() {
  const rows = [];
  // parking spots: a row running along the road, on the roadside (never across it)
  const near = (name, n = 8) => {
    if (!points[name]) return;
    const [x, z] = points[name]; const r = nearestRoad(x, z);
    let nx = r.nx, nz = r.nz; if (r.d < 0.05) { nx = Math.cos(r.ang); nz = -Math.sin(r.ang); }
    const off = r.w / 2 + 1.5;
    rows.push([r.qx + nx * off, r.qz + nz * off, r.ang, n, 0.75]);
  };
  near('Parking near Nesara', 10); near('Parking near Library', 9);
  // [building, side, how many, distance off the wall, shift along the wall (fraction of its length)]
  // E Block: two long rows along its north front, onto Kabini's courtyard ("cycles parked everywhere")
  for (const [key, side, n, off = 1.6, along = 0.2] of [['E Block', [0, -1], 16],
    ['Girls hostel', [1, 0], 8], ['New Boys Hostel', [1, 0], 8], ['OPB', [1, 0], 8]]) {
    const b = buildings.find((bb) => bb.key === key); if (!b) continue;
    const f = faceToward(b.poly, side[0], side[1]);
    const tx = -f.n[1], tz = f.n[0];
    rows.push([f.mid[0] + f.n[0] * off + tx * f.len * along, f.mid[1] + f.n[1] * off + tz * f.len * along, Math.atan2(tx, tz), Math.min(n, Math.floor(f.len / 0.75)), 0.75]);
  }
  return rows;
}

// round raised seats built round a tree trunk (a "katte"), on paved courtyards
const SEATS = ['Kabini tree seat', 'E Block tree seat'];
const SEAT_R = 1.7;
function nearSeat(x, z) {
  return SEATS.some((n) => points[n] && Math.hypot(x - points[n][0], z - points[n][1]) < SEAT_R + 0.6);
}
function treeSeats(root, colliders) {
  for (const n of SEATS) {
    if (!points[n]) continue;
    const [x, z] = points[n];
    const g = new THREE.Group(); g.position.set(x, 0, z);
    g.add(cyl(SEAT_R, SEAT_R + 0.08, 0.42, '#a59d90', 20, 0, 0, 0));          // granite ring wall
    g.add(cyl(SEAT_R + 0.12, SEAT_R + 0.12, 0.08, '#c9c1b2', 20, 0, 0.42, 0)); // seat slab on top
    g.add(cyl(SEAT_R - 0.25, SEAT_R - 0.25, 0.04, '#6e5a44', 20, 0, 0.46, 0)); // soil inside
    g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    root.add(g);
    colliders.push({ x, z, r: SEAT_R + 0.1 });
  }
}

// Old concrete slabs, laid on a grid inside a 'slabs' lawn: some a shade lighter or darker, slightly
// shifted, and broken off at the edges (slabs near the edge go missing or are half-size). Instanced.
function slabYards(root) {
  const yards = lawns.filter((l) => l.surface === 'slabs');
  if (!yards.length) return;
  const S = 0.6, list = [];
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const edgeDist = (x, z, poly) => {
    let d = Infinity;
    for (let i = 0; i < poly.length; i++) {
      const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      d = Math.min(d, Math.hypot(x - ax - t * dx, z - az - t * dz));
    }
    return d;
  };
  for (const y of yards) {
    const xs = y.poly.map((p) => p[0]), zs = y.poly.map((p) => p[1]);
    for (let x = Math.min(...xs) + S / 2; x < Math.max(...xs); x += S + 0.05) {
      for (let z = Math.min(...zs) + S / 2; z < Math.max(...zs); z += S + 0.05) {
        if (!pointInPoly(x, z, y.poly) || inBuilding(x, z) || onAnyPath(x, z)) continue;
        const e = edgeDist(x, z, y.poly), r = rnd();
        if (e < 0.9 && r < 0.4) continue;                       // broken off at the edges
        const half = e < 1.4 && rnd() < 0.35;
        list.push([x + (rnd() - 0.5) * 0.06, z + (rnd() - 0.5) * 0.06, (rnd() - 0.5) * (e < 1.2 ? 0.25 : 0.05), half ? 0.55 : 1, 0.9 + rnd() * 0.16]);
      }
    }
  }
  const im = new THREE.InstancedMesh(new THREE.BoxGeometry(S, 0.05, S), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true }), list.length);
  const c = new THREE.Color();
  list.forEach(([x, z, a, k, tone], i) => {
    _q.setFromAxisAngle(UP, a); _m.compose(_p.set(x, 0.035, z), _q, _s.set(k, 1, k)); im.setMatrixAt(i, _m);
    im.setColorAt(i, c.set('#c9c2b4').multiplyScalar(tone));
  });
  _s.set(1, 1, 1);
  im.receiveShadow = true; root.add(im);
}

// cycles parked in rows across the slab yards (E Block's entrance: "a lot of cycles")
function yardBikes(bikes, COLORS) {
  for (const y of lawns.filter((l) => l.surface === 'slabs' && l.bikes)) {
    const xs = y.poly.map((p) => p[0]), zs = y.poly.map((p) => p[1]);
    let row = 0;
    for (let z = Math.min(...zs) + 0.7; z < Math.max(...zs) - 0.3; z += 1.5, row++) {
      let i = 0;
      for (let x = Math.min(...xs) + 0.4; x < Math.max(...xs); x += 0.62, i++) {
        if (!pointInPoly(x, z, y.poly) || inBuilding(x, z) || inBuilding(x, z + 0.5) || inBuilding(x, z - 0.5) || onAnyPath(x, z) || nearSeat(x, z) || nearTree(x, z)) continue;
        if (Math.sin(i * 12.9 + row * 7.7) > 0.8) continue;   // a few gaps
        bikes.push([x, z, Math.PI / 2 + Math.sin(i * 3.1 + row) * 0.12, COLORS[(i * 3 + row * 5) % COLORS.length]]);
      }
    }
  }
}
const nearTree = (x, z) => trees.some((t) => Math.abs(t[0] - x) < 0.9 && Math.abs(t[1] - z) < 0.9);

function parked(root, colliders) {
  const bikes = [], scooters = [];
  const COLORS = ['#e8473a', '#2f78c4', '#2a2a2a', '#ffd23f', '#2fa36b', '#8e44ad', '#1abc9c', '#e67e22'];
  yardBikes(bikes, COLORS);
  for (const [x, z, ang, n, sp] of parkingRows()) {
    const ax = Math.sin(ang), az = Math.cos(ang);
    for (let i = 0; i < n; i++) {
      const px = x + ax * (i - n / 2) * sp, pz = z + az * (i - n / 2) * sp;
      if (inBuilding(px, pz) || onAnyPath(px, pz) || nearSeat(px, pz)) continue;
      bikes.push([px, pz, ang + Math.PI / 2 + (Math.sin(i * 7.1) * 0.15), COLORS[(i * 5 + Math.abs(Math.round(x))) % COLORS.length]]);
    }
  }
  // scooters in front of Nesara and at Sarvam
  for (const [name, n] of [['Parking near Nesara', 5], ['Sarvam', 6], ['Juice Centre', 3]]) {
    if (!points[name]) continue;
    const [x, z] = points[name]; const r = nearestRoad(x, z);
    const ax = Math.sin(r.ang), az = Math.cos(r.ang);
    for (let i = 0; i < n; i++) {
      const px = x + ax * (i - n / 2) * 1.1 + r.nx * 2.2, pz = z + az * (i - n / 2) * 1.1 + r.nz * 2.2;
      if (!inBuilding(px, pz) && !onAnyPath(px, pz)) scooters.push([px, pz, r.ang + Math.PI / 2 + 0.25, ['#d7262e', '#f4f1ea', '#2f78c4', '#3b3b3b', '#7fc6a4'][i % 5]]);
    }
  }
  const color = new THREE.Color();
  const put = (geo, material, list, colorOf) => {
    const im = new THREE.InstancedMesh(geo, material, list.length);
    list.forEach(([x, z, a, c], i) => { _q.setFromAxisAngle(UP, a); _m.compose(_p.set(x, 0, z), _q, _s); im.setMatrixAt(i, _m); if (colorOf) im.setColorAt(i, color.set(colorOf(c))); });
    im.castShadow = true; im.receiveShadow = true; root.add(im);
  };
  const bg = bikeGeometries();
  put(bg.wheels, mat('#262626'), bikes);
  put(bg.frame, new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), bikes, (c) => c);
  const sg = scooterGeometries();
  put(sg.body, new THREE.MeshStandardMaterial({ roughness: 0.5, flatShading: true }), scooters, (c) => c);
  put(sg.dark, mat('#262626'), scooters);
  return bikes.length + scooters.length;
}

// street lamps along the main roads, alternating sides
function lamps(root, colliders) {
  const spots = [];
  for (const r of roads) {
    if ((r.kind !== 'main' && r.kind !== 'minor') || r.garden) continue;
    const small = r.kind === 'minor', gap = small ? 16 : 13, grey = small || r.earth || r.slim || r.walk === 'bands'; let carry = small ? 8 : 0, side = 1;   // small roads: a slim grey post every 32 m
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az); if (len < 0.01) continue;
      const dx = (bx - ax) / len, dz = (bz - az) / len;
      for (let d = gap - carry; d < len; d += gap) {
        const off = r.w / 2 + (r.walks && r.walks.includes(side) && r.walkW ? r.walkW + 0.4 : 0.8);
        const x = ax + dx * d + -dz * off * side, z = az + dz * d + dx * off * side;
        side = -side;
        const onRoad = nearestRoad(x, z); // skip spots that land on a crossing road
        if (onRoad.d < onRoad.w / 2 + 0.6 || CLEAR.some((c) => pointInPoly(x, z, c)) || !pointInPoly(x, z, BOUNDARY) || inBuilding(x, z) || spots.some(([sx, sz]) => Math.hypot(sx - x, sz - z) < 6)) continue;
        spots.push([x, z, Math.atan2(dz * side, -dx * side), grey]);
      }
      carry = (carry + len) % gap;
    }
  }
  const pole = new THREE.CylinderGeometry(0.07, 0.1, 3.6, 6).translate(0, 1.8, 0);
  const arm = new THREE.BoxGeometry(0.08, 0.08, 0.7).translate(0, 3.55, 0.3);
  const head = new THREE.BoxGeometry(0.34, 0.16, 0.5).translate(0, 3.5, 0.62);
  const poles = new THREE.InstancedMesh(mergeGeometries([pole, arm]), mat('#3c5a4a'), spots.length);
  const heads = new THREE.InstancedMesh(head, new THREE.MeshStandardMaterial({ color: '#f4f7f8', emissive: '#e4f0fa', emissiveIntensity: 0.35 }), spots.length);
  spots.forEach(([x, z, a], i) => { _q.setFromAxisAngle(UP, a); _m.compose(_p.set(x, 0, z), _q, _s); poles.setMatrixAt(i, _m); heads.setMatrixAt(i, _m); colliders.push({ x, z, r: 0.22 }); });
  poles.castShadow = true;
  root.add(poles, heads);
  // the Blender-made lamp post (models/lamp_post.glb) replaces these once it loads
  const ms = spots.map(([x, z, a]) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(UP, a), new THREE.Vector3(1.12, 1.12, 1.12)));
  // only the lamps near the camera are drawn (the whole campus has well over a thousand)
  let model = null, last = null;
  const plain = spots.map(([x, z, a]) => { _q.setFromAxisAngle(UP, a); return new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), _q.clone(), new THREE.Vector3(1, 1, 1)); });
  // at night: cold white pools of light on the ground under each lamp and in front of each entrance (Faaz's night videos, Jan 2027)
  const poolTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
    const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(222,236,244,0.66)'); gr.addColorStop(0.4, 'rgba(214,231,242,0.34)'); gr.addColorStop(0.72, 'rgba(208,228,241,0.1)'); gr.addColorStop(1, 'rgba(205,228,244,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const poolMat = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });   // offset: drawn over the road, whose strips are pulled forward too
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(12, 12).rotateX(-Math.PI / 2), poolMat, spots.length);
  pools.renderOrder = 2; pools.frustumCulled = false; root.add(pools);
  const poolM = spots.map(([x, z, a]) => new THREE.Matrix4().makeTranslation(x + Math.sin(a) * 1.3, 0.05, z + Math.cos(a) * 1.3));
  const ways = DOORS.map((d) => { const [s, o, y] = (DESIGN[d.b.key] || {}).lamp || [(DESIGN[d.b.key] || {}).door || 0, 1.3, Math.min(1.35, d.b.h * 0.7)]; return [d.mid[0] + d.n[1] * s + d.n[0] * o, y, d.mid[1] - d.n[0] * s + d.n[1] * o]; }), wayPools = new THREE.InstancedMesh(new THREE.PlaneGeometry(6, 6).rotateX(-Math.PI / 2), poolMat, ways.length);
  ways.forEach(([x, , z], i) => wayPools.setMatrixAt(i, _m.makeTranslation(x + DOORS[i].n[0] * 0.9, 0.072, z + DOORS[i].n[1] * 0.9))); wayPools.renderOrder = 2; wayPools.computeBoundingSphere(); root.add(wayPools);
  // and a soft glow round every lamp
  const tops = spots.map(([x, z, a, slim]) => { const o = slim ? 0.68 : 0.76; return [x + Math.sin(a) * o, slim ? 4.2 : 2.7, z + Math.cos(a) * o]; }), halo = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ size: 4.4, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false,
    map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, v] of [[0, 1], [0.08, 0.95], [0.15, 0.4], [0.38, 0.13], [1, 0]]) g.addColorStop(at, `rgba(226,240,252,${v})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() }));
  halo.geometry.setAttribute('position', new THREE.Float32BufferAttribute(tops.concat(ways).flat(), 3)); halo.geometry.setAttribute('color', new THREE.Float32BufferAttribute(tops.map(() => [1, 1, 1]).concat(ways.map(() => [0.5, 0.5, 0.5])).flat(), 3)); halo.renderOrder = 3; root.add(halo);
  // the nearest ones light the walls beside them (LIGHTS in src/design.js). Each fades in and out as it joins or leaves the list, so nothing jumps
  let lx = 1e9, lz = 1e9;
  function lightWalls(px, pz) {
    if (Math.hypot(px - lx, pz - lz) < 0.5) return; lx = px; lz = pz;
    for (const [list, from, n, force] of [[tops, 0, 6, 1.1], [ways, 6, 4, 1.9]]) {
      const best = [];   // the n + 1 nearest, in order
      for (const p of list) { const d = Math.hypot(p[0] - px, p[2] - pz); if (best.length > n && d >= best[n][0]) continue; let i = best.length; while (i > 0 && best[i - 1][0] > d) i--; best.splice(i, 0, [d, p]); if (best.length > n + 1) best.pop(); }
      const edge = best.length > n ? best[n][0] : 1e3; for (let i = 0; i < n; i++) if (best[i]) LIGHTS.value[from + i].set(...best[i][1], force * Math.min(1, (edge - best[i][0]) / 6)); else LIGHTS.value[from + i].w = 0;
    }
  }
  // the slim grey posts of the inner roads, on a base painted yellow and black
  const slim = (() => {
    const P = [], C = [], col = new THREE.Color(), put = (g, hex) => { const n = g.index ? g.toNonIndexed() : g; col.set(hex); for (let i = 0; i < n.attributes.position.count; i++) { P.push(n.attributes.position.getX(i), n.attributes.position.getY(i), n.attributes.position.getZ(i)); C.push(col.r, col.g, col.b); } };
    for (const [y, h, c] of [[0, 0.13, '#2b2b2d'], [0.13, 0.13, '#e0ae2c'], [0.26, 0.13, '#2b2b2d']]) put(new THREE.CylinderGeometry(0.13, 0.13, h, 10).translate(0, y + h / 2, 0), c);
    put(new THREE.CylinderGeometry(0.035, 0.055, 4.0, 7).translate(0, 2.3, 0), '#b9bdbd'); put(new THREE.BoxGeometry(0.05, 0.05, 0.62).translate(0, 4.28, 0.28), '#b9bdbd');
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.computeVertexNormals();
    const im = new THREE.InstancedMesh(g, new THREE.MeshLambertMaterial({ vertexColors: true }), spots.length); im.castShadow = true; im.frustumCulled = false; root.add(im);
    const hd = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.05, 0.42).translate(0, 4.25, 0.66), new THREE.MeshLambertMaterial({ color: '#eef0ee', emissive: '#e4f0fa', emissiveIntensity: 0 }), spots.length); hd.frustumCulled = false; root.add(hd);
    return [im, hd];
  })();
  let bulbMats = null;
  function pack(px, pz, R) {
    const sets = (model ? model.map((im) => [im, ms, 0]) : [[poles, plain, 0], [heads, plain, 0]]).concat([[pools, poolM, 2], [slim[0], plain, 1], [slim[1], plain, 1]]);
    for (const [im, mats, which] of sets) {   // which: 0 the green posts, 1 the grey ones, 2 both
      let j = 0;
      for (let i = 0; i < spots.length; i++) {
        if (which < 2 && !!spots[i][3] !== !!which) continue;
        const dx = spots[i][0] - px, dz = spots[i][1] - pz;
        if (dx * dx + dz * dz > R * R) continue;
        im.setMatrixAt(j++, mats[i]);
      }
      im.count = j; im.instanceMatrix.needsUpdate = true;
    }
    last = { px, pz, R };
  }
  instanceModel(root, 'lamp_post', ms).then((parts) => { if (parts) { poles.visible = false; heads.visible = false; model = parts; last = null; } });
  return (px, pz, range = 1) => {
    const on = NIGHT.k > 0.02; poolMat.opacity = NIGHT.k; halo.material.opacity = NIGHT.k; pools.visible = wayPools.visible = halo.visible = on; if (on) lightWalls(px, pz);
    if (model && !bulbMats) bulbMats = model.map((im) => im.material).filter((m) => /bulb|lamp_glass|light/i.test(m.name));
    for (const m of bulbMats || []) { m.emissive = m.emissive || new THREE.Color(); m.emissive.set('#e4f0fa'); m.emissiveIntensity = 0.2 + NIGHT.k * 2.2; }
    heads.material.emissiveIntensity = 0.35 + NIGHT.k * 2; slim[1].material.emissiveIntensity = NIGHT.k * 2.4;
    const R = (isTouch ? 105 : 150) * Math.max(1, range);
    if (!last || Math.hypot(px - last.px, pz - last.pz) > 10 || Math.abs(R - last.R) > 5) pack(px, pz, R);
  };
}

// Road name boards, like the ones on campus (walk video 16:56): a teal board with white letters and a red and blue corner,
// standing on one green post. At the start and end of each named road and every ~110 units along it. Each name's board is
// made once and shared; boards only show near the camera.
function nameBoard(name) {
  const c = document.createElement('canvas'), W = 640, H = 176; c.width = W; c.height = H; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  const draw = () => {
    const x = c.getContext('2d'); x.fillStyle = '#158a78'; x.fillRect(0, 0, W, H);
    x.fillStyle = '#23509a'; x.beginPath(); x.moveTo(W, 0); x.lineTo(W - 92, 0); x.lineTo(W, 120); x.fill();
    x.fillStyle = '#c8402f'; x.beginPath(); x.moveTo(W, H); x.lineTo(W - 62, H); x.lineTo(W, 84); x.fill();
    x.fillStyle = '#ffffff'; x.fillRect(0, 0, W, 7); x.fillRect(0, H - 7, W, 7);
    x.textAlign = 'left'; x.textBaseline = 'middle'; let z = 74; do { x.font = `700 ${z}px ${FONT}`; z -= 2; } while (x.measureText(name).width > W - 128 && z > 20); x.fillText(name, 34, H / 2 + 4); t.needsUpdate = true;
  };
  draw(); if (document.fonts) document.fonts.load(`700 40px ${FONT}`).then(draw).catch(() => {});
  const face = new THREE.MeshLambertMaterial({ map: t }), side = mat('#0f6f61');
  return shadowed(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.43, 0.05), [side, side, side, side, face, face]));
}
function roadSigns(root) {
  const texCache = new Map(), signs = [];
  const post = new THREE.CylinderGeometry(0.045, 0.045, 1.12, 8).translate(0, 0.56, 0);
  const postMat = mat('#1f6e50');
  for (const r of roads) {
    if (r.kind === 'highway' || /^(main|minor|foot) |'$|^Connects|Subway/.test(r.name)) continue;
    const name = r.name.replace(/ \d+$/, '').replace(/ Rd$/, ' Road');
    const cum = [0];
    for (let i = 1; i < r.pts.length; i++) cum.push(cum[i - 1] + Math.hypot(r.pts[i][0] - r.pts[i - 1][0], r.pts[i][1] - r.pts[i - 1][1]));
    const L = cum[cum.length - 1];
    if (L < 12) continue;
    const at = [3, ...(L > 140 ? Array.from({ length: Math.floor(L / 110) - 0 }, (_, k) => (k + 1) * 110).filter((s) => s < L - 20) : []), L - 3];
    at.forEach((s, j) => {
      let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
      const a = r.pts[i - 1], b = r.pts[i], seg = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / seg;
      const dx = (b[0] - a[0]) / seg, dz = (b[1] - a[1]) / seg, side = j % 2 ? 1 : -1, off = r.w / 2 + (r.garden ? 2.0 : r.walkW ? r.walkW + 0.45 : 0.9);
      const x = a[0] + (b[0] - a[0]) * t - dz * off * side, z = a[1] + (b[1] - a[1]) * t + dx * off * side;
      if (inBuilding(x, z)) return;
      const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.atan2(dx, dz) + Math.PI / 2;
      g.add(shadowed(new THREE.Mesh(post, postMat)));
      if (!texCache.has(name)) texCache.set(name, nameBoard(name));
      const bd = texCache.get(name).clone(); bd.position.y = 1.3; g.add(bd);
      g.visible = false; root.add(g); signs.push(g);
    });
  }
  return (px, pz) => { for (const g of signs) g.visible = Math.abs(g.position.x - px) < 55 && Math.abs(g.position.z - pz) < 55; };
}

// granite compound wall all round the campus (data BOUNDARY: the IISc wall from OpenStreetMap), with a gap
// wherever a road goes through it (the gates). It also stops the cycle leaving the campus.
function campusWall(root, polys) {
  const parts = [];
  const n = BOUNDARY.length;
  for (let i = 0; i < n; i++) {
    const [ax, az] = BOUNDARY[i], [bx, bz] = BOUNDARY[(i + 1) % n];
    const len = Math.hypot(bx - ax, bz - az), ang = Math.atan2(bz - az, bx - ax);
    if (len < 0.05) continue;
    const steps = Math.ceil(len / 4);
    for (let k = 0; k < steps; k++) {
      const tm = (k + 0.5) / steps;
      const x = ax + (bx - ax) * tm, z = az + (bz - az) * tm;
      const r = nearestRoad(x, z, true);
      if (r.d < r.w / 2 + 1.2) continue;                     // a gate: the road goes through
      const seg = len / steps;
      const w = new THREE.BoxGeometry(seg + 0.05, 1.3, 0.5).translate(0, 0.65, 0).rotateY(-ang).translate(x, 0, z);
      const c = new THREE.BoxGeometry(seg + 0.05, 0.16, 0.7).translate(0, 1.38, 0).rotateY(-ang).translate(x, 0, z);
      parts.push([w, c]);
      const ux = Math.cos(ang) * (seg / 2 + 0.05), uz = Math.sin(ang) * (seg / 2 + 0.05), nx = -Math.sin(ang) * 0.3, nz = Math.cos(ang) * 0.3;
      polys.push([[x - ux - nx, z - uz - nz], [x + ux - nx, z + uz - nz], [x + ux + nx, z + uz + nz], [x - ux + nx, z - uz + nz]]);
    }
  }
  if (!parts.length) return;
  root.add(shadowed(new THREE.Mesh(mergeGeometries(parts.map((p) => p[0])), mat('#9f9a91'))));
  root.add(shadowed(new THREE.Mesh(mergeGeometries(parts.map((p) => p[1])), mat('#e3dccb'))));
}


// The pre-primary school's little play park behind SBI: swings, a slide, a see-saw and a
// merry-go-round, with a chain-link fence on every side except the school side (south).
let linkTex = null;
function chainLinkMat() {
  if (!linkTex) {
    const c = document.createElement('canvas'); c.width = 32; c.height = 32; const x = c.getContext('2d');
    x.strokeStyle = '#c9ced2'; x.lineWidth = 2.5;
    x.beginPath(); x.moveTo(0, 16); x.lineTo(16, 0); x.lineTo(32, 16); x.lineTo(16, 32); x.closePath(); x.stroke(); // zigzag diamonds
    linkTex = new THREE.CanvasTexture(c); linkTex.wrapS = linkTex.wrapT = THREE.RepeatWrapping;
  }
  return new THREE.MeshStandardMaterial({ map: linkTex, alphaTest: 0.4, transparent: false, side: THREE.DoubleSide, roughness: 0.5, metalness: 0.3 });
}
function playPark(root, polys) {
  const park = lawns.find((l) => l.surface === 'play');
  if (!park) return;
  const poly = park.poly, s = Math.sign(area(poly)) || 1, H = 1.3;
  // fence: skip the edge that faces south, towards the school
  let schoolEdge = 0, best = -Infinity;
  poly.forEach((_, i) => { const n = edgeNormal(poly, i, s); if (n[1] > best) { best = n[1]; schoolEdge = i; } });
  const linkMat = chainLinkMat(), postMat = mat('#8c9296');
  poly.forEach((a, i) => {
    if (i === schoolEdge) return;
    const b = poly[(i + 1) % poly.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(len, H), linkMat);
    mesh.geometry.attributes.uv.array.forEach((v, k, arr) => { arr[k] = k % 2 ? v * H * 3 : v * len * 3; });
    mesh.position.set((a[0] + b[0]) / 2, H / 2, (a[1] + b[1]) / 2); mesh.rotation.y = -ang; mesh.castShadow = true;
    root.add(mesh);
    const rail = box(len, 0.07, 0.07, postMat); rail.position.set(mesh.position.x, H, mesh.position.z); rail.rotation.y = -ang; root.add(rail);
    const n = Math.max(1, Math.round(len / 1.6));
    for (let k = 0; k <= n; k++) { const t = k / n; root.add(cyl(0.05, 0.05, H + 0.05, '#8c9296', 6, a[0] + (b[0] - a[0]) * t, 0, a[1] + (b[1] - a[1]) * t)); }
  });
  polys.push(poly);
  // play things
  const [cx, cz] = centroid(poly);
  const g = new THREE.Group(); g.position.set(cx, 0, cz); root.add(g);
  // swing set
  for (const sx of [-1.6, 1.6]) for (const sz of [-0.5, 0.5]) { const leg = box(0.08, 2.0, 0.08, '#e8473a', sx, 0, sz - 1.6); leg.rotation.x = sz * 0.5; g.add(leg); }
  g.add(box(3.4, 0.1, 0.1, '#e8473a', 0, 1.9, -1.6));
  for (const sx of [-0.7, 0.7]) { g.add(box(0.03, 1.4, 0.03, '#555555', sx - 0.2, 0.5, -1.6), box(0.03, 1.4, 0.03, '#555555', sx + 0.2, 0.5, -1.6), box(0.5, 0.06, 0.25, '#ffd23f', sx, 0.5, -1.6)); }
  // slide: ladder, platform and a yellow chute
  g.add(box(0.7, 1.4, 0.7, '#2f78c4', 1.8, 0, 1.4));
  const chute = box(0.6, 0.06, 2.4, '#ffd23f', 1.8, 0.7, 2.9); chute.rotation.x = 0.62; g.add(chute);
  // see-saw
  g.add(box(0.2, 0.35, 0.2, '#6b6b6b', -1.8, 0, 1.5));
  const plank = box(2.6, 0.08, 0.26, '#2fa36b', -1.8, 0.35, 1.5); plank.rotation.z = 0.2; g.add(plank);
  // merry-go-round
  g.add(cyl(0.9, 0.9, 0.12, '#e67e22', 14, 0, 0.18, 0.6), cyl(0.05, 0.05, 0.7, '#555555', 6, 0, 0.3, 0.6));
}


// the small sand tennis court by the child care centre: white lines and a net
function tennisCourt(root) {
  const court = lawns.find((l) => l.surface === 'clay');
  if (!court) return;
  const xs = court.poly.map((p) => p[0]), zs = court.poly.map((p) => p[1]);
  const x0 = Math.min(...xs) + 0.5, x1 = Math.max(...xs) - 0.5, z0 = Math.min(...zs) + 0.6, z1 = Math.max(...zs) - 0.6;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, W = x1 - x0, L = z1 - z0;
  const line = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), mat('#fbf8ee')); m.position.set(x, 0.05, z); root.add(m); };
  line(W, 0.08, cx, z0); line(W, 0.08, cx, z1); line(0.08, L, x0, cz); line(0.08, L, x1, cz);
  line(W * 0.75, 0.08, cx, cz - L * 0.27); line(W * 0.75, 0.08, cx, cz + L * 0.27); line(0.08, L * 0.54, cx, cz);
  root.add(box(W + 0.6, 0.5, 0.04, mat('#f2f2f2', { transparent: true, opacity: 0.75 }), cx, 0, cz));
  for (const sx of [-1, 1]) root.add(cyl(0.05, 0.05, 0.55, '#3c5a4a', 6, cx + sx * (W / 2 + 0.3), 0, cz));
}

// The way into the UG area from Madhuka Marg (per Faaz): four stone steps up, then a raised paved path
// with the UG office on the left and the UG labs on the right. No cycles up here, so it is solid.
function ugSteps(root, polys) {
  const [x0, z0] = g(47.4, 469.8), [x1, z1] = g(50.8, 473.8), [, z2] = g(0, 498);
  const step = (z1 - z0) / 4, rise = 0.075, grp = new THREE.Group();
  for (let i = 0; i < 4; i++) {
    const za = z0 + i * step;
    grp.add(box(x1 - x0, rise * (i + 1), z2 - za, i % 2 ? '#d8ccb4' : '#cfc2a8', (x0 + x1) / 2, 0, (za + z2) / 2));
  }
  for (const sx of [x0 - 0.12, x1 + 0.12]) grp.add(box(0.24, 0.42, z2 - z0, '#a9a294', sx, 0, (z0 + z2) / 2));  // low side walls
  for (let k = 0; k < 4; k++) {  // potted plants along the path (from Faaz's photos of the UG labs)
    const pz = z1 + 1.5 + k * ((z2 - z1 - 3) / 3);
    grp.add(cyl(0.22, 0.17, 0.35, '#c2683a', 8, x0 + 0.35, 4 * rise, pz));
    grp.add(box(0.42, 0.34, 0.42, '#4f9a3c', x0 + 0.35, 4 * rise + 0.33, pz));
  }
  root.add(grp);
  polys.push([[x0 - 0.2, z0], [x1 + 0.2, z0], [x1 + 0.2, z2], [x0 - 0.2, z2]]);
}

function benches(root, colliders) {
  const spots = [];
  const st = points['Tata statue'];
  if (st) for (const dx of [-21, -15.5, 14, 19.5]) spots.push([st[0] + dx, st[1] - 5.4, 0]);   // along the balustrade, looking at the building
  const lib = points['Parking near Library'];
  if (lib) for (const dx of [6, 9]) spots.push([lib[0] + dx, lib[1] + 3.2, Math.PI]);
  const sv = points['Sarvam'];
  if (sv) for (const dz of [-6, -3.5]) spots.push([sv[0] - 7, sv[1] + dz, Math.PI / 2]);
  const ok = spots.filter(([x, z]) => !inBuilding(x, z) && !onAnyPath(x, z));
  const ms = ok.map(([x, z, a]) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(UP, a), new THREE.Vector3(1.6, 1.6, 1.6)));
  instanceModel(root, 'bench', ms);
  for (const [x, z] of ok) colliders.push({ x, z, r: 0.6 });
}

// palms in front of the UG office (first-week vlog: tall trees and palms right in front)
function palms(root, colliders) {
  const spots = [[56, 470.8], [66, 470.8], [78, 471.3]].map(([x, y]) => g(x, y));
  const ms = spots.map(([x, z], i) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(UP, i * 1.9), new THREE.Vector3(1.15, 1.15, 1.15)));
  instanceModel(root, 'palm', ms);
  for (const [x, z] of spots) colliders.push({ x, z, r: 0.3 });
}

export function buildProps(root) {
  const colliders = [], polys = [];
  statue(root, colliders, polys);
  playPark(root, polys);
  ugSteps(root, polys);
  tennisCourt(root);
  busStop(root, colliders);
  postBox(root, colliders);
  repairStand(root, colliders);
  kiosk(root, colliders, 'Medical Store', { goods: ['#f2f2ee', '#9fc0cf', '#e6e0d2', '#6fa08a', '#d6dde0'] });
  kiosk(root, colliders, 'Juice Centre', {}, (block, round) => {   // baskets of fruit and glasses on the counter, two stools in front
    for (const [x, c] of [[-0.3, '#e08a2c'], [0.05, '#d9b43a'], [0.4, '#7f9f3a']]) { round(0.1, 0.15, 0.1, '#9a7a4f', x, 0.66, 0.68); for (const [a, b] of [[-0.05, 0.02], [0.05, 0.03], [0, -0.05], [0, 0.01]]) round(0.03, 0.045, 0.07, c, x + a, 0.74 + (a === 0 && b > 0 ? 0.04 : 0), 0.68 + b, 6); }
    for (let i = 0; i < 4; i++) round(0.025, 0.035, 0.1, '#dfe8e6', 0.72 + i * 0.09, 0.66, 0.7, 6); for (const x of [-0.5, 0.35]) { round(0.13, 0.15, 0.03, '#b8433c', x, 0.36, 1.3); round(0.1, 0.06, 0.27, '#8a8f92', x, 0.09, 1.3, 6); } });
  gazebo(root, colliders);
  benches(root, colliders);
  palms(root, colliders);
  goalposts(root);
  treeSeats(root, colliders);
  slabYards(root);
  parked(root, colliders);
  const updateLamps = lamps(root, colliders);
  const updateSigns = roadSigns(root);
  campusWall(root, polys);
  return { colliders: colliders.filter((c) => c.r > 0), polys, update: (px, pz, range) => { updateLamps(px, pz, range); updateSigns(px, pz); } };
}
