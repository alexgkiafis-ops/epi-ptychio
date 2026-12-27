/* The land of the Κάμπος (docs/places/plain.md, 3): wheat to the horizon, the dirt road from the bridge to the station, the one railway that runs west into the sun, the train that
   waits before a red light, a drawing on each side of it, the yard with the telegraph, three mills, the place where the rails part, the silo with its long chute and the stop.
   Ground, what is solid, what is in the shade, and everything that stands there, except the drawings on the ground (land/discs.js, many.js, counter.js, rails.js) and whoever
   talks there. The train: train.js. The shore and the people there: shore.js. How it looks: look.js. How its houses are built: built.js. The things themselves: props.js. x east, z south, y up, the ground at y 1,
   the line at z 4. What is far (the village behind, the bay, the Mountain, the Tower before the sun) stands at its true place: land/country.js.

     const room = await createRoom(game)
       room.scene  room.world { solids, surface, floor, narrow }  room.lightAt(x, z)  room.update(dt, time, who)
       room.spawn  { x, y, z, yaw, look, pitch }   on the bridge, just past its middle: the train and its red light in the middle, the Tower before the sun on the left
       room.exit   { x, z, w, d }                  the bridge from its middle to its southern end: the village's. All of it, for whoever is there before the village is
       room.twice  [Object3D…]                     what is the village's and stands here all the same, for as long as the village itself is not drawn beside the plain (game/next.js, «beside»): the bridge with its chains,
                                                   and the wire that comes over the canal. The water of the canal is nobody's: it is the bay of land/country.js on both sides

   THE TRAIN    room.train: at put() go() seat() door() coaches() people() off() driver riders … (train.js says each)
   WHAT MOVES   nothing here remembers anything. room.heard = (what, { x, y, z }) => …   is told whatever makes a noise, by the names below and those of train.js
       room.signal('in' | 'out', green)     that arm of the signal goes up and its lamp turns green. null: the lamp is out, as long as it still looks at the wagons
       room.lamp('silo' | 'mountain', on)   the lamp of that track, where the rails part. The blades of the switch lie towards the one that was lit last
       room.lever('switch')                 a lever goes down and comes back up      room.lever('entry', 'yes' | 'no' | null)   the one beside the board of the first drawing leans towards that lamp, or stands
       room.ramp.put(n)                     so many sacks lie on the table at the stop, at once. A sack that is on its way is gone
       await room.ramp.down()               one comes down the chute from the silo and lies behind the others        «sack-slide» «sack-drop»
       await room.ramp.load()               the first one goes over the flap into the wagon, the others move up. false: there is none     «sack-load»
       room.ramp.count                      how many lie there       room.ramp.wagon(n)   so many lie in the wagon, 0 to 15. Without n: how many
       room.tape(text)                      what the ribbon of the telegraph says, two lines, type by type. '' : nothing. [above, below]: these two, and keep the first line and erase a withdrawn answer at once      «tape»
       room.bell()                          the bell over the telegraph rings for two seconds       «bell»
       room.plate(yes)   the red 7:12 over the hour on both faces below the platform clock. room.sign is the plate to carry
       room.mills(on)   room.lantern(i, on)   they burn from the beginning, as they have since yesterday      room.book(id, there)   'expressions' 'guessing' 'closure' 'pumping'
       room.pebbles(n)                      so many of the five pebbles lie in the box at the stop, the others beside it, 0 at the beginning: one goes over with a small hop      «pebble»
       room.suitcase('platform' | 'signalOut' | null)     where the suitcase of Μαρίνα stands. At the drawing one can sit on it: room.points.marina
     By itself: at the platform the crane takes six blocks of stone out of the wagon, one after the other, about a minute («crane», «stone»). After put() it has done that already.

   WHERE THINGS ARE   room.points, each { x, y, z, yaw }: yaw is where somebody who stands there looks
       bridge arrival: over the platform, over nobody · station crane · crossing townBridge board · lena { platform, signal, wire, train } · granny { bridge, platform, signalIn, yard [4], wire, train, signalOut, switch, silo } · marina { platform, signalOut }
       tasos { ramp, letter } · pebbles: before the box · telegraph: where one writes · driver window: where one stands to talk to him or to the passenger who looks out, they go with the train ·
       carter · clock millDoor scarecrow tank sacks handcar ribbon: what Λένα has sent, along the wall of the store · handle: the lever itself · lever: where he stands who pulls the one of the first drawing · eye: what one looks at when the
       small trains go by as the signal sees them
       signal ditch · mills [3] · bookExpressions bookGuessing bookClosure bookPumping · lanterns [7]
     room.floors   { signalIn signalOut toSilo toMountain counter }: { x0, x1, z0, z1, face }: ground that is swept for a drawing. Nothing stands between it and the lens that reads it
     room.hides(p, tall)   is all of somebody who stands at p, tall metres high, behind one of the big houses or a wagon of the train, as the lens stands now? Then there is no need to draw him
     room.boards.five   { at, face, w, h, ground, ink, … }: a board on the wall of the store beside the ribbon, over the line that shows what he writes. It looks south. The other four lines bring signs of their own
     room.views    { signalIn signalOut switch counter pebbles crane }: pictures for game.frame() that show a drawing with what stands behind it, tried with a stand-in for each
                   far: the Mountain over the wheat and the Tower on its left, and no train · stands: from the edge of the platform the two red arms, the train that waits and the scarecrow · scarecrow · lever: the small line,
                   its board and the lever · eye: one small wagon at a time · tape ribbon keys: what is spoken of at the telegraph, and talk: who speaks there. Some of them are functions of the width and height of the screen
     barriers      whoever pushes against the edge of the land is told by on.insist: 'rails' where the line goes over the ditch, 'ditch' elsewhere, 'canal' in the south
     room.field    who works in the fields, for farm.js: hands [{ id, act, x, z, yaw, long }] in the metres of this place, yaw in radians: FIELD of land/far/folk.js. A small figure stands for each
                   of them as long as nobody says otherwise: real(id, on): he is there himself now, and the figure is gone. walker() → { at, back }: how far the figure of the one who
                   walks has come, and whether it is on its way back. from(at, back): it goes on from there. sheaves: put(i, matrix | null), n of them in one mesh, to be carried about

   BY ITSELF   the wheat sways, bands of wind go over it, the water runs, smoke rises from the station, hens peck at a mill, ducks swim under the bridge, a stork stands on the water
               tank, a dog sleeps before the station. Five work in the fields west of the road, the same that one sees from the village (far/folk.js): from far a small figure each, near by
               themselves (farm.js). What is small is not drawn from far away (built.js).

   NOT AS docs/places/plain.md HAS IT
       At the red light the train stands at x 27.2 and not at 28: at 28 the mast of the signal is right before the letter of the open coach, for whoever reads it from the south.
       Three get off, and not four: Μαρίνα and the two passengers who have something to say. Whoever is seen has to answer, and each of them costs as much as a wagon. The others stay behind the windows.
       The small trains that go by as the signal sees them are looked at beside its board and not right before it (EYE): there the letters of the train behind stood in the same picture, and he is to see one.
       The Mountain is not in the middle of the picture «far» but right of it: in the middle, the train would be in it.
       The first mill stands at (0, −36): from there it is as far from the second one as before, and neither the lens over the drawing of the entrance nor the yard has it in the picture.
       The wire of the telegraph goes over the mast of the signal: that is how the signal asked the Tower, and no pole stands near a drawing. The machine in the store has two poles of its own. */
import { sampleBatch } from '../../../engine/samples.js';
import { cover } from '../../../engine/cover.js';
import { pixel } from '../../../engine/ink.js';
import * as THREE from 'three';
import { batch } from '../../../engine/batch.js';
import { costume } from '../../../engine/paint.js';
import { box, circle, turned } from '../../../engine/physics.js';
import { block, placed, pose, shape } from '../../../engine/shapes.js';
import { createEye, herd, sieve } from '../../../engine/sieve.js';
import { slices } from '../../../game/next.js';
import { wear } from '../../../world/kit.js';
import { MILLS, OFFSET, POLES as WIRED, createCountry, toRegion } from '../land/country.js';
import { FIELD } from '../land/far/folk.js';
import { RICKS, gateway } from '../land/far/gateway.js';
import { STRAND } from '../land/far/strand.js';
import { crowd } from '../land/far/people.js';
import { fork } from './fork.js';
import { plate } from '../town/plate.js';
import { departure, crossing, COTTAGES, signs, tiles } from '../town/crossing.js';
import { createBuilder, createStill, whole } from './built.js';
import { C, bake, createGlow, createLook, createShade, createWheat } from './look.js';
import { createProps, moved } from './props.js';
import { WIRE as SAID } from './lines.js';
import { bare, createShore, ground, pictures } from './shore.js';
import { INKED, INSIDE, MAST, STANDS, createTrain } from './train.js';

const G = 1, TOP = G + .8, N = Math.PI, E = Math.PI / 2, Wt = -Math.PI / 2, OFF = OFFSET['k25/plain'];
/* ---------- The measures (docs/places/plain.md, 3) ---------- */
export const LINE = 4, ROAD = 8;
const STATION = { x0: 33, x1: 47, z0: 10.2, z1: 14.6, p0: 38.5, p1: 41.5, c0: 36.5, c1: 43.5 }, PLATFORM = { x0: 26, x1: 54, z0: 5.9, z1: 10.2, y: G + .2 }, RAMP = { x0: 28, x1: 34, z0: -.3, z1: 2.3, y: G + .95 };
const YARDS = [{ x0: 15.7, x1: 62.5, z0: -32.4, z1: 1.6 }, { x0: 14, x1: 15.7, z0: -38.6, z1: -14.6 }], FIFTH = { x: 32.4, z: -31.6 };
const STORE = { x0: 19.6, x1: 43.6, z0: -38.4, z1: -31.68, h: 4.9, top: 7.2 }, SHED = { x0: 51.6, x1: 61.6, z0: -21.8, z1: -4.2, h: 6.2, top: 8.7 }, TANK = { x: 64.4, z: -1 }, GREEN = { x: 54, z: 17.6 }, WIRE = { x: 21.3, z: -31.2, w: 7.6, rack: 24.9 }, RIBBON = { x: 25.4, z: -30.55, w: 6, h: .42 }, EYE = { x: 10 };
const HUT = { x: -44, z: 12.6 }, SILO = { x: -80, z: -34, r: 5 }, COTE = { x: -70, z: -46 }, STOP = { x0: -88, x1: -72, z0: 6.2, z1: 10, y: G + .2 };
const SIDING = [[-46, 4], [-52, 2.4], [-58, -1.6], [-64, -8], [-70, -16], [-75, -24]], PATH = [[-44, 6.5], [-44, .4], [-50, -3.4], [-57, -9.6], [-63, -17.4], [-66.5, -25.2]];
/** Swept ground for the five drawings. face: where somebody looks who reads it. signalIn lies so far to the west that the word of the train that waits is in its picture on every screen, and the lines of the
    yard, which are read from the other side, are not. */
export const FLOORS = { signalIn: { x0: 1, x1: 15, z0: -12, z1: 0, face: 0 }, signalOut: { x0: 7, x1: 21, z0: 11, z1: 22, face: N }, toSilo: { x0: -60.4, x1: -50, z0: 11, z1: 23, face: N }, toMountain: { x0: -72, x1: -61.6, z0: 11, z1: 23, face: N }, counter: { x0: -97, x1: -75, z0: 12, z1: 21, face: N } };
/** The way of a sack: [z, y over the ground], out of the silo, over the rails (higher than any chimney that passes) and down to the table. x: the middle of the trough. */
export const CHUTE = { x: -82.6, w: 1.1, way: [[-28.6, 13.4], [1.3, 6.4], [3.2, 5.95], [4.7, 5.15], [5.7, 3.7], [7.1, 1.5], [7.6, 1.2]], feet: [-24, -17, -10, -3, 1.6] }, TABLE = { x0: -83.8, x1: -77.4, z: 7.7, d: 1.05, h: .86 };
/** Across the field from the windows of the train that waits: somebody has had it before his eyes since yesterday. */
const CROW = { x: 3, z: 12.4 };
/** The one lever of the station, on the free side of the board of the first drawing (ENTRY.post of land/floor-plain.js). Whoever pulls it stands at LEVER.z - 1.05. */
const LEVER = { x: -.35, z: -1 };
const LAMPS = { mountain: { x: -51.8, z: 6.35 }, silo: { x: -47.4, z: 1.1 } };
const LANTERNS = [[30, 9.5], [50, 9.5], [-4, 10.3], [-21, 10.3], [-38, 10.3], [-52.6, -9.2], [-76.2, -18]];
/** Where somebody stands and speaks, and where one stands to listen: no wheat hides him to the waist (docs/places/plain.md, 8). room.points has them by name, and test/near-plain.test.js holds the two together. */
const STAND = { lena: { platform: [27.4, 7.5], signal: [15.2, -2.4], wire: [19.95, -29], train: [34.6, 7.2] }, granny: { bridge: [41.2, 58.4], platform: [29.6, 8.6], signalIn: [.9, -5.5], wire: [18.4, -28.6], train: [36.6, 8.3], signalOut: [7, 18], switch: [-48.8, 18.4], silo: [-73.7, 17.6] },
  marina: { platform: [45.2, 7.2], signalOut: [23.1, 14.6] }, tasos: { ramp: [-76.5, 8.4], letter: [-75.4, 8.9] }, carter: [49.1, 13.4], tray: [-80.6, 10.8], window: [13, 7.4] };
/* The ditch that waters the plain runs all round it, DEEP down and WIDE across. EDGE: its near bank. FAR: so far goes the wheat, under the foot of the hills: the far country leaves out its own fields for it. */
const FAR = 360, EDGE = { west: -99.2, north: -59.8, east: 68.2, south: STRAND.bank }, WIDE = 4.2, WET = .64, BRIDGE = { x0: 38, x1: 42, z1: 70 };
/* Three fields that are mown already: sheaves stand on them. And the piece beside the third that is being cut today: who works there has the standing wheat at its edges on his right (FIELD). */
const MOWN = [{ x0: -9, x1: 5.4, z0: 9.8, z1: 21.6 }, { x0: -42.4, x1: -29.6, z0: -13, z1: 1.6 }, { x0: 26.6, x1: 37, z0: 31.4, z1: 43 }, { x0: 14.2, x1: 26.6, z0: 34.2, z1: 43 }];

/* ---------- Where no wheat stands ---------- */
const rect = (x0, x1, z0, z1) => (x, z) => x > x0 && x < x1 && z > z0 && z < z1, disc = (cx, cz, r) => (x, z) => Math.hypot(x - cx, z - cz) < r;
const along = (pts, r) => (x, z) => pts.some((p, i) => { if (!i) return false; const [ax, az] = pts[i - 1], dx = p[0] - ax, dz = p[1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - ax - dx * t, z - az - dz * t) < r; });
const MILLWAY = [[14, -23], [6, -30.4], [2.4, -33.6]], round = (f, m) => rect(f.x0 - m, f.x1 + m, f.z0 - m, f.z1 + m);
const CLEAR = 4.4;   /* metres from the middle of a square of wheat: three between its edge and whoever stands there, or a drawing */
const OPEN = [bare, rect(40, 74, 33.9, 38.1), rect(47, 63, 22, 36), rect(48, 52, -60, 2), rect(46, 54, -60, -56), rect(32, 66, -56, -40), rect(52, 64, -40, -28), rect(35.4, 43.1, 47, 61), rect(36.9, 43.1, 14, 61), rect(43, 51, 47.6, 58.4), ...YARDS.map(y => round(y, 0)), rect(24, 60, 9.8, 21.8), rect(-140, 70, 1.6, 9.8), rect(5, 27, 1.6, 13.9),
  ...Object.values(FLOORS).map(f => round(f, CLEAR)), ...Object.values(STAND).flatMap(s => Array.isArray(s) ? [s] : Object.values(s)).map(([x, z]) => disc(x, z, CLEAR)), rect(STORE.x0 - .6, STORE.x1 + .6, STORE.z0 - .6, -32), rect(62, 67.6, -4.6, 1.8), rect(HUT.x - 4.4, HUT.x + 3.4, 9.8, 20.2),
  rect(-100, -44, 9.8, 13), rect(-55, -44, -1.4, 9.8), along(SIDING, 4.6), along(PATH, 4), rect(-88, -66, -51, -26), rect(-85, -73, -28, 2), rect(STOP.x0 - 12, STOP.x1 + 2, 1.6, 12),
  ...MILLS.map(m => disc(m.x, m.z, 5)), along([[-24, 9.8], [-24, 20]], 1.3), along(MILLWAY, 1.3), along([[-2, -33.6], [-9.4, -24.6]], 1.2), ...LANTERNS.map(([x, z]) => disc(x, z, 1.5)),
  ...MOWN.map(m => round(m, 0)), ...RICKS.map(([x, z, r]) => disc(x - OFF.x, z - OFF.z, r + 1)),
  rect(EDGE.west - WIDE - .6, EDGE.west + .4, -70, 62), rect(-106, 74, EDGE.north - WIDE - .6, EDGE.north + .4), rect(EDGE.east - .4, EDGE.east + WIDE + .6, -70, 62), rect(-500, 500, EDGE.south - 2.4, 200)];
const open = (x, z) => OPEN.some(f => f(x, z));

export async function createRoom(game) {
  const rest = slices(game.breathe);   /* It is built while he still plays next door: rest() gives the frame back whenever a slice of the work is over (game/next.js) */
  const scene = new THREE.Scene(), look = await createLook(pictures(), await costume(rest, signs), rest), { mat, at } = look, T = createProps(at), B = createBuilder({ mat, at }), solids = [], casts = [], hide = { cam: false }, veil = { veil: true };   /* veil: what hangs over one's head: only the lens stops under it */
  const heard = (what, where) => room.heard?.(what, where);
  /* ---------- What large things hide ---------- */
  /* What nobody looks over or through who stands on the ground, up to its eaves: whoever is all behind one of them is not drawn (index.js). On both sides of its way through the station is a house of its own. Of the
     train: the coach, the low sides of the open one, and the wagon for goods as far as its flap; not the engine, for one sees through under its tanks. CARS: which one, from where to where, how high. They are told where they are when it has moved. */
  const big = (x0, x1, z0, z1, top) => ({ x0, x1, z0, z1, top }), CARS = [[1, -2.7, 2.7, 3.3], [2, -1.72, 2.7, 2.06], [3, -2.7, 1.3, 2.28]].map(([car, from, to, high]) => Object.assign(big(0, 0, LINE - 1.24, LINE + 1.24, G + high), { car, from, to })), HOUSES = [...COTTAGES.map(([a, b, c, d, h]) => big(a, b, c, d, G + h)), big(STORE.x0, STORE.x1, STORE.z0, STORE.z1, G + STORE.h), big(SHED.x0, SHED.x1, SHED.z0, SHED.z1, G + SHED.h), big(STATION.x0, STATION.p0, STATION.z0, STATION.z1, G + 3.6), big(STATION.p1, STATION.x1, STATION.z0, STATION.z1, G + 3.6)], BIG = [...HOUSES, ...CARS];
  scene.userData.blocks = HOUSES.map(b => [b.x0, b.x1, b.z0, b.z1, b.top]);   /* the same for the land that lies behind them (engine/sieve.js) */
  /** Does the line from the eye e to this point go through that box? */
  function through(b, e, x, y, z) {
    const dx = x - e.x || 1e-9, dz = z - e.z || 1e-9, dy = y - e.y, p = (b.x0 - e.x) / dx, q = (b.x1 - e.x) / dx, u = (b.z0 - e.z) / dz, v = (b.z1 - e.z) / dz, from = Math.max(0, Math.min(p, q), Math.min(u, v)), to = Math.min(1, Math.max(p, q), Math.max(u, v));
    return from < to && Math.max(e.y + dy * from, e.y + dy * to) < b.top;
  }
  /** All of him is behind one of them when the eight corners round him are: what is behind a box without a hollow is so in one piece. */
  const hides = ({ x, y, z }, tall) => BIG.some(b => { for (let i = 0; i < 8; i++) if (!through(b, game.view.camera.position, x + (i & 1 ? .6 : -.6), y + (i & 2 ? tall : 0), z + (i & 4 ? .6 : -.6))) return false; return true; });

  /* Sky, sun, the two lamps for whoever walks, and everything that is far: the village behind, the bay, the Mountain, the Plateau, the Tower. */
  await rest();
  const far = await createCountry('k25/plain', { scene, lit: () => game.shared?.lit ?? {} }, rest);

  await rest();
  /* What stands still: a few things to draw, and of each only what is in the picture (built.js). What is small goes when it is a few dots large, the parts of one thing together: what belongs to a house as if it were SILL metres */
  const b = createStill({ bake }), SILL = .7, small = { add(sh, material, o = {}) { b.add(sh, material, { whole: SILL, ...o }); return small; } }, K = { far: b, near: small,
    step: (x0, x1, y0, y1, z0, z1) => solids.push(box(x0, x1, z0, z1, y0, y1, hide)) };
  const put = (parts, x = 0, y = 0, z = 0, turn = 0, size = 1) => { const m = pose(x, y, z, turn, size), all = whole(parts) * size; for (const p of parts) b.add(p.s, mat[p.m], { at: m, tint: p.tint, line: p.line, lit: p.lit, whole: all }); };
  const set = put;   /* what is small and stands about. It had a distance of its own, and sprang up before one's feet */
  /* The small things one can stand on, in the coordinates of props.js. Turn the feet of each part along with its picture. */
  function parts(x, y, z, a = 0) {
    const c = Math.cos(a), s = Math.sin(a);
    return (u, v, w, d, low, high, turn = 0) => solids.push(turned(x + u * c + v * s, z + v * c - u * s, w, d, a + turn, y + low, y + high, hide));
  }
  const benches = [];
  function bench(x, y, z, a, w) {
    benches.push({ x, y, z, yaw: a, length: w });
    put(T.bench(w), x, y, z, a); const add = parts(x, y, z, a);
    add(0, 0, w, .5, 0, .47); add(0, -.27, w, .06, .45, 1);
    solids.at(-1).bench = solids.at(-2).bench = true;
  }
  function crates(x, y, z, a) {
    put(T.crates(), x, y, z, a); const add = parts(x, y, z, a);
    add(0, 0, .8, .8, 0, .8, .1); add(.95, .12, .7, .7, 0, .7, -.25); add(.4, .05, .62, .62, .8, 1.42, .5);
  }
  function buffer(x, y, z, a) { put(T.buffer(), x, y, z, a); parts(x, y, z, a)(0, 0, .28, 2, .7, 1); }
  function barrel(x, y, z) { put(T.barrel(), x, y, z); solids.push(circle(x, z, .39, y, y + .9, hide)); }
  function churn(x, y, z) { put(T.churn(), x, y, z); solids.push(circle(x, z, .2, y, y + .7, hide)); }
  function piledSacks(x, y, z, a) {
    put(T.sacks(), x, y, z, a); const add = parts(x, y, z, a);
    add(.42, .05, 1.74, .53, 0, .32); add(.4, .05, .88, .5, .32, .67, .3);
    add(-.8, .5, .88, .51, 0, .32, 1.2); add(1.6, -.3, .88, .51, 0, .32, .5);
  }
  function millstone(x, y, z, a) { put(T.millstone(), x, y, z, a); parts(x, y, z, a)(0, 0, 1.18, .32, 0, 1.2); }
  function barrow(x, y, z, a) {
    put(T.barrow(), x, y, z, a); const add = parts(x, y, z, a);
    add(0, .04, .72, .46, 0, .51); add(0, -.24, .6, .2, .48, 1); add(0, -.47, .6, .2, 1, 1.44);
  }
  function tools(x, y, z, a) {
    put(T.tools(), x, y, z, a); const add = parts(x, y, z, a);
    for (let i = 0; i < 3; i++) add(-.06, -.08 - i * .17, .4, .15, .6 * i, .6 * (i + 1));
  }
  function shafts(x, z, a) {
    const add = parts(x, G, z, a);
    for (const v of [-.5, .5]) for (let i = 0; i < 3; i++) add(1.59 + .58 * i, v, .58, .08, .54 - .25 * i, .72 - .25 * i);
  }
  /** Many of one thing that move or go, as one thing to draw. */
  const instanced = (parts, n, material, to, name) => { const k = batch(bake); for (const p of parts) k.add(p.s, material, { tint: p.tint, lit: p.lit ?? true }); const m = new THREE.InstancedMesh(k.build().children[0].geometry, material, n); m.name = name; m.frustumCulled = false; to.add(m); return m; };
  /** A thing that moves: a group of its own. */
  /** n of something that is carried about, as one mesh: put(i, matrix) lays one somewhere, in the light that falls on it as it lies there, put(i, null) takes it away. All of it of one material. */
  const loose = (parts, n) => {
    const pos = parts.flatMap(p => p.s.pos), nor = parts.flatMap(p => p.s.nor), uv = parts.flatMap(p => p.s.uv), c = new THREE.Color(), tint = parts.flatMap(p => { c.set(p.tint ?? '#ffffff'); return Array.from({ length: p.s.pos.length / 3 }, () => [c.r, c.g, c.b]).flat(); });
    const V = pos.length / 3, g = new THREE.BufferGeometry(), at = new THREE.BufferAttribute(new Float32Array(V * 3 * n).fill(-9), 3), col = new THREE.BufferAttribute(new Float32Array(V * 3 * n), 3), v = new THREE.Vector3(), w = new THREE.Vector3(), turned = new THREE.Matrix3();
    at.setUsage(THREE.DynamicDrawUsage); col.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', at); g.setAttribute('uv', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => uv).flat(), 2)); g.setAttribute('color', col);
    const mesh = new THREE.Mesh(g, mat[parts[0].m]); mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; scene.add(mesh);
    return { mesh, n, put(i, m) {
      if (m) turned.getNormalMatrix(m);
      for (let k = 0, o = i * V * 3; k < V; k++, o += 3) {
        if (!m) { at.array[o] = at.array[o + 2] = 0; at.array[o + 1] = -9; continue; }
        v.fromArray(pos, k * 3).applyMatrix4(m); w.fromArray(nor, k * 3).applyMatrix3(turned).normalize(); const light = bake([w.x, w.y, w.z], [0, v.y, 0]);
        at.array[o] = v.x; at.array[o + 1] = v.y; at.array[o + 2] = v.z; col.array[o] = tint[k * 3] * light[0]; col.array[o + 1] = tint[k * 3 + 1] * light[1]; col.array[o + 2] = tint[k * 3 + 2] * light[2];
      }
      at.needsUpdate = col.needsUpdate = true;
    } };
  };
  const thing = (parts, x = 0, y = 0, z = 0, turn = 0, to = scene) => { const k = batch(bake), g = new THREE.Group(); for (const p of parts) k.add(p.s, mat[p.m], { tint: p.tint, line: p.line, lit: p.lit }); g.add(sampleBatch(k.build())); g.position.set(x, y, z); g.rotation.y = turn; to.add(g); return g; };
  /** Flat ground: its picture lies the same way everywhere, size metres wide. worn: metres of the squares in which it gets lighter and darker as if by itself, so that no yard is one colour from end to end. */
  const cloudy = (x, z) => 1 + .075 * Math.sin(x * .53 + Math.sin(z * .37) * 1.9) * Math.cos(z * .47 - Math.sin(x * .29) * 1.4) + .045 * Math.sin(x * 1.31 + z * .83);
  const lay = (x0, x1, z0, z1, y, m, { tint, size = 3.2, lit = true, worn = 0 } = {}) => b.add(shape(tri => { const c = (x, z) => [x, y, z, x / size, -z / size], n = worn ? Math.ceil((x1 - x0) / worn) : 1, k = worn ? Math.ceil((z1 - z0) / worn) : 1; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const a = x0 + (x1 - x0) * i / n, d = x0 + (x1 - x0) * (i + 1) / n, e = z0 + (z1 - z0) * j / k, f = z0 + (z1 - z0) * (j + 1) / k; tri(c(a, f), c(d, f), c(d, e)); tri(c(a, f), c(d, e), c(a, e)); } }, { flat: true }), mat[m], { tint, lit, mix: worn ? cloudy : null });
  /** A band along points, wide metres across: u runs along it, v across. */
  const band = (pts, wide, y, m, { tint, size = 2.4, lit = true } = {}) => b.add(shape(tri => {
    let u = 0; const across = i => { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], l = Math.hypot(bx - ax, bz - az); return [-(bz - az) / l, (bx - ax) / l]; };
    /** From the middle to the edge at point i. In a bend both pieces end on one line: if each ended square, they would lie over each other there and flicker. */
    const side = i => { const [ax, az] = across(Math.max(1, i)), [bx, bz] = across(Math.min(pts.length - 1, i + 1)), k = wide / (1 + ax * bx + az * bz); return [(ax + bx) * k / 2, (az + bz) * k / 2]; };
    for (let i = 1; i < pts.length; i++) {
      const [ax, az] = pts[i - 1], [bx, bz] = pts[i], v = u + Math.hypot(bx - ax, bz - az) / size, [nx, nz] = side(i - 1), [mx, mz] = side(i);
      const p = [[ax + nx, y, az + nz, u, 0], [bx + mx, y, bz + mz, v, 0], [bx - mx, y, bz - mz, v, 1], [ax - nx, y, az - nz, u, 1]];
      tri(p[0], p[1], p[2]); tri(p[0], p[2], p[3]); u = v;
    }
  }, { flat: true }), mat[m], { tint, lit });
  /** A slope between two edges, each [x, y, z] from left to right as one looks at it. */
  const bank = (a, c, d, e, m, tint) => b.add(shape(tri => { const uv = ([x, y, z]) => [x, y, z, (x + z) / 2.4, y / 2.4 + (x - z) / 9], q = [a, c, d, e].map(uv); tri(q[0], q[1], q[2]); tri(q[0], q[2], q[3]); }, { flat: true }), mat[m], { tint });
  const wall = (x0, x1, z0, z1, y1 = 4, o = {}) => solids.push(box(x0, x1, z0, z1, G, y1, o));
  const post = (x, z, y1 = 3, r = .16) => solids.push(circle(x, z, r, G, y1, hide));
  const house = spec => { const h = B.house(K, { y: G, ...spec }); casts.push(...h.casts); if (spec.solid !== false) wall(spec.x0, spec.x1, spec.z0, spec.z1, G + (spec.top ?? spec.h)); return h; };
  const tree = (x, z, h = 9, r = 3.4, tint) => { put(T.tree(h, r, tint), x, G, z, x * 1.7); solids.push(circle(x, z, .5, G, G + h), circle(x, z, r * .95, G + h * .3, G + h, veil)); casts.push({ crown: [x, z, r * .9], h, from: h * .32 }); };
  const poplar = (x, z, k = 1) => { put(T.poplar(k, (Math.round(x + z) & 1) ? C.poplar : '#7a9a4e'), x, G, z, x); solids.push(circle(x, z, .3, G, G + 11 * k, hide)); casts.push({ crown: [x, z, 1.25 * k], h: 11 * k, from: 2.4 * k }); };

  /* ---------- The ground ---------- */
  /* In pieces, and none under the yard, the drawings and the ditch. The bridge ends at the edge of the bank and does not lie on it: two floors at one height flicker into each other. A sheet as wide as the country is not drawn exactly where it passes behind the eye: it came out
     over the discs of a floor (seen with the graphics of a computer that has no card). Where no wheat stands and nothing else is laid, it is a mown field. */
  await rest();
  const W1 = EDGE.west, W0 = W1 - WIDE, N1 = EDGE.north, N0 = N1 - WIDE, E0 = EDGE.east, E1 = E0 + WIDE;
  {
    const DITCH = [{ x0: W0, x1: W1, z0: N0, z1: EDGE.south }, { x0: W0, x1: E1, z0: N0, z1: N1 }, { x0: E0, x1: E1, z0: N0, z1: EDGE.south }];
    const HOLES = [...YARDS, ...Object.values(FLOORS).map(f => ({ x0: f.x0 - .2, x1: f.x1 + .2, z0: f.z0 - .2, z1: f.z1 + .2 })), ...DITCH];
    const cuts = (a, b, marks) => { const all = [...new Set([a, ...marks.filter(v => v > a && v < b), b])].sort((p, q) => p - q), out = [all[0]]; for (let k = 1; k < all.length; k++) { const from = all[k - 1], to = all[k], n = Math.max(1, Math.round((to - from) / 24)); for (let q = 1; q <= n; q++) out.push(from + (to - from) * q / n); } return out; };
    const xs = [-FAR, ...cuts(W0, E1, HOLES.flatMap(h => [h.x0, h.x1]))], zs = cuts(N0, EDGE.south, HOLES.flatMap(h => [h.z0, h.z1]));
    for (let j = 1; j < zs.length; j++) for (let i = 1, from = 0; i < xs.length; i++) {
      const z = (zs[j - 1] + zs[j]) / 2, hole = k => HOLES.some(h => (xs[k - 1] + xs[k]) / 2 > h.x0 && (xs[k - 1] + xs[k]) / 2 < h.x1 && z > h.z0 && z < h.z1);
      if (hole(i)) { from = i; continue; }
      if (i + 1 < xs.length && !hole(i + 1) && xs[i + 1] - xs[from] < 26 && xs[from] > -FAR) continue;
      lay(xs[from], xs[i], zs[j - 1], zs[j], G, 'stubble', { size: 3.2 }); from = i;
    }
  }
  await rest();
  /* The far side of the northern ditch. From the bridge one can look under the edge of
     the wheat. Carry the stubble to the foot of the town, just below the real farms. */
  lay(-FAR, 90 - OFF.x, -123, N0, G - .05, 'stubble');
  /* The ditch itself: two banks of earth with grass at their rim, and the water between them, so high that one sees it as one comes. One does not jump it. */
  { const S = .72, lip = .5, y = WET, rim = '#b4cf78', soil = '#d9a878', cut = (a, b, n) => Array.from({ length: n }, (_, i) => [a + (b - a) * i / n, a + (b - a) * (i + 1) / n]);
    lay(W0 + S - .1, W1 - S + .1, N0 + S, EDGE.south, y, 'water', { size: 4 }); lay(E0 + S - .1, E1 - S + .1, N0 + S, EDGE.south, y, 'water', { size: 4 });
    for (const [a, c] of [[W0 + S - .1, W1 - S + .1], [E0 + S - .1, E1 - S + .1]]) bank([c, y, EDGE.south], [a, y, EDGE.south], [a, -.3, EDGE.south + .06], [c, -.3, EDGE.south + .06], 'water');   /* and falls into the canal, which lies as low as the bay */ for (const [a, c] of cut(W1 - S, E0 + S, 3)) lay(a, c, N0 + S - .1, N1 - S + .1, y, 'water', { size: 4 });
    /* along z: the banks of the west and the east ditch */
    for (const [a, c] of cut(N0, EDGE.south, 5)) {
      const o = v => Math.max(v, N0 + S), i = v => Math.max(v, N1);
      bank([W0, G, a], [W0, G, c], [W0 + S, y, c], [W0 + S, y, o(a)], 'gravel', soil); bank([E1, G, c], [E1, G, a], [E1 - S, y, o(a)], [E1 - S, y, c], 'gravel', soil);
      if (c > N1) { bank([W1, G, c], [W1, G, i(a)], [W1 - S, y, a < N1 ? N1 - S : a], [W1 - S, y, c], 'gravel', soil); bank([E0, G, i(a)], [E0, G, c], [E0 + S, y, c], [E0 + S, y, a < N1 ? N1 - S : a], 'gravel', soil); }
    }
    for (const [a, c] of cut(W0, E1, 6)) { const f = v => Math.max(W0 + S, Math.min(E1 - S, v)); bank([c, G, N0], [a, G, N0], [f(a), y, N0 + S], [f(c), y, N0 + S], 'gravel', soil); } for (const [a, c] of cut(W1, E0, 6)) { const f = v => v === W1 ? W1 - S : v === E0 ? E0 + S : v; bank([a, G, N1], [c, G, N1], [f(c), y, N1 - S], [f(a), y, N1 - S], 'gravel', soil); }
    lay(W1, W1 + lip, N1, EDGE.south - .4, G + .005, 'stubble', { tint: rim, size: 2.4 }); lay(E0 - lip, E0, N1, EDGE.south - .4, G + .005, 'stubble', { tint: rim, size: 2.4 }); lay(W1, E0, N1, N1 + lip, G + .005, 'stubble', { tint: rim, size: 2.4 }); lay(W0 - .5, W0, N0, EDGE.south - .4, G + .005, 'stubble', { tint: rim, size: 2.4 });
    for (const z of [-46, -33, -18, -9, 17, 28, 41, 52]) put(T.reeds(1.5), z % 2 ? W1 - .9 : W0 + .9, WET - .1, z, z); for (const x of [-84, -52, -20, 12, 44]) put(T.reeds(1.5), x, WET - .1, N1 - .9, x); }
  await rest();
  for (const y of YARDS) lay(y.x0, y.x1, y.z0, y.z1, G + .01, 'gravel', { size: 6.4, worn: 4.4 }); lay(21.6, 26.5, 1.6, 13.4, G + .01, 'gravel', { size: 6.4, worn: 4 }); lay(-.4, 21.6, .6, 2.3, G + .022, 'gravel', { size: 6.4 });
  /* The drawings: calm flags, and a rim of cut stone round them as a threshing floor has. */
  for (const { x0, x1, z0, z1 } of Object.values(FLOORS)) {
    const R = .5, rim = (a, c, d, e) => lay(a, c, d, e, G + .012, 'stone', { tint: '#e2cfb4', size: 1.6 });
    lay(x0, x1, z0, z1, G + .012, 'flag', { tint: '#fff6e4', size: 1.7 }); rim(x0 - R, x1 + R, z0 - R, z0); rim(x0 - R, x1 + R, z1, z1 + R); rim(x0 - R, x0, z0, z1); rim(x1, x1 + R, z0, z1);
    casts.push({ clear: [x0 - R, x1 + R, z0 - R, z1 + R] });
  }
  await rest();
  /* Trodden earth where people and carts go: the yard of the silo, round the hut and the mills, before the stop. */
  const DUST = { tint: '#ffe9c4', size: 6.4, worn: 6.4 };
  lay(-88, -67, -50, -26.4, G + .004, 'gravel', DUST); lay(HUT.x - 4.2, HUT.x + 3.2, 9.9, 16.4, G + .004, 'gravel', DUST); for (const m of MILLS) lay(m.x - 3.6, m.x + 3.6, m.z - 3.6, m.z + 3.6, G + .004, 'gravel', DUST);
  const CART = { x0: 43.2, x1: 50, z0: 48.6, z1: 58.2 }; lay(CART.x0, CART.x1, CART.z0, CART.z1, G + .004, 'gravel', DUST); lay(62, 67.4, -4.4, 1.6, G + .004, 'gravel', { size: 6.4, worn: 3.2 }); lay(47.8, 56, 10.2, 18.4, G + .005, 'dust', { worn: 3.4 }); lay(-98.4, -88, 6, 11.4, G + .005, 'gravel', DUST); lay(-73.4, -48.8, 9.6, 10.6, G + .005, 'gravel', DUST);
  /* Grass under the old tree, and along the bank of the canal, round the place of the cart. */
  lay(50.6, 57.4, 15.4, 21.4, G + .008, 'stubble', { tint: '#b4cf78' }); for (const [x0, x1, z0 = EDGE.south - 2.3, z1 = EDGE.south - .35] of [[STRAND.wall, CART.x0], [CART.x0, CART.x1, CART.z1], [CART.x1, 90]]) lay(x0, x1, z0, z1, G + .005, 'stubble', { tint: '#b4cf78', size: 2.4 });
  /* Roads: two ruts and grass at the edges. Setts before the station and through it. */
  band([[40, 57.6], [40, 19.2]], 3.6, G + .008, 'road', { size: 3.2 }); lay(33, 47.8, 14.6, 19.2, G + .011, 'pave', { size: 1.8 }); band([[40, 14.6], [40, 10.2]], 3, G + .014, 'pave', { size: 1.8 });
  band([[21.6, ROAD], [-72, ROAD]], 3, G + .008, 'road', { size: 3.2 }); band(PATH, 2.2, G + .009, 'road', { size: 3.2 }); band([[-77.6, -27], [-77.6, 1.4]], 2.2, G + .009, 'road', { size: 3.2 });
  band([[-24, 9.4], [-24, 20.4]], 1.8, G + .021, 'road', { size: 3.2 }); band([[14.4, -22.6], ...MILLWAY.slice(1)], 1.8, G + .034, 'road', { size: 3.2 });
  await rest();
  /* The railway: sleepers in ballast, and two rails that shine all the way to the sun. Over the ditch there is nothing between them. */
  const irons = (x0, x1) => { for (const z of [-.72, .72]) for (let a = x0; a < x1; a += 28) { const c = Math.min(x1, a + 28); b.add(block(a, c, G + .02, G + .06, LINE + z - .05, LINE + z + .05, { size: 0, skip: 'yYxX' }), mat.plain, { tint: '#7a5a4c' }); lay(a, c, LINE + z - .065, LINE + z + .065, G + .061, 'plain', { tint: '#fff1b8', lit: false }); } };
  const bed = (x0, x1) => band([[x0, LINE], [x1, LINE]], 3.4, G + .02, 'track');
  bed(66, W1 + .5); bed(W0 - .5, -FAR); irons(-FAR, 66.3);
  { const rails = SIDING.map(([x, z], i) => { const [ax, az] = SIDING[Math.max(0, i - 1)], [bx, bz] = SIDING[Math.min(SIDING.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az); return [i === SIDING.length - 1 ? x - .4 : x, i === SIDING.length - 1 ? z - .7 : z, -(bz - az) / l, (bx - ax) / l]; }); band(SIDING, 3.4, G + .037, 'track'); for (const s of [-.72, .72]) band(rails.map(([x, z, nx, nz]) => [x + nx * s, z + nz * s]), .13, G + .055, 'plain', { tint: '#fff1b8', lit: false }); }
  put(T.trestle(W0 - .5, W1 + .5, G - WET + .3), 0, G + .02, LINE); for (const [x, s] of [[W1, 1], [W0, -1]]) for (const z of [LINE - 1.9, LINE + 1.9]) b.add(block(x - .35, x + .35, G - .7, G + .5, z - .28, z + .28, { size: 1.6, skip: 'y' }), mat.stone, { tint: '#e2cfb4', line: true });
  for (const z of [LINE - 1.9, LINE + 1.9]) solids.push(box(W1 - .35, W1 + .35, z - .28, z + .28, G - .7, G + .5, hide));
  buffer(66.3, G, LINE); buffer(SIDING.at(-1)[0] - .4, G, SIDING.at(-1)[1] - .7, Math.atan2(-8, 5));
  await rest();
  /* The canal in the south with its wall of stone, which leaves the mouths of the ditch open. Its water is the bay's (land/country.js), the same from here and from the village, and it ends where that says: 79.6 of the country. */
  for (const [a, c] of [[STRAND.wall, E0], [E1, 79.6 - OFF.x]]) b.add(block(a, c, -.4, G, EDGE.south - .4, EDGE.south, { size: 1.6, skip: 'yY' }), mat.stone, { tint: '#d2b99c' });
  const canal = { air: true, barrier: 'canal', cam: false }, ditch = { air: true, barrier: 'ditch', cam: false };
  solids.push(box(STRAND.wall, BRIDGE.x0, EDGE.south - .5, EDGE.south, G, G + 4, canal), box(BRIDGE.x1, FAR, EDGE.south - .5, EDGE.south, G, G + 4, canal),
    box(BRIDGE.x0 - .4, BRIDGE.x0, EDGE.south - .5, BRIDGE.z1, G, G + 4, hide), box(BRIDGE.x1, BRIDGE.x1 + .4, EDGE.south - .5, BRIDGE.z1, G, G + 4, hide),
    box(BRIDGE.x0, BRIDGE.x1, BRIDGE.z1, BRIDGE.z1 + .4, G, G + 4, { ...hide, air: true })  /* beyond the handover to the village */,
    box(W1 - .5, W1, N0, .8, G, G + 4, ditch), box(W1 - .5, W1, .8, 7.4, G, G + 4, { air: true, barrier: 'rails', cam: false }), box(W1 - .5, W1, 7.4, EDGE.south, G, G + 4, ditch), box(W0, 48.5, N1 - .5, N1, G, G + 4, ditch), box(51.5, E1, N1 - .5, N1, G, G + 4, ditch), box(E0, E0 + .5, N0, 34.45, G, G + 4, ditch), box(E0, E0 + .5, 37.55, EDGE.south, G, G + 4, ditch));
  await rest();
  /* The bridge is the village's. Here stands one like it, for whoever comes when the village is not there. */
  const twice = []; { const g = thing(T.bridge(BRIDGE.x0, BRIDGE.x1, EDGE.south, 68), 0, G, 0); g.name = 'the bridge of the coast'; twice.push(g); }

  /* ---------- The wheat: one field with everything else cut out of it ---------- */
  const X0 = -104, Z0 = -64, CELL = 2, NX = 88, NZ = 62, sown = Uint8Array.from({ length: NX * NZ }, (_, k) => +!open(X0 + (k % NX + .5) * CELL, Z0 + (Math.floor(k / NX) + .5) * CELL)), grows = (i, j) => i < 0 || j < 0 || i >= NX || j >= NZ || !!sown[j * NX + i], rows = [];
  /** Does wheat stand at that point? Beyond the squares: the fields behind the ditch, as their sheets lie. */
  const wheatAt = (x, z) => { const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL); return i >= 0 && j >= 0 && i < NX && j < NZ ? !!sown[j * NX + i] : z < Z0 || (x < X0 ? z < 2 || z > 6 : x >= X0 + NX * CELL) && z < EDGE.south - 2.4; };
  /** For the ears that stand round whoever walks (engine/tufts.js): 1 in the wheat, .8 a hand outside its edge, where its rows of ears stand, 0 elsewhere. And 0 behind the ditch: there other places have
      their own ground, and this one goes on living beside them. Whoever had come over the little bridge into the town had ears growing round him in the grass and on the road (the user, 26/12/2026). */
  const stands = (x, z) => x < EDGE.west || x > EDGE.east || z < EDGE.north || z > EDGE.south ? 0 : wheatAt(x, z) ? 1 : wheatAt(x - .3, z) || wheatAt(x + .3, z) || wheatAt(x, z - .3) || wheatAt(x, z + .3) ? .8 : 0;
  await rest();
  const tops = shape(tri => {
    const c = (x, z) => [x, TOP, z, x / 3.2, -z / 3.2], quad = (x0, x1, z0, z1) => { tri(c(x0, z1), c(x1, z1), c(x1, z0)); tri(c(x0, z1), c(x1, z0), c(x0, z0)); };
    /* Squares in a row are one strip, and strips of one width under each other one sheet. */
    const lying = new Map(), done = s => quad(X0 + s.a * CELL, X0 + s.c * CELL, Z0 + s.from * CELL, Z0 + s.to * CELL);
    for (let j = 0; j <= NZ; j++) { const now = new Map(); if (j < NZ) for (let i = 0, from = -1; i <= NX; i++) { const w = i < NX && grows(i, j); if (w && from < 0) from = i; if (!w && from >= 0) { now.set(`${from} ${i}`, { a: from, c: i, from: j, to: j + 1 }); from = -1; } } for (const [k, s] of lying) if (now.has(k) && j - s.from < 12) { now.get(k).from = s.from; } else done(s); lying.clear(); for (const [k, s] of now) lying.set(k, s); }
  }, { flat: true });
  /* The fields behind the ditch are sheets of their own (mat.beyond): they never open, for nobody gets there, and under them there is no ground. The town and the valley of the Wheel have ground of their own. */
  const beyond = shape(tri => { const c = (x, z) => [x, TOP, z, x / 3.2, -z / 3.2]; for (const [x0, x1, z0, z1] of [[-FAR, -87, -FAR, Z0], [62, FAR, -FAR, Z0], [-87, 62, -FAR, -240], [-FAR, X0, Z0, 2], [-FAR, X0, 6, EDGE.south - 2.4], [E1, FAR, Z0, -32]]) { tri(c(x0, z1), c(x1, z1), c(x1, z0)); tri(c(x0, z1), c(x1, z0), c(x0, z0)); } }, { flat: true });
  await rest();
  const stalks = shape(tri => {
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
    long(-FAR, 2, X0, 2); long(X0, 6, -FAR, 6); long(X0, 2, X0, Z0); long(X0, EDGE.south - 2.4, X0, 6);
    /* And the fields behind the ditch, in the north and in the east: whoever stood at its edge looked in under the wheat, on to bare ground. */
    run(NX, i => !grows(i, 0) && (X0 + i * CELL < -88 || X0 + i * CELL >= 62), (a, c) => long(X0 + a * CELL, Z0, X0 + c * CELL, Z0)); run(NZ, j => Z0 + j * CELL < -32 && !grows(NX - 1, j), (a, c) => long(X0 + NX * CELL, Z0 + a * CELL, X0 + NX * CELL, Z0 + c * CELL));
  }, { flat: true });
  b.add(tops, mat.field); b.add(beyond, mat.beyond); b.add(stalks, mat.stalk);
  await rest();
  const wheat = createWheat(rows, { mat, grows: stands, light: (x, z) => shade.at(x, z) < 1 ? 0 : 1, y: G, lid: TOP - G, on: { land: e => heard('swish', e), flush: e => heard('lark', e), brush: e => room.brushed?.(e) } });
  scene.add(wheat.mesh, wheat.tufts.group);
  /** How high whatever a shadow falls on is. */
  const heightAt = (x, z) => x > PLATFORM.x0 && x < PLATFORM.x1 && z > PLATFORM.z0 && z < PLATFORM.z1 ? PLATFORM.y : x > STOP.x0 && x < STOP.x1 && z > STOP.z0 && z < STOP.z1 ? STOP.y : open(x, z) ? G : TOP;

  /* ---------- The station ---------- */
  /* A middle of two storeys with the way through it, the clock in its gable, and a low wing on each side: the office and the waiting room. Brick, a foot
     and corners of cut stone, red tiles. Over the platform a roof of boards on
     four brackets of iron: no post stands between the lens and whoever waits there. */
  await rest();
  const { x0: SX0, x1: SX1, z0: SZ0, z1: SZ1, c0, c1 } = STATION, WAY = 3.2, UP = 6.7, RIDGE = 8.8;
  house({ x0: c0, x1: c1, z0: SZ0, z1: SZ1, h: UP, top: RIDGE, ridge: 'z', band: [3.42], over: .6, hull: false, solid: false,
    f: { S: [['way', 40, 0, 3, WAY, { deep: SZ1 - SZ0 }], ['win', 38, 4.25, 1.1, 1.6], ['win', 42, 4.25, 1.1, 1.6], ['pic', 40, 6.9, 1.3, 1.3, { skin: at.clock, out: .068 }], ['pic', 42.75, 1.35, .5, .68, { skin: at.paper }]],
      N: [['way', 40, 0, 3, WAY], ['win', 38, 4.25, 1.1, 1.6, { shut: true }], ['win', 42, 4.25, 1.1, 1.6]] } });
  for (const [a, c] of [[c0, STATION.p0], [STATION.p1, c1]]) b.add(block(a, c, G, G + WAY, SZ0, SZ1, { size: 0 }), mat.none, { line: true });
  b.add(block(c0, c1, G + WAY, G + UP, SZ0, SZ1, { size: 0 }), mat.none, { line: true });
  b.add(block(39.25, 40.75, G + 6.84, G + 8.26, SZ1, SZ1 + .05, { size: 1.6, skip: 'z' }), mat.stone, { tint: '#fff8ea' });
  await rest();
  house({ x0: SX0, x1: c0, z0: SZ0, z1: SZ1, h: 3.6, top: 5, ridge: 'x', faces: 'SNW', solid: false, f: { S: [['win', 34.75, 1, 1.1, 1.6]], N: [['door', 34.75, 0, 1.3, 2.5]], W: [['win', 12.4, 1, 1.1, 1.6]] } });
  house({ x0: c1, x1: SX1, z0: SZ0, z1: SZ1, h: 3.6, top: 5, ridge: 'x', faces: 'SNE', solid: false, f: { S: [['door', 45.25, 0, 1.3, 2.5]], N: [['win', 45.4, 1, 1.1, 1.6]], E: [['gate', 12.4, 0, 2.2, 2.6]] } });
  wall(SX0, STATION.p0, SZ0, SZ1, G + 7); wall(STATION.p1, SX1, SZ0, SZ1, G + 7); solids.push(box(STATION.p0, STATION.p1, SZ0, SZ1, G + WAY, G + 7, veil), box(c0 - .7, c1 + .7, SZ0 - 2.5, SZ0, G + 3.6, G + 4.25, veil));
  B.lean(K, { side: 'N', x0: c0, x1: c1, z0: SZ0, z1: SZ1, y: G, u0: -.7, u1: c1 - c0 + .7, deep: 2.5, h: 4.1, drop: .45, kind: 'plank', tint: '#b98a62' });
  for (const x of [c0 + .3, 38.2, 41.8, c1 - .3]) solids.push(box(x - .08, x + .08, SZ0 - 2.2, SZ0, G + 2.6, G + 3.7, veil)), put([{ s: T.strut([x, 2.35, SZ0], [x, 3.76, SZ0 - 2.12], .13), m: 'plain', tint: C.green, line: true }, { s: block(x - .09, x + .09, 2.05, 3.8, SZ0 - .1, SZ0, { size: 0, skip: 'Z' }), m: 'plain', tint: C.green, line: false }], 0, G, 0);
  B.chimney(K, 37.4, 11.4, G + 7.2, G + 9.5); B.chimney(K, 34.2, 11.2, G + 4, G + 5.7);
  b.add(block(PLATFORM.x0, PLATFORM.x1, G - .2, PLATFORM.y, PLATFORM.z0, PLATFORM.z1, { size: 1.8 }), mat.pave, { line: true }); lay(PLATFORM.x0, PLATFORM.x1, PLATFORM.z0, PLATFORM.z0 + .5, PLATFORM.y + .018, 'stone', { size: 1.6, tint: '#fff4e2' });
  solids.push(box(PLATFORM.x0, PLATFORM.x1, PLATFORM.z0, PLATFORM.z1, G - 1, PLATFORM.y, { surface: 'stone' }));
  bench(45.4, PLATFORM.y, 9.85, N, 2.4);
  /* The name of the place, on a board over the way, on both sides. */
  for (const [face, z] of [[0, SZ1], [N, SZ0]]) { put(T.plaque(2.96, 3.44, 4.1), 40, G, z + (face ? -.07 : .07), face); game.writing({ at: { x: 40, y: G + 3.77, z: z + (face ? -.13 : .13) }, face, w: 2.9, h: .62, ground: C.slate, ink: '#fff2cf', fine: 80, same: 'station', draw(pen) { pen.text('ΚΑΜΠΟΣ', 1.45, .22, { size: .38 }); pen.text('ΣΙΔΗΡΟΔΡΟΜΟΣ ΝΑΙΟΧΙΟΥ', 1.45, .49, { size: .14 }); } }); }
  /* Before it: setts, a bench under the clock, two tubs of flowers at the way, a dog in the last sun, a trolley with the trunks of somebody who did not leave. Flowers on the sills. */
  bench(37.4, G, 15, 0, 1.7); bench(34.75, G, 15, 0, 2.4); for (const x of [38.75, 42.1]) { set(T.tub(), x === 38.75 ? 36.1 : x, G, 15.05); post(x === 38.75 ? 36.1 : x, 15.05, G + .5, .32); }
  for (const x of [34.4, 35.1]) set(T.pot(), x, G + 1, SZ1 - .02); for (const x of [37.7, 38.25, 41.7, 42.35]) set(T.pot(), x, G + 4.25, SZ1 - .02); set(T.pot(), 45.1, G + 1, SZ0 + .02); set(T.pot(), 45.65, G + 1, SZ0 + .02);
  set(T.trolley(), 46, G, 16.8, .35); solids.push(circle(46, 16.8, .9, G, G + 1, hide)); barrel(33.3, G, 15); barrel(47.5, G, 10.5);
  await rest();
  { const add = parts(46, G, 16.8, .35);
    add(1.26, 0, .65, .05, .4, .94); add(1.6, 0, .08, .4, .92, .98);
  }
  const dog = thing(T.dog(), 43.7, G, 16.5, -2.3); solids.push(circle(43.7, 16.5, .5, G, G + .5, hide));
  tree(GREEN.x, GREEN.z, 10, 3.6); bench(GREEN.x - 1.5, G, GREEN.z + 1, -.7, 2); put(T.tuft(), 52, G, 15.9); put(T.tuft(), 56.6, G, 20, 1); put(T.poppies(), 51.4, G, 20.6, .4); put(T.poppies(), 27.4, G, 19.8, .4); put(T.tuft(), 31.2, G, 20.6, 1);
  /* What waits for the train (docs/world.md): fish from the coast on a cart, sacks of the plain. Both go with it, and then the cart takes flour home. */
  /* goes: the train takes it along, with its label */
  /* Its plate is part of what stands still, and seen from as far as that. Only the words come when one is near enough for them: until then nothing is missing. goes: it is on something that goes away */
  const labels = [], tag = (x, y, z, face, text, w = 1.5, goes = false) => { if (!goes) b.add(block(-w / 2, w / 2, -.13, .13, -.02, -.008, { size: 0, skip: '' }), mat.plain, { at: pose(x, y, z, face), tint: '#f6ead2', whole: 1 }); labels.push({ t: game.writing({ at: { x, y, z }, face, w, h: .26, ground: '#f6ead2', ink: C.ink, fine: 110, text }), x, z, goes, on: true }); };
  put(T.cart(), 50.4, G, 11.6, .5); shafts(50.4, 11.6, .5); const fish = thing(T.load.fish(), 50.4, G, 11.6, .5), flour = thing(T.load.sacks(), 50.4, G, 11.6, .5); solids.push(turned(50.4, 11.6, 2.6, 1.56, .5, G, G + 1.54, hide)); tag(50.4 + Math.sin(.5) * .72, G + 1.39, 11.6 + Math.cos(.5) * .72, .5, 'ΑΚΤΗ · ΓΙΑ ΤΟ ΒΟΥΝΟ', 1.6, true);
  /* The sacks have their label on a stake before them, towards the line. */
  const STAKE = [{ s: block(-.03, .03, 0, 1.36, -.98, -.92, { size: 0, skip: 'y' }), m: 'plain', tint: '#7a5238', line: false }, { s: block(-.88, .88, 1.04, 1.36, -1.01, -.98, { size: 0 }), m: 'plain', tint: '#f6ead2', line: true }];
  const goods = thing([...moved(T.stack(3), pose(0, 0, 0, 1.2)), ...STAKE], 50.4, PLATFORM.y, 7.7), goodsSolid = box(49.4, 51.4, 6.9, 8.5, G, PLATFORM.y + 1, hide); tag(50.4, PLATFORM.y + 1.2, 6.68, N, 'ΚΑΜΠΟΣ · ΓΙΑ ΤΟ ΒΟΥΝΟ', 1.7, true);
  /* Stones of the Mountain where a way begins: the name of the country, and what lies where in true metres, the Tower last. That of the station stands aside of the way down to the second drawing: Marina waits there, and nothing is to be before her. */
  const TOWER = far.point('tower'), WHERE = { 'ΣΤΑΘΜΟΣ': { x: 40, z: 12 }, 'ΣΙΛΟ': SILO, 'ΑΚΤΗ': { x: 40, z: 70 }, 'ΒΟΥΝΟ': toRegion('k25/plain', { x: -448, y: 4, z: -110 }), 'ΠΥΡΓΟΣ': TOWER };
  for (const [x, z, face, names] of [[36.2, 46.4, 0, ['ΣΤΑΘΜΟΣ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']], [28.4, 11.4, E, ['ΣΙΛΟ', 'ΑΚΤΗ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']], [-72.4, 10.7, E, ['ΣΤΑΘΜΟΣ', 'ΒΟΥΝΟ', 'ΠΥΡΓΟΣ']]]) {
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
  const kitchen = fork({ far: b, game, mat, at, scene, casts, lay, solids, thing });
  await rest();
  /* The ramp for goods, on the other side of the line, as high as the floor of a wagon: cut stone with an edge of wood, a slope for carts, and the crane at its edge. */
  b.add(block(RAMP.x0, RAMP.x1, G - .2, RAMP.y, RAMP.z0, RAMP.z1, { size: 1.6 }), mat.stone, { tint: '#e2cfb4', line: true }); b.add(block(RAMP.x0 - .06, RAMP.x1 + .06, RAMP.y - .16, RAMP.y + .02, RAMP.z1 - .2, RAMP.z1 + .06, { size: 0 }), mat.plain, { tint: '#7a5238', line: true });
  b.add(shape(tri => { const a = RAMP.x1, c = RAMP.x1 + 3.2, y = RAMP.y, z0 = RAMP.z0, z1 = RAMP.z1, u = 2; tri([a, y, z1, 0, 0], [c, G, z1, u, 0], [c, G, z0, u, 1.6]); tri([a, y, z1, 0, 0], [c, G, z0, u, 1.6], [a, y, z0, 0, 1.6]); tri([a, G, z1, 0, 0], [c, G, z1, u, 0], [a, y, z1, 0, .6]); tri([c, G, z0, 0, 0], [a, G, z0, u, 0], [a, y, z0, u, .6]); }, { flat: true }), mat.stone, { tint: '#d9c2a4', line: true });
  solids.push(box(RAMP.x0, RAMP.x1, RAMP.z0, RAMP.z1, G - 1, RAMP.y, { surface: 'stone' })); for (let i = 0; i < 5; i++) solids.push(box(RAMP.x1 + i * .64, RAMP.x1 + (i + 1) * .64, RAMP.z0, RAMP.z1, G - 1, G + (RAMP.y - G) * (1 - (i + .7) / 5), { surface: 'stone' }));
  const CRANE = { x: 28.78, z: 1.12, up: 4.5, long: 4.7 }; put(T.crane(), CRANE.x, RAMP.y, CRANE.z); solids.push(circle(CRANE.x, CRANE.z, .62, G, G + 6));
  tag(31.4, RAMP.y - .5, -.32, N, 'ΒΟΥΝΟ · ΓΙΑ ΤΗΝ ΑΚΤΗ', 1.6);

  /* ---------- The yard: where trains are made ---------- */
  /* North of it the store of the station, a long house of brick: on its wall the telegraph with its ribbon, and the board of the fifth line. East of it the house of the engines. The ground between them is
     free: there lie the four lines with their signs, and nothing of the place stands before the lens that looks at them. */
  await rest();
  const SLATE = { ground: '#2f4a45', ink: '#fff2cf' }, boards = {}, GATES = [-7, -18.6];
  house({ ...STORE, ridge: 'x', foot: .9, over: .7, f: { S: [['gate', 39.4, 0, 3.2, 3.4], ['dark', 42.4, 3.4, .8, .6]], W: [['win', -35.05, 1.6, 1.1, 1.6], ['dark', -35.05, 5.2, .9, .9]], E: [['gate', -35.05, 0, 2.6, 3.2]] } });
  B.lean(K, { side: 'S', ...STORE, y: G, u0: .15, u1: FIFTH.x + 3.6 - STORE.x0, deep: 1.15, h: 4.15, drop: .3 }); B.chimney(K, 24, -36.6, G + 6, G + 8);
  put(T.plaque(6.4, 1.25, 3.35), FIFTH.x, G, FIFTH.z, 0); boards.five = { at: { x: FIFTH.x, y: G + 2.3, z: FIFTH.z + .07 }, face: 0, w: 6.3, h: 2, size: 1.1, fine: 60, ...SLATE };
  set(T.stack(4), 42.4, G, -30.6, .2); solids.push(box(41.4, 43.4, -31.5, -29.8, G, G + 1.3, hide)); crates(36.9, G, -30.9, .3); barrow(41.2, G, -29.4, -2.2); tools(37.4, G, -31.5);
  put(moved(STAKE, pose(0, 0, 0, N)), 42.6, G, -30.56); tag(42.6, G + 1.2, -29.52, 0, 'ΚΑΜΠΟΣ · ΓΙΑ ΤΟ ΒΟΥΝΟ', 1.62);   /* on a stake of its own, as at the station: it hung in the air before the sacks (the user) */
  /* The telegraph: a table under the roof, the machine on it, the ribbon over the rack beside it, the bell. A wire goes from the wall up to a pole of its own, and on to the line. */
  /* What Λένα has sent since yesterday, train by train: a strip of paper from the table down to the ground and on along the wall. Nothing stands on it, and one may walk over it. */
  b.add(shape(tri => { const x = WIRE.x + .8, u = x + .16, { z, h } = RIBBON, p = (x, y, s) => [x, y, z + s * h / 2, 0, 0]; for (const [a, c] of [[p(x - .2, G + .915, 1), p(x + .1, G + .915, 1)], [p(x + .1, G + .915, 1), p(u, G + .02, 1)], [p(u, G + .02, 1), p(RIBBON.x - RIBBON.w / 2, G + .02, 1)]]) { const d = [...a], e = [...c]; d[2] -= h; e[2] -= h; tri(a, c, e); tri(a, e, d); tri(a, e, c); tri(a, d, e); } }, { flat: true }), mat.plain, { tint: '#fff8ea' });
  game.writing({ at: { x: RIBBON.x, y: G + .025, z: RIBBON.z }, face: 'up', look: N, w: RIBBON.w, h: RIBBON.h, ground: '#fff8ea', ink: C.ink, fine: 96, draw(pen) { const { g } = pen; g.fillStyle = '#d9cdb4'; for (let x = .1; x < RIBBON.w; x += .2) for (const y of [.035, RIBBON.h - .035]) g.fillRect(x - .015, y - .015, .03, .03); pen.text(SAID.ribbon, .12, RIBBON.h / 2 + .01, { size: .3, align: 'left', wide: RIBBON.w - .24 }); } });
  /* The six signs with which one writes, on a sloping board at its front edge. */
  { const x = WIRE.x, y = G + 1, z = WIRE.z + .43, tilt = .75; b.add(placed(block(-.72, .72, -.17, .17, -.05, 0, { size: 0 }), pose(x, y, z, 0, 1, -tilt)), mat.plain, { tint: '#4a2f1c' });
    game.writing({ at: { x, y, z }, face: 0, tilt, w: 1.38, h: .3, ground: '#4a2f1c', fine: 170, lift: .008, draw(pen) { ['a', 'b', '∪', '*', '(', ')'].forEach((s, i) => { pen.box(.025 + i * .225, .035, .205, .23, { fill: '#fff1cf', ink: '#1c1208', line: .012 }); pen.text(s === '*' ? '∗' : s, .1275 + i * .225, .15, { size: .22, ink: C.ink }); }); } }); }
  const TAPE = { w: WIRE.w, h: 2, y: G + 2.85 }; put(T.telegraph(), WIRE.x, G, WIRE.z); solids.push(box(WIRE.x - .9, WIRE.x + .9, WIRE.z - .5, WIRE.z + .4, G, G + 1.2, hide)); put(T.rack(TAPE.w, TAPE.h, 2), WIRE.rack, TAPE.y, STORE.z1 + .1); put(T.bracket(), WIRE.x - .95, G + 3.05, STORE.z1 + .04);
  const bell = thing(T.bell(), WIRE.x - .95, G + 3.13, STORE.z1 + .42); bench(26.6, G, -31.25, 0, 1.5);
  /* Beside the store the place of the small car that goes by hand: the station mistress went to the Tower with it. */
  const PARK = { x: 16.8, z: -34.4 };
  for (const s of [-1, 1]) parts(PARK.x, G, PARK.z)(s * .42, 0, .08, 4.6, .06, .16);
  put(T.parked(), PARK.x, G, PARK.z); solids.push(box(PARK.x - .6, PARK.x + .6, PARK.z - 2.36, PARK.z - 2.24, G, G + .5, hide)); put(T.note(), PARK.x, G, PARK.z + 1.7); post(PARK.x, PARK.z + 1.7, G + 1.2, .2);
  solids.push(circle(PARK.x + 1, PARK.z + 1.2, .14, G, G + .44, hide));
  for (const [l, z] of [[12.4, -31.8], [4.6, -17]]) { put(T.fence(l), 13.9, G, z, E); parts(13.9, G, z)(0, 0, .14, l + .14, 0, 1.15); } put(T.poppies(), 13.4, G, -19.8, 1.2); put(T.poppies(1.2), 13.6, G, -26, .3); put(T.tuft(), 14.6, G, -15.4);
  /* The house of the engines: two doors as high as an engine, and before each a piece of track. */
  await rest();
  house({ ...SHED, ridge: 'z', foot: .9, over: .7, f: { W: [...GATES.map(z => ['gate', z, 0, 3.4, 4.4]), ['win', -12.8, 2.3, 1.1, 1.6, { bare: true }]], S: [['win', 54.3, 2.3, 1.1, 1.6, { bare: true }], ['win', 58.9, 2.3, 1.1, 1.6, { bare: true }], ['dark', 56.6, 6.7, 1.1, 1.1]] } });
  B.chimney(K, 56.6, -9, G + 8.4, G + 9.8); B.chimney(K, 56.6, -17, G + 8.4, G + 9.8);
  for (const z of GATES) { band([[47.8, z], [SHED.x0, z]], 3.4, G + .02, 'track'); for (const s of [-.72, .72]) band([[47.8, z + s], [SHED.x0, z + s]], .13, G + .055, 'plain', { tint: '#fff1b8', lit: false }); buffer(47.7, G, z, N); }
  set(T.bunker(), 58.4, G, -1.5); wall(56.9, 59.9, -2.8, -.2, G + 1.2, hide); set(T.sleepers(), 53.4, G, -2.2, .1); solids.push(box(52.1, 54.7, -3.1, -.4, G, G + .7, hide)); set(T.axles(), 48.3, G, -12.8, E); solids.push(box(47.5, 49.1, -14, -11.6, G, G + 1, hide));
  for (const [x, z] of [[54.2, -24.6], [59.6, -24.8]]) poplar(x, z, .95);
  const town = await crossing({ rest, b, solids, mat, T, sheet: at, scene, band, lay, set, casts, roof: spec => B.roof(K, spec), tree, poplar });
  /* The tank from which the engines drink, and a stork on it. */
  put(T.tank(), TANK.x, G, TANK.z, E); solids.push(circle(TANK.x, TANK.z, 2.2, G, G + 9)); casts.push({ round: [TANK.x, TANK.z, 2], h: 8 }); put(T.nest(), TANK.x, G + 8.5, TANK.z);

  /* ---------- The signal, and the way over the rails to its drawing ---------- */
  put(T.signal(), MAST, G, 5.6); post(MAST, 5.6, 5, .3); solids.push(box(MAST - .5, MAST + .5, 5.1, 6.1, G, G + .24, hide)); solids.push(box(MAST - 2.3, MAST + 2.7, 5.4, 5.8, G + T.AT.out - .4, G + T.AT.in + .4, veil));
  for (const [y, name] of [[T.AT.in, 'ΜΠΑΙΝΕΙ'], [T.AT.out, 'ΒΓΑΙΝΕΙ']]) for (const face of [0, N]) game.writing({ at: { x: MAST + 1.44, y: G + y, z: 5.6 + (face ? -.06 : .06) }, face, w: 2.44, h: .66, ground: '#2f5fa8', ink: '#ffffff', fine: 90, text: name });
  for (const z of [LINE - 1.32, LINE - .36, LINE + .36, LINE + 1.32]) b.add(block(22.7, 24.7, G + .03, G + .075, z - (Math.abs(z - LINE) < 1 ? .3 : .42), z + (Math.abs(z - LINE) < 1 ? .3 : .42), { size: 1.6, skip: 'y' }), mat.plank, { tint: '#b98a62', line: true });

  /* ---------- The telegraph of the country ---------- */
  /* It comes over the bridge and up the road, goes into the station at the gable of one wing and out at the other, over the mast of the signal, and west in the edge of the wheat
     north of the line. The poles are those of land/country.js: from far and from near they are the same, and each has its number: how many are left to the Tower. */
  await rest();
  const reg = i => { const p = toRegion('k25/plain', { x: WIRED[i][0], y: WIRED[i][1], z: WIRED[i][2] }); return [p.x, p.y, p.z]; }, mine = WIRED.map((_, i) => i).filter(i => { const [x, , z] = reg(i); return x > -110 && x < 104 && z < 62; }), wires = [], onMast = i => { const [x, , z] = reg(i); return Math.hypot(x - MAST, z - 5.6) < 1; };
  const face = i => { const [x, , z] = reg(i); return z > 20 ? Wt : z > 5 ? N : 0; };
  for (const i of mine) {
    const [x, y, z] = reg(i), a = reg(Math.max(0, i - 1)), c = reg(Math.min(WIRED.length - 1, i + 1)), f = face(i), fx = Math.sin(f), fz = Math.cos(f), mast = onMast(i), up = mast ? 1.98 : 1.74, out = mast ? .17 : .15;
    if (!mast) { put(T.pole(), x, y, z, Math.atan2(a[2] - c[2], c[0] - a[0])); post(x, z, 7, .14); }
    put([{ s: block(-.17, .17, up - .12, up + .12, .1, out - .01, { size: 0 }), m: 'plain', tint: '#2f5fa8', line: false }], x, y, z, f);
    game.writing({ at: { x: x + fx * out, y: y + up, z: z + fz * out }, face: f, w: .32, h: .22, ground: '#2f5fa8', ink: '#ffffff', fine: 110, text: String(WIRED.length - i) });
  }
  const tie = i => { const [x, y, z] = reg(i); return onMast(i) ? [x, G + 6.9, z, 'wall'] : [x, y, z]; }, over = [], hang = (p, n, wires_ = wires) => { for (const [k, s] of [5.4, 5.9].entries()) { const a = p[3] === 'wall' ? p[1] + k * .3 : p[1] + s, c = n[3] === 'wall' ? n[1] + k * .3 : n[1] + s, sag = Math.min(1.1, Math.hypot(n[0] - p[0], n[2] - p[2]) / 22), mid = [(p[0] + n[0]) / 2, (a + c) / 2 - sag, (p[2] + n[2]) / 2]; wires_.push(p[0], a, p[2], ...mid, ...mid, n[0], c, n[2]); } };
  const INTO = [SX1 + .05, G + 4.45, 12.4, 'wall'], OUT = [SX0 - .05, G + 4.45, 12.4, 'wall'], road = mine.filter(i => reg(i)[2] > 20), west = mine.filter(i => reg(i)[2] < 20);
  /* the first of them comes over the canal from a pole of the village: that one is the village's (over) */
  const [x0, y0, z0] = reg(mine[0] - 1);
  [[[x0, y0 + 7.74, z0, 'wall'], ...road.map(tie), INTO], [OUT, ...[...west, west.at(-1) + 1].map(tie)]].forEach((list, k) => list.slice(1).forEach((n, i) => hang(list[i], n, k || i ? wires : over)));
  for (const [x, , z] of [INTO, OUT]) put([{ s: block(-.06, .06, 4.38, 5.2, -.04, .04, { size: 0 }), m: 'plain', tint: C.white, line: false }], x, G, z);
  /* and the short line of the telegraph in the store: from its wall to the pole beside the empty rails, to one behind the drawing, to the first pole along the line */
  { const P1 = [15.2, G, -28.4], P2 = [2.4, G, -14.6], H = [WIRE.x - 1.4, G + 3.7, STORE.z1 + .2, 'wall'], first = tie(west.find(i => !onMast(i))); for (const [p, turn] of [[P1, .8], [P2, 1.1]]) { put(T.pole(), ...p, turn); post(p[0], p[2], 7, .14); } hang(H, P1); hang(P1, P2); hang(P2, first); put([{ s: block(-.09, .09, 3.5, 4.1, 0, .21, { size: 0 }), m: 'plain', tint: C.white, line: false }], H[0], G, STORE.z1); }
  const wireMesh = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(wires, 3)), new THREE.LineBasicMaterial({ color: '#4a4456' }));
  wireMesh.name = 'plain wires'; wireMesh.matrixAutoUpdate = false; wireMesh.frustumCulled = false; scene.add(wireMesh);
  { const chains = T.chains(BRIDGE.x0, BRIDGE.x1, EDGE.south, 68).map((v, i) => i % 3 === 1 ? v + G : v), m = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([...over, ...chains], 3)), wireMesh.material); m.name = 'the wire and the chains of the coast'; m.matrixAutoUpdate = false; scene.add(m); twice.push(m); }

  /* ---------- The road from the bridge ---------- */
  /* The fence, the gate and the ricks are the ones of the village (far/gateway.js). A cart of flour for the coast, which waited for the bridge to come down. Poplars on the east side: their shadows lie on the wheat, the west is open to the sun. */
  await rest();
  put(moved(gateway(true), pose(-OFF.x, 0, -OFF.z)).map(p => p.m === 'straw' ? { ...p, s: wear(p.s, at.straw), m: 'sheet' } : p), 0, G, 0);   /* Nobody had its straw here by that name: of each rick only the tip of its pole was there, in the air over the wheat (the user) */ for (const [x, z, r] of RICKS) solids.push(circle(x - OFF.x, z - OFF.z, r, G, G + r * 1.7)); for (const [x, z, r] of RICKS) casts.push({ round: [x - OFF.x, z - OFF.z, r], h: r * 1.6 });
  for (const s of [1, -1]) { const x = 40 - s * 2.9, a = Math.atan2(.55, 2.8); for (const [from, to] of s > 0 ? [[47.8, 53.09], [54.51, 57.3]] : [[47.8, 57.3]]) wall(x - .08, x + .08, from, to, G + 1.3, hide); solids.push(turned(x + s * .275, 58.7, .16, Math.hypot(.55, 2.8), s * a, G, G + 1.3, hide)); }   /* its last piece turns in to the tower of the bridge (far/gateway.js) */
  parts(37.25, G, -61 - OFF.z, 1.06)(0, 0, 1.22, .13, 1.37, 1.99);
  for (const s of [1, -1]) parts(40 - s * 2.795, G, 48.1, s * 1.78)(s * 1.38, 0, 2.76, .11, .2, 1.66);
  put(T.cart('sacks'), 46, G, 55, 2.5); shafts(46, 55, 2.5); solids.push(turned(46, 55, 2.6, 1.56, 2.5, G, G + 1.54, hide)); tag(46 + Math.sin(2.5 + N) * .72, G + 1.39, 55 + Math.cos(2.5 + N) * .72, 2.5 + N, 'ΚΑΜΠΟΣ · ΓΙΑ ΤΗΝ ΑΚΤΗ', 1.7);
  piledSacks(44.6, G, 52.6, 1.9);
  for (const [x, z] of [[45.8, 44.4], [46.1, 38.4], [45.6, 33.2], [46, 26.4]]) poplar(x, z);
  for (const [x, z, t] of [[36.5, 41.6, 1.4], [43.6, 38.6, 2], [36.3, 29.2, .7], [36.6, 22.6, 2.6]]) put(T.poppies(), x, G, z, t);
  for (const [x, z, t] of [[33.4, 58.9, 0], [30.6, 59.1, 1], [27.2, 58.9, 2], [44.6, 59, .5], [48, 59.1, 1.7], [51.6, 58.9, 2.4]]) put(T.reeds(), x, G - .1, z, t);

  /* ---------- The mills ---------- */
  await rest();
  const rotors = MILLS.map((m, i) => {
    put(T.mill(), m.x, G, m.z, m.face);
    /* The beam from the cap reaches the ground behind the mill. */
    const add = parts(m.x, G, m.z, m.face);
    for (let j = 0; j < 3; j++) add(0, -2.2 - (7.7 - j) * .716, .14, .72, j, j + 1);
    add(0, 2.65, 1.8, .34, 0, 2.9);
    solids.push(circle(m.x, m.z, 2.8, G, G + 10)); casts.push({ round: [m.x, m.z, 2.4], h: 9, most: 16 }); const g = thing(T.rotor(), m.x + Math.sin(m.face) * T.HUB.z, G + T.HUB.y, m.z + Math.cos(m.face) * T.HUB.z, m.face); g.rotation.order = 'YXZ'; g.rotation.z = .4 + i * .5; return g; });
  /* What a miller leaves at his door: sacks, an old stone, a barrel. At the first the barrow he came back with, and his hens. */
  MILLS.forEach((m, i) => { const at_ = (a, r) => [m.x + Math.sin(m.face + a) * r, m.z + Math.cos(m.face + a) * r]; piledSacks(...[at_(.95, 3.6)[0], G, at_(.95, 3.6)[1]], m.face + .6); millstone(...[at_(-1, 3.1)[0], G, at_(-1, 3.1)[1]], m.face - 1 + N); barrel(...[at_(-1.7, 3.2)[0], G, at_(-1.7, 3.2)[1]]); if (!i) barrow(...[at_(.45, 4.2)[0], G, at_(.45, 4.2)[1]], m.face + 2); });
  { const m = MILLS[0]; b.add(placed(shape(tri => { const w = .23, h = .6, [u0, v0, u1, v1] = at.paper; tri([-w, 0, 0, u0, v0], [w, 0, 0, u1, v0], [w, h, 0, u1, v1]); tri([-w, 0, 0, u0, v0], [w, h, 0, u1, v1], [-w, h, 0, u0, v1]); }, { flat: true }), pose(m.x + Math.sin(m.face) * 2.76 + Math.cos(m.face) * .3, G + 1.25, m.z + Math.cos(m.face) * 2.76 - Math.sin(m.face) * .3, m.face)), mat.sheet, {}); }   /* what the miller wrote before he left */
  tree(-27.6, 26.8, 5.6, 2.3, C.leafDark);

  /* ---------- What the fields leave ---------- */
  /* Three fields are mown: sheaves stand in rows, as they were bound. On the northern one the ricks of last summer and a cart half loaded. Beside the road they stand in the middle, in one row:
     along its edges the scythes go. */
  await rest();
  const SHEAVES = [[9, 4.6, 2.2], [5, 2.6, 2.4], [3, 2.7, 2.6], [0, 1, 1]];
  for (const [k, m] of MOWN.entries()) for (let i = 0; i < SHEAVES[k][0]; i++) { const [, dx, dz] = SHEAVES[k], x = m.x0 + 1.6 + (i % 3) * dx + (i * 37 % 10) / 14, z = k === 1 ? m.z1 - 2 - Math.floor(i / 3) * dz - (i % 3) * .5 : m.z0 + (k ? 4.2 : 6.4) + Math.floor(i / 3) * dz + (i * 53 % 10) / 12; set(T.sheaf(), x, G, z, i * 1.3); }
  for (const [x, z] of [[-33.6, -8.6], [-38.9, -6.6]]) { put(T.rick(), x, G, z, x); solids.push(circle(x, z, 2.1, G, G + 3.5)); casts.push({ round: [x, z, 1.9], h: 3 }); }
  set(T.cart('hay'), -32.6, G, -2.4, .25); shafts(-32.6, -2.4, .25); solids.push(turned(-32.6, -2.4, 2.6, 1.56, .25, G, G + 1.6, hide), turned(-32.6, -2.4, 1.22, .76, .25, G + 1.6, G + 2.2, hide));
  put(T.scarecrow(), CROW.x, G, CROW.z, N); post(CROW.x, CROW.z, 3, .2); parts(CROW.x, G, CROW.z)(0, 0, 1.9, .08, 1.5, 1.58);
  /* Who works in them. The far country has the same five at the same places (far/folk.js), so that from the village one sees them as well, and here a small figure of the same kind stands for each
     as long as he is far away. Near by he is somebody (farm.js), and his figure is gone: until. The one who walks goes on where the other left off: PACE, as in far/people.js. */
  await rest();
  const PACE = 1.25, fieldwork = { real: {}, ahead: 0 }, field = crowd(FIELD.map(f => ({ ...f, y: G, until: f.id })), { bake: n => bake(n, [0, 3, 0]), ground: () => G }), folk = new THREE.Mesh(new THREE.BufferGeometry(), mat.plain); { const g = folk.geometry, p = new THREE.BufferAttribute(new Float32Array(field.corners * 3), 3); p.setUsage(THREE.DynamicDrawUsage); g.setAttribute('position', p); g.setAttribute('color', new THREE.Float32BufferAttribute(field.color, 3)); g.setIndex(field.index); folk.name = 'people in the fields'; folk.position.set(-OFF.x, 0, -OFF.z); folk.frustumCulled = false; scene.add(folk); folk.userData.sift = sieve(folk, { made: herd(field.each, g.index.array) }); }   /* each of them only where one sees him: asked with the eye of the country, whose metres are theirs */

  /* ---------- Where the rails part, its cabin ---------- */
  /* A room of brick for the levers, and over it a cabin of boards with glass all round, from which one sees both lines. A stair of wood goes up its south side. */
  const HX0 = HUT.x - 1.6, HX1 = HUT.x + 1.6, HZ0 = HUT.z - 1.5, HZ1 = HUT.z + 1.5;
  house({ x0: HX0, x1: HX1, z0: HZ0, z1: HZ1, h: 3.1, top: 3.1, ridge: null, solid: false, f: { N: [['win', HUT.x - .2, 1.15, 1.2, 1.5, { bare: true }]], E: [['door', HUT.z + .3, 0, 1.2, 2.45]], W: [['win', HUT.z, 1.15, 1, 1.4]] } });
  house({ x0: HX0 - .3, x1: HX1 + .3, z0: HZ0 - .3, z1: HZ1 + .3, from: 3.1, h: 5.6, top: 7, ridge: 'x', wall: 'plank', tint: '#ecdfc2', foot: 0, corners: false, over: .5, solid: false,
    f: { N: [['panes', HUT.x, 3.95, 3.2, 1.25]], E: [['panes', HUT.z, 3.95, 3, 1.25]], W: [['panes', HUT.z, 3.95, 3, 1.25]], S: [['door', HUT.x - 1.1, 3.14, 1, 2.2, { deep: .1 }], ['panes', HUT.x + .7, 3.95, 1.5, 1.25]] } });
  b.add(block(HX0 - .4, HX1 + .4, G + 3, G + 3.14, HZ0 - .4, HZ1 + .4, { size: 0 }), mat.plain, { tint: '#7a5238', line: true });
  wall(HX0 - .3, HX1 + .3, HZ0 - .3, HZ1 + .3, G + 7.5);
  put([{ s: block(-1, .6, .98, 1.06, -1.95, -1.5, { size: 0 }), m: 'plain', tint: '#c9a07a', line: true }], HUT.x, G, HUT.z);
  /* the stair: boards on two beams, from the east up to the door in the west, and a landing */
  { const z0 = HZ1 + .32, z1 = z0 + .95, xa = HX1 + 1, xb = HUT.x - .5, top = 3.1, l = Math.hypot(xa - xb, top) / 2.4;
    b.add(shape(tri => { const q = (p0, p1, p2, p3, u, v) => { tri([...p0, 0, 0], [...p1, u, 0], [...p2, u, v]); tri([...p0, 0, 0], [...p2, u, v], [...p3, 0, v]); };
      const A0 = [xa, G, z1], A1 = [xa, G, z0], B0 = [xb, G + top, z1], B1 = [xb, G + top, z0], t = .16, a0 = [xa, G - t, z1], a1 = [xa, G - t, z0], b0 = [xb, G + top - t, z1], b1 = [xb, G + top - t, z0];
      /* Keep the two stringers, with a tread and a riser between them. */
      for (let i = 0; i < 14; i++) {
        const x = xa + (xb - xa) * i / 14, u = x + (xb - xa) / 14, y = G + top * i / 14, v = y + top / 14;
        q([x, y, z1], [x, y, z0], [x, v, z0], [x, v, z1], .6, .14);
        q([x, v, z0], [u, v, z0], [u, v, z1], [x, v, z1], .14, .6);
        tri([x, y, z1, 0, 0], [x, v, z1, 0, .14], [u, v, z1, .14, .14]);
        tri([x, v, z0, 0, .14], [x, y, z0, 0, 0], [u, v, z0, .14, .14]);
      }
      q(a1, a0, b0, b1, .4, l); q(a0, A0, B0, b0, .1, l); q(A1, a1, b1, B1, .1, l);
    }, { flat: true }), mat.plank, { tint: '#b98a62', line: true });
    b.add(block(HX0 - .3, xb, G + top - .12, G + top, HZ1 + .3, z1, { size: 1.6 }), mat.plank, { tint: '#b98a62', line: true }); for (const x of [HX0 - .2, xb, xa - .1]) b.add(block(x - .06, x + .06, G, G + (x === xa - .1 ? 1 : top + 1), z1 - .12, z1 + .012, { size: 0, skip: 'y' }), mat.plain, { tint: '#7a5238' });
    b.add(shape(tri => { for (const up of [.95, .5]) { const p = [[xa - .1, G + up, z1 - .06], [xb, G + top + up, z1 - .06], [xb, G + top + up + .08, z1 - .06], [xa - .1, G + up + .08, z1 - .06]]; tri([...p[0], 0, 0], [...p[1], 1, 0], [...p[2], 1, 1]); tri([...p[0], 0, 0], [...p[2], 1, 1], [...p[3], 0, 1]); tri([...p[1], 0, 0], [...p[0], 1, 0], [...p[3], 1, 1]); tri([...p[1], 0, 0], [...p[3], 1, 1], [...p[2], 0, 1]); } }, { flat: true }), mat.plain, { tint: '#7a5238' });
    for (const up of [.5, .95]) b.add(block(HX0 - .2, xb, G + top + up, G + top + up + .08, z1 - .1, z1 - .02, { size: 0, skip: 'xX' }), mat.plain, { tint: '#7a5238' });
    wall(HX0 - .3, xa, z0, z1, G + 3.2); casts.push({ box: [HX0 - .3, HX1 + .3, HZ0 - .3, z1], h: 5.6, top: 7, ridge: 'x' }); }
  put([{ s: block(-.07, .07, 6.2, 7.9, -.07, .07, { size: 0, skip: 'y' }), m: 'plain', tint: '#3d4a4a', line: true }], HUT.x + 1.1, G, HUT.z - .6); churn(HX1 + .5, G, HZ0 + .2); tools(HX0 - .25, G, HUT.z + .9, Wt); set(T.pot(), HUT.x + .3, G + 1.06, HUT.z - 1.72);
  tree(HUT.x + 5.6, HUT.z + 5.4, 8.4, 3);
  /* A lamp beside each track, on its own post, with the name of where it goes. They look at whoever stands at the drawings in the south, turned a little towards the train that comes from the east. */
  await rest();
  const TURNED = .16;
  for (const [id, name] of [['mountain', 'ΒΟΥΝΟ'], ['silo', 'ΣΙΛΟ']]) { const { x, z } = LAMPS[id], f = TURNED; put(T.guard(), x, G, z, f); post(x, z, 4.6, .3); for (const s of [1, -1]) game.writing({ at: { x: x + Math.sin(f) * .06 * s, y: G + 2.38, z: z + Math.cos(f) * .06 * s }, face: s > 0 ? f : f + N, w: 1.96, h: .52, ground: '#2f5fa8', ink: '#ffffff', fine: 100, text: name }); }

  /* ---------- The stop ---------- */
  b.add(block(STOP.x0, STOP.x1, G - .2, STOP.y, STOP.z0, STOP.z1, { size: 1.8 }), mat.pave, { line: true }); lay(STOP.x0, STOP.x1, STOP.z0, STOP.z0 + .5, STOP.y + .018, 'stone', { size: 1.6, tint: '#fff4e2' }); solids.push(box(STOP.x0, STOP.x1, STOP.z0, STOP.z1, G - 1, STOP.y, { surface: 'stone' }));
  /* A shelter of boards at its western end, open to the line, a bench in it, cans of milk that wait. */
  { const y = STOP.y, x0 = -87.7, x1 = -84.9, z0 = 8.3, z1 = 9.9, P_ = (bx, tint = '#dfe6d2', line = true) => b.add(block(...bx, { size: 1.6, skip: 'y' }), mat.plank, { tint, line });
    P_([x0, x1, y, y + 2.7, z1 - .12, z1]); P_([x0, x0 + .12, y, y + 2.7, z0 + .5, z1 - .12]); P_([x1 - .12, x1, y, y + 2.7, z0 + .5, z1 - .12]);
    B.roof(K, { x0, x1, z0: z0 - .2, z1, y, h: 2.7, top: 3.45, ridge: 'x', over: .35 }); for (const x of [x0 + .08, x1 - .08]) B.post(K, x, z0, y, y + 2.91, .07, C.green);
    b.add(T.ends(x0, x1, z0 - .2, z1, y + 2.7, y + 3.45), mat.plank, { tint: '#dfe6d2' });
    bench((x0 + x1) / 2, y, 9.45, N, 2); wall(x0, x1, z1 - .12, z1, y + 2.7); for (const x of [x0, x1 - .12]) wall(x, x + .12, z0 + .5, z1 - .12, y + 2.7); solids.push(box(x0 - .35, x1 + .35, z0 - .55, z1 + .35, y + 2.6, y + 3.5, veil)); post(x0 + .08, z0, 3.6); post(x1 - .08, z0, 3.6); casts.push({ box: [x0, x1, z0, z1], h: 2.7, top: 3.4, ridge: 'x' });
    b.add(B.frame('W', x0, x1, z0, z1, y).quad(.55, 1.05, 1.2, 1.9, .02, at.paper), mat.sheet, {}); for (const [x, z] of [[-88.6, 7], [-89.1, 7.3]]) churn(x, G, z); }
  /* The stop sign can hide both Tasos and the pigeon. The lens goes round its posts at eye level. */
  put(T.board(2.4, 2.4, 2.95), -73.4, STOP.y, 9.6, N);
  for (const x of [-74.7, -72.1]) solids.push(circle(x, 9.6, .16, G, 3));
  for (const f of [0, N]) game.writing({ at: { x: -73.4, y: G + 2.875, z: 9.6 + (f ? -.07 : .1) }, face: f, w: 2.3, h: .45, ground: C.slate, ink: '#fff2cf', fine: 90, text: 'ΣΤΑΣΗ ΣΙΛΟ' });
  /* How the sacks come: down the long chute from the silo, over the rails, onto the table. There they lie in a row, and one after the other goes over the flap into the wagon. */
  put(T.chute(CHUTE.way, CHUTE.w, CHUTE.feet, (x, y, z, u, v) => {
    const add = parts(CHUTE.x, G, z), n = Math.ceil((v - y) / .32);
    for (let i = 0; i < n; i++) add(x + (u - x) * (i + .5) / n, 0, .13, .1, y + (v - y) * i / n, y + (v - y) * (i + 1) / n);
  }), CHUTE.x, G, 0); for (const [z, y] of CHUTE.way.slice(3, 6)) solids.push(box(CHUTE.x - CHUTE.w / 2, CHUTE.x + CHUTE.w / 2, z - .5, z + .6, G + y - 1, G + y + .4, veil)); for (const z of CHUTE.feet) for (const s of [-1, 1]) { const y = z > 0 ? 6 : 7 - z * .24; solids.push(circle(CHUTE.x + s * (CHUTE.w / 2 + .1 + y * .05), z, .2, G, G + 5, hide)); }
  /* The last metre hangs over the rollers. A sack slides between two upstanding boards. */
  for (const [z, y, d, h] of [[7.35, 1.35, .5, .3], [6.9, 1.81, .4, .62], [6.5, 2.44, .4, .64], [6, 3.23, .6, .94]]) {
    const add = parts(CHUTE.x, G, z);
    add(0, 0, CHUTE.w, d, y - .1, y + .02);
    for (const s of [-1, 1]) add(s * CHUTE.w / 2, 0, .08, d, y - h / 2, y + .42);
  }
  put(T.table(TABLE.x1 - TABLE.x0, TABLE.d, TABLE.h), (TABLE.x0 + TABLE.x1) / 2, STOP.y, TABLE.z); solids.push(box(TABLE.x0, TABLE.x1, TABLE.z - .55, TABLE.z + .55, G, STOP.y + 1.1, hide)); casts.push({ box: [CHUTE.x - .5, CHUTE.x + .5, -28, 2], h: 1.4 });
  put([{ s: block(-.62, .62, TABLE.h - .1, TABLE.h, -.62, .06, { size: 1.6 }), m: 'plank', tint: '#b98a62', line: true }, ...[-.5, .5].map(x => ({ s: block(x - .06, x + .06, 0, TABLE.h - .1, -.5, -.38, { size: 0, skip: 'yY' }), m: 'plain', tint: '#7a5238', line: false }))], STANDS.stop - 9 + 1.88, STOP.y, TABLE.z - TABLE.d / 2);   /* the board from the rollers to the flap of the wagon */
  { const add = parts(STANDS.stop - 9 + 1.88, STOP.y, TABLE.z - TABLE.d / 2);
    add(0, -.28, 1.24, .68, TABLE.h - .1, TABLE.h);
    for (const x of [-.5, .5]) add(x, -.44, .12, .12, 0, TABLE.h - .1);
  }
  /* For whoever counts them by hand: a stool with a box and five pebbles, before the table. */
  const TRAY = { x: -80.6, y: STOP.y, z: 9.5 }; put(T.tray(), TRAY.x, TRAY.y, TRAY.z); solids.push(box(TRAY.x - .76, TRAY.x + .76, TRAY.z - .32, TRAY.z + .32, G, TRAY.y + .9, hide));
  /* Where the land ends in the west: the line goes on over the water on bare rails, and a beam stands across the way beside it. */
  put(T.hurdle(), -98.1, G, 8.2); solids.push(box(-98.3, -97.9, 6.7, 9.7, G, G + 1.1, hide));
  /* Round the drawings: sheaves at their corners, and the roller that made them hard. */
  for (const [x, z] of [[-48.2, 23.8], [-73.6, 24.2], [-98, 22.4], [23, 23.4]]) set(T.sheaf(), x, G, z, x); set(T.roller(), -46.2, G, 20.6, .5);

  { const add = parts(-46.2, G, 20.6, .5);
    add(0, 0, 1.2, .82, 0, .84); add(0, 1.48, 1.5, .08, .38, .46);
    for (const x of [-.715, .715]) add(x, .75, .07, 1.5, .38, .46);
  }

  /* ---------- The silo, the dovecote ---------- */
  put(T.silo(), SILO.x, G, SILO.z); solids.push(circle(SILO.x, SILO.z, SILO.r + .1, G, G + 18), box(SILO.x + 4.4, SILO.x + 5.95, SILO.z - 1.55, SILO.z + 1.55, G, G + 3.4, hide)); casts.push({ round: [SILO.x, SILO.z, SILO.r], h: 12 });
  put([{ s: block(-.75, .75, 12.9, 14.6, 4.4, 5.35, { size: 1.6, skip: 'z' }), m: 'plank', tint: '#a87a56', line: true }], CHUTE.x + .3, G, SILO.z);
  put(T.stack(3), -73.4, G, -37.4, .4); solids.push(box(-74.4, -72.4, -38.2, -36.6, G, G + 1.1, hide)); piledSacks(-75.4, G, -39.4, 2.1);
  put(T.dovecote(), COTE.x, G, COTE.z); post(COTE.x, COTE.z, 4, .2); casts.push({ box: [COTE.x - .9, COTE.x + .9, COTE.z - .5, COTE.z + .5], h: 4 });
  /* A barrow at the porch, and poplars against the north wind. */
  barrow(-75.6, G, -31.4, 1.2); barrel(SILO.x + 4.1, G, SILO.z + 2.6); crates(-69.4, G, -29.6, .5);
  for (const x of [-66.4, -61.8, -57.2, -52.6]) poplar(x, -49.8 + (x % 2) * .3);

  /* ---------- Lanterns of the road ---------- */
  /* They have burnt since yesterday, and ask nothing. The cable of each hangs in a knot under the lamp (docs/world.md). */
  const flames = instanced(T.flame(), LANTERNS.length, mat.plain, scene, 'flames');
  await rest();
  LANTERNS.forEach(([x, z], i) => { const y = i < 2 ? PLATFORM.y : G; put(T.lantern(), x, y, z); post(x, z, y + 3, .14); set(T.knot(), x + .1, y + 2.22, z); flames.setMatrixAt(i, new THREE.Matrix4().makeTranslation(x, y, z)); });

  /* ---------- What moves ---------- */
  const shore = await createShore({ rest, scene, b, mat, at, T, house, band, lay, solids, casts, west: W1, beyond: W0, far: FAR });
  const BESIDE = { sign: { z: Infinity }, ramp: { z: RAMP.z0 - .1 }, train: { z: 2.15 } };   /* z: the eaves of the train hang over its side, and on the ramp lie stones, with the crane over them */
  function narrow(x, z) {
    if (x > -79 && x < -68 && z > 6 && z < 14) return BESIDE.sign;
    if (z < -3.7 || z > 2.6 || x < 27.4 || x > 53.2) return true;
    if (x < 37.3) return z < RAMP.z0 ? BESIDE.ramp : true;
    return train.at === 'platform' && !train.moving ? BESIDE.train : true;
  }
  const world = { solids, benches, floor: 0, ground, slide: tiles, narrow, surface: (floor, x, z) => floor?.surface ?? (floor?.tag === 'disc' ? 'bronze' : wheatAt(x, z) ? 'straw' : 'soil') };   /* narrow: beside a house the lens comes near him, as in the village (camera.js), and never climbs over its roof. Between the small lines and the train there is no room for it behind him: there it turns aside */
  await rest();
  const train = await createTrain({ rest, game, scene, look, solids, world, heard, hides });
  /* Lamps that say something: a ball of light, and a soft one round it, which one sees across the fields. */
  const RED = '#ff4a34', GREEN_ = '#4df088', DEAD = '#6a6472', ball = new THREE.OctahedronGeometry(.27, 1), glow = createGlow(4); scene.add(glow.mesh); let burning = 0;
  await rest();
  const light = (x, y, z, size, least) => { const i = burning++, m = new THREE.Mesh(ball, new THREE.MeshBasicMaterial({ color: DEAD })); m.position.set(x, y, z); m.scale.setScalar(size); scene.add(m); return { set(colour, on = true) { m.material.color.set(on ? colour : DEAD); glow.set(i, { x, y, z, r: size * .5, least, colour, on }); } }; };
  const arms = Object.fromEntries(['in', 'out'].map(id => { const y = G + T.AT[id], g = thing(T.arm(), MAST - .1, y, 5.6), l = light(MAST - .42, y - .02, 5.6, 1, .034); g.position.z = 5.6 + .1; l.set(RED); return [id, { g, l, to: 0 }]; }));
  const guards = Object.fromEntries(Object.entries(LAMPS).map(([id, { x, z }]) => [id, light(x + Math.sin(TURNED) * .25, G + 3.2, z + Math.cos(TURNED) * .25, 1.3, .022)])); for (const g of Object.values(guards)) g.set(GREEN_, false);
  const blade = thing([{ s: block(-3, 0, 0, .06, -.07, .07, { size: 0 }), m: 'plain', tint: '#fff1b8', line: false, lit: false }], -45.6, G + .05, LINE - .72); let bladeTo = -.12;
  /* Levers: a foot and a handle that goes down and comes back. */
  const LEVERS = { entry: [LEVER.x, LEVER.z], switch: [-49.4, 6.2] }, levers = {};   /* the first leans to one side or the other and stays so until told otherwise */
  for (const [id, [x, z]] of Object.entries(LEVERS)) { put([{ s: block(-.22, .22, 0, .3, -.16, .16, { size: 0 }), m: 'plain', tint: '#4b3a4c', line: true }], x, G, z); const h = thing([{ s: block(-.05, .05, 0, 1.15, -.05, .05, { size: 0 }), m: 'plain', tint: C.brass, line: true }, { s: block(-.09, .09, 1.1, 1.32, -.09, .09, { size: 0 }), m: 'plain', tint: C.red, line: true }], x, G + .2, z); if (id === 'switch') h.rotation.x = -.45; levers[id] = { h, t: 9, to: 0 }; post(x, z, G + (id === 'entry' ? 1.52 : 1.39), .16); }

  /* The switch handle leans over its base towards the track. */
  parts(-49.4, G, 6.2)(0, -.45, .18, .27, .99, 1.43);
  /* The crane: six blocks of the Mountain, one after the other out of the wagon and onto the ramp, about a minute. hook: a, where the beam points (0: towards the line), r along it, y of what holds the block. */
  await rest();
  const jib = thing(T.jib(CRANE.long, CRANE.up), CRANE.x, RAMP.y, CRANE.z), runner = thing(T.runner()), claw = thing(T.hook()), rope = new THREE.Mesh(new THREE.BoxGeometry(.06, 1, .06), new THREE.MeshBasicMaterial({ color: '#3a3040' })); rope.geometry.translate(0, -.5, 0); scene.add(rope);
  const polar = (x, z) => ({ a: Math.atan2(x - CRANE.x, z - CRANE.z), r: Math.hypot(x - CRANE.x, z - CRANE.z) }), swung = (a, l) => ({ x: CRANE.x + Math.sin(a) * l, z: CRANE.z + Math.cos(a) * l }), BLOCK = 1, REST = { a: E, r: 3.2, y: RAMP.y + 2.5 }, HIGH = 4.85, WEIGHS = 2.4;
  /* the upper three first. In the wagon: x from its middle, height over its floor. On the ramp: two rows */
  const stones = [[1.42, 1], [0, 1], [-1.42, 1], [1.42, 0], [0, 0], [-1.42, 0]].map(([x, up], i) => ({ g: thing([{ s: block(-.62, .62, 0, BLOCK, -.5, .5, { size: 1.6 }), m: 'stone', tint: ['#f6eaf0', '#efe0ea', '#fbf2f4'][i % 3], line: true }]), x, up, to: { x: 30.72 + (i % 3) * 1.34, z: i < 3 ? .3 : 1.46 }, on: 'wagon' }));
  let craning = null, hook = { ...REST };
  function placeStones() {
    for (const s of stones) {
      /* Only a block set down on the ramp stays put. Rebuild the index once on landing or reset. */
      if (s.on === 'ramp' && !s.body) {
        const { x, z } = s.to;
        s.body = box(x - .62, x + .62, z - .5, z + .5, RAMP.y, RAMP.y + BLOCK, hide);
        solids.push(s.body); world.grid = null;
      } else if (s.body && s.on !== 'ramp') {
        solids.splice(solids.indexOf(s.body), 1); s.body = null; world.grid = null;
      }
      const p = s.on === 'wagon' ? train.spot(3, s.x, 1.04 + s.up * BLOCK) : s.on === 'ramp' ? { ...s.to, y: RAMP.y } : { ...swung(hook.a, hook.r), y: hook.y - BLOCK }; s.g.position.set(p.x, p.y, p.z); s.g.rotation.y = s.on === 'hook' ? hook.a - s.from : 0; s.g.visible = s.on !== 'wagon' || train.at !== 'away';
    }
  }
  function placeCrane() { const p = swung(hook.a, hook.r), y = RAMP.y + CRANE.up - .4; jib.rotation.y = runner.rotation.y = claw.rotation.y = hook.a; runner.position.set(p.x, y, p.z); claw.position.set(p.x, hook.y, p.z); rope.position.set(p.x, y - .2, p.z); rope.scale.y = Math.max(.05, y - .2 - hook.y - .3); }
  function unloaded(yes) { craning = null; for (const s of stones) s.on = yes ? 'ramp' : 'wagon'; hook = { ...REST }; placeStones(); placeCrane(); }
  await rest();
  const soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * soft(Math.min(1, k));
  function crane(dt) {
    if (train.at === 'platform' && !train.moving && !craning) { const s = stones.find(s => s.on === 'wagon'); if (s) { craning = { s, t: 0, i: 0, was: { ...hook } }; heard('crane', { ...swung(0, 4), y: 5 }); } }
    if (!craning) { if (hook.a !== REST.a || hook.y !== REST.y) { const go = (k, step) => { hook[k] += Math.sign(REST[k] - hook[k]) * Math.min(Math.abs(REST[k] - hook[k]), dt * step); }; go('a', .7); go('r', .9); go('y', .9); placeCrane(); } return; }
    if (train.at !== 'platform') return void unloaded(true);
    const c = craning, { s, was } = c, o = train.spot(3, s.x, 0), from = polar(o.x, o.z), to = polar(s.to.x, s.to.z), low = train.spot(3, 0, 1.04 + (s.up + 1) * BLOCK).y, down = RAMP.y + BLOCK;
    const PARTS = [[2.2, k => { hook.a = mix(was.a, from.a, k); hook.r = mix(was.r, from.r, k); hook.y = mix(was.y, HIGH, k * 1.6); }], [1.2, k => { hook.y = mix(HIGH, low, k); }], [1.6, k => { if (s.on === 'wagon') { s.on = 'hook'; s.from = hook.a; } hook.y = mix(low, HIGH, k); }], [WEIGHS, k => { hook.a = mix(from.a, to.a, k); hook.r = mix(from.r, to.r, k); }],
      [1.5, k => { hook.y = mix(HIGH, down, k); }], [1.3, k => { if (s.on !== 'ramp') { s.on = 'ramp'; heard('stone', { ...s.to, y: 2 }); } hook.y = mix(down, HIGH, k); }]];
    c.t += dt; const [secs, move] = PARTS[c.i]; move(c.t / secs); placeStones(); placeCrane(); if (c.t >= secs) { c.t = 0; if (++c.i === PARTS.length) craning = null; }
  }

  /* ---------- Sacks: one thing to draw for all that move or lie at the stop, one for those in the wagon ---------- */
  /** The same with a dark edge: a second one behind it, a little larger, turned inside out. */
  const black = new THREE.MeshBasicMaterial({ color: '#1c1208', side: THREE.BackSide }), edged = (parts, n, material, to, name) => { const m = instanced(parts, n, material, to, name), edge = new THREE.InstancedMesh(m.geometry, black, n); edge.name = `${name} edge`; edge.frustumCulled = false; to.add(edge); return [m, edge]; };
  const MOST = 24, FULL = 15, sacksOf = (n, to) => edged(T.sack(), n, mat.sheet, to, 'sacks');
  const lying = sacksOf(MOST, scene), inside = sacksOf(FULL, train.cars[3]), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), p4 = new THREE.Vector3(), s4 = new THREE.Vector3(), lie = ([m, edge], i, x, y, z, turn = 0, tip = 0, size = 1) => { q4.setFromEuler(e4.set(tip, turn, 0, 'YXZ')); m.setMatrixAt(i, m4.compose(p4.set(x, y, z), q4, s4.setScalar(size))); edge.setMatrixAt(i, m4.compose(p4.set(x, y - .012, z), q4, s4.set(1.05 * size, 1.1 * size, 1.07 * size))); };
  const DECK = STOP.y + TABLE.h, FLAP = { x: STANDS.stop - 9 + 1.88, z: LINE + 1.25 }, slot = i => { const layer = Math.floor(i / 6), k = i % 6; return { x: FLAP.x - .05 - k * 1 - (layer % 2) * .45, y: DECK + layer * .32, z: TABLE.z + (layer % 2 ? .06 : 0), turn: (k * 7 + layer * 3) % 5 * .05 - .1 }; };
  const long = CHUTE.way.slice(1).map(([z, y], i) => Math.hypot(z - CHUTE.way[i][0], y - CHUTE.way[i][1])), slide = long.reduce((n, l) => n + l, 0), onChute = d => { let i = 0; while (i < long.length - 1 && d > long[i]) d -= long[i++]; const [a, p] = CHUTE.way[i], [c, q] = CHUTE.way[i + 1], t = Math.min(1, d / long[i]); return { z: a + (c - a) * t, y: G + p + (q - p) * t, tip: Math.atan2(p - q, c - a) }; };
  const sacks = [], loading = [], sliding = []; let count = 0, held = 0, changed = true;   /* sacks: those on the table in their order, the first is the next to go. loading, sliding: on their way */
  const bag = (i, k = 1) => { const s = slot(i); return { ...s, at: i, k }; };
  function lift(n) { held = Math.max(0, Math.min(FULL, n)); for (let i = 0; i < FULL; i++) { const layer = Math.floor(i / 6), k = i % 6; if (i < held) lie(inside, i, -1.9 + (k % 3) * 1.25 + (layer % 2) * .3, 1.04 + layer * .32, (k > 2 ? .52 : -.52) + (layer % 2 ? .08 : 0), ((i * 37) % 7) * .06 - .18); else { inside[0].setMatrixAt(i, m4.makeScale(0, 0, 0)); inside[1].setMatrixAt(i, m4); } } for (const m of inside) { m.count = held; m.instanceMatrix.needsUpdate = true; m.visible = held > 0; } }
  let visit = 0;   /* what still waits for a sack from before put() waits for nothing */
  /* Beyond the last visible sack the panel counts the overflow. Load those first. */
  const ramp = {
    get count() { return count; }, wagon(n) { if (n !== undefined) lift(n); return held; },
    put(n) { visit++; for (const o of [...sliding, ...loading]) o.done(false); sliding.length = loading.length = sacks.length = 0; count = Math.max(0, Math.round(n)); for (let i = 0; i < Math.min(count, MOST - 4); i++) sacks.push(bag(i)); changed = true; return ramp; },
    down() { const i = count++; if (i >= MOST - 4) return Promise.resolve(true); heard('sack-slide', { x: CHUTE.x, y: 8, z: -4 }); return new Promise(done => sliding.push({ i, d: 0, v: 3.4, t: 0, done })); },
    load() { if (!count) return Promise.resolve(false); if (count > MOST - 4) { count--; return Promise.resolve(true); } const mine = visit; return new Promise(done => { const go = () => { if (mine !== visit) return void done(false); const s = sacks.shift(); if (!s) return void wait(.05).then(go); count--; sacks.forEach((o, i) => { Object.assign(o, { from: { x: o.x, y: o.y, z: o.z }, ...slot(i), at: i, k: 0 }); }); heard('sack-load', { x: FLAP.x, y: 2, z: FLAP.z }); loading.push({ x: s.x, y: s.y, z: s.z, turn: s.turn, t: 0, done }); }; go(); }); }
  };
  const waits = [], wait = secs => new Promise(done => waits.push({ secs, done }));
  function carry(dt) {
    for (const w of [...waits]) if ((w.secs -= dt) <= 0) { waits.splice(waits.indexOf(w), 1); w.done(true); }
    if (!changed && !sliding.length && !loading.length && sacks.every(s => s.k >= 1)) return;
    changed = false; let n = 0;
    for (const s of sacks) { if (s.k < 1) s.k = Math.min(1, s.k + dt / .4); const k = s.k * s.k * (3 - 2 * s.k), f = s.from ?? s; lie(lying, n++, f.x + (s.x - f.x) * k, f.y + (s.y - f.y) * k, f.z + (s.z - f.z) * k, s.turn); }
    for (const o of [...sliding]) {
      /* faster and faster down the chute, a bump on the table, and along the rollers to its place */
      if (o.d < slide) { o.v = Math.min(17, o.v + dt * 7.5); o.d += o.v * dt; const p = onChute(Math.min(o.d, slide)); lie(lying, n++, CHUTE.x, p.y + .02, p.z, E, 0, 1); if (o.d >= slide) heard('sack-drop', { x: CHUTE.x, y: 2, z: TABLE.z }); continue; }
      const s = slot(sacks.length ? Math.min(o.i, sacks.length + sliding.indexOf(o)) : sliding.indexOf(o)), far_ = Math.abs(s.x - CHUTE.x); o.t += dt / Math.max(.25, far_ / 5.5); const k = Math.min(1, 1 - (1 - o.t) ** 2); lie(lying, n++, CHUTE.x + (s.x - CHUTE.x) * k, DECK + (s.y - DECK) * k + Math.abs(Math.sin(k * 9)) * .05 * (1 - k), TABLE.z + (s.z - TABLE.z) * k, E + (s.turn - E) * k);
      if (o.t >= 1) { sliding.splice(sliding.indexOf(o), 1); sacks.push(bag(sacks.length)); o.done(true); changed = true; }
    }
    for (const o of [...loading]) {
      /* along the table to the flap, over it, and it drops among the others */
      o.t += dt / .85; const k = Math.min(1, o.t), a = Math.min(1, k / .35), b_ = Math.max(0, (k - .35) / .65), x = o.x + (FLAP.x - o.x) * a - b_ * .5, z = o.z + (3.7 - o.z) * b_, y = o.y + (DECK - o.y) * a + Math.sin(b_ * Math.PI) * .12 - Math.max(0, b_ - .55) * .7; lie(lying, n++, x, y, z, o.turn + b_ * 1.4, 0);
      if (k >= 1) { loading.splice(loading.indexOf(o), 1); lift(held + 1); heard('sack-drop', { x, y: 2, z }); o.done(true); changed = true; }
    }
    for (const m of lying) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  }
  lift(0); for (const m of lying) { m.count = 0; m.visible = false; }

  /* ---------- Pebbles: five of them, each in the box or beside it ---------- */
  const small5 = edged(T.pebble(), 5, mat.plain, scene, 'pebbles'), pebbles = Array.from({ length: 5 }, (_, i) => ({ i, in: false, k: 1 })); let rolling = true;
  function roll(dt, far) {
    for (const m of small5) m.visible = far < 30 * pixel.reach;
    if (!rolling) return; rolling = false;
    for (const p of pebbles) { if (p.k < 1) { p.k = Math.min(1, p.k + dt / .45); rolling = true; } const a = T.PEBBLE(p.i, !p.in), c = T.PEBBLE(p.i, p.in), k = soft(p.k); lie(small5, p.i, TRAY.x + a.x + (c.x - a.x) * k, TRAY.y + a.y + Math.sin(p.k * Math.PI) * .42, TRAY.z + a.z, p.i * 1.3 + (p.in ? k : 1 - k) * 2); }
    for (const m of small5) m.instanceMatrix.needsUpdate = true;
  }

  /* ---------- The ribbon and the bell of the telegraph ---------- */
  await rest();
  const tapeWriting = game.writing({ at: { x: WIRE.rack, y: TAPE.y, z: STORE.z1 + .18 }, face: 0, w: TAPE.w, h: TAPE.h, ground: '#fff8ea', fine: 60, draw() {} }); let ringing = 0, typed = null;
  /** In two lines as even as they can be, cut where a sentence ends if there is such a place. */
  const halves = t => { if (t.length < 22) return ['', t]; const all = [...t].map((c, i) => c === ' ' ? i : -1).filter(i => i > 0), cost = i => Math.abs(i - t.length / 2) - (/[.;:!]/.test(t[i - 1]) ? 9 : 0), i = all.reduce((a, c) => cost(c) < cost(a) ? c : a, all[0] ?? 0); return i ? [t.slice(0, i), t.slice(i + 1)] : ['', t]; };
  function type(text, n = Infinity) {
    const [a, c] = Array.isArray(text) ? text : halves(text), rows = a ? [a, c] : [c], h = TAPE.h / 2;
    tapeWriting.draw(pen => {
      const { g } = pen; g.fillStyle = '#5a4030'; g.fillRect(0, h - .035, TAPE.w, .07); g.fillStyle = '#d9cdb4'; for (let x = .12; x < TAPE.w; x += .24) for (const y of [.06, h - .1, h + .1, TAPE.h - .06]) g.fillRect(x - .02, y - .02, .04, .04);
      /* Break each message before the first letter is struck, so the words stay put as they appear. */
      let left = n;
      rows.forEach((r, i) => {
        const [first, last] = r.length > 29 ? halves(r) : ['', r], lines = first ? [first, last] : [last];
        lines.forEach((line, j) => {
          const t = line.slice(0, Math.max(0, left - (j ? first.length + 1 : 0)));
          if (t) pen.text(t, .2, h * (i + (j + .5) / lines.length), { size: first ? .48 : .56, ink: C.ink, align: 'left', wide: TAPE.w - .4 });
        });
        left -= r.length;
      });
    });
  }
  type('');

  /* ---------- Who lives here without a word ---------- */
  /* Three hens at the first mill, two ducks under the bridge, a stork on the tank, three swallows over the fields, smoke of the stove in the station. */
  const YARD0 = { x: MILLS[0].x + 3.8, z: MILLS[0].z + 1.4 }, hens = ['#e8dcc8', '#b9683a', '#e8dcc8'].map((tint, i) => ({ g: thing(T.hen(tint), YARD0.x + i * .8, G, YARD0.z - i * .6, i * 2), x: YARD0.x + i * .8, z: YARD0.z - i * .6, tx: YARD0.x, tz: YARD0.z, wait: 1 + i, q: i * 7.3 }));
  const ducks = [0, 1].map(i => thing(T.duck(), 31 + i * 1.6, .03, 63.2 + i * .9, E)), stork = thing(T.stork(), TANK.x + .1, G + 8.74, TANK.z, 2.2);
  const swallow = () => [{ s: shape(tri => { const p = [[0, 0, -.16], [-.3, .04, .1], [0, 0, .02], [.3, .04, .1], [0, -.02, .26]]; tri([...p[0], 0, 0], [...p[1], 0, 1], [...p[2], 1, 1]); tri([...p[0], 0, 0], [...p[2], 1, 1], [...p[3], 1, 0]); tri([...p[0], 0, 0], [...p[2], 1, 1], [...p[1], 0, 1]); tri([...p[0], 0, 0], [...p[3], 1, 0], [...p[2], 1, 1]); tri([...p[2], 0, 0], [...p[1], 0, 1], [...p[4], 1, 1]); tri([...p[2], 0, 0], [...p[4], 1, 1], [...p[1], 0, 1]); }, { flat: true }), m: 'plain', tint: '#2a2a44', line: false }];
  const swallows = [[-2, 17, 8, 0], [30, 34, 11, 2]].map(([x, z, r, q]) => ({ g: thing(swallow(), x, G + 4, z), x, z, r, q }));
  /* Books. */
  await rest();
  const CASE = { platform: [44, PLATFORM.y, 7.4, .5], signalOut: [STAND.marina.signalOut[0], G, STAND.marina.signalOut[1], -1.2] }, suitcase = thing(T.trunk('#b8506e'), 0, -9, 0); suitcase.visible = false;
  let caseBody = null;   /* She sets it down when she takes her seat. */
  const BOOKS = { expressions: thing(T.book(), 45.9, PLATFORM.y + .47, 9.9, .4), guessing: thing(T.book(), HUT.x - .5, G + 1.06, HUT.z - 1.72, -.3), closure: thing(T.book(), 1.42, .48 + .98, .5, .5, train.cars[2]), pumping: thing(T.book(), COTE.x - .6, G, COTE.z + .5, .9) };
  let millsOn = false, spin = 0, seen = -1, posed = false, shipped = false, now = 0;
  const RAD = Math.PI / 180, walks = FIELD.find(f => f.act === 'walk'), turn = (2 * walks.long) / PACE;
  const hands = { hands: FIELD.map(f => ({ id: f.id, act: f.act, x: f.x - OFF.x, y: G, z: f.z - OFF.z, yaw: f.yaw * RAD, long: f.long })), sheaves: loose(T.bundle(), 6),
    real(id, on) { if (!!fieldwork.real[id] !== !!on) { fieldwork.real[id] = !!on; posed = false; } },
    walker() { const d = ((Math.floor((now + fieldwork.ahead) * 5) / 5 * PACE) % (2 * walks.long) + 2 * walks.long) % (2 * walks.long), back = d > walks.long; return { at: back ? 2 * walks.long - d : d, back }; },
    from(at, back) { fieldwork.ahead = ((((back ? 2 * walks.long - at : at) / PACE - now) % turn) + turn) % turn; posed = false; } };
  /** The outline of everybody who stands in this place, whoever put him there (engine/rig.js: the second skin of a figure): INKED metres from the lens it is thinner than a dot, and costs as much as he does. The driver sits in the dark: INSIDE. */
  const outlined = ({ x, z }) => scene.traverse(o => { if (o.isSkinnedMesh && o.material.isShaderMaterial) { const at = o.parent.position; o.visible = Math.hypot(x - at.x, z - at.z) < (o === train.driver.model.line ? INSIDE : INKED) * pixel.reach; } });

  await rest();
  const shade = createShade(casts, { area: [X0, 72, Z0, EDGE.south], heightAt, cell: CELL }); wheat.shade(shade.mesh.material.alphaMap, X0, Z0);
  await rest();
  const still = await b.build(rest); await rest();
  const patch = departure(still, mat.sheet, at), sign = plate(mat.sheet, at.time); await rest();
  /* The fields behind the ditch belong to the far country: they go behind the town and under the hills. Painted after it, as part of the room, they were a yellow line through the trees, the stack and the houses of the town («some kind of
     layer … infront of trees and everything», the user, 26/12/2026), and from the hill of the village a sheet through the valley. In that group they are also gone when this place is drawn beside another.
     Right after the way of the sun over the water: that one is painted on whatever is there already, and would lie on the wheat. */
  { const country = scene.getObjectByName('country'), { renderOrder } = country.children.find(o => o.name === 'far path'); for (const o of still.children.filter(o => o.material === mat.beyond)) { o.renderOrder = renderOrder + .5; country.add(o); } }
  scene.add(still, b.take(shade.mesh)); cover(scene, still); b.take(wheat.mesh, { reach: 60, slack: .3 }); wheat.tufts.opens(shade.mesh.material, { inner: .75, squares: false });   /* no shadow hangs in the air where the sheet is open: the ears there are in the shade themselves (light) */
  /* An eye of its own: that of the far country looks in the metres of the country. */
  await rest();
  { const before = scene.onBeforeRender, eye = createEye(() => scene.userData.blocks); scene.onBeforeRender = function (r, s, camera, ...more) { before.call(this, r, s, camera, ...more); eye.whole = scene.userData.eye.whole; eye.limit(scene.userData.eye.far); b.look(eye.look(camera)); kitchen.look(eye); train.lookAt(camera, eye.whole); folk.userData.sift(scene.userData.eye); }; }
  const lightAt = (x, z) => shade.at(x, z);

  /* ---------- Where things are ---------- */
  const P = (x, z, yaw = 0, y = G) => ({ x, y, z, yaw }), PY = PLATFORM.y, out = (m, r, a = 0) => [m.x + Math.sin(m.face + a) * r, m.z + Math.cos(m.face + a) * r], { lena: L_, granny: G_, tasos: T_ } = STAND, onCase = { ...P(...STAND.marina.signalOut, -1.2), seat: .46 };
  const points = {
    bridge: P(40, 57.6, N), arrival: P(40, 8, 0, PY), handle: LEVER, lever: P(LEVER.x, LEVER.z - 1.05), eye: P(EYE.x, 0), ribbon: P(RIBBON.x + 1.2, RIBBON.z + .5, N), station: P(40, 15.2, N), signal: P(MAST, 7.2, N), crane: { x: CRANE.x, y: G + 4, z: CRANE.z, yaw: 0 },
    lena: { platform: P(...L_.platform, Wt, PY), signal: P(...L_.signal, Wt), wire: P(...L_.wire, N - .5), train: P(...L_.train, N, PY) },
    granny: { bridge: P(...G_.bridge, N), platform: P(...G_.platform, Wt, PY), signalIn: P(...G_.signalIn, E), yard: [P(44.2, -.7, Wt), P(44.2, -5.6, Wt), P(44, -10.2, Wt), P(45.2, -17, Wt)], wire: P(...G_.wire, 2.6), train: P(...G_.train, N, PY), signalOut: P(...G_.signalOut, E), switch: P(...G_.switch, Wt), silo: P(...G_.silo, Wt) },
    marina: { ...onCase, platform: P(...STAND.marina.platform, .4, PY), signalOut: { ...onCase } },
    tasos: { ramp: P(...T_.ramp, -.6, STOP.y), letter: P(...T_.letter, -.2, STOP.y) }, pebbles: P(...STAND.tray, N), telegraph: P(WIRE.x + .3, WIRE.z + 1.7, N),
    get driver() { const { x } = train.spot(0, -1.5, 0), z = LINE + 3.1; return { x, y: x > 26 && x < 54 ? PY : G, z, yaw: N }; }, get window() { const { x } = train.window; return P(x, LINE + 3.4, N, x > 26 && x < 54 ? PY : G); },
    crossing: P(54.7, 4, N), townBridge: P(50, -61.9, N), board: P(50, 9.4, N, PY),
    carter: P(...STAND.carter, Wt), clock: P(40, 16.4, N), millDoor: P(...out(MILLS[0], 3.4), MILLS[0].face + N), scarecrow: P(CROW.x, CROW.z - .9, 0), tank: P(TANK.x - 2.6, TANK.z + 1.4, E), sacks: P(48.7, 7.7, E, PY), handcar: P(PARK.x + .2, PARK.z + 3.1, N), ditch: P(-96.8, 5.2, Wt),
    mills: MILLS.map(m => ({ x: m.x, y: G + 6, z: m.z })), millDoors: MILLS.map(m => P(...out(m, 3.4), m.face + N)),
    bookExpressions: P(45.9, 9.9, 0, PY + .47), bookGuessing: P(HUT.x - .5, HUT.z - 1.72, 0, G + 1.06), get bookClosure() { const p = train.spot(2, 1.42, 1.46, .5); return { ...p, yaw: 0 }; }, bookPumping: P(COTE.x - .6, COTE.z + .5),
    lanterns: LANTERNS.map(([x, z], i) => P(x, z, 0, i < 2 ? PY : G)),
    tower: far.point('tower', 60), mountain: far.point('peak', 100), village: far.point('village', 4)
  };

  const lone = [null];   /* whoever walks, when nobody says who else does (room.crowd) */
  const room = {
    scene, world, lightAt, shore, points, boards, floors: FLOORS, hides, train, ramp, heard: null, views: VIEWS, field: hands, wheat: wheat.tufts, stands, crowd: [], brushed: null,
    spawn: { x: 40, y: G, z: 62.6, yaw: N, look: N + .5, pitch: .08 }, exit: { x: 40, z: 67.4, w: 4.4, d: 5.8 }, twice, town, plate: patch, sign,
    signal(id, green) { const a = arms[id]; if (!a) return room; a.to = green ? -.72 : 0; a.l.set(green ? GREEN_ : green === null ? DEAD : RED); return room; },
    lamp(id, on) { guards[id]?.set(GREEN_, !!on); if (on) bladeTo = id === 'silo' ? -.12 : 0; return room; },
    lever(id, side) { const l = levers[id]; if (id === 'entry') l.to = side === 'yes' ? -.62 : side === 'no' ? .62 : 0; else if (l) l.t = 0; return room; },   /* ΝΑΙ is on the left of whoever stands before it and looks south */
    tape(text = '', now = false) { const rows = Array.isArray(text), key = rows ? text.join('\n') : text = String(text ?? ''); if (key === typed?.key) return room; const from = rows && typed?.text[0] === text[0] ? text[0].length : 0; typed = { key, text, n: from, from, t: 0, long: rows ? text[0].length + text[1].length : text.length }; if (now || from === typed.long) { typed.n = typed.long; type(text); } else heard('tape', { x: WIRE.x, y: 2, z: WIRE.z }); return room; },
    bell() { ringing = 2.2; heard('bell', { x: WIRE.x, y: 4, z: WIRE.z }); return room; },
    mills(on) { millsOn = !!on; return room; },
    lantern(i, on) { const l = LANTERNS[i]; if (l) { flames.setMatrixAt(i, on ? m4.makeTranslation(l[0], i < 2 ? PLATFORM.y : G, l[1]) : m4.makeScale(0, 0, 0)); flames.instanceMatrix.needsUpdate = true; } return room; },
    pebbles(n) { n = Math.max(0, Math.min(5, Math.round(n))); let heardOne = false; for (const p of pebbles) { const inside = p.i < n; if (p.in !== inside) { p.in = inside; p.k = 0; rolling = true; if (!heardOne) heard('pebble', { x: TRAY.x, y: 2, z: TRAY.z }); heardOne = true; } } return room; },
    book(id, there) { if (BOOKS[id]) BOOKS[id].visible = !!there; return room; },
    suitcase(where) {
      if (caseBody) { solids.splice(solids.indexOf(caseBody), 1); caseBody = null; world.grid = null; }
      suitcase.visible = !!CASE[where];
      if (suitcase.visible) {
        const [x, y, z, yaw] = CASE[where];
        suitcase.position.set(x, y, z); suitcase.rotation.y = yaw;
        solids.push(caseBody = turned(x, z, .96, .54, yaw, y, y + .46, hide)); world.grid = null;
      }
      return room;
    },
    update(dt, time, who) {
      if (game.lap?.on && who) look.reader.set(who.x, who.z); else look.reader.set(1e4, 1e4);
      if (!room.crowd.length) lone[0] = who ?? game.hero; wheat.tick(dt, time, room.crowd.length ? room.crowd : lone, game.view?.camera, game.lap?.on); far.tick(time); look.wind(time);
      const hx = who?.x ?? game.hero?.x ?? 40, hz = who?.z ?? game.hero?.z ?? 60, tick = Math.floor(time * 4), step = Math.floor(time * 6) / 6, beat = Math.floor(time * 8);
      const eye = game.view?.camera.position, close = (x, z, metres) => { const r = metres * pixel.reach; return Math.hypot(hx - x, hz - z) < r || !!eye && Math.hypot(eye.x - x, eye.z - z) < r; };   /* near him, or near the lens: some pictures are taken where he is not */
      shore.update(time, close); kitchen.update(time, close);
      /* What is written small is there only for whoever is near it. Looked at four times a second. */
      if (tick !== seen) { seen = tick; outlined(game.view?.camera.position ?? { x: hx, z: hz }); for (const l of labels) { const on = Math.hypot(hx - l.x, hz - l.z) < (l.on ? 68 : 64) * pixel.reach && !(l.goes && game.shared?.lit?.train); if (on !== l.on) { l.on = on; l.t.show(on); } }
        const went = !!game.shared?.lit?.train, i = solids.indexOf(goodsSolid); shipped = went; flour.visible = went; if (went === i >= 0) { if (went) solids.splice(i, 1); else solids.push(goodsSolid); world.grid = null; } }
      const was = train.at, standing = !train.moving; train.update(dt, time, who); if (train.moving || standing !== !train.moving || was !== moored) { if (was !== moored && !train.moving) unloaded(was !== 'wait'); moored = train.at; shut(); far.show?.('train', false); if (stones.some(s => s.on === 'wagon')) placeStones(); }
      crane(dt); carry(dt); roll(dt, Math.hypot(hx - TRAY.x, hz - TRAY.z));
      spin += ((millsOn ? .7 : 0) - spin) * Math.min(1, dt * .6); rotors.forEach((r, i) => { r.rotation.z += spin * dt * (1 - i * .08); });
      for (const a of Object.values(arms)) a.g.rotation.z += (a.to - a.g.rotation.z) * Math.min(1, dt * 5); blade.rotation.y += (bladeTo - blade.rotation.y) * Math.min(1, dt * 8);
      { const { h, to } = levers.entry; h.rotation.z += (to - h.rotation.z) * Math.min(1, dt * 12); }
      for (const l of [levers.switch]) { if (l.t < 9) l.t += dt; const k = l.t < .25 ? l.t / .25 : Math.max(0, 1 - (l.t - .6) / .5); l.h.rotation.x = -.45 + Math.min(1, k) * 1.1; }
      if (typed && typed.n < typed.long) { typed.t += dt; const { from, long } = typed, n = Math.min(long, from + Math.floor(typed.t * 34 / 4) * 4 + 1 + (from + typed.t * 34 >= long ? 9 : 0)); if (n > typed.n) { typed.n = n; type(typed.text, n); } }
      if (ringing > 0 || bell.rotation.x) { ringing = Math.max(0, ringing - dt); bell.rotation.x = ringing ? Math.sin(time * 26) * .42 * Math.min(1, ringing) : 0; }
      { const t = Math.floor(time * 2.5) / 2.5; dog.scale.y = 1 + Math.sin(t * 1.9) * .035; dog.visible = close(43.7, 16.5, 26); goods.visible = fish.visible = !shipped && close(50, 9, 90); }
      now = time; if (Math.floor(time * 5) !== Math.floor((time - dt) * 5) || !posed) { posed = true; field.pose(folk.geometry.attributes.position.array, time + fieldwork.ahead, fieldwork.real); folk.geometry.attributes.position.needsUpdate = true; }
      /* Hens: a few steps, then they peck. Only while somebody can see them. */
      const henSeen = Math.hypot(hx - YARD0.x, hz - YARD0.z) < 46 * pixel.reach;
      for (const [i, n] of hens.entries()) {
        n.g.visible = henSeen; if (!henSeen) continue;
        if (n.wait > 0) { n.wait -= dt; n.g.rotation.x = (beat + i) % 4 < 2 && n.wait < 1.6 ? .75 : 0; if (n.wait <= 0) { const a = (n.q += 2.4), r = .4 + (Math.sin(a * 1.7) + 1) * .7; n.tx = YARD0.x + Math.cos(a) * r; n.tz = YARD0.z + Math.sin(a) * r * .7; } continue; }
        const dx = n.tx - n.x, dz = n.tz - n.z, d = Math.hypot(dx, dz); n.g.rotation.x = 0;
        if (d < .08) { n.wait = 1.2 + (Math.sin(n.q) + 1) * 1.4; continue; }
        n.x += dx / d * Math.min(d, dt * .7); n.z += dz / d * Math.min(d, dt * .7); n.g.rotation.y = Math.atan2(-dx, -dz); n.g.position.set(n.x, G + (beat % 2 ? .03 : 0), n.z);
      }
      ducks.forEach((g, i) => { g.visible = hz > 63 - 35 * pixel.reach; if (g.visible) { const t = step * .05 + i * .4, x = 30.5 + i * 1.5 + Math.sin(t) * 4; g.position.set(x, .02 + (beat + i) % 4 * .008, 63.2 + i * .9 + Math.sin(t * 2.3) * .5); g.rotation.y = Math.cos(t) > 0 ? -E : E; } });
      stork.visible = Math.hypot(hx - TANK.x, hz - TANK.z) < 90 * pixel.reach; if (stork.visible) stork.rotation.y = 2.2 + Math.round(Math.sin(time * .23) * 2) * .5;
      for (const s of swallows) { const a = step * .9 + s.q, x = s.x + Math.cos(a) * s.r, z = s.z + Math.sin(a * 2) * s.r * .45; s.g.position.set(x, G + 3.4 + Math.sin(a * 3) * 1.3, z); s.g.rotation.y = Math.atan2(Math.sin(a) * s.r, -Math.cos(a * 2) * s.r * .9); s.g.scale.y = beat % 2 ? 1 : -1.6; }
    }
  };
  function shut() { for (const c of CARS) { const { x } = train.spot(c.car, 0, 0); c.x0 = x + c.from; c.x1 = x + (train.at === 'away' ? c.from : c.to); } }
  let moored = train.at; shut(); unloaded(train.at !== 'wait'); placeStones(); placeCrane(); far.show?.('train', false);
  return room;
}

/* Pictures that show a drawing with what stands behind it, for game.frame(): every lens is so low that the train, the lamps or the sacks are over the drawing, and so high that no circle hides another. across: what a
   phone held upright must show of it. Tried with a stand-in for each drawing, on a wide screen and on both sides of a phone. */
const VIEWS = {
  signalIn: { from: { x: 8, y: 12.4, z: -19.2 }, at: { x: 8, y: 1, z: -4.6 }, across: 13 }, signalOut: { from: { x: 14, y: 12.4, z: 29.4 }, at: { x: 14, y: 1, z: 14.9 }, across: 13 },
  switch: { from: { x: -61, y: 13.4, z: 31 }, at: { x: -61, y: 1, z: 15 }, across: 21 }, counter: { from: { x: -86, y: 11.4, z: 28.4 }, at: { x: -86, y: 1, z: 14.4 }, across: 20 },
  tape: { from: { x: 24.9, y: 3.5, z: -26.2 }, at: { x: 24.9, y: 3.72, z: -31.5 }, across: 7.9 }, keys: { from: { x: 21.4, y: 3.05, z: -29.2 }, at: { x: 21.3, y: 1.95, z: -30.85 }, across: 1.7 },
  ribbon: (w, h) => w > h ? { from: { x: 25.1, y: 5.7, z: -28.2 }, at: { x: 25.1, y: 1, z: -30.6 }, across: 7 } : { from: { x: 25.4, y: 5.4, z: -29 }, at: { x: 25.4, y: 1, z: -30.4 }, across: 6.4 },   /* over the head of Λένα, who stands before the table */
  talk: (w, h) => w > h ? { from: { x: 19.4, y: 3.3, z: -24.2 }, at: { x: 21, y: 2.5, z: -30 }, across: 6 } : { from: { x: 19.6, y: 3.3, z: -23.4 }, at: { x: 20.6, y: 2.3, z: -30 }, across: 5.6 },   /* the three of them at the table: from behind him the little engine of the fifth line stood before them */ pebbles: { from: { x: -80, y: 4.4, z: 14.6 }, at: { x: -80.6, y: 1.8, z: 8 }, across: 4.4 },
  /* On every screen as far to the right as it may look without the train that waits: that would tell him before he has seen it (the user). So the wider the screen, the further to the left. */
  far: (w, h) => { const a = (w > 1.9 * h ? 5 : w > h ? 11 : 15) * N / 180, from = { x: 30, y: 4.8, z: 56.8 }; return { from, at: { x: from.x - 60 * Math.cos(a), y: from.y + 5.4, z: from.z - 60 * Math.sin(a) }, across: 20 }; },
  stands: (w, h) => w > h ? { from: { x: 31.4, y: 3.6, z: 13.6 }, at: { x: 14.6, y: 4.3, z: 5.4 }, across: 12 } : { from: { x: 30, y: 4, z: 20 }, at: { x: 20.4, y: 4.6, z: 3 }, across: 12 }, scarecrow: { from: { x: 7.6, y: 3.1, z: 8.6 }, at: { x: 3, y: 2.3, z: 12.4 }, across: 4 },
  lever: { from: { x: 3.4, y: 5.4, z: -9.4 }, at: { x: 2.6, y: 1.5, z: -.4 }, across: 8 }, eye: { from: { x: EYE.x, y: 4.5, z: -2.1 }, at: { x: EYE.x, y: 1.2, z: .05 }, across: 2.6 },   /* before the gap between two wagons of the train behind, and so steeply that their letters are not in it: he sees one letter at a time */
  crane: (w, h) => ({ from: { x: 28.4, y: 4.6, z: 14.6 }, at: { x: 30, y: w > h && h < 480 ? 4.8 : 3.2, z: 1.2 }, across: 8 })
};
