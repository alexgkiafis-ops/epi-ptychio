/* What the coast sounds like (docs/places/coast.md, 3). One line in index.js: sounds: new URL('./sounds.js', import.meta.url), and no mood that is
   the name of a layer. Every name below exists. { x, z } where a thing stands: game.sound('coin', { x: -12, z: 0 }).

   THE TWO LETTERS   a is always a low A, b always a high D, on every machine. The music never has a chord that they do not fit.
                a  b              somebody steps on a plate, or a letter is read. A whole word: game.sound(l, { delay: i * .4 })
                bar               the arm turns and you pass, and the a is in it.   bar-locked   it does not turn: the a again, with a knock
                coin              falls through the slot, and the b is in it
                up  down          the levers of the lighthouse: an a and a b
                So bar, coin, up and down are never asked for together with a or b.
   The end of a word   yes  no    two notes up, the same two down and softer. On the last letter + .45 s
   The turnstile   green  red (its little light)   print (one letter on the ribbon)   tear (the ribbon is hung on the post)
                sweep (granny brushes the sand away, 1.6 s)   shine (a rail is seen for the first time)   flip (a word turns into its letter)
   A floor         roll (the lantern goes along a rail, .7 s)   disc (you or the lantern arrive on a disc)   stuck (a plate that does not go down)
                unplug            you take hold of an end: the wire comes off. Together with its hum: game.audio.bed('wire-lamp', 0, .05)
                reel              the strip unrolls behind you: one for every metre or so
                lay-a  lay-b      the arrow finds its disc, on the note of its letter   lift  it is taken up   back  it returns to its socket
                mark  unmark      the > and the second ring go in, and come out          blame  the part that is to blame turns red
                question          a strip of paper leaves along the wire, and nothing comes back (2.6 s)
   The lighthouse  dim (it goes out)  low (it only just glows)  lighthouse (4 s: it catches, the lens turns, D major)   horn (the boats answer: 1.5 s after it)
                Then game.audio.layer('lamp', 1, 4) and game.audio.bed('beam', 1, 3)
   The tolls       alarm (the siren begins)   alarm-off (the key of Fani)      while it rings: game.audio.bed('alarm', 1, .03), then 0. Its bar: lift, back. Somebody passes: a
                bridge            6 s: the chains let go, it comes down, and at 5 s it lands.   Then game.audio.layer('bridge', 1, 4)
   Books, paper    glint (a book somewhere near: { x, z, far: 3 }, every 4 s or so)   book (it goes into the bag)   open-book
                already everywhere: page  note  stamp  award  rescue  goal  switch  lever  choice
   Small things    telescope (each E)   telegraph (Stathis taps)

   The wires hum by themselves, each one note, from where it stands: wire-lamp, and at the tolls wire-locked-a  wire-locked-b  wire-unlocked-a
                wire-unlocked-b  wire-alarm-a  wire-alarm-b, and on the road wire-lantern-1 … 4 from the village on.
                game.audio.bed(name, 0, .05): it stops. 1: it is back in its socket. At start() for every arrow that is already there: (name, 0, .01)
   The music       calm plays from the start. One more layer for every machine that comes alive, all of the same tune:
                game.audio.layer('turnstile' | 'lamp' | 'bridge', 1, 4)      at start() for what already works: (…, 1, .05)
                While a word is walked or tried out, every layer that is heard goes down to .1, so that each letter stands alone. After it, back to 1:
                for (const l of ['calm', ...alive]) game.audio.layer(l, .1, .6).   The same just before lighthouse and bridge, back when they are over.
                  null would silence what came alive: it means «as at the start»
   Under the feet   world.surface: 'stone', on the pier 'wood', on a disc or a rail 'bronze', on the beach and on the sand over the floor 'sand'
   Later regions   import { FLOOR } from '../coast/sounds.js': only what a floor needs (land/floor.js)
   By itself       waves, wind, gulls, water under the pier, boats on their ropes. For the sheet: pencil. Granny knits: needles. She hands over the bag: bag */
import { RATE, TAU, crackle, creak, filter, finish, hit, hz, latch, loop, mallet, mix, noise, note, ring, run, shape, sine, splash, step, sweep, takes, tape, thump, whoosh } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { EFFECTS as DOOR, LOUD as DOOR_LOUD } from '../yard/sounds.js';
import { chords, theme, under } from '../land/theme.js';

const HALF = RATE / 2, QUARTER = RATE / 4, A3 = hz(57), D5 = hz(74);
const puff = (len, f, q, fall, seed) => shape(filter(noise(len, seed), 'band', f, q), hit(.0008, fall));

/* ---------- The two letters ---------- */
/** a: the arm falls into its rest. Iron and thick wood, with a low A that stays. Its overtones carry it where a small speaker has no 220 Hz. */
const low = (k = 1, fall = .9) => {
  const x = ring(fall, [[A3, 1, fall], [A3 * 2, .55, fall * .7], [A3 * 3, .22, fall * .4], [A3 * 4.02, .12, .2]], .0012);
  mix(x, thump(110, .14, k), .7); mix(x, ring(.1, [[1240 + 20 * k, .4, .05], [2130, .25, .03]], .0005), .6);
  return mix(x, puff(.05, 900, .9, .04, k + 3), .6);
};
/** b: the coin on the rim of the slot. A high D, silver, with the shimmer of something thin that turns. */
const high = (k = 1, fall = .9) => {
  const x = ring(fall, [[D5, 1, fall], [D5 * 1.004, .3, fall * .8], [D5 * 2.0, .42, fall * .6], [D5 * 3.01, .16, .3], [D5 * 5.4, .2, .12], [D5 * 8.2, .1, .07]], .0006);
  return mix(x, latch(k + 5), .3);
};
const letter = make => () => takes(2, k => finish(make(k), .8, .0005, .12));
/** The same note under something that happens: at says when. */
const with_ = (x, make, at, g = 1, fall = .8) => mix(x, make(2, fall), g, at);

/* The siren of the tolls: two notes, one after the other, A and D, so that it fits the letters and the music. Reedy and round: it says «look here», not «thief».
   n seconds of it, whole turns of both notes, so that it can go on for ever. glide: how long it takes from one to the other */
const SIREN = 1.2, siren = (n, up = 0) => { const lo = hz(69), hi = hz(74), glide = .05, x = tape(n); let p = 0; for (let i = 0; i < x.length; i++) { const t = i / RATE, u = t % SIREN, k = u < SIREN / 2 ? Math.min(1, u / glide) : 1 - Math.min(1, (u - SIREN / 2) / glide), f = (hi + (lo - hi) * k) * (1 + .004 * Math.sin(TAU * 5 * t)); p += f / RATE; const s = TAU * p; x[i] = (Math.sin(s) + .34 * Math.sin(3 * s) + .2 * Math.sin(2 * s) + .1 * Math.sin(5 * s)) * (up ? Math.min(1, t / up) : 1) * .5; } return x; };

export const EFFECTS = {
  a: letter(low), b: letter(high),

  /* ---------- The turnstile ---------- */
  /* Three teeth of the ratchet, and the arm falls into its rest */
  bar: () => takes(2, k => { const x = tape(1.15); for (const [i, t] of [0, .06, .11].entries()) { mix(x, latch(k * 3 + i), .3 + .1 * i, t); mix(x, thump(210, .05, i + k), .3, t); } with_(x, low, .16, 1, .95); return finish(x, .8, .0005, .1); }),
  'bar-locked': () => takes(2, k => { const x = tape(.75); with_(x, low, 0, .8, .5); mix(x, thump(150, .1, k), .9); for (const [t, g] of [[.075, .5], [.135, .3], [.18, .15]]) { mix(x, ring(.07, [[860 + 30 * k, .6, .04], [1710, .35, .025]], .0005), g, t); mix(x, thump(180, .05, k + 4), g * .7, t); } return finish(x, .8, .0005, .08); }),
  /* On the rim, down the chute, and into a box where there are others */
  coin: () => takes(2, (k, r) => {
    const x = tape(1.25); with_(x, high, 0, 1, .95);
    for (const [i, t] of [.2, .29, .36].entries()) mix(x, ring(.08, [[3150 + 260 * i + 90 * k, .6, .035], [5200, .35, .02]], .0004), .26 - .04 * i, t + .01 * r());
    mix(x, thump(240, .07, k), .22, .47); for (let i = 0; i < 4; i++) mix(x, ring(.12, [[2700 + 700 * Math.abs(r()), .5, .06], [4900 + 500 * r(), .3, .03]], .0004), .2 - .035 * i, .47 + i * .035);
    return finish(x, .8, .0005, .1);
  }),
  green: () => { const x = tape(.6); mix(x, latch(3), .8); mix(x, mallet(81, .55, 'glass', 4), .6, .03); return finish(x, .5, .0005, .1); },
  red: () => { const x = tape(.4); mix(x, latch(6), .8); mix(x, mallet(69, .35, 'soft', 4), .6, .03); return finish(x, .5, .0005, .08); },
  /* A small hammer, and the ribbon moves on by one letter */
  print: () => takes(3, k => { const x = tape(.3); mix(x, latch(k), .8); mix(x, thump(340, .04, k), .7); for (let i = 0; i < 4; i++) mix(x, ring(.03, [[2300 + 60 * i, .5, .012]], .0004), .35, .07 + i * .024); mix(x, crackle(.14, 110, 3600, k), .5, .07); return finish(x, .5, .0004, .03); }),
  tear: () => takes(2, k => { const n = .3, x = tape(.42); mix(x, shape(filter(sweep(noise(n, k * 7), 'band', t => 2300 + 4200 * t / n, .8), 'high', 1100), t => Math.min(1, t / .006) * Math.min(1, (n - t) / .03) * (.55 + .45 * Math.sin(t * TAU * (90 + 140 * t))))); mix(x, crackle(.36, 120, 3600, k), .5); mix(x, puff(.04, 2600, 1, .03, k), .7, n - .03); return finish(x, .5, .0008, .04); }),
  /* Three strokes of a short broom, and the grains that roll on */
  sweep: () => { const x = tape(1.75); for (const [i, at] of [0, .5, 1].entries()) { const n = .46, arc = t => Math.sin(Math.PI * Math.min(1, t / n)); mix(x, shape(sweep(noise(n, 11 + i), 'band', t => 1500 + 1900 * arc(t), .8), t => Math.min(1, t / .02) * arc(t) ** .7), 1 - .12 * i, at); mix(x, crackle(n, 140, 4300, 21 + i), .5, at + .04); } mix(x, crackle(.3, 40, 4000, 9), .25, 1.42); return finish(x, .5, .004, .08); },
  shine: () => { const x = tape(1.2); [81, 86, 93].forEach((m, i) => mix(x, ring(.95, [[hz(m), 1, .9], [hz(m) * 2.76, .14, .25]], .004), .8 - .16 * i, i * .075)); mix(x, whoosh(.5, 2600, 7200, 5), .25); return finish(x, .5, .002, .2); },
  /* A plate turns over on its pin */
  flip: () => takes(2, k => { const x = tape(.6); mix(x, latch(k), .4); mix(x, whoosh(.16, 700, 2400, k + 8), .5); mix(x, thump(260, .08, k), .8, .15); mix(x, ring(.4, [[D5 / 2, .5, .3], [D5 * 1.5, .3, .2], [1910, .3, .06]], .0006), .8, .15); return finish(x, .7, .0005, .06); }),

  /* ---------- A floor ---------- */
  /* A lantern on small wheels: it sets off, runs, and is caught */
  roll: () => takes(2, k => {
    const n = .7, x = tape(.86), v = t => Math.sin(Math.PI * Math.min(1, t / n)) ** .7;
    mix(x, shape(sweep(noise(n, k * 5), 'band', t => 420 + 800 * v(t), 1.6), t => v(t) * .9)); mix(x, shape(sine(n, t => 196 + 98 * v(t)), v), .22);
    for (let t = .03, i = 0; t < n - .02; t += .1 - .055 * v(t), i++) mix(x, ring(.05, [[1420 + 40 * (i % 3), .5, .025], [2480, .3, .016]], .0005), .4, t);
    mix(x, latch(k), .5, n); mix(x, thump(170, .08, k), .5, n);
    return finish(x, .6, .002, .06);
  }),
  /* A bronze plate as wide as a room, under one foot */
  disc: () => takes(3, k => { const x = tape(1.1); mix(x, thump(98 + 4 * k, .16, k), .8); mix(x, ring(1.05, [[146.8, .7, .9], [293.7, .8, .8], [440.5, .45, .55], [881, .16, .3], [1395, .1, .12]], .003), .8); return finish(x, .7, .0008, .2); }),
  stuck: () => takes(2, k => { const x = tape(.26); mix(x, thump(230 + 10 * k, .07, k)); mix(x, ring(.12, [[330 + 8 * k, .6, .06], [690, .3, .035]], .001), .8); return finish(x, .6, .0005, .03); }),
  /* The hum sinks away, the plug comes out, and the wire hits the ground twice */
  unplug: () => { const x = tape(.95); mix(x, latch(4), .7); mix(x, shape(sine(.3, t => 150 * 2 ** (2 * Math.sin(Math.min(1, t / .03) * Math.PI / 2)) * 2 ** (-7 * t)), hit(.002, .35)), .7); mix(x, crackle(.14, 160, 4600, 3), .7, .01); for (const [t, g] of [[.42, .8], [.56, .4], [.64, .2]]) { mix(x, thump(200, .06, t * 50), g * .7, t); mix(x, puff(.08, 1500, .7, .07, t * 90), g, t); } return finish(x, .7, .0005, .06); },
  /* A strip of bronze comes off its roll */
  reel: () => takes(4, (k, r) => { const x = tape(.36); for (let i = 0; i < 4; i++) mix(x, ring(.05, [[1750 + 50 * k, .5, .025], [2900 + 80 * i, .3, .016]], .0005), .7 - .1 * i, i * (.045 + .004 * r())); mix(x, shape(filter(noise(.3, k * 3), 'band', 2600 + 200 * k, 2), t => Math.sin(Math.PI * Math.min(1, t / .3)) * .6)); mix(x, ring(.32, [[587 + 6 * k, .3, .2]], .01), .5); return finish(x, .5, .0006, .05); }),
  /* It falls into its groove, and the disc it has found answers */
  'lay-a': () => lay(low), 'lay-b': () => lay(high),
  lift: () => { const x = tape(.55); mix(x, latch(7), .7); mix(x, shape(sweep(noise(.4, 9), 'band', t => 500 + 5200 * t, 2.4), t => Math.sin(Math.PI * Math.min(1, t / .4)) ** .8), .9, .02); mix(x, shape(sine(.36, t => 220 + 420 * t), t => Math.sin(Math.PI * Math.min(1, t / .36))), .3, .02); return finish(x, .6, .0006, .06); },
  back: () => { const x = tape(.6); mix(x, latch(2), .3); mix(x, shape(sweep(noise(.3, 9), 'band', t => 2300 - 5200 * t, 2.4), t => Math.sin(Math.PI * Math.min(1, t / .3)) ** .8), .8); mix(x, thump(190, .1, 3), .8, .29); mix(x, latch(3), .7, .3); return finish(x, .6, .0006, .06); },
  /* A ring of bronze set down in the middle of the disc */
  mark: () => { const x = tape(1.5); mix(x, thump(120, .16, 2), .8); mix(x, latch(2), .4); for (const [m, g] of [[62, 1], [69, .8], [74, .5]]) mix(x, ring(1.45, [[hz(m), g, 1.3], [hz(m) * 2, g * .35, .7], [hz(m) * 2.76, g * .12, .2]], .001), .7); return finish(x, .8, .0005, .25); },
  unmark: () => { const x = tape(.7); mix(x, latch(5), .5); mix(x, ring(.6, [[hz(69), .7, .3], [hz(62), .8, .4], [hz(69) * 2.76, .15, .1]], .002), .7, .03); mix(x, whoosh(.25, 500, 1500, 4), .3, .03); return finish(x, .6, .0005, .1); },
  /* It asks to be looked at. Nobody is told off: two felt notes next to each other, no buzzer */
  blame: () => { const x = tape(.95); mix(x, mallet(64, .8, 'soft', 2)); mix(x, mallet(62, .8, 'soft', 3), .9, .012); mix(x, mallet(76, .4, 'soft', 4), .3, .01); return finish(x, .6, .003, .2); },
  /* Off it goes along the wire. A tick, further away, and one more. Then you are still listening */
  question: () => {
    const x = tape(2.6); mix(x, latch(3), .5); mix(x, crackle(.3, 120, 3400, 3), .5); mix(x, shape(sweep(noise(1.1, 8), 'band', t => 900 + 2600 * t, 3), t => Math.min(1, t / .1) * Math.exp(-t * 3)), 1, .1);
    for (const [t, g] of [[.45, .5], [.8, .26], [1.2, .13], [1.65, .06]]) mix(x, ring(.12, [[2349, .5, .06], [3520, .3, .04]], .0006), g, t);
    mix(x, shape(ring(2.3, [[hz(76), .5, 2.6], [hz(76) * 2, .16, 1.6]], .25), t => Math.min(1, (2.3 - t) / .6)), .16, .25); return finish(x, .6, .0006, .3);
  },

  /* ---------- The lighthouse ---------- */
  up: () => handle(low, 1), down: () => handle(high, 2),
  dim: () => { const n = 1.3, x = tape(1.4), f = t => 294 * 2 ** (-1.6 * (t / n) ** 1.4); mix(x, latch(2), .5); for (const [k, g] of [[1, 1], [2, .5], [3, .25]]) mix(x, shape(sine(n, t => k * f(t)), t => Math.min(1, t / .01) * Math.exp(-t * 2.4)), g * .5); mix(x, shape(sweep(noise(n, 5), 'low', t => 2400 * Math.exp(-t * 3) + 120, .8), t => Math.exp(-t * 3)), .35); return finish(x, .6, .001, .15); },
  low: () => { const n = 1.5, x = tape(n); mix(x, latch(5), .5); for (const [m, g] of [[50, .6], [57, .8], [62, .6], [69, .3]]) mix(x, shape(sine(n, () => hz(m)), t => Math.min(1, t / .35) * Math.min(1, (n - t) / .8)), g * .5, .02); mix(x, crackle(.35, 40, 3600, 4), .3, .02); return finish(x, .6, .0008, .1); },
  /* The arc catches at the third try, the lens begins to turn, and there is light: D major, from the bottom up */
  lighthouse: () => {
    const x = tape(4.4);
    for (const [t, g] of [[0, .6], [.22, .7], [.4, 1]]) { mix(x, latch(t * 20 + 1), g * .5, t); mix(x, crackle(.12, 200, 4200, t * 30 + 2), g * .7, t); }
    mix(x, whoosh(1.1, 220, 2600, 9), .7, .4); mix(x, thump(74, .5, 4), .9, .85);
    [50, 57, 62, 66, 69, 74].forEach((m, i) => { const n = 3.5, g = [.5, .6, .8, .6, .6, .4][i], c = i % 2 ? 1.0015 : .9988; mix(x, shape(mix(mix(sine(n, () => hz(m) * c), sine(n, () => hz(m) * 2.001), .4), sine(n, () => hz(m) * 3), .16), t => Math.min(1, t / (.12 + .06 * i)) * Math.exp(-Math.max(0, t - .5) * .55) * Math.min(1, (n - t) / 1.2)), g * .42, .85); });
    ['D4', 'A4', 'D5', 'F#5', 'A5'].forEach((n, i) => mix(x, note('santouri', n, 1.7), .42 - .03 * i, .85 + i * .11));
    return finish(x, .85, .0006, .5);
  },
  /* Three boats, none of them in a hurry */
  horn: () => { const x = tape(3.6); for (const [n, at, secs, g] of [['D3', 0, 1.3, 1], ['A3', .9, 1.2, .7], ['F#3', 1.75, 1.6, .45]]) mix(x, shape(note('brass', n, secs), t => Math.min(1, t / .06)), g, at); return finish(filter(x, 'low', 2600), .7, .004, .3); },

  /* ---------- The tolls ---------- */
  alarm: () => { const x = tape(1.3); mix(x, latch(5), .6); mix(x, shape(siren(1.2, .06), t => Math.min(1, (1.2 - t) / .3))); return finish(x, .7, .001, .1); },
  /* The key turns, and it runs down */
  'alarm-off': () => { const x = tape(.75), f = t => 587 * 2 ** (-2.2 * t / .5); mix(x, shape(sine(.5, f), t => Math.min(1, t / .01) * (1 - t / .5)), .45); mix(x, shape(sine(.5, t => 3 * f(t)), t => (1 - t / .5) ** 2), .12); mix(x, latch(3), .8, .16); mix(x, thump(172, .1, 3), 1, .3); mix(x, ring(.3, [[596, .5, .12], [1330, .3, .07]], .0008), .8, .3); return finish(x, .7, .0005, .06); },
  bridge: () => {
    const x = tape(6.9), down = 5;
    for (const [i, t] of [0, .12, .2, .27].entries()) { mix(x, latch(i + 2), .5, t); mix(x, thump(120, .15, i), .6, t); }
    /* The chain: link after link, slow, faster, and held back at the end */
    for (let t = .4, i = 0; t < down - .1; i++) { const u = (t - .4) / 4.5; mix(x, ring(.11, [[(1050 + 90 * (i % 4)), .5, .06], [2270 + 70 * (i % 3), .4, .04], [3600, .16, .02]], .0005), .3 + .1 * Math.sin(i), t); mix(x, thump(150 + 10 * (i % 3), .06, i), .25, t); t += .2 - .1 * Math.sin(Math.PI * u); }
    mix(x, shape(filter(noise(4.7, 8), 'low', 340), t => Math.min(1, t / .6) * Math.min(1, (4.7 - t) / .3)), .55, .3); mix(x, creak(4.4, 9, 24, 44), .55, .4);
    mix(x, thump(62, .7, 3), 1.7, down); mix(x, thump(140, .3, 4), 1, down + .005); mix(x, ring(1.7, [[73.4, 1, 1.2], [146.8, .9, 1.3], [220, .7, 1.2], [293.7, .5, 1], [440, .3, .7]], .002), .8, down); mix(x, puff(.5, 700, .5, .5, 6), .9, down); mix(x, thump(120, .2, 7), .5, down + .19);
    mix(x, splash(.9, 3), .3, down + .25);
    return finish(x, .9, .0008, .3);
  },

  /* ---------- Books, paper, small things ---------- */
  glint: () => { const x = tape(1.1); [86, 93].forEach((m, i) => mix(x, ring(.95, [[hz(m), 1, .9], [hz(m) * 1.003, .3, .8], [hz(m) * 2.76, .12, .2]], .001), .9 - .2 * i, i * .09)); return finish(x, .4, .0008, .2); },
  book: () => { const x = tape(1.3); mix(x, thump(150, .12, 3), .9); mix(x, puff(.09, 700, .8, .08, 5), .8); mix(x, whoosh(.3, 900, 3600, 7), .4, .05); mix(x, crackle(.25, 90, 3200, 5), .3, .06); [74, 81, 86].forEach((m, i) => mix(x, mallet(m, .8, 'glass', i + 2), .34, .16 + i * .08)); return finish(x, .7, .0006, .2); },
  'open-book': () => { const x = tape(.75); mix(x, creak(.24, 50, 90, 12), .4); mix(x, thump(170, .1, 5), .8, .2); mix(x, whoosh(.32, 1400, 4600, 9), .6, .22); mix(x, crackle(.34, 120, 3700, 8), .4, .24); return finish(x, .6, .002, .08); },
  telescope: () => takes(3, k => { const x = tape(.42); mix(x, shape(sweep(noise(.24, k * 9), 'band', t => 700 + 3000 * t, 2), t => Math.sin(Math.PI * Math.min(1, t / .24))), .6); mix(x, latch(k), .4); mix(x, latch(k + 3), .8, .22); mix(x, ring(.18, [[620 + 25 * k, .5, .1], [1480, .3, .06]], .0006), .7, .22); return finish(x, .5, .0006, .05); }),
  /* The first take taps an a, .-  the second a b, -...  and the third a word of both */
  telegraph: () => ['.-', '-...', '-... .-'].map((code, k) => { const x = tape(.16 + code.length * .2); let t = .005; for (const c of code) { if (c === ' ') { t += .14; continue; } const d = c === '-' ? .15 : .05; mix(x, latch(k + 2), .8, t); mix(x, thump(420, .03, k), .5, t); mix(x, latch(k + 9), .45, t + d); t += d + .075; } return finish(x, .5, .0005, .03); }),

  /* ---------- Under the feet, and what nobody asked for ---------- */
  'step-sand': () => step(76, 1500, { len: .2, extra: (x, k) => { mix(x, crackle(.17, 260, 3900, k), .55, .004); mix(x, shape(filter(noise(.16, k * 19), 'band', 2300, .7), t => Math.sin(Math.PI * Math.min(1, t / .16)) ** 1.5), .35, .01); } }),
  /* Discs and rails: thick bronze on the ground, quiet enough to leave room for the letters */
  'step-bronze': () => step(124, 2100, { len: .3, extra: (x, k) => mix(x, ring(.28, [[293.7 + 3 * k, .3, .22], [881 + 6 * k, .14, .12], [1960, .08, .06]], .0008), 1) }),
  /* Small water between the posts of the pier */
  lap: () => takes(4, (k, r) => { const x = tape(1); for (const [t, g] of [[0, 1], [.34 + .06 * r(), .6]]) { mix(x, shape(sweep(noise(.5, k * 13 + t * 20), 'band', u => 380 + 900 * Math.sin(Math.PI * Math.min(1, u / .4)), 1.6), u => Math.min(1, u / .05) * Math.exp(-u * 8)), g, t); for (let i = 0; i < 3; i++) { const f = 420 + 420 * Math.abs(r()); mix(x, shape(sine(.07, u => f * (1 + u * 9)), hit(.004, .06)), .2 * g, t + .08 + .22 * Math.abs(r())); } } return finish(x, .5, .004, .1); }),
  /* A rope that takes the weight of a boat, and gives it back */
  boat: () => takes(3, k => { const x = tape(1.5); mix(x, creak(.6, 20 + 3 * k, 34, k + 70), .8); mix(x, creak(.5, 30, 17 + 2 * k, k + 80), .55, .75); mix(x, thump(132 + 8 * k, .16, k), .35, 1.2); return finish(filter(x, 'low', 2600), .5, .01, .1); }),
  gull: () => takes(4, (k, r) => {
    const calls = 1 + k % 3, x = tape(.45 * calls + .35);
    for (let i = 0; i < calls; i++) { const n = .34 + .05 * r(), f = t => (980 + 60 * k - 50 * i) * (1 + .5 * Math.sin(Math.PI * Math.min(1, t / n) ** .6)) * (1 + .02 * Math.sin(t * TAU * 34)); for (const [m, g] of [[1, 1], [2, .5], [3, .2]]) mix(x, shape(sine(n, t => m * f(t)), t => Math.sin(Math.PI * Math.min(1, t / n)) ** .8 * (.75 + .25 * Math.sin(t * TAU * 34))), g * (1 - .2 * i), i * .43); }
    return finish(x, .4, .01, .1);
  })
};
/** An arrow falls into its groove, on the note of its letter. */
function lay(make) { const x = tape(1.5); for (let i = 0; i < 3; i++) mix(x, ring(.05, [[1750 + 160 * i, .5, .025], [2900, .3, .016]], .0005), .3, i * .035); mix(x, thump(104, .2, 4), 1, .12); mix(x, latch(6), .5, .12); with_(x, make, .12, 1, 1.3); return finish(x, .8, .0005, .2); }
/** A long lever on the wall of the lighthouse. */
function handle(make, k) { const x = tape(1.3); mix(x, latch(k), .4); mix(x, creak(.24, 34 + 8 * k, 90, k + 20), .5, .01); mix(x, thump(140, .14, k), .7, .24); with_(x, make, .24, 1, 1); return finish(x, .8, .0008, .1); }

/* Up is home, down is a door left open. The same two notes as everywhere in the game, in the two lamps of the tower: glass and felt. */
Object.assign(EFFECTS, {
  yes: () => { const x = tape(1.5); mix(x, note('bells', 'A4', 1.1), .55); mix(x, mallet(69, .7, 'glass', 1), .6); mix(x, note('bells', 'D5', 1.35), .7, .14); mix(x, mallet(74, 1.1, 'glass', 2), .8, .14); mix(x, mallet(86, .9, 'glass', 3), .28, .14); return finish(x, .7, .0008, .3); },
  no: () => { const x = tape(1.15); mix(x, mallet(74, .55, 'soft', 1), .9); mix(x, mallet(69, .9, 'soft', 2), 1, .16); mix(x, mallet(57, .8, 'soft', 3), .4, .16); return finish(x, .6, .004, .25); }
});
/* The end of a long note, under the sea and the music, is heard by nobody and weighs as much as its beginning: 45 dB down it is over. */
export const brief = x => { const top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0) / 180, end = Math.min(x.length, x.findLastIndex(v => Math.abs(v) > top) + 1), fade = Math.min(end, .06 * RATE); for (let i = 0; i < fade; i++) x[end - 1 - i] *= i / fade; return x.slice(0, end); };
for (const [name, make] of Object.entries(EFFECTS)) EFFECTS[name] = () => [make()].flat().map(brief);
/* What the coast shares with others: the same functions, so nothing is made twice */
Object.assign(EFFECTS, { pencil: DOOR.pencil, needles: DOOR.needles, bag: DOOR.bag });

export const LOUD = {
  a: 1, b: 1, bar: 1, 'bar-locked': .95, coin: 1, yes: 1, no: .7, green: .5, red: .45, print: .6, tear: .6, sweep: .7, shine: .5, flip: .75,
  roll: .6, disc: .55, stuck: .7, unplug: .9, reel: .45, 'lay-a': 1.1, 'lay-b': 1.1, lift: .65, back: .65, mark: 1, unmark: .7, blame: .7, question: .75,
  up: 1, down: 1, dim: .8, low: .8, lighthouse: 1.5, horn: 1.1, alarm: .8, 'alarm-off': .9, bridge: 1.5,
  glint: .4, book: .95, 'open-book': .65, telescope: .7, telegraph: .5, 'step-sand': .5, 'step-bronze': .5, lap: .8, boat: .7, gull: .6,
  pencil: DOOR_LOUD.pencil, needles: DOOR_LOUD.needles, bag: DOOR_LOUD.bag
};
/** What a floor needs, for the sounds.js of every later region: export const EFFECTS = { ...FLOOR.EFFECTS, … }. The same functions, so they are made once. */
const FLOORS = ['a', 'b', 'yes', 'no', 'disc', 'roll', 'stuck', 'unplug', 'reel', 'lay-a', 'lay-b', 'lift', 'back', 'mark', 'unmark', 'blame', 'flip', 'shine', 'step-bronze'];
export const FLOOR = Object.fromEntries([['EFFECTS', EFFECTS], ['LOUD', LOUD]].map(([k, all]) => [k, Object.fromEntries(FLOORS.map(n => [n, all[n]]))]));

/* ---------- What does not stop ---------- */
/** A wire that waits for an answer: one note, a little electric, that swells twice in its loop. Whole numbers of turns, so there is no seam. */
const hum = midi => () => {
  const n = 3, x = tape(n, QUARTER), f = hz(midi), whole = v => Math.round(v * n) / n, up = f < 200 ? [1, .9, .6, .34, .2, .1] : [1, .6, .3, .16, .08, .04];
  up.forEach((g, k) => { for (const c of [.9985, 1.0015]) mix(x, sine(n, () => whole(f * (k + 1) * c), QUARTER), g * .5, 0, QUARTER); });
  return [QUARTER, shape(x, t => .75 + .25 * Math.sin(TAU * 2 * t / n) + .06 * Math.sin(TAU * whole(50) * t), QUARTER)];
};
/* Fourths and fifths of A and D: all six of the tolls together are one open chord, and each that stops leaves a gap in it. */
const D3 = hum(50), A3_ = hum(57), D4 = hum(62), E4 = hum(64), A4 = hum(69), E3 = hum(52);
export const LOOPS = {
  /* Three cicadas in the pine on the hill. Each scrapes in short strokes, swells, tires, and starts again before the other two have stopped */
  cicada: () => {
    const n = 6, x = tape(n + 1);
    [[4700, 17, 0, 1, 5], [5400, 21, .37, .7, 8], [4100, 14, .7, .55, 11]].forEach(([f, beat, ph, g, seed]) =>
      mix(x, shape(filter(noise(n + 1, seed), 'band', f, 9), t => (.25 + .75 * Math.max(0, Math.sin(TAU * beat * t)) ** 2) * (.18 + .82 * (.5 - .5 * Math.cos(TAU * (t / 3 + ph))) ** .8)), g));
    return loop(x, n);
  },
  'wire-lamp': A3_,
  'wire-locked-a': A3_, 'wire-locked-b': D4, 'wire-unlocked-a': E4, 'wire-unlocked-b': A4, 'wire-alarm-a': D3, 'wire-alarm-b': E3,
  'wire-lantern-1': D4, 'wire-lantern-2': A3_, 'wire-lantern-3': E4, 'wire-lantern-4': D3,
  /* The lens floats on its bath and turns: a warm deep chord that comes round, with the clockwork under it */
  beam: () => {
    const n = 8, x = tape(n, QUARTER), t1 = k => Math.round(k * n) / n;
    for (const [m, g, ph] of [[50, 1, 0], [57, .8, 1.5], [62, .6, 3], [69, .25, 4.5]]) mix(x, shape(sine(n, () => t1(hz(m)), QUARTER), t => .6 + .4 * Math.sin(TAU * t / n + ph), QUARTER), g, 0, QUARTER);
    for (let i = 0; i < n; i++) mix(x, ring(.06, [[i % 2 ? 1210 : 1500, .5, .03]], .0008, QUARTER), .3, i + .02, QUARTER);
    return [QUARTER, x];
  },
  /* The same two notes, over and over */
  alarm: () => { const n = SIREN * 2, x = tape(n + .1); mix(x, siren(n + .1)); return loop(x, n); }
};

const PIER = [[-20, 2.6], [-28, -2.6], [-36, 2.6], [-44, -2.6], [-50, 7]], BOATS = [[-30, 9], [-22, -9], [2, 30], [14, 34]];
export const AIR = {
  echo: .14,
  beds: [
    { name: 'sea', loud: .5 }, { name: 'sea', loud: .85, x: -40, z: 6, far: 22 }, { name: 'sea', loud: .9, x: 8, z: 36, far: 14 },
    { name: 'wind', loud: .5 }, { name: 'wind', loud: .9, x: 64, z: 0, far: 9 }, { name: 'wind', loud: .9, x: 84, z: 0, far: 14 }, { name: 'cicada', loud: 1, x: 82.5, z: 4, far: 13 },
    { name: 'beam', loud: 2.2, x: -70.5, z: 0, far: 12, on: 0 }, { name: 'alarm', loud: 1.6, x: 9.4, z: -42, far: 9, on: 0 },
    { name: 'wire-lamp', loud: 2.2, x: -56.5, z: 0, far: 5 },
    ...[['locked', -.9, -42], ['unlocked', -.5, -35.6], ['alarm', 5.9, -35.6]].flatMap(([s, x, z]) => [{ name: `wire-${s}-a`, loud: 1.6, x: x - 1.2, z, far: 3 }, { name: `wire-${s}-b`, loud: 1.6, x: x + 1.2, z, far: 3 }]),
    ...[[13, -16], [11, -21.5], [9, -27], [7, -32]].map(([x, z], i) => ({ name: `wire-lantern-${i + 1}`, loud: 1.3, x: x + 2.4, z, far: 2.5 }))
  ],
  now: [
    { name: 'gull', every: [8, 24], gain: .5, at: [[-20, 26], [-46, -20], [10, 38], [-64, 10], [30, 24]], far: 22 },
    { name: 'lap', every: [1.6, 5], gain: .6, at: PIER, far: 6 },
    { name: 'boat', every: [5, 14], gain: .6, at: BOATS, far: 8 }
  ]
};

/* ---------- Music ---------- */
/* The tune of the yard, A D F E D, with the light on it: here the F is sharp, and it goes at a walk. D with a C natural, as the islands play it.
   No chord has a note next to A or D, so the two letters fit wherever they fall. */
export const SCORE = piece({
  name: 'coast', key: 'D', tempo: 84,
  parts: {
    A: { chords: 'D | C | G | D | Bm | G | Am | D',
      tune: 'r:.5 A4:.5 D5:.5 F#5:.5 E5:1 D5:1 | r:.5 G4:.5 C5:.5 E5:.5 D5:1 C5:1 | r:.5 B4:.5 D5:.5 G5:.5 E5:1 D5:1 | A4:3 r:1 | r:.5 B4:.5 D5:.5 F#5:.5 A5:1 F#5:1 | G5:1.5 E5:.5 D5:1 B4:1 | C5:1 E5:1 A4:1 C5:1 | D5:3 r:1',
      second: 'F#5:4 | E5:4 | D5:4 | F#5:4 | F#5:4 | D5:4 | E5:4 | F#5:4' },
    B: { chords: 'G | D | C | G | Em | Bm | C | Asus4',
      tune: 'D5:1.5 B4:.5 G4:1 B4:1 | A4:3 D5:1 | E5:1.5 D5:.5 C5:1 E5:1 | D5:3 r:1 | G5:1.5 F#5:.5 E5:1 B4:1 | D5:1 F#5:1 B4:2 | C5:.5 D5:.5 E5:1 G5:1 E5:1 | D5:2 A4:1 r:1',
      second: 'G5:4 | F#5:4 | G5:4 | G5:4 | E5:4 | F#5:4 | E5:4 | E5:4' },
    C: { chords: 'D | D | Am | Am | C | G | D | D',
      tune: 'r:4 | r:2 A5:.5 F#5:.5 D5:1 | r:4 | r:2 A5:.5 E5:.5 C5:1 | r:4 | r:2 B4:.5 D5:.5 G5:1 | F#5:3 r:1 | r:2.5 A4:.5 B4:.5 D5:.5',
      second: 'A5:3 F#5:1 | D5:4 | E5:3 G5:1 | E5:4 | G5:3 E5:1 | D5:4 | F#5:4 | D5:4' },
    /* Every other time, once in three minutes, the quiet part belongs to the tune of the country (land/theme.js): somebody hums it an octave lower, the santouri only answers where he
       takes a breath, and he stops before the end */
    H: { chords: chords(), home: theme({ up: -12 }), second: under({ up: 12 }),
      tune: 'r:4 | r:2 G5:.5 E5:.5 C5:1 | r:4 | r:4 | r:2 B4:.5 D5:.5 G5:1 | r:2 A5:.5 E5:.5 C5:1 | r:4 | r:4' }
  },
  form: 'A B A H A B A C',
  layers: {
    calm: { tune: 'santouri', chords: 'guitar broken', bass: { play: 'bass slow', loud: .7 }, home: { play: 'clarinet', loud: .7 } },
    turnstile: { loud: .5, chords: 'marimba 1...5.3.', drums: { play: 'clock', loud: .6 } },
    lamp: { loud: .6, second: 'flute', chords: 'strings hold' },
    bridge: { loud: .55, tune: { play: 'bouzouki', only: 'A B', pan: .3 }, bass: 'bass walk', chords: 'lute off', drums: 'folk' }
  }
});
