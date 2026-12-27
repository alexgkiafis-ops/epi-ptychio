/* One clock for a whole country. The hands, the sun under XII and the moon at VI are readable from the
   roofs opposite. The brass rail is broken where the apprentice has run out a plank.
   On the tower of brick (tower() in houses.js) it is what the clock of the station is on its turret: white porcelain in a rim of brass, on boards of the station's green.
   Ledges of pale stone where the tower steps, with a course of brass under each, tall windows with the plain's panes, and all its wood the plain's wood. */
import { pose } from '../../../engine/shapes.js';
import { tones } from '../../../world/kit.js';
import { C } from '../plain/look.js';
import { GOLD, GREEN, INK, MILK, OAK, PALE, STONE, WALL, face, quad } from './kit.js';
import { RUNOUT } from './square.js';
const DULL = tones(GOLD, .78)[0];

export function clock(t) {
  const tau = 2 * Math.PI;
  /* The last ledge carries the roof. What one sees over the bell are the boards of that roof, and only the edge of the ledge is stone: a ceiling of stone hid them, and from the square nothing told that a roof lay on it. */
  for (const [j, y] of [[0, 24.3], [1, 37], [2, 55.2], [3, 60.58]]) {
    const w = j === 0 ? 14.8 : j === 3 ? 14.4 : 16.3, thick = j === 1 ? .17 : .29;   /* the one under the dial is thinner, or whoever walks there has the brass rim in his head */
    t.rect(0, y - .12, -28, w, thick, j === 3 ? 14.4 : 14.2, PALE, 'stone', true, 0, j === 3 ? 'yY' : '');
    if (j < 3) t.rect(0, y - .42, -28, w - .2, .28, 14.12, GOLD, 'plain', false, 0, 'yY');
    /* From the scaffold one steps on the two lower ones and walks round the tower on them: they were a picture, and he fell through («this floor around the clock has no collision», the user, 27/12/2026). */
    if (j < 2) t.solid(0, y - .42, -28, w, .3 + thick, 14.2, { surface: 'stone' });
  }
  t.put(quad([-7.2, 60.46, -35.2], [7.2, 60.46, -35.2], [7.2, 60.46, -20.8], [-7.2, 60.46, -20.8], [0, 0, 14.4 / WALL, 14.4 / WALL]), C.plank, 'plank');
  for (const s of [-1, 1]) {
    for (const y of [26, 31.7]) for (const x of [1.32, 4.26]) t.pic('lancet', s * x, y, -21.78, 1.55, 3.44, '#fff', 100, 'ink');
    for (const y of [38.5, 53]) t.pic('wheel', 5.44 * s, y - .77, -21.744, 1.55, 1.55, DULL, 80);
    /* A stone under each pier of the bell, and one on it. */
    for (const x of [-5, 5]) for (const y of [55, 59.6]) t.rect(x, y, -28 + s * 5, 2.45, .8, 2.4, STONE, 'stone', false, 0, y < 56 ? 'y' : 'Y');
    const f = t.turn(s * 6.91, 0, -28, s * Math.PI / 2);
    for (const y of [26, 32, 41, 47]) for (const x of [-2, 2]) f.pic('lancet', x, y, .01, 1.87, 4, '#fff', 90, 'ink');
  }
  /* The boards behind the dial, green as the board with the name of the station. */
  t.rect(0, 37.4, -21.84, 12.62, 16.4, .14, GREEN, 'plank', true);
  /* From the last two streets and the roofs at the back one sees the weight shafts. */
  const back = t.turn(0, 0, -34.2, Math.PI);
  for (const s of [-1, 1]) {
    for (const h of [26, 31.3, 39, 45.9]) back.pic('lancet', 3.69 * s, h, .024, 2.27, 4.7, '#fff', 68, 'ink');
    back.pic('chain', s * 1.25, 29.26, .13, .22, 6.85, MILK, 55, 'sign');
    back.round(1.25 * s, 27.1, .34, [[0, .34], [2.26, .39], [2.46, .22]], 7, GOLD, true, 55);
  }
  back.pic('great', 0, 40.65, .018, 5.3, 5.3, DULL, 66, 'sign');   /* over the notice (notice.js) */
  back.pic('rear', 0, 41.45, .036, 3.7, 3.7, '#fff', 65, 'ink', false);
  const disc = t.move(pose(0, 46, -21.42, 0, 1, Math.PI / 2));
  disc.round(0, 0, 0, [[-.5, 6.92], [0, 7.19], [.38, 6.85]], 32, DULL, true);
  /* The lens can stand with its back to the hands when one looks south from the scaffold. */
  /* In five pieces, as round as the dial is: under it, at its sides, there is room for the lens behind whoever walks on the ledge. */
  for (const [x, wide, y] of [[0, 5, 38.7], [-3.4, 1.8, 39.2], [3.4, 1.8, 39.2], [-5.75, 2.9, 40.5], [5.75, 2.9, 40.5]]) t.solid(x, y, -21, wide, 53.3 - y, 2.2, { veil: true });
  /* The porcelain in its four quarters (paint.js): a dot of it is as large as on every sign of the town. */
  for (const [q, x, y] of [[0, -1, 1], [1, 1, 1], [2, -1, 0], [3, 1, 0]]) t.pic('dial' + q, x * 3.42, 39.16 + y * 6.84, -21.015, 6.84, 6.84, '#ffffff', 0, 'ink', false);
  for (const [angle, r, w, z] of [[7.2 / 12, 3.85, .58, -20.84], [.2, 5.68, .38, -20.7]]) {
    const hand = t.move(pose(0, 46, z, 0, 1, 0, -angle * tau));
    hand.rect(0, -1.02, 0, w, r + .68, .14, INK, 'plain');
    hand.move(pose(0, r - .52, .02, 0, 1, 0, Math.PI / 4)).rect(0, -w * .79, 0, w * 1.58, w * 1.58, .2, INK);
    hand.put(face(0, .35, .087, w * .23, r - 1.2), GOLD, 'plain', false, 96);
  }
  disc.round(0, .35, 0, [[0, .76], [.6, .67], [.75, .47]], 12, INK);
  disc.round(0, 1.11, 0, [[0, .46], [.28, .22]], 10, GOLD);
  t.round(0, 55.5, -28, [[0, 2.5], [.45, 2.5], [.6, 2.04]], 8, GOLD, true);
  t.round(0, 55, -28, [[0, .36], [.55, .45]], 6, INK);
  /* Round tiles up the four hips, as along the ridge of every roof here, and a ball of brass on the point. */
  for (const s of [-1, 1]) for (const j of [-1, 1]) t.beam([7.5 * s, 61.06, -28 + 7.5 * j], [0, 71.06, -28], .3, '#a8391f');
  t.round(0, 69.4, -28, [[0, .9], [1.9, .44], [2.5, .05]], 6, GOLD);
  /* Tie the two rows of standards into the masonry. The stair flights themselves carry the diagonal load. */
  for (const y of [14.2, 24, 30.38, 36.72]) {
    /* The ends of the short ones are in the long ones, and those of the long ones a hand beyond the last post: nobody sees either. */
    for (const z of [-20.86, -15.75]) {
      t.rect(0, y - .18, z, 20.48, .29, .28, OAK, 'plank', false, 0, 'xX');
      t.solid(0, y - .18, z, 20.48, .29, .28, { cam: false });
    }
    for (const x of [-10, -5, 0, 5, 10]) {
      /* End the tie at the stringer where a flight comes up through it. */
      const cut = (y === 24 || y === 36.72) && x === 5, back = cut ? -18.64 : -21.25, front = y === 30.38 && x === -5 ? -17.91 : -15.75;
      t.rect(x, y - .24, (back + front) / 2, .31, .26, front - back, tones(OAK, .86)[0], 'plank', false, 0, 'zZ');
      t.solid(x, y - .24, (back + front) / 2, .31, .26, front - back, { cam: false });
    }
  }
  /* A brace crosses the side of a landing, leaving the space below it open.
     Give the sloping rails the same small steps as the stairs underneath. */
  for (const x of [-10, 10]) for (const [a, b] of [[14, 24], [24, 30.4], [30.4, 36.7]]) for (const s of [-1, 1]) {
    const u = x + s * .09, z = -18.305, dz = 5.11 * s;
    t.beam([u, a, z - dz / 2], [u, b, z + dz / 2], .18, tones(OAK, s < 0 ? .9 : 1)[0], 'plank', 0, false, false);
    for (let i = 0; i < 12; i++) t.solid(u, a + (b - a) * i / 12, z + dz * ((i + .5) / 12 - .5), .18, (b - a) / 12, .43, { cam: false });
  }
  for (const [a, b, y, end, z] of [[-7.6, 7.6, 14, 24.3, -18.7], [7.6, -7.6, 24.3, 30.65, -15.94], [-7.6, 7.6, 30.65, 37, -18.7]]) {
    t.beam([a, y + .84, z], [b, end + .84, z], .13, GOLD, 'plain', 80);
    const n = Math.ceil((end - y) / .2);
    for (let i = 0; i < n; i++) t.solid(a + (b - a) * (i + .5) / n, y + i * (end - y) / n + .78, z, 15.2 / n, .13 + (end - y) / n, .13, { cam: false });
    for (const k of [0, .25, .5, .75, 1]) {
      const x = a + (b - a) * k, h = y + k * (end - y) - .16;
      t.rect(x, h, z, .11, 1.04, .11, OAK, 'plain', false, 75);
      t.solid(x, h, z, .11, 1.04, .11, { cam: false });
    }
  }
  { const [x, y, z, wide, thick, deep] = RUNOUT; t.rect(x, y, z, wide, thick + .03, deep, C.plank, 'plank', true); t.solid(x, y, z, wide, thick, deep, { surface: 'wood' }); }
  for (const s of [-1, 1]) {
    t.beam([s * 1.35, 36.7, -15.5], [s * 1.35, 37, -14.9], .16, OAK);
    t.pic('stripes', s * 8.86, 28.72, -15.59, 2.1, 1.65, '#fff', 78, 'sign');
  }
}
