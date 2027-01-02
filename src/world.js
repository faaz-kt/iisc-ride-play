// Builds the campus: ground, lawns, roads, every building, trees, falling gulmohar petals,
// small props, floating name boards, sky and clouds.
// Everything is in GAME UNITS (1 unit = 2 real metres); src/data.js already holds them that way.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { buildings, lawns, treeSpecies, groundTex, BOUNDS } from './data.js?v=270102215313';
import { trees } from './art.js?v=270102215313';
import { pointInPoly } from './util.js?v=270102215313';
import { loadGround } from './ground.js?v=270102215313';
import { mat, flatMat, contactShadowGeo, contactShadowMat } from './kit.js?v=270102215313';
import { buildBuildings } from './buildings.js?v=270102215313';
import { buildProps } from './props.js?v=270102215313';
import { buildLabels } from './labels.js?v=270102215313';
import { fluff, blossoms, leafMaterial, farCrown, seeThrough, barkMaterial, SEE_THROUGH } from './foliage.js?v=270102215313';
import { buildFacades } from './facades.js?v=270102215313';
import { buildWays } from './ways.js?v=270102215313';
import { buildGreens } from './greens.js?v=270102215313';
import { buildNightLights } from './heritage.js?v=270102215313';
import { buildGrass } from './grass.js?v=270102215313';
import { LEAF } from './foliage.js?v=270102215313';
import { isTouch } from './controls.js?v=270102215313';
import { loadModel, modelParts } from './models.js?v=270102215313';

export const COLORS = {
  grass: '#98c662', grassEdge: '#8cba50', lawn: '#a9d372', dirt: '#c9a777', play: '#e6c995', clay: '#e2b45a',
  road: '#a19a92', roadEdge: '#f3e6d2', foot: '#c98468', highway: '#7a7482', dash: '#fbf6e9', paved: '#cdc5b6', slabs: '#8f897c',
};

const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _p = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

function ground(root, painted) {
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
    painted.then((g) => {
      if (!g) return;
      const gm = new THREE.MeshLambertMaterial({ map: g.map });
      gm.onBeforeCompile = (sh) => {
        sh.vertexShader = 'varying vec2 vW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vW = position.xz;');
        sh.fragmentShader = `varying vec2 vW;
          float gh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
          float gn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1.0, 0.0)), f.x), mix(gh(i + vec2(0.0, 1.0)), gh(i + vec2(1.0, 1.0)), f.x), f.y); }\n` + sh.fragmentShader
          .replace('#include <map_fragment>', `#include <map_fragment>
            { float px = fwidth(vW.x) + fwidth(vW.y), fine = 1.0 - smoothstep(0.03, 0.16, px), mid = 1.0 - smoothstep(0.2, 0.9, px);
              float a = gn(vW * vec2(13.0, 11.0)) * 0.55 + gn(vW * vec2(29.0, 33.0) + 5.0) * 0.45, b = gn(vW * 1.9 + 3.0) * 0.6 + gn(vW * 0.57) * 0.4;
              diffuseColor.rgb *= (1.0 + (a - 0.5) * 0.55 * fine) * (1.0 + (b - 0.5) * 0.26 * mid); }`)
          .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= vec3(1.06, 1.01, 0.88);');
      };
      const m = new THREE.Mesh(geo, gm);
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

// ---------------------------------------------------------------- trees + petals
// Every tree is one of ~20 IISc species (src/data.js treeSpecies; most roads are named after theirs).
// A species = a Blender-made shape (models/tree_*.glb, whose crown faces carry light/dark leaf tones)
// + its leaf, bark and flower colours + the months it flowers in Bengaluru. Flowers appear on the
// real calendar (try ?month=4 for April), and a flowering crown also warms towards the flower colour.
//   m: model, k: size, sx/sy: wider/taller, leaf/bark/fl: colours, bloom: months (0 = Jan),
//   mix: how far the crown turns to the flower colour at full bloom, petals: drops petals
const SPECIES = {
  rain:       { m: ['tree_rain', 'tree_rain2'], k: 0.72, leaf: '#568438', bark: '#4b433b', bloom: [2, 3, 4], fl: '#f7a9cb', mix: 0.08 },
  gulmohar:   { m: ['tree_rain2', 'tree_rain'], k: 0.66, leaf: '#62903a', bark: '#5f5347', bloom: [3, 4, 5], fl: '#ff5520', mix: 0.8, petals: true },
  jacaranda:  { m: 'tree_rain2', k: 0.6, sy: 1.15, leaf: '#5c8a40', bark: '#5d5248', bloom: [2, 3, 4], fl: '#9c7ae6', mix: 0.82, petals: true },
  mango:      { m: 'tree_dome', k: 0.7, leaf: '#2e5a26', bark: '#4d3a2e', bloom: [0, 1], fl: '#eadf9e', mix: 0.06 },
  mahogany:   { m: 'tree_vase', k: 0.68, sy: 1.05, leaf: '#477735', bark: '#443c36' },
  mahua:      { m: 'tree_dome', k: 0.7, sy: 0.95, leaf: '#3a6530', bark: '#4f4238' },
  copperpod:  { m: ['tree_vase', 'tree_rain'], k: 0.74, sx: 1.08, leaf: '#4c7d36', bark: '#51483e', bloom: [3, 4, 5], fl: '#f6c52e', mix: 0.1 },
  tulip:      { m: 'tree_vase', k: 0.64, sx: 0.85, sy: 1.15, leaf: '#3f7034', bark: '#6a5848', bloom: [10, 11, 0, 1, 2], fl: '#ff4b1d', mix: 0, petals: true },
  ashoka:     { m: 'tree_ashoka', k: 0.8, leaf: '#284f24', bark: '#4f4033' },
  eucalyptus: { m: 'tree_tall', k: 0.78, leaf: '#738858', bark: '#e4ddd0' },
  silveroak:  { m: 'tree_tall', k: 0.74, sx: 0.8, leaf: '#5d7550', bark: '#4b4038', bloom: [2, 3], fl: '#f2a72e', mix: 0.35 },
  arjuna:     { m: 'tree_vase', k: 0.76, sx: 1.05, sy: 1.1, leaf: '#4a7638', bark: '#a99f8e' },
  bauhinia:   { m: 'tree_open', k: 0.82, leaf: '#4f823a', bark: '#6a5444', bloom: [9, 10, 11, 0], fl: '#dc86c8', mix: 0.45, petals: true },
  tabebuia:   { m: 'tree_open', k: 0.85, sy: 1.1, leaf: '#456f35', bark: '#6d6259', bloom: [0, 1, 2], fl: '#ff93c6', mix: 0.88, petals: true },
  acacia:     { m: 'tree_open', k: 0.92, sx: 1.12, leaf: '#55713a', bark: '#5e5246' },
  banyan:     { m: 'tree_banyan', k: 0.72, leaf: '#2f5c25', bark: '#7a6a58' },
  kadamba:    { m: 'tree_kadamba', k: 0.7, leaf: '#3a692c', bark: '#6d6050', bloom: [5, 6, 7], fl: '#f4a43a', mix: 0.1 },
  parkia:     { m: 'tree_rain', k: 0.62, sy: 1.3, leaf: '#568438', bark: '#5d5145' },
  slim:       { m: 'tree_slim', k: 1, leaf: '#5b8a3c', bark: '#4f473d' },   // the young woods along the inner roads (src/art.js)
  tala:       { m: 'tree_tala', k: 0.8, leaf: '#3d6832', bark: '#3f3a35' },
  coconut:    { m: 'palm', k: 1.05, leaf: '#4f8036', bark: '#7a6650' },
  pine:       { m: 'tree_pine', k: 1, leaf: '#2b4d38', bark: '#5a4a3e' },
  bare:       { m: 'tree_bare', k: 1, leaf: '#5f7a3a', bark: '#5a4a42' },
  fig:        { m: 'tree_fig', k: 1, leaf: '#2f5530', bark: '#6d6052' },
  bamboo:     { m: 'bamboo', k: 0.8, leaf: '#5a8837', bark: '#9aa84f' },
};
// each model's crown radius and full height (model units), to size a model to a tree's real crown
const MODEL_R = { tree_rain: [4.1, 6.8], tree_rain2: [3.9, 6.8], tree_vase: [3.9, 7.4], tree_slim: [2.3, 7.9], tree_gulmohar: [3.9, 6.1], tree_dome: [3.2, 7.1], tree_ashoka: [1.25, 8.4], tree_tall: [2.75, 11.1],
  tree_open: [2.15, 5.3], tree_banyan: [6.9, 8.2], tree_kadamba: [2.95, 9.5], tree_tala: [1.8, 10.5], tree_pine: [1.3, 15], tree_fig: [4.0, 6.6], tree_bare: [2.9, 3.6], bamboo: [2.85, 6.7], palm: [2.15, 6.0] };
const MAX_H = { pine: 19, fig: 8.5, bare: 6.6, rain: 12.5, mahogany: 11.5, ashoka: 6.5, tala: 8, coconut: 7, bamboo: 6, eucalyptus: 10.5, silveroak: 9.5, kadamba: 9 };   // tallest (game units)
// Bengaluru is green all year, so the campus is too. Only ?month=4 (say) shows what flowers in that month.
const MONTH = (() => { const q = /[?&]month=(\d+)/.exec(location.search); return q ? (Number(q[1]) + 11) % 12 : -1; })();
function bloomOf(sp) {   // 0 (not flowering) .. 1 (peak); the first and last months are half
  const b = sp.bloom; if (!b) return 0;
  const i = b.indexOf(MONTH); if (i < 0) return 0;
  return (i === 0 || i === b.length - 1) && b.length > 2 ? 0.6 : 1;
}

// how each crown is made leafy: card size (model units), how densely, how round (see src/foliage.js)
const FLUFF = {
  tree_rain: { size: 0.86, cover: 1.25, round: 0.3, solid: false, kind: 'fine' }, tree_rain2: { size: 0.86, cover: 1.25, round: 0.3, solid: false, kind: 'fine' },
  tree_vase: { size: 0.8, cover: 1.15, round: 0.3, solid: false }, tree_slim: { size: 0.8, cover: 1.3, round: 0.3, solid: false },
  tree_gulmohar: { size: 1.1, cover: 2.1, round: 0.35 }, tree_dome: { size: 0.9, cover: 2.2, round: 0.22 }, tree_fig: { size: 0.95, cover: 1.9, round: 0.3 },
  tree_open: { size: 0.62, cover: 2.2, round: 0.2, solid: false }, tree_banyan: { size: 1.7, cover: 2.1, round: 0.35 }, tree_kadamba: { size: 1.1, cover: 2.1, round: 0.4 },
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
    sh.uniforms.uSee = LEAF.see; sh.fragmentShader = 'uniform vec4 uSee;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', SEE_THROUGH);   // pines and palms thin out in front of you too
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
    const sp = spOf(i), m = Array.isArray(sp.m) ? sp.m[i % sp.m.length] : sp.m;
    const [mr, mh] = MODEL_R[m] || [3, 7];
    const ks = THREE.MathUtils.clamp(cr / (mr * (sp.sx || 1)), 0.45, Math.min(2.4, (MAX_H[treeSpecies[trees[i][3]]] || 10.5) / (mh * (sp.sy || 1))));
    const sx = ks * (sp.sx || 1), sy = ks * (sp.sy || 1);
    const q = new THREE.Quaternion().setFromAxisAngle(UP, trees[i][4] !== undefined ? trees[i][4] : (i * 2.399) % (Math.PI * 2));
    // each tree a little lighter/darker and warmer/cooler than its neighbours
    const h = Math.sin(i * 12.9898) * 43758.5453, r = h - Math.floor(h);
    const bl = bloomOf(sp);
    const h2 = Math.sin(i * 78.233) * 43758.5453, r2 = h2 - Math.floor(h2);
    color.set(sp.leaf).offsetHSL(-0.018 + (r - 0.5) * 0.05, 0.02 + (r2 - 0.5) * 0.08, 0.05 + (r2 - 0.5) * 0.06);
    if (bl && sp.mix) { flower.set(sp.fl).offsetHSL((r - 0.5) * 0.03, 0, (r2 - 0.5) * 0.08); if (sp.mix > 0.4) color.copy(flower).lerp(_leafC.set(sp.leaf), (1 - sp.mix) * 0.4); else color.lerp(flower, sp.mix * bl); }
    return { x, z, sp, m, sx, sy, ks, q, leaf: color.clone(), bloom: bl };
  });
  const colliders = base.map((t) => ({ x: t.x, z: t.z, r: (t.m === 'tree_banyan' ? 0.8 : 0.3) * t.ks + 0.1 }));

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
    const s = t.ks, wide = t.m === 'tree_rain' || t.m === 'tree_banyan', flat = t.m === 'tree_gulmohar';
    const trunkH = (wide ? 2.8 : 1.9) * s;
    _m4.compose(_p.set(t.x, 0, t.z), _q.identity(), _s.set(s, trunkH, s)); trunks.setMatrixAt(i, _m4);
    if (wide) _s.set(3.1 * s, 1.2 * s, 3.1 * s); else if (flat) _s.set(2.0 * s, 1.25 * s, 2.0 * s);
    else if (t.m === 'tree_ashoka') _s.set(0.9 * s, 3.2 * s, 0.9 * s); else _s.set(1.45 * s, 1.65 * s, 1.45 * s);
    _m4.compose(_p.set(t.x, trunkH + _s.y * 0.55, t.z), t.q, _s); crowns.setMatrixAt(i, _m4);
    crowns.setColorAt(i, t.leaf);
  });
  root.add(trunks, crowns);

  // ---- the real trees: per model, one instanced mesh per part (bark, leaves, flowers, ...)
  const groups = {};   // model name -> { list: [tree index], parts: [{ im, role }] }
  base.forEach((t, i) => { (groups[t.m] = groups[t.m] || { list: [], parts: [] }).list.push(i); });
  let ready = false;
  Promise.all(Object.keys(groups).map((name) => loadModel(name).then((m) => [name, m]))).then((loaded) => {
    if (loaded.some(([, m]) => !m)) return;   // keep the stand-ins
    for (const [name, model] of loaded) {
      const grp = groups[name];
      let crownR = 0;
      const parts = modelParts(model), twoBarks = parts.some((p) => p.part === 'trunk_lo');
      for (const part of parts) {
        const matName = part.material.name || '';
        const role = part.part === 'flowers' ? 'flowers' : part.part === 'crown' ? 'crown' : matName === 'bark' ? 'bark' : 'other';
        const leafy = (role === 'crown' || role === 'flowers') && FLUFF[name], simple = part.part === 'trunk_lo';   // the few-sided trunk of trees further away
        const material = leafy ? leafMaterial({ windUniform: WIND, wind: 0.009, kind: leafy.kind }) : role === 'bark' ? barkMaterial() : part.material.clone();
        if (role === 'bark') { for (const k of ['normal', 'uv', 'color']) part.geo.deleteAttribute(k); part.geo = mergeVertices(part.geo, 1e-3); part.geo.computeVertexNormals(); }   // round, not faceted
        if (role !== 'other') material.color.set('#ffffff');   // the instance colour carries the species colour
        if (role === 'flowers' && !grp.list.some((i) => base[i].bloom)) continue;   // nothing of this kind is in flower
        if (role === 'other') seeThrough(material);
        const solid = part.geo;
        if (leafy && role === 'flowers') part.geo = blossoms(part.geo, leafy.size * 0.42);
        else if (leafy) part.geo = fluff(solid, { ...leafy, cover: leafy.cover * (isTouch ? 0.9 : 1.25), max: isTouch ? 330 : 620 });
        else if (role === 'crown' || role === 'flowers') addWind(material, name === 'tree_tala' || name === 'palm' ? 0.012 : 0.009);
        const im = new THREE.InstancedMesh(part.geo, material, grp.list.length);
        im.castShadow = true; im.receiveShadow = role !== 'crown' && role !== 'flowers';   // crowns don't self-shadow (cleaner, toy-like)
        im.frustumCulled = false;   // only nearby trees are packed in (below), so the whole-set bounds would be stale
        if (role !== 'other') for (let j = 0; j < grp.list.length; j++) im.setColorAt(j, color.set('#ffffff'));   // colour buffer from the start
        if (role === 'crown') {
          part.geo.computeBoundingBox();
          const bb = part.geo.boundingBox;
          crownR = Math.max(crownR, bb.max.x, -bb.min.x, bb.max.z, -bb.min.z);
          if (leafy) {   // a little further away: the same crown with a few big leaf cards
            const im2 = new THREE.InstancedMesh(fluff(solid, leafy.solid === false ? { ...leafy, size: leafy.size * 1.8, cover: 9, max: isTouch ? 64 : 110 } : { ...leafy, size: leafy.size * 1.7, cover: leafy.cover * 0.55, max: isTouch ? 45 : 80 }), material, grp.list.length);
            im2.castShadow = true; im2.frustumCulled = false; for (let j = 0; j < grp.list.length; j++) im2.setColorAt(j, color.set('#ffffff'));
            grp.parts.push({ im: im2, role: 'crown', ring: 1 }); root.add(im2);
          }
        }
        grp.parts.push({ im, role, ring: simple ? 1 : (leafy && role === 'crown') || (role === 'bark' && twoBarks) ? 0 : -1 });
        root.add(im);
      }
      grp.crownR = crownR;
    }
    // a soft pool of shade under every crown (the sun's shadow alone leaves trees looking pasted on)
    const pool = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), shadePoolMat(), n);
    base.forEach((t, i) => {
      const r = groups[t.m].crownR * t.sx * 0.8;
      _m4.compose(_p.set(t.x, 0.07, t.z), _q.identity(), _s.set(r, 1, r)); pool.setMatrixAt(i, _m4);
    });
    pool.renderOrder = 1; root.add(pool);
    trunks.visible = false; crowns.visible = false;
    ready = true; packed = null;
  });

  // Detail follows you: full leaves close by, the same trees with light leaves further out, one soft shape beyond
  // that, and nothing past the haze. Re-packed as you move.
  let packed = null;
  const FULL = isTouch ? 30 : 58;
  function pack(cx, cz, R) {
    for (const [name, grp] of Object.entries(groups)) {
      const slim = name === 'tree_slim', RR = slim ? Math.min(R * R, 74 * 74) : R * R, FF = slim ? FULL * FULL * 0.3 : FULL * FULL;
      for (const { im, role, ring } of grp.parts) {
        let j = 0;
        for (const i of grp.list) {
          const t = base[i], d2 = (t.x - cx) ** 2 + (t.z - cz) ** 2;
          if (d2 > RR || (ring >= 0 && (d2 < FF) !== (ring === 0)) || (role === 'flowers' && !t.bloom)) continue;
          _m4.compose(_p.set(t.x, 0, t.z), t.q, _s.set(t.sx, t.sy, t.sx)); im.setMatrixAt(j, _m4);
          if (role === 'crown') im.setColorAt(j, t.leaf);
          else if (role === 'flowers') im.setColorAt(j, color.set(t.sp.fl));
          else if (role === 'bark') im.setColorAt(j, color.set(t.sp.bark));
          j++;
        }
        im.count = j; im.visible = j > 0;
        im.instanceMatrix.needsUpdate = true;
        if (im.instanceColor) im.instanceColor.needsUpdate = true;
      }
    }
    packed = { cx, cz, R };
    // far trees: everything outside the detailed radius, as one simple crown each (one draw call)
    let j = 0;
    for (let i = 0; i < base.length; i++) {
      const t = base[i]; if (t.m === 'tree_slim') continue;
      if (Math.abs(t.x - cx) <= R * 0.92 && Math.abs(t.z - cz) <= R * 0.92 && (t.x - cx) ** 2 + (t.z - cz) ** 2 <= (R * 0.92) ** 2) continue;
      const r = farR[i];
      if (farMax && ((t.x - cx) ** 2 + (t.z - cz) ** 2 > farMax * farMax)) continue;   // lost in the haze anyway
      _m4.compose(_p.set(t.x, r * 1.25, t.z), t.q, _s.set(r, r * 0.86, r)); far.setMatrixAt(j, _m4); far.setColorAt(j, t.leaf); j++;
    }
    far.geometry = isTouch && j > 1600 ? farLow : farHigh;
    far.count = j; far.instanceMatrix.needsUpdate = true; if (far.instanceColor) far.instanceColor.needsUpdate = true;
  }
  const farR = trees.map((t) => Math.max(1.2, t[2] * 0.9));
  const farHigh = farCrown(isTouch ? 3 : 6), farLow = farCrown(3); let farMax = 0;
  const far = new THREE.InstancedMesh(farHigh, leafMaterial({ cards: false, windUniform: WIND }), trees.length);
  far.count = 0; far.frustumCulled = false; far.receiveShadow = false; far.castShadow = false;
  far.setColorAt(0, new THREE.Color());
  root.add(far);

  function update(cam, px, pz, dt, eye) {
    if (!ready || !cam) return;
    const R = Math.min(420, Math.max(32 + 2.3 * Math.max(10, cam.y), eye.horizon * (eye.touch ? 70 : 110)));
    farMax = cam.y < 40 ? 300 : 0;
    if (!packed || Math.hypot(px - packed.cx, pz - packed.cz) > 7 || Math.abs(R - packed.R / 1.1) > packed.R * 0.12) pack(px, pz, R * 1.1);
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
// Where the sun stands: in the north-east in the morning and the north-west in the afternoon, so the Main Building
// (facing north) is always lit and the fronts on Gulmohar Marg (Library, OPB, facing east) get the morning sun.
// Low at both ends of the day, which gives the long shadows. At night the same lamp is the moon.
export const SUN_OFFSET = new THREE.Vector3(-52, 50, -42);
const SUN_DIR = SUN_OFFSET.clone().normalize();
export function moveSun(h) {
  const st = THREE.MathUtils.smoothstep, east = h < 5.25 ? 0 : 1 - st(h, 11.7, 12.7);
  SUN_OFFSET.set(THREE.MathUtils.lerp(-52, 50, east), 50 - 20 * (1 - st(h, 6.2, 8.6)) * (h > 5.25 ? 1 : 0) - 20 * st(h, 16.2, 18.2) * (1 - st(h, 19, 19.6)), -42).setLength(84);
  SUN_DIR.copy(SUN_OFFSET).normalize();
}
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
  const painted = loadGround();
  ground(root, painted);
  const ways = buildWays(root, WIND);

  // soft dark ring at the foot of every building (contact shadow)
  const ao = mergeGeometries(buildings.filter((b) => b.kind !== 'construction').map((b) => contactShadowGeo(b.poly, 1.1)));
  const aoMesh = new THREE.Mesh(ao, contactShadowMat()); aoMesh.position.y = 0.06; aoMesh.renderOrder = 1; root.add(aoMesh);

  // buildings (one group, so the camera can see through whatever blocks the view)
  const b = buildBuildings(buildings);
  root.add(b.group, b.lodGroup);
  const facades = buildFacades(root, b.plain);

  const grass = buildGrass(root, painted);
  const greens = buildGreens(root, WIND), nightLights = buildNightLights(root);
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
    circles: [...treeColliders, ...props.colliders, ...ways.colliders],
  };

  return {
    colliders, plain: b.plain, hideBlocks: (names) => facades.hide(names), labelAt: (ray) => updateLabels.at(ray),
    buildingsGroup: b.group,
    // returns the place the cycle is next to (see src/labels.js), or null
    // eye: { horizon: 0..1 how much of the horizon shows, eyeY: height of what the camera follows, touch }
    update(dt, time, px, pz, cam, labelRange = 1, eye = { horizon: 0, eyeY: 1 }) {
      WIND.value = time; updatePetals(dt, time); updateSky(dt, cam, !!cam && cam.y > 66 + eye.eyeY); b.update(dt, time);
      const reach = Math.max(labelRange, 1 + eye.horizon * (eye.touch ? 0.35 : 0.9));
      b.setNear(px, pz, reach); props.update(px, pz, labelRange); greens.update(px, pz); ways.update(px, pz, labelRange > 1.6); facades.update(px, pz, labelRange > 2); nightLights();
      if (cam) updateTrees(cam, px, pz, dt, eye);
      grass.update(time, px, pz, eye.reach || 60, eye.onGround, eye.px || 600, 0.35 + 0.65 * LEAF.light.value);
      return updateLabels(px, pz, labelRange, 1 - 0.62 * eye.horizon, cam, eye.names !== false);
    },
  };
}
