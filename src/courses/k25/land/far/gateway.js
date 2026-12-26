/* Where the road from the bridge enters the plain: a fence on both sides, a gate of the same rails, three ricks. The village and the plain both build it from here, each with
   its own materials, so nothing changes when one takes over from the other in the middle of the bridge (docs/engine.md, «Περάσματα»). In the metres of the country.

     onward()          is the plain in the game? This is the one switch: its line in src/game/places.js. As long as it is not there the gate is shut and nobody passes
     ROAD              { x0, x1: the fence on both sides, z0: where the gate is, z1: the edge of the canal }
     gateway(open)     → [{ s, m: 'plain' | 'straw', tint, line, rail }], the ground at y 0. straw: a picture of straw, 0 to 1 both ways. rail: fence and gate, a hand thick: from far away nobody sees them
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
  return [...[.28, .58, .88, 1.18, 1.48].map(y => P(bar(...x(.1, w - .1), y, y + .11, -.04, .04), WOOD)), ...[[0, .1], [w - .1, w]].map(([a, b]) => P(bar(...x(a, b), .2, 1.66, -.055, .055), DARK)),
    P(shape(tri => { const f = (a, b, c) => { tri(a, b, c); tri(b, a, c); }; f(q[0], q[1], q[2]); f(q[0], q[2], q[3]); }, { flat: true }), DARK)];
}
/** A rick as one builds it: sheaves that stand round a pole, bound once, over them a cap of thatch in two courses, and round the foot the straw that fell off. It is closed on all sides, below the eaves as well: one
    walks round it. It was sheets that stood side by side, made for whoever looks over from the village, and from near the wheat showed between them. One sheaf is one picture of straw, 0 to 1 both ways. */
function rick(x, z, r) {
  const n = 11, H = r * 1.05, out = [], k = (i, j) => { const v = Math.sin((i + n) % n * 12.9 + j * 78.2 + x) * 43758.5; return v - Math.floor(v); };
  const at = (i, d, y, u, v) => { const a = i / n * TAU; return [Math.sin(a) * d * r, y, Math.cos(a) * d * r, u, v]; }, S = (tint, line, emit) => out.push({ s: shape(emit, { flat: true }), m: 'straw', tint, line });
  /** From ring to ring: each { edge(i), mid(i) } → [d, y, v], where two sheaves meet and in the middle of one. */
  const round = (t, ...rings) => { for (let q = 1; q < rings.length; q++) for (let i = 0; i < n; i++) {
    const [low, up] = [rings[q - 1], rings[q]], p = (g, h, u) => { const [d, y, v] = h ? g.mid(i) : g.edge(i + u); return at(i + (h ? .5 : u), d, y, h ? .5 : u, v); };
    for (const [a, b] of [[0, null], [null, 1]]) { const f = (g, u) => p(g, u === null, u); t(f(low, a), f(low, b), f(up, b)); t(f(low, a), f(up, b), f(up, a)); }
  } };
  const same = (d, y, v) => ({ edge: () => [d, y, v], mid: () => [d, y, v] }), sheaf = (d, y, v, out) => ({ edge: () => [d * .95, y, v], mid: i => [d * out + k(i, 1) * .07, y, v] });
  S('#ffffff', true, t => round(t, sheaf(1.02, 0, 0, 1.03), sheaf(.88, H * .62, .6, 1), sheaf(.95, H * .92, 1, 1.02)));
  const eave = { edge: i => [1.12, H * (.8 + k(i, 2) * .05), .72], mid: i => [1.2, H * (.66 + k(i, 3) * .1), .64] };
  S('#8f7350', false, t => round(t, same(.8, H * .9, .7), eave));
  S('#f0dcb4', true, t => round(t, eave, same(.6, H + r * .4, 1)));
  /* the upper course: its underside is a thing of its own and has no line, or a black dash would show wherever its edge stands off the lower one */
  const step = { edge: i => [.7, H + r * (.33 + k(i, 4) * .04), .7], mid: i => [.76, H + r * (.22 + k(i, 5) * .06), .64] };
  S('#8f7350', false, t => round(t, same(.56, H + r * .36, .7), step));
  S('#fff3d2', true, t => round(t, step, same(.04, H + r * .88, 1)));
  S('#ead7ae', false, t => round(t, { edge: i => [1.16 + k(i, 6) * .1, .012, .02], mid: i => [1.26 + k(i, 7) * .3, .012, .02] }, sheaf(.96, .16, .3, 1.03)));
  out.push(P(bar(-.05, .05, H + r * .8, H + r * 1.15, -.05, .05), '#7a5644'));
  const m = pose(x, 0, z); return out.map(p => ({ ...p, s: placed(p.s, m) }));
}
export function gateway(open) {
  const { x0, x1, z0, z1 } = ROAD, mid = (x0 + x1) / 2, w = (x1 - x0) / 2 - .14, out = [];
  /* The last piece turns in and ends at the tower of the bridge. It ended beside it with a post, and of that whoever came over the bridge saw nothing but a lone log on either side (the user). */
  const turn = z1 - 2.7, end = z1 + .1, into = .55, long = Math.hypot(into, end - turn);
  for (const x of [x0, x1]) {
    const s = x === x0 ? 1 : -1;
    for (let z = turn; z > z0 + .11; z -= 2.3) if (s < 0 || z < -61.3 || z > -59) out.push(P(placed(bar(-.07, .07, 0, 1.15, -.07, .07), pose(x, 0, z)), DARK));
    for (const y of [.55, .98]) {
      for (const [a, b] of s < 0 ? [[z0, turn]] : [[z0, -61], [-59.4, turn]]) out.push(P(bar(x - .035, x + .035, y, y + .1, a, b), WOOD));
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
  paint('#fff5cc', [[.33, 0], [.49, -.17], [.49, .17]]);
  out.push(P(placed(bar(-.34, -.26, .015, .095, .08, .09), sign), IRON));
  /* Open, each leaf stands along its fence, turned into the field a little more than a quarter: there it is in nobody's way, and one sees that somebody has opened it. */
  for (const s of [1, -1]) { const m = pose(s > 0 ? x0 + .105 : x1 - .105, 0, z0, open ? s * 1.78 : 0); for (const p of leaf(w, s)) out.push({ ...p, s: placed(p.s, m) }); }
  if (!open) out.push(P(bar(mid - .7, mid + .7, .98, 1.1, z0 + .06, z0 + .13), DARK, true), P(bar(mid - .09, mid + .09, .9, 1.18, z0 + .13, z0 + .17), IRON));   /* the bar that holds both leaves, and its iron */
  return [...RICKS.flatMap(r => rick(...r)), ...out.map(p => ({ ...p, rail: true }))];
}
