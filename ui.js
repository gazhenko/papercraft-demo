// Paper UI: every screen is a sheet of cardstock (paper-ui.md section 3, 6): the title sheet with the loading line,
// the list (what is still out there), the scrapbook at the end. Captions and the hint are one serif line over the
// scene, no panel. Text stays real DOM text.
import { paperSheet, roughen, shape, rng } from 'papercraft/lib/paperkit-2d.js';

const $ = (s) => document.querySelector(s);
const Q = new URLSearchParams(location.search);
const CAPTURE = Q.has('capture');

// the fibre of the cardstock, once, as a seamless tile
document.documentElement.style.setProperty('--paper', `url(${paperSheet({ size: 384, color: '#f1e4c8', seed: 94 }).toDataURL()})`);

// torn edges: a roughened outline as clip-path (the same seed keeps the tear stable on resize)
function deckle(el, seed = 1, amp = 0.012) {
  const w = el.offsetWidth, h = el.offsetHeight; if (!w || !h) return;
  const a = w / h, i = 1.5 * amp;
  const pts = roughen(shape.rect(a - 2 * i, 1 - 2 * i), rng(seed), { amp, step: 0.012, tear: amp * 0.4, keepBase: false });
  el.style.clipPath = 'polygon(' + pts.map(([x, y]) => `${(50 + (x / a) * 100).toFixed(2)}% ${(100 - (y + i) * 100).toFixed(2)}%`).join(',') + ')';
}
const ro = new ResizeObserver((es) => { for (const e of es) deckle(e.target, +e.target.dataset.seed || 1, +e.target.dataset.amp || 0.012); });
const torn = (el) => ro.observe(el);

let capTimer = null, capQueue = [], capBusy = false;
function nextCaption() {
  if (!capQueue.length) { capBusy = false; return; }
  capBusy = true;
  const { text, sec, name } = capQueue.shift(), el = $('#caption');
  el.querySelector('.cap-name').textContent = name || '';
  el.querySelector('.cap-line').textContent = text;
  el.classList.toggle('named', !!name);
  el.classList.add('on');
  clearTimeout(capTimer);
  capTimer = setTimeout(() => { el.classList.remove('on'); capTimer = setTimeout(nextCaption, 900); }, sec * 1000);
}

export const UI = {
  CAPTURE,
  init() {
    for (const el of document.querySelectorAll('.sheet')) torn(el);
    if (CAPTURE) document.body.classList.add('capture');
  },
  progress(f, label) {
    const bar = $('#load-line'); if (bar) bar.style.setProperty('--f', Math.max(0, Math.min(1, f)).toFixed(3));
    const l = $('#load-label'); if (l && label) l.textContent = label === 'ready' ? '' : label + '…';
  },
  ready(onBegin) {
    const b = $('#begin');
    $('#title').classList.add('loaded');
    b.disabled = false;
    const go = () => { b.removeEventListener('click', go); removeEventListener('keydown', key, true); UI.hideTitle(); onBegin(); };
    const key = (e) => { if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); e.stopImmediatePropagation(); go(); } };
    b.addEventListener('click', go);
    addEventListener('keydown', key, true);
  },
  hideTitle() { const t = $('#title'); t.classList.add('away'); setTimeout(() => { t.hidden = true; }, 900); UI.showHint(); },
  showHint() {
    const h = $('#hint'); if (CAPTURE) return;
    h.classList.add('on');
    const off = (e) => {
      if (e.type === 'keydown' && !/^(Key[WASD]|Arrow)/.test(e.code)) return;
      if (e.type === 'pointerdown' && e.target.closest('.sheet,.btn')) return;
      setTimeout(() => h.classList.remove('on'), 1600);
      removeEventListener('keydown', off, true); removeEventListener('pointerdown', off, true);
    };
    addEventListener('keydown', off, true); addEventListener('pointerdown', off, true);
  },
  caption(text, sec = 4, name = '') {
    capQueue.push({ text, sec, name });
    if (capQueue.length > 2) capQueue.splice(0, capQueue.length - 2);   // never fall far behind the game
    if (!capBusy) nextCaption();
  },
  clearCaptions() { capQueue = []; clearTimeout(capTimer); $('#caption').classList.remove('on'); capBusy = false; },
  /** the list: what is in the wagon and what is still out there */
  setList(items) {
    const ul = $('#list-items'); ul.innerHTML = '';
    for (const it of items) {
      const li = document.createElement('li'); li.className = it.found ? 'got' : '';
      li.innerHTML = `<span class="what"></span><span class="where"></span>`;
      li.querySelector('.what').textContent = it.name; li.querySelector('.where').textContent = it.found ? 'in the wagon' : it.where;
      ul.appendChild(li);
    }
    const n = items.filter((i) => i.found).length;
    $('#list-count').textContent = `${n} of ${items.length}`;
  },
  listOpen: false,
  toggleList(open = !UI.listOpen) {
    UI.listOpen = open;
    const s = $('#list'); s.hidden = false;
    requestAnimationFrame(() => s.classList.toggle('open', open));
  },
  showEnd({ keepsakes, time, line, all, late }) {
    const s = $('#end');
    $('#end-time').textContent = `Home at ${time}`;
    $('#end-line').textContent = line;
    $('#end-stamp').textContent = all && !late ? 'Perfect day' : all ? 'Worth it' : late ? 'Past dark' : `${keepsakes.filter((k) => k.found).length} of 7`;
    const grid = $('#end-grid'); grid.innerHTML = '';
    keepsakes.forEach((k, i) => {
      const f = document.createElement('figure'); f.className = 'snap' + (k.found ? '' : ' blind');
      f.style.setProperty('--r', `${((i * 37) % 11 - 5) * 0.9}deg`);
      const img = document.createElement('img'); img.alt = k.name; img.src = k.canvas.toDataURL();
      const cap = document.createElement('figcaption'); cap.textContent = k.found ? k.name : `${k.name} — still out there`;
      f.append(img, cap); grid.appendChild(f);
    });
    s.hidden = false;
    requestAnimationFrame(() => { s.classList.add('open'); torn(s.querySelector('.sheet')); $('#again').focus({ preventScroll: true }); });
  },
  hideEnd() { const s = $('#end'); s.classList.remove('open'); setTimeout(() => { s.hidden = true; }, 750); },
  onAgain(fn) { $('#again').addEventListener('click', () => { UI.hideEnd(); fn(); }); },
};
