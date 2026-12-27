/* The pumping duel, bare: four languages, his number, his cut, his word, and what is written on paper when he has lost. No picture, no state, no chance: the same question always gets the same answer.
   Nothing he does is written down beforehand. It is computed from the word with src/theory/pumping.js.

   A PLAIN WORD is a string of a and b. A WRITTEN WORD is what lies on the row: a, b, and A, B for a^n, b^n. 'aAB' is a·a^n·b^n.
   A CUT is { p, q }: x = the first p letters, y = letters p + 1 to q, z = the rest. 0 ≤ p < q ≤ min(n, |w|). parts(w, cut) → { x, y, z }

     has(level, w)            is the plain word in the language of this level?
     tally(level, w)          [['a', 2], ['b', 1]]: what the frame counts there       rowed(w)   first a, then b
     unroll(r, n)             the plain word for this number     powered(r)   is there an n in it?     room(r)   cells of the row it takes: a letter one, a power two
     judge(level, r)          { in, n, w }: does it belong, for every n if there is one in it? If not, n: the first number at which it does not, and w: the word then (n null: there is none in it)
     number(level, r, stands, visit)   his number for this word → { n, how }
                              stands: the number he has said, or null. how: 'stands' it is that one (a word with an n in it: and it beats every number)   'short' more than the word has letters
                              'cut' the smallest one that saves him   'show' nothing saves him, so any one will do
     cut(level, w, n, h, t)   his cut → { p, q, immune, wins, aimed }. h: the last i the player has said on this level, or null. t: rounds finished on it.
                              immune: it holds for every i. Else wins: which of 0, 2, 3 beat it, and aimed: it was laid against h
     looks(level, w, n, c)    up to three pieces his bracket halts at before c
     breaks(level, w, c)      the smallest i that puts the word outside, or null: the cut holds
     hisWords(n, t)           the other side, on the last level: the three words he writes when the player has said n. against(n, c)   the one word that throws out a cut the others let through by luck, or null
     proof(level, r, i)       a round won with a written word, as the exam writes it → { w, long, letter, cut, y, out, why }: exponents, not letters

   test/duel.test.js holds every claim that is made here against all words. */
import { escape, pump, splits } from '../../theory/pumping.js';

export const LEVELS = [1, 2, 3, 4], ROOM = 12, MOST = 13, TIMES = [0, 2, 3];
/** The number he says before the word, by how often the level has been begun. */
const NUMBERS = { 1: [3, 4, 2, 5], 2: [4, 3, 5, 2], 3: [4, 3, 5, 2], 4: [3, 2, 4, 5] };
export const says = (level, visit) => NUMBERS[level][visit % 4];

export const count = (w, s) => { let n = 0; for (let i = w.indexOf(s); i >= 0; i = w.indexOf(s, i + 1)) n++; return n; };
export const rowed = w => !w.includes('ba');
const as = w => count(w, 'a'), bs = w => count(w, 'b');
const LANGUAGES = {
  1: w => rowed(w) && as(w) === bs(w),
  2: w => as(w) === bs(w),
  3: w => rowed(w) && as(w) > bs(w),
  4: w => count(w, 'ab') === count(w, 'ba')
};
export const has = (level, w) => LANGUAGES[level](w);
export const tally = (level, w) => (level === 4 ? ['ab', 'ba'] : ['a', 'b']).map(s => [s, count(w, s)]);

export const powered = r => /[AB]/.test(r);
export const unroll = (r, n) => r.replace(/[AB]/g, c => c.toLowerCase().repeat(n));
export const room = r => r.length + (r.match(/[AB]/g)?.length ?? 0);
export function judge(level, r) {
  if (!powered(r)) return { in: has(level, r), n: null, w: r };
  /* The counts grow in a straight line with n, and a word has at most twelve single letters: what holds up to 13 holds for ever. */
  for (let n = 1; n <= MOST; n++) { const w = unroll(r, n); if (!has(level, w)) return { in: false, n, w }; }
  return { in: true, n: null, w: unroll(r, 1) };
}

export const parts = (w, { p, q }) => ({ x: w.slice(0, p), y: w.slice(p, q), z: w.slice(q) });
export const times = (w, c, i) => pump(parts(w, c), i);
export const breaks = (level, w, c) => escape(v => has(level, v), parts(w, c));
/** Every legal cut, the leftmost first, and of those the shortest. */
export const cuts = (w, n) => (splits(w, n) ?? []).map(c => ({ p: c.x.length, q: c.x.length + c.y.length })).sort((a, b) => a.p - b.p || a.q - b.q);
const saved = (level, w, n) => cuts(w, n).some(c => breaks(level, w, c) === null);

const show = (r, visit) => { const fit = [6, 5, 4, 3, 2].filter(n => unroll(r, n).length <= ROOM); return fit[visit % fit.length]; };
export function number(level, r, stands, visit = 0) {
  if (stands !== null && !powered(r)) return { n: stands, how: 'stands' };
  for (let n = 1; n <= MOST; n++) { const w = unroll(r, n); if (w.length < n) return { n, how: 'short' }; if (saved(level, w, n)) return { n, how: 'cut' }; }
  /* His own number may stay, unless the word would then not fit on the row. */
  return stands !== null && unroll(r, stands).length <= ROOM ? { n: stands, how: 'stands' } : { n: show(r, visit), how: 'show' };
}

const wins = (level, w, c) => TIMES.filter(i => !has(level, times(w, c, i)));
export function cut(level, w, n, h = null, t = 0) {
  const all = cuts(w, n), safe = all.filter(c => breaks(level, w, c) === null).sort((a, b) => (a.q - a.p) - (b.q - b.p) || a.p - b.p);
  if (safe.length) return { ...safe[0], immune: true, wins: [], aimed: false };
  let pool = all.map(c => ({ ...c, wins: wins(level, w, c) }));
  const against = h === null ? [] : pool.filter(c => !c.wins.includes(h)), aimed = against.length > 0;
  if (aimed) pool = against;
  const least = Math.min(...pool.map(c => c.wins.length)); pool = pool.filter(c => c.wins.length === least);
  return { ...pool[(t + 1) % pool.length], immune: false, aimed };
}
export function looks(level, w, n, c) {
  const others = cuts(w, n).filter(o => o.p !== c.p || o.q !== c.q), step = Math.max(1, Math.floor(others.length / 3));
  return [0, 1, 2].map(k => others[k * step]).filter(Boolean);
}

/** Two with one long run in the middle, and one in which the letters change all the time. From n = 2 on they are three different ones, and the first is another than the last time. */
export const hisWords = (n, t = 0) => { const [f, o] = t % 2 ? 'ba' : 'ab', run = (f, o) => f + o.repeat(n) + f; return [run(f, o), run(o, f), (f + o).repeat(Math.ceil((n + 1) / 2)) + f]; };
/** A cut that begins after the second letter and ends at the last one allowed holds in those only by luck. */
export const against = (n, { p, q }) => p >= 2 && q === n ? 'a'.repeat(p - 1) + 'b' + 'a'.repeat(n - p) : null;

/* ---------- As the exam writes it ---------- */
/** k·n + s, with r taken away or put on d times: 'n+1−r' */
const power = (k, s, d = 0) => [k ? `${k > 1 ? k : ''}n` : '', s ? `${k ? '+' : ''}${s}` : '', d ? `${d < 0 ? '−' : '+'}${Math.abs(d) > 1 ? Math.abs(d) : ''}r` : ''].join('');
const raised = (c, e) => e === '1' ? c : e.length > 1 && /\D/.test(e) ? `${c}^{${e}}` : `${c}^${e}`;
/** The runs of equal letters: [[letter, k, s]…] stands for letter^(k·n + s). */
const runs = r => [...r].reduce((l, c) => { const low = c.toLowerCase(), last = l.at(-1), run = last?.[0] === low ? last : (l.push([low, 0, 0]), l.at(-1)); run[c === low ? 2 : 1]++; return l; }, []);
const written = (list, d = 0) => list.map(([c, k, s], i) => raised(c, power(k, s, i ? 0 : d))).join('');
export const formula = r => written(runs(r));
/** How many letters: '2n + 1' */
export const long = r => { const k = r.match(/[AB]/g)?.length ?? 0, s = r.length - k; return [k && `${k > 1 ? k : ''}n`, s].filter(Boolean).join(' + ') || '0'; };
/** The letters of one kind in a written word: 'n + 1' */
export const much = (r, c) => long([...r].filter(l => l.toLowerCase() === c).join(''));
export function proof(level, r, i) {
  const list = runs(r), [letter] = list[0], other = letter === 'a' ? 'b' : 'a', less = i === 0;
  return { w: written(list), long: long(r), letter, other, cut: { 0: 'xz', 2: 'xyyz', 3: 'xyyyz' }[i], i, y: `${letter}^r`, out: written(list, i - 1), less, edge: level === 3 };
}
