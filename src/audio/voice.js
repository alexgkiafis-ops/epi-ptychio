/* Nobody speaks real words: they mumble the vowels of what they say, like in old games.
   Greek marks the stressed vowel of every word, so the mumbling follows the real melody of the sentence.
   A voice is a name from VOICES or MORE, or { like?, pitch, speed, rough }: 1 is ordinary for pitch and speed, rough goes from 0 to 1.
     'frog'     { pitch: 1.4, speed: 1.2 }     { like: 'owl', pitch: .8, rough: .3 } */
import { TAU, filter, finish, hiss, hit, mix, noise, saw, shape, sine, tape } from './dsp.js';

const VOWELS = { a: [730, 1090, 2440], e: [530, 1840, 2480], i: [290, 2250, 3010], o: [500, 900, 2540], u: [320, 800, 2240] };

/* f: pitch in Hz. size: how big the mouth is (above 1 is smaller). breath: share of air. gravel: roughness, growl: how fast it rattles (Hz).
   bend: how the pitch moves inside a syllable. melody: how much the sentence rises and falls. speed: syllables, next to the usual.
   len: seconds one syllable sounds. gain: next to everything else. throat: 'pulse' is nasal, 'pipe' is hollow and pure.
   nose: a honk, in Hz. shake: [times a second, how much]. twin: more throats, [ratio, gain]. hum: a motor, in Hz. click: a beak, claws, teeth. bubble: under water. */
const VOICES = {
  door: { f: 88, size: .84, breath: .1, gravel: .5, bend: -.06, melody: .7, gain: .7 },      /* old wood */
  office: { f: 214, size: 1.12, breath: .06, gravel: .05, bend: 0, melody: .15, gain: .73 }, /* has said this before */
  guard: { f: 158, size: 1.02, breath: .14, gravel: .6, bend: -.24, melody: 1.2, gain: .73 }, /* a cat, tired */
  paper: { f: 150, size: 1.05, breath: 1, gravel: 0, bend: 0, melody: .5, gain: .68 },        /* read under your breath */
  thought: { f: 262, size: 1.3, breath: .2, gravel: .75, bend: .12, melody: .8, gain: .55 }   /* a pigeon, to itself */
};
/* Made when somebody first speaks with them. */
const MORE = {
  mouse: { f: 480, size: 1.75, breath: .1, gravel: 0, bend: .06, melody: 1.3, speed: 1.6, len: .085 },
  baby: { f: 560, size: 1.5, breath: .12, gravel: .1, bend: .3, melody: 1.8, speed: 1.1, len: .14 },
  hen: { f: 330, size: 1.2, throat: 'pulse', breath: .1, gravel: .3, growl: 41, bend: .45, melody: 1.1, speed: 1.3, len: .08, click: .8 },
  duck: { f: 208, size: 1.6, throat: 'pulse', breath: .04, gravel: .4, growl: 78, bend: -.22, melody: 1.1, speed: 1.25, len: .11, nose: 1350 },
  crow: { f: 295, size: 1.25, breath: .35, gravel: 1, growl: 48, bend: -.34, melody: .5, speed: .95, len: .17 },
  owl: { f: 300, size: .8, throat: 'pipe', breath: .16, gravel: 0, bend: -.14, melody: .5, speed: .7, len: .22 },
  bee: { f: 208, size: 1.7, breath: .05, gravel: .9, growl: 104, bend: .04, melody: .8, speed: 1.5, len: .1 },
  crab: { f: 188, size: 1.3, breath: .3, gravel: .2, bend: -.1, melody: .35, speed: 1.5, len: .06, click: 1.6 },
  frog: { f: 104, size: .95, breath: .05, gravel: 1, growl: 31, bend: .55, melody: .6, speed: .8, len: .18 },
  fish: { f: 176, size: .9, throat: 'pipe', breath: .1, gravel: 0, bend: .3, melody: .9, speed: .8, len: .2, bubble: 17 },
  snake: { f: 196, size: 1.55, breath: .86, gravel: 0, bend: -.05, melody: .4, speed: .7, len: .24, hiss: .55 },
  turtle: { f: 116, size: 1.1, breath: .22, gravel: 0, bend: -.16, melody: .3, speed: .42, len: .34 },
  goat: { f: 268, size: 1.1, throat: 'pulse', breath: .08, gravel: .1, bend: -.04, melody: .6, speed: .7, len: .25, shake: [12, 1.3] },
  sheep: { f: 168, size: .95, throat: 'pulse', breath: .12, gravel: .1, bend: -.08, melody: .4, speed: .6, len: .3, shake: [8, 1.5] },
  pig: { f: 172, size: 1.3, breath: .5, gravel: .9, growl: 34, bend: .5, melody: 1.2, speed: 1.05, len: .13 },
  donkey: { f: 158, size: .86, breath: .2, gravel: .7, growl: 24, bend: .85, melody: .5, speed: .75, len: .2 },
  cow: { f: 84, size: .74, throat: 'pulse', breath: .06, gravel: .1, bend: -.14, melody: .4, speed: .5, len: .34 },
  dog: { f: 122, size: .92, breath: .18, gravel: .8, growl: 38, bend: -.38, melody: .8, speed: 1.05, len: .1, click: .6 },
  bear: { f: 62, size: .66, breath: .2, gravel: .45, growl: 22, bend: -.08, melody: .35, speed: .6, len: .24 },
  stone: { f: 48, size: .6, breath: .4, gravel: 1, growl: 14, bend: 0, melody: .15, speed: .45, len: .32 },
  granny: { f: 236, size: 1.14, breath: .3, gravel: .35, bend: -.06, melody: 1, speed: .9, len: .18, shake: [6.5, .9] },
  grandpa: { f: 138, size: .92, breath: .42, gravel: .45, growl: 26, bend: -.1, melody: .6, speed: .7, len: .19, shake: [5.5, .9] },
  robot: { f: 146, size: 1, throat: 'pulse', breath: 0, gravel: 0, bend: 0, melody: 0, speed: 1.15, len: .1, hum: 73 },
  ghost: { f: 340, size: 1, throat: 'pipe', breath: .5, gravel: 0, bend: .1, melody: 1, speed: .55, len: .34, shake: [5.5, 1.4] },
  oracle: { f: 110, size: .86, breath: .1, gravel: .1, bend: 0, melody: .12, speed: .55, len: .3, twin: [[1.498, .8], [.5, .9], [2.004, .4]] }, /* three throats, one opinion */
  /* Whoever is met in the first ten minutes (docs/places/opening.md, 7) */
  thodoros: { f: 65, size: .745, breath: .154, gravel: .45, bend: -.26, melody: .6, speed: .6, len: .3 },                    /* a door, half asleep */
  voula: { f: 282, size: 1.252, breath: .06, gravel: 0, bend: .12, melody: 2.1, speed: .95, len: .17, shake: [5.5, .5] },    /* sings it */
  neos: { f: 330, size: 1.274, breath: .1, gravel: 0, bend: .34, melody: 1.6, speed: 1.35, len: .1 },                        /* first day */
  argyris: { f: 104, size: 1.055, breath: .22, gravel: 0, bend: -.02, melody: 0, speed: .42, len: .34 },                     /* not even a question goes up */
  pantelis: { f: 187, size: 1.16, breath: .04, gravel: 0, bend: -.02, melody: .3, speed: 1.08, len: .115, click: .3 },              /* dry, in the middle, every syllable where it belongs */
  peristera: { f: 319, size: 1.285, breath: .33, gravel: .25, bend: -.06, melody: 1, speed: 1.125, len: .18, shake: [6.5, .9] },
  'letter-a': { f: 587, size: 1.897, breath: .5, gravel: 0, bend: .06, melody: .3, speed: 1.6, len: .07, click: .6 },        /* paper, at the height of its knocker */
  'letter-b': { f: 294, size: 1.438, breath: .5, gravel: 0, bend: .06, melody: .3, speed: 1.6, len: .08, click: .6 }
};
/* Other creatures borrow the nearest throat. */
const LIKE = {
  cat: 'guard', pigeon: 'thought', bulldog: 'dog', wolf: 'dog', fox: 'crow', rat: 'mouse', bat: 'mouse', hedgehog: 'mouse', squirrel: 'mouse', chick: 'baby', kid: 'baby', rooster: 'hen', chicken: 'hen', goose: 'duck', penguin: 'duck', seagull: 'crow',
  raven: 'crow', parrot: 'hen', fly: 'bee', wasp: 'bee', cockroach: 'bee', ant: 'bee', spider: 'crab', lobster: 'crab', skeleton: 'crab', octopus: 'fish', snail: 'turtle', worm: 'snake', lizard: 'snake', ram: 'goat', lamb: 'sheep', boar: 'pig', mule: 'donkey',
  horse: 'donkey', ox: 'cow', bull: 'cow', giant: 'bear', monster: 'bear', statue: 'stone', wall: 'stone', rock: 'stone', machine: 'robot', computer: 'robot', printer: 'robot', spirit: 'ghost', wind: 'ghost', clerk: 'office', woman: 'granny', man: 'grandpa'
};
const PLAIN = { f: 180, size: 1, breath: .1, gravel: 0, bend: -.04, melody: .9, speed: 1 };

/** Every name there is, for docs/sound.md and the checks. */
export const NAMES = [...Object.keys(VOICES), ...Object.keys(MORE)];
/** The voices of the yard: made at the start. */
export const FIRST = Object.keys(VOICES);

const known = new Map();
/** What somebody asked for → { id, f, … }: everything grain() and the mumbling need. An unknown name always gets the same voice, never silence. */
export function voice(ask = 'thought') {
  const id = typeof ask === 'string' ? ask : JSON.stringify(ask);
  let v = known.get(id);
  if (v) return v;
  const kind = n => VOICES[n] ?? MORE[n] ?? VOICES[LIKE[n]] ?? MORE[LIKE[n]];
  if (typeof ask === 'string') {
    const names = Object.keys(MORE);
    let sum = 7;
    for (const c of ask) sum = (sum * 31 + c.charCodeAt(0)) % 9973;
    v = kind(ask) ?? MORE[names[sum % names.length]];
  } else {
    const { like, pitch = 1, speed = 1, rough, ...rest } = ask, from = kind(like) ?? PLAIN, f = pitch > 8 ? pitch : from.f * pitch, k = f / from.f;
    v = { ...from, f, size: Math.max(.55, Math.min(1.9, from.size * k ** .4)), speed: (from.speed ?? 1) * speed, gravel: rough ?? from.gravel, breath: Math.min(1, from.breath + (rough ?? 0) * .12), ...rest };
  }
  /* A name that stands for another one shares its sounds. */
  const own = NAMES.find(n => kind(n) === v);
  known.set(id, v = { gain: .72, speed: 1, len: .15, growl: 29, ...v, id: own ?? id });
  /* Few syllables have to carry as much as many. */
  v.gain /= Math.sqrt(v.speed * Math.max(1, 4 * v.len));
  return v;
}

function grain(v, formants, seed) {
  const n = v.len, src = tape(n), r = hiss(seed), [times, deep] = v.shake ?? [0, 0], tremble = t => Math.sin(t * TAU * times);
  const at = t => v.f * (1 + v.bend * t / n + .01 * r()) * (v.shake ? 1 + .035 * deep * tremble(t) : 1);
  if (v.breath < 1) {
    /* A nasal throat is a pulse: a sawtooth minus itself a moment later. */
    const make = { pulse: k => mix(saw(n, t => k * at(t)), saw(n, t => k * at(t), .27), -1), pipe: k => mix(sine(n, t => k * at(t)), sine(n, t => 2 * k * at(t)), .3) }[v.throat] ?? (k => saw(n, t => k * at(t)));
    const tone = make(1);
    for (const [k, g] of v.twin ?? []) mix(tone, make(k), g);
    mix(src, filter(tone, 'low', v.f * (v.throat === 'pulse' ? 9 : 5), .6), 1 - v.breath);
  }
  mix(src, noise(n, seed), v.breath * .5);
  const x = tape(n);
  formants.forEach((f, i) => mix(x, filter(src.slice(), 'band', f * v.size, [7, 10, 12][i]), [1, .55, .22][i]));
  /* The deep part of a voice is lost on a laptop. The deeper it is, the more it has to live from its overtones. */
  mix(x, filter(src.slice(), 'low', v.f * 1.6), { pipe: .8, pulse: .08 }[v.throat] ?? (v.id in VOICES ? .25 : .25 * Math.min(1, v.f / 150) ** 1.5));
  if (v.nose) filter(x, 'peak', v.nose, 3, 13);
  shape(x, t => Math.min(1, t / .012) * Math.min(1, (n - t) / Math.min(.07, n * .5)) * (1 - v.gravel * .5 * (1 + Math.sin(t * TAU * v.growl))) * (v.shake ? 1 - .3 * Math.min(1, deep) * (1 + tremble(t)) : 1));
  if (v.hum) shape(x, t => .25 + .95 * Math.sin(t * TAU * v.hum));
  if (v.bubble) shape(x, t => (.5 - .5 * Math.cos(t * TAU * v.bubble)) ** 1.5);
  if (v.click) { let top = 1e-9; for (const s of x) top = Math.max(top, Math.abs(s)); mix(x, shape(filter(noise(.014, seed + 50), 'band', 2300 * v.size, 1.4), hit(.0004, .011)), top * v.click); }
  return finish(x, .8, .004, .02);
}

/** The five vowels of one voice. */
export const makeVoice = (v, k = 7) => Object.fromEntries(Object.entries(VOWELS).map(([vowel, f], i) => [vowel, grain(v, f, k * 10 + i + 1)]));
export const makeHiss = () => finish(shape(filter(noise(.06, 99), 'high', 4200), t => Math.sin(Math.PI * t / .06)), .5);

const SOUNDS = { α: 'a', ε: 'e', η: 'i', ι: 'i', υ: 'i', ο: 'o', ω: 'o', a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', y: 'i' };

/** Turns letters into syllables: (letter, voice(…), seconds since the last call) → { vowel, rate, gain } to play, { hiss, gain } for ς ξ ψ ζ, or null for silence. */
export function mumbler() {
  let since = 1, height = 0, word = 0, last = '', who = null;
  return (char, v, gap) => {
    const [base, ...marks] = char.toLowerCase().normalize('NFD');
    since += gap;
    if (who !== v) { who = v; height = 1; }
    if (/[.!·:;]/.test(char)) { height = char === ';' ? 1.6 : 1; last = ''; return null; }
    if (char === ' ') { word++; last = ''; return null; }
    let vowel = SOUNDS[base] ?? (/\d/.test(char) ? 'aeiou'[+char % 5] : null);
    if (vowel === 'i' && last === 'ο') vowel = 'u';
    last = base;
    if (!vowel) return /[σςξψζ]/.test(base) && since > .05 / v.speed ? { hiss: true, gain: v.gain * (v.hiss ?? .126) } : null;
    if (since < .085 / v.speed) return null;
    since = 0;
    /* The pitch sinks through the sentence and jumps on the stressed vowel. */
    const stress = marks.includes('\u0301'), wobble = Math.sin(word * 2.4) * .5;
    height = Math.max(-1.2, height - .16);
    return { vowel, rate: 2 ** (v.melody * (height * 1.6 + wobble + (stress ? 2.6 : 0)) / 12), gain: v.gain * (stress ? 1 : .72) };
  };
}
