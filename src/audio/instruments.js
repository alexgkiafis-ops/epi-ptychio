/* How the band is made. Each instrument is recorded at a few pitches, and the nearest one is bent to the note.
   What each one can play, and how long it rings: band.js. */
import { RATE, TAU, filter, finish, hiss, hit, hz, mix, noise, ring, saw, shape, sine, string, sweep, tape, turn, wave } from './dsp.js';
import { SWELL } from './yard.js';

const HALF = RATE / 2;
/* A sound with nothing above 9 kHz needs only half the numbers. */
const half = x => { filter(filter(x, 'low', 9000), 'low', 9000); return x.filter((_, i) => i % 2 === 0); };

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
  mix(x, ring(n, [[2, .62, 1.3], [3, .36, .8], [4, .2, .5], [5, .1, .35], [6, .05, .25]].map(([k, g, fall]) => [f * k, g, fall]), .004));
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
  const f = hz(midi), n = 2.3, x = ring(n, [[1, 1, 2.6], [2.003, .1, 1.4], [3.99, .4, .8], [6.4, .16, .3]].filter(([r]) => f * r < 15000).map(([r, g, fall]) => [f * r, g, fall]), .0015);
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

/* ---------- For the places ---------- */

/* An instrument that can hold a note is a short beginning, played once, and one stretch that goes round for as long as the note
   lasts. Everything in that stretch has to fit a whole number of times, so every frequency is nudged by less than a hair: fit(Hz). */
function held(midi, { rise = .25, round = 1, top = .7, rate = HALF }, make) {
  const f = hz(midi), N = Math.round(Math.round(f * round) / f * rate), T = N / rate, A = Math.round(rise * rate), x = make(f, v => Math.round(v * T) / T, (A + N) / rate, rate);
  /* What breathes at random does not fit: the last moments lean towards what comes before the stretch. */
  const m = Math.round(.03 * rate);
  for (let i = 0; i < m; i++) { const u = i / m; x[A + N - m + i] = x[A + N - m + i] * (1 - u) + x[A - m + i] * u; }
  let peak = 1e-9;
  for (let i = 0; i < A + N; i++) peak = Math.max(peak, Math.abs(x[i]));
  const out = x.slice(0, A + N);
  for (let i = 0; i < out.length; i++) out[i] *= top / peak * Math.min(1, i / (.002 * rate));
  out.loop = [A / rate, (A + N) / rate];
  return out;
}
const rise = tau => t => 1 - Math.exp(-t / tau);
const add = (x, y, g, rate) => mix(x, y, g, 0, rate);
/** Several players on one note: [cents, gain, vibrato in Hz, how deep]. over: strength of the k-th overtone.
    One of them leads. Equals would cancel each other out now and then, and the note would come and go. */
function together(f, fit, n, rate, players, over, bend = () => 1) {
  const x = tape(n, rate), top = Math.min(rate * .45, 9000);
  players.forEach(([cents, g, v = 1, deep = 0], i) => {
    const w = fit(f * 2 ** (cents / 1200)), vib = fit(v), t0 = turn(Array.from({ length: Math.max(1, Math.floor(top / w)) }, (_, k) => over(k + 1)), i * 17 + Math.round(f));
    add(x, wave(n, t => w * bend(t) * (1 + deep * Math.sin(TAU * vib * t + i * 2.1)), t0, (i * .37) % 1, rate), g, rate);
  });
  return x;
}

/* Accordion: two reeds that do not quite agree, a deeper one behind them, and the squeeze of the bellows. */
const accordion = midi => held(midi, {}, (f, fit, n, rate) => {
  const x = together(f, fit, n, rate, [[0, 1], [13, .62], [-1200, .5]], k => k ** -.9), beat = fit(5);
  filter(filter(filter(filter(x, 'low', 4200, .7, 0, rate), 'peak', 950, 1.1, 4, rate), 'peak', 2500, 1.4, 5, rate), 'high', 140, .7, 0, rate);
  return shape(x, t => rise(.022)(t) * (1 + .05 * Math.sin(TAU * beat * t)), rate);
});
/* Clarinet of the village: hollow (every second overtone is nearly missing), slides into the note, trembles once it is there. */
const clarinet = midi => held(midi, { rise: .5 }, (f, fit, n, rate) => {
  const w = fit(f), v = fit(5.4), slide = t => 2 ** (-1.1 / 12 * Math.exp(-t / .035)), here = t => Math.min(1, Math.max(0, t - .12) / .3), g = [1, .05, .62, .07, .4, .1, .24, .09, .13, .06, .07, .04, .04];
  /* It opens up from a dull start: a pure tone and the full one change places. */
  const at = t => w * slide(t) * (1 + .0055 * here(t) * Math.sin(TAU * v * t)), x = shape(wave(n, at, turn(g.slice(0, Math.floor(rate * .45 / f)), midi), 0, rate), t => 1 - .75 * Math.exp(-t / .045), rate);
  add(x, shape(wave(n, at, turn([1], midi), 0, rate), t => Math.exp(-t / .045), rate), .6, rate);
  add(x, shape(filter(noise(n, midi, rate), 'band', Math.min(f * 3, 5000), 1.2, 0, rate), t => .05 + .4 * Math.exp(-t / .03), rate), .5, rate);
  return shape(x, t => rise(.016)(t) * (1 + .07 * here(t) * Math.sin(TAU * v * t + .6)), rate);
});
/* Brass: three players, down to a tuba. It gets brighter as it gets louder, and that is the whole secret of brass. */
const brass = midi => held(midi, { rise: .45, round: 2 }, (f, fit, n, rate) => {
  const x = together(f, fit, n, rate, [[0, 1, 5, .0022], [-6, .36, 4.5, .003], [7, .36, 5.5, .003]], k => 1 / k, t => 1 - .014 * Math.exp(-t / .03));
  const y = sweep(x, 'low', t => Math.min(5200, Math.max(f, 105) * (1.4 + 4.6 * rise(.055)(t) + 2.6 * Math.exp(-(((t - .1) / .05) ** 2)))), .9, rate);
  return shape(filter(filter(y, 'peak', 1250, 1.2, 4, rate), 'high', Math.min(90, f * .8), .7, 0, rate), t => rise(.024)(t) * (.86 + .14 * Math.exp(-(((t - .12) / .07) ** 2))), rate);
});
/* A whole row of them, from the cellos to the violins, slow to speak. */
const strings = midi => held(midi, { rise: .5, round: 2 }, (f, fit, n, rate) => {
  const x = together(f, fit, n, rate, [[0, 1, 5.5, .0032], [-9, .3, 4.5, .004], [-4, .34, 5, .004], [6, .34, 6, .004], [11, .3, 4, .004]], k => 1 / k);
  filter(filter(filter(filter(x, 'low', 3400, .7, 0, rate), 'peak', 480, 1, 3, rate), 'peak', 1500, 1.2, 3, rate), 'high', Math.min(160, f * .8), .7, 0, rate);
  return shape(x, rise(.09), rate);
});
/* An organ that has seen better congregations: pipes, a click when the key goes down, a slow wobble. */
const organ = midi => held(midi, { rise: .2 }, (f, fit, n, rate) => {
  const x = together(f, fit, n, rate, [[0, 1]], k => [0, 1, .62, .36, .34, 0, .14, 0, .16][k] ?? 0), wob = fit(6);
  add(x, sine(n, () => fit(f / 2), rate), .35, rate);
  add(x, shape(filter(noise(.03, midi, rate), 'band', 2200, 1, 0, rate), hit(.001, .025), rate), .5, rate);
  return shape(x, t => rise(.012)(t) * (1 + .06 * Math.sin(TAU * wob * t)), rate);
});
/* Somebody whistles, far too calmly. */
const whistle = midi => held(midi, { rise: .5 }, (f, fit, n, rate) => {
  const w = fit(f), v = fit(5.2);
  let p = 0;
  const x = tape(n, rate);
  for (let i = 0; i < x.length; i++) { const t = i / rate, here = Math.min(1, Math.max(0, t - .15) / .3); p += TAU * w * 2 ** (-.9 / 12 * Math.exp(-t / .04)) * (1 + .009 * here * Math.sin(TAU * v * t)) / rate; x[i] = Math.sin(p) + .035 * Math.sin(2 * p); }
  add(x, filter(filter(noise(n, midi, rate), 'band', f, 5, 0, rate), 'band', f, 3, 0, rate), .5, rate);
  return shape(x, rise(.03), rate);
});

/* Lute of the island dances: deep pairs of strings on a big wooden belly, struck with a feather. */
function lute(midi) {
  const f = hz(midi), n = 1.7, x = tape(n);
  for (const [cents, gain, seed] of [[-2, 1, 11], [2.4, .9, 17], ...(midi < 58 ? [[1202, .55, 23]] : [])])
    mix(x, string(f * 2 ** (cents / 1200), n, { soft: .5, mute: .22, fall: 1.9 * (55 / midi) ** 1.5, pick: .2, seed: seed + midi }), gain);
  mix(x, shape(filter(noise(.03, midi), 'band', 1500, .8), hit(.001, .028)), .45);
  for (const [fr, q, g] of [[205, 1.4, 5], [410, 1.8, 4], [820, 1.6, 2]]) filter(x, 'peak', fr, q, g);
  return finish(filter(filter(x, 'high', 80), 'low', 4600), .8, .0005, .15);
}
/* Santouri: many strings to a note, hit with two little hammers and left to ring. */
function santouri(midi) {
  const f = hz(midi), n = 2, x = tape(n);
  for (const [cents, gain, seed] of [[-3, 1, 31], [0, .9, 37], [3.4, .9, 41]]) mix(x, string(f * 2 ** (cents / 1200), n, { soft: .12, mute: .07, fall: 3.2 * (66 / midi) ** 2, pick: .08, seed: seed + midi }), gain);
  mix(x, shape(filter(noise(.02, midi), 'band', 3000, 1), hit(.0006, .018)), .5);
  filter(filter(x, 'peak', 760, 1.4, 3), 'peak', 3400, 1.4, 3);
  return finish(filter(filter(x, 'high', 170), 'low', 8200), .75, .0004, .3);
}
/* Toy piano: little steel rods, each a hair out of tune, and the knock of a plastic key. */
function toypiano(midi) {
  const r = hiss(midi * 7), f = hz(midi) * 2 ** (r() * 7 / 1200), n = 1.3, x = ring(n, [[1, 1, 1.1], [2.01, .42, .7], [3.02, .1, .4], [4.17, .3, .35], [6.27, .2, .2], [9.1, .08, .09]].filter(([k]) => f * k < 16000).map(([k, g, fall]) => [f * k, g, fall]));
  mix(x, shape(filter(noise(.02, midi), 'band', 1900, 1.2), hit(.0004, .018)), .55);
  return finish(filter(x, 'high', 200), .7, .0004, .2);
}
/* Marimba: wood and air. */
function marimba(midi) {
  const f = hz(midi), n = .9, x = ring(n, [[1, 1, .85], [3.93, .3, .22], [9.4, .1, .07]].filter(([k]) => f * k < 16000).map(([k, g, fall]) => [f * k, g, fall]), .0014);
  mix(x, shape(filter(noise(.02, midi), 'band', 850, 1), hit(.0006, .02)), .5);
  return finish(x, .75, .0006, .15);
}
/* Church bells, but small enough to carry. */
function bells(midi) {
  const f = hz(midi), n = 3, x = ring(n, [[.5, .3, 3], [1, 1, 2.4], [1.19, .4, 1.6], [1.5, .22, 1.3], [2, .55, 1.4], [2.52, .18, .8], [3.01, .2, .6], [4.1, .12, .35]].map(([k, g, fall]) => [f * k, g, fall]), .0015);
  mix(x, shape(filter(noise(.02, midi), 'band', 2600, 1), hit(.0005, .016)), .35);
  return finish(x, .7, .0008, .4);
}
/* A bass with a grudge: a string pushed through an amplifier that cannot take it. */
function fuzz(midi) {
  const f = hz(midi), n = 1.6, x = string(f, n, { soft: .45, mute: .16, fall: 3.4, pick: .24, seed: midi });
  mix(x, shape(sine(n, () => f), hit(.004, 2.4)), .5);
  let top = 1e-9;
  for (const v of x) top = Math.max(top, Math.abs(v));
  for (let i = 0; i < x.length; i++) x[i] = Math.tanh(x[i] / top * 9 + .35) - .336;
  filter(filter(filter(filter(x, 'high', 45), 'low', 2100, .8), 'low', 3200), 'peak', 720, 1, 4);
  return finish(shape(x, hit(.002, 3)), .75, .001, .1);
}

const kick = () => { const x = shape(sine(.36, t => 50 + 120 * Math.exp(-t * 42)), hit(.0015, .36)); mix(x, shape(sine(.12, () => 185), hit(.001, .09)), .3); mix(x, shape(filter(noise(.02, 4), 'band', 2600, .8), hit(.0004, .012)), .4); return finish(x, .9, .0008, .05); };
const snare = () => { const x = tape(.24); mix(x, shape(sine(.16, t => 186 + 90 * Math.exp(-t * 60)), hit(.001, .13)), 1); mix(x, shape(filter(filter(noise(.24, 5), 'high', 1300), 'low', 8200), hit(.001, .19)), .8); return finish(x, .75, .0005, .03); };
const clap = () => { const x = tape(.26), n = filter(noise(.2, 6), 'band', 1250, 1.1); for (const [t, g] of [[0, .7], [.011, .8], [.023, 1]]) mix(x, shape(n.slice(0, 700), hit(.0006, .02)), g, t); mix(x, shape(n.slice(), hit(.001, .17)), .55, .026); return finish(x, .75, .0005, .03); };
const hat = () => { const x = shape(filter(noise(.07, 9), 'high', 7200), hit(.0006, .055)); mix(x, ring(.06, [[6870, .13, .045], [8410, .13, .045], [9790, .12, .04], [11700, .1, .035]], .0005)); return finish(x, .6, .0003, .01); };
const tom = () => { const x = shape(sine(.5, t => 104 + 60 * Math.exp(-t * 26)), hit(.002, .5)); mix(x, shape(sine(.2, t => 208 + 90 * Math.exp(-t * 26)), hit(.002, .16)), .35); mix(x, shape(filter(noise(.05, 3), 'low', 900), hit(.001, .05)), .4); return finish(x, .85, .001, .06); };
const wood = () => { const x = ring(.09, [[930, 1, .07], [1420, .5, .06], [2510, .33, .05]], .0006); mix(x, shape(filter(noise(.02, 2), 'band', 1800, 1), hit(.0004, .012)), .5); return finish(x, .7, .0004, .02); };
/* A tambourine with a skin: the hand, then the little plates after it. */
const tamb = () => { const x = tape(.3), r = hiss(8); mix(x, shape(sine(.1, t => 240 + 80 * Math.exp(-t * 50)), hit(.001, .08)), .45); for (let i = 0; i < 9; i++) mix(x, ring(.06, [[6100 + 900 * r(), 1, .05], [7900 + 900 * r(), .5, .05], [9600 + 700 * r(), .33, .05]], .0006), .3 * (1 - i * .08), .002 + .02 * i * (1 + .4 * r())); mix(x, shape(filter(noise(.2, 7), 'high', 6500), hit(.002, .16)), .35); return finish(x, .65, .0005, .04); };
function crash() {
  const n = 1.7, x = shape(filter(noise(n, 10), 'high', 3000), hit(.002, 1.7));
  mix(x, ring(n, [[2310, .1, 1], [3170, .12, 1], [4230, .12, 1], [5640, .1, 1], [7310, .08, 1]], .002));
  return finish(filter(x, 'low', 11000), .7, .0008, .3);
}
/* A cymbal that comes instead of going. It is loudest at its very end: SWELL seconds after it begins. */
const swell = () => { const x = sweep(noise(SWELL + .12, 14), 'band', t => 1500 + 5200 * (t / SWELL) ** 2, .5); return finish(shape(x, t => t < SWELL ? (t / SWELL) ** 2.6 : Math.exp(-(t - SWELL) * 50)), .6, .01, .02); };

/** name: [rate, make(midi), keys]. Drums have a single key, 0. An instrument that can hold a note leaves `loop` on its tape: [from, to] in seconds. */
export const INSTRUMENTS = {
  bouzouki: [RATE, bouzouki, [57, 62, 66, 70, 74, 78, 82]], guitar: [RATE, guitar, [50, 55, 60, 65, 70]], bass: [RATE, bass, [31, 36, 41, 46]],
  flute: [RATE, flute, [65, 70, 75, 80]], choir: [HALF, choir, [53, 58, 63, 68, 73]], cello: [RATE, cello, [36, 41, 46, 51]],
  celesta: [RATE, celesta, [69, 75, 81, 87]], pad: [HALF, pad, [48, 53, 58, 63]], timpani: [RATE, timpani, [38, 45]], doum: [RATE, doum, [0]],
  tek: [RATE, tek, [0]], shaker: [RATE, shaker, [0]], tick: [RATE, () => clock(2350, 21), [0]], tock: [RATE, () => clock(1750, 22), [0]],
  /* The places */
  accordion: [HALF, accordion, [50, 56, 62, 68, 74, 80]], clarinet: [HALF, clarinet, [54, 60, 66, 72, 78, 84]],
  brass: [HALF, brass, [34, 40, 46, 52, 58, 64, 70, 76]], strings: [HALF, strings, [38, 44, 50, 56, 62, 68, 74, 80]], organ: [HALF, organ, [37, 44, 51, 58, 65, 72, 79]],
  whistle: [HALF, whistle, [70, 76, 82, 88]], lute: [RATE, lute, [43, 49, 55, 61, 67, 73]], santouri: [RATE, santouri, [55, 61, 67, 73, 79]],
  toypiano: [RATE, toypiano, [65, 71, 77, 83, 89]], marimba: [RATE, marimba, [50, 57, 64, 71, 78]],
  bells: [HALF, midi => half(bells(midi)), [62, 69, 76]], fuzz: [RATE, fuzz, [28, 33, 38, 43, 48]], kick: [RATE, kick, [0]],
  snare: [RATE, snare, [0]], clap: [RATE, clap, [0]], hat: [RATE, hat, [0]], tom: [RATE, tom, [0]], wood: [RATE, wood, [0]], tamb: [RATE, tamb, [0]],
  crash: [RATE, crash, [0]], swell: [RATE, swell, [0]]
};
