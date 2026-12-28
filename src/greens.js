// Small green things that make old stone look lived with: figs and ferns that have seeded themselves on the Main
// Building's tower and ledges, clipped bushes along its foot, and undergrowth below the trees round it.
import * as THREE from 'three';
import { fluff, leafMaterial } from './foliage.js?v=261228224209';
import { groves } from './art.js?v=261228224209';
import { isTouch } from './controls.js?v=261228224209';

function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// one leafy ball, about 1 unit in radius, used at many sizes
function puff(detail, cards, size) {
  const g = new THREE.IcosahedronGeometry(0.82, detail).toNonIndexed(), p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { const t = 0.66 + 0.34 * (p.getY(i) * 0.5 + 0.5); c.push(t * 0.96, t, t * 0.9); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  return fluff(g, { size, cover: 2.4, round: 0.8, max: cards, seed: 21 });
}

export function buildGreens(root, wind) {
  const R = rnd(77), list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), col = new THREE.Color();
  const put = (x, y, z, r, sy = 0.85, hex = '#4b7a35') => list.push({ x, y, z, r, sy, hex });
  const LEAFY = ['#3f6d31', '#4b7a35', '#577f33', '#376032'];
  // ---- plants growing out of the tower, turrets and gutters: [x, y, z, size, tall]
  for (const [x, y, z, r, sy] of [
    [118.45, 16.35, -26.5, 0.5, 1.1], [118.75, 15.7, -25.9, 0.36, 1.5], [114.6, 16.1, -26.4, 0.3, 0.9], [118.5, 15.05, -26.75, 0.26, 1.7],           // the balcony
    [118.1, 18.95, -26.1, 0.4, 1.1], [114.95, 18.85, -26.1, 0.28, 0.8], [116.5, 21.85, -25.85, 0.24, 0.9], [117.5, 21.75, -25.3, 0.3, 1.2],            // under the lantern and dome
    [113.0, 10.9, -30.2, 0.34, 1.2], [112.3, 8.1, -30.55, 0.3, 0.9], [120.6, 8.15, -30.5, 0.4, 1.1], [119.9, 11.0, -29.9, 0.24, 1.0],                   // the turrets
    [120.75, 7.2, -29.3, 0.42, 0.9], [112.2, 7.1, -29.4, 0.3, 0.8], [134.4, 6.95, -28.6, 0.36, 0.8], [100.6, 6.95, -30.3, 0.34, 0.9],                    // corners where the gutters meet
    [118.35, 13.0, -23.6, 0.2, 1.4], [114.6, 11.4, -23.0, 0.2, 1.4],
  ]) for (let i = 0; i < 4; i++) {   // each one a straggly tuft: a few small sprigs, some hanging down
    const k = r * (i ? 0.34 + R() * 0.3 : 0.62), hang = i === 3 ? -r * 0.9 : (R() - 0.3) * r * 0.7;
    put(x + (i ? (R() - 0.5) * r * 1.5 : 0), y + hang, z + (i ? (R() - 0.5) * r * 1.2 : 0), k, sy * (0.8 + R() * 0.5), LEAFY[Math.floor(R() * 4)]);
  }
  // ---- clipped bushes at the foot of the front, either side of the door and below the wings
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) put(116.5 + s * (2.5 + i * 0.62), 0.34, -31.9 - (i % 2) * 0.12, 0.42 + R() * 0.08, 0.95, i % 2 ? '#4f8036' : '#457433');
  for (const [x0, x1, z0, z1] of [[94.6, 100, -32.4, -31.9], [135, 140.2, -29.9, -29.5]]) for (let i = 0; i < 8; i++) { const t = i / 7; put(x0 + (x1 - x0) * t, 0.3, z0 + (z1 - z0) * t, 0.38 + R() * 0.12, 0.9, LEAFY[i % 4]); }
  // ---- undergrowth in the groves
  for (const [x, z, r] of groves.bushes) put(x, r * 0.55, z, r, 0.8, LEAFY[Math.floor(R() * 4)]);

  const geo = puff(isTouch ? 0 : 1, isTouch ? 26 : 70, 0.62), im = new THREE.InstancedMesh(geo, leafMaterial({ windUniform: wind, wind: 0.0 }), list.length);
  list.forEach((b, i) => {
    q.setFromAxisAngle(up, R() * 6.28); m.compose(new THREE.Vector3(b.x, b.y, b.z), q, new THREE.Vector3(b.r, b.r * b.sy, b.r)); im.setMatrixAt(i, m);
    im.setColorAt(i, col.set(b.hex).offsetHSL((R() - 0.5) * 0.03, 0, (R() - 0.5) * 0.05));
  });
  im.castShadow = true; im.computeBoundingSphere(); root.add(im);
  return { update(px, pz) { im.visible = Math.hypot(px - 116, pz + 30) < 240; } };
}
