/* What grows in the village of the coast, as shapes: the old plane tree of the square, tamarisks along the quay, olives, cypresses, a lemon tree,
   and what stands in pots at every door. Each is a list of parts { s, m: 'pics' | 'cut' | 'plain', tint, line } with its foot at the origin
   (town.js puts them into the picture). Crowns are lumps of leaves that the low sun lights from the west, one beside the other, never one blob.

     createGreen(at) → { plane(), tamarisk(size, lean), olive(size, lean), cypress(tall), lemon(), bush(size, tint), jar(size), tin(tint), basil() }
       at: where each picture is on the sheet of skin.js. Sizes in metres: the plane is 10.5 high and 13 across, a tamarisk 5, an olive 4.5 */
import { block, loft, placed, pose } from '../../../engine/shapes.js';
import { card, part, pipe, wear } from '../../../world/kit.js';

export function createGreen(at) {
  const P = (s, tint, line = true) => ({ s, m: 'plain', tint, line }), S = (s, tint = '#ffffff', line = true) => ({ s, m: 'pics', tint, line }), X = (s, tint = '#ffffff') => ({ s, m: 'cut', tint, line: false });
  const BARK = part(at.trunk, 0, 0, 1, .6), BARK_TINT = '#fff4ea';
  /** A lump of leaves: wider than high, a little flat below. sides 6 or 7: no two alike. */
  const lump = (x, y, z, r, h, tint, sides = 5, squash = 1, line = true) => S(placed(wear(loft([[0, r * .6, r * .6 * squash], [h * .42, r, r * squash], [h, r * .36, r * .36 * squash]], sides), at.leaves), pose(x, y, z, x * 2.1 + z * 1.3)), tint, line);
  /** Leaves that stick out of the edge of a crown: a flat spray, seen from both sides. */
  const spray = (x, y, z, w, h, turn, tint) => X(placed(card([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], at.spray), pose(x, y, z, turn, 1, -.5)), tint);
  const limb = (points, sides = 5) => S(wear(pipe(points, sides, [0, 0, 1, 1], { ends: [null, null] }), BARK), BARK_TINT, false);

  /** The plane tree: a trunk two arms can hardly go round, whitewashed to the height of a chest, four boughs, and shade for a whole café. */
  function plane() {
    const G = ['#86ad5e', '#77a054', '#93b866', '#6c9650'];
    return [
      S(wear(loft([[0, 1.02, .95], [.4, .74], [3.4, .56], [4.3, .7]], 6), at.trunk), '#ffffff'),
      ...[[2.6, .5, 1.2], [-2.4, 1.4, -.4], [.3, -2.7, .6], [-.6, 2.2, 2.4]].map(([x, z, up]) => limb([[x * .1, 3.9, z * .1, .36], [x * .55, 5.3 + up * .2, z * .55, .26], [x, 6.3 + up * .4, z, .15]], 4)),
      lump(.2, 7.2, -.1, 3.6, 3.3, G[0], 6), lump(3.7, 5.9, .9, 3, 2.6, G[1], 5), lump(-3.6, 6.1, 1.6, 3, 2.5, G[2], 6), lump(.7, 5.8, -3.8, 3, 2.5, G[1], 5), lump(-.9, 6, 4, 3, 2.6, G[0], 6),
      lump(3.2, 5.5, -3, 2.5, 2.1, G[3], 5), lump(-3.6, 5.4, -2.6, 2.7, 2.2, G[2], 5),
      ...[[5.9, 4.9, 1.5, 0], [-5.6, 4.7, 2.6, 2], [1.6, 4.8, 5.6, 1], [-2, 4.9, -5.2, 3], [4.4, 4.7, -4.4, 4], [-4.6, 4.6, 4.4, 5]].map(([x, y, z, i]) => spray(x, y, z, 3, 1.7, i * 1.1, G[i % 4]))
    ];
  }
  /** A tamarisk: the wind from the sea has bent it, and its crown is feathers. */
  function tamarisk(size = 1, lean = .5) {
    const G = ['#b4bb82', '#a3ad74', '#c2c78e'], h = 2.5 * size, top = [lean * 1.5, h, 0];
    return [
      S(wear(pipe([[0, 0, 0, .24 * size], [lean * .5, h * .5, .06, .18 * size], [...top, .12 * size]], 3, [0, 0, 1, 1], { ends: [null, null] }), at.trunk), '#ffffff', false),
      lump(top[0] - .3 * size, h * .84, -.2 * size, 1.8 * size, 1.55 * size, G[0], 5, .85, false), lump(top[0] + 1.3 * size, h * .8, .7 * size, 1.4 * size, 1.2 * size, G[1], 5, 1, false),
      ...[[1.9, .7, .6, 0], [-1.7, .8, -.9, 2.2], [.4, .74, 1.6, 1.2], [.2, .76, -1.6, 3.6]].map(([x, y, z, t], i) => spray(top[0] + x * size, h * y, z * size, 2 * size, 1.2 * size, t, G[i % 3]))
    ];
  }
  /** An olive: a twisted foot that divides, and small silver crowns. */
  function olive(size = 1, lean = .2) {
    const G = ['#9aab82', '#8b9d74', '#a9b890'], h = 2 * size;
    return [
      limb([[0, 0, 0, .3 * size], [lean * .6, h * .45, .1, .22 * size], [lean - .5 * size, h, -.3 * size, .12 * size]], 3), limb([[lean * .5, h * .4, .08, .18 * size], [lean + .8 * size, h * .98, .4 * size, .1 * size]], 3),
      lump(lean - .6 * size, h * .9, -.4 * size, 1.5 * size, 1.6 * size, G[0], 5, 1, false), lump(lean + 1 * size, h * .92, .5 * size, 1.35 * size, 1.45 * size, G[1], 5, 1, false),
      spray(lean - 1.6 * size, h * .82, 0, 1.6 * size, 1 * size, 1.4, G[1]), spray(lean + 1.9 * size, h * .8, .4 * size, 1.6 * size, 1 * size, 4.6, G[0])
    ];
  }
  /** A cypress beside a church: dark, narrow, the tallest green thing of the village. */
  const cypress = (tall = 8, line = false) => [S(wear(loft([[.1, .3], [1.5, .92, .82], [tall * .62, .7, .62], [tall, .04]], 5), at.leaves), '#55806a', line)];
  /** A lemon tree in a garden, with a few lemons. */
  const lemon = () => [limb([[0, 0, 0, .13], [.2, 1.9, .1, .07]], 3), lump(.2, 1.6, .1, 1.3, 1.5, '#6fa052', 5, 1, false), lump(-.6, 2.3, -.4, 1, 1.1, '#7fb05c', 5, 1, false), spray(1.2, 1.9, .4, 1.6, 1, .6, '#7fb05c'), spray(-1.2, 2.2, .5, 1.6, 1, 3.4, '#6fa052'),
    ...[[.9, 2, .9], [-.7, 2.5, .5], [1.2, 2.5, -.4]].map(([x, y, z]) => P(block(x - .09, x + .09, y - .09, y + .09, z - .09, z + .09, { size: 0 }), '#ffd84a', false))];
  const bush = (size = 1, tint = '#7fa85c') => [lump(0, 0, 0, .7 * size, .8 * size, tint, 4, 1, false)];
  /** A great jar of clay, as they stand empty at corners since nobody keeps oil in them. */
  const jar = (size = 1) => [P(loft([[0, .22 * size], [.36 * size, .44 * size], [.76 * size, .42 * size], [1.06 * size, .26 * size]], 6), '#d98a5c', false)];
  /** A cheese tin with a plant in it, and a pot of basil. */
  const tuft = (y, w, h, tint) => [0, 1.57].map(t => X(placed(card([-w / 2, 0, 0], [w / 2, 0, 0], [w / 2, h, 0], [-w / 2, h, 0], at.spray), pose(0, y, 0, t)), tint));
  const tin = (tint = '#3a6cc0') => [P(block(-.16, .16, 0, .34, -.16, .16, { size: 0, skip: 'y' }), tint, false), ...tuft(.3, .62, .46, '#ee6a86')];
  const basil = () => [P(block(-.17, .17, 0, .28, -.17, .17, { size: 0, skip: 'y' }), '#d98a5c', false), ...tuft(.24, .7, .5, '#9fd070')];
  /** A pot of clay with whatever grows in it. */
  const pot = (flower = '#e58a8a') => [P(block(-.19, .19, 0, .3, -.19, .19, { size: 0, skip: 'y' }), '#c9694a', false), ...tuft(.26, .72, .52, flower === 'green' ? '#8fb65a' : flower)];
  /** A cloud of bougainvillea that has climbed a wall: it stands w wide against a wall that looks to +z. */
  const bloom = (w = 3, h = 2.6) => [X(card([-w / 2, 0, .1], [w / 2, 0, .1], [w / 2, h, .22], [-w / 2, h, .22], at.bloom))];

  return { plane, tamarisk, olive, cypress, lemon, bush, jar, tin, basil, pot, bloom, lump, spray };
}
