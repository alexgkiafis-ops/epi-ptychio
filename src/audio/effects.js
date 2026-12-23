/* The sounds that every place has, made from scratch (`game.sound(name)`). Each entry gives one take or more of the same sound, so that repeated ones
   (steps, wings) never sound like a machine. What only one place needs lives in that place's sounds.js (docs/sound.md). */
import { RATE, TAU, blip, boing, coo, crackle, creak, filter, finish, hiss, hit, latch, level, mallet, mix, noise, ring, saw, shape, sine, splash, step, string, sweep, takes, tape, thump, whoosh, wing } from './kit.js';

/* A small crowd that means it, one of them first: «ωωω-έ!» from throats of every size, and a few pairs of hands. */
function hurray(k, r) {
  const x = tape(1.05);
  [165, 208, 262, 330, 415].forEach((f, i) => {
    const n = .62 + .1 * Math.abs(r()), at = i && .02 + .09 * Math.abs(r()), up = t => Math.min(1, Math.max(0, t / n - .22) / .3), src = saw(n, t => f * (1 + .05 * r.k) * (1 + .5 * up(t) - .12 * Math.max(0, t / n - .6)) * (1 + .012 * Math.sin(t * TAU * 6 + i)), i * .19), big = .85 + i * .09;
    const y = sweep(src, 'band', t => big * (480 + 90 * up(t)), 6);
    mix(y, sweep(src, 'band', t => big * (880 + 980 * up(t)), 8), .7); mix(y, sweep(src, 'band', () => big * 2600, 8), .25);
    mix(x, shape(y, t => Math.min(1, t / (i ? .05 : .012)) * Math.min(1, (n - t) / .22)), .8 - i * .08, at);
  });
  for (let i = 0; i < 9; i++) mix(x, shape(filter(noise(.05, k * 90 + i), 'band', 1100 + 700 * Math.abs(r()), 1.2), hit(.0008, .045)), .3 + .25 * Math.abs(r()), .16 + i * .088 + .03 * r());
  return finish(x, .7, .004, .12);
}
const takesOf = (n, make) => takes(n, (k, r) => { r.k = r(); return make(k, r); });

export const EFFECTS = {
  /* ---------- The pigeon and the ground ---------- */
  'step-stone': () => step(118, 2300),
  'step-tile': () => step(150, 3300, { extra: (x, k, r) => mix(x, ring(.05, [[1900 + 90 * k, .12, .03]]), 1) }),
  'step-soil': () => step(88, 1150, { len: .17, extra: (x, k, r) => { for (let i = 0; i < 9; i++) mix(x, shape(filter(noise(.012, k * 50 + i), 'band', 1800 + 1500 * Math.abs(r()), 2), hit(.0006, .01)), .4 * Math.abs(r()) + .1, .01 + .1 * Math.abs(r())); } }),
  'step-metal': () => step(140, 2600, { len: .34, extra: (x, k, r) => mix(x, ring(.32, [[523 * (1 + k * .015), .34, .28], [1187, .26, .2], [1893, .2, .14], [2960, .12, .08]]), 1) }),
  'step-wet': () => step(105, 1700, { len: .2, extra: (x, k, r) => { mix(x, shape(sweep(noise(.16, k * 91), 'band', t => 900 + 2600 * t / .16, 1.4), t => Math.min(1, t / .015) * Math.exp(-t * 26)), .9); for (let i = 0; i < 4; i++) { const f = 700 + 900 * Math.abs(r()); mix(x, shape(sine(.03, t => f * (1 + t * 22)), hit(.002, .03)), .3, .03 + .1 * Math.abs(r())); } } }),
  'step-wood': () => step(172, 1500, { len: .2, extra: (x, k, r) => mix(x, ring(.18, [[236 + 9 * k, .5, .13], [402 + 12 * k, .32, .09], [815, .16, .05]]), 1) }),
  'step-grass': () => step(84, 2100, { len: .19, extra: (x, k, r) => mix(x, crackle(.16, 130, 3600, k), .5, .006) }),

  /* The push of the foot comes first, at once, then the surprise of a pigeon that remembered it can fly. */
  jump: () => takes(3, k => {
    const x = tape(.3);
    mix(x, thump(150, .07, k), .6); mix(x, shape(filter(noise(.05, k), 'band', 1900, 1), hit(.001, .05)), 1.1);
    mix(x, coo(.2, 330 + 25 * k, .32, k), .6, .015); mix(x, shape(sweep(noise(.2, k * 5), 'band', t => 500 + 3200 * t, 1), t => Math.sin(Math.PI * Math.min(1, t / .2)) ** 1.5), .55, .01);
    return finish(x, .55, .0006, .05);
  }),
  flap: () => takes(4, k => wing(k, .6)),
  land: () => takes(3, k => { const x = tape(.3); mix(x, thump(88 + 9 * k, .2, k), .8); mix(x, shape(filter(noise(.08, k * 3), 'band', 1500 + 350 * k, .8), hit(.002, .08)), .8); mix(x, shape(filter(noise(.2, k * 7), 'band', 3400, .7), t => Math.min(1, t / .03) * Math.exp(-t * 22)), .22, .03); return finish(x, .75, .0008, .05); }),
  /* Sneakers on a wet floor: a squeal that slides down, pedalling feet, a splash. */
  slip: () => takes(2, k => {
    const n = .85, x = tape(n), sq = sine(.42, t => (1500 + 90 * k) * 2 ** (-1.5 * t / .42) * (1 + .05 * Math.sin(t * TAU * 31)));
    mix(x, shape(sq, t => Math.sin(Math.PI * Math.min(1, t / .42)) ** .6 * (.7 + .3 * Math.sin(t * TAU * 47))), .34);
    for (let i = 0; i < 6; i++) mix(x, shape(filter(noise(.05, k * 9 + i), 'band', 1500 + 350 * (i % 3), 1.4), hit(.002, .05)), .5 - i * .05, .16 + i * .085);
    mix(x, shape(sweep(noise(.5, k * 3), 'band', t => 2600 * Math.exp(-t * 3) + 500, .8), t => Math.min(1, t / .03) * Math.exp(-t * 8)), .5, .05);
    return finish(x, .7, .002, .08);
  }),
  /* What its body does (game.hero.act). It asks for these by itself. The beak: hard, small, a little proud of itself. */
  peck: () => takes(4, (k, r) => { const x = tape(.13); for (const [t, g] of [[0, 1], [.034 + .004 * r(), .28]]) { mix(x, ring(.09, [[1290 + 70 * k, .55, .032], [2540 + 60 * k, .3, .018], [560 + 20 * k, .8, .05]]), g, t); mix(x, shape(filter(noise(.012, k * 7), 'band', 3400, 1), hit(.0003, .008)), .7 * g, t); } return finish(x, .6, .0003, .03); }),
  throw: () => takes(3, k => { const x = tape(.42); mix(x, coo(.15, 370 + 22 * k, .3, k), .5); mix(x, whoosh(.32, 420, 2100 + 200 * k, k * 3), 1, .05); mix(x, whoosh(.1, 900, 2800, k * 5), .35, .02); return finish(x, .6, .003, .06); }),
  carry: () => takes(3, k => { const x = tape(.4); mix(x, thump(205 + 12 * k, .1, k), .55); mix(x, crackle(.2, 90, 2300, k), .5, .01); mix(x, coo(.24, 300 + 18 * k, .34, k + 2), .75, .09); return finish(x, .6, .001, .06); }),
  drop: () => takes(3, (k, r) => { const x = tape(.5); for (const [t, g, f] of [[0, 1, 1], [.135 + .01 * r(), .42, 1.16], [.215 + .012 * r(), .2, 1.3], [.265, .1, 1.4]]) { mix(x, thump((168 + 14 * k) * f, .16, k * 9 + t * 50), g, t); mix(x, ring(.12, [[(420 + 25 * k) * f, .4, .08], [(930 + 40 * k) * f, .22, .05]]), g, t); } return finish(x, .7, .0006, .06); }),
  cheer: () => takesOf(2, hurray),
  /* Knocked off its feet: a squawk, the blow, and feathers. */
  knock: () => takes(3, (k, r) => { const x = tape(.4), n = .17; mix(x, shape(filter(saw(n, t => (560 + 40 * k) * 2 ** (-1.1 * t / n) * (1 + .1 * Math.sin(t * TAU * 58))), 'band', 1250, 1.6), t => Math.min(1, t / .006) * Math.min(1, (n - t) / .05)), .8); mix(x, thump(150, .12, k), .5); for (let i = 0; i < 3; i++) mix(x, wing(k * 3 + i, .5), .5 - i * .12, .1 + i * .07); return finish(x, .65, .001, .05); }),
  /* It pulls, and nothing gives. */
  strain: () => takes(3, k => { const n = .26, x = tape(.34), f = t => (232 + 16 * k) * (1 + .22 * Math.min(1, t / n) ** 2) * (1 + .03 * Math.sin(t * TAU * 38)); mix(x, shape(filter(filter(saw(n, f), 'band', 620, 2.2), 'low', 1500), t => Math.min(1, t / .03) * Math.min(1, (n - t) / .05) * (.7 + .3 * Math.sin(t * TAU * 38))), 1); mix(x, crackle(.2, 60, 1900, k + 7), .16, .04); return finish(x, .6, .004, .05); }),
  sit: () => takes(2, k => { const x = tape(.4); mix(x, thump(112 + 8 * k, .16, k), .8); mix(x, crackle(.22, 75, 1700, k + 3), .45, .02); mix(x, coo(.18, 262 + 10 * k, -.12, k), .35, .14); return finish(x, .6, .002, .06); }),
  sad: () => takes(2, k => {
    /* It sinks and stays down. If it came back up it would be a question. */
    const x = tape(1.1), n = .7, f = t => (322 - 8 * k) * 2 ** (-.75 * Math.min(1, t / n) ** 1.3) * (1 + .014 * Math.sin(t * TAU * 21));
    mix(x, coo(.24, 338 - 8 * k, .05, k), .7);
    mix(x, shape(mix(sine(n, f), sine(n, t => 2 * f(t)), .2), t => Math.min(1, t / .05) * Math.min(1, (n - t) / .3) * (.76 + .24 * Math.sin(t * TAU * 21))), .9, .31);
    return finish(x, .6, .01, .1);
  }),

  /* ---------- Things ---------- */
  mop: () => takes(1, k => { const x = tape(.5); mix(x, thump(170, .22, 8), 1); mix(x, ring(.4, [[820, .3, .2], [1410, .2, .14], [2230, .12, .1]]), .8); mix(x, shape(filter(noise(.2, 5), 'band', 1300, .8), hit(.004, .2)), .5, .02); return finish(x, .75, .0006, .08); }),
  /* A wet mop, there and back: water pushed along the floor, the squeak of the pole where it turns, and what drips off it. */
  swab: () => takes(4, (k, r) => {
    const x = tape(1.05);
    for (const [at, n, low, top, g] of [[0, .46, 420, 1500 + 120 * k, 1], [.42, .5, 380, 1150 + 90 * k, .75]]) {
      const arc = t => Math.sin(Math.PI * Math.min(1, t / n));
      mix(x, shape(sweep(noise(n, k * 23 + at * 100), 'band', t => low + (top - low) * arc(t) ** 1.4, 2.4), t => arc(t) ** 1.1 * (.74 + .26 * Math.sin(t * TAU * (13 + 2 * k)))), g, at);
      mix(x, crackle(n - .06, 55, 1250, k * 3 + at * 10), .5 * g, at + .04);
    }
    mix(x, shape(sine(.09, t => 1080 + 70 * k + 2600 * t), t => Math.sin(Math.PI * Math.min(1, t / .09)) ** 2 * (.6 + .4 * Math.sin(t * TAU * 80))), .12, .4 + .03 * r());
    for (let i = 0; i < 3; i++) { const f = 680 + 500 * Math.abs(r()); mix(x, shape(sine(.04, t => f * (1 + t * 20)), hit(.002, .036)), .2, .5 + .45 * Math.abs(r())); }
    return finish(x, .6, .01, .08);
  }),
  open: () => [(() => { const x = tape(1.35); mix(x, latch(3), .55); mix(x, creak(1.1, 34, 78, 9), 1, .1); mix(x, thump(96, .22, 4), .34, 1.04); return finish(x, .62, .0008, .1); })()],
  close: () => [(() => { const x = tape(.95); mix(x, creak(.55, 70, 40, 12), .8, 0); mix(x, thump(88, .3, 6), .9, .54); mix(x, shape(filter(noise(.09, 61), 'band', 520, 1), hit(.001, .09)), .8, .54); mix(x, latch(5), .4, .58); return finish(x, .62, .002, .1); })()],
  locked: () => takes(2, k => { const x = tape(.5); for (const [t, g] of [[0, .7], [.085, 1], [.2, .8], [.27, .5]]) { mix(x, latch(k * 7 + t * 100), g * .7, t); mix(x, thump(128 + 8 * k, .12, k + t * 50), g * .75, t + .004); } return finish(x, .7, .0006, .06); }),
  /* Knuckles on a door, three times. */
  rap: () => takes(2, (k, r) => { const x = tape(.75); for (const [t, g] of [[0, .85], [.165 + .008 * r(), 1], [.335 + .012 * r(), .9]]) { mix(x, thump(196 + 9 * k, .13, k * 5 + t * 30), g, t); mix(x, ring(.16, [[318 + 6 * k, .45, .12], [702, .28, .07], [1240, .14, .04]]), g, t); } return finish(x, .7, .0006, .08); }),
  lever: () => takes(2, k => { const x = tape(.62); mix(x, latch(k * 3), .5); mix(x, creak(.3, 30 + 6 * k, 95, k + 20), .9, .03); mix(x, thump(132 + 10 * k, .2, k), 1, .35); mix(x, ring(.24, [[612 + 20 * k, .3, .16], [1370, .2, .1], [2210, .12, .06]]), .8, .35); return finish(x, .65, .001, .06); }),
  /* Something heavy slides open on stone, and stays open. */
  gate: () => [(() => { const n = 1.7, x = shape(filter(filter(noise(n, 71), 'low', 700), 'band', 260, .6), t => Math.min(1, t / .08) * Math.min(1, (1.25 - t) / .1) * (t < 1.25) * (.7 + .3 * Math.sin(t * TAU * 11 + 3 * Math.sin(t * 9)))); level(x, -17); mix(x, creak(1.15, 16, 34, 72), .5, .05); mix(x, crackle(1.15, 45, 1300, 9), .3, .06); mix(x, thump(74, .4, 9), 1, 1.24); mix(x, thump(190, .2, 10), .6, 1.245); mix(x, thump(80, .2, 11), .3, 1.42); return finish(x, .7, .01, .12); })()],
  /* The two sounds of the state: rubber on paper, and the bell on the counter that nobody answers. */
  stamp: () => takes(3, k => { const x = tape(.36); mix(x, latch(k), .35); mix(x, thump(118 + 8 * k, .17, k), 1, .055); mix(x, thump(330, .06, k + 4), .6, .055); mix(x, shape(filter(noise(.05, k * 3), 'band', 1500, .8), hit(.001, .045)), .7, .056); mix(x, crackle(.08, 90, 3000, k), .25, .2); return finish(x, .7, .0008, .05); }),
  bell: () => [(() => { const x = ring(1.9, [[2093, 1, 1.7], [2101, .5, 1.5], [4392, .34, .8], [6820, .2, .4], [9310, .08, .2]]); mix(x, latch(2), .35); return finish(x, .6, .0005, .3); })()],
  /* A pen in a hurry, and the full stop. */
  note: () => takes(3, (k, r) => {
    const x = tape(.86);
    let t = .01;
    for (let i = 0; t < .6; i++) { const d = .035 + .065 * Math.abs(r()), v = .5 + .5 * Math.abs(r()), f = 2500 + 1700 * Math.abs(r()), rub = 95 + 60 * Math.abs(r()); mix(x, shape(filter(filter(noise(d, k * 40 + i), 'band', f, .9), 'high', 700), u => Math.sin(Math.PI * Math.min(1, u / d)) ** .6 * (.72 + .28 * Math.sin(u * TAU * rub))), v, t); t += d + .008 + (i % 4 === 3 ? .05 : .016) * Math.abs(r()); }
    mix(x, thump(390, .05, k), .5, t + .05); mix(x, latch(k), .12, t + .05);
    return finish(x, .5, .002, .05);
  }),
  page: () => takes(2, k => { const x = tape(.5); mix(x, whoosh(.34, 1500, 5200, k + 60), .8); mix(x, crackle(.36, 150, 3800, k + 2), .5, .02); mix(x, shape(filter(noise(.06, k + 9), 'band', 950, .9), hit(.002, .06)), .6, .33); return finish(x, .5, .005, .06); }),
  /* The blackboard: one stroke of chalk, and the wet sponge that does not agree. */
  chalk: () => takes(4, (k, r) => {
    const n = .13 + .06 * Math.abs(r()), x = tape(n + .07), rub = 150 + 22 * k;
    mix(x, latch(k), .25); mix(x, thump(420, .03, k), .3);
    mix(x, shape(filter(filter(noise(n, k * 41), 'band', 2700 + 240 * k, 1), 'high', 1100), t => Math.min(1, t / .005) * Math.min(1, (n - t) / .03) * (.55 + .45 * Math.sin(t * TAU * rub))), 1, .003);
    mix(x, shape(sine(.045, t => 2300 + 170 * k + 1400 * t), t => Math.sin(Math.PI * t / .045) ** 2), .1, n - .045);
    return finish(x, .5, .0006, .02);
  }),
  wipe: () => takes(2, k => { const n = .66, x = tape(.86), arc = t => Math.sin(Math.PI * Math.min(1, t / n)); mix(x, shape(sweep(noise(n, k * 19), 'band', t => 520 + 1100 * arc(t), 1.7), t => Math.min(1, t / .03) * arc(t) ** .6 * (.8 + .2 * Math.sin(t * TAU * 23)))); mix(x, crackle(n - .1, 70, 1500, k + 30), .4, .03); mix(x, shape(sine(.05, t => 760 + 90 * k + 5200 * t), hit(.002, .045)), .16, .74); return finish(x, .55, .004, .05); }),
  /* A key turns and the bolt goes home. And its opposite: a dry «no», as if a hand had caught it. */
  lock: () => takes(2, k => { const x = tape(.62); for (const t of [0, .055]) mix(x, latch(k * 5 + t * 100), .45, t); mix(x, thump(172 + 9 * k, .13, k), 1, .19); mix(x, ring(.3, [[596 + 14 * k, .5, .12], [1330, .32, .08], [2470, .2, .04]], .0008), .8, .19); return finish(x, .65, .0005, .06); }),
  tock: () => takes(3, k => { const x = tape(.16); mix(x, thump(318 + 14 * k, .06, k)); mix(x, ring(.1, [[446 + 12 * k, .6, .045], [905, .25, .025]], .0008), .9); return finish(x, .6, .0005, .03); }),
  /* A lamp on its cord, a plank that finds its place, one more plate on the pile, and a spring. */
  switch: () => takes(2, k => { const x = tape(.3); mix(x, ring(.05, [[2900 + 160 * k, .6, .014], [4900, .35, .009]], .0004)); mix(x, ring(.05, [[2300, .5, .012], [3900, .3, .008]], .0004), .6, .042); mix(x, ring(.24, [[5230, .05, .2], [7110, .03, .14]], .01), 1, .05); return finish(x, .55, .0004, .04); }),
  plank: () => takes(3, (k, r) => { const x = tape(.42); for (const [t, g, f] of [[0, 1, 1], [.095 + .01 * r(), .34, 1.05]]) { mix(x, thump((142 + 9 * k) * f, .12, k + t * 50), g, t); mix(x, ring(.22, [[262 * f, .55, .15], [531 * f, .34, .1], [1060 * f, .16, .05]], .0008), g * .8, t); } return finish(x, .65, .0005, .05); }),
  plate: () => takes(4, (k, r) => { const f = 1 + .035 * k + .01 * r(), x = tape(.42); mix(x, thump(410, .03, k), .5); mix(x, ring(.4, [[1840 * f, .6, .3], [3090 * f, .34, .22], [4660 * f, .22, .13], [6880 * f, .1, .06]], .0006)); mix(x, ring(.12, [[2010 * f, .4, .07], [3420 * f, .2, .04]], .0006), .4, .028); return finish(x, .5, .0005, .06); }),
  spring: () => takes(2, k => { const x = boing(158 + 22 * k, .85); mix(x, latch(k), .2); return finish(x, .6, .0008, .1); }),
  /* An old mobile phone, heard through the side of a van. */
  phone: () => [(() => {
    const n = 2.3, x = tape(n);
    for (const at of [0, 1.15]) for (let i = 0; i < 8; i++) mix(x, shape(sine(.055, () => i % 2 ? 1480 : 1244), t => Math.min(1, t / .003) * Math.min(1, (.055 - t) / .008)), .5, at + i * .062);
    const buzz = shape(filter(noise(n, 6), 'low', 160), t => (t % 1.15 < .55 ? .5 + .5 * Math.sin(t * TAU * 42) : 0)); mix(x, buzz, 1.4);
    filter(filter(x, 'low', 1150, .9), 'peak', 520, 2, 8);
    return finish(x, .5, .003, .1);
  })()],

  /* ---------- Answers. All in D: audio.js turns them to whatever chord the music is on ---------- */
  /* The first thing you hear: a slow strum in D minor, where the music is about to begin. */
  start: () => [(() => {
    const x = tape(2.2);
    [146.83, 220, 293.66, 349.23, 440, 587.33].forEach((f, i) => { for (const c of [.9985, 1.0016]) mix(x, ring(2, [[f * c, 1, 2.2], [f * c * 2, .5, 1.2], [f * c * 3.003, .32, .8], [f * c * 4.01, .2, .5], [f * c * 5.02, .1, .3]], .0009), .16 * (1 - i * .06), i * .035); });
    mix(x, thump(73, .6, 2), .35); return finish(filter(x, 'high', 70), .7, .0008, .4);
  })()],
  /* Right goes home: from the fifth up to the root. Wrong is the same two notes the other way round, on felt: a door left open, not a buzzer. */
  right: () => [(() => { const x = tape(1); mix(x, mallet(69, .5, 'wood', 1), .8); mix(x, mallet(74, .8, 'wood', 2), 1, .085); mix(x, mallet(86, .8, 'glass', 3), .3, .085); return finish(x, .6, .0008, .2); })()],
  wrong: () => [(() => { const x = tape(.95); mix(x, mallet(62, .6, 'soft', 1), 1); mix(x, mallet(57, .8, 'soft', 2), .95, .16); mix(x, mallet(69, .5, 'soft', 3), .22, .16); return finish(x, .6, .004, .2); })()],
  choice: () => [(() => { const x = tape(.9); [62, 69, 74].forEach((m, i) => mix(x, string(440 * 2 ** ((m - 69) / 12), .8, { soft: .5, mute: .2, fall: 1.1, pick: .2, seed: m }), 1 - .16 * i, .045 * i)); return finish(filter(filter(x, 'high', 130), 'low', 5200), .5, .0008, .2); })()],
  /* A better mark: the stamp, and then the little bell of somebody who did not expect it either. */
  grade: () => [(() => { const x = tape(1.5); mix(x, thump(124, .16, 3), .7); mix(x, latch(5), .3); mix(x, crackle(.1, 120, 2300, 3), .3, .01); [[81, .2], [86, .31], [90, .42]].forEach(([m, at], i) => mix(x, mallet(m, .95, 'glass', i + 4), .62 + .1 * i, at)); return finish(x, .6, .0006, .2); })()],
  /* The goal has changed: two small bars of glass, the second a fourth higher. Heard often, so it is short and soft. */
  goal: () => [(() => { const x = tape(.75); mix(x, mallet(81, .35, 'glass', 5), .7); mix(x, mallet(86, .6, 'glass', 6), .9, .1); return finish(x, .5, .0008, .2); })()],
  click: () => [blip(330, 440, .11, .5)], back: () => [blip(392, 262, .12, .45)], hover: () => [blip(620, 640, .035, .16)], tick: () => [blip(880, 880, .03, .3)],

  /* ---------- Nobody asked ---------- */
  chirp: () => takes(5, (k, r) => {
    const x = tape(.75);
    let t = 0;
    for (let i = 0; i < 2 + k % 4; i++) { const f = 3300 + 500 * r() + 180 * k, d = .045 + .02 * Math.abs(r()), up = r() * .28; mix(x, shape(sine(d, u => f * (1 + up * Math.sin(Math.PI * u / d))), u => Math.sin(Math.PI * u / d) ** 1.4), .5, t); t += d + .035 + .06 * Math.abs(r()); }
    return finish(x, .4, .002, .05);
  }),
  coo: () => takes(3, k => { const x = tape(1.15); mix(x, coo(.22, 300 + 12 * k, .06, k), .7); mix(x, coo(.42, 345 + 14 * k, .16, k + 4), 1, .27); mix(x, coo(.3, 292 + 10 * k, .04, k + 8), .7, .76); return finish(x, .4, .01, .08); }),
  drip: () => takes(4, (k, r) => { const f = 900 + 260 * k, x = shape(sine(.16, t => f * (1 + 1.4 * Math.max(0, t - .012) * 8)), t => (t < .012 ? t / .012 : Math.exp(-(t - .012) * 42))); return finish(x, .4, .001, .03); }),
  splash: () => takes(2, k => finish(splash(.8, k * 11), .6, .001, .1)),
  scooter: () => [(() => {
    /* One goes by on the street behind the buildings every so often. This is Athens. */
    const n = 6, x = tape(n), pass = t => Math.exp(-(((t - 2.8) / 1.25) ** 2)), f = t => 92 * (1.06 - .11 / (1 + Math.exp(-(t - 2.8) * 3)));
    let p = 0; const r = hiss(3);
    for (let i = 0; i < x.length; i++) { p += f(i / RATE) / RATE; x[i] = ((p % 1) < .3 ? 1 : -.35) * (1 + .25 * r()) * pass(i / RATE); }
    return finish(filter(filter(x, 'low', 520, .8), 'high', 70), .5, .2, .4);
  })()]
};

/** How loud each one is. 1 is the common level (workshop.js): a thing that answers the player, a little over the music. Steps stay under it. */
export const LOUD = {
  'step-stone': .58, 'step-tile': .59, 'step-soil': .58, 'step-metal': .77, 'step-wet': .68, 'step-wood': .58, 'step-grass': .42,
  jump: .82, flap: .61, land: .89, slip: 1.34, peck: .7, throw: .8, carry: .7, drop: 1, cheer: 1.15, knock: 1.1, strain: .6, sit: .7, sad: .75,
  mop: .93, swab: .5, open: .88, close: .98, locked: 1.1, rap: 1.15, gate: 1.3, stamp: 1.1, bell: .9, note: .6, page: .5, phone: 1.74, splash: .9,
  chalk: .6, wipe: .6, lock: 1.1, tock: .9, switch: .6, plank: 1, plate: .8, spring: .9,
  start: 1.41, right: 1, wrong: .75, choice: .6, grade: 1.1, goal: .55, click: .81, back: .69, hover: .27, tick: .31, chirp: 2.06, coo: 1.72, lever: 1.1, drip: .98, scooter: 1.37
};
/** In D. audio.js turns them to the chord the music is on. */
export const TUNED = ['right', 'wrong', 'choice', 'grade', 'goal'];
/** Made first: what can be asked for on the start screen and in the first steps. EARLY: that, and what the yard does by itself. */
export const FIRST = ['start', 'goal', 'click', 'back', 'hover', 'tick', 'step-stone', 'step-tile', 'step-soil', 'step-metal', 'step-wet', 'jump', 'flap', 'land', 'slip', 'mop', 'open', 'close', 'locked'];
export const EARLY = [...FIRST, 'chirp', 'coo', 'drip', 'phone', 'scooter'];
