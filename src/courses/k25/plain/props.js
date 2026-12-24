/* The things of the Κάμπος, as shapes: the train, a mill and its sails, the silo with its lift, the dovecote, trees, sheaves and ricks, carts, sacks,
   poles, lanterns, boards. Each is a list of parts { s: shape, m: 'sheet' | 'plain' | 'tile' | …, tint, line, fine }, feet at y 0 and middle at the
   origin, looking south unless it says otherwise. fine: true marks what only somebody near can see: room.js draws it only there. Houses are built.js.
     createProps(at) → { engine, coach, open, wagon, mill, rotor, silo, dovecote, bird, pole, lantern, plaque, bench, book, sack, sacks, poplar, tree, … }
     WAGON   how long a wagon is with its coupling, and how high the floor of the open one is */
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { card, crate, part, wear } from '../../../world/kit.js';
import { C, tones } from './look.js';

export const WAGON = { long: 6, floor: .85, seat: 1.3 };
const P = (s, tint = '#ffffff', line = true, fine = false) => ({ s, m: 'plain', tint, line, fine }), bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
export const moved = (parts, at) => parts.map(p => ({ ...p, s: placed(p.s, at) }));
const small = parts => parts.map(p => ({ ...p, fine: true }));
/** The picture of a shape that goes round, so many times round and up. */
const scaled = (s, su, sv) => ({ ...s, uv: s.uv.map((v, i) => v * (i % 2 ? sv : su)) });
/** A roof with its ridge along x, from the eaves at y0 up to y1: a slab seen from above only. Tiles: 1.6 m of picture. */
const gable = (x0, x1, z0, z1, y0, y1) => shape(tri => {
  const zc = (z0 + z1) / 2, l = Math.hypot(zc - z0, y1 - y0) / 1.6, u0 = x0 / 1.6, u1 = x1 / 1.6;
  tri([x0, y0, z1, u0, 0], [x1, y0, z1, u1, 0], [x1, y1, zc, u1, l]); tri([x0, y0, z1, u0, 0], [x1, y1, zc, u1, l], [x0, y1, zc, u0, l]);
  tri([x1, y0, z0, u1, 0], [x0, y0, z0, u0, 0], [x0, y1, zc, u0, l]); tri([x1, y0, z0, u1, 0], [x0, y1, zc, u0, l], [x1, y1, zc, u1, l]);
  tri([x1, y0, z1, u1, 0], [x0, y0, z1, u0, 0], [x0, y1, zc, u0, l]); tri([x1, y0, z1, u1, 0], [x0, y1, zc, u0, l], [x1, y1, zc, u1, l]);
  tri([x0, y0, z0, u0, 0], [x1, y0, z0, u1, 0], [x1, y1, zc, u1, l]); tri([x0, y0, z0, u0, 0], [x1, y1, zc, u1, l], [x0, y1, zc, u0, l]);
}, { flat: true });
/** The two walls under its ends. */
const ends = (x0, x1, z0, z1, y0, y1) => shape(tri => { const zc = (z0 + z1) / 2; tri([x0, y0, z0, 0, 0], [x0, y0, z1, 1, 0], [x0, y1, zc, .5, 1]); tri([x1, y0, z1, 0, 0], [x1, y0, z0, 1, 0], [x1, y1, zc, .5, 1]); }, { flat: true });
/** As loft(), without the two ends: a band, a drum that stands on something, a crown of leaves. Half the triangles of a short one. */
const tube = (rings, sides) => { const full = loft(rings, sides), n = (rings.length - 1) * sides * 6, cut = (a, k) => a.slice(0, n * k); return { pos: cut(full.pos, 3), uv: cut(full.uv, 2), nor: cut(full.nor, 3), soft: cut(full.soft, 3) }; };
const lying = (s, x, y, z) => placed(s, pose(x, y, z, 0, 1, 0, Math.PI / 2));   /* a loft along x instead of up */

export function createProps(at) {
  const S = (s, tint = '#ffffff', line = true, fine = false) => ({ s, m: 'sheet', tint, line, fine }), M = (m, s, tint = '#ffffff', line = false, fine = false) => ({ s, m, tint, line, fine });
  const W = tones(C.wood, .7, 1, 1.15), GREY = tones(C.weathered, .8, 1, 1.12), DARK = '#4b3a4c', IRON = '#3d4a4a', patch = (pic, x = .02, y = .62) => part(at[pic], x, y, x + .08, y + .1);
  /** A picture on a wall that looks south (z1) or north (z0), east (x1) or west (x0). */
  const hung = (side, where, along, y, w, h, skin, out = .04) => {
    const a = along - w / 2, b = along + w / 2, q = side === 'S' ? [[a, where + out], [b, where + out]] : side === 'N' ? [[b, where - out], [a, where - out]] : side === 'E' ? [[where + out, b], [where + out, a]] : [[where - out, a], [where - out, b]];
    return card([q[0][0], y, q[0][1]], [q[1][0], y, q[1][1]], [q[1][0], y + h, q[1][1]], [q[0][0], y + h, q[0][1]], skin);
  };
  /** Two pictures crossed: a tuft, a clump of reeds, poppies. */
  const cross = (skin, w, h, y = 0) => [0, Math.PI / 2].map(a => S(placed(card([-w / 2, y, 0], [w / 2, y, 0], [w / 2, y + h, 0], [-w / 2, y + h, 0], skin, true), pose(0, 0, 0, a + .4)), '#ffffff', false, true));

  /* ---------- The train ---------- */
  /** Wheels and frame under anything that rolls. */
  const under = (l = 2.8) => [P(bar(-l, l, .5, .85, -1.2, 1.2), DARK), ...[-1.7, 1.7].flatMap(x => [P(bar(x - .7, x + .7, 0, .62, -1.02, 1.02), C.ink, false)]), P(bar(l, l + .2, .55, .78, -.2, .2), DARK, false), P(bar(-l - .2, -l, .55, .78, -.2, .2), DARK, false)];
  /** The engine looks west (−x): boiler, chimney, brass dome, cab. smoke: where it comes out. */
  const engine = () => [...under(), P(lying(loft([[-1.7, 1.02], [1.9, 1.02]], 10), -.9, 1.92, 0), C.green), P(lying(loft([[-.12, 1.08], [.12, 1.08]], 10), -2.5, 1.92, 0), C.brass), P(lying(loft([[-.12, 1.08], [.12, 1.08]], 10), -.6, 1.92, 0), C.brass),
    S(crate(.8, 2.8, .85, 3.35, -1.25, 1.25, { Z: at.engine, z: at.engine, x: patch('engine', .02, .4), X: patch('engine', .02, .4), Y: null }), '#ffffff'), P(bar(.6, 3, 3.35, 3.5, -1.4, 1.4), DARK),
    S(hung('S', 1.25, 1.8, 2.1, .7, .9, part(at.window, 0, 0, 1, .66)), '#ffffff', false), S(hung('N', -1.25, 1.8, 2.1, .7, .9, part(at.window, 0, 0, 1, .66)), '#ffffff', false),
    P(loft([[2.8, .3, .3, -2.1, 0], [3.7, .3, .3, -2.1, 0], [3.75, .42, .42, -2.1, 0], [3.95, .42, .42, -2.1, 0]], 8), DARK), P(loft([[2.8, .42, .42, -.95, 0], [3.25, .4, .4, -.95, 0], [3.45, .12, .12, -.95, 0]], 8), C.brass),
    P(bar(-3.05, -2.75, .45, 1.05, -1.15, 1.15), C.red), P(bar(-2.9, .8, .85, 1, -1.25, 1.25), C.red, false)];
  /** A coach for passengers: b. */
  const coach = () => [...under(), S(crate(-2.8, 2.8, .85, 3.1, -1.25, 1.25, { Z: at.coach, z: at.coach, x: patch('coach'), X: patch('coach'), Y: null })), P(bar(-2.95, 2.95, 3.1, 3.28, -1.38, 1.38), '#e9dcc0')];
  /** The same without walls: benches under a roof on four posts. One gets in from either side. */
  const open = () => [...under(), P(bar(-2.8, 2.8, WAGON.floor - .1, WAGON.floor, -1.25, 1.25), W[1]), ...[[-2.72, -1.17], [2.72, -1.17], [-2.72, 1.17], [2.72, 1.17]].map(([x, z]) => P(bar(x - .07, x + .07, WAGON.floor, 3.1, z - .07, z + .07), C.green, false)),
    S(crate(-2.8, -2.68, WAGON.floor, 1.75, -1.25, 1.25, { all: patch('coach') }), '#ffffff', false), S(crate(2.68, 2.8, WAGON.floor, 1.75, -1.25, 1.25, { all: patch('coach') }), '#ffffff', false),
    ...[-1.9, -.65, .65, 1.9].flatMap(x => [P(bar(x - .28, x + .28, WAGON.seat - .08, WAGON.seat, -1.05, 1.05), W[2], false), P(bar(x - .05, x + .05, WAGON.floor, WAGON.seat - .08, -1, 1), W[0], false)]), P(bar(-2.95, 2.95, 3.1, 3.28, -1.38, 1.38), '#e9dcc0')];
  /** A wagon heaped with wheat: a. */
  const wagon = () => [...under(), S(crate(-2.8, 2.8, .85, 2.05, -1.25, 1.25, { Z: at.wagon, z: at.wagon, x: part(at.wagon, .05, 0, .45, 1), X: part(at.wagon, .05, 0, .45, 1), Y: null })), P(loft([[1.95, 2.7, 1.15], [2.35, 2.1, .85], [2.62, .9, .35]], 8), C.ear, false)];
  /** A puff of steam or smoke: lumps, light on top. Its own colours, no picture. */
  const puff = () => [P(loft([[-.42, .2, .26, .05, 0], [-.1, .52, .46], [.24, .4, .42, -.08, .04], [.5, .12, .14, -.05, 0]], 6), '#ffffff', false)];

  /* ---------- Mills, silo, dovecote ---------- */
  /** A mill of whitewashed stone with a cap of boards, as one sees it from the coast: 7.6 m of tower, 10.6 to the tip. Its door looks south. */
  const mill = () => [M('plaster', scaled(tube([[.7, 2.68], [7.6, 2.1]], 9), 5, 2.2), C.white, true), M('stone', scaled(tube([[0, 2.86], [.7, 2.8], [.7, 2.68]], 9), 11, .45), C.stone),
    M('plank', scaled(tube([[7.55, 2.1], [7.55, 2.42], [7.9, 2.3], [10.6, .12]], 9), 9, 2), '#8a5a44', true),
    S(hung('S', 2.6, 0, .12, 1.3, 2.5, at.door, .12), '#ffffff', false), M('stone', block(-.95, .95, 0, .12, 2.5, 3.15, { size: 1.6, skip: 'yz' }), C.stone), M('stone', block(-.9, -.65, .12, 2.62, 2.5, 2.82, { size: 1.6, skip: 'yYz' }), '#f6ead8'), M('stone', block(.65, .9, .12, 2.62, 2.5, 2.82, { size: 1.6, skip: 'yYz' }), '#f6ead8'), M('stone', block(-.9, .9, 2.62, 2.9, 2.45, 2.84, { size: 1.6, skip: 'z' }), '#f6ead8'),
    ...[[4.3, 0, 2.45], [5.9, 2.2, 2.3], [3.4, -2.0, 2.52]].flatMap(([y, a, r]) => { const m = pose(0, 0, 0, a); return [S(placed(hung('S', r, 0, y, .7, 1.02, at.window, .0), m), '#ffffff', false), M('stone', placed(block(-.47, .47, y - .14, y, r - .1, r + .1, { size: 1.6, skip: 'yz' }), m), C.stone, false, true)]; }),
    /* the beam with which the cap is turned into the wind, down to the ground behind */
    P(placed(bar(-.07, .07, 0, 8.6, -.07, .07), pose(0, 8.2, -2.2, 0, 1, -2.52)), W[0], false), P(placed(tube([[-.5, .2], [.6, .2]], 5), pose(0, 7.6, 2.1, 0, 1, Math.PI / 2)), DARK, false)];
  const HUB = { y: 7.6, z: 2.75 };
  /** Four sails of 5.4 m, turning round z. */
  const rotor = () => [0, 1, 2, 3].flatMap(k => { const m = pose(0, 0, 0, 0, 1, 0, k * Math.PI / 2); return [{ ...P(placed(bar(-.08, .08, 0, 5.4, -.06, .06), m), W[0], false) }, { ...S(placed(card([.08, .9, .02], [1.3, .9, .02], [1.3, 5.3, .02], [.08, 5.3, .02], at.sail, true), m), '#ffffff', false) }]; }).concat([P(placed(loft([[-.14, .26], [.14, .26]], 5), pose(0, 0, 0, 0, 1, Math.PI / 2)), DARK, false)]);

  /** The silo: r 5, 15 m of white drum on a foot of brick, a roof of tiles to 18 m. On its east side the porch where the sacks go in, and over the porch
      the lift of boards that takes the wheat up to the top. */
  const silo = () => [M('plaster', scaled(tube([[1.3, 5], [15, 5]], 14), 10, 4.3), C.white, true), M('brick', scaled(tube([[0, 5.14], [1.3, 5.1], [1.3, 5]], 14), 20, .8), C.brick),
    M('tile', scaled(tube([[15, 5], [15, 5.4], [15.25, 5.42], [18, .2]], 14), 21, 3.4), '#ffffff', true),
    P(tube([[6.6, 5.03], [7.4, 5.03]], 14), '#e3b14a', false), P(tube([[11.2, 5.03], [11.4, 5.03]], 14), '#cdbcae', false, true),
    /* the porch of brick, open to the east, and its roof */
    M('brick', block(4.4, 5.9, 0, 3.2, -1.55, -1.25, { size: 1.6, skip: 'yx' }), C.brick), M('brick', block(4.4, 5.9, 0, 3.2, 1.25, 1.55, { size: 1.6, skip: 'yx' }), C.brick), M('brick', block(4.4, 5.9, 2.75, 3.2, -1.25, 1.25, { size: 1.6, skip: 'xY' }), C.brick),
    P(bar(5.3, 5.36, 0, 2.75, -1.25, 1.25, 'xyYzZ'), '#2a1a22', false), M('tile', placed(gable(-1.9, 1.9, -.2, 2.2, 0, .9), pose(4.3, 3.2, 0, Math.PI / 2)), '#ffffff', true), M('stone', block(5.9, 6.3, 0, .14, -1.3, 1.3, { size: 1.6, skip: 'y' }), C.stone),
    /* the lift */
    M('plank', block(4.75, 6.3, 3.9, 16.4, -.8, .8, { size: 1.6, skip: 'yYx' }), '#b98a62', true), M('plank', block(4.5, 6.6, 16.4, 17.7, -1.05, 1.05, { size: 1.6, skip: 'Y' }), '#a87a56', true), M('tile', gable(4.3, 6.8, -1.25, 1.25, 17.7, 18.5), '#ffffff'),
    P(placed(bar(-.22, .22, 0, 2.5, -.22, .22), pose(4.6, 17.3, 0, 0, 1, 0, 1.89)), GREY[0], false), S(hung('E', 6.3, 0, 12.2, .8, 1.1, at.window, .03), '#ffffff', false, true),
    /* a ladder up the south side */
    ...Array.from({ length: 12 }, (_, i) => P(bar(-.35, .35, 1.6 + i * 1.12, 1.68 + i * 1.12, 5.02, 5.1, 'z'), DARK, false, true)), P(bar(-.4, -.33, .4, 14.6, 5.02, 5.12, 'yz'), DARK, false), P(bar(.33, .4, .4, 14.6, 5.02, 5.12, 'yz'), DARK, false)];
  /** A dovecote on a post of 3 m, four holes that look south. holes: where they are, on its face. */
  const HOLES = [-.6, -.2, .2, .6].map(x => ({ x, y: 3.5, z: .46 }));
  const dovecote = () => [P(bar(-.11, .11, 0, 3.05, -.11, .11), W[0]), P(bar(-.95, .95, 3.05, 3.15, -.6, .7), W[1]), M('plank', block(-.9, .9, 3.15, 3.95, -.45, .45, { size: 1.6, skip: 'yY' }), C.white), M('tile', gable(-1.05, 1.05, -.62, .62, 3.92, 4.5)), P(ends(-.9, .9, -.45, .45, 3.95, 4.42), C.white, false),
    ...HOLES.map(h => P(bar(h.x - .13, h.x + .13, h.y - .16, h.y + .16, .45, .465), '#2a1a22', false)), ...[-1, 1].map(s => P(placed(bar(-.04, .04, 0, 1.1, -.04, .04), pose(s * .1, 2.2, 0, 0, 1, 0, -s * .75)), W[0], false, true))];
  /** A pigeon as small as they are from below: body, head, beak. No outline. */
  const bird = (tint = '#8d8fa6') => [P(loft([[0, .02], [.07, .1, .13], [.17, .09, .12], [.24, .03]], 6), tint, false), P(loft([[.2, .05, .05, 0, -.1], [.3, .06, .06, 0, -.11], [.36, .02, .02, 0, -.11]], 6), '#7a7c96', false), P(bar(-.015, .015, .28, .31, -.21, -.16), '#e9a33c', false)];
  /** A hen: it looks along −z. */
  const hen = (tint = '#e8dcc8') => [P(loft([[.16, .04, .05], [.24, .13, .19], [.38, .12, .17], [.46, .04, .06]], 6), tint, false), P(loft([[.4, .05, .05, 0, -.16], [.52, .06, .07, 0, -.18], [.58, .02, .02, 0, -.18]], 5), tint, false), P(bar(-.015, .015, .56, .64, -.22, -.14), C.red, false), P(bar(-.02, .02, .48, .52, -.3, -.23), '#e9a33c', false), P(bar(-.015, .015, 0, .18, -.02, .02), '#e9a33c', false), P(placed(bar(-.06, .06, 0, .2, -.02, .02), pose(0, .36, .16, 0, 1, -.7)), tones(tint, .8)[0], false)];
  /** A stork on one leg, looking along −z: white, black at the wings, a red bill. And its nest of sticks. */
  const stork = () => [P(loft([[.75, .05, .07], [.9, .16, .3], [1.1, .15, .26], [1.22, .05, .08]], 6), '#fbf6ee', false), P(bar(-.14, .14, .86, 1.04, .12, .34), '#2a2430', false), P(loft([[1.1, .05, .05, 0, -.2], [1.5, .045, .045, 0, -.26], [1.62, .07, .08, 0, -.28], [1.7, .02, .02, 0, -.28]], 5), '#fbf6ee', false),
    P(placed(bar(-.02, .02, 0, .42, -.02, .02), pose(0, 1.6, -.32, 0, 1, -1.9)), C.red, false), P(bar(-.02, .02, 0, .78, -.02, .02), C.red, false)];
  const nest = () => [S(wear(loft([[0, .5], [.22, .82], [.3, .7], [.2, .5]], 7), at.straw), '#b99a6a', true)];
  /** A duck on the water, looking along −z. */
  const duck = () => [P(loft([[0, .1, .16], [.1, .16, .26], [.2, .1, .2]], 6), '#f4ead6', false), P(loft([[.16, .05, .05, 0, -.2], [.3, .07, .07, 0, -.22], [.36, .02, .02, 0, -.22]], 5), '#3f7a5a', false), P(bar(-.03, .03, .26, .3, -.36, -.27), '#e9a33c', false)];

  /* ---------- Trees and what the field leaves ---------- */
  /** A poplar: 11 m, slim, a row of them is a wall against the wind. k: its size. */
  const poplar = (k = 1, tint = C.poplar) => [S(wear(tube([[0, .26 * k], [2.2 * k, .17 * k]], 4), at.bark), '#ffffff', false), M('leaves', scaled(tube([[1.7 * k, .3 * k], [3.4 * k, 1.2 * k], [7.2 * k, 1.05 * k], [11.2 * k, .04]], 5), 4, 5), tint, true)];
  /** A tree that has stood at a crossing for a hundred years: a thick trunk, three clouds of leaves. h to the top, r of the whole crown. */
  const tree = (h = 9, r = 3.4, tint = C.leaf) => [S(wear(tube([[0, .62], [.5, .42], [h * .34, .3], [h * .44, .5]], 5), at.bark), '#ffffff', false),
    /* a wide lower crown that is flat underneath, a second one above and to one side, a small one on top: light on each from above */
    ...[[0, h * .4, 0, r, h * .26, 1], [-r * .3, h * .6, r * .14, r * .72, h * .2, .9], [r * .34, h * .72, -r * .1, r * .5, h * .19, 1.08]].map(([x, y, z, w, t, lum]) => M('leaves', scaled(tube([[y - t * .1, w * .3, w * .3, x, z], [y, w, w * .92, x, z], [y + t * .55, w * .84, w * .8, x, z], [y + t, w * .3, w * .3, x, z], [y + t * 1.08, .02, .02, x, z]], 6), 5, 1.4), tones(tint, lum)[0], true))];
  /** A sheaf, bound and stood up to dry. */
  const sheaf = () => [S(wear(tube([[0, .46], [.82, .24], [.9, .14], [1.3, .36], [1.3, .02]], 4), at.straw), '#ffffff', false)];
  /** A rick: the straw of a summer, 3.6 m high, with a post through it. */
  const rick = () => [S(wear(tube([[0, 2.1], [1.5, 2.3], [2.6, 1.6], [3.6, .15]], 7), at.straw), '#ffffff', true), P(bar(-.05, .05, 3.5, 4.2, -.05, .05), W[0], false)];
  const poppies = (w = 1.6) => cross(at.poppies, w, w / 2), reeds = (w = 1.4) => cross(at.reeds, w, w), tuft = (w = .7) => cross(at.tuft, w, w / 2);
  /** A fence of posts and two rails along x, l metres. */
  const fence = l => { const n = Math.max(1, Math.round(l / 2.6)); return [...Array.from({ length: n + 1 }, (_, i) => M('plain', bar(-l / 2 + i * l / n - .07, -l / 2 + i * l / n + .07, 0, 1.15, -.07, .07, 'y'), GREY[i % 3], false)), ...[.5, .95].map(y => M('plain', bar(-l / 2, l / 2, y, y + .1, -.035, .035, 'xX'), GREY[1], false))]; };
  /** Somebody of straw in an old coat, with the cap of a station on his head. Looks south. */
  const scarecrow = () => [P(bar(-.05, .05, 0, 2.1, -.05, .05), W[0], false), P(bar(-.95, .95, 1.5, 1.58, -.04, .04), W[0], false), M('plank', block(-.42, .42, .8, 1.66, -.16, .16, { size: 1.6, skip: 'y' }), '#8a5a7a'), P(bar(-.95, -.42, 1.36, 1.66, -.1, .1), '#8a5a7a', false), P(bar(.42, .95, 1.36, 1.66, -.1, .1), '#8a5a7a', false),
    S(crate(-.2, .2, 1.68, 2.1, -.18, .18, { all: at.sack }), '#ffffff', false), P(bar(-.24, .24, 2.08, 2.26, -.22, .22), '#26364f', false), P(bar(-.24, .24, 2.06, 2.1, .2, .42), '#26364f', false), ...small(cross(at.straw, .5, .3, .62))];

  /* ---------- Poles, lanterns, boards ---------- */
  /** A pole of the telegraph, 6 m as land/country.js has them far away, weathered grey, its arm across z with white insulators and the two wires at 5.4 and 5.9. */
  const pole = () => [S(wear(tube([[0, .12], [6, .08]], 4), at.grey), '#ffffff', true), P(bar(-.05, .05, 5.34, 5.44, -.62, .62), GREY[0], false), P(placed(bar(-.03, .03, 0, .7, -.03, .03), pose(0, 4.85, .08, 0, 1, .75)), GREY[0], false, true),
    ...[[5.44, -.5], [5.44, .5], [5.9, 0]].map(([y, z]) => P(bar(-.05, .05, y, y + .13, z - .05, z + .05), C.white, false)), P(bar(-.02, .13, 1.62, 1.86, -.17, .17), '#2f5fa8', false, true)];
  /** A lantern of the road, out: an iron post painted green with a foot, a cage of grey glass, and an arm from which a plate hangs. */
  const lantern = () => [P(bar(-.06, .06, .3, 2.5, -.06, .06, 'yY'), C.green), P(bar(-.16, .16, 0, .3, -.16, .16, 'y'), C.green, false), P(bar(-.1, .1, 1.05, 1.13, -.1, .1), C.brass, false, true), S(crate(-.2, .2, 2.5, 3, -.2, .2, { all: at.lampGlass, y: null, Y: null }), '#ffffff', false), P(tube([[3, .3], [3.25, .04]], 4), C.green, false)];
  /** A plate on the post of a lantern, w × h, its top at y: a board with the post through it, .08 thick to each side, to be written on both. */
  const plate = (w, h, y) => [M('plank', block(-w / 2, w / 2, y - h, y, -.08, .08, { size: 1.6 }), '#f6e6c6', false), P(bar(-w / 2 - .04, w / 2 + .04, y, y + .05, -.1, .1, 'y'), C.green, false, true)];
  /** A board in a frame of wood, looking south: w wide, from y0 to y1. No posts: it hangs on something. */
  const plaque = (w, y0, y1, tint = C.slate) => [P(bar(-w / 2, w / 2, y0, y1, -.02, .05, 'z'), tint, false), P(bar(-w / 2 - .1, w / 2 + .1, y0 - .1, y1 + .12, -.08, .02), W[0])];
  /** The same on two posts of its own, where there is nothing to hang it on. */
  const board = (w, y0, y1, tint = C.slate) => [...[-1, 1].map(s => P(bar(s * (w / 2 + .1) - .08, s * (w / 2 + .1) + .08, 0, y1 + .3, -.08, .08, 'y'), W[0])), ...plaque(w, y0, y1, tint), M('tile', gable(-w / 2 - .35, w / 2 + .35, -.3, .3, y1 + .28, y1 + .5), '#ffffff', false, true)];
  /** A gantry of iron over the lines, along x from −l/2 to l/2: columns at cols, a beam at h. The boards of the lines hang from it. */
  const gantry = (l, h, cols) => [...cols.flatMap(x => [S(crate(x - .15, x + .15, 0, h, -.15, .15, { all: at.iron, y: null, Y: null }), '#ffffff', true), P(bar(x - .28, x + .28, 0, .22, -.28, .28, 'y'), IRON, false, true)]), S(crate(-l / 2, l / 2, h, h + .55, -.2, .2, { all: at.iron, y: null }), '#ffffff', true),
    ...cols.slice(0, -1).flatMap((x, i) => { const n = cols[i + 1]; return [P(shape(tri => { for (const [a, b] of [[x + .15, n - .15], [n - .15, x + .15]]) { tri([a, h - .9, .02, 0, 0], [a + Math.sign(b - a) * .9, h, .02, 1, 0], [a, h, .02, 1, 1]); tri([a, h - .9, -.02, 0, 0], [a, h, -.02, 1, 1], [a + Math.sign(b - a) * .9, h, -.02, 1, 0]); } }, { flat: true }), IRON, false, true)]; })];
  const bench = (w = 2.4) => [P(bar(-w / 2, w / 2, .4, .47, -.25, .25), W[1]), P(bar(-w / 2, w / 2, .55, 1, -.3, -.24), W[1], false), ...[-1, 1].map(s => P(bar(s * (w / 2 - .12) - .05, s * (w / 2 - .12) + .05, 0, .4, -.22, .22), DARK, false))];
  /** A red book lying flat. */
  const book = () => [S(crate(-.16, .16, 0, .07, -.22, .22, { Y: at.book, all: part(at.book, 0, 0, .12, 1) }))];
  const sack = () => [S(crate(-.42, .42, 0, .34, -.27, .27, { all: at.sack }), '#ffffff')];
  /** A heap of them, and the box that came by train: closed, with iron on its corners. */
  const sacks = () => [[0, 0, 0, .1], [.9, 0, .1, -.2], [.4, .34, .05, .3], [-.8, 0, .5, 1.2], [1.6, 0, -.3, .5]].flatMap(([x, y, z, r]) => moved(sack(), pose(x, y, z, r)));
  /** Sacks stacked as a store stacks them: n layers of three, crossed. */
  const stack = (n = 3) => Array.from({ length: n }, (_, i) => [-.6, 0, .6].flatMap(a => moved([{ ...sack()[0], line: i === n - 1 }], pose(i % 2 ? 0 : a, i * .33, i % 2 ? a : 0, i % 2 ? Math.PI / 2 : 0)))).flat();
  const box = (s = 1.8) => [S(crate(-s / 2, s / 2, 0, s, -s / 2, s / 2, { all: at.plank })), ...[-1, 1].flatMap(a => [-1, 1].map(b => P(bar(a * s / 2 - .06, a * s / 2 + .06, 0, s + .03, b * s / 2 - .06, b * s / 2 + .06), DARK, false))), P(bar(-s / 2 - .04, s / 2 + .04, s - .12, s + .02, -s / 2 - .04, s / 2 + .04), W[0])];
  /** Crates as one leaves them: two below, one on top, askew. tint: what is in them. */
  const crates = (tint = '#ffffff') => [[0, 0, 0, .1, .8], [.95, 0, .12, -.25, .7], [.4, .8, .05, .5, .62]].map(([x, y, z, r, s]) => S(placed(crate(-s / 2, s / 2, 0, s, -s / 2, s / 2, { all: at.plank, y: null }), pose(x, y, z, r)), tint));
  /** A can for milk, of zinc. */
  const churn = () => [P(loft([[0, .2], [.5, .2], [.62, .12], [.7, .15]], 6), C.zinc, false)];
  /** A barrel for rain under a pipe. */
  const barrel = () => [S(wear(loft([[0, .32], [.45, .4], [.9, .32]], 7), at.plank), '#b98a62', true), P(tube([[.28, .385], [.34, .395]], 7), IRON, false), P(tube([[.6, .385], [.66, .375]], 7), IRON, false)];
  /** The signal that lets trains leave: a mast with an arm. The lamp is room.js's, because it changes. */
  const mast = (h = 5) => [P(bar(-.09, .09, 1.2, h, -.09, .09, 'y'), '#f6ead2'), P(bar(-.09, .09, 0, 1.2, -.09, .09, 'yY'), DARK, false), P(bar(-.4, .4, 0, .16, -.4, .4), DARK, false), P(bar(-.2, .2, h - .9, h - .1, .09, .3), C.ink), ...Array.from({ length: 7 }, (_, i) => P(bar(-.2, .2, .7 + i * .55, .75 + i * .55, -.12, -.09), DARK, false, true)), P(loft([[h, .14], [h + .3, .02]], 4), C.red, false)];
  /** A telescope on a post: one looks along −x through it. */
  const telescope = () => [P(bar(-.07, .07, 0, 1.25, -.07, .07), DARK), S(placed(crate(-.4, .32, -.075, .075, -.075, .075, { all: at.brass }), pose(0, 1.34, 0, 0, 1, 0, -.1))), P(placed(bar(.32, .4, -.1, .1, -.1, .1), pose(0, 1.34, 0, 0, 1, 0, -.1)), DARK, false)];
  /** The bridge over the canal, down: planks, and a low rail on each side. Along z, from z0 to z1. As the coast has it. */
  const bridge = (x0, x1, z0, z1) => [S(crate(x0, x1, -.25, 0, z0, z1, { all: at.plank })), ...[x0, x1].flatMap(x => [P(bar(x - .08, x + .08, .78, .88, z0, z1), W[0]), ...Array.from({ length: 6 }, (_, i) => P(bar(x - .07, x + .07, 0, .8, z0 + i * (z1 - z0 - .14) / 5, z0 + .14 + i * (z1 - z0 - .14) / 5), W[0], false))])];
  /** The end of a line: two posts and a red beam. */
  const buffer = () => [P(bar(-.1, .1, 0, 1, -.8, -.6), DARK), P(bar(-.1, .1, 0, 1, .6, .8), DARK), P(bar(-.14, .14, .7, 1, -1, 1), C.red)];
  /** A cart with two big wheels and a shaft, along x. load: what stands on it. */
  const cart = (load = 'fish') => [M('plank', block(-1.3, 1.3, .78, .9, -.7, .7, { size: 1.6 }), '#c9a07a', true), ...[-.78, .78].map(z => S(card([-.62, .08, z], [.62, .08, z], [.62, 1.32, z], [-.62, 1.32, z], at.wheel, true), '#ffffff', false)),
    ...[-.66, .66].map(z => M('plank', block(-1.3, 1.3, .9, 1.28, z - .03, z + .03, { size: 1.6, skip: 'y' }), '#b98a62')), P(placed(bar(0, 1.9, -.04, .04, -.04, .04), pose(1.3, .84, -.5, 0, 1, 0, -.42)), W[0], false), P(placed(bar(0, 1.9, -.04, .04, -.04, .04), pose(1.3, .84, .5, 0, 1, 0, -.42)), W[0], false), P(bar(-.06, .06, .08, .78, -.3, -.2, 'y'), W[0], false, true),
    ...(load === 'fish' ? [[-.6, .9, 0], [.3, .9, .05], [-.15, 1.3, 0]].map(([x, y, z]) => S(crate(x - .4, x + .4, y, y + .4, z - .32, z + .32, { all: at.plank }), '#d9e3e6')) : load === 'sacks' ? [[-.55, .9, 0, 0], [.45, .9, .05, .2], [-.05, 1.24, 0, 1.5]].flatMap(([x, y, z, r]) => moved(sack(), pose(x, y, z, r))) : load === 'hay' ? [S(wear(loft([[.9, 1.2, .75], [1.6, 1.3, .8], [2.2, .7, .4]], 6), at.straw), '#ffffff', true)] : [])];
  /** A barrow on two small wheels that a porter tips back: a sack on it. */
  const barrow = () => [P(placed(bar(-.3, .3, 0, 1.4, -.03, .03), pose(0, .16, 0, 0, 1, -.42)), W[0]), P(bar(-.3, .3, .1, .16, -.02, .3), W[0], false), ...[-.34, .34].map(x => P(placed(loft([[-.03, .16], [.03, .16]], 7), pose(x, .16, 0, 0, 1, 0, Math.PI / 2)), DARK, false)), ...moved(sack(), pose(0, .2, .18, 0, 1, -.42))];
  /** A stone that ground wheat for fifty years, leaning on a wall. */
  const millstone = () => [M('stone', scaled(placed(loft([[-.12, .62], [.12, .62]], 10), pose(0, .6, 0, 0, 1, Math.PI / 2 - .2)), 2.4, .2), '#e6ddd0', true), P(placed(loft([[-.13, .1], [.13, .1]], 5), pose(0, .6, 0, 0, 1, Math.PI / 2 - .2)), DARK, false)];
  /** A trolley for luggage with two trunks. */
  const trolley = () => [P(bar(-.8, .8, .3, .38, -.45, .45), W[1]), ...[[-.6, -.4], [.6, -.4], [-.6, .4], [.6, .4]].map(([x, z]) => P(bar(x - .1, x + .1, 0, .3, z - .04, z + .04), DARK, false)), P(bar(.76, .82, .38, 1.1, -.45, -.39), DARK, false), P(bar(.76, .82, .38, 1.1, .39, .45), DARK, false), S(crate(-.6, .2, .38, .82, -.3, .3, { all: at.plank }), '#8a5a7a'), S(crate(-.5, .15, .82, 1.1, -.24, .24, { all: at.plank }), '#5a7a8a')];
  /** A tub with red flowers at a door. */
  const tub = () => [M('plank', block(-.3, .3, 0, .46, -.3, .3, { size: 1.6, skip: 'y' }), '#6f9a8a', true), M('leaves', tube([[.4, .26], [.62, .36], [.82, .12], [.84, .01]], 5), C.leafDark, false), ...moved(small(cross(at.poppies, .7, .35)), pose(0, .62, 0))];
  /** The tank from which engines drink: a drum of brick, a tank of iron on beams, a roof, an arm with a hose to the west. 9.2 m. */
  const tank = () => [M('brick', scaled(tube([[0, 1.75], [.5, 1.7], [.5, 1.55], [5, 1.45]], 9), 14, 3.1), C.brick, true), M('stone', scaled(tube([[5, 1.45], [5, 1.7], [5.3, 1.7], [5.3, 2.15]], 9), 6, .3), C.stone, false), S(wear(tube([[5.3, 2.15], [7.7, 2.15]], 10), at.iron), '#ffffff', true),
    M('plank', scaled(tube([[7.7, 2.15], [7.7, 2.35], [7.82, 2.35], [8.7, .1]], 10), 9, 1.2), '#8a5a44', true), P(placed(bar(-3.1, 0, -.09, .09, -.09, .09), pose(-2.1, 5.9, 0, 0, 1, 0, .22)), IRON, false), P(bar(-5.2, -5.02, 3.4, 5.25, -.09, .09), '#5a4a3a', false),
    S(hung('N', -1.76, 0, 0, 1.0, 2.2, part(at.gate, 0, 0, .48, 1), .02), '#ffffff', false), ...Array.from({ length: 9 }, (_, i) => P(bar(1.52, 1.62, .9 + i * .48, .95 + i * .48, -1.2, -.8), IRON, false, true))];
  /** A heap of coal between three low walls of brick, open to the west. */
  const bunker = () => [M('brick', block(-1.5, 1.5, 0, 1.1, -1.3, -1.05, { size: 1.6, skip: 'y' }), C.brick), M('brick', block(-1.5, 1.5, 0, 1.1, 1.05, 1.3, { size: 1.6, skip: 'y' }), C.brick), M('brick', block(1.25, 1.5, 0, 1.1, -1.05, 1.05, { size: 1.6, skip: 'y' }), C.brick), S(wear(loft([[0, 1.3, 1.05, -.1, 0], [.5, 1.1, .9, .1, 0], [1.25, .2, .2, .3, 0]], 7), at.coal), '#ffffff', false)];
  /** Sleepers and rails that wait to be laid. */
  const sleepers = () => [...[[0, 0], [0, .24], [0, .48]].flatMap(([x, y], i) => [-.9, -.3, .3, .9].slice(0, 4 - i).map(z => M('plank', block(-1.25, 1.25, y, y + .22, z - .13 + i * .3, z + .13 + i * .3, { size: 1.6, skip: 'y' }), '#6a4a3a', i === 2))), P(bar(-2.4, 2.4, 0, .12, 1.5, 1.58), '#8a8f92', false), P(bar(-2.2, 2.6, 0, .12, 1.72, 1.8), '#8a8f92', false)];
  /** A roller of stone with which a floor is made hard, and its shaft. */
  const roller = () => [M('stone', scaled(placed(loft([[-.6, .42], [.6, .42]], 9), pose(0, .42, 0, 0, 1, 0, Math.PI / 2)), 3, .6), '#e6ddd0', true), P(bar(-.75, .75, .38, .46, -.04, .04), W[0], false), P(bar(-.75, -.68, .38, .46, 0, 1.5), W[0], false), P(bar(.68, .75, .38, .46, 0, 1.5), W[0], false), P(bar(-.75, .75, .38, .46, 1.44, 1.52), W[0], false)];
  /** A fork and a rake against something: along z they lean back. */
  const tools = () => [P(placed(bar(-.025, .025, 0, 1.9, -.025, .025), pose(-.2, 0, 0, 0, 1, -.3)), W[0], false, true), P(placed(bar(-.025, .025, 0, 1.8, -.025, .025), pose(.15, 0, 0, 0, 1, -.26, .1)), W[0], false, true), P(placed(bar(-.2, .2, 1.74, 1.8, -.03, .03), pose(.15, 0, 0, 0, 1, -.26, .1)), W[0], false, true)];
  /** Blocks of the Mountain, white with a mauve grain. */
  const blocks = () => [[0, 0, 0, 1, .1], [1.25, 0, .1, .9, -.2], [.5, .62, .05, .8, .3]].map(([x, y, z, w, r]) => M('stone', placed(block(-w / 2, w / 2, 0, .62, -.4, .4, { size: 1.6 }), pose(x, y, z, r)), '#efe2ea', true));
  /** A milestone: white stone of the Mountain, 1.25 m, with a rounded head. Its face looks south. */
  const stone = () => [P(bar(-.38, .38, 0, 1.22, -.14, .14), '#f4ece0'), P(bar(-.3, .3, 1.22, 1.3, -.12, .12), '#f4ece0', false)];
  /** A knot in a cable: a coil that hangs, and its end. */
  const knot = () => [P(loft([[0, .05], [.05, .11], [.14, .11], [.19, .05]], 6), C.ink, false), P(bar(-.012, .012, -.3, 0, -.012, .012), C.ink, false)];
  return { cart, blocks, stone, engine, coach, open, wagon, puff, mill, rotor, HUB, silo, dovecote, HOLES, bird, hen, stork, nest, duck, pole, lantern, plate, plaque, board, gantry, bench, book, sack, sacks, stack, box, crates, churn, barrel, mast, telescope, bridge, buffer,
    poplar, tree, sheaf, rick, poppies, reeds, tuft, fence, scarecrow, barrow, millstone, trolley, tub, tank, bunker, sleepers, roller, tools, knot, gable, hung };
}
