/* The land of the mountain (docs/places/mountain.md, 3 and 4): a quarry cut in three steps into violet rock. The platform where the train of the
   plain stops, the road of the quarry, the well with its hoist, the yard of the stonemason, the first cliff with the lift of the two shafts and
   the stairs beside it, the first terrace, the great lift in its pit, the deck of the cable car on the second cliff, and the upper station on the
   rim of the plateau. Ground with true heights, what is solid, and everything that stands there except the machines (land/stacker.js, land/slab.js,
   land/pile.js) and the people. How it looks: look.js. The things themselves: props.js. Sky, sun and all that is far: createCountry (land/country.js).
   x east, z south, y up. Quarry y 0 (the platform .5), terrace y 9, deck of the cable car y 24, plateau y 46, sea y −4. The sun is in the west.

     const room = createRoom(game)        index.js: { scene: room.scene, world: room.world, lightAt: room.lightAt, spawn: room.spawn, … }
       room.scene  room.world { solids, surface, floor }  room.lightAt(x, z)  room.far (what createCountry gave: far.point(id), far.sun(k), far.show(id, yes))
       room.update(dt, time, who)         every frame: whatever moves here moves by itself, to where the calls below send it
       room.spawn  { x, y, z, yaw, look, pitch }   on the platform at (72, −3), beside the door of the wagon, looking west up the three steps of the quarry
       room.exits  { plain: { x, z, w, d }, plateau: { x, z, w, d } }   inside the wagon (one walks in through its door), and the west door of the hall
                                          of the upper station. index.js says where to. Whoever arrives by train is put at points.arrive, not at (72, 0)

   WHERE THINGS ARE   room.points, each { x, y, z } and yaw where somebody who stands there looks. y: the ground there, or the thing itself if hands go there
       arrive telescope                      the platform. telescope: where one stands to look through it (it looks west)
       granny { station, hoist, floor, yard, road, shafts, bench, terrace, lift, slab, deck, lever, upper }   where she stands in each moment
       despo  bookGrammars                   the yard: the stonemason at her block, the first book on her workbench under the roof
       hoist  hoistDown hoistUp  hoistGate   the middle of the hoist's platform, its two levers ΚΑΤΩ and ΠΑΝΩ (they ride with it: add room.cars.hoist.y to
                                             their y), its gate (south)
       wagon crane                           the road: the wagon that stopped on its rail (24, 1), the block that hangs from the crane
       stavros  shaftsLever  bookStack  leftDoor rightDoor   inside the left car as it is stuck, the lever that tries the two shafts (3, 3), the seat of the
                                             right car with the second book, the two doors on the ground
       stairsFoot stairsTop  telescope2      (8.8, 11) and (−7.2, 11). telescope2 (−20.3, 8): where one stands at the second one, which looks east to the bay
       mitsos { lift, deck }  eleftheria { lift, deck, upper }  liftLever (−46.2, 3.7)  liftDoor (on the terrace)  liftTop (on the deck)  liftLine
       deckLever (−54, −1.8)  switch (−72, 0)  cabin (−77, 0: inside it, below)  cabinTop (−108.6, 0: inside it, above)  booth  bookWhich (its sill)
       upper (−112.6, 0)  west (the first step beyond the hall)
       tower plateau peak plain coast lighthouse sun      far away, at their true place, for telescopes and s.look
     room.sights   [{ from, at }…] four pictures for the first five seconds: up the road, up the terrace to the great lift, the cable car that hangs
                   still, and the car that is stuck half in the ground
     room.floors   { hoist, cargo, door }: where an automaton lies. Each { x, z, y, discs: [[x, z]…], pile: { x, z, y, face } | null, post: { x, z, face, tall },
                   poles: {}, frame: { yaw } }: swept pale stone is left empty there. Discs r 1.7, 6.5 m apart, as mountain.md has them
     room.slabs    { yard, shafts, lift }: { x, z, y, face, free: [x0, x1, z0, z1], bench: { x, z, long, along }, heap }: all three look south, to whoever comes, and
                   `free` is the paving of cut stone kept empty for slab, bench and stones. I build none of them
     room.lanterns [21 of { x, y, z, face, road: 'road' | 'stairs' | 'terrace' | 'deck' | 'upper' }] in the order of mountain.md, 6. They have no wires
     room.boards   { hoist, shafts, lift, cargo, door, cabin, yard }: { x, y, z, face, w, h } of a blue board that stands there empty, to write on with
                   game.writing({ at, face, w, h, … }).   room.sign(id, lines) writes lines on it, one under the other ([]: nothing). yard says ΛΙΘΟΞΟΕΙΟΝ
                   room.sign(id, lines, { word, by, parts, last })   beside the lines the way of a lift that reads this word, step by step, with the red line through
                   it. by: { a: -1, b: 1 }. parts: how many letters the first piece has, then the two pieces have two colours. last: a line along the bottom
     room.cars     { hoist, left, right, big }: { x, z, floor: metres for one storey, low, top, home, y } y: where its floor is now. hoist: 0 down to −12 in
                   storeys of 3. left and right (the two shafts, the left one is the southern): −7.5 to 9 in storeys of 2.5, the ground is 0, the left
                   one is stuck at −1.25. big: 1.5 to 24 in storeys of 2.5, the red line (the terrace) is 9. Also WELL, SHAFTS, LIFT, STAIRS, DECK, CABLE

   WHAT MOVES   each call starts a movement that update() finishes, and returns room. With { now: true } as the last argument it is there at once.
                Nothing here plays a sound or remembers anything. Whoever stands in a car goes with it (tried at 60 and at 10 frames a second).
       room.car(id, y, { now, secs })   the floor of a car goes to height y (metres). secs: how long for one storey (.9 if nobody said)
       room.moving(id)                  true while that car, or 'cabin', is on its way
       room.door(id, open)              'hoist' its gate · 'left' 'right' the doors on the ground (east) · 'leftTop' 'rightTop' on the terrace (west) ·
                                        'big' on the terrace (east) · 'bigTop' on the deck (west) · 'cabin' its half door and the gate of the landing
                                        where it stands. A door opens only while its car stands still behind it, and shuts by itself when the car
                                        leaves: nobody steps into an empty shaft. Shut, it is solid (barrier with the same name, for on.insist)
       room.lever(name, pulled)         'hoistDown' 'hoistUp' 'shafts' 'lift' 'deck': lever(name) alone is one pull that comes back by itself
       room.dust(k)                     1: stone dust lies heaped round the floor of the hoist. 0: blown away. (Over the drawing itself: the floor's own)
       room.cabin(k, { now, secs })     the cable car on its rope: 0 at the deck, 1 at the upper station. secs: for the whole way (30)
       room.cabinAt()                   { x, y, z, k }: the middle of its floor now. Its back wall pushes whoever rides along
       room.switch('both' | 'either' | null)   the switch of the cabin: its handle leans to ΝΑΙ ΚΑΙ ΑΠΟ ΤΑ ΔΥΟ or to ΝΑΙ ΕΣΤΩ ΑΠΟ ΤΟ ΕΝΑ (both are written
                                        beside it). null: upright, as it was found
       room.wire(name, on)              'shafts' 'lift' 'switch': the wire to the Tower. false: it hangs down dead
       room.lantern(i, on)              the 21 lanterns          room.lights(on)   the lamps of the towers, the wheels and the platform
       room.book(id, there)             'grammars' 'stack' 'which': false when it has been taken
       room.redLine(on)                 the red line on the tower of the great lift glows (it is always painted there)

   NOT AS docs/places/mountain.md HAS IT, because the map of the country (land/country.js) and the feet say otherwise
       The track of the plain comes in along z 0, so the train stands there and the platform is north of it: x 60 to 84, z −7 to −1.45, half a metre high.
       The first cliff is at x −5 and the two shafts are in it (x −5 to −2). The second cliff is at x −52, and the great lift stands in a pit of the terrace
       before it (x −52 to −47): one sees the car below the red line. The stairs are 4 m wide (z 9 to 13). The deck ends at x −75.6 and the cabin hangs
       beyond it. The rim of the plateau is at x −107: the cabin lands in a notch there, before a forecourt (x −116 to −107) and the hall (x −124 to −116).
       The lever of the deck is at (−54, −1.8), not before the door of the lift. The Tower is seen from the platform, over the plateau, as the map has it. */
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { createCountry } from '../land/country.js';
import { createBridge } from './bridge.js';
import { createDeck } from './deck.js';
import { createLife } from './life.js';
import { C, LONG, bake, createLook, createShade, force, levelAt, shaded, split } from './look.js';
import { createProps } from './props.js';
import { createYard } from './yard.js';

const TAU = Math.PI * 2, Y1 = 9, Y2 = 24, Y3 = 46, SEA = -4, N = -34, S = 30, E = 100, CLIFF1 = -5, CLIFF2 = -52, RIM = -107, WEST = -130;
/* ---------- The measures (docs/places/mountain.md, 3) ---------- */
export const WELL = { x: 44, z: 14, w: 3.6, low: -12, floor: 3 };
export const SHAFTS = { x0: -5, x1: -2, left: 1.9, right: -1.9, low: -7.5, stuck: -1.25, floor: 2.5, roof: 16 };
export const LIFT = { x0: -52, x1: -48.5, pit: [-52, -47, -3, 3], low: 1.5, line: Y1, top: Y2, floor: 2.5, roof: 36 };
export const STAIRS = { x0: -6, x1: 8, z0: 9, z1: 13, n: 45, rise: .2 };
export const DECK = { x0: -75.6, x1: -52, z0: -11, z1: 11, y: Y2 };
export const CABLE = { a: [-77, Y2], b: [-108.6, Y3], hang: 6.6 };
/** How high the stairs are at x. */
export const stairY = x => x >= STAIRS.x1 ? 0 : x <= STAIRS.x0 ? Y1 : STAIRS.rise * (Math.floor((STAIRS.x1 - x) / ((STAIRS.x1 - STAIRS.x0) / STAIRS.n)) + 1);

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
  const thinly = (parts, x, y, z, turn = 0) => { const m = pose(x, y, z, turn); for (const p of parts) { const s = placed(p.s, m); lay(pileOf(s, 'thin'), s, mat[p.m === 'sheet' ? 'thinSheet' : 'thin'], null, { tint: p.tint, line: p.line }); } };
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

  /* ---------- The land: three steps and the rim ---------- */
  const wellR = [WELL.x - WELL.w / 2, WELL.x + WELL.w / 2, WELL.z - WELL.w / 2, WELL.z + WELL.w / 2], shaftL = [SHAFTS.x0, SHAFTS.x1, .5, 3.3], shaftR = [SHAFTS.x0, SHAFTS.x1, -3.3, -.5];
  const notch = [-110.2, RIM, -1.3, 1.3], stairNotch = [STAIRS.x0, CLIFF1, STAIRS.z0, STAIRS.z1];
  level(cut([CLIFF1, E, N, S], [wellR, shaftL, shaftR]), 0, 'floor', '#ffffff');
  hole(wellR, 0, WELL.low); hole(shaftL, 0, -8); hole(shaftR, 0, -8);
  level(cut([CLIFF2, CLIFF1, N, S], [LIFT.pit, stairNotch]), Y1, 'floor', '#fff4ec');
  hole(LIFT.pit, Y1, LIFT.low);
  level([[RIM, CLIFF2, N, S]], Y2 - .15, 'floor', '#f8ecee');
  level(cut([WEST, RIM, N - 16, S + 16], [notch]), Y3, 'floor', '#efe6f2');
  hole(notch, Y3, Y3 - 1.2, 'E');
  /* The three cliffs, as the saw left them, and what of them looks at the sea. */
  cliff('E', N, STAIRS.z0, CLIFF1, 0, Y1); cliff('E', STAIRS.z1, S, CLIFF1, 0, Y1); face('S', STAIRS.x0, CLIFF1, STAIRS.z0, 0, Y1); face('N', STAIRS.x0, CLIFF1, STAIRS.z1, 0, Y1);
  cliff('E', N, S, CLIFF2, Y1, Y2, 2.2); cliff('E', N - 16, -1.3, RIM, Y2 - .15, Y3, 3); cliff('E', 1.3, S + 16, RIM, Y2 - .15, Y3, 3); face('E', -1.3, 1.3, RIM, Y2 - .15, Y3 - 1.2);
  face('S', CLIFF1, E, S, SEA - 1, 0, '#ffffff', 'rock'); face('S', CLIFF2, CLIFF1, S, SEA - 1, Y1, '#ffffff', 'rock'); face('S', RIM, CLIFF2, S, SEA - 1, Y2, '#ffffff', 'rock'); face('S', WEST, RIM, S + 16, SEA - 1, Y3, '#ffffff', 'rock'); face('E', S, S + 16, RIM, SEA - 1, Y3, '#ffffff', 'rock');
  shade.box(CLIFF1 - 1, CLIFF1, N, S, 0, Y1).box(CLIFF2 - 1, CLIFF2, N, S, Y1, Y2).box(RIM - 1, RIM, N, S, Y2 - .15, Y3);
  /* The wall in the north goes up into the foot of the peak in buttresses of uneven height: each has a west side that the sun strikes. */
  { const wall = (x0, x1, y, list) => { let x = x0; for (const [w, h1, h2, h3] of list) { const a = x, c = Math.min(x1, x + w); x = c; mass(a, c, -40, N, y, y + h1, { sides: 'EWS', cast: false }); mass(a, c, -47, -40, y + h1, y + h2, { sides: 'EWS', cast: false, solid: false }); mass(a, c, -58, -47, y + h2, y + h3, { sides: 'EWS', cast: false, solid: false }); } };
    wall(CLIFF1, E + 10, 0, [[17, 8, 15, 27], [14, 5, 17, 24], [22, 9, 13, 29], [12, 6, 18, 23], [20, 10, 16, 30], [16, 7, 12, 22], [14, 4, 9, 15]]);
    wall(CLIFF2, CLIFF1, Y1, [[13, 8, 17, 26], [18, 6, 13, 30], [16, 9, 16, 24]]);
    wall(RIM, CLIFF2, Y2 - .15, [[20, 8, 13, 20], [17, 6, 15, 24], [18, 9, 18, 22.15]]); }
  mass(WEST, RIM, -62, N - 16, Y3, Y3 + 10, { sides: 'ES', cast: false });
  /* Benches that were left standing at the foot of the cliffs: the steps by which the quarry went down. */
  mass(CLIFF1, CLIFF1 + 1.6, N, -9, 0, 3.2, { m: 'sawn', sides: 'ES' }); mass(CLIFF1, CLIFF1 + 1.2, 17, S, 0, 4.6, { m: 'sawn', sides: 'EN' }); mass(CLIFF2, CLIFF2 + 1.8, N, -13, Y1, Y1 + 5.2, { m: 'sawn', sides: 'ES' }); mass(CLIFF2, CLIFF2 + 1.4, 13.5, S, Y1, Y1 + 7.4, { m: 'sawn', sides: 'EN' });
  mass(RIM, RIM + 2.2, N, -16, Y2 - .15, Y2 + 8, { m: 'sawn', sides: 'ES' }); mass(RIM, RIM + 1.6, 15, S, Y2 - .15, Y2 + 11, { m: 'sawn', sides: 'EN' });
  /* Where they were still cutting: steps of rock in the back of the quarry and of the terrace, and the pillar that was left standing in the middle. */
  for (const r of [[13, 34, N, -23, 0, 3], [16, 29, N, -28, 3, 6.6], [-33, -15, N, -24, Y1, Y1 + 3.4], [-30, -20, N, -29, Y1 + 3.4, Y1 + 7]]) mass(...r, { m: 'sawn', sides: 'EWS' });
  mass(20.5, 27, 12.5, 17.5, 0, 2.4, { m: 'sawn' }); mass(22.2, 27, 13.6, 17.5, 2.4, 4.4, { m: 'sawn' }); mass(23.2, 26.4, 14.4, 17.2, 4.4, 7.6, { m: 'rock', solid: false }); mass(24, 25.8, 15, 16.8, 7.6, 9.4, { m: 'rock', solid: false });
  /* Dust of cut stone, blown over the floor: paler than what feet have trodden. */
  { let k = 7; const rnd = () => (k = k * 16807 % 2147483647) / 2147483647;
    for (const [x, z, r, y] of [[50, 4.6, 5, 0], [33, 8, 5.5, 0], [16, -8, 5, 0], [27, -14, 7, 0], [40, 26, 4.5, 0], [6, 22, 6, 0], [66, 9, 6, 0], [80, 16, 7, 0], [-13, 0, 6, Y1], [-24, 14, 6.5, Y1], [-30, -14, 6, Y1], [-40, 14, 6, Y1], [-90, 6, 9, Y2 - .15], [-86, -16, 8, Y2 - .15]])
      b.add(shape(tri => { const n = 11, p = Array.from({ length: n }, (_, i) => { const a = i / n * TAU, l = r * (.66 + rnd() * .34); return [x + Math.cos(a) * l * 1.3, z + Math.sin(a) * l * .8]; }); for (let i = 0; i < n; i++) { const [a, c] = p[i], [d, e] = p[(i + 1) % n], v = (x, z) => [x, y + .004, z, x / 4, -z / 4]; tri(v(x, z), v(d, e), v(a, c)); } }, { flat: true }), mat.floor, { tint: '#fffaf2', light: 'sun' }); }
  /* The stairs: 45 steps of cut stone, free beside the cliff and then through it. Always open. A string of stone runs along each side. */
  { const { x0, x1, z0, z1, n, rise } = STAIRS, tread = (x1 - x0) / n;
    for (let i = 0; i < n; i++) { const a = x1 - (i + 1) * tread, c = x1 - i * tread, y = rise * (i + 1); b.add(block(a, c, y - rise, y, z0, z1, { size: 2, skip: 'xyzZ' }), mat.cut, { tint: i % 2 ? '#ffffff' : '#f3e6dc' }); solids.push(box(a, c, z0, z1, -1, y)); }
    for (const [z, up] of [[z0, false], [z1, true]]) b.add(shape(tri => { const v = (x, y) => [x, y, z, x / 8, y / 8], P = [v(x1, 0), v(CLIFF1, 0), v(CLIFF1, rise * (x1 - CLIFF1) / tread + rise), v(x1, rise)]; if (up) { tri(P[1], P[0], P[3]); tri(P[1], P[3], P[2]); } else { tri(P[0], P[1], P[2]); tri(P[0], P[2], P[3]); } }, { flat: true }), mat.sawn);
    shade.cast([[CLIFF1, z0], [x1, z0], [x1, z1], [CLIFF1, z1]], 0, .2); for (let x = CLIFF1; x < x1; x += 2) shade.box(x, x + 2, z0, z1, 0, stairY(x + 2)); }

  /* ---------- Things that many places have ---------- */
  const small = { small: true };
  /** A cut block, or a pile of them, that stands on the ground: solid, with its shadow. */
  const stone = (x, z, w, h, d, turn = 0, y = 0, tint) => { put(M.stone(w, h, d, tint), x, y, z, turn, 1, small); if (y === levelAt(x)) solids.push(turned(x, z, w, d, turn, y, y + h)); shade.cast(turned(x, z, w, d, turn, 0, 1).points, y, y + h); };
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

  /* ---------- The platform and the train of the plain ---------- */
  const PLAT = { x0: 60, x1: 84, z0: -7, z1: -1.45, y: .5 };
  b.add(block(PLAT.x0, PLAT.x1, 0, PLAT.y, PLAT.z0, PLAT.z1, { size: 2, skip: 'y' }), mat.cut, { line: true }); solids.push(box(PLAT.x0, PLAT.x1, PLAT.z0, PLAT.z1, 0, PLAT.y)); shade.box(PLAT.x1 - .05, PLAT.x1, PLAT.z0, PLAT.z1, 0, PLAT.y);
  for (const [x0, x1, y] of [[59.2, 59.6, .17], [59.6, 60, .34]]) { b.add(block(x0, x1, 0, y, PLAT.z0, PLAT.z1, { size: 2, skip: 'yX' }), mat.cut, { tint: '#f3e6dc' }); solids.push(box(x0, x1, PLAT.z0, PLAT.z1, 0, y)); }
  far.show('train', false);
  put(M.train(PLAT.y), 72, 0, 0); put(M.buffer(), 58.6, 0, 0); shade.box(59.8, 66.8, -1.2, 1.2, 0, 2.7).box(64.4, 66.8, -1.2, 1.2, 2.7, 3.6).box(67.4, 76.6, -1.4, 1.4, 0, 3.3).box(77.4, 84.4, -1.4, 1.4, 0, 3.3);
  for (const z of [-.72, .72]) b.add(M.bar(58.6, E + 6, 0, .09, z - .05, z + .05, 'y'), mat.plain, { tint: C.rustDark });
  b.add(flatTop([58.9, E + 6, -1.05, 1.05], .012, 2), mat.ties, { light: 'sun' });
  solids.push(box(59.8, 66.8, -1.2, 1.2, 0, 3.7), box(67.4, 76.6, -1.45, 1.25, 0, PLAT.y, { surface: 'wood' }), box(67.4, 71.15, -1.3, -1.15, PLAT.y, 3.3, hide), box(72.85, 76.6, -1.3, -1.15, PLAT.y, 3.3, hide), box(67.4, 76.6, 1.15, 1.3, PLAT.y, 3.3, hide),
    box(67.4, 67.5, -1.25, 1.25, PLAT.y, 3.3, hide), box(76.5, 76.6, -1.25, 1.25, PLAT.y, 3.3, hide), box(67.3, 76.7, -1.4, 1.4, 3.1, 3.3, hide), box(77.4, 84.4, -1.25, 1.25, 0, 3.3));
  /* The station house, two storeys of cut stone behind the platform, with a roof on posts for whoever waits. The clock stopped at 7:12 with all the others. */
  const STATION = { x: 80.4, z: -9.7, w: 7, d: 5, tall: 6.9 };
  { const { x, z, w, d, tall } = STATION, on = (parts, side, u, y) => put(M.moved(parts, M.wallAt(w, d, side, u, y)), x, 0, z);
    put(M.house(w, d, tall, { rise: 2 }), x, 0, z); solids.push(box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, tall + 2)); shade.box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, 0, tall + 1);
    on(M.door(1.4, 2.6), 'S', -1.7, PLAT.y); on(M.pane(1.2, 1.5), 'S', 1.5, PLAT.y + 1); on(M.pane(1.1, 1.4), 'S', -1.7, PLAT.y + 3.9); on(M.pane(1.1, 1.4), 'S', 1.5, PLAT.y + 3.9); on(M.pane(1.1, 1.4), 'W', 0, PLAT.y + 3.9); on(M.pane(1.1, 1.5, { shutters: false }), 'W', 0, PLAT.y + 1);
    put(M.canopy(7.4, 3.3, 3.3), x, PLAT.y, -5.35); for (const s of [-1, 0, 1]) solids.push(circle(x + s * 3.5, -3.8, .12, PLAT.y, PLAT.y + 3.6, hide)); shade.box(x - 3.9, x + 3.9, -7, -3.6, PLAT.y + 3.5, PLAT.y + 3.8);
    b.add(block(x - w / 2, x + w / 2, 0, PLAT.y, PLAT.z0 - .2, PLAT.z0, { size: 2, skip: 'y' }), mat.cut); }
  put(T.bench(2), 80.6, PLAT.y, -6.2, 0, 1, small); solids.push(box(79.6, 81.6, -6.5, -5.95, PLAT.y, PLAT.y + .47, hide));
  put(T.clock(), 74.9, PLAT.y, -6.3); solids.push(circle(74.9, -6.3, .2, PLAT.y, PLAT.y + 3, hide)); shade.box(74.8, 75, -6.75, -5.85, PLAT.y, PLAT.y + 4.2);
  put(T.telescope(), 61, PLAT.y, -5.8, 0, 1, small); solids.push(circle(61, -5.8, .2, PLAT.y, PLAT.y + 1.4, hide));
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

  /* ---------- The road of the quarry, its rail, the wagon, the crane, cut stone ---------- */
  b.add(flatTop([4, 59, -2.6, 2.6], .01), mat.floor, { tint: '#fff1dc', light: 'sun' }); b.add(flatTop([-46, -6, -2.2, 2.2], Y1 + .01), mat.floor, { tint: '#fff1dc', light: 'sun' });
  for (const z of [.55, 1.45]) b.add(M.bar(9, 57.6, .01, .07, z - .04, z + .04, 'y'), mat.plain, { tint: C.rustDark, small: true });
  b.add(flatTop([9, 57.6, .2, 1.8], .012, 2), mat.ties, { light: 'sun' });
  put(M.wagon(), 24, 0, 1, 0, 1, small); solids.push(box(22.85, 25.15, .3, 1.7, 0, 1.3, hide)); shade.box(22.9, 25.1, .35, 1.65, .3, 1.3);
  put(M.crane(7, 5, 3), 17, 0, -11, -.3); solids.push(circle(17, -11, .9, 0, .25, hide), circle(17, -11, .25, 0, 7, hide)); shade.box(16.8, 17.2, -11.2, -10.8, 0, 7).beam([17, 3.8, -11], [12.2, 8.2, -9.5], .2).box(11.5, 13, -10.1, -8.9, 3.9, 5);
  for (const [x, z, w, h, d, turn, y = 0] of [[21.5, -10.5, 1.8, 1, 1.2, .1], [23.6, -10.9, 1.6, 1, 1.1, -.15], [22.5, -10.7, 1.5, .9, 1, .3, 1], [28.6, 14.2, 2, 1.1, 1.2, .2], [29.4, 16.6, 1.6, 1, 1.1, -.3], [33, -7.4, 2.6, 1.4, 1.5, .04], [33.1, -7.4, 2.4, 1.3, 1.4, -.05, 1.4], [29.8, -7.9, 2.6, 1.4, 1.5, -.07],
    [-18, 13.5, 2.4, 1.3, 1.4, .1, Y1], [-18.1, 13.5, 2.2, 1.2, 1.3, -.1, Y1 + 1.3], [-21, 14.2, 2.4, 1.3, 1.4, -.12, Y1], [-23.7, 15.4, 2.1, 1.2, 1.3, .1, Y1], [-14, -22, 2, 1.2, 1.3, .3, Y1], [-17, -23.5, 1.7, 1, 1.2, -.2, Y1]]) stone(x, z, w, h, d, turn, y);
  /* Blocks piled at the edge of the terrace, over the lift that should take them down: they stand in the last sun, and their shadow lies on the yard below. */
  pile(-7, -8.5, 8.4, 3, 2.6, Math.PI / 2, Y1, 1.2);

  /* ---------- The well and its hoist ---------- */
  put(M.headframe(WELL.w, 6.4), WELL.x, 0, WELL.z); for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) solids.push(circle(WELL.x + x * 3.1, WELL.z + z * 2.3, .2, 0, 3, hide));
  for (const s of [-1, 1]) shade.beam([WELL.x - 3.2, 0, WELL.z + s * 2.3], [WELL.x - .5, 6.4, WELL.z + s * 1.15], .26).beam([WELL.x + 3.2, 0, WELL.z + s * 2.3], [WELL.x + .5, 6.4, WELL.z + s * 1.15], .26); shade.box(WELL.x - .9, WELL.x + .9, WELL.z - 1.6, WELL.z + 1.6, 6.3, 6.6).box(WELL.x - .9, WELL.x + .9, WELL.z - .1, WELL.z + .1, 6.6, 8.3).box(WELL.x - .9, WELL.x + .9, WELL.z - 1.7, WELL.z + 1.7, 8.5, 8.7);
  for (const [x0, z0, x1, z1] of [[wellR[0] - .12, wellR[2] - .12, wellR[1] + .12, wellR[2] - .12], [wellR[0] - .12, wellR[2] - .12, wellR[0] - .12, wellR[3]], [wellR[1] + .12, wellR[2] - .12, wellR[1] + .12, wellR[3]]]) fence(x0, z0, x1, z1, 0);
  paved([37.4, 52.2, 16.6, 23.4], 0);

  /* ---------- The yard of the stonemason: her workshop, the plates she has cut, the road stones that wait to be taken away ---------- */
  paved([38, 54.6, -17.2, -7], 0, 'cut');
  put(M.shed(4.8, 3.6, 3.4, 1.3), 52.2, 0, -15.8); put(T.workbench(), 52.2, 0, -15.6, 0, 1, small); solids.push(box(51.1, 53.3, -16, -15.2, 0, .88, hide), box(49.8, 54.6, -17.6, -17.3, 0, 4.7), box(49.8, 50.1, -17.6, -15.5, 0, 4), box(54.3, 54.6, -17.6, -15.5, 0, 4), circle(49.9, -14.1, .12, 0, 3.4, hide), circle(54.5, -14.1, .12, 0, 3.4, hide));
  shade.box(49.6, 54.8, -17.8, -13.8, 3.3, 4.6).box(54.3, 54.6, -17.6, -15.5, 0, 3.6);
  stone(53.2, -9.2, 1.3, .85, .9, .1);
  for (let i = 0; i < 4; i++) put(M.stone(1.5, 1.9, .16), 39 + i * .1, 0, -15.4 + i * .42, Math.PI / 2 + .04 * i, 1, small);
  solids.push(box(38.6, 39.7, -16.3, -13.9, 0, 1.9, hide)); shade.box(38.7, 39.6, -16.2, -14, 0, 1.8); put(T.barrel(), 54, 0, -8, 0, 1, small); put(T.crateBox(.55), 40.2, 0, -8, .4, 1, small);
  for (const [x, z, turn] of [[41.6, -16.5, .1], [42.5, -16.6, -.06], [43.4, -16.5, .12]]) { put(M.marker(), x, 0, z, turn, 1, small); solids.push(circle(x, z, .22, 0, 1.2, hide)); shade.box(x - .2, x + .2, z - .12, z + .12, 0, 1.2); }

  /* ---------- The lift with the two shafts, at the foot of the first cliff ---------- */
  /** The shadow of a tower of iron: its four posts, its level bars, its roof. */
  const ladder = (x0, x1, z0, z1, y0, y1, rings) => { for (const x of [x0, x1]) { for (const z of [z0, z1]) shade.box(x - .14, x + .14, z - .14, z + .14, y0, y1); for (const y of rings) shade.beam([x, y, z0], [x, y, z1], .26); } shade.box(x0 - .5, x1 + .5, z0 - .6, z1 + .6, y1, y1 + .7); };
  { const { x0, x1, roof } = SHAFTS, rings = [2.6, 5.5, Y1, 11.6, 14, roof];
    for (const p of [...M.lattice(x0, x1, -3.3, 3.3, 0, roof, rings, 'NS'), ...M.lattice(x0, x1, -.5, .5, 0, roof, [], '')]) b.add(p.s, mat.plain, { tint: p.tint });
    b.add(M.bar(x0 - .5, x1 + .5, roof, roof + .7, -3.9, 3.9), mat.plain, { tint: C.red, line: true }); b.add(M.bar(x1 - .08, x1 + .04, 2.6, 5.35, -3.3, 3.3), mat.plain, { tint: C.bronze, line: true });
    b.add(block(x0, x1, -8, 0, -.5, .5, { size: 2, skip: 'yY' }), mat.cut, { tint: '#d9cbe6', light: 'shade' }); b.add(flatTop([x0, x1, -.5, .5], .01), mat.cut, { light: 'sun' });
    solids.push(box(x1 - .12, x1 + .05, -3.3, 3.3, 2.5, roof), box(x0, x1, -3.45, -3.3, 0, roof, hide), box(x0, x1, 3.3, 3.45, 0, roof, hide), box(x0, x1, -.5, .5, -8, roof, hide), box(x0 - .1, x0 + .05, -3.3, 3.3, Y1 + 2.4, roof));
    ladder(x0, x1, -3.3, 3.3, 0, roof, rings.slice(2)); }
  paved([.4, 12, -12.6, -4.4], 0, 'cut');
  gallery(CLIFF1, 15, 0, 2.6, 3); gallery(CLIFF2, 8.8, Y1); gallery(RIM, -9, Y2 - .15, 3, 3.3); gallery(RIM, 9.4, Y2 - .15, 3, 3.3);

  /* ---------- The great lift, in its pit at the end of the terrace ---------- */
  { const { x0, x1, low, roof } = LIFT, rings = [Y1 + 3.2, 17, 21.5, Y2 + 3.2, 31.5, roof];
    for (const p of [...M.lattice(LIFT.pit[0], LIFT.pit[1], LIFT.pit[2], LIFT.pit[3], low, roof, rings, 'NSEW', .28, undefined, ['W2']), ...M.lattice(x0, x1, -1.5, 1.5, low, roof, [], '', .12)]) b.add(p.s, mat.plain, { tint: p.tint });
    for (const [a, c] of [[[x0, -1.5], [x1, -1.5]], [[x1, -1.5], [x1, 1.5]], [[x1, 1.5], [x0, 1.5]], [[x0, 1.5], [x0, -1.5]]]) b.add(M.strut([a[0], Y1 + .05, a[1]], [c[0], Y1 + .05, c[1]], .34), mat.plain, { tint: C.red, line: true });
    b.add(M.bar(LIFT.pit[0] - .9, LIFT.pit[1] + .9, roof, roof + 1.3, LIFT.pit[2] - .9, LIFT.pit[3] + .9), mat.plain, { tint: C.red, line: true });
    b.add(M.bar(x1, -47, Y1 - .16, Y1, -1.1, 1.1), mat.plank, { line: true }); solids.push(box(x1, -47, -1.1, 1.1, Y1 - .2, Y1, { surface: 'wood' }));
    solids.push(box(x1 - .02, x1 + .12, -1.5, 1.5, low, Y1 - .2, hide), box(x1 - .02, x1 + .12, -1.5, 1.5, Y1 + 2.4, roof), box(x0 - .1, x0 + .05, -1.5, 1.5, Y2 + 2.4, roof));
    const [px0, px1, pz0, pz1] = LIFT.pit;
    fence(px0, pz0, px1, pz0, Y1); fence(px0, pz1, px1, pz1, Y1); fence(px1, pz0, px1, -1.1, Y1); fence(px1, 1.1, px1, pz1, Y1); fence(x1, -1.1, px1, -1.1, Y1); fence(x1, 1.1, px1, 1.1, Y1);
    ladder(px0, px1, pz0, pz1, Y1, roof, rings.slice(1)); }
  paved([-46.6, -33, -11.6, -4.4], Y1, 'cut');
  put(T.telescope(), -19, Y1, 8, Math.PI, 1, small); solids.push(circle(-19, 8, .2, Y1, Y1 + 1.4, hide));   /* it looks east, over the plain to the bay */

  /* ---------- The deck of the cable car, on the second cliff ---------- */
  b.add(block(DECK.x0, DECK.x1, Y2 - .15, Y2, DECK.z0, DECK.z1, { size: 2, skip: 'y' }), mat.plank, { tint: '#f1e2d6', line: true, light: 'sun' }); solids.push(box(DECK.x0, DECK.x1, DECK.z0, DECK.z1, Y2 - .3, Y2, { surface: 'wood' }));
  fence(DECK.x0, DECK.z0, DECK.x1, DECK.z0, Y2); fence(DECK.x0, DECK.z1, DECK.x1, DECK.z1, Y2); fence(DECK.x0, DECK.z0, DECK.x0, -1.15, Y2); fence(DECK.x0, 1.15, DECK.x0, DECK.z1, Y2); fence(DECK.x1, DECK.z0, DECK.x1, -1.5, Y2); fence(DECK.x1, 1.5, DECK.x1, DECK.z1, Y2);
  paved([-70.4, -55.6, -9.3, -4.7], Y2); paved([-75.3, -52.2, 3.7, 8.3], Y2);
  put(T.booth('S'), -53.6, Y2, -9.7); solids.push(box(-54.7, -52.5, -10.8, -8.6, Y2, Y2 + 2.9));
  const slope = (CABLE.b[1] - CABLE.a[1]) / (CABLE.b[0] - CABLE.a[0]), ropeY = x => CABLE.a[1] + CABLE.hang + (x - CABLE.a[0]) * slope, LOW = -77, HIGH = -111.8, WIDE = 2.7;
  /* The lower wheel stands on two posts beyond the end of the deck, beside the cabin. The upper one is held out from the front of the hall: nothing of either
     stands where one walks or looks back over the country. */
  thinly(M.pylon(WIDE, ropeY(LOW) - Y2 + .15), LOW, Y2 - .15, 0); put(M.jib(HIGH + 116, ropeY(HIGH) - Y3, 5, 4.4), -116, Y3, 0);
  for (const s of [-1, 1]) { solids.push(circle(LOW, s * WIDE, .2, Y2 - .15, Y2 + 6, hide)); shade.box(LOW - .15, LOW + .15, s * WIDE - .15, s * WIDE + .15, Y2 - .15, ropeY(LOW)); }
  b.add(M.strut([LOW, ropeY(LOW), 0], [HIGH, ropeY(HIGH), 0], .08), mat.plain, { tint: C.ink, light: 'sun' }); b.add(M.strut([LOW, ropeY(LOW) + .7, 0], [LIFT.x0, LIFT.roof + .6, 0], .06), mat.plain, { tint: C.ink, light: 'sun' });

  /* ---------- The upper station, on the rim of the plateau: a hall of cut stone under a roof of slate, open to the east and to the west ---------- */
  const HALL = { x0: -124, x1: -116, z: 5 };
  paved([-116, RIM, -7.5, -1.3], Y3, 'cut'); paved([-116, RIM, 1.3, 7.5], Y3, 'cut'); paved([-116, -110.2, -1.3, 1.3], Y3, 'cut'); paved([HALL.x0, HALL.x1, -HALL.z, HALL.z], Y3, 'cut');
  put(M.hall(HALL.x0, HALL.x1, HALL.z, 4.4, 2.6), 0, Y3, 0); for (const s of [-1, 1]) solids.push(box(HALL.x0, HALL.x1, s * HALL.z - .25, s * HALL.z + .25, Y3, Y3 + 4.4));
  solids.push(box(HALL.x0 - .8, HALL.x1 + .8, -HALL.z - .8, HALL.z + .8, Y3 + 4.4, Y3 + 5));
  put(T.bench(2), -120, Y3, -4.4, 0, 1, small); solids.push(box(-121, -119, -4.7, -4.15, Y3, Y3 + .47, hide));
  fence(HALL.x1, -7.5, RIM, -7.5, Y3); fence(HALL.x1, 7.5, RIM, 7.5, Y3); fence(RIM, -7.5, RIM, -1.3, Y3); fence(RIM, 1.3, RIM, 7.5, Y3); fence(-110.2, -1.3, RIM, -1.3, Y3); fence(-110.2, 1.3, RIM, 1.3, Y3); fence(HALL.x1, -7.5, HALL.x1, -HALL.z, Y3); fence(HALL.x1, HALL.z, HALL.x1, 7.5, Y3);

  /* ---------- Where the land ends: walls of rough blocks, a rail where one leans to look down, and pines where nobody cut ---------- */
  parapet(CLIFF1 + .6, S - 1.4, E - 1, S - 1.4, 0); parapet(E - 1, N + .4, E - 1, -2, 0); parapet(E - 1, 2, E - 1, S - 1.8, 0); parapet(CLIFF2 + 1.8, S - 1.4, CLIFF1 - .6, S - 1.4, Y1);
  fence(CLIFF1 - .3, N, CLIFF1 - .3, -3.5, Y1); fence(CLIFF1 - .3, 3.5, CLIFF1 - .3, STAIRS.z0 - .1, Y1); fence(CLIFF1 - .3, STAIRS.z1 + .1, CLIFF1 - .3, S - 1.4, Y1);
  solids.push(box(HALL.x0 - 4, HALL.x0 - 3.7, -HALL.z, HALL.z, Y3, Y3 + 4, hide), box(E + .2, E + .5, -1.6, 1.6, 0, 3, hide));
  for (const [x, z, y, size] of [[66, -37, 5, 2], [62.5, -36.6, 5, 1.5], [36, -37.2, 9, 1.8], [8, -36.6, 8, 1.9], [4.6, -37.6, 8, 1.4], [84, -43.4, 17, 2.1], [22, -44, 13, 1.7], [-20, -37, Y1 + 6, 1.9], [-23.4, -36.4, Y1 + 6, 1.4], [-44, -43, Y1 + 17, 2],
    [-66, -37, Y2 + 5.85, 1.8], [-98, -36.8, Y2 + 8.85, 2], [-100, 20, Y2 - .15, 2.1], [-97, 23.6, Y2 - .15, 1.5], [-92, -22, Y2 - .15, 1.9], [-86, 24, Y2 - .15, 2.2], [92, 22, 0, 2], [95, 18.6, 0, 1.5], [93, -24, 0, 2.2], [-121, 17, Y3, 2], [-113, -19, Y3, 1.8]]) pine(x, z, y, size);

  /* ---------- Boards, to be written on ---------- */
  const BOARDS = {
    hoist: { x: 37.5, z: 15.2, g: 0, up: 2.2, face: 0, w: 6, h: 2.1 }, shafts: { x: SHAFTS.x1 + .06, z: 0, g: 0, up: 4, face: Math.PI / 2, w: 6.3, h: 2.2, bare: true }, lift: { x: -39.4, z: -12.6, g: Y1, up: 3.3, face: 0, w: 7, h: 3 },
    cargo: { x: -63, z: DECK.z0 + .2, g: Y2, up: 2.4, face: 0, w: 6.4, h: 1.5 }, door: { x: -64, z: DECK.z1 - .2, g: Y2, up: 2.4, face: Math.PI, w: 7.4, h: 1.5 }, cabin: { x: DECK.x0 + .1, z: 0, g: Y2, up: 3, face: Math.PI / 2, w: 4.4, h: 1.3 }, yard: { x: 52.2, z: -13.6, g: 0, up: 3.35, face: 0, w: 3.6, h: .6, bare: true }
  }, boards = {}, written = {};
  for (const [id, o] of Object.entries(BOARDS)) { if (!o.bare) { const [plate, ...posts] = M.board(o.w, o.h, o.up); put([plate], o.x, o.g, o.z, o.face); thinly(posts, o.x, o.g, o.z, o.face); } else b.add(M.bar(-o.w / 2 - .1, o.w / 2 + .1, o.up - o.h / 2 - .08, o.up + o.h / 2 + .08, -.07, -.01), mat.plain, { at: pose(o.x, o.g, o.z, o.face), tint: C.blue, line: true });
    boards[id] = { x: o.x + Math.sin(o.face) * .02, y: o.g + o.up, z: o.z + Math.cos(o.face) * .02, face: o.face, w: o.w, h: o.h }; }
  /** The way of a lift that reads a word: down and up by one storey with every letter, and the red line through it. */
  function way(pen, x, y, w, h, { word: t, by, parts }) {
    let l = 0; const at = [0, ...[...t].map(c => l += by[c])], hi = Math.max(...at), u = h / (hi - Math.min(...at)), s = w / (t.length + .6), Y = v => y + (hi - v) * u, X = i => x + (i + .3) * s;
    pen.line([[x - .1, Y(0)], [x + w + .1, Y(0)]], { line: .07, ink: '#ff6a50' });
    [...t].forEach((c, i) => { const ink = !parts ? C.white : i < parts ? '#ffd35c' : '#8fe3c8', m = (Y(at[i]) + Y(at[i + 1])) / 2;
      pen.line([[X(i), Y(at[i])], [X(i) + s * .5, Y(at[i])], [X(i) + s * .5, Y(at[i + 1])], [X(i + 1), Y(at[i + 1])]], { line: .075, ink }); pen.text(c, X(i) + s * .5 + (by[c] > 0 ? -.22 : .22), m, { size: .42, ink }); });
  }
  function sign(id, lines = [], path = null) {
    const o = boards[id], text = [].concat(lines).filter(Boolean).join('\n'), key = path ? `${text} ${JSON.stringify(path)}` : text;
    if (!o || (written[id]?.key ?? '') === key) return room;
    written[id]?.w.remove(); written[id] = null;
    if (path) written[id] = { key, w: game.writing({ at: { x: o.x, y: o.y, z: o.z }, face: o.face, w: o.w, h: o.h, draw(pen) {
      const list = text.split('\n'), h = o.h - (path.last ? .62 : 0), half = o.w * .47, size = Math.min(h / (list.length * 1.25), half / Math.max(...list.map(t => t.length)) * 1.9);
      list.forEach((t, i) => pen.text(t, .22, h / 2 + (i - (list.length - 1) / 2) * size * 1.22, { size, ink: C.white, align: 'left' })); way(pen, half + .35, .36, o.w - half - .7, h - .72, path);
      if (path.last) pen.text(path.last, o.w / 2, o.h - .34, { size: .46, ink: C.white });
    } }) };
    else if (text) { const n = text.split('\n').length, size = Math.min(o.h / (n * 1.18), o.w / Math.max(...text.split('\n').map(t => t.length)) * 1.9); written[id] = { key, w: game.writing({ at: { x: o.x, y: o.y, z: o.z }, face: o.face, w: o.w, h: o.h, draw: pen => pen.text(text, o.w / 2, o.h / 2, { size, ink: C.white, wrap: o.w - .1 }) }) }; }
    return room;
  }
  const word = (text, x, y, z, face, w, h = .36, on) => game.writing({ at: { x, y, z }, face, w, h, text, ink: C.white, ...(on ? { on } : {}) });
  b.add(M.bar(-1.7, 1.7, -.4, .4, -.07, -.01), mat.plain, { at: pose(80.6, PLAT.y + 3.5, -3.6), tint: C.blue, line: true }); word('ΒΟΥΝΟ', 80.6, PLAT.y + 3.5, -3.58, 0, 3.2, .6);

  /* ---------- Calm walls behind the plates of rules, rubble at the foot of what is being cut, and what the workers left where they stopped ---------- */
  { const wall = (long, x, y, z, tall, thick = .4) => { put(M.yardWall(long, tall, thick), x, y, z); solids.push(box(x - long / 2, x + long / 2, z - thick / 2, z + thick / 2, y, y + tall + .16)); shade.box(x - long / 2, x + long / 2, z - thick / 2, z + thick / 2, y, y + tall); };
    wall(11.8, 43.9, 0, -17.45, 3.4); wall(15.6, 4.4, 0, -13, 3.4); wall(14.6, -39.7, Y1, -13.1, 5.4, .45);
    let n = 0; for (const [x, z, r, h, y = 0] of [[15, -21.6, 2.2, 1.1], [24, -21.8, 1.8, .9], [32.6, -21.4, 2, 1], [19.2, 14.6, 1.6, .8], [28.4, 18.6, 1.4, .7], [-2.4, -20, 2, 1.1], [-3, 22, 1.8, 1], [60, -31.4, 2.4, 1.2], [78, -31.8, 2.6, 1.3], [44, -31.6, 2.2, 1], [8, -31.4, 2.4, 1.2],
      [-32, -22.6, 1.8, .9, Y1], [-16.5, -22.8, 1.6, .8, Y1], [-49.2, -18, 1.8, 1, Y1], [-49.4, 17, 1.8, 1, Y1], [-38, -31.6, 2.2, 1.1, Y1], [-104, -20, 2.4, 1.2, Y2 - .15], [-104.4, 18, 2.2, 1.1, Y2 - .15], [-80, -31.4, 2.4, 1.2, Y2 - .15]]) {
      put(M.heap(r, h, n), x, y, z, n * 1.3, 1, { small: true, tint: n % 2 ? '#fff6ee' : '#f6dccf' }); solids.push(circle(x, z, r * .55, y, y + h * .7, hide)); shade.round(x, z, r * .6, y, y + h * .6); n++; }
    put(M.ladder(4.9), -3.74, 0, 20, 0, 1, small); put(M.ladder(5.5), -50.14, Y1, -20, 0, 1, small); shade.beam([-2.4, 0, 20], [-3.74, 4.9, 20], .5).beam([-48.7, Y1, -20], [-50.14, Y1 + 5.5, -20], .5);
    put(M.barrow(), 20.8, 0, 12, .7, 1, small); solids.push(circle(20.8, 12, .5, 0, .7, hide)); shade.round(20.8, 12, .5, .3, .75); put(M.barrow(), 56.6, 0, -13, -2.2, 1, small); solids.push(circle(56.6, -13, .5, 0, .7, hide)); shade.round(56.6, -13, .5, .3, .75);
    /* the chimney of the forge where she sharpens her chisels */
    b.add(block(50.3, 50.95, 0, 6, -17.55, -16.9, { size: 2, skip: 'y' }), mat.wall, { line: true }); b.add(M.bar(50.2, 51.05, 6, 6.16, -17.65, -16.8), mat.plain, { tint: C.seam }); shade.box(50.3, 50.95, -17.55, -16.9, 4.6, 6.1); }
  /* Stones of the country where a way begins (docs/world.md, «Ένα χέρι»): its name, and what lies where in true metres, the Tower last. */
  { const TOWER = far.point('tower'), WHERE = { 'ΛΙΘΟΞΟΕΙΟ': { x: 46, z: -12 }, 'ΑΣΑΝΣΕΡ': { x: -3.5, z: 0 }, 'ΤΕΛΕΦΕΡΙΚ': { x: CABLE.a[0], z: 0 }, 'ΟΡΟΠΕΔΙΟ': { x: -124, z: 0 }, 'ΣΤΑΘΜΟΣ': { x: 72, z: -3 }, 'ΠΥΡΓΟΣ': TOWER };
    for (const [x, y, z, face, names] of [[57.4, 0, -3.9, Math.PI / 2, ['ΛΙΘΟΞΟΕΙΟ', 'ΑΣΑΝΣΕΡ', 'ΤΕΛΕΦΕΡΙΚ', 'ΟΡΟΠΕΔΙΟ', 'ΠΥΡΓΟΣ']], [-74.5, Y2, -2.9, Math.PI / 2, ['ΟΡΟΠΕΔΙΟ', 'ΣΤΑΘΜΟΣ', 'ΠΥΡΓΟΣ']]]) {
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

  /* ---------- What the air carries: steam of the engine that waits, smoke of the forge, pennants on what stands highest, birds over the quarry.
     One picture for all of it, moved eight times a second, as everything here moves ---------- */
  const air = (() => {
    const PUFFS = [[61.1, PLAT.y + 3.6, 0, [1, .97, .9], 1], [50.62, 6.2, -17.2, [.8, .72, .84], .8]].flatMap(([x, y, z, c, s]) => Array.from({ length: 5 }, (_, i) => ({ x, y, z, c, s, t: i / 5 })));
    const FLAGS = [[SHAFTS.x0 + 1.5, SHAFTS.roof + .7, 0], [LIFT.pit[0] + 2.5, LIFT.roof + 1.3, 0], [-120, Y3 + 7.1, 0], [STATION.x, STATION.tall + 2.1, STATION.z]];
    const BIRDS = Array.from({ length: 6 }, (_, i) => ({ r: 26 + i * 5.5, h: 34 + (i * 7) % 11, a: i * 1.9, v: .11 + (i % 3) * .03, cx: 10 - i * 9, cz: -18 + (i % 2) * 14 }));
    const n = PUFFS.length * 36 + FLAGS.length * 3 + BIRDS.length * 6, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); mesh.name = 'air'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
    for (const [x, y, z] of FLAGS) b.add(M.bar(x - .04, x + .04, y, y + 2.3, z - .04, z + .04, 'y'), mat.plain, { tint: C.ink, light: 'sun' });
    const BOX = [[-1, -1, -1], [1, -1, -1], [1, 1, -1], [-1, 1, -1], [-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], QUADS = [[4, 5, 6, 7, .92], [1, 0, 3, 2, .8], [5, 1, 2, 6, .74], [0, 4, 7, 3, 1], [7, 6, 2, 3, 1.06], [0, 1, 5, 4, .7]], red = new THREE.Color(C.red), dark = new THREE.Color('#3a2c44');
    let k = 0; const v = (x, y, z, r, g, bl) => { pos[k] = x; pos[k + 1] = y; pos[k + 2] = z; col[k] = r; col[k + 1] = g; col[k + 2] = bl; k += 3; };
    function draw(time) {
      k = 0;
      for (const p of PUFFS) { const t = (time / 5.5 + p.t) % 1, r = (.22 + t * .85) * p.s * (t > .8 ? (1 - t) / .2 : 1), x = p.x + t * t * 3.2 + Math.sin(p.t * 40) * .3 * t, y = p.y + t * 5.4, z = p.z + Math.cos(p.t * 31) * .5 * t;
        const a = p.t * 9 + t * 2.4, cs = Math.cos(a), sn = Math.sin(a), q = i => { const o = BOX[i]; return [x + (o[0] * cs - o[2] * sn) * r, y + o[1] * r * .78, z + (o[0] * sn + o[2] * cs) * r]; };
        for (const [i0, i1, i2, i3, l] of QUADS) for (const i of [i0, i1, i2, i0, i2, i3]) { const c = q(i); v(c[0], c[1], c[2], Math.min(1, p.c[0] * l), Math.min(1, p.c[1] * l), Math.min(1, p.c[2] * l)); } }
      for (const [i, [x, y, z]] of FLAGS.entries()) { const w = Math.sin(time * 5 + i * 2), u = Math.sin(time * 3.1 + i); v(x + .04, y + 2.25, z, red.r, red.g, red.b); v(x + .04, y + 1.55, z, red.r * .8, red.g * .8, red.b * .8); v(x + 1.5, y + 1.86 + w * .12, z + u * .32, red.r, red.g, red.b); }
      for (const [i, q] of BIRDS.entries()) { const a = q.a + time * q.v, x = q.cx + Math.cos(a) * q.r, z = q.cz + Math.sin(a) * q.r, y = q.h + Math.sin(a * 3) * 1.5, tx = -Math.sin(a), tz = Math.cos(a), up = Math.sin(time * 9 + i * 1.7) > 0 ? .35 : -.2;
        for (const s of [-1, 1]) { v(x + tx * .35, y, z + tz * .35, dark.r, dark.g, dark.b); v(x - tx * .25, y, z - tz * .25, dark.r, dark.g, dark.b); v(x - tz * s * .9, y + up, z + tx * s * .9, dark.r, dark.g, dark.b); } }
      geo.attributes.position.needsUpdate = true;
    }
    for (let i = 0; i < n * 3; i++) col[i] = 1; draw(0); geo.attributes.color.needsUpdate = true;
    let last = -1; return { tick(time) { const f = Math.floor(time * 8); if (f !== last) { last = f; draw(f / 8); } } };
  })();

  /* ---------- Poles and wires: they come from the plain and go up to the plateau, and on to the Tower ---------- */
  const TOP = T.POLE - .56, wires = [], POLES = { a: [56, 7.6, 0], b: [28, 8.4, 0], c: [1, 7.6, 0], s: [-.2, -5.2, 0, 1.2], d: [-24, 10.6, Y1], g: [-20, -10.4, Y1], l: [-45.6, 6, Y1, 1.2], e: [-54, 12.6, Y2 - .15], f: [-78, 12.6, Y2 - .15] };
  const tie = (name, s = 0) => { const [x, z, y, turn = 0] = POLES[name]; return [x + Math.sin(turn) * .65 * s, y + TOP, z + Math.cos(turn) * .65 * s]; };
  for (const [x, z, y, turn = 0] of Object.values(POLES)) { thinly(T.pole(turn), x, y, z); solids.push(circle(x, z, .12, y, y + T.POLE, hide)); shade.box(x - .1, x + .1, z - .1, z + .1, y, y + T.POLE).box(x - .1, x + .1, z - .8, z + .8, y + T.POLE - .7, y + T.POLE - .5); }
  const hang = (a, c, sag = .5, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; });
  const span = (p, q, sag = .6) => { for (const s of [-1, 1]) wires.push(hang(typeof p === 'string' ? tie(p, s) : p, typeof q === 'string' ? tie(q, s) : q, sag)); };
  for (const [p, q] of [[[84, 5.6, 6], 'a'], ['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'e'], ['e', 'f'], ['f', [-114, Y3 + 5.6, 8]], ['d', 'g']]) span(p, q);

  /* ---------- Lanterns: 21 ---------- */
  const LAN = [[36, -3.4, 0, 'road'], [30, 3.4, 0, 'road'], [18, -3.4, 0, 'road'], [12, 3.4, 0, 'road'], [9.6, 14.8, 0, 'stairs'], [1.5, 15, 0, 'stairs'], [-8.5, 15, Y1, 'stairs'],
    [-28, -6, Y1, 'terrace'], [-20, -6, Y1, 'terrace'], [-12, -6, Y1, 'terrace'], [-14, 6, Y1, 'terrace'], [-26, 6, Y1, 'terrace'], [-36, 6, Y1, 'terrace'],
    [-58.6, -10.4, Y2, 'deck'], [-67.5, -10.4, Y2, 'deck'], [-59.2, 10.4, Y2, 'deck'], [-69, 10.4, Y2, 'deck'], [-113.5, -6.3, Y3, 'upper'], [-109.5, -6.3, Y3, 'upper'], [-113.5, 6.3, Y3, 'upper'], [-109.5, 6.3, Y3, 'upper']
  ].map(([x, z, y, road]) => { return { x, y, z, road, face: (road === 'upper' || road === 'deck' ? -z : z) > 0 ? 0 : Math.PI }; });   /* on the deck they stand at the rails, beside the two boards, and not between the eye and the floors */
  const haloMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; })();
  const halo = (x, y, z, size, colour = C.glow, parent = scene) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: colour, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.visible = false; parent.add(s); return s; };
  const bright = (sh, colour, x, y, z) => { const k = batch(), g = new THREE.Group(); k.add(sh, mat.plain, { tint: colour, lit: false }); g.add(k.build()); g.position.set(x, y, z); g.visible = false; scene.add(g); return g; };
  const lanterns = LAN.map(l => {
    thinly([...T.lamp(), ...T.lampGlass()], l.x, l.y, l.z); solids.push(circle(l.x, l.z, .12, l.y, l.y + 3.3, hide)); shade.box(l.x - .07, l.x + .07, l.z - .07, l.z + .07, l.y, l.y + 2.7).box(l.x - .25, l.x + .25, l.z - .25, l.z + .25, l.y + 2.7, l.y + 3.4);
    return { glass: bright(block(-.2, .2, 2.69, 3.17, -.2, .2, { size: 0 }), C.glow, l.x, l.y, l.z), halo: halo(l.x, l.y + 2.95, l.z, 2.2) };
  });
  const line = new THREE.LineBasicMaterial({ color: C.ink, fog: false }), asLines = list => list.flatMap(w => w.slice(1).flatMap((p, i) => [...w[i], ...p]));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(asLines(wires), 3)); const m = new THREE.LineSegments(g, line); m.name = 'wires'; m.matrixAutoUpdate = false; scene.add(m); }
  /* The wires that leave a machine for the Tower: they can come down. Each hangs from its pole (the second point). */
  const mast = [LOW, ropeY(LOW) + .9, WIDE], LIVE = { shafts: [[tie('s'), [SHAFTS.x1, SHAFTS.roof, -3]], [tie('s'), tie('c')]], lift: [[tie('l'), [LIFT.x1, Y1 + 12, 1.5]], [tie('l'), tie('d')]], switch: [[mast, [-72, Y2 + 1.4, .5]], [mast, tie('f')]] };
  const liveNames = Object.keys(LIVE), liveK = Object.fromEntries(liveNames.map(n => [n, 1])), liveGeo = new THREE.BufferGeometry();
  /** Dead: it hangs down from where it starts and lies a little way along the ground. */
  const dead = (a, c, ground) => { const d = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, ux = (c[0] - a[0]) / d, uz = (c[2] - a[2]) / d, y = ground + .03; return [a, [a[0] + ux * .25, a[1] - (a[1] - y) * .4, a[2] + uz * .25], [a[0] + ux * .3, y + (a[1] - y) * .25, a[2] + uz * .3], [a[0] + ux * .4, y, a[2] + uz * .4], [a[0] + ux * 1.1, y, a[2] + uz * 1.1 + .3], [a[0] + ux * 1.9, y, a[2] + uz * 1.9 - .2], [a[0] + ux * 2.6, y, a[2] + uz * 2.6]]; };
  const groundOf = n => ({ shafts: 0, lift: Y1, switch: Y2 })[n];
  function drawLive() {
    const list = liveNames.flatMap(n => LIVE[n].map(([a, c]) => { const up = hang(a, c, .6), down = dead(a, c, groundOf(n)), k = liveK[n]; return up.map((p, i) => p.map((v, j) => down[i][j] + (v - down[i][j]) * k)); }));
    liveGeo.setAttribute('position', new THREE.Float32BufferAttribute(asLines(list), 3));
  }
  drawLive();
  { const m = new THREE.LineSegments(liveGeo, line); m.name = 'live wires'; m.matrixAutoUpdate = false; m.frustumCulled = false; scene.add(m); }

  /* ---------- What moves ---------- */
  const moving = new Set(), slack = {};
  const glide = (v, speed, show) => { const g = { v, to: v, speed, set(to, now) { g.to = to; if (now) { g.v = to; show(to); moving.delete(g); } else moving.add(g); }, step(dt) { const d = g.to - g.v, s = g.speed * dt; g.v = Math.abs(d) <= s ? g.to : g.v + Math.sign(d) * s; show(g.v); return g.v === g.to; } }; show(v); return g; };
  const solid = (s, yes) => { const i = solids.indexOf(s); if (yes && i < 0) solids.push(s); else if (!yes && i >= 0) solids.splice(i, 1); else return; world.grid = null; };

  /* Cars: a floor that goes up and down with whatever stands on it, walls on the sides that are never open, and a rope up to the wheel. */
  const cars = {}, rope = () => [M.P(M.bar(-.03, .03, 0, 1, -.03, .03, 'yY'), C.ink, false, 'thin')];
  function makeCar(id, parts, { x, z, w, d, low, top, home, floor, tall = 2.3, sides = 'NS', wheel, roof = 2.6 }) {
    const g = thing(parts, x, home, z), c = cars[id] = { id, x, z, floor, low, top, home, y: home, to: home, secs: .9, g, walls: [], rope: thing(rope(), x, home + roof, z), wheel, roof };
    c.deck = box(x - w / 2, x + w / 2, z - d / 2, z + d / 2, home - .22, home, { surface: 'wood' }); solids.push(c.deck);
    const side = { N: [x - w / 2, x + w / 2, z - d / 2, z - d / 2 + .1], S: [x - w / 2, x + w / 2, z + d / 2 - .1, z + d / 2], W: [x - w / 2, x - w / 2 + .1, z - d / 2, z + d / 2], E: [x + w / 2 - .1, x + w / 2, z - d / 2, z + d / 2] };
    for (const s of sides) { const k = box(...side[s], home, home + tall, hide); c.walls.push([k, tall]); solids.push(k); }
    place(c, home); return c;
  }
  function place(c, y) { c.y = y; c.g.position.y = y; c.deck.y0 = y - .22; c.deck.y1 = y; for (const [k, h] of c.walls) { k.y0 = y; k.y1 = y + h; } c.rope.position.y = y + c.roof; c.rope.scale.y = Math.max(.01, c.wheel - y - c.roof); }
  const hoist = makeCar('hoist', M.hoistCar(WELL.w - .1), { x: WELL.x, z: WELL.z, w: WELL.w, d: WELL.w, low: WELL.low, top: 0, home: 0, floor: WELL.floor, tall: 1.05, sides: 'NEW', wheel: 6.4, roof: 3.6 });
  makeCar('left', M.car(2.8, 2.6), { x: -3.5, z: SHAFTS.left, w: 3, d: 2.8, low: SHAFTS.low, top: Y1, home: SHAFTS.stuck, floor: SHAFTS.floor, wheel: SHAFTS.roof });
  const right = makeCar('right', [...M.car(2.8, 2.6), M.P(M.bar(.45, 1.3, 0, .45, -1.2, -.7), M.WOOD[1])], { x: -3.5, z: SHAFTS.right, w: 3, d: 2.8, low: SHAFTS.low, top: Y1, home: 0, floor: SHAFTS.floor, wheel: SHAFTS.roof });
  makeCar('big', M.car(3.5, 3), { x: (LIFT.x0 + LIFT.x1) / 2, z: 0, w: 3.5, d: 3, low: LIFT.low, top: Y2, home: Y1, floor: LIFT.floor, wheel: LIFT.roof });

  /* Doors. Each is shut and solid unless it was asked to be open and its car stands still behind it: nobody steps into an empty shaft. */
  const doors = {};
  function makeDoor(id, parts, { x, y, z, turn = 0, parent = scene, shut, ready, show, rides }) {
    const g = thing(parts, x, y, z, turn, parent), d = doors[id] = { id, g, want: false, open: false, shut, ready, rides };
    d.k = glide(0, 2.2, show ? v => show(g, v) : v => { g.position.y = y + v * 2.35; });
    for (const s of [].concat(shut)) { s.barrier = id; solids.push(s); }
    return d;
  }
  const at = (c, y) => () => c.y === c.to && Math.abs(c.y - y) < .03;
  { const hg = box(wellR[0], wellR[1], wellR[3] - .1, wellR[3], 0, 1.05); hoist.walls.push([hg, 1.05]);
    makeDoor('hoist', M.gate(WELL.w - .2), { x: -WELL.w / 2 + .1, y: 0, z: WELL.w / 2 - .06, parent: hoist.g, shut: hg, ready: at(hoist, 0), show: (g, v) => { g.rotation.y = -v * 1.45; } }); }
  for (const id of ['left', 'right']) { const c = cars[id], z = c.z;
    makeDoor(id, M.grille(2.8), { x: SHAFTS.x1 - .04, y: 0, z, shut: box(SHAFTS.x1 - .12, SHAFTS.x1 + .05, z - 1.4, z + 1.4, 0, 2.5), ready: at(c, 0) });
    makeDoor(`${id}Top`, M.grille(2.8), { x: SHAFTS.x0 + .04, y: Y1, z, shut: box(SHAFTS.x0 - .1, SHAFTS.x0 + .05, z - 1.4, z + 1.4, Y1, Y1 + 2.4), ready: at(c, Y1) }); }
  makeDoor('big', M.grille(3), { x: LIFT.x1 + .04, y: Y1, z: 0, shut: box(LIFT.x1 - .02, LIFT.x1 + .12, -1.5, 1.5, Y1, Y1 + 2.4), ready: at(cars.big, Y1) });
  makeDoor('bigTop', M.grille(3), { x: LIFT.x0 - .04, y: Y2, z: 0, shut: box(LIFT.x0 - .1, LIFT.x0 + .05, -1.5, 1.5, Y2, Y2 + 2.4), ready: at(cars.big, Y2) });

  /* The cable car: it goes along its rope with its floor, its walls and its two half doors. Below, one gets in from the east. Above, out to the west. */
  const cabin = { g: thing(M.gondola()), x: CABLE.a[0], y: CABLE.a[1], parts: [] };
  const cabinBox = (dx0, dx1, dz0, dz1, dy0, dy1, extra) => { const s = box(0, 1, 0, 1, 0, 1, extra); cabin.parts.push([s, dx0, dx1, dz0, dz1, dy0, dy1, extra]); solids.push(s); return s; };
  cabinBox(-1.3, 1.3, -1.1, 1.1, -.2, 0, { surface: 'bronze' }); cabinBox(-1.3, 1.3, -1.15, -1.05, 0, 2.3, hide); cabinBox(-1.3, 1.3, 1.05, 1.15, 0, 2.3, hide);
  const hatchE = cabinBox(1.22, 1.34, -1.1, 1.1, 0, 1.1, { cam: false, barrier: 'cabin' }), hatchW = cabinBox(-1.34, -1.22, -1.1, 1.1, 0, 1.1, { cam: false, barrier: 'cabin' });
  const sink = (g, v) => { g.position.y = g.userData.y - v * 1.12; };
  const leafE = thing(M.hatch(), 1.28, 0, 0, 0, cabin.g), leafW = thing(M.hatch(), -1.28, 0, 0, 0, cabin.g), gateLow = thing(M.hatch(2.3), DECK.x0 - .02, Y2, 0), gateHigh = thing(M.hatch(2.6), -110.2, Y3, 0);
  for (const g of [leafE, leafW, gateLow, gateHigh]) g.userData.y = g.position.y;
  const gateLowS = box(DECK.x0 - .1, DECK.x0 + .06, -1.15, 1.15, Y2, Y2 + 1.1, { cam: false, barrier: 'cabin' }), gateHighS = box(-110.3, -110.1, -1.3, 1.3, Y3, Y3 + 1.1, { cam: false, barrier: 'cabin' });
  solids.push(gateLowS, gateHighS);
  const ride = glide(0, 1 / 30, k => {
    cabin.x = CABLE.a[0] + (CABLE.b[0] - CABLE.a[0]) * k; cabin.y = CABLE.a[1] + (CABLE.b[1] - CABLE.a[1]) * k; cabin.g.position.set(cabin.x, cabin.y, 0);
    for (const [s, x0, x1, z0, z1, y0, y1, extra] of cabin.parts) Object.assign(s, box(cabin.x + x0, cabin.x + x1, z0, z1, cabin.y + y0, cabin.y + y1, extra));
    world.grid = null;
  });
  const cab = { want: false, low: glide(0, 2.4, v => { sink(leafE, v); sink(gateLow, v); }), high: glide(0, 2.4, v => { sink(leafW, v); sink(gateHigh, v); }), openLow: false, openHigh: false };

  /* Levers: each swings and comes back, and its word stands on a little board behind it. */
  const LEVERS = { hoistDown: { x: -.8, y: 0, z: -1.25, word: 'ΚΑΤΩ', face: 0, on: hoist.g }, hoistUp: { x: .8, y: 0, z: -1.25, word: 'ΠΑΝΩ', face: 0, on: hoist.g }, shafts: { x: 3, y: 0, z: 3, word: 'ΔΟΚΙΜΗ', face: Math.PI / 2 }, lift: { x: -46.2, y: Y1, z: 3.7, word: 'ΔΟΚΙΜΗ', face: Math.PI / 2 }, deck: { x: -54, y: Y2, z: -1.8, word: 'ΔΟΚΙΜΗ', face: Math.PI / 2 } };
  for (const l of Object.values(LEVERS)) {
    const sn = Math.sin(l.face), cs = Math.cos(l.face), px = l.x - sn * .42, pz = l.z - cs * .42, w = l.word.length * .165, parent = l.on ?? scene;
    thing([...T.leverStand(), M.P(M.bar(-.04, .04, 0, 1.5, -.04, .04, 'yY'), C.iron, false)].map((p, i) => i < 2 ? p : { ...p, s: placed(p.s, pose(0, 0, -.42)) }), l.x, l.y, l.z, l.face, parent);
    thing([M.P(M.bar(-w / 2 - .08, w / 2 + .08, -.23, .23, 0, .05), C.blue)], px, l.y + 1.72, pz, l.face, parent);
    l.arm = thing(T.leverArm(), l.x, l.y + .84, l.z, l.face, parent); l.t = 0; l.held = false; l.arm.rotation.z = -.55;
    word(l.word, px + sn * .055, l.y + 1.72, pz + cs * .055, l.face, w, .36, l.on);
    if (!l.on) solids.push(circle(l.x, l.z, .32, l.y, l.y + .86, hide));
  }
  /* The switch of the cabin, with its two positions written beside it. */
  put(M.switchStand(), -72, Y2, 0); solids.push(circle(-72, 0, .3, Y2, Y2 + 1.4, hide));
  const handle = thing(M.switchArm(), -71.78, Y2 + 1.15, 0), turnTo = glide(0, 2.6, v => { handle.rotation.x = v * .75; });
  for (const [text, z] of [['ΝΑΙ ΚΑΙ ΑΠΟ ΤΑ ΔΥΟ', -1.75], ['ΝΑΙ ΕΣΤΩ ΑΠΟ ΤΟ ΕΝΑ', 1.75]]) { put([M.P(M.bar(-1.2, 1.2, 0, .44, -.06, -.01), C.blue), M.P(M.bar(-.05, .05, -1.5, 0, -.1, -.04, 'y'), C.iron, false)], -72.3, Y2 + 1.5, z, Math.PI / 2); word(text, -72.28, Y2 + 1.72, z, Math.PI / 2, 2.3, .34); }
  b.add(M.bar(-2.2, 2.2, -.36, .36, -.07, -.01), mat.plain, { at: pose(HALL.x1 + .1, Y3 + 4.75, 0, Math.PI / 2), tint: C.blue, line: true }); word('ΤΕΛΕΦΕΡΙΚ', HALL.x1 + .12, Y3 + 4.75, 0, Math.PI / 2, 4, .5);
  word('ΚΑΘΡΕΦΤΕΣ', MIRRORS.x - 1.3, 3.3, MIRRORS.z + MIRRORS.d / 2 + .23, 0, 2.8, .4); word('ΚΑΘΡΕΦΤΕΣ', MIRRORS.crate.x + .04, PLAT.y + .62, MIRRORS.crate.z + .48, .08, 1.05, .17); word('ΓΙΑ ΤΟΝ ΦΑΡΟ', MIRRORS.crate.x + .04, PLAT.y + .42, MIRRORS.crate.z + .48, .08, 1.05, .15);

  /* Stone dust round the floor of the hoist, books, lamps. */
  const dustHeap = thing([[38.2, 17.2, 1.3], [51.4, 23, 1.2], [44.5, 24, 1.5], [37.8, 22.6, 1.1], [51.8, 17.4, 1], [41, 16.4, .9]].map(([x, z, r]) => ({ s: loft([[0, r, r * .8, x, z], [.18, r * .7, r * .55, x, z], [.28, r * .3, r * .22, x + .1, z]], 7), m: 'pale', tint: C.dust, line: false })));
  const dust = glide(1, .7, v => { dustHeap.scale.y = Math.max(.001, v); dustHeap.visible = v > .02; });
  const BOOKS = { grammars: { x: 52.9, y: .9, z: -15.5, turn: .3 }, stack: { x: .9, y: .47, z: -.95, turn: .2, on: right.g }, which: { x: -53.25, y: Y2 + 1.1, z: -8.45, turn: -.2 } };
  for (const k of Object.values(BOOKS)) { k.g = thing(T.book(), k.x, k.y, k.z, k.turn, k.on ?? scene); k.glint = halo(k.x, k.y + .25, k.z + .06, .9, '#fff3c8', k.on ?? scene); }
  const LAMPS = [[SHAFTS.x1 + .3, SHAFTS.roof + .4, -3.6], [SHAFTS.x1 + .3, SHAFTS.roof + .4, 3.6], [LIFT.x1 + 1, LIFT.roof + .8, -2.4], [LIFT.x1 + 1, LIFT.roof + .8, 2.4], [LOW, ropeY(LOW) + 1.1, -WIDE], [LOW, ropeY(LOW) + 1.1, WIDE], [HIGH, ropeY(HIGH) + 1.1, -.9], [HIGH, ropeY(HIGH) + 1.1, .9], [78, PLAT.y + 3, -5.2]]
    .map(([x, y, z]) => ({ glass: bright(block(-.22, .22, -.22, .22, -.22, .22, { size: 0 }), '#ffd98a', x, y, z), halo: halo(x, y, z, 3.4, '#ffd98a') }));
  const redGlow = [bright(block(LIFT.x0 - .1, LIFT.x1 + .1, Y1 - .14, Y1 + .24, -1.6, 1.6, { size: 0, skip: 'yY' }), '#ff5a40', 0, 0, 0), halo(LIFT.x1 + .3, Y1 + .1, 0, 5, '#ff5a40')];

  /* ---------- The pieces of the place, each in a file of its own and made by a hand of its own: bridge.js yard.js deck.js life.js ----------
     create…(kit) → { api, points, update(dt, time, who) }: api is laid into room, points into room.points (granny, despo … two deep). They are made here, before the batches
     are closed and before the shadows are drawn: what stands still goes into the batches, only what moves is a thing().
       put(parts, x, y, z, turn, size, { small })   parts of props.js (M) or of the coast (T) that stand still     b.add(shape, material, { at, tint, line, light, small })   one shape
       thinly(parts, x, y, z, turn)   poles, rails, lamps: they do not stop the camera and vanish before the lens     thing(parts, x, y, z, turn, parent, inShade) → group   it moves
       paved fence parapet stone pile gallery mass level face cliff hole cut flatTop   the land and what lies on it, as this file uses them      shade   the shadows on the ground (look.js)
       glide(value, speed, show) → { set(to, now), v }   a number that goes there by itself, a little in every frame     solid(box, yes)   it is there for the feet or not
       halo(x, y, z, size, colour, parent)  bright(shape, colour, x, y, z)   a light that is not lit until .visible      word(text, x, y, z, face, w, h, on)   white letters
       solids, hide ({ cam: false })     room   the finished room, for calls from one piece to another once everything is there     heard(what, { x, y, z })   a sound is due */
  const kit = {
    game, scene, world, solids, hide, mat, T, M, C, b, shade, put, thinly, thing, paved, fence, parapet, stone, pile, gallery, mass, level, face, cliff, hole, cut, flatTop, glide, solid, halo, bright, word,
    Y1, Y2, Y3, SEA, CLIFF1, CLIFF2, room: null, heard: (what, at) => kit.room?.heard?.(what, at)
  };
  const pieces = [createBridge, createYard, createDeck, createLife].map(make => make(kit));

  const built = b.build(); scene.add(built.g);
  { const g = mouths.build(); g.name = 'gallery lamps'; scene.add(g);
    const pos = [], uv = []; for (const [x, y, z] of glowing) for (const [dz, dy, u, v] of [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, -1, 0, 0], [1, 1, 1, 1], [-1, 1, 0, 1]]) { pos.push(x, y + dy * 1.7, z - dz * 1.7); uv.push(u, v); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: haloMap, color: '#ffc46a', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); m.name = 'gallery glow'; m.matrixAutoUpdate = false; m.renderOrder = 2; scene.add(m); }
  /* The shadows, laid on the ground at the height it has there. Nothing lies over the holes, and the stairs have their own light. */
  const inside = (r, x, z) => x > r[0] && x < r[1] && z > r[2] && z < r[3];
  const groundAt = (x, z) => [wellR, shaftL, shaftR, LIFT.pit, notch].some(r => inside(r, x, z)) ? null : inside([PLAT.x0, PLAT.x1, PLAT.z0, PLAT.z1], x, z) ? PLAT.y : inside([DECK.x0, DECK.x1, DECK.z0, DECK.z1], x, z) ? Y2 : levelAt(x);
  scene.add(shade.mesh(groundAt, { x: [CLIFF1, CLIFF2, RIM, PLAT.x0, PLAT.x1, DECK.x0, DECK.x1, wellR[0], wellR[1], SHAFTS.x0, SHAFTS.x1, LIFT.pit[0], LIFT.pit[1], notch[0]], z: [PLAT.z0, PLAT.z1, DECK.z0, DECK.z1, wellR[2], wellR[3], -3.3, -.5, .5, 3.3, LIFT.pit[2], LIFT.pit[3], -1.3, 1.3] }));
  const lightAt = (x, z) => shaded(x, levelAt(x) + 1) || !shade.at(x, z) ? .3 : 1;

  /* ---------- Where things are ---------- */
  const W = -Math.PI / 2, EAST = Math.PI / 2, lookN = Math.PI;
  const points = {
    arrive: { x: 72, y: PLAT.y, z: -3, yaw: W }, telescope: { x: 62.3, y: PLAT.y, z: -5.8, yaw: W },
    granny: { station: { x: 66, y: PLAT.y, z: -4.2, yaw: EAST }, hoist: { x: 48.4, y: 0, z: 13.4, yaw: -1.6 }, floor: { x: 51.2, y: 0, z: 24.6, yaw: -2.4 }, yard: { x: 43, y: 0, z: -8.2, yaw: .6 }, road: { x: 22, y: 0, z: -2.6, yaw: EAST },
      shafts: { x: 2.2, y: 0, z: -2.6, yaw: 1.1 }, bench: { x: 11.4, y: 0, z: -5.2, yaw: -1.9 }, terrace: { x: -9, y: Y1, z: 7.4, yaw: 2.4 }, lift: { x: -44.4, y: Y1, z: -3.6, yaw: 1 }, slab: { x: -34, y: Y1, z: -6, yaw: -1.2 },
      deck: { x: -56, y: Y2, z: 1.8, yaw: 2 }, lever: { x: -55.4, y: Y2, z: -3.4, yaw: 1 }, upper: { x: -112, y: Y3, z: -3.6, yaw: .6 } },
    despo: { x: 53.2, y: 0, z: -10.3, yaw: 0 }, bookGrammars: { x: BOOKS.grammars.x, y: BOOKS.grammars.y, z: BOOKS.grammars.z },
    hoist: { x: WELL.x, y: 0, z: WELL.z, yaw: lookN }, hoistDown: { x: WELL.x - .8, y: 1.2, z: WELL.z - 1.25 }, hoistUp: { x: WELL.x + .8, y: 1.2, z: WELL.z - 1.25 }, hoistGate: { x: WELL.x, y: .8, z: wellR[3] },
    wagon: { x: 24, y: 1.3, z: 1 }, crane: { x: 12.4, y: 5, z: -9.5 },
    stavros: { x: -3.5, y: SHAFTS.stuck, z: SHAFTS.left, yaw: EAST }, shaftsLever: { x: 3, y: 1.2, z: 3 }, bookStack: { x: -2.6, y: .47, z: -2.85 }, leftDoor: { x: SHAFTS.x1, y: 1.2, z: SHAFTS.left }, rightDoor: { x: SHAFTS.x1, y: 1.2, z: SHAFTS.right },
    stairsFoot: { x: 8.8, y: 0, z: 11, yaw: W }, stairsTop: { x: -7.2, y: Y1, z: 11, yaw: W }, telescope2: { x: -20.3, y: Y1, z: 8, yaw: EAST },
    mitsos: { lift: { x: -45, y: Y1, z: 1.8, yaw: 1.2 }, deck: { x: -55.4, y: Y2, z: 2.6, yaw: 1.9 } }, eleftheria: { lift: { x: -44.2, y: Y1, z: 4.6, yaw: 1.6 }, deck: { x: -57, y: Y2, z: -3, yaw: 1.3 }, upper: { x: -113, y: Y3, z: 3, yaw: .9 } },
    liftLever: { x: -46.2, y: Y1 + 1.2, z: 3.7 }, liftDoor: { x: -47.6, y: Y1, z: 0, yaw: W }, liftTop: { x: -53, y: Y2, z: 0, yaw: W }, liftLine: { x: LIFT.x1, y: Y1, z: 0 },
    deckLever: { x: -54, y: Y2 + 1.2, z: -1.8 }, switch: { x: -72, y: Y2 + 1.3, z: 0 }, cabin: { x: CABLE.a[0], y: Y2, z: 0, yaw: W }, cabinTop: { x: CABLE.b[0], y: Y3, z: 0, yaw: W }, booth: { x: -53.6, y: Y2, z: -8.2, yaw: 0 }, bookWhich: { x: BOOKS.which.x, y: BOOKS.which.y, z: BOOKS.which.z },
    upper: { x: -112.6, y: Y3, z: 0, yaw: W }, west: { x: HALL.x0 - 1.5, y: Y3, z: 0, yaw: W }
  };
  for (const k of ['tower', 'plateau', 'peak', 'silo', 'village', 'lighthouse']) points[{ silo: 'plain', village: 'coast' }[k] ?? k] = far.point(k);
  points.sun = { x: -900, y: 80, z: 0 };
  for (const { points: more = {} } of pieces) for (const [name, at] of Object.entries(more)) points[name] = points[name] && !('x' in at) ? { ...points[name], ...at } : at;
  const sights = [{ from: { x: 74, y: 3.4, z: -3.4 }, at: { x: 0, y: 7, z: 0 } }, { from: { x: 34, y: 9, z: 7 }, at: { x: -50, y: 22, z: 0 } }, { from: { x: -24, y: 22, z: 10 }, at: { x: -77, y: 27, z: 0 } }, { from: { x: 7.5, y: 2.4, z: 6.2 }, at: { x: -3.5, y: .4, z: SHAFTS.left } }];
  const floors = {
    hoist: { x: 44, z: 20, y: 0, discs: [[41, 20], [47, 20]], pile: { x: 50, z: 17.6, y: 0, face: 0 }, post: { x: 38.2, z: 22.6, face: 0, tall: 2.6 }, poles: {}, frame: { yaw: Math.PI } },
    cargo: { x: -61.25, z: -7, y: Y2, discs: [[-58, -7], [-64.5, -7]], pile: { x: -68.6, z: -7, y: Y2, face: 0 }, post: { x: -56.4, z: -9.1, face: 0, tall: 2.6 }, poles: {}, frame: { yaw: Math.PI } },
    door: { x: -63.75, z: 6, y: Y2, discs: [[-54, 6], [-60.5, 6], [-67, 6], [-73.5, 6]], pile: null, post: { x: -52.8, z: 8, face: Math.PI, tall: 2.6 }, poles: {}, frame: { yaw: 0 } }
  };
  const slabs = {
    yard: { x: 46, z: -12, y: 0, face: 0, free: [38, 54.6, -17.2, -7], bench: { x: 46, z: -10, long: 10, along: 'x' }, heap: null },
    shafts: { x: 6, z: -11, y: 0, face: 0, free: [.4, 12, -12.6, -4.4], bench: { x: 6, z: -7, long: 10, along: 'x' }, heap: { x: 8.7, z: -10.9 } },
    lift: { x: -44, z: -7, y: Y1, face: 0, free: [-46.6, -33, -11.6, -4.4], bench: { x: -40, z: -7, long: 10, along: 'x' }, heap: null }
  };

  const room = {
    scene, world, lightAt, points, sights, floors, slabs, boards, sign, cars, far, lanterns: LAN,
    spawn: { x: points.arrive.x, y: PLAT.y, z: points.arrive.z, yaw: W, look: W, pitch: .02 },
    exits: { plain: { x: 72, z: .3, w: 2.6, d: 1.2 }, plateau: { x: HALL.x0 - 1.4, z: 0, w: 1.4, d: HALL.z * 2 } },
    car(id, y, { now, secs } = {}) { const c = cars[id]; if (!c) return room; c.to = Math.max(c.low, Math.min(c.top, y)); if (secs) c.secs = secs; if (now) place(c, c.to); return room; },
    moving: id => id === 'cabin' ? ride.v !== ride.to : !!cars[id] && cars[id].y !== cars[id].to,
    door(id, open) { if (id === 'cabin') cab.want = !!open; else if (doors[id]) doors[id].want = !!open; return room; },
    lever(name, pulled, { now } = {}) { const l = LEVERS[name]; if (!l) return room; if (pulled === undefined) { l.held = false; l.t = 1e-6; } else { l.held = !!pulled; l.t = l.held ? Math.max(l.t, 1e-6) : l.t; if (now) l.t = l.held ? .5 : 0; } return room; },
    dust(k, { now } = {}) { dust.set(Math.max(0, Math.min(1, k)), now); return room; },
    cabin(k, { now, secs = 30 } = {}) { ride.speed = 1 / secs; ride.set(Math.max(0, Math.min(1, k)), now); return room; },
    cabinAt: () => ({ x: cabin.x, y: cabin.y, z: 0, k: ride.v }),
    switch(to, { now } = {}) { turnTo.set(to === 'both' ? -1 : to === 'either' ? 1 : 0, now); return room; },
    wire(name, on, { now } = {}) { if (name in liveK) { slack[name] ??= glide(liveK[name], 1.4, v => { liveK[name] = v * v; drawLive(); }); slack[name].set(on ? 1 : 0, now); } return room; },
    lantern(i, on) { const l = lanterns[i]; if (l) l.glass.visible = l.halo.visible = !!on; return room; },
    lights(on) { for (const l of LAMPS) l.glass.visible = l.halo.visible = !!on; return room; },
    book(id, there) { const k = BOOKS[id]; if (k) { k.g.visible = !!there; if (!there) k.glint.visible = false; } return room; },
    redLine(on) { for (const g of redGlow) g.visible = !!on; return room; },
    update(dt, time, who) {
      far.tick(time); air.tick(time);
      /* what is small is not drawn from the other end of the quarry: from the deck and above nothing small of the floor, from the floor nothing small up there */
      if (who) { const x = who.x, y = who.y, see = { east: x > -60, mid: x > -100, west: x < -30 || y > 12 }; for (const [name, part] of Object.entries(built.parts)) { const [land, kind] = name.split(' '); if (kind !== 'big') part.visible = see[land]; } }
      for (const g of moving) if (g.step(dt)) moving.delete(g);
      for (const piece of pieces) piece.update?.(dt, time, who);
      /* a car never moves further in one frame than feet can follow */
      for (const c of Object.values(cars)) if (c.y !== c.to) { const d = c.to - c.y, s = Math.min(.18, c.floor / c.secs * dt); place(c, Math.abs(d) <= s ? c.to : c.y + Math.sign(d) * s); }
      for (const d of Object.values(doors)) { const ok = d.want && d.ready(); if (ok !== d.open) { d.open = ok; d.k.set(ok ? 1 : 0); for (const s of [].concat(d.shut)) if (!d.rides) solid(s, !ok); } }
      const still = ride.v === ride.to, low = cab.want && still && ride.v < .001, high = cab.want && still && ride.v > .999;
      if (low !== cab.openLow) { cab.openLow = low; cab.low.set(low ? 1 : 0); solid(hatchE, !low); solid(gateLowS, !low); }
      if (high !== cab.openHigh) { cab.openHigh = high; cab.high.set(high ? 1 : 0); solid(hatchW, !high); solid(gateHighS, !high); }
      for (const l of Object.values(LEVERS)) { if (l.t > 0 && !(l.held && l.t >= .5)) { l.t += dt / .7; if (l.t >= 1) l.t = 0; } l.arm.rotation.z = -.55 + 1.1 * Math.sin(Math.PI * Math.min(1, l.t)); }
      const clock = time % 4;
      for (const k of Object.values(BOOKS)) { const on = k.g.visible && clock < .5; k.glint.visible = on; if (on) { k.glint.material.opacity = Math.sin(clock / .5 * Math.PI); k.glint.position.y = k.y + .08 + clock * .5; } }
    }
  };
  sign('yard', ['ΛΙΘΟΞΟΕΙΟΝ']);
  for (const { api = {} } of pieces) for (const [name, what] of Object.entries(api)) room[name] = room[name] && typeof what === 'object' && typeof room[name] === 'object' ? Object.assign(room[name], what) : what;
  return kit.room = room;
}
