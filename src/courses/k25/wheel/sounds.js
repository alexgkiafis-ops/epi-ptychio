/* What the water sounds like. The axle answers once per passing bucket. Spray is heard at
   the lip, in the long chute and again, much lower and louder, when it hits the pool. */
import { creak, finish, mix, ring, splash, takes, tape, thump, whoosh } from '../../../audio/kit.js';

import { EFFECTS as FIELD, LOUD as HOW } from '../plain/sounds.js';

/* The tune of the plain does not stop at the little bridge. */
export { SCORE } from '../plain/sounds.js';
const WHEAT = ['step-straw', 'brush', 'swish', 'lark'];   /* the same wheat as in the plain */
export const AIR = { echo: .1, beds: [
  { name: 'wind', loud: .56 }, { name: 'sea', loud: 1.3, x: 0, z: 0, far: 43 },
  { name: 'sea', loud: .69, x: 87, z: -6, far: 22 }
] };
export const EFFECTS = {
  ...Object.fromEntries(WHEAT.map(k => [k, FIELD[k]])),
  axle: () => takes(3, k => {
    const x = tape(1.34); mix(x, creak(.85, 15 + k, 38 + k, k + 21), .76); mix(x, thump(96, .3, k), .43, .14); mix(x, splash(.87, k), .36, .34);
    return finish(x, .54, .006, .18);
  }),
  spill: () => finish(mix(splash(.98), creak(.4, 45, 70, 32), .44), .63, .002, .14),
  splash: () => finish(mix(mix(splash(1.45), thump(80, .48, 42), .6), splash(.74, 15), .64, .18), .86, .002, .22),
  rush: () => finish(mix(whoosh(2, 400, 1800, 9), splash(.7), .32), .5, .02, .2),
  /* the water that roars past whoever sits in it. It begins and ends softly, so that one breath of it runs into the next (HISS, ride.js) */
  rapids: () => takes(3, k => { const x = whoosh(2.5, 520, 1900, 31 + k); mix(x, whoosh(2.3, 190, 620, 51 + k), .7, .1); mix(x, splash(1.1, 60 + k), .2, .5 + .2 * k); return finish(x, .5, .02, .2); }),
  dive: () => finish(whoosh(1.1, 180, 1220, 22), .62, .05, .2),
  race: () => finish(mix(ring(3, [[436, 1, 2.8], [441, .48, 2.1], [880, .84, 1.4], [1154, .55, .7], [1830, .35, .39]], .002), thump(235, .09, 9), .46), .77, .002, .35)
};
export const LOUD = { ...Object.fromEntries(WHEAT.map(k => [k, HOW[k]])), axle: .65, spill: .85, splash: 1.23, rush: .78, rapids: .8, dive: .83, race: 1.1 };
