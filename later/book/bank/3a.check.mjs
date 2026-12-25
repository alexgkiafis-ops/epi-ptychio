/* Holds every line of 3a.mjs that a machine can check, and plays the machines of the proofs on small examples: rounds, turns, lists, step limits, diagonals.
   A toy machine is a Map word → how many steps it runs before it halts. A word that is not in it runs for ever.
     node 3a.check.mjs        BOOK=/path/of/the/repo when src/ is somewhere else
   What no code can check is the proofs themselves. A play on small examples can only refute them. */
import { PROBLEMS } from './3a.mjs';

const ROOT = process.env.BOOK ?? '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book', load = path => import(`${ROOT}/src/${path}`);
const { minimize } = await load('theory/automata.js'), regular = await load('theory/regex.js'), T = await load('theory/turing.js'), grammar = await load('theory/grammar.js');
const { nth, index, upTo } = await load('theory/words.js'), { LANGUAGES } = await load('theory/languages.js');
const { SKILLS } = await load('courses/k25/skills/index.js'), { signs } = await load('ui/maths.js');

const failed = [], ab = ['a', 'b'], LONG = { 1: 130, 2: 12, 3: 8 };
let done = 0;
const ok = (id, what, yes) => { done++; if (yes !== true) failed.push(`${id}: ${what}`); };
const same = (x, y) => JSON.stringify(x) === JSON.stringify(y);
const of = id => PROBLEMS.find(p => p.id === id);
const upto = n => Array.from({ length: n }, (_, i) => i + 1);
/** The first word, shortest first, for which f is not true. undefined when there is none. */
const first = (alphabet, f, n = LONG[alphabet.length]) => upTo(alphabet, n).find(w => f(w) !== true);
const back = w => [...w].reverse().join(''), count = (w, c) => [...w].filter(x => x === c).length;

/* Always the same throws. */
let seed = 20261225;
const rnd = () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const int = n => Math.floor(rnd() * n), some = (list, p = .5) => list.filter(() => rnd() < p), mix = list => { const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = int(i + 1); [l[i], l[j]] = [l[j], l[i]]; } return l; };
const toy = (list, most = 9) => new Map(list.map(w => [w, 1 + int(most)]));
const within = (t, w, i) => (t.get(w) ?? Infinity) <= i;

/* ---------- What every problem must have ---------- */

const TOTAL = { 1: 5, 2: 10, 3: 15, 4: 25 }, known = new Set(SKILLS.map(s => s.id)), text = v => typeof v === 'string' && v.trim() === v && v.length > 0;
ok('bank', 'thirty problems, in order', PROBLEMS.length === 30 && PROBLEMS.every((p, i) => p.id === `3a-${String(i + 1).padStart(2, '0')}`));
ok('bank', 'easy ones first', PROBLEMS.every((p, i) => p.level >= 1 && p.level <= 4 && (!i || p.level >= PROBLEMS[i - 1].level)));
for (const key of ['title', 'idea', 'text', 'solution', 'think']) ok('bank', `no two with the same ${key}`, new Set(PROBLEMS.map(p => p[key])).size === PROBLEMS.length);

/** Every text of a problem, with where it stands. */
const texts = p => [['title', p.title], ['idea', p.idea], ['text', p.text], ['think', p.think], ['solution', p.solution], ...p.hints.map((t, i) => [`hint ${i + 1}`, t]), ...p.points.map(([t], i) => [`point ${i + 1}`, t]), ...p.mistakes.flatMap((m, i) => [[`mistake ${i + 1}`, m.answer], [`mistake ${i + 1} why`, m.why]])];
const greek = 'ΑΒΕΖΙΚΜΝΡΤΥΧΛΔΓΠΦΨΩ';   /* not Η and Ο, which are articles, and not Σ, the alphabet */

for (const p of PROBLEMS) {
  for (const key of ['title', 'idea', 'like', 'text', 'think', 'solution']) ok(p.id, `${key} is a text`, text(p[key]));
  ok(p.id, 'three hints, all different', p.hints.length === 3 && new Set(p.hints).size === 3 && p.hints.every(text));
  ok(p.id, `points add up to ${TOTAL[p.level]}`, p.points.every(([t, n]) => text(t) && Number.isInteger(n) && n > 0) && p.points.reduce((s, [, n]) => s + n, 0) === TOTAL[p.level]);
  ok(p.id, 'two mistakes or more, with a reason', p.mistakes.length >= 2 && p.mistakes.every(m => text(m.answer) && text(m.why) && (m.word === null || typeof m.word === 'string')));
  ok(p.id, 'skills of the map', p.skills.length > 0 && p.skills.every(s => known.has(s)) && new Set(p.skills).size === p.skills.length);
  ok(p.id, 'like: an exam or none', p.like === 'none' || /^\d{1,2}\/\d{4} [1-4][αβγδεζηθι]?( \(άλλος διδάσκων\))?$/.test(p.like));
  for (const [where, t] of texts(p)) {
    ok(p.id, `${where}: no word that makes a reader feel stupid`, !/προφαν|απλώς|τετριμμέν|εύκολα (βλέπ|φαίν)|φαίνεται αμέσως|ουσιαστικά/i.test(t));
    ok(p.id, `${where}: signs and spaces`, !/[—–;]{2}|[—–]| {2}|\.\.\.| [,.;:]|["“”]/.test(t.replaceAll('f : Σ*', 'f: Σ*')));
    ok(p.id, `${where}: brackets and quotes close`, [['(', ')'], ['{', '}'], ['«', '»'], ['⟨', '⟩'], ['[', ']']].every(([x, y]) => { let d = 0; for (const c of t.replace(/\((?:i|ii|iii|α|β|γ|δ|\d)\)/g, '')) { if (c === x) d++; if (c === y && --d < 0) return false; } return d === 0; }));
    ok(p.id, `${where}: Greek and Latin letters do not mix in a word`, !/[α-ωά-ώΑ-ΩΆ-Ώ][A-Za-z]|[A-Za-z][α-ωά-ώ]/.test(t.replace(/δ\(/g, '(')));
    ok(p.id, `${where}: names of sets and machines are Latin letters`, ![...t.matchAll(/(?<![\p{L}])([Α-Ω])(?=[ₐ-ₜ₀-₉ₙₖ′*\u0305]|(?![\p{L}]))/gu)].some(([, c]) => greek.includes(c)));
    ok(p.id, `${where}: maths.js reads it`, signs(t).every(s => !'^_'.includes(s.c)));
    for (const s of t.split(/(?<=[.;:»])\s|\n/)) ok(p.id, `${where}: a sentence of more than 45 words: «${s.slice(0, 60)}…»`, s.split(/\s+/).length <= 45);
  }
}

/* ---------- Languages, expressions, tables of moves ---------- */

const machine = (regex, alphabet) => minimize(regular.toNFA(regular.parse(regex, alphabet), alphabet));
const reader = (regex, alphabet) => { const m = machine(regex, alphabet), to = new Map(m.moves.map(([q, c, r]) => [q + ' ' + c, r])), end = new Set(m.finals); return w => { let q = m.start; for (const c of w) q = to.get(q + ' ' + c); return end.has(q); }; };
const legal = m => T.problems(m).every(x => x.kind === 'missing');
/** Does the machine leave f(w) on its tape as the course wants it? */
const leaves = (m, w, f) => { const r = T.run(m, w); return r.end === 'halted' && T.isOutput(r) && T.output(r) === f(w); };
/** Every configuration of a run, as the slides write it. */
const written = (m, word, most = 1000) => { let c = T.begin(m, word); const out = [T.show(c)]; while (out.length < most && (c = T.step(m, c))) out.push(T.show(c)); return out.join(' ⊢ '); };
const moves = t => [...t.matchAll(/δ\(([^,()]+), (.)\) = \(([^,()]+), (.)\)/gu)].map(m => m.slice(1, 5).join(' '));
const table = m => m.moves.map(x => x.join(' '));

for (const p of PROBLEMS) {
  const spoken = [...p.language ? [['language', p.language]] : [], ...p.answers?.lost ? [['lost', p.answers.lost]] : [], ...Object.entries(p.answers?.languages ?? {})];
  for (const [name, L] of spoken) {
    ok(p.id, `${name}: yes words`, L.words.yes.length > 0 && L.words.yes.every(w => L.has(w) === true));
    ok(p.id, `${name}: no words`, L.words.no.every(w => L.has(w) === false));
    ok(p.id, `${name}: letters of the alphabet`, [...L.words.yes, ...L.words.no].every(w => [...w].every(c => L.alphabet.includes(c))));
  }
  const L = p.language, A = p.answers ?? {};
  if (A.regex) { const r = reader(A.regex, L.alphabet); ok(p.id, 'the expression gives the language, on every word up to 12 letters', first(L.alphabet, w => r(w) === L.has(w)) === undefined); }
  if (A.turing) {
    ok(p.id, 'the machine is legal', legal(A.turing));
    if (A.computes) ok(p.id, 'the machine leaves the right word', first(ab, w => leaves(A.turing, w, A.computes), 10) === undefined);
    else ok(p.id, 'the machine decides the language', first(L.alphabet, w => T.answer(A.turing, w) === (L.has(w) ? 'yes' : 'no'), L.alphabet.length === 1 ? 250 : 11) === undefined);
    ok(p.id, 'the solution writes the same table', same([...new Set(moves(p.solution))].sort(), table(A.turing).sort()));
  }
  if (p.given?.turing) {
    ok(p.id, 'the machine of the statement is legal', legal(p.given.turing));
    ok(p.id, 'the statement writes the same table', same(moves(p.text).sort(), table(p.given.turing).sort()));
    ok(p.id, 'and names all its states', p.text.includes(`K = {${p.given.turing.states.join(', ')}}`));
  }
  const all = new Set([p.given?.turing, A.turing, ...p.mistakes.flatMap(m => [m.turing, m.on?.turing])].filter(Boolean).flatMap(table));
  for (const [where, t] of texts(p)) ok(p.id, `${where}: every move it speaks of is in a table`, moves(t).every(m => all.has(m)));
  for (const [i, m] of p.mistakes.entries()) {
    const target = m.of ? A.languages[m.of] : L, name = `mistake ${i + 1}`;
    if (m.regex) { const r = reader(m.regex, target.alphabet); ok(p.id, `${name} fails first on «${m.word}»`, first(target.alphabet, w => r(w) === target.has(w)) === m.word); }
    if (m.has) ok(p.id, `${name} fails first on «${m.word}»`, first(target.alphabet, w => m.has(w) === target.has(w)) === m.word);
    if (m.computes) ok(p.id, `${name} fails first on «${m.word}»`, first(ab, w => m.computes(w) === A.computes(w)) === m.word);
    if (m.turing) { ok(p.id, `${name}: a legal machine`, legal(m.turing)); ok(p.id, `${name} fails first on «${m.word}»`, first(ab, w => leaves(m.turing, w, A.computes), 8) === m.word); }
    if (m.on?.turing) ok(p.id, `${name}: a legal machine`, legal(m.on.turing));
  }
}

/* ---------- 1 and 2: tables, rounds, lists ---------- */

{ const p = of('3a-01'), M = p.given.turing, steps = w => T.run(M, w).steps;
  ok(p.id, 'M leaves the word without its last letter', first(ab, w => leaves(M, w, p.answers.computes), 10) === undefined);
  ok(p.id, 'what stays for ab and for ε', Object.entries(p.answers.left).every(([w, u]) => p.answers.computes(w) === u));
  ok(p.id, 'the runs in the solution', p.solution.includes(written(M, 'ab')) && p.solution.includes(written(M, '')) && p.solution.includes('Είναι 8 βήματα') && steps('ab') === 8);
  ok(p.id, 'writing and moving as one step is wrong first on a, 5 for 6', first(ab, w => steps(w) === 2 * w.length + 3, 6) === p.mistakes[1].word && p.mistakes[1].answer.includes('5 βήματα') && p.mistakes[1].why.includes(`Τα βήματα είναι ${steps('a')}.`)); }

{ const p = of('3a-02'), M = p.given.turing, says = w => T.answer(M, w);
  ok(p.id, 'three groups of words', first(ab, w => says(w) === (w[0] === 'a' ? 'yes' : w === '' || w.includes('a') ? 'no' : 'loop'), 11) === undefined);
  ok(p.id, 'L(M) is the language', first(ab, w => (says(w) === 'yes') === p.language.has(w), 11) === undefined);
  ok(p.id, 'the runs in the solution', ['', 'a', 'ba'].every(w => p.solution.includes(written(M, w))) && p.solution.includes(written(M, 'b', 4)));
  ok(p.id, 'the other machine answers in two steps', first(ab, w => T.run(p.answers.turing, w).steps === 2, 9) === undefined);
  ok(p.id, 'b runs for ever, and ε halts without being accepted', says('b') === 'loop' && says('') === 'no' && first(ab, w => (says(w) !== 'loop') === p.mistakes[2].has(w), 11) === undefined); }

{ const p = of('3a-03'), t = new Map(Object.entries(p.given.halts)), place = w => index(ab, w) + 1;
  const round = i => upto(i).map(j => nth(ab, j - 1)).filter(w => within(t, w, i)), when = w => upto(200).find(i => round(i).includes(w)), four = [...t.keys()].sort((x, y) => place(x) - place(y));
  ok(p.id, 'the seven rounds', p.answers.rounds.length === 7 && p.answers.rounds.every((r, i) => same(r, round(i + 1))));
  ok(p.id, 'the first round of each', same(Object.entries(p.answers.first).sort(), four.map(w => [w, when(w)]).sort()) && four.every(w => when(w) === Math.max(place(w), t.get(w)) && p.solution.includes(`max(${place(w)}, ${t.get(w)}) = ${when(w)}`)));
  ok(p.id, 'places in the list', p.solution.includes('η ε είναι 1η, η a 2η, η b 3η, η aa 4η, η ab 5η, η ba 6η, η bb 7η') && ['', 'a', 'b', 'aa', 'ab', 'ba', 'bb'].every((w, i) => place(w) === i + 1));
  ok(p.id, 'place alone is wrong first on a, steps alone on b', four.find(w => place(w) !== when(w)) === p.mistakes[0].word && four.find(w => t.get(w) !== when(w)) === p.mistakes[1].word); }

{ const p = of('3a-04'), list = p.given.languages, pow = n => 'a'.repeat(n), D = upto(5).filter(n => !list[n - 1].has(pow(n))).map(pow);
  ok(p.id, 'the words of D', same(D, p.answers.words) && first(['a'], w => p.language.has(w) === D.includes(w), 40) === undefined);
  ok(p.id, 'D is none of the five, seen on aⁿ', upto(5).every(n => list[n - 1].has(pow(n)) !== D.includes(pow(n))));
  const more = [...list, { has: w => D.includes(w) }], next = upto(6).filter(n => !more[n - 1].has(pow(n))).map(pow);
  ok(p.id, 'and the new one is none of the six', same(next, p.answers.next) && upto(6).every(n => more[n - 1].has(pow(n)) !== next.includes(pow(n)))); }

{ const p = of('3a-05'); ok(p.id, 'the run in the solution', p.solution.includes(written(p.answers.turing, 'ba'))); }

{ const p = of('3a-06'), E = p.given.turing, out = [];
  let c = T.begin(E, ''), dead = false;
  for (let i = 0; i < 6000 && !dead; i++) { c = T.step(E, c); if (!c) dead = true; else if (c.state === 'q') out.push(T.isOutput(c) ? T.output(c) : null); }
  ok(p.id, 'E never stops', !dead);
  ok(p.id, 'the first three words', same(out.slice(0, 3), p.answers.words));
  ok(p.id, 'the n-th word is aⁿb', out.length > 40 && out.every((w, n) => w === 'a'.repeat(n) + 'b'));
  ok(p.id, 'all words of L up to 12 letters come out, and only words of L', out.every(p.language.has) && upTo(ab, 12).filter(p.language.has).every(w => out.includes(w))); }

{ const p = of('3a-07'), g = LANGUAGES.anbn.grammar, D1 = w => w.length % 2 === 0, D2 = w => grammar.accepts(g, w) === true;
  ok(p.id, 'first M₁ with w, then M₂ with wᴿ', first(ab, w => (D1(w) && !D2(back(w))) === p.language.has(w), 9) === undefined);
  ok(p.id, 'which of the five words', same(['', 'ab', 'ba', 'b', 'aabb'].filter(p.language.has), p.answers.words)); }

{ const p = of('3a-08'), one = t => t === 3 ? 'a' : null, bs = t => t % 2 ? null : 'b'.repeat(t / 2), as = t => t % 3 ? null : 'a'.repeat(t / 3);
  /* The friend waits for a word. turns() waits for a step. */
  const friend = (E, budget) => { const at = [0, 0], out = []; for (let who = 0, i = 0; i < budget; i++) { const w = E[who](++at[who]); if (w !== null) { out.push(w); who = 1 - who; } } return out; };
  const turns = (E, rounds) => upto(rounds).flatMap(t => E.map(e => e(t))).filter(w => w !== null), all = ['a', ...upto(20).map(n => 'b'.repeat(n))];
  const lost = all.filter(w => !friend([one, bs], 20000).includes(w)), L = p.answers.lost;
  ok(p.id, 'what the friend loses', same(friend([one, bs], 20000), ['a', 'b']) && all.every(w => lost.includes(w) === L.has(w)));
  ok(p.id, 'step by step nothing is lost, and w comes out in round t', all.every(w => turns([one, bs], 40).includes(w)) && turns([one, bs], 40).every(w => all.includes(w)));
  const long = friend([as, bs], 20000); ok(p.id, 'two infinite languages: the friend is right', upto(60).every(n => long.includes('a'.repeat(n)) && long.includes('b'.repeat(n))));
  ok(p.id, 'all of E₁ first: b is lost, and nothing shorter', p.mistakes[0].word === 'b' && all.find(w => !['a'].includes(w)) === 'b');
  ok(p.id, 'a is not lost', p.mistakes[1].word === 'a' && !lost.includes('a')); }

/* ---------- 3 ---------- */

{ const p = of('3a-09'), anbn = w => /^a*b*$/.test(w) && count(w, 'a') === count(w, 'b'), { A, B } = p.answers.languages, starts = w => Array.from({ length: w.length + 1 }, (_, i) => w.slice(0, i));
  /* A beginning of a word of L needs at most |u| letters more. */
  const more = upTo(ab, 7);
  ok(p.id, 'A of the example', first(ab, u => A.has(u) === more.some(v => v.length <= u.length && anbn(u + v)), 7) === undefined);
  ok(p.id, 'B of the example', first(ab, w => B.has(w) === starts(w).every(anbn), 10) === undefined);
  const t = w => anbn(w) ? 2 * w.length + 1 : Infinity, M1 = u => upto(80).find(i => upto(i).some(j => t(u + nth(ab, j - 1)) <= i));
  ok(p.id, 'the rounds halt exactly on A, no later than max(j, t)', first(ab, u => { const at = M1(u), best = Math.min(...upto(80).map(j => Math.max(j, t(u + nth(ab, j - 1))))); return A.has(u) ? at === best : at === undefined; }, 5) === undefined);
  ok(p.id, 'waiting for us₁ is wrong first on a', first(ab, u => (t(u) < Infinity) === A.has(u)) === p.mistakes[0].word);
  ok(p.id, 'one beginning instead of all is wrong first on a', first(ab, w => starts(w).some(anbn) === B.has(w)) === p.mistakes[1].word); }

{ const p = of('3a-10'), M = p.answers.turing;
  /* The number of a's each time it stands in s on the first blank: every time a third. */
  const passes = n => { let c = T.begin(M, 'a'.repeat(n)); const out = []; while (c) { if (c.state === 's' && c.head === 1) out.push(count(c.tape, 'a')); c = T.step(M, c); } return out; };
  ok(p.id, 'every pass leaves a third', upto(120).every(n => passes(n).every((m, i, l) => !i || m * 3 === l[i - 1]))); ok(p.id, 'three passes and the last look for 27', same(passes(27), [27, 9, 3, 1])); }

{ const p = of('3a-11'), n = 12000n, value = 3n * 10n ** (2n * n);
  let x = 1n << BigInt(value.toString(2).length + 1 >> 1); for (let y = x + value / x >> 1n; y < x; y = x + value / x >> 1n) x = y;
  const digits = x.toString().slice(1), most = Math.max(...digits.match(/8+/g).map(r => r.length));
  ok(p.id, 'the digits of √3', x * x <= value && value < (x + 1n) ** 2n && digits.startsWith('7320508075'));
  ok(p.id, 'words that are certainly in L', p.answers.words.every(w => w.length <= most)); }

{ const p = of('3a-12'), M = p.mistakes[0].on.turing, three = of('3a-02').given.turing;
  for (const [name, m] of [['the machine that goes to the first blank', M], ['the machine of 3a-02', three]]) {
    const r = new Map(upTo(ab, 8).map(w => [w, T.run(m, w)])), halts = w => r.get(w).end === 'halted', A = w => halts(w) && r.get(w).steps <= w.length ** 2, B = w => halts(w) && r.get(w).steps > w.length ** 2, C = w => !(halts(w) && r.get(w).steps <= w.length ** 2);
    ok(p.id, `${name}: L = A ∪ B, C = A̅, B ⊆ C`, first(ab, w => halts(w) === (A(w) || B(w)) && C(w) === !A(w) && !(A(w) && B(w)) && (!B(w) || C(w)), 8) === undefined);
    if (m === M) ok(p.id, 'C is not L̅, first on ε', first(ab, w => C(w) === !halts(w), 8) === p.mistakes[0].word);
  } }

/** Where the paths of a nondeterministic machine end, and whether they all do. */
const paths = (m, w) => { let at = [T.begin(m, w)]; const ends = new Set(); for (let i = 0; at.length && i < 300; i++) at = at.flatMap(c => { if (m.halts.includes(c.state)) { ends.add(c.state); return []; } const x = [...c.tape][c.head] ?? '⊔'; return m.moves.filter(v => v[0] === c.state && v[1] === x).map(v => T.step({ ...m, moves: [v] }, c)); }); return { ends, over: !at.length }; };
{ const p = of('3a-13'), N = p.given.nondeterministic, swap = { ...N, moves: N.moves.map(([q, x, r, d]) => [q, x, r === 'y' ? 'n' : r === 'n' ? 'y' : r, d]) };
  ok(p.id, 'every path ends', first(ab, w => paths(N, w).over && paths(swap, w).over, 8) === undefined);
  ok(p.id, 'N accepts L', first(ab, w => paths(N, w).ends.has('y') === p.language.has(w), 8) === undefined);
  ok(p.id, 'N′ accepts every word', first(ab, w => paths(swap, w).ends.has('y') === p.answers.languages['N′'].has(w), 8) === undefined);
  ok(p.id, 'b is accepted by both, and is the shortest', first(ab, w => !(paths(N, w).ends.has('y') && paths(swap, w).ends.has('y')), 8) === 'b');
  ok(p.id, 'D, that looks at all paths, and then no for yes: the complement', first(ab, w => !paths(N, w).ends.has('y') === !p.language.has(w), 8) === undefined); }

{ const p = of('3a-14'), cuts = w => { if (!w) return [[]]; const out = []; for (let m = 0; m < 2 ** (w.length - 1); m++) { const l = [w[0]]; for (let i = 1; i < w.length; i++) if (m >> i - 1 & 1) l.push(w[i]); else l[l.length - 1] += w[i]; out.push(l); } return out; };
  const star = (L, w) => { const at = [true]; for (let i = 1; i <= w.length; i++) at[i] = upto(i).some(k => at[i - k] && L.has(w.slice(i - k, i))); return at[w.length]; };
  ok(p.id, '2^{|w|−1} ways to cut', upTo(ab, 8).every(w => !w || cuts(w).length === 2 ** (w.length - 1) && new Set(cuts(w).map(String)).size === cuts(w).length && cuts(w).every(l => l.join('') === w && l.every(Boolean))));
  let good = true;
  for (let i = 0; i < 60; i++) {
    const t = toy(some(upTo(ab, 3), .35)), L = new Set(t.keys()), MS = w => w === '' ? 0 : upto(9).find(r => cuts(w).some(l => l.every(x => within(t, x, r)))), DS = w => w === '' || cuts(w).some(l => l.every(x => L.has(x)));
    good &&= first(ab, w => DS(w) === star(L, w) && (MS(w) !== undefined) === star(L, w), 6) === undefined;
  }
  ok(p.id, 'both machines, on sixty small languages', good);
  const greedy = (L, w) => { while (w) { const k = upto(w.length).find(k => L.has(w.slice(0, k))); if (!k) return false; w = w.slice(k); } return true; }, G = new Set(['a', 'ab']), O = new Set(['a']);
  ok(p.id, 'the shortest piece first is wrong first on ab', first(ab, w => greedy(G, w) === star(G, w), 8) === p.mistakes[0].word);
  /* Stuck on the first piece that is not in L, so only the first way to cut ever counts. */
  ok(p.id, 'one way after the other is wrong first on aa', first(ab, w => (w === '' || cuts(w)[0].every(x => O.has(x))) === star(O, w), 8) === p.mistakes[1].word); }

{ const p = of('3a-15'), M = p.mistakes[0].on.turing, all = [...M.symbols, '⊔'];
  const only = (m, keep, lose) => ({ ...m, halts: [keep], moves: [...m.moves, ...all.map(x => [lose, x, lose, x]), [lose, '▷', lose, '→']] });
  const Y = only(M, 'y', 'n'), N = only(M, 'n', 'y'), says = w => T.answer(M, w), halts = (m, w) => T.run(m, w).end === 'halted';
  ok(p.id, 'both new tables are legal', legal(Y) && legal(N));
  ok(p.id, 'they halt exactly on Y and on N', first(ab, w => halts(Y, w) === (says(w) === 'yes') && halts(N, w) === (says(w) === 'no'), 9) === undefined);
  const swap = { ...M, moves: M.moves.map(([q, x, r, d]) => [q, x, r === 'y' ? 'n' : r === 'n' ? 'y' : r, d]) };
  ok(p.id, 'yes for no still halts on a', first(ab, w => halts(swap, w) === (says(w) === 'no'), 8) === p.mistakes[0].word);
  /* Q is a toy that halts on P. In turns, exactly one of the two stops, and says where w is. */
  const Q = w => says(w) === 'loop' ? 1 + w.length * 3 : Infinity, turns = w => { const r = T.run(M, w), m = r.end === 'halted' ? r.steps : Infinity, q = Q(w); return (m < Infinity) === (q < Infinity) ? null : m < q ? r.state : 'P'; };
  ok(p.id, 'M and Q in turns', first(ab, w => turns(w) === { yes: 'y', no: 'n', loop: 'P' }[says(w)], 8) === undefined); }

{ const p = of('3a-16'), out = ['', 'aa', 'ab'], D = w => !out.includes(w), A = new Set(upTo(ab, 6).filter(w => !out.includes(w)));
  ok(p.id, 'a machine with the list inside', first(ab, w => D(w) === A.has(w), 6) === undefined);
  ok(p.id, 'a complement with one word', upTo(['a'], 50).filter(w => !(w.length > 0)).length === 1); }

{ const p = of('3a-17'), small = upTo(ab, 3);
  let good = true;
  for (let i = 0; i < 200; i++) { const t = toy(some(small)), S = new Set(some(small)), N = w => !S.has(w) && t.has(w); good &&= small.every(w => N(w) === (t.has(w) && !S.has(w))); }
  ok(p.id, 'D first and then M halts on A − R', good);
  const A = new Set(['a']), S = new Set(ab);
  ok(p.id, '(β) the wrong machine halts on nothing, b is lost first', first(ab, w => false === (S.has(w) && !A.has(w)), 4) === p.mistakes[0].word);
  ok(p.id, '(α) no instead of for ever: it halts on a', first(ab, w => (A.has(w) || false) === (A.has(w) && !A.has(w)), 4) === p.mistakes[1].word); }

/* ---------- 4 ---------- */

/** Looks for b, one square after the other, and stops there: n + 2 steps when n letters come before the first b. */
const SEEK = { symbols: ab, states: ['s', 'q', 'h'], start: 's', halts: ['h'], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', 'b', 'h', 'b'], ['q', '⊔', 'q', '→']] };
const seek = new Map(upTo(ab, 9).map(w => [w, T.run(SEEK, w)]).filter(([, r]) => r.end === 'halted').map(([w, r]) => [w, r.steps]));

{ const p = of('3a-18'), all = upTo(ab, 6);
  const X = new Set(some(all)), L = n => new Set(X.has(nth(ab, n - 1)) ? [nth(ab, n - 1)] : []);
  ok(p.id, '(α) one word or none each, and the union is X', all.every((w, i) => L(i + 1).size <= 1 && upto(all.length).some(n => L(n).has(w)) === X.has(w)));
  const N = w => upto(40).find(n => within(seek, w, n));
  ok(p.id, '(γ) halts in at most n steps, for some n: exactly the words where it halts', all.every(w => (N(w) !== undefined) === w.includes('b')) && all.every(w => N(w) === undefined || N(w) === seek.get(w))); }

{ const p = of('3a-19'), small = upTo(ab, 3), R = 60;
  const yes = (t, i) => upto(i).map(j => nth(ab, j - 1)).filter(w => within(t, w, i)), pair = (X, Z) => X.some(x => Z.some(z => x.length === z.length));
  const N = (a, b) => upto(R).find(i => pair(yes(a, i), yes(b, i))), place = w => index(ab, w) + 1;
  let good = true;
  for (let i = 0; i < 400; i++) {
    const a = toy(some(small, .12), 25), b = toy(some(small, .12), 25), best = Math.min(Infinity, ...[...a].flatMap(([x, t]) => [...b].filter(([z]) => z.length === x.length).map(([z, r]) => Math.max(place(x), place(z), t, r))));
    good &&= best === Infinity ? N(a, b) === undefined : N(a, b) === best;
  }
  ok(p.id, 'four hundred pairs of small machines: it halts exactly when it should, in round max(j, k, t, r)', good);
  const t = l => new Map(l.map(w => [w, 1])), one = (a, b) => upto(R).find(i => yes(a, i).some(w => yes(b, i).includes(w)));
  ok(p.id, 'the same word instead of the same length', N(t(['a']), t(['b'])) !== undefined && one(t(['a']), t(['b'])) === undefined);
  const fixed = (a, b) => { const x = yes(a, R)[0]; return upto(R).find(i => yes(b, i).some(z => z.length === x.length)); };
  ok(p.id, 'the first word of M₁ and no other', N(t(['a', 'aa']), t(['bb'])) !== undefined && fixed(t(['a', 'aa']), t(['bb'])) === undefined); }

{ const p = of('3a-20'), bits = ['0', '1'], inZ = (L, w) => w !== '' && (w[0] === '0') === L(w.slice(1));
  const tries = [w => w === '1', w => count(w, '1') % 2 === 0, w => w === back(w), () => false, () => true];
  ok(p.id, 'of 0w and 1w exactly one is in Z, and it says whether w is in L', tries.every(L => first(bits, w => inZ(L, '0' + w) === L(w) && inZ(L, '1' + w) === !L(w), 8) === undefined));
  ok(p.id, 'the words of the first hint', inZ(tries[0], '01') && !inZ(tries[0], '11') && inZ(tries[0], '10'));
  ok(p.id, 'the complement has ε too', tries.every(L => first(bits, w => !inZ(L, w) === (w !== '' && (w[0] === '0') === !L(w.slice(1))), 8) === p.mistakes[2].word)); }

{ const p = of('3a-21'), D = w => w.includes('b'), g = w => D(w) ? T.run(SEEK, w).steps : 0, by = w => { const n = g(w); return seek.has(w) && seek.get(w) <= n; };
  ok(p.id, 'legal, and halts exactly on the words with b', legal(SEEK) && first(ab, w => seek.has(w) === D(w), 9) === undefined);
  ok(p.id, 'g has a value everywhere and is a limit, and with it the machine decides', first(ab, w => Number.isInteger(g(w)) && by(w) === D(w), 9) === undefined);
  ok(p.id, 'without asking D first there is no value for ε', T.run(SEEK, '').end === 'loop' && p.mistakes[0].word === '');
  ok(p.id, 'n letters a and then b: more than n steps', upto(60).every(n => T.run(SEEK, 'a'.repeat(n) + 'b').steps === n + 2)); }

{ const p = of('3a-22'), decide = (list, w) => { for (const u of list) { if (u === w) return true; if (u.length > w.length + 10) return false; } return null; };
  let good = true;
  for (let i = 0; i < 300; i++) {
    /* An infinite language over {a}, as far as length 60, comes out nearly in order: nobody more than 10 shorter than somebody before. */
    const left = new Set(upTo(['a'], 60).filter(w => rnd() < .6 || w.length > 50)), L = new Set(left), out = [];
    while (left.size) {
      const low = Math.min(...[...left].map(w => w.length)), can = [...left].filter(w => w.length <= low + 10), w = can[int(can.length)];
      out.push(w); left.delete(w); if (rnd() < .3) { const again = out.filter(v => v.length >= Math.max(...out.map(x => x.length)) - 10); out.push(again[int(again.length)]); }
    }
    good &&= out.every((v, k) => out.slice(0, k).every(u => v.length >= u.length - 10)) && upTo(['a'], 40).every(w => decide(out, w) === L.has(w));
  }
  ok(p.id, 'three hundred lists that are nearly in order', good);
  const hasty = (list, w) => { for (const u of list) { if (u === w) return true; if (u.length > w.length) return false; } return null; }, list = ['aa', 'a', ...Array.from({ length: 30 }, (_, i) => 'a'.repeat(i + 3))], L = new Set(list);
  ok(p.id, 'no at the first longer word is wrong first on a', first(['a'], w => hasty(list, w) === L.has(w), 20) === p.mistakes[0].word);
  ok(p.id, 'with L = {a} it waits for ever, first with ε', first(['a'], w => decide(['a'], w) !== null, 5) === p.mistakes[1].word); }

{ const p = of('3a-23'), decide = (list, c, w) => { const n = w.length, k = c(n), seen = new Set(); for (const u of k ? list : []) { if (u.length === n) seen.add(u); if (seen.size === k) return seen.has(w); } return k ? null : false; };
  let good = true;
  for (let i = 0; i < 200; i++) { const L = new Set(some(upTo(ab, 4), rnd())), out = mix([...L, ...some([...L]), ...some([...L])]), c = n => [...L].filter(w => w.length === n).length; good &&= upTo(ab, 4).every(w => decide(out, c, w) === L.has(w)); }
  ok(p.id, 'two hundred lists out of order and with words twice', good);
  const sloppy = (list, k, w) => { const seen = []; for (const u of list) { if (u.length === w.length) seen.push(u); if (seen.length === k(w.length)) break; } return seen.includes(w); }, k = n => n === 1 ? 2 : 0;
  ok(p.id, 'words that come twice counted twice: wrong first on b', first(ab, w => (k(w.length) ? sloppy(['a', 'a', 'b'], k, w) : false) === ab.includes(w), 4) === p.mistakes[0].word);
  const x = 'abbabaababbaabba', P = Array.from({ length: x.length + 1 }, (_, n) => x.slice(0, n)); ok(p.id, '(β) one beginning of each length', P.every((w, n) => w.length === n) && new Set(P).size === P.length); }

{ const p = of('3a-24'), out = ['b', 'b', 'ab', 'b', 'a', 'ab', 'bba', 'aa', 'a', 'bbb'], news = [...new Set(out)], f = k => news[k - 1], g = k => out[k - 1];
  ok(p.id, 'the k-th new word: one to one, and all of them', new Set(upto(news.length).map(f)).size === news.length && out.every(w => upto(news.length).some(k => f(k) === w)));
  /* The first word whose value has been given before. */
  ok(p.id, 'with the words that come twice it is not one to one, first on a', nth(ab, upto(out.length).find(k => upto(k - 1).some(m => g(m) === g(k))) - 1) === p.mistakes[0].word && p.mistakes[0].why.includes('b, b, ab')); }

{ const p = of('3a-25'), small = upTo(ab, 6), decide = (L, f, v) => small.some(w => w.length <= v.length && L.has(w) && f(w) === v);
  let good = true;
  for (let i = 0; i < 80; i++) { const L = new Set(some(upTo(ab, 6))), tail = new Map(small.map(w => [w, nth(ab, int(7))])), f = w => tail.get(w) + w, all = new Set([...L].map(f)); good &&= small.every(v => decide(L, f, v) === all.has(v)); }
  ok(p.id, '(α) eighty functions that never shorten', good);
  const all = new Set(small), twice = w => w + w, real = new Set(small.map(twice)), narrow = v => small.some(w => w.length === v.length && twice(w) === v);
  ok(p.id, '(α) only words of the same length: wrong first on aa', first(ab, v => narrow(v) === real.has(v), 6) === p.mistakes[0].word && all.size > 0);
  const L = upTo(ab, 5).flatMap(w => Array.from({ length: 12 }, (_, t) => [w, t])).filter(([w, t]) => within(seek, w, t)).map(([w, t]) => `${w}#${'a'.repeat(t)}`), f = z => z.split('#')[0], image = new Set(L.map(f));
  ok(p.id, '(β) f(L) = A, for the machine that looks for b', first(ab, w => image.has(w) === w.includes('b'), 5) === undefined); }

/* Lists of languages over {a} as tables: row n says for every m whether aᵐ is in Lₙ. */
const rows = (n, m) => upto(n).map(() => Array.from({ length: m + 1 }, () => rnd() < .5));
{ const p = of('3a-26'); let good = true;
  for (let i = 0; i < 200; i++) { const L = rows(12, 12), B = n => n >= 1 && L[n - 1][n], G = n => n >= 1 && !L[n - 1][n]; good &&= upto(12).every(n => B(n) === L[n - 1][n] && G(n) !== L[n - 1][n] && G(n) === !B(n)) && !B(0) && !G(0); }
  ok(p.id, 'B agrees with every Lₙ on aⁿ, G with none', good); }

{ const p = of('3a-27'); let good = true;
  for (let i = 0; i < 200; i++) { const L = rows(12, 24), C = n => n >= 1 && !L[n - 1][2 * n], C2 = m => m % 2 === 0 && C(m / 2); good &&= upto(12).every(n => C2(2 * n) === !L[n - 1][2 * n]) && !C2(0) && [1, 3, 5].every(m => !C2(m)); }
  ok(p.id, 'C₂ differs from every Lₙ on a²ⁿ', good);
  const L = n => m => n === 1 && m >= 2, C = n => n >= 1 && !L(n)(2 * n);
  ok(p.id, 'the list of the mistake: C = L₁, and no contradiction', Array.from({ length: 60 }, (_, m) => m).every(m => C(m) === L(1)(m)));
  ok(p.id, '«a ∈ C exactly when a ∉ L₁» is false already for a', C(1) !== !L(1)(1) && p.mistakes[0].word === 'a'); }

{ const p = of('3a-28'); let good = true;
  for (let i = 0; i < 200; i++) { const D = rows(15, 15), G = n => n >= 1 && !D[n - 1][n]; good &&= upto(15).every(n => G(n) !== D[n - 1][n]); }
  ok(p.id, 'G is decided by none of the list', good); }

{ const p = of('3a-29'), small = upTo(ab, 3);
  const turns = (a, b, w) => { const x = a.get(w) ?? Infinity, y = b.get(w) ?? Infinity; return x === Infinity && y === Infinity ? null : x <= y; };
  let good = true;
  for (let i = 0; i < 300; i++) { const a = toy(some(small)), b = toy(some(small)), D = w => a.has(w) && b.has(w) ? true : !a.has(w) && !b.has(w) ? false : turns(a, b, w); good &&= small.every(w => D(w) === a.has(w)); }
  ok(p.id, 'three hundred pairs: the machine says whether w is in L₁', good);
  const a = new Map([['a', 5]]), b = new Map([['a', 2], ['b', 1]]);
  ok(p.id, 'only in turns: for ever with ε, and a wrong no with a', first(ab, w => turns(a, b, w) === a.has(w), 3) === p.mistakes[0].word && turns(a, b, 'a') === false); }

{ const p = of('3a-30'); let good = true;
  for (let i = 0; i < 50; i++) {
    const X = new Set(some(Array.from({ length: 60 }, (_, n) => n))), Y = m => m % 2 === 0 || m === 1 || m >= 3 && X.has((m - 3) / 2);
    good &&= Array.from({ length: 60 }, (_, n) => n).every(n => Y(2 * n + 3) === X.has(n)) && Array.from({ length: 100 }, (_, m) => m).every(m => Array.from({ length: m + 1 }, (_, k) => k).some(k => Y(k) && Y(m - k)));
  }
  ok(p.id, 'a²ⁿ⁺³ ∈ Y exactly when aⁿ ∈ X, and Y ◦ Y has every length', good); }

console.log(`${done} checks, ${failed.length} failed`);
for (const line of [...new Set(failed)]) console.log('  ' + line);
process.exitCode = failed.length ? 1 : 0;
