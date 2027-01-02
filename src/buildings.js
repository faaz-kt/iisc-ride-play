// Every building on the map, made from its real outline (src/data.js):
// walls with a painted window texture for its style, a roof (flat with a parapet, red tiles or metal
// sheets), and hand-made extras for the landmarks (Main Building tower, Library glass front, signs...).
// The New UG Complex is a building site: blue sheet barriers all round and tower cranes.
import * as THREE from 'three';
import { loadModel } from './models.js?v=270102215313';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  mat, flatMat, shadowed, box, cyl, signBoard, area, perimeter, centroid, offsetPoly, faceToward, groupOnFace,
  wallsGeo, capGeo, slopeGeo,
} from './kit.js?v=270102215313';
import { points, g as g2, roads as _roads } from './data.js?v=270102215313';
import { pointInPoly } from './util.js?v=270102215313';
import { isTouch } from './controls.js?v=270102215313';
import { frontDir, doorOf, porchOf } from './doors.js?v=270102215313';
import { DESIGN, DARK, Kit } from './design.js?v=270102215313';

// ---------------------------------------------------------------- wall textures
// Each texture is one "bay": 2 units wide (one window) and one floor tall, or two floors for the
// full-height ones. A seeded random keeps the stone pattern the same on every load.
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

function canvasTex(w, h, paint) {
  const K = isTouch ? 2 : 3;   // painted at 2-3 times the size, so walls stay crisp close by
  const c = document.createElement('canvas'); c.width = w * K; c.height = h * K;
  const x = c.getContext('2d'); x.scale(K, K);
  paint(x, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function stone(x, X, Y, W, H, base) {
  x.fillStyle = base; x.fillRect(X, Y, W, H);
  const rowH = 14;
  for (let y = Y; y < Y + H; y += rowH) {
    let px = X - rnd() * 20;
    while (px < X + W) {
      const bw = 18 + rnd() * 22;
      const l = 0.86 + rnd() * 0.2;
      x.fillStyle = shade(base, l); x.fillRect(px + 1, y + 1, bw - 2, rowH - 2);
      px += bw;
    }
  }
}
function shade(hex, k) {
  const c = new THREE.Color(hex); c.multiplyScalar(k);
  return '#' + c.getHexString();
}
function win(x, X, Y, W, H, { glass = '#3f5463', frame = '#e9e1cf', fw = 5, sill = true, arch = false } = {}) {
  x.fillStyle = frame;
  if (arch) { x.beginPath(); x.moveTo(X - fw, Y + H + fw); x.lineTo(X - fw, Y + W / 2); x.arc(X + W / 2, Y + W / 2, W / 2 + fw, Math.PI, 0); x.lineTo(X + W + fw, Y + H + fw); x.fill(); }
  else x.fillRect(X - fw, Y - fw, W + fw * 2, H + fw * 2);
  x.fillStyle = glass;
  if (arch) { x.beginPath(); x.moveTo(X, Y + H); x.lineTo(X, Y + W / 2); x.arc(X + W / 2, Y + W / 2, W / 2, Math.PI, 0); x.lineTo(X + W, Y + H); x.fill(); }
  else x.fillRect(X, Y, W, H);
  // a soft sky reflection
  x.fillStyle = 'rgba(255,255,255,0.13)'; x.fillRect(X + 3, Y + (arch ? W / 2 : 3), W * 0.35, H * 0.5);
  if (sill) { x.fillStyle = shade(frame, 0.92); x.fillRect(X - fw - 3, Y + H + fw, W + fw * 2 + 6, 5); }
}
function chajja(x, X, Y, W) { // concrete sunshade over a window, with its shadow
  x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(X - 8, Y + 5, W + 16, 7);
  x.fillStyle = '#d9d3c6'; x.fillRect(X - 10, Y, W + 20, 6);
}

const WALL = {}; // style name -> { tex, full (texture covers the whole height), tileW }
function defineWalls() {
  const T = 128;
  WALL.granite = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#a8a49c'); win(x, 40, 34, 48, 58, { frame: '#e6dfd0' }); }) };
  WALL.library = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#9fa0a0'); x.fillStyle = '#5e6466'; x.fillRect(42, 38, 44, 44); win(x, 48, 44, 32, 32, { frame: '#cfcac0', fw: 3, sill: false }); }) };
  WALL.cream = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#efe2bf'; x.fillRect(0, 0, T, T); win(x, 38, 38, 52, 56, { frame: '#a97a45', fw: 4 }); chajja(x, 38, 26, 52); }) };
  WALL.white = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f3efe6'; x.fillRect(0, 0, T, T); win(x, 40, 36, 48, 56, { frame: '#8f4330', fw: 4 }); x.fillStyle = '#e2dccf'; x.fillRect(0, T - 8, T, 8); }) };
  WALL.hostel = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f0dc9c'; x.fillRect(0, 0, T, T); win(x, 40, 22, 48, 52, { frame: '#f6efd9', fw: 4 }); x.fillStyle = '#d3b05a'; x.fillRect(0, 98, T, 30); x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(0, 96, T, 3); }) };
  WALL.mess = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#efe6cf'; x.fillRect(0, 0, T, T); x.fillStyle = '#d9a73a'; x.fillRect(8, 30, 30, 30); win(x, 56, 34, 48, 52, { frame: '#f7f1e2', fw: 4 }); }) };
  WALL.bank = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f0e8d4'; x.fillRect(0, 0, T, T); win(x, 20, 40, 88, 56, { frame: '#ffffff', fw: 4, glass: '#4d6676' }); }) };
  WALL.sbi = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#e3e5e6'; x.fillRect(0, 0, T, T); win(x, 36, 38, 56, 54, { frame: '#f9f9f9', fw: 4 }); x.fillStyle = '#c9ccce'; x.fillRect(0, T - 10, T, 10); }) };
  WALL.sarvam = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#a9a39a'); win(x, 38, 40, 52, 52, { frame: '#e0897a', fw: 5 }); x.fillStyle = '#e0897a'; x.fillRect(0, 0, T, 12); }) };
  WALL.court = { tex: canvasTex(T, T, (x) => { // tall sheet-metal hall with a strip of high windows
    x.fillStyle = '#d9dcd6'; x.fillRect(0, 0, T, T);
    for (let i = 0; i < T; i += 10) { x.fillStyle = '#c9ccc5'; x.fillRect(i, 0, 4, T); }
    x.fillStyle = '#4f8f5e'; x.fillRect(0, T - 22, T, 22);
    win(x, 10, 14, 108, 22, { frame: '#f2f2ee', fw: 3, sill: false });
  }) };
  // ---- department looks, from campus tour videos (see data/look_notes.md, "Departments")
  // Biological Sciences: white plaster, big dark-framed glass grid
  WALL.bio = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#efece4'; x.fillRect(0, 0, T, T); win(x, 14, 16, 100, 92, { frame: '#3b3f44', fw: 4, glass: '#4a5b66', sill: false }); x.fillStyle = '#3b3f44'; x.fillRect(62, 16, 4, 92); x.fillRect(14, 60, 100, 4); }) };
  // Physics / CHEP: peach-white plaster, terracotta pilasters, grey granite panels
  WALL.physics = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f1e6da'; x.fillRect(0, 0, T, T); stone(x, 0, 92, T, 36, '#9b9790'); x.fillStyle = '#c97a5a'; x.fillRect(0, 0, 12, T); win(x, 36, 26, 60, 52, { frame: '#f7f2ea', fw: 4 }); }) };
  // older departments: buff plaster with green bands at each floor, red-brown frames
  WALL.buffgreen = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#d8c3a0'; x.fillRect(0, 0, T, T); x.fillStyle = '#3f8a5c'; x.fillRect(0, 0, T, 12); win(x, 34, 34, 60, 58, { frame: '#8f4a33', fw: 4 }); chajja(x, 34, 24, 60); }) };
  // Mechanical: cream plaster bands + grey concrete-block jaali panels
  WALL.mech = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#e8dcbd'; x.fillRect(0, 0, T, T); x.fillStyle = '#9a958c'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) x.fillRect(8 + i * 14, 30 + j * 16, 11, 12); win(x, 72, 32, 44, 60, { frame: '#f3ecdc', fw: 4 }); x.fillStyle = '#f1e8d0'; x.fillRect(0, 0, T, 16); }) };
  // chemistry side: red brick infill in a white concrete frame, white jaali windows
  WALL.brickframe = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#b5553d'; x.fillRect(0, 0, T, T); x.fillStyle = 'rgba(0,0,0,0.08)'; for (let y = 4; y < T; y += 8) x.fillRect(0, y, T, 1); x.fillStyle = '#f2efe8'; x.fillRect(0, 0, 10, T); x.fillRect(0, 0, T, 12); win(x, 34, 30, 60, 62, { frame: '#f2efe8', fw: 5, glass: '#53646f' }); x.strokeStyle = '#f2efe8'; x.lineWidth = 3; for (let k = 0; k < 4; k++) { x.beginPath(); x.moveTo(34 + k * 15, 30); x.lineTo(34 + k * 15, 92); x.stroke(); } }) };
  // ashlar granite (Materials / Civil / old IPC / CPDM): grey-buff dressed blocks, blue or green frames
  WALL.ashlar = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#b4ab9a'; x.fillRect(0, 0, T, T); for (let y = 0; y < T; y += 16) for (let px = (y / 16) % 2 ? -14 : 0; px < T; px += 28) { x.fillStyle = shade('#b4ab9a', 0.9 + rnd() * 0.16); x.fillRect(px + 1, y + 1, 26, 14); } win(x, 38, 34, 52, 56, { frame: '#3f6f9a', fw: 4, glass: '#55636d' }); }) };
  // SERC / CDS: peach plaster with tall maroon window strips
  WALL.serc = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#e7b79b'; x.fillRect(0, 0, T, T); x.fillStyle = '#8e2f2a'; x.fillRect(46, 0, 36, T); win(x, 52, 20, 24, 70, { frame: '#8e2f2a', fw: 3, glass: '#3f4a52', sill: false }); }) };
  // CeNSE: bold mustard / red-orange colour blocks
  WALL.cense = { tileW: 4, tex: canvasTex(256, T, (x) => { x.fillStyle = '#e1a92e'; x.fillRect(0, 0, 128, T); x.fillStyle = '#d4552f'; x.fillRect(128, 0, 128, T); win(x, 30, 34, 68, 56, { frame: '#f2ede3', fw: 4 }); win(x, 158, 34, 68, 56, { frame: '#f2ede3', fw: 4 }); }) };
  // ECE / EE: pale cream with horizontal red-brown window bands
  WALL.ece = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#ece0c6'; x.fillRect(0, 0, T, T); x.fillStyle = '#9a4a36'; x.fillRect(0, 34, T, 52); win(x, 10, 40, 108, 40, { frame: '#9a4a36', fw: 2, glass: '#46545e', sill: false }); x.fillStyle = '#9a4a36'; x.fillRect(62, 40, 4, 40); }) };
  // Aerospace: white plaster on a granite base, black-edged sunshades
  WALL.aero = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f4f2ec'; x.fillRect(0, 0, T, T); win(x, 32, 36, 64, 56, { frame: '#f4f2ec', fw: 3, glass: '#3e4c56' }); x.fillStyle = '#2b2b2b'; x.fillRect(22, 24, 84, 7); }) };
  // CSA and the other old 1940s-60s departments: cream plaster, green bands, tall grey-green shuttered windows
  WALL.oldcream = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#e6d6b4'; x.fillRect(0, 0, T, T); x.fillStyle = '#2f7a4f'; x.fillRect(0, 108, T, 10); win(x, 40, 18, 48, 78, { frame: '#7d8c80', fw: 5, glass: '#4a5650' }); x.fillStyle = '#7d8c80'; x.fillRect(62, 18, 4, 78); x.fillRect(40, 40, 48, 3); }) };
  // guest houses: maroon-red and cream two-tone
  WALL.maroon = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#efe2c6'; x.fillRect(0, 0, T, T); x.fillStyle = '#9c2a2a'; x.fillRect(16, 10, 96, 96); win(x, 36, 28, 56, 60, { frame: '#efe2c6', fw: 4, glass: '#3e4a52' }); }) };
  // newer hostels and apartment blocks (ladies' hostel, R Block, New Hostel Complex): white/cream, square windows, a grey band
  WALL.newhostel = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f1ece1'; x.fillRect(0, 0, T, T); x.fillStyle = '#c9c3b6'; x.fillRect(0, 112, T, 16); win(x, 36, 30, 56, 56, { frame: '#ffffff', fw: 4, glass: '#46555f' }); }) };
  // New Boys' Hostel (photos): off-white and grey, deep balconies with a bar railing between blank stone-grey bays
  WALL.nbh = { tileW: 4, tex: canvasTex(256, T, (x) => {
    x.fillStyle = '#efe7d6'; x.fillRect(0, 0, 256, T);
    x.fillStyle = '#5b5f63'; x.fillRect(14, 12, 100, 84); x.fillStyle = '#4a4e52'; x.fillRect(14, 12, 100, 14);              // the recess, darker at the top
    x.fillStyle = '#93704c'; x.fillRect(24, 30, 30, 66); win(x, 66, 34, 38, 34, { frame: '#d9d2c2', fw: 3, sill: false });
    x.fillStyle = '#e8dfcb'; x.fillRect(12, 62, 104, 4); for (let i = 16; i < 114; i += 7) x.fillRect(i, 64, 2, 32);          // railing
    x.fillStyle = '#fbf5e6'; x.fillRect(0, 96, 128, 14); x.fillStyle = 'rgba(0,0,0,0.16)'; x.fillRect(0, 110, 128, 5);          // floor slab and its shadow
    stone(x, 128, 0, 128, T, '#bdb7ab'); win(x, 170, 34, 44, 44, { frame: '#f2ecde', fw: 4 }); x.fillStyle = '#e6decd'; x.fillRect(128, 0, 8, T); x.fillRect(248, 0, 8, T);
  }) };
  // Chemical Sciences Building (Google Maps photo, reference/places): peach plaster, deep terracotta-orange window recesses
  WALL.chemsci = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#efcfae'; x.fillRect(0, 0, T, T);
    x.fillStyle = '#d9824f'; x.fillRect(34, 26, 60, 70); win(x, 44, 34, 40, 54, { frame: '#d9824f', fw: 2, glass: '#4a4f52', sill: false });
    x.fillStyle = 'rgba(0,0,0,0.12)'; x.fillRect(34, 26, 60, 5); x.fillStyle = '#e4c19c'; x.fillRect(0, T - 10, T, 10); }) };
  // DESE (photo): cream plaster, windows in terracotta-red frames with red sunshades
  WALL.dese = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#e9dfc6'; x.fillRect(0, 0, T, T);
    win(x, 40, 36, 48, 56, { frame: '#c9573f', fw: 5, glass: '#47555e' }); x.fillStyle = '#b8432f'; x.fillRect(32, 24, 64, 8); }) };
  // CAOS (photo): pale yellow plaster, square windows under chunky cream concrete hoods
  WALL.caos = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#eedd9e'; x.fillRect(0, 0, T, T);
    win(x, 40, 40, 48, 50, { frame: '#e9dcae', fw: 3, glass: '#3c4448', sill: false });
    x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(30, 34, 68, 8); x.fillStyle = '#f2ead2'; x.fillRect(28, 24, 72, 12); }) };
  // Chemical Engineering (photo): pale pink plaster, white grilled windows, red-tiled sunshades
  WALL.chemeng = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f0d9d0'; x.fillRect(0, 0, T, T);
    win(x, 38, 40, 52, 50, { frame: '#f7f3ee', fw: 4, glass: '#5a6266' }); x.strokeStyle = '#f7f3ee'; x.lineWidth = 2;
    for (let k = 1; k < 4; k++) { x.beginPath(); x.moveTo(38 + k * 13, 40); x.lineTo(38 + k * 13, 90); x.stroke(); }
    x.fillStyle = '#b5473a'; x.beginPath(); x.moveTo(26, 24); x.lineTo(102, 24); x.lineTo(108, 34); x.lineTo(20, 34); x.fill(); }) };
  // Health Centre (photo): red brick with a cream concrete band and canopy
  WALL.health = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#a9452f'; x.fillRect(0, 0, T, T); x.fillStyle = 'rgba(0,0,0,0.1)';
    for (let y = 3; y < T; y += 7) x.fillRect(0, y, T, 1); x.fillStyle = '#e8e0cc'; x.fillRect(0, 0, T, 14);
    win(x, 42, 40, 44, 52, { frame: '#efe8d8', fw: 4, glass: '#3f4a50' }); }) };
  // NMR Research Centre (photo): buff concrete fins and jaali screens, brick-red floor bands
  WALL.nmr = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#d8ccb4'; x.fillRect(0, 0, T, T);
    x.fillStyle = '#b9ab90'; for (let i = 0; i < 6; i++) for (let j = 0; j < 7; j++) x.fillRect(40 + i * 9, 26 + j * 10, 6, 7);
    x.fillStyle = '#c9ba9c'; x.fillRect(0, 0, 14, T); x.fillRect(114, 0, 14, T); x.fillStyle = '#a5503c'; x.fillRect(0, T - 12, T, 12); }) };
  // Hypersonics lab (photo): white plaster, deep recessed windows in buff frames
  WALL.hyper = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, T, T);
    x.fillStyle = '#d6c7a6'; x.fillRect(30, 30, 68, 64); win(x, 38, 38, 52, 48, { frame: '#d6c7a6', fw: 2, glass: '#383c40', sill: false });
    x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(38, 38, 52, 5); }) };
  // ---- looks from Google Maps photos, 15 Dec (reference/places) ----
  // SERC / CDS: salmon-terracotta plaster, deep window slots
  WALL.serc = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#d98f6c'; x.fillRect(0, 0, T, T);
    x.fillStyle = '#c47a58'; x.fillRect(0, 0, 10, T); x.fillRect(118, 0, 10, T);
    win(x, 44, 30, 40, 62, { frame: '#b8694a', fw: 4, glass: '#3d3632', sill: false }); x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(44, 30, 40, 6); }) };
  // Materials Engineering: white walls, red vertical pilasters between tall windows
  WALL.mateng = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#f1efe9'; x.fillRect(0, 0, T, T);
    x.fillStyle = '#c4473a'; x.fillRect(0, 0, 14, T); x.fillRect(114, 0, 14, T);
    win(x, 36, 26, 56, 70, { frame: '#f1efe9', fw: 3, glass: '#4b5157' }); x.fillStyle = '#c4473a'; x.fillRect(0, T - 8, T, 8); }) };
  // Mechanical Engineering: grey granite ashlar with cream concrete sunshade bands
  WALL.mecheng = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#8f8b84');
    win(x, 40, 40, 48, 50, { frame: '#d8d0bb', fw: 4, glass: '#3a4247' }); x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(0, 26, T, 6);
    x.fillStyle = '#e8dfa8'; x.fillRect(0, 18, T, 9); }) };
  // Molecular Biophysics: pale grey-cream concrete, long ribbon windows in dark frames
  WALL.mbu = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#e3e1da'; x.fillRect(0, 0, T, T);
    x.fillStyle = '#2f3436'; x.fillRect(0, 40, T, 46); x.fillStyle = '#e3e1da'; for (let i = 0; i < T; i += 32) x.fillRect(i, 40, 4, 46);
    x.fillStyle = 'rgba(255,255,255,0.12)'; x.fillRect(0, 44, T, 14); x.fillStyle = '#cfcdc5'; x.fillRect(0, 30, T, 8); }) };
  // ECE: buff sandstone ashlar
  WALL.ece2 = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#cdb98e'); win(x, 42, 36, 44, 54, { frame: '#d9cdb0', fw: 3, glass: '#41443f' }); }) };
  // Instrumentation & Applied Physics: red-brick panels in grey stone frames, white concrete jaali
  WALL.iap = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#b4513c'; x.fillRect(0, 0, T, T); x.fillStyle = 'rgba(0,0,0,0.1)';
    for (let y = 2; y < T; y += 6) x.fillRect(0, y, T, 1);
    x.fillStyle = '#b3aea4'; x.fillRect(0, 0, 12, T); x.fillRect(116, 0, 12, T); x.fillRect(0, 0, T, 8); x.fillRect(0, 98, T, 8);
    win(x, 40, 64, 48, 30, { frame: '#efece6', fw: 3, glass: '#3d4246', sill: false });
    x.strokeStyle = '#efece6'; x.lineWidth = 2; for (let i = 1; i < 6; i++) { x.beginPath(); x.moveTo(40 + i * 8, 64); x.lineTo(40 + i * 8, 94); x.stroke(); } }) };
  // Mathematics: brick-red walls with white floor bands and white window frames
  WALL.maths = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#a9553f'; x.fillRect(0, 0, T, T);
    x.fillStyle = '#f2efe8'; x.fillRect(0, 0, T, 10); x.fillRect(0, 100, T, 6);
    win(x, 40, 36, 48, 50, { frame: '#f2efe8', fw: 4, glass: '#3f4a52' }); }) };
  // Centre for Neuroscience: white concrete frame, big glass panels
  WALL.neuro = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#ecebe7'; x.fillRect(0, 0, T, T);
    win(x, 18, 22, 92, 80, { frame: '#d9d8d3', fw: 3, glass: '#55626a', sill: false });
    x.fillStyle = '#d9d8d3'; x.fillRect(62, 22, 4, 80); x.fillRect(18, 60, 92, 3); }) };
  // Faculty Club: buff concrete-block walls with dark mortar lines
  WALL.facclub = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#b9a988'; x.fillRect(0, 0, T, T); x.fillStyle = 'rgba(60,45,30,0.35)';
    for (let y = 0; y < T; y += 10) x.fillRect(0, y, T, 2); for (let y = 0; y < T; y += 10) for (let i = (y / 10) % 2 ? 0 : 20; i < T; i += 40) x.fillRect(i, y, 2, 10);
    win(x, 44, 44, 40, 40, { frame: '#9d8e70', fw: 3, glass: '#3a3a36', sill: false }); }) };
  // ICWaR: rough red-brown sandstone cladding
  WALL.icwar = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#a98a78'); win(x, 42, 36, 44, 54, { frame: '#5c3b2b', fw: 3, glass: '#3d4a52' }); }) };
  // big engineering lab halls (wind tunnels, hydraulics, structures, combustion): plastered hall, high ribbon windows, plinth
  WALL.labshed = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#e2dccd'; x.fillRect(0, 0, T, T);
    for (let i = 0; i < T; i += 32) { x.fillStyle = '#cfc7b4'; x.fillRect(i, 0, 8, T); }
    win(x, 12, 14, 104, 20, { frame: '#f1ede4', fw: 3, sill: false, glass: '#4b5a63' });
    x.fillStyle = '#8e8676'; x.fillRect(0, T - 14, T, 14); x.fillStyle = '#6f675b'; x.fillRect(44, 62, 40, 52); }) };
  // ---- looks corrected on 2 Jan 2027, each against real photos (notes/exteriors_from_antigravity.md) ----
  // SERC / CDS: orange-ochre plaster, maroon strips with the windows in them
  WALL.serc = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#dd9b57'; x.fillRect(0, 0, T, T);
    x.fillStyle = '#8e332d'; x.fillRect(40, 0, 48, T); win(x, 46, 26, 36, 66, { frame: '#a5483c', fw: 2, glass: '#3a464e', sill: false }); }) };
  // Electrical Engineering: cream-beige stone blocks, a teal band at each floor, slate-blue shutters
  WALL.ee = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#d3c6a8'); win(x, 42, 30, 44, 58, { frame: '#e0d6bd', fw: 11, glass: '#3d4a56', sill: false });
    x.fillStyle = '#6a8a9c'; x.fillRect(33, 30, 9, 58); x.fillRect(86, 30, 9, 58); x.fillRect(62, 30, 4, 58); x.fillStyle = '#3f8d96'; x.fillRect(0, 0, T, 9); }) };
  // ECE: pinkish-beige stone blocks, brown window frames, salmon sunshades
  WALL.ece2 = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#d6bfa9'); win(x, 40, 34, 48, 58, { frame: '#7d4b3a', fw: 4, glass: '#414a50' }); x.fillStyle = '#7d4b3a'; x.fillRect(62, 34, 4, 58); }) };
  // Signal Processing: pale bands between rough stone piers, long dark windows
  WALL.sigproc = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#dddcd5'; x.fillRect(0, 0, T, T); x.fillStyle = '#33404a'; x.fillRect(0, 30, T, 46);
    x.fillStyle = '#dddcd5'; for (let i = 22; i < T; i += 26) x.fillRect(i, 30, 3, 46); stone(x, 0, 0, 22, T, '#a99d89'); }) };
  // CSA today: beige-grey plaster, windows deep inside square hoods
  WALL.csa = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#d8cfbd'; x.fillRect(0, 0, T, T); x.fillStyle = '#c9bfab'; x.fillRect(0, 104, T, 5);
    win(x, 36, 34, 56, 54, { frame: '#c2b8a4', fw: 6, glass: '#414d56', sill: false }); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(36, 34, 56, 8); x.fillStyle = '#c2b8a4'; x.fillRect(62, 34, 4, 54); }) };
  // Civil: grey-buff stone blocks, tall windows in brown-red frames
  WALL.civil = { tex: canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, '#bcae93'); win(x, 38, 20, 52, 76, { frame: '#8d3f2d', fw: 5, glass: '#454e55' }); x.fillStyle = '#8d3f2d'; x.fillRect(62, 20, 4, 76); x.fillRect(38, 44, 52, 4); }) };
  // MRC: grey-white rough plaster, long windows, maroon beams
  WALL.mrc = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#cbc8c1'; x.fillRect(0, 0, T, T); for (let i = 0; i < 260; i++) { x.fillStyle = `rgba(70,66,60,${0.05 + rnd() * 0.12})`; x.fillRect(rnd() * T, rnd() * T, 2, 2); }
    win(x, 14, 30, 100, 44, { frame: '#e3e1db', fw: 3, glass: '#3c464d', sill: false }); x.fillStyle = '#e3e1db'; x.fillRect(46, 30, 3, 44); x.fillRect(79, 30, 3, 44); x.fillStyle = '#8f2e2c'; x.fillRect(0, 98, T, 14); }) };
  // Aerospace: tan plaster, plain square windows
  WALL.aerotan = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#dcc493'; x.fillRect(0, 0, T, T); win(x, 42, 36, 44, 46, { frame: '#c9ae79', fw: 4, glass: '#3e4a52' }); x.fillStyle = '#8a4a32'; x.fillRect(62, 36, 4, 46); }) };
  // Chemical Sciences: cream above, burnt-orange ground floor, orange inside every window recess (four floors in one picture)
  WALL.chemsci = { full: true, tex: canvasTex(T, T * 4, (x) => { for (let f = 0; f < 4; f++) { const Y = f * T, low = f === 3;
    x.fillStyle = low ? '#cd7b46' : '#f1dfc4'; x.fillRect(0, Y, T, T); x.fillStyle = low ? '#a9562b' : '#d9824f'; x.fillRect(36, Y + 28, 56, 62);
    win(x, 46, Y + 34, 42, 54, { frame: low ? '#a9562b' : '#d9824f', fw: 2, glass: '#434c52', sill: false }); x.fillStyle = 'rgba(0,0,0,0.14)'; x.fillRect(36, Y + 28, 56, 5); } }) };
  // single-storey stone buildings with tiled roofs and green awnings: CPDM, old Inorganic and Physical Chemistry, the stores beside OPB
  const lowStone = (base, green) => canvasTex(T, T, (x) => { stone(x, 0, 0, T, T, base); x.fillStyle = shade(base, 0.84); x.fillRect(0, T - 12, T, 12);
    win(x, 42, 44, 44, 58, { frame: green, fw: 5, glass: '#33413f' }); x.fillStyle = green; x.fillRect(62, 44, 4, 58); x.fillRect(42, 62, 44, 3); });
  WALL.cpdm = { tex: lowStone('#c2aa82', '#2c6a4b') }; WALL.ipc = { tex: lowStone('#cfa668', '#2f5f58') }; WALL.stores = { tex: lowStone('#b2a48d', '#2f7d4f') };
  WALL.plain = { tex: canvasTex(T, T, (x) => { x.fillStyle = '#e4dac8'; x.fillRect(0, 0, T, T); win(x, 40, 38, 48, 52, { frame: '#f3ede1', fw: 4, glass: '#55636d' }); }) };
  WALL.opb = { tex: canvasTex(T, T, (x) => { // honey-coloured granite, tall windows, dark green awnings
    stone(x, 0, 0, T, T, '#c2aa7f');
    x.fillStyle = '#b39b70'; x.fillRect(0, T - 10, T, 10);                                       // plinth band
    win(x, 42, 40, 44, 66, { frame: '#2f5a3a', fw: 4, glass: '#3a4a44' });
    x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(32, 36, 64, 12);
    x.fillStyle = '#2f6b3f'; x.beginPath(); x.moveTo(36, 22); x.lineTo(92, 22); x.lineTo(98, 38); x.lineTo(30, 38); x.fill(); // sloping awning
    x.fillStyle = '#285c36'; for (let i = 0; i < 6; i++) x.fillRect(33 + i * 11, 30, 4, 8);
  }) };
  WALL.school = { tileW: 4, tex: canvasTex(256, T, (x) => {
    x.fillStyle = '#fbe7a6'; x.fillRect(0, 0, 256, T);
    win(x, 34, 36, 52, 52, { frame: '#e8553f', fw: 6 }); win(x, 162, 36, 52, 52, { frame: '#3b8fd9', fw: 6 });
    x.fillStyle = '#6cc070'; x.fillRect(0, T - 12, 256, 12);
  }) };
  // two floors in one picture
  WALL.main = { full: true, tex: canvasTex(T, 256, (x) => {
    stone(x, 0, 0, T, 256, '#a19d96');
    x.fillStyle = '#efe7d6'; x.fillRect(0, 118, T, 14); x.fillRect(0, 0, T, 10); // cream bands
    x.fillStyle = '#efe7d6'; x.beginPath(); x.moveTo(18, 256); x.lineTo(18, 190); x.arc(64, 190, 46, Math.PI, 0); x.lineTo(110, 256); x.fill();
    x.fillStyle = '#3a3a38'; x.beginPath(); x.moveTo(26, 256); x.lineTo(26, 192); x.arc(64, 192, 38, Math.PI, 0); x.lineTo(102, 256); x.fill(); // arcade arch
    win(x, 42, 36, 44, 64, { frame: '#efe7d6', arch: true });
  }) };
  WALL.eblock = { full: true, tex: canvasTex(T, 256, (x) => {
    stone(x, 0, 128, T, 128, '#9c8f7f'); win(x, 42, 166, 44, 52, { frame: '#d8d0c0' }); chajja(x, 42, 152, 44);
    x.fillStyle = '#f2cfae'; x.fillRect(0, 0, T, 128);
    x.fillStyle = '#e0897a'; x.fillRect(0, 0, 12, 128); x.fillRect(T - 12, 0, 12, 128); // salmon pilasters
    win(x, 40, 34, 48, 56, { frame: '#f7efe3', fw: 4 });
    x.fillStyle = '#c4433a'; x.fillRect(0, 0, T, 9);
  }) };
  WALL.uglabs = { full: true, tex: canvasTex(T, 256, (x) => {
    x.fillStyle = '#f2f0ea'; x.fillRect(0, 0, T, 256);
    win(x, 40, 160, 48, 60, { frame: '#8f4330', fw: 5 });
    x.fillStyle = '#c9c5bb'; x.fillRect(6, 14, T - 12, 96); // shaded open corridor on the upper floor
    x.fillStyle = '#8a8378'; x.fillRect(46, 30, 36, 60);
    x.fillStyle = '#1f8a84'; x.fillRect(0, 60, T, 7); x.fillRect(0, 100, T, 6); // teal railing
    for (let i = 4; i < T; i += 14) x.fillRect(i, 60, 4, 46);
    x.fillStyle = '#e4e0d6'; x.fillRect(0, 106, T, 22);
  }) };
}

const wallMats = new Map();
// What the shader needs to decide, room by room, which windows are lit after dark: a number made from the building's
// name (so no two buildings match), how tall a floor is, and how many windows one wall picture has.
function lightSwitches(geo, key, floorH, tileW) {
  let s = 7; for (const c of key) s = (s * 31 + c.charCodeAt(0)) % 997;
  const n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = s; a[i * 3 + 1] = floorH; a[i * 3 + 2] = tileW / 2; }
  geo.setAttribute('aNight', new THREE.BufferAttribute(a, 3));
}
// how dark it is (0 day .. 1 night), set by src/daynight.js; windows light up with it
export const NIGHT = { k: 0, set(k) { this.k = k; DARK.value = k; for (const m of wallMats.values()) m.emissiveIntensity = k * 0.9; } };
function wallMat(style) {
  if (!WALL.granite) defineWalls();
  const w = WALL[style] || WALL.plain;
  if (!wallMats.has(style)) {
    // at night the windows glow: an emissive map made from the texture's glass (dark, bluish pixels)
    const src = w.tex.image, c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
    const x = c.getContext('2d'); x.drawImage(src, 0, 0);
    const d = x.getImageData(0, 0, c.width, c.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) {
      const r = a[i], g = a[i + 1], b = a[i + 2], L = (r + g + b) / 3;
      const glass = L < 120 && b >= r - 4 && Math.max(r, g, b) - Math.min(r, g, b) < 60;
      a[i] = glass ? 255 : 0; a[i + 1] = glass ? 196 : 0; a[i + 2] = glass ? 110 : 0;
    }
    x.putImageData(d, 0, 0);
    const em = new THREE.CanvasTexture(c); em.colorSpace = THREE.SRGBColorSpace; em.wrapS = em.wrapT = THREE.RepeatWrapping;
    const wm = new THREE.MeshStandardMaterial({ map: w.tex, roughness: 0.92, metalness: 0, emissive: '#ffffff', emissiveMap: em, emissiveIntensity: NIGHT.k * 0.9 });
    wm.onBeforeCompile = (sh) => {
      sh.vertexShader = 'attribute vec3 aNight; varying vec3 vWp, vNight;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = position; vNight = aNight;');
      sh.fragmentShader = `varying vec3 vWp, vNight;
        float wh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        float wn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1.0, 0.0)), f.x), mix(wh(i + vec2(0.0, 1.0)), wh(i + vec2(1.0, 1.0)), f.x), f.y); }\n` + sh.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
        { float u = vWp.x + vWp.z, run = smoothstep(0.52, 0.86, wn(vec2(u * 2.3, 3.0))) * (0.35 + 0.65 * fract(vMapUv.y));
          diffuseColor.rgb *= 1.0 - 0.13 * run; diffuseColor.rgb *= 0.95 + 0.1 * wn(vec2(u * 0.55, vWp.y * 0.7));
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.74, 0.70, 0.62), smoothstep(0.95, 0.15, vWp.y) * (0.35 + 0.4 * wn(vec2(u * 1.7, 9.0)))); }`)
        // about half the rooms have a light on: some bright, some dim, four out of five with cold white tube lights
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { vec2 room = vec2(floor(vMapUv.x * vNight.z + 0.001) + floor(vNight.x + 0.5) * 3.0, floor(vWp.y / vNight.y + 0.001));
          float on = step(wh(room + 0.5), 0.48), how = wh(room + 91.5);
          totalEmissiveRadiance *= mix(0.04, mix(0.5, 1.1, how), on) * mix(vec3(1.0), vec3(0.72, 1.5, 5.4), step(0.2, fract(how * 7.3))); }`);
    };
    wm.customProgramCacheKey = () => 'wall';
    wallMats.set(style, wm);
  }
  return { m: wallMats.get(style), full: !!w.full, tileW: w.tileW || 2 };
}

// ---------------------------------------------------------------- which roof / wall each building gets
const ROOF = {
  'Main Building': ['tile', 1.7], OPB: ['tile', 2.0, null, 3.2], Kabini: ['tile', 1.2], 'E Block': ['tile', 1.2],
  'Student Council Office': ['tile', 1.0], x8: ['tile', 1.0], 'bldg -71,161': ['tile', 0.9], 'Faculty Club': ['tile', 0.9],
  'bldg -52,161': ['sheet', 1.1, '#4f8f5e'], // indoor tennis court: green metal roof
  'Advanced Facility for Microscopy and Microanalysis': ['tile', 1.5],   // IISc's 2025-26 annual report: repairs to its Mangalore-tile roof
  'UG labs': ['sheet', 0.6], 'Little Elly': ['tile', 0.8], 'Centre for Product Design and Manufacturing (CPDM)': ['tile', 1.5], 'Inorganic and Physical Chemistry': ['tile', 1.6, null, 3.2], 'bldg 84,276': ['tile', 1.7, null, 3.2], 'Centenary Visitors House': ['tile', 1.3], 'Main Guest House': ['tile', 1.3],
};
const WALL_OF = { 'New Boys Hostel': 'nbh', 'Main Building': 'main', OPB: 'opb', Library: 'library', 'E Block': 'eblock', 'UG labs': 'uglabs', Nesara: 'cream',
  // departments, from campus tour videos (data/look_notes.md)
  'Division of Biological Sciences': 'bio', 'Centre for Neuroscience': 'bio', 'Molecular Biophysics': 'buffgreen',
  'Department of Physics': 'physics', 'Centre for High Energy Physics': 'physics',
  'Mechanical Engineering': 'mech', 'Inorganic and Physical Chemistry': 'buffgreen', 'Organic Chemistry': 'brickframe',
  'Solid State and Structural Chemistry Unit': 'brickframe', 'Materials Research Center': 'brickframe',
  'Department of Materials Engineering': 'ashlar', 'Civil Engineering': 'ashlar', 'Centre for Product Design and Manufacturing (CPDM)': 'ashlar',
  'Interdisciplinary Centre for Water Research': 'ashlar', 'Supercomputer Education and Research Centre': 'serc',
  'Centre for Nano Science and Engineering': 'cense', 'Department of Electrical Communication Engineering': 'ece', 'Electrical Engineering': 'ece',
  'Department of Aerospace Engineering': 'aero', 'Computer Science and Automation': 'oldcream', 'Department of Mathematics': 'oldcream', 'Instrumentation and Applied Physics': 'oldcream',
  'Centenary Visitors House': 'maroon', 'Main Guest House': 'maroon', 'Old Center for Ecological Sciences Building': 'oldcream', 'Turbulent Shear Flow Physics and Engineering Laboratory': 'aero', 'Janata Bazaar': 'cream',
  'A V Rama Rao Auditorium': 'chemsci', 'Department of Electronic Systems Engineering': 'dese',
  'Centre for Atmospheric and Oceanic Sciences': 'caos', 'Chemical Engineering': 'chemeng', 'Health centre': 'health', 'NMR centre': 'nmr', 'Advanced Facility for Microscopy and Microanalysis': 'ashlar',
  'Supercomputer Education and Research Centre': 'serc', 'Department of Materials Engineering': 'mateng', 'Mechanical Engineering': 'mecheng',
  'Molecular Biophysics': 'mbu', 'Department of Electrical Communication Engineering': 'ece2', 'Instrumentation and Applied Physics': 'iap',
  'Department of Mathematics': 'maths', 'Centre for Neuroscience': 'neuro', 'Faculty Club': 'facclub',
  'Interdisciplinary Centre for Water Research': 'icwar', 'Centre for Earth Sciences': 'cream',
  'Combustion, Gasification and Propulsion Laboratory': 'labshed', 'Laboratory for Hypersonic and Shock Wave Research': 'hyper', 'Structures Lab': 'labshed',
  'Hydraulics Lab': 'labshed', 'Low Speed Aerodynamics Lab': 'labshed', 'Soil Mechanics Laboratory': 'labshed', 'Gas and Steam House': 'labshed',
  'Diesel Captive Power Station': 'labshed', 'Hangar': 'labshed', 'HAL-IISc Skill Development Center': 'labshed',
  // corrected on 2 Jan 2027 against real photos
  'Electrical Engineering': 'ee', 'Computer Science and Automation': 'csa', 'Signal Processing Lab, ECE': 'sigproc', 'Civil Engineering': 'civil',
  'Materials Research Center': 'mrc', 'Department of Aerospace Engineering': 'aerotan', 'Inorganic and Physical Chemistry': 'ipc',
  'Centre for Product Design and Manufacturing (CPDM)': 'cpdm', 'bldg 84,276': 'stores' };
const TRIM = { ee: '#4a8f97', ece2: '#d98f78', serc: '#c98243', csa: '#d3c9b6', civil: '#cbbd9a', mrc: '#a5392f', chemsci: '#e6c6a2', aerotan: '#cdb27e', sigproc: '#e4e3dd',
  cpdm: '#b9a47e', ipc: '#c9a062', stores: '#a89a83', nbh: '#f3ecdc', newhostel: '#ddd7ca', granite: '#e3dccb', cream: '#e2d4b0', white: '#e6e0d3', hostel: '#d9c27e', mess: '#e8dfc8', bank: '#1f5fa8', sbi: '#c9ccce', sarvam: '#e0897a', school: '#e8553f', plain: '#d9cfbd' };
const TANKS = new Set(['Girls hostel', 'New Boys Hostel', 'BPCL hostel', 'Rohini (LR-Block)', 'Bharani (LB-Block)', 'Krithika', 'Ashwini', 'Mrigasira (LM-Block)', 'S-Block', 'N-Block', 'C Block (approx)', 'Mess C, D']);

// No hand-set roof: a red-orange roof on the aerial view is Mangalore tiles (sloped), anything else a flat
// concrete terrace. Very big footprints stay flat (on campus those are terraces even when painted red).
const roofOf = (b) => (DESIGN[b.key] && DESIGN[b.key].roof) || ROOF[b.key] || autoRoof(b);
function autoRoof(b) {
  if (!b.roof || b.kind === 'construction') return ['flat', 0];
  _rc.set(b.roof).getHSL(_hsl, THREE.SRGBColorSpace);
  const red = (_hsl.h < 0.07 || _hsl.h > 0.96) && _hsl.s > 0.28 && _hsl.l > 0.25 && _hsl.l < 0.62;
  const a = Math.abs(area(b.poly));
  if (!red || a > 900) return ['flat', 0];
  return ['tile', Math.min(1.6, 0.6 + Math.sqrt(a) * 0.035)];
}

// Aerial photos are hazy and a little dark: lift the measured roof colour into the toy palette
// (lighter, a touch more saturated), keeping its hue. Reddish roofs are not lightened, or they turn pink; sloped ones
// are Mangalore tiles, so half of their colour is that of a real tile.
const _rc = new THREE.Color(), _hsl = {}, CLAY = new THREE.Color('#b9593c');
function roofTone(b) {
  _rc.set(b.roof).getHSL(_hsl, THREE.SRGBColorSpace);
  if (roofOf(b)[0] === 'tile') return '#' + _rc.set(b.roof).lerp(CLAY, 0.5).getHexString();
  _rc.set(b.roof).getHSL(_hsl, THREE.SRGBColorSpace);
  const red = _hsl.h < 0.075 || _hsl.h > 0.95;
  const l = THREE.MathUtils.clamp(_hsl.l * (red ? 1.04 : 1.12) + (red ? 0.03 : 0.07), 0.34, 0.88), sat = THREE.MathUtils.clamp(_hsl.s * 1.2, 0, 0.62);
  return '#' + _rc.setHSL(red ? (_hsl.h + 0.015) % 1 : _hsl.h, sat, l, THREE.SRGBColorSpace).getHexString();
}

// ---------------------------------------------------------------- one building
const floorsOf = (h) => Math.max(1, Math.round(h / 1.6 - 0.01));   // about 3.2 m a floor; 8 m is two tall floors
function makeBuilding(b) {
  const grp = new THREE.Group();
  grp.name = b.key;
  const poly = b.poly, h = b.h;
  const style = WALL_OF[b.key] || b.style;
  const { m: wm, full, tileW } = wallMat(style);
  const floors = floorsOf(h), wg = wallsGeo(poly, 0, h, full ? h : h / floors, tileW);
  lightSwitches(wg, b.key, h / floors, tileW);
  grp.add(shadowed(new THREE.Mesh(wg, wm))); grp.children[0].userData.part = 'wall';

  const [roofKind, rise, roofColor0, maxInset] = roofOf(b), own = DESIGN[b.key] && DESIGN[b.key].roof;
  const roofColor = own && own[2] ? own[2] : b.roof ? roofTone(b) : roofColor0;   // the colour seen on the aerial view, if any
  const trim = TRIM[style] || TRIM[b.style] || '#e3dccb';
  if (roofKind === 'flat') {
    // parapet: a slightly wider band at the top (gives the toy a soft bevelled edge), then the roof slab inside it
    const lip = offsetPoly(poly, 0.16);
    grp.add(shadowed(new THREE.Mesh(wallsGeo(lip, h - 0.32, h + 0.22, 1), mat(trim))));
    grp.add(shadowed(new THREE.Mesh(capGeo(lip, h + 0.22), mat(shade(trim, 1.02)))));
    const slab = offsetPoly(poly, -0.32);
    if (Math.abs(area(slab)) > 1) grp.add(shadowed(new THREE.Mesh(capGeo(slab, h + 0.24), roofTileMat(roofColor || '#cfc8ba')), false, true));
    if (style === 'labshed') sawtooth(grp, slab, h + 0.24);
    else roofClutter(grp, b, slab, h + 0.24, trim, TANKS.has(b.key));
  } else {
    const color = roofColor || (roofKind === 'tile' ? '#c9573d' : '#8ea4ae');
    const eave = offsetPoly(poly, 0.38);
    const inset = maxInset || Math.min(1.8, 0.85 * Math.abs(area(poly)) / perimeter(poly));
    const top = offsetPoly(poly, -inset);
    grp.add(shadowed(new THREE.Mesh(wallsGeo(eave, h - 0.12, h + 0.08, 1), mat(roofKind === 'tile' && !b.roof ? '#a8432f' : shade(color, 0.8)))));
    grp.add(shadowed(new THREE.Mesh(slopeGeo(eave, top, h + 0.08, h + rise), mat(color))));
    grp.add(shadowed(new THREE.Mesh(capGeo(top, h + rise), mat(shade(color, 0.93)))));
  }
  const extra = EXTRAS[b.key];
  if (extra && !(MODEL_OF[b.key] && DESIGN[b.key])) extra(grp, b);
  return grp;
}

// north-light roof over a lab hall: rows of glazed sawtooth ridges across the long side
const _saw = (() => {   // profile: upright glazed face at x=-0.5, sheet roof sloping down to x=+0.5; long axis z
  const sh = new THREE.Shape([new THREE.Vector2(-0.5, 0), new THREE.Vector2(0.5, 0), new THREE.Vector2(-0.5, 0.5)]);
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 1, bevelEnabled: false }); geo.translate(0, 0, -0.5); return geo; })();
const _sawGlass = new THREE.PlaneGeometry(1, 0.42); _sawGlass.rotateY(-Math.PI / 2); _sawGlass.translate(-0.51, 0.24, 0);
function sawtooth(grp, poly, y) {
  let L = 0, ux = 1, uz = 0;   // the longest edge sets the building's long axis
  for (let i = 0; i < poly.length; i++) { const [ax, az] = poly[i], [bx, bz] = poly[(i + 1) % poly.length]; const l = Math.hypot(bx - ax, bz - az); if (l > L) { L = l; ux = (bx - ax) / l; uz = (bz - az) / l; } }
  if (uz < 0) { ux = -ux; uz = -uz; }   // glazed faces look north (towards -z), as real north-light roofs do
  const [cx, cz] = centroid(poly);
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const [x, z] of poly) { const a = (x - cx) * ux + (z - cz) * uz, b = -(x - cx) * uz + (z - cz) * ux; a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); }
  const span = b1 - b0 - 1.2, len = a1 - a0 - 1.2;
  if (span < 2 || len < 3) return;
  const n = Math.max(1, Math.floor(len / 2.6)), step = len / n;
  const m = mat("#b9c2c6"), glass = mat("#33505f");
  const bc = (b0 + b1) / 2;
  for (let i = 0; i < n; i++) {
    const a = a0 + 0.6 + step * (i + 0.5);
    const x = cx + ux * a - uz * bc, z = cz + uz * a + ux * bc;
    for (const [geo, mm] of [[_saw, m], [_sawGlass, glass]]) {
      const piece = new THREE.Mesh(geo, mm);
      piece.scale.set(step * 0.74, Math.min(1.6, step * 0.8), span);
      piece.position.set(x, y, z);
      piece.rotation.y = -Math.atan2(uz, ux);
      grp.add(geo === _saw ? shadowed(piece) : piece);
    }
  }
}

// ---- what sits on a flat Indian roof: terrace tiles, a stair room (mumty) with black plastic water tanks
// on it, AC condenser boxes and vent pipes. Placed from a seed made of the building's name, so a building
// always looks the same; all of one roof's clutter is one mesh with vertex colours (one draw call).
const _roofTex = {};
function roofTileMat(color) {
  if (!_roofTex.tex) {
    _roofTex.tex = canvasTex(128, 128, (x) => {
      x.fillStyle = '#ffffff'; x.fillRect(0, 0, 128, 128);
      x.fillStyle = 'rgba(0,0,0,0.10)'; for (let i = 0; i <= 128; i += 16) { x.fillRect(i, 0, 1.5, 128); x.fillRect(0, i, 128, 1.5); }
      for (let k = 0; k < 7; k++) { x.fillStyle = `rgba(60,50,40,${0.04 + rnd() * 0.06})`; x.beginPath(); x.ellipse(rnd() * 128, rnd() * 128, 8 + rnd() * 22, 6 + rnd() * 14, rnd() * 3, 0, 7); x.fill(); }
    });
    _roofTex.tex.wrapS = _roofTex.tex.wrapT = THREE.RepeatWrapping; _roofTex.tex.repeat.set(1 / 6, 1 / 6);
  }
  if (!_roofTex[color]) _roofTex[color] = new THREE.MeshStandardMaterial({ map: _roofTex.tex, color, roughness: 0.95 });
  return _roofTex[color];
}
function seeded(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; }
function vc(geo, color, x, y, z, ry = 0) {
  if (ry) geo.rotateY(ry);
  geo.translate(x, y, z);
  const c = new THREE.Color(color), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo.index ? geo.toNonIndexed() : geo;
}
const _clutterMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
function roofClutter(grp, b, slab, y, trim, manyTanks) {
  const A = Math.abs(area(slab));
  if (A < 30) return;                                   // too small for a stair room
  const rnd2 = seeded(b.key), parts = [];
  const inside = (x, z, r) => pointInPoly(x, z, slab) && pointInPoly(x + r, z + r, slab) && pointInPoly(x - r, z - r, slab) && pointInPoly(x + r, z - r, slab) && pointInPoly(x - r, z + r, slab);
  const [cx, cz] = centroid(slab);
  // the longest edge sets which way the stair room faces
  let L = 0, ang = 0;
  for (let i = 0; i < slab.length; i++) { const [ax, az] = slab[i], [bx, bz] = slab[(i + 1) % slab.length]; const l = Math.hypot(bx - ax, bz - az); if (l > L) { L = l; ang = -Math.atan2(bz - az, bx - ax); } }
  // stair rooms: towards the corners, wherever they fit (two on big roofs)
  const order = slab.map((_, i) => i).sort(() => rnd2() - 0.5);
  const rooms = [];
  for (const i of order) {
    if (rooms.length >= (A > 260 ? 2 : 1)) break;
    const px = cx + (slab[i][0] - cx) * 0.55, pz = cz + (slab[i][1] - cz) * 0.55;
    if (inside(px, pz, 1.8) && rooms.every(([qx, qz]) => Math.hypot(px - qx, pz - qz) > 12)) rooms.push([px, pz]);
  }
  if (!rooms.length) rooms.push([cx, cz]);
  const wall = shade(trim, 0.97), dx = Math.cos(ang), dz = -Math.sin(ang);
  rooms.forEach(([mx, mz], ri) => {
    parts.push(vc(new THREE.BoxGeometry(2.6, 1.5, 2.2), wall, mx, y + 0.75, mz, ang));
    parts.push(vc(new THREE.BoxGeometry(2.9, 0.12, 2.5), shade(trim, 0.85), mx, y + 1.56, mz, ang));
    parts.push(vc(new THREE.BoxGeometry(0.7, 1.05, 0.06), '#4a3b30', mx - dz * 1.12, y + 0.55, mz + dx * 1.12, ang));   // door on the long side
    // black plastic water tanks on top (more on hostels)
    const nT = manyTanks ? 3 : ri ? 1 : 1 + (rnd2() < 0.6 ? 1 : 0);
    for (let k = 0; k < nT; k++) {
      const o = (k - (nT - 1) / 2) * 1.05, tx = mx + dx * o, tz = mz + dz * o;
      parts.push(vc(new THREE.CylinderGeometry(0.42, 0.42, 0.85, 10), '#26292c', tx, y + 2.05, tz));
      parts.push(vc(new THREE.CylinderGeometry(0.18, 0.42, 0.18, 10), '#26292c', tx, y + 2.56, tz));
    }
  });
  // AC condensers and vent pipes, scattered where they fit
  const n = Math.min(10, Math.round(A / 60) + 1);
  const xs = slab.map((p) => p[0]), zs = slab.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  for (let k = 0, tries = 0; k < n && tries < 60; tries++) {
    const px = x0 + rnd2() * (x1 - x0), pz = z0 + rnd2() * (z1 - z0);
    if (!inside(px, pz, 0.5) || rooms.some(([mx, mz]) => Math.hypot(px - mx, pz - mz) < 2.6)) continue;
    if (rnd2() < 0.7) parts.push(vc(new THREE.BoxGeometry(0.8, 0.55, 0.5), '#c9ccc9', px, y + 0.28, pz, ang));
    else parts.push(vc(new THREE.CylinderGeometry(0.09, 0.09, 0.9, 6), '#8d8f8c', px, y + 0.45, pz));
    k++;
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), _clutterMat);
  mesh.castShadow = mesh.receiveShadow = true;
  grp.add(mesh);
}

function waterTanks(grp, poly, y) {
  const [cx, cz] = centroid(poly);
  const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
  const spread = Math.min(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)) * 0.25;
  for (const [dx, dz] of [[0, 0], [spread, 0.6], [-spread, -0.4]]) {
    grp.add(cyl(0.55, 0.55, 1.1, '#2c3034', 12, cx + dx, y, cz + dz)); // black plastic tanks, very IISc
    grp.add(cyl(0.3, 0.55, 0.25, '#2c3034', 12, cx + dx, y + 1.1, cz + dz));
  }
}

// ---------------------------------------------------------------- landmark extras
const sign = (text, w, h, opts, y, out = 0.06) => { const s = signBoard(text, w, h, opts); s.position.set(0, y, out); return s; };

// a flat-shaded mesh from world-space triangles (for hand-shaped roofs)
function triMesh(tris, color) {
  const pos = new Float32Array(tris.flat(2));
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return shadowed(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, side: THREE.DoubleSide })));
}
// a little low-poly fighter jet (the department keeps old aircraft on show on its lawns)
function jet() {
  const j = new THREE.Group();
  const grey = '#8d979c', dark = '#4b5459';
  j.add(box(0.7, 0.7, 6.2, grey, 0, 0, 0, 0.25));                                          // fuselage
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.36, 1.6, 8), mat(grey)); nose.rotation.x = Math.PI / 2; nose.position.set(0, 0.35, 3.9); j.add(nose);
  j.add(box(0.5, 0.35, 1.2, '#2c3e4a', 0, 0.62, 1.8, 0.12));                               // canopy
  const wing = new THREE.Shape([[-0.2, 0.8], [-3.2, -1.4], [-3.2, -2.0], [-0.2, -1.6], [0.2, -1.6], [3.2, -2.0], [3.2, -1.4], [0.2, 0.8]].map(([a, b]) => new THREE.Vector2(a, b)));
  const w = new THREE.Mesh(new THREE.ExtrudeGeometry(wing, { depth: 0.12, bevelEnabled: false }), mat(grey)); w.rotation.x = Math.PI / 2; w.position.y = 0.42; j.add(w);
  j.add(box(0.12, 1.4, 1.2, dark, 0, 0.9, -2.6));                                           // fin
  j.add(box(2.4, 0.1, 0.8, grey, 0, 0.4, -2.8));                                            // tailplane
  j.children.forEach((m) => { m.castShadow = true; });
  return j;
}

// a name stone on the grass beside the entrance path, at its real size (about 2.5 m by 1.2 m): a frame (brick or stone), a dark
// panel, light letters. Only for buildings whose photos show one.
function lawnSign(b, text, { w = 1.25, h = 0.6, frame = '#9a5a44', panel = '#211f1e', fg = '#d6b25e', side = 1 } = {}) {
  const f = faceToward(b.poly, ...frontDir(b.poly)), { W } = porchOf(b.h, f.len), g = groupOnFace(f, side * (W / 2 + 0.9 + w / 2), 0);
  g.add(box(w, h, 0.18, frame, 0, 0, 2.5), box(w + 0.07, 0.05, 0.23, shade(frame, 1.15), 0, h, 2.5), box(w - 0.15, h - 0.17, 0.03, panel, 0, 0.09, 2.6));
  g.add(sign(text, w - 0.2, h - 0.22, { bg: panel, fg, size: 200, radius: 4 }, h / 2, 2.622));
  return g;
}

const EXTRAS = {
  // SERC building: black stone of Computational and Data Sciences, which shares it (photo)
  'Supercomputer Education and Research Centre'(grp, b) { grp.add(lawnSign(b, 'COMPUTATIONAL\n& DATA SCIENCES', { frame: '#2b2827', panel: '#1d1b1b', side: -1 })); },
  // CSA: black name stone under a terracotta half-ring (photo)
  'Computer Science and Automation'(grp, b) {
    const f = faceToward(b.poly, ...frontDir(b.poly)), { W } = porchOf(b.h, f.len), g = groupOnFace(f, -(W / 2 + 2.4), 0);
    const ring = new THREE.Shape(); ring.absarc(0, 0, 1.25, 0, Math.PI, false); ring.absarc(0, 0, 0.95, Math.PI, 0, true);
    const arch = shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.36, bevelEnabled: false, curveSegments: 14 }), mat('#b5604a'))); arch.position.set(0, 0.16, 2.3); g.add(arch);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.96, 20, 0, Math.PI), mat('#23201f')); face.position.set(0, 0.16, 2.56); g.add(face, box(2.9, 0.18, 0.7, '#cfc6b4', 0, 0, 2.48));
    g.add(sign('CSA', 1.2, 0.5, { bg: null, fg: '#e8d9b4', size: 220 }, 0.5, 2.6)); g.scale.setScalar(0.55); g.position.x += f.n[0] * 1.1; g.position.z += f.n[1] * 1.1; grp.add(g);   // real size: the ring is about 2.7 m wide
  },
  // Centre for Neuroscience: an open terrace on white columns over the entrance, under a brown tiled gable roof (photo)
  'Centre for Neuroscience'(grp, b) {
    const f = faceToward(b.poly, ...frontDir(b.poly)), g = groupOnFace(f, 0, 0), W = 6.4, D = 3.9, Y = 2.0, white = '#e9e8e3', R = Y + 2.0;
    g.add(box(W, 0.55, D, white, 0, Y - 0.2, D / 2));                                                        // the terrace floor
    for (const x of [-W / 2 + 0.2, -W / 6, W / 6, W / 2 - 0.2]) g.add(box(0.34, Y - 0.2, 0.34, white, x, 0, D - 0.25));
    for (const [w, d, x, z] of [[W, 0.05, 0, D - 0.05], [0.05, D, -W / 2 + 0.05, D / 2], [0.05, D, W / 2 - 0.05, D / 2]]) for (const y of [0.32, 0.56]) g.add(box(w, 0.05, d, '#d9dad6', x, Y + y, z));
    for (let x = -W / 2 + 0.05; x <= W / 2; x += 0.45) g.add(box(0.04, 0.26, 0.04, '#d9dad6', x, Y + 0.34, D - 0.05));   // railing
    for (const x of [-W / 2 + 0.2, W / 2 - 0.2]) for (const z of [0.5, D - 0.3]) g.add(box(0.1, R - Y - 0.3, 0.1, '#d8cfa4', x, Y + 0.35, z));
    for (const s of [-1, 1]) {   // the two slopes, with the ridge running out from the building
      const roof = box(W / 2 + 0.75, 0.12, D + 1.0, '#8f5743', 0, 0, 0), a = 0.36; roof.rotation.z = -s * a; roof.position.set(s * (W / 4 + 0.22), R + 0.62 - (W / 4 + 0.22) * Math.tan(a) + 0.5, D / 2 + 0.3); g.add(roof);
      const beam = box(W / 2 + 0.7, 0.1, 0.08, '#d8cfa4', 0, 0, 0); beam.rotation.z = -s * a; beam.position.set(s * (W / 4 + 0.2), R + 0.5 - (W / 4 + 0.2) * Math.tan(a) + 0.5, D + 0.7); g.add(beam);
    }
    g.add(box(W, 0.1, 0.08, '#d8cfa4', 0, R - 0.02, D + 0.6), box(0.1, 1.05, 0.08, '#d8cfa4', 0, R, D + 0.6));               // the truss in the gable
    grp.add(g);
  },
  // Chemical Sciences: rows of white fume-hood stacks on the roof (Google Maps photo)
  'A V Rama Rao Auditorium'(grp, b) {
    const [cx, cz] = centroid(b.poly);
    b.poly.forEach(([x, z], i) => {
      if (i % 2) return;
      const px = cx + (x - cx) * 0.62, pz = cz + (z - cz) * 0.62;
      grp.add(cyl(0.32, 0.38, 1.6, '#eef0ee', 10, px, b.h, pz), cyl(0.5, 0.36, 0.35, '#dfe3e2', 10, px, b.h + 1.6, pz));
    });
  },
  // The Aerospace department's roofs, shaped like an aircraft's swept wings (seen in a drone shot and on
  // the satellite view): two kite-shaped roofs, each with a ridge along its leading edge. Coordinates in
  // map metres, traced from the aerial view.
  'Department of Aerospace Engineering'(grp, b) {
    const H = b.h + 0.25, R = b.h + 2.2;
    const P = (x, z, y) => { const [gx, gz] = g2(x, z); return [gx, y, gz]; };
    const wings = [
      [[-213, -757.5], [-239.5, -736], [-243.5, -697.5], [-193, -704]],
      [[-164.5, -711], [-193, -707], [-182, -671], [-154.5, -677]],
    ];
    const tris = [];
    for (const [a, r0, c, r1] of wings) {     // ridge r0 -> r1, planes either side
      tris.push([P(...a, H), P(...r0, R), P(...r1, R)], [P(...r0, R), P(...c, H), P(...r1, R)]);
    }
    grp.add(triMesh(tris, '#c9c6bd'));
    // terracotta ridge strips
    for (const [, r0, , r1] of wings) {
      const A = P(...r0, R + 0.05), B = P(...r1, R + 0.05);
      const len = Math.hypot(B[0] - A[0], B[2] - A[2]);
      const strip = box(0.35, 0.12, len, '#b4553a', (A[0] + B[0]) / 2, R - 0.02, (A[2] + B[2]) / 2);
      strip.lookAt(B[0], R - 0.02, B[2]); grp.add(strip);
    }
    // the aircraft on show by the department
    const [jx, jz] = g2(-222, -626);
    const ped = cyl(0.5, 0.6, 1.6, '#e8e4da', 10, jx, 0, jz); grp.add(ped);
    const j = jet(); j.position.set(jx, 1.75, jz); j.rotation.set(-0.12, 2.3, 0); grp.add(j);
  },

  'Main Building'(grp, b) {
    // clock tower, about 40 m tall, with cream bands, clock faces, corner pinnacles and a small dome
    const [tx, tz] = points['Main Building tower'];
    const front = faceToward(b.poly, 0, -1);
    const t = new THREE.Group(); t.position.set(tx, 0, tz); t.rotation.y = Math.atan2(front.n[0], front.n[1]);
    const T = 4.4, TH = 19;
    t.add(box(T, TH, T, mat('#a6a29a')));
    for (const y of [b.h + 0.2, TH * 0.72, TH - 0.6]) t.add(box(T + 0.35, 0.45, T + 0.35, '#efe7d6', 0, y, 0));
    for (const [fx, fz, ry] of [[0, 1, 0], [0, -1, Math.PI], [1, 0, Math.PI / 2], [-1, 0, -Math.PI / 2]]) {
      const face = new THREE.Group(); face.position.set(fx * (T / 2 + 0.04), TH - 2.4, fz * (T / 2 + 0.04)); face.rotation.y = ry;
      face.add(new THREE.Mesh(new THREE.CircleGeometry(1.15, 28), mat('#fffaf0')));
      const rim = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.3, 28), mat('#efe7d6')); rim.position.z = 0.01; face.add(rim);
      const hh = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.6), mat('#2b2b2b')); hh.position.set(0.12, 0.2, 0.03); hh.rotation.z = -0.6; face.add(hh);
      const mh = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.9), mat('#2b2b2b')); mh.position.set(0, 0.4, 0.04); face.add(mh);
      t.add(face);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const p = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.32, 1.6, 4), mat('#efe7d6'))); p.position.set(sx * T / 2, TH + 0.8, sz * T / 2); t.add(p);
    }
    t.add(box(T * 0.62, 1.6, T * 0.62, '#efe7d6', 0, TH, 0));
    const dome = shadowed(new THREE.Mesh(new THREE.SphereGeometry(T * 0.36, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('#9aa3a8'))); dome.position.y = TH + 1.6; t.add(dome);
    const fin = cyl(0.06, 0.12, 1.4, '#d8b13c', 6, 0, TH + 1.6 + T * 0.36 - 0.1, 0); t.add(fin);
    // porch with three arches in front of the tower
    t.add(box(T + 2.2, 3.0, 2.4, '#ece4d2', 0, 0, T / 2 + 1.0));
    for (let i = -1; i <= 1; i++) { const a = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.0), mat('#3a3a38')); a.position.set(i * 1.9, 1.0, T / 2 + 2.22); t.add(a); }
    grp.add(t);
  },
  OPB(grp, b) {
    // Built about 1911 (the old physics department photos): single storey in honey granite, hipped
    // red-tile roofs with little louvred ventilators along the ridges, and on the Gulmohar Marg front a
    // symmetric face: a flat-topped entrance block with PHYSICS in its parapet, flanked by two
    // projecting gabled bays with stone pediments. The UG lecture-hall entrance (yellow porch, green
    // board) is a later addition on the Mandhara Marg side.
    const front = faceToward(b.poly, 1, 0);
    const g = groupOnFace(front, 0, 0);
    const stoneC = '#c9b289', H = b.h;
    // entrance block
    g.add(box(3.2, H + 0.5, 1.4, stoneC, 0, 0, 0.7));
    g.add(box(3.5, 0.25, 1.7, '#d9c7a0', 0, H + 0.5, 0.7));
    g.add(box(1.4, 2.0, 0.06, mat('#4a3424'), 0, 0, 1.42));                                     // door
    for (const sx of [-1.15, 1.15]) g.add(box(0.36, H, 0.36, '#d9c7a0', sx, 0, 1.45));          // pilasters
    g.add(sign('PHYSICS', 2.6, 0.42, { bg: '#c9b289', fg: '#5a4630', size: 90 }, H + 0.2, 1.43));
    for (let i = 0; i < 3; i++) g.add(box(2.6 - i * 0.4, 0.14, 0.45, '#bfae8c', 0, i * 0.14, 1.65 + (2 - i) * 0.3)); // steps
    // two gabled bays with stone pediments
    for (const along of [-front.len * 0.26, front.len * 0.26]) {
      const bay = new THREE.Group(); bay.position.x = along; g.add(bay);
      bay.add(box(4.4, H, 1.2, stoneC, 0, 0, 0.6));
      const tri = new THREE.Shape([new THREE.Vector2(-2.55, 0), new THREE.Vector2(2.55, 0), new THREE.Vector2(0, 1.7)]);
      const roof = shadowed(new THREE.Mesh(new THREE.ExtrudeGeometry(tri, { depth: 3.2, bevelEnabled: false }), mat('#c9573d')));
      roof.position.set(0, H, -1.8); bay.add(roof);
      const ped = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-2.2, 0), new THREE.Vector2(2.2, 0), new THREE.Vector2(0, 1.42)])), mat('#d6c29b'));
      ped.position.set(0, H + 0.05, 1.42); bay.add(ped);
      const vent = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), mat('#3b3127')); vent.position.set(0, H + 0.55, 1.44); bay.add(vent);
      for (const wx of [-1.1, 0, 1.1]) {
        bay.add(box(0.7, 1.5, 0.05, mat('#3a4a44'), wx, 0.6, 1.22));                         // windows
        const aw = box(0.9, 0.06, 0.5, '#2f6b3f', wx, 2.25, 1.38); aw.rotation.x = 0.45; bay.add(aw); // awnings
      }
    }
    grp.add(g);
    // ventilators along the ridges of the three long wings (real metres -> units with g)
    const ridges = [[[107.5, 306], [107.5, 356]], [[54, 353.5], [94, 353.5]], [[72, 309.5], [94, 309.5]]];
    for (const [[x1, y1], [x2, y2]] of ridges) {
      const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 10));
      for (let k = 0; k <= n; k++) {
        const [vx, vz] = g2(x1 + ((x2 - x1) * k) / n, y1 + ((y2 - y1) * k) / n);
        const vgrp = new THREE.Group(); vgrp.position.set(vx, H + ROOF.OPB[1] - 0.05, vz);
        vgrp.add(box(1.0, 0.45, 1.0, '#5e4a3a'));
        const cap = shadowed(new THREE.Mesh(new THREE.ConeGeometry(0.85, 0.5, 4), mat('#c9573d'))); cap.rotation.y = Math.PI / 4; cap.position.y = 0.7; vgrp.add(cap);
        grp.add(vgrp);
      }
    }
    // front garden: low hedge and a fence with stone gate pillars
    const fence = groupOnFace(front, 0, 3.2);
    const L = front.len * 0.9;
    for (const [a, c] of [[-L / 2, -1.6], [1.6, L / 2]]) {
      const len = c - a;
      fence.add(box(len, 0.5, 0.5, '#5f9a45', (a + c) / 2, 0, -0.6));                          // hedge
      fence.add(box(len, 0.06, 0.06, '#3f4a40', (a + c) / 2, 0.75, 0), box(len, 0.06, 0.06, '#3f4a40', (a + c) / 2, 0.35, 0));
      for (let x = a; x <= c; x += 1.2) fence.add(box(0.06, 0.85, 0.06, '#3f4a40', x, 0, 0));
    }
    for (const sx of [-1.6, 1.6]) fence.add(box(0.6, 1.3, 0.6, '#d6c29b', sx, 0, 0), box(0.75, 0.12, 0.75, '#c9b289', sx, 1.3, 0));
    grp.add(fence);
    // UG lecture halls entrance on the Mandhara Marg side: yellow porch, sloping canopy, green board
    const south = faceToward(b.poly, 0, 1);
    const u = groupOnFace(south, 8, 0);
    u.add(box(3.4, 2.5, 1.8, '#f2c94c', 0, 0, 0.9));
    u.add(box(4.0, 0.25, 2.4, '#f4e6b8', 0, 2.5, 1.0));
    u.add(box(1.3, 1.9, 0.06, mat('#7a4a2a'), 0, 0, 1.82));
    const can = box(2.6, 0.08, 1.8, '#6e7a80', 0, 2.0, 2.6); can.rotation.x = 0.25; u.add(can);
    for (const sx of [-1.2, 1.2]) u.add(box(0.1, 2.0, 0.1, '#6e7a80', sx, 0, 3.4));
    u.add(sign('LECTURE HALLS & LABORATORY OF UG PROGRAM (OPB)', 5.2, 0.7, { bg: '#2f6b3f', fg: '#ffffff', size: 60 }, 2.95, 1.86));
    grp.add(u);
  },
  Library(grp, b) {
    const f = faceToward(b.poly, 1, 0);
    const g = groupOnFace(f, 0, 0);
    const W = Math.min(8, f.len * 0.5);
    g.add(box(W, b.h - 0.4, 1.0, mat('#8fd0e8', { roughness: 0.25, metalness: 0.1 }), 0, 0, 0.45));
    for (let i = 0; i <= 6; i++) g.add(box(0.12, b.h - 0.4, 0.14, '#eef5f7', -W / 2 + (W / 6) * i, 0, 0.98));
    for (let j = 1; j <= 3; j++) g.add(box(W, 0.12, 0.14, '#eef5f7', 0, j * (b.h - 0.4) / 4, 0.98));
    g.add(box(W + 2.5, 0.35, 3.2, '#e8e2d6', 0, 2.6, 1.6));         // flat concrete canopy
    g.add(sign('JRD TATA MEMORIAL LIBRARY', W + 1.6, 0.7, { bg: '#e8e2d6', fg: '#33424c', size: 70 }, 3.12, 3.22));
    grp.add(g);
  },
  Nesara(grp, b) {
    const f = faceToward(b.poly, 0, -1);
    const g = groupOnFace(f, 0, 0);
    g.add(sign('Nesara', 4.2, 1.0, { bg: '#ffffff', fg: '#2f7d3f', size: 84 }, b.h - 0.7, 0.08));
    bunting(g, f.len, b.h + 0.1, 0.4);
    grp.add(g);
  },
  Kabini(grp, b) {
    const f = faceToward(b.poly, 1, 0);   // entrance on the east face, onto the E Block entrance
    const g = groupOnFace(f, 0, 0);
    for (const sx of [-1, 1]) g.add(box(0.28, 2.6, 0.28, '#f3efe6', sx * 1.9, 0, 2.6));  // porch posts
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.0, 1.3, 4, 1), mat('#c9573d')); roof.scale.set(1, 1, 1.25);
    roof.rotation.y = Math.PI / 4; roof.position.set(0, 3.25, 1.4); shadowed(roof); g.add(roof);
    g.add(sign('KABINI CANTEEN', 3.8, 0.75, { bg: '#5b3a24', fg: '#ffd23f', size: 80 }, 2.95, 2.75));
    const court = new THREE.Mesh(new THREE.PlaneGeometry(Math.min(f.len, 14), 6), flatMat('#c9a27e', 3));
    court.rotation.x = -Math.PI / 2; court.position.set(0, 0.06, 3.2); court.receiveShadow = true; g.add(court);
    for (const sx of [-5, 5]) g.add(cyl(0.9, 1.0, 0.5, '#9c968c', 12, sx, 0, 4.8));      // round granite tree planters
    bunting(g, f.len, b.h + 0.05, 0.3);
    grp.add(g);
  },
  'E Block'(grp, b) {
    const f = faceToward(b.poly, 0, -1);
    const g = groupOnFace(f, f.len * 0.3, 0);
    g.add(box(2.6, 2.2, 1.4, '#ece4d6', 0, 0, 0.7));
    const r = new THREE.Mesh(new THREE.ConeGeometry(2.0, 0.8, 4), mat('#c9573d')); r.rotation.y = Math.PI / 4; r.position.set(0, 2.6, 0.7); shadowed(r); g.add(r);
    g.add(sign('E. BLOCK', 1.8, 0.45, { bg: '#7c6a58', fg: '#ffffff', size: 76 }, 1.6, 1.42));
    grp.add(g);
  },
  'UG office'(grp, b) {
    const f = faceToward(b.poly, -1, 0);
    const g = groupOnFace(f, 0, 0);
    g.add(box(3.4, 2.4, 1.4, mat('#9ed3e3', { roughness: 0.3 }), 0, 0, 0.7));
    g.add(box(3.8, 0.25, 1.8, '#e6dfd0', 0, 2.4, 0.8));
    g.add(sign('OFFICE OF THE UNDERGRADUATE (UG) PROGRAM', 5.6, 0.85, { bg: '#2f6b3f', fg: '#ffffff', size: 60 }, 3.1, 1.72));
    grp.add(g);
  },
  'UG labs'(grp, b) {
    const f = faceToward(b.poly, 1, 0);
    const g = groupOnFace(f, 0, 0);
    g.add(box(1.3, 2.0, 0.12, '#2f5e3a', 0, 0, 0.05));                // dark green door
    g.add(sign('UG LABS', 2.6, 0.6, { bg: '#2f6b3f', fg: '#ffffff', size: 80 }, 2.35, 0.1));
    for (let i = -3; i <= 3; i++) if (i) g.add(cyl(0.28, 0.2, 0.45, '#b5562f', 8, i * 1.1, 0, 0.9)), g.add(cyl(0.34, 0.34, 0.4, '#5ea83e', 6, i * 1.1, 0.45, 0.9));
    grp.add(g);
  },
  'Student Council Office'(grp, b) {
    const f = faceToward(b.poly, 0, 1);
    const g = groupOnFace(f, 0, 0);
    g.add(sign("STUDENTS' COUNCIL", 3.6, 0.6, { bg: '#1f5fa8', fg: '#ffffff', size: 74 }, b.h - 0.5, 0.08));
    grp.add(g);
  },
  'Canara Bank'(grp, b) {
    grp.add(shadowed(new THREE.Mesh(wallsGeo(offsetPoly(b.poly, 0.1), b.h - 1.0, b.h - 0.2, 1), mat('#1f5fa8'))));
    const g = groupOnFace(faceToward(b.poly, 1, 0), 0, 0.12);
    g.add(sign('CANARA BANK', 4.6, 0.8, { bg: '#1f5fa8', fg: '#ffd23f', size: 80 }, b.h - 0.6));
    grp.add(g);
  },
  'bldg -51,184'(grp, b) {
    const g = groupOnFace(faceToward(b.poly, 1, 0), 0, 0);
    g.add(sign('STATE BANK OF INDIA', 4.6, 0.75, { bg: '#2a6fbf', fg: '#ffffff', size: 70 }, b.h - 0.6, 0.08));
    for (let i = 0; i < 3; i++) g.add(box(3.4 - i * 0.5, 0.18, 0.5, '#d2d0cb', 0, i * 0.18, 0.9 - i * 0.3)); // steps
    grp.add(g);
  },
  x8(grp, b) {
    const g = groupOnFace(faceToward(b.poly, -1, 0), 0, 0);
    g.add(sign('TATA MEMORIAL CLUB', 4.2, 0.6, { bg: '#7a2f24', fg: '#ffe9b0', size: 70 }, b.h - 0.4, 0.08));
    grp.add(g);
  },
  'Mess C, D'(grp, b) {
    const g = groupOnFace(faceToward(b.poly, 1, 0), 0, 0);
    g.add(box(6, 0.5, 1.2, '#2f78c4', 0, 2.3, 0.6)); // blue canopy band over the entrance
    g.add(sign('C & D MESS', 3.2, 0.6, { bg: '#ffffff', fg: '#2f4f7a', size: 80 }, 3.2, 0.08));
    grp.add(g);
  },
  'Sarvam Complex'(grp, b) {
    // Food court round a covered middle court (the pale roof seen on satellite), with a row of small
    // shops built right onto its outside walls on the lane side (east), as Faaz described.
    const g = groupOnFace(faceToward(b.poly, -1, 0), 0, 0);
    g.add(sign('SARVAM', 3.2, 0.7, { bg: '#e0897a', fg: '#ffffff', size: 84 }, b.h - 0.5, 0.08));
    grp.add(g);
    const east = faceToward(b.poly, 1, 0.4), north = faceToward(b.poly, 0.5, -1);
    const sky = groupOnFace(east, 0, 0);               // same turn as the east wall
    const [cx, cz] = centroid(b.poly);
    sky.position.set(cx, b.h + 0.27, cz);
    sky.add(box(east.len * 0.5, 0.12, 2.6, mat('#e9eef0', { roughness: 0.3 }), 0, 0, 0));
    grp.add(sky);
    attachedShops(grp, east, ['XEROX', 'STATIONERY', 'WONDER WASH', 'FRANK ROSS PHARMA', 'TAILOR']);
    attachedShops(grp, north, ['AMUL CAFE', 'JUICE', 'SNACKS']);
  },
};

// A row of one-storey shops leaning on a wall (face), each with a shutter and a coloured board.
export const extraColliders = [];
function attachedShops(grp, face, names) {
  const D = 2.2, H = 1.8, unit = face.len * 0.9 / names.length;
  const g = groupOnFace(face, 0, 0);
  const L = unit * names.length;
  g.add(box(L, H, D, mat('#ece2cf'), 0, 0, D / 2));
  const roof = box(L + 0.3, 0.16, D + 0.7, mat('#e0897a'), 0, H, D / 2 + 0.2); roof.rotation.x = 0.12; g.add(roof);
  const cols = [['#2a6fbf', '#ffffff'], ['#ffd23f', '#23323d'], ['#2fa36b', '#ffffff'], ['#e8473a', '#ffffff'], ['#8e44ad', '#ffffff']];
  names.forEach((n, i) => {
    const x = -L / 2 + unit * (i + 0.5);
    g.add(box(unit * 0.72, 1.15, 0.05, mat(i % 2 ? '#9aa3a8' : '#5d6b75'), x, 0, D + 0.01));          // shop opening / shutter
    g.add(sign(n, unit * 0.86, 0.38, { bg: cols[i % cols.length][0], fg: cols[i % cols.length][1], size: 76 }, 1.42, D + 0.04));
  });
  grp.add(g);
  // keep the cycle out of the shop row
  g.updateMatrixWorld(true);
  const corners = [[-L / 2, 0], [L / 2, 0], [L / 2, D], [-L / 2, D]].map(([x, z]) => { const v = new THREE.Vector3(x, 0, z).applyMatrix4(g.matrixWorld); return [v.x, v.z]; });
  extraColliders.push(corners);
}

// little red/orange/yellow flag string along a wall
function bunting(g, len, y, sag) {
  const n = Math.max(6, Math.floor(len * 1.6));
  const cols = ['#e8473a', '#ff9f1c', '#ffd23f', '#2fa36b'];
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const flag = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.4, 3), mat(cols[i % 4]));
    flag.rotation.x = Math.PI; flag.position.set((t - 0.5) * len * 0.92, y - Math.sin(t * Math.PI) * sag, 0.25);
    g.add(flag);
  }
}

// ---------------------------------------------------------------- building site
// Blue sheet barriers all the way round, dirt inside, tower cranes turning slowly above.
function constructionSite(b) {
  const grp = new THREE.Group(); grp.name = b.key;
  const poly = b.poly;
  const ug = b.key === 'New UG complex site';
  // the UG site has blue sheets; the newer sites up north are fenced in teal-green sheets (campus tour, 2025-26)
  const [sheet, rib] = ug ? ['#2f6fcf', '#255fb5'] : ['#1f9a8a', '#178276'];
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = 64; c.height = 64; const x = c.getContext('2d');
    x.fillStyle = sheet; x.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 64; i += 8) { x.fillStyle = rib; x.fillRect(i, 0, 3, 64); }
    x.fillStyle = '#f3f3f3'; x.fillRect(0, 0, 64, 5);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const fence = new THREE.Mesh(wallsGeo(poly, 0, 1.7, 1.7, 1.5), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7, side: THREE.DoubleSide }));
  grp.add(shadowed(fence));
  const dirt = new THREE.Mesh(capGeo(poly, 0.03), flatMat('#b89470', 5)); dirt.receiveShadow = true; grp.add(dirt);
  // inside: only the cranes show over the barriers (as on campus); a few stacks of material on the dirt
  const [cx, cz] = centroid(poly);
  for (const [dx, dz, c] of [[4, 3, '#b9b6ae'], [7, -2, '#8a8a8a'], [-4, 5, '#c9a46a']]) grp.add(box(2.2, 0.6, 1.4, c, cx + dx, 0, cz + dz));
  const cranes = [];
  const xs = poly.map((p) => p[0]);
  if (!ug) {   // a half-built concrete frame: columns and two floor slabs
    const inner = offsetPoly(poly, -3);
    if (Math.abs(area(inner)) > 20) {
      grp.add(shadowed(new THREE.Mesh(capGeo(inner, 3.2), mat('#b9b5ab'))), shadowed(new THREE.Mesh(capGeo(inner, 6.4), mat('#c4c0b6'))));
      for (const [x, z] of inner) for (const y of [0, 3.2]) grp.add(box(0.5, 3.2, 0.5, '#aaa69d', x, y, z));
    }
  }
  const craneSpots = ug ? [[cx - 10, cz + 1, 13, '#f2c230'], [Math.max(...xs) - 5, cz - 9, 10, '#f08a24']] : [[cx, cz, 11, '#f2c230']];
  for (const [px, pz, jibLen, color] of craneSpots) {
    const c = new THREE.Group(); c.position.set(px, 0, pz);
    c.add(box(1.0, 0.6, 1.0, '#7d7a72'));
    for (let k = 0; k < 9; k++) c.add(box(0.7, 2.0, 0.7, color, 0, 0.6 + k * 2.0, 0), box(0.78, 0.12, 0.78, '#3a3a3a', 0, 0.6 + k * 2.0, 0)); // lattice mast
    const top = new THREE.Group(); top.position.y = 18.6;
    top.add(box(1.2, 1.0, 1.2, '#e9e4d6', 0, 0, 0.8));                                    // cab
    top.add(box(jibLen, 0.55, 0.55, color, jibLen / 2, 1.0, 0));                           // jib
    top.add(box(4.5, 0.55, 0.55, color, -2.25, 1.0, 0));                                   // counter-jib
    top.add(box(1.4, 1.0, 1.0, '#8a8a8a', -3.8, 0.4, 0));                                  // counterweight
    top.add(box(0.5, 2.2, 0.5, color, 0, 1.0, 0));                                         // peak
    const hook = box(0.05, 7, 0.05, '#333333', jibLen * 0.7, -5.4, 0); top.add(hook);
    top.add(box(0.5, 0.4, 0.5, '#e8473a', jibLen * 0.7, -5.8, 0));
    c.add(top); grp.add(c);
    cranes.push(top);
  }
  if (!ug) return { grp, update: (dt, time) => { cranes[0].rotation.y = Math.sin(time * 0.07 + cx) * 1.3; } };
  return { grp, update: (dt, time) => { cranes[0].rotation.y = Math.sin(time * 0.08) * 1.2; cranes[1].rotation.y = 2 + Math.sin(time * 0.06 + 1) * 0.9; } };
}

// ---------------------------------------------------------------- all of them
// Buildings that have a Blender-made model (models/<name>.glb, modelled in world coordinates on the
// same footprint). The hand-coded building shows until the model has loaded, and stays if it fails. A design in src/designs.js replaces both.
const MODEL_OF = {
  'Main Building': 'main_building', Library: 'library', Nesara: 'nesara', Kabini: 'kabini', OPB: 'opb',
  'Student Council Office': 'student_council', 'Sarvam Complex': 'sarvam', 'UG office': 'ug_office', 'UG labs': 'ug_labs',
  'E Block': 'e_block', x8: 'tata_club', 'Canara Bank': 'canara_bank', 'bldg -51,184': 'sbi', 'Girls hostel': 'girls_hostel', 'Mess C, D': 'mess_cd',
};

// Only buildings near the camera are drawn in full. The campus is cut into square tiles; a tile close
// by shows its buildings' full models, a tile further away shows plain blocks in each building's roof
// colour (all of a tile's blocks are one mesh, so far away costs a draw call per tile).
const TILE = 70;
function lodGeo(b, color) {
  const poly = offsetPoly(b.poly, -0.12);
  const h = Math.max(0.6, (b.kind === 'construction' ? 3 : b.h) - 0.08);
  const walls = wallsGeo(poly, 0, h, 1, 2), cap = capGeo(poly, h);
  const out = [];
  for (const [geo, k] of [[walls, 0.82], [cap, 1.0]]) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    if (!g.attributes.normal) g.computeVertexNormals();
    const n = g.attributes.position.count, c = new Float32Array(n * 3);
    const col = new THREE.Color(color).multiplyScalar(k);
    for (let i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    out.push(g);
  }
  return out;
}
const WALL_TINT = { nbh: '#e6dfd0', granite: '#b7b0a3', cream: '#e8dcbf', hostel: '#ead7a0', white: '#efebe3', mess: '#ebdfc6',
  school: '#f0d79a', site: '#7d9cc4', plain: '#ddd3c2', court: '#8aa7a0' };

export function buildBuildings(list) {
  const group = new THREE.Group(), lodGroup = new THREE.Group();
  const updates = [], waiting = [], plain = [], designs = [];
  const tiles = new Map();
  const tileOf = (x, z) => {
    const k = Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
    if (!tiles.has(k)) tiles.set(k, { cx: (Math.floor(x / TILE) + 0.5) * TILE, cz: (Math.floor(z / TILE) + 0.5) * TILE, members: [], geos: [], near: null, lod: null });
    return tiles.get(k);
  };
  for (const b of list) {
    const [cx, cz] = centroid(b.poly);
    const t = tileOf(cx, cz);
    let grp;
    if (b.kind === 'construction') { const s = constructionSite(b); grp = s.grp; updates.push(s.update); }
    else {
      grp = makeBuilding(b);
      const name = DESIGN[b.key] ? null : MODEL_OF[b.key];
      if (!name) { const style = WALL_OF[b.key] || b.style; plain.push({ b, style, designed: !!DESIGN[b.key], floors: floorsOf(b.h), door: doorOf.get(b.key), trim: TRIM[style] || TRIM[b.style] || '#e3dccb', cx, cz }); }
      if (DESIGN[b.key]) designs.push({ b, grp, big: null, fine: null, x0: Math.min(...b.poly.map((p) => p[0])), x1: Math.max(...b.poly.map((p) => p[0])), z0: Math.min(...b.poly.map((p) => p[1])), z1: Math.max(...b.poly.map((p) => p[1])) });
      if (name) waiting.push({ cx, cz, go: () => loadModel(name).then((m) => { if (!m) return; for (const o of grp.children) o.visible = false; grp.add(m); }) });
    }
    grp.name = b.key;   // tapping a building finds its card by this
    group.add(grp);
    t.members.push(grp);
    const roof = b.roof ? roofTone(b) : (WALL_TINT[WALL_OF[b.key]] || WALL_TINT[b.style] || '#d8cfbf');
    t.geos.push(...lodGeo(b, roof));
  }
  const lodMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 });
  for (const t of tiles.values()) {
    if (!t.geos.length) continue;
    t.lod = new THREE.Mesh(mergeGeometries(t.geos), lodMat);
    t.lod.castShadow = false; t.lod.receiveShadow = true;
    t.lod.visible = false;
    lodGroup.add(t.lod);
    t.geos = null;
  }
  // ---- buildings with a design of their own (src/design.js). Their big parts are made when they come near, the thin bars and frames only close by:
  // one piece at a time, the nearest first, so riding stays smooth. Both are thrown away again further off, so a phone never holds the whole campus.
  const CLOSE = isTouch ? 30 : 48; let pause = 0;
  function makePart(d, part) {
    const t0 = performance.now(), k = new Kit(d.b, floorsOf(d.b.h), part); DESIGN[d.b.key].build(k); d[part] = k.done(); d.grp.add(d[part]);
    if (part === 'big') plain2(d, false);
    pause = Math.min(30, (performance.now() - t0) / 4 | 0);   // a slow phone gets a longer rest before the next piece
  }
  // the painted walls make way for the designed ones, and the plain roof too if the design brings its own
  function plain2(d, on) { const all = DESIGN[d.b.key].bare; for (const o of d.grp.children) if (o !== d.big && o !== d.fine && (all || o.userData.part === 'wall')) o.visible = on; }
  function drop(d, part) { d[part].traverse((o) => { if (o.geometry) o.geometry.dispose(); }); d.grp.remove(d[part]); d[part] = null; if (part === 'big') plain2(d, true); }
  // near: full buildings within this many units of the spot the camera looks at (more when zoomed out)
  const NEAR = isTouch ? 100 : 135;   // phones: a little less in full detail
  function setNear(px, pz, range = 1) {
    const R = NEAR * Math.max(1, range);
    let job = null, part = '', best = 1e9;
    for (const d of designs) {
      const far = Math.hypot(Math.max(d.x0 - px, 0, px - d.x1), Math.max(d.z0 - pz, 0, pz - d.z1));   // from its nearest side
      if (d.fine) { d.fine.visible = far < CLOSE; if (far > CLOSE + 60) drop(d, 'fine'); }
      else if (d.big && far > R + 90) drop(d, 'big');
      const want = !d.big ? far < R && 'big' : !d.fine && far < CLOSE + 8 && 'fine', turn = far + (want === 'fine' ? 25 : 0);
      if (want && turn < best) { best = turn; job = d; part = want; }
    }
    if (pause > 0) pause--; else if (job) makePart(job, part);
    // a landmark's detailed model downloads only when you get close to it; until then its simple version stands there
    for (let i = waiting.length - 1; i >= 0; i--) if (Math.hypot(waiting[i].cx - px, waiting[i].cz - pz) < R * 0.8) waiting.splice(i, 1)[0].go();
    for (const t of tiles.values()) {
      const d = Math.max(Math.abs(t.cx - px), Math.abs(t.cz - pz)) - TILE / 2;
      const near = d < R;
      if (near === t.near) continue;
      t.near = near;
      for (const m of t.members) m.visible = near;
      if (t.lod) t.lod.visible = !near;
    }
  }
  return { group, lodGroup, plain, polys: extraColliders, setNear, update: (dt, time) => updates.forEach((u) => u(dt, time)) };
}
