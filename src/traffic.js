// Campus traffic: green-and-white campus shuttle buggies and a few cars driving on the left along the roads.
// Like the people, only a small pool exists near the camera; a vehicle that ends up far away is moved
// to a fresh lane near the camera. At a road's end a vehicle turns into another road that starts
// there, or makes a U-turn. Each kind is one instanced mesh, so traffic costs two draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { roads } from './data.js?v=270102215313';
import { isTouch } from './controls.js?v=270102215313';

const N = isTouch ? 4 : 7, MAX = isTouch ? 10 : 22, R_KEEP0 = 115, R_SPAWN0 = 85;
let R_KEEP = R_KEEP0, R_SPAWN = R_SPAWN0;

// ---- lanes: each main / minor road gives two, one per direction, kept to the left ----
const lanes = [];
const key = (p) => Math.round(p[0] / 2.5) + ',' + Math.round(p[1] / 2.5);
for (const r of roads) {
  if (r.kind !== 'main' && r.kind !== 'minor') continue;
  for (const pts0 of [r.pts, r.pts.slice().reverse()]) {
    const off = r.w * 0.26, pts = [];
    for (let i = 0; i < pts0.length; i++) {
      const a = pts0[Math.max(0, i - 1)], b = pts0[Math.min(pts0.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1;
      pts.push([pts0[i][0] + dz / l * off, pts0[i][1] - dx / l * off]);   // left of the travel direction
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const L = cum[cum.length - 1];
    if (L > 4) lanes.push({ pts, cum, L, from: key(pts0[0]), to: key(pts0[pts0.length - 1]), w: r.w });
  }
}
lanes.forEach((ln, i) => { ln.rev = i % 2 ? i - 1 : i + 1; });   // lanes come in pairs: forward, back
const startsAt = new Map();
lanes.forEach((ln, i) => { if (!startsAt.has(ln.from)) startsAt.set(ln.from, []); startsAt.get(ln.from).push(i); });

function at(ln, s) {
  let i = 1;
  while (i < ln.cum.length - 1 && ln.cum[i] < s) i++;
  const a = ln.pts[i - 1], b = ln.pts[i], seg = ln.cum[i] - ln.cum[i - 1] || 1, t = Math.min(1, Math.max(0, (s - ln.cum[i - 1]) / seg));
  return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / seg, (b[1] - a[1]) / seg];
}

// ---- models: boxes with vertex colours, merged into one geometry per kind (+z is forward) ----
function piece(geo, color, x, y, z) {
  geo.translate(x, y, z);
  const c = new THREE.Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}
const B = (w, h, d, c, x, y, z) => piece(new THREE.BoxGeometry(w, h, d), c, x, y + h / 2, z);
const W = (r, wdt, c, x, y, z) => { const g = new THREE.CylinderGeometry(r, r, wdt, 10); g.rotateZ(Math.PI / 2); return piece(g, c, x, y, z); };
// campus shuttle: an open golf-cart style buggy (about 12 seats), green body, white roof on posts,
// rows of bench seats, four small wheels (what the campus e-vehicle lines use now)
const seatRow = (z, c = '#2f6b3f') => [B(0.98, 0.1, 0.42, c, 0, 0.52, z), B(0.98, 0.34, 0.08, c, 0, 0.62, z - 0.2)];
const rickshawGeo = mergeGeometries([
  B(1.08, 0.3, 2.9, '#2f9a4a', 0, 0.2, 0),                   // floor / body
  B(1.08, 0.42, 0.5, '#2f9a4a', 0, 0.2, 1.25),               // bonnet
  B(1.1, 0.06, 0.08, '#f4f4ef', 0, 0.5, 1.5),                // white bumper stripe
  B(1.16, 0.08, 3.0, '#f4f4ef', 0, 1.62, -0.05),             // white roof
  B(1.16, 0.12, 3.0, '#2f9a4a', 0, 1.5, -0.05),              // green roof edge
  ...[-0.52, 0.52].flatMap((x) => [B(0.06, 1.02, 0.06, '#e6e6e0', x, 0.5, 1.0), B(0.06, 1.02, 0.06, '#e6e6e0', x, 0.5, -1.4)]),
  B(0.9, 0.5, 0.05, '#a9d6e6', 0, 0.98, 1.06),               // windscreen
  ...seatRow(0.55, '#1f1f1f'), ...seatRow(-0.15), ...seatRow(-0.85),
  B(0.98, 0.1, 0.42, '#2f6b3f', 0, 0.52, -1.3),              // rear-facing seat
  W(0.17, 0.14, '#222222', -0.52, 0.17, 0.95), W(0.17, 0.14, '#222222', 0.52, 0.17, 0.95),
  W(0.17, 0.14, '#222222', -0.52, 0.17, -0.95), W(0.17, 0.14, '#222222', 0.52, 0.17, -0.95),
]);
const carGeo = mergeGeometries([
  B(1.1, 0.42, 2.5, '#ffffff', 0, 0.2, 0),                   // body (white: tinted per car)
  B(0.98, 0.36, 1.3, '#ffffff', 0, 0.62, -0.15),             // cabin
  B(1.0, 0.3, 0.06, '#2b3a44', 0, 0.66, 0.52), B(1.0, 0.28, 0.06, '#2b3a44', 0, 0.66, -0.81),   // windscreens
  B(1.12, 0.06, 0.06, '#fff4c2', 0, 0.42, 1.24),             // headlights
  W(0.2, 0.14, '#1d1d1d', -0.52, 0.2, 0.8), W(0.2, 0.14, '#1d1d1d', 0.52, 0.2, 0.8), W(0.2, 0.14, '#1d1d1d', -0.52, 0.2, -0.8), W(0.2, 0.14, '#1d1d1d', 0.52, 0.2, -0.8),
]);
const CAR_COLORS = ['#ffffff', '#c7ccd0', '#b3242b', '#2c5aa0', '#3a3d40', '#e8e2d4'];

export function buildTraffic(scene, cycle) {
  const mk = (geo, n) => {
    const m = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.6 }), n);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.castShadow = true; m.frustumCulled = false; m.count = 0;
    m.setColorAt(0, new THREE.Color()); scene.add(m); return m;
  };
  const nCars = Math.max(1, Math.round(MAX * 0.3));
  const meshR = mk(rickshawGeo, MAX - nCars), meshC = mk(carGeo, nCars);
  const cars = [];
  for (let i = 0; i < MAX; i++) {
    const car = i % 3 === 2;   // every third one is a car, the rest shuttles
    cars.push({ car, li: -1, s: 0, v: 0, top: car ? 5.2 : 3.8 + Math.random() * 0.6, x: 0, z: 0, yaw: 0, alive: false,
      tint: new THREE.Color(car ? CAR_COLORS[(Math.random() * CAR_COLORS.length) | 0] : '#ffffff') });
  }
  function spawn(c, px, pz) {
    for (let tries = 0; tries < 30; tries++) {
      const li = (Math.random() * lanes.length) | 0, ln = lanes[li], s = Math.random() * ln.L;
      const [x, z] = at(ln, s), d = Math.hypot(x - px, z - pz);
      if (d < R_SPAWN && d > Math.min(25, R_SPAWN * 0.3) && !cars.some((o) => o !== c && o.alive && Math.hypot(o.x - x, o.z - z) < 8)) {
        Object.assign(c, { li, s, x, z, v: c.top * 0.6, alive: true });
        const [, , dx, dz] = at(ln, s + 0.5); c.yaw = Math.atan2(dx, dz);
        return;
      }
    }
    c.alive = false;
  }
  function nextLane(c) {
    const ln = lanes[c.li], opts = (startsAt.get(ln.to) || []).filter((i) => i !== ln.rev);
    c.li = opts.length ? opts[(Math.random() * opts.length) | 0] : ln.rev;   // turn, or U-turn at a dead end
    c.s = 0;
  }

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), up = new THREE.Vector3(0, 1, 0);
  let started = false;
  return function update(dt, px, pz, show = true, spread = 1) {
    meshR.visible = meshC.visible = show;
    if (!show) return;
    R_KEEP = R_KEEP0 * spread; R_SPAWN = R_SPAWN0 * spread;
    const active = Math.min(MAX, Math.round(N * Math.pow(spread, 1.6)));
    if (!started) { started = true; cars.forEach((c) => spawn(c, px, pz)); }
    dt = Math.min(dt, 0.1);
    let nr = 0, nc = 0;
    for (let ic = 0; ic < cars.length; ic++) {
      const c = cars[ic];
      if (ic >= active) { c.alive = false; continue; }
      if (!c.alive || Math.hypot(c.x - px, c.z - pz) > R_KEEP) { spawn(c, px, pz); if (!c.alive) continue; }
      const ln = lanes[c.li];
      const [tx, tz, dx, dz] = at(ln, c.s);
      // slow down for the cycle, or another vehicle, just ahead in this lane
      let want = c.top;
      const ahead = (ox, oz, gap) => { const rx = ox - tx, rz = oz - tz, along = rx * dx + rz * dz, side = Math.abs(rx * dz - rz * dx); return along > 0 && along < gap && side < 1.4; };
      if (ahead(cycle.pos.x, cycle.pos.y, 5.5)) want = 0;
      for (const o of cars) if (o !== c && o.alive && ahead(o.x, o.z, 4.6)) want = Math.min(want, o.v * 0.8);
      // and for bends
      const [, , dx2, dz2] = at(ln, c.s + 4);
      if (dx * dx2 + dz * dz2 < 0.6) want = Math.min(want, c.top * 0.5);
      c.v += Math.max(-8 * dt, Math.min(2.2 * dt, want - c.v));
      c.s += c.v * dt;
      if (c.s >= ln.L) nextLane(c);
      // ease the drawn position toward the lane point (smooths turns and lane changes)
      const k = Math.min(1, dt * 7);
      c.x += (tx - c.x) * k; c.z += (tz - c.z) * k;
      let dy = Math.atan2(dx, dz) - c.yaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); c.yaw += dy * Math.min(1, dt * 6);
      // a gentle shove if the cycle rides into a vehicle
      const bx = cycle.pos.x - c.x, bz = cycle.pos.y - c.z, bd = Math.hypot(bx, bz);
      const reach = c.car ? 1.1 : 1.25;
      if (bd < reach && bd > 0.01) { cycle.pos.set(c.x + bx / bd * reach, c.z + bz / bd * reach); cycle.v *= 0.5; }
      q.setFromAxisAngle(up, c.yaw); m4.compose(p.set(c.x, 0.03, c.z), q, one);
      if (c.car) { meshC.setMatrixAt(nc, m4); meshC.setColorAt(nc, c.tint); nc++; }
      else { meshR.setMatrixAt(nr, m4); meshR.setColorAt(nr, c.tint); nr++; }
    }
    meshR.count = nr; meshC.count = nc;
    meshR.instanceMatrix.needsUpdate = meshC.instanceMatrix.needsUpdate = true;
    if (meshR.instanceColor) meshR.instanceColor.needsUpdate = true;
    if (meshC.instanceColor) meshC.instanceColor.needsUpdate = true;
  };
}
