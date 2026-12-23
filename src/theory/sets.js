/* Counting infinite sets, and word equations: the first two of the ten true-or-false questions of every exam.

   Against ℕ, from 0 and in the order of the slides. null for what is not a natural number or too big to be exact
     pair(n) → [i, j]     unpair(i, j) → n        ℕ × ℕ, diagonal by diagonal: (0,0) (0,1) (1,0) (0,2) (1,1) (2,0) …
     integer(n) → z       integerIndex(z) → n     ℤ: 0, 1, −1, 2, −2, 3 …
     subset(n) → [i, …]   subsetIndex(set) → n    the finite subsets of ℕ: i is in when bit i of n is 1. Fits sets up to {0 … 52}
     diagonal(rows, symbols) → { row, at }        a row like none of the given: it differs from rows[i] in place at[i], which is i.
                          Rows are strings, or arrays of booleans (does Sᵢ contain wⱼ?) or digits, and so is the new one. It takes
                          the next of `symbols`: the other one of two, or 1 … 8 for decimals as in the slides, never 0 or 9,
                          because 0.0999… = 0.1. Rows with only 0 and 1 count as binary, so give '12345678' if they are decimals.
                          A row that is null counts as empty

   Word equations. A side is text. A capital letter is an unknown word, X' (also X^R, Xᴿ and the accents X´ X` X΄ X‘) is X
   backwards, (aXY)' a whole part backwards, X^2 (also X² and X^{2}) is XX and (01)^3 is 010101, ε is nothing and every other
   character is itself. So are ^, ² and the accents ´ ` ΄ ‘ when they are in the alphabet. Values are { X: 'aba', Y: '' }. Spaces
   in a side do not count, and characters that nobody sees, as pasted text can have, count nowhere. A place of the alphabet that is
   still empty (null or '') is left out.
   A side is unclear when the exponent is not a number (X^n), when nobody can tell where it ends ((01)^31 over {0, 1}: write ^{31}
   or ^3 1), or when its powers add more than 100 symbols. Then fill and finitelyMany give null, and solve an empty list with cut: true.
   Greek letters that look Latin become Latin, as in grammar.js, unless they are in the alphabet: Χα = αΧ from a Greek keyboard is
   Xa = aX. So do the names in `values` and `given`, and solutions always have the Latin ones.
     fill(side, values, alphabet = []) → the word it becomes. An unknown without a value (null too) counts as ε.
                          null if the side is unclear or the word would pass 10⁶ letters
     solve(left, right, alphabet, max = 6, limit = 1000) → [values, …] all solutions with unknowns of at most `max` letters,
                          shortest first. A list that stopped early has cut: true: at `limit`, or sooner when the
                          work gets too much for one click (some hundreds of solutions)
     finitelyMany(left, right, alphabet, max = 6, given = '') → how many solutions there are in all, or null when that is not
                          certain. For one unknown and sides of up to 14 letters, powers written out, it is always certain, for more unknowns it
                          looks for patterns in lengths up to `max`
       { verdict: 'none', …why }
       { verdict: 'finite', solutions: [values, …], …why }      all of them, and why there is nothing longer
       { verdict: 'infinite', family: { X: ['', 'ab', 'a'] } }  the 2nd, 4th … piece repeats n times: X = (ab)ⁿa solves it for every n
                          why: 'count', symbol: 'a', left: 1, right: 0    the a's outside the unknowns, which can never even out
                          why: 'clash', from: 2, of: 'X', at: -1, letters: ['a', 'b']    in words of at least `from` letters, letter
                               `at` of X (0 the first, -1 the last) would have to be all of these. With from: 0 there is no `of`:
                               the two sides themselves begin (0) or end (-1) differently
                          why: 'tried', upTo: 12    longer words are ruled out by length or repetition, all others were tried
                          why: 'length'    only with `given`: the sides cannot be equally long for long unknowns
       `given` names unknowns that somebody else picks, as in «Έστω w. Υπάρχουν άπειρα u …»: given = 'W'. The verdict is then
       about the others and holds for every choice, or it is null. Pieces may contain them: { U: ["W'", 'a', ''] }. 'finite' has
       no solutions to show, and there may be none.
       A family of given words stands still when they are ε: then too there are infinitely many, but others
     grow(family, n, given = {}) → values, the n-th member of a family. null if n is not a natural number or a word would pass 10⁶
                          letters */
import { letters as chosen, reverse, upTo } from './words.js';

const LONGEST = 1e6, POWERS = 100;

const natural = n => Number.isSafeInteger(n) && n >= 0, exact = n => natural(n) ? n : null;

/* ---------- Against ℕ ---------- */

export function pair(n) {
  if (!natural(n)) return null;
  let d = Math.floor((Math.sqrt(8 * n + 1) - 1) / 2);
  while (d * (d + 1) / 2 > n) d--;
  while ((d + 1) * (d + 2) / 2 <= n) d++;
  const i = n - d * (d + 1) / 2;
  return [i, d - i];
}

export const unpair = (i, j) => natural(i) && natural(j) ? exact((i + j) * (i + j + 1) / 2 + i) : null;

export const integer = n => !natural(n) ? null : n % 2 ? (n + 1) / 2 : 0 - n / 2;

export const integerIndex = z => Number.isSafeInteger(z) ? exact(z > 0 ? 2 * z - 1 : 0 - 2 * z) : null;

export function subset(n) {
  if (!natural(n)) return null;
  const set = [];
  for (let i = 0; n; i++, n = Math.floor(n / 2)) if (n % 2) set.push(i);
  return set;
}

export const subsetIndex = set => exact([...new Set(set)].reduce((sum, i) => natural(i) ? sum + 2 ** i : NaN, 0));

export function diagonal(rows, symbols) {
  const all = rows.flatMap(r => [...r ?? '']).filter(c => c != null), kind = typeof all[0], text = rows.length && rows.every(r => typeof (r ?? '') === 'string');
  const use = symbols ? [...symbols] : kind === 'boolean' ? [false, true]
    : [...all.every(c => c == 0 || c == 1) ? '01' : '12345678'].map(kind === 'number' ? Number : String);
  const row = rows.map((r, i) => use[(use.indexOf(r?.[i]) + 1) % use.length]);
  return { row: text ? row.join('') : row, at: rows.map((_, i) => i) };
}

/* ---------- Reading a side ---------- */

/* Nobody can tell these from the ones below them. */
const TYPED = 'ΑΒΕΖΗΙΚΜΝΟΡΤΥΧαβοχ', MEANT = 'ABEZHIKMNOPTYXabox';
const plain = (c, alphabet) => alphabet?.includes(c) ? c : MEANT[TYPED.indexOf(c)] ?? c;

/* Zero-width spaces, soft hyphens, marks for the direction of the text and the like. */
const visible = text => String(text ?? '').replace(/[\p{Cc}\p{Cf}\p{Default_Ignorable_Code_Point}]/gu, c => /\s/.test(c) ? c : '');

const flip = t => Array.isArray(t) ? t.map(flip).reverse() : t.of ? { of: t.of, back: !t.back } : t;

/* What can follow a ^, and signs that say a power without one. */
const TURN = /\^\s*(?:[RΡ]|\{\s*[RΡ]\s*\})/y, TIMES = /\^\s*(?:\{\s*(\d+)\s*\}|\(\s*(\d+)\s*\)|(\d+))/y, RAISED = '⁰¹²³⁴⁵⁶⁷⁸⁹', VAGUE = /[\^⁺ʰ-ʸᴬ-ᵪⁱⁿ]/;

/** A side as a list of symbols and unknowns { of: 'X', back: boolean }, or null when it is unclear. `lost` are the unknowns of a
    power 0. Parentheses that do not match are ignored. A piece of a family is not `typed`: there only ' is a sign. */
function read(source, alphabet, typed = true) {
  let more = 0;
  const text = visible(source), open = [[]], lost = [], sign = c => typed && !alphabet?.includes(c);
  const match = (what, at) => { what.lastIndex = at; return what.exec(text); };
  for (let at = 0, next; at < text.length; at = next) {
    const here = open.at(-1), char = String.fromCodePoint(text.codePointAt(at)), c = plain(char, alphabet);
    let times = null, m;
    next = at + char.length;
    if ("'′’ᴿ".includes(c) || ('‘´`΄'.includes(c) && sign(c)) || (c === '^' && sign(c) && (m = match(TURN, at)))) {
      if (m) next = at + m[0].length;
      if (here.length) here.push(flip(here.pop()));
    } else if (c === '^' && sign(c) && (m = match(TIMES, at))) {
      if ([...m[3] ?? ''].some((d, i) => i && alphabet?.includes(d))) return null;
      times = Number(m[1] ?? m[2] ?? m[3]);
      next = at + m[0].length;
    } else if (RAISED.includes(c) && sign(c)) {
      for (times = 0, next = at; next < text.length && RAISED.includes(text[next]) && sign(text[next]); next++) times = 10 * times + RAISED.indexOf(text[next]);
    } else if (VAGUE.test(c) && sign(c)) return null;
    else if (c === '(') open.push([]);
    else if (c === ')') { if (open.length > 1) open.at(-2).push(open.pop()); }
    else if (c === 'ε') here.push([]);
    else if (!/[\s◦]/.test(c)) here.push(/\p{Lu}/u.test(c) ? { of: c, back: false } : c);
    if (times === null || !here.length) continue;
    const part = [here.pop()].flat(Infinity);
    if (part.length && (more += part.length * (times - 1)) > POWERS) return null;
    if (!times) lost.push(...part.flatMap(t => t.of ?? []));
    here.push(part.length ? Array(times).fill(part) : []);
  }
  return Object.assign(open.flat(Infinity), { lost });
}

/** Both sides, or null. An unknown that is only in a power 0 can be anything. It goes to the end of both, where it changes nothing. */
function sides(left, right, alphabet) {
  const l = read(left, alphabet), r = read(right, alphabet);
  if (!l || !r) return null;
  const free = [...new Set([...l.lost, ...r.lost])].filter(x => ![...l, ...r].some(t => t.of === x)).map(of => ({ of, back: false }));
  return [[...l, ...free], [...r, ...free]];
}

/** The same list with words in the place of some unknowns. */
const put = (side, values) => side.flatMap(t => Object.hasOwn(values, t.of) ? [...t.back ? reverse(values[t.of]) : values[t.of]] : [t]);

/** Values as somebody typed them: Greek names, and boxes that are still empty. */
const filled = (values, alphabet) => Object.fromEntries(Object.entries(values ?? {}).map(([x, word]) => [plain(x, alphabet), visible(word)]));

const join = (side, values) => put(side, values).filter(t => !t.of).join('');

export function fill(side, values, alphabet = []) {
  const list = read(side, alphabet), words = filled(values, alphabet);
  if (!list || list.reduce((sum, t) => sum + (t.of ? words[t.of]?.length ?? 0 : t.length), 0) > LONGEST) return null;
  return [...join(list, words)].map(c => plain(c, alphabet)).join('');
}

export function grow(family, n, given) {
  if (!natural(n)) return null;
  const known = filled(given), out = {};
  for (const [x, pieces] of Object.entries(family)) {
    /* No alphabet here to tell, so small Greek letters stay. */
    const words = pieces.map(p => join(read(p, 'αβοχ', false), known));
    if (words.reduce((sum, w, i) => sum + w.length * (i % 2 ? n : 1), 0) > LONGEST) return null;
    out[plain(x)] = words.map((w, i) => w.repeat(i % 2 ? n : 1)).join('');
  }
  return out;
}

/* ---------- Trying lengths ---------- */

/* From here on an equation is numbers. In `left` and `right`, ~s is the symbol letters[s], 2i the unknown names[i], and 2i + 1
   names[i] backwards. Unknowns are made of the first `free` letters. Each has weight[i] more places on the left than on the
   right, and the right has `gap` more symbols, so solutions are those lengths with Σ weight · length = gap. */
function equation(left, right, alphabet) {
  const seen = [...left, ...right], names = [...new Set(seen.flatMap(t => t.of ?? []))].sort(), letters = [...new Set(alphabet)], free = letters.length;
  for (const t of seen) if (!t.of && !letters.includes(t)) letters.push(t);
  const code = side => side.map(t => t.of ? 2 * names.indexOf(t.of) + t.back : ~letters.indexOf(t)), l = code(left), r = code(right);
  const often = (side, i) => side.filter(t => t >> 1 === i).length, symbols = side => side.filter(t => t < 0).length;
  return { names, letters, free, left: l, right: r, weight: names.map((_, i) => often(l, i) - often(r, i)), gap: symbols(r) - symbols(l), source: [left, right] };
}

/* Letters whose symbol is not known yet are blanks, numbered from 1. up[blank] leads to an equal blank before it or to its symbol
   ~s, and is 0 when nothing is known. */
const root = (up, c) => { for (let d; c > 0 && (d = up[c]); c = d) if (d > 0 && up[d]) d = up[c] = up[d]; return c; };

/** Makes two of them the same from now on. False when they cannot be. */
function same(up, a, b, free) {
  const p = root(up, a), q = root(up, b), high = Math.max(p, q), low = Math.min(p, q);
  if (p === q) return true;
  if (high < 0 || (low < 0 && ~low >= free)) return false;
  up[high] = low;
  return true;
}

/** What the unknowns look like when they have these lengths, or null. A letter is ~s when it is forced, and else a blank: free, but
    the same wherever the number is the same. */
function fit({ left, right, free }, size, work) {
  const ends = [];
  let blanks = 1;
  for (const n of size) { ends.push(blanks, blanks + n - 1); blanks += n; }
  if (!free && blanks > 1) return null;
  const up = Array(blanks).fill(0);
  /* p walks along the left side and q along the right one, with a and b places to go in the piece they are in. Nothing is spelled
     out, because most lengths fail in the first few places. */
  for (let i = 0, j = 0, a = 0, b = 0, p = 0, q = 0, dp = 0, dq = 0; ;) {
    for (let t; !a && i < left.length; i++) { t = left[i]; a = t < 0 ? 1 : size[t >> 1]; p = t < 0 ? t : ends[t]; dp = t < 0 ? 0 : t & 1 ? -1 : 1; }
    for (let t; !b && j < right.length; j++) { t = right[j]; b = t < 0 ? 1 : size[t >> 1]; q = t < 0 ? t : ends[t]; dq = t < 0 ? 0 : t & 1 ? -1 : 1; }
    if (!a) return size.map((n, x) => Array.from({ length: n }, (_, y) => root(up, ends[2 * x] + y)));
    for (; a && b; a--, b--, p += dp, q += dq) { work.left--; if (!same(up, p, q, free)) return null; }
  }
}

/** fit() for all lengths up to `max` that can work, the shortest first. Stops when work.left runs out. */
function* shapes(eq, max, work) {
  const { weight, gap } = eq, k = weight.length, size = Array(k).fill(0);
  function* share(i, rest, sum) {
    if (i < k) {
      for (let n = Math.max(0, rest - max * (k - 1 - i)); n <= max && n <= rest && work.left > 0; n++) { size[i] = n; yield* share(i + 1, rest - n, sum + n * weight[i]); }
      return;
    }
    work.left -= sum === gap ? 30 : 10;
    const shape = sum === gap && fit(eq, size, work);
    if (shape && work.left > 0) yield shape;
  }
  for (let total = 0; total <= k * max && work.left > 0; total++) yield* share(0, total, 0);
}

/* Nobody writes longer words, and Infinity would never run out. */
const longest = max => Math.min(Math.trunc(max) || 0, 1000);

/* What one call may cost. The unit is one place compared in fit(), and everything else is charged by how much longer it takes. */
const WORK = { solve: 30000, verdict: 16000 }, named = (names, list) => Object.fromEntries(names.map((x, i) => [x, list[i]]));

export function solve(left, right, alphabet = ['a', 'b'], max = 6, limit = 1000) {
  alphabet = chosen(alphabet);
  const both = sides(left, right, alphabet), out = [];
  if (!both) return Object.assign(out, { cut: true });
  const eq = equation(...both, alphabet), { names, letters, free } = eq, work = { left: WORK.solve };
  if (uneven(eq)) return out;
  for (const shape of shapes(eq, longest(max), work)) {
    /* An odometer over the free letters. */
    const loose = [...new Set(shape.flat())].filter(c => c > 0), is = {};
    for (const c of loose) is[c] = 0;
    for (let turn = 0; turn >= 0;) {
      if (out.length >= limit || work.left <= 0) return Object.assign(out, { cut: true });
      work.left -= 50;
      out.push(named(names, shape.map(word => { let text = ''; for (const c of word) text += letters[c < 0 ? ~c : is[c]]; return text; })));
      for (turn = loose.length - 1; turn >= 0 && ++is[loose[turn]] === free; turn--) is[loose[turn]] = 0;
    }
  }
  return work.left <= 0 ? Object.assign(out, { cut: true }) : out;
}

/* ---------- How many there are ---------- */

const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);

/** Is need = Σ weight · n for some natural numbers n? */
function reachable(weight, need) {
  const w = weight.filter(x => x), size = Math.abs(need), sum = [true];
  if (w.some(x => x > 0) && w.some(x => x < 0)) return need % w.reduce(gcd) === 0;
  if (w[0] * need > 0) for (let n = 1; n <= size; n++) sum[n] = w.some(x => sum[n - Math.abs(x)]);
  return !!sum[size];
}

/** A symbol that cannot be equally often on both sides. */
function uneven({ letters, free, left, right, weight }) {
  const often = (side, s) => side.filter(t => t === ~s).length;
  for (const [s, symbol] of letters.entries()) {
    const l = often(left, s), r = often(right, s);
    if (!reachable(s < free ? weight : [], r - l)) return { why: 'count', symbol, left: l, right: r };
  }
  return null;
}

/** If every unknown had at least `from` letters: one of them, seen from the two ends, that would have to be two different ones. */
function clash({ names, letters, free, left, right }, from) {
  /* Blank 1 + 2·from·i + j is letter j of unknown i. The second half are letters from the end. */
  const up = Array(1 + 2 * from * names.length).fill(0), a = [], b = [], mirror = side => side.map(t => t < 0 ? t : t ^ 1).reverse();
  const start = side => {
    const at = side.findIndex(t => t >= 0), t = side[at];
    return at < 0 ? side : [...side.slice(0, at), ...Array.from({ length: from }, (_, j) => 1 + from * t + j)];
  };
  let half = 0;
  for (const [l, r] of [[left, right], [mirror(left), mirror(right)]]) {
    let same = 0;
    while (same < l.length && l[same] === r[same]) same++;
    const x = start(l.slice(same)), y = start(r.slice(same)), n = Math.min(x.length, y.length);
    half = a.length;
    a.push(...x.slice(0, n)); b.push(...y.slice(0, n));
  }
  const t = a.findIndex((c, i) => !same(up, c, b[i], free));
  if (t < 0) return null;
  const [blank, other] = a[t] < 0 ? [b[t], a[t]] : [a[t], b[t]], j = (blank - 1) % (2 * from), of = names[Math.floor((blank - 1) / (2 * from))];
  const seen = [blank, other].map(c => root(up, c)).filter(c => c < 0).map(c => letters[~c]);
  return blank < 0 ? { why: 'clash', from, at: t < half ? 0 : -1, letters: seen } : { why: 'clash', from, of, at: j < from ? j : from - 1 - j, letters: seen };
}

const impossible = eq => { const why = uneven(eq) ?? clash(eq, 0); return why && { verdict: 'none', ...why }; };

/** [p, q, r] with short = pr and long = pqr, p as short as it can be. [short] when they are the same word, else null. */
function between(short, long, whole) {
  const more = long.length - short.length;
  let i = short.length;
  if (more <= 0) return short === long && whole(short) ? [short] : null;
  while (i > 0 && short[i - 1] === long[i - 1 + more]) i--;
  for (; i <= short.length && long.startsWith(short.slice(0, i)); i++) {
    const cut = [short.slice(0, i), long.slice(i, i + more), short.slice(i)];
    if (cut.every(whole)) return cut;
  }
  return null;
}

/** Do these pieces solve the equation for every n? Read as numbers in a base above the number of letters, the two sides are sums
    of exponentials of n: at most one for each repeated piece on either side, and two more. Such a sum has fewer zeros than terms
    unless it is zero everywhere, so it is enough to try that many values of n. */
function always({ letters, left, right }, family) {
  const repeats = [...left, ...right].reduce((sum, t) => sum + (t < 0 ? 0 : family[t >> 1].length >> 1), 0);
  for (let n = 0; n < repeats + 2; n++) {
    const word = family.map(pieces => pieces.map((p, i) => i % 2 ? p.repeat(n) : p).join(''));
    const write = side => side.map(t => t < 0 ? letters[~t] : t & 1 ? reverse(word[t >> 1]) : word[t >> 1]).join('');
    if (write(left) !== write(right)) return false;
  }
  return true;
}

/** The pieces of a family that begins with this shape, or null. Shapes with nothing free are kept in `before`, as words. */
function growing(eq, shape, before, work, whole = () => true) {
  const { letters } = eq, loose = shape.flat().find(c => c > 0);
  if (loose) {
    /* The two sides have a free letter in the same places, so they stay equal when aⁿ takes its place. Other free letters go. */
    const family = shape.map(word => word.reduce((out, c) => {
      if (c < 0) out[out.length - 1] += letters[~c];
      else if (c === loose) { if (out.length > 1 && !out.at(-1)) out[out.length - 2] += letters[0]; else out.push(letters[0], ''); }
      return out;
    }, ['']));
    return family.flat().every(whole) ? family : null;
  }
  const long = shape.map(word => word.map(c => letters[~c]).join(''));
  for (const short of before) {
    const family = [];
    for (let i = 0, cut; i < long.length && (cut = between(short[i], long[i], whole)); i++) family.push(cut);
    if (family.length === long.length && always(eq, family)) return family;
    if ((work.left -= 5) <= 0) return null;
  }
  before.push(long);
  return null;
}

function decide(eq, max, work) {
  const never = impossible(eq);
  if (never) return never;
  if ((work.left -= 300) <= 0) return null;
  const { names, weight, gap, source } = eq, alphabet = eq.letters.slice(0, eq.free);
  let sure = weight.every(w => w > 0) || weight.every(w => w < 0), reach = sure ? Math.floor(Math.abs(gap) / Math.min(...weight.map(Math.abs))) : max, hit = null, found = [];
  if (!sure) for (let from = 1; from <= 4 && !hit; from++) hit = clash(eq, from);
  if (!sure && names.length === 1) {
    /* X is equally often on both sides, with c symbols around it. For long X its i-th places left and right lie at most c apart, so
       X agrees with itself moved by at most c, or turned around, and away from its ends it repeats with a period g ≤ 2c, or is
       free. From length 6c on one period can be cut out of its middle or doubled there, so length n works when n + g does.
       The lengths 6c … 8c therefore decide whether there is no end, and if there is none, a family turns up before 10c. */
    const c = Math.max(1, eq.left.filter(t => t < 0).length);
    sure = true;
    if (!hit) for (let n = 6 * c; n <= 8 * c && sure && work.left > 0; n++) sure = !fit(eq, [n], work);
    reach = hit ? hit.from - 1 : sure ? 6 * c : 10 * c;
  }
  for (const shape of shapes(eq, reach, work)) {
    const family = growing(eq, shape, found, work);
    if (family) return { verdict: 'infinite', family: named(names, family) };
  }
  if (!sure) {
    if (!hit) return null;
    /* Some unknown has fewer than hit.from letters. Every such word goes in its place, and there is one unknown less. */
    let top = 0, open = false;
    for (const x of names) for (const word of upTo(alphabet, hit.from - 1)) {
      if (work.left <= 0) return null;
      const part = decide(equation(...source.map(side => put(side, { [x]: word })), alphabet), max, work);
      if (part?.verdict === 'infinite') { const family = { ...part.family, [x]: [word] }; return { verdict: 'infinite', family: named(names, names.map(y => family[y])) }; }
      open ||= !part;
      for (const s of part?.solutions ?? []) top = Math.max(top, word.length, ...Object.values(s).map(w => w.length));
    }
    if (open) return null;
    found = [];
    for (const shape of shapes(eq, top, work)) growing(eq, shape, found, work);
  }
  if (work.left <= 0) return null;
  const why = hit ?? { why: 'tried', upTo: reach };
  return found.length ? { verdict: 'finite', solutions: found.map(words => named(names, words)), ...why } : { verdict: 'none', ...why };
}

/** decide() when the unknowns in `given` are somebody else's choice. */
function whatever(left, right, alphabet, max, given, work) {
  const eq = equation(left, right, alphabet), known = eq.names.filter(x => given.includes(x));
  if (!known.length) return decide(eq, max, work);
  const never = impossible(eq), own = eq.weight.filter((_, i) => !known.includes(eq.names[i]));
  if (never) return never;
  if (own.every(w => w > 0) || own.every(w => w < 0)) return { verdict: 'finite', why: 'length' };
  /* A given word is spelled with two new letters of its own. Then W and W' are neither equal nor to be taken apart, and what is
     true of them is true of any word in their place. */
  const marks = known.map((_, i) => String.fromCharCode(0xe000 + 2 * i, 0xe001 + 2 * i)), before = [];
  const say = piece => piece.replace(/[\ue000-\uf8ff]{2}/g, m => known[marks.indexOf(m)] ?? (marks.includes(reverse(m)) ? known[marks.indexOf(reverse(m))] + "'" : m));
  const whole = piece => !/[\ue000-\uf8ff]/.test(say(piece)), spell = side => put(side, named(known, marks));
  const spelled = equation(spell(left), spell(right), [...alphabet, ...marks.join('')]);
  for (const shape of shapes(spelled, Math.max(6, max), work)) {
    const family = growing(spelled, shape, before, work, whole)?.map(pieces => pieces.map(say));
    if (!family) continue;
    /* When only given words repeat, nothing grows if they are all ε. */
    const repeated = family.flatMap(pieces => pieces.filter((_, i) => i % 2)).join(''), empty = Object.fromEntries(known.filter(x => repeated.includes(x)).map(x => [x, '']));
    if (/^[\p{Lu}']*$/u.test(repeated) && whatever(put(left, empty), put(right, empty), alphabet, max, given, work)?.verdict !== 'infinite') return null;
    return { verdict: 'infinite', family: named(spelled.names, family) };
  }
  return null;
}

export function finitelyMany(left, right, alphabet = ['a', 'b'], max = 6, given = '') {
  alphabet = chosen(alphabet);
  const both = sides(left, right, alphabet), others = [...given ?? ''].map(c => plain(c, alphabet));
  return both && whatever(...both, alphabet, longest(max), others, { left: WORK.verdict });
}
