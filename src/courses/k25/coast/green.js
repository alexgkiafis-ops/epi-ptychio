/* What grows in the village of the coast, as shapes: the old plane tree of the square, tamarisks along the quay, olives, cypresses, a lemon tree,
   and what stands in pots at every door. Each is a list of parts { s, m: 'pics' | 'cut' | 'plain' | 'veil' | 'soft', tint, line } with its foot at the origin
   (town.js puts them into the picture). Crowns are lumps of leaves that the low sun lights from the west, one beside the other, never one blob.

     createGreen(at) → { plane(), tamarisk(size, lean), olive(size, lean), cypress(tall), lemon(), jar(size), tin(tint), basil() }
       at: where each picture is on the sheet of skin.js. Sizes in metres: the plane is 10.5 high and 13 across, a tamarisk 5, an olive 4.5 */
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { card, part, pipe, wear } from '../../../world/kit.js';

export function createGreen(at) {
  const P = (s, tint, line = true) => ({ s, m: 'plain', tint, line }), S = (s, tint = '#ffffff', line = true) => ({ s, m: 'pics', tint, line }), X = (s, tint = '#ffffff') => ({ s, m: 'cut', tint, line: false });
  /* What goes away in squares right before the lens, as the trees of the yard do: V a crown that one walks under, Q a pot, with whatever grows in it. */
  const V = p => ({ ...p, m: 'veil' }), Q = (s, tint) => ({ s, m: 'soft', tint, line: false });
  const BARK = part(at.trunk, 0, 0, 1, .6), BARK_TINT = '#fff4ea';
  /** A lump of leaves: wider than high, a little flat below. sides 6 or 7: no two alike. */
  const lump = (x, y, z, r, h, tint, sides = 5, squash = 1, line = true) => S(placed(wear(loft([[0, r * .6, r * .6 * squash], [h * .42, r, r * squash], [h, r * .36, r * .36 * squash]], sides), at.leaves), pose(x, y, z, x * 2.1 + z * 1.3)), tint, line);
  /** Leaves that stick out of the edge of a crown: a flat spray, seen from both sides. */
  const spray = (x, y, z, w, h, turn, tint) => X(placed(card([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], at.spray), pose(x, y, z, turn, 1, -.5)), tint);
  const limb = (points, sides = 5, as = S) => as(wear(pipe(points, sides, [0, 0, 1, 1], { ends: [null, null] }), BARK), BARK_TINT, false);

  /** The plane tree: a trunk two arms can hardly go round, whitewashed to the height of a chest, four boughs, and shade for a whole café. */
  function plane() {
    const G = ['#86ad5e', '#77a054', '#93b866', '#6c9650'];
    return [
      S(wear(loft([[-.02, 1.02, .95], [.4, .74], [3.4, .56], [4.3, .7]], 6), at.trunk), '#ffffff'),
      ...[[2.6, .5, 1.2], [-2.4, 1.4, -.4], [.3, -2.7, .6], [-.6, 2.2, 2.4]].map(([x, z, up]) => limb([[x * .1, 3.9, z * .1, .36], [x * .55, 5.3 + up * .2, z * .55, .26], [x, 6.3 + up * .4, z, .15]], 4)),
      lump(.2, 7.2, -.1, 3.6, 3.3, G[0], 6), lump(3.7, 5.9, .9, 3, 2.6, G[1], 5), lump(-3.6, 6.1, 1.6, 3, 2.5, G[2], 6), lump(.7, 5.8, -3.8, 3, 2.5, G[1], 5), lump(-.9, 6, 4, 3, 2.6, G[0], 6),
      lump(3.2, 5.5, -3, 2.5, 2.1, G[3], 5), lump(-3.6, 5.4, -2.6, 2.7, 2.2, G[2], 5)   /* and no flat sprays: beside so large a crown they hang in the air */
    ];
  }
  /** A tamarisk: the wind from the sea has bent it, and its crown is feathers. */
  function tamarisk(size = 1, lean = .5) {
    const G = ['#b4bb82', '#a3ad74', '#c2c78e'], h = 2.5 * size, top = [lean * 1.5, h, 0];
    return [
      /* white to the height of a chest, then bark, and it parts under the leaves and goes into them. One walks round it: right before the lens its wood goes away
         in squares, or it would hide him */
      X(wear(pipe([[0, 0, 0, .24 * size], [lean * .28, h * .34, .03, .2 * size], [lean * .75, h * .7, .06, .16 * size]], 4, [0, 0, 1, 1], { ends: [null, null] }), at.trunk)),
      ...[[-.35, -.25], [1.25, .7], [-1.1, .85], [.45, -1.1]].map(([x, z]) => limb([[lean * .7, h * .64, .06, .13 * size], [top[0] + x * size * .75, h * 1.04, z * size * .8, .07 * size]], 3, X)),
      V(lump(top[0] - .3 * size, h * .84, -.2 * size, 1.8 * size, 1.55 * size, G[0], 5, .85, false)), V(lump(top[0] + 1.3 * size, h * .8, .7 * size, 1.4 * size, 1.2 * size, G[1], 5, 1, false)),
      V(lump(top[0] - 1.2 * size, h * .74, .9 * size, 1.15 * size, 1 * size, G[2], 5, 1, false)), V(lump(top[0] + .5 * size, h * .76, -1.2 * size, 1.1 * size, .95 * size, G[1], 5, 1, false))
    ];
  }
  /** An olive: a twisted foot that divides, and small silver crowns. */
  function olive(size = 1, lean = .2) {
    const G = ['#9aab82', '#8b9d74', '#a9b890'], h = 2 * size;
    return [
      limb([[0, 0, 0, .3 * size], [lean * .6, h * .45, .1, .22 * size], [lean - .5 * size, h, -.3 * size, .12 * size]], 3), limb([[lean * .5, h * .4, .08, .18 * size], [lean + .8 * size, h * .98, .4 * size, .1 * size]], 3),
      lump(lean - .6 * size, h * .9, -.4 * size, 1.5 * size, 1.6 * size, G[0], 5, 1, false), lump(lean + 1 * size, h * .92, .5 * size, 1.35 * size, 1.45 * size, G[1], 5, 1, false)
    ];
  }
  /** A cypress: dark, narrow, the tallest green thing of the village, three flames one out of the other on a short trunk, like those on the hill. */
  const flame = (y0, y1, r, turn, tint) => { const h = y1 - y0; return S(placed(wear(loft([[0, r * .3], [h * .2, r], [h * .62, r * .7], [h, .03]], 5), at.leaves), pose(Math.sin(turn * 5) * .1, y0, Math.cos(turn * 5) * .1, turn)), tint, false); };
  const cypress = (tall = 8) => [limb([[0, -.2, 0, .2], [0, 1.2, 0, .15]], 4), flame(.6, tall * .7, .9, .2, '#4c7560'), flame(tall * .2, tall * .9, .8, .9, '#55806a'), flame(tall * .46, tall, .6, 1.7, '#5f8c72')];
  /** A lemon tree in a garden, with a few lemons. */
  const lemon = () => [limb([[0, 0, 0, .13], [.2, 1.9, .1, .07]], 3), lump(.2, 1.6, .1, 1.3, 1.5, '#6fa052', 5, 1, false), lump(-.6, 2.3, -.4, 1, 1.1, '#7fb05c', 5, 1, false), spray(1.2, 1.9, .4, 1.6, 1, .6, '#7fb05c'), spray(-1.2, 2.2, .5, 1.6, 1, 3.4, '#6fa052'),
    ...[[.9, 2, .9], [-.7, 2.5, .5], [1.2, 2.5, -.4]].map(([x, y, z]) => P(block(x - .09, x + .09, y - .09, y + .09, z - .09, z + .09, { size: 0 }), '#ffd84a', false))];
  /** A great jar of clay, as they stand empty at corners since nobody keeps oil in them. */
  const jar = (size = 1) => [P(loft([[0, .2 * size], [.34 * size, .42 * size], [.7 * size, .42 * size], [.96 * size, .2 * size]], 7), '#d98a5c'), P(loft([[.92 * size, .2 * size], [1.1 * size, .27 * size], [1.16 * size, .27 * size]], 7), '#e8a070'), P(loft([[1.15 * size, .2 * size], [1.17 * size, .2 * size]], 7), '#6b3a34', false),
    P(loft([[.6 * size, .435 * size], [.68 * size, .435 * size]], 7), '#b8684a', false), ...[-1, 1].map(s => P(placed(block(-.035, .035, 0, .3, -.03, .03, { size: 0 }), pose(s * .34 * size, .72 * size, 0, 0, size, 0, s * .42)), '#c9764e', false))];
  /** A cheese tin with a plant in it, and a pot of basil. */
  const tuft = (y, w, h, tint) => [0, 1.57].map(t => X(placed(card([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], at.spray), pose(0, y, 0, t)), tint));
  const tin = (tint = '#3a6cc0') => [Q(block(-.16, .16, 0, .34, -.16, .16, { size: 0, skip: 'y' }), tint), ...tuft(.3, .62, .46, '#ee6a86')];
  const basil = () => [Q(block(-.17, .17, 0, .28, -.17, .17, { size: 0, skip: 'y' }), '#d98a5c'), ...tuft(.24, .7, .5, '#9fd070')];
  /** A pot of clay with whatever grows in it. */
  const pot = (flower = '#e58a8a') => [Q(block(-.19, .19, 0, .3, -.19, .19, { size: 0, skip: 'y' }), '#c9694a'), ...tuft(.26, .72, .52, flower === 'green' ? '#8fb65a' : flower)];
  /** Bougainvillea that has climbed a wall that looks to +z: w wide, h high. A bare stem, and cushions of flowers that stand out from the wall, few below and
      more above: so it is round for whoever walks along the wall too. seed: no two alike. hang: it comes over the wall from behind, y 0 is the top, without a stem. */
  const cushion = (x, y, w, h, deep, flip, tint, back = true) => ({ back, ...X(shape(tri => {
    const [u0, v0, u1, v1] = at.bloom, n = 2, q = (i, j) => { const s = i / n, t = j / n, k = Math.sin(Math.PI * s) * (.25 + .75 * Math.sin(Math.PI * t)); return [x + (s - .5) * w, y + (t - .5) * h, .03 + deep * (k + .13), u0 + (u1 - u0) * (flip ? 1 - s : s), v0 + (v1 - v0) * t]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const [a, b, c, d] = [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)]; tri(a, b, c); tri(a, c, d); }
  }), tint) });
  const bloom = (w = 3, h = 2.6, seed = 1, hang = false) => {
    let s = Math.floor(seed * 97 + w * 31 + h * 57) % 2147483646 + 1; const r = () => (s = s * 16807 % 2147483647) / 2147483647, out = [], rows = Math.max(1, Math.round(h / 1.05)); r(); r();
    /* a hedge of leaves along the top holds the hanging ones together */
    if (hang) for (let i = 0, n = Math.max(2, Math.round(w / .95)); i < n; i++) out.push(cushion((i + .5 - n / 2) * w / n, .04 + (r() - .5) * .16, 1.35, .9 + r() * .3, .3, i % 2 > 0, '#ffe6f0'));
    if (!hang) out.push(limb([[-w * .16, 0, .1, .07], [w * .05, h * .3, .13, .055], [-w * .04, h * .62, .1, .04]], 3));
    for (let j = 0; j < rows; j++) {
      const up = rows > 1 ? j / (rows - 1) : 1, wide = w * (hang ? .55 + .45 * up : .34 + .66 * up ** .8), n = Math.max(1, Math.round(wide / 1.15)), y = hang ? -h * .72 + up * (h * .72 - .5) : h * .2 + up * .8 * (h - .75) + .35;
      for (let i = 0; i < n; i++) { const c = 1.35 + r() * .55; out.push(cushion((i + .5 - n / 2) * wide / n + (r() - .5) * .5, y + (r() - .5) * .34, c, c * (.8 + r() * .2), .26 + r() * .2, r() < .5, ['#ffffff', '#ffe6f0', '#ffd6e6'][Math.floor(r() * 3)], hang && j === rows - 1)); }   /* only what looks over the wall is ever seen from behind it */
    }
    return out;
  };

  return { plane, tamarisk, olive, cypress, lemon, jar, tin, basil, pot, bloom, lump, spray };
}
