/* What the doors sound like (docs/places/opening.md, 10). The classroom uses this file, the lodge and the head add to it, the yard takes a little (YARD).

   A knock      game.sound(`${letter}-${note}`, { rate: 2 ** up })      with { note, up } from note() in mind.js: a-D, a-F, a-A, a-C#, a-E, a-G, and b-…
                game.sound(`${letter}-stone`)      where note() gives null           `${letter}-wood`      a door without a mind: no note
                snow      a knock that fell into a gap, and every one after it
                Inside a head the same names are an octave lower, with the floor in them. Knocks of one word can be asked for in one go: { delay }.
                While somebody plays a door the music makes room for the notes: game.audio.layer('inside', .3), and null when they step back
   The bell     ring-yes    «ντιν», and at .35 s, when the face has made up its mind, D major from below, and the hinge
                ring-no     «ντιν», and at .35 s a hand on it: «τοκ». The sponge comes later, on its own: 'wipe'
                bell        only «ντιν»: somebody else rings it.      yes, no: only the answers
   The door     snore-in  snore-out (the ring of the a creaks)   chain   slot (its flap)   word-in  word-out (of the braces)
                already everywhere: chalk (a letter on the slate)  wipe  stamp  open  close
   The words    feet (one little step on paper)
   The yard     needles  bag  envelope (flies off)  tally (the number changes)
   The desk     desk (every step)  desk-stair (every stair)  desk-down
   The sheet    board (chalk that squeaks at the end)  reveal (the choir, once)  pencil (every peck)  drum (the mark)
   Every one of them can be heard within 10 ms, except those that say otherwise. */
import { TAU, creak, crackle, filter, finish, hit, hz, latch, mix, noise, note, ring, run, shape, sine, sweep, takes, tape, thump, whoosh } from '../../../audio/kit.js';

/* ---------- The tunes of the minds: ../head hums them, bridge by bridge, and the procession in ../lodge walks to one ---------- */
/* The three notes that a bridge can have, and where each of them goes when the chord under it moves. One number a bar, 62 is the D above middle C.
   In A everybody stays on their own note, the one that the knock has outside. In B and C they lean, a step at most, and come home. */
export const CHORDS = { A: 'Dm | Dm | Dm | Dm', B: 'Gm | C | F | A7', C: 'Bb | F | Gm | A7' };
const D = { A: [62, 62, 62, 62], B: [62, 60, 60, 61], C: [62, 60, 62, 61] }, F = { A: [65, 65, 65, 65], B: [67, 64, 65, 64], C: [65, 65, 67, 64] }, A = { A: [69, 69, 69, 69], B: [70, 67, 69, 69], C: [70, 69, 70, 69] };
const under = v => Object.fromEntries(Object.entries(v).map(([k, l]) => [k, l.map(n => n - 12)]));
/** Who sings when. at: eighths, in a round of two bars. Voula rises and falls, D F A D, and without the A there is a hole on every third beat.
    The newcomer runs up to the F: A D F. */
export const TUNES = {
  voula: { 'calm-a': { tone: D, at: [0, 6, 8, 14] }, 'calm-b': { tone: F, at: [2, 10, 13] }, 'sulky-a': { tone: A, at: [4, 12] } },
  neos: { 'quiet-b': { tone: under(A), at: [0, 7, 11] }, 'ready-a': { tone: D, at: [2, 8, 14] }, 'ready-b': { tone: F, at: [4, 10, 12] } }
};
/** All the voices of a tune through one part: [{ t (eighths), n }], in order. */
export const song = (door, part) => [0, 1].flatMap(k => Object.values(TUNES[door]).flatMap(({ tone, at }) => at.map(e => ({ t: k * 16 + e, n: tone[part][k * 2 + (e >> 3)] })))).sort((a, b) => a.t - b.t);

/* Where each note lies, for the a. The b is an octave under it. Up the chord of D there is always room to climb, and the G waits under the C sharp. */
export const PITCH = { G: 67, 'C#': 73, D: 74, E: 76, F: 77, A: 81 };
export const LETTERS = { a: 0, b: -12 };

/** The a: a bronze ring falls on its plate. Short and bright, and the plate goes on for a moment. */
export function bronze(midi, len = 1.3, fall = 1.35) {
  const f = hz(midi), x = ring(len, [[1, 1, fall], [2.003, .24, fall * .5], [2.76, .3, .22], [5.4, .16, .1], [8.1, .06, .05]].filter(([r]) => f * r < 15000).map(([r, g, fall]) => [f * r, g, fall]), .0008);
  mix(x, latch(midi), .42); mix(x, shape(filter(noise(.014, midi), 'band', 3400, 1), hit(.0004, .012)), .35);
  return finish(x, .8, .0005, .12);
}
/** The b: a fist on thick wood. The note is in the wood, the fist is under it. */
export function oak(midi, len = 1.3, fall = 1.15) {
  const f = hz(midi), x = ring(len, [[1, 1, fall], [2, .3, fall * .5], [3.93, .24, .16], [6.1, .08, .06]].map(([r, g, fall]) => [f * r, g, fall]), .0012);
  mix(x, thump(98, .13, midi), .75); mix(x, shape(filter(noise(.03, midi + 5), 'band', 620, 1), hit(.0008, .028)), .7);
  return finish(x, .8, .0005, .12);
}
/** Stone on stone, both knockers alike. Then the dust. */
const stone = () => takes(3, (k, r) => {
  const x = tape(.75), f = 1 + .05 * k;
  mix(x, thump(168 * f, .07, k), .8); mix(x, ring(.09, [[613 * f, .5, .035], [1187 * f, .42, .028], [2390 * f, .3, .018]], .0005)); mix(x, shape(filter(noise(.05, k * 7), 'band', 1500 * f, .8), hit(.0006, .04)), .9);
  mix(x, crackle(.5, 60, 3300, k), .16, .1); mix(x, crackle(.3, 24, 1500, k + 9), .2, .14 + .03 * r());
  return finish(x, .8, .0005, .06);
});
/** Bare wood: nobody is in. */
const wood = b => () => takes(3, k => {
  const x = tape(.22), f = (b ? .66 : 1) * (1 + .03 * k);
  mix(x, thump(b ? 150 : 230, .07, k), .8); mix(x, ring(.2, [[367 * f, .5, .06], [713 * f, .4, .045], [1310 * f, .22, .03]], .0006)); if (!b) mix(x, latch(k), .25);
  return finish(x, .8, .0005, .03);
});
/** A television between two stations. */
export const static_ = (secs, seed) => { const x = filter(filter(noise(secs, seed), 'high', 900), 'low', 7000); return shape(x, t => .7 + .3 * Math.sign(Math.sin(t * TAU * 50)) * Math.sin(t * TAU * 3.1)); };

/* The high A of a reception desk. */
const ding = (len, seed = 2) => { const x = ring(len, [[1760, 1, 1.5], [1766, .4, 1.3], [3692, .3, .6], [5890, .16, .3], [8420, .06, .15]], .0006); return mix(x, latch(seed), .3); };
const HAND = .35;
const answer = () => { const x = tape(2); mix(x, run('celesta', ['D5', 'F#5', 'A5', 'D6'], .075, 1.6)); mix(x, creak(.7, 40, 90, 14), .24, .3); return x; };
const refuse = () => { const x = tape(.3); mix(x, thump(262, .07, 3)); mix(x, ring(.12, [[392, .7, .05], [811, .3, .03]], .0008), .9); mix(x, shape(filter(noise(.05, 8), 'low', 1400), hit(.002, .05)), .5); return x; };

/** Links that slide over each other, faster and faster, and then it is tight. */
export function links(k, { n = 7, end = 1, secs = .3 } = {}) {
  const x = tape(secs + .35);
  for (let i = 0; i < n; i++) { const f = 1 + .13 * Math.sin(i * 2.7 + k); mix(x, ring(.08, [[2380 * f, .5, .035], [3710 * f, .4, .025], [5630 * f, .2, .015]], .0004), .3 + .05 * i, secs * (1 - (1 - i / n) ** 1.6)); }
  if (end) { mix(x, thump(210, .07, k), .8 * end, secs); mix(x, ring(.22, [[1130 + 30 * k, .6, .09], [1910, .5, .06], [3050, .35, .04]], .0005), end, secs); }
  return x;
}
/** Paper that shakes: a sheet of it in the wind. hz: how fast it flaps. */
export const paper = (secs, f, flap, seed) => shape(filter(filter(noise(secs, seed), 'band', f, .8), 'high', 700), t => Math.sin(Math.PI * Math.min(1, t / secs)) ** .7 * (.45 + .55 * Math.abs(Math.sin(t * Math.PI * flap)) ** 2));

export const EFFECTS = {
  /* ---------- The yard: it needs these first ---------- */
  needles: () => takes(4, (k, r) => { const x = tape(.3); for (const [t, g] of [[0, 1], [.085 + .05 * Math.abs(r()), .6], ...(k % 2 ? [[.2 + .02 * r(), .4]] : [])]) mix(x, ring(.05, [[(2650 + 170 * k) * (1 + .1 * t), .6, .022], [4400, .3, .014], [1320, .25, .012]], .0005), g, t); return finish(x, .6, .0005, .03); }),
  bag: () => {
    const x = tape(.95);
    mix(x, thump(96, .24, 4)); mix(x, shape(filter(noise(.13, 9), 'band', 480, .9), hit(.002, .12)), .9); mix(x, creak(.28, 60, 34, 7), .3, .07);
    mix(x, paper(.5, 2500, 21, 12), .5, .06); mix(x, crackle(.45, 90, 3400, 6), .4, .1); mix(x, latch(6), .18, .17);
    return finish(x, .8, .0008, .08);
  },
  envelope: () => takes(3, k => { const x = tape(.55); mix(x, paper(.48, 2300 + 200 * k, 24 + 3 * k, k * 3)); mix(x, whoosh(.4, 700, 2900, k + 4), .5); mix(x, shape(filter(noise(.03, k), 'band', 2100, 1), hit(.0008, .025)), .8); return finish(x, .6, .0008, .06); }),
  tally: () => { const x = tape(1); mix(x, latch(4), .4); mix(x, ring(1, [[2349, 1, .8], [2356, .4, .7], [5010, .22, .3], [7900, .1, .15]], .0006), 1, .004); return finish(x, .6, .0005, .15); },

  /* ---------- Knocks ---------- */
  ...Object.fromEntries(Object.entries(LETTERS).flatMap(([l, up]) => Object.entries(PITCH).map(([n, m]) => [`${l}-${n}`, () => (up ? oak : bronze)(m + up)]))),
  'a-stone': stone, 'b-stone': stone, 'a-wood': wood(false), 'b-wood': wood(true),
  snow: () => takes(2, k => { const x = tape(.95); mix(x, latch(k), .5); mix(x, shape(static_(.9, k * 5), t => Math.min(1, t / .004) * Math.min(1, (.9 - t) / .25)), .8); return finish(x, .6, .0006, .05); }),

  /* ---------- The bell and its answers ---------- */
  bell: () => finish(ding(1.5), .7, .0005, .2),
  'ring-yes': () => { const x = tape(2.45); mix(x, ding(1.5), .62); mix(x, answer(), 1, HAND); return finish(x, .8, .0005, .25); },
  /* The hand is on the metal: it stops within a few hundredths. */
  'ring-no': () => { const x = tape(.75); mix(x, shape(ding(.6), t => t < HAND ? 1 : Math.exp(-(t - HAND) * 160)), .8); mix(x, refuse(), 1, HAND); return finish(x, .8, .0005, .05); },
  yes: () => finish(answer(), .8, .0006, .25),
  no: () => finish(refuse(), .8, .0006, .04),

  /* ---------- The door ---------- */
  'snore-in': () => takes(2, k => {
    const n = 1.5, x = shape(filter(filter(noise(n, k * 13), 'low', 1500), 'band', 420 + 40 * k, 1.2), t => Math.max(t < n / 2 ? .3 : 0, Math.sin(Math.PI * Math.min(1, t / n))) ** .8 * Math.max(0, Math.sin(.6 + t * TAU * (21 + 2 * k))) ** 2);
    mix(x, shape(sweep(noise(n, k * 17), 'band', t => 700 + 900 * t / n, 2), t => Math.sin(Math.PI * Math.min(1, t / n)) ** 2), .1);
    return finish(x, .6, .003, .1);
  }),
  'snore-out': () => takes(2, k => {
    const n = 1.7, breath = t => Math.min(1, t / .12) * Math.exp(-t * 1.5) * Math.min(1, (n - t) / .4), x = shape(sweep(noise(n, k * 19), 'band', t => 900 - 380 * t / n, 1.6), breath);
    mix(x, shape(sine(n, t => 610 - 90 * k - 170 * t / n + 9 * Math.sin(t * TAU * 6)), breath), .07);
    mix(x, shape(creak(1.05, 17 + 3 * k, 11, k + 30), t => .5 + .5 * Math.sin(t * 5)), .3, .3); mix(x, latch(k), .05, 1.32);
    return finish(x, .6, .006, .12);
  }),
  chain: () => takes(2, k => finish(links(k), .8, .0005, .08)),
  slot: () => takes(2, (k, r) => { const x = tape(.45); for (const [t, g] of [[0, 1], [.125 + .01 * r(), .6], [.2, .16]]) { mix(x, ring(.16, [[870 + 24 * k, .6, .07], [1460, .5, .05], [2730, .35, .03], [4120, .2, .02]], .0005), g, t); mix(x, thump(260, .04, k + t * 40), g * .5, t); } return finish(x, .8, .0005, .05); }),
  'word-in': () => { const x = tape(.4); mix(x, latch(2), .25); mix(x, thump(420, .035, 3), .7); mix(x, shape(filter(noise(.12, 21), 'band', 2300, 1), hit(.002, .11)), .5, .012); mix(x, bronze(86, .35), .25, .03); return finish(x, .6, .0005, .06); },
  'word-out': () => { const x = tape(.85); mix(x, ring(.22, [[2960, .7, .14], [4670, .4, .07]], .0005)); for (const [i, t] of [.2, .36, .47, .55, .605, .64].entries()) mix(x, ring(.05, [[(1720 + 140 * (i % 3)), .6, .025], [3350, .4, .016]], .0005), .75 * .74 ** i, t); mix(x, crackle(.2, 50, 2600, 3), .1, .6); return finish(x, .6, .0005, .06); },

  /* ---------- Words ---------- */
  feet: () => takes(5, (k, r) => { const x = tape(.09); mix(x, thump(330 + 24 * k, .03, k), .7); mix(x, shape(filter(noise(.05, k * 11), 'band', 2100 + 300 * r(), 1), hit(.001, .04)), .8); return finish(x, .5, .0006, .02); }),

  /* ---------- The desk on the head ---------- */
  desk: () => takes(4, k => { const x = tape(.34); mix(x, creak(.24, 44 + 8 * k, 26 + 4 * k, k + 50), 1, .012); mix(x, ring(.1, [[258 + 10 * k, .4, .07], [540, .25, .05]], .001), .5); return finish(x, .6, .002, .05); }),
  'desk-stair': () => takes(4, k => { const x = tape(.5); mix(x, thump(112 + 6 * k, .12, k), .7); mix(x, ring(.16, [[236 + 9 * k, .5, .11], [498, .34, .08], [1010, .16, .04]], .0008), .8); mix(x, creak(.34, 30 + 5 * k, 62, k + 60), .9, .03); return finish(x, .7, .0008, .06); }),
  'desk-down': () => { const x = tape(.7); for (const [t, g] of [[0, 1], [.07, .45]]) { mix(x, thump(84, .24, 5 + t * 50), g, t); mix(x, ring(.2, [[204, .6, .15], [431, .4, .1], [905, .2, .05]], .0008), g, t); } mix(x, creak(.3, 50, 24, 71), .35, .12); mix(x, latch(8), .2, .1); return finish(x, .8, .0006, .08); },

  /* ---------- The sheet ---------- */
  board: () => { const x = tape(.95); for (const [t, n, f] of [[0, .16, 2500], [.22, .34, 2900]]) { mix(x, latch(t * 10 + 1), .22, t); mix(x, thump(420, .03, 4), .3, t); mix(x, shape(filter(filter(noise(n, t * 50 + 3), 'band', f, 1), 'high', 1100), u => Math.min(1, u / .005) * Math.min(1, (n - u) / .03) * (.55 + .45 * Math.sin(u * TAU * 160))), 1, t); } mix(x, shape(sine(.16, t => 2150 + 2600 * t + 60 * Math.sin(t * TAU * 38)), t => Math.sin(Math.PI * Math.min(1, t / .16)) ** 1.5), .2, .5); return finish(x, .55, .0006, .05); },
  pencil: () => takes(4, (k, r) => { const n = .16 + .04 * Math.abs(r()), x = tape(n + .06); mix(x, thump(520, .02, k), .5); mix(x, shape(filter(filter(noise(n, k * 37), 'band', 3300 + 260 * k, .9), 'high', 1400), t => Math.min(1, t / .004) * Math.min(1, (n - t) / .05) * (.6 + .4 * Math.sin(t * TAU * (118 + 9 * k)))), .9, .002); return finish(x, .5, .0006, .02); }),
  /* The door of the courses promised something enormous. Here it is: it was in the exams. */
  reveal: () => { const x = tape(4.6); for (const [n, g] of [['D4', .8], ['A4', .8], ['D5', .7], ['F4', .55]]) mix(x, note('choir', n, 4.5), g); mix(x, note('timpani', 'D3', 1.9), .55); return finish(x, .8, .002, .9); },
  drum: () => { const x = tape(1.9); mix(x, note('timpani', 'D3', 1.9)); mix(x, note('timpani', 'D2', 1.9), .6); return finish(x, .85, .0008, .3); }
};

export const LOUD = {
  needles: .3, bag: 1.2, envelope: .7, tally: .75,
  snow: .6, bell: .8, 'ring-yes': 1, 'ring-no': .85, yes: 1, no: .9, 'a-stone': .85, 'b-stone': .85, 'a-wood': .9, 'b-wood': .9,
  'snore-in': .5, 'snore-out': .5, chain: .9, slot: .85, 'word-in': .7, 'word-out': .7, feet: .3,
  desk: .55, 'desk-stair': .8, 'desk-down': 1.3, board: .7, pencil: .6, reveal: 1.4, drum: 1.4
};
/** Only what the yard needs, so that nobody waits there for the doors. Its file is one line: export const { EFFECTS, LOUD } = YARD. */
const pick = (all, names) => Object.fromEntries(names.map(n => [n, all[n]])), OUT = ['needles', 'bag', 'envelope', 'tally'];
export const YARD = { EFFECTS: pick(EFFECTS, OUT), LOUD: pick(LOUD, OUT) };
