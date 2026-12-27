/* Who lives in the far country (docs/country.md), and what brings them out of their houses this evening: they stand beside whatever got stuck at 7:12 and wait.
   What they wait beside makes the east worth a look too.
     east(kit, p)   the bus: east-northeast: the bus of the line, on the top of the pass since 7:12 with its windows lit, its passengers beside it on their bags
                    the vineyards: east: the monastery over the vineyards, against the sky, and the barrel that hangs half way up its wall. People at the harvest
     south(kit, p)  in the gardens, before the lower house of the cable car, and the red train: its passengers are out on the high bridge, a sheet with SOS as large
                    as a house hangs from it, a rope of sheets leads down, and in the valley they have tents and a fire. With lit.train all that is gone: they are aboard
     north(kit, p)  who works in the grain (FIELD), and at the thresher that does not thresh
     water(p)       three who row, on the bay: they ask no machine
   WHAT MOVES (live)
     rider, walker  a donkey with its owner on the road along the water, somebody on foot on the way to the vineyards: they ask no machine
     barrel         the winch of the monastery: with lit.cable the barrel goes up and comes down again
   What they do: people.js. They push the bus, pull the rope of the winch, climb down from the train on their sheets, send a basket up to the cabin: all that is
   a machine stands, all that has legs moves. MONASTERY, BUS: where, in the metres of the country */
import { shape } from '../../../../engine/shapes.js';
import { BANK, WHEEL } from './mill.js';
import { ground } from './kit.js';
import { ROPE, cabinsAt, on as along } from './south.js';

const RAD = 180 / Math.PI, lerp = (a, b, t) => a + (b - a) * t;
/** Who cuts the wheat of the plain, west of the road: four with a scythe, each along an edge of the standing wheat with the wheat on his right, and a boy who carries the sheaves to where
    they stand. There they are people one talks to (plain/farm.js, by id), and plain/room.js draws these in their places as long as he is far from them, so whoever comes over the bridge
    finds the ones he has seen from the village. x, z: where he begins. yaw: where he goes, long: so many metres. From far the four stay where they begin. coat, head, size: as he looks there. */
export const FIELD = [
  { id: 'reaper', x: .4, z: -80.85, act: 'work', yaw: 270, long: 4.8, coat: '#e8d6b0', head: '#b8743a', size: 1.12 }, { id: 'ewe', x: -9.5, z: -78.85, act: 'work', yaw: 270, long: 5, coat: '#b8506e', head: '#f1ede2', size: .96 },
  { id: 'uncle', x: -11.5, z: -73.15, act: 'work', yaw: 90, long: 5.5, coat: '#6a7a4a', head: '#c98a52', size: 1.2 }, { id: 'elder', x: -18.85, z: -78.6, act: 'work', yaw: 0, long: 4, coat: '#d8c8a0', head: '#8aa05a', size: .85 },
  { id: 'lad', x: -14.2, z: -76.1, act: 'walk', yaw: 90, long: 10.8, coat: '#9db8c9', head: '#c9a57a', size: .78, hat: true, step: 0 }];
export const MONASTERY = { x: 306, z: 49, y: 81 }, BUS = { x: 212, z: -32, yaw: 153 }, HOIST = { x: 288, z: 63.1, top: 91.6 };
const DARK = '#40323f', CABIN = (() => { let q; return { *[Symbol.iterator]() { yield* q ??= (([x, y, z]) => [x, y - 8, z])(along(ROPE({ ground }), cabinsAt(-1)[0])); } }; })();   /* the floor of the cabin that hangs lower */
/** A cypress seen from far: five sides and a point. */
function spire(p, x, z, h, r, tint = '#4f6b45') { const y = ground(x, z) - 1, q = [0, 1, 2, 3, 4].map(i => [x + Math.sin(i * 1.257) * r, y + h * .22, z + Math.cos(i * 1.257) * r]); q.forEach((a, i) => { const b = q[(i + 1) % 5]; p.tri(a, b, [x, y + h, z], tint).tri([x, y, z], b, a, tint); }); }

/** White walls on the summit, a church with a red dome inside, a tower with bells, and the gallery with the winch on the side of the village. */
function monastery(kit, p) {
  const { K, box, gable } = kit, { x, y, z } = MONASTERY, a = 285 / RAD, S = (x0, x1, y0, y1, z0, z1, tint, skip = 'y') => ({ s: box(x0, x1, y0, y1, z0, z1, skip), tint }), put = list => p.add(list, x, y, z, a);
  const spot = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v], glow = (u, h, v, wide = 1.5, tall = 2) => { const [b, c] = spot(u, v); kit.pane(p, b, y + h, c, 285, wide, tall, true); };
  /* the wall goes down as far as the hill does, and stands on buttresses */
  put([S(-23, 23, -20, 7, -15, 15, K.lime), S(-23.6, 23.6, 7, 7.9, -15.6, 15.6, K.stone, 'y'), ...[-20, -7, 6].map(u => S(u - 1.3, u + 1.3, -20, 3.4, 15, 17.6, K.stone))]);
  /* cells on the wall, one roof higher than the other */
  put([S(-23, -8, 7, 13, 6, 15, '#f3dcc8'), { s: gable(-23.6, -7.4, 13, 16, 5.4, 15.6), tint: K.tile[0] }, S(8, 23, 7, 11.4, 5, 15, K.lime), { s: gable(7.4, 23.6, 11.4, 14.2, 4.4, 15.6), tint: K.tile[2] }]);
  put([S(-4, 7, 7, 13, -8, 5, K.lime), { s: placedDrum(kit, 1.5, 13, -1.5, 3.6, 3), tint: '#f3dcc8' }, { s: placedDome(kit, 1.5, 16, -1.5, 4), tint: K.tile[1] }]);
  /* the tower with the bells: the highest thing in the east */
  put([S(-7.4, -2.2, 7, 24, -6, -.8, K.lime), S(-7.9, -1.7, 24, 24.8, -6.5, -.3, K.stone), S(-7, -2.6, 24.8, 29, -5.6, -1.2, '#f3dcc8'), S(-5.9, -3.7, 25.4, 28.2, -1.3, -1.02, DARK), { s: spike(-4.8, 29, -3.4, 3.4, 5), tint: K.tile[0] }]);
  for (const [u, h, v] of [[-19.5, 9, 15.1], [-14, 9, 15.1], [12, 8, 15.1], [18, 8, 15.1], [-14, 1.2, 15.1]]) glow(u, h, v);
  put([S(.2, 4.4, -20, 4.6, 14.6, 15.24, DARK)]);   /* the gate */
  for (const [u, v, h] of [[27, 8, 15], [29.5, 2, 12], [-27, 4, 14], [-12, -20, 12], [14, -19, 14]]) spire(p, ...spot(u, v), h, 2.1);
  p.smoke(...(([b, c]) => [b, y + 15.6, c])(spot(-19, 10)), { size: .9 });
  const at = HOIST, h = at.top; kit.beam(p, [296.7, h, 60.9], [at.x - 1, h, at.z + .25], .8, DARK);
}
const placedDrum = (kit, u, y, v, r, h) => ring([[y, r], [y + h, r]], u, v), placedDome = (kit, u, y, v, r) => ring([[y, r], [y + r * .5, r * .82], [y + r * .86, r * .4], [y + r, .05]], u, v), spike = (u, y, v, r, h) => ring([[y, r], [y + h, .02]], u, v, 4, Math.PI / 4);
function ring(rows, u, v, n = 7, turn = 0) {
  const q = (i, [y, r]) => { const a = turn + i / n * Math.PI * 2; return [u + Math.sin(a) * r, y, v + Math.cos(a) * r, 0, 0]; };
  return shape(tri => { for (let j = 0; j + 1 < rows.length; j++) for (let i = 0; i < n; i++) { const a = q(i, rows[j]), b = q(i + 1, rows[j]), c = q(i + 1, rows[j + 1]), d = q(i, rows[j + 1]); tri(a, b, c); tri(a, c, d); } }, { flat: true });
}

/** The bus of the line: blue below, cream above, its windows lit, what does not fit inside is on the roof. */
function bus(kit, p) {
  const { K, box } = kit, { x, z, yaw } = BUS, y = ground(x, z) + .35, a = yaw / RAD, S = (x0, x1, y0, y1, z0, z1, tint, skip = '') => ({ s: box(x0, x1, y0, y1, z0, z1, skip), tint });
  p.add([S(-1.45, 1.45, .5, 1.75, -5.6, 5.6, '#2f6f9e'), S(-1.4, 1.4, 1.75, 3.4, -5.6, 5.2, '#fbeedd'), S(-1.55, 1.55, 3.4, 3.62, -5.7, 5.4, '#c2503f'), S(-1.1, .3, 3.6, 4.4, -4, -1.6, '#8a5a3e'), S(-.6, 1.1, 3.6, 4.15, -.8, 1.4, '#d9b06a'), S(-1, .2, 3.6, 4.5, 2, 3.4, '#5b3f3a'), ...[-3.6, 3.4].map(b => S(-1.6, 1.6, 0, 1, b - .55, b + .55, DARK))], x, y, z, a);
  const side = (u, v) => [x + Math.cos(a) * u + Math.sin(a) * v, z - Math.sin(a) * u + Math.cos(a) * v];
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { const [b, c] = side(s * 1.46, -4.5 + i * 2.1); kit.pane(p, b, y + 1.95, c, yaw + s * 90, 1.6, 1.1, true); } { const [b, c] = side(0, -5.66); kit.pane(p, b, y + 1.95, c, yaw + 180, 2.2, 1.1, true); }
  for (const s of [-1, 1]) { const [b, c] = side(s * .95, -5.7); p.lamp(b, y + 1.2, c, { r: .16, tint: '#ff8a5c' }); }
}

/** What stands still is a part of the near (near.js): an object of its own would cost more than all its triangles. Here are only those who are not near anything of it. */
export function build(kit, p) { north(kit, p); water(p); }
export function east(kit, p) {
  bus(kit, p);
  { const y = (a, b) => ground(a, b); for (const [a, b, t] of [[208.4, -24.2, '#8a5a3e'], [202.2, -22.6, '#5b3f3a'], [204.8, -24.2, '#d9b06a']]) p.add([{ s: kit.box(-.7, .7, 0, .8, -.4, .4, 'y'), tint: t }], a, y(a, b), b, a); }
  /* three push, one looks into the engine, which smokes, and the others give advice */
  { const a = BUS.yaw / RAD, at = (u, v) => [BUS.x + Math.cos(a) * u + Math.sin(a) * v, BUS.z - Math.sin(a) * u + Math.cos(a) * v], y = ground(BUS.x, BUS.z) + .3;
    for (const u of [-1, 0, 1]) p.folk(...at(u, -7), { act: 'push', yaw: BUS.yaw, y, size: 1.5, step: 0 }); p.folk(...at(.3, 7), { act: 'work', hat: false, yaw: BUS.yaw + 180, y, size: 1.5 }); { const [b, c] = at(0, 5.6); p.smoke(b, y + 2, c, { size: .5 }); } }
  p.folk(203, -23.6, { act: 'sit', yaw: 60, y: ground(203, -23.6) + .8 }); p.folk(207.4, -21.2, { act: 'wave', yaw: 250, size: 1.5 }); p.folk(201, -26, { act: 'walk', yaw: 130, long: 5, size: 1.4 }); p.folk(218, -26, { yaw: 300, size: 1.4 });

  monastery(kit, p);
  kit.road(p, [[184, 62], [204, 55], [222, 45], [246, 34], [268, 25], [282, 32], [288, 46]], { wide: 3.4 });
  /* the brothers hold the rope from below, and it does not help */
  for (const [a, b] of [[285.4, 65], [283.6, 66.2], [281.8, 67.4]]) p.folk(a, b, { act: 'pull', yaw: 90, coat: '#54406a', size: 1.6, step: a * .2 }); p.folk(277, 56, { act: 'wave', yaw: 270, coat: '#54406a', size: 1.6 });
  for (const [a, b, w] of [[210, 14, 40], [217, 7, 220], [232, 5, 40], [238, 23, 130], [247, 62, 20], [262, 57, 200]]) p.folk(a, b, { act: 'work', yaw: w, size: 1.4 });
  p.folk(224, 44, { act: 'walk', yaw: 114.6, long: 24, size: 1.4, coat: '#d59a3a' }); p.folk(188, 57, { act: 'walk', yaw: 111, long: 15, size: 1.35 });
  for (const [a, b] of [[212, 10], [233, 1], [250, 60]]) p.add([{ s: kit.box(-.6, .6, 0, .9, -.6, .6, 'y'), tint: '#8a4a5c' }], a, ground(a, b), b);   /* baskets of grapes */
}
const SHEET = ['#fff8ee', '#8fb0dc', '#fff8ee', '#e59a8a'];
/** Letters of strokes, five by five: each a list of bars [x0, x1, y0, y1]. */
const LETTER = { S: [[0, 5, 4, 5], [0, 1, 2.6, 4], [0, 5, 2, 3], [4, 5, 1, 2.4], [0, 5, 0, 1]], O: [[0, 5, 4, 5], [0, 5, 0, 1], [0, 1, 1, 4], [4, 5, 1, 4]] };
const flat = (put, tint, x0, x1, y0, y1, z = 0) => { const n = Math.max(1, Math.round((x1 - x0) / 4)); for (let i = 0; i < n; i++) { const a = lerp(x0, x1, i / n), b = lerp(x0, x1, (i + 1) / n); put(0, tint, [a, y0, z], [b, y0, z], [b, y1, z]); put(0, tint, [a, y0, z], [b, y1, z], [a, y1, z]); } };
export function south(kit, p) {
  for (const [a, b, w] of [[43, 61, 90], [47.5, 64, 270], [90, 66, 200], [101, 78, 120]]) p.folk(a, b, { act: 'work', yaw: w }); p.folk(39, 66, { act: 'walk', yaw: 100, long: 12, hat: true }); p.folk(203, 97, { act: 'stand', yaw: 250 });
  for (const [a, b] of [[190, 88], [197, 96], [205, 92], [199, 106], [209, 104]]) p.folk(a, b, { act: 'goat', yaw: a * 7 % 360, long: 5, coat: '#f6ead8', head: '#5b3f3a', size: 1.3 });
  /* The queue: a long one, and it is getting impatient. From the cabin over the valley hangs a basket: somebody sends up something to eat. */
  [[44, 103], [42, 104.4], [40, 105.6], [38, 107]].forEach(([a, b], i) => p.folk(a, b, { yaw: 120, act: i % 2 ? 'wave' : 'stand', size: 1.45 })); p.folk(46.6, 101.4, { act: 'walk', yaw: 118, long: 6, size: 1.45 }); p.folk(36, 106, { act: 'sit', yaw: 160, size: 1.45, y: ground(36, 106) + .4 });
  { const [x, y, z] = CABIN, deep = y - ground(x, z) - 3; p.folk(x, z, { act: 'line', y: y - 1, long: deep, yaw: 193, size: 1.5, until: 'cable' }); for (const [a, b, act] of [[-3, 1, 'pull'], [3.4, 0, 'wave'], [0, -4, 'stand']]) p.folk(x + a, z + b, { act, yaw: a < 0 ? 90 : 270, size: 1.7, until: 'cable' }); }
  /* The camp of the passengers under the high bridge. */
  p.smoke(-103.4, ground(-103.4, 162.6) + .6, 162.6, { size: .55 }); for (const [a, b, w] of [[-104, 160, 0], [-101, 163.6, 270], [-106.6, 165, 100]]) p.folk(a, b, { act: 'sit', yaw: w, size: 1.6, until: 'train' });
  for (const [x, z, w, tint] of [[-94, 171, 200, '#d9694a'], [-112, 172, 160, '#fff3e4'], [-121, 163, 130, '#5f8fc8']]) p.folk(x, z, { act: 'cloth', until: 'train', size: 1, draw: put => { const c = Math.cos(w / RAD), s = Math.sin(w / RAD), q = (a, h, b) => [a * c + b * s, h, b * c - a * s]; for (const m of [1, -1]) { const f = [q(m * 3, 0, 3.4), q(m * 3, 0, -3.4), q(0, 3.8, -3.4), q(0, 3.8, 3.4)]; if (m < 0) f.reverse(); put(0, tint, f[0], f[1], f[2]); put(0, tint, f[0], f[2], f[3]); } put(0, '#6e4a4a', q(-3, 0, 3.4), q(3, 0, 3.4), q(0, 3.8, 3.4)); } });
  p.folk(-118, 176, { act: 'walk', yaw: 100, long: 14, size: 1.6, until: 'train' }); p.folk(-140, 199, { act: 'walk', yaw: 128, long: 34, size: 1.6, until: 'train' });
  /* On the bridge: the deck is 31 over the water, from (-28, 205) to (-232, 226). */
  const on = (t, side = -2.2) => [lerp(-28, -232, t) + side * .1, lerp(205, 226, t) + side];
  [.045, .062, .555, .565, .59, .612, .635, .665].forEach((t, i) => p.folk(...on(t), { y: 32, size: 1.6, small: true, yaw: 186, act: i % 3 === 1 ? 'wave' : 'stand', until: 'train' })); p.folk(...on(.68, 0), { y: 31.3, size: 1.7, act: 'walk', yaw: 276, long: 24, until: 'train' });
  { const [x, z] = on(.775, -3.75); p.folk(x, z, { act: 'cloth', y: 32, yaw: 185.8, until: 'train', size: 1, draw: q => { const K = 1.42, put = (l, t, ...v) => q(l, t, ...v.map(([a, b, c]) => [a * K, b * K, c]));   /* so large that from the hill, 340 m away, a stroke is two dots */ flat(put, '#fff8ee', -10, 10, -9, 0); flat(put, '#d9c4c8', -10, 10, -9.5, -9); [...'SOS'].forEach((c, i) => { for (const [a, b, d, e] of LETTER[c]) flat(put, '#b8322e', -9 + i * 6.4 + a * 1.06, -9 + i * 6.4 + b * 1.06, -8 + d * 1.4, -8 + e * 1.4, .25); }); } }); }
  { const [x, z] = on(.6, -3.9), low = ground(x, z), deep = 31.4 - low; p.folk(x, z, { act: 'cloth', y: 31.6, yaw: 186, until: 'train', long: deep, size: 1, draw: put => { const n = 9; for (let i = 0; i < n; i++) { const a = -deep * i / n, b = -deep * (i + 1) / n; put(0, SHEET[i % 4], [-.8, b, 0], [.8, b, 0], [.62, a, 0]); put(0, SHEET[i % 4], [-.8, b, 0], [.62, a, 0], [-.62, a, 0]); } } });
    p.folk(x, z - .8, { act: 'climb', y: low, long: deep - 4, yaw: 6, size: 1.8, until: 'train', coat: '#b8483e' }); p.folk(x + 3, z - 6, { act: 'pull', yaw: 186, size: 1.7, until: 'train' }); p.folk(x - 3, z - 8, { act: 'wave', yaw: 6, size: 1.7, until: 'train' }); }
  /* who builds ships, and who waits for them on the quay over there */
  for (const [a, b, act, w] of [[-421, 128, 'pull', 250], [-438, 122, 'wave', 20], [-446, 132, 'walk', 90]]) p.folk(a, b, { act, yaw: w, long: 9, small: act !== 'pull', size: 2.4, until: 'cable' });
  p.folk(-300, 146, { act: 'walk', yaw: 100, long: 40, small: true, size: 2 }); p.folk(-331, 140, { act: 'wave', y: 1.7, yaw: 60, small: true, size: 2 });
}
function north(kit, p) {
  for (const { x, z, id, ...o } of FIELD) p.folk(x, z, o);   /* over the bridge, in the first field */
  p.folk(-46, -192, { of: 'town', act: 'work', yaw: 180, size: 1.6 }); p.folk(-34, -193, { of: 'town', yaw: 250, size: 1.6 }); p.folk(-66, -206, { of: 'town', act: 'walk', yaw: 80, long: 18, size: 1.6, hat: true });
  p.folk(104, -140, { act: 'work', yaw: 90, size: 1.35 }); p.folk(112, -128, { act: 'work', yaw: 200, size: 1.35 }); p.folk(WHEEL.x - 20, WHEEL.z + 6, { of: 'wheel', act: 'wave', yaw: 120, size: 1.2, until: 'tolls' });
  p.folk(WHEEL.x + BANK[0], WHEEL.z + BANK[1], { of: 'wheel', act: 'stand', yaw: 230, size: 1.8 });   /* they stand under the wheel and look up */
  p.folk(-236, -92, { act: 'walk', yaw: 90, long: 60, small: true, size: 1.8 });
}
/* They keep to the open bay, over 40 m from every pier: nearer than that everybody has paint and a black line (LINED of engine/rig.js), and these have neither. The first of them rowed from one pier of
   the plain to the other, five metres before whoever sat there («there is a boat near me that renders low resolution even though its so close», the user, 27/12/2026). test/far-near.test.js */
function water(p) {
  p.folk(-160, 4, { act: 'row', y: .1, yaw: 98, long: 46, coat: '#3f6fae', size: 1.25 }); p.folk(-56, 62, { act: 'row', y: .1, yaw: 285, long: 40, coat: '#b8483e', size: 1.3 }); p.folk(-190, 6, { act: 'row', y: .1, yaw: 62, long: 50, coat: '#4f7d6a', size: 1.5 });
}

/** On a way of points [x, z], so many metres from its beginning: [x, z, heading]. */
function onWay(way, d) { for (let i = 1; i < way.length; i++) { const [a, b] = way[i - 1], [c, e] = way[i], l = Math.hypot(c - a, e - b); if (d <= l || i === way.length - 1) { const k = Math.min(1, d / l); return [lerp(a, c, k), lerp(b, e, k), Math.atan2(c - a, e - b)]; } d -= l; } }
const long = way => way.slice(1).reduce((s, [x, z], i) => s + Math.hypot(x - way[i][0], z - way[i][1]), 0);
/* The donkey keeps to the road of country.js along the water, whoever walks to the one of near.js that passes under the vineyards. */
const SHORE = [[57, 60], [50, 71], [44, 77], [20, 84], [-8, 91], [-42, 98]], VINES = [[178, 46], [184, 62], [204, 55], [222, 45], [246, 34], [268, 25]];

export function live(kit, { self, mesh, tick }) {
  const { box } = kit, S = (x0, x1, y0, y1, z0, z1, tint) => ({ s: box(x0, x1, y0, y1, z0, z1, 'y'), tint }), show = (o, yes) => { if (o.userData.chunk) o.userData.chunk.on = yes; else o.visible = yes; };
  /* Two pictures of a step each, changed as birds change theirs. */
  const steps = (name, fill) => { const l = [-1, 1].map(s => mesh(`${name} ${s}`, p => p.add(fill(s), 0, 0, 0, 0))); l[1].removeFromParent(); return { m: l[0], shapes: l.map(m => m.geometry) }; };
  const rider = steps('rider', s => [S(-.42, .42, .9, 1.7, -1, .9, '#7d6a62'), S(-.2, .2, 1.4, 2.3, .8, 1.3, '#7d6a62'), S(-.24, .24, 1.9, 2.35, 1.1, 1.9, '#93807a'), S(-.1, .1, 2.3, 2.8, .9, 1.05, '#5f4e4a'), ...[-1, 1].flatMap(m => [S(m * .3 - .12, m * .3 + .12, 0, 1, .5 + s * m * .22, .75 + s * m * .22, '#5f4e4a'), S(m * .3 - .12, m * .3 + .12, 0, 1, -.85 - s * m * .22, -.6 - s * m * .22, '#5f4e4a')]),
    S(-.95, -.42, .8, 1.5, -.6, .4, '#c9964e'), S(.42, .95, .8, 1.5, -.6, .4, '#c9964e'), S(-.34, .34, 1.7, 2.8, -.4, .25, '#3f6fae'), S(-.26, .26, 2.8, 3.35, -.3, .25, '#f2e8dc'), S(-.5, .5, 3.35, 3.45, -.55, .5, '#e0b860')]);
  const walker = steps('walker', s => [S(-.36, .36, .6, 1.6, -.26, .26, '#b8483e'), S(-.26, .26, 1.6, 2.15, -.26, .26, '#6a6472'), ...[-1, 1].map(m => S(m * .18 - .11, m * .18 + .11, 0, .7, s * m * .24 - .12, s * m * .24 + .12, DARK)), S(-.32, .32, .8, 1.5, -.75, -.26, '#c9964e')]);
  const go = (w, way, pace, time) => { const l = long(way), t = time * pace % (2 * l), [x, z, a] = onWay(way, t < l ? t : 2 * l - t), n = Math.floor(time * 5); w.m.geometry = w.shapes[n & 1]; w.m.position.set(x, ground(x, z) + .25 + (n & 1) * .06, z); w.m.rotation.y = t < l ? a : a + Math.PI; w.m.updateMatrix(); };
  const barrel = mesh('barrel', p => p.add([S(-1.15, 1.15, -2.4, 0, -1.15, 1.15, '#8a4e32'), S(-1.22, 1.22, -2, -1.75, -1.22, 1.22, '#4a3540'), S(-1.22, 1.22, -.65, -.4, -1.22, 1.22, '#4a3540')], 0, 0, 0, .4));
  const rope = mesh('rope', p => p.add([S(-.17, .17, -1, 0, -.17, .17, DARK)], 0, 0, 0, .4));   /* a metre of it, drawn out to where the barrel hangs */
  const hang = d => { barrel.position.set(HOIST.x - .6, HOIST.top - d, HOIST.z); barrel.updateMatrix(); rope.position.set(HOIST.x - .6, HOIST.top, HOIST.z); rope.scale.y = d; rope.updateMatrix(); }; hang(9.4);
  let up = 0, last = null, moved = 9.4;
  tick((time, lit) => {
    const dt = last === null ? 0 : Math.max(0, Math.min(.2, time - last)); last = time;
    go(rider, SHORE, 1.3, time + 40); go(walker, VINES, 1.05, time + 20);
    show(rider.m, !lit.sun);
    if (lit.cable) { up += dt; moved = 7 + 5.6 * Math.cos(up * .12 + .5); hang(Math.round(moved * 5) / 5); }
  });
}
