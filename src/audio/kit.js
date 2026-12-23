/* Everything you need to make a sound. A place's sounds.js imports only from here (docs/sound.md).
   A sound is a tape: an array of numbers from -1 to 1, RATE of them a second. You make tapes, bend them, and lay them on each other.
   Do not worry about loudness, clicks at the ends or silence at the back: the workshop sees to them.

   Raw material     sine(secs, t => Hz)   saw(secs, t => Hz)   noise(secs, seed)   string(Hz, secs, { soft, mute, fall, pick })
   Bending          shape(x, t => 0…1)    filter(x, 'low' | 'high' | 'band' | 'peak', Hz, q, dB)    sweep(x, 'low' | 'band', t => Hz, q)
   Envelope         hit(attack, fall): there at once, gone after `fall` seconds
   Laying together  const x = tape(secs); mix(x, other, gain, at)
   Things           thump  latch  creak  ring  mallet  whoosh  crackle  splash  step  blip  boing  coo  wing
   Notes            note('marimba', 'D4')   run('celesta', ['D5', 'F#5', 'A5'], .07): one after the other, .07 s apart
                    notes('door', 'marimba', ['D4', 'A4']): the effects door-D4 and door-A4. Instruments: band.js
   Several takes    takes(3, k => x): a sound that is heard often should never be the same twice. k = 1, 2, 3 …
   Loops            loop(x, secs): x is a second or two longer than secs, and its end flows into its beginning
                    drone('organ', 'D3'): a note that never ends. Of accordion, clarinet, brass, strings, organ, whistle */
import { RATE, TAU, db, filter, finish, hiss, hit, hz, mix, noise, ring, saw, shape, sine, string, sweep, tape } from './dsp.js';
import { INSTRUMENTS } from './instruments.js';
import { midi } from './notes.js';
export { RATE, TAU, db, filter, finish, hiss, hit, hz, mix, noise, ring, saw, shape, sine, string, sweep, tape };

export const takes = (n, make) => Array.from({ length: n }, (_, i) => make(i + 1, hiss(i * 77 + 5)));
/** Something heavy meets something hard. f: around 80 for a body, 150 for a box, 300 for a plank. */
export const thump = (f, len, seed) => { const x = shape(sine(len, t => f * (1 + .6 * Math.exp(-t * 60))), hit(.0015, len)); return mix(x, shape(filter(noise(.06, seed), 'low', 900), hit(.001, .06)), .5); };
/** A small metal click: a latch, a switch, a key. */
export const latch = seed => { const x = ring(.09, [[1850, .5, .05], [2900, .35, .035], [4300, .2, .02]]); return mix(x, shape(filter(noise(.02, seed), 'band', 2600, 1), hit(.0004, .015)), .8); };
/** Bring a tape to a steady strength, in dB. */
export const level = (x, rms) => { let s = 0; for (const v of x) s += v * v; const g = db(rms) / Math.sqrt(s / x.length); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };

/** Wood that sticks and slips: a train of little knocks, from one speed to another (knocks a second), through the hollow of a door. */
export function creak(len, from, to, seed) {
  const x = tape(len), r = hiss(seed);
  for (let t = .01; t < len - .05;) {
    const u = t / len, rate = from + (to - from) * u + 9 * Math.sin(u * 19);
    const i = Math.round(t * RATE); x[i] += .6 + .4 * r(); x[i + 1] -= .3;
    t += (1 + .22 * r()) / Math.max(12, rate);
  }
  const y = tape(len);
  for (const [f, q, g] of [[310, 9, 1], [690, 12, .8], [1240, 14, .55], [2150, 12, .3]]) mix(y, filter(x.slice(), 'band', f, q), g);
  return level(shape(y, t => Math.min(1, t / .05) * Math.min(1, (len - t) / .12)), -17);
}

/** A tuned bar struck with a stick. kind: 'wood' (marimba), 'glass' (bright, long) or 'soft' (felt, dark). midi: 60 is middle C. */
export function mallet(midi, len, kind = 'wood', seed = 1) {
  const f = hz(midi), [bars, knock, tone] = { wood: [[[1, 1, 1], [3.93, .3, .3], [9.4, .1, .1]], .3, 900], glass: [[[1, 1, 1], [2.76, .34, .6], [5.4, .16, .35], [8.9, .06, .2]], .12, 4200], soft: [[[1, 1, 1], [2.01, .12, .5], [3.93, .05, .2]], .16, 420] }[kind];
  const x = ring(len, bars.filter(([r]) => f * r < RATE * .4).map(([r, g, fall]) => [f * r, g, len * fall]), kind === 'soft' ? .006 : .0012);
  return mix(x, shape(filter(noise(.03, seed), 'band', tone, 1), hit(.0006, .025)), knock);
}
/** Air pushed aside: rises from low to high (Hz) and back. */
export const whoosh = (len, low, high, seed = 1) => { const up = t => Math.sin(Math.PI * Math.min(1, t / len)); return shape(sweep(noise(len, seed), 'band', t => low + (high - low) * up(t) ** 1.6, 1.1), t => up(t) ** 1.4); };
/** Many tiny ticks at random: paper, gravel, fire, a bag of something. often: ticks a second. f: how bright, in Hz. */
export function crackle(len, often, f, seed = 1) {
  const x = tape(len), r = hiss(seed * 31 + 7);
  for (let t = .001, k = 0; t < len - .012; t += (.25 + 1.5 * Math.abs(r())) / often, k++) mix(x, shape(filter(noise(.012, seed * 53 + k), 'band', f * (1 + .55 * r()), 1.8), hit(.0005, .004 + .008 * Math.abs(r()))), .25 + .75 * Math.abs(r()), t);
  return x;
}
/** Water: a wet slap, then drops. */
export function splash(len, seed = 1) {
  const x = shape(sweep(noise(len, seed), 'band', t => 2400 * Math.exp(-t * 5) + 620, .9), t => Math.min(1, t / .012) * Math.exp(-t * 7 / len)), r = hiss(seed + 3);
  for (let i = 0; i < 6; i++) { const f = 620 + 900 * Math.abs(r()); mix(x, shape(sine(.05, t => f * (1 + t * 16)), hit(.002, .045)), .28, len * (.12 + .7 * Math.abs(r()))); }
  return x;
}

/** A foot in a rubber sole: a dull heel (Hz), then the scuff of the toe (Hz). extra(x, k, r) adds what the floor does. */
export const step = (heel, scuff, { level = .5, len = .13, extra } = {}) => takes(4, (k, r) => {
  const x = tape(len), f = heel * (1 + r() * .08);
  mix(x, shape(sine(len, t => f * (1 + .7 * Math.exp(-t * 90))), hit(.001, .07)), .9);
  mix(x, shape(filter(filter(noise(.06, k * 13), 'band', scuff * (1 + r() * .12), .9), 'high', 300), hit(.0015, .05)), .75);
  mix(x, shape(filter(noise(.05, k * 29), 'band', scuff * 1.5, .8), t => Math.min(1, t / .008) * Math.exp(-t * 90)), .35, .022 + r() * .004);
  extra?.(x, k, r);
  return finish(x, level, .0005, .02);
});
/** A small wooden note that slides from one pitch to another, for buttons. */
export const blip = (f, to, len, level = .5) => { const x = shape(sine(len, t => f + (to - f) * Math.min(1, t / (len * .5))), hit(.0015, len)); mix(x, shape(sine(len, t => 2 * (f + (to - f) * Math.min(1, t / (len * .5)))), hit(.001, len * .5)), .3); mix(x, shape(filter(noise(.01, 3), 'band', 2400, 1), hit(.0003, .008)), .3); return finish(x, level, .0008, .02); };
/** Something on a spring: «μποϊνγκ». f: Hz it settles on. */
export function boing(f = 170, len = .8) {
  const at = t => f * (1 + .42 * Math.exp(-t * 4.2 / len) * Math.sin(TAU * (15 - 5 * t / len) * t)), x = tape(len);
  for (const [k, g] of [[1, 1], [2, .6], [3, .45], [5, .2]]) mix(x, shape(sine(len, t => k * at(t)), t => Math.exp(-t * (3.5 + k) / len)), g);
  return shape(x, hit(.002, len * 1.6));
}
/** A pigeon's «γκρου»: a throaty purr that bends up and back. bend below 0 goes down. */
export function coo(len, f, bend, seed) {
  const x = sine(len, t => f * (1 + bend * Math.sin(Math.PI * Math.min(1, t / len)) + .012 * Math.sin(t * TAU * 27)));
  mix(x, sine(len, t => 2 * f * (1 + bend * Math.sin(Math.PI * Math.min(1, t / len)))), .18);
  shape(x, t => Math.sin(Math.PI * Math.min(1, t / len)) ** .7 * (.72 + .28 * Math.sin(t * TAU * 27)));
  return mix(x, shape(filter(noise(len, seed), 'band', f * 2.2, 2), t => Math.sin(Math.PI * t / len) * .5), .25);
}
/** One beat of a wing: air pushed, then the soft clap of feathers. */
export const wing = (k, level = .6) => {
  const x = shape(sweep(noise(.15, k * 31), 'band', t => 380 + 900 * Math.exp(-t * 26), .9), t => Math.min(1, t / .012) * Math.exp(-t * 24));
  mix(x, shape(filter(noise(.05, k * 17), 'band', 1500 + 120 * k, 1.2), hit(.001, .045)), .5, .012);
  mix(x, shape(sine(.08, t => 120 * Math.exp(-t * 6)), hit(.003, .08)), .7);
  return finish(x, level, .002, .03);
};

function play(instrument, name) {
  if (!INSTRUMENTS[instrument]) throw new Error(`There is no instrument «${instrument}». There are: ${Object.keys(INSTRUMENTS).join(' ')}`);
  const [rate, make] = INSTRUMENTS[instrument];
  return [rate, make(typeof name === 'number' ? name : midi(name))];
}
/** One note of an instrument of the band, for whatever in the world has a pitch. name: 'F#4', or a midi number. secs: at most this long. */
export function note(instrument, name, secs = 1.6) {
  const [rate, x] = play(instrument, name);
  /* Some are made with half the numbers: guess the ones in between. */
  const y = rate === RATE ? x : tape(x.length / rate).map((_, i) => { const k = i >> 1; return i & 1 ? (9 * (x[k] + (x[k + 1] ?? 0)) - (x[k - 1] ?? 0) - (x[k + 2] ?? 0)) / 16 : x[k]; });
  const n = Math.min(secs, y.length / RATE), fall = Math.min(.25, n / 3);
  return shape(y.slice(0, n * RATE), t => Math.min(1, (n - t) / fall));
}
/** Notes one after the other, `gap` seconds apart, each left to ring for `secs`. */
export const run = (instrument, list, gap = .07, secs = .9) => { const x = tape(gap * (list.length - 1) + secs); list.forEach((n, i) => mix(x, note(instrument, n, secs), .7 + .3 * i / list.length, i * gap)); return x; };
export const notes = (effect, instrument, list, secs) => Object.fromEntries(list.map(n => [`${effect}-${n}`, () => note(instrument, n, secs)]));

export function drone(instrument, name) {
  const [rate, x] = play(instrument, name);
  if (!x.loop) throw new Error(`The ${instrument} cannot hold a note. These can: accordion clarinet brass strings organ whistle`);
  return [rate, x.slice(Math.round(x.loop[0] * rate), Math.round(x.loop[1] * rate))];
}

/** Fold the tail over the start, so that a long sound can go round without a seam. */
export function loop(x, seconds, rate = RATE) {
  const n = Math.round(seconds * rate), over = x.length - n, y = x.slice(0, n);
  for (let i = 0; i < over; i++) { const u = i / over; y[i] = x[i] * Math.sqrt(u) + x[n + i] * Math.sqrt(1 - u); }
  return y;
}
