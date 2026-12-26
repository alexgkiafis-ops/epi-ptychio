/* One clock for a whole country. The hands, the sun under XII and the moon at VI are readable from the
   roofs opposite. The brass rail is broken where the apprentice has run out a plank. */
import { pose } from '../../../engine/shapes.js';
import { GOLD, INK, MILK, OAK, face } from './kit.js';
const bronze = '#b56838', patina = '#317773';

export function clock(t) {
  const tau = 2 * Math.PI;
  for (const [j, y] of [[0, 24.3], [1, 37], [2, 55.2], [3, 61]]) {
    const w = j === 0 ? 14.8 : 16.3;
    t.rect(0, y - .12, -28, w, .29, 14.2, patina, 'plain', true);
    t.rect(0, y - .42, -28, w - .2, .28, 14.12, GOLD, 'plain');
  }
  for (const s of [-1, 1]) {
    t.rect(6.52 * s, 24.3, -21.78, .68, 11.6, .48, '#db9a64', 'stone', false, 0, 'y');
    t.rect(6.67 * s, 37.16, -21.86, .7, 16.8, .42, '#eab576', 'stone');
    for (const y of [26, 31.7]) for (const x of [1.32, 4.26]) t.pic('arch', s * x, y, -21.78, 1.55, 3.44, MILK, 100, 'pics', false);
    for (const y of [38.5, 53]) t.pic('wheel', 5.44 * s, y - .77, -21.744, 1.55, 1.55, bronze, 80);
    for (const x of [-5, 5]) {
      t.rect(x, 55, -28 + s * 5, 2.45, .87, 2.4, bronze, 'plain');
      t.rect(x, 60.15, -28 + s * 5, 2.45, .87, 2.4, bronze, 'plain');
    }
    const f = t.turn(s * 6.91, 0, -28, s * Math.PI / 2);
    for (const y of [26, 32, 41, 47]) for (const x of [-2, 2]) f.pic('arch', x, y, .01, 1.87, 4, '#ffd47c', 90, 'pics');
  }
  t.rect(0, 37.4, -21.84, 12.62, 16.4, .14, '#314558', 'wall');
  /* From the last two streets and the roofs at the back one sees the weight shafts. */
  const back = t.turn(0, 0, -34.2, Math.PI);
  for (const s of [-1, 1]) {
    back.rect(6.43 * s, 24.3, .04, .72, 29.7, .33, '#dc9f68', 'stone', false, 0, 'yY');
    for (const h of [26, 31.3, 39, 45.9]) back.pic('arch', 3.69 * s, h, .024, 2.27, 4.7, MILK, 68, 'pics');
    back.pic('chain', s * 1.25, 29.26, .13, .22, 6.85, MILK, 55, 'sign');
    back.round(1.25 * s, 27.1, .34, [[0, .34], [2.26, .39], [2.46, .22]], 7, GOLD, true, 55);
  }
  back.pic('wheel', 0, 40.1, .018, 5.3, 5.3, bronze, 66, 'sign');
  back.pic('clock', 0, 40.9, .036, 3.7, 3.7, MILK, 65, 'ink', false);
  const disc = t.move(pose(0, 46, -21.42, 0, 1, Math.PI / 2));
  disc.round(0, 0, 0, [[-.5, 6.92], [0, 7.19], [.38, 6.85]], 32, bronze, true);
  /* The lens can stand with its back to the hands when one looks south from the scaffold. */
  t.solid(0, 38.7, -21, 14.4, 14.6, 2.2, { veil: true });
  t.pic('dial', 0, 39.16, -21.015, 13.68, 13.68, '#ffffff', 0, 'ink', false);
  for (const [angle, r, w, z] of [[7.2 / 12, 3.85, .58, -20.84], [.2, 5.68, .38, -20.7]]) {
    const hand = t.move(pose(0, 46, z, 0, 1, 0, -angle * tau));
    hand.rect(0, -1.02, 0, w, r + .68, .14, INK, 'plain');
    hand.move(pose(0, r - .52, .02, 0, 1, 0, Math.PI / 4)).rect(0, -w * .79, 0, w * 1.58, w * 1.58, .2, INK);
    hand.put(face(0, .35, .087, w * .23, r - 1.2), GOLD, 'plain', false, 96);
  }
  disc.round(0, .35, 0, [[0, .76], [.6, .67], [.75, .47]], 12, INK);
  disc.round(0, 1.11, 0, [[0, .46], [.28, .22]], 10, GOLD, false, 0, 1.8);
  t.round(0, 55.5, -28, [[0, 2.5], [.45, 2.5], [.6, 2.04]], 8, GOLD, true);
  t.round(0, 55, -28, [[0, .36], [.55, .45]], 6, INK);
  for (const s of [-1, 1]) for (const j of [-1, 1]) t.beam([7.5 * s, 61, -28 + 7.5 * j], [0, 71, -28], .22, GOLD);
  t.round(0, 69, -28, [[0, 1.04], [2.06, .44]], 6, GOLD);
  /* Tie the two rows of standards into the masonry. The stair flights themselves carry the diagonal load. */
  for (const y of [14.2, 24, 30.38, 36.72]) {
    for (const z of [-20.86, -15.75]) t.rect(0, y - .18, z, 20.48, .29, .28, OAK, 'plank');
    for (const x of [-10, -5, 0, 5, 10]) t.rect(x, y - .24, -18.7, .31, .26, 6.3, '#885239', 'plank');
  }
  for (const x of [-10, 10]) for (const [a, b] of [[14, 24], [24, 30.4], [30.4, 36.7]]) {
    /* One brace on either cheek of the posts. */
    t.beam([x - .09, a, -15.75], [x - .09, b, -20.86], .18, '#935638', 'plank');
    t.beam([x + .09, a, -20.86], [x + .09, b, -15.75], .18, '#935638', 'plank');
  }
  for (const [a, b, y, end, z] of [[-7.6, 7.6, 14, 24.3, -18.7], [7.6, -7.6, 24.3, 30.65, -15.94], [-7.6, 7.6, 30.65, 37, -18.7]]) {
    t.beam([a, y + .84, z], [b, end + .84, z], .13, GOLD, 'plain', 80);
    for (const k of [0, .25, .5, .75, 1]) t.rect(a + (b - a) * k, y + k * (end - y) - .16, z, .11, 1.04, .11, OAK, 'plain', false, 75);
  }
  t.rect(0, 37, -15.92, 3.4, .22, 2.26, '#d89b5c', 'plank', true);
  t.solid(0, 37, -15.92, 3.4, .19, 2.26, { surface: 'wood' });
  for (const s of [-1, 1]) {
    t.beam([s * 1.35, 36.7, -15.5], [s * 1.35, 37, -14.9], .16, OAK);
    t.pic('stripes', s * 8.86, 28.72, -15.59, 2.1, 1.65, '#fff', 78, 'sign');
  }
}
