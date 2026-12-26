/* The terraces. The land below the houses rises in two retaining walls. Holes between houses are uphill lanes,
   apart from those on the sides of each main stair which lead into the arch below it. The ground does not end at a parapet.
   Paved as the station is: the streets in setts of 45 cm, the square in flags, the walls that hold the hill in cut stone in courses of 40 cm, all in the colours of the plain. */
import { poly } from '../../../engine/physics.js';
import { bend, byName, PLOTS, STEPS, ROAD } from './plan.js';
import { PALE, SETTS, STONE, WALL, flight, quad } from './kit.js';

const FLAGS = 1.7, LIGHT = '#fff6e4', WORN = '#f3e2c9';

export const ground = (x, z) => z <= 32 ? 3 : z >= 39 ? 1 : 1 + (39 - z) * 2 / 7;
const banks = [-60, -48, -36, -24, -12, 0, 12, 24, 36, 48, 60];
export function terraces(t, solids) {
  function strip(a, b, near, end, y, back, tint, mat, size, base) {
    const A = [a, y, near(a)], B = [b, y, near(b)], C = [b, back, end(b)], D = [a, back, end(a)];
    t.put(quad(A, B, C, D, [a / size, -near(a) / size, b / size, -end(a) / size]), tint, mat);
    if (base !== undefined) solids.push(poly([A, B, C, D].map(([x, , z]) => [x, z]), base, y));
  }
  const bank = (a, b, start, end, y, back, tint, mat = 'flag', size = FLAGS, base) => strip(a, b, () => start, () => end, y, back, tint, mat, size, base);
  bank(-73, 76, 94, 39, 1, 1, '#fff2d2', 'grass', 3.2);
  bank(-73, 73, 39, 32, 1, 3, '#fff6dc', 'grass', 3.2);
  for (const [i, a] of banks.slice(0, -1).entries()) {
    const b = banks[i + 1], at = d => x => d + bend(x);
    strip(a, b, () => 32, at(24.3), 3, 3, '#f4efc8', 'grass', 3.2);
    for (const [j, [z, y]] of STEPS.entries()) {
      const wall = z - 9;
      strip(a, b, at(z + (j ? 4.4 : 5)), at(wall), y, y, '#ffffff', 'pave', SETTS, j ? 3 : undefined);
      t.put(quad([a, y, at(wall)(a)], [b, y, at(wall)(b)], [b, y + 5.5, at(wall)(b)], [a, y + 5.5, at(wall)(a)], [a / WALL, y / WALL, b / WALL, (y + 5.5) / WALL]), STONE, 'stone');
      if (j) strip(a, b, at(wall), () => -23, 14, 14, LIGHT, 'flag', FLAGS, 3);
    }
    bank(a, b, -23, -29.5, 14, 15.3, LIGHT);
    bank(a, b, -29.5, -82, 15.3, 15.3, '#ffffff', 'pave', SETTS, 3);
  }
  /* Behind the clock the paving rises a little to the crown of the hill. */
  for (let i = 0; i < 10; i++) t.solid(0, 3, -23 - (i + .5) * .65, 120, 11 + (i + .5) * .13, .65);
  for (const [z, y] of STEPS) {
    flight(t.turn(0, y, z), 3.5, 9, 5.5, { open: true, edge: true });
    for (const s of [-1, 1]) for (const [i, [, a]] of PLOTS.slice(0, -1).entries()) {
      const b = PLOTS[i + 1][0], x = s * (a + b) / 2;
      if (s < 0 && y > 3 && i < 2) continue;
      const lane = t.street({ x, z: z + bend(x), k: s * (bend(b) - bend(a)) / (b - a) });
      lane.put(quad([-.9, y, 0], [.9, y, 0], [.9, y + 5.5, -9], [-.9, y + 5.5, -9], [0, 0, 1, Math.hypot(9, 5.5) / SETTS]), '#ffffff', 'pave');
      for (let j = 0; j < 32; j++) lane.solid(0, y, -(j + .5) * 9 / 32, b - a, 5.5 * (j + .5) / 32, 9 / 32);
    }
  }
  /* Up the back of the clock. The long pair of ramps starts just clear of its north wall.
     Each reaches the penultimate row, where a stair along the gap leads to the very last roofs. */
  for (const s of [-1, 1]) {
    const name = s < 0 ? 'westBack' : 'eastBack', a = byName(name + '50'), b = byName(name + '60');
    const f = t.turn(1.73 * s, 15.3, -36), h = a.top - 15.3, n = Math.ceil(h / .194);
    f.put(quad([-1.27, 0, 0], [1.27, 0, 0], [1.27, h, -16], [-1.27, h, -16], [0, 0, 2.54 / SETTS, Math.hypot(16, h) / SETTS]), '#ffffff', 'pave');
    for (const k of [-1, 1]) {
      const x = 1.27 * k, p = [x, 0, 0], q = [x, 0, -16], r = [x, h, -16];
      f.put(quad(...(k > 0 ? [p, q, r, r] : [q, p, r, r]), [0, 0, 16 / WALL, h / WALL]), STONE, 'stone');
      f.beam(p, r, .18, PALE);
    }
    for (let j = 0; j < n; j++) f.solid(0, 0, -(j + .5) * 16 / n, 2.54, (j + .5) * h / n, 16 / n);
    f.rect(0, 0, -17, 2.54, h, 2, STONE, 'stone', true); f.solid(0, 0, -17, 2.54, h, 2);
    flight(t.turn(s * 1.18, a.top, -54), 1.64, 7, b.top - a.top, { open: true });
    t.rect(s * 1.18, b.top - .32, -62, 1.64, .32, 2, STONE, 'stone', true);
    t.solid(s * 1.18, b.top - .32, -62, 1.64, .32, 2);
  }
  /* A running jump off the highest roof carries a little over thirteen metres. Leave a walk
     at least that wide around the houses. On the steps the coping climbs four metres ahead of
     the paving, so even jumping downhill along the wall one lands this side of it. */
  for (const s of [-1, 1]) {
    const x = 66.25 * s, w = 12.5;
    for (const [front, back, y] of [[32, -8.6, 3], [-8.6, -22, 8.5], [-22, -82, 14]]) {
      t.rect(x, .5, (front + back) / 2, w, y - .5, front - back, STONE, 'stone');
      t.solid(x, .5, (front + back) / 2, w, y - .5, front - back);
      if (y > 3) flight(t.turn(x, y - 5.5, front + 11), w, 11, 5.5);
    }
    flight(t.turn(x, 14, -23), w, 6.5, 1.3);
    t.rect(x, 14, -55.75, w, 1.3, 52.5, WORN, 'stone');
    t.solid(x, 14, -55.75, w, 1.3, 52.5);
    const coping = [[32, 4.3], [6.4, 4.3], [-4.6, 9.8], [-7, 9.8], [-18, 15.3], [-19, 15.3], [-25.5, 16.6], [-82, 16.6]];
    for (let i = 1; i < coping.length; i++) {
      const [a, low] = coping[i - 1], [b, high] = coping[i], side = s * 72.5;
      const p = [side, .5, a], q = [side, .5, b], u = [side, low, a], v = [side, high, b];
      t.put(quad(...(s < 0 ? [p, q, v, u] : [q, p, u, v]), [0, 0, (a - b) / WALL, high / WALL]), STONE, 'stone');
      const n = Math.ceil((high - low) / .2) || 1;
      for (let j = 0; j < n; j++) t.solid(side, 1, a + (b - a) * (j + .5) / n, .48, low + (high - low) * (j + .5) / n - 1, (a - b) / n);
      t.beam(u, v, .3 + (i % 2) * .012, PALE);   /* one a hair thicker than the next: where two meet their sides are not in one plane */
    }
  }
  t.rect(0, 0, -82.2, 145.4, 16.6, .4, STONE, 'stone'); t.solid(0, 0, -82.2, 145.4, 16.6, .4);
  /* Road from the bridge. The mitres of the bends are shared, so the two sides meet even on the short rise at the trough. */
  const path = [...ROAD.slice(0, 5), [2, 39], [0, 34], [0, 32], [0, 24.3]];
  let last;
  for (const [i, [x, z]] of path.entries()) {
    const [a, b] = path[i - 1] ?? [64, 97], [c, d] = path[i + 1] ?? [0, 20], l = Math.hypot(a - c, b - d);
    const p = [-1, 1].map(s => {
      const v = z >= 39 && z <= 44 || z === 94 ? z : z - s * (a - c) / l * 1.8;
      return [x + s * (b - d) / l * 1.8, ground(x, v) + .04, v];
    });
    if (last) t.put(quad(...last, p[1], p[0], [0, 0, 1, Math.hypot(a - x, b - z) / 4]), '#fff3d6', 'road');
    last = p;
  }
}
