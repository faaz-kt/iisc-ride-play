// The colourful toy cycle (with a little rider), its riding feel and collisions.
//
// Heading h: forward direction is (sin h, cos h) in (x, z). h growing = turning left.
import * as THREE from 'three';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat } from './kit.js?v=270102215313';
import { pointInPoly, nearestOnPoly, clamp, wrapAngle } from './util.js?v=270102215313';
import { BOUNDARY } from './data.js?v=270102215313';
import { loadModel, findNode } from './models.js?v=270102215313';


// ---- riding feel (tweak these!) ----
export const TUNING = {
  maxSpeed: 10.5,    // units per second it levels off at on a long straight (1 unit = 2 m)
  pickUp: 2.7,       // seconds: how gradually it builds up speed (bigger = slower)
  firstPush: 0.45,   // the first pedal strokes from standing still are this strong (1 = no extra effort)
  reverseSpeed: 3,
  brake: 20,
  drag: 0.55,        // how quickly you slow down when not pedalling
  turnRate: 2.8,     // radians per second at speed
  size: 0.6,         // how big the cycle and rider are drawn (1 = the old, giant size)
  radius: 0.4,       // collision size (goes with size)
};

// A soft painted sky (bright above, warm ground below) that the cycle and rider reflect. It fills in their
// shaded side and gives the paint a gentle shine. Only used on them, so it costs very little.
const skyMap = (() => {
  const W = 32, H = 16, d = new Uint8Array(W * H * 4);
  const top = [225, 238, 255], mid = [255, 244, 226], low = [150, 132, 104];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {   // row 0 is the bottom
    const t = y / (H - 1), a = t < 0.5 ? low : mid, b = t < 0.5 ? mid : top, k = t < 0.5 ? t * 2 : t * 2 - 1;
    for (let c = 0; c < 3; c++) d[(y * W + x) * 4 + c] = a[c] + (b[c] - a[c]) * k;
    d[(y * W + x) * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, W, H); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; return t;
})();
const smoothMats = new Map();
// The smooth, slightly shiny copy of a material (by colour and roughness), shared by everything on the cycle.
function smooth(src) {
  const key = src.color.getHexString() + src.roughness + src.metalness + src.emissive.getHexString();
  if (!smoothMats.has(key)) {
    const m = src.clone(); m.flatShading = false; m.envMap = skyMap; m.envMapIntensity = 0.7; smoothMats.set(key, m);
  }
  return smoothMats.get(key);
}
const paint = (color, roughness = 0.75) => smooth(new THREE.MeshStandardMaterial({ color, roughness }));
// Rounds off a model's shading; edges sharper than the angle stay crisp.
function soften(root) {
  root.traverse((o) => { if (o.isMesh) { o.geometry = toCreasedNormals(o.geometry, 0.95); o.material = smooth(o.material); } });
}

const C = {
  frame: '#c5302c', frame2: '#2a2d33', tyre: '#24262b', rim: '#a9afb3', seat: '#26282d',
  shirt: '#66798a', skin: '#bd855c', hair: '#1f1917', trousers: '#333842',
};

const _hip = new THREE.Vector3(), _ank = new THREE.Vector3(), _knee = new THREE.Vector3(), _dir = new THREE.Vector3(), _bend = new THREE.Vector3(), _up = new THREE.Vector3(0, 1, 0);
const THIGH = 0.63, SHIN = 0.62;   // leg lengths, hip to knee to ankle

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
    this.push = 0;
    this.root = new THREE.Group();        // position + heading
    this.body = new THREE.Group();        // lean + bounce
    this.root.add(this.body);
    this.root.scale.setScalar(TUNING.size);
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
    torso.position.set(0, 1.84, -0.18); torso.rotation.x = 0.3; torso.castShadow = true;
    const headM = new THREE.Mesh(new THREE.SphereGeometry(0.165, 12, 10), mat(C.skin)); headM.position.set(0, 2.48, 0.03); headM.castShadow = true;
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(C.hair)); hair.position.set(0, 2.5, 0.02);
    this.rider.add(torso, headM, hair,
      cyl([0.23, 2.08, -0.08], [0.36, 1.6, 0.52], 0.055, C.shirt),
      cyl([-0.23, 2.08, -0.08], [-0.36, 1.6, 0.52], 0.055, C.shirt));
    // legs bend at the knee and follow the pedals every frame (see sync): long trousers and plain shoes
    this.legs = new THREE.Group(); this.body.add(this.legs);
    const add = (geo, m) => { const o = new THREE.Mesh(geo, m); o.castShadow = o.receiveShadow = true; this.legs.add(o); return o; };
    this.legParts = [0, 1].map(() => ({
      thigh: add(new THREE.CylinderGeometry(0.104, 0.078, THIGH, 14), paint(C.trousers, 0.92)),
      knee: add(new THREE.SphereGeometry(0.079, 12, 8), paint(C.trousers, 0.92)),
      shin: add(new THREE.CylinderGeometry(0.077, 0.062, SHIN * 0.96, 14).translate(0, SHIN * 0.02, 0), paint(C.trousers, 0.92)),
      shoe: add(new THREE.CapsuleGeometry(0.058, 0.15, 4, 12).rotateX(Math.PI / 2).scale(0.95, 0.85, 1).translate(0, 0, 0.05), paint('#45474b', 0.8)),
      sole: add(new THREE.BoxGeometry(0.1, 0.026, 0.26).translate(0, -0.05, 0.05), paint('#cfcabd', 0.85)),
    }));

    // soft blob shadow helper so the cycle reads well even in building shadow
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 32);
    gr.addColorStop(0, 'rgba(30,24,60,0.4)'); gr.addColorStop(1, 'rgba(30,24,60,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 2.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2; blob.scale.set(0.7, 1.4, 1); blob.position.y = 0.04 / TUNING.size; this.root.add(blob);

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
    for (const o of [frame, wf, wr, crank, rider]) soften(o);
  }

  reset(x, z, heading) {
    this.pos.set(x, z); this.h = heading; this.v = 0; this.lean = 0; this.wheelA = 0; this.pedalA = 0;
    this.hop = 0; this.hopV = 0; this.turn = 0; this.push = 0; this.stickMode = null;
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
    // In the follow and rider's-eyes views the camera turns with the cycle, so there the stick works like a
    // car's instead: up = pedal, down = back up, sideways = steer.
    let stickTurn = false;
    if (!inp.stickActive) this.stickMode = null;
    else if (inp.car) {
      const mag = Math.min(1, Math.hypot(inp.stickX, inp.stickY));
      steer = clamp(-inp.stickX * 1.1, -1, 1);
      throttle = inp.stickY > 0.6 * mag ? -inp.stickY : Math.max(0.45 * mag, -inp.stickY);
    }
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

    // speed, like a real cycle: the first pedal strokes are slow and heavy, then it builds up and levels off.
    // A stick pushed half way rides at half the speed. Pulling back while rolling forward is the brake.
    const v0 = this.v;
    if (inp.brake) this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), T.brake * dt);
    else if (throttle * this.v < 0) { this.v += throttle * T.brake * dt; if (this.v * v0 < 0) this.v = 0; }
    else if (throttle !== 0) {
      const goal = throttle * (throttle > 0 ? T.maxSpeed : T.reverseSpeed), left = goal - this.v;
      if (Math.abs(goal) > Math.abs(this.v)) this.v += left / (throttle > 0 ? T.pickUp : 0.9) * (T.firstPush + (1 - T.firstPush) * Math.min(1, Math.abs(this.v) / 2.5)) * dt;
      else this.v += left * T.drag * dt;
    } else this.v -= Math.sign(this.v) * Math.min(Math.abs(this.v), (Math.abs(this.v) * T.drag + 0.25) * dt);
    this.v = clamp(this.v, -T.reverseSpeed, T.maxSpeed);
    this.push += (clamp((this.v - v0) / Math.max(dt, 1e-4) / 3.5, 0, 1) - this.push) * Math.min(1, dt * 5);   // how hard the rider is pedalling

    // steering: a bit of turning even when slow, full turning once moving
    // (with the stick it can swing round on the spot, so pointing anywhere works even from standstill)
    const grip = stickTurn ? 1 : Math.min(1, Math.abs(this.v) / 2) * 0.7 + 0.3;
    const dir = this.v < -0.1 && !stickTurn ? -1 : 1;
    const turn = steer * T.turnRate * grip * dir;
    this.turn += (turn - this.turn) * Math.min(1, dt * 10);
    this.h += this.turn * dt;

    // move in short steps, so the small cycle can't jump through a thin wall at full speed
    const f = this.forward, go = Math.sign(this.v);
    const steps = Math.max(1, Math.ceil(Math.abs(this.v) * dt / (T.radius * 0.5)));
    let into = -1;   // how squarely it met something: 1 = head on, 0 = just brushing along it
    for (let i = 0; i < steps; i++) {
      this.pos.x += f.x * this.v * dt / steps;
      this.pos.y += f.y * this.v * dt / steps;
      const ox = this.pos.x, oz = this.pos.y;
      if (!this.collide(colliders)) continue;
      const px = this.pos.x - ox, pz = this.pos.y - oz, pl = Math.hypot(px, pz) || 1;
      into = Math.max(into, -(px * f.x + pz * f.y) / pl * go);
    }
    // head on: a small bounce back. At a slant: slide along it, losing only some speed
    if (into > 0.75) {
      if (Math.abs(this.v) > 2.5) this.hopV = Math.min(3, Math.abs(this.v) * 0.25);
      this.v *= -0.25;
    } else if (into > 0) this.v *= Math.max(0, 1 - into * 4 * dt);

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
    this.wheelA += (this.v / (0.52 * T.size)) * dt;
    this.pedalA += clamp(this.v * 1.05, -4, 11) * dt;   // feet keep a believable pace even flat out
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
    this.root.position.set(this.pos.x, 0.045, this.pos.y);   // on top of the road surface
    this.root.rotation.y = this.h;
    this.body.rotation.z = this.lean;
    const bob = Math.abs(this.v) > 0.5 ? Math.sin(this.pedalA * 2) * 0.02 : 0;
    this.body.position.y = this.hop + bob;
    this.front.rotation.x = this.wheelA; this.rear.rotation.x = this.wheelA;
    this.front.rotation.y = clamp(this.turn * 0.25, -0.5, 0.5);
    this.crank.rotation.x = this.pedalA;
    this.rider.rotation.x = 0.03 + this.push * 0.11;   // leans into the first pedal strokes, sits up once rolling
    // legs: hip -> knee -> ankle. The knee sits where thigh and shin meet, always bending forward
    const ca = Math.cos(this.pedalA), sa = Math.sin(this.pedalA);
    this.legParts.forEach((L, i) => {
      const sd = i ? -1 : 1, x = sd * 0.2;
      _hip.set(sd * 0.1, 1.5, -0.26);
      _ank.set(x, 0.55 + sd * 0.22 * ca + 0.13, -0.05 + sd * 0.22 * sa - 0.03);
      _dir.subVectors(_ank, _hip); const d = Math.min(_dir.length(), THIGH + SHIN - 0.005); _dir.normalize();
      const along = (THIGH * THIGH - SHIN * SHIN + d * d) / (2 * d), out = Math.sqrt(Math.max(0, THIGH * THIGH - along * along));
      _bend.set(sd * 0.12, 0, 1); _bend.addScaledVector(_dir, -_bend.dot(_dir)).normalize();
      _knee.copy(_hip).addScaledVector(_dir, along).addScaledVector(_bend, out);
      const span = (o, a, b) => { o.position.addVectors(a, b).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(_up, _dir.subVectors(a, b).normalize()); };
      span(L.thigh, _hip, _knee);
      L.knee.position.copy(_knee);
      span(L.shin, _knee, _ank);
      L.shoe.position.set(_ank.x, _ank.y - 0.045, _ank.z + 0.01); L.sole.position.copy(L.shoe.position);
      L.shoe.rotation.x = L.sole.rotation.x = 0.12 * sa * sd;
    });
  }

  // how bright the sky around the rider is (1 = day, 0 = night)
  setDaylight(k) { for (const m of smoothMats.values()) m.envMapIntensity = 0.34 + 0.36 * k; }
}
