/* What the classroom of Κ25 has besides the sounds that every room has: a class that sleeps.
     snore   somebody breathes in through his nose, and out again. Heard as the player falls asleep, and now and then from one of the chairs
     chair   he sits down: the wood gives a little */
import { creak, filter, mix, noise, shape, takes, tape, thump } from '../../../audio/kit.js';

/* In: a rattle in the throat, from low to a little higher. Out: only air, and a very small whistle. */
const snore = k => {
  const x = tape(2.3), long = .85 + .06 * k, f = 27 + 2 * k, up = t => Math.sin(Math.PI * Math.min(1, t / long));
  const rattle = shape(filter(noise(long, 40 + k), 'band', 310 + 25 * k, 1.6), t => up(t) ** 1.3 * (.25 + .75 * Math.max(0, Math.sin(2 * Math.PI * (f * t + 5 * t * t))) ** 2));
  mix(x, rattle, 1); mix(x, shape(filter(noise(long, 60 + k), 'low', 190), t => up(t) ** 2), .5);
  const out = 1.05; mix(x, shape(filter(noise(out, 80 + k), 'band', 720 - 40 * k, .8), t => Math.min(1, t / .1) * Math.exp(-t * 2.6)), .34, long + .22);
  return x;
};
const chair = () => { const x = tape(.7); mix(x, thump(118, .16, 4), .8); return mix(x, creak(.38, 46, 71, 6), .45, .1); };
export const EFFECTS = { snore: () => takes(3, snore), chair: () => [chair()] };
export const LOUD = { snore: .7, chair: .5 };
