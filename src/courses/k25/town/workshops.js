/* Five open shops, and the jobs on their benches. Things on a wall are painted from the street side.
   The four metres behind the bells stay clear on one side so that you can go in.
   In the colours of the plain: its wood, its brick, its green and its brass, and whatever is a thing of its own has the black line.
   What stands inside a shop is told to `inside(house)` and not to the town: one sees it only through the mouth of the shop, and whoever stands on the square over its roof
   paid for five rooms of shelves that he could not see (room.js shows each when the lens can look into it). */
import { pose, shape } from '../../../engine/shapes.js';
import { part, tones } from '../../../world/kit.js';
import { C } from '../plain/look.js';
import { CLOSE, GOLD, GREEN, RED, BLUE, INK, MILK, OAK, PALE, face, quad } from './kit.js';
import { HOUSES } from './plan.js';

const COPPER = C.rust, BOARD = C.plank, CASE = tones(C.wood, .82)[0];
export const SHADE = { x: 7.65, y: 5.86, z: 20.48, w: 4.65, d: 2.45 };
export const PILE = { x: 12.36, y: 14, z: -12.46 };
const MASTER = { x: 11.6, y: 14, z: -13.1 };
function workbench(t, x, z, width) {
  t.rect(x, .78, z, width, .13, .78, BOARD, 'plank', CLOSE);
  t.solid(x, 0, z, width, .91, .78, { cam: 'foot' });
  for (const s of [-1, 1]) t.rect(x + s * (width / 2 - .16), 0, z, .18, .8, .64, OAK, 'plank', false, 32, 'yY');
}
function weights(t, x, y, z) {
  /* Both racks hang off the plaster, even where the chains need extra clearance. */
  t.rect(x, y + 2.24, (z + .1) / 2, 1.52, .14, z + .14, INK);
  for (const [i, h] of [.84, .12, .43].entries()) {
    const u = x + (i - 1) * .52;
    t.pic('chain', u, y + h + .42, z + .08, .11, 1.86 - h, '#fff', 32, 'sign');
    t.round(u, y + h, z + .08, [[0, .04], [.12, .14], [.39, .14], [.5, .04]], 6, i ? GOLD : COPPER, CLOSE, 28);
  }
}
export function weather(t, x, y, z) {
  t.rect(x, y, z, 1.26, .9, .56, C.plank, 'plank', CLOSE);
  for (const s of [-1, 1]) {
    const u = x + .284 * s, v = z + (s === 1 ? .18 : .35);
    t.beam([x, y + 1.23, z + s * .004], [x + s * .85, y + .81, z + s * .004], .28, GREEN, 'plain', 0, CLOSE);   /* a hair apart: where the two meet they are not in one plane */
    t.put(face(u, y + .05, z + .29, .45, .68), INK);
    t.round(u, y + .04, v + .1, [[0, .13], [.29, .08]], 6, s === 1 ? BLUE : RED);
    t.round(u, y + .33, v + .1, [[0, .11], [.14, .12], [.19, .05]], 5, MILK);
    t.rect(u, y + .38, v + .22, .074, .063, .1, GOLD);
  }
  t.rect(x, y, z + .2, 1.44, .09, 1.04, OAK, 'plain', false, 0, 'y');
}
/** An awning: cloth in red and cream between four corners (the two low ones first), seen from below as well, with a hem that hangs `hem` down from its low edge, and its black line. */
export function awning(t, a, b, c, d, hem = 0) {
  const uv = t.uv.stripes, down = ([x, y, z], by = .05) => [x, y - by, z];
  t.put(quad(a, b, c, d, part(uv, 0, 0, 1, .74)), '#fff', 'sign');
  if (hem) t.put(quad(down(a, hem), down(b, hem), b, a, part(uv, 0, .74, 1, 1)), '#fff', 'sign');
  const [e, f, g, h] = [a, b, c, d].map(p => down(p)), P = p => [...p, 0, 0];
  t.put(shape(tri => { for (const [p, q, r, v] of [[a, b, c, d], [f, e, h, g], [e, f, b, a], [f, g, c, b], [g, h, d, c], [h, e, a, d]]) { tri(P(p), P(q), P(r)); tri(P(p), P(r), P(v)); } }, { flat: true }), '#fff', 'none', 22);
}
function bakery(t, q, lights) {
  /* A black mouth in a brick vault, the fire still bright inside. */
  q.rect(0, 0, -3.32, 3.46, 2.28, 1.35, C.brick, 'brick', CLOSE);
  q.rect(0, 2.28, -3.36, 1.64, .93, 1.2, tones(C.brick, .9)[0], 'brick', CLOSE);
  q.solid(0, 0, -3.32, 3.46, 3.2, 1.35);
  q.rect(0, .83, -2.57, 2.85, .14, .52, PALE, 'stone', CLOSE);
  q.put(face(0, .97, -2.595, 2.06, 1.2), INK);
  for (let i = 0; i < 9; i++) {
    const a = i * Math.PI / 8;
    q.move(pose(Math.cos(a) * 1.04, 1 + Math.sin(a) * 1.02, -2.55, 0, 1, 0, a)).rect(0, -.19, 0, .31, .38, i % 2 ? .23 : .2, i % 2 ? PALE : C.stone, 'plain');
    const x = (i - 4) * .19, y = 1.33 + .33 * Math.sin(i * 2.4) ** 2;
    q.round(x, .98, -2.5, [[0, .17], [y - .98, .005]], 4, '#ff631f');
    q.round(x, .99, -2.42, [[0, .14], [(y - .98) * .8, .005]], 4, '#fff48a');
  }
  lights.push([...t.xyz(0, 1.3, -2), 1.1]);
  t.round(1.43, 0, .54, [[0, .36], [.61, .49], [.75, .44]], 8, C.wood, CLOSE);
  for (let i = 0; i < 5; i++) t.round(1.43 + Math.cos(i * 1.4) * .25, .75, .54 + Math.sin(i * 1.4) * .24, [[0, .17], [.11, .13]], 5, i % 2 ? '#522521' : '#2d1f24');
  awning(t, [-2.33, 2.8, 2.45], [2.33, 2.8, 2.45], [2.33, 3.26, .02], [-2.33, 3.26, .02], .32);
  for (const s of [-1, 1]) t.beam([s * 2.25, 1.89, 0], [s * 2.25, 2.77, 2.44], .086, OAK, 'plain', 0, CLOSE);
  t.solid(0, 2.73, 1.2, SHADE.w, .13, SHADE.d, { tag: 'awning', surface: 'wood' });
  t.rect(-2.87, 1.46, .22, .77, 1.05, .43, OAK, 'plank', CLOSE);
  t.pic('watch', -2.87, 1.6, .45, .68, .68, MILK);
  for (const s of [-1, 1]) t.beam([-2.87, 2.76, .2 + s * .004], [-2.87 + s * .54, 2.46, .2 + s * .004], .16, GREEN, 'plain', 0, CLOSE);
  t.pic('chain', -2.78, .41, .32, .11, 1.12, '#fff', 32, 'sign');
  t.round(-2.78, .31, .32, [[0, .056], [.1, .1], [.21, .03]], 5, GOLD);
}
export function workshops(root, lights, inside = () => root) {
  for (const h of HOUSES.filter(h => h.shop)) {
    const t = root.turn(h.x, h.y, h.z, 0, 36), q = inside(h).turn(h.x, h.y, h.z, 0, 36), kind = h.shop;
    /* The hinges of the signs pass straight through the beams. */
    if (kind !== 'oven') {
      t.rect(-1.91, 3.48, .82, .13, .15, 1.74, C.iron, 'plain', CLOSE);
      t.rect(-1.91, 3.19, 1.37, .1, .3, .11, C.iron);
      t.turn(-1.91, 0, 1.24, -.84).pic('cog', 0, 2.07, 0, 1.25, 1.25, GOLD, 60, 'sign', false);
    }
    t.rect(1.54, 2.57, .15, .12, .62, .2, C.iron);
    t.round(1.54, 2.29, .31, [[0, .23], [.09, .18], [.32, .094]], 7, GOLD, CLOSE);
    t.round(1.54, 2.2, .31, [[0, .07], [.1, .09]], 5, INK);
    t.pic('clock', 0, 3.56, .022, 1.54, 1.54, MILK, 84, 'ink', false);
    for (const s of [-1, 1]) t.pic('shutter', 1.33 * s, 3.69, .034, .42, 1.22, '#fff', 60, 'sheet');
    if (kind === 'oven') { bakery(t, q, lights); workbench(q, .93, -.28, 1.43); continue; }
    workbench(q, .64, -.6, 1.92);
    for (const y of [.91, 1.97]) {
      q.rect(0, y - .12, -3.72, 3.37, .12, .48, BOARD, 'plank');
      for (let i = 0; i < 4; i++) {
        const x = -1.17 + i * .78;
        if (kind === 'music') {
          q.rect(x, y, -3.76, .63, .34, .41, [C.wood, RED, C.plank, CASE][i], 'plank');
          q.rect(x, y + .32, -3.76, .68, .08, .46, GOLD);
          q.pic('wheel', x, y + .04, -3.53, .28, .28, GOLD);
        } else {
          q.rect(x, y, -3.78, .62, .82, .37, CASE, 'plank');
          q.pic(kind === 'gear' ? 'cog' : 'watch', x, y + .12, -3.58, .62, .62, i % 2 ? GOLD : MILK);
        }
      }
    }
    if (kind === 'weather') weather(q, .6, .91, -.55);
    if (kind === 'gear') {
      q.pic('cog', .79, .92, -.52, .8, .8, GOLD, 46, 'sign');
      for (const [x, y, r] of [[-2.85, 2.6, 1.35], [-3.6, 1.13, .85], [2.9, 3.6, 1.25], [3.58, 2.14, .93]]) t.pic(r > 1 ? 'big' : 'wheel', x, y - r, r > 1 ? .027 : .014, 2 * r, 2 * r, x > 0 ? GOLD : COPPER, 70);
    }
    if (kind === 'weights') { weights(t, 3.08, .17, .19); weights(t, -3.13, .69, .24); }
    if (kind === 'music') for (const s of [-1, 1]) {
      q.rect(.64 + s * .43, .91, -.57, .56, .33, .47, s > 0 ? C.plank : RED, 'plank');
      q.rect(.64 + s * .43, 1.23, -.57, .6, .07, .5, GOLD);
    }
  }
  const m = root.turn(MASTER.x, MASTER.y, MASTER.z, 0, 42);
  workbench(m, 0, .59, 2.8);
  for (const x of [-1.04, 1.04]) m.rect(x, 0, .1, .095, 2.86, .11, GREEN, 'plain', CLOSE);
  m.rect(0, 2.77, .1, 2.47, .12, .15, GOLD);
  m.pic('time', 0, 2.01, .16, 1.52, .77, '#fff', 60, 'sign', false);
  for (const x of [-1.12, -.77]) m.round(x, .91, .69, [[0, .13], [.24, .16]], 7, x > -1 ? BLUE : RED);
  m.rect(-.18, .91, .6, .76, .05, .47, MILK);
  /* The slight turns leave the red and brass rims of all five visible. */
  for (let i = 0; i < 5; i++) {
    const q = m.turn(PILE.x - MASTER.x, .91 + .076 * i, PILE.z - MASTER.z, [.08, -.12, .02, -.04, .13][i]);
    q.rect(0, 0, 0, .84, .076, .46, i % 2 ? INK : RED, 'plain', false, 24, 'yY');
    q.put(quad([-.42, .076, .23], [.42, .076, .23], [.42, .076, -.23], [-.42, .076, -.23], m.skin('time')), '#fff', 'ink', false, 28, false);
  }
}
