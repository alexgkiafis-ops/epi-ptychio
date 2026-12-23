/* The land of the coast (docs/places/coast.md, 2 and 3): the balcony over the roofs, the steps, the square, the pier with its lighthouse in
   front of the sun that does not move, the road to the tolls and the bridge. Ground with true heights, what is solid, what is in the shade, and
   everything that stands there except the automata on the ground (src/courses/k25/land/floor.js) and the people. How it looks: look.js. The
   things themselves: props.js. x east, z south, y up. The sea is at y 0, the village at y 1, the balcony at y 5. The sun is due west.

     const room = createRoom(game)        index.js: { scene: room.scene, world: room.world, lightAt: room.lightAt, spawn: room.spawn, … }
       room.scene  room.world { solids, surface, floor }  room.lightAt(x, z)
       room.update(dt, time, who)         in every frame: whatever moves here moves by itself, to where the calls below send it
       room.spawn  { x, y, z, yaw, look, pitch }   out of the door of Κ25, on the balcony, looking west over the bay
       room.exit   { x, z, w, d }                  the doorway back into the classroom, in the wall of the balcony: one walks into its light. index.js says where to

   WHERE THINGS ARE   room.points, each { x, y, z } and yaw where somebody who stands there looks. y: the ground, or the thing itself if hands go there
       door arrive telescope                          the balcony. telescope: where one stands to look through it
       lamp  clock  stathis  bench  bookWords         the steps: a dead street lamp, the clock at their foot, Stathis on the bench of the telegraph
                                                      office (seat .45), the sill with the first book
       tree  workshop  shelf  cafe                    the square. workshop: the middle of its open front. shelf: where the manuals stand in it
       granny { square, pier, turnstile, light, tolls, lantern }   where she stands in each moment, with yaw
       bar slot gate beyond bookAutomaton tape        the turnstile: its bar, the slot in the post 1.5 m before it, the little gate, the first step
                                                      beyond the bar, the sill of the booth with the second book, where the ribbon hangs
       up down  argyris argyrisDown  light  head      the lighthouse: its two levers (a: up «Δυνάμωσε», b: down «Χαμήλωσε»), the gallery at y 13, its
                                                      door, the lantern room at the top (to look at), the middle of the head of the pier
       lever tollBar tollSlot bell fani bridge across the tolls: the lever that tries it out, the bar and the slot before the bridge, the bell beside
                                                      Συναγερμός, Fani at her booth, the middle of the bridge, the first step in the Κάμπος
       beach                                          for a walk
       tower mountain plateau plain sun               far away, to look at from the telescope: 140 m from it, in the direction where the picture has them
     room.sights   [{ from, at }…] five pictures for s.look({ from, at }), in the order of the first five seconds on the balcony: the sun and the
                   tower, round the bay, down to the square
     room.floors   { turnstile, light, tolls, lanterns: [4] }: where an automaton lies. Each { x, z, y, r } of the paved round that is left empty for it
                   (y: createFloor's y), post: { x, z, face, tall } for its ΝΑΙ and ΟΧΙ, poles: { 'low a': { x, y, z } } where the cable of a socket goes up to
                   (the keys are `${from} ${letter}`), frame: { yaw } from where it is read. The four lanterns: their post is the lantern itself
     room.sign(id, lines)       'turnstile' 'light' 'tolls': the question, the letters and the language, painted large on the plaster below the drawing, where one
                   reads the floor from. []: nothing. A board on a post is too small and too slanted from there

   WHAT MOVES   each call starts a movement that update() finishes. With { now: true } as the last argument it is there at once (after a reload, in a
                scene that is skipped). Nothing here plays a sound or remembers anything.
       room.turnstile({ open })      its little light: green (true) or red          room.turnBar()   the bar goes one third of a turn round
       room.turnstile({ solid })     false: one may walk through the bar. true: it stands in the way again (barrier 'bar' for on.insist)
       room.coin()                   a coin falls into the slot                      room.gate(open)  the little gate swings. Shut it is solid (barrier 'gate')
       room.print(word)              the ribbon that hangs out of the post, one letter under the other. '': none
       room.sand(k)                  1: sand lies heaped round the floor of the turnstile. 0: swept away. The sand over the drawing itself is floor.sand()
       room.lamp('off' | 'low' | 'high')   the lighthouse. high: its beam goes round over the bay, and the boats come into the harbour (once, for good)
       room.lever('up' | 'down' | 'test', pulled)   a lever goes down and comes back up by itself: lever('up') alone is one pull
       room.tollBar(open)  room.tollBell(on)        the bar before the bridge. The bell swings as long as it is on
       room.bridge(k)                0: both halves stand up, and an unseen wall keeps one out of the canal (barrier 'bridge'). 1: down, and one walks over
       room.lantern(i, on)           the four lanterns on the road, 0 nearest the village
       room.wire(name, on)           the wire that leaves a pole towards the tower. name: 'light', 'tolls', 'lantern-0' … 'lantern-3'. false: it hangs
                                     down dead. (From a socket up to the pole it is the floor's cable.)
       room.book(id, there)          'words' on the sill of the telegraph office, 'automaton' on the sill of the booth: false when it has been taken

   NOT AS docs/places/coast.md HAS IT, because two things would stand in the same place
       The workshop is at (20.5, −14.5) and not at (14, −13): the road to the bridge leaves the square there, and its first lantern has its floor
       at (13, −16). Grandma stands in front of it, and is the first thing one sees from the foot of the steps.
       The quay ends at x −11.5, so that the booth of the turnstile at (−10, −4.5) stands on it. The pier begins there. */
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { box, circle, poly, turned } from '../../../engine/physics.js';
import { block, loft, placed, pose, shape } from '../../../engine/shapes.js';
import { BEARING, C, afar, bake, createLook, createSea, createShade, createSky, thinned } from './look.js';
import { createProps, moved } from './props.js';

const TAU = Math.PI * 2, G = 1, PAVE = .985, EARTH = .955, WEST = -11.5, NORTH = -46, FAR = -54;

/* ---------- The measures (docs/places/coast.md, 2) ---------- */
export const BALCONY = { x0: 58, x1: 68, z0: -6, z1: 6, y: 5, wall: .95 };
export const LANE = { x0: 28, x1: 58, z0: -2, z1: 2, steps: 20, rise: .2, tread: 1.5 };
/** How high the steps are at x: 5 at the balcony, 1 in the square. */
export const laneY = x => x >= LANE.x1 ? BALCONY.y : x <= LANE.x0 ? G : BALCONY.y - LANE.rise * (Math.floor((LANE.x1 - x) / LANE.tread) + 1);
const TERRACE = { x0: 34.5, x1: 43.5, z0: -3.9, z1: -2, y: laneY(38) };                      /* before the telegraph office */
const SQUARE = { x0: 2, x1: 28, z0: -12, z1: 12 }, PIER = { x0: -48, x1: WEST, z: 2.5 }, HEAD = { x: -58, z: 0, r: 10 }, TOWER = { x: -70.5, z: 0, r: 2.2, h: 16 };
const TOLLS = { x: 0, z: -38, r: 8 }, BRIDGE = { x0: 4, x1: 8, z0: FAR, z1: NORTH }, BEACH = { x0: WEST, x1: 30, z0: 30, z1: 46, low: -.3 };
/** The road to the bridge goes along its four lanterns: where their floors lie (coast/play.js has the same numbers). */
const ROAD = [[13, -16], [11, -21.5], [9, -27], [7, -32]], roadX = z => 13 + .375 * (z + 16);
const WORKSHOP = { x0: 17.5, x1: 23.5, z0: -17, z1: -12, h: 3.3 }, CAFE = { x0: 10, x1: 18, z0: 12.2, z1: 18.5, y1: 4.4 }, OFFICE = { x0: 34.5, x1: 43.5, z0: -10, z1: -3.9, y1: 4.9 };
const CAMPUS = { x0: 68, x1: 80, z0: -10, z1: 10, y1: 12.5 };
const BAR = { x: -12, z: 0 }, SLOT = { x: -10.5, z: -.8 }, GATE = { x: -12, z0: 1.45, z1: 2.5 }, KIOSK = { x: -10, z: -4.5 }, BOOTH = { x: 9.6, z: -44 };

/** Houses: [x0, x1, z0, z1, roof, what is on the walls…]. They stand on the slope, and none is higher than the balcony: one looks over all of them. */
const HOUSES = [
  /* along the steps, north and south */
  [50, 57.6, -9, -2.25, 4.5, ['W', -5.6, 'window', 1.6]], [44, 49.6, -8.5, -2.25, 4.2], [28.4, 34, -9, -2.25, 4.3, ['S', 31, 'door', 0, 1.4], ['W', -5.5, 'window'], ['W', -3.4, 'door']],
  [51, 57.6, 2.25, 8.5, 4.4], [45, 50.6, 2.25, 9, 4.6, ['W', 5.6, 'window', 1.9]], [37.5, 44.6, 2.25, 8, 4.3], [28.4, 37, 2.25, 9, 4.2, ['N', 33.2, 'door', 0, 1.6], ['N', 30.3, 'window', 1.3], ['W', 4.2, 'window'], ['W', 6.8, 'door']],
  /* behind them, up the slope */
  [45, 56, -17, -10, 4], [58.5, 68, -16, -6.6, 4.4], [46, 56, 10, 17, 4.1], [58.5, 68, 6.6, 16, 4.5], [34, 43, -18, -11.5, 4.1, ['W', -14.8, 'window']], [36, 44.6, 9.5, 16, 4.1, ['W', 12.6, 'window']],
  [57, 69, -27, -18, 4.3], [57, 70, 18, 27, 4.4], [44.8, 55, -28, -19, 3.9], [45, 56, 19, 28, 4], [70, 80, -24, -11, 6.2], [70, 80, 11, 24, 6.4],
  /* round the square */
  [28.4, 33.5, -18, -9.4, 3.9, ['W', -13.6, 'window'], ['W', -16, 'door']], [28.4, 35.5, 9.4, 17, 4, ['W', 12.2, 'door'], ['W', 14.8, 'window']],
  [2.5, 8.8, -17, -12.2, 3.9, ['S', 4.4, 'door'], ['S', 7, 'window'], ['W', -14.6, 'window']], [24.2, 28, -18.5, -12.2, 3.7, ['S', 26.1, 'door']],
  [2.5, 9.4, 12.2, 19, 3.8, ['N', 4.6, 'window'], ['N', 7.4, 'door'], ['W', 15.6, 'window']], [18.6, 27.5, 12.2, 20, 3.9, ['N', 20.6, 'door'], ['N', 23.2, 'window'], ['N', 25.6, 'window']],
  /* between the quay and the road, and towards the beach */
  [2.6, 6.2, -24.5, -19.4, 3.6, ['W', -22, 'door'], ['E', -22, 'window']],
  [4, 11, 21, 27.5, 3.7, ['W', 24, 'door'], ['S', 7.5, 'window']], [13, 20, 21.5, 28, 3.9, ['S', 16.5, 'window']], [22, 29, 21, 28, 3.7, ['S', 25.5, 'door']],
  [37, 46, 17.5, 25, 4.2], [31, 40, 29, 38, 4.2, ['W', 33.5, 'window']], [42, 52, 29, 37, 4.5], [54, 66, 28.5, 38, 4.8]
];
/** What people keep on their roofs: [kind, x, z, size]. The roof says how high. */
const ROOFS = [['dome', 5.6, -14.6, 1.5], ['dome', 50.5, -13.5, 1.25], ['dome', 23, 16, 1.3], ['chimney', 53, -6.5], ['chimney', 47.2, 6.6], ['chimney', 31.5, 6.4], ['chimney', 39.5, -15.6], ['chimney', 7.5, 16.6], ['chimney', 30.4, -15],
  ['chimney', 62, -11], ['chimney', 49, 13.2], ['chimney', 40.5, 5.5], ['chimney', 16.4, 24.6], ['chimney', 25.6, -15.8], ['wash', 54, 5.2, 0], ['wash', 40, 12.6, 1.57], ['wash', 63, 11, 0], ['wash', 48, -23.5, .3],
  ['hut', 63.5, -22.5], ['hut', 63, 22.5], ['hut', 60, 33], ['pots', 46.4, -3.2], ['pots', 38.4, 3.2], ['pots', 52, 3.1], ['pots', 29.6, 13]];

/* ---------- Shapes of ground ---------- */
/** A flat piece of ground with upright sides: points [x, z] of a convex outline, from y0 up to y1. Its picture lies the same way everywhere
    (size metres wide), so two pieces side by side go on without a seam. */
function slab(points, y1, { y0 = -.4, size = 3.2, sides = true, top = true } = {}) {
  let area = 0;
  points.forEach(([x, z], i) => { const [a, b] = points[(i + 1) % points.length]; area += x * b - a * z; });
  const p = area > 0 ? [...points].reverse() : points;   /* counter-clockwise seen from above (z down) */
  return shape(tri => {
    if (top) for (let i = 1; i + 1 < p.length; i++) tri(...[p[0], p[i], p[i + 1]].map(([x, z]) => [x, y1, z, x / size, -z / size]));
    if (sides) { let u = 0; p.forEach(([x, z], i) => { const [a, b] = p[(i + 1) % p.length], l = Math.hypot(a - x, b - z) / size, v = (y1 - y0) / size; tri([x, y0, z, u, 0], [a, y1, b, u + l, v], [x, y1, z, u, v]); tri([x, y0, z, u, 0], [a, y0, b, u + l, 0], [a, y1, b, u + l, v]); u += l; }); }
  }, { flat: true });
}
const rect = (x0, x1, z0, z1) => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];
const round = (x, z, r, n = 24) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * r, z + Math.sin(i / n * TAU) * r]);
/** A round drawn out along one way: two half circles and what is between them. along: 'x' or 'z'. */
const stadium = (x, z, r, half, along = 'z', n = 8) => Array.from({ length: (n + 1) * 2 }, (_, i) => { const s = i <= n ? 1 : -1, a = (i <= n ? i : i - n - 1) / n * Math.PI + (s > 0 ? 0 : Math.PI), c = Math.cos(a) * r, d = Math.sin(a) * r + s * half; return along === 'z' ? [x + c, z + d] : [x + d, z - c]; });

/** The paved rounds where an automaton lies, as outlines. */
const pad = (x0, x1, z0, z1, r = 1.7, n = 5) => [[x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1], [x0 + r, z0 + r, 2], [x1 - r, z0 + r, 3]].flatMap(([x, z, q]) => Array.from({ length: n + 1 }, (_, i) => { const a = (q + i / n) * Math.PI / 2; return [x + Math.cos(a) * r, z + Math.sin(a) * r]; }));
const ROUNDS = { turnstile: pad(-8.7, .7, -5.8, 5.8), light: round(HEAD.x, HEAD.z, 9.3, 28), tolls: round(TOLLS.x, TOLLS.z, TOLLS.r, 28), lanterns: ROAD.map(([x, z]) => stadium(x, z - .45, 1.75, 1.7, 'x', 6)) };

export function createRoom(game) {
  const scene = new THREE.Scene(), { mat, at } = createLook(), T = createProps(at), solids = [], casts = [], hide = { cam: false };
  scene.background = new THREE.Color(C.sky);
  scene.add(new THREE.AmbientLight('#f6c0b4', .62 * Math.PI));
  const sun = new THREE.DirectionalLight('#ffd9a8', .5 * Math.PI);
  sun.position.set(-1, .5, .1); scene.add(sun);
  const sea = createSea();
  scene.add(createSky(), sea.mesh, sea.road, sea.foam(BEACH.x0, BEACH.x1, 43.1));

  /* What stands still is one picture for each part of the land, so that whatever is behind one's back is not drawn: the houses up the slope,
     the square, the pier, the road to the tolls. Ground that goes through all of them is a part of its own. */
  /* Thin things (poles, lamps, the clock) do not stop the camera. Where one would stand right before the lens it goes away in squares (thin() in look.js). */
  const lands = {}, slim = batch(bake), landOf = (x, z, wide) => wide > 36 ? 'ground' : x > 30 ? 'slope' : x < WEST - .5 ? 'pier' : z < -19 ? 'road' : 'square';
  const b = {
    add(sh, material, { at: m, ...o } = {}) {
      const s = m ? placed(sh, m) : sh; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < s.pos.length; i += 3) { x0 = Math.min(x0, s.pos[i]); x1 = Math.max(x1, s.pos[i]); z0 = Math.min(z0, s.pos[i + 2]); z1 = Math.max(z1, s.pos[i + 2]); }
      (lands[landOf((x0 + x1) / 2, (z0 + z1) / 2, Math.max(x1 - x0, z1 - z0))] ??= batch(bake)).add(s, material, o); return b;
    },
    build() { const g = new THREE.Group(); for (const [name, k] of Object.entries(lands)) { const part = k.build(); part.name = name; g.add(part); } g.matrixAutoUpdate = false; return g; }
  };
  /** Parts of a thing into the still picture, where it stands. */
  const put = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1) => { const m = pose(x, y, z, turn, size); for (const p of parts) b.add(p.s, mat[p.m], { at: m, tint: p.tint, line: p.line }); };
  const thinly = (parts, x, y, z, turn = 0) => { const m = pose(x, y, z, turn); for (const p of parts) slim.add(p.s, mat[p.m === 'sheet' ? 'thinSheet' : 'thin'], { at: m, tint: p.tint, line: p.line }); };
  /** A thing that moves: a group of its own. */
  const thing = (parts, x = 0, y = 0, z = 0, turn = 0) => { const k = batch(bake), g = new THREE.Group(); for (const p of parts) k.add(p.s, mat[p.m], { tint: p.tint, line: p.line }); g.add(k.build()); g.position.set(x, y, z); g.rotation.y = turn; scene.add(g); return g; };
  const ground = (points, y, m, o = {}) => b.add(slab(points, y, o), mat[m], { tint: o.tint, line: o.line ?? false });
  const wall = (x0, x1, z0, z1, y0 = 0, y1 = 4) => solids.push(box(x0, x1, z0, z1, y0, y1, hide));

  /* ---------- The land ---------- */
  ground(rect(WEST, 2, NORTH, BEACH.z0), PAVE, 'flag');   /* the quay, all along the bay. Its black edge is only at the water: an outline would come up through the rounds of the machines */
  for (const e of [[WEST - .03, WEST + .03, NORTH, BEACH.z0], [WEST, BRIDGE.x0 - .5, NORTH - .03, NORTH + .03]]) b.add(block(e[0], e[1], PAVE - .1, PAVE + .012, e[2], e[3], { size: 0 }), mat.plain, { tint: C.ink, lit: false });
  ground(rect(2, 80, NORTH, BEACH.z0), EARTH, 'sand', { tint: '#dcb9ae' }); ground(rect(BEACH.x1, 80, BEACH.z0, 50), EARTH, 'sand', { tint: '#dcb9ae' });
  ground(rect(SQUARE.x0, SQUARE.x1 + .4, SQUARE.z0, SQUARE.z1), PAVE, 'cobble', { sides: false });
  ground([[roadX(-12) - 3.6, -12], [roadX(-12) + 3.2, -12], [roadX(-33) + 3.2, -33], [roadX(-33) - 4.6, -33]], PAVE, 'cobble', { sides: false, tint: '#f6e6da' });
  ground(rect(2, 11, -46, -33), PAVE, 'flag', { sides: false });
  b.add(shape(tri => { const q = [[BEACH.x0, PAVE, BEACH.z0], [BEACH.x1, PAVE, BEACH.z0], [BEACH.x1, BEACH.low, BEACH.z1], [BEACH.x0, BEACH.low, BEACH.z1]].map(([x, y, z]) => [x, y, z, x / 3.2, -z / 3.2]); tri(q[0], q[3], q[2]); tri(q[0], q[2], q[1]); }, { flat: true }), mat.sand);
  ground(rect(PIER.x0 - 4, PIER.x1, -PIER.z, PIER.z), G - .03, 'flag', { line: true });   /* a little lower than the head, so that its end is inside it */
  ground(round(HEAD.x, HEAD.z, HEAD.r, 28), G - .02, 'flag', { line: true }); ground(round(TOWER.x, TOWER.z, 4, 14), G - .04, 'flag', { line: true });
  ground(rect(-30, 90, -150, FAR), EARTH, 'field', { size: 6.4 }); ground(rect(BRIDGE.x0 - .5, BRIDGE.x1 + .5, -150, FAR), PAVE, 'cobble', { sides: false, tint: '#f1dccb' });
  /* The rounds of the automata: smooth pale plaster with a darker rim, a place that somebody made for something. */
  const plaster = (points, y) => {
    const cx = points.reduce((a, p) => a + p[0], 0) / points.length, cz = points.reduce((a, p) => a + p[1], 0) / points.length, out = points.map(([x, z]) => { const d = Math.hypot(x - cx, z - cz); return [x + (x - cx) / d * .16, z + (z - cz) / d * .16]; });
    ground(points, y, 'plaster', { sides: false }); ground(out, y - .008, 'plain', { sides: false, tint: '#b98d83' });
  };
  plaster(ROUNDS.turnstile, G); plaster(ROUNDS.light, G); plaster(ROUNDS.tolls, G); ROUNDS.lanterns.forEach(r => plaster(r, G));

  solids.push(box(WEST, 80, NORTH, BEACH.z0, -3, G), box(BEACH.x1, 80, BEACH.z0, 50, -3, G), box(PIER.x0 - 2, PIER.x1, -PIER.z, PIER.z, -3, G), circle(HEAD.x, HEAD.z, HEAD.r, -3, G), circle(TOWER.x, TOWER.z, 4, -3, G),
    box(-30, 90, -150, FAR, -3, G, { surface: 'soil' }));
  for (let i = 0; i < 12; i++) { const z = BEACH.z0 + i * (BEACH.z1 - BEACH.z0) / 12; solids.push(box(BEACH.x0, BEACH.x1, z, z + (BEACH.z1 - BEACH.z0) / 12, -3, PAVE + (BEACH.low - PAVE) * (i + .6) / 12, { surface: 'sand' })); }

  /* The balcony, its low wall, and the steps down. */
  const { x0: bx0, x1: bx1, z0: bz0, z1: bz1, y: by, wall: bw } = BALCONY;
  ground(rect(bx0, CAMPUS.x1, bz0, bz1), by, 'flag', { y0: 0, line: true });   /* it goes on under the department: the camera stands in there when one comes out */
  solids.push(box(bx0, bx1, bz0, bz1, -3, by));
  for (const [x0, x1, z0, z1] of [[bx0, bx0 + .3, bz0, LANE.z0], [bx0, bx0 + .3, LANE.z1, bz1], [bx0, bx1, bz0, bz0 + .3], [bx0, bx1, bz1 - .3, bz1]]) {
    b.add(block(x0, x1, by, by + bw, z0, z1, { size: 0, skip: 'y' }), mat.plain, { tint: C.white, line: true }); solids.push(box(x0, x1, z0, z1, by, by + bw));
  }
  for (let i = 0; i < LANE.steps; i++) {
    const x1 = LANE.x1 - i * LANE.tread, x0 = x1 - LANE.tread, y = by - LANE.rise * (i + 1);
    b.add(block(x0, x1, y - LANE.rise - .02, y, LANE.z0, LANE.z1, { size: 2, skip: 'XyzZ' }), mat.cobble, { tint: i % 2 ? '#ffffff' : '#f6e6da' });
    solids.push(box(x0, x1, LANE.z0, LANE.z1, -3, y));
  }
  b.add(block(TERRACE.x0, TERRACE.x1, 0, TERRACE.y, TERRACE.z0, TERRACE.z1 - .01, { size: 2, skip: 'yz' }), mat.cobble, { tint: '#f6e6da', line: true });
  solids.push(box(TERRACE.x0, TERRACE.x1, TERRACE.z0, TERRACE.z1, -3, TERRACE.y));

  /* ---------- Houses ---------- */
  const roofAt = (x, z) => Math.max(0, ...HOUSES.filter(h => x > h[0] && x < h[1] && z > h[2] && z < h[3]).map(h => h[4]), x > OFFICE.x0 && x < OFFICE.x1 && z > OFFICE.z0 && z < OFFICE.z1 ? OFFICE.y1 : 0);
  const TINTS = [C.white, '#fff0ea', '#ffe9df', '#fff6ee', '#ffeee0'];
  HOUSES.forEach(([x0, x1, z0, z1, y1, ...decor], i) => { put(T.house({ x0, x1, z0, z1, y0: 0, y1, tint: TINTS[i % TINTS.length], decor: decor.map(d => d.length < 5 ? [...d.slice(0, 3), d[3] ?? (d[2] === 'door' ? 0 : 1.05), G] : d) })); solids.push(box(x0, x1, z0, z1, 0, y1)); if (x1 < 46 && y1 < 7) casts.push({ box: [x0, x1, z0, z1], h: y1 - G, most: z1 < -12 && x1 < roadX(z1) ? Math.max(.5, roadX((z0 + z1) / 2) - 4.2 - x1) : 12 }); });
  for (const [kind, x, z, size] of ROOFS) { const y = roofAt(x, z); if (kind === 'dome') put(T.dome(size), x, y, z); else if (kind === 'chimney') put(T.chimney(), x, y, z, x); else if (kind === 'wash') put(T.wash(), x, y, z, size); else if (kind === 'hut') put(T.hut(), x, y, z); else { put(T.pot(), x, y, z); put(T.pot('green'), x + .5, y, z + .1); put(T.pot('#ffd772'), x - .45, y, z - .05, 0, .8); } }
  /* The department over the balcony, with the way out of Κ25. */
  { const { x0, x1, z0, z1, y1 } = CAMPUS;
    b.add(block(x0, x1, 0, y1, z0, z1, { size: 0, skip: 'y' }), mat.plain, { tint: '#e7d0a9' });   /* no outline: the camera stands inside it when one comes out of the door */
    for (let i = 0; i < 3; i++) for (let j = 0; j < 1; j++) b.add(T.plaque('W', CAMPUS, z0 + (i + .5) * (z1 - z0) / 3, by + .05 + j * 7, (z1 - z0) / 3, 7, at.campus), mat.sheet);
    b.add(T.plaque('W', CAMPUS, 0, by, 2.1, 2.9, at.exit, .06), mat.sheet);
    /* One walks into the light of the door: a step of floor behind it, and there the classroom begins (room.exit). */
    solids.push(box(x0, x1, z0, -1.05, 0, y1, hide), box(x0, x1, 1.05, z1, 0, y1, hide), box(x0 + 1.4, x1, -1.05, 1.05, 0, y1, hide), box(x0, x0 + 1.4, -1.05, 1.05, -3, by)); }
  /* Where a house is lower than a wall would be, the steps have a low white wall of their own, two steps at a time. */
  for (let i = 0; i < LANE.steps; i += 2) for (const s of [-1, 1]) {
    const x1 = LANE.x1 - i * LANE.tread, x0 = x1 - 2 * LANE.tread, y = laneY(x1 - .1), z = s < 0 ? LANE.z0 : LANE.z1, inTerrace = s < 0 && x0 >= TERRACE.x0 - .6 && x1 <= TERRACE.x1 + .6;
    if (inTerrace || Math.min(roofAt(x0 + .7, z + s * .6), roofAt(x1 - .7, z + s * .6)) >= y + .9) continue;
    const [a, c] = s < 0 ? [z - .25, z] : [z, z + .25];
    b.add(block(x0, x1, 0, y + .95, a, c, { size: 0, skip: 'y' }), mat.plain, { tint: C.white, line: true }); solids.push(box(x0, x1, a, c, 0, y + .95));
  }

  /* ---------- The telegraph office, the workshop, the café ---------- */
  put(T.house({ ...OFFICE, y0: 0, decor: [['S', 36.3, 'door', 0, TERRACE.y], ['S', 41, 'window', 1, TERRACE.y]] })); solids.push(box(OFFICE.x0, OFFICE.x1, OFFICE.z0, OFFICE.z1, 0, OFFICE.y1));
  put(T.bench(1.9), 38, TERRACE.y, -3.55); put([T.P(T.bar(-.6, .6, 0, .07, 0, .32), C.wood)], 41, TERRACE.y + 1, TERRACE.z0 + .02);
  { const { x0, x1, z0, z1, h } = WORKSHOP, y1 = G + h;
    for (const [a, c, e, f, ...decor] of [[x0, x1, z0, z0 + .3], [x0, x0 + .3, z0 + .3, z1, ['W', -14.4, 'window', 1.05, G]], [x1 - .3, x1, z0 + .3, z1]]) put(T.house({ x0: a, x1: c, z0: e, z1: f, y0: 0, y1, decor }));
    b.add(block(x0 - .15, x1 + .15, y1, y1 + .22, z0 - .1, z1 + .1, { size: 0 }), mat.plain, { tint: C.white, line: true });
    b.add(block(x0 + .3, x1 - .3, EARTH, G, z0 + .3, z1, { size: 0, skip: 'xXyzZ' }), mat.plain, { tint: '#d9b49c' });
    put(T.awning(x1 - x0 + .3, 1.5), (x0 + x1) / 2, y1, z1 + .1); put(T.shelf(), (x0 + x1) / 2 - 1.2, G, z0 + .5); put(T.workbench(), x1 - 1.7, G, z0 + 1.5, .12);
    put(T.barrel(), x0 + .8, G, z1 - .7); put(T.crateBox(.55), x0 + .9, G, z0 + 1.1, .3); put(T.pot('green'), x1 + .3, G, z1 + .4);
    solids.push(box(x0, x1, z0, z0 + .5, 0, y1), box(x0, x0 + .3, z0, z1, 0, y1), box(x1 - .3, x1, z0, z1, 0, y1), box(x0, x1, z0, z1, y1, y1 + .3), box(x1 - 2.8, x1 - .6, z0 + 1.1, z0 + 1.9, G, G + .88, hide));
    casts.push({ box: [x0, x1, z0, z1 + 1.4], h: .1 }); }
  put(T.house({ ...CAFE, y0: 0, decor: [['N', 14, 'door', 0, G], ['N', 11.5, 'window', 1.05, G], ['N', 16.5, 'window', 1.05, G]] })); solids.push(box(CAFE.x0, CAFE.x1, CAFE.z0, CAFE.z1, 0, CAFE.y1));
  put(T.awning(CAFE.x1 - CAFE.x0 - .6, 1.5), 14, 3.9, CAFE.z0 - .05, Math.PI);
  for (const [x, z, turn] of [[10.6, 9.6, .3], [14.2, 10.2, 1.2], [17.6, 9.4, -.4]]) { put(T.table(), x, G, z, turn); solids.push(circle(x, z, .45, G, G + .74, hide)); casts.push({ round: [x, z, .5], h: .5 }); }

  /* ---------- Trees ---------- */
  put(T.tree('plane'), 14, G, 0); b.add(loft([[0, 1.5], [.42, 1.5], [.42, 1.2], [.3, 1.2]], 10), mat.plain, { at: pose(14, G, 0), tint: C.white, line: true });
  solids.push(circle(14, 0, .55, G, G + 3), circle(14, 0, 1.5, G, G + .42, hide), circle(14, 0, 3.7, G + 2.5, G + 4.6, { veil: true })); casts.push({ round: [14.6, 0, 3.6], h: 1.6 });
  const TREES = [['olive', 24, -24, 1, .3], ['olive', 30, -29, 1.15, -.2], ['olive', 21, -31, .9, .25], ['olive', 36, -24, 1.1, .2], ['olive', 27, -36, 1, -.3], ['olive', 38, -33, 1.2, .1], ['olive', 17, -38, .95, .3],
    ['tamarisk', -8.5, 14, 1, .4], ['tamarisk', -8.8, 23, 1.15, .5], ['tamarisk', -9, -19, 1, .45], ['tamarisk', 1, 28.5, 1.1, .4], ['tamarisk', -8.6, -27.5, .9, .5], ['tamarisk', 24, 29.1, 1.2, .35], ['olive', 33, 20.5, 1, .2]];
  for (const [kind, x, z, size, lean] of TREES) { put(T.tree(kind, size, lean), x, G, z, x * 1.7); solids.push(circle(x, z, .2, G, G + 1.4, hide), circle(x, z, 1.5 * size, G + .8, G + 3.2, { veil: true })); casts.push({ round: [x + .4, z, 1.2 * size], h: 1 }); }
  /* A low wall of loose stones keeps the olives off the road. */
  b.add(slab([[roadX(-18) + 3.5, -18], [roadX(-18) + 3.9, -18], [roadX(-33) + 3.9, -33], [roadX(-33) + 3.5, -33]], G + .6, { y0: EARTH, size: 1.6 }), mat.flag, { tint: '#e3c7c0', line: true });
  solids.push(poly([[roadX(-18) + 3.5, -18], [roadX(-18) + 3.9, -18], [roadX(-33) + 3.9, -33], [roadX(-33) + 3.5, -33]], G, G + .6, hide));

  /* ---------- Poles, wires and lamps ---------- */
  const TOP = T.POLE - .56, wires = [], POLES = {
    t1: [52, -1.8, laneY(52)], t0: [43.1, -3.45, TERRACE.y], t2: [33.5, 1.8, laneY(33.5)], q1: [26.7, -5.4], q2: [16.4, -11], q3: [3.2, -10.7], k1: [-9.4, -7.6],
    p1: [-19, -2.25], p2: [-31, -2.25], p3: [-43, -2.25], h1: [-51, -5.8], light: [-63.5, -3.25],
    r1: [16.3, -18.7, G, 1.2], r2: [14.2, -24.3, G, 1.2], r3: [12, -30.2, G, 1.2], A: [-7.6, -42.6, G, 1.57], B: [7.9, -37.4, G, 1.2], C: [-7.6, -33.6, G, 1.57], s1: [-10.4, -24, G, 1.57], s2: [-10.4, -14, G, 1.57],
    w1: [-90, 5, -.4], w2: [-111, 5.6, -.4], w3: [-134, 6.2, -.4]
  };
  /** Where the two wires are tied to a pole (s: −1, 1), or its middle (0). */
  const tie = (name, s = 0) => { const [x, z, y = G, turn = 0] = POLES[name]; return [x + Math.sin(turn) * .65 * s, y + TOP, z + Math.cos(turn) * .65 * s]; };
  for (const [name, [x, z, y = G, turn = 0]] of Object.entries(POLES)) { thinly(T.pole(turn), x, y, z); solids.push(circle(x, z, .12, y, y + T.POLE, hide)); if (y === G) casts.push({ box: [x - .1, x + .1, z - .12, z + .12], h: 4.5 }); }
  /** A wire hangs between two points: n pieces of line. */
  const hang = (a, c, sag = .5, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; });
  const span = (p, q, sag) => { for (const s of [-1, 1]) wires.push(hang(typeof p === 'string' ? tie(p, s) : p, typeof q === 'string' ? tie(q, s) : q, sag)); };
  const GALLERY = [TOWER.x + 1.4, G + 12.9, -2.4];
  for (const [p, q] of [['t1', 't0'], ['t0', 't2'], ['t2', 'q1'], ['q1', 'q2'], ['q2', 'q3'], ['q3', 'k1'], ['k1', 'p1'], ['p1', 'p2'], ['p2', 'p3'], ['p3', 'h1'], ['q2', 'r1'], ['r1', 'r2'], ['r2', 'r3'], ['A', 'C'], ['s1', 's2'], ['s2', 'k1'], ['w1', 'w2'], ['w2', 'w3']]) span(p, q, .55);
  wires.push(hang(tie('h1'), GALLERY, .7), hang([TOWER.x - 1.6, G + 12.9, 1.2], tie('w1'), 1.1), hang(tie('w3', -1), [-160, 5.4, 6.8], .6), hang(tie('w3', 1), [-160, 5.4, 6.8], .6));
  /* Dead lamps: [x, z, ground]. The last four are those of the road, each with a little automaton at its foot. */
  const LAMPS = [[47, 1.75, laneY(47)], [31, -1.75, laneY(31)], [26.9, 9.7], [2.7, 11], [2.7, -8.4], [-10.6, 8.2], [-10.6, -11], [-25, 2.2], [-38, 2.2], [11.2, -40.4], [-9.2, 26.5], ...ROAD.map(([x, z]) => [x + 2.4, z])];
  const nearestPole = (x, z, among = Object.keys(POLES)) => among.reduce((best, n) => Math.hypot(POLES[n][0] - x, POLES[n][1] - z) < Math.hypot(POLES[best][0] - x, POLES[best][1] - z) ? n : best);
  LAMPS.forEach(([x, z, y = G], i) => {
    thinly([...T.lamp(), ...T.lampGlass()], x, y, z); solids.push(circle(x, z, .12, y, y + 3.3, hide)); if (y === G) casts.push({ box: [x - .1, x + .1, z - .12, z + .12], h: 2.6 });
    if (i < LAMPS.length - 4) wires.push(hang([x, y + 3.4, z], tie(nearestPole(x, z)), .5));
  });
  const line = new THREE.LineBasicMaterial({ color: C.ink, fog: false }), asLines = list => list.flatMap(w => w.slice(1).flatMap((p, i) => [...w[i], ...p]));
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(asLines(wires), 3)); const m = new THREE.LineSegments(g, line); m.name = 'wires'; m.matrixAutoUpdate = false; scene.add(m); }
  /* The wires that leave a machine for the tower: they can come down. Each hangs from its first point. */
  const LIVE = { light: [[tie('light'), tie('h1')]], tolls: [[tie('C'), tie('s1')], [tie('B'), tie('r3')]], ...Object.fromEntries(ROAD.map(([x, z], i) => [`lantern-${i}`, [[[x + 2.4, G + 3.4, z], tie(nearestPole(x, z, ['r1', 'r2', 'r3']))]]])) };
  const liveNames = Object.keys(LIVE), liveK = Object.fromEntries(liveNames.map(n => [n, 1])), liveGeo = new THREE.BufferGeometry();
  /** Dead: down its own pole and a little way along the ground. */
  const dead = (a, c) => { const d = Math.hypot(c[0] - a[0], c[2] - a[2]) || 1, ux = (c[0] - a[0]) / d, uz = (c[2] - a[2]) / d, y = G + .03; return [a, [a[0] + ux * .25, a[1] - 1.6, a[2] + uz * .25], [a[0] + ux * .3, y + 1.2, a[2] + uz * .3], [a[0] + ux * .4, y, a[2] + uz * .4], [a[0] + ux * 1.1, y, a[2] + uz * 1.1 + .3], [a[0] + ux * 1.9, y, a[2] + uz * 1.9 - .2], [a[0] + ux * 2.6, y, a[2] + uz * 2.6]]; };
  function drawLive() {
    const list = liveNames.flatMap(n => LIVE[n].map(([a, c]) => { const up = hang(a, c, .6), down = dead(a, c), k = liveK[n]; return up.map((p, i) => p.map((v, j) => down[i][j] + (v - down[i][j]) * k)); }));
    liveGeo.setAttribute('position', new THREE.Float32BufferAttribute(asLines(list), 3));
  }
  drawLive();
  { const m = new THREE.LineSegments(liveGeo, line); m.name = 'live wires'; m.matrixAutoUpdate = false; m.frustumCulled = false; scene.add(m); }

  /* ---------- Light that goes on ---------- */
  const haloMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; return t; })();
  const halo = (x, y, z, size, colour = C.glow) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: colour, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.visible = false; scene.add(s); return s; };
  const bright = (shape3, colour, x, y, z) => { const k = batch(), g = new THREE.Group(); k.add(shape3, mat.plain, { tint: colour, lit: false }); g.add(k.build()); g.position.set(x, y, z); g.visible = false; scene.add(g); return g; };
  const lanterns = ROAD.map(([x, z]) => ({ glass: bright(block(-.2, .2, 2.69, 3.17, -.2, .2, { size: 0 }), C.glow, x + 2.4, G, z), halo: halo(x + 2.4, G + 2.95, z, 2.2) }));

  /* ---------- The turnstile ---------- */
  put(T.turnBox(), BAR.x, G, -.78); put(T.slotPost(), SLOT.x, G, SLOT.z);
  put(T.fence(1.05), BAR.x, G, -2.5); put(T.fence(.9), BAR.x, G, .55);
  for (const z of [-2.42, 2.42]) b.add(T.bar(-.09, .09, 0, 3.75, -.09, .09), mat.plain, { at: pose(BAR.x + .25, G, z), tint: '#4b3a4c', line: true });
  put(T.booth('S'), KIOSK.x, G, KIOSK.z); casts.push({ box: [KIOSK.x - 1.1, KIOSK.x + 1.1, KIOSK.z - 1.1, KIOSK.z + 1.1], h: 1.1 });
  const rotor = thing(T.rotor(), BAR.x, G + .98, -.78, -Math.PI / 2), gateDoor = thing(T.gate(), GATE.x, G, GATE.z0), coin = thing(T.coin(), SLOT.x + .2, G + 1.3, SLOT.z);
  coin.visible = false;
  const lights = { red: bright(block(-.09, .09, 0, .14, -.09, .09, { size: 0 }), '#ff4a3a', BAR.x, G + .98, -.94), green: bright(block(-.09, .09, 0, .14, -.09, .09, { size: 0 }), '#6dff8a', BAR.x, G + .98, -.94) };
  const lightHalo = { red: halo(BAR.x, G + 1.08, -.94, .9, '#ff5a40'), green: halo(BAR.x, G + 1.08, -.94, .9, '#6dff8a') };
  const barSolid = box(BAR.x - .1, BAR.x + .1, -.6, .5, G, G + 1.2, { barrier: 'bar', cam: false }), gateSolid = box(GATE.x - .08, GATE.x + .08, GATE.z0, GATE.z1, G, G + 1.2, { barrier: 'gate', cam: false });
  solids.push(box(BAR.x - .2, BAR.x + .2, -1, -.56, G, G + 1, hide), box(SLOT.x - .16, SLOT.x + .16, SLOT.z - .2, SLOT.z + .2, G, G + 1.3, hide), box(BAR.x - .06, BAR.x + .06, -2.5, -1.45, G, G + 1, hide), box(BAR.x - .06, BAR.x + .06, .5, GATE.z0, G, G + 1, hide),
    box(KIOSK.x - 1.1, KIOSK.x + 1.1, KIOSK.z - 1.1, KIOSK.z + 1.1, G, G + 2.9), barSolid, gateSolid);
  const sandHeap = thing([[-.4, -4.9, 1.4], [.3, 3.6, 1.1], [-8.2, 5.7, 1.25], [-3.7, 6.3, 1], [-6.4, -6.2, 1.15], [-8.8, 1.9, .8]].map(([x, z, r]) => ({ s: loft([[0, r, r * .8, x, z], [.16, r * .7, r * .55, x, z], [.24, r * .3, r * .22, x + .1, z]], 7), m: 'sand', tint: '#ffffff', line: false })), 0, G, 0);

  /* ---------- The pier and the lighthouse ---------- */
  for (const [x, s] of [[-16, 1], [-22, -1], [-28, 1], [-34, -1], [-40, 1], [-46, -1]]) { put(T.bollard(), x, G, s * 2.2); solids.push(circle(x, s * 2.2, .17, G, G + .5, hide)); }
  for (const [x, z] of [[WEST + .5, -12.5], [WEST + .5, 14], [WEST + .5, -30], [WEST + .5, 22]]) { put(T.bollard(), x, G, z); solids.push(circle(x, z, .17, G, G + .5, hide)); }
  put(T.lighthouse(), TOWER.x, G, TOWER.z); casts.push({ box: [TOWER.x, TOWER.x + 2, -1.9, 1.9], h: 2 });
  solids.push(circle(TOWER.x, TOWER.z, TOWER.r, G, G + TOWER.h), circle(TOWER.x, TOWER.z, 3, G + 11.8, G + 12, hide));
  /* A lever swings from side to side as one looks at it, and its word stands on a board behind it. face: where the board looks. */
  const LEVERS = { up: { x: -68, z: -1.5, word: 'ΔΥΝΑΜΩΣΕ', face: Math.PI / 2 }, down: { x: -68, z: 1.5, word: 'ΧΑΜΗΛΩΣΕ', face: Math.PI / 2 }, test: { x: 8, z: -41, word: 'ΔΟΚΙΜΗ', face: -Math.PI / 2 } };
  for (const l of Object.values(LEVERS)) {
    const sn = Math.sin(l.face), cs = Math.cos(l.face), px = l.x - sn * .42, pz = l.z - cs * .42, w = l.word.length * .165;
    put(T.leverStand(), l.x, G, l.z, Math.PI / 2); solids.push(circle(l.x, l.z, .32, G, G + .86, hide));
    l.arm = thing(T.leverArm(), l.x, G + .84, l.z, Math.PI / 2); l.t = 0; l.held = false; l.arm.rotation.z = -.55;
    b.add(block(-.04, .04, 0, 1.5, -.04, .04, { size: 0, skip: 'yY' }), mat.plain, { at: pose(px, G, pz), tint: '#4b3a4c' });
    b.add(T.bar(-w / 2 - .08, w / 2 + .08, -.23, .23, 0, .05), mat.plain, { at: pose(px, G + 1.72, pz, l.face), tint: C.blue, line: true });
    game.writing({ at: { x: px + sn * .055, y: G + 1.72, z: pz + cs * .055 }, face: l.face, w, h: .36, text: l.word, ink: C.white });
  }
  const lampRoom = { x: TOWER.x, y: G + 13.2, z: TOWER.z }, lampGlow = bright(loft([[-1.08, 1.34], [1.08, 1.34]], 8), '#fff0b0', lampRoom.x, lampRoom.y, lampRoom.z), lampHalo = halo(lampRoom.x, lampRoom.y, lampRoom.z, 4);
  const beam = (() => {
    const pos = [], col = [], L = 85, c = [1, .86, .5], add = (...v) => v.forEach(([x, y, z, k]) => { pos.push(x, y, z); col.push(c[0] * k, c[1] * k, c[2] * k); });
    for (const s of [-1, 1]) { add([0, 0, 0, .55], [s * L, 0, -7, 0], [s * L, 0, 7, 0]); add([0, 0, 0, .55], [s * L, -5, 0, 0], [s * L, 5, 0, 0]); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, fog: false, transparent: true }));
    m.name = 'beam'; m.position.set(lampRoom.x, lampRoom.y, lampRoom.z); m.visible = false; m.frustumCulled = false; scene.add(m); return m;
  })();

  /* ---------- The tolls and the bridge ---------- */
  ground(rect(-20, 90, FAR - .01, FAR), G, 'flag', { top: false });
  put(T.booth('W'), BOOTH.x, G, BOOTH.z); solids.push(box(BOOTH.x - 1.1, BOOTH.x + 1.1, BOOTH.z - 1.1, BOOTH.z + 1.1, G, G + 2.9)); casts.push({ box: [BOOTH.x - 1.1, BOOTH.x + 1.1, BOOTH.z - 1.1, BOOTH.z + 1.1], h: 2.4 });
  const HINGE = { x: 8.3, y: G + 1.05, z: -45.3 };
  put(T.slotPost(), HINGE.x + .3, G, HINGE.z, -Math.PI / 2); solids.push(circle(HINGE.x + .3, HINGE.z, .2, G, G + 1.3, hide));
  const boom = thing(T.boom(), HINGE.x, HINGE.y, HINGE.z), boomSolid = box(3.8, HINGE.x, HINGE.z - .1, HINGE.z + .1, G, G + 1.25, { barrier: 'toll', cam: false });
  solids.push(boomSolid);
  put(T.bellPost(), -5.9, G, -31.3); solids.push(circle(-5.9, -31.3, .1, G, G + 2.3, hide));
  const bell = thing(T.bell(), -5.4, G + 2.2, -31.3);
  for (const [x, z] of [[3.75, NORTH - .3], [8.25, NORTH - .3], [3.75, FAR + .3], [8.25, FAR + .3]]) { put(T.bridgePost(), x, G, z); solids.push(box(x - .22, x + .22, z - .22, z + .22, G, G + 2.2, hide)); }
  const near = thing(T.leaf(), BRIDGE.x0, G, NORTH), far = thing(T.leaf(), BRIDGE.x1, G, FAR, Math.PI);
  const bridgeWall = box(BRIDGE.x0 - .5, BRIDGE.x1 + .5, NORTH - .35, NORTH, G, G + 3, { barrier: 'bridge', cam: false }), deck = box(BRIDGE.x0, BRIDGE.x1, FAR, NORTH, G - .25, G, { surface: 'wood' });
  solids.push(bridgeWall, box(BRIDGE.x0 - .3, BRIDGE.x0, FAR, NORTH, G - 1, G + 2, hide), box(BRIDGE.x1, BRIDGE.x1 + .3, FAR, NORTH, G - 1, G + 2, hide));
  /* The Κάμπος begins over there: a road between the wheat, a hayrick, a first pole. */
  for (const [x, z, r] of [[-3, -60, 1.5], [14, -66, 1.8], [22, -58.5, 1.3]]) b.add(loft([[0, r], [r * .7, r * .85], [r * 1.25, r * .1]], 6), mat.plain, { at: pose(x, EARTH, z), tint: '#f6c860', line: true });
  wall(.7, 1, -62, FAR); wall(11, 11.3, -62, FAR); wall(.7, 11.3, -62.3, -62); wall(.7, BRIDGE.x0 - .3, FAR - .3, FAR); wall(BRIDGE.x1 + .3, 11.3, FAR - .3, FAR);

  /* ---------- Boats ---------- */
  const beachY = z => PAVE + (BEACH.low - PAVE) * (z - BEACH.z0) / (BEACH.z1 - BEACH.z0);
  for (const [x, z, turn, heel, tint] of [[5.5, 36.2, .5, .2, '#ffffff'], [14.5, 37.6, -.35, -.16, '#ffe9df'], [22, 35.4, 2.7, .18, '#ffffff']]) {
    for (const p of T.boat(tint)) b.add(p.s, mat[p.m], { at: pose(x, beachY(z) - .04, z, turn, 1.15, 0, heel), tint: p.tint, line: p.line });
    solids.push(turned(x, z, 3.6, 1.3, turn, 0, beachY(z) + .7, hide));
  }
  put(T.nets(), 9.5, beachY(33.4), 33.4, .4); put(T.nets(), 18.6, beachY(34), 34, 2); put(T.nets(), -7.6, G, 18.5, 1, .8); put(T.nets(), -8.2, G, -22.5, 2.2, .9);
  /* Five more lie at anchor outside, since the morning. way: from there round the head of the pier to a berth. */
  const FLEET = [[[-86, 24], [-20, 4.7]], [[-74, 36], [-31, 4.8]], [[-96, -20], [-24, -4.7]], [[-82, -33], [-13.6, -11.5]], [[-104, 14], [-62, 13.6], [-41, 4.8]]].map((way, i) => {
    const g = thing(T.boat(['#ffffff', '#ffe9df', '#fff3c8', '#ffffff', '#e8f0ff'][i]).map(p => ({ ...p, s: moved([p], pose(0, 0, 0, 0, 1.2))[0].s })), way[0][0], -.12, way[0][1], [.6, 2.4, -.8, 3.6, 1.4][i]);
    const legs = way.slice(1).map((p, j) => Math.hypot(p[0] - way[j][0], p[1] - way[j][1])), total = legs.reduce((a, v) => a + v, 0);
    return { g, way, legs, total, k: 0, rest: [.6, 2.4, -.8, 3.6, 1.4][i], berth: i === 3 ? Math.PI / 2 : 0 };
  });
  function sail(f, k, time, i) {
    let d = k * k * (3 - 2 * k) * f.total, j = 0;
    while (j < f.legs.length - 1 && d > f.legs[j]) d -= f.legs[j++];
    const [ax, az] = f.way[j], [cx, cz] = f.way[j + 1], t = d / f.legs[j], course = Math.atan2(-(cz - az), -(cx - ax)), going = Math.min(1, k * 8, (1 - k) * 8);
    /* the bow is at −x: turn it the way it sails, and at both ends the way it lies */
    const lie = k < .5 ? f.rest : f.berth, a = lie + Math.atan2(Math.sin(course - lie), Math.cos(course - lie)) * going;
    f.g.position.set(ax + (cx - ax) * t, -.12 + Math.sin(time * 1.3 + i * 2) * .035, az + (cz - az) * t); f.g.rotation.set(Math.sin(time * 1.1 + i) * .04, a, 0);
  }

  /* ---------- Small things, each where somebody would have put it ---------- */
  thinly(T.clock(), 26, G, 0); solids.push(circle(26, 0, .2, G, G + 4.2)); casts.push({ box: [25.9, 26.1, -.3, .3], h: 3 });
  put(T.telescope(), bx0 + .62, by, -4); solids.push(circle(bx0 + .62, -4, .2, by, by + 1.4, hide));
  put(T.pot(), bx0 + .15, by + bw, 4.6); put(T.pot('#ffd772'), bx0 + .15, by + bw, 5.3); put(T.pot('green'), bx1 - .5, by, -5.3, 0, 1.5); put(T.pot(), bx1 - .5, by, 5.2, 0, 1.4);
  put(T.bench(2), 63.6, by, bz0 + .58); solids.push(box(62.6, 64.6, bz0 + .3, bz0 + .85, by, by + .47, hide));
  for (const [x, z, y, f] of [[36.2 + 1.1, TERRACE.z0 + .3, TERRACE.y, '#e58a8a'], [29.2, -2.6, G, 'green'], [27.6, 3.2, G, '#ffd772'], [9.2, 12, G, '#e58a8a'], [18.8, 12, G, 'green'], [3.4, -11.8, G, '#e58a8a'], [24.4, -11.9, G, '#ffd772']]) put(T.pot(f), x, y, z, x);
  put(T.barrel(), -8, G, -6.2); put(T.crateBox(.5), -8.7, G, -6.5, .4); put(T.crateBox(.6), 1.2, G, 16, .2); put(T.crateBox(.45), 1.3, G, 16.8, 1); put(T.barrel(), 11.4, G, -43.4); put(T.crateBox(.5), -9.6, G, -34, .5);
  put(T.bench(1.8), 3.2, G, 4.5, Math.PI / 2); solids.push(box(2.95, 3.45, 3.6, 5.4, G, G + .47, hide));
  put(T.bench(1.8), -9.9, G, 11.5, -Math.PI / 2); solids.push(box(-10.15, -9.65, 10.6, 12.4, G, G + .47, hide));
  /* The two manuals, and a light that runs over each every few seconds. */
  const BOOKS = { words: { x: 41, y: TERRACE.y + 1.07, z: TERRACE.z0 + .2, turn: .25 }, automaton: { x: KIOSK.x + .35, y: G + 1.1, z: KIOSK.z + 1.25, turn: -.2 } };
  for (const k of Object.values(BOOKS)) { k.g = thing(T.book(), k.x, k.y, k.z, k.turn); k.glint = halo(k.x, k.y + .25, k.z + .06, .9, '#fff3c8'); }

  /* ---------- Words that are painted on things ---------- */
  b.add(T.bar(-.06, .06, 3.0, 3.72, -2.4, 2.4), mat.plain, { at: pose(BAR.x + .25, G, 0), tint: C.blue, line: true });
  const board = (text, x, y, z, face, w, h, ink = C.white) => game.writing({ at: { x, y, z }, face, w, h, text, ink });
  board('ΦΑΡΟΣ · 1 κέρμα', BAR.x + .32, G + 3.36, 0, Math.PI / 2, 4.2, .56);
  for (const [text, x, y, z, face, w, h = .36] of [['ΤΗΛΕΓΡΑΦΕΙΟΝ', 39.4, TERRACE.y + 2.42, OFFICE.z1, 0, 3.4], ['ΚΑΦΕΝΕΙΟΝ', 14, 4.12, CAFE.z0, Math.PI, 3], ['ΔΙΟΔΙΑ', BOOTH.x, G + 1.98, BOOTH.z + 1.1, 0, 2, .54], ['ΕΡΓΑΣΤΗΡΙ', (WORKSHOP.x0 + WORKSHOP.x1) / 2, G + WORKSHOP.h + .11, WORKSHOP.z1 + .1, 0, 2.6]]) {
    const s = Math.sin(face), c = Math.cos(face);
    b.add(T.bar(-w / 2 - .12, w / 2 + .12, -h / 2 - .05, h / 2 + .05, 0, .05), mat.plain, { at: pose(x, y, z, face), tint: C.blue, line: true }); board(text, x + s * .055, y, z + c * .055, face, w, h);
  }

  /* ---------- Where one cannot go ---------- */
  wall(WEST - .3, WEST, NORTH, -PIER.z); wall(WEST - .3, WEST, PIER.z, BEACH.z1); wall(WEST, BEACH.x1, BEACH.z1, BEACH.z1 + .3); wall(BEACH.x1, 44.6, 49.7, 50);
  wall(WEST, BRIDGE.x0 - .5, NORTH - .3, NORTH); wall(BRIDGE.x1 + .5, 46, NORTH - .3, NORTH); wall(44.6, 44.9, NORTH, -8.5); wall(44.6, 44.9, 9, 50);
  wall(PIER.x0 - .4, WEST, -PIER.z - .3, -PIER.z); wall(PIER.x0 - .4, WEST, PIER.z, PIER.z + .3);
  for (let i = 0; i < 32; i++) { const a = (i + .5) / 32 * TAU, r = HEAD.r + .15; if (Math.cos(a) > .955) continue; solids.push(turned(HEAD.x + Math.cos(a) * r, HEAD.z + Math.sin(a) * r, .3, TAU * r / 32 + .1, -a, 0, 4, hide)); }

  /* ---------- Shade ---------- */
  const shade = createShade(casts, { area: [-76, 50, -64, 50] });
  scene.add(b.build(), thinned(slim.build()), shade.mesh);
  const lightAt = (x, z) => x > LANE.x0 + .3 && Math.abs(z) < 7 ? 1 : shade.at(x, z);

  /* ---------- What moves ---------- */
  /** A number that goes to where it is sent, at its own speed, and says so. */
  const moving = new Set();
  const glide = (v, speed, show) => { const g = { v, to: v, set(to, now) { g.to = to; if (now) { g.v = to; show(to); moving.delete(g); } else moving.add(g); }, step(dt) { const d = g.to - g.v, s = speed * dt; g.v = Math.abs(d) <= s ? g.to : g.v + Math.sign(d) * s; show(g.v); return g.v === g.to; } }; show(v); return g; };
  const solid = (s, yes) => { const i = solids.indexOf(s); if (yes && i < 0) solids.push(s); else if (!yes && i >= 0) solids.splice(i, 1); else return; world.grid = null; };
  const world = { solids, floor: -1, surface: floor => floor?.surface ?? (floor?.tag === 'disc' ? 'bronze' : 'stone') };
  const turn = glide(-Math.PI / 2, TAU / 3 / .45, v => { rotor.rotation.y = v; }), swing = glide(0, 3.2, v => { gateDoor.rotation.y = v * 1.35; }), heap = glide(1, .7, v => { sandHeap.scale.y = Math.max(.001, v); sandHeap.visible = v > .02; });
  const lift = glide(0, 1.6, v => { boom.rotation.z = -1.25 * v; }), span2 = glide(0, 1 / 6, v => { near.rotation.x = 1.2 * (1 - v); far.rotation.x = -1.2 * (1 - v); solid(deck, v >= 1); solid(bridgeWall, v < 1); });
  const shine = glide(0, .5, v => { lampGlow.visible = v > .02; lampHalo.visible = v > .02; lampHalo.material.opacity = Math.min(1, v); lampHalo.scale.setScalar(2.4 + v * 5); lampGlow.scale.setScalar(.5 + .5 * Math.min(1, v * 1.6)); beam.visible = v > .62; });
  const home = glide(0, 1 / 22, () => {}), slack = Object.fromEntries(liveNames.map(n => [n, glide(1, 1.4, v => { liveK[n] = v * v; drawLive(); })]));
  let open = false, ringing = false, drop = 0, word = '', ribbon = null, clock = 0;
  const show = () => { for (const c of ['red', 'green']) lights[c].visible = lightHalo[c].visible = c === (open ? 'green' : 'red'); };
  show();

  const points = {
    door: { x: bx1, y: by, z: 0 }, arrive: { x: bx1 - 1.7, y: by, z: 0, yaw: -Math.PI / 2 }, telescope: { x: bx0 + 1.5, y: by, z: -4, yaw: -Math.PI / 2 },
    lamp: { x: 47, y: laneY(47) + 3, z: 1.75 }, clock: { x: 26, y: G + 3.6, z: 0 }, stathis: { x: 38, y: TERRACE.y, z: -3.5, yaw: 0, seat: .45 }, bench: { x: 38, y: TERRACE.y, z: -3.5 }, bookWords: { x: BOOKS.words.x, y: BOOKS.words.y, z: BOOKS.words.z },
    tree: { x: 14, y: G, z: 0 }, workshop: { x: 20.5, y: G, z: WORKSHOP.z1 }, shelf: { x: 19.3, y: G + 1.3, z: WORKSHOP.z0 + .5 }, cafe: { x: 14, y: G, z: CAFE.z0 },
    granny: { square: { x: 20.5, y: G, z: -10.3, yaw: .62 }, pier: { x: -9.1, y: G, z: 1.7, yaw: 1.9 }, turnstile: { x: -9.5, y: G, z: 4.3, yaw: 1.2 }, light: { x: -52.6, y: G, z: 6, yaw: -1.5 }, tolls: { x: 1.2, y: G, z: -30.7, yaw: 2.9 }, lantern: { x: 10.2, y: G, z: -14.2, yaw: 2.6 } },
    bar: { x: BAR.x, y: G + 1, z: -.1, mark: .55 }, slot: { x: SLOT.x + .16, y: G + 1, z: SLOT.z }, gate: { x: GATE.x, y: G + .8, z: (GATE.z0 + GATE.z1) / 2, mark: .75 }, beyond: { x: BAR.x - 1.7, y: G, z: 0, yaw: -Math.PI / 2 }, bookAutomaton: { x: BOOKS.automaton.x, y: BOOKS.automaton.y, z: BOOKS.automaton.z }, tape: { x: SLOT.x + .17, y: G + .93, z: SLOT.z },
    up: { x: LEVERS.up.x, y: G + 1.2, z: LEVERS.up.z }, down: { x: LEVERS.down.x, y: G + 1.2, z: LEVERS.down.z }, argyris: { x: TOWER.x + 2.62, y: G + 12, z: 0, yaw: Math.PI / 2 }, argyrisDown: { x: TOWER.x + 3.9, y: G, z: .9, yaw: Math.PI / 2 },
    light: { x: lampRoom.x, y: lampRoom.y, z: lampRoom.z }, head: { x: HEAD.x, y: G, z: HEAD.z },
    lever: { x: LEVERS.test.x, y: G + 1.2, z: LEVERS.test.z }, tollBar: { x: 6, y: G + 1.05, z: HINGE.z }, tollSlot: { x: HINGE.x + .3, y: G + 1, z: HINGE.z + .16 }, bell: { x: -5.4, y: G + 1.9, z: -31.3 }, fani: { x: 7.3, y: G, z: -43, yaw: -.95 },
    bridge: { x: 6, y: G + 2, z: -50 }, across: { x: 6, y: G, z: -57, yaw: Math.PI }, beach: { x: 10, y: beachY(35), z: 35 }
  };
  const eye = { x: points.telescope.x - 1.2, y: by + 1.5, z: points.telescope.z };
  for (const k of ['tower', 'sun', 'plateau', 'mountain', 'plain']) points[k] = afar(eye, BEARING[k], { tower: 8, sun: 5, plateau: 3.5, mountain: 7, plain: 1.5 }[k]);
  const sights = [{ from: { x: 62, y: by + 2.6, z: .5 }, at: afar({ x: 62, y: by + 2.6, z: .5 }, 270, 5.5) }, { from: { x: 60, y: by + 3, z: -3 }, at: { x: 6, y: 3, z: -50 } }, { from: { x: 58.6, y: by + 3.4, z: .5 }, at: { x: TOWER.x, y: 8, z: 0 } },
    { from: { x: 57, y: by + 3, z: 2.5 }, at: { x: -8, y: 1, z: 6 } }, { from: { x: 50, y: by + 2.2, z: 1 }, at: { x: 20.5, y: 2, z: -10.3 } }];
  const lantern = (x, z) => ({ x, z, y: G, r: 2.9, post: null, poles: Object.fromEntries(['off a', 'off b', 'on a', 'on b'].map(k => [k, { x: x + 2.4, y: G + 3.3, z }])), frame: { yaw: Math.PI } });
  const floors = {
    turnstile: { x: -4.2, z: 0, y: G, r: 7, post: { x: -8.4, z: -1.9, face: Math.PI / 2, tall: 2.6 }, poles: {}, frame: { yaw: -Math.PI / 2 } },
    light: { x: HEAD.x, z: HEAD.z, y: G, r: 9.3, post: { x: -63.6, z: 3.3, face: Math.PI / 2, tall: 2.8 }, poles: { 'low a': { x: tie('light', 1)[0], y: tie('light')[1], z: tie('light', 1)[2] } }, frame: { yaw: -Math.PI / 2 } },
    tolls: { x: TOLLS.x, z: TOLLS.z, y: G, r: TOLLS.r, post: { x: 0, z: -44.7, face: 0, tall: 2.8 }, frame: { yaw: Math.PI },
      poles: Object.fromEntries([['locked', 'A'], ['open', 'B'], ['alarm', 'C']].flatMap(([q, p]) => ['a', 'b'].map((l, i) => { const [x, y, z] = tie(p, i ? 1 : -1); return [`${q} ${l}`, { x, y, z }]; }))) },
    lanterns: ROAD.map(([x, z]) => lantern(x, z))
  };

  /* What a machine asks and what its letters mean, on the ground where one stands to read it. */
  const SIGNS = { turnstile: { x: -.95, z: 0, w: 10.6, h: 2.7, look: -Math.PI / 2, size: .74 }, light: { x: -53.5, z: 0, w: 11, h: 1.9, look: -Math.PI / 2, size: .78 }, tolls: { x: 1.85, z: -33.65, w: 4.9, h: 3.6, look: Math.PI, size: .54 } }, signs = {};
  function sign(id, lines = []) {
    const o = SIGNS[id], text = lines.filter(Boolean).map(t => o.w < 6 ? t.replace(' · ', '\n') : t).join('\n');
    if (!o || (signs[id]?.text ?? '') === text) return room;
    signs[id]?.w.remove(); signs[id] = null;
    if (text) signs[id] = { text, w: game.writing({ at: { x: o.x, y: G + .02, z: o.z }, face: 'up', look: o.look, w: o.w, h: o.h, tint: '#6a3a48', draw: pen => pen.text(text, o.w / 2, o.h / 2, { size: o.size * (o.w > 6 && lines.filter(Boolean).length > 2 ? .74 : 1), ink: '#fff', wrap: o.w - .1 }) }) };
    return room;
  }

  const room = {
    sign, scene, world, lightAt, points, sights, floors,
    spawn: { x: points.arrive.x, y: by, z: 0, yaw: -Math.PI / 2, look: -Math.PI / 2, pitch: .1 }, exit: { x: bx1 + .8, z: 0, w: 1.1, d: 2.1 },
    turnstile({ open: o, solid: s } = {}, { now } = {}) { if (o !== undefined) { open = !!o; show(); } if (s !== undefined) solid(barSolid, !!s); return room; },
    turnBar({ now } = {}) { turn.set(turn.to - TAU / 3, now); return room; },
    coin() { drop = 1e-6; coin.visible = true; return room; },
    gate(yes, { now } = {}) { swing.set(yes ? 1 : 0, now); solid(gateSolid, !yes); return room; },
    print(text = '') {
      text = String(text ?? ''); if (text === word) return room;
      word = text; ribbon?.remove(); ribbon = null;
      if (word) { const n = [...word].length, h = .1 + n * .17; ribbon = game.writing({ at: { x: points.tape.x + .02, y: points.tape.y - h / 2, z: points.tape.z }, face: Math.PI / 2, w: .17, h, ground: '#fff8ea', ink: C.ink, draw: pen => { [...word].forEach((c, i) => pen.text(c, .085, .13 + i * .17, { size: .17 })); } }); }
      return room;
    },
    sand(k, { now } = {}) { heap.set(Math.max(0, Math.min(1, k)), now); return room; },
    lamp(state, { now } = {}) { shine.set({ off: 0, low: .3, high: 1 }[state] ?? 0, now); if (state === 'high') home.set(1, now); return room; },
    lever(name, pulled, { now } = {}) { const l = LEVERS[name]; if (!l) return room; if (pulled === undefined) { l.held = false; l.t = 1e-6; } else { l.held = !!pulled; l.t = l.held ? Math.max(l.t, 1e-6) : l.t; if (now) { l.t = l.held ? .5 : 0; } } return room; },
    tollBar(yes, { now } = {}) { lift.set(yes ? 1 : 0, now); solid(boomSolid, !yes); return room; },
    tollBell(on) { ringing = !!on; if (!ringing) bell.rotation.z = 0; return room; },
    bridge(k, { now } = {}) { span2.set(Math.max(0, Math.min(1, k)), now); return room; },
    lantern(i, on) { const l = lanterns[i]; if (l) l.glass.visible = l.halo.visible = !!on; return room; },
    wire(name, on, { now } = {}) { slack[name]?.set(on ? 1 : 0, now); return room; },
    book(id, there) { const k = BOOKS[id]; if (k) { k.g.visible = !!there; if (!there) k.glint.visible = false; } return room; },
    update(dt, time) {
      sea.tick(time);
      for (const g of moving) if (g.step(dt)) moving.delete(g);
      FLEET.forEach((f, i) => sail(f, Math.max(0, Math.min(1, home.v * 1.5 - i * .1)), time, i));
      if (beam.visible) beam.rotation.y = time * .55;
      if (ringing) bell.rotation.z = Math.sin(time * 15) * .5;
      for (const l of Object.values(LEVERS)) { if (l.t > 0 && !(l.held && l.t >= .5)) { l.t += dt / .7; if (l.t >= 1) l.t = 0; } l.arm.rotation.z = -.55 + 1.1 * Math.sin(Math.PI * Math.min(1, l.t)); }
      if (drop > 0) { drop += dt / .38; coin.position.y = G + 1.5 - .52 * Math.min(1, drop) ** 2; coin.rotation.y = drop * 9; if (drop >= 1) { drop = 0; coin.visible = false; } }
      /* every four seconds a light runs over a manual that is still there */
      clock = time % 4;
      for (const k of Object.values(BOOKS)) { const on = k.g.visible && clock < .5; k.glint.visible = on; if (on) { k.glint.material.opacity = Math.sin(clock / .5 * Math.PI); k.glint.position.y = k.y + .08 + clock * .5; } }
    }
  };
  return room;
}
