/* The things of the coast, as shapes: houses, the lighthouse, boats, trees, poles, lamps, booths, the turnstile, the bridge, and the small things
   that make a village lived in. Each is a list of parts { s: shape, m: 'sheet' | 'plain' | …, tint, line }, with its feet at y 0 and its middle at
   the origin unless it says where it stands. room.js puts them into the picture: still things into one batch(), moving ones each into its own.
     createProps(at) → { house, plaque, lighthouse, boat, tree, pole, lamp, booth, … }      at: where each picture is on the sheet (look.js) */
import { block, loft, placed, pose, rimmed, shape } from '../../../engine/shapes.js';
import { card, crate, join, part, pipe, wear } from '../../../world/kit.js';
import { C, tones } from './look.js';

const TAU = Math.PI * 2;
/** A part of plain colour, and one that wears the sheet. */
const P = (s, tint = '#ffffff', line = true) => ({ s, m: 'plain', tint, line }), bar = (x0, x1, y0, y1, z0, z1) => block(x0, x1, y0, y1, z0, z1, { size: 0 });
export const moved = (parts, at) => parts.map(p => ({ ...p, s: placed(p.s, at) }));
/** A four-sided roof or cap: from a rectangle up to a point. */
const cap = (x0, x1, z0, z1, y0, y1) => shape(tri => { const c = [(x0 + x1) / 2, y1, (z0 + z1) / 2, .5, 1], q = [[x0, y0, z1], [x1, y0, z1], [x1, y0, z0], [x0, y0, z0]]; q.forEach((a, i) => tri([...a, 0, 0], [...q[(i + 1) % 4], 1, 0], c)); }, { flat: true });

export function createProps(at) {
  const S = (s, tint = '#ffffff', line = true) => ({ s, m: 'sheet', tint, line }), W = tones(C.wood, .7, 1, 1.15), B = tones(C.bronze, .6, .82, 1), DARK = '#4b3a4c';

  /** A picture on a wall. side: which way the wall looks ('N' 'S' 'E' 'W'). along: where on it, in x or z. A wall is { x0, x1, z0, z1 }. */
  function plaque(side, wall, along, y, w, h, skin, out = .03) {
    const a = along - w / 2, b = along + w / 2, { x0, x1, z0, z1 } = wall;
    const q = side === 'S' ? [[a, z1 + out], [b, z1 + out]] : side === 'N' ? [[b, z0 - out], [a, z0 - out]] : side === 'E' ? [[x1 + out, b], [x1 + out, a]] : [[x0 - out, a], [x0 - out, b]];
    const p = side === 'S' || side === 'N' ? q.map(([x, z]) => [x, z]) : q;
    return card([p[0][0], y, p[0][1]], [p[1][0], y, p[1][1]], [p[1][0], y + h, p[1][1]], [p[0][0], y + h, p[0][1]], skin);
  }
  /** A white box with a flat roof, and what is on its walls: [side, along, 'door' | 'window', how high over its foot]. sill: the ground at that wall. */
  function house({ x0, x1, z0, z1, y0 = 1, y1, tint = C.white, decor = [] }) {
    const parts = [S(crate(x0, x1, y0, y1, z0, z1, { all: at.wall, Y: at.roof, y: null }), tint)];
    for (const [side, along, kind, up = kind === 'door' ? 0 : 1.05, sill = y0] of decor)
      parts.push(S(kind === 'door' ? plaque(side, { x0, x1, z0, z1 }, along, sill + up, 1.15, 2.1, at.door) : plaque(side, { x0, x1, z0, z1 }, along, sill + up, 1.4, 1.4, at.window), '#ffffff', false));
    return parts;
  }

  /* What people keep on their roofs. */
  const dome = r => [P(loft([[0, r], [r * .5, r * .87], [r * .87, r * .5], [r, r * .06]], 8), C.blue), P(block(-.03, .03, r, r + .5, -.03, .03, { size: 0, skip: 'yY' }), DARK, false)];
  const chimney = () => [S(crate(-.25, .25, 0, .8, -.25, .25, { all: at.wall, y: null, Y: null }), C.white), P(block(-.32, .32, .8, .9, -.32, .32, { size: 0, skip: 'y' }), '#c9694a', false)];
  const hut = () => [S(crate(-1, 1, 0, 2, -1.3, 1.3, { all: at.wall, y: null, Y: at.roof }), C.white), S(plaque('W', { x0: -1, x1: 1, z0: -1.3, z1: 1.3 }, 0, 0, .9, 1.8, at.door), '#ffffff', false)];
  /** A line of washing between two sticks, 3 m along x. */
  const wash = () => [P(block(-1.52, -1.46, 0, 1.5, -.03, .03, { size: 0, skip: 'yY' }), DARK, false), P(block(1.46, 1.52, 0, 1.5, -.03, .03, { size: 0, skip: 'yY' }), DARK, false),
    ...[[-1.1, .5, .7, '#ffffff'], [-.45, .4, .5, C.blue], [.15, .6, .8, '#ffd772'], [.85, .45, .55, '#e58a8a']].map(([x, w, h, tint]) => P(card([x, 1.43 - h, 0], [x + w, 1.43 - h, 0], [x + w, 1.43, 0], [x, 1.43, 0], [0, 0, 1, 1], true), tint, false))];

  /** 24.5 m of it: a foot with the door, the body with its blue band, the gallery at 18.6 with its low wall, the lantern room and the cap. Its
      door looks east. The picture goes once round: its lowest fifth is the door, 2.6 m high. */
  function lighthouse() {
    const turn = pose(0, 0, 0, Math.PI / 2), part = (y0, y1) => [at.tower[0], at.tower[3] - (at.tower[3] - at.tower[1]) * y1, at.tower[2], at.tower[3] - (at.tower[3] - at.tower[1]) * y0];
    /* its foot and its body wear two pieces of the picture and are one shape, without the lids between them: no edge runs round it over the door */
    const body = join(wear(loft([[0, 2.2], [2.6, 2.04]], 10), part(105 / 128, 1)), wear(loft([[2.6, 2.04], [18.1, 1.62], [18.55, 2]], 10), part(0, 105 / 128))), kept = body.pos.map((_, i) => ![1, 4, 7].every(k => Math.abs(body.pos[Math.floor(i / 9) * 9 + k] - 2.6) < 1e-6)), only = (list, n) => list.filter((_, i) => kept[Math.floor(i / n / 3) * 9]);
    return [
      S(placed({ pos: only(body.pos, 3), uv: only(body.uv, 2), nor: only(body.nor, 3), soft: only(body.soft, 3) }, turn), '#fff6ea'),
      P(loft([[18.45, 2.3], [18.6, 3.1]], 10), DARK, false), S(wear(loft([[18.6, 3.05], [19.35, 3.05]], 10), at.wall), '#fff6ea', false),
      S(wear(loft([[18.7, 1.45], [21.6, 1.45]], 8), at.pane), '#ffffff', false), P(loft([[21.6, 1.95], [21.85, 1.8], [23.6, .2], [24, .14]], 8), C.blue), P(loft([[24, .22], [24.5, .22]], 5), C.bronze, false)
    ];
  }

  /** What is behind that door, and its leaf, hinged at the origin, LEAF wide along −z: both look east, and lean back as the wall does (LEAN). It opens inwards, into the dark. */
  const LEAF = 1.22, LEAN = Math.atan2(.152, 2.6), lightDoor = [[P(bar(0, .012, 0, 2.45, -LEAF, 0), '#2a1a2e', false)],
    [P(bar(.014, .06, .02, 2.42, -LEAF + .02, -.02), C.blue, false), ...[[.22, .98], [1.2, 2.2]].map(([a, b]) => P(bar(.06, .068, a, b, -LEAF + .16, -.16), '#2f5aa8', false)), P(bar(.068, .11, 1.02, 1.12, -LEAF + .1, -LEAF + .2), C.bronze, false)]];

  /** A fishing boat, its bow towards −x. rigged: a caique of 6.4 m with a mast, a furled sail, a small cabin aft and its nets on deck.
      Otherwise an open boat of 4.6 m with two thwarts, as they lie on the sand. */
  function boat(stripe = '#ffffff', rigged = true) {
    const st = rigged ? [[-3.3, .05, 1.3], [-2.4, .78, 1], [-.9, 1.16, .84], [.9, 1.14, .82], [2.3, .86, .9], [3, .5, 1.02]] : [[-2.4, .05, .86], [-1.5, .62, .7], [0, .88, .6], [1.4, .78, .62], [2.1, .52, .68]];   /* along, half its width, how high its side is */
    const hull = shape(tri => {
      const u = i => i / (st.length - 1);
      for (let i = 0; i + 1 < st.length; i++) for (const s of [-1, 1]) {
        const [xa, wa, ha] = st[i], [xb, wb, hb] = st[i + 1], A = [xa, ha, s * wa, u(i), 1], Bq = [xb, hb, s * wb, u(i + 1), 1], Ka = [xa, i ? 0 : .3, s * wa * .25, u(i), 0], Kb = [xb, 0, s * wb * .3, u(i + 1), 0];
        s > 0 ? (tri(Ka, Kb, Bq), tri(Ka, Bq, A)) : (tri(Kb, Ka, A), tri(Kb, A, Bq));
        const ka = [xa, i ? 0 : .3, 0, u(i), 0], kb = [xb, 0, 0, u(i + 1), 0];
        s > 0 ? (tri(ka, kb, Kb), tri(ka, Kb, Ka)) : (tri(kb, ka, Ka), tri(kb, Ka, Kb));
      }
      { const [x, w, h] = st[0]; tri([x, .3, 0, 0, 0], [x, h, w, .04, 1], [x, h, -w, 0, 1]); tri([x, .3, 0, 0, 0], [x, .3, w * .25, .02, 0], [x, h, w, .04, 1]); tri([x, .3, 0, 0, 0], [x, h, -w, 0, 1], [x, .3, -w * .25, .02, 0]); }   /* and the stem at the bow is closed */
      const [x, w, h] = st.at(-1); tri([x, 0, w * .3, .1, 0], [x, 0, -w * .3, .02, 0], [x, h, w, .1, 1]); tri([x, h, w, .1, 1], [x, 0, -w * .3, .02, 0], [x, h, -w, .02, 1]);   /* the stern is painted as the sides are */
    }, { flat: true });
    const deck = rigged ? .62 : .4, inside = shape(tri => { for (let i = 0; i + 1 < st.length; i++) { const [xa, wa] = st[i], [xb, wb] = st[i + 1], y = deck; tri([xa, y, wa * .9, 0, 0], [xb, y, wb * .9, 1, 0], [xb, y, -wb * .9, 1, 1]); tri([xa, y, wa * .9, 0, 0], [xb, y, -wb * .9, 1, 1], [xa, y, -wa * .9, 0, 1]); } }, { flat: true });
    /* Its sides and its stern from within: bare wood. Without them one would look into the boat and see the back of its black outline. */
    const within = shape(tri => {
      for (let i = 0; i + 1 < st.length; i++) for (const s of [-1, 1]) {
        const [xa, wa, ha] = st[i], [xb, wb, hb] = st[i + 1], A = [xa, ha, s * wa, 0, 1], Bq = [xb, hb, s * wb, 1, 1], Ka = [xa, i ? 0 : .3, s * wa * .25, 0, 0], Kb = [xb, 0, s * wb * .3, 1, 0];
        s > 0 ? (tri(Kb, Ka, Bq), tri(Bq, Ka, A)) : (tri(Ka, Kb, A), tri(A, Kb, Bq));
      }
      const [x, w, h] = st.at(-1); tri([x, 0, -w * .3, 0, 0], [x, 0, w * .3, 1, 0], [x, h, w, 1, 1]); tri([x, 0, -w * .3, 0, 0], [x, h, w, 1, 1], [x, h, -w, 0, 1]);
    }, { flat: true });
    /* Its black line along the rim is that of a boat with a lid, for the side that one sees from without and for the one that one sees from within */
    const lid = shape(tri => { for (let i = 0; i + 1 < st.length; i++) { const [xa, wa, ha] = st[i], [xb, wb, hb] = st[i + 1]; tri([xa, ha, wa, 0, 0], [xb, hb, wb, 0, 0], [xb, hb, -wb, 0, 0]); tri([xa, ha, wa, 0, 0], [xb, hb, -wb, 0, 0], [xa, ha, -wa, 0, 0]); } }, { flat: true });
    const body = [S(wear(hull, at.hull), stripe, false), { s: rimmed(hull, lid), m: null, line: true }, { s: rimmed(within, lid), m: null, line: true }, S(wear(within, at.wall), '#f2cf9e', false), S(wear(inside, at.wall), '#ffe2b8', false)];
    if (!rigged) return [...body, P(bar(-.7, -.42, .4, .62, -.8, .8), W[2], false), P(bar(.8, 1.08, .4, .6, -.76, .76), W[2], false)];
    return [...body,
      S(crate(1, 2.2, deck, deck + .95, -.6, .6, { all: at.wall, y: null, Y: null }), '#fffaf0', false), P(bar(.9, 2.3, deck + .95, deck + 1.05, -.7, .7), C.blue, false), S(plaque('W', { x0: 1, x1: 2.2, z0: -.6, z1: .6 }, 0, deck + .38, .6, .42, at.pane), '#ffffff', false),
      P(block(-.07, .07, deck, 5.4, -.07, .07, { size: 0, skip: 'y' }), W[0], false), P(placed(bar(-.04, .04, 0, 3, -.04, .04), pose(-.1, 1.9, 0, 0, 1, 0, .15 - Math.PI / 2)), W[0], false),
      P(placed(loft([[.2, .13], [1.4, .17], [2.7, .1]], 4), pose(-.1, 2.06, 0, 0, 1, 0, .15 - Math.PI / 2)), '#fff3dc', false),
      S(placed(wear(loft([[0, .7, .5], [.36, .2, .16]], 5), at.net), pose(-1.5, deck, .1, .5)), '#ffffff', false)];
  }

  /** plane: the old one of the square, cut back every year, low and wide. olive, tamarisk: small, bent by the wind from the sea. */
  function tree(kind, size = 1, lean = 0) {
    const blob = (x, y, z, r, h, skin, sides = 6) => placed(wear(loft(sides > 5 ? [[0, r * .5], [h * .32, r], [h * .72, r * .82], [h, r * .28]] : [[0, r * .55], [h * .5, r], [h, r * .3]], sides), skin), pose(x, y, z, x * 3 + z));
    if (kind === 'plane') return [
      S(wear(loft([[0, .62], [.5, .46], [2.2, .4], [2.7, .56]], 7), at.bark), '#ffffff'),
      ...[[-1.6, 2.5, .5, 2.1, 1.7], [1.5, 2.7, -.9, 2.2, 1.6], [.2, 2.55, 1.8, 1.9, 1.7], [0, 3.1, -.2, 2.2, 1.5]].map(([x, y, z, r, h]) => S(blob(x, y, z, r, h, at.leafPlane, 7)))
    ];
    const olive = kind === 'olive', skin = olive ? at.leafOlive : at.leafTamarisk, h = (olive ? 1.2 : 1.5) * size;
    return [
      S(wear(pipe([[0, 0, 0, .17 * size], [lean * .4, h * .55, .05, .13 * size], [lean, h, 0, .1 * size]], 4, [0, 0, 1, 1], { ends: [null, null] }), at.bark), '#ffffff', false),
      S(blob(lean, h * .8, 0, (olive ? 1.25 : 1.5) * size, (olive ? 1.5 : 1.15) * size, skin, 5)), ...(olive ? [] : [S(blob(lean - .7 * size, h * .7, .5 * size, .9 * size, .8 * size, skin, 5), '#ffffff', false)])
    ];
  }

  /** A pole of the wires: 8.6 m, with a cross-arm and two white insulators. wire: where a wire is tied to it, above its foot. */
  const POLE = 8.6;
  const pole = (turn = 0) => moved([P(block(-.08, .08, 0, POLE, -.08, .08, { size: 0, skip: 'y' }), W[0], false), P(block(-.06, .06, POLE - .62, POLE - .52, -.75, .75, { size: 0, skip: 'zZ' }), W[0], false),
    ...[-.65, .65].map(z => P(block(-.06, .06, POLE - .5, POLE - .34, z - .06, z + .06, { size: 0, skip: 'yzZ' }), '#fff8ee', false))], pose(0, 0, 0, turn));
  /** A street lamp, 4.2 m. Its glass is a part of its own: lampGlass(burns), dark or alight. LAMP: how many times the measures below it is. */
  const LAMP = 4.2 / 3.42, tall = parts => moved(parts, pose(0, 0, 0, 0, LAMP));
  const lamp = () => tall([P(block(-.05, .05, 0, 2.7, -.05, .05, { size: 0, skip: 'yY' }), DARK, false), P(cap(-.26, .26, -.26, .26, 3.16, 3.42), DARK, false)]);
  const flame = () => ({ ...P(bar(-.17, .17, 2.74, 3.16, -.17, .17), C.glow, false), lit: false }), pane = () => P(bar(-.2, .2, 2.66, 2.74, -.2, .2), DARK, false);
  const lampGlass = burns => burns ? tall([flame(), pane()]) : tall([S(crate(-.19, .19, 2.7, 3.16, -.19, .19, { all: at.lampGlass, y: null, Y: null }), '#ffffff', false)]);
  /** The same lamp on an iron arm, for a wall that stands .76 m to its south (+z). In a lane a post would stand before the lens. */
  const lantern = burns => tall([...burns ? [flame(), pane()] : [S(crate(-.19, .19, 2.7, 3.16, -.19, .19, { all: at.lampGlass, Y: null }), '#ffffff')], P(cap(-.26, .26, -.26, .26, 3.16, 3.42), DARK, false), P(bar(-.03, .03, 3.2, 3.26, .19, .62), DARK, false), P(bar(-.035, .035, 2.86, 3.3, .58, .62), DARK, false)]);

  /** A booth of the harbour, 2.2 × 2.4 and 2.5 high: white, a blue lid, and a counter with a sill on the side that is told. */
  function booth(side = 'S', w = 2.2, d = 2.2) {
    const x = w / 2, z = d / 2, wall = { x0: -x, x1: x, z0: -z, z1: z }, sill = side === 'S' ? bar(-.7, .7, 1.02, 1.1, z, z + .3) : side === 'W' ? bar(-x - .3, -x, 1.02, 1.1, -.7, .7) : side === 'E' ? bar(x, x + .3, 1.02, 1.1, -.7, .7) : bar(-.7, .7, 1.02, 1.1, -z - .3, -z);
    return [S(crate(-x, x, 0, 3, -z, z, { all: at.wall, y: null, Y: null }), C.white), P(bar(-x - .18, x + .18, 3, 3.18, -z - .18, z + .18), C.blue), P(cap(-x - .05, x + .05, -z - .05, z + .05, 3.18, 3.8), C.blue),
      S(plaque(side, wall, 0, 1.1, 1.3, 1.25, at.pane), '#ffffff', false), P(sill, W[2])];
  }

  /* ---------- The turnstile ---------- */
  /** What stands still of it: the post with the slot (at the origin, the slot looks east), and beside the way through, the bronze box the bar turns on. */
  const slotPost = () => [S(crate(-.16, .16, 0, 1.25, -.2, .2, { all: at.brass, y: null }), '#ffffff'), P(bar(.16, .175, .95, 1.0, -.07, .07), C.ink, false), P(cap(-.2, .2, -.24, .24, 1.25, 1.36), B[1])];
  const turnBox = () => [S(crate(-.2, .2, 0, .98, -.22, .22, { all: at.brass, y: null }), '#ffffff')];
  /** The bar: three arms round an upright axle. It turns about y. */
  const rotor = () => [P(loft([[0, .09], [.16, .09]], 6), B[0]), ...[0, 1, 2].map(i => P(placed(bar(.05, 1.02, .04, .12, -.04, .04), pose(0, 0, 0, i * TAU / 3)), C.bronze))];
  /** A length of harbour fence along z, from 0 to l: two rails on posts. */
  const fence = l => { const n = Math.max(2, Math.round(l / 1.1) + 1); return [P(bar(-.04, .04, .9, .98, 0, l), DARK, false), P(bar(-.04, .04, .45, .52, 0, l), DARK, false), ...Array.from({ length: n }, (_, i) => P(bar(-.05, .05, 0, 1, i / (n - 1) * l - .05, i / (n - 1) * l + .05), DARK, false))]; };
  /** The little gate, hinged at the origin, 1 m along +z. */
  const gate = () => [P(bar(-.035, .035, .2, .95, 0, 1), C.blue), P(bar(-.05, .05, 0, 1.05, -.05, .05), DARK, false)];
  /** A coin. */
  const coin = () => [P(placed(loft([[0, .09], [.025, .09]], 8), pose(0, 0, 0, 0, 1, Math.PI / 2)), C.gold)];

  /** A lever on its stand: the stand is still, the handle moves about z. */
  const leverStand = () => [S(crate(-.22, .22, 0, .8, -.3, .3, { all: at.brass, y: null }), '#ffffff'), P(bar(-.24, .24, .8, .86, -.32, .32), B[0])];
  const leverArm = () => [P(bar(-.035, .035, 0, .62, -.035, .035), DARK, false), P(loft([[.6, .09], [.78, .09]], 6), C.red)];

  /* ---------- The tolls and the bridge ---------- */
  /** The booth of the tolls, 2.4 × 2, on the right of the lane. One pays at its window, which looks south to whoever comes up the road: a blue frame, a shelf
      of wood that sticks out under it, and on the shelf a brass tray. The window is a hole in the wall. Whether it is shut (tollShut) or there is light and a room behind it, where
      Φανή can stand (tollLight), is for room.js. Its flat roof has a blue edge, and there is the name of the place. The door is on the side away from the lane. TOLL: how high the wall is, and the edge on it. */
  const TOLL = { x: 1.2, z: 1, wall: 2.68, top: 3.12, sill: 1.12, lintel: 2.12, half: .78 };
  const tollhouse = () => {
    const { x, z, wall, top, sill, lintel, half } = TOLL, box = { x0: -x, x1: x, z0: -z, z1: z };
    const walls = shape(tri => {
      const q = (a, b, c, d) => { const [u0, v0, u1, v1] = at.wall; tri([...a, u0, v0], [...b, u1, v0], [...c, u1, v1]); tri([...a, u0, v0], [...c, u1, v1], [...d, u0, v1]); }, h = wall;
      q([x, 0, -z], [-x, 0, -z], [-x, h, -z], [x, h, -z]); q([x, 0, z], [x, 0, -z], [x, h, -z], [x, h, z]); q([-x, 0, -z], [-x, 0, z], [-x, h, z], [-x, h, -z]);
      for (const [a, b, c, d] of [[-x, x, 0, sill], [-x, x, lintel, h], [-x, -half, sill, lintel], [half, x, sill, lintel]]) q([a, c, z], [b, c, z], [b, d, z], [a, d, z]);   /* round the window */
    }, { flat: true });
    return [S(walls, C.white), P(bar(-x - .03, x + .03, 0, .16, -z - .03, z + .03), C.stone, false),
      P(bar(-x - .14, x + .14, wall, top, -z - .14, z + .14), C.blue), P(bar(-x, x, top, top + .02, -z, z), '#dfe3ea', false),
      ...[[-half - .1, half + .1, lintel, lintel + .1], [-half - .1, -half, sill, lintel], [half, half + .1, sill, lintel]].map(([a, b, c, d]) => P(bar(a, b, c, d, z, z + .1), C.blue, false)),
      P(bar(-.98, .98, sill - .1, sill, z, z + .46), W[2]), ...[-.7, .7].map(a => P(bar(a - .04, a + .04, sill - .34, sill - .1, z, z + .3), W[0], false)),
      P(loft([[sill, .3, .15, 0, z + .26], [sill + .05, .34, .18, 0, z + .26]], 10), B[2]), P(loft([[sill + .05, .28, .13, 0, z + .26], [sill + .055, .28, .13, 0, z + .26]], 10), B[0], false),
      S(plaque('E', box, 0, 0, 1.05, 2.2, at.door, .045), '#ffffff', false), S(plaque('W', box, 0, 1.12, 1, 1, at.window), '#ffffff', false)];
  };
  /** Its window shut: dark glass. And its light: the room one sees through the open window, with its back wall and a board to put the money on. */
  const tollShut = () => [S(card([-TOLL.half, TOLL.sill, TOLL.z + .02], [TOLL.half, TOLL.sill, TOLL.z + .02], [TOLL.half, TOLL.lintel, TOLL.z + .02], [-TOLL.half, TOLL.lintel, TOLL.z + .02], at.pane), '#ffffff', false)];
  const tollLight = () => {
    const x = TOLL.x - .06, b = -TOLL.z + .06, f = TOLL.z - .01, h = TOLL.wall - .04, m = 1.02, wallOf = (skin, tint) => skin ? S(skin, tint, false) : null, plain = (s, tint) => P(s, tint, false), dot = [0, 0, 1, 1];
    return [wallOf(card([-x, m, b], [x, m, b], [x, h, b], [-x, h, b], part(at.payHere, 0, 0, 1, .66)), '#ffffff'), plain(card([-x, 0, b], [x, 0, b], [x, m, b], [-x, m, b], dot), '#f0b24a'),
      plain(card([-x, 0, f], [-x, 0, b], [-x, h, b], [-x, h, f], dot), '#ffdf92'), plain(card([x, 0, b], [x, 0, f], [x, h, f], [x, h, b], dot), '#ffd684'),
      plain(card([-x, h, b], [x, h, b], [x, h, f], [-x, h, f], dot), '#fff0c4'), plain(card([-x, .02, f], [x, .02, f], [x, .02, b], [-x, .02, b], dot), '#b5742e'),
      plain(bar(-TOLL.half, TOLL.half, TOLL.sill - .05, TOLL.sill, f - .24, f), '#c98a44')];
  };
  /** The bar across the lane: hinged at the origin, BOOM long along −x, red and white, and its weight the other way. It is as thick as one sees from above. */
  const BOOM = 3.8, boom = () => [P(bar(-BOOM, .2, -.08, .08, -.07, .07), C.white), ...[0, 1, 2].map(i => P(bar(-BOOM + .02 + i * 1.28, -BOOM + .66 + i * 1.28, -.086, .086, -.076, .076), C.red, false)), P(bar(.2, .56, -.17, .17, -.13, .13), DARK)];
  /** What it turns on, 1.2 m up, and the fork at the other side of the lane that catches its end. */
  const boomPost = () => [S(crate(-.15, .15, 0, 1.36, -.24, -.09, { all: at.brass, y: null }), '#ffffff'), P(cap(-.19, .19, -.28, -.05, 1.36, 1.46), B[1])];
  const fork = () => [P(bar(-.06, .06, 0, 1.06, -.06, .06), DARK), P(bar(-.07, .07, 1.04, 1.1, -.15, .15), DARK, false), ...[-.13, .13].map(z => P(bar(-.05, .05, 1.1, 1.34, z - .03, z + .03), DARK, false))];
  /** The siren: a red lamp on a black foot. siren(true): the same glass alight (room.js shows it while the alarm rings). */
  const siren = lit => lit ? [{ ...P(loft([[.12, .21], [.36, .21], [.47, .12], [.51, .03]], 10), '#ff5238', false), lit: false }] : [P(loft([[0, .3], [.08, .3], [.12, .22]], 10), DARK), P(loft([[.12, .19], [.36, .19], [.46, .11], [.5, .02]], 10), '#96241f')];
  /** Half the bridge: 4 m wide (x 0 to 4), 4 m long along −z from its hinge at z 0 (far: along +z), the deck at y 0. The far half is built the other
      way round and not turned, so that the low sun lights both halves from the same side. */
  const leaf = (far = false) => { const [z0, z1] = far ? [0, 4] : [-4, 0]; return [S(crate(0, 4, -.22, 0, z0, z1, { all: at.wood }), '#ffffff'), P(bar(-.08, .1, 0, .32, z0, z1), DARK), P(bar(3.9, 4.08, 0, .32, z0, z1), DARK)]; };
  /** What a half hangs from: two posts, 4.5 m apart, and a beam over them, 7 m high. One sees from the square and from the hill whether the bridge is up. */
  const GANTRY = 6.6, gantry = () => [...[-2.25, 2.25].flatMap(x => [P(bar(x - .2, x + .2, 0, GANTRY + .5, -.2, .2), DARK), P(cap(x - .3, x + .3, -.3, .3, GANTRY + .5, GANTRY + 1), C.blue)]), P(bar(-2.05, 2.05, GANTRY - .1, GANTRY + .3, -.16, .16), C.blue)];

  /* ---------- Small things ---------- */
  const bench = (l = 1.8) => [P(bar(-l / 2, l / 2, .4, .47, -.22, .22), W[2]), P(bar(-l / 2, l / 2, .47, .95, -.22, -.16), W[2]), P(bar(-l / 2 + .1, -l / 2 + .18, 0, .4, -.2, .2), DARK, false), P(bar(l / 2 - .18, l / 2 - .1, 0, .4, -.2, .2), DARK, false)];
  /** A table of the café with two chairs. */
  const table = () => [P(loft([[.7, .42], [.74, .42]], 6), C.white), P(block(-.04, .04, 0, .7, -.04, .04, { size: 0, skip: 'yY' }), DARK, false),
    ...[-1, 1].flatMap(s => [P(block(s * .78 - .19, s * .78 + .19, 0, .46, -.19, .19, { size: 0, skip: 'y' }), C.blue, false), P(bar(s * .95 - .02, s * .95 + .02, .46, .9, -.19, .19), C.blue, false)])];
  const nets = () => [S(wear(loft([[0, 1.1, .8], [.22, .9, .62], [.4, .4, .3]], 6), at.net), '#ffffff')];
  const pot = (flower = '#e58a8a') => [P(loft([[0, .14], [.3, .2]], 5), '#c9694a', false), P(loft([[.3, .25], [.6, .1]], 4), flower === 'green' ? C.olive : flower, false)];
  const crateBox = (s = .5) => [S(crate(-s / 2, s / 2, 0, s, -s / 2, s / 2, { all: at.wood, y: null }), '#ffffff')];
  const barrel = () => [S(wear(loft([[0, .26], [.35, .32], [.7, .26]], 6), at.wood), '#ffffff')];
  const bollard = () => [P(loft([[0, .16], [.36, .13], [.5, .19]], 5), DARK, false)];
  /** The clock of the square on its post: a face to the east and one to the west, both at 7:12. */
  const clock = () => [P(bar(-.09, .09, 0, 3.1, -.09, .09), DARK), P(bar(-.2, .2, 0, .35, -.2, .2), DARK), S(crate(-.16, .16, 3.1, 4.0, -.45, .45, { X: at.clock, x: at.clock, all: at.brass }), '#ffffff'), P(cap(-.2, .2, -.5, .5, 4, 4.25), C.blue)];
  /** The telescope of the balcony on its stand. It looks along −x. */
  const telescope = () => [P(bar(-.06, .06, 0, 1.15, -.06, .06), DARK, false), P(bar(-.18, .18, 0, .1, -.18, .18), DARK),
    S(placed(wear(loft([[-.42, .13], [-.3, .1], [.34, .08], [.4, .1]], 7), at.brass), pose(0, 1.3, 0, 0, 1, 0, Math.PI / 2 - .12)), '#ffffff')];
  /** A manual: red, with the circle of gold. It stands up, its cover to +z. */
  const book = () => [S(crate(-.14, .14, 0, .38, -.035, .035, { Z: at.book, z: at.book, all: null }), '#ffffff', false), P(bar(-.14, .14, 0, .38, -.032, .032), C.red)];
  /** An awning over an open front: w wide, d deep, sloping down to +z. */
  const awning = (w, d = 1.6) => [S(card([-w / 2, -.5, d], [w / 2, -.5, d], [w / 2, 0, 0], [-w / 2, 0, 0], at.awning, true), '#ffffff', false)];
  /** The shelf with the manuals, 2.4 wide, against a wall that looks to +z. */
  const shelf = () => [S(crate(-1.2, 1.2, .5, 2, -.18, 0, { Z: at.shelf, all: at.wood }), '#ffffff')];
  const workbench = () => [P(bar(-1.1, 1.1, .8, .88, -.4, .4), W[2]), P(bar(-1, -.9, 0, .8, -.3, .3), W[0], false), P(bar(.9, 1, 0, .8, -.3, .3), W[0], false), P(loft([[.88, .16], [.93, .16], [.96, .05]], 8), C.bronze), P(bar(.3, .7, .88, .94, -.2, .05), C.bronze)];

  return { POLE, LAMP, lantern, dome, chimney, hut, wash, plaque, house, lighthouse, LEAF, LEAN, lightDoor, boat, tree, pole, lamp, lampGlass, booth, slotPost, turnBox, rotor, fence, gate, coin, leverStand, leverArm, TOLL, tollhouse, tollShut, tollLight, BOOM, boom, boomPost, fork, siren, leaf, GANTRY, gantry,
    bench, table, nets, pot, crateBox, barrel, bollard, clock, telescope, book, awning, shelf, workbench, bar, cap, P, S };
}
