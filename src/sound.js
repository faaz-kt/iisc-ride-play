// Ambient sound, all made in code (no audio files): birdsong by day, crickets at night, a soft wind, and
// the tyres humming with your speed. Starts on the first tap/key (browsers need that); the speaker button
// (or K) mutes it.
import { NIGHT } from './buildings.js?v=270102215313';

import { audioCtx } from './util.js?v=270102215313';

export function buildSound() {
  let ctx = null, master = null, tyreGain = null, tyreFilter = null, windGain = null, nextBird = 0, nextCricket = 0;
  let muted = (() => { try { return localStorage.getItem('iiscride-mute') === '1'; } catch (e) { return false; } })();
  const btn = document.createElement('button');
  btn.id = 'sound'; btn.setAttribute('aria-label', 'Sound on or off');
  const label = () => { btn.textContent = muted ? '🔇' : '🔊'; };
  label(); document.body.appendChild(btn);
  const setMute = (m) => { muted = m; label(); try { localStorage.setItem('iiscride-mute', m ? '1' : '0'); } catch (e) { /* private mode */ }
    if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.2); };
  btn.addEventListener('click', (e) => { e.stopPropagation(); init(); setMute(!muted); });
  addEventListener('keydown', (e) => { if (e.code === 'KeyK') { init(); setMute(!muted); } });

  function noise(seconds, brown) {
    const n = Math.floor(ctx.sampleRate * seconds), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    let last = 0;
    for (let i = 0; i < n; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
    const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s;
  }
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    ctx = audioCtx(); if (!ctx) return;
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
    // wind: soft filtered noise, slowly swelling
    const w = noise(4, false), wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420;
    windGain = ctx.createGain(); windGain.gain.value = 0.025; w.connect(wf).connect(windGain).connect(master); w.start();
    // tyres: brown noise through a band-pass whose level follows the speed
    const t = noise(3, true); tyreFilter = ctx.createBiquadFilter(); tyreFilter.type = 'bandpass'; tyreFilter.frequency.value = 300; tyreFilter.Q.value = 0.7;
    tyreGain = ctx.createGain(); tyreGain.gain.value = 0; t.connect(tyreFilter).connect(tyreGain).connect(master); t.start();
  }
  addEventListener('pointerdown', init, { once: true });
  addEventListener('keydown', init, { once: true });

  function chirp(t0, f0, f1, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(f0, t0); o.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function bird() {   // a short song: a few quick whistles, one of three kinds
    const t = ctx.currentTime + 0.05, kind = Math.floor(Math.random() * 3), base = 2200 + Math.random() * 1600, vol = 0.03 + Math.random() * 0.03;
    if (kind === 0) for (let i = 0; i < 3 + Math.random() * 4; i++) chirp(t + i * 0.13, base, base * 1.35, 0.09, vol);
    else if (kind === 1) { chirp(t, base * 1.3, base * 0.8, 0.25, vol); chirp(t + 0.32, base * 1.3, base * 0.8, 0.25, vol); }
    else for (let i = 0; i < 6; i++) chirp(t + i * 0.07, base + (i % 2) * 600, base + (i % 2) * 600 + 200, 0.05, vol * 0.8);   // koel-ish trill
  }
  function crickets() {
    const t = ctx.currentTime + 0.05, f = 4300 + Math.random() * 500;
    for (let i = 0; i < 12; i++) chirp(t + i * 0.045, f, f * 1.01, 0.03, 0.012);
  }

  return function update(dt, speed, time) {
    if (!ctx || muted) return;
    const now = ctx.currentTime, k = NIGHT.k;
    tyreGain.gain.setTargetAtTime(Math.min(0.16, Math.abs(speed) * 0.012), now, 0.1);
    tyreFilter.frequency.setTargetAtTime(220 + Math.abs(speed) * 25, now, 0.2);
    windGain.gain.setTargetAtTime(0.02 + 0.012 * Math.sin(time * 0.3), now, 0.5);
    if (now > nextBird) { if (k < 0.6) bird(); nextBird = now + 1.5 + Math.random() * 5 * (1 + k * 3); }
    if (now > nextCricket) { if (k > 0.4) crickets(); nextCricket = now + 0.6 + Math.random() * 1.4; }
  };
}
