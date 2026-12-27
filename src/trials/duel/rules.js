/* The duel on paper. A written word uses A and B for the wide tiles aⁿ and bⁿ. Plain words use only a and b.
   Circles and letters start at 1. A bracket includes BOTH p and q. The light is in run[0] before the first letter.
   Only machine() can invent arrows. reads() checks a walk against the arrows already on the ground. */
import { pump } from '../../theory/pumping.js';

export const LEVELS = [1, 2, 3, 4, 5, 6], ROOM = 12, MOST = 13, TIMES = [0, 2, 3];
export const NUMBERS = { 1: [3, 4, 2, 5], 4: [2, 2, 2, 2] };
export const count = (w, s) => { let n = 0; for (let i = w.indexOf(s); i >= 0; i = w.indexOf(s, i + 1)) n++; return n; };
export const rowed = w => !w.includes('ba');
const as = w => count(w, 'a'), bs = w => count(w, 'b');

export const reverse = w => [...w].reverse().join('');
const LANGUAGES = {
  1: w => !!w && rowed(w) && as(w) === bs(w),
  2: w => rowed(w) && as(w) > bs(w),
  3: w => !!w && w === reverse(w),
  4: w => count(w, 'ab') === count(w, 'ba'),
  5: w => as(w) % 2 === 0,
  6: w => !!w && as(w) === bs(w)
};
export const has = (level, w) => LANGUAGES[level](w);
export const tally = (level, w) => level === 3 ? [['ανάποδα', reverse(w)]] : (level === 4 ? ['ab', 'ba'] : ['a', 'b']).map(s => [s, count(w, s)]);

export const powered = r => /[AB]/.test(r);
export const unroll = (r, n) => r.replace(/[AB]/g, c => c.toLowerCase().repeat(n));
export const room = r => r.length + (r.match(/[AB]/g)?.length ?? 0);
/* In the written row a wide tile takes two spaces. Its n letters divide those spaces evenly. */
export function boundary(r, n) {
  let x = 0, left = n;
  for (const c of r) {
    if (powered(c)) return x + 2 * left / n;
    x++;
    if (!--left) return x;
  }
}
export function middle(r) {
  const w = r.toLowerCase();
  let i = Math.floor(w.length / 2), j = i + 1;
  while (i && w[i - 1] === w[i]) i--;
  while (j < w.length && w[j] === w[i]) j++;
  return { from: room(r.slice(0, i)), to: room(r.slice(0, j)) };
}
export function judge(level, r) {
  /* The parity machine always takes two circles, even when a wide tile was written. */
  if (level === 5 && powered(r)) { const w = unroll(r, 2); return { in: has(level, w), n: 2, w }; }
  if (!powered(r)) return { in: has(level, r), n: null, w: r };
  /* Counts and lengths of matching runs grow in a straight line with n, and a word has at most twelve single letters: what holds up to 13 holds for ever. */
  for (let n = 1; n <= MOST; n++) { const w = unroll(r, n); if (!has(level, w)) return { in: false, n, w }; }
  return { in: true, n: null, w: unroll(r, 1) };
}


export const parts = (w, { p, q }) => ({ x: w.slice(0, p - 1), y: w.slice(p - 1, q), z: w.slice(q) });
export const times = (w, c, i) => pump(parts(w, c), i);
export const counts = (w, { p, q }) => [0, ...Array.from({ length: Math.floor((ROOM - w.length) / (q - p + 1)) }, (_, j) => j + 2)];

/* From the middle: nothing yet. To the left the word started with a, to the right with b. */
const edges = table => table.flatMap(([a, b], i) => [a, b].map((to, j) => ({ from: i + 1, to, c: 'ab'[j] })));
/* Each new column adds one step before the orange return to circle two. */
export const FIXED = {
  4: { n: 4, start: 1, yes: [4], arrows: edges([[2,3],[2,4],[3,3],[3,3]]) },
  6: { n: 6, start: 1, yes: [5], arrows: edges([[2,4],[3,5],[2,6],[4,4],[4,4],[4,5]]) },
  8: { n: 8, start: 1, yes: [6], arrows: edges([[2,5],[3,6],[4,7],[2,8],[5,5],[5,5],[5,6],[5,7]]) }
};
export const RIGHT = { n: 5, start: 3, yes: [2, 3, 4], arrows: edges([[2, 1], [2, 1], [2, 4], [5, 4], [5, 4]]) };
export const EVEN = { n: 2, start: 1, yes: [1], arrows: edges([[2, 1], [1, 2]]) };
export const BOTH = { n: 2, start: 1, yes: [1, 2], arrows: edges([[2, 2], [2, 2]]) };
export const arrow = (arrows, from, c) => arrows.find(a => a.from === from && a.c === c);
export function first(run) {
  for (let q = 1; q < run.length; q++) { const p = run.indexOf(run[q]); if (p < q) return { p: p + 1, q }; }
  return null;
}
export function reads(m, w) {
  const { arrows = m, start = 1, yes } = m, run = [start];
  for (const c of w) {
    const a = arrow(arrows, run.at(-1), c);
    if (!a) throw Error(`No arrow from ${run.at(-1)} for ${c} in ${w}`);
    run.push(a.to);
  }
  return { run, loop: first(run), yes: yes ? yes.includes(run.at(-1)) : true };
}
export function machine(w, n, p) {
  const arrows = [], run = [1];
  for (const c of w) {
    const from = run.at(-1), old = arrow(arrows, from, c);
    const to = old ? old.to : run.length < n ? run.length + 1 : run.length === n ? p : from;
    if (!old) arrows.push({ from, to, c });
    run.push(to);
  }
  return { arrows, run, loop: first(run) };
}

/* Before the line, level 2 has only a's in every legal powered word. On level 3 if xz and xyz are palindromes,
   adding y again at the same seam keeps the symmetry (cancel the shorter of x and reversed z). On 4 only the ends matter.
   So a bracket surviving these counts survives them all. Never offer to take out the entire word. */
export function cut(level, w, n) {
  if (level === 5) { const c = reads(EVEN, w).loop; return c && { ...c, immune: true, wins: [] }; }
  if (n > w.length) return null;
  let best = null;
  for (let p = n; p >= 1 && (p > 1 || n < w.length); p--) {
    const c = { p, q: n }, wins = TIMES.filter(k => !has(level, times(w, c, k)));
    if (!wins.length) return { ...c, immune: true, wins };
    if (!best || wins.length < best.wins.length || wins.length === best.wins.length && p === n - 1) best = { ...c, immune: false, wins };
  }
  return best;
}
export function number(level, r, stands = null) {
  if (level === 5) return { n: 2, how: 'stands' };
  if (level === 4) stands = 2;
  if (!powered(r) || level === 4) {
    const n = stands ?? r.length + 1;
    return { n, how: r.length < n ? 'short' : 'stands' };
  }
  /* A saving number still counts even when it would open the word beyond the edge. */
  let fit;
  for (let n = 1; n <= MOST; n++) {
    const w = unroll(r, n), c = cut(level, w, n);
    if (c?.immune) return { n, how: w.length <= ROOM ? 'cut' : 'long' };
    if (c && counts(w, c).includes(3)) fit = n;
  }
  return { n: fit, how: 'show' };
}
export function tries(level, r, n, k) {
  /* On board one the player chooses again at every size. A previous + need not fit. */
  if (level === 1) {
    const list = [];
    for (let m = n + 1; powered(r) && unroll(r, m).length <= ROOM; m++) list.push({ n: m, ...cut(level, unroll(r, m), m) });
    return list;
  }
  if (level !== 2) return [];
  /* One circle changes hands at a time. If adding one is impossible, take one away instead. */
  function tryAt(m) {
    if (m < 1) return null;
    const w = unroll(r, m);
    if (w.length > ROOM) return null;
    const c = cut(level, w, m);
    if (!c || c.immune) return null;
    const p = counts(w, c).includes(k) ? c.p : m, v = times(w, { p, q: m }, k);
    return v.length && v.length <= ROOM && !has(level, v) ? { n: m, p, q: m } : null;
  }
  return [tryAt(n + 1) ?? tryAt(n - 1)].filter(Boolean);
}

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
  const list = runs(r), [letter, k, s] = list[0];
  return { w: written(list), long: long(r), letter, plain: !k, i, cut: 'x' + 'y'.repeat(i) + 'z', y: `${letter}^r`, out: written(list, i - 1),
    before: power(k, s), after: power(k, s, i - 1), why: level === 3 ? 'mirror' : level === 2 ? 'more' : 'equal' };
}
