/* The land of the Κάμπος (docs/places/plain.md, 2 and 3): wheat to the horizon, the dirt road from the bridge to the station, the one railway that
   runs west into the sun, the yard behind the platform, the stopped train, three mills, the switch with its hut, the silo with its dovecote, the stop.
   Ground, what is solid, what is in the shade, and everything that stands there except the rails and automata on the ground (land/rails.js,
   land/floor.js) and the people. How it looks: look.js. The things themselves: props.js. x east, z south, y up, the ground at y 1, the line at z 4.
   What is far (the village behind, the bay, the Mountain, the Plateau, the Tower before the sun) stands at its true place: land/country.js.

     const room = createRoom(game)
       room.scene  room.world { solids, surface, floor }  room.lightAt(x, z)  room.update(dt, time, who)
       room.spawn  { x, y, z, yaw, look, pitch }   on the bridge, just past its middle, looking north-west: the Tower before the sun on the left,
                                                   the Mountain, the silo, the mills and the train, and on the right the road up to the station
       room.exit   { x, z, w, d }                  the bridge from its middle to its southern end: the coast's (it is whole in both). All of it, for whoever is there before the coast is

   WHERE THINGS ARE   room.points, each { x, y, z, yaw }: yaw is where somebody who stands there looks. y: the ground, or the thing itself
       telescope  clock  millDoor                     at the bridge · under the clock of the station · the paper on the door of the first mill
       grannyDoor grannyYard grannySignal grannyBoard grannySwitch grannyBack grannySilo grannyCrate grannyTrain      where she stands in each moment
       lenaYard lenaSignal lenaBoard   marina marinaBack   tasos tasosCrate
       desk boardLever                                the west end of the fifth line: where one stands to write, looking east along it
       signalLever switchLever  crate blackboard dovecote
       train                                          the open coach when the train is at the stop: one gets in there
       bookExpressions bookGuessing bookClosure bookPumping     the bench of the platform, the sill of the hut, a seat of the open coach (it moves
                                                      with the train), the foot of the dovecote
       lanterns [14]                                  platform 2, road 4, path to the silo 4, path to the stop 4 (LAMPS of play.js). Beside each, away
                                                      from the road, the wheat is cut for a small machine: room.pads[i] { x, z, w, d }
       trainFar siloFar mills tower mountain village lighthouse   to look at from the telescope
     room.boards   { one two three four five signal }: where createRails() writes its expression, { at, face, w, h, size, ground, ink }. Those of the
                   first four lines stand 5 to 13 m beyond the end of each and look west, at whoever walks the line towards them: one reads them
                   all the way, and from the platform too. That of the fifth stands north of its line and looks south, beside the notice board:
                   whoever writes at the desk has both before him, and the rails he lays between
     room.floors   { mountain silo2 back silo }: { x0, x1, z0, z1 } of the threshing floor that is swept for each automaton
     room.sign(id, lines)   'board': what Lena wants, on the notice board at the fifth line · 'crate': what is written on the closed box. []: nothing

   BY THEMSELVES   the wheat sways. On the platform sacks wait for the train, and when it runs again (game.shared.lit.train) they are gone and
                blocks of the Mountain stand there instead. Three milestones (bridge, station, stop) say how far everything is, in true metres.

   WHAT MOVES   each call starts a movement that update() finishes. Nothing here plays a sound or remembers anything.
       room.signal(green)            the signal at the west end of the platform: its arm goes up and its lamp turns green
       room.lever('signal' | 'board' | 'switch')     the lever goes down and comes back up
       room.wire('signal', on)       the cable from the socket of the signal up to the pole
       room.junction('mountain' | 'silo')            the blades of the switch and its lamp (green: to the Mountain)
       room.train('stuck' | 'stop' | 'away', k)      k 0 … 1: 'stop' from the middle of the plain to the stop. 'away': somebody rides on it (land/ride.js), none stands here
       room.coaches()                the same train as an Object3D for createRide(): along +z, a bench of the open coach over its middle
       room.mills(on)                the three mills turn                room.lantern(i, on)
       room.flock()                  five pigeons come home to four holes, one after the other: the fifth goes in where one sits already. flock(false): none
       room.sack('in' | 'out')       a sack goes through the door of the silo
       room.crate(word)              the ribbon on the box. '': none          room.book(id, there)   'expressions' 'guessing' 'closure' 'pumping'

   NOT AS docs/places/plain.md HAS IT
       The board of departures is five boards, one for each line of the yard, and not one board over the platform at (40, 6): nobody who walks
       a line could read that, he would be behind it. The desk is at the west end of the fifth line. The signal stands at (25.5, 5.6), beyond the
       end of its rails, and the gravel there goes from the line to z 12, so that the rails of the signal can lie clear of the main line.
       The road beside the line is at z 8 and the lanterns at z 10.3. The poles go along the north side of the line, not between road and wheat, and south of the station.
       The train is engine, coach, open coach with seats, wheat wagon (b, b, a): the book lies in the open one. */
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { box, circle } from '../../../engine/physics.js';
import { block, placed, pose, shape } from '../../../engine/shapes.js';
import { createShade } from '../coast/look.js';
import { POLES as WIRED, createCountry, toRegion } from '../land/country.js';
import { C, bake, createLook, createWheat } from './look.js';
import { WAGON, createProps } from './props.js';

const TAU = Math.PI * 2, G = 1, TOP = G + .8, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
/* ---------- The measures (docs/places/plain.md, 2) ---------- */
export const LINE = 4, ROAD = 8;
const STATION = { x0: 33, x1: 47, z0: 10.2, z1: 14.6, p0: 38.5, p1: 41.5 }, PLATFORM = { x0: 26, x1: 54, z0: 5.9, z1: 10.2, y: G + .2 }, YARD = { x0: 19, x1: 62.5, z0: -32.4, z1: 1.6 };
const LINES = { one: -2, two: -7, three: -11.6, four: -18.6, five: -25.9 }, ENDS = 47, FIFTH = { x: 32, z: -31.6 }, NOTICE = { x: 22.9, z: -31.6 };
const MILLS = [{ x: 8, z: -18, face: .5 }, { x: -12, z: -22, face: -.3 }, { x: -24, z: 24, face: 2.4 }];
const TRAIN = { x: -20, stop: -83 }, HUT = { x: -44, z: 12.6 }, SILO = { x: -80, z: -34, r: 5 }, COTE = { x: -70, z: -46 }, CRATE = { x: -73.6, z: -43.2 }, STOP = { x0: -88, x1: -72, z0: 6.2, z1: 9.8 };
const SIDING = [[-46, 4], [-52, 2.4], [-58, -1.6], [-64, -8], [-70, -16], [-75, -24]], PATH = [[-44, 6.6], [-44, .4], [-50, -3.4], [-57, -9.6], [-63, -17.4], [-66.5, -25.2]];
export const FLOORS = { mountain: { x0: -65.6, x1: -50.4, z0: 10.2, z1: 25.8 }, silo2: { x0: -83.6, x1: -68.4, z0: 10.2, z1: 25.8 }, back: { x0: -65.6, x1: -50.4, z0: 29.2, z1: 44.8 }, silo: { x0: -72.8, x1: -51.2, z0: -41.6, z1: -25.7 } };
const LANTERNS = [[30, 9.5], [50, 9.5], [-2, 10.3], [-14, 10.3], [-26, 10.3], [-38, 10.3], [-45.4, -3.6], [-52.6, -9.2], [-58.8, -16], [-63.6, -23], [-78, -22], [-78, -15], [-78, -8], [-78, -1]];
const PADS = LANTERNS.map(([x, z], i) => i < 2 ? { x, z: 8, w: 5, d: 3.6 } : i < 6 ? { x, z: z + 3.2, w: 6, d: 5 } : i === 9 ? { x: x + 2.8, z: z - .4, w: 5, d: 3 } : i < 10 ? { x: x + 2.6, z: z - 2.2, w: 5, d: 5 } : { x: x + 3.6, z, w: 5.6, d: 5 });
const FAR = 340, EDGE = { west: -99, north: -60, east: 68, south: 60 }, BRIDGE = { x0: 38, x1: 42, z0: 58.6, z1: 70 };

/* ---------- Where no wheat stands ---------- */
const rect = (x0, x1, z0, z1) => (x, z) => x > x0 && x < x1 && z > z0 && z < z1, disc = (cx, cz, r) => (x, z) => Math.hypot(x - cx, z - cz) < r;
const along = (pts, r) => (x, z) => pts.some((p, i) => { if (!i) return false; const [ax, az] = pts[i - 1], dx = p[0] - ax, dz = p[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < r; });
const OPEN = [rect(35.4, 43.1, 56, 61), rect(36.9, 43.1, 14, 61), rect(YARD.x0, YARD.x1, YARD.z0, 15.8), rect(-140, 70, 1.6, 9.8), rect(1, 27, 1.6, 13.9), rect(HUT.x - 3.2, HUT.x + 3.2, 9.8, 15.4),
  rect(-85, -49, 9.8, 27.2), rect(-67, -49, 27, 46.2), along(SIDING, 2.4), along(PATH, 1.7), rect(-88, -49.6, -51, -23.4), rect(-81.6, -78.4, -28, 2), rect(STOP.x0 - 2, STOP.x1 + 2, 6, 11.6),
  ...MILLS.map(m => disc(m.x, m.z, 4.4)), along([[-24, 9.8], [-24, 20]], 1.3), along([[19, -16], [8, -15]], 1.3), along([[5, -17.6], [-8.5, -20.6]], 1.2), ...PADS.map(p => rect(p.x - p.w / 2 - .4, p.x + p.w / 2 + .4, p.z - p.d / 2 - .4, p.z + p.d / 2 + .4)),
  rect(EDGE.west - 2.2, EDGE.west + .2, -64, 62), rect(-102, 72, EDGE.north - 2.2, EDGE.north + .2), rect(EDGE.east - .2, EDGE.east + 2.2, -64, 62), rect(-500, 500, EDGE.south - .8, 200)];
const open = (x, z) => OPEN.some(f => f(x, z));

export function createRoom(game) {
  const scene = new THREE.Scene(), { mat, at } = createLook(), T = createProps(at), solids = [], casts = [], hide = { cam: false };
  /* Sky, sun, the two lamps for whoever walks, and everything that is far: the village behind, the bay, the Mountain, the Plateau, the Tower. */
  const far = createCountry('k25/plain', { scene, lit: () => game.shared?.lit ?? {} });

  /* What stands still is one picture for each part of the plain, so that what is behind one's back is not drawn. */
  const lands = {}, landOf = (x, wide) => wide > 60 ? 'ground' : x > 12 ? 'station' : x > -42 ? 'road' : 'west';
  const b = {
    add(sh, material, { at: m, ...o } = {}) {
      const s = m ? placed(sh, m) : sh; let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
      for (let i = 0; i < s.pos.length; i += 3) { x0 = Math.min(x0, s.pos[i]); x1 = Math.max(x1, s.pos[i]); z0 = Math.min(z0, s.pos[i + 2]); z1 = Math.max(z1, s.pos[i + 2]); }
      (lands[landOf((x0 + x1) / 2, Math.max(x1 - x0, z1 - z0))] ??= batch(bake)).add(s, material, o); return b;
    },
    build() { const g = new THREE.Group(); for (const [name, k] of Object.entries(lands)) { const part = k.build(); part.name = name; g.add(part); } g.matrixAutoUpdate = false; return g; }
  };
  const put = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1) => { const m = pose(x, y, z, turn, size); for (const p of parts) b.add(p.s, mat[p.m], { at: m, tint: p.tint, line: p.line }); };
  /** A thing that moves: a group of its own. */
  const thing = (parts, x = 0, y = 0, z = 0, turn = 0, to = scene) => { const k = batch(bake), g = new THREE.Group(); for (const p of parts) k.add(p.s, mat[p.m], { tint: p.tint, line: p.line }); g.add(k.build()); g.position.set(x, y, z); g.rotation.y = turn; to.add(g); return g; };
  /** Flat ground: its picture lies the same way everywhere, size metres wide. */
  const lay = (x0, x1, z0, z1, y, m, { tint, size = 3.2, lit = true } = {}) => b.add(shape(tri => { const c = (x, z) => [x, y, z, x / size, -z / size]; tri(c(x0, z1), c(x1, z1), c(x1, z0)); tri(c(x0, z1), c(x1, z0), c(x0, z0)); }, { flat: true }), mat[m], { tint, lit });
  /** A band along points, wide metres across: u runs along it, v across. */
  const band = (pts, wide, y, m, { tint, size = 2.4, lit = true } = {}) => b.add(shape(tri => {
    let u = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az), nx = -(bz - az) / l * wide / 2, nz = (bx - ax) / l * wide / 2, v = u + l / size;
      const p = [[ax + nx, y, az + nz, u, 0], [bx + nx, y, bz + nz, v, 0], [bx - nx, y, bz - nz, v, 1], [ax - nx, y, az - nz, u, 1]];
      tri(p[0], p[1], p[2]); tri(p[0], p[2], p[3]); u = v;
    }
  }, { flat: true }), mat[m], { tint, lit });
  const wall = (x0, x1, z0, z1, y1 = 4, o = {}) => solids.push(box(x0, x1, z0, z1, G, y1, o));
  const post = (x, z, y1 = 3, r = .16) => solids.push(circle(x, z, r, G, y1, hide));

  /* ---------- The ground ---------- */
  /* In pieces, and none under the yard and the floors. A sheet as wide as the country is not drawn exactly where it passes behind the eye: it came out
     over the discs of a floor (seen with the graphics of a computer that has no card). */
  {
    const HOLES = [YARD, ...Object.values(FLOORS).map(f => ({ x0: f.x0 - .2, x1: f.x1 + .2, z0: f.z0 - .2, z1: f.z1 + .2 }))];
    const cuts = (a, b, marks) => { const all = [a, ...marks, b].sort((p, q) => p - q), out = [-FAR]; for (let k = 0; k < all.length; k++) { const from = out.at(-1), to = all[k], n = from === -FAR ? 1 : Math.max(1, Math.round((to - from) / 24)); if (to - from > .001) for (let q = 1; q <= n; q++) out.push(from + (to - from) * q / n); } return out; };
    const xs = [...cuts(-102, 72, HOLES.flatMap(h => [h.x0, h.x1])), FAR], zs = cuts(-64, EDGE.south, HOLES.flatMap(h => [h.z0, h.z1]));
    for (let j = 1; j < zs.length; j++) for (let i = 1, from = 0; i < xs.length; i++) {
      const z = (zs[j - 1] + zs[j]) / 2, hole = k => HOLES.some(h => (xs[k - 1] + xs[k]) / 2 > h.x0 && (xs[k - 1] + xs[k]) / 2 < h.x1 && z > h.z0 && z < h.z1);
      if (hole(i)) { from = i; continue; }
      if (i + 1 < xs.length && !hole(i + 1) && xs[i + 1] - xs[from] < 26 && xs[from] > -FAR) continue;
      lay(xs[from], xs[i], zs[j - 1], zs[j], G, 'earth', { size: 4, tint: '#f3dcc0' }); from = i;
    }
  }
  lay(YARD.x0, YARD.x1, YARD.z0, YARD.z1, G + .01, 'gravel'); lay(1, 26.5, 5.6, 14, G + .01, 'gravel');
  for (const f of Object.values(FLOORS)) { lay(f.x0, f.x1, f.z0, f.z1, G + .012, 'pave', { tint: '#fff4de', size: 4.2 }); lay(f.x0 - .2, f.x1 + .2, f.z0 - .2, f.z1 + .2, G + .006, 'plain', { tint: '#b9966e' }); casts.push({ clear: [(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, (f.x1 - f.x0) / 2 + 1] }); }
  PADS.forEach((p, i) => { if (i > 1) lay(p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2, G + .012, 'pave', { tint: '#fff4de', size: 4.2 }); });
  /* Roads of trodden earth, lighter than the ground. */
  band([[40, 57.6], [40, 14.6]], 3.2, G + .008, 'earth', { tint: '#ffeccc' }); band([[40, 14.6], [40, 10.2]], 3, G + .014, 'pave');
  band([[26, ROAD], [-90, ROAD]], 2.8, G + .008, 'earth', { tint: '#ffeccc' }); band(PATH, 2, G + .009, 'earth', { tint: '#ffeccc' }); band([[-80, -27], [-80, 1.4]], 2, G + .009, 'earth', { tint: '#ffeccc' });
  band([[-24, 9.4], [-24, 20.4]], 1.6, G + .009, 'earth', { tint: '#ffeccc' }); band([[19.4, -16], [8, -15]], 1.6, G + .009, 'earth', { tint: '#ffeccc' });
  /* The railway: sleepers in ballast and two rails that shine all the way to the sun. */
  const rails = (pts, y = G + .05) => { band(pts, 3.4, G + .02, 'track'); for (const s of [-.72, .72]) band(pts.map(([x, z], i) => { const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az); return [x - (bz - az) / l * s, z + (bx - ax) / l * s]; }), .13, y, 'plain', { tint: '#fff1b8', lit: false }); };
  rails([[66, LINE], [-FAR, LINE]]); rails(SIDING);
  put(T.buffer(), 66.3, G, LINE); put(T.buffer(), SIDING.at(-1)[0] - .4, G, SIDING.at(-1)[1] - .7, .56);
  /* The ditch that waters the plain, round all of it, and the canal in the south. */
  lay(EDGE.west - 2, EDGE.west, -62, EDGE.south, G + .015, 'water'); lay(EDGE.west - 2, EDGE.east + 2, EDGE.north - 2, EDGE.north, G + .015, 'water'); lay(EDGE.east, EDGE.east + 2, -62, EDGE.south, G + .015, 'water');
  lay(-FAR, FAR, EDGE.south, 68, .45, 'water', { size: 5 }); b.add(block(-FAR, FAR, .3, G, EDGE.south - .4, EDGE.south, { size: 0, skip: 'yY' }), mat.plain, { tint: '#a9825c' });
  solids.push(box(-FAR, BRIDGE.x0, EDGE.south - .5, EDGE.south, G, G + 4, { barrier: 'canal', cam: false }), box(BRIDGE.x1, FAR, EDGE.south - .5, EDGE.south, G, G + 4, { barrier: 'canal', cam: false }),
    box(BRIDGE.x0 - .4, BRIDGE.x0, EDGE.south - .5, BRIDGE.z1, G, G + 4, hide), box(BRIDGE.x1, BRIDGE.x1 + .4, EDGE.south - .5, BRIDGE.z1, G, G + 4, hide), box(BRIDGE.x0, BRIDGE.x1, BRIDGE.z1, BRIDGE.z1 + .4, G, G + 4, hide),
    box(EDGE.west - .5, EDGE.west, -64, 62, G, G + 4, { barrier: 'ditch', cam: false }), box(-102, 72, EDGE.north - .5, EDGE.north, G, G + 4, { barrier: 'ditch', cam: false }), box(EDGE.east, EDGE.east + .5, -64, 62, G, G + 4, { barrier: 'ditch', cam: false }));
  put(T.bridge(BRIDGE.x0, BRIDGE.x1, BRIDGE.z0, BRIDGE.z1), 0, G, 0);

  /* ---------- The wheat: one field with everything else cut out of it ---------- */
  const X0 = -104, Z0 = -64, CELL = 2, NX = 88, NZ = 62, grows = (i, j) => i < 0 || j < 0 || i >= NX || j >= NZ || !open(X0 + (i + .5) * CELL, Z0 + (j + .5) * CELL), rows = [];
  const tops = shape(tri => {
    const c = (x, z) => [x, TOP, z, x / 3.2, -z / 3.2], quad = (x0, x1, z0, z1) => { tri(c(x0, z1), c(x1, z1), c(x1, z0)); tri(c(x0, z1), c(x1, z0), c(x0, z0)); };
    for (let j = 0; j < NZ; j++) for (let i = 0, from = -1; i <= NX; i++) { const w = i < NX && grows(i, j); if (w && from < 0) from = i; if (!w && from >= 0) { quad(X0 + from * CELL, X0 + i * CELL, Z0 + j * CELL, Z0 + (j + 1) * CELL); from = -1; } }
    quad(-FAR, FAR, -FAR, Z0); quad(-FAR, X0, Z0, 2); quad(-FAR, X0, 6, EDGE.south - .8); quad(X0 + NX * CELL, FAR, Z0, EDGE.south - .8);
  }, { flat: true });
  const sides = shape(tri => {
    const side = (ax, az, bx, bz) => {
      const l = Math.hypot(bx - ax, bz - az), u0 = (ax + az) / 1.6, u1 = u0 + l / 1.6, nx = -(bz - az) / l, nz = (bx - ax) / l, row = (d, tall, y) => rows.push([ax + nx * d, az + nz * d, bx + nx * d, bz + nz * d, tall, y]);
      tri([ax, G, az, u0, 0], [bx, G, bz, u1, 0], [bx, TOP, bz, u1, 1]); tri([ax, G, az, u0, 0], [bx, TOP, bz, u1, 1], [ax, TOP, az, u0, 1]);
      row(.3, .95, G); row(0, .62, TOP - .2); row(-.7, .5, TOP - .14);
    };
    /* Edges that go on in one line are one wall. */
    const run = (n, is, emit) => { for (let k = 0, from = -1; k <= n; k++) { const e = k < n && is(k); if (e && from < 0) from = k; if (!e && from >= 0) { emit(from, k); from = -1; } } };
    for (let j = 0; j < NZ; j++) { const z = Z0 + j * CELL; run(NX, i => grows(i, j) && !grows(i, j + 1), (a, c) => side(X0 + a * CELL, z + CELL, X0 + c * CELL, z + CELL)); run(NX, i => grows(i, j) && !grows(i, j - 1), (a, c) => side(X0 + c * CELL, z, X0 + a * CELL, z)); }
    for (let i = 0; i < NX; i++) { const x = X0 + i * CELL; run(NZ, j => grows(i, j) && !grows(i + 1, j), (a, c) => side(x + CELL, Z0 + c * CELL, x + CELL, Z0 + a * CELL)); run(NZ, j => grows(i, j) && !grows(i - 1, j), (a, c) => side(x, Z0 + a * CELL, x, Z0 + c * CELL)); }
    /* West of all this the line goes on alone, between two walls of wheat. */
    const long = (ax, az, bx, bz) => { const u = Math.hypot(bx - ax, bz - az) / 1.6; tri([ax, G, az, 0, 0], [bx, G, bz, u, 0], [bx, TOP, bz, u, 1]); tri([ax, G, az, 0, 0], [bx, TOP, bz, u, 1], [ax, TOP, az, 0, 1]); };
    long(-FAR, 2, X0, 2); long(X0, 6, -FAR, 6); long(X0, 9.8, X0, 6);
  }, { flat: true });
  b.add(tops, mat.field); b.add(sides, mat.stalk);
  const wheat = createWheat(rows);
  scene.add(wheat.mesh);

  /* ---------- The station ---------- */
  put(T.station(STATION), 0, G, 0);
  wall(STATION.x0, STATION.p0, STATION.z0, STATION.z1); wall(STATION.p1, STATION.x1, STATION.z0, STATION.z1); casts.push({ box: [STATION.x0, STATION.x1, STATION.z0, STATION.z1], h: 4.4 });
  b.add(block(PLATFORM.x0, PLATFORM.x1, G - .2, PLATFORM.y, PLATFORM.z0, PLATFORM.z1, { size: 3 }), mat.pave, { line: true });
  solids.push(box(PLATFORM.x0, PLATFORM.x1, PLATFORM.z0, PLATFORM.z1, G - 1, PLATFORM.y, { surface: 'stone' }));
  put(T.bench(), 44.6, PLATFORM.y, 9.85, N); solids.push(box(43.4, 45.8, 9.5, 10.2, G, PLATFORM.y + .5, hide));
  for (const [x, face] of [[40, 0], [40, N]]) game.writing({ at: { x, y: G + 3, z: face ? STATION.z0 - .03 : STATION.z1 + .03 }, face, w: 2.8, h: .56, ground: C.slate, ink: '#fff2cf', draw(pen) { pen.text('ΚΑΜΠΟΣ', 1.4, .2, { size: .36 }); pen.text('ΣΙΔΗΡΟΔΡΟΜΟΣ ΝΑΙΟΧΙΟΥ', 1.4, .45, { size: .13 }); } });
  /* What waits for the train (docs/world.md): fish from the coast on a cart, sacks of the plain, and once the train goes again, stone of the Mountain. */
  const tag = (x, y, z, face, text, w = 1.5) => game.writing({ at: { x, y, z }, face, w, h: .26, ground: '#f6ead2', ink: C.ink, text });
  put(T.cart(), 50.4, G, 11.6, .5); solids.push(box(49.2, 51.6, 10.8, 12.4, G, G + 1.4, hide)); tag(50.4, G + .62, 12.62, .5, 'ΑΚΤΗ · ΓΙΑ ΤΟ ΒΟΥΝΟ', 1.6);
  const goods = thing(T.sacks(), 47.6, PLATFORM.y, 7.4, 1.2), stoneGoods = thing(T.blocks(), 28.6, PLATFORM.y, 7.4, .2);
  const goodsTag = tag(47.6, PLATFORM.y + .95, 6.55, N, 'ΚΑΜΠΟΣ · ΓΙΑ ΤΟ ΒΟΥΝΟ', 1.7), stoneTag = tag(28.6, PLATFORM.y + .5, 8.42, 0, 'ΒΟΥΝΟ · ΓΙΑ ΤΗΝ ΑΚΤΗ', 1.6);
  /* Stones of the Mountain where a way begins: the name of the country, and what lies where in true metres, the Tower last. */
  const TOWER = far.point('tower'), WHERE = { 'ΣΤΑΘΜΟΣ': { x: 40, z: 12 }, 'ΣΙΛΟ': SILO, 'ΑΚΤΗ': { x: 40, z: 70 }, 'ΒΟΥΝΟ': toRegion('k25/plain', { x: -448, y: 4, z: -110 }), 'ΠΥΡΓΟΣ': TOWER };
  for (const [x, z, face, names] of [[36.3, 56.2, 0, ['ΣΤΑΘΜΟΣ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']], [27.2, 11.4, E, ['ΣΙΛΟ', 'ΑΚΤΗ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']], [-79.4, 10.6, E, ['ΣΤΑΘΜΟΣ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']]]) {
    const fx = Math.sin(face), fz = Math.cos(face);
    put(T.stone(), x, G, z, face); post(x, z, 2.3, .34);
    game.writing({ at: { x: x + fx * .15, y: G + .64, z: z + fz * .15 }, face, w: .74, h: 1.14, ground: '#f4ece0', ink: '#2f5fa8', draw(pen) {
      pen.text('ΝΑΙΟΧΙ', .37, .13, { size: .17 }); pen.line?.([[.08, .25], [.66, .25]], { line: .012 });
      names.forEach((name, i) => {
        const to = WHERE[name], y = .4 + i * .2, ahead = -(to.x - x) * fx - (to.z - z) * fz, right = (to.x - x) * fz - (to.z - z) * fx, a = Math.abs(ahead) > Math.abs(right) ? [0, ahead > 0 ? -1 : 1] : [right > 0 ? 1 : -1, 0];
        pen.arrow([[.11 - a[0] * .055, y - a[1] * .055], [.11 + a[0] * .055, y + a[1] * .055]], { line: .022, tip: .06 });
        pen.text(name, .2, y, { size: .12, align: 'left' }); pen.text(String(Math.round(Math.hypot(to.x - x, to.z - z) / 10) * 10), .7, y, { size: .12, align: 'right' });
      });
    } });
  }
  /* The boards at the end of the five lines, the notice board at the fifth, the signal and its board. */
  const SLATE = { ground: '#2f4a45', ink: '#fff2cf' }, boards = {};
  for (const [id, z] of Object.entries(LINES)) if (id !== 'five') { put(T.board(4.6, 3.1, 4.7), ENDS, G, z, Wt); post(ENDS, z - 2.4, 5); post(ENDS, z + 2.4, 5); boards[id] = { at: { x: ENDS - .07, y: G + 3.9, z }, face: Wt, w: 4.5, h: 1.5, size: 1, fine: 84, ...SLATE }; casts.push({ box: [ENDS - .1, ENDS + .1, z - 2.4, z + 2.4], h: 2 }); }
  put(T.board(6.4, 1.25, 3.35), FIFTH.x, G, FIFTH.z, 0); post(FIFTH.x - 3.3, FIFTH.z, 4); post(FIFTH.x + 3.3, FIFTH.z, 4); boards.five = { at: { x: FIFTH.x, y: G + 2.3, z: FIFTH.z + .07 }, face: 0, w: 6.3, h: 2, size: 1.1, fine: 76, ...SLATE };
  put(T.board(5.6, 1.3, 3.1, '#5a4636'), NOTICE.x, G, NOTICE.z, 0); post(NOTICE.x - 2.9, NOTICE.z); post(NOTICE.x + 2.9, NOTICE.z);
  put(T.board(4, 2.5, 3.8), 24.6, G, 7.4, Wt); post(24.6, 5.3, 4); post(24.6, 9.5, 4); boards.signal = { at: { x: 24.53, y: G + 3.15, z: 7.4 }, face: Wt, w: 3.9, h: 1.25, size: .85, fine: 84, ...SLATE };
  put(T.mast(5.2), 25.5, G, 5.6, Wt); post(25.5, 5.6, 5);
  /* The telegraph comes over the bridge, up the road, round the south of the station (no pole stands in the yard), and then west along the line. Where it comes in and where it leaves are poles of
     land/country.js, so that the wire goes on without a gap on both sides. */
  const mine = WIRED.map((p, i) => [toRegion('k25/plain', { x: p[0], y: p[1], z: p[2] }), i]).filter(([p]) => p.x > -102 && p.x < 104 && p.z < 62), first = mine[0][1], last = mine.at(-1)[1], reg = i => { const p = toRegion('k25/plain', { x: WIRED[i][0], y: WIRED[i][1], z: WIRED[i][2] }); return [p.x, p.y, p.z]; };
  const POLES = [[44.6, G, 50], [44.8, G, 31], [47.6, G, 16.8], [33, G, 16.6], [20.6, G, 13.4], [10, G, 1.3], ...Array.from({ length: 8 }, (_, i) => [-2.2 - i * 12.2, G, 1.3]), reg(last)], wires = [];
  POLES.forEach(([x, y, z], i) => { const a = POLES[Math.max(0, i - 1)], c = POLES[Math.min(POLES.length - 1, i + 1)]; put(T.pole(), x, y, z, Math.atan2(a[2] - c[2], c[0] - a[0])); post(x, z, 7, .14); casts.push({ box: [x - .1, x + .1, z - .1, z + .1], h: 6, most: 9 }); });
  [reg(first - 1), ...POLES, reg(last + 1)].forEach((p, i, all) => { const n = all[i + 1]; if (n) for (const s of [5.4, 5.9]) { const sag = Math.min(1.1, Math.hypot(n[0] - p[0], n[2] - p[2]) / 22), mid = [(p[0] + n[0]) / 2, (p[1] + n[1]) / 2 + s - sag, (p[2] + n[2]) / 2]; wires.push(p[0], p[1] + s, p[2], ...mid, ...mid, n[0], n[1] + s, n[2]); } });
  const wireMesh = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: '#3b3645' }));
  wireMesh.name = 'plain wires'; wireMesh.matrixAutoUpdate = false; wireMesh.frustumCulled = false; scene.add(wireMesh);

  /* ---------- The mills ---------- */
  const rotors = MILLS.map((m, i) => { put(T.mill(), m.x, G, m.z, m.face); solids.push(circle(m.x, m.z, 2.5, G, G + 8)); casts.push({ round: [m.x, m.z, 2.3], h: 8 }); const g = thing(T.rotor(), m.x + Math.sin(m.face) * T.HUB.z, G + T.HUB.y, m.z + Math.cos(m.face) * T.HUB.z, m.face); g.rotation.order = 'YXZ'; g.rotation.z = .4 + i * .5; return g; });

  /* ---------- The switch, its hut, and the stop ---------- */
  put(T.hut(), HUT.x, G, HUT.z); wall(HUT.x - 1.6, HUT.x + 1.6, HUT.z - 1.5, HUT.z + 1.5, 4); casts.push({ box: [HUT.x - 1.6, HUT.x + 1.6, HUT.z - 1.5, HUT.z + 1.5], h: 3 });
  put(T.mast(3), -50.5, G, 5.9, 0); post(-50.5, 5.9, 4);
  b.add(block(STOP.x0, STOP.x1, G - .2, G + .2, STOP.z0, STOP.z1, { size: 3 }), mat.pave, { line: true }); solids.push(box(STOP.x0, STOP.x1, STOP.z0, STOP.z1, G - 1, G + .2, { surface: 'stone' }));
  put(T.shelter(), -84.4, G + .2, 9, N); post(-85.9, 9, 3.6); post(-82.9, 9, 3.6);
  put(T.board(2.4, 2.4, 2.95), -76, G + .2, 9.5, N); post(-77.3, 9.5); post(-74.7, 9.5); game.writing({ at: { x: -76, y: G + 2.875, z: 9.43 }, face: N, w: 2.3, h: .45, ground: C.slate, ink: '#fff2cf', text: 'ΣΤΑΣΗ ΣΙΛΟ' });

  /* ---------- The silo, the box, the dovecote ---------- */
  put(T.silo(), SILO.x, G, SILO.z); solids.push(circle(SILO.x, SILO.z, SILO.r, G, G + 18), box(SILO.x + 4.6, SILO.x + 5.95, SILO.z - 1.4, SILO.z + 1.4, G, G + 3, hide)); casts.push({ round: [SILO.x, SILO.z, SILO.r], h: 14 });
  put(T.board(2.6, 1.2, 3.2, '#2b3a36'), -74.4, G, -30.2, E); post(-74.4, -31.6); post(-74.4, -28.8);
  put(T.sacks(), -74, G, -37.4, .4); solids.push(box(-74.9, -72.9, -38.2, -36.7, G, G + .6, hide));
  put(T.box(), CRATE.x, G, CRATE.z, .08); wall(CRATE.x - .9, CRATE.x + .9, CRATE.z - .9, CRATE.z + .9, G + 1.8);
  put(T.dovecote(), COTE.x, G, COTE.z); post(COTE.x, COTE.z, 4, .2); casts.push({ box: [COTE.x - .9, COTE.x + .9, COTE.z - .5, COTE.z + .5], h: 4 });
  put(T.telescope(), 36.9, G, 58.3, N); post(36.9, 58.3, 2.4, .2);   /* on the west side of the road: one looks at the sun through it */

  /* ---------- Lanterns of the road ---------- */
  const glowBox = new THREE.BoxGeometry(.46, .56, .46), glowMat = new THREE.MeshBasicMaterial({ color: '#ffe9a0' });
  const lamps = LANTERNS.map(([x, z], i) => { const y = i < 2 ? PLATFORM.y : G; put(T.lantern(), x, y, z); post(x, z, y + 3, .14); const m = new THREE.Mesh(glowBox, glowMat); m.position.set(x, y + 2.75, z); m.visible = false; scene.add(m); return m; });

  /* ---------- What moves ---------- */
  /* The train: the engine in front, looking west. */
  const cars = [[T.engine(), -WAGON.long * 1.5], [T.coach(), -WAGON.long * .5], [T.open(), WAGON.long * .5], [T.wagon(), WAGON.long * 1.5]], OPENCAR = WAGON.long * .5;
  const train = thing(cars.flatMap(([parts, x]) => parts.map(p => ({ ...p, s: placed(p.s, pose(x, 0, 0)) }))), TRAIN.x, G + .06, LINE);
  const trainBook = thing(T.book(), OPENCAR + .65, WAGON.seat, .7, .5, train), trainSolid = (x, o = {}) => box(x - WAGON.long * 2 - .2, x + WAGON.long * 2 + .2, LINE - 1.3, LINE + 1.3, G, G + 3.4, { cam: false, ...o });
  const puffGeo = new THREE.IcosahedronGeometry(.5, 0), puffMat = new THREE.MeshBasicMaterial({ color: '#fff6e6' }), puffs = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(puffGeo, puffMat); m.visible = false; scene.add(m); return m; });
  let trainAt = { where: 'stuck', k: 1 }, trainBody = trainSolid(TRAIN.x), steam = 0;
  solids.push(trainBody);
  /* The signal of the station and the lamp of the switch: red until told. */
  const RED = new THREE.Color('#e8402c'), GREEN = new THREE.Color('#58d27a'), lampGeo = new THREE.BoxGeometry(.3, .3, .3);
  const light = (x, y, z) => { const m = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: RED })); m.position.set(x, y, z); scene.add(m); return m; };
  const arm = thing([{ s: block(-.07, 1.5, -.12, .12, -.03, .03, { size: 0 }), m: 'plain', tint: C.red, line: true }, { s: block(1.1, 1.3, -.12, .12, -.04, .04, { size: 0 }), m: 'plain', tint: C.white, line: false }], 25.32, G + 4.9, 5.6, Wt);
  const signalLamp = light(25.24, G + 4.2, 5.6), switchLamp = light(-50.5, G + 2.55, 6.1), blade = thing([{ s: block(-3, 0, 0, .06, -.07, .07, { size: 0 }), m: 'plain', tint: '#fff1b8', line: false }], -45.6, G + .05, LINE - .72);
  let armTo = 0, bladeTo = 0;
  /* Three levers: a foot and a handle that goes down and comes back. */
  const LEVERS = { signal: [25.6, 8.9, G], board: [21.4, -22.8, G], switch: [-49, 9.2, G] }, levers = {};
  for (const [id, [x, z, y]] of Object.entries(LEVERS)) { put([{ s: block(-.22, .22, 0, .3, -.16, .16, { size: 0 }), m: 'plain', tint: '#4b3a4c', line: true }], x, y, z); const h = thing([{ s: block(-.05, .05, 0, 1.15, -.05, .05, { size: 0 }), m: 'plain', tint: C.brass, line: true }, { s: block(-.09, .09, 1.1, 1.32, -.09, .09, { size: 0 }), m: 'plain', tint: C.red, line: true }], x, y + .2, z); h.rotation.x = -.45; levers[id] = { h, t: 9 }; post(x, z, y + 1, .25); }
  /* The cable of the signal: from its socket up to the nearest pole. */
  const cable = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [18 + 2.6 * t, G + .4 + 5.5 * t - Math.sin(t * Math.PI) * 1.2, 8.6 + (13.4 - 8.6) * t]; }).flat(), 3)), new THREE.LineBasicMaterial({ color: C.ink }));
  cable.visible = false; scene.add(cable);
  /* Sacks through the door of the silo, pigeons into the dovecote. */
  const sackMesh = thing(T.sack(), 0, -9, 0), sackQueue = [], DOOR = { x: SILO.x + 5.9, z: SILO.z };
  let sackNow = null;
  const birds = Array.from({ length: 5 }, (_, i) => { const g = thing(T.bird(i === 4 ? '#a9a3b8' : '#8d8fa6'), 0, -9, 0, N); g.scale.setScalar(1.25); return g; }), HOLE = [0, 2, 3, 1, 2];
  let flockAt = -1;
  const perch = i => { const h = T.HOLES[HOLE[i]], side = i === 4 ? .08 : i === 1 ? -.08 : 0; return { x: COTE.x + h.x + side, y: G + h.y - .3, z: COTE.z + h.z - .02 }; };
  /* Books, and the ribbon and the notice that are written. */
  const BOOKS = { expressions: thing(T.book(), 45, PLATFORM.y + .47, 9.9, .4), guessing: thing(T.book(), HUT.x - .5, G + 1.06, HUT.z - 1.72, -.3), closure: trainBook, pumping: thing(T.book(), COTE.x - .6, G, COTE.z + .5, .9) };
  const written = {}, SIGNS = { board: { at: { x: NOTICE.x, y: G + 2.2, z: NOTICE.z + .07 }, face: 0, w: 5.4, h: 1.65, fine: 96, ground: '#f6ead2', ink: C.ink }, crate: { at: { x: CRATE.x + .92, y: G + 1, z: CRATE.z - .07 }, face: E + .08, w: 1.6, h: 1, ground: '#f6ead2', ink: C.ink } };
  let ribbon = null, millsOn = false, spin = 0;

  const shade = createShade(casts, { area: [-100, 70, -60, 60], y: G });
  scene.add(b.build(), shade.mesh);
  const world = { solids, floor: G, surface: floor => floor?.surface ?? (floor?.tag === 'disc' ? 'bronze' : 'soil') };
  const lightAt = (x, z) => shade.at(x, z);

  /* ---------- Where things are ---------- */
  const P = (x, z, yaw = 0, y = G) => ({ x, y, z, yaw });
  const points = {
    telescope: P(37.9, 58.3, Wt), clock: P(40, 15.6, N), millDoor: P(MILLS[0].x + Math.sin(MILLS[0].face) * 2.9, MILLS[0].z + Math.cos(MILLS[0].face) * 2.9, MILLS[0].face + N),
    grannyDoor: P(41.2, 15.9, 0), grannyYard: P(33.4, 7.3, E, PLATFORM.y), grannySignal: P(21.6, 11.2, N), grannyBoard: P(21, -27.2, E), grannySwitch: P(-47, 10.6, 0), grannyBack: P(-49.4, 31.6, Wt), grannySilo: P(-61, -24.4, 0), grannyCrate: P(-71.4, -45, Wt), grannyTrain: P(-77.4, 7.6, N, G + .2),
    lenaYard: P(36.2, 7, 0, PLATFORM.y), lenaSignal: P(23.2, 10.2, Wt), lenaBoard: P(23.2, -22.2, 0), marina: P(HUT.x + .5, HUT.z - 2.5, 0), marinaBack: P(-49.4, 34.4, Wt), tasos: P(-72.6, -36.2, E), tasosCrate: P(-72, -41.4, 0),
    desk: P(22.4, LINES.five, E), boardLever: P(LEVERS.board[0], LEVERS.board[1], N), signalLever: P(LEVERS.signal[0], LEVERS.signal[1], N), switchLever: P(LEVERS.switch[0], LEVERS.switch[1], N),
    crate: P(CRATE.x + 1.5, CRATE.z, Wt), blackboard: P(-73.1, -30.2, Wt), dovecote: P(COTE.x, COTE.z + .9, N), train: P(TRAIN.stop + OPENCAR, LINE, N),
    bookExpressions: P(45, 9.9, 0, PLATFORM.y + .47), bookGuessing: P(HUT.x - .5, HUT.z - 1.72, 0, G + 1.06), bookClosure: P(TRAIN.x + OPENCAR + .65, LINE + .7, 0, G + WAGON.seat), bookPumping: P(COTE.x - .6, COTE.z + .5),
    lanterns: LANTERNS.map(([x, z], i) => P(x, z, 0, i < 2 ? PLATFORM.y : G)),
    trainFar: { x: TRAIN.x, y: G + 2, z: LINE }, siloFar: { x: SILO.x, y: G + 9, z: SILO.z }, mills: { x: MILLS[1].x, y: G + 6, z: MILLS[1].z },
    tower: far.point('tower', 60), mountain: far.point('peak', 100), village: far.point('village', 4), lighthouse: far.point('lighthouse', 12)
  };

  const placeTrain = () => {
    const { where, k } = trainAt, e = t => t * t * (3 - 2 * t), x = where === 'stuck' ? TRAIN.x : TRAIN.x + (TRAIN.stop - TRAIN.x) * e(k);
    train.position.x = x; train.visible = where !== 'away'; far.show?.('train', false); points.bookClosure.x = x + OPENCAR + .65;
    const still = where === 'stuck' || k >= 1, i = solids.indexOf(trainBody);
    if (i >= 0) solids.splice(i, 1);
    if (still && train.visible) { trainBody = trainSolid(x); solids.push(trainBody); }
    world.grid = null; steam = where === 'stuck' ? 0 : 1;
  };

  return {
    scene, world, lightAt, points, boards, floors: FLOORS, pads: PADS,
    spawn: { x: 40, y: G, z: 62.6, yaw: N, look: N + .72, pitch: .06 }, exit: { x: 40, z: 67.4, w: 4.4, d: 5.8 },
    sign(id, lines = []) { const s = SIGNS[id], text = lines.join('\n'); if (!s) return; if (written[id]) written[id].set(text).show(!!text); else if (text) written[id] = game.writing({ ...s, text }); },
    signal(green) { armTo = green ? .9 : 0; signalLamp.material.color.copy(green ? GREEN : RED); },
    lever(id) { if (levers[id]) levers[id].t = 0; },
    wire(id, on) { if (id === 'signal') cable.visible = !!on; },
    junction(to) { bladeTo = to === 'silo' ? -.12 : 0; switchLamp.material.color.copy(to === 'silo' ? RED : GREEN); },
    train(where = 'stuck', k = 1) { trainAt = { where, k: Math.max(0, Math.min(1, k)) }; placeTrain(); },
    coaches() { const g = new THREE.Group(), all = train.clone(); all.position.set(0, .06, OPENCAR + .65); all.rotation.y = Math.PI / 2; all.visible = true; g.add(all); return g; },
    mills(on) { millsOn = !!on; },
    lantern(i, on) { if (lamps[i]) lamps[i].visible = !!on; },
    flock(go = true, { now = false } = {}) { flockAt = go ? (now ? 99 : 0) : -1; },
    sack(dir) { sackQueue.push(dir === 'out' ? -1 : 1); },
    crate(word) { ribbon?.remove(); ribbon = null; if (word) { const n = [...word].length, w = Math.min(1.7, .2 + n * .1); ribbon = game.writing({ at: { x: CRATE.x + .93, y: G + 1.62, z: CRATE.z - .07 }, face: E + .08, w, h: .2, ground: '#fff8ea', ink: C.ink, text: word }); } },
    book(id, there) { if (BOOKS[id]) BOOKS[id].visible = !!there; },
    update(dt, time) {
      far.tick(time); wheat.tick(time);
      const went = !!game.shared?.lit?.train; goods.visible = !went; goodsTag.show(!went); stoneGoods.visible = went; stoneTag.show(went);
      spin += ((millsOn ? .7 : 0) - spin) * Math.min(1, dt * .6); rotors.forEach((r, i) => { r.rotation.z += spin * dt * (1 - i * .08); });
      arm.rotation.z += (armTo - arm.rotation.z) * Math.min(1, dt * 5); blade.rotation.y += (bladeTo - blade.rotation.y) * Math.min(1, dt * 8);
      for (const l of Object.values(levers)) { if (l.t < 9) l.t += dt; const k = l.t < .25 ? l.t / .25 : Math.max(0, 1 - (l.t - .6) / .5); l.h.rotation.x = -.45 + Math.min(1, k) * 1.1; }
      /* Smoke of an engine that is under steam: puffs that rise and drift east, in steps. */
      puffs.forEach((p, i) => { const t = (Math.floor(time * 6) / 6 * .5 + i / puffs.length) % 1; p.visible = steam > 0 && train.visible; if (p.visible) { p.position.set(train.position.x - WAGON.long * 1.5 - 2.1 + t * 5, G + 4.2 + t * 5, LINE + Math.sin(i * 2.1) * .3); p.scale.setScalar(.6 + t * 1.8); } });
      if (!sackNow && sackQueue.length) sackNow = { dir: sackQueue.shift(), t: 0 };
      if (sackNow) { sackNow.t += dt / .32; const t = Math.min(1, sackNow.t), u = sackNow.dir > 0 ? t : 1 - t; sackMesh.position.set(DOOR.x + 2.2 - u * 2.6, G + .5 + Math.sin(t * Math.PI) * .5, DOOR.z); if (sackNow.t >= 1) { sackNow = null; sackMesh.position.y = -9; } }
      if (flockAt >= 0) flockAt += dt;
      birds.forEach((g, i) => {
        const t = flockAt < 0 ? -1 : Math.max(0, Math.min(1, (flockAt - .3 - i * .85) / 1.1)), to = perch(i);
        if (t <= 0) { g.position.y = -9; return; }
        const e = 1 - (1 - t) ** 2, from = { x: to.x - 9 + i * 4, y: to.y + 6 + i, z: to.z + 9 };
        g.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e + Math.sin(t * Math.PI) * (t < 1 ? .6 : 0) + (t < 1 ? Math.abs(Math.sin(time * 18)) * .08 : 0), from.z + (to.z - from.z) * e);
      });
    }
  };
}
