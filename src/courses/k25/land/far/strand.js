/* The edge of the golden plain as one sees it from the village, the pier and the bridge: where it meets the water, and the house of the station. In the
   region of the plain itself all this is built there, so only the others have it (country.js, mesh «plain»). In the metres of the country.
     strand(kit, p)     reeds in tufts, never evenly, two landing stages, a hut of the fishermen with its boat pulled up, nets hung up to dry, buoys on the water
     station(p, S)      what turns the pink box of SHAPES.station into a house: frames, shutters, a door, eaves, a chimney, a bench, a sign. S(shape, tint) */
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
export function station(kit, p) {
  const { box, K } = kit, x = 6, y = 1, z = -102, F = 3, S = (a, b, c, d, e, f, tint, skip = 'xXyYz') => ({ s: box(a, b, c, d, e, f, skip), tint }), parts = [];   /* its front looks at the village */
  parts.push(S(-6.08, 6.08, 0, .7, -3.08, F + .08, K.stoneDark, 'y'), S(-6.5, 6.5, 4.22, 4.44, F + .02, F + .72, '#8f3423'));   /* the foot of the walls, the edge of the roof */
  for (const m of [-3.65, 3.65]) { parts.push(S(m - .95, m + .95, 1.05, 3, F, F + .1, '#fff8ee'), S(m - .72, m + .72, 1.25, 2.85, F + .1, F + .14, '#4c4a78'), S(m - .72, m + .72, 2, 2.09, F + .14, F + .17, '#fff8ee'), S(m - .06, m + .06, 1.25, 2.85, F + .14, F + .17, '#fff8ee'), S(m - 1.1, m + 1.1, .95, 1.09, F, F + .3, '#e6cdb8', 'xXyz')); for (const s of [-1, 1]) for (const h of [0, .82]) parts.push(S(m + s * 1.4 - .42, m + s * 1.4 + .42, 1.12 + h, 1.86 + h, F, F + .12, h ? '#3a6cc0' : '#2f5fa8')); }
  parts.push(S(-1.25, 1.25, 0, 3.05, F, F + .1, '#fff8ee'), S(-1, 1, 0, 2.8, F + .1, F + .16, '#2f5fa8')); for (const m of [-.5, .5]) for (const h of [.3, 1.6]) parts.push(S(m - .34, m + .34, h, h + 1, F + .16, F + .19, '#24497f'));
  parts.push(S(-2.2, 2.2, 3.3, 4.02, F, F + .14, '#2f5fa8'), S(-2.05, 2.05, 3.42, 3.9, F + .14, F + .17, '#fff3e4')); for (let i = 0; i < 7; i++) parts.push(S(-1.72 + i * .52, -1.42 + i * .52, 3.5, 3.82, F + .17, F + .19, '#2f5fa8'));   /* the name of the place: seven letters, too far to be read */
  parts.push(S(3.1, 4, 5, 7.9, -.5, .4, '#f3dcc8', 'y'), S(2.95, 4.15, 7.9, 8.15, -.65, .55, K.tile[1], ''));
  for (let i = 1; i < 9; i++) { const u = -6.7 + i * 13.4 / 9; p.quad([x + u - .07, y + 4.44, z + 3.84], [x + u + .07, y + 4.44, z + 3.84], [x + u + .07, y + 7.04, z + .05], [x + u - .07, y + 7.04, z + .05], '#a83c26'); }   /* rows of tiles */
  parts.push(S(-5.6, -3.4, .42, .52, F + .5, F + .95, DARK, ''), S(-5.6, -3.4, .6, 1.02, F + .42, F + .5, DARK, ''), S(-5.4, -5.2, 0, .42, F + .5, F + .9, DARK, 'y'), S(-3.8, -3.6, 0, .42, F + .5, F + .9, DARK, 'y'));
  for (const [u, t] of [[4.9, '#d9694a'], [5.5, '#e59a8a'], [2, '#d9694a']]) parts.push(S(u - .22, u + .22, 0, .42, F + .3, F + .74, '#c9694a', 'y'), S(u - .3, u + .3, .42, .95, F + .22, F + .82, t === '#d9694a' ? '#7d9a4c' : '#8fae58', 'y'));
  p.add(parts, x, y, z);
}
