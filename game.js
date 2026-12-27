// Streetlights: a pop-up papercraft game about the last evening of summer.
// The world (layout, printed ground, landmarks, fill, life) and the game (keepsakes, the wagon, the evening clock,
// streetlights that catch one by one, home). Built on the papercraft kit's 3D harness (harness.js, kept as it is).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { layeredCard, clusterLayout, platform, makeCard, prismFold, boxFold } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { C, MOODS, EVENING } from './palette.js';
import * as K from './pieces.js';
import { makeKid, makeWagon, cargoCard } from './hero.js';
import { UI } from './ui.js';
import { Sound } from './audio.js';

const Q = new URLSearchParams(location.search);
const TOP = Q.has('top');                  // a debug overview from above (layout checks)
const tick = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const GAME_LEN = Number(Q.get('len')) || 160;   // seconds from golden hour to the last streetlight

export async function build(progress = () => {}) {
  const ui = UI;
  progress(0.02, 'unfolding the street');
  await tick();

  // ---- roads: the leading lines ------------------------------------------------------------------------------------
  const road = (ctrl) => {
    const L = P2.pathLine(ctrl, { step: 0.5 }), pts = L.pts, cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const len = cum[cum.length - 1];
    const at = (s) => {   // point, unit direction and left normal (positive offsets: the side the normal points to)
      s = Math.max(0, Math.min(len, s)); let i = 1; while (i < cum.length - 1 && cum[i] < s) i++;
      const t = (s - cum[i - 1]) / ((cum[i] - cum[i - 1]) || 1), [ax, az] = pts[i - 1], [bx, bz] = pts[i], dx = bx - ax, dz = bz - az, dl = Math.hypot(dx, dz) || 1;
      return { x: ax + dx * t, z: az + dz * t, dx: dx / dl, dz: dz / dl, nx: -dz / dl, nz: dx / dl };
    };
    const off = (s, o) => { const p = at(s); return [p.x + p.nx * o, p.z + p.nz * o]; };
    return { pts, len, at, off, dist: L.dist };
  };
  const A = road([[56, 30], [40, 16], [25, 5], [9, -4], [-5, -12], [-19, -21], [-31, -32], [-41, -45], [-52, -62]]);
  const B = road([[9, -4], [14, -16], [22, -27], [34, -37], [48, -46], [64, -55]]);
  const ROADS = [A, B], HALF = 2.7, WALK0 = 3.3, WALK1 = 4.7;
  // Thousands of ground marks ask whether they touch a road. Reject whole stretches
  // by their bounds before doing the same point-to-segment test as P2.pathLine.
  const sections = [];
  for (const { pts } of ROADS) {
    for (let i = 0; i < pts.length - 1; i += 16) {
      const points = pts.slice(i, i + 17); // adjacent stretches share one endpoint
      const xs = points.map(p => p[0]), zs = points.map(p => p[1]);
      sections.push({ points, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) });
    }
  }
  const nearRoad = (x, z, radius, inclusive = false) => {
    for (const { points, x0, x1, z0, z1 } of sections) {
      if (x < x0 - radius || x > x1 + radius || z < z0 - radius || z > z1 + radius) continue;
      for (let i = 1; i < points.length; i++) {
        const [ax, az] = points[i - 1], vx = points[i][0] - ax, vz = points[i][1] - az;
        const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz || 1e-9)));
        const d = Math.hypot(x - ax - vx * t, z - az - vz * t);
        if (inclusive ? d <= radius : d < radius) return true;
      }
    }
    return false;
  };
  const facingYaw = (fx, fz) => Math.atan2(fx, fz);

  // ---- landmarks (positions first: the ground prints them, the fill keeps off them) ------------------------------
  const keepOut = [], mark = (x, z, r) => keepOut.push([x, z, r]);
  const rects = [];   // oriented footprints [cx, cz, yaw, hw, hd] (houses, the market): the fill and the walk keep off
  const inRect = (x, z, [cx, cz, yaw, hw, hd], m = 0) => { const c = Math.cos(yaw), s = Math.sin(yaw), dx = x - cx, dz = z - cz, u = dx * c - dz * s, v = dx * s + dz * c; return Math.abs(u) < hw + m && Math.abs(v) < hd + m; };
  // houses: [road, s, side] -> position, yaw facing the road, type by whether the front faces the camera
  const HOUSE_SPOTS = [
    [A, 33, 1, 'home'], [A, 47, -1, 'friend'], [A, 20, -1], [A, 61, 1], [A, 76, 1], [A, 64, -1], [A, 112, 1], [A, 126, -1], [A, 110, -1],
    [B, 24, -1], [B, 38, -1], [B, 52, -1], [B, 30, 1], [B, 44, 1],
  ];
  const houses = [];
  HOUSE_SPOTS.forEach(([R, s, side, role], i) => {
    const p = R.at(s), o = 10.6 * side, x = p.x + p.nx * o, z = p.z + p.nz * o;
    const fx = -p.nx * side, fz = -p.nz * side, yaw = facingYaw(fx, fz);
    houses.push({ x, z, yaw, fx, fz, role, gable: fz > 0.3, road: R, s, side, wall: C.walls[(i * 5 + 1) % C.walls.length], roof: C.roofs[(i * 3) % C.roofs.length], door: C.doors[i % C.doors.length], seed: 100 + i * 17, w: 6.4, d: 5 });
  });
  const home = houses.find((h) => h.role === 'home'), friend = houses.find((h) => h.role === 'friend');
  home.wall = C.walls[0]; home.roof = C.roofs[0]; home.door = C.doors[1];
  friend.wall = C.walls[1]; friend.roof = C.roofs[2];
  for (const h of houses) { rects.push([h.x, h.z, h.yaw, h.w / 2 + 0.3, h.d / 2 + 0.3]); mark(h.x, h.z, 4.6); }
  // the home's porch and where the kid starts: the front walk, facing the street
  const porch = { x: home.x + home.fx * (home.d / 2 + 0.9), z: home.z + home.fz * (home.d / 2 + 0.9) };
  const HERO_AT = [home.x + home.fx * (home.d / 2 + 3.6), home.z + home.fz * (home.d / 2 + 3.6)];
  // the sandlot (SW of Maple Lane), the corner market and the ice-cream truck (far end), the park and pond (NE)
  const sand = (() => { const [x, z] = A.off(74, -18); return { x, z }; })();
  const mk = (() => { const p = A.at(96), [x, z] = A.off(96, 11.2); return { x, z, yaw: facingYaw(-p.nx, -p.nz), p }; })();
  const truck = (() => { const p = A.at(90.5), [x, z] = A.off(90.5, 1.35); return { x, z, yaw: facingYaw(p.dx, p.dz), p }; })();
  const pond = { x: 36, z: -21, rx: 5.6, rz: 3.3 };
  const bigOak = { x: 25.5, z: -19 };
  const swings = (() => { const [x, z] = A.off(44, 11.5); return { x, z }; })();   // in the park, where the opening frame sees it
  mark(sand.x, sand.z, 9.5); rects.push([mk.x, mk.z, mk.yaw, 4.8, 3.3]); mark(mk.x, mk.z, 6.5);
  mark(pond.x, pond.z, 6.8); mark(bigOak.x, bigOak.z, 3.6); mark(swings.x, swings.z, 3.4); mark(porch.x, porch.z, 2.2); mark(HERO_AT[0], HERO_AT[1], 2.6);
  // driveways: from the street to the house's side
  const drives = houses.map((h) => {
    const ux = h.fz, uz = -h.fx, side = (h.seed % 2 ? 1 : -1), lat = side * (h.w / 2 + 1.6);   // along the road, beside the house
    const a = [h.x + ux * lat + h.fx * (-h.d / 2), h.z + uz * lat + h.fz * (-h.d / 2)], b = [h.x + ux * lat + h.fx * 9, h.z + uz * lat + h.fz * 9];
    return { a, b, h, lat };
  });
  const driveDist = (x, z) => { let d = 1e9; for (const { a, b } of drives) { const vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz))); d = Math.min(d, Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t)); } return d; };
  const walkDist = (x, z) => { let d = 1e9; for (const h of houses) { const a = [h.x + h.fx * h.d / 2, h.z + h.fz * h.d / 2], b = [h.x + h.fx * 9, h.z + h.fz * 9], vx = b[0] - a[0], vz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz))); d = Math.min(d, Math.hypot(x - a[0] - vx * t, z - a[1] - vz * t)); } return d; };
  const free = (x, z, m = 0) => !nearRoad(x, z, WALK1 + 0.5 + m, true) && driveDist(x, z) > 1.6 + m && walkDist(x, z) > 1.0 + m
    && keepOut.every(([hx, hz, r]) => Math.hypot(x - hx, z - hz) > r + m) && rects.every((r) => !inRect(x, z, r, 0.8 + m));

  // ---- keepsakes and streetlights: where they stand -------------------------------------------------------------
  const KEEP = [
    { id: 'kite', name: 'The lost kite', line: 'The kite that got away in June. The old oak kept it all summer.', x: bigOak.x + 0.6, z: bigOak.z + 4.2, y: 4.3, radius: 3.6, where: 'up in the big oak by the pond' },
    { id: 'mitt', name: 'Home-run ball', line: 'The home-run ball, still in your mitt. Nobody ever found it. Until now.', x: sand.x + 5.5, z: sand.z + 6.5, where: 'out past the sandlot' },
    { id: 'tape', name: "Mixtape, side B", line: 'Songs taped off the radio, the DJ talking over every intro.', x: friend.x - friend.fx * (friend.d / 2 + 1.6), z: friend.z - friend.fz * (friend.d / 2 + 1.6), where: 'your best friend’s back steps' },
    { id: 'rocketpop', name: 'Rocket pop', line: 'A rocket pop, fifty cents. A blue tongue until bedtime.', ...(() => { const [x, z] = A.off(90.5, -1.9); return { x, z }; })(), where: 'the ice-cream truck' },
    { id: 'comic', name: 'Star Kid #1', line: 'Read three times, then once more under the covers with a flashlight.', ...(() => { const [x, z] = A.off(103.5, 6.2); return { x, z }; })(), where: 'the bench by the market' },
    { id: 'jar', name: 'Jar of fireflies', line: 'Holes poked in the lid. You let them go before bed. You always did.', x: pond.x - pond.rx - 1.0, z: pond.z + 2.4, where: 'the edge of the pond' },
    { id: 'photo', name: 'Instant photo', line: 'Everyone squinting into the sun. Nobody knew it was the last one.', ...(() => { const [x, z] = A.off(38.5, -6.4); return { x, z }; })(), where: 'the lemonade stand' },
  ];
  for (const k of KEEP) if (k.id !== 'kite') mark(k.x, k.z, 1.6);
  const LAMPS = [[A, 26, 1], [A, 44, -1], [A, 58, 1], [A, 72, -1], [A, 88, 1], [A, 106, -1], [B, 16, 1], [B, 36, -1], [B, 54, 1]].map(([R, s, sd]) => { const [x, z] = R.off(s, sd * (WALK1 + 0.45)); return { x, z }; });
  for (const l of LAMPS) mark(l.x, l.z, 1.0);

  // the camera looks down from +z: a tall piece just on the camera side of a place the kid must stand (a keepsake, the
  // porch, his start) hides him there, so tall trees keep out of a widening wedge in front of each
  const SPOTS = [...KEEP.filter((k) => k.id !== 'kite').map((k) => [k.x, k.z]), [porch.x, porch.z], HERO_AT];
  const sightline = (x, z) => SPOTS.some(([sx, sz]) => z > sz - 1.5 && z < sz + 15 && Math.abs(x - sx) < 5.5 + (z - sz) * 0.45);
  // ---- the harness ---------------------------------------------------------------------------------------------------
  const view = TOP ? { pitch: 84, dist: 170, fov: 40, target: [0, 0, -14] } : { pitch: 47, dist: 56, fov: 26, target: [HERO_AT[0] - 7, 1.5, HERO_AT[1] - 9] };
  const H = createHarness({ ground: C.ground, view, bounds: { x0: -70, x1: 70, z0: -74, z1: 40 }, play: true, autoOpen: false, mood: 'golden', moods: MOODS,
    walkArea: { x0: -40, x1: 42, z0: -44, z1: 21 }, subject: HERO_AT, focus: [HERO_AT[0], 1.6, HERO_AT[1]],
    light: { keyDir: MOODS.golden.dir, key: MOODS.golden.key, keyIntensity: MOODS.golden.ki, fill: MOODS.golden.fill, fillIntensity: MOODS.golden.fi, sky: MOODS.golden.sky, ground: MOODS.golden.skyG, skyIntensity: MOODS.golden.si, leak: MOODS.golden.leak },
    lens: { haze: '#efd6aa', hazeStart: 36, hazeEnd: 100, hazeAmount: 0.28, maxBlur: 18 } });
  const { walk, flags } = H;
  window.__game = { H, A, B, houses, KEEP, LAMPS };
  let RES = 1;
  const popup = (pts, paint, o = {}) => H.popup(pts, paint, { res: RES, ...o });
  // stamps: small dressing is printed once per variant and stamped (a lawn of 300 tufts from 5 prints): the build
  // stays quick, and with turns and scales no two neighbours read the same
  const STAMP = {};
  const stamp = (key, n, make, pick) => {
    const pool = STAMP[key] || (STAMP[key] = []), i = Math.floor(pick() * n) % n;
    if (!pool[i]) { const [pts, paint] = make(P2.rng(5000 + i * 31 + key.length * 977)); pool[i] = { pts, mat: H.printed(pts, paint) }; }
    return pool[i];
  };
  const stampPiece = (key, n, make, pick, o) => { const S = stamp(key, n, make, pick); return popup(S.pts, null, { materials: S.mat, ...o }); };
  const stampLayers = (key, n, make, pick, o) => {
    const pool = STAMP[key] || (STAMP[key] = []), i = Math.floor(pick() * n) % n;
    if (!pool[i]) pool[i] = make(P2.rng(6000 + i * 37 + key.length * 977)).map((L, j) => ({ pts: L.pts, z: L.z ?? j * 0.3, mat: H.printed(L.pts, L.paint) }));
    const g = new THREE.Group();
    pool[i].forEach((L, j) => { const m = makeCard(L.pts, { paper: H.paper, materials: L.mat, thickness: 0.08, edgeWidth: 0.08, seed: 7000 + j }); m.position.z = L.z; g.add(m); });
    return popup(null, null, { node: g, height: 2, ...o });
  };
  const HEDGE = (r) => K.hedgeLayers(r, { w: 3.4, h: 1.6 }), HYDR = (r) => K.hydrangeaLayers(r, { w: 2.6, h: 1.8 });
  const FLOWERS = (r) => K.flowerBed(r), TUFT = (r) => K.grassTuft(r);
  progress(0.08, 'printing the ground');
  await tick();

  // ---- the printed ground ----------------------------------------------------------------------------------------------
  const inPond = (x, z, k = 1) => ((x - pond.x) / (pond.rx * k)) ** 2 + ((z - pond.z) / (pond.rz * k)) ** 2 < 1;
  let pondInside = null;
  H.printGround(({ g, ppu, X, Z, rnd, washes, torn, bandOf, line, drifts, water }) => {
    washes([C.lawnA, C.lawnB, C.lawnB, C.lawnDry, C.lawnA, C.lawnDeep]);
    // mown stripes in every yard (oriented with the street), the nostalgic Saturday-morning lawn
    for (const h of houses) {
      g.save(); g.translate(X(h.x), Z(h.z)); g.rotate(-h.yaw);
      for (let k = -6; k <= 6; k++) { g.fillStyle = P2.rgba(k % 2 ? C.lawnB : C.lawnDeep, 0.22); g.fillRect((k * 1.4 - 0.7) * ppu, -9 * ppu, 1.4 * ppu, 21 * ppu); }
      g.restore();
    }
    // the sandlot: an infield of dirt (home plate far, so the field opens toward you), chalk lines, bases, the mound
    {
      const { x, z } = sand, s = 6.6, hp = [x, z - s * 1.1];
      const dia = [[hp[0], hp[1]], [hp[0] + s, hp[1] + s], [hp[0], hp[1] + 2 * s], [hp[0] - s, hp[1] + s]];
      torn([[hp[0] - 9.8, hp[1] + 5.4], [hp[0], hp[1] - 2.2], [hp[0] + 9.8, hp[1] + 5.4], [hp[0] + 7.4, hp[1] + 11.5], [hp[0], hp[1] + 15.4], [hp[0] - 7.4, hp[1] + 11.5]], P2.rgba(C.dirt, 0.92), 'rgba(250,236,206,0.7)');
      torn(dia.map(([px, pz], i) => [px + (i === 2 ? 0 : 0), pz + (i === 0 ? 1.6 : i === 2 ? -1.3 : 0)]).map(([px, pz]) => [x + (px - x) * 0.62, hp[1] + 1.2 + (pz - hp[1] - 1.2) * 0.62]), P2.rgba('#a9ad6c', 0.85), 'rgba(250,236,206,0.4)');
      line([[hp[0] - 13, hp[1] + 13], hp, [hp[0] + 13, hp[1] + 13]], 0.16, 'rgba(250,246,236,0.85)');
      g.fillStyle = C.dirtDark; g.beginPath(); g.ellipse(X(x), Z(hp[1] + s), 1.1 * ppu, 0.8 * ppu, 0, 0, 7); g.fill();
      for (const [px, pz] of dia) { g.save(); g.translate(X(px), Z(pz)); g.rotate(Math.PI / 4); g.fillStyle = C.base; g.fillRect(-0.4 * ppu, -0.4 * ppu, 0.8 * ppu, 0.8 * ppu); g.restore(); }
    }
    // the park: a worn dirt path round the pond, the pond itself
    line(Array.from({ length: 41 }, (_, i) => { const a = i / 40 * Math.PI * 2; return [pond.x + Math.cos(a) * (pond.rx + 3.2), pond.z + Math.sin(a) * (pond.rz + 2.6)]; }), 1.3, P2.rgba(C.dirt, 0.55));
    pondInside = water(Array.from({ length: 44 }, (_, i) => { const a = i / 44 * Math.PI * 2, w = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return [pond.x + Math.cos(a) * pond.rx * w, pond.z + Math.sin(a) * pond.rz * w]; }),
      { colors: [C.water, C.waterDeep], rim: C.rim, markColor: 'rgba(246,240,224,0.8)', flow: 0.2 });
    for (let k = 0; k < 8; k++) { const a = rnd() * 6.283, r = 0.5 + rnd() * 0.35, x = pond.x + Math.cos(a) * pond.rx * r, z = pond.z + Math.sin(a) * pond.rz * r, rr = (0.38 + rnd() * 0.2) * ppu;
      g.fillStyle = '#5f8f4c'; g.beginPath(); g.moveTo(X(x), Z(z)); g.arc(X(x), Z(z), rr, a, a + 5.6); g.closePath(); g.fill();
      if (k % 3 === 0) { g.fillStyle = '#f3dce0'; g.beginPath(); g.arc(X(x) + rr * 0.3, Z(z) - rr * 0.2, rr * 0.28, 0, 7); g.fill(); } }
    // driveways and front walks: pale concrete with expansion joints
    for (const { a, b } of drives) {
      torn(bandOf([a, b], 1.25), C.drive, 'rgba(250,244,230,0.6)');
      const vx = b[0] - a[0], vz = b[1] - a[1], L = Math.hypot(vx, vz);
      for (let t = 2.2; t < L; t += 2.2) { const px = a[0] + vx * t / L, pz = a[1] + vz * t / L; line([[px - vz / L * 1.2, pz + vx / L * 1.2], [px + vz / L * 1.2, pz - vx / L * 1.2]], 0.05, P2.rgba(C.walkLine, 0.7)); }
    }
    for (const h of houses) { const a = [h.x + h.fx * h.d / 2, h.z + h.fz * h.d / 2], b = [h.x + h.fx * 8.6, h.z + h.fz * 8.6]; torn(bandOf([a, b], 0.6), C.walk, 'rgba(250,244,230,0.5)'); }
    // sidewalks, then the asphalt (torn edges), a faded centre line, cracks and patches
    for (const R of ROADS) {
      torn(bandOf(R.pts, WALK1), C.walk, 'rgba(250,244,230,0.7)');
      torn(bandOf(R.pts, WALK0), P2.rgba(C.lawnDeep, 0.9), 'rgba(250,244,230,0.3)');
    }
    for (const R of ROADS) {
      for (let s = 0; s < R.len; s += 1.7) for (const sd of [-1, 1]) { const [x0, z0] = R.off(s, sd * WALK0), [x1, z1] = R.off(s, sd * WALK1); line([[x0, z0], [x1, z1]], 0.05, P2.rgba(C.walkLine, 0.75)); }
    }
    for (const R of ROADS) torn(bandOf(R.pts, HALF), C.road, 'rgba(236,226,214,0.55)');
    for (const R of ROADS) {
      for (let s = 2; s < R.len; s += 3.4) { const [x0, z0] = R.off(s, 0), [x1, z1] = R.off(s + 1.7, 0); line([[x0, z0], [x1, z1]], 0.17, P2.rgba(C.roadLine, 0.75)); }
      for (let k = 0; k < R.len * 0.5; k++) { const s = rnd() * R.len, [x, z] = R.off(s, (rnd() - 0.5) * 4.4); g.fillStyle = P2.rgba(rnd() < 0.5 ? C.roadDark : '#9d959a', 0.35); g.beginPath(); g.ellipse(X(x), Z(z), (0.3 + rnd() * 0.9) * ppu, (0.2 + rnd() * 0.5) * ppu, rnd() * 3, 0, 7); g.fill(); }
      for (let k = 0; k < R.len * 0.12; k++) { const s = rnd() * R.len; let [x, z] = R.off(s, (rnd() - 0.5) * 4); g.strokeStyle = P2.rgba(C.roadDark, 0.6); g.lineWidth = 0.05 * ppu; g.beginPath(); g.moveTo(X(x), Z(z)); for (let q = 0; q < 4; q++) { x += (rnd() - 0.5) * 1.2; z += (rnd() - 0.5) * 1.2; g.lineTo(X(x), Z(z)); } g.stroke(); }
    }
    // chalk: hopscotch on the sidewalk by the friend's house, a sun and a heart on the home's driveway
    {
      const s0 = 51, sd = -1, cols = C.chalk;
      for (let i = 0; i < 8; i++) { const [x, z] = A.off(s0 + i * 0.95, sd * 4.0), p = A.at(s0 + i * 0.95); g.save(); g.translate(X(x), Z(z)); g.rotate(Math.atan2(p.dz, p.dx)); g.strokeStyle = P2.rgba(cols[i % 3], 0.85); g.lineWidth = 0.09 * ppu; const dbl = i === 2 || i === 5; if (dbl) { g.strokeRect(-0.45 * ppu, -1.0 * ppu, 0.9 * ppu, 0.95 * ppu); g.strokeRect(-0.45 * ppu, 0.05 * ppu, 0.9 * ppu, 0.95 * ppu); } else g.strokeRect(-0.45 * ppu, -0.47 * ppu, 0.9 * ppu, 0.95 * ppu); g.restore(); }
      const d = drives.find((q) => q.h === home); const cx = d.a[0] + (d.b[0] - d.a[0]) * 0.62, cz = d.a[1] + (d.b[1] - d.a[1]) * 0.62;
      g.strokeStyle = P2.rgba(cols[2], 0.9); g.lineWidth = 0.1 * ppu; g.beginPath(); g.arc(X(cx), Z(cz), 0.55 * ppu, 0, 7); g.stroke();
      for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283; g.beginPath(); g.moveTo(X(cx + Math.cos(a) * 0.75), Z(cz + Math.sin(a) * 0.75)); g.lineTo(X(cx + Math.cos(a) * 1.05), Z(cz + Math.sin(a) * 1.05)); g.stroke(); }
      g.strokeStyle = P2.rgba(cols[0], 0.9); const hx = cx + 0.6, hz = cz + 2.2; g.beginPath(); g.moveTo(X(hx), Z(hz + 0.5)); g.bezierCurveTo(X(hx - 0.9), Z(hz - 0.1), X(hx - 0.4), Z(hz - 0.6), X(hx), Z(hz - 0.15)); g.bezierCurveTo(X(hx + 0.4), Z(hz - 0.6), X(hx + 0.9), Z(hz - 0.1), X(hx), Z(hz + 0.5)); g.stroke();
    }
    // the keepsakes' pale glue tabs: a round pale tab with an inked dashed ring (paper-ui: findable, not glowing)
    for (const k of KEEP) {
      if (k.id === 'kite') continue;
      g.fillStyle = 'rgba(250,244,226,0.75)'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283 + 0.2; g[i ? 'lineTo' : 'moveTo'](X(k.x + Math.cos(a) * 1.25), Z(k.z + Math.sin(a) * 1.25)); } g.closePath(); g.fill();
      g.strokeStyle = 'rgba(90,58,40,0.55)'; g.lineWidth = 0.07 * ppu; g.setLineDash([0.32 * ppu, 0.22 * ppu]); g.beginPath(); g.arc(X(k.x), Z(k.z), 1.05 * ppu, 0, 7); g.stroke(); g.setLineDash([]);
    }
    // the grass: ticks, dandelions and clover gathered in drifts (never on the street)
    drifts((x, y) => {
      const wx = x / ppu + H.bounds.x0, wz = y / ppu + H.bounds.z0;
      if (nearRoad(wx, wz, WALK1 + 0.3) || inPond(wx, wz, 1.1)) return;
      const v = rnd();
      if (v < 0.72) { g.strokeStyle = P2.rgba(v < 0.36 ? '#7d8a4c' : '#9aa25e', 0.75); g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 3, y - 4 - rnd() * 5); g.stroke(); }
      else { g.fillStyle = v < 0.86 ? '#efc33e' : '#f4efe2'; for (let q = 0; q < 6; q++) { const t = q / 6 * 6.283; g.beginPath(); g.arc(x + Math.cos(t) * 2.0, y + Math.sin(t) * 2.0, 1.5, 0, 7); g.fill(); } }
    }, { n: 14000 });
  });
  walk.block((x, z) => (pondInside ? pondInside(x, z) : inPond(x, z, 0.98)));
  progress(0.22, 'folding the houses');
  await tick();

  // ---- the houses -------------------------------------------------------------------------------------------------------
  const LIFE = { flowers: [], creatures: [], smoke: [], fireflies: [[pond.x, pond.z], [pond.x - 4, pond.z + 3]] };
  const houseHandles = [];
  for (const h of houses) {
    const opts = { w: h.w, d: h.d, wall: h.wall, roof: h.roof, door: h.door, shutter: [C.ink, '#2f5a4a', '#7a3b2f', '#3e5a7a'][h.seed % 4], seed: h.seed, x: h.x, z: h.z };
    const node = h.gable ? K.gableHouse(H, { ...opts, wallH: 4, roofH: 2.6, chimney: h.seed % 3 !== 0 }) : K.hipHouse(H, { ...opts, h: 3.9, roofH: 2.3 });
    const off = h.gable ? h.d / 2 : 0;   // a box fold stands on its front wall's line, the house behind it
    const hh = popup(null, null, { node, height: 6.4, x: h.x + h.fx * off, z: h.z + h.fz * off, yaw: h.yaw, level: true });
    H.glowing(hh.group); houseHandles.push(hh); h.handle = hh;
    // the walls stop the kid: four walls round the footprint
    const c = Math.cos(h.yaw), s = Math.sin(h.yaw), hw = h.w / 2, hd = h.d / 2;
    const P = (u, v) => [h.x + u * c + v * s, h.z - u * s + v * c];
    const corners = [P(-hw, hd), P(hw, hd), P(hw, -hd), P(-hw, -hd)];
    for (let i = 0; i < 4; i++) walk.wall(...corners[i], ...corners[(i + 1) % 4], { r: 0.45, name: 'house' });
    await tick();
  }
  progress(0.4, 'the porch, the market, the truck');
  await tick();

  // the home's porch: a plank deck on posts in front of the door, a step up (walkable); the porch light
  const posts = (w, hgt) => P2.fromDrawing((gg) => { P2.draw2.rect(gg, -w / 2, hgt - 0.14, w, 0.14); const n = Math.round(w / 0.7); for (let i = 0; i <= n; i++) P2.draw2.rect(gg, -w / 2 + (n ? i * (w - 0.16) / n : 0), 0, 0.16, hgt); }, { w: w + 0.1, h: hgt + 0.05, name: 'posts' });
  const plank = (n) => (P) => { const { box } = P; P.fill('#b98a58'); P.felt(0.4); P.layer((gg) => { for (let i = 0; i < n; i++) if (i % 2) gg.fillRect(box.x0 + i * box.w / n, box.y0 - 1, box.w / n, box.h + 2); }, '#c99a64', { lip: 0.7 }); P.draw((gg) => { gg.fillStyle = 'rgba(60,30,10,0.35)'; for (let i = 1; i < n; i++) gg.fillRect(box.x0 + i * box.w / n - 0.02, box.y0, 0.04, box.h); }); P.innerShade('#3a1a08', { alpha: 0.3, blurPx: 6 }); };
  {
    const PW = 3.6, PD = 1.9, PH = 0.5;
    const node = platform({ w: PW, d: PD, h: PH, paper: H.paper, seed: 141, facePts: posts(PW, PH), supportPts: posts(PW * 0.9, PH).map(([px, py]) => [px, py - PH]),
      paints: { face: plank(1), deck: plank(9), support: plank(1) }, print: H.cardOpts(porch.x, porch.z) });
    node.name = 'porch';
    const px = home.x + home.fx * (home.d / 2 + PD + 0.05), pz = home.z + home.fz * (home.d / 2 + PD + 0.05);
    popup(null, null, { node, height: PH, x: px, z: pz, yaw: home.yaw, level: true });
    walk.add(node);
    H.lamp(home.x + home.fx * (home.d / 2 + 0.6), 3.2, home.z + home.fz * (home.d / 2 + 0.6), 1.1, 10);   // the porch light (lamp 0)
  }
  // the corner market, its awning and sign; a payphone and the bench with the comic
  {
    const node = K.market(H, { x: mk.x, z: mk.z, seed: 501 });
    const hh = popup(null, null, { node, height: 4.6, x: mk.x + Math.sin(mk.yaw) * 3, z: mk.z + Math.cos(mk.yaw) * 3, yaw: mk.yaw, level: true });
    H.glowing(hh.group);
    const c = Math.cos(mk.yaw), s = Math.sin(mk.yaw), P = (u, v) => [mk.x + u * c + v * s, mk.z - u * s + v * c];
    const cs = [P(-4.6, 3.1), P(4.6, 3.1), P(4.6, -3.1), P(-4.6, -3.1)];
    for (let i = 0; i < 4; i++) walk.wall(...cs[i], ...cs[(i + 1) % 4], { r: 0.45, name: 'market' });
    { const [x, z] = A.off(103.5, 6.9); popup(...K.bench(P2.rng(5)), { x, z, yaw: mk.yaw, solid: 0.9 }); }
    { const [x, z] = A.off(87, 6.4); popup(...K.payphone(), { x, z, yaw: mk.yaw + 0.2, solid: 0.5 }); }
    { const [x, z] = A.off(99, -5.4); popup(...K.trashCan(), { x, z, solid: 0.5 }); }
  }
  // the ice-cream truck, parked at the curb: a vehicle with a cab and a giant cone on its roof
  {
    const side = (P) => {
      const { box } = P;
      P.gradient('#f6efe0', '#e4d9c2', 0.3); P.felt(0.4);
      P.layer((g) => { g.fillRect(box.x0 - 1, box.y0, box.w + 2, 0.5); g.fillRect(box.x0 - 1, box.y1 - 0.35, box.w + 2, 0.35); }, C.pink, { lip: 0.9 });
      P.layer((g) => { for (let x = box.x0; x < box.x1; x += 0.7) g.fillRect(x, box.y1 - 0.35, 0.35, 0.35); }, '#f6efe0', { lip: 0.5 });
      P.layer((g) => g.fillRect(box.x0 + box.w * 0.3, box.y0 + 1.0, box.w * 0.4, 1.2), '#5a8fb0', { lip: 0.9 });
      P.glow((g) => g.fillRect(box.x0 + box.w * 0.3, box.y0 + 1.0, box.w * 0.4, 1.2));
      P.text('ICE CREAM', (box.x0 + box.x1) / 2, box.y0 + 2.45, { size: 0.42, color: C.red, weight: 700, layer: true });
      P.layer((g) => { const xs = [box.x0 + box.w * 0.14, box.x1 - box.w * 0.14]; for (const x of xs) { g.beginPath(); g.moveTo(x - 0.3, box.y0 + 1.6); g.lineTo(x + 0.3, box.y0 + 1.6); g.lineTo(x, box.y0 + 0.7); g.fill(); } }, '#d8a35a', { lip: 0.8 });
      P.layer((g) => { const xs = [box.x0 + box.w * 0.14, box.x1 - box.w * 0.14]; xs.forEach((x, i) => { g.fillStyle = i ? C.pink : '#f3e3c4'; g.beginPath(); g.arc(x, box.y0 + 1.75, 0.34, 0, 7); g.fill(); }); }, C.pink, { lip: 0.8 });
      P.innerShade('#3a2a20', { alpha: 0.25, blurPx: 8 });
    };
    const end = (P) => { const { box } = P; P.gradient('#f6efe0', '#e4d9c2', 0.3); P.layer((g) => { g.fillRect(box.x0 + 0.25, box.y0 + 1.3, box.w - 0.5, 1.0); }, '#5a7a90', { lip: 0.9 }); P.layer((g) => g.fillRect(box.x0 - 1, box.y0, box.w + 2, 0.5), C.pink, { lip: 0.8 }); P.layer((g) => { for (const x of [box.x0 + 0.35, box.x1 - 0.35]) { g.beginPath(); g.arc(x, box.y0 + 0.85, 0.16, 0, 7); g.fill(); } }, '#f4d070', { lip: 0.8 }); };
    const node = K.vehicle(H, { L: 6.2, Wd: 2.6, h: 2.9, x: truck.x, z: truck.z, seed: 601, paints: { wall: [end, side, end, side], roof: (P) => { P.fill('#efe6d4'); P.felt(0.4); } } });
    const hh = popup(null, null, { node, height: 3, x: truck.x, z: truck.z, yaw: truck.yaw, level: true });
    H.glowing(hh.group);
    // the cone on the roof: a card on the lid
    const cone = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink('#d8a35a'); P2.draw2.poly(gg, [[-0.45, 0.9], [0.45, 0.9], [0, 0]]); gg.fillStyle = ink(C.pink); P2.draw2.ell(gg, 0, 1.15, 0.52, 0.42); gg.fillStyle = ink('#f3e3c4'); P2.draw2.ell(gg, 0, 1.55, 0.36, 0.3); gg.fillStyle = ink(C.red); P2.draw2.ell(gg, 0.05, 1.86, 0.11, 0.11); gg.fillStyle = ink('#a5652c', 'print'); for (let k = 0; k < 4; k++) P2.draw2.rect(gg, -0.3 + k * 0.15, 0.3, 0.04, 0.5); }, { w: 1.2, h: 2.05, name: 'cone' });
    popup(...cone, { parent: node.userData.top, x: 0, z: 0, yaw: Math.PI / 2, order: hh.order + 0.6 });
    const c = Math.cos(truck.yaw), s = Math.sin(truck.yaw), P = (u, v) => [truck.x + u * c + v * s, truck.z - u * s + v * c];
    walk.wall(...P(0, 3.1), ...P(0, -3.1), { r: 1.5, name: 'truck' });
  }
  progress(0.5, 'the sandlot and the park');
  await tick();

  // ---- the sandlot: a curved chain-link backstop behind home plate, a bench, a bat bag ---------------------------------------
  {
    const hp = [sand.x, sand.z - 6.6 * 1.1];
    for (const [dx, dz, yaw] of [[-3.2, -1.2, 0.55], [0, -2.4, 0], [3.2, -1.2, -0.55]]) popup(...K.backstopPanel(P2.rng(9)), { x: hp[0] + dx, z: hp[1] + dz, yaw, level: true });
    walk.wall(hp[0] - 4.8, hp[1] - 0.3, hp[0] - 1.6, hp[1] - 2.4, { r: 0.4 }); walk.wall(hp[0] - 1.6, hp[1] - 2.4, hp[0] + 1.6, hp[1] - 2.4, { r: 0.4 }); walk.wall(hp[0] + 1.6, hp[1] - 2.4, hp[0] + 4.8, hp[1] - 0.3, { r: 0.4 });
    popup(...K.bench(P2.rng(6), { col: '#7a5a3a' }), { x: hp[0] - 7.5, z: hp[1] + 1.5, yaw: 0.5, solid: 0.9 });
    popup(...K.bike(P2.rng(14)), { x: sand.x - 9.5, z: sand.z + 4.5, yaw: 0.3 });
    popup(...K.bike(P2.rng(15), { col: C.blue }), { x: sand.x - 8.2, z: sand.z + 6.6, yaw: -0.2 });
  }
  // ---- the park: the big oak with a tire swing (the kite is caught in it), a swing set, a picnic table, reeds -------------
  {
    const o = popup(...K.oak(P2.rng(31), { h: 13 }), { x: bigOak.x, z: bigOak.z, cross: true, sway: 0.5, solid: 0.9 });
    // the tire swing: a rope and a tyre, hung from the oak's lowest limb (rides the oak, swings a little)
    const tire = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink('#d9cfb8'); P2.draw2.rect(gg, -0.05, 1.3, 0.1, 3.0); gg.fillStyle = ink('#2c2828'); P2.draw2.ell(gg, 0, 0.75, 0.75, 0.75); gg.fillStyle = ink('#4a4444', 'print'); P2.draw2.ell(gg, 0, 0.75, 0.38, 0.38); }, { w: 1.7, h: 4.4, name: 'tire swing' });
    popup(...tire, { x: bigOak.x + 3.2, z: bigOak.z + 1.4, sway: 1, level: true });
    // swing set: two A-frames (turned so neither is edge-on), a top bar, two swings that sway
    const set = new THREE.Group();
    const frame = P2.fromDrawing((gg) => { P2.draw2.poly(gg, [[-1.3, 0], [-1.05, 0], [0.1, 3.4], [-0.1, 3.4]]); P2.draw2.poly(gg, [[1.05, 0], [1.3, 0], [0.1, 3.4], [-0.1, 3.4]]); P2.draw2.rect(gg, -0.75, 1.2, 1.5, 0.16); }, { w: 2.8, h: 3.5, name: 'swing frame' });
    const metal = (col) => (P) => { P.gradient(P2.shade(col, 0.12), P2.shade(col, -0.12), 0.5); P.felt(0.3); P.innerShade('#1a1a1a', { alpha: 0.25, blurPx: 4 }); };
    for (const sx of [-2.4, 2.4]) { const m = makeCard(frame, { paper: H.paper, paint: metal('#3f7aa8'), seed: 700 + sx, back: 'mirror', pxPerUnit: 40, folds: ['bottom'] }); m.rotation.y = Math.PI / 2; m.position.x = sx; set.add(m); }
    const bar = makeCard(P2.shape.rect(5.0, 0.2), { paper: H.paper, paint: metal('#c94a3a'), seed: 711, pxPerUnit: 40, folds: [] }); bar.position.set(0, 3.25, 0); set.add(bar);
    const swing = P2.fromDrawing((gg) => { P2.draw2.rect(gg, -0.45, 0, 0.09, 2.5); P2.draw2.rect(gg, 0.36, 0, 0.09, 2.5); P2.draw2.rect(gg, -0.55, 0, 1.1, 0.18, 0.06); }, { w: 1.2, h: 2.6, name: 'swing' });
    const seats = [];
    for (const [sx, col] of [[-1.1, C.yellow], [1.1, C.red]]) {
      const pv = new THREE.Group(); pv.position.set(sx, 3.2, 0.12); set.add(pv);
      const m = makeCard(swing, { paper: H.paper, seed: 720 + sx, pxPerUnit: 40, folds: [], paint: (P) => { P.fill('#8f969a'); P.layer((gg) => gg.fillRect(-0.6, 0, 1.2, 0.2), col, { lip: 0.8 }); } });
      m.position.y = -2.6; pv.add(m); seats.push(pv);
    }
    const sw = popup(null, null, { node: set, height: 3.4, x: swings.x, z: swings.z, yaw: -0.55, level: true });
    walk.solid(swings.x - 2.0, swings.z - 1.4, 0.5); walk.solid(swings.x + 2.0, swings.z + 1.4, 0.5);
    H.onStep((t) => { seats.forEach((pv, i) => { pv.rotation.x = Math.sin(t * 1.7 + i * 1.9) * (i ? 0.22 : 0.14); }); });
    // a picnic table and reeds round the pond
    const table = P2.drawnPiece((gg, ink) => { gg.fillStyle = ink(C.woodDark); P2.draw2.poly(gg, [[-1.4, 0], [-1.1, 0], [-0.5, 1.05], [-0.8, 1.05]]); P2.draw2.poly(gg, [[1.1, 0], [1.4, 0], [0.8, 1.05], [0.5, 1.05]]); gg.fillStyle = ink(C.wood); P2.draw2.rect(gg, -1.8, 1.0, 3.6, 0.22, 0.05); P2.draw2.rect(gg, -1.9, 0.5, 3.8, 0.14, 0.04); gg.fillStyle = ink('#e8dfcc'); P2.draw2.rect(gg, -1.2, 1.22, 1.0, 0.06); gg.fillStyle = ink(C.red, 'print'); for (let k = 0; k < 4; k++) P2.draw2.rect(gg, -1.2 + k * 0.25, 1.22, 0.12, 0.06); }, { w: 4, h: 1.4, name: 'picnic table' });
    popup(...table, { x: pond.x + 1, z: pond.z + 6.4, solid: 1.1 });
    const reeds = () => { const r = P2.rng(77 + Math.floor(Math.random() * 0)); return P2.drawnPiece((gg, ink) => { gg.fillStyle = ink('#6f8a48'); for (let k = 0; k < 6; k++) P2.fillLeaf(gg, -0.6 + k * 0.24, 0, 1.6 + (k % 3) * 0.4, Math.PI / 2 + (k - 2.5) * 0.12, 0.12); for (const [x, y] of [[-0.3, 1.9], [0.25, 2.2]]) { gg.fillStyle = ink('#7d8f4e'); P2.draw2.rect(gg, x - 0.03, 0, 0.06, y + 0.1); gg.fillStyle = ink('#6a4024'); P2.draw2.rect(gg, x - 0.08, y, 0.16, 0.5, 0.08); } }, { w: 1.8, h: 2.9, name: 'reeds' }); };
    for (const [a, rr] of [[2.4, 1.06], [3.0, 1.08], [5.4, 1.06], [0.4, 1.08]]) popup(...reeds(), { x: pond.x + Math.cos(a) * pond.rx * rr, z: pond.z + Math.sin(a) * pond.rz * rr, sway: 0.7 });
    LIFE.fireflies.push([bigOak.x, bigOak.z + 3], [swings.x, swings.z + 2]);
    o.kiteTree = true;
  }
  progress(0.58, 'streetlights');
  await tick();

  // ---- streetlights (crosses), a stop sign, street signs -----------------------------------------------------------------
  const lampPrint = K.streetlamp();
  const lamps = LAMPS.map((l, i) => {
    const h = popup(lampPrint[0], lampPrint[1], { x: l.x, z: l.z, cross: true, solid: 0.35 });
    const glow = []; h.group.traverse((o) => { if (o.userData.setGlow) glow.push(o.userData.setGlow); });
    glow.forEach((f) => f(0));
    H.lamp(l.x, 5.9, l.z, 1, 16);   // lamps 1.. (lamp 0 is the porch)
    return { ...l, h, glow, litAt: null, level: 0 };
  });
  { const [x, z] = A.off(55.5, -(WALK1 + 0.4)); popup(...K.stopSign(), { x, z, solid: 0.3 }); }
  { const p = A.at(35.4), [x, z] = A.off(35.4, -7.0); popup(...K.lemonadeStand(), { x, z, yaw: facingYaw(p.nx, p.nz), solid: 1.2 }); mark(x, z, 2.2); }
  { const [x, z] = B.off(5.5, WALK1 + 0.5); popup(...K.streetSign('MAPLE  &  ELM'), { x, z, solid: 0.3 }); }

  // ---- yards: every house's own scene (the near houses show their backyards, the far ones their fronts) ---------------
  progress(0.62, 'mowing the lawns');
  await tick();
  let rnd = P2.rng(404);
  const between = (a, b) => a + rnd() * (b - a);
  const local = (h, u, v) => { const c = Math.cos(h.yaw), s = Math.sin(h.yaw); return [h.x + u * c + v * s, h.z - u * s + v * c]; };   // u across, v toward the street
  const placeOk = (x, z, m = 0) => !nearRoad(x, z, WALK1 + 0.4 + m, true) && driveDist(x, z) > 1.5 + m && walkDist(x, z) > 0.9 + m && rects.every((r) => !inRect(x, z, r, 0.4 + m)) && !inPond(x, z, 1.35);
  const flatYaw = (h) => (h.gable ? h.yaw : h.yaw + Math.PI);   // a card that faces the camera side of this house
  let sprinklerAt = null, grillAt = null, dogHome = null;
  const yardScenes = ['pool', 'line', 'grill', 'dog', 'hoop'];
  let sceneN = 0;
  for (const h of houses) {
    const crossYaw = flatYaw(h);
    // the front: hedges either side of the door, a flower bed under the windows, a mailbox at the curb
    for (const sd of [-1, 1]) {
      const [x, z] = local(h, sd * 2.0, h.d / 2 + 0.9);
      if (h.gable && placeOk(x, z, -0.5)) { if (rnd() < 0.5) stampLayers('hedge', 4, HEDGE, rnd, { x, z, yaw: h.yaw, sway: 0.4, scale: 0.78 }); else stampLayers('hydrangea', 3, HYDR, rnd, { x, z, yaw: h.yaw, sway: 0.4, scale: 0.9 }); }
    }
    { const d = drives.find((q) => q.h === h), [x, z] = local(h, d.lat + (d.lat > 0 ? 1.6 : -1.6), 8.4); if (placeOk(x, z, -0.8)) popup(...K.mailbox(rnd), { x, z, yaw: h.gable ? h.yaw : h.yaw + Math.PI, solid: 0.3 }); }
    // the yard the camera sees: the front of a far house, the back of a near one
    const v0 = h.gable ? h.d / 2 + 3.4 : -(h.d / 2 + 3.2), dir = h.gable ? 1 : -1;
    if (h.role === 'home') {
      { const [x, z] = local(h, -4.5, v0 + 1.4); if (placeOk(x, z)) { popup(...K.flamingo(), { x, z, yaw: h.yaw + 0.3 }); popup(...K.flamingo(), { x: x + 0.9, z: z + 0.5, yaw: h.yaw - 0.4, scale: 0.92 }); } }
      { const [x, z] = local(h, 4.6, v0 + 0.4); popup(...K.bike(rnd), { x, z, yaw: h.yaw - 0.5 }); }
      { const [x, z] = local(h, -6.6, -0.5); if (placeOk(x, z, 0.5) && !sightline(x, z)) popup(...K.maple(rnd, { h: 9.5 }), { x, z, cross: true, sway: 0.6, solid: 0.6 }); }
      dogHome = local(h, 3.2, v0 + 2.2);
      continue;
    }
    if (h.role === 'friend') {
      // the back steps (the mixtape lies on them), a kiddie pool and the sprinkler in the back yard
      { const [x, z] = local(h, -3.6, v0 - 1.2); sprinklerAt = [x, z]; popup(...K.sprinkler(), { x, z }); }
      { const [x, z] = local(h, 3.4, v0 - 0.6); kiddiePool(x, z); }
      { const [x, z] = local(h, -6.8, -1); if (placeOk(x, z, 0.5) && !sightline(x, z)) popup(...K.oak(rnd, { h: 10 }), { x, z, cross: true, sway: 0.5, solid: 0.7 }); }
      continue;
    }
    const kind = h.gable ? null : yardScenes[sceneN++ % yardScenes.length];
    if (kind === 'pool') { const [x, z] = local(h, between(-3, 3), v0 - 1.0 * dir); if (placeOk(x, z, 1)) kiddiePool(x, z); }
    if (kind === 'line') { const [x, z] = local(h, 0, v0 - 2.6 * dir); if (placeOk(x, z, 0.5)) { popup(...K.clothesline(rnd), { x, z, yaw: crossYaw, sway: 0.5, solid: 0 }); walk.solid(...local(h, -2.7, v0 - 2.6 * dir), 0.3); walk.solid(...local(h, 2.7, v0 - 2.6 * dir), 0.3); } }
    if (kind === 'grill') { const [x, z] = local(h, -2.2, v0 - 1.2 * dir); if (placeOk(x, z)) { popup(...K.grill(), { x, z, solid: 0.5 }); grillAt = [x, 1.6, z]; const [cx, cz] = local(h, 0.2, v0 - 1.8 * dir); popup(...K.lawnChair(rnd), { x: cx, z: cz, yaw: crossYaw + 0.4 }); const [dx2, dz2] = local(h, 1.7, v0 - 1.4 * dir); popup(...K.lawnChair(rnd), { x: dx2, z: dz2, yaw: crossYaw - 0.3 }); } }
    if (kind === 'dog') { const [x, z] = local(h, 2.6, v0 - 1.6 * dir); if (placeOk(x, z, 0.5)) doghouse(x, z, crossYaw + 0.3); }
    if (kind === 'hoop') { const d = drives.find((q) => q.h === h), [x, z] = local(h, d.lat + (d.lat > 0 ? 1.7 : -1.7), h.gable ? 2 : -2); if (placeOk(x, z, -0.6)) popup(...K.hoop(), { x, z, yaw: facingYawTo(x, z, ...local(h, d.lat, 7)), solid: 0.4 }); }
    // a front-yard extra for a far house: a birdbath, a flamingo or sunflowers
    if (h.gable) { const [x, z] = local(h, between(-4.6, -3.4) * (h.seed % 2 ? 1 : -1), v0); if (placeOk(x, z)) { const pick = h.seed % 3; if (pick === 0) popup(...K.birdbath(), { x, z, solid: 0.4 }); else if (pick === 1) popup(...K.sunflowers(rnd), { x, z, cross: true, sway: 0.6 }); else popup(...K.flamingo(), { x, z }); LIFE.flowers.push([x, z]); } }
    // a flower bed along the visible wall
    { const [x, z] = local(h, between(-1.5, 1.5), (h.gable ? 1 : -1) * (h.d / 2 + 0.8)); if (!h.gable && placeOk(x, z, -0.4)) { stampPiece('flowers', 6, FLOWERS, rnd, { x, z, yaw: crossYaw, sway: 0.3 }); LIFE.flowers.push([x, z]); } }
    // the back fence of a near house (parallel to the street, so it faces the camera), with a gate gap
    if (!h.gable) for (const u of [-4.6, 0.4]) { const [x, z] = local(h, u + 2.1, -(h.d / 2 + 6.3)); if (placeOk(x, z, -0.5)) { popup(...K.picketFence(rnd, { w: 4.2 }), { x, z, yaw: crossYaw, sway: 0.1 }); const [ax, az] = local(h, u, -(h.d / 2 + 6.3)), [bx, bz] = local(h, u + 4.2, -(h.d / 2 + 6.3)); walk.wall(ax, az, bx, bz, { r: 0.3, name: 'fence' }); } }
    await tick();
  }
  function facingYawTo(x, z, tx, tz) { return Math.atan2(tx - x, tz - z); }
  function kiddiePool(x, z) {
    const fp = P2.shape.ngon(14, 1.7);
    const node = prismFold(fp, { h: 0.5, roof: 'none', paper: H.paper, seed: 900 + Math.round(x), center: true, print: H.cardOpts(x, z),
      paints: { wall: (P) => { const { box } = P; P.fill('#6fb3d6'); P.felt(0.3); P.layer((g) => { for (let k = box.x0; k < box.x1; k += 0.9) { g.beginPath(); g.arc(k + 0.45, box.y0 + 0.25, 0.14, 0, 7); g.fill(); } }, C.yellow, { lip: 0.8 }); P.layer((g) => g.fillRect(box.x0 - 1, box.y1 - 0.1, box.w + 2, 0.1), '#f4f0e6', { lip: 0.6 }); } } });
    // the water inside: a flat disc card a hair above the page (it rises with the pool)
    const wcard = makeCard(P2.shape.ngon(14, 1.55).map(([px, pz]) => [px, pz + 1.6]), { paper: H.paper, seed: 950, pxPerUnit: 30, folds: [], paint: (P) => { P.fill('#8ccbe2'); P.marks('wave', { color: '#f4fbfd', alpha: 0.7, size: 0.08 }); } });
    wcard.rotation.x = -Math.PI / 2; wcard.position.set(0, 0.18, 1.6); node.add(wcard);
    const inner = node.userData.follow; node.userData.follow = (p) => { inner(p); wcard.visible = p > 0.7; };
    popup(null, null, { node, height: 0.5, x, z, level: true, solid: 1.7 });
    LIFE.fireflies.push([x, z]);
  }
  function doghouse(x, z, yaw) {
    const node = boxFold({ w: 2.2, d: 2.0, wallH: 1.5, roofH: 1.0, paper: H.paper, seed: 980, print: H.cardOpts(x, z), paints: {
      front: (P) => { const { box } = P; P.fill('#c9643c'); P.felt(0.4); P.marks('hatch', { color: '#8a3a20', alpha: 0.4, size: 0.12 }); P.layer((g) => { g.beginPath(); g.moveTo(-0.45, 0); g.lineTo(-0.45, 0.75); g.arc(0, 0.75, 0.45, Math.PI, 0, true); g.lineTo(0.45, 0); g.fill(); }, '#2a1a12', { lip: 0.6 }); P.text('REX', 0, box.y1 - 0.25, { size: 0.24, color: '#f3e3c4' }); },
      gable: (P) => { P.fill('#c9643c'); P.felt(0.4); P.marks('hatch', { color: '#8a3a20', alpha: 0.4, size: 0.1 }); }, roof: (P) => shinglesSmall(P) } });
    popup(null, null, { node, height: 2.5, x, z, yaw, level: true, solid: 1.2 });
    const dg = popup(...K.dog(), { x: x + 1.8, z: z + 1.0, scale: 0.9 });
    LIFE.creatures.push([dg, 'pet']);
  }
  function shinglesSmall(P) { P.fill('#4a5a6a'); P.felt(0.4); P.marks('scallop', { color: '#2a3a4a', alpha: 0.6, size: 0.12 }); }

  // ---- keepsakes in the world (each print made once, stamped on the field card and the wagon's card) --------------------
  progress(0.7, 'hiding seven keepsakes');
  await tick();
  for (const k of KEEP) {
    const [pts, paint] = K.KEEPSAKES[k.id]();
    k.pts = pts; k.mat = H.printed(pts, paint); k.paint = paint;
    const yaw = facingYawTo(k.x, k.z, H.camera.position.x, H.camera.position.z);
    k.h = popup(pts, null, { materials: k.mat, x: k.x, z: k.z, yaw, scale: k.id === 'kite' ? 1.5 : 1.15, effects: 1 });
    k.yaw0 = yaw;
    if (k.y) k.h.group.position.y = k.y;
    k.home = k.h.group.position.clone();
    k.found = false; k.anim = null;
    if (k.id === 'jar') k.h.group.traverse((o) => o.userData.setGlow?.(0.25));
  }

  // ---- the fill: street trees, yard trees, bushes and small things in every gap the walk can bring into view -----------
  progress(0.76, 'planting the trees');
  await tick();
  {
    // prints made once and stamped (a street of 40 trees from 9 prints): vary scale and turn, ~3 identical in view
    const treeKinds = [];
    for (let i = 0; i < 4; i++) { const t = K.oak(P2.rng(1000 + i), { h: 10 + i * 0.6 }); treeKinds.push({ pts: t[0], mat: H.printed(t[0], t[1], { cross: true }), h: 10 }); }
    for (let i = 0; i < 3; i++) { const t = K.maple(P2.rng(1100 + i), { h: 8.6 + i * 0.5 }); treeKinds.push({ pts: t[0], mat: H.printed(t[0], t[1], { cross: true }), h: 9 }); }
    for (let i = 0; i < 2; i++) { const t = K.poplar(P2.rng(1200 + i), { h: 11 + i }); treeKinds.push({ pts: t[0], mat: H.printed(t[0], t[1], { cross: true }), h: 11 }); }
    const cellSeed = (gx, gz, salt) => (Math.imul(Math.round(gx * 10), 73856093) ^ Math.imul(Math.round(gz * 10), 19349663) ^ Math.imul(salt, 83492791)) >>> 0;
    const ph = [1.3, 4.1, 2.2, 5.0];
    const lush = (x, z) => 0.5 + 0.24 * Math.sin(x * 0.12 + ph[0]) * Math.sin(z * 0.14 + ph[1]) + 0.16 * Math.sin(x * 0.21 + z * 0.15 + ph[2]) + 0.1 * Math.sin(x * 0.05 - z * 0.31 + ph[3]);
    const trees = [], placed = [];
    // the corridor in front of the kid's start stays low (tall pieces in front of the subject hide him)
    const corridor = (x, z) => sightline(x, z);
    // street trees along the verge, every ~16 units, alternating sides
    for (const R of ROADS) for (let s = 6; s < R.len; s += 15.5) {
      const sd = Math.floor(s / 15.5) % 2 ? 1 : -1, [x, z] = R.off(s + 3, sd * (WALK1 + 2.2));
      if (!H.inReach(x, z, 0.1, 4) || !placeOk(x, z, 0.3) || keepOut.some(([kx, kz, r]) => Math.hypot(x - kx, z - kz) < r + 1.2) || corridor(x, z)) continue;
      const T = treeKinds[Math.floor(cellSeed(x, z, 3) % treeKinds.length)];
      popup(T.pts, null, { materials: T.mat, x, z, cross: true, sway: 0.5, scale: 0.9 + (cellSeed(x, z, 5) % 100) / 500, solid: 0.6 }); trees.push([x, z]);
    }
    const DRESS = ['hedge', 'hydrangea', 'flowers', 'flowers', 'tuft', 'tuft', 'birdbath', 'sunflowers', 'trash', 'robin', 'robin', 'cat'];
    const CAP = { cat: 2, birdbath: 2, trash: 3, sunflowers: 3 }, used = {};
    const groupAt = (x, z, n, size) => {
      const kinds = []; let guard = 0;
      while (kinds.length < n && guard++ < 60) { const k = DRESS[Math.floor(rnd() * DRESS.length)]; if (!kinds.includes(k) && (used[k] || 0) < (CAP[k] ?? 99)) { kinds.push(k); used[k] = (used[k] || 0) + 1; } }
      const order = ['hedge', 'hydrangea', 'sunflowers', 'birdbath', 'trash', 'flowers', 'tuft', 'cat', 'robin'];
      kinds.sort((a, b) => order.indexOf(a) - order.indexOf(b));
      clusterLayout(x, z, { n: kinds.length, size: size * 5.2, seed: Math.round(x * 13 + z * 7) & 1023 }).forEach((c, i) => {
        if (!placeOk(c.x, c.z, 0.2) || keepOut.some(([kx, kz, r]) => Math.hypot(c.x - kx, c.z - kz) < r)) return;
        const k = kinds[i];
        const toCam = facingYawTo(c.x, c.z, H.camera.position.x, H.camera.position.z);
        if (k === 'hedge' || k === 'hydrangea') { stampLayers(k, k === 'hedge' ? 4 : 3, k === 'hedge' ? HEDGE : HYDR, rnd, { x: c.x, z: c.z, yaw: toCam + c.yaw * 0.4, sway: 0.4, scale: c.scale * size * (k === 'hedge' ? 1.15 : 1) }); return; }
        const o = { x: c.x, z: c.z, yaw: k === 'sunflowers' ? null : c.yaw * 0.5 + toCam, cross: k === 'sunflowers', scale: c.scale * size, sway: ['flowers', 'tuft', 'sunflowers'].includes(k) ? 0.6 : 0 };
        if (k === 'flowers' || k === 'tuft') { stampPiece(k, k === 'flowers' ? 6 : 5, k === 'flowers' ? FLOWERS : TUFT, rnd, o); if (k === 'flowers') LIFE.flowers.push([c.x, c.z]); return; }
        const piece = { birdbath: () => K.birdbath(), sunflowers: () => K.sunflowers(rnd), trash: () => K.trashCan(), robin: () => K.robin(), cat: () => K.cat() }[k]();
        const hh = popup(...piece, o);
        if (k === 'robin') LIFE.creatures.push([hh, 'peck']);
        if (k === 'cat') LIFE.creatures.push([hh, 'pet']);
        if (k === 'flowers' || k === 'sunflowers') LIFE.flowers.push([c.x, c.z]);
      });
    };
    const fill = (see, step = 3.2) => {
      for (let gz = -66; gz <= 30; gz += step) for (let gx = -64; gx <= 64; gx += step) {
        rnd = P2.rng(cellSeed(gx, gz, 19));
        const x = gx + (rnd() - 0.5) * 2.4, z = gz + (rnd() - 0.5) * 2.4, l = lush(x, z);
        if (!see(x, z, 0.1, 4) || l < 0.3 || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 3.1)) continue;
        if (l > 0.56 && free(x, z, 1.4) && !corridor(x, z) && trees.every(([tx, tz]) => Math.hypot(x - tx, z - tz) > 5.6)) {
          const T = treeKinds[Math.floor(rnd() * treeKinds.length)];
          popup(T.pts, null, { materials: T.mat, x, z, cross: true, sway: 0.6, scale: 0.85 + rnd() * 0.3, solid: 0.6 }); trees.push([x, z]); placed.push([x, z]);
        } else if (free(x, z, 0.6)) { placed.push([x, z]); groupAt(x, z, 3 + Math.floor(rnd() * 3), 1.0); }
      }
    };
    fill(H.inFrame);
    await tick();
    progress(0.84, 'planting the far yards');
    RES = 0.75; fill((x, z, m, y) => H.inReach(x, z, 0.02, y) && !H.inFrame(x, z, m, y)); RES = 1;
    await tick();
    // small fillers between groups: tufts and flower clumps (never in the street)
    for (let gz = -60; gz <= 26; gz += 2.4) for (let gx = -60; gx <= 60; gx += 2.4) {
      rnd = P2.rng(cellSeed(gx, gz, 69));
      const x = gx + (rnd() - 0.5) * 1.8, z = gz + (rnd() - 0.5) * 1.8;
      if (!H.inReach(x, z, 0.04, 1) || lush(x, z) < 0.34 || !free(x, z, 0.2) || placed.some(([px, pz]) => Math.hypot(x - px, z - pz) < 2.2) || rnd() < 0.45) continue;
      placed.push([x, z]);
      const isTuft = rnd() < 0.6;
      stampPiece(isTuft ? 'tuft' : 'flowers', isTuft ? 5 : 6, isTuft ? TUFT : FLOWERS, rnd, { x, z, yaw: facingYawTo(x, z, H.camera.position.x, H.camera.position.z) + (rnd() - 0.5) * 0.8, scale: (isTuft ? 0.62 : 0.6) + rnd() * 0.25, sway: 0.6 });
    }
    // big blurred trees across the bottom edge of the opening frame sell the miniature scale
    for (const [sx, dz, s] of [[-1.0, 5.5, 1.7], [0.95, 7.0, 1.8], [0.2, 9.0, 1.4]]) {
      const p = H.groundAt(sx, -1); if (!p) continue;
      const x = p.x, z = p.z + dz; if (!placeOk(x, z, 0.5) || z < 21 + 9) continue;   // never where the camera follows him
      const T = treeKinds[(Math.round(x) & 3)];
      popup(T.pts, null, { materials: T.mat, x, z, cross: true, sway: 0.5, scale: s });
    }
  }

  // ---- the kid and the wagon -----------------------------------------------------------------------------------------------
  progress(0.9, 'the kid and the red wagon');
  await tick();
  const kid = makeKid(H);
  const heroYaw = 0.55;   // turned to you, a little down the sidewalk: the wagon waits behind him
  const hero = popup(null, null, { node: kid, height: 3.1, x: HERO_AT[0], z: HERO_AT[1], sway: 0.2, scale: 1.4, yaw: heroYaw });
  H.setHero(hero, { stride: kid.userData.stride, surface: (x, z, s) => (s && s.y > 0.15 ? 'wood' : nearRoad(x, z, WALK1 + 0.2) ? 'path' : 'grass') });
  const wagon = makeWagon(H);
  const W0 = [HERO_AT[0] - Math.sin(heroYaw) * 3.4, HERO_AT[1] - Math.cos(heroYaw) * 3.4];
  const wagonH = popup(null, null, { node: wagon.node, height: 1.1, x: W0[0], z: W0[1], yaw: heroYaw, level: true });
  const cargo = KEEP.map((k, i) => { const c = cargoCard(H, k.pts, k.mat, { scale: k.id === 'kite' ? 0.34 : 0.44, seed: 1500 + i }); c.group.visible = false; c.group.position.set(...wagon.slots[i]); wagon.body.add(c.group); return c; });

  // ---- a living world: this evening's own life ------------------------------------------------------------------------------
  progress(0.95, 'fireflies');
  await tick();
  const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: H.heroHeight, seed: 41, wind: [0.94, 0.34] });
  life.motes({ count: 36, colors: ['#f7f1e2', '#efe6cf'], size: [0.05, 0.08], speed: [0.15, 0.35], height: [0.4, 2.6], day: 1, night: 0.15 });   // dandelion fluff
  life.flyers({ count: 8, colors: ['#fff6e0', '#f6c64a', '#a9cbe8'], anchors: LIFE.flowers.slice(0, 10), roam: 1.4, day: 1, night: 0 });           // butterflies
  life.flyers({ count: 46, glow: 1.7, colors: ['#ffe27a', '#e2f07a', '#ffd25a'], anchors: LIFE.fireflies, roam: 4.5, height: [0.2, 0.75], day: 0, night: 1, size: 0.05 });   // fireflies
  life.flock({ size: 5, height: 3.4, every: 26, colors: ['#3a3a4a', '#4a4256'], day: 1, night: 0 });    // swallows
  life.cloudShadows({ count: 3, alpha: 0.11 });
  if (grillAt) life.puffs({ at: [grillAt], perEmitter: 3, life: 4, rise: 0.4, size: [0.18, 0.4], colors: ['#efe6d6', '#e4dccc'], day: 1, night: 1 });
  const splash = life.bursts({ capacity: 120, cut: 'petal', colors: ['#d4ecf6', '#b4dcee', '#f2f9fb'], size: [0.08, 0.14], gravity: 3.2, drag: 1.2 });
  const sparks = life.bursts({ capacity: 96, cut: 'confetti', colors: ['#ffc45a', '#ffd88a', '#f6a84a'], size: [0.08, 0.13], gravity: -0.9, drag: 1.6, glow: 1.2 });
  const flourish = life.bursts({ capacity: 96, cut: 'confetti', colors: ['#e6b24c', '#d84a4a', '#f6efe3', '#5aa0c8'], size: [0.12, 0.2], gravity: 1.4, drag: 1.6 });
  for (const [h, behaviour] of LIFE.creatures) life.critter(h.group, { behaviour, hero: H.hero.group.position, walk: H.walk, roam: 1.2 });
  if (dogHome) { const dg = popup(...K.dog(), { x: dogHome[0], z: dogHome[1], scale: 0.95 }); life.critter(dg.group, { behaviour: 'pet', hero: H.hero.group.position, walk: H.walk, roam: 2.2 }); }
  { const [x, z] = local(friend, 6.5, -(friend.d / 2 + 6.3)); const ct = popup(...K.cat(), { x, z, scale: 0.85 }); ct.group.position.y = 1.15; life.critter(ct.group, { behaviour: 'perch', hero: H.hero.group.position }); }
  { const rb = popup(...K.rabbit(), { x: pond.x + 7.5, z: pond.z - 2.5, scale: 0.9 }); life.critter(rb.group, { behaviour: 'shy', hero: H.hero.group.position, walk: H.walk, roam: 1.5 }); }
  life.reset(H.target);
  H.onStep((t, dt) => life.update(dt, H.target));
  H.onRestart(() => life.reset(H.target));

  progress(0.98, 'almost');
  await tick();
  H.start();
  H.mixMood('golden', 'dusk', 0);   // make the lamps now (one recompile, while loading), all dark
  const lampLights = H.lampLights;  // [porch, street 1..n]

  // ---- the game -------------------------------------------------------------------------------------------------------------
  const sound = new Sound();
  const G = { state: 'title', t: 0, since: 0, started: false, found: 0, lit: 0, late: false, ended: false, sprinkT: 0, truckT: -99, porchT: -99, moved: false, captionLock: 0, homeAt: null };
  const order = lamps.map((l, i) => [i, Math.hypot(l.x - home.x, l.z - home.z)]).sort((a, b) => b[1] - a[1]).map(([i]) => i);   // the far end of the street catches first
  const LIT0 = 0.48, LIT1 = 1.0;
  order.forEach((li, n) => { lamps[li].at = GAME_LEN * (LIT0 + (LIT1 - LIT0) * n / (order.length - 1)); });
  const catchCurve = (tau) => { if (tau <= 0) return 0; const rise = 1 - Math.exp(-7 * tau) * Math.cos(10 * tau); const fl = tau > 0.5 && tau < 1.7 ? 1 - 0.45 * Math.abs(Math.sin(37 * tau)) * Math.exp(-3 * (tau - 0.5)) * (Math.sin(13 * tau) > 0 ? 1 : 0) : 1; return Math.max(0, rise * fl); };
  let porchLit = null;
  const heroPos = H.hero.group.position, hw = new THREE.Vector3(), wp = wagonH.group.position, hp = new THREE.Vector3();
  const reach = wagon.reach, LH = wagon.L / 2 + 0.02;
  let wagonReady = false;
  const clock = (f) => { const m = 19 * 60 + 30 + Math.round(f * 75); return `${Math.floor(m / 60) - 12}:${String(m % 60).padStart(2, '0')} pm`; };
  function evening(f) {
    const seg = EVENING.find(([, b]) => f <= b) || EVENING[EVENING.length - 1];
    H.mixMood(seg[2], seg[3], smooth(seg[0], seg[1], f));
    life.setNight(smooth(0.5, 0.95, f));
    // the streetlights: each catches at its own time (overshoot, a dying flicker), its own pool of light
    for (let i = 0; i < lamps.length; i++) {
      const L = lamps[i], tau = G.t - L.at, v = G.state === 'title' ? 0 : catchCurve(tau);
      L.level = v; for (const f2 of L.glow) f2(v * 1.9);
      if (lampLights[i + 1]) lampLights[i + 1].intensity = v * 9;
      if (tau > 0 && !L.caught && G.state === 'play') {
        L.caught = true; G.lit++;
        sparks.spawn([L.x, 6.2, L.z], { count: 7, speed: 1.2, scale: 1 });
        sound.lampNote(G.lit);
        if (G.lit === 1) ui.caption('The first streetlight just flickered on…', 4.5);
        else if (G.lit === Math.ceil(lamps.length / 2)) ui.caption('Half the street is lit. Better start for home.', 4.5);
        else if (G.lit === lamps.length) { G.late = true; ui.caption('Every streetlight is on. Mom’s on the porch.', 5); porchLit = porchLit ?? G.t; }
      }
    }
    if (lampLights[0]) lampLights[0].intensity = porchLit != null ? catchCurve(G.t - porchLit) * 5 : 0;
  }
  function collect(k) {
    k.found = true; G.found++;
    k.anim = { t: 0, from: k.h.group.position.clone(), yaw: k.h.group.rotation.y };
    ui.caption(k.line, 6.5, k.name);
    sound.pickup(G.found);
    if (G.found === KEEP.length) {
      setTimeout(() => ui.caption('All seven. Now — home, before the streetlights!', 5), 6800);
      flourish.spawn([heroPos.x, 3.5, heroPos.z], { count: 24, speed: 3.2, scale: 1.1 });
      if (!G.late) porchLit = G.t;
    }
  }
  function updateKeepsakes(t, dt) {
    for (const k of KEEP) {
      if (!k.found) {
        // idle: a slow turn and a rock, so a found-able piece reads as alive (paper-ui section 2)
        k.h.group.rotation.y = k.yaw0 + Math.sin(t * 0.8 + k.x) * 0.42;
        k.h.sway = Math.sin(t * 1.7 + k.z) * 0.13;
        k.h.group.position.y = k.home.y + Math.max(0, Math.sin(t * 2.1 + k.x)) * 0.06 * (k.id === 'kite' ? 2.2 : 1.2);
        if (G.state === 'play' && G.moved && k.h.p > 0.9 && Math.hypot(heroPos.x - k.x, heroPos.z - k.z) < (k.radius || 2.3)) collect(k);
        continue;
      }
      if (!k.anim) continue;
      const a = k.anim; a.t += dt / 0.7; const u = Math.min(1, a.t);
      hp.set(wp.x, 1.6, wp.z);
      const hop = u < 0.3 ? Math.sin(u / 0.3 * Math.PI) * 1.2 : 0, e = smooth(0.3, 1, u);
      k.h.group.position.set(a.from.x + (hp.x - a.from.x) * e, a.from.y + (hp.y - a.from.y) * e + hop + Math.sin(e * Math.PI) * 2.5, a.from.z + (hp.z - a.from.z) * e);
      k.h.group.rotation.y = a.yaw + u * u * 2.5 * Math.PI * 2;
      const sc = 1 - smooth(0.75, 1, u); k.h.group.scale.setScalar(Math.max(0.001, sc));
      if (u < 0.05) k.h.group.traverse((o) => o.userData.setGlow?.(0.4));
      if (u >= 1) { k.anim = null; k.h.group.visible = false; const c = cargo[KEEP.indexOf(k)]; c.group.visible = true; c.set(1, 0.05); }
    }
    for (const c of cargo) c.update(dt);
  }
  function updateWagon(dt) {
    if (!wagonReady) { if (hero.p > 0.97 && wagonH.p > 0.97) wagonReady = true; else return; }
    kid.userData.hand.getWorldPosition(hw);
    const dx = hw.x - wp.x, dz = hw.z - wp.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d;
    const dy = hw.y - 0.62, horiz = Math.sqrt(Math.max(0.05, reach * reach - dy * dy)), D = LH + horiz;
    const nx = hw.x - ux * D, nz = hw.z - uz * D, moved = Math.hypot(nx - wp.x, nz - wp.z);
    const fwd = (nx - wp.x) * ux + (nz - wp.z) * uz;
    wp.x = nx; wp.z = nz; wagonH.group.rotation.y = Math.atan2(ux, uz);
    wagon.roll(fwd >= 0 ? moved : -moved);
    wagon.handle.lookAt(hw);
    for (const c of cargo) c.group.rotation.y = -wagonH.group.rotation.y + 0.15;   // the keepsakes face you
  }
  H.onStep((t, dt) => {
    if (G.state === 'play') {
      G.since += dt;
      if (!G.moved && (Math.hypot(heroPos.x - HERO_AT[0], heroPos.z - HERO_AT[1]) > 0.6)) G.moved = true;
      if (G.moved || G.since > 8) G.t += dt;
    }
    const f = G.t / GAME_LEN;
    evening(f);
    updateKeepsakes(t, dt);
    updateWagon(dt);
    // the sprinkler: a tick of droplets; run through it for a splash
    if (sprinklerAt) {
      G.sprinkT -= dt;
      if (G.sprinkT <= 0) { G.sprinkT = 0.16; const a = t * 2.4; splash.spawn([sprinklerAt[0] + Math.cos(a) * 0.4, 0.6, sprinklerAt[1] + Math.sin(a) * 0.4], { count: 3, speed: 2.6, scale: 1 }); }
      if (G.state === 'play' && Math.hypot(heroPos.x - sprinklerAt[0], heroPos.z - sprinklerAt[1]) < 2.6 && !G.splashed) { G.splashed = true; splash.spawn([heroPos.x, 3.4, heroPos.z], { count: 26, speed: 2.4, scale: 1.2 }); ui.caption('Brr! Right through the sprinkler.', 3); }
    }
    // the ice-cream truck plays its tune when you come near
    if (G.state === 'play' && Math.hypot(heroPos.x - truck.x, heroPos.z - truck.z) < 10 && t - G.truckT > 14) { G.truckT = t; sound.truckTune(); }
    // home: the porch ends the evening once every keepsake is found or every streetlight is on
    if (G.state === 'play' && G.moved && Math.hypot(heroPos.x - porch.x, heroPos.z - porch.z) < 2.8) {
      if (G.found === KEEP.length || G.late) { G.state = 'end'; G.homeAt = f; release(); endGame(); }
      else if (t - G.porchT > 7) { G.porchT = t; const left = KEEP.length - G.found; ui.caption(`Not yet — ${left} keepsake${left > 1 ? 's are' : ' is'} still out there.`, 3.5); }
    }
  });
  H.onRestart(() => {
    G.t = 0; G.since = 0; G.found = 0; G.lit = 0; G.late = false; G.moved = false; G.splashed = false; G.homeAt = null; porchLit = null; wagonReady = false;
    for (const L of lamps) { L.caught = false; L.level = 0; }
    for (const k of KEEP) { k.found = false; k.anim = null; k.h.group.visible = true; k.h.group.scale.setScalar(1); k.h.group.position.copy(k.home); }
    for (const c of cargo) { c.reset(0); c.group.visible = false; }
    wp.set(W0[0], wp.y, W0[1]); wagonH.group.rotation.y = heroYaw; wagon.reset();
  });
  function endGame() {
    const f = G.homeAt;
    const n = G.found, all = n === KEEP.length, late = G.late;
    const line = all && !late ? 'All seven, and home before the streetlights. The perfect last day of summer.'
      : all ? 'Home after dark, every keepsake in the wagon. Grounded… worth it.'
        : late ? `Home after the streetlights, with ${n} of 7. Tomorrow is school.`
          : `Home with ${n} of 7. Some things stay lost. That’s summer.`;
    sound.arrive();
    ui.clearCaptions(); document.getElementById('hint')?.classList.remove('on');
    setTimeout(() => ui.showEnd({ keepsakes: KEEP.map((k) => ({ id: k.id, name: k.name, line: k.line, found: k.found, canvas: k.canvas })), time: clock(Math.min(1.3, f)), line, all, late }), 1400);
  }
  // keepsake pictures for the scrapbook (the same prints, on paper)
  for (const k of KEEP) k.canvas = P2.printCard(k.pts, { pxPerUnit: 90, paint: k.paint, seed: 5 }).canvas;

  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
  const release = () => { window.__papercraft.steer(null); for (const code of MOVE) dispatchEvent(new KeyboardEvent('keyup', { code })); };
  const begin = () => {
    G.state = 'play'; G.since = 0;
    document.body.classList.add('playing');
    H.setOpen(true);
    sound.start();
    setTimeout(() => ui.caption('Wednesday, August 31st, 1994. The last evening of summer.', 5), 1200);
    setTimeout(() => ui.caption('Seven keepsakes are out there. Bring them home before the streetlights come on.', 6.5), 6800);
  };
  const again = () => {
    ui.clearCaptions();
    window.__papercraft.restart();
    begin();
  };
  // the list: a small card that slides up (the game holds while it is open: no walking, no pickups, the light waits)
  const list = (open) => {
    if (open && G.state !== 'play') return;
    if (!open && G.state !== 'list') return;
    if (open) { release(); G.state = 'list'; ui.setList(KEEP.map((k) => ({ name: k.name, where: k.where, found: k.found }))); }
    else G.state = 'play';
    ui.toggleList(open);
  };
  document.getElementById('list-btn')?.addEventListener('click', (e) => { e.stopPropagation(); list(G.state === 'play'); });
  // touch and mouse: drag anywhere to walk, the way you drag (the keys still work)
  let drag = null;
  addEventListener('pointerdown', (e) => {
    if (e.target.closest?.('.sheet,.btn')) return;
    if (G.state === 'list') { list(false); return; }
    if (G.state !== 'play') return;
    drag = { x: e.clientX, y: e.clientY, id: e.pointerId }; sound.unlock();
  }, true);
  addEventListener('pointermove', (e) => {
    document.body.classList.remove('keys');
    if (!drag || e.pointerId !== drag.id) return;
    e.stopImmediatePropagation();   // the harness's look-around drag stays still while you walk
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (G.state === 'play' && Math.hypot(dx, dy) > 14) window.__papercraft.steer(dx, dy); else window.__papercraft.steer(null);
  }, true);
  addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) { window.__papercraft.steer(null); drag = null; } }, true);
  addEventListener('pointercancel', () => { if (drag) { window.__papercraft.steer(null); drag = null; } }, true);
  addEventListener('blur', () => { if (drag) { window.__papercraft.steer(null); drag = null; } });
  // keys: nothing moves until the street has unfolded, nor under a sheet
  addEventListener('keydown', (e) => {
    if (MOVE.includes(e.code)) { document.body.classList.add('keys'); if (G.state !== 'play') { e.stopImmediatePropagation(); return; } }
    if (e.code === 'KeyM') sound.toggle();
    if (e.code === 'KeyL' || e.code === 'Tab') { e.preventDefault(); list(G.state === 'play'); }
    if (e.code === 'Escape') list(false);
    if (e.code === 'KeyR' && G.state === 'end') { ui.hideEnd(); again(); }
  }, true);
  window.__game = { ...window.__game, G, lamps, kid, wagon, wagonH, home, porch, begin, again, collect: (id) => collect(KEEP.find((k) => k.id === id)), sound, endGame };
  progress(1, 'ready');
  return { begin, again, G, H };
}
