/* Each roof is the next street's pavement. The stepped tops under the tiles are small enough to slide down,
   and point away from the ridge. A shop is cut out of its house, with four metres clear behind the lintel.
   A house is built as the Κάμπος builds (plain/built.js): brick, cut stone or whitewash on a foot of cut stone, stone at its corners, one black line round all of it, and
   red tiles. Where the roof is a street it stays flat and paved, and the tiles are a pent along its front, a hand thick, with boards below. Nothing that one
   can bump into is other than it was: solid() says where one walks, and every roof is where it was.
   Whoever stands in the street sees a roof only from below. So every edge of one is a whole course of tiles, with boards under it: a house whose roof was a sheet, or a slab as thin as
   a board, had none from there («the roof appears invinsible from that angle cause we look from under it, making the house look off», the user, 26/12/2026). */
import { part, tones } from '../../../world/kit.js';
import { shape } from '../../../engine/shapes.js';
import { GOLD, GREEN, PALE, STONE, WALL, SETTS, face, flight, gabled, quad, wall as panel, paving } from './kit.js';
import { C } from '../plain/look.js';
import { HOUSES, local, roof } from './plan.js';

/* FOOT: how high the stone at the foot of a wall goes, and OUT: how far it stands out of it, as in the plain (a hair higher: its ledge is not in one plane with the top of a garden wall).
   PENT: how far the tiles of a flat roof reach out, and how far they come down. THICK: of that pent, the plain's hand of 16 cm, and SLAB: of a roof of tiles, a span:
   here one walks under every eave. COURSE: one row of the picture of tiles. */
const FOOT = .72, OUT = .07, PENT = [.5, .3], THICK = .16, SLAB = .26, COURSE = .25;
/* The black line of the small parts of a house goes this far (built.js), and of what is on its roof or hangs on its front only CLOSE. From the square and the clock one looks down on sixty houses: there the line round each house is enough. */
const NEAR = 40, CLOSE = 22;
export function house(root, h) {
  const { w, y, d, top, tile, eave, shop, wash, built } = h, t = root.street(h), a = w / 2, inner = tones(wash, .7)[0];
  const wall = (x, z, width, deep, low = y, skip = 'yY') => t.rect(x, low, z, width, eave - low, deep, wash, built, false, 0, skip);
  const solid = (x, z, width, deep, low = y) => t.solid(x, low, z, width, eave - low, deep, { house: h.id });
  if (shop) {
    /* Keep the same stops for the walker, but plaster each flank in one piece. Otherwise
       the ink draws the back of the shop as a black crack all the way up the outside. Inside it is in the shade: its walls and its ceiling are darker (the passage of the station). */
    wall(0, -d / 2 - 2, 3.5, d - 4, y, h.row === undefined ? 'yYxX' : 'yYxXz');   /* only on the two terraces is its back in the hill. Behind the shop of the gears one walks, and saw through it */
    solid(0, -d / 2 - 2, w, d - 4);
    for (const s of [-1, 1]) {
      const x = s * (a + 1.75) / 2;
      wall(x, -d / 2, a - 1.75, d, y, 'yY' + (s > 0 ? 'x' : 'X'));
      solid(x, -2, a - 1.75, 4);
      t.put(quad(...(s > 0 ? [[1.75, y, -4], [1.75, y, 0], [1.75, y + 3.2, 0], [1.75, y + 3.2, -4]] : [[-1.75, y, 0], [-1.75, y, -4], [-1.75, y + 3.2, -4], [-1.75, y + 3.2, 0]]), [0, y / WALL, 4 / WALL, (y + 3.2) / WALL]), inner, built);
    }
    wall(0, -2, 3.5, 4, y + 3.2, 'yYxXz');
    t.put(quad([-1.75, y + 3.2, -4], [1.75, y + 3.2, -4], [1.75, y + 3.2, 0], [-1.75, y + 3.2, 0], [0, 0, 3.5 / WALL, 4 / WALL]), tones(C.plank, .66)[0], 'plank');
    solid(0, -2, 3.5, 4, y + 3.2);
  } else {
    wall(0, -d / 2, w, d);
    solid(0, -d / 2, w, d);
  }
  /* Its black line: a box, or under tiles the walls with their gables, a finger below the boards of the roof.
     On the two terraces the back is buried right up to the paving. Its outline would stick up through the street. */
  if (tile) t.put(gabled(-a, a, -d, 0, y, eave - SLAB - .03, top - SLAB - .03), '#ffffff', 'none', true); else t.hull(0, y, -d / 2, w, eave - y, d, h.row === undefined ? '' : 'z');
  if (!tile) {
    /* The roof is a street: the setts of the street lie on it from wall to wall. */
    t.put(paving(-a, a, -d, 0, top, SETTS), '#fff4e2', 'pave');
    /* Red tiles along its front, as every roof of the plain has them: two short steps from the edge down to the last tile. */
    const [out, drop] = PENT, x = a + .1, hi = top, lo = hi - drop, len = Math.hypot(out, drop) / WALL, u = x / WALL;
    for (const f of [.25, .75]) t.solid(0, hi - drop * f - THICK, f * out, 2 * x, THICK, out / 2, { cam: 'foot' });
    const A = [-x, lo, out], B = [x, lo, out], D = [x, hi, 0], E = [-x, hi, 0], F = [-x, lo - THICK, out], G = [x, lo - THICK, out], I = [x, hi - THICK, 0], J = [-x, hi - THICK, 0];
    const pent = sides => shape(tri => { for (const [p0, p1, p2, p3, u0, u1, v] of sides) { tri([...p0, u0, 0], [...p1, u1, 0], [...p2, u1, v]); tri([...p0, u0, 0], [...p2, u1, v], [...p3, u0, v]); } }, { flat: true });
    const cloth = [[A, B, D, E, -u, u, len], [F, G, B, A, -u, u, COURSE], [G, I, D, B, 0, len, COURSE], [J, F, A, E, 0, len, COURSE]], boards = [[G, F, J, I, -u, u, len]];
    t.put(pent(cloth), ['#ffffff', '#fff1e6', '#f6e6dc', '#ffffff'][h.i % 4], 'tile'); t.put(pent(boards), C.plank, 'plank');
    if (h.row !== undefined) t.put(pent([...cloth, ...boards, [E, D, I, J, 0, 1, 1]]), '#ffffff', 'none', CLOSE);   /* its own black line along the two streets where one walks under it. Further up the line of the house is enough */
    if (h.stair) {
      const f = t.turn(h.stair * (a + .84), y, 1);
      flight(f, 1.64, d - 1, top - y, { cope: h.stair, landing: 2 });
      /* A real landing, long enough to finish the stride and turn onto the roof. */
      f.rect(0, 0, -d, 1.64, top - y, 2, STONE, 'stone', false, 0, 'y');
      f.solid(0, 0, -d, 1.64, top - y, 2);
    }
  } else {
    /* Tiles on boards with a ridge: the roof of the station (roof() of the plain), a span thick and without its gutter, which would hide the ends of the tiles from whoever looks up.
       Its upper side is where one climbs (roof()), so the slab hangs its own thickness below that. */
    /* Leave headroom at the rail on the two farms with a low second storey. */
    const over = h.id === 'mulberry' || h.id === 'barn' ? .31 : .5;
    t.B.roof(t.K, { x0: -a, x1: a, z0: -d, z1: 0, h: eave - SLAB, top: top - SLAB, over, ends: .055, thick: SLAB, gutter: false, under: C.plank, tint: ['#ffffff', '#fff1e6', '#f6e6dc', '#ffffff'][h.i % 4], line: NEAR });
    for (const s of [-1, 1]) t.put(shape(tri => { const p = (z, high) => [s * a, high, z, -s * z / WALL, high / WALL], l = [p(0, eave), p(-d, eave), p(-d / 2, top)]; tri(...(s > 0 ? l : [l[1], l[0], l[2]])); }, { flat: true }), wash, built);
    for (let i = 0; i < 20; i++) {
      const v = -d * (i + .5) / 20;
      t.solid(0, eave - .02, v, w, roof(h, v) - eave + .02, d / 20, { house: h.id });
    }
    /* A foot over the wall still has half a metre of tiles under it. */
    t.solid(0, top - .04, -d / 2, w + .19, .13, .32, { house: h.id });
    for (const v of [over / 2, -d - over / 2]) t.solid(0, eave - SLAB - over * tile / d, v, w, SLAB, over, { cam: 'foot' });
    const f = t.turn(-a - .78, y, .5);
    flight(f, 1.5, d - .9, eave - y, { cope: -1, landing: 1.4 });
    f.rect(0, 0, .2 - d, 1.5, eave - y, 1.4, STONE, 'stone', false, 0, 'y');
    f.solid(0, 0, .2 - d, 1.5, eave - y, 1.4);
  }
}

export function slide(x, z) {
  for (const h of HOUSES) if (h.tile && Math.abs(x - h.x) < h.w / 2 + .26) {
    const [, v] = local(h, x, z);
    if (v > -h.d - .26 && v < .26) return [0, v > -h.d / 2 ? 1 : -1];
  }
}

/** The great sister of the turret on the station's store: red brick with pale stone at its corners and in two bands, piers for the bell, and a roof of tiles on boards
    with an edge a course thick. It was whitewash with bands of dark red and a lid of plain red. */
export function tower(t) {
  t.rect(0, 24.3, -28, 13.8, 29.7, 12.4, C.brick, 'brick', true, 0, 'yY');
  t.solid(0, 24.3, -28, 13.8, 29.7, 12.4);
  for (const a of [-1, 1]) for (const b of [-1, 1]) t.rect(a * 6.63, 24.3, -28 + b * 5.93, .64, 29.7, .64, PALE, 'stone', false, 0, 'yY' + (a > 0 ? 'x' : 'X') + (b > 0 ? 'z' : 'Z'));
  t.rect(0, 36, -28, 15.6, 1, 14, PALE, 'stone');
  t.rect(0, 54, -28, 16, 1.2, 14, PALE, 'stone');
  for (const a of [-5, 5]) for (const b of [-5, 5]) t.rect(a, 55.2, -28 + b, 2, 5.2, 2, C.brick, 'brick', true, 0, 'yY');
  t.round(0, 56, -28, [[0, 2.4], [4.8, .9]], 8, GOLD);
  /* Four slopes of tiles from 61 up to the point, a course of them all round its foot, and boards below: from the square one looks up at it from under its eaves. */
  const r = 7.5, low = 60.7, z = -28, slant = Math.hypot(r, 10) / WALL, P = (i, y) => [[-r, r, r, -r][i % 4], y, z + [r, r, -r, -r][i % 4]], tip = [0, 71, z];
  const sides = tri => { for (let i = 0; i < 4; i++) { const a = P(i, 61), b = P(i + 1, 61), c = P(i, low), d = P(i + 1, low), w = 2 * r / WALL; tri([...a, 0, 0], [...b, w, 0], [...tip, w / 2, slant]); tri([...c, 0, 0], [...d, w, 0], [...b, w, COURSE]); tri([...c, 0, 0], [...b, w, COURSE], [...a, 0, COURSE]); } };
  const under = tri => { const [a, b, c, d] = [0, 1, 2, 3].map(i => P(i, low)), w = 2 * r / WALL; tri([...a, 0, 0], [...d, 0, w], [...c, w, w]); tri([...a, 0, 0], [...c, w, w], [...b, w, 0]); };
  t.put(shape(sides, { flat: true }), '#ffffff', 'tile'); t.put(shape(under, { flat: true }), C.plank, 'plank');
  t.put(shape(tri => { sides(tri); under(tri); }, { flat: true }), '#ffffff', 'none', true);
}

/** Three runs of boards. The first turns on the roof of the Clock house. Of the plain's wood, and every post with its black line as far as the square is wide. */
export function scaffold(t) {
  const decks = [[14, 24.3], [24.3, 30.65], [30.65, 37]];
  for (const [i, [y, high]] of decks.entries()) {
    const s = i === 1 ? -1 : 1, z = i === 1 ? -16.9 : -19.65;
    flight(t.turn(-7.6 * s, y, z, -s * Math.PI / 2), 2, 15.2, high - y, { open: true, wood: true, edge: true });
    t.rect(s * 8.88, high - .28, -18.24, 2.56, .28, 5.48, C.plank, 'plank', NEAR);
    t.solid(s * 8.88, high - .28, -18.24, 2.56, .28, 5.48, { surface: 'wood' });
  }
  t.rect(-1.28, 36.72, -17.36, 17.76, .28, 2.52, C.plank, 'plank', NEAR);
  t.solid(-1.28, 36.72, -17.36, 17.76, .28, 2.52, { surface: 'wood' });   /* as wide as the boards one sees, and no wider */
  for (const x of [-10, -5, 0, 5, 10]) for (const z of [-20.85, -18.48, -15.75]) {
    t.rect(x, 14, z, .24, 22.81, .24, C.wood, 'plank', NEAR, 0, 'yY'); t.solid(x, 14, z, .24, 22.81, .24);
  }
}

/* A window stands open: each leaf hangs a little off the wall, by `open` radians. low: down at the street one looks along the wall, and there the nearer one shows its back. It is the plain's blue shutter.
   The lens may stand 20 cm from a wall (MARGIN in engine/camera.js), and no shutter stops it. So where the wall beside one can be at his back (by) a leaf reaches no further than AJAR out of it:
   wide open it stood right before the lens in one look of a hundred along the streets, as a blue wedge across the picture or half of it. */
const AJAR = .09;
function leaves(f, u, y0, y1, half, wide, by = true, low = by) {
  const open = by ? Math.min(wide, Math.asin((AJAR - .04) / half)) : wide, c = Math.cos(open) * half, s = Math.sin(open) * half, uv = f.skin('shutter', 'sheet'), P = ([x, z], y) => [x, y, z];
  for (const k of [-1, 1]) {
    const hinge = [u + k * half, .04], tip = [u + k * (half + c), .04 + s], q = k < 0 ? [P(tip, y0), P(hinge, y0), P(hinge, y1), P(tip, y1)] : [P(hinge, y0), P(tip, y0), P(tip, y1), P(hinge, y1)];
    f.put(quad(...q, uv), '#ffffff', 'sheet'); if (low) f.put(quad(q[1], q[0], q[3], q[2], uv), '#a9b0c8', 'sheet');
  }
}

/** What a house has on its walls, in the hand of the plain: stone at its foot and at its free corners, a door of two blue leaves with a stone over it and a step, windows of six panes
    with a sill and blue shutters, and where somebody lives upstairs a balcony with an iron rail. Where nobody walks past, a window is only its picture. Most of the ironwork is a picture, with air between the bars. */
export function dressHouse(root, h, fires) {
  const { w, y, d, top, tile, eave, shop, i, stair, built, wash } = h, t = root.street(h), a = w / 2, row = h.row !== undefined;
  const levels = Math.max(1, Math.round((eave - y) / 2.93)), dh = (eave - y) / levels, tall = Math.min(1.6, dh - 1.3), wide = tall * .69, sill = Math.min(1, dh - tall - .4);
  if (!tile && row) {
    /* The low wall along the front of a roof that is a street, of pale stone. */
    t.rect(0, top, -.14, w, .46, .32, PALE, 'stone', CLOSE, 76, 'y');
    t.solid(0, top, -.14, w, .46, .32, { cam: 'foot' });
  }
  /* Stone at the corners that stand free: the two sides of it that one sees, a finger out of the wall. */
  for (const s of [-1, 1]) for (const back of h.garden ? [0, 1] : [0]) t.rect(s * (a - .185), y + FOOT, back ? .185 - d : -.185, .47, eave - y - FOOT, .47, PALE, 'stone', false, 0, 'yY' + (s > 0 ? 'x' : 'X') + (back ? 'Z' : 'z'));
  /* The foot of stone stands out of the wall: one piece round the three walls that have no door, and on the fourth it stops at the door and at the mouth of a shop. */
  const doors = h.garden && y === 3 ? 2 : 0;
  t.rect(0, y, -d / 2 + (doors ? .5 : -.5) * (OUT + .01), w + 2 * OUT, FOOT, d + OUT - .01, STONE, 'stone', false, 0, 'yY' + (doors ? 'z' : 'Z') + (row ? 'z' : ''));
  /* Its upper side is a ledge as wide as it stands out, along each of the three walls: one lid over all of the house would lie inside it, where nobody sees it. */
  const far = doors ? OUT : -d - OUT, ledge = (x0, x1, z0, z1) => t.put(paving(x0, x1, z0, z1, y + FOOT, WALL), STONE, 'stone', false, 0, true, false);
  for (const s of [-1, 1]) ledge(s > 0 ? a : -a - OUT, s > 0 ? a + OUT : -a, doors ? -d : -d - OUT, doors ? OUT : 0);   /* the wall with the door has its own, round both its corners */
  if (!row) ledge(-a, a, Math.min(far, far + (doors ? -OUT : OUT)), Math.max(far, far + (doors ? -OUT : OUT)));
  for (const [j, [x, z, width]] of [[0, 0, w], [a, -d / 2, d], [0, -d, w], [-a, -d / 2, d]].entries()) {
    if (row && j === 2) continue;
    const front = !j, end = j % 2, f = t.turn(x, y, z, j * Math.PI / 2, end ? 43 : 78);
    /* The stair takes the whole gable. In the first pair of lanes its other cheek
       is the next house's wall. The two high ramps run flush against the crown. */
    const side = j === 1 ? 1 : -1, ramp = end && h.crown && Math.abs(h.x + x) <= 3;
    if ((end && side === (tile ? -1 : stair)) || (ramp && h.z > -54)) continue;
    if (end && HOUSES.some(o => {
      if (!o.stair && !o.tile || o === h) return false;
      const [u, v] = local(o, h.x + x, h.z + z);
      const gap = u * (o.tile ? -1 : o.stair) - o.w / 2;
      return gap > 0 && gap < 1.8 && v + d / 2 > -o.d && v - d / 2 < 1;
    })) continue;
    const n = end || stair || h.crown && j === 2 ? 2 : 3, door = h.garden && y === 3 ? j === 2 : front && !shop, at = k => (k - (n - 1) / 2) * (width - .5) / n, way = door ? at(n === 2 ? i % 2 : 1) : null;
    /* The fountain occupies the missing plot and both lanes beside it are level. */
    const fountain = h.row === 1 && end && h.x + x <= -12 && h.x + x >= -25.8;
    const rim = width / 2 + OUT, hole = front && shop ? [-1.97, 1.97] : way === null ? null : [way - .85, way + .85];
    if (j === doors) for (const [p, q] of hole ? [[-rim, hole[0]], [hole[1], rim]] : [[-rim, rim]]) f.rect((p + q) / 2, 0, OUT / 2, q - p, FOOT, OUT, STONE, 'stone', false, 0, 'yz');
    if (front && shop) {
      /* Posts and a beam of the green of the station, and beside the mouth what he makes, behind glass. */
      for (const s of [-1, 1]) {
        f.solid(s * 1.86, 0, .11, .22, 3.2, .22, { cam: false });
        f.rect(s * 1.86, 0, .11, .22, 3.2, .22, GREEN, 'plain', CLOSE, 72);
        if (shop !== 'gear' && shop !== 'weights' && !(shop === 'oven' && s < 0)) { f.pic('show', s * 3.04, .95, .03, 1.06, 1.5, '#fff', 72, 'ink'); f.rect(s * 3.04, .83, .09, 1.3, .12, .18, PALE, 'stone', false, 0, 'yz'); }
      }
      f.rect(0, 3.12, .09, 4.12, .25, .3, GREEN, 'plain', CLOSE, 72);
      f.put(panel(0, .04, -3.985, 3.5, 3.15), tones(C.wood, .78)[0], 'plank');
      continue;
    }
    for (let l = 0; l < levels; l++) for (let k = 0; k < n; k++) {
      const u = at(k), bottom = dh * l;
      /* The inner end of a lane climbs a storey. Behind the square the street
         itself rises 1.3 m, enough to swallow half a ground-floor window. */
      const uphill = j === 2 || end && (j === 1 ? k === 1 : k === 0);
      if (ramp && y + bottom + dh > 28) continue;
      if (uphill && !fountain && (row || !l && y === 14 && h.z - d < -27)) continue;
      if (door && !l && u === way) {
        const high = Math.min(2.45, dh - .3);
        f.pic('door', u, 0, .028, 1.3, high, '#fff', 74, 'sheet');
        if (!stair) {
          f.rect(u, high, .035, 1.66, Math.min(.3, dh - high - .02), .07, STONE, 'stone', false, 48, 'z');
          f.solid(u, 0, .21, 1.7, .16, .42, { cam: false });
          f.rect(u, 0, .21, 1.7, .16, .42, STONE, 'stone', false, 32, 'yz');
        }
        continue;
      }
      /* fine: somebody walks past it, in the street or in its garden. beside: or along the end of the house, where the lane goes up. Further up it is a picture, and on the high rows
         it has only its two leaves, at the foot of the wall where one walks: sixty houses are seen from the square, and each stone on a sill there is paid for. */
      const fine = (front || j === doors) && l < 2 && !h.crown, beside = end && !h.crown && (row ? l === 1 : h.garden && !l), open = .12 + (i * 7 + j * 3 + k * 5 + l * 2) % 5 * .1;
      if (front && l === 1 && k === (i % n) && !stair) {
        const high = Math.min(2.3, dh - .41);
        f.pic('french', u, bottom, .026, 1.1, high, '#fff', 55, 'ink'); leaves(f, u, bottom + .04, bottom + high - .04, .55, open, true, false);
        f.rect(u, bottom - .15, .55, 2.32, .16, 1.15, PALE, 'stone', CLOSE, 55, 'z');
        /* One can drop onto a balcony from the roof. Leave space to jump out again. */
        f.solid(u, bottom - .15, .55, 2.32, .16, 1.15, { tag: 'balcony' });
        f.solid(u, bottom, 1.12, 2.3, .78, .045, { cam: false });
        for (const s of [-1, 1]) f.solid(u + s * 1.12, bottom, .56, .045, .78, 1.13, { cam: false });
        /* Straight bars of iron with air between them, and on two houses in three a box of geraniums hangs on them. */
        f.pic('bars', u, bottom, 1.12, 2.3, .78, '#fff', 45, 'sign');
        for (const s of [-1, 1]) f.turn(u + s * 1.12, bottom, .56, s * Math.PI / 2).put(face(0, 0, 0, 1.13, .78, part(f.skin('bars'), 0, 0, .5, 1)), '#fff', 'sign');
        if (i % 3) f.pic('box', u + (i % 2 ? .4 : -.4), bottom + .32, 1.17, 1.3, .65, '#fff', 34, 'sign');
      } else if (i % 6 === 3 && dh >= 2.6 && !end && k === 0 && !l) {
        /* Somebody is away: both leaves shut. */
        for (const s of [-1, 1]) f.pic('shutter', u + s * wide / 4, sill, .034, wide / 2, tall, '#fff', 60, 'sheet');
        f.rect(u, sill - .12, .09, wide + .24, .12, .18, PALE, 'stone', false, 0, 'yz');
      } else if (!end || !row || l > 0) {
        const y0 = bottom + sill;
        f.pic('window', u, y0, .026, wide, tall, '#fff', 0, 'sheet');
        if (fine) {
          f.rect(u, y0 - .12, .09, wide + .24, .12, .18, PALE, 'stone', false, 0, l ? 'Yz' : 'yz');   /* upstairs one sees it from below */
          leaves(f, u, y0, y0 + tall, wide / 2, open, !l);
          /* A stone over it as over every window of the plain, where one walks past it: a window without one is a picture stuck on a wall. */
          if (!l && front) f.put(panel(u, y0 + tall, .03, wide + .2, .2), STONE, 'stone');
          if (h.garden && front && !l && !k) f.pic('box', u, y0, .16, 1.04, .52, '#fff', 30, 'sign');
        } else if (beside) { f.rect(u, y0 - .12, .09, wide + .24, .12, .18, PALE, 'stone', false, 0, 'yz'); leaves(f, u, y0, y0 + tall, wide / 2, open, true, false); }
        else if (h.crown && !l && !end) leaves(f, u, y0, y0 + tall, wide / 2, open, true, false);
        else if (!end && !h.crown) for (const s of [-1, 1]) f.pic('shutter', u + s * (wide * .75 + .02), y0, .034, wide / 2, tall, '#fff', 0, 'sheet');
      }
    }
  }
  if (i % 4 !== 2 || shop) {
    /* A chimney of brick with a stone on it, which has its underside: from the street the sky came in between the two, and the stone hung in the air. On a roof that is a street one walks past it and looks down on the stone, and from the square on forty of them: there it is only its upper side, as wide as the bricks. */
    const x = (i % 2 ? -1 : 1) * (a - .98), v = -d * (tile ? .54 : .72), base = top - (tile ? .36 : 0), high = top + 1 + .27 * (i % 4);
    t.rect(x, base, v, .54, high - base + (tile ? 0 : .17), .5, C.brick, 'brick', CLOSE, 80, 'yY');   /* as high as what one can stand on (solid) */
    if (tile) t.rect(x, high, v, .74, .17, .7, STONE, 'plain', false, 75); else t.put(paving(x - .27, x + .27, v - .25, v + .25, high + .17), STONE, 'plain');
    t.solid(x, base, v, .61, high - base + .17, .57, { cam: 'foot' });
    if (h.id === 'oven' || h.id === 'post' || i % 7 === 0) fires.push(t.xyz(x, high + .17, v));
  }
  /* Here and there somebody has laid large flags where he sits in the evening. */
  if (!tile && !stair && !(h.back && i % 2) && i % 3 === 1) t.put(paving(-2, .6, -4.5, -2.6, top + .03, 1.7), '#fff6e4', 'flag', false, 35);
}
