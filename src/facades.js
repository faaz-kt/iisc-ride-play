// Depth for the ordinary buildings. Their walls are painted (src/buildings.js); here each painted window gets a real
// sunshade and sill, each floor its band, and the fins, plinths and entrance porches stand out from the wall, so they catch
// the light and throw shadows. All of it is plain blocks in one draw call, made when you first come near a building.
import * as THREE from 'three';
import { edgeNormal, area } from './kit.js?v=270102215313';
import { seeThrough } from './foliage.js?v=270102215313';
import { Near } from './near.js?v=270102215313';
import { isTouch } from './controls.js?v=270102215313';
import { porchOf } from './doors.js?v=270102215313';

// What stands out on each wall style. win: the painted window [x, y, w, h] in the 128 px picture of one floor (2 units wide;
// 256 px = 4 units for the double ones). hood / sill: [colour, how far out, thickness, extra width], band: along every floor
// line [colour, out, height], ledge: a continuous sunshade [colour, out, thickness, y px], fin: an upright at every 2 units
// [colour, out, width], frame: a raised border round each window [colour, out, width], foot: the plinth's colour
const R = {
  plain: { win: [40, 38, 48, 52], hood: ['#e8dfcd', 0.3, 0.05, 0.16], sill: ['#efe7d6', 0.1, 0.05, 0.1], band: ['#d9cfbd', 0.05, 0.1], foot: '#a59c8d' },
  granite: { win: [40, 34, 48, 58], hood: ['#d6cebe', 0.28, 0.06, 0.16], sill: ['#e0d8c8', 0.09, 0.05, 0.1], foot: '#8b867d' },
  cream: { win: [38, 38, 52, 56], hood: ['#ece2c8', 0.32, 0.05, 0.2], sill: ['#f4ecd6', 0.1, 0.05, 0.1], band: ['#e0d2ae', 0.05, 0.1], foot: '#9c948a' },
  white: { win: [40, 36, 48, 56], hood: ['#e9e4d9', 0.3, 0.05, 0.16], sill: ['#f6f2e9', 0.1, 0.05, 0.1], band: ['#ddd7c9', 0.05, 0.1], foot: '#a19a8e' },
  hostel: { win: [40, 22, 48, 52], hood: ['#f2e4b6', 0.28, 0.05, 0.14], sill: ['#f6efd9', 0.1, 0.05, 0.1], foot: '#a59a80' },
  mess: { win: [56, 34, 48, 52], hood: ['#f0e7d0', 0.3, 0.05, 0.16], sill: ['#f7f1e2', 0.1, 0.05, 0.1], foot: '#a59a86' },
  bio: { win: [14, 16, 100, 92], frame: ['#f4f1ea', 0.14, 0.08], band: ['#dedacf', 0.08, 0.14], foot: '#9a958b' },
  physics: { win: [36, 26, 60, 52], hood: ['#f4eade', 0.26, 0.05, 0.14], sill: ['#f7f2ea', 0.1, 0.05, 0.1], fin: ['#c97a5a', 0.16, 0.19], foot: '#8f8b84' },
  buffgreen: { win: [34, 34, 60, 58], hood: ['#dcd5c6', 0.34, 0.05, 0.18], sill: ['#e6dcc4', 0.1, 0.05, 0.1], band: ['#3f8a5c', 0.06, 0.18], foot: '#8f8778' },
  brickframe: { win: [34, 30, 60, 62], frame: ['#f2efe8', 0.1, 0.07], band: ['#f2efe8', 0.1, 0.16], fin: ['#f2efe8', 0.12, 0.16], foot: '#8f8a80' },
  ashlar: { win: [38, 34, 52, 56], hood: ['#cdc4b2', 0.28, 0.06, 0.16], sill: ['#d5ccba', 0.1, 0.05, 0.1], band: ['#c3b9a6', 0.05, 0.12], foot: '#8b8477' },
  serc: { win: [46, 26, 36, 66], fin: ['#d08e4c', 0.2, 0.2], band: ['#cf8d4b', 0.07, 0.1], foot: '#7c4a3a' },
  ee: { win: [42, 30, 44, 58], band: ['#4a8f97', 0.1, 0.16], sill: ['#d9cdb0', 0.1, 0.05, 0.16], foot: '#978b70' },
  sigproc: { win: [0, 30, 128, 46], fin: ['#a99d89', 0.2, 0.34], ledge: ['#e6e5df', 0.2, 0.06, 28], foot: '#8f8778' },
  csa: { win: [36, 34, 56, 54], frame: ['#dfd7c6', 0.3, 0.09], band: ['#cdc3b0', 0.05, 0.1], foot: '#a29885' },
  civil: { win: [38, 20, 52, 76], sill: ['#cdbfa2', 0.1, 0.05, 0.1], band: ['#c9bb9e', 0.06, 0.12], foot: '#8b8270' },
  mrc: { win: [14, 30, 100, 44], band: ['#8f2e2c', 0.3, 0.2], fin: ['#dcdad4', 0.34, 0.16], foot: '#8b8781' },
  aerotan: { win: [42, 36, 44, 46], sill: ['#cdb27e', 0.1, 0.05, 0.1], band: ['#cfb583', 0.04, 0.08], foot: '#9a6654' },
  cpdm: { win: [42, 44, 44, 58], hood: ['#2f7350', 0.44, 0.07, 0.16], sill: ['#d2bd98', 0.1, 0.05, 0.1], foot: '#94805f' },
  ipc: { win: [42, 44, 44, 58], hood: ['#37736a', 0.44, 0.07, 0.16], sill: ['#dcb87c', 0.1, 0.05, 0.1], foot: '#9a7a4a' },
  stores: { win: [42, 44, 44, 58], hood: ['#35855a', 0.4, 0.07, 0.16], sill: ['#c4b69f', 0.1, 0.05, 0.1], foot: '#857a67' },
  cense: { win: [30, 34, 68, 56], win2: [158, 34, 68, 56], hood: ['#f6f3ec', 0.3, 0.05, 0.14], sill: ['#f2ede3', 0.1, 0.05, 0.1], band: ['#8d8f92', 0.07, 0.12], foot: '#76787b' },
  ece: { win: [10, 40, 108, 40], ledge: ['#ece0c6', 0.32, 0.07, 36], band: ['#9a4a36', 0.05, 0.12], foot: '#8f8778' },
  ece2: { win: [40, 34, 48, 58], hood: ['#d98f78', 0.34, 0.07, 0.2], sill: ['#dcc7b2', 0.1, 0.05, 0.1], band: ['#d0b69f', 0.05, 0.12], foot: '#8f7a6a' },
  aero: { win: [32, 36, 64, 56], hood: ['#2f3236', 0.3, 0.05, 0.16], sill: ['#f4f2ec', 0.1, 0.05, 0.1], band: ['#dfdcd2', 0.05, 0.1], foot: '#8f8c85' },
  oldcream: { win: [40, 18, 48, 78], hood: ['#efe6cc', 0.28, 0.05, 0.16], sill: ['#f0e6cb', 0.1, 0.05, 0.1], band: ['#2f7a4f', 0.05, 0.15], foot: '#8f8778' },
  maroon: { win: [36, 28, 56, 60], frame: ['#efe2c6', 0.08, 0.06], band: ['#efe2c6', 0.08, 0.14], foot: '#8d7f70' },
  newhostel: { win: [36, 30, 56, 56], hood: ['#ebe5d8', 0.28, 0.05, 0.14], sill: ['#ffffff', 0.1, 0.05, 0.1], band: ['#cbc5b7', 0.06, 0.2], foot: '#9a958a' },
  nbh: { win: [170, 34, 44, 44], hood: ['#f3ecdc', 0.26, 0.05, 0.14], sill: ['#f6f0e2', 0.1, 0.05, 0.1], balcony: ['#f8f2e4', 0.55], foot: '#9a958a' },
  chemsci: { win: [46, 34, 42, 54], hood: ['#f3e3ca', 0.22, 0.06, 0.2], band: ['#ead3b2', 0.08, 0.12], foot: '#8a5a3c' },
  dese: { win: [40, 36, 48, 56], hood: ['#b8432f', 0.32, 0.05, 0.2], sill: ['#c9573f', 0.1, 0.05, 0.1], band: ['#d9cdb0', 0.05, 0.1], foot: '#8f8778' },
  caos: { win: [40, 40, 48, 50], hood: ['#b25443', 0.34, 0.07, 0.24], sill: ['#f2ead2', 0.1, 0.05, 0.1], band: ['#e4d6a4', 0.05, 0.1], foot: '#8f8778' },
  chemeng: { win: [38, 40, 52, 50], hood: ['#b5473a', 0.36, 0.06, 0.28], sill: ['#f7f3ee', 0.1, 0.05, 0.1], band: ['#e3c9bf', 0.05, 0.1], foot: '#978a84' },
  health: { win: [42, 40, 44, 52], hood: ['#ece4d2', 0.3, 0.06, 0.16], sill: ['#efe8d8', 0.1, 0.05, 0.1], band: ['#e8e0cc', 0.09, 0.2], foot: '#7c4435' },
  nmr: { win: [36, 24, 58, 72], frame: ['#cdbf9f', 0.14, 0.08], fin: ['#cdbf9f', 0.24, 0.2], band: ['#a5503c', 0.07, 0.18], foot: '#8f8570' },
  hyper: { win: [38, 38, 52, 48], frame: ['#dccfb0', 0.18, 0.1], band: ['#e2dfd6', 0.05, 0.1], foot: '#9a958a' },
  mateng: { win: [36, 26, 56, 70], fin: ['#c4473a', 0.2, 0.2], sill: ['#f1efe9', 0.1, 0.05, 0.1], band: ['#c4473a', 0.08, 0.13], foot: '#8f8a82' },
  mecheng: { win: [40, 40, 48, 50], ledge: ['#e6dcae', 0.38, 0.1, 26], sill: ['#d8d0bb', 0.1, 0.05, 0.1], foot: '#77736c' },
  mbu: { win: [0, 40, 128, 46], ledge: ['#d4d2ca', 0.34, 0.08, 37], band: ['#cfcdc5', 0.05, 0.1], foot: '#8f8c84' },
  iap: { win: [40, 64, 48, 30], frame: ['#efece6', 0.1, 0.05], fin: ['#b3aea4', 0.16, 0.19], band: ['#b3aea4', 0.14, 0.14], foot: '#85817a' },
  maths: { win: [40, 36, 48, 50], hood: ['#f2efe8', 0.3, 0.06, 0.18], sill: ['#f2efe8', 0.1, 0.05, 0.1], band: ['#f2efe8', 0.08, 0.16], foot: '#8a8178' },
  neuro: { win: [18, 22, 92, 80], fin: ['#f1f0ec', 0.22, 0.2], band: ['#dddcd7', 0.14, 0.18], foot: '#8f8e8a' },
  facclub: { win: [44, 44, 40, 40], hood: ['#cbbd9e', 0.3, 0.06, 0.18], sill: ['#c4b594', 0.1, 0.05, 0.1], foot: '#857a63' },
  icwar: { win: [42, 36, 44, 54], hood: ['#cbb09d', 0.28, 0.06, 0.16], sill: ['#c9ac98', 0.1, 0.05, 0.1], band: ['#8f6f5e', 0.05, 0.12], foot: '#7d6355' },
  labshed: { win: [12, 14, 104, 20], fin: ['#d3cbb8', 0.14, 0.14], ledge: ['#f1ede4', 0.16, 0.05, 11], foot: '#857d6e' },
};
const PX = 1 / 64;   // the wall pictures have 64 px to a unit

// every block of one building: [x, y, z, turn, along, up, out, colour]
function blocks(b, style, floors) {
  const r = R[style]; if (!r) return [];
  const out = [], sgn = Math.sign(area(b.poly)) || 1, H = b.h, F = H / floors, two = /^(cense|nbh|school)$/.test(style), T = two ? 4 : 2;
  for (let i = 0; i < b.poly.length; i++) {
    const [ax, az] = b.poly[i], [bx, bz] = b.poly[(i + 1) % b.poly.length], L = Math.hypot(bx - ax, bz - az); if (L < 0.8) continue;
    const dx = (bx - ax) / L, dz = (bz - az) / L, [nx, nz] = edgeNormal(b.poly, i, sgn), turn = Math.atan2(nx, nz);
    // a block from s0 to s1 along the wall, y0 to y1, standing d out of it
    const put = (s0, s1, y0, y1, d, c, o = 0) => { const s = (s0 + s1) / 2, e = o + d / 2; out.push([ax + dx * s + nx * e, y0, az + dz * s + nz * e, turn, s1 - s0, y1 - y0, d, c]); };
    put(-0.06, L + 0.06, 0, Math.min(0.32, F * 0.2), 0.07, r.foot);
    if (r.band) for (let f = 1; f < floors; f++) put(-r.band[1], L + r.band[1], f * F - r.band[2] / 2, f * F + r.band[2] / 2, r.band[1], r.band[0]);
    if (r.ledge) for (let f = 0; f < floors; f++) { const y = (f + 1 - r.ledge[3] / 128) * F; put(-0.05, L + 0.05, y, y + r.ledge[2], r.ledge[1], r.ledge[0]); }
    if (r.fin && L > 1.9) for (let s = 0; s <= L + 0.01; s += 2) { const w = r.fin[2], a = Math.min(Math.max(s - w / 2, 0), L - w); put(a, a + w, 0.3, H - 0.3, r.fin[1], r.fin[0]); }
    const wins = [r.win, r.win2].filter(Boolean);
    for (let k = 0; k * T < L; k++) for (const [wx, wy, ww, wh] of wins) {
      const s0 = k * T + wx * PX, s1 = s0 + ww * PX; if (s1 > L - 0.03 || ww > 120) continue;
      for (let f = 0; f < floors; f++) {
        const top = (f + 1 - wy / 128) * F, bot = (f + 1 - (wy + wh) / 128) * F;
        if (r.hood) { const [c, d, t, w] = r.hood; put(s0 - w, s1 + w, top + 0.06, top + 0.06 + t, d, c); }
        if (r.sill) { const [c, d, t, w] = r.sill; put(s0 - w, s1 + w, bot - 0.06 - t, bot - 0.06, d, c); }
        if (r.frame) { const [c, d, w] = r.frame; put(s0 - w, s1 + w, top, top + w, d, c); put(s0 - w, s1 + w, bot - w, bot, d, c); put(s0 - w, s0, bot, top, d, c); put(s1, s1 + w, bot, top, d, c); }
      }
    }
    if (r.balcony) for (let k = 0; k * 4 + 2 <= L + 0.01; k++) for (let f = 0; f < floors; f++) {   // deep balconies with a bar railing
      const [c, d] = r.balcony, s0 = k * 4 + 0.16, s1 = s0 + 1.68, y = f * F + 0.24 * F; if (f === 0 && F > 1) continue;
      put(s0, s1, y - 0.12, y, d, c); put(s0, s1, y + 0.42, y + 0.46, 0.04, '#5b5f63', d - 0.05);
      for (let u = s0 + 0.06; u < s1; u += 0.21) put(u, u + 0.025, y, y + 0.43, 0.025, '#5b5f63', d - 0.045);
      put(s0, s0 + 0.05, y, y + 0.46, d, c); put(s1 - 0.05, s1, y, y + 0.46, d, c);
    }
  }
  return out;
}

// a porch over the entrance, on the side facing the road: slab on two columns, steps, a dark glass door
function porch(b, f, style, trim) {
  const out = [], turn = Math.atan2(f.n[0], f.n[1]);
  const { W, D, Y } = porchOf(b.h, f.len), ux = f.n[1], uz = -f.n[0], foot = (R[style] || R.plain).foot;
  const put = (u, w, y0, y1, o0, o1, c) => out.push([f.mid[0] + ux * u + f.n[0] * (o0 + o1) / 2, y0, f.mid[1] + uz * u + f.n[1] * (o0 + o1) / 2, turn, w, y1 - y0, o1 - o0, c]);
  put(0, W, Y, Y + 0.17, 0, D, trim); put(0, W + 0.1, Y + 0.17, Y + 0.22, 0, D + 0.05, '#cfc9bd');
  for (const s of [-1, 1]) put(s * (W / 2 - 0.16), 0.17, 0.16, Y, D - 0.3, D - 0.13, trim);
  put(0, W * 0.92, 0, 0.08, 0, D + 0.35, foot); put(0, W * 0.86, 0.08, 0.16, 0, D + 0.05, '#b9b2a5');
  put(0, 1.5, 0.16, 1.36, 0, 0.05, '#e9e5dc'); put(0, 1.36, 0.16, 1.3, 0.02, 0.07, '#2c373d');
  put(0, 0.05, 0.16, 1.3, 0.05, 0.09, '#e9e5dc'); for (const s of [-1, 1]) put(s * 0.1, 0.03, 0.55, 0.95, 0.07, 0.12, '#c3c8cb');
  for (const s of [-1, 1]) { put(s * (W / 2 + 0.35), 0.42, 0, 0.26, 0.3, 1.5, '#a5674a'); }   // brick planters on either side
  return out;
}

export function buildFacades(root, list) {   // list: [{ b, style, floors, door, trim, cx, cz }] from src/buildings.js
  const mat = seeThrough(new THREE.MeshLambertMaterial({ color: '#ffffff' }));
  const box = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), reach = isTouch ? 52 : 82;
  const near = new Near(root, box, mat, [], { R: reach, max: isTouch ? 1700 : 5200, shadow: true });
  const todo = list.slice();
  return {
    hide(names) { near.hide(names); },
    update(px, pz, far) {
      if (far) { near.update(px, pz, true); return; }
      for (let i = todo.length - 1, n = 0; i >= 0 && n < 3; i--) {   // a few buildings a frame, as you come near them
        const t = todo[i]; if (Math.hypot(t.cx - px, t.cz - pz) > reach + 30) continue;
        todo.splice(i, 1); if (t.designed) continue; n++; near.add(blocks(t.b, t.style, t.floors), t.b.key); if (t.door) near.add(porch(t.b, t.door, t.style, t.trim), t.b.key);
      }
      near.update(px, pz, false);
    },
  };
}
