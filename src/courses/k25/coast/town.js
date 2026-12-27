/* The village of the coast as one walks through it (docs/world.md; docs/rules.md, «Πότε ένας τόπος μοιάζει φτηνός»). A town one can read from the hill:
   the main street comes down from the platform to the square between two rows of houses, the square has the plane tree, the café, the workshop and the church
   with the clock, the quay runs along the water, and the road goes north to the tolls. Every house stands in a row with its front to a street, has
   two or three storeys and doors of 2.4 m. Behind the rows are walled gardens and the olive grove, and nothing else. Few colours: whitewash and its shade,
   one sand for every roof, one blue for every door and shutter, and green. room.js keeps the ground, the machines and everything that moves; this file
   builds what stands round them, and says what of it is solid and what throws a shadow.

     const town = createTown({ b, solids, casts, mat, T, game, scene, laneY, measures })     b: the still picture of room.js, for ground and walls of stone
                                                                                         measures: { LANE, TERRACE, OFFICE, WORKSHOP, CAFE, G, blocks }
       town.roofAt(x, z)       how high the top of whatever stands there is, 0 where nothing does
       town.cart(x, z, turn, load)   a hand cart that waits, its shafts on the ground. load: 'fish' or 'jars'
       town.points             { tree, clock, cafe, well } for room.points
       town.skin, town.green   the pictures and the plants, for shore.js and life.js. town.M: every material by name
       town.still              { add(shape, material, options) }: into the still picture of the village, one for all of it. Its outlines are in four parts
                               (square, slope, south, pier), each left out when the player is far away. Its materials are two on purpose
                               (whitewash and the sheet): every other one is a draw call more. Plain colours wear a white dot of the
                               sheet, and what has holes goes with the small things
       town.fine               the same for small things: drawn only while the player is near their part of the village
       town.place(parts, x, y, z, turn, size)   parts of green.js or props.js into the still picture. town.small(…): into the small things
       town.within(who)        { lane, north, aside }: all false since the streets are open from end to end. Kept for whoever asks
       town.count              triangles of each part, outlines included      town.part(name): what is added from now on counts as that
       town.build()            after everything is in: adds it all to the scene          town.update(who)   every frame
       town.watch(groups)      other still groups that are to be left out whenever their box is not in the picture
       town.sift(object, more) all that is drawn of a still thing that stands by itself: only what one can see of it (engine/sieve.js, more: its options)
     HOUSES                    every house as [x0, x1, z0, z1, top]: for whoever draws the village from afar (land/country.js)

   A house is { x0, x1, z0, z1, y0: the ground at its door, h, n: storeys, wash, trim, band, roof: 'slab' | 'terrace', f: { W: 'dw|bw' … } }.
   f tells what each wall has, storey by storey from the ground up, as one sees it from outside from left to right:
     d door   g the wide door of a store   D the front of a shop   w window, shutters open   s shutters closed   b a tall window with a balcony
     o a small window high up   l a low one, under a sign   a a church window   v bougainvillea   . bare wall
   or a list of [letter, where along the wall (x or z), storey]. */
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { dice } from '../../../engine/paint.js';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, lids, loft, placed, pose, shape, squares } from '../../../engine/shapes.js';
import { covered, sieve } from '../../../engine/sieve.js';
import { crate, join, part } from '../../../world/kit.js';
import { createGreen } from './green.js';
import { bake } from './look.js';
import { TRIM, WASH, createSkin } from './skin.js';
import { createWalls } from './walls.js';

const STEP = .2, INK = '#2a1420', RIM = .014;   /* RIM: so far outside its walls begins the black edge of a house with a painted band. Else the band covers it for whoever looks along the wall */
const hex = v => '#' + v.map(x => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join(''), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const mix = (a, b, k) => { const p = rgb(a), q = rgb(b); return hex(p.map((v, i) => v + (q[i] - v) * k)); };

/* ---------- The plan ---------- */
/* [name, x0, x1, z0, z1, ground at its door, height, what it is like]. lane: its doors stand on the steps of the main street, and a balcony hangs where nobody has it
   right over his head, since the steps rise and the storeys do not. Houses in a row have one front:
   where one goes over into the next there is no edge, neither a black one nor a step in the shade (faces). */
const BAND = '#c3cfe6', ROOF = '#f0dcc2';
const PLAN = [
  /* the main street: the north row, whose fronts are in the shade */
  ['n1', 28.4, 34.5, -12.2, -3, 1, 9.8, { n: 3, band: BAND, lane: true, f: { W: 'wdw|wbw|w.w', S: [['w', 33], ['w', 33, 1], ['b', 29.95, 1], ['w', 33, 2]] }, tops: [['chimney', 32.4, -10]] }],
  ['n3', 43.5, 50.5, -11, -3, 3.4, 6.2, { n: 2, lane: true, f: { S: 'wdw|wbw' }, tops: [['chimney', 48.6, -9]] }],
  ['n4', 50.5, 58, -11, -3, 4.4, 6, { n: 2, lane: true, f: { S: 'wd.|w.w', E: '..|w.' }, roof: 'terrace', tops: [['tank', 52, -9.4], ['pots', 56.4, -10.3], ['rug', 53.6, 55.8, -7.6, -6.2, '#d9694a'], ['rug', 53.6, 55.8, -5.7, -4.3, '#fff3e6']] }],
  /* and the south row, which the low sun reaches */
  ['s1', 28.4, 36.4, 3, 12.2, 1, 9.8, { n: 3, band: BAND, lane: true, f: { W: 'wdw|wbw|w.w', N: [['w', 34.4], ['b', 30.4, 1], ['w', 34.4, 1], ['w', 34.4, 2]] }, tops: [['chimney', 34, 10]] }],
  ['s2', 36.4, 44, 3, 10.5, 2.4, 6.8, { n: 2, lane: true, f: { N: 'wdw|wbw' } }],
  ['s3', 44, 51, 3, 10.5, 3.4, 6.6, { n: 2, lane: true, f: { N: 'dw.|wbw' }, tops: [['chimney', 49, 8.6]] }],
  ['s4', 51, 58, 3, 10.5, 4.4, 6.4, { n: 2, lane: true, f: { N: 'wd.|w.w', E: '..|.w' }, roof: 'terrace', tops: [['hut', 52.3, 9.1], ['pots', 56.6, 9.8], ['rug', 54.4, 56.9, 5, 7.4, '#f0c869']] }],
  /* beside the platform at its top */
  ['bn', 58.5, 68, -16, -6, 5, 3.9, { n: 1, f: { S: [['w', 60], ['w', 63.6], ['d', 66.3]], W: '.w.' }, roof: 'terrace', tops: [['pergola', 59.2, 64, -12, -6.8], ['bloom', 'E', -7.8, 2.6, 1.5], ['bloom', 'E', -12.4, 3.2, 1.7], ['pots', 66.8, -14.9]] }],
  ['bs', 58.5, 68, 6, 16, 5, 6.8, { n: 2, f: { N: 'wdw.|wbww', W: '.w.|w.w' }, roof: 'terrace', tops: [['hut', 60, 14.2], ['parasol', 64.2, 9.6], ['pots', 66.7, 14.8], ['rug', 59.8, 62.2, 7.4, 8.9, '#5f8fc8'], ['bloom', 'E', 13.2, 2.4, 2.2]] }],
  /* the square: beside the workshop on its north side, and the three houses of its south side, the café in the middle */
  ['nn', 23.65, 30, -18.5, -12.2, 1, 7, { n: 2, f: { S: [['d', 25], ['w', 27.1], ['b', 25, 1], ['w', 27.1, 1]], N: 'w.|.w' }, tops: [['chimney', 26.6, -16.6]] }],
  ['captain', 2.5, 11, 12.2, 20, 1, 9.8, { n: 3, band: BAND, f: { W: 'wdw|wbw|w.w', N: 'w.w|wbw|w.w', S: '.w.|w.w|.w.' } }],
  ['cafe', 11, 19, 12.2, 18.5, 1, 7.2, { n: 2, f: { N: 'wDw|wbw' }, tops: [['chimney', 17.6, 17.2]] }],
  ['s5', 19, 30, 12.2, 20, 1, 6.6, { n: 2, f: { N: 'wdw.|wbw.', S: 'w..w|.ww.' } }]
];
const CHURCH = { x0: 2.5, x1: 8.1, z0: -18.4, z1: -13, y0: 1, h: 5 }, BELL = { x0: 5.9, x1: 8.1, z0: -13, z1: -10.8, top: 11.4 };
const TREE = { x: 12.6, z: 4.8 }, WELL = { x: 8.4, z: 3.5 };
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
/** Upright faces for an outline: ['N' 'S' 'E' 'W', where (z or x), from, to, y0, y1]. Where one house goes over into the next there is none, or its edge would show
    through on the wall of the other, in dots. ['lid', y, x0, x1, z0, z1]: without it the far edge of a roof that one looks down on is one. */
const faces = list => shape(tri => { for (const [side, c, a, b, y0, y1] of list) { if (side === 'lid') { const P = (x, z) => [x, c, z, 0, 0]; tri(P(a, y1), P(b, y1), P(b, y0)); tri(P(a, y1), P(b, y0), P(a, y0)); continue; } const q = side === 'N' ? [[b, c], [a, c]] : side === 'S' ? [[a, c], [b, c]] : side === 'E' ? [[c, b], [c, a]] : [[c, a], [c, b]], P = (i, y) => [q[i][0], y, q[i][1], 0, 0]; tri(P(0, y0), P(1, y0), P(1, y1)); tri(P(0, y0), P(1, y1), P(0, y1)); } }, { flat: true });

export async function createTown({ rest, b: land, solids, casts, mat, T, game, scene, laneY, measures }) {
  /* How many triangles each part of the village costs, outlines included: town.count, for whoever has to make room. */
  const count = {}; let part0 = 'houses';
  const tally = (s, o, near = '') => { count[part0 + near] = (count[part0 + near] ?? 0) + s.pos.length / 9 * (o?.line ? 2 : 1); };
  const skin = await createSkin(rest), { at } = skin, M = { ...mat, ...skin.mat, soft: { name: 'soft' } }, green = createGreen(at), hide = { cam: false }, r = dice(57), { LANE, TERRACE, OFFICE, WORKSHOP, CAFE, G, blocks = [] } = measures;

  /* ---------- Small things: one picture for each part of the village, shown while the player is near it ---------- */
  /* The village has four parts: [its middle x, z, how near the player has to be for its small things, and for the black outlines of the rest]. From far away a line is thinner than a dot, and a third of all the triangles. */
  const AREAS = { square: [10, -6, 40, 48], slope: [47, 0, 46, 56], south: [16, 26, 34, 44], pier: [-36, 0, 56, 56] }, fines = {}, lands = {};
  /* The main street is open from the platform to the square, and the square to the quay: nothing is hidden behind anything for long. */
  const NOWHERE = { lane: false, north: false, aside: false }, within = () => NOWHERE, UNSEEN = {};
  const areaOf = (x, z) => x < -11 ? 'pier' : x > 30.5 ? 'slope' : z > 19.5 ? 'south' : 'square';
  const centre = s => { let x = 0, z = 0; for (let i = 0; i < s.pos.length; i += 3) { x += s.pos[i]; z += s.pos[i + 2]; } return [x * 3 / s.pos.length, z * 3 / s.pos.length]; };
  /* What has only a colour wears the white dot of the sheet, and so needs no draw call of its own: on a computer without a graphics card a draw
     call costs more than a few hundred triangles do. */
  const WHITE = [(at.white[0] + at.white[2]) / 2, (at.white[1] + at.white[3]) / 2], dotted = s => ({ ...s, uv: s.uv.map((_, i) => WHITE[i % 2]) });
  /* And what has holes (leaves, rails, nets, bougainvillea) always goes with the small things: so the still picture is two draw calls,
     whitewash and the sheet, and the outlines. M.soft: a plain colour that goes away right before the lens like the leaves and rails beside it: the pot, the
     floor of a balcony, a post. It is drawn together with those. */
  const into = (set, near) => { const k = { add(sh, material, { at: m, ...o } = {}) {
    let s = m ? placed(sh, m) : sh; if (material === M.plain || material === M.soft) { s = dotted(s); material = material === M.soft ? M.cut : M.pics; } const to = material === M.cut ? fines : set, area = areaOf(...centre(s)); tally(s, o, to === fines ? ' (near)' : near);
    /* the still picture is one for all parts, engine/sieve.js draws of it what one sees. Only its edges are kept apart: they go with the distance */
    if (to === fines) (fines[area] ??= batch(bake, { whole: true })).add(s, material, o); else { if (material) picture.add(s, material, { ...o, line: false }); if (o.line) (lands[area] ??= batch(bake, { whole: true })).add(s, null, { line: true }); }
    return k;
  } }; return k; }, picture = batch(bake, { whole: true });
  const b = into(lands, ''), fine = into(fines, ' (near)');
  const place = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1, to = b) => { const m = pose(x, y, z, turn, size); for (const p of parts) to.add(p.s, M[p.m], { at: m, tint: p.tint, line: p.line, back: p.back }); };
  const small = (parts, x, y, z, turn, size) => place(parts, x, y, z, turn, size, fine);

  const tops = [];   /* [x0, x1, z0, z1, top] of everything that has a roof */
  const roofAt = (x, z) => Math.max(0, ...tops.filter(t => x > t[0] && x < t[1] && z > t[2] && z < t[3]).map(t => t[4]));
  /** A crate of fish, .8 × .5 × .56, as it is stamped at the pier. */
  const crateOf = (depth = .28) => crate(-.4, .4, 0, .5, -depth, depth, { all: at.crate, y: null });

  /* ---------- What a wall can have ---------- */
  function shutters(k, w, u, y0, y1, half, trim, shut, low) {
    const uv = at.shutter, a = .1 + r() * .5, c = Math.cos(a) * half, s = Math.sin(a) * half;
    if (shut) { k.add(rect(u - half, u, y0, y1, .05, uv), M.pics, { at: w.at, tint: trim }); k.add(rect(u, u + half, y0, y1, .05, uv), M.pics, { at: w.at, tint: trim }); return; }
    k.add(quad([u - half - c, y0, .04 + s], [u - half, y0, .04], [u - half, y1, .04], [u - half - c, y1, .04 + s], uv), M.pics, { at: w.at, tint: trim });
    k.add(quad([u + half, y0, .04], [u + half + c, y0, .04 + s], [u + half + c, y1, .04 + s], [u + half, y1, .04], uv), M.pics, { at: w.at, tint: trim });
    /* Down at the street one looks along the wall, and there the nearer one shows its back. It begins at the wall, so there is no direction in which the two are a line of dashes. */
    if (low) for (const q of [[[u - half, y0, 0], [u - half - c, y0, .04 + s], [u - half - c, y1, .04 + s], [u - half, y1, 0]], [[u + half + c, y0, .04 + s], [u + half, y0, 0], [u + half, y1, 0], [u + half + c, y1, .04 + s]]]) fine.add(quad(...q, uv), M.pics, { at: w.at, tint: mix(trim, INK, .3) });
  }
  function balcony(w, u, y, trim, wide = 1.25, deep = 1) {
    fine.add(bar(u - wide, u + wide, y - .16, y, 0, deep, 'z'), M.soft, { at: w.at, tint: WASH.white });
    const iron = mix(trim, '#3a3346', .55), side = part(at.rail, 0, 0, deep / (wide * 2), 1);
    fine.add(rect(u - wide, u + wide, y, y + 1, deep - .04, at.rail), M.cut, { at: w.at, tint: iron });
    fine.add(quad([u - wide + .04, y, 0], [u - wide + .04, y, deep], [u - wide + .04, y + 1, deep], [u - wide + .04, y + 1, 0], side), M.cut, { at: w.at, tint: iron });
    fine.add(quad([u + wide - .04, y, deep], [u + wide - .04, y, 0], [u + wide - .04, y + 1, 0], [u + wide - .04, y + 1, deep], side), M.cut, { at: w.at, tint: iron });
    if (r() < .5) small(r() < .5 ? green.basil() : green.pot('green'), ...at3(w, u + (r() < .5 ? -1 : 1) * (wide - .3), y, deep - .28));
    /* the lens does not stand in it: behind its rails one sees nothing of the street */
    const [ax, , az] = at3(w, u - wide, y, 0), [cx, , cz] = at3(w, u + wide, y, deep); solids.push(box(Math.min(ax, cx), Math.max(ax, cx), Math.min(az, cz), Math.max(az, cz), y - .16, y + 1, { veil: true }));
  }
  /** A point of a wall in the world, for things that are put there: [x, y, z]. */
  const at3 = (w, u, y, d) => { const [x, z] = w.spot(u, d); return [x, y, z]; };
  /** One thing in a wall. y: the floor of its storey. */
  function opening(k, w, c, u, y, o, low) {
    const trim = o.trimTint, A = (s, m, more) => k.add(s, m, { at: w.at, ...more });
    /** The step before a door, half as wide as `half`. One stands on it. */
    const step = (half, deep) => { const [ax, az] = w.spot(u - half, 0), [bx, bz] = w.spot(u + half, deep); fine.add(bar(u - half, u + half, y - .5, y + .1, 0, deep, 'zy'), M.plain, { at: w.at, tint: '#eadccd' }); solids.push(box(Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz), y - .5, y + .1, hide)); };
    if (c === 'd') {
      A(rect(u - .66, u + .66, y + .1, y + 2.5, .03, at.door), M.pics, { tint: trim });
      if (o.band) A(rect(u - .84, u + .84, y, y + 2.68, .021), M.plain, { tint: o.band });
      if (!o.far) step(.9, .42);
    } else if (c === 'g') A(rect(u - 1.1, u + 1.1, y, y + 2.5, .03, at.gate), M.pics, { tint: trim });
    else if (c === 'D') { A(rect(u - 1.6, u + 1.6, y + .1, y + 2.6, .03, at.shop), M.pics); step(1.8, .5); }
    else if (o.far && (c === 'w' || c === 's')) { if (c === 's' || r() < .4) A(rect(u - .5, u + .5, y + 1.06, y + 2.6, .05, at.shutter), M.pics, { tint: trim }); else A(rect(u - .5, u + .5, y + 1, y + 2.62, .03, at.window), M.pics); }
    else if (c === 'w' || c === 's') { const shut = c === 's' || r() < .2; if (!shut) A(rect(u - .5, u + .5, y + 1, y + 2.62, .03, at.window), M.pics); shutters(k, w, u, y + 1.06, y + 2.6, .5, trim, shut, low); if (!shut && !o.far && r() < .16) small(green.basil(), ...at3(w, u + .1, y + 1.06, .1), 0, .7); }
    else if (c === 'b') { A(rect(u - .5, u + .5, y + .04, y + 2.34, .03, at.tall), M.pics); shutters(k, w, u, y + .08, y + 2.3, .5, trim, false); balcony(w, u, y, trim); }
    else if (c === 'l') { A(rect(u - .5, u + .5, y + 1, y + 2.15, .03, at.window), M.pics); shutters(k, w, u, y + 1.06, y + 2.13, .5, trim, false, low); }
    else if (c === 'o') A(rect(u - .3, u + .3, y + 1.9, y + 2.5, .03, at.peep), M.pics);
    else if (c === 'a') A(rect(u - .44, u + .44, y + 1.3, y + 3.1, .03, at.arch), M.pics);
    else if (c === 'v') A(rect(u - 1.7, u + 1.7, y + .5, y + 3.3, .16, at.bloom), M.cut);
  }
  /** All of a wall: rows of openings, the painted band at its foot, the shade under its eave. */
  function face(k, H, side, rows, o) {
    const w = wallOf(side, H), sh = H.h / H.n, foot = u => o.lane && 'NS'.includes(side) ? laneY(w.world(u)) : H.y0, top = H.y0 + H.h;
    const list = Array.isArray(rows) ? rows.map(([c, v, i = 0]) => [c, w.local(v), i]) : rows.split('|').flatMap((row, i) => [...row].map((c, j, all) => [c, w.u0 + (j + .5) * (w.u1 - w.u0) / all.length, i]));
    for (const [c, u, i] of list) if (c !== '.') opening(k, w, c, u, i ? H.y0 + i * sh : foot(u), o, !i);
    if (o.band) k.add(quad([w.u0, foot(w.u0) - .4, .012], [w.u1, foot(w.u1) - .4, .012], [w.u1, foot(w.u1) + .95, .012], [w.u0, foot(w.u0) + .95, .012]), M.plain, { at: w.at, tint: o.band });
    return w;
  }

  /* ---------- Roofs ---------- */
  /** A flat roof with a low wall round it, to walk on. */
  function terrace(k, { x0, x1, z0, z1 }, y, tint, t = .24, up = .5) {
    k.add(shape(tri => {
      const o = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]], i = [[x0 + t, z1 - t], [x1 - t, z1 - t], [x1 - t, z0 + t], [x0 + t, z0 + t]], q = (p, h) => [p[0], h, p[1], p[0] / 3.2, -p[1] / 3.2];
      for (let n = 0; n < 4; n++) { const m = (n + 1) % 4; tri(q(o[n], y + up), q(o[m], y + up), q(i[m], y + up)); tri(q(o[n], y + up), q(i[m], y + up), q(i[n], y + up)); tri(q(i[m], y), q(i[n], y), q(i[n], y + up)); tri(q(i[m], y), q(i[n], y + up), q(i[m], y + up)); }
    }, { flat: true }), M.wall, { tint: mix(tint, WASH.white, .72) });
    /* the floor is warm and the wall round it white: so a roof seen from the hill is a place and no lid */
    k.add(rect(0, 1, 0, 1, 0), M.wall, { at: new THREE.Matrix4().set(x1 - x0 - 2 * t, 0, 0, x0 + t, 0, 0, 1, y, 0, -(z1 - z0 - 2 * t), 0, z1 - t, 0, 0, 0, 1), tint: mix(tint, '#cf9870', .42) });
  }
  /** Posts, laths and a vine over them. */
  function pergola(x0, x1, z0, z1, y, tall = 2.3, walked = false) {
    const wood = TRIM.wood, long = x1 - x0 > z1 - z0;
    for (const [x, z] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1]]) { fine.add(bar(x - .07, x + .07, y, y + tall, z - .07, z + .07, 'yY'), M.soft, { tint: '#fffaf0' }); if (walked) solids.push(circle(x, z, .1, y, y + tall, hide)); }
    for (const s of [0, 1]) fine.add(long ? bar(x0 - .3, x1 + .3, y + tall, y + tall + .12, (s ? z1 : z0) - .06, (s ? z1 : z0) + .06) : bar((s ? x1 : x0) - .06, (s ? x1 : x0) + .06, y + tall, y + tall + .12, z0 - .3, z1 + .3), M.plain, { tint: wood });
    const n = Math.max(1, Math.round((long ? x1 - x0 : z1 - z0) / 2.4));
    /* the leaves on top are one closed sheet: holes in it would cost a test for every dot, and from below the fringe hides its edge */
    const c = [[x0 - .2, y + tall + .16, z1 + .2], [x1 + .2, y + tall + .16, z1 + .2], [x1 + .2, y + tall + .16, z0 - .2], [x0 - .2, y + tall + .16, z0 - .2]];
    b.add(quad(c[3], c[2], c[1], c[0], at.leaves), M.pics, { tint: '#6f9a4c', lit: false });
    /* from above it is heaps of leaves with an edge that nobody has cut, and no green cloth */
    { const nx = Math.max(2, Math.round((x1 - x0) / 1.25)), nz = Math.max(2, Math.round((z1 - z0) / 1.25)), v = (i, j) => { const k = Math.sin(i * 12.9 + j * 78.2 + x0) * 43758.5, h = k - Math.floor(k), rim = !i || !j || i === nx || j === nz; return [x0 - .2 + (x1 - x0 + .4) * i / nx + (rim ? (i ? i === nx ? 1 : 0 : -1) * h * .4 : (h - .5) * .5), y + tall + (rim ? -.05 : .16 + h * .55), z1 + .2 - (z1 - z0 + .4) * j / nz - (rim ? (j ? j === nz ? 1 : 0 : -1) * h * .4 : (h - .5) * .5)]; }, [a, e, f, g] = at.leaves;
      for (const odd of [0, 1]) b.add(shape(tri => { for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { if ((i * 2 + j) % 3 % 2 !== odd) continue; const q = [v(i, j), v(i + 1, j), v(i + 1, j + 1), v(i, j + 1)].map((p, n) => [...p, n === 1 || n === 2 ? f : a, n > 1 ? g : e]); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); } }, { flat: true }), M.pics, { tint: odd ? '#a3c26a' : '#84a854' }); }
    if (walked) solids.push(box(x0 - .2, x1 + .2, z0 - .2, z1 + .2, y + tall - .06, y + tall + .3, { veil: true }));   /* the lens stays under them with him */
    for (let i = 0; i < n; i++) {
      const k0 = i / n, k1 = (i + 1) / n;
      for (const s of [0, 1]) fine.add(long ? quad([x0 + (x1 - x0) * k0, y + tall - .75, s ? z1 : z0], [x0 + (x1 - x0) * k1, y + tall - .75, s ? z1 : z0], [x0 + (x1 - x0) * k1, y + tall + .15, s ? z1 : z0], [x0 + (x1 - x0) * k0, y + tall + .15, s ? z1 : z0], at.vine)
        : quad([s ? x1 : x0, y + tall - .75, z0 + (z1 - z0) * k0], [s ? x1 : x0, y + tall - .75, z0 + (z1 - z0) * k1], [s ? x1 : x0, y + tall + .15, z0 + (z1 - z0) * k1], [s ? x1 : x0, y + tall + .15, z0 + (z1 - z0) * k0], at.vine), M.cut);
    }
  }
  const chimney = (x, z, y) => { fine.add(bar(x - .28, x + .28, y, y + .95, z - .28, z + .28, 'yY'), M.plain, { tint: WASH.white }); fine.add(bar(x - .36, x + .36, y + .95, y + 1.1, z - .36, z + .36, 'y'), M.plain, { tint: '#d98a5c' }); };

  /* A chair is a seat of straw, a back and two sides. */
  const chair = tint => [{ s: bar(-.22, .22, .42, .47, -.22, .22, 'y'), m: 'plain', tint: '#e2bd84', line: false }, { s: bar(-.17, .17, .62, .95, .17, .21, 'xXyY'), m: 'plain', tint, line: false },
    ...[[-.21, -.21], [.17, -.21], [-.21, .17], [.17, .17]].map(([x, z]) => ({ s: bar(x, x + .04, 0, z > 0 ? .95 : .42, z, z + .04, 'yY'), m: 'plain', tint, line: false }))];
  const table = () => [{ s: loft([[.72, .46], [.77, .46]], 6), m: 'plain', tint: '#fffaf0', line: false }, { s: bar(-.04, .04, 0, .72, -.04, .04, 'yY'), m: 'plain', tint: '#4b3a4c', line: false }];
  /** What stands on a roof that somebody uses: [kind, …]. y: its floor. */
  const roofThing = (kind, p, y, H) => {
    const plain = (s, tint, more) => fine.add(s, M.plain, { tint, ...more });
    if (kind === 'hut') { const [x, z] = p; b.add(white(x - .95, x + .95, y, y + 2.1, z - .95, z + .95, 'y'), M.wall, { tint: WASH.white, line: true }); fine.add(rect(-.42, .42, 0, 1.85, 0, at.door), M.pics, { at: pose(x + .97, y, z, Math.PI / 2), tint: TRIM.blue }); fine.add(rect(-.42, .42, 0, 1.85, 0, at.door), M.pics, { at: pose(x, y, z - .97, Math.PI), tint: TRIM.blue }); }   /* the end of the stairs */
    else if (kind === 'tank') { const [x, z] = p; fine.add(loft([[.35, .62], [1.5, .62], [1.62, .5]], 7), M.plain, { at: pose(x, y, z), tint: '#dfe8f4', line: true }); for (const [a, c] of [[-.4, -.4], [.4, -.4], [-.4, .4], [.4, .4]]) plain(bar(x + a - .05, x + a + .05, y, y + .4, z + c - .05, z + c + .05, 'yY'), '#57506a'); }
    else if (kind === 'rug') { const [a, c, e, f, tint] = p; fine.add(shape(tri => { const q = (u, v) => [u, y + .03, v, 0, 0]; tri(q(a, f), q(c, f), q(c, e)); tri(q(a, f), q(c, e), q(a, e)); }, { flat: true }), M.plain, { tint }); for (let i = 1; i < 4; i++) { const u = a + (c - a) * i / 4; fine.add(shape(tri => { const q = (u, v) => [u, y + .04, v, 0, 0]; tri(q(u - .12, f), q(u + .12, f), q(u + .12, e)); tri(q(u - .12, f), q(u + .12, e), q(u - .12, e)); }, { flat: true }), M.plain, { tint: mix(tint, i % 2 ? '#fff8ee' : '#7a3a4a', .45) }); } }
    else if (kind === 'parasol') { const [x, z] = p; plain(bar(x - .04, x + .04, y, y + 2.2, z - .04, z + .04, 'yY'), '#6a4a3a'); for (let i = 0; i < 8; i++) { const v = (k, r, h) => [x + Math.sin(k / 8 * Math.PI * 2) * r, y + h, z + Math.cos(k / 8 * Math.PI * 2) * r, 0, 0]; for (const s of [1, -1]) fine.add(shape(tri => { const q = [v(i, 1.45, 1.95), v(i + 1, 1.45, 1.95), v(0, 0, 2.5)]; tri(...(s > 0 ? q : q.reverse())); }, { flat: true }), M.plain, { tint: i % 2 ? '#fffaf0' : TRIM.blue }); }
      small(table(), x + .1, y, z - .1); for (const a of [.6, 3.6]) small(chair('#fffaf0'), x + Math.sin(a) * .85, y, z + Math.cos(a) * .85, a); }
    else if (kind === 'bloom') { const [side, u, w, h] = p, c = side === 'E' ? H.x1 : H.x0; place(green.bloom(w, h, u, true), c, y + .62, u, side === 'E' ? Math.PI / 2 : -Math.PI / 2); }
  };

  /* ---------- A house ---------- */
  const { RAISED, footOf, shaded, walls } = createWalls({ LANE, laneY, houses: [...PLAN.map(([, x0, x1, z0, z1, y0, h]) => [x0, x1, z0, z1, y0 + h]), [OFFICE.x0, OFFICE.x1, OFFICE.z0, OFFICE.z1, OFFICE.y1]] });
  function house(name, x0, x1, z0, z1, y0, h, o = {}) {
    const H = { x0, x1, z0, z1, y0, h, n: o.n ?? Math.max(1, Math.round(h / 3.3)) }, top = y0 + h, roof = o.roof ?? 'slab', washTint = WASH[o.wash ?? 'white'], trimTint = TRIM[o.trim ?? 'blue'], q = { ...o, washTint, trimTint };
    const line = !o.far, e = o.band ? RIM : 0, z0e = H.z0 - e, z1e = H.z1 + e;
    const base = o.lane ? G - .1 : y0 - .6, over = top + (roof === 'terrace' ? .5 : 0);
    b.add(walls(H, base, over), M.wall, { tint: washTint, lit: shaded(base, over) });
    if (line) b.add(faces([['N', z0e, x0 - e, x1 + e, footOf('N', H.z0, x0, x1, base), over], ['S', z1e, x0 - e, x1 + e, footOf('S', H.z1, x0, x1, base), over], ...roof === 'terrace' ? [['lid', over, x0 - e, x1 + e, z0e, z1e]] : [], ...['W', 'E'].flatMap(side => {
      const wall = side === 'W' ? x0 : x1, x = side === 'W' ? x0 - e : x1 + e, by = PLAN.find(p => p[side === 'W' ? 2 : 1] === wall && p[3] < z1 && p[4] > z0), low = footOf(side, wall, H.z0, H.z1, base); if (!by) return [[side, x, z0e, z1e, low, over]];
      return [[z0e, by[3], low], [by[3] > H.z0 ? by[3] : z0e, by[4] < H.z1 ? by[4] : z1e, by[5] + by[6] + .2], [by[4], z1e, low]].filter(([a, c, y]) => c - a > .2 && over - y > .1).map(([a, c, y]) => [side, x, a, c, y, over]);
    })]), null, { line });
    let high = top + .2;
    /* the shade under the eave goes out to its edge and a hair further: an open eave is a black crack from below, and from afar a row of dots */
    if (roof === 'slab' && line) for (const side of 'NSEW') { const w = wallOf(side, H); b.add(quad([w.u0 - .012, top - .3, .012], [w.u1 + .012, top - .3, .012], [w.u1 + .146, top - .012, .146], [w.u0 - .146, top - .012, .146]), M.plain, { at: w.at, tint: mix(washTint, '#9a8fd0', .3) }); }
    if (roof === 'slab') b.add(white(x0 - .14, x1 + .14, top - .02, top + .2, H.z0 - .14, H.z1 + .14, 'y'), M.wall, { tint: ROOF, line });
    else { terrace(b, H, top, ROOF); high = top + .5; }
    q.roof = roof; for (const side in o.f ?? {}) face(b, H, side, o.f[side], q);
    for (const [kind, ...p] of o.tops ?? []) { if (kind === 'chimney') chimney(p[0], p[1], top + (roof === 'slab' ? .2 : 0)); else if (kind === 'pergola') pergola(p[0], p[1], p[2], p[3], top); else if (kind === 'jar') small(green.jar(.9), p[0], top, p[1], p[0]); else if (kind === 'pots') { small(green.pot(), p[0], top + (roof === 'slab' ? .2 : 0), p[1]); small(green.basil(), p[0] + .6, top + (roof === 'slab' ? .2 : 0), p[1] + .1); small(green.tin(), p[0] - .5, top + (roof === 'slab' ? .2 : 0), p[1] - .1); } else roofThing(kind, p, top, H); }
    /* whoever walks along a wall does not walk through its open shutters */
    const off = side => o.f?.[side] ? .16 : 0;
    solids.push(box(x0 - off('W'), x1 + off('E'), z0 - off('N'), z1 + off('S'), 0, roof === 'terrace' ? top + .5 : top)); tops.push([x0, x1, z0, z1, high]);
    if (y0 < 1.5 && !o.far) casts.push({ box: [x0, x1, z0, z1], h: h, most: z1 < -12 && x1 < 13 + .375 * (z1 + 16) ? .5 : 12 });
    return H;
  }
  /* ---------- The houses ---------- */
  const built = {};
  for (const [name, x0, x1, z0, z1, y0, h, o] of PLAN) { built[name] = house(name, x0, x1, z0, z1, y0, h, o); await rest(); }

  part0 = 'office, workshop, arch';
  /* The telegraph office: one tall storey on its terrace, and on its roof the mast where all the wires of the village meet. */
  { const { x0, x1, z0, z1 } = OFFICE, y0 = TERRACE.y, h = OFFICE.y1 - y0, H = { x0, x1, z0, z1, y0, h, n: 1 }, o = { washTint: WASH.white, trimTint: TRIM.blue, band: '#c3cfe6' };
    b.add(white(x0, x1, 0, y0 + h + .5, z0, z1, 'yY'), M.wall, { tint: WASH.white }); b.add(white(x0, x1, 0, y0 + h + .5, z0, z1, 'y'), null, { line: true }); terrace(b, H, y0 + h, '#f6e6d6');
    face(b, H, 'S', [['d', 36.3], ['l', 41]], o); face(b, H, 'N', 'w.w', o); tops.push([x0, x1, z0, z1, y0 + h + .5]);
    const mx = 39, mz = (z0 + z1) / 2, up = 2; fine.add(bar(mx - .07, mx + .07, y0 + h, y0 + h + 3.4 + up, mz - .07, mz + .07, 'y'), M.plain, { tint: '#6a4a3a' });
    for (const dy of [2.4 + up, 2.9 + up, 3.3 + up]) { fine.add(bar(mx - .05, mx + .05, y0 + h + dy, y0 + h + dy + .08, mz - .8, mz + .8, 'zZ'), M.plain, { tint: '#6a4a3a' }); for (const s of [-.6, .6]) fine.add(bar(mx - .05, mx + .05, y0 + h + dy + .08, y0 + h + dy + .2, mz + s - .16, mz + s + .16, 'yzZ'), M.plain, { tint: '#fffaf0' }); }
    pergola(36.95, 43.3, TERRACE.z0 + .12, TERRACE.z1 - .2, y0, 3.4, true); }

  /* The workshop: an open front under a beam, and grandma's rooms over it, with her dovecote on the roof. */
  /* From outside it is one wall from the ground to the roof, and only the beam over the front stands out: an edge a finger deep, seen from the road, is a line of dots. */
  { const { x0, x1, z0, z1, h } = WORKSHOP, y1 = G + h, top = y1 + 3.5, H = { x0, x1, z0, z1: z1 + .1, y0: y1 + .1, h: top - y1 - .1, n: 1 }, o = { washTint: WASH.white, trimTint: TRIM.blue }, beam = y1 - .34;
    b.add(join(white(x0, x1, 0, beam, z0, z1, 'yYZ'), white(x0, x0 + .3, 0, beam, z0, z1, 'xXyYz'), white(x1 - .3, x1, 0, beam, z0, z1, 'xXyYz')), M.wall, { tint: WASH.white, line: true }); for (const [a, c, e, f, skip] of [[x0 + .3, x1 - .3, z0, z0 + .3, 'xXyYz'], [x0, x0 + .3, z0 + .3, z1, 'xyYzZ'], [x1 - .3, x1, z0 + .3, z1, 'XyYzZ']]) b.add(white(a, c, 0, y1, e, f, skip), M.wall, { tint: WASH.white });
    b.add(white(H.x0, H.x1, beam, top, H.z0, H.z1, 'Y'), M.wall, { tint: WASH.white }); b.add(white(H.x0, H.x1, beam, top, H.z0, H.z1), null, { line: true }); terrace(b, H, top - .5, ROOF);
    face(b, H, 'S', 'wbw', o); face(b, H, 'W', '.w', o); tops.push([x0, x1, z0, z1, top]);
    b.add(rect(-14.9, -13.9, G + 1.05, G + 2.55, .03, at.window), M.pics, { at: wallOf('W', WORKSHOP).at });
    const cx = x1 - 1.5, cz = z0 + 1.6; fine.add(bar(cx - .55, cx + .55, top - .5, top + .7, cz - .55, cz + .55, 'y'), M.plain, { tint: WASH.white }); fine.add(loft([[top + .7, .86], [top + 1.25, .1]], 4), M.plain, { at: pose(cx, 0, cz, Math.PI / 4), tint: TRIM.blue });
    for (const [dx, dy] of [[-.25, .1], [.25, .1], [0, -.25]]) fine.add(shape(tri => tri([cx + dx - .12, top + .15 + dy, cz + .56, 0, 0], [cx + dx + .12, top + .15 + dy, cz + .56, 0, 0], [cx + dx, top + .37 + dy, cz + .56, 0, 0]), { flat: true }), M.plain, { tint: INK, lit: false });
    casts.push({ box: [x0, x1, z0, z1], h: top - G, most: 6 }); solids.push(box(H.x0, H.x1, H.z0, H.z1, y1, top)); }


  part0 = 'church';
  /* The church of the harbour: a white vault, a blue dome, and the bell tower with the clock of the village on two sides. */
  { const { x0, x1, z0, z1, y0, h } = CHURCH, top = y0 + h, H = { x0, x1, z0, z1, y0, h, n: 1 }, o = { washTint: WASH.white, trimTint: TRIM.blue, band: '#c3cfe6' }, mid = (z0 + z1) / 2, half = (z1 - z0) / 2, rise = 1.7, n = 6;
    b.add(white(x0, x1, 0, top, z0, z1, 'yY'), M.wall, { tint: WASH.white }); b.add(faces([['N', z0 - RIM, x0 - RIM, x1 + RIM, 0, top], ['W', x0 - RIM, z0 - RIM, z1 + RIM, 0, top], ['E', x1 + RIM, z0 - RIM, z1 + RIM, 0, top], ['S', z1 + RIM, x0 - RIM, BELL.x0, 0, top]]), null, { line: true });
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
    b.add(white(a, c, 0, low, e, f, 'yY'), M.wall, { tint: WASH.white }); b.add(faces([['S', f, a, c, 0, low], ['E', c, e, f, 0, low], ['W', a, e, f, 0, low], ['N', e, a, c, top, low]]), null, { line: true });
    for (const y of [4.6, low]) b.add(white(a - .12, c + .12, y - .1, y + .16, e - .12, f + .12, 'y'), M.wall, { tint: '#fff6e8' });
    for (const [px, pz] of [[a + .25, e + .25], [c - .25, e + .25], [a + .25, f - .25], [c - .25, f - .25]]) b.add(white(px - .25, px + .25, low + .16, tt - .5, pz - .25, pz + .25, 'yY'), M.wall, { tint: WASH.white });
    b.add(white(a, c, tt - .5, tt, e, f), M.wall, { tint: WASH.white, line: true }); b.add(white(a - .14, c + .14, tt, tt + .18, e - .14, f + .14), M.wall, { tint: '#fff6e8', line: true });
    b.add(loft([[tt + .18, 1.05], [tt + .8, .92], [tt + 1.5, .1]], 6), M.plain, { at: pose(cx, 0, cz), tint: '#3a6cc0', line: true });
    for (const [p, q, s, t2] of [[-.04, .04, 0, .8], [-.22, .22, .45, .53]]) b.add(bar(cx + p, cx + q, tt + 1.5 + s, tt + 1.5 + t2, cz - .04, cz + .04), M.plain, { tint: '#fffaf0' });
    b.add(loft([[low + .9, .52], [low + 1.1, .4], [low + 1.9, .14]], 5), M.plain, { at: pose(cx, 0, cz), tint: '#e0a82e' }); b.add(bar(a + .3, c - .3, low + 1.9, low + 2.02, cz - .05, cz + .05), M.plain, { tint: '#6a4a3a' });
    for (const side of ['S', 'E', 'W']) { const w = wallOf(side, B), m = (w.u0 + w.u1) / 2; b.add(rect(m - .78, m + .78, 5.5, 7.06, .04, at.clock), M.pics, { at: w.at }); b.add(rect(m - .3, m + .3, 2.6, 3.2, .03, at.peep), M.pics, { at: w.at }); }
    solids.push(box(a, c, e, f, 0, tt + 1)); tops.push([a, c, e, f, tt + 1]); casts.push({ box: [a, c, e, f], h: 12, most: 9 });
  }

  part0 = 'ground and garden';
  /* ---------- The ground the houses stand on, up the slope ---------- */
  /* and nothing of it is painted that lies under a house */
  const housed = lids(PLAN.map(([, x0, x1, z0, z1]) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]])), ground = (x0, x1, z0, z1, y, tint = '#e6cdc0') => {
    /* its side to the east is the foot of the next terrace, or of the hill */
    land.add(stone(x0, x1, .9, y, z0, z1, 'y'), null, { line: true }); land.add(stone(x0, x1, .9, y, z0 === 6 ? 6.025 : z0, z1 === -6 ? -6.025 : z1, 'yYX'), M.flag, { tint });
    land.add(shape(tri => { for (const q of squares([[x0, z1], [x1, z1], [x1, z0], [x0, z0]], { hid: housed, step: 2 })) for (let i = 1; i + 1 < q.length; i++) tri(...[q[0], q[i], q[i + 1]].map(([x, z]) => [x, y, z, (x - x0) / 1.6, (z1 - z) / 1.6])); }, { flat: true }), M.flag, { tint });
  };
  /* It begins a finger inside the walls that stand on it: two surfaces in one plane fight, and the whole street sees it. */
  await rest();
  for (const g of RAISED) ground(...g);
  /* On the terraces behind the rows: a cypress and an olive. */
  place(green.cypress(7), 55.4, 3.2, -15.6, 3); place(green.olive(1.1, .2), 48.5, 3.2, 15, 2);

  /* ---------- The lane: every step has a whitewashed edge ---------- */
  for (let x = 28; x < 58.1; x += 1.5) { const y = laneY(x + .1); b.add(white(x - .012, x + .15, y - STEP, y + .006, LANE.z0, LANE.z1, 'XzZy'), M.wall, { tint: '#fffdf6' }); }

  part0 = 'square';
  /* ---------- The square ---------- */
  /* Its edges are pale flags, and under the plane tree lies a round of black and white pebbles. */
  const flat = (x0, x1, z0, z1, y, m, tint, uv) => (m === 'pics' ? b : land).add(shape(tri => { const q = (x, z) => [x, y, z, ...(uv ? uv(x, z) : [x / 3.2, -z / 3.2])]; tri(q(x0, z1), q(x1, z1), q(x1, z0)); tri(q(x0, z1), q(x1, z0), q(x0, z0)); }, { flat: true }), M[m], { tint });
  for (const [x0, x1, z0, z1] of [[2, 28.4, -12, -10.9], [2, 28.4, 10.9, 12], [27.2, 28.4, -10.9, LANE.z0], [27.2, 28.4, LANE.z1, 10.9]]) flat(x0, x1, z0, z1, G - .007, 'flag', '#fffdf6');
  /* A way of larger flags leads from the foot of the lane straight across to the gate of the pier: whoever comes down sees where the village goes. */
  flat(2, 28, -2, 2, G - .006, 'flag', '#fff8ee'); for (const z of [-2.32, 2]) flat(2, 28, z, z + .32, G - .0035, 'plain', '#f3e6d6');
  { const R = 2.45, [u0, v0, u1, v1] = at.pebbles;   /* a ring of them round the bench of the tree, and clear of the way of flags */ for (const [sx, sz] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) flat(Math.min(TREE.x, TREE.x + sx * R), Math.max(TREE.x, TREE.x + sx * R), Math.min(TREE.z, TREE.z + sz * R), Math.max(TREE.z, TREE.z + sz * R), G - .002, 'pics', '#fff6ea', (x, z) => [u0 + (u1 - u0) * Math.abs(x - TREE.x) / R, v0 + (v1 - v0) * Math.abs(z - TREE.z) / R]); }
  await rest();
  place(green.plane(), TREE.x, G, TREE.z, .4);
  b.add(loft([[0, 1.75], [.46, 1.75], [.46, 1.25], [.3, 1.25]], 12), M.wall, { at: pose(TREE.x, G, TREE.z), tint: WASH.white, line: true });
  solids.push(circle(TREE.x, TREE.z, .8, G, G + 4), circle(TREE.x, TREE.z, 1.75, G, G + .46, hide), circle(TREE.x, TREE.z, 5.6, G + 5.2, G + 10.5, { veil: true })); casts.push({ round: [TREE.x + 1, TREE.z, 6], h: 6 });   /* its shade is the one large shadow of the square: half of it lies in it, and the café */
  /* The café puts its tables where the shade is. */
  for (const [x, z, seats] of [[10.4, 9.4, [1.2, 3.4]], [14.8, 9.8, [0, 2.4]], [16.2, 6.6, [1.6, 5]]]) {
    small(table(), x, G, z, x); solids.push(circle(x, z, .46, G, G + .76, hide));
    for (const a of seats) { const cx = x + Math.sin(a) * .82, cz = z + Math.cos(a) * .82; small(chair(TRIM.blue), cx, G, cz, a); solids.push(circle(cx, cz, .25, G, G + .95, hide)); }
  }
  /* The well at the foot of the lane: a trough, a slab with a tap, and whoever passes leaves a jar. */
  { const { x, z } = WELL; land.add(stone(x - .9, x + .9, G - .1, G + .62, z - .4, z + .45, 'yY'), M.flag, { tint: '#f1e2d6', line: true }); b.add(bar(x - .72, x + .72, G + .6, G + .62, z - .25, z + .3, 'xXyzZ'), M.plain, { tint: '#6f6a9c', lit: false });
    /* A rim round the water. A lid on the trough hid the water altogether. */
    for (const [a, c, e, f] of [[-.9, .9, -.4, -.25], [-.9, .9, .3, .45], [-.9, -.72, -.25, .3], [.72, .9, -.25, .3]]) land.add(stone(x + a, x + c, G + .6, G + .62, z + e, z + f, 'xXyzZ'), M.flag, { tint: '#f1e2d6' });
    b.add(white(x - 1, x + 1, G - .1, G + 2, z + .45, z + .8, 'y'), M.wall, { tint: WASH.white, line: true }); b.add(bar(x - 1.06, x + 1.06, G + 2, G + 2.12, z + .4, z + .86), M.plain, { tint: TRIM.blue });
    fine.add(bar(x - .04, x + .04, G + 1.02, G + 1.1, z + .2, z + .45), M.plain, { tint: '#e0a82e' }); for (const [dx, dz, size, turn] of [[1.5, .5, .8, 1], [-1.45, .55, .6, 2]]) { small(green.jar(size), x + dx, G, z + dz, turn); solids.push(circle(x + dx, z + dz, .42 * size, G, G + 1.17 * size, hide)); }
    solids.push(box(x - 1, x + 1, z - .4, z + .8, G, G + .62, hide), box(x - 1, x + 1, z + .45, z + .8, G, G + 2)); casts.push({ box: [x - 1, x + 1, z + .45, z + .8], h: 1.2 }); }

  /* A cart of fish for the plain. It stands where the road to the bridge begins, since the bridge went up: its shafts on the ground, the crates still on it. */
  const cart = (x, z, turn, load) => { const m = pose(x, G, z, turn), wood = '#9a6a48', on = (sh, tint, more) => b.add(sh, M.plain, { at: m, tint, ...more });
    on(bar(-1.15, 1.15, .62, .74, -.62, .62), wood, { line: true }); for (const s of [-1, 1]) { on(placed(loft([[-.05, .58], [.05, .58]], 12), pose(-.1, .58, s * .7, 0, 1, Math.PI / 2)), '#a87850');
      /* a wheel is a rim, dark between its spokes, and an iron nave */
      const face = s * .756, out = (p, q, r) => s > 0 ? [p, q, r] : [r, q, p], at2 = (a, r, z = face) => [-.1 + Math.sin(a) * r, .58 + Math.cos(a) * r, z, 0, 0];
      on(shape(tri => { for (let i = 0; i < 12; i++) tri(...out([-.1, .58, face, 0, 0], at2((i + 1) / 12 * Math.PI * 2, .47), at2(i / 12 * Math.PI * 2, .47))); }, { flat: true }), '#4a3340');
      on(shape(tri => { for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2, u = Math.cos(a) * .035, w = Math.sin(a) * .035, z = face + s * .008, q = (d, m) => [-.1 + Math.sin(a) * d + u * m, .58 + Math.cos(a) * d - w * m, z, 0, 0]; tri(...out(q(.05, 1), q(.5, 1), q(.5, -1))); tri(...out(q(.05, 1), q(.5, -1), q(.05, -1))); } }, { flat: true }), '#b98d68');
      on(bar(-.18, -.02, .5, .66, s > 0 ? face : face - .07, s > 0 ? face + .07 : face), '#57506a'); on(bar(-1.15, 1.15, .74, 1, s * .6 - .03, s * .6 + .03, 'y'), wood); on(placed(bar(0, 1.95, -.04, .04, -.04, .04), pose(1.1, .66, s * .5, 0, 1, 0, -.34)), wood); }
    on(bar(-1.02, -.96, 0, .62, -.05, .05, 'yY'), wood);
    const at = (u, v) => [x + Math.cos(turn) * u + Math.sin(turn) * v, z - Math.sin(turn) * u + Math.cos(turn) * v];
    if (load === 'fish') for (const [cx, cy, cz, t] of [[-.55, .74, -.26, .1], [-.5, .74, .3, -.15], [.4, .74, -.2, .2], [.42, .74, .32, 0], [-.1, 1.24, .05, .6]]) {
      fine.add(placed(crateOf(.22), pose(cx, cy, cz, t)), M.pics, { at: m });
      if (cy > 1) solids.push(turned(...at(cx, cz), .8, .44, turn + t, G + cy, G + cy + .5, hide));
    } else for (const [cx, cz, size] of [[-.7, -.24, .8], [-.62, .32, .7], [.05, .06, .9], [.7, -.26, .7], [.74, .3, .8]]) {
      for (const p of green.jar(size)) fine.add(placed(p.s, pose(cx, .72, cz, cx * 9)), M[p.m], { at: m, tint: p.tint, line: p.line });
      solids.push(circle(...at(cx, cz), .42 * size, G + .72, G + .72 + 1.17 * size, hide));
    }
    solids.push(turned(x, z, 2.3, 1.5, turn, G, G + (load === 'fish' ? 1.24 : 1), hide)); for (const s of [-1, 1]) for (const [along, high] of [[1.6, .66], [2.5, .34]]) solids.push(turned(...at(along, s * .5), .9, .1, turn, G, G + high, hide)); casts.push({ box: [x - 1, x + 1, z - .8, z + .8], h: .9 }); };
  await rest();
  cart(10.9, -9.2, .5, 'fish');

  part0 = 'streets';
  /* ---------- The gardens behind the south row ---------- */
  place(green.olive(1.1, .2), 15, G, 24.6, 1); place(green.lemon(), 23.5, G, 25.4, 2, 1.2); place(green.cypress(7.5), 8, G, 25.5, 2); place(green.olive(1.2, -.2), 38, G, 24, 3); place(green.tamarisk(1.1, .4), 34.5, G, 38, 2);

  /* Each part is asked before every picture whether its box is in it at all: the ball three.js asks about is so large for a whole quarter of the
     village that it is nearly always seen. And of what is, only the bundles of triangles that one can see are drawn: not what is beside the picture, not what turns its
     back, and not what stands behind the houses (engine/sieve.js). */
  let near = null;
  const groups = [], inks = [], wholes = [], others = [], eye = new THREE.Vector3(), before = scene.onBeforeRender, { eye: lens } = scene.userData;   /* lens: land/country.js looks with it before this does */
  const frustum = new THREE.Frustum(), view = new THREE.Matrix4(), seen = g => frustum.intersectsBox(g.userData.box);
  /* What hides what is behind it: the houses as they stand in PLAN, solid from the ground to the roof. Not the bell tower, one looks through under its bells */
  scene.userData.blocks = [...PLAN.map(([, x0, x1, z0, z1, y0, h]) => [x0, x1, z0, z1, y0 + h]), [CHURCH.x0, CHURCH.x1, CHURCH.z0, CHURCH.z1, CHURCH.y0 + CHURCH.h], [BELL.x0, BELL.x1, BELL.z0, BELL.z1, 8.3], [OFFICE.x0, OFFICE.x1, OFFICE.z0, OFFICE.z1, OFFICE.y1], [58, 68, -18.4, 18.4, 4.96],
    ...blocks];   /* and what the hill hides (hill.js) */
  const cut = (o, more) => { o.userData.sift = sieve(o, { cell: 5, large: 3, rim: o.material.side === THREE.BackSide ? .01 : 0, ...more }); }, alone = [];
  const sifted = g => { g.traverse(o => { if (o.isMesh && (o.geometry.index?.count ?? 0) > 60) cut(o); }); return g; };
  /* And all that is by itself, people and levers and notes: who is behind a house is not drawn. (The far country asks for its own things.) Only for this one picture: the hero goes on into other places */
  const away = [], ask = o => { for (const c of o.children) if (c.visible && c.name !== 'country') { if (c.geometry && c.frustumCulled && !c.isInstancedMesh && !c.userData.sift && c.layers.mask === 1 && covered(lens, c)) { c.layers.mask = 0; away.push(c); } if (c.children.length) ask(c); } };
  const after = scene.onAfterRender; scene.onAfterRender = function (...a) { after?.apply(this, a); for (const o of away.splice(0)) o.layers.mask = 1; };
  scene.onBeforeRender = function (r, s, camera, ...more) {
    before?.call(this, r, s, camera, ...more);
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    eye.setFromMatrixPosition(camera.matrixWorld);
    for (const g of groups) g.visible = g.userData.on && seen(g);
    for (const g of wholes) g.visible = g.userData.on && seen(g);
    for (const g of others) g.visible = seen(g);
    /* The nearest is drawn first: then a dot that lies behind a wall is not painted at all. On a weak computer that is worth more than anything one could leave out.
       (renderOrder of a group counts before that of what is in it. 0 is everybody who moves, and the far country, which wipes the depth after itself.) */
    const all = near ??= [...groups, ...wholes, ...others]; if (all.length !== groups.length + wholes.length + others.length) near = null;
    for (const g of all) g.userData.away = g.visible ? g.userData.box.distanceToPoint(eye) : 1e9; all.sort((a, b) => a.userData.away - b.userData.away); all.forEach((g, i) => { g.renderOrder = i + 1; });
    for (const g of all) if (g.visible) for (const m of g.children) if (m.visible) m.userData.sift?.(lens);
    for (const m of alone) if (m.visible && m.parent.visible) m.userData.sift(lens);
    ask(scene);
  };
  return {
    roofAt, skin, green, fine, place, small, cart, wallOf, at3, rect, quad, M, count, crateOf, part(name) { part0 = name; },
    points: { tree: { x: TREE.x, y: G, z: TREE.z }, clock: { x: (BELL.x0 + BELL.x1) / 2, y: G + 5.6, z: BELL.z1 + .5 }, cafe: { x: (CAFE.x0 + CAFE.x1) / 2, y: G, z: CAFE.z0 }, well: { x: WELL.x, y: G, z: WELL.z } },
    still: b,
    async build() {
      const boxed = g => { g.userData.box = new THREE.Box3().setFromObject(sifted(g)); g.userData.on = true; scene.add(g); return g; };
      for (const [name, k] of Object.entries(fines)) { const g = k.build(); g.name = `fine ${name}`; g.userData.near = AREAS[name]; groups.push(boxed(g)); await rest(); }
      { const g = picture.build(); g.name = 'town'; wholes.push(boxed(g)); await rest(); }
      for (const [name, k] of Object.entries(lands)) { const g = k.build(); g.name = `town ${name} edges`; wholes.push(boxed(g)); await rest(); for (const m of g.children) { m.userData.near = AREAS[name]; inks.push(m); } }
    },
    /** Other still things of the place that should be asked the same question: the parts of the picture of room.js. */
    watch(list) { for (const g of list) { g.userData.box = new THREE.Box3().setFromObject(sifted(g)); others.push(g); } },
    sift(object, more) { object.traverse(o => { if (o.geometry) { cut(o, more); alone.push(o); } }); return object; },
    within,
    update(who) {
      const where = within(who);
      for (const g of groups) { const [x, z, far] = g.userData.near; g.userData.on = !where[UNSEEN[g.name]] && Math.hypot(who.x - x, who.z - z) < far * detail.reach; }
      for (const g of wholes) g.userData.on = !where[UNSEEN[g.name]];
      for (const m of inks) { const [x, z, , far] = m.userData.near; m.visible = Math.hypot(who.x - x, who.z - z) < far * detail.reach; }
    }
  };
}
