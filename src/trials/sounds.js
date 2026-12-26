/* The few notes that a test on the floor may play besides the sounds every place has (docs/sound.md): tile-a and tile-b, a letter on its tile, low and high as on the machines of the plain.
   Everything else they make is a sound of src/audio/effects.js. No music of its own. */
import { note } from '../audio/kit.js';

export const EFFECTS = { 'tile-a': () => note('marimba', 'D4', .7), 'tile-b': () => note('marimba', 'A4', .7) };
export const LOUD = { 'tile-a': .55, 'tile-b': .5 };
