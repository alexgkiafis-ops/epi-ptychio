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
   THE END         sunset   9 s: the sun goes under. The clarinet that has asked all the way asks once more, and the tune of the country comes home: its last note, the D, at 3.4 s
                   boat   a rope is let go, the oars       splash
   What does not stop   wires   all the wires of the country together, one chord. From the third lamp on: game.audio.bed('wires', 0, 3)
   The music       high     from the start: a clarinet alone, two bars of the tune of the country and a long silence      lamp  after the third lamp: a flute goes on with it
                   whole    after the sunset: all of it with the band of the village, and its last note
                   game.audio.layer('lamp', 1, 4). At the sunset nobody plays while it is heard: high and lamp to 0 (.4 s), game.sound('sunset'), and five seconds later high, lamp and
                   whole to 1 (6 s). At start() for what is already so: (…, 1, .05) */
import { RATE, TAU, crackle, creak, drone, filter, finish, hit, hz, latch, loop, mallet, mix, noise, note, ring, shape, sine, splash, sweep, takes, tape, thump, whoosh } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { FLOOR, EFFECTS as COAST, LOUD as COAST_LOUD } from '../coast/sounds.js';
import { NOTES, chords, theme } from '../land/theme.js';

const QUARTER = RATE / 4, puff = (len, f, q, fall, seed) => shape(filter(noise(len, seed), 'band', f, q), hit(.0008, fall));
const chord = (secs, notes, fall, soft = .01) => { const x = tape(secs); for (const [m, g, at = 0] of notes) mix(x, ring(secs - at, [[hz(m), g, fall], [hz(m) * 2, g * .4, fall * .6], [hz(m) * 3.01, g * .12, fall * .3]], soft), .7, at); return x; };

/** The clarinet of the band on one note, as long as it is wanted. fade: seconds in which it goes */
const reed = (m, secs, fade) => { const [rate, x] = drone('clarinet', m), n = x.length; return shape(tape(secs).map((_, i) => { const p = i * rate / RATE % n, q = p | 0; return x[q] + (x[(q + 1) % n] - x[q]) * (p - q); }), t => Math.min(1, t / .045) * Math.min(1, (secs - t) / fade)); };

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
  /* The sun goes under. The clarinet asks as it always has, over an open fifth, and over a C where the tune waits. Then it has its D: everything is D major at once, from the bottom up */
  sunset: () => {
    const n = 9, x = tape(n), last = NOTES.slice(-5), beat = .8, at = i => .2 + (last[i].t - last[0].t) * beat, home = at(4), pad = (m, g, from, to, soft) => mix(x, shape(ring(to - from, [[hz(m), g, 18], [hz(m) * 2, g * .3, 10]], soft), t => Math.min(1, (to - from - t) / 1.6)), .45, from);
    for (const [m, g] of [[38, .8], [50, .8], [57, .6]]) pad(m, g, 0, n, .15);
    for (const m of [60, 67]) pad(m, .6, at(3), home + .5, .3);
    for (const [m, g, late] of [[50, .5, 0], [62, .7, .02], [66, .6, .05], [69, .5, .09], [81, .22, .3], [86, .16, .5]]) pad(m, g, home + late, n, .25);
    last.forEach((a, i) => { const to = i < 4 ? at(i + 1) + .05 : n - .3; mix(x, reed(a.n, to - at(i), i === 4 ? 2.6 : .12), .95, at(i)); });
    for (const [m, late] of [[62, 0], [69, .1], [74, .2], [78, .3]]) mix(x, note('santouri', m, 1.9), .42, home + late);
    mix(x, shape(filter(noise(n, 5), 'low', 420, .7), t => Math.sin(Math.PI * t / n) ** 2), .5);
    return finish(x, .7, .01, 1.2);
  },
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
/* The tune of the country (land/theme.js), and nobody to play it with. high: one clarinet asks, two bars long, waits half a minute, asks the next two, and nothing stands under it but the wires.
   lamp: a flute goes on with the three bars that follow, and stops where the tune always stops. whole: the band of the village comes back with all of it, chords and bass under it for the first
   time, and in the eighth bar the clarinet and the flute are there too, and all three have the D. Only here, and only after the sun has set. */
const HOME = chords({ whole: true }), ALL = theme({ whole: true }), END = theme({ bars: [8], whole: true }), ON = theme({ bars: [5, 6, 7] });
export const SCORE = piece({
  name: 'tower', key: 'D', tempo: 66,
  parts: {
    A: { chords: HOME, few: theme({ bars: [1, 2] }), more: ON, home: ALL, end: END },
    B: { chords: HOME, few: theme({ bars: [3, 4] }), more: ON, home: ALL, end: END }
  },
  form: 'A B',
  layers: {
    high: { loud: .7, few: 'clarinet' },
    lamp: { loud: .6, more: 'flute' },
    whole: { loud: 1.15, home: { play: 'santouri', loud: 1.5 }, end: 'clarinet', end2: 'flute', chords: 'guitar broken', chords2: { play: 'strings hold', loud: .7 }, bass: { play: 'bass slow', loud: .7 } }
  }
});
