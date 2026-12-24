/* The hill over the village (docs/world.md, «Ο λόφος»): where one wakes up. A flat top with tall grass, a pine with a stone bench round it and a small
   white chapel; in the west the way down to the platform of the village. The hillside is too steep to walk straight down, twelve metres in eleven, so it
   is built as such hillsides are: four ramps of paved stone, one under the other, each held by a wall of dry stone with a whitewashed top, and one walks
   down them to and fro, never steeper than one in four. A lens that stands behind the walker stands on the same ramp, so he is always seen whole. Whoever
   jumps a wall lands on the ramp below. Nobody gets up a wall. Nothing stands there for the camera: everything behind it is the real country
   (land/country.js). x east, z south, y up, in the metres of the coast.

     ground(x, z)      how high the hill is there, exactly as it is drawn, or undefined where it is not: world.ground of the coast (physics.js)
     PATH              [x, y, z] of the corners of the way, from the door of the chapel down to the platform. slopeWalk: { x, z } for whoever walks it,
                       from the top, with the steps into the square
     PINE CHAPEL STONE WAKE BENCH     where things stand. WAKE: { x, z, y, yaw } where he lies, BENCH: where grandma sits, seat: how high
     LYING             { from, at }: what he sees with his cheek in the grass, for a still picture
     inShade(x, z)     under the pine and behind the chapel
     createHill({ b, slim, put, solids, mat, at, T, game }) → { grass, tick(time) }     puts it all into the still picture of room.js. grass: a mesh for the scene */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { dice, sheet, texture } from '../../../engine/paint.js';
import { circle, turned } from '../../../engine/physics.js';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { card, part } from '../../../world/kit.js';
import { LANDMARKS, SHAPES, heightAt } from '../land/country.js';
import { C } from './look.js';

const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
const TOP = 17, FOOT = 5, EDGE = 79.9, LOW = 69, HALF = 10.9, GRADE = .235, NORTH = -8.5, SOUTH = 8.5, HEAD = -2, CUT = -.4, TURN = 9.6;
/* The four ramps from the top down, [x0, x1] of each, with a wall .3 thick between two of them. A goes down to the north from HEAD, B back to the south,
   C to the north again, and D to the south until it is down at END. Beyond NORTH and SOUTH they are level: there one turns. A begins in a notch of the
   top, between HEAD and CUT. South of CUT there is no A: the top ends in one high wall, and B is twice as wide below it, a terrace with two olives. So
   nothing built stands between the place where he wakes and the village. */
const RAMP = { A: [77.1, 79.6], B: [74.3, 76.8], C: [71.5, 74], D: [68.7, 71.2] }, [A, B, Cx, D] = Object.values(RAMP).map(([a, b]) => (a + b) / 2);
const YA = TOP + GRADE * (NORTH - HEAD), YB = YA - GRADE * (SOUTH - NORTH), YC = YB - GRADE * (SOUTH - NORTH), END = NORTH + (YC - FOOT) / GRADE;
const LEVEL = {
  A: z => z >= CUT + .3 ? LEVEL.B(z) : z >= HEAD ? TOP : z <= NORTH ? YA : TOP + GRADE * (z - HEAD), B: z => z <= NORTH ? YA : z >= SOUTH ? YB : YA - GRADE * (z - NORTH),
  C: z => z >= SOUTH ? YB : z <= NORTH ? YC : YB - GRADE * (SOUTH - z), D: z => z <= NORTH ? YC : z >= END ? FOOT : YC - GRADE * (z - NORTH)
};

export const PINE = { x: 82, z: 4, r: .42 }, CHAPEL = { x: 88, z: -4.4 }, STONE = { x: 67.2, z: -3.2 };
export const PATH = [[CHAPEL.x - 3.7, TOP, CHAPEL.z], [82.6, TOP, -3.3], [80.8, TOP, -1.2], [A, TOP, -1.2], [A, TOP, HEAD], [A, YA, NORTH], [A, YA, -TURN], [B, YA, -TURN], [B, YA, NORTH], [B, YB, SOUTH], [B, YB, TURN], [Cx, YB, TURN], [Cx, YB, SOUTH], [Cx, YC, NORTH], [Cx, YC, -TURN],
  [D, YC, -TURN], [D, YC, NORTH], [D, FOOT, END], [D, FOOT, 4], [67, FOOT, 3.6]];
export const slopeWalk = [[80.8, -1.2], [A, -1.2], [A, -TURN], [B, -TURN], [B, TURN], [Cx, TURN], [Cx, -TURN], [D, -TURN], [D, 4], [66.5, 3.6], [59, 0], [44, 0], [27.4, -1]].map(([x, z]) => ({ x, z }));
export const WAKE = { x: 81.2, z: 1.1, y: TOP, yaw: -Math.PI / 2 }, BENCH = { x: 80.72, z: 4.1, y: TOP, yaw: -Math.PI / 2 - .35, seat: .45 };
export const LYING = { from: { x: 82, y: TOP + .42, z: 1.15 }, at: { x: 40, y: TOP + 1.2, z: -3.6 }, across: 1 };

/* ---------- The ground ---------- */
/** How far a point of the top is from the way that leads from the ramp to the door of the chapel. */
function along(x, z) {
  let d = Infinity;
  for (let i = 0; i < 4; i++) { const [ax, , az] = PATH[i], [bx, , bz] = PATH[i + 1], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)); d = Math.min(d, Math.hypot(x - ax - dx * k, z - az - dz * k)); }
  return d;
}
/** The hillside as it was before anybody built on it: beside the walls and behind the top it goes on into the far hills. */
function wild(x, z) {
  const k = (x - LOW) / (EDGE - LOW), own = FOOT + (TOP - FOOT) * lerp(clamp(k), soft(k), .4), far = heightAt(x, z), beside = clamp((Math.abs(z) - 13) / 9);
  let y = x >= EDGE + 3 ? far : lerp(Math.min(far, own), far, beside);
  if (x < 71 && Math.abs(z) < 11) y = Math.max(y, FOOT);
  return x <= 68 && Math.abs(z) < 11 ? FOOT : y;
}
const made = (x, z) => Math.abs(z) > HALF || x < 68 || x > 96 ? wild(x, z) : x <= 68.4 ? FOOT : x <= RAMP.D[1] ? LEVEL.D(z) : x <= RAMP.C[1] ? LEVEL.C(z) : x <= RAMP.B[1] ? LEVEL.B(z) : x <= RAMP.A[1] ? LEVEL.A(z) : TOP;
/* A line of the grid wherever the ground has an edge: so the picture and the feet have the same hill, and every ramp is two flat pieces. */
const XS = [56, 62, 68, 68.4, ...Object.values(RAMP).reverse().flat(), EDGE, 84, 88, 92, 96, 98, 104], ZS = [-50, -42, -34, -26, -18, -14, -HALF - .3, -HALF, NORTH, HEAD, CUT, CUT + .3, END, SOUTH, HALF, HALF + .3, 14, 18, 26, 34, 42, 50];
const H = XS.map(x => ZS.map(z => made(x, z)));
const skipped = (i, j) => XS[i + 1] <= 68 && ZS[j] >= -18 && ZS[j + 1] <= 18;   /* there the village stands, on its own ground */
const cell = (list, v) => { let i = 0; while (i < list.length - 2 && v >= list[i + 1]) i++; return i; };
export function ground(x, z) {
  if (x < XS[0] || x > XS.at(-1) || z < ZS[0] || z > ZS.at(-1)) return undefined;
  const i = cell(XS, x), j = cell(ZS, z);
  if (skipped(i, j)) return undefined;
  const u = (x - XS[i]) / (XS[i + 1] - XS[i]), v = (z - ZS[j]) / (ZS[j + 1] - ZS[j]), a = H[i][j], b = H[i + 1][j], c = H[i][j + 1], d = H[i + 1][j + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
export const inShade = (x, z) => { const u = (x - PINE.x - 3) / 5.2, v = (z - PINE.z) / 3.4; return u * u + v * v < 1 || x > CHAPEL.x + 2 && x < CHAPEL.x + 6.5 && Math.abs(z - CHAPEL.z) < 2; };

/* ---------- Tall grass ---------- */
/** Two pictures side by side: a tuft gone dry in the sun, and one with poppies. */
function blades() {
  const s = sheet(128, 48), g = s.getContext('2d'), r = dice(77);
  for (let k = 0; k < 2; k++) {
    for (let i = 0; i < 34; i++) {
      const x = 6 + r() * 52, lean = (r() - .5) * 16, h = 18 + r() * 27, shades = ['#6f7a3c', '#8a8f47', '#a9a055', '#c9b568', '#e2cb7c'];
      g.strokeStyle = shades[Math.floor(r() * 5)]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(k * 64 + x, 48); g.quadraticCurveTo(k * 64 + x, 48 - h * .6, k * 64 + Math.max(1, Math.min(63, x + lean)), 48 - h); g.stroke();
      if (r() < .4) { g.fillStyle = '#eed68c'; g.fillRect(Math.round(k * 64 + Math.max(1, Math.min(61, x + lean)) - 1), Math.round(48 - h), 2, 5); }
    }
    if (k) for (const [x, y] of [[14, 13], [33, 7], [49, 17]]) { g.strokeStyle = '#5f7a3c'; g.lineWidth = 1; g.beginPath(); g.moveTo(64 + x, 48); g.lineTo(64 + x, y); g.stroke(); g.fillStyle = '#d8321f'; g.beginPath(); g.ellipse(64 + x, y, 4.4, 3.2, 0, 0, TAU); g.fill(); g.fillStyle = '#ff6a48'; g.fillRect(64 + x - 3, y - 3, 5, 2); g.fillStyle = '#2a1420'; g.fillRect(64 + x - 1, y, 2, 2); }
  }
  /* what is half there would shine at its edges */
  const d = g.getImageData(0, 0, 128, 48); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; g.putImageData(d, 0, 0);
  return texture(s, { repeat: false, mips: false });
}
function meadow() {
  const map = blades(), m = flat(map, { alphaTest: .5, side: THREE.DoubleSide }), time = { value: 0 }, k = batch(), r = dice(5);
  m.name = 'grass';
  m.onBeforeCompile = s => { s.uniforms.wind = time; s.vertexShader = 'uniform float wind;\nvarying float vAway;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvAway = -mvPosition.z;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sway = sin(wind * 1.7 + position.x * .45 + position.z * .3) * .6 + sin(wind * 3.1 + position.x * 1.7) * .25;\ntransformed.x += uv.y * uv.y * (.1 + sway * .13);\ntransformed.z += uv.y * uv.y * sway * .06;');
    /* Right before the lens it goes away in squares, so that nobody looks at the world through one stalk. */
    s.fragmentShader = 'varying float vAway;\n' + s.fragmentShader.replace('void main() {', 'void main() {\nvec2 cell = mod(floor(gl_FragCoord.xy), 2.);\nif (vAway < .75 + .24 * (cell.x + 2. * abs(cell.x - cell.y))) discard;'); };
  m.customProgramCacheKey = () => 'meadow';
  const tuft = (x, z, size, poppies) => {
    const y = TOP - .04, a = r() * Math.PI, u = poppies ? .5 : 0, w = .62 * size, h = .74 * size * (.8 + r() * .4), warm = inShade(x, z) ? '#8f8a86' : ['#fff3d6', '#ffe6c0', '#f6e2c8'][Math.floor(r() * 3)];
    for (const t of [a, a + 1.5]) { const c = Math.cos(t) * w, s = Math.sin(t) * w; k.add(card([x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], [u + .005, .01, u + .495, .99]), m, { tint: warm, lit: false }); }
  };
  /* It grows on the top only, and not where feet go: on the way to the chapel and before its door, round the pine, where grandma sits, where he lay. */
  const top = (x, z) => x > EDGE + (z < HEAD + .6 ? 1.9 : .9);   /* and not at the edge over the first ramp: whoever walks it is seen from up here */
  const bare = (x, z) => along(x, z) < 1.25 || Math.hypot(x - PINE.x, z - PINE.z) < 1.9 || Math.abs(x - CHAPEL.x) < 3.4 && Math.abs(z - CHAPEL.z) < 2.6 || x > CHAPEL.x - 5.4 && x < CHAPEL.x && Math.abs(z - CHAPEL.z) < 2.1 || Math.hypot(x - WAKE.x, (z - WAKE.z) * 1.4) < .95 || x > 78 && x < 81.4 && Math.abs(z - lerp(1.1, .75, (81.4 - x) / 3)) < .5 || Math.hypot(x - BENCH.x, z - BENCH.z) < 1;
  /* It grows in patches, and most of it at the edge that looks to the sea. */
  for (let n = 0; n < 290; n++) {
    const x = 80.4 + r() * 14.6, z = -10.2 + r() * 20.4, thick = .5 + .5 * Math.sin(x * .8 + 1) * Math.sin(z * .7);
    if (!top(x, z) || bare(x, z) || r() > (x < 82 ? .3 + thick * .3 : .22 + thick * .55)) continue;
    tuft(x, z, .75 + r() * .55, r() < .16);
  }
  /* Where he lies: a few stalks right before his eyes. */
  for (const [x, z, size, p] of [[80.3, -.1, .8, 1], [79.9, .55, .62, 0], [80.1, 2.05, .85, 0], [79.5, 1.5, .55, 0], [79.4, 2.6, .8, 1], [79.2, -.7, .7, 0], [80.6, 2.75, .7, 0]]) tuft(x, z, size, p);
  const g = k.build(); g.name = 'meadow';
  return { grass: g, tick(t) { time.value = t; } };
}

/* ---------- Everything on it ---------- */
const BASKET = Math.PI - .62, GRASS = '#a9a458', PAVED = '#f4e2d0', STONES = '#d8b8a4', LIME = '#fff8ee';
export function createHill({ b, slim, put, solids, mat, at: pics, T, game }) {
  const hide = { cam: false }, r = dice(31), soil = flat(texture((() => {
    /* short dry grass: a few pale strokes on one colour, and nothing dark */
    const s = sheet(64, 64), g = s.getContext('2d'), q = dice(3); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 170; i++) { g.fillStyle = ['#f1ecd8', '#e6dfc6', '#f6f1df'][Math.floor(q() * 3)]; g.fillRect(Math.floor(q() * 64), Math.floor(q() * 64), 1, 2 + Math.floor(q() * 3)); }
    return s;
  })()));
  soil.name = 'hill';
  /* One green for all of it and one pale stone for the way: the ground is as the grid has it, two flat pieces for every field. What is under a wall is not drawn. */
  const within = j => ZS[j] >= -HALF && ZS[j + 1] <= HALF;
  for (let i = 0; i + 1 < XS.length; i++) for (let j = 0; j + 1 < ZS.length; j++) {
    if (skipped(i, j)) continue;
    const high = [H[i][j], H[i + 1][j], H[i][j + 1], H[i + 1][j + 1]], steep = Math.max(...high) - Math.min(...high) > .02, thin = XS[i + 1] - XS[i] < .4 || ZS[j + 1] - ZS[j] < .4;
    if (steep && thin && XS[i] >= 68.4 && XS[i + 1] <= 96 || XS[i] === 68 && within(j)) continue;   /* and the strip at the foot is the platform's own */
    const x = (XS[i] + XS[i + 1]) / 2, z = (ZS[j] + ZS[j + 1]) / 2, way = within(j) && x > 68.4 && x < EDGE && !(x > RAMP.B[1] && z > CUT), [m, tint, size] = way ? [mat.cobble, PAVED, 3.2] : [soil, GRASS, 2.4];
    const p = (a, c) => [XS[a], H[a][c], ZS[c], XS[a] / size, -ZS[c] / size];
    b.add(shape(t => { t(p(i, j), p(i, j + 1), p(i + 1, j)); t(p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)); }, { flat: true }), m, { tint });
  }
  /** Something flat that lies on the level top: a fan of points [x, z]. */
  const lies = (points, m, tint, size, up = .012) => b.add(shape(t => { for (let i = 1; i + 1 < points.length; i++) { const [a, c, d] = [points[0], points[i], points[i + 1]], face = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]) > 0; t(...(face ? [a, c, d] : [a, d, c]).map(([x, z]) => [x, TOP + up, z, x / size, -z / size])); } }, { flat: true }), m, { tint });
  /* The way goes on over the top to the door of the chapel, 1.5 m wide. */
  { const way = [...PATH.slice(0, 3).map(([x, , z]) => [x, z]), [EDGE, -1.2]], out = way.map((p, i) => { const a = way[i - 1] ?? p, c = way[i + 1] ?? p, d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / d * .75, -(c[0] - a[0]) / d * .75]; });
    for (let i = 0; i + 1 < way.length; i++) lies([[way[i][0] + out[i][0], way[i][1] + out[i][1]], [way[i + 1][0] + out[i + 1][0], way[i + 1][1] + out[i + 1][1]], [way[i + 1][0] - out[i + 1][0], way[i + 1][1] - out[i + 1][1]], [way[i][0] - out[i][0], way[i][1] - out[i][1]]], mat.cobble, PAVED, 3.2); }
  /* The shade of the pine and of the chapel, on the grass. */
  lies(Array.from({ length: 14 }, (_, i) => [PINE.x + 3 + Math.cos(-i / 14 * TAU) * 5.2, PINE.z + Math.sin(-i / 14 * TAU) * 3.4]), soil, shaded(GRASS), 2.4, .008);
  lies([[CHAPEL.x + 2, CHAPEL.z + 2], [CHAPEL.x + 6.5, CHAPEL.z + 2], [CHAPEL.x + 6.5, CHAPEL.z - 2], [CHAPEL.x + 2, CHAPEL.z - 2]], soil, shaded(GRASS), 2.4, .008);

  /** A wall of dry stone along points [x, z]: it stands on the lower ground beside it and rises `over` above the higher. cap: its top is whitewashed.
      keep: nobody gets over it, however he jumps. */
  const drywall = (points, { over = 1, thick = .42, tint = STONES, keep = 0, cap = false } = {}) => {
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, az] = points[i], [bx, bz] = points[i + 1], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len * thick / 2, nz = (bx - ax) / len * thick / 2;
      const top = (x, z) => Math.max(ground(x + nx, z + nz) ?? 0, ground(x - nx, z - nz) ?? 0) + over, low = (x, z) => Math.min(ground(x + nx, z + nz) ?? 0, ground(x - nx, z - nz) ?? 0) - .3, u = len / 1.6;
      const [a0, a1, b0, b1] = [low(ax, az), top(ax, az), low(bx, bz), top(bx, bz)], v = y => y / 1.6, u0 = (ax + az) / 1.6;
      b.add(shape(t => {
        for (const s of [1, -1]) { const P = [ax + nx * s, az + nz * s], Q = [bx + nx * s, bz + nz * s], q = [[P[0], a0, P[1], u0, v(a0)], [Q[0], b0, Q[1], u0 + u, v(b0)], [Q[0], b1, Q[1], u0 + u, v(b1)], [P[0], a1, P[1], u0, v(a1)]]; if (s > 0) { t(q[0], q[1], q[2]); t(q[0], q[2], q[3]); } else { t(q[1], q[0], q[3]); t(q[1], q[3], q[2]); } }
        if (!cap) { const q = [[ax + nx, a1, az + nz, u0, 0], [bx + nx, b1, bz + nz, u0 + u, 0], [bx - nx, b1, bz - nz, u0 + u, .26], [ax - nx, a1, az - nz, u0, .26]]; t(q[0], q[1], q[2]); t(q[0], q[2], q[3]); }
        for (const [x, z, lo, hi, s] of [...i ? [] : [[ax, az, a0, a1, 1]], ...i + 2 < points.length ? [] : [[bx, bz, b0, b1, -1]]]) { const e = [[x - nx * s, lo, z - nz * s, 0, v(lo)], [x + nx * s, lo, z + nz * s, .26, v(lo)], [x + nx * s, hi, z + nz * s, .26, v(hi)], [x - nx * s, hi, z - nz * s, 0, v(hi)]]; t(e[0], e[1], e[2]); t(e[0], e[2], e[3]); }
      }, { flat: true }), mat.flag, { tint, line: true });
      /* a row of flat stones under whitewash, a hand wider than the wall */
      if (cap) { const w = 1 + .16 / thick, q = [[ax + nx * w, a1, az + nz * w], [bx + nx * w, b1, bz + nz * w], [bx - nx * w, b1, bz - nz * w], [ax - nx * w, a1, az - nz * w]], lift = ([x, y, z]) => [x, y + .09, z, 0, 0], f = q.map(lift);
        b.add(shape(t => { t(f[0], f[1], f[2]); t(f[0], f[2], f[3]); t([...q[0], 0, 0], [...q[2], 0, 0], [...q[1], 0, 0]); t([...q[0], 0, 0], [...q[3], 0, 0], [...q[2], 0, 0]); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (k % 2 && (k === 1 ? i + 2 < points.length : i)) continue; t([...q[k], 0, 0], [...q[m], 0, 0], f[m]); t([...q[k], 0, 0], f[m], f[k]); } }, { flat: true }), mat.plain, { tint: LIME, line: true }); }
      solids.push(turned((ax + bx) / 2, (az + bz) / 2, len + .06, thick, -Math.atan2(bz - az, bx - ax), Math.min(a0, b0), Math.max(a1, b1) + keep, hide));
    }
  };
  const line = (x0, z0, x1, z1, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), lerp(z0, z1, i / n)]);
  /* The walls that hold the ramps: each from where two ramps are level with each other to the far end. Their points are where the ground has its edges. */
  const held = (x, zs, over = .36) => drywall(zs.map(z => [x + .15, z]), { over, cap: over > .2 });
  held(RAMP.D[0] - .3, [-HALF, NORTH, -4.2, END]); held(RAMP.D[1], [NORTH, -4.2, END, SOUTH, HALF]); held(RAMP.C[1], [-HALF, NORTH, -2.8, 2.9, SOUTH]); held(RAMP.B[1], [NORTH, -5.2, HEAD]);
  /* Round the notch and along the edge of the top only a kerb, a hand high: from up there one looks over it at the village. */
  held(RAMP.B[1], [HEAD, CUT + .3], .12); held(RAMP.A[1], [-HALF, NORTH, HEAD], .12); held(RAMP.A[1], [CUT, 4.5, SOUTH, HALF], .12); drywall([[RAMP.B[1], CUT + .15], [EDGE, CUT + .15]], { over: .12 });
  /* Round the top and down both sides: nobody falls off the back of the hill. */
  const side = [68.4, ...Object.values(RAMP).reverse().flat(), EDGE, 85, 90, 96.2];
  for (const s of [-1, 1]) drywall(side.map(x => [x, s * (HALF + .15)]), { keep: 1.2 });
  drywall(line(95.5, -10.9, 95.5, 10.9, 7), { keep: 1.2 });
  drywall([[68.35, 6.3], [68.35, 10.9]], { over: 1, keep: 1 });
  /* Prickly pears on the walls. */
  const pear = (x, z, s) => { const y = ground(x, z) + .5; for (const [dx, dy, dz, w, h, t] of [[0, 0, 0, .5, .8, .3], [.35, .55, .1, .36, .6, 1.3], [-.3, .6, -.1, .38, .62, -.7], [.1, 1.05, .1, .3, .48, .2]]) b.add(loft([[0, w * .3, .07], [h * .45, w * .5, .1], [h, w * .2, .05]], 5), mat.plain, { at: pose(x + dx * s, y + dy * s - .2, z + dz * s, t, s), tint: dy > .5 ? '#7f9a5c' : '#6c8a55', line: true }); };
  for (const [x, z, s] of [[72.9, -11.7, 1.1], [84, -11.7, 1], [90.5, -11.6, 1.3], [78.4, 11.7, 1.2], [89, 11.6, 1]]) pear(x, z, s);

  /* The pine: old, bent a little to the east by the wind from the sea, wide and flat on top. */
  const P = PINE, py = TOP;
  b.add(loft([[0, .52], [.5, .38], [2.6, .3, .3, .25, 0], [4.6, .24, .24, .75, .1], [6, .16, .16, 1.1, .1]], 7), mat.plain, { at: pose(P.x, py - .1, P.z), tint: C.bark, line: true });
  for (const [a, y0, len] of [[.4, 3.6, 2.6], [2.5, 4.2, 2.2], [4.4, 4, 2.7]]) b.add(loft([[0, .15], [len, .07, .07, 0, 0]], 5), mat.plain, { at: pose(P.x + .5, py + y0, P.z, a, 1, 1.05), tint: C.bark });
  for (const [x, y, z, r0, h, t] of [[.9, 5.3, .1, 3.5, 1.7, 0], [-1.6, 4.9, 1.7, 2.1, 1.2, 1], [3.2, 5, -1.7, 2.2, 1.25, 2], [2.3, 5.1, 2.1, 2, 1.15, 3], [-1, 5.2, -2.1, 1.9, 1.2, 1]])
    b.add(loft([[0, r0 * .62], [h * .22, r0], [h * .6, r0 * .86], [h, r0 * .34]], 8), mat.plain, { at: pose(P.x + x, py + y, P.z + z, t), tint: ['#5f8a52', '#6b9458', '#547f4c'][t % 3], line: true });
  solids.push(circle(P.x, P.z, .5, py, py + 4.4), circle(P.x + .8, P.z, 3.6, py + 4.9, py + 7, { veil: true }));
  /* The bench round it, ten flat stones on a low wall. It leaves grandma her place: she is solid there herself. */
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * TAU, x = P.x + Math.cos(a) * 1.25, z = P.z + Math.sin(a) * 1.25;
    b.add(block(-.41, .41, -.3, .36, -.22, .22, { size: 1.6 }), mat.flag, { at: pose(x, py, z, -a + Math.PI / 2), tint: '#e2c6b0' }); b.add(block(-.45, .45, .36, .46, -.3, .3, { size: 1.6 }), mat.flag, { at: pose(x, py, z, -a + Math.PI / 2), tint: i % 2 ? '#fff0de' : '#f6e2cf', line: true });
    if (Math.hypot(x - BENCH.x, z - BENCH.z) > .5) solids.push(turned(x, z, .86, .56, -a + Math.PI / 2, py - .3, py + .45, hide));
  }
  /* Needles and cones lie under it. */
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 1.9 + r() * 2.4, x = P.x + 1 + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (Math.abs(z - WAKE.z) < 1 && x < WAKE.x + 1) continue; b.add(loft([[0, .05], [.06, .08], [.15, .02]], 5), mat.plain, { at: pose(x, TOP, z, a), tint: '#8a5a3a' }); }

  /* The chapel, the shape that all the country sees, with what one sees only from near: a door as high as a man, in a frame of stone, on the ground
     behind one step, a small cross over it, the bell in the gable and the oil lamp in its niche. F: its front wall. The gable with the bell is that
     same wall, higher in the middle. */
  const K = CHAPEL, ky = TOP, F = -2.6;
  for (const p of SHAPES.chapel()) b.add(p.s, mat.plain, { at: pose(K.x, ky, K.z), tint: p.tint, line: true });
  const thing = (x0, x1, y0, y1, z0, z1, tint, line = false) => b.add(block(x0, x1, y0, y1, z0, z1, { size: 0 }), mat.plain, { at: pose(K.x, ky, K.z), tint, line });
  thing(F - 1.1, F, -.3, .13, -1.25, 1.25, '#f0dccb', true); solids.push(turned(K.x + F - .55, K.z, 1.1, 2.5, 0, ky - .3, ky + .13, hide));
  /* the leaf of the door alone, without the edge of its picture: the frame of stone is its edge */
  { const [u0, v0, u1, v1] = part(pics.door, 3 / 24, 4 / 44, 21 / 24, 42 / 44), x = F - .1, y0 = .13, y1 = 2.25, w = .52;
    b.add(shape(t => { t([x, y0, -w, u0, v0], [x, y0, w, u1, v0], [x, y1, w, u1, v1]); t([x, y0, -w, u0, v0], [x, y1, w, u1, v1], [x, y1, -w, u0, v1]); }, { flat: true }), mat.sheet, { at: pose(K.x, ky, K.z) });
    for (const s of [-1, 1]) thing(F - .2, F, y0, y1, s < 0 ? -w - .16 : w, s < 0 ? -w : w + .16, '#c3cfe6', true); thing(F - .22, F, y1, y1 + .18, -w - .24, w + .24, '#c3cfe6', true);
    thing(F - .12, F, y1 + .36, y1 + .8, -.04, .04, C.blue); thing(F - .12, F, y1 + .58, y1 + .66, -.17, .17, C.blue); }
  thing(F - .1, F, 1.25, 1.75, .92, 1.12, '#4b3a4c'); thing(F - .12, F, 1.3, 1.42, .97, 1.07, C.glow); thing(F - .11, F, 3.42, 4.08, -.34, .34, '#7a4a5c');
  b.add(loft([[0, .2], [.12, .17], [.34, .08], [.4, .03]], 7), mat.plain, { at: pose(K.x + F - .12, ky + 3.5, K.z), tint: C.bronze, line: true });
  solids.push(turned(K.x, K.z, 5.4, 3.9, 0, ky - 1, ky + 4.6));
  put(T.pot(), K.x + F - .4, ky, K.z + 1.6); put(T.pot('#ffd772'), K.x + F - .35, ky, K.z - 1.62, 0, .85); put(T.bench(1.7), K.x + .4, ky, K.z + 2.35); solids.push(turned(K.x + .4, K.z + 2.35, 1.7, .5, 0, ky, ky + .47, hide));

  /* Two olives on the terrace under the top, and dark trees behind the wall in the east. */
  for (const [x, z, size, lean] of [[78.5, 3.4, 1, .25], [78.2, 8, 1.1, -.2]]) { const y = ground(x, z) - .1; put(T.tree('olive', size, lean), x, y, z, x); solids.push(circle(x, z, .24, y, y + 1.6, hide)); }
  for (const [x, z, s] of [[98.2, -8, 1], [99, -2.6, 1.25], [98, 3, 1.05], [99.4, 8, 1.2], [92, 14.5, 1.1], [84, -15, 1.2], [96, -14.5, 1]]) { const y = ground(x, z) ?? heightAt(x, z); b.add(loft([[0, .22], [1.2, .18]], 5), mat.plain, { at: pose(x, y - .2, z), tint: C.bark }); b.add(loft([[.8, .9 * s], [1.6, 1.25 * s], [4.6 * s, .55 * s], [6.4 * s, .06]], 7), mat.plain, { at: pose(x, y, z, x), tint: x % 2 > 1 ? '#5c7f50' : '#547548', line: true }); }

  /* The stone with the names: the first of those that stand wherever a way divides. */
  const S = STONE, face = .62, far = id => Math.round(Math.hypot(LANDMARKS[id].x - S.x, LANDMARKS[id].z - S.z) / 10) * 10;
  b.add(loft([[0, .44, .19], [1.02, .4, .16], [1.2, .26, .12]], 8), mat.plain, { at: pose(S.x, FOOT, S.z, face), tint: '#fff3e8', line: true });
  solids.push(circle(S.x, S.z, .36, FOOT, FOOT + 1.2, hide));
  /* Which way each lies for whoever reads it: [to the right, ahead]. */
  const way = id => { const x = LANDMARKS[id].x - S.x, z = LANDMARKS[id].z - S.z, d = Math.hypot(x, z), v = [-Math.sin(face), -Math.cos(face)]; return [(x * -v[1] + z * v[0]) / d, (x * v[0] + z * v[1]) / d]; };
  const ink = '#2f5fa8', ROWS = [['ΧΩΡΙΟ', 'village'], ['ΦΑΡΟΣ', 'lighthouse'], ['ΚΑΜΠΟΣ', 'station'], ['ΒΟΥΝΟ', 'quarry'], ['ΠΥΡΓΟΣ', 'tower']];
  b.add(block(-.4, .4, .16, 1.06, 0, .175, { size: 0 }), mat.plain, { at: pose(S.x, FOOT, S.z, face), tint: '#fff8ee' });
  game.writing({ at: { x: S.x + Math.sin(face) * .18, y: FOOT + .61, z: S.z + Math.cos(face) * .18 }, face, w: .8, h: .9, draw(pen) {
    pen.text('ΝΑΙΟΧΙ', .4, .1, { size: .17, ink });
    ROWS.forEach(([name, id], i) => { const y = .29 + i * .135; pen.text(name, .2, y, { size: .118, ink, align: 'left' }); const w = way(id), dx = w[0] * .055, dy = -w[1] * .055; pen.arrow([[.1 - dx, y - dy], [.1 + dx, y + dy]], { line: .016, tip: .05, ink }); pen.text(String(far(id)), .75, y, { size: .118, ink, align: 'right' }); });
  } });
  /* Her basket stands on the bench beside her for as long as she sits there. */
  const wicker = batch(), at = (dx, dy, dz, a = 0) => pose(P.x + Math.cos(BASKET) * 1.25 + dx, py + .46 + dy, P.z + Math.sin(BASKET) * 1.25 + dz, a);
  wicker.add(loft([[0, .13], [.15, .18], [.19, .19]], 7), mat.plain, { at: at(0, 0, 0), tint: '#c08a48', line: true });
  for (const [dx, dz, tint] of [[-.06, .04, '#e0a82e'], [.07, -.03, '#4a78b8'], [.01, -.09, '#8d57b4']]) wicker.add(loft([[-.07, .035], [0, .085], [.07, .035]], 6), mat.plain, { at: at(dx, .2, dz, dx * 9), tint });
  const basket = wicker.build(); basket.name = 'basket'; basket.visible = false;
  return { ...meadow(), basket };
}
const shaded = hex => '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * [.6, .58, .72][k]).toString(16).padStart(2, '0')).join('');
