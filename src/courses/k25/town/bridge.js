/* One boards the same little bridge from either bank. The plain owns the water and the planks.
   The other copy goes away as soon as the plain is alongside. The two thresholds are two metres apart. */
import { batch } from '../../../engine/batch.js';
import { box } from '../../../engine/physics.js';
import { block } from '../../../engine/shapes.js';
import { bake } from '../plain/look.js';
import { BLUE, GOLD, OAK } from './kit.js';

export function bridge(scene, mat, solids, north, still) {
  const x = north ? 64 : 50, z = north ? 96.1 : -61.9, b = still ?? batch(bake);
  const wood = (u, y, v, w, h, d, tint, plank = false) => {
    if (still) { u += x; v += z; }
    b.add(block(u - w / 2, u + w / 2, y, y + h, v - d / 2, v + d / 2, { size: 2 }), plank ? mat.plank : mat.plain, { tint, reach: 31 });
  };
  wood(0, .74, 0, 3.12, .24, 4.26, OAK);
  for (let i = 0; i < 13; i++) wood(0, .97, (i - 6) * .32, 3, .11, .306, i % 2 ? '#f6cc92' : '#ffebbe', true);
  for (const u of [-1.47, 1.47]) {
    for (const v of [-2, 0, 2]) {
      wood(u, .7, v, .21, 1.68, .21, BLUE);
      wood(u, 2.31, v, .25, .14, .25, GOLD);
    }
    for (const y of [1.46, 2.14]) wood(u, y, 0, .154, .16, 4.23, BLUE);
    solids.push(box(x + u - .11, x + u + .11, z - 2.1, z + 2.1, .6, 2.41, { cam: false }));
  }
  solids.push(box(x - 1.5, x + 1.5, z - 2.1, z + 2.1, .71, 1.08, { surface: 'wood' }));
  /* While the far side is being made ready, a fast runner must still stay on the bridge. */
  const lip = north ? z + 2.42 : z - 2.42;
  solids.push(box(x - 1.6, x + 1.6, lip - .22, lip + .22, .71, 3.32, { cam: false }));
  const twice = [];
  if (north) {
    const deck = b.build(); deck.position.set(x, 0, z); deck.updateMatrix(); deck.name = 'the blue bridge'; scene.add(deck);
    twice.push(deck);
  }
  return { x, z: z + (north ? 3 : -3), w: 3.24, d: 4, to: north ? 'k25/plain' : 'k25/town', beside: true, twice, open: () => true };
}
