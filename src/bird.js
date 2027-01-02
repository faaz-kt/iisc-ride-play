// Fly over the campus as a brahminy kite (the chestnut-and-white bird that circles over Bengaluru).
// Stick or A/D banks and turns, W / stick up climbs, S / stick down dives, brake (or Space) hangs on the wind.
import * as THREE from 'three';
import { mat } from './kit.js?v=270102215313';
import { pointInPoly, clamp, audioCtx } from './util.js?v=270102215313';
import { buildings, BOUNDS } from './data.js?v=270102215313';

const C = { back: '#a4501f', belly: '#fff6e6', wing: '#b85c25', tip: '#3a2418', beak: '#f2b632', eye: '#1b1b22', leg: '#e8a22e' };
const smooth = (color) => mat(color, { flatShading: false, roughness: 0.75 });

// A wing panel: a flat tapered board with rounded thickness. x runs outwards, z is front (+) to back (-).
function panel(span, c0, c1, sweep, thick, color) {
  const s = new THREE.Shape();
  s.moveTo(0, c0 * 0.5);
  s.quadraticCurveTo(span * 0.5, c0 * 0.5 + 0.05, span, c1 * 0.5 + sweep);
  s.lineTo(span, -c1 * 0.5 + sweep);
  s.quadraticCurveTo(span * 0.5, -c0 * 0.56, 0, -c0 * 0.5);
  const g = new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.025, bevelSegments: 2, curveSegments: 8 });
  g.rotateX(Math.PI / 2); g.translate(0, thick / 2, 0);   // shape y becomes z
  const m = new THREE.Mesh(g, smooth(color)); m.castShadow = true; return m;
}

export class Bird {
  constructor(scene) {
    this.root = new THREE.Group(); this.body = new THREE.Group(); this.root.add(this.body); scene.add(this.root);
    const add = (geo, color, x, y, z, parent = this.body) => { const m = new THREE.Mesh(geo, smooth(color)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; };
    add(new THREE.SphereGeometry(0.2, 18, 12).scale(1, 0.92, 2.1), C.back, 0, 0, -0.06);
    add(new THREE.SphereGeometry(0.185, 18, 12).scale(1, 0.9, 1.5), C.belly, 0, -0.03, 0.14);
    this.head = new THREE.Group(); this.head.position.set(0, 0.08, 0.46); this.body.add(this.head);
    add(new THREE.SphereGeometry(0.155, 18, 12), C.belly, 0, 0, 0, this.head);
    add(new THREE.ConeGeometry(0.055, 0.17, 10).rotateX(Math.PI / 2 + 0.35), C.beak, 0, -0.035, 0.18, this.head);
    for (const sx of [-1, 1]) {
      add(new THREE.SphereGeometry(0.03, 8, 6), C.eye, sx * 0.1, 0.04, 0.1, this.head);
      add(new THREE.CapsuleGeometry(0.02, 0.1, 3, 6).rotateX(Math.PI / 2), C.leg, sx * 0.07, -0.19, -0.16);
    }
    this.tail = new THREE.Group(); this.tail.position.set(0, 0.01, -0.42); this.body.add(this.tail);
    for (const a of [-0.42, -0.21, 0, 0.21, 0.42]) {
      const f = add(new THREE.BoxGeometry(0.11, 0.025, 0.44).translate(0, 0, -0.2), a === 0 ? C.back : C.wing, 0, Math.abs(a) * 0.02, 0, this.tail); f.rotation.y = a;
    }
    // wings: shoulder -> wrist -> five spread finger feathers
    this.wings = [-1, 1].map((sx) => {
      const inner = new THREE.Group(); inner.position.set(sx * 0.13, 0.05, 0.08); inner.scale.x = sx; this.body.add(inner);
      inner.add(panel(0.62, 0.46, 0.42, 0.07, 0.03, C.wing));
      const outer = new THREE.Group(); outer.position.set(0.62, 0, 0.07); inner.add(outer);
      outer.add(panel(0.42, 0.42, 0.3, -0.03, 0.025, C.wing));
      for (let i = 0; i < 5; i++) {
        const f = add(new THREE.BoxGeometry(0.4, 0.02, 0.075).translate(0.19, 0, 0), C.tip, 0.4, 0, 0.1 - i * 0.075, outer);
        f.rotation.y = -0.18 + i * 0.17;
      }
      inner.traverse((o) => { if (o.isMesh && sx < 0) { o.material = o.material.clone(); o.material.side = THREE.DoubleSide; } });
      return { inner, outer };
    });
    this.root.visible = false;
    this.pos = new THREE.Vector3(); this.h = 0; this.v = 13; this.climb = 0; this.bank = 0; this.flap = 0; this.power = 0; this.t = 0;
    // a soft spot on the ground under the bird, so you can judge the height
    this.spot = new THREE.Mesh(new THREE.CircleGeometry(0.9, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.22, depthWrite: false }));
    this.spot.visible = false; scene.add(this.spot);
  }

  enter(x, z, h, y = 2.5) { this.pos.set(x, y, z); this.root.scale.setScalar(1); this.h = h; this.v = 10; this.climb = 0; this.bank = 0; this.lift = y > 5 ? 0 : 2.2; this.root.visible = this.spot.visible = true; this.sync(0); }
  leave() { this.root.visible = this.spot.visible = false; }
  get forward() { return new THREE.Vector2(Math.sin(this.h), Math.cos(this.h)); }

  update(dt, inp) {
    this.t += dt;
    let turn = inp.steer, up = inp.throttle;
    if (inp.stickActive) { turn = clamp(-inp.stickX * 1.1, -1, 1); up = clamp(-inp.stickY * 1.1, -1, 1); }
    if (this.lift > 0) { this.lift -= dt; up = Math.max(up, 0.9); }   // take-off
    // diving trades height for speed, climbing costs some; the brake hangs almost still on the wind
    const want = inp.brake ? 2.2 : 13 - up * 4.5 + (up < 0 ? 5 * -up : 0);
    this.v += (want - this.v) * Math.min(1, dt * (inp.brake ? 2.5 : 1.2));
    this.climb += (up * (up > 0 ? 8 : 11) - this.climb) * Math.min(1, dt * 2.6);
    this.bank += (turn - this.bank) * Math.min(1, dt * 3.2);
    this.h += this.bank * 1.35 * dt;
    const f = this.forward;
    this.pos.x += f.x * this.v * dt; this.pos.z += f.y * this.v * dt; this.pos.y += this.climb * dt;
    // never through a roof or the ground: it is lifted smoothly over whatever is below or just ahead
    let floor = 1.3;
    for (const [ax, az] of [[this.pos.x, this.pos.z], [this.pos.x + f.x * 5, this.pos.z + f.y * 5]]) {
      for (const b of buildings) {
        const p = b.poly[0]; if (Math.abs(p[0] - ax) > 90 || Math.abs(p[1] - az) > 90) continue;
        if (b.h + 1.6 > floor && pointInPoly(ax, az, b.poly)) floor = b.h + 1.6;
      }
    }
    if (this.pos.y < floor) { this.pos.y += (floor - this.pos.y) * Math.min(1, dt * 7); if (this.climb < 0) this.climb *= 0.8; }
    if (this.pos.y > 62) { this.pos.y = 62; if (this.climb > 0) this.climb = 0; }
    // turned gently back at the edge of the campus
    const mx = 25;
    if (this.pos.x < BOUNDS[0] - mx || this.pos.x > BOUNDS[2] + mx || this.pos.z < BOUNDS[1] - mx || this.pos.z > BOUNDS[3] + mx) {
      const cx = (BOUNDS[0] + BOUNDS[2]) / 2 - this.pos.x, cz = (BOUNDS[1] + BOUNDS[3]) / 2 - this.pos.z;
      const d = Math.atan2(Math.sin(Math.atan2(cx, cz) - this.h), Math.cos(Math.atan2(cx, cz) - this.h));
      this.h += clamp(d, -1, 1) * 1.6 * dt;
    }
    // flaps when climbing or slow, glides otherwise with now and then a lazy beat
    const lazy = Math.sin(this.t * 0.7) > 0.8 ? 0.45 : 0;
    const p = Math.max(up > 0.15 ? 0.55 + up * 0.45 : 0, inp.brake ? 0.8 : 0, lazy);
    this.power += (p - this.power) * Math.min(1, dt * 3);
    this.flap += dt * (5 + this.power * 7);
    this.sync(dt);
  }

  // a lazy circle on the wind
  soar(dt, cx, cz, r, y) {
    this.t += dt; const a = this.t * 0.42;
    this.root.visible = true; this.spot.visible = false; this.root.scale.setScalar(1.5);
    this.pos.set(cx + Math.cos(a) * r, y + Math.sin(this.t * 0.31) * 1.6, cz + Math.sin(a) * r * 0.8); this.h = -a;
    this.climb = 0; this.bank = -0.55; const p = Math.sin(this.t * 0.6) > 0.82 ? 0.6 : 0; this.power += (p - this.power) * Math.min(1, dt * 2); this.flap += dt * (5 + this.power * 6);
    this.sync();
  }

  sync() {
    this.root.position.copy(this.pos); this.root.rotation.y = this.h;
    this.body.rotation.set(-Math.atan2(this.climb, Math.max(6, this.v)) * 0.8, 0, -this.bank * 0.75, 'YXZ');
    this.body.position.y = -Math.sin(this.flap) * 0.09 * this.power;
    const a = Math.sin(this.flap) * 0.75 * this.power, b = Math.sin(this.flap - 0.9) * 0.6 * this.power;
    for (const w of this.wings) {
      const sx = w.inner.scale.x;
      w.inner.rotation.z = (0.13 + a) * sx; w.outer.rotation.z = -0.1 + b;
    }
    this.tail.rotation.set(0.08 - this.climb * 0.02, 0, -this.bank * 0.35);
    this.head.rotation.set(0, this.bank * 0.35, this.bank * 0.4);
    this.spot.position.set(this.pos.x, 0.09, this.pos.z);
    const s = 1 + this.pos.y * 0.03; this.spot.scale.set(s, 1, s); this.spot.material.opacity = 0.24 / (1 + this.pos.y * 0.05);
  }

  // the kite's long, falling, whinnying call
  call() {
    const a = audioCtx(); if (!a) return;
    const t = a.currentTime, o = a.createOscillator(), g = a.createGain(), l = a.createOscillator(), lg = a.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(2500, t); o.frequency.exponentialRampToValueAtTime(1500, t + 1.1);
    l.frequency.value = 17; lg.gain.value = 110; l.connect(lg).connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.09, t + 0.08); g.gain.setValueAtTime(0.09, t + 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.15);
    o.connect(g).connect(a.destination); o.start(t); l.start(t); o.stop(t + 1.2); l.stop(t + 1.2);
  }
}
