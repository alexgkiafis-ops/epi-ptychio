/* The band. Each instrument is recorded at a few pitches; the mixer bends the nearest one to the note. */
import { RATE, filter, finish, hiss, hit, hz, mix, noise, saw, shape, sine, string, tape } from './dsp.js';

const HALF = RATE / 2;

/* Bouzouki: pairs of steel strings a hair apart, picked near the bridge, on a small bright body. */
function bouzouki(midi) {
  const f = hz(midi), x = tape(1.9);
  for (const [cents, gain, seed] of [[-2.5, 1, 3], [2.8, .85, 7], ...(midi < 64 ? [[1201, .4, 5]] : [])])
    mix(x, string(f * 2 ** (cents / 1200), 1.9, { soft: .3, mute: .13, fall: 2.6 * (62 / midi) ** 2, pick: .13, seed: seed + midi }), gain);
  mix(x, shape(filter(noise(.02, midi), 'band', 3200, 1.2), hit(.001, .02)), .5);
  for (const [fr, q, g] of [[240, 1.6, 4], [620, 2, 3], [1500, 1.4, 3], [2900, 1.4, 4]]) filter(x, 'peak', fr, q, g);
  return finish(filter(filter(x, 'high', 130), 'low', 7200), .8, .0004, .15);
}

/* Guitar for the chords: nylon, damped by the palm. */
const guitar = midi => finish(filter(filter(filter(string(hz(midi), .75, { soft: .62, mute: .34, fall: .85, pick: .22, seed: midi }), 'peak', 210, 1.2, 4), 'high', 110), 'low', 3400), .7, .0006, .12);

/* Upright bass: a round note with a soft thump in front. */
function bass(midi) {
  const f = hz(midi), n = 1.35, x = shape(sine(n, t => f * (1 + .012 * Math.exp(-t * 40))), hit(.006, 2.1));
  /* The upper partials are what a laptop speaker can actually play. */
  for (const [k, g, fall] of [[2, .62, 1.3], [3, .36, .8], [4, .2, .5], [5, .1, .35], [6, .05, .25]]) mix(x, shape(sine(n, () => f * k), hit(.004, fall)), g);
  mix(x, shape(filter(noise(.05, midi), 'low', 420), hit(.001, .05)), .5);
  return finish(x, .85, .001, .2);
}

/* Flute: nearly a pure tone, a little breath, vibrato that arrives late. */
function flute(midi) {
  const f = hz(midi), n = 3.1, x = tape(n), r = hiss(midi);
  let p = 0, slow = 0;
  for (let i = 0; i < x.length; i++) {
    const t = i / RATE, v = Math.min(1, Math.max(0, t - .3) / .5);
    slow += (r() - slow) * .0004;
    p += 2 * Math.PI * f * (1 + v * .0062 * Math.sin(t * 2 * Math.PI * 5.1) + slow * .02) / RATE;
    x[i] = (Math.sin(p) + .22 * Math.sin(2 * p + .4) + .09 * Math.sin(3 * p) + .03 * Math.sin(4 * p)) * (1 - .1 * v * Math.sin(t * 2 * Math.PI * 5.1));
  }
  const air = filter(filter(noise(n, midi + 9), 'band', f * 2, 1.5), 'high', 500);
  mix(x, shape(air, t => .16 + .5 * Math.exp(-t * 28)), .55);
  return finish(shape(x, t => 1 - Math.exp(-t * 42)), .7, .004, .25);
}

/* Choir: seven slightly different voices singing «α». */
function choir(midi) {
  const f = hz(midi), n = 4.7, x = tape(n, HALF);
  for (let k = 0; k < 7; k++) {
    const r = hiss(midi * 9 + k), off = r() * 9 / 1200, sp = 4.4 + r(), ph = r() * 3;
    mix(x, saw(n, t => f * 2 ** (off + .0022 * Math.sin(t * 6.28 * sp + ph) * Math.min(1, t * 2)), (r() + 1) / 2, HALF), 1, 0, HALF);
  }
  const y = tape(n, HALF);
  for (const [fr, q, g] of [[700, 6, 1], [1120, 8, .62], [2500, 9, .24], [330, 1.2, .3]]) mix(y, filter(x.slice(), 'band', fr, q, 0, HALF), g, 0, HALF);
  mix(y, shape(filter(filter(noise(n, midi, HALF), 'band', 2400, 1, 0, HALF), 'high', 900, .7, 0, HALF), () => 1), .16, 0, HALF);
  return finish(shape(y, t => 1 - Math.exp(-t * 6), HALF), .62, .02, .4, HALF);
}

/* Cellos and basses, short strokes. */
function cello(midi) {
  const f = hz(midi), n = .5, x = tape(n);
  for (const [c, ph] of [[-7, .1], [0, .6], [8, .3]]) mix(x, saw(n, () => f * 2 ** (c / 1200), ph));
  mix(x, noise(n, midi), .12);
  filter(filter(filter(x, 'low', 1500, .8), 'peak', 320, 1.2, 4), 'high', 45);
  return finish(shape(x, hit(.012, .62)), .75, .002, .08);
}

/* Celesta: small steel bars with a music-box edge. */
function celesta(midi) {
  const f = hz(midi), n = 2.3, x = tape(n);
  for (const [r, g, fall] of [[1, 1, 2.6], [2.003, .1, 1.4], [3.99, .4, .8], [6.4, .16, .3]]) if (f * r < 15000) mix(x, shape(sine(n, () => f * r), hit(.0015, fall)), g);
  mix(x, shape(filter(noise(.012, midi), 'band', 4200, 1), hit(.0005, .012)), .24);
  return finish(x, .7, .0008, .3);
}

/* Warm pad under the classroom. */
function pad(midi) {
  const f = hz(midi), n = 4.7, x = tape(n, HALF);
  for (const [c, ph] of [[-8, .2], [-2, .7], [5, .45], [1195, .1]]) mix(x, saw(n, t => f * 2 ** ((c + 3 * Math.sin(t * 1.1 + ph * 9)) / 1200), ph, HALF), c > 1000 ? .25 : 1, 0, HALF);
  filter(filter(x, 'low', 640, .8, 0, HALF), 'low', 1500, .7, 0, HALF);
  return finish(shape(x, t => 1 - Math.exp(-t * 2.6), HALF), .62, .03, .5, HALF);
}

function timpani(midi) {
  const f = hz(midi), n = 1.9, x = tape(n);
  for (const [r, g, fall] of [[1, 1, 2.2], [1.504, .55, 1.4], [1.98, .32, 1], [2.44, .2, .7], [2.9, .12, .4]]) mix(x, shape(sine(n, t => f * r * (1 + .02 * Math.exp(-t * 30))), hit(.003, fall)), g);
  mix(x, shape(filter(noise(.09, midi), 'low', 900), hit(.001, .09)), .7);
  return finish(x, .85, .001, .25);
}

/* Frame drum and friends */
const doum = () => { const x = shape(sine(.5, t => 78 + 55 * Math.exp(-t * 38)), hit(.002, .5)); mix(x, shape(filter(noise(.05, 4), 'low', 700), hit(.001, .05)), .4); return finish(x, .85, .001, .05); };
const tek = () => { const x = shape(filter(noise(.14, 8), 'band', 1900, 1.1), hit(.0006, .13)); mix(x, shape(sine(.08, () => 430), hit(.001, .07)), .35); return finish(x, .7, .0004, .02); };
const shaker = () => finish(shape(filter(filter(noise(.09, 12), 'high', 5200), 'low', 11000), t => Math.min(1, t / .018) * Math.exp(-Math.max(0, t - .018) * 60)), .6, .001, .01);
const clock = (f, seed) => { const x = shape(filter(noise(.05, seed), 'band', f, 9), hit(.0004, .05)); mix(x, shape(sine(.05, () => f * .52), hit(.0006, .03)), .35); return finish(x, .7, .0003, .01); };

/** name → { rate, at: { midi: samples } }. Drums have a single entry, 0. */
export const INSTRUMENTS = {
  bouzouki: [RATE, bouzouki, [57, 62, 66, 70, 74, 78, 82]], guitar: [RATE, guitar, [50, 55, 60, 65, 70]], bass: [RATE, bass, [31, 36, 41, 46]],
  flute: [RATE, flute, [65, 70, 75, 80]], choir: [HALF, choir, [53, 58, 63, 68, 73]], cello: [RATE, cello, [36, 41, 46, 51]],
  celesta: [RATE, celesta, [69, 75, 81, 87]], pad: [HALF, pad, [48, 53, 58, 63]], timpani: [RATE, timpani, [38, 45]],
  doum: [RATE, doum, [0]], tek: [RATE, tek, [0]], shaker: [RATE, shaker, [0]], tick: [RATE, () => clock(2350, 21), [0]], tock: [RATE, () => clock(1750, 22), [0]]
};
