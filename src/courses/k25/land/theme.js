/* The tune of the country (docs/sound.md, «Η μελωδία της χώρας»). Eight bars of four beats in D, with the C natural of the islands. It climbs three notes and asks, fa♯ sol fa♯ mi. It climbs
   once more, comes down the whole octave step by step, as slowly as an evening, and asks the same again. The answer is one note, the D, and nothing in the question has touched it.
   Wherever the tune sounds it stops on the E before that D. The D is heard when the sun sets (tower/sounds.js), and nowhere else.

     la re fa♯· mi | fa♯-sol fa♯ mi – | la re fa♯· sol | la· sol fa♯ mi | re· do si – | la – – | fa♯-sol fa♯ mi – | (re)

   It is a line of a part of a piece (score.js), and it is itself only over its own chords. So it gets a part of its own, eight bars long, or sixteen with slow: 2:
     parts: { T: { chords: chords(), home: theme(), second: under() } }      layers: { calm: { home: 'clarinet' } }
     theme({ up: -12 })          an octave lower, where somebody else answers over it (the village, the plain)
     theme({ slow: 2 })          every note twice as long (the plateau). chords and under know it too
     theme({ bars: [1, 2] })     only these bars of it, the others are silent (the tower: alone, few notes). 1-2, 3-4 and 5-7 each end on the E
     theme({ whole: true })      with its last note, over chords({ whole: true }). ONLY where the sun sets
   Whoever else plays in that part leaves the last bar alone: a D there, whoever has it, and the tune has gone home. test/theme.test.js looks at every place.
   NOTES is the same as numbers, for a sound that sings a piece of it: [{ n: midi, t: the beat it begins on, d: beats, bar }…]. The last one is the D. */
const BARS = ['A4:1 D5:1 F#5:1.5 E5:.5', 'F#5:.5 G5:.5 F#5:1 E5:2', 'A4:1 D5:1 F#5:1.5 G5:.5', 'A5:1.5 G5:.5 F#5:1 E5:1', 'D5:1.5 C5:.5 B4:2', 'A4:3 r:1', 'F#5:.5 G5:.5 F#5:1 E5:2', 'D5:4'];
/* What it stands on. The last bar waits on the chord of C, as the islands do before they come home, and that chord has no D. */
const OWN = ['D', 'D C', 'D', 'D Bm', 'G', 'Am', 'D C', 'C'], UNDER = ['F#4:4', 'F#4:2 G4:2', 'F#4:4', 'F#4:4', 'G4:4', 'E4:4', 'F#4:2 G4:2', 'G4:4'];
const BAR = 4, LAST = BARS.length, STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'G#', 'A', 'Bb', 'B'];
const midi = name => 12 * (+name.at(-1) + 1) + STEPS[name[0]] + (name[1] === '#' ? 1 : 0), called = n => NAMES[n % 12] + (Math.floor(n / 12) - 1);
const read = bars => bars.flatMap((text, i) => { let t = i * BAR; return text.split(' ').map(w => { const [name, d] = w.split(':'), a = { n: name === 'r' ? null : midi(name), t, d: +d, bar: i + 1 }; t += +d; return a; }); }).filter(a => a.n !== null);

export const NOTES = read(BARS);

/** Notes as piece() reads them, a bar after the other. A note that is longer than what is left of its bar is struck again in the next one. */
function written(notes, { up = 0, slow = 1 }) {
  const out = [];
  for (let b = 0; b < LAST * slow; b++) {
    const from = b * BAR, to = from + BAR, words = [];
    let at = from;
    for (const a of notes) {
      const begin = Math.max(a.t * slow, from), end = Math.min((a.t + a.d) * slow, to);
      if (end - begin < .001) continue;
      if (begin > at) words.push(`r:${begin - at}`);
      words.push(`${called(a.n + up)}:${end - begin}`); at = end;
    }
    if (at < to) words.push(`r:${to - at}`);
    out.push(words.join(' '));
  }
  return out.join(' | ');
}
/** The tune */
export const theme = ({ bars = null, whole = false, ...how } = {}) => written(NOTES.filter(a => (whole || a.bar < LAST) && (!bars || bars.includes(a.bar))), how);
/** A second voice of long notes under it. It waits in the last bar as well. */
export const under = (how = {}) => written(read(UNDER), how);
/** Its chords. The last one waits, like the tune: only with whole is it a D. */
export function chords({ slow = 1, whole = false } = {}) {
  return OWN.map((c, i) => whole && i === LAST - 1 ? 'D' : c).flatMap(c => slow === 1 ? [c] : Array.from({ length: slow }, (_, k) => { const list = c.split(' '); return list[Math.floor(k * list.length / slow)]; })).join(' | ');
}
