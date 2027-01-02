// People and campus dogs. Students walk along the footpaths and the edges of the roads; dogs lie about,
// stand, or trot a little. Only a pool of them exists, kept near the camera: when one ends up far away,
// it is moved to a fresh spot near the camera. Every body part is one instanced mesh, so the whole crowd
// costs a dozen draw calls.
import * as THREE from 'three';
import { roads, buildings } from './data.js?v=270102215313';
import { isTouch } from './controls.js?v=270102215313';
import { pointInPoly } from './util.js?v=270102215313';

const N_PEOPLE = isTouch ? 28 : 46, N_DOGS = isTouch ? 8 : 12, R0 = 70, R_SPAWN0 = 55;
// zoomed out in explore mode the crowd spreads over the whole view: bigger radius, more of them (up to these)
const MAX_PEOPLE = isTouch ? 70 : 160, MAX_DOGS = isTouch ? 18 : 40;
let R = R0, R_SPAWN = R_SPAWN0;
const SHIRTS = ['#e8473a', '#2f78c4', '#f2c230', '#2fa36b', '#ffffff', '#8e44ad', '#ff7a3d', '#23323d', '#d94f8a', '#5bc0de', '#c0392b', '#7f8c8d'];
const PANTS = ['#2c3e50', '#34495e', '#1f2a36', '#6d5a45', '#3b4a5a', '#c9b79c'];
const SKIN = ['#8d5a3b', '#a96c48', '#c58a62', '#6e4630', '#b77b55'];
const HAIR = ['#1b1410', '#2a1d16', '#3a2a1e', '#111111'];
const DOGC = ['#c98a4b', '#e2c49a', '#3a2c22', '#f2ebe0', '#8a5a34'];

// ---- walkable lines: footpaths in the middle, roads along their edges (both sides) ----
const lines = [];
for (const r of roads) {
  if (r.kind === 'highway') continue;
  const off = r.kind === 'foot' ? 0 : r.w / 2 + 0.45;
  const sides = r.kind === 'foot' ? [0] : [-1, 1];
  for (const side of sides) {
    const pts = [];
    for (let i = 0; i < r.pts.length; i++) {
      const a = r.pts[Math.max(0, i - 1)], b = r.pts[Math.min(r.pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      pts.push([r.pts[i][0] - dz / l * off * side, r.pts[i][1] + dx / l * off * side]);
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    if (cum[cum.length - 1] > 6) lines.push({ pts, cum, L: cum[cum.length - 1] });
  }
}
// samples every 8 units in a coarse grid, to find a spot near the camera fast
const CELL = 40, grid = new Map();
lines.forEach((ln, li) => {
  for (let s = 0; s < ln.L; s += 8) {
    const [x, z] = at(ln, s);
    const k = Math.floor(x / CELL) + ',' + Math.floor(z / CELL);
    if (!grid.has(k)) grid.set(k, []);
    grid.get(k).push([li, s]);
  }
});
function at(ln, s) {
  let i = 1;
  while (i < ln.cum.length - 1 && ln.cum[i] < s) i++;
  const a = ln.pts[i - 1], b = ln.pts[i], seg = ln.cum[i] - ln.cum[i - 1] || 1, t = (s - ln.cum[i - 1]) / seg;
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / seg, (b[1] - a[1]) / seg];
}
function spotNear(px, pz, rad) {
  const cand = [];
  const c0 = Math.floor((px - rad) / CELL), c1 = Math.floor((px + rad) / CELL), r0 = Math.floor((pz - rad) / CELL), r1 = Math.floor((pz + rad) / CELL);
  for (let i = c0; i <= c1; i++) for (let j = r0; j <= r1; j++) { const g = grid.get(i + ',' + j); if (g) cand.push(...g); }
  for (let tries = 0; tries < 12 && cand.length; tries++) {
    const [li, s] = cand[(Math.random() * cand.length) | 0];
    const [x, z] = at(lines[li], s);
    const d = Math.hypot(x - px, z - pz);
    if (d < rad && d > 10) return [li, s];
  }
  return null;
}
const inBuilding = (x, z) => buildings.some((b) => { const p = b.poly[0]; return Math.abs(p[0] - x) < 60 && Math.abs(p[1] - z) < 60 && pointInPoly(x, z, b.poly); });

// ---- instanced parts ----
const scaleK = (k, g) => g.scale(k, k, k);
const mat = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.85 });
function part(geo, count, color = '#ffffff') {
  const m = new THREE.InstancedMesh(geo, mat(color), count);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = true; m.frustumCulled = false; m.count = 0;
  m.setColorAt(0, new THREE.Color()); // makes the colour attribute
  return m;
}
const KP = 1.5, KD = 1.6; // toy scale, to match the cycle's rider (real people would look tiny next to it)
const legGeo = scaleK(KP, new THREE.BoxGeometry(0.075, 0.38, 0.09).translate(0, -0.19, 0));
const armGeo = scaleK(KP, new THREE.BoxGeometry(0.06, 0.3, 0.07).translate(0, -0.15, 0));
const bodyGeo = scaleK(KP, new THREE.CylinderGeometry(0.11, 0.1, 0.32, 8).translate(0, 0.16, 0));
const headGeo = scaleK(KP, new THREE.SphereGeometry(0.085, 10, 8));
const hairGeo = scaleK(KP, new THREE.SphereGeometry(0.09, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55));
const bagGeo = scaleK(KP, new THREE.BoxGeometry(0.16, 0.2, 0.08));
// dog (about 50 cm at the shoulder: 0.25 units)
const dBody = scaleK(KD, new THREE.BoxGeometry(0.16, 0.14, 0.38, 1, 1, 1));
const dHead = scaleK(KD, new THREE.BoxGeometry(0.12, 0.12, 0.14));
const dSnout = scaleK(KD, new THREE.BoxGeometry(0.07, 0.06, 0.08));
const dEar = scaleK(KD, new THREE.ConeGeometry(0.03, 0.07, 4));
const dLeg = scaleK(KD, new THREE.BoxGeometry(0.04, 0.14, 0.04).translate(0, -0.07, 0));
const dTail = scaleK(KD, new THREE.CylinderGeometry(0.015, 0.02, 0.16, 4).translate(0, 0.08, 0));

export function buildLife(scene) {
  const root = new THREE.Group(); scene.add(root);
  const P = {
    legs: part(legGeo, MAX_PEOPLE * 2), arms: part(armGeo, MAX_PEOPLE * 2), body: part(bodyGeo, MAX_PEOPLE), head: part(headGeo, MAX_PEOPLE),
    hair: part(hairGeo, MAX_PEOPLE), bag: part(bagGeo, MAX_PEOPLE),
  };
  const D = { body: part(dBody, MAX_DOGS), head: part(dHead, MAX_DOGS), snout: part(dSnout, MAX_DOGS), ears: part(dEar, MAX_DOGS * 2), legs: part(dLeg, MAX_DOGS * 4), tail: part(dTail, MAX_DOGS) };
  Object.values(P).concat(Object.values(D)).forEach((m) => root.add(m));

  const people = [], dogs = [];
  const col = new THREE.Color();
  const pick = (a) => a[(Math.random() * a.length) | 0];
  for (let i = 0; i < MAX_PEOPLE; i++) people.push({ li: -1, s: 0, dir: 1, v: 0.55 + Math.random() * 0.3, ph: Math.random() * 6, lat: (Math.random() - 0.5) * 0.5, shirt: pick(SHIRTS), pants: pick(PANTS), skin: pick(SKIN), hair: pick(HAIR), bag: Math.random() < 0.5 ? pick(['#23323d', '#2f78c4', '#c0392b', '#556b2f']) : null, long: Math.random() < 0.4, wait: 0 });
  for (let i = 0; i < MAX_DOGS; i++) dogs.push({ x: 0, z: 0, h: 0, mode: 'lie', t: 0, c: pick(DOGC), alive: false, wag: Math.random() * 6 });

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), off = new THREE.Vector3();
  const local = new THREE.Matrix4(), base = new THREE.Matrix4();
  function put(mesh, idx, x, y, z, yaw, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
    e.set(rx, yaw, rz, 'YXZ'); q.setFromEuler(e); m4.compose(p.set(x, y, z), q, sc.set(sx, sy, sz)); mesh.setMatrixAt(idx, m4);
  }
  // place a part relative to an owner (x, z, yaw): local offset (lx, ly, lz), then its own rotation
  let K = KP;
  function rel(mesh, idx, x, z, yaw, lx, ly, lz, rx = 0, ryaw = 0, rz = 0) {
    off.set(lx * K, ly * K, lz * K).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw);
    put(mesh, idx, x + off.x, ly * K, z + off.z, yaw + ryaw, rx, rz);
  }

  let started = false;
  function respawnPerson(h, px, pz, rad) {
    const sp = spotNear(px, pz, rad);
    if (!sp) { h.li = -1; return; }
    h.li = sp[0]; h.s = sp[1]; h.dir = Math.random() < 0.5 ? 1 : -1; h.wait = 0;
  }
  function respawnDog(d, px, pz) {
    const sp = spotNear(px, pz, R_SPAWN);
    if (!sp) { d.alive = false; return; }
    const ln = lines[sp[0]]; const [x, z, dx, dz] = at(ln, sp[1]);
    const side = Math.random() < 0.5 ? -1 : 1, o = 1.2 + Math.random() * 2.5;
    d.x = x - dz * o * side; d.z = z + dx * o * side;
    if (inBuilding(d.x, d.z)) { d.alive = false; return; }
    d.h = Math.random() * Math.PI * 2; d.mode = Math.random() < 0.55 ? 'lie' : 'stand'; d.t = 2 + Math.random() * 8; d.alive = true;
  }

  // spread: 1 when riding; bigger when zoomed out in explore mode (covers the whole view)
  return function update(dt, time, px, pz, show = true, spread = 1) {
    root.visible = show;
    if (!show) return;
    R = R0 * spread; R_SPAWN = R_SPAWN0 * spread;
    const k = Math.pow(spread, 1.6);
    const nP = Math.min(MAX_PEOPLE, Math.round(N_PEOPLE * k)), nD = Math.min(MAX_DOGS, Math.round(N_DOGS * k));
    if (!started) { started = true; people.forEach((h) => respawnPerson(h, px, pz, R)); dogs.forEach((d) => respawnDog(d, px, pz)); }
    // ---- people
    K = KP;
    let n = 0;
    for (let ip = 0; ip < nP; ip++) {
      const h = people[ip];
      if (h.li < 0) { if (Math.random() < 0.02) respawnPerson(h, px, pz, R_SPAWN); continue; }
      const ln = lines[h.li];
      if (h.wait > 0) h.wait -= dt; else h.s += h.dir * h.v * dt;
      if (h.s < 0 || h.s > ln.L) { h.dir *= -1; h.s = Math.max(0, Math.min(ln.L, h.s)); if (Math.random() < 0.3) h.wait = 1 + Math.random() * 3; }
      const [x0, z0, dx, dz] = at(ln, h.s);
      const x = x0 - dz * h.lat, z = z0 + dx * h.lat;
      if (Math.hypot(x - px, z - pz) > R + 10) { respawnPerson(h, px, pz, R_SPAWN); continue; }
      const yaw = Math.atan2(dx * h.dir, dz * h.dir);
      const walk = h.wait > 0 ? 0 : Math.sin(time * 7 * h.v + h.ph);
      const bob = Math.abs(walk) * 0.015;
      for (const sd of [-1, 1]) {
        rel(P.legs, n * 2 + (sd > 0 ? 1 : 0), x, z, yaw, 0.055 * sd, 0.38 + bob, 0, walk * 0.5 * sd);
        rel(P.arms, n * 2 + (sd > 0 ? 1 : 0), x, z, yaw, 0.15 * sd, 0.68 + bob, 0, -walk * 0.45 * sd, 0, 0.12 * sd);
        P.legs.setColorAt(n * 2 + (sd > 0 ? 1 : 0), col.set(h.long ? h.pants : h.skin));
        P.arms.setColorAt(n * 2 + (sd > 0 ? 1 : 0), col.set(h.shirt));
      }
      rel(P.body, n, x, z, yaw, 0, 0.38 + bob, 0); P.body.setColorAt(n, col.set(h.shirt));
      rel(P.head, n, x, z, yaw, 0, 0.8 + bob, 0); P.head.setColorAt(n, col.set(h.skin));
      rel(P.hair, n, x, z, yaw, 0, 0.815 + bob, -0.008); P.hair.setColorAt(n, col.set(h.hair));
      if (h.bag) { rel(P.bag, n, x, z, yaw, 0, 0.56 + bob, -0.13); P.bag.setColorAt(n, col.set(h.bag)); }
      else { put(P.bag, n, 0, -10, 0, 0); }
      n++;
    }
    for (const k of ['legs', 'arms']) P[k].count = n * 2;
    for (const k of ['body', 'head', 'hair', 'bag']) P[k].count = n;
    // ---- dogs
    K = KD;
    let m = 0;
    for (let id = 0; id < nD; id++) {
      const d = dogs[id];
      if (!d.alive || Math.hypot(d.x - px, d.z - pz) > R + 10) { if (Math.random() < 0.03) respawnDog(d, px, pz); if (!d.alive) continue; }
      d.t -= dt;
      if (d.t < 0) { const r = Math.random(); d.mode = r < 0.45 ? 'lie' : r < 0.75 ? 'stand' : 'trot'; d.t = 2 + Math.random() * 7; if (d.mode === 'trot') d.h += (Math.random() - 0.5) * 2; }
      const fx = Math.sin(d.h), fz = Math.cos(d.h);
      if (d.mode === 'trot') {
        const nx = d.x + fx * dt * 0.5, nz = d.z + fz * dt * 0.5;
        if (inBuilding(nx, nz)) { d.h += Math.PI * 0.7; } else { d.x = nx; d.z = nz; }
      }
      // the cycle comes close: lying dogs get up and look at it
      const cd = Math.hypot(d.x - px, d.z - pz);
      if (cd < 3 && d.mode === 'lie') { d.mode = 'stand'; d.t = 4; d.h = Math.atan2(px - d.x, pz - d.z); }
      const lie = d.mode === 'lie', y = lie ? 0.08 : 0.21, legSwing = d.mode === 'trot' ? Math.sin(time * 14 + d.wag) * 0.6 : 0;
      rel(D.body, m, d.x, d.z, d.h, 0, y, 0); D.body.setColorAt(m, col.set(d.c));
      rel(D.head, m, d.x, d.z, d.h, 0, y + (lie ? 0.02 : 0.09), 0.22, lie ? 0.15 : -0.1); D.head.setColorAt(m, col.set(d.c));
      rel(D.snout, m, d.x, d.z, d.h, 0, y + (lie ? 0.0 : 0.07), 0.31); D.snout.setColorAt(m, col.set(d.c).multiplyScalar(0.8));
      for (const sd of [-1, 1]) { rel(D.ears, m * 2 + (sd > 0 ? 1 : 0), d.x, d.z, d.h, 0.04 * sd, y + (lie ? 0.1 : 0.19), 0.2); D.ears.setColorAt(m * 2 + (sd > 0 ? 1 : 0), col.set(d.c).multiplyScalar(0.75)); }
      let li = 0;
      for (const [lx, lz] of [[-0.06, 0.13], [0.06, 0.13], [-0.06, -0.13], [0.06, -0.13]]) {
        const sw = (lz > 0 ? 1 : -1) * (lx > 0 ? 1 : -1) * legSwing;
        if (lie) rel(D.legs, m * 4 + li, d.x, d.z, d.h, lx * 1.6, 0.03, lz + (lz > 0 ? 0.08 : 0), Math.PI / 2);
        else rel(D.legs, m * 4 + li, d.x, d.z, d.h, lx, y - 0.06, lz, sw);
        D.legs.setColorAt(m * 4 + li, col.set(d.c)); li++;
      }
      const wag = Math.sin(time * (d.mode === 'lie' ? 2 : 9) + d.wag) * 0.5;
      rel(D.tail, m, d.x, d.z, d.h, 0, y + 0.04, -0.19, -0.9 + (lie ? 0.6 : 0), 0, wag); D.tail.setColorAt(m, col.set(d.c));
      m++;
    }
    D.body.count = D.head.count = D.snout.count = D.tail.count = m; D.ears.count = m * 2; D.legs.count = m * 4;
    for (const g of [P, D]) for (const k in g) { g[k].instanceMatrix.needsUpdate = true; if (g[k].instanceColor) g[k].instanceColor.needsUpdate = true; }
  };
}
