/* Granny's needles, the bag, and a pencil on paper. The yard has a file of its own, so that nobody waits there for the sounds of the coast, which
   takes these three from here:   import { EFFECTS, LOUD } from '../yard/sounds.js' */
import { TAU, crackle, creak, filter, finish, hit, latch, mix, noise, ring, shape, takes, tape, thump } from '../../../audio/kit.js';

/** Paper that shakes: a sheet of it in the wind. hz: how fast it flaps. */
export const paper = (secs, f, flap, seed) => shape(filter(filter(noise(secs, seed), 'band', f, .8), 'high', 700), t => Math.sin(Math.PI * Math.min(1, t / secs)) ** .7 * (.45 + .55 * Math.abs(Math.sin(t * Math.PI * flap)) ** 2));

export const EFFECTS = {
  needles: () => takes(4, (k, r) => { const x = tape(.3); for (const [t, g] of [[0, 1], [.085 + .05 * Math.abs(r()), .6], ...(k % 2 ? [[.2 + .02 * r(), .4]] : [])]) mix(x, ring(.05, [[(2650 + 170 * k) * (1 + .1 * t), .6, .022], [4400, .3, .014], [1320, .25, .012]], .0005), g, t); return finish(x, .6, .0005, .03); }),
  bag: () => {
    const x = tape(.95);
    mix(x, thump(96, .24, 4)); mix(x, shape(filter(noise(.13, 9), 'band', 480, .9), hit(.002, .12)), .9); mix(x, creak(.28, 60, 34, 7), .3, .07);
    mix(x, paper(.5, 2500, 21, 12), .5, .06); mix(x, crackle(.45, 90, 3400, 6), .4, .1); mix(x, latch(6), .18, .17);
    return finish(x, .8, .0008, .08);
  },
  pencil: () => takes(4, (k, r) => { const n = .16 + .04 * Math.abs(r()), x = tape(n + .06); mix(x, thump(520, .02, k), .5); mix(x, shape(filter(filter(noise(n, k * 37), 'band', 3300 + 260 * k, .9), 'high', 1400), t => Math.min(1, t / .004) * Math.min(1, (n - t) / .05) * (.6 + .4 * Math.sin(t * TAU * (118 + 9 * k)))), .9, .002); return finish(x, .5, .0006, .02); })
};
export const LOUD = { needles: .3, bag: 1.2, pencil: .6 };
