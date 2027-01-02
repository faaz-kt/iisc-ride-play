// The painted ground. The aerial view says where there is grass, sand, bare red earth or paving; here it is repainted in
// the map's own few colours, so it looks drawn rather than photographed. The grass (src/grass.js) reads the same picture.
import * as THREE from 'three';
import { groundTex, buildings } from './data.js?v=270102215313';
import { paintGround, bareStrips, PAVED } from './art.js?v=270102215313';
import { isTouch } from './controls.js?v=270102215313';

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const LAWN = [hex('#6b9a45'), hex('#93b957')], SAND = [hex('#d9a068'), hex('#f0cd96')], PAVE = [hex('#b3a792'), hex('#d8ccb6')];

export function loadGround() {
  if (!groundTex) return Promise.resolve(null);
  return new Promise((done) => {
    new THREE.ImageLoader().load(groundTex.url, (img) => {
      const [x0, z0, x1, z1] = groundTex.bounds, k = isTouch ? 1.4 : 2.6, W = Math.round((x1 - x0) * k), H = Math.round((z1 - z0) * k);
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };
      const a = mk(); a.drawImage(img, 0, 0, W, H);
      const im = a.getImageData(0, 0, W, H), p = im.data;
      for (let i = 0, y = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) {
        const r = p[i], g = p[i + 1], b = p[i + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (r + g + b) / 765;
        const t = Math.max(0, Math.min(1, (g - Math.max(r, b) + 4) / 14));                      // how green
        const w = Math.max(0, Math.min(1, ((mx - mn) / (mx + 1) - 0.1) / 0.14));                 // how warm (sand and earth) or grey (paving)
        const wob = 0.5 + 0.28 * Math.sin(x * 0.031 / k * 2.6 + 2.1 * Math.sin(y * 0.017)) + 0.22 * Math.sin(y * 0.043 + 1.4 * Math.sin(x * 0.023));
        const s = Math.max(0, Math.min(1, (l - 0.38) * 1.6 * 0.6 + wob * 0.45));
        for (let c = 0; c < 3; c++) {
          const lawn = LAWN[0][c] + (LAWN[1][c] - LAWN[0][c]) * s, sand = SAND[0][c] + (SAND[1][c] - SAND[0][c]) * s, pave = PAVE[0][c] + (PAVE[1][c] - PAVE[0][c]) * s;
          p[i + c] = (pave + (sand - pave) * w) * (1 - t) + lawn * t;
        }
      }
      a.putImageData(im, 0, 0);
      a.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); paintGround(a); a.setTransform(1, 0, 0, 1, 0, 0);
      // grass mask: none on roads, paths and buildings
      const m = mk(); m.fillStyle = '#fff'; m.fillRect(0, 0, W, H); m.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); m.fillStyle = m.strokeStyle = '#000'; m.lineCap = m.lineJoin = 'round';
      const line = (pts) => { m.beginPath(); pts.forEach(([x, z], i) => (i ? m.lineTo(x, z) : m.moveTo(x, z))); };
      // mown lawns beside the roads and round the buildings: half as tall as the open grass
      m.strokeStyle = '#8c8c8c'; const strips = bareStrips(); for (const [pts, w] of strips) { m.lineWidth = w + 9; line(pts); m.stroke(); }
      m.lineWidth = 11; for (const b of buildings) { line(b.poly); m.closePath(); m.stroke(); }
      m.strokeStyle = '#000';
      for (const [pts, w] of strips) { m.lineWidth = w; line(pts); m.stroke(); }
      for (const p of PAVED) { m.lineWidth = 0.3; line(p.poly); m.closePath(); m.fill(); m.stroke(); }
      m.lineWidth = 1.2; for (const b of buildings) { line(b.poly); m.closePath(); m.fill(); m.stroke(); }
      const A = a.getImageData(0, 0, W, H).data, B = m.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4);
      for (let i = 0; i < out.length; i += 4) {
        const green = Math.max(0, Math.min(1, (A[i + 1] - Math.max(A[i], A[i + 2]) - 4) / 14));
        out[i] = A[i]; out[i + 1] = A[i + 1]; out[i + 2] = A[i + 2]; out[i + 3] = green * B[i];
      }
      const mask = new THREE.DataTexture(out, W, H); mask.magFilter = mask.minFilter = THREE.LinearFilter; mask.needsUpdate = true;
      const map = new THREE.CanvasTexture(a.canvas); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
      done({ map, mask });
    }, undefined, () => done(null));
  });
}
