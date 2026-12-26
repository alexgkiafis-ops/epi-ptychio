/* The scythed field below town, the crofts either side of the road, and the still belt up to the top of
   the straw. Everything beyond the dry wall belongs to the country. Trees and things made of wood come from the farm. */
import { circle, poly } from '../../../engine/physics.js';
import { loft, pose } from '../../../engine/shapes.js';
import { wear } from '../../../world/kit.js';
import { ground } from './hill.js';
import { GOLD, RED, BLUE, INK, MILK, OAK, flight, paving, quad } from './kit.js';
import { HOUSES, WAYSIDE, POPLARS } from './plan.js';
import { weather } from './workshops.js';

function wall(t, x, z, end, deep, y, h = 1.3, trim = 0) {
  const d = Math.hypot(end - x, deep - z), f = t.turn((x + end) / 2, y, (z + deep) / 2, Math.atan2(z - deep, end - x));
  /* At a return the long wall owns the corner. Keep the walking solid full length. */
  const inset = Math.abs(trim);
  f.rect(trim / 2, -.09, 0, d - inset, h - .02, .43, '#d6ac81', 'stone', false, 0, 'y', 3, h + 1);
  f.rect(trim / 2, h - .11, 0, d - inset, .13, .52, '#fff0bd', 'wall', false, 65, 'y', 3, h + 1);
  f.solid(0, -.09, 0, d, h + .09, .44);
}
export function tree(t, T, solids, x, y, z, h, ripe = false) {
  const f = t.turn(x, y, z, x * 2.3);
  const items = ripe ? T.tree(h, h * .41, h > 7 ? '#77a059' : '#9fa435') : T.poplar(h / 11);
  for (const p of items) f.put(p.s, p.tint, p.m, false, 0);
  /* No foothold halfway up the poplar, in the hollow of its crown. */
  solids.push(circle(x, z, ripe ? .39 : .19, y, y + h * (ripe ? .5 : 1), { cam: 'foot' }));
  if (ripe) {
    solids.push(circle(x, z, h * .35, y + h * .41, y + h * .8, { veil: true }));
  }
}
function engine(t, T, solids, at) {
  /* Eight metres from end to end. The gangway at the back takes one to the belt, and the bales leave the near side free. */
  const m = t.turn(7, 1, 72);
  m.rect(0, 1.1, 0, 7.8, 2.1, 3.78, '#cd3b27', 'wall', true);
  m.solid(0, 0, 0, 7.8, 3.2, 3.78);
  m.rect(1.82, 3.2, .06, 3.9, 2.34, 3.3, RED, 'wall', true);
  m.solid(1.82, 3.2, .06, 3.9, 2.34, 3.3);
  m.rect(1.82, 5.54, 0, 4.12, .16, 3.8, INK);
  m.round(2.95, 5.68, -.99, [[0, .34], [.23, .23], [2, .23], [2.26, .42]], 6, INK);
  m.rect(1.91, 4.23, .08, 3.9, .18, 3.46, GOLD);
  for (let i = 0; i < 10; i++) m.rect(.51 + i * .29, 3.51, 1.72, .12, .54, .08, INK, 'plain', false, 55);
  for (const s of [-1, 1]) for (const x of [-2.46, 2.56]) {
    const f = m.turn(x, 1.17, s * 1.94, s > 0 ? 0 : Math.PI);
    f.move(pose(0, 0, 0, 0, 1, Math.PI / 2)).round(0, 0, 0, [[-.21, 1.17], [.21, 1.17]], 10, INK);
    f.pic('wheel', 0, -1.02, .24, 2.04, 2.04, GOLD, 70);
  }
  m.pic('cog', -1.33, 1.88, 1.93, 1.21, 1.21, MILK, 70);
  flight(m.turn(-1.32, 0, -7, Math.PI), 1.85, 5.26, 3.2, { wood: true, inset: .15 });
  const a = 4.4, b = -7.4, hi = 10.2, hill = x => 4.2 + (x - a) * 6 / (b - a);
  t.put(quad([a, 4.2, 70.88], [b, hi, 70.88], [b, hi, 73.12], [a, 4.2, 73.12], [0, 0, 5, 1]), '#858583', 'plank');
  for (const z of [70.94, 73.08]) {
    t.beam([a, 4.1, z], [b, hi - .1, z], .27, RED);
    t.beam([-1.9, 1, z], [-1.9, hill(-1.9), z], .23, INK);
    t.beam([-1.9, 4, z], [2, hill(2), z], .17, OAK);
  }
  for (let i = 0; i < 36; i++) {
    const x = a + (b - a) * (i + .5) / 36, y = hill(x);
    t.solid(x, y - .26, 72, (a - b) / 36, .26, 2.18);
    if (i % 3 === 1) t.rect(x, y, 72, .08, .061, 2.03, GOLD, 'plain', false, 49);
    if (i % 12 === 3) t.move(pose(x, y + .26, 71.62, 0, [1.32, 1.8, 1.32], 0, -2.04)).parts(T.bundle(), 60);
  }
  const rings = [[0, 4.94], [3, 5.21], [6.8, 3.34], [9.18, 2.72]];
  t.turn(-10, 1, 72).put(wear(loft(rings, 12, true), at.straw), MILK, 'sheet', true);
  /* Follow the twelve faces up the taper. A foot can rest on any course, even between two rings. */
  for (let j = 1; j < rings.length; j++) {
    const [y, r] = rings[j], [h, a] = rings[j - 1], n = r < a ? Math.ceil((y - h) / .2) : 1;
    for (let i = 1; i <= n; i++) {
      const radius = a + (r - a) * i / n;
      solids.push(poly(Array.from({ length: 12 }, (_, k) => [-10 - radius * Math.sin(k * Math.PI / 6), 72 - radius * Math.cos(k * Math.PI / 6)]), 1, 1 + h + (y - h) * i / n));
    }
  }
  for (const [x, z] of [[-22, 68], [-26, 55], [-29, 58]]) {
    t.turn(x, 1, z).parts(T.rick(), 90); solids.push(circle(x, z, 2, 1, 4.1));
  }
}
export function outskirts(t, T, solids, at) {
  engine(t, T, solids, at);
  for (const h of HOUSES) if (h.garden) {
    const { x, y, z, w, d } = h, f = t.street(h), a = w / 2;
    if (y === 1) {
      f.put(paving(-a - 2, a + 1.95, -d - .86, 3, h.id === 'cider' ? 1.024 : 1.017, 4), '#d2d580', 'grass');
      f.put(paving(-.93, .93, 0, 3.15, 1.031), '#e4c695', 'flag');
      for (const s of [-1, 1]) {
        const end = h.id === 'cider' && s > 0 ? 2.37 : a + 1.86;
        wall(f, s * 1.32, 2.88, s * end, 2.88, y, .64);
      }
      wall(f, a + 1.86, h.id === 'cider' ? 1 : 2.87, a + 1.86, -d, y, .68);
      for (const u of [-2.7, -3.76, h.id === 'cider' ? 1.84 : 2.91]) f.turn(u, y, 2.43, u).parts(T.poppies(), 34);
      tree(t, T, solids, x + a + 1.07, y, z - 2.22, 6.7, true);
      tree(t, T, solids, x - a - 2.46, y, z - d + 1, 8.5);
    }
    const a1 = f.turn(a - .8, y, .64, 0, 32);
    a1.parts(T.pot());
    f.pic('bloom', -a + 1.34, y + 2.21, .095, 2.24, 1.15, '#fff', 51, 'cut');
  }
  for (const [x, z, h, ripe] of WAYSIDE) tree(t, T, solids, x, ground(x, z), z, h, ripe);
  /* The watered strips and the stubble. Leave room beside the road for the mailman. */
  for (const [a, b, c, d, m, color] of [[-72, -33, 39, 93, 'field', '#f0d47a'], [-32, 17, 66, 83, 'stubble', '#efcd71'], [-32, -17, 40, 65, 'grass', '#ced28c'],
    [-32, 21, 84, 94, 'field', '#f1e187'], [24, 75, 39, 56, 'field', '#e3b57d'], [37, 75, 57, 72, 'grass', '#d2cc73'], [51, 75, 74, 83, 'field', '#f5cb6b']]) {
    t.put(paving(a, b, c, d, 1.011, 6), color, m);
    for (let x = a + 1; x < b; x += 2.54) t.turn(x, 1, d - .42, x, 30).parts(m === 'stubble' ? T.sheaf() : T.tuft(1.63));
  }
  for (const [x, z, h] of POPLARS) tree(t, T, solids, x, 1, z, h);
  for (const [a, b, z] of [[-65.45, -1.92, 33.1], [2.98, 65.45, 33.1]]) wall(t, a, z, b, z, 2.67, .78);
  for (const [a, b, c, d, trim] of [[-72.5, 43, -72.5, 94], [72.5, 43, 74, 43, -.26], [74, 43, 74, 94], [-72.5, 94, 62.5, 94, .26], [65.5, 94, 74, 94, -.26],
    [23.38, 40, 23.38, 55], [25, 55, 74, 55, -.26], [-35, 40, -35, 85], [-33, 85, 16, 85]]) wall(t, a, b, c, d, 1, 1.3, trim);
  for (const s of [-1, 1]) {
    wall(t, s * 72.5, 32, s * 72.5, 36, 1, 3.3);
    for (let i = 0; i < 14; i++) wall(t, s * 72.5, 36 + i / 2, s * 72.5, 36.5 + i / 2, 1, 3.3 - i / 7);
  }
  /* The post boxes. Each farm has its own colour. */
  const post = t.turn(38.1, 1, 79.9, -.32, 50);
  for (const x of [-1.87, 1.87]) post.rect(x, 0, 0, .14, 1.36, .16, OAK, 'plank');
  post.rect(0, 1.12, 0, 4.93, .15, .26, '#b57841', 'plank');
  for (let j = 0; j < 7; j++) {
    const x = (j - 3) * .67;
    post.rect(x, 1.19, 0, .59, .51, .49, [RED, BLUE, GOLD, '#35816b'][j % 4], 'plain', true);
    post.rect(x, 1.59, 0, .67, .14, .6, INK);
    post.put(quad([x - .17, 1.33, .25], [x + .17, 1.33, .25], [x + .17, 1.45, .25], [x - .17, 1.45, .25]), MILK);
  }
  post.solid(0, 0, 0, 4.8, 1.72, .49);
  weather(post.turn(-1.32, 1.73, 0, 0, 31), 0, 0, 0);
  const trough = t.turn(-3.74, 2.72, 32.94);
  trough.rect(0, 0, 0, 2.32, .7, 1.25, '#b89574', 'stone', true);
  trough.put(paving(-1, 1, -.43, .43, .72), '#7aa2aa', 'water');
  trough.solid(0, 0, 0, 2.32, .7, 1.25);
}
