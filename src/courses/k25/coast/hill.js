/* The hill over the village (docs/world.md, «Ο λόφος»): where one wakes up. A flat top with tall grass, a pine with a stone bench round it and a small
   white chapel; in the west the way down to the platform of the village. The hillside is too steep to walk straight down, twelve metres in eleven, so it
   is built as such hillsides are: four ramps of paved stone, one under the other, each held by a wall of dry stone with a whitewashed top, and one walks
   down them to and fro, never steeper than one in four. A lens that stands behind the walker stands on the same ramp, and at the bends it comes near and stays
   inside the walls, so he is always seen, whole or from the waist up. Whoever jumps a wall lands on the ramp below. Nobody gets up a wall. Nothing stands
   there for the camera: everything behind it is the real country (land/country.js). x east, z south, y up, in the metres of the coast.

     ground(x, z)      how high the hill is there, exactly as it is drawn, or undefined where it is not: world.ground of the coast (physics.js)
     PATH              [x, y, z] of the corners of the way, from the door of the chapel down to the platform. slopeWalk: { x, z } for whoever walks it,
                       from the top, with the steps into the square
     PINE CHAPEL STONE WAKE BENCH     where things stand. WAKE: { x, z, y, yaw } where he lies, BENCH: where grandma sits, seat: how high
     SCOPE             the telescope, at the edge of the top beside the way down, where everybody comes past who goes to the village. It is not in the first
                       picture, however wide the window is, and not before the tower for whoever stands with grandma
     LYING             { from, at }: what he sees with his cheek in the grass, for a still picture
     inShade(x, z)     under the pine and behind the chapel      narrow(x, z)     where the lens has to come near
     createHill({ b, thinly, put, thing, solids, mat, at, T, game, town }) → { grass, trees, basket, seat, scope, tick(time), near(who) }     puts it all into the still picture of
                       room.js. grass, trees (a list), basket: for the scene. seat: what is solid of grandma's place on the bench while she is not there. near: leaves out what is too
                       small to be seen from where he is */
import { steps } from '../../../engine/steps.js';
import { pixel } from '../../../engine/ink.js';
import * as THREE from 'three';
import { batch, lean } from '../../../engine/batch.js';
import { dice, sheet, texture } from '../../../engine/paint.js';
import { circle, turned } from '../../../engine/physics.js';
import { against, block, crease, loft, mitre, placed, pose, seamless, shape } from '../../../engine/shapes.js';
import { card, part } from '../../../world/kit.js';
import { gardener, lump } from '../../../world/trees.js';
import { LANDMARKS, heightAt } from '../land/country.js';
import { C, bake } from './look.js';

const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
const TOP = 17, FOOT = 5, EDGE = 79.9, LOW = 69, HALF = 10.9, GRADE = .235, NORTH = -8.5, SOUTH = 8.5, HEAD = -2, CUT = -.4, TURN = 9.6;
/* The four ramps from the top down, [x0, x1] of each, with a wall .3 thick between two of them. A goes down to the north from HEAD, B back to the south,
   C to the north again, and D to the south until it is down at END. Beyond NORTH and SOUTH they are level: there one turns. A begins in a notch of the
   top, between HEAD and CUT. South of CUT there is no A: the top ends in one high wall, and B is twice as wide below it, a terrace with a few bushes. So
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
export const WAKE = { x: 81.2, z: 1.1, y: TOP, yaw: -Math.PI / 2 }, BENCH = { x: 80.72, z: 4.1, y: TOP, yaw: -Math.PI / 2 - .35, seat: .45 }, SCOPE = { x: 80.3, z: -4.4, y: TOP };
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
const XS = [56, 62, 68, 68.4, ...Object.values(RAMP).reverse().flat(), EDGE, 84, 88, 92, 96, 98, 104], ZS = [-50, -46, -42, -34, -26, -18, -14, -HALF - .3, -HALF, NORTH, HEAD, CUT, CUT + .3, END, SOUTH, HALF, HALF + .3, 14, 18, 26, 34, 42, 50];
const H = XS.map(x => ZS.map(z => made(x, z)));
const skipped = (i, j) => XS[i + 1] <= 68 && ZS[j] >= -18 && ZS[j + 1] <= 18 || XS[i + 1] <= EDGE && j === 0;   /* there the village stands, on its own ground, and there the canal ends */
const cell = (list, v) => { let i = 0; while (i < list.length - 2 && v >= list[i + 1]) i++; return i; };
export function ground(x, z) {
  if (x < XS[0] || x > XS.at(-1) || z < ZS[0] || z > ZS.at(-1)) return undefined;
  const i = cell(XS, x), j = cell(ZS, z);
  if (skipped(i, j)) return undefined;
  const u = (x - XS[i]) / (XS[i + 1] - XS[i]), v = (z - ZS[j]) / (ZS[j + 1] - ZS[j]), a = H[i][j], b = H[i + 1][j], c = H[i][j + 1], d = H[i + 1][j + 1];
  return u + v <= 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
/** What the hill hides of all that is behind it, as blocks [x0, x1, z0, z1, top] that are nowhere higher than it is (engine/sieve.js): its flat top, its back in slices of four metres,
    and the walls that hold the ramps in pieces of two: who walks behind one sees nothing of what lies right under it. */
export const HIDES = [[EDGE + .1, 95, -HALF, HALF, TOP - .03],
  ...Array.from({ length: 24 }, (_, i) => -48 + i * 4).filter(z => z >= HALF || z + 4 <= -HALF).map(z => { let top = Infinity; for (let x = 82; x <= 92; x++) for (let d = 0; d <= 4; d++) top = Math.min(top, ground(x, z + d)); return [82, 92, z, z + 4, top - .05]; }),
  ...[[RAMP.D[0] - .3, -HALF, END, LEVEL.D], [RAMP.D[1], NORTH, HALF, LEVEL.C], [RAMP.C[1], -HALF, SOUTH, LEVEL.B], [RAMP.B[1], NORTH, HEAD, LEVEL.A]].flatMap(([x, from, to, level]) => { const n = Math.ceil((to - from) / 2.2); return Array.from({ length: n }, (_, i) => { const a = lerp(from, to, i / n), c = lerp(from, to, (i + 1) / n); return [x - .04, x + .34, a, c, Math.min(level(a), level(c)) + .34]; }); }),
  [RAMP.A[1] - .04, RAMP.A[1] + .34, CUT + .4, HALF, TOP + .1]];
/** Where the lens stays on his side of what is higher than he is (world.narrow, camera.js): on the ramps, round the trunk of the pine and along the walls of the chapel. */
export const narrow = (x, z) => x > 68.4 && x < EDGE && Math.abs(z) < 11 || Math.hypot(x - PINE.x, z - PINE.z) < 4.6 || Math.abs(x - CHAPEL.x) < 6 && Math.abs(z - CHAPEL.z) < 5;
export const inShade = (x, z) => { const u = (x - PINE.x - 3) / 5.2, v = (z - PINE.z) / 3.4; return u * u + v * v < 1 || x > CHAPEL.x + 2 && x < CHAPEL.x + 6.5 && Math.abs(z - CHAPEL.z) < 2; };

/* ---------- Tall grass ---------- */
/** Three pictures side by side: a tuft gone dry in the sun, and two with poppies, each in other places: two alike right behind each other look like a face. */
const FLOWERS = [null, [[13, 13], [23, 7], [50, 17]], [[8, 21], [38, 12], [45, 5]]];
function blades() {
  const s = sheet(192, 48), g = s.getContext('2d'), r = dice(77);
  for (let k = 0; k < 3; k++) {
    for (let i = 0; i < 34; i++) {
      const x = 6 + r() * 52, lean = (r() - .5) * 16, h = 18 + r() * 27, shades = ['#6f7a3c', '#8a8f47', '#a9a055', '#c9b568', '#e2cb7c'];
      g.strokeStyle = shades[Math.floor(r() * 5)]; g.lineWidth = 1.5; g.beginPath(); g.moveTo(k * 64 + x, 48); g.quadraticCurveTo(k * 64 + x, 48 - h * .6, k * 64 + Math.max(1, Math.min(63, x + lean)), 48 - h); g.stroke();
      if (r() < .4) { g.fillStyle = '#eed68c'; g.fillRect(Math.round(k * 64 + Math.max(1, Math.min(61, x + lean)) - 1), Math.round(48 - h), 2, 5); }
    }
    for (const [fx, y] of FLOWERS[k] ?? []) { const x = k * 64 + fx; g.strokeStyle = '#5f7a3c'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, 48); g.lineTo(x, y); g.stroke(); g.fillStyle = '#d8321f'; g.beginPath(); g.ellipse(x, y, 4.4, 3.2, 0, 0, TAU); g.fill(); g.fillStyle = '#ff6a48'; g.fillRect(x - 3, y - 3, 5, 2); g.fillStyle = '#2a1420'; g.fillRect(x - 1, y, 2, 2); }
  }
  /* what is half there would shine at its edges */
  const d = g.getImageData(0, 0, 192, 48); for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 110 ? 255 : 0; g.putImageData(d, 0, 0);
  return texture(s, { repeat: false, mips: false });
}
function* meadow() {
  const map = blades(), m = lean(map, { alphaTest: .5, side: THREE.DoubleSide }), time = { value: 0 }, k = batch(), r = dice(5);
  m.name = 'grass';
  const plain = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => { plain.call(m, s, r); s.uniforms.wind = time; s.vertexShader = 'uniform float wind;\nvarying vec3 vAt;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvAt = mvPosition.xyz;').replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat sway = sin(wind * 1.7 + position.x * .45 + position.z * .3) * .6 + sin(wind * 3.1 + position.x * 1.7) * .25;\ntransformed.x += uv.y * uv.y * (.1 + sway * .13);\ntransformed.z += uv.y * uv.y * sway * .06;');
    /* Right before the lens it goes away in squares, so that nobody looks at the world through one stalk. And a picture that is seen from its edge is only a
       line of dots: that one is left out, the other of the tuft stands across it. */
    s.fragmentShader = 'varying vec3 vAt;\n' + s.fragmentShader.replace('void main() {', 'void main() {\nvec2 cell = mod(floor(gl_FragCoord.xy), 2.);\nif (-vAt.z < .55 + .15 * (cell.x + 2. * abs(cell.x - cell.y)) || abs(dot(normalize(cross(dFdx(vAt), dFdy(vAt))), normalize(vAt))) < .28) discard;'); };
  m.customProgramCacheKey = () => 'meadow';
  /* Two pictures across each other. turn: how the first of them stands, anyhow if nobody says it. */
  const tuft = (x, z, size, poppies, turn) => {
    const y = TOP - .04, a = r() * Math.PI, w = .62 * size, h = .74 * size * (.8 + r() * .4), warm = inShade(x, z) ? '#8f8a86' : ['#fff3d6', '#ffe6c0', '#f6e2c8'][Math.floor(r() * 3)];
    for (const [i, t] of [0, 1.5].entries()) { const u = poppies ? (i + 1) / 3 : 0, c = Math.cos((turn ?? a) + t) * w, s = Math.sin((turn ?? a) + t) * w; k.add(card([x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], [u + .004, .01, u + .329, .99]), m, { tint: warm, lit: false }); }
  };
  /* It grows on the top only, and not where feet go: on the way to the chapel and before its door, round the pine, where grandma sits, where he lay. */
  const top = (x, z) => x > EDGE + (z < HEAD + .6 ? 1.9 : .9);   /* and not at the edge over the first ramp: whoever walks it is seen from up here */
  const bare = (x, z) => along(x, z) < 1.25 || Math.hypot(x - PINE.x, z - PINE.z) < 1.9 || Math.abs(x - CHAPEL.x) < 3.4 && Math.abs(z - CHAPEL.z) < 2.6 || x > CHAPEL.x - 5.4 && x < CHAPEL.x && Math.abs(z - CHAPEL.z) < 2.1 || Math.hypot(x - WAKE.x, (z - WAKE.z) * 1.4) < .95 || x > 78 && x < 81.4 && Math.abs(z - lerp(1.1, .75, (81.4 - x) / 3)) < .5 || Math.hypot(x - BENCH.x, z - BENCH.z) < 1;
  /* It grows in patches, and most of it at the edge that looks to the sea. */
  for (let n = 0; n < 290; n++) {
    if (!(n % 32)) yield;
    const x = 80.8 + r() * 13.6, z = -9.9 + r() * 19.8, thick = .5 + .5 * Math.sin(x * .8 + 1) * Math.sin(z * .7);
    if (!top(x, z) || bare(x, z) || r() > (x < 82 ? .3 + thick * .3 : .22 + thick * .55)) continue;
    tuft(x, z, .75 + r() * .55, r() < .16);
  }
  /* Where he lies: a few stalks right before his eyes, on the grass and not over the edge, each turned halfway to him. None nearer than 1.2 m, with the wind in it: there it
     would go to pieces (above). */
  for (const [x, z, size, p] of [[80.32, -.1, .62, 1], [80.32, .72, .42, 0], [80.32, 1.95, .55, 0], [80.32, 1.42, .34, 0], [80.35, 2.22, .62, 1], [80.4, 2.75, .5, 0], [80.75, .5, .2, 0], [80.6, 1.62, .24, 0], [80.64, 1.95, .2, 0], [80.4, 1.05, .17, 0], [80.7, .08, .22, 0]]) tuft(x, z, size, p, Math.atan2(z - LYING.from.z, x - LYING.from.x) + .8);
  const g = k.build(); g.name = 'meadow';
  return { grass: g, tick(t) { time.value = t; } };
}

/* ---------- Everything on it ---------- */
const BASKET = Math.PI - .62, GRASS = '#a9a458', PAVED = '#f4e2d0', STONES = '#d8b8a4', LIME = '#fff8ee';
export function createHill(options, rest) { return steps(hillside(options), rest); }
function* hillside({ b, thinly, put, thing: alone, solids, mat, at: pics, T, game, town }) {
  const hide = { cam: false }, r = dice(31), soil = lean(texture((() => {
    /* short dry grass: a few pale strokes on one colour, and nothing dark */
    const s = sheet(64, 64), g = s.getContext('2d'), q = dice(3); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 170; i++) { g.fillStyle = ['#f1ecd8', '#e6dfc6', '#f6f1df'][Math.floor(q() * 3)]; g.fillRect(Math.floor(q() * 64), Math.floor(q() * 64), 1, 2 + Math.floor(q() * 3)); }
    return s;
  })()));
  soil.name = 'hill';
  /* One green for all of it and one pale stone for the way: the ground is as the grid has it, two flat pieces for every field. */
  const within = j => ZS[j] >= -HALF && ZS[j + 1] <= HALF;
  for (let i = 0; i + 1 < XS.length; i++) for (let j = 0; j + 1 < ZS.length; j++) {
    if (skipped(i, j)) continue;
    if (XS[i] === 68 && within(j)) continue;   /* the strip at the foot is the platform's own. Everything else is drawn, also under the walls: where a wall ends one would look through */
    const x = (XS[i] + XS[i + 1]) / 2, z = (ZS[j] + ZS[j + 1]) / 2, way = within(j) && x > 68.4 && x < EDGE && !(x > RAMP.B[1] && z > CUT && z < SOUTH),   /* both turns are paved up to the wall. What is left of the terrace is a bed */
       [m, tint, size] = way ? [mat.cobble, PAVED, 3.2] : [soil, GRASS, 2.4];
    const p = (a, c) => [XS[a], H[a][c], ZS[c], XS[a] / size, -ZS[c] / size];
    b.add(shape(t => { t(p(i, j), p(i, j + 1), p(i + 1, j)); t(p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)); }, { flat: true }), m, { tint });
  }
  /* the bank of the canal under its edge, as far as the canal goes */
  b.add(shape(t => { const q = [[EDGE, -1.5, -46, EDGE / 1.6, -1], [68, -1.5, -46, 68 / 1.6, -1], [68, 1.02, -46, 68 / 1.6, .6], [EDGE, 1.02, -46, EDGE / 1.6, .6]]; t(q[0], q[1], q[2]); t(q[0], q[2], q[3]); }, { flat: true }), mat.flag, { tint: STONES });
  /** Something flat that lies on the level top: a fan of points [x, z]. */
  yield;
  const lies = (points, m, tint, size, up = .012) => b.add(shape(t => { for (let i = 1; i + 1 < points.length; i++) { const [a, c, d] = [points[0], points[i], points[i + 1]], face = (c[1] - a[1]) * (d[0] - a[0]) - (c[0] - a[0]) * (d[1] - a[1]) > 0; t(...(face ? [a, c, d] : [a, d, c]).map(([x, z]) => [x, TOP + up, z, x / size, -z / size])); } }, { flat: true }), m, { tint });
  /* The way goes on over the top to the door of the chapel, 1.5 m wide. It lies a finger over the ground, so it ends on the stones of the ramp and not where
     they begin: from below one saw the grass as a green line right across the way. */
  { const way = [...PATH.slice(0, 3).map(([x, , z]) => [x, z]), [EDGE - .8, -1.2]], out = way.map((p, i) => { const a = way[i - 1] ?? p, c = way[i + 1] ?? p, d = Math.hypot(c[0] - a[0], c[1] - a[1]); return [(c[1] - a[1]) / d * .75, -(c[0] - a[0]) / d * .75]; });
    for (let i = 0; i + 1 < way.length; i++) lies([[way[i][0] + out[i][0], way[i][1] + out[i][1]], [way[i + 1][0] + out[i + 1][0], way[i + 1][1] + out[i + 1][1]], [way[i + 1][0] - out[i + 1][0], way[i + 1][1] - out[i + 1][1]], [way[i][0] - out[i][0], way[i][1] - out[i][1]]], mat.cobble, PAVED, 3.2); }
  /* The shade of the pine and of the chapel, on the grass. */
  lies(Array.from({ length: 14 }, (_, i) => [PINE.x + 3 + Math.cos(-i / 14 * TAU) * 5.2, PINE.z + Math.sin(-i / 14 * TAU) * 3.4]), soil, shaded(GRASS), 2.4, .008);
  lies([[CHAPEL.x + 2, CHAPEL.z + 2], [CHAPEL.x + 6.5, CHAPEL.z + 2], [CHAPEL.x + 6.5, CHAPEL.z - 2], [CHAPEL.x + 2, CHAPEL.z - 2]], soil, shaded(GRASS), 2.4, .008);

  /** A wall of dry stone along points [x, z]: it stands on the lower ground beside it and rises `over` above the higher. cap: its top is whitewashed.
      keep: nobody gets over it, however he jumps. at: how high its top is, foot(x, z): how low it goes, where the ground beside it says something else.
      high: nobody gets over it below this height, from whatever wall he jumps. tint: also one for each piece. ends: [first, last] whether it has a face there:
      false where another wall goes on in the same plane, or the height from which it is seen, where the other wall is lower. An edge between two of them is a line of dots. */
  const drywall = (points, { over = 1, thick = .42, tint = STONES, keep = 0, cap = false, at: flush = null, foot = null, high = 0, ends = [true, true] } = {}) => {
    const half = mitre(points, thick), pieces = [];
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, az] = points[i], [bx, bz] = points[i + 1], len = Math.hypot(bx - ax, bz - az), [[anx, anz], [bnx, bnz]] = [half[i], half[i + 1]];
      const top = (x, z, nx, nz) => flush ?? Math.max(ground(x + nx, z + nz) ?? 0, ground(x - nx, z - nz) ?? 0) + over, low = (x, z, nx, nz) => foot ? foot(x, z) : Math.min(ground(x + nx, z + nz) ?? 0, ground(x - nx, z - nz) ?? 0) - .3, u = len / 1.6;
      const [a0, a1, b0, b1] = [low(ax, az, anx, anz), top(ax, az, anx, anz), low(bx, bz, bnx, bnz), top(bx, bz, bnx, bnz)], v = y => y / 1.6, u0 = (ax + az) / 1.6;
      pieces.push(shape(t => {
        /* each face down to the ground on its own side and no further: of the one behind a ramp two thirds would lie under its stones, and be painted all the same */
        /* where the foot is told, a side that has the ground right under its top all along is seen no deeper than that */
        const filled = s => flush !== null && [.1, .5, .9].every(k => (ground(lerp(ax + anx * s, bx + bnx * s, k) + anx * s * .3, lerp(az + anz * s, bz + bnz * s, k) + anz * s * .3) ?? 0) > flush - .5);
        for (const s of [1, -1]) { const full = foot && filled(s), own = (x, z, y) => full ? flush - .5 : foot ? y : (ground(x, z) ?? 0) - .3, P = [ax + anx * s, az + anz * s], Q = [bx + bnx * s, bz + bnz * s], q = [[P[0], own(...P, a0), P[1], u0, v(own(...P, a0))], [Q[0], own(...Q, b0), Q[1], u0 + u, v(own(...Q, b0))], [Q[0], b1, Q[1], u0 + u, v(b1)], [P[0], a1, P[1], u0, v(a1)]]; if (s > 0) { t(q[0], q[1], q[2]); t(q[0], q[2], q[3]); } else { t(q[1], q[0], q[3]); t(q[1], q[3], q[2]); } }
        if (!cap) { const q = [[ax + anx, a1, az + anz, u0, 0], [bx + bnx, b1, bz + bnz, u0 + u, 0], [bx - bnx, b1, bz - bnz, u0 + u, .26], [ax - anx, a1, az - anz, u0, .26]]; t(q[0], q[1], q[2]); t(q[0], q[2], q[3]); }
        for (const [x, z, nx, nz, low, hi, s, end] of [...i ? [] : [[ax, az, anx, anz, a0, a1, 1, ends[0]]], ...i + 2 < points.length ? [] : [[bx, bz, bnx, bnz, b0, b1, -1, ends[1]]]]) { if (end === false) continue; const lo = end === true ? low : end, e = [[x - nx * s, lo, z - nz * s, 0, v(lo)], [x + nx * s, lo, z + nz * s, .26, v(lo)], [x + nx * s, hi, z + nz * s, .26, v(hi)], [x - nx * s, hi, z - nz * s, 0, v(hi)]]; t(e[0], e[1], e[2]); t(e[0], e[2], e[3]); }
      }, { flat: true }));
      /* a row of flat stones under whitewash, a hand wider than the wall */
      if (cap) { const w = 1 + .16 / thick, q = [[ax + anx * w, a1, az + anz * w], [bx + bnx * w, b1, bz + bnz * w], [bx - bnx * w, b1, bz - bnz * w], [ax - anx * w, a1, az - anz * w]], lift = ([x, y, z]) => [x, y + .09, z, 0, 0], f = q.map(lift);
        b.add(shape(t => { t(f[0], f[1], f[2]); t(f[0], f[2], f[3]); t([...q[0], 0, 0], [...q[2], 0, 0], [...q[1], 0, 0]); t([...q[0], 0, 0], [...q[3], 0, 0], [...q[2], 0, 0]); for (let k = 0; k < 4; k++) { const m = (k + 1) % 4; if (k % 2 && (k === 1 ? i + 2 < points.length : i)) continue; t([...q[k], 0, 0], [...q[m], 0, 0], f[m]); t([...q[k], 0, 0], f[m], f[k]); } }, { flat: true }), mat.plain, { tint: LIME, line: true });
        for (const s of [1.06, -1.06]) b.add(crease([ax + anx * s, a1, az + anz * s], [bx + bnx * s, b1, bz + bnz * s], [anx * s, 0, anz * s]), null, { line: true }); }
      /* It is solid as high as it is drawn, piece by piece, for its top goes down with the ramp. The lens stops before a wall that holds a ramp, and not
         inside its top. The others stop it only for whoever stands at their foot: from above one looks over them. */
      const n = cap ? Math.ceil(len / 1.2) : 1, turn = -Math.atan2(bz - az, bx - ax);
      /* 27/12/2026. A jump stops at the invisible extension. The reader sees only the stone. */
      for (let k = 0; k < n; k++) {
        const m = (k + .5) / n, top = Math.max(lerp(a1, b1, k / n), lerp(a1, b1, (k + 1) / n));
        solids.push(turned(lerp(ax, bx, m), lerp(az, bz, m), len / n + .06, thick, turn, Math.min(a0, b0), Math.max(top + keep, high), cap ? {} : { cam: 'foot', sight: top }));
      }
      if (i && Math.hypot(anx, anz) > thick * .6) solids.push(turned(ax, az, thick, thick, turn, a0, a1 + keep, { cam: 'foot', sight: a1 }));   /* the corner itself */
    }
    seamless(pieces).forEach((s, i) => b.add(s, mat.flag, { tint: Array.isArray(tint) ? tint[i] ?? tint.at(-1) : tint, line: true }));
  };
  const line = (x0, z0, x1, z1, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), lerp(z0, z1, i / n)]);
  /* The walls that hold the ramps: each from where two ramps are level with each other to the far end. Their points are where the ground has its edges. */
  const held = (x, zs, over = .36, tint = STONES, ends = [true, true]) => drywall(zs.map(z => [x + .15, z]), { over, cap: over > .2, tint, ends });
  /* each wall a little paler than the one below it: from the main street one sees four walls behind each other, and not one */
  held(RAMP.D[0] - .3, [-HALF, NORTH, -4.2, END], .36, '#c4a190'); held(RAMP.D[1], [NORTH, -4.2, END, SOUTH, HALF], .36, '#cfae9b'); held(RAMP.C[1], [-HALF, NORTH, -2.8, 2.9, SOUTH], .36, '#dfc2ad'); held(RAMP.B[1], [NORTH, -5.2, HEAD], .36, '#ecd3bd', [true, TOP + .12]);
  /* Round the notch and along the edge of the top only a kerb, a hand high: from up there one looks over it at the village. It is one wall round both corners and
     goes on in the plane of the one that holds the ramp. It goes down to the terrace all along: at the corners the ground beside it is the top. */
  held(RAMP.A[1], [-HALF, NORTH, HEAD], .12);
  drywall([[RAMP.B[1], HEAD], [RAMP.B[1], CUT], [RAMP.A[1], CUT], [RAMP.A[1], 4.5], [RAMP.A[1], SOUTH], [RAMP.A[1], HALF]].map(([x, z]) => [x + .15, z === CUT ? z + .15 : z]), { at: TOP + .12, foot: (x, z) => LEVEL.B(Math.max(z, CUT)) - .4, tint: ['#ecd3bd', STONES], ends: [false, true] });
  /* Whoever looks at the village from the platform has his lens on this side of the lowest wall, and not over it with the wall across the picture. */
  for (const [z0, z1] of [[-HALF, -4.2], [-4.2, END]]) solids.push(turned(RAMP.D[0] - .15, (z0 + z1) / 2, .42, z1 - z0, 0, FOOT, LEVEL.D(z0) + .36, { veil: true, cam: 'out' }));
  /* Round the top and down both sides: nobody falls off the back of the hill. */
  const side = [68.4, ...Object.values(RAMP).reverse().flat(), EDGE, 85, 90, 96.2];
  for (const s of [-1, 1]) drywall(side.map(x => [x, s * (HALF + .15)]), { keep: 1.2, high: TOP + 2.6 });   /* the ramps turn eight metres over each other: from the upper one it is a small jump over the wall of the lower */
  drywall(line(95.5, -10.9, 95.5, 10.9, 7), { keep: 1.2 });
  drywall([[68.28, 6.3], [68.28, 11.2]], { over: 1, keep: 1, thick: .62 });   /* right against the house: a slot between the two would look like a hole in the ground */
  /* From the upper ramps one could fly on to the roofs beside the balcony, and from their backs out of the village. */
  for (const m of [-1, 1]) solids.push(turned(68.2, m * 8.6, .3, 5.2, 0, FOOT, TOP + 2.6, hide), turned(63, m * 6.35, 10.6, .3, 0, 9, TOP + 2.6, hide));
  /* What grows here is planted as in the yard of the department (world/trees.js): bark on the wood, boughs of needles whose light side is up and whose ends
     hang in teeth. And like those trees it goes away in squares, its black edge too, before it is right in front of the lens. */
  const garden = batch(bake), grow = gardener(garden, TOP - .1), east = batch(bake), plant = gardener(east, TOP - .1), low = batch(bake), sow = gardener(low, TOP - .1), q = dice(12), NEEDLES = new THREE.Color(1.3, 1.34, 1.24), DARK = new THREE.Color(1.16, 1.2, 1.34), NEW = new THREE.Color(1.16, 1.2, 1.3), OLD = new THREE.Color(1.02, 1.1, 1.3);
  /* Prickly pears outside the walls, each between a few stones. A leaf is seven corners and a thick middle. Only beside the ramps, where the lens stays inside: on the top it
     stands outside behind whoever leans on the wall, and one of them would be before him. */
  const leaf = (w, h, d) => { const [u0, v0, u1, v1] = grow.at.leaf, p = ([x, y], z = 0) => [x * w, (y - .5) * h, z, u0 + (u1 - u0) * (x + .5), v0 + (v1 - v0) * y], rim = [[0, 0], [.42, .22], [.5, .6], [.2, 1], [-.24, .98], [-.5, .55], [-.4, .2]];
    return shape(tri => rim.forEach((a, i) => { const c = rim[(i + 1) % rim.length]; tri(p(a), p(c), p([0, .55], d)); tri(p(c), p(a), p([0, .55], -d)); }), { flat: true }); };
  const pear = (x, z, s) => { const y = ground(x, z) + .1; for (const [dx, dz, d] of [[.55, .2, .26], [-.5, .3, .32], [.1, -.5, .22]]) b.add(loft([[-.2, d], [d * .9, d * .4]], 5, true), mat.plain, { at: pose(x + dx * s, y, z + dz * s, dx * 5), tint: '#c9ab98' });
    for (const [dx, dy, dz, w, h, t] of [[0, 0, 0, .5, .8, .3], [.42, 0, .22, .42, .62, 1.1], [-.44, .05, .05, .4, .6, -.5], [.35, .55, .1, .36, .6, 1.3], [-.3, .6, -.1, .38, .62, -.7], [.1, 1.05, .1, .3, .48, .2]]) sow.leaves(leaf(w, h, .1), pose(x + dx * s, y - .2 + (dy + h / 2) * s, z + dz * s, t, s), dy > .5 ? NEW : OLD); };
  for (const [x, z, s] of [[72.9, -11.7, 1.1], [78.4, 11.7, 1.2]]) pear(x, z, s);
  /* The pine: old, bent a little to the east by the wind from the sea, wide and flat on top. */
  const P = PINE, py = TOP;
  grow.limb(P.x, P.z, [[0, 0, 0, .52], [.02, .6, 0, .38], [.25, 2.7, 0, .3], [.75, 4.7, .1, .23], [1.05, 6, .1, .14]], { sides: 7 });
  for (const [x, y, z, x1, y1, z1] of [[.35, 3.3, .1, 1.4, 5.1, 2.1], [.5, 3.9, 0, 2.1, 5.4, -1.8], [.4, 3.6, 0, -1.6, 5.2, -.6]]) grow.limb(P.x, P.z, [[x, y, z, .15], [x1, y1, z1, .06]], { sides: 4 });
  /* one cushion of needles beside the other, as at the corner by the north-east door of the yard */
  for (const [x, y, z, r, h] of [[3.7, 5.05, .5, 2.2, 1], [2.5, 5.2, 2.7, 2.1, 1.05], [-.2, 5, 3, 2.2, 1], [-2, 4.95, .9, 2.05, .95], [-1.2, 5.1, -1.9, 2.2, 1.05], [1.5, 5.15, -2.9, 2.25, 1], [3.4, 5.35, -1.7, 1.9, .9], [.2, 5.9, .7, 2.2, 1.05], [2, 5.95, -.4, 2.3, 1.1], [.9, 6.5, .1, 1.7, .8]])
    grow.leaves(lump(q, grow.at.glossy, { n: 7, rx: r, ry: h, jag: .16, keel: .55 }), pose(P.x + x, py + y, P.z + z, q() * 3), NEEDLES);
  solids.push(circle(P.x, P.z, .5, py, py + 4.4), circle(P.x + .8, P.z, 3.6, py + 4.9, py + 7, { veil: true }));
  /* The bench round it: ten stones cut to fit each other on a low wall. It leaves grandma her place: she is solid there herself. seat: that stone, for when she is gone. */
  let seat = null;
  { const at = (i, d, y) => { const a = i / 10 * TAU + TAU / 20; return [P.x + Math.cos(a) * d, py + y, P.z + Math.sin(a) * d]; }, face = (t, a, c, d, e, w, h) => { t([...a, 0, 0], [...c, w, 0], [...d, w, h]); t([...a, 0, 0], [...d, w, h], [...e, 0, h]); };
    for (let i = 0; i < 10; i++) {
      b.add(shape(t => { for (const [d, m] of [[1.46, 1], [1.02, 0]]) { const [u, v] = m ? [i + 1, i] : [i, i + 1]; face(t, at(u, d, -.2), at(v, d, -.2), at(v, d, .37), at(u, d, .37), .56, .36); } }, { flat: true }), mat.flag, { tint: '#e2c6b0' });
      b.add(shape(t => { face(t, at(i + 1, 1.55, .46), at(i, 1.55, .46), at(i, .95, .46), at(i + 1, .95, .46), .6, .38); for (const [d, m] of [[1.55, 1], [.95, 0]]) { const [u, v] = m ? [i + 1, i] : [i, i + 1]; face(t, at(u, d, .35), at(v, d, .35), at(v, d, .46), at(u, d, .46), .6, .07); } }, { flat: true }), mat.flag, { tint: i % 2 ? '#fff0de' : '#f6e2cf', line: true });
      const a = i / 10 * TAU, x = P.x + Math.cos(a) * 1.25, z = P.z + Math.sin(a) * 1.25;
      const stone = turned(x, z, .86, .56, -a + Math.PI / 2, py - .3, py + .45, hide); if (Math.hypot(x - BENCH.x, z - BENCH.z) > .5) solids.push(stone); else seat = stone;
    } }
  /* Needles and cones lie under it. */
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 1.9 + r() * 2.4, x = P.x + 1 + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (x < 80.6 || Math.abs(z - WAKE.z) < 1 && x < WAKE.x + 1) continue; b.add(loft([[0, .05], [.06, .08], [.15, .02]], 5), mat.plain, { at: pose(x, TOP, z, a), tint: '#8a5a3a' }); }

  /* The chapel, the shape that all the country sees (SHAPES of land/country.js), and near by as well built as the houses of the village: under the same whitewash,
     with a door as high as a man, in a frame of stone, on the ground behind one step, a small cross over it, the bell in the gable and the oil lamp in its niche.
     F: its front wall. The gable with the bell is that same wall, higher in the middle: one shape, so that no edge runs across it. */
  const K = CHAPEL, ky = TOP, F = -2.6, here = pose(K.x, ky, K.z);
  { const X = 2.6, Z = 1.9, H = 3, z1 = .95, h1 = 4.5, x1 = F + .44, S = 3.2, face = (t, a, c, d, e, u, v) => { const [p, q, r, s] = [a, c, d, e].map(k => [...k, k[u] / S * (u === 2 && a[0] > 0 || u === 0 && a[2] < 0 ? -1 : 1), k[v] / S]); t(p, q, r); t(p, r, s); };
    b.add(shape(t => {
      for (const [z0, z2, y0, y2] of [[-Z, -z1, -.1, H], [-z1, z1, -.1, H], [z1, Z, -.1, H], [-z1, z1, H, h1]]) face(t, [F, y0, z0], [F, y0, z2], [F, y2, z2], [F, y2, z0], 2, 1);
      face(t, [X, -.1, Z], [X, -.1, -Z], [X, H, -Z], [X, H, Z], 2, 1); for (const m of [-1, 1]) { const [a, c] = m > 0 ? [F, X] : [X, F]; face(t, [a, -.1, m * Z], [c, -.1, m * Z], [c, H, m * Z], [a, H, m * Z], 0, 1); }
      for (const [xa, xc, z0, z2, y] of [[F, X, -Z, -z1, H], [F, X, z1, Z, H], [x1, X, -z1, z1, H], [F, x1, -z1, z1, h1]]) face(t, [xa, y, z2], [xc, y, z2], [xc, y, z0], [xa, y, z0], 0, 2);
      face(t, [x1, H, z1], [x1, H, -z1], [x1, h1, -z1], [x1, h1, z1], 2, 1); for (const m of [-1, 1]) { const [a, c] = m > 0 ? [F, x1] : [x1, F]; face(t, [a, H, m * z1], [c, H, m * z1], [c, h1, m * z1], [a, h1, m * z1], 0, 1); }
    }, { flat: true }), town.M.wall, { at: here, tint: '#fffaf0', line: true }); }
  b.add(loft([[2.9, 1.7], [3.7, 1.55], [4.5, 1], [4.9, .1]], 9), mat.plain, { at: here, tint: C.blue, line: true });
  const thing = (x0, x1, y0, y1, z0, z1, tint, line = false) => b.add(block(x0, x1, y0, y1, z0, z1, { size: 0 }), mat.plain, { at: here, tint, line });
  thing(-.08, .08, 4.8, 6, -.08, .08, '#fffaf0', true); thing(-.09, .09, 5.3, 5.5, -.4, .4, '#fffaf0', true);
  b.add(block(F - 1.1, F, -.3, .13, -1.25, 1.25, { size: 1.6, skip: 'yX' }), mat.flag, { at: here, tint: '#fff0de', line: true }); solids.push(turned(K.x + F - .55, K.z, 1.1, 2.5, 0, ky - .3, ky + .13, hide));
  /* the leaf of the door alone, without the edge of its picture: the frame of stone is its edge */
  { const [u0, v0, u1, v1] = part(pics.door, 3 / 24, 4 / 44, 21 / 24, 42 / 44), x = F - .1, y0 = .13, y1 = 2.25, w = .52;
    b.add(shape(t => { t([x, y0, -w, u0, v0], [x, y0, w, u1, v0], [x, y1, w, u1, v1]); t([x, y0, -w, u0, v0], [x, y1, w, u1, v1], [x, y1, -w, u0, v1]); }, { flat: true }), mat.sheet, { at: here });
    for (const [a, c, e, f, g] of [[.2, y0, y1, -w - .16, -w], [.2, y0, y1, w, w + .16], [.22, y1, y1 + .18, -w - .24, w + .24]]) { thing(F - a, F, c, e, f, g, '#c3cfe6'); b.add(against(placed(block(F - a, F, c, e, f, g), here), [-1, 0, 0]), null, { line: true }); }
    thing(F - .12, F, y1 + .36, y1 + .8, -.04, .04, C.blue); thing(F - .12, F, y1 + .58, y1 + .66, -.17, .17, C.blue); }
  thing(F - .1, F, 1.25, 1.75, .92, 1.12, '#4b3a4c'); thing(F - .12, F - .1, 1.3, 1.42, .97, 1.07, C.glow); thing(F - .11, F, 3.42, 4.08, -.34, .34, '#7a4a5c');
  b.add(loft([[0, .2], [.12, .17], [.34, .08], [.4, .03]], 7), mat.plain, { at: pose(K.x + F - .12, ky + 3.5, K.z), tint: C.bronze, line: true });
  solids.push(turned(K.x - .1, K.z, 5.6, 3.9, 0, ky - 1, ky + 4.6));
  for (const [z, turn, size] of [[1.62, .25, 1.25], [-1.62, -.2, 1.1]]) { town.place(town.green.pot('green'), K.x + F - .42, ky, K.z + z, turn, size); solids.push(turned(K.x + F - .42, K.z + z, .38 * size, .38 * size, turn, ky, ky + .3 * size, hide)); }
  put(T.bench(1.7), K.x + .4, ky, K.z + 2.35); solids.push(turned(K.x + .4, K.z + 2.35, 1.7, .5, 0, ky, ky + .47, hide));

  /* The telescope looks over the kerb at the bay. It stands for itself, because it is not in the picture while one looks through it. */
  const scope = alone(T.telescope(), SCOPE.x, SCOPE.y, SCOPE.z); solids.push(circle(SCOPE.x, SCOPE.z, .34, SCOPE.y, SCOPE.y + 1.4, hide));

  /* The terrace under the top: low bushes along the wall and two bougainvilleas up it. Nothing there is higher than a knee: whoever walks down and looks
     to the sea has his lens right over it. */
  yield;
  const { green, place } = town, west = -Math.PI / 2;
  /* A kerb of pale stones parts the bed from the paving, all the way round it. */
  { const X = RAMP.B[1] + .1, y = z => LEVEL.B(z), row = (x0, z0, x1, z1) => b.add(shape(t => { const w = .11, along = x0 === x1, q = (x, z, dy, s) => [along ? x + s * w : x, y(z) + dy, along ? z : z + s * w, (along ? z : x) / 1.6, dy + s * .1]; const [A, B, D, E] = [q(x0, z0, .1, -1), q(x1, z1, .1, -1), q(x1, z1, .1, 1), q(x0, z0, .1, 1)], [a, c, d, e] = [q(x0, z0, -.1, -1), q(x1, z1, -.1, -1), q(x1, z1, -.1, 1), q(x0, z0, -.1, 1)]; const face = (p, q, r, s) => { t(p, q, r); t(p, r, s); };
      if (along) { face(A, B, D, E); face(a, c, B, A); face(d, e, E, D); } else { face(E, D, B, A); face(e, d, D, E); face(c, a, A, B); } }, { flat: true }), mat.plain, { tint: LIME });
    row(X, CUT + .3, X, SOUTH); row(X - .11, SOUTH - .1, 79.55, SOUTH - .1); }
  /* a bush is what the trees of the yard are, only low: flat heaps of leaves over each other on a few stems */
  const f = dice(8);
  for (const [z, s] of [[1.2, 1], [1.95, .72], [5.2, .95], [7.7, .85]]) { const x = 79 - s * .1, y = ground(x, z); solids.push(circle(x, z, .18 * s, y - .1, y + .45 * s - .1, hide));
    for (const [dx, dz] of [[-.12, .22], [.1, -.2]]) sow.limb(x, z, [[0, y - TOP, 0, .035 * s], [dx * s, y - TOP + .45 * s, dz * s, .02 * s]], { sides: 3, line: false });
    for (const [dx, up, dz, r, h] of [[.06, .62, 0, .4, .26], [-.14, .42, .32, .34, .22], [-.02, .38, -.32, .32, .2]]) sow.leaves(lump(f, grow.at.leaf, { n: 6, rx: r * s, ry: h * s, jag: .18, keel: .7 }), pose(x + dx * s, y + up * s, z + dz * s, f() * 3), up > .5 ? NEW : OLD); }
  place(green.bloom(2.7, 2.5, 2), 79.52, ground(79, 3.7) - .1, 3.7, west); place(green.bloom(2.3, 3, 5), 79.52, ground(79, 6.8) - .1, 6.8, west);
  /* Only the stems stand out from the wall. The two hanging sprays have none. */
  for (const [x, z, y, h] of [[79.52, 3.7, ground(79, 3.7), 2.5], [79.52, 6.8, ground(79, 6.8), 3], [71.12, 8.2, FOOT, 3.6]]) solids.push(turned(x - .11, z - .12, .14, .66, 0, y - .1, y + h * .62 - .1, hide));
  /* What one sees from the court at the foot: the store room of the hill behind a blue door, a bougainvillea beside it and one over the wall above. */
  place(green.bloom(2.8, 3.6, 3), 71.12, FOOT - .1, 8.2, west); place(green.bloom(3, 1.9, 7, true), 73.92, LEVEL.B(2.4) + .3, 2.4, west); place(green.bloom(2.4, 1.5, 4, true), 71.12, LEVEL.C(-3.4) + .3, -3.4, west);
  { const X = 71.14, z = 4.7, [u0, v0, u1, v1] = part(pics.door, 3 / 24, 4 / 44, 21 / 24, 42 / 44), y0 = FOOT, y1 = FOOT + 2.1, w = .62;
    b.add(shape(t => { t([X - .05, y0, z - w, u0, v0], [X - .05, y0, z + w, u1, v0], [X - .05, y1, z + w, u1, v1]); t([X - .05, y0, z - w, u0, v0], [X - .05, y1, z + w, u1, v1], [X - .05, y1, z - w, u0, v1]); }, { flat: true }), mat.sheet);
    for (const [a, c, e, f, g, tint] of [[.16, y0, y1, -w - .22, -w, '#f6e2cf'], [.16, y0, y1, w, w + .22, '#f6e2cf'], [.18, y1, y1 + .26, -w - .34, w + .34, '#fff0de']]) { const s = block(X - a, X, c, e, z + f, z + g, { size: 0 }); b.add(s, mat.plain, { tint }); b.add(against(s, [-1, 0, 0]), null, { line: true }); } solids.push(turned(X - .06, z, .24, 1.9, 0, FOOT, y1 + .26, hide)); }
  /* A row of darker stones at the foot of each wall, where the rain stands. */
  for (const [x, zs, level, above] of [[71.14, [NORTH, -7.2, -4.2, END, 8.5, 10.9], LEVEL.D, LEVEL.C], [73.94, [-10.9, NORTH, 7.2, SOUTH], LEVEL.C, LEVEL.B], [79.54, [CUT + .3, SOUTH, 10.9], LEVEL.B, () => TOP]]) for (let i = 0; i + 1 < zs.length; i++) { const [a, c] = [zs[i], zs[i + 1]], y = z => level(z), h = z => Math.min(.5, above(z) - level(z) + .18);   /* as low as the wall where that is low: so it ends where the wall ends */
    b.add(shape(t => { const q = [[x - .015, y(a) - .1, a, a / 2.4, 0], [x - .015, y(c) - .1, c, c / 2.4, 0], [x - .015, y(c) + h(c), c, c / 2.4, .25], [x - .015, y(a) + h(a), a, a / 2.4, .25]]; t(q[0], q[1], q[2]); t(q[0], q[2], q[3]); }, { flat: true }), mat.flag, { tint: '#b3917f' }); }

  /* Under the hill in the south, between the last house and the gardens of the country: a path, beds in rows, a few trees, hives and somebody's old shirt on
     a pole. One looks right down on it from the top. Nobody comes there. */
  { const h = (x, z) => Math.max(ground(x, z) ?? 0, .97), dirt = '#c39a6c', on = (q, m, tint, size = 0) => b.add(shape(t => { const v = q.map(([x, z, up = .05]) => [x, h(x, z) + up, z, size ? x / size : 0, size ? -z / size : 0]); t(v[0], v[1], v[2]); t(v[0], v[2], v[3]); }, { flat: true }), m, { tint });
    const way = [[44.5, 47], [48, 41], [51, 35], [55.9, 30], [59, 25.5], [60.6, 21], [60.4, 17]], w = 1; way.slice(1).forEach(([x, z], i) => { const [a, c] = way[i], d = Math.hypot(x - a, z - c), n = [-(z - c) / d * w, (x - a) / d * w]; on([[a - n[0], c - n[1], .07], [x - n[0], z - n[1], .07], [x + n[0], z + n[1], .07], [a + n[0], c + n[1], .07]].reverse(), mat.plain, '#dcbd8e'); });
    for (const [x0, z0, n, tints] of [[42, 21, 5, ['#8fae58', '#7f9f50']], [59.5, 31, 5, ['#93a95a', '#86a052']]]) for (let i = 0; i < n; i++) { const z = z0 + i * 2.3, long = 9 - (i % 2) * 1.4, y = (x, up) => h(x, z) + up; on([[x0 - .3, z + .85], [x0 + long + .3, z + .85], [x0 + long + .3, z - .85], [x0 - .3, z - .85]], mat.plain, dirt);
      for (let k = 0; k < 3; k++) { const a = x0 + long * k / 3, c = x0 + long * (k + .86) / 3; b.add(shape(t => { const q = (x, up, d) => [x, y(x, up), z + d, 0, 0], u = .62 + (k + i) % 2 * .16; t(q(a, .02, .5), q(c, .02, .5), q(c - .1, u, 0)); t(q(a, .02, .5), q(c - .1, u, 0), q(a + .1, u, 0)); t(q(c, .02, -.5), q(a, .02, -.5), q(a + .1, u, 0)); t(q(c, .02, -.5), q(a + .1, u, 0), q(c - .1, u, 0)); t(q(c, .02, .5), q(c, .02, -.5), q(c - .1, u, 0)); t(q(a, .02, -.5), q(a, .02, .5), q(a + .1, u, 0)); }, { flat: true }), mat.plain, { tint: tints[k % 2] }); } }
    for (const [kind, x, z, s] of [['olive', 63, 23.5, 1.15], ['olive', 57, 38.5, 1.2], ['lemon', 53.6, 21.5, 1.2], ['olive', 50, 28.6, 1], ['olive', 70.5, 40.5, 1.05]]) place(green[kind](s), x, h(x, z) - .05, z, x);
    ['#5f8fc8', '#f0c869', '#fff3e6', '#d9694a'].forEach((tint, i) => { const x = 64.6 + i * 1.15, z = 28 - i * .3; b.add(block(-.36, .36, .25, 1, -.36, .36, { size: 0, skip: 'y' }), mat.plain, { at: pose(x, h(x, z), z, i * .2), tint }); b.add(block(-.42, .42, 1, 1.1, -.42, .42, { size: 0, skip: 'y' }), mat.plain, { at: pose(x, h(x, z), z, i * .2), tint: '#c9b6a8' }); });
    { const x = 64.6, z = 36.6, at = pose(x, h(x, z), z, .5), on2 = (sh, tint) => b.add(sh, mat.plain, { at, tint }); on2(block(-.05, .05, 0, 2, -.05, .05, { size: 0 }), '#6a4a3a'); on2(block(-.8, .8, 1.42, 1.52, -.05, .05, { size: 0 }), '#6a4a3a'); on2(block(-.42, .42, .8, 1.56, -.12, .12, { size: 0 }), '#c2503f'); on2(loft([[1.78, .5], [1.84, .48], [1.86, .22], [2.12, .16]], 7), '#e8c878'); } }

  /* Cypresses behind the wall in the east, in two groups and of every height: between them one looks at the vineyards and the road over the pass. Each is
     two or three flames of needles, one out of the other. They are a picture of their own, as is what grows low beside the ramps: whoever sees the one does not see the other. */
  for (const [x, z, tall] of [[98.4, -8.6, 8.6], [99.8, -7, 6.4], [97.6, 8.4, 7.2], [99, 9.8, 9.4], [92, 14.5, 7.4], [84, -15, 8.4], [96, -14.5, 6.6]]) {
    const y = (ground(x, z) ?? heightAt(x, z)) - TOP, wide = .1 + tall * .095;
    plant.limb(x, z, [[0, y - .2, 0, .2], [0, y + tall * .16, 0, .14]], { sides: 4, line: false });
    for (const [from, to, k] of tall > 7.3 ? [[.05, .72, 1], [.24, .9, .9], [.46, 1, .72]] : [[.06, .8, 1], [.36, 1, .84]]) { const h = (to - from) * tall; plant.leaves(lump(q, grow.at.dark, { n: 6, rx: wide * k, ry: h * .84, jag: .14, peak: 1, keel: .19, rings: [[.52, .74], [.06, 1]], wobble: .12 }), pose(x, TOP + y + (from + (to - from) * .16) * tall, z, q() * 3), DARK); }
  }

  /* The stone with the names: the first of those that stand wherever a way divides. */
  yield;
  const S = STONE, face = -.44, far = id => Math.round(Math.hypot(LANDMARKS[id].x - S.x, LANDMARKS[id].z - S.z) / 10) * 10;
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
  const trees = [garden, east, low].map((k, i) => { const g = k.build(); g.name = ['hill trees', 'hill cypresses', 'hill bushes'][i]; return g; }), lines = trees.map(g => g.children.find(m => m.material.isShaderMaterial)), grown = yield* meadow();
  /** Down in the village nobody sees the black lines of the trees up here, and on the pier not a stalk of the grass. */
  const near = who => { for (const m of lines) m.visible = who.x > 80 - 40 * pixel.reach; grown.grass.visible = who.x > 80 - 90 * pixel.reach; };
  return { ...grown, basket, trees, seat, scope, near };
}
const shaded = hex => '#' + [1, 3, 5].map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * [.6, .58, .72][k]).toString(16).padStart(2, '0')).join('');
