// The Main Building's own finish: coursed stone with joints, roof tiles, weather stains under the ledges, and the way
// it is really lit at night. Night photos show the upstairs windows dark, the ground-floor arches glowing, floodlights
// low on the front, and one bright lamp beside each turret washing the tower.
// Every material whose name starts with mb_ (blender/models/main_building.py) passes through here.
import * as THREE from 'three';

const NIGHT_U = { value: 0 };
export const setHeritageNight = (k) => { NIGHT_U.value = k; };
// x, y, z, reach
export const TURRET_LAMPS = [[114.0, 7.95, -31.0], [119.0, 7.95, -31.0]];
export const FLOODS = [[96.6, 0.35, -36.4], [104.6, 0.35, -34.6], [110.2, 0.35, -34.4], [123.4, 0.35, -33.6], [129.6, 0.35, -33.2], [137.8, 0.35, -34.2]];
const LAMPS = [...TURRET_LAMPS.map(([x, y, z]) => new THREE.Vector4(x, y, z, 4.6)), ...FLOODS.map(([x, y, z]) => new THREE.Vector4(x, y, z, 3.0))];

const COMMON = `
  varying vec3 vHp; uniform float uNight; uniform vec4 uLamps[${LAMPS.length}];
  float hh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float hn1(float x){ float i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); return mix(hh(vec2(i, 1.7)), hh(vec2(i + 1.0, 1.7)), f); }
`;
const NORMAL = 'vec3 hN = normalize(cross(dFdx(vHp), dFdy(vHp)));\n';

const STONE = `
  { float wall = 1.0 - smoothstep(0.5, 0.8, abs(hN.y));
    float u = abs(hN.x) > abs(hN.z) ? vHp.z : vHp.x, y = vHp.y, px = max(fwidth(y), fwidth(u)) + 1e-4;
    const float ROW = 0.46; float row = floor(y / ROW), w = 0.95 + 0.5 * hh(vec2(row, 3.0)), uu = u / w + hh(vec2(row, 9.0)) * 5.0, col = floor(uu);
    vec2 f = vec2(fract(uu) * w, fract(y / ROW) * ROW), e = min(f, vec2(w, ROW) - f);
    float near = 1.0 - smoothstep(0.05, 0.16, px), joint = (1.0 - smoothstep(0.018, 0.018 + max(px * 1.1, 0.012), min(e.x, e.y))) * near;
    float tone = hh(vec2(col, row));
    diffuseColor.rgb *= mix(vec3(1.0), mix(vec3(0.93, 0.92, 0.90), vec3(1.07, 1.065, 1.03), tone), wall * (0.35 + 0.65 * near));   // no two blocks quite alike
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.66, 0.60, 0.60), joint * wall * 0.62);
    diffuseColor.rgb *= 1.0 + 0.06 * wall * near * smoothstep(ROW - 0.09, ROW - 0.03, f.y) * (1.0 - joint);                         // light on the top edge
    // rain has left dark streaks under every ledge, most of all on the tower
    float s = 0.0, st = smoothstep(0.38, 0.8, hn1(u * 2.3 + floor(y / 4.0) * 7.0)) * 0.75 + 0.25;
    s = max(s, exp(-max(6.35 - y, 0.0) * 2.2) * step(y, 6.35)); s = max(s, exp(-max(3.15 - y, 0.0) * 3.0) * step(y, 3.15) * 0.6);
    s = max(s, exp(-max(15.3 - y, 0.0) * 0.75) * step(7.5, y) * step(y, 15.3)); s = max(s, exp(-max(18.4 - y, 0.0) * 1.1) * step(15.6, y) * step(y, 18.4)); s = max(s, exp(-max(21.5 - y, 0.0) * 1.4) * step(18.7, y) * step(y, 21.5));
    s = max(s, step(21.6, y) * 0.75);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.60, 0.585, 0.60), clamp(s * st, 0.0, 1.0) * 0.6);
    diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(0.80, 0.80, 0.70), smoothstep(1.1, 0.0, y) * 0.55);              // damp near the ground
  }`;
const TILES = `
  { float px = fwidth(vHp.y) + 1e-4, u = abs(hN.x) > abs(hN.z) ? vHp.z : vHp.x, near = 1.0 - smoothstep(0.03, 0.09, px);
    const float ROW = 0.13; float row = floor(vHp.y / ROW), uu = u / 0.34 + mod(row, 2.0) * 0.5, col = floor(uu);
    float tone = hh(vec2(col, row)), blotch = hn1(u * 0.7) * 0.6 + hn1(vHp.y * 2.1 + u * 0.2) * 0.4;
    diffuseColor.rgb *= mix(0.95, mix(0.80, 1.14, tone), near * 0.85) * mix(0.9, 1.07, blotch);
    diffuseColor.rgb *= 1.0 - 0.34 * near * (1.0 - smoothstep(0.0, 0.3, fract(vHp.y / ROW)));
    diffuseColor.rgb *= 1.0 - 0.16 * near * (1.0 - smoothstep(0.0, 0.16, min(fract(uu), 1.0 - fract(uu))));
  }`;
const LIT = `
  if (uNight > 0.02) {
    vec3 L = vec3(0.0);
    for (int i = 0; i < ${LAMPS.length}; i++) {
      vec3 d = uLamps[i].xyz - vHp; float q = dot(d, d), r = uLamps[i].w;
      float a = max(dot(hN, d / sqrt(q + 1e-4)) * 0.85 + 0.15, 0.0) / (1.0 + q / (r * r)); a *= 1.0 - smoothstep(r * 2.6, r * 4.0, sqrt(q));
      L += a * (i < ${TURRET_LAMPS.length} ? vec3(1.0, 0.88, 0.66) * 1.5 : vec3(1.0, 0.86, 0.62) * 0.95);
    }
    totalEmissiveRadiance += diffuseColor.rgb * L * uNight;
  }`;

export function heritage(m) {
  if (m.userData.heritage || !/^mb_/.test(m.name)) return m;
  m.userData.heritage = true;
  const stone = /^mb_(granite|granite_dark|plinth|stone_a|stone_b|dome)$/.test(m.name), trim = /^mb_cream$/.test(m.name), tile = m.name === 'mb_tile';
  const inside = m.name === 'mb_plaster', lamp = m.name === 'mb_lamp';
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uNight = NIGHT_U; sh.uniforms.uLamps = { value: LAMPS };
    sh.vertexShader = 'varying vec3 vHp;\n' + sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n vHp = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    sh.fragmentShader = COMMON + sh.fragmentShader
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + NORMAL + (stone ? STONE : tile ? TILES : trim ? 'diffuseColor.rgb *= mix(vec3(0.93, 0.92, 0.92), vec3(1.0), smoothstep(0.2, 0.7, hn1((vHp.x + vHp.z) * 1.7)));' : ''))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + (inside ? 'totalEmissiveRadiance += vec3(1.0, 0.90, 0.70) * uNight * mix(0.75, 1.25, smoothstep(0.4, 2.8, vHp.y));'
        : lamp ? 'totalEmissiveRadiance += vec3(1.0, 0.93, 0.78) * uNight * 3.0;' : LIT));
  };
  m.customProgramCacheKey = () => 'mb' + (stone ? 's' : tile ? 't' : trim ? 'c' : inside ? 'i' : lamp ? 'l' : 'p');
  return m;
}

// What the lamps do to everything else: pools of light on the sand, a glow round each lamp, and the floodlights themselves.
export function buildNightLights(root) {
  const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.42)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c), g = new THREE.Group(), m = new THREE.Matrix4();
  const poolMat = new THREE.MeshBasicMaterial({ map: tex, color: '#ffcf85', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -8, polygonOffsetUnits: -8 });
  const spots = [];
  for (let i = 0; i < 6; i++) spots.push([102.4 + i * 2.05, -32.2, 9], [121.4 + i * 2.15, -31.0 + i * 0.07, 9]);
  for (const [fx, , fz] of FLOODS) spots.push([fx, fz + 0.8, 5]);
  spots.push([116.5, -34, 8]);
  const pools = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), poolMat, spots.length);
  spots.forEach(([px, pz, s], i) => pools.setMatrixAt(i, m.makeScale(s, 1, s).setPosition(px, 0.075, pz))); pools.renderOrder = 2; pools.computeBoundingSphere(); g.add(pools);
  const glowMat = new THREE.SpriteMaterial({ map: tex, color: '#ffe3ae', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, fog: false });
  for (const [list, s] of [[TURRET_LAMPS, 5.2], [FLOODS, 1.7]]) for (const [px, py, pz] of list) { const sp = new THREE.Sprite(glowMat); sp.position.set(px, py, pz - 0.35); sp.scale.setScalar(s); g.add(sp); }
  root.add(g);
  const box = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.26, 0.2), new THREE.MeshLambertMaterial({ color: '#4a4650' }), FLOODS.length), q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.5);
  FLOODS.forEach(([px, , pz], i) => box.setMatrixAt(i, m.compose(new THREE.Vector3(px, 0.2, pz - 0.15), q, new THREE.Vector3(1, 1, 1)))); box.castShadow = true; box.computeBoundingSphere(); root.add(box);
  return () => { const k = NIGHT_U.value; g.visible = k > 0.02; poolMat.opacity = k * 0.5; glowMat.opacity = k * 0.85; };
}
