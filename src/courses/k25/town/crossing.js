/* The path begins on the platform. Its clock hangs on the end lantern so the sacks and the porter's way are untouched.
   All the work up to and including the bridge goes into the plain's existing still scenery. */
import { pose, shape } from '../../../engine/shapes.js';
import { part } from '../../../world/kit.js';
import { C } from '../plain/look.js';
import { flight, gabled, tools, INK, MILK, BLUE, RED, GOLD, OAK, PALE, STONE, WALL, face, quad } from './kit.js';
export { signs } from './paint.js';
import { bridge } from './bridge.js';
import { LINES } from './lines.js';
import { COTTAGES } from './plan.js';
export { COTTAGES };

const post = (t, x, z, y, h, c) => {
  t.rect(x, y, z, .17, h, .17, c, 'plain', true);
  t.solid(x, y, z, .22, h, .22, { cam: false });
};
function platform(t, T) {
  t = t.turn(0, 0, 0, 0, 35);
  /* Deck in three lengths, clear of the polished heads of the two rails. */
  for (const [a, b] of [[2.03, 3.19], [3.36, 4.64], [4.81, 5.9]]) {
    t.rect(54.7, 1.025, (a + b) / 2, 3, .092, b - a, MILK, 'plank', false, 35, 'y');
    for (let i = -2.5; i < 3; i++) {
      const x = 54.7 + .426 * i;
      t.put(quad([x, 1.124, b], [x + .024, 1.124, b], [x + .024, 1.124, a], [x, 1.124, a]), OAK);
    }
  }
  t.solid(54.7, 1, 4, 3, .117, 3.87, { surface: 'wood' });
  for (const [x, z] of [[56.9, 6.6], [56.48, 1.46]]) {
    post(t, x, z, 1, 3.14, BLUE);
    t.solid(x, 2.69, z, 1.77, 1.67, .28, { veil: true });
    for (const s of [-1, 1]) {
      const f = t.move(pose(x, 3.53, z + s * .06, 0, 1, 0, s * .74));
      f.rect(0, -.14, 0, 1.96, .28, .096, MILK, 'plain', true);
      for (const u of [-.79, .79]) f.rect(u, -.147, 0, .25, .294, .12, RED);
    }
  }
  t.rect(56.63, 2.87, 6.6, .76, .12, .16, INK);
  t.solid(56.36, 2.4, 6.6, .48, .47, .48, { cam: false });
  t.turn(56.36, 2.87, 6.6, 0, 29).parts(T.bell());
  post(t, 52.4, 6.6, 1.18, 2.26, OAK);
  for (const [i, name] of ['plain', 'town'].entries()) {
    const f = t.turn(52.4, 2.36 + i * .56, 6.6, i ? -.67 : -.13);
    f.rect(0, 0, .08, 1.86, .51, .12, OAK);
    f.solid(0, 0, .08, 1.86, .51, .12);
    f.pic(name, 0, 0, .152, 1.86, .51, '#fff', 38, 'sheet', false);
  }
  /* It hangs away from the platform's middle: on the other side its board was right before the lens that shows Marina getting off (the user, 26/12/2026: «something blue infront of the screen»). */
  const clock = t.turn(50, 1.2, 9.4);
  clock.solid(1.62, 2.05, 0, 2.44, 2.35, .35, { veil: true });
  clock.rect(0, 2.82, 0, .11, 1.76, .15, INK);
  clock.rect(1.07, 4.51, 0, 2.46, .15, .16, INK);
  clock.beam([0, 3.42, 0], [.82, 4.57, 0], .108, INK);
  clock.rect(1.62, 4.1, 0, .12, .43, .14, GOLD);
  clock.move(pose(1.62, 3.36, 0, 0, 1, Math.PI / 2)).round(0, 0, 0, [[-.14, .8], [.14, .8]], 16, GOLD);
  clock.rect(1.62, 2.05, 0, 2.44, .53, .16, BLUE, 'plain', false, 46, 'zZ');
  for (const s of [-1, 1]) {
    const f = clock.turn(1.62, 0, 0, s > 0 ? 0 : Math.PI);
    f.pic('stationClock', 0, 2.58, .157, 1.56, 1.56, '#fff', 54, 'sheet', false);
    for (const [a, b] of [[0, JOIN], [JOIN, 1]]) f.put(face((a + b - 1) * 1.22, 2.05, .08, (b - a) * 2.44, .53, part(t.uv.trainTime, a, 0, b === JOIN ? b - .001 : b, 1)), '#fff', 'sheet', false, 46, false);
  }
}

/* Both faces already have a rectangle for the hour. Change only its eight corners in the existing batch, with no new mesh or texture upload on the platform. */
const JOIN = 84 / 128;
export function departure(still, mat, sheet) {
  const uv = still.children.find(m => m.material === mat).geometry.attributes.uv, corners = [];
  const before = part(sheet.trainTime, JOIN, 0, 1, 1).map(Math.fround);
  for (let i = 0; i < uv.count; i++) {
    const x = uv.getX(i), y = uv.getY(i);
    if ((x === before[0] || x === before[2]) && (y === before[1] || y === before[3])) corners.push([i, x === before[0] ? 0 : 2, y === before[1] ? 1 : 3]);
  }
  let hung = false;
  return yes => {
    if (hung === yes) return;
    hung = yes;
    const rect = yes ? sheet.time : before;
    for (const [i, u, v] of corners) { uv.setXY(i, rect[u], rect[v]); uv.addUpdateRange(i * 2, 2); }
    uv.needsUpdate = true;
  };
}

export function tiles(x, z) {
  for (const [a, b, c, d] of COTTAGES) if (x > a - .26 && x < b + .26 && z > c - .26 && z < d + .26)
    return [0, z < (c + d) / 2 ? -1 : 1];
}

/* The gable facing the lane has a stair from the fields up to the garden eave. Even at a run
   the last stride takes you away from the ditch. Follow the pitch of the tiles in small steps. */
function gable(t, a, e, h, top, side) {
  const rise = h + .42, stair = t.turn(side * (a + .76), 0, e, Math.PI, 27);
  flight(stair.turn(0, 0, 2 * e + .48), 1.5, 2 * e - .72, rise, { cope: -side, landing: 1.2 });   /* the stair is turned round: its outer cheek is the one away from the house */
  stair.rect(0, 0, .6, 1.5, rise, 1.2, STONE, 'stone', false, 27, 'y');
  stair.solid(0, 0, .6, 1.5, rise, 1.2);
  for (let i = 0; i < 24; i++) {
    const v = (i - 11.5) * e / 12;
    t.solid(0, h - .02, v, 2 * a, .02 + (top - h) * (1 - Math.abs(v) / e), e / 12);
  }
  t.solid(0, top - .04, 0, a * 2 + .19, .12, .32);
  t.solid(2.7, top - .38, 0, .65, 2.54, .74, { cam: 'foot' });
}

export async function crossing({ rest, b, solids, mat, T, sheet, scene, band, lay, set, casts, roof, tree, poplar }) {
  const t = tools(b, mat, solids, undefined, 0, undefined, sheet);
  platform(t, T); await rest();
  band([[54.7, 2.15], [50, .6], [50, -59.8]], 3, 1.043, 'road', { tint: '#fff3d6', size: 4.5 });
  for (const [i, [x0, x1, z0, z1, h, top, tint]] of COTTAGES.entries()) {
    await rest();
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2;
    /* On the edge of the plain the windows can share the station's painted shutters.
       These three roofs are seen from well beyond the rails. Only the sills and doors cost detail. */
    const cottage = t.turn(x, 1, z), w = x1 - x0, d = z1 - z0, a = w / 2, e = d / 2;
    const built = i === 1 ? 'brick' : 'stone';
    cottage.rect(0, 0, 0, w, h, d, tint, built, false, 0, 'yY'); cottage.put(gabled(-a, a, -e, e, 0, h - .19, top - .19), '#ffffff', 'none', true);
    const side = i === 1 ? 1 : -1;
    cottage.solid(0, 0, 0, w, h, d); casts.push({ box: [x0, x1, z0, z1], h, ridge: 'x', top });
    gable(cottage, a, e, h, top, side);
    /* A roof as the station has it, with boards under the tiles, an edge and a gutter: it was a sheet that one saw only from above, and whoever stood below the gable looked past it into the sky (the user, 26/12/2026). Its
       upper side is where one climbs and slides: the wood goes below that. */
    roof({ x0, x1, z0, z1, y: 1, h: h - .16, top: top - .16, over: .42, ends: .055, tint: MILK });
    for (const s of [-1, 1]) {
      const f = cottage.turn(0, 0, 0, s < 0 ? Math.PI : 0, 29);
      /* The wall under the end of the roof, of what the house is built of and in its courses: it was cut stone on the house of brick too, one picture pulled over all of it. */
      f.put(shape(tri => tri([a, h, e, 0, h / WALL], [a, h, -e, 2 * e / WALL, h / WALL], [a, top, 0, e / WALL, top / WALL]), { flat: true }), tint, built, false, 0);
      for (const [g, u, v] of [[f, -2.6, e], [f, 2.6, e], [f.turn(0, 0, 0, Math.PI / 2), 0, a]]) {
        if (v === a && s === side) continue;
        g.pic('window', u, 1.04, v + .026, 1.12, 1.44, '#fff', 38, 'sheet');
        const shut = !i && v === e;
        for (const k of [-1, 1]) g.pic('shutter', u + k * (shut ? .29 : .84), 1.04, v + .037, shut ? .56 : .51, 1.44, i === 1 ? '#c1e491' : '#fff', 29, 'sheet');
        g.rect(u, .93, v + .06, 1.36, .12, .18, PALE, 'stone', false, 21, 'yz');
      }
    }
    cottage.pic('door', 0, 0, e + .03, 1.39, 2.4, '#fff', 47, 'sheet');
    cottage.rect(0, 2.4, e + .06, 1.69, .18, .24, STONE, 'stone', false, 32);
    cottage.rect(0, 0, e + .17, 1.81, .14, .43, STONE, 'stone', false, 20);
    /* A chimney of brick with a stone on it and its black line, as those of the station. */
    cottage.rect(2.7, top - .38, 0, .63, 2.46, .74, C.brick, 'brick', true, 0, 'yY');
    cottage.rect(2.7, top + 2.08, 0, .84, .17, .94, STONE, 'plain', false, 35);
    const garden = i === 2 ? 4.8 : 7.4;
    lay(x0 - 1.7, x1 + 1, z1, z1 + garden, 1.018, 'stubble', { tint: '#b2bd76' });
    band([[x, z1 + .1], [x, z1 + 2.56], [i === 1 ? 48.5 : 51.5, z1 + 4.27]], 1.48, 1.032, 'road');
    for (const u of [-2.64, 2.62]) {
      set(T.poppies(1.7), x + u, 1.02, z1 + .58, u);
      if (i !== 2) {
        set(T.fence(3.43), x + u, 1, z1 + garden, 0, 1, 49);
        t.solid(x + u, 1, z1 + garden, 3.44, 1.06, .14);
      }
    }
  }
  /* The plain's own trees. They were plain green shapes without bark and leaves. */
  for (const [x, z] of [[44.9, -53.1], [66.3, -48], [31, -42.1]]) poplar(x, z, .88);
  for (const [x, z] of [[53.54, -46.81], [38, -43.12], [63, -30.62]]) tree(x, z, 6.4, 2.2);
  t.pic('paper', 59.44, 2.14, -47.91, .43, .59, '#fff', 27, 'sheet');
  for (let j = 0; j < 2; j++) t.solid(55 + j * 1.3, 1, -42.61 - j * .7, .36, .53, .42, { cam: false });
  for (let j = 0; j < 2; j++) set(T.hen(j === 1 ? '#c4633a' : MILK), 55 + j * 1.3, 1, -42.61 - j * .7, j * 2.64, 1, 24);
  for (const x of [60.75, 64.7]) post(t, x, -44.67, 1, 2.46, OAK);
  t.rect(62.72, 3.32, -44.67, 4, .041, .04, INK);
  /* The washing of the town's lines (paint.js), seen from both sides: it was four boards of one colour each. */
  for (const yaw of [0, Math.PI]) t.turn(62.72, 1.72, -44.67, yaw, 38).pic('linen', 0, 0, .01, 3.2, 1.6, '#fff', 38, 'sheet');
  return bridge(scene, mat, solids, false, b);
}

export function atCrossing(game, hour) {
  return [
    hour.boardSpot,
    { id: 'bell-crossing', x: 56.9, y: 1, z: 6.6, w: .6, d: .55, reach: 1.51, verb: 'Χτύπα', title: 'Καμπανάκι',
      do() { game.hero.act('peck'); game.sound('bell', { x: 56.36, y: 2.54, z: 6.6 }); } },
    { id: 'station-note', x: 59.5, y: 1, z: -47.86, w: 1.3, d: .38, reach: 1.75, verb: 'Διάβασε', title: 'Χαρτί',
      do: () => game.scene('station-note', s => s.say(null, LINES.note[0])) }
  ];
}
