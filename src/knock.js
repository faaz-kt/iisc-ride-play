// Things you can knock over with the cycle, brunosimon.com style: the big IISc letters at the start,
// traffic cones, blue campus bins and crates. A small home-made rigid-body sim: each thing is a box
// (or a squat cylinder treated as a box) that slides, tumbles, bounces and settles on its faces.
import * as THREE from 'three';
import { mat, shadowed } from './kit.js?v=261227201000';
import { loadModel, findNode } from './models.js?v=261227201000';
import { g, points, BOUNDARY } from './data.js?v=261227201000';
import { pointInPoly, nearestOnPoly, audioCtx } from './util.js?v=261227201000';

const UP = new THREE.Vector3(0, 1, 0);
const GRAV = 22;
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), _q = new THREE.Quaternion(), _c = new THREE.Vector3();

class Body {
  constructor(obj, half, mass, root) {
    this.obj = obj; this.half = half; this.mass = mass;
    this.p = new THREE.Vector3(); this.v = new THREE.Vector3(); this.w = new THREE.Vector3();
    this.q = new THREE.Quaternion(); this.awake = false; this.r = Math.max(half.x, half.z) + 0.05;
    this.pivot = new THREE.Group(); this.pivot.add(obj); obj.position.y -= half.y; root.add(this.pivot);
  }
  place(x, z, yaw) { this.p.set(x, this.half.y, z); this.q.setFromAxisAngle(UP, yaw); this.sync(); }
  sync() { this.pivot.position.copy(this.p); this.pivot.quaternion.copy(this.q); }
  lowest() { // lowest corner (world y) and its position
    let best = Infinity; const h = this.half;
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      _c.set(sx * h.x, sy * h.y, sz * h.z).applyQuaternion(this.q);
      if (_c.y < best) best = _c.y;
    }
    return best;
  }
}

function proceduralCone() {
  const g0 = new THREE.Group();
  const c = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.5, 10), mat('#ff7a1a'))); c.position.y = 0.27; g0.add(c);
  const band = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.14, 0.08, 10), mat('#ffffff'))); band.position.y = 0.3; g0.add(band);
  const base = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.42), mat('#ff7a1a'))); base.position.y = 0.025; g0.add(base);
  return g0;
}
function proceduralBin() {
  const g0 = new THREE.Group();
  const b = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.7, 10), mat('#2f78c4'))); b.position.y = 0.35; g0.add(b);
  const lid = shadowed(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.07, 10), mat('#1f5a99'))); lid.position.y = 0.72; g0.add(lid);
  return g0;
}
function proceduralCrate() {
  const g0 = new THREE.Group();
  const b = shadowed(new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.6), mat('#c98b4a'))); b.position.y = 0.3; g0.add(b);
  return g0;
}

function sizeOf(obj) {
  const bb = new THREE.Box3().setFromObject(obj);
  const s = bb.getSize(new THREE.Vector3());
  const c = bb.getCenter(new THREE.Vector3());
  obj.position.x -= c.x; obj.position.z -= c.z; obj.position.y -= bb.min.y;
  return s;
}

export function buildKnockables(scene, colliders, fx) {
  const root = new THREE.Group(); scene.add(root);
  const bodies = [];
  let lastThud = 0;
  function thud(strength) {
    const now = performance.now(); if (now - lastThud < 120) return; lastThud = now;   // no pile of sounds at once
    try {
      const audio = audioCtx(); if (!audio) return;
      const t = audio.currentTime, o = audio.createOscillator(), gn = audio.createGain();
      o.type = 'triangle'; o.frequency.setValueAtTime(180 + Math.random() * 80, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.15);
      gn.gain.setValueAtTime(Math.min(0.25, 0.05 + strength * 0.02), t); gn.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      o.connect(gn).connect(audio.destination); o.start(t); o.stop(t + 0.2);
    } catch (e) { /* no sound, no problem */ }
  }

  function add(make, list, mass, model, scale = 1) {
    const spawn = (obj) => {
      obj.scale.setScalar(scale);
      const s = sizeOf(obj);
      for (const [x, z, yaw] of list) {
        const o = bodies.length ? obj.clone(true) : obj.clone(true);
        const b = new Body(o, new THREE.Vector3(s.x / 2, s.y / 2, s.z / 2), mass, root);
        b.place(x, z, yaw); bodies.push(b);
      }
    };
    if (!model) { spawn(make()); return; }
    loadModel(model).then((m) => spawn(m || make()));
  }

  // ---- where things stand ----
  const [sx, sz] = g(231, 262);                        // start, on Amra Marg
  const letters = [['L_I1', -3.1], ['L_I2', -1.35], ['L_S', 0.55], ['L_c', 2.45]];
  loadModel('letters').then((m) => {
    if (!m) return;
    for (const [name, guess] of letters) {
      const n = findNode(m, name); if (!n) continue;
      const dx = n.position.x || guess;
      n.parent.remove(n); n.position.set(0, 0, 0);
      const s = sizeOf(n);
      const b = new Body(n, new THREE.Vector3(s.x / 2, s.y / 2, s.z / 2), 3, root); b.letter = true;
      // on the lawn in front of the start, facing the camera (which starts north of the cycle)
      b.place(sx - dx * 1.15, sz + 7.5, Math.PI); bodies.push(b);
    }
  });
  const cones = [];
  for (let i = 0; i < 7; i++) cones.push([sx + 7 + i * 2.2, sz + (i % 2 ? 1.2 : -1.2), 0]);   // slalom east of the start
  for (const [px, pz] of [[sx - 9, sz + 4], [sx - 10.5, sz + 4.6], [sx - 9.7, sz + 5.6]]) cones.push([px, pz, 0.3]);
  add(proceduralCone, cones, 0.6, 'cone', 1.7);
  const bins = [];
  for (const name of ['Parking near Nesara', 'Juice Centre', 'Kabini front', 'Sarvam', 'Parking near Library', 'Bus stop']) {
    const p = points[name]; if (p) bins.push([p[0] + 1.6, p[1] + 1.3, 0]);
  }
  add(proceduralBin, bins, 1.2, 'bin', 1.3);
  const crates = [];
  const sv = points['Sarvam'];
  if (sv) for (let i = 0; i < 4; i++) crates.push([sv[0] + 3 + (i % 2) * 0.7, sv[1] - 2 + Math.floor(i / 2) * 0.7, 0.2 * i]);
  add(proceduralCrate, crates, 1.0, 'crate', 1.2);

  function hitBuildings(b) {
    for (const c of colliders.polys) {
      if (b.p.x < c.minX - b.r || b.p.x > c.maxX + b.r || b.p.z < c.minZ - b.r || b.p.z > c.maxZ + b.r) continue;
      const inside = pointInPoly(b.p.x, b.p.z, c.poly);
      const [qx, qz, d] = nearestOnPoly(b.p.x, b.p.z, c.poly);
      if (!inside && d >= b.r) continue;
      let nx = (b.p.x - qx) / (d || 1), nz = (b.p.z - qz) / (d || 1);
      if (inside) { nx = -nx; nz = -nz; }
      b.p.x = qx + nx * b.r; b.p.z = qz + nz * b.r;
      const vn = b.v.x * nx + b.v.z * nz;
      if (vn < 0) { b.v.x -= 1.5 * vn * nx; b.v.z -= 1.5 * vn * nz; }
    }
  }

  function step(b, dt) {
    b.v.y -= GRAV * dt;
    b.p.addScaledVector(b.v, dt);
    // integrate rotation
    const wl = b.w.length();
    if (wl > 1e-5) { _q.setFromAxisAngle(_w.copy(b.w).divideScalar(wl), wl * dt); b.q.premultiply(_q).normalize(); }
    // ground contact
    const low = b.lowest();
    const pen = -(b.p.y + low);
    if (pen > 0) {
      b.p.y += pen;
      if (b.v.y < 0) { if (b.v.y < -3) thud(-b.v.y * b.mass * 0.2); b.v.y *= -0.28; }
      const f = Math.max(0, 1 - 5 * dt);
      b.v.x *= f; b.v.z *= f;
      b.w.multiplyScalar(Math.max(0, 1 - 3.5 * dt));
      // gravity torque: turn towards the nearest face-down orientation so it comes to rest on a side
      let best = null, bd = -2;
      for (const ax of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const s of [1, -1]) {
        _c.set(ax[0] * s, ax[1] * s, ax[2] * s).applyQuaternion(b.q);
        if (_c.y > bd) { bd = _c.y; best = _c.clone(); }
      }
      if (best && bd < 0.9999) { _w.crossVectors(best, UP); b.w.addScaledVector(_w, 9 * dt); }
    }
    hitBuildings(b);
    if (!pointInPoly(b.p.x, b.p.z, BOUNDARY)) { b.v.x *= -0.3; b.v.z *= -0.3; b.p.x += b.v.x * dt * 4; b.p.z += b.v.z * dt * 4; }
    b.sync();
    if (pen > -0.01 && b.v.lengthSq() < 0.01 && b.w.lengthSq() < 0.01) b.awake = false;
  }

  return {
    bodies,
    update(dt, cycle) {
      const cx = cycle.pos.x, cz = cycle.pos.y, speed = Math.abs(cycle.v);
      const hx = Math.sin(cycle.h), hz = Math.cos(cycle.h);   // (not fx: that name is the effects)
      for (const b of bodies) {
        const dx = b.p.x - cx, dz = b.p.z - cz;
        if (Math.abs(dx) > 3 || Math.abs(dz) > 3) { if (b.awake) step(b, dt); continue; }
        const d = Math.hypot(dx, dz), reach = b.r + 0.38;
        b.cool = Math.max(0, (b.cool || 0) - dt);
        if (d < reach && b.p.y < b.half.y + 1.2) {
          const nx = dx / (d || 1), nz = dz / (d || 1);
          b.p.x = cx + nx * reach; b.p.z = cz + nz * reach;   // never inside the cycle
          // how fast the cycle is coming at it (reversing counts: the velocity is along -forward then)
          const vcx = hx * cycle.v, vcz = hz * cycle.v;
          const closing = (vcx - b.v.x) * nx + (vcz - b.v.z) * nz;
          if (closing > 0.15 && b.cool === 0) {
            // one knock per touch: strength follows the real closing speed, so a gentle touch is a gentle nudge
            const k = closing / b.mass;
            b.v.x += nx * k * 1.1 + vcx * 0.25; b.v.z += nz * k * 1.1 + vcz * 0.25;
            if (closing > 3) b.v.y += Math.min(5, closing * 0.3 / b.mass);       // only a real hit lifts it
            _w.set(nz, 0, -nx).multiplyScalar(Math.min(8, k * 1.4)); b.w.add(_w); b.w.y += (Math.random() - 0.5) * Math.min(3, k);
            b.cool = 0.35; b.awake = true;
            if (closing > 2) { cycle.v *= 1 - Math.min(0.35, 0.12 * b.mass); thud(closing * b.mass * 0.3); if (fx) fx.puff(b.p.x, 0.2, b.p.z, 3); }
            if (closing > 2 && b.letter && !b.knocked && fx) fx.confetti(b.p.x, b.half.y * 2, b.p.z, 70);
            if (closing > 2) b.knocked = true;
          } else if (closing > 0) {
            // pushing slowly against it: just slide it along, no throw
            b.v.x += nx * closing; b.v.z += nz * closing; b.awake = true;
          }
        }
        if (b.awake) step(b, dt);
      }
      // things that touch push apart: each gets half the overlap, and they swap only the speed they
      // actually have along the line between them (no free upward kick, so a pile can't launch itself)
      for (let i = 0; i < bodies.length; i++) {
        const a = bodies[i];
        for (let j = i + 1; j < bodies.length; j++) {
          const b = bodies[j]; if (!a.awake && !b.awake) continue;
          const dx = b.p.x - a.p.x, dz = b.p.z - a.p.z, d = Math.hypot(dx, dz), min = (a.r + b.r) * 0.8;
          if (d > 1e-4 && d < min && Math.abs(a.p.y - b.p.y) < 1.5) {
            const nx = dx / d, nz = dz / d, push = (min - d) / 2;
            a.p.x -= nx * push; a.p.z -= nz * push; b.p.x += nx * push; b.p.z += nz * push;
            const rel = (a.v.x - b.v.x) * nx + (a.v.z - b.v.z) * nz;
            if (rel > 0) {
              const ma = a.mass, mb = b.mass, jmp = (1.3 * rel) / (1 / ma + 1 / mb);
              a.v.x -= nx * jmp / ma; a.v.z -= nz * jmp / ma; b.v.x += nx * jmp / mb; b.v.z += nz * jmp / mb;
              b.w.x += nz * rel * 0.8; b.w.z -= nx * rel * 0.8;
            }
            a.awake = b.awake = true; a.sync(); b.sync();
          }
        }
      }
      // safety limits: nothing flies off however things pile up
      for (const b of bodies) {
        if (!b.awake) continue;
        const hs = Math.hypot(b.v.x, b.v.z); if (hs > 12) { b.v.x *= 12 / hs; b.v.z *= 12 / hs; }
        if (b.v.y > 7) b.v.y = 7;
        if (b.p.y > 6) { b.p.y = 6; if (b.v.y > 0) b.v.y = 0; }
        const wl = b.w.length(); if (wl > 10) b.w.multiplyScalar(10 / wl);
        if (!Number.isFinite(b.p.x + b.p.y + b.p.z)) { b.p.set(cx + 3, b.half.y, cz); b.v.set(0, 0, 0); b.w.set(0, 0, 0); b.q.identity(); }
      }
    },
  };
}
