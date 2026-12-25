/* The land of the plateau (docs/places/plateau.md, 5 and 6): the upper station of the cable car (the same as that of the mountain), the straight
   road with its ten dark lamps to the gate of the Tower, the Archive beside it with its yard, its office and the hall of the shelves, the guard
   post, the clock that stopped at 7:12, the field of old tapes, the wall with the great gate, the steps behind it and the inner door, which is the
   gate of k25/tower. Flat ground at y 0 (behind the gate ten steps up to y 2), what is solid, and everything that stands there except the machines
   (land/strip.js, pair.js, wall.js) and the people. How it looks: look.js. The things themselves: props.js. x east, z south, y up.
   The Tower and the sun are due west, at the end of the road. All that is far is land/country.js.

     const room = createRoom(game)        index.js: { scene: room.scene, world: room.world, lightAt: room.lightAt, spawn: room.spawn, … }
       room.scene  room.world { solids, surface, floor }  room.lightAt(x, z)   room.far (createCountry: far.point('tower'), far.sun(k))
       room.update(dt, time, who)         every frame: whatever moves here moves by itself, to where the calls below send it. who: the hero (the hall of the
                                          shelves is only drawn when he is in it or before its door)
       room.spawn  { x, y, z, yaw, look, pitch }   on foot out of the west end of the upper station at (59.6, 0), looking west along the road
       room.spawns { station, tower, strip, post, shelves, gate }   tower: on the landing before the inner door, looking east, for whoever comes from k25/tower
       room.exits  { mountain: { x, z, w, d }, tower: { x, z, w, d } }   the hall of the station (back into k25/mountain, where the cabin is), and the inner door

   WHERE THINGS ARE   room.points, each { x, y, z } and yaw where somebody who stands there looks. y: the ground, or the thing itself if hands go there
       arrive telescope                       telescope (72.4, −11): where one stands to look through it, east over the quarry, the plain and the bay
       granny { station, yard, strip, table, road, post, switch, lamp1, lamp2, door, shelves, wall, gate, desk, inner }   where she stands in each moment
       pavlos { strip, small, office, door, shelves, wall }      xenia { window, gate, desk }   window: inside the guard post, behind its open window
       office bookTuring · sill tray switch bookRecursive · clock cart cartStation slabs signStation signGate
       door trolley lever shelf[0 … 11] bookCountable      the hall of the shelves. shelf[i]: where one stands before pigeon-hole i (0 is next to the door)
       gateway stairs inner                   the middle of the great gate, the foot of the ten steps behind it, the middle of the inner door (y 2)
       tower sun peak quarry plain coast lighthouse      far away, at their true place, for the telescope and s.look
     room.sights    [{ from, at }…] three pictures for s.look on arriving: the road to the gate with the Tower before the sun, the yard of the Archive, the guard post
     room.machines  the ground that is kept free for each machine, as options for it:
                    strip  { at, face, cells, length, board, post }   A, in the yard: its ▷ at (44, −11), and it goes EAST. It ends in a low arch in the east wall of the yard
                    small  { at, face }                               the two squares of Pavlos, beside it
                    lights { at, face, cells, length, board, post }   B, along the south edge of the road. It goes on through the great gate, under its bars
                    gate   { at, face, strips }                       Γ: the desk at (−36, −.7). Both tapes end in low arches in the feet of the gate towers (z ±5)
                    wall   { at, face }                               Δ, on the north wall of the hall of the shelves, looking south
     room.lanterns  [22 of { x, y, z, face, group: 'yard' | 'road' | 'shelves' | 'gate' | 'red', pad: { x, z, r } }] in the order of plateau.md, 8. The lantern
                    stands there (I build it, dark). Its little machine goes on the paved round `pad`, on the side `face` looks to
     ROAD HALL ARCHIVE SHELVES YARD POST GATE INNER LIGHTS stepY(x)    the measures, without a picture (the tests read them)

   WHAT MOVES   each call starts a movement that update() finishes, and returns room. With { now: true } as the last argument it is there at once.
                Nothing here plays a sound or remembers anything.
       room.lights(n)                0 to 10: so many lamps of the road burn, counted from the guard post towards the gate. They come on one by one.
                                     true: all ten, and the two lamps of the gate. room.lit: how many burn at this moment
       room.windows(on)              the windows of the Archive are lit from inside
       room.switch('locked' | 'free' | 'on')     the switch of the lights on the wall of the guard post: its handle is up under a padlock, up, or down
       room.cover(there, { at })     the tarpaulin over the board of machine A. at: { x, z, w, h, face } if the board is not where room.machines.strip.board has it
       room.gate(open)               the two leaves of bars of the great gate. Shut, it is solid (barrier 'gate')
       room.inner(open)              the two bronze leaves of the inner door. Shut: barrier 'inner'
       room.clock(run)               false: it stands at 7:12. true: it goes
       room.cart('road' | 'station') the handcart with the rolls of ribbon: in the middle of the road at (12, 0), or beside the upper station
       room.slabs(there)             the cut stone from the mountain, beside the station
       room.lantern(i, on)           one of the 22
       room.book(id, there)          'turing' (open on the desk of the office) 'recursive' (the sill of the guard post) 'countable' (pigeon-hole 7)
       room.shelf(i, word)           pigeon-hole i (0 … 11) holds the ribbon with this word ('' is ε). null: it is empty. In the beginning each holds its word
       room.trolley(words)           the ribbons that lie on the trolley of Pavlos, at most three. []: none

   NOT AS docs/places/plateau.md HAS IT
       The upper station is where k25/mountain builds it, so that nothing jumps when one walks through: its hall is x 61 to 69 and its deck 69 to 78.
       One comes out at (59.6, 0), and room.exits.mountain is the hall itself. The telescope stands on the rim north of the deck, at (73.4, −11).
       The tape of machine A goes east, from its ▷ at (44, −11): a tape is read from left to right with its board behind it (land/strip.js), and here
       the reader has to look north, so that whoever arrives sees Pavlos on the tape and the board behind him, and not the back of a board 10 m wide.
       The board is at (50.5, −14.4) and looks south. The tapes of the lights and of the gate go west, as the design has them.
       The guard post is x 34.6 to 38.6, z 3.7 to 7.3, its sill at z 3.4. The rail of the telegraph poles runs through the field, at z 20.
       Behind the great gate there are ten steps (x −50.6 to −53.6), not a slope: the leaves of the inner door need level ground to swing over.
       The great gate is 7 m wide (z ±3.5) and its leaves are bars, so that the tape of the lights (z 1.75 to 3.25) goes through under them.
       Signposts have no arrows: everything they name lies straight on along the road. */
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { dice } from '../../../engine/paint.js';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, placed, pose, shape } from '../../../engine/shapes.js';
import { createCountry } from '../land/country.js';
import { C, bake, createLook } from './look.js';
import { ROADLAMP, createProps } from './props.js';

const TAU = Math.PI * 2, W = -Math.PI / 2, E = Math.PI / 2, N = Math.PI, S = 0;
/* ---------- The measures (docs/places/plateau.md, 5) ---------- */
export const ROAD = { x0: -50, x1: 64, z0: -2, z1: 1.7 };
export const HALL = { x0: 61, x1: 69, z: 5, deck: 78, notch: 74.8 };
export const ARCHIVE = { x0: 2, x1: 40, z0: -24, z1: -8, h: 5.4, office: { x0: 35.6, z0: -19.5, z1: -12.5, h: 3.5 } };
export const SHELVES = { x0: -14, x1: 2, z0: -24, z1: -8, h: 8, t: .4, door: [-7.4, -4.6], doorH: 3.4 };
export const YARD = { x0: 42, x1: 62, z0: -24, z1: -6 };
export const POST = { x0: 34.6, x1: 38.6, z0: 3.7, z1: 7.3, h: 3, window: [35.5, 37.7] };
export const GATE = { x: -50, w: 3.5, h: 7.6, wall: 22 }, INNER = { x: -57.6, w: 3.4, h: 6.2, y: 2 }, STEPS = { x: -50.6, n: 10, run: .3, rise: .2, z: 5 };
export const LIGHTS = Array.from({ length: 10 }, (_, i) => ({ x: i < 8 ? +(28 - 7.35 * i).toFixed(1) : i === 8 ? -40.8 : -46.2, z: -3 }));   /* none of them between the desk of the gate and the camera before it */
export const WORDS = ['', 'a', 'b', 'aa', 'ab', 'ba', 'bb', 'aaa', 'aab', 'aba', 'abb', 'baa'];
/** How high one stands behind the great gate at x. */
export const stepY = x => x >= STEPS.x ? 0 : Math.min(STEPS.n, Math.floor((STEPS.x - x) / STEPS.run) + 1) * STEPS.rise;
export const MACHINES = {
  strip: { at: { x: 44, y: 0, z: -11 }, face: N, cells: 12, length: 13, board: { x: 50.5, z: -14.4, face: S }, post: { x: 44.2, z: -14.3, face: S } },
  small: { at: { x: 57.8, y: 0, z: -13.4 }, face: N },
  lights: { at: { x: 34, y: 0, z: 2.5 }, face: S, cells: 14, length: 56, board: { x: 27.8, z: 6.1, face: N }, post: { x: 32.5, z: 5.3, face: N } },
  gate: { at: { x: -36, y: 0, z: -.7 }, face: Math.PI * 1.5, strips: [{ x: -32.6, z: 5 }, { x: -32.6, z: -5 }] },
  wall: { at: { x: -6, y: 0, z: SHELVES.z0 + SHELVES.t + .05 }, face: S }
};

const flatTop = ([x0, x1, z0, z1], y, size = 4) => shape(tri => { const v = (x, z) => [x, y, z, x / size, -z / size]; tri(v(x0, z1), v(x1, z1), v(x1, z0)); tri(v(x0, z1), v(x1, z0), v(x0, z0)); }, { flat: true });
const disc = (x, y, z, r, size = 4, n = 14) => shape(tri => { for (let i = 0; i < n; i++) { const a = i / n * TAU, c = (i + 1) / n * TAU, p = [x + Math.cos(a) * r, z + Math.sin(a) * r], q = [x + Math.cos(c) * r, z + Math.sin(c) * r]; tri([x, y, z, x / size, -z / size], [q[0], y, q[1], q[0] / size, -q[1] / size], [p[0], y, p[1], p[0] / size, -p[1] / size]); } }, { flat: true });

export function createRoom(game) {
  const scene = new THREE.Scene(), { mat, T, M } = createLook(), Q = createProps(), solids = [], hide = { cam: false }, rnd = dice(29);
  const far = createCountry('k25/plateau', { scene, lit: () => game.shared?.lit });
  const world = { solids, floor: 0, surface: floor => floor?.surface ?? 'soil' }, room = {};

  /* What stands still is one picture for each third of the road, so that whatever is behind one's back is not drawn. Thin things (poles, lamps,
     rails) do not stop the camera, and go away in squares where they would stand right before the lens. */
  const lands = {}, slim = batch(bake), landOf = x => x > 24 ? 'east' : x < -22 ? 'west' : 'mid';
  const b = {
    add(sh, material, { at: m, ...o } = {}) {
      const s = m ? placed(sh, m) : sh; let x0 = Infinity, x1 = -Infinity;
      for (let i = 0; i < s.pos.length; i += 3) { x0 = Math.min(x0, s.pos[i]); x1 = Math.max(x1, s.pos[i]); }
      (lands[landOf((x0 + x1) / 2)] ??= batch(bake)).add(s, material, o); return b;
    },
    build() { const g = new THREE.Group(); for (const [name, k] of Object.entries(lands)) { const part = k.build(); part.name = name; g.add(part); } g.matrixAutoUpdate = false; return g; }
  };
  const put = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1, on = b) => { const m = pose(x, y, z, turn, size); for (const p of parts) on.add(p.s, mat[p.m ?? 'plain'], { at: m, tint: p.tint, line: p.line, lit: p.lit }); };
  const thinly = (parts, x, y, z, turn = 0) => { const m = pose(x, y, z, turn); for (const p of parts) slim.add(p.s, mat[p.m === 'sheet' ? 'thinSheet' : 'thin'], { at: m, tint: p.tint, line: p.line }); };
  /** A thing that moves: a group of its own. */
  const thing = (parts, x = 0, y = 0, z = 0, turn = 0, parent = scene) => { const k = batch(bake), g = new THREE.Group(); for (const p of parts) k.add(p.s, mat[p.m ?? 'plain'], { tint: p.tint, line: p.line, lit: p.lit }); g.add(k.build()); g.position.set(x, y, z); g.rotation.y = turn; parent.add(g); return g; };
  const stone = (x0, x1, y0, y1, z0, z1, tint = C.stone, skip = 'y', line = true, on = b) => on.add(block(x0, x1, y0, y1, z0, z1, { size: 2.4, skip }), mat.cut, { tint, line });
  const plain = (x0, x1, y0, y1, z0, z1, tint, line = true, on = b) => on.add(M.bar(x0, x1, y0, y1, z0, z1), mat.plain, { tint, line });
  /** Paving that lies on the ground, with a darker edge round it. */
  const paved = (r, m = 'slab', tint = '#ffffff', y = 0, edge = C.kerb) => { b.add(flatTop(r, y + .014, 3.2), mat[m], { tint }); if (edge) b.add(flatTop([r[0] - .16, r[1] + .16, r[2] - .16, r[3] + .16], y + .007), mat.plain, { tint: edge }); };
  /** A rail on posts from one point to another, that nobody climbs over. */
  const fence = (x0, z0, x1, z1, y = 0, tall = 1.05) => { const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); thinly(M.railing(l, tall), (x0 + x1) / 2, y, (z0 + z1) / 2, a); solids.push(turned((x0 + x1) / 2, (z0 + z1) / 2, l, .12, a, y, y + tall + 3, hide)); };
  const fences = (pts, y) => pts.slice(1).forEach((p, i) => fence(pts[i][0], pts[i][1], p[0], p[1], y));
  /** A low wall of stone: seen, solid for the feet higher than it looks, nothing for the lens. */
  const low = (x0, x1, z0, z1, h = 1.1, tint = C.stoneDark) => { stone(x0, x1, 0, h, z0, z1, tint); plain(x0 - .06, x1 + .06, h, h + .1, z0 - .06, z1 + .06, C.stone, false); solids.push(box(x0, x1, z0, z1, 0, h + 3, hide)); };
  const word = (text, x, y, z, face, w, h = .36, more = {}) => game.writing?.({ at: { x, y, z }, face, w, h, text, ink: C.white, ...more });
  const haloMap = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 16); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.3, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); const t = new THREE.CanvasTexture(c); t.magFilter = THREE.NearestFilter; t.name = 'halo'; return t; })();
  const halo = (x, y, z, size, colour = C.lit, parent = scene, seen = false) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloMap, color: colour, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); s.position.set(x, y, z); s.scale.setScalar(size); s.visible = seen; parent.add(s); return s; };
  /** Shapes that burn: one picture without baked light. It shows the first n of them. */
  const burning = (shapes, colour, more = {}, parent = scene) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(shapes.flatMap(s => s.pos), 3)); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: colour, fog: false, ...more })); m.matrixAutoUpdate = false; m.frustumCulled = false; parent.add(m); const per = shapes[0].pos.length / 3; return { m, show(n) { m.visible = n > 0; g.setDrawRange(0, n * per); } }; };
  const moving = new Set();
  const glide = (v, speed, show) => { const g = { v, to: v, speed, set(to, now) { g.to = to; if (now) { g.v = to; show(to); moving.delete(g); } else moving.add(g); }, step(dt) { const d = g.to - g.v, s = g.speed * dt; g.v = Math.abs(d) <= s ? g.to : g.v + Math.sign(d) * s; show(g.v); return g.v === g.to; } }; show(v); return g; };
  const solid = (s, there) => { const i = solids.indexOf(s); if (there && i < 0) solids.push(s); else if (!there && i >= 0) solids.splice(i, 1); else return; world.grid = null; };

  /* ---------- The ground: frozen earth, and what is trodden or paved ---------- */
  for (const r of [[-66, 69, -46, 40], [69, 78, -46, -7.5], [69, 78, 7.5, 40]]) b.add(flatTop(r, 0, 7), mat.ground, { tint: '#e6eaf8' });
  const patch = (x, z, rx, rz, tint, seed, m = 'ground', y = .006) => b.add(shape(tri => { const n = 9, p = i => { const a = i / n * TAU, k = .72 + .4 * Math.abs(Math.sin(i * 2.3 + seed)), u = x + Math.cos(a) * rx * k, w = z + Math.sin(a) * rz * k; return [u, y, w, u / 5, -w / 5]; }; for (let i = 0; i < n; i++) tri([x, y, z, x / 5, -z / 5], p(i + 1), p(i)); }, { flat: true }), mat[m], { tint });
  for (const [x, z, rx, rz, k] of [[52, 16, 9, 5, 0], [30, 23, 12, 4, 1], [8, 14, 8, 5, 0], [-16, 21, 11, 5, 1], [-36, 19, 8, 6, 0], [62, 24, 6, 4, 1], [-28, -14, 9, 6, 0], [-40, -20, 7, 4, 1], [-20, -21, 5, 3, 1], [66, -17, 5, 6, 0], [20, 10, 6, 2.4, 1], [44, 10.5, 5, 2, 1], [-6, 8, 5, 2.2, 0], [-44, 24, 5, 4, 1], [70, 17, 4, 6, 0], [18, 28, 9, 2.6, 0], [-30, 27, 8, 2.4, 1]])
    patch(x, z, rx, rz, k ? '#ffffff' : '#cdd2ea', x + z, 'ground', k ? .006 : .004);
  /* The road: slabs between two kerbs, worn pale in the middle. Its south edge is left to the tape of the lights. */
  paved([ROAD.x0, ROAD.x1, ROAD.z0, ROAD.z1], 'slab', '#dce1f5'); b.add(flatTop([ROAD.x0, ROAD.x1, -.8, .6], .02, 3.2), mat.slab);
  solids.push(box(ROAD.x0, ROAD.x1, ROAD.z0, ROAD.z1, -1, 0, { surface: 'stone' }));
  paved([YARD.x0, YARD.x1 + .6, YARD.z0, YARD.z1], 'slab', '#e9ecfb'); solids.push(box(YARD.x0, YARD.x1, YARD.z0, YARD.z1, -1, 0, { surface: 'stone' }));
  paved([40, YARD.x0, YARD.z0, YARD.z1 + .0], 'slab', '#dfe3f6', 0, null);
  paved([-48, -27, -9.5, -2.16], 'slab', '#e3e7fa', 0, null); paved([-48, -27, 1.86, 9.5], 'slab', '#e3e7fa', 0, null); solids.push(box(-48, -27, -9.5, 9.5, -1, 0, { surface: 'stone' }));
  paved([31.4, 40.2, 3.3, 8.4], 'slab', '#dfe3f6'); paved([SHELVES.door[0] - .4, SHELVES.door[1] + .4, SHELVES.z1, ROAD.z0 - .16], 'slab', '#e9ecfb');

  /* ---------- The upper station, as k25/mountain builds it (mountain/room.js, 185 m further east there) ---------- */
  const cutPaved = r => { b.add(flatTop(r, .012, 3.2), mat.cut); b.add(flatTop([r[0] - .14, r[1] + .14, r[2] - .14, r[3] + .14], .006), mat.plain, { tint: '#8f78ad' }); };
  cutPaved([HALL.x1, HALL.deck, -7.5, -1.3]); cutPaved([HALL.x1, HALL.deck, 1.3, 7.5]); cutPaved([HALL.x1, HALL.notch, -1.3, 1.3]); cutPaved([HALL.x0, HALL.x1, -HALL.z, HALL.z]);
  b.add(block(HALL.notch, HALL.deck, -1.2, 0, -1.3, 1.3, { size: 4, skip: 'yYX' }), mat.rock, { tint: '#e4d6f0' }); b.add(flatTop([HALL.notch, HALL.deck, -1.3, 1.3], -1.2), mat.gravel, { tint: '#cdbbe0' });
  for (const s of [-1, 1]) { b.add(block(HALL.x0, HALL.x1, 0, 4.4, s * HALL.z - .2, s * HALL.z + .2, { size: 2, skip: 'y' }), mat.cut, { line: true }); solids.push(box(HALL.x0, HALL.x1, s * HALL.z - .2, s * HALL.z + .2, 0, 4.4)); }
  plain(HALL.x0 - .8, HALL.x1 + .8, 4.4, 5, -HALL.z - .8, HALL.z + .8, C.red); solids.push(box(HALL.x0 - .8, HALL.x1 + .8, -HALL.z - .8, HALL.z + .8, 4.4, 5));
  put(T.bench(2), 65, 0, -4.4); solids.push(box(64, 66, -4.7, -4.15, 0, .47, hide));
  fence(HALL.x1, -7.5, HALL.deck, -7.5); fence(HALL.x1, 7.5, HALL.deck, 7.5); fence(HALL.deck, -7.5, HALL.deck, -1.3); fence(HALL.deck, 1.3, HALL.deck, 7.5); fence(HALL.notch, -1.3, HALL.deck, -1.3); fence(HALL.notch, 1.3, HALL.deck, 1.3); solids.push(box(HALL.deck, HALL.deck + .4, -1.5, 1.5, -2, 6, hide));   /* where the cabin leaves: nobody walks out over the edge */ fence(HALL.x1, -7.5, HALL.x1, -HALL.z); fence(HALL.x1, HALL.z, HALL.x1, 7.5);
  put(M.pylon(2.4, 8.8), 73.2, 0, 0); for (const s of [-1, 1]) solids.push(circle(73.2, s * 2.4, .2, 0, 6, hide));
  b.add(M.strut([73.2, 8.8, 0], [110.6, -13.6, 0], .08), mat.plain, { tint: C.ink });
  put(M.gondola(), 76.4, 0, 0); far.show('cabin', false);
  for (const [x, z] of [[71.5, -6.3], [75.5, -6.3], [71.5, 6.3], [75.5, 6.3]]) thinly([...T.lamp(), ...T.lampGlass()], x, 0, z);
  b.add(block(HALL.x1, HALL.deck, -26, 0, -7.5, 7.5, { size: 4, skip: 'yYx' }), mat.rock);
  word('ΤΕΛΕΦΕΡΙΚ', HALL.x0 - .82, 4.7, 0, W, 4, .5);
  put(M.pine(1.2), 64, 0, 17, 1); put(M.pine(), 71.6, 0, -19.5, 2);

  /* ---------- The Archive: long and low beside the road, with the office open to the yard at its east end ---------- */
  const A = ARCHIVE, O = A.office, LIGHT = '#eef0fb';
  stone(A.x0, O.x0, 0, A.h, A.z0, A.z1, C.stone, 'yYx'); stone(O.x0, A.x1, 0, A.h, A.z0, O.z0, C.stone, 'yYx'); stone(O.x0, A.x1, 0, A.h, O.z1, A.z1, C.stone, 'yYx'); stone(O.x0, A.x1, O.h, A.h, O.z0, O.z1, C.stone, 'Yx');
  solids.push(box(A.x0, O.x0, A.z0, A.z1, 0, 9), box(O.x0, A.x1, A.z0, O.z0, 0, 9), box(O.x0, A.x1, O.z1, A.z1, 0, 9), box(O.x0, A.x1, O.z0, O.z1, O.h, 9));
  stone(A.x0, A.x1 + .14, 0, .75, A.z1, A.z1 + .14, C.stoneDark, 'yz'); stone(A.x1, A.x1 + .14, 0, .75, A.z0, O.z0 - .0, C.stoneDark, 'yx'); stone(A.x1, A.x1 + .14, 0, .75, O.z1, A.z1, C.stoneDark, 'yx');
  plain(A.x0, A.x1 + .35, A.h, A.h + .32, A.z0 - .35, A.z1 + .35, LIGHT);
  b.add(Q.hip(A.x0 - .2, A.x1 + .7, A.z0 - .7, A.z1 + .7, A.h + .32, A.h + 2.9), mat.slate, { line: true });
  const WINDOWS = [5.2, 11.5, 17.8, 24.1, 30.4, 36.7];
  for (const x of WINDOWS) put(Q.window(2.2, 2.7), x, 1.4, A.z1);
  for (const x of [2.5, 8.35, 14.65, 20.95, 27.25, 33.55, 39.6]) stone(x - .36, x + .36, .75, A.h, A.z1, A.z1 + .2, LIGHT, 'yYz', false);
  put(Q.chimney(1.5), 11, A.h + 1.5, -18.5); put(Q.chimney(1.5), 29, A.h + 1.5, -13.5);
  /* the office: planks, a desk with the open book, shelves of ledgers on the back wall, a lamp that Pavlos left burning */
  b.add(flatTop([O.x0, A.x1, O.z0, O.z1], .02, 2), mat.plank); solids.push(box(O.x0, A.x1, O.z0, O.z1, -1, 0, { surface: 'wood' }));
  put(Q.shelves(6.4, 3.1, 5), O.x0 + .5, 0, -16, E); put(Q.desk(1.9), 38.2, 0, -16, E); solids.push(box(37.75, 38.65, -16.95, -15.05, 0, .86, hide));
  stone(A.x1 - .1, A.x1 + .2, 0, O.h + .3, O.z0 - .5, O.z0, LIGHT, 'y'); stone(A.x1 - .1, A.x1 + .2, 0, O.h + .3, O.z1, O.z1 + .5, LIGHT, 'y'); stone(A.x1 - .1, A.x1 + .26, O.h, O.h + .9, O.z0 - .6, O.z1 + .6, LIGHT, '');
  plain(A.x1 + .26, A.x1 + .3, O.h + .12, O.h + .78, -18, -14, C.blue, false); word('ΑΡΧΕΙΟ', A.x1 + .32, O.h + .45, -16, E, 3.6, .56);
  b.add(block(37, 37.3, 2.5, 2.9, -14.3, -14, { size: 0 }), mat.plain, { tint: C.lit, lit: false }); plain(37.13, 37.17, 2.9, O.h, -14.17, -14.13, C.iron, false); halo(37.15, 2.7, -14.15, 3, C.lit, scene, true);

  /* ---------- The hall of the shelves: the tall west end of the Archive. Its inside is `inside`, below ---------- */
  const H = SHELVES, [d0, d1] = H.door;
  stone(H.x0, d0, 0, H.h, H.z1 - H.t, H.z1); stone(d1, H.x1, 0, H.h, H.z1 - H.t, H.z1); stone(d0, d1, H.doorH, H.h, H.z1 - H.t, H.z1, C.stone, 'xX'); stone(H.x0, H.x0 + H.t, 0, H.h, H.z0, H.z1); stone(H.x0, H.x1, 0, H.h, H.z0, H.z0 + H.t); stone(H.x1 - H.t, H.x1, 0, H.h, H.z0, H.z1 - H.t, C.stone, 'yz');
  solids.push(box(H.x0, d0, H.z1 - H.t, H.z1, 0, 12), box(d1, H.x1, H.z1 - H.t, H.z1, 0, 12), box(d0, d1, H.z1 - H.t, H.z1, H.doorH, 12), box(H.x0, H.x0 + H.t, H.z0, H.z1, 0, 12), box(H.x0, H.x1, H.z0, H.z0 + H.t, 0, 12), box(H.x1 - H.t, H.x1, H.z0, H.z1, 0, 12), box(H.x0, H.x1, H.z0, H.z1, H.h, 12, hide));
  stone(H.x0 - .14, d0, 0, .75, H.z1, H.z1 + .14, C.stoneDark, 'yz'); stone(d1, H.x1, 0, .75, H.z1, H.z1 + .14, C.stoneDark, 'yz'); stone(H.x0 - .14, H.x0, 0, .75, H.z0, H.z1 + .14, C.stoneDark, 'yX');
  plain(H.x0 - .35, H.x1 + .35, H.h, H.h + .36, H.z0 - .35, H.z1 + .35, LIGHT); b.add(Q.hip(H.x0 - .8, H.x1 + .8, H.z0 - .8, H.z1 + .8, H.h + .36, H.h + 4), mat.slate, { line: true });
  stone(-6.9, -5.1, H.h + 3.2, H.h + 4.6, -16.9, -15.1, LIGHT); b.add(Q.hip(-7.3, -4.7, -17.3, -14.7, H.h + 4.6, H.h + 5.7), mat.slate, { line: true }); put(Q.vane(), -6, H.h + 5.6, -16);
  for (const x of [-11.2, -.9]) put(Q.window(1.9, 3.8), x, 2, H.z1); for (const x of [H.x0 + .36, H.x1 - .36, d0 - .5, d1 + .5]) stone(x - .36, x + .36, .75, H.h, H.z1, H.z1 + .2, LIGHT, 'yYz', false);
  stone(d0 - .9, d1 + .9, H.doorH + .2, H.doorH + 1.3, H.z1, H.z1 + .26, LIGHT, ''); plain(d0 - .3, d1 + .3, H.doorH + .36, H.doorH + 1.12, H.z1 + .26, H.z1 + .3, C.blue, false); word('ΤΑ ΡΑΦΙΑ', -6, H.doorH + .74, H.z1 + .32, S, 3, .56);
  for (const s of [-1, 1]) { const x = s < 0 ? d0 : d1; b.add(M.bar(0, 1.36, 0, H.doorH - .1, -.05, .05), mat.plank, { at: pose(x, 0, H.z1 + .04, s < 0 ? -E - .35 : -E + .35), tint: '#b8c4e8', line: true }); }
  b.add(flatTop([d0, d1, H.z1 - H.t, H.z1 + .5], .03, 2), mat.cut, { tint: LIGHT });

  /* ---------- The guard post: a white hut whose window looks at the road, with the tray on its sill and the switch of the lights beside it ---------- */
  const G = POST, [w0, w1] = G.window, WHITE = '#f6f3ee';
  const hut = (x0, x1, y0, y1, z0, z1, skip = 'y') => b.add(block(x0, x1, y0, y1, z0, z1, { size: 0, skip }), mat.plain, { tint: WHITE, line: true });
  hut(G.x0, w0, 0, G.h, G.z0, G.z0 + .25); hut(w1, G.x1, 0, G.h, G.z0, G.z0 + .25); hut(w0, w1, 0, 1, G.z0, G.z0 + .25, 'yxX'); hut(w0, w1, 2.35, G.h, G.z0, G.z0 + .25, 'xX');
  hut(G.x0, G.x0 + .25, 0, G.h, G.z0 + .25, G.z1); hut(G.x1 - .25, G.x1, 0, G.h, G.z0 + .25, G.z1); hut(G.x0 + .25, G.x1 - .25, 0, G.h, G.z1 - .25, G.z1);
  stone(G.x0 - .1, G.x1 + .1, 0, .5, G.z0 - .1, G.z1 + .1, C.stoneDark, 'yY', false); b.add(flatTop([G.x0, G.x1, G.z0, G.z1], .03, 2), mat.plank);
  b.add(Q.hip(G.x0 - .6, G.x1 + .6, G.z0 - .9, G.z1 + .6, G.h, G.h + 1.7), mat.slate, { line: true }); plain(G.x0 - .6, G.x1 + .6, G.h - .08, G.h, G.z0 - .9, G.z1 + .6, C.slate, false);
  put(Q.chimney(1.3), 37.8, G.h + .5, 6.5); plain(w0 - .2, w1 + .2, .94, 1, G.z0 - .5, G.z0 + .25, C.wood); put(Q.tray(), 36, 1, G.z0 - .24);
  for (const [x, s] of [[w0, -1], [w1, 1]]) b.add(M.bar(0, .95, 1, 2.35, -.03, .03), mat.plain, { at: pose(x, 0, G.z0 - .02, s < 0 ? Math.PI - .45 : .45), tint: C.shutter, line: true });
  plain(w0, w1, 2.45, 2.9, G.z0 - .05, G.z0, C.blue, false); word('ΦΥΛΑΚΙΟ', (w0 + w1) / 2, 2.675, G.z0 - .07, N, 1.9, .4);
  b.add(M.bar(-.5, .5, 0, 2.05, 0, .06), mat.plank, { at: pose(G.x1, 0, 5.5, E), tint: '#b8c4e8', line: true });
  b.add(block(36.3, 36.6, 2.2, 2.5, 6.2, 6.5, { size: 0 }), mat.plain, { tint: C.lit, lit: false }); halo(36.45, 2.35, 5.4, 2.6, C.lit, scene, true);
  solids.push(box(G.x0, G.x1, G.z0, G.z0 + .25, 0, G.h), box(G.x0, G.x1, G.z1 - .25, G.z1, 0, G.h), box(G.x0, G.x0 + .25, G.z0, G.z1, 0, G.h), box(G.x1 - .25, G.x1, G.z0, G.z1, 0, G.h), box(G.x0 - .5, G.x1 + .5, G.z0 - .8, G.z1 + .5, G.h, G.h + 1.7, hide), box(w0 - .2, w1 + .2, G.z0 - .5, G.z0, 0, 1, hide));
  const SWITCH = { x: 38.15, y: 1.62, z: G.z0 };
  put(Q.switchBox(), SWITCH.x, SWITCH.y, SWITCH.z, N); word('ΦΩΤΑ ΤΟΥ ΔΡΟΜΟΥ', SWITCH.x, SWITCH.y + .52, SWITCH.z - .02, N, .84, .15, { ink: C.ink });
  plain(SWITCH.x - .42, SWITCH.x + .42, SWITCH.y - .84, SWITCH.y - .42, SWITCH.z - .03, SWITCH.z, C.blue, false); word('Ξεκλειδώνει όταν\nη μηχανή πει ΟΧΙ', SWITCH.x, SWITCH.y - .63, SWITCH.z - .05, N, .78, .36);
  const arm = thing(Q.switchArm(), SWITCH.x, SWITCH.y, SWITCH.z - .1, N), lock = thing(Q.padlock(), SWITCH.x, SWITCH.y, SWITCH.z, N), armTo = glide(0, 3.5, v => { arm.rotation.z = v * 2.6; });

  /* ---------- The clock of the road, stopped at 7:12. Its wire goes to where the tape of the lights begins ---------- */
  const CLOCK = { x: 40, z: -3, y: 4 };
  put(Q.clock(), CLOCK.x, 0, CLOCK.z); solids.push(circle(CLOCK.x, CLOCK.z, .5, 0, 5, hide));
  const hands = [1, -1].map(s => ({ s, hour: thing(Q.hand(.3, .045), CLOCK.x + s * .43, CLOCK.y, CLOCK.z), minute: thing(Q.hand(.46, .03), CLOCK.x + s * .45, CLOCK.y, CLOCK.z) }));
  let hours = 7.2, ticking = false;
  const showTime = () => { for (const h of hands) { h.hour.rotation.x = -h.s * hours / 12 * TAU; h.minute.rotation.x = -h.s * (hours % 1) * TAU; } };
  showTime();

  /* ---------- The ten lamps of the road, north of it, and the light they throw on the slabs ---------- */
  for (const l of LIGHTS) { thinly(Q.roadLamp(), l.x, 0, l.z); solids.push(circle(l.x, l.z, .3, 0, 4.7, hide)); }
  const GLOW = [-1, 1].map(s => ({ x: GATE.x + 1.25, y: 6.1, z: s * 5 })), head = ROADLAMP.head;
  const lampGlass = burning([...LIGHTS.map(l => placed(block(-.21, .21, head - .11, head + .29, ROADLAMP.out - .21, ROADLAMP.out + .21, { size: 0 }), pose(l.x, 0, l.z))), ...GLOW.map(g => block(g.x - .2, g.x + .2, g.y - .3, g.y + .3, g.z - .25, g.z + .25, { size: 0 }))], C.lit);
  const pools = burning([...LIGHTS.map(l => disc(l.x, .035, l.z + 1.6, 3.4, 4, 12)), ...GLOW.map(g => disc(g.x + 1.6, .035, g.z, 3, 4, 12))], '#ffb060', { transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false });
  const lampHalos = [...LIGHTS.map(l => halo(l.x, head + .1, l.z + ROADLAMP.out, 2.2)), ...GLOW.map(g => halo(g.x + .3, g.y, g.z, 3))];
  let lit = 0, wanted = 0, since = 0;
  const showLights = () => { lampGlass.show(lit); pools.show(lit); lampHalos.forEach((h, i) => { h.visible = i < lit; }); };

  /* ---------- The wall of the Tower with the great gate, the steps behind it, and the inner door ---------- */
  const WALL = C.cliffLight, DARK = '#7f86b4';
  for (const s of [-1, 1]) {
    const z0 = s * 6.5, z1 = s * GATE.wall, a = Math.min(z0, z1), c = Math.max(z0, z1);
    stone(GATE.x - 1, GATE.x + 1, 0, 7, a, c, WALL, 'y'); plain(GATE.x - 1.2, GATE.x + 1.2, 7, 7.25, a, c, DARK, false); solids.push(box(GATE.x - 1, GATE.x + 1, a, c, 0, 12));
    for (let i = 0; i < 6; i++) { const z = s * (8.2 + i * 2.6); stone(GATE.x - 1.2, GATE.x + 1.2, 7.25, 8, z - .6, z + .6, WALL, 'y', false); }
    for (const z of [s * 11.6, s * 16.8]) stone(GATE.x + 1, GATE.x + 1.7, 0, 5.2, z - .6, z + .6, DARK, 'yx');
    /* where the wall ends, it goes on lower and broken, into the rocks */
    stone(GATE.x - .8, GATE.x + .8, 0, s < 0 ? 5 : 4.2, s < 0 ? -31 : c, s < 0 ? a : 33, DARK, 'y'); solids.push(box(GATE.x - .8, GATE.x + .8, s < 0 ? -31 : c, s < 0 ? a : 33, 0, 12));
    /* a tower on each side of the gate, with a slate cap, a lamp and a pennant, and in its foot the low arch for a tape */
    stone(GATE.x - 2, GATE.x + 2, 0, 10.5, Math.min(s * GATE.w, z0), Math.max(s * GATE.w, z0), WALL, 'y'); solids.push(box(GATE.x - 2, GATE.x + 2, Math.min(s * GATE.w, z0), Math.max(s * GATE.w, z0), 0, 14));
    plain(GATE.x - 2.25, GATE.x + 2.25, 10.5, 10.9, s * 5 - 1.75, s * 5 + 1.75, DARK); b.add(Q.hip(GATE.x - 2.4, GATE.x + 2.4, s * 5 - 1.9, s * 5 + 1.9, 10.9, 13.2), mat.slate, { line: true });
    plain(GATE.x - .05, GATE.x + .05, 13, 16.4, s * 5 - .05, s * 5 + .05, C.iron, false);
    stone(GATE.x - 2.12, GATE.x + 2.12, 0, 1.6, s * 5 - 1.62, s * 5 + 1.62, DARK, 'y'); put(Q.arch(), GATE.x + 2.12, 0, s * 5, E);
    plain(GATE.x + 2, GATE.x + 2.06, 4.6, 5.6, s * 5 - .3, s * 5 + .3, C.glass, false); plain(GATE.x + 2, GATE.x + 2.1, 4.4, 4.6, s * 5 - .42, s * 5 + .42, LIGHT, false);
    plain(GATE.x + 1.05, GATE.x + 1.45, 5.7, 6.5, s * 5 - .29, s * 5 + .29, C.iron);
  }
  plain(GATE.x - 1, GATE.x + 1, GATE.h, GATE.h + 2, -GATE.w, GATE.w, C.bronze); plain(GATE.x - 1.15, GATE.x + 1.15, GATE.h + 2, GATE.h + 2.3, -GATE.w, GATE.w, DARK, false);
  solids.push(box(GATE.x - 1, GATE.x + 1, -GATE.w, GATE.w, GATE.h, 12));
  word('Ο ΠΥΡΓΟΣ', GATE.x + 1.02, GATE.h + 1, 0, E, 5.4, 1.2, { ink: C.ink });
  const leaves = [1, -1].map(s => ({ s, g: thing(Q.grille(GATE.w, GATE.h - .1), GATE.x + 2.1, 0, s * GATE.w, s * E) })), gateShut = box(GATE.x + 1.9, GATE.x + 2.3, -GATE.w, GATE.w, 0, 8, { barrier: 'gate', cam: false });
  const swing = glide(0, .45, v => { const k = v * v * (3 - 2 * v); for (const l of leaves) l.g.rotation.y = l.s * (E - k * (E + .1)); });
  /* the steps, the landing and the walls beside them */
  for (let k = 1; k <= STEPS.n; k++) { const x1 = STEPS.x - (k - 1) * STEPS.run, x0 = k === STEPS.n ? -62 : x1 - STEPS.run, y = k * STEPS.rise; b.add(block(x0, x1, y - STEPS.rise, y, -STEPS.z, STEPS.z, { size: 3.2, skip: 'yxzZ' }), mat.slab, { tint: k % 2 ? '#ffffff' : '#e3e7fa' }); solids.push(box(x0, x1, -STEPS.z, STEPS.z, -1, y, { surface: 'stone' })); }
  b.add(flatTop([STEPS.x, GATE.x + 2.1, -GATE.w, GATE.w], .016, 3.2), mat.slab, { tint: '#dfe3f6' });
  for (const s of [-1, 1]) { const a = Math.min(s * 5, s * 5.6), c = Math.max(s * 5, s * 5.6); stone(INNER.x + 1.2, GATE.x - 2, 0, 7.4, a, c, WALL, 'y'); solids.push(box(-62, GATE.x - 2, a, c, 0, 14)); }
  for (const s of [-1, 1]) { const a = Math.min(s * INNER.w, s * 5.6), c = Math.max(s * INNER.w, s * 5.6); stone(INNER.x - 1.2, INNER.x + 1.2, 0, INNER.y + INNER.h + 2.6, a, c, C.stone, 'y'); solids.push(box(INNER.x - 1.2, INNER.x + 1.2, a, c, 0, 14)); }
  stone(INNER.x - 1.2, INNER.x + 1.2, INNER.y + INNER.h, INNER.y + INNER.h + 2.6, -INNER.w, INNER.w, C.stone, ''); plain(INNER.x - 1.4, INNER.x + 1.4, INNER.y + INNER.h + 2.6, INNER.y + INNER.h + 3.1, -6, 6, DARK);
  solids.push(box(INNER.x - 1.2, INNER.x + 1.2, -INNER.w, INNER.w, INNER.y + INNER.h, 14), box(-62.4, -62, -6, 6, 0, 8, hide));
  const doors = [1, -1].map(s => ({ s, g: thing(Q.leaf(INNER.w - .06, INNER.h - .2), INNER.x + .9, INNER.y, s * INNER.w, s * E) })), innerShut = box(INNER.x + .7, INNER.x + 1.1, -INNER.w, INNER.w, INNER.y, INNER.y + 8, { barrier: 'inner', cam: false });
  const swingIn = glide(0, .45, v => { const k = v * v * (3 - 2 * v); for (const l of doors) l.g.rotation.y = l.s * (E - k * (E + .38)); });
  /* the pennants on the gate towers stream in the wind that comes down from the north */
  const flag = (x, y, z, len = 3.4) => {
    const n = 6, g = new THREE.BufferGeometry(), pos = new Float32Array((n + 1) * 6), idx = []; for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setIndex(idx);
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: C.red, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; m.position.set(x, y, z); m.name = 'pennant'; scene.add(m);
    return time => { for (let i = 0; i <= n; i++) { const t = i / n, sway = Math.sin(time * 4.6 - t * 5 + z) * .34 * t, h = .55 * (1 - t * .8); pos.set([sway - t * .5, -t * .5 + h, t * len, sway - t * .5, -t * .5 - h, t * len], i * 6); } g.attributes.position.needsUpdate = true; };
  };
  const flags = [flag(GATE.x, 15.7, -5), flag(GATE.x, 15.7, 5)];

  /* ---------- The yard of the Archive ---------- */
  low(YARD.x0 - 2, YARD.x1 + .9, YARD.z0 - .5, YARD.z0); low(YARD.x1 + .4, YARD.x1 + .9, YARD.z0, -12.2);
  stone(YARD.x1 + .3, YARD.x1 + 1, 0, 1.75, -12.2, -9.8, C.stoneDark); put(Q.arch(), YARD.x1 + .3, 0, MACHINES.strip.at.z, W); solids.push(box(YARD.x1 + .3, YARD.x1 + 1, -12.2, -9.8, 0, 4.6, hide));
  put(T.bench(2.2), 47, 0, YARD.z0 + .35); solids.push(box(45.9, 48.1, YARD.z0, YARD.z0 + .6, 0, .47, hide));
  put(Q.stack(), 43.2, 0, -21.6, .2); put(T.crateBox(.7), 41.4, 0, -22.9, .3); put(T.crateBox(.55), 41.5, 0, -21.9, -.2); put(T.barrel(), 44.6, 0, -23.2); solids.push(circle(43.2, -21.8, 1.1, 0, .7, hide), circle(41.5, -22.5, .8, 0, .8, hide));
  for (const [x, y, z, r] of [[41.3, .7, -22.9, .2], [43.1, .64, -21.5, .18]]) put(Q.roll(r, .44), x, y, z, .8);
  /* the tarpaulin over the board of the machine: a thing of its own, so that it can be pulled off */
  let tarp = null, heap = null, tarpAt = null, covered = false;
  const drape = glide(1, 1.3, v => { if (!tarp) return; tarp.visible = v > .02; tarp.scale.y = Math.max(.02, v); heap.visible = v < .5 && !covered; });
  function cover(there, { now = false, at = null } = {}) {
    const o = { w: 10.4, h: 5.1, ...MACHINES.strip.board, ...(at ?? {}) }, key = `${o.x} ${o.z} ${o.w} ${o.h} ${o.face}`;
    if (key !== tarpAt) { tarp?.removeFromParent(); heap?.removeFromParent(); tarpAt = key; tarp = thing(Q.tarp(o.w + .5, o.h + .25, 1), o.x, 0, o.z, o.face ?? 0); heap = thing(Q.tarp(2.2, .3, 1.4), o.x + Math.cos(o.face ?? 0) * (o.w / 2 + 1.6), 0, o.z - Math.sin(o.face ?? 0) * (o.w / 2 + 1.6), (o.face ?? 0) + .4); }
    covered = !!there; drape.set(covered ? 1 : 0, now); if (now) { tarp.visible = covered; heap.visible = !covered; }
    return room;
  }

  /* ---------- Things that came along the road: the cart with the ribbons, the stone from the mountain, signposts, poles ---------- */
  const CART = { road: { x: 12, z: .1, turn: .22 }, station: { x: 59.2, z: 5.6, turn: -.5 } }, cartG = thing(Q.cart(), 0, 0, 0), cartSolid = circle(0, 0, 1.15, 0, 1.3, hide);
  word('ΚΟΡΔΕΛΕΣ\nΓΙΑ ΤΑ ΤΗΛΕΓΡΑΦΕΙΑ', .1, .94, .65, S, 1.62, .4, { on: cartG }); solids.push(cartSolid);
  let cartAt = null;
  const cart = where => { const p = CART[where] ?? CART.road; cartAt = CART[where] ? where : 'road'; cartG.position.set(p.x, 0, p.z); cartG.rotation.y = p.turn; Object.assign(cartSolid, circle(p.x, p.z, 1.15, 0, 1.3, hide)); world.grid = null; return room; };
  const SLABS = { x: 63.4, z: 6.5 }, slabsG = thing(Q.stack(), SLABS.x, 0, SLABS.z, .1), slabsSolid = circle(SLABS.x, SLABS.z, 1, 0, .7, hide);
  word('ΒΟΥΝΟ · ΓΙΑ ΤΟ ΟΡΟΠΕΔΙΟ', 0, .36, .62, S, 1.5, .2, { on: slabsG, ink: C.rockDark }); slabsG.visible = false;
  const SIGNS = { station: { x: 55.6, z: 5.2, text: 'ΝΑΙΟΧΙ · ΟΡΟΠΕΔΙΟ\nΑρχείο 15 μ.\nΦυλάκιο 25 μ.\nΠύλη 110 μ.\nΠύργος 200 μ.' }, gate: { x: -46.5, z: -4.8, text: 'ΝΑΙΟΧΙ\nΠύλη του Πύργου\nΠύργος 80 μ.' } };
  for (const s of Object.values(SIGNS)) { put(Q.signpost(), s.x, 0, s.z, E); word(s.text, s.x + .08, 2.2, s.z, E, 1.9, 1.3); solids.push(circle(s.x, s.z, .25, 0, 3.4, hide)); }
  const POLES = [[70.6, 9.4], [44, 19], [10, 20.5], [-22, 20.5], [-47, 19.6]], top = T.POLE - .56, sag = (a, c, drop = .7, n = 6) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n; return [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - drop * 4 * t * (1 - t), a[2] + (c[2] - a[2]) * t]; }), wires = [];
  for (const [x, z] of POLES) { thinly(T.pole(), x, 0, z); solids.push(circle(x, z, .12, 0, T.POLE, hide)); }
  for (const dz of [-.65, .65]) { POLES.slice(1).forEach(([x, z], i) => wires.push(sag([POLES[i][0], top, POLES[i][1] + dz], [x, top, z + dz]))); wires.push(sag([92, -4, 8 + dz], [POLES[0][0], top, POLES[0][1] + dz], .3, 3), sag([POLES[4][0], top, POLES[4][1] + dz], [GATE.x, 7.2, 20.6 + dz * .3], .2, 3)); }
  wires.push(sag([CLOCK.x, 5.2, CLOCK.z], [POST.x0 + .3, POST.h + .9, POST.z0 - .4], .5), [[POST.x0 + .3, POST.h + .9, POST.z0 - .4], [POST.x0 - .25, .3, POST.z0 - .5]]);
  { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(wires.flatMap(w => w.slice(1).flatMap((p, i) => [...w[i], ...p])), 3)); const m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: C.ink, fog: false })); m.name = 'wires'; m.matrixAutoUpdate = false; scene.add(m); }

  /* ---------- The lookout on the rim, and the rails where the land ends ---------- */
  b.add(disc(72.2, .014, -11, 2.5, 3.2), mat.slab, { tint: '#e9ecfb' }); put(T.telescope(), 73.5, 0, -11, Math.PI); solids.push(circle(73.5, -11, .2, 0, 1.4, hide));
  fences([[74.4, -7.5], [74.4, -17.5], [74.4, -27.5]]);
  /* a low wall of dry stone where the land falls into the sea, and along the rim south of the station */
  for (const [x0, x1] of [[-49.2, -22], [-22, 24], [24, 70]]) low(x0, x1, 29.5, 30.1, 1); low(69.5, 70.1, 7.6, 29.5, 1);

  /* ---------- Rocks in the north, where the plateau goes on towards the mountains ---------- */
  for (const [x, z, r, h, tint] of [[-46, -30, 5, 8, 0], [-38, -31, 4.4, 5.5, 1], [-30, -30.5, 5.2, 9.5, 0], [-21, -30, 4.2, 6, 2], [-13.5, -31.5, 4.6, 10.5, 1], [0, -33, 5, 9, 0], [14, -34, 5.4, 11.5, 2], [28, -33.5, 5, 10, 0], [39, -31.5, 4.6, 8.6, 1], [47, -29.6, 4.2, 6.4, 0], [55, -30.2, 4.8, 8.8, 2], [62, -30, 3.8, 5.6, 1], [69, -31, 4.4, 7.4, 0], [76, -30, 3.6, 5, 2], [-54, -27, 4, 7, 1], [-55, 27, 3.6, 5, 0]])
    put(Q.crag(r, h, x), x, 0, z, x * .7, 1, { add: (s, m, o) => b.add(s, m, { ...o, tint: ['#aeb0d8', '#9a9cc8', '#c1c0e2'][tint] }) });
  solids.push(box(-50, SHELVES.x0, -46, -26.6, 0, 14), box(ARCHIVE.x1, 80, -46, -26.6, 0, 14), box(SHELVES.x0, ARCHIVE.x1, -46, -24.2, 0, 14));

  /* ---------- The 22 lanterns, each with a paved round for its little machine ---------- */
  const LAN = [
    [59.6, -21.4, W, 'yard'], [66.2, -14.4, S, 'yard'], [66.8, -21.8, W, 'yard'], [54.5, 6.4, S, 'yard'], [48, 6.4, S, 'yard'], [43.4, 11.6, W, 'yard'],
    [22, 6.6, S, 'road'], [14, 6.6, S, 'road'], [5.6, 6.6, S, 'road'], [-2.4, 6.6, S, 'road'],
    [-16.6, -6.4, W, 'shelves'], [-17, -12.6, W, 'shelves'], [-16.6, -19, W, 'shelves'], [-25, -9.6, S, 'shelves'], [-24.4, -16.4, W, 'shelves'], [-9.6, 6.6, S, 'shelves'],
    [-25, 11, W, 'gate'], [-33.6, 12.6, S, 'gate'], [-42.6, 12.6, S, 'gate'],
    [8.35, -6.9, S, 'red'], [20.95, -6.9, S, 'red'], [33.55, -6.9, S, 'red']
  ].map(([x, z, face, group]) => { const r = group === 'red' ? 1.2 : 1.7, d = group === 'red' ? 1.75 : 2.3; return { x, y: 0, z, face, group, pad: { x: x + Math.sin(face) * d, z: z + Math.cos(face) * d, r } }; });
  for (const l of LAN) {
    thinly([...T.lamp(), ...T.lampGlass()], l.x, 0, l.z); solids.push(circle(l.x, l.z, .12, 0, 3.3, hide));
    b.add(disc(l.pad.x, .016, l.pad.z, l.pad.r, 3.2, 10), mat.pale, { tint: l.group === 'red' ? '#f6dede' : '#eef0fb' }); b.add(disc(l.pad.x, .009, l.pad.z, l.pad.r + .14, 4, 10), mat.plain, { tint: C.kerb });
  }
  const burn = new Map();
  const lantern = (i, on) => { const l = LAN[i]; if (!l) return room; if (!burn.has(i)) { if (!on) return room; const colour = l.group === 'red' ? '#ff7a5a' : C.lit; burn.set(i, [burning([block(l.x - .2, l.x + .2, 2.69, 3.17, l.z - .2, l.z + .2, { size: 0 })], colour).m, halo(l.x, 2.95, l.z, 2.4, colour)]); } for (const m of burn.get(i)) m.visible = !!on; return room; };

  /* ---------- The field of old tapes south of the road: rows of slabs that the grass is taking back ---------- */
  const free = (x, z) => !((z > ROAD.z0 - 1.3 && z < 3.6) || (x > YARD.x0 - 2 && x < YARD.x1 + 1 && z < YARD.z1 + .5) || (x > SHELVES.x0 - 1 && x < ARCHIVE.x1 + .5 && z < ARCHIVE.z1 + .6) || (x > 31 && x < 40.5 && z > 3 && z < 8.6) || (x < -26.5 && Math.abs(z) < 10) || (x > 23.8 && x < 33.4 && z > 4.6 && z < 7.4) || (x > 57.5 && Math.abs(z) < 8.2) || x < -48.6 || LAN.some(l => Math.hypot(x - l.pad.x, z - l.pad.z) < l.pad.r + .4));
  for (const [x0, z0, n, turn] of [[55, 13.5, 9, .05], [36, 21, 13, -.04], [6, 13, 8, .09], [-10, 23.5, 11, -.06], [-30, 16.5, 8, .03], [58, 25.5, 7, .02]]) for (let i = 0; i < n; i++) {
    if (rnd() < .22) continue;
    const x = x0 - i * 1.5 * Math.cos(turn), z = z0 + i * 1.5 * Math.sin(turn);
    put(Q.oldSlab(['#ffffff', '#dfe3f6', '#cfd5ee'][Math.floor(rnd() * 3)]), x + (rnd() - .5) * .2, -rnd() * .09, z + (rnd() - .5) * .2, turn + (rnd() - .5) * .3, 1); if (rnd() < .6) put(Q.tuft(.8 + rnd() * .6, rnd() < .5 ? C.straw : C.strawDark), x + (rnd() - .5) * 1.3, 0, z + (rnd() < .5 ? -.75 : .75), rnd() * 6);
  }
  for (let i = 0, n = 0; n < 150 && i < 900; i++) { const x = -48 + rnd() * 117, z = -26 + rnd() * 55; if (!free(x, z)) continue; n++; put(Q.tuft(1 + rnd() * 1.1, [C.straw, C.strawDark, '#b3a984'][Math.floor(rnd() * 3)]), x, 0, z, rnd() * 6); }
  for (const [x, z, r, h] of [[48, 19, 1.3, 1], [24, 15.5, .9, .6], [15, 25, 1.6, 1.2], [-4, 18.5, 1, .7], [-21, 12, .8, .5], [-40, 24, 1.5, 1.1], [63.5, 12.5, 1.1, .8], [-25, -18, 1.4, 1], [-42, -14, 1, .7], [-18, -24.5, 1.6, 1.3], [66, -15, 1.2, .9], [33, 26, .9, .6], [-33, 12.6, .7, .45]]) { put(Q.rock(r, h, x), x, 0, z, x); solids.push(circle(x, z, r * .8, 0, h * .8)); }
  for (const [x, z, s] of [[51, 22.5, 1.2], [20, 21, 1], [-8, 14.5, .9], [-37, 14, 1.1], [3, 26.5, 1.3], [-22, -19, 1], [-33, -22.5, 1.2], [64, -21, 1], [-44, -25, 1.3], [41, 26.6, 1]]) put(Q.bush(s), x, 0, z, x);
  put(M.pine(1.1), 38, 0, 27.2, 6); put(M.pine(1.25), -44, 0, -20.5, 8); for (const [x, z] of [[38, 27.2], [-44, -20.5], [64, 17], [71.6, -19.5]]) solids.push(circle(x, z, .2, 0, 3, hide));

  /* ---------- Still things are one picture ---------- */
  const still = b.build(); scene.add(still, slim.build());
  const eastLand = still.children.find(c => c.name === 'east');

  /* ---------- The windows of the Archive, lit ---------- */
  const panes = burning([...WINDOWS.map(x => block(x - 1.08, x + 1.08, 1.42, 4.08, A.z1 + .13, A.z1 + .135, { size: 0, skip: 'xXyYz' })), ...[-11.2, -.9].map(x => block(x - .93, x + .93, 2.02, 5.78, H.z1 + .13, H.z1 + .135, { size: 0, skip: 'xXyYz' }))], '#ffcf7a');
  const paneHalos = [8.35, 20.95, 33.55].map(x => halo(x, 2.8, A.z1 + .5, 4.5, '#ffb868'));
  const windows = (on, { now } = {}) => { panes.show(on ? WINDOWS.length + 2 : 0); for (const h of paneHalos) h.visible = !!on; return room; };

  /* ---------- Inside the hall of the shelves: drawn only when the hero is in it or before its door ---------- */
  const inside = new THREE.Group(); inside.name = 'shelves'; scene.add(inside);
  const SHELF = { x: H.x0 + H.t + .6, z: -10, y: 1.03 };   /* pigeon-hole i: z −10 − i − ½ */
  { const k = batch(bake), into = { add: (s, m, o) => k.add(s, m, o) };
    k.add(flatTop([H.x0 + H.t, H.x1 - H.t, H.z0 + H.t, H.z1 - H.t], .02, 2), mat.plank, { tint: '#e2d6dc' });
    k.add(shape(tri => { const y = H.h - .02, v = (x, z) => [x, y, z, x / 3, z / 3]; tri(v(H.x0, H.z0), v(H.x1, H.z0), v(H.x1, H.z1)); tri(v(H.x0, H.z0), v(H.x1, H.z1), v(H.x0, H.z1)); }, { flat: true }), mat.plank, { tint: '#8d93b8' });
    k.add(flatTop([-7, -5, H.z0 + 2.3, H.z1 - H.t - .2], .035, 2), mat.plain, { tint: '#9c3d3a' }); k.add(flatTop([-7.2, -4.8, H.z0 + 2.1, H.z1 - H.t], .028), mat.plain, { tint: C.bronze });
    put(Q.rack(12), SHELF.x - .02, 0, SHELF.z, E, 1, into); k.add(M.bar(0, 12, 1.88, 2.24, -.06, .04), mat.plank, { at: pose(SHELF.x - .02, 0, SHELF.z, E), tint: '#ffffff', line: true });
    put(Q.shelves(11.6, 3.6, 3), H.x0 + H.t + .5, 2.5, -16, E, 1, into); put(Q.shelves(14, 6.2, 2), H.x1 - H.t - .5, 0, -16, W, 1, into);
    /* nothing beside the wall of lamps: from where one stands it would hide its numbers */ put(Q.shelves(5.6, 6.2, 7), -10.5, 0, H.z1 - H.t - .5, N, 1, into); put(Q.shelves(5.6, 6.2, 8), -1.4, 0, H.z1 - H.t - .5, N, 1, into);
    /* beside the middle: a phone held upright looks at the wall of lamps from under the door, through where a lamp in the middle would hang */
    k.add(block(-10.4, -10, 5.6, 6, -14.2, -13.8, { size: 0 }), mat.plain, { tint: C.lit, lit: false }); k.add(M.bar(-10.22, -10.18, 6, H.h, -14.02, -13.98), mat.plain, { tint: C.iron });
    inside.add(k.build()); halo(-10.2, 5.8, -14, 5, C.lit, inside, true);
  }
  solids.push(box(H.x0 + H.t, H.x1 - H.t, H.z0 + H.t, H.z1 - H.t, -1, 0, { surface: 'wood' }), box(H.x0 + H.t, SHELF.x, SHELF.z - 12, SHELF.z, 0, 2.3), box(H.x1 - H.t - .55, H.x1 - H.t, H.z0, H.z1, 0, 6, hide));
  game.writing?.({ on: inside, at: { x: SHELF.x + .03, y: 2.06, z: SHELF.z - 6 }, face: E, w: 12, h: .34, draw: pen => { for (let i = 0; i < 12; i++) pen.text(String(i), i + .5, .17, { size: .32, ink: C.white }); } });
  const holes = WORDS.map((w, i) => { const z = SHELF.z - i - .5; return { roll: thing(Q.roll(.19, .42), SHELF.x - .3, SHELF.y, z - (i === 7 ? .16 : 0), 0, inside), tag: game.writing?.({ on: inside, at: { x: SHELF.x - .01, y: .8, z }, face: E, w: .8, h: .26, text: ' ', ink: C.ink, ground: C.paper }), word: undefined }; });
  const shelf = (i, w) => { const h = holes[i]; if (!h || h.word === w) return room; h.word = w; h.roll.visible = w !== null && w !== undefined; h.tag?.set(h.roll.visible ? (w === '' ? 'ε' : w) : ' '); return room; };
  const TROLLEY = { x: -4, z: -12, turn: .35 }, trolleyG = thing(Q.trolley(), TROLLEY.x, 0, TROLLEY.z, TROLLEY.turn, inside); solids.push(circle(TROLLEY.x, TROLLEY.z, .7, 0, 1, hide));
  const loads = [-.42, 0, .42].map(x => { const g = thing(Q.roll(.17, .4), x, .78, 0, E, trolleyG); return { g, tag: game.writing?.({ on: g, at: { x: 0, y: .46, z: 0 }, face: 0, tilt: .5, w: .36, h: .2, text: ' ', ink: C.ink, ground: C.paper }) }; });
  const trolley = (words = []) => { loads.forEach((l, i) => { const w = words[i]; l.g.visible = w !== undefined && w !== null; l.tag?.set(l.g.visible ? (w === '' ? 'ε' : w) : ' '); }); return room; };

  /* ---------- Books ---------- */
  const BOOKS = { turing: { g: thing(Q.openBook(), 38.2, .86, -16, E), y: .9 }, recursive: { g: thing(T.book(), 37.25, 1, G.z0 - .24, .25), y: 1.2 }, countable: { g: thing(T.book(), SHELF.x - .28, SHELF.y, SHELF.z - 7.5 + .22, E, inside), y: 1.3, in: inside } };
  for (const k of Object.values(BOOKS)) k.glint = halo(k.g.position.x, k.y + .1, k.g.position.z, .9, '#fff3c8', k.in ?? scene);

  /* ---------- What the wind moves, beside the pennants: crows over the field ---------- */
  const crows = [[26, 15, 13, .23, 0], [26, 15, 16, .2, 2.4], [-12, 6, 20, -.16, 1], [-10, 6, 23, -.15, 4]].map(([x, z, r, speed, at]) => ({ g: thing(Q.crow(), 0, 0, 0), x, z, r, speed, at }));

  /* ---------- Where things are ---------- */
  const P = (x, z, yaw, y = 0, more = {}) => ({ x, y, z, yaw, ...more });
  const points = {
    arrive: P(59.6, 0, W), telescope: P(72.4, -11, E), office: P(41.2, -16, W), bookTuring: P(38.2, -16, W, .9), sill: P(36.6, 2.4, S), tray: P(36, G.z0 - .24, S, 1.05), switch: P(SWITCH.x, SWITCH.z - .9, S, 0, { at: { x: SWITCH.x, y: SWITCH.y, z: SWITCH.z - .1 } }), bookRecursive: P(37.25, G.z0 - .24, S, 1.2),
    clock: P(CLOCK.x, CLOCK.z, E, CLOCK.y), cart: P(CART.road.x, CART.road.z + 1.6, N), cartStation: P(CART.station.x, CART.station.z, N), slabs: P(SLABS.x, SLABS.z, N), signStation: P(SIGNS.station.x, SIGNS.station.z, E), signGate: P(SIGNS.gate.x, SIGNS.gate.z, E),
    door: P(-6, H.z1 + 1.2, N), trolley: P(TROLLEY.x + .2, TROLLEY.z + 1.1, N), lever: P(-1, -21, N), shelf: WORDS.map((_, i) => P(SHELF.x + 1.2, SHELF.z - i - .5, W, 0, { at: { x: SHELF.x - .2, y: SHELF.y + .2, z: SHELF.z - i - .5 } })), bookCountable: P(SHELF.x - .28, SHELF.z - 7.28, W, 1.3),
    gateway: P(GATE.x, 0, W), stairs: P(STEPS.x + .6, 0, W), inner: P(INNER.x, 0, W, INNER.y),
    granny: { station: P(57.2, -2.2, .9), yard: P(53.6, -5.2, 2.7), strip: P(42.6, -9.2, 1.9), table: P(56.2, -9.2, 2.7), road: P(44, -1.4, W), post: P(39.8, 2.1, -1.2), switch: P(39.4, 2.2, -.9), lamp1: P(27, -1.3, .5), lamp2: P(19, -1.3, .5),
      door: P(-3.4, -6.4, -2.4), shelves: P(-9, -12.2, -2), wall: P(-9.4, -19.6, 2.5), gate: P(-27.6, -1.6, W), desk: P(-34.4, -2.2, -2.2), inner: P(-53, 2.6, W, stepY(-53)) },
    pavlos: { strip: P(50, -12.5, S), yard: P(50, -12.5, S), small: P(56.5, -13.4, E), office: P(41.4, -14.6, E), door: P(-8.2, -6.6, .7), shelves: P(-5.4, -13.2, -1.2), wall: P(-2.6, -19.4, -2.5) },
    xenia: { window: P(36.6, G.z0 + .75, N), post: P(36.6, G.z0 + .75, N), gate: P(-27.4, 2.4, W), desk: P(-37.4, 2.4, 2.4) }
  };
  for (const [k, id] of Object.entries({ tower: 'tower', peak: 'peak', mountain: 'peak', quarry: 'quarry', plain: 'silo', coast: 'village', lighthouse: 'lighthouse', sun: 'sun' })) points[k] = id === 'sun' ? far.point(id, 0) : far.point(id);
  const spawns = {
    station: { x: 59.6, y: 0, z: 0, yaw: W, look: W, pitch: .03 }, tower: { x: INNER.x + 1.6, y: INNER.y, z: 0, yaw: E, look: E, pitch: .06 }, strip: { x: 46.5, y: 0, z: -7.4, yaw: N, look: N },
    post: { x: 36.4, y: 0, z: -.6, yaw: S, look: S }, shelves: { x: -6, y: 0, z: -5.6, yaw: N, look: N }, gate: { x: -29, y: 0, z: -.4, yaw: W, look: W }
  };
  const sights = [{ from: { x: 58.6, y: 2.3, z: .5 }, at: { x: -50, y: 9, z: 0 } }, { from: { x: 60, y: 3, z: -1.6 }, at: { x: 50, y: 1.4, z: -12.5 } }, { from: { x: 42, y: 2.6, z: -4 }, at: { x: 36.2, y: 1.6, z: 4.4 } }];

  Object.defineProperties(room, Object.getOwnPropertyDescriptors({
    scene, world, far, points, spawn: spawns.station, spawns, sights, machines: MACHINES, lanterns: LAN, strips: { diary: MACHINES.strip, little: MACHINES.small, lights: MACHINES.lights }, pair: MACHINES.gate, wall: MACHINES.wall,
    exits: { mountain: { x: HALL.x0 + 1.6, z: 0, w: 1.4, d: HALL.z * 2 - .4 }, tower: { x: INNER.x - 1.8, z: 0, w: 1.2, d: INNER.w * 2 } },
    lightAt: (x, z) => x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1 ? .78 : .95,
    get lit() { return lit; },
    lights(n, { now } = {}) { wanted = n === true ? 12 : Math.max(0, Math.min(10, n | 0)); if (now || wanted < lit) { lit = wanted; showLights(); } since = 0; return room; },
    windows,
    switch(to, { now } = {}) { lock.visible = to === 'locked' || to === undefined; armTo.set(to === 'on' ? 1 : 0, now); return room; },
    cover,
    gate(open, { now } = {}) { swing.set(open ? 1 : 0, now); solid(gateShut, !open); return room; },
    inner(open, { now } = {}) { swingIn.set(open ? 1 : 0, now); solid(innerShut, !open); return room; },
    clock(run) { ticking = !!run; return room; },
    cart, get cartAt() { return cartAt; },
    slabs(there) { slabsG.visible = !!there; solid(slabsSolid, !!there); return room; },
    lantern,
    book(id, there) { const k = BOOKS[id]; if (k) { k.g.visible = !!there; if (!there) k.glint.visible = false; } return room; },
    shelf, trolley,
    update(dt, time, who) {
      far.tick(time);
      for (const g of moving) if (g.step(dt)) moving.delete(g);
      if (lit < wanted) { since += dt; if (since > .32) { since = 0; lit++; showLights(); } }
      if (ticking) { hours = (hours + dt / 60) % 12; showTime(); }
      const x = who?.position?.x ?? who?.x, z = who?.position?.z ?? who?.z;
      inside.visible = x === undefined || (x > H.x0 - 4 * detail.reach && x < H.x1 + 4 * detail.reach && z > H.z0 - 2 * detail.reach && z < H.z1 + 9 * detail.reach);
      if (eastLand) eastLand.visible = !(x > H.x0 && x < H.x1 && z > H.z0 && z < H.z1 - 2.5);   /* from deep in the hall nobody sees the east third of the road */
      for (const f of flags) f(time);
      for (const c of crows) { const a = c.at + time * c.speed; c.g.position.set(c.x + Math.cos(a) * c.r, 13 + Math.sin(a * 2.3) * 1.6 + c.r * .2, c.z + Math.sin(a) * c.r * .6); c.g.rotation.y = -a + (c.speed > 0 ? Math.PI : 0); c.g.scale.set(1.5, Math.sin(time * 9 + c.at) > 0 ? 1.5 : -1.1, 1.5); }
      const blink = time % 4;
      for (const k of Object.values(BOOKS)) { const on = k.g.visible && blink < .5; k.glint.visible = on; if (on) { k.glint.material.opacity = Math.sin(blink / .5 * Math.PI); k.glint.position.y = k.y + .08 + blink * .5; } }
    }
  }));
  WORDS.forEach((w, i) => shelf(i, w)); trolley([]); cart('road'); showLights(); windows(false); cover(true, { now: true }); solid(gateShut, true); solid(innerShut, true); lock.visible = true;
  if (import.meta.env?.DEV) globalThis.plateauRoom = room;   /* for the tools: tools/play.mjs --do="… plateauRoom.lights(true) …" */
  return room;
}
