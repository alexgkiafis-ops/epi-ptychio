/* What the mountain sounds like (docs/places/mountain.md). A quarry that works by hand: stone, iron, rope, and people. A piece of the place never plays a sound, it says
   kit.heard(name, { x, y, z }), and the flow passes it on: game.sound(name, { x, z }). Every name the pieces say is here, and means what their head comments say.

   THE FLOW PASSES THEM ON as they are, but for two: the wagonette of the yard says roll, and roll is the lantern of a machine (FLOOR): HEARD = { roll: 'wagon' }. And a sack says how
                     high it falls. On the pile (x over 50) it is a step of the scale higher for each that lies under it: `sack-${Math.round((y - .42) / .4) + 1}`, else sack.
                     bell and start are said by the deck when it moves. Whoever rings it or lets it go does not ask for them once more. cable is start, for land/ride.js, which has no deck
   THE FOUR LETTERS  a is the low A and b the high D, as on every machine (FLOOR, coast/sounds.js). c is wood, the E over the b, d a small bell, the F sharp over that: the four notes the
                     tune of the country begins with (land/theme.js). Whoever walks over aaadddbbbbbcc hears where it stops: on the E, like the tune.
   THE BRIDGE        crane      .6 s: the arm begins to turn, or its carriage to run      pick     a stone leaves the heap           stone    the crane sets one down
                     chain      a hook runs down or up, .9 s              empty    it finds no hold, and swings
                     board      a board on its two ropes goes up or comes down, and knocks after .42 s
                     slide      a stone lets go of its place               splash   and meets the water five metres below
                     creak      1.5 s: something big gives a little and holds. An arch that leans, and on the deck the great wheel under a row that does not balance
                     rumble     2.6 s: a heap of stones slides off to both sides
                     rope       the man who held the arm lets go of its rope
                     lay  thud  a smaller stone, put down by hand: on the ground of Δέσπω, into a barrow, onto the donkey                 chisel   Δέσπω strikes once
   THE STATION       hook       a hook takes hold and the rope takes the weight: of a sack here, and on the deck of what is hung on the rope
                     sack       a sack falls onto others, into the wagonette             sack-1 … sack-8   onto the pile: D E F♯ G A B C D
                     push  pop  the same for the stack machine (land/stacker.js): onto the pile, and off it
                     whistle    the wagonette, before it goes: the little engines of the plain have the same one
                     wagon      5 s: it rolls from the gate to the edge                 rest     it stands
                     lamp       a lamp over a board lights                 lamp-off        train   7 s: back to the plain, for land/ride.js
   THE CABLE CAR     cart       1.8 s with hook at its end: what is hung goes onto the little cart, runs to the rope, and is lifted
                     unhook     1.8 s: the lever, the rope lets go of what hung last, and the cart takes it back                         gate    the little gate at the ladder
                     taut       the row balances: the rope pulls straight, an open fifth                     bell     of the cabin, two strokes
                     start      5 s: the great wheel turns and the row leaves                    arrive   it stops at the top with a jerk
                     crank      the capstan of Μήτσος, which he cannot turn any more             works    3 s: the dust flies off the machine of the ladder, and it runs
   THE PEOPLE        hammer     the sledge meets the wedge                 drag     a block on its sledge moves, one pull             bray    the donkey says no: «ι-α», twice
                     pot        the pot over the fire, stirred once. It is heard by itself where the fire burns in life.js, (36.9, 16.6): AIR below
   As on the coast   glint, and everything a machine on the ground needs (FLOOR): yes no disc roll stuck lift back mark unmark blame flip shine lay-a lay-b unplug reel
   By itself         wind in the cut faces of the quarry, the bay down in the ravine, the fire, a hammer far up the mountain, the bell of a goat
   Music             the tune of the country, slowly, as a band of the mountains plays it: a clarinet over one note that is held, and a lute that counts 3+3+2. Then the santouri looks for the
                     answer, then a pipe far away. calm from the start, and a layer for each thing that works again: hoist (a drum) shafts (a violin under the tune) lift (the bass) cable (the
                     accordion runs). game.audio.layer('hoist', 1, 4), and at start() for what already works: (…, 1, .05). It never goes home: that is for the sunset. */
import { RATE, TAU, crackle, filter, finish, hiss, hit, hz, latch, loop, mallet, mix, noise, note, ring, saw, shape, sine, splash, string, sweep, takes, tape, thump, whoosh } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { EFFECTS as COAST, FLOOR, LOUD as COAST_LOUD, brief } from '../coast/sounds.js';
import { EFFECTS as PLAIN, LOUD as PLAIN_LOUD } from '../plain/sounds.js';
import { chords, theme, under } from '../land/theme.js';

const QUARTER = RATE / 4, E5 = hz(76), F5 = hz(78), clamp = v => Math.max(0, Math.min(1, v));
const puff = (len, f, q, fall, seed) => shape(filter(noise(len, seed), 'band', f, q), hit(.002, fall)), full = x => { let top = 1e-9; for (const v of x) top = Math.max(top, Math.abs(v)); for (let i = 0; i < x.length; i++) x[i] /= top; return x; };
/** Stone on stone: a knock that is over at once. Stone does not ring. */
const clack = (f, g = 1, fall = .05) => ring(.2, [[f, .7 * g, fall], [f * 2.37, .5 * g, fall * .7], [f * 4.1, .3 * g, fall * .45], [f * 6.3, .15 * g, fall * .3]], .0005);
/** One link of a chain against the next. */
const link = (f, g = 1) => ring(.09, [[f, .6 * g, .05], [f * 1.48, .35 * g, .035], [f * 2.71, .3 * g, .025]], .0004);
const chain = (x, from, n, gap, seed, g = 1) => { const r = hiss(seed); for (let i = 0, t = from; i < n; i++, t += gap * (.6 + .8 * Math.abs(r()))) { mix(x, link(1500 + 900 * Math.abs(r())), g * (.5 + .5 * Math.abs(r())), t); mix(x, thump(280, .03, i), g * .3, t); } return x; };
/** Something heavy pulled over something rough: it comes in grains, around f Hz. */
function grind(len, f, seed, grain = 36) {
  const x = filter(noise(len, seed), 'band', f, .8), low = filter(noise(len, seed + 9), 'low', f / 3, .7), r = hiss(seed * 7 + 1);
  let level = .5, to = .5, next = 0;
  for (let i = 0; i < x.length; i++) { if (i >= next) { to = .12 + .88 * Math.abs(r()); next = i + RATE / grain * (.4 + 1.2 * Math.abs(r())); } level += (to - level) * .006; x[i] = (x[i] + 1.6 * low[i]) * level; }
  return full(shape(x, t => Math.min(1, t / .03) * Math.min(1, (len - t) / .09)));
}
/** Timber or rope under a load: it sticks and slips, `from` to `to` times a second, and what it is made of answers. bands: [Hz, q, gain] */
function groan(len, from, to, bands, seed) {
  const x = tape(len), y = tape(len), r = hiss(seed);
  for (let t = .004; t < len - .04;) { const i = Math.round(t * RATE); x[i] += .6 + .4 * r(); x[i + 1] -= .3; t += (1 + .25 * r()) / (from + (to - from) * t / len); }
  for (const [f, q, g] of bands) mix(y, filter(x.slice(), 'band', f, q), g);
  return full(shape(y, t => Math.min(1, t / .003) * Math.min(1, (len - t) / .15)));
}
const TIMBER = [[142, 7, 1], [318, 9, .8], [655, 11, .5], [1380, 12, .25]], ROPE = [[420, 8, 1], [930, 10, .7], [1760, 12, .4]], IRON = [[610, 14, 1], [1490, 16, .6], [2870, 16, .3]];
/** Small wheels under a load. v(t), 0 to 1: how fast. metres: in a second, at 1. They knock at every joint of the rail, first the one axle and then the other. low, high: Hz of what rolls */
function wheels(len, v, { metres, joint, base, low = 250, high = 980, knock = 122, iron = 840, seed = 7 }) {
  const x = tape(len), a = noise(len, seed), speed = t => clamp(v(t));
  mix(x, shape(filter(a.slice(), 'low', low, .8), speed), 1); mix(x, shape(filter(a, 'band', high, .7), t => speed(t) ** 1.5), .2);
  for (const back of [0, base]) for (let t = 0, s = -back, k = 0, i = 0; t < len - .05; t += .004) { s += metres * speed(t) * .004; if (s > k * joint) { k = Math.floor(s / joint) + 1; const g = speed(t); i++; mix(x, thump(knock, .05, i), .55 * g, t); mix(x, ring(.07, [[iron, .5, .035], [iron * 2.06, .3, .02]], .0005), .5 * g, t); } }
  return x;
}

/* ---------- The bridge ---------- */
const set = k => { const x = tape(1); mix(x, thump(47 + 4 * k, .42, k), 1); mix(x, thump(98 + 6 * k, .2, k + 2), .8, .004); mix(x, thump(205 + 9 * k, .1, k + 4), .7, .004); mix(x, clack(300 + 24 * k, 1, .09), 1.5, .003); mix(x, crackle(.4, 120, 1500, k), .9, .02); mix(x, puff(.32, 560, .6, .2, k), .9, .01); mix(x, thump(62, .16, k + 5), .35, .13); mix(x, clack(410 + 30 * k, .4), .8, .132); return x; };
const scrape = k => { const x = tape(.55); mix(x, grind(.5, 640 + 60 * k, k + 3, 44), .8); mix(x, clack(520 + 40 * k, .5), .6); mix(x, clack(700, .4), .5, .36 + .02 * k); return x; };
/** A stone goes under five metres further down: the slap, the hollow it leaves, what falls back, and the walls of the ravine say it once more. */
const plunge = k => {
  const n = 1.9, x = tape(n), r = hiss(k * 19);
  mix(x, shape(filter(noise(.2, k * 3), 'low', 1700, .7), hit(.003, .14)), 1); mix(x, thump(76 + 5 * k, .34, k), 1.1, .012);
  mix(x, shape(sine(.16, t => (190 + 14 * k) * (1 + 9 * t)), hit(.01, .14)), .6, .07);
  mix(x, splash(1.3, k + 4), .8, .03);
  for (let i = 0; i < 9; i++) { const f = 700 + 1500 * Math.abs(r()); mix(x, shape(sine(.045, t => f * (1 + 14 * t)), hit(.002, .04)), .2, .35 + .9 * Math.abs(r())); }
  const y = filter(x.slice(), 'low', 4600, .7);
  return mix(y, filter(x.slice(0, Math.round(1.2 * RATE)), 'low', 1300, .7), .22, .21);
};

/** A thick rope under a load, plucked by what is hung on it: dark, and soon over. */
const twang = (f, len, seed) => filter(shape(string(f, len, { soft: .8, fall: len, pick: .3, seed }), t => Math.min(1, t / .005)), 'low', 1100, .7);

/* ---------- The station ---------- */
/** A sack of flour onto others: the weight, the cloth, the grain that shifts. With a note it is nearly a drum: the weight is left to what lies below the note, so that one hears which it is. */
const sack = (k, f) => {
  const x = tape(.45);
  if (f) { mix(x, thump(58, .2, k), .55); mix(x, ring(.42, [[f, 1, .34], [f * 2, .42, .22], [f * 3.02, .16, .1]], .003), 1); } else { mix(x, thump(68 + 5 * k, .24, k), .9); mix(x, thump(186 + 9 * k, .13, k + 3), .5); }
  mix(x, puff(.24, 640 + 40 * k, .6, .14, k * 3), f ? .9 : 1.5); mix(x, crackle(.3, 160, 2600, k), f ? .5 : .7, .02);
  return x;
};
const STEPS = [50, 52, 54, 55, 57, 59, 60, 62];
const laid = () => takes(3, k => { const x = tape(.5); mix(x, thump(112 + 9 * k, .14, k), 1); mix(x, clack(760 + 70 * k, .8, .035), .8, .002); mix(x, crackle(.2, 150, 2200, k), .45, .015); mix(x, puff(.12, 900, .7, .08, k), .3); return finish(x, .7, .0005, .08); });
/** The great wheel begins to turn: the rope hums on the D and the A, higher as it pulls, and the teeth come quicker and quicker. */
const leaves = () => {
  const n = 5, x = tape(n), hum = tape(n), up = t => Math.min(1, t / 2.2), goes = t => Math.min(1, (n - t) / 1.4), pull = t => .94 + .06 * up(t);
  mix(x, thump(64, .3, 3), 1); mix(x, groan(1.2, 7, 26, TIMBER, 9), .4, .02);
  for (const [m, g, c] of [[38, 1, .997], [38, .9, 1.004], [45, .8, 1], [50, .45, 1.002]]) { const f = hz(m) * c; mix(hum, saw(n, t => f * pull(t), g), g); }
  mix(x, shape(filter(filter(hum, 'low', 700, .7), 'low', 1500, .7), t => up(t) ** 1.5 * goes(t)), .19);
  mix(x, shape(filter(noise(n, 11), 'band', 400, .5), t => up(t) * goes(t)), .55);
  for (let t = .5, gap = .6; t < n - .4; t += gap, gap = Math.max(.2, gap * .86)) mix(x, latch(Math.round(t * 9)), .28 * Math.min(1, (n - t) / 1.2), t);
  return finish(x, .75, .002, .7);
};

/* ---------- The people ---------- */
/** «Ι-α»: the breath in is thin and high and breaks, the breath out is low and rough. */
function bray(k) {
  const x = tape(1.95), voice = (len, from, to, mouth, rough, air, seed) => {
    const at = t => (from + (to - from) * (t / len) ** .6) * (1 + .025 * Math.sin(TAU * 29 * t) + .01 * Math.sin(TAU * 7.3 * t)), s = saw(len, at), y = tape(len);
    for (const [f, q, g] of mouth) mix(y, filter(s.slice(), 'band', f, q), g);
    mix(y, filter(noise(len, seed), 'band', mouth[1][0], 1.4), air);
    return shape(y, t => Math.sin(Math.PI * Math.min(1, t / len)) ** .5 * (1 - rough + rough * Math.abs(Math.sin(TAU * 41 * t))));
  };
  const IN = [[930, 4, 1], [2250, 5, .9], [3300, 5, .4]], OUT = [[540, 3, 1], [1080, 4, .9], [2450, 5, .3]];
  mix(x, voice(.34, 600 + 20 * k, 900, IN, .25, .16, k), .8); mix(x, voice(.52, 310, 196 - 6 * k, OUT, .6, .06, k + 1), 1, .36);
  mix(x, voice(.28, 640, 860 + 20 * k, IN, .25, .16, k + 2), .7, .96); mix(x, voice(.62, 290, 170, OUT, .65, .06, k + 3), .95, 1.26);
  return x;
}

const OWN = {
  c: () => takes(2, k => { const x = ring(.6, [[E5, 1, .32], [E5 * 2.8, .3, .08], [E5 * 5.2, .12, .04]], .0008); mix(x, thump(240, .07, k), .5); return finish(x, .75, .0005, .1); }),
  d: () => takes(2, k => { const x = ring(.8, [[F5, 1, .6], [F5 * 2.01, .35, .3], [F5 * 3.9, .15, .1]], .0006); mix(x, latch(k + 3), .25); return finish(x, .7, .0005, .1); }),

  /* ---------- The bridge ---------- */
  /* Twice for every stone, and a stone takes 1.2 s: so it is short */
  crane: () => takes(3, k => { const x = tape(.62), n = .56; mix(x, shape(groan(n, 24 + 3 * k, 13, TIMBER, k + 4), t => 1 - .7 * t / n), 1); mix(x, groan(.4, 46, 36, IRON, k + 8), .12, .04); chain(x, 0, 3, .15, k + 2, .22); return finish(x, .6, .002, .12); }),
  pick: () => takes(2, k => { const x = tape(.6); mix(x, clack(450 + 40 * k, 1, .06), 1); mix(x, thump(130, .1, k), .6); mix(x, grind(.3, 760 + 50 * k, k + 5, 50), .5, .02); mix(x, link(1400 + 120 * k), .5, .06); mix(x, crackle(.3, 110, 1700, k), .4, .05); return finish(x, .6, .0005, .08); }),
  stone: () => takes(2, k => finish(set(k), .85, .0006, .12)),
  chain: () => takes(2, k => { const x = tape(.95); chain(x, 0, 13, .062, k * 3 + 1); mix(x, shape(filter(noise(.9, k), 'band', 3600, 1.2), t => Math.min(1, t / .02) * Math.min(1, (.9 - t) / .3)), .05); return finish(x, .55, .0005, .1); }),
  empty: () => { const x = tape(1); mix(x, ring(.5, [[520, .6, .3], [1230, .4, .18], [2890, .25, .09]], .0006), .8); mix(x, thump(150, .07, 2), .5); chain(x, .12, 5, .13, 9, .4); return finish(x, .55, .0005, .15); },
  board: () => takes(2, k => { const x = tape(.75); mix(x, thump(270, .04, k + 6), .3); mix(x, groan(.42, 26, 54, ROPE, k + 1), .6); mix(x, thump(236 + 14 * k, .08, k), .9, .42); mix(x, ring(.16, [[430 + 20 * k, .6, .08], [1140, .3, .04]], .0008), .7, .422); mix(x, thump(250, .05, k + 3), .35, .54); return finish(x, .6, .002, .08); }),
  slide: () => takes(2, k => finish(scrape(k), .6, .002, .06)),
  splash: () => takes(2, k => finish(plunge(k), .8, .001, .3)),
  creak: () => { const n = 1.6, x = tape(n); mix(x, groan(1.5, 17, 5, [[96, 6, 1], [212, 8, .9], [470, 10, .55], [985, 12, .25]], 12), 1); mix(x, shape(filter(noise(1.5, 8), 'low', 150, .8), t => (t / 1.5) ** 1.5), 2.4); mix(x, grind(1.4, 380, 5, 22), .2, .05); for (const [t, f, g] of [[.62, 360, .6], [1.12, 430, .8], [1.4, 310, 1]]) { mix(x, clack(f, g, .07), .4, t); mix(x, thump(70, .14, t * 9), .5 * g, t); } return finish(x, .8, .002, .15); },
  rumble: () => { const n = 2.7, x = tape(n), r = hiss(41), arch = t => Math.sin(Math.PI * clamp(t / n)); mix(x, shape(filter(noise(n, 4), 'low', 190, .8), t => arch(t) ** .7), 3); mix(x, shape(grind(n, 520, 6, 30), arch), .5); for (let t = .02; t < n - .25; t += .018 + .1 * Math.abs(r()) * (.4 + Math.abs(t - 1.1))) { mix(x, clack(260 + 900 * Math.abs(r()), .4 + .6 * Math.abs(r()), .04), .5, t); if (r() > .5) mix(x, thump(60 + 40 * Math.abs(r()), .12, t * 50), .5, t); } return finish(x, .85, .004, .3); },
  /* It runs through his hands, the arm over there gives a groan, and the end of it falls on the ground */
  rope: () => { const x = tape(1.25), slip = .42; mix(x, twang(hz(33), .6, 6), 1.1); mix(x, shape(sweep(noise(slip, 21), 'band', t => 700 + 1500 * Math.sin(Math.PI * t / slip), 1.6), t => Math.min(1, t / .015) * (1 - t / slip) ** .6 * (.7 + .3 * Math.sin(TAU * 38 * t))), .8, .02); mix(x, groan(.6, 22, 9, TIMBER, 14), .3, .16); for (const [t, g] of [[.78, 1], [.92, .5], [1.01, .25]]) { mix(x, puff(.12, 620, .7, .09, t * 90), g, t); mix(x, thump(140, .07, t * 50), .5 * g, t); } return finish(x, .6, .001, .08); },
  lay: laid, thud: laid,
  chisel: () => takes(2, k => { const x = tape(.3); mix(x, ring(.12, [[2350 + 120 * k, .7, .05], [4100 + 90 * k, .4, .03]], .0004), .5); mix(x, puff(.06, 3000, .8, .03, k + 2), .5); mix(x, thump(330, .03, k), .3); return finish(x, .5, .0004, .05); }),

  /* ---------- The station ---------- */
  hook: () => takes(2, k => { const x = tape(1.05); mix(x, link(1250 + 100 * k, 1.2), .9); mix(x, thump(180, .06, k), .6); chain(x, .08, 3, .07, k + 5, .5); mix(x, twang(hz(38) * (1 + .01 * k), .9, k), 1.5, .05); mix(x, groan(.6, 18, 34, ROPE, k + 2), .22, .16); mix(x, groan(.5, 9, 14, TIMBER, k + 6), .3, .4); return finish(x, .65, .0005, .15); }),
  sack: () => takes(3, k => finish(sack(k), .65, .0008, .08)), push: () => takes(3, k => finish(sack(k + 3), .65, .0008, .08)),
  pop: () => takes(2, k => { const x = tape(.42); mix(x, shape(filter(noise(.26, k + 4), 'band', 820 + 60 * k, .8), t => Math.min(1, t / .012) * Math.min(1, (.26 - t) / .1)), .8); mix(x, thump(150 + 12 * k, .09, k), .6); mix(x, crackle(.22, 150, 2500, k + 2), .5, .04); return finish(x, .55, .001, .06); }),
  ...Object.fromEntries(STEPS.map((m, i) => [`sack-${i + 1}`, () => finish(sack(i % 3 + 1, hz(m)), .65, .0008, .08)])),
  /* It is slow to start, brakes for as long again, and stands after five seconds (yard.js). On a longer way it is far off by then */
  wagon: () => { const n = 5, x = wheels(n, t => t < 2.16 ? t / 2.16 : 1 - (t - 2.16) / 2.95, { metres: 3.24, joint: .9, base: 1.3 }); mix(x, thump(86, .2, 3), .6); mix(x, link(1650), .4, .01); return finish(x, .8, .001, .4); },
  rest: () => { const x = tape(.95), n = .16, at = t => 1500 - 2600 * t; mix(x, shape(sine(n, at), t => Math.min(1, t / .01) * (1 - t / n) * (.7 + .3 * Math.sin(TAU * 31 * t))), .35); mix(x, thump(92, .2, 4), 1, .07); mix(x, clack(330, .6, .06), .5, .073); chain(x, .12, 3, .09, 6, .4); mix(x, groan(.4, 24, 9, TIMBER, 3), .2, .2); return finish(x, .7, .001, .12); },
  lamp: () => { const x = tape(.8); mix(x, latch(4), .7); mix(x, ring(.7, [[hz(86), .5, .5], [hz(81), .4, .5], [hz(86) * 2.76, .1, .15]], .004), .6, .02); return finish(x, .5, .0004, .2); },
  'lamp-off': () => { const x = tape(.3); mix(x, latch(6), .6); mix(x, thump(260, .06, 2), .7, .005); mix(x, ring(.2, [[hz(74), .3, .12]], .002), .4, .01); return finish(x, .45, .0004, .08); },

  /* ---------- The cable car ---------- */
  /* What is hung goes onto it, it runs its six metres over the planks, and stops under the rope */
  cart: () => takes(2, k => { const run = t => { const u = (t - .36) / 1.15; return u > 0 && u < 1 ? 4 * u * (1 - u) : 0; }, x = wheels(1.68, run, { metres: 7.8, joint: .55, base: .7, low: 320, high: 700, knock: 190 + 12 * k, iron: 1180, seed: k + 3 }); mix(x, thump(170, .08, k), .7, .02); mix(x, latch(k + 1), .5, .02); mix(x, thump(120, .1, k + 4), .6, .33); mix(x, thump(150, .09, k + 2), .7, 1.5); mix(x, latch(k + 5), .4, 1.51); return finish(x, .55, .0005, .08); }),
  unhook: () => { const run = t => { const u = t < .6 ? t / .6 : (t - .86) / .86; return u > 0 && u < 1 ? 4 * u * (1 - u) * (t < .6 ? .7 : 1) : 0; }, x = wheels(1.85, run, { metres: 9, joint: .55, base: .7, low: 320, high: 700, knock: 196, iron: 1180, seed: 5 }); mix(x, latch(3), .8); mix(x, thump(240, .05, 2), .6); mix(x, thump(130, .08, 3), .5, .6); mix(x, link(1650), .9, .84); mix(x, twang(hz(45), .5, 4), 1.1, .85); mix(x, latch(2), .4, .9); mix(x, thump(150, .09, 4), .6, 1.71); return finish(x, .55, .0005, .08); },
  taut: () => { const x = tape(1.3); mix(x, twang(hz(38), 1.25, 8), 1.6); mix(x, twang(hz(45) * 1.003, 1.1, 10), 1.1, .012); mix(x, latch(4), .3); mix(x, thump(120, .08, 2), .4); return finish(x, .7, .001, .25); },
  crank: () => { const x = tape(1); for (const [i, t] of [0, .1, .21, .34, .5].entries()) { mix(x, latch(i + 2), .7 - .06 * i, t); mix(x, thump(310, .04, i), .5, t); } mix(x, groan(.45, 20, 8, IRON, 7), .25, .36); mix(x, thump(160, .1, 3), .9, .72); mix(x, clack(480, .5), .5, .722); return finish(x, .6, .0005, .1); },
  gate: () => { const x = tape(.9); mix(x, latch(2), .6); mix(x, whoosh(.55, 700, 1700, 3), .3, .01); for (let i = 0; i < 5; i++) mix(x, latch(i + 3), .3, .07 + i * .09); mix(x, thump(150, .1, 4), .7, .58); return finish(x, .6, .0005, .1); },
  /* A small bronze bell on a cord: its note is the A that every a is, two octaves up */
  bell: () => { const x = tape(2.7), A = hz(81), stroke = g => { const y = ring(2.2, [[A / 2, .3 * g, 2.2], [A, g, 1.9], [A * 1.335, .28 * g, 1.3], [A * 2, .45 * g, 1], [A * 2.52, .2 * g, .6], [A * 3.01, .16 * g, .5], [A * 4.2, .1 * g, .3]], .0007); return mix(y, latch(5), .35 * g); }; mix(x, stroke(1), 1); mix(x, stroke(.8), .8, .44); return finish(x, .6, .0004, .5); },
  start: leaves, cable: leaves,
  arrive: () => { const x = tape(1.1), at = t => hz(38) * 2 * (1 - .3 * Math.min(1, t / .3)); mix(x, shape(filter(saw(.4, at), 'low', 600, .7), t => Math.min(1, t / .01) * Math.min(1, (.4 - t) / .3)), .25); mix(x, whoosh(.3, 1800, 500, 5), .4); mix(x, thump(78, .24, 3), 1, .1); mix(x, clack(300, .5, .06), .4, .104); mix(x, groan(.6, 30, 9, TIMBER, 4), .35, .18); mix(x, link(1500), .3, .5); return finish(x, .8, .0005, .12); },
  /* A gust takes the sand off the drawing, a clockwork under it finds its step, and four small bars say that it runs */
  works: () => { const n = 3, x = tape(n), gust = t => Math.sin(Math.PI * clamp(t / .95)); mix(x, latch(6), .5); mix(x, thump(180, .06, 5), .4); mix(x, shape(filter(noise(.95, 17), 'band', 2700, .6), t => gust(t) ** 1.4), .5); mix(x, shape(crackle(.95, 260, 4200, 23), gust), .7); for (let t = .55, gap = .3, i = 0; t < n - .3; i++, t += gap, gap = Math.max(.15, gap * .86)) { const g = Math.min(1, (n - t) / 1.1); mix(x, latch(i % 4 + 2), .34 * g, t); mix(x, thump(i % 2 ? 190 : 150, .05, i), .3 * g, t); } for (const [m, t] of [[62, .95], [69, 1.16], [74, 1.37], [78, 1.62]]) mix(x, mallet(m, 1.2, 'glass', m), .36, t); return finish(x, .7, .004, .3); },

  /* ---------- The people ---------- */
  hammer: () => takes(4, k => { const x = tape(.5), f = 1010 + 70 * k; mix(x, ring(.45, [[f, .7, .34], [f * 2.71, .45, .18], [f * 5.2, .22, .07], [f * .52, .3, .16]], .0004), 1); mix(x, thump(150 + 8 * k, .09, k), .9); mix(x, puff(.03, 3400, .8, .02, k), .6); mix(x, crackle(.14, 90, 2400, k), .25, .03); return finish(x, .75, .0004, .08); }),
  drag: () => takes(2, k => { const x = tape(1.05); mix(x, grind(1, 470 + 50 * k, k + 11, 30), .7); mix(x, groan(.5, 22, 40, ROPE, k + 4), .2); mix(x, shape(filter(noise(1, k + 2), 'low', 170, .8), t => Math.sin(Math.PI * Math.min(1, t))), 2.2); return finish(x, .6, .004, .12); }),
  bray: () => finish(bray(1), .7, .004, .1),
  pot: () => takes(2, k => { const x = tape(1.3), r = hiss(k * 5 + 2); for (let t = 0; t < 1.1; t += .05 + .15 * Math.abs(r())) { const f = 170 + 270 * Math.abs(r()), len = .05 + .05 * Math.abs(r()); mix(x, shape(sine(len, u => f * (1 + 1.2 * u / len)), hit(.004, len)), .4 + .6 * Math.abs(r()), t); } mix(x, shape(filter(noise(1.3, k), 'band', 3800, .8), t => .6 + .4 * Math.sin(TAU * 1.3 * t)), .04); mix(x, crackle(1.2, 10, 1600, k), .25); mix(x, ring(.5, [[610, .5, .35], [1490, .4, .2], [2760, .2, .1]], .0006), .45, .6 + .1 * k); return finish(x, .5, .003, .2); }),
  /* By itself: a goat somewhere on the slope moves its head */
  flock: () => { const x = tape(1.1); for (const [t, g] of [[0, 1], [.23, .6], [.58, .8], [.75, .4]]) mix(x, ring(.3, [[610, .6, .14], [1080, .4, .09], [1730, .2, .05]], .001), g, t); return finish(filter(x, 'low', 2600, .7), .4, .001, .15); }
};
/* Nobody hears the last of a long note under the wind and the music. Two names of one sound stay one sound */
const short = new Map(), cut = make => { if (!short.has(make)) short.set(make, () => [make()].flat().map(brief)); return short.get(make); };
export const EFFECTS = { ...FLOOR.EFFECTS, glint: COAST.glint, whistle: PLAIN.whistle, train: PLAIN.train, ...Object.fromEntries(Object.entries(OWN).map(([name, make]) => [name, cut(make)])) };
export const LOUD = {
  ...FLOOR.LOUD, glint: COAST_LOUD.glint, whistle: PLAIN_LOUD.whistle, train: PLAIN_LOUD.train, c: .7, d: .6,
  crane: .52, pick: .6, stone: 1.1, chain: .5, empty: .6, board: .6, slide: .6, splash: 1, creak: 1, rumble: 1.2, rope: .6, lay: .6, thud: .6, chisel: .4,
  hook: .7, sack: .7, push: .7, pop: .55, ...Object.fromEntries(STEPS.map((_, i) => [`sack-${i + 1}`, .7])), wagon: .9, rest: .7, lamp: .6, 'lamp-off': .45,
  cart: .5, unhook: .55, taut: .8, crank: .6, gate: .6, bell: .9, start: 1.1, cable: 1.1, arrive: .9, works: .9, hammer: .55, drag: .5, bray: .8, pot: .45, flock: .5
};
/* A block of a ton is heard on the other side of the quarry, and whoever writes on the board of the crane stands twenty metres from where it comes down. The rest is near what makes it */
export const FAR = { crane: 14, pick: 12, stone: 18, chain: 14, empty: 14, board: 14, slide: 16, splash: 18, creak: 20, rumble: 26, rope: 12, wagon: 14, whistle: 20, hook: 10, rest: 12, train: 30, taut: 14, bell: 16, start: 24, arrive: 18, works: 12, hammer: 12, bray: 14 };

export const LOOPS = {
  /* Wind that has cut stone to go round: a hollow note that wanders, long gusts, and the dust they carry */
  quarry: () => {
    const n = 12, x = tape(n + 1.5, QUARTER), tide = (k, p = 0) => t => .5 + .5 * Math.sin(TAU * k * t / n + p), on = (y, g) => mix(x, y, g, 0, QUARTER);
    on(shape(sweep(noise(n + 1.5, 51, QUARTER), 'band', t => 205 + 46 * tide(2)(t) + 28 * tide(5, 1)(t), 7, QUARTER), t => .2 + .8 * tide(1, 4)(t) * tide(3, 2)(t), QUARTER), 1.2);
    on(shape(sweep(noise(n + 1.5, 57, QUARTER), 'band', t => 520 + 210 * tide(3, 2)(t), 2.5, QUARTER), t => .25 + .75 * tide(3, 2)(t) ** 2, QUARTER), .5);
    on(shape(filter(noise(n + 1.5, 59, QUARTER), 'band', 2900, .8, 0, QUARTER), t => tide(3, 2)(t) ** 3, QUARTER), .07);
    return [QUARTER, loop(x, n, QUARTER)];
  }
};
/* The water of the bay stands in the ravine, south of the bridge. The fire burns where life.js lights it, and the pot over it is stirred. Further up somebody else splits stone, and goats are about. */
const FIRE = [36.9, 16.6];
export const AIR = {
  echo: .3,
  beds: [{ name: 'quarry', loud: .7 }, { name: 'sea', loud: .6, x: 20, z: 16, far: 12 }, { name: 'fire', loud: .8, x: FIRE[0], z: FIRE[1], far: 4 }],
  now: [{ name: 'pot', every: [4, 9], gain: .8, at: [FIRE], far: 5 }, { name: 'hammer', every: [5, 13], gain: .3, at: [[-22, -14], [-46, 8]], far: 30 }, { name: 'flock', every: [16, 44], gain: .5, at: [[-12, 26], [50, -24], [-40, -20]], far: 30 }]
};

/* ---------- Music ---------- */
/* The tune of the country (land/theme.js) as it is at home in mountains like these: slow, a reed over a note that does not move, and a lute that counts 3+3+2. T is the tune, which stops before
   its end. In I the reed is silent and the santouri looks for the answer. In R somebody far up the slope plays to his goats. Each of them stops on the same E: the D that everybody waits for is
   under it the whole time, and nobody sings it. */
const ISON = Array(8).fill('D3:4').join(' | ');
export const SCORE = piece({
  name: 'mountain', key: 'D', tempo: 72,
  parts: {
    T: { chords: chords(), tune: theme(), second: under(), ison: ISON },
    I: { chords: 'Bm | G | D | Am | Bm | G | Am | C', ison: ISON,
      answer: 'r:2 D5:1 F#5:1 | B4:3 r:1 | r:2 A4:1 D5:1 | E5:3 r:1 | r:2 D5:1 F#5:1 | G5:1.5 F#5:.5 D5:2 | C5:1 E5:1 A5:1 G5:1 | E5:3 r:1',
      second: 'D4:4 | D4:4 | F#4:4 | E4:4 | D4:4 | D4:4 | E4:4 | G4:4' },
    R: { chords: 'D | C | D | Am | D | C | G | C', ison: ISON,
      pipe: 'r:4 | r:4 | A5:2.5 G5:.5 F#5:1 | E5:3 r:1 | r:4 | r:4 | G5:2.5 F#5:.5 D5:1 | E5:3 r:1',
      second: 'F#4:4 | G4:4 | F#4:4 | E4:4 | F#4:4 | G4:4 | G4:4 | G4:4' }
  },
  form: 'T I R',
  layers: {
    calm: { loud: .95, tune: { play: 'clarinet', loud: .75 }, answer: { play: 'santouri', loud: 1.4 }, pipe: { play: 'flute', loud: .7, pan: -.6 }, ison: { play: 'accordion', loud: .45 }, ison2: { play: 'accordion', up: 12, loud: .3 }, chords: { play: 'lute 1..5..8.', loud: .9 } },
    hoist: { loud: .45, drums: { doum: 'x.....o.', tek: '...x..x.', fill: false } },
    shafts: { loud: .5, second: 'strings' },
    lift: { loud: .5, bass: 'bass 1--1--5-' },
    cable: { loud: .55, chords: 'accordion rolling', drums: { play: 'shaker', loud: .6 } }
  }
});
