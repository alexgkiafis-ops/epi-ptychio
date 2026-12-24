/* The hill over the village (docs/world.md, moment 2): where one wakes up. A flat top with tall grass, a pine with a stone bench round it, a small
   white chapel and a dry wall at the sides; in the west the slope with its terraces, and the path that comes down to the balcony. Nothing stands
   there for the camera: everything behind it is the real country (land/country.js), and the slope is walked on wherever one likes.
   x east, z south, y up, in the metres of the coast.

     ground(x, z)      how high the hill is there, exactly as it is drawn, or undefined where it is not: world.ground of the coast (physics.js)
     PATH              [x, y, z] of its corners, from the top down to the balcony. slopeWalk: the same for whoever walks it, with the steps into the square
     PINE CHAPEL STONE WAKE BENCH     where things stand. WAKE: { x, z, y, yaw } where he lies, BENCH: where grandma sits, seat: how high
     LYING             { from, at }: what he sees with his cheek in the grass, for a still picture
     inShade(x, z)     under the pine and behind the chapel
     createHill({ b, slim, put, solids, mat, T, game }) → { grass, tick(time) }     puts it all into the still picture of room.js. grass: a mesh for the scene */
import * as THREE from 'three';
import { batch, flat } from '../../../engine/batch.js';
import { dice, sheet, texture } from '../../../engine/paint.js';
import { circle, turned } from '../../../engine/physics.js';
import { block, loft, pose, shape } from '../../../engine/shapes.js';
import { card } from '../../../world/kit.js';
import { LANDMARKS, SHAPES, heightAt } from '../land/country.js';
import { C } from './look.js';

const TAU = Math.PI * 2, clamp = v => Math.max(0, Math.min(1, v)), soft = k => { k = clamp(k); return k * k * (3 - 2 * k); }, lerp = (a, b, k) => a + (b - a) * k;
const TOP = 17, FOOT = 5, EDGE = 80, LOW = 69;

export const PATH = [[79.3, 17, -.6], [75.5, 12, -7.6], [71.6, 7.6, 3.6], [69, 5.15, .4], [67, 5, 0]];
export const slopeWalk = [[79.4, .4], [75.5, -7.6], [71.6, 3.6], [68.8, .3], [59, 0], [44, 0], [27.4, -1]].map(([x, z]) => ({ x, z }));
export const PINE = { x: 82, z: 4, r: .42 }, CHAPEL = { x: 88, z: -4.4 }, STONE = { x: 67.2, z: -3.2 };
export const WAKE = { x: 81.2, z: 1.1, y: TOP, yaw: -Math.PI / 2 }, BENCH = { x: 80.72, z: 4.1, y: TOP, yaw: -Math.PI / 2 - .35, seat: .45 };
export const LYING = { from: { x: 82, y: TOP + .42, z: 1.15 }, at: { x: 40, y: TOP + 1.2, z: -3.6 }, across: 1 };

/* ---------- The ground ---------- */
/** How far a point is from the path, and how high the path is beside it. */
function along(x, z) {
  let d = Infinity, y = 0;
  for (let i = 0; i + 1 < PATH.length; i++) {
    const [ax, ay, az] = PATH[i], [bx, by, bz] = PATH[i + 1], dx = bx - ax, dz = bz - az, k = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)), e = Math.hypot(x - ax - dx * k, z - az - dz * k);
    if (e < d) { d = e; y = lerp(ay, by, k); }
  }
  return { d, y };
}
const bumps = (x, z) => .14 * Math.sin(x * 1.1 + z * .7) + .1 * Math.sin(z * 1.9 - x * .6);
function made(x, z) {
  const k = (x - LOW) / (EDGE - LOW), own = FOOT + (TOP - FOOT) * lerp(clamp(k), soft(k), .4), far = heightAt(x, z), beside = clamp((Math.abs(z) - 13) / 9);
  let y = x >= EDGE + 3 ? far : lerp(Math.min(far, own), far, beside);
  if (x >= EDGE && x < 96 && Math.abs(z) < 12) y = TOP;
  if (x < 71 && Math.abs(z) < 11) y = Math.max(y, FOOT);
  if (x > LOW + 1) y += bumps(x, z) * (x > EDGE ? .45 : 1);
  const p = along(x, z);
  if (x < 79.5) y = lerp(p.y, y, soft((p.d - 1.1) / 1.6));
  return x <= 68 && Math.abs(z) < 11 ? FOOT : y;
}
const run = (a, b, step) => Array.from({ length: Math.round((b - a) / step) }, (_, i) => a + i * step);
const XS = [56, 62, ...run(68, 98, 1.5), 98, 104], ZS = [-50, -42, -34, -26, ...run(-18, 18, 1.5), 18, 26, 34, 42, 50];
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
    const y = ground(x, z) - .04, a = r() * Math.PI, u = poppies ? .5 : 0, w = .62 * size, h = .74 * size * (.8 + r() * .4), warm = inShade(x, z) ? '#8f8a86' : ['#fff3d6', '#ffe6c0', '#f6e2c8'][Math.floor(r() * 3)];
    for (const t of [a, a + 1.5]) { const c = Math.cos(t) * w, s = Math.sin(t) * w; k.add(card([x - c, y, z - s], [x + c, y, z + s], [x + c, y + h, z + s], [x - c, y + h, z - s], [u + .005, .01, u + .495, .99]), m, { tint: warm, lit: false }); }
  };
  const bare = (x, z) => along(x, z).d < 1.05 || Math.hypot(x - PINE.x, z - PINE.z) < 1.9 || Math.abs(x - CHAPEL.x) < 3.4 && Math.abs(z - CHAPEL.z) < 2.6 || Math.hypot(x - WAKE.x, (z - WAKE.z) * 1.4) < .95 || x > 78 && x < 81.4 && Math.abs(z - lerp(1.1, .75, (81.4 - x) / 3)) < .5 || Math.hypot(x - BENCH.x, z - BENCH.z) < 1;
  /* It grows in patches: thick where the ground is low, and most of it at the edge that looks to the sea. */
  for (let n = 0; n < 275; n++) {
    const x = 70.5 + r() * 25, z = -10.2 + r() * 20.4, thick = .5 + .5 * Math.sin(x * .8 + 1) * Math.sin(z * .7);
    if (bare(x, z) || r() > (x < 80 ? .34 + thick * .3 : .22 + thick * .55)) continue;
    tuft(x, z, .75 + r() * .55, r() < .16);
  }
  /* Where he lies: a few stalks right before his eyes. */
  for (const [x, z, size, p] of [[80.3, -.1, .8, 1], [79.9, .55, .62, 0], [80.1, 2.05, .85, 0], [79.5, 1.5, .55, 0], [79.4, 2.6, .8, 1], [79.2, -.7, .7, 0], [80.6, 2.75, .7, 0]]) tuft(x, z, size, p);
  const g = k.build(); g.name = 'meadow';
  return { grass: g, tick(t) { time.value = t; } };
}

/* ---------- Everything on it ---------- */
const BASKET = Math.PI - .62;
export function createHill({ b, slim, put, solids, mat, T, game }) {
  const hide = { cam: false }, r = dice(31), soil = flat(texture((() => {
    const s = sheet(64, 64), g = s.getContext('2d'), q = dice(3); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 64);
    for (let i = 0; i < 620; i++) { g.fillStyle = ['#e9e2cf', '#d5cdb4', '#fffdf2', '#c4bd9f'][Math.floor(q() * 4)]; g.fillRect(Math.floor(q() * 64), Math.floor(q() * 64), 1, 1 + Math.floor(q() * 3)); }
    return s;
  })()));
  soil.name = 'hill';
  const GREEN = ['#a9a458', '#b3a75c', '#9d9c54', '#bdae62'], EARTH = ['#d9a777', '#d2a074'], ROCK = ['#c9a383', '#c29a7c'];
  for (let i = 0; i + 1 < XS.length; i++) for (let j = 0; j + 1 < ZS.length; j++) {
    if (skipped(i, j)) continue;
    const p = (a, c) => [XS[a], H[a][c], ZS[c], XS[a] / 2.4, -ZS[c] / 2.4], tri = q => {
      const x = (q[0][0] + q[1][0] + q[2][0]) / 3, z = (q[0][2] + q[1][2] + q[2][2]) / 3, far = Math.abs(z) > 18 || x > 97, d = along(x, z).d, high = Math.max(...q.map(v => v[1])) - Math.min(...q.map(v => v[1]));
      const tint = d < .95 ? EARTH[(i + j) % 2] : !far && high > 2.05 ? ROCK[(i + j) % 2] : GREEN[Math.floor(r() * 4)];
      b.add(shape(t => t(...q), { flat: true }), soil, { tint: inShade(x, z) ? shaded(tint) : tint });
    };
    tri([p(i, j), p(i, j + 1), p(i + 1, j)]); tri([p(i + 1, j), p(i, j + 1), p(i + 1, j + 1)]);
  }
  /** A wall of loose stones along points [x, z]: it follows the ground. over: how high it is above the higher side. */
  const drywall = (points, { over = 1, thick = .42, tint = '#e8cdb8', keep = 0 } = {}) => {
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, az] = points[i], [bx, bz] = points[i + 1], len = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / len * thick / 2, nz = (bx - ax) / len * thick / 2;
      const top = (x, z) => Math.max(ground(x + nx, z + nz) ?? 0, ground(x - nx, z - nz) ?? 0) + over, low = (x, z) => Math.min(ground(x + nx, z + nz) ?? 0, ground(x - nx, z - nz) ?? 0) - .3, u = len / 1.6;
      const [a0, a1, b0, b1] = [low(ax, az), top(ax, az), low(bx, bz), top(bx, bz)], v = y => y / 1.6;
      /* The low ones on the slope do not stop the camera: right before the lens they go away in squares. */
      (keep ? b : slim).add(shape(t => {
        for (const s of [1, -1]) { const A = [ax + nx * s, az + nz * s], B = [bx + nx * s, bz + nz * s], q = [[A[0], a0, A[1], 0, v(a0)], [B[0], b0, B[1], u, v(b0)], [B[0], b1, B[1], u, v(b1)], [A[0], a1, A[1], 0, v(a1)]]; if (s > 0) { t(q[0], q[1], q[2]); t(q[0], q[2], q[3]); } else { t(q[1], q[0], q[3]); t(q[1], q[3], q[2]); } }
        const q = [[ax + nx, a1, az + nz, 0, 0], [bx + nx, b1, bz + nz, u, 0], [bx - nx, b1, bz - nz, u, .26], [ax - nx, a1, az - nz, 0, .26]]; t(q[0], q[1], q[2]); t(q[0], q[2], q[3]);
        for (const [x, z, lo, hi, s] of [...i ? [] : [[ax, az, a0, a1, 1]], ...i + 2 < points.length ? [] : [[bx, bz, b0, b1, -1]]]) { const e = [[x - nx * s, lo, z - nz * s, 0, v(lo)], [x + nx * s, lo, z + nz * s, .26, v(lo)], [x + nx * s, hi, z + nz * s, .26, v(hi)], [x - nx * s, hi, z - nz * s, 0, v(hi)]]; t(e[0], e[1], e[2]); t(e[0], e[2], e[3]); }
      }, { flat: true }), keep ? mat.flag : mat.thinFlag, { tint, line: true });
      solids.push(turned((ax + bx) / 2, (az + bz) / 2, len + .06, thick, -Math.atan2(bz - az, bx - ax), Math.min(a0, b0), Math.max(a1, b1) + keep, hide));
    }
  };
  const line = (x0, z0, x1, z1, n) => Array.from({ length: n + 1 }, (_, i) => [lerp(x0, x1, i / n), lerp(z0, z1, i / n)]);
  /* The terraces: three of them, with a gap wherever the path goes through. */
  for (const [x, z0, z1] of [[73.4, -10.2, -5.6], [73.7, .6, 10.2], [76.4, 1.6, 10.2], [78.2, -10.2, -7.6], [78.6, 3.6, 10.2]]) drywall(line(x, z0, x + .35, z1, Math.round((z1 - z0) / 1.8)), { over: .26, thick: .4 });
  /* Round the top and down both sides: nobody falls off the back of the hill. */
  drywall(line(68.4, -10.9, 80, -10.9, 5), { keep: 1.2 }); drywall(line(80, -10.9, 95.5, -10.9, 5), { keep: 1.2 }); drywall(line(68.4, 10.9, 80, 10.9, 5), { keep: 1.2 }); drywall(line(80, 10.9, 95.5, 10.9, 5), { keep: 1.2 }); drywall(line(95.5, -10.9, 95.5, 10.9, 7), { keep: 1.2 });
  drywall([[68.35, -10.9], [68.35, -6.3]], { over: 1, keep: 1 }); drywall([[68.35, 6.3], [68.35, 10.9]], { over: 1, keep: 1 });
  /* Prickly pears on the walls. */
  const pear = (x, z, s) => { const y = ground(x, z) + .5; for (const [dx, dy, dz, w, h, t] of [[0, 0, 0, .5, .8, .3], [.35, .55, .1, .36, .6, 1.3], [-.3, .6, -.1, .38, .62, -.7], [.1, 1.05, .1, .3, .48, .2]]) b.add(loft([[0, w * .3, .07], [h * .45, w * .5, .1], [h, w * .2, .05]], 5), mat.plain, { at: pose(x + dx * s, y + dy * s - .2, z + dz * s, t, s), tint: dy > .5 ? '#7f9a5c' : '#6c8a55', line: true }); };
  for (const [x, z, s] of [[72, -11.5, 1.1], [77.6, -11.6, 1.3], [84, -11.6, 1], [90.5, -11.5, 1.3], [74.6, 11.6, 1.2], [83.5, 11.6, 1.3], [89, 11.5, 1]]) pear(x, z, s);

  /* The pine: old, bent a little to the east by the wind from the sea, wide and flat on top. */
  const P = PINE, py = ground(P.x, P.z);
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
  for (let i = 0; i < 9; i++) { const a = r() * TAU, d = 1.9 + r() * 2.4, x = P.x + 1 + Math.cos(a) * d, z = P.z + Math.sin(a) * d; if (Math.abs(z - WAKE.z) < 1 && x < WAKE.x + 1) continue; b.add(loft([[0, .05], [.06, .08], [.15, .02]], 5), mat.plain, { at: pose(x, ground(x, z), z, a), tint: '#8a5a3a' }); }

  /* The chapel, the shape that all the country sees, with what one sees only from near: a step, a frame round the door, a bell, a lamp in its niche. */
  const K = CHAPEL, ky = ground(K.x, K.z);
  for (const p of SHAPES.chapel()) b.add(p.s, mat.plain, { at: pose(K.x, ky, K.z), tint: p.tint, line: true });
  const thing = (x0, x1, y0, y1, z0, z1, tint, line = false) => b.add(block(x0, x1, y0, y1, z0, z1, { size: 0 }), mat.plain, { at: pose(K.x, ky, K.z), tint, line });
  thing(-3.9, -3, -.3, .14, -1.1, 1.1, '#f0dccb', true); thing(-2.72, -2.6, 0, 2.12, -.62, -.5, '#fff8ee'); thing(-2.72, -2.6, 0, 2.12, .5, .62, '#fff8ee'); thing(-2.72, -2.6, 2, 2.14, -.62, .62, '#fff8ee');
  thing(-2.68, -2.62, .95, 1.07, .28, .38, C.bronze); thing(-3.04, -2.98, 1.25, 1.75, .66, .86, '#4b3a4c'); thing(-3.06, -3, 1.3, 1.42, .71, .81, C.glow); thing(-3.02, -2.97, 3.35, 4.05, -.34, .34, '#7a4a5c');
  b.add(loft([[0, .2], [.12, .17], [.34, .08], [.4, .03]], 7), mat.plain, { at: pose(K.x - 3.02, ky + 3.46, K.z), tint: C.bronze, line: true });
  solids.push(turned(K.x, K.z, 5.4, 3.9, 0, ky - 1, ky + 4.6), turned(K.x - 2.8, K.z, .5, 1.9, 0, ky - 1, ky + 4.5));
  put(T.pot(), K.x - 3.4, ky, K.z + 1.35); put(T.pot('#ffd772'), K.x - 3.35, ky, K.z - 1.4, 0, .85); put(T.bench(1.7), K.x + .4, ky, K.z + 2.35); solids.push(turned(K.x + .4, K.z + 2.35, 1.7, .5, 0, ky, ky + .47, hide));

  /* Two olives on the terraces, and dark trees behind the wall in the east. */
  for (const [x, z, size, lean] of [[75.2, 6.4, 1, .25], [71.9, 8.2, .9, .3], [79.8, -8.6, 1.05, .2]]) { const y = ground(x, z) - .1; put(T.tree('olive', size, lean), x, y, z, x); solids.push(circle(x, z, .24, y, y + 1.6, hide), circle(x, z, 1.3 * size, y + 1, y + 3.2, { veil: true })); }
  for (const [x, z, s] of [[98.2, -8, 1], [99, -2.6, 1.25], [98, 3, 1.05], [99.4, 8, 1.2], [92, 14.5, 1.1], [84, -15, 1.2], [96, -14.5, 1]]) { const y = ground(x, z) ?? heightAt(x, z); b.add(loft([[0, .22], [1.2, .18]], 5), mat.plain, { at: pose(x, y - .2, z), tint: C.bark }); b.add(loft([[.8, .9 * s], [1.6, 1.25 * s], [4.6 * s, .55 * s], [6.4 * s, .06]], 7), mat.plain, { at: pose(x, y, z, x), tint: x % 2 > 1 ? '#5c7f50' : '#547548', line: true }); }

  /* Flat stones where the path is steepest. */
  for (const [i, n] of [[0, 9], [2, 5]]) for (let k = 0; k < n; k++) {
    const [ax, , az] = PATH[i], [bx, , bz] = PATH[i + 1], t = .12 + .8 * k / (n - 1), x = lerp(ax, bx, t), z = lerp(az, bz, t);
    slim.add(block(-.62, .62, -.25, .05, -.2, .2, { size: 1.6 }), mat.thinFlag, { at: pose(x, ground(x, z), z, Math.atan2(bx - ax, bz - az) + (r() - .5) * .3), tint: '#f2dcc8', line: true });
  }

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
