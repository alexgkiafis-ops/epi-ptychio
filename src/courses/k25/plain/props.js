/* The things of the Κάμπος, as shapes: the station, the train, a mill, the silo, the dovecote, the hut of the switch, poles, lanterns, boards on
   posts. Each is a list of parts { s: shape, m: 'sheet' | 'plain' | 'tile' | …, tint, line }, feet at y 0 and middle at the origin, looking south
   unless it says otherwise. room.js puts them into the picture: still things into one batch(), moving ones each into its own.
     createProps(at) → { station, engine, coach, open, wagon, mill, rotor, silo, dovecote, bird, hut, pole, lantern, board, bench, book, sack, … }
     WAGON   how long a wagon is with its coupling, and how high the floor of the open one is */
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { card, crate, part } from '../../../world/kit.js';
import { C, tones } from './look.js';

export const WAGON = { long: 6, floor: .85, seat: 1.3 };
const P = (s, tint = '#ffffff', line = true) => ({ s, m: 'plain', tint, line }), bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
export const moved = (parts, at) => parts.map(p => ({ ...p, s: placed(p.s, at) }));
/** A roof with its ridge along x, from the eaves at y0 up to y1. Tiles: 1.6 m of picture. */
const gable = (x0, x1, z0, z1, y0, y1) => shape(tri => {
  const zc = (z0 + z1) / 2, l = Math.hypot(zc - z0, y1 - y0) / 1.6, u0 = x0 / 1.6, u1 = x1 / 1.6;
  tri([x0, y0, z1, u0, 0], [x1, y0, z1, u1, 0], [x1, y1, zc, u1, l]); tri([x0, y0, z1, u0, 0], [x1, y1, zc, u1, l], [x0, y1, zc, u0, l]);
  tri([x1, y0, z0, u1, 0], [x0, y0, z0, u0, 0], [x0, y1, zc, u0, l]); tri([x1, y0, z0, u1, 0], [x0, y1, zc, u0, l], [x1, y1, zc, u1, l]);
}, { flat: true });
/** The two walls under its ends. */
const ends = (x0, x1, z0, z1, y0, y1) => shape(tri => { const zc = (z0 + z1) / 2; tri([x0, y0, z0, 0, 0], [x0, y0, z1, 1, 0], [x0, y1, zc, .5, 1]); tri([x1, y0, z1, 0, 0], [x1, y0, z0, 1, 0], [x1, y1, zc, .5, 1]); }, { flat: true });
const lying = (s, x, y, z) => placed(s, pose(x, y, z, 0, 1, 0, Math.PI / 2));   /* a loft along x instead of up */

export function createProps(at) {
  const S = (s, tint = '#ffffff', line = true) => ({ s, m: 'sheet', tint, line }), M = (m, s, tint = '#ffffff', line = false) => ({ s, m, tint, line });
  const W = tones(C.wood, .7, 1, 1.15), DARK = '#4b3a4c', patch = (pic, x = .02, y = .62) => part(at[pic], x, y, x + .08, y + .1);
  /** A picture on a wall that looks south (z1) or north (z0), east (x1) or west (x0). */
  const hung = (side, where, along, y, w, h, skin, out = .04) => {
    const a = along - w / 2, b = along + w / 2, q = side === 'S' ? [[a, where + out], [b, where + out]] : side === 'N' ? [[b, where - out], [a, where - out]] : side === 'E' ? [[where + out, b], [where + out, a]] : [[where - out, a], [where - out, b]];
    return card([q[0][0], y, q[0][1]], [q[1][0], y, q[1][1]], [q[1][0], y + h, q[1][1]], [q[0][0], y + h, q[0][1]], skin);
  };

  /** The station: two rooms under one roof of red tiles and an open way between them, x0 … x1, the way from p0 to p1. Its clock looks south. */
  function station({ x0, x1, z0, z1, p0, p1, h = 3.3, top = 5.3 }) {
    const parts = [];
    for (const [a, b] of [[x0, p0], [p1, x1]]) parts.push(S(crate(a, b, 0, h, z0, z1, { all: at.wall, y: null, Y: null })));
    parts.push(S(crate(p0, p1, 2.7, h, z0, z1, { all: patch('wall', .1, .1), Y: null }), '#ffffff', false));
    parts.push(M('tile', gable(x0 - .7, x1 + .7, z0 - .9, z1 + .9, h - .12, top)), P(ends(x0 - .05, x1 + .05, z0, z1, h, top - .42), C.cream, false));
    parts.push(P(bar(x0 - .7, x1 + .7, h - .22, h - .1, z0 - .9, z1 + .9), W[0]));
    const xc = (p0 + p1) / 2;
    for (const [side, z] of [['S', z1], ['N', z0]]) for (const [x, kind] of [[x0 + 1.5, 'window'], [p0 - 1.2, 'door'], [p1 + 1.2, 'window'], [x1 - 1.5, 'window']]) parts.push(S(kind === 'door' ? hung(side, z, x, 0, 1.15, 2.1, at.door) : hung(side, z, x, 1.05, 1.3, 1.3, at.window), '#ffffff', false));
    parts.push(S(card([xc - .6, 3.9, z1 + .96], [xc + .6, 3.9, z1 + .96], [xc + .6, 5.1, z1 + .96], [xc - .6, 5.1, z1 + .96], at.clock), '#ffffff', false), P(bar(xc - .75, xc + .75, 3.75, 5.25, z1 + .5, z1 + .94), C.cream));
    return parts;
  }
  /** Wheels and frame under anything that rolls. */
  const under = (l = 2.8) => [P(bar(-l, l, .5, .85, -1.2, 1.2), DARK), ...[-1.7, 1.7].flatMap(x => [P(bar(x - .7, x + .7, 0, .62, -1.02, 1.02), C.ink, false)]), P(bar(l, l + .2, .55, .78, -.2, .2), DARK, false), P(bar(-l - .2, -l, .55, .78, -.2, .2), DARK, false)];
  /** The engine looks west (−x): boiler, chimney, brass dome, cab. smoke: where it comes out. */
  const engine = () => [...under(), P(lying(loft([[-1.7, 1.02], [1.9, 1.02]], 10), -.9, 1.92, 0), C.green), P(lying(loft([[-.12, 1.08], [.12, 1.08]], 10), -2.5, 1.92, 0), C.brass), P(lying(loft([[-.12, 1.08], [.12, 1.08]], 10), -.6, 1.92, 0), C.brass),
    S(crate(.8, 2.8, .85, 3.35, -1.25, 1.25, { Z: at.engine, z: at.engine, x: patch('engine', .02, .4), X: patch('engine', .02, .4), Y: null }), '#ffffff'), P(bar(.6, 3, 3.35, 3.5, -1.4, 1.4), DARK),
    S(hung('S', 1.25, 1.8, 2.1, .9, .8, at.window), '#ffffff', false), S(hung('N', -1.25, 1.8, 2.1, .9, .8, at.window), '#ffffff', false),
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

  /** A mill of stone with a cap: 11 m with a sail straight up. Its door looks south. hub: where the sails turn. */
  const mill = () => [P(loft([[0, 2.6], [.5, 2.45], [7.1, 1.75]], 9), C.cream), P(loft([[7.1, 2.05], [7.5, 1.9], [8.9, .12]], 9), '#9a4a34'), S(hung('S', 2.42, 0, 0, 1.1, 2, at.door), '#ffffff', false), S(hung('S', 2.02, 0, 4.2, .8, .8, at.window), '#ffffff', false),
    P(placed(loft([[-.5, .2], [.5, .2]], 6), pose(0, 7.4, 2.1, 0, 1, Math.PI / 2)), DARK, false)];
  const HUB = { y: 7.4, z: 2.65 };
  /** Four sails, turning round z. */
  const rotor = () => [0, 1, 2, 3].flatMap(k => { const m = pose(0, 0, 0, 0, 1, 0, k * Math.PI / 2); return [{ ...P(placed(bar(-.07, .07, 0, 3.6, -.05, .05), m), W[0], false) }, { ...S(placed(card([.07, .5, .02], [.95, .5, .02], [.95, 3.5, .02], [.07, 3.5, .02], at.sail, true), m), '#ffffff', false) }]; }).concat([P(placed(loft([[-.12, .22], [.12, .22]], 6), pose(0, 0, 0, 0, 1, Math.PI / 2)), DARK, false)]);

  /** The silo: r 5, 18 m to the tip. Its door for sacks is a porch on the east side. */
  const silo = () => [P(loft([[0, 5], [15, 5], [15.25, 5.35], [15.5, 5.05], [18, .3]], 16), C.white), ...[4.9, 9.9].map(y => P(loft([[y, 5.06], [y + .22, 5.06]], 16), '#b7a79c', false)), P(loft([[15.3, 5.2], [15.5, 5.06], [18.02, .32]], 16), '#c9b3a2', false),
    P(bar(4.6, 5.9, 0, 2.7, -1.35, 1.35), W[1]), P(bar(5.9, 5.94, .05, 2.4, -1.05, 1.05), '#2a1a22', false), P(bar(4.5, 6.15, 2.7, 2.9, -1.5, 1.5), W[0]),
    ...Array.from({ length: 12 }, (_, i) => P(bar(-.35, .35, 1 + i * 1.15, 1.08 + i * 1.15, 5.02, 5.1), DARK, false)), P(bar(-.4, -.33, .4, 14.6, 5.02, 5.12), DARK, false), P(bar(.33, .4, .4, 14.6, 5.02, 5.12), DARK, false)];
  /** A dovecote on a post of 3 m, four holes that look south. holes: where they are, on its face. */
  const HOLES = [-.6, -.2, .2, .6].map(x => ({ x, y: 3.5, z: .46 }));
  const dovecote = () => [P(bar(-.11, .11, 0, 3.05, -.11, .11), W[0]), P(bar(-.95, .95, 3.05, 3.15, -.6, .7), W[1]), P(bar(-.9, .9, 3.15, 3.95, -.45, .45), C.white), M('tile', gable(-1.05, 1.05, -.62, .62, 3.92, 4.5)), P(ends(-.9, .9, -.45, .45, 3.95, 4.42), C.white, false),
    ...HOLES.map(h => P(bar(h.x - .13, h.x + .13, h.y - .16, h.y + .16, .45, .465), '#2a1a22', false))];
  /** A pigeon as small as they are from below: body, head, beak. No outline. */
  const bird = (tint = '#8d8fa6') => [P(loft([[0, .02], [.07, .1, .13], [.17, .09, .12], [.24, .03]], 6), tint, false), P(loft([[.2, .05, .05, 0, -.1], [.3, .06, .06, 0, -.11], [.36, .02, .02, 0, -.11]], 6), '#7a7c96', false), P(bar(-.015, .015, .28, .31, -.21, -.16), '#e9a33c', false)];
  /** The hut of whoever throws the switch: one room, a window with a sill to the north (towards the line), a door to the east. */
  const hut = () => [S(crate(-1.6, 1.6, 0, 2.5, -1.5, 1.5, { all: at.wall, y: null, Y: null })), M('tile', gable(-2.1, 2.1, -2, 2, 2.4, 3.6)), P(ends(-1.62, 1.62, -1.5, 1.5, 2.5, 3.3), C.cream, false), S(hung('N', -1.5, -.2, 1.05, 1.3, 1.3, at.window), '#ffffff', false),
    P(bar(-1, .6, .98, 1.06, -1.95, -1.5), W[1]), S(hung('E', 1.6, .3, 0, 1.1, 2, at.door), '#ffffff', false)];
  /** A pole of the telegraph, 6 m as land/country.js has them far away, its bar across z and the two wires at 5.4 and 5.9. */
  const pole = () => [P(bar(-.09, .09, 0, 6, -.09, .09), W[0]), P(bar(-.06, .06, 5.34, 5.46, -.6, .6), W[0], false), ...[5.4, 5.9].map(y => P(bar(-.12, .12, y - .06, y + .06, -.12, .12), C.white, false))];
  /** A lantern of the road, out: a post and a cage of grey glass. */
  const lantern = () => [P(bar(-.07, .07, 0, 2.5, -.07, .07), DARK), P(bar(-.3, .3, .0, .14, -.3, .3), DARK, false), S(crate(-.2, .2, 2.5, 3, -.2, .2, { all: at.lampGlass, y: null }), '#ffffff'), P(loft([[3, .3], [3.25, .04]], 4), DARK, false)];
  /** A board on two posts, looking south: w wide, from y0 to y1. */
  const board = (w, y0, y1, tint = C.slate) => [...[-1, 1].map(s => P(bar(s * (w / 2 + .09) - .09, s * (w / 2 + .09) + .09, 0, y1 + .12, -.09, .09), W[0])), P(bar(-w / 2, w / 2, y0, y1, -.06, .05), tint), P(bar(-w / 2 - .06, w / 2 + .06, y1, y1 + .08, -.1, .1), W[0], false)];
  const bench = (w = 2.4) => [P(bar(-w / 2, w / 2, .4, .47, -.25, .25), W[1]), P(bar(-w / 2, w / 2, .55, 1, -.3, -.24), W[1]), ...[-1, 1].map(s => P(bar(s * (w / 2 - .12) - .05, s * (w / 2 - .12) + .05, 0, .4, -.22, .22), DARK, false))];
  /** A red book lying flat. */
  const book = () => [S(crate(-.16, .16, 0, .07, -.22, .22, { Y: at.book, all: part(at.book, 0, 0, .12, 1) }))];
  const sack = () => [S(crate(-.42, .42, 0, .34, -.27, .27, { all: at.sack }), '#ffffff')];
  /** A heap of them, and the box that came by train: closed, with iron on its corners. */
  const sacks = () => [[0, 0, 0, .1], [.9, 0, .1, -.2], [.4, .34, .05, .3], [-.8, 0, .5, 1.2], [1.6, 0, -.3, .5]].flatMap(([x, y, z, r]) => moved(sack(), pose(x, y, z, r)));
  const box = (s = 1.8) => [S(crate(-s / 2, s / 2, 0, s, -s / 2, s / 2, { all: at.plank })), ...[-1, 1].flatMap(a => [-1, 1].map(b => P(bar(a * s / 2 - .06, a * s / 2 + .06, 0, s + .03, b * s / 2 - .06, b * s / 2 + .06), DARK, false))), P(bar(-s / 2 - .04, s / 2 + .04, s - .12, s + .02, -s / 2 - .04, s / 2 + .04), W[0])];
  /** The signal that lets trains leave: a mast with an arm. The lamp is room.js's, because it changes. */
  const mast = (h = 5) => [P(bar(-.09, .09, 0, h, -.09, .09), DARK), P(bar(-.4, .4, 0, .16, -.4, .4), DARK, false), P(bar(-.2, .2, h - .9, h - .1, .09, .3), C.ink), ...Array.from({ length: 7 }, (_, i) => P(bar(-.2, .2, .7 + i * .55, .75 + i * .55, -.12, -.09), DARK, false))];
  /** A telescope on a post: one looks along −x through it. */
  const telescope = () => [P(bar(-.07, .07, 0, 1.25, -.07, .07), DARK), S(placed(crate(-.4, .32, -.075, .075, -.075, .075, { all: at.brass }), pose(0, 1.34, 0, 0, 1, 0, -.1))), P(placed(bar(.32, .4, -.1, .1, -.1, .1), pose(0, 1.34, 0, 0, 1, 0, -.1)), DARK, false)];
  /** The bridge over the canal, down: planks, and a low rail on each side. Along z, from z0 to z1. */
  const bridge = (x0, x1, z0, z1) => [S(crate(x0, x1, -.25, 0, z0, z1, { all: at.plank })), ...[x0, x1].flatMap(x => [P(bar(x - .08, x + .08, .78, .88, z0, z1), W[0]), ...Array.from({ length: 6 }, (_, i) => P(bar(x - .07, x + .07, 0, .8, z0 + i * (z1 - z0 - .14) / 5, z0 + .14 + i * (z1 - z0 - .14) / 5), W[0], false))])];
  /** A shelter at the stop: a roof on two posts and a bench under it. */
  const shelter = () => [...[-1.5, 1.5].map(x => P(bar(x - .08, x + .08, 0, 2.5, -.08, .08), W[0])), M('tile', gable(-2.1, 2.1, -.9, .9, 2.4, 3)), ...bench(2.2)];
  /** The end of a line: two posts and a red beam. */
  const buffer = () => [P(bar(-.1, .1, 0, 1, -.8, -.6), DARK), P(bar(-.1, .1, 0, 1, .6, .8), DARK), P(bar(-.14, .14, .7, 1, -1, 1), C.red)];
  /** A hand cart with crates of fish from the coast: it came over the bridge as soon as that was down. */
  const cart = () => [P(bar(-1.1, 1.1, .55, .68, -.6, .6), W[1]), ...[-.66, .66].map(z => P(placed(loft([[-.04, .5], [.04, .5]], 10), pose(0, .5, z, 0, 1, Math.PI / 2)), DARK)), P(bar(1.1, 2, .6, .66, -.5, -.42), W[0], false), P(bar(1.1, 2, .6, .66, .42, .5), W[0], false),
    ...[[-.6, .68, 0], [.25, .68, .05], [-.2, 1.08, 0]].map(([x, y, z]) => S(crate(x - .38, x + .38, y, y + .4, z - .3, z + .3, { all: at.plank }), '#d9e3e6'))];
  /** Blocks of the Mountain, white with a mauve grain. */
  const blocks = () => [[0, 0, 0, 1, .1], [1.25, 0, .1, .9, -.2], [.5, .62, .05, .8, .3]].map(([x, y, z, w, r]) => P(placed(bar(-w / 2, w / 2, 0, .62, -.4, .4), pose(x, y, z, r)), '#efe2ea'));
  /** A milestone: white stone of the Mountain, 1.25 m, with a rounded head. Its face looks south. */
  const stone = () => [P(bar(-.38, .38, 0, 1.22, -.14, .14), '#f4ece0'), P(bar(-.3, .3, 1.22, 1.3, -.12, .12), '#f4ece0', false)];
  return { cart, blocks, stone, station, engine, coach, open, wagon, mill, rotor, HUB, silo, dovecote, HOLES, bird, hut, pole, lantern, board, bench, book, sack, sacks, box, mast, telescope, bridge, shelter, buffer };
}
