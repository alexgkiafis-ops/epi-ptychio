/* The golden plain as one sees it from the village, the pier and the bridge: where it meets the water, and what stands along its line. In the
   region of the plain itself all this is built there, so only the others have it (country.js, mesh «plain»). In the metres of the country.
     strand(kit, p, off)   STRAND of plain/shore.js from afar, off: the origin of the plain. offshore(p, edge): the reeds beyond the ditch and the buoys
     station(kit, p)    the station of brick with its upper storey and its clock, the store and the house of the engines behind it, the tank, the signal with its red light, the ramp, the chute
                        from the silo and the stop. Whoever moves one of them in plain/room.js moves it here: test/near-plain.test.js holds the two together
     build(kit, p, …)   what shines and smokes there, as for every place of far/index.js: the lamps of the signal and the stove. The plain has its own, so this is made for each region (own) */
import { dice } from './kit.js';
const TAU = Math.PI * 2, WOOD = '#7a5644', DARK = '#5b3f3a';
/* Where the plain meets the water, in its own metres. Each hut has its own stage, boat afloat, boat ashore and rack for the nets.
   The same walk is built in plain/shore.js. A tuft has a heart that one sees from the hill and finer leaves when one passes it. */
export const STRAND = {
  bank: 60, wall: 3, width: 2.56, deck: 1.18, start: 58.8,
  homes: [
    { x: -18, end: 73, hut: [-28, 54.9], net: [-40, 56.4, .18], tied: [-15.5, 67, 1.53], dry: [-33.7, 57.7, -.29] },
    { x: -62, end: 74, hut: [-72, 54.4], net: [-66, 55.4, -.16], tied: [-64.5, 67, 1.62], dry: [-78.4, 56.9, .16] }
  ],
  posts: end => [60, 63.5, 67, end - 3, end - .78],
  reeds: []
};
const random = dice(31);
for (const [from, n] of [[-98, 3], [-87, 5], [-59, 2], [-53, 4], [-45, 2], [-36, 2], [-25, 3], [-12, 4], [-4, 2], [1, 2], [-109, 3], [-120, 2]]) for (let i = 0; i < n; i++) {
  STRAND.reeds.push([from + i * 1.18 + random() * .85, 60.8 + random() * 2.1, 1.1 + random() * 1.28, ['#8c9a4e', '#a3a856', '#7d8f4a'][random() * 3 | 0]]);
}

/** The part of the bay that stays in the country even when the plain is drawn beside the village. */
export function offshore(p, edge) {
  const r = dice(31);
  for (const [from, n] of [[-262, 3], [-228, 5], [-176, 4]]) for (let i = 0; i < n; i++) {
    const x = from + i * 2.8 + r() * 1.8;
    reeds(p, x, edge(x) + 1.2 + r() * 2.6, 2 + r() * 1.8, '#8c9a4e');
  }
  /* What the nets hang from out there: two rows of buoys, a red one after each three white ones. */
  for (const [x0, z0, dx, dz, n] of [[-122, -26, 6.5, 3.2, 8], [-70, 46, -6.5, 2.4, 8]]) for (let i = 0; i < n; i++) { const x = x0 + i * dx, z = z0 + i * dz + Math.sin(i * 1.3) * 1.2, s = i % 4 ? .5 : .8, t = i % 4 ? '#fff3e4' : '#d9502f', q = [0, 1, 2, 3].map(k => [x + Math.cos(-k / 4 * TAU) * s, -.05, z + Math.sin(-k / 4 * TAU) * s]); q.forEach((a, k) => p.tri(a, q[(k + 1) % 4], [x, s * 1.5, z], t)); }
}
function reeds(p, x, z, h, tint) {
  for (const s of [-1, 0, 1]) {
    const b = x + s * .42, a = [b - .22, -.2, z], c = [b + .22, -.2, z], d = [b + .35 + s * .48, h * (s ? .78 : 1), z];
    p.tri(a, c, d, tint).tri(c, a, d, tint);
  }
}

export function strand(kit, p, off) {
  const { box, K } = kit, { wall, start, bank, deck, width, homes } = STRAND, w = width / 2;
  const q = (x, y, z) => [x + off.x, y, z + off.z], put = (shape, tint, x = 0, z = 0, yaw = 0) => p.add([{ s: shape, tint }], ...q(x, 0, z), yaw);
  p.quad(q(-99, 1, bank), q(wall, 1, bank), q(wall, 1, 54), q(-99, 1, 54), '#f3d29c');
  for (const [x, z, h, tint] of STRAND.reeds) reeds(p, x + off.x, z + off.z, h, tint);
  for (const { x, end, hut: [a, b], net: [u, v, yaw], tied, dry } of homes) {
    put(box(-w, w, deck - .24, deck, start, end, 'y'), '#b98d68', x);
    for (const z of STRAND.posts(end)) for (const s of [-1, 1]) put(box(-.14, .14, -.4, 1.8, -.14, .14, 'y'), DARK, x + s * w, z);
    put(box(-3, 3, .92, 3.7, -2, 2, 'y'), '#f3dcc8', a, b);
    put(kit.gable(-3.4, 3.4, 3.48, 5.2, -2.5, 2.5), K.tile[0], a, b);
    put(box(-.64, .64, 1, 3.12, 2, 2.08, 'z'), '#2f5fa8', a, b);
    put(box(1.35, 2.35, 1.9, 2.9, 2, 2.08, 'z'), K.pane, a, b);
    for (const s of [-1, 1]) put(box(s * 2.2 - .1, s * 2.2 + .1, .9, 3.15, -.1, .1, 'y'), DARK, u, v, yaw);
    put(box(-2.2, 2.2, 1.5, 2.93, -.04, .04, 'xXyY'), '#bf9058', u, v, yaw);
    for (const [boat, y, tint] of [[tied, -.15, '#3569a2'], [dry, 1, '#bc4e41']]) hull(p, ...q(boat[0], y, boat[1]), boat[2] - Math.PI / 2, tint);
  }
}
function hull(p, x, y, z, turn, tint) {
  const c = Math.cos(turn), s = Math.sin(turn), q = (a, h, b) => [x + a * c + b * s, y + h, z - a * s + b * c], l = [[0, 2.7], [.8, 1], [.85, -.8], [.6, -2.1]];
  for (let i = 0; i < 3; i++) for (const m of [1, -1]) { const [a, b] = l[i], [d, e] = l[i + 1], f = [q(m * a * .5, 0, b * .9), q(m * d * .5, 0, e * .9), q(m * d, .8, e), q(m * a, .8 + (i ? 0 : .25), b)]; if (m < 0) f.reverse(); p.quad(...f, i % 2 ? tint : '#fff3e4'); p.quad(...f.reverse(), '#a97852'); }
  p.quad(q(.6, .8, -2.1), q(-.6, .8, -2.1), q(-.3, 0, -1.9), q(.3, 0, -1.9), '#ecd9cf');
}
export const own = true;
export function build(kit, p, { self }) {
  if (self === 'plain') return;
  p.smoke(3.4, 10.8, -102.6, { size: .5, of: 'plain' });
  for (const y of [6.9, 5.1]) for (const [on, tint] of [['!train', '#ff4a34'], ['train', '#5dff8e']]) p.lamp(-8.9, y, -108.3, { r: .42, tint, on, of: 'plain' });   /* red until the train has gone */
}
/** All that stands round the line, as plain/room.js builds it: in the metres of the plain, which begin at (-34, -114) of the country. */
export function station(kit, p) {
  const { box, gable, K } = kit, S = (a, b, c, d, e, f, tint, skip = 'y') => ({ s: box(a, b, c, d, e, f, skip), tint }), put = (list, x = -34, y = 1, z = -114, turn = 0) => p.add(list, x, y, z, turn), BRICK = '#c4704e', PALE = '#f3e2cc', DARK_ = '#4c4a78', BLUE = '#3a6cc0', SKY = 'xXyYz';
  /* The middle with its upper storey, its gable towards the village with the clock in it, the way through, two windows; a low wing on each side; a foot and corners of pale stone. */
  put([S(36.5, 43.5, 0, 6.7, 10.2, 14.6, BRICK), S(33, 36.5, 0, 3.6, 10.2, 14.6, BRICK), S(43.5, 47, 0, 3.6, 10.2, 14.6, BRICK), { s: gable(32.6, 37, 3.45, 5.15, 9.65, 15.15), tint: K.tile[0] }, { s: gable(43, 47.4, 3.45, 5.15, 9.65, 15.15), tint: K.tile[0] }]);
  put([{ s: gable(-2.6, 2.6, 6.5, 8.98, -4.1, 4.1), tint: K.tile[0] }], 6, 1, -101.6, Math.PI / 2);
  p.tri([2.6, 7.7, -99.36], [9.4, 7.7, -99.36], [6, 9.75, -99.36], BRICK);   /* the wall under its gable */
  put([S(32.9, 47.1, 0, .7, 14.6, 14.72, PALE, 'yz'), S(36.4, 43.6, 3.4, 3.64, 14.6, 14.72, PALE, 'yz'), ...[36.4, 43.08].map(x => S(x, x + .5, .7, 6.6, 14.6, 14.72, PALE, SKY)), S(38.2, 41.8, 0, 3.5, 14.6, 14.7, PALE, SKY), S(38.5, 41.5, 0, 3.2, 14.7, 14.74, '#4a2f3c', SKY), S(38.4, 41.6, 3.44, 4.1, 14.72, 14.86, '#32554e', 'xXz')]);
  for (const [x, y] of [[38, 4.25], [42, 4.25], [34.75, 1]]) put([S(x - .66, x + .66, y - .1, y + 1.7, 14.6, 14.68, PALE, SKY), S(x - .5, x + .5, y, y + 1.6, 14.68, 14.72, DARK_, SKY), S(x - 1.15, x - .6, y, y + 1.6, 14.62, 14.7, BLUE, SKY), S(x + .6, x + 1.15, y, y + 1.6, 14.62, 14.7, BLUE, SKY)]);
  put([S(44.6, 45.9, 0, 2.5, 14.6, 14.7, BLUE, SKY), S(39.2, 40.8, 6.75, 8.35, 14.66, 14.74, '#fff8ea', SKY), S(39.38, 40.62, 6.93, 8.17, 14.74, 14.8, '#fffdf4', SKY), S(39.95, 40.05, 7.5, 7.98, 14.8, 14.82, DARK, SKY), S(39.7, 40, 7.4, 7.5, 14.8, 14.82, DARK, SKY), S(37.1, 37.7, 7.2, 9.6, 11.1, 11.7, BRICK), S(33.9, 34.5, 4, 5.8, 10.9, 11.5, BRICK), S(33.6, 38.2, 0, .5, 14.6, 15.3, DARK)]);
  put([S(35.8, 44.2, 3.64, 4.04, 7.7, 10.2, WOOD, '')]);
  /* The store along the yard and the house of the engines, the tank from which they drink, its arm over the line. */
  put([S(19.6, 43.6, 0, 4.9, -38.4, -31.7, BRICK, 'yY'), { s: gable(19.2, 44, 4.5, 7.35, -39.1, -31), tint: K.tile[2] }, S(20, 36, 3.7, 3.9, -31.7, -30.5, K.tile[1], ''), S(38, 41, 0, 3.4, -31.7, -31.6, '#3f6350', SKY), S(28.8, 36, 1.25, 3.4, -31.7, -31.6, '#32554e', SKY), S(20.9, 28.7, 2.2, 3.5, -31.7, -31.6, '#fff8ea', SKY)]);
  put([S(-8.8, 8.8, 0, 6.2, -5, 5, BRICK, 'yY'), { s: gable(-9.2, 9.2, 5.6, 8.85, -5.7, 5.7), tint: K.tile[0] }], 22.6, 1, -127, Math.PI / 2); put([...[-7, -18.6].map(z => S(51.5, 51.6, 0, 4.4, z - 1.7, z + 1.7, '#3f6350', 'XyYzZ')), ...[54.3, 58.9].map(x => S(x - .55, x + .55, 2.3, 3.9, -4.2, -4.1, DARK_, SKY))]);
  put([{ s: kit.drum(0, 5.2, 1.6, 1.5, 7), tint: BRICK }, { s: kit.drum(5.2, 7.7, 2.15, 2.15, 8), tint: '#aab4b8' }, { s: kit.drum(7.7, 8.7, 2.3, .2, 8), tint: '#8a5a44' }], 30.4, 1, -115);
  put([S(64.16, 64.64, 5.2, 5.9, .8, 4.1, DARK, ''), S(64.2, 64.6, 3.4, 5.42, 3.86, 4.26, DARK, '')]);
  /* The mast of the signal, the ramp with its crane, the chute from the silo over the line, and the stop. The red light burns until the train goes. */
  put([S(25.28, 25.72, 0, 7.4, 5.48, 5.72, '#fbf3e4'), S(25.7, 28.2, 5.55, 6.25, 5.5, 5.6, '#2f5fa8', ''), S(25.7, 28.2, 3.75, 4.45, 5.5, 5.6, '#2f5fa8', ''), S(23.6, 25.4, 5.73, 6.07, 5.5, 5.6, '#c8322a', ''), S(23.6, 25.4, 3.93, 4.27, 5.5, 5.6, '#c8322a', ''), S(28, 34, 0, .95, -.3, 2.3, '#d9c2a4'), S(28.55, 29.01, .95, 6.5, .89, 1.35, '#a8683f'), S(27.33, 33.6, 5.25, 5.65, .9, 1.34, '#a8683f', '')]);
  { const way = [[-28.6, 13.4], [1.3, 6.4], [4.7, 5.15], [7.6, 1.2]], x = -82.6 - 34, q = (a, y, z) => [x + a, y + 1, z - 114]; way.slice(1).forEach(([z, y], i) => { const [a, b] = way[i]; p.quad(q(-.6, y, z), q(.6, y, z), q(.6, b, a), q(-.6, b, a), '#d2a878').quad(q(.62, y - .2, z), q(.62, b - .2, a), q(.62, b + .5, a), q(.62, y + .5, z), '#a87a56').quad(q(-.62, b - .2, a), q(-.62, y - .2, z), q(-.62, y + .5, z), q(-.62, b + .5, a), '#a87a56').quad(q(.62, y - .2, z), q(-.62, y - .2, z), q(-.62, b - .2, a), q(.62, b - .2, a), '#8a6044'); });
    for (const [z, y] of [[-24, 12.3], [-17, 10.7], [-10, 9], [-3, 7.4], [1.6, 6.3]]) put([S(-.95, -.55, 0, y + .24, z - .18, z + .18, '#8a6044'), S(.55, .95, 0, y + .24, z - .18, z + .18, '#8a6044')], x); }
  put([S(-88, -72, 0, .2, 6.2, 10, '#dcc6a8'), S(-87.7, -84.9, .2, 2.9, 9.7, 9.9, '#dfe6d2'), { s: gable(-88, -84.6, 2.9, 3.7, 7.7, 10.2), tint: K.tile[1] }, S(-83.8, -77.4, .9, 1.1, 7.1, 8.1, '#a8683f', '')]);
  put([-83.5, -77.7].map(x => S(x - .18, x + .18, .2, .95, 7.24, 7.96, WOOD)));
  /* Poplars along the road, the old tree before the station, the one at the cabin, the row behind the silo. */
  for (const [x, z] of [[45.8, 44.4], [46.1, 38.4], [45.6, 33.2], [46, 26.4], [54.2, -24.6], [59.6, -24.8], [-66.4, -49.8], [-61.8, -49.8], [-57.2, -49.8], [-52.6, -49.8]]) { const q = [0, 1, 2, 3, 4].map(i => [x - 34 + Math.sin(i * 1.257) * 1.2, 4.4, z - 114 + Math.cos(i * 1.257) * 1.2]); q.forEach((a, i) => { const b = q[(i + 1) % 5]; p.tri(a, b, [x - 34, 12.2, z - 114], x % 2 > 1 ? '#86a552' : '#7a9a4e').tri([x - 34, 1, z - 114], b, a, '#6a7e3f'); }); }
  for (const [x, z, h, r] of [[54, 17.6, 9.5, 3.6], [-38.4, 18, 8.4, 3], [-27.6, 26.8, 5.6, 2.3]]) put([
    S(-.32, .32, 0, h * .45, -.32, .32, WOOD, 'yY'), { s: kit.drum(h * .38, h * .6, .3, r, 5), tint: '#6a7e3f' }, { s: kit.drum(h * .6, h, r, .12, 5), tint: '#7a9a4e' }
  ], x - 34, 1, z - 114);
  for (const [x, z] of [[-33.6, -8.6], [-38.9, -6.6]]) put([{ s: kit.drum(0, 1.6, 2.1, 2.3, 5), tint: '#cb8f40' }, { s: kit.drum(1.6, 3.6, 2.3, .15, 5), tint: '#e5b853' }], x - 34, 1, z - 114);
}
