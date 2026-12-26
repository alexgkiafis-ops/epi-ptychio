/* What stands outside the yard: the next court in the east, the street in the west, the clutter on the roofs,
   and the pines behind them. All of it simple, with the haze already mixed into its colours. */
import { block, loft, placed, pose, shape } from '../engine/shapes.js';
import { dice } from '../engine/paint.js';
import { EAST, NORTH, ROOF, ROOF_EAST, SOUTH, STOA, WEST } from './layout.js';
import { C, far, mix } from './palette.js';
import { join, lump, quad, rect, site } from './mason.js';
import { FAR_EAST } from './buildings.js';

const TAU = Math.PI * 2;

/* ---------- Trees ---------- */

/** A tree as a flat picture that faces the middle of the yard. tone: the light on the side we see. name: 'pine' or 'cypress'.
    from: height below which a building always hides it, so it is not even painted. */
function card(k, name, x, z, h, { haze = 0, tone = '#f4e9c8', flip = false, from = 0 } = {}) {
  const l = Math.hypot(x, z), wide = h * (name === 'pine' ? .68 : .21), rx = -z / l * wide / 2, rz = x / l * wide / 2, [u0, low, u1, v1] = k.at[name], v0 = low + (v1 - low) * from / h;
  k.add(quad([x - rx, from, z - rz], [x + rx, from, z + rz], [x + rx, h, z + rz], [x - rx, h, z - rz], flip ? [u1, v0, u0, v1] : [u0, v0, u1, v1]), k.cut, { tint: far(tone, haze), light: 'none' });
}
const pine = (k, ...a) => card(k, 'pine', ...a);

/* ---------- Roofs ---------- */

const turned = (s, ...at) => placed(s, pose(...at));

/* The solar water heater on every roof in Athens: a tilted panel and a tank lying on top of it. */
const heater = join([
  turned(block(-.55, .55, -.04, .04, -.85, .85), 0, .62, 0, 0, 1, -.62),
  turned(loft([[-.62, .24], [.62, .24]], 6), 0, 1.18, -.72, 0, 1, 0, Math.PI / 2)
]);
const panel = turned(block(-.5, .5, .045, .05, -.8, .8, { skip: 'xXzZy' }), 0, .62, 0, 0, 1, -.62);
/* A television aerial: a mast with three bars, each shorter than the one below. */
const aerial = join([block(-.035, .035, 0, 3.3, -.035, .035, { skip: 'yY' }), ...[[2.3, .62], [2.75, .44], [3.15, .28]].map(([y, half]) => block(-half, half, y, y + .06, -.03, .03, { skip: 'xX' }))]);
const unit = block(-.5, .5, 0, .62, -.36, .36, { skip: 'y' }), tank = loft([[0, .5], [1.2, .5], [1.32, .2]], 7);

function roofs(k) {
  const tin = '#d7dbd6', line = true;
  /* [what, x, z, turn] on each roof, set a little back from the edge so their feet stay hidden. */
  const put = (y, list) => {
    for (const [what, x, z, turn = 0] of list) {
      const at = pose(x, y, z, turn);
      if (what === 'heater') { k.add(heater, k.plain, { at, tint: tin, line, light: 'sun' }); k.add(panel, k.plain, { at, tint: '#3a4f7a', light: 'sun' }); }
      else if (what === 'aerial') k.add(aerial, k.plain, { at, tint: C.iron, line, light: 'sun' });
      else if (what === 'unit') k.add(unit, k.plain, { at, tint: tin, line, light: 'sun' });
      else k.add(tank, k.plain, { at, tint: mix(C.silver, C.white, .4), line, light: 'sun' });
    }
  };
  put(ROOF, [
    ['heater', -11.2, NORTH - 1.5], ['aerial', -7.6, NORTH - 1.9, .5], ['unit', -3.2, NORTH - 1.4], ['heater', 1.6, NORTH - 1.5], ['aerial', 6.3, NORTH - 2.2, -.4], ['tank', 10.8, NORTH - 2.1], ['heater', 21.5, NORTH - 1.5],
    ['aerial', WEST - 1.9, -8.3, 1.2], ['heater', WEST - 1.5, -3.6, -Math.PI / 2 + .3], ['unit', WEST - 1.3, 1.2, 1.57], ['aerial', WEST - 2, 8.4, .2],
    ['heater', -9.6, SOUTH + 1.6], ['aerial', -5.1, SOUTH + 1.9, 2.2], ['unit', -.6, SOUTH + 1.4], ['heater', 4.4, SOUTH + 1.6], ['tank', 9.2, SOUTH + 2.1], ['aerial', 13.3, SOUTH + 1.8, .7]
  ]);
  put(ROOF_EAST, [['unit', EAST + 1.4, -3.4, 1.57], ['unit', EAST + 1.4, -1.9, 1.57], ['heater', EAST + 1.7, 1.6, Math.PI / 2 + .2], ['unit', 24, 2.6]]);

  /* The green metal pergola by the north-east corner. */
  const x0 = EAST + .5, x1 = EAST + 6.3, z0 = NORTH + .7, z1 = -5.6, y0 = ROOF_EAST, y1 = y0 + 2.5, t = .07, green = mix(C.green, '#5e8a79', .35);
  const bars = [];
  for (const x of [x0, x1]) { for (const z of [z0, (z0 + z1) / 2, z1]) bars.push(block(x - t, x + t, y0, y1, z - t, z + t, { skip: 'yY' })); bars.push(block(x - t, x + t, y1, y1 + .16, z0 - .4, z1 + .4)); }
  for (let z = z0; z <= z1 + .01; z += (z1 - z0) / 6) bars.push(block(x0 - .4, x1 + .4, y1 + .16, y1 + .28, z - .05, z + .05, { skip: 'xX' }));
  k.add(join(bars), k.plain, { tint: green, line, light: 'sun' });
}

/* ---------- East: the next court ---------- */

function court(k) {
  const { add, wall, pics, plain, at } = k, hz = .42, pale = c => far(c, hz), X = FAR_EAST;
  /* The offices go on along the north side… */
  const n = site('S', STOA.z0);
  add(rect(40, X, 0, ROOF_EAST), wall, { at: n.at, tint: far(C.cream, .3) });
  add(lump(40.12, X, 5.95, ROOF_EAST, 0, .12, 'xX'), wall, { at: n.at, tint: far(C.white, .3) });
  add(rect(42.2, 45.5, 3.9, 5.2, .03, at.window3), pics, { at: n.at, tint: far('#ffffff', .3) });
  add(rect(46.2, 48, 0, 2.4, .02, at.door2), pics, { at: n.at, tint: far('#ffffff', .3) });
  /* …and at the end of the court stands a white house with a round window in its gable. Past it the ground runs on under pines. */
  const e = site('W', X), z1 = 4.4, eaves = 5.3, top = 7.7, mid = (z1 + SOUTH) / 2, dusk = pale('#e6def0');
  add(rect(z1, SOUTH, 0, eaves), wall, { at: e.at, tint: pale(C.white) });
  add(rect(-X - 8, -X, 0, eaves), wall, { at: site('N', z1).at, tint: pale(C.cream), light: 'shade' });
  add(quad([X - .4, eaves - .1, z1 - .4], [X + 8, eaves - .1, z1 - .4], [X + 8, top + .3, mid], [X - .4, top + .3, mid]), plain, { tint: pale(mix(C.orange, C.rust, .5)), light: 'shade' });
  const gable = (grow, d) => shape(tri => tri([z1 - grow, eaves - grow * .2, d, 0, 0], [SOUTH + grow, eaves - grow * .2, d, 1, 0], [mid, top + grow * .75, d, .5, 1]), { flat: true });
  add(gable(.42, -.06), plain, { at: e.at, tint: pale(mix(C.orange, C.rust, .5)) });
  add(gable(0, 0), wall, { at: e.at, tint: pale(C.white) });
  const round = (rad, d) => shape(tri => { for (let i = 0; i < 8; i++) tri([mid, 6.2, d, 0, 0], [mid + Math.cos(i / 8 * TAU) * rad, 6.2 + Math.sin(i / 8 * TAU) * rad, d, 0, 0], [mid + Math.cos((i + 1) / 8 * TAU) * rad, 6.2 + Math.sin((i + 1) / 8 * TAU) * rad, d, 0, 0]); }, { flat: true });
  add(round(.62, .02), plain, { at: e.at, tint: pale(C.green) });
  add(round(.44, .04), plain, { at: e.at, tint: pale(C.glass) });
  add(rect(mid - .9, mid + .9, 0, 2.4, .02, at.door2), pics, { at: e.at, tint: dusk, light: 'shade' });
  for (const s of [-1, 1]) add(rect(mid + s * 2.5 - .65, mid + s * 2.5 + .65, 1, 2.45, .02, half(at.window, s)), pics, { at: e.at, tint: dusk, light: 'shade' });
  add(rect(mid - 1.3, mid + 1.3, 3.2, 4.5, .02, at.window), pics, { at: e.at, tint: dusk, light: 'shade' });
  /* Cypresses by the door, in the shade of the south building. */
  card(k, 'cypress', X - 2.6, 5.3, 8, { haze: .3, tone: '#b9aec6' });
  card(k, 'cypress', X - 4.5, 10.7, 6, { haze: .28, tone: '#b9aec6', flip: true });
  /* Out in the sun beyond the arcade. */
  for (const [x, z, h, flip] of [[47, -.2, 9, 0], [55, 2.6, 12, 1], [62, -4, 14, 0], [70, 1.5, 15, 1], [58, -12, 13, 1], [80, -6, 17, 0], [66, 9, 14, 0], [76, 16, 16, 1], [90, 3, 18, 1]]) pine(k, x, z, h, { haze: .18 + (x - 47) / 90, flip: !!flip });
}
const half = ([u0, v0, u1, v1], s) => s < 0 ? [u0, v0, (u0 + u1) / 2, v1] : [(u0 + u1) / 2, v0, u1, v1];

/* ---------- West: the street ---------- */

function street(k) {
  const { add, wall, plain } = k, far1 = site('E', -31.5), cars = [[1.4, '#3f8f8a', .05], [7.4, '#f2ecdd', -.04], [13.6, '#d9a13a', .03], [-4.8, '#7a86a8', 0]];
  /* Across the street: a low wall, and cars parked along it. */
  add(rect(-60, 60, 0, 1.15), wall, { at: far1.at, tint: far(C.cream, .3), light: 'shade' });
  add(lump(-60, 60, 1.15, 1.3, -.1, .12, 'xX'), wall, { at: far1.at, tint: far(C.white, .3), light: 'sun' });
  for (const [z, colour, turn] of cars) {
    const at = pose(-29.4, 0, z, turn), paint = far(colour, .3);
    add(block(-.85, .85, .28, .98, -2.1, 2.1, { skip: 'y' }), plain, { at, tint: paint, light: 'sun' });
    add(block(-.76, .76, .98, 1.5, -1.25, .95, { skip: 'y' }), plain, { at, tint: far(C.glass, .3), light: 'sun' });
    add(block(-.78, .78, 1.5, 1.56, -1.3, 1), plain, { at, tint: paint, light: 'sun' });
    for (const w of [-1.35, 1.35]) add(block(-.88, .88, 0, .62, w - .32, w + .32, { skip: 'y' }), plain, { at, tint: far('#2a2630', .3), light: 'shade' });
  }
  /* Pines over the wall. Due west is left open: that is where the Acropolis shows. */
  const r = dice(53);
  for (const z of [-21, -13, -5.5, 13, 20.5, 29]) pine(k, -35.5 - r() * 5, z + r() * 2, 11 + r() * 5, { haze: .32, flip: r() < .5, tone: '#e9e0e6' });
}

/* ---------- Pines behind the roofs ---------- */

function grove(k) {
  const r = dice(71);
  /* [along the wall, how far behind it, height, 'pine' or 'cypress'] for each side. Spaced so the sky shows between them. */
  const stand = (list, at, opt, farther, hidden) => { for (const [a, back, h, name = 'pine'] of list) card(k, name, ...at(a + r() * 2, back + r() * 2), h + r() * 2, { ...(back > 16 ? farther : opt), flip: r() < .5, from: hidden(a) }); };
  const row = [[-19, 9, 16], [-9, 11, 18, 'cypress'], [-3, 21, 23], [5, 9, 17], [13, 12, 19, 'cypress'], [16, 22, 24], [27, 10, 17], [38, 20, 23], [45, 11, 18, 'cypress']];
  /* North: we see their sunny side. West and south: the sun is behind them. In the west the passage shows their trunks,
     and the east wing is lower than the rest. */
  const roof = ROOF - .4, wing = ROOF_EAST - .4;
  stand(row, (a, d) => [a, NORTH - 4 - d], { haze: .3 }, { haze: .52 }, a => a < 12 ? roof : wing);
  stand(row.slice(0, 6), (a, d) => [WEST - 9 - d * 1.3, a * .8 + 3], { haze: .36, tone: '#cbbfd0' }, { haze: .55, tone: '#d5c9d6' }, () => 0);
  stand(row, (a, d) => [a + 4, SOUTH + 4 + d], { haze: .3, tone: '#a497b8' }, { haze: .52, tone: '#b6aac6' }, () => roof);
}

/** Adds everything outside the yard to the batch. k: the yard's kit (yard.js). */
export function addBeyond(k) {
  roofs(k); court(k); street(k); grove(k);
}
