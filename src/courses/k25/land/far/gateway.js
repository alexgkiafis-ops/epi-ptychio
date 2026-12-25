/* Where the road from the bridge enters the plain: a fence on both sides, a gate of the same rails, three ricks. The village and the plain both build it from here, each with
   its own materials, so nothing changes when one takes over from the other in the middle of the bridge (docs/engine.md, «Περάσματα»). In the metres of the country.

     onward()          is the plain in the game? This is the one switch: its line in src/game/places.js. As long as it is not there the gate is shut and nobody passes
     ROAD              { x0, x1: the fence on both sides, z0: where the gate is, z1: the edge of the canal }
     gateway(open)     → [{ s, m: 'plain' | 'straw', tint, line, rail }], the ground at y 0. straw: a picture that repeats every 1.3 m. rail: fence and gate, a hand thick: from far away nobody sees them
     RICKS             [x, z, r] of each, to walk round it */
import { block, placed, pose, shape } from '../../../../engine/shapes.js';
import { OPEN } from '../../../../game/places.js';

const TAU = Math.PI * 2, WOOD = '#a8683f', DARK = '#8a5a3a', IRON = '#4b3a4c';
export const onward = () => OPEN.includes('k25/plain');
export const ROAD = { x0: 3.1, x1: 8.9, z0: -65.9, z1: -54 }, RICKS = [[-3, -60, 1.5], [14, -64, 1.8], [22, -58.5, 1.3]];

const bar = (x0, x1, y0, y1, z0, z1) => block(x0, x1, y0, y1, z0, z1, { size: 0, skip: '' }), P = (s, tint, line = false) => ({ s, m: 'plain', tint, line });
/** One leaf of the gate, w wide, from its hinge along +x (side 1) or −x: five rails, two uprights, a brace. */
function leaf(w, side) {
  const x = (a, b) => side > 0 ? [a, b] : [-b, -a], q = [[.1, .3], [w - .1, 1.44], [w - .1, 1.57], [.1, .43]].map(([a, y]) => [side * a, y, .05, 0, 0]);
  return [...[.28, .58, .88, 1.18, 1.48].map(y => P(bar(...x(0, w), y, y + .11, -.04, .04), WOOD)), ...[[0, .1], [w - .1, w]].map(([a, b]) => P(bar(...x(a, b), .2, 1.66, -.055, .055), DARK)),
    P(shape(tri => { const f = (a, b, c) => { tri(a, b, c); tri(b, a, c); }; f(q[0], q[1], q[2]); f(q[0], q[2], q[3]); }, { flat: true }), DARK)];
}
/** A rick as one builds it: sheaves that stand round a pole, each a little out of the row, a cap of thatch, straw that fell off round the foot. */
function rick(x, z, r) {
  const n = 11, k = (i, j) => { const v = Math.sin(i % n * 12.9 + j * 78.2 + x) * 43758.5; return v - Math.floor(v); }, H = r * 1.05, v = (i, j, d, y, s = 0) => { const a = (i + s) / n * TAU; return [Math.sin(a) * d * r, y, Math.cos(a) * d * r, a * r / 1.3, y / 1.3]; }, out = [], S = (s, m, tint) => out.push({ s, m, tint, line: false });
  for (let q = 0; q < 4; q++) S(shape(t => { for (let i = q; i < n; i += 4) { const d = .92 + k(i, 1) * .16, a = v(i, 0, d + .06, 0), c = v(i, 0, d + .06, 0, 1.02), e = v(i, 0, d * .86, H * (.94 + k(i, 2) * .1), 1.02), f = v(i, 0, d * .86, H * (.94 + k(i, 2) * .1)); t(a, c, e); t(a, e, f); } }, { flat: true }), 'straw', ['#ffffff', '#ecd9b8', '#fff6da', '#dcc29a'][q]);
  for (const odd of [0, 1]) S(shape(t => { for (let i = odd; i < n; i += 2) { const low = H * (.74 + k(i, 3) * .14), a = v(i, 0, 1.12, low), c = v(i, 0, 1.12, low + r * .06, 1.04), e = v(i, 0, .3, H + r * .62, 1.04), f = v(i, 0, .3, H + r * .62); t(a, c, e); t(a, e, f); t(f, e, [0, H + r * .86, 0, 0, 0]); } }, { flat: true }), 'straw', odd ? '#d0a878' : '#bd9464');
  S(shape(t => { for (let i = 0; i < n * 2; i++) { const a = i * 1.7, d = 1.02 + k(i, 5) * .5, u = Math.sin(a) * d * r, w = Math.cos(a) * d * r, l = .3 + k(i, 6) * .4, s = a * 3; for (const g of [1, -1]) { const q = [[u, .02, w, 0, 0], [u + Math.sin(s) * l, .05, w + Math.cos(s) * l, 0, 0], [u + .1, .2 + k(i, 7) * .16, w + .06, 0, 0]]; t(...(g > 0 ? q : q.reverse())); } } }, { flat: true }), 'plain', '#f3cd70');
  out.push(P(bar(-.05, .05, H, H + r * 1.15, -.05, .05), '#7a5644'));
  const m = pose(x, 0, z); return out.map(p => ({ ...p, s: placed(p.s, m) }));
}
export function gateway(open) {
  const { x0, x1, z0, z1 } = ROAD, mid = (x0 + x1) / 2, w = (x1 - x0) / 2 - .2, out = [];
  /* The last piece turns in and ends at the tower of the bridge. It ended beside it with a post, and of that whoever came over the bridge saw nothing but a lone log on either side (the user). */
  const turn = z1 - 2.7, end = z1 + .1, into = .55, long = Math.hypot(into, end - turn);
  for (const x of [x0, x1]) {
    const s = x === x0 ? 1 : -1;
    for (let z = turn; z > z0 - .3; z -= 2.3) if (s < 0 || z < -61.3 || z > -59) out.push(P(placed(bar(-.07, .07, 0, 1.15, -.07, .07), pose(x, 0, z)), DARK));
    for (const y of [.55, .98]) {
      for (const [a, b] of s < 0 ? [[z0 - .3, turn]] : [[z0 - .3, -61], [-59.4, turn]]) out.push(P(bar(x - .035, x + .035, y, y + .1, a, b), WOOD));
      out.push(P(placed(bar(-.035, .035, y, y + .1, 0, long), pose(x, 0, turn, s * Math.atan2(into, end - turn))), WOOD));
    }
    out.push(P(bar(x - .11, x + .11, 0, 1.75, z0 - .11, z0 + .11), DARK, true));
  }
  /* The wicket to the sand stands open against the wheat. On the high post, a white fish with a blue back. */
  for (const z of [-61, -59.4]) out.push(P(bar(x0 - .09, x0 + .09, 0, z === -61 ? 1.92 : 1.34, z - .09, z + .09), DARK, true));
  for (const p of leaf(1.86, -1)) out.push({ ...p, s: placed(p.s, pose(x0, 0, -61, -.24, .76)) });
  const sign = pose(x0 + .15, 1.68, -61, 1.06);
  out.push(P(placed(bar(-.61, .61, -.31, .31, -.065, .065), sign), '#9e5332', true));
  const paint = (tint, pts) => out.push(P(placed(shape(t => {
    const v = ([x, y]) => [x, y, .077, 0, 0];
    for (let i = 2; i < pts.length; i++) t(v(pts[0]), v(pts[i - 1]), v(pts[i]));
  }, { flat: true }), sign), tint));
  paint('#fff5cc', [[-.54, 0], [-.24, -.18], [.06, -.15], [.33, 0]]);
  paint('#63c6c3', [[-.54, 0], [.33, 0], [.05, .18], [-.25, .2]]);
  paint('#fff5cc', [[.26, 0], [.49, -.17], [.49, .17]]);
  out.push(P(placed(bar(-.34, -.26, .015, .095, .08, .09), sign), IRON));
  /* Open, each leaf stands along its fence, turned into the field a little more than a quarter: there it is in nobody's way, and one sees that somebody has opened it. */
  for (const s of [1, -1]) { const m = pose(s > 0 ? x0 + .16 : x1 - .16, 0, z0, open ? s * 1.78 : 0); for (const p of leaf(w, s)) out.push({ ...p, s: placed(p.s, m) }); }
  if (!open) out.push(P(bar(mid - .7, mid + .7, .98, 1.1, z0 + .06, z0 + .13), DARK, true), P(bar(mid - .09, mid + .09, .9, 1.18, z0 + .13, z0 + .17), IRON));   /* the bar that holds both leaves, and its iron */
  return [...RICKS.flatMap(r => rick(...r)), ...out.map(p => ({ ...p, rail: true }))];
}
