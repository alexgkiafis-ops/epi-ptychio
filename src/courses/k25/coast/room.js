/* The land of the village on the coast (docs/world.md, «Το χωριό»): the hill (hill.js), the platform at its foot, the main street of steps down to the square, the quay,
   the pier with its lighthouse, the road to the tolls and the bridge. The water is the bay of land/country.js, with land on every side. Ground with true heights, what is solid, what is in the shade, and
   everything that stands there except the automata on the ground (src/courses/k25/land/floor.js) and the people. How it looks: look.js. The
   things themselves: props.js. The houses, the church, the trees and what people leave at their doors: town.js (with skin.js and green.js).
   The edge of the water: shore.js. What lives there: life.js, whose three people are room.spots, for whoever lists the spots of the place. x east, z south, y up. The sea is at y 0, the village at y 1, the balcony at y 5. The sun is due west.

     GATEWAY      edges of the lane and line of the toll bar, for the crossing on foot
     const room = await createRoom(game)        index.js: { scene: room.scene, world: room.world, lightAt: room.lightAt, spawn: room.spawn, … }
       room.scene  room.world { solids, surface, floor }  room.lightAt(x, z)
       room.update(dt, time, who)         in every frame: whatever moves here moves by itself, to where the calls below send it
       room.spawn  { x, y, z, yaw, look, pitch }   on the hill over the village (hill.js), where one woke up, looking west
       room.basket(yes)                   grandma's basket of wool, beside her on the hill
       room.scope(yes)                    the telescope: not there while one looks through it
       room.boats                         the five fishing boats, as groups of the scene: they come in once the lamp is 'high'. The first is Φανή's
       room.country                       the far country (land/country.js): point('tower') and the others
       room.onward                        is the plain in the game (far/gateway.js: its line in src/game/places.js)? Then the gate behind the bridge stands open, and
       room.passages                      is where the plain begins, for the `passages` of the place: from the middle of the bridge to that gate. Otherwise it is empty.
                                          twice: what stands beyond the canal is the plain's, and what of it is built here (its bank, the first of its road, the fence, the gate, the ricks, its first pole)
                                          is there for whoever looks from here while the plain itself is not drawn. Where it is, these go (game/next.js, «beside»): they lie a finger lower or further back than the real ones

   WHERE THINGS ARE   room.points, each { x, y, z } and yaw where somebody who stands there looks. y: the ground, or the thing itself if hands go there
       wake stone telescope                           the hill and the milestone. telescope: on top of the hill, where one stands to look through it
       lamp  clock  stathis  bench  bookWords         the steps: a street lamp that burns, the clock at their foot, Stathis on the bench of the telegraph
                                                      office (seat .45), the sill with the first book
       tree  workshop  shelf  cafe                    the square. workshop: the middle of its open front. shelf: where the manuals stand in it
       granny { hill, square, pier, turnstile, light, beside, tolls }   where she stands in each moment, with yaw. Beside a drawing it is the side where neither
                                                      the card of the task nor the talk covers her, so on an upright phone (turnstileTall) it is another one.
                                                      beside: with him and Αργύρης at the lever, where she is not before the lens that shows Αργύρης
       bar slot gate beyond bookAutomaton tape        the turnstile: its bar, the slot in the post 1.5 m before it, the little gate, the first step
                                                      beyond the bar, the sill of the booth with the second book, where the ribbon hangs
       up down  argyris argyrisDown  door  light  head   the lighthouse: its two levers (a: up «Δυνάμωσε», b: down «Χαμήλωσε»), the gallery at y 13, where he
                                                      stands before its door, the door itself (in: x behind it), the lantern room at the top (to look at), the middle of the head of the pier
       tollNote                                       the paper that Φανή left on the window of her booth, for whoever stands before it
       tollBar tollPay tollTray fani                  the tolls: the bar over the lane to the bridge (its z is the line that counts), where one stands to pay, the
                                                      tray under the window, Fani beside her booth. tollSeat: behind its window. tollGap, tollCorner, tollDoor: the way in, between the
                                                      shelf of the window and the post with ΝΑΙ and ΟΧΙ, round the corner, to the door on the far side of it
       tollWait tollFront tollBeyond                  where grandma stands there: beside the lane, before the bar, behind it
       tollEdge tollSide                              he and she before the bridge, while it comes down
       bridge across                                  the middle of the bridge, the first step in the Κάμπος
       beach                                          for a walk
       tower mountain plateau plain sun               far away, where they really are, to look at from the telescope
     room.floors   { turnstile, light, tolls }: where an automaton lies. Each { x, z, y, r } of the paved round that is left empty for it
                   (y: createFloor's y), post: { x, z, face, tall } for its ΝΑΙ and ΟΧΙ, poles: { 'low a': { x, y, z } } where the cable of a socket goes up to
                   (the keys are `${from} ${letter}`), frame: { yaw } from where it is read
     room.sign(id, lines)       'turnstile' 'light' 'tolls': the question, the letters and the language, painted large on the plaster below the drawing, where one
                   reads the floor from. []: nothing. A board on a post is too small and too slanted from there: that of the tolls leans back (post.tilt)

   WHAT MOVES   each call starts a movement that update() finishes. With { now: true } as the last argument it is there at once (after a reload, in a
                scene that is skipped). Nothing here plays a sound or remembers anything.
       room.turnstile({ open })      its little light: green (true) or red          room.turnBar()   the bar goes one third of a turn round
       room.turnstile({ solid })     false: one may walk through the bar. true: it stands in the way again (barrier 'bar' for on.insist)
       room.coin()                   a coin falls into the slot                      room.gate(open)  the little gate swings. Shut it is solid (barrier 'gate')
       room.print(word)              the ribbon that hangs out of the post, one letter under the other. '': none
       room.sand(k)                  1: sand lies heaped round the floor of the turnstile. 0: swept away. The sand over the drawing itself is floor.sand()
       room.lamp('off' | 'low' | 'high')   the lighthouse. high: its beam goes round over the bay, and the boats come into the harbour (once, for good)
       room.door(open)               the blue door at the foot of the lighthouse
       room.lever('up' | 'down', pulled)   a lever goes down and comes back up by itself: lever('up') alone is one pull
       room.tollBar(open)            the bar before the bridge. Down it is solid (barrier 'toll'). room.under(f): does f() as if it were not there, for
                                     somebody who goes under it
       room.siren(on)                the red lamp on the booth turns and shines as long as it is on
       room.money('tray' | 'in' | null)   somebody's money lies on the tray, goes in under the glass, or there is none
       room.bridge(k)                0: both halves stand up, and an unseen wall keeps one out of the canal (barrier 'bridge'). 1: down, and one walks over
       room.note(there)              the paper on the window of the tolls, which is dark then. It hangs there from the start, and is gone once the lamp is 'high'
       room.wire(name, on)           the wire that leaves a pole towards the tower. name: 'light' or 'tolls' (any other: nothing). false: it lies
                                     rolled up at the foot of its pole. (From a socket up to the pole it is the floor's cable.)
       room.book(id, there)          'words' on the sill of the telegraph office, 'automaton' on the sill of the booth: false when it has been taken

   NOT AS docs/places/coast.md HAS IT, because two things would stand in the same place
       The workshop is at (20.5, −14.5) and not at (14, −13): the road to the bridge leaves the square there. Grandma stands in front of it, and is the first thing one sees from the foot of the steps.
       The quay ends at x −11.5, so that the booth of the turnstile at (−10, −4.5) stands on it. The pier begins there. */
import { slices } from '../../../game/next.js';
import { pixel } from '../../../engine/ink.js';
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { box, circle, poly, turned } from '../../../engine/physics.js';
import { against, block, lids, loft, mitre, placed, pose, seamless, shape, squares } from '../../../engine/shapes.js';
import { pipe } from '../../../world/kit.js';
import { POLES as FAR_POLES, createCountry } from '../land/country.js';
import { ROAD as GATE_ROAD, gateway, onward } from '../land/far/gateway.js';
import { BENCH, HIDES, SCOPE, STONE, WAKE, createHill, ground as hillAt, inShade, narrow } from './hill.js';
import { C, bake, createLook, createShade, thinned } from './look.js';
import { createProps, moved } from './props.js';
import { createLife } from './life.js';
import { beachAt, createShore } from './shore.js';
import { HOUSES, createTown } from './town.js';

const TAU = Math.PI * 2, G = 1, PAVE = .985, EARTH = .955, WEST = -11.5, NORTH = -46, FAR = -54;

/* ---------- The measures (docs/places/coast.md, 2) ---------- */
export const BALCONY = { x0: 58, x1: 68, z0: -6, z1: 6, y: 5, wall: .95 };
export const LANE = { x0: 28, x1: 58, z0: -3, z1: 3, steps: 20, rise: .2, tread: 1.5 };
/** How high the steps are at x: 5 at the balcony, 1 in the square. */
export const laneY = x => x >= LANE.x1 ? BALCONY.y : x <= LANE.x0 ? G : BALCONY.y - LANE.rise * (Math.floor((LANE.x1 - x) / LANE.tread) + 1);
const TERRACE = { x0: 34.5, x1: 43.5, z0: -5.2, z1: LANE.z0, y: laneY(38) };                      /* before the telegraph office */
const SQUARE = { x0: 2, x1: 28, z0: -12, z1: 12 }, PIER = { x0: -48, x1: WEST, z: 2.5 }, HEAD = { x: -58, z: 0, r: 10 }, TOWER = { x: -70.5, z: 0, r: 2.2, h: 24.5, gallery: 18.6 };
const TOLLS = { x: 2.2, z: -38.3, r: 8 }, BRIDGE = { x0: 4, x1: 8, z0: FAR, z1: NORTH }, BEACH = { x0: WEST, x1: 30, z0: 30, z1: 46 };   /* its sand: shore.js */
/** The road to the bridge: its middle at z. */
const roadX = z => 13 + .375 * (z + 16);
const WORKSHOP = { x0: 17.5, x1: 23.5, z0: -17, z1: -12, h: 3.6 }, CAFE = { x0: 11, x1: 19, z0: 12.2, z1: 18.5, y1: 8.2 }, OFFICE = { x0: 34.5, x1: 43.5, z0: -11.6, z1: TERRACE.z0, y1: TERRACE.y + 4.6 };
const HILL = { x0: 68 };   /* from here on the ground is hill.js */
const BAR = { x: -12, z: 0 }, SLOT = { x: -10.5, z: -.8 }, GATE = { x: -12, z0: 1.45, z1: 2.5 }, KIOSK = { x: -10, z: -4.5 };
/** The tolls: the lane to the bridge from x0 to x1, and the bar that closes it. Behind the bar there is room for two before the canal. The booth is on the right of the lane. */
export const GATEWAY = { x0: 3.92, x1: 7.86, z: -42.4 };
const BOOTH = { x: 9.42, z: -42.3 };

/* ---------- Shapes of ground ---------- */
/** A flat piece of ground with upright sides: points [x, z] of a convex outline, from y0 up to y1. Its picture lies the same way everywhere
    (size metres wide), so two pieces side by side go on without a seam. */
function slab(points, y1, { y0 = -.4, size = 3.2, sides = true, top = true, net } = {}) {   /* net: a large one, see squares() */
  const sided = typeof sides === 'function' ? sides : () => sides;   /* sides: all of them, none, or (x, z, a, c) → whether the side from [x, z] to [a, c] is there */
  let area = 0;
  points.forEach(([x, z], i) => { const [a, b] = points[(i + 1) % points.length]; area += x * b - a * z; });
  const p = area > 0 ? [...points].reverse() : points;   /* counter-clockwise seen from above (z down) */
  return shape(tri => {
    if (top) for (const q of net ? squares(p, net) : [p]) for (let i = 1; i + 1 < q.length; i++) tri(...[q[0], q[i], q[i + 1]].map(([x, z]) => [x, y1, z, x / size, -z / size]));
    if (sides) { let u = 0; p.forEach(([x, z], i) => { const [a, b] = p[(i + 1) % p.length], l = Math.hypot(a - x, b - z) / size, v = (y1 - y0) / size; if (sided(x, z, a, b)) { tri([x, y0, z, u, 0], [a, y1, b, u + l, v], [x, y1, z, u, v]); tri([x, y0, z, u, 0], [a, y0, b, u + l, 0], [a, y1, b, u + l, v]); } u += l; }); }
  }, { flat: true });
}
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const round = (x, z, r, n = 24) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r]);

/** The paved rounds where an automaton lies, as outlines. */
const pad = (x0, x1, z0, z1, r = 1.7, n = 5) => [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]].flatMap(([x, z, q]) => Array.from({ length: n + 1 }, (_, i) => { const a = (q + i / n) * Math.PI / 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }));
/** Where the olive grove begins east of the road, and the gardens south of the square: walls one cannot climb. */
const GROVE = [[17.5, -17.2], [12.7, -33], [12.7, -46]], GARDEN = [[2.5, 20], [2.5, 30], [30, 30], [30, 50]], GRASS = '#b4c88e';
const ROUNDS = { turnstile: pad(-8.7, .7, -5.8, 5.8), light: round(HEAD.x, HEAD.z, 9.3, 28), tolls: pad(-5.6, 10, -40.2, -31.2), alarm: pad(-5.6, 2.7, -45.3, -34) };   /* that of the tolls has a corner cut out: there stands the booth */

export async function createRoom(game) {
  const rest = slices(game.breathe);   /* It is built while he still plays next door: rest() gives the frame back whenever a slice of the work is over (game/next.js) */
  const scene = new THREE.Scene(), { mat, at } = await createLook(rest), T = createProps(at), solids = [], casts = [], hide = { cam: false };
  /* The sky, the light and everything that is too far to walk to: the real country, each thing at its place. */
  await rest();
  const country = await createCountry('k25/coast', { scene, lit: () => game.shared.lit }, rest);

  /* What stands still is one picture, all of it: one thing to draw for each material. Before every picture engine/sieve.js draws of it what one can see from there (town.js, watch): so it has not
     to be divided into parts by hand, and whatever is behind one's back or behind a house costs nothing. Only its black edges are in parts: those of a part that is far away are not
     drawn at all (index.js, FAR). 'back': all of it behind the lens of whoever wakes up and looks to the west. */
  /* Thin things (poles, lamps, the clock) do not stop the camera. Where one would stand right before the lens it goes away in squares (thin() in look.js). */
  const whole = batch(bake, { whole: true }), beyond = batch(bake, { whole: true }), across = batch(bake, { whole: true }), edges = {}, slim = batch(bake), slimAcross = batch(bake), partOf = (x, z, wide, x0) => wide > 36 ? 'ground' : x > 68.4 && Math.abs(z) > 13 ? 'sides' : x0 > 86.2 ? 'back' : x > 79.9 ? 'top' : x > 68.4 ? 'hill' : x > 47 ? 'upper' : x > 30 ? 'slope' : x < WEST - .5 ? 'pier' : z < -19 ? 'road' : 'square';
  const b = {
    /* land: 'beyond': what is left out as soon as nobody is near it, black edges and all. 'across': what is the plain's, over the canal, and seen from everywhere here */
    add(sh, material, { at: m, land, ...o } = {}) {
      const s = m ? placed(sh, m) : sh; if (land === 'beyond' || land === 'across') { (land === 'beyond' ? beyond : across).add(s, material, o); return b; } if (material) whole.add(s, material, { ...o, line: false }); if (!o.line) return b;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; for (let i = 0; i < s.pos.length; i += 3) { x0 = Math.min(x0, s.pos[i]); x1 = Math.max(x1, s.pos[i]); z0 = Math.min(z0, s.pos[i + 2]); z1 = Math.max(z1, s.pos[i + 2]); }
      (edges[partOf((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0), x0)] ??= batch(bake, { whole: true })).add(s, null, { line: true }); return b;
    }
  };
  /** Parts of a thing into the still picture, where it stands. */
  const put = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1) => { const m = pose(x, y, z, turn, size); for (const p of parts) b.add(p.s, mat[p.m], { at: m, tint: p.tint, line: p.line, lit: p.lit }); };
  const thinly = (parts, x, y, z, turn = 0) => { const m = pose(x, y, z, turn); for (const p of parts) slim.add(p.s, mat[p.m === 'sheet' ? 'thinSheet' : 'thin'], { at: m, tint: p.tint, line: p.line, lit: p.lit }); };
  /** A thing that moves: a group of its own. */
  const thing = (parts, x = 0, y = 0, z = 0, turn = 0) => { const k = batch(bake), g = new THREE.Group(); for (const p of parts) k.add(p.s, mat[p.m], { tint: p.tint, line: p.line, lit: p.lit }); g.add(k.build()); g.position.set(x, y, z); g.rotation.y = turn; scene.add(g); return g; };
  /** What is small and stands alone is one more thing to draw, however far away it is. So it is left out for whoever is further from it than `reach`: there it
      is two or three dots. Its own `visible` stays its own business: what goes away is the group round it. */
  const tiny = [], upTo = (reach, x, z, ...things) => { const g = new THREE.Group(); g.matrixAutoUpdate = false; g.name = 'small'; scene.add(g); for (const o of things) g.add(o); tiny.push({ g, x, z, reach }); };
  const ground = (points, y, m, o = {}) => b.add(slab(points, y, o), mat[m], { tint: o.tint, line: o.line ?? false, land: o.land });
  const air = { cam: false, air: true }, wall = (x0, x1, z0, z1, y0 = 0, y1 = 12) => solids.push(box(x0, x1, z0, z1, y0, y1, air));   /* nobody sees it: whoever talks beyond it is not hidden (free() in shot.js), and nobody gets over it, whatever or whomever he stands on */

  /* ---------- The land ---------- */
  /* where the paving of the quay meets the ground of the village: a kerb, and not only a line between two colours. It ends before the floor of the tolls */
  b.add(block(1.86, 2.14, EARTH - .1, G + .035, -31.1, SQUARE.z0, { size: 1.6, skip: 'xXzZy' }), mat.flag, { tint: '#fff0de' });
  /* the quay, all along the bay. Its black edge is only at the water: an outline would come up through the rounds of the machines. And it has sides only
     there: inland it lies a finger over the earth, and a side would be a line of shade along the paving */
  const GREEN = [[17.5, -19], [HILL.x0, -19], [HILL.x0, NORTH], [12.9, NORTH], [12.9, -33]], ROAD = [[2, -12], [17.4, -12], [17.4, -17.2], [12.6, -33], [2, -33]];
  /* what lies over the bare earth: the square, the road, the tolls, both greens, the steps, the platform with the terraces beside it (town.js), the hill, and every house */
  const EARTHED = lids([rect(SQUARE.x0, SQUARE.x1 + .4, SQUARE.z0, SQUARE.z1), ROAD, rect(2, 12.6, -46, -33), GREEN, rect(2.7, HILL.x0, 20, BEACH.z0), rect(LANE.x0, LANE.x1, LANE.z0, LANE.z1), rect(43.54, HILL.x0, -19, -6), rect(44.04, HILL.x0, 6, 19), rect(58, HILL.x0, -6, 6), rect(56, HILL.x0, NORTH, -18), rect(56, HILL.x0, 18, 50),
    ...HOUSES.map(([x0, x1, z0, z1]) => rect(x0, x1, z0, z1))]), MACHINES = lids([ROUNDS.turnstile, ROUNDS.tolls, ROUNDS.alarm]);
  ground(rect(WEST, 2, NORTH, BEACH.z0), PAVE, 'flag', { net: { hid: MACHINES, step: 4 }, sides: (x, z, a, c) => x === WEST && a === WEST || z === NORTH && c === NORTH });
  for (const e of [[WEST - .03, WEST + .03, NORTH + .03, -PIER.z], [WEST - .03, WEST + .03, PIER.z, BEACH.z0], [WEST - .03, BRIDGE.x0 - .5, NORTH - .03, NORTH + .03]]) b.add(block(e[0], e[1], PAVE - .1, PAVE + .012, e[2], e[3], { size: 0 }), mat.plain, { tint: C.ink, lit: false });
  await rest();
  ground(rect(2, HILL.x0, NORTH, BEACH.z0), EARTH, 'sand', { tint: '#dcc4a8', net: { hid: EARTHED, step: 4 } }); ground(rect(BEACH.x1, HILL.x0, BEACH.z0, 50), EARTH, 'sand', { tint: GRASS, net: { hid: EARTHED } });
  /* grass under the olives of the grove and in the gardens: from the hill the town is white between two greens */
  { const net = { hid: lids([rect(56, HILL.x0, NORTH, -18), rect(56, HILL.x0, 18, 50)]) }; ground(GREEN, EARTH + .012, 'sand', { sides: false, tint: GRASS, net }); ground(rect(2.7, HILL.x0, 20, BEACH.z0), EARTH + .012, 'sand', { sides: false, tint: GRASS, net }); }
  ground(rect(SQUARE.x0, SQUARE.x1 + .4, SQUARE.z0, SQUARE.z1), PAVE, 'cobble', { sides: false, net: {} });
  /* the road to the bridge is paved from the quay to the wall of the grove */
  ground(ROAD, PAVE, 'cobble', { sides: false, tint: '#f6e6da', net: {} });
  ground(rect(2, 12.6, -46, -33), PAVE, 'flag', { sides: false, net: { hid: MACHINES, step: 4 } });
  ground(rect(2, HILL.x0, NORTH - .02, NORTH), EARTH, 'flag', { top: false });   /* and the bank of the canal is of the same stone as the quay */
  /** Only the edge of a floor, from a little inside `inner` to `out`: the rest of it would lie under another one, and be painted for nobody. */
  const hoop = (inner, out, y, m, { tint, size = 3.2 } = {}) => b.add(shape(tri => { const n = inner.length, cx = inner.reduce((a, p) => a + p[0], 0) / n, cz = inner.reduce((a, p) => a + p[1], 0) / n, q = ([x, z]) => [x, y, z, x / size, -z / size], low = inner.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x - (x - cx) / d * .12, z - (z - cz) / d * .12]; }); let area = 0; out.forEach(([x, z], i) => { const [a, c] = out[(i + 1) % n]; area += x * c - a * z; });
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, f = [q(out[i]), q(out[j]), q(low[j]), q(low[i])]; if (area > 0) f.reverse(); tri(f[0], f[1], f[2]); tri(f[0], f[2], f[3]); } }, { flat: true }), mat[m], { tint });
  /* the pier, its head and the foot of the lighthouse are one height and one stone: where one ends inside the other there is no step, and no line of shade across the paving */
  ground(rect(PIER.x0 - .4, PIER.x1, -PIER.z, PIER.z), G - .02, 'flag', { sides: false, net: {} });
  /* of the round head only the rim: inside it lies the floor of the machine */ hoop(ROUNDS.light, round(HEAD.x, HEAD.z, HEAD.r, 28), G - .02, 'flag'); ground(round(TOWER.x, TOWER.z, 4, 14), G - .02, 'flag', { sides: false });
  /* and one edge runs round all three, with one black line at the water and none across the paving */
  await rest();
  { const arc = (c, r, a, z, n) => Array.from({ length: n + 1 }, (_, i) => { const w = a + (z - a) * i / n; return [c + Math.cos(w) * r, Math.sin(w) * r]; }), d = HEAD.x - TOWER.x, m = (HEAD.r ** 2 - 16 + d * d) / (2 * d), h = Math.sqrt(HEAD.r ** 2 - m * m), a0 = Math.asin(PIER.z / HEAD.r), a1 = Math.PI - Math.atan2(h, m), b = Math.atan2(h, d - m);
    ground([[PIER.x1, -PIER.z], [PIER.x1, PIER.z], ...arc(HEAD.x, HEAD.r, a0, a1, 13), ...arc(TOWER.x, 4, b, TAU - b, 12).slice(1, -1), ...arc(HEAD.x, HEAD.r, TAU - a1, TAU - a0, 13)], G - .02, 'flag', { top: false, line: true, sides: (x, z, a, c) => x !== PIER.x1 || a !== PIER.x1 }); }
  /* Beyond the canal the ground is the plain itself (land/country.js): a second one over it would shimmer. Only the road is ours. */
  ground(rect(BRIDGE.x0 - .5, BRIDGE.x1 + .5, -66, FAR), PAVE, 'cobble', { sides: false, tint: '#f1dccb', land: 'across' });
  /* The rounds of the automata: smooth pale plaster with a darker rim, a place that somebody made for something. */
  const plaster = (points, y) => {
    const cx = points.reduce((a, p) => a + p[0], 0) / points.length, cz = points.reduce((a, p) => a + p[1], 0) / points.length, out = points.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x + (x - cx) / d * .16, z + (z - cz) / d * .16]; });
    ground(points, y, 'plaster', { sides: false }); hoop(points, out, y - .008, 'plain', { tint: '#b98d83' });
  };
  plaster(ROUNDS.turnstile, G); plaster(ROUNDS.light, G); plaster(ROUNDS.alarm, G); plaster(ROUNDS.tolls, G);

  solids.push(box(WEST, 80, NORTH, BEACH.z0, -3, G), box(BEACH.x1, 80, BEACH.z0, 50, -3, G), box(PIER.x0 - 2, PIER.x1, -PIER.z, PIER.z, -3, G), circle(HEAD.x, HEAD.z, HEAD.r, -3, G), circle(TOWER.x, TOWER.z, 4, -3, G),
    box(-30, 90, -150, FAR, -3, G, { surface: 'soil' }));

  /* The balcony, its low wall, and the steps down. */
  const { x0: bx0, x1: bx1, z0: bz0, z1: bz1, y: by, wall: bw } = BALCONY;
  ground(rect(bx0, bx1 + .4, bz0, bz1), by, 'flag', { y0: by - .3, net: { step: 3 }, sides: (x, z, a) => x === bx0 && a === bx0 });   /* its back is the foot of the hill. No black edge: where the paving goes on into the ramp and into the steps it looked like a crack. The first step has a white edge as all have (town.js) */
  solids.push(box(bx0, bx1, bz0, bz1, -3, by));
  for (const [x0, x1, z0, z1] of [[bx0, bx0 + .3, bz0, LANE.z0], [bx0, bx0 + .3, LANE.z1, bz1], [bx0, bx1, bz0, bz0 + .3], [bx0, bx1, bz1 - .3, bz1]]) {
    b.add(block(x0, x1, by, by + bw, z0, z1, { size: 0, skip: 'y' }), mat.plain, { tint: C.white, line: true }); solids.push(box(x0, x1, z0, z1, by, by + bw));
  }
  for (let i = 0; i < LANE.steps; i++) {
    const x1 = LANE.x1 - i * LANE.tread, x0 = x1 - LANE.tread, y = by - LANE.rise * (i + 1);
    b.add(block(x0, x1, y - LANE.rise - .02, y, LANE.z0, LANE.z1, { size: 2, skip: 'XyzZ' }), mat.cobble, { tint: i % 2 ? '#ffffff' : '#f6e6da' });
    solids.push(box(x0, x1, LANE.z0, LANE.z1, -3, y));
  }
  b.add(block(TERRACE.x0, TERRACE.x1, 0, TERRACE.y, TERRACE.z0, TERRACE.z1 - .01, { size: 2, skip: 'xXyz' }), mat.cobble, { tint: '#f6e6da', line: true });
  solids.push(box(TERRACE.x0, TERRACE.x1, TERRACE.z0, TERRACE.z1, -3, TERRACE.y));

  /* ---------- Houses ---------- */
  /* Everything that is built: town.js. Here stay the ground, the machines, and what moves. */
  await rest();
  const town = await createTown({ rest, b, solids, casts, mat, T, game, scene, laneY, measures: { LANE, TERRACE, OFFICE, WORKSHOP, CAFE, G, blocks: HIDES } }), roofAt = town.roofAt;
  await rest();
  const hill = await createHill({ b, thinly, put, thing, solids, mat, at, T, game, town }, rest);
  /* Where a house is lower than a wall would be, the steps have a low white wall of their own, two steps at a time. */
  await rest();
  for (let i = 0; i < LANE.steps; i += 2) for (const s of [-1, 1]) {
    const x1 = LANE.x1 - i * LANE.tread, x0 = x1 - 2 * LANE.tread, y = laneY(x1 - .1), z = s < 0 ? LANE.z0 : LANE.z1, inTerrace = s < 0 && x0 >= TERRACE.x0 - .6 && x1 <= TERRACE.x1 + .6;
    if (inTerrace || Math.min(roofAt(x0 + .7, z + s * .6), roofAt(x1 - .7, z + s * .6)) >= y + .9) continue;
    const [a, c] = s < 0 ? [z - .25, z] : [z, z + .25];
    b.add(block(x0, x1, 0, y + .95, a, c, { size: 0, skip: 'y' }), mat.plain, { tint: C.white, line: true }); solids.push(box(x0, x1, a, c, 0, y + .95));
  }

  /* ---------- The telegraph office, the workshop, the café ---------- */
  /** An awning over a front that looks to the south (s 1) or to the north (−1). The lens of whoever is under it stays there with him: from above one saw stripes, and not him. */
  const awning = (w, d, x, y, z, s) => { put(T.awning(w, d), x, y, z, s > 0 ? 0 : Math.PI); for (let i = 0; i < 3; i++) { const a = z + s * d * i / 3, c = a + s * d / 3; solids.push(box(x - w / 2, x + w / 2, Math.min(a, c), Math.max(a, c), y - .5 * (i + 1) / 3 - .04, y - .5 * i / 3 + .04, { veil: true })); } };
  solids.push(box(OFFICE.x0, OFFICE.x1, OFFICE.z0, OFFICE.z1, 0, OFFICE.y1 + .5));
  solids.push(box(37.05, 38.95, TERRACE.z0 + .13, TERRACE.z0 + .19, TERRACE.y + .47, TERRACE.y + .95, hide));
  put(T.bench(1.9), 38, TERRACE.y, TERRACE.z0 + .35); solids.push(box(37.05, 38.95, TERRACE.z0, TERRACE.z0 + .6, TERRACE.y, TERRACE.y + .47, hide), box(40.4, 41.6, TERRACE.z0, TERRACE.z0 + .34, TERRACE.y + .9, TERRACE.y + 1.1, hide));   /* and the sill */
  put([T.P(T.bar(-.6, .6, 0, .07, 0, .32), C.wood)], 41, TERRACE.y + 1, TERRACE.z0 + .02);
  { const { x0, x1, z0, z1, h } = WORKSHOP, y1 = G + h;
    b.add(block(x0 + .3, x1 - .3, EARTH, G, z0 + .3, z1, { size: 0, skip: 'xXyzZ' }), mat.plain, { tint: '#d9b49c' });
    awning(x1 - x0 + .3, 1.5, (x0 + x1) / 2, y1, z1 + .1, 1); put(T.shelf(), (x0 + x1) / 2 - 1.2, G, z0 + .5); put(T.workbench(), x1 - 1.7, G, z0 + 1.5, .12);
    put(T.barrel(), x0 + .8, G, z1 - .7); put(T.crateBox(.55), x0 + .9, G, z0 + 1.1, .3); solids.push(circle(x0 + .8, z1 - .7, .32, G, G + .7, hide), turned(x0 + .9, z0 + 1.1, .55, .55, .3, G, G + .55, hide));
    solids.push(box(x0, x1, z0, z0 + .5, 0, y1), box(x0, x0 + .3, z0, z1, 0, y1), box(x1 - .3, x1, z0, z1, 0, y1), box(x0, x1, z0, z1, y1, y1 + .3), box(x1 - 2.8, x1 - .6, z0 + 1.1, z0 + 1.9, G, G + .88, hide));
    casts.push({ box: [x0, x1, z0, z1 + 1.4], h: .1 }); }
  awning(CAFE.x1 - CAFE.x0 - .6, 1.7, (CAFE.x0 + CAFE.x1) / 2, 3.9, CAFE.z0 - .05, -1);

  /* ---------- Trees ---------- */
  /* The plane tree of the square is town.js. Olives in the grove behind the road, tamarisks along the water. */
  const TREES = [['olive', 24, -24, 1, .3], ['olive', 30, -29, 1.15, -.2], ['olive', 21, -31, .9, .25], ['olive', 36, -24, 1.1, .2], ['olive', 27, -36, 1, -.3], ['olive', 38, -33, 1.2, .1], ['olive', 17, -38, .95, .3], ['olive', 34, -18.5, 1, .2], ['olive', 41, -41, 1.1, -.2], ['olive', 50, -30, 1.2, .25],
    ['tamarisk', -8.5, 14, 1, .4], ['tamarisk', -8.8, 23, 1.15, .5], ['tamarisk', -9, -19.6, 1, .45], ['tamarisk', -8.6, -27.5, .9, .5]];
  await rest();
  for (const [kind, x, z, size, lean] of TREES) { town.place(town.green[kind](size * 1.15, lean), x, G, z, x * 1.7); const bent = kind === 'tamarisk' ? lean * 1.5 : 0;   /* its crown is not over its foot */ solids.push(circle(x, z, .3, G, G + 2.2, hide), circle(x + Math.cos(x * 1.7) * bent, z - Math.sin(x * 1.7) * bent, (bent ? 2.4 : 1.9) * size, G + (bent ? 2.6 : 2.2), G + 4.8, { veil: true })); casts.push({ round: [x + .8, z, 1.8 * size], h: 1.8 }); }
  /* A wall of stone along points [x, z]: as high as a shoulder, and nobody gets over it. */
  const fenced = (points, high = 1.5, thick = .4) => { const half = mitre(points, thick), pieces = points.slice(1).map(([x, z], i) => {
    const [a, c] = points[i], [p, r] = half[i], [u, v] = half[i + 1], q = [[a + p, c + r], [x + u, z + v], [x - u, z - v], [a - p, c - r]], is = (n, x0, z0) => Math.hypot(x0 - q[n][0], z0 - q[n][1]) < 1e-6, inner = [i + 2 < points.length ? [1, 2] : [], i ? [3, 0] : []];
    solids.push(poly(q, G - .5, G + high + 1.6)); return slab(q, G + high, { y0: EARTH, size: 1.6, sides: (x0, z0, x1, z1) => !inner.some(([n, m]) => n !== undefined && (is(n, x0, z0) && is(m, x1, z1) || is(m, x0, z0) && is(n, x1, z1))) });
  }); for (const s of seamless(pieces)) b.add(s, mat.flag, { tint: '#e3c7c0', line: true }); };
  fenced(GROVE); fenced(GARDEN, 1.9);

  /* ---------- Poles, wires and lamps ---------- */
  /* Wires only where the story has them (docs/world.md): one line from the first pole on the platform over the mast of the telegraph office and up the
     road to the bridge, and one from the lighthouse along the pier and the quay to the one pole of the tolls, which stands at the corner of the canal
     where it is before nobody's eyes. All of it goes on to the tower by land. No lamp has a wire. One pole on the pier and no more: from the square and from
     the street the others stood exactly before the tower, and it was one more pole. */
  const TOP = T.POLE - .56, wires = [], POLES = {
    t1: [58.8, -5.5, by], k1: [-9.4, -7.6], p1: [-35.5, -4.1, G + .001], h1: [-51, -5.8], light: [-63.5, -3.25],
    r1: [16.3, -18.7, G, 1.2], r3: [12, -30.2, G, 1.2], A: [-9.6, -43.4, G, 1.57], s1: [-10.4, -31.2, G, 1.57], s2: [-10.4, -17, G, 1.57],
    n1: [9, -58, EARTH, 1.45]   /* the first pole of the plain, just over the bridge: the wire of the road ends on it, and not in the air */
  };
  /* Where a wire is tied to a house instead: the mast of the office, and a corner of two roofs on its way to the road. */
  const HOOKS = { t0: [39, OFFICE.y1 + 5.6, (OFFICE.z0 + OFFICE.z1) / 2], t2: [29, roofAt(29, -11.6) + .2, -11.9], t3: [24, roofAt(24, -18) + .2, -18.2] };
  /** Where the two wires are tied to a pole (s: −1, 1), or its middle (0). */
  const tie = (name, s = 0) => { if (HOOKS[name]) return HOOKS[name]; const [x, z, y = G, turn = 0] = POLES[name]; return [x + Math.sin(turn) * .65 * s, y + (name === 'n1' ? 5.9 : TOP), z + Math.cos(turn) * .65 * s]; };
  /* Nothing lies on the floor of a machine that is no part of it, and in a drawing a shadow is a line like the others: a pole that would throw one there throws none, and
     neither does one that stands at the water. */
  const reads = (x, z) => Object.values(ROUNDS).some(p => { let odd = false; p.forEach(([a, b], i) => { const [c, d] = p[(i + 1) % p.length]; if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) odd = !odd; }); return odd; }), falls = (x, z, long) => x > WEST && !Array.from({ length: 24 }, (_, i) => x + i / 23 * long).some(a => reads(a, z - .3) || reads(a, z) || reads(a, z + .3));
  await rest();
  for (const [name, [x, z, y = G, turn = 0]] of Object.entries(POLES)) { if (name === 'n1') { const m = pose(x, y, z, 0, 6 / T.POLE); for (const p of T.pole(turn)) slimAcross.add(p.s, mat[p.m === 'sheet' ? 'thinSheet' : 'thin'], { at: m, tint: p.tint, line: p.line, lit: p.lit }); } else thinly(T.pole(turn), x, y, z); solids.push(circle(x, z, .12, y, y + T.POLE, hide)); if (y === G && falls(x, z, 6.9)) casts.push({ box: [x - .1, x + .1, z - .12, z + .12], h: 4.5 }); }
  /** A wire hangs between two points: n pieces of line. */
  const hang = (a, c, sag = .5, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; });
  const span = (p, q, sag) => wires.push(hang(typeof p === 'string' ? tie(p) : p, typeof q === 'string' ? tie(q) : q, sag));
  const GALLERY = [TOWER.x + 1.4, G + TOWER.gallery + .9, -2.4];
  for (const [p, q, sag = .7] of [['t1', 't0', .25], ['t0', 't2', .3], ['t2', 't3', .3], ['t3', 'r1', .4], ['k1', 'p1', 1.3], ['p1', 'h1', .9], ['r1', 'r3'], ['s1', 's2'], ['s2', 'k1']]) span(p, q, sag);
  /* over the bridge it goes on to the first pole of the plain, and from there to the next one, which is the country's (land/country.js) */
  const wiresAcross = []; { const [x, y, z] = FAR_POLES.find(p => p[2] < -60); wires.push(hang(tie('h1'), GALLERY, .9), hang(tie('r3'), tie('n1'), 1.2)); wiresAcross.push(hang(tie('n1'), [x, y + 5.9, z], 1.2)); }
  /* Lamps, where a street needs one: [x, z, ground]. Those of the main street hang on a wall. They had just gone on yesterday evening at 7:12,
     when everything got stuck, and so they burn still (docs/feedback.md, 19; docs/script.md). */
  const LAMPS = [[45.1, LANE.z1 - .51, laneY(45.1), 'wall'], [37.4, LANE.z1 - .51, laneY(37.4), 'wall'], [26.9, 9.7], [2.7, -8.4], [-10.6, 8.2], [12.1, -44.4]];
  LAMPS.forEach(([x, z, y = G, where]) => {
    if (where) thinly(T.lantern(true), x, y, z); else { thinly([...T.lamp(), ...T.lampGlass(true)], x, y, z); solids.push(circle(x, z, .14, y, y + 4.2, hide)); if (y === G) casts.push({ box: [x - .1, x + .1, z - .12, z + .12], h: 3.2 }); }
  });
  const line = new THREE.LineBasicMaterial({ color: '#4f2f44', fog: false }), asLines = list => list.flatMap(w => w.slice(1).flatMap((p, i) => [...w[i], ...p]));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(asLines(wires), 3)); const m = new THREE.LineSegments(g, line); m.name = 'wires'; m.matrixAutoUpdate = false; scene.add(m); }
  const wireAcross = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(asLines(wiresAcross), 3)), line); wireAcross.name = 'wire across'; wireAcross.matrixAutoUpdate = false;
  /* The wires that leave a machine for the tower: they can come down. Each hangs from its first point. */
  const LIVE = { light: [[tie('light'), tie('h1')]], tolls: [[tie('A'), tie('s1')]] };
  const liveNames = Object.keys(LIVE), liveK = Object.fromEntries(liveNames.map(n => [n, 1])), liveGeo = new THREE.BufferGeometry();
  /** Dead: down along its own pole, and there it lies rolled up, thick enough to be a cable and not a scratch on the picture. */
  const foot = (a, c) => { const d = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1; return [a[0] + (c[0] - a[0]) / d * .13, a[2] + (c[2] - a[2]) / d * .13]; };
  const dead = (a, c) => { const [x, z] = foot(a, c); return Array.from({ length: 7 }, (_, i) => i ? [x, a[1] + (G + .1 - a[1]) * i / 6, z] : a); };
  await rest();
  const rolls = Object.fromEntries(liveNames.map(n => { const [[a, c]] = LIVE[n], [x, z] = foot(a, c), ring = (r, y, dx) => pipe(Array.from({ length: 10 }, (_, i) => [dx + Math.cos(i / 9 * TAU) * r, y, Math.sin(i / 9 * TAU) * r, .045]), 4, [0, 0, 1, 1], { ends: [null, null] });
    const g = thing([[T.bar(-.035, .035, 0, a[1] - G, -.035, .035), 0], [ring(.36, .05, -.3), 1], [ring(.29, .12, -.26), 1]].map(([s, line]) => T.P(s, '#4f2f44', !!line)), x, G, z, n === 'light' ? 0 : Math.PI / 2); return [n, { g, solid: circle(x, z, .42, G, G + .5, hide) }]; }));
  function drawLive() {
    const list = liveNames.flatMap(n => LIVE[n].map(([a, c]) => { const up = hang(a, c, .6), down = dead(a, c), k = liveK[n]; return up.map((p, i) => p.map((v, j) => down[i][j] + (v - down[i][j]) * k)); }));
    liveGeo.setAttribute('position', new THREE.Float32BufferAttribute(asLines(list), 3)); for (const n of liveNames) rolls[n].g.visible = liveK[n] < .02;
  }
  drawLive();
  { const m = new THREE.LineSegments(liveGeo, line); m.name = 'live wires'; m.matrixAutoUpdate = false; m.frustumCulled = false; scene.add(m); }

  /* ---------- Light that goes on ---------- */
  const haloMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; })();
  const halo = (x, y, z, size, colour = C.glow) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: colour, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.visible = false; scene.add(s); return s; };
  const bright = (shape3, colour, x, y, z) => { const k = batch(), g = new THREE.Group(); k.add(shape3, mat.plain, { tint: colour, lit: false }); g.add(k.build()); g.position.set(x, y, z); g.visible = false; scene.add(g); return g; };

  /* those of the street lamps never change: one object for all of them. A dot is as wide as a sprite of 1.5 m */
  { const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(LAMPS.flatMap(([x, z, y = G]) => [x, y + 2.95 * T.LAMP, z]), 3)), h = new THREE.Points(g, new THREE.PointsMaterial({ map: haloMap, color: C.glow, size: 1.5 / Math.tan(27.5 * Math.PI / 180), opacity: .4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); h.name = 'halos'; h.matrixAutoUpdate = false; scene.add(h); }

  /* ---------- The turnstile ---------- */
  put(T.turnBox(), BAR.x, G, -.78); put(T.slotPost(), SLOT.x, G, SLOT.z);
  put(T.fence(1.05), BAR.x, G, -2.5); put(T.fence(.9), BAR.x, G, .55);
  for (const z of [-2.42, 2.42]) thinly([T.P(T.bar(-.09, .09, 0, 3.75, -.09, .09), '#4b3a4c')], BAR.x + .25, G, z);
  put(T.booth('S'), KIOSK.x, G, KIOSK.z); casts.push({ box: [KIOSK.x - 1.1, KIOSK.x + 1.1, KIOSK.z - 1.1, KIOSK.z + 1.1], h: 1.1, most: .3 });
  const rotor = thing(T.rotor(), BAR.x, G + .98, -.78, -Math.PI / 2), gateDoor = thing(T.gate(), GATE.x, G, GATE.z0), coin = thing(T.coin(), SLOT.x + .2, G + 1.3, SLOT.z);
  coin.visible = false; upTo(70, BAR.x, 0, rotor, gateDoor);
  const lights = { red: bright(block(-.09, .09, 0, .14, -.09, .09, { size: 0, skip: 'y' }), '#ff4a3a', BAR.x, G + .98, -.94), green: bright(block(-.09, .09, 0, .14, -.09, .09, { size: 0, skip: 'y' }), '#6dff8a', BAR.x, G + .98, -.94) };
  const lightHalo = { red: halo(BAR.x, G + 1.08, -.94, .9, '#ff5a40'), green: halo(BAR.x, G + 1.08, -.94, .9, '#6dff8a') };
  const barSolid = box(BAR.x - .1, BAR.x + .1, -.6, .5, G, G + 1.2, { barrier: 'bar', cam: false }), gateSolid = box(GATE.x - .08, GATE.x + .08, GATE.z0, GATE.z1, G, G + 1.2, { barrier: 'gate', cam: false }), gateOpen = turned(GATE.x + .37, GATE.z0 - .33, 1, .08, .73, G, G + 1.05, hide);   /* open it stands beside the fence, out of the way */
  solids.push(box(BAR.x - .2, BAR.x + .2, -1, -.56, G, G + 1, hide), box(SLOT.x - .16, SLOT.x + .16, SLOT.z - .2, SLOT.z + .2, G, G + 1.3, hide), box(BAR.x - .06, BAR.x + .06, -2.5, -1.45, G, G + 1, hide), box(BAR.x - .06, BAR.x + .06, .5, GATE.z0, G, G + 1, hide),
    box(KIOSK.x - 1.1, KIOSK.x + 1.1, KIOSK.z - 1.1, KIOSK.z + 1.1, G, G + 3.8), box(KIOSK.x - .7, KIOSK.x + .7, KIOSK.z + 1.1, KIOSK.z + 1.4, G + .95, G + 1.1, hide), ...[-2.42, 2.42].map(z => circle(BAR.x + .25, z, .12, G, G + 3.7, hide)), barSolid, gateSolid);
  /* blown against the booth and the fence, where nobody stands: feet would sink into a heap that lies in the way */
  const sandHeap = thing([[-8.35, -5.35, .95], [-11.4, -2.1, .7]].map(([x, z, r]) => ({ s: loft([[-.012, r, r * .8, x, z], [.1, r * .7, r * .55, x, z], [.16, r * .3, r * .22, x + .1, z]], 7), m: 'sand', tint: '#ffffff', line: false })), 0, G, 0);

  /* ---------- The pier and the lighthouse ---------- */
  for (const [x, s] of [[-16, 1], [-22, -1], [-28, 1], [-34, -1], [-40, 1], [-46, -1]]) { put(T.bollard(), x, G, s * 2.2); solids.push(circle(x, s * 2.2, .17, G, G + .5, hide)); }
  for (const [x, z] of [[WEST + .5, -12.5], [WEST + .5, 14], [WEST + .5, -30], [WEST + .5, 22]]) { put(T.bollard(), x, G, z); solids.push(circle(x, z, .17, G, G + .5, hide)); }
  await rest();
  put(T.lighthouse(), TOWER.x, G, TOWER.z); casts.push({ box: [TOWER.x, TOWER.x + 2, -1.9, 1.9], h: 2, most: .9 });
  solids.push(circle(TOWER.x, TOWER.z, TOWER.r, G, G + TOWER.h), circle(TOWER.x, TOWER.z, 3, G + TOWER.gallery - .2, G + TOWER.gallery, hide));
  /* Its door, on the side of the pier: a leaf that opens inwards, and the dark behind it (P.door, room.door). */
  const doorway = new THREE.Group(), leaf = thing(T.lightDoor[1]); doorway.add(thing(T.lightDoor[0]), leaf); doorway.position.set(TOWER.x + TOWER.r * Math.cos(Math.PI / 10) + .006, G, T.LEAF / 2); doorway.rotation.z = T.LEAN; scene.add(doorway);
  /* A lever swings from side to side as one looks at it, and its word stands on a board behind it. face: where the board looks. */
  const LEVERS = { up: { x: -68, z: -1.5, word: 'ΔΥΝΑΜΩΣΕ', face: Math.PI / 2 }, down: { x: -68, z: 1.5, word: 'ΧΑΜΗΛΩΣΕ', face: Math.PI / 2 } };
  for (const l of Object.values(LEVERS)) {
    const sn = Math.sin(l.face), cs = Math.cos(l.face), px = l.x - sn * .42, pz = l.z - cs * .42, w = l.word.length * .165;
    put(T.leverStand(), l.x, G, l.z, Math.PI / 2); solids.push(circle(l.x, l.z, .32, G, G + .86, hide));
    l.arm = thing(T.leverArm(), l.x, G + .84, l.z, Math.PI / 2); l.t = 0; l.held = false; l.arm.rotation.z = -.55;
    b.add(block(-.04, .04, 0, 1.5, -.04, .04, { size: 0, skip: 'yY' }), mat.plain, { at: pose(px, G, pz), tint: '#4b3a4c' });
    b.add(T.bar(-w / 2 - .08, w / 2 + .08, -.23, .23, 0, .05), mat.plain, { at: pose(px, G + 1.72, pz, l.face), tint: C.blue, line: true });
    upTo(60, l.x, l.z, l.arm, game.writing({ at: { x: px + sn * .055, y: G + 1.72, z: pz + cs * .055 }, face: l.face, w, h: .36, text: l.word, ink: C.white }).mesh);
  }
  const lampRoom = { x: TOWER.x, y: G + TOWER.gallery + 1.55, z: TOWER.z }, lampGlow = bright(loft([[-1.42, 1.5], [1.42, 1.5]], 8), '#fff0b0', lampRoom.x, lampRoom.y, lampRoom.z), lampHalo = halo(lampRoom.x, lampRoom.y, lampRoom.z, 5);
  const beam = (() => {
    const pos = [], col = [], L = 85, c = [1, .86, .5], add = (...v) => v.forEach(([x, y, z, k]) => { pos.push(x, y, z); col.push(c[0] * k, c[1] * k, c[2] * k); });
    for (const s of [-1, 1]) { add([0, 0, 0, .55], [s * L, 0, -7, 0], [s * L, 0, 7, 0]); add([0, 0, 0, .55], [s * L, -5, 0, 0], [s * L, 5, 0, 0]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: true }));
    m.name = 'beam'; m.position.set(lampRoom.x, lampRoom.y, lampRoom.z); m.visible = false; m.frustumCulled = false; scene.add(m); return m;
  })();

  /* ---------- The tolls and the bridge ---------- */
  ground(rect(-20, 90, FAR - .04, FAR - .03), G, 'flag', { top: false, tint: '#f2c980', land: 'across' });   /* the bank over there, in the brown stone it has in the plain, a finger behind the real one */
  const { x0: laneW, x1: laneE, z: line0 } = GATEWAY, H = T.TOLL, front = BOOTH.z + H.z;   /* front: the wall with the window */
  put(T.tollhouse(), BOOTH.x, G, BOOTH.z); solids.push(box(BOOTH.x - H.x, BOOTH.x + H.x, BOOTH.z - H.z, front, G, G + H.sill), box(BOOTH.x - H.x, BOOTH.x + H.x, BOOTH.z - H.z, front, G + H.lintel, G + H.top), box(BOOTH.x - H.x, BOOTH.x + H.x, BOOTH.z - H.z, BOOTH.z - H.z + .2, G, G + H.top),
    ...[-1, 1].map(s => box(BOOTH.x + s * (H.x + H.half) / 2 - (H.x - H.half) / 2, BOOTH.x + s * (H.x + H.half) / 2 + (H.x - H.half) / 2, BOOTH.z - H.z, front, G, G + H.top)),   /* round the window: one sees in, and nobody fits through */
    box(BOOTH.x - 1, BOOTH.x + 1, front, front + .7, G, G + H.sill, hide)); casts.push({ box: [BOOTH.x - H.x, BOOTH.x + H.x, BOOTH.z - H.z, front], h: 2 });
  /* The lane from the bar to the bridge is closed on both sides: past the bar there is no other way than the bar. */
  town.place(town.green.bloom(2.1, 2.4, 6), BOOTH.x + .25, G - .1, BOOTH.z - H.z + .04, Math.PI);   /* on its back, which one sees from the bridge */
  put(T.boomPost(), laneE + .1, G, line0); put(T.fork(), laneW, G, line0); solids.push(box(laneE - .06, BOOTH.x - H.x, line0 - .3, line0 + .1, G, G + 1.5, hide), circle(laneW, line0, .1, G, G + 1.35, hide));
  for (const [x, to] of [[laneW, line0], [laneE + .16, BOOTH.z - H.z]]) { put(T.fence(to - NORTH - .1), x, G, NORTH + .1); solids.push(box(x - .06, x + .06, NORTH, to, G, G + 1.4, hide)); }
  /* What Φανή left on her window when she went out, at the height of the eyes: as long as it hangs there it is dark behind the glass. Both last until the lighthouse shines. */
  const NOTE = { x: BOOTH.x, y: G + 1.62, z: front }, indoors = thing(T.tollLight().map(p => ({ ...p, lit: false })), BOOTH.x, G, BOOTH.z), shut = thing(T.tollShut(), BOOTH.x, G, BOOTH.z); let paper = null;
  const leave = yes => { indoors.visible = !yes; shut.visible = yes; if (yes === !!paper) return; paper?.remove(); paper = yes ? game.writing({ at: { ...NOTE, z: NOTE.z + .06 }, face: 0, w: 1.4, h: .95, ground: '#fff8ea', ink: C.ink, draw: pen => ['Έχω βγει με τη βάρκα.', 'Θα γυρίσω μόλις', 'δυναμώσει ο φάρος.', 'Φανή'].forEach((t, i) => pen.text(t, i < 3 ? .7 : 1.04, .16 + i * .21, { size: .145 })) }) : null; };
  leave(true);
  const HINGE = { x: laneE - .02, y: G + 1.2, z: line0 }, boom = thing(T.boom(), HINGE.x, HINGE.y, HINGE.z), boomSolid = box(laneW, laneE, line0 - .1, line0 + .1, G, G + 1.4, { barrier: 'toll', cam: false });
  solids.push(boomSolid);
  /* The siren: its glass is lit while the alarm rings, and two red beams go round with it, down to the ground, where whoever looks from above sees them. */
  put(T.siren(), BOOTH.x, G + H.top, BOOTH.z + .35);
  const wail = new THREE.Group(), redHalo = halo(BOOTH.x, G + H.top + .3, BOOTH.z + .35, 3, '#ff4a34'); wail.position.set(BOOTH.x, G + H.top + .28, BOOTH.z + .35); wail.visible = false; scene.add(wail);
  { const k = batch(); for (const p of T.siren(true)) k.add(p.s, mat.plain, { tint: p.tint, lit: false }); const glass = k.build(); glass.position.y = -.28; glass.updateMatrix(); wail.add(glass);
    const pos = [], col = [], L = 5.2, down = H.top + .2; for (const d of [-1, 1]) for (const [x, y, z, a] of [[0, 0, 0, .75], [d * L, -down, -1.5, .12], [d * L, -down, 1.5, .12]]) { pos.push(x, y, z); col.push(1, .2, .12, a); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    const rays = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: true })); rays.name = 'siren'; rays.renderOrder = 3; rays.frustumCulled = false; wail.add(rays); }
  const money = thing(T.coin(), BOOTH.x, G, front + .26), TRAY = G + H.sill + .058; money.visible = false;
  for (const z of [NORTH - .3, FAR + .3]) { put(T.gantry(), 6, G, z); for (const x of [3.75, 8.25]) solids.push(box(x - .2, x + .2, z - .2, z + .2, G, G + 8, hide)); }
  /* the chains from the beam to the end of each half */
  const chainGeo = new THREE.BufferGeometry(), chains = new THREE.LineSegments(chainGeo, line); chains.name = 'chains'; chains.matrixAutoUpdate = false; chains.frustumCulled = false; scene.add(chains);
  const raised = box(BRIDGE.x0, BRIDGE.x1, NORTH - 1.5, NORTH, G, G + 4, { veil: true }); solids.push(raised);   /* as long as it stands up the lens stays before it: from behind it one saw planks */
  const hangUp = a => { const s = Math.sin(a), c = Math.cos(a), list = []; raised.y1 = G + 4 * s; for (const [z0, k] of [[NORTH, -1], [FAR, 1]]) for (const x of [BRIDGE.x0 + .05, BRIDGE.x1 - .05]) list.push(x, G + T.GANTRY, z0 + k * .3, x, G + .3 * c + 3.9 * s, z0 + k * (3.9 * c - .3 * s)); chainGeo.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); };
  const near = thing(T.leaf(), BRIDGE.x0, G, NORTH), far = thing(T.leaf(true), BRIDGE.x0, G, FAR);
  const bridgeWall = box(BRIDGE.x0 - .5, BRIDGE.x1 + .5, NORTH - .35, NORTH, G, G + 3, { barrier: 'bridge', cam: false }), deck = box(BRIDGE.x0, BRIDGE.x1, FAR, NORTH, G - .25, G, { surface: 'wood' });
  solids.push(bridgeWall, box(BRIDGE.x0 - .3, BRIDGE.x0, FAR, NORTH, G - 1, G + 2, hide), box(BRIDGE.x1, BRIDGE.x1 + .3, FAR, NORTH, G - 1, G + 2, hide));
  /* The Κάμπος begins over there: a road between two fences, a gate, three ricks, a first pole. The plain builds the same ones (land/far/gateway.js). The gate is shut until the plain is in the game;
     then it stands open, and the ground goes on behind it for whoever gets there before the next region does. */
  await rest();
  const through = onward(); for (const p of gateway(through)) b.add(p.s, p.m === 'straw' ? mat.field : mat[p.m], { land: p.rail ? 'beyond' : 'across', at: pose(0, EARTH, 0), tint: p.tint, line: p.line });
  if (through) { ground(rect(BRIDGE.x0 - .5, BRIDGE.x1 + .5, -74, -66), PAVE, 'cobble', { sides: false, tint: '#f1dccb', land: 'across' }); wall(BRIDGE.x0 - 1.1, BRIDGE.x1 + 1.1, -74.3, -74); for (const x of [BRIDGE.x0 - 1.1, BRIDGE.x1 + .8]) wall(x, x + .3, -74, -66); } else wall(GATE_ROAD.x0 - .15, GATE_ROAD.x1 + .15, GATE_ROAD.z0 - .15, GATE_ROAD.z0 + .15);
  wall(BRIDGE.x0 - 1.05, BRIDGE.x0 - .75, -66, FAR); wall(BRIDGE.x1 + .75, BRIDGE.x1 + 1.05, -66, FAR); wall(BRIDGE.x0 - 1.05, BRIDGE.x0 - .3, FAR - .3, FAR); wall(BRIDGE.x1 + .3, BRIDGE.x1 + 1.05, FAR - .3, FAR);

  /* ---------- Boats ---------- */
  await rest();
  for (const [x, z, turn, heel, tint] of [[5.5, 36.2, .5, .2, '#ffffff'], [14.5, 37.6, -.35, -.16, '#ffe9df'], [22, 35.4, 2.7, .18, '#ffffff']]) {
    for (const p of T.boat(tint, false)) b.add(p.s, mat[p.m], { at: pose(x, beachAt(x, z) - .04, z, turn, 1.15, 0, heel), tint: p.tint, line: p.line });
    /* The dinghies lie on their sides a little. The high end is well above the thwarts. */
    for (let i = -2; i <= 2; i++) {
      const u = i * 1.08;
      solids.push(turned(x + u * Math.cos(turn), z - u * Math.sin(turn), 1.08, Math.abs(i) === 2 ? 1.18 : 1.9, turn, 0, beachAt(x, z) + .8 + u * heel, hide));
    }
  }
  for (const [x, z, turn, size] of [[9.5, 33.4, .4, 1], [18.6, 34, 2, 1], [-7.6, 18.5, 1, .8], [-8.2, -22.5, 2.2, .9]]) { const y = beachAt(x, z) ?? G; put(T.nets(), x, y, z, turn, size); solids.push(turned(x, z, 1.7 * size, 1.2 * size, turn, y - .3, y + .36 * size, hide)); }
  /* Five more lie at anchor outside since yesterday. way: from there to a berth, late: the part of its way it sets off after the first. In the first one is Φανή, and the picture is hers
     (index.js): the others follow behind it. Two of them end at the quay of the village, their bows to it, beside the bench of the harbour master. */
  await rest();
  const FLEET = [
    { way: [[-86, 24], [-20, 4.7]], late: 0, rest: .6, berth: 0 }, { way: [[-98, 20], [-62, 15], [-28, 10.6], [-15.7, 15.4]], late: .3, rest: 2.4, berth: Math.PI }, { way: [[-96, -20], [-24, -4.7]], late: .2, rest: -.8, berth: 0 },
    { way: [[-82, -33], [-13.6, -11.5]], late: .3, rest: 3.6, berth: Math.PI / 2 }, { way: [[-104, 14], [-62, 14.4], [-29, 11.4], [-15.8, 18.4]], late: .5, rest: 1.4, berth: Math.PI }
  ].map((f, i) => {
    const { way, rest } = f, g = thing(T.boat(['#ffffff', '#ffe9df', '#fff3c8', '#ffffff', '#e8f0ff'][i]).map(p => ({ ...p, s: moved([p], pose(0, 0, 0, 0, 1.1))[0].s })), way[0][0], -.12, way[0][1], rest);
    const legs = way.slice(1).map((p, j) => Math.hypot(p[0] - way[j][0], p[1] - way[j][1])), total = legs.reduce((a, v) => a + v, 0);
    let ink = null; g.traverse(o => { if (o.material?.isShaderMaterial) ink = o; });   /* far out at anchor a boat has no black line: it would be thinner than a dot */
    return { ...f, g, ink, legs, total };
  });
  /* As long as all of them lie still and he is far from them, they are one thing to draw and not five: at anchor, and later at home. */
  await rest();
  const lying = [0, 1].map(home => { const k = batch(bake), g = new THREE.Group(); FLEET.forEach((f, i) => { const [x, z] = home ? f.way.at(-1) : f.way[0], m = pose(x, -.12, z, home ? f.berth : f.rest, 1.1); for (const p of T.boat(['#ffffff', '#ffe9df', '#fff3c8', '#ffffff', '#e8f0ff'][i])) k.add(p.s, mat[p.m], { at: m, tint: p.tint, lit: p.lit }); }); g.add(town.sift(k.build())); g.name = 'boats that lie'; g.visible = false; scene.add(g); return g; });
  /** How far along its way: [x, z]. */
  function along(f, d) {
    let j = 0; d = Math.max(0, Math.min(f.total, d));
    while (j < f.legs.length - 1 && d > f.legs[j]) d -= f.legs[j++];
    const [ax, az] = f.way[j], [cx, cz] = f.way[j + 1], t = d / f.legs[j]; return [ax + (cx - ax) * t, az + (cz - az) * t];
  }
  function sail(f, k, time, i) {
    const d = k * k * (3 - 2 * k) * f.total, [x, z] = along(f, d), [ax, az] = along(f, d - 3), [cx, cz] = along(f, d + 3), course = Math.atan2(-(cz - az), -(cx - ax)), going = Math.min(1, k * 8, (1 - k) * 8);
    /* the bow is at −x: turn it the way it sails, round a corner of it in six metres, and at both ends the way it lies */
    const lie = k < .5 ? f.rest : f.berth, a = lie + Math.atan2(Math.sin(course - lie), Math.cos(course - lie)) * going;
    f.g.position.set(x, -.12 + Math.sin(time * 1.3 + i * 2) * .035, z); f.g.rotation.set(Math.sin(time * 1.1 + i) * .04, a, 0);
  }

  /* ---------- Small things, each where somebody would have put it ---------- */
  /* Who wanted to go over the bridge yesterday evening has left his cart where he stood in the row, and over the wall of the grove hangs a bougainvillea. */
  await rest();
  town.cart(11.5, -25.6, 1.3, 'jars'); town.cart(13.3, -20.6, 1.12, 'fish');
  town.place(town.green.bloom(2.2, 1.2, 9, true), 12.5, G + 1.5, -37.6, -Math.PI / 2);
  /* The clay stops him, the flowers above its rim do not. */
  for (const [z, f] of [[-32, 'green'], [-32.7, '#e58a8a']]) { town.small(town.green.pot(f), 12.1, G, z, z, 1.5); solids.push(turned(12.1, z, .57, .57, z, G, G + .45, hide)); }
  solids.push(box(62.6, 64.6, bz0 + .36, bz0 + .42, by + .47, by + .95, hide),
    box(2.98, 3.04, 3.6, 5.4, G + .47, G + .95, hide), box(-9.74, -9.68, 10.6, 12.4, G + .47, G + .95, hide));
  put(T.bench(2), 63.6, by, bz0 + .58); solids.push(box(62.6, 64.6, bz0 + .3, bz0 + .85, by, by + .47, hide));
  for (const [x, z, y, size = 1] of [[bx1 - .5, 5.2, by, 1.4], [39.35, TERRACE.z0 + .3, TERRACE.y], [9.2, 11.86, G], [18.8, 11.95, G], [WORKSHOP.x1 + .3, WORKSHOP.z1 + .4, G]]) { town.small(town.green.pot('green'), x, y, z, size > 1 ? 0 : x, size); solids.push(turned(x, z, .38 * size, .38 * size, size > 1 ? 0 : x, y, y + .3 * size, hide)); }
  put(T.barrel(), -8, G, -6.2); put(T.crateBox(.5), -8.7, G, -6.5, .4); solids.push(circle(-8, -6.2, .32, G, G + .7, hide), turned(-8.7, -6.5, .5, .5, .4, G, G + .5, hide));
  put(T.bench(1.8), 3.2, G, 4.5, Math.PI / 2); solids.push(box(2.95, 3.45, 3.6, 5.4, G, G + .47, hide));
  put(T.bench(1.8), -9.9, G, 11.5, -Math.PI / 2); solids.push(box(-10.15, -9.65, 10.6, 12.4, G, G + .47, hide));
  /* The two manuals, and a light that runs over each every few seconds. */
  const BOOKS = { words: { x: 41, y: TERRACE.y + 1.07, z: TERRACE.z0 + .2, turn: .25 }, automaton: { x: KIOSK.x + .35, y: G + 1.1, z: KIOSK.z + 1.25, turn: -.2 } };
  for (const k of Object.values(BOOKS)) { k.g = thing(T.book(), k.x, k.y, k.z, k.turn); k.glint = halo(k.x, k.y + .25, k.z + .06, .9, '#fff3c8'); upTo(45, k.x, k.z, k.g, k.glint); }

  /* ---------- Words that are painted on things ---------- */
  b.add(T.bar(-.06, .06, 3.0, 3.72, -2.4, 2.4), mat.plain, { at: pose(BAR.x + .25, G, 0), tint: C.blue, line: true });
  const board = (text, x, y, z, face, w, h, ink = C.white) => upTo(h * 130, x, z, game.writing({ at: { x, y, z }, face, w, h, text, ink }).mesh);   /* until its letters are three dots high */
  board('ΦΑΡΟΣ · 1 κέρμα', BAR.x + .32, G + 3.36, 0, Math.PI / 2, 4.2, .56);
  for (const [text, x, y, z, face, w, h = .36] of [['ΤΗΛΕΓΡΑΦΕΙΟΝ', 39.4, TERRACE.y + 2.42, OFFICE.z1, 0, 3.4], ['ΚΑΦΕΝΕΙΟΝ', (CAFE.x0 + CAFE.x1) / 2, 4.14, CAFE.z0, Math.PI, 3], ['ΔΙΟΔΙΑ', BOOTH.x, G + (H.wall + H.top) / 2, front + .14, 0, 2.2, .4], ['ΕΡΓΑΣΤΗΡΙ', (WORKSHOP.x0 + WORKSHOP.x1) / 2, G + WORKSHOP.h + .11, WORKSHOP.z1 + .1, 0, 2.6]]) {
    const s = Math.sin(face), c = Math.cos(face);
    const plate = placed(T.bar(-w / 2 - .12, w / 2 + .12, -h / 2 - .05, h / 2 + .05, 0, .05), pose(x, y, z, face)); b.add(plate, mat.plain, { tint: C.blue }); b.add(against(plate, [s, 0, c]), null, { line: true }); board(text, x + s * .055, y, z + c * .055, face, w, h);
  }
  /* Where one pays: gold, as whatever is wanted of him now is in this game, and over the window that is lit. */
  { const plate = placed(T.bar(-1.12, 1.12, -.2, .2, 0, .06), pose(BOOTH.x, G + (H.lintel + H.wall) / 2 + .05, front + .02)); b.add(plate, mat.plain, { tint: C.gold, lit: false }); b.add(against(plate, [0, 0, 1]), null, { line: true }); }
  board('ΠΛΗΡΩΝΕΤΕ ΕΔΩ', BOOTH.x, G + (H.lintel + H.wall) / 2 + .05, front + .085, 0, 2.16, .36, C.ink);

  /* ---------- Where one cannot go ---------- */
  wall(WEST - .3, WEST, NORTH, -PIER.z); wall(WEST - .3, WEST, PIER.z, BEACH.z0);   /* how far one wades at the beach: shore.js */
  wall(WEST, BRIDGE.x0 - .5, NORTH - .3, NORTH); wall(BRIDGE.x1 + .5, 46, NORTH - .3, NORTH);
  wall(PIER.x0 - .4, WEST, -PIER.z - .3, -PIER.z); wall(PIER.x0 - .4, WEST, PIER.z, PIER.z + .3);
  for (const m of [-1, 1]) wall(PIER.x0 - 1, PIER.x0, m > 0 ? PIER.z : -PIER.z - 1.6, m > 0 ? PIER.z + 1.6 : -PIER.z);   /* the corner between the pier and its round head */
  for (let i = 0; i < 32; i++) { const a = (i + .5) / 32 * TAU, r = HEAD.r + .15; if (Math.cos(a) > .955) continue; solids.push(turned(HEAD.x + Math.cos(a) * r, HEAD.z + Math.sin(a) * r, .3, TAU * r / 32 + .1, -a, 0, 12, air)); }

  /* ---------- Where the village meets the water, and what lives in it ---------- */
  await rest();
  const shore = createShore({ town, b, solids, mat, T, scene, measures: { G, WEST, PIER, HEAD, TOWER } }), life = createLife({ town, game, scene, solids, measures: { G, laneY } });

  /* ---------- Shade ---------- */
  await rest();
  const shade = createShade(casts, { area: [-76, 50, -64, 50] });
  await rest();
  await town.build();
  /* every part of the still picture is asked before each frame whether it is in it at all (town.js) */
  await rest();
  const still = whole.build(); still.name = 'still'; const lines = Object.entries(edges).map(([name, k]) => { const g = k.build(); g.name = `${name} edges`; return g; }); town.watch([still, ...lines, ...hill.trees]);
  /* the rails and the gate beyond the bridge are a hand thick: whoever is not near does not see them */
  const rails = new THREE.Group(); { const g = beyond.build(); g.name = 'beyond'; town.watch([g]); rails.add(g); }
  /* What is the plain's: all of it stands in two groups, which go where the plain itself is drawn. The first is what stands at the road, the second the bank, as long as the canal */
  await rest();
  const yonder = [new THREE.Group(), new THREE.Group()]; { const g = across.build(), bank = new THREE.Group(), pole = thinned(slimAcross.build()); g.name = 'across'; pole.name = 'pole across';
    for (const m of [...g.children]) if (m.geometry.boundingSphere.radius > 40) bank.add(m);   /* the bank is 110 m long, and has a stone of its own */
    bank.name = 'bank across'; town.watch([g, bank]); yonder[0].add(rails, g, pole, wireAcross); yonder[1].add(bank); yonder[0].name = 'the road of the plain'; yonder[1].name = 'the bank of the plain'; scene.add(...yonder); }
  scene.add(still, ...lines, town.sift(thinned(slim.build())), town.sift(shade.mesh, { cell: 6 }), town.sift(hill.grass, { cell: 5, slack: .35 }), ...hill.trees, hill.basket);
  const lightAt = (x, z) => x > HILL.x0 ? inShade(x, z) ? .35 : 1 : x > LANE.x0 + .3 && Math.abs(z) < 7 ? 1 : shade.at(x, z);

  /* ---------- What moves ---------- */
  /** A number that goes to where it is sent, at its own speed, and says so. */
  const moving = new Set();
  const glide = (v, speed, show) => { const g = { v, to: v, set(to, now) { g.to = to; if (now) { g.v = to; show(to); moving.delete(g); } else moving.add(g); }, step(dt) { const d = g.to - g.v, s = speed * dt; g.v = Math.abs(d) <= s ? g.to : g.v + Math.sign(d) * s; show(g.v); return g.v === g.to; } }; show(v); return g; };
  const solid = (s, yes) => { const i = solids.indexOf(s); if (yes && i < 0) solids.push(s); else if (!yes && i >= 0) solids.splice(i, 1); else return; world.grid = null; };
  const world = { solids, floor: -1, ground: (x, z) => hillAt(x, z) ?? beachAt(x, z), narrow: (x, z) => narrow(x, z) || x > WEST && x < HILL.x0 + .5 && z > NORTH && z < BEACH.z0,   /* on the hill (hill.js, camera.js), and between the houses, where balconies hang over the doors */
    surface: (floor, x, z) => !floor && x > HILL.x0 ? 'grass' : !floor && z > BEACH.z0 ? 'sand' : floor?.surface ?? (floor?.tag === 'disc' ? 'bronze' : 'stone') };
  const ajar = glide(0, 2.4, v => { leaf.rotation.y = 1.75 * v; });
  const turn = glide(-Math.PI / 2, TAU / 3 / .45, v => { rotor.rotation.y = v; }), swing = glide(0, 3.2, v => { gateDoor.rotation.y = v * 2.3; }), heap = glide(1, .7, v => { sandHeap.scale.y = Math.max(.001, v); sandHeap.visible = v > .02; });
  const lift = glide(0, 1.8, v => { boom.rotation.z = -1.52 * v; })   /* upright: slanting it stood before everything one looks at there */, span2 = glide(0, 1 / 5, v => { near.rotation.x = 1.2 * (1 - v); far.rotation.x = -1.2 * (1 - v); hangUp(1.2 * (1 - v)); solid(deck, v >= 1); solid(bridgeWall, v < 1); });
  const shine = glide(0, .5, v => { lampGlow.visible = v > .02; lampHalo.visible = v > .02; lampHalo.material.opacity = Math.min(1, v); lampHalo.scale.setScalar(2.4 + v * 5); lampGlow.scale.set(1, .1 + .9 * Math.min(1, v * 1.6) ** 2, 1);   /* low: a small flame behind the whole width of the glass, that one sees from afar */
     beam.visible = v > .62; });
  const home = glide(0, 1 / 22, () => {}), slack = Object.fromEntries(liveNames.map(n => [n, glide(1, 1.4, v => { liveK[n] = v * v; drawLive(); solid(rolls[n].solid, rolls[n].g.visible); })]));
  let open = false, ringing = false, paying = 0, drop = 0, word = '', ribbon = null, clock = 0;
  const show = () => { for (const c of ['red', 'green']) lights[c].visible = lightHalo[c].visible = c === (open ? 'green' : 'red'); };
  show();

  const points = {
    wake: WAKE, stone: { ...STONE, y: by }, telescope: { x: SCOPE.x + .9, y: SCOPE.y, z: SCOPE.z, yaw: -Math.PI / 2 },
    lamp: { x: 45.1, y: laneY(45.1) + 3.7, z: LANE.z1 - .25 }, clock: town.points.clock, stathis: { x: 38, y: TERRACE.y, z: TERRACE.z0 + .4, yaw: 0, seat: .45 }, bench: { x: 38, y: TERRACE.y, z: TERRACE.z0 + .4 }, bookWords: { x: BOOKS.words.x, y: BOOKS.words.y, z: BOOKS.words.z },
    tree: town.points.tree, workshop: { x: 20.5, y: G, z: WORKSHOP.z1 }, shelf: { x: 19.3, y: G + 1.3, z: WORKSHOP.z0 + .5 }, cafe: town.points.cafe,
    granny: { hill: BENCH, square: { x: 19.2, y: G, z: -5.9, yaw: .62 }, pier: { x: -9.1, y: G, z: 1.7, yaw: 1.9 }, turnstile: { x: -5.6, y: G, z: -7.1, yaw: .2 }, turnstileTall: { x: -9.5, y: G, z: 3.7, yaw: 1.2 }, light: { x: -63.1, y: G, z: -4.9, yaw: 1 }, beside: { x: -66.9, y: G, z: -3.5, yaw: .1 }, besideTall: { x: -66.3, y: G, z: 3.5, yaw: Math.PI - .1 }, tolls: { x: 10.9, y: G, z: -34, yaw: -1.3 } },
    bar: { x: BAR.x, y: G + 1, z: -.1, mark: .55 }, slot: { x: SLOT.x + .16, y: G + 1, z: SLOT.z }, gate: { x: GATE.x, y: G + .8, z: (GATE.z0 + GATE.z1) / 2, mark: .75 }, beyond: { x: BAR.x - 1.7, y: G, z: 0, yaw: -Math.PI / 2 }, bookAutomaton: { x: BOOKS.automaton.x, y: BOOKS.automaton.y, z: BOOKS.automaton.z }, tape: { x: SLOT.x + .17, y: G + .93, z: SLOT.z },
    up: { x: LEVERS.up.x, y: G + 1.2, z: LEVERS.up.z }, down: { x: LEVERS.down.x, y: G + 1.2, z: LEVERS.down.z }, argyris: { x: TOWER.x + 2.62, y: G + TOWER.gallery, z: 0, yaw: Math.PI / 2 }, argyrisDown: { x: TOWER.x + 3.9, y: G, z: .9, yaw: Math.PI / 2 }, door: { x: TOWER.x + 2.98, y: G, z: 0, in: TOWER.x + 1.45 },
    light: { x: lampRoom.x, y: lampRoom.y, z: lampRoom.z }, head: { x: HEAD.x, y: G, z: HEAD.z },
    tollBar: { x: 5.9, y: G + 1.2, z: line0, mark: .5 }, tollPay: { x: BOOTH.x, y: G, z: front + 1.05, yaw: Math.PI }, tollTray: { x: BOOTH.x, y: G + H.sill, z: front + .26, mark: 1.5 }, tollBooth: { x: BOOTH.x, z: BOOTH.z + .2, r: 1.5 }, fani: { x: 7.95, y: G, z: -39.35, yaw: -.25 }, tollSeat: { x: BOOTH.x, y: G + .42, z: front - .58, yaw: 0 }, tollDoor: { x: BOOTH.x + H.x + .5, y: G, z: BOOTH.z, yaw: -Math.PI / 2 }, tollCorner: { x: BOOTH.x + H.x + .42, y: G, z: front + .35 }, tollGap: { x: 10.55, y: G, z: -40.32 },
    tollWait: { x: 3.6, y: G, z: line0 + 1.4, yaw: .5 }, tollFront: { x: 5.9, y: G, z: line0 + 1.15 }, tollBeyond: { x: 5.9, y: G, z: line0 - 1.25 }, tollEdge: { x: 5, y: G, z: NORTH + 2.2, yaw: Math.PI }, tollSide: { x: 6.7, y: G, z: NORTH + 2.1, yaw: Math.PI + .3 }, tollNote: { ...NOTE, yaw: Math.PI, mark: .7 }, bridge: { x: 6, y: G + 2, z: -50 }, across: { x: 6, y: G, z: -57, yaw: Math.PI, mark: 2.4 }, beach: { x: 10, y: beachAt(10, 35), z: 35 }
  };
  points.lamps = LAMPS.map(([x, z, y = G]) => ({ x, y: y + 3.7, z }));   /* every lamp of the streets */
  for (const k of ['tower', 'plateau', 'mountain', 'plain', 'sun']) Object.defineProperty(points, k, { get: () => country.point({ mountain: 'peak', plain: 'station' }[k] ?? k) });
  const floors = {
    turnstile: { x: -4.2, z: 0, y: G, r: 7, post: { x: -8.4, z: -1.9, face: Math.PI / 2, tall: 2.6 }, poles: {}, frame: { yaw: -Math.PI / 2 } },
    light: { x: HEAD.x, z: HEAD.z, y: G, r: 9.3, post: { x: -63.6, z: 3.3, face: Math.PI / 2, tall: 2.8 }, poles: { 'low a': { x: tie('light', 1)[0], y: tie('light')[1], z: tie('light', 1)[2] } }, frame: { yaw: -Math.PI / 2 } },
    tolls: { x: TOLLS.x, z: TOLLS.z, y: G, r: TOLLS.r, post: { x: 11.4, z: -39.3, face: 0, tall: 1.75, tilt: .34, asks: 'Πλήρωσαν\nόλοι;' }, frame: { yaw: Math.PI },   /* .62 m between it and the shelf of the window (tollGap): there Φανή gets to her door, and the player does not. On an upright phone it is as near to the edge of the picture as it may be */
      poles: Object.fromEntries(['locked', 'open', 'alarm'].flatMap(q => ['a', 'b'].map((l, i) => { const [x, y, z] = tie('A', i ? 1 : -1); return [`${q} ${l}`, { x, y, z }]; }))) }
  };

  /* What a machine asks and what its letters mean, on the ground where one stands to read it. */
  const SIGNS = { turnstile: { x: -.95, z: 0, w: 10.6, h: 2.7, look: -Math.PI / 2, size: .74 }, light: { x: -53.5, z: 0, w: 11, h: 1.9, look: -Math.PI / 2, size: .78 }, tolls: { x: 2.7, z: -32.15, w: 13, h: 1.5, look: Math.PI, size: .6 } }, signs = {};
  function sign(id, lines = []) {
    const o = SIGNS[id], text = lines.filter(Boolean).map(t => o.w < 6 ? t.replace(' · ', '\n') : t).join('\n');
    if (!o || (signs[id]?.text ?? '') === text) return room;
    signs[id]?.w.remove(); signs[id] = null;
    if (text) signs[id] = { text, w: game.writing({ at: { x: o.x, y: G + .02, z: o.z }, face: 'up', look: o.look, w: o.w, h: o.h, tint: '#6a3a48', draw: pen => pen.text(text, o.w / 2, o.h / 2, { size: o.size * (o.w > 6 && lines.filter(Boolean).length > 2 ? .74 : 1), ink: '#fff', wrap: o.w - .1 }) }) };
    return room;
  }

  const room = {
    /* The passage goes to the wall at -74. Someone who outruns the load must still be in it when the plain arrives. */
    sign, scene, world, lightAt, points, floors, country, town, onward: through, passages: through ? [{ x: 6, z: -62.8, w: 4.6, d: 22.4, to: 'k25/plain', beside: true, twice: yonder }] : [], boats: FLEET.map(f => f.g), get spots() { return life.spots; },   /* the three stand there once somebody lists them */
    spawn: { x: WAKE.x, y: WAKE.y, z: WAKE.z, yaw: WAKE.yaw, look: WAKE.yaw, pitch: .12 },
    turnstile({ open: o, solid: s } = {}, { now } = {}) { if (o !== undefined) { open = !!o; show(); } if (s !== undefined) solid(barSolid, !!s); return room; },
    turnBar({ now } = {}) { turn.set(turn.to - TAU / 3, now); return room; },
    coin() { drop = 1e-6; coin.visible = true; return room; },
    gate(yes, { now } = {}) { swing.set(yes ? 1 : 0, now); solid(gateSolid, !yes); solid(gateOpen, !!yes); return room; },
    print(text = '') {
      text = String(text ?? ''); if (text === word) return room;
      word = text; ribbon?.remove(); ribbon = null;
      if (word) { const n = [...word].length, h = .1 + n * .17; ribbon = game.writing({ at: { x: points.tape.x + .02, y: points.tape.y - h / 2, z: points.tape.z }, face: Math.PI / 2, w: .17, h, ground: '#fff8ea', ink: C.ink, draw: pen => { [...word].forEach((c, i) => pen.text(c, .085, .13 + i * .17, { size: .17 })); } }); }
      return room;
    },
    sand(k, { now } = {}) { heap.set(Math.max(0, Math.min(1, k)), now); return room; },
    lamp(state, { now } = {}) { shine.set({ off: 0, low: .3, high: 1 }[state] ?? 0, now); if (state === 'high') { home.set(1, now); leave(false); } return room; },
    note(there) { leave(!!there); return room; },
    door(open, { now } = {}) { ajar.set(open ? 1 : 0, now); return room; },
    lever(name, pulled, { now } = {}) { const l = LEVERS[name]; if (!l) return room; if (pulled === undefined) { l.held = false; l.t = 1e-6; } else { l.held = !!pulled; l.t = l.held ? Math.max(l.t, 1e-6) : l.t; if (now) { l.t = l.held ? .5 : 0; } } return room; },
    tollBar(yes, { now } = {}) { lift.set(yes ? 1 : 0, now); solid(boomSolid, !yes); return room; },
    /** Whoever does this goes under the bar that is down. For everybody else it stays where it is. */
    under(f) { const i = solids.indexOf(boomSolid); if (i < 0) return f(); solids.splice(i, 1); world.grid = null; try { return f(); } finally { solids.push(boomSolid); world.grid = null; } },
    siren(on) { ringing = wail.visible = redHalo.visible = !!on; return room; },
    money(where) { money.visible = !!where; paying = where === 'in' ? 1e-6 : 0; money.position.set(BOOTH.x, TRAY, front + .26); money.rotation.set(-Math.PI / 2, 0, 0); return room; },
    bridge(k, { now } = {}) { span2.set(Math.max(0, Math.min(1, k)), now); return room; },
    wire(name, on, { now } = {}) { slack[name]?.set(on ? 1 : 0, now); return room; },
    basket(there) { hill.basket.visible = !!there; solid(hill.seat, !there); return room; }, scope(there) { hill.scope.visible = !!there; return room; },
    book(id, there) { const k = BOOKS[id]; if (k) { k.g.visible = !!there; if (!there) k.glint.visible = false; } return room; },
    range(who) {
      for (const { g, x, z, reach } of tiny) g.visible = Math.hypot(who.x - x, who.z - z) < reach * pixel.reach;
      town.update(who); hill.near(who); rails.visible = Math.hypot(who.x - 6, who.z + 60) < 45 * game.view.camera.zoom * pixel.reach;
    },
    preview(who) { room.range(who); life.range(who); },
    update(dt, time, who) {
      country.tick(time); hill.tick(time); if (who) room.range(who); shore.update(dt, time); life.update(dt, time, who);
      for (const g of moving) if (g.step(dt)) moving.delete(g);
      FLEET.forEach((f, i) => { sail(f, Math.max(0, Math.min(1, home.v * 1.5 - f.late)), time, i); if (f.ink && who) f.ink.visible = Math.hypot(f.g.position.x - who.x, f.g.position.z - who.z) < 50 * pixel.reach; });
      { const far = who && FLEET.every(f => !f.ink?.visible) && (home.v === 0 || home.v === 1); lying.forEach((g, i) => { g.visible = far && home.v === i; }); for (const f of FLEET) f.g.visible = !far; }
      /* Where the beam comes straight at the eye it would be an upright board in the sky: there one sees only the lamp. */
      if (beam.visible) { beam.rotation.y = time * .55; const dx = (who?.x ?? 0) - beam.position.x, dz = (who?.z ?? 0) - beam.position.z, k = Math.abs(Math.cos(beam.rotation.y) * dx - Math.sin(beam.rotation.y) * dz) / (Math.hypot(dx, dz) || 1); beam.material.opacity = 1 - .9 * Math.max(0, Math.min(1, (k - .86) / .12)); }
      if (ringing) { wail.rotation.y = time * 5.2; redHalo.material.opacity = .7 + .3 * Math.sin(time * 10.4); }
      if (paying > 0) { paying += dt / .4; money.position.z = front + .26 - .3 * Math.min(1, paying); if (paying >= 1) { paying = 0; money.visible = false; } }
      for (const l of Object.values(LEVERS)) { if (l.t > 0 && !(l.held && l.t >= .5)) { l.t += dt / .7; if (l.t >= 1) l.t = 0; } l.arm.rotation.z = -.55 + 1.1 * Math.sin(Math.PI * Math.min(1, l.t)); }
      if (drop > 0) { drop += dt / .38; coin.position.y = G + 1.5 - .52 * Math.min(1, drop) ** 2; coin.rotation.y = drop * 9; if (drop >= 1) { drop = 0; coin.visible = false; } }
      /* every four seconds a light runs over a manual that is still there */
      clock = time % 4;
      for (const k of Object.values(BOOKS)) { const on = k.g.visible && clock < .5; k.glint.visible = on; if (on) { k.glint.material.opacity = Math.sin(clock / .5 * Math.PI); k.glint.position.y = k.y + .08 + clock * .5; } }
    }
  };
  return room;
}
