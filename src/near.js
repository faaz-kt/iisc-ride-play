// Many copies of one small solid thing (edging stones, posts, window sunshades...), of which only the ones near you are drawn.
import * as THREE from 'three';

const CELL = 12;
export class Near {
  // items: [x, y, z, turn, size along, up, across, colour]
  constructor(root, geo, material, items, { R = 40, max = 800, shadow = true } = {}) {
    this.R = R; this.cells = new Map(); this.add(items);
    this.im = new THREE.InstancedMesh(geo, material, items.length ? Math.min(max, items.length) : max); this.max = this.im.instanceMatrix.count;
    this.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(this.max * 3), 3);
    this.im.count = 0; this.im.frustumCulled = false; this.im.castShadow = shadow; this.im.receiveShadow = true; root.add(this.im); this.last = null;
  }
  add(items, owner) {
    const c = new THREE.Color();
    for (const t of items) { const k = Math.floor(t[0] / CELL) + ',' + Math.floor(t[2] / CELL); c.set(t[7]); t[7] = [c.r, c.g, c.b]; t[8] = owner; (this.cells.get(k) || this.cells.set(k, []).get(k)).push(t); }
    this.last = null;
  }
  // leave out everything that belongs to these buildings (the camera is looking through them)
  hide(names) { const a = names.join('|'); if (a === (this.hid || '')) return; this.hid = a; this.hidden = names.length ? new Set(names) : null; this.last = null; }
  update(px, pz, far) {
    this.im.visible = !far; if (far) return;
    if (this.last && Math.hypot(px - this.last[0], pz - this.last[1]) < 4) return;
    this.last = [px, pz];
    const R = this.R, e = this.im.instanceMatrix.array, col = this.im.instanceColor.array, x0 = Math.floor((px - R) / CELL), x1 = Math.floor((px + R) / CELL), z0 = Math.floor((pz - R) / CELL), z1 = Math.floor((pz + R) / CELL);
    let j = 0;
    for (let a = x0; a <= x1; a++) for (let b = z0; b <= z1; b++) for (const t of this.cells.get(a + ',' + b) || []) {
      if (j >= this.max || (this.hidden && this.hidden.has(t[8])) || (t[0] - px) ** 2 + (t[2] - pz) ** 2 > R * R) continue;
      const c = Math.cos(t[3]), s = Math.sin(t[3]), o = j * 16;
      e[o] = c * t[4]; e[o + 1] = 0; e[o + 2] = -s * t[4]; e[o + 3] = 0; e[o + 4] = 0; e[o + 5] = t[5]; e[o + 6] = 0; e[o + 7] = 0;
      e[o + 8] = s * t[6]; e[o + 9] = 0; e[o + 10] = c * t[6]; e[o + 11] = 0; e[o + 12] = t[0]; e[o + 13] = t[1]; e[o + 14] = t[2]; e[o + 15] = 1;
      col[j * 3] = t[7][0]; col[j * 3 + 1] = t[7][1]; col[j * 3 + 2] = t[7][2]; j++;
    }
    this.im.count = j; this.im.instanceMatrix.needsUpdate = true; this.im.instanceColor.needsUpdate = true;
  }
}
// a block with its top edges taken off a little, sitting on the ground: 1 x 1 x 1
export function stoneGeo(b = 0.16) {
  const P = [], q = (a, c, d, e) => P.push(...a, ...c, ...d, ...a, ...d, ...e), h = 0.5, t = h - b;
  const B = [[-h, 0, -h], [h, 0, -h], [h, 0, h], [-h, 0, h]], M = [[-h, 1 - b, -h], [h, 1 - b, -h], [h, 1 - b, h], [-h, 1 - b, h]], T = [[-h, 1, -t], [h, 1, -t], [h, 1, t], [-h, 1, t]];
  q(T[0], T[3], T[2], T[1]);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; q(B[i], M[i], M[j], B[j]); q(M[i], T[i], T[j], M[j]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); return g;
}

