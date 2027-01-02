// Place cards: what a place is, one fact, its opening hours and up to two official links. A card opens from a tap on a building
// or its floating name, from the box at the top of the screen, from the search box, or from a place picked on the full map.
// The texts are in src/places.js. Every one of them was checked against its source (see tools/make_places.py).
import { buildings, lawns, points } from './data.js?v=270102215313';
import { centroid } from './kit.js?v=270102215313';
import { PLACES } from './places.js?v=270102215313';
import { TINY, LONG, WORDS } from './names.js?v=270102215313';

// every place that has a name: key -> { key, name, x, z, b (its building, if it is one) }
export const ALL = new Map();
for (const b of buildings) if (b.label) { const [x, z] = centroid(b.poly); ALL.set(b.key, { key: b.key, name: b.label, x, z, b }); }
for (const l of lawns) if (l.label) { const [x, z] = centroid(l.poly); ALL.set(l.label, { key: l.label, name: l.label, x, z }); }
{ const [x, z] = points['Tata statue']; ALL.set('Tata statue', { key: 'Tata statue', name: 'Statue of Jamsetji Tata', x, z }); }

// ---- search: small letters only, no dots or dashes; also finds short names (CSA, ECE) and everyday words (food, doctor, atm)
const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’.]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const INDEX = [...ALL.values()].map((p) => ({ p, name: fold(p.name), words: ' ' + fold([p.name, TINY[p.key], LONG[p.key], WORDS[p.key]].filter(Boolean).join(' ')) + ' ' }));
const FIRST = ['Main Building', 'Library', 'UG office', 'Sarvam Complex', 'Health centre', 'Canara Bank'];   // shown before you type
export function findPlaces(text) {
  const q = fold(text); if (!q) return FIRST.map((k) => ALL.get(k)).filter(Boolean);
  const hits = [];
  for (const { p, name, words } of INDEX) {
    // best: a whole word; then the start of the name; then the start of any word; then anywhere; then every word typed starts one
    const s = words.includes(' ' + q + ' ') ? 0 : name.startsWith(q) ? 1 : words.includes(' ' + q) ? 2 : words.includes(q) && q.length > 2 ? 3 : q.split(' ').every((w) => words.includes(' ' + w)) ? 4 : -1;
    if (s >= 0) hits.push([s - (PLACES[p.key] ? 0.5 : 0), p]);
  }
  hits.sort((a, b) => a[0] - b[0] || a[1].name.localeCompare(b[1].name));
  const seen = new Set();   // two places with one name (the Postdoc Blocks) are listed once
  return hits.map((h) => h[1]).filter((p) => !seen.has(p.name) && seen.add(p.name)).slice(0, 7);
}

/** onGo(place, how): how = 'ride' or 'hover' */
export function buildCard(onGo) {
  const el = document.createElement('div');
  el.id = 'card'; el.className = 'hidden'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'About this place');
  el.innerHTML = `<button class="c-x" aria-label="Close">&times;</button><h2></h2><p class="c-line"></p><p class="c-fact"></p><p class="c-hours"></p><p class="c-links"></p>
    <div class="c-go"><button data-go="ride">&#128690; Ride here</button><button data-go="hover">&#128506;&#65039; From above</button></div>`;
  document.body.appendChild(el);
  const part = (q) => el.querySelector(q);
  const put = (q, text) => { const e = part(q); e.textContent = text || ''; e.classList.toggle('hidden', !text); };
  const link = (label, url) => { const a = document.createElement('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; a.textContent = label; return a; };
  let key = null;

  // here: you are already at this place, so there is nothing to ride to
  function open(k, here = false) {
    const p = ALL.get(k); if (!p) return false;
    const t = PLACES[k] || {}; key = k;
    part('h2').textContent = p.name; put('.c-line', t.line); put('.c-fact', t.fact); put('.c-hours', t.hours && `\u{1F552} ${t.hours}`);
    if (t.hours && t.hoursUrl) part('.c-hours').append(' ', link('Check today', t.hoursUrl));   // hours change, so the official page is always there
    const L = part('.c-links'); L.replaceChildren(...(t.links || []).filter(([, u]) => u !== t.hoursUrl).map(([l, u]) => link(l, u)));
    L.classList.toggle('hidden', !L.childElementCount);
    part('.c-go').classList.toggle('hidden', here);
    el.classList.remove('hidden'); el.scrollTop = 0; document.body.classList.add('carded');
    return true;
  }
  function close() { if (!key) return; key = null; el.classList.add('hidden'); document.body.classList.remove('carded'); }
  part('.c-x').addEventListener('click', close);
  for (const b of el.querySelectorAll('[data-go]')) b.addEventListener('click', () => { const p = ALL.get(key); if (p) onGo(p, b.dataset.go); });
  return { open, close, get key() { return key; } };
}
