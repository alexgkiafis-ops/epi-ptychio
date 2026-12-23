/* Nobody speaks real words: they mumble the vowels of what they say, like in old games.
   Greek marks the stressed vowel of every word, so the mumbling follows the real melody of the sentence. */
import { RATE, TAU, filter, finish, hiss, mix, noise, saw, shape, tape } from './dsp.js';

const VOWELS = { a: [730, 1090, 2440], e: [530, 1840, 2480], i: [290, 2250, 3010], o: [500, 900, 2540], u: [320, 800, 2240] };

/* f: pitch in Hz. size: how big the mouth is (above 1 is smaller). breath: share of air. gravel: roughness.
   bend: how the pitch moves inside a syllable. melody: how much the sentence rises and falls. */
const VOICES = {
  door: { f: 88, size: .84, breath: .1, gravel: .5, bend: -.06, melody: .7, gain: .8 },     /* old wood */
  office: { f: 214, size: 1.12, breath: .06, gravel: .05, bend: 0, melody: .15, gain: .62 }, /* has said this before */
  guard: { f: 158, size: 1.02, breath: .14, gravel: .6, bend: -.24, melody: 1.2, gain: .85 }, /* a cat, tired */
  paper: { f: 150, size: 1.05, breath: 1, gravel: 0, bend: 0, melody: .5, gain: .78 },        /* read under your breath */
  thought: { f: 262, size: 1.3, breath: .2, gravel: .75, bend: .12, melody: .8, gain: .66 }   /* a pigeon, to itself */
};

function grain(v, formants, seed) {
  const n = .15, src = tape(n), r = hiss(seed);
  if (v.breath < 1) mix(src, filter(saw(n, t => v.f * (1 + v.bend * t / n + .01 * r())), 'low', v.f * 5, .6), 1 - v.breath);
  mix(src, noise(n, seed), v.breath * .5);
  const x = tape(n);
  formants.forEach((f, i) => mix(x, filter(src.slice(), 'band', f * v.size, [7, 10, 12][i]), [1, .55, .22][i]));
  mix(x, filter(src.slice(), 'low', v.f * 1.6), .25);
  shape(x, t => Math.min(1, t / .012) * Math.min(1, (n - t) / .07) * (1 - v.gravel * .5 * (1 + Math.sin(t * TAU * 29))));
  return finish(x, .8, .004, .02);
}

/** name of voice → vowel → samples */
export const makeVoices = () => Object.fromEntries(Object.entries(VOICES).map(([name, v], k) =>
  [name, Object.fromEntries(Object.entries(VOWELS).map(([vowel, f], i) => [vowel, grain(v, f, k * 10 + i + 1)]))]));
export const makeHiss = () => finish(shape(filter(noise(.06, 99), 'high', 4200), t => Math.sin(Math.PI * t / .06)), .5);

const SOUNDS = { α: 'a', ε: 'e', η: 'i', ι: 'i', υ: 'i', ο: 'o', ω: 'o', a: 'a', e: 'e', i: 'i', o: 'o', u: 'u', y: 'i' };

/** Turns letters into syllables: { vowel, rate, gain } to play, { hiss } for ς ξ ψ ζ, or null for silence. */
export function mumbler() {
  let since = 1, height = 0, word = 0, voice = null, last = '';
  return (char, name, gap) => {
    const v = VOICES[name] ?? VOICES.thought, [base, ...marks] = char.toLowerCase().normalize('NFD');
    since += gap;
    if (voice !== name) { voice = name; height = 1; }
    if (/[.!·:;]/.test(char)) { height = char === ';' ? 1.6 : 1; last = ''; return null; }
    if (char === ' ') { word++; last = ''; return null; }
    let vowel = SOUNDS[base] ?? (/\d/.test(char) ? 'aeiou'[+char % 5] : null);
    if (vowel === 'i' && last === 'ο') vowel = 'u';
    last = base;
    if (!vowel) return /[σςξψζ]/.test(base) && since > .05 ? { hiss: true, gain: v.gain * .22 } : null;
    if (since < .085) return null;
    since = 0;
    /* The pitch sinks through the sentence and jumps on the stressed vowel. */
    const stress = marks.includes('\u0301'), wobble = Math.sin(word * 2.4) * .5;
    height = Math.max(-1.2, height - .16);
    return { vowel, voice: VOICES[name] ? name : 'thought', rate: 2 ** (v.melody * (height * 1.6 + wobble + (stress ? 2.6 : 0)) / 12), gain: v.gain * (stress ? 1 : .72) };
  };
}
