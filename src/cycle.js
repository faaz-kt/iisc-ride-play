// The colourful toy cycle (with a little rider), its riding feel and collisions.
//
// Heading h: forward direction is (sin h, cos h) in (x, z). h growing = turning left.
import * as THREE from 'three';
import { mat } from './kit.js?v=261216204453';
import { pointInPoly, nearestOnPoly, clamp, wrapAngle } from './util.js?v=261216204453';
import { BOUNDARY } from './data.js?v=261216204453';
import { loadModel, findNode } from './models.js?v=261216204453';


// ---- riding feel (tweak these!) ----
export const TUNING = {
  maxSpeed: 13,      // units per second (1 unit = 2 m)
  reverseSpeed: 4,
  accel: 10,
  brake: 26,
  drag: 0.55,        // how quickly you slow down when not pedalling
  turnRate: 2.5,     // radians per second at speed
  radius: 0.75,      // collision size
};

const C = {
  frame: '#ff4f6d', frame2: '#ffd23f', tyre: '#2b2f3a', rim: '#2ec4b6', seat: '#3a2e39',
  basket: '#ffb703', shirt: '#3a86ff', skin: '#e9b98c', helmet: '#ff7a3d', shorts: '#264653',
};

function cyl(a, b, r, color) {
  // cylinder from point a to point b
  const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
  const len = va.distanceTo(vb);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 8), mat(color));
  m.position.copy(va).add(vb).multiplyScalar(0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
  m.castShadow = true;
  return m;
}

function wheel() {
  const w = new THREE.Group();
  const tyre = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.1, 8, 20), mat(C.tyre)); tyre.rotation.y = Math.PI / 2; tyre.castShadow = true;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.045, 6, 18), mat(C.rim)); rim.rotation.y = Math.PI / 2;
  w.add(tyre, rim);
  for (let i = 0; i < 3; i++) { // chunky spokes
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.64, 0.05), mat(C.frame2));
    s.rotation.x = (i * Math.PI) / 3; w.add(s);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 8), mat(C.frame2)); hub.rotation.z = Math.PI / 2; w.add(hub);
  return w;
}

export class Cycle {
  constructor(scene) {
    this.root = new THREE.Group();        // position + heading
    this.body = new THREE.Group();        // lean + bounce
    this.root.add(this.body);
    scene.add(this.root);

    const R = 0.52; // wheel centre height
    this.front = wheel(); this.front.position.set(0, R, 0.68);
    this.rear = wheel(); this.rear.position.set(0, R, -0.68);
    this.body.add(this.front, this.rear);

    const seatP = [0, 1.25, -0.28], bb = [0, 0.55, -0.05], head = [0, 1.3, 0.5], bar = [0, 1.55, 0.56];
    this.body.add(
      cyl(bb, seatP, 0.06, C.frame),             // seat tube
      cyl(seatP, head, 0.06, C.frame),           // top tube
      cyl(bb, head, 0.065, C.frame),             // down tube
      cyl(bb, [0, R, -0.68], 0.05, C.frame),     // chain stay
      cyl(seatP, [0, R, -0.68], 0.045, C.frame), // seat stay
      cyl(head, [0, R, 0.68], 0.05, C.frame2),   // fork
      cyl(head, bar, 0.05, C.frame2),            // stem
      cyl([-0.38, 1.58, 0.52], [0.38, 1.58, 0.52], 0.04, C.tyre), // handlebar
    );
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.38), mat(C.seat)); seat.position.set(0, 1.3, -0.3); this.body.add(seat);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.32, 0.4), mat(C.basket)); basket.position.set(0, 1.35, 0.92); basket.castShadow = true; this.body.add(basket);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), mat('#e0e0e0')); bell.position.set(0.25, 1.65, 0.5); this.body.add(bell);

    // pedals / crank
    this.crank = new THREE.Group(); this.crank.position.set(0, 0.55, -0.05); this.body.add(this.crank);
    this.pedalL = new THREE.Object3D(); this.pedalR = new THREE.Object3D();
    this.pedalL.position.set(0.16, 0.22, 0); this.pedalR.position.set(-0.16, -0.22, 0);
    this.crank.add(this.pedalL, this.pedalR);
    this.crank.add(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.06).rotateZ(0), mat(C.tyre)));

    // rider
    this.rider = new THREE.Group(); this.body.add(this.rider);
    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.22, 0.45, 4, 8), mat(C.shirt));
    torso.position.set(0, 1.78, -0.12); torso.rotation.x = 0.45; torso.castShadow = true;
    const headM = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), mat(C.skin)); headM.position.set(0, 2.32, 0.05); headM.castShadow = true;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.23, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.helmet)); helmet.position.set(0, 2.36, 0.04);
    this.rider.add(torso, headM, helmet,
      cyl([0.2, 2.0, 0.02], [0.36, 1.6, 0.52], 0.06, C.shirt),
      cyl([-0.2, 2.0, 0.02], [-0.36, 1.6, 0.52], 0.06, C.shirt));
    // legs are rebuilt every frame to follow the pedals
    this.legs = new THREE.Group(); this.body.add(this.legs);
    this.legMeshes = [0, 1].map(() => {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1, 6), mat(C.shorts)); m.castShadow = true; this.legs.add(m); return m;
    });

    // soft blob shadow helper so the cycle reads well even in building shadow
    const blob = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.12, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.set(0.7, 1.4, 1); blob.position.y = 0.07; this.root.add(blob);

    this.pos = new THREE.Vector2();
    this.reset(0, 0, Math.PI);
    this.useModel();
  }

  // Swap in the Blender-made toy cycle (models/cycle.glb) when it has loaded; the parts keep the
  // same pivots, so wheels, cranks, lean and the pedalling legs all work as before.
  async useModel() {
    const m = await loadModel('cycle');
    if (!m) return;
    const part = (n) => { const o = findNode(m, n); if (o) o.position.set(0, 0, 0); return o; };
    const frame = findNode(m, 'frame'), wf = part('wheel_front'), wr = part('wheel_rear'), crank = part('crank'), rider = findNode(m, 'rider');
    if (!frame || !wf || !wr || !crank || !rider) return;
    for (const o of [...this.body.children]) if (o.isMesh) o.visible = false;
    for (const g of [this.front, this.rear, this.rider]) for (const o of g.children) o.visible = false;
    for (const o of this.crank.children) if (o.isMesh) o.visible = false;
    this.body.add(frame); this.front.add(wf); this.rear.add(wr); this.crank.add(crank); this.rider.add(rider);
    // chunkier legs with trainers, to match the toy rider
    for (const leg of this.legMeshes) {
      leg.geometry.dispose(); leg.geometry = new THREE.CylinderGeometry(0.085, 0.075, 1, 8);
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.1, 0.24), mat('#f4f1ea')); shoe.castShadow = true;
      leg.userData.shoe = shoe; this.legs.add(shoe);
    }
  }

  reset(x, z, heading) {
    this.pos.set(x, z); this.h = heading; this.v = 0; this.lean = 0; this.wheelA = 0;
    this.hop = 0; this.hopV = 0; this.turn = 0; this.stickMode = null;
    this.sync();
  }

  get forward() { return new THREE.Vector2(Math.sin(this.h), Math.cos(this.h)); }

  update(dt, inp, colliders, camYaw) {
    const T = TUNING;
    let throttle = inp.throttle, steer = inp.steer;
    // joystick (paper.io style): the cycle turns to face the way the stick points on screen and pedals,
    // pushed further = faster. Each new press picks its mode from where it first points: towards the
    // back of the cycle = reverse (it backs up that way, steering its tail), anywhere else = ride that way.
    // The mode holds until the stick is let go, so a forward press swung round makes a U-turn.
    let stickTurn = false;
    if (!inp.stickActive) this.stickMode = null;
    else {
      const mag = Math.min(1, Math.hypot(inp.stickX, inp.stickY));
      const c = Math.cos(camYaw), s = Math.sin(camYaw);
      const wx = inp.stickX * c + inp.stickY * s, wz = -inp.stickX * s + inp.stickY * c;
      const want = Math.atan2(wx, wz);
      if (!this.stickMode) this.stickMode = Math.abs(wrapAngle(want - this.h)) > 2.3 ? 'reverse' : 'forward';
      if (this.stickMode === 'reverse') {
        const diff = wrapAngle(want + Math.PI - this.h);   // keep the tail pointing where the stick points
        steer = clamp(diff * 2.5, -1, 1);
        throttle = -mag * (Math.abs(diff) > 1.2 ? 0.5 : 1);
      } else {
        const diff = wrapAngle(want - this.h);
        steer = clamp(diff * 2.5, -1, 1);
        throttle = mag * (Math.abs(diff) > 1.2 ? 0.35 : 1);   // ease off while swinging round
      }
      stickTurn = true;
    }

    // speed
    if (inp.brake) {
      this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), T.brake * dt);
    } else if (throttle > 0) {
      this.v += throttle * T.accel * dt * (this.v < 0 ? 2 : 1);
    } else if (throttle < 0) {
      this.v += throttle * T.accel * dt * (this.v > 0 ? 2 : 0.6);
    }
    this.v -= this.v * T.drag * dt * (throttle === 0 ? 1 : 0.35);
    this.v = clamp(this.v, -T.reverseSpeed, T.maxSpeed);

    // steering: a bit of turning even when slow, full turning once moving
    // (with the stick it can swing round on the spot, so pointing anywhere works even from standstill)
    const grip = stickTurn ? 1 : Math.min(1, Math.abs(this.v) / 3) * 0.8 + 0.2;
    const dir = this.v < -0.1 && !stickTurn ? -1 : 1;
    const turn = steer * T.turnRate * grip * dir;
    this.turn += (turn - this.turn) * Math.min(1, dt * 10);
    this.h += this.turn * dt;

    // move
    const f = this.forward;
    this.pos.x += f.x * this.v * dt;
    this.pos.y += f.y * this.v * dt;

    // collide
    const hit = this.collide(colliders);
    if (hit && Math.abs(this.v) > 2.5) { this.hopV = Math.min(4, Math.abs(this.v) * 0.35); }
    if (hit) this.v *= -0.25;

    // stay inside the campus wall (the wall itself is a collider too; this catches any slip through a gate)
    if (!pointInPoly(this.pos.x, this.pos.y, BOUNDARY)) {
      const [qx, qz] = nearestOnPoly(this.pos.x, this.pos.y, BOUNDARY);
      const cx = this.pos.x - qx, cz = this.pos.y - qz, l = Math.hypot(cx, cz) || 1;
      this.pos.set(qx - cx / l * 0.8, qz - cz / l * 0.8); this.v *= 0.6;
    }

    // visuals
    this.hopV -= 14 * dt; this.hop = Math.max(0, this.hop + this.hopV * dt); if (this.hop === 0 && this.hopV < 0) this.hopV = 0;
    const targetLean = clamp(-this.turn * Math.abs(this.v) * 0.035, -0.4, 0.4);
    this.lean += (targetLean - this.lean) * Math.min(1, dt * 6);
    this.wheelA += (this.v / 0.52) * dt;
    this.sync(dt);
  }

  collide(col) {
    const r = TUNING.radius;
    let hit = false;
    const p = this.pos;
    for (const c of col.circles) {
      const dx = p.x - c.x, dz = p.y - c.z;
      if (Math.abs(dx) > 4 || Math.abs(dz) > 4) continue;
      const d = Math.hypot(dx, dz), min = r + c.r;
      if (d < min && d > 1e-6) { p.x = c.x + (dx / d) * min; p.y = c.z + (dz / d) * min; hit = true; }
    }
    for (const b of col.polys) {
      if (p.x < b.minX - r || p.x > b.maxX + r || p.y < b.minZ - r || p.y > b.maxZ + r) continue;
      const inside = pointInPoly(p.x, p.y, b.poly);
      const [qx, qz, d] = nearestOnPoly(p.x, p.y, b.poly);
      if (inside) {
        const nx = (qx - p.x) / (d || 1), nz = (qz - p.y) / (d || 1);
        p.x = qx + nx * r; p.y = qz + nz * r; hit = true;
      } else if (d < r) {
        const nx = (p.x - qx) / (d || 1), nz = (p.y - qz) / (d || 1);
        p.x = qx + nx * r; p.y = qz + nz * r; hit = true;
      }
    }
    return hit;
  }

  sync(dt = 0) {
    this.root.position.set(this.pos.x, 0, this.pos.y);
    this.root.rotation.y = this.h;
    this.body.rotation.z = this.lean;
    const bob = Math.abs(this.v) > 0.5 ? Math.sin(this.wheelA * 1.2) * 0.03 : 0;
    this.body.position.y = this.hop + bob;
    this.front.rotation.x = this.wheelA; this.rear.rotation.x = this.wheelA;
    this.front.rotation.y = clamp(this.turn * 0.25, -0.5, 0.5);
    this.crank.rotation.x = this.wheelA * 0.55;
    this.rider.rotation.x = Math.abs(this.v) > 6 ? 0.08 : 0;
    // legs: hip -> pedal
    this.body.updateMatrixWorld(true);
    const hipL = new THREE.Vector3(0.12, 1.42, -0.2), hipR = new THREE.Vector3(-0.12, 1.42, -0.2);
    const toBody = (o) => { const v = new THREE.Vector3(); o.getWorldPosition(v); return this.body.worldToLocal(v); };
    [[hipL, toBody(this.pedalL)], [hipR, toBody(this.pedalR)]].forEach(([a, b], i) => {
      const m = this.legMeshes[i];
      const len = a.distanceTo(b);
      m.scale.set(1, len, 1);
      m.position.copy(a).add(b).multiplyScalar(0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
      if (m.userData.shoe) m.userData.shoe.position.set(b.x, b.y + 0.05, b.z + 0.04);
    });
  }
}
