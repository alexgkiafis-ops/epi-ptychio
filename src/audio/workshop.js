/* Everything that has to be made before it can be played, the most urgent first.
   Runs in the background (worker.js), so the game never waits for it. */
import { RATE } from './dsp.js';
import { EFFECTS, LOOPS } from './effects.js';
import { INSTRUMENTS } from './instruments.js';
import { makeHiss, makeVoices } from './voice.js';

/** Gives [shelf, name, key, rate, samples], one sound at a time. */
export function* workshop() {
  const urgent = ['start', 'click', 'back', 'hover', 'tick'], names = Object.keys(EFFECTS);
  for (const name of [...urgent, ...names.filter(n => !urgent.includes(n))])
    for (const [i, x] of EFFECTS[name]().entries()) yield ['effects', name, i, RATE, x];
  for (const [name, [rate, make, keys]] of Object.entries(INSTRUMENTS)) for (const k of keys) yield ['band', name, k, rate, make(k)];
  for (const [name, make] of Object.entries(LOOPS)) { const [rate, x] = make(); yield ['loops', name, 0, rate, x]; }
  for (const [name, vowels] of Object.entries(makeVoices())) for (const [v, x] of Object.entries(vowels)) yield ['voices', name, v, RATE, x];
  yield ['effects', 'hiss', 0, RATE, makeHiss()];
}
