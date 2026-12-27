/* The amphitheatre of the department (docs/places/hall.md, 6), in the evening: a floor at the front with the blackboard, the clock and the
   table of the invigilator, and five rows of benches that climb to a landing at the back. The gold of the yard comes in low through the
   high windows on the west and lies across the rows. Ground with true heights, what is solid, what is in the light, everything that
   stands there, and whoever has come back from the country, sitting in the rows and writing. The invigilator, the spots, the lines and
   the sheets are not here: index.js has them. How it looks: look.js. x east, z south, y up, metres.

     const room = createRoom(game)        index.js: { scene: room.scene, world: room.world, lightAt: room.lightAt, spawn: () => room.spawn('up'), … }
       room.scene  room.world { solids, surface }  room.lightAt(x, z)  room.floorAt(x, z): how high one stands there
       room.update(dt, time, who)         in every frame: whoever sits moves by itself
       room.spawn(door)                   'up' | 'down' → { x, y, z, yaw, look, pitch }: just inside that door, with the hall in front
       room.doors  { up, down }           each { x, z, w, d } as the `exit` of docs/engine.md (add `to`), y: its floor, and top: { x, y, z } over it, for the goal
       room.out(who)                      'up' | 'down' if whoever is at who.x, who.z has stepped out through that door, or null
                                          up: the green double door on the landing, behind the top of the west stairs. It leads to the yard.
                                          down: beside the table, in the west wall. It leads to the arcade. Neither is ever shut.

   WHERE THINGS ARE   room.points, each { x, y, z }, some with yaw. y: the floor there, or the thing itself if hands go there
       table                 the middle of the invigilator's table, its top       front      where one stands before it, looking at her
       proctor               her chair behind it: { x, y, z, yaw, seat }. seat: how high she sits. The chair is not solid: she is
       stacks                [3] the stacks of old sheets on the table, from the west. Each lies under a paper band (room.ribbons)
       tray                  the corner of the table where a sheet is laid to be marked
       book  pencil          the little book she reads, and her red pencil
       board  clock          the middle of the blackboard, and the clock over it
       landing               the top of the west stairs, from where the whole hall is seen
     room.seats   45 × { n, row, col, x, y, z, floor, yaw, back: { x, y, z } }   n: 1 to 45, the number painted on its backrest. row 0 is at the
                  front, col 0 at the windows. x, z: where one sits, between the top of the desk and the backrest. y: the top of the plank.
                  floor: the step it stands on. back: where one stands behind it, on the way along the row: a seat is reached from there
                  (hero.place(seat.x, seat.z, seat.yaw, seat.y), and back again), because between desk and plank no pigeon fits
     room.free()               the seats nobody sits on          room.nearest(x, z, y)   the free seat that is nearest

   WHAT CHANGES   nothing here plays a sound or remembers anything
       room.board(lines)       what is chalked on the blackboard: a text, or a list of them, the first one the largest. '': wiped
       room.clock(secs)        the hands of the wall clock: so long after twelve. Call it when the second changes
       room.ribbons(names)     ['Ιούνιος 2026', …]: what the paper band of each stack says, month over year
       room.book(there)  room.pencil(there)   false: taken from the table
       room.sheet(where)       the one sheet that is being written: on the desk of seat n, on the 'table' to be marked, or null: nowhere

   WHO SITS THERE
       room.fill({ saved, count })   the people of class/seats.js who are back (present() there), each always on the same seat with empty ones
                               between them, bent over a sheet, both hands on the wood. Nothing, or no ids and count 0: the rows are empty.
                               The same class again costs nothing. Each is 1,200 triangles and two objects; with bones only near the pigeon
       room.sitters            [{ id, name, voice, n, x, y, z, head }] who sits now. y: its step, head: how high its eyes are
       room.nod(id)            it lifts its head, looks at the pigeon, nods, and goes back to its sheet
       room.knock(secs)        they all rap on the wood with their knuckles, as a lecture hall does

   Also here for whoever has no room: floorAt(x, z), SEATS.

   NOT AS docs/places/hall.md HAS IT
       The hall is 22 × 20.65 m and not 22 × 19: the landing behind the last row is 3.2 m deep and not 1.55. On a landing that narrow the
       camera has no room behind the pigeon, and whoever looks down into the hall sees the top of its own head.
       The upper door is in the south wall at x −9.45, not in the west wall at (−11, 9): one comes in with the hall straight ahead.
       Stairs are also along both side walls, not only at x ±3.5: the doors are there, and nobody has to jump a step of half a metre. */
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { loft, pose, shape } from '../../../engine/shapes.js';
import { cast as dressed } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { TAU, card, crate, join, part, wear } from '../../../world/kit.js';
import { SEATS as CLASS, present } from '../class/seats.js';
import { C, H, bake, clip, createLook, landing, lights, slate } from './look.js';

/* ---------- Measures ---------- */

const W = 11, N = -9, S = 11.65;                                  /* the walls: x from -W to W, z from N at the blackboard to S */
const ROWS = 5, PITCH = 2.2, RISE = .5, FRONT = -2.3, TOP = 8.45, LAND = ROWS * RISE;   /* FRONT: where the first row begins. TOP: where the landing does */
const edge = i => i < ROWS ? FRONT + PITCH * i : TOP, rowZ = i => edge(i) + .8;
const BLOCKS = [[-9, -4.15], [-2.85, 2.85], [4.15, 9]], RUNS = [[-W, -9], [-4.15, -2.85], [2.85, 4.15], [9, W]];
const SEATX = [-8.2, -6.575, -4.95, -1.9, 0, 1.9, 4.95, 6.575, 8.2];
const TREAD = .35, UP = RISE / 3;                              /* two steps before every row, and the row itself is the third */
const DESK = { z0: -.78, z1: -.3, h: .76 }, SEAT = { z0: -.2, z1: .25, h: .45, back: .3, top: .9 };
const MIDDLE = (DESK.z1 + SEAT.z1) / 2;                         /* where one sits, between the top of the desk and the backrest */
const PANES = [0, 1, 2, 3].map(i => ({ z0: -4 + i * 2.933, z1: -1.8 + i * 2.933, y0: 3.3, y1: 5 }));
const BOARD = { x: 5, y0: .95, y1: 2.95 }, CLOCK = { x: 0, y: 3.62, r: .38 };
const TABLE = { x0: -1.6, x1: 1.6, z0: -6.95, z1: -6.05, h: .78 }, CHAIR = { x: 0, z: -7.38, h: .47 };
const STACK = { x: [-.7, 0, .7], z: -6.32, w: .5, d: .36, h: .13 };
const LOW = { z0: -6.75, z1: -5.25, h: 2.3 }, HIGH = { x0: -10.2, x1: -8.7, h: 2.3 }, DEEP = .35, STEP = .1;   /* the two doors, how thick the walls are, and how far over the threshold one is out */
const NEAR = [3.2 ** 2, 3.8 ** 2], POSES = 16;

/** How high one stands at (x, z): the floor at the front, a row, a stair, the landing. */
export function floorAt(x, z) {
  if (z < FRONT) return 0;
  if (z >= TOP) return LAND;
  const i = Math.min(ROWS - 1, Math.floor((z - FRONT) / PITCH)), next = edge(i + 1);
  return i * RISE + (RUNS.some(([a, b]) => x >= a && x <= b) ? z >= next - TREAD ? 2 * UP : z >= next - 2 * TREAD ? UP : 0 : 0);
}

/** The 45 seats. n counts along the rows from the windows, as the numbers on the backrests do. */
export const SEATS = Array.from({ length: ROWS * 9 }, (_, k) => {
  const row = Math.floor(k / 9), col = k % 9, floor = row * RISE, z = rowZ(row) + MIDDLE;
  return { n: k + 1, row, col, x: SEATX[col], y: floor + SEAT.h, z, floor, yaw: Math.PI, back: { x: SEATX[col], y: floor, z: rowZ(row) + .8 } };
});
/* Where each of the twelve of class/seats.js sits, in the order they are listed there: never two side by side. Seat numbers. */
const PLACES = [14, 2, 22, 8, 30, 17, 11, 25, 5, 33, 20, 28];

const inside = (p, x, z) => p.length > 2 && p.every(([ax, az], i) => { const [bx, bz] = p[(i + 1) % p.length]; return (bx - ax) * (z - az) - (bz - az) * (x - ax) <= 0; });
/** A round picture: the circle inside a square of the sheet, as a fan of triangles that faces south. */
const round = (r, [u0, v0, u1, v1], sides = 12, k = .97) => shape(tri => {
  const um = (u0 + u1) / 2, vm = (v0 + v1) / 2, at = i => { const a = i / sides * TAU; return [Math.cos(a) * r, Math.sin(a) * r, 0, um + Math.cos(a) * (u1 - u0) / 2 * k, vm + Math.sin(a) * (v1 - v0) / 2 * k]; };
  for (let i = 0; i < sides; i++) tri([0, 0, 0, um, vm], at(i), at(i + 1));
}, { flat: true });
/** A flat shape [[x, z]…] lying at height y, seen from above. */
const lying = (p, y) => shape(tri => { for (let i = 1; i + 1 < p.length; i++) tri([p[0][0], y, p[0][1], 0, 0], [p[i + 1][0], y, p[i + 1][1], 1, 1], [p[i][0], y, p[i][1], 1, 0]); }, { flat: true });

/* ---------- People who sit still (as in class/index.js) ---------- */

/* Bones are what costs most on a computer without a graphics card. So whoever the pigeon is not near is a still copy of itself, the same
   shape and picture without the bones, and every half second one of the copies is made again, so that somebody always moves a hand. */
const v3 = new THREE.Vector3(), m4 = new THREE.Matrix4();
function copyOf(mesh) {
  const from = mesh.geometry, n = from.attributes.position.count, g = new THREE.BufferGeometry();
  g.setIndex(from.index);
  if (from.attributes.uv) g.setAttribute('uv', from.attributes.uv);
  for (const name of ['position', 'normal']) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const still = new THREE.Mesh(g, mesh.material);
  still.matrixAutoUpdate = false;
  return still;
}
function pressed(mesh, still) {
  const { position, normal, skinIndex } = mesh.geometry.attributes, { position: P, normal: Q } = still.geometry.attributes, bones = mesh.skeleton.boneMatrices;
  for (let i = 0; i < position.count; i++) {
    mesh.getVertexPosition(i, v3); P.setXYZ(i, v3.x, v3.y, v3.z);
    v3.fromBufferAttribute(normal, i).transformDirection(m4.fromArray(bones, skinIndex.getX(i) * 16)).transformDirection(mesh.bindMatrixInverse); Q.setXYZ(i, v3.x, v3.y, v3.z);
  }
  P.needsUpdate = Q.needsUpdate = true;
  still.geometry.computeBoundingSphere();
  still.matrix.copy(mesh.matrixWorld); still.matrixWorldNeedsUpdate = true;
}
/* What a hand would hold in class. Here both hands are on the sheet. */
const HELD = ['frappe', 'phone', 'papers', 'clipboard', 'tupper', 'bag'], RAD = Math.PI / 180;
const DOWN = [0, -.62];

export function createRoom(game = {}) {
  const scene = new THREE.Scene(), b = batch(bake), { mat, glow, at } = createLook();
  scene.background = new THREE.Color(C.back);
  lights(scene);
  const add = (s, o) => b.add(s, mat, o), dim = { lit: false };

  /* ---------- What stands still ---------- */

  /** Pictures side by side on a level: x0 to x1, z0 to z1 at height y. Each covers sx × sz metres, north at its top. */
  const level = (x0, x1, z0, z1, y, pic, sx = 2, sz = 2) => {
    for (let x = x0; x < x1 - .01; x += sx) for (let z = z0; z < z1 - .01; z += sz) {
      const xb = Math.min(x + sx, x1), zb = Math.min(z + sz, z1);
      add(card([x, y, zb], [xb, y, zb], [xb, y, z], [x, y, z], part(pic, 0, 0, (xb - x) / sx, (zb - z) / sz)));
    }
  };
  /** A wall from a to b, left to right as one faces it, from y0 up to y1. The picture covers wide × high metres and is turned over
      every other time. lift: so far in front of the wall. */
  const wall = (ax, az, bx, bz, y0 = 0, y1 = H, { pic = at.wall, high = 2.8, wide = 2, lift = 0, from = 0, tint } = {}) => {
    const len = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(len / wide)), ox = -(bz - az) / len * lift, oz = (bx - ax) / len * lift, k = Math.min(1, len / wide);
    for (let i = 0; i < n; i++) for (let y = from; y < y1 - .01; y += high) {
      if (y + high <= y0) continue;
      const p = i / n, q = (i + 1) / n, ya = Math.max(y, y0), yb = Math.min(y + high, y1), [u0, v0, u1, v1] = part(pic, 0, 1 - (yb - y) / high, n > 1 ? 1 : k, 1 - (ya - y) / high);
      const P = [ax + (bx - ax) * p + ox, az + (bz - az) * p + oz], Q = [ax + (bx - ax) * q + ox, az + (bz - az) * q + oz];
      add(card([P[0], ya, P[1]], [Q[0], ya, Q[1]], [Q[0], yb, Q[1]], [P[0], yb, P[1]], i % 2 ? [u1, v0, u0, v1] : [u0, v0, u1, v1]), tint && { tint });
    }
  };
  const skirt = (ax, az, bx, bz, y) => wall(ax, az, bx, bz, y, y + 1.25, { pic: at.dado, high: 1.25, lift: .012, from: y });

  /* the floor at the front, the five steps of the rows, the landing, and their fronts */
  level(-W, W, N, FRONT, 0, at.floor);
  for (let i = 0; i <= ROWS; i++) {
    const z0 = edge(i), z1 = i < ROWS ? edge(i + 1) : S, y = i * RISE;
    if (i) { level(-W, W, z0, z1, y, at.planks, 2, PITCH); wall(W, z0, -W, z0, y - RISE, y, { pic: at.riser, high: RISE, from: y - RISE }); }
    else level(-W, W, z0, z1, 0, at.planks, 2, PITCH);
  }
  /* stairs: where the rows end, and along both walls */
  const flights = [];
  for (const [xa, xb] of RUNS) for (let i = 1; i <= ROWS; i++) for (const k of [1, 2]) {
    const z1 = edge(i) - (2 - k) * TREAD, y0 = (i - 1) * RISE;
    add(crate(xa, xb, y0, y0 + k * UP, z1 - TREAD, z1, { Y: at.tread, z: part(at.riser, 0, 0, .6, 1), ...xa > -W && { x: part(at.riser, 0, 0, .2, 1) }, ...xb < W && { X: part(at.riser, 0, 0, .2, 1) } }));
    flights.push(box(xa, xb, z1 - TREAD, z1, y0 - 1, y0 + k * UP, { tag: 'stair', surface: 'wood', cam: false }));
  }

  /* walls, with the two doors left open, the paint to shoulder height that climbs with the stairs, and the ceiling */
  wall(-W, N, W, N); wall(W, N, W, S); wall(W, S, HIGH.x1, S, LAND); wall(HIGH.x0, S, -W, S, LAND); wall(HIGH.x1, S, HIGH.x0, S, LAND + HIGH.h, H);
  wall(-W, S, -W, LOW.z1); wall(-W, LOW.z0, -W, N); wall(-W, LOW.z1, -W, LOW.z0, LOW.h, H);
  skirt(-W, N, W, N, 0);
  const climb = [[N, FRONT, 0]];
  for (let i = 0; i < ROWS; i++) { const next = edge(i + 1), y = i * RISE; climb.push([edge(i), next - 2 * TREAD, y], [next - 2 * TREAD, next - TREAD, y + UP], [next - TREAD, next, y + 2 * UP]); }
  climb.push([TOP, S, LAND]);
  for (const [za, zb, y] of climb) {
    skirt(W, za, W, zb, y);
    if (y) skirt(-W, zb, -W, za, y); else {
      if (zb > LOW.z1 + .75) skirt(-W, zb, -W, Math.max(za, LOW.z1 + .75), 0);
      if (za < LOW.z0 - .75) skirt(-W, Math.min(zb, LOW.z0 - .75), -W, za, 0);
    }
  }
  skirt(W, S, HIGH.x1 + .85, S, LAND);
  for (let i = 0; i < 8; i++) for (let k = 0; k < 7; k++) {
    const sx = 2 * W / 8, sz = (S - N) / 7, x = -W + i * sx, z = N + k * sz;
    add(card([x, H, z], [x + sx, H, z], [x + sx, H, z + sz], [x, H, z + sz], at.ceil), { tint: '#d6cfe0' });
  }

  /* the high windows of the west wall, a sill under each */
  for (const { z0, z1, y0, y1 } of PANES) {
    add(crate(-W, -W + .07, y0, y1, z0, z1, { X: at.window, all: at.dark }), { ...dim, line: true });
    add(crate(-W, -W + .2, y0 - .1, y0 - .04, z0 - .1, z1 + .1, at.plain), { line: true });
  }

  /* the lower door, in the west wall: the thickness of the wall, the arcade behind it far too bright, its green frame, and both leaves
     folded back against the wall */
  {
    const { z0, z1, h } = LOW, x = -W - DEEP, post = (za, zb, ya, yb) => add(crate(-W, -W + .06, ya, yb, za, zb, at.frame), { line: true });
    add(card([x, 0, z1], [x, 0, z0], [x, h, z0], [x, h, z1], at.arcade), dim);
    add(card([x, 0, z0], [-W, 0, z0], [-W, h, z0], [x, h, z0], at.plain), { tint: '#ffe6c0' }); add(card([-W, 0, z1], [x, 0, z1], [x, h, z1], [-W, h, z1], at.plain), { tint: '#c9a890' });
    add(card([x, h, z0], [-W, h, z0], [-W, h, z1], [x, h, z1], at.plain), { tint: '#a8907a' }); add(card([x, 0, z1], [-W, 0, z1], [-W, 0, z0], [x, 0, z0], at.floor), { ...dim, tint: '#ffe0b0' });
    post(z0 - .08, z0, 0, h + .08); post(z1, z1 + .08, 0, h + .08); post(z0, z1, h, h + .08);
    for (const [za, zb] of [[z0 - .83, z0 - .08], [z1 + .08, z1 + .83]]) add(crate(-W + .02, -W + .07, .02, h, za, zb, { X: at.door, all: at.dark }), { line: true });
  }
  /* the upper door, in the south wall behind the top of the west stairs: the yard behind it, and both leaves folded back */
  {
    const { x0, x1, h } = HIGH, y = LAND, B = S, z = B + DEEP, post = (xa, xb, ya, yb) => add(crate(xa, xb, ya, yb, B - .06, B, at.frame), { line: true });
    add(card([x1, y, z], [x0, y, z], [x0, y + h, z], [x1, y + h, z], at.yard), dim);
    add(card([x0, y, z], [x0, y, B], [x0, y + h, B], [x0, y + h, z], at.plain), { tint: '#ffe6c0' }); add(card([x1, y, B], [x1, y, z], [x1, y + h, z], [x1, y + h, B], at.plain), { tint: '#ffe6c0' });
    add(card([x0, y + h, z], [x1, y + h, z], [x1, y + h, B], [x0, y + h, B], at.plain), { tint: '#a8907a' }); add(card([x0, y, z], [x1, y, z], [x1, y, B], [x0, y, B], at.planks), { ...dim, tint: '#ffe0b0' });
    post(x0 - .08, x0, y, y + h + .08); post(x1, x1 + .08, y, y + h + .08); post(x0, x1, y + h, y + h + .08);
    for (const [xa, xb] of [[x0 - .78, x0 - .08], [x1 + .08, x1 + .83]]) add(crate(xa, xb, y + .02, y + h, B - .07, B - .02, { z: at.door, all: at.dark }), { line: true });
  }

  /* the front: the frame of the blackboard with its chalk, and the rim and the face of the clock */
  const N1 = N + .1;
  add(join(
    crate(-BOARD.x - .1, BOARD.x + .1, BOARD.y1, BOARD.y1 + .1, N, N1, at.wood), crate(-BOARD.x - .1, BOARD.x + .1, BOARD.y0 - .1, BOARD.y0, N, N + .2, at.wood),
    crate(-BOARD.x - .1, -BOARD.x, BOARD.y0, BOARD.y1, N, N1, at.wood), crate(BOARD.x, BOARD.x + .1, BOARD.y0, BOARD.y1, N, N1, at.wood)
  ), { line: true });
  for (const [x, w] of [[-3.1, .5], [.8, .5], [3.6, .5]]) add(card([x, BOARD.y0 + .006, N + .19], [x + w, BOARD.y0 + .006, N + .19], [x + w, BOARD.y0 + .006, N + .04], [x, BOARD.y0 + .006, N + .04], at.chalk));
  add(wear(loft([[-.03, CLOCK.r], [.03, CLOCK.r]], 12), at.dark), { at: pose(CLOCK.x, CLOCK.y, N + .035, 0, 1, Math.PI / 2), line: true });
  add(round(CLOCK.r - .03, at.clock), { ...dim, tint: '#c4bdd2', at: pose(CLOCK.x, CLOCK.y, N + .072) });

  /* the invigilator's table: she sits behind it and looks at the rows. Its board at the front hides her legs. Her chair */
  {
    const { x0, x1, z0, z1, h } = TABLE, c = CHAIR;
    add(crate(x0, x1, h - .05, h, z0, z1, { all: at.wood, Y: part(at.top, 0, 0, 1, 1) }), { line: true });
    add(crate(x0 + .12, x1 - .12, .12, h - .05, z1 - .1, z1 - .06, at.panel), { line: true });
    for (const x of [x0 + .06, x1 - .12]) add(crate(x, x + .06, 0, h - .05, z0 + .06, z1 - .06, at.panel), { line: true });
    add(join(crate(c.x - .23, c.x + .23, c.h - .04, c.h, c.z - .23, c.z + .22, at.wood), crate(c.x - .23, c.x + .23, c.h + .2, c.h + .5, c.z - .24, c.z - .2, at.wood)), { line: true });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(crate(c.x + sx * .2 - .02, c.x + sx * .2 + .02, 0, sz < 0 ? c.h + .48 : c.h - .04, c.z + sz * .2 - .02, c.z + sz * .2 + .02, at.panel));
    /* three stacks of old sheets, each under its band */
    for (const x of STACK.x) {
      add(crate(x - STACK.w / 2, x + STACK.w / 2, h, h + STACK.h, STACK.z - STACK.d / 2, STACK.z + STACK.d / 2, { all: at.edges, Y: at.sheet }), { line: true });
      add(crate(x - STACK.w / 2 - .006, x + STACK.w / 2 + .006, h, h + STACK.h + .006, STACK.z - .13, STACK.z + .13, { all: at.band, y: null }));
    }
  }

  /* the rows: a top to write on with a board under its front, a plank to sit on and one for the back, and what holds them up.
     Each bench is built a seat at a time, so that no picture is pulled long */
  const rim = part(at.wood, 0, 0, 1, .2), turn = ([u0, v0, u1, v1]) => [u1, v0, u0, v1];
  for (let i = 0; i < ROWS; i++) BLOCKS.forEach(([x0, x1], n) => {
    const y = i * RISE, r = rowZ(i), d0 = r + DESK.z0, d1 = r + DESK.z1, top = y + DESK.h, bits = [];
    for (let k = 0; k < 3; k++) {
      const xa = x0 + (x1 - x0) * k / 3, xb = x0 + (x1 - x0) * (k + 1) / 3, a = k ? xa : xa + .05, c = k < 2 ? xb : xb - .05;
      bits.push(crate(xa, xb, top - .045, top, d0, d1, { Y: (i + n + k) % 2 ? turn(at.top) : at.top, y: at.panel, z: rim, Z: rim, ...!k && { x: rim }, ...k === 2 && { X: rim } }),
        crate(a, c, y + .04, top - .045, d0 + .03, d0 + .07, { z: at.panel, Z: at.panel }),
        crate(a, c, y + SEAT.h - .045, y + SEAT.h, r + SEAT.z0, r + SEAT.z1, { Y: at.wood, z: rim }),
        crate(a, c, y + .5, y + SEAT.top, r + SEAT.z1, r + SEAT.back, { Z: at.panel, z: at.panel, Y: rim }));
    }
    for (const x of [x0, x1 - .05]) bits.push(crate(x, x + .05, y, top - .045, d0, d1, { x: at.panel, X: at.panel, Z: at.panel, z: at.panel }),
      crate(x, x + .05, y, y + SEAT.top, r + SEAT.z0 + .04, r + SEAT.back, { x: at.panel, X: at.panel, Z: at.panel, z: at.panel, Y: rim }));
    add(join(...bits), { line: true });
    for (const k of [1, 2]) { const x = x0 + (x1 - x0) * k / 3; add(crate(x - .025, x + .025, y, y + SEAT.h - .045, r + SEAT.z0 + .06, r + SEAT.z1, { x: at.panel, X: at.panel, z: at.panel })); }
  });
  /* a rail along the landing, over each bench of the last row */
  for (const [x0, x1] of BLOCKS) {
    add(crate(x0, x1, LAND + .96, LAND + 1.03, TOP - .01, TOP + .06, part(at.wood, 0, 0, 1, .2)), { line: true });
    for (let k = 0; k <= 3; k++) { const x = x0 + .03 + (x1 - x0 - .06) * k / 3; add(crate(x - .03, x + .03, LAND, LAND + .96, TOP, TOP + .05, { all: at.panel, Y: null, y: null })); }
  }

  /* light that comes in: on the floor, on the tops and the planks of the rows, on the table, and hanging in the dust */
  const lit = (x0, x1, z0, z1, y, tint) => {
    for (const p of PANES) for (const k of [0, 1]) {
      const z = p.z0 + (p.z1 - p.z0) * (.03 + .5 * k), q = clip(landing({ ...p, y0: p.y0 + .06, y1: p.y1 - .06, z0: z, z1: z + (p.z1 - p.z0) * .44 }, y), x0, x1, z0, z1);
      if (q.length) b.add(lying(q, y), glow, { lit: false, tint });
    }
  };
  lit(-W, W, N, FRONT, .012, '#5e3a18'); lit(TABLE.x0, TABLE.x1, TABLE.z0, TABLE.z1, TABLE.h + .008, '#6a4420');
  for (let i = 0; i < ROWS; i++) {
    const y = i * RISE, r = rowZ(i);
    lit(-W, W, r + SEAT.back, edge(i + 1), y + .012, '#4e2d12');
    for (const [x0, x1] of BLOCKS) { lit(x0, x1, r + DESK.z0, r + DESK.z1, y + DESK.h + .008, '#74491f'); lit(x0 + .05, x1 - .05, r + SEAT.z0, r + SEAT.z1, y + SEAT.h + .008, '#5e3a18'); }
  }
  for (const p of PANES) {
    const zm = (p.z0 + p.z1) / 2, y = floorAt(-6, zm - 1.6) + .4, q = landing(p, y);
    b.add(card([-W + .08, p.y0, p.z0], [q[0][0], y, q[0][1]], [q[3][0], y, q[3][1]], [-W + .08, p.y1, p.z0], [0, 0, 1, 1], true), glow, { lit: false, tint: '#140b03' });
    b.add(card([-W + .08, p.y0, p.z1], [q[1][0], y, q[1][1]], [q[2][0], y, q[2][1]], [-W + .08, p.y1, p.z1], [0, 0, 1, 1], true), glow, { lit: false, tint: '#140b03' });
  }
  scene.add(b.build());

  /* ---------- What is solid ---------- */

  const hard = (x0, x1, z0, z1, y0, y1, tag, more) => box(x0, x1, z0, z1, y0, y1, { tag, ...more });
  /* The backs of the doorways are beyond the travel trigger. Keep a last stop while the next room loads. */
  const solids = [
    hard(-W - 2, W + 2, N - 2, N, 0, H, 'wall'), hard(W, W + 2, N, S, 0, H, 'wall'), hard(-W, W, N, S, H, H + 1, 'wall'),
    hard(-W - 2, -W, N, LOW.z0, 0, H, 'wall'), hard(-W - 2, -W, LOW.z1, S, 0, H, 'wall'), hard(-W - 2, -W, LOW.z0, LOW.z1, LOW.h, H, 'wall'), hard(-W - 3, -W - 1.2, LOW.z0, LOW.z1, 0, H, 'wall', { air: true }),
    hard(-W - 2, HIGH.x0, S, S + 2, 0, H, 'wall'), hard(HIGH.x1, W + 2, S, S + 2, 0, H, 'wall'), hard(HIGH.x0, HIGH.x1, S, S + 2, LAND + HIGH.h, H, 'wall'),
    hard(HIGH.x0, HIGH.x1, S + 1.2, S + 3, 0, H, 'wall', { air: true }), hard(HIGH.x0, HIGH.x1, S, S + 1.2, -1, LAND, 'landing', { surface: 'wood' }),
    /* The camera stays in the hall: in a doorway its picture would have the frame of the door all round it. */
    hard(HIGH.x0, HIGH.x1, S, S + 1.2, LAND, LAND + HIGH.h, 'doorway', { veil: true }), hard(-W - 1.2, -W, LOW.z0, LOW.z1, 0, LOW.h, 'doorway', { veil: true }),
    /* And whoever stands in the doorway himself and turns round: his lens goes no further than the doorway is drawn. Behind that there is nothing. */
    hard(HIGH.x0, HIGH.x1, S + DEEP, S + 1.2, LAND, LAND + HIGH.h, 'doorway', { veil: true }), hard(-W - 1.2, -W - DEEP, LOW.z0, LOW.z1, 0, LOW.h, 'doorway', { veil: true }),
    ...Array.from({ length: ROWS }, (_, k) => hard(-W, W, edge(k + 1), k + 1 < ROWS ? edge(k + 2) : S, -1, (k + 1) * RISE, k + 1 < ROWS ? 'row' : 'landing', { surface: 'wood' })),
    ...flights,
    hard(-BOARD.x - .1, BOARD.x + .1, N, N + .2, BOARD.y0 - .1, BOARD.y1 + .1, 'board', { cam: false }),
    hard(TABLE.x0, TABLE.x1, TABLE.z0, TABLE.z1, 0, TABLE.h, 'table', { cam: false }),
    ...BLOCKS.flatMap(([x0, x1]) => [hard(x0, x1, TOP, TOP + .06, LAND, LAND + 1.03, 'rail', { cam: false })]),
    ...Array.from({ length: ROWS }, (_, i) => BLOCKS.flatMap(([x0, x1]) => {
      const y = i * RISE, r = rowZ(i);
      return [hard(x0, x1, r + DESK.z0, r + DESK.z1, y, y + DESK.h, 'desk', { cam: false }), hard(x0, x1, r + SEAT.z0, r + SEAT.back, y, y + SEAT.h, 'bench', { cam: false }), hard(x0, x1, r + SEAT.z1, r + SEAT.back, y, y + SEAT.top, 'bench', { cam: false })];
    })).flat()
  ];
  const world = { solids, surface: (floor, x, z) => z >= FRONT ? 'wood' : 'tile' };
  const lightAt = (x, z) => { const y = floorAt(x, z) + 1; return PANES.some(p => inside(landing(p, y), x, z)) ? 1 : .2; };

  /* ---------- Where things are ---------- */

  const points = {
    table: { x: 0, y: TABLE.h, z: (TABLE.z0 + TABLE.z1) / 2 }, front: { x: 0, y: 0, z: TABLE.z1 + 1.1, yaw: Math.PI },
    proctor: { x: CHAIR.x, y: 0, z: CHAIR.z, yaw: 0, seat: CHAIR.h },
    stacks: STACK.x.map(x => ({ x, y: TABLE.h + STACK.h, z: STACK.z })), tray: { x: 1.2, y: TABLE.h, z: -6.36 },
    book: { x: -1.25, y: TABLE.h, z: -6.66 }, pencil: { x: .42, y: TABLE.h, z: -6.74 },
    board: { x: 0, y: (BOARD.y0 + BOARD.y1) / 2, z: N }, clock: { x: CLOCK.x, y: CLOCK.y, z: N },
    landing: { x: -9.45, y: LAND, z: 9.1 }
  };
  const doors = {
    up: { x: (HIGH.x0 + HIGH.x1) / 2, z: S + STEP + .5, w: HIGH.x1 - HIGH.x0, d: 1, y: LAND, top: { x: (HIGH.x0 + HIGH.x1) / 2, y: LAND + HIGH.h + .2, z: S } },
    down: { x: -W - STEP - .5, z: (LOW.z0 + LOW.z1) / 2, w: 1, d: LOW.z1 - LOW.z0, y: 0, top: { x: -W, y: LOW.h + .2, z: (LOW.z0 + LOW.z1) / 2 } }
  };
  const out = who => who.z > S + STEP && who.x > HIGH.x0 && who.x < HIGH.x1 ? 'up' : who.x < -W - STEP && who.z > LOW.z0 && who.z < LOW.z1 ? 'down' : null;
  /* From above: at the top of the west stairs, looking down them and across to the blackboard. From below: well inside, and the table ahead. */
  const spawn = door => door === 'down' ? { x: -6.6, y: 0, z: -6, yaw: Math.PI / 2, pitch: .12 } : { x: -9.45, y: LAND, z: 9.1, yaw: Math.PI - .2, look: Math.PI - .36, pitch: .3 };

  /* ---------- What is written on things ---------- */

  const high = BOARD.y1 - BOARD.y0, plain = t => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const chalk = game.writing?.({ at: { x: 0, y: (BOARD.y0 + BOARD.y1) / 2, z: N + .05 }, w: BOARD.x * 2, h: high, ground: slate(BOARD.x * 2, high), ink: C.chalk, worn: .2 });
  /** The first line is the large one. They stand in the middle of the board, one under the other. */
  function board(lines) {
    const list = [lines ?? []].flat().filter(Boolean), sizes = list.map((_, i) => i ? .68 : list.length > 1 ? .84 : 1), all = sizes.reduce((a, v) => a + v * 1.1, 0);
    let y = (high - all) / 2;
    chalk?.draw(pen => { let at = y; list.forEach((t, i) => { pen.text(t, BOARD.x, at + sizes[i] * .55, { size: sizes[i], wide: BOARD.x * 2 - 1 }); at += sizes[i] * 1.1; }); });
    return room;
  }
  for (const [x, y, z, face] of [[(HIGH.x0 + HIGH.x1) / 2, LAND + HIGH.h + .34, S - .03, Math.PI], [-W + .03, LOW.h + .34, (LOW.z0 + LOW.z1) / 2, Math.PI / 2]])
    game.writing?.({ at: { x, y, z }, face, w: .9, h: .28, ground: '#1f8a4c', ink: '#f2fff4', text: 'ΕΞΟΔΟΣ' });
  /* the number of every seat, painted on the back of its backrest: one reads it from the way behind the row */
  for (let i = 0; i < ROWS; i++) BLOCKS.forEach(([x0, x1], n) => game.writing?.({ at: { x: (x0 + x1) / 2, y: i * RISE + .7, z: rowZ(i) + SEAT.back }, face: 0, w: x1 - x0, h: .36, ink: '#f1e3bf', worn: .25, lift: .006,
    draw(pen) { for (let k = 0; k < 3; k++) { const s = SEATS[i * 9 + n * 3 + k]; pen.text(String(s.n), s.x - x0, .18, { size: .3 }); } } }));
  const bands = STACK.x.map(x => game.writing?.({ at: { x, y: TABLE.h + STACK.h + .006, z: STACK.z }, face: 'up', w: STACK.w + .012, h: .26, ground: C.band, ink: C.ink, lift: .002 }));
  let named = '';
  function ribbons(names = []) {
    if (names.join() === named) return room;
    named = names.join();
    bands.forEach((band, i) => { const [month = '', year = ''] = plain(names[i]).split(' '); band?.draw(pen => { pen.text(month, .256, .085, { size: .12, wide: .46 }); pen.text(year, .256, .19, { size: .1, wide: .46 }); }); });
    return room;
  }

  /* ---------- What moves ---------- */

  /* the hands of the clock: hours, minutes, and a thin red one for the seconds */
  const hands = [[.19, .036, C.ink], [.29, .024, C.ink], [.3, .01, C.red]].map(([long, wide, colour], i) => {
    const g = new THREE.PlaneGeometry(wide, long + .05); g.translate(0, long / 2 - .025, 0);
    const hand = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: colour, fog: false }));
    hand.position.set(CLOCK.x, CLOCK.y, N + .08 + i * .008); scene.add(hand);
    return hand;
  });
  function clock(secs = 0) {
    const t = Math.max(0, secs);
    hands[0].rotation.z = -t / 43200 * TAU; hands[1].rotation.z = -t / 3600 * TAU; hands[2].rotation.z = -Math.floor(t) / 60 * TAU;
    return room;
  }

  /** Something small that is there or not, built where it lies. */
  const thing = (shapes, o) => { const t = batch(bake); for (const sh of shapes) t.add(sh, mat, o); const g = t.build(); scene.add(g); return g; };
  const B = points.book, Q = points.pencil;
  const things = {
    book: thing([crate(-.11, .11, 0, .04, -.15, .15, { Y: at.manual, all: part(at.page, 0, 0, .3, 1), x: part(at.manual, 0, 0, .15, 1) })], { at: pose(B.x, B.y, B.z, .3), line: true, tint: '#ffe9d8' }),
    pencil: thing([crate(-.09, .09, 0, .016, -.008, .008, { all: at.pencil })], { at: pose(Q.x, Q.y, Q.z, -.5), tint: '#ffe9d8' })
  };
  /* the sheet that is being written: one for all the places it can lie on, moved there */
  const page = thing([card([-.15, 0, .21], [.15, 0, .21], [.15, 0, -.21], [-.15, 0, -.21], at.sheet)], { lit: false, tint: '#cfc6d6' });
  page.visible = false;
  function sheet(where) {
    const seat = typeof where === 'number' ? SEATS[where - 1] : null, to = where === 'table' ? { x: points.tray.x, y: points.tray.y + .006, z: points.tray.z, turn: .12 } : seat && { x: seat.x, y: seat.floor + DESK.h + .006, z: rowZ(seat.row) + (DESK.z0 + DESK.z1) / 2, turn: -.06 };
    page.visible = !!to;
    if (to) { page.position.set(to.x, to.y, to.z); page.rotation.y = to.turn; page.updateMatrix(); }
    return room;
  }

  /* ---------- Who sits there ---------- */

  const made = new Map(), sitting = [];
  let key = null, desks = null, block = [], knocking = 0, tick = -1, pigeon = { x: 0, y: 0, z: 0 };
  /** Somebody of class/seats.js as a body of src/people, or null if it cannot be made. */
  function body(who) {
    if (made.has(who.id)) return made.get(who.id);
    let one = null;
    try {
      const extras = [who.look?.extras ?? []].flat().filter(e => !HELD.includes(e)), p = who.cast ? dressed(who.cast, who.look) : person({ ...who.look, extras });
      one = { id: who.id, name: who.name, voice: who.voice ?? 'office', p, extra: { seat: SEAT.h, look: DOWN }, stills: [copyOf(p.body), copyOf(p.line)], live: null, shown: -1, phase: made.size * .37, nod: 0, turn: 0, head: p.eye - (p.joints.hips?.position.y ?? p.tall * .4) + SEAT.h + .08 };
    } catch (e) { console.error(`${who.id} cannot sit in the hall:`, e); }
    made.set(who.id, one);
    return one;
  }
  /** One hand on the top of the desk, whatever the size of its owner: the shoulder and the elbow are worked out from where the wrist has to be.
      lift: so far above the wood. out, turn: degrees the arm goes sideways, and the forearm in over the sheet. */
  function reach(s, side, sign, lift, out, turn) {
    const M = s.p.measures, j = s.p.joints, lean = j.chest.rotation.x, ys = j.hips.position.y + M.armY * Math.cos(lean), zs = M.armY * Math.sin(lean), all = M.ua + M.fa;
    const dy = ys - (DESK.h + .07 + lift), f = Math.max(.34, Math.min(.62, zs + Math.sqrt(Math.max(0, (.8 * all) ** 2 - dy * dy)))) - zs, d = Math.max(.02, Math.min(all - .005, Math.hypot(f, dy)));
    const cos = v => Math.acos(Math.max(-1, Math.min(1, v))), bend = Math.PI - cos((M.ua ** 2 + M.fa ** 2 - d * d) / (2 * M.ua * M.fa)), up = Math.atan2(f, dy) - cos((M.ua ** 2 + d * d - M.fa ** 2) / (2 * M.ua * d)) + lean;
    j['arm' + side].rotation.set(-up, 0, sign * out * RAD); j['fore' + side].rotation.set(-bend, -sign * turn * RAD, 0);
  }
  /** The pose of the moment: bent over the sheet with a hand that writes. Or the head up to whoever spoke, and a nod. Or knuckles on the wood. */
  function strike(s, time) {
    const t = time + s.phase * 5, j = s.p.joints, up = s.nod > 0, rap = knocking > 0;
    s.extra.look = up ? [s.turn, .12] : rap ? [0, .05] : DOWN;
    s.p.strike('sit', time, s.extra);
    j.chest.rotation.x += up || rap ? .12 : .3;
    if (up) j.head.rotation.x += s.nod < 1.1 && s.nod > .3 ? .22 * Math.max(0, Math.sin((1.1 - s.nod) * Math.PI * 2.5)) : 0;
    const write = Math.sin(t * 9) * (Math.sin(t * .7) > -.3 ? 1 : 0), hit = rap ? Math.abs(Math.sin(time * Math.PI * 3.3 + s.phase)) : 0;
    reach(s, 'L', 1, 0, 10, 28); reach(s, 'R', -1, rap ? .16 * hit : .01 + .008 * write, 8, rap ? 12 : 32 + 5 * write);
  }
  const press = s => { s.p.root.updateMatrixWorld(true); s.p.body.skeleton.update(); pressed(s.p.body, s.stills[0]); pressed(s.p.line, s.stills[1]); };
  /** live: with its bones, moving. Otherwise the still copy of how it sits at this moment. */
  function wake(s, live) {
    if (s.live === live) return;
    s.live = live; s.shown = -1;
    if (live) { scene.remove(...s.stills); scene.add(s.p.root); } else { press(s); scene.remove(s.p.root); scene.add(...s.stills); }
  }

  function fill({ saved = [], count = 0 } = {}) {
    const { here } = present({ saved, count }), now = here.map(s => s.id).join();
    if (now === key) return room;
    key = now;
    for (const s of sitting) { scene.remove(s.p.root, ...s.stills); s.live = null; }
    for (const s of block) solids.splice(solids.indexOf(s), 1);
    if (desks) { scene.remove(desks); desks.traverse(o => o.geometry?.dispose()); desks = null; }
    block = []; sitting.length = 0;
    const fb = batch(bake);
    for (const who of here) {
      const seat = SEATS[PLACES[CLASS.indexOf(who)] - 1], s = seat && body(who);
      if (!s) continue;
      Object.assign(s, { n: seat.n, x: seat.x, y: seat.floor, z: seat.z, nod: 0 });
      s.p.root.position.set(seat.x, seat.floor, seat.z); s.p.root.rotation.y = Math.PI;
      for (let i = 0; i < 4; i++) strike(s, i / POSES);
      sitting.push(s); wake(s, false);
      /* its sheet, a little askew, and nobody stands on it or reads the board through it */
      fb.add(card([-.15, 0, .21], [.15, 0, .21], [.15, 0, -.21], [-.15, 0, -.21], at.sheet), mat, { at: pose(seat.x - .04, seat.floor + DESK.h + .006, rowZ(seat.row) + (DESK.z0 + DESK.z1) / 2, .1 - .2 * (seat.n % 3) / 2), tint: '#f4eee6' });
      block.push(box(seat.x - .22, seat.x + .22, seat.z - .2, seat.z + .2, seat.y, seat.floor + 1.6, { tag: 'classmate', cam: false, hides: true }), box(seat.x - .2, seat.x + .2, seat.z - .3, seat.z + .2, seat.floor + .5, seat.floor + 1.4, { tag: 'classmate', veil: true }));
    }
    if (sitting.length) { desks = fb.build(); scene.add(desks); }
    solids.push(...block); world.grid = null;
    return room;
  }
  const taken = () => new Set(sitting.map(s => s.n));
  const free = () => { const t = taken(); return SEATS.filter(s => !t.has(s.n)); };
  const nearest = (x, z, y = floorAt(x, z)) => free().reduce((a, c) => { const d = Math.hypot(c.x - x, c.z - z, (c.floor - y) * 2); return d < a.d ? { d, seat: c } : a; }, { d: Infinity, seat: null }).seat;

  function update(dt, time, who) {
    pigeon = who;
    if (knocking > 0) knocking -= dt;
    for (const s of sitting) {
      if (s.nod > 0) s.nod -= dt;
      const d = (who.x - s.x) ** 2 + (who.z - s.z) ** 2 + ((who.y ?? 0) - s.y) ** 2;
      wake(s, s.nod > 0 || knocking > 0 || d < NEAR[s.live ? 1 : 0]);
      const p = Math.floor(time * POSES + s.phase);
      if (s.live && p !== s.shown) { s.shown = p; strike(s, time); }
    }
    const p = Math.floor(time * POSES);
    if (p === tick) return;
    tick = p;
    if (p % 8 === 0 && sitting.length) { const s = sitting[(p / 8) % sitting.length]; if (!s.live) { strike(s, time); press(s); } }
  }

  const room = {
    scene, world, lightAt, floorAt, points, doors, out, spawn, seats: SEATS, free, nearest, update,
    board, clock, ribbons, sheet, fill,
    book(there) { things.book.visible = !!there; return room; },
    pencil(there) { things.pencil.visible = !!there; return room; },
    get sitters() { return sitting.map(s => ({ id: s.id, name: s.name, voice: s.voice, n: s.n, x: s.x, y: s.y, z: s.z, head: s.y + s.head })); },
    /** It looks up at the pigeon, nods, and bends over its sheet again. */
    nod(id) {
      const s = sitting.find(s => s.id === id);
      if (s) { s.nod = 1.6; s.turn = Math.max(-1.4, Math.min(1.4, Math.atan2(s.x - pigeon.x, s.z - pigeon.z))); }
      return room;
    },
    knock(secs = 2.4) { knocking = secs; return room; }
  };
  return room;
}
