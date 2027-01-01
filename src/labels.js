// Floating name boards over every named building. They fade in as the cycle comes close and
// fade out again when it rides away, so the map never looks cluttered.
import * as THREE from 'three';
import { FONT, centroid } from './kit.js?v=270101194642';
import { pointInPoly, nearestOnPoly } from './util.js?v=270101194642';

const SHOW = 26, HIDE = 38;      // fully visible inside SHOW units, gone beyond HIDE

function drawLabel(c, text) {
  const x = c.getContext('2d');
  x.clearRect(0, 0, c.width, c.height);
  x.font = `800 44px ${FONT}`;
  const tw = Math.min(c.width - 40, x.measureText(text).width);
  const w = tw + 40, h = 66, X = (c.width - w) / 2, Y = 6;
  x.fillStyle = 'rgba(0,0,0,0.25)'; x.beginPath(); x.roundRect(X, Y + 6, w, h, 20); x.fill();
  x.fillStyle = '#23323d'; x.beginPath(); x.roundRect(X, Y, w, h, 20); x.fill();
  x.fillStyle = '#ff7a3d'; x.beginPath(); x.moveTo(c.width / 2 - 12, Y + h); x.lineTo(c.width / 2 + 12, Y + h); x.lineTo(c.width / 2, Y + h + 14); x.fill();
  x.fillStyle = '#fffdf7'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, c.width / 2, Y + h / 2 + 3, c.width - 40);
}

export function buildLabels(scene, buildings, lawns) {
  const items = [];
  // the name boards are made only when the cycle comes near (and thrown away again when it leaves),
  // so a campus with a hundred named buildings doesn't keep a hundred textures in memory
  const add = (text, poly, y, kind) => {
    const [x, z] = centroid(poly);
    items.push({ text, poly, sp: null, c: null, tex: null, x, z, kind, y0: y, range: 1 });
  };
  const make = (it) => {
    const c = document.createElement('canvas'); c.width = 1024; c.height = 96;
    drawLabel(c, it.text);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, opacity: 0 }));
    sp.position.set(it.x, it.y0 + (it.range - 1) * 2, it.z);
    sp.scale.set(19 * it.range, 1.78 * it.range, 1);
    sp.renderOrder = 10;
    sp.visible = false;
    scene.add(sp);
    Object.assign(it, { sp, c, tex });
  };
  const drop = (it) => {
    scene.remove(it.sp); it.sp.material.dispose(); it.tex.dispose();
    Object.assign(it, { sp: null, c: null, tex: null });
  };
  for (const b of buildings) if (b.label) add(b.label, b.poly, (b.kind === 'construction' ? 4 : b.h) + 2.4, 'building');
  for (const l of lawns) if (l.label) add(l.label, l.poly, 1.8, 'ground');

  if (document.fonts) document.fonts.load(`800 44px ${FONT}`).then(() => items.forEach((it) => { if (!it.c) return; drawLabel(it.c, it.text); it.tex.needsUpdate = true; })).catch(() => {});

  // returns the name of the place the cycle is at (or right next to), for the little HUD pill
  return function update(px, pz, range = 1, size = 1, cam = null) {
    let near = null, nearD = Infinity;
    for (const it of items) {
      const d = Math.hypot(it.x - px, it.z - pz);
      if (d < 60 * range) {
        const e = pointInPoly(px, pz, it.poly) ? 0 : nearestOnPoly(px, pz, it.poly)[2];
        if (e < 7 && e < nearD) { nearD = e; near = it.text; }
      }
      if (!it.sp) { if (d < HIDE * range + 8) make(it); else continue; }
      else if (d > HIDE * range + 30 && it.sp.material.opacity < 0.02) { drop(it); continue; }
      let o = THREE.MathUtils.clamp((HIDE * range - d) / ((HIDE - SHOW) * range), 0, 1);
      if (cam) o *= THREE.MathUtils.clamp((Math.hypot(it.x - cam.x, it.y0 - cam.y, it.z - cam.z) - 9) / 7, 0, 1);   // never a giant board in your face
      it.sp.material.opacity += (o - it.sp.material.opacity) * 0.15;
      it.sp.visible = it.sp.material.opacity > 0.02;
      if (it.range !== range || it.size !== size) { it.range = range; it.size = size; it.sp.scale.set(19 * range * size, 1.78 * range * size, 1); it.sp.position.y = it.y0 + (range - 1) * 2; }
    }
    return near;
  };
}
