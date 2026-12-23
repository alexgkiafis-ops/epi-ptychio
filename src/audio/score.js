/* The music, as data. One piece, 48 bars at 120 beats a minute (96 s), then again from the top.
   Four layers share the same clock and the same chords, so any of them can fade in or out at any moment:
     lead    the tune                     band    bass, guitar, drums      → the yard
     door    choir, cellos, timpani, clock                                 → near the door of a course
     inside  celesta and pad                                               → in the classroom
   At this tempo an eighth note lasts .25 s, exactly one step of the running pigeon. */

export const BEAT = .5, BAR = 4;

const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const midi = name => { const [, l, a, o] = name.match(/^([A-G])([#b]?)(\d)$/); return 12 * (+o + 1) + STEPS[l] + (a === '#' ? 1 : a === 'b' ? -1 : 0); };
const TYPES = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10] };
/** 'Gm', 'A7', 'F/A' → { root, tones (pitch classes), low (pitch class of the bass) } */
export function chord(name) {
  const [, r, type, b] = name.match(/^([A-G][#b]?)(m|7|)(?:\/([A-G][#b]?))?$/), pc = n => midi(n + '4') % 12, root = pc(r);
  return { root, tones: TYPES[type].map(t => (root + t) % 12), low: b ? pc(b) : root };
}

/* Bars are split by |, notes are pitch:beats, r is a rest, ~ is the fast repeated picking of a bouzouki. */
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

export function parse(line) {
  const out = [];
  line.split('|').forEach((bar, i) => {
    let t = i * BAR;
    for (const word of bar.trim().split(/\s+/)) {
      const [, name, roll, beats] = word.match(/^(r|[A-G][#b]?\d)(~?):([\d.]+)$/);
      if (name !== 'r') out.push({ t, d: +beats, n: midi(name), roll: !!roll });
      t += +beats;
    }
    if (t !== (i + 1) * BAR) throw new Error(`Bar ${i + 1} has ${t - i * BAR} beats: ${bar}`);
  });
  return out;
}

/* The second bouzouki: a third below in quick runs, but on long notes it leans on the chord */
const SCALES = { minor: [2, 4, 5, 7, 9, 10, 0], dominant: [2, 4, 5, 7, 9, 10, 1], hijaz: [2, 3, 6, 7, 9, 10, 0] };
function third(n, scale) { let k = 0; for (let m = n - 1; ; m--) if (scale.includes(m % 12) && ++k === 2) return m; }
function lean(n, tones) { let m = n - 3; while (!tones.includes(m % 12)) m--; return m; }

/* Put the tones of a chord as close as possible to where they were */
function voice(tones, last, low, high) {
  let best = null, min = Infinity;
  for (let inv = 0; inv < tones.length; inv++) for (let base = low; base < low + 12; base++) {
    if (base % 12 !== tones[inv]) continue;
    const v = [base];
    for (let k = 1; k < 3; k++) { let n = v[k - 1] + 1; while (n % 12 !== tones[(inv + k) % tones.length]) n++; v.push(n); }
    if (v[2] > high) continue;
    const cost = last ? v.reduce((s, n, i) => s + Math.abs(n - last[i]), 0) : Math.abs(v[1] - (low + high) / 2);
    if (cost < min) { min = cost; best = v; }
  }
  return best;
}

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
      const near = (pc, low) => { let n = low; while (n % 12 !== pc) n++; return n; };

      /* Yard. Calm: broken chords and a slow bass. Walk: bass and chord take turns, with a drum. Dance: the same, awake. */
      const calm = style === 'calm' || style === 'rest', root = near(c.low, 31), other = near(c.low === c.root ? (c.root + 7) % 12 : c.root, 31), to = near(next.low, 31);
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
      const deep = near(c.root, 36);
      [0, 0, 7, 0, 12, 0, 7, 0].forEach((q, e) => add('door', 'cello', at + e / 2, .45, deep + q, e % 4 === 0 ? .62 : .4, -.1));
      add('door', 'timpani', at, 2, near(c.root, 36), bar % 2 ? .5 : .85);
      if (last) [3, 3.25, 3.5, 3.75].forEach((q, i) => add('door', 'timpani', at + q, .5, near(next.root, 36), .3 + i * .13));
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
