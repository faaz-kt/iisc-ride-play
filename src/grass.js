// Thick toy grass, flowers and all, wherever the painted ground is green.
// One patch of blades follows the camera and wraps round endlessly (an idea from Bruno Simon's 2025 folio),
// so the whole campus has grass while only one patch is ever drawn. Each blade takes the colour of the ground it
// stands on, so grass and ground melt together.
import * as THREE from 'three';
import { groundTex, roads, buildings } from './data.js?v=261228212922';
import { isTouch } from './controls.js?v=261228212922';

// ground colour in rgb, how grassy it is in alpha (0 on roads, paths, buildings and bare earth)
function paintMask(img) {
  const [x0, z0, x1, z1] = groundTex.bounds, k = isTouch ? 1 : 2, W = Math.round((x1 - x0) * k), H = Math.round((z1 - z0) * k);
  const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d', { willReadFrequently: true }); };
  const a = mk(); a.drawImage(img, 0, 0, W, H);
  const b = mk(); b.fillStyle = '#fff'; b.fillRect(0, 0, W, H);
  b.setTransform(k, 0, 0, k, -x0 * k, -z0 * k); b.strokeStyle = b.fillStyle = '#000'; b.lineCap = b.lineJoin = 'round';
  for (const r of roads) { b.lineWidth = r.w + (r.kind === 'foot' ? 0.5 : 1.1); b.beginPath(); r.pts.forEach(([x, z], i) => (i ? b.lineTo(x, z) : b.moveTo(x, z))); b.stroke(); }
  b.lineWidth = 1.2; for (const bl of buildings) { b.beginPath(); bl.poly.forEach(([x, z], i) => (i ? b.lineTo(x, z) : b.moveTo(x, z))); b.closePath(); b.fill(); b.stroke(); }
  const A = a.getImageData(0, 0, W, H).data, B = b.getImageData(0, 0, W, H).data, out = new Uint8Array(W * H * 4);
  for (let i = 0; i < out.length; i += 4) {
    const r = A[i], g = A[i + 1], bb = A[i + 2], green = Math.max(0, Math.min(1, (g - Math.max(r, bb) - 6) / 26));
    out[i] = r; out[i + 1] = g; out[i + 2] = bb; out[i + 3] = green * B[i];
  }
  const t = new THREE.DataTexture(out, W, H); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true;
  return t;
}

const HEAD = `
  uniform sampler2D uMask; uniform vec4 uBounds; uniform vec2 uCenter; uniform float uSize, uGrow, uTime; uniform vec3 uRider;
  varying vec3 vG; varying float vTip;
  float n2(vec2 p){ return 0.5 + 0.25 * sin(p.x * 0.21 + 1.7 * sin(p.y * 0.13)) + 0.25 * sin(p.y * 0.27 + 1.3 * sin(p.x * 0.17)); }
  vec2 wrapAt(vec2 unit){ return mod(unit * uSize - uCenter + uSize * 0.5, uSize) - uSize * 0.5 + uCenter; }
  vec4 groundAt(vec2 w){ vec4 m = texture2D(uMask, (w - uBounds.xy) / (uBounds.zw - uBounds.xy)); m.rgb = pow(m.rgb, vec3(2.2)); return m; }
`;

export function buildGrass(root) {
  if (!groundTex) return { update() {} };
  const U = { uMask: { value: null }, uBounds: { value: new THREE.Vector4(...groundTex.bounds) }, uCenter: { value: new THREE.Vector2() }, uSize: { value: 60 }, uGrow: { value: 1 }, uTime: { value: 0 }, uRider: { value: new THREE.Vector3() } };
  const N = isTouch ? 26000 : 95000, side = Math.ceil(Math.sqrt(N)), P = [], S = [], C = [];
  for (let i = 0; i < side * side; i++) {
    const x = ((i % side) + Math.random()) / side, z = (Math.floor(i / side) + Math.random()) / side, r = Math.random(), a = Math.random();
    for (let c = 0; c < 3; c++) { P.push(x, 0, z); S.push(r, a); C.push(c); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aRnd', new THREE.Float32BufferAttribute(S, 2)); geo.setAttribute('aCorner', new THREE.Float32BufferAttribute(C, 1));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(P.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = 'attribute vec2 aRnd; attribute float aCorner;' + HEAD + sh.vertexShader.replace('#include <begin_vertex>', `
      vec2 w = wrapAt(position.xz); vec4 gr = groundAt(w);
      float edge = 1.0 - smoothstep(uSize * 0.36, uSize * 0.49, length(w - uCenter));
      float tall = n2(w * 2.3), h = gr.a * edge * (0.24 + 0.36 * aRnd.x) * (0.55 + 0.75 * tall) * uGrow;
      vTip = aCorner < 0.5 ? 1.0 : 0.0;
      vG = gr.rgb * mix(0.62, 1.32, vTip) * (0.86 + 0.3 * aRnd.y) * mix(vec3(0.94, 1.0, 0.98), vec3(1.12, 1.04, 0.72), tall);
      vec3 transformed = vec3(w.x, h < 0.05 ? -5.0 : 0.02, w.y);
      vec2 toCam = normalize(cameraPosition.xz - w + 0.001); vec2 sideways = vec2(-toCam.y, toCam.x);
      float width = 0.062 * uGrow * (0.7 + 0.6 * aRnd.y);
      if (aCorner > 1.5) transformed.xz += sideways * width; else if (aCorner > 0.5) transformed.xz -= sideways * width;
      else {
        float gust = sin(uTime * 1.5 + w.x * 0.32 + w.y * 0.21) + 0.5 * sin(uTime * 3.1 + w.x * 0.9);
        transformed.y += h; transformed.xz += (vec2(aRnd.y, aRnd.x) - 0.5) * h * 0.8 + vec2(0.16, 0.07) * gust * h;
        vec2 away = w - uRider.xz; float near = 1.0 - smoothstep(0.25, 1.1, length(away));   // bends away from the wheels
        transformed.xz += normalize(away + 0.001) * near * 0.4 * uRider.y; transformed.y -= h * 0.75 * near * uRider.y;
      }`);
    sh.fragmentShader = 'varying vec3 vG; varying float vTip;\n' + sh.fragmentShader.replace('#include <color_fragment>', 'diffuseColor.rgb = vG;')
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0; vec3 normal = normalize( vNormal ); vec3 nonPerturbedNormal = normal;');
  };
  const blades = new THREE.Mesh(geo, m); blades.frustumCulled = false; blades.receiveShadow = true; blades.visible = false; root.add(blades);

  // little flowers in drifts
  const F = isTouch ? 1400 : 4200, fp = [], fr = [];
  for (let i = 0; i < F; i++) { fp.push(Math.random(), 0, Math.random()); fr.push(Math.random(), Math.random()); }
  const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('aRnd', new THREE.Float32BufferAttribute(fr, 2));
  const fm = new THREE.ShaderMaterial({
    uniforms: { ...U, uPx: { value: 600 }, uLight: { value: new THREE.Color(1, 1, 1) } },
    vertexShader: 'attribute vec2 aRnd; uniform float uPx; varying vec3 vC; varying float vR;' + HEAD + `
      void main(){
        vec2 w = wrapAt(position.xz); vec4 gr = groundAt(w);
        float drift = smoothstep(0.56, 0.78, n2(w * 1.6 + 31.0)); float edge = 1.0 - smoothstep(uSize * 0.36, uSize * 0.49, length(w - uCenter));
        float on = step(0.6, gr.a) * step(aRnd.x, 0.1 + drift) * edge; float kind = n2(w * 0.55 + 90.0) + aRnd.y * 0.18;
        vC = kind < 0.42 ? vec3(1.0, 0.98, 0.9) : kind < 0.6 ? vec3(1.0, 0.55, 0.72) : kind < 0.78 ? vec3(1.0, 0.8, 0.25) : vec3(0.72, 0.58, 1.0);
        vR = aRnd.y * 6.28; vTip = 0.0; vG = vec3(0.0);
        vec3 p = vec3(w.x, on < 0.5 ? -9.0 : 0.3 + aRnd.y * 0.25, w.y); p.x += 0.05 * sin(uTime * 1.5 + w.x * 0.32 + w.y * 0.21);
        vec4 mv = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mv; gl_PointSize = (0.12 + 0.07 * aRnd.x) * uGrow * uPx / -mv.z;
      }`,
    fragmentShader: `uniform vec3 uLight; varying vec3 vC; varying float vR;
      void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float a = atan(q.y, q.x) + vR, r = length(q); if (r > 0.62 + 0.36 * cos(a * 5.0)) discard;
        vec3 c = r < 0.24 ? vec3(1.0, 0.72, 0.15) : vC * (0.8 + 0.25 * r); gl_FragColor = vec4(c * c * uLight, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
  const fl = new THREE.Points(fg, fm); fl.frustumCulled = false; fl.visible = false; root.add(fl);

  new THREE.ImageLoader().load(groundTex.url, (img) => { U.uMask.value = paintMask(img); blades.visible = fl.visible = true; });
  return {
    // x, z: what the camera is centred on; reach: how wide the patch must be; rider: is the cycle on the grass here
    update(time, x, z, reach, riderOn, px, light) {
      U.uTime.value = time; U.uCenter.value.set(x, z); U.uSize.value = reach; U.uGrow.value = Math.max(1, Math.pow(reach / 60, 0.8));
      U.uRider.value.set(x, riderOn ? 1 : 0, z); fm.uniforms.uPx.value = px; fm.uniforms.uLight.value.setScalar(light);
      const show = reach < 170 && !!U.uMask.value; blades.visible = fl.visible = show;
    },
  };
}
