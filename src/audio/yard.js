/* The music of the yard, as data. One piece, 48 bars at 120 beats a minute (96 s), then again from the top.
   Four layers share the same clock and the same chords, so any of them can fade in or out at any moment:
     lead    the tune                     band    bass, guitar, drums      → the yard
     door    choir, cellos, timpani, clock                                 → near the door of a course
     inside  celesta and pad                                               → in the classroom, and wherever a place brings no music
   At this tempo an eighth note lasts .25 s, exactly one step of the running pigeon.
   The pieces of the places are written with score.js, which does by itself most of what is done here by hand. */
import { above, chord, lean, parse, third, voice } from './notes.js';

export const BEAT = .5, BAR = 4;
/** Seconds until the cymbal called swell is at its loudest (instruments.js). */
export const SWELL = 1.8;

const THEME = 'r:.5 A4:.5 D5:.5 F5:.5 E5:1 D5:1 | r:.5 G4:.5 Bb4:.5 D5:.5 C5:1 Bb4:1 | r:.5 C5:.5 E5:.5 G5:.5 D5:1 C5:1 | r:.5 A4:.5 C5:.5 F5:.5 D5:.5 C5:.5 A4:1 | r:.5 Bb4:.5 D5:.5 F5:.5 G5:.5 F5:.5 D5:1 | r:.5 D5:.5 G5:.5 Bb5:.5 A5:1 G5:1';
const MINOR = ['Dm', 'Gm', 'C', 'F', 'Bb', 'Gm', 'A7', 'Dm'];

export const SECTIONS = [
  { name: 'theme', style: 'calm', chords: MINOR, bouzouki: THEME + ' | A5:.5 G5:.5 F5:.5 E5:.5 F5:.5 E5:.5 C#5:1 | D5:2.5 r:.5 A4:.5 C5:.5' },
  { name: 'theme in thirds', style: 'walk', chords: MINOR, thirds: true, bouzouki: THEME + ' | E5:.5 F5:.5 G5:.5 A5:.5 Bb5:.5 A5:.5 G5:.5 E5:.5 | F5:.5 E5:.5 D5:1 D5~:2' },
  { name: 'flute', style: 'calm', chords: ['F', 'C7/E', 'Dm', 'Am', 'Bb', 'F/A', 'Gm', 'A7'],
    flute: 'C5:1.5 A4:.5 F4:1 A4:1 | Bb4:.5 A4:.5 G4:2 C5:1 | F5:1.5 E5:.5 D5:1 A4:1 | C5:3 E5:1 | F5:1.5 E5:.5 D5:1 Bb4:1 | C5:1.5 Bb4:.5 A4:1 F5:1 | D5:1 C5:.5 Bb4:.5 G4:1 Bb4:1 | A4:1 C#5:1 E5:2',
    bouzouki: 'r:4 | r:4 | r:4 | r:1 A4:.5 C5:.5 E5:.5 A5:.5 G5:.5 E5:.5 | r:4 | r:4 | r:4 | r:2 G5:.5 F5:.5 E5:.5 C#5:.5' },
  /* The Greek road: Hijaz on D, with its E flat and F sharp */
  { name: 'hijaz', chords: ['D', 'D', 'Cm', 'D', 'Gm', 'Cm', 'D', 'A7'], style: 'dance',
    bouzouki: 'D5:.5 Eb5:.5 F#5:1 G5:.5 F#5:.5 Eb5:.5 D5:.5 | F#5:.5 Eb5:.5 D5:.5 C5:.5 D5~:2 | C5:.5 D5:.5 Eb5:1 G5:.5 Eb5:.5 D5:.5 C5:.5 | D5:.5 Eb5:.5 D5:.5 C5:.5 A4~:2 | Bb4:.5 A4:.5 Bb4:.5 D5:.5 G5:1 Bb5:1 | G5:.5 F#5:.5 G5:.5 A5:.5 G5:.5 Eb5:.5 C5:1 | D5:.5 Eb5:.5 F#5:.5 A5:.5 G5:.5 F#5:.5 Eb5:.5 C5:.5 | C#5:.5 E5:.5 G5:.5 Bb5:.5 A5~:2' },
  { name: 'everyone', style: 'walk', chords: MINOR, thirds: true, bouzouki: THEME + ' | A5:.5 G5:.5 F5:.5 E5:.5 F5:.5 E5:.5 C#5:1 | D5:4',
    flute: 'F4:4 | G4:4 | G4:4 | A4:4 | Bb4:4 | Bb4:2 D5:2 | E5:4 | F5:2 D5:2' },
  { name: 'rest', chords: ['Dm', 'Dm', 'Gm', 'Gm', 'Bb', 'C', 'Dm', 'A7'], style: 'rest',
    bouzouki: 'r:4 | r:2 A5:.5 F5:.5 D5:1 | r:4 | r:2 Bb5:.5 G5:.5 D5:1 | r:4 | r:2 C5:.5 D5:.5 E5:.5 G5:.5 | F5:3 r:1 | r:2.5 A4:.5 C#5:.5 E5:.5' }
];
export const LENGTH = SECTIONS.length * 8 * BAR;

/* The second bouzouki: a third below in quick runs, but on long notes it leans on the chord */
const SCALES = { minor: [2, 4, 5, 7, 9, 10, 0], dominant: [2, 4, 5, 7, 9, 10, 1] };

/** All notes in order: { t, d (beats), i instrument, n midi, v loudness, l layer, pan } */
export function compose() {
  const notes = [], add = (l, i, t, d, n, v, pan = 0) => notes.push({ t, d, i, n, v, l, pan });
  let guitar, choir, pad;
  SECTIONS.forEach((s, k) => {
    const start = k * 8 * BAR, { style } = s;
    for (const { t, d, n, roll } of parse(s.bouzouki)) {
      const c = s.chords[Math.floor(t / BAR)], on = t % 1 === 0 ? 1 : .86;
      const pick = (m, v, pan) => {
        if (!roll) return add('lead', 'bouzouki', start + t, Math.max(d, .9), m, v, pan);
        for (let q = 0; q < d * 4; q++) add('lead', 'bouzouki', start + t + q / 4, .3, m, v * (q ? .5 + .2 * Math.sin(q / (d * 4) * Math.PI) : .9), pan);
      };
      pick(n, .8 * on * (style === 'rest' ? .8 : 1), -.12);
      if (s.thirds) pick(d >= 1 ? lean(n, chord(c).tones) : third(n, c === 'A7' ? SCALES.dominant : SCALES.minor), .5 * on, .22);
    }
    if (s.flute) for (const { t, d, n } of parse(s.flute)) add('lead', 'flute', start + t, d * .96, n, s.bouzouki.includes('A4:.5 D5') ? .3 : .55, .16);

    s.chords.forEach((name, bar) => {
      const c = chord(name), next = chord(s.chords[(bar + 1) % 8]), at = start + bar * BAR, last = bar % 8 === 7;
      /* Yard. Calm: broken chords and a slow bass. Walk: bass and chord take turns, with a drum. Dance: the same, awake. */
      const calm = style === 'calm' || style === 'rest', root = above(c.low, 31), other = above(c.low === c.root ? (c.root + 7) % 12 : c.root, 31), to = above(next.low, 31);
      guitar = voice(c.tones, guitar, 50, 68);
      if (calm) {
        const [a, b, d] = guitar, v = style === 'rest' ? .56 : .5;
        [a, b, d, b, a + 12, b, d, b].forEach((n, e) => { if (style === 'calm' || e % 2 === 0) add('band', 'guitar', at + e / 2, 1.4, n > 72 ? d : n, v * (e % 4 ? .8 : 1), .3); });
        add('band', 'bass', at, 2.8, root, .72);
        if (bar % 2) add('band', 'bass', at + 3, .9, other, .42);
        if (style === 'calm' && k) for (const b of [1, 3]) add('band', 'shaker', at + b, .2, 0, .26, -.35);
      } else {
        const dance = style === 'dance';
        add('band', 'bass', at, 1.6, root, .78); add('band', 'bass', at + 2, 1.2, other, .56);
        if (bar % 2) add('band', 'bass', at + 3.5, .5, to + (to > root ? -2 : 2), .4);
        for (const [b, v] of [[1, .58], [3, .64], ...(dance ? [[1.5, .34], [3.5, .38]] : bar % 2 ? [[3.5, .3]] : [])]) guitar.forEach((n, i) => add('band', 'guitar', at + b + i * .024, .5, n, v, .3));
        for (let e = 0; e < 8; e++) add('band', 'shaker', at + e / 2, .2, 0, e % 4 === 2 ? .34 : e % 2 ? .13 : .2, -.35);
        add('band', 'doum', at, .8, 0, .5); add('band', 'tek', at + 3, .3, 0, .36, .1);
        if (dance) { add('band', 'doum', at + 1.5, .8, 0, .3); add('band', 'tek', at + 1, .3, 0, .3, .1); add('band', 'tek', at + 2.5, .3, 0, .18, .1); add('band', 'tek', at + 3.5, .3, 0, .22, .1); }
        else add('band', 'doum', at + 2.5, .8, 0, .26);
      }

      /* Door: something enormous is behind it. It is a classroom. */
      choir = voice(c.tones, choir, 55, 74);
      choir.forEach((n, i) => add('door', 'choir', at, BAR + .25, n, .5, [-.4, 0, .4][i]));
      const deep = above(c.root, 36);
      [0, 0, 7, 0, 12, 0, 7, 0].forEach((q, e) => add('door', 'cello', at + e / 2, .45, deep + q, e % 4 === 0 ? .62 : .4, -.1));
      add('door', 'timpani', at, 2, above(c.root, 36), bar % 2 ? .5 : .85);
      if (last) [3, 3.25, 3.5, 3.75].forEach((q, i) => add('door', 'timpani', at + q, .5, above(next.root, 36), .3 + i * .13));
      for (let q = 0; q < 4; q++) add('door', q % 2 ? 'tock' : 'tick', at + q, .2, 0, .4, .5);

      /* Inside: the same harmony, seen through frosted glass */
      pad = voice(c.tones, pad, 48, 67);
      pad.forEach((n, i) => add('inside', 'pad', at, BAR + .3, n, .5, [-.3, 0, .3][i]));
      const high = voice(c.tones, null, 72, 88);
      for (const [b, q, v] of [[[1, 0, .55], [2, 2, .6], [3, 1, .4]], [[1.5, 1, .45], [2, 2, .5]], [[1, 1, .5], [2, 0, .45], [2.5, 1, .4], [3, 2, .55]], [[2, 2, .45]]][bar % 4]) add('inside', 'celesta', at + b, 2.5, high[q], v, .2 - q * .2);
    });
  });
  return notes.sort((a, b) => a.t - b.t);
}

/* How much each layer is heard. near: 0 far from the door of the course, 1 right in front of it */
const MOODS = {
  yard: near => ({ lead: 1 - .6 * near, band: 1 - .75 * near, door: near, inside: 0 }),
  inside: () => ({ lead: 0, band: 0, door: 0, inside: 1 }),
  silence: () => ({ lead: 0, band: 0, door: 0, inside: 0 })
};
/** The piece in the shape that music.js plays. Those of the places have the same one (score.js). */
export const YARD = {
  name: 'yard', key: chord('Dm'), beat: BEAT, bar: BAR, length: LENGTH, drums: true,
  starts: SECTIONS.map((_, i) => i * 8 * BAR),
  harmony: SECTIONS.flatMap((s, k) => s.chords.map((c, bar) => ({ t: (k * 8 + bar) * BAR, ...chord(c) }))),
  /* How loud each layer is in the mix, and how much of it goes to the echo */
  layers: { lead: { trim: .58, wet: .2 }, band: { trim: .68, wet: .1 }, door: { trim: .56, wet: .55 }, inside: { trim: .35, wet: .7 } },
  mix: (mood, near) => (MOODS[mood] ?? MOODS.inside)(near),
  get notes() { return written ??= compose(); }
};
let written;
