/* Plays notes onto a tape, much faster than anybody could listen: for the two big cues (cues.js), the tests and tools/ear.mjs.
   Live, the same is done by sound() in music.js. */
import { BAND } from './band.js';
import { INSTRUMENTS } from './instruments.js';
import { RATE } from './dsp.js';
import { crest, pulse } from './measure.js';

/** The nearest pitch at which an instrument was recorded. */
export const nearest = (list, n) => { let best = list[0]; for (const t of list) if (Math.abs(t.key - n) < Math.abs(best.key - n)) best = t; return best; };

/** Only what these notes need: instrument → [{ key, x, rate, loop, pulse, peak }] */
export function ensemble(notes, shelf = {}) {
  for (const { i, n } of notes) {
    const [rate, make, keys] = INSTRUMENTS[i], { key } = nearest(keys.map(key => ({ key })), n), list = shelf[i] ??= [];
    if (!list.some(t => t.key === key)) { const x = make(key); list.push({ key, x, rate, loop: x.loop, pulse: pulse(x, rate), peak: crest(x) }); }
  }
  return shelf;
}

/** → [left, right], `secs` long, from the second `from` of the piece. loud(layer): how much of it is heard. onto: two tapes that have something already. */
export function bounce({ notes, beat }, shelf, secs, { rate = RATE, from = 0, loud = () => 1, onto } = {}) {
  const [L, R] = onto ?? [0, 0].map(() => new Float32Array(Math.ceil(secs * rate)));
  for (const { t, d, i, n, v, l, pan, fall = BAND[i].letgo } of notes) {
    const at = t * beat - from, g = v * loud(l);
    if (!g || at >= secs || at < -12) continue;
    const { key, x, rate: own, loop } = nearest(shelf[i], n), k = (n ? 2 ** ((n - key) / 12) : 1) * own / rate;
    const end = d * beat, turn = (pan + 1) * Math.PI / 4, a = g * Math.cos(turn), b = g * Math.sin(turn), first = Math.round(at * rate), last = loop ? loop[1] * own : x.length - 1, back = loop ? (loop[1] - loop[0]) * own : 0;
    const die = fall ? Math.exp(-1 / (fall * rate)) : 1, over = first + Math.round(end * rate);
    let p = 0, e = 1;
    for (let s = first; s < L.length; s++, p += k) {
      if (p >= last) { if (!loop) break; p -= back; }
      if (fall && s > over) { e *= die; if (e < .001) break; }
      if (s < 0) continue;
      const q = p | 0, y = (x[q] + ((x[q + 1] ?? 0) - x[q]) * (p - q)) * e;
      L[s] += y * a; R[s] += y * b;
    }
  }
  return [L, R];
}
