/* Every sound effect, made from scratch. Each entry returns one or more takes of the same sound,
   so that repeated ones (steps, wings) never sound like a machine. */
import { RATE, TAU, db, filter, finish, hiss, hit, mix, noise, shape, sine, sweep, tape } from './dsp.js';

const takes = (n, make) => Array.from({ length: n }, (_, i) => make(i + 1, hiss(i * 77 + 5)));
const ring = (n, list, attack = .0008) => { const x = tape(n); for (const [f, g, fall] of list) mix(x, shape(sine(n, () => f), hit(attack, fall)), g); return x; };

/* A rubber sole: a dull heel, then the scuff of the toe. */
const step = (heel, scuff, { level = .5, len = .13, extra } = {}) => takes(4, (k, r) => {
  const x = tape(len), f = heel * (1 + r() * .08);
  mix(x, shape(sine(len, t => f * (1 + .7 * Math.exp(-t * 90))), hit(.001, .07)), .9);
  mix(x, shape(filter(filter(noise(.06, k * 13), 'band', scuff * (1 + r() * .12), .9), 'high', 300), hit(.0015, .05)), .75);
  mix(x, shape(filter(noise(.05, k * 29), 'band', scuff * 1.5, .8), t => Math.min(1, t / .008) * Math.exp(-t * 90)), .35, .022 + r() * .004);
  extra?.(x, k, r);
  return finish(x, level, .0005, .02);
});

/* A pigeon's «γκρου»: a throaty purr that bends up and back. */
function coo(len, f, bend, seed) {
  const x = sine(len, t => f * (1 + bend * Math.sin(Math.PI * Math.min(1, t / len)) + .012 * Math.sin(t * TAU * 27)));
  mix(x, sine(len, t => 2 * f * (1 + bend * Math.sin(Math.PI * Math.min(1, t / len)))), .18);
  shape(x, t => Math.sin(Math.PI * Math.min(1, t / len)) ** .7 * (.72 + .28 * Math.sin(t * TAU * 27)));
  return mix(x, shape(filter(noise(len, seed), 'band', f * 2.2, 2), t => Math.sin(Math.PI * t / len) * .5), .25);
}

/* One beat of a wing: air pushed, then the soft clap of feathers. */
const wing = (k, level) => {
  const x = shape(sweep(noise(.15, k * 31), 'band', t => 380 + 900 * Math.exp(-t * 26), .9), t => Math.min(1, t / .012) * Math.exp(-t * 24));
  mix(x, shape(filter(noise(.05, k * 17), 'band', 1500 + 120 * k, 1.2), hit(.001, .045)), .5, .012);
  mix(x, shape(sine(.08, t => 120 * Math.exp(-t * 6)), hit(.003, .08)), .7);
  return finish(x, level, .002, .03);
};

/* Wood that sticks and slips: a train of little knocks through the hollow of a door. */
function creak(len, from, to, seed) {
  const x = tape(len), r = hiss(seed);
  for (let t = .01; t < len - .05;) {
    const u = t / len, rate = from + (to - from) * u + 9 * Math.sin(u * 19);
    const i = Math.round(t * RATE); x[i] += .6 + .4 * r(); x[i + 1] -= .3;
    t += (1 + .22 * r()) / Math.max(12, rate);
  }
  const y = tape(len);
  for (const [f, q, g] of [[310, 9, 1], [690, 12, .8], [1240, 14, .55], [2150, 12, .3]]) mix(y, filter(x.slice(), 'band', f, q), g);
  return level(shape(y, t => Math.min(1, t / .05) * Math.min(1, (len - t) / .12)), -17);
}
const latch = seed => { const x = ring(.09, [[1850, .5, .05], [2900, .35, .035], [4300, .2, .02]]); return mix(x, shape(filter(noise(.02, seed), 'band', 2600, 1), hit(.0004, .015)), .8); };
const thump = (f, len, seed) => { const x = shape(sine(len, t => f * (1 + .6 * Math.exp(-t * 60))), hit(.0015, len)); return mix(x, shape(filter(noise(.06, seed), 'low', 900), hit(.001, .06)), .5); };

/* Buttons: a small wooden note that goes up for yes and down for back. */
const blip = (f, to, len, level) => { const x = shape(sine(len, t => f + (to - f) * Math.min(1, t / (len * .5))), hit(.0015, len)); mix(x, shape(sine(len, t => 2 * (f + (to - f) * Math.min(1, t / (len * .5)))), hit(.001, len * .5)), .3); mix(x, shape(filter(noise(.01, 3), 'band', 2400, 1), hit(.0003, .008)), .3); return finish(x, level, .0008, .02); };

export const EFFECTS = {
  'step-stone': () => step(118, 2300),
  'step-tile': () => step(150, 3300, { extra: (x, k, r) => mix(x, ring(.05, [[1900 + 90 * k, .12, .03]]), 1) }),
  'step-soil': () => step(88, 1150, { len: .17, extra: (x, k, r) => { for (let i = 0; i < 9; i++) mix(x, shape(filter(noise(.012, k * 50 + i), 'band', 1800 + 1500 * Math.abs(r()), 2), hit(.0006, .01)), .4 * Math.abs(r()) + .1, .01 + .1 * Math.abs(r())); } }),
  'step-metal': () => step(140, 2600, { len: .34, extra: (x, k, r) => mix(x, ring(.32, [[523 * (1 + k * .015), .34, .28], [1187, .26, .2], [1893, .2, .14], [2960, .12, .08]]), 1) }),
  'step-wet': () => step(105, 1700, { len: .2, extra: (x, k, r) => { mix(x, shape(sweep(noise(.16, k * 91), 'band', t => 900 + 2600 * t / .16, 1.4), t => Math.min(1, t / .015) * Math.exp(-t * 26)), .9); for (let i = 0; i < 4; i++) { const f = 700 + 900 * Math.abs(r()); mix(x, shape(sine(.03, t => f * (1 + t * 22)), hit(.002, .03)), .3, .03 + .1 * Math.abs(r())); } } }),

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
  mop: () => takes(1, k => { const x = tape(.5); mix(x, thump(170, .22, 8), 1); mix(x, ring(.4, [[820, .3, .2], [1410, .2, .14], [2230, .12, .1]]), .8); mix(x, shape(filter(noise(.2, 5), 'band', 1300, .8), hit(.004, .2)), .5, .02); return finish(x, .75, .0006, .08); }),

  open: () => [(() => { const x = tape(1.35); mix(x, latch(3), .55); mix(x, creak(1.1, 34, 78, 9), 1, .1); mix(x, thump(96, .22, 4), .34, 1.04); return finish(x, .62, .0008, .1); })()],
  close: () => [(() => { const x = tape(.95); mix(x, creak(.55, 70, 40, 12), .8, 0); mix(x, thump(88, .3, 6), .9, .54); mix(x, shape(filter(noise(.09, 61), 'band', 520, 1), hit(.001, .09)), .8, .54); mix(x, latch(5), .4, .58); return finish(x, .62, .002, .1); })()],
  locked: () => takes(2, k => { const x = tape(.5); for (const [t, g] of [[0, .7], [.085, 1], [.2, .8], [.27, .5]]) { mix(x, latch(k * 7 + t * 100), g * .7, t); mix(x, thump(128 + 8 * k, .12, k + t * 50), g * .75, t + .004); } return finish(x, .7, .0006, .06); }),
  /* An old mobile phone, heard through the side of a van. */
  phone: () => [(() => {
    const n = 2.3, x = tape(n);
    for (const at of [0, 1.15]) for (let i = 0; i < 8; i++) mix(x, shape(sine(.055, () => i % 2 ? 1480 : 1244), t => Math.min(1, t / .003) * Math.min(1, (.055 - t) / .008)), .5, at + i * .062);
    const buzz = shape(filter(noise(n, 6), 'low', 160), t => (t % 1.15 < .55 ? .5 + .5 * Math.sin(t * TAU * 42) : 0)); mix(x, buzz, 1.4);
    filter(filter(x, 'low', 1150, .9), 'peak', 520, 2, 8);
    return finish(x, .5, .003, .1);
  })()],

  /* The first thing you hear: a slow strum in D minor, where the music is about to begin. */
  start: () => [(() => {
    const x = tape(2.2);
    [146.83, 220, 293.66, 349.23, 440, 587.33].forEach((f, i) => { for (const c of [.9985, 1.0016]) mix(x, ring(2, [[f * c, 1, 2.2], [f * c * 2, .5, 1.2], [f * c * 3.003, .32, .8], [f * c * 4.01, .2, .5], [f * c * 5.02, .1, .3]], .0009), .16 * (1 - i * .06), i * .035); });
    mix(x, thump(73, .6, 2), .35); return finish(filter(x, 'high', 70), .7, .0008, .4);
  })()],
  click: () => [blip(330, 440, .11, .5)], back: () => [blip(392, 262, .12, .45)], hover: () => [blip(620, 640, .035, .16)], tick: () => [blip(880, 880, .03, .3)],

  chirp: () => takes(5, (k, r) => {
    const x = tape(.75);
    let t = 0;
    for (let i = 0; i < 2 + k % 4; i++) { const f = 3300 + 500 * r() + 180 * k, d = .045 + .02 * Math.abs(r()), up = r() * .28; mix(x, shape(sine(d, u => f * (1 + up * Math.sin(Math.PI * u / d))), u => Math.sin(Math.PI * u / d) ** 1.4), .5, t); t += d + .035 + .06 * Math.abs(r()); }
    return finish(x, .4, .002, .05);
  }),
  coo: () => takes(3, k => { const x = tape(1.15); mix(x, coo(.22, 300 + 12 * k, .06, k), .7); mix(x, coo(.42, 345 + 14 * k, .16, k + 4), 1, .27); mix(x, coo(.3, 292 + 10 * k, .04, k + 8), .7, .76); return finish(x, .4, .01, .08); }),
  drip: () => takes(4, (k, r) => { const f = 900 + 260 * k, x = shape(sine(.16, t => f * (1 + 1.4 * Math.max(0, t - .012) * 8)), t => (t < .012 ? t / .012 : Math.exp(-(t - .012) * 42))); return finish(x, .4, .001, .03); }),
  scooter: () => [(() => {
    /* One goes by on the street behind the buildings every so often. This is Athens. */
    const n = 6, x = tape(n), pass = t => Math.exp(-(((t - 2.8) / 1.25) ** 2)), f = t => 92 * (1.06 - .11 / (1 + Math.exp(-(t - 2.8) * 3)));
    let p = 0; const r = hiss(3);
    for (let i = 0; i < x.length; i++) { p += f(i / RATE) / RATE; x[i] = ((p % 1) < .3 ? 1 : -.35) * (1 + .25 * r()) * pass(i / RATE); }
    return finish(filter(filter(x, 'low', 520, .8), 'high', 70), .5, .2, .4);
  })()]
};

/* ---------- Loops: long sounds whose end flows into their beginning ---------- */

/** Fold the tail over the start, so the loop has no seam. */
function loop(x, seconds, rate = RATE) {
  const n = Math.round(seconds * rate), over = x.length - n, y = x.slice(0, n);
  for (let i = 0; i < over; i++) { const u = i / over; y[i] = x[i] * Math.sqrt(u) + x[n + i] * Math.sqrt(1 - u); }
  return y;
}
/* Tones with a whole number of cycles need no folding. */
const tones = (x, list) => { for (const [f, g] of list) mix(x, sine(x.length / LOW, () => f, LOW), g, 0, LOW); return x; };
const level = (x, rms) => { let s = 0; for (const v of x) s += v * v; const g = db(rms) / Math.sqrt(s / x.length); for (let i = 0; i < x.length; i++) x[i] *= g; return x; };
const LOW = RATE / 2;

export const LOOPS = {
  /* Wind in the pines, and the city far below. */
  yard: () => {
    const n = 13, turn = k => t => Math.sin(t * TAU * k / 11), w = sweep(noise(n, 41, LOW), 'band', t => 520 + 190 * turn(2)(t) + 110 * turn(3)(t + 2), .7, LOW);
    shape(w, t => .55 + .3 * turn(2)(t - .6) + .15 * turn(4)(t), LOW);
    mix(w, filter(filter(noise(n, 43, LOW), 'low', 170, .7, 0, LOW), 'high', 40, .7, 0, LOW), 1.6, 0, LOW);
    return [LOW, level(loop(w, 11, LOW), -26)];
  },
  /* Four air conditioners, none of them well. */
  coolers: () => {
    const x = tones(loop(filter(noise(5, 47, LOW), 'band', 620, .6, 0, LOW), 4, LOW), [[100, .36], [200, .18], [300, .1], [49, .18], [148, .11]]);
    return [LOW, level(shape(x, t => 1 + .12 * Math.sin(t * TAU * 1.5), LOW), -24)];
  },
  /* An empty room with a neon light. */
  room: () => [LOW, level(tones(loop(filter(filter(noise(7, 53, LOW), 'low', 240, .7, 0, LOW), 'high', 50, .7, 0, LOW), 6, LOW), [[100, .05], [300, .03], [500, .014]]), -34)]
};
