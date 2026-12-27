// Little effects: dust puffs (hard braking, sharp turns, knocking things over) and confetti bursts.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();

export function buildFx(scene) {
  // dust puffs: soft cream blobs that grow and fade
  const PUFFS = 60;
  const puffMat = new THREE.MeshStandardMaterial({ color: '#f3ead8', roughness: 1, transparent: true, opacity: 0.75, depthWrite: false, flatShading: true });
  const puffs = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.35, 0), puffMat, PUFFS);
  puffs.frustumCulled = false; scene.add(puffs);
  const P = Array.from({ length: PUFFS }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 1 }));
  let pi = 0;
  function puff(x, y, z, n = 3, spread = 1) {
    for (let k = 0; k < n; k++) {
      const p = P[pi]; pi = (pi + 1) % PUFFS;
      p.life = 1; p.x = x + (Math.random() - 0.5) * 0.4 * spread; p.y = y; p.z = z + (Math.random() - 0.5) * 0.4 * spread;
      p.vx = (Math.random() - 0.5) * 1.6 * spread; p.vy = 0.6 + Math.random() * 0.8; p.vz = (Math.random() - 0.5) * 1.6 * spread;
      p.s = 0.5 + Math.random() * 0.6;
    }
  }

  // confetti: bright little flakes that burst up, flutter and fall
  const CONF = 220;
  const confMat = new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide });
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.16, 0.1), confMat, CONF);
  conf.frustumCulled = false; scene.add(conf);
  const COLORS = ['#ff4f6d', '#ffd23f', '#2ec4b6', '#3a86ff', '#ff7a3d', '#8e44ad'].map((c) => new THREE.Color(c));
  const C = Array.from({ length: CONF }, (_, i) => { conf.setColorAt(i, COLORS[i % COLORS.length]); return { life: 0 }; });
  let ci = 0;
  function confetti(x, y, z, n = 90) {
    for (let k = 0; k < n; k++) {
      const c = C[ci]; ci = (ci + 1) % CONF;
      const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 4;
      Object.assign(c, { life: 3 + Math.random(), x, y, z, vx: Math.cos(a) * sp, vy: 6 + Math.random() * 6, vz: Math.sin(a) * sp,
        rx: Math.random() * 6, ry: Math.random() * 6, wr: (Math.random() - 0.5) * 14 });
    }
  }

  function update(dt) {
    let any = false;
    for (let i = 0; i < PUFFS; i++) {
      const p = P[i];
      if (p.life > 0) {
        p.life -= dt * 1.4; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vy *= 1 - dt;
        const k = Math.max(0, p.life), s = p.s * (1.6 - k);
        _m.compose(_p.set(p.x, p.y, p.z), _q.identity(), _s.set(s * k, s * k, s * k)); any = true;
      } else _m.compose(_p.set(0, -50, 0), _q.identity(), _s.set(0, 0, 0));
      puffs.setMatrixAt(i, _m);
    }
    puffs.instanceMatrix.needsUpdate = true; puffs.visible = any;
    let anyC = false;
    for (let i = 0; i < CONF; i++) {
      const c = C[i];
      if (c.life > 0) {
        c.life -= dt; c.vy -= 9 * dt; c.vx *= 1 - 1.5 * dt; c.vz *= 1 - 1.5 * dt; if (c.vy < -2.2) c.vy = -2.2;
        c.x += c.vx * dt; c.y += c.vy * dt; c.z += c.vz * dt;
        if (c.y < 0.02) { c.y = 0.02; c.vx = c.vz = 0; c.wr = 0; }
        c.rx += c.wr * dt; c.ry += c.wr * 0.7 * dt;
        const k = Math.min(1, c.life * 2);
        _m.compose(_p.set(c.x, c.y, c.z), _q.setFromEuler(_e.set(c.rx, c.ry, 0)), _s.set(k, k, k)); anyC = true;
      } else _m.compose(_p.set(0, -50, 0), _q.identity(), _s.set(0, 0, 0));
      conf.setMatrixAt(i, _m);
    }
    conf.instanceMatrix.needsUpdate = true; conf.visible = anyC;
  }
  return { puff, confetti, update };
}
