// Streetlights: the pieces of this world. Every THING here is designed for a late-summer suburb (papercraft SKILL.md
// law 4: each print a small layered paper collage: 3-5 inks, 3+ value steps, a contrasting accent, lit lips and short
// soft shadows from P.layer / drawnPiece). Each card kind returns [outline, paint]; constructions return a node.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, boxFold, prismFold, platform, layeredCard } from 'papercraft/lib/paperkit-3d.js';
import { C } from './palette.js';

const { shade, rgba, mix } = P2;
const D = P2.draw2;
const TAU = Math.PI * 2;

// ---- small drawing helpers (shape units, y up) ---------------------------------------------------------------------
const star = (g, x, y, r0, r1, n = 5, a0 = Math.PI / 2) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = a0 + i * Math.PI / n, r = i % 2 ? r1 : r0; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); };
const disc = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); };
// a five-lobed maple leaf, base at (x, y), pointing along a
function mapleLeaf(g, x, y, s, a) {
  g.save(); g.translate(x, y); g.rotate(a - Math.PI / 2); g.beginPath();
  const pts = [[0, 0], [-0.12, 0.18], [-0.46, 0.16], [-0.36, 0.34], [-0.5, 0.52], [-0.24, 0.56], [-0.18, 0.86], [0, 0.7], [0.18, 0.86], [0.24, 0.56], [0.5, 0.52], [0.36, 0.34], [0.46, 0.16], [0.12, 0.18]];
  pts.forEach(([px, py], i) => g[i ? 'lineTo' : 'moveTo'](px * s, py * s)); g.closePath(); g.fill(); g.restore();
}
// clapboard siding: a darker under-line and a lit lip per board, printed flat (the boards are print, the wall is the card)
function clapboards(P, col, step = 0.34) {
  const { box } = P;
  P.draw((g) => {
    for (let y = box.y0 + step; y < box.y1; y += step) {
      g.fillStyle = rgba(shade(col, -0.34), 0.42); g.fillRect(box.x0 - 1, y - 0.04, box.w + 2, 0.045);
      g.fillStyle = rgba(shade(col, 0.26), 0.55); g.fillRect(box.x0 - 1, y, box.w + 2, 0.03);
    }
  });
}
// shingles: staggered rows of tabs, two cut layers (alternate rows a step apart in value), a pale lip on each tab
function shingles(P, col, { row = 0.42, tab = 0.55 } = {}) {
  const { box, r } = P;
  P.gradient(shade(col, 0.06), shade(col, -0.12), 0.2); P.felt(0.5);
  for (const k of [0, 1]) {
    P.layer((g) => {
      let n = 0;
      for (let y = box.y0 + k * row; y < box.y1 + row; y += row * 2, n++) {
        const off = ((n + k) % 2) * tab * 0.5;
        for (let x = box.x0 - tab + off; x < box.x1 + tab; x += tab) {
          const v = r();
          g.fillStyle = v < 0.08 ? shade(col, 0.2) : v < 0.16 ? shade(col, -0.18) : shade(col, k ? -0.06 : 0.04);
          g.fillRect(x + 0.03, y, tab - 0.06, row * 1.15);
        }
      }
    }, col, { lip: 0.9, depth: 0.8, shade: 0.6 });
  }
  P.innerShade(shade(col, -0.6), { alpha: 0.3, blurPx: 10 });
}
// a window with shutters, cream frame, glass (lit at dusk through P.glow), mullions and a flower box
function windows(P, list, { wall, trim, shutter, flowers = true, boxColor = C.wood }) {
  // list: [[cx, y0, w, h], ...] in the card's units
  if (shutter) P.layer((g) => { for (const [cx, y, w, h] of list) { g.fillRect(cx - w / 2 - w * 0.42, y, w * 0.36, h); g.fillRect(cx + w / 2 + w * 0.06, y, w * 0.36, h); } }, shutter, { lip: 0.8 });
  if (shutter) P.draw((g) => { g.fillStyle = rgba(shade(shutter, -0.4), 0.55); for (const [cx, y, w, h] of list) for (const sx of [cx - w / 2 - w * 0.42, cx + w / 2 + w * 0.06]) for (let k = 1; k < 7; k++) g.fillRect(sx + w * 0.04, y + h * k / 7, w * 0.28, h * 0.035); });
  P.layer((g) => { for (const [cx, y, w, h] of list) g.fillRect(cx - w / 2 - 0.09, y - 0.09, w + 0.18, h + 0.18); }, trim, { lip: 0.9 });
  P.draw((g) => {
    for (const [cx, y, w, h] of list) {
      g.fillStyle = C.glass; g.fillRect(cx - w / 2, y, w, h);
      g.fillStyle = rgba('#a9c4d2', 0.55); g.beginPath(); g.moveTo(cx - w / 2, y + h * 0.55); g.lineTo(cx - w / 2 + w * 0.45, y + h); g.lineTo(cx - w / 2 + w * 0.7, y + h); g.lineTo(cx - w / 2, y + h * 0.2); g.fill();
      g.fillStyle = trim; g.fillRect(cx - 0.04, y, 0.08, h); g.fillRect(cx - w / 2, y + h / 2 - 0.04, w, 0.08);
    }
  });
  P.glow((g) => { for (const [cx, y, w, h] of list) g.fillRect(cx - w / 2, y, w, h); });
  if (flowers) {
    P.layer((g) => { for (const [cx, y, w] of list) g.fillRect(cx - w / 2 - 0.14, y - 0.42, w + 0.28, 0.32); }, boxColor, { lip: 0.8 });
    P.layer((g) => { const cols = [C.red, C.pink, C.yellow, '#f4f0e6']; let i = 0; for (const [cx, y, w] of list) for (let k = 0; k < 6; k++) { g.fillStyle = cols[(i++) % cols.length]; disc(g, cx - w / 2 + (k + 0.5) * w / 6, y - 0.06 + (k % 2) * 0.07, 0.11); } }, C.red, { lip: 0.7, depth: 0.6 });
  }
}
function door(P, cx, y0, { w = 0.95, h = 1.9, color, trim, lit = true }) {
  P.layer((g) => { g.fillRect(cx - w / 2 - 0.14, y0, w + 0.28, h + 0.16); }, trim, { lip: 0.9 });
  P.layer((g) => { g.fillRect(cx - w / 2, y0, w, h); }, color, { lip: 0.8 });
  P.draw((g) => {
    g.fillStyle = rgba(shade(color, -0.35), 0.7);
    for (const [px, py] of [[0.12, 0.12], [0.55, 0.12], [0.12, 0.42], [0.55, 0.42]]) g.fillRect(cx - w / 2 + w * px, y0 + h * py, w * 0.33, h * 0.24);
    g.fillStyle = C.glass; g.fillRect(cx - w / 2 + w * 0.18, y0 + h * 0.74, w * 0.64, h * 0.16);
    g.fillStyle = '#e8c35a'; disc(g, cx + w * 0.34, y0 + h * 0.46, 0.06);
  });
  if (lit) P.glow((g) => { g.fillRect(cx - w / 2 + w * 0.18, y0 + h * 0.74, w * 0.64, h * 0.16); });
}

// lettering on a drawn piece: P.text after its print (shape units, the same frame as the drawing)
const lettered = ([pts, paint], texts) => [pts, (P) => { paint(P); for (const [s, x, y, o] of texts) P.text(s, x, y, { weight: 700, ...o }); }];

// ---- trees (slotted crosses) ----------------------------------------------------------------------------------------
export function oak(rnd, { h = 10, leaf = C.oak, res = 24 } = {}) {
  const w = h * 0.84, cy = h * 0.58, rx = w * 0.46, ry = h * 0.36, tw = w * 0.11;
  const blobs = [];
  for (let i = 0; i < 9; i++) { const a = Math.PI * (0.03 + 0.94 * i / 8), rr = (0.29 + rnd() * 0.07) * rx; blobs.push([Math.cos(a) * (rx - rr * 0.95), cy + Math.sin(a) * (ry - rr * 0.85) - ry * 0.04, rr]); }
  blobs.push([0, cy + ry * 0.12, rx * 0.6], [-rx * 0.46, cy - ry * 0.4, rx * 0.36], [rx * 0.44, cy - ry * 0.38, rx * 0.34]);
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -tw / 2, 0, tw, cy, tw * 0.3);
    D.poly(g, [[-tw * 1.25, 0], [tw * 1.25, 0], [tw * 0.45, h * 0.12], [-tw * 0.45, h * 0.12]]);
    for (const [x, y, r] of blobs) D.ell(g, x, y, r, r * 0.94);
  }, { w: w * 1.06, h: h * 1.02, res, name: 'oak' });
  const paint = (P) => {
    const { r } = P;
    P.gradient(shade(leaf, 0.12), shade(leaf, -0.16), 0.55); P.felt(0.9);
    P.layer((g) => { for (const [x, y, rr] of blobs) { g.beginPath(); g.ellipse(x - rr * 0.16, y + rr * 0.12, rr * 0.7, rr * 0.6, 0, 0, TAU); g.fill(); } }, shade(leaf, 0.1), { lip: 0.9, depth: 0.9 });
    P.layer((g) => {
      P2.fillLimb(g, 0, -0.2, 0, cy * 0.4, (r() - 0.5) * tw, cy * 0.8, tw * 1.05, tw * 0.55);
      for (const s of [-1, 1]) P2.fillLimb(g, 0, cy * 0.66, s * rx * 0.25, cy * 0.84, s * rx * 0.6, cy + ry * 0.22, tw * 0.42, tw * 0.12);
      P2.fillLimb(g, 0, cy * 0.78, rx * 0.1, cy + ry * 0.2, -rx * 0.06, cy + ry * 0.6, tw * 0.34, tw * 0.1);
    }, C.bark, { lip: 0.8 });
    P.draw((g) => { g.fillStyle = rgba(shade(C.bark, -0.4), 0.5); for (let k = 0; k < 7; k++) g.fillRect(-tw * 0.3 + r() * tw * 0.5, h * 0.05 + r() * cy * 0.6, tw * 0.07, tw * (0.5 + r())); });
    const L = w * 0.135, placed = [];
    for (let guard = 0; placed.length < 24 && guard < 900; guard++) {
      const b = blobs[Math.floor(r() * blobs.length)], a = r() * TAU, d = Math.sqrt(r()) * b[2] * 0.85;
      const x = b[0] + Math.cos(a) * d, y = b[1] + Math.sin(a) * d;
      if (y < cy && Math.abs(x) < tw * 1.2) continue;
      if (placed.some((q) => Math.hypot(q.x - x, q.y - y) < L * 0.78)) continue;
      placed.push({ x, y, a: Math.atan2(y - cy * 0.75, x) + (r() - 0.5) * 1.1, L: L * (0.85 + r() * 0.3) });
    }
    const tones = [shade(leaf, 0.26), C.oakLight, shade(leaf, -0.26), C.gold];
    const toneOf = (i) => (i % 8 === 5 ? 3 : i % 3);
    P.layer((g) => placed.forEach((q, i) => { g.fillStyle = tones[toneOf(i)]; P2.fillLeaf(g, q.x - Math.cos(q.a) * q.L * 0.5, q.y - Math.sin(q.a) * q.L * 0.5, q.L, q.a, 0.36); }), tones[0], { lip: 0.75, depth: 0.85 });
    P.draw((g) => { g.lineCap = 'round'; g.lineWidth = L * 0.04; placed.forEach((q, i) => { const c = Math.cos(q.a), s = Math.sin(q.a), x = q.x - c * q.L * 0.5, y = q.y - s * q.L * 0.5; g.strokeStyle = rgba(shade(tones[toneOf(i)], -0.4), 0.5); g.beginPath(); g.moveTo(x + c * q.L * 0.12, y + s * q.L * 0.12); g.lineTo(x + c * q.L * 0.8, y + s * q.L * 0.8); g.stroke(); }); });
    P.innerShade(shade(leaf, -0.65), { alpha: 0.32, blurPx: 12 });
  };
  return [pts, paint];
}
// a maple at the end of August: green crown, already turning at the edges (orange, red, gold star leaves)
export function maple(rnd, { h = 9, res = 24 } = {}) {
  const w = h * 0.72, cy = h * 0.62, rx = w * 0.47, ry = h * 0.35, tw = w * 0.1;
  const crown = P2.shape.radial(rnd, { cx: 0, cy, rx, ry, lobes: 9, depth: 0.13, wobble: 0.04 });
  const pts = P2.fromDrawing((g) => { D.rect(g, -tw / 2, 0, tw, cy, tw * 0.3); D.poly(g, [[-tw, 0], [tw, 0], [tw * 0.4, h * 0.1], [-tw * 0.4, h * 0.1]]); D.poly(g, crown); }, { w: w * 1.06, h: h * 1.02, res, name: 'maple' });
  const leaf = C.oakB;
  const paint = (P) => {
    const { r } = P;
    P.gradient(shade(C.maple, 0.14), shade(leaf, -0.05), 0.2); P.felt(0.9);
    P.layer((g) => { g.beginPath(); g.ellipse(-rx * 0.08, cy - ry * 0.08, rx * 0.72, ry * 0.68, 0, 0, TAU); g.fill(); }, shade(leaf, 0.04), { lip: 0.9 });
    P.layer((g) => {
      P2.fillLimb(g, 0, -0.2, 0, cy * 0.45, 0, cy * 0.86, tw * 1.05, tw * 0.5);
      for (const s of [-1, 1]) P2.fillLimb(g, 0, cy * 0.72, s * rx * 0.3, cy * 0.9, s * rx * 0.56, cy + ry * 0.4, tw * 0.38, tw * 0.1);
    }, '#5e3c26', { lip: 0.8 });
    const L = w * 0.16, placed = [];
    for (let guard = 0; placed.length < 20 && guard < 900; guard++) {
      const a = r() * TAU, d = Math.sqrt(r()) * 0.86, x = Math.cos(a) * rx * d, y = cy + Math.sin(a) * ry * d;
      if (y < cy && Math.abs(x) < tw) continue;
      if (placed.some((q) => Math.hypot(q.x - x, q.y - y) < L * 0.72)) continue;
      placed.push({ x, y, a: Math.atan2(y - cy * 0.7, x) + (r() - 0.5) * 0.8, s: L * (0.85 + r() * 0.3), edge: d });
    }
    // the outer leaves have turned; the inner ones are still green
    const col = (q, i) => (q.edge > 0.62 ? [C.maple, C.mapleB, C.mapleGold][i % 3] : [shade(leaf, 0.22), C.oakLight, shade(leaf, -0.2)][i % 3]);
    P.layer((g) => placed.forEach((q, i) => { g.fillStyle = col(q, i); mapleLeaf(g, q.x, q.y - q.s * 0.4, q.s, q.a); }), C.maple, { lip: 0.75, depth: 0.85 });
    P.innerShade(shade(leaf, -0.65), { alpha: 0.3, blurPx: 12 });
  };
  return [pts, paint];
}
// a tall columnar poplar (the street trees of the 70s subdivisions)
export function poplar(rnd, { h = 11, res = 24 } = {}) {
  const w = h * 0.34, cy = h * 0.56, tw = w * 0.16;
  const crown = P2.shape.radial(rnd, { cx: 0, cy, rx: w * 0.5, ry: h * 0.44, lobes: 11, depth: 0.12, wobble: 0.05 });
  const pts = P2.fromDrawing((g) => { D.rect(g, -tw / 2, 0, tw, h * 0.3, 0.05); D.poly(g, crown); }, { w: w * 1.1, h: h * 1.02, res, name: 'poplar' });
  const col = '#5a7e43';
  const paint = (P) => {
    const { r, box } = P;
    P.gradient(shade(col, 0.16), shade(col, -0.16), 0.6); P.felt(0.8);
    P.layer((g) => { g.fillRect(-tw / 2, 0, tw, h * 0.3); }, C.bark, { lip: 0.8 });
    for (const [k, c] of [[0, shade(col, 0.25)], [1, shade(col, -0.22)], [2, '#9aaf55']]) P.layer((g) => {
      for (let y = h * 0.2 + k * 0.5; y < box.y1 - 0.4; y += 1.2) for (let x = -w * 0.4 + (k % 2) * 0.4; x < w * 0.4; x += 0.95) P2.fillLeaf(g, x, y, 0.95 + r() * 0.3, Math.PI / 2 + (r() - 0.5) * 1.2, 0.34);
    }, c, { lip: 0.7, depth: 0.8 });
    P.innerShade(shade(col, -0.65), { alpha: 0.32, blurPx: 10 });
  };
  return [pts, paint];
}

// ---- bushes, hedges, flowers (layered cards facing the camera) --------------------------------------------------------
export function hedgeLayers(rnd, { w = 5, h = 1.9, col = C.hedge } = {}) {
  const outline = (ww, hh) => {
    const top = [];
    for (let i = 0; i <= 40; i++) { const u = i / 40, x = -ww / 2 + u * ww, edge = Math.min(1, Math.min(u, 1 - u) * 10); top.push([x, hh * (0.86 + 0.08 * Math.abs(Math.sin(u * Math.PI * ww / 0.9 + 1))) * (0.55 + 0.45 * Math.sqrt(edge))]); }
    return [[-ww / 2, 0], ...top.slice(1, -1), [ww / 2, 0]];
  };
  const paint = (c, flowers) => (P) => {
    const { r, box } = P;
    P.gradient(shade(c, 0.12), shade(c, -0.14), 0.4); P.felt(0.8);
    P.layer((g) => { for (let k = 0; k < box.w * 3.2; k++) P2.fillLeaf(g, box.x0 + r() * box.w, box.y0 + r() * box.h * 0.9, 0.42 + r() * 0.22, Math.PI / 2 + (r() - 0.5) * 2.2, 0.38); }, shade(c, 0.22), { lip: 0.7, depth: 0.7 });
    P.layer((g) => { for (let k = 0; k < box.w * 1.6; k++) P2.fillLeaf(g, box.x0 + r() * box.w, box.y0 + r() * box.h * 0.9, 0.42 + r() * 0.2, Math.PI / 2 + (r() - 0.5) * 2.2, 0.38); }, shade(c, -0.2), { lip: 0.7, depth: 0.7 });
    if (flowers) P.layer((g) => { for (let k = 0; k < box.w * 1.2; k++) { g.fillStyle = flowers[k % flowers.length]; star(g, box.x0 + r() * box.w, box.y0 + box.h * (0.2 + r() * 0.65), 0.12, 0.05, 5, r()); } }, flowers[0], { lip: 0.8, depth: 0.6 });
    P.innerShade(shade(c, -0.6), { alpha: 0.3, blurPx: 8 });
  };
  return [
    { pts: outline(w, h), paint: paint(shade(col, -0.08), null) },
    { pts: outline(w * 0.86, h * 0.72).map(([x, y]) => [x + w * 0.04, y]), paint: paint(shade(col, 0.14), rnd() < 0.5 ? ['#f6f0e4', '#f3d7e0'] : null), z: 0.4 },
  ];
}
export function hydrangeaLayers(rnd, { w = 3.6, h = 2.2 } = {}) {
  const hue = [['#8fa8dc', '#b6c6ec', '#6f86c4'], ['#e7a0b8', '#f3c6d4', '#cf7f9c'], ['#b8a2d8', '#d4c6ea', '#9a82c0']][Math.floor(rnd() * 3)];
  const mound = (ww, hh) => P2.roughen(P2.shape.mound(rnd, { w: ww, h: hh, lobes: 6, depth: 0.22 }), rnd);
  const paint = (front) => (P) => {
    const { r, box } = P;
    P.gradient(shade(C.hedgeB, 0.08), shade(C.hedge, -0.1), 0.3); P.felt(0.7);
    P.layer((g) => { for (let k = 0; k < box.w * 2.5; k++) P2.fillLeaf(g, box.x0 + r() * box.w, box.y0 + r() * box.h * 0.7, 0.5 + r() * 0.2, Math.PI / 2 + (r() - 0.5) * 2.4, 0.42); }, shade(C.hedgeB, 0.12), { lip: 0.7, depth: 0.7 });
    const balls = []; for (let k = 0; k < (front ? 4 : 5); k++) balls.push([box.x0 + box.w * (0.15 + 0.7 * r()), box.y0 + box.h * (0.4 + 0.42 * r()), box.w * (0.11 + 0.04 * r())]);
    P.layer((g) => { balls.forEach(([x, y, rr], i) => { g.fillStyle = hue[i % 2]; disc(g, x, y, rr); }); }, hue[0], { lip: 0.9, depth: 0.9 });
    P.layer((g) => { for (const [x, y, rr] of balls) for (let k = 0; k < 7; k++) { const a = r() * TAU, d = r() * rr * 0.7; g.fillStyle = k % 2 ? hue[1] : hue[2]; star(g, x + Math.cos(a) * d, y + Math.sin(a) * d, rr * 0.3, rr * 0.14, 4, r()); } }, hue[1], { lip: 0.7, depth: 0.5 });
    P.innerShade(shade(C.hedge, -0.6), { alpha: 0.3, blurPx: 8 });
  };
  return [{ pts: mound(w, h), paint: paint(false) }, { pts: mound(w * 0.78, h * 0.7).map(([x, y]) => [x - w * 0.06, y]), paint: paint(true), z: 0.4 }];
}
export function flowerBed(rnd, { w = 3.4, h = 1.3 } = {}) {
  const cols = [[C.red, '#f3e3c4'], [C.yellow, C.orange], [C.pink, '#f6eedc'], ['#9b7ed0', C.yellow]][Math.floor(rnd() * 4)];
  const pts = P2.roughen(P2.shape.mound(rnd, { w, h, lobes: 9, depth: 0.26 }), rnd);
  return [pts, (P) => {
    const { r, box } = P;
    P.gradient(shade(C.hedgeB, 0.1), shade(C.hedge, -0.1), 0.3); P.felt(0.6);
    P.layer((g) => { for (let k = 0; k < box.w * 4; k++) P2.fillLeaf(g, box.x0 + r() * box.w, box.y0, 0.6 + r() * 0.5, Math.PI / 2 + (r() - 0.5) * 1.0, 0.22); }, shade(C.hedgeB, 0.2), { lip: 0.6, depth: 0.6 });
    P.layer((g) => { for (let k = 0; k < box.w * 2.4; k++) { g.fillStyle = cols[k % 4 === 3 ? 1 : 0]; const x = box.x0 + box.w * (0.06 + 0.88 * r()), y = box.y0 + box.h * (0.35 + 0.5 * r()); for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; disc(g, x + Math.cos(a) * 0.1, y + Math.sin(a) * 0.1, 0.09); } } }, cols[0], { lip: 0.9, depth: 0.7 });
    P.draw((g) => { g.fillStyle = rgba('#4a2a10', 0.55); for (let k = 0; k < box.w * 2; k++) disc(g, box.x0 + r() * box.w, box.y0 + box.h * (0.35 + 0.5 * r()), 0.035); });
    P.innerShade(shade(C.hedge, -0.6), { alpha: 0.3, blurPx: 7 });
  }];
}
export function sunflowers(rnd, { h = 4.6 } = {}) {
  const heads = [[-0.42, h * 0.86, 0.62], [0.38, h * 0.74, 0.55], [0.02, h * 0.6, 0.48]];
  const pts = P2.fromDrawing((g) => {
    for (const [x, y] of heads) { D.rect(g, x * 0.5 - 0.09, 0, 0.18, y); }
    D.poly(g, [[-0.5, 0], [0.5, 0], [0.1, 0.5], [-0.1, 0.5]]);
    for (const [x, y, r] of heads) { D.ell(g, x, y, r * 1.08, r * 1.08); }
    for (const s of [-1, 1]) D.ell(g, s * 0.42, h * 0.38, 0.42, 0.2, s * 0.5);
  }, { w: 2.6, h: h + 0.8, res: 50, name: 'sunflowers' });
  return [pts, (P) => {
    const { r } = P;
    P.fill('#5f8a3e'); P.felt(0.6);
    P.layer((g) => { for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 0.42, h * 0.38, 0.42, 0.2, s * 0.5, 0, TAU); g.fill(); } }, '#7da046', { lip: 0.8 });
    P.layer((g) => { for (const [x, y, rr] of heads) for (let k = 0; k < 14; k++) { const a = k / 14 * TAU; P2.fillLeaf(g, x + Math.cos(a) * rr * 0.35, y + Math.sin(a) * rr * 0.35, rr * 0.72, a, 0.3); } }, C.yellow, { lip: 0.9 });
    P.layer((g) => { for (const [x, y, rr] of heads) disc(g, x, y, rr * 0.42); }, '#6a3a1a', { lip: 0.6 });
    P.draw((g) => { g.fillStyle = rgba('#e8a33a', 0.7); for (const [x, y, rr] of heads) for (let k = 0; k < 16; k++) { const a = r() * TAU, d = Math.sqrt(r()) * rr * 0.36; disc(g, x + Math.cos(a) * d, y + Math.sin(a) * d, 0.035); } });
    P.innerShade('#2a3a14', { alpha: 0.3, blurPx: 6 });
  }];
}
export function grassTuft(rnd, { w = 2.4, h = 1.8 } = {}) {
  const pts = P2.shape.mound(rnd, { w, h, lobes: 9, depth: 0.45 });
  return [pts, (P) => {
    const { r, box } = P;
    P.gradient('#a5ad62', '#788845', 0); P.felt(0.6);
    for (const c of ['#c2c27a', '#6f7f3f']) P.layer((g) => { for (let k = 0; k < 9; k++) P2.fillLeaf(g, box.x0 + box.w * (0.1 + 0.8 * r()), 0, box.h * (0.6 + r() * 0.4), Math.PI / 2 + (r() - 0.5) * 0.9, 0.14); }, c, { lip: 0.7, depth: 0.6 });
    P.innerShade('#3a3a14', { alpha: 0.3, blurPx: 6 });
  }];
}

// ---- props -------------------------------------------------------------------------------------------------------------
export function mailbox(rnd, { col = [C.blue, C.metal, '#2d6a4f', C.red][Math.floor(rnd() * 4)], num = 10 + Math.floor(rnd() * 80) } = {}) {
  return lettered(mailboxPiece(col), [[String(num), -0.02, 1.72, { size: 0.26, color: '#f6edd8' }]]);
}
function mailboxPiece(col) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodDark); D.rect(g, -0.12, 0, 0.24, 1.45);
    g.fillStyle = ink(C.wood); D.rect(g, -0.5, 1.35, 1.0, 0.12);
    g.fillStyle = ink(col); D.rect(g, -0.55, 1.45, 1.1, 0.55, 0.24);
    g.fillStyle = ink(shade(col, -0.25)); D.rect(g, -0.55, 1.45, 0.16, 0.55, 0.05);
    g.fillStyle = ink(C.red); D.rect(g, 0.42, 1.6, 0.1, 0.62); D.rect(g, 0.42, 2.0, 0.34, 0.2);
  }, { w: 1.8, h: 2.4, name: 'mailbox' });
}
export function picketFence(rnd, { w = 5, h = 1.5, col = C.fence } = {}) {
  const n = Math.round(w / 0.42);
  const pts = P2.fromDrawing((g) => {
    D.rect(g, -w / 2, h * 0.22, w, 0.16); D.rect(g, -w / 2, h * 0.62, w, 0.16);
    for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; D.poly(g, [[x - 0.13, 0], [x + 0.13, 0], [x + 0.13, h * 0.86], [x, h], [x - 0.13, h * 0.86]]); }
  }, { w: w + 0.2, h: h + 0.1, res: 50, name: 'fence' });
  return [pts, (P) => {
    const { box, r } = P;
    P.gradient(shade(col, 0.06), shade(col, -0.12), 0.3); P.felt(0.4);
    P.layer((g) => { g.fillRect(box.x0, h * 0.22, box.w, 0.16); g.fillRect(box.x0, h * 0.62, box.w, 0.16); }, shade(col, -0.1), { lip: 0.8 });
    P.draw((g) => { g.fillStyle = rgba(shade(col, -0.4), 0.35); for (let i = 0; i < n; i++) { const x = -w / 2 + (i + 0.5) * w / n; g.fillRect(x + 0.05, 0.1, 0.03, h * 0.7); if (r() < 0.3) g.fillRect(x - 0.08, h * (0.3 + r() * 0.4), 0.08, 0.05); } });
    P.innerShade(shade(col, -0.6), { alpha: 0.25, blurPx: 5 });
  }];
}
export function trashCan() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.metal); D.poly(g, [[-0.5, 0], [0.5, 0], [0.56, 1.45], [-0.56, 1.45]]);
    g.fillStyle = ink(C.metalDark); D.rect(g, -0.62, 1.42, 1.24, 0.18, 0.06); D.rect(g, -0.16, 1.6, 0.32, 0.12, 0.05);
    g.fillStyle = ink(shade(C.metal, 0.18)); D.rect(g, -0.53, 0.35, 1.06, 0.1); D.rect(g, -0.55, 0.95, 1.1, 0.1);
    g.fillStyle = ink(shade(C.metal, -0.3), 'print'); for (let k = 0; k < 5; k++) D.rect(g, -0.4 + k * 0.2, 0.1, 0.04, 1.2);
  }, { w: 1.4, h: 1.8, name: 'trash' });
}
export function hydrant() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.yellow); D.rect(g, -0.3, 0, 0.6, 1.1, 0.1); D.ell(g, 0, 1.12, 0.3, 0.26);
    g.fillStyle = ink(shade(C.yellow, -0.2)); D.rect(g, -0.44, 0, 0.88, 0.16, 0.05); D.rect(g, -0.5, 0.62, 1.0, 0.2, 0.08); D.rect(g, -0.08, 1.3, 0.16, 0.12);
    g.fillStyle = ink(C.red); D.ell(g, 0, 0.72, 0.13, 0.13);
  }, { w: 1.2, h: 1.6, name: 'hydrant' });
}
export function bike(rnd, { col = [C.red, C.purple, C.blue][Math.floor(rnd() * 3)] } = {}) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#2c2626'); D.ell(g, -0.95, 0.55, 0.55, 0.55); D.ell(g, 0.95, 0.55, 0.55, 0.55);
    g.fillStyle = ink('#c9c2b4'); D.ell(g, -0.95, 0.55, 0.4, 0.4); D.ell(g, 0.95, 0.55, 0.4, 0.4);
    g.fillStyle = ink(col); D.poly(g, [[-0.95, 0.5], [-0.85, 0.62], [0.05, 0.62], [0.72, 1.2], [0.82, 1.1], [0.05, 0.45], [-0.85, 0.42]]); D.poly(g, [[0.0, 0.45], [0.12, 0.45], [-0.35, 1.2], [-0.47, 1.2]]); D.poly(g, [[0.88, 0.55], [1.0, 0.55], [0.72, 1.55], [0.6, 1.55]]);
    g.fillStyle = ink(C.cream); D.rect(g, -0.85, 1.18, 0.8, 0.16, 0.08);
    g.fillStyle = ink('#3a3030'); D.rect(g, 0.38, 1.5, 0.62, 0.1, 0.05);
    g.fillStyle = ink(C.pink); for (const a of [-0.3, 0, 0.3]) D.poly(g, [[0.98, 1.55], [1.02, 1.5], [1.32 + a * 0.2, 1.2 + a], [1.26 + a * 0.2, 1.17 + a]]);
    g.fillStyle = ink('#c9c2b4', 'print'); for (const cx of [-0.95, 0.95]) for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI; g.save(); g.translate(cx, 0.55); g.rotate(a); g.fillRect(-0.36, -0.015, 0.72, 0.03); g.restore(); }
  }, { w: 3.0, h: 1.8, name: 'bike' });
}
export function flamingo() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#3a3030'); D.rect(g, -0.08, 0, 0.07, 1.1); D.rect(g, 0.12, 0, 0.07, 1.1);
    g.fillStyle = ink(C.pink); D.ell(g, 0.05, 1.3, 0.55, 0.32, -0.15); D.poly(g, [[0.4, 1.38], [0.52, 1.45], [0.62, 2.15], [0.5, 2.15]]); D.ell(g, 0.62, 2.22, 0.18, 0.15);
    g.fillStyle = ink(shade(C.pink, -0.18)); D.ell(g, -0.05, 1.32, 0.34, 0.18, -0.2);
    g.fillStyle = ink('#f3e6c8'); D.poly(g, [[0.76, 2.24], [1.02, 2.12], [0.98, 2.02], [0.75, 2.14]]);
    g.fillStyle = ink('#2a1a12', 'print'); D.ell(g, 0.66, 2.26, 0.035, 0.035); D.poly(g, [[0.98, 2.04], [1.02, 2.12], [1.08, 2.0]]);
  }, { w: 1.8, h: 2.5, name: 'flamingo' });
}
export function lawnChair(rnd) {
  const [a, b] = [[C.green, C.cream], [C.blue, C.cream], [C.orange, C.cream]][Math.floor(rnd() * 3)];
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.metal); D.rect(g, -0.6, 0, 0.08, 1.0); D.rect(g, 0.52, 0, 0.08, 1.0); D.rect(g, -0.62, 0.62, 1.24, 0.08);
    g.fillStyle = ink(a); D.rect(g, -0.55, 0.62, 1.1, 1.0, 0.04);
    g.fillStyle = ink(b); for (let k = 0; k < 4; k++) D.rect(g, -0.55, 0.7 + k * 0.24, 1.1, 0.1);
    g.fillStyle = ink(shade(a, -0.25), 'print'); for (let k = 0; k < 5; k++) D.rect(g, -0.5 + k * 0.24, 0.62, 0.05, 1.0);
    g.fillStyle = ink(C.metalDark); D.rect(g, -0.66, 0.95, 0.2, 0.08); D.rect(g, 0.46, 0.95, 0.2, 0.08);
  }, { w: 1.5, h: 1.8, name: 'lawn chair' });
}
export function grill() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#3e3a38'); D.rect(g, -0.42, 0, 0.07, 0.9); D.rect(g, 0.35, 0, 0.07, 0.9); D.rect(g, -0.04, 0, 0.07, 0.9);
    g.fillStyle = ink('#2e2a2a'); D.ell(g, 0, 1.0, 0.62, 0.42); D.ell(g, 0, 1.08, 0.6, 0.36);
    g.fillStyle = ink('#4a4442'); D.rect(g, -0.62, 0.98, 1.24, 0.1);
    g.fillStyle = ink(C.metal); D.rect(g, -0.1, 1.44, 0.2, 0.08, 0.03);
    g.fillStyle = ink('#7a6e68', 'print'); D.ell(g, -0.25, 1.22, 0.12, 0.06);
    g.fillStyle = ink('#2c2626'); D.ell(g, -0.42, 0.13, 0.12, 0.12);
  }, { w: 1.5, h: 1.7, name: 'grill' });
}
export function birdbath() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#cfc6b4'); D.poly(g, [[-0.4, 0], [0.4, 0], [0.18, 0.2], [0.14, 0.95], [0.55, 1.05], [0.62, 1.2], [-0.62, 1.2], [-0.55, 1.05], [-0.14, 0.95], [-0.18, 0.2]]);
    g.fillStyle = ink(C.sky); D.rect(g, -0.5, 1.12, 1.0, 0.08, 0.04);
    g.fillStyle = ink(shade('#cfc6b4', -0.2), 'print'); D.rect(g, -0.12, 0.3, 0.05, 0.6);
    g.fillStyle = ink('#7a5a44'); D.ell(g, 0.35, 1.32, 0.16, 0.12); D.ell(g, 0.48, 1.42, 0.08, 0.07);
    g.fillStyle = ink(C.orange, 'print'); D.ell(g, 0.32, 1.3, 0.08, 0.06);
  }, { w: 1.5, h: 1.6, name: 'birdbath' });
}
export function sprinkler() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.green); D.rect(g, -0.3, 0, 0.6, 0.12, 0.05); D.rect(g, -0.05, 0.1, 0.1, 0.4);
    g.fillStyle = ink(C.yellow); D.rect(g, -0.4, 0.45, 0.8, 0.1, 0.05);
  }, { w: 1.0, h: 0.7, name: 'sprinkler' });
}
export function hoop() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#4b4f52'); D.rect(g, -0.12, 0, 0.24, 4.4);
    g.fillStyle = ink(C.cream); D.rect(g, -1.0, 3.9, 2.0, 1.3, 0.06);
    g.fillStyle = ink(C.orange); D.rect(g, -0.4, 4.02, 0.8, 0.6);
    g.fillStyle = ink(C.cream); D.rect(g, -0.3, 4.12, 0.6, 0.4);
    g.fillStyle = ink(C.orange); D.rect(g, -0.42, 3.86, 0.84, 0.1);
    g.fillStyle = ink('#f6f0e4'); D.poly(g, [[-0.4, 3.86], [0.4, 3.86], [0.24, 3.3], [-0.24, 3.3]]);
    g.fillStyle = ink('#bdb4a4', 'print'); for (let k = 0; k < 4; k++) { D.rect(g, -0.32 + k * 0.2, 3.32, 0.03, 0.52); } D.rect(g, -0.34, 3.6, 0.68, 0.03);
  }, { w: 2.2, h: 5.4, name: 'hoop' });
}
export function clothesline(rnd) {
  const items = [[-1.9, 0.9, C.blue, 'shirt'], [-0.6, 1.4, '#f4eee0', 'sheet'], [0.9, 0.7, C.red, 'shirt'], [1.9, 0.5, C.yellow, 'sock']];
  const h = 3.2;
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodDark); D.rect(g, -2.8, 0, 0.16, h); D.rect(g, 2.64, 0, 0.16, h); D.rect(g, -3.0, h - 0.2, 0.56, 0.12); D.rect(g, 2.44, h - 0.2, 0.56, 0.12);
    g.fillStyle = ink('#e9e2d2'); D.rect(g, -2.7, h - 0.36, 5.4, 0.06);
    for (const [x, w, c, kind] of items) {
      g.fillStyle = ink(c);
      if (kind === 'shirt') D.poly(g, [[x - w / 2, h - 0.33], [x + w / 2, h - 0.33], [x + w / 2 + 0.3, h - 0.75], [x + w / 2 - 0.05, h - 0.85], [x + w / 2 - 0.05, h - 1.6], [x - w / 2 + 0.05, h - 1.6], [x - w / 2 + 0.05, h - 0.85], [x - w / 2 - 0.3, h - 0.75]]);
      else if (kind === 'sheet') D.poly(g, [[x - w / 2, h - 0.33], [x + w / 2, h - 0.33], [x + w / 2 + 0.05, h - 1.9], [x, h - 1.8], [x - w / 2 - 0.05, h - 1.95]]);
      else { D.poly(g, [[x - 0.12, h - 0.33], [x + 0.12, h - 0.33], [x + 0.12, h - 0.9], [x + 0.4, h - 1.0], [x + 0.36, h - 1.18], [x - 0.12, h - 1.05]]); }
      g.fillStyle = ink(C.wood, 'print'); D.rect(g, x - w / 2 + 0.05, h - 0.42, 0.06, 0.16); D.rect(g, x + w / 2 - 0.11, h - 0.42, 0.06, 0.16);
    }
    g.fillStyle = ink('#f4eee0', 'print'); D.rect(g, -2.3, h - 1.1, 0.8, 0.06); D.rect(g, 0.5, h - 1.1, 0.8, 0.06);
    g.fillStyle = ink(C.sky, 'print'); for (let k = 0; k < 4; k++) D.rect(g, -1.1 + k * 0.3, h - 1.8, 0.12, 1.4);
  }, { w: 6.2, h: h + 0.1, res: 50, name: 'clothesline' });
}
export function bench(rnd, { col = '#3f6f55' } = {}) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#3a3433'); D.rect(g, -1.4, 0, 0.14, 0.75); D.rect(g, 1.26, 0, 0.14, 0.75); D.rect(g, -1.4, 0.6, 0.14, 0.9); D.rect(g, 1.26, 0.6, 0.14, 0.9);
    g.fillStyle = ink(col); D.rect(g, -1.5, 0.66, 3.0, 0.16, 0.04); D.rect(g, -1.5, 1.0, 3.0, 0.18, 0.04); D.rect(g, -1.5, 1.3, 3.0, 0.18, 0.04);
    g.fillStyle = ink(shade(col, -0.3), 'print'); for (const y of [0.72, 1.07, 1.37]) D.rect(g, -1.45, y, 2.9, 0.03);
  }, { w: 3.2, h: 1.6, name: 'bench' });
}
export function payphone() {
  return lettered(P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#4a4f55'); D.rect(g, -0.1, 0, 0.2, 1.5);
    g.fillStyle = ink('#b8bcc0'); D.rect(g, -0.55, 1.4, 1.1, 1.5, 0.08);
    g.fillStyle = ink(C.blue); D.rect(g, -0.6, 2.75, 1.2, 0.35, 0.05);
    g.fillStyle = ink('#2e3236'); D.rect(g, -0.38, 1.62, 0.22, 0.85, 0.08);
    g.fillStyle = ink('#d9dcde'); D.rect(g, 0.0, 1.9, 0.4, 0.5, 0.04);
    g.fillStyle = ink('#2e3236', 'print'); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) D.rect(g, 0.04 + j * 0.12, 1.96 + i * 0.11, 0.08, 0.07);
  }, { w: 1.4, h: 3.2, name: 'payphone' }), [['PHONE', 0, 2.92, { size: 0.22, color: '#f6edd8' }]]);
}
export function stopSign() {
  return lettered(P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#8f9599'); D.rect(g, -0.08, 0, 0.16, 3.4);
    g.fillStyle = ink('#f4efe4'); { const p = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; p.push([Math.cos(a) * 0.72, 3.6 + Math.sin(a) * 0.72]); } D.poly(g, p); }
    g.fillStyle = ink(C.red); { const p = []; for (let i = 0; i < 8; i++) { const a = Math.PI / 8 + i * Math.PI / 4; p.push([Math.cos(a) * 0.62, 3.6 + Math.sin(a) * 0.62]); } D.poly(g, p); }
  }, { w: 1.6, h: 4.4, name: 'stop' }), [['STOP', 0, 3.6, { size: 0.36, color: '#f4efe4' }]]);
}
export function streetSign(names) {
  return lettered(P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#8f9599'); D.rect(g, -0.08, 0, 0.16, 3.9);
    g.fillStyle = ink('#2f6a4a'); D.rect(g, -1.3, 3.6, 2.6, 0.42, 0.06);
  }, { w: 2.8, h: 4.2, name: 'street sign' }), [[names, 0, 3.81, { size: 0.27, color: '#f4efe4' }]]);
}
/** The lemonade stand: a crate table with a striped skirt, a pitcher and paper cups, a hand-lettered sign on two posts. */
export function lemonadeStand() {
  return lettered(P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.woodDark); D.rect(g, -1.55, 0, 0.14, 2.6); D.rect(g, 1.41, 0, 0.14, 2.6);
    g.fillStyle = ink('#f3ead6'); D.rect(g, -1.65, 2.3, 3.3, 0.75, 0.06);
    g.fillStyle = ink(C.wood); D.rect(g, -1.4, 0, 2.8, 1.15, 0.04);
    g.fillStyle = ink(C.yellow); for (let i = 0; i < 7; i++) if (i % 2 === 0) D.rect(g, -1.4 + i * 0.4, 0.05, 0.4, 1.0);
    g.fillStyle = ink('#c9a35c'); D.rect(g, -1.5, 1.1, 3.0, 0.14, 0.04);
    g.fillStyle = ink('#f6e27a'); D.rect(g, -0.75, 1.24, 0.5, 0.62, 0.12);
    g.fillStyle = ink('#e2eef0'); D.rect(g, -0.8, 1.5, 0.6, 0.42, 0.1);
    g.fillStyle = ink('#f6e27a', 'print'); D.rect(g, -0.74, 1.3, 0.48, 0.5, 0.1);
    g.fillStyle = ink('#f4efe4'); for (const x of [0.25, 0.6, 0.95]) D.poly(g, [[x - 0.13, 1.24], [x + 0.13, 1.24], [x + 0.17, 1.6], [x - 0.17, 1.6]]);
    g.fillStyle = ink(C.red, 'print'); for (const x of [0.25, 0.6, 0.95]) D.rect(g, x - 0.15, 1.42, 0.3, 0.05);
    g.fillStyle = ink(C.yellow); D.ell(g, -0.95, 1.36, 0.14, 0.14); D.ell(g, -1.2, 1.32, 0.12, 0.12);
  }, { w: 3.5, h: 3.1, name: 'lemonade stand' }), [['LEMONADE 25¢', 0, 2.68, { size: 0.3, color: C.red, weight: 700 }]]);
}
// the streetlamp: a slotted cross (a post is round); the globe is a pane that glows only when THIS lamp catches
export function streetlamp() {
  const h = 5.4, L0 = h - 0.05, L1 = h + 1.0;   // the lantern: wider at the top, a pyramid cap, a finial
  const glass = (g, k = 0) => { g.beginPath(); g.moveTo(-0.3 + k, L0 + 0.12); g.lineTo(0.3 - k, L0 + 0.12); g.lineTo(0.5 - k, L1 - 0.1); g.lineTo(-0.5 + k, L1 - 0.1); g.closePath(); g.fill(); };
  const pts = P2.fromDrawing((g) => {
    D.poly(g, [[-0.42, 0], [0.42, 0], [0.32, 0.35], [0.18, 0.6], [0.13, h - 0.2], [-0.13, h - 0.2], [-0.18, 0.6], [-0.32, 0.35]]);
    D.rect(g, -0.26, h - 0.3, 0.52, 0.3);
    D.poly(g, [[-0.36, L0], [0.36, L0], [0.6, L1], [-0.6, L1]]);
    D.poly(g, [[-0.72, L1 - 0.04], [0.72, L1 - 0.04], [0.12, L1 + 0.5], [-0.12, L1 + 0.5]]);
    D.ell(g, 0, L1 + 0.56, 0.11, 0.11);
  }, { w: 1.6, h: L1 + 0.75, res: 60, name: 'streetlamp' });
  return [pts, (P) => {
    P.gradient('#47705c', '#2d4a3e', 0.4); P.felt(0.4);
    P.layer((g) => { g.fillRect(-0.44, 0, 0.88, 0.22); g.fillRect(-0.2, 1.9, 0.4, 0.14); g.fillRect(-0.28, h - 0.3, 0.56, 0.12); }, '#5d8a72', { lip: 0.8 });
    P.layer((g) => glass(g), '#9a7e54', { lip: 0.7 });
    P.draw((g) => { g.fillStyle = 'rgba(70,52,30,0.55)'; g.fillRect(-0.025, L0 + 0.12, 0.05, L1 - L0 - 0.22); g.fillRect(-0.4, L0 + 0.55, 0.8, 0.04); });
    P.layer((g) => { g.beginPath(); g.moveTo(-0.72, L1 - 0.04); g.lineTo(0.72, L1 - 0.04); g.lineTo(0.12, L1 + 0.5); g.lineTo(-0.12, L1 + 0.5); g.fill(); }, '#2f4f42', { lip: 0.9 });
    P.glow((g) => glass(g, 0.02));
    P.innerShade('#0e1612', { alpha: 0.28, blurPx: 4 });
  }];
}
// the sandlot's backstop: a curved chain-link fence of three panels (a layered flat), posts and rails
export function backstopPanel(rnd, { w = 4.2, h = 3.8 } = {}) {
  return [P2.fromDrawing((g) => { D.rect(g, -w / 2, 0, w, h); }, { w: w + 0.2, h: h + 0.1, res: 30, name: 'backstop' }), (P) => {
    const { box } = P;
    P.fill('#9ea4a2'); P.felt(0.3);
    P.draw((g) => { g.strokeStyle = rgba('#5f6664', 0.75); g.lineWidth = 0.035; for (let k = -12; k < 24; k++) { g.beginPath(); g.moveTo(box.x0 + k * 0.32, 0); g.lineTo(box.x0 + k * 0.32 + h, h); g.stroke(); g.beginPath(); g.moveTo(box.x0 + k * 0.32, 0); g.lineTo(box.x0 + k * 0.32 - h, h); g.stroke(); } });
    P.layer((g) => { g.fillRect(box.x0, 0, 0.18, h); g.fillRect(box.x1 - 0.18, 0, 0.18, h); g.fillRect(box.x0, h - 0.16, box.w, 0.16); g.fillRect(box.x0, h * 0.45, box.w, 0.1); }, '#6c7472', { lip: 0.9 });
    P.innerShade('#2a2e2e', { alpha: 0.25, blurPx: 6 });
  }];
}

// ---- critters (cards facing +x; paper-life flips them) ------------------------------------------------------------------
export function dog() {
  return P2.drawnPiece((g, ink) => {
    const c = '#d9a45a';
    g.fillStyle = ink(c); D.rect(g, -0.7, 0, 0.18, 0.55); D.rect(g, 0.45, 0, 0.18, 0.55); D.ell(g, 0, 0.72, 0.85, 0.36); D.poly(g, [[-0.8, 0.82], [-1.25, 1.15], [-1.18, 1.22], [-0.7, 0.92]]);
    g.fillStyle = ink(c); D.ell(g, 0.88, 1.18, 0.36, 0.32); D.ell(g, 1.2, 1.08, 0.24, 0.16);
    g.fillStyle = ink(shade(c, -0.25)); D.ell(g, 0.74, 1.12, 0.14, 0.3, 0.3);
    g.fillStyle = ink(C.red); D.rect(g, 0.55, 0.9, 0.4, 0.1, 0.04);
    g.fillStyle = ink(shade(c, 0.2), 'print'); D.ell(g, -0.1, 0.62, 0.5, 0.14);
    g.fillStyle = ink('#2a1a12', 'print'); D.ell(g, 0.98, 1.24, 0.05, 0.05); D.ell(g, 1.42, 1.1, 0.07, 0.06);
  }, { w: 3.0, h: 1.6, name: 'dog' });
}
export function cat() {
  return P2.drawnPiece((g, ink) => {
    const c = '#8c8378';
    g.fillStyle = ink(c); D.ell(g, 0, 0.42, 0.55, 0.3); D.rect(g, -0.4, 0, 0.12, 0.35); D.rect(g, 0.3, 0, 0.12, 0.35); D.ell(g, 0.55, 0.78, 0.24, 0.22);
    D.poly(g, [[0.38, 0.9], [0.42, 1.12], [0.52, 0.96]]); D.poly(g, [[0.6, 0.96], [0.72, 1.12], [0.74, 0.9]]); D.poly(g, [[-0.5, 0.45], [-0.85, 0.95], [-0.75, 1.0], [-0.45, 0.6]]);
    g.fillStyle = ink(shade(c, -0.3), 'print'); for (let k = 0; k < 4; k++) D.rect(g, -0.35 + k * 0.18, 0.5, 0.06, 0.22);
    g.fillStyle = ink('#e8d070', 'print'); D.ell(g, 0.62, 0.82, 0.05, 0.05);
  }, { w: 1.9, h: 1.3, name: 'cat' });
}
export function robin() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#6a5a4e'); D.ell(g, 0, 0.36, 0.34, 0.22); D.ell(g, 0.3, 0.56, 0.16, 0.15); D.poly(g, [[-0.3, 0.4], [-0.6, 0.55], [-0.55, 0.32]]);
    g.fillStyle = ink('#3a3430'); D.rect(g, -0.04, 0, 0.04, 0.2); D.rect(g, 0.08, 0, 0.04, 0.2);
    g.fillStyle = ink(C.orange); D.ell(g, 0.1, 0.32, 0.2, 0.14);
    g.fillStyle = ink(C.yellow); D.poly(g, [[0.44, 0.58], [0.6, 0.54], [0.44, 0.52]]);
  }, { w: 1.3, h: 0.8, name: 'robin' });
}
export function rabbit() {
  return P2.drawnPiece((g, ink) => {
    const c = '#b8a18a';
    g.fillStyle = ink(c); D.ell(g, 0, 0.36, 0.42, 0.3); D.ell(g, 0.36, 0.62, 0.2, 0.18); D.ell(g, 0.3, 0.98, 0.07, 0.24, 0.2); D.ell(g, 0.42, 0.96, 0.07, 0.24, -0.1);
    g.fillStyle = ink('#f4eee2'); D.ell(g, -0.42, 0.4, 0.12, 0.12);
    g.fillStyle = ink('#2a1a12', 'print'); D.ell(g, 0.42, 0.66, 0.035, 0.035);
  }, { w: 1.1, h: 1.3, name: 'rabbit' });
}

function tapePiece() {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#3a3836'); D.rect(g, -0.8, 0, 1.6, 1.02, 0.08);
    g.fillStyle = ink('#f3e3c0'); D.rect(g, -0.68, 0.34, 1.36, 0.56, 0.04);
    g.fillStyle = ink(C.orange); D.rect(g, -0.68, 0.76, 1.36, 0.1);
    g.fillStyle = ink('#2a2826'); D.rect(g, -0.42, 0.42, 0.84, 0.28, 0.12);
    g.fillStyle = ink('#f4efe4'); D.ell(g, -0.24, 0.56, 0.1, 0.1); D.ell(g, 0.24, 0.56, 0.1, 0.1);
    g.fillStyle = ink('#55504c'); D.poly(g, [[-0.5, 0], [0.5, 0], [0.4, 0.22], [-0.4, 0.22]]);
  }, { w: 1.8, h: 1.1, name: 'tape' });
}

// ---- the keepsakes: seven small pieces of one summer --------------------------------------------------------------------
export const KEEPSAKES = {
  kite: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.red); D.poly(g, [[0, 2.0], [0.62, 1.2], [0, 0.6], [-0.62, 1.2]]);
    g.fillStyle = ink(C.yellow); D.poly(g, [[0, 2.0], [0.62, 1.2], [0, 1.2]]); D.poly(g, [[0, 0.6], [-0.62, 1.2], [0, 1.2]]);
    g.fillStyle = ink(C.woodDark); D.rect(g, -0.62, 1.17, 1.24, 0.06); D.rect(g, -0.03, 0.6, 0.06, 1.4);
    g.fillStyle = ink('#efe6d4'); D.poly(g, [[-0.02, 0.62], [0.04, 0.6], [0.2, 0.0], [0.14, 0.0]]);
    for (const [x, y, c] of [[0.08, 0.4, C.blue], [0.15, 0.15, C.red]]) { g.fillStyle = ink(c); D.poly(g, [[x - 0.16, y + 0.09], [x + 0.16, y - 0.09], [x + 0.16, y + 0.09], [x - 0.16, y - 0.09]]); }
  }, { w: 1.5, h: 2.1, name: 'kite' }),
  mitt: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#a5602c'); D.ell(g, 0, 0.62, 0.62, 0.6); D.ell(g, -0.6, 0.62, 0.2, 0.36, 0.5); for (let k = 0; k < 4; k++) D.ell(g, -0.3 + k * 0.2, 1.1, 0.12, 0.26);
    g.fillStyle = ink('#c98244'); D.ell(g, 0.05, 0.6, 0.44, 0.42);
    g.fillStyle = ink('#f4efe4'); D.ell(g, 0.12, 0.62, 0.3, 0.3);
    g.fillStyle = ink(C.red, 'print'); for (const s of [-1, 1]) for (let k = 0; k < 5; k++) { const a = -0.9 + k * 0.45; D.rect(g, 0.12 + s * Math.cos(a) * 0.2 - 0.04, 0.62 + Math.sin(a) * 0.22, 0.08, 0.025); }
    g.fillStyle = ink('#6a3a1a', 'print'); D.rect(g, -0.5, 0.15, 1.0, 0.05);
  }, { w: 1.9, h: 1.5, name: 'mitt' }),
  tape: () => lettered(tapePiece(), [["summer '94", 0, 0.81, { size: 0.15, italic: true, weight: 600, color: C.blue }]]),

  rocketpop: () => P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#d8b47a'); D.rect(g, -0.07, 0, 0.14, 0.55, 0.04);
    g.fillStyle = ink(C.blue); D.rect(g, -0.32, 0.45, 0.64, 0.5, 0.08);
    g.fillStyle = ink('#f6f0e2'); D.poly(g, [[-0.3, 0.92], [0.3, 0.92], [0.24, 1.36], [-0.24, 1.36]]);
    g.fillStyle = ink(C.red); D.poly(g, [[-0.24, 1.33], [0.24, 1.33], [0, 1.8]]);
    g.fillStyle = ink(shade(C.blue, 0.3), 'print'); D.rect(g, -0.22, 0.55, 0.08, 0.3);
  }, { w: 0.9, h: 1.9, name: 'rocket pop' }),
  comic: () => lettered(P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#f4efe2'); D.rect(g, -0.62, 0, 1.24, 1.7, 0.03);
    g.fillStyle = ink(C.yellow); D.rect(g, -0.56, 0.06, 1.12, 1.24);
    g.fillStyle = ink(C.red); D.rect(g, -0.56, 1.32, 1.12, 0.32);
    g.fillStyle = ink(C.orange); star(g, 0.12, 0.66, 0.52, 0.24, 9, 0.2);
    g.fillStyle = ink(C.blue); D.poly(g, [[-0.32, 0.2], [-0.1, 0.2], [0.18, 0.9], [0.08, 1.02], [-0.06, 0.92]]); D.ell(g, 0.16, 1.0, 0.12, 0.12);
    g.fillStyle = ink(C.red); D.poly(g, [[-0.06, 0.86], [-0.46, 0.62], [-0.4, 0.5], [-0.04, 0.72]]);
  }, { w: 1.4, h: 1.8, name: 'comic' }), [['STAR KID', 0, 1.48, { size: 0.22, color: '#f6f0e2' }], ['#1', 0.42, 0.16, { size: 0.15, color: C.ink }]]),
  jar: () => {
    const [pts, base] = P2.drawnPiece((g, ink) => {
      g.fillStyle = ink('#a9c9c4'); D.rect(g, -0.5, 0, 1.0, 1.3, 0.18); D.rect(g, -0.36, 1.25, 0.72, 0.15);
      g.fillStyle = ink('#c9b046'); D.rect(g, -0.42, 1.36, 0.84, 0.24, 0.05);
      g.fillStyle = ink('#5e7e5a'); D.poly(g, [[-0.3, 0.1], [0.2, 0.1], [0.0, 0.9], [-0.1, 0.85]]);
      g.fillStyle = ink(shade('#c9b046', -0.35), 'print'); for (let k = 0; k < 4; k++) D.ell(g, -0.24 + k * 0.16, 1.48, 0.03, 0.03);
      g.fillStyle = ink('#e6f2ee', 'print'); D.rect(g, -0.36, 0.25, 0.08, 0.85, 0.04);
      g.fillStyle = ink('#f7e06a', 'print'); for (const [x, y] of [[0.18, 0.4], [-0.15, 0.7], [0.25, 0.92], [0.02, 1.05], [-0.25, 0.35], [0.3, 0.65]]) D.ell(g, x, y, 0.06, 0.06);
    }, { w: 1.2, h: 1.7, name: 'jar' });
    return [pts, (P) => { base(P); P.glow((g) => { for (const [x, y] of [[0.18, 0.4], [-0.15, 0.7], [0.25, 0.92], [0.02, 1.05], [-0.25, 0.35], [0.3, 0.65]]) disc(g, x, y, 0.09); }); }];
  },
  photo: () => lettered(P2.drawnPiece((g, ink) => {
    g.fillStyle = ink('#f6f1e6'); D.rect(g, -0.66, 0, 1.32, 1.6, 0.02);
    g.fillStyle = ink('#f0a46a'); D.rect(g, -0.54, 0.4, 1.08, 1.08);
    g.fillStyle = ink('#f7d27a'); D.ell(g, 0.18, 0.86, 0.22, 0.22);
    g.fillStyle = ink('#7a5a8a'); D.poly(g, [[-0.54, 0.4], [0.54, 0.4], [0.54, 0.7], [0.2, 0.62], [-0.2, 0.74], [-0.54, 0.64]]);
    g.fillStyle = ink('#3b2a3a'); for (const [x, hh] of [[-0.34, 0.5], [-0.12, 0.6], [0.1, 0.46], [0.32, 0.56]]) { D.rect(g, x - 0.07, 0.4, 0.14, hh - 0.12); D.ell(g, x, 0.4 + hh, 0.08, 0.08); }
  }, { w: 1.4, h: 1.7, name: 'photo' }), [['aug 31', 0, 0.2, { size: 0.15, italic: true, weight: 600, color: C.blue }]]),
};

// ---- buildings ---------------------------------------------------------------------------------------------------------
// a wall print for a house (any card: a box fold's front or gable, a prism's wall): siding, trim, windows, a door
export function houseWall(col, { door: hasDoor = false, windows: nWin = 2, wallH = null, shutter = null, flowers = true, attic = false, doorColor = C.doors[0], backDoor = false } = {}) {
  return (P) => {
    const { box } = P, Hh = wallH ?? box.h, x0 = box.x0, W = box.w;
    P.gradient(shade(col, 0.05), shade(col, -0.08), 0.25); P.felt(0.45);
    clapboards(P, col);
    if (attic && box.h > Hh + 0.6) {   // the gable triangle: fish-scale shingles and a round vent
      P.layer((g) => { g.fillRect(x0 - 1, box.y0 + Hh, W + 2, box.h - Hh + 1); }, shade(col, 0.08), { lip: 0.6, shade: 0.5 });
      P.marks('scale', { color: shade(col, -0.12), alpha: 0.9, size: 0.09, region: { x0, x1: box.x1, y0: box.y0 + Hh, y1: box.y1 } });
      const cx = (x0 + box.x1) / 2, cy = box.y0 + Hh + (box.h - Hh) * 0.4, rr = Math.min(0.42, (box.h - Hh) * 0.22);
      P.layer((g) => disc(g, cx, cy, rr + 0.08), C.trim, { lip: 0.9 });
      P.draw((g) => { g.fillStyle = shade(col, -0.45); disc(g, cx, cy, rr); g.fillStyle = C.trim; for (let k = -2; k <= 2; k++) g.fillRect(cx - rr, cy + k * rr * 0.36 - 0.03, rr * 2, 0.06); });
    }
    P.layer((g) => { g.fillRect(x0, box.y0, 0.26, Hh); g.fillRect(box.x1 - 0.26, box.y0, 0.26, Hh); g.fillRect(x0, box.y0 + Hh - 0.28, W, 0.28); }, C.trim, { lip: 0.8 });
    P.layer((g) => { g.fillRect(x0, box.y0, W, 0.34); }, '#b9a58a', { lip: 0.6 });
    P.draw((g) => { g.fillStyle = rgba('#7d6a52', 0.5); for (let x = x0; x < box.x1; x += 0.5) g.fillRect(x, box.y0 + 0.05, 0.03, 0.24); });
    const winW = 0.95, winH = 1.15, wy = box.y0 + Math.min(Hh * 0.42, 1.55);
    const list = [];
    const doorX = hasDoor || backDoor ? (x0 + box.x1) / 2 + (backDoor ? W * 0.18 : 0) : null;
    if (nWin > 0) {
      const slots = [];
      for (let i = 0; i < nWin; i++) slots.push(x0 + W * (i + 0.5) / nWin);
      for (const sx of slots) if (doorX == null || Math.abs(sx - doorX) > 1.35) list.push([sx, wy, winW, winH]);
      if (doorX != null && list.length < nWin) { const fx = doorX < (x0 + box.x1) / 2 ? box.x1 - W * 0.22 : x0 + W * 0.22; if (!list.some(([x]) => Math.abs(x - fx) < 1.2)) list.push([fx, wy, winW, winH]); }
    }
    windows(P, list, { wall: col, trim: C.trim, shutter, flowers });
    if (doorX != null) door(P, doorX, box.y0 + 0.3, { color: doorColor, trim: C.trim, w: backDoor ? 0.85 : 0.95, h: Math.min(2.0, Hh * 0.55) });
    P.innerShade(shade(col, -0.6), { alpha: 0.26, blurPx: 10 });
  };
}
export const roofPaint = (col) => (P) => shingles(P, col);

/** A gable house that faces the camera: a box fold with a printed front, gables and shingle roof; a brick chimney on
 *  the ridge. */
export function gableHouse(H, { w = 6.4, d = 4.8, wallH = 4, roofH = 2.6, wall, roof, door: doorCol, shutter, seed = 1, x = 0, z = 0, chimney = true }) {
  const g = boxFold({ w, d, wallH, roofH, overhang: 0.32, paper: H.paper, seed, print: H.cardOpts(x, z),
    paints: { front: houseWall(wall, { door: true, windows: 2, shutter, doorColor: doorCol }), gable: houseWall(wall, { windows: 1, wallH, attic: true, flowers: false, shutter }), roof: roofPaint(roof) } });
  if (chimney) {
    const cw = 0.7, chH = roofH * 0.7, print = H.cardOpts(x, z);
    const ch = makeCard(P2.shape.rect(cw, chH), { paper: H.paper, thickness: 0.08, edgeWidth: 0.06, back: 'kraft', seed: seed + 11, folds: ['bottom'], pxPerUnit: print.pxPerUnit, effects: print.effects,
      paint: (P) => { P.gradient('#b3634a', '#8a4632', 0.5); P.marks('brick', { color: '#4a2214', alpha: 0.5, size: 0.14 }); P.layer((gg) => gg.fillRect(P.box.x0 - 1, P.box.y1 - 0.22, P.box.w + 2, 0.3), '#6a3424', { lip: 0.9 }); } });
    ch.position.set(w * 0.26, -roofH * 0.16, 0); g.userData.ridge.add(ch);
  }
  return g;
}
/** A house seen from behind or the side: a prism fold with four printed walls (front door to the street, a back door
 *  and windows to the yard) and a hip roof. front faces the node's +z. */
export function hipHouse(H, { w = 6.4, d = 5.2, h = 3.9, roofH = 2.4, wall, roof, door: doorCol, shutter, seed = 1, x = 0, z = 0 }) {
  const fp = [[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]];
  const g = prismFold(fp, { h, roof: 'pyramid', roofH, paper: H.paper, seed, print: H.cardOpts(x, z), center: true,
    paints: { wall: [houseWall(wall, { door: true, windows: 2, shutter, doorColor: doorCol }), houseWall(wall, { windows: 2, shutter, flowers: false }), houseWall(wall, { backDoor: true, windows: 2, shutter, doorColor: shade(doorCol, 0.1) }), houseWall(wall, { windows: 1, shutter, flowers: false })], roof: roofPaint(roof) } });
  return g;
}
/** The corner market: a prism fold with a flat roof, shop windows, a striped awning that swings out, a sign on top. */
export function market(H, { w = 9, d = 6, h = 4.6, x = 0, z = 0, seed = 1 }) {
  const brick = '#b86a4c';
  const front = (P) => {
    const { box } = P;
    P.gradient('#c27454', '#9c5440', 0.3); P.felt(0.4);
    P.marks('brick', { color: '#5a2a18', alpha: 0.45, size: 0.06 });
    P.layer((g) => { g.fillRect(box.x0, box.y1 - 0.9, box.w, 0.9); }, '#2f5a4a', { lip: 0.9 });
    P.text('CORNER MARKET', (box.x0 + box.x1) / 2, box.y1 - 0.45, { size: 0.52, color: '#f6edd8', weight: 700, layer: true });
    const ws = [[box.x0 + box.w * 0.22, 2.4], [box.x0 + box.w * 0.78, 2.4]];
    P.layer((g) => { for (const [cx, ww] of ws) g.fillRect(cx - ww / 2 - 0.12, 0.6, ww + 0.24, 2.2); g.fillRect((box.x0 + box.x1) / 2 - 0.75, 0.2, 1.5, 2.65); }, C.trim, { lip: 0.9 });
    P.draw((g) => { g.fillStyle = C.glass; for (const [cx, ww] of ws) g.fillRect(cx - ww / 2, 0.72, ww, 1.96); g.fillRect((box.x0 + box.x1) / 2 - 0.6, 0.3, 1.2, 2.45); });
    P.glow((g) => { for (const [cx, ww] of ws) g.fillRect(cx - ww / 2, 0.72, ww, 1.96); g.fillRect((box.x0 + box.x1) / 2 - 0.6, 0.3, 1.2, 2.45); });
    P.layer((g) => { const cols = [C.red, C.yellow, C.orange, '#7aa04a']; let i = 0; for (const [cx, ww] of ws) for (let k = 0; k < 7; k++) { g.fillStyle = cols[i++ % 4]; disc(g, cx - ww / 2 + 0.25 + k * (ww - 0.5) / 6, 0.95, 0.17); } }, C.red, { lip: 0.8 });
    P.layer((g) => { for (const [cx, ww] of ws) g.fillRect(cx - ww / 2, 0.72, ww, 0.12); }, C.wood, { lip: 0.6 });
    P.text('OPEN', (box.x0 + box.x1) / 2, 2.1, { size: 0.26, color: C.red, weight: 700 });
    P.innerShade('#3a1a10', { alpha: 0.28, blurPx: 10 });
  };
  const side = (P) => { P.gradient('#c27454', '#9c5440', 0.3); P.felt(0.4); P.marks('brick', { color: '#5a2a18', alpha: 0.45, size: 0.06 }); P.layer((g) => { g.fillRect(P.box.x0, P.box.y1 - 0.5, P.box.w, 0.5); }, '#7c3e2c', { lip: 0.8 });
    P.layer((g) => g.fillRect(P.box.x0 + P.box.w * 0.4, 1.3, 1.2, 1.3), C.trim, { lip: 0.9 }); P.draw((g) => { g.fillStyle = C.glass; g.fillRect(P.box.x0 + P.box.w * 0.4 + 0.1, 1.4, 1.0, 1.1); }); P.glow((g) => g.fillRect(P.box.x0 + P.box.w * 0.4 + 0.1, 1.4, 1.0, 1.1)); P.innerShade('#3a1a10', { alpha: 0.28, blurPx: 10 }); };
  const fp = [[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]];
  const g = prismFold(fp, { h, roof: 'flat', paper: H.paper, seed, print: H.cardOpts(x, z), paints: { wall: [front, side, side, side], roof: (P) => { P.fill('#8d8780'); P.felt(0.5); P.marks('dot', { color: '#5f5a55', alpha: 0.4, size: 0.04 }); } } });
  // the awning: hangs from the front wall's top and swings out as the walls stand
  const aw = new THREE.Group(); aw.position.set(0, h - 0.95, 0.1);
  const a = w * 0.46, n = 12, sc = [];
  for (let i = 0; i < n; i++) for (let k = 0; k < 6; k++) { const t = k / 6, x = a - (2 * a) * (i + t) / n; sc.push([x, -1.05 - Math.sin(Math.PI * t) * 0.24]); }
  const awCard = makeCard([[-a, 0], [a, 0], ...sc, [-a, -1.05]], { paper: H.paper, seed: seed + 41, back: 'kraft', pxPerUnit: 40, folds: ['top'],
    paint: (P) => { const { box } = P; P.fill('#f4ecdc'); P.layer((gg) => { for (let x = box.x0; x < box.x1; x += 1.0) gg.fillRect(x, box.y0 - 1, 0.5, box.h + 2); }, '#2f7a5a', { lip: 0.8 }); P.innerShade('#1a2a1a', { alpha: 0.3, blurPx: 8 }); } });
  aw.add(awCard); g.add(aw);
  const inner = g.userData.follow;
  g.userData.follow = (p) => { inner(p); const e = Math.min(1, Math.max(0, (p - 0.6) / 0.35)); aw.rotation.x = -1.05 * e * e * (3 - 2 * e); };
  return g;
}
/** A vehicle: a prism-fold body sitting on printed wheels (cards on the long sides), a cabin prism on its roof. */
export function vehicle(H, { L = 6.4, Wd = 2.8, h = 2.8, paints, cab = null, x = 0, z = 0, seed = 1, wheels = [-0.3, 0.3] }) {
  const fp = [[-Wd / 2, 0], [Wd / 2, 0], [Wd / 2, -L], [-Wd / 2, -L]];   // front wall first: the vehicle runs along local z
  const body = prismFold(fp, { h, roof: 'flat', paper: H.paper, seed, center: true, print: H.cardOpts(x, z), paints });
  const g = new THREE.Group(); g.add(body);
  const wheelPaint = (P) => { P.fill('#2c2828'); P.felt(0.3); P.layer((gg) => disc(gg, 0, 0.5, 0.3), '#cfc8ba', { lip: 0.8 }); P.layer((gg) => disc(gg, 0, 0.5, 0.12), '#8a8580', { lip: 0.6 }); };
  const wpts = P2.shape.ngon(18, 0.55).map(([px, py]) => [px, py + 0.5]);
  const wheelCards = [];
  for (const s of [-1, 1]) for (const f of wheels) {
    const m = makeCard(wpts, { paper: H.paper, seed: seed + 60 + wheelCards.length, paint: wheelPaint, pxPerUnit: 40, back: 'mirror', folds: [] });
    m.rotation.y = s * Math.PI / 2; m.position.set(s * (Wd / 2 + 0.06), -0.02, f * L); g.add(m); wheelCards.push(m);
  }
  g.userData.follow = (p) => { body.userData.follow(p); const e = Math.min(1, Math.max(0, (p - 0.5) / 0.4)); for (const m of wheelCards) m.visible = e > 0.05; };
  g.userData.top = body.userData.top;
  return g;
}
