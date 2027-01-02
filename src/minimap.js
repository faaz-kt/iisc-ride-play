// Mini-map in the corner (like CODM's): a small round 2D map that turns with the view, the cycle in the middle.
// Tap it (or press N) for the full map of the whole campus; tap a place there to ride or hover there.
import { trees } from './art.js?v=270102215313';
import { buildings, roads, lawns, groundTex, BOUNDARY, BOUNDS } from './data.js?v=270102215313';
import { centroid } from './kit.js?v=270102215313';
import { pointInPoly, nearestOnPoly } from './util.js?v=270102215313';
import { TINY, LONG } from './names.js?v=270102215313';
import { ALL, findPlaces } from './cards.js?v=270102215313';

const M = 12;                                   // margin round the campus wall, game units
const MX0 = BOUNDS[0] - M, MZ0 = BOUNDS[1] - M, MX1 = BOUNDS[2] + M, MZ1 = BOUNDS[3] + M;
const PX = 2;                  // pixels per game unit on the stored map image (1 unit = 2 m)
const SW = Math.ceil((MX1 - MX0) * PX), SH = Math.ceil((MZ1 - MZ0) * PX);
const ROAD = { main: '#8b8f97', minor: '#9a9ea5', highway: '#6f737b', foot: '#e8dbb6' };
const SURF = { slabs: '#c4bdaf', paved: '#cdc5b6', dirt: '#d9b98a', play: '#e3c58f', clay: '#d0875a' };
const STYLE_ROOF = { granite: '#a7a093', cream: '#e7dcc6', hostel: '#d9cfbd', white: '#eeeae2', site: '#b08a62',
  mess: '#b97b62', sarvam: '#dcd6cc', bank: '#7c7466', sbi: '#7c7466', school: '#f0d79a', court: '#6aa36a', plain: '#c8c0b2' };

const toPx = (x, z) => [(x - MX0) * PX, (z - MZ0) * PX];

// ---------- the map image, drawn once (again when the painted ground has loaded) ----------
function drawBase(ctx, groundImg) {
  ctx.clearRect(0, 0, SW, SH);
  ctx.fillStyle = '#8fb35d'; ctx.fillRect(0, 0, SW, SH);
  const wall = () => { ctx.beginPath(); BOUNDARY.forEach(([x, z], i) => { const [px, py] = toPx(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); };
  ctx.save();
  wall(); ctx.clip();
  ctx.fillStyle = '#9fc766'; ctx.fillRect(0, 0, SW, SH);
  if (groundImg) {
    const [x0, z0, x1, z1] = groundTex.bounds;
    const [a, b] = toPx(x0, z0), [c, d] = toPx(x1, z1);
    ctx.globalAlpha = 0.9; ctx.drawImage(groundImg, a, b, c - a, d - b); ctx.globalAlpha = 1;
  }
  const poly = (pts) => { ctx.beginPath(); pts.forEach(([x, z], i) => { const [px, py] = toPx(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }); ctx.closePath(); };
  for (const l of lawns) {
    if (!l.surface) continue;
    poly(l.poly); ctx.fillStyle = SURF[l.surface] || '#cdc5b6'; ctx.fill();
  }
  // trees: soft dark blobs, so the map reads like the aerial view without hiding the roads
  ctx.fillStyle = 'rgba(46, 84, 40, 0.38)';
  for (const t of trees) {
    const [px, py] = toPx(t[0], t[1]);
    ctx.beginPath(); ctx.arc(px, py, Math.max(2, t[2] * PX * 0.75), 0, Math.PI * 2); ctx.fill();
  }
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (const kind of ['foot', 'minor', 'main', 'highway']) {
    for (const r of roads) {
      if (r.kind !== kind) continue;
      ctx.beginPath();
      r.pts.forEach(([x, z], i) => { const [px, py] = toPx(x, z); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
      ctx.strokeStyle = ROAD[kind] || ROAD.minor; ctx.lineWidth = Math.max(kind === 'foot' ? 1.5 : 3, r.w * PX);
      ctx.stroke();
    }
  }
  for (const b of buildings) {
    poly(b.poly);
    ctx.fillStyle = b.roof || STYLE_ROOF[b.style] || '#c8c0b2'; ctx.fill();
    ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(35, 50, 61, 0.55)'; ctx.stroke();
  }
  ctx.restore();
  wall(); ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(35, 50, 61, 0.45)'; ctx.stroke();
}

function arrow(ctx, x, y, ang, s, fill) {
  // ang: direction in canvas space (0 = right); a chunky arrowhead with a white edge
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(s, 0); ctx.lineTo(-s * 0.7, s * 0.65); ctx.lineTo(-s * 0.35, 0); ctx.lineTo(-s * 0.7, -s * 0.65); ctx.closePath();
  ctx.fillStyle = fill; ctx.fill(); ctx.lineWidth = Math.max(2, s * 0.22); ctx.strokeStyle = '#ffffff'; ctx.stroke();
  ctx.restore();
}

const KEYWORDS = /Department|Centre|Center|Auditorium|Chemistry|Physics|Engineering|Biolog|Biochem|Hostel|Mathematics|Laboratory|Lab\b|Guest House|Canteen|Mess|Library|Unit|Sciences|Block|Bank|Bazaar|Club|Visitors House/;
const LANDMARKS = buildings.filter((b) => b.label && (b.kind === 'landmark' || b.kind === 'construction' || KEYWORDS.test(b.label))).map((b) => {
  const [x, z] = centroid(b.poly), plain = b.label.replace(/ \(.*\)$/, '').replace(/^(Department of|Centre for|Division of) /, '');
  return { key: b.key, x, z, label: LONG[b.key] || plain, tiny: b.key in TINY ? TINY[b.key] : plain, main: b.kind === 'landmark' };
});

/**
 * view(): { x, z, yaw, heading, exploring } (yaw: the camera's yaw, heading: the cycle's)
 * onGo(x, z, how): how = 'ride' or 'hover'
 * card: the place card (src/cards.js)
 */
export function buildMinimap(view, onGo, card) {
  const base = document.createElement('canvas');
  base.width = SW; base.height = SH;
  const bctx = base.getContext('2d');
  drawBase(bctx, null);
  if (groundTex) {
    const img = new Image();
    img.onload = () => drawBase(bctx, img);
    img.src = groundTex.url;
  }

  // ---- the small round map ----
  const wrap = document.createElement('button');
  wrap.id = 'minimap'; wrap.setAttribute('aria-label', 'Open the full map');
  const mini = document.createElement('canvas');
  wrap.appendChild(mini);
  document.body.appendChild(wrap);
  const mctx = mini.getContext('2d');
  const VIEW_R = 130;          // game units from the centre to the edge of the mini-map (260 m): well past the screen

  let acc = 1;
  function drawMini(dt) {
    acc += dt;
    if (acc < 1 / 20) return;  // 20 frames a second is plenty for the corner map
    acc = 0;
    const css = wrap.clientWidth || 140, dpr = Math.min(2, window.devicePixelRatio || 1);
    const n = Math.round(css * dpr);
    if (mini.width !== n) { mini.width = mini.height = n; }
    const v = view(), c = n / 2, k = c / (VIEW_R * PX);
    // turn the map so the direction the camera looks is up (camera at +(sin, cos) yaw from its target)
    const look = Math.atan2(-Math.cos(v.yaw), -Math.sin(v.yaw));
    const rot = -Math.PI / 2 - look;
    mctx.setTransform(1, 0, 0, 1, 0, 0);
    mctx.clearRect(0, 0, n, n);
    mctx.save();
    mctx.beginPath(); mctx.arc(c, c, c - 1, 0, Math.PI * 2); mctx.clip();
    mctx.fillStyle = '#5d7d45'; mctx.fillRect(0, 0, n, n);
    mctx.translate(c, c); mctx.rotate(rot); mctx.scale(k, k);
    const [px, py] = toPx(v.x, v.z);
    mctx.drawImage(base, -px, -py);
    mctx.restore();
    // the cycle (or, while hovering, the spot you are looking at)
    if (v.exploring) {
      mctx.beginPath(); mctx.arc(c, c, n * 0.045, 0, Math.PI * 2);
      mctx.fillStyle = '#2f78c4'; mctx.fill(); mctx.lineWidth = 2; mctx.strokeStyle = '#fff'; mctx.stroke();
    } else {
      const ha = Math.atan2(Math.cos(v.heading), Math.sin(v.heading)) + rot;
      arrow(mctx, c, c, ha, n * 0.075, '#e8473a');
    }
    // N sits on the rim, where north is. It and the arrow in the middle keep their own space: no name may cover them.
    const na = -Math.PI / 2 + rot, nr = c - n * 0.085, nx = c + Math.cos(na) * nr, ny = c + Math.sin(na) * nr;
    const taken = [[c, c, n * 0.13, n * 0.13], [nx, ny, n * 0.14, n * 0.14]], seen = new Set();   // [x, y, width, height]
    // names of the places in view (upright): the nearest first, each one whole inside the circle, no name twice
    const fsz = Math.max(8.5 * dpr, n * 0.052), hgt = fsz * 1.25, rim = c - 3 * dpr, cs = Math.cos(rot), sn = Math.sin(rot), pk = PX * k;
    mctx.font = `700 ${fsz}px "Baloo 2", sans-serif`; mctx.textAlign = 'center'; mctx.textBaseline = 'middle';
    const inView = LANDMARKS.filter((l) => l.tiny && (l.d = Math.hypot(l.x - v.x, l.z - v.z) * pk) < rim).sort((a, b) => a.d - b.d);
    for (const l of inView) {
      if (seen.has(l.tiny)) continue;
      const dx = (l.x - v.x) * pk, dz = (l.z - v.z) * pk, x0 = c + dx * cs - dz * sn, y0 = c + dx * sn + dz * cs, w = mctx.measureText(l.tiny).width + fsz * 0.7;
      for (const s of [0, -1, 1]) {   // at its building, or else one line above or below it
        const y = y0 + s * hgt * 1.1, e = Math.abs(y - c) + hgt / 2, room = e < rim ? Math.sqrt(rim * rim - e * e) - w / 2 : -1;
        if (room < 0) continue;       // the circle is too narrow here for this name
        const x = Math.min(Math.max(x0, c - room), c + room);
        if (Math.abs(x - x0) > w / 2 || taken.some((p) => Math.abs(p[0] - x) < (p[2] + w) / 2 + 1 && Math.abs(p[1] - y) < (p[3] + hgt) / 2 + 1)) continue;
        seen.add(l.tiny); taken.push([x, y, w, hgt]);
        mctx.fillStyle = 'rgba(35,50,61,.74)'; mctx.beginPath(); mctx.roundRect(x - w / 2, y - hgt / 2, w, hgt, fsz * 0.4); mctx.fill();
        mctx.fillStyle = '#fff'; mctx.fillText(l.tiny, x, y + fsz * 0.08);
        break;
      }
      if (taken.length > 9) break;    // enough names for a small map
    }
    mctx.font = `800 ${Math.round(n * 0.1)}px "Baloo 2", sans-serif`;
    mctx.fillStyle = 'rgba(35,50,61,.75)'; mctx.beginPath(); mctx.arc(nx, ny, n * 0.065, 0, Math.PI * 2); mctx.fill();
    mctx.fillStyle = '#fff'; mctx.fillText('N', nx, ny + n * 0.006);
  }

  // ---- the full map ----
  const full = document.createElement('div');
  full.id = 'fullmap'; full.className = 'hidden';
  full.innerHTML = `<div class="fm-top"><span class="fm-title">Campus map</span>
    <div class="fm-find"><input type="search" placeholder="Find a place, or tap the map" aria-label="Find a place" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"><div class="fm-list hidden"></div></div>
    <button class="fm-close" aria-label="Close the map">&times;</button></div>
    <canvas></canvas>
    <div class="fm-go hidden"><button data-go="ride">&#128690; Ride here</button><button data-go="hover">&#128506;&#65039; From above</button></div>`;
  document.body.appendChild(full);
  const fc = full.querySelector('canvas'), fctx = fc.getContext('2d');
  const goBox = full.querySelector('.fm-go');
  let pick = null, open = false, names = [];   // names: where each name was drawn, so a tap on a name finds its place
  // ---- the search box: results as you type, Enter takes the first ----
  const box = full.querySelector('input'), list = full.querySelector('.fm-list');
  const results = () => {
    list.replaceChildren(...findPlaces(box.value).map((p) => { const b = document.createElement('button'); b.textContent = p.name; b.addEventListener('click', () => choose(p)); return b; }));
    if (!list.childElementCount) { const d = document.createElement('div'); d.textContent = 'Nothing found'; list.append(d); }
    list.classList.remove('hidden'); card.close();
  };
  function choose(p) { box.blur(); list.classList.add('hidden'); pick = [p.x, p.z]; goBox.classList.add('hidden'); card.open(p.key); drawFull(); }
  box.addEventListener('focus', results); box.addEventListener('input', results);
  for (const ev of ['keydown', 'keyup']) box.addEventListener(ev, (e) => {   // typing here must not ride the cycle or press shortcuts
    e.stopPropagation(); if (ev === 'keyup') return;
    if (e.key === 'Enter') { const [p] = findPlaces(box.value); if (p && box.value.trim()) choose(p); }
    else if (e.key === 'Escape') { box.blur(); list.classList.add('hidden'); }
  });
  // a small button on the round map goes straight to the search box
  const findBtn = document.createElement('button');
  findBtn.id = 'find'; findBtn.textContent = '\u{1F50D}'; findBtn.title = 'Find a place (F)'; findBtn.setAttribute('aria-label', 'Find a place');
  document.body.appendChild(findBtn);
  const openSearch = () => { setOpen(true); box.value = ''; box.focus(); };
  findBtn.addEventListener('click', openSearch);

  function fullLayout() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const top = full.querySelector('.fm-top');
    const topH = getComputedStyle(top).position === 'absolute' ? 0 : top.offsetHeight;
    const w = full.clientWidth - 16, h = full.clientHeight - topH - 8;
    const s = Math.max(0.05, Math.min(w / SW, h / SH));        // fit the whole campus
    fc.style.width = Math.round(SW * s) + 'px'; fc.style.height = Math.round(SH * s) + 'px';
    fc.width = Math.round(SW * s * dpr); fc.height = Math.round(SH * s * dpr);
  }
  // full map: the whole campus, north up
  const fullScale = () => fc.width / SW;
  const fullToCanvas = (x, z) => { const k = fullScale(); return [(x - MX0) * PX * k, (z - MZ0) * PX * k]; };
  function drawFull() {
    const n = fc.width, k = fullScale();
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, fc.width, fc.height);
    fctx.drawImage(base, 0, 0, SW, SH, 0, 0, fc.width, fc.height);
    // landmark names
    const fs = Math.max(8 * Math.min(2, window.devicePixelRatio || 1), Math.round(n * 0.022));   // never too small to read
    fctx.font = `700 ${fs}px "Baloo 2", sans-serif`; fctx.textAlign = 'center'; fctx.textBaseline = 'middle';
    // place each name at its building, nudged up or down until it does not overlap one already placed,
    // and kept inside the round map
    const placed = [], hgt = fs * 1.4, seen = new Set();
    for (const l of [...LANDMARKS].sort((a, b) => (b.main - a.main) || (a.z - b.z))) {
      let [x, y] = fullToCanvas(l.x, l.z);
      const w = fctx.measureText(l.label).width + fs * 0.8;
      x = Math.min(Math.max(x, w / 2 + 4), fc.width - w / 2 - 4);       // kept inside the map
      y = Math.min(Math.max(y, hgt), fc.height - hgt);
      const hit = (yy) => placed.some((p) => Math.abs(p.x - x) < (p.w + w) / 2 + 2 && Math.abs(p.y - yy) < hgt + 1);
      for (let k = 1; hit(y) && k < 12; k++) { const t = y + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * (hgt + 1); if (!hit(t)) { y = t; break; } }
      if (seen.has(l.label) || (!l.main && hit(y))) continue;   // no name twice; no room: the smaller names give way
      seen.add(l.label);
      placed.push({ x, y, w, h: hgt, key: l.key });
      fctx.fillStyle = 'rgba(35,50,61,.82)';
      fctx.beginPath(); fctx.roundRect(x - w / 2, y - fs * 0.7, w, fs * 1.4, fs * 0.5); fctx.fill();
      fctx.fillStyle = '#fff'; fctx.fillText(l.label, x, y + fs * 0.05);
    }
    names = placed;
    const v = view();
    const [x, y] = fullToCanvas(v.x, v.z);
    if (v.exploring) {
      fctx.beginPath(); fctx.arc(x, y, n * 0.014, 0, Math.PI * 2);
      fctx.fillStyle = '#2f78c4'; fctx.fill(); fctx.lineWidth = 2; fctx.strokeStyle = '#fff'; fctx.stroke();
    } else arrow(fctx, x, y, Math.atan2(Math.cos(v.heading), Math.sin(v.heading)), n * 0.024, '#e8473a');
    if (pick) {
      const [qx, qy] = fullToCanvas(pick[0], pick[1]);
      fctx.beginPath(); fctx.arc(qx, qy - n * 0.022, n * 0.014, Math.PI * 0.85, Math.PI * 0.15);
      fctx.lineTo(qx, qy); fctx.closePath();
      fctx.fillStyle = '#ffd23f'; fctx.fill(); fctx.lineWidth = 2; fctx.strokeStyle = '#23323d'; fctx.stroke();
    }
    void k;
  }
  function setOpen(on) {
    open = on; pick = null; goBox.classList.add('hidden'); list.classList.add('hidden'); box.blur(); card.close();
    full.classList.toggle('hidden', !on);
    document.body.classList.toggle('mapopen', on);
    if (on) { fullLayout(); drawFull(); }
  }
  wrap.addEventListener('click', () => setOpen(true));
  full.querySelector('.fm-close').addEventListener('click', () => setOpen(false));
  addEventListener('keydown', (e) => {
    if (e.code === 'KeyN') setOpen(!open);
    else if (e.code === 'KeyF' && !e.ctrlKey && !e.metaKey && document.body.classList.contains('riding')) { e.preventDefault(); openSearch(); }
    else if (e.code === 'Escape' && open) setOpen(false);
  });
  addEventListener('resize', () => { if (open) { fullLayout(); drawFull(); } });
  fc.addEventListener('pointerdown', (e) => {
    const r = fc.getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width, w = (e.clientY - r.top) / r.height;
    const x = MX0 + u * (MX1 - MX0), z = MZ0 + w * (MZ1 - MZ0), cu = u * fc.width, cw = w * fc.height;
    box.blur(); list.classList.add('hidden');
    // a name, a building, or a building you only just missed: show its card
    const named = names.find((p) => Math.abs(p.x - cu) < p.w / 2 && Math.abs(p.y - cw) < p.h / 2);
    let hit = named && ALL.get(named.key), near = 6;
    if (!hit) for (const p of ALL.values()) {
      if (!p.b) continue; const d = pointInPoly(x, z, p.b.poly) ? 0 : nearestOnPoly(x, z, p.b.poly)[2];
      if (d < near) { near = d; hit = p; }
    }
    if (hit) { choose(hit); return; }
    card.close();
    if (!pointInPoly(x, z, BOUNDARY)) return;
    pick = [x, z];
    goBox.classList.remove('hidden');
    drawFull();
  });
  goBox.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
    if (!pick) return;
    const [x, z] = pick;
    setOpen(false);
    onGo(x, z, b.dataset.go);
  }));

  return {
    update(dt) { if (!open) drawMini(dt); },
    close() { if (open) setOpen(false); },
    get open() { return open; },
  };
}
