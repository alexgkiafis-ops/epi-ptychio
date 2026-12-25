/* The land of the mountain (docs/places/mountain.md, 3 and 4, and above them the contract of 25/12/2026): a quarry cut in three steps into violet rock, and a ravine through its
   floor that the bay came into. The platform where the train of the plain stands, the road with the narrow rails of the wagonette, the ravine, the first cliff with the lift of the
   two shafts and the stairs beside it, the first terrace, the great lift in its pit, the second stairs over two benches of rock, the ground on the second cliff where the cable car
   starts, and the upper station on the rim of the plateau. Ground with true heights, what is solid, and everything that stands still. Both lifts are stuck for good: towers of
   iron, a car between two storeys, doors shut. The way is on foot: road, bridge, stairs, terrace, stairs.
   Four pieces are made by other hands and hang in here (see «The pieces of the place» below): bridge.js (the bridge, its crane, the ground of Δέσπω), yard.js (the yard of the
   station, the pile, the wagonette), deck.js (the deck of the cable car, its rope and cabins), life.js (who works here). How it looks: look.js. The things themselves: props.js.
   Sky, sun and all that is far: createCountry (land/country.js).
   x east, z south, y up. Quarry y 0 (the platform .5), the water of the ravine y −4, terrace y 9, the level of the cable car y 24 (its bare ground 23.85), plateau y 46.
   The sun is low in the west: what looks west is lit, what looks east is violet, and every shadow lies to the east.

     const room = createRoom(game)        index.js: { scene: room.scene, world: room.world, lightAt: room.lightAt, spawn: room.spawn, … }
       room.scene  room.world { solids, surface, floor }  room.lightAt(x, z)  room.far (what createCountry gave: far.point(id), far.sun(k), far.show(id, yes))
       room.update(dt, time, who)         every frame: the water, the flags, the birds, the train, the books that glint, and the pieces
       room.spawn  { x, y, z, yaw, look, pitch }   points.arrive: on the platform, looking west
       room.exits  { plain: { x, z, w, d }, plateau: { x, z, w, d } }   beside the train, and the west door of the hall of the upper station. index.js says where to

   MEASURES   RAVINE { x0 10, x1 29, water −4, gap [−1.7, 1.7] }  TRACK { z 0, half .45, top .07, from 57, to −1.8 }: the two rails of the wagonette lie at z ±half, their top at y `top`,
              from the yard to our edge and from the far edge to the foot of the cliff. Between the edges they are the bridge's.  TRAIN { x 70: its middle, rail .36: the top of its rails }
              SHAFTS  LIFT  STAIRS (x 8 → −6, z 9 to 13)  STAIRS2 (three flights in the same line, up to x −30.4, −41.2 and −52)  BENCHES (look.js)  DECK (where shadows lie at y 24)  CABLE
   WHERE THINGS ARE   room.points, each { x, y, z } and yaw where somebody who stands there looks. y: the ground there, or the thing itself if hands go there
       arrive                                on the platform, beside the gap in the side of the open coach
       lift  stairsFoot  stairsTop           before the two doors at the foot of the cliff · (8.9, 11) and (−7.2, 11)
       bigLift                               before the door of the great lift, on the terrace
       stairs2Foot  stairs2Top               (−21.7, 11) on the terrace and (−53.3, 11) up at the cable car
       landing  landing2                     on the floor of each bench, at its edge, looking east over the quarry: y 14 and y 19
       granny { stairs, terrace }
       bookStack  bookGrammars  bookWhich    where each book lies
       upper  west                           the upper station: where the cabin lands, and the first step beyond the hall
       tower plateau peak plain coast lighthouse sun      far away, at their true place
       The pieces add theirs (granny, despo … two deep).
     room.lanterns   [{ x, y, z }…] nine along the way. They burn always
     room.train      the train of the plain (plain/train.js), in the metres of this place:
                     spot(car, x, y, z) → { x, y, z } of a point of a wagon (0 engine, 1 coach, 2 open coach, 3 goods: x along it from its middle, y over the rail, z out of its middle, + south)
                     seat(i) → { x, y, z, yaw, look } on the bench of the open coach, 0 the player, 1 beside him     door() → { x, y, z, yaw } on the platform, where he gets off and on
                     flap() 1: the flap of the wagon of goods is open (it is, to the south)     doors(open)  whistle()  people(n)     cars: its four groups     driver: the actor in the engine

   WHAT ONE CAN DO   each returns room
       room.book(id, there)             'stack' on the bench at the west end of the platform, 'grammars' on a block beside the road where the ground of Δέσπω begins, 'which' on the bench
                                        of the deck (points.bookWhich of deck.js, or left of its points.bench): false when it has been taken
       room.lights(on)                  the lamps on the towers of the lifts, on the upper wheel and under the roof of the platform
   WHAT STOPS THE FEET WITH A NAME   barrier 'ravine': the two ends of the road at the ravine, as long as room.bridge.under(x) knows no stone there (bridge.js; without it they stay shut).
       barrier 'lift': the doors of the lifts, for ever. barrier 'wall': the stacks of blocks north and south of the yard of the station, as its own wall (yard.js): one gets out of the
       station only through the yard. Whoever gets into the ravine all the same is set back on the nearer bank.
   Nothing here plays a sound or remembers anything.

   NOT AS docs/places/mountain.md HAS IT, because the map of the country (land/country.js) and the feet say otherwise
       The track of the plain comes in along z 0, so the train stands there and the platform is north of it: x 60 to 84, z −7 to −1.45, half a metre high.
       The first cliff is at x −5 and the two shafts are in it (x −5 to −2). The second cliff is at x −52, and the great lift stands in a pit of the terrace
       before it (x −52 to −47). The stairs are 4 m wide (z 9 to 13). The rim of the plateau is at x −107: the cabin lands in a notch there, before a forecourt
       (x −116 to −107) and the hall (x −124 to −116). The Tower is seen from the platform, over the plateau, as the map has it. */
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { SHAPES, createCountry } from '../land/country.js';
import { createGlow, createLook as plainLook } from '../plain/look.js';
import { createTrain } from '../plain/train.js';
import { createBridge } from './bridge.js';
import { createDeck } from './deck.js';
import { createLife } from './life.js';
import { BENCHES, C, bake, createLook, createShade, force, levelAt, shaded, split } from './look.js';
import { createProps } from './props.js';
import { createYard } from './yard.js';

const TAU = Math.PI * 2, Y1 = 9, Y2 = 24, Y3 = 46, SEA = -4, N = -34, S = 30, E = 100, CLIFF1 = -5, CLIFF2 = -52, RIM = -107, WEST = -130;
/* ---------- The measures (the contract of 25/12/2026, and docs/places/mountain.md, 3) ---------- */
export const RAVINE = { x0: 10, x1: 29, water: SEA, gap: [-1.7, 1.7] };
export const TRAIN = { x: 70, rail: .36 };
export const TRACK = { z: 0, half: .45, top: .07, from: 57, to: -1.8 };
export const SHAFTS = { x0: -5, x1: -2, left: 1.9, right: -1.9, stuck: -1.25, held: 4.1, roof: 16 };
export const LIFT = { x0: -52, x1: -48.5, pit: [-52, -47, -3, 3], low: 1.5, held: 15.2, roof: 36 };
export const STAIRS = { x0: -6, x1: 8, z0: 9, z1: 13, n: 45, rise: .2 };
/** The second stairs: three flights of n steps, each up to the face of a bench (tops: the x of the three faces), in one line with the first. */
export const STAIRS2 = { z0: 9, z1: 13, n: 25, tops: [-30.4, -41.2, -52] };
export const DECK = { x0: -76, x1: -52, z0: -11, z1: 18, y: Y2 };
export const CABLE = { a: [-77, Y2], b: [-108.6, Y3], hang: 6.6 };

/** A rectangle [x0, x1, z0, z1] without the rectangles in it, as rectangles. */
function cut(outer, holes) {
  const xs = [...new Set([outer[0], outer[1], ...holes.flatMap(h => [h[0], h[1]])])].filter(x => x >= outer[0] && x <= outer[1]).sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], c = xs[i + 1], m = (a + c) / 2; let z = outer[2];
    for (const h of holes.filter(h => h[0] < m && h[1] > m).sort((p, q) => p[2] - q[2])) { if (h[2] > z) out.push([a, c, z, h[2]]); z = Math.max(z, h[3]); }
    if (z < outer[3]) out.push([a, c, z, outer[3]]);
  }
  return out;
}
const flatTop = ([x0, x1, z0, z1], y, size = 4) => shape(tri => { const v = (x, z) => [x, y, z, x / size, -z / size]; tri(v(x0, z1), v(x1, z1), v(x1, z0)); tri(v(x0, z1), v(x1, z0), v(x0, z0)); }, { flat: true });

export function createRoom(game) {
  const scene = new THREE.Scene(), { mat, T } = createLook(), M = createProps(), solids = [], hide = { cam: false };
  const far = createCountry('k25/mountain', { scene, lit: () => game.shared?.lit });
  const world = { solids, floor: -30, surface: floor => floor?.surface ?? 'stone' };
  /* Every shadow that lies on the ground is one picture, drawn while the land is built and laid over it at the end. */
  const shade = createShade({ area: [WEST, E + 6, N, S], px: 4 });

  /* What stands still is one picture for each third of the land, so that whatever is behind one's back is not drawn. Small things are pictures of
     their own, which are not drawn from the other end of the quarry (update). Thin things (poles, lamps, rails) do not stop the camera, and go away
     in squares where they would stand right before the lens. Each shape is cut along the edge of the shadow of the cliffs: light: 'sun' or 'shade' if it is known. */
  const lands = {}, landOf = x => x > 28 ? 'east' : x < -50 ? 'west' : 'mid';
  const pileOf = (s, kind) => { let x0 = Infinity, x1 = -Infinity; for (let i = 0; i < s.pos.length; i += 3) { x0 = Math.min(x0, s.pos[i]); x1 = Math.max(x1, s.pos[i]); } return lands[`${landOf((x0 + x1) / 2)} ${kind}`] ??= batch(bake); };
  const lay = (k, s, material, light, o) => {
    if (light) { force(light === 'shade'); k.add(s, material, o); }
    else { const [dark, sun] = split(s); if (dark.pos.length) { force(true); k.add(dark, material, o); } if (sun.pos.length) { force(false); k.add(sun, material, o); } }
    force(null);
  };
  const b = {
    add(sh, material, { at: m, light, small, ...o } = {}) { const s = m ? placed(sh, m) : sh; if (s.pos.length) lay(pileOf(s, small ? 'small' : 'big'), s, material, light, o); return b; },
    build() { const g = new THREE.Group(), parts = {}; for (const [name, k] of Object.entries(lands)) { const part = k.build(); part.name = name; parts[name] = part; g.add(part); } g.matrixAutoUpdate = false; return { g, parts }; }
  };
  const put = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1, more) => { const m = pose(x, y, z, turn, size); for (const p of parts) b.add(p.s, mat[p.m], { at: m, tint: p.tint, line: p.line, ...more }); };
  const thinly = (parts, x, y, z, turn = 0) => { const m = pose(x, y, z, turn); for (const p of parts) { const s = placed(p.s, m); lay(pileOf(s, 'thin'), s, mat[p.m === 'sheet' ? 'thinSheet' : 'thin'], null, { tint: p.tint, line: p.line, lit: p.lit }); } };
  /** A thing that moves: a group of its own. It has the light of the spot where it is made. */
  const thing = (parts, x = 0, y = 0, z = 0, turn = 0, parent = scene, lit = null) => { const k = batch(bake), g = new THREE.Group(); force(lit ?? shaded(x, y + 1)); for (const p of parts) k.add(p.s, mat[p.m], { tint: p.tint, line: p.line }); force(null); g.add(k.build()); g.position.set(x, y, z); g.rotation.y = turn; parent.add(g); return g; };
  /** Flat ground of one height, solid down to the bottom of everything. Its shadows are those of the picture. */
  const level = (rects, y, m = 'floor', tint) => { for (const r of rects) { b.add(flatTop(r, y), mat[m], { tint, light: 'sun' }); solids.push(box(r[0], r[1], r[2], r[3], -30, y)); } };
  /** A wall that looks one way: 'E' 'W' at x = at from z a to c, 'S' 'N' at z = at from x a to c. Its picture lies at the same height on every wall,
      so the beds of the rock run level through the whole quarry. sawn: where the saw went. rock: what nobody cut. */
  const face = (dir, a, c, at, y0, y1, tint = '#ffffff', m = 'sawn', more) => {
    if (y1 - y0 < .02 || Math.abs(c - a) < .02) return;
    b.add(shape(tri => { const ew = dir === 'E' || dir === 'W', v = (s, y) => ew ? [at, y, s, s / 8, y / 8] : [s, y, at, s / 8, y / 8], [p, q] = dir === 'W' || dir === 'S' ? [a, c] : [c, a]; tri(v(p, y0), v(q, y0), v(q, y1)); tri(v(p, y0), v(q, y1), v(p, y1)); }, { flat: true }), mat[m], { tint, ...more });
  };
  /** A cliff as the saw left it: cut stone, and on top of it the skin of the mountain that nobody touched. */
  const cliff = (dir, a, c, at, y0, y1, skin = 1.7) => { face(dir, a, c, at, y0, y1 - skin); face(dir, a, c, at, y1 - skin, y1, '#ffffff', 'rock'); };
  /** A hole in the ground: its walls from low to top, and its floor. open: the sides that have no wall. */
  const hole = ([x0, x1, z0, z1], top, low, open = '') => {
    const o = { light: 'shade' };
    if (!open.includes('W')) face('E', z0, z1, x0, low, top, '#d8cce6', 'sawn', o); if (!open.includes('E')) face('W', z0, z1, x1, low, top, '#d8cce6', 'sawn', o); if (!open.includes('N')) face('S', x0, x1, z0, low, top, '#d8cce6', 'sawn', o); if (!open.includes('S')) face('N', x0, x1, z1, low, top, '#d8cce6', 'sawn', o);
    b.add(flatTop([x0, x1, z0, z1], low), mat.floor, { tint: '#c9b8dc', light: 'shade' }); solids.push(box(x0, x1, z0, z1, -30, low));
  };
  /** A block of rock that stands on the land: its sides, a top where dust lies, solid, with its shadow. sides: which of them are seen. */
  const mass = (x0, x1, z0, z1, y0, y1, { m = 'rock', tint = '#ffffff', sides = 'EWSN', top = '#fff4ea', solid = true, cast = true } = {}) => {
    if (sides.includes('E')) face('E', z0, z1, x1, y0, y1, tint, m); if (sides.includes('W')) face('W', z0, z1, x0, y0, y1, tint, m); if (sides.includes('S')) face('S', x0, x1, z1, y0, y1, tint, m); if (sides.includes('N')) face('N', x0, x1, z0, y0, y1, tint, m);
    b.add(flatTop([x0, x1, z0, z1], y1), mat.floor, { tint: top }); if (solid) solids.push(box(x0, x1, z0, z1, y0, y1)); if (cast) shade.box(x0, x1, z0, z1, y0, y1);
  };
  /** Paving that lies on the ground, swept: for a machine, a yard, a road. Half-metre slabs, with a kerb of darker stone round it. */
  const paved = (r, y, m = 'pale', tint = '#ffffff') => { b.add(flatTop(r, y + .012, m === 'cut' ? 2 : 3.2), mat[m], { tint, light: 'sun' }); b.add(flatTop([r[0] - .16, r[1] + .16, r[2] - .16, r[3] + .16], y + .006, 2), mat.cut, { tint: '#c9a9b6', light: 'sun' }); };
  /** A rail on posts from one point to another, that nobody climbs over. */
  const fence = (x0, z0, x1, z1, y, tall = 1.05) => { const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); thinly(M.railing(l, tall), (x0 + x1) / 2, y, (z0 + z1) / 2, a); solids.push(turned((x0 + x1) / 2, (z0 + z1) / 2, l, .12, a, y, y + tall, hide)); shade.beam([x0, y + tall, z0], [x1, y + tall, z1], .1); };
  /** A low wall of great rough blocks along an edge where nobody should fall: what a quarry has plenty of. */
  const parapet = (x0, z0, x1, z1, y, tall = 1, wide = .8) => {
    const ew = Math.abs(x1 - x0) > Math.abs(z1 - z0), l = ew ? x1 - x0 : z1 - z0, n = Math.max(1, Math.round(Math.abs(l) / 6.4));
    for (let i = 0; i < n; i++) { const a = (ew ? x0 : z0) + l * i / n, c = (ew ? x0 : z0) + l * (i + 1) / n - Math.sign(l) * .12, h = tall * (.8 + .5 * ((i * 7) % 5) / 5), k = wide * (.85 + .3 * ((i * 3) % 4) / 4), r = ew ? [Math.min(a, c), Math.max(a, c), z0 - k / 2, z0 + k / 2] : [x0 - k / 2, x0 + k / 2, Math.min(a, c), Math.max(a, c)]; b.add(block(r[0], r[1], y, y + h, r[2], r[3], { size: 2, skip: 'y' }), mat.block, { tint: i % 3 ? '#ffffff' : '#f6dfd2' }); }
    const r = ew ? [Math.min(x0, x1), Math.max(x0, x1), z0 - wide / 2, z0 + wide / 2] : [x0 - wide / 2, x0 + wide / 2, Math.min(z0, z1), Math.max(z0, z1)]; solids.push(box(...r, y, y + 1.3, hide)); shade.box(...r, y, y + tall);
  };

  /** Cut blocks set end to end along an edge, from (x0, z0) to (x1, z1), along x or along z: low enough to look over, too high to step on. */
  const blocks = (x0, z0, x1, z1, y = 0, seed = 1) => {
    const ew = z0 === z1, from = ew ? Math.min(x0, x1) : Math.min(z0, z1), to = ew ? Math.max(x0, x1) : Math.max(z0, z1), at = ew ? z0 : x0;
    for (let s = from, i = seed; s < to - .5; i++) { const l = Math.min(to - s, 1.7 + (i * 7 % 5) * .28), h = .7 + (i * 3 % 4) * .11, w = .68 + (i * 5 % 3) * .09, d = at + ((i * 11 % 5) - 2) * .035, r = ew ? [s + .04, s + l - .04, d - w / 2, d + w / 2] : [d - w / 2, d + w / 2, s + .04, s + l - .04]; b.add(block(r[0], r[1], y, y + h, r[2], r[3], { size: 2, skip: 'y' }), mat.block, { tint: i % 3 ? '#ffffff' : '#f6dfd2' }); s += l; }
    const r = ew ? [from, to, at - .45, at + .45] : [at - .45, at + .45, from, to]; solids.push(box(...r, y, y + 1.3, hide)); shade.box(r[0] + .1, r[1] - .1, r[2] + .1, r[3] - .1, y, y + .85);
  };
  /** A post of cut stone with a cap, where something begins: the bridge, a flight of stairs. */
  const newel = (x, z, y, tall = 1.45, r = .36) => { b.add(block(x - r, x + r, y, y + tall, z - r, z + r, { size: 2, skip: 'yY' }), mat.block, { line: true }); b.add(block(x - r - .08, x + r + .08, y + tall, y + tall + .18, z - r - .08, z + r + .08, { size: 2 }), mat.cut, { tint: '#f3e6dc' }); solids.push(box(x - r - .04, x + r + .04, z - r - .04, z + r + .04, y, y + tall + .18, hide)); shade.box(x - r, x + r, z - r, z + r, y, y + tall + .1); };
  /** A flight of stairs up to the west: n steps of cut stone from (x1, y0), between z0 and z1, and outside them a wall of stone along each side that rises with it, so that
      nobody steps off. from: the height of the ground it stands on. wall: the x where the side walls end, if that is before the last step. */
  const TREAD = (STAIRS.x1 - STAIRS.x0) / STAIRS.n, THICK = .35;
  const flight = (x1, y0, n, z0, z1, { from = y0, wall = x1 - n * TREAD } = {}) => {
    const rise = STAIRS.rise, top = x => y0 + (x1 - x) / TREAD * rise + rise + .5;
    for (let i = 0; i < n; i++) { const a = x1 - (i + 1) * TREAD, c = x1 - i * TREAD, y = y0 + rise * (i + 1); b.add(block(a, c, y - rise, y, z0, z1, { size: 2, skip: 'xyzZ' }), mat.cut, { tint: i % 2 ? '#ffffff' : '#f3e6dc' }); solids.push(box(a, c, z0, z1, from - 1, y)); }
    for (const [za, zb] of [[z0 - THICK, z0], [z1, z1 + THICK]]) {
      const q = (tri, P) => { tri(P[0], P[1], P[2]); tri(P[0], P[2], P[3]); }, side = (x, y, z) => [x, y, z, x / 8, y / 8];
      b.add(shape(tri => { q(tri, [side(wall, from, zb), side(x1, from, zb), side(x1, top(x1), zb), side(wall, top(wall), zb)]); q(tri, [side(x1, from, za), side(wall, from, za), side(wall, top(wall), za), side(x1, top(x1), za)]); q(tri, [[x1, from, zb, zb / 8, from / 8], [x1, from, za, za / 8, from / 8], [x1, top(x1), za, za / 8, top(x1) / 8], [x1, top(x1), zb, zb / 8, top(x1) / 8]]); }, { flat: true }), mat.sawn);
      b.add(shape(tri => q(tri, [[wall, top(wall), zb, wall / 2, 1], [x1, top(x1), zb, x1 / 2, 1], [x1, top(x1), za, x1 / 2, 0], [wall, top(wall), za, wall / 2, 0]]), { flat: true }), mat.block);
      for (let x = x1; x > wall + .01; x -= 5 * TREAD) { const a = Math.max(wall, x - 5 * TREAD); solids.push(box(a, x, za, zb, from, top(a) + .8, hide)); }
    }
    for (let x = x1; x > wall + .01; x -= 2) { const a = Math.max(wall, x - 2); shade.box(a, x, z0 - THICK, z1 + THICK, from, top(a) - .3); }
  };

  /* ---------- The land: the two banks of the quarry floor, the terrace, the level of the cable car and the rim ---------- */
  const shaftL = [SHAFTS.x0, SHAFTS.x1, .5, 3.3], shaftR = [SHAFTS.x0, SHAFTS.x1, -3.3, -.5];
  const notch = [-110.2, RIM, -1.3, 1.3], stairNotch = [STAIRS.x0, CLIFF1, STAIRS.z0, STAIRS.z1];
  level(cut([CLIFF1, RAVINE.x0, N, S], [shaftL, shaftR]), 0, 'floor', '#ffffff'); level([[RAVINE.x1, E, N, S]], 0, 'floor', '#ffffff');
  hole(shaftL, 0, -8); hole(shaftR, 0, -8);
  level(cut([CLIFF2, CLIFF1, N, S], [LIFT.pit, stairNotch]), Y1, 'floor', '#fff4ec');
  hole(LIFT.pit, Y1, LIFT.low);
  level([[RIM, CLIFF2, N, S]], Y2 - .15, 'floor', '#f8ecee');
  level(cut([WEST, RIM, N - 16, S + 16], [notch]), Y3, 'floor', '#efe6f2');
  hole(notch, Y3, Y3 - 1.2, 'E');
  /* The three cliffs, as the saw left them, and what of them looks at the sea. */
  cliff('E', N, STAIRS.z0, CLIFF1, 0, Y1); cliff('E', STAIRS.z1, S, CLIFF1, 0, Y1); face('S', STAIRS.x0, CLIFF1, STAIRS.z0, 0, Y1); face('N', STAIRS.x0, CLIFF1, STAIRS.z1, 0, Y1);
  cliff('E', N, S, CLIFF2, Y1, Y2, 2.2); cliff('E', N - 16, -1.3, RIM, Y2 - .15, Y3, 3); cliff('E', 1.3, S + 16, RIM, Y2 - .15, Y3, 3); face('E', -1.3, 1.3, RIM, Y2 - .15, Y3 - 1.2);
  face('S', CLIFF1, RAVINE.x0, S, SEA - 1, 0, '#ffffff', 'rock'); face('S', RAVINE.x1, E, S, SEA - 1, 0, '#ffffff', 'rock'); face('S', CLIFF2, CLIFF1, S, SEA - 1, Y1, '#ffffff', 'rock'); face('S', RIM, CLIFF2, S, SEA - 1, Y2, '#ffffff', 'rock'); face('S', WEST, RIM, S + 16, SEA - 1, Y3, '#ffffff', 'rock'); face('E', S, S + 16, RIM, SEA - 1, Y3, '#ffffff', 'rock');
  shade.box(CLIFF1 - 1, CLIFF1, N, S, 0, Y1).box(CLIFF2 - 1, CLIFF2, N, S, Y1, Y2).box(RIM - 1, RIM, N, S, Y2 - .15, Y3).box(RAVINE.x0 - 1, RAVINE.x0, N, S, SEA, 0);
  /* The wall in the north goes up into the foot of the peak in buttresses of uneven height: each has a west side that the sun strikes. */
  { const wall = (x0, x1, y, list) => { let x = x0; for (const [w, h1, h2, h3] of list) { const a = x, c = Math.min(x1, x + w); x = c; mass(a, c, -40, N, y, y + h1, { sides: 'EWS', cast: false }); mass(a, c, -47, -40, y + h1, y + h2, { sides: 'EWS', cast: false, solid: false }); mass(a, c, -58, -47, y + h2, y + h3, { sides: 'EWS', cast: false, solid: false }); } };
    wall(CLIFF1, E + 10, 0, [[17, 8, 15, 27], [14, 5, 17, 24], [22, 9, 13, 29], [12, 6, 18, 23], [20, 10, 16, 30], [16, 7, 12, 22], [14, 4, 9, 15]]);
    wall(CLIFF2, CLIFF1, Y1, [[13, 8, 17, 26], [18, 6, 13, 30], [16, 9, 16, 24]]);
    wall(RIM, CLIFF2, Y2 - .15, [[20, 8, 13, 20], [17, 6, 15, 24], [18, 9, 18, 22.15]]); }
  mass(WEST, RIM, -62, N - 16, Y3, Y3 + 10, { sides: 'ES', cast: false });
  /* Benches that were left standing at the foot of the cliffs: the steps by which the quarry went down. */
  mass(CLIFF1, CLIFF1 + 1.6, N, -9, 0, 3.2, { m: 'sawn', sides: 'ES' }); mass(CLIFF1, CLIFF1 + 1.2, 17, S, 0, 4.6, { m: 'sawn', sides: 'EN' }); mass(CLIFF2, CLIFF2 + 1.8, N, -13, Y1, Y1 + 5.2, { m: 'sawn', sides: 'ES' });
  mass(RIM, RIM + 2.2, N, -16, Y2 - .15, Y2 + 8, { m: 'sawn', sides: 'ES' }); mass(RIM, RIM + 1.6, 15, S, Y2 - .15, Y2 + 11, { m: 'sawn', sides: 'EN' });
  /* Where they were still cutting: steps of rock in the back of the quarry and of the terrace. */
  for (const r of [[32, 53, N, -24, 0, 3], [36, 49, N, -28.5, 3, 6.6], [-33, -15, N, -24, Y1, Y1 + 3.4], [-30, -20, N, -29, Y1 + 3.4, Y1 + 7]]) mass(...r, { m: 'sawn', sides: 'EWS' });
  /* Dust of cut stone, blown over the floor: paler than what feet have trodden. */
  { let k = 7; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
    for (const [x, z, r, y] of [[36, 9.5, 4.6, 0], [45, -22, 5, 0], [40, 26, 4.5, 0], [3, 22, 5, 0], [66, 9, 6, 0], [80, 16, 7, 0], [-13, 0, 6, Y1], [-15, 17, 5.5, Y1], [-30, -14, 6, Y1], [-90, 6, 9, Y2 - .15], [-86, -16, 8, Y2 - .15]])
      b.add(shape(tri => { const n = 11, p = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, l = r * (.66 + rnd() * .34); return [x + Math.cos(a) * l * 1.3, z + Math.sin(a) * l * .8]; }); for (let i = 0; i < n; i++) { const [a, c] = p[i], [d, e] = p[(i + 1) % n], v = (x, z) => [x, y + .004, z, x / 4, -z / 4]; tri(v(x, z), v(d, e), v(a, c)); } }, { flat: true }), mat.floor, { tint: '#fffaf2', light: 'sun' }); }
  /* The stairs: 45 steps of cut stone, free beside the cliff and then through it. Always open. */
  flight(STAIRS.x1, 0, STAIRS.n, STAIRS.z0, STAIRS.z1, { wall: CLIFF1 });
  for (const z of [STAIRS.z0 - .36, STAIRS.z1 + .36]) { newel(STAIRS.x1 + .3, z, 0, 1.5); newel(STAIRS2.tops[0] + STAIRS2.n * TREAD + .3, z, Y1, 1.5); }   /* and where each way up begins, a post on either side */
  /* The way up from the terrace: before the south half of the second cliff the rock still stands in two benches, five metres each. Three flights of 25 steps go up over them in
     one line with the first stairs, and on each bench one stands on a wide floor of rock, 14 and 19 m over the quarry, and looks back over the ravine and the bay. */
  { const { z0, z1, n, tops } = STAIRS2, foot = x => x + n * TREAD;
    BENCHES.forEach(([x0, x1, e, f, y], i) => {
      const under = i ? BENCHES[i - 1][4] : Y1;
      level([[x0, x1, e, f]], y, 'floor', '#fff4ec'); cliff('E', e, f, x1, under, y, 1); face('N', x0, x1, e, Y1, y); face('S', x0, x1, f, Y1, y, '#ffffff', 'rock'); shade.box(x0, x1, e, f, Y1, y);
      /* the landing: a block along its open side. The floor of the bench: blocks along its edge to the east and over the sea */
      b.add(block(foot(tops[i + 1]), x1, y, y + .62, e, e + THICK, { size: 2, skip: 'y' }), mat.block); solids.push(box(foot(tops[i + 1]), x1, e, e + THICK, y, y + 1.3, hide));
      blocks(x1 - .55, z1 + THICK + .1, x1 - .55, f - .9, y, 2 + i * 3); blocks(x0 + .2, f - .55, x1 - 1.1, f - .55, y, 5 + i);
    });
    tops.forEach((x, i) => flight(foot(x), Y1 + i * 5, n, z0, z1, { from: Y1 + i * 5 }));
    /* up there the edge of the cliff is safe wherever the deck of the cable car is not */
    blocks(CLIFF2 - .55, DECK.z1 + .2, CLIFF2 - .55, S - .9, Y2 - .15, 3); blocks(CLIFF2 - .55, N + .4, CLIFF2 - .55, DECK.z0 - .2, Y2 - .15, 6); }

  /* ---------- The ravine: here they cut below the sea, and the bay came in. Our bank looks west and has the last sun on it, the far one is violet, and its shadow lies on the water.
     Between z −8 and 8 both walls are sheer and bare: there stands the bridge (bridge.js). Elsewhere the benches of the quarry go down to the water, and at the two ends it is rock
     that broke. Nobody gets in: blocks and a rail along both edges, and the two ends of the road are shut as long as no stone of the bridge lies there ---------- */
  const ravine = (() => {
    const { x0, x1, gap } = RAVINE, low = SEA - 1, W = -Math.PI / 2;
    /** A stretch of one wall. side 1: our bank, −1: the far one. steps: [how far out, how high its top]… from the edge down to the water. */
    const wall = (side, z0, z1, steps, m = 'sawn') => {
      const at = side > 0 ? x1 : x0, out = d => at - side * d; let d0 = 0, h0 = 0;
      for (const [d, h] of [...steps, [null, low]]) {
        face(side > 0 ? 'W' : 'E', z0, z1, out(d0), h, h0, '#ffffff', m);
        if (d !== null) { const r = [Math.min(out(d0), out(d)), Math.max(out(d0), out(d)), z0, z1]; b.add(flatTop(r, h), mat.floor, { tint: '#fff4ea' }); face('S', r[0], r[1], z1, low, h, '#ffffff', m); face('N', r[0], r[1], z0, low, h, '#ffffff', m); d0 = d; h0 = h; }
      }
    };
    for (const [z0, z1, steps, m] of [[N, -27, [[2.2, -1.5]], 'rock'], [-27, -17, [[1.6, -2.2]]], [-17, -8, [[.9, -1.2], [2.4, -2.8]]], [-8, 8, []], [8, 15, [[1.8, -2.4]]], [15, 22, []], [22, S, [[1.2, -1.4], [3, -3.1]], 'rock']]) wall(1, z0, z1, steps, m);
    for (const [z0, z1, steps, m] of [[N, -24, [[2, -1.9]], 'rock'], [-24, -14, []], [-14, -8, [[1.4, -2.6]]], [-8, 8, []], [8, 19, [[1.5, -2.2]]], [19, S, [[1, -1.2], [2.6, -3]], 'rock']]) wall(-1, z0, z1, steps, m);
    face('S', x0, x1, N, low, 0, '#ffffff', 'rock');
    b.add(flatTop([x0, x1, N, S], SEA, 6), mat.water, { light: 'sun' });
    /* the pillar that was left standing: it comes up out of the water, and from the road one sees its head over the edge */
    mass(20.5, 27, 12.5, 17.5, SEA - 1, 2.4, { m: 'sawn', solid: false }); mass(22.2, 27, 13.6, 17.5, 2.4, 4.4, { m: 'sawn', solid: false }); mass(23.2, 26.4, 14.4, 17.2, 4.4, 7.6, { m: 'rock', solid: false }); mass(24, 25.8, 15, 16.8, 7.6, 9.4, { m: 'rock', solid: false });
    mass(14.6, 19.4, -24, -19, low, 1.4, { m: 'sawn', solid: false }); mass(15.6, 18.6, -23.2, -19.8, 1.4, 3.9, { m: 'rock', solid: false });   /* and a lower one north of the bridge */
    /* rock that broke off lies in the water at the foot of the walls */
    for (const [i, [x, z, r, h]] of [[26.4, -30.4, 1.7, 1.5], [12.6, -19.6, 1.4, 1.2], [26.8, 18.6, 1.5, 1.3], [12.4, 25, 1.7, 1.4], [21, 27.4, 2.1, 1.2], [16.6, -31, 1.9, 1.3]].entries()) put(M.heap(r, h, i), x, SEA - .3, z, i * 1.3, 1, { tint: i % 2 ? '#f2d2c6' : '#e6bfb6' });
    blocks(x1 + .6, N + .3, x1 + .6, -8, 0, 1); fence(x1 + .25, -8, x1 + .25, gap[0] - .8, 0); fence(x1 + .25, gap[1] + .8, x1 + .25, 8, 0); blocks(x1 + .6, 8, x1 + .6, S - 2, 0, 4);
    blocks(x0 - .6, N + .3, x0 - .6, -8, 0, 2); fence(x0 - .25, -8, x0 - .25, gap[0] - .8, 0); fence(x0 - .15, gap[1] + .8, x0 - .15, 14.6, 0); blocks(x0 - .6, 14.6, x0 - .6, S - 2, 0, 3);
    /* where only a rail guards the edge, a kerb of white stone runs along it: a bright line before the dark */
    for (const [a, c, e, f] of [[x1, x1 + .55, -8, gap[0] - .8], [x1, x1 + .55, gap[1] + .8, 8], [x0 - .55, x0, -8, gap[0] - .8], [x0 - .55, x0, gap[1] + .8, 14.6]]) b.add(flatTop([a, c, e, f], .016, 2), mat.block, { tint: '#fffaf0', light: 'sun' });
    /* where the road goes out over the edge, a post of cut stone on each side of it: the heads of the bridge */
    for (const x of [x1 + .3, x0 - .3]) for (const s of [-1, 1]) newel(x, s * (gap[1] + .42), 0);
    const lips = [x1 - .5, x0 + .3].map(x => box(x, x + .2, gap[0], gap[1], low, 2.6, { cam: false, barrier: 'ravine' }));
    solids.push(...lips);
    return {
      /** The ends of the road open when the bridge has a stone there. Whoever is in the water all the same stands on the nearer bank again. */
      tick(who) {
        [x1 - .6, x0 + .6].forEach((x, i) => { const open = room.bridge?.under?.(x) != null; if (open !== !!lips[i].open) { lips[i].open = open; solid(lips[i], !open); } });
        if (who && who.x > x0 + .2 && who.x < x1 - .2 && who.y < SEA - .4) game.warp?.(who.x > (x0 + x1) / 2 ? x1 + 1.6 : x0 - 1.6, 0, W);
      } };
  })();

  /* ---------- Things that many places have ---------- */
  const small = { small: true };
  /** A cut block, or a pile of them, that stands on the ground: solid, with its shadow. */
  const stone = (x, z, w, h, d, turn = 0, y = 0, tint) => { put(M.stone(w, h, d, tint), x, y, z, turn, 1, small); if (y === levelAt(x, z)) solids.push(turned(x, z, w, d, turn, y, y + h)); shade.cast(turned(x, z, w, d, turn, 0, 1).points, y, y + h); };
  const pile = (x, z, long, rows, deep, turn = 0, y = 0, high = 1.1) => { put(M.stack(long, rows, deep, high), x, y, z, turn); const s = turned(x, z, long, deep, turn, y, y + rows * high); solids.push(s); shade.cast(s.points, y, y + rows * high * .8); };
  /** A pine, tall as those of the yard, with the shadow of its crown. */
  const pine = (x, z, y, size = 1.8) => { put(M.pine(size), x, y, z, x); shade.round(x, z, .12, y, y + 2 * size).round(x, z, 1.1 * size, y + 1.4 * size, y + 4 * size); };
  /** The mouth of a gallery in a cliff that looks east: black inside, a frame of timber, and an oil lamp that burns whatever the Tower says. */
  const mouths = batch(), glowing = [];
  const gallery = (x, z, y, wide = 2.8, tall = 3.1) => {
    b.add(M.bar(x + .02, x + .05, y, y + tall, z - wide / 2, z + wide / 2, 'xyYzZ'), mat.plain, { tint: '#2a1a34', light: 'shade' });
    for (const s of [-1, 1]) b.add(M.bar(x, x + .4, y, y + tall + .1, z + s * wide / 2 - .18, z + s * wide / 2 + .18, 'xy'), mat.plank, { tint: '#d9b08a', line: true });
    b.add(M.bar(x, x + .5, y + tall, y + tall + .4, z - wide / 2 - .4, z + wide / 2 + .4, 'x'), mat.plank, { tint: '#d9b08a', line: true });
    b.add(M.bar(x + .28, x + .34, y + tall - .5, y + tall, z - .03, z + .03, 'yY'), mat.plain, { tint: C.ink, light: 'shade' });
    mouths.add(block(x + .14, x + .48, y + tall - .9, y + tall - .5, z - .17, z + .17, { size: 0 }), mat.plain, { tint: '#ffd27a', lit: false }); glowing.push([x + .6, y + tall - .7, z]);
    b.add(flatTop([x + .1, x + 4.2, z - wide / 2 + .2, z + wide / 2 - .2], y + .02, 2), mat.floor, { tint: '#ffd9a0', light: 'shade' });   /* its light on the ground */
  };

  /* ---------- The platform, and the train of the plain at it ---------- */
  const PLAT = { x0: 60, x1: 84, z0: -7, z1: -1.45, y: .5 };
  b.add(block(PLAT.x0, PLAT.x1, 0, PLAT.y, PLAT.z0, PLAT.z1, { size: 2, skip: 'y' }), mat.cut, { line: true }); solids.push(box(PLAT.x0, PLAT.x1, PLAT.z0, PLAT.z1, 0, PLAT.y)); shade.box(PLAT.x1 - .05, PLAT.x1, PLAT.z0, PLAT.z1, 0, PLAT.y);
  for (const [x0, x1, y] of [[59.2, 59.6, .17], [59.6, 60, .34]]) { b.add(block(x0, x1, 0, y, PLAT.z0, PLAT.z1, { size: 2, skip: 'yX' }), mat.cut, { tint: '#f3e6dc' }); solids.push(box(x0, x1, PLAT.z0, PLAT.z1, 0, y)); }
  /* The line of the plain ends here: a bed of broken stone with sleepers on it, two rails, a buffer. On it stands the train of the plain (plain/train.js, the same train), as it
     stands at a stop: the engine in the east, the coach, the open coach, and in the west the wagon of goods with its flap open towards the yard. It thinks in the metres of the
     plain. So it hangs in a group that is moved, and what it gives of places comes out in ours: room.train. */
  far.show('train', false);
  { const a = 57.9, c = E + 6, top = TRAIN.rail - .08, v = (x, y, z) => [x, y, z, x / 2, z / 2];
    b.add(flatTop([a, c, -1.3, 1.3], top, 2), mat.ties, { light: 'sun' });
    b.add(shape(tri => { for (const s of [-1, 1]) { const P = [v(a, 0, s * 1.75), v(c, 0, s * 1.75), v(c, top, s * 1.3), v(a, top, s * 1.3)]; if (s > 0) { tri(P[0], P[1], P[2]); tri(P[0], P[2], P[3]); } else { tri(P[1], P[0], P[3]); tri(P[1], P[3], P[2]); } } tri(v(a, 0, 1.75), v(a, top, 1.3), v(a, top, -1.3)); tri(v(a, 0, 1.75), v(a, top, -1.3), v(a, 0, -1.75)); }, { flat: true }), mat.floor, { tint: '#dcc4cc' });
    for (const s of [-1, 1]) b.add(M.bar(a + .5, c, top, TRAIN.rail, s * .98 - .04, s * .98 + .04, 'y'), mat.plain, { tint: C.rustDark });
    put(M.buffer(), a + .5, top, 0); solids.push(box(a, c, -1.75, 1.75, 0, top / 2), box(a, c, -1.3, 1.3, 0, top)); }
  const train = (() => {
    const hold = new THREE.Group(), shift = new THREE.Vector3(), eye = { x: 0, y: 0, z: 0 }, mine = new WeakMap();
    /** A place the train gives, which goes with it, as one of ours that goes with it too. */
    const ours = p => { let o = mine.get(p); if (!o) mine.set(p, o = { get x() { return p.x + shift.x; }, get y() { return p.y + shift.y; }, get z() { return p.z + shift.z; }, get ground() { return p.ground === undefined ? undefined : p.ground + shift.y; }, get yaw() { return p.yaw; }, get lean() { return p.lean; }, get look() { return p.look; } }); return o; };
    const stage = Object.create(game, { actor: { value: o => { const a = game.actor(o), aboard = a.aboard; a.aboard = to => aboard(to && ours(to)); return a; } } });
    const t = createTrain({ game: stage, scene: hold, look: plainLook(), solids: [], world: {}, heard: (what, at) => room.heard?.(what, at && { x: at.x + shift.x, y: at.y + shift.y, z: at.z + shift.z }) });
    t.put('stop'); const o = t.spot(0, 0, 0); shift.set(TRAIN.x - t.x, TRAIN.rail - o.y, -o.z); hold.position.copy(shift); hold.name = 'train of the plain'; scene.add(hold);
    solids.push(box(TRAIN.x - 12.05, TRAIN.x + 12.05, -1.42, 1.42, TRAIN.rail - .06, TRAIN.rail + 3.84, { tag: 'train' }));
    shade.box(TRAIN.x - 11.7, TRAIN.x + 11.7, -1.35, 1.35, TRAIN.rail + .3, TRAIN.rail + 2.3).box(TRAIN.x, TRAIN.x + 11.7, -1.35, 1.35, TRAIN.rail + 2.3, TRAIN.rail + 3.5);
    const seats = [0, 1].map(i => ours(t.seat(i))), door = { x: t.door().x + shift.x, y: PLAT.y, z: PLAT.z1 - 1.25, yaw: 0 };
    /* Beyond the ravine it is the train as the country draws it from afar (its SHAPES): the same measures and colours, a twentieth of the work. And the two who ride in it in the
       plain never get off here: they are not drawn. */
    const afar = thing(['engine', 'coach', 'open', 'goods'].flatMap((id, i) => SHAPES[id]().map(p => ({ s: placed(p.s, pose(9 - i * 6, 0, 0)), m: 'plain', tint: p.tint, line: false }))), TRAIN.x, TRAIN.rail, 0, 0, scene, false); afar.name = 'train from afar'; afar.visible = false;
    return {
      cars: t.cars, driver: t.driver, seat: (i = 0) => seats[i] ?? seats[0], door: () => door, flap: () => t.flap(), people: n => t.people(n),
      spot(car, x, y, z = 0) { const p = t.spot(car, x, y, z); return { x: p.x + shift.x, y: p.y + shift.y, z: p.z + shift.z }; },
      doors(open) { t.doors(open); return room; }, whistle() { t.whistle(); return room; },
      update(dt, time, who) {
        if (who) { eye.x = who.x - shift.x; eye.y = who.y - shift.y; eye.z = who.z - shift.z; const near = who.x > (afar.visible ? 3 : 1); t.root.visible = near; afar.visible = !near; }
        t.update(dt, time, who ? eye : null); for (const a of Object.values(t.riders)) if (a.model?.root) a.model.root.visible = false;
      }
    };
  })();
  /* The station house, two storeys of cut stone behind the platform, with a roof on posts for whoever waits. The clock stopped at 7:12 with all the others. */
  const STATION = { x: 80.4, z: -9.7, w: 7, d: 5, tall: 6.9 };
  { const { x, z, w, d, tall } = STATION, on = (parts, side, u, y) => put(M.moved(parts, M.wallAt(w, d, side, u, y)), x, 0, z);
    put(M.house(w, d, tall, { rise: 2 }), x, 0, z); solids.push(box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, tall + 2)); shade.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, tall + 1);
    on(M.door(1.4, 2.6), 'S', -1.7, PLAT.y); on(M.pane(1.2, 1.5), 'S', 1.5, PLAT.y + 1); on(M.pane(1.1, 1.4), 'S', -1.7, PLAT.y + 3.9); on(M.pane(1.1, 1.4), 'S', 1.5, PLAT.y + 3.9); on(M.pane(1.1, 1.4), 'W', 0, PLAT.y + 3.9); on(M.pane(1.1, 1.5, { shutters: false }), 'W', 0, PLAT.y + 1);
    put(M.canopy(7.4, 3.3, 3.3), x, PLAT.y, -5.35); for (const s of [-1, 0, 1]) solids.push(circle(x + s * 3.5, -3.8, .12, PLAT.y, PLAT.y + 3.6, hide)); shade.box(x - 3.9, x + 3.9, -7, -3.6, PLAT.y + 3.5, PLAT.y + 3.8);
    b.add(block(x - w / 2, x + w / 2, 0, PLAT.y, PLAT.z0 - .2, PLAT.z0, { size: 2, skip: 'y' }), mat.cut); }
  put(T.bench(2), 80.6, PLAT.y, -6.2, 0, 1, small); solids.push(box(79.6, 81.6, -6.5, -5.95, PLAT.y, PLAT.y + .47, hide));
  put(T.clock(), 74.9, PLAT.y, -6.3); solids.push(circle(74.9, -6.3, .2, PLAT.y, PLAT.y + 3, hide)); shade.box(74.8, 75, -6.75, -5.85, PLAT.y, PLAT.y + 4.2);
  put(T.bench(2), 62.4, PLAT.y, -6.3, 0, 1, small); solids.push(box(61.4, 63.4, -6.6, -6.05, PLAT.y, PLAT.y + .47, hide));   /* at the west end, where one goes down to the yard: a book was left on it */
  put(T.barrel(), 76.2, PLAT.y, -6.5, 0, 1, small); put(T.crateBox(.6), 83.2, PLAT.y, -4.2, .3, 1, small); put(T.crateBox(.45), 83.3, PLAT.y + .6, -4.2, .8, 1, small);
  /* The house of the woman who makes the mirrors of the lighthouse (docs/world.md): she left for the Tower this morning. Her door, with a paper on it,
     and the crate that waits for the train. */
  const MIRRORS = { x: 65.6, z: -10.8, w: 7.2, d: 5.2, tall: 6.4, door: { x: 67.2, y: 1.5, z: -8.17 }, crate: { x: 64.2, y: PLAT.y, z: -6.1 } };
  { const { x, z, w, d, tall } = MIRRORS, on = (parts, side, u, y) => put(M.moved(parts, M.wallAt(w, d, side, u, y)), x, 0, z);
    put(M.house(w, d, tall, { rise: 1.8, tint: '#fff4ec' }), x, 0, z); solids.push(box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, tall + 2)); shade.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, tall + .9);
    on(M.door(1.3, 2.5), 'S', 1.6, 0); on(M.pane(1.5, 1.6, { shutters: false }), 'S', -1.3, 1); on(M.pane(1, 1.4), 'S', -1.6, 4.2); on(M.pane(1, 1.4), 'S', 1.6, 4.2); on(M.pane(1, 1.4), 'W', 0, 4.2); on(M.pane(1, 1.4), 'E', 0, 4.2);
    b.add(M.bar(-1.5, 1.5, 3.05, 3.55, .16, .22), mat.plain, { at: pose(x - 1.3, 0, z + d / 2), tint: C.blue, line: true });
    b.add(M.bar(-.17, .17, 1.3, 1.72, .05, .07, 'z'), mat.plain, { at: pose(x + 1.6, 0, z + d / 2), tint: '#fff8e8' });   /* the paper on her door */
    put(M.stone(1.2, 1, .9, '#d9a86a'), MIRRORS.crate.x, PLAT.y, MIRRORS.crate.z, .08); solids.push(box(MIRRORS.crate.x - .6, MIRRORS.crate.x + .6, MIRRORS.crate.z - .45, MIRRORS.crate.z + .45, PLAT.y, PLAT.y + 1)); shade.box(MIRRORS.crate.x - .6, MIRRORS.crate.x + .6, MIRRORS.crate.z - .45, MIRRORS.crate.z + .45, PLAT.y, PLAT.y + 1);
    b.add(M.bar(-.56, .56, .3, .74, .455, .47, 'z'), mat.plain, { at: pose(MIRRORS.crate.x, PLAT.y, MIRRORS.crate.z, .08), tint: C.blue }); }
  /* Blocks that wait for the train, beside the track. */
  pile(70.6, 4.6, 6.4, 2, 1.4, .04); pile(56.6, -9.4, 4.4, 2, 1.3, .1);

  /* What waits for the train also shuts the station off from the quarry: blocks two and three high, from the wall of its yard to the rock in the north and to the edge over the bay in
     the south. So one way out is left, through the yard (yard.js), where the wagonette stands in the opening. Barrier 'wall', as the wall itself. */
  for (const [x, z, long, rows, turn] of [[47.6, -10.7, 5.2, 2, .05], [47.2, -16, 5, 3, -.05], [47.8, -21.4, 5, 2, .06], [47.7, 22.4, 4.6, 2, -.05], [47.3, 26.5, 3.6, 3, .06]]) pile(x, z, long, rows, 1.6, Math.PI / 2 + turn);
  for (const [z0, z1] of [[-24, -8], [20, S - 1]]) solids.push(box(46.8, 48.4, z0, z1, 0, 3.4, { cam: false, barrier: 'wall' }));

  /* ---------- The road of the quarry and the narrow rails of the wagonette: from the yard of the station to our edge of the ravine, and from the far edge to the foot of the cliff ---------- */
  for (const [a, c] of [[RAVINE.x1, 40], [SHAFTS.x1 + .4, RAVINE.x0]]) { b.add(flatTop([a, c, -2.6, 2.6], .01), mat.floor, { tint: '#fff1dc', light: 'sun' }); for (const z of [-1.9, -1.35, 1.35, 1.9]) b.add(flatTop([a + .3, c - .3, z - .09, z + .09], .014), mat.floor, { tint: '#e3c4b4', light: 'sun' }); }   /* and the ruts of the carts that went before there were rails */
  for (const z of [-1.35, 1.35]) b.add(flatTop([-45.6, -7.6, z - .14, z + .14], Y1 + .014), mat.floor, { tint: '#e3c4b4', light: 'sun' });   /* what they dragged from one lift to the other */
  for (const r of [[-46, -6, -2.2, 2.2], [STAIRS2.tops[0] + STAIRS2.n * TREAD, STAIRS.x0, STAIRS.z0 + .2, STAIRS.z1 - .2]]) b.add(flatTop(r, Y1 + .01), mat.floor, { tint: '#fff1dc', light: 'sun' });
  /* On the far bank the way of the feet leaves the rails and turns south to the stairs, along the edge: trodden pale, with a floor of cut stone before the first step. */
  b.add(shape(tri => { const v = (x, z) => [x, .01, z, x / 4, -z / 4], P = [v(3.2, 2.6), v(9.3, 2.6), v(9.3, 8.5), v(6.2, 8.5)]; tri(P[3], P[2], P[1]); tri(P[3], P[1], P[0]); }, { flat: true }), mat.floor, { tint: '#fff1dc', light: 'sun' });
  paved([STAIRS.x1, RAVINE.x0 - .3, STAIRS.z0 - .3, STAIRS.z1 + .3], 0, 'cut');
  for (const [a, c] of [[RAVINE.x1, TRACK.from], [TRACK.to, RAVINE.x0]]) { b.add(flatTop([a, c, -.8, .8], .012, 2), mat.ties, { light: 'sun' }); for (const s of [-1, 1]) b.add(M.bar(a, c, .01, TRACK.top, s * TRACK.half - .04, s * TRACK.half + .04, 'y'), mat.plain, { tint: C.rustDark, small: true }); }
  put(M.buffer(), TRACK.to - .12, 0, 0, 0, .6, small);
  for (const [x, z, w, h, d, turn, y = 0] of [[34, -21.4, 2.4, 1.3, 1.4, .06], [36.8, -21.7, 2, 1.1, 1.2, -.1], [4.6, -9.6, 2.2, 1.2, 1.3, .1], [4.7, -9.7, 2, 1.1, 1.2, -.12, 1.2], [2, -10.6, 1.8, 1, 1.2, -.2],
    [-18, 13.5, 2.4, 1.3, 1.4, .1, Y1], [-18.1, 13.5, 2.2, 1.2, 1.3, -.1, Y1 + 1.3], [-21, 14.2, 2.4, 1.3, 1.4, -.12, Y1], [-23.7, 15.4, 2.1, 1.2, 1.3, .1, Y1], [-14, -22, 2, 1.2, 1.3, .3, Y1], [-17, -23.5, 1.7, 1, 1.2, -.2, Y1]]) stone(x, z, w, h, d, turn, y);
  /* Blocks piled at the edge of the terrace, over the lift that should take them down: they stand in the last sun, and their shadow lies on the bank below. */
  pile(-7, -8.5, 8.4, 3, 2.6, Math.PI / 2, Y1, 1.2);
  /* On the floors of the two benches: blocks that were cut and never taken down, a seat at the edge where the men ate, and two pines that nobody cut. */
  pile(-37.4, 26.2, 5.4, 2, 1.3, .08, 14); stone(-39.6, 22.6, 2.2, 1.2, 1.3, -.2, 14); pile(-47.6, 20.4, 4.2, 2, 1.3, Math.PI / 2 + .06, 19);
  put(T.bench(2), -32.5, 14, 21, Math.PI / 2, 1, small); solids.push(box(-32.8, -32.2, 20, 22, 14, 14.47, hide));
  pine(-45, 27.4, 19, 1.9); pine(-48.4, 28.2, 19, 1.4);

  /* ---------- The lift with the two shafts, at the foot of the first cliff ---------- */
  /** The shadow of a tower of iron: its four posts, its level bars, its roof. */
  const ladder = (x0, x1, z0, z1, y0, y1, rings) => { for (const x of [x0, x1]) { for (const z of [z0, z1]) shade.box(x - .14, x + .14, z - .14, z + .14, y0, y1); for (const y of rings) shade.beam([x, y, z0], [x, y, z1], .26); } shade.box(x0 - .5, x1 + .5, z0 - .6, z1 + .6, y1, y1 + .7); };
  { const { x0, x1, roof } = SHAFTS, rings = [2.6, 5.5, Y1, 11.6, 14, roof];
    for (const p of [...M.lattice(x0, x1, -3.3, 3.3, 0, roof, rings, 'NS'), ...M.lattice(x0, x1, -.5, .5, 0, roof, [], '')]) b.add(p.s, mat.plain, { tint: p.tint });
    b.add(M.bar(x0 - .5, x1 + .5, roof, roof + .7, -3.9, 3.9), mat.plain, { tint: C.red, line: true }); b.add(M.bar(x1 - .08, x1 + .04, 2.6, 5.35, -3.3, 3.3), mat.plain, { tint: C.bronze, line: true });
    b.add(block(x0, x1, -8, 0, -.5, .5, { size: 2, skip: 'yY' }), mat.cut, { tint: '#d9cbe6', light: 'shade' }); b.add(flatTop([x0, x1, -.5, .5], .01), mat.cut, { light: 'sun' });
    solids.push(box(x1 - .12, x1 + .05, -3.3, 3.3, 2.5, roof), box(x0, x1, -3.45, -3.3, 0, roof, hide), box(x0, x1, 3.3, 3.45, 0, roof, hide), box(x0, x1, -.5, .5, -8, roof, hide), box(x0 - .1, x0 + .05, -3.3, 3.3, Y1 + 2.4, roof));
    ladder(x0, x1, -3.3, 3.3, 0, roof, rings.slice(2)); }
  gallery(CLIFF1, 15, 0, 2.6, 3); gallery(CLIFF2, -8, Y1); gallery(RIM, -9, Y2 - .15, 3, 3.3); gallery(RIM, 9.4, Y2 - .15, 3, 3.3);

  /* ---------- The great lift, in its pit at the end of the terrace ---------- */
  { const { x0, x1, low, roof } = LIFT, rings = [Y1 + 3.2, 17, 21.5, Y2 + 3.2, 31.5, roof];
    for (const p of [...M.lattice(LIFT.pit[0], LIFT.pit[1], LIFT.pit[2], LIFT.pit[3], low, roof, rings, 'NSEW', .28, undefined, ['W2']), ...M.lattice(x0, x1, -1.5, 1.5, low, roof, [], '', .12)]) b.add(p.s, mat.plain, { tint: p.tint });
    b.add(M.bar(LIFT.pit[0] - .9, LIFT.pit[1] + .9, roof, roof + 1.3, LIFT.pit[2] - .9, LIFT.pit[3] + .9), mat.plain, { tint: C.red, line: true });
    b.add(M.bar(x1, -47, Y1 - .16, Y1, -1.1, 1.1), mat.plank, { line: true }); solids.push(box(x1, -47, -1.1, 1.1, Y1 - .2, Y1, { surface: 'wood' }));
    solids.push(box(x1 - .02, x1 + .12, -1.5, 1.5, low, Y1 - .2, hide), box(x1 - .02, x1 + .12, -1.5, 1.5, Y1 + 2.4, roof), box(x0 - .1, x0 + .05, -1.5, 1.5, Y2 + 2.4, roof));
    const [px0, px1, pz0, pz1] = LIFT.pit;
    fence(px0, pz0, px1, pz0, Y1); fence(px0, pz1, px1, pz1, Y1); fence(px1, pz0, px1, -1.1, Y1); fence(px1, 1.1, px1, pz1, Y1); fence(x1, -1.1, px1, -1.1, Y1); fence(x1, 1.1, px1, 1.1, Y1);
    ladder(px0, px1, pz0, pz1, Y1, roof, rings.slice(1)); }

  /* ---------- The cable car: its deck, its rope and its cabins are deck.js. Here is only the wheel at the upper end, held out from the front of the hall ---------- */
  const slope = (CABLE.b[1] - CABLE.a[1]) / (CABLE.b[0] - CABLE.a[0]), ropeY = x => CABLE.a[1] + CABLE.hang + (x - CABLE.a[0]) * slope, HIGH = -111.8;
  put(M.jib(HIGH + 116, ropeY(HIGH) - Y3, 5, 4.4), -116, Y3, 0);

  /* ---------- The upper station, on the rim of the plateau: a hall of cut stone under a roof of slate, open to the east and to the west ---------- */
  const HALL = { x0: -124, x1: -116, z: 5 };
  paved([-116, RIM, -7.5, -1.3], Y3, 'cut'); paved([-116, RIM, 1.3, 7.5], Y3, 'cut'); paved([-116, -110.2, -1.3, 1.3], Y3, 'cut'); paved([HALL.x0, HALL.x1, -HALL.z, HALL.z], Y3, 'cut');
  put(M.hall(HALL.x0, HALL.x1, HALL.z, 4.4, 2.6), 0, Y3, 0); for (const s of [-1, 1]) solids.push(box(HALL.x0, HALL.x1, s * HALL.z - .25, s * HALL.z + .25, Y3, Y3 + 4.4));
  solids.push(box(HALL.x0 - .8, HALL.x1 + .8, -HALL.z - .8, HALL.z + .8, Y3 + 4.4, Y3 + 5));
  put(T.bench(2), -120, Y3, -4.4, 0, 1, small); solids.push(box(-121, -119, -4.7, -4.15, Y3, Y3 + .47, hide));
  fence(HALL.x1, -7.5, RIM, -7.5, Y3); fence(HALL.x1, 7.5, RIM, 7.5, Y3); fence(RIM, -7.5, RIM, -1.3, Y3); fence(RIM, 1.3, RIM, 7.5, Y3); fence(-110.2, -1.3, RIM, -1.3, Y3); fence(-110.2, 1.3, RIM, 1.3, Y3); fence(HALL.x1, -7.5, HALL.x1, -HALL.z, Y3); fence(HALL.x1, HALL.z, HALL.x1, 7.5, Y3);

  /* ---------- Where the land ends: walls of rough blocks, a rail where one leans to look down, and pines where nobody cut ---------- */
  parapet(CLIFF1 + .6, S - 1.4, RAVINE.x0 - 1, S - 1.4, 0); parapet(RAVINE.x1 + 1, S - 1.4, E - 1, S - 1.4, 0); parapet(E - 1, N + .4, E - 1, -2, 0); parapet(E - 1, 2, E - 1, S - 1.8, 0); parapet(BENCHES[0][1] + .4, S - 1.4, CLIFF1 - .6, S - 1.4, Y1);
  /* and nobody goes along on their outer side, where a step of ground is left before the edge */
  for (const [x0, x1, z0, z1, y] of [[RAVINE.x1 + 1, E + 1, S - 1.7, S + 1, 0], [CLIFF1 + .6, RAVINE.x0 - 1, S - 1.7, S + 1, 0], [BENCHES[0][1] + .4, CLIFF1 - .6, S - 1.7, S + 1, Y1], [E - 1.3, E + 1, N, -2, 0], [E - 1.3, E + 1, 2, S, 0]]) solids.push(box(x0, x1, z0, z1, y, y + 3.4, hide));
  fence(CLIFF1 - .3, N, CLIFF1 - .3, -3.5, Y1); fence(CLIFF1 - .3, 3.5, CLIFF1 - .3, STAIRS.z0 - .1, Y1); fence(CLIFF1 - .3, STAIRS.z1 + .1, CLIFF1 - .3, S - 1.4, Y1);
  solids.push(box(HALL.x0 - 4, HALL.x0 - 3.7, -HALL.z, HALL.z, Y3, Y3 + 4, hide), box(E + .2, E + .5, -1.6, 1.6, 0, 3, hide));
  for (const [x, z, y, size] of [[66, -37, 5, 2], [62.5, -36.6, 5, 1.5], [36, -37.2, 9, 1.8], [8, -36.6, 8, 1.9], [4.6, -37.6, 8, 1.4], [84, -43.4, 17, 2.1], [22, -44, 13, 1.7], [-20, -37, Y1 + 6, 1.9], [-23.4, -36.4, Y1 + 6, 1.4], [-44, -43, Y1 + 17, 2],
    [-66, -37, Y2 + 5.85, 1.8], [-98, -36.8, Y2 + 8.85, 2], [-100, 20, Y2 - .15, 2.1], [-97, 23.6, Y2 - .15, 1.5], [-92, -22, Y2 - .15, 1.9], [-86, 24, Y2 - .15, 2.2], [92, 22, 0, 2], [95, 18.6, 0, 1.5], [93, -24, 0, 2.2], [-121, 17, Y3, 2], [-113, -19, Y3, 1.8]]) pine(x, z, y, size);

  /* ---------- Words ---------- */
  const word = (text, x, y, z, face, w, h = .36, on) => game.writing({ at: { x, y, z }, face, w, h, text, ink: C.white, ...(w > 2.4 ? { fine: 100 } : {}), ...(on ? { on } : {}) });
  b.add(M.bar(-1.7, 1.7, -.4, .4, -.07, -.01), mat.plain, { at: pose(80.6, PLAT.y + 3.5, -3.6), tint: C.blue, line: true }); word('ΒΟΥΝΟ', 80.6, PLAT.y + 3.5, -3.58, 0, 3.2, .6);

  /* ---------- Rubble at the foot of what is being cut, and what the workers left where they stopped ---------- */
  {
    let n = 0; for (const [x, z, r, h, y = 0] of [[54.8, -22.4, 2, 1], [40, -22.2, 1.8, .9], [-2.4, -20, 2, 1.1], [-3, 22, 1.8, 1], [60, -31.4, 2.4, 1.2], [78, -31.8, 2.6, 1.3], [5.4, -31.4, 2.2, 1.1],
      [-32, -22.6, 1.8, .9, Y1], [-16.5, -22.8, 1.6, .8, Y1], [-49.2, -18, 1.8, 1, Y1], [-38, -31.6, 2.2, 1.1, Y1], [-104, -20, 2.4, 1.2, Y2 - .15], [-104.4, 18, 2.2, 1.1, Y2 - .15], [-80, -31.4, 2.4, 1.2, Y2 - .15]]) {
      put(M.heap(r, h, n), x, y, z, n * 1.3, 1, { small: true, tint: n % 2 ? '#fff6ee' : '#f6dccf' }); solids.push(circle(x, z, r * .55, y, y + h * .7, hide)); shade.round(x, z, r * .6, y, y + h * .6); n++; }
    put(M.ladder(4.9), -3.74, 0, 20, 0, 1, small); put(M.ladder(5.5), -50.14, Y1, -20, 0, 1, small); shade.beam([-2.4, 0, 20], [-3.74, 4.9, 20], .5).beam([-48.7, Y1, -20], [-50.14, Y1 + 5.5, -20], .5);
    put(M.barrow(), 4.2, 0, 19.6, .7, 1, small); solids.push(circle(4.2, 19.6, .5, 0, .7, hide)); shade.round(4.2, 19.6, .5, .3, .75); put(M.barrow(), 56.6, 0, -13, -2.2, 1, small); solids.push(circle(56.6, -13, .5, 0, .7, hide)); shade.round(56.6, -13, .5, .3, .75); }
  /* Stones of the country where a way begins (docs/world.md, «Ένα χέρι»): its name, and what lies where in true metres, the Tower last. */
  { const TOWER = far.point('tower'), WHERE = { 'ΑΣΑΝΣΕΡ': { x: -3.5, z: 0 }, 'ΤΕΛΕΦΕΡΙΚ': { x: CABLE.a[0], z: 0 }, 'ΟΡΟΠΕΔΙΟ': { x: -124, z: 0 }, 'ΠΥΡΓΟΣ': TOWER };
    for (const [x, y, z, face, names] of [[60.7, PLAT.y, -6.2, Math.PI / 2, ['ΑΣΑΝΣΕΡ', 'ΤΕΛΕΦΕΡΙΚ', 'ΟΡΟΠΕΔΙΟ', 'ΠΥΡΓΟΣ']]]) {
      const fx = Math.sin(face), fz = Math.cos(face);
      put(M.milestone(), x, y, z, face); solids.push(circle(x, z, .36, y, y + 1.2, hide)); shade.box(x - .14, x + .14, z - .4, z + .4, y, y + 1.2);
      game.writing({ at: { x: x + fx * .15, y: y + .62, z: z + fz * .15 }, face, w: .74, h: 1.14, ground: '#f4ece0', ink: '#2f5fa8', fine: 120, draw(pen) {
        pen.text('ΝΑΙΟΧΙ', .37, .13, { size: .17 }); pen.line?.([[.08, .25], [.66, .25]], { line: .012 });
        names.forEach((name, i) => {
          const to = WHERE[name], yy = .38 + i * (names.length > 4 ? .16 : .2), ahead = -(to.x - x) * fx - (to.z - z) * fz, right = (to.x - x) * fz - (to.z - z) * fx, a = Math.abs(ahead) > Math.abs(right) ? [0, ahead > 0 ? -1 : 1] : [right > 0 ? 1 : -1, 0];
          pen.arrow([[.09 - a[0] * .05, yy - a[1] * .05], [.09 + a[0] * .05, yy + a[1] * .05]], { line: .02, tip: .055 });
          pen.text(name, .17, yy, { size: .098, align: 'left' }); pen.text(String(Math.round(Math.hypot(to.x - x, to.z - z) / 10) * 10), .71, yy, { size: .098, align: 'right' });
        });
      } });
    } }

  /* ---------- What the air carries: pennants on what stands highest, birds over the quarry.
     One picture for all of it, moved eight times a second, as everything here moves ---------- */
  const air = (() => {
    const FLAGS = [[SHAFTS.x0 + 1.5, SHAFTS.roof + .7, 0], [LIFT.pit[0] + 2.5, LIFT.roof + 1.3, 0], [-120, Y3 + 7.1, 0], [STATION.x, STATION.tall + 2.1, STATION.z]];
    const BIRDS = Array.from({ length: 6 }, (_, i) => ({ r: 26 + i * 5.5, h: 34 + (i * 7) % 11, a: i * 1.9, v: .11 + (i % 3) * .03, cx: 10 - i * 9, cz: -18 + (i % 2) * 14 }));
    const n = FLAGS.length * 3 + BIRDS.length * 6, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); mesh.name = 'air'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
    for (const [x, y, z] of FLAGS) b.add(M.bar(x - .04, x + .04, y, y + 2.3, z - .04, z + .04, 'y'), mat.plain, { tint: C.ink, light: 'sun' });
    const red = new THREE.Color(C.red), dark = new THREE.Color('#3a2c44');
    let k = 0; const v = (x, y, z, r, g, bl) => { pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; col[k] = r; col[k + 1] = g; col[k + 2] = bl; k += 3; };
    function draw(time) {
      k = 0;
      for (const [i, [x, y, z]] of FLAGS.entries()) { const w = Math.sin(time * 5 + i * 2), u = Math.sin(time * 3.1 + i); v(x + .04, y + 2.25, z, red.r, red.g, red.b); v(x + .04, y + 1.55, z, red.r * .8, red.g * .8, red.b * .8); v(x + 1.5, y + 1.86 + w * .12, z + u * .32, red.r, red.g, red.b); }
      for (const [i, q] of BIRDS.entries()) { const a = q.a + time * q.v, x = q.cx + Math.cos(a) * q.r, z = q.cz + Math.sin(a) * q.r, y = q.h + Math.sin(a * 3) * 1.5, tx = -Math.sin(a), tz = Math.cos(a), up = Math.sin(time * 9 + i * 1.7) > 0 ? .35 : -.2;
        for (const s of [-1, 1]) { v(x + tx * .35, y, z + tz * .35, dark.r, dark.g, dark.b); v(x - tx * .25, y, z - tz * .25, dark.r, dark.g, dark.b); v(x - tz * s * .9, y + up, z + tx * s * .9, dark.r, dark.g, dark.b); } }
      geo.attributes.position.needsUpdate = true;
    }
    for (let i = 0; i < n * 3; i++) col[i] = 1; draw(0); geo.attributes.color.needsUpdate = true;
    let last = -1; return { tick(time) { const f = Math.floor(time * 8); if (f !== last) { last = f; draw(f / 8); } } };
  })();

  /* ---------- Poles and wires: they come from the plain and go up to the plateau, and on to the Tower ---------- */
  const TOP = T.POLE - .56, wires = [], POLES = { a: [62, 23.4, 0], b: [32.6, 23.4, 0], c: [6.4, 23.4, 0], d: [-19.4, 5.6, Y1], e: [-54, 21.5, Y2 - .15], f: [-78, 21.5, Y2 - .15] };
  const tie = (name, s = 0) => { const [x, z, y, turn = 0] = POLES[name]; return [x + Math.sin(turn) * .65 * s, y + TOP, z + Math.cos(turn) * .65 * s]; };
  for (const [x, z, y, turn = 0] of Object.values(POLES)) { thinly(T.pole(turn), x, y, z); solids.push(circle(x, z, .12, y, y + T.POLE, hide)); shade.box(x - .1, x + .1, z - .1, z + .1, y, y + T.POLE).box(x - .1, x + .1, z - .8, z + .8, y + T.POLE - .7, y + T.POLE - .5); }
  const hang = (a, c, sag = .5, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; });
  const span = (p, q, sag = .6) => { for (const s of [-1, 1]) wires.push(hang(typeof p === 'string' ? tie(p, s) : p, typeof q === 'string' ? tie(q, s) : q, sag)); };
  for (const [p, q] of [[[E + 6, 6.4, 23.4], 'a'], ['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', [-114, Y3 + 5.6, 8]]]) span(p, q);

  /* ---------- Lanterns: nine plain ones along the way, from the yard of the station to the second stairs. They burn always ---------- */
  const LAN = [[37.6, 3.4, 0], [30.4, 3.4, 0], [8.6, -3.4, 0], [1.2, 3.4, 0], [9.4, 14.6, 0], [-8.4, 14.3, Y1], [-21.4, 14.3, Y1], [-32, 14.2, 14], [-42.8, 14.2, 19]].map(([x, z, y]) => ({ x, y, z }));
  const haloMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; })();
  const halo = (x, y, z, size, colour = C.glow, parent = scene) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: colour, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.visible = false; parent.add(s); return s; };
  const bright = (sh, colour, x, y, z) => { const k = batch(), g = new THREE.Group(); k.add(sh, mat.plain, { tint: colour, lit: false }); g.add(k.build()); g.position.set(x, y, z); g.visible = false; scene.add(g); return g; };
  for (const l of LAN) { thinly([...T.lamp(), ...T.lampGlass(true)], l.x, l.y, l.z); solids.push(circle(l.x, l.z, .12, l.y, l.y + 4.2, hide)); shade.box(l.x - .07, l.x + .07, l.z - .07, l.z + .07, l.y, l.y + 3.3).box(l.x - .3, l.x + .3, l.z - .3, l.z + .3, l.y + 3.3, l.y + 4.2); }
  const line = new THREE.LineBasicMaterial({ color: C.ink, fog: false }), asLines = list => list.flatMap(w => w.slice(1).flatMap((p, i) => [...w[i], ...p]));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(asLines(wires), 3)); const m = new THREE.LineSegments(g, line); m.name = 'wires'; m.matrixAutoUpdate = false; scene.add(m); }

  /* ---------- What moves ---------- */
  const moving = new Set();
  const glide = (v, speed, show) => { const g = { v, to: v, speed, set(to, now) { g.to = to; if (now) { g.v = to; show(to); moving.delete(g); } else moving.add(g); }, step(dt) { const d = g.to - g.v, s = g.speed * dt; g.v = Math.abs(d) <= s ? g.to : g.v + Math.sign(d) * s; show(g.v); return g.v === g.to; } }; show(v); return g; };
  const solid = (s, yes) => { const i = solids.indexOf(s); if (yes && i < 0) solids.push(s); else if (!yes && i >= 0) solids.splice(i, 1); else return; world.grid = null; };

  /* ---------- The two lifts, stuck for good: each car hangs between two storeys on its rope, and every door is shut ---------- */
  { const rope = (x, z, y, top) => thinly([M.P(M.bar(-.03, .03, y, top, -.03, .03, 'yY'), C.ink, false)], x, 0, z), mid = (LIFT.x0 + LIFT.x1) / 2;
    for (const [z, y] of [[SHAFTS.left, SHAFTS.stuck], [SHAFTS.right, SHAFTS.held]]) { put(M.car(2.8, 2.6), -3.5, y, z); rope(-3.5, z, y + 2.9, SHAFTS.roof); }
    put(M.car(3.5, 3), mid, LIFT.held, 0); rope(mid, 0, LIFT.held + 2.9, LIFT.roof);
    for (const [w, x, y, z] of [[2.8, SHAFTS.x1 - .04, 0, SHAFTS.left], [2.8, SHAFTS.x1 - .04, 0, SHAFTS.right], [2.8, SHAFTS.x0 + .04, Y1, SHAFTS.left], [2.8, SHAFTS.x0 + .04, Y1, SHAFTS.right], [3, LIFT.x1 + .04, Y1, 0], [3, LIFT.x0 - .04, Y2, 0]]) {
      put(M.grille(w), x, y, z); solids.push(box(x - .1, x + .1, z - w / 2, z + w / 2, y, y + 2.5, { barrier: 'lift' })); } }
  /* The gate of the landing up at the rim, where the cabin comes in: shut. One rides on from there (land/ride.js). */
  put(M.hatch(2.6), -110.2, Y3, 0); solids.push(box(-110.3, -110.1, -1.3, 1.3, Y3, Y3 + 1.1, { cam: false, barrier: 'cabin' }));
  b.add(M.bar(-2.2, 2.2, -.36, .36, -.07, -.01), mat.plain, { at: pose(HALL.x1 + .1, Y3 + 4.75, 0, Math.PI / 2), tint: C.blue, line: true }); word('ΤΕΛΕΦΕΡΙΚ', HALL.x1 + .12, Y3 + 4.75, 0, Math.PI / 2, 4, .5);
  word('ΚΑΘΡΕΦΤΕΣ', MIRRORS.x - 1.3, 3.3, MIRRORS.z + MIRRORS.d / 2 + .23, 0, 2.8, .4); word('ΚΑΘΡΕΦΤΕΣ', MIRRORS.crate.x + .04, PLAT.y + .62, MIRRORS.crate.z + .48, .08, 1.05, .17); word('ΓΙΑ ΤΟΝ ΦΑΡΟ', MIRRORS.crate.x + .04, PLAT.y + .42, MIRRORS.crate.z + .48, .08, 1.05, .15);

  /* ---------- Lamps: on the towers of the lifts, on the upper wheel, under the roof of the platform. All of them and the nine lanterns are one thing to draw ---------- */
  const LAMPS = [[SHAFTS.x1 + .3, SHAFTS.roof + .4, -3.6], [SHAFTS.x1 + .3, SHAFTS.roof + .4, 3.6], [LIFT.x1 + 1, LIFT.roof + .8, -2.4], [LIFT.x1 + 1, LIFT.roof + .8, 2.4], [HIGH, ropeY(HIGH) + 1.1, -.9], [HIGH, ropeY(HIGH) + 1.1, .9], [78, PLAT.y + 3, -5.2]];
  const lampGlass = (() => { const k = batch(), g = new THREE.Group(); for (const [x, y, z] of LAMPS) k.add(block(x - .22, x + .22, y - .22, y + .22, z - .22, z + .22, { size: 0 }), mat.plain, { tint: '#ffd98a', lit: false }); g.add(k.build()); g.name = 'lamps'; scene.add(g); return g; })();
  const glow = createGlow(LAN.length + LAMPS.length); glow.mesh.name = 'mountain glow'; scene.add(glow.mesh);
  LAN.forEach((l, i) => glow.set(i, { x: l.x, y: l.y + 3.62, z: l.z, r: 1.15, least: .009, colour: C.glow }));
  const lights = on => { lampGlass.visible = !!on; LAMPS.forEach(([x, y, z], i) => glow.set(LAN.length + i, { x, y, z, r: 1.7, least: .011, colour: '#ffd98a', on: !!on })); };
  lights(false);

  /* ---------- The pieces of the place, each in a file of its own and made by a hand of its own: bridge.js yard.js deck.js life.js ----------
     create…(kit) → { api, points, update(dt, time, who) }: api is laid into room, points into room.points (granny, despo … two deep). They are made here, before the batches
     are closed and before the shadows are drawn: what stands still goes into the batches, only what moves is a thing().
       put(parts, x, y, z, turn, size, { small })   parts of props.js (M) or of the coast (T) that stand still     b.add(shape, material, { at, tint, line, light, small })   one shape
       thinly(parts, x, y, z, turn)   poles, rails, lamps: they do not stop the camera and vanish before the lens     thing(parts, x, y, z, turn, parent, inShade) → group   it moves
       paved fence parapet blocks flight stone pile gallery mass level face cliff hole cut flatTop   the land and what lies on it, as this file uses them      shade   the shadows on the ground (look.js):
                                      they lie on the ground of the land, on the platform, on the water of the ravine, and at y 24 inside DECK
       glide(value, speed, show) → { set(to, now), v }   a number that goes there by itself, a little in every frame     solid(box, yes)   it is there for the feet or not
       halo(x, y, z, size, colour, parent)  bright(shape, colour, x, y, z)   a light that is not lit until .visible      word(text, x, y, z, face, w, h, on)   white letters
       solids, hide ({ cam: false })     room   the finished room, for calls from one piece to another once everything is there     heard(what, { x, y, z })   a sound is due
       RAVINE TRACK TRAIN PLAT SHAFTS LIFT STAIRS STAIRS2 BENCHES DECK CABLE, ropeY(x)   the measures at the head of this file, and how high the rope of the cable car is at x */
  const kit = {
    game, scene, world, solids, hide, mat, T, M, C, b, shade, put, thinly, thing, paved, fence, parapet, blocks, flight, stone, pile, gallery, mass, level, face, cliff, hole, cut, flatTop, glide, solid, halo, bright, word,
    Y1, Y2, Y3, SEA, CLIFF1, CLIFF2, RAVINE, TRACK, TRAIN, PLAT, SHAFTS, LIFT, STAIRS, STAIRS2, BENCHES, DECK, CABLE, ropeY, room: null, heard: (what, at) => kit.room?.heard?.(what, at)
  };
  const pieces = [createBridge, createYard, createDeck, createLife].map(make => make(kit)), given = {};
  for (const { points: theirs = {} } of pieces) for (const [name, more] of Object.entries(theirs)) given[name] = given[name] && !('x' in more) ? { ...given[name], ...more } : more;   /* granny has places in three of them */

  /* ---------- Books: one on the bench of the platform, one on a block where the ground of Δέσπω begins, one on the bench of the deck ---------- */
  stone(38.6, -4.7, 1.2, .55, .8, .12);
  const BOOKS = { stack: { x: 62.1, y: PLAT.y + .47, z: -6.3, turn: .3 }, grammars: { x: 38.6, y: .55, z: -4.7, turn: -.25 },
    which: given.bookWhich ?? (given.bench ? { x: given.bench.x + Math.cos(given.bench.yaw ?? 0) * .62, y: given.bench.y + .47, z: given.bench.z - Math.sin(given.bench.yaw ?? 0) * .62 } : { x: -54, y: Y2 + .4, z: 19.6 }) };
  if (!given.bookWhich && !given.bench) stone(-54, 19.6, 1.1, .55, .8, -.1, Y2 - .15);
  for (const k of Object.values(BOOKS)) { k.g = thing(T.book(), k.x, k.y, k.z, k.turn ?? -.2); k.glint = halo(k.x, k.y + .25, k.z + .06, .9, '#fff3c8'); }

  const built = b.build(); built.g.name = 'land'; scene.add(built.g);
  { const g = mouths.build(); g.name = 'gallery lamps'; scene.add(g);
    const pos = [], uv = []; for (const [x, y, z] of glowing) for (const [dz, dy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, -1, 0, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { pos.push(x, y + dy * 1.7, z - dz * 1.7); uv.push(u, v); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: haloMap, color: '#ffc46a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); m.name = 'gallery glow'; m.matrixAutoUpdate = false; m.renderOrder = 2; scene.add(m); }
  /* The shadows, laid on the ground at the height it has there. Nothing lies over the holes, and the stairs have their own light. */
  const inside = (r, x, z) => x > r[0] && x < r[1] && z > r[2] && z < r[3];
  const groundAt = (x, z) => [shaftL, shaftR, LIFT.pit, notch].some(r => inside(r, x, z)) ? null : inside([PLAT.x0, PLAT.x1, PLAT.z0, PLAT.z1], x, z) ? PLAT.y : inside([DECK.x0, DECK.x1, DECK.z0, DECK.z1], x, z) ? Y2 : levelAt(x, z);
  scene.add(shade.mesh(groundAt, { x: [RAVINE.x0, RAVINE.x1, BENCHES[0][0], BENCHES[0][1], CLIFF1, CLIFF2, RIM, PLAT.x0, PLAT.x1, DECK.x0, DECK.x1, SHAFTS.x0, SHAFTS.x1, LIFT.pit[0], LIFT.pit[1], notch[0]], z: [PLAT.z0, PLAT.z1, DECK.z0, DECK.z1, BENCHES[0][2], -3.3, -.5, .5, 3.3, LIFT.pit[2], LIFT.pit[3], -1.3, 1.3] }));
  const lightAt = (x, z) => shaded(x, levelAt(x, z) + 1) || !shade.at(x, z) ? .3 : 1;

  /* ---------- Where things are ---------- */
  const W = -Math.PI / 2, at = ({ x, y, z }) => ({ x, y, z });
  const points = {
    arrive: { x: train.door().x, y: PLAT.y, z: PLAT.z1 - 1.9, yaw: W },
    lift: { x: -.4, y: 0, z: 0, yaw: W }, stairsFoot: { x: 8.9, y: 0, z: 11, yaw: W }, stairsTop: { x: -7.2, y: Y1, z: 11, yaw: W }, bigLift: { x: -46.3, y: Y1, z: 0, yaw: W },
    stairs2Foot: { x: STAIRS2.tops[0] + STAIRS2.n * TREAD + .9, y: Y1, z: 11, yaw: W }, stairs2Top: { x: CLIFF2 - 1.3, y: Y2, z: 11, yaw: W }, landing: { x: BENCHES[0][1] - 1.5, y: 14, z: 17, yaw: -W }, landing2: { x: BENCHES[1][1] - 1.5, y: 19, z: 17, yaw: -W },
    granny: { stairs: { x: 9.1, y: 0, z: 7.8, yaw: 2.8 }, terrace: { x: -9.6, y: Y1, z: 13.6, yaw: 2.2 } },
    bookStack: at(BOOKS.stack), bookGrammars: at(BOOKS.grammars), bookWhich: at(BOOKS.which),
    upper: { x: -112.6, y: Y3, z: 0, yaw: W }, west: { x: HALL.x0 - 1.5, y: Y3, z: 0, yaw: W }
  };
  for (const k of ['tower', 'plateau', 'peak', 'silo', 'village', 'lighthouse']) points[{ silo: 'plain', village: 'coast' }[k] ?? k] = far.point(k);
  points.sun = { x: -900, y: 80, z: 0 };
  for (const [name, more] of Object.entries(given)) points[name] = points[name] && !('x' in more) ? { ...points[name], ...more } : more;

  const room = {
    scene, world, lightAt, points, far, train, lanterns: LAN, ravine: RAVINE, track: TRACK,
    spawn: { x: points.arrive.x, y: PLAT.y, z: points.arrive.z, yaw: W, look: W, pitch: .02 },
    exits: { plain: { x: train.door().x, z: PLAT.z1 - .5, w: 1, d: 1 }, plateau: { x: HALL.x0 - 1.4, z: 0, w: 1.4, d: HALL.z * 2 } },
    book(id, there) { const k = BOOKS[id]; if (k) { k.g.visible = !!there; if (!there) k.glint.visible = false; } return room; },
    lights(on) { lights(on); return room; },
    update(dt, time, who) {
      far.tick(time); air.tick(time); ravine.tick(who); train.update(dt, time, who);
      const beat = Math.floor(time * 3); mat.water.map.offset.set(beat * .006 % 1, beat * .0025 % 1);
      /* what is small is not drawn from the other end of the quarry: from the level of the cable car and above nothing small of the floor, from the floor nothing small up there */
      if (who) { const x = who.x, y = who.y, see = { east: x > -60, mid: x > -100, west: x < -30 || y > 12 }; for (const [name, part] of Object.entries(built.parts)) { const [land, kind] = name.split(' '); if (kind !== 'big') part.visible = see[land]; } }
      for (const g of moving) if (g.step(dt)) moving.delete(g);
      for (const piece of pieces) piece.update?.(dt, time, who);
      const clock = time % 4;
      for (const k of Object.values(BOOKS)) { const on = k.g.visible && clock < .5; k.glint.visible = on; if (on) { k.glint.material.opacity = Math.sin(clock / .5 * Math.PI); k.glint.position.y = k.y + .08 + clock * .5; } }
    }
  };
  for (const { api = {} } of pieces) for (const [name, what] of Object.entries(api)) room[name] = room[name] && typeof what === 'object' && typeof room[name] === 'object' ? Object.assign(room[name], what) : what;
  return kit.room = room;
}
