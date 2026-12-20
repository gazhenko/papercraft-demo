// Streetlights: the hero (a kid in a ball cap and a striped tee) and the red wagon that trails behind on its handle.
// The kid is a small 3D paper model built the way the papercraft kit's hero is built (references/mechanisms.md
// section 12): every body part a frontal card with a profile card standing wholly BEHIND it, overlapping cards in their
// own layers, limbs hanging beside the body on hip and shoulder pivots, so no card ever cuts into another, standing or
// mid-stride (__papercraft.clips() checks it). The model faces +z.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, prismFold, hinge } from 'papercraft/lib/paperkit-3d.js';
import { C } from './palette.js';

const D = P2.draw2;

export function makeKid(H) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const PROFILE = -Math.PI / 2;
  const T = 0.05, GAP = 0.03, SIDE = 0.01;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = 'mirror', name = '', cut = null } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 64, seed, back, folds: [], geomPts: cut });
    m.position.set(x, y, z); m.rotation.y = ry; m.name = name; parent.add(m); return m;
  };
  const ext = ([pts]) => pts.reduce((e, [x, y]) => ({ x0: Math.min(e.x0, x), x1: Math.max(e.x1, x), y0: Math.min(e.y0, y), y1: Math.max(e.y1, y) }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
  const behind = (piece, z0) => z0 - T / 2 - GAP - ext(piece).x1;
  const band = (pts, lo, hi, k = 1) => [[lo, 1], [hi, -1]].reduce((poly, [v, s]) => {
    const out = [], ok = (p) => s * (p[k] - v) >= 0;
    poly.forEach((a, i) => { const b = poly[(i + 1) % poly.length]; if (ok(a)) out.push(a); if (ok(a) !== ok(b)) { const t = (v - a[k]) / (b[k] - a[k]); out.push(k ? [a[0] + (b[0] - a[0]) * t, v] : [v, a[1] + (b[1] - a[1]) * t]); } });
    return out;
  }, pts);
  const plain = (c) => (P) => { P.gradient(P2.shade(c, 0.08), P2.shade(c, -0.1), 0.5); P.felt(); P.innerShade(P2.shade(c, -0.5), { alpha: 0.25, blurPx: 8 }); };
  const tee = '#f3ead6', stripeA = '#2f7f92', stripeB = '#d4553a', teeSide = '#e6dcc6', shorts = '#4c6f98', cap = '#2f5f9a', skin = C.skin, hair = C.hair, shoe = '#f4efe6';
  const Z = { hat: 0.16, face: 0.08, jacket: 0, legs: -0.16 };
  // the torso: a striped tee (two stripes, a pocket), short sleeves come with the arms
  const teeFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(tee); D.rect(gg, -0.38, 0, 0.76, 1.24, 0.2);
    gg.fillStyle = ink(stripeA); D.rect(gg, -0.38, 0.7, 0.76, 0.16); D.rect(gg, -0.38, 0.3, 0.76, 0.16);
    gg.fillStyle = ink(stripeB); D.rect(gg, -0.38, 0.52, 0.76, 0.08);
    gg.fillStyle = ink(skin); D.poly(gg, [[-0.14, 1.24], [0.14, 1.24], [0.06, 1.1], [-0.06, 1.1]]);
    gg.fillStyle = ink(P2.shade(tee, -0.12), 'print'); D.rect(gg, 0.08, 0.92, 0.18, 0.16, 0.03);
  }, { w: 0.85, h: 1.3, name: 'tee' });
  const jacketY = 0.86, jx = ext(teeFront), jacketTop = jacketY + jx.y1;
  card(teeFront, 401, { y: jacketY, z: Z.jacket, back: plain(P2.shade(tee, -0.06)), name: 'tee' });
  const teeSidePiece = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(teeSide); D.rect(gg, -0.24, 0, 0.48, 1.2, 0.16);
    gg.fillStyle = ink(P2.shade(stripeA, -0.08)); D.rect(gg, -0.24, 0.7, 0.48, 0.16); D.rect(gg, -0.24, 0.3, 0.48, 0.16);
    gg.fillStyle = ink(P2.shade(stripeB, -0.08)); D.rect(gg, -0.24, 0.52, 0.48, 0.08);
  }, { w: 0.55, h: 1.3, name: 'tee side' });
  const TORSO = 0.3;
  const teeSideZ = behind(teeSidePiece, Z.jacket), teeBack = Z.jacket - T / 2 - GAP - TORSO;
  card(teeSidePiece, 402, { y: jacketY + 0.02, z: teeSideZ, ry: PROFILE, name: 'tee side', cut: band(teeSidePiece[0], teeBack - teeSideZ, 9, 0) });
  // legs: denim shorts, bare knees, white socks, sneakers with a red stripe
  const legArt = (side) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.rect(gg, -0.09, 0.2, 0.18, 0.62, 0.05);
    gg.fillStyle = ink('#f4f0e6'); D.rect(gg, -0.1, 0.16, 0.2, 0.2, 0.04);
    gg.fillStyle = ink(shorts); D.rect(gg, -0.12, 0.62, 0.24, 0.42, 0.05);
    gg.fillStyle = ink(shoe); D.rect(gg, side ? -0.1 : -0.12, 0, side ? 0.32 : 0.24, 0.2, 0.07);
    gg.fillStyle = ink(C.red, 'print'); D.rect(gg, side ? -0.06 : -0.1, 0.07, side ? 0.24 : 0.2, 0.04);
    gg.fillStyle = ink(C.red, 'print'); D.rect(gg, -0.1, 0.28, 0.2, 0.03);
  }, { w: side ? 0.45 : 0.3, h: 1.08, name: side ? 'leg side' : 'leg' });
  const hipX = ext(legArt(false)).x1 + T / 2 + SIDE;
  const legs = [-hipX, hipX].map((x, i) => {
    const hip = new THREE.Group(); hip.position.set(x, 1.02, Z.legs); body.add(hip);
    const side = legArt(true);
    card(legArt(false), 410 + i, { y: -1.04, parent: hip, name: `leg ${i}` });
    card(side, 420 + i, { y: -1.04, z: behind(side, 0), ry: PROFILE, parent: hip, name: `leg ${i} side` });
    return hip;
  });
  // the head: a freckled face in front of the tee (hair printed on its back), its profile behind it
  const face = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(skin); D.ell(gg, 0, 0.38, 0.36, 0.38);
    gg.fillStyle = ink(hair, 'print'); D.rect(gg, -0.33, 0.52, 0.66, 0.1, 0.05);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, -0.12, 0.36, 0.045, 0.055); D.ell(gg, 0.12, 0.36, 0.045, 0.055);
    gg.fillStyle = ink('#c27a56', 'print'); for (const [fx, fy] of [[-0.2, 0.27], [-0.15, 0.24], [-0.24, 0.23], [0.2, 0.27], [0.15, 0.24], [0.24, 0.23]]) D.ell(gg, fx, fy, 0.014, 0.014);
    gg.fillStyle = ink('#ec9a86', 'print'); D.ell(gg, -0.22, 0.2, 0.06, 0.035); D.ell(gg, 0.22, 0.2, 0.06, 0.035);
    gg.fillStyle = ink('#8a3a22', 'print'); D.ell(gg, 0, 0.14, 0.09, 0.035);
  }, { w: 0.8, h: 0.8, name: 'face' });
  card(face, 404, { y: 1.96, z: Z.face, back: plain(hair), name: 'face' });
  const hatY = 2.5, headY = 1.94;
  const headSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(skin, -0.04)); D.ell(gg, 0, 0.38, 0.34, 0.38);
    gg.fillStyle = ink(hair); D.ell(gg, -0.12, 0.44, 0.24, 0.32);
    gg.fillStyle = ink('#e0b896', 'print'); D.ell(gg, 0.02, 0.36, 0.06, 0.08);
    gg.fillStyle = ink('#2a1608', 'print'); D.ell(gg, 0.22, 0.35, 0.03, 0.045);
  }, { w: 0.75, h: 0.8, name: 'head side' });
  const headSideZ = behind(headSide, Z.face), headBack = headSideZ + ext(headSide).x0;
  card(headSide, 405, { y: headY, z: headSideZ, ry: PROFILE, name: 'head side', cut: band(headSide[0], jacketTop + GAP - headY, hatY - GAP - headY) });
  // the ball cap: a frontal crown with a white front panel and a red button, the brim a band below it; its profile
  // (the brim sticking forward) behind the face
  const capFront = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(cap); D.rect(gg, -0.35, 0.06, 0.7, 0.36, 0.17);
    gg.fillStyle = ink('#f3ead6'); D.rect(gg, -0.16, 0.1, 0.32, 0.26, 0.08);
    gg.fillStyle = ink(C.red); D.ell(gg, 0, 0.44, 0.06, 0.05);
    gg.fillStyle = ink(P2.shade(cap, -0.22)); D.rect(gg, -0.38, 0, 0.76, 0.12, 0.05);
    gg.fillStyle = ink(C.red, 'print'); D.rect(gg, -0.07, 0.18, 0.14, 0.1, 0.02);
  }, { w: 0.82, h: 0.55, name: 'cap' });
  card(capFront, 406, { y: hatY, z: Z.hat, name: 'cap' });
  const capSide = P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(P2.shade(cap, -0.06)); D.rect(gg, -0.34, 0.06, 0.62, 0.36, 0.17);
    gg.fillStyle = ink(P2.shade(cap, -0.25)); D.rect(gg, 0.0, 0.0, 0.46, 0.1, 0.05);
    gg.fillStyle = ink(C.red); D.ell(gg, -0.04, 0.44, 0.05, 0.05);
  }, { w: 0.9, h: 0.55, name: 'cap side' });
  card(capSide, 407, { y: hatY, z: behind(capSide, Z.face), ry: PROFILE, name: 'cap side' });
  // arms: short striped sleeves, bare arms, from shoulder pivots just outside the tee
  const armArt = (c, name) => P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(skin); D.rect(gg, -0.085, 0.12, 0.17, 0.66, 0.08); gg.fillStyle = ink(c); D.rect(gg, -0.11, 0.5, 0.22, 0.32, 0.06); gg.fillStyle = ink(stripeA, 'print'); D.rect(gg, -0.11, 0.58, 0.22, 0.06); gg.fillStyle = ink(skin); D.ell(gg, 0, 0.08, 0.09, 0.08); }, { w: 0.3, h: 0.85, name });
  const shoulderX = jx.x1 + ext(armArt(tee, 'arm')).x1 + SIDE;
  const arms = [-shoulderX, shoulderX].map((x, i) => {
    const sh = new THREE.Group(); sh.position.set(x, 2.04, Z.jacket); body.add(sh);
    const side = armArt(teeSide, `arm ${i} side`);
    card(armArt(tee, `arm ${i}`), 430 + i, { y: -0.8, parent: sh, name: `arm ${i}` });
    card(side, 440 + i, { y: -0.8, z: behind(side, 0), ry: PROFILE, parent: sh, name: `arm ${i} side` });
    return sh;
  });
  const hand = new THREE.Object3D(); hand.position.set(0, -0.78, 0); arms[1].add(hand);   // where the wagon's handle is held
  // a small backpack: its side card right behind the torso's, its card behind both
  const pack = (side) => P2.drawnPiece((gg, ink) => {
    gg.fillStyle = ink(side ? '#c8642e' : '#e07a36'); D.rect(gg, side ? -0.2 : -0.3, 0, side ? 0.4 : 0.6, 0.72, 0.14);
    gg.fillStyle = ink(side ? '#a9512a' : '#c8642e'); D.rect(gg, side ? -0.2 : -0.24, 0.08, side ? 0.4 : 0.48, 0.3, 0.08);
    gg.fillStyle = ink('#f3d26a', 'print'); D.rect(gg, side ? -0.16 : -0.04, 0.42, 0.08, 0.08, 0.02);
  }, { w: 0.7, h: 0.8, name: 'pack' });
  const packSide = pack(true), ps = ext(packSide), packY = 1.12, DEPTH = 0.22;
  const packSideZ = teeBack - GAP - ps.x1, packZ = packSideZ + ps.x1 - DEPTH - GAP - T / 2;
  card(packSide, 461, { x: T + SIDE, y: packY, z: packSideZ, ry: PROFILE, name: 'pack side', cut: band(packSide[0], ps.x1 - DEPTH, 9, 0) });
  card(pack(false), 460, { y: packY, z: Math.min(packZ, headBack - T / 2 - GAP), name: 'pack' });
  // the stride (motion.md section 8): stance linear in distance, the swing eased, arms opposite the legs, the handle
  // arm held a little back and swinging less, two bobs per stride; rotation only
  const legLen = 1.04 * 1.25, stepLen = 1.25, R = stepLen / (2 * legLen);
  const leg = (ph, gait) => { const u = (ph / Math.PI) % 2, A = gait * R; if (u >= 1) return A * (3 - 2 * u); const e = u * u * (3 - 2 * u); return A * (2 * e - 1); };
  g.userData.stride = (walked, gait) => {
    const ph = walked / stepLen * Math.PI, l0 = leg(ph, gait), l1 = leg(ph + Math.PI, gait);
    legs[0].rotation.x = -l0; legs[1].rotation.x = -l1;
    arms[0].rotation.x = l0 * 0.75; arms[1].rotation.x = -0.32 + l1 * 0.22;
    body.position.y = Math.abs(Math.sin(ph)) * 0.05 * gait;
  };
  g.userData.stride(0, 0);
  g.userData.hand = hand;
  return g;
}

/** The red wagon: an open prism-fold bed with a floor, four wheels on the sides, a handle that reaches the kid's hand,
 *  and seven slots in the bed where the keepsakes pop up. Moved by the game every step (a trailer behind the hand). */
export function makeWagon(H) {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.42; root.add(body);
  const L = 2.5, Wd = 1.45, h = 0.6, R = 0.4;
  const red = C.red;
  const side = (P) => { const { box } = P; P.gradient(P2.shade(red, 0.1), P2.shade(red, -0.12), 0.3); P.felt(0.4); P.layer((g) => { g.fillRect(box.x0 - 1, box.y1 - 0.12, box.w + 2, 0.12); }, P2.shade(red, 0.18), { lip: 0.9 }); P.layer((g) => { g.fillRect(box.x0 + 0.15, box.y0 + 0.16, box.w - 0.3, 0.06); }, '#f3ead6', { lip: 0.6 }); P.innerShade('#3a0c06', { alpha: 0.3, blurPx: 6 }); };
  const bed = prismFold([[-Wd / 2, 0], [Wd / 2, 0], [Wd / 2, -L], [-Wd / 2, -L]], { h, roof: 'none', paper: H.paper, seed: 801, center: true, thickness: 0.06, edgeWidth: 0.05,
    paints: { wall: side }, print: { pxPerUnit: 48, effects: 1 } });
  body.add(bed);
  const floor = makeCard(P2.shape.rect(Wd - 0.04, L - 0.04), { paper: H.paper, seed: 806, thickness: 0.05, edgeWidth: 0.02, pxPerUnit: 40, folds: [],
    paint: (P) => { P.fill(P2.shade(red, -0.22)); P.felt(0.4); P.draw((g) => { g.fillStyle = P2.rgba('#2a0804', 0.35); for (let x = -Wd / 2 + 0.3; x < Wd / 2; x += 0.3) g.fillRect(x, 0, 0.04, L); }); } });
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0.04, L / 2 - 0.02); body.add(floor);
  // wheels: discs on the sides (they spin with the distance rolled), hubcaps printed
  const wheelPaint = (P) => { P.fill('#2c2828'); P.felt(0.3); P.layer((g) => { g.beginPath(); g.arc(0, 0, R * 0.62, 0, Math.PI * 2); g.fill(); }, '#e9e2d2', { lip: 0.8 }); P.layer((g) => { for (let k = 0; k < 4; k++) { g.save(); g.rotate(k * Math.PI / 4); g.fillRect(-R * 0.55, -0.03, R * 1.1, 0.06); g.restore(); } }, '#b9b0a0', { lip: 0.5 }); P.layer((g) => { g.beginPath(); g.arc(0, 0, R * 0.18, 0, Math.PI * 2); g.fill(); }, red, { lip: 0.8 }); };
  const wheels = [];
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    const axle = new THREE.Group(); axle.position.set(s * (Wd / 2 + 0.08), R, f * (L / 2 - 0.45)); axle.rotation.y = s * Math.PI / 2; root.add(axle);
    const m = makeCard(P2.shape.ngon(18, R), { paper: H.paper, seed: 810 + wheels.length, paint: wheelPaint, pxPerUnit: 48, back: 'mirror', thickness: 0.06, edgeWidth: 0.03, folds: [] });
    axle.add(m); wheels.push([m, s]);
  }
  // the handle: a dark rod from the bed's front to the hand (it turns to the hand every step)
  const handle = new THREE.Group(); handle.position.set(0, 0.62, L / 2 + 0.02); root.add(handle);
  const rodMat = new THREE.MeshLambertMaterial({ color: '#3a2e2a' });
  const reach = 1.55;
  const rodGeo = new THREE.BoxGeometry(0.08, 0.08, reach); rodGeo.translate(0, 0, reach / 2);
  const rod = new THREE.Mesh(rodGeo, rodMat); rod.castShadow = true; handle.add(rod);
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.09, 0.09), rodMat); grip.position.z = reach; handle.add(grip);
  // seven slots for the keepsakes, two staggered rows
  const slots = Array.from({ length: 7 }, (_, i) => [(i % 2 ? 0.3 : -0.3) + (i === 6 ? 0.3 : 0), 0.06, L / 2 - 0.3 - i * 0.3]);
  bed.userData.follow(1);
  root.userData.follow = (p) => { bed.userData.follow(p); const e = Math.min(1, Math.max(0, (p - 0.4) / 0.4)); for (const [m] of wheels) m.visible = e > 0.02; rod.visible = grip.visible = p > 0.85; };
  let roll = 0;
  return {
    node: root, body, handle, slots, L, reach,
    /** turn the wheels by the distance rolled */
    roll(d) { roll += d / R; for (const [m, s] of wheels) m.rotation.z = -s * roll; },
    reset() { roll = 0; for (const [m] of wheels) m.rotation.z = 0; },
  };
}

/** A keepsake riding in the wagon: its print stamped on a small card on its own hinge (not the world's: it rises only
 *  when it is found). */
export function cargoCard(H, pts, material, { scale = 0.42, seed = 1 } = {}) {
  const m = makeCard(pts, { paper: H.paper, materials: material, seed, thickness: 0.05, edgeWidth: 0.05 / scale, pxPerUnit: 40, back: 'kraft' });
  m.scale.setScalar(scale);
  const h = hinge(m, { open: 0, size: 0.15 });
  return h;
}
