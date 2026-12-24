/* The land of the Κάμπος (docs/places/plain.md, 2 and 3): wheat to the horizon, the dirt road from the bridge to the station, the one railway that
   runs west into the sun, the yard behind the platform, the stopped train, three mills, the switch with its hut, the silo with its dovecote, the stop.
   Ground, what is solid, what is in the shade, and everything that stands there except the rails and automata on the ground (land/rails.js,
   land/floor.js) and the people. How it looks: look.js. How its houses are built: built.js. The things themselves: props.js. x east, z south, y up,
   the ground at y 1, the line at z 4. docs/places/plain.md, «Πώς είναι φτιαγμένος ο τόπος», says what stands where and why.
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
       lanterns [14]                                  platform 2, road 4, path to the silo 4, path to the stop 4 (LAMPS of play.js). At the foot of each
                                                      the wheat is cut for a small floor: room.pads[i] { x, z, w, d }. On its post hangs a plate, written
                                                      on both sides: room.plates[i] = two { at, face, w, h, ground, ink, fine } for game.writing, [] for the two of the platform
       carter miller mistress scarecrow tank shed sackCart    who and what else is there: beside the fish cart, at the door of the first mill, on the
                                                      platform, in the mown field south of the road, at the water tank, at the store, at the cart by the bridge
       trainFar siloFar mills tower mountain village lighthouse   to look at from the telescope
     room.boards   { one two three four five signal }: where createRails() writes its expression, { at, face, w, h, size, ground, ink }. Those of the
                   first four lines stand 5 to 13 m beyond the end of each and look west, at whoever walks the line towards them: one reads them
                   all the way, and from the platform too. That of the fifth stands north of its line and looks south, beside the notice board:
                   whoever writes at the desk has both before him, and the rails he lays between
     room.floors   { mountain silo2 back silo }: { x0, x1, z0, z1 } of the threshing floor that is swept for each automaton
     room.sign(id, lines)   'board': what Lena wants, on the notice board at the fifth line · 'crate': what is written on the closed box. []: nothing

   BY THEMSELVES   the wheat sways and bands of wind go over the fields, the water of the canal runs, smoke rises from the chimney of the station,
                hens peck at the first mill, ducks swim under the bridge, a stork stands on the water tank, swallows hunt over the fields. On the
                platform sacks wait for the train, and when it runs again (game.shared.lit.train) they are gone and blocks of the Mountain stand there
                instead. Three milestones (bridge, station, stop) say how far everything is, in true metres. Every pole of the telegraph has the
                number of poles that are left to the Tower (docs/world.md).
                What is small (sills, shutters, gutters, sacks, tufts) is drawn only near where it stands: SITES.

   WHAT MOVES   each call starts a movement that update() finishes. Nothing here plays a sound or remembers anything.
       room.signal(green)            the signal at the west end of the platform: its arm goes up and its lamp turns green
       room.lever('signal' | 'board' | 'switch')     the lever goes down and comes back up
       room.wire('signal', on)       the cable from the socket of the signal up to the pole
       room.junction('mountain' | 'silo')            the blades of the switch and its lamp (green: to the Mountain)
       room.train('stuck' | 'stop' | 'away', k)      k 0 … 1: 'stop' from the middle of the plain to the stop. 'away': somebody rides on it (land/ride.js), none stands here
       room.coaches()                the same train as an Object3D for createRide(): along +z, a bench of the open coach over its middle
       room.mills(on)                the three mills turn                room.lantern(i, on)   it burns, and its cable hangs in a knot
       room.knots({ signal, switch })   the cable of a machine that is mended hangs in a knot on its pole
       room.flock()                  five pigeons come home to four holes, one after the other: the fifth goes in where one sits already. flock(false): none
       room.sack('in' | 'out')       a sack goes through the door of the silo
       room.crate(word)              the ribbon on the box. '': none          room.book(id, there)   'expressions' 'guessing' 'closure' 'pumping'

   NOT AS docs/places/plain.md HAS IT
       The board of departures is five boards, one for each line of the yard, and not one board over the platform at (40, 6): nobody who walks
       a line could read that, he would be behind it. The desk is at the west end of the fifth line. The signal stands at (25.5, 5.6), beyond the
       end of its rails, and the gravel there goes from the line to z 12, so that the rails of the signal can lie clear of the main line.
       The road beside the line is at z 8 and the lanterns at z 10.3. The poles go along the north side of the line, in the edge of the wheat, and the
       wire goes into the station at one gable and out at the other. The station has a middle of two storeys over the way through it, and two low wings.
       The train is engine, coach, open coach with seats, wheat wagon (b, b, a): the book lies in the open one. */
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { box, circle } from '../../../engine/physics.js';
import { block, placed, pose, shape } from '../../../engine/shapes.js';
import { POLES as WIRED, createCountry, toRegion } from '../land/country.js';
import { createBuilder } from './built.js';
import { C, bake, createLook, createShade, createWheat } from './look.js';
import { WAGON, createProps, moved } from './props.js';

const TAU = Math.PI * 2, G = 1, TOP = G + .8, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2;
/* ---------- The measures (docs/places/plain.md, 2) ---------- */
export const LINE = 4, ROAD = 8;
const STATION = { x0: 33, x1: 47, z0: 10.2, z1: 14.6, p0: 38.5, p1: 41.5, c0: 36.5, c1: 43.5 }, PLATFORM = { x0: 26, x1: 54, z0: 5.9, z1: 10.2, y: G + .2 }, YARD = { x0: 19, x1: 62.5, z0: -32.4, z1: 1.6 };
const LINES = { one: -2, two: -7, three: -11.6, four: -18.6, five: -25.9 }, ENDS = 47, FIFTH = { x: 32, z: -31.6 }, NOTICE = { x: 22.9, z: -31.6 };
const STORE = { x0: 19.6, x1: 43.6, z0: -38.4, z1: -31.68, h: 4.9, top: 7.2 }, SHED = { x0: 51.6, x1: 61.6, z0: -21.8, z1: -4.2, h: 6.2, top: 8.7 }, TANK = { x: 64.4, z: -1 }, GREEN = { x: 29.6, z: 17.6 };
const MILLS = [{ x: 8, z: -18, face: .5 }, { x: -12, z: -22, face: -.3 }, { x: -24, z: 24, face: 2.4 }];
const TRAIN = { x: -20, stop: -83 }, HUT = { x: -44, z: 12.6 }, SILO = { x: -80, z: -34, r: 5 }, COTE = { x: -70, z: -46 }, CRATE = { x: -73.6, z: -43.2 }, STOP = { x0: -88, x1: -72, z0: 6.2, z1: 9.8 };
const SIDING = [[-46, 4], [-52, 2.4], [-58, -1.6], [-64, -8], [-70, -16], [-75, -24]], PATH = [[-44, 6.6], [-44, .4], [-50, -3.4], [-57, -9.6], [-63, -17.4], [-66.5, -25.2]];
export const FLOORS = { mountain: { x0: -65.6, x1: -50.4, z0: 10.2, z1: 25.8 }, silo2: { x0: -83.6, x1: -68.4, z0: 10.2, z1: 25.8 }, back: { x0: -65.6, x1: -50.4, z0: 29.2, z1: 44.8 }, silo: { x0: -72.8, x1: -51.2, z0: -41.6, z1: -25.7 } };
const LANTERNS = [[30, 9.5], [50, 9.5], [-2, 10.3], [-14, 10.3], [-26, 10.3], [-38, 10.3], [-45.4, -3.6], [-52.6, -9.2], [-58.8, -16], [-63.6, -23], [-78, -22], [-78, -15], [-78, -8], [-78, -1]];
/* The small floor at the foot of a lantern: where one stands to answer it. South of those of the road and of the path to the silo, east of those of the path to the stop. */
const PADS = LANTERNS.map(([x, z], i) => i < 2 ? { x, z: 8, w: 5, d: 3.6 } : i < 10 ? { x, z: z + 1, w: 3.6, d: 3.2 } : { x: x + 1.1, z, w: 3.2, d: 3.4 });
const FAR = 340, EDGE = { west: -99, north: -60, east: 68, south: 60 }, BRIDGE = { x0: 38, x1: 42, z0: 58.6, z1: 70 };
/* Two fields that are mown already: sheaves stand on them. And where small things are drawn from: [x, z, how far]. */
const MOWN = [{ x0: -9, x1: 5.4, z0: 11.6, z1: 21.6 }, { x0: -42.4, x1: -29.6, z0: -13, z1: 1.6 }];
const SITES = { bridge: [41, 52, 46], station: [40, 13, 50], yard: [33, -24, 52], east: [57, -8, 54], mill0: [8, -18, 42], mill1: [-12, -22, 40], mill2: [-24, 24, 40], south: [-2, 17, 50], north: [-36, -5, 50], hut: [-45, 13, 44], floors: [-64, 28, 46], silo: [-72, -38, 52], stop: [-80, 5, 44] };

/* ---------- Where no wheat stands ---------- */
const rect = (x0, x1, z0, z1) => (x, z) => x > x0 && x < x1 && z > z0 && z < z1, disc = (cx, cz, r) => (x, z) => Math.hypot(x - cx, z - cz) < r;
const along = (pts, r) => (x, z) => pts.some((p, i) => { if (!i) return false; const [ax, az] = pts[i - 1], dx = p[0] - ax, dz = p[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < r; });
const OPEN = [rect(35.4, 43.1, 56, 61), rect(36.9, 43.1, 14, 61), rect(43, 48.6, 51, 58.4), rect(YARD.x0, YARD.x1, YARD.z0, 15.8), rect(26.6, 48.4, 13.9, 19.6), rect(26.6, 33, 13.9, 21.4), rect(-140, 70, 1.6, 9.8), rect(1, 27, 1.6, 13.9),
  rect(STORE.x0 - .6, STORE.x1 + .6, STORE.z0 - .6, YARD.z0 + .2), rect(62, 67.6, -4.6, 1.8), rect(HUT.x - 4.4, HUT.x + 3.4, 9.8, 20.2),
  rect(-85, -49, 9.8, 27.2), rect(-67, -49, 27, 46.2), along(SIDING, 2.4), along(PATH, 1.7), rect(-88, -49.6, -51, -23.4), rect(-81.6, -78.4, -28, 2), rect(STOP.x0 - 2, STOP.x1 + 2, 6, 11.6),
  ...MILLS.map(m => disc(m.x, m.z, 5)), along([[-24, 9.8], [-24, 20]], 1.3), along([[19, -16], [8, -15]], 1.3), along([[5, -17.6], [-8.5, -20.6]], 1.2), ...PADS.map(p => rect(p.x - p.w / 2 - .3, p.x + p.w / 2 + .3, p.z - p.d / 2 - .3, p.z + p.d / 2 + .3)),
  ...MOWN.map(m => rect(m.x0, m.x1, m.z0, m.z1)),
  rect(EDGE.west - 2.2, EDGE.west + .2, -64, 62), rect(-102, 72, EDGE.north - 2.2, EDGE.north + .2), rect(EDGE.east - .2, EDGE.east + 2.2, -64, 62), rect(-500, 500, EDGE.south - 2.4, 200)];
const open = (x, z) => OPEN.some(f => f(x, z));

export function createRoom(game) {
  const scene = new THREE.Scene(), look = createLook(), { mat, at } = look, T = createProps(at), B = createBuilder({ mat, at }), solids = [], casts = [], hide = { cam: false };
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
  /* What is small is one picture for each site, drawn only while somebody is near it. */
  const sites = {}, siteAt = (x, z) => { let best = 'station', min = Infinity; for (const [id, [sx, sz]] of Object.entries(SITES)) { const d = Math.hypot(x - sx, z - sz); if (d < min) { min = d; best = id; } } return best; };
  const small = id => ({ add(sh, material, { at: m, ...o } = {}) { (sites[id] ??= batch(bake)).add(m ? placed(sh, m) : sh, material, o); return this; } }), K = id => ({ far: b, near: small(id) });
  const put = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1) => { const m = pose(x, y, z, turn, size), near = small(siteAt(x, z)); for (const p of parts) (p.fine ? near : b).add(p.s, mat[p.m], { at: m, tint: p.tint, line: p.line }); };
  /** The same for what is small and stands about: all of it is drawn only from near. */
  const set = (parts, ...where) => put(parts.map(p => ({ ...p, fine: true })), ...where);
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
  const house = (id, spec) => { const h = B.house(K(id), { y: G, ...spec }); casts.push(...h.casts); if (spec.solid !== false) wall(spec.x0, spec.x1, spec.z0, spec.z1, G + (spec.top ?? spec.h)); return h; };
  const tree = (x, z, h = 9, r = 3.4, tint) => { put(T.tree(h, r, tint), x, G, z, x * 1.7); solids.push(circle(x, z, .5, G, G + h)); casts.push({ crown: [x, z, r * .9], h, from: h * .32 }); };
  const poplar = (x, z, k = 1) => { put(T.poplar(k, (Math.round(x + z) & 1) ? C.poplar : '#7a9a4e'), x, G, z, x); solids.push(circle(x, z, .3, G, G + 11 * k, hide)); casts.push({ crown: [x, z, 1.25 * k], h: 11 * k, from: 2.4 * k }); };

  /* ---------- The ground ---------- */
  /* In pieces, and none under the yard and the floors. A sheet as wide as the country is not drawn exactly where it passes behind the eye: it came out
     over the discs of a floor (seen with the graphics of a computer that has no card). Where no wheat stands and nothing else is laid, it is a mown field. */
  {
    const HOLES = [YARD, ...Object.values(FLOORS).map(f => ({ x0: f.x0 - .2, x1: f.x1 + .2, z0: f.z0 - .2, z1: f.z1 + .2 }))];
    const cuts = (a, b, marks) => { const all = [a, ...marks, b].sort((p, q) => p - q), out = [-FAR]; for (let k = 0; k < all.length; k++) { const from = out.at(-1), to = all[k], n = from === -FAR ? 1 : Math.max(1, Math.round((to - from) / 24)); if (to - from > .001) for (let q = 1; q <= n; q++) out.push(from + (to - from) * q / n); } return out; };
    const xs = [...cuts(-102, 72, HOLES.flatMap(h => [h.x0, h.x1])), FAR], zs = cuts(-64, EDGE.south, HOLES.flatMap(h => [h.z0, h.z1]));
    for (let j = 1; j < zs.length; j++) for (let i = 1, from = 0; i < xs.length; i++) {
      const z = (zs[j - 1] + zs[j]) / 2, hole = k => HOLES.some(h => (xs[k - 1] + xs[k]) / 2 > h.x0 && (xs[k - 1] + xs[k]) / 2 < h.x1 && z > h.z0 && z < h.z1);
      if (hole(i)) { from = i; continue; }
      if (i + 1 < xs.length && !hole(i + 1) && xs[i + 1] - xs[from] < 26 && xs[from] > -FAR) continue;
      lay(xs[from], xs[i], zs[j - 1], zs[j], G, 'stubble', { size: 3.2 }); from = i;
    }
  }
  lay(YARD.x0, YARD.x1, YARD.z0, YARD.z1, G + .01, 'gravel'); lay(1, 26.5, 5.6, 14, G + .01, 'gravel');
  /* The floors of the machines: calm flags, and a rim of cut stone round them as a threshing floor has. */
  for (const f of Object.values(FLOORS)) { lay(f.x0, f.x1, f.z0, f.z1, G + .012, 'flag', { tint: '#fff6e4', size: 1.7 }); lay(f.x0 - .5, f.x1 + .5, f.z0 - .5, f.z1 + .5, G + .006, 'stone', { tint: '#e2cfb4', size: 1.6 }); casts.push({ clear: [(f.x0 + f.x1) / 2, (f.z0 + f.z1) / 2, (f.x1 - f.x0) / 2 + 1] }); }
  PADS.forEach((p, i) => { if (i > 1) lay(p.x - p.w / 2, p.x + p.w / 2, p.z - p.d / 2, p.z + p.d / 2, G + .012, 'pave', { tint: '#fff4de', size: 1.8 }); });
  /* Trodden earth where people and carts go: the square before the store, the yard of the silo, round the hut and the mills. */
  const DUST = { tint: '#ffe9c4' };
  lay(-88, -73, -50, -24, G + .004, 'gravel', DUST); lay(HUT.x - 4.2, HUT.x + 3.2, 9.9, 16.4, G + .004, 'gravel', DUST); for (const m of MILLS) lay(m.x - 3.6, m.x + 3.6, m.z - 3.6, m.z + 3.6, G + .004, 'gravel', DUST);
  lay(43.2, 48.4, 51.2, 58.2, G + .004, 'gravel', DUST); lay(62, 67.4, -4.4, 1.6, G + .004, 'gravel');
  /* Grass under the old tree, and along the bank of the canal. */
  lay(26.8, 32.6, 14.2, 21.2, G + .006, 'stubble', { tint: '#b4cf78' }); lay(-60, 90, EDGE.south - 2.3, EDGE.south - .35, G + .005, 'stubble', { tint: '#b4cf78', size: 2.4 });
  /* Roads: two ruts and grass at the edges. Setts before the station and through it. */
  band([[40, 57.6], [40, 19.2]], 3.6, G + .008, 'road', { size: 3.2 }); lay(32.4, 47.8, 14.6, 19.2, G + .011, 'pave', { size: 1.8 }); band([[40, 14.6], [40, 10.2]], 3, G + .014, 'pave', { size: 1.8 });
  band([[26, ROAD], [-90, ROAD]], 3, G + .008, 'road', { size: 3.2 }); band(PATH, 2.2, G + .009, 'road', { size: 3.2 }); band([[-80, -27], [-80, 1.4]], 2.2, G + .009, 'road', { size: 3.2 });
  band([[-24, 9.4], [-24, 20.4]], 1.8, G + .009, 'road', { size: 3.2 }); band([[19.4, -16], [8, -15]], 1.8, G + .009, 'road', { size: 3.2 });
  /* The railway: sleepers in ballast and two rails that shine all the way to the sun. */
  const rails = (pts, y = G + .05) => { band(pts, 3.4, G + .02, 'track'); for (const s of [-.72, .72]) band(pts.map(([x, z], i) => { const [ax, az] = pts[Math.max(0, i - 1)], [bx, bz] = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az); return [x - (bz - az) / l * s, z + (bx - ax) / l * s]; }), .13, y, 'plain', { tint: '#fff1b8', lit: false }); };
  rails([[66, LINE], [-FAR, LINE]]); rails(SIDING);
  put(T.buffer(), 66.3, G, LINE); put(T.buffer(), SIDING.at(-1)[0] - .4, G, SIDING.at(-1)[1] - .7, .56);
  /* The ditch that waters the plain, round all of it, and the canal in the south with its wall of stone. */
  lay(EDGE.west - 2, EDGE.west, -62, EDGE.south, G + .015, 'water'); lay(EDGE.west - 2, EDGE.east + 2, EDGE.north - 2, EDGE.north, G + .015, 'water'); lay(EDGE.east, EDGE.east + 2, -62, EDGE.south, G + .015, 'water');
  lay(-FAR, FAR, EDGE.south, 68, .45, 'water', { size: 5 }); b.add(block(-FAR, FAR, .3, G, EDGE.south - .4, EDGE.south, { size: 1.6, skip: 'yY' }), mat.stone, { tint: '#d2b99c' });
  solids.push(box(-FAR, BRIDGE.x0, EDGE.south - .5, EDGE.south, G, G + 4, { barrier: 'canal', cam: false }), box(BRIDGE.x1, FAR, EDGE.south - .5, EDGE.south, G, G + 4, { barrier: 'canal', cam: false }),
    box(BRIDGE.x0 - .4, BRIDGE.x0, EDGE.south - .5, BRIDGE.z1, G, G + 4, hide), box(BRIDGE.x1, BRIDGE.x1 + .4, EDGE.south - .5, BRIDGE.z1, G, G + 4, hide), box(BRIDGE.x0, BRIDGE.x1, BRIDGE.z1, BRIDGE.z1 + .4, G, G + 4, hide),
    box(EDGE.west - .5, EDGE.west, -64, 62, G, G + 4, { barrier: 'ditch', cam: false }), box(-102, 72, EDGE.north - .5, EDGE.north, G, G + 4, { barrier: 'ditch', cam: false }), box(EDGE.east, EDGE.east + .5, -64, 62, G, G + 4, { barrier: 'ditch', cam: false }));
  put(T.bridge(BRIDGE.x0, BRIDGE.x1, BRIDGE.z0, BRIDGE.z1), 0, G, 0);

  /* ---------- The wheat: one field with everything else cut out of it ---------- */
  const X0 = -104, Z0 = -64, CELL = 2, NX = 88, NZ = 62, grows = (i, j) => i < 0 || j < 0 || i >= NX || j >= NZ || !open(X0 + (i + .5) * CELL, Z0 + (j + .5) * CELL), rows = [];
  const tops = shape(tri => {
    const c = (x, z) => [x, TOP, z, x / 3.2, -z / 3.2], quad = (x0, x1, z0, z1) => { tri(c(x0, z1), c(x1, z1), c(x1, z0)); tri(c(x0, z1), c(x1, z0), c(x0, z0)); };
    for (let j = 0; j < NZ; j++) for (let i = 0, from = -1; i <= NX; i++) { const w = i < NX && grows(i, j); if (w && from < 0) from = i; if (!w && from >= 0) { quad(X0 + from * CELL, X0 + i * CELL, Z0 + j * CELL, Z0 + (j + 1) * CELL); from = -1; } }
    quad(-FAR, FAR, -FAR, Z0); quad(-FAR, X0, Z0, 2); quad(-FAR, X0, 6, EDGE.south - 2.4); quad(X0 + NX * CELL, FAR, Z0, EDGE.south - 2.4);
  }, { flat: true });
  const sides = shape(tri => {
    const side = (ax, az, bx, bz) => {
      const l = Math.hypot(bx - ax, bz - az), u0 = (ax + az) / 1.6, u1 = u0 + l / 1.6, nx = -(bz - az) / l, nz = (bx - ax) / l, row = (d, tall, y) => rows.push([ax + nx * d, az + nz * d, bx + nx * d, bz + nz * d, tall, y]);
      tri([ax, G, az, u0, 0], [bx, G, bz, u1, 0], [bx, TOP, bz, u1, 1]); tri([ax, G, az, u0, 0], [bx, TOP, bz, u1, 1], [ax, TOP, az, u0, 1]);
      row(.3, .95, G); row(-.25, .6, TOP - .18);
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
  /** How high whatever a shadow falls on is. */
  const heightAt = (x, z) => x > PLATFORM.x0 && x < PLATFORM.x1 && z > PLATFORM.z0 && z < PLATFORM.z1 ? PLATFORM.y : x > STOP.x0 && x < STOP.x1 && z > STOP.z0 && z < STOP.z1 ? G + .2 : open(x, z) ? G : TOP;

  /* ---------- The station ---------- */
  /* A middle of two storeys with the way through it, the clock in its gable, and a low wing on each side: the office and the waiting room. Brick, a foot
     and corners of cut stone, red tiles. Over the platform a roof of boards on four iron posts. */
  const { x0: SX0, x1: SX1, z0: SZ0, z1: SZ1, c0, c1 } = STATION, WAY = 3.2, UP = 6.7, RIDGE = 8.8;
  house('station', { x0: c0, x1: c1, z0: SZ0, z1: SZ1, h: UP, top: RIDGE, ridge: 'z', band: [3.42], over: .6, hull: false, solid: false,
    f: { S: [['way', 40, 0, 3, WAY, { deep: SZ1 - SZ0 }], ['win', 38, 4.25, 1.1, 1.6], ['win', 42, 4.25, 1.1, 1.6], ['pic', 40, 6.9, 1.3, 1.3, { skin: at.clock, out: .06 }], ['pic', 42.75, 1.35, .5, .68, { skin: at.paper }]],
      N: [['way', 40, 0, 3, WAY], ['win', 38, 4.25, 1.1, 1.6, { shut: true }], ['win', 42, 4.25, 1.1, 1.6]] } });
  for (const [a, c] of [[c0, STATION.p0], [STATION.p1, c1]]) b.add(block(a, c, G, G + WAY, SZ0, SZ1, { size: 0 }), mat.none, { line: true });
  b.add(block(c0, c1, G + WAY, G + UP, SZ0, SZ1, { size: 0 }), mat.none, { line: true });
  b.add(block(39.25, 40.75, G + 6.84, G + 8.26, SZ1, SZ1 + .05, { size: 1.6, skip: 'z' }), mat.stone, { tint: '#fff8ea' });
  house('station', { x0: SX0, x1: c0, z0: SZ0, z1: SZ1, h: 3.6, top: 5, ridge: 'x', faces: 'SNW', solid: false, f: { S: [['win', 34.75, 1, 1.1, 1.6]], N: [['door', 34.75, 0, 1.3, 2.5]], W: [['win', 12.4, 1, 1.1, 1.6]] } });
  house('station', { x0: c1, x1: SX1, z0: SZ0, z1: SZ1, h: 3.6, top: 5, ridge: 'x', faces: 'SNE', solid: false, f: { S: [['door', 45.25, 0, 1.3, 2.5]], N: [['win', 45.4, 1, 1.1, 1.6]], E: [['gate', 12.4, 0, 2.2, 2.6]] } });
  wall(SX0, STATION.p0, SZ0, SZ1, G + 7); wall(STATION.p1, SX1, SZ0, SZ1, G + 7);
  B.lean(K('station'), { side: 'N', x0: c0, x1: c1, z0: SZ0, z1: SZ1, y: G, u0: -.7, u1: c1 - c0 + .7, deep: 2.5, h: 4.1, drop: .45, kind: 'plank', tint: '#b98a62', posts: [.2, 1.75, 5.25, 6.8] });
  for (const u of [.2, 1.75, 5.25, 6.8]) post(c1 - u, SZ0 - 2.28, G + 3.6, .1);
  B.chimney(K('station'), 37.4, 11.4, G + 7.2, G + 9.5); B.chimney(K('station'), 34.2, 11.2, G + 4, G + 5.7);
  b.add(block(PLATFORM.x0, PLATFORM.x1, G - .2, PLATFORM.y, PLATFORM.z0, PLATFORM.z1, { size: 1.8 }), mat.pave, { line: true }); lay(PLATFORM.x0, PLATFORM.x1, PLATFORM.z0, PLATFORM.z0 + .5, PLATFORM.y + .004, 'stone', { size: 1.6, tint: '#fff4e2' });
  solids.push(box(PLATFORM.x0, PLATFORM.x1, PLATFORM.z0, PLATFORM.z1, G - 1, PLATFORM.y, { surface: 'stone' }));
  put(T.bench(), 44.6, PLATFORM.y, 9.85, N); solids.push(box(43.4, 45.8, 9.5, 10.2, G, PLATFORM.y + .5, hide));
  /* The name of the place, on a board over the way, on both sides. */
  for (const [face, z] of [[0, SZ1], [N, SZ0]]) { put(T.plaque(3, 3.44, 4.1), 40, G, z + (face ? -.07 : .07), face); game.writing({ at: { x: 40, y: G + 3.77, z: z + (face ? -.13 : .13) }, face, w: 2.9, h: .62, ground: C.slate, ink: '#fff2cf', fine: 80, draw(pen) { pen.text('ΚΑΜΠΟΣ', 1.45, .22, { size: .38 }); pen.text('ΣΙΔΗΡΟΔΡΟΜΟΣ ΝΑΙΟΧΙΟΥ', 1.45, .49, { size: .14 }); } }); }
  /* Before it: setts, a bench under the window of the office, two tubs of flowers at the way, a trolley with the trunks of somebody who did not leave. */
  set(T.bench(), 34.75, G, 15, 0); solids.push(box(33.6, 35.9, 14.6, 15.3, G, G + .5, hide)); for (const x of [37.9, 42.1]) { set(T.tub(), x, G, 15.05); post(x, 15.05, G + .5, .32); }
  set(T.trolley(), 46.2, G, 16.6, .3); solids.push(circle(46.2, 16.6, .7, G, G + 1, hide)); set(T.barrel(), 33.3, G, 15, 0); set(T.barrel(), 47.3, PLATFORM.y - .2, 10.5, 0);
  tree(GREEN.x, GREEN.z, 10, 3.9); set(T.bench(2), GREEN.x + 1.1, G, GREEN.z + 1.3, .9); put(T.tuft(), 28.2, G, 16.2); put(T.tuft(), 31.4, G, 19.6, 1); put(T.poppies(), 27.6, G, 20.2, .4);
  /* What waits for the train (docs/world.md): fish from the coast on a cart, sacks of the plain, and once the train goes again, stone of the Mountain. */
  const labels = {}, tag = (x, y, z, face, text, w = 1.5, own = false) => { const t = game.writing({ at: { x, y, z }, face, w, h: .26, ground: '#f6ead2', ink: C.ink, fine: 110, text }); if (!own) (labels[siteAt(x, z)] ??= []).push(t); return t; };
  put(T.cart('fish'), 50.4, G, 11.6, .5); solids.push(box(49.2, 51.6, 10.8, 12.4, G, G + 1.4, hide)); tag(50.4 + Math.sin(.5) * .72, G + 1.08, 11.6 + Math.cos(.5) * .72, .5, 'ΑΚΤΗ · ΓΙΑ ΤΟ ΒΟΥΝΟ', 1.6, true);
  /* The sacks have their label on a stake before them, towards the line. */
  const STAKE = [{ s: block(-.03, .03, 0, 1.36, -.98, -.92, { size: 0, skip: 'y' }), m: 'plain', tint: '#7a5238', line: false }, { s: block(-.88, .88, 1.04, 1.36, -1.01, -.98, { size: 0 }), m: 'plain', tint: '#f6ead2', line: true }];
  const goods = thing([...moved(T.stack(3), pose(0, 0, 0, 1.2)), ...STAKE], 47.6, PLATFORM.y, 7.4), stoneGoods = thing(T.blocks(), 28.6, PLATFORM.y, 7.4, .2);
  const goodsTag = tag(47.6, PLATFORM.y + 1.2, 6.38, N, 'ΚΑΜΠΟΣ · ΓΙΑ ΤΟ ΒΟΥΝΟ', 1.7, true), stoneTag = tag(28.6, PLATFORM.y + .5, 8.42, 0, 'ΒΟΥΝΟ · ΓΙΑ ΤΗΝ ΑΚΤΗ', 1.6, true);
  /* Stones of the Mountain where a way begins: the name of the country, and what lies where in true metres, the Tower last. */
  const TOWER = far.point('tower'), WHERE = { 'ΣΤΑΘΜΟΣ': { x: 40, z: 12 }, 'ΣΙΛΟ': SILO, 'ΑΚΤΗ': { x: 40, z: 70 }, 'ΒΟΥΝΟ': toRegion('k25/plain', { x: -448, y: 4, z: -110 }), 'ΠΥΡΓΟΣ': TOWER };
  for (const [x, z, face, names] of [[36.3, 56.2, 0, ['ΣΤΑΘΜΟΣ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']], [27.2, 11.4, E, ['ΣΙΛΟ', 'ΑΚΤΗ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']], [-79.4, 10.6, E, ['ΣΤΑΘΜΟΣ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']]]) {
    const fx = Math.sin(face), fz = Math.cos(face);
    put(T.stone(), x, G, z, face); post(x, z, 2.3, .34);
    game.writing({ at: { x: x + fx * .15, y: G + .64, z: z + fz * .15 }, face, w: .74, h: 1.14, ground: '#f4ece0', ink: '#2f5fa8', fine: 120, draw(pen) {
      pen.text('ΝΑΙΟΧΙ', .37, .13, { size: .17 }); pen.line?.([[.08, .25], [.66, .25]], { line: .012 });
      names.forEach((name, i) => {
        const to = WHERE[name], y = .4 + i * .2, ahead = -(to.x - x) * fx - (to.z - z) * fz, right = (to.x - x) * fz - (to.z - z) * fx, a = Math.abs(ahead) > Math.abs(right) ? [0, ahead > 0 ? -1 : 1] : [right > 0 ? 1 : -1, 0];
        pen.arrow([[.11 - a[0] * .055, y - a[1] * .055], [.11 + a[0] * .055, y + a[1] * .055]], { line: .022, tip: .06 });
        pen.text(name, .2, y, { size: .12, align: 'left' }); pen.text(String(Math.round(Math.hypot(to.x - x, to.z - z) / 10) * 10), .7, y, { size: .12, align: 'right' });
      });
    } });
  }

  /* ---------- The yard: where trains are made ---------- */
  /* North of it the store of the station, a long house of brick: on its wall hang the board of the fifth line and what Lena wants. East of it the house of
     the engines, and before that a gantry of iron over the four lines, from which their boards hang. West of it only a fence: nothing throws a
     shadow on the rails. */
  const SLATE = { ground: '#2f4a45', ink: '#fff2cf' }, boards = {};
  house('yard', { ...STORE, ridge: 'x', foot: .9, over: .7, f: { S: [['gate', 27.25, 0, 2.5, 3.2], ['gate', 39.3, 0, 3.2, 3.4], ['dark', 42.4, 3.4, .8, .6]], W: [['win', -35.05, 1.6, 1.1, 1.6], ['dark', -35.05, 5.2, .9, .9]], E: [['gate', -35.05, 0, 2.6, 3.2]] } });
  B.lean(K('yard'), { side: 'S', ...STORE, y: G, u0: FIFTH.x - 3.6 - STORE.x0, u1: FIFTH.x + 3.6 - STORE.x0, deep: .85, h: 3.85, drop: .28 }); B.lean(K('yard'), { side: 'S', ...STORE, y: G, u0: NOTICE.x - 3.1 - STORE.x0, u1: NOTICE.x + 3.1 - STORE.x0, deep: .85, h: 3.85, drop: .28 });
  B.chimney(K('yard'), 24, -36.6, G + 6, G + 8);
  put(T.plaque(6.4, 1.25, 3.35), FIFTH.x, G, FIFTH.z, 0); boards.five = { at: { x: FIFTH.x, y: G + 2.3, z: FIFTH.z + .07 }, face: 0, w: 6.3, h: 2, size: 1.1, fine: 60, ...SLATE };
  put(T.plaque(5.6, 1.3, 3.1, '#5a4636'), NOTICE.x, G, NOTICE.z, 0);
  set(T.stack(4), 42.4, G, -30.6, .2); solids.push(box(41.4, 43.4, -31.5, -29.8, G, G + 1.3, hide)); set(T.crates(), 36, G, -30.9, .3); set(T.barrow(), 41.2, G, -29.4, -2.2); set(T.tools(), 37.2, G, -31.5); set(T.barrel(), 20.3, G, -31.1);
  tag(42.4, G + 1.05, -29.72, 0, 'ΚΑΜΠΟΣ · ΓΙΑ ΤΟ ΒΟΥΝΟ', 1.7);
  for (const [l, z] of [[13.4, -24.5], [14, -7.6]]) put(T.fence(l), 18.8, G, z, E);
  put(T.poppies(), 18.4, G, -3, 1.2); put(T.poppies(1.2), 18.5, G, -21.2, .3); put(T.tuft(), 19.3, G, -14.2);
  /* The gantry: six columns along the ends of the lines. */
  const COLS = [.6, -4.5, -9.3, -14, -16.2, -21.2], MIDZ = -10.3;
  put(T.gantry(22.6, 5.55, COLS.map(z => -(z - MIDZ)).sort((p, q) => p - q)), ENDS + .12, G, MIDZ, E); for (const z of COLS) post(ENDS + .12, z, 6, .2); for (const z of COLS) casts.push({ box: [ENDS, ENDS + .3, z - .15, z + .15], h: 6, most: 11 });
  for (const [id, z] of Object.entries(LINES)) if (id !== 'five') { put(T.plaque(4.6, 3.1, 4.7), ENDS, G, z, Wt); for (const s of [-1.6, 1.6]) put([{ s: block(-.02, .02, 4.82, 5.55, -.02, .02, { size: 0, skip: 'yY' }), m: 'plain', tint: '#3d4a4a', line: false, fine: true }], ENDS + .06, G, z + s); boards[id] = { at: { x: ENDS - .07, y: G + 3.9, z }, face: Wt, w: 4.5, h: 1.5, size: 1, fine: 60, ...SLATE }; }
  /* The house of the engines: two doors as high as an engine, at the ends of the second and the fourth line. */
  house('east', { ...SHED, ridge: 'z', foot: .9, over: .7, f: { W: [['gate', LINES.two, 0, 3.4, 4.4], ['gate', LINES.four, 0, 3.4, 4.4], ['win', -12.8, 2.3, 1.1, 1.6, { bare: true }]], S: [['win', 54.3, 2.3, 1.1, 1.6, { bare: true }], ['win', 58.9, 2.3, 1.1, 1.6, { bare: true }], ['dark', 56.6, 6.7, 1.1, 1.1]] } });
  B.chimney(K('east'), 56.6, -9, G + 8.4, G + 9.8); B.chimney(K('east'), 56.6, -17, G + 8.4, G + 9.8);
  for (const z of [LINES.two, LINES.four]) rails([[ENDS + .8, z], [SHED.x0, z]]);
  set(T.bunker(), 58.4, G, -1.5); wall(56.9, 59.9, -2.8, -.2, G + 1.2, hide); set(T.sleepers(), 53.4, G, -2.2, .1); solids.push(box(52.1, 54.7, -3.1, -.4, G, G + .7, hide));
  for (const [x, z] of [[54.2, -24.6], [59.6, -24.8]]) poplar(x, z, .95);
  /* The tank from which the engines drink, a stork on it, and an old wagon at the end of the line. */
  put(T.tank(), TANK.x, G, TANK.z, E); solids.push(circle(TANK.x, TANK.z, 2.2, G, G + 9)); casts.push({ round: [TANK.x, TANK.z, 2], h: 8 }); put(T.nest(), TANK.x, G + 8.5, TANK.z);
  put(T.wagon(), 59.6, G + .06, LINE); solids.push(box(56.5, 62.7, LINE - 1.3, LINE + 1.3, G, G + 2.4, hide)); casts.push({ box: [56.8, 62.4, LINE - 1.2, LINE + 1.2], h: 2.2 });
  /* The signal and its board, west of the platform. */
  put(T.board(4, 2.5, 3.8), 24.6, G, 7.4, Wt); post(24.6, 5.3, 4); post(24.6, 9.5, 4); boards.signal = { at: { x: 24.53, y: G + 3.15, z: 7.4 }, face: Wt, w: 3.9, h: 1.25, size: .85, fine: 60, ...SLATE };
  put(T.mast(5.2), 25.5, G, 5.6, Wt); post(25.5, 5.6, 5);

  /* ---------- The telegraph ---------- */
  /* It comes over the bridge and up the road, goes into the station at the gable of one wing and out at the other (no pole stands in the yard), and then west
     in the edge of the wheat north of the line. Where it comes in and where it leaves are poles of land/country.js, so that the wire goes on without a gap.
     Every pole has its number: how many are left to the Tower. */
  const mine = WIRED.map((p, i) => [toRegion('k25/plain', { x: p[0], y: p[1], z: p[2] }), i]).filter(([p]) => p.x > -102 && p.x < 104 && p.z < 62), first = mine[0][1], last = mine.at(-1)[1], reg = i => { const p = toRegion('k25/plain', { x: WIRED[i][0], y: WIRED[i][1], z: WIRED[i][2] }); return [p.x, p.y, p.z]; };
  /* [x, y, z, where its plate looks]. As many as the country has here, so that the numbers are the same from far and from near. */
  const OWN = [[44.6, G, 51, Wt], [46.6, G, 23.5, Wt], [20.6, G, 13.5, N], [-6, G, 1, 0], [-38, G, 1, 0], [-70.5, G, 1, 0]], POLES = [...OWN.slice(0, Math.max(0, last - first)), [...reg(last), N]], wires = [];
  POLES.forEach(([x, y, z, face], i) => {
    const a = POLES[Math.max(0, i - 1)], c = POLES[Math.min(POLES.length - 1, i + 1)], n = WIRED.length - (first + i), fx = Math.sin(face), fz = Math.cos(face);
    put(T.pole(), x, y, z, Math.atan2(a[2] - c[2], c[0] - a[0])); post(x, z, 7, .14); casts.push({ box: [x - .1, x + .1, z - .1, z + .1], h: 6, most: 11 });
    put([{ s: block(-.17, .17, 1.62, 1.86, .1, .14, { size: 0 }), m: 'plain', tint: '#2f5fa8', line: false }], x, y, z, face);
    game.writing({ at: { x: x + fx * .15, y: y + 1.74, z: z + fz * .15 }, face, w: .32, h: .22, ground: '#2f5fa8', ink: '#ffffff', fine: 110, text: String(n) });
  });
  const hang = (p, n) => { for (const [k, s] of [5.4, 5.9].entries()) { const a = p[3] === 'wall' ? p[1] + k * .3 : p[1] + s, c = n[3] === 'wall' ? n[1] + k * .3 : n[1] + s, sag = Math.min(1.1, Math.hypot(n[0] - p[0], n[2] - p[2]) / 22), mid = [(p[0] + n[0]) / 2, (a + c) / 2 - sag, (p[2] + n[2]) / 2]; wires.push(p[0], a, p[2], ...mid, ...mid, n[0], c, n[2]); } };
  const INTO = [SX1 + .45, G + 4.45, 12.4, 'wall'], OUT = [SX0 - .45, G + 4.45, 12.4, 'wall'], chain = [reg(first - 1), POLES[0], POLES[1], INTO, null, OUT, ...POLES.slice(2), reg(last + 1)];
  chain.forEach((p, i) => { const n = chain[i + 1]; if (p && n) hang(p, n); });
  for (const [x, , z] of [INTO, OUT]) put([{ s: block(-.06, .06, 4.38, 4.86, -.04, .04, { size: 0 }), m: 'plain', tint: C.white, line: false }], x, G, z);
  const wireMesh = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: '#4a4456' }));
  wireMesh.name = 'plain wires'; wireMesh.matrixAutoUpdate = false; wireMesh.frustumCulled = false; scene.add(wireMesh);

  /* ---------- The road from the bridge ---------- */
  /* A cart of flour for the coast, which waited for the bridge to come down. Poplars on the east side: their shadows lie on the wheat, the west is open to the sun. */
  put(T.cart('sacks'), 45.6, G, 54.6, 2.5); solids.push(circle(45.6, 54.6, 1.3, G, G + 1.4, hide)); tag(45.6 + Math.sin(2.5 + N) * .72, G + 1.08, 54.6 + Math.cos(2.5 + N) * .72, 2.5 + N, 'ΚΑΜΠΟΣ · ΓΙΑ ΤΗΝ ΑΚΤΗ', 1.7, true);
  set(T.barrel(), 47.4, G, 56.6); set(T.sacks(), 46.9, G, 52.4, 1.9);
  for (const [x, z] of [[45.8, 46.4], [46.1, 39.8], [45.6, 33.2], [46, 28]]) poplar(x, z);
  for (const [x, z, t] of [[36.4, 50.4, .2], [36.5, 41, 1.4], [43.6, 36.6, 2], [36.3, 30.2, .7], [36.6, 22.6, 2.6]]) put(T.poppies(), x, G, z, t);
  for (const [x, z, t] of [[33.4, 58.9, 0], [30.6, 59.1, 1], [27.2, 58.9, 2], [44.6, 59, .5], [48, 59.1, 1.7], [51.6, 58.9, 2.4]]) put(T.reeds(), x, G - .1, z, t);
  put(T.telescope(), 36.9, G, 58.3, N); post(36.9, 58.3, 2.4, .2);   /* on the west side of the road: one looks at the sun through it */

  /* ---------- The mills ---------- */
  const rotors = MILLS.map((m, i) => { put(T.mill(), m.x, G, m.z, m.face); solids.push(circle(m.x, m.z, 2.8, G, G + 10)); casts.push({ round: [m.x, m.z, 2.4], h: 9, most: i ? 16 : 9 }); const g = thing(T.rotor(), m.x + Math.sin(m.face) * T.HUB.z, G + T.HUB.y, m.z + Math.cos(m.face) * T.HUB.z, m.face); g.rotation.order = 'YXZ'; g.rotation.z = .4 + i * .5; return g; });
  /* What a miller leaves at his door: sacks, an old stone, a barrel. At the first the barrow he came back with, and his hens. */
  MILLS.forEach((m, i) => { const at_ = (a, r) => [m.x + Math.sin(m.face + a) * r, m.z + Math.cos(m.face + a) * r]; set(T.sacks(), ...[at_(.95, 3.6)[0], G, at_(.95, 3.6)[1]], m.face + .6); set(T.millstone(), ...[at_(-1, 3.1)[0], G, at_(-1, 3.1)[1]], m.face - 1 + N); set(T.barrel(), ...[at_(-1.7, 3.2)[0], G, at_(-1.7, 3.2)[1]]); if (!i) set(T.barrow(), ...[at_(.45, 4.2)[0], G, at_(.45, 4.2)[1]], m.face + 2); });
  tree(-27.6, 26.8, 5.6, 2.3, C.leafDark);

  /* ---------- What the fields leave ---------- */
  /* Two fields are mown: sheaves stand in rows, as they were bound. On the northern one the ricks of last summer and a cart half loaded. */
  for (const [k, m] of MOWN.entries()) for (let i = 0; i < (k ? 5 : 9); i++) { const x = m.x0 + 1.6 + (i % 3) * (k ? 2.6 : 4.6) + (i * 37 % 10) / 14, z = k ? m.z1 - 2 - Math.floor(i / 3) * 2.4 - (i % 3) * .5 : m.z0 + 4.6 + Math.floor(i / 3) * 2.2 + (i * 53 % 10) / 12; if (!PADS.some(p => Math.abs(x - p.x) < p.w / 2 + .7 && Math.abs(z - p.z) < p.d / 2 + .7)) set(T.sheaf(), x, G, z, i * 1.3); }
  for (const [x, z] of [[-33.6, -8.6], [-38.9, -6.6]]) { put(T.rick(), x, G, z, x); solids.push(circle(x, z, 2.1, G, G + 3.5)); casts.push({ round: [x, z, 1.9], h: 3 }); }
  set(T.cart('hay'), -32.6, G, -2.4, .25); solids.push(circle(-32.6, -2.4, 1.3, G, G + 1.6, hide));
  put(T.scarecrow(), -6, G, 13.8, N); post(-6, 13.8, 3, .2);

  /* ---------- The switch, its cabin, and the stop ---------- */
  /* A room of brick for the levers, and over it a cabin of boards with glass all round, from which one sees both lines. A stair of wood goes up its south side. */
  const HX0 = HUT.x - 1.6, HX1 = HUT.x + 1.6, HZ0 = HUT.z - 1.5, HZ1 = HUT.z + 1.5;
  house('hut', { x0: HX0, x1: HX1, z0: HZ0, z1: HZ1, h: 3.1, top: 3.1, ridge: null, solid: false, f: { N: [['win', HUT.x - .2, 1.15, 1.2, 1.5, { bare: true }]], E: [['door', HUT.z + .3, 0, 1.2, 2.45]], W: [['win', HUT.z, 1.15, 1, 1.4]] } });
  house('hut', { x0: HX0 - .3, x1: HX1 + .3, z0: HZ0 - .3, z1: HZ1 + .3, from: 3.1, h: 5.6, top: 7, ridge: 'x', wall: 'plank', tint: '#ecdfc2', foot: 0, corners: false, over: .5, solid: false,
    f: { N: [['panes', HUT.x, 3.95, 3.2, 1.25]], E: [['panes', HUT.z, 3.95, 3, 1.25]], W: [['panes', HUT.z, 3.95, 3, 1.25]], S: [['door', HUT.x - 1.1, 3.14, 1, 2.2, { deep: .1 }], ['panes', HUT.x + .7, 3.95, 1.5, 1.25]] } });
  b.add(block(HX0 - .4, HX1 + .4, G + 3, G + 3.14, HZ0 - .4, HZ1 + .4, { size: 0 }), mat.plain, { tint: '#7a5238', line: true });
  wall(HX0 - .3, HX1 + .3, HZ0 - .3, HZ1 + .3, G + 7.5);
  put([{ s: block(-1, .6, .98, 1.06, -1.95, -1.5, { size: 0 }), m: 'plain', tint: '#c9a07a', line: true }], HUT.x, G, HUT.z);
  /* the stair: boards on two beams, from the east up to the door in the west, and a landing */
  { const z0 = HZ1 + .32, z1 = z0 + .95, xa = HX1 + 1, xb = HUT.x - .5, top = 3.02, l = Math.hypot(xa - xb, top) / 2.4;
    b.add(shape(tri => { const q = (p0, p1, p2, p3, u, v) => { tri([...p0, 0, 0], [...p1, u, 0], [...p2, u, v]); tri([...p0, 0, 0], [...p2, u, v], [...p3, 0, v]); };
      const A0 = [xa, G, z1], A1 = [xa, G, z0], B0 = [xb, G + top, z1], B1 = [xb, G + top, z0], t = .16, a0 = [xa, G - t, z1], a1 = [xa, G - t, z0], b0 = [xb, G + top - t, z1], b1 = [xb, G + top - t, z0];
      q(A1, B1, B0, A0, l, .4); q(a1, a0, b0, b1, .4, l); q(a0, A0, B0, b0, .1, l); q(A1, a1, b1, B1, .1, l);
    }, { flat: true }), mat.plank, { tint: '#b98a62', line: true });
    b.add(block(HX0 - .3, xb, G + top - .12, G + top, z0, z1, { size: 1.6 }), mat.plank, { tint: '#b98a62', line: true }); for (const x of [HX0 - .2, xb, xa - .1]) b.add(block(x - .06, x + .06, G, G + (x === xa - .1 ? 1 : top + 1), z1 - .12, z1, { size: 0, skip: 'y' }), mat.plain, { tint: '#7a5238' });
    b.add(shape(tri => { for (const up of [.95, .5]) { const p = [[xa - .1, G + up, z1 - .06], [xb, G + top + up, z1 - .06], [xb, G + top + up + .08, z1 - .06], [xa - .1, G + up + .08, z1 - .06]]; tri([...p[0], 0, 0], [...p[1], 1, 0], [...p[2], 1, 1]); tri([...p[0], 0, 0], [...p[2], 1, 1], [...p[3], 0, 1]); tri([...p[1], 0, 0], [...p[0], 1, 0], [...p[3], 1, 1]); tri([...p[1], 0, 0], [...p[3], 1, 1], [...p[2], 0, 1]); } }, { flat: true }), mat.plain, { tint: '#7a5238' });
    wall(HX0 - .3, xa, z0, z1, G + 3.2); casts.push({ box: [HX0 - .3, HX1 + .3, HZ0 - .3, z1], h: 5.6, top: 7, ridge: 'x' }); }
  put([{ s: block(-.07, .07, 6.2, 7.9, -.07, .07, { size: 0, skip: 'y' }), m: 'plain', tint: '#3d4a4a', line: true }], HUT.x + 1.1, G, HUT.z - .6); set(T.churn(), HX1 + .5, G, HZ0 + .2); set(T.tools(), HX0 - .25, G, HUT.z + .9, E);
  tree(HUT.x - 2.2, HUT.z + 5.6, 8.4, 3);
  put(T.mast(3), -50.5, G, 5.9, 0); post(-50.5, 5.9, 4);
  b.add(block(STOP.x0, STOP.x1, G - .2, G + .2, STOP.z0, STOP.z1, { size: 1.8 }), mat.pave, { line: true }); lay(STOP.x0, STOP.x1, STOP.z0, STOP.z0 + .5, G + .204, 'stone', { size: 1.6, tint: '#fff4e2' }); solids.push(box(STOP.x0, STOP.x1, STOP.z0, STOP.z1, G - 1, G + .2, { surface: 'stone' }));
  /* The stop: a shelter of boards, open to the line, a bench in it, cans of milk that wait. */
  { const y = G + .2, x0 = -86.6, x1 = -82.2, z0 = 8.25, z1 = 9.75, P_ = (bx, tint = '#dfe6d2', line = true) => b.add(block(...bx, { size: 1.6, skip: 'y' }), mat.plank, { tint, line });
    P_([x0, x1, y, y + 2.7, z1 - .12, z1]); P_([x0, x0 + .12, y, y + 2.7, z0 + .5, z1 - .12]); P_([x1 - .12, x1, y, y + 2.7, z0 + .5, z1 - .12]);
    B.roof(K('stop'), { x0, x1, z0: z0 - .2, z1, y, h: 2.7, top: 3.45, ridge: 'x', over: .35 }); for (const x of [x0 + .08, x1 - .08]) B.post(K('stop'), x, z0, y, y + 2.6, .07, C.green);
    set(T.bench(3), (x0 + x1) / 2, y, 9.3, N); wall(x0, x1, z1 - .3, z1, G + 3.4); post(x0 + .08, z0, 3.6); post(x1 - .08, z0, 3.6); casts.push({ box: [x0, x1, z0, z1], h: 2.7, top: 3.4, ridge: 'x' });
    b.add(B.frame('W', x0, x1, z0, z1, y).quad(.55, 1.05, 1.2, 1.9, .02, at.paper), mat.sheet, {});
    for (const [x, z] of [[-80.9, 9.2], [-80.3, 9.35], [-80.55, 8.7]]) set(T.churn(), x, y, z); set(T.trolley(), -73.6, y, 9, -.2); }
  put(T.board(2.4, 2.4, 2.95), -76, G + .2, 9.5, N); post(-77.3, 9.5); post(-74.7, 9.5); game.writing({ at: { x: -76, y: G + 2.875, z: 9.43 }, face: N, w: 2.3, h: .45, ground: C.slate, ink: '#fff2cf', fine: 90, text: 'ΣΤΑΣΗ ΣΙΛΟ' });
  /* Round the floors: sheaves at their corners, and the roller that made them hard. */
  for (const [x, z] of [[-66.6, 9.2], [-49.4, 26.6], [-84.3, 26.6], [-66.6, 45.6], [-49.3, 45.4]]) set(T.sheaf(), x, G, z, x);
  set(T.roller(), -67.3, G, 27.6, 1.2); set(T.tools(), -84.6, G, 12.4, E);

  /* ---------- The silo, the box, the dovecote ---------- */
  put(T.silo(), SILO.x, G, SILO.z); solids.push(circle(SILO.x, SILO.z, SILO.r + .1, G, G + 18), box(SILO.x + 4.4, SILO.x + 5.95, SILO.z - 1.55, SILO.z + 1.55, G, G + 3.4, hide)); casts.push({ round: [SILO.x, SILO.z, SILO.r], h: 12 });
  put(T.board(2.6, 1.2, 3.2, '#2b3a36'), -74.4, G, -30.2, E); post(-74.4, -31.6); post(-74.4, -28.8);
  put(T.stack(3), -74, G, -37.4, .4); solids.push(box(-74.9, -72.9, -38.2, -36.7, G, G + .9, hide)); set(T.sacks(), -75.4, G, -39.4, 2.1);
  put(T.box(), CRATE.x, G, CRATE.z, .08); wall(CRATE.x - .9, CRATE.x + .9, CRATE.z - .9, CRATE.z + .9, G + 1.8);
  put(T.dovecote(), COTE.x, G, COTE.z); post(COTE.x, COTE.z, 4, .2); casts.push({ box: [COTE.x - .9, COTE.x + .9, COTE.z - .5, COTE.z + .5], h: 4 });
  /* A wagon on the siding under the lift, a barrow at the porch, and poplars against the north wind. */
  { const [ax, az] = SIDING.at(-2), [bx, bz] = SIDING.at(-1), x = ax + (bx - ax) * .42, z = az + (bz - az) * .42; put(T.wagon(), x, G + .06, z, Math.atan2(-(bz - az), bx - ax)); solids.push(circle(x, z, 2.2, G, G + 2.4, hide)); casts.push({ round: [x, z, 1.6], h: 2 }); }
  set(T.barrow(), -75.6, G, -31.6, 1.2); set(T.barrel(), SILO.x + 4.1, G, SILO.z + 2.6);
  for (const x of [-66.4, -61.8, -57.2, -52.6]) poplar(x, -49.8 + (x % 2) * .3);

  /* ---------- Lanterns of the road ---------- */
  /* On the post of each a plate that says what one practises there, written on both sides: towards the road and towards the small floor where one stands. */
  const glowBox = new THREE.BoxGeometry(.46, .56, .46), glowMat = new THREE.MeshBasicMaterial({ color: '#ffe9a0' }), plates = [], PW = 1.06, PH = .64;
  const lamps = LANTERNS.map(([x, z], i) => {
    const y = i < 2 ? PLATFORM.y : G; put(T.lantern(), x, y, z); post(x, z, y + 3, .14);
    if (i > 1) put(T.plate(PW, PH, 2.2), x, y, z, i < 10 ? 0 : E);
    plates.push(i < 2 ? [] : (i < 10 ? [0, N] : [E, Wt]).map(face => ({ at: { x: x + Math.sin(face) * .086, y: y + 2.2 - PH / 2, z: z + Math.cos(face) * .086 }, face, w: PW - .06, h: PH - .06, ground: '#f6e6c6', ink: C.ink, fine: 100 })));
    const m = new THREE.Mesh(glowBox, glowMat); m.position.set(x, y + 2.75, z); m.visible = false; scene.add(m); return m;
  });
  /* Out, a lantern has its cable down to the ground. Burning, the cable hangs in a knot under the lamp (docs/world.md). */
  const cableAt = ([x, z], i) => { const y = i < 2 ? PLATFORM.y : G; return [x + .07, y + 2.5, z, x + .09, y + .34, z, x + .09, y + .34, z, x + .7, y + .03, z - .25]; };
  const cables = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(LANTERNS.flatMap(cableAt), 3)), new THREE.LineBasicMaterial({ color: C.ink }));
  cables.name = 'plain cables'; cables.matrixAutoUpdate = false; cables.frustumCulled = false; scene.add(cables);
  const knotShape = T.knot(), knots = LANTERNS.map(([x, z], i) => { const g = thing(knotShape, x + .1, (i < 2 ? PLATFORM.y : G) + 2.22, z); g.visible = false; return g; });
  /* The same for the signal and for the switch, on the pole each of them is wired to. */
  const KNOTS = { signal: POLES[2], switch: POLES[4] }, machineKnots = Object.fromEntries(Object.entries(KNOTS).filter(([, p]) => p).map(([id, p]) => { const g = thing(knotShape, p[0] + .13, p[1] + 2.5, p[2] + .05); g.scale.setScalar(1.5); g.visible = false; return [id, g]; }));

  /* ---------- What moves ---------- */
  /* The train: the engine in front, looking west. */
  const cars = [[T.engine(), -WAGON.long * 1.5], [T.coach(), -WAGON.long * .5], [T.open(), WAGON.long * .5], [T.wagon(), WAGON.long * 1.5]], OPENCAR = WAGON.long * .5;
  const train = thing(cars.flatMap(([parts, x]) => parts.map(p => ({ ...p, s: placed(p.s, pose(x, 0, 0)) }))), TRAIN.x, G + .06, LINE);
  const trainBook = thing(T.book(), OPENCAR + .65, WAGON.seat, .7, .5, train), trainSolid = (x, o = {}) => box(x - WAGON.long * 2 - .2, x + WAGON.long * 2 + .2, LINE - 1.3, LINE + 1.3, G, G + 3.4, { cam: false, ...o });
  /* Steam and smoke: lumps with light on them, that rise and grow in steps. Five for the engine, three for the stove of the station. */
  const puff0 = thing(T.puff(), 0, -9, 0), puffs = Array.from({ length: 8 }, (_, i) => { const g = i ? puff0.clone() : puff0; if (i) scene.add(g); g.visible = false; return g; });
  let trainAt = { where: 'stuck', k: 1 }, trainBody = trainSolid(TRAIN.x), steam = 0;
  solids.push(trainBody);
  /* The signal of the station and the lamp of the switch: red until told. */
  const RED = new THREE.Color('#e8402c'), GREEN_ = new THREE.Color('#58d27a'), lampGeo = new THREE.BoxGeometry(.3, .3, .3);
  const light = (x, y, z) => { const m = new THREE.Mesh(lampGeo, new THREE.MeshBasicMaterial({ color: RED })); m.position.set(x, y, z); scene.add(m); return m; };
  const arm = thing([{ s: block(-.07, 1.5, -.12, .12, -.03, .03, { size: 0 }), m: 'plain', tint: C.red, line: true }, { s: block(1.1, 1.3, -.12, .12, -.04, .04, { size: 0 }), m: 'plain', tint: C.white, line: false }], 25.32, G + 4.9, 5.6, Wt);
  const signalLamp = light(25.24, G + 4.2, 5.6), switchLamp = light(-50.5, G + 2.55, 6.1), blade = thing([{ s: block(-3, 0, 0, .06, -.07, .07, { size: 0 }), m: 'plain', tint: '#fff1b8', line: false }], -45.6, G + .05, LINE - .72);
  let armTo = 0, bladeTo = 0;
  /* Three levers: a foot and a handle that goes down and comes back. */
  const LEVERS = { signal: [25.6, 8.9, G], board: [21.4, -22.8, G], switch: [-49, 9.2, G] }, levers = {};
  for (const [id, [x, z, y]] of Object.entries(LEVERS)) { put([{ s: block(-.22, .22, 0, .3, -.16, .16, { size: 0 }), m: 'plain', tint: '#4b3a4c', line: true }], x, y, z); const h = thing([{ s: block(-.05, .05, 0, 1.15, -.05, .05, { size: 0 }), m: 'plain', tint: C.brass, line: true }, { s: block(-.09, .09, 1.1, 1.32, -.09, .09, { size: 0 }), m: 'plain', tint: C.red, line: true }], x, y + .2, z); h.rotation.x = -.45; levers[id] = { h, t: 9 }; post(x, z, y + 1, .25); }
  /* The cable of the signal: from its socket up to the nearest pole. */
  const cable = new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 9 }, (_, i) => { const t = i / 8; return [18 + 2.6 * t, G + .4 + 5.5 * t - Math.sin(t * Math.PI) * 1.2, 8.6 + (13.5 - 8.6) * t]; }).flat(), 3)), new THREE.LineBasicMaterial({ color: C.ink }));
  cable.visible = false; scene.add(cable);
  /* Sacks through the door of the silo, pigeons into the dovecote. */
  const sackMesh = thing(T.sack(), 0, -9, 0), sackQueue = [], DOOR = { x: SILO.x + 5.9, z: SILO.z };
  let sackNow = null;
  const birds = Array.from({ length: 5 }, (_, i) => { const g = thing(T.bird(i === 4 ? '#a9a3b8' : '#8d8fa6'), 0, -9, 0, N); g.scale.setScalar(1.25); return g; }), HOLE = [0, 2, 3, 1, 2];
  let flockAt = -1;
  const perch = i => { const h = T.HOLES[HOLE[i]], side = i === 4 ? .08 : i === 1 ? -.08 : 0; return { x: COTE.x + h.x + side, y: G + h.y - .3, z: COTE.z + h.z - .02 }; };
  /* Who lives here without a word: three hens at the first mill, two ducks under the bridge, a stork on the tank, three swallows over the fields. */
  const YARD0 = { x: MILLS[0].x + 3.4, z: MILLS[0].z + 2.6 }, hens = ['#e8dcc8', '#b9683a', '#e8dcc8'].map((tint, i) => ({ g: thing(T.hen(tint), YARD0.x + i * .8, G, YARD0.z - i * .6, i * 2), x: YARD0.x + i * .8, z: YARD0.z - i * .6, tx: YARD0.x, tz: YARD0.z, wait: 1 + i, q: i * 7.3 }));
  const ducks = [0, 1].map(i => thing(T.duck(), 31 + i * 1.6, .47, 63.2 + i * .9, E)), stork = thing(T.stork(), TANK.x + .1, G + 8.74, TANK.z, 2.2);
  const swallow = () => [{ s: shape(tri => { const p = [[0, 0, -.16], [-.3, .04, .1], [0, 0, .02], [.3, .04, .1], [0, -.02, .26]]; tri([...p[0], 0, 0], [...p[1], 0, 1], [...p[2], 1, 1]); tri([...p[0], 0, 0], [...p[2], 1, 1], [...p[3], 1, 0]); tri([...p[0], 0, 0], [...p[2], 1, 1], [...p[1], 0, 1]); tri([...p[0], 0, 0], [...p[3], 1, 0], [...p[2], 1, 1]); tri([...p[2], 0, 0], [...p[1], 0, 1], [...p[4], 1, 1]); tri([...p[2], 0, 0], [...p[4], 1, 1], [...p[1], 0, 1]); }, { flat: true }), m: 'plain', tint: '#2a2a44', line: false }];
  const swallows = [[-2, 17, 8, 0], [30, 34, 11, 2]].map(([x, z, r, q]) => ({ g: thing(swallow(), x, G + 4, z), x, z, r, q }));
  /* Books, and the ribbon and the notice that are written. */
  const BOOKS = { expressions: thing(T.book(), 45, PLATFORM.y + .47, 9.9, .4), guessing: thing(T.book(), HUT.x - .5, G + 1.06, HUT.z - 1.72, -.3), closure: trainBook, pumping: thing(T.book(), COTE.x - .6, G, COTE.z + .5, .9) };
  const written = {}, SIGNS = { board: { at: { x: NOTICE.x, y: G + 2.2, z: NOTICE.z + .07 }, face: 0, w: 5.4, h: 1.65, fine: 80, ground: '#f6ead2', ink: C.ink }, crate: { at: { x: CRATE.x + .92, y: G + 1, z: CRATE.z - .07 }, face: E + .08, w: 1.6, h: 1, fine: 110, ground: '#f6ead2', ink: C.ink } };
  let ribbon = null, millsOn = false, spin = 0, seen = -1;

  const shade = createShade(casts, { area: [X0, 72, Z0, EDGE.south], heightAt, cell: CELL });
  scene.add(b.build(), shade.mesh);
  /* The small things: one group for each site, shown while somebody is within its reach. */
  const fine = Object.entries(sites).map(([id, k]) => { const g = k.build(); g.name = `near ${id}`; g.visible = false; scene.add(g); for (const t of labels[id] ?? []) t.show(false); return { g, at: SITES[id], labels: labels[id] ?? [] }; });
  const world = { solids, floor: G, surface: floor => floor?.surface ?? (floor?.tag === 'disc' ? 'bronze' : 'soil') };
  const lightAt = (x, z) => shade.at(x, z);

  /* ---------- Where things are ---------- */
  const P = (x, z, yaw = 0, y = G) => ({ x, y, z, yaw });
  const points = {
    telescope: P(37.9, 58.3, Wt), clock: P(40, 15.6, N), millDoor: P(MILLS[0].x + Math.sin(MILLS[0].face) * 3.2, MILLS[0].z + Math.cos(MILLS[0].face) * 3.2, MILLS[0].face + N),
    grannyDoor: P(41.2, 15.9, 0), grannyYard: P(33.4, 7.3, E, PLATFORM.y), grannySignal: P(21.6, 11.2, N), grannyBoard: P(21, -27.2, E), grannySwitch: P(-47, 10.6, 0), grannyBack: P(-49.4, 31.6, Wt), grannySilo: P(-61, -24.4, 0), grannyCrate: P(-71.4, -45, Wt), grannyTrain: P(-77.4, 7.6, N, G + .2),
    lenaYard: P(36.2, 7, 0, PLATFORM.y), lenaSignal: P(23.2, 10.2, Wt), lenaBoard: P(23.2, -22.2, 0), marina: P(HUT.x + .5, HUT.z - 2.5, 0), marinaBack: P(-49.4, 34.4, Wt), tasos: P(-72.6, -36.2, E), tasosCrate: P(-72, -41.4, 0),
    desk: P(22.4, LINES.five, E), boardLever: P(LEVERS.board[0], LEVERS.board[1], N), signalLever: P(LEVERS.signal[0], LEVERS.signal[1], N), switchLever: P(LEVERS.switch[0], LEVERS.switch[1], N),
    crate: P(CRATE.x + 1.5, CRATE.z, Wt), blackboard: P(-73.1, -30.2, Wt), dovecote: P(COTE.x, COTE.z + .9, N), train: P(TRAIN.stop + OPENCAR, LINE, N),
    bookExpressions: P(45, 9.9, 0, PLATFORM.y + .47), bookGuessing: P(HUT.x - .5, HUT.z - 1.72, 0, G + 1.06), bookClosure: P(TRAIN.x + OPENCAR + .65, LINE + .7, 0, G + WAGON.seat), bookPumping: P(COTE.x - .6, COTE.z + .5),
    lanterns: LANTERNS.map(([x, z], i) => P(x, z, 0, i < 2 ? PLATFORM.y : G)),
    carter: P(49.1, 13.4, Wt), miller: P(MILLS[0].x + Math.sin(MILLS[0].face + .75) * 3.5, MILLS[0].z + Math.cos(MILLS[0].face + .75) * 3.5, MILLS[0].face + .3), mistress: P(42.2, 7.2, N, PLATFORM.y),
    scarecrow: P(-6, 12.9, 0), tank: P(TANK.x - 2.6, TANK.z + 1.4, E), shed: P(39.3, -30.6, N), sackCart: P(44.4, 55.3, E),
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
  const wired = () => { const p = cables.geometry.attributes.position; LANTERNS.forEach((l, i) => { const on = lamps[i].visible, v = cableAt(l, i); for (let k = 0; k < 4; k++) p.setXYZ(i * 4 + k, v[k * 3], on ? -9 : v[k * 3 + 1], v[k * 3 + 2]); knots[i].visible = on; }); p.needsUpdate = true; };

  return {
    scene, world, lightAt, points, boards, plates, floors: FLOORS, pads: PADS,
    spawn: { x: 40, y: G, z: 62.6, yaw: N, look: N + .72, pitch: .06 }, exit: { x: 40, z: 67.4, w: 4.4, d: 5.8 },
    sign(id, lines = []) { const s = SIGNS[id], text = lines.join('\n'); if (!s) return; if (written[id]) written[id].set(text).show(!!text); else if (text) written[id] = game.writing({ ...s, text }); },
    signal(green) { armTo = green ? .9 : 0; signalLamp.material.color.copy(green ? GREEN_ : RED); if (machineKnots.signal) machineKnots.signal.visible = !!green; },
    lever(id) { if (levers[id]) levers[id].t = 0; },
    wire(id, on) { if (id === 'signal') cable.visible = !!on; },
    junction(to) { bladeTo = to === 'silo' ? -.12 : 0; switchLamp.material.color.copy(to === 'silo' ? RED : GREEN_); if (machineKnots.switch) machineKnots.switch.visible = to !== 'silo'; },
    knots(on = {}) { for (const [id, g] of Object.entries(machineKnots)) if (id in on) g.visible = !!on[id]; },
    train(where = 'stuck', k = 1) { trainAt = { where, k: Math.max(0, Math.min(1, k)) }; placeTrain(); },
    coaches() { const g = new THREE.Group(), all = train.clone(); all.position.set(0, .06, OPENCAR + .65); all.rotation.y = Math.PI / 2; all.visible = true; g.add(all); return g; },
    mills(on) { millsOn = !!on; },
    lantern(i, on) { if (lamps[i]) { lamps[i].visible = !!on; wired(); } },
    flock(go = true, { now = false } = {}) { flockAt = go ? (now ? 99 : 0) : -1; },
    sack(dir) { sackQueue.push(dir === 'out' ? -1 : 1); },
    crate(word) { ribbon?.remove(); ribbon = null; if (word) { const n = [...word].length, w = Math.min(1.7, .2 + n * .1); ribbon = game.writing({ at: { x: CRATE.x + .93, y: G + 1.62, z: CRATE.z - .07 }, face: E + .08, w, h: .2, ground: '#fff8ea', ink: C.ink, text: word }); } },
    book(id, there) { if (BOOKS[id]) BOOKS[id].visible = !!there; },
    update(dt, time, who) {
      far.tick(time); wheat.tick(time); look.wind(time);
      const hx = who?.x ?? game.hero?.x ?? 40, hz = who?.z ?? game.hero?.z ?? 60, tick = Math.floor(time * 4);
      /* What is small is there only for whoever is near it. Looked at four times a second. */
      if (tick !== seen) { seen = tick; for (const f of fine) { const d = Math.hypot(hx - f.at[0], hz - f.at[1]), on = d < f.at[2] + (f.g.visible ? 5 : 0); if (on !== f.g.visible) { f.g.visible = on; for (const t of f.labels) t.show(on); } } }
      const went = !!game.shared?.lit?.train; goods.visible = !went; goodsTag.show(!went); stoneGoods.visible = went; stoneTag.show(went);
      spin += ((millsOn ? .7 : 0) - spin) * Math.min(1, dt * .6); rotors.forEach((r, i) => { r.rotation.z += spin * dt * (1 - i * .08); });
      arm.rotation.z += (armTo - arm.rotation.z) * Math.min(1, dt * 5); blade.rotation.y += (bladeTo - blade.rotation.y) * Math.min(1, dt * 8);
      for (const l of Object.values(levers)) { if (l.t < 9) l.t += dt; const k = l.t < .25 ? l.t / .25 : Math.max(0, 1 - (l.t - .6) / .5); l.h.rotation.x = -.45 + Math.min(1, k) * 1.1; }
      /* Steam of an engine that goes, smoke of a stove that burns: puffs that rise and drift east with the wind, in steps. */
      const step = Math.floor(time * 6) / 6;
      puffs.forEach((p, i) => {
        const mine = i < 5, t = (step * (mine ? .5 : .22) + (mine ? i / 5 : (i - 5) / 3)) % 1; p.visible = mine ? steam > 0 && train.visible : Math.hypot(hx - 40, hz - 12) < 90;
        if (!p.visible) return;
        if (mine) { p.position.set(train.position.x - WAGON.long * 1.5 - 2.1 + t * 5, G + 4.3 + t * 5, LINE + Math.sin(i * 2.1) * .3); p.scale.setScalar(.7 + t * 1.9); }
        else { p.position.set(37.4 + t * t * 3.4, G + 9.9 + t * 3.2, 11.4 + Math.sin(i * 1.7) * .15); p.scale.setScalar(.35 + t * .8); }
        p.rotation.y = i * 1.3 + Math.floor(t * 4) * .5;
      });
      if (!sackNow && sackQueue.length) sackNow = { dir: sackQueue.shift(), t: 0 };
      sackMesh.visible = !!sackNow;
      if (sackNow) { sackNow.t += dt / .32; const t = Math.min(1, sackNow.t), u = sackNow.dir > 0 ? t : 1 - t; sackMesh.position.set(DOOR.x + 2.2 - u * 2.6, G + .5 + Math.sin(t * Math.PI) * .5, DOOR.z); if (sackNow.t >= 1) { sackNow = null; sackMesh.position.y = -9; } }
      if (flockAt >= 0) flockAt += dt;
      birds.forEach((g, i) => {
        const t = flockAt < 0 ? -1 : Math.max(0, Math.min(1, (flockAt - .3 - i * .85) / 1.1)), to = perch(i);
        g.visible = t > 0; if (t <= 0) { g.position.y = -9; return; }
        const e = 1 - (1 - t) ** 2, from = { x: to.x - 9 + i * 4, y: to.y + 6 + i, z: to.z + 9 };
        g.position.set(from.x + (to.x - from.x) * e, from.y + (to.y - from.y) * e + Math.sin(t * Math.PI) * (t < 1 ? .6 : 0) + (t < 1 ? Math.abs(Math.sin(time * 18)) * .08 : 0), from.z + (to.z - from.z) * e);
      });
      /* Hens: a few steps, then they peck. Only while somebody can see them. */
      const henSeen = Math.hypot(hx - YARD0.x, hz - YARD0.z) < 46, beat = Math.floor(time * 8);
      for (const [i, n] of hens.entries()) {
        n.g.visible = henSeen; if (!henSeen) continue;
        if (n.wait > 0) { n.wait -= dt; n.g.rotation.x = (beat + i) % 4 < 2 && n.wait < 1.6 ? .75 : 0; if (n.wait <= 0) { const a = (n.q += 2.4), r = .4 + (Math.sin(a * 1.7) + 1) * .7; n.tx = YARD0.x + Math.cos(a) * r; n.tz = YARD0.z + Math.sin(a) * r * .7; } continue; }
        const dx = n.tx - n.x, dz = n.tz - n.z, d = Math.hypot(dx, dz); n.g.rotation.x = 0;
        if (d < .08) { n.wait = 1.2 + (Math.sin(n.q) + 1) * 1.4; continue; }
        n.x += dx / d * Math.min(d, dt * .7); n.z += dz / d * Math.min(d, dt * .7); n.g.rotation.y = Math.atan2(-dx, -dz); n.g.position.set(n.x, G + (beat % 2 ? .03 : 0), n.z);
      }
      ducks.forEach((g, i) => { g.visible = hz > 28; if (g.visible) { const t = step * .05 + i * .4, x = 30.5 + i * 1.5 + Math.sin(t) * 4; g.position.set(x, .46 + (beat + i) % 4 * .008, 63.2 + i * .9 + Math.sin(t * 2.3) * .5); g.rotation.y = Math.cos(t) > 0 ? -E : E; } });
      stork.visible = Math.hypot(hx - TANK.x, hz - TANK.z) < 90; if (stork.visible) stork.rotation.y = 2.2 + Math.round(Math.sin(time * .23) * 2) * .5;
      for (const s of swallows) { const a = step * .9 + s.q, x = s.x + Math.cos(a) * s.r, z = s.z + Math.sin(a * 2) * s.r * .45; s.g.position.set(x, G + 3.4 + Math.sin(a * 3) * 1.3, z); s.g.rotation.y = Math.atan2(Math.sin(a) * s.r, -Math.cos(a * 2) * s.r * .9); s.g.scale.y = beat % 2 ? 1 : -1.6; }
    }
  };
}
