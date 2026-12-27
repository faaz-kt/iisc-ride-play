// Small geometry helpers used for collisions.
export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if ((zi > z) !== (zj > z) && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

// Nearest point on the polygon's outline to (x, z). Returns [qx, qz, distance].
export function nearestOnPoly(x, z, poly) {
  let best = [0, 0, Infinity];
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, az] = poly[j], [bx, bz] = poly[i];
    const dx = bx - ax, dz = bz - az;
    const L = dx * dx + dz * dz;
    const t = L === 0 ? 0 : Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / L));
    const qx = ax + t * dx, qz = az + t * dz;
    const d = Math.hypot(x - qx, z - qz);
    if (d < best[2]) best = [qx, qz, d];
  }
  return best;
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const wrapAngle = (a) => Math.atan2(Math.sin(a), Math.cos(a));

// One shared Web Audio context for every sound in the game (bell, thuds, ambience). Making a new
// context can take a moment on some computers, and doing it mid-ride showed as a stutter.
let _audio = null;
export function audioCtx() {
  if (!_audio) { try { _audio = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; } }
  if (_audio.state === 'suspended') _audio.resume();
  return _audio;
}
