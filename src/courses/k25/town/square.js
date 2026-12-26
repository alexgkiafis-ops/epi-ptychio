/* A fair which stopped almost a day ago. Only the things the townsfolk have touched since then are out of line.
   The seat on the grey horse, the benches and telescope are the same points here and in index.js. */
import { circle } from '../../../engine/physics.js';
import { pose } from '../../../engine/shapes.js';
import { scope } from '../land/scope.js';
import { GOLD, RED, BLUE, INK, MILK, OAK, quad, paving } from './kit.js';
import { tree } from './road.js';
import { bend, HOUSES, BEDS } from './plan.js';

const TAU = Math.PI * 2, GREEN = '#266e60', SAND = '#efc887';
export const BENCHES = [[7, 14, 3.32, 0], [17.6, 14, -4.58, -.64], [-13, 8.5, 2.8, 1.57]];
export const GLASS = [18.8, 14, 3.86], FAIR = [-13, 14, -10], HORSE = [-13, 14.19, -7.13], PLANK = [0, 37.19, -15.25];

function fair(t) {
  t.round(0, 0, 0, [[0, 4], [.19, 4.14]], 16, RED, true);
  t.round(0, .185, 0, [[0, 4], [.012, 3.89]], 16, SAND);
  t.round(0, .19, 0, [[0, 1.6], [.42, 1.31], [3.47, 1.31], [3.92, 1.68]], 10, GREEN);
  const p = (i, r, h) => [Math.sin(i * TAU / 16) * r, h, Math.cos(i * TAU / 16) * r];
  for (let i = 0; i < 16; i++) {
    t.put(quad(p(i, 4.5, 4.29), p(i + 1, 4.5, 4.29), p(i + 1, .32, 6.26), p(i, .32, 6.26)), i % 2 ? MILK : RED);
    t.put(quad(p(i, 4.36, 4.2), p(i, .31, 5.96), p(i + 1, .31, 5.96), p(i + 1, 4.36, 4.2)), i % 2 ? SAND : '#914440');
    const f = t.turn(0, 0, 0, (i + .5) * TAU / 16, 60);
    f.rect(0, 3.63, 4.3, 1.67, .54, .18, i % 2 ? RED : BLUE);
    f.rect(0, 4.17, 4.37, 1.69, .14, .22, GOLD);
    f.pic('wheel', 0, 3.64, 4.405, .51, .51, GOLD);
    f.pic('arch', 0, .74, 1.34, .48, 2.6, GOLD, 42, 'pics');
  }
  t.round(0, 6.18, 0, [[0, .38], [.28, .36], [.64, .02]], 7, GOLD);
  t.rect(0, 6.55, 0, .085, 1, .085, OAK); t.pic('stripes', .59, 6.83, 0, 1.24, .69, '#fff', 75, 'sign');
  t.solid(0, 3.65, 0, 6.5, 1.09, 6.5, { veil: true });
  /* The legs and brass pole must stay with their horse as seen over the roofs.
     Leave off the ends of the legs and neck inside the body. */
  for (let i = 0; i < 6; i++) {
    const f = t.turn(0, 0, 0, TAU * i / 6, 47, 1.45).turn(0, 0, 2.87), h = 1.1 + (i % 3) * .18, c = [MILK, OAK, '#476682'][i % 3];
    f.rect(.24, .2, 0, .088, 4.6, .088, GOLD);
    f.rect(0, h - .37, 0, 1.19, .53, .49, c, 'plain', true);
    f.rect(-.09, h, 0, .58, .22, .58, i % 2 ? BLUE : RED);
    f.beam([.42, h, 0], [.75, h + .72, 0], .37, c, 'plain', 47, 'y');
    f.rect(.91, h + .47, 0, .59, .32, .33, c);
    f.rect(.78, h + .45, 0, .09, .38, .36, RED);
    f.rect(.66, h + .75, 0, .18, .24, .23, c);
    f.rect(.87, h + .64, 0, .071, .078, .36, INK);
    for (const j of [-1, 1]) for (const s of [-1, 1]) f.beam([.43 * s, h - .28, j * .16], [.73 * s, h - .79, j * .16], .14, c, 'plain', 47, 'y');
    f.beam([-.53, h, 0], [-.91, h - .54, 0], .18, '#7b3835');
    if (i) f.solid(0, .19, 0, 1.16, h, .55, { cam: 'foot' });
  }
}
function fountain(t) {
  for (const [r, h, color] of [[2.24, .24, BLUE], [2.08, .73, '#a58073'], [1.87, .78, MILK], [1.72, .79, '#3f7997']]) t.round(0, 0, 0, [[h - .14, r], [h, r]], 12, color);
  t.round(0, 0, 0, [[0, .86], [1.25, .6], [1.63, .34], [2.09, 1.19], [2.25, 1.19]], 8, '#d89f68', true);
  t.round(0, 2.25, 0, [[0, .21], [.51, .26], [.74, .06]], 7, GREEN);
  t.pic('cog', 0, 2.71, .02, 1.21, 1.21, GOLD, 54, 'sign');
  for (let i = 0; i < 6; i++) {
    const f = t.turn(0, 0, 0, TAU * i / 6);
    f.rect(0, 2.09, 1.17, .18, .14, .37, GREEN);
    f.rect(0, 1.91, 1.31, .18, .22, .15, GREEN);
  }
  t.round(0, .24, 0, [[0, 2.01], [.42, 2.07]], 12, SAND);
}

function arches(t) {
  for (const [x, y, z] of [[12.9, 3, 19.3], [-24.9, 3, 19.3], [36.9, 8.5, 5.9], [-36.9, 3, 19.3], [-48.9, 8.5, 5.9], [24.9, 8.5, 5.9]]) {
    const f = t.turn(x, y, z + bend(x) - .92, 0, 60);
    f.rect(0, 3.61, 0, 1.8, 1.89, 1.16, SAND, 'wall', true);
    f.solid(0, 3.61, 0, 1.86, 1.89, 1.16);
    for (const s of [-1, 1]) f.beam([s * .97, 2.94, .46], [s * .28, 3.79, .46], .27, '#92573d');
    f.pic('peep', 0, 4, .61, .8, .8, '#fff', 48, 'pics');
  }
  /* A cross passage under the high end of each main stair. */
  for (const [y, z] of [[3, 19.3], [8.5, 5.9]]) for (const s of [-1, 1]) {
    const f = t.turn(1.63 * s, y, z - 7, Math.PI / 2 * s, 40);
    for (const j of [-1, 1]) {
      f.rect(1.63 * j, 0, 0, .37, 3.12, .37, '#cc9b73', 'stone');
      f.solid(1.63 * j, 0, 0, .37, 3.12, .37);
      f.beam([1.66 * j, 2.59, 0], [.77 * j, 3.36, 0], .34, SAND);
    }
    f.rect(0, 3.25, 0, 2.06, .28, .36, SAND);
  }
}
export function square(t, T, solids, lights) {
  fair(t.turn(...FAIR));
  solids.push(circle(-13, -10, 4.06, 14, 14.19), circle(-13, -10, 1.39, 14, 17.87));
  fountain(t.turn(-18.5, 8.5, 2.03, 0, 60));
  solids.push(circle(-18.5, 2.03, 2.06, 8.5, 9.3), circle(-18.5, 2.03, .86, 8.5, 11.6));
  for (const [i, pt] of BENCHES.entries()) {
    const a = t.turn(...pt, 56), l = i ? 2.4 : 4.6;
    a.parts(T.bench(l)); a.solid(0, 0, 0, l, .47, .52, { cam: 'foot' });
  }
  /* A black rim on each little collar would hide the brass at street level. */
  const metal = (s, tint) => ({ s, tint }), brass = s => metal(s, GOLD);
  const g = t.turn(...GLASS, 1.96, 38);
  g.parts(scope(metal, brass, t.uv.white, 6), 38, 1.2); g.solid(0, 0, 0, .54, 1.38, .54, { cam: 'foot' });
  arches(t);
  for (const s of [-1, 1]) {
    const f = t.turn(2.55 * s, 8.5, 14.37);
    f.rect(0, -.2, 0, 1.5, .2, 1.68, '#d4a675', 'plank'); f.solid(0, -.2, 0, 1.53, .2, 1.68);
    for (const z of [-.65, .65]) f.beam([.78 * s, -1.32, z], [-.72 * s, -.17, z], .16, OAK);
  }
  /* The hour marks are set in the pavement too. Twelve rays point out of the roundel to the lanes. */
  const sun = t.turn(-1.32, 14.025, -9.83), at = (i, r) => [Math.sin(i * TAU / 24) * r, 0, Math.cos(i * TAU / 24) * r];
  for (let i = 0; i < 24; i++) {
    sun.put(quad(at(i, 4), at(i + 1, 4), at(i + 1, 3.73), at(i, 3.73)), i % 2 ? RED : BLUE);
    if (!(i % 2)) sun.put(quad(at(i, 3.53), at(i + 1, 1.49), at(i, .75), at(i - 1, 1.49)), i % 4 ? '#b76541' : BLUE);
  }
  sun.round(0, 0, 0, [[-.04, .72], [.01, .72]], 12, GOLD);
  /* Two courses of coloured flagstone follow the top of the hill. They stop at the main flight. */
  for (const s of [-1, 1]) {
    const wing = t.turn(0, 14, -3.1);
    for (const [a, b] of [[2.08, 12], [12, 24], [24, 36], [36, 48], [48, 60]]) {
      const near = s > 0 ? a : -b, far = s > 0 ? b : -a;
      const at = (x, v) => [x, .021, bend(x) - v];
      for (const [v, w, c] of [[.28, .53, '#bb653f'], [.6, .69, BLUE]]) {
        wing.put(quad(at(near, v), at(far, v), at(far, w), at(near, w)), c);
      }
    }
  }
  for (const [x, z, h] of [[-18.7, -7, 7.7], [19, -12, 6], [14.5, -34, 8], [-15.6, -33, 6.7]]) {
    const y = z < -30 ? 15.3 : 14;
    tree(t, T, solids, x, y, z, h, true);
    t.round(x, y, z, [[0, 1.38], [.42, 1.43], [.49, 1.36]], 8, SAND, true, 55);
    solids.push(circle(x, z, 1.39, y, y + .48, { cam: 'foot' }));
  }
  for (const [x, z, y, yaw] of [[28, 17.87, 3, .32], [-31, 3.24, 8.5, -.31], [16.9, -21, 14, -1.57], [-24.3, -33, 15.3, 0]]) {
    const stall = t.turn(x, y, z, yaw, 47);
    stall.rect(0, 0, 0, 2.63, .85, 1.07, '#cb8236', 'plank', true);
    stall.solid(0, 0, 0, 2.63, .88, 1.07);
    for (const u of [-1.17, 1.17]) stall.rect(u, .8, -.38, .12, 2.15, .12, INK);
    stall.put(quad([-1.53, 2.34, .94], [1.53, 2.34, .94], [1.53, 2.96, -.6], [-1.53, 2.96, -.6], t.uv.stripes), '#fff', 'sign');
    stall.solid(0, 2.35, .15, 3.04, .4, 1.45, { veil: true });
    for (let i = -1; i <= 1; i++) {
      const col = [GREEN, RED, BLUE][i + 1];
      stall.rect(.83 * i, .85, 0, .68, .84, .51, col, 'plank');
      stall.pic('clock', i * .83, 1.02, .27, .61, .61, MILK);
      stall.rect(.83 * i, 1.66, 0, .79, .12, .59, GOLD);
    }
  }
  const cart = t.turn(-21, 3, 20.25, -.22, 38);
  cart.parts(T.cart('hay')); cart.solid(0, 0, 0, 2.6, 2.06, 1.56);
  for (const [x, y, z] of [[-3.7, 3, 20.3], [10.98, 3, 20.36], [-22.4, 8.5, 5.1], [4.19, 8.5, 6.74], [20.39, 14, -19.8], [-21.9, 14, -19]]) {
    const a = t.turn(x, y, z);
    a.parts(T.barrel(), 28); a.solid(0, 0, 0, .72, .89, .72, { cam: 'foot' });
  }
  /* The windbreak around the north walk. The tree trunks stand in beds of sage.
     Leave a clear path between the beds and another along the wall for a running landing. */
  for (const [i, [x, y, z, along]] of BEDS.entries()) {
    const f = t.turn(x, y, z, along ? Math.PI / 2 : 0, 48);
    f.rect(0, -.024, 0, 9.64, .21, 2.74, '#bf8865', 'stone', false, 62, 'y');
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
    for (const s of [-1, 1]) t.rect(x + s * w / 2, y, z, .094, h + .06, .1, OAK, 'plain', false, 58, 'y', 3, h);
    t.pic('wash', x, y + h - 1.64, z, w, 1.64, '#fff', 58, 'cut');
    t.beam([x - w / 2, y + h, z], [x + w / 2, y + h, z], .04, INK, 'plain', 50);
  }
  /* The dark iron carries its own silhouette. Keep post, cage and roof with the light. */
  const lamp = T.lantern().map(p => p.line ? { ...p, tint: '#24453c', line: false } : p);
  for (const [x, y, z] of [[-4.1, 3, 24.12], [16.2, 3, 23.45], [-28.48, 3, 19.73], [35, 3, 17.68], [-11.6, 8.5, 10.1], [15.36, 8.5, 9.3], [-19.4, 14, -12], [6.36, 14, -8.07], [21, 14, -8], [-23, 15.3, -32], [26, 15.3, -31]]) {
    t.turn(x, y, z).parts(lamp, 56, 1.2); solids.push(circle(x, z, .13, y, y + 3.28)); lights.push([x, y + 2.74, z, .61]);
  }
  for (const h of HOUSES) if (h.back && !h.stair && h.i % 2) {
    const f = t.street(h);
    f.put(quad([-3, h.top + .032, -1], [0, h.top + .032, -1], [0, h.top + .032, -3.4], [-3, h.top + .032, -3.4], f.uv.rug), '#fff', 'ink', false, 39);
    f.turn(-2.2, h.top, -4, 0, 33).parts(T.bench(1.7));
    f.pic('bloom', 1.34, h.top - .62, .16, 2.8, 1.16, '#fff', 44, 'cut');
  }
}
