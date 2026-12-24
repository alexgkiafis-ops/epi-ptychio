/* The things of the mountain, as shapes: the head frame of the well, the towers of the lifts, their cars and gates, the cable car, the train, the
   wagon, the crane, cut blocks, pines, railings, boards. Each is a list of parts { s: shape, m: 'plain' | 'rock' | 'cut' | 'plank' | 'sheet', tint, line },
   with its feet at y 0 and its middle at the origin unless it says where it stands. room.js puts them into the picture. Lamps, poles, levers,
   books, the telescope and the booth are those of the coast (coast/props.js), which createLook() of look.js hands on as T.
     createProps() → { P, bar, strut, lattice, headframe, hoistCar, car, gate, gondola, pylon, train, wagon, crane, stone, pine, railing, board, shelter, buffer, switchStand, switchArm } */
import * as THREE from 'three';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { C, tones } from './look.js';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0), q = new THREE.Quaternion(), v = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
export const P = (s, tint = '#ffffff', line = true, m = 'plain') => ({ s, m, tint, line });
export const bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
export const moved = (parts, at) => parts.map(p => ({ ...p, s: placed(p.s, at) }));
/** A square beam from a to b ([x, y, z]), t thick. */
export function strut(a, b, t = .12) {
  const d = v.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]), l = d.length();
  q.setFromUnitVectors(UP, d.normalize());
  return placed(block(-t / 2, t / 2, 0, l, -t / 2, t / 2, { size: 0, skip: 'yY' }), new THREE.Matrix4().compose(new THREE.Vector3(...a), q, one));
}
/** A wheel that stands upright in the plane of x and y, its axle along z. */
const wheel = (r, wide = .12, sides = 10) => placed(loft([[-wide / 2, r], [wide / 2, r]], sides), pose(0, 0, 0, 0, 1, Math.PI / 2));

export function createProps() {
  const IRON = tones(C.rust, .7, 1, 1.22), WOOD = tones(C.wood, .7, 1, 1.15), BRASS = tones(C.bronze, .6, .82, 1), CUT = tones('#fff4fb', .8, .92, 1);

  /** An iron tower of four posts: x0 … x1, z0 … z1, from y0 to y1. rings: the heights of its level bars. cross: on which sides it is braced ('N' 'S' 'E' 'W'). */
  function lattice(x0, x1, z0, z1, y0, y1, rings, cross = 'NS', t = .16, tint = IRON[1], open = []) {   /* open: ['W2'] no strut across the third field of the west side: one walks through there */
    const parts = [], post = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
    for (const [x, z] of post) parts.push(P(bar(x - t / 2, x + t / 2, y0, y1, z - t / 2, z + t / 2, 'y'), tint, false));
    const ys = [...rings].sort((a, b) => a - b);
    for (const y of ys) for (let i = 0; i < 4; i++) { const [a, c] = post[i], [e, f] = post[(i + 1) % 4]; parts.push(P(strut([a, y, c], [e, y, f], t * .8), tint, false)); }
    const side = { N: [post[0], post[1]], S: [post[3], post[2]], W: [post[0], post[3]], E: [post[1], post[2]] };
    for (const s of cross) for (let i = 0; i + 1 < ys.length; i++) if (!open.includes(s + i)) { const [[a, c], [e, f]] = side[s]; parts.push(P(strut(i % 2 ? [a, ys[i], c] : [e, ys[i], f], i % 2 ? [e, ys[i + 1], f] : [a, ys[i + 1], c], t * .6), tint, false)); }
    return parts;
  }
  /** The head frame of the well: two pairs of wooden legs that lean together over a hole of `wide` metres, a beam, and the wheel the rope runs over. */
  function headframe(wide = 3.6, tall = 6.4) {
    const h = wide / 2 + .5, parts = [];
    for (const z of [-h, h]) { parts.push(P(strut([-h - .9, 0, z], [-.5, tall, z * .5], .26), WOOD[1])); parts.push(P(strut([h + .9, 0, z], [.5, tall, z * .5], .26), WOOD[1])); parts.push(P(strut([-h + .1, tall * .45, z * .78], [h - .1, tall * .45, z * .78], .16), WOOD[0], false)); }
    parts.push(P(bar(-.75, .75, tall - .1, tall + .16, -h * .5 - .25, h * .5 + .25), WOOD[0]), P(placed(wheel(.95, .16, 12), pose(0, tall + .95, 0)), IRON[1]), P(placed(wheel(.3, .3, 6), pose(0, tall + .95, 0)), BRASS[2], false));
    parts.push(P(bar(-.9, .9, tall + 2.1, tall + 2.3, -h * .5 - .5, h * .5 + .5), WOOD[2]), P(strut([-.6, tall, -h * .5], [-.6, tall + 2.1, -h * .5], .14), WOOD[0], false), P(strut([.6, tall, h * .5], [.6, tall + 2.1, h * .5], .14), WOOD[0], false));
    return parts;
  }
  /** A rail of iron on posts along x, from −long/2 to long/2. */
  function railing(long, tall = 1.05, tint = IRON[1]) {
    const parts = [P(bar(-long / 2, long / 2, tall - .08, tall, -.05, .05, 'xX'), tint, false), P(bar(-long / 2, long / 2, tall * .5 - .03, tall * .5 + .03, -.03, .03, 'xXyY'), tint, false)], n = Math.max(1, Math.round(long / (long > 20 ? 3.6 : 2.4)));
    for (let i = 0; i <= n; i++) parts.push(P(bar(-long / 2 + i * long / n - .05, -long / 2 + i * long / n + .05, 0, tall, -.05, .05, 'yY'), tint, false));
    return parts;
  }
  /** The platform of the hoist: planks w × w, a rail on three sides (not the south), feet at its floor. */
  function hoistCar(w = 3.3) {
    const h = w / 2;
    return [P(bar(-h, h, -.22, 0, -h, h), '#ffffff', true, 'plank'), P(bar(-h - .06, h + .06, -.3, -.2, -h - .06, h + .06), IRON[1], false),
      ...moved(railing(w), pose(0, 0, -h + .06)), ...moved(railing(w), pose(-h + .06, 0, 0, Math.PI / 2)), ...moved(railing(w), pose(h - .06, 0, 0, Math.PI / 2)),
      ...[[-h, -h], [h, -h], [h, h], [-h, h]].map(([x, z]) => P(strut([x * .96, 1, z * .96], [0, 3.4, 0], .07), IRON[0], false)), P(bar(-.16, .16, 3.3, 3.6, -.16, .16), BRASS[1])];
  }
  /** The gate of the hoist, w wide: it lies along x and swings round its west end. */
  const gate = (w = 3.2, tall = 1.05) => moved(railing(w, tall, BRASS[1]), pose(w / 2, 0, 0));
  /** A lift car: floor at y 0, open to the east and the west, bronze walls with a window north and south. w along x, d along z. */
  function car(w = 2.8, d = 2.6, tall = 2.4) {
    const x = w / 2, z = d / 2, parts = [P(bar(-x, x, -.2, 0, -z, z), '#ffffff', true, 'plank'), P(bar(-x - .05, x + .05, tall, tall + .22, -z - .05, z + .05), BRASS[1])];
    for (const s of [-1, 1]) {
      parts.push(P(bar(-x, x, 0, .95, s * z - .05, s * z + .05), BRASS[2]), P(bar(-x, x, tall - .35, tall, s * z - .05, s * z + .05), BRASS[2], false));
      for (const a of [-x + .06, 0, x - .06]) parts.push(P(bar(a - .06, a + .06, .95, tall - .35, s * z - .05, s * z + .05, 'yY'), BRASS[0], false));
    }
    parts.push(P(bar(-.18, .18, tall + .22, tall + .5, -.18, .18), IRON[1], false));
    return parts;
  }
  /** A gate of bars before a landing: w wide along z, round the origin, feet at 0. It goes up when it opens. */
  function grille(w = 2.6, tall = 2.3) {
    const parts = [P(bar(-.05, .05, tall - .1, tall, -w / 2, w / 2), BRASS[1], false), P(bar(-.05, .05, 0, .1, -w / 2, w / 2), BRASS[1], false), P(bar(-.04, .04, tall * .5, tall * .5 + .08, -w / 2, w / 2), BRASS[1], false)];
    for (let i = 0; i <= 6; i++) parts.push(P(bar(-.035, .035, .1, tall - .1, -w / 2 + i * w / 6 - .035, -w / 2 + i * w / 6 + .035, 'yY'), BRASS[0], false));
    return parts;
  }
  /** The cabin of the cable car: floor at y 0, 2.6 long (x) and 2.2 wide, windows all round, and the arm that holds it to the rope 6.6 m above. */
  function gondola() {
    const x = 1.3, z = 1.1, tall = 2.3, parts = [P(bar(-x, x, -.18, 0, -z, z), C.red), P(bar(-x - .08, x + .08, tall, tall + .2, -z - .08, z + .08), C.red), P(bar(-x + .2, x - .2, tall + .2, tall + .34, -z + .2, z - .2), '#a82a26', false)];
    for (const s of [-1, 1]) { parts.push(P(bar(-x, x, 0, 1, s * z - .05, s * z + .05), C.red), P(bar(-x, x, 1, 1.08, s * z - .07, s * z + .07), CUT[2], false)); for (const a of [-x + .06, -.45, .45, x - .06]) parts.push(P(bar(a - .05, a + .05, 1, tall, s * z - .05, s * z + .05, 'yY'), '#a82a26', false)); }
    parts.push(P(strut([0, tall + .3, 0], [0, 6.2, 0], .14), IRON[1], false), P(bar(-.9, .9, 6.2, 6.36, -.1, .1), IRON[1], false), P(placed(wheel(.28, .14, 8), pose(-.7, 6.6, 0)), IRON[2], false), P(placed(wheel(.28, .14, 8), pose(.7, 6.6, 0)), IRON[2], false));
    return parts;
  }
  /** The door of the cabin: a red half door with a white rail, w wide along z. */
  const hatch = (w = 2.1) => [P(bar(-.05, .05, 0, 1, -w / 2, w / 2), C.red), P(bar(-.07, .07, 1, 1.08, -w / 2, w / 2), CUT[2], false)];
  /** Two iron posts with a beam and the great wheel of the rope between them: the posts at z ±half, the wheel at height `tall`. */
  function pylon(half = 2.4, tall = 6.6) {
    return [...[-1, 1].flatMap(s => [P(bar(-.16, .16, 0, tall + .9, s * half - .16, s * half + .16, 'y'), IRON[1]), P(strut([0, tall - 1.4, s * (half - 1.6)], [0, tall + .7, s * half], .12), IRON[0], false)]),
      P(bar(-.18, .18, tall + .7, tall + 1, -half - .3, half + .3), IRON[1]), P(placed(loft([[-.1, 1.15], [.1, 1.15]], 12), pose(0, tall, 0)), IRON[2]), P(bar(-.1, .1, tall - .1, tall + .8, -.1, .1), BRASS[1], false)];
  }
  /** The wheel of the upper end of the rope, held out from the front of the hall by a frame of iron: nothing of it stands on the ground. The hall front is at x 0,
      its piers at z ±half and `piers` high, the wheel `reach` metres out and `tall` up. */
  function jib(reach = 4.2, tall = 8.8, half = 5, piers = 4.4) {
    return [...[-1, 1].flatMap(s => [P(strut([0, piers, s * half], [reach, tall + .6, s * .7], .2), IRON[1]), P(strut([0, piers + 2.2, s * half * .5], [reach, tall + .6, s * .7], .12), IRON[0], false)]),
      P(bar(reach - .18, reach + .18, tall + .5, tall + .8, -.9, .9), IRON[1]), P(strut([-.2, piers + 2.5, 0], [reach, tall + .75, 0], .16), IRON[0], false), P(placed(loft([[-.1, 1.15], [.1, 1.15]], 10), pose(reach, tall, 0)), IRON[2]), P(bar(reach - .1, reach + .1, tall - .1, tall + .6, -.1, .1), BRASS[1], false)];
  }
  /** The train of the plain: an engine that looks along −x and two wagons behind it, on wheels, the floor of the wagons at y `floor`. The middle of the first wagon is at x 0. */
  function train(floor = .5) {
    const GREEN = tones(C.train, .8, 1, 1.25), parts = [], wheels = (x0, x1, n, r = .42) => { for (let i = 0; i < n; i++) for (const z of [-1.02, 1.02]) parts.push(P(placed(wheel(r, .14, 6), pose(x0 + (x1 - x0) * (n > 1 ? i / (n - 1) : .5), r, z)), '#3a2c34', false)); };
    /* engine: x −12.2 … −5.2 */
    parts.push(P(bar(-12, -5.4, floor - .12, floor + .12, -1.15, 1.15), IRON[1]), P(placed(loft([[7.6, 1.02], [11.7, 1.02]], 10), pose(0, floor + 1.25, 0, 0, 1, 0, Math.PI / 2)), GREEN[1]));
    parts.push(P(bar(-7.6, -5.4, floor + .12, floor + 2.9, -1.2, 1.2), GREEN[1]), P(bar(-7.8, -5.2, floor + 2.9, floor + 3.08, -1.35, 1.35), C.roof), P(bar(-7.62, -7.58, floor + 1.7, floor + 2.5, -.8, .8), C.glass, false),
      P(loft([[floor + 2.2, .26, .26, -10.9], [floor + 3.3, .3, .3, -10.9], [floor + 3.5, .42, .42, -10.9]], 8), IRON[1]), P(loft([[floor + 2.2, .32, .32, -9.2], [floor + 2.7, .3, .3, -9.2]], 8), BRASS[2]), P(bar(-12.3, -11.7, floor - .1, floor + .5, -1.2, 1.2), C.red));
    wheels(-11.2, -6.2, 3, .55);
    /* two wagons: −4.6 … 4.6 with the door to the north at x 0, and 5.4 … 12.4 */
    for (const [x0, x1, door] of [[-4.6, 4.6, true], [5.4, 12.4, false]]) {
      parts.push(P(bar(x0, x1, floor - .12, floor, -1.25, 1.25), IRON[1]), P(bar(x0 - .1, x1 + .1, floor + 2.6, floor + 2.8, -1.4, 1.4), C.trainDark), P(bar(x0, x1, floor, floor + 2.6, 1.15, 1.25), GREEN[1]), P(bar(x0, x0 + .1, floor, floor + 2.6, -1.25, 1.25), GREEN[0]), P(bar(x1 - .1, x1, floor, floor + 2.6, -1.25, 1.25), GREEN[0]));
      for (const [a, c] of door ? [[x0, -.85], [.85, x1]] : [[x0, x1]]) { parts.push(P(bar(a, c, floor, floor + 1.1, -1.25, -1.15), GREEN[1]), P(bar(a, c, floor + 2.1, floor + 2.6, -1.25, -1.15), GREEN[1], false)); for (let x = a + .05; x <= c; x += Math.max(.8, (c - a - .1) / Math.max(1, Math.round((c - a) / 1.5)))) parts.push(P(bar(x - .05, x + .05, floor + 1.1, floor + 2.1, -1.25, -1.15, 'yY'), GREEN[0], false)); }
      parts.push(P(bar(x0 - .02, x1 + .02, floor + 1.02, floor + 1.2, -1.28, 1.28, 'yY'), '#f1e2c2', false), P(bar(x0 - .02, x1 + .02, floor - .34, floor - .1, -1.2, 1.2, 'yY'), '#2a2a34', false));
      wheels(x0 + .9, x1 - .9, 2);
    }
    parts.push(P(bar(-5.4, -4.6, floor - .05, floor + .05, -.1, .1), IRON[0], false), P(bar(4.6, 5.4, floor - .05, floor + .05, -.1, .1), IRON[0], false));
    return parts;
  }
  /** The wagon of the quarry on its narrow rail (along x), with a cut block in it. */
  const wagon = () => [P(bar(-1.1, 1.1, .45, .56, -.62, .62), IRON[1]), P(bar(-1.1, 1.1, .56, 1.05, -.66, -.58), WOOD[1]), P(bar(-1.1, 1.1, .56, 1.05, .58, .66), WOOD[1]), P(bar(-1.14, -1.06, .56, 1.05, -.62, .62), WOOD[0]), P(bar(1.06, 1.14, .56, 1.05, -.62, .62), WOOD[0]),
    P(bar(-.7, .6, .56, 1.3, -.48, .48), CUT[2], true, 'block'), ...[[-.7, -.5], [.7, -.5], [-.7, .5], [.7, .5]].map(([x, z]) => P(placed(wheel(.3, .1, 8), pose(x, .3, z)), IRON[0], false))];
  /** A crane of wood: a mast, a jib that reaches `reach` metres along −x, a rope, and a cut block that hangs `drop` below the tip. */
  function crane(tall = 7, reach = 5, drop = 3.2) {
    const tip = [-reach, tall + 1.2, 0];
    return [P(bar(-.2, .2, 0, tall, -.2, .2, 'y'), WOOD[1]), P(bar(-.9, .9, 0, .25, -.9, .9), WOOD[0]), P(strut([0, tall * .55, 0], tip, .2), WOOD[1]), P(strut([0, tall, 0], tip, .06), IRON[0], false), P(strut([0, tall, 0], [1.6, .2, 0], .06), IRON[0], false),
      P(strut(tip, [tip[0], tip[1] - drop, 0], .05), IRON[0], false), P(bar(tip[0] - .8, tip[0] + .8, tip[1] - drop - 1.1, tip[1] - drop, -.6, .6), CUT[2], true, 'block'), P(placed(wheel(.3, .12, 8), pose(tip[0], tip[1], 0)), IRON[1], false)];
  }
  /** A cut block, w × h × d. */
  const stone = (w = 1.6, h = 1, d = 1.1, tint = '#ffffff') => [P(bar(-w / 2, w / 2, 0, h, -d / 2, d / 2, 'y'), tint, true, 'block')];
  /** A pine: dark, narrow, three skirts. */
  const cone = (y0, y1, r) => shape(tri => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, c = (i + 1) / 5 * TAU; tri([Math.sin(a) * r, y0, Math.cos(a) * r, 0, 0], [Math.sin(c) * r, y0, Math.cos(c) * r, 1, 0], [0, y1, 0, .5, 1]); } }, { flat: true });
  const pine = (size = 1) => moved([P(bar(-.12, .12, 0, 1.4, -.12, .12, 'yY'), C.bark, false), P(cone(1.1, 2.9, 1.3), C.pineDark, true), P(cone(2.1, 3.9, 1.02), C.pine, false), P(cone(3.2, 4.9, .72), '#8ab25c', false)], pose(0, 0, 0, 0, size));
  /** A blue board w × h on two posts, its middle at height `up`. It looks along +z. */
  const board = (w, h, up, posts = true) => [P(bar(-w / 2 - .1, w / 2 + .1, up - h / 2 - .08, up + h / 2 + .08, -.08, -.01), C.blue), ...(posts ? [-1, 1].map(s => P(bar(s * (w / 2 - .25) - .06, s * (w / 2 - .25) + .06, 0, up - h / 2, -.12, -.04, 'y'), IRON[1], false)) : [])];
  /** A roof of planks on four posts: w along x, d along z. */
  const shelter = (w, d, tall = 3) => [...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, c]) => P(bar(a * (w / 2 - .15) - .09, a * (w / 2 - .15) + .09, 0, tall, c * (d / 2 - .15) - .09, c * (d / 2 - .15) + .09, 'y'), WOOD[0], false)),
    P(shape(tri => { const y0 = tall, y1 = tall + .9, a = [-w / 2 - .3, y0, -d / 2 - .3], b2 = [w / 2 + .3, y0, -d / 2 - .3], c = [w / 2 + .3, y0, d / 2 + .3], e = [-w / 2 - .3, y0, d / 2 + .3], r0 = [-w / 2 - .3, y1, 0], r1 = [w / 2 + .3, y1, 0];
      tri([...e, 0, 0], [...c, 1, 0], [...r1, 1, 1]); tri([...e, 0, 0], [...r1, 1, 1], [...r0, 0, 1]); tri([...b2, 0, 0], [...a, 1, 0], [...r0, 1, 1]); tri([...b2, 0, 0], [...r0, 1, 1], [...r1, 0, 1]); tri([...a, 0, 0], [...e, 1, 0], [...r0, .5, 1]); tri([...c, 0, 0], [...b2, 1, 0], [...r1, .5, 1]); }, { flat: true }), '#b4544a')];
  /** Where the track ends: two posts and a red beam across z. */
  const buffer = () => [P(bar(-.12, .12, 0, 1.1, -1, -.76, 'y'), IRON[1]), P(bar(-.12, .12, 0, 1.1, .76, 1, 'y'), IRON[1]), P(bar(-.2, .2, .7, 1.05, -1.25, 1.25), C.red)];
  /** The switch of the cabin: a bronze box on a foot, and its handle (it turns round x, feet at the axle). */
  const switchStand = () => [P(bar(-.12, .12, 0, .9, -.12, .12, 'y'), IRON[1]), P(bar(-.2, .2, .9, 1.4, -.5, .5), BRASS[2])], switchArm = () => [P(bar(-.04, .04, 0, .7, -.04, .04), IRON[0], false), P(loft([[.66, .1], [.86, .1]], 6), C.red)];
  /* ---------- Buildings: walls of cut stone half a metre thick to the eye, doors of 2.5 m, storeys of 3.2 m, roofs of violet slate ---------- */
  /** Where a thing that looks along +z goes on one wall of a house w × d: 'S' 'N' 'E' 'W', u metres to the right of the middle of that wall as one faces it. */
  const wallAt = (w, d, side, u = 0, y = 0) => side === 'S' ? pose(u, y, d / 2) : side === 'N' ? pose(-u, y, -d / 2, Math.PI) : side === 'E' ? pose(w / 2, y, -u, Math.PI / 2) : pose(-w / 2, y, u, -Math.PI / 2);
  /** A window on a wall (it looks along +z, its sill at y 0): dark glass set back, a cross of white wood, a sill and a lintel of stone, shutters open on the wall. */
  const pane = (w = 1, h = 1.4, { lit = false, shutters = true, tint = C.door } = {}) => [P(bar(-w / 2, w / 2, 0, h, 0, .04, 'zxXyY'), lit ? C.glow : C.glass, false),
    P(bar(-.035, .035, 0, h, .04, .06, 'zyYxX'), CUT[2], false), P(bar(-w / 2, w / 2, h * .56 - .03, h * .56 + .03, .04, .06, 'zxXyY'), CUT[2], false),
    P(bar(-w / 2 - .16, w / 2 + .16, -.13, 0, 0, .24, 'zy'), CUT[2], false), P(bar(-w / 2 - .1, w / 2 + .1, h, h + .24, 0, .15, 'zY'), CUT[1], false),
    ...(shutters ? [-1, 1].map(s => P(bar(s > 0 ? w / 2 + .02 : -w / 2 - w * .5 - .02, s > 0 ? w / 2 + w * .5 + .02 : -w / 2 - .02, .02, h - .02, .02, .09, 'zyY'), tint, false)) : [])];
  /** A door on a wall (it looks along +z, its foot at y 0), w × h: a leaf of planks with a panel and a handle, jambs and a lintel of stone that stand out, a worn step. */
  const door = (w = 1.3, h = 2.5, tint = C.door) => { const dark = tones(tint, .72)[0]; return [P(bar(-w / 2, w / 2, 0, h, 0, .05, 'zy'), tint), P(bar(-w / 2 + .14, w / 2 - .14, h * .6, h - .16, .05, .07, 'z'), dark, false), P(bar(-w / 2 + .14, w / 2 - .14, .16, h * .52, .05, .07, 'z'), dark, false), P(bar(w / 2 - .24, w / 2 - .14, h * .44, h * .5, .05, .12), BRASS[2], false),
    P(bar(-w / 2 - .22, -w / 2, 0, h + .26, 0, .22, 'zy'), CUT[2]), P(bar(w / 2, w / 2 + .22, 0, h + .26, 0, .22, 'zy'), CUT[2]), P(bar(-w / 2 - .32, w / 2 + .32, h, h + .32, 0, .28, 'z'), CUT[1]), P(bar(-w / 2 - .4, w / 2 + .4, 0, .14, 0, .6, 'zy'), CUT[1])]; };
  /** A roof of slate over w × d, its eaves at y `tall`: two slopes with the ridge along x, or one (lean: the high side is the back, −z). Its edges are thick. */
  function roof(w, d, tall, rise = 1.7, { over = .45, lean = false } = {}) {
    const a = w / 2 + over, c = d / 2 + over, y0 = tall - over * rise / (lean ? d : d / 2) * .6, y1 = tall + rise, t = .16, run = Math.hypot(lean ? 2 * c : c, y1 - y0);
    const slope = (z0, z1, ya, yb, up) => shape(tri => { const A = [-a, ya, z0, 0, 0], B = [a, ya, z0, a, 0], D = [a, yb, z1, a, run / 2], E = [-a, yb, z1, 0, run / 2]; if (up) { tri(A, B, D); tri(A, D, E); } else { tri(B, A, E); tri(B, E, D); } }, { flat: true });
    const parts = lean ? [P(slope(c, -c, y0, y1, true), '#ffffff', true, 'slate'), P(bar(-a, a, y0 - t, y0, c - .12, c), C.seam, false), P(bar(-a, a, y1 - t - .1, y1, -c, -c + .12), C.seam, false)]
      : [P(slope(c, 0, y0, y1, true), '#ffffff', true, 'slate'), P(slope(-c, 0, y0, y1, false), '#ffffff', true, 'slate'), P(bar(-a, a, y0 - t, y0, c - .12, c), C.seam, false), P(bar(-a, a, y0 - t, y0, -c, -c + .12), C.seam, false), P(bar(-a - .04, a + .04, y1 - .06, y1 + .1, -.12, .12), C.seam, false)];
    return parts;
  }
  /** A house of cut stone, w × d and `tall` to the eaves, its middle at the origin and its front to +z: walls, a plinth that stands out, corner stones, and the
      wall under the roof at both ends. What is on its walls (door, pane) is put there with wallAt. */
  function house(w, d, tall, { rise = 1.7, over = .45, lean = false, tint = '#ffffff' } = {}) {
    const x = w / 2, z = d / 2, gable = s => shape(tri => { const v = (zz, y) => [s * x, y, zz, zz / 2, y / 2]; if (lean) { const P3 = [v(z, tall), v(-z, tall), v(-z, tall + rise)]; s > 0 ? tri(P3[0], P3[1], P3[2]) : tri(P3[1], P3[0], P3[2]); } else { const P3 = [v(z, tall), v(-z, tall), v(0, tall + rise)]; s > 0 ? tri(P3[0], P3[1], P3[2]) : tri(P3[1], P3[0], P3[2]); } }, { flat: true });
    return [P(block(-x, x, 0, tall, -z, z, { size: 2, skip: 'yY' }), tint, true, 'wall'), P(bar(-x - .09, x + .09, 0, .55, -z - .09, z + .09, 'y'), '#d9bfc4', false),
      P(gable(1), tint, false, 'wall'), P(gable(-1), tint, false, 'wall'), ...(lean ? [P(block(-x, x, tall, tall + rise, -z, -z, { size: 2, skip: 'xXyYZ' }), tint, false, 'wall')] : []), ...roof(w, d, tall, rise, { over, lean })];
  }
  /** A roof on posts for whoever waits: w along x, d along z, the posts at the front (+z), the back on the wall behind. */
  const canopy = (w, d, tall = 3.3) => [...roof(w, d, tall + .5, .9, { over: .2, lean: true }), ...[-1, 0, 1].map(s => P(bar(s * (w / 2 - .2) - .08, s * (w / 2 - .2) + .08, 0, tall + .5, d / 2 - .18, d / 2 - .02, 'y'), C.rustDark, false)), P(bar(-w / 2, w / 2, tall + .22, tall + .42, d / 2 - .2, d / 2), WOOD[0], false)];
  /** A workshop: a back wall and two side walls of stone, a roof that leans to the front on two posts of wood, open to +z. */
  function shed(w, d, tall = 3.5, rise = 1.3) {
    const x = w / 2, z = d / 2, side = s => shape(tri => { const v = (zz, y) => [s * x, y, zz, zz / 2, y / 2], Q = [v(z * .2, 0), v(-z, 0), v(-z, tall + rise), v(z * .2, tall + rise * .4)]; if (s > 0) { tri(Q[0], Q[1], Q[2]); tri(Q[0], Q[2], Q[3]); } else { tri(Q[1], Q[0], Q[3]); tri(Q[1], Q[3], Q[2]); } const R = [[s * (x - .3), 0, z * .2, 0, 0], [s * (x - .3), 0, -z, 1, 0], [s * (x - .3), tall + rise, -z, 1, 2], [s * (x - .3), tall + rise * .4, z * .2, 0, 2]]; if (s > 0) { tri(R[1], R[0], R[3]); tri(R[1], R[3], R[2]); } else { tri(R[0], R[1], R[2]); tri(R[0], R[2], R[3]); } }, { flat: true });
    return [P(block(-x, x, 0, tall + rise, -z, -z + .3, { size: 2, skip: 'y' }), '#ffffff', true, 'wall'), P(side(1), '#ffffff', false, 'wall'), P(side(-1), '#ffffff', false, 'wall'),
      ...roof(w, d, tall, rise, { over: .3, lean: true }), ...[-1, 1].map(s => P(bar(s * (x - .12) - .1, s * (x - .12) + .1, 0, tall, z - .2, z, 'y'), WOOD[0])), P(bar(-x - .1, x + .1, tall - .34, tall - .1, z - .22, z + .02), WOOD[1])];
  }
  /** The hall of the upper station: two walls of stone along x at z ±half, piers at their ends, a roof of slate with its ridge along the way of the cabin,
      and the wall under the roof at both open ends, carried by a beam. From x0 to x1, its floor at y 0. */
  function hall(x0, x1, half = 5, tall = 4.4, rise = 2.6) {
    const parts = [], mid = (x0 + x1) / 2, at = pose(mid, 0, 0), front = x => shape(tri => { const s = x === x1 ? 1 : -1, v = (z, y) => [x, y, z, z / 2, y / 2], Q = [v(half, tall - .5), v(-half, tall - .5), v(-half, tall), v(0, tall + rise), v(half, tall)]; for (const [a, b2, c] of [[0, 1, 2], [0, 2, 4], [4, 2, 3]]) s > 0 ? tri(Q[a], Q[b2], Q[c]) : tri(Q[b2], Q[a], Q[c]); }, { flat: true });
    for (const s of [-1, 1]) { parts.push(P(block(x0, x1, 0, tall, s * half - .25, s * half + .25, { size: 2, skip: 'y' }), '#ffffff', true, 'wall')); for (const x of [x0, x1]) parts.push(P(bar(x - .35, x + .35, 0, tall + .1, s * half - .42, s * half + .42, 'y'), CUT[2])); parts.push(P(bar(x0 - .1, x1 + .1, 0, .55, s * half - .34, s * half + .34, 'y'), '#d9bfc4', false)); }
    parts.push(P(front(x0), '#ffffff', false, 'wall'), P(front(x1), '#ffffff', false, 'wall'), P(bar(x0 - .06, x0 + .3, tall - .78, tall - .5, -half, half), WOOD[0]), P(bar(x1 - .3, x1 + .06, tall - .78, tall - .5, -half, half), WOOD[0]));
    parts.push(...moved(roof(x1 - x0, 2 * half, tall, rise, { over: .7 }), at));
    return parts;
  }
  /** A stack of cut blocks, as they wait for the lift or the train: `rows` high, each row a little shorter and out of line. long along x. */
  function stack(long = 5, rows = 3, deep = 1.3, high = 1.1) {
    const parts = [];
    for (let r = 0; r < rows; r++) { const n = Math.max(1, Math.round((long - r * 1.2) / 2.2)), l = (long - r * 1.1) / n; for (let i = 0; i < n; i++) { const a = -long / 2 + r * .55 + i * l + ((r * 3 + i) % 3) * .05; parts.push(P(block(a, a + l - .07, r * high, (r + 1) * high - .03, -deep / 2 + ((i + r) % 2) * .06, deep / 2 - ((i * 2 + r) % 3) * .05, { size: 2, skip: 'y' }), (i + r) % 4 ? '#ffffff' : '#fbe6dc', false, 'block')); } }
    return parts;
  }
  /** A road stone of the country, as Δέσπω cuts them: white stone 1.2 m high with a blue head, before the names are cut into it. */
  const marker = () => [P(bar(-.2, .2, 0, 1.2, -.12, .12, 'y'), CUT[2], true, 'block'), P(bar(-.21, .21, .95, 1.14, -.13, .13, 'yY'), C.blue, false)];
  /** A road stone of the country as it stands at a way: white stone of the Mountain 1.2 m high, .8 wide, its head a little narrower. It looks along +z. */
  const milestone = () => [P(bar(-.4, .4, 0, 1.06, -.14, .14, 'y'), CUT[2], true, 'block'), P(bar(-.33, .33, 1.06, 1.22, -.12, .12, 'y'), CUT[2], true, 'block'), P(bar(-.46, .46, 0, .12, -.2, .2, 'y'), CUT[1], false)];
  /** A wall of a yard, long along x, with a coping stone on it. */
  const yardWall = (long, tall = 3.4, thick = .4) => [P(block(-long / 2, long / 2, 0, tall, -thick / 2, thick / 2, { size: 2, skip: 'y' }), '#ffffff', true, 'wall'), P(bar(-long / 2 - .08, long / 2 + .08, tall, tall + .16, -thick / 2 - .1, thick / 2 + .1, 'y'), CUT[1], false)];
  /** A heap of chips and rubble, r wide and h high, as it lies at the foot of a face that is being cut. */
  const heap = (r = 1.6, h = .8, seed = 1) => [P(loft([[0, r, r * .72], [h * .55, r * .62, r * .46, r * .08 * (seed % 3 - 1), 0], [h, r * .2, r * .16, r * .1 * (seed % 2 ? 1 : -1), 0]], 6, true), '#ffffff', false, 'floor')];
  /** A ladder of wood that leans against a wall to the west of it (−x): `tall` metres up. */
  const ladder = (tall = 4.4) => { const lean = tall * .26, parts = [-1, 1].map(s => P(strut([lean, 0, s * .26], [0, tall, s * .26], .07), WOOD[1], false)); for (let y = .45; y < tall - .2; y += .45) parts.push(P(strut([lean * (1 - y / tall), y, -.26], [lean * (1 - y / tall), y, .26], .05), WOOD[0], false)); return parts; };
  /** A barrow with one wheel, as it was left, its handles to +x. */
  const barrow = () => [P(shape(tri => { const a = [-.5, .34, -.32], b2 = [.35, .34, -.32], c = [.35, .34, .32], d = [-.5, .34, .32], e = [-.62, .74, -.4], f = [.5, .74, -.4], g2 = [.5, .74, .4], h = [-.62, .74, .4], q = (p, r, s, u) => { tri([...p, 0, 0], [...r, 1, 0], [...s, 1, 1]); tri([...p, 0, 0], [...s, 1, 1], [...u, 0, 1]); }; q(d, c, g2, h); q(b2, a, e, f); q(c, b2, f, g2); q(a, d, h, e); q(a, b2, c, d); q(h, g2, f, e); }, { flat: true }), C.yellow, true), P(placed(wheel(.24, .1, 6), pose(-.62, .24, 0)), '#3a2c34', false), ...[-1, 1].map(s => P(strut([.3, .5, s * .3], [1.25, .62, s * .34], .05), WOOD[0], false)), ...[-1, 1].map(s => P(strut([.35, .34, s * .28], [.5, 0, s * .28], .05), C.rustDark, false))];
  return { wallAt, pane, door, roof, house, canopy, shed, hall, stack, marker, milestone, yardWall, heap, ladder, barrow, jib, P, bar, strut, moved, lattice, headframe, hoistCar, car, gate, grille, gondola, hatch, pylon, train, wagon, crane, stone, pine, railing, board, shelter, buffer, switchStand, switchArm, IRON, WOOD, BRASS, CUT };
}
