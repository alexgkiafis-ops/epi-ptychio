/* The walls of the houses of the village, and of each only what one can see: nothing that stands in the ground beside it, and nothing where the next house stands against it. Without a
   graphics card what nobody sees costs as much as what one looks at: of the walls that was more than a quarter, and of what is left engine/sieve.js draws only what is not behind something.

     createWalls({ LANE, laneY, houses }) → {        LANE, laneY: the main street and its steps (room.js). houses: [x0, x1, z0, z1, top] of everything that may stand against another
       walls({ x0, x1, z0, z1 }, base, over)     a shape: the four walls from base up to over, with their picture where block() would put it
       footOf(side, at, a, c, base)              from how high on one sees the wall that looks to `side`, at x or z = at, from a to c. base: where it ends in any case
       shaded(base, over)                        a light for batch(): that of a wall which goes from base to over, for a piece of it. A little darker towards its foot, as if it were whole
       RAISED                                    the terraces the upper houses stand on, [x0, x1, z0, z1, y] */
import { shape } from '../../../engine/shapes.js';
import { bake } from './look.js';

const DIR = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] }, BANDS = 3;   /* BANDS: metres */

export function createWalls({ LANE, laneY, houses }) {
  /* How high the ground is beside a wall: the terraces the upper houses stand on, the platform, and the steps of the main street. */
  const RAISED = [[43.54, 58, -19, LANE.z0 - .04, 3.2], [44.04, 58, LANE.z1 + .04, 19, 3.2], [58, 68.4, -18.4, -6, 4.98], [58, 68.4, 6, 18.4, 4.98]];
  const level = (x, z) => x > 58 && x < 68.4 && Math.abs(z) < 6 ? 4.98 : z > LANE.z0 && z < LANE.z1 && x > LANE.x0 && x < LANE.x1 ? laneY(x) : RAISED.find(([a, c, d, e]) => x > a && x < c && z > d && z < e)?.[4] ?? 0;
  const footOf = (side, at, a, c, base) => { const [fx, fz] = DIR[side]; let low = Infinity; for (let i = 0; i <= 24; i++) { const v = a + (c - a) * (.004 + i / 24 * .992); low = Math.min(low, fx ? level(at + fx * .2, v) : level(v, at + fz * .2)); } return Math.max(base, low - .12); };
  const shaded = (base, over) => (n, [x, y, z]) => { const a = bake(n, [x, base, z]), c = bake(n, [x, over, z]), k = (y - base) / (over - base); return a.map((v, i) => v + (c[i] - v) * k); };
  function walls({ x0, x1, z0, z1 }, base, over, size = 3.2) {
    return shape(tri => {
      for (const side of 'NSEW') {
        const ew = side === 'E' || side === 'W', at = { N: z0, S: z1, E: x1, W: x0 }[side], [a, c] = ew ? [z0, z1] : [x0, x1], back = side === 'N' || side === 'E', foot = (from, to) => footOf(side, at, from, to, base);
        const P = (v, y) => [ew ? at : v, y, ew ? v : at, (back ? c - v : v - a) / size, (y - base) / size];
        /* l: from a to c below, and back above, round a convex piece. It is cut into bands at the same heights as every other wall, so that no corner of one lies on the edge of its neighbour: behind a
           parapet only the upper ones are left. corner: on which side a fan may begin: not where three points lie in one line */
        const band = (l, low, high) => [[low, 1], [high, -1]].reduce((l, [y, way]) => l.flatMap((p, i) => { const q = l[(i + 1) % l.length], u = (p[1] - y) * way, v = (q[1] - y) * way, k = u / (u - v); return [...u >= 0 ? [p] : [], ...u > 0 !== v > 0 && u && v ? [p.map((n, j) => j === 1 ? y : n + (q[j] - n) * k)] : []]; }), l);
        const face = (l, corner = a) => { if (back) l.reverse(); const across = p => ew ? p[2] : p[0], ys = l.map(p => p[1]), low = Math.min(...ys), high = Math.max(...ys);
          for (let y = Math.floor(low / BANDS) * BANDS; y < high - 1e-6; y += BANDS) { const q = band(l, y, y + BANDS), k = q.findIndex(p => Math.abs(across(p) - corner) < 1e-6), n = q.length; for (let i = 1; i + 1 < n; i++) tri(q[k], q[(k + i) % n], q[(k + i + 1) % n]); } };
        const by = ew && houses.find(n => Math.abs(n[side === 'E' ? 0 : 1] - at) < .01 && n[2] < c && n[3] > a), low = foot(a, c); if (!by || by[4] <= low) { face([P(a, low), P(c, low), P(c, over), P(a, over)]); continue; }
        /* the two strips beside the neighbour have a corner where his roof begins, or a dot of light would come through there */
        const from = Math.max(a, by[2]), to = Math.min(c, by[3]), roof = Math.min(by[4], over);
        if (from - a > .001) face([P(a, foot(a, from)), P(from, foot(a, from)), P(from, roof), P(from, over), P(a, over)]);
        if (c - to > .001) face([P(to, foot(to, c)), P(c, foot(to, c)), P(c, over), P(to, over), P(to, roof)], c);
        if (over - roof > .001) face([P(from, roof), P(to, roof), P(to, over), P(from, over)], from);
      }
    }, { flat: true });
  }
  return { RAISED, footOf, shaded, walls };
}
