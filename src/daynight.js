// Day and night. By default the game follows the real time of day (your device's clock); the sun/moon
// button cycles Live -> Day -> Sunset -> Night. ?time=21 in the address sets a fixed hour.
// At night: dark blue sky, moonlight, the street lamps glow with pools of light, windows light up.
import * as THREE from 'three';
import { NIGHT } from './buildings.js?v=261227211952';
import { LEAF } from './foliage.js?v=261227211952';
import { SKY } from './world.js?v=261227211952';

const KEYS = [   // hour, sky top, horizon, fog, hemisphere sky, hemi ground, hemi k, sun colour, sun k, exposure, night
  [0, '#0b1630', '#1c2a4a', '#1e2b48', '#5d78b8', '#2a2a36', 1.1, '#a9c0ff', 1.0, 1.2, 1],
  [5.2, '#0f1d3d', '#2a3557', '#273352', '#5d78b8', '#2a2a36', 1.1, '#a9c0ff', 1.0, 1.2, 1],
  [6.2, '#5a7fb8', '#ffb98a', '#e8b493', '#9fb4d6', '#6a5a44', 0.6, '#ffb070', 1.6, 1.0, 0.45],
  [7.5, '#78bfe8', '#fbeedd', '#eee3cd', '#c4daf2', '#a08e64', 1.05, '#ffd9a6', 2.65, 1.05, 0],
  [16.5, '#78bfe8', '#fbeedd', '#eee3cd', '#c4daf2', '#a08e64', 1.05, '#ffd9a6', 2.65, 1.05, 0],
  [17.9, '#6a8fd0', '#ffb27a', '#f0b98e', '#b8b8d8', '#7a5f40', 0.65, '#ff9c5a', 1.9, 1.05, 0.25],
  [18.7, '#2b3f78', '#e0806a', '#7a5e6a', '#7f8fc0', '#3a3030', 0.8, '#ff8a5c', 1.1, 1.1, 0.75],
  [19.6, '#0f1d3d', '#2a3557', '#273352', '#5d78b8', '#2a2a36', 1.1, '#a9c0ff', 1.0, 1.2, 1],
  [24, '#0b1630', '#1c2a4a', '#1e2b48', '#5d78b8', '#2a2a36', 1.1, '#a9c0ff', 1.0, 1.2, 1],
];
const MODES = [['Live', null], ['Day', 11], ['Sunset', 18.3], ['Night', 21.5]];
const ICON = { Live: '🕒', Day: '☀️', Sunset: '🌇', Night: '🌙' };

export function buildDayNight({ scene, renderer, hemi, sun }) {
  const q = new URLSearchParams(location.search).get('time');
  let mode = q !== null && !isNaN(+q) ? -1 : 0;
  const fixed = mode === -1 ? +q : null;
  const btn = document.createElement('button');
  btn.id = 'daynight'; btn.setAttribute('aria-label', 'Time of day');
  document.body.appendChild(btn);
  const label = () => { const m = mode < 0 ? ['Fixed', fixed] : MODES[mode]; btn.textContent = (ICON[m[0]] || '🕒') + ' ' + m[0]; };
  btn.addEventListener('click', () => { mode = (Math.max(0, mode) + 1) % MODES.length; label(); last = -1; });
  addEventListener('keydown', (e) => { if (e.code === 'KeyL') btn.click(); });
  label();

  const ca = new THREE.Color(), cb = new THREE.Color();
  const mix = (a, b, t) => '#' + ca.set(a).lerp(cb.set(b), t).getHexString();
  let last = -1, acc = 1, glassMats = null, glassAge = 0, boot = 0;
  function isGlass(m) {
    if (!m || !m.name || !m.emissive) return false;
    if (/glass/i.test(m.name)) return true;
    const h = m.name.match(/^#([0-9a-f]{6})/i); if (!h) return false;
    const r = parseInt(h[1].slice(0, 2), 16), g = parseInt(h[1].slice(2, 4), 16), b = parseInt(h[1].slice(4, 6), 16);
    return r >= 0x24 && r <= 0x3a && g >= r && g <= r + 0x1c && b >= 0x3b && b <= 0x5c && b - r >= 8;
  }
  function hourNow() {
    if (mode < 0) return fixed;
    if (MODES[mode][1] !== null) return MODES[mode][1];
    const d = new Date(); return d.getHours() + d.getMinutes() / 60;
  }
  function apply(h) {
    let i = 0;
    while (i < KEYS.length - 2 && KEYS[i + 1][0] <= h) i++;
    const A = KEYS[i], B = KEYS[i + 1], t = Math.min(1, Math.max(0, (h - A[0]) / (B[0] - A[0] || 1)));
    const top = mix(A[1], B[1], t), hor = mix(A[2], B[2], t);
    if (SKY.paint) SKY.paint(top, hor, 1 - (A[10] + (B[10] - A[10]) * t) * 0.8, mix(A[3], B[3], t), mix(A[7], B[7], t), A[10] + (B[10] - A[10]) * t);
    scene.fog.color.set(mix(A[3], B[3], t));
    hemi.color.set(mix(A[4], B[4], t)); hemi.groundColor.set(mix(A[5], B[5], t)); hemi.intensity = A[6] + (B[6] - A[6]) * t;
    sun.color.set(mix(A[7], B[7], t)); sun.intensity = A[8] + (B[8] - A[8]) * t;
    renderer.toneMappingExposure = A[9] + (B[9] - A[9]) * t;
    const k = A[10] + (B[10] - A[10]) * t;
    NIGHT.set(k); LEAF.light.value = 1 - k * 0.8;
    // windows of the Blender-made buildings: their glass materials (named by colour: dark blue-grey) glow too
    if (!glassMats || glassAge++ > 20) { glassAge = 0; glassMats = new Set(); scene.traverse((o) => { if (o.isMesh && isGlass(o.material)) glassMats.add(o.material); }); }
    for (const m of glassMats) { m.emissive.set('#ffc46e'); m.emissiveIntensity = k * 0.85; }
    document.body.classList.toggle('night', k > 0.5);
  }
  return function update(dt) {
    acc += dt;
    if (acc < 0.5 && last >= 0) return;   // twice a second is plenty (the real clock moves slowly)
    acc = 0;
    const h = hourNow();
    boot++;
    if (boot < 60) glassMats = null;          // models keep loading for a while: look for their glass again
    if (Math.abs(h - last) > 0.01 || boot < 60) { apply(h); last = h; }
  };
}
