/* Nobody winds the clocks. Through the whole town one hears the wind and one's own feet, and on the square now and then the old wood of the carousel. */
import { creak, filter, finish, mix, takes, tape, thump } from '../../../audio/kit.js';

export const AIR = { echo: .14, beds: [{ name: 'wind', loud: .56 }] };
/* The tune of the plain goes on up here, softly, until the town has its own again (docs/places/town.md: every errand brings back a sound). */
export { SCORE } from '../plain/sounds.js';
export const EFFECTS = {
  /* A wooden bearing gives a little, and gives again: soft and low, without the edge of a door */
  turns: () => takes(3, k => { const x = tape(1.15); mix(x, filter(creak(.62 + .08 * k, 13 + k, 24 + 3 * k, k + 31), 'low', 900, .7), .8); mix(x, filter(creak(.3, 22, 15, k + 41), 'low', 700, .7), .4, .74); mix(x, thump(84 + 4 * k, .2, k + 5), .4); return finish(x, .5, .004, .25); })
};
export const LOUD = { turns: .34 };
