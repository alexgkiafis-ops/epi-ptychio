/* What the mountain sounds like (docs/places/mountain.md, 4). Everything a floor needs is the coast's own (FLOOR, coast/sounds.js): a is the low A, b the
   high D, on every machine. New here, each for game.sound(name, { x, z }):
     c d         the other two letters: c is wood, an E between them, d a small high bell     push pop    a weight goes into the stack: a thud, and the same higher
     rule        a cut stone is drawn over stone          word    the last μη τερματικό is gone: three quick strokes of a chisel
     car         a lift goes one storey: the winch, and it sets down      gate   the gate of a lift slides open       free    2 s: the stuck car lets go, and lands
     lift        see coast: something is taken up         works   4 s: the great lift comes to life, D major    cable   5 s: the cable car starts
     chisel      Despo strikes once                       brake   the cabin stops with a jerk
     glint telescope question print lever   as on the coast
   Music: calm from the start, and a layer for each lift that works again: hoist shafts lift cable. By itself: wind between rocks. */
import { RATE, creak, filter, finish, hit, hz, latch, mix, noise, note, ring, shape, tape, takes, thump, whoosh } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { EFFECTS as COAST, FLOOR, LOUD as COAST_LOUD } from '../coast/sounds.js';

const puff = (len, f, q, fall, seed) => shape(filter(noise(len, seed), 'band', f, q), hit(.002, fall)), E4 = hz(64), A5 = hz(81);
const shared = Object.fromEntries(['glint', 'telescope', 'question', 'print'].map(n => [n, COAST[n]]));
const thud = (f, k) => { const x = tape(.7); mix(x, thump(f, .22, k), 1); mix(x, ring(.4, [[f * 3.1, .5, .18], [f * 5.7, .25, .09]], .001), .45, .01); return mix(x, puff(.09, f * 7, .9, .05, k), .4); };
const stroke = (x, at, g, k = 0) => { mix(x, ring(.12, [[2350 + 120 * k, .7, .05], [4100 + 90 * k, .4, .03]], .0004), .5 * g, at); mix(x, puff(.06, 3000, .8, .03, k + 2), .5 * g, at); return x; };

export const EFFECTS = {
  ...FLOOR.EFFECTS, ...shared,
  c: () => takes(2, k => { const x = ring(.6, [[E4, 1, .4], [E4 * 2.8, .35, .1], [E4 * 5.2, .15, .04]], .0008); mix(x, thump(210, .08, k), .5); return finish(x, .75, .0005, .1); }),
  d: () => takes(2, k => { const x = ring(.8, [[A5, 1, .6], [A5 * 2.01, .35, .3], [A5 * 3.9, .15, .1]], .0006); mix(x, latch(k + 3), .25); return finish(x, .7, .0005, .1); }),
  push: () => takes(2, k => finish(thud(84, k + 1), .85, .0006, .1)), pop: () => takes(2, k => finish(thud(134, k + 4), .75, .0006, .1)),
  rule: () => takes(2, k => { const x = tape(.8); mix(x, shape(filter(noise(.5, k + 7), 'band', 620, .7), t => Math.min(1, t / .06) * Math.max(0, 1 - t / .5)), .9); mix(x, creak(.4, 40, 24, k + 3), .3); mix(x, thump(120, .12, k), .8, .48); return finish(x, .6, .002, .1); }),
  word: () => { const x = tape(.9); [0, .13, .26].forEach((t, i) => stroke(x, t, 1 - .15 * i, i)); mix(x, note('santouri', 'D5', .6), .4, .3); return finish(x, .6, .0005, .1); },
  chisel: () => takes(2, k => finish(stroke(tape(.3), 0, 1, k), .5, .0004, .05)),
  car: () => takes(2, k => { const x = tape(1.1); mix(x, creak(.75, 26, 40, k + 5), .5); mix(x, shape(filter(noise(.8, k + 9), 'low', 300, .7), t => Math.min(1, t / .1) * Math.max(0, 1 - t / .8)), .7); mix(x, thump(74, .2, k + 2), 1, .78); mix(x, latch(k + 1), .35, .8); return finish(x, .75, .002, .1); }),
  gate: () => { const x = tape(.9); mix(x, whoosh(.55, 700, 1700, 3), .3); for (let i = 0; i < 5; i++) mix(x, latch(i + 2), .3, .07 + i * .09); mix(x, thump(150, .1, 4), .7, .58); return finish(x, .6, .001, .1); },
  free: () => { const x = tape(2.2); mix(x, thump(60, .3, 2), 1); mix(x, creak(1, 16, 60, 6), .7, .15); for (const [i, t] of [1.2, 1.32].entries()) mix(x, thump(92, .2, i + 3), .9 - .4 * i, t); mix(x, note('santouri', 'A4', .8), .3, 1.35); mix(x, note('santouri', 'D5', .8), .3, 1.5); return finish(x, .85, .001, .2); },
  works: () => { const x = tape(4); mix(x, creak(1, 12, 34, 5), .6); mix(x, shape(filter(noise(3.4, 8), 'low', 260, .7), t => Math.min(1, t / .9) * Math.min(1, (3.4 - t) / 1)), .8); ['D4', 'A4', 'D5', 'F#5', 'A5'].forEach((n, i) => mix(x, note('santouri', n, 1.6), .34, 1 + i * .24)); return finish(x, .85, .003, .5); },
  cable: () => { const x = tape(5); mix(x, thump(66, .3, 3), 1); mix(x, whoosh(3.6, 90, 420, 9), .5, .2); mix(x, shape(filter(noise(4.4, 11), 'band', 420, .6), t => Math.min(1, t / 1.2) * Math.min(1, (4.4 - t) / 1.4)), .7, .2); for (let i = 0; i < 6; i++) mix(x, latch(i), .3, .9 + i * .62); return finish(x, .7, .003, .7); },
  brake: () => { const x = tape(.9); mix(x, whoosh(.35, 1800, 500, 5), .5); mix(x, thump(78, .24, 3), 1, .22); mix(x, creak(.4, 30, 12, 4), .5, .3); return finish(x, .8, .001, .1); }
};
export const LOUD = { ...FLOOR.LOUD, ...Object.fromEntries(Object.keys(shared).map(n => [n, COAST_LOUD[n]])), a: FLOOR.LOUD?.a ?? .8, b: FLOOR.LOUD?.b ?? .8, c: .7, d: .6, push: 1, pop: .85, rule: .7, word: .6, chisel: .4, car: .7, gate: .6, free: 1.1, works: 1.2, cable: 1.1, brake: .9 };
export const AIR = { echo: .22, beds: [{ name: 'wind', loud: .6 }] };

/* Slow, and low: a tsampouna is far away, so the accordion holds one note under it. The tune answers the one of the coast a fifth lower. */
export const SCORE = piece({
  name: 'mountain', key: 'D', tempo: 76,
  parts: {
    A: { chords: 'D | Bm | G | A | D | G | A | D',
      tune: 'D5:1.5 A4:.5 F#4:2 | B4:1 D5:1 F#5:2 | G5:1 F#5:1 D5:1 B4:1 | A4:3 r:1 | D5:1.5 A4:.5 F#5:2 | G5:1 F#5:.5 E5:.5 D5:2 | E5:1 D5:1 A4:1 E5:1 | D5:3 r:1',
      second: 'F#4:4 | F#4:4 | G4:4 | E4:4 | F#4:4 | G4:4 | E4:4 | F#4:4' },
    B: { chords: 'G | D | Bm | A | G | D | A | D',
      tune: 'r:1 B4:1 D5:1 G5:1 | F#5:2 D5:2 | r:1 B4:1 D5:1 F#5:1 | A5:3 r:1 | G5:1.5 F#5:.5 D5:2 | A4:1 D5:1 F#5:2 | E5:1 F#5:1 E5:1 A4:1 | D5:3 r:1',
      second: 'D5:4 | A4:4 | D5:4 | E5:4 | B4:4 | A4:4 | E4:4 | F#4:4' }
  },
  form: 'A B',
  layers: {
    calm: { tune: 'flute', chords: 'guitar broken', bass: { play: 'bass slow', loud: .7 } },
    hoist: { loud: .45, second: 'accordion' }, shafts: { loud: .5, second: 'santouri' },
    lift: { loud: .5, chords: 'guitar off', drums: { play: 'clock', loud: .6 } }, cable: { loud: .55, chords: 'accordion rolling', drums: { play: 'shaker', loud: .6 } }
  }
});
