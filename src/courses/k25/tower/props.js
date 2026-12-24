/* The small things of the cape of the tower, as shapes: bench, clock, tube, pole, lantern, telescope, gull, the cage of a great lamp, its box, the
   tarpaulin, a book, the boat. Each is a list of parts { s: shape, tint, line }, all of plain colour, with its feet at y 0 and its middle at the
   origin unless it says otherwise (the cage hangs: its hook is the origin). room.js puts them into the picture.
     createProps() → { POLE, bench, clock, tube, bollard, pole, telescope, gull, lantern, cage, box, tarp, book, boat } */
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { pipe } from '../../../world/kit.js';
import { C } from './look.js';

const P = (s, tint = C.dark, line = true) => ({ s, tint, line }), bar = (x0, x1, y0, y1, z0, z1) => block(x0, x1, y0, y1, z0, z1, { size: 0 });
/** A four-sided cap: from a rectangle up to a point. */
const cap = (x0, x1, z0, z1, y0, y1) => shape(tri => { const c = [(x0 + x1) / 2, y1, (z0 + z1) / 2, .5, 1], q = [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]]; q.forEach((a, i) => tri([...a, 0, 0], [...q[(i + 1) % 4], 1, 0], c)); }, { flat: true });

export function createProps() {
  const WOOD = '#8f86a8', IRON = '#5d5a80', POLE = 6.4;
  const bench = (l = 1.8) => [P(bar(-l / 2, l / 2, .4, .47, -.22, .22), WOOD), P(bar(-l / 2, l / 2, .47, .95, -.22, -.16), WOOD), P(bar(-l / 2 + .1, -l / 2 + .18, 0, .4, -.2, .2), IRON, false), P(bar(l / 2 - .18, l / 2 - .1, 0, .4, -.2, .2), IRON, false)];
  /** The clock of the punch house: it looks south, and it stands at 7:12. */
  const clock = () => {
    const hand = (a, l, w) => P(placed(bar(-w, w, -.03, l, .085, .1), pose(0, 0, 0, 0, 1, 0, -a)), C.ink, false);
    return [P(placed(loft([[0, .4], [.05, .4]], 12), pose(0, 0, 0, 0, 1, Math.PI / 2)), C.bronze), P(placed(loft([[.05, .33], [.08, .33]], 12), pose(0, 0, 0, 0, 1, Math.PI / 2)), C.white, false), hand((7 + 12 / 60) / 12 * Math.PI * 2, .19, .025), hand(12 / 60 * Math.PI * 2, .28, .016)];
  };
  const tube = points => pipe(points.map(p => [...p, .1]), 6, [0, 0, 1, 1]);
  const bollard = () => [P(loft([[0, .16], [.36, .13], [.5, .19]], 5), IRON, false)];
  /** A pole of the line: four wires on its arm. */
  const pole = () => [P(block(-.09, .09, 0, POLE, -.09, .09, { size: 0, skip: 'y' }), IRON, false), P(bar(-.07, .07, POLE - .62, POLE - .5, -.75, .75), IRON, false), ...[-.62, -.22, .22, .62].map(z => P(bar(-.04, .04, POLE - .5, POLE - .38, z - .04, z + .04), C.white, false))];
  const telescope = () => [P(bar(-.06, .06, 0, 1.15, -.06, .06), IRON, false), P(bar(-.18, .18, 0, .1, -.18, .18), IRON), P(placed(loft([[-.42, .07], [.1, .09], [.42, .12]], 6), pose(0, 1.28, 0, 0, 1, 0, Math.PI / 2 - .12)), C.bronze)];
  /** A gull that stands and waits: it looks along +x. */
  const gull = () => [P(placed(loft([[-.2, .02], [-.08, .1], [.1, .11], [.22, .04]], 5), pose(0, .2, 0, 0, 1, 0, -Math.PI / 2 + .25)), C.white), P(placed(loft([[0, .05], [.07, .06], [.12, .02]], 5), pose(.17, .3, 0)), C.white, false), P(bar(.2, .3, .34, .37, -.015, .015), C.bronze, false),
    P(bar(-.01, .01, 0, .14, -.05, -.03), C.bronze, false), P(bar(-.01, .01, 0, .14, .03, .05), C.bronze, false), P(bar(-.3, -.12, .2, .26, -.07, .07), '#8f93b8', false)];
  /** A lantern on a post h high: dark glass under a cap. Lit, room.js puts a bright glass into it. */
  const lantern = (h = 2.5) => [P(block(-.05, .05, 0, h - .45, -.05, .05, { size: 0, skip: 'yY' }), IRON, false), P(bar(-.17, .17, h - .47, h - .43, -.17, .17), IRON, false), P(bar(-.14, .14, h - .43, h - .07, -.14, .14), C.glass), P(cap(-.22, .22, -.22, .22, h - .07, h + .15), IRON, false)];
  /** The cage of a great lamp, hanging from the origin: chain, cap, four bars and a floor. w along z, d along x. The glass is room.js's. */
  const cage = ({ w = 2, d = 1.1, h = 2.1, drop = .35, chain = true } = {}) => {
    const y1 = -drop, y0 = -drop - h, x = d / 2, z = w / 2, t = Math.min(.07, d * .08);
    return [...(chain ? [P(bar(-.03, .03, y1, 0, -.03, .03), IRON, false)] : []), P(bar(-x - .06, x + .06, y1 - .12, y1, -z - .06, z + .06), C.bronze), P(cap(-x * .7, x * .7, -z * .8, z * .8, y1, y1 + Math.min(.3, drop)), C.bronze, false), P(bar(-x - .06, x + .06, y0, y0 + .12, -z - .06, z + .06), C.bronze),
      ...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => P(bar(a * x - t, a * x + t, y0, y1, c * z - t, c * z + t), C.bronze, false))];
  };
  /** A wooden box with its lid leaning against it. */
  const box = (w = 1.5, h = .95, d = 1.1) => [P(block(-w / 2, w / 2, 0, h, -d / 2, d / 2, { size: 0, skip: 'Y' }), WOOD), P(bar(-w / 2 + .06, w / 2 - .06, h - .1, h - .06, -d / 2 + .06, d / 2 - .06), '#4d4a6e', false), P(placed(bar(-w / 2, w / 2, 0, .06, 0, d), pose(0, 0, d / 2 + .12, 0, 1, -1.25)), WOOD)];
  /** A cloth thrown over something w wide, l long and h high: it hangs down in folds, wider at the hem, and dips where nothing holds it. */
  const tarp = (w, h, l) => [P(shape(tri => {
    const N = 26, a = w / 2, c = l / 2, round = 2 * (w + l), rim = i => { let d = i / N * round; for (const [x, z, dx, dz, n] of [[-a, c, 1, 0, w], [a, c, 0, -1, l], [a, -c, -1, 0, w], [-a, -c, 0, 1, l]]) { if (d <= n) return [x + dx * d, z + dz * d, dz ? dz < 0 ? 1 : -1 : 0, dx ? dx > 0 ? 1 : -1 : 0]; d -= n; } return [-a, c, 0, 1]; };
    const ring = (y, out, fold, inn = 1) => Array.from({ length: N + 1 }, (_, i) => { const [x, z, nx, nz] = rim(i % N), f = out + (i % 2 ? fold : 0); return [x * inn + nx * f, y * (1 - (i % 5 === 2 ? .05 : 0)), z * inn + nz * f, i / N * 6, y]; });
    const rows = [ring(0, .1, .16), ring(h * .5, .04, .1), ring(h * .93, -.02, .04), ring(h, -.02, 0, .82)], mid = [0, h * .95, 0, .5, .5];
    for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) { tri(rows[k][i], rows[k][i + 1], rows[k + 1][i + 1]); tri(rows[k][i], rows[k + 1][i + 1], rows[k + 1][i]); }
    for (let i = 0; i < N; i++) tri(rows[3][i], rows[3][i + 1], mid);
  }, { flat: true }), '#a39d8c')];
  /** A red book: standing, or lying if flat. */
  const book = (flat = false) => flat ? [P(bar(-.19, .19, 0, .07, -.14, .14), C.red), P(bar(-.17, .19, .012, .058, -.13, .145), C.white, false)] : [P(bar(-.14, .14, 0, .38, -.035, .035), C.red), P(bar(-.13, .145, .012, .368, -.028, .028), C.white, false)];
  /** The boat of the fisherman: its bow looks along −z. A mast with a lamp, a bench. */
  const boat = () => [P(loft([[-.12, .28, 1.5], [.42, .82, 2.3], [.52, .86, 2.36], [.5, .7, 2.1], [.14, .34, 1.5]], 8), '#a9a2c4'), P(bar(-.62, .62, .3, .35, -.18, .18), WOOD, false), P(bar(-.035, .035, .1, 2.3, -.535, -.465), IRON, false), P(bar(-.1, .1, 2.02, 2.24, -.6, -.4), C.glass, false), P(bar(-.86, .86, .44, .5, -.06, .06), C.red, false)];
  return { POLE, bench, clock, tube, bollard, pole, telescope, gull, lantern, cage, box, tarp, book, boat };
}
