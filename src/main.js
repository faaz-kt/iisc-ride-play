// IISc Ride: entry point. Sets up the renderer, camera, light, world and cycle, then runs the game loop.
import './waylook.js?v=270102215313';   // the real widths of the roads, before anything uses them
import * as THREE from 'three';
import { buildWorld, SUN_OFFSET } from './world.js?v=270102215313';
import { buildKnockables } from './knock.js?v=270102215313';
import { buildFx } from './fx.js?v=270102215313';
import { LEAF } from './foliage.js?v=270102215313';
import { NIGHT } from './buildings.js?v=270102215313';
import { Cycle } from './cycle.js?v=270102215313';
import { Bird } from './bird.js?v=270102215313';
import { input, look, readInput, setupTouch, isTouch } from './controls.js?v=270102215313';
import { g, roads, buildings, points, BOUNDS } from './data.js?v=270102215313';
import { trees } from './art.js?v=270102215313';
import { doorOf } from './doors.js?v=270102215313';
import { buildCard, ALL } from './cards.js?v=270102215313';
import { PLACES } from './places.js?v=270102215313';
import { centroid } from './kit.js?v=270102215313';
import { buildMinimap } from './minimap.js?v=270102215313';
import { buildTraffic } from './traffic.js?v=270102215313';
import { buildLife } from './life.js?v=270102215313';
import { buildDayNight } from './daynight.js?v=270102215313';
import { buildSound } from './sound.js?v=270102215313';
import { pointInPoly, nearestOnPoly, audioCtx } from './util.js?v=270102215313';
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
// Our own colour curve instead of the film-like one, which turned every shadow black: colours stay the colours
// they were painted (toy-like), bright spots roll off softly, shadows lean a little blue and lights a little warm.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `
vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure * 1.08;
  float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
  color = max( mix( vec3( l ), color, 1.14 ), 0.0 );
  color *= mix( vec3( 0.93, 0.98, 1.12 ), vec3( 1.035, 1.0, 0.95 ), smoothstep( 0.02, 0.5, l ) );
  float peak = max( color.r, max( color.g, color.b ) );
  const float s = 0.72;
  if ( peak > s ) { float d = 1.0 - s, np = 1.0 - d * d / ( peak + d - s ); color *= np / peak; color = mix( vec3( np ), color, 1.0 / ( 0.16 * ( peak - np ) + 1.0 ) ); }
  return saturate( color );
}`);
renderer.toneMapping = THREE.CustomToneMapping;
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
let introT = 0;   // 0: the opening postcard of the Main Building, 1: riding (the camera glides from one to the other)
let zoom = 0.48;   // a bit closer than before, so the toy cycle reads well (wheel or pinch to zoom)
const camTarget = new THREE.Vector3(START.x, 0, START.z);
const zoomLimits = () => (exploring ? [0.5, 4] : view === 'toy' ? [0.2, 1.8] : [0.3, 1.6]);
function setZoom(z) { const [a, b] = zoomLimits(); zoom = THREE.MathUtils.clamp(z, a, b); }
addEventListener('wheel', (e) => { setZoom(zoom * (e.deltaY > 0 ? 1.08 : 0.92)); }, { passive: true });
addEventListener('keydown', (e) => {
  if (e.code === 'KeyQ') { camYawTarget += Math.PI / 4; if (lowView()) { camYaw = camYawTarget; lookIdle = 0; } }
  if (e.code === 'KeyE') { camYawTarget -= Math.PI / 4; if (lowView()) { camYaw = camYawTarget; lookIdle = 0; } }
  if (e.code === 'KeyB') ringBell();
  if (e.repeat) return;
  if (e.code === 'KeyV') nextView();
});

// ---- views. Toy: the diorama from above (the default). Follow: right behind the cycle. Eyes: from the rider's
// head. Kite: you leave the cycle and fly over the campus as a bird. V or the View button changes it;
// the kite is a secret: tap the bird that circles the tower.
// In every one of them, dragging on the right side of the screen (or with the right mouse button) looks around.
const TOY_PITCH = 0.36;
const VIEWS = {
  toy: { name: 'Toy view', pitch: TOY_PITCH, lo: 0.1, hi: 1.5 },
  follow: { name: 'Behind the cycle', pitch: 0.3, lo: 0.04, hi: 1.3 },
  eyes: { name: "Rider's eyes", pitch: 0.14, lo: -0.6, hi: 0.9 },
  bird: { name: 'Flying as a brahminy kite', pitch: 0.34, lo: -0.15, hi: 1.35 },
};
let view = 'toy', camPitch = TOY_PITCH, lookIdle = 9, lastRide = 'toy';
const bird = new Bird(scene);
const flying = () => view === 'bird' && !exploring;
const lowView = () => view !== 'toy' && !exploring;
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
// the spot everything is centred on: the cycle, the kite, or where the map view is looking
const focus = () => (exploring ? [flyPoint.x, flyPoint.z] : flying() ? [bird.pos.x, bird.pos.z] : [cycle.pos.x, cycle.pos.y]);
function setView(v, say = true) {
  if (v === view) return;
  start();
  if (exploring) setExplore(false);
  if (touring && v === 'bird') setTour(false);
  const was = view;
  if (v === 'bird') { lastRide = was; bird.enter(bird.pos.x, bird.pos.z, bird.h, bird.pos.y); }   // from where the kite is now
  else if (was === 'bird') { const [x, z, h] = nearestRoadSpot(bird.pos.x, bird.pos.z); cycle.reset(x, z, h); bird.leave(); camTarget.set(x, 1, z); }
  view = v; lookIdle = 9; camPitch = VIEWS[v].pitch;
  if (v === 'toy') camYawTarget = camYaw = Math.round(camYaw / (Math.PI / 4)) * (Math.PI / 4);
  else camYaw = camYawTarget = (v === 'bird' ? bird.h : cycle.h) + Math.PI;
  input.car = v === 'follow' || v === 'eyes';
  camera.near = v === 'eyes' ? 0.12 : v === 'toy' ? 0.5 : 0.25; camera.fov = v === 'eyes' ? 62 : v === 'toy' ? 42 : 52; camera.updateProjectionMatrix();
  document.body.classList.toggle('flying', v === 'bird');
  if (say) showToast(VIEWS[v].name);
}
const nextView = () => setView({ toy: 'follow', follow: 'eyes', eyes: 'toy', bird: lastRide }[view]);   // from the kite: back to the cycle

const _look = new THREE.Vector3(), _aim = new THREE.Vector3(), _card = new THREE.PerspectiveCamera();
let camDist = 0;
const _wide = new THREE.PerspectiveCamera(); let arriveT = 1;   // 1: not arriving anywhere
// that wide picture: the view the rider will have, from higher up and further back, so the front of the building is always in it
function widePicture(p, x, z) {
  const k = camera.aspect < 1 ? 1.35 : 1, r = p.b ? Math.max(...p.b.poly.map((q) => Math.hypot(q[0] - p.x, q[1] - p.z))) : 6, back = THREE.MathUtils.clamp(20 + r * 0.45, 24, 36) * k;
  _wide.position.set(x + Math.sin(camYaw) * back, back * 0.56, z + Math.cos(camYaw) * back); _wide.up.set(0, 1, 0);
  _wide.lookAt(x + (p.x - x) * 0.4, 2.5, z + (p.z - z) * 0.4); arriveT = -0.3;   // below 0: hold the picture a moment
}
// toy view: the turn of the camera (in eighths of a circle) that looks the same way as the rider with no building in between
function clearYaw(x, z, h) {
  const D = 41.1 * zoom * (camera.aspect < 1 ? 1.35 : 1), up = Math.sin(TOY_PITCH) * D, out = Math.cos(TOY_PITCH) * D, straight = Math.round((h + Math.PI) / (Math.PI / 4)) * (Math.PI / 4);
  let best = straight, least = Infinity;
  for (const k of [0, 1, -1, 2, -2]) {
    const yaw = straight + k * Math.PI / 4; let bad = Math.abs(k) * 0.9;
    for (let s = 0.15; s <= 1.01; s += 0.12) { const px = x + Math.sin(yaw) * out * s, pz = z + Math.cos(yaw) * out * s; if (buildings.some((b) => b.h + 1 > 0.8 + up * s && Math.abs(b.poly[0][0] - px) < 90 && Math.abs(b.poly[0][1] - pz) < 90 && pointInPoly(px, pz, b.poly))) bad += 1; }
    if (bad < least) { least = bad; best = yaw; }
  }
  return best;
}
function placeCamera(dt) {
  const V = exploring ? VIEWS.toy : VIEWS[view];
  // looking around by dragging
  lookIdle = look.active ? 0 : lookIdle + dt;
  if (look.dx || look.dy || look.zoom !== 1) {
    const k = Math.min(0.009, 3.2 / Math.min(innerWidth, 900));
    camYaw -= look.dx * k; camYawTarget = camYaw; camPitch += look.dy * k * 0.8;
    if (look.zoom !== 1) setZoom(zoom * look.zoom);
    look.dx = look.dy = 0; look.zoom = 1;
  }
  camPitch = THREE.MathUtils.clamp(camPitch, V.lo, V.hi);
  if (lowView()) {
    // the camera swings back behind the cycle (or kite) a moment after you stop looking around
    const speed = flying() ? 9 : Math.abs(cycle.v);
    const ease = THREE.MathUtils.clamp((lookIdle - 1.1) * 1.2, 0, 1) * Math.min(1, speed / 1.5);
    const behind = (flying() ? bird.h : cycle.h) + Math.PI;
    camYaw += wrap(behind - camYaw) * Math.min(1, dt * (view === 'eyes' ? 9 : 3.4) * ease);
    camPitch += (V.pitch - camPitch) * Math.min(1, dt * 1.6 * ease);
    camYawTarget = camYaw;
  } else camYaw += (camYawTarget - camYaw) * Math.min(1, dt * 4);

  const f = cycle.forward, zk = zoom / 0.62;
  let D;
  if (exploring) { _aim.set(flyPoint.x, 0.8, flyPoint.z); D = 41.1 * zoom; }
  else if (view === 'toy') { _aim.set(cycle.pos.x + f.x * cycle.v * 0.35, 0.8, cycle.pos.y + f.y * cycle.v * 0.35); D = 41.1 * zoom; }
  else if (view === 'follow') { _aim.set(cycle.pos.x + f.x * 0.6, 1.25 + cycle.hop, cycle.pos.y + f.y * 0.6); D = 6.2 * zk; }
  else if (view === 'eyes') { _aim.set(cycle.pos.x + f.x * 0.2, 1.47 + cycle.body.position.y, cycle.pos.y + f.y * 0.2); D = 0; }
  else { _aim.set(bird.pos.x, bird.pos.y + 0.5, bird.pos.z); D = 7.5 * zk; }
  const stiff = exploring ? 8 : view === 'toy' ? 4 : view === 'follow' ? 14 : 60;
  camTarget.lerp(_aim, Math.min(1, dt * stiff));

  const portrait = camera.aspect < 1 ? (lowView() ? 1.2 : 1.35) : 1;
  if (started && introT < 1) introT = Math.min(1, introT + dt / 2.8);
  D *= portrait; camDist = D;
  const pitch = Math.min(1.52, camPitch), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const sx = Math.sin(camYaw), sz = Math.cos(camYaw);
  if (view === 'eyes' && !exploring) {
    camera.position.copy(camTarget);
    _look.set(camTarget.x - sx * cp, camTarget.y - sp, camTarget.z - sz * cp);
    camera.up.set(0, 1, 0); camera.lookAt(_look); camera.rotateZ(-cycle.lean * 0.5);
  } else {
    camera.position.set(camTarget.x + sx * cp * D, Math.max(0.35, camTarget.y + sp * D), camTarget.z + sz * cp * D);
    // looks a little ahead of the cycle, so there is more to see in front than behind
    const ahead = lowView() ? 1.2 : 5 * Math.min(1, D / 25);
    const lift = view === 'toy' && !exploring ? 3 * cp * Math.min(1, D / 20) : 0;   // rider in the lower third, buildings and sky above
    _look.set(camTarget.x - sx * ahead, camTarget.y + lift, camTarget.z - sz * ahead);
    camera.lookAt(_look);
    if (flying()) camera.rotateZ(bird.bank * 0.1);
  }
  // the opening picture: the whole Main Building and its tower, the memorial, and the rider waiting on Amra Marg
  const card = introT < 1 ? 1 - introT * introT * (3 - 2 * introT) : 0;
  if (card > 0) {
    const tall = camera.aspect < 1;
    _card.position.set(tall ? 113 : 104.5, tall ? 5.5 : 6.4, tall ? -94 : -91); _card.up.set(0, 1, 0); _card.lookAt(tall ? 116.5 : 116.4, tall ? 11.5 : 9.4, -28);
    camera.position.lerp(_card.position, card); camera.quaternion.slerp(_card.quaternion, card);
  }
  // arriving at a place: a wide picture of the building first, then the camera glides down to the rider
  if (arriveT < 1) {
    const busy = look.active || input.stickActive || input.throttle || input.steer;   // already riding off: hurry up
    arriveT = Math.min(1, arriveT + dt / (busy ? 0.7 : 2.8));
    const t = Math.max(0, arriveT), away = 1 - t * t * (3 - 2 * t);
    camera.position.lerp(_wide.position, away); camera.quaternion.slerp(_wide.quaternion, away);
  }
  const far = Math.max(1, exploring || view === 'toy' ? zoom : 1);
  const high = flying() ? 1 + bird.pos.y / 45 : 1;
  scene.fog.near = (lowView() ? 60 : 110) * far * high; scene.fog.far = 270 * far * high;
  const sb = card > 0.02 ? 58 : (exploring || view === 'toy' ? SB * Math.max(1, zoom * 0.85) : flying() ? 60 : 42);
  if (sun.shadow.camera.right !== sb) { Object.assign(sun.shadow.camera, { left: -sb, right: sb, top: sb, bottom: -sb, far: 240 + sb }); sun.shadow.camera.updateProjectionMatrix(); }
  // in the low views the shadows are kept in front of the camera, where you are looking
  const push = lowView() ? 18 : 0;
  sun.target.position.set(camTarget.x - sx * push, 0, camTarget.z - sz * push);
  if (card > 0.02) sun.target.position.set(115, 0, -50);
  sun.position.copy(sun.target.position).add(SUN_OFFSET);
}

// ---- see-through buildings: anything between the camera and the cycle fades out ----
const ray = new THREE.Raycaster();
const fadeCache = new Map();   // original material -> faded copy
let faded = new Set();
function fadedOf(m) {
  let f = fadeCache.get(m);
  if (!f) {
    f = m.clone(); f.transparent = true; f.opacity = 0.34; f.depthWrite = false;
    f.onBeforeCompile = m.onBeforeCompile; f.customProgramCacheKey = m.customProgramCacheKey;   // the painted joints, stains and lit windows
    fadeCache.set(m, f);
  }
  if (f.emissive) f.emissiveIntensity = m.emissiveIntensity;   // windows as bright as they are now
  return f;
}
// An invisible copy of each wall is drawn first. It only marks how near the wall is, so of a see-through building you see
// one faint layer, and not its back walls, floors and inner sides on top of each other.
const MARK = new THREE.MeshBasicMaterial({ colorWrite: false, transparent: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
function fadeMesh(o) {
  o.userData.solid = { m: o.material, order: o.renderOrder };
  const one = Array.isArray(o.material) ? o.material[0] : o.material;
  if (!one.transparent && !one.alphaTest) {
    const c = o.isInstancedMesh ? new THREE.InstancedMesh(o.geometry, MARK, o.count) : new THREE.Mesh(o.geometry, MARK);
    if (o.isInstancedMesh) c.instanceMatrix = o.instanceMatrix;
    c.renderOrder = 5; c.userData.mark = true; c.raycast = () => {}; o.add(c); o.userData.solid.mark = c;
  }
  o.renderOrder = 6;
  o.material = Array.isArray(o.material) ? o.material.map(fadedOf) : fadedOf(o.material);
}
function unfadeMesh(o) {
  const s = o.userData.solid; if (s.mark) o.remove(s.mark);
  o.material = s.m; o.renderOrder = s.order; delete o.userData.solid;
}
const meshesOf = (piece) => { const list = []; piece.traverse((o) => { if (o.isMesh && !o.userData.mark) list.push(o); }); return list; };
function topPiece(obj) { while (obj.parent && obj.parent !== world.buildingsGroup) obj = obj.parent; return obj; }
function updateOcclusion() {
  const [tx, tz] = focus(), target = new THREE.Vector3(tx, flying() ? bird.pos.y : 1.2, tz);
  const dir = target.clone().sub(camera.position);
  const dist = dir.length();
  ray.set(camera.position, dir.normalize()); ray.far = dist - 1;
  const hits = exploring || view === 'eyes' ? [] : ray.intersectObject(world.buildingsGroup, true); // nothing to see through when hovering
  const now = new Set(hits.map((h) => topPiece(h.object)));
  for (const piece of faded) if (!now.has(piece)) for (const o of meshesOf(piece)) if (o.userData.solid) unfadeMesh(o);
  for (const piece of now) for (const o of meshesOf(piece)) if (!o.userData.solid) fadeMesh(o);   // every time: it may have got new parts since
  world.hideBlocks([...now].map((p) => p.name));   // its sunshades, sills and porch are left out while you look through it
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
  if (flying()) { bird.call(); return; }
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
const viewBtn = document.createElement('button');
viewBtn.id = 'view'; viewBtn.textContent = '🎥'; viewBtn.setAttribute('aria-label', 'Change the view'); viewBtn.title = 'Change the view (V)';
viewBtn.addEventListener('click', nextView);
// phones: the less used buttons live behind one, so the right side is free for looking around
const moreBtn = document.createElement('button');
moreBtn.id = 'more'; moreBtn.textContent = '⋯'; moreBtn.setAttribute('aria-label', 'More buttons');
moreBtn.addEventListener('click', () => document.body.classList.toggle('moreopen'));
document.body.append(viewBtn, moreBtn);
function showToast(text, t = 1.6) { toast.textContent = text; toast.classList.add('on'); toastT = t; }

let started = false;
const intro = document.getElementById('intro');
const startBtn = document.getElementById('start');
function start() {
  if (started || !window.__iiscRideReady) return;
  started = true; document.body.classList.add('riding');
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
  if (exploring) flyPoint.set(x, 0, z); else if (flying()) { bird.pos.x = x; bird.pos.z = z; } else cycle.reset(x, z, h);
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
let rideZoom = 0.48;
function setExplore(on) {
  if (on === exploring) return;
  start();
  if (on) {
    if (touring) setTour(false);
    if (view !== 'toy') setView('toy', false);
    camPitch = Math.max(camPitch, 0.8);
    flyPoint.set(cycle.pos.x, 0, cycle.pos.y);
    rideZoom = zoom; setZoom(Math.max(zoom, 1.4));
  } else {
    const [x, z, h] = nearestRoadSpot(flyPoint.x, flyPoint.z);
    cycle.reset(x, z, h);
    exploring = false; setZoom(rideZoom); camPitch = TOY_PITCH;   // back to the riding view you had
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
const card = buildCard(goTo);
const minimap = buildMinimap(
  () => { const [x, z] = focus(); return { x, z, yaw: camYaw, heading: flying() ? bird.h : cycle.h, exploring }; },
  (x, z, how) => {
    start();
    if (touring) setTour(false);
    if (how !== 'hover' && flying()) { bird.pos.x = x; bird.pos.z = z; return; }
    if (how === 'hover') { setExplore(true); flyPoint.set(x, 0, z); }
    else if (exploring) { flyPoint.set(x, 0, z); setExplore(false); }
    else { const [rx, rz, h] = nearestRoadSpot(x, z); cycle.reset(rx, rz, h); }
  }, card);
// "Ride here" on a card: onto the road in front of the place, facing it, with a wide picture of the building first
function goTo(p, how = 'ride') {
  start(); minimap.close(); card.close(); if (touring) setTour(false);
  if (how === 'hover') { setExplore(true); flyPoint.set(p.x, 0, p.z); return; }
  if (flying()) setView(lastRide, false);
  if (exploring) { flyPoint.set(p.x, 0, p.z); setExplore(false); }
  const [x, z, turn] = standAt(p), d = doorOf.get(p.key), face = d ? d.at : [p.x, p.z], h = turn ?? Math.atan2(face[0] - x, face[1] - z);
  cycle.reset(x, z, h); camTarget.set(x, 1, z); lookIdle = 0;
  camYaw = camYawTarget = view === 'toy' ? clearYaw(x, z, h) : h + Math.PI;
  widePicture(p, x, z);
}
// where the rider stands then: on the road in front of the door (or nearest to the middle, if we know no door).
// Where that road is far off, on a free spot of the path or grass a few metres from the wall
function standAt(p) {
  if (STAND[p.key]) return STAND[p.key];
  const d = doorOf.get(p.key), out = d && (d.to || 6), road = nearestRoadSpot(...(d ? [d.at[0] + d.n[0] * out, d.at[1] + d.n[1] * out] : [p.x, p.z])).slice(0, 2);
  if (!p.b) return road;
  const wall = d ? d.at : nearestOnPoly(road[0], road[1], p.b.poly), gap = Math.hypot(road[0] - wall[0], road[1] - wall[1]);
  if (gap < 12) return road;
  const n = d ? d.n : [(road[0] - wall[0]) / gap, (road[1] - wall[1]) / gap];
  for (const k of [9, 8, 10, 7, 11, 12, 13]) { const x = wall[0] + n[0] * k, z = wall[1] + n[1] * k; if (!blocked(x, z)) return [x, z]; }
  return road;
}
// places with a better spot than that: x, z and, if it matters, the way to look
const STAND = { 'Main Building': [START.x, START.z], 'Tata statue': [START.x, START.z], Library: [68.2, 21.1], OPB: [72, -29.5], Kabini: [8.5, 12, 0], 'E Block': [12, 12, 0], 'Centre for Neuroscience': [84, -408.5] };
// too close to a tree, lamp, prop or building to put the cycle there?
function blocked(x, z) {
  const col = world.colliders;
  return col.circles.some((c) => Math.abs(c.x - x) < 3 && Math.abs(c.z - z) < 3 && Math.hypot(c.x - x, c.z - z) < c.r + 1.1)
    || col.polys.some((p) => x > p.minX - 1.2 && x < p.maxX + 1.2 && z > p.minZ - 1.2 && z < p.maxZ + 1.2 && (pointInPoly(x, z, p.poly) || nearestOnPoly(x, z, p.poly)[2] < 1.1));
}

// ---- tapping: a short press on a building, its floating name or the statue opens its card; on anything else it closes the card ----
const tapRay = new THREE.Raycaster(), _spot = new THREE.Vector3(), TATA = points['Tata statue'];
let cardAt = [0, 0];
const openCard = (key) => { const [x, z] = focus(); cardAt = [x, z]; return card.open(key, !!nearPlace && nearPlace.key === key && !exploring); };
function onTap(x, y) {
  if (!started || photo || minimap.open) return;
  const pixelsOff = (px, py, pz) => { _spot.set(px, py, pz).project(camera); return _spot.z > 1 ? 1e9 : Math.hypot((_spot.x + 1) / 2 * innerWidth - x, (1 - _spot.y) / 2 * innerHeight - y); };
  // two small secrets: the brahminy kite over the tower, and the little Main Building in Tata's hands
  if (!flying() && !exploring && pixelsOff(bird.pos.x, bird.pos.y, bird.pos.z) < 34) { card.close(); setView('bird', false); showToast(isTouch ? 'You found the brahminy kite! Steer to fly, \u{1F3A5} to land' : 'You found the brahminy kite! W A S D to fly, V to land', 5); return; }
  if (camera.position.distanceTo(_spot.set(TATA[0], 4.9, TATA[1])) < Math.max(26, innerHeight / 23) && pixelsOff(TATA[0], 4.9, TATA[1] + 0.46) < 13) { goTo(ALL.get('Main Building')); showToast('From his hands to the real thing', 4); return; }
  tapRay.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera); tapRay.far = 400;
  const named = world.labelAt(tapRay); if (named) { openCard(named.key); return; }
  const hit = tapRay.intersectObject(world.buildingsGroup, true).find((h) => !faded.has(topPiece(h.object)));   // not the one you are looking through
  const at = new THREE.Vector3(), off = tapRay.ray.distanceSqToSegment(new THREE.Vector3(TATA[0], 0.5, TATA[1]), new THREE.Vector3(TATA[0], 5.8, TATA[1]), at);
  const key = off < 1.2 && (!hit || at.distanceTo(camera.position) < hit.distance) ? 'Tata statue' : hit && topPiece(hit.object).name;
  if (!key || !openCard(key)) card.close();
}
addEventListener('keydown', (e) => {
  if (e.code === 'Escape') card.close();
  else if (e.code === 'KeyI' && !e.repeat && started && !minimap.open) { if (card.key) card.close(); else if (nearPlace) openCard(nearPlace.key); }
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
  if (!exploring || e.button === 2) return;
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
      camPitch -= ((a.y + b.y) / 2 - pinch.my) * 0.005;   // both fingers up or down: tilt the view
    }
    pinch = { d, ang, my: (a.y + b.y) / 2 };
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
let nearShown = null, nearPlace = null;
// the name of the place you ride up to, with its one line from the place cards; a tap on it opens the whole card
function showNear(place) {
  const name = place ? place.text : null;
  nearPlace = place;
  if (name === nearShown) return;
  nearShown = name;
  nearEl.textContent = name || '';
  const t = place && PLACES[place.key];
  if (t) { const sm = document.createElement('small'); sm.textContent = t.line; nearEl.appendChild(sm); }
  nearEl.classList.toggle('more', !!t);
  nearEl.classList.toggle('hidden', !name);
}
nearEl.addEventListener('click', () => { if (nearPlace && PLACES[nearPlace.key]) openCard(nearPlace.key); });

// ---- demo mode: open the page with #demo and the cycle rides round the campus by itself ----
// It plans a path along the real roads (shortest route between landmarks), which also checks that
// every road is actually rideable.
const demo = location.hash === '#demo';
function planRoute() {
  const nodes = [], key = new Map(), adj = [];
  // points too close to a tree, lamp, prop or building are left out, so the route goes round them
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
  inp.brake = bend > 0.6 && cycle.v > 5;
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
  if (inp.resetPressed) { inp.resetPressed = false; if (flying()) setView(lastRide); cycle.reset(START.x, START.z, START.h); }
  if (touring && started) autopilot(inp, dt);
  if (exploring) { moveExplore(dt, inp); cycle.sync(); }
  // on the self-riding tour the cycle slips past tree trunks instead of bumping into them
  else if (started && flying()) { bird.update(dt, inp); cycle.sync(); }
  else if (started) cycle.update(dt, inp, touring ? tourColliders : world.colliders, camYaw);
  else cycle.sync();
  if (!flying()) bird.soar(dt, 116.5, -24.5, 17, 27);   // one brahminy kite circles the tower
  if (inp.tap) { const [tx, ty] = inp.tap; inp.tap = null; onTap(tx, ty); }
  if (started) knock.update(dt, cycle);
  // dust from the back wheel when braking hard or skidding round a sharp turn
  if (started && !exploring && !flying()) {
    dustT -= dt;
    const skid = Math.abs(cycle.v) > 5 && (inp.brake || Math.abs(cycle.turn) > 1.6);
    if (skid && dustT <= 0) { dustT = 0.06; const f = cycle.forward; effects.puff(cycle.pos.x - f.x * 0.45, 0.1, cycle.pos.y - f.y * 0.45, 1, 0.4); }
  }
  effects.update(dt);
  placeCamera(dt);
  minimap.update(dt);
  updateDayNight(dt); cycle.setDaylight(1 - NIGHT.k);
  updateSound(dt, exploring ? 0 : flying() ? bird.v * 0.4 : cycle.v, time);
  if (toastT > 0 && (toastT -= dt) <= 0) toast.classList.remove('on');
  const [fx, fz] = focus(), out = exploring || flying();
  if (card.key && !minimap.open && Math.hypot(fx - cardAt[0], fz - cardAt[1]) > 40) card.close();   // you have moved on
  // people, dogs and vehicles: only when you are not on the road yourself (map view and flying)
  { const spread = exploring ? Math.max(1, zoom / 0.9) : flying() ? 1.5 : 1; updateLife(dt, time, fx, fz, out, spread); updateTraffic(started ? dt : 0, fx, fz, out, spread); }
  // how far things are drawn in full detail: further when the camera is low and sees the horizon
  const horizon = introT < 1 ? 1 : exploring ? 0 : view === 'toy' ? THREE.MathUtils.clamp((0.6 - camPitch) / 0.35, 0, 1) : 1;
  showNear(world.update(dt, time, fx, fz, camera.position, exploring ? Math.max(1, zoom * 0.8) : 1, { horizon, eyeY: flying() ? bird.pos.y : 1, touch: isTouch, names: exploring,
    reach: introT < 1 ? 120 : THREE.MathUtils.clamp(lowView() ? 90 : camDist * 2.6, 60, 400), onGround: !exploring && !flying(), px: innerHeight / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) }));
  // the soft hole in the leaves around the rider
  { const p = _aim.set(fx, flying() ? bird.pos.y : 0.9, fz).project(camera), pr = renderer.getPixelRatio();
    if (introT < 0.9) LEAF.see.value.z = 0; else LEAF.see.value.set((p.x + 1) / 2 * innerWidth * pr, (p.y + 1) / 2 * innerHeight * pr, exploring || view === 'eyes' ? 0 : innerHeight * pr * (view === 'toy' ? 0.36 : 0.42), camera.position.distanceTo(camTarget) - 0.8); }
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
window.__iiscRide = { settle: () => { introT = arriveT = 1; for (let i = 0; i < 80; i++) placeCamera(0.1); }, THREE, scene, camera, cycle, world, input, renderer, knock, card, goTo, onTap, places: ALL, ao: () => !!composer, bird, setView, cam: () => ({ view, yaw: +camYaw.toFixed(2), pitch: +camPitch.toFixed(2), zoom: +zoom.toFixed(2), v: +cycle.v.toFixed(1), h: +cycle.h.toFixed(2) }) };
