/* The two moments that stop the music: an award, and somebody who is free again. Small pieces for the whole band, played onto a tape
   once, in D and in A flat, so that whatever key a place is in, one of them is never more than three semitones away. */
import { BAND, isDrum } from './band.js';
import { bounce, ensemble } from './bounce.js';
import { level } from './score.js';
import { SWELL } from './yard.js';

/* Each part: instrument, what it is, how loud, pan, then its notes: [beat, beats, strength, …midi] */
const CUES = {
  /* Ta-daaa. And a tambourine that is a little too proud. */
  award: { beat: 60 / 126, length: 4.4, parts: [
    ['santouri', 'tune', 1, .15, [0, .25, .7, 62], [.25, .25, .75, 66], [.5, .25, .8, 69], [.75, .25, .9, 74], [1, 2, 1, 78], [1.5, 1.5, .6, 81]],
    ['bouzouki', 'line', 1.1, -.25, ...Array.from({ length: 8 }, (_, q) => [1 + q / 4, .3, q ? .45 + .04 * q : .9, 69, 74])],
    ['brass', 'line', 1.25, -.05, [.5, .3, .7, 57, 61, 64], [1, 1.9, 1, 62, 66, 69]],
    ['bass', 'bass', 1, 0, [.5, .4, .7, 45], [1, 2, 1, 38]],
    ['celesta', 'line', .7, .35, [1.25, 2, .6, 81], [1.5, 2, .8, 86]],
    ['doum', 'drums', .8, 0, [.5, .4, .6, 0], [1, 1, 1, 0]], ['tamb', 'drums', .9, .3, [1, .3, 1, 0], [1.5, .3, .5, 0], [1.75, .3, .5, 0], [2, .3, .8, 0]], ['crash', 'drums', .55, .1, [1, 3, .7, 0]]
  ] },
  /* The sun comes out: G, A, D. The horns climb, the strings go with them an octave higher, and at the top everybody is there. */
  rescue: { beat: 60 / 104, length: 10, parts: [
    ['brass', 'tune', 1, -.12, [.5, .5, .7, 59], [1, .5, .8, 62], [1.5, 1.5, .9, 67], [3, .5, .8, 66], [3.5, .5, .85, 67], [4, 1, .9, 64], [5, .5, .9, 66], [5.5, .5, .95, 67], [6, 3.4, 1, 69]],
    ['strings', 'tune', .8, .15, [.5, .5, .6, 71], [1, .5, .7, 74], [1.5, 1.5, .85, 79], [3, .5, .8, 78], [3.5, .5, .85, 79], [4, 1, .9, 76], [5, .5, .9, 78], [5.5, .5, .95, 79], [6, 3.4, 1, 81]],
    ['strings', 'chords', 1.5, -.3, [1, 2, .8, 55, 62, 71], [3, 2, .9, 57, 64, 73], [5, 4.4, 1, 50, 57, 62, 66, 74]],
    ['choir', 'chords', 1.5, .1, [1, 2, .5, 59, 62, 67], [3, 2, .7, 57, 61, 64], [5, 4.4, 1, 62, 66, 69, 74]],
    ['bass', 'bass', 1, 0, [1, 1.9, .9, 43], [3, 1.9, .9, 45], [5, 4, 1, 38]],
    ['cello', 'bass', .9, -.1, ...[43, 43, 43, 43, 45, 45, 45, 45].map((n, k) => [1 + k / 2, .45, k % 4 ? .5 : .8, n, n + 12]), [5, .6, 1, 38, 50]],
    ['timpani', 'drums', 1, 0, [1, 2, .6, 43], ...Array.from({ length: 8 }, (_, q) => [4 + q / 8, .3, .15 + .07 * q, 45]), [5, 3, 1, 38], [7, 2, .5, 38]],
    ['swell', 'drums', .8, 0, [5 - SWELL * 104 / 60, 3, .8, 0]], ['crash', 'drums', .8, .1, [5, 3, 1, 0]],
    ['bells', 'line', 1, .3, [5, 4, .9, 74], [6, 3, .6, 69], [7, 2, .7, 78]],
    ['celesta', 'line', .7, .4, ...[74, 78, 81, 86, 81, 86].map((n, k) => [5.5 + k / 4, 2, .7 - .06 * k, n])],
    ['bouzouki', 'line', .8, -.35, ...Array.from({ length: 14 }, (_, q) => [5 + q / 4, .3, .4 + .4 * Math.sin(q / 14 * Math.PI), 74, 78])]
  ] }
};
/** How loud each one is, as in effects.js, and how far the music steps back for it: [seconds, how much of it stays]. */
export const BIG = { award: { loud: 1.3, duck: [1.7, .4] }, rescue: { loud: 1.6, duck: [4.6, .1] } };

/** Yields [name, pitch class, left, right] for each cue in each key, and now and then nothing, so that others get a turn. */
export function* cues(rate) {
  for (const [name, { beat, length, parts }] of Object.entries(CUES)) for (const [pc, up] of [[2, 0], [8, -6]]) {
    const fold = (i, n) => { if (isDrum(i) || !n) return 0; n += up; while (n > BAND[i].high) n -= 12; while (n < BAND[i].low) n += 12; return n; };
    const score = { beat, length, crew: parts.map(([, kind, loud]) => ({ kind, loud, layer: 'all' })), layers: { all: { loud: 1 } },
      notes: parts.flatMap(([i, , , pan, ...list], p) => list.flatMap(([t, d, v, ...ns]) => ns.map(n => ({ t, d, i, n: fold(i, n), v, l: 'all', pan, p })))) };
    const band = {}, each = parts.map((_, p) => score.notes.filter(n => n.p === p)), end = rate * .9;
    for (const notes of each) { ensemble(notes, band); yield; }
    level(score, band);
    let onto;
    for (const notes of each) { onto = bounce({ beat, notes }, band, length * beat, { rate, onto }); yield; }
    const [l, r] = onto;
    /* The last second goes away by itself. */
    for (let k = 0; k < end; k++) { const g = (k / end) ** 1.5; l[l.length - 1 - k] *= g; r[r.length - 1 - k] *= g; }
    yield [name, pc, l, r];
  }
}
