/* The things of the plateau, as shapes: the lamps of the road, the two gates, the windows and the roofs of the Archive, the guard post, the clock,
   the cart with the rolls of ribbon, shelves, desks, signposts, old slabs, dry grass, rocks. Each is a list of parts { s: shape, m: 'plain' | 'cut' |
   'slab' | 'slate' | 'plank' | 'rock' | 'sheet', tint, line }, with its feet at y 0 and its middle at the origin unless it says where it stands.
   room.js puts them into the picture. Poles, benches, books, the telescope and the small lanterns are those of the coast (T of look.js), the
   cable car, railings and pines those of the mountain (M).
     createProps() → { P, bar, roadLamp, grille, leaf, hip, window, arch, clock, hand, cart, rolls, roll, signpost, rack, desk, stool, ledgers, trolley, tarp,
                       oldSlab, tuft, rock, crag, bush, vane, chimney, switchBox, switchArm, padlock, tray, stack, crow, ROADLAMP } */
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { C, mix, tones } from './look.js';

const TAU = Math.PI * 2;
export const P = (s, tint = '#ffffff', line = true, m = 'plain') => ({ s, m, tint, line });
export const bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
export const moved = (parts, at) => parts.map(p => ({ ...p, s: placed(p.s, at) }));
/** How high the head of a lamp of the road hangs, and how far from its post (towards +z). */
export const ROADLAMP = { tall: 4.7, head: 4.05, out: 1 };

export function createProps() {
  const IRON = tones(C.iron, .7, 1, 1.3), BRONZE = tones(C.bronze, .55, .8, 1, 1.15), WOOD = tones(C.wood, .65, .85, 1, 1.15), STONE = [C.stoneDark, C.stone, '#eef0fb'];

  /** A lamp of the road: a stone foot, an iron post, an arm over the road (towards +z) and a lantern hanging from it. Its glass is dark. */
  function roadLamp() {
    const { tall, head, out } = ROADLAMP;
    return [P(bar(-.3, .3, 0, .6, -.3, .3, 'y'), STONE[0], true, 'cut'), P(bar(-.08, .08, .6, tall, -.08, .08, 'yY'), IRON[1], false), P(bar(-.05, .05, tall - .12, tall, -.3, out + .12, 'y'), IRON[1], false),
      P(loft([[head + .3, .32, .32, 0, out], [tall - .1, .04, .04, 0, out]], 4), IRON[0], false),
      P(bar(-.2, .2, head - .12, head + .3, out - .2, out + .2, 'Y'), C.glass, false)];
  }
  /** A leaf of the great gate, w wide and h tall: bronze bars. It lies along +x from its hinge and one sees through it. */
  function grille(w = 3.5, h = 7.2) {
    const parts = [P(bar(0, .16, 0, h, -.08, .08), BRONZE[1]), P(bar(w - .14, w, .3, h, -.07, .07), BRONZE[1]), P(bar(0, w, h - .2, h, -.07, .07), BRONZE[2], false), P(bar(0, w, .3, .48, -.07, .07), BRONZE[1], false), P(bar(0, w, h * .46, h * .46 + .16, -.06, .06), BRONZE[1], false)];
    for (let i = 1; i < 7; i++) { const x = i * w / 7; parts.push(P(bar(x - .04, x + .04, .48, h - .2, -.04, .04, 'yY'), i % 2 ? BRONZE[1] : BRONZE[2], false)); }
    parts.push(P(placed(loft([[-.07, .55], [.07, .55]], 8), pose(w * .5, h * .7, 0, 0, 1, Math.PI / 2)), BRONZE[2]), P(bar(w * .5 - .3, w * .5 + .3, h * .7 - .05, h * .7 + .05, -.09, .09), BRONZE[0], false), P(bar(w * .5 - .05, w * .5 + .05, h * .7 - .3, h * .7 + .3, -.09, .09), BRONZE[0], false));
    return parts;
  }
  /** A leaf of the inner door (the gate of the Tower): solid bronze with bands. Along +x from its hinge. */
  const leaf = (w = 3.3, h = 6) => [P(bar(0, w, 0, h, -.08, .08), BRONZE[1]), ...[.5, h * .5, h - .5].map(y => P(bar(.05, w - .05, y - .12, y + .12, -.11, .11), BRONZE[0], false)), P(bar(w - .5, w - .3, h * .42, h * .42 + .5, -.14, .14), BRONZE[3], false)];
  /** A hipped roof over a rectangle: eaves at y0, a ridge along its longer side at y1. Slate: 1.6 m of picture. */
  function hip(x0, x1, z0, z1, y0, y1, k = 1.6) {
    const along = x1 - x0 >= z1 - z0, half = (along ? z1 - z0 : x1 - x0) / 2, r = along ? [[x0 + half, (z0 + z1) / 2], [x1 - half, (z0 + z1) / 2]] : [[(x0 + x1) / 2, z0 + half], [(x0 + x1) / 2, z1 - half]];
    const v = (x, y, z, u, w) => [x, y, z, u / k, w / k], sl = Math.hypot(half, y1 - y0), A = [x0, z1], B = [x1, z1], D = [x1, z0], E = [x0, z0];
    return shape(tri => {
      const quad = (a, b, rb, ra) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), o = (l - Math.hypot(rb[0] - ra[0], rb[1] - ra[1])) / 2; tri(v(a[0], y0, a[1], 0, 0), v(b[0], y0, b[1], l, 0), v(rb[0], y1, rb[1], l - o, sl)); if (l - 2 * o > .01) tri(v(a[0], y0, a[1], 0, 0), v(rb[0], y1, rb[1], l - o, sl), v(ra[0], y1, ra[1], o, sl)); };
      if (along) { quad(A, B, r[1], r[0]); quad(D, E, r[0], r[1]); quad(B, D, r[1], r[1]); quad(E, A, r[0], r[0]); } else { quad(B, D, r[0], r[1]); quad(E, A, r[1], r[0]); quad(A, B, r[1], r[1]); quad(D, E, r[0], r[0]); }
    }, { flat: true });
  }
  /** A tall window of the Archive in a wall that looks south (+z), w × h, its sill at y 0: a surround of stone, dark glass, bars, blue shutters. */
  function window(w = 2.2, h = 2.7) {
    const quad = (x0, x1, y0, y1, z) => shape(tri => { tri([x0, y0, z, 0, 0], [x1, y0, z, 1, 0], [x1, y1, z, 1, 1]); tri([x0, y0, z, 0, 0], [x1, y1, z, 1, 1], [x0, y1, z, 0, 1]); }, { flat: true });
    return [P(bar(-w / 2 - .2, w / 2 + .2, -.2, h + .26, 0, .12, 'z'), STONE[2], false), P(quad(-w / 2, w / 2, 0, h, .13), C.glass, false), P(quad(-.05, .05, 0, h, .14), C.shutter, false), P(quad(-w / 2, w / 2, h * .62 - .05, h * .62 + .05, .14), C.shutter, false),
      ...[-1, 1].map(s => P(placed(bar(0, w * .46, .05, h - .05, -.03, .03, 'yY'), pose(s * (w / 2 + .2), 0, .1, s > 0 ? -.35 : Math.PI + .35)), C.shutter, false))];
  }
  /** A low arch in the foot of a wall that looks along +z, where a tape goes in under it: w wide, h high. */
  const arch = (w = 1.7, h = 1.15) => [P(bar(-w / 2, w / 2, 0, h, .01, .03, 'xXyYz'), '#1d2140', false), P(bar(-w / 2 - .2, -w / 2, 0, h, 0, .12, 'y'), STONE[0], false), P(bar(w / 2, w / 2 + .2, 0, h, 0, .12, 'y'), STONE[0], false), P(bar(-w / 2 - .26, w / 2 + .26, h, h + .24, 0, .15), STONE[0])];
  /** The clock of the road: a pillar of stone with a round face to the east (+x) and one to the west. The hands are hand(). The middle of the face is at y 4. */
  function clock() {
    const face = s => [P(placed(loft([[0, .62], [.06, .62]], 10), pose(s * .34, 4, 0, 0, 1, 0, -s * Math.PI / 2)), '#f4f0e4', false), P(placed(loft([[-.02, .72], [.02, .72]], 10), pose(s * .33, 4, 0, 0, 1, 0, -s * Math.PI / 2)), BRONZE[1], false),
      P(shape(tri => { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, r = .5, y = 4 + Math.cos(a) * r, z = Math.sin(a) * r, h = i % 3 ? .035 : .07, x = s * .405, q = [[x, y - h, z - s * .03, 0, 0], [x, y - h, z + s * .03, 1, 0], [x, y + h, z + s * .03, 1, 1], [x, y + h, z - s * .03, 0, 1]]; tri(q[0], q[2], q[1]); tri(q[0], q[3], q[2]); } }, { flat: true }), C.ink, false)];
    return [P(bar(-.45, .45, 0, .5, -.45, .45, 'y'), STONE[0], true, 'cut'), P(bar(-.3, .3, .5, 3.1, -.3, .3, 'yY'), STONE[1], true, 'cut'), P(bar(-.4, .4, 3.1, 3.25, -.4, .4), STONE[2], false), P(bar(-.33, .33, 3.25, 4.75, -.8, .8, 'y'), STONE[1], true, 'cut'),
      P(hip(-.5, .5, -.95, .95, 4.75, 5.25), '#ffffff', true, 'slate'), ...face(1), ...face(-1)];
  }
  /** A hand of the clock, l long: it points up and turns round x. */
  const hand = (l, t = .035) => [P(bar(-.012, .012, -.08, l, -t, t), C.ink, false)];
  /** A roll of paper ribbon that lies along x, r thick. */
  const roll = (r = .2, l = .5, tint = C.paper, line = true) => [P(placed(loft([[-l / 2, r], [l / 2, r]], 7), pose(0, r, 0, 0, 1, 0, Math.PI / 2)), tint, line), P(bar(-l / 2 - .012, l / 2 + .012, r * .72, r * 1.28, -r * .28, r * .28, 'yY'), WOOD[0], false)];
  /** The handcart with the rolls of ribbon: two wheels, a box, two shafts that rest on the ground (towards −x). Its board is on the side that looks +z. */
  function cart() {
    const wheel = z => P(placed(loft([[-.05, .55], [.05, .55]], 8), pose(.2, .55, z, 0, 1, Math.PI / 2)), WOOD[0]);
    return [P(bar(-.9, 1.1, .55, .68, -.62, .62), WOOD[2], true, 'plank'), P(bar(-.9, 1.1, .68, 1.2, .56, .62), WOOD[2], true, 'plank'), P(bar(-.9, 1.1, .68, 1.2, -.62, -.56), WOOD[2], true, 'plank'), P(bar(1.04, 1.1, .68, 1.2, -.56, .56), WOOD[1]), P(bar(-.9, -.84, .68, 1.05, -.56, .56), WOOD[1]),
      wheel(.7), wheel(-.7), P(bar(.16, .24, .51, .59, -.76, .76), IRON[0], false), ...[-.5, .5].map(z => P(placed(bar(-1.9, 0, -.04, .04, -.04, .04), pose(-.9, .6, z, 0, 1, 0, .3)), WOOD[1], false)), P(bar(-.9, -.8, 0, .55, -.05, .05, 'y'), WOOD[0], false),
      ...[[-.45, .68, -.3, .26], [.15, .68, -.28, .25], [.72, .68, .26, .24], [-.4, .68, .3, .23], [.2, .68, .28, .24], [-.1, 1.14, 0, .24], [.5, 1.12, -.02, .22]].flatMap(([x, y, z, r], i) => moved(roll(r, .46, i % 3 ? C.paper : '#e7dcc0', false), pose(x, y, z, Math.PI / 2))),
      P(bar(-.75, .95, .72, 1.16, .62, .64), C.blue, false)];
  }
  /** A signpost: a post and a blue board w × h at height up, that looks along +z. */
  const signpost = (w = 2, h = 1.4, up = 2.2) => [P(bar(-.07, .07, 0, up + h / 2 + .25, -.11, -.01, 'y'), IRON[1]), P(bar(-w / 2 - .08, w / 2 + .08, up - h / 2 - .08, up + h / 2 + .08, -.01, .06), C.blue), P(bar(-.3, .3, 0, .18, -.3, .22, 'y'), STONE[0])];
  /** A rack of n pigeon-holes along x, each 1 m wide, at a height one reaches (1 to 1.75), on a chest of drawers. It looks along +z. */
  function rack(n = 12) {
    const w = n, parts = [P(bar(0, w, 0, .96, -.55, 0), WOOD[1], true, 'plank'), P(bar(-.04, w + .04, .96, 1.02, -.58, .04), WOOD[3]), P(bar(0, w, 1.02, 1.8, -.55, -.5), WOOD[0]), P(bar(-.04, w + .04, 1.8, 1.88, -.58, .04), WOOD[3])];
    for (let i = 0; i <= n; i++) parts.push(P(bar(i - .03, i + .03, 1.02, 1.8, -.5, 0, 'yY'), WOOD[2], false));
    for (let i = 0; i < n; i++) parts.push(P(bar(i + .32, i + .68, .5, .58, 0, .04), BRONZE[2], false));
    return parts;
  }
  /** Shelves up a wall, w wide and h tall, full of rolls and boxes. They look along +z. */
  function shelves(w = 4, h = 5.6, seed = 1) {
    const tints = [C.paper, '#e7dcc0', '#d8c8a8', C.red, C.blue, '#c9b48e'], boards = [], fronts = tints.map(() => []), k = (i, r) => Math.abs(Math.sin((i + 1) * 12.9898 * seed + r * 78.233) * 43758.5453) % 1;
    const face = (list, x0, x1, y0, y1, z) => list.push([x0, x1, y0, y1, z]), quads = list => shape(tri => { for (const [x0, x1, y0, y1, z] of list) { tri([x0, y0, z, 0, 0], [x1, y0, z, 1, 0], [x1, y1, z, 1, 1]); tri([x0, y0, z, 0, 0], [x1, y1, z, 1, 1], [x0, y1, z, 0, 1]); } }, { flat: true });
    for (let y = .1, r = 0; y < h; y += .8, r++) {
      face(boards, -w / 2, w / 2, y - .07, y, 0); if (y + .7 > h) break;
      for (let x = -w / 2 + .12, i = 0; x < w / 2 - .5; i++) { const v = k(i, r), wide = .34 + v * .5; if (v > .14) face(fronts[Math.floor(v * 37) % 6], x, Math.min(w / 2 - .1, x + wide), y, y + (v < .7 ? .36 : .3 + v * .3), -.06 - v * .1); x += wide + .06 + (v < .3 ? .3 : 0); }
    }
    return [P(bar(-w / 2 - .06, w / 2 + .06, 0, h, -.5, -.44, 'z'), WOOD[0]), P(bar(-w / 2 - .06, -w / 2, 0, h, -.44, 0, 'y'), WOOD[1], false), P(bar(w / 2, w / 2 + .06, 0, h, -.44, 0, 'y'), WOOD[1], false), P(quads(boards), WOOD[2], false), ...fronts.map((f, i) => P(quads(f), tints[i], false))];
  }
  /** A writing desk, w wide, that looks along +z: a slanted top, two sides, a drawer. */
  const desk = (w = 1.8) => [P(bar(-w / 2, w / 2, .78, .86, -.45, .45), WOOD[2], true, 'plank'), P(bar(-w / 2 + .04, -w / 2 + .12, 0, .78, -.4, .4, 'y'), WOOD[1]), P(bar(w / 2 - .12, w / 2 - .04, 0, .78, -.4, .4, 'y'), WOOD[1]), P(bar(-w / 2 + .12, w / 2 - .12, .5, .78, -.4, -.34), WOOD[1], false), P(bar(-.2, .2, .62, .7, .4, .44), BRONZE[2], false)];
  const stool = () => [P(loft([[.46, .2], [.52, .2]], 7), WOOD[2]), ...[0, 1, 2].map(i => P(placed(bar(-.025, .025, 0, .48, -.025, .025, 'y'), pose(Math.sin(i * TAU / 3) * .14, 0, Math.cos(i * TAU / 3) * .14)), WOOD[0], false))];
  /** An open book on a table: two pages and a red cover under them. It is read from +z. */
  const openBook = () => [P(bar(-.3, .3, 0, .03, -.2, .2), C.red), P(placed(bar(-.27, 0, 0, .025, -.18, .18), pose(0, .03, 0, 0, 1, 0, .1)), C.paper, false), P(placed(bar(0, .27, 0, .025, -.18, .18), pose(0, .03, 0, 0, 1, 0, -.1)), C.paper, false)];
  /** The trolley of the Archive: a tray on four small wheels with a handle (towards −x). Rolls lie on the tray at y .78. */
  const trolley = () => [P(bar(-.7, .7, .7, .78, -.4, .4), WOOD[2], true, 'plank'), P(bar(-.7, .7, .22, .28, -.4, .4), WOOD[1]), ...[[-.62, -.34], [.62, -.34], [.62, .34], [-.62, .34]].map(([x, z]) => P(bar(x - .03, x + .03, .1, .7, z - .03, z + .03, 'yY'), IRON[1], false)),
    ...[[-.62, -.34], [.62, -.34], [.62, .34], [-.62, .34]].map(([x, z]) => P(placed(loft([[-.03, .1], [.03, .1]], 6), pose(x, .1, z, 0, 1, Math.PI / 2)), IRON[0], false)), P(bar(-.74, -.68, .78, 1.1, -.36, -.3, 'y'), IRON[1], false), P(bar(-.74, -.68, .78, 1.1, .3, .36, 'y'), IRON[1], false), P(bar(-.75, -.67, 1.06, 1.12, -.4, .4), WOOD[3], false)];
  /** A tarpaulin over a board that stands w wide, h tall and d thick: it hangs to the ground on both sides, with folds. Along x. */
  function tarp(w, h, d = .7) {
    const n = Math.max(6, Math.round(w / .9));
    return [P(shape(tri => {
      const fold = k => (k % 2 ? .34 : .08) + .1 * Math.sin(k * 2.4), top = k => h - (k % 2 ? .0 : .12);
      for (let i = 0; i < n; i++) {
        const x0 = -w / 2 + i * w / n, x1 = x0 + w / n, a = fold(i), c = fold(i + 1), u0 = i / n * 3, u1 = (i + 1) / n * 3;
        for (const s of [-1, 1]) { const q = [[x0, 0, s * (d / 2 + a), u0, 0], [x1, 0, s * (d / 2 + c), u1, 0], [x1, top(i + 1), s * d / 2, u1, 1], [x0, top(i), s * d / 2, u0, 1]]; s > 0 ? (tri(q[0], q[1], q[2]), tri(q[0], q[2], q[3])) : (tri(q[1], q[0], q[3]), tri(q[1], q[3], q[2])); }
        tri([x0, top(i), d / 2, u0, 0], [x1, top(i + 1), d / 2, u1, 0], [x1, top(i + 1), -d / 2, u1, .2]); tri([x0, top(i), d / 2, u0, 0], [x1, top(i + 1), -d / 2, u1, .2], [x0, top(i), -d / 2, u0, .2]);
      }
      for (const s of [-1, 1]) { const x = s * w / 2, k = s < 0 ? 0 : n, q = [[x, 0, -d / 2 - fold(k), 0, 0], [x, 0, d / 2 + fold(k), 1, 0], [x, top(k), d / 2, 1, 1], [x, top(k), -d / 2, 0, 1]]; s < 0 ? (tri(q[0], q[1], q[2]), tri(q[0], q[2], q[3])) : (tri(q[1], q[0], q[3]), tri(q[1], q[3], q[2])); }
    }, { flat: true }), C.tarp), ...[.34, .72].map(k => P(bar(-w / 2 - .04, w / 2 + .04, h * k, h * k + .06, -d / 2 - .3 * (1 - k) - .06, d / 2 + .3 * (1 - k) + .06, 'yY'), '#7d6a52', false))];
  }
  /** A slab of an old tape, 1.4 m, that lies in the ground. */
  const oldSlab = (tint = C.slab) => [P(bar(-.7, .7, -.2, .07, -.7, .7, 'yxz'), tint, false, 'slab')];
  /** A tuft of dry grass: blades that stand up from one point. */
  const tuft = (size = 1, tint = C.straw) => [{ ...P(shape(tri => { for (let i = 0; i < 2; i++) { const a = i * 2.6 + size * 7, r = .1 * size, h = (.3 + .1 * i) * size, x = Math.sin(a) * r, z = Math.cos(a) * r, w = .07 * size, tip = [x * 3.2, h, z * 3.2, .5, 1]; tri([x - z * w / r, 0, z + x * w / r, 0, 0], [x + z * w / r, 0, z - x * w / r, 1, 0], tip); tri([x + z * w / r, 0, z - x * w / r, 1, 0], [x - z * w / r, 0, z + x * w / r, 0, 0], tip); } }, { flat: true }), tint, false), lit: false }];
  /** A rock on the ground, r wide and h high. */
  const rock = (r = 1, h = .8, seed = 1) => [P(loft([[-.3, r * 1.1, r * .9], [h * .55, r * .85, r * .7, Math.sin(seed) * r * .1, 0], [h, r * .4, r * .32, Math.sin(seed * 2) * r * .15, Math.cos(seed) * r * .1]], 5, true), '#ffffff', false, 'rock')];
  /** A crag: a tall mass of rock with a broken top, r wide and h high. */
  const crag = (r = 4, h = 6, seed = 1) => [P(loft([[-.5, r * 1.15, r * .9], [h * .45, r, r * .78, Math.sin(seed) * .4, 0], [h * .8, r * .7, r * .5, Math.sin(seed * 3) * r * .16, Math.cos(seed * 2) * r * .1], [h, r * .3, r * .22, Math.sin(seed * 3) * r * .3, Math.cos(seed * 2) * r * .18]], 6, true), '#ffffff', false, 'rock')];
  /** A low bush that the wind has bent. */
  const bush = (size = 1) => [P(loft([[0, .5 * size, .4 * size], [.4 * size, .7 * size, .55 * size, .12 * size, 0], [.8 * size, .2 * size, .16 * size, .3 * size, 0]], 5, true), mix(C.pine, C.ground, .45), false)];
  /** The weather vane of the Archive: a mast, a cross and an arrow that the rust holds where it is. */
  const vane = () => [P(bar(-.03, .03, 0, 1.6, -.03, .03, 'y'), IRON[0], false), P(bar(-.5, .5, 1.1, 1.14, -.02, .02), IRON[0], false), P(bar(-.02, .02, 1.1, 1.14, -.5, .5), IRON[0], false), P(placed(bar(-.7, .6, 1.42, 1.48, -.015, .015), pose(0, 0, 0, .7)), BRONZE[2], false),
    P(placed(shape(tri => { tri([.6, 1.3, 0, 0, 0], [.95, 1.45, 0, 1, .5], [.6, 1.6, 0, 0, 1]); tri([.6, 1.6, 0, 0, 1], [.95, 1.45, 0, 1, .5], [.6, 1.3, 0, 0, 0]); }), pose(0, 0, 0, .7)), BRONZE[2], false)];
  const chimney = (h = 1.3) => [P(bar(-.28, .28, 0, h, -.28, .28, 'y'), STONE[1], true, 'cut'), P(bar(-.36, .36, h, h + .12, -.36, .36), STONE[0])];
  /** The switch of the lights of the road on a wall that looks along +z: a bronze box, and switchArm() is its handle (up: off). */
  const switchBox = () => [P(bar(-.22, .22, -.3, .3, 0, .1), BRONZE[1]), P(bar(-.03, .03, -.2, .2, .1, .12), C.ink, false), P(bar(-.3, .3, .3, .36, 0, .14), BRONZE[0], false)];
  const switchArm = () => [P(bar(-.035, .035, 0, .34, 0, .05), IRON[1], false), P(placed(loft([[-.08, .05], [.08, .05]], 6), pose(0, .36, .03, 0, 1, 0, Math.PI / 2)), C.red, false)];
  /** The bar and the padlock that hold the handle up. */
  const padlock = () => [P(bar(-.2, .2, .1, .16, .12, .16), IRON[0], false), P(bar(.12, .26, -.06, .1, .12, .2), BRONZE[2]), P(bar(.15, .23, .1, .2, .14, .18), IRON[1], false)];
  /** The tray for ribbons on a sill. */
  const tray = () => [P(bar(-.3, .3, 0, .07, -.16, .16, 'y'), BRONZE[2]), P(bar(-.26, .26, .07, .075, -.12, .12, 'xXyzZ'), BRONZE[0], false)];
  /** A pile of cut slabs of stone from the mountain. */
  const stack = () => [0, 1, 2, 3].map(i => P(bar(-.85 + i * .04, .85 - i * .03, i * .16, i * .16 + .14, -.6 + (i % 2) * .05, .6), i % 2 ? '#ffffff' : '#ece0f2', true, 'cut'));
  /** A crow in the air: two wings. Its body is the fold between them. */
  const crow = () => [P(shape(tri => { for (const s of [-1, 1]) { tri([0, 0, -.14, 0, 0], [s * .5, .12, 0, 1, 0], [0, 0, .16, 0, 1]); tri([0, 0, .16, 0, 1], [s * .5, .12, 0, 1, 0], [0, 0, -.14, 0, 0]); } }, { flat: true }), '#2a2c48', false)];

  return { P, bar, moved, roadLamp, grille, leaf, hip, window, arch, clock, hand, cart, roll, signpost, rack, shelves, desk, stool, openBook, trolley, tarp, oldSlab, tuft, rock, crag, bush, vane, chimney, switchBox, switchArm, padlock, tray, stack, crow, ROADLAMP };
}
