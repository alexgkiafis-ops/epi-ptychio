/* The dipped bank and the orchards. Both feet and grass use the very same two triangles of each plot.
   The outside row meets the old triangles of the hill. */
import { terrain } from '../land/far/ground.js';
import { WHEEL, STREAM, POOL, gardenHeight, clamp, mix } from '../land/far/mill.js';

const xs = [-87.6, -66, -54, -48, -44, -41, -38, -35, -32, -29, ...Array.from({ length: 19 }, (_, i) => -26 + 3 * i), 35, 40, 50, 60, 70, 78, 83, 86, 89, 97, 104, 114, 134];
const zs = [-68, -48, -38, -28, ...Array.from({ length: 21 }, (_, i) => -25 + i * 3), 40, 48, 54];
const beside = (x, z, [a, b], [c, d]) => {
  const t = clamp(((x - a) * (c - a) + (z - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2));
  return Math.hypot(x - mix(a, c, t), z - mix(b, d, t));
};
function height(x, z) {
  const hill = terrain(x + WHEEL.x, z + WHEEL.z) ?? 1;
  /* The stream runs down from the hill. Its notch stops short of the join, or one sees
     through the bank under the higher, distant stretch of water. */
  if (z === zs[0]) return x < -48 ? 1 : hill;
  const bank = Math.max(...POOL.map(([a, b], i) => {
    const [c, d] = POOL[(i + 1) % POOL.length];
    return ((x - a) * (d - b) - (z - b) * (c - a)) / Math.hypot(d - b, c - a);
  }));
  const stream = Math.min(...STREAM.slice(1).map((p, i) => beside(x, z, STREAM[i], p)));
  const lip = Math.min(bank, stream - 3.2);
  if (lip < 1.4) return Math.max(-.25, 1.15 + (lip - 1.4) * .32);
  if (x < -48) return 1;
  return gardenHeight(x, z, hill);
}
const H = xs.map(x => zs.map(z => height(x, z)));
const cell = (list, v) => {
  let a = 0, b = list.length - 2;
  while (a < b) { const i = (a + b + 1) >> 1; if (list[i] > v) b = i - 1; else a = i; }
  return a;
};
export function ground(x, z) {
  const i = cell(xs, x), j = cell(zs, z), s = clamp((x - xs[i]) / (xs[i + 1] - xs[i])), t = clamp((z - zs[j]) / (zs[j + 1] - zs[j]));
  const a = H[i][j], b = H[i][j + 1], c = H[i + 1][j + 1], d = H[i + 1][j];
  return s < t ? a + (b - a) * t + (c - b) * s : a + (d - a) * s + (c - d) * t;
}
export function plots(draw) {
  const p = (i, j) => [xs[i], H[i][j], zs[j]];
  for (let i = 0; i + 1 < xs.length; i++) for (let j = 0; j + 1 < zs.length;) {
    let k = j + 1;
    while (k + 1 < zs.length && [i, i + 1].every(n => H[n][j] === H[n][k] && H[n][j] === H[n][k + 1])) k++;
    draw(p(i, j), p(i, k), p(i + 1, k), p(i + 1, j)); j = k;
  }
}
