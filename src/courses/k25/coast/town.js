/* The village of the coast as one walks through it (docs/places/coast.md, 2 and 3; docs/rules.md, «Πότε ένας τόπος μοιάζει φτηνός»): houses of two
   and three storeys with doors of 2.4 m, the church with its bell tower and the clock, the room over the lane, the workshop, the café, the
   telegraph office, gardens, terraces, the old plane tree, and what people leave at their doors. room.js keeps the ground, the machines and
   everything that moves; this file builds what stands round them, and says what of it is solid and what throws a shadow.

     const town = createTown({ solids, casts, mat, T, game, scene, laneY, measures })     measures: { TERRACE, OFFICE, WORKSHOP, CAFE, G }
       town.roofAt(x, z)       how high the top of whatever stands there is, 0 where nothing does
       town.points             { tree, clock, cafe, well } for room.points
       town.skin, town.green   the pictures and the plants, for shore.js and life.js. town.M: every material by name
       town.still              { add(shape, material, options) }: into the still picture of the village. It is drawn in five parts (square,
                               slope, south, road, pier), each with outlines of its own that are left out when the player is far away
       town.fine               the same for small things: drawn only while the player is near their part of the village
       town.place(parts, x, y, z, turn, size)   parts of green.js or props.js into the still picture. town.small(…): into the small things
       town.within(who)        { lane, low, north }: where one stands between houses and cannot see the streets behind them
       town.count              triangles of each part, outlines included      town.part(name): what is added from now on counts as that
       town.build()            after everything is in: adds it all to the scene          town.update(who)   every frame
     HOUSES                    every house as [x0, x1, z0, z1, top]: for whoever draws the village from afar (land/country.js)

   A house is { x0, x1, z0, z1, y0: the ground at its door, h, n: storeys, wash, trim, band, roof: 'slab' | 'terrace' | 'tile', f: { W: 'dw|bw' … } }.
   f tells what each wall has, storey by storey from the ground up, as one sees it from outside from left to right:
     d door   g the wide door of a store   D the front of a shop   w window, shutters open   s shutters closed   b a tall window with a balcony
     o a small window high up   l a low one, under a sign   a a church window   v bougainvillea   . bare wall
   or a list of [letter, where along the wall (x or z), storey]. */
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { dice } from '../../../engine/paint.js';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { crate, part } from '../../../world/kit.js';
import { createGreen } from './green.js';
import { bake } from './look.js';
import { TRIM, WASH, createSkin } from './skin.js';

const STEP = .2, INK = '#2a1420';
const hex = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };

/* ---------- The plan ---------- */
/* [name, x0, x1, z0, z1, ground at its door, height, what it is like]. lane: its doors stand on the steps of the lane. */
const PLAN = [
  /* the east side of the square: their fronts take the sun */
  ['ne', 28.4, 33.6, -18, -9.4, 1, 9.7, { n: 3, trim: 'blue', band: '#c3cfe6', f: { W: [['d', -10.8], ['w', -10.8, 1], ['w', -10.8, 2], ['w', -14, 2], ['s', -16.4, 2]], N: '.w|w.|.w', E: '..|.w|w.' }, tops: [['chimney', 31.6, -16.2], ['chimney', 29.6, -11]] }],
  ['n1', 28.4, 34.4, -9.4, -2.25, 1, 6.6, { n: 2, wash: 'cream', trim: 'green', lane: true, f: { W: 'dw|wb', S: 'w.d|..w' }, roof: 'terrace', tops: [['pergola', 29, 33.8, -8.8, -5.2], ['jar', 33.6, -3]] }],
  ['s1', 28.4, 36.4, 2.25, 9.4, 1, 9.9, { n: 3, trim: 'blue', band: '#c3cfe6', lane: true, f: { W: 'wd|bw|ww', N: 'dw.o|ww..|w.b.' }, tops: [['chimney', 34, 7.4], ['chimney', 30, 4]] }],
  ['se', 28.4, 35.6, 9.4, 17, 1, 6.7, { n: 2, wash: 'rose', trim: 'sea', f: { W: [['d', 10.8], ['w', 10.8, 1]] }, roof: 'tile' }],
  /* its north side, beside the workshop */
  ['nn', 23.65, 28, -18.5, -12.2, 1, 7, { n: 2, trim: 'ochre', f: { S: 'd|b', N: 'w|.' }, tops: [['chimney', 26.6, -16.6]] }],
  /* its south side: the house of a captain, the café, and one with a stair one may climb */
  ['captain', 2.5, 6.6, 12.2, 20, 1, 10, { n: 3, wash: 'ochre', trim: 'green', band: '#ecdcc4', f: { W: 'wdw|wbw|sww', N: 'w|b|w', E: '.o.|w.w|.w.', S: 'w.|.w|w.' }, roof: 'tile' }],
  ['cafe', 11, 19, 12.2, 18.5, 1, 7.2, { n: 2, trim: 'blue', f: { N: 'wDw|wbw', W: '.o|w.' }, tops: [['chimney', 17.6, 17.2], ['pots', 12.4, 13]] }],
  ['s2', 19.6, 27.5, 12.2, 20, 1, 6.6, { n: 2, trim: 'red', f: { N: '...|dww', S: 'dw.|w.w' }, stair: ['N', 20.3, 25.2, 1.05] }],
  /* the back street, and the house that closes it */
  ['b1', 2.5, 10.5, 24, 30, 1, 6.6, { n: 2, trim: 'blue', f: { N: 'wd.|w.b', W: 'dw|ww', S: 'w.w|.w.' }, tops: [['chimney', 8.6, 28.4]] }],
  ['b2', 10.5, 19.5, 24, 30, 1, 3.7, { n: 1, wash: 'sky', trim: 'ochre', f: { N: 'w.dw', S: 'g.w' }, roof: 'terrace', tops: [['pergola', 11.2, 18.8, 24.7, 29.3], ['pots', 12, 25]] }],
  ['b3', 19.5, 30, 24, 30, 1, 7, { n: 2, trim: 'green', f: { N: 'w.dw|wbsw', S: 'w..w|.ww.' }, roof: 'tile' }],
  ['b4', 30, 37, 17, 26.5, 1, 6.8, { n: 2, wash: 'cream', trim: 'sea', f: { W: 'wd.|vb.' }, tops: [['chimney', 35, 19]] }],
  ['store', 2.6, 5.3, -25.2, -20.6, 1, 3.5, { n: 1, trim: 'wood', f: { W: 'g', E: 'w', S: 'o' }, roof: 'terrace' }],
  /* up the lane: tall on the south side, where the low sun reaches their fronts */
  ['s2l', 36.4, 44.6, 2.25, 8.6, 2, 7.2, { n: 2, trim: 'red', lane: true, f: { N: 'w.d.|wbww' }, tops: [['chimney', 42, 6.6]] }],
  ['s3l', 44.6, 51, 2.25, 9, 3.2, 7, { n: 2, wash: 'sky', trim: 'blue', lane: true, f: { N: 'd.w|wbw' }, roof: 'tile' }],
  ['s4l', 51, 57.7, 2.25, 8.5, 4, 6.9, { n: 2, trim: 'green', lane: true, f: { N: 'wd.|w.w', E: '..|w.' }, tops: [['chimney', 55.6, 6.4]] }],
  /* and low on the north side, so that one sees the bay over them */
  ['n2l', 43.6, 49.6, -8.5, -2.25, 3, 3.4, { n: 1, trim: 'ochre', lane: true, f: { S: 'wd.' }, roof: 'terrace', tops: [['pergola', 44.2, 49, -7.9, -3.2], ['jar', 44.4, -2.9]] }],
  /* beside the balcony */
  ['bn', 58.5, 68, -16, -6, 5, 3.9, { n: 1, trim: 'blue', f: { S: [['w', 60], ['w', 63.6], ['d', 66.3]], W: '.w.' }, roof: 'terrace', tops: [['pergola', 59.2, 64, -12, -6.8], ['chimney', 66.4, -13]] }],
  ['bs', 58.5, 68, 6, 16, 5, 6.8, { n: 2, wash: 'cream', trim: 'red', f: { N: 'wdw.|wbww', W: '.w.|w.w' }, roof: 'tile' }],
  /* behind them, where nobody walks */
  ['k19', 45, 56, -17, -10, 3.2, 6.6, { n: 2, far: true, trim: 'sea', f: { W: 'w.w|.w.', S: 'w..w|.ww.' }, roof: 'tile' }],
  ['k20', 46, 56, 10, 17, 3.4, 6.8, { n: 2, far: true, trim: 'blue', f: { W: '.w.|w.w' } }],
  ['k21', 34, 43, -18, -11.5, 1, 6.4, { n: 2, trim: 'sea', f: { N: 'w..w|.ww.', E: '..|w.' }, tops: [['chimney', 40, -15]] }],
  ['k22', 36, 44.6, 9.5, 16, 2, 7, { n: 2, far: true, f: {} }],
  ['k23', 57, 69, -27, -18, 2, 6.6, { n: 2, far: true, trim: 'green', f: { W: 'w.w|.w.', S: '.w.w|w.w.' }, roof: 'tile' }],
  ['k24', 57, 70, 18, 27, 2, 6.6, { n: 2, far: true, trim: 'blue', f: { W: '.w.|w.w', N: 'w.w.|.w.w' } }],
  ['k25', 44.8, 55, -28, -19, 1.4, 6.4, { n: 2, far: true, wash: 'rose', trim: 'green', f: { W: 'dw.|w.w', S: '.w.|w.w' } }],
  ['k26', 45, 56, 19, 28, 1.6, 6.8, { n: 2, far: true, trim: 'red', f: { W: 'wd.|w.w' }, roof: 'tile' }],
  ['k27', 37, 46, 17.5, 25, 1, 6.4, { n: 2, far: true, wash: 'cream', f: { S: 'w..|.w.' } }],
  ['k28', 31, 40, 30.5, 38, 1, 3.6, { n: 1, far: true, trim: 'ochre', f: { W: 'dw' }, roof: 'terrace' }],
  ['k29', 42, 52, 29, 37, 1, 6.4, { n: 2, far: true, trim: 'blue', f: { W: 'w.|.w' } }],
  ['k30', 54, 66, 28.5, 38, 1.5, 6.6, { n: 2, far: true, wash: 'ochre', trim: 'green', f: { W: 'ww|ww' }, roof: 'tile' }]
];
const CHURCH = { x0: 2.5, x1: 8.1, z0: -18.4, z1: -13, y0: 1, h: 5 }, BELL = { x0: 5.9, x1: 8.1, z0: -13, z1: -10.8, top: 11.4 };
const ARCH = { x0: 29.6, x1: 32.8, y0: 4.9, y1: 7.6 }, GARDEN = { x0: 49.6, x1: 57.7, z0: -9, z1: -2.25, y: 4.2, top: 6.5 }, TREE = { x: 12.6, z: 4.8 }, WELL = { x: 8.4, z: 3.5 };
/** Every house as [x0, x1, z0, z1, top], the church and its tower too. */
export const HOUSES = [...PLAN.map(([, x0, x1, z0, z1, y0, h]) => [x0, x1, z0, z1, +(y0 + h).toFixed(1)]), [CHURCH.x0, CHURCH.x1, CHURCH.z0, CHURCH.z1, 7.4], [BELL.x0, BELL.x1, BELL.z0, BELL.z1, 13]];

/* ---------- A wall, seen from outside ---------- */
const DIR = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
/** u runs to the right as one looks at the wall, y is up, d comes out of it. world(u): the x or z of that place. */
function wallOf(side, { x0, x1, z0, z1 }) {
  const [fx, fz] = DIR[side], c = side === 'N' ? z0 : side === 'S' ? z1 : side === 'E' ? x1 : x0, sign = fz || -fx, [a, b] = fx ? [z0, z1] : [x0, x1];
  const at = new THREE.Matrix4().makeBasis(new THREE.Vector3(fz, 0, -fx), new THREE.Vector3(0, 1, 0), new THREE.Vector3(fx, 0, fz)).setPosition(fx ? c : 0, 0, fz ? c : 0);
  return { at, side, u0: Math.min(a * sign, b * sign), u1: Math.max(a * sign, b * sign), world: u => u * sign, local: v => v * sign, spot: (u, d) => fx ? [c + fx * d, u * sign] : [u * sign, c + fz * d] };
}
/** A picture on the wall. */
const rect = (u0, u1, y0, y1, d, [a, b, c, e] = [0, 0, 1, 1]) => shape(tri => { tri([u0, y0, d, a, b], [u1, y0, d, c, b], [u1, y1, d, c, e]); tri([u0, y0, d, a, b], [u1, y1, d, c, e], [u0, y1, d, a, e]); }, { flat: true });
/** Any four corners, anticlockwise from the front. */
const quad = (p, q, r, s, [a, b, c, e] = [0, 0, 1, 1]) => shape(tri => { tri([...p, a, b], [...q, c, b], [...r, c, e]); tri([...p, a, b], [...r, c, e], [...s, a, e]); }, { flat: true });
const bar = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 0, skip });
const stone = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 1.6, skip });
const white = (x0, x1, y0, y1, z0, z1, skip = '') => block(x0, x1, y0, y1, z0, z1, { size: 3.2, skip });

export function createTown({ solids, casts, mat, T, game, scene, laneY, measures }) {
  /* How many triangles each part of the village costs, outlines included: town.count, for whoever has to make room. */
  const count = {}; let part0 = 'houses';
  const tally = (s, o, near = '') => { count[part0 + near] = (count[part0 + near] ?? 0) + s.pos.length / 9 * (o?.line ? 2 : 1); };
  const skin = createSkin(), { at } = skin, M = { ...mat, ...skin.mat }, green = createGreen(at), hide = { cam: false }, r = dice(57), { TERRACE, OFFICE, WORKSHOP, CAFE, G } = measures;

  /* ---------- Small things: one picture for each part of the village, shown while the player is near it ---------- */
  /* The village is drawn in five parts, so that what is behind one's back costs nothing: [its middle x, z, how near the player has to be for its
     small things, and for the black outlines of the rest]. From far away a line is thinner than a dot, and a third of all the triangles. */
  const AREAS = { square: [12, 0, 42, 50], slope: [47, 0, 46, 56], south: [16, 26, 34, 44], road: [8, -30, 40, 50], pier: [-36, 0, 56, 56] }, fines = {}, lands = {};
  /* Between the houses of the lane, on the terrace of the office and on the balcony one sees the square only through the arch, and nothing of the
     streets behind the houses: what is hidden there is not drawn at all. → { lane, low: below the garden, where the road is hidden too } */
  const within = who => { const lane = who.x > 33.5 && who.x < 68.5 && who.z > -6.2 && who.z < (who.x > 58 ? 6.2 : 2.6) && (who.x > 58 || who.z > -4.1); return { lane, low: lane && who.x < 49, north: lane || who.z < 9 && who.x > 4 }; };
  /* And from the square one sees of the back street only what shows through the alley: houses, but no flower pots. */
  const UNSEEN = { 'fine square': 'lane', 'fine south': 'north', 'fine pier': 'lane', 'fine road': 'lane', 'town south': 'lane', 'town road': 'low' };
  const areaOf = (x, z) => x < -11 ? 'pier' : x > 30.5 ? 'slope' : z < -19 ? 'road' : z > 19.5 ? 'south' : 'square';
  const centre = s => { let x = 0, z = 0; for (let i = 0; i < s.pos.length; i += 3) { x += s.pos[i]; z += s.pos[i + 2]; } return [x * 3 / s.pos.length, z * 3 / s.pos.length]; };
  const into = (set, near) => { const k = { add(sh, material, { at: m, ...o } = {}) { const s = m ? placed(sh, m) : sh; tally(s, o, near); (set[areaOf(...centre(s))] ??= batch(bake)).add(s, material, o); return k; } }; return k; };
  const b = into(lands, ''), fine = into(fines, ' (near)');
  const place = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1, to = b) => { const m = pose(x, y, z, turn, size); for (const p of parts) to.add(p.s, M[p.m], { at: m, tint: p.tint, line: p.line }); };
  const small = (parts, x, y, z, turn, size) => place(parts, x, y, z, turn, size, fine);

  const tops = [];   /* [x0, x1, z0, z1, top] of everything that has a roof */
  const roofAt = (x, z) => Math.max(0, ...tops.filter(t => x > t[0] && x < t[1] && z > t[2] && z < t[3]).map(t => t[4]));
  /** A crate of fish, .8 × .5 × .56, as it is stamped at the pier. */
  const crateOf = () => crate(-.4, .4, 0, .5, -.28, .28, { all: at.crate, y: null });

  /* ---------- What a wall can have ---------- */
  function shutters(k, w, u, y0, y1, half, trim, shut) {
    const uv = at.shutter, a = .1 + r() * .5, c = Math.cos(a) * half, s = Math.sin(a) * half;
    if (shut) { k.add(rect(u - half, u, y0, y1, .05, uv), M.pics, { at: w.at, tint: trim }); k.add(rect(u, u + half, y0, y1, .05, uv), M.pics, { at: w.at, tint: trim }); return; }
    k.add(quad([u - half - c, y0, .04 + s], [u - half, y0, .04], [u - half, y1, .04], [u - half - c, y1, .04 + s], uv), M.pics, { at: w.at, tint: trim });
    k.add(quad([u + half, y0, .04], [u + half + c, y0, .04 + s], [u + half + c, y1, .04 + s], [u + half, y1, .04], uv), M.pics, { at: w.at, tint: trim });
  }
  function balcony(w, u, y, trim, wide = 1.25, deep = 1) {
    fine.add(white(u - wide, u + wide, y - .16, y, 0, deep, 'z'), M.wall, { at: w.at, tint: WASH.white });
    const iron = mix(trim, '#3a3346', .55), side = part(at.rail, 0, 0, deep / (wide * 2), 1);
    fine.add(rect(u - wide, u + wide, y, y + 1, deep - .04, at.rail), M.cut, { at: w.at, tint: iron });
    fine.add(quad([u - wide + .04, y, 0], [u - wide + .04, y, deep], [u - wide + .04, y + 1, deep], [u - wide + .04, y + 1, 0], side), M.cut, { at: w.at, tint: iron });
    fine.add(quad([u + wide - .04, y, deep], [u + wide - .04, y, 0], [u + wide - .04, y + 1, 0], [u + wide - .04, y + 1, deep], side), M.cut, { at: w.at, tint: iron });
    if (r() < .7) small(r() < .5 ? green.basil() : green.pot(['#ee6a86', '#ffd772', 'green'][Math.floor(r() * 3)]), ...at3(w, u + (r() < .5 ? -1 : 1) * (wide - .3), y, deep - .28));
  }
  /** A point of a wall in the world, for things that are put there: [x, y, z]. */
  const at3 = (w, u, y, d) => { const [x, z] = w.spot(u, d); return [x, y, z]; };
  /** One thing in a wall. y: the floor of its storey. */
  function opening(k, w, c, u, y, o) {
    const trim = o.trimTint, A = (s, m, more) => k.add(s, m, { at: w.at, ...more });
    if (c === 'd') {
      A(rect(u - .66, u + .66, y + .1, y + 2.5, .03, at.door), M.pics, { tint: trim });
      if (o.band) A(rect(u - .84, u + .84, y, y + 2.68, .016), M.plain, { tint: o.band });
      if (!o.far) fine.add(stone(u - .9, u + .9, y - .5, y + .1, 0, .42, 'zy'), M.flag, { at: w.at, tint: '#f4e6da' });
    } else if (c === 'g') A(rect(u - 1.1, u + 1.1, y, y + 2.5, .03, at.gate), M.pics, { tint: trim });
    else if (c === 'D') { A(rect(u - 1.6, u + 1.6, y + .1, y + 2.6, .03, at.shop), M.pics); fine.add(stone(u - 1.8, u + 1.8, y - .5, y + .1, 0, .5, 'zy'), M.flag, { at: w.at, tint: '#f4e6da' }); }
    else if (o.far && (c === 'w' || c === 's')) { if (c === 's' || r() < .4) A(rect(u - .5, u + .5, y + 1.06, y + 2.6, .05, at.shutter), M.pics, { tint: trim }); else A(rect(u - .5, u + .5, y + 1, y + 2.62, .03, at.window), M.pics); }
    else if (c === 'w' || c === 's') { const shut = c === 's' || r() < .2; if (!shut) A(rect(u - .5, u + .5, y + 1, y + 2.62, .03, at.window), M.pics); shutters(k, w, u, y + 1.06, y + 2.6, .5, trim, shut); if (!shut && !o.far && r() < .16) small(green.basil(), ...at3(w, u + .1, y + 1.06, .1), 0, .7); }
    else if (c === 'b') { A(rect(u - .5, u + .5, y + .04, y + 2.34, .03, at.tall), M.pics); shutters(k, w, u, y + .08, y + 2.3, .5, trim, false); balcony(w, u, y, trim); }
    else if (c === 'l') { A(rect(u - .5, u + .5, y + 1, y + 2.15, .03, at.window), M.pics); shutters(k, w, u, y + 1.06, y + 2.13, .5, trim, false); }
    else if (c === 'o') A(rect(u - .3, u + .3, y + 1.9, y + 2.5, .03, at.peep), M.pics);
    else if (c === 'a') A(rect(u - .44, u + .44, y + 1.3, y + 3.1, .03, at.arch), M.pics);
    else if (c === 'v') A(rect(u - 1.7, u + 1.7, y + .5, y + 3.3, .16, at.bloom), M.cut);
  }
  /** All of a wall: rows of openings, the painted band at its foot, the shade under its eave. */
  function face(k, H, side, rows, o) {
    const w = wallOf(side, H), sh = H.h / H.n, foot = u => o.lane && 'NS'.includes(side) ? laneY(w.world(u)) : H.y0, top = H.y0 + H.h;
    const list = Array.isArray(rows) ? rows.map(([c, v, i = 0]) => [c, w.local(v), i]) : rows.split('|').flatMap((row, i) => [...row].map((c, j, all) => [c, w.u0 + (j + .5) * (w.u1 - w.u0) / all.length, i]));
    for (const [c, u, i] of list) if (c !== '.') opening(k, w, c, u, i ? H.y0 + i * sh : foot(u), o);
    if (o.band) k.add(quad([w.u0, foot(w.u0) - .4, .012], [w.u1, foot(w.u1) - .4, .012], [w.u1, foot(w.u1) + .95, .012], [w.u0, foot(w.u0) + .95, .012]), M.plain, { at: w.at, tint: o.band });
    if (o.roof !== 'terrace' && !o.far) k.add(rect(w.u0, w.u1, top - .3, top, .012), M.plain, { at: w.at, tint: mix(o.washTint, '#9a8fd0', .3) });
    return w;
  }

  /* ---------- Roofs ---------- */
  /** A flat roof with a low wall round it, to walk on. */
  function terrace(k, { x0, x1, z0, z1 }, y, tint, t = .24, up = .5) {
    k.add(shape(tri => {
      const o = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], i = [[x0 + t, z1 - t], [x1 - t, z1 - t], [x1 - t, z0 + t], [x0 + t, z0 + t]], q = (p, h) => [p[0], h, p[1], p[0] / 3.2, -p[1] / 3.2];
      tri(q(i[0], y), q(i[1], y), q(i[2], y)); tri(q(i[0], y), q(i[2], y), q(i[3], y));
      for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; tri(q(o[n], y + up), q(o[m], y + up), q(i[m], y + up)); tri(q(o[n], y + up), q(i[m], y + up), q(i[n], y + up)); tri(q(i[m], y), q(i[n], y), q(i[n], y + up)); tri(q(i[m], y), q(i[n], y + up), q(i[m], y + up)); }
    }, { flat: true }), M.wall, { tint });
  }
  /** Four slopes of tiles over a white eave. The ridge runs the long way. */
  function tiled(k, { x0, x1, z0, z1 }, y, out = .3, line = true) {
    const a = x0 - out, c = x1 + out, e = z0 - out, f = z1 + out, long = c - a > f - e, half = (long ? f - e : c - a) / 2, up = half * .5, T2 = 1.6;
    const R = long ? [[a + half, (e + f) / 2], [c - half, (e + f) / 2]] : [[(a + c) / 2, e + half], [(a + c) / 2, f - half]];
    k.add(white(a, c, y - .02, y + .14, e, f, 'Y'), M.wall, { tint: WASH.white, line });
    k.add(shape(tri => {
      const E = [[a, f], [c, f], [c, e], [a, e]], P = ([x, z], h, u, v) => [x, y + .14 + h, z, u / T2, v / T2], slope = Math.hypot(half, up);
      const four = (p, q, s, t2) => { const w = Math.hypot(q[0] - p[0], q[1] - p[1]), w2 = Math.hypot(s[0] - t2[0], s[1] - t2[1]), d = (w - w2) / 2; tri(P(p, 0, 0, 0), P(q, 0, w, 0), P(s, up, w - d, slope)); tri(P(p, 0, 0, 0), P(s, up, w - d, slope), P(t2, up, d, slope)); };
      const three = (p, q, s) => { const w = Math.hypot(q[0] - p[0], q[1] - p[1]); tri(P(p, 0, 0, 0), P(q, 0, w, 0), P(s, up, w / 2, slope)); };
      if (long) { four(E[0], E[1], R[1], R[0]); four(E[2], E[3], R[0], R[1]); three(E[1], E[2], R[1]); three(E[3], E[0], R[0]); }
      else { four(E[1], E[2], R[0], R[1]); four(E[3], E[0], R[1], R[0]); three(E[0], E[1], R[1]); three(E[2], E[3], R[0]); }
    }, { flat: true }), M.tile, { line });
    return y + .14 + up;
  }
  /** Posts, laths and a vine over them. */
  function pergola(x0, x1, z0, z1, y, tall = 2.3, walked = false) {
    const wood = TRIM.wood, long = x1 - x0 > z1 - z0;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { fine.add(bar(x - .07, x + .07, y, y + tall, z - .07, z + .07, 'yY'), M.plain, { tint: '#fffaf0' }); if (walked) solids.push(circle(x, z, .1, y, y + tall, hide)); }
    for (const s of [0, 1]) fine.add(long ? bar(x0 - .3, x1 + .3, y + tall, y + tall + .12, (s ? z1 : z0) - .06, (s ? z1 : z0) + .06) : bar((s ? x1 : x0) - .06, (s ? x1 : x0) + .06, y + tall, y + tall + .12, z0 - .3, z1 + .3), M.plain, { tint: wood });
    const V = part(at.spray, 0, .25, 1, 1), n = Math.max(1, Math.round((long ? x1 - x0 : z1 - z0) / 2.4));
    b.add(quad([x0 - .2, y + tall + .16, z1 + .2], [x1 + .2, y + tall + .16, z1 + .2], [x1 + .2, y + tall + .16, z0 - .2], [x0 - .2, y + tall + .16, z0 - .2], V), M.cut, { tint: '#7fa85c', lit: false });
    for (let i = 0; i < n; i++) {
      const k0 = i / n, k1 = (i + 1) / n;
      for (const s of [0, 1]) fine.add(long ? quad([x0 + (x1 - x0) * k0, y + tall - .75, s ? z1 : z0], [x0 + (x1 - x0) * k1, y + tall - .75, s ? z1 : z0], [x0 + (x1 - x0) * k1, y + tall + .15, s ? z1 : z0], [x0 + (x1 - x0) * k0, y + tall + .15, s ? z1 : z0], at.vine)
        : quad([s ? x1 : x0, y + tall - .75, z0 + (z1 - z0) * k0], [s ? x1 : x0, y + tall - .75, z0 + (z1 - z0) * k1], [s ? x1 : x0, y + tall + .15, z0 + (z1 - z0) * k1], [s ? x1 : x0, y + tall + .15, z0 + (z1 - z0) * k0], at.vine), M.cut);
    }
  }
  const chimney = (x, z, y) => { fine.add(white(x - .28, x + .28, y, y + .95, z - .28, z + .28, 'yY'), M.wall, { tint: WASH.white }); fine.add(bar(x - .36, x + .36, y + .95, y + 1.1, z - .36, z + .36, 'y'), M.plain, { tint: '#d98a5c' }); };

  /* ---------- A house ---------- */
  function house(name, x0, x1, z0, z1, y0, h, o = {}) {
    const H = { x0, x1, z0, z1, y0, h, n: o.n ?? Math.max(1, Math.round(h / 3.3)) }, top = y0 + h, roof = o.roof ?? 'slab', washTint = WASH[o.wash ?? 'white'], trimTint = TRIM[o.trim ?? 'blue'], q = { ...o, washTint, trimTint };
    const line = !o.far;
    b.add(white(x0, x1, Math.min(y0, o.lane ? laneY(x0 + .1) : y0) - .6, top + (roof === 'terrace' ? .5 : 0), z0, z1, 'yY'), M.wall, { tint: washTint, line });
    let high = top + .2;
    if (roof === 'slab') b.add(white(x0 - .14, x1 + .14, top - .02, top + .2, z0 - .14, z1 + .14, 'y'), M.wall, { tint: mix(washTint, '#fff6e6', .5), line });
    else if (roof === 'terrace') { terrace(b, H, top, mix(washTint, '#f2dcc8', .45)); high = top + .5; }
    else high = tiled(b, H, top, .3, line);
    q.roof = roof; for (const side in o.f ?? {}) face(b, H, side, o.f[side], q);
    for (const [kind, ...p] of o.tops ?? []) { if (kind === 'chimney') chimney(p[0], p[1], top + (roof === 'slab' ? .2 : 0)); else if (kind === 'pergola') pergola(p[0], p[1], p[2], p[3], top); else if (kind === 'jar') small(green.jar(.9), p[0], top, p[1], p[0]); else if (kind === 'pots') { small(green.pot(), p[0], top + (roof === 'slab' ? .2 : 0), p[1]); small(green.basil(), p[0] + .6, top + (roof === 'slab' ? .2 : 0), p[1] + .1); small(green.tin(), p[0] - .5, top + (roof === 'slab' ? .2 : 0), p[1] - .1); } }
    solids.push(box(x0, x1, z0, z1, 0, roof === 'terrace' ? top + .5 : top)); tops.push([x0, x1, z0, z1, high]);
    if (y0 < 1.5 && !o.far) casts.push({ box: [x0, x1, z0, z1], h: h, most: z1 < -12 && x1 < 13 + .375 * (z1 + 16) ? .5 : 12 });
    return H;
  }
  /** Steps along a wall up to a landing at the height of the upper storey. They rise from a to c (x or z), and one may climb them. */
  function stair(H, side, a, c, wide) {
    const w = wallOf(side, H), y0 = H.y0, yTop = y0 + H.h / H.n, ua = w.local(a), uc = w.local(c), dir = Math.sign(uc - ua), n = Math.round((yTop - y0) / STEP), run = Math.abs(uc - ua) / n, land = 1.9;
    const solid = (u0, u1, d0, d1, y1, y2, more) => { const [xa, za] = w.spot(u0, d0), [xb, zb] = w.spot(u1, d1); solids.push(box(Math.min(xa, xb), Math.max(xa, xb), Math.min(za, zb), Math.max(za, zb), y1, y2, more)); };
    for (let i = 0; i < n; i++) { const p = ua + dir * run * i, q = p + dir * run, lo = Math.min(p, q), hi = Math.max(p, q), y = y0 + STEP * (i + 1); b.add(white(lo, hi, y0 - .3, y, 0, wide, 'zy' + (dir > 0 ? 'X' : 'x')), M.wall, { at: w.at, tint: i % 2 ? '#fff6ea' : WASH.white }); solid(lo, hi, 0, wide, y0 - .3, y, hide); }
    const lo = Math.min(uc, uc + dir * land), hi = Math.max(uc, uc + dir * land), end = dir > 0 ? hi : lo;
    b.add(white(lo, hi, y0 - .3, yTop, 0, wide, 'zy'), M.wall, { at: w.at, tint: WASH.white, line: true }); solid(lo, hi, 0, wide, y0 - .3, yTop);
    b.add(white(lo, hi, yTop, yTop + .85, wide - .2, wide, 'y'), M.wall, { at: w.at, tint: WASH.white, line: true }); solid(lo, hi, wide - .2, wide, yTop, yTop + .85, hide);
    b.add(white(end - (dir > 0 ? .2 : 0), end + (dir > 0 ? 0 : .2), yTop, yTop + .85, 0, wide - .2, 'yz'), M.wall, { at: w.at, tint: WASH.white }); solid(end - (dir > 0 ? .2 : 0), end + (dir > 0 ? 0 : .2), 0, wide, yTop, yTop + .85, hide);
    b.add(rect((lo + hi) / 2 - .45, (lo + hi) / 2 + .45, y0, y0 + 1.5, wide + .02, at.gate), M.pics, { at: w.at, tint: TRIM.wood });
    small(green.basil(), ...at3(w, uc + dir * .2, yTop + .85, wide - .1)); small(green.pot('#ee6a86'), ...at3(w, uc + dir * 1, yTop + .85, wide - .1));
  }

  /* ---------- The houses ---------- */
  const built = {};
  for (const [name, x0, x1, z0, z1, y0, h, o] of PLAN) { built[name] = house(name, x0, x1, z0, z1, y0, h, o); if (o.stair) stair(built[name], ...o.stair); }

  part0 = 'office, workshop, arch';
  /* The telegraph office: one tall storey on its terrace, and on its roof the mast where all the wires of the village meet. */
  { const { x0, x1, z0, z1 } = OFFICE, y0 = TERRACE.y, h = OFFICE.y1 - y0, H = { x0, x1, z0, z1, y0, h, n: 1 }, o = { washTint: WASH.white, trimTint: TRIM.blue, band: '#c3cfe6' };
    b.add(white(x0, x1, 0, y0 + h + .5, z0, z1, 'yY'), M.wall, { tint: WASH.white, line: true }); terrace(b, H, y0 + h, '#f6e6d6');
    face(b, H, 'S', [['d', 36.3], ['l', 41]], o); face(b, H, 'N', 'w.w', o); tops.push([x0, x1, z0, z1, y0 + h + .5]);
    const mx = 39, mz = -7; fine.add(bar(mx - .07, mx + .07, y0 + h, y0 + h + 3.4, mz - .07, mz + .07, 'y'), M.plain, { tint: '#6a4a3a' });
    for (const dy of [2.4, 2.9, 3.3]) { fine.add(bar(mx - .05, mx + .05, y0 + h + dy, y0 + h + dy + .08, mz - .8, mz + .8, 'zZ'), M.plain, { tint: '#6a4a3a' }); for (const s of [-.6, .6]) fine.add(bar(mx - .05, mx + .05, y0 + h + dy + .08, y0 + h + dy + .2, mz + s - .16, mz + s + .16, 'yzZ'), M.plain, { tint: '#fffaf0' }); }
    pergola(36.95, 43.3, TERRACE.z0 + .12, TERRACE.z1 - .2, y0, 3.4, true); }

  /* The workshop: an open front under a beam, and grandma's rooms over it, with her dovecote on the roof. */
  { const { x0, x1, z0, z1, h } = WORKSHOP, y1 = G + h, top = y1 + 3.5, H = { x0: x0 - .12, x1: x1 + .12, z0: z0 - .1, z1: z1 + .1, y0: y1 + .1, h: top - y1 - .1, n: 1 }, o = { washTint: WASH.white, trimTint: TRIM.blue };
    for (const [a, c, e, f] of [[x0, x1, z0, z0 + .3], [x0, x0 + .3, z0 + .3, z1], [x1 - .3, x1, z0 + .3, z1]]) b.add(white(a, c, 0, y1, e, f, 'yY'), M.wall, { tint: WASH.white, line: true });
    b.add(white(H.x0, H.x1, y1 - .34, top, H.z0, H.z1, 'Y'), M.wall, { tint: WASH.white, line: true }); terrace(b, H, top - .5, '#f6e6d6');
    face(b, H, 'S', 'wvw', o); face(b, H, 'W', '.w', o); tops.push([x0, x1, z0, z1, top]);
    b.add(rect(-14.9, -13.9, G + 1.05, G + 2.55, .03, at.window), M.pics, { at: wallOf('W', WORKSHOP).at });
    const cx = x1 - 1.5, cz = z0 + 1.6; fine.add(white(cx - .55, cx + .55, top - .5, top + .7, cz - .55, cz + .55, 'y'), M.wall, { tint: WASH.white, line: true }); fine.add(loft([[top + .7, .86], [top + 1.25, .1]], 4), M.plain, { at: pose(cx, 0, cz, Math.PI / 4), tint: TRIM.blue, line: true });
    for (const [dx, dy] of [[-.25, .1], [.25, .1], [0, -.25]]) fine.add(shape(tri => tri([cx + dx - .12, top + .15 + dy, cz + .56, 0, 0], [cx + dx + .12, top + .15 + dy, cz + .56, 0, 0], [cx + dx, top + .37 + dy, cz + .56, 0, 0]), { flat: true }), M.plain, { tint: INK, lit: false });
    casts.push({ box: [x0, x1, z0, z1], h: top - G, most: 6 }); solids.push(box(H.x0, H.x1, H.z0, H.z1, y1, top)); }

  /* The room over the lane: whoever comes down the steps sees the square through its arch. */
  { const { x0, x1, y0, y1 } = ARCH, z0 = -2.25, z1 = 2.25, H = { x0, x1, z0, z1, y0, h: y1 - y0, n: 1 }, o = { washTint: WASH.white, trimTint: TRIM.blue };
    b.add(white(x0, x1, y0, y1, z0, z1, 'zZY'), M.wall, { tint: WASH.white, line: true }); terrace(b, H, y1 - .5, '#f6e6d6');
    /* the arch: a wedge in each upper corner of the opening */
    for (const s of [-1, 1]) b.add(shape(tri => {
      const z = s * 2.25, zi = s * .9, P = (x, y, zz) => [x, y, zz, (s > 0 ? zz : -zz) / 3.2, y / 3.2];
      const A = [P(x0, y0 - 1.5, z), P(x0, y0, zi), P(x0, y0, z)], B = [P(x1, y0 - 1.5, z), P(x1, y0, zi), P(x1, y0, z)];
      if (s > 0) { tri(A[0], A[2], A[1]); tri(B[0], B[1], B[2]); tri(A[0], A[1], B[1]); tri(A[0], B[1], B[0]); } else { tri(A[0], A[1], A[2]); tri(B[0], B[2], B[1]); tri(A[0], B[1], A[1]); tri(A[0], B[0], B[1]); }
    }, { flat: true }), M.wall, { tint: WASH.white });
    for (const side of ['W', 'E']) { const w = wallOf(side, H); b.add(rect(-.5, .5, y0 + .7, y0 + 2.2, .03, at.window), M.pics, { at: w.at }); shutters(b, w, 0, y0 + .74, y0 + 2.18, .5, TRIM.blue, false); }
    solids.push(box(x0, x1, z0, z1, y0, y1, hide)); tops.push([x0, x1, z0, z1, y1]); }

  part0 = 'church';
  /* The church of the harbour: a white vault, a blue dome, and the bell tower with the clock of the village on two sides. */
  { const { x0, x1, z0, z1, y0, h } = CHURCH, top = y0 + h, H = { x0, x1, z0, z1, y0, h, n: 1 }, o = { washTint: WASH.white, trimTint: TRIM.blue, band: '#c3cfe6' }, mid = (z0 + z1) / 2, half = (z1 - z0) / 2, rise = 1.7, n = 6;
    b.add(white(x0, x1, 0, top, z0, z1, 'yY'), M.wall, { tint: WASH.white, line: true });
    const P = (x, i) => { const a = i / n * Math.PI; return [x, top + Math.sin(a) * rise, mid + Math.cos(a) * half, x / 3.2, i * .4]; };
    b.add(shape(tri => { for (let i = 0; i < n; i++) { tri(P(x0, i), P(x1, i), P(x1, i + 1)); tri(P(x0, i), P(x1, i + 1), P(x0, i + 1)); } }), M.wall, { tint: '#fff6e8', line: true });
    b.add(shape(tri => { for (let i = 0; i < n; i++) { tri([x0, top, mid, 0, 0], P(x0, i), P(x0, i + 1)); tri([x1, top, mid, 0, 0], P(x1, i + 1), P(x1, i)); } }, { flat: true }), M.wall, { tint: WASH.white });
    face(b, H, 'W', [['d', mid]], o); b.add(rect(mid - .36, mid + .36, y0 + 3, y0 + 3.7, .03, at.peep), M.pics, { at: wallOf('W', H).at });
    face(b, H, 'S', [['a', 3.5], ['a', 5]], o); face(b, H, 'N', [['a', 3.8], ['a', 6.4]], o); face(b, H, 'E', [['a', mid]], o);
    b.add(loft([[top + rise - .5, 1.5], [top + rise + .12, 1.46], [top + rise + 1, 1.12], [top + rise + 1.62, .08]], 6), M.plain, { at: pose(4.4, 0, mid), tint: '#3a6cc0', line: true });
    for (const [a, c, e, f] of [[-.04, .04, 0, .9], [-.26, .26, .5, .58]]) b.add(bar(4.4 + a, 4.4 + c, top + rise + 1.3 + e, top + rise + 1.3 + f, mid - .04, mid + .04), M.plain, { tint: '#fffaf0' });
    solids.push(box(x0, x1, z0, z1, 0, top + rise)); tops.push([x0, x1, z0, z1, top + rise]); casts.push({ box: [x0, x1, z0, z1], h: h, most: .5 });
    /* the tower */
    const { x0: a, x1: c, z0: e, z1: f, top: tt } = BELL, cx = (a + c) / 2, cz = (e + f) / 2, low = 8.3, B = { x0: a, x1: c, z0: e, z1: f, y0, h: low - y0, n: 2 };
    b.add(white(a, c, 0, low, e, f, 'yY'), M.wall, { tint: WASH.white, line: true });
    for (const y of [4.6, low]) b.add(white(a - .12, c + .12, y - .1, y + .16, e - .12, f + .12, 'y'), M.wall, { tint: '#fff6e8' });
    for (const [px, pz] of [[a + .25, e + .25], [c - .25, e + .25], [a + .25, f - .25], [c - .25, f - .25]]) b.add(white(px - .25, px + .25, low + .16, tt - .5, pz - .25, pz + .25, 'yY'), M.wall, { tint: WASH.white });
    b.add(white(a, c, tt - .5, tt, e, f), M.wall, { tint: WASH.white, line: true }); b.add(white(a - .14, c + .14, tt, tt + .18, e - .14, f + .14), M.wall, { tint: '#fff6e8', line: true });
    b.add(loft([[tt + .18, 1.05], [tt + .8, .92], [tt + 1.5, .1]], 6), M.plain, { at: pose(cx, 0, cz), tint: '#3a6cc0', line: true });
    for (const [p, q, s, t2] of [[-.04, .04, 0, .8], [-.22, .22, .45, .53]]) b.add(bar(cx + p, cx + q, tt + 1.5 + s, tt + 1.5 + t2, cz - .04, cz + .04), M.plain, { tint: '#fffaf0' });
    b.add(loft([[low + .9, .52], [low + 1.1, .4], [low + 1.9, .14]], 5), M.plain, { at: pose(cx, 0, cz), tint: '#e0a82e' }); b.add(bar(a + .3, c - .3, low + 1.9, low + 2.02, cz - .05, cz + .05), M.plain, { tint: '#6a4a3a' });
    for (const side of ['S', 'E', 'W']) { const w = wallOf(side, B), m = (w.u0 + w.u1) / 2; b.add(rect(m - .78, m + .78, 5.5, 7.06, .04, at.clock), M.pics, { at: w.at }); b.add(rect(m - .3, m + .3, 2.6, 3.2, .03, at.peep), M.pics, { at: w.at }); }
    solids.push(box(a, c, e, f, 0, tt + 1)); tops.push([a, c, e, f, tt + 1]); casts.push({ box: [a, c, e, f], h: 12, most: 9 });
    place(green.cypress(8.5), 1.5, G, -19.7, 1); place(green.cypress(7), 4.3, G, -19.5, 2); for (const [x, z] of [[1.5, -19.7], [4.3, -19.5]]) solids.push(circle(x, z, .5, G, G + 6)); }

  part0 = 'ground and garden';
  /* ---------- The ground the houses stand on, up the slope ---------- */
  const ground = (x0, x1, z0, z1, y, tint = '#e6cdc0') => b.add(stone(x0, x1, .9, y, z0, z1, 'y'), M.flag, { tint, line: true });
  ground(44.6, 58, -19, -2.25, 3.2); ground(44.6, 58, 2.25, 19, 3.2); ground(58, 68.4, -18.4, -6, 4.98); ground(58, 68.4, 6, 18.4, 4.98);
  /* The garden beside the balcony: a wall along the lane with its gate, a lemon tree, a cypress. */
  { const { x0, x1, z0, z1, y, top } = GARDEN, H = { x0, x1, z0: z1 - .35, z1, y0: y, h: top - y, n: 1 };
    b.add(stone(x0, x1, 3.2, y, z0, z1 - .35, 'yz'), M.flag, { tint: '#d8c0a2' });
    b.add(white(x0, x1, 3, top, z1 - .35, z1, 'y'), M.wall, { tint: WASH.white, line: true }); tops.push([x0, x1, z0, z1, top]); solids.push(box(x0, x1, z0, z1, 0, top));
    const w = wallOf('S', H); b.add(rect(53.4, 54.6, laneY(54) + .05, laneY(54) + 2.05, .03, at.door), M.pics, { at: w.at, tint: TRIM.sea }); b.add(rect(50.2, 53, top - 1.5, top + 1.1, .2, at.bloom), M.cut, { at: w.at });
    place(green.lemon(), 52.4, y, -5.6, 1, 1.25); place(green.cypress(7), 56.6, y, -7.6, 3); small(green.bush(1.2, '#8fb65a'), 50.8, y, -7.4); }

  /* ---------- The lane: every step has a whitewashed edge ---------- */
  for (let x = 28; x < 58; x += 1.5) { const y = laneY(x + .1); b.add(white(x - .012, x + .15, y - STEP, y + .006, -2, 2, 'XzZy'), M.wall, { tint: '#fffdf6' }); }

  part0 = 'square';
  /* ---------- The square ---------- */
  /* Its edges are pale flags, and under the plane tree lies a round of black and white pebbles. */
  const flat = (x0, x1, z0, z1, y, m, tint, uv) => b.add(shape(tri => { const q = (x, z) => [x, y, z, ...(uv ? uv(x, z) : [x / 3.2, -z / 3.2])]; tri(q(x0, z1), q(x1, z1), q(x1, z0)); tri(q(x0, z1), q(x1, z0), q(x0, z0)); }, { flat: true }), M[m], { tint });
  for (const [x0, x1, z0, z1] of [[2, 28.4, -12, -10.9], [2, 28.4, 10.9, 12], [27.2, 28.4, -10.9, -2], [27.2, 28.4, 2, 10.9]]) flat(x0, x1, z0, z1, G - .007, 'slab', '#fff6ea');
  /* A way of larger flags leads from the foot of the lane straight across to the gate of the pier: whoever comes down sees where the village goes. */
  flat(2, 28, -2, 2, G - .006, 'flag', '#fff8ee'); for (const z of [-2.32, 2]) flat(2, 28, z, z + .32, G - .0035, 'slab', '#fff6ea');
  { const R = 4.4, [u0, v0, u1, v1] = at.pebbles; for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) flat(Math.min(TREE.x, TREE.x + sx * R), Math.max(TREE.x, TREE.x + sx * R), Math.min(TREE.z, TREE.z + sz * R), Math.max(TREE.z, TREE.z + sz * R), G - .002, 'pics', '#fff6ea', (x, z) => [u0 + (u1 - u0) * Math.abs(x - TREE.x) / R, v0 + (v1 - v0) * Math.abs(z - TREE.z) / R]); }
  place(green.plane(), TREE.x, G, TREE.z, .4);
  b.add(loft([[0, 1.75], [.46, 1.75], [.46, 1.25], [.3, 1.25]], 12), M.wall, { at: pose(TREE.x, G, TREE.z), tint: WASH.white, line: true });
  solids.push(circle(TREE.x, TREE.z, .8, G, G + 4), circle(TREE.x, TREE.z, 1.75, G, G + .46, hide), circle(TREE.x, TREE.z, 5.6, G + 5.2, G + 10.5, { veil: true })); casts.push({ round: [TREE.x + 1.2, TREE.z, 4.5], h: 3.4 });
  /* The café puts its tables where the shade is. A chair is a seat of straw, a back and two sides. */
  const chair = tint => [{ s: bar(-.21, .21, .42, .47, -.21, .21, 'y'), m: 'plain', tint: '#e2bd84', line: false }, { s: bar(-.21, .21, .62, .95, .17, .21, 'xXyY'), m: 'plain', tint, line: false },
    ...[[-.21, -.21], [.17, -.21], [-.21, .17], [.17, .17]].map(([x, z]) => ({ s: bar(x, x + .04, 0, z > 0 ? .95 : .42, z, z + .04, 'yY'), m: 'plain', tint, line: false }))];
  const table = () => [{ s: loft([[.72, .46], [.77, .46]], 6), m: 'plain', tint: '#fffaf0', line: false }, { s: bar(-.04, .04, 0, .72, -.04, .04, 'yY'), m: 'plain', tint: '#4b3a4c', line: false }];
  for (const [x, z, seats] of [[10.4, 9.4, [1.2, 3.4]], [14.8, 9.8, [0, 2.4]], [16.2, 6.6, [1.6, 5]]]) {
    small(table(), x, G, z, x); solids.push(circle(x, z, .46, G, G + .76, hide));
    for (const a of seats) small(chair(TRIM.blue), x + Math.sin(a) * .82, G, z + Math.cos(a) * .82, a);
  }
  /* The well at the foot of the lane: a trough, a slab with a tap, and whoever passes leaves a jar. */
  { const { x, z } = WELL; b.add(stone(x - .9, x + .9, G - .1, G + .62, z - .4, z + .45, 'y'), M.flag, { tint: '#f1e2d6', line: true }); b.add(bar(x - .72, x + .72, G + .5, G + .56, z - .25, z + .3, 'y'), M.plain, { tint: '#6f6a9c', lit: false });
    b.add(white(x - 1, x + 1, G - .1, G + 2, z + .45, z + .8, 'y'), M.wall, { tint: WASH.white, line: true }); b.add(bar(x - 1.06, x + 1.06, G + 2, G + 2.12, z + .4, z + .86), M.plain, { tint: TRIM.blue });
    fine.add(bar(x - .04, x + .04, G + 1.02, G + 1.1, z + .2, z + .45), M.plain, { tint: '#e0a82e' }); small(green.jar(.8), x + 1.5, G, z + .5, 1); small(green.jar(.6), x - 1.45, G, z + .55, 2);
    solids.push(box(x - 1, x + 1, z - .4, z + .8, G, G + .62, hide), box(x - 1, x + 1, z + .45, z + .8, G, G + 2)); casts.push({ box: [x - 1, x + 1, z + .45, z + .8], h: 1.2 }); }

  /* A cart of fish for the plain. It stands where the road to the bridge begins, since the bridge went up: its shafts on the ground, the crates still on it. */
  { const x = 10.9, z = -9.2, m = pose(x, G, z, .5), wood = '#9a6a48', on = (sh, tint, more) => b.add(sh, M.plain, { at: m, tint, ...more });
    on(bar(-1.15, 1.15, .62, .74, -.62, .62), wood, { line: true }); for (const s of [-1, 1]) { on(placed(loft([[-.05, .56], [.05, .56]], 8), pose(-.1, .56, s * .7, 0, 1, Math.PI / 2)), '#6f4a36'); on(bar(-1.15, 1.15, .74, 1, s * .6 - .03, s * .6 + .03, 'y'), wood); on(placed(bar(0, 1.95, -.04, .04, -.04, .04), pose(1.1, .66, s * .5, 0, 1, 0, -.34)), wood); }
    on(bar(-1.02, -.96, 0, .62, -.05, .05, 'yY'), wood);
    for (const [cx, cy, cz, t] of [[-.55, .74, -.26, .1], [-.5, .74, .3, -.15], [.4, .74, -.2, .2], [.42, .74, .32, 0], [-.1, 1.24, .05, .6]]) fine.add(placed(crateOf(), pose(cx, cy, cz, t)), M.pics, { at: m });
    solids.push(turned(x, z, 2.5, 1.5, .5, G, G + 1.3, hide)); casts.push({ box: [x - 1, x + 1, z - .8, z + .8], h: .9 }); }

  part0 = 'streets';
  /* ---------- The back street and the alley to it ---------- */
  flat(6.6, 11, 12, 20, G - .011, 'cobble', '#f4e6da'); flat(2, 30, 20, 24, G - .011, 'cobble', '#f4e6da');
  for (const [x, z, what, turn = 0] of [[7.1, 13.4, 'jar'], [10.6, 16.5, 'tin'], [10.55, 17.2, 'basil'], [7, 19.2, 'bush'], [12.6, 23.6, 'basil'], [13.3, 23.65, 'tin'], [22, 20.5, 'jar'], [28.6, 18.4, 'jar'], [29.2, 19.2, 'bush'], [16.4, 20.4, 'tin'], [4, 23.6, 'basil']])
    small(what === 'jar' ? green.jar(1) : what === 'tin' ? green.tin(r() < .5 ? TRIM.blue : TRIM.sea) : what === 'basil' ? green.basil() : green.bush(1.1, '#8fb65a'), x, G, z, turn);
  /* a wall keeps the gardens behind the beach to themselves */
  b.add(stone(30, 30.4, .9, G + 1.9, 30, 50), M.flag, { tint: '#e6cdc0', line: true }); solids.push(box(30, 30.4, 30, 50, 0, G + 1.9));
  place(green.tamarisk(1.1, .4), 31.6, G, 33, 2); place(green.olive(1.1, .2), 33.4, G, 27.6, 1); place(green.cypress(7.5), 38.4, G, 27.8, 2);

  /* ---------- Up the lane: what people keep at their doors ---------- */
  for (const [x, z, what] of [[35.2, 2.05, 'tin'], [36, 2.02, 'basil'], [40.3, 2, 'jar'], [46.5, 1.98, 'basil'], [50.6, -1.98, 'tin'], [47.6, -1.98, 'basil'], [33.2, -1.98, 'tin'], [56.4, 2, 'basil'], [53.4, 2.02, 'tin']])
    small(what === 'jar' ? green.jar(.8) : what === 'tin' ? green.tin(r() < .5 ? TRIM.blue : TRIM.red) : green.basil(), x, laneY(x), z);
  { const w = wallOf('N', built.s2l); b.add(rect(w.local(42.9), w.local(40.3), laneY(42) + .3, laneY(42) + 3.1, .2, at.bloom), M.cut, { at: w.at }); }

  const groups = [], inks = [], wholes = [];
  return {
    roofAt, skin, green, fine, place, small, wallOf, at3, rect, quad, M, count, crateOf, part(name) { part0 = name; },
    points: { tree: { x: TREE.x, y: G, z: TREE.z }, clock: { x: (BELL.x0 + BELL.x1) / 2, y: G + 5.6, z: BELL.z1 + .5 }, cafe: { x: (CAFE.x0 + CAFE.x1) / 2, y: G, z: CAFE.z0 }, well: { x: WELL.x, y: G, z: WELL.z } },
    still: b,
    build() {
      for (const [name, k] of Object.entries(fines)) { const g = k.build(); g.name = `fine ${name}`; g.userData.near = AREAS[name]; groups.push(g); scene.add(g); }
      for (const [name, k] of Object.entries(lands)) { const g = k.build(); g.name = `town ${name}`; scene.add(g); wholes.push(g); for (const m of g.children) if (m.material.isShaderMaterial) { m.userData.near = AREAS[name]; inks.push(m); } }
    },
    within,
    update(who) {
      const where = within(who);
      for (const g of groups) { const [x, z, far] = g.userData.near; g.visible = !where[UNSEEN[g.name]] && Math.hypot(who.x - x, who.z - z) < far; }
      for (const g of wholes) g.visible = !where[UNSEEN[g.name]];
      for (const m of inks) { const [x, z, , far] = m.userData.near; m.visible = Math.hypot(who.x - x, who.z - z) < far; }
    }
  };
}
