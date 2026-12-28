// Builds the campus: ground, lawns, roads, every building, trees, falling gulmohar petals,
// small props, floating name boards, sky and clouds.
// Everything is in GAME UNITS (1 unit = 2 real metres); src/data.js already holds them that way.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildings, roads, lawns, trees, treeSpecies, groundTex, BOUNDS } from './data.js?v=261228212922';
import { mat, flatMat, contactShadowGeo, contactShadowMat } from './kit.js?v=261228212922';
import { buildBuildings } from './buildings.js?v=261228212922';
import { buildProps } from './props.js?v=261228212922';
import { buildLabels } from './labels.js?v=261228212922';
import { fluff, blossoms, leafMaterial, farCrown } from './foliage.js?v=261228212922';
import { buildGrass } from './grass.js?v=261228212922';
import { LEAF } from './foliage.js?v=261228212922';
import { isTouch } from './controls.js?v=261228212922';
import { loadModel, modelParts } from './models.js?v=261228212922';

export const COLORS = {
  grass: '#98c662', grassEdge: '#8bba57', lawn: '#a9d372', dirt: '#c9a777', play: '#e6c995', clay: '#e2b45a',
  road: '#958f93', roadEdge: '#f3e6d2', foot: '#c98468', highway: '#7a7482', dash: '#fbf6e9', paved: '#cdc5b6', slabs: '#8f897c',
};

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

// Flat ribbon along a polyline (roads, kerbs, paths), with round joints.
function ribbon(pts, w, y) {
  const parts = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    if (len < 0.01) continue;
    const p = new THREE.PlaneGeometry(len, w);
    p.rotateX(-Math.PI / 2);
    p.rotateY(-Math.atan2(bz - az, bx - ax));
    p.translate((ax + bx) / 2, y, (az + bz) / 2);
    parts.push(p);
  }
  for (const [x, z] of pts) {
    const c = new THREE.CircleGeometry(w / 2, 14);
    c.rotateX(-Math.PI / 2); c.translate(x, y, z);
    parts.push(c);
  }
  return mergeGeometries(parts);
}

function ground(root) {
  // plain grass to the horizon; the campus itself is the painted ground below
  const [bx0, bz0, bx1, bz1] = BOUNDS;
  const cx = (bx0 + bx1) / 2, cz = (bz0 + bz1) / 2, R = Math.hypot(bx1 - bx0, bz1 - bz0) / 2 + 600;
  const g = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshStandardMaterial({ color: COLORS.grassEdge, roughness: 1 }));
  g.rotation.x = -Math.PI / 2; g.position.set(cx, 0, cz); g.receiveShadow = true; root.add(g);

  // The campus ground painted from the aerial view (tools/from_aerial.py): grass, sand and bare red
  // earth, paving, and the ground under the trees. If it can't load, the plain grass stays.
  if (groundTex) {
    const [x0, z0, x1, z1] = groundTex.bounds;
    const geo = new THREE.PlaneGeometry(x1 - x0, z1 - z0, 1, 1);
    geo.rotateX(-Math.PI / 2); geo.translate((x0 + x1) / 2, 0, (z0 + z1) / 2);
    new THREE.TextureLoader().load(groundTex.url, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
      const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 1 }));
      m.position.y = 0.012; m.receiveShadow = true; root.add(m);
    });
  }

  for (const l of lawns) {
    if (groundTex && !l.surface) continue;   // plain lawns come from the painted ground now
    const shape = new THREE.Shape(l.poly.map(([x, z]) => new THREE.Vector2(x, -z)));
    const m = new THREE.Mesh(new THREE.ShapeGeometry(shape), flatMat(COLORS[l.surface] || COLORS.lawn, 1));
    m.rotation.x = -Math.PI / 2; m.position.y = 0.02; m.receiveShadow = true; root.add(m);
  }
}

function roadNetwork(root) {
  const kerbGeo = [], roadGeo = [], hwGeo = [], footGeo = [], dashes = [], edges = [];
  for (const r of roads) {
    if (r.kind === 'foot') { footGeo.push(ribbon(r.pts, r.w, 0.05)); continue; }
    if (r.kind === 'highway') { hwGeo.push(ribbon(r.pts, r.w, 0.03)); continue; }
    kerbGeo.push(ribbon(r.pts, r.w + 0.5, 0.035));
    roadGeo.push(ribbon(r.pts, r.w, 0.045));
    // white edge lines along both sides, as on the campus roads (walk video Oct 2025); left off near the ends
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const t0 = i === 0 ? 1.6 : 0, t1 = i === r.pts.length - 2 ? 1.6 : 0, l = len - t0 - t1;
      if (l < 0.6) continue;
      const ux = (bx - ax) / len, uz = (bz - az) / len, off = r.w / 2 - 0.22, mid = t0 + l / 2;
      for (const sd of [-1, 1]) edges.push([ax + ux * mid - uz * off * sd, az + uz * mid + ux * off * sd, -Math.atan2(bz - az, bx - ax), l]);
    }
    if (r.kind === 'main') {
      for (let i = 0; i < r.pts.length - 1; i++) {
        const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
        const len = Math.hypot(bx - ax, bz - az), ang = -Math.atan2(bz - az, bx - ax);
        for (let d = 1.5; d < len - 0.8; d += 3.2) { const t = d / len; dashes.push([ax + (bx - ax) * t, az + (bz - az) * t, ang]); }
      }
    }
  }
  const add = (geos, color, off) => { if (!geos.length) return; const m = new THREE.Mesh(mergeGeometries(geos), flatMat(color, off)); m.receiveShadow = true; root.add(m); };
  add(hwGeo, COLORS.highway, 2); add(kerbGeo, COLORS.roadEdge, 3); add(roadGeo, COLORS.road, 4); add(footGeo, COLORS.foot, 4);
  const dashMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1.4, 0.16).rotateX(-Math.PI / 2), flatMat(COLORS.dash, 6), dashes.length);
  dashes.forEach(([x, z, a], i) => { _q.setFromAxisAngle(UP, a); _m4.compose(_p.set(x, 0.055, z), _q, _s.set(1, 1, 1)); dashMesh.setMatrixAt(i, _m4); });
  dashMesh.receiveShadow = true; root.add(dashMesh);
  const edgeMesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 0.1).rotateX(-Math.PI / 2), flatMat(COLORS.dash, 6), edges.length);
  edges.forEach(([x, z, a, l], i) => { _q.setFromAxisAngle(UP, a); _m4.compose(_p.set(x, 0.054, z), _q, _s.set(l, 1, 1)); edgeMesh.setMatrixAt(i, _m4); });
  edgeMesh.receiveShadow = true; root.add(edgeMesh);
}

// ---------------------------------------------------------------- trees + petals
// Every tree is one of ~20 IISc species (src/data.js treeSpecies; most roads are named after theirs).
// A species = a Blender-made shape (models/tree_*.glb, whose crown faces carry light/dark leaf tones)
// + its leaf, bark and flower colours + the months it flowers in Bengaluru. Flowers appear on the
// real calendar (try ?month=4 for April), and a flowering crown also warms towards the flower colour.
//   m: model, k: size, sx/sy: wider/taller, leaf/bark/fl: colours, bloom: months (0 = Jan),
//   mix: how far the crown turns to the flower colour at full bloom, petals: drops petals
const SPECIES = {
  rain:       { m: 'tree_rain', k: 0.72, leaf: '#3a6a2b', bark: '#5b4232', bloom: [2, 3, 4], fl: '#f7a9cb', mix: 0.08 },
  gulmohar:   { m: 'tree_gulmohar', k: 0.66, leaf: '#4b7a30', bark: '#6b4d3a', bloom: [3, 4, 5], fl: '#ff5520', mix: 0.8, petals: true },
  jacaranda:  { m: 'tree_gulmohar', k: 0.6, sy: 1.15, leaf: '#4f7d3c', bark: '#6a5a4c', bloom: [2, 3, 4], fl: '#9c7ae6', mix: 0.82, petals: true },
  mango:      { m: 'tree_dome', k: 0.7, leaf: '#2e5a26', bark: '#4d3a2e', bloom: [0, 1], fl: '#eadf9e', mix: 0.06 },
  mahogany:   { m: 'tree_dome', k: 0.68, sy: 1.3, leaf: '#335f29', bark: '#5a4436' },
  mahua:      { m: 'tree_dome', k: 0.7, sy: 0.95, leaf: '#3a6530', bark: '#4f4238' },
  copperpod:  { m: 'tree_dome', k: 0.74, sx: 1.12, leaf: '#356329', bark: '#5e4a3c', bloom: [3, 4, 5], fl: '#f6c52e', mix: 0.1 },
  tulip:      { m: 'tree_dome', k: 0.64, sx: 0.85, sy: 1.3, leaf: '#33642e', bark: '#6a5848', bloom: [10, 11, 0, 1, 2], fl: '#ff4b1d', mix: 0, petals: true },
  ashoka:     { m: 'tree_ashoka', k: 0.8, leaf: '#284f24', bark: '#4f4033' },
  eucalyptus: { m: 'tree_tall', k: 0.78, leaf: '#738858', bark: '#e4ddd0' },
  silveroak:  { m: 'tree_tall', k: 0.74, sx: 0.8, leaf: '#5d7550', bark: '#4b4038', bloom: [2, 3], fl: '#f2a72e', mix: 0.35 },
  arjuna:     { m: 'tree_dome', k: 0.76, sx: 1.15, sy: 1.22, leaf: '#335c29', bark: '#d3cab9' },
  bauhinia:   { m: 'tree_open', k: 0.82, leaf: '#4f823a', bark: '#6a5444', bloom: [9, 10, 11, 0], fl: '#dc86c8', mix: 0.45, petals: true },
  tabebuia:   { m: 'tree_open', k: 0.85, sy: 1.1, leaf: '#456f35', bark: '#6d6259', bloom: [0, 1, 2], fl: '#ff93c6', mix: 0.88, petals: true },
  acacia:     { m: 'tree_open', k: 0.92, sx: 1.12, leaf: '#55713a', bark: '#5e5246' },
  banyan:     { m: 'tree_banyan', k: 0.72, leaf: '#2f5c25', bark: '#7a6a58' },
  kadamba:    { m: 'tree_kadamba', k: 0.7, leaf: '#3a692c', bark: '#6d6050', bloom: [5, 6, 7], fl: '#f4a43a', mix: 0.1 },
  parkia:     { m: 'tree_rain', k: 0.62, sy: 1.3, leaf: '#41712f', bark: '#6a5a4a' },
  tala:       { m: 'tree_tala', k: 0.8, leaf: '#3d6832', bark: '#3f3a35' },
  coconut:    { m: 'palm', k: 1.05, leaf: '#4f8036', bark: '#7a6650' },
  bamboo:     { m: 'bamboo', k: 0.8, leaf: '#5a8837', bark: '#9aa84f' },
};
// each model's crown radius and full height (model units), to size a model to a tree's real crown
const MODEL_R = { tree_rain: [4.1, 7.4], tree_gulmohar: [3.9, 6.1], tree_dome: [3.2, 7.1], tree_ashoka: [1.25, 8.4], tree_tall: [2.75, 11.1],
  tree_open: [2.15, 5.3], tree_banyan: [6.9, 8.2], tree_kadamba: [2.95, 9.5], tree_tala: [1.8, 10.5], bamboo: [2.85, 6.7], palm: [2.15, 6.0] };
const MAX_H = { ashoka: 6.5, tala: 8, coconut: 7, bamboo: 6, eucalyptus: 10.5, silveroak: 9.5, kadamba: 9 };   // tallest (game units)
const EVER = !/[?&]month=/.test(location.search);
const MONTH = (() => { const q = /[?&]month=(\d+)/.exec(location.search); return q ? (Number(q[1]) + 11) % 12 : new Date().getMonth(); })();
function bloomOf(sp) {   // 0 (not flowering) .. 1 (peak); the first and last months are half
  const b = sp.bloom; if (!b) return 0;
  if (EVER) return 1;   // a postcard campus: everything flowers at once (?month=4 shows the real calendar)
  const i = b.indexOf(MONTH); if (i < 0) return 0;
  return (i === 0 || i === b.length - 1) && b.length > 2 ? 0.6 : 1;
}

// how each crown is made leafy: card size (model units), how densely, how round (see src/foliage.js)
const FLUFF = {
  tree_rain: { size: 1.35, cover: 2.1, round: 0.4 }, tree_gulmohar: { size: 1.1, cover: 2.1, round: 0.35 }, tree_dome: { size: 1.15, cover: 2.1, round: 0.5 },
  tree_open: { size: 0.85, cover: 2.1, round: 0.35 }, tree_banyan: { size: 1.7, cover: 2.1, round: 0.35 }, tree_kadamba: { size: 1.1, cover: 2.1, round: 0.4 },
  tree_tall: { size: 0.95, cover: 2.1, round: 0.35 }, tree_ashoka: { size: 0.7, cover: 2.1, round: 0.55 },
};

// gentle wind: crowns, flowers and palm fronds sway (vertex shader; higher parts move more)
const WIND = { value: 0 };
function addWind(material, amp) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = WIND;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 wp = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 wp = vec2(0.0);
      #endif
      float wk = max(position.y - 1.2, 0.0) * ${amp.toFixed(4)};
      transformed.x += sin(uWind * 1.6 + wp.x * 0.31 + wp.y * 0.23 + position.y * 0.7) * wk;
      transformed.z += cos(uWind * 1.25 + wp.x * 0.19 - wp.y * 0.29 + position.x * 0.6) * wk * 0.7;`);
  };
  material.customProgramCacheKey = () => 'wind' + amp;
}

function shadePoolMat() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(22,40,18,0.34)'); gr.addColorStop(0.55, 'rgba(22,40,18,0.2)'); gr.addColorStop(1, 'rgba(22,40,18,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  return new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
}

function buildTrees(root) {
  const n = trees.length;
  const spOf = (i) => SPECIES[treeSpecies[trees[i][3]]] || SPECIES.ashoka;
  const color = new THREE.Color(), flower = new THREE.Color(), _leafC = new THREE.Color();
  // per-tree record: where, how big, which way it faces, its leaf tint
  // trees[i][2] is the crown radius (game units) seen on the aerial view; the model is scaled to it
  const base = trees.map(([x, z, cr], i) => {
    const sp = spOf(i);
    const [mr, mh] = MODEL_R[sp.m] || [3, 7];
    const ks = THREE.MathUtils.clamp(cr / (mr * (sp.sx || 1)), 0.45, Math.min(2.4, (MAX_H[treeSpecies[trees[i][3]]] || 10.5) / (mh * (sp.sy || 1))));
    const sx = ks * (sp.sx || 1), sy = ks * (sp.sy || 1);
    const q = new THREE.Quaternion().setFromAxisAngle(UP, (i * 2.399) % (Math.PI * 2));
    // each tree a little lighter/darker and warmer/cooler than its neighbours
    const h = Math.sin(i * 12.9898) * 43758.5453, r = h - Math.floor(h);
    const bl = bloomOf(sp);
    const h2 = Math.sin(i * 78.233) * 43758.5453, r2 = h2 - Math.floor(h2);
    color.set(sp.leaf).offsetHSL(-0.018 + (r - 0.5) * 0.05, 0.06 + (r2 - 0.5) * 0.1, 0.13 + (r2 - 0.5) * 0.09);
    if (bl && sp.mix) { flower.set(sp.fl).offsetHSL((r - 0.5) * 0.03, 0, (r2 - 0.5) * 0.08); if (sp.mix > 0.4) color.copy(flower).lerp(_leafC.set(sp.leaf), (1 - sp.mix) * 0.4); else color.lerp(flower, sp.mix * bl); }
    return { x, z, sp, sx, sy, ks, q, leaf: color.clone(), bloom: bl, k: 1, slot: -1 };
  });
  const colliders = base.map((t) => ({ x: t.x, z: t.z, r: (t.sp.m === 'tree_banyan' ? 0.8 : 0.3) * t.ks + 0.1 }));

  // ---- stand-in blob trees (shown until the models load, or if they can't): darker, species colours
  const trunkGeo = new THREE.CylinderGeometry(0.16, 0.26, 1, 6); trunkGeo.translate(0, 0.5, 0);
  const crownGeo = mergeGeometries([
    new THREE.IcosahedronGeometry(0.82, 0).translate(0, 0.12, 0),
    new THREE.IcosahedronGeometry(0.6, 0).translate(0.55, -0.08, 0.22),
    new THREE.IcosahedronGeometry(0.58, 0).translate(-0.5, -0.04, 0.32),
    new THREE.IcosahedronGeometry(0.6, 0).translate(0.04, -0.06, -0.52),
  ]);
  const trunks = new THREE.InstancedMesh(trunkGeo, mat('#5e4434'), n);
  const crowns = new THREE.InstancedMesh(crownGeo, new THREE.MeshStandardMaterial({ roughness: 0.95, flatShading: true }), n);
  trunks.castShadow = crowns.castShadow = true; crowns.receiveShadow = true;
  base.forEach((t, i) => {
    const s = t.ks, wide = t.sp.m === 'tree_rain' || t.sp.m === 'tree_banyan', flat = t.sp.m === 'tree_gulmohar';
    const trunkH = (wide ? 2.8 : 1.9) * s;
    _m4.compose(_p.set(t.x, 0, t.z), _q.identity(), _s.set(s, trunkH, s)); trunks.setMatrixAt(i, _m4);
    if (wide) _s.set(3.1 * s, 1.2 * s, 3.1 * s); else if (flat) _s.set(2.0 * s, 1.25 * s, 2.0 * s);
    else if (t.sp.m === 'tree_ashoka') _s.set(0.9 * s, 3.2 * s, 0.9 * s); else _s.set(1.45 * s, 1.65 * s, 1.45 * s);
    _m4.compose(_p.set(t.x, trunkH + _s.y * 0.55, t.z), t.q, _s); crowns.setMatrixAt(i, _m4);
    crowns.setColorAt(i, t.leaf);
  });
  root.add(trunks, crowns);

  // ---- the real trees: per model, one instanced mesh per part (bark, leaves, flowers, ...)
  const groups = {};   // model name -> { list: [tree index], parts: [{ im, role }] }
  base.forEach((t, i) => { (groups[t.sp.m] = groups[t.sp.m] || { list: [], parts: [] }).list.push(i); });
  let ready = false;
  Promise.all(Object.keys(groups).map((name) => loadModel(name).then((m) => [name, m]))).then((loaded) => {
    if (loaded.some(([, m]) => !m)) return;   // keep the stand-ins
    for (const [name, model] of loaded) {
      const grp = groups[name];
      let crownTop = 0, crownR = 0;
      for (const part of modelParts(model)) {
        const matName = part.material.name || '';
        const role = part.part === 'flowers' ? 'flowers' : part.part === 'crown' ? 'crown' : matName === 'bark' ? 'bark' : 'other';
        const leafy = (role === 'crown' || role === 'flowers') && FLUFF[name];
        const material = leafy ? leafMaterial({ windUniform: WIND, wind: 0.009 }) : part.material.clone();
        if (role !== 'other') material.color.set('#ffffff');   // the instance colour carries the species colour
        if (leafy && role === 'flowers') part.geo = blossoms(part.geo, leafy.size * 0.42);
        else if (leafy) part.geo = fluff(part.geo, { ...leafy, cover: leafy.cover * (isTouch ? 0.65 : 1), size: leafy.size * (isTouch ? 1.15 : 1), max: isTouch ? 200 : 420 });
        else if (role === 'crown' || role === 'flowers') addWind(material, name === 'tree_tala' || name === 'palm' ? 0.012 : 0.009);
        const im = new THREE.InstancedMesh(part.geo, material, grp.list.length);
        im.castShadow = true; im.receiveShadow = role !== 'crown' && role !== 'flowers';   // crowns don't self-shadow (cleaner, toy-like)
        im.frustumCulled = false;   // only nearby trees are packed in (below), so the whole-set bounds would be stale
        if (role !== 'other') for (let j = 0; j < grp.list.length; j++) im.setColorAt(j, color.set('#ffffff'));   // colour buffer from the start
        if (role === 'crown') {
          part.geo.computeBoundingBox();
          const bb = part.geo.boundingBox;
          crownTop = Math.max(crownTop, bb.max.y); crownR = Math.max(crownR, bb.max.x, -bb.min.x, bb.max.z, -bb.min.z);
        }
        grp.parts.push({ im, role });
        root.add(im);
      }
      grp.crownTop = crownTop; grp.crownR = crownR;
    }
    // a soft pool of shade under every crown (the sun's shadow alone leaves trees looking pasted on)
    const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shadePoolMat(), n);
    base.forEach((t, i) => {
      const r = groups[t.sp.m].crownR * t.sx * 0.8;
      _m4.compose(_p.set(t.x, 0.07, t.z), _q.identity(), _s.set(r, 1, r)); pool.setMatrixAt(i, _m4);
    });
    pool.renderOrder = 1; root.add(pool);
    trunks.visible = false; crowns.visible = false;
    ready = true; packed = null;
  });

  // Only trees near the camera's target are drawn (and cast shadows): cheap enough for phones.
  // Re-packed when the view moves on; also shrinks trees that would hide the cycle (ducking).
  let packed = null;
  function place(t, sc, im, slot, ducked) {
    const k = ducked ? t.k : 1;
    if (ducked) {   // shrink the crown down towards the trunk top
      const g = groups[t.sp.m];
      _m4.compose(_p.set(t.x, g.crownTop * t.sy * (1 - k) * 0.45, t.z), t.q, _s.set(t.sx * k, t.sy * (0.35 + 0.65 * k), t.sx * k));
    } else _m4.compose(_p.set(t.x, 0, t.z), t.q, _s.set(t.sx * sc, t.sy * sc, t.sx * sc));
    im.setMatrixAt(slot, _m4);
  }
  function pack(cx, cz, R) {
    for (const grp of Object.values(groups)) {
      const counts = {};
      for (const { im, role } of grp.parts) {
        let j = 0;
        for (const i of grp.list) {
          const t = base[i];
          if (Math.abs(t.x - cx) > R || Math.abs(t.z - cz) > R || (t.x - cx) ** 2 + (t.z - cz) ** 2 > R * R) { if (role === 'crown') t.slot = -1; continue; }
          if (role === 'flowers' && !t.bloom) continue;
          place(t, 1, im, j, role === 'crown' || role === 'flowers');
          if (role === 'crown') { im.setColorAt(j, t.leaf); t.slot = j; t.crownIm = im; }
          else if (role === 'flowers') { im.setColorAt(j, color.set(t.sp.fl)); t.flowerSlot = j; t.flowerIm = im; }
          else if (role === 'bark') im.setColorAt(j, color.set(t.sp.bark));
          j++;
        }
        im.count = j; counts[role] = j;
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
    }
    packed = { cx, cz, R };
    // far trees: everything outside the detailed radius, as one simple crown each (one draw call)
    let j = 0;
    for (let i = 0; i < base.length; i++) {
      const t = base[i];
      if (Math.abs(t.x - cx) <= R * 0.92 && Math.abs(t.z - cz) <= R * 0.92 && (t.x - cx) ** 2 + (t.z - cz) ** 2 <= (R * 0.92) ** 2) continue;
      const r = farR[i];
      if (farMax && ((t.x - cx) ** 2 + (t.z - cz) ** 2 > farMax * farMax)) continue;   // lost in the haze anyway
      _m4.compose(_p.set(t.x, r * 1.25, t.z), t.q, _s.set(r, r * 0.86, r)); far.setMatrixAt(j, _m4); far.setColorAt(j, t.leaf); j++;
    }
    far.geometry = isTouch && j > 1600 ? farLow : farHigh;
    far.count = j; far.instanceMatrix.needsUpdate = true; if (far.instanceColor) far.instanceColor.needsUpdate = true;
  }
  const farR = trees.map((t) => Math.max(1.2, t[2] * 0.9));
  const farHigh = farCrown(isTouch ? 1 : 2), farLow = farCrown(0); let farMax = 0;
  const far = new THREE.InstancedMesh(farHigh, leafMaterial({ cards: false, windUniform: WIND }), trees.length);
  far.count = 0; far.frustumCulled = false; far.receiveShadow = false; far.castShadow = false;
  far.setColorAt(0, new THREE.Color());
  root.add(far);

  const seg = new THREE.Vector3(), rel = new THREE.Vector3();
  function update(cam, px, pz, dt, eye) {
    if (!ready || !cam) return;
    const R = Math.min(420, Math.max(32 + 2.3 * Math.max(10, cam.y), eye.horizon * (eye.touch ? 70 : 110)));
    farMax = cam.y < 40 ? 300 : 0;
    if (!packed || Math.hypot(px - packed.cx, pz - packed.cz) > 7 || Math.abs(R - packed.R) > packed.R * 0.12) pack(px, pz, R * 1.1);
    // ducking: trees between the camera and the cycle shrink out of the way, and grow back after
    seg.set(px - cam.x, eye.eyeY - cam.y, pz - cam.z);
    const L2 = seg.lengthSq() || 1, near = cam.y < 9 ? -1 : 0.2;   // a low camera also clears the crown it is inside
    for (const grp of Object.values(groups)) {
      const cy = grp.crownTop * 0.7;
      for (const i of grp.list) {
        const t = base[i];
        if (t.slot < 0) continue;
        if (Math.abs(t.x - px) > 26 || Math.abs(t.z - pz) > 26) { if (t.k === 1) continue; }
        rel.set(t.x - cam.x, cy * t.sy - cam.y, t.z - cam.z);
        const u = Math.max(0, Math.min(1, rel.dot(seg) / L2));
        const d = rel.addScaledVector(seg, -u).length();
        const want = d < grp.crownR * t.sx * 0.0 && u > near ? 0.22 : 1;   // crowns no longer shrink: they thin out in the shader (LEAF.see)
        if (Math.abs(want - t.k) < 0.01) continue;
        t.k += (want - t.k) * Math.min(1, dt * 6);
        if (Math.abs(want - t.k) < 0.01) t.k = want;
        place(t, 1, t.crownIm, t.slot, true); t.crownIm.instanceMatrix.needsUpdate = true;
        if (t.flowerIm && t.bloom && t.flowerSlot !== undefined) { place(t, 1, t.flowerIm, t.flowerSlot, true); t.flowerIm.instanceMatrix.needsUpdate = true; }
      }
    }
  }

  // trees that drop petals right now (for the falling-petal effect)
  const shedding = base.filter((t) => t.bloom && t.sp.petals).map((t) => ({ x: t.x, z: t.z, y: 4.2 * t.sy, r: 2.4 * t.sx, color: t.sp.fl }));
  return { shedding, colliders, update };
}

function buildPetals(root, trees) {
  if (!trees.length) return () => {};
  const N = Math.min(160, 30 + trees.length * 4);
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.22, 0.15), new THREE.MeshBasicMaterial({ color: '#ffffff', side: THREE.DoubleSide }), N);
  const state = [];
  function respawn(p, randomY) {
    const t = p.tree;
    const a = Math.random() * Math.PI * 2, d = Math.random() * t.r;
    p.x = t.x + Math.cos(a) * d; p.z = t.z + Math.sin(a) * d;
    p.y = randomY ? Math.random() * t.y : t.y;
    p.vy = 0.5 + Math.random() * 0.5;
  }
  const c = new THREE.Color();
  for (let i = 0; i < N; i++) {
    state.push({ tree: trees[i % trees.length], phase: Math.random() * 10, spin: Math.random() * 6 });
    respawn(state[i], true);
    m.setColorAt(i, c.set(state[i].tree.color));
  }
  root.add(m);
  const e = new THREE.Euler();
  return (dt, time) => {
    for (let i = 0; i < N; i++) {
      const p = state[i];
      p.y -= p.vy * dt;
      p.x += Math.sin(time * 1.3 + p.phase) * 0.6 * dt;
      p.z += 0.25 * dt;
      if (p.y < 0.03) { p.y = 0.03; p.vy = 0; p.rest = (p.rest || 0) + dt; if (p.rest > 4) { p.rest = 0; respawn(p, false); } }
      e.set(p.vy ? time * 2 + p.spin : -Math.PI / 2, p.vy ? p.spin + time : p.spin, 0);
      _q.setFromEuler(e);
      _m4.compose(_p.set(p.x, p.y, p.z), _q, _s.set(1, 1, 1));
      m.setMatrixAt(i, _m4);
    }
    m.instanceMatrix.needsUpdate = true;
  };
}

// ---------------------------------------------------------------- sky + clouds
export const SKY = { paint: null };
const SUN_DIR = new THREE.Vector3(-58, 58, -16).normalize();   // same as SUN_OFFSET in src/main.js
function buildSky(scene) {
  const U = { top: { value: new THREE.Color('#5fb4ea') }, hor: { value: new THREE.Color('#fbeedd') }, haze: { value: new THREE.Color('#eee3cd') },
    sun: { value: new THREE.Color('#ffd9a6') }, dir: { value: SUN_DIR }, night: { value: 0 } };
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 32, 20), new THREE.ShaderMaterial({
    uniforms: U, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 top, hor, haze, sun, dir; uniform float night; varying vec3 vD;
      float hash(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      void main(){
        vec3 d = normalize(vD); float h = max(d.y, 0.0), s = max(dot(d, dir), 0.0);
        vec3 c = mix(hor, top, pow(smoothstep(0.0, 0.75, h), 0.6));
        c = mix(haze, c, smoothstep(0.0, 0.13, d.y));                       // melts into the fog at the horizon
        c += sun * (pow(s, 5.0) * 0.16 + pow(s, 40.0) * 0.3) * (1.0 - night * 0.7);
        c += sun * smoothstep(0.9985, 0.9991, s) * mix(1.6, 0.9, night);    // the sun (or moon) itself
        if (night > 0.3) { vec3 q = floor(d * 170.0); float r = hash(q); vec3 f = fract(d * 170.0) - 0.5; c += step(0.9965, r) * smoothstep(0.35, 0.0, length(f)) * (night - 0.3) * smoothstep(0.05, 0.3, h) * 1.1; }
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
  sky.frustumCulled = false; sky.renderOrder = -10; scene.add(sky);
  // plump toy clouds with flat bottoms, drifting in a wide ring round the campus
  const cm = new THREE.MeshLambertMaterial({ color: '#ffffff', fog: false, emissive: '#dfe9f5', emissiveIntensity: 0.42 });
  const puff = (seed) => {
    const parts = []; let x = -9;
    for (let j = 0; j < 7; j++) {
      const k = Math.sin(seed * 3.1 + j * 2.3), r = 2.6 + (1 - Math.abs(j - 3) / 3.4) * 3.6 + k * 0.9;
      parts.push(new THREE.IcosahedronGeometry(r, 3).translate(x, r * 0.42, k * 2.6)); x += 2.3 + r * 0.32;
    }
    const g = mergeGeometries(parts), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, p.getY(i) * 0.12);
    return g;
  };
  const clouds = new THREE.Group();
  for (let i = 0; i < 14; i++) {
    const m = new THREE.Mesh(puff(i), cm), a = (i / 14) * Math.PI * 2 + Math.sin(i * 5) * 0.2, R = 230 + ((i * 37) % 5) * 45, k = 1.5 + ((i * 13) % 4) * 0.45;
    m.position.set(Math.cos(a) * R, 78 + ((i * 29) % 6) * 13, Math.sin(a) * R); m.rotation.y = -a + Math.PI / 2; m.scale.set(k * 1.15, k * 0.8, k); clouds.add(m);
  }
  scene.add(clouds);
  // day/night (src/daynight.js) repaints the sky
  SKY.paint = (topHex, horHex, cloudK, hazeHex, sunHex, night) => {
    U.top.value.set(topHex); U.hor.value.set(horHex); U.haze.value.set(hazeHex || horHex); if (sunHex) U.sun.value.set(sunHex); U.night.value = night || 0;
    cm.color.setScalar(0.2 + 0.8 * cloudK); cm.emissive.set(horHex); cm.emissiveIntensity = 0.12 + 0.34 * cloudK;
  };
  // clouds and sky travel with the camera; the clouds hide when it rises above them (map view, zoomed far out)
  return (dt, cam, high) => { clouds.rotation.y += dt * 0.003; clouds.visible = !high; if (cam) { sky.position.set(cam.x, 0, cam.z); clouds.position.set(cam.x * 0.85, 0, cam.z * 0.85); } };
}

// ---------------------------------------------------------------- main entry
export function buildWorld(scene) {
  const root = new THREE.Group();
  scene.add(root);
  ground(root);
  roadNetwork(root);

  // soft dark ring at the foot of every building (contact shadow)
  const ao = mergeGeometries(buildings.filter((b) => b.kind !== 'construction').map((b) => contactShadowGeo(b.poly, 1.1)));
  const aoMesh = new THREE.Mesh(ao, contactShadowMat()); aoMesh.position.y = 0.06; aoMesh.renderOrder = 1; root.add(aoMesh);

  // buildings (one group, so the camera can see through whatever blocks the view)
  const b = buildBuildings(buildings);
  root.add(b.group, b.lodGroup);

  const grass = buildGrass(root);
  const props = buildProps(root);
  const { shedding, colliders: treeColliders, update: updateTrees } = buildTrees(root);
  const updatePetals = buildPetals(root, shedding);
  const updateSky = buildSky(scene);
  const updateLabels = buildLabels(scene, buildings, lawns);

  const colliders = {
    polys: [...buildings.map((bb) => bb.poly), ...props.polys, ...b.polys].map((poly) => {
      const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
      return { poly, minX: Math.min(...xs), maxX: Math.max(...xs), minZ: Math.min(...zs), maxZ: Math.max(...zs) };
    }),
    circles: [...treeColliders, ...props.colliders],
  };

  return {
    colliders,
    buildingsGroup: b.group,
    // returns the name of the building the cycle is next to (or null)
    // eye: { horizon: 0..1 how much of the horizon shows, eyeY: height of what the camera follows, touch }
    update(dt, time, px, pz, cam, labelRange = 1, eye = { horizon: 0, eyeY: 1 }) {
      WIND.value = time; updatePetals(dt, time); updateSky(dt, cam, !!cam && cam.y > 66 + eye.eyeY); b.update(dt, time);
      const reach = Math.max(labelRange, 1 + eye.horizon * (eye.touch ? 0.35 : 0.9));
      b.setNear(px, pz, reach); props.update(px, pz, labelRange);
      if (cam) updateTrees(cam, px, pz, dt, eye);
      grass.update(time, px, pz, eye.reach || 60, eye.onGround, eye.px || 600, 0.35 + 0.65 * LEAF.light.value);
      return updateLabels(px, pz, labelRange, 1 - 0.62 * eye.horizon);
    },
  };
}
