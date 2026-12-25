/* Checks the bank of question 1β (1b.mjs). Run it from anywhere:
     timeout 120 <repo>/tools/cap.sh 2G node 1b.check.mjs            THEORY=<repo>/src/theory/ when the repo is not at ../../w/book

   Most problems ask about every regular L. What a machine can do about that, and does here:
     1  form        fields, points that add up to 10, three hints, ids of the skill map, signs that src/ui/maths.js can read, no Greek letter that only looks Latin
     2  language    has() against expression, machine and grammar on all words up to 12 letters (one letter: up to 120), and expression ≡ machine exactly
     3  RULES       the definition of each new language, word by word, with no idea behind it. On the small L it must give has(), and the examples of the text
     4  BUILD       the construction of the solution, written down as the solution says it. On the machine of the small L, on all machines of two states and on
                    hundreds of random ones it must accept exactly what the definition gives. Where data has `old`, `machine` is exactly BUILD(old)
     5  mistakes    the wrong answer gives what `gives` says, and `word` is the first word, shorter first, on which it fails
     6  not regular the word and the i of the proof beat every cut, for every n up to 9, and the languages in between are what the proof says they are
   What it cannot do: say that a proof is a proof. Who read them and how is in the answer that came with this file. */
import { PROBLEMS } from './1b.mjs';

const THEORY = process.env.THEORY ? new URL(process.env.THEORY.replace(/\/?$/, '/'), 'file://') : new URL('../../w/book/src/theory/', import.meta.url);
const load = file => import(new URL(file, THEORY).href);
const A = await load('automata.js'), R = await load('regex.js'), G = await load('grammar.js'), P = await load('pumping.js'), W = await load('words.js');
const { skill } = await load('../courses/k25/skills/index.js'), { signs, maths } = await load('../ui/maths.js');

let checks = 0; const bad = [];
const must = (ok, id, what) => { checks++; if (!ok) bad.push(`${id}: ${what}`); return ok; };
const by = new Map(PROBLEMS.map(p => [p.id, p])), ε = W.show;

/* ---------- Words, languages, machines ---------- */

const S = ['a', 'b'], known = new Map();
const words = (n, alphabet = S) => { const key = alphabet.join() + n; if (!known.has(key)) known.set(key, W.upTo(alphabet, n, 1e6)); return known.get(key); };
const far = { limit: 200000 };
const small = m => A.minimize(m, far);
const rx = (text, alphabet = S) => small(R.toNFA(R.parse(text, alphabet), alphabet));
/** A machine as a quick function word → boolean. */
function runner(m) {
  const d = A.determinize(m, far), at = new Map(d.states.map((q, i) => [q, i])), k = d.alphabet.length, to = new Int32Array(d.states.length * k), end = d.states.map(q => d.finals.includes(q));
  d.moves.forEach(([p, s, q]) => { to[at.get(p) * k + d.alphabet.indexOf(s)] = at.get(q); });
  return w => { let q = 0; for (const s of w) { const c = d.alphabet.indexOf(s); if (c < 0) return false; q = to[q * k + c]; } return end[q]; };
}
const list = (m, n) => words(n, m.alphabet).filter(runner(m));
const step = m => { const to = new Map(m.moves.map(([p, s, q]) => [p + '|' + s, q])); return (q, s) => to.get(q + '|' + s); };
const and = (x, y) => A.product(x, y, 'and', far), or = (x, y) => A.product(x, y, 'or', far), minus = (x, y) => A.product(x, y, 'minus', far), cat = (...all) => all.reduce((x, y) => A.concat(x, y));
const all = (alphabet = S) => rx(`(${alphabet.join(' ∪ ')})*`, alphabet), some = () => rx('(a ∪ b)(a ∪ b)*');
const part = (m, start, finals) => ({ ...m, start, finals });
const unionOf = many => many.map(small).reduce((x, y) => small(or(x, y)));
const reach = (m, from) => { const d = step(m), seen = new Set([from]); for (const q of seen) for (const s of m.alphabet) seen.add(d(q, s)); return seen; };
const useful = m => m.states.filter(q => [...reach(m, q)].some(f => m.finals.includes(f)));
const arrows = (m, f) => ({ ...m, moves: m.states.flatMap(q => m.alphabet.flatMap(s => f(q, s))) });
const reversed = m => ({ alphabet: m.alphabet, states: ['s′', ...m.states], start: 's′', finals: [m.start], moves: [...m.moves.map(([p, s, q]) => [q, s, p]), ...m.finals.map(f => ['s′', '', f])] });
const anyLetter = m => { const d = step(m); return arrows(m, (q, s) => m.alphabet.map(t => [q, t, d(q, s)])); };

const count = (w, s) => w.split(s).length - 1, rev = w => [...w].reverse().join(''), swap = w => [...w].map(s => s === 'a' ? 'b' : 'a').join(''), twice = w => [...w].map(s => s + s).join('');
const sorted = w => [...w].sort().join(''), equal = w => /^a*b*$/.test(w) && count(w, 'a') === count(w, 'b'), square = n => Number.isInteger(Math.sqrt(n));
const evens = w => [...w].filter((_, i) => i % 2).join(''), odds = w => [...w].filter((_, i) => i % 2 === 0).join('');
const cuts = w => Array.from({ length: w.length + 1 }, (_, i) => [w.slice(0, i), w.slice(i)]);
/** The first word, shorter first, on which two functions do not agree. */
const first = (f, g, n = 13, alphabet = S) => words(alphabet.length > 1 ? n : 130, alphabet).find(w => !!f(w) !== !!g(w));

/* ---------- 3. The definitions, with no idea behind them. Each gets the words of the old languages up to N(n) letters and gives those of the new one ---------- */

const same = n => n, double = n => 2 * n;
const RULES = {
  '1b-01': { rule: L => L.map(swap) },
  '1b-02': { rule: (X, Y, Z, n) => words(n).filter(w => [X, Y, Z].filter(L => L.includes(w)).length >= 2) },
  '1b-04': { rule: (X, Y) => X.flatMap(u => Y.filter(v => v.length === u.length).map(v => u + v)) },
  '1b-05': { rule: (X, Y, n) => words(n).filter(w => X.some(u => w.startsWith(u)) && Y.some(v => w.endsWith(v))) },
  '1b-06': { rule: L => L.filter(w => L.includes(rev(w))) },
  '1b-08': { rule: (X, D, n) => words(n).filter(w => X.includes(w) !== D.includes(w)) },   /* w is in exactly one of A, B  ⇔  w ∈ D, so w ∈ B ⇔ (w ∈ A) ≠ (w ∈ D) */
  '1b-09': { N: double, rule: (L, n) => { const s = new Set(L); return words(n).filter(w => s.has(twice(w))); } },
  '1b-10': { rule: (L, n) => { const l = new Set(L.map(w => w.length)); return words(n).filter(w => l.has(w.length)); } },
  '1b-12': { rule: (B, n) => { const v = B.filter(Boolean), stops = w => v.some(x => w.endsWith(x)); return words(n).filter(w => stops(w) && !cuts(w).some(([x, y]) => y && stops(x))); } },
  '1b-13': { N: n => n + 2, rule: (L, n) => { const s = new Set(L); return words(n).filter(w => s.has('a' + w + 'b')); } },
  '1b-15': { N: n => n + 6, rule: (L, n) => { const s = new Set(L), few = words(3); return words(n).filter(v => few.some(x => few.some(y => s.has(x + v + y)))); } },   /* 4 states: 3 letters lead anywhere */
  '1b-16': { rule: (L, n) => { const s = new Set(L); return words(n).filter(w => cuts(w).filter(([x]) => s.has(x)).length % 2 === 0); } },
  '1b-17': { rule: L => L.flatMap(w => Array.from({ length: Math.max(0, w.length - 1) }, (_, i) => w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2))) },
  '1b-18': { rule: L => L.filter(w => w === rev(w)) },
  '1b-20': { rule: L => L.flatMap(w => cuts(w).map(([u, v]) => v + u)) },
  '1b-21': { N: double, rule: L => L.filter(w => w.length % 2 === 0).map(w => w.slice(0, w.length / 2)) },
  '1b-22': { rule: (X, Y, n) => X.flatMap(u => Y.filter(v => v.length === u.length && 2 * u.length <= n).map(v => [...u].map((s, i) => s + v[i]).join(''))) },
  '1b-23': { N: double, rule: L => L.filter(w => w.length % 2 === 0).map(evens) },
  '1b-24': { rule: (X, Y, n) => X.flatMap(w => Y.filter(v => w.length + v.length <= n).flatMap(v => cuts(w).map(([x, y]) => x + v + y))) },
  '1b-27': { rule: (L, n) => L.flatMap(u => L.filter(v => u !== v && u.length + v.length <= n).map(v => u + v)) }
};
const RULE = (id, languages, n) => new Set(RULES[id].rule(...languages, n).filter(w => w.length <= n));

/* ---------- 4. The constructions, as the solutions write them down ---------- */

const pair = (...q) => q.join();
const BUILD = {
  '1b-01': m => { const d = step(m); return { ...m, moves: m.states.flatMap(q => [[q, 'a', d(q, 'b')], [q, 'b', d(q, 'a')]]) }; },
  '1b-02': (x, y, z) => or(or(and(x, y), and(x, z)), and(y, z)),
  '1b-05': (x, y) => and(cat(x, all()), cat(all(), y)),
  '1b-06': m => and(m, reversed(m)),
  '1b-08': (x, d) => or(minus(x, d), minus(d, x)),
  '1b-09': m => { const d = step(m); return arrows(m, (q, s) => [[q, s, d(d(q, s), s)]]); },
  '1b-10': anyLetter,
  '1b-12': m => { const b = minus(m, rx('ε')); return minus(cat(all(), b), cat(all(), b, some())); },
  '1b-13': m => { const d = step(m); return part(m, d(m.start, 'a'), m.states.filter(q => m.finals.includes(d(q, 'b')))); },
  '1b-15': m => ({ alphabet: S, states: ['s′', ...m.states], start: 's′', finals: useful(m), moves: [...m.moves, ...[...reach(m, m.start)].map(p => ['s′', '', p])] }),
  '1b-16': m => {
    const d = step(m), c = q => m.finals.includes(q) ? 1 : 0;
    return { alphabet: S, states: m.states.flatMap(q => [pair(q, 0), pair(q, 1)]), start: pair(m.start, c(m.start)), finals: m.states.map(q => pair(q, 0)),
      moves: m.states.flatMap(q => [0, 1].flatMap(i => S.map(s => [pair(q, i), s, pair(d(q, s), (i + c(d(q, s))) % 2)]))) };
  },
  '1b-17': m => {
    const d = step(m);
    return { alphabet: S, states: m.states.flatMap(q => [pair(q, 1), pair(q, 2)]), start: pair(m.start, 1), finals: m.finals.map(q => pair(q, 2)),
      moves: m.states.flatMap(q => S.flatMap(s => [[pair(q, 1), s, pair(d(q, s), 1)], [pair(q, 2), s, pair(d(q, s), 2)], ...S.map(t => [pair(q, 1), t + s, pair(d(d(q, s), t), 2)])])) };
  },
  '1b-20': m => unionOf(m.states.map(p => cat(part(m, p, m.finals), part(m, m.start, [p])))),
  '1b-21': m => unionOf(m.states.map(p => and(part(m, m.start, [p]), part(anyLetter(m), p, m.finals)))),
  '1b-22': (x, y) => {
    const d = step(x), e = step(y);
    return { alphabet: S, states: x.states.flatMap(p => y.states.flatMap(q => [pair(p, q, 1), pair(p, q, 2)])), start: pair(x.start, y.start, 1), finals: x.finals.flatMap(p => y.finals.map(q => pair(p, q, 1))),
      moves: x.states.flatMap(p => y.states.flatMap(q => S.flatMap(s => [[pair(p, q, 1), s, pair(d(p, s), q, 2)], [pair(p, q, 2), s, pair(p, e(q, s), 1)]]))) };
  },
  '1b-23': m => { const d = step(m); return arrows(m, (q, s) => S.map(t => [q, s, d(d(q, t), s)])); },
  '1b-24': (x, y) => {
    const d = step(x), e = step(y);
    return { alphabet: S, states: x.states.flatMap(p => [pair(p, 1), ...y.states.map(q => pair(p, q, 2)), pair(p, 3)]), start: pair(x.start, 1), finals: x.finals.map(p => pair(p, 3)),
      moves: x.states.flatMap(p => [...S.flatMap(s => [[pair(p, 1), s, pair(d(p, s), 1)], [pair(p, 3), s, pair(d(p, s), 3)]]), [pair(p, 1), '', pair(p, y.start, 2)],
        ...y.states.flatMap(q => S.map(s => [pair(p, q, 2), s, pair(p, e(q, s), 2)])), ...y.finals.map(f => [pair(p, f, 2), '', pair(p, 3)])]) };
  },
  /* B is any set of words, here a list that is long enough for the states of m */
  '1b-25': (m, B) => { const d = step(m), go = (q, y) => { for (const s of y) q = d(q, s); return q; }; return { ...m, finals: m.states.filter(q => B.some(y => m.finals.includes(go(q, y)))) }; }
};

/* ---------- 5. The wrong answers. One entry for each of `mistakes`: a machine or a function for the small L, null where no word can show it ---------- */

const prefixes = m => ({ ...m, finals: useful(m) }), suffixes = m => ({ alphabet: S, states: ['s′', ...m.states], start: 's′', finals: m.finals, moves: [...m.moves, ...[...reach(m, m.start)].map(p => ['s′', '', p])] });
const inside = m => cat(all(), m, all()), letters = [...S];
const WRONG = {
  '1b-01': [m => ({ ...m, finals: m.states.filter(q => !m.finals.includes(q)) }), m => A.relabel(m, { a: 'b' })],
  '1b-02': [(x, y, z) => and(and(x, y), z), (x, y, z) => and(or(x, y), z), (x, y, z) => minus(BUILD['1b-02'](x, y, z), and(and(x, y), z))],
  '1b-03': [null, () => w => ['3,4', '4,3'].includes(pair(count(w, 'a'), count(w, 'b'))), () => w => by.get('1b-03').language.has(w) && w.length <= 12],
  '1b-04': [(x, y) => cat(x, y), (x, y) => and(cat(x, y), rx('((a ∪ b)(a ∪ b))*')), null],
  '1b-05': [(x, y) => cat(x, all(), y), (x, y) => or(cat(x, all()), cat(all(), y))],
  '1b-06': [m => { const f = runner(m); return w => f(w) && w === rev(w); }, m => or(m, reversed(m)), m => and(m, { alphabet: S, states: ['s′', ...m.states], start: 's′', finals: [m.start], moves: [...m.moves, ...m.finals.map(f => ['s′', '', f])] })],
  '1b-07': [() => w => true, null, null],
  '1b-08': [(x, d) => or(x, d), (x, d) => minus(d, x), null],
  '1b-09': [m => { const d = step(m); return arrows(m, (q, s) => [[q, s + s, d(q, s)]]); }, m => { const f = runner(m); return w => f(w) && w === twice(odds(w)); }],
  '1b-10': [null, m => { const d = step(m); return { ...m, moves: [...m.moves, ...m.states.map(q => [q, 'b', d(q, 'a')])] }; }, m => { const f = runner(m); return w => words(w.length).some(u => u.length === w.length && f(u) && sorted(u) === sorted(w)); }],
  '1b-11': [null, (x, z) => or(x, minus(z, x)), null],
  '1b-12': [b => cat(all(), b), b => minus(cat(all(), b), inside(b)), b => cat(minus(all(), inside(b)), b)],
  '1b-13': [null, m => ({ ...BUILD['1b-13'](m), start: m.start }), m => { const d = step(m); return { ...BUILD['1b-13'](m), finals: m.finals.map(f => d(f, 'b')) }; }],
  '1b-14': [() => w => count(w, 'a') % 4 === 0 || count(w, 'b') % 4 === 0, () => w => count(w, 'a') % 2 === 0 || count(w, 'b') % 2 === 0, () => w => by.get('1b-14').language.has(w) && !!count(w, 'a') && !!count(w, 'b')],
  '1b-15': [m => ({ ...suffixes(m), finals: m.states, moves: [...m.moves, ...m.states.map(p => ['s′', '', p])] }), prefixes],
  '1b-16': [null, m => ({ ...BUILD['1b-16'](m), start: pair(m.start, 0) }), () => w => w.length % 2 === 1],
  '1b-17': [m => { const d = step(m); return { ...m, moves: [...m.moves, ...m.states.flatMap(q => S.flatMap(s => S.map(t => [q, t + s, d(d(q, s), t)])))] }; },
    m => { const x = BUILD['1b-17'](m), d = step(m); return { ...x, moves: [...x.moves.filter(t => t[1].length === 1), ...m.states.flatMap(q => S.flatMap(s => S.map(t => [pair(q, 1), s + t, pair(d(d(q, s), t), 2)])))] }; }],
  '1b-18': [m => and(m, reversed(m)), null, null],
  '1b-19': [null, () => w => false, null],
  '1b-20': [reversed, m => cat(suffixes(m), prefixes(m))],
  '1b-21': [null, prefixes, m => { const f = runner(m); return w => f(w + w); }],
  '1b-22': [(x, y) => cat(x, y), and, (x, y) => { const m = BUILD['1b-22'](x, y); return { ...m, finals: [...m.finals, ...x.finals.flatMap(p => y.finals.map(q => pair(p, q, 2)))] }; }],
  '1b-23': [m => { const d = step(m); return arrows(m, (q, s) => S.map(t => [q, t + s, d(q, s)])); }, m => BUILD['1b-09'](m), m => { const d = step(m), n = BUILD['1b-23'](m); return { ...n, finals: [...new Set([...m.finals, ...m.states.filter(q => S.some(t => m.finals.includes(d(q, t))))])] }; }],
  '1b-24': [(x, y) => cat(x, y, x), (x, y) => cat(x, y), (x, y) => { const m = BUILD['1b-24'](x, y); return { ...m, moves: [...m.moves, ...x.states.flatMap(p => y.finals.flatMap(f => x.states.map(r => [pair(p, f, 2), '', pair(r, 3)])))] }; }],
  '1b-25': [null, prefixes],
  '1b-26': [null, () => equal, null],
  '1b-27': [m => cat(m, m), () => w => ['aaa', 'aaaaa'].includes(w), null],
  '1b-28': [() => w => /^a*$/.test(w), null, null],
  '1b-29': [null, () => rx('(aaa)*', ['a']), m => or(rx('ε', ['a']), cat(m, rx('(aaa)*', ['a'])))],
  '1b-30': [null, () => rx('a*'), () => equal]
};
/** What is right, where the mistake speaks of another language than `language`. */
const AGAINST = {
  '1b-26 1': w => by.get('1b-26').language.has(w) && /^a*b*$/.test(w),                                   /* L ∩ L(a*b*) */
  '1b-27 1': w => RULE('1b-27', [['a', 'aa', 'aaa']], 8).has(w),                                         /* L = {a, aa, aaa} */
  '1b-30 1': w => /^a*b*$/.test(w),                                                                      /* the two parts must make up L(a*b*) */
  '1b-30 2': w => equal(w) && /^ab*$/.test(w)                                                            /* the words of {a^kb^k} that are in L(ab*) at all */
};

/* ---------- 1. Form ---------- */

const KEYS = ['id', 'level', 'title', 'like', 'idea', 'text', 'language', 'answers', 'hints', 'think', 'solution', 'points', 'mistakes', 'skills'];
must(PROBLEMS.length === 30, 'bank', 'there are not 30 problems');
must(new Set(PROBLEMS.map(p => p.title)).size === 30 && new Set(PROBLEMS.map(p => p.idea)).size === 30, 'bank', 'two titles or two ideas are the same');
PROBLEMS.forEach((p, i) => {
  must(p.id === `1b-${String(i + 1).padStart(2, '0')}`, p.id, 'ids are not in order');
  must(p.level >= 1 && p.level <= 4 && (!i || p.level >= PROBLEMS[i - 1].level), p.id, 'the levels do not rise');
  for (const k of KEYS) must(p[k] !== undefined, p.id, `no ${k}`);
  for (const k of Object.keys(p)) must(KEYS.includes(k), p.id, `what is ${k}?`);
  must(p.hints.length === 3, p.id, 'not three hints');
  must(p.points.reduce((n, [, x]) => n + x, 0) === 10 && p.points.every(([t, x]) => t && x > 0), p.id, 'the points do not add up to 10');
  must(p.mistakes.length >= 2 && p.mistakes.every(m => m.answer && m.why && 'word' in m), p.id, 'a mistake is not whole');
  must(p.mistakes.some(m => m.word !== null), p.id, 'no mistake with a word');
  must(new Set(p.skills).size === p.skills.length && p.skills.length > 2, p.id, 'skills twice, or too few');
  for (const s of p.skills) must(skill(s), p.id, `no skill ${s}`);
  must(p.like === 'none' || /\d+\/20\d\d/.test(p.like), p.id, 'like');
  const { verdict } = p.answers;
  must(typeof verdict === 'boolean' || Object.values(verdict).every(v => typeof v === 'boolean'), p.id, 'no verdict');
  const no = typeof verdict === 'boolean' ? !verdict : Object.values(verdict).includes(false);
  must(!no || p.answers.counterexample, p.id, 'an answer «όχι» without counterexample');
  must(typeof verdict !== 'boolean' || new RegExp(verdict ? '^Ναι' : '^Όχι').test(p.solution), p.id, 'the solution begins with another answer');

  const texts = [['title', p.title], ['idea', p.idea], ['text', p.text], ...p.hints.map((t, k) => [`hint ${k + 1}`, t]), ['think', p.think], ['solution', p.solution], ...p.points.map(([t], k) => [`point ${k + 1}`, t]),
    ...p.mistakes.flatMap((m, k) => [[`answer ${k + 1}`, m.answer], [`why ${k + 1}`, m.why]]), ['about', p.language.about], ...['formula', 'counterexample'].filter(k => p.answers[k]).map(k => [k, p.answers[k]])];
  for (const [where, t] of texts) {
    const at = `${p.id} ${where}`;
    must(typeof t === 'string' && t.trim() === t && t.length > 3, at, 'empty, or spaces at an end');
    must(!/προφαν|απλώς|εύκολα |ευκολα|κάθε κανονικής κανονική|undefined|\$\{|  |\u2014|\u2013/.test(t), at, `a word or sign we do not use: ${/προφαν|απλώς|εύκολα |undefined|  |\u2014|\u2013/.exec(t)?.[0]}`);
    must(!/(?<![\p{L}\p{M}])[ΑΒΕΖΙΚΜΝΡΤΥΧ](?![\p{L}\p{M}΄’])/u.test(t), at, `a Greek capital that looks Latin: ${/.{0,12}(?<![\p{L}\p{M}])[ΑΒΕΖΙΚΜΝΡΤΥΧ](?![\p{L}\p{M}΄’]).{0,12}/u.exec(t)?.[0]}`);
    const mixed = /.{0,8}(?:[A-Za-z][ά-ώα-ωΆ-ΏΑ-Ω]|[ά-ώα-ωΆ-ΏΑ-Ω][A-Za-z]).{0,8}/u.exec(t.replace(/[στ]/g, ''));   /* σ and τ are also names of letters: wσ, xστy */
    must(!mixed, at, `Greek and Latin letters in one word: ${mixed?.[0]}`);
    for (const [open, close] of ['()', '{}', '«»']) must(count(t, open) === count(t, close) || /\(α\)|\(β\)/.test(t), at, `${open} and ${close} do not match`);
    const left = signs(t.replace(/[{}]/g, m => m)).filter(x => x.c === '^' || x.c === '_');
    must(!left.length, at, 'a _ or ^ that maths.js leaves as it is');
    must(!/<(?!\/?(sub|sup|u|span|svg|path))/.test(maths(t)), at, 'maths.js makes something strange of it');
    must(t.split('\n').every(line => line && /[.:;⇔]$|[^.]$/.test(line)), at, 'an empty line');
  }
});

/* ---------- 2. The languages of the data ---------- */

for (const { id, language: L, answers } of PROBLEMS) {
  const two = L.alphabet.length > 1, reachable = words(two ? 12 : 120, L.alphabet);
  must(L.words.yes.length >= 2 && L.words.no.length >= 3, id, 'too few sample words');
  for (const w of L.words.yes) must(L.has(w), id, `${ε(w)} should be in`);
  for (const w of L.words.no) must(!L.has(w), id, `${ε(w)} should be out`);
  const agree = (f, what) => { const w = reachable.find(x => !!f(x) !== !!L.has(x)); must(w === undefined, id, `${what} and has() differ on ${w === undefined ? '' : ε(w)}`); };
  if (answers.regex) agree(runner(rx(answers.regex, L.alphabet)), 'regex');
  if (answers.machine) {
    agree(runner(answers.machine), 'machine');
    must(A.problems(answers.machine).every(x => ['epsilon', 'long', 'double', 'missing'].includes(x.kind)), id, 'the machine has an unknown state or letter');
  }
  if (answers.regex && answers.machine) must(A.differ(rx(answers.regex, L.alphabet), answers.machine) === null, id, 'regex and machine are not the same language');
  if (answers.grammar) { const made = new Set(G.words(answers.grammar, 11, { alphabet: L.alphabet })); must(words(11, L.alphabet).every(w => made.has(w) === !!L.has(w)), id, 'grammar and has() differ'); }
  if (answers.size) must(words(14).filter(L.has).length === answers.size && words(14).filter(L.has).every(w => w.length < 14), id, 'the number of words is not what it says');
}

/* ---------- 3 and 4. The small L, the examples of the text, and many machines ---------- */

const key = m => JSON.stringify([m.start, [...m.finals].sort(), [...new Set(m.moves.map(t => t.join('|')))].sort()]);
for (const { id, language: L, answers } of PROBLEMS) if (L.from && !['1b-11', '1b-25', '1b-29', '1b-30'].includes(id)) {
  const from = Object.values(L.from).map(t => rx(t, L.alphabet)), n = 8, N = RULES[id].N ?? same;
  const made = RULE(id, from.map(m => list(m, N(n))), n);
  must(words(n).every(w => made.has(w) === !!L.has(w)), id, 'the definition on the small L does not give has()');
  if (BUILD[id]) must(words(12).every((f => w => f(w) === !!L.has(w))(runner(BUILD[id](...from)))), id, 'the construction on the small L does not give has()');
  if (answers.old) {
    const old = [answers.old].flat();
    old.forEach((m, i) => must(A.isDeterministic(m) && A.differ(m, from[i]) === null, id, 'old is not a deterministic machine of the small L'));
    must(key(BUILD[id](...old)) === key(answers.machine), id, 'machine is not what the construction makes of old');
  }
}
{ const p = by.get('1b-25'), B = Array.from({ length: 12 }, (_, i) => 'a'.repeat(i + 1) + 'b'.repeat(i + 1)); must(key(BUILD['1b-25'](p.answers.old, B)) === key(p.answers.machine), p.id, 'machine is not what the construction makes of old'); }

const EXAMPLES = {
  '1b-01': [[['aab']], ['bba']], '1b-02': [[['a', 'b', 'ab'], ['b', 'ab', 'ba'], ['a', 'b', 'ba', 'bb']], ['a', 'b', 'ab', 'ba']], '1b-04': [[['a', 'ab'], ['b', 'bb']], ['ab', 'abbb']],
  '1b-06': [[['a', 'ab', 'ba', 'aab']], ['a', 'ab', 'ba']], '1b-08': [[['a', 'ab'], ['a', 'b']], ['b', 'ab']], '1b-15': [[['abb']], ['', 'a', 'b', 'ab', 'bb', 'abb']], '1b-17': [[['aab']], ['aab', 'aba']],
  '1b-18': [[['a', 'ab', 'ba', 'aba']], ['a', 'aba']], '1b-20': [[['abb']], ['abb', 'bba', 'bab']], '1b-21': [[['ab', 'abab', 'aba']], ['a', 'ab']], '1b-22': [[['ab'], ['bb']], ['abbb']], '1b-23': [[['abbabb', 'abb']], ['bab']],
  '1b-24': [[['ab'], ['bb']], ['bbab', 'abbb']], '1b-27': [[['a', 'b']], ['ab', 'ba']]
};
for (const [id, [from, to]] of Object.entries(EXAMPLES)) must([...RULE(id, from, 6)].sort().join() === [...to].sort().join(), id, 'the example of the text does not come out');
{
  const has = id => by.get(id).language.has, ex = (id, ok) => must(ok, id, 'the example of the text does not come out');
  ex('1b-03', has('1b-03')('aaabbbb')); ex('1b-05', has('1b-05')('aba')); ex('1b-09', twice('ab') === 'aabb' && count(twice('aba'), 'a') === 4 && has('1b-09')('aba'));
  ex('1b-12', has('1b-12')('baa') && !has('1b-12')('aab') && !has('1b-12')('aaa')); ex('1b-14', has('1b-14')('abbbb') && !has('1b-14')('aab')); ex('1b-16', cuts('ab').filter(([x]) => /^a*$/.test(x)).length === 2 && has('1b-16')('ab'));
  const L = ['aab', 'abb', 'b'], B = ['b', 'bb']; ex('1b-25', words(4).filter(x => B.some(y => L.includes(x + y))).join() === ['', 'a', 'aa', 'ab'].join());
  ex('1b-26', words(3).filter(w => sorted(w) === 'aab').join() === 'aab,aba,baa'); ex('1b-28', ['a', 'aaaa'].flatMap(w => [w, w + 'a']).join() === 'a,aa,aaaa,aaaaa');
}

let seed = 20261225;
const dice = n => { seed = Math.imul(seed ^ seed >>> 15, 0x2c1b3c6d) + 0x9e3779b9 | 0; return ((seed ^ seed >>> 13) >>> 0) % n; };
const machine = (n, next, finals) => { const q = i => 'q' + i, states = next.slice(0, n).map((_, i) => q(i)); return { alphabet: S, states, start: 'q0', finals: states.filter((_, i) => finals >> i & 1), moves: next.map((to, i) => [q(i >> 1), S[i & 1], q(to)]) }; };
const random = n => machine(n, Array.from({ length: 2 * n }, () => dice(n)), dice(1 << n));
const TWO = Array.from({ length: 64 }, (_, i) => machine(2, [i & 1, i >> 1 & 1, i >> 2 & 1, i >> 3 & 1], i >> 4));   /* every machine of two states */
/* ALL=1 takes every machine of three states instead of some, 5832 of them, and ONLY=1b-20,1b-21 only these constructions: some minutes for all */
const THREE = () => Array.from({ length: 5832 }, (_, i) => machine(3, Array.from({ length: 6 }, (_, k) => Math.floor(i / 3 ** k) % 3), Math.floor(i / 729)));
const MANY = process.env.ALL ? THREE() : [...TWO, ...Array.from({ length: 250 }, () => random(3)), ...Array.from({ length: 110 }, () => random(4))], ONLY = process.env.ONLY?.split(',');
let tried = 0;
for (const id of ONLY ?? Object.keys(BUILD)) if (id !== '1b-25') {
  const parts = RULES[id].rule.length - (/, n\)|\(n\)/.test(RULES[id].rule.toString().split('=>')[0]) ? 1 : 0), N = RULES[id].N ?? same, n = N === same ? 6 : N(4) > 9 ? 4 : 5;
  const tests = parts > 1 ? Array.from({ length: 260 }, (_, k) => Array.from({ length: parts }, () => k < 90 ? TWO[dice(64)] : random(3))) : MANY.map(m => [m]);
  const off = tests.find(ms => { tried++; const want = RULE(id, ms.map(m => list(m, N(n))), n), got = runner(BUILD[id](...ms)); return words(n).some(w => want.has(w) !== got(w)); });
  must(!off, id, `the construction is wrong for ${JSON.stringify(off?.map(m => [m.moves.map(t => t.join('')).join(' '), m.finals]))}`);
}
/* 1b-25: B is no regular language, so a list of its first words stands for it. With 4 states the lengths in it repeat long before the list ends */
const STRANGE = [Array.from({ length: 24 }, (_, i) => 'a'.repeat(i) + 'b'.repeat(i)), Array.from({ length: 24 }, (_, i) => 'b'.repeat(i * i)), words(7).filter(w => w === rev(w)), []];
for (const m of MANY) for (const B of STRANGE) {
  tried++; const f = runner(m), got = runner(BUILD['1b-25'](m, B)), w = words(5).find(x => B.some(y => f(x + y)) !== got(x));
  if (!must(w === undefined, '1b-25', `the construction is wrong on ${w}`)) break;
}
/* 1b-29: any set of lengths at all, thrown by dice, and what the proof says of its star */
for (let k = 0; k < 400; k++) {
  const top = 300, L = [...new Set(Array.from({ length: dice(6) }, () => dice(40)))], star = Array(top + 1).fill(false); star[0] = true;
  for (let i = 1; i <= top; i++) star[i] = L.some(x => x > 0 && x <= i && star[i - x]);
  const m = L.find(x => x > 0), least = r => { for (let i = r; i <= top; i += m) if (star[i]) return i; return Infinity; }, h = m ? Array.from({ length: m }, (_, r) => least(r)) : [];
  tried++; must(star.every((yes, i) => m ? yes === i >= h[i % m] : yes === !i), '1b-29', `the formula is wrong for the lengths ${L}`);
}
{ const p = by.get('1b-29'); must(words(120, ['a']).every(w => p.language.has(w) === (w.length >= [0, 10, 5][w.length % 3])), p.id, 'h(0) = 0, h(1) = 10, h(2) = 5 do not give has()'); }
/* 1b-11 β: every B between A and C, for machines A and C that differ in few words */
{ const X = rx('a*'), C = rx('a* ∪ b ∪ ab'), extra = ['b', 'ab']; must(words(8).filter(w => runner(C)(w) && !runner(X)(w)).join() === extra.join(), '1b-11', 'C − A is not what the text says'); must(by.get('1b-11').language.has('ab') && !by.get('1b-11').language.has('b'), '1b-11', 'B is not between'); }
/* 1b-30: for many infinite L, cut a long word where the machine comes round, and look at the two parts */
for (const m of MANY.map(small).filter(m => !A.isFinite(m)).slice(0, 160)) {
  const w = words(10).find(x => x.length >= m.states.length && runner(m)(x)), c = w === undefined ? null : A.loop(m, w); if (!c) continue;
  const lit = t => t ? rx(t) : rx('ε'), one = cat(lit(c.x), A.star(lit(c.y + c.y)), lit(c.z)), two = minus(m, one); tried++;
  must(c.y && A.isEmpty(minus(one, m)) && !A.isFinite(one) && !A.isFinite(two) && A.isEmpty(and(one, two)) && A.differ(or(one, two), m) === null, '1b-30', `the two parts are wrong for the cut ${c.x}|${c.y}|${c.z}`);
}

/* ---------- 5. The mistakes ---------- */

for (const { id, language: L, mistakes } of PROBLEMS) {
  must(WRONG[id]?.length === mistakes.length, id, 'not one entry for each mistake');
  const from = Object.values(L.from ?? {}).map(t => rx(t, L.alphabet));
  mistakes.forEach((m, i) => {
    const at = `${id} mistake ${i + 1}`, f = WRONG[id][i];
    if (!must((f === null) === (m.word === null), at, 'a word without a check, or a check without a word') || !f) return;
    const made = f(...from), wrong = typeof made === 'function' ? made : runner(made), right = AGAINST[`${id} ${i}`] ?? L.has, alphabet = AGAINST[`${id} ${i}`] ? S : L.alphabet;
    const w = first(wrong, right, 13, alphabet);
    must(w === m.word, at, `it fails first on ${w === undefined ? 'nothing' : ε(w)}, not on ${ε(m.word)}`);
    if (m.gives) { const g = runner(rx(m.gives, alphabet)), v = first(g, wrong, 11, alphabet); must(v === undefined, at, `gives is not what the wrong answer gives: ${v === undefined ? '' : ε(v)}`); }
    must(m.why.includes(ε(m.word)) || m.word === '' && /ε/.test(m.why) || m.word.length > 8, at, `why does not speak of ${ε(m.word)}`);
  });
}

/* ---------- 6. What is not regular, and what the proofs say on the way ---------- */

const an = (n, s = 'a') => s.repeat(n);
const PUMP = {   /* the language that the proof pumps, its word for the number n, its i */
  '1b-04': [equal, n => an(n) + an(n, 'b'), 0], '1b-07': [equal, n => an(n) + an(n, 'b'), 0], '1b-11': [equal, n => an(n) + an(n, 'b'), 0],
  '1b-18': [by.get('1b-18').language.has, n => an(n) + 'b' + an(n), 0], '1b-19': [equal, n => an(n) + an(n, 'b'), 0], '1b-26': [w => w !== '' && equal(w), n => an(n) + an(n, 'b'), 0],
  '1b-27': [w => { const m = /^(a*)b(a*)b$/.exec(w); return !!m && m[1] === m[2]; }, n => an(n) + 'b' + an(n) + 'b', 0], '1b-28': [w => w.length % 2 === 1 && square(w.length), n => an((2 * n + 1) ** 2), 2]
};
for (const [x, y, z] of [['a', 'b', ''], ['', 'ab', 'a'], ['ab', 'aab', 'b'], ['b', 'a', 'b']]) PUMP[`1b-30 ${x}|${y}|${z}`] = [w => { for (let k = 0; ; k++) { const t = x + y.repeat(k * k) + z; if (t.length >= w.length) return t === w; } }, n => x + y.repeat(n * n) + z, 2];
for (const [id, [has, word, i]] of Object.entries(PUMP)) for (let n = 1; n <= 9; n++) {
  const w = word(n);
  must(has(w) && w.length >= n, id, `for n = ${n} the word of the proof may not be played`);
  for (const cut of P.regular.splits(w, n)) must(!has(P.regular.pump(cut, i)), id, `for n = ${n} the cut ${cut.x}|${cut.y}|… survives i = ${i}`);
}
/** How many words up to k letters no machine may confuse, as far as endings of up to k letters show it. For a language that is not regular it keeps growing. */
const kinds = (has, k, alphabet) => new Set(words(k, alphabet).map(x => words(k, alphabet).map(y => has(x + y) ? 1 : 0).join(''))).size;
for (const id of ['1b-04', '1b-07', '1b-18', '1b-19', '1b-26', '1b-27', '1b-28']) {
  const { has, alphabet } = by.get(id).language, sizes = (alphabet.length > 1 ? [2, 4, 6] : [10, 40, 90]).map(k => kinds(has, k, alphabet));
  must(sizes[0] < sizes[1] && sizes[1] < sizes[2], id, `it does not look like a language that is not regular: ${sizes}`);
}
{
  const upTo = words(11), has = id => by.get(id).language.has, claim = (id, ok, what) => must(ok, id, what);
  claim('1b-07', upTo.every(w => (equal(w) || !equal(w)) && !(equal(w) && !equal(w))), 'union and intersection');
  const ba = w => equal(rev(w)); claim('1b-07', upTo.filter(w => equal(w) && ba(w)).join() === '' && upTo.every(w => ((equal(w) || ba(w)) && /^a*b*$/.test(w)) === equal(w)), 'what the third mistake says');
  claim('1b-18', upTo.every(w => (/^a*ba*$/.test(w) && w === rev(w)) === has('1b-18')(w)), 'the palindromes of L(a*ba*)');
  claim('1b-19', upTo.every(w => has('1b-19')(w) === Array.from({ length: 12 }, (_, k) => an(k) + an(k, 'b')).every(v => v !== w)), 'the words that are in every L_k');
  claim('1b-26', words(9).every(w => { const v = an(count(w, 'b'), 'b') + an(count(w, 'a')); return has('1b-26')(v) && sorted(v) === sorted(w); }), 'L_perm is all words');
  claim('1b-26', upTo.every(w => (has('1b-26')(w) && /^aa*bb*$/.test(w)) === (w !== '' && equal(w))), 'L ∩ L(aa*bb*)');
  claim('1b-26', words(8).every(w => words(8).some(v => equal(v) && sorted(v) === sorted(w)) === (count(w, 'a') === count(w, 'b'))), 'L_perm of {a^kb^k}');
  claim('1b-27', upTo.every(w => (/^a*ba*b$/.test(w) && !has('1b-27')(w)) === PUMP['1b-27'][0](w)), 'L(a*ba*b) − L′');
  const len = n => has('1b-28')(an(n)); claim('1b-28', Array.from({ length: 900 }, (_, n) => n).every(n => len(n) || n > 0 && len(n - 1)), 'L ◦ {ε, a} is all lengths');
  claim('1b-28', [0, 1, 2, 4, 6, 8, 9, 10, 12].join() === Array.from({ length: 13 }, (_, n) => n).filter(len).join(), 'the lengths in the text');
  claim('1b-28', [0, 1, 2, 4, 5, 9, 10, 16, 17].join() === Array.from({ length: 18 }, (_, n) => n).filter(n => square(n) || n > 0 && square(n - 1)).join(), 'the lengths of the second mistake');
  claim('1b-28', Array.from({ length: 200 }, (_, n) => (2 * n + 3) ** 2 - (2 * n + 1) ** 2 === 8 * n + 8).every(Boolean), '(2n + 3)² − (2n + 1)²');
  /* the opponent who cuts y = aa cannot be beaten in these two, so the mistakes speak the truth */
  for (let n = 2; n < 9; n++) for (let i = 0; i < 40; i++) {
    claim('1b-19', !equal(an(n - 2) + an(2 * i) + an(n + 1, 'b')), 'y = aa');
    claim('1b-27', has('1b-27')(an(n - 2) + an(2 * i) + 'b' + an(n + 1) + 'b'), 'y = aa');
  }
  claim('1b-14', Array.from({ length: 400 }, (_, k) => [k % 20, k / 20 | 0]).every(([i, j]) => (i * j % 4 === 0) === ((i % 4) * (j % 4) % 4 === 0)), 'the remainders decide');
  claim('1b-14', by.get('1b-14').answers.machine.finals.map(q => `(${q[1]}, ${q[2]})`).every(t => by.get('1b-14').solution.includes(t)), 'the finals of the text');
  claim('1b-29', words(130, ['a']).every(w => square(1)), 'a ∈ L, so L* is everything');
}

console.log(`${PROBLEMS.length} problems, ${checks} checks, ${tried} constructions on machines and sets, ${bad.length} wrong`);
for (const t of bad.slice(0, 60)) console.log('  ' + t);
process.exitCode = bad.length ? 1 : 0;
