/* Nobody winds the clocks. Through the whole town one hears the wind and one's own feet, and on the square now and then the old wood of the carousel.
   At the bakery there is a chain to pull, and whoever puts its cuckoo right hears the first machine of the town again. The arrows use the familiar sounds of the coast, and the telescope of the square clicks as the one on its hill. */
import { EFFECTS as COAST, FLOOR, LOUD as COAST_LOUD } from '../coast/sounds.js';
import { creak, filter, finish, hit, mix, noise, ring, shape, sine, sweep, takes, tape, thump } from '../../../audio/kit.js';

export const AIR = { echo: .14, beds: [{ name: 'wind', loud: .56 }] };
/* The tune of the plain goes on up here, softly, until the town has its own again (docs/places/town.md: every errand brings back a sound). */
export { SCORE } from '../plain/sounds.js';
/** Seconds from the first note of the cuckoo to its second: the bird bows to each (oven.js has the same number, and test/oven.test.js holds the two together). */
export const CALL = .38;
/* One pipe of a cuckoo clock: a stopped flute of wood, blown by a bellows no larger than a hand. The air is there before the note, the note sags as the bellows runs empty,
   and a stopped pipe has only its odd partials: that is why it is hollow and not a beep. */
function pipe(f, len, seed) {
  const at = t => f * (1 + .028 * Math.exp(-t * 55) - .016 * Math.max(0, t - len * .55) / len), x = sine(len, at);
  mix(x, sine(len, t => 3 * at(t)), .15); mix(x, sine(len, t => 5 * at(t)), .045);
  shape(x, t => Math.min(1, t / .02) * (1 + .22 * Math.exp(-t * 28)) * Math.min(1, (len - t) / .075));
  return mix(x, shape(filter(noise(len, seed), 'band', f * 2.1, 2.6), t => Math.min(1, t / .008) * (.55 * Math.exp(-t * 38) + .13) * Math.min(1, (len - t) / .05)), .55);
}
export const EFFECTS = {
  lift: FLOOR.EFFECTS.lift, mark: FLOOR.EFFECTS.mark, unmark: FLOOR.EFFECTS.unmark, telescope: COAST.telescope,
  /* A wooden bearing gives a little, and gives again: soft and low, without the edge of a door */
  turns: () => takes(3, k => { const x = tape(1.15); mix(x, filter(creak(.62 + .08 * k, 13 + k, 24 + 3 * k, k + 31), 'low', 900, .7), .8); mix(x, filter(creak(.3, 22, 15, k + 41), 'low', 700, .7), .4, .74); mix(x, thump(84 + 4 * k, .2, k + 5), .4); return finish(x, .5, .004, .25); }),
  /* One pull of the cuckoo's chain, and the whole errand is told by it: five links run over their wheel, the wooden latch falls, dry and without a ring, and two links run back.
     So it is known again with the picture gone: a rattle, a knock, a shorter rattle. */
  clack: () => takes(3, k => {
    const x = tape(.3);
    for (const [i, t] of [0, .021, .04, .057, .071].entries()) mix(x, ring(.03, [[3100 + 240 * i + 90 * k, .5, .012], [5200 + 130 * i, .3, .008]], .0003), .26 + .06 * i, t);
    mix(x, thump(330 + 16 * k, .05, k), 1, .088); mix(x, ring(.07, [[742 + 22 * k, .7, .03], [1630, .35, .018], [2480, .15, .012]], .0006), .9, .088);
    mix(x, shape(filter(noise(.02, k * 7), 'band', 1900, 1.2), hit(.0004, .014)), .6, .088);
    for (const [i, t] of [.19, .224].entries()) mix(x, ring(.03, [[3400 - 300 * i, .5, .012], [5600, .25, .008]], .0003), .2 - .06 * i, t);
    return finish(x, .7, .0005, .04);
  }),
  /* «Κού-κου»: fa and the re under it, the second a little longer. Before each the bellows drops, a small dull knock, and all of it sounds in a box of thin wood. */
  cuckoo: () => takes(2, k => {
    const x = tape(CALL + .46), tune = 1 + .004 * k;
    mix(x, thump(118, .07, k), .22); mix(x, pipe(698.5 * tune, .25, k), 1, .004);
    mix(x, thump(104, .08, k + 3), .22, CALL - .006); mix(x, pipe(587.3 * tune, .34, k + 5), 1, CALL);
    return finish(filter(filter(x, 'peak', 1150, 1.4, 4), 'low', 5200, .7), .7, .003, .08);
  }),
  /* The little door of the cuckoo: thin wood on thin wood, and the wire of its spring */
  flap: () => takes(2, k => { const x = tape(.16); mix(x, thump(430 + 30 * k, .035, k), .8); mix(x, ring(.09, [[1180 + 60 * k, .5, .03], [2350, .3, .02]], .0005), .7); mix(x, ring(.13, [[3900 + 200 * k, .12, .1]], .002), .45, .004); return finish(x, .5, .0005, .03); }),
  /* An iron tray is pushed over the stone of the hearth, and stops against the bricks */
  tray: () => takes(2, k => { const x = tape(.52); mix(x, shape(sweep(noise(.3, k * 9), 'band', t => 1300 + 1000 * t, 2), t => Math.min(1, t / .02) * Math.exp(-t * 8)), .5); mix(x, thump(150 + 10 * k, .12, k), .9, .25); mix(x, ring(.26, [[520 + 18 * k, .5, .2], [1370, .3, .12], [2890, .14, .07]], .001), .45, .25); return finish(x, .6, .002, .06); })
};
export const LOUD = { telescope: COAST_LOUD.telescope, turns: .34, clack: .95, cuckoo: 1.15, flap: .45, tray: .7 };
