// Loads the .glb models made by blender/ (see blender/kit.py and blender/make_all.py).
// Every model is optional: if a file is missing or fails to load, the game keeps its
// hand-coded version, so the ride always works.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { heritage } from './heritage.js?v=270102215313';
import { signBoard } from './kit.js?v=270102215313';

export const MODEL_VERSION = '17';
const loader = new GLTFLoader();
const cache = new Map();
let pending = 0;
export const modelsBusy = () => pending > 0;

function prepare(root) {
  const signs = [];
  root.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true; o.receiveShadow = true;
      const m = o.material;
      if (m && m.isMeshStandardMaterial) { m.flatShading = true; heritage(m); m.needsUpdate = true; }
    }
    if (o.userData && o.userData.sign) signs.push(o);
  });
  for (const o of signs) {
    const { sign, w, h, bg, fg, yaw } = o.userData;
    const s = signBoard(sign, w, h, { bg, fg, size: Math.round(Math.min(90, 60 * Math.max(1, h / 0.7))) });
    s.rotation.y = THREE.MathUtils.degToRad(yaw || 0);
    o.add(s);
  }
  return root;
}

// models/list.json names the models that exist (written by blender/make_all.py)
const listP = fetch(`models/list.json?v=${Date.now()}`).then((r) => r.json()).catch(() => []);

// Resolves to the model's scene (a fresh copy each call) or null.
export async function loadModel(name) {
  if (!(await listP).includes(name)) return null;
  if (!cache.has(name)) {
    pending++;
    cache.set(name, new Promise((resolve) => {
      const done = (g) => { pending--; resolve(g.scene); };
      const fail = (e) => { pending--; console.warn('[models] could not load', name, e && e.message); resolve(null); };
      // GitHub Pages and local servers get the .glb; preview hosts that can't serve .glb get the JSON copy,
      // which is turned back into a .glb here (its inlined data: buffer may be blocked by the host)
      const glbHost = /github\.io$|localhost|127\.0\.0\.1/.test(location.hostname);
      if (glbHost) loader.load(`models/${name}.glb?v=${MODEL_VERSION}`, done, undefined, fail);
      else fetch(`models/json/${name}.gltf.json?v=${MODEL_VERSION}`).then((r) => r.json()).then((gltf) => {
        loader.parse(jsonToGlb(gltf), '', done, fail);
      }).catch(fail);
    }));
  }
  return cache.get(name).then((scene) => (scene ? prepare(scene.clone(true)) : null));
}

function jsonToGlb(gltf) {
  const uri = gltf.buffers[0].uri;
  const bin = Uint8Array.from(atob(uri.slice(uri.indexOf(',') + 1)), (c) => c.charCodeAt(0));
  delete gltf.buffers[0].uri;
  let json = new TextEncoder().encode(JSON.stringify(gltf));
  const pad = (n) => (4 - (n % 4)) % 4;
  const jl = json.length + pad(json.length), bl = bin.length + pad(bin.length);
  const out = new Uint8Array(12 + 8 + jl + 8 + bl);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, 0x46546c67, true); dv.setUint32(4, 2, true); dv.setUint32(8, out.length, true);
  dv.setUint32(12, jl, true); dv.setUint32(16, 0x4e4f534a, true);
  out.set(json, 20); out.fill(0x20, 20 + json.length, 20 + jl);
  dv.setUint32(20 + jl, bl, true); dv.setUint32(24 + jl, 0x004e4942, true);
  out.set(bin, 28 + jl);
  return out.buffer;
}

// Geometry + material of each mesh in a model, baked into model space (for instancing).
export function modelParts(scene) {
  const parts = [];
  scene.updateMatrixWorld(true);
  scene.traverse((o) => {
    if (!o.isMesh) return;
    const geo = o.geometry.clone().applyMatrix4(o.matrixWorld);
    let top = o; while (top.parent && top.parent !== scene) top = top.parent;
    // part: the model's own node it belongs to, one level under the model's root (e.g. a tree's
    // 'trunk', 'crown' or 'flowers'); a mesh of several materials sits one level lower still
    let part = o; while (part.parent && part.parent !== top && part.parent !== scene) part = part.parent;
    // (three.js keeps the file's own node name in userData.name; .name may get a "_1" added)
    const nm = (part.userData && part.userData.name) || part.name.replace(/_\d+$/, '');
    parts.push({ geo, material: o.material, node: top.name, part: nm });
  });
  return parts;
}

export function findNode(scene, name) {
  let hit = null;
  scene.traverse((o) => { if (!hit && o.name === name) hit = o; });
  return hit;
}

// Many copies of one model as instanced meshes (one draw call per part). matrices: THREE.Matrix4[]
export async function instanceModel(root, name, matrices) {
  const m = await loadModel(name);
  if (!m || !matrices.length) return null;
  return modelParts(m).map((p) => {
    const im = new THREE.InstancedMesh(p.geo, p.material, matrices.length);
    matrices.forEach((mm, i) => im.setMatrixAt(i, mm));
    im.castShadow = true; im.receiveShadow = true;
    root.add(im);
    return im;
  });
}
