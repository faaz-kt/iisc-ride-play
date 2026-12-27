// IISc Ride: entry point. Sets up the renderer, camera, light, world and cycle, then runs the game loop.
import * as THREE from 'three';
import { buildWorld } from './world.js?v=261227201000';
import { buildKnockables } from './knock.js?v=261227201000';
import { buildFx } from './fx.js?v=261227201000';
import { NIGHT } from './buildings.js?v=261227201000';
import { Cycle } from './cycle.js?v=261227201000';
import { input, readInput, setupTouch, isTouch } from './controls.js?v=261227201000';
import { g, roads, buildings, BOUNDS } from './data.js?v=261227201000';
import { centroid } from './kit.js?v=261227201000';
import { buildMinimap } from './minimap.js?v=261227201000';
import { buildTraffic } from './traffic.js?v=261227201000';
import { buildLife } from './life.js?v=261227201000';
import { buildDayNight } from './daynight.js?v=261227201000';
import { buildSound } from './sound.js?v=261227201000';
import { pointInPoly, nearestOnPoly, audioCtx } from './util.js?v=261227201000';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
window.__codeLoaded = true;   // every module loaded; now the campus is being built

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !isTouch, powerPreference: 'high-performance', preserveDrawingBuffer: false });
let pixelRatio = Math.min(window.devicePixelRatio, isTouch ? 1.25 : 1.5);
renderer.setPixelRatio(pixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog('#eee3cd', 110, 270);

const camera = new THREE.PerspectiveCamera(42, 1, 0.5, 1200);

// light: a warm, fairly low morning sun doing most of the work, and a weaker cool sky light, so
// shadows stay clearly darker and a little blue (the contrast that makes a toy world read well).
// The sun's shadow box follows the cycle (sharp and cheap).
const hemi = new THREE.HemisphereLight('#c4daf2', '#8c7a50', 0.78);
scene.add(hemi);
const sun = new THREE.DirectionalLight('#ffd9a6', 2.65);
sun.castShadow = true;
sun.shadow.mapSize.set(isTouch ? 1024 : 2048, isTouch ? 1024 : 2048);
const SB = 50;
Object.assign(sun.shadow.camera, { left: -SB, right: SB, top: SB, bottom: -SB, near: 1, far: 240 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.04;
scene.add(sun, sun.target);
const SUN_OFFSET = new THREE.Vector3(-58, 58, -16);   // from the left and a little behind the default (south-facing) view, so we see the lit side

// loading bar: each step lets the page paint, so the bar moves while the campus is built
const loadBar = document.getElementById('load-fill'), loadMsg = document.getElementById('intro-status');
function step(msg, p) {
  if (loadMsg && !window.__loadError) loadMsg.textContent = msg;
  if (loadBar) loadBar.style.width = Math.round(p * 100) + '%';
  return new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
}
await step('Laying the roads and putting up the buildings...', 0.3);
const world = buildWorld(scene);
await step('Pumping the tyres...', 0.62);
const cycle = new Cycle(scene);
const effects = buildFx(scene);
const knock = buildKnockables(scene, world.colliders, effects);
await step('Waking up the campus dogs...', 0.72);
const updateLife = buildLife(scene);   // students walking about, campus dogs
const updateTraffic = buildTraffic(scene, cycle);   // campus shuttle buggies and cars on the roads
const updateDayNight = buildDayNight({ scene, renderer, hemi, sun });
const updateSound = buildSound();   // birds, crickets, wind, tyres
// short messages at the top of the screen
const toast = document.createElement('div'); toast.id = 'toast'; document.body.appendChild(toast);
let toastT = 0;


// start on Amra Marg, looking south at the statue and the Main Building's front
const START = (() => { const [x, z] = g(231, 262); return { x, z, h: 0 }; })();
cycle.reset(START.x, START.z, START.h);

// ---- camera: fixed angle like a toy diorama; Q / E (or the view button) turns it ----
let camYaw = Math.PI;          // camera sits north of the cycle, looking south
let camYawTarget = camYaw;
let introT = 1;
let zoom = 0.62;   // a bit closer than before, so the toy cycle reads well (wheel or pinch to zoom)
const camTarget = new THREE.Vector3(START.x, 0, START.z);
const zoomLimits = () => (exploring ? [0.5, 4] : [0.42, 1.8]);
function setZoom(z) { const [a, b] = zoomLimits(); zoom = THREE.MathUtils.clamp(z, a, b); }
addEventListener('wheel', (e) => { setZoom(zoom * (e.deltaY > 0 ? 1.08 : 0.92)); }, { passive: true });
addEventListener('keydown', (e) => {
  if (e.code === 'KeyQ') camYawTarget += Math.PI / 4;
  if (e.code === 'KeyE') camYawTarget -= Math.PI / 4;
  if (e.code === 'KeyB') ringBell();
});

const _look = new THREE.Vector3();
function placeCamera(dt) {
  camYaw += (camYawTarget - camYaw) * Math.min(1, dt * 4);
  const f = cycle.forward;
  const look = exploring ? new THREE.Vector3(flyPoint.x, 0.8, flyPoint.z)
    : new THREE.Vector3(cycle.pos.x + f.x * cycle.v * 0.35, 0.8, cycle.pos.y + f.y * cycle.v * 0.35);
  camTarget.lerp(look, Math.min(1, dt * (exploring ? 8 : 4)));
  const far = Math.max(1, zoom);
  scene.fog.near = 110 * far; scene.fog.far = 270 * far;
  const sb = SB * Math.max(1, zoom * 0.85);
  if (sun.shadow.camera.right !== sb) { Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, far: 240 + sb }); sun.shadow.camera.updateProjectionMatrix(); }
  const portrait = camera.aspect < 1 ? 1.35 : 1;
  if (introT < 1) introT = Math.min(1, introT + dt / 2.2);
  const swoop = 1 + 2.4 * Math.pow(1 - introT, 3);
  const D = 27 * zoom * portrait * swoop, H = 31 * zoom * portrait * swoop * swoop;
  camera.position.set(camTarget.x + Math.sin(camYaw) * D, camTarget.y + H, camTarget.z + Math.cos(camYaw) * D);
  _look.set(camTarget.x - Math.sin(camYaw) * 5, camTarget.y, camTarget.z - Math.cos(camYaw) * 5);
  camera.lookAt(_look);
  sun.position.copy(camTarget).add(SUN_OFFSET);
  sun.target.position.copy(camTarget);
}

// ---- see-through buildings: anything between the camera and the cycle fades out ----
const ray = new THREE.Raycaster();
const fadeCache = new Map();   // original material -> faded copy
let faded = new Set();
function fadedOf(m) {
  if (!fadeCache.has(m)) { const f = m.clone(); f.transparent = true; f.opacity = 0.28; f.depthWrite = false; fadeCache.set(m, f); }
  return fadeCache.get(m);
}
function topPiece(obj) { while (obj.parent && obj.parent !== world.buildingsGroup) obj = obj.parent; return obj; }
function updateOcclusion() {
  const target = exploring ? new THREE.Vector3(flyPoint.x, 1.2, flyPoint.z) : new THREE.Vector3(cycle.pos.x, 1.2, cycle.pos.y);
  const dir = target.clone().sub(camera.position);
  const dist = dir.length();
  ray.set(camera.position, dir.normalize()); ray.far = dist - 1;
  const hits = exploring ? [] : ray.intersectObject(world.buildingsGroup, true); // nothing to see through when hovering
  const now = new Set(hits.map((h) => topPiece(h.object)));
  for (const piece of faded) if (!now.has(piece)) piece.traverse((o) => { if (o.isMesh && o.userData.orig) { o.material = o.userData.orig; delete o.userData.orig; } });
  for (const piece of now) if (!faded.has(piece)) piece.traverse((o) => {
    if (!o.isMesh || o.userData.orig) return;
    o.userData.orig = o.material;
    o.material = Array.isArray(o.material) ? o.material.map(fadedOf) : fadedOf(o.material);
  });
  faded = now;
}

// ---- soft shadows in corners and under eaves (ambient occlusion). Switched off by itself if the
// device can't keep up, so phones stay smooth. ----
let composer = null, aoPass = null;
// off by default because it made the game lag; add #ao to the address to try it
const AO_WANTED = location.hash.includes('ao') && !location.hash.includes('noao');
async function setupAO() {
  try {
    const { GTAOPass } = await import('three/addons/postprocessing/GTAOPass.js');
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    aoPass = new GTAOPass(scene, camera, innerWidth, innerHeight);
    aoPass.output = GTAOPass.OUTPUT.Default;
    aoPass.blendIntensity = 0.85;
    aoPass.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.5, thickness: 2.5, scale: 1.25, samples: isTouch ? 8 : 16 });
    aoPass.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: isTouch ? 8 : 16 });
    composer.addPass(aoPass);
    composer.addPass(new OutputPass());
    resize();
  } catch (e) { console.warn('Ambient occlusion is off:', e); composer = null; }
}
if (AO_WANTED) setupAO();
// watch the frame rate for a few seconds after starting; drop the effect if it is too slow
let fpsFrames = 0, fpsTime = 0;
// Keeps an eye on the frame rate the whole time: if the game gets choppy it first drops the
// shadow effect, then lowers the resolution a step at a time (never below 1).
function checkSpeed(dt) {
  if (!started) return;
  fpsFrames++; fpsTime += dt;
  if (fpsTime < 3) return;
  const fps = fpsFrames / fpsTime;
  fpsFrames = 0; fpsTime = 0;
  window.__fps = Math.round(fps);
  if (fps >= 48) return;
  if (composer) { composer = null; console.info('Ambient occlusion off for speed (' + Math.round(fps) + ' fps)'); return; }
  if (pixelRatio > 1) { pixelRatio = Math.max(1, pixelRatio - 0.25); renderer.setPixelRatio(pixelRatio); resize(); console.info('Resolution lowered to ' + pixelRatio + ' for speed'); }
}

function resize() {
  const w = innerWidth, h = innerHeight;
  renderer.setSize(w, h, false);
  if (composer) composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

// ---- bicycle bell: made with the Web Audio API, no sound file needed ----
let audio = null;
function ringBell() {
  try {
    audio = audioCtx(); if (!audio) return;
    const t = audio.currentTime;
    for (const [delay] of [[0], [0.16]]) {
      for (const [freq, gain] of [[2350, 0.22], [3480, 0.09], [5100, 0.04]]) {
        const o = audio.createOscillator(), gn = audio.createGain();
        o.type = 'sine'; o.frequency.value = freq;
        gn.gain.setValueAtTime(0, t + delay);
        gn.gain.linearRampToValueAtTime(gain, t + delay + 0.005);
        gn.gain.exponentialRampToValueAtTime(0.0001, t + delay + 0.9);
        o.connect(gn).connect(audio.destination);
        o.start(t + delay); o.stop(t + delay + 0.95);
      }
    }
    cycle.ring = 0.35; // little handlebar wiggle, if the cycle uses it
  } catch (e) { /* no sound available */ }
}
document.getElementById('bell').addEventListener('click', ringBell);

// ---- touch buttons + start screen ----
setupTouch();
if (isTouch) {
  const view = document.createElement('button');
  view.id = 'view'; view.textContent = '↻'; view.setAttribute('aria-label', 'Turn the view');
  view.addEventListener('click', () => { camYawTarget += Math.PI / 2; });
  document.body.appendChild(view);
}

let started = false;
const intro = document.getElementById('intro');
const startBtn = document.getElementById('start');
function start() {
  if (started || !window.__iiscRideReady) return;
  started = true;
  introT = 0;   // the camera swoops down from high above onto the cycle
  intro.classList.add('gone');
  setTimeout(() => intro.remove(), 450);
}
startBtn.addEventListener('click', start);
addEventListener('keydown', (e) => { if (!started && (e.code === 'Enter' || e.code === 'Space')) start(); });

// ---- J jumps the cycle to the next landmark (handy for a quick look round) ----
const JUMPS = ['Main Building', 'OPB', 'Library', 'Nesara', 'Kabini', 'UG office', 'New UG complex site', 'Girls hostel',
  'Mess C, D', 'Sarvam Complex', 'bldg -51,184', 'x8', 'Student Council Office',
  'Division of Biological Sciences', 'A V Rama Rao Auditorium', 'Department of Physics', 'Department of Aerospace Engineering', 'Centre for Nano Science and Engineering',
  'Inorganic and Physical Chemistry', 'Supercomputer Education and Research Centre', 'Computer Science and Automation', 'Mechanical Engineering',
  'Department of Electrical Communication Engineering', 'Janata Bazaar', 'Centenary Visitors House'].map((key) => {
  const b = buildings.find((bb) => bb.key === key);
  if (!b) return null;
  const [cx, cz] = centroid(b.poly);
  let best = null, bd = Infinity;
  for (const r of roads) {
    if (r.kind === 'foot' || r.kind === 'highway') continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((cx - ax) * dx + (cz - az) * dz) / L2));
      const qx = ax + t * dx, qz = az + t * dz, d = Math.hypot(cx - qx, cz - qz);
      if (d < bd) { bd = d; best = [qx, qz, Math.atan2(cx - qx, cz - qz)]; }
    }
  }
  return best;
}).filter(Boolean);
let jumpI = -1;
addEventListener('keydown', (e) => {
  if (e.code !== 'KeyJ' || !started) return;
  jumpI = (jumpI + 1) % JUMPS.length;
  const [x, z, h] = JUMPS[jumpI];
  if (exploring) flyPoint.set(x, 0, z); else cycle.reset(x, z, h);
});

// ---- Explore mode: hover over the map without the cycle ----
// Arrows / WASD or the on-screen pad move the view, drag to pan, pinch or mouse wheel to zoom,
// Q / E (or two fingers twisting) to turn. M or the map button switches between riding and exploring.
// Going back to riding puts the cycle on the nearest road to where you were looking.
let exploring = false;
const flyPoint = new THREE.Vector3();
const modeBtn = document.getElementById('mode');
const pad = document.getElementById('pad');
const padState = { x: 0, y: 0, zoom: 0, turn: 0 };
function nearestRoadSpot(x, z) {
  let best = [x, z, 0], bd = Infinity;
  for (const r of roads) {
    if (r.kind === 'foot' || r.kind === 'highway') continue;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L2));
      const qx = ax + t * dx, qz = az + t * dz, d = Math.hypot(x - qx, z - qz);
      if (d < bd) { bd = d; best = [qx, qz, Math.atan2(dx, dz)]; }
    }
  }
  return best;
}
function setExplore(on) {
  if (on === exploring) return;
  start();
  if (on) {
    if (touring) setTour(false);
    flyPoint.set(cycle.pos.x, 0, cycle.pos.y);
    setZoom(Math.max(zoom, 1.4));
  } else {
    const [x, z, h] = nearestRoadSpot(flyPoint.x, flyPoint.z);
    cycle.reset(x, z, h);
    exploring = false; setZoom(zoom);
  }
  exploring = on;
  document.body.classList.toggle('exploring', on);
  modeBtn.textContent = on ? '🚲 Ride' : '🗺️ Explore';
  modeBtn.setAttribute('aria-label', on ? 'Go back to riding' : 'Explore the map from above');
  pad.classList.toggle('hidden', !on);
}
modeBtn.addEventListener('click', () => setExplore(!exploring));

// ---- mini-map in the corner; tap it (or N) for the full map, then tap a place to ride or hover there ----
await step('Drawing the map...', 0.84);
const minimap = buildMinimap(
  () => ({ x: exploring ? flyPoint.x : cycle.pos.x, z: exploring ? flyPoint.z : cycle.pos.y, yaw: camYaw, heading: cycle.h, exploring }),
  (x, z, how) => {
    start();
    if (touring) setTour(false);
    if (how === 'hover') { setExplore(true); flyPoint.set(x, 0, z); }
    else if (exploring) { flyPoint.set(x, 0, z); setExplore(false); }
    else { const [rx, rz, h] = nearestRoadSpot(x, z); cycle.reset(rx, rz, h); }
  });
addEventListener('keydown', (e) => {
  if (e.code === 'KeyM') setExplore(!exploring);
  if (exploring && (e.code === 'Equal' || e.code === 'NumpadAdd')) setZoom(zoom * 0.85);
  if (exploring && (e.code === 'Minus' || e.code === 'NumpadSubtract')) setZoom(zoom * 1.15);
});
// on-screen pad: hold a button to keep moving
pad.querySelectorAll('button').forEach((b) => {
  const [k, v] = b.dataset.act.split(':');
  const on = (e) => { padState[k] = +v; e.preventDefault(); };
  const off = () => { padState[k] = 0; };
  b.addEventListener('pointerdown', on);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((ev) => b.addEventListener(ev, off));
});
// drag to pan, pinch to zoom, twist to turn (on the 3D view itself)
const pointers = new Map();
let pinch = null;
canvas.addEventListener('pointerdown', (e) => {
  if (!exploring) return;
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  canvas.setPointerCapture(e.pointerId);
  pinch = null;
});
canvas.addEventListener('pointermove', (e) => {
  if (!exploring || !pointers.has(e.pointerId)) return;
  const prev = pointers.get(e.pointerId);
  const cur = { x: e.clientX, y: e.clientY };
  if (pointers.size === 1) {
    // world units per screen pixel at the point we are looking at
    const dist = camera.position.distanceTo(camTarget);
    const wpp = (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / innerHeight;
    const dx = cur.x - prev.x, dy = cur.y - prev.y;
    const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
    flyPoint.x -= (rx * dx - fx * dy * 1.35) * wpp;
    flyPoint.z -= (rz * dx - fz * dy * 1.35) * wpp;
  }
  pointers.set(e.pointerId, cur);
  if (pointers.size === 2) {
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y), ang = Math.atan2(b.y - a.y, b.x - a.x);
    if (pinch) {
      setZoom(zoom * (pinch.d / d));
      let da = ang - pinch.ang; da = Math.atan2(Math.sin(da), Math.cos(da));
      camYaw += da; camYawTarget = camYaw;
    }
    pinch = { d, ang };
  }
});
const lift = (e) => { pointers.delete(e.pointerId); pinch = null; };
canvas.addEventListener('pointerup', lift);
canvas.addEventListener('pointercancel', lift);
function moveExplore(dt, inp) {
  // keyboard: forward/back and left/right; pad: same directions
  const fwd = inp.throttle + padState.y;
  const side = -inp.steer + padState.x;
  const speed = 32 * zoom;
  const fx = -Math.sin(camYaw), fz = -Math.cos(camYaw), rx = Math.cos(camYaw), rz = -Math.sin(camYaw);
  flyPoint.x += (fx * fwd + rx * side) * speed * dt;
  flyPoint.z += (fz * fwd + rz * side) * speed * dt;
  if (padState.zoom) setZoom(zoom * (1 + padState.zoom * dt * 1.2));
  if (padState.turn) { camYaw += padState.turn * dt * 1.4; camYawTarget = camYaw; }
  // stay over the campus
  flyPoint.x = THREE.MathUtils.clamp(flyPoint.x, BOUNDS[0] - 10, BOUNDS[2] + 10);
  flyPoint.z = THREE.MathUtils.clamp(flyPoint.z, BOUNDS[1] - 10, BOUNDS[3] + 10);
}

// ---- "you are at" pill in the corner ----
const nearEl = document.getElementById('near');
let nearShown = null;
// One-line facts shown under a landmark's name when you ride up to it (checked against IISc's own
// history pages, IISc Connect articles and Wikipedia, Dec 2026).
const FACTS = {
  'Department of Electronic Systems Engineering': 'Started in 1974 as the Centre for Electronics Design and Technology (CEDT), renamed DESE in 2012.',
  'Chemical Engineering': 'Chemical engineering began here in 1940-41 as a course for chemistry students and became its own department in 1947.',
  'Chemical Sciences Building': 'The newest home of IISc chemistry, the Institute\'s oldest subject. The A V Rama Rao Auditorium is inside.',
  'Main Building (Faculty Hall and Tower)': 'Silver-grey granite and red tiles, designed by C. F. Stevens of Bombay. Building began in 1908.',
  'Old Physics Building (OPB)': 'Built about 1911, first home of Electro-technology, later Physics. Now UG lecture halls and labs.',
  'JRD Tata Memorial Library': 'The library began in 1911 inside the Main Building and moved here in 1965. Renamed after JRD Tata in 1995.',
  'E Block': 'The oldest hostel still standing on campus.',
  'Kabini Canteen': 'Canteen joined onto E Block, its door facing the E Block entrance. Red tiles, bunting.',
  'Office of the UG Programme': 'Where the undergraduate programme lives. The UG labs are across the steps.',
  'UG Labs (1st and 2nd year)': 'First and second year undergraduate labs.',
  'Nesara': 'Food spot on Mandhara Marg, scooters always parked out front.',
  'Sarvam Complex': 'Food court with juice, snacks and little shops built onto its walls.',
  "Students' Council": 'Small granite cottage with a red tiled roof.',
  'New UG Complex (being built)': 'Building site: blue sheet fence all round, cranes working inside.',
  // departments (from the campus tour videos and web research; reference/web_research_looks.md)
  'Department of Aerospace Engineering': 'Its roofs are shaped like an aircraft\'s swept wings. Old aircraft are kept on show nearby.',
  'Division of Biological Sciences': 'Home of Biochemistry, Microbiology & Cell Biology, MRDG and others. A big glass front.',
  'Department of Physics': 'In the Physical Sciences building, opposite the Chemical Sciences building.',
  'Centre for Nano Science and Engineering': 'CeNSE: bold mustard and red-orange walls, fabric canopies over the walk.',
  'Supercomputer Education and Research Centre': 'SERC, with Computational & Data Sciences next door.',
  'Computer Science and Automation': 'CSA: an old cream-and-green building in a mango grove.',
  'Centre for Product Design and Manufacturing (CPDM)': 'A 1940s stone building with a tiled roof.',
  'Janata Bazaar': 'The campus shopping centre.',
};
function showNear(name) {
  if (name === nearShown) return;
  nearShown = name;
  nearEl.textContent = name || '';
  if (name && FACTS[name]) { const sm = document.createElement('small'); sm.textContent = FACTS[name]; nearEl.appendChild(sm); }
  nearEl.classList.toggle('hidden', !name);
}

// ---- demo mode: open the page with #demo and the cycle rides round the campus by itself ----
// It plans a path along the real roads (shortest route between landmarks), which also checks that
// every road is actually rideable.
const demo = location.hash === '#demo';
function planRoute() {
  const nodes = [], key = new Map(), adj = [];
  // points too close to a tree, lamp, prop or building are left out, so the route goes round them
  const col = world.colliders;
  const blocked = (x, z) => col.circles.some((c) => Math.abs(c.x - x) < 3 && Math.abs(c.z - z) < 3 && Math.hypot(c.x - x, c.z - z) < c.r + 1.1)
    || col.polys.some((p) => x > p.minX - 1.2 && x < p.maxX + 1.2 && z > p.minZ - 1.2 && z < p.maxZ + 1.2 && (pointInPoly(x, z, p.poly) || nearestOnPoly(x, z, p.poly)[2] < 1.1));
  const node = (x, z) => {
    if (blocked(x, z)) return null;
    const k = Math.round(x / 1.2) + ',' + Math.round(z / 1.2);
    if (key.has(k)) return key.get(k);
    const i = nodes.length; nodes.push([x, z]); adj.push([]); key.set(k, i); return i;
  };
  const link = (a, b, cost) => { if (a === b) return; const d = Math.hypot(nodes[a][0] - nodes[b][0], nodes[a][1] - nodes[b][1]) * cost; adj[a].push([b, d]); adj[b].push([a, d]); };
  for (const r of roads) {
    if (r.kind === 'highway') continue;
    const cost = r.kind === 'foot' ? 2.5 : 1; // prefer proper roads
    let prev = null;
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 2));
      for (let k = i === 0 ? 0 : 1; k <= n; k++) {
        const cur = node(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n);
        if (prev !== null && cur !== null) link(prev, cur, cost);
        prev = cur;
      }
    }
  }
  // keep to the part of the road network that the start point is connected to
  const reach = new Uint8Array(nodes.length);
  let s0 = 0, sd = Infinity;
  nodes.forEach(([nx, nz], i) => { const d = Math.hypot(nx - START.x, nz - START.z); if (d < sd && adj[i].length) { sd = d; s0 = i; } });
  const stack = [s0]; reach[s0] = 1;
  while (stack.length) for (const [v] of adj[stack.pop()]) if (!reach[v]) { reach[v] = 1; stack.push(v); }
  const nearestNode = (x, z) => { let bi = s0, bd = Infinity; nodes.forEach(([nx, nz], i) => { const d = Math.hypot(nx - x, nz - z); if (d < bd && reach[i]) { bd = d; bi = i; } }); return bi; };
  function path(a, b) {
    const dist = new Float64Array(nodes.length).fill(Infinity), from = new Int32Array(nodes.length).fill(-1), done = new Uint8Array(nodes.length);
    dist[a] = 0; const open = [a];
    while (open.length) {
      let bi = 0; for (let i = 1; i < open.length; i++) if (dist[open[i]] < dist[open[bi]]) bi = i;
      const u = open.splice(bi, 1)[0]; if (done[u]) continue; done[u] = 1; if (u === b) break;
      for (const [v, w] of adj[u]) if (dist[u] + w < dist[v]) { dist[v] = dist[u] + w; from[v] = u; open.push(v); }
    }
    const out = []; for (let u = b; u !== -1; u = from[u]) out.push(nodes[u]);
    return out.reverse();
  }
  const stops = ['Main Building', 'OPB', 'Library', 'Nesara', 'Kabini', 'UG office', 'UG labs', 'New UG complex site', 'Mess C, D', 'Girls hostel', 'Sarvam Complex', 'bldg -51,184', 'x8', 'Student Council Office', 'Supercomputer Education and Research Centre', 'Inorganic and Physical Chemistry', 'Department of Physics', 'Division of Biological Sciences', 'Department of Aerospace Engineering', 'Main Building'];
  const pts = [[START.x, START.z], ...stops.map((k) => centroid(buildings.find((b) => b.key === k).poly))];
  let route = [];
  for (let i = 0; i < pts.length - 1; i++) route = route.concat(path(nearestNode(...pts[i]), nearestNode(...pts[i + 1])));
  return route.filter((p, i) => i % 2 === 0);
}
let ROUTE = [], wp = 0, stuckT = 0, stuckCount = 0, backT = 0;
function autopilot(inp, dt) {
  if (backT > 0) { backT -= dt; inp.throttle = -1; inp.steer = 0.6; inp.stickActive = false; inp.brake = false; return; }
  const target = ROUTE[wp % ROUTE.length];
  const dx = target[0] - cycle.pos.x, dz = target[1] - cycle.pos.y;
  inp.brake = false;
  if (Math.hypot(dx, dz) < 1.6) wp++;
  const want = Math.atan2(dx, dz);
  const diff = Math.atan2(Math.sin(want - cycle.h), Math.cos(want - cycle.h));
  inp.stickActive = false;
  inp.steer = Math.max(-1, Math.min(1, diff * 2.5));
  // slow down for bends: look a few points ahead too
  const ahead = ROUTE[(wp + 3) % ROUTE.length];
  const want2 = Math.atan2(ahead[0] - cycle.pos.x, ahead[1] - cycle.pos.y);
  const bend = Math.max(Math.abs(diff), Math.abs(Math.atan2(Math.sin(want2 - cycle.h), Math.cos(want2 - cycle.h))));
  inp.throttle = bend > 0.9 ? 0.25 : bend > 0.45 ? 0.5 : 0.85;
  inp.brake = bend > 0.6 && cycle.v > 6;
  if (Math.abs(cycle.v) < 0.6) { stuckT += dt; if (stuckT > 1.5) { stuckT = 0; stuckCount++; wp += 2; backT = 0.7; window.__stuckAt = (window.__stuckAt || []).concat([[Math.round(cycle.pos.x / 0.5), Math.round(cycle.pos.y / 0.5 + 390)]]); } } else stuckT = 0;
  window.__demo = { wp, of: ROUTE.length, pos: [+cycle.pos.x.toFixed(1), +cycle.pos.y.toFixed(1)], stuck: stuckCount, near: nearShown };
  dbg.textContent = `demo ${wp}/${ROUTE.length}  real (${(cycle.pos.x / 0.5).toFixed(0)}, ${(cycle.pos.y / 0.5 + 390).toFixed(0)})  v ${cycle.v.toFixed(1)}  stuck ${stuckCount} ${(window.__stuckAt || []).slice(-2).join(' ')}  near: ${nearShown || '-'}`;
}
const tourColliders = { polys: world.colliders.polys, circles: [] };
const dbg = document.createElement('div');
dbg.style.cssText = 'position:fixed;left:14px;top:96px;z-index:9;background:#23323d;color:#fff;font:12px monospace;padding:4px 8px;border-radius:6px;display:none';
document.body.appendChild(dbg);
// T starts (or stops) the same self-riding tour at any time
let touring = false;
function setTour(on) {
  if (on && exploring) setExplore(false);
  touring = on;
  if (on && !ROUTE.length) ROUTE = planRoute();
  dbg.style.display = on ? 'block' : 'none';
  if (on) start();
}
addEventListener('keydown', (e) => { if (e.code === 'KeyT') setTour(!touring); });
if (demo) setTimeout(() => setTour(true), 300);

// ---- photo mode: P or the camera button hides every button and label; S (or the shutter) saves a picture ----
let photo = false, snapWanted = false;
const camBtn = document.createElement('button'); camBtn.id = 'photo'; camBtn.textContent = '📷'; camBtn.setAttribute('aria-label', 'Photo mode');
const shutter = document.createElement('button'); shutter.id = 'shutter'; shutter.setAttribute('aria-label', 'Save a picture');
const exitPhoto = document.createElement('button'); exitPhoto.id = 'photo-exit'; exitPhoto.textContent = '✕'; exitPhoto.setAttribute('aria-label', 'Leave photo mode');
document.body.append(camBtn, shutter, exitPhoto);
function setPhoto(on) { photo = on; start(); document.body.classList.toggle('photo', on); }
camBtn.addEventListener('click', () => setPhoto(true));
exitPhoto.addEventListener('click', () => setPhoto(false));
shutter.addEventListener('click', () => { snapWanted = true; });
addEventListener('keydown', (e) => {
  if (e.code === 'KeyP') setPhoto(!photo);
  else if (photo && e.code === 'KeyS' && !e.repeat) snapWanted = true;
  else if (photo && e.code === 'Escape') setPhoto(false);
});
function saveSnap() {   // right after a frame is drawn, the canvas still holds it
  canvas.toBlob((b) => {
    if (!b) return;
    const a = document.createElement('a'); a.href = URL.createObjectURL(b);
    a.download = 'IISc-Ride-' + new Date().toISOString().slice(0, 16).replace(/[:T]/g, '-') + '.png';
    a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 180);
  }, 'image/png');
}

// ---- game loop ----
const clock = new THREE.Clock();
let dustT = 0;
// The frame loop never stops: the next frame is booked first, and an error in one frame is caught,
// recorded and skipped. (Before, any error stopped the loop for good and the screen froze.)
const errLog = (() => { try { return JSON.parse(localStorage.getItem('iiscride-errors') || '[]'); } catch (e) { return []; } })();
let errCount = 0;
function frame() {
  requestAnimationFrame(frame);
  try { frameInner(); }
  catch (e) {
    errCount++;
    if (errCount <= 3) {
      console.error(e);
      errLog.push({ t: new Date().toISOString(), msg: String(e && e.message || e), at: String(e && e.stack || '').split('\n').slice(0, 3).join(' | ') });
      try { localStorage.setItem('iiscride-errors', JSON.stringify(errLog.slice(-10))); } catch (e2) { /* storage full or off */ }
    }
    // a bad position (NaN) would break every frame after it: put the cycle back on the road
    if (!Number.isFinite(cycle.pos.x) || !Number.isFinite(cycle.pos.y)) cycle.reset(START.x, START.z, START.h);
  }
}
window.__iiscErrors = errLog;
// ?errors in the address shows the last recorded errors (handy for a screenshot from a phone)
if (/[?&]errors/.test(location.search)) {
  const box = document.createElement('pre');
  box.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;max-height:45%;overflow:auto;z-index:30;background:#fff;color:#222;font:12px monospace;padding:10px;border-radius:10px;white-space:pre-wrap';
  box.textContent = errLog.length ? errLog.map((x) => `${x.t}  ${x.msg}\n   ${x.at}`).join('\n\n') : 'No errors recorded.';
  document.body.appendChild(box);
}
// phones can drop the 3D graphics when memory runs short; reload instead of sitting frozen
canvas.addEventListener('webglcontextlost', (e) => {
  e.preventDefault();
  toast.textContent = 'Graphics hiccup, reloading...'; toast.classList.add('on'); toastT = 99;
  setTimeout(() => location.reload(), 2500);
});
function frameInner() {
  const dt = Math.min(clock.getDelta(), 1 / 20);
  const time = clock.elapsedTime;
  const inp = readInput();
  if (inp.resetPressed) { inp.resetPressed = false; cycle.reset(START.x, START.z, START.h); }
  if (touring && started) autopilot(inp, dt);
  if (exploring) { moveExplore(dt, inp); cycle.sync(); }
  // on the self-riding tour the cycle slips past tree trunks instead of bumping into them
  else if (started) cycle.update(dt, inp, touring ? tourColliders : world.colliders, camYaw);
  else cycle.sync();
  if (started) knock.update(dt, cycle);
  // dust from the back wheel when braking hard or skidding round a sharp turn
  if (started && !exploring) {
    dustT -= dt;
    const skid = Math.abs(cycle.v) > 5 && (inp.brake || Math.abs(cycle.turn) > 1.6);
    if (skid && dustT <= 0) { dustT = 0.06; const f = cycle.forward; effects.puff(cycle.pos.x - f.x * 0.45, 0.1, cycle.pos.y - f.y * 0.45, 1, 0.4); }
  }
  effects.update(dt);
  placeCamera(dt);
  minimap.update(dt);
  updateDayNight(dt); cycle.setDaylight(1 - NIGHT.k);
  updateSound(dt, exploring ? 0 : cycle.v, time);
  if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('on');
  { const lx = exploring ? flyPoint.x : cycle.pos.x, lz = exploring ? flyPoint.z : cycle.pos.y; const spread = exploring ? Math.max(1, zoom / 0.9) : 1; updateLife(dt, time, lx, lz, exploring, spread); updateTraffic(started ? dt : 0, lx, lz, exploring, spread); }   // people, dogs and vehicles only in explore mode (the map view)
  const fx = exploring ? flyPoint.x : cycle.pos.x, fz = exploring ? flyPoint.z : cycle.pos.y;
  showNear(world.update(dt, time, fx, fz, camera.position, exploring ? Math.max(1, zoom * 0.8) : 1));
  updateOcclusion();
  if (composer) composer.render(dt); else renderer.render(scene, camera);
  if (snapWanted) { snapWanted = false; saveSnap(); }
  checkSpeed(dt);
}
// snap the camera into place before the first frame
for (let i = 0; i < 30; i++) placeCamera(0.1);
await step('Painting...', 0.95);
try { renderer.compile(scene, camera); } catch (e) { /* first frame will compile instead */ }
frame();
step('Ready when you are.', 1);
startBtn.disabled = false;
window.__iiscRideReady = true;

// handy for debugging in the browser console
window.__iiscRide = { THREE, scene, camera, cycle, world, input, renderer, knock, ao: () => !!composer };
