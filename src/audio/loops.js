/* Long sounds that go round without a seam: the air of a place. The yard and the classroom have the first three.
   A place names the others in its AIR (docs/sound.md), and they are made only then. Half the usual numbers a second: nothing here is bright. */
import { RATE, TAU, crackle, filter, hiss, hit, loop, mix, noise, shape, sine, sweep, tape } from './kit.js';
import { makeVoice, voice } from './voice.js';

const LOW = RATE / 2;
const soft = (secs, seed) => noise(secs, seed, LOW), band = (x, f, q) => filter(x, 'band', f, q, 0, LOW), low = (x, f) => filter(x, 'low', f, .7, 0, LOW), high = (x, f) => filter(x, 'high', f, .7, 0, LOW), lay = (x, y, g, at = 0) => mix(x, y, g, at, LOW);
/* Tones with a whole number of cycles need no folding. */
const tones = (x, list) => { for (const [f, g] of list) lay(x, sine(x.length / LOW, () => f, LOW), g); return x; };
/* A slow wave that fits k times in n seconds, 0 to 1. */
const tide = (n, k, ph = 0) => t => .5 + .5 * Math.sin(t * TAU * k / n + ph);
/* Every second number, for things made at the full rate. */
const thin = x => filter(filter(x, 'low', 9000), 'low', 9000).filter((_, i) => i % 2 === 0);
const steady = (x, rms) => { let s = 0; for (const v of x) s += v * v; const g = rms / Math.sqrt(s / x.length + 1e-20); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };

export const LOOPS = {
  /* Wind in the pines, and the city far below. */
  yard: () => {
    const n = 13, turnk = k => t => Math.sin(t * TAU * k / 11), w = sweep(soft(n, 41), 'band', t => 520 + 190 * turnk(2)(t) + 110 * turnk(3)(t + 2), .7, LOW);
    shape(w, t => .55 + .3 * turnk(2)(t - .6) + .15 * turnk(4)(t), LOW);
    lay(w, high(low(soft(n, 43), 170), 40), 1.6);
    return [LOW, loop(w, 11, LOW)];
  },
  /* Four air conditioners, none of them well. */
  coolers: () => {
    const x = tones(steady(loop(band(soft(5, 47), 620, .6), 4, LOW), .21), [[100, .36], [200, .18], [300, .1], [49, .18], [148, .11]]);
    return [LOW, shape(x, t => 1 + .12 * Math.sin(t * TAU * 1.5), LOW)];
  },
  /* An empty room with a neon light. */
  room: () => [LOW, tones(loop(high(low(soft(7, 53), 240), 50), 6, LOW), [[100, .05], [300, .03], [500, .014]])],

  /* Under the ground: the stone hums on a few notes of its own, and something large breathes far away. */
  cave: () => {
    const n = 12, x = tape(n + 2, LOW);
    for (const [f, q, g, k, ph] of [[196, 14, .9, 2, 0], [262, 16, .6, 3, 2], [349, 18, .4, 1, 4], [131, 10, .9, 1, 1]]) lay(x, shape(band(band(soft(n + 2, f), f, q), f, q), t => .25 + .75 * tide(n, k, ph)(t), LOW), g * 4);
    lay(x, shape(band(soft(n + 2, 7), 700, .5), t => .5 + .5 * tide(n, 2, 3)(t), LOW), .05);
    return [LOW, loop(x, n, LOW)];
  },
  /* A hall full of machines: a hum, a fan, and a relay that keeps the time, two beats a second. */
  machines: () => {
    const n = 4, x = tones(steady(loop(band(soft(n + 1, 11), 900, .5), n, LOW), .1), [[50, .1], [100, .16], [200, .14], [300, .1], [350, .05], [600, .04]]);
    shape(x, t => .85 + .15 * Math.sin(t * TAU * 6), LOW);
    for (let i = 0; i < n * 2; i++) lay(x, shape(band(soft(.05, i + 3), i % 2 ? 1300 : 1750, 2.5), hit(.0008, .04), LOW), i % 4 ? 1.6 : 2.4, i / 2 + .02);
    return [LOW, x];
  },
  /* Crickets, each with its own pitch and its own opinion about when to start. */
  night: () => {
    const n = 9, x = tape(n + 1, LOW), r = hiss(5);
    for (const [f, every, g] of [[4180, .62, 1], [4530, .81, .6], [3890, 1.13, .45], [4870, .7, .3]])
      for (let t = .1 + .3 * Math.abs(r()); t < n + .8; t += every * (1 + .05 * r())) for (let p = 0; p < 4; p++) lay(x, shape(sine(.022, () => f, LOW), u => Math.sin(Math.PI * Math.min(1, u / .022)) ** 2, LOW), g * (.7 + .1 * p), t + p * .034);
    lay(x, shape(band(soft(n + 1, 17), 420, .6), t => .5 + .5 * tide(n, 1)(t), LOW), .22);
    return [LOW, loop(x, n, LOW)];
  },
  /* Two waves come in, and one of them is bigger. */
  sea: () => {
    const n = 12, wave = t => { const u = (t % 6) / 6, big = t % 12 < 6 ? 1 : .7; return big * (u < .3 ? (u / .3) ** 2 : Math.exp(-(u - .3) * 4.2)); };
    const x = sweep(soft(n + 1.5, 23), 'low', t => 380 + 2300 * wave(t), .6, LOW);
    shape(x, t => .16 + wave(t), LOW); lay(x, shape(high(soft(n + 1.5, 29), 3200), t => wave(t - .25) ** 2, LOW), .3);
    return [LOW, loop(high(x, 60), n, LOW)];
  },
  /* A room full of others: many throats, no words. Every syllable has a pitch of its own, or it would be a choir. */
  crowd: () => {
    const n = 8, x = tape(n + 1.5), r = hiss(77), at = (y, g, t, rate) => { const o = Math.round(t * RATE); for (let i = 0; i * rate < y.length - 1 && o + i < x.length; i++) { const p = i * rate, k = p | 0; x[o + i] += g * (y[k] + (y[k + 1] - y[k]) * (p - k)); } };
    for (const pitch of [.6, .72, .85, 1.1, 1.25, 1.5]) {
      const vowels = Object.values(makeVoice(voice({ pitch, rough: .2, len: .17 })));
      for (let t = -.3 * Math.abs(r()); t < n + 1.3;) { const g = .3 + .7 * Math.abs(r()), up = 1 + .12 * r(), words = 3 + 6 * Math.abs(r()); for (let s = 0; s < words && t < n + 1.3; s++, t += .12 + .05 * r()) if (t > 0) at(vowels[Math.floor(Math.abs(r()) * 4.99)], g, t, up * (1.1 - .2 * s / words) * (1 + .06 * r())); t += .45 * Math.abs(r()); }
    }
    return [LOW, loop(lay(filter(thin(x), 'low', 2100, .7, 0, LOW), low(soft(n + 1.5, 31), 420), .3), n, LOW)];
  },
  /* High up, with nothing in the way. */
  wind: () => {
    const n = 12, x = sweep(soft(n + 2, 61), 'band', t => 460 + 260 * tide(n, 2)(t) + 170 * tide(n, 5, 1)(t), 5, LOW);
    shape(x, t => .3 + .7 * tide(n, 3, 2)(t), LOW); lay(x, shape(band(soft(n + 2, 67), 260, .5), t => .5 + .5 * tide(n, 1, 4)(t), LOW), .5);
    return [LOW, loop(x, n, LOW)];
  },
  rain: () => {
    const n = 7, x = filter(high(soft(n + 1, 71), 1100), 'low', 6500, .6, 0, LOW);
    lay(x, thin(crackle(n + 1, 85, 2600, 5)), 1.5); lay(x, low(soft(n + 1, 73), 320), .5);
    return [LOW, loop(x, n, LOW)];
  },
  fire: () => {
    const n = 8, x = shape(low(soft(n + 1, 83), 260), t => .7 + .3 * tide(n, 5)(t) * tide(n, 3, 1)(t), LOW);
    lay(x, band(soft(n + 1, 89), 520, .6), .06); lay(x, thin(crackle(n + 1, 14, 1700, 9)), 2.2); lay(x, thin(crackle(n + 1, 2.5, 800, 4)), 3.4);
    return [LOW, loop(x, n, LOW)];
  }
};
