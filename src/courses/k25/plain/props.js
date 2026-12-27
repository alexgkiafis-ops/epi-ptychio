/* The things of the Κάμπος, as shapes: a mill and its sails, the silo, the chute and the table on which its sacks come to the line, the signal with its two arms, the
   lamps where the rails part, the crane, the telegraph, trees, sheaves and ricks, carts, poles, lanterns, boards, animals. The train is train.js, houses are built.js.
   Each is a list of parts { s: shape, m: 'sheet' | 'plain' | 'tile' | …, tint, line, lit, fine }, feet at y 0 and middle at the origin, looking south unless it says
   otherwise. fine: true marks what only somebody near can see, or so many metres: room.js draws it only there. lit: false shines by itself.
     createProps(at) → { mill, rotor, silo, chute, table, signal, arm, guard, crane, jib, telegraph, rack, bell, sack, tray, … }
     moved(parts, matrix)   the same somewhere else */
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { card, crate, join, part, wear } from '../../../world/kit.js';
import { C, tones } from './look.js';

const P = (s, tint = '#ffffff', line = true, fine = false) => ({ s, m: 'plain', tint, line, fine }), bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
/* Keep the rungs and both stiles in a single piece, including when a whole row of faces is culled. */
function ladder(low, high, z, half, count) {
  return join(...[-half, half].map(x => bar(x - .05, x + .05, low, high, z - .06, z + .06, 'y')),
    ...Array.from({ length: count }, (_, i) => { const y = low + (high - low) * (i + 1) / (count + 1); return bar(-half, half, y - .04, y + .04, z - .04, z + .04, 'xX'); }));
}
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
/** As loft(), without the two ends: a band, a drum that stands on something. Half the triangles of a short one. */
const tube = (rings, sides) => { const full = loft(rings, sides), n = (rings.length - 1) * sides * 6, cut = (a, k) => a.slice(0, n * k); return { pos: cut(full.pos, 3), uv: cut(full.uv, 2), nor: cut(full.nor, 3), soft: cut(full.soft, 3) }; };
const lying = (s, x, y, z) => placed(s, pose(x, y, z, 0, 1, 0, -Math.PI / 2)), across = (s, x, y, z) => placed(s, pose(x, y, z, 0, 1, Math.PI / 2));   /* a loft along x instead of up, along z */
/** A bar from one point to another, w thick. */
const strut = ([ax, ay, az], [bx, by, bz], w = .08) => { const l = Math.hypot(bx - ax, by - ay, bz - az); return placed(bar(-w / 2, w / 2, 0, l, -w / 2, w / 2), pose(ax, ay, az, Math.atan2(bx - ax, bz - az), 1, Math.acos((by - ay) / l))); };

export function createProps(at) {
  const S = (s, tint = '#ffffff', line = true, fine = false) => ({ s, m: 'sheet', tint, line, fine }), M = (m, s, tint = '#ffffff', line = false, fine = false) => ({ s, m, tint, line, fine });
  const W = tones(C.wood, .7, 1, 1.15), GREY = tones(C.weathered, .8, 1, 1.12), DARK = '#4b3a4c', IRON = '#3d4a4a';
  /** A picture on a wall that looks south (z1) or north (z0), east (x1) or west (x0). */
  const hung = (side, where, along, y, w, h, skin, out = .04) => {
    const a = along - w / 2, b = along + w / 2, q = side === 'S' ? [[a, where + out], [b, where + out]] : side === 'N' ? [[b, where - out], [a, where - out]] : side === 'E' ? [[where + out, b], [where + out, a]] : [[where - out, a], [where - out, b]];
    return card([q[0][0], y, q[0][1]], [q[1][0], y, q[1][1]], [q[1][0], y + h, q[1][1]], [q[0][0], y + h, q[0][1]], skin);
  };
  /** Two pictures crossed: a tuft, a clump of reeds, poppies. */
  const cross = (skin, w, h, y = 0) => [0, Math.PI / 2].map(a => S(placed(card([-w / 2, y, 0], [w / 2, y, 0], [w / 2, y + h, 0], [-w / 2, y + h, 0], skin, true), pose(0, 0, 0, a + .4)), '#ffffff', false, true));

  /* ---------- Mills, silo, dovecote ---------- */
  /** A mill of whitewashed stone with a cap of boards, as one sees it from the coast: 7.6 m of tower, 10.6 to the tip. Its door looks south. */
  const mill = () => [M('plaster', scaled(tube([[.7, 2.68], [7.6, 2.1]], 9), 5, 2.2), C.white, true), M('stone', scaled(tube([[0, 2.86], [.7, 2.8], [.7, 2.68]], 9), 11, .45), C.stone),
    M('plank', scaled(tube([[7.55, 2.1], [7.55, 2.42], [7.9, 2.3], [10.6, .12]], 9), 9, 2), '#8a5a44', true),
    S(hung('S', 2.6, 0, .12, 1.3, 2.5, at.door, .12), '#ffffff', false), M('stone', block(-.95, .95, 0, .12, 2.5, 3.15, { size: 1.6, skip: 'yz' }), C.stone), M('stone', block(-.9, -.65, .12, 2.62, 2.5, 2.82, { size: 1.6, skip: 'yYz' }), '#f6ead8'), M('stone', block(.65, .9, .12, 2.62, 2.5, 2.82, { size: 1.6, skip: 'yYz' }), '#f6ead8'), M('stone', block(-.9, .9, 2.62, 2.9, 2.45, 2.84, { size: 1.6, skip: 'z' }), '#f6ead8'),
    ...[[4.3, 0, 2.45], [5.9, 2.2, 2.3], [3.4, -2.0, 2.52]].flatMap(([y, a, r]) => { const m = pose(0, 0, 0, a); return [S(placed(hung('S', r, 0, y, .7, 1.02, at.window, .0), m), '#ffffff', false), M('stone', placed(block(-.47, .47, y - .14, y, r - .1, r + .1, { size: 1.6, skip: 'yz' }), m), C.stone, false, true)]; }),
    /* the beam with which the cap is turned into the wind, down to the ground behind */
    P(placed(bar(-.07, .07, 0, 10.15, -.07, .07), pose(0, 8.2, -2.2, 0, 1, -2.52)), W[0], false), P(placed(tube([[-.5, .2], [.6, .2]], 5), pose(0, 7.6, 2.1, 0, 1, Math.PI / 2)), DARK, false)];
  const HUB = { y: 7.6, z: 2.75 };
  /** Four sails of 5.4 m, turning round z. */
  const rotor = () => [0, 1, 2, 3].flatMap(k => { const m = pose(0, 0, 0, 0, 1, 0, k * Math.PI / 2); return [{ ...P(placed(bar(-.08, .08, .09, 5.4, -.06, .06), m), W[0], false) }, { ...S(placed(card([.08, .9, .02], [1.3, .9, .02], [1.3, 5.3, .02], [.08, 5.3, .02], at.sail, true), m), '#ffffff', false) }]; }).concat([P(placed(loft([[-.14, .26], [.14, .26]], 5), pose(0, 0, 0, 0, 1, Math.PI / 2)), DARK, false)]);

  /** The silo: r 5, 15 m of white drum on a foot of brick, a roof of tiles to 18 m. On its east side the porch where the sacks go in, and over the porch
      the lift of boards that takes the wheat up to the top. */
  const silo = () => [M('plaster', scaled(tube([[1.3, 5], [15, 5]], 14), 10, 4.3), C.white, true), M('brick', scaled(tube([[0, 5.14], [1.3, 5.1], [1.3, 5]], 14), 20, .8), C.brick),
    M('tile', scaled(tube([[15, 5], [15, 5.4], [15.25, 5.42], [18, .2]], 14), 21, 3.4), '#ffffff', true),
    P(tube([[6.6, 5.03], [7.4, 5.03]], 14), '#e3b14a', false), P(tube([[11.2, 5.03], [11.4, 5.03]], 14), '#cdbcae', false, true),
    /* the porch of brick, open to the east, and its roof */
    M('brick', block(4.4, 5.9, 0, 3.2, -1.55, -1.25, { size: 1.6, skip: 'yx' }), C.brick), M('brick', block(4.4, 5.9, 0, 3.2, 1.25, 1.55, { size: 1.6, skip: 'yx' }), C.brick), M('brick', block(4.4, 5.9, 2.75, 3.2, -1.25, 1.25, { size: 1.6, skip: 'xY' }), C.brick),
    P(bar(5.3, 5.36, 0, 2.75, -1.25, 1.25, 'xyYzZ'), '#2a1a22', false), M('tile', gable(4.1, 6.5, -1.85, 1.85, 3.05, 4), '#ffffff', true), P(ends(4.4, 5.9, -1.55, 1.55, 3.2, 4), C.brick, false), M('stone', block(5.9, 6.3, 0, .14, -1.3, 1.3, { size: 1.6, skip: 'y' }), C.stone),
    /* the lift */
    M('plank', block(4.75, 6.3, 3.2, 16.4, -.8, .8, { size: 1.6, skip: 'Y' }), '#b98a62', true), M('plank', block(4.5, 6.6, 16.4, 17.7, -1.05, 1.05, { size: 1.6, skip: 'Y' }), '#a87a56', true), M('tile', gable(4.3, 6.8, -1.25, 1.25, 17.7, 18.5), '#ffffff'), P(ends(4.5, 6.6, -1.05, 1.05, 17.7, 18.5), '#a87a56', false),
    P(placed(bar(-.22, .22, 0, 2.5, -.22, .22), pose(4.6, 17.3, 0, 0, 1, 0, 1.89)), GREY[0], false), S(hung('E', 6.3, 0, 12.2, .8, 1.1, at.window, .03), '#ffffff', false, true),
    /* a ladder up the south side */
    P(ladder(0, 15, 5.16, .36, 30), DARK, false), ...[6.9, 13.9].map(y => P(bar(-.4, .4, y, y + .12, 4.9, 5.15, 'z'), DARK, false))];
  /** A dovecote on a post of 3 m, four holes that look south, and five who live there: in the last one there are two. */
  const dovecote = () => [P(bar(-.11, .11, 0, 3.05, -.11, .11), W[0]), P(bar(-.95, .95, 3.05, 3.15, -.6, .7), W[1]), M('plank', block(-.9, .9, 3.15, 3.95, -.45, .45, { size: 1.6, skip: 'yY' }), C.white), M('tile', gable(-1.05, 1.05, -.62, .62, 3.92, 4.5)), P(ends(-.9, .9, -.45, .45, 3.95, 4.42), C.white, false),
    ...[-.6, -.2, .2, .62].map((x, i) => P(bar(x - (i > 2 ? .2 : .13), x + (i > 2 ? .2 : .13), 3.34, 3.68, .45, .465), '#2a1a22', false)), ...[[-.6, '#8f93a4'], [-.2, '#f0e8de'], [.2, '#6f7488'], [.53, '#8f93a4'], [.72, '#f0e8de']].flatMap(([x, tint]) => [P(tube([[3.34, .075, .06, x, .5], [3.47, .065, .06, x, .53], [3.56, .055, .055, x, .55], [3.6, .01, .01, x, .55]], 5), tint, false, 26), P(bar(x - .012, x + .012, 3.5, 3.525, .59, .66), '#e9a33c', false, 26)]), ...[-1, 1].map(s => P(placed(bar(-.04, .04, 0, 1.1, -.04, .04), pose(s * .1, 2.2, 0, 0, 1, 0, -s * .75)), W[0], false, true))];
  /** A hen: it looks along −z. */
  const hen = (tint = '#e8dcc8') => [P(loft([[.16, .04, .05], [.24, .13, .19], [.38, .12, .17], [.46, .04, .06]], 6), tint, false), P(loft([[.4, .05, .05, 0, -.16], [.52, .06, .07, 0, -.18], [.58, .02, .02, 0, -.18]], 5), tint, false), P(bar(-.015, .015, .56, .64, -.22, -.14), C.red, false), P(bar(-.02, .02, .48, .52, -.3, -.23), '#e9a33c', false), P(bar(-.015, .015, 0, .18, -.02, .02), '#e9a33c', false), P(placed(bar(-.06, .06, 0, .2, -.02, .02), pose(0, .36, .16, 0, 1, -.7)), tones(tint, .8)[0], false)];
  /** A stork on one leg, looking along −z: white, black at the wings, a red bill. And its nest of sticks. */
  const stork = () => [P(loft([[.75, .05, .07], [.9, .16, .3], [1.1, .15, .26], [1.22, .05, .08]], 6), '#fbf6ee', false), P(bar(-.14, .14, .86, 1.04, .12, .34), '#2a2430', false), P(loft([[1.1, .05, .05, 0, -.2], [1.5, .045, .045, 0, -.26], [1.62, .07, .08, 0, -.28], [1.7, .02, .02, 0, -.28]], 5), '#fbf6ee', false),
    P(placed(bar(-.02, .02, 0, .42, -.02, .02), pose(0, 1.6, -.32, 0, 1, -1.9)), C.red, false), P(bar(-.02, .02, 0, .78, -.02, .02), C.red, false)];
  const nest = () => [S(wear(loft([[0, .5], [.22, .82], [.3, .7], [.2, .5]], 7), at.straw), '#b99a6a', true)];
  /** A dog that sleeps in the sun, its head on its paws, looking along +x. Its side goes up and down: a part of its own. */
  const dog = () => { const fur = '#bd7a44', pale = '#f6e6cc', dark = '#6e3f26', side = f => [-1, 1].map(f); return [P(lying(loft([[-.46, .1, .12], [-.32, .2, .2], [-.04, .235, .23], [.2, .2, .21], [.36, .13, .15]], 8), 0, .215, 0), fur, true), P(lying(tube([[-.05, .165], [.03, .165]], 8), .4, .23, 0), C.red, false),
    ...side(s => P(loft([[0, .17, .08, -.24, s * .2], [.13, .19, .1, -.24, s * .2], [.27, .08, .04, -.22, s * .18]], 6), fur, false)), ...side(s => P(bar(-.12, .08, 0, .08, s * .25 - .06, s * .25 + .06, 'y'), pale, false)), ...side(s => P(bar(.24, .84, 0, .085, s * .11 - .055, s * .11 + .055, 'y'), pale, false)),
    P(lying(loft([[-.17, .09, .1], [-.06, .155, .165], [.08, .14, .15], [.17, .085, .1]], 7), .6, .245, 0), fur, true), P(lying(loft([[-.04, .075, .085], [.15, .062, .07], [.19, .02, .03]], 6), .78, .17, 0), pale, true), P(bar(.93, .985, .185, .235, -.035, .035), '#2a1a20', false),
    ...side(s => P(placed(bar(-.07, .07, -.2, .02, -.022, .022), pose(.56, .37, s * .13, 0, 1, s * -.42, .16)), dark, false)), ...side(s => P(bar(.7, .755, .285, .3, s * .085 - .03, s * .085 + .03), '#2a1a20', false)), P(strut([-.42, .12, .02], [-.7, .05, .26], .075), dark, false), P(strut([-.7, .05, .26], [-.62, .05, .46], .06), pale, false)]; };
  /** A duck on the water, looking along −z. */
  const duck = () => [P(loft([[0, .1, .16], [.1, .16, .26], [.2, .1, .2]], 6), '#f4ead6', false), P(loft([[.16, .05, .05, 0, -.2], [.3, .07, .07, 0, -.22], [.36, .02, .02, 0, -.22]], 5), '#3f7a5a', false), P(bar(-.03, .03, .26, .3, -.36, -.27), '#e9a33c', false)];

  /* ---------- Trees and what the field leaves ---------- */
  /* Close both ends of the leaves at a point. The two fans together cost one band, with leaves all the way to the trunk.
     Through an open end one sees the black inside of the outline. */
  /** A poplar: 11 m, slim, a row of them is a wall against the wind. k: its size. */
  const poplar = (k = 1, tint = C.poplar) => [S(wear(tube([[0, .26 * k], [2.2 * k, .17 * k]], 4), at.bark), '#ffffff', false), M('leaves', scaled(loft([[1.7 * k, 0], [3.4 * k, 1.2 * k], [7.2 * k, 1.05 * k], [11.2 * k, 0]], 5), 4, 5), tint, true)];
  /** A tree that has stood at a crossing for a hundred years: a thick trunk, three clouds of leaves. h to the top, r of the whole crown. */
  const tree = (h = 9, r = 3.4, tint = C.leaf) => [S(wear(tube([[0, .62], [.5, .42], [h * .34, .3], [h * .44, .5]], 5), at.bark), '#ffffff', false),
    /* a wide lower crown that is flat underneath, a second one above and to one side, a small one on top: light on each from above */
    ...[[0, h * .4, 0, r, h * .26, 1], [-r * .3, h * .6, r * .14, r * .72, h * .2, .9], [r * .34, h * .72, -r * .1, r * .5, h * .19, 1.08]].map(([x, y, z, w, t, lum]) => M('leaves', scaled(loft([[y - t * .1, 0, 0, x, z], [y, w, w * .92, x, z], [y + t * .55, w * .84, w * .8, x, z], [y + t, w * .3, w * .3, x, z], [y + t * 1.08, 0, 0, x, z]], 6), 5, 1.4), tones(tint, lum)[0], true))];
  /** A sheaf, bound and stood up to dry. */
  const sheaf = () => [S(wear(tube([[0, .46], [.82, .24], [.9, .14], [1.3, .36], [1.3, .02]], 4), at.straw), '#ffffff', false)];
  /** A sheaf as one carries it: a metre of stalks along y, bound once, the ears at its upper end. */
  const bundle = () => [S(wear(tube([[0, .03], [0, .17], [.48, .1], [.58, .1], [1, .2], [1, .03]], 5), at.straw), '#ffffff', false), S(wear(tube([[.47, .114], [.59, .114]], 5), at.straw), '#b0803e', false)];
  /** A rick: the straw of a summer, 3.6 m high, with a post through it. */
  const rick = () => [S(wear(tube([[0, 2.1], [1.5, 2.3], [2.6, 1.6], [3.6, .15]], 7), at.straw), '#ffffff', true), P(bar(-.05, .05, 3.5, 4.2, -.05, .05), W[0], false)];
  const poppies = (w = 1.6) => cross(at.poppies, w, w / 2), reeds = (w = 1.4) => cross(at.reeds, w, w), tuft = (w = .7) => cross(at.tuft, w, w / 2);
  /** A fence of posts and two rails along x, l metres. */
  const fence = l => { const n = Math.max(1, Math.round(l / 2.6)); return [...Array.from({ length: n + 1 }, (_, i) => M('plain', bar(-l / 2 + i * l / n - .07, -l / 2 + i * l / n + .07, 0, 1.15, -.07, .07, 'y'), GREY[i % 3], false)), ...[.5, .95].map(y => M('plain', bar(-l / 2, l / 2, y, y + .1, -.035, .035, 'xX'), GREY[1], false))]; };
  /** Somebody of straw in an old coat, with the cap of a station on his head. Looks south. */
  const scarecrow = () => [P(bar(-.05, .05, 0, 1.68, -.05, .05, 'yY'), W[0], false), P(bar(-.95, .95, 1.5, 1.58, -.04, .04, 'xX'), W[0], false), M('plank', block(-.42, .42, .8, 1.66, -.16, .16, { size: 1.6, skip: 'y' }), '#8a5a7a'), P(bar(-.95, -.42, 1.36, 1.66, -.1, .1), '#8a5a7a', false), P(bar(.42, .95, 1.36, 1.66, -.1, .1), '#8a5a7a', false),
    S(crate(-.2, .2, 1.68, 2.1, -.18, .18, { all: at.sack }), '#ffffff', false), P(bar(-.24, .24, 2.08, 2.26, -.22, .22), '#26364f', false), P(bar(-.24, .24, 2.06, 2.1, .2, .42), '#26364f', false), ...small(cross(at.straw, .5, .3, .62))];

  /* ---------- Poles, lanterns, boards ---------- */
  /** A pole of the telegraph, 6 m as land/country.js has them far away, weathered grey, its arm across z with white insulators and the two wires at 5.4 and 5.9. */
  const pole = () => [S(wear(tube([[0, .12], [6, .08]], 4), at.grey), '#ffffff', true), P(bar(-.05, .05, 5.34, 5.44, -.62, .62), GREY[0], false), P(placed(bar(-.03, .03, 0, .7, -.03, .03), pose(0, 4.85, .08, 0, 1, .75)), GREY[0], false, true),
    ...[[5.44, -.5], [5.44, .5], [5.9, 0]].map(([y, z]) => P(bar(-.05, .05, y, y + .13, z - .05, z + .05), C.white, false)), P(bar(-.02, .13, 1.62, 1.86, -.17, .17), '#2f5fa8', false, true)];
  /** A lantern of the road: an iron post painted green with a foot, a cage of glass with the light in it, a small roof. */
  const lantern = () => [P(bar(-.06, .06, .3, 2.5, -.06, .06, 'yY'), C.green), P(bar(-.16, .16, 0, .3, -.16, .16, 'y'), C.green, false), P(bar(-.1, .1, 1.05, 1.13, -.1, .1), C.brass, false, true), S(crate(-.21, .21, 2.5, 3.02, -.21, .21, { all: at.lampGlass, Y: null }), '#ffffff', false), P(loft([[3.02, .33], [3.28, .04]], 4), C.green, false)];
  /** What burns in it: the panes. */
  const flame = () => [{ s: bar(-.17, .17, 2.55, 2.97, -.215, .215, 'yYxX'), m: 'plain', tint: '#ffe9a0', line: false, lit: false }, { s: bar(-.215, .215, 2.55, 2.97, -.17, .17, 'yYzZ'), m: 'plain', tint: '#ffe08a', line: false, lit: false }];
  /** A board in a frame of wood, looking south: w wide, from y0 to y1. No posts: it hangs on something. */
  const plaque = (w, y0, y1, tint = C.slate) => [P(bar(-w / 2, w / 2, y0, y1, -.02, .05, 'z'), tint, false), P(bar(-w / 2 - .1, w / 2 + .1, y0 - .1, y1 + .12, -.08, .02), W[0])];
  /** The same on two posts of its own, where there is nothing to hang it on. */
  const board = (w, y0, y1, tint = C.slate) => [...[-1, 1].map(s => P(bar(s * (w / 2 + .1) - .08, s * (w / 2 + .1) + .08, 0, y1 + .48, -.07, .07, 'y'), W[0])), ...plaque(w, y0, y1, tint), M('tile', gable(-w / 2 - .35, w / 2 + .35, -.3, .3, y1 + .28, y1 + .5), '#ffffff', false, true)];
  const bench = (w = 2.4) => [P(bar(-w / 2, w / 2, .4, .47, -.25, .25), W[1]), P(bar(-w / 2, w / 2, .45, 1, -.3, -.24), W[1], false), ...[-1, 1].map(s => P(bar(s * (w / 2 - .12) - .05, s * (w / 2 - .12) + .05, 0, .4, -.22, .22), DARK, false))];
  /** A red book lying flat. */
  const book = () => [S(crate(-.16, .16, 0, .07, -.22, .22, { Y: at.book, all: part(at.book, 0, 0, .12, 1) }))];
  /** A sack as it lies: full in the middle, tied at both ends. flat: only a block, for the ones under others. rough: for a heap, where nobody looks at one alone. */
  const sack = (flat = false, rough = false) => [S(flat ? crate(-.3, .3, 0, .33, -.27, .27, { all: at.sack, y: null }) : wear(placed(rough ? loft([[-.46, .05, .1], [-.2, .16, .27], [.24, .165, .27], [.46, .05, .1]], 5) : loft([[-.47, .035, .1], [-.38, .1, .19], [-.12, .17, .285], [.2, .165, .28], [.39, .1, .18], [.47, .035, .1]], 6), pose(0, .165, 0, 0, 1, 0, -Math.PI / 2)), at.sack), '#ffffff')];
  /** A heap of them. */
  const sacks = () => [[0, 0, 0, .1], [.9, 0, .1, -.2], [.4, .34, .05, .3], [-.8, 0, .5, 1.2], [1.6, 0, -.3, .5]].flatMap(([x, y, z, r]) => moved(sack(false, true), pose(x, y, z, r)));
  /** Sacks stacked as a store stacks them: n layers of three, crossed. */
  const stack = (n = 3) => Array.from({ length: n }, (_, i) => [-.6, 0, .6].flatMap(a => moved([{ ...sack(i < n - 1)[0], line: i === n - 1 }], pose(i % 2 ? 0 : a, i * .33, i % 2 ? a : 0, i % 2 ? Math.PI / 2 : 0)))).flat();
  /** Crates as one leaves them: two below, one on top, askew. tint: what is in them. */
  const crates = (tint = '#ffffff') => [[0, 0, 0, .1, .8], [.95, 0, .12, -.25, .7], [.4, .8, .05, .5, .62]].map(([x, y, z, r, s]) => S(placed(crate(-s / 2, s / 2, 0, s, -s / 2, s / 2, { all: at.plank, y: null }), pose(x, y, z, r)), tint));
  /** A can for milk, of zinc. */
  const churn = () => [P(loft([[0, .2], [.5, .2], [.62, .12], [.7, .15]], 6), C.zinc, false)];
  /** A barrel for rain under a pipe. */
  const barrel = () => [S(wear(loft([[0, .32], [.45, .4], [.9, .32]], 7), at.plank), '#b98a62', true), P(tube([[.28, .385], [.34, .395]], 7), IRON, false), P(tube([[.6, .385], [.66, .375]], 7), IRON, false)];
  /** The signal of the station: one mast, two arms (arm()), a board under each for its name, a ladder. Its faces look north and south, at the two drawings. AT: how high its arms are. */
  const AT = { in: 5.9, out: 4.1 };
  const signal = () => [P(bar(-.5, .5, 0, .24, -.5, .5, 'y'), '#cfc0ac'), P(bar(-.15, .15, .24, 1.5, -.15, .15, 'yY'), DARK, true), P(loft([[1.5, .17], [7.1, .11]], 4), '#fbf3e4', true), ...[2.6, 5].map(y => P(bar(-.16, .16, y, y + .2, -.16, .16), DARK, false)), P(loft([[7.1, .17], [7.2, .2], [7.34, .06], [7.5, .12], [7.62, .1], [7.8, .02]], 6), C.red),
    ...Object.values(AT).flatMap(y => [P(bar(.16, 2.72, y - .36, y + .36, -.05, .05), '#2f5fa8', true), P(bar(.1, 2.78, y + .36, y + .43, -.09, .09), DARK, false), P(bar(-.2, .2, y - .26, y + .26, -.2, .2), DARK, true)]),
    P(ladder(.24, 6.6, -.32, .25, 14), DARK, false, true), P(bar(-.29, .29, 6.42, 6.5, -.32, 0), DARK, false, true)];
  /** One of its arms, along −x from where it turns: red, a white band, white at the back so that both sides are told apart by nobody but the driver. */
  const arm = () => [P(bar(-1.85, .28, -.17, .17, -.035, .035, 'x'), C.red, true), P(bar(-1.6, -1.34, -.18, .18, -.045, .045), C.white, false), P(bar(-1.95, -1.85, -.24, .24, -.035, .035), C.red, false)];
  /** Where the rails part: a lamp on a post beside each track, and its name. The lamp itself is room.js's, because it burns or not. It looks south. */
  const guard = () => [P(bar(-.26, .26, 0, .22, -.26, .26, 'y'), '#cfc0ac'), ...[0, 1, 2, 3].map(i => P(bar(-.08, .08, .22 + i * .5, .72 + i * .5, -.08, .08, 'yY'), i % 2 ? '#fbf3e4' : DARK, i === 1 || i === 3)), P(bar(-1.02, 1.02, 2.1, 2.66, -.05, .05), '#2f5fa8', true), P(bar(-.1, .1, 2.66, 2.8, -.1, .1), DARK, false),
    P(placed(loft([[-.17, .46], [.17, .46]], 10), pose(0, 3.2, 0, 0, 1, Math.PI / 2)), DARK, true), P(bar(-.46, .46, 3.56, 3.66, -.1, .5), DARK, false)];
  /** The crane of the station, of thick beams: its foot of stone (crane), and what turns on it (jib): a post, a beam of `long` metres at `up` along +z with its tip painted red, a strut under it, two irons over
      it, a weight behind, the drum of the winch. runner: the little carriage under the beam from which the rope hangs, and the hook. It is the reason why the goods are at the end of the train. */
  const crane = () => [M('stone', block(-.62, .62, 0, .36, -.62, .62, { size: 1.6, skip: 'y' }), '#e6ddd0', true), P(tube([[.36, .44], [.5, .4], [.5, .2]], 8), DARK, false)];
  const jib = (long = 4.8, up = 4.5) => [P(bar(-.19, .19, .46, up + 1.05, -.19, .19), W[1], true), P(bar(-.15, .15, up - .17, up + .17, -1.45, long - .5), W[2], true), P(bar(-.155, .155, up - .175, up + .175, long - .5, long + .15), C.red, true), P(strut([0, 1.55, .12], [0, up - .12, long * .6], .22), W[1], true),
    ...[-.12, .12].map(x => P(strut([x, up + .98, 0], [x, up + .16, long * .92], .045), DARK, false)), P(strut([0, up + .98, 0], [0, up + .16, -1.2], .045), DARK, false), P(bar(-.38, .38, up - .62, up + .24, -1.62, -.98), '#8f8478', true), P(bar(-.25, .25, up + 1.05, up + 1.13, -.25, .25), DARK, false),
    P(placed(loft([[-.35, .22], [.35, .22]], 8), pose(0, 1.45, -.44, 0, 1, 0, Math.PI / 2)), W[2], true), ...[-1, 1].map(s => P(bar(s * .3 - .04, s * .3 + .04, 1.1, 1.8, -.5, .1), DARK, false)), P(bar(.38, .45, 1.41, 1.49, -.48, -.4), DARK, false), P(bar(.42, .47, 1.1, 1.8, -.47, -.41), DARK, false), P(bar(.42, .7, 1.8, 1.87, -.48, -.4), C.red, false)];
  const runner = () => [P(bar(-.21, .21, -.3, .1, -.26, .26), DARK, true)], hook = () => [P(bar(-.12, .12, 0, .3, -.12, .12), C.red, true), P(bar(-.03, .03, -.16, 0, -.03, .03), DARK, false), P(bar(-.03, .03, -.22, -.16, -.03, .14), DARK, false)];
  /** The telegraph on its table, before a wall: two coils, a key with a knob, a wheel of brass on which the ribbon is wound, its end goes up to the rack. */
  const telegraph = () => [M('plank', block(-.85, .85, .8, .9, -.38, .38, { size: 1.6 }), '#b98a62', true), ...[[-.75, -.3], [.75, -.3], [-.75, .3], [.75, .3]].map(([x, z]) => P(bar(x - .05, x + .05, 0, .8, z - .05, z + .05), W[0], false)), M('plank', block(-.7, .7, .46, .78, -.3, .32, { size: 1.6, skip: 'z' }), '#a87a56', false), P(bar(-.12, .12, .58, .64, .32, .36), C.brass, false),
    P(bar(-.6, .62, .9, 1, -.28, .24), W[0], true), ...[.12, .36].map(x => P(loft([[1, .09, .09, x, -.08], [1.24, .09, .09, x, -.08]], 7), '#b5482f', true)), P(bar(.02, .46, 1.24, 1.3, -.14, -.02), C.brass, false), P(placed(loft([[-.05, .3], [.05, .3]], 12), pose(-.32, 1.36, -.06, 0, 1, Math.PI / 2)), C.brass, true), P(placed(loft([[-.07, .2], [.07, .2]], 10), pose(-.32, 1.36, -.06, 0, 1, Math.PI / 2)), '#fff8ea', false), P(bar(-.36, -.28, 1, 1.36, -.1, -.02), DARK, false),
    P(bar(-.1, .3, 1.02, 1.07, .06, .12), C.brass, false), P(loft([[1.05, .05, .05, .32, .09], [1.13, .07, .07, .32, .09], [1.17, .03, .03, .32, .09]], 6), DARK, false), P(bar(-.1, -.04, 1.4, 1.52, -.2, -.17), '#fff8ea', false)];
  /** The frame at the wall over which the ribbon runs to and fro, w wide and h high round the origin: two posts with a roller at each turn. The ribbon itself is written (room.tape). */
  const rack = (w, h, rows) => [P(bar(-w / 2 - .3, w / 2 + .3, -h / 2 - .16, h / 2 + .16, -.06, 0), W[0], true), ...[-1, 1].flatMap(s => [P(bar(s * (w / 2 + .12) - .07, s * (w / 2 + .12) + .07, -h / 2 - .22, h / 2 + .22, 0, .1), W[1], true), ...Array.from({ length: rows }, (_, i) => P(loft([[-h / 2 + (i + .06) * h / rows, .1, .1, s * (w / 2 + .02), .06], [-h / 2 + (i + .94) * h / rows, .1, .1, s * (w / 2 + .02), .06]], 6), C.brass, false))])];
  /** A bell on an arm of iron: the arm, and what swings from it. */
  const bracket = () => [P(bar(-.03, .03, .1, .16, 0, .42), DARK, false), P(strut([0, -.22, .02], [0, .1, .34], .04), DARK, false), P(bar(-.08, .08, -.3, .24, 0, .03), DARK, false)];
  const bell = () => [P(loft([[-.44, .25], [-.38, .22], [-.16, .15], [-.05, .1], [0, .03]], 9), C.brass, true), P(loft([[-.54, .045], [-.4, .02]], 5), DARK, false)];

  /* ---------- How the sacks come from the silo to the line ---------- */
  /** The chute: a trough of boards through the points [z, y], from high up to low, w wide, on trestles that stand at the z of `feet`. */
  const chute = (way, w, feet, brace) => { const H = z => { let i = 1; while (i < way.length - 1 && way[i][0] < z) i++; const [a, p] = way[i - 1], [b, q] = way[i]; return p + (q - p) * (z - a) / (b - a); };
    const slab = (x0, x1, up, thick) => shape(tri => { let u = 0; for (let i = 1; i < way.length; i++) { const [a, p] = way[i - 1], [b, q] = way[i], v = u + Math.hypot(b - a, q - p) / 1.6, c = (x, z, y, s, t) => [x, y, z, s, t], k = (x1 - x0) / 1.6, face = (A, B, C, D) => { tri(A, B, C); tri(A, C, D); };
      face(c(x0, b, q + up, 0, v), c(x1, b, q + up, k, v), c(x1, a, p + up, k, u), c(x0, a, p + up, 0, u)); face(c(x1, b, q + up - thick, 0, v), c(x0, b, q + up - thick, k, v), c(x0, a, p + up - thick, k, u), c(x1, a, p + up - thick, 0, u));
      face(c(x1, b, q + up - thick, .1, v), c(x1, a, p + up - thick, .1, u), c(x1, a, p + up, 0, u), c(x1, b, q + up, 0, v)); face(c(x0, a, p + up - thick, .1, u), c(x0, b, q + up - thick, .1, v), c(x0, b, q + up, 0, v), c(x0, a, p + up, 0, u)); u = v; }
      const [z, y] = way.at(-1); tri([x0, y + up - thick, z, 0, 0], [x1, y + up - thick, z, .4, 0], [x1, y + up, z, .4, .1]); tri([x0, y + up - thick, z, 0, 0], [x1, y + up, z, .4, .1], [x0, y + up, z, 0, .1]); }, { flat: true });
    return [M('plank', slab(-w / 2 + .04, w / 2 - .04, 0, .1), '#d2a878', true), ...[-1, 1].map(s => M('plank', slab(s * w / 2 - .04, s * w / 2 + .04, .42, .56), '#a87a56', true)),
      ...feet.flatMap(z => { const y = H(z) - .1, n = Math.max(1, Math.round(y / 3.4)); return [...[-1, 1].map(s => P(strut([s * (w / 2 + .1 + y * .05), 0, z], [s * (w / 2 + .1), y + .3, z], .17), W[0], true)), P(bar(-w / 2 - .24, w / 2 + .24, y - .2, y - .02, z - .1, z + .1), W[1], false), ...Array.from({ length: n }, (_, i) => { const a = i * y / n + .1, b = (i + 1) * y / n - .3, o = v => w / 2 + .1 + (y - v) * .05; const s = i % 2 ? 1 : -1; if (!i) brace?.(-s * o(a), a, z, s * o(b), b); return P(strut([-s * o(a), a, z], [s * o(b), b, z], .1), W[1], false); })]; })]; };
  /** The table on which they roll to the wagon: l metres along x, d deep, h high. Rollers of wood in a frame, open to the north at its east end. */
  const table = (l, d, h) => { const n = Math.round(l / .42); return [...[-1, 1].map(s => P(bar(-l / 2, s < 0 ? l / 2 - 1.2 : l / 2, h - .16, h + .1, s * d / 2 - .05, s * d / 2 + .05), W[1], true)), ...[-1, 1].map(s => P(bar(s * l / 2 - .05, s * l / 2 + .05, h - .16, h + .1, -d / 2, d / 2), W[1], false)), ...Array.from({ length: n }, (_, i) => P(across(tube([[-d / 2 + .05, .075], [d / 2 - .05, .075]], 5), -l / 2 + (i + .5) * l / n, h - .075, 0), W[2], false, 26)),
    ...[-1, 0, 1].flatMap(k => [-1, 1].map(s => P(bar(k * (l / 2 - .16) - .08, k * (l / 2 - .16) + .08, 0, h - .16, s * (d / 2 - .06) - .08, s * (d / 2 - .06) + .08, 'yY'), W[0], true)))]; };
  /** The bridge over the canal, down, as the coast has it and lowers it (coast/props.js, leaf and gantry): two halves of planks with a dark edge, and at each bank two posts with a blue beam over them.
      Along z, from bank to bank. It stands in for the real one where the coast is not drawn itself, and is a finger smaller, so that the real one covers it as it comes (game/next.js, «beside»). */
  const bridge = (x0, x1, z0, z1) => { const mid = (x0 + x1) / 2, half = (z0 + z1) / 2, BLUE = '#2f5fa8', HIGH = 7.08;
    return [...[[z0, half], [half, z1]].map(([a, c]) => S(crate(x0 + .01, x1 - .01, -.23, -.012, a + .01, c - .01, { all: at.plank }), '#e6b79c')), ...[[x0 - .07, x0 + .09], [x1 - .09, x1 + .07]].map(([a, c]) => P(bar(a, c, 0, .31, z0 + .01, z1 - .01), DARK)),
      ...[z0 + .3, z1 - .3].flatMap(z => [...[-2.25, 2.25].flatMap(x => [P(bar(mid + x - .19, mid + x + .19, 0, HIGH, z - .19, z + .19), DARK), P(bar(mid + x - .27, mid + x + .27, HIGH, HIGH + .42, z - .27, z + .27), BLUE)]), P(bar(mid - 2.05, mid + 2.05, 6.52, 6.88, z - .15, z + .15), BLUE)])]; };
  /** Its four chains, from the beams to the ends of the halves in the middle: points for a line, two each. */
  const chains = (x0, x1, z0, z1) => [[z0 + .3, 1], [z1 - .3, -1]].flatMap(([z, k]) => [x0 + .05, x1 - .05].flatMap(x => [x, 6.6, z, x, .3, z + k * 3.6]));
  /** The end of a line: two posts and a red beam. */
  const buffer = () => [P(bar(-.1, .1, 0, .7, -.8, -.6, 'yY'), DARK), P(bar(-.1, .1, 0, .7, .6, .8, 'yY'), DARK), P(bar(-.14, .14, .7, 1, -1, 1), C.red)];
  /** What stands on it, as parts of its own: crates of fish, sacks of flour, hay.   A cart with two big wheels and a shaft, along x. */
  const load = { fish: () => [[-.6, .9, 0], [.3, .9, .05], [-.15, 1.3, 0]].map(([x, y, z]) => S(crate(x - .4, x + .4, y, y + .4, z - .32, z + .32, { all: at.plank }), '#d9e3e6')),
    sacks: () => [[-.55, .9, 0, 0], [.45, .9, .05, .2], [-.05, 1.24, 0, 1.5]].flatMap(([x, y, z, r]) => moved(sack(false, true), pose(x, y, z, r))), hay: () => [S(wear(loft([[.9, 1.2, .75], [1.6, 1.3, .8], [2.2, .7, .4]], 6), at.straw), '#ffffff', true)] };
  const cart = (on = null) => [M('plank', block(-1.3, 1.3, .78, .9, -.7, .7, { size: 1.6 }), '#c9a07a', true), ...[-.78, .78].map(z => S(card([-.62, 0, z], [.62, 0, z], [.62, 1.24, z], [-.62, 1.24, z], at.wheel, true), '#ffffff', false)),
    ...[-.66, .66].map(z => M('plank', block(-1.3, 1.3, .9, 1.54, z - .03, z + .03, { size: 1.6, skip: 'y' }), '#b98a62')), P(placed(bar(0, 1.9, -.04, .04, -.04, .04), pose(1.3, .80, -.5, 0, 1, 0, -.42)), W[0], false), P(placed(bar(0, 1.9, -.04, .04, -.04, .04), pose(1.3, .80, .5, 0, 1, 0, -.42)), W[0], false), P(bar(-.09, .09, .55, .79, -.8, .8), W[0], false), ...(on ? load[on]() : [])];
  /** A barrow on two small wheels that a porter tips back: a sack on it. */
  const barrow = () => [P(placed(bar(-.3, .3, 0, 1.4, -.03, .03), pose(0, .16, 0, 0, 1, -.42)), W[0]), P(bar(-.3, .3, .1, .16, -.02, .3), W[0], false), ...[-.34, .34].map(x => P(placed(loft([[-.03, .16], [.03, .16]], 7), pose(x, .16, 0, 0, 1, 0, Math.PI / 2)), DARK, false)), ...moved(sack(false, true), pose(0, .2, .18, 0, 1, -.42))];
  /** A stone that ground wheat for fifty years, leaning on a wall. */
  const millstone = () => [M('stone', scaled(placed(loft([[-.12, .62], [.12, .62]], 10), pose(0, .6, 0, 0, 1, Math.PI / 2 - .2)), 2.4, .2), '#e6ddd0', true), P(placed(loft([[-.13, .1], [.13, .1]], 5), pose(0, .6, 0, 0, 1, Math.PI / 2 - .2)), DARK, false)];
  /** A trolley for luggage: a floor on four wheels, a handle one pulls, two trunks and a hatbox. */
  const trolley = () => [M('plank', block(-.95, .95, .36, .46, -.48, .48, { size: 1.6 }), '#b98a62', true), ...[[-.66, -.44], [.66, -.44], [-.66, .44], [.66, .44]].map(([x, z]) => P(across(loft([[-.05, .19], [.05, .19]], 7), x, .19, z), DARK, false)), P(bar(-.7, .7, .24, .36, -.4, .4, 'Y'), DARK, false), P(strut([.95, .4, 0], [1.6, .95, 0], .05), DARK, false), P(bar(1.56, 1.64, .92, .98, -.2, .2), DARK, false),
    ...moved(trunk(), pose(-.32, .46, 0, .08)), ...moved(trunk('#5a7a8a', .82, .34), pose(-.3, .92, .02, -.12)), P(tube([[.46, .22, .22, .56, .06], [.74, .22, .22, .56, .06]], 7), '#d8a0a0', true), P(loft([[.72, .24, .24, .56, .06], [.8, .24, .24, .56, .06]], 7), '#b9545a', false)];
  /** A suitcase, lying: strong enough to sit on. */
  const trunk = (tint = '#a8553f', l = .96, h = .46) => [P(bar(-l / 2, l / 2, 0, h, -.27, .27), tint, true), ...[-.28, .28].map(k => P(bar(k * l - .04, k * l + .04, -.012, h + .012, -.285, .285), '#5a3428', false)), P(bar(-l / 2 - .012, l / 2 + .012, h * .56, h * .62, -.282, .282), '#5a3428', false), P(bar(-.1, .1, h * .62, h * .8, .27, .31), C.brass, false)];
  /** A tub with red flowers at a door. */
  const tub = () => [M('plank', block(-.3, .3, 0, .46, -.29, .3, { size: 1.6, skip: 'y' }), '#6f9a8a', true), M('leaves', tube([[.4, .26], [.62, .36], [.82, .12], [.84, .01]], 5), C.leafDark, false), ...moved(small(cross(at.poppies, .7, .35)), pose(0, .62, 0))];
  /** The tank from which engines drink: a drum of brick, a tank of iron on beams, a roof, an arm with a hose to the west. 9.2 m. */
  const tank = () => [M('brick', scaled(tube([[0, 1.75], [.5, 1.7], [.5, 1.55], [5, 1.45]], 9), 14, 3.1), C.brick, true), M('stone', scaled(tube([[5, 1.45], [5, 1.7], [5.3, 1.7], [5.3, 2.15]], 9), 6, .3), C.stone, false), S(wear(tube([[5.3, 2.15], [7.7, 2.15]], 10), at.iron), '#ffffff', true),
    M('plank', scaled(tube([[7.7, 2.15], [7.7, 2.35], [7.82, 2.35], [8.7, .1]], 10), 9, 1.2), '#8a5a44', true), P(placed(bar(-3.3, 0, -.09, .09, -.09, .09), pose(-1.9, 5.9, 0, 0, 1, 0, .22)), IRON, false), P(bar(-5.2, -5.02, 3.4, 5.25, -.08, .08), '#5a4a3a', false),
    S(hung('N', -1.76, 0, 0, 1.0, 2.2, part(at.gate, 0, 0, .48, 1), .02), '#ffffff', false), P(placed(ladder(0, 5.3, 1.78, .3, 11), pose(0, 0, 0, 2.14)), IRON, false, true)];
  /** A heap of coal between three low walls of brick, open to the west. */
  const bunker = () => [M('brick', block(-1.5, 1.5, 0, 1.1, -1.3, -1.05, { size: 1.6, skip: 'y' }), C.brick), M('brick', block(-1.5, 1.5, 0, 1.1, 1.05, 1.3, { size: 1.6, skip: 'y' }), C.brick), M('brick', block(1.25, 1.5, 0, 1.1, -1.05, 1.05, { size: 1.6, skip: 'y' }), C.brick), S(wear(loft([[0, 1.3, 1.05, -.1, 0], [.5, 1.1, .9, .1, 0], [1.25, .2, .2, .3, 0]], 7), at.coal), '#ffffff', false)];
  /** Sleepers and rails that wait to be laid. */
  const sleepers = () => [...[[0, 0], [0, .22], [0, .44]].flatMap(([x, y], i) => [-.9, -.3, .3, .9].slice(0, 4 - i).map(z => M('plank', block(-1.25, 1.25, y, y + .22, z - .13 + i * .3, z + .13 + i * .3, { size: 1.6, skip: 'y' }), '#6a4a3a', i === 2))), P(bar(-2.4, 2.4, 0, .12, 1.5, 1.58), '#8a8f92', false), P(bar(-2.2, 2.6, 0, .12, 1.72, 1.8), '#8a8f92', false)];
  /** A roller of stone with which a floor is made hard, and its shaft. */
  const roller = () => [M('stone', scaled(placed(loft([[-.6, .42], [.6, .42]], 9), pose(0, .42, 0, 0, 1, 0, Math.PI / 2)), 3, .6), '#e6ddd0', true), P(bar(-.75, .75, .38, .46, -.04, .04), W[0], false), P(bar(-.75, -.68, .38, .46, 0, 1.5), W[0], false), P(bar(.68, .75, .38, .46, 0, 1.5), W[0], false), P(bar(-.75, .75, .38, .46, 1.44, 1.52), W[0], false)];
  /** A fork and a rake against something: along z they lean back. */
  const tools = () => [P(placed(bar(-.025, .025, 0, 1.9, -.025, .025), pose(-.2, 0, 0, 0, 1, -.3)), W[0], false, true), P(placed(bar(-.025, .025, 0, 1.8, -.025, .025), pose(.15, 0, 0, 0, 1, -.26, .1)), W[0], false, true), P(placed(bar(-.2, .2, 1.74, 1.8, -.03, .03), pose(.15, 0, 0, 0, 1, -.26, .1)), W[0], false, true)];
  /** Blocks of the Mountain, white with a mauve grain. */
  const blocks = () => [[0, 0, 0, 1, .1], [1.25, 0, .1, .9, -.2], [.5, .62, .05, .8, .3]].map(([x, y, z, w, r]) => M('stone', placed(block(-w / 2, w / 2, 0, .62, -.4, .4, { size: 1.6 }), pose(x, y, z, r)), '#efe2ea', true));
  /** A milestone: white stone of the Mountain, 1.25 m, with a rounded head. Its face looks south. */
  const stone = () => [P(bar(-.38, .38, 0, 1.22, -.14, .14), '#f4ece0'), P(bar(-.3, .3, 1.22, 1.3, -.12, .12), '#f4ece0', false)];
  /** What is left of the small car that goes by hand: its rails, a stop at the end, two wedges, a can of oil. Along z, l metres. */
  const parked = (l = 4.6) => [...[-.42, .42].map(x => P(bar(x - .04, x + .04, .06, .16, -l / 2, l / 2), '#8a7f78', true)), ...Array.from({ length: 6 }, (_, i) => P(bar(-.72, .72, 0, .08, -l / 2 + .3 + i * (l - .6) / 5 - .11, -l / 2 + .3 + i * (l - .6) / 5 + .11), W[0], false)), P(bar(-.6, .6, .3, .5, -l / 2 - .06, -l / 2 + .06), C.red, true), ...[-.42, .42].map(x => P(bar(x - .05, x + .05, 0, .3, -l / 2 - .05, -l / 2 + .05, 'yY'), DARK, false)), ...[-.42, .42].map(x => P(placed(shape(tri => { const v = (a, b, c) => [a, b, c, 0, 0]; for (const [d, f] of [[-.08, 0], [.08, 1]]) { const t = [v(d, 0, -.16), v(d, 0, .16), v(d, .2, -.16)]; f ? tri(t[1], t[0], t[2]) : tri(...t); } tri(v(-.08, 0, .16), v(.08, 0, .16), v(.08, .2, -.16)); tri(v(-.08, 0, .16), v(.08, .2, -.16), v(-.08, .2, -.16)); tri(v(.08, 0, -.16), v(-.08, 0, -.16), v(-.08, .2, -.16)); tri(v(.08, 0, -.16), v(-.08, .2, -.16), v(.08, .2, -.16)); }, { flat: true }), pose(x, .16, .7)), C.red, true)),
    P(loft([[0, .13, .13, 1, 1.2], [.2, .13, .13, 1, 1.2], [.32, .04, .04, 1, 1.2], [.44, .02, .02, 1.08, 1.2]], 7), C.zinc, true)];
  /** Two axles with their wheels that wait on a piece of rail: what a house of engines has before its door. */
  const axles = () => [...[-.5, .5].map(z => P(bar(-1.3, 1.3, 0, .1, z - .04, z + .04), '#8a7f78', false)), ...[-.62, .5].flatMap(x => [...[-.5, .5].map(z => P(across(loft([[-.05, .46], [.05, .46]], 10), x, .56, z), '#5a4a50', true)), P(across(loft([[-.7, .07], [.7, .07]], 6), x, .56, 0), '#8a7f78', false)])];
  /** The rails where they go over the ditch, along x from x0 to x1: two beams with nothing between them but a bar here and there. Under it one sees the water. */
  const trestle = (x0, x1, deep) => [...[-.72, .72].map(z => P(bar(x0, x1, -.42, 0, z - .15, z + .15), '#6a4a3a', true)), ...Array.from({ length: 4 }, (_, i) => { const x = x0 + .55 + i * (x1 - x0 - 1.1) / 3; return P(bar(x - .1, x + .1, -.02, .1, -1.35, 1.35), '#7d5a42', true); }), ...[-1, 1].map(s => P(bar((x0 + x1) / 2 - .13, (x0 + x1) / 2 + .13, -deep, -.42, s * .72 - .13, s * .72 + .13, 'yY'), '#5a3f34', true)), P(strut([(x0 + x1) / 2, -deep + .1, -.72], [(x0 + x1) / 2, -.5, .72], .1), '#5a3f34', false)];
  /** A paper that somebody left: on a small board on a stake, looking south. */
  const note = () => [P(bar(-.04, .04, 0, 1.2, -.05, 0, 'y'), W[0], false), P(bar(-.27, .27, .56, 1.24, -.01, .03), W[1], true), S(hung('S', .03, 0, .6, .46, .6, at.paper, .008), '#ffffff', false)];
  /** For counting without a machine: a stool with a box on it for the pebbles that are in, and beside it the lid turned over, on which the others lie. PEBBLE: where the n-th of five lies, in or out. */
  const PEBBLE = (i, inside) => ({ x: (inside ? -.62 : .14) + i * .12, y: .86, z: i % 2 ? .07 : -.07 });
  const tray = () => [M('plank', block(-.74, .74, .62, .74, -.3, .3, { size: 1.6 }), '#b98a62', true), ...[[-.6, -.2], [.6, -.2], [-.6, .2], [.6, .2]].map(([x, z]) => P(bar(x - .05, x + .05, 0, .62, z - .05, z + .05, 'yY'), W[0], false)),
    P(bar(-.7, -.06, .74, .77, -.23, .23, 'y'), '#3b2a34', false), ...[[-.72, -.04, .2, .25], [-.72, -.04, -.25, -.2]].map(([a, b, c, d]) => P(bar(a, b, .74, .9, c, d, 'y'), C.red, true)), ...[-.72, -.09].map(x => P(bar(x, x + .05, .74, .9, -.2, .2, 'y'), C.red, false)), P(bar(.06, .7, .74, .77, -.23, .23, 'y'), '#f3e2c8', true)];
  const pebble = () => [P(loft([[-.055, .035, .03], [-.01, .07, .06], [.035, .055, .048], [.055, .015, .012]], 6), '#f6f0ea', true)];
  /** What stands across a way that goes no further: two posts and a red beam with white bands, along z, l metres. */
  const hurdle = (l = 2.8) => [...[-1, 1].map(s => P(bar(-.08, .08, 0, 1.12, s * l / 2 - .08, s * l / 2 + .08, 'y'), W[0], true)), P(bar(-.05, .05, .72, .98, -l / 2 - .22, l / 2 + .22), C.red, true), ...[-.3, 0, .3].map(k => P(bar(-.056, .056, .72, .98, k * l - .16, k * l + .16, 'yY'), C.white, false))];
  /** Red flowers in a pot, for a sill. */
  const pot = () => [P(tube([[0, .09], [.17, .13]], 5), '#b9583a', true), M('leaves', tube([[.13, .11], [.27, .17], [.39, .01]], 5), C.leafDark, false), ...[[-.07, .33, .07], [.08, .36, .03], [0, .31, .13]].map(([x, y, z]) => P(bar(x - .04, x + .04, y - .03, y + .045, z - .04, z + .04, 'yz'), '#e0402c', false))];
  /** A knot in a cable: a coil that hangs, and its end. */
  const knot = () => [P(loft([[0, .05], [.05, .11], [.14, .11], [.19, .05]], 6), C.ink, false), P(bar(-.012, .012, -.3, 0, -.012, .012), C.ink, false)];
  return { AT, ends, cart, load, blocks, stone, mill, rotor, HUB, silo, chute, table, dovecote, hen, stork, nest, duck, dog, pole, lantern, flame, plaque, board, bench, note, hurdle, tray, pebble, PEBBLE, book, sack, sacks, stack, crates, churn, barrel, signal, arm, guard, crane, jib, runner, hook, telegraph, rack, bracket, bell,
    bridge, chains, buffer, trestle, parked, axles, poplar, tree, sheaf, bundle, rick, poppies, reeds, tuft, fence, scarecrow, barrow, millstone, trolley, trunk, tub, pot, tank, bunker, sleepers, roller, tools, knot, strut };
}
