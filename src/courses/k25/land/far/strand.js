/* The golden plain as one sees it from the village, the pier and the bridge: where it meets the water, and what stands along its line. In the
   region of the plain itself all this is built there, so only the others have it (country.js, mesh «plain»). In the metres of the country.
     strand(kit, p)     reeds in tufts, never evenly, two landing stages, a hut of the fishermen with its boat pulled up, nets hung up to dry, buoys on the water
     station(kit, p)    the station of brick with its upper storey and its clock, the store and the house of the engines behind it, the tank, the signal with its red light, the ramp, the chute
                        from the silo and the stop. Whoever moves one of them in plain/room.js moves it here: test/near-plain.test.js holds the two together
     build(kit, p, …)   what shines and smokes there, as for every place of far/index.js: the lamps of the signal and the stove. The plain has its own, so this is made for each region (own) */
import { ground } from './kit.js';
const TAU = Math.PI * 2, WOOD = '#7a5644', DARK = '#5b3f3a';
/* the water's edge: SHORE in country.js */
const EDGE = [[-300, -70], [-215, -62], [-134, -54], [90, -54]], edge = x => { let i = 1; while (i < EDGE.length - 1 && EDGE[i][0] < x) i++; const [a, p] = EDGE[i - 1], [b, q] = EDGE[i]; return p + (q - p) * (x - a) / (b - a); };

export function strand(kit, p) {
  const { box, K } = kit, r = kit.dice(31);
  /* Reeds: a tuft is five blades that lean with the wind. They stand in groups, and between two groups the sand is free. */
  for (const [from, n] of [[-262, 3], [-228, 5], [-176, 4], [-117, 6], [-88, 3], [-31, 6], [-17, 3]]) for (let i = 0; i < n; i++) {
    const x = from + i * 2.8 + r() * 1.8, z = edge(x) + 1.2 + r() * 2.6, h = 2 + r() * 1.8, w = .9 + r() * .5, t = ['#8c9a4e', '#a3a856', '#7d8f4a'][r() * 3 | 0];
    for (const s of [-1, 0, 1]) { const b = x + s * w * .7, lean = .5 + s * .35, a = [b - .32, -.2, z], c = [b + .32, -.2, z], d = [b + lean, h * (s ? .78 : 1), z]; p.tri(a, c, d, t); if (from > -60) p.tri(c, a, d, t); } }   /* only the near ones have a back */
  /* Two landing stages on posts. At the first one lies a boat. */
  const stage = (x, long, turn = 0) => { const z = edge(x) - 2, c = Math.cos(turn), s = Math.sin(turn), q = (a, y, b) => [x + a * c + b * s, y, z - a * s + b * c]; p.quad(q(-1.1, 1.25, long), q(1.1, 1.25, long), q(1.1, 1.25, 0), q(-1.1, 1.25, 0), '#b98d68'); p.quad(q(-1.1, .95, long), q(1.1, .95, long), q(1.1, 1.25, long), q(-1.1, 1.25, long), WOOD).quad(q(1.1, .95, long), q(1.1, .95, 0), q(1.1, 1.25, 0), q(1.1, 1.25, long), WOOD).quad(q(-1.1, .95, 0), q(-1.1, .95, long), q(-1.1, 1.25, long), q(-1.1, 1.25, 0), WOOD); for (let b = 3; b <= long; b += 5) for (const a of [-1, 1]) { const [u, , v] = q(a * 1.1, 0, b); p.add([{ s: box(u - .14, u + .14, -1.2, 1.9, v - .14, v + .14, 'y'), tint: DARK }]); } return q; };
  stage(-52, 13); stage(-198, 15, .12);
  /* The hut: planks on a low wall, a red roof, its door to the water, nets on a rack, a boat on the sand. */
  for (const [x, turn] of [[-62, .1], [-208, -.1]]) { const z = edge(x) - 3.6; p.add([{ s: box(-3, 3, -.4, 2.7, -2, 2), tint: '#f3dcc8' }, { s: kit.gable(-3.5, 3.5, 2.7, 4.5, -2.6, 2.6), tint: K.tile[0] }, { s: box(-.7, .7, 0, 2.1, 2, 2.08, 'z'), tint: '#2f5fa8' }, { s: box(1.5, 2.4, .9, 1.9, 2, 2.08, 'z'), tint: K.pane }], x, .95, z, turn); }
  for (const x of [-72, -76.4]) p.add([{ s: box(x - .1, x + .1, 0, 3.2, edge(x) - 2.1, edge(x) - 1.9, 'y'), tint: DARK }]); { const z = edge(-74) - 2; p.quad([-76.4, 1.6, z], [-72, 1.6, z], [-72, 3.1, z], [-76.4, 3.1, z], '#c79a5a').quad([-72, 1.6, z], [-76.4, 1.6, z], [-76.4, 3.1, z], [-72, 3.1, z], '#c79a5a'); }
  for (const [x, turn, tint] of [[-67, 1.3, '#2f6f9e'], [-46, 1.8, '#c2503f'], [-191, 1.4, '#2f6f9e']]) hull(p, x, 1, edge(x) + .6, turn, tint);
  /* What the nets hang from out there: two rows of buoys, a red one after each three white ones. */
  for (const [x0, z0, dx, dz, n] of [[-122, -26, 6.5, 3.2, 8], [-70, 46, -6.5, 2.4, 8]]) for (let i = 0; i < n; i++) { const x = x0 + i * dx, z = z0 + i * dz + Math.sin(i * 1.3) * 1.2, s = i % 4 ? .5 : .8, t = i % 4 ? '#fff3e4' : '#d9502f', q = [0, 1, 2, 3].map(k => [x + Math.cos(-k / 4 * TAU) * s, -.05, z + Math.sin(-k / 4 * TAU) * s]); q.forEach((a, k) => p.tri(a, q[(k + 1) % 4], [x, s * 1.5, z], t)); }
}
function hull(p, x, y, z, turn, tint) {
  const c = Math.cos(turn), s = Math.sin(turn), q = (a, h, b) => [x + a * c + b * s, y + h, z - a * s + b * c], l = [[0, 2.7], [.8, 1], [.85, -.8], [.6, -2.1]];
  for (let i = 0; i < 3; i++) for (const m of [1, -1]) { const [a, b] = l[i], [d, e] = l[i + 1], f = [q(m * a * .5, 0, b * .9), q(m * d * .5, 0, e * .9), q(m * d, .8, e), q(m * a, .8 + (i ? 0 : .25), b)]; p.quad(...(m > 0 ? f : f.reverse()), i % 2 ? tint : '#fff3e4'); p.quad(...[...(m > 0 ? f : f)].reverse(), '#a97852'); }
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
  put([S(32.9, 47.1, 0, .7, 14.6, 14.72, PALE), S(36.4, 43.6, 3.4, 3.64, 14.6, 14.72, PALE), ...[36.4, 43.08].map(x => S(x, x + .5, .7, 6.6, 14.6, 14.72, PALE, SKY)), S(38.2, 41.8, 0, 3.5, 14.6, 14.7, PALE, SKY), S(38.5, 41.5, 0, 3.2, 14.7, 14.74, '#4a2f3c', SKY), S(38.4, 41.6, 3.44, 4.1, 14.72, 14.86, '#32554e', 'xXz')]);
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
