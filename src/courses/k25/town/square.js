/* A fair which stopped almost a day ago. Only the things the townsfolk have touched since then are out of line.
   The benches and telescope are the same points here and in index.js. */
import { circle } from '../../../engine/physics.js';
import { pose, shape } from '../../../engine/shapes.js';
import { tones } from '../../../world/kit.js';
import { scope } from '../land/scope.js';
import { C } from '../plain/look.js';
import { CLOSE, GOLD, GREEN, RED, INK, MILK, OAK, PALE, STONE, WALL, disc, face, quad, paving } from './kit.js';
import { awning } from './workshops.js';
import { CRATE, DECK, EDGE, FAIR } from './carousel.js';
import { tree } from './road.js';
import { bend, HOUSES, BEDS, here } from './plan.js';

const TAU = Math.PI * 2, EARTH = '#e6cfa6';
export const BENCHES = [[7, 14, 3.32, 0], [17.6, 14, -4.58, -.64], [-13, 8.5, 2.8, 1.57]];
/* The little seats beside the rugs on the upper streets have the same use as those on the square. */
export const ROOFS = HOUSES.filter(h => h.back && !h.stair && h.i % 2).map(h => {
  const [x, z] = here(h, -2.2, -3.48); return [x, h.top, z, 0];
});
/* The plank that the apprentice has run out over the square: x, top, z of its middle, wide, thick, deep. Whoever sits on it sits as on the pier of the plain, a hand's breadth from its edge, or his shins
   go through the wood («when sitting there my legs are going through the floor», the user, 27/12/2026: it was half a metre). test/seats.test.js looks at every seat there is. */
export const RUNOUT = [0, 37, -15.92, 3.4, .19, 2.26];
export const GLASS = [18.8, 14, 3.86], PLANK = [RUNOUT[0], RUNOUT[1] + RUNOUT[4], RUNOUT[2] + RUNOUT[5] / 2 - .17];

/* What stands still of the carousel. All that goes round is in fair.js. */
function fair(t) {
  t.round(0, 0, 0, [[0, 4], [DECK, 4.14]], 16, RED, true);
  t.put(disc(0, DECK + .007, 0, 3.89, 16), C.plank, 'plank', false, 0, true, false);   /* its floor of boards */
  t.round(0, .19, 0, [[0, 1.6], [.42, 1.31], [3.47, 1.31], [3.92, 1.68]], 10, GREEN);
  for (let i = 0; i < 16; i++) t.turn(0, 0, 0, (i + .5) * TAU / 16, 60).pic('mirror', 0, .74, 1.34, .5, 2.6, '#fff', 42, 'ink');
  t.round(0, 6.18, 0, [[0, .38], [.28, .36], [.64, .02]], 7, GOLD);
  t.rect(0, 6.55, 0, .085, 1, .085, OAK); t.pic('stripes', .59, 6.83, 0, 1.24, .69, '#fff', 75, 'sign');
  t.solid(0, 3.65, 0, 6.5, 1.09, 6.5, { veil: true });
  /* The keeper gets his breath back on it. */
  const { a, r, high, wide } = CRATE, f = t.turn(Math.sin(a) * r, 0, Math.cos(a) * r, a + .12, 60);
  f.rect(0, .015, 0, wide - .06, high - .05, wide - .06, C.plank, 'plank', true);
  for (const s of [-1, 1]) { f.rect(s * (wide / 2 - .05), 0, 0, .1, high - .02, wide, OAK, 'plank'); f.rect(0, high - .045, s * wide * .26, wide + .024, .045, .19, tones(C.plank, 1.12)[0], 'plank'); }
  f.solid(0, 0, 0, wide, high, wide, { cam: 'foot' });
}
/* A basin of cut stone with a rim of pale stone, the water of the canal in it, and a stem of stone that carries six spouts of brass and a wheel. */
function fountain(t) {
  t.round(0, 0, 0, [[.1, 2.24], [.24, 2.24]], 12, STONE, false, 0, 'stone');
  t.round(0, .24, 0, [[0, 2.01], [.42, 2.07]], 12, '#f3e6d4', false, 0, 'stone');
  t.round(0, 0, 0, [[.59, 2.08], [.73, 2.08]], 12, PALE, CLOSE, 0, 'stone');
  t.round(0, 0, 0, [[.64, 1.87], [.78, 1.87]], 12, PALE, false, 0, 'stone');
  t.put(disc(0, .79, 0, 1.72, 12), '#8fb4b6', 'water', false, 0, true, false);
  t.round(0, 0, 0, [[0, .86], [1.25, .6], [1.63, .34], [2.09, 1.19], [2.25, 1.19]], 8, PALE, true, 0, 'stone');
  t.round(0, 2.25, 0, [[0, .21], [.51, .26], [.74, .06]], 7, GOLD);
  t.pic('cog', 0, 2.71, .02, 1.21, 1.21, GOLD, 54, 'sign');
  for (let i = 0; i < 6; i++) {
    const f = t.turn(0, 0, 0, TAU * i / 6);
    f.rect(0, 2.09, 1.17, .18, .14, .37, GOLD);
    f.rect(0, 1.91, 1.31, .18, .22, .15, GOLD);
  }
}

function arches(t) {
  for (const [x, y, z] of [[12.9, 3, 19.3], [-24.9, 3, 19.3], [36.9, 8.5, 5.9], [-36.9, 3, 19.3], [-48.9, 8.5, 5.9], [24.9, 8.5, 5.9]]) {
    const f = t.turn(x, y, z + bend(x) - .92, 0, 60);
    f.rect(0, 3.61, 0, 1.8, 1.89, 1.16, PALE, 'stone', true);   /* of the pale stone of the low walls on the roofs: one steps over it from one roof to the next */
    f.solid(0, 3.61, 0, 1.86, 1.89, 1.16);
    for (const s of [-1, 1]) f.beam([s * .97, 2.94, .46], [s * .28, 3.79, .46], .27, OAK, 'plain', 0, CLOSE);
    f.pic('peep', 0, 4, .61, .8, .8, '#fff', 48, 'ink');
  }
  /* A cross passage under the high end of each main stair. */
  for (const [y, z] of [[3, 19.3], [8.5, 5.9]]) for (const s of [-1, 1]) {
    const f = t.turn(1.63 * s, y, z - 7, Math.PI / 2 * s, 40);
    for (const j of [-1, 1]) {
      f.rect(1.63 * j, 0, 0, .37, 3.12, .37, STONE, 'stone', CLOSE);
      f.solid(1.63 * j, 0, 0, .37, 3.12, .37);
      f.beam([1.66 * j, 2.59, 0], [.77 * j, 3.36, 0], .34, OAK, 'plain', 0, CLOSE);
    }
    f.rect(0, 3.25, 0, 2.06, .28, .36, OAK, 'plain', CLOSE);
  }
}
export function square(t, T, solids, lights) {
  fair(t.turn(...FAIR));
  solids.push(circle(-13, -10, EDGE, 14, 14 + DECK), circle(-13, -10, 1.39, 14, 17.87));
  fountain(t.turn(-18.5, 8.5, 2.03, 0, 60));
  solids.push(circle(-18.5, 2.03, 2.06, 8.5, 9.3), circle(-18.5, 2.03, .86, 8.5, 11.6));
  solids.push(circle(-18.5, 2.03, 1.19, 10.44, 10.75, { cam: false }));
  function bench(a, l) {
    a.parts(T.bench(l));
    a.solid(0, 0, 0, l, .47, .5, { cam: 'foot', bench: true });
    a.solid(0, .45, -.27, l, .55, .06, { cam: false, bench: true });
  }
  for (const [i, pt] of BENCHES.entries()) {
    const a = t.turn(...pt, 56), l = i ? 2.4 : 4.6;
    bench(a, l);
  }
  /* Its tube wears the brass of the plain's sheet, as the one on the hill of the village wears that of its own. */
  const metal = (s, tint, line = true) => ({ s, tint, line }), brass = (s, tint = '#ffffff', line = true) => ({ s, tint, line, m: 'sheet' });
  const g = t.turn(...GLASS, 1.96, 38);
  g.parts(scope(metal, brass, t.uv.farm.brass)); g.solid(0, 0, 0, .54, 1.38, .54, { cam: 'foot' });
  arches(t);
  for (const s of [-1, 1]) {
    const f = t.turn(2.55 * s, 8.5, 14.37);
    f.rect(0, -.2, 0, 1.5, .2, 1.68, C.plank, 'plank', CLOSE); f.solid(0, -.2, 0, 1.53, .2, 1.68);
    for (const z of [-.65, .65]) for (let j = 0; j < 4; j++) f.solid((.59 - .375 * j) * s, -1.32 + j * .2875, z, .375, .29, .16, { cam: false });
    for (const z of [-.65, .65]) f.beam([.78 * s, -1.32, z], [-.72 * s, -.17, z], .16, OAK, 'plain', 0, CLOSE);
  }
  /* A rose of the winds is set in the pavement, of brick and pale stone: four quarters of one picture (paint.js), its long points to the lanes. It was twenty-four fields of plain red and blue. */
  const sun = t.turn(-1.32, 14.025, -9.83), [u0, v0, u1, v1] = t.uv.rose;
  for (const [sx, sz] of [[1, -1], [-1, -1], [-1, 1], [1, 1]]) sun.put(shape(tri => {
    const O = [0, 0, 0, u0, v0], X = [4 * sx, 0, 0, u1, v0], Z = [0, 0, 4 * sz, u0, v1], D = [4 * sx, 0, 4 * sz, u1, v1];
    if (sx * sz < 0) { tri(O, X, D); tri(O, D, Z); } else { tri(O, Z, D); tri(O, D, X); }
  }, { flat: true }), '#fff', 'ink');
  /* A course of brick follows the top of the hill. It stops at the main flight. */
  for (const s of [-1, 1]) {
    const wing = t.turn(0, 14, -3.1);
    for (const [a, b] of [[2.08, 12], [12, 24], [24, 36], [36, 48], [48, 60]]) {
      const near = s > 0 ? a : -b, far = s > 0 ? b : -a;
      const at = (x, v) => [x, .021, bend(x) - v];
      wing.put(quad(at(near, .28), at(far, .28), at(far, .53), at(near, .53), [near / WALL, 0, far / WALL, .125]), C.brick, 'brick');
    }
  }
  for (const [x, z, h] of [[-18.7, -7, 7.7], [19, -12, 6], [14.5, -34, 8], [-15.6, -33, 6.7]]) {
    const y = z < -30 ? 15.3 : 14;
    tree(t, T, solids, x, y, z, h, true);
    t.round(x, y, z, [[0, 1.38], [.42, 1.43], [.49, 1.36]], 8, PALE, true, 55, 'stone');
    t.put(disc(x, y + .495, z, 1.2, 8, 3.2), EARTH, 'dust', false, 0, true, false);
    solids.push(circle(x, z, 1.39, y, y + .48, { cam: 'foot' }));
  }
  for (const [x, z, y, yaw] of [[28, 17.87, 3, .32], [-31, 3.24, 8.5, -.31], [16.9, -21, 14, -1.57], [-24.3, -33, 15.3, 0]]) {
    const stall = t.turn(x, y, z, yaw, 47);
    stall.rect(0, 0, 0, 2.63, .85, 1.07, '#c08a55', 'plank', true);
    stall.solid(0, 0, 0, 2.63, .88, 1.07);
    stall.solid(0, .85, 0, 2.45, .93, .59, { cam: false });
    for (const u of [-1.17, 1.17]) stall.solid(u, .8, -.38, .12, 2.15, .12, { cam: false });
    for (const u of [-1.17, 1.17]) stall.rect(u, .8, -.38, .12, 2.15, .12, GREEN, 'plain', CLOSE);
    awning(stall, [-1.53, 2.34, .94], [1.53, 2.34, .94], [1.53, 2.96, -.6], [-1.53, 2.96, -.6], .2);
    stall.solid(0, 2.35, .15, 3.04, .4, 1.45, { veil: true });
    for (let i = -1; i <= 1; i++) {
      const col = [OAK, C.plank, tones(OAK, .82)[0]][i + 1];   /* the cases of three clocks, of three woods */
      stall.rect(.83 * i, .85, 0, .68, .84, .51, col, 'plank');
      stall.pic('watch', i * .83, 1.02, .27, .61, .61, MILK);
      stall.rect(.83 * i, 1.66, 0, .79, .12, .59, GOLD);
    }
  }
  const cart = t.turn(-21, 3, 20.25, -.22, 38);
  for (const z of [-.5, .5]) for (let i = 0; i < 3; i++) cart.solid(1.59 + i * .58, .54 - .25 * i, z, .58, .18, .08, { cam: false });
  cart.parts(T.cart('hay')); cart.solid(0, 0, 0, 2.6, 1.6, 1.56); cart.solid(0, 1.6, 0, 1.22, .6, .76);
  for (const [x, y, z] of [[-3.7, 3, 20.3], [10.98, 3, 20.36], [-22.4, 8.5, 5.1], [4.19, 8.5, 6.74], [20.39, 14, -19.8], [-21.9, 14, -19]]) {
    const a = t.turn(x, y, z);
    a.parts(T.barrel(), 28); a.solid(0, 0, 0, .72, .89, .72, { cam: 'foot' });
  }
  /* The windbreak around the north walk. The tree trunks stand in beds of sage.
     Leave a clear path between the beds and another along the wall for a running landing. */
  for (const [i, [x, y, z, along]] of BEDS.entries()) {
    const f = t.turn(x, y, z, along ? Math.PI / 2 : 0, 48);
    f.rect(0, -.024, 0, 9.64, .21, 2.74, STONE, 'stone', false, 62, 'y');
    f.solid(0, 0, 0, 9.64, .18, 2.74, { cam: 'foot' });
    f.put(paving(-4.51, 4.51, -1.12, 1.12, .204), '#b5c775', 'grass');
    for (const u of [-3.34, .18, 3.08]) {
      const [a, h, b] = f.xyz(u, .18, 0);
      tree(t, T, solids, a, h, b, 7.6 + Math.sin(u + i * 2.2) * 1.7);
      f.turn(u + .56, .19, .41, i).parts(T.poppies(), 23);
    }
  }
  /* Each clothes line has a hook at either end. */
  for (const [x, y, z, w] of [[-18.4, 8.5, -1.65, 8.8], [31, 8.5, 9, 6.6], [-31, 8.5, 11, 6.1], [-7.3, 14, .41, 5.94], [18, 14, -10, 6.5], [-31.3, 14, -19, 3.8], [32, 15.3, -32, 7]]) {
    const h = x === -18.4 ? 2.2 : 3.48;
    for (const s of [-1, 1]) t.solid(x + s * w / 2, y, z, .094, h + .06, .1, { cam: false });
    for (const s of [-1, 1]) t.rect(x + s * w / 2, y, z, .094, h + .06, .1, OAK, 'plain', CLOSE, 58, 'y');
    /* The washing in the colours of the plain's linen, 3.2 m of it to a picture, every other one turned round. */
    const n = Math.max(1, Math.round(w / 3.2)), [a, b, c, d] = t.uv.linen;
    for (let k = 0; k < n; k++) t.put(face(x - w / 2 + (k + .5) * w / n, y + h - 1.6, z, w / n - .1, 1.6, k % 2 ? [c, b, a, d] : [a, b, c, d]), '#fff', 'sign');
    t.beam([x - w / 2, y + h, z], [x + w / 2, y + h, z], .04, INK, 'plain', 50);
  }
  /* The dark iron carries its own silhouette. Keep post, cage and roof with the light. */
  const lamp = T.lantern().map(p => p.line ? { ...p, tint: '#24453c', line: false } : p);
  for (const [x, y, z] of [[-9.9, 3, 24.3], [16.2, 3, 23.45], [-28.48, 3, 19.73], [35, 3, 17.68], [-11.6, 8.5, 10.1], [15.36, 8.5, 9.3], [-19.4, 14, -12], [6.36, 14, -8.07], [21, 14, -8], [-23, 15.3, -32], [26, 15.3, -31]]) {
    t.turn(x, y, z).parts(lamp, 56); solids.push(circle(x, z, .13, y, y + 3.28)); lights.push([x, y + 2.74, z, .61]);
  }
  for (const pt of ROOFS) bench(t.turn(...pt, 33), 1.7);
  for (const h of HOUSES) if (h.back && !h.stair && h.i % 2) {
    const f = t.street(h);
    f.put(quad([-3, h.top + .032, -1], [0, h.top + .032, -1], [0, h.top + .032, -3.4], [-3, h.top + .032, -3.4], f.uv.rug), '#fff', 'ink', false, 39);

    for (const u of [.9, 2.4]) { f.pic('box', u, h.top, -.2, 1.3, .65, '#fff', 44, 'sign'); f.solid(u, h.top, -.2, 1.3, .25, .12, { cam: false }); }
  }
}
