/* The test floor: no music, so that every test is heard by itself, and a little air of a room, so that nobody takes the silence for a broken sound. Paper under his feet.
   The rule for tests: whatever is drawn onto the sheet comes with `pencil`, whatever is taken off it with the common `wipe` at gain .5. A layer of music a test brings itself. */
import { mix, note, step } from '../audio/kit.js';
import { EFFECTS as YARD, LOUD as YARDS, paper } from '../courses/k25/yard/sounds.js';

export const EFFECTS = {
  pencil: YARD.pencil,   /* the same one, so it is made once for both */
  /* The step on stone, shorter and duller, and the sheet gives a breath. */
  'step-paper': () => step(100, 1400, { len: .1, extra: (x, k) => mix(x, paper(.09, 2600, 30, k + 3), .3) }),
  /* The duel: a letter on its tile, low and high as on the machines of the plain. */
  'tile-a': () => note('marimba', 'D4', .7), 'tile-b': () => note('marimba', 'A4', .7)
};
export const LOUD = { pencil: YARDS.pencil, 'step-paper': .55, 'tile-a': .55, 'tile-b': .5 };
export const AIR = { echo: .1, beds: ['room'] };
