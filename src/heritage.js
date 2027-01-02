// The finish of the landmarks: stone with joints, roof tiles, lattice screens, weather stains, and the way each one is
// really lit at night. Drawn in the shader, so it costs no extra triangles and fades out cleanly with distance.
//   mb_  Main Building   coursed stone. At night the upstairs windows are dark, the arches glow, floodlights stand low on
//                        the front and one bright lamp beside each turret washes the tower (night photos)
//   lb_  Library         random rubble, lattice. At night the tall glass bay and the entrance glow, not the stone
//   op_  OPB             rough-faced granite. At night a small warm lamp between every two windows lights the stone upwards
// A model's material gets its finish from its name (blender/models/*.py).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const NIGHT_U = { value: 0 };
export const setHeritageNight = (k) => { NIGHT_U.value = k; };

// ---- lamps: [x, y, z]
export const TURRET_LAMPS = [[114.0, 7.95, -31.0], [119.0, 7.95, -31.0]];
export const FLOODS = [[96.6, 0.35, -36.4], [104.6, 0.35, -34.6], [110.2, 0.35, -34.4], [123.4, 0.35, -33.6], [129.6, 0.35, -33.2], [137.8, 0.35, -34.2]];
export const CANOPY_LAMPS = [[58.0, 2.42, 18.4], [57.9, 2.42, 21.0], [57.8, 2.42, 23.6]];
export const PORCH_LAMP = [[59.6, 2.45, -29.5]];
// OPB's wall lamps: half way between the windows, measured from the middle of the front (z = -29.5) and from x = 46
export const OPB = { mid: -29.5, x0: 46, pitch: 2, front: 58.5 };
const v4 = (list, reach) => list.map(([x, y, z]) => new THREE.Vector4(x, y, z, reach));
const SETS = {
  mb: { lamps: [...v4(TURRET_LAMPS, 4.6), ...v4(FLOODS, 3.0)], first: TURRET_LAMPS.length, a: 'vec3(1.0, 0.88, 0.66) * 1.5', b: 'vec3(1.0, 0.86, 0.62) * 0.95' },
  lb: { lamps: v4(CANOPY_LAMPS, 1.9), first: 0, a: 'vec3(0.0)', b: 'vec3(1.0, 0.90, 0.72) * 0.85' },
  op: { lamps: v4(PORCH_LAMP, 2.2), first: 0, a: 'vec3(0.0)', b: 'vec3(1.0, 0.80, 0.52) * 1.1' },
};

const COMMON = (n) => `
  varying vec3 vHp; uniform float uNight; uniform vec4 uLamps[${n}];
  float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float hn1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hh(vec2(i, 1.7)), hh(vec2(i + 1.0, 1.7)), f); }
`;
// hN: the face's own direction; hu, hy: along the wall and up; hpx: how much of the wall one pixel covers; hwall: 1 on walls, 0 on flats
const START = `
  vec3 hN = normalize(cross(dFdx(vHp), dFdy(vHp)));
  float hu = abs(hN.x) > abs(hN.z) ? vHp.z : vHp.x, hy = vHp.y, hpx = max(fwidth(hy), fwidth(hu)) + 1e-4, hwall = 1.0 - smoothstep(0.5, 0.8, abs(hN.y));
`;
const DAMP = 'diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.80, 0.80, 0.70), smoothstep(1.1, 0.0, hy) * 0.55);\n';

const ASHLAR = `
  { const float ROW = 0.46; float row = floor(hy / ROW), w = 0.95 + 0.5 * hh(vec2(row, 3.0)), uu = hu / w + hh(vec2(row, 9.0)) * 5.0, col = floor(uu);
    vec2 f = vec2(fract(uu) * w, fract(hy / ROW) * ROW), e = min(f, vec2(w, ROW) - f);
    float near = 1.0 - smoothstep(0.05, 0.16, hpx), joint = (1.0 - smoothstep(0.018, 0.018 + max(hpx * 1.1, 0.012), min(e.x, e.y))) * near;
    float tone = hh(vec2(col, row));
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.93, 0.92, 0.90), vec3(1.07, 1.065, 1.03), tone), hwall * (0.35 + 0.65 * near));   // no two blocks quite alike
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.60, 0.60), joint * hwall * 0.62);
    diffuseColor.rgb *= 1.0 + 0.06 * hwall * near * smoothstep(ROW - 0.09, ROW - 0.03, f.y) * (1.0 - joint);                         // light on the top edge
    // rain has left dark streaks under every ledge, most of all on the tower
    float s = 0.0, st = smoothstep(0.38, 0.8, hn1(hu * 2.3 + floor(hy / 4.0) * 7.0)) * 0.75 + 0.25, y = hy;
    s = max(s, exp(-max(6.35 - y, 0.0) * 2.2) * step(y, 6.35)); s = max(s, exp(-max(3.15 - y, 0.0) * 3.0) * step(y, 3.15) * 0.6);
    s = max(s, exp(-max(15.3 - y, 0.0) * 0.75) * step(7.5, y) * step(y, 15.3)); s = max(s, exp(-max(18.4 - y, 0.0) * 1.1) * step(15.6, y) * step(y, 18.4)); s = max(s, exp(-max(21.5 - y, 0.0) * 1.4) * step(18.7, y) * step(y, 21.5));
    s = max(s, step(21.6, y) * 0.75);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.60, 0.585, 0.60), clamp(s * st, 0.0, 1.0) * 0.6);
    ${DAMP}
  }`;
// rough-faced granite in low courses: small blocks of many greys and browns, each a little pillow, light above and dark below
const ROCK = `
  { const float ROW = 0.2; float row = floor(hy / ROW), w = 0.27 + 0.27 * hh(vec2(row, 3.0)), uu = hu / w + hh(vec2(row, 9.0)) * 5.0, col = floor(uu);
    vec2 f = vec2(fract(uu) * w, fract(hy / ROW) * ROW), e = min(f, vec2(w, ROW) - f);
    float near = 1.0 - smoothstep(0.03, 0.1, hpx), joint = (1.0 - smoothstep(0.008, 0.02 + max(hpx * 1.0, 0.008), min(e.x, e.y))) * near;
    float tone = hh(vec2(col, row)), t2 = hh(vec2(col, row) + 7.7);
    vec3 st = mix(vec3(0.70, 0.69, 0.69), vec3(1.20, 1.14, 1.05), tone); st = mix(st, vec3(1.14, 0.95, 0.76), step(0.76, t2) * 0.7); st = mix(st, vec3(0.64, 0.67, 0.72), step(t2, 0.18) * 0.65);
    diffuseColor.rgb *= mix(vec3(1.0), st, hwall * (0.25 + 0.75 * near));
    float pillow = smoothstep(0.0, 1.0, f.y / ROW) - 0.5 + 0.34 * (hh(floor(vec2(hu, hy) * 26.0)) - 0.5);
    diffuseColor.rgb *= 1.0 + 0.3 * pillow * hwall * near;
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.52, 0.49, 0.47), joint * hwall * 0.75);
    float s = exp(-max(2.45 - hy, 0.0) * 1.9) * step(hy, 2.45) * smoothstep(0.35, 0.8, hn1(hu * 1.9));
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.62, 0.61, 0.62), s * 0.6);
    ${DAMP}
  }`;
// random rubble: odd-shaped stones of several granites in pale mortar
const RUBBLE = `
  { vec2 p = vec2(hu, hy * 1.25) * 2.75, ip = floor(p), fp = fract(p), id = vec2(0.0); float d1 = 9.0, d2 = 9.0;
    for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j)), o = 0.14 + 0.72 * vec2(hh(ip + g), hh(ip + g + 17.3)), r = g + o - fp; float d = dot(r, r);
      if (d < d1) { d2 = d1; d1 = d; id = ip + g; } else if (d < d2) d2 = d; }
    float near = 1.0 - smoothstep(0.05, 0.17, hpx), edge = sqrt(d2) - sqrt(d1), joint = (1.0 - smoothstep(0.05, 0.10 + hpx * 2.2, edge)) * near;
    float t = hh(id + 3.1), t2 = hh(id + 8.7);
    vec3 st = mix(vec3(0.70, 0.69, 0.71), vec3(1.16, 1.10, 1.02), t); st = mix(st, vec3(1.12, 0.92, 0.74), step(0.74, t2) * 0.7); st = mix(st, vec3(0.62, 0.66, 0.74), step(t2, 0.2) * 0.7);
    diffuseColor.rgb *= mix(vec3(1.0), st, hwall * (0.25 + 0.75 * near));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.60, 0.53, 0.44), joint * hwall * 0.5);
    ${DAMP}
  }`;
const TILES = `
  { float px = fwidth(vHp.y) + 1e-4, u = hu, near = 1.0 - smoothstep(0.03, 0.09, px);
    const float ROW = 0.13; float row = floor(vHp.y / ROW), uu = u / 0.34 + mod(row, 2.0) * 0.5, col = floor(uu);
    float tone = hh(vec2(col, row)), blotch = hn1(u * 0.7) * 0.6 + hn1(vHp.y * 2.1 + u * 0.2) * 0.4;
    diffuseColor.rgb *= mix(0.95, mix(0.80, 1.14, tone), near * 0.85) * mix(0.9, 1.07, blotch);
    diffuseColor.rgb *= 1.0 - 0.34 * near * (1.0 - smoothstep(0.0, 0.3, fract(vHp.y / ROW)));
    diffuseColor.rgb *= 1.0 - 0.16 * near * (1.0 - smoothstep(0.0, 0.16, min(fract(uu), 1.0 - fract(uu))));
  }`;
const OLD_TILES = TILES + `
  { float a = hn1(hu * 0.9 + 3.0) * 0.5 + hn1(vHp.y * 1.7 + hu * 0.31) * 0.5, b = hh(vec2(floor(hu / 0.34), floor(vHp.y / 0.13)) + 4.0);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.12, 0.095), smoothstep(0.42, 0.85, a) * 0.5 + step(0.82, b) * 0.16); }`;
const TRIM = 'diffuseColor.rgb *= mix(vec3(0.93, 0.92, 0.92), vec3(1.0), smoothstep(0.2, 0.7, hn1((vHp.x + vHp.z) * 1.7)));\n';
// painted plaster: faint run marks from the top, a little dirt at the foot
const PAINT = `
  { float run = smoothstep(0.55, 0.9, hn1(hu * 3.1)) * smoothstep(0.0, 1.0, fract(hy / 2.25)); diffuseColor.rgb *= 1.0 - 0.10 * run * hwall; ${DAMP} }`;
// lattice (jali): rings and crosses with dark gaps
const JALI = `
  { vec2 q = vec2(hu, hy) / 0.36, f = fract(q) - 0.5; float aa = hpx / 0.36 * 1.2 + 0.015, r = length(f);
    float d = min(abs(r - 0.36), min(min(abs(f.x), abs(f.y)) + step(0.36, r) * 9.0, 0.5 - max(abs(f.x), abs(f.y)) + step(r, 0.40) * 9.0));
    float solid = 1.0 - smoothstep(0.05, 0.05 + aa, d), near = 1.0 - smoothstep(0.05, 0.15, hpx);
    hJali = 1.0 - mix(0.55, solid, near);
    diffuseColor.rgb = mix(diffuseColor.rgb * vec3(0.07, 0.08, 0.10), diffuseColor.rgb, mix(0.55, solid, near)); }`;
// window glass by day: a soft diagonal reflection of the sky
const SKYGLASS = `
  { float streak = smoothstep(0.30, 0.36, fract((hu + hy * 0.75) * 0.21)) - smoothstep(0.62, 0.70, fract((hu + hy * 0.75) * 0.21));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.52, 0.72, 0.86), (0.16 + 0.26 * streak) * (1.0 - uNight) * smoothstep(0.0, 6.0, hy + 1.5)); }`;

const LIT = (n, set) => `
  if (uNight > 0.02) {
    vec3 L = vec3(0.0);
    for (int i = 0; i < ${n}; i++) {
      vec3 d = uLamps[i].xyz - vHp; float q = dot(d, d), r = uLamps[i].w;
      float a = max(dot(hN, d / sqrt(q + 1e-4)) * 0.85 + 0.15, 0.0) / (1.0 + q / (r * r)); a *= 1.0 - smoothstep(r * 2.6, r * 4.0, sqrt(q));
      L += a * (i < ${set.first} ? ${set.a} : ${set.b});
    }
    HEAD_UP
    totalEmissiveRadiance += diffuseColor.rgb * L * uNight;
  }`;
// OPB's wall lamps: a cone of light climbing the stone from each one
const UPLIGHT = `
    { float a = abs(hN.x) > abs(hN.z) ? abs(vHp.z - (${OPB.mid.toFixed(1)})) - 0.5 : vHp.x - ${OPB.x0.toFixed(1)};
      float d = (fract(a / 2.0 + 0.5) - 0.5) * 2.0, y = max(hy - 0.3, 0.0), w = 0.15 + 0.27 * y;
      float fromMid = abs(vHp.z - (${OPB.mid.toFixed(1)})); bool east = abs(hN.x) > abs(hN.z);
      if (vHp.x < 59.9 && !(east && (fromMid < 2.2 || abs(fromMid - 4.5) < 1.0))) L += vec3(1.0, 0.62, 0.24) * hwall * exp(-(d * d) / (w * w)) * 2.6 / (1.0 + 1.1 * y * y) * smoothstep(-0.05, 0.25, hy - 0.3); }`;

// which finish each material gets
const FINISH = {
  op_tile: OLD_TILES, granite: ASHLAR, granite_dark: ASHLAR, plinth: ASHLAR, stone_a: ASHLAR, stone_b: ASHLAR, dome: ASHLAR,
  rubble: RUBBLE, stone: ROCK, stone_dark: ROCK, tile: TILES, roof: TILES, tile_cap: '', dressed: TRIM,
  lb_roof: 'diffuseColor.rgb *= 0.9 + 0.16 * hn1(vHp.x * 0.6 + hn1(vHp.z * 0.45) * 3.0);\n', jali: JALI, glass: SKYGLASS, win: SKYGLASS, win_lit: SKYGLASS, entrance: SKYGLASS, conc: TRIM,
};
// what shines by itself after dark (rgb, for uNight = 1)
const GLOW = {
  mb_plaster: 'vec3(1.0, 0.90, 0.70) * mix(0.75, 1.25, smoothstep(0.4, 2.8, hy))', mb_lamp: 'vec3(1.0, 0.93, 0.78) * 3.0',
  lb_lamp: 'vec3(1.0, 0.93, 0.78) * 2.6', op_lamp: 'vec3(1.0, 0.86, 0.62) * 2.6',
  lb_glass: 'vec3(1.0, 0.86, 0.62) * (0.50 + 0.34 * hh(floor(vec2((vHp.z - 17.75) / 2.17, hy / 2.3)))) * mix(0.72, 1.12, smoothstep(0.0, 2.0, fract(hy / 2.3) * 2.3))',
  lb_entrance: 'vec3(1.0, 0.88, 0.66) * mix(0.62, 1.05, smoothstep(0.3, 2.6, hy))',
  lb_win_lit: 'vec3(1.0, 0.82, 0.52) * 0.85', op_win_lit: 'vec3(1.0, 0.80, 0.50) * 0.85',
  lb_jali: 'vec3(1.0, 0.82, 0.52) * 0.30 * hJali', op_dark: 'vec3(1.0, 0.72, 0.42) * 0.16', op_door: 'vec3(1.0, 0.72, 0.42) * 0.10',
};

export function heritage(m) {
  const hit = /^(mb|lb|op)_(.+)$/.exec(m.name); if (m.userData.heritage || !hit) return m;
  m.userData.heritage = true;
  const set = SETS[hit[1]], n = set.lamps.length, glow = GLOW[m.name];
  const mbWall = hit[1] === 'mb' && /^(cream)$/.test(hit[2]);
  const finish = mbWall ? TRIM : hit[1] === 'lb' && /^(cream|fin)$/.test(hit[2]) ? PAINT : (FINISH[m.name] ?? FINISH[hit[2]] ?? '');
  const up = hit[1] === 'op' && /^(stone|stone_dark|dressed|green|awning)$/.test(hit[2]) ? UPLIGHT : '';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = NIGHT_U; sh.uniforms.uLamps = { value: set.lamps };
    sh.vertexShader = 'varying vec3 vHp;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vHp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = COMMON(n) + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + START + (finish === JALI ? 'float hJali = 0.0;\n' : '') + finish)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (glow ? `totalEmissiveRadiance += ${glow} * uNight;` : LIT(n, set).replace('HEAD_UP', up)));
  };
  m.customProgramCacheKey = () => m.name;
  return m;
}

// What the lamps do to everything else: pools of light on the ground, a glow round each lamp, and the lamps themselves.
export function buildNightLights(root) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.42)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c), g = new THREE.Group(), m = new THREE.Matrix4(), col = new THREE.Color();
  // ---- pools: [x, z, size, colour, strength]
  const WARM = '#ffcf85', GOLD = '#ff9d3c', WHITE = '#ffe2b0', spots = [];
  for (let i = 0; i < 6; i++) spots.push([102.4 + i * 2.05, -32.2, 9, WARM, 1], [121.4 + i * 2.15, -31.0 + i * 0.07, 9, WARM, 1]);
  for (const [fx, , fz] of FLOODS) spots.push([fx, fz + 0.8, 5, WARM, 1]);
  spots.push([116.5, -34, 8, WARM, 1]);
  const ups = [];   // OPB's wall lamps along the front and the Mandhara Marg side: [x, z, direction]
  for (const s of [-1, 1]) for (const a of [8.5, 10.5, 12.5, 14.5]) ups.push([OPB.front + 0.22, OPB.mid + s * a, 1]);
  for (const s of [-1, 1]) for (const a of [2.5, 6.5]) ups.push([OPB.front + 1.12, OPB.mid + s * a, 1]);
  for (let u = 26; u <= 56; u += 2) if (Math.abs(u - 46) > 3.2) ups.push([u, -13.78, 0]);
  for (const [ux, uz, e] of ups) spots.push([ux + (e ? 0.45 : 0), uz + (e ? 0 : 0.45), 1.9, GOLD, 0.9]);
  spots.push([61.2, -29.5, 5, WARM, 0.9]);
  for (const [lx, , lz] of CANOPY_LAMPS) spots.push([lx + 1.6, lz, 6.5, WHITE, 0.8]);
  const poolMat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, spots.length);
  spots.forEach(([px, pz, s, hex, k], i) => { pools.setMatrixAt(i, m.makeScale(s, 1, s).setPosition(px, 0.075, pz)); pools.setColorAt(i, col.set(hex).multiplyScalar(k)); });
  pools.renderOrder = 2; pools.computeBoundingSphere(); g.add(pools);
  // ---- glows
  const glowMat = new THREE.SpriteMaterial({ map: tex, color: '#ffe3ae', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
  for (const [list, s] of [[TURRET_LAMPS, 5.2], [FLOODS, 1.7]]) for (const [px, py, pz] of list) { const sp = new THREE.Sprite(glowMat); sp.position.set(px, py, pz - 0.35); sp.scale.setScalar(s); g.add(sp); }
  root.add(g);
  // ---- lamp bodies
  const body = new THREE.MeshLambertMaterial({ color: '#4a4650' });
  // a floodlight: a concrete pad, a bracket, and a head tipped back so its lens looks up at the building (which is on the +z side)
  const part = (w, h, d, hex, x, y, z, tip = 0, out = 0) => {
    const ge = new THREE.BoxGeometry(w, h, d).translate(0, 0, out); if (tip) ge.rotateX(tip); ge.translate(x, y, z);
    const cc = new THREE.Color(hex), a = new Float32Array(ge.attributes.position.count * 3); for (let i = 0; i < a.length; i += 3) cc.toArray(a, i);
    ge.setAttribute('color', new THREE.BufferAttribute(a, 3)); return ge;
  };
  const flood = mergeGeometries([part(0.5, 0.1, 0.36, '#a8a298', 0, 0.05, 0), part(0.04, 0.2, 0.06, '#4a4650', -0.2, 0.18, 0), part(0.04, 0.2, 0.06, '#4a4650', 0.2, 0.18, 0),
    part(0.36, 0.22, 0.14, '#4a4650', 0, 0.27, 0, -0.65), part(0.3, 0.16, 0.02, '#ffe7b8', 0, 0.27, 0, -0.65, 0.075)]);
  const box = new THREE.InstancedMesh(flood, new THREE.MeshLambertMaterial({ vertexColors: true }), FLOODS.length);
  FLOODS.forEach(([px, , pz], i) => box.setMatrixAt(i, m.makeTranslation(px, 0, pz - 0.15))); box.castShadow = true; box.computeBoundingSphere(); root.add(box);
  const spot = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.09, 0.2, 8), body, ups.length);
  ups.forEach(([ux, uz], i) => spot.setMatrixAt(i, m.makeTranslation(ux, 0.14, uz))); spot.computeBoundingSphere(); root.add(spot);
  return () => { const k = NIGHT_U.value; g.visible = k > 0.02; poolMat.opacity = k * 0.5; glowMat.opacity = k * 0.85; };
}
