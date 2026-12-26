/* What the plain sounds like (docs/places/plain.md, 5). Everything a machine on the ground needs is the coast's own (FLOOR, coast/sounds.js): a is the low A, b the high D, on every machine. The
   real train says the same two notes: a wagon of goods is a heavy coupling, a coach a small bell. New here, each for game.sound(name, { x, z }):
     THE TRAIN    wagon-a  wagon-b   one of them passes the signal          chuff   a quarter turn of its wheels       steam   before it moves        clank   a coupling takes up its slack
                  brake   it slows down        brakes   it brakes hard, before the red light       jolt   all of it bumps together           rest    it stands, and breathes out
                  doors   of the coach         engine   its whistle: three notes, 1.6 s            train  7 s: it sets off, for land/ride.js
     THE STATION  whistle-lena   the whistle of the station mistress, with a pea in it      signal   an arm of the signal falls, and its lamp turns      junction   the blades of the switch go over
                  crane  it turns with a stone          stone   and sets it down            bell   over the telegraph, two seconds               tape    its ribbon, type by type
                  tile   one sign is written            whistle   the little engines behind the four lines, and couple   a wagon more behind one of them
     THE SILO     sack-slide  it comes down the chute   sack-drop   and lies there          sack-load   into the wagon             pebble   into the box of wood       mills   4 s: sails and wood
     THE GROUND   chalk   a drawing is copied, 4.6 s: strokes, long and short
     THE WHEAT    step-straw   a foot in it (world.surface)      brush   half a metre through it: one after the other is a rustle as fast as he goes, and none when he stands
                  swish   somebody comes down in it             lark    a bird starts up before him
     As on the coast: telegraph (somebody taps) glint telescope question print
   Music: calm from the start, and a layer for every thing that works again: signal board switch mills. train: from the moment it leaves, its wheels are the beat.
   By itself: wind in the ears, and what sings in the trees in the evening. */
import { RATE, TAU, crackle, creak, filter, finish, hit, hz, latch, loop, mix, noise, note, ring, shape, sine, step, sweep, takes, tape, thump, whoosh, wing } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { LOOPS as EVENING, EFFECTS as COAST, FLOOR, LOUD as COAST_LOUD } from '../coast/sounds.js';

const QUARTER = RATE / 4, puff = (len, f, q, fall, seed) => shape(filter(noise(len, seed), 'band', f, q), hit(.004, fall)), clink = (f, g = 1, fall = .16) => ring(.3, [[f, .6 * g, fall], [f * 2.33, .4 * g, fall * .6], [f * 4.4, .2 * g, fall * .3]], .0008);
/** Air through pipes, all at once. */
const pipe = (secs, notes, g = 1) => { const x = tape(secs); for (const m of notes) for (const [k, l] of [[1, 1], [2, .3], [3, .12]]) mix(x, shape(sine(secs, t => hz(m) * k * (1 + .004 * Math.sin(TAU * 5.5 * t))), t => Math.min(1, t / .07) * Math.min(1, (secs - t) / .16)), .3 * l * g); mix(x, shape(filter(noise(secs, 4), 'band', 1900, 1.2), t => Math.min(1, t / .05) * Math.min(1, (secs - t) / .12)), .16); return x; };
/** Iron on iron that would like to go on: a thin note that wavers and sinks. */
const squeal = (secs, f, seed) => { const at = t => f * (1 - .16 * t / secs) * (1 + .012 * Math.sin(TAU * 23 * t + seed)), x = sine(secs, at); mix(x, sine(secs, t => at(t) * 2.02), .4); mix(x, filter(noise(secs, seed), 'band', f * 1.4, 3), .7); return shape(x, t => Math.min(1, t / .12) * Math.min(1, (secs - t) / .25) * (.7 + .3 * Math.sin(TAU * 11 * t))); };
const shared = Object.fromEntries(['telegraph', 'glint', 'telescope', 'question', 'print'].map(n => [n, COAST[n]]));

export const EFFECTS = {
  ...FLOOR.EFFECTS, ...shared,
  /* ---------- The train ---------- */
  'wagon-a': () => takes(2, k => { const x = tape(1.1); mix(x, thump(74, .3, k), 1); mix(x, thump(118, .16, k + 4), .7, .06); mix(x, clink(330 + 9 * k, .8, .3), .7, .02); mix(x, ring(1, [[hz(57), .8, .7], [hz(45), .7, .6]], .004), .6, .03); return finish(x, .8, .0006, .12); }),
  'wagon-b': () => takes(2, k => { const x = tape(1.2); for (const [t, g] of [[0, 1], [.13, .55]]) mix(x, ring(1, [[hz(74), 1, .8], [hz(74) * 2.76, .3, .3], [hz(74) * 5.4, .12, .12], [hz(86) * 1.003, .2, .5]], .0008), .7 * g, t); mix(x, thump(150, .08, k), .3); return finish(x, .6, .0006, .15); }),
  chuff: () => takes(4, k => { const x = tape(.34); mix(x, puff(.3, 430 + 45 * k, .7, .15, k * 7), 1); mix(x, puff(.12, 1700, .8, .06, k * 9), .3); mix(x, thump(66 + 3 * k, .12, k), .6); return finish(x, .6, .002, .06); }),
  steam: () => { const n = 1.3, x = tape(n); mix(x, shape(sweep(noise(n, 8), 'band', t => 5200 - 2400 * t, .7), t => Math.min(1, t / .05) * Math.exp(-t * 2.6))); mix(x, shape(filter(noise(n, 5), 'band', 900, .8), t => Math.min(1, t / .1) * Math.exp(-t * 3)), .4); return finish(x, .5, .003, .2); },
  clank: () => takes(4, k => { const x = tape(.5); mix(x, thump(96 + 7 * k, .14, k), .8); mix(x, clink(392 + 21 * k), .8, .012); mix(x, latch(k), .4, .04); return finish(x, .6, .0006, .08); }),
  brake: () => { const x = tape(1.3); mix(x, squeal(1.1, 1480, 3), .5); mix(x, shape(filter(noise(1.2, 6), 'low', 500), t => Math.min(1, t / .1) * Math.exp(-t * 2)), .5); return finish(x, .4, .004, .2); },
  brakes: () => { const x = tape(2); mix(x, squeal(1.7, 1760, 3), .8); mix(x, squeal(1.5, 1190, 5), .6, .1); for (let i = 0; i < 9; i++) mix(x, thump(82, .1, i), .5 - .04 * i, .1 + i * .15); mix(x, shape(filter(noise(1.8, 6), 'low', 620), t => Math.min(1, t / .05) * Math.exp(-t * 1.6)), .6); return finish(x, .75, .003, .25); },
  jolt: () => takes(2, k => { const x = tape(.9); for (const [i, t] of [0, .09, .16, .22].entries()) { mix(x, thump(62 + 9 * i, .3, i + k), 1 - .2 * i, t); mix(x, clink(300 + 60 * i + 11 * k), .7 - .12 * i, t + .01); } return finish(x, .8, .0006, .15); }),
  rest: () => { const n = 1.5, x = tape(n); mix(x, shape(sweep(noise(n, 11), 'band', t => 2600 - 1300 * t, .8), t => Math.min(1, t / .08) * Math.exp(-t * 2.4))); mix(x, thump(58, .3, 2), .5, .06); return finish(x, .45, .004, .3); },
  doors: () => { const x = tape(1.1); mix(x, latch(4), .6); mix(x, creak(.5, 24, 70, 14), .5, .05); mix(x, thump(128, .16, 4), .9, .55); mix(x, latch(7), .5, .57); return finish(x, .55, .0006, .12); },
  engine: () => { const x = tape(1.9); mix(x, pipe(1.6, [57, 62, 66, 69]), 1); mix(x, shape(filter(noise(1.8, 9), 'band', 3400, .7), t => Math.min(1, t / .04) * Math.exp(-t * 1.8)), .22); return finish(x, .8, .003, .3); },
  train: () => {
    const x = tape(7); let t = 1.5, gap = .85;
    mix(x, pipe(1.2, [62, 69, 74]), .9);
    for (let i = 0; t < 6.7; i++) { const g = Math.min(1, .5 + i * .06); mix(x, puff(.3, 520, .7, .16, i + 2), g, t); mix(x, thump(70, .14, i), g * .6, t); if (i > 4) for (const d of [0, .07]) mix(x, ring(.08, [[810, .5, .04], [1650, .3, .025]], .0006), .28, t + gap / 2 + d); t += gap; gap = Math.max(.26, gap * .9); }
    return finish(x, .85, .002, .7);
  },

  /* ---------- The station ---------- */
  /* A pea in a small case: the note goes up and down so quickly that it rolls */
  'whistle-lena': () => { const n = .75, x = tape(n + .1), f = t => 2640 * (1 + .035 * Math.sign(Math.sin(TAU * 34 * t))); mix(x, shape(sine(n, f), t => Math.min(1, t / .02) * Math.min(1, (n - t) / .06) * (.72 + .28 * Math.sin(TAU * 34 * t)))); mix(x, shape(filter(noise(n, 3), 'band', 2700, 2), t => Math.min(1, t / .01) * Math.min(1, (n - t) / .06)), .5); return finish(x, .5, .002, .06); },
  signal: () => { const x = tape(1.3); mix(x, creak(.35, 34, 90, 12), .4); mix(x, latch(4), .7, .32); mix(x, thump(120, .18, 3), .8, .34); for (const [m, t] of [[69, .42], [74, .56]]) mix(x, ring(.7, [[hz(m), 1, .6], [hz(m) * 2.76, .14, .2]], .003), .6, t); return finish(x, .7, .0006, .15); },
  junction: () => { const x = tape(1.2); mix(x, creak(.4, 22, 60, 9), .5); for (const [t, g] of [[.4, 1], [.52, .5], [.6, .25]]) { mix(x, thump(92, .22, t * 20), g, t); mix(x, ring(.4, [[523, .6, .2], [1187, .4, .1], [2210, .2, .05]], .0008), .5 * g, t); } return finish(x, .85, .0006, .15); },
  crane: () => { const x = tape(1.8); mix(x, creak(1.5, 12, 30, 21), .7); for (let i = 0; i < 11; i++) mix(x, latch(i % 3 + 2), .3, .1 + i * .13); return finish(x, .5, .004, .2); },
  stone: () => takes(2, k => { const x = tape(.7); mix(x, thump(54 + 4 * k, .34, k), 1.2); mix(x, thump(210, .12, k + 3), .8, .01); mix(x, puff(.16, 640, .7, .1, k), .9); mix(x, crackle(.35, 90, 1300, k), .8, .02); return finish(x, .7, .0006, .1); }),
  /* A small hammer that cannot make up its mind, for two seconds */
  bell: () => { const x = tape(2.6); for (let i = 0; i < 25; i++) mix(x, ring(.5, [[hz(86), .8, .4], [hz(86) * 2.4, .4, .2], [hz(86) * 3.9, .2, .1]], .0006), .5 + .12 * (i % 2), i * .078); return finish(x, .5, .0006, .4); },
  tape: () => { const x = tape(1.5); for (let i = 0; i < 14; i++) { mix(x, latch(i % 4 + 1), .55, .02 + i * .095); mix(x, thump(330, .035, i), .4, .02 + i * .095); } mix(x, crackle(1.3, 60, 3400, 4), .3, .05); return finish(x, .45, .0006, .08); },
  tile: () => { const x = tape(.22); mix(x, latch(5), .5); mix(x, thump(420, .05, 3), .7); mix(x, crackle(.05, 200, 3800, 2), .3); return finish(x, .5, .0005, .04); },
  whistle: () => { const x = tape(1.1); mix(x, pipe(.28, [69, 74, 78]), 1); mix(x, pipe(.6, [69, 74, 78]), 1, .38); return finish(x, .6, .002, .1); },

  couple: () => { const x = tape(.45); mix(x, latch(6), .8); mix(x, thump(130, .1, 4), .8, .04); mix(x, ring(.3, [[392, .5, .14], [911, .4, .08], [1730, .2, .04]], .0008), .5, .05); return finish(x, .6, .0005, .06); },

  /* ---------- The silo ---------- */
  'sack-slide': () => takes(2, k => { const n = 1.3, x = tape(n); mix(x, shape(sweep(noise(n, k * 5), 'band', t => 500 + 900 * t / n, .7), t => Math.min(1, t / .2) * Math.min(1, (n - t) / .1) * (.8 + .2 * Math.sin(TAU * 9 * t)))); mix(x, crackle(n - .1, 60, 700, k), .4); return finish(x, .45, .01, .08); }),
  'sack-drop': () => takes(3, k => { const x = tape(.5); mix(x, thump(70 + 5 * k, .2, k), .9); mix(x, thump(190 + 9 * k, .1, k + 3), .5); mix(x, puff(.24, 620 + 40 * k, .6, .14, k * 3), 1.6); mix(x, crackle(.3, 160, 2600, k), .7, .02); return finish(x, .65, .0008, .08); }),
  'sack-load': () => takes(2, k => { const x = tape(1); mix(x, shape(filter(noise(.5, k), 'band', 620, .8), t => Math.min(1, t / .012) * Math.min(1, (.5 - t) / .12)), .7); mix(x, thump(66 + 4 * k, .24, k), 1.1, .5); mix(x, thump(170, .1, k + 2), .5, .51); mix(x, crackle(.3, 140, 2400, k + 5), .4, .52); return finish(x, .6, .004, .1); }),
  pebble: () => takes(4, k => { const x = tape(.36); for (const [t, g] of [[0, 1], [.09 + .008 * k, .5], [.15, .22]]) { mix(x, ring(.08, [[1900 + 110 * k, .6, .03], [3400 + 90 * k, .3, .015]], .0004), g, t); mix(x, thump(300 + 14 * k, .06, k), g * .7, t); } return finish(x, .5, .0004, .04); }),
  mills: () => { const x = tape(4); mix(x, creak(1.2, 14, 40, 5), .7); mix(x, creak(.9, 18, 46, 8), .5, 1.4); for (let i = 0; i < 6; i++) mix(x, whoosh(.6, 260, 900, i + 3), .5, .7 + i * .52); mix(x, note('santouri', 'D5', 1.6), .3, 2.2); mix(x, note('santouri', 'A5', 1.4), .3, 2.5); return finish(x, .6, .004, .5); },

  /* ---------- The wheat ---------- */
  /* A foot on straw: the heel of a step on soil, duller, and the dry stalks that give under it. */
  'step-straw': () => step(92, 1500, { len: .2, extra: (x, k, r) => { mix(x, crackle(.17, 150, 3100, k), .55, .004); mix(x, shape(filter(noise(.12, k * 41), 'band', 2300 + 300 * r(), .8), t => Math.min(1, t / .02) * Math.exp(-t * 30)), .35, .01); } }),
  /* Ears along somebody who goes through them. Soft at both ends, so that one after the other is one rustle, and five of them, so that it is never a machine. */
  brush: () => takes(4, k => { const n = .34, x = shape(filter(filter(noise(n, k * 19), 'band', 2600 + 240 * (k % 3), .6), 'high', 900), t => Math.sin(Math.PI * Math.min(1, t / n)) ** 1.5); mix(x, crackle(n - .04, 70, 4200, k), .35, .02); return finish(x, .32, .02, .08); }),
  /* Somebody comes down in it: the ears go aside all at once, and stand up again. */
  swish: () => takes(2, k => { const x = tape(.56); mix(x, whoosh(.46, 900, 3800 + 300 * k, k * 7), 1, .02); mix(x, crackle(.44, 120, 3200, k), .5); mix(x, shape(filter(noise(.45, k * 3), 'band', 1700, .7), t => Math.min(1, t / .006) * Math.exp(-t * 7)), .7); return finish(x, .5, .002, .2); }),
  /* A lark that sat in there: small quick wings, and it calls as it goes. */
  lark: () => { const x = tape(1.05); for (let i = 0; i < 9; i++) mix(x, wing(i + 2, .5), .7 - .05 * i, i * .085); for (const [t, f] of [[.25, 3300], [.42, 3900], [.6, 3500], [.74, 4300]]) mix(x, shape(sine(.11, u => f * (1 + .1 * Math.sin(TAU * 31 * u))), hit(.008, .1)), .28, t); return finish(x, .5, .003, .3); },

  /* ---------- The ground ---------- */
  chalk: () => { const x = tape(4.7); let t = 0; for (const [i, n] of [.9, .5, .24, .24, .7, .5, .24, .24, .6].entries()) { mix(x, shape(filter(filter(noise(n, 31 + i), 'band', 3100 + 260 * (i % 3), 1.1), 'high', 900), u => Math.min(1, u / .015) * Math.min(1, (n - u) / .03) * (.7 + .3 * Math.sin(TAU * 31 * u))), .8, t); mix(x, thump(260, .04, i), .4, t); t += n + .03; } return finish(x, .4, .001, .05); }
};
export const LOUD = {
  ...FLOOR.LOUD, ...Object.fromEntries(Object.keys(shared).map(n => [n, COAST_LOUD[n]])), 'wagon-a': 1, 'wagon-b': .8, chuff: .5, steam: .6, clank: .5, brake: .45, brakes: 1, jolt: .9, rest: .6, doors: .6, engine: 1.1, train: 1.2,
  'whistle-lena': .8, signal: .9, junction: 1, crane: .4, stone: .6, bell: .7, tape: .5, tile: .5, whistle: .8, couple: .6, 'sack-slide': .5, 'sack-drop': .7, 'sack-load': .7, pebble: .7, mills: .9, chalk: .6,
  'step-straw': .42, brush: .3, swish: .6, lark: .5
};

export const LOOPS = {
  /* Dry ears against each other, in long slow gusts */
  wheat: () => { const n = 8, x = tape(n + 1, QUARTER); mix(x, shape(filter(noise(n + 1, 21, QUARTER), 'band', 2400, .5, QUARTER), t => .35 + .3 * Math.sin(TAU * 2 * t / n) + .15 * Math.sin(TAU * 5 * t / n + 1), QUARTER), .8, 0, QUARTER); return [QUARTER, loop(x, n, QUARTER)]; },
  cicada: EVENING.cicada
};
/* The trees: on the green east of the station, along the road from the bridge, and beside the hut where the lines part. */
export const AIR = { echo: .1, beds: [{ name: 'wind', loud: .5 }, { name: 'wheat', loud: .5 }, ...[-94, -70, -46, -22, 2, 26].map(x => ({ name: 'sea', loud: .75, x, z: 63, far: 22 })), ...[[54, 17.6], [46, 44], [-42, 17]].map(([x, z]) => ({ name: 'cicada', loud: .8, x, z, far: 12 }))] };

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
