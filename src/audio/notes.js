/* Notes and chords as people write them, for the piece of the yard (yard.js) and those of the places (score.js). */
const STEPS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** 'C#5' → 73 */
export const midi = name => {
  const m = name.match(/^([A-G])([#b]?)(\d)$/);
  if (!m) throw new Error(`«${name}» is not a note. Write C4, F#5, Bb3 …`);
  return 12 * (+m[3] + 1) + STEPS[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
};
const TYPES = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 6: [0, 4, 7, 9], dim: [0, 3, 6], dim7: [0, 3, 6, 9], aug: [0, 4, 8], sus4: [0, 5, 7], sus2: [0, 2, 7], 5: [0, 7] };
/** 'Gm', 'A7', 'F/A' → { root, tones (pitch classes), low (pitch class of the bass), minor } */
export function chord(name) {
  const m = name.match(/^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/), tones = m && TYPES[m[2]];
  if (!tones) throw new Error(`I do not know the chord «${name}». A letter, # or b, then one of: ${Object.keys(TYPES).filter(t => t).join(' ')}, or nothing for major. C, F#m, Bb7, F/A`);
  const pc = n => midi(n + '4') % 12, root = pc(m[1]);
  return { root, tones: tones.map(t => (root + t) % 12), low: m[3] ? pc(m[3]) : root, minor: tones[1] === 3 };
}

/** 'A4:.5 D5:1.5 r:1 G5~:1 | …' → [{ t, d (beats), n, roll }]. Bars are split by |, r is a rest, ~ is the fast repeated picking of a bouzouki. */
export function parse(line, bar = 4) {
  const out = [];
  line.split('|').forEach((text, i) => {
    let t = i * bar;
    for (const word of text.trim().split(/\s+/)) {
      const m = word.match(/^(r|[A-G][#b]?\d)(~?):([\d.]+)$/);
      if (!m) throw new Error(`Bar ${i + 1}: «${word}» is not a note. Write pitch:beats, like A4:.5, or r:1 for a rest. The bar is: ${text.trim()}`);
      if (m[1] !== 'r') out.push({ t, d: +m[3], n: midi(m[1]), roll: !!m[2] });
      t += +m[3];
    }
    if (Math.abs(t - (i + 1) * bar) > .001) throw new Error(`Bar ${i + 1} has ${+(t - i * bar).toFixed(3)} beats and not ${bar}: ${text.trim()}`);
  });
  return out;
}

/** A second voice under the tune: a third below in quick runs … */
export function third(n, scale) { let k = 0; for (let m = n - 1; ; m--) if (scale.includes(m % 12) && ++k === 2) return m; }
/** … but on long notes it leans on the chord. */
export function lean(n, tones) { let m = n - 3; while (!tones.includes(m % 12)) m--; return m; }

/** The three notes of a chord between low and high, as close as possible to where the last ones were. */
export function voice(tones, last, low, high) {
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
/** The first note from `low` up with this pitch class. */
export const above = (pc, low) => { let n = low; while (n % 12 !== pc) n++; return n; };
