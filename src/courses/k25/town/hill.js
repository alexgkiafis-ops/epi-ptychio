/* The terraces. The land below the houses rises in two retaining walls. Holes between houses are uphill lanes,
   apart from those on the sides of each main stair which lead into the arch below it. The ground does not end at a parapet. */
import { poly } from '../../../engine/physics.js';
import { bend, byName, PLOTS, STEPS, ROAD } from './plan.js';
import { flight, quad } from './kit.js';

export const ground = (x, z) => z <= 32 ? 3 : z >= 39 ? 1 : 1 + (39 - z) * 2 / 7;
const banks = [-60, -48, -36, -24, -12, 0, 12, 24, 36, 48, 60];
export function terraces(t, solids) {
  function strip(a, b, near, end, y, back, tint, mat, size, base) {
    const A = [a, y, near(a)], B = [b, y, near(b)], C = [b, back, end(b)], D = [a, back, end(a)];
    t.put(quad(A, B, C, D, [a / size, -near(a) / size, b / size, -end(a) / size]), tint, mat);
    if (base !== undefined) solids.push(poly([A, B, C, D].map(([x, , z]) => [x, z]), base, y));
  }
  const bank = (a, b, start, end, y, back, tint, mat = 'flag', size = 3, base) => strip(a, b, () => start, () => end, y, back, tint, mat, size, base);
  bank(-73, 76, 94, 39, 1, 1, '#ded889', 'grass', 5);
  bank(-73, 73, 39, 32, 1, 3, '#e5e5bb', 'grass', 4);
  for (const [i, a] of banks.slice(0, -1).entries()) {
    const b = banks[i + 1], at = d => x => d + bend(x);
    strip(a, b, () => 32, at(24.3), 3, 3, '#b7b465', 'grass', 5);
    for (const [j, [z, y]] of STEPS.entries()) {
      const wall = z - 9;
      strip(a, b, at(z + (j ? 4.4 : 5)), at(wall), y, y, j ? '#e5c9ab' : '#f1cc92', 'pave', 2.4, j ? 3 : undefined);
      t.put(quad([a, y, at(wall)(a)], [b, y, at(wall)(b)], [b, y + 5.5, at(wall)(b)], [a, y + 5.5, at(wall)(a)], [0, 0, 4, 2]), '#c6a988', 'stone');
      if (j) strip(a, b, at(wall), () => -23, 14, 14, '#f3d9ac', 'flag', 3, 3);
    }
    bank(a, b, -23, -29.5, 14, 15.3, '#eac89b');
    bank(a, b, -29.5, -82, 15.3, 15.3, '#eac89b', 'pave', 2.5, 3);
  }
  /* Behind the clock the paving rises a little to the crown of the hill. */
  for (let i = 0; i < 10; i++) t.solid(0, 3, -23 - (i + .5) * .65, 120, 11 + (i + .5) * .13, .65);
  for (const [z, y] of STEPS) {
    flight(t.turn(0, y, z), 3.5, 9, 5.5, { open: true });
    for (const s of [-1, 1]) for (const [i, [, a]] of PLOTS.slice(0, -1).entries()) {
      const b = PLOTS[i + 1][0], x = s * (a + b) / 2;
      if (s < 0 && y > 3 && i < 2) continue;
      const lane = t.street({ x, z: z + bend(x), k: s * (bend(b) - bend(a)) / (b - a) });
      lane.put(quad([-.9, y, 0], [.9, y, 0], [.9, y + 5.5, -9], [-.9, y + 5.5, -9], [0, 0, 1, 5]), '#efd2a6', 'pave');
      for (let j = 0; j < 32; j++) lane.solid(0, y, -(j + .5) * 9 / 32, b - a, 5.5 * (j + .5) / 32, 9 / 32);
    }
  }
  /* Up the back of the clock. The long pair of ramps starts just clear of its north wall.
     Each reaches the penultimate row, where a stair along the gap leads to the very last roofs. */
  for (const s of [-1, 1]) {
    const name = s < 0 ? 'westBack' : 'eastBack', a = byName(name + '50'), b = byName(name + '60');
    const f = t.turn(1.73 * s, 15.3, -36), h = a.top - 15.3, n = Math.ceil(h / .194);
    f.put(quad([-1.27, 0, 0], [1.27, 0, 0], [1.27, h, -16], [-1.27, h, -16], [0, 0, 1, 8]), '#eec288', 'pave');
    for (const k of [-1, 1]) {
      const x = 1.27 * k, p = [x, 0, 0], q = [x, 0, -16], r = [x, h, -16];
      f.put(quad(...(k > 0 ? [p, q, r, r] : [q, p, r, r]), [0, 0, 6, 6]), '#cd9166', 'stone');
      f.beam(p, r, .18, '#fcce8b');
    }
    for (let j = 0; j < n; j++) f.solid(0, 0, -(j + .5) * 16 / n, 2.54, (j + .5) * h / n, 16 / n);
    f.rect(0, 0, -17, 2.54, h, 2, '#c49c71', 'stone'); f.solid(0, 0, -17, 2.54, h, 2);
    flight(t.turn(s * 1.18, a.top, -54), 1.64, 7, b.top - a.top, { open: true });
    t.rect(s * 1.18, b.top - .32, -62, 1.64, .32, 2, '#daa970', 'stone');
    t.solid(s * 1.18, b.top - .32, -62, 1.64, .32, 2);
  }
  /* A running jump off the highest roof carries a little over thirteen metres. Leave a walk
     at least that wide around the houses. On the steps the coping climbs four metres ahead of
     the paving, so even jumping downhill along the wall one lands this side of it. */
  for (const s of [-1, 1]) {
    const x = 66.25 * s, w = 12.5;
    for (const [front, back, y] of [[32, -8.6, 3], [-8.6, -22, 8.5], [-22, -82, 14]]) {
      t.rect(x, .5, (front + back) / 2, w, y - .5, front - back, '#c6af8a', 'stone');
      t.solid(x, .5, (front + back) / 2, w, y - .5, front - back);
      if (y > 3) flight(t.turn(x, y - 5.5, front + 11), w, 11, 5.5);
    }
    flight(t.turn(x, 14, -23), w, 6.5, 1.3);
    t.rect(x, 14, -55.75, w, 1.3, 52.5, '#d7bd99', 'flag');
    t.solid(x, 14, -55.75, w, 1.3, 52.5);
    const coping = [[32, 4.3], [6.4, 4.3], [-4.6, 9.8], [-7, 9.8], [-18, 15.3], [-19, 15.3], [-25.5, 16.6], [-82, 16.6]];
    for (let i = 1; i < coping.length; i++) {
      const [a, low] = coping[i - 1], [b, high] = coping[i], side = s * 72.5;
      const p = [side, .5, a], q = [side, .5, b], u = [side, low, a], v = [side, high, b];
      t.put(quad(...(s < 0 ? [p, q, v, u] : [q, p, u, v]), [0, 0, (a - b) / 2, high / 2]), '#dab087', 'stone');
      const n = Math.ceil((high - low) / .2) || 1;
      for (let j = 0; j < n; j++) t.solid(side, 1, a + (b - a) * (j + .5) / n, .48, low + (high - low) * (j + .5) / n - 1, (a - b) / n);
      t.beam(u, v, .3, '#ffe3b4');
    }
  }
  t.rect(0, 0, -82.2, 145.4, 16.6, .4, '#a98b72', 'stone'); t.solid(0, 0, -82.2, 145.4, 16.6, .4);
  /* Road from the bridge. The mitres of the bends are shared, so the two sides meet even on the short rise at the trough. */
  const path = [...ROAD.slice(0, 5), [2, 39], [0, 34], [0, 32], [0, 24.3]];
  let last;
  for (const [i, [x, z]] of path.entries()) {
    const [a, b] = path[i - 1] ?? [64, 97], [c, d] = path[i + 1] ?? [0, 20], l = Math.hypot(a - c, b - d);
    const p = [-1, 1].map(s => {
      const v = z >= 39 && z <= 44 || z === 94 ? z : z - s * (a - c) / l * 1.8;
      return [x + s * (b - d) / l * 1.8, ground(x, v) + .04, v];
    });
    if (last) t.put(quad(...last, p[1], p[0], [0, 0, 1, Math.hypot(a - x, b - z) / 4]), '#fff1c8', 'road');
    last = p;
  }
}
