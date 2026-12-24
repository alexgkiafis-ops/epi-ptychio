/* What the plain sounds like (docs/places/plain.md, 3). Everything a floor or a rail needs is the coast's own (FLOOR, coast/sounds.js): a is the low A,
   b the high D, on every machine. New here, each for game.sound(name, { x, z }):
     signal      the arm of the signal falls and its lamp turns green         junction   the points of the switch go over, with a clank
     couple      a wagon takes hold of the one before it: short, because its letter sounds with it
     whistle     the train of the yard, two notes        train   7 s: steam, the wheels take up, a longer whistle       mills   4 s: sails and wood
     wings       five pigeons, one after the other       tile    one sign on the board        glint telescope question print   as on the coast
   Music: calm from the start, and a layer for every thing that works again: signal board switch mills train. The train brings its own beat.
   By itself: wind in the ears, and crickets. */
import { RATE, TAU, crackle, creak, filter, finish, hit, hz, latch, loop, mix, noise, note, ring, shape, sine, sweep, tape, thump, whoosh } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { EFFECTS as COAST, FLOOR, LOUD as COAST_LOUD } from '../coast/sounds.js';

const QUARTER = RATE / 4, puff = (len, f, q, fall, seed) => shape(filter(noise(len, seed), 'band', f, q), hit(.004, fall));
const pipe = (secs, notes, g = 1) => { const x = tape(secs); for (const m of notes) for (const [k, l] of [[1, 1], [2, .3], [3, .12]]) mix(x, shape(sine(secs, t => hz(m) * k * (1 + .004 * Math.sin(TAU * 5.5 * t))), t => Math.min(1, t / .07) * Math.min(1, (secs - t) / .16)), .3 * l * g); mix(x, shape(filter(noise(secs, 4), 'band', 1900, 1.2), t => Math.min(1, t / .05) * Math.min(1, (secs - t) / .12)), .16); return x; };
const shared = Object.fromEntries(['glint', 'telescope', 'question', 'print'].map(n => [n, COAST[n]]));

export const EFFECTS = {
  ...FLOOR.EFFECTS, ...shared,
  signal: () => { const x = tape(1.3); mix(x, creak(.35, 34, 90, 12), .4); mix(x, latch(4), .7, .32); mix(x, thump(120, .18, 3), .8, .34); for (const [m, t] of [[69, .42], [74, .56]]) mix(x, ring(.7, [[hz(m), 1, .6], [hz(m) * 2.76, .14, .2]], .003), .6, t); return finish(x, .7, .0006, .15); },
  junction: () => { const x = tape(1.2); mix(x, creak(.4, 22, 60, 9), .5); for (const [t, g] of [[.4, 1], [.52, .5], [.6, .25]]) { mix(x, thump(92, .22, t * 20), g, t); mix(x, ring(.4, [[523, .6, .2], [1187, .4, .1], [2210, .2, .05]], .0008), .5 * g, t); } return finish(x, .85, .0006, .15); },
  couple: () => { const x = tape(.45); mix(x, latch(6), .8); mix(x, thump(130, .1, 4), .8, .04); mix(x, ring(.3, [[392, .5, .14], [911, .4, .08], [1730, .2, .04]], .0008), .5, .05); return finish(x, .6, .0005, .06); },
  whistle: () => { const x = tape(1.1); mix(x, pipe(.28, [69, 74, 78]), 1); mix(x, pipe(.6, [69, 74, 78]), 1, .38); return finish(x, .6, .002, .1); },
  train: () => {
    const x = tape(7); let t = 1.5, gap = .85;
    mix(x, pipe(1.2, [62, 69, 74]), .9);
    for (let i = 0; t < 6.7; i++) { const g = Math.min(1, .5 + i * .06); mix(x, puff(.3, 520, .7, .16, i + 2), g, t); mix(x, thump(70, .14, i), g * .6, t); if (i > 4) for (const d of [0, .07]) mix(x, ring(.08, [[810, .5, .04], [1650, .3, .025]], .0006), .28, t + gap / 2 + d); t += gap; gap = Math.max(.26, gap * .9); }
    return finish(x, .85, .002, .7);
  },
  mills: () => { const x = tape(4); mix(x, creak(1.2, 14, 40, 5), .7); mix(x, creak(.9, 18, 46, 8), .5, 1.4); for (let i = 0; i < 6; i++) mix(x, whoosh(.6, 260, 900, i + 3), .5, .7 + i * .52); mix(x, note('santouri', 'D5', 1.6), .3, 2.2); mix(x, note('santouri', 'A5', 1.4), .3, 2.5); return finish(x, .6, .004, .5); },
  wings: () => { const x = tape(2.6); for (let b = 0; b < 5; b++) for (let i = 0; i < 5; i++) mix(x, puff(.07, 900 + 60 * i, .8, .05, b * 7 + i), .7 - .08 * i, b * .42 + i * .075); return finish(x, .5, .001, .1); },
  tile: () => { const x = tape(.22); mix(x, latch(5), .5); mix(x, thump(420, .05, 3), .7); mix(x, crackle(.05, 200, 3800, 2), .3); return finish(x, .5, .0005, .04); }
};
export const LOUD = { ...FLOOR.LOUD, ...Object.fromEntries(Object.keys(shared).map(n => [n, COAST_LOUD[n]])), signal: .9, junction: 1, couple: .6, whistle: .8, train: 1.2, mills: .9, wings: .6, tile: .5 };

export const LOOPS = {
  /* Dry ears against each other, in long slow gusts */
  wheat: () => { const n = 8, x = tape(n + 1, QUARTER); mix(x, shape(filter(noise(n + 1, 21, QUARTER), 'band', 2400, .5, QUARTER), t => .35 + .3 * Math.sin(TAU * 2 * t / n) + .15 * Math.sin(TAU * 5 * t / n + 1), QUARTER), .8, 0, QUARTER); return [QUARTER, loop(x, n, QUARTER)]; }
};
export const AIR = { echo: .1, beds: [{ name: 'wind', loud: .5 }, { name: 'wheat', loud: .5 }] };

/* A harmonica is a flute with an accordion behind it here. The tune answers the one of the coast: A D F# E, at the pace of somebody who walks beside rails. */
export const SCORE = piece({
  name: 'plain', key: 'D', tempo: 92,
  parts: {
    A: { chords: 'D | G | D | A | D | G | A | D',
      tune: 'A4:1 D5:1 F#5:1.5 E5:.5 | D5:1 B4:1 G4:2 | A4:1 D5:1 F#5:1 A5:1 | E5:3 r:1 | F#5:1.5 E5:.5 D5:1 A4:1 | B4:1 D5:1 G5:2 | E5:1 D5:1 A4:1 E5:1 | D5:3 r:1',
      second: 'F#4:4 | G4:4 | F#4:4 | E4:4 | F#4:4 | G4:4 | E4:4 | F#4:4' },
    B: { chords: 'Bm | G | D | A | G | D | A | D',
      tune: 'r:1 F#5:1 A5:1.5 F#5:.5 | G5:1 D5:1 B4:2 | r:1 D5:1 A5:1.5 F#5:.5 | E5:3 r:1 | G5:1 D5:1 A5:1 G5:1 | F#5:1 D5:1 A4:2 | E5:1 A4:1 D5:1 E5:1 | D5:3 r:1',
      second: 'D5:4 | D5:4 | A4:4 | A4:4 | B4:4 | A4:4 | E4:4 | F#4:4' }
  },
  form: 'A B',
  layers: {
    calm: { tune: 'flute', chords: 'guitar broken', bass: { play: 'bass slow', loud: .7 } },
    signal: { loud: .45, second: 'accordion' },
    board: { loud: .5, chords: 'guitar off', drums: { play: 'shaker', loud: .6 } },
    switch: { loud: .5, bass: 'bass walk', drums: { play: 'clock', loud: .6 } },
    mills: { loud: .5, second: 'santouri' },
    train: { loud: .55, chords: 'accordion rolling', drums: { kick: 'x.x.x.x.', hat: 'xoxoxoxo' } }
  }
});
