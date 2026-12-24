/* What the professor drew becomes the country (docs/world.md, «Πώς έρχεται ο ύπνος», 4): the strokes that he took along on his eyelids, on their way from the
   blackboard to what they were drawn after. The line stretches from one side of the picture to the other, and out of it grows the land, from the tower outwards, as it
   really stands there. The box stands on it all the while and gets as narrow as the tower, and its two lamps become two marks on the two lamps of the tower.
   Arithmetic only: test/ridge.test.js goes through every picture of it.

     country(board, view, place, t) → [the line to the left, the line to the right, the box, ΝΑΙ, ΟΧΙ] for eyes.marks (class/eyes.js)
        board    [line, box, ΝΑΙ, ΟΧΙ] as class/index.js left them: SKETCH of class/board.js as he saw it
        view     { camera, width, height }: it is asked every time, so the strokes are right however wide the window is and whatever the camera does
        place    { up(yaw), point(id, high) }: the edge of the land (land/ridge.js) and where the tower and its lamps are (land/country.js), in the metres of the place
        t        0 as on the board … 1 over the real things */
import { between, seen, thick } from '../class/eyes.js';

const FAR = 1e3, END = 1.05;                       /* END: the line runs out of the picture on both sides, a little further than its edge */
const NO = 0, YES = -8.3;                          /* where its lamps hang: metres north and south of the middle of the tower (SHAPES.tower of country.js) */
/* The box when it has arrived: metres to the south of the tower's middle, and over its foot. As wide below as the lamps with some air need it, and closed over the mast. */
const FOOT = 16, TENT = [[9.6, 60], [5, 112], [0, 121], [-5, 112], [-9.6, 60]], FINE = .6;   /* FINE: its strokes are thinner in the end, or they would hide the tower */
const mix = (a, b, k) => a + (b - a) * k, part = (t, from, to) => { const k = Math.max(0, Math.min(1, (t - from) / (to - from))); return k * k * (3 - 2 * k); };

export function country([line, box, ...rings], { camera, width, height }, { up, point }, t) {
  const lens = seen(camera), look = p => lens(p) ?? [.5, .5], e = camera.matrixWorld.elements, wide = Math.tan(camera.fov * Math.PI / 360) * camera.aspect;
  /* First it stretches, and before it has got there the land begins to grow: q is how far it is from the tower, 0 to 1. */
  const there = part(t, 0, .66), grown = q => part(t, .3 + .2 * q, .8 + .2 * q);
  /** The edge of the land where x is −1 to 1 across the picture, at so much of its height. */
  const land = (x, k) => { const dx = e[0] * x * wide - e[8], dz = e[2] * x * wide - e[10], d = Math.hypot(dx, dz) / FAR; return look({ x: e[12] + dx / d, y: e[13] + up(Math.atan2(dx, dz)) * k * FAR, z: e[14] + dz / d }); };
  const at = (id, south, high) => { const p = point(id, high); return look({ x: p.x, y: p.y, z: p.z + south }); };
  const feet = [FOOT, -FOOT].map(z => at('tower', z, 0)[0] * 2 - 1), middle = (feet[0] + feet[1]) / 2, low = land(middle, grown(0))[1] - land(middle, 1)[1];   /* low: how much lower than in the end the tower stands now */

  /* The line in two halves, from the middle of the box to each side: the lamps hang just over the edge of the land, so between the feet it opens. */
  const from = (box[0][0] + box[6][0]) / 2, n = Math.ceil(width / 4), level = x => { let i = 1; while (i < line.length - 1 && line[i][0] < x) i++; const [a, b] = line[i - 1], [c, d] = line[i]; return b + (d - b) * (x - a) / (c - a); };
  const half = (side, foot, end) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n, x = mix(from, side[0], q), [u, v] = land(mix(foot, end, q), grown(q)); return [mix(x, u, there), mix(level(x), v, there)]; });

  /* Two rings, one over the other, become two marks side by side. They get smaller faster than they come together, and are never so thick that the two are one. */
  const [no, yes] = [NO, YES].map(z => at('lamps', z)), fat = thick(width, height), dot = Math.max(1, Math.min(Math.round(fat), Math.floor((yes[0] - no[0]) * width) - 1));
  const lamp = (ring, x) => { const cx = (ring[0][0] + ring[9][0]) / 2, cy = (ring[0][1] + ring[9][1]) / 2, small = (1 - there) ** 1.7; return ring.map(([a, b]) => [mix(cx, x, there) + (a - cx) * small, mix(cy, no[1] + low, there) + (b - cy) * small, mix(1, dot / fat, there)]); };

  /* The feet of the box are the inner ends of the line. Were the land higher than the lamps, they would go down past it as far as the lamps do. */
  const [left, right] = feet.map(x => { const [u, v] = land(x, grown(0)); return [u, Math.max(v, no[1] + low + dot / 2 / height), FINE]; });
  const tent = [left, ...TENT.map(([z, high]) => { const [u, v] = at('tower', z, high); return [u, v + low, FINE]; }), right];
  return [half(line[0], feet[0], -END), half(line.at(-1), feet[1], END), ...between([box], [tent], there), lamp(rings[0], yes[0]), lamp(rings[1], no[0])];
}
