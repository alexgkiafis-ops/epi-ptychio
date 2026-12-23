/* The lodge under the stairs: everything of ../doors/sounds.js, and what stands in the hall (docs/places/opening.md, 2.4 and 10).
   The music is that of the classroom and does not stop on the way down: the place has mood: 'inside' and brings no piece. The deep D under it is a bed.

   rattle (the parcel, in the bag)   pop (out it comes)   mail (words fall through «ΕΙΣΕΡΧΟΜΕΝΑ»)   latch (the player holds it)   page0 (a page that is not turned)
   march-1 … march-18     the procession: the tune of the newcomer in small shoes. One of them at each step of the pigeon, round and round.
                          When the pigeon stops, the tune waits for it. Meanwhile game.audio.layer('inside', .15)
   Beds: low  pipes  lamp  tv  kettle, and one that is silent until it is asked for: game.audio.bed('snow', 1, .05) while the eyes of Voula are lost, then 0 */
import { TAU, RATE, crackle, drone, filter, finish, hiss, hit, latch, loop, mix, noise, note, ring, shape, sine, takes, tape, thump } from '../../../audio/kit.js';
import { EFFECTS as DOOR, LOUD as DOOR_LOUD, paper, song, static_ } from '../doors/sounds.js';

const HALF = RATE / 2;
/* Two rounds of its own note, then the two bars that lead home again. */
const MARCH = [...song('neos', 'A').slice(0, 9), ...song('neos', 'B').slice(9)].map(s => s.n);
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'], name = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);

export const EFFECTS = {
  ...DOOR,
  rattle: () => takes(3, (k, r) => { const x = tape(.62); for (let i = 0, t = 0; i < 6; i++, t += .06 + .035 * Math.abs(r())) { const f = 1 + .16 * r(); mix(x, ring(.1, [[540 * f, .6, .06], [1120 * f, .4, .04], [2050 * f, .2, .02]], .0006), .6 + .4 * Math.abs(r()), t); } mix(x, crackle(.4, 50, 1300, k), .25); return finish(x, .7, .0006, .06); }),
  pop: () => { const x = tape(.6); mix(x, shape(sine(.07, t => 340 + 6800 * t), hit(.0008, .08))); mix(x, thump(180, .07, 3), .8); mix(x, crackle(.3, 90, 2600, 5), .4, .05); for (const [t, f] of [[.17, 420], [.25, 510], [.31, 465]]) mix(x, ring(.12, [[f, .5, .07], [f * 2.1, .3, .04]], .0008), .6, t); return finish(x, .8, .0005, .06); },
  mail: () => takes(2, (k, r) => { const x = tape(1.5); mix(x, DOOR.slot()[k - 1], .7); for (let i = 0; i < 7; i++) { const t = .1 + i * .16 + .05 * r(); mix(x, paper(.2, 2300 + 500 * r(), 26, k * 20 + i), .5, t); mix(x, thump(300 + 60 * r(), .04, i + 2), .5, t + .15); mix(x, shape(filter(noise(.04, i + 40), 'band', 1500, .9), hit(.001, .035)), .6, t + .15); } return finish(x, .7, .0005, .08); }),
  latch: () => takes(2, k => { const x = tape(.4); mix(x, latch(k), .5); mix(x, thump(170 + 12 * k, .1, k), 1, .05); mix(x, ring(.26, [[720 + 20 * k, .6, .12], [1530, .4, .07], [2870, .2, .03]], .0006), .8, .05); return finish(x, .8, .0005, .05); }),
  /* Somebody takes hold of the page, thinks better of it, and lets go. */
  page0: () => { const x = tape(.75); mix(x, paper(.22, 2600, 14, 3), .8); mix(x, paper(.16, 1900, 17, 8), .5, .42); mix(x, crackle(.5, 30, 3000, 2), .25, .1); return finish(x, .5, .002, .06); },
  ...Object.fromEntries(MARCH.map((n, i) => [`march-${i + 1}`, () => { const x = tape(.55); mix(x, DOOR.feet()[i % 5], .5); mix(x, note('marimba', name(n + 12), .5)); mix(x, note('celesta', name(n + 12), .5), .3); return finish(x, .8, .0006, .12); }])),
  /* Something in the pipes has an opinion too. */
  clank: () => takes(3, k => { const x = tape(1.2); for (const [t, g] of [[0, 1], [.3 + .05 * k, .5]]) { mix(x, ring(.8, [[293 + 4 * k, .6, .7], [811, .4, .35], [1490, .25, .2], [2710, .1, .1]], .001), g, t); mix(x, thump(120, .1, k), .5 * g, t); } return finish(filter(x, 'low', 1900), .6, .001, .15); })
};
export const LOUD = { ...DOOR_LOUD, rattle: .7, pop: 1, mail: .8, latch: 1, page0: .5, clank: .45, ...Object.fromEntries(MARCH.map((_, i) => [`march-${i + 1}`, .75])) };

const soft = (secs, seed) => noise(secs, seed, HALF), band = (x, f, q) => filter(x, 'band', f, q, 0, HALF);
export const LOOPS = {
  /* The deep note of the classroom's music, which down here nobody can turn off. With its fifth, softly: a D is at home under every chord of that piece. */
  low: () => {
    const n = 8, x = tape(n, HALF), tone = (f, g, k, ph) => { const w = Math.round(f * n) / n; for (let i = 0; i < x.length; i++) { const t = i / HALF; x[i] += g * Math.sin(TAU * w * t + ph) * (.8 + .2 * Math.sin(TAU * k * t / n + ph)); } };
    for (const [f, g, k, ph] of [[73.4, .5, 1, 0], [146.8, 1, 2, 1], [147.4, .5, 1, 2], [220, .3, 3, 4], [293.7, .34, 2, 3], [440, .09, 1, 5], [587.3, .06, 3, 2]]) tone(f, g, k, ph);
    return [HALF, x];
  },
  /* Hot water on its way to somebody else: the pipes ring on D and A, and now and then it gurgles. */
  pipes: () => {
    const n = 11, x = tape(n + 2, HALF), r = hiss(31), src = soft(n + 2, 9), lay = (y, g, at = 0) => mix(x, y, g, at, HALF);
    for (const [f, q, g, k, ph] of [[110, 22, 1, 2, 0], [147, 26, 1.1, 3, 2], [220, 24, .8, 1, 4], [441, 28, .35, 2, 1]]) lay(shape(band(band(src.slice(), f, q), f, q), t => .55 + .45 * Math.sin(TAU * k * t / n + ph), HALF), g * 5);
    lay(band(soft(n + 2, 12), 1300, .7), .05);
    for (let i = 0; i < 26; i++) { const f = 260 + 420 * Math.abs(r()), at = (i < 13 ? 2.2 : 7.4) + 1.5 * Math.abs(r()); lay(shape(sine(.07, t => f * (1 + t * 9), HALF), t => Math.sin(Math.PI * Math.min(1, t / .07)) ** 2, HALF), .12 + .1 * Math.abs(r()), at); }
    return [HALF, loop(x, n, HALF)];
  },
  /* A lamp that is not sure: it hums, it drops out, it comes back with a tick. The picture may flicker as it likes. */
  lamp: () => {
    const n = 7, x = tape(n, HALF), gone = [[1.31, .07], [1.46, .05], [4.02, .16], [4.3, .04], [6.1, .06]], on = t => { let v = 1; for (const [a, d] of gone) { const u = Math.min((t - a) / .006, (a + d - t) / .006); if (u > 0) v = Math.min(v, 1 - .85 * Math.min(1, u)); } return v; };
    for (const [f, g] of [[100, .5], [200, .5], [300, .4], [500, .22], [700, .16], [1100, .1], [1900, .06]]) mix(x, sine(n, () => f, HALF), g, 0, HALF);
    shape(x, on, HALF);
    for (const [a, d] of gone) for (const t of [a, a + d]) mix(x, ring(.03, [[3100, .8, .015], [5200, .4, .01]], .0005, HALF), .5, t, HALF);
    return [HALF, x];
  },
  tv: () => { const n = 5, x = mix(filter(static_(n + 1, 8), 'low', 5200), sine(n + 1, () => 2600), .012); return loop(x, n); },
  snow: () => loop(static_(4, 5), 3),
  /* A small pot of coffee on a small flame: about to boil over since the morning. */
  kettle: () => {
    const n = 6, x = tape(n + 1, HALF), r = hiss(17);
    mix(x, filter(soft(n + 1, 3), 'low', 420, .7, 0, HALF), .35, 0, HALF); mix(x, band(soft(n + 1, 4), 5200, .7), .1, 0, HALF);
    for (let t = .02; t < n + .9; t += .03 + .07 * Math.abs(r())) { const f = 380 + 520 * Math.abs(r()); mix(x, shape(sine(.045, u => f * (1 + u * 14), HALF), u => Math.sin(Math.PI * Math.min(1, u / .045)) ** 2, HALF), .25 + .35 * Math.abs(r()), t, HALF); }
    return [HALF, loop(x, n, HALF)];
  }
};
export const AIR = {
  echo: .6,
  beds: [{ name: 'low', loud: 1.7 }, { name: 'pipes', loud: 1.1 }, { name: 'lamp', loud: .9, x: 21.2, z: 0, far: 2.5 }, { name: 'tv', loud: .9, x: 14, z: -3.2, far: 1.8 }, { name: 'kettle', loud: 1, x: 15.6, z: -3.2, far: 1.8 }, { name: 'snow', loud: 2, x: 11.6, z: 0, far: 4, on: 0 }],
  now: [{ name: 'clank', every: [9, 24], gain: .7, at: [[4, -1.2], [9, 1.2], [18, -3.8]], far: 9 }]
};
