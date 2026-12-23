/* What it sounds like inside a head (docs/places/opening.md, 10). The place needs mood: 'mind': then nothing is heard that has not been asked for.

   The mind hums by itself, and an empty one is silent. Every bridge that stands and every key that hangs is one voice of the same tune:
     game.audio.layer('neos-quiet-b', 1)     a bridge was tied: door-mood-letter. 0 when it is rolled up again. At start() without a fade: (…, 1, .05)
     game.audio.layer('neos-key-quiet', 1)   a key hangs: a small bell at the start of the bar
     game.audio.layer('neos-whole', 1)       the mind is right: somebody sings all of it. After the river
   Voula's has a beat missing until 'voula-sulky-a' is there. A voice says nothing about whether its bridge leads to the right place.

   The river    river-voula (4 s)  river-neos (5 s, with bells): the same tune, faster and faster, and home to D. Turn the voices down to .2 meanwhile
   Knocks       the names of ../doors/sounds.js: a-D … b-stone. Here they are an octave lower, and the floor shakes with them
                cut         the note that breaks off: the bridge is not there
   The bell     bell  yes  no  slot  chain     the key that comes down and turns: key.   key-hang  key-fall
   Bridges      planks-D … planks-stone (lights up or unrolls, .5 s, and ends on the note of the bridge)
                bar-open  bar-no     reel (one click of the rope: the faster you pull, the more of them)   reel-in   tie
   You          fall (1.2 s)  slide (.8 s)  plop (the short way back)  hop (from disc to disc)  thought (it arrives somewhere)  lift
   The dome     slice-1 … slice-8, a step higher each time     box (the parcel bursts open)  clack (a reel, a chain finds its place) */
import { TAU, boing, crackle, filter, finish, hit, latch, mix, noise, note as record, ring, shape, sine, sweep, takes, tape, thump, whoosh, wing } from '../../../audio/kit.js';
import { piece } from '../../../audio/score.js';
import { CHORDS, EFFECTS as DOOR, LETTERS, PITCH, TUNES, bronze, links, oak, song } from '../doors/sounds.js';

/* Each note is played once and kept: the ladders, the dome and the river share many. */
const kept = {}, note = (i, n, secs) => kept[`${i} ${n} ${secs}`] ??= record(i, n, secs);
const run = (i, list, gap, secs) => { const x = tape(gap * (list.length - 1) + secs); list.forEach((n, k) => mix(x, note(i, n, secs), .7 + .3 * k / list.length, k * gap)); return x; };

/* The floor under a knock: something enormous was hit outside. */
const quake = (x, k) => { mix(x, shape(sine(.4, t => 58 + 26 * Math.exp(-t * 30)), hit(.004, .4)), .7); return mix(x, shape(filter(noise(.5, k), 'band', 210, 1.2), t => Math.min(1, t / .01) * Math.exp(-t * 11) * (.6 + .4 * Math.sin(t * TAU * 19))), .8); };
const knock = (letter, midi) => { const x = tape(2.1), make = LETTERS[letter] ? oak : bronze; mix(x, make(midi + LETTERS[letter] - 12, 2, 1.7)); mix(x, make(midi + LETTERS[letter], 1.4, 1.2), LETTERS[letter] ? .5 : .25); return finish(quake(x, midi), .8, .0005, .2); };
const dull = make => () => make().map((x, k) => { const y = tape(1); mix(y, filter(x, 'low', 2600), 2); return finish(quake(y, k + 60), .8, .0005, .1); });

/* Five planks, and the last one is the bridge's own note. */
const LADDER = { D: ['D4', 'F4', 'G4', 'A4', 'D5'], F: ['D4', 'F4', 'A4', 'D5', 'F5'], A: ['D4', 'F4', 'A4', 'E5', 'A5'], 'C#': ['E4', 'G4', 'A4', 'Bb4', 'C#5'], E: ['A4', 'Bb4', 'C#5', 'D5', 'E5'], G: ['Bb4', 'C5', 'D5', 'F5', 'G5'] };
const planks = list => () => { const x = tape(1.3); mix(x, run('marimba', list, .1, .8)); list.forEach((_, i) => mix(x, thump(190 + 26 * i, .05, i + 3), .28, i * .1)); return finish(x, .8, .0006, .15); };

/* The tune of a mind on a music box that is wound tighter and tighter. The last note is home. */
function river(door, secs, bells) {
  const x = tape(secs + 1.9), list = ['A', 'B', 'A', 'C', 'A'].flatMap(p => song(door, p)).map(s => s.n + 12), steps = [];
  for (let t = 0, d = .3; t < secs - .02; t += d, d = .3 - .215 * Math.min(1, t / secs) ** .8) steps.push(t);
  /* Stretched a hair, so that the last one falls exactly at the end. */
  const wide = secs / (steps.at(-1) + .085);
  steps.forEach((t, i) => { const n = list[i % list.length]; mix(x, note('celesta', n, .8), .55 + .3 * i / steps.length, t * wide); });
  for (const [n, g] of [['D4', .6], ['A4', .6], ['D5', .9], ['D6', .8]]) mix(x, note('celesta', n, 1.8), g, secs);
  if (bells) for (const [n, at, g] of [['D5', 0, .7], ['A4', .22, .6], ['F#5', .44, .6], ['D5', .66, .7]]) mix(x, note('bells', n, 1.9 - at), g, secs + at);
  return finish(x, .8, .001, .4);
}

const { bell, yes, no, feet, slot, chain } = DOOR;
export const EFFECTS = {
  ...Object.fromEntries(Object.keys(LETTERS).flatMap(l => Object.entries(PITCH).map(([n, m]) => [`${l}-${n}`, () => knock(l, m)]))),
  'a-stone': dull(DOOR['a-stone']), 'b-stone': dull(DOOR['b-stone']),
  cut: () => { const x = tape(.5); mix(x, shape(bronze(69, .5), t => t < .17 ? 1 : Math.exp(-(t - .17) * 260))); mix(x, latch(5), .3, .172); mix(x, shape(whoosh(.3, 900, 300, 5), t => Math.exp(-t * 6)), .25, .17); return finish(x, .8, .0005, .05); },
  bell, yes, no, feet, slot, chain,

  /* ---------- Bridges ---------- */
  ...Object.fromEntries(Object.entries(LADDER).map(([n, list]) => [`planks-${n}`, planks(list)])),
  'planks-stone': () => { const x = tape(.9); [0, 1, 2, 3, 4].forEach(i => { mix(x, thump(176 + 12 * i, .07, i + 3), .5 + .1 * i, i * .1); mix(x, ring(.12, [[262 + 22 * i, .5, .08], [540 + 40 * i, .3, .05]], .0008), .8, i * .1); }); mix(x, DOOR['a-stone']()[0], 1, .4); return finish(x, .8, .0006, .1); },
  'bar-open': () => takes(2, k => { const n = .42, x = tape(.5); mix(x, latch(k), .4); for (const [h, g] of [[1, 1], [2, .5], [3, .25]]) mix(x, shape(sine(n, t => h * (190 + 15 * k + 420 * (t / n) ** 1.5) * (1 + .07 * Math.sin(t * TAU * 27))), t => Math.min(1, t / .004) * Math.min(1, (n - t) / .2)), g * .6); return finish(x, .7, .0006, .06); }),
  'bar-no': () => takes(3, k => { const x = boing(150 + 17 * k, .7); mix(x, thump(120, .1, k), .8); mix(x, latch(k), .25); return finish(x, .8, .0006, .1); }),
  reel: () => takes(4, k => { const x = tape(.06), f = 1 + .05 * k; mix(x, ring(.05, [[1620 * f, .7, .02], [2750 * f, .4, .012]], .0004)); mix(x, thump(410, .02, k), .5); return finish(x, .6, .0004, .015); }),
  'reel-in': () => { const x = tape(.75); for (let t = 0, i = 0; t < .5; t += .022 + .05 * (t / .5) ** 2, i++) { mix(x, ring(.04, [[1720 - 900 * t, .7, .018], [2900 - 1500 * t, .4, .012]], .0004), .5 + .5 * t, t); } mix(x, thump(150, .1, 8), 1, .55); mix(x, latch(9), .5, .55); return finish(x, .7, .0005, .05); },
  tie: () => { const x = tape(.4); mix(x, thump(178, .1, 4)); mix(x, ring(.2, [[262, .5, .14], [531, .34, .09]], .0008), .8); mix(x, filter(crackle(.14, 160, 1300, 4), 'low', 3000), .6, .03); return finish(x, .8, .0005, .05); },

  /* ---------- Keys ---------- */
  key: () => { const x = tape(1.5); mix(x, links(2, { n: 9, secs: .34, end: 0 }), .7); mix(x, thump(104, .2, 5), 1, .4); mix(x, thump(290, .06, 6), .6, .4); mix(x, ring(1, [[587, .6, .8], [1180, .3, .3], [1910, .3, .12], [3050, .2, .06]], .0006), .8, .4); mix(x, latch(7), .6, .34); return finish(x, .8, .0005, .15); },
  'key-hang': () => takes(2, k => finish(links(k + 3, { n: 8, secs: .36, end: .8 }), .8, .0005, .08)),
  'key-fall': () => { const x = tape(1.5), clang = [[523, .7, 1], [1187, .6, .7], [1730, .45, .4], [2890, .35, .25], [4410, .2, .12]]; for (const [t, g] of [[0, 1], [.21, .45], [.33, .22], [.4, .1]]) { mix(x, ring(1, clang.map(([f, a, d]) => [f * (1 + .02 * t), a, d]), .0005), g * .8, t); mix(x, thump(130, .1, 3 + t * 10), g, t); } mix(x, links(4, { n: 5, secs: .22, end: 0 }), .3, .3); return finish(x, .8, .0005, .2); },

  /* ---------- You ---------- */
  /* A harp played backwards: every note comes out of nothing and stops, each one lower than the last. */
  fall: () => { const x = tape(1.35); ['D4', 'F4', 'A4', 'D5', 'E5', 'A5', 'D6'].forEach((n, i) => mix(x, note('celesta', n, .55), .5 + .08 * i, .1 + i * .115)); ['D3', 'A3', 'D4', 'F4', 'A4'].forEach((n, i) => mix(x, note('lute', n, .6), .7, .06 + i * .16)); x.reverse(); mix(x, latch(3), .1); return finish(x, .8, .002, .06); },
  slide: () => { const x = tape(1.5), n = .42; for (const [h, g] of [[1, 1], [2, .14]]) mix(x, shape(sine(n, t => h * (520 + 1250 * (t / n) ** 1.3) * (1 + .012 * Math.sin(t * TAU * 11))), t => Math.min(1, t / .02) * Math.min(1, (n - t) / .08)), g * .5); mix(x, shape(sweep(noise(.45, 6), 'band', t => 2600 - 4200 * t, 1.6), t => Math.sin(Math.PI * Math.min(1, t / .45))), .7, .36); mix(x, boing(172, .65), .9, .8); mix(x, thump(110, .12, 5), .6, .8); return finish(x, .8, .002, .1); },
  plop: () => takes(3, k => { const x = tape(.5); mix(x, shape(sine(.14, t => 900 - 60 * k - 3600 * t), t => Math.sin(Math.PI * Math.min(1, t / .14)) ** .7), .5); mix(x, boing(178 + 9 * k, .32), .9, .13); mix(x, thump(110, .1, k), .6, .13); return finish(x, .8, .001, .06); }),
  hop: () => takes(3, k => { const x = tape(.62); for (const [i, t] of [0, .15, .3].entries()) mix(x, wing(k * 3 + i), 1 - .15 * i, t); mix(x, whoosh(.45, 400, 1500, k + 30), .35, .02); return finish(x, .7, .001, .06); }),
  thought: () => takes(1, () => { const x = tape(1.1); mix(x, note('celesta', 'A5', 1), .7); mix(x, note('celesta', 'D6', 1), 1, .07); return finish(x, .6, .0008, .25); }),
  lift: () => { const x = tape(.75); mix(x, shape(sine(.16, t => 260 + 1900 * t), t => Math.sin(Math.PI * Math.min(1, t / .16)) ** .7), .8); mix(x, thump(170, .06, 5), .5); mix(x, note('celesta', 'D6', .6), .55, .12); return finish(x, .7, .001, .12); },

  /* ---------- The dome ---------- */
  ...Object.fromEntries(['D4', 'F4', 'A4', 'D5', 'F5', 'A5', 'D6', 'F6'].map((n, i) => [`slice-${i + 1}`, () => { const x = tape(1.6); mix(x, note('celesta', n, 1.5)); mix(x, note('santouri', n, 1.2), .5, .012); return finish(x, .7, .001, .3); }])),
  box: () => { const x = tape(.9); mix(x, thump(140, .16, 4)); mix(x, shape(sine(.09, t => 380 + 5200 * t), hit(.001, .09)), .8); mix(x, whoosh(.35, 500, 2600, 8), .5, .02); for (const [i, t] of [.14, .21, .26, .35, .42].entries()) mix(x, ring(.14, [[(300 + 70 * i), .6, .08], [(640 + 130 * i), .4, .05]], .0008), .5, t); mix(x, crackle(.4, 60, 2200, 4), .35, .1); return finish(x, .8, .0006, .08); },
  clack: () => takes(4, k => { const x = tape(.3); mix(x, thump(186 + 14 * k, .08, k)); mix(x, ring(.18, [[640 + 40 * k, .5, .1], [1390, .4, .06], [2510, .25, .03]], .0005), .8); return finish(x, .8, .0005, .04); }),

  'river-voula': () => river('voula', 4), 'river-neos': () => river('neos', 5, true)
};

export const LOUD = {
  'a-stone': .9, 'b-stone': .9, cut: .85, bell: .8, no: .9, feet: .3, slot: .85, chain: .9,
  'bar-open': .75, reel: .35, 'reel-in': .7, tie: .9, key: 1.1, 'key-hang': .8, 'key-fall': 1.1,
  fall: .95, slide: .85, plop: .7, hop: .7, thought: .5, lift: .7, box: 1.1, clack: .75, 'river-voula': 1.1, 'river-neos': 1.2,
  ...Object.fromEntries([...'DFAEG', 'C#', 'stone'].map(n => [`planks-${n}`, .8])), ...Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8].map(i => [`slice-${i}`, .8]))
};

/* No bed at all: an empty mind is silence, with a lot of room in it. */
export const AIR = { echo: .85, beds: [], now: [] };

/* ---------- The mind ---------- */
const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'], name = n => NAMES[n % 12] + (Math.floor(n / 12) - 1), PARTS = Object.keys(CHORDS);
/* [{ t, d (eighths), n }] of one part → a line as score.js reads it: rests where nobody sings, and a new bar every eight */
function line(list) {
  let t = 0, text = '';
  const say = (what, d) => { while (d) { const n = Math.min(d, 8 - t % 8); text += `${what}:${n / 2} `; t += n; d -= n; if (t % 8 === 0 && t < 32) text += '| '; if (what !== 'r') what = 'r'; } };
  for (const { t: at, d, n } of list) { if (at > t) say('r', at - t); say(name(n), Math.min(d, 8 - at % 8)); }
  if (t < 32) say('r', 32 - t);
  return text.trim();
}
const lines = Object.fromEntries(PARTS.map(p => [p, { chords: CHORDS[p] }])), layers = {}, write = (id, make) => { for (const p of PARTS) lines[p][id] = line(make(p)); };
/* The left disc is on the left. */
const SIDE = { calm: 0, quiet: 0, sulky: .4, ready: .4, hurt: -.4 };
for (const [door, voices] of Object.entries(TUNES)) {
  for (const [id, { tone, at }] of Object.entries(voices)) {
    const me = `${door}-${id}`, pan = SIDE[id.split('-')[0]], metal = id.endsWith('a');
    /* The bridge itself, as bright or as round as its knocker, and its note that never quite stops: that is the humming. */
    write(me, p => [0, 1].flatMap(k => at.map(e => ({ t: k * 16 + e, d: 1, n: tone[p][k * 2 + (e >> 3)] }))));
    write(me + '-hum', p => tone[p].map((n, b) => ({ t: b * 8, d: 8, n })));
    layers[me] = { on: 0, loud: .34, [me]: { play: metal ? 'celesta' : 'marimba', up: metal ? 12 : 0, pan }, [me + '-hum']: { play: 'choir', loud: .8, pan: pan / 2 } };
  }
  /* Keys: a small bell where the bar begins. The first disc has the odd bars, the second the even ones. */
  const moods = [...new Set(['calm', 'sulky', 'quiet', 'ready'].filter(m => Object.keys(voices).some(id => id.startsWith(m)))), 'hurt'], d = voices['calm-a'] ?? voices['ready-a'], f = voices['calm-b'] ?? voices['ready-b'];
  moods.forEach((m, i) => {
    const id = `${door}-key-${m}`, { tone } = i === 1 ? f : d;
    write(id, p => tone[p].flatMap((n, b) => i < 2 ? b % 2 === i ? [{ t: b * 8, d: 8, n: n + 12 }] : [] : b < 2 ? [{ t: b * 8 + 4, d: 4, n }] : []));
    layers[id] = { on: 0, loud: .45, [id]: { play: 'bells', pan: SIDE[m] } };
  });
  /* Everybody together, sung by one, with somebody to lean on. */
  const id = door + '-whole';
  write(id, p => { const all = song(door, p); return all.map((s, i) => ({ t: s.t, d: (all[i + 1]?.t ?? 32) - s.t, n: s.n })); });
  layers[id] = { on: 0, loud: .5, [id]: { play: door === 'neos' ? 'toypiano' : 'flute', up: 12, pan: -.1 }, chords: { play: 'guitar broken', loud: .8 }, bass: 'bass slow' };
}
/* The bridges without a note have no voice, only a step. None of them steps where Voula's beat is missing. */
const STEPS = { 'voula-sulky-b': { tock: '...o...x' }, 'voula-hurt-a': { doum: 'x.....o.' }, 'voula-hurt-b': { wood: '.o...o.x' }, 'neos-quiet-a': { tock: '...x...x' }, 'neos-hurt-a': { doum: 'x....o..' }, 'neos-hurt-b': { wood: '..x...xo' } };
for (const [id, drums] of Object.entries(STEPS)) layers[id] = { on: 0, loud: .26, drums: { ...drums, pan: SIDE[id.split('-')[1]] } };

export const SCORE = piece({ name: 'mind', key: 'Dm', tempo: 96, parts: lines, form: 'A B A C A B', layers });
