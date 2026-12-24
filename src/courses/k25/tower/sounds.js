/* What the tower sounds like (docs/places/tower.md, 3), in the manner of coast/sounds.js: one line in index.js, sounds: new URL('./sounds.js', import.meta.url).
   { x, z } where a thing stands: game.sound('reel', { x: 18, z: -9 }).

   THE TAPES       disc     one step of a tape, a soft click. The large one makes it all day, and it is heard from the foot of the tower. The reel plays it itself
                   roll     the crank goes round once        halt   a machine comes to rest        yes  no   ΝΑΙ: two notes up. ΟΧΙ: the same two down
                   tear     a key of the punch house: three teeth and the strip moves on       reel   the ribbon goes up the pipe (1.6 s)      arrive  it drops into its tray
   THE BENCHES     flip  a plate is taken from the shelf, or the bench turns over    disc  it is set down    lift  out of its place    back  to the shelf    stuck  it is screwed on
                   cloth    the tarpaulin comes off
                   lay-a    a piece of ribbon, or a word, lies in its place
                   blame    this plate is to be changed. Nobody is told off
   LAMPS           lit      a word lights up on the board       third   the third lamp: a warm chord that opens (3 s)         mark   something is hung up or screwed on
   THE END         sunset   9 s: the sun goes under           boat   a rope is let go, the oars       splash
   What does not stop   wires   all the wires of the country together, one chord. From the third lamp on: game.audio.bed('wires', 0, 3)
   The music       high     from the start: slow, few notes      lamp  after the third lamp     whole   from the sunset on: the tune of the coast comes back over it
                   game.audio.layer('lamp', 1, 4), game.audio.layer('whole', 1, 6). At start() for what is already so: (…, 1, .05) */
import { RATE, TAU, crackle, creak, filter, finish, hit, hz, latch, loop, mallet, mix, noise, ring, shape, sine, splash, sweep, takes, tape, thump, whoosh } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { FLOOR, EFFECTS as COAST, LOUD as COAST_LOUD } from '../coast/sounds.js';

const QUARTER = RATE / 4, puff = (len, f, q, fall, seed) => shape(filter(noise(len, seed), 'band', f, q), hit(.0008, fall));
const chord = (secs, notes, fall, soft = .01) => { const x = tape(secs); for (const [m, g, at = 0] of notes) mix(x, ring(secs - at, [[hz(m), g, fall], [hz(m) * 2, g * .4, fall * .6], [hz(m) * 3.01, g * .12, fall * .3]], soft), .7, at); return x; };

export const EFFECTS = {
  ...Object.fromEntries(['lift', 'back', 'mark', 'blame', 'flip', 'yes', 'no', 'shine'].map(n => [n, FLOOR.EFFECTS[n]])), glint: COAST.glint, book: COAST.book, 'open-book': COAST['open-book'], pencil: COAST.pencil, telescope: COAST.telescope, boat: COAST.boat, gull: COAST.gull, lap: COAST.lap, 'step-bronze': COAST['step-bronze'],
  disc: () => takes(3, k => { const x = tape(.3); mix(x, latch(k), .55); mix(x, thump(230 + 8 * k, .06, k), .8, .004); mix(x, ring(.24, [[587 + 3 * k, .35, .12], [1174, .16, .07]], .001), .6, .004); return finish(x, .5, .0004, .03); }),
  roll: () => takes(2, k => { const x = tape(.6); for (let i = 0; i < 7; i++) mix(x, latch(k * 7 + i), .32, .02 + i * .055); mix(x, shape(sweep(noise(.46, k), 'band', t => 380 + 500 * Math.sin(Math.PI * t / .46), 1.4), t => Math.sin(Math.PI * Math.min(1, t / .46))), .5); mix(x, thump(150, .09, k), .6, .44); return finish(x, .6, .001, .05); }),
  halt: () => { const x = chord(1.2, [[62, .8], [57, .7, .02]], .9, .002); mix(x, thump(95, .18, 4), .9); mix(x, latch(5), .5, .03); return finish(x, .6, .0006, .2); },
  tear: () => takes(3, k => { const x = tape(.62); mix(x, latch(k), .7); mix(x, thump(120, .12, k), 1, .03); mix(x, puff(.05, 1500, .8, .035, k), .7, .03); for (let i = 0; i < 5; i++) mix(x, ring(.04, [[2100 + 70 * i, .5, .015]], .0004), .35, .2 + i * .05); mix(x, crackle(.3, 100, 3400, k), .45, .2); return finish(x, .7, .0005, .05); }),
  'lay-a': () => takes(3, k => { const x = tape(.4); mix(x, thump(185 + 7 * k, .09, k)); mix(x, latch(k + 1), .5, .01); mix(x, crackle(.16, 90, 3000, k), .3, .02); return finish(x, .6, .0005, .05); }),
  reel: () => { const n = 1.6, x = tape(n + .1); mix(x, thump(140, .1, 2), .8); mix(x, shape(sweep(noise(n, 9), 'band', t => 420 + 2200 * (t / n) ** 1.5, 2.2), t => Math.min(1, t / .08) * Math.exp(-t * 1.5)), 1); mix(x, shape(sine(n, t => 180 + 340 * t), t => Math.min(1, t / .1) * Math.exp(-t * 2)), .28); for (let i = 0; i < 6; i++) mix(x, ring(.07, [[900 + 60 * i, .4, .03]], .0005), .28 - .04 * i, .1 + i * .17); return finish(x, .7, .002, .2); },
  arrive: () => { const x = tape(.8); mix(x, whoosh(.3, 1400, 500, 3), .6); mix(x, thump(170, .11, 6), .9, .24); mix(x, latch(8), .6, .26); mix(x, crackle(.24, 110, 3300, 5), .45, .28); return finish(x, .6, .002, .06); },
  stuck: () => takes(2, k => { const x = tape(.35); mix(x, thump(210, .07, k)); for (const t of [.08, .15]) mix(x, latch(k + t * 50), .4, t); return finish(x, .6, .0005, .04); }),
  cloth: () => { const x = tape(1.1); mix(x, shape(sweep(noise(.9, 4), 'band', t => 1700 - 1100 * t, .7), t => Math.min(1, t / .06) * Math.exp(-t * 3.2))); mix(x, whoosh(.7, 240, 1100, 7), .8); mix(x, thump(85, .2, 3), .5, .62); return finish(x, .6, .004, .1); },
  lit: () => takes(2, k => { const x = mallet(74 + 5 * (k - 1), .5, 'glass', k); mix(x, latch(k), .3); return finish(x, .5, .0005, .1); }),
  third: () => { const x = chord(3.2, [[50, .9], [57, .7, .1], [62, .7, .2], [66, .6, .32], [69, .5, .45], [74, .4, .6]], 2.8, .03); mix(x, latch(3), .6); mix(x, whoosh(1, 300, 2600, 8), .2); return finish(x, .7, .001, .6); },
  sunset: () => { const n = 9, x = tape(n); for (const [m, g, at] of [[38, .8, 0], [50, .8, .3], [57, .7, 1.2], [62, .7, 2.4], [66, .6, 3.6], [69, .5, 4.6], [74, .4, 5.6]]) mix(x, shape(ring(n - at, [[hz(m), g, 6], [hz(m) * 2, g * .3, 4]], .5), t => Math.min(1, (n - at - t) / 1.6)), .6, at); mix(x, shape(filter(noise(n, 5), 'low', 420, .7), t => Math.sin(Math.PI * t / n) ** 2), .5); return finish(x, .7, .05, 1.4); },
  splash: () => takes(2, k => finish(splash(1, k), .6, .002, .2)),
  rope: () => finish(creak(.8, 22, 60, 5), .5, .01, .1)
};
export const LOUD = {
  ...Object.fromEntries(['lift', 'back', 'mark', 'blame', 'flip', 'yes', 'no', 'shine'].map(n => [n, FLOOR.LOUD[n]])), glint: COAST_LOUD.glint, book: COAST_LOUD.book, 'open-book': COAST_LOUD['open-book'], pencil: COAST_LOUD.pencil, telescope: COAST_LOUD.telescope, boat: COAST_LOUD.boat, gull: COAST_LOUD.gull, lap: COAST_LOUD.lap, 'step-bronze': COAST_LOUD['step-bronze'],
  disc: .5, roll: .55, halt: .8, tear: .85, 'lay-a': .8, reel: .9, arrive: .8, stuck: .6, cloth: .8, lit: .5, third: 1.3, sunset: 1.4, splash: .8, rope: .6
};

/** All the wires of the country come together here: D, A and E, each a little off itself, and slow swells that never fall together. */
export const LOOPS = {
  wires: () => {
    const n = 6, x = tape(n, QUARTER), whole = v => Math.round(v * n) / n;
    for (const [m, g, w] of [[38, 1, 1], [45, .8, 2], [50, .7, 1], [52, .35, 3], [57, .4, 2], [64, .16, 3]]) for (const c of [.9985, 1.0015]) for (const [k, a] of [[1, 1], [2, .4], [3, .16]]) mix(x, shape(sine(n, () => whole(hz(m) * k * c), QUARTER), t => .65 + .35 * Math.sin(TAU * w * t / n + m), QUARTER), g * a * .4, 0, QUARTER);
    return [QUARTER, x];
  }
};
export const AIR = {
  echo: .22,
  beds: [
    { name: 'sea', loud: .4 }, { name: 'sea', loud: .9, x: 45, z: 10, far: 18 }, { name: 'sea', loud: .9, x: 10, z: 24, far: 12 }, { name: 'wind', loud: .75 }, { name: 'wind', loud: 1, x: 0, z: 0, far: 14 },
    { name: 'wires', loud: 1.7, x: 40, z: 0, far: 22 }
  ],
  now: [{ name: 'gull', every: [12, 30], gain: .45, at: [[40, 20], [-20, 18], [20, -30]], far: 22 }, { name: 'lap', every: [2, 6], gain: .5, at: [[8, 20], [12, 24]], far: 6 }]
};

/* ---------- Music ---------- */
/* The first four notes of the coast, A D F# E, at half the speed and with much room between them, in B minor. When the sun goes down it is in D again. */
export const SCORE = piece({
  name: 'tower', key: 'D', tempo: 66,
  parts: {
    A: { chords: 'Bm | G | D | Asus4 | Bm | G | Em | Asus4',
      tune: 'B4:1 D5:1 F#5:2 | D5:3 r:1 | r:1 F#5:1 A4:2 | D5:2 A4:2 | B4:1 D5:1 F#5:1 A5:1 | G5:3 r:1 | G5:1 F#5:1 E5:2 | D5:2 A4:1 r:1',
      second: 'D5:4 | D5:4 | F#5:4 | E5:4 | D5:4 | B4:4 | E5:4 | D5:4' },
    B: { chords: 'D | C | G | D | Bm | G | Asus4 | D',
      tune: 'r:.5 A4:.5 D5:.5 F#5:.5 E5:1 D5:1 | r:.5 G4:.5 C5:.5 E5:.5 D5:1 C5:1 | r:.5 B4:.5 D5:.5 G5:.5 E5:1 D5:1 | A4:3 r:1 | r:.5 B4:.5 D5:.5 F#5:.5 A5:1 F#5:1 | G5:1.5 E5:.5 D5:1 B4:1 | D5:2 E5:2 | D5:3 r:1',
      second: 'F#5:4 | E5:4 | D5:4 | F#5:4 | F#5:4 | D5:4 | E5:4 | F#5:4' }
  },
  form: 'A A B',
  layers: {
    high: { chords: 'strings hold', bass: { play: 'bass slow', loud: .6 }, tune: { play: 'santouri', loud: .7 } },
    lamp: { loud: .55, chords: 'guitar broken', second: 'flute' },
    whole: { loud: .6, tune: { play: 'bouzouki', only: 'B', pan: .3 }, chords: 'marimba 1...5.3.', drums: 'folk' }
  }
});
