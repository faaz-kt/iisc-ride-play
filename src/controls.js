// Keyboard + touch input, turned into one simple object the cycle reads every frame.
//
// Keyboard ("tank" style): W/S or Up/Down = pedal / reverse, A/D or Left/Right = steer.
// Touch joystick ("point where you want to go"): push the stick in a screen direction,
// the cycle turns towards it and pedals; push further = faster. Pointing down rides towards the
// bottom of the screen (it turns round), unless a new press starts out pointing behind the cycle:
// then it reverses (see cycle.js).
export const input = {
  throttle: 0,     // -1..1 (keyboard)
  steer: 0,        // -1..1 (keyboard), +1 = turn left
  stickX: 0,       // -1..1 (touch), screen right = +
  stickY: 0,       // -1..1 (touch), screen down = +
  stickActive: false,
  brake: false,
  resetPressed: false,
  anyKey: false,
  tap: null,       // [x, y] of a short press that did not move (main.js opens the card of what was tapped)
  car: false,      // follow / rider's-eyes views: the stick works like a car's (up = go, down = back, sideways = steer)
};
// dragging to look around: main.js reads these every frame and clears them
export const look = { dx: 0, dy: 0, zoom: 1, active: false };

export const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

const keys = new Set();
addEventListener('keydown', (e) => {
  keys.add(e.code);
  input.anyKey = true;
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  if (e.code === 'KeyR') input.resetPressed = true;
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());

export function setupTouch() {
  const joy = document.getElementById('joystick');
  const stick = document.getElementById('stick');
  const canvas = document.getElementById('scene');
  const R = 56;
  let id = null, cx = 0, cy = 0;
  // Two halves, like a phone game: the left side of the screen is the stick, the right side turns the camera.
  // Same with a mouse, and the right mouse button turns the camera anywhere. Two fingers on the right side zoom.
  const lookers = new Map();
  let pinchD = 0;
  const isLook = (e) => (e.pointerType === 'mouse' && e.button === 2) || (e.button === 0 && e.clientX > innerWidth / 2);
  const lookStart = (e) => {
    const cl = document.body.classList;
    if (cl.contains('mapopen') || !isLook(e) || (cl.contains('exploring') && e.button !== 2)) return false;
    lookers.set(e.pointerId, [e.clientX, e.clientY]); pinchD = 0; look.active = true; cl.add('looking');
    return true;
  };
  const lookMove = (e) => {
    const p = lookers.get(e.pointerId); if (!p) return;
    if (lookers.size === 1) { look.dx += e.clientX - p[0]; look.dy += e.clientY - p[1]; }
    p[0] = e.clientX; p[1] = e.clientY;
    if (lookers.size === 2) {
      const [a, b] = [...lookers.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]);
      if (pinchD && d > 10) look.zoom *= pinchD / d;
      pinchD = d;
    }
  };
  const lookEnd = (e) => { if (!lookers.delete(e.pointerId)) return; pinchD = 0; look.active = lookers.size > 0; if (!look.active) document.body.classList.remove('looking'); };
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  const move = (e) => {
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const len = Math.hypot(dx, dy);
    if (len > R) { dx = (dx / len) * R; dy = (dy / len) * R; }
    stick.style.transform = `translate(${dx}px, ${dy}px)`;
    input.stickX = dx / R;
    input.stickY = dy / R;
    input.stickActive = Math.hypot(dx, dy) > 8;
  };
  // Floating stick (like paper.io): press anywhere on the 3D view and the stick appears under your
  // finger (or mouse); drag to steer, let go and it goes back. Not in explore mode, where dragging pans.
  const start = (e) => {
    if (id !== null || document.body.classList.contains('exploring') || document.body.classList.contains('mapopen')) return false;
    if (e.pointerType === 'mouse' && e.button !== 0) return false;
    id = e.pointerId; cx = e.clientX; cy = e.clientY;
    joy.classList.add('floating'); joy.classList.remove('hidden');
    const half = (joy.offsetWidth || 136) / 2;
    joy.style.left = `${cx - half}px`; joy.style.top = `${cy - half}px`; joy.style.bottom = 'auto';
    move(e);
    return true;
  };
  const end = (e) => {
    if (e && e.pointerId !== id) return;
    id = null; input.stickX = 0; input.stickY = 0; input.stickActive = false;
    stick.style.transform = 'translate(0, 0)';
    joy.classList.remove('floating'); joy.style.left = joy.style.top = joy.style.bottom = '';
    if (!isTouch) joy.classList.add('hidden');
  };
  canvas.addEventListener('pointerdown', (e) => { if (lookStart(e) || start(e)) { canvas.setPointerCapture(e.pointerId); e.preventDefault(); } });
  canvas.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); else lookMove(e); });
  canvas.addEventListener('pointerup', (e) => { end(e); lookEnd(e); });
  canvas.addEventListener('pointercancel', (e) => { end(e); lookEnd(e); });
  const presses = new Map();
  canvas.addEventListener('pointerdown', (e) => { if (e.button === 0) presses.set(e.pointerId, [e.clientX, e.clientY, performance.now()]); });
  canvas.addEventListener('pointermove', (e) => { const p = presses.get(e.pointerId); if (p && Math.hypot(e.clientX - p[0], e.clientY - p[1]) > 10) presses.delete(e.pointerId); });
  canvas.addEventListener('pointerup', (e) => { const p = presses.get(e.pointerId); presses.delete(e.pointerId); if (p && performance.now() - p[2] < 350) input.tap = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointercancel', (e) => presses.delete(e.pointerId));
  if (!isTouch) return;

  document.body.classList.add('touch');
  const brake = document.getElementById('brake');
  const reset = document.getElementById('reset');
  [joy, brake, reset].forEach((el) => el.classList.remove('hidden'));
  // the faint stick in the corner still works too
  joy.addEventListener('pointerdown', (e) => { if (start(e)) { joy.setPointerCapture(e.pointerId); e.preventDefault(); } });
  joy.addEventListener('pointermove', (e) => { if (e.pointerId === id) move(e); });
  joy.addEventListener('pointerup', end);
  joy.addEventListener('pointercancel', end);

  const brakeOn = (on) => { input.brake = on; brake.classList.toggle('on', on); };
  brake.addEventListener('pointerdown', (e) => { brakeOn(true); e.preventDefault(); });
  brake.addEventListener('pointerup', () => brakeOn(false));
  brake.addEventListener('pointercancel', () => brakeOn(false));
  brake.addEventListener('pointerleave', () => brakeOn(false));
  reset.addEventListener('click', () => { input.resetPressed = true; });
}

export function readInput() {
  const left = keys.has('KeyA') || keys.has('ArrowLeft');
  const right = keys.has('KeyD') || keys.has('ArrowRight');
  const fwd = keys.has('KeyW') || keys.has('ArrowUp');
  const back = keys.has('KeyS') || keys.has('ArrowDown');
  input.throttle = (fwd ? 1 : 0) - (back ? 1 : 0);
  input.steer = (left ? 1 : 0) - (right ? 1 : 0);
  if (!isTouch) input.brake = keys.has('Space');
  else if (keys.has('Space')) input.brake = true;
  return input;
}
