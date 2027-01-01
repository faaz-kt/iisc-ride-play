// Leafy crowns. The tree models are lumpy low-poly blobs; here each crown is rounded off and covered with
// stylised leaf cards, so it reads as a soft toy tree (in the spirit of Bruno Simon's garden) instead of a
// cut stone. Built once per tree model when it loads; every tree of that model shares the result.
import * as THREE from 'three';

export const LEAF = { light: { value: 1 }, see: { value: new THREE.Vector4(0, 0, 0, 0) } };   // how bright the day is (src/daynight.js), for light glowing through leaves

// One picture for everything: left half a sprig of leaves, right half plain white (for the solid inside).
// 'round': small round leaves. 'fine': the feathery leaves of rain trees, gulmohars and their cousins.
const _tex = {};
export function leafTexture(kind = 'round') {
  if (_tex[kind]) return _tex[kind];
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(272, 0, 240, 256);
  const R = rnd(11);
  const leaf = (px, py, r, k, turn, t) => { x.save(); x.translate(px, py); x.rotate(turn); x.fillStyle = `rgb(${t},${t},${t})`; x.beginPath(); x.ellipse(0, 0, r, r * k, 0, 0, Math.PI * 2); x.fill(); x.restore(); };
  if (kind === 'fine') {   // curved stems with pairs of little leaflets, spreading from the middle
    for (let i = 0; i < 30; i++) {
      let a = R() * 6.283; const d0 = Math.pow(R(), 0.8) * 62; let px = 128 + Math.cos(a) * d0, py = 128 + Math.sin(a) * d0; a += (R() - 0.5) * 1.6;
      const n = 9 + Math.floor(R() * 5), curl = (R() - 0.5) * 0.16, t = Math.round(196 + (i / 30) * 59);
      for (let k = 0; k < n; k++) {
        px += Math.cos(a) * 7; py += Math.sin(a) * 7; a += curl; if (Math.hypot(px - 128, py - 128) > 112) break;
        const r = 10.5 * (1 - 0.45 * k / n); for (const sd of [-1, 1]) leaf(px + Math.cos(a + sd * 1.25) * r * 0.85, py + Math.sin(a + sd * 1.25) * r * 0.85, r, 0.4, a + sd * 1.05, Math.min(255, t + Math.floor(R() * 14)));
      }
    }
  } else for (let i = 0; i < 150; i++) {   // a loose handful of small round leaves, thick in the middle and scattered at the rim
    const a = R() * Math.PI * 2, d = Math.pow(R(), 0.62) * 108, r = 11 + R() * 8, t = Math.round(198 + (i / 150) * 57);
    leaf(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, 0.62, R() * 6.3, t);
  }
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4;
  return (_tex[kind] = tx);
}

function rnd(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

// Turns a flat-faceted crown into a smooth core plus leaf cards.
// opt: size (card width, model units), cover (how densely), round (0 = follow the lumps, 1 = one ball), seed,
// solid (false: only leaves, so the sky and the branches show through)
export function fluff(geo, { size = 1, cover = 1.2, round = 0.45, seed = 7, max = 260, solid = true } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position, col = g.attributes.color;
  const n = pos.count, R = rnd(seed);
  g.computeBoundingBox();
  const bb = g.boundingBox, mid = bb.getCenter(new THREE.Vector3()); mid.y = bb.min.y + (bb.max.y - bb.min.y) * 0.3;
  const half = bb.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  const A = new THREE.Vector3(), B = new THREE.Vector3(), Cc = new THREE.Vector3(), N = new THREE.Vector3(), E1 = new THREE.Vector3(), E2 = new THREE.Vector3();
  // welded normals and tones
  const weld = new Map(), key = (i) => `${Math.round(pos.getX(i) * 50)},${Math.round(pos.getY(i) * 50)},${Math.round(pos.getZ(i) * 50)}`;
  const tris = []; let area = 0;
  for (let i = 0; i < n; i += 3) {
    A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); Cc.fromBufferAttribute(pos, i + 2);
    N.crossVectors(E1.subVectors(B, A), E2.subVectors(Cc, A)); const ar = N.length() / 2; area += ar; tris.push([i, area]);
    const tone = col ? [col.getX(i), col.getY(i), col.getZ(i)] : [1, 1, 1];
    for (let k = 0; k < 3; k++) { const w = weld.get(key(i + k)) || weld.set(key(i + k), [0, 0, 0, 0, 0, 0, 0]).get(key(i + k)); w[0] += N.x; w[1] += N.y; w[2] += N.z; w[3] += tone[0] * ar; w[4] += tone[1] * ar; w[5] += tone[2] * ar; w[6] += ar; }
  }
  const ball = new THREE.Vector3();
  const normalAt = (p, w, out) => {
    out.set(w[0], w[1], w[2]).normalize();
    ball.set((p.x - mid.x) / half.x, (p.y - mid.y) / half.y, (p.z - mid.z) / half.z).normalize();
    return out.lerp(ball, round).normalize();
  };
  const cards = Math.min(max, Math.round((area / (size * size)) * cover));
  const P = [], NN = [], UV = [], CO = [];
  const p = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n && solid; i++) {   // the solid inside, pulled in a little under the leaves
    p.fromBufferAttribute(pos, i); const w = weld.get(key(i)); normalAt(p, w, q);
    P.push(p.x - q.x * size * 0.1, p.y - q.y * size * 0.1, p.z - q.z * size * 0.1); NN.push(q.x, q.y, q.z); UV.push(0.8, 0.5);
    const k = 0.86; CO.push(w[3] / w[6] * k, w[4] / w[6] * k, w[5] / w[6] * k);
  }
  const u = new THREE.Vector3(), v = new THREE.Vector3(), f = new THREE.Vector3(), w3 = [0, 0, 0, 0, 0, 0, 0];
  for (let c = 0; c < cards; c++) {
    const at = ((c + R()) / cards) * area; let lo = 0, hi = tris.length - 1;
    while (lo < hi) { const m = (lo + hi) >> 1; if (tris[m][1] < at) lo = m + 1; else hi = m; }
    const i = tris[lo][0]; let a = R(), b = R(); if (a + b > 1) { a = 1 - a; b = 1 - b; }
    A.fromBufferAttribute(pos, i); B.fromBufferAttribute(pos, i + 1); Cc.fromBufferAttribute(pos, i + 2);
    p.copy(A).multiplyScalar(1 - a - b).addScaledVector(B, a).addScaledVector(Cc, b);
    w3.fill(0); for (let k = 0; k < 3; k++) { const w = weld.get(key(i + k)), wt = (k === 0 ? 1 - a - b : k === 1 ? a : b) / w[6]; for (let m = 0; m < 6; m++) w3[m] += w[m] * wt; }
    normalAt(p, w3, q);
    // some cards lie flat on the crown, others stand up so the outline is leafy too
    f.copy(q); const tilt = c % 2 ? 0.45 : 1.15; f.x += (R() - 0.5) * 2 * tilt; f.y += (R() - 0.5) * 2 * tilt; f.z += (R() - 0.5) * 2 * tilt; f.normalize();
    u.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(f).normalize(); v.crossVectors(f, u);
    const s = size * (0.75 + R() * 0.5) * 0.62; p.addScaledVector(q, size * 0.06);
    const t = 0.94 + R() * 0.2, warm = R() * 0.1;
    const cr = w3[3] * t * (1 + warm), cg = w3[4] * t, cb = w3[5] * t * (1 - warm);
    for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
      P.push(p.x + (u.x * su + v.x * sv) * s, p.y + (u.y * su + v.y * sv) * s, p.z + (u.z * su + v.z * sv) * s);
      NN.push(q.x, q.y, q.z); UV.push(0.004 + (su + 1) * 0.246, (sv + 1) / 2); CO.push(cr, cg, cb);
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); out.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3));
  out.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); out.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3));
  return out;
}

// The models' blossoms are little gems (8 triangles each); this swaps each for a puff of petal-sized cards.
export function blossoms(geo, size = 0.5) {
  const g = geo.index ? geo.toNonIndexed() : geo, pos = g.attributes.position, R = rnd(5), P = [], NN = [], UV = [], CO = [];
  const c = new THREE.Vector3(), v = new THREE.Vector3(), f = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3();
  g.computeBoundingBox(); const mid = g.boundingBox.getCenter(new THREE.Vector3()), n = new THREE.Vector3();
  for (let i = 0; i + 23 < pos.count; i += 24) {
    c.set(0, 0, 0); for (let k = 0; k < 24; k++) c.add(v.fromBufferAttribute(pos, i + k)); c.divideScalar(24);
    n.subVectors(c, mid); n.y = Math.abs(n.y) + 0.6; n.normalize();
    for (let k = 0; k < 3; k++) {
      f.set(R() - 0.5, R() - 0.2, R() - 0.5).addScaledVector(n, 0.7).normalize(); u.set(R() - 0.5, R() - 0.5, R() - 0.5).cross(f).normalize(); w.crossVectors(f, u);
      const s = size * (0.7 + R() * 0.6), t = 0.85 + R() * 0.3;
      for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        P.push(c.x + (u.x * a + w.x * b) * s, c.y + (u.y * a + w.y * b) * s, c.z + (u.z * a + w.z * b) * s); NN.push(n.x, n.y, n.z); UV.push(0.004 + (a + 1) * 0.246, (b + 1) / 2); CO.push(t, t, t);
      }
    }
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(NN, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); o.setAttribute('color', new THREE.Float32BufferAttribute(CO, 3));
  return o;
}

// Trees between the camera and the rider thin out in a soft circle, and any tree right in front of the camera goes
// altogether, so you always see where you are going. Leaves and trunks share this.
// uSee: centre on the screen (pixels), radius (pixels), distance to the rider
export const SEE_THROUGH = `#include <clipping_planes_fragment>
        float depthHere = vViewPosition.z;
        float hide = uSee.z > 0.0 && depthHere < uSee.w ? 1.0 - smoothstep(uSee.z * 0.72, uSee.z, length(gl_FragCoord.xy - uSee.xy)) : 0.0;
        if (uSee.z > 0.0) hide = max(hide, 1.0 - smoothstep(uSee.w * 0.45, uSee.w * 0.66, depthHere));
        hide = max(hide, 1.0 - smoothstep(1.5, 4.0, depthHere));
        if (hide > 0.0 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) < hide) discard;`;
export function seeThrough(material) {
  material.onBeforeCompile = (sh) => { sh.uniforms.uSee = LEAF.see; sh.fragmentShader = 'uniform vec4 uSee;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', SEE_THROUGH); };
  material.customProgramCacheKey = () => 'see';
  return material;
}

// Bark: dark and light streaks running up the trunk, paler lichen patches low down.
export function barkMaterial() {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff' });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uSee = LEAF.see;
    sh.vertexShader = 'varying vec3 vB;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = position;');
    sh.fragmentShader = `uniform vec4 uSee; varying vec3 vB;
      float bh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float bn(vec2 p){ vec2 i = floor(p), f = p - i; f = f * f * (3.0 - 2.0 * f); return mix(mix(bh(i), bh(i + vec2(1.0, 0.0)), f.x), mix(bh(i + vec2(0.0, 1.0)), bh(i + vec2(1.0, 1.0)), f.x), f.y); }\n` + sh.fragmentShader
      .replace('#include <clipping_planes_fragment>', SEE_THROUGH)
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float s = bn(vec2((vB.x + vB.z * 0.8) * 9.0, vB.y * 1.3)) * 0.6 + bn(vec2((vB.x - vB.z) * 19.0, vB.y * 3.1)) * 0.4;
          diffuseColor.rgb *= 0.62 + 0.76 * s;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.20, 0.23, 0.13), smoothstep(0.6, 0.78, bn(vB.xz * 3.1 + vB.y * 1.7)) * (1.0 - smoothstep(1.2, 3.4, vB.y)) * 0.55); }`);
  };
  m.customProgramCacheKey = () => 'bark';
  return m;
}

// Leaves are lit softly: light wraps round the crown and glows through it, so the far side is green, not black.
export function leafMaterial({ cards = true, wind = 0.009, windUniform, kind = 'round' } = {}) {
  const m = new THREE.MeshLambertMaterial({ color: '#ffffff', vertexColors: true, side: cards ? THREE.DoubleSide : THREE.FrontSide });
  if (cards) { m.map = leafTexture(kind); m.alphaTest = kind === 'fine' ? 0.34 : 0.4; }
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uWind = windUniform; sh.uniforms.uLeafLight = LEAF.light; sh.uniforms.uSee = LEAF.see;
    sh.vertexShader = 'uniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      #ifdef USE_INSTANCING
        vec2 wp = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
      #else
        vec2 wp = vec2(0.0);
      #endif
      float wk = max(position.y - 1.2, 0.0) * ${wind.toFixed(4)};
      transformed.x += sin(uWind * 1.6 + wp.x * 0.31 + wp.y * 0.23 + position.y * 0.7) * wk;
      transformed.z += cos(uWind * 1.25 + wp.x * 0.19 - wp.y * 0.29 + position.x * 0.6) * wk * 0.7;
      transformed += normal * sin(uWind * 3.1 + position.x * 5.0 + position.z * 4.0 + wp.x) * ${cards ? '0.022' : '0.0'};`);
    sh.fragmentShader = 'uniform float uLeafLight; uniform vec4 uSee;\n' + sh.fragmentShader
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;')
      .replace('#include <lights_lambert_pars_fragment>', THREE.ShaderChunk.lights_lambert_pars_fragment
        .replace('saturate( dot( geometryNormal, directLight.direction ) )', '( 0.12 + 0.88 * pow( saturate( dot( geometryNormal, directLight.direction ) * 0.62 + 0.38 ), 1.35 ) )'))
      .replace('#include <clipping_planes_fragment>', SEE_THROUGH)
      // two colours per tree, as in a painting: cool and deep in the shade, warm and yellowish in the sun
      .replace('#include <lights_lambert_fragment>', `
        #if NUM_DIR_LIGHTS > 0
          float sunny = smoothstep(-0.45, 0.85, dot(normal, directionalLights[0].direction));
          diffuseColor.rgb *= mix(vec3(1.0), mix(
            mix(vec3(0.74, 0.70, 1.02), vec3(1.30, 1.16, 1.10), sunny),      // blossom keeps its own colour
            mix(vec3(0.62, 0.84, 0.82), vec3(1.30, 1.22, 0.84), sunny),      // green leaves
            smoothstep(0.0, 0.06, diffuseColor.g - max(diffuseColor.r, diffuseColor.b))), uLeafLight);
        #endif
        #include <lights_lambert_fragment>`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vec3( 0.10, 0.12, 0.06 ) * uLeafLight;\n #if NUM_DIR_LIGHTS > 0\n totalEmissiveRadiance += diffuseColor.rgb * vec3( 0.95, 1.0, 0.30 ) * pow( saturate( dot( normalize( -vViewPosition ), directionalLights[0].direction ) * 0.5 + 0.42 ), 3.0 ) * uLeafLight * 0.5;\n #endif');
  };
  m.customProgramCacheKey = () => 'leaf' + cards + wind;
  return m;
}

// The simple crown far trees use: a cluster of soft clumps in one shape, darker below and between the clumps.
export function farCrown(count) {
  const P = [], N = [], C = [], v = new THREE.Vector3(), n = new THREE.Vector3();
  const lobes = [[0, 0.3, 0, 0.72], [0.55, 0.02, 0.2, 0.52], [-0.5, 0.0, 0.32, 0.54], [0.08, -0.04, -0.58, 0.54], [-0.3, 0.42, -0.3, 0.44], [0.34, 0.4, 0.34, 0.42]].slice(0, count);
  for (const [x, y, z, r] of lobes) {
    const g = new THREE.IcosahedronGeometry(r, 0).toNonIndexed(), pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      n.fromBufferAttribute(pos, i).normalize(); v.copy(n).multiplyScalar(r * (1 + 0.1 * Math.sin(n.x * 7 + x * 9) * Math.sin(n.z * 6 + z * 5)));
      v.y *= 0.82; v.x += x; v.y += y; v.z += z; P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z);
      const t = 0.5 + 0.42 * THREE.MathUtils.clamp((v.y + 0.5) / 1.4, 0, 1) + 0.06 * n.y; C.push(t * 0.96, t, t * 0.86);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  return g;
}
