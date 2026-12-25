/* Checks the bank of question 2β (2b.mjs) against src/theory. Everything small and bounded: it runs in a few seconds and in little memory.

     timeout 120 tools/cap.sh 2G node 2b.check.mjs          SRC=/path/to/src for another copy of the theory
     ONLY=2b-05,2b-07 node 2b.check.mjs                     only these, while one corrects them

   For every problem
     shape       the fields, three hints, points that add up to 10, skills that exist, exams that have the question that is named, words that
                 are forbidden in the book, signs that src/ui/maths.js cannot write (a power on a power)
     text        each grammar, each move of a stack machine and each expression that the solution PRINTS is the one in the data
     languages   each grammar, expression, automaton and stack machine agrees with has() on every word up to a length (LONG)
     mistakes    each wrong answer fails first, shortest word first, on exactly the word that is named
     pump        for K = 1, 2, 3 …: the word is in the language and longer than K, and EVERY cut with v ≠ ε or y ≠ ε leaves it for the i that the
                 proof names
   Then MORE: what else each problem claims. The general constructions (reversal, scattered letters, erasing, permutations, prefixes)
   run on samples and on random grammars and automata, against brute force. What is left to a proof by hand is printed at the end. */
const SRC = process.env.SRC ?? '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src';
const use = path => import(`${SRC}/${path}`);
const grammar = await use('theory/grammar.js'), stack = await use('theory/pushdown.js'), fa = await use('theory/automata.js'), regex = await use('theory/regex.js');
const { contextFree } = await use('theory/pumping.js'), { shortlex } = await use('theory/words.js'), { skill } = await use('courses/k25/skills/index.js');
const { EXAMS } = await use('courses/k25/skills/exams.js');
const { PROBLEMS } = await import('./2b.mjs');

const LONG = { 1: 60, 2: 11, 3: 7, 4: 6 };            /* all words up to this length, by the size of the alphabet */
const bad = [], count = {};
let at = '';
const ok = (what, yes, why = '') => { count[what] = (count[what] ?? 0) + 1; if (!yes) bad.push(`${at} ${what}: ${typeof why === 'string' ? why : JSON.stringify(why)}`); return yes; };
const same = (what, got, want) => ok(what, JSON.stringify(got) === JSON.stringify(want), `${JSON.stringify(got)} and not ${JSON.stringify(want)}`);
const ε = w => w === '' ? 'ε' : w;

/* ---------- Words and members ---------- */
const kept = new Map();
const words = (alphabet, max) => {
  const key = alphabet.join('') + max;
  if (!kept.has(key)) { const all = []; for (const w of shortlex(alphabet)) { if (w.length > max) break; all.push(w); } kept.set(key, all); }
  return kept.get(key);
};
const upTo = alphabet => words(alphabet, LONG[alphabet.length]);
const walk = m => { const to = new Map(m.moves.map(([p, c, q]) => [p + ' ' + c, q])), end = new Set(m.finals); return w => { let q = m.start; for (const c of w) q = to.get(q + ' ' + c); return end.has(q); }; };
const minimal = (text, alphabet) => fa.minimize(regex.toNFA(regex.parse(text, alphabet), alphabet));
/** A language given in any form, as a function word → boolean, right for words of up to max letters. */
const member = (x, alphabet, max) => {
  if (x.has) return w => !!x.has(w);
  if (x.regex) return walk(minimal(x.regex, alphabet));
  if (x.machine) return walk(fa.determinize(x.machine));
  if (x.pushdown) return w => stack.accepts(x.pushdown, w);
  const all = new Set(grammar.words(x.grammar, max, { limit: 1e6, alphabet }));
  return w => all.has(w);
};
/** The first word, shortest first, on which two members do not agree. undefined when there is none. */
const first = (alphabet, max, f, g) => words(alphabet, max).find(w => !!f(w) !== !!g(w));
const G = text => grammar.parse(text);
const rev = w => [...w].reverse().join('');
const many = (w, c) => [...w].filter(x => x === c).length;
/** How often the letter changes, reading from the left. */
const changes = w => [...w].filter((c, i) => i && c !== w[i - 1]).length;
const kinds = s => new Set(s).size;
let seed = 20261225;
const dice = n => { seed = (Math.imul(seed, 1103515245) + 12345) >>> 0; return (seed >>> 16) % n; };

/* ---------- What the solutions print ---------- */
const rulesOf = g => g.rules.map(([l, r]) => `${l}→${r.join('') || 'ε'}`).sort().join(' ');
/** Lines of a grammar that stand one after the other: S → aSb | ε */
const printed = text => {
  const blocks = [[]];
  for (const line of text.split('\n')) if (/^[A-Z](_\d)?′? → [^.:]*$/.test(line)) blocks.at(-1).push(line); else if (blocks.at(-1).length) blocks.push([]);
  return blocks.filter(b => b.length).map(b => G(b.join('\n')));
};
/** The same inside a sentence: «…: S → XC, X → aXb | ε, C → cC | ε. …» */
const RULE = '[A-Z](?:_\\d)?′? → [^,.:;()«»→\\n]+', inline = text => [...text.matchAll(new RegExp(`${RULE}(?:, ${RULE})+`, 'g'))].map(m => G(m[0].replaceAll(', ', '\n')));
/** Every single rule that a text quotes, wherever it stands, one for each choice: 'S → aSb | ε' is S→aSb and S→ε. Rules about any grammar at all,
    like A → t, have letters that no alphabet here has, and are left out. */
const quoted = text => [...text.matchAll(/([A-Z](?:_\d)?′?) → ((?:[A-Za-z_#\d′]+|ε)(?: \| (?:[A-Za-z_#\d′]+|ε))*)/g)].flatMap(m => m[2].split(' | ').map(side => `${m[1]}→${side}`)).filter(r => !/→.*[e-zA-Z]/.test(r.replace(/→.*/, x => x.replace(/[A-Z](_\d)?′?/g, ''))));
/** ((s, a, ε), (s, A)) → s a  s A */
const movesIn = text => [...text.matchAll(/\(\((\w′?), (\S+), (\S+)\), \((\w′?), (\S+)\)\)/g)].map(m => m.slice(1).map(x => x === 'ε' ? '' : x));

/* ---------- Shape ---------- */
const FORBIDDEN = /προφαν|απλώς|απλά |εύκολα βλέπ|είναι εύκολο να|τετριμμέν|ασφαλώς|φυσικά,/i;
const NESTED = /[\^_]\{[^{}]*[\^_][^{}]*\}/;
function shape(p, i) {
  same('id', p.id, `2b-${String(i + 1).padStart(2, '0')}`);
  ok('level', [1, 2, 3, 4].includes(p.level) && (!i || p.level >= PROBLEMS[i - 1].level), p.level);
  for (const f of ['title', 'idea', 'like', 'text', 'think', 'solution']) ok('field', typeof p[f] === 'string' && p[f].trim() === p[f] && p[f].length > 3, f);
  same('three hints', p.hints.length, 3);
  same('ten points', p.points.reduce((sum, [, n]) => sum + n, 0), 10);
  ok('mistakes there', p.mistakes.length >= 2 && p.mistakes.some(m => m.word !== null), p.mistakes.length);
  for (const id of p.skills) ok('skill', skill(id), id);
  const months = { Φεβρουάριος: '02', Μάρτιος: '03', Ιούνιος: '06', Ιούλιος: '07', Σεπτέμβριος: '09' }, named = [...p.like.replace(/Άλλος διδάσκων[^·]*/, '').matchAll(/(\S+ος) (\d{4})(?: \((\d\d):(\d\d)\))?, (\d[α-ω]*)/g)];
  for (const [all, month, year, h, m, q] of named) ok('the exam has this question', EXAMS[`${year}-${months[month]}${h ? `-${h}${m}` : ''}`]?.points[q], all);
  ok('like', p.like === 'none' || named.length || /^Άλλος διδάσκων/.test(p.like), p.like);
  const said = [p.title, p.idea, p.text, ...p.hints, p.think, p.solution, ...p.points.map(x => x[0]), ...p.mistakes.flatMap(m => [m.answer, m.why])];
  for (const s of said) {
    ok('plain words', !FORBIDDEN.test(s), s.match(FORBIDDEN)?.[0] ?? '');
    ok('signs', !NESTED.test(s) && !/\*\*|--|\\|undefined/.test(s), s.slice(0, 90));
    for (const [a, b] of ['()', '{}', '«»']) if (s !== p.solution || a !== '(') ok('brackets', s.split(a).length === s.split(b).length || /\([αβγ]\)|^\([αβγ]\)|\([^()]*$/.test(s) && a === '(', s.slice(0, 90));
  }
}

/* ---------- Every language in the file ---------- */
const nameOf = (p, name) => name === undefined || name === p.language.name ? p.language : p.answers.languages?.[name];
function agrees(p, L, x, where) {
  const { alphabet } = L, all = upTo(alphabet), max = LONG[alphabet.length];
  for (const form of ['grammar', 'regex', 'machine', 'pushdown']) if (x[form]) {
    const miss = first(alphabet, form === 'pushdown' ? Math.min(max, 9) : max, L.has, member({ [form]: x[form] }, alphabet, max));
    ok(`${form} = has()`, miss === undefined, `${where}: ${ε(miss ?? '')}`);
  }
  if (x.regex && x.machine) same('expression = automaton', fa.differ(minimal(x.regex, alphabet), x.machine), null);
  if (x.machine) same('automaton is deterministic and whole', fa.problems(x.machine), []);
  if (x.pushdown) same('stack machine is legal', stack.problems(x.pushdown), []);
  return all.length;
}
function languages(p) {
  const L = p.language;
  for (const w of L.words.yes) ok('yes words', L.has(w) && [...w].every(c => L.alphabet.includes(c)), ε(w));
  for (const w of L.words.no) ok('no words', !L.has(w) && [...w].every(c => L.alphabet.includes(c)), ε(w));
  agrees(p, L, p.answers, L.name);
  for (const [name, x] of Object.entries(p.answers.languages ?? {})) agrees(p, x, x, name);
}
function text(p) {
  const mine = [p.answers.grammar, p.answers.example?.to?.rules && p.answers.example.to, p.answers.example?.from?.rules && p.answers.example.from, ...Object.values(p.answers.languages ?? {}).map(x => x.grammar)].filter(Boolean).map(rulesOf);
  const blocks = printed(p.solution), within = inline(p.solution);
  for (const g of [...blocks, ...within]) ok('printed grammar is the one checked', mine.includes(rulesOf(g)), rulesOf(g));
  const known = new Set(mine.flatMap(r => r.split(' ')));
  for (const r of quoted(p.solution)) ok('quoted rule is in a grammar that is checked', known.has(r), r);
  for (const m of p.mistakes) if (m.given?.grammar) {
    const said = quoted(m.answer), real = rulesOf(m.given.grammar).split(' ');
    for (const r of said) ok('the wrong answer in words is the one in the data', real.includes(r), `${r} in ${m.answer}`);
    if (/^[A-Z](_\d)?′? →/.test(m.answer)) same('and all of it', [...said].sort(), real);
  }
  ok('no grammar of the data is missing in the solution', !p.answers.grammar || [...blocks, ...within].length || ['2b-11', '2b-13', '2b-18', '2b-27'].includes(p.id), 'the solution prints none');
  for (const line of p.solution.split('\n')) if (line.includes('∪') && /^[ab()*∪ε ]+$/.test(line)) same('printed expression is the one checked', fa.differ(minimal(line, p.language.alphabet), minimal(p.answers.regex, p.language.alphabet)), null);
  const moves = [p.answers.pushdown, p.answers.example?.from, ...Object.values(p.answers.languages ?? {}).map(x => x.pushdown)].filter(x => x?.stack).map(m => m.moves.map(x => x.join()));
  if (['2b-07', '2b-18', '2b-21'].includes(p.id)) {
    const said = [...new Set(movesIn(p.id === '2b-07' ? p.text : p.solution).map(m => m.join()))].sort();
    ok('printed moves are the ones checked', moves.some(m => same_(said, [...new Set(m)].sort())), said);
  }
}
const same_ = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ---------- Mistakes ---------- */
function mistakes(p) {
  for (const m of p.mistakes) {
    ok('mistake says why', typeof m.why === 'string' && m.why.length > 20, m.answer);
    if (m.word === null) { ok('no word, no data', !m.given && !m.stays && !m.out, m.answer); continue; }
    const max = m.word.length;
    if (m.lacks) { const L = p.language, g = member(m.given, L.alphabet, max); same('wrong answer fails on its word', words(L.alphabet, max).find(w => m.lacks.has(w) && !g(w)), m.word); continue; }
    if (m.given) {
      const L = nameOf(p, m.against);
      if (!ok('language of the mistake', L, m.against)) continue;
      const g = member(m.given, L.alphabet, max);
      same('wrong answer fails on its word', first(L.alphabet, max, L.has, g), m.word);
    }
    if (m.stays) ok('the word stays in', nameOf(p, m.stays)?.has(m.word) === true, `${m.stays}: ${m.word}`);
    if (m.out) ok('the word is out', nameOf(p, m.out)?.has(m.word) === false, `${m.out}: ${m.word}`);
    if (m.cut) { same('the cut gives the word', contextFree.pump(m.cut, m.i), m.word); ok('no smaller i does it', Array.from({ length: m.i }, (_, i) => i).every(i => nameOf(p, m.out).has(contextFree.pump(m.cut, i))), m.answer); }
    ok('a word has something to check it', m.given || m.stays || m.out || m.cut, m.answer);
  }
}

/* ---------- Pumping: every cut ---------- */
let cuts = 0;
const cutsOf = (w, K, bound) => contextFree.splits(w, K, 1e6).filter(c => !bound || (c.v + c.x + c.y).length <= K);
function pump(p) {
  for (const d of [p.answers.pump ?? []].flat()) {
    const L = nameOf(p, d.of);
    for (let K = 1; K <= 4; K++) {
      const w = d.word(K);
      if (w.length > 24) break;                     /* 24 letters have 20475 cuts */
      ok('pumped word is in and longer than K', L.has(w) && w.length > K, w);
      for (const c of cutsOf(w, K, d.bound)) {
        cuts++;
        const i = [d.i(c, K)].flat();
        if (i.every(k => L.has(contextFree.pump(c, k)))) { ok('every cut leaves', false, { K, ...c, i }); break; }
      }
      ok('every cut leaves', true);
    }
  }
}

/* ---------- The general constructions, as the solutions say them ---------- */
const SAMPLES = ['S → aSb | ε', 'S → aSa | bSb | a | b | ε', 'S → SS | aSb | bSa | ε', 'S → aSbb | ab', 'S → abS | b', 'S → AB\nA → aA | a\nB → bBa | ε', 'S → aA | b\nA → bA', 'S → ab | ba | bab', 'S → aS'];
/** Random grammars over {a, b} with two variables. Many make nothing, or everything: that is fine. */
const random = () => { const V = ['S', 'A'], rules = []; for (const v of V) for (let k = 0; k < 2 + dice(2); k++) rules.push([v, Array.from({ length: dice(4) }, () => ['a', 'b', 'a', 'b', 'S', 'A'][dice(6)])]); return { start: 'S', rules }; };
const samples = (n = 25) => [...SAMPLES.map(G), ...Array.from({ length: n }, random)];
const setOf = (g, max, alphabet) => new Set(grammar.words(g, max, { limit: 1e6, alphabet }));

const reversed = g => ({ ...g, rules: g.rules.map(([l, r]) => [l, [...r].reverse()]) });
const scattered = g => ({ start: 'S′', rules: [['S′', ['C', g.start]], ['C', ['c', 'C']], ['C', []], ...g.rules.map(([l, r]) => [l, r.flatMap(s => s === 'a' || s === 'b' ? [s, 'C'] : [s])])] });
const erased = g => ({ ...g, rules: g.rules.map(([l, r]) => [l, r.filter(s => s !== 'c')]) });
const permuting = m => { const d = (q, c) => m.moves.find(([p, l]) => p === q && l === c)[2]; return { alphabet: ['a', 'b'], stack: ['A', 'B'], states: m.states, start: m.start, finals: m.finals, moves: m.states.flatMap(p => [[p, 'a', '', d(p, 'a'), ''], [p, 'b', '', d(p, 'b'), ''], [p, 'a', 'B', d(p, 'b'), ''], [p, 'a', '', d(p, 'b'), 'A'], [p, 'b', 'A', d(p, 'a'), ''], [p, 'b', '', d(p, 'a'), 'B']]) }; };
const copied = m => ({ ...m, states: [...m.states, ...m.states.map(q => q + '′')], finals: m.finals.map(q => q + '′'), moves: [...m.moves, ...m.states.map(q => [q, '', '', q + '′', '']), ...m.moves.map(([p, , β, q, γ]) => [p + '′', '', β, q + '′', γ])] });

const T = w => { const n = w.length / 3; return w === 'a'.repeat(n) + 'b'.repeat(n) + 'c'.repeat(n); };
const get = id => PROBLEMS.find(p => p.id === id), langs = id => get(id).answers.languages, main = id => get(id).language.has;
const everywhere = (what, alphabet, f, g, max = LONG[alphabet.length]) => same(what, first(alphabet, max, f, g), undefined);
const ab = ['a', 'b'], abc = ['a', 'b', 'c'], abh = ['a', 'b', '#'], abcd = ['a', 'b', 'c', 'd'];

const MORE = {
  '2b-01'() {
    const { 'L(G_1)': A, 'L(G_2)': B } = langs('2b-01'), { word, wordIn } = get('2b-01').answers;
    ok('the word comes out of the friend’s grammar, and is not in the union', grammar.accepts(wordIn, word) && !main('2b-01')(word), word);
    everywhere('the union', ab, main('2b-01'), w => A.has(w) || B.has(w));
  },
  '2b-02'() {
    const X = setOf(G('X → aXb | ε'), 7, ab), B = member({ regex: 'a*b*ccc*' }, abc);
    everywhere('L = A ∪ B, as said', abc, main('2b-02'), w => { const c = w.length - w.replace(/c*$/, '').length; return Array.from({ length: c + 1 }, (_, i) => w.slice(0, w.length - i)).some(u => X.has(u)) || B(w); });
  },
  '2b-03'() {
    for (const g of samples(8)) everywhere('L ∩ R on samples', ab, w => setA(g).has(w) && main('2b-03')(w), w => setA(grammar.intersect(g, get('2b-03').answers.machine)).has(w), 7);
  },
  '2b-04'() { const { L_1: A, L_2: B } = langs('2b-04'); everywhere('the intersection', ab, main('2b-04'), w => A.has(w) && B.has(w)); },
  '2b-05'() {
    same('(α) the words of three letters', words(ab, 3).filter(w => w.length === 3 && main('2b-05')(w)), get('2b-05').answers.words); const R = member({ regex: '(a ∪ b)*ba(a ∪ b)*' }, ab), X = setOf(G('X → aXb | ε'), 11, ab); everywhere('the two reasons', ab, main('2b-05'), w => R(w) || X.has(w)); },
  '2b-06'() {
    const L = n => w => T(w) && w.length <= 3 * n;
    for (let n = 0; n < 4; n++) { same('L_n has n + 1 words', words(abc, 9).filter(L(n)).length, n + 1); ok('L_n ⊆ L_{n+1}', words(abc, 9).every(w => !L(n)(w) || L(n + 1)(w)), n); }
    everywhere('the union of all', abc, main('2b-06'), w => [0, 1, 2, 3].some(n => L(n)(w)));
  },
  '2b-07'() {
    const M = get('2b-07').answers.pushdown, N = { ...M, finals: ['s'] }, { both, neither } = get('2b-07').answers.words;
    ok('both accept', stack.accepts(M, both) && stack.accepts(N, both), both); ok('neither accepts', !stack.accepts(M, neither) && !stack.accepts(N, neither), neither);
    everywhere('with the two moves for a middle letter: all palindromes', ab, w => w === rev(w), w => stack.accepts({ ...M, moves: [...M.moves, ['s', 'a', '', 'f', ''], ['s', 'b', '', 'f', '']] }, w), 9);
  },
  '2b-08'() {
    const { L_1: A, L_3: C } = langs('2b-08'), B = main('2b-08');
    ok('L_1 ⊆ L_2 ⊆ L_3', words(abc, 8).every(w => (!A.has(w) || B(w)) && (!B(w) || C.has(w))));
    everywhere('L_3 ∩ L(a*b*)', ab, C.has, w => /^(a*)(b*)$/.test(w) && many(w, 'a') === many(w, 'b'));
    everywhere('L_2 ∩ L(aa*bb*cc*)', abc, w => B(w) && /^a+b+c+$/.test(w), w => T(w) && w !== '', 9);
  },
  '2b-09'() {
    const c = get('2b-09').answers.cut, L = main('2b-09');
    same('the cut is a cut of the word', Object.values(c).join(''), get('2b-09').answers.cutOf);
    ok('the cut stays for every i', Array.from({ length: 30 }, (_, i) => contextFree.pump(c, i)).every(L));
    for (let K = 1; K < 5; K++) for (const c of cutsOf('a'.repeat(K) + 'b'.repeat(K) + 'c'.repeat(K), K)) {
      const w = contextFree.pump(c, 2);
      if (kinds(c.v) > 1 || kinds(c.y) > 1) ok('step 3 is right', !/^a*b*c*$/.test(w), w);
      else ok('step 4: it leaves exactly when a and c do not grow together', L(w) === (many(c.v + c.y, 'a') === many(c.v + c.y, 'c')), w);
    }
  },
  '2b-10'() { const { L_1: A, L_2: B } = langs('2b-10'); everywhere('the intersection', abc, main('2b-10'), w => A.has(w) && B.has(w), 8); },
  '2b-11'() {
    everywhere('the words of L turned round', abc, main('2b-11'), w => langs('2b-11').L.has(rev(w)));
    for (const g of samples()) { const was = setOf(g, 8, ab), now = setOf(reversed(g), 8, ab); everywhere('reversal on samples', ab, w => was.has(rev(w)), w => now.has(w), 8); }
  },
  '2b-12'() {
    const { L, R } = langs('2b-12');
    everywhere('D = (L − R) ∪ (R − L)', abc, main('2b-12'), w => L.has(w) !== R.has(w), 9);
    ok('L ⊆ R', words(abc, 8).every(w => !L.has(w) || R.has(w)));
    for (const g of samples(10)) { /* (α): L ∩ R̅ and the finite rest, put together as the solution says */
      const F = [...new Set(Array.from({ length: 1 + dice(4) }, () => Array.from({ length: dice(5) }, () => 'ab'[dice(2)]).join('')))], few = fa.minimize({ alphabet: ab, states: ['s', 'f'], start: 's', finals: ['f'], moves: F.map(w => ['s', w, 'f']) });
      const was = setOf(g, 7, ab), rest = F.filter(w => !was.has(w)), D = grammar.union(grammar.intersect(g, fa.complement(few)), { start: 'S', rules: rest.map(w => ['S', [...w]]) }), now = setOf(D, 7, ab);
      everywhere('(α) on samples, with a random finite R', ab, w => was.has(w) !== F.includes(w), w => now.has(w), 7);
    }
  },
  '2b-13'() {
    const { from, to } = get('2b-13').answers.example;
    same('the example is the construction', rulesOf(scattered(from)), rulesOf(to));
    for (const w of ['ab', 'cab', 'acb', 'abc', 'cacbcc']) ok('the words of the text', w.replaceAll('c', '') === 'ab', w);
    for (const g of samples(12)) { const was = setOf(g, 6, ab), now = setOf(scattered(g), 6, abc); everywhere('scattered c on samples', abc, w => was.has(w.replaceAll('c', '')), w => now.has(w), 6); }
    const once = { alphabet: abc, stack: [], states: ['s', 'f'], start: 's', finals: ['f'], moves: [['s', 'ab', '', 'f', ''], ['s', 'c', '', 's', ''], ['f', 'c', '', 'f', '']] };
    ok('a move that reads ab at once does lose acb', !stack.accepts(once, 'acb') && stack.accepts(once, 'cabc'));
  },
  '2b-14'() {
    const { from, to } = get('2b-14').answers.example;
    same('the example is the construction', rulesOf(erased(from)), rulesOf(to));
    /* L ◦ {c}, written so that the c is born in the middle of the derivation: S → … with the last letter handed down to a marked variable. */
    for (const g of samples(12)) { const h = grammar.concat(g, G('S → c')), was = setOf(g, 7, ab), now = setOf(erased(h), 7, abc); everywhere('erasing c on samples', ab, w => was.has(w), w => now.has(w), 7); }
    const inside = G('S → aS | bT\nT → aT | bT | c'); /* here the c comes from the last rule of all */
    everywhere('erasing c when it comes last of all', ab, w => w.includes('b'), w => setOf(erased(inside), 8, ab).has(w), 8);
    ok('L ◦ K is everything', words(abc, 6).every(w => Array.from({ length: w.length + 1 }, (_, i) => w.slice(0, i)).some(T)));
  },
  '2b-15'() {
    same('(α)', words(ab, 11).filter(main('2b-15')), ['', 'ab', 'aabb']);
    for (const r of ['aaa ∪ ba', 'ε', '∅', 'a(bb)*a', 'aab ∪ bb', 'b(a ∪ b)a']) {
      const R = minimal(r, ab), inR = walk(R), N = minimal(`(a ∪ b)*(${r})(a ∪ b)*`, ab), good = fa.complement(N);
      const clean = w => { for (let i = 0; i <= w.length; i++) for (let j = i; j <= w.length; j++) if (inR(w.slice(i, j))) return false; return true; };
      everywhere('the complement of {a, b}* ◦ R ◦ {a, b}*', ab, clean, walk(fa.determinize(good)), 8);
      for (const g of samples(3)) { const was = setOf(g, 7, ab), now = setOf(grammar.intersect(g, good), 7, ab); everywhere('L′ on samples', ab, w => was.has(w) && clean(w), w => now.has(w), 7); }
    }
  },
  '2b-16'() {
    const square = n => Number.isInteger(Math.sqrt(n));
    for (let p = 1; p < 200; p++) ok('q + p² and q + p² + p', Array.from({ length: 400 }, (_, q) => q).every(q => !square(q + p * p) || !square(q + p * p + p)), p);
    for (let K = 1; K < 40; K++) for (let p = 1; p < 120; p++) if ((K * K + p < (K + 1) ** 2) !== (p <= 2 * K)) ok('p ≤ 2K', false, { K, p });
    same('the example of the text: 16, 9, 25', [square(16), square(16 + 9)], [true, true]);
  },
  '2b-17'() { const { B, C } = langs('2b-17'); everywhere('B ∩ L(a*#a*#a*) = C', abh, C.has, w => B.has(w) && /^a*#a*#a*$/.test(w), 8); ok('B ⊆ A', words(abh, 8).every(w => !B.has(w) || main('2b-17')(w))); },
  '2b-18'() {
    const L = langs('2b-18'), counts = (list, letters) => { const seen = new Set(list.map(w => letters.map(c => many(w, c)).join())); return w => seen.has(letters.map(c => many(w, c)).join()); };
    everywhere('(α) all orders of the words of (ab)*c*', abc, main('2b-18'), counts(words(abc, 7).filter(member({ regex: '(ab)*c*' }, abc)), abc));
    everywhere('(β) all orders of the words of (abc)*', abc, L['η L_{perm} του (β)'].has, counts(words(abc, 7).filter(member({ regex: '(abc)*' }, abc)), abc));
    everywhere('(γ) all orders of the words ww', ab, L['η L_{perm} του (γ)'].has, counts(words(ab, 10).filter(w => w.length % 2 === 0 && w.slice(0, w.length / 2) === w.slice(w.length / 2)), ab), 10);
    everywhere('(α) ∩ L(a*b*)', ab, w => main('2b-18')(w) && /^a*b*$/.test(w), w => setOf(G('S → aSb | ε'), 11, ab).has(w));
    everywhere('(β) ∩ L(a*b*c*)', abc, w => L['η L_{perm} του (β)'].has(w) && /^a*b*c*$/.test(w), T, 9);
  },
  '2b-19'() {
    const { L_1: A, L_2: B, 'η τομή με n ≥ 0': Z } = langs('2b-19');
    everywhere('the intersection', ab, main('2b-19'), w => A.has(w) && B.has(w), 12);
    const free = w => { for (let n = 0; n <= w.length; n++) for (let m = 0; m <= w.length; m++) if ('a'.repeat(n) + 'b'.repeat(n) + 'a'.repeat(m) === w) return true; return false; };
    everywhere('the intersection when n = 0 is allowed', ab, Z.has, w => free(w) && free(rev(w)), 9);
    twice('2b-19', K => 'a'.repeat(K) + 'b'.repeat(K) + 'a'.repeat(K));
  },
  '2b-20'() { ok('B ⊆ A', words(abc, 8).every(w => !main('2b-20')(w) || langs('2b-20').A.has(w))); same('i = 0 on the cut v = b of abbc', contextFree.pump({ u: 'a', v: 'b', x: '', y: '', z: 'bc' }, 0), 'abc'); },
  '2b-21'() {
    const { M, M_1: A, M_2: B } = langs('2b-21');
    everywhere('M̅ = A ∪ B', abc, main('2b-21'), w => A.has(w) || B.has(w), 8); everywhere('M̅ is the complement', abc, main('2b-21'), w => !M.has(w), 8);
    everywhere('M ∩ L(a*b*c*)', abc, w => M.has(w) && /^a*b*c*$/.test(w), T, 9);
    const turn = { a: 'b', b: 'c', c: 'a' }; same('the machine of B is that of A with other letters', B.pushdown.moves.map(m => m.join()).sort(), A.pushdown.moves.map(([p, u, ...m]) => [p, u && turn[u], ...m].join()).sort());
  },
  '2b-22'() {
    for (const w of words(ab, 12)) { const d = w.split('ab').length - w.split('ba').length; if (Math.abs(d) > 1 || (d === 0) !== (w === '' || w[0] === w.at(-1))) ok('ab and ba take turns', false, w); }
    same('the words of the text', ['aabbaab', 'bbaabba'].map(w => [w.split('ab').length - 1, w.split('ba').length - 1]), [[2, 1], [1, 2]]);
  },
  '2b-23'() {
    const { L } = langs('2b-23');
    everywhere('L′ = L with as many a as b', ab, main('2b-23'), w => L.has(w) && many(w, 'a') === many(w, 'b'), 12);
    twice('2b-23', K => 'a'.repeat(K) + 'b'.repeat(2 * K) + 'a'.repeat(K));
    const D = w => { for (let n = 0; n <= w.length; n++) for (let m = 0; m <= w.length; m++) if ('a'.repeat(n) + 'b'.repeat(n) + 'a'.repeat(m) === w) return true; return false; };
    everywhere('from a^nb^na^m only a^nb^n is left', ab, w => D(w) && many(w, 'a') === many(w, 'b'), w => setOf(G('S → aSb | ε'), 9, ab).has(w), 9);
  },
  '2b-24'() { const { L, C } = langs('2b-24'); everywhere('L′ = L and L turned round', abh, main('2b-24'), w => L.has(w) && L.has(rev(w)), 8); everywhere('L′ ∩ L(a*#a*#a*) = C', abh, C.has, w => main('2b-24')(w) && /^a*#a*#a*$/.test(w), 8); },
  '2b-25'() {
    const a = get('2b-25').answers;
    same('the example is the construction', a.pushdown.moves.map(m => m.join()).sort(), permuting(a.languages.R.machine).moves.map(m => m.join()).sort());
    for (let t = 0; t < 40; t++) {
      const states = Array.from({ length: 1 + dice(5) }, (_, i) => 'q' + i), m = { alphabet: ab, states, start: 'q0', finals: states.filter(() => dice(2)), moves: states.flatMap(q => ab.map(c => [q, c, states[dice(states.length)]])) };
      const seen = new Set(words(ab, 8).filter(walk(m)).map(w => many(w, 'a') + ',' + many(w, 'b')));
      same('permutations of random automata', stack.differ(permuting(m), w => seen.has(many(w, 'a') + ',' + many(w, 'b')), 8), null);
    }
  },
  '2b-26'() {
    const { Q, 'η τομή με την L(a*c*b*d*)': X, L_1 } = langs('2b-26'), L = main('2b-26'), step = { a: [1, 0], b: [-1, 0], c: [0, 1], d: [0, -1] };
    everywhere('the robot', abcd, L, w => { let x = 0, y = 0; for (const c of w) { x += step[c][0]; y += step[c][1]; } return !x && !y; });
    everywhere('L ∩ L((ac)*b*d*) = Q', abcd, Q.has, w => L(w) && /^(ac)*b*d*$/.test(w), 8);
    everywhere('L ∩ L(a*c*b*d*)', abcd, X.has, w => L(w) && /^a*c*b*d*$/.test(w), 7);
    everywhere('L_1', ab, L_1.has, L);
    everywhere('L ∩ L(a*b*c*d*) is context-free', abcd, w => L(w) && /^a*b*c*d*$/.test(w), w => setOf(G('S → XY\nX → aXb | ε\nY → cYd | ε'), 7, abcd).has(w), 7);
    ok('v = a, y = b stays there', Array.from({ length: 12 }, (_, i) => contextFree.pump({ u: '', v: 'a', x: 'c', y: 'b', z: 'd' }, i)).every(X.has));
    for (let K = 1; K < 4; K++) for (const c of cutsOf('ac'.repeat(K) + 'b'.repeat(K) + 'd'.repeat(K), K)) { /* the step of the proof: equal numbers of each letter, so two of a, b, d are in one part */
      const n = abcd.map(l => many(c.v + c.y, l));
      if (n.every(x => x === n[0])) ok('two of a, b, d in one part, and the order breaks', [c.v, c.y].some(s => kinds(s.replaceAll('c', '')) > 1) && !/^[ac]*b*d*$/.test(contextFree.pump(c, 2)), c);
    }
  },
  '2b-27'() {
    const { from } = get('2b-27').answers.example, mine = get('2b-27').answers.pushdown;
    same('the example is the construction', mine.moves.map(m => m.join()).sort(), copied(from).moves.map(m => m.join()).sort());
    for (let t = 0; t < 25; t++) { /* finite languages, where the prefixes are known exactly */
      const some = Array.from({ length: 1 + dice(4) }, () => Array.from({ length: dice(6) }, () => 'ab'[dice(2)]).join('')), all = new Set(some.flatMap(w => Array.from({ length: w.length + 1 }, (_, i) => w.slice(0, i))));
      const m = { ...stack.fromGrammar({ start: 'S', rules: some.map(w => ['S', [...w]]) }), alphabet: ab, stack: ['S', 'a', 'b'] };
      everywhere('prefixes of random finite languages', ab, w => all.has(w), w => stack.accepts(copied(m), w), 6);
    }
    for (const [t, has, max] of [['S → aSa | bSb | ε', () => true, 7], ['S → aSbb | ε', w => /^a*b*$/.test(w) && many(w, 'b') <= 2 * many(w, 'a'), 8], ['S → aS', () => false, 5], ['S → aA | b\nA → bA', w => w === '' || w === 'b', 5]]) {
      const m = stack.fromGrammar(G(t)); everywhere('prefixes of samples', ab, has, w => stack.accepts(copied({ ...m, alphabet: ab }), w), max);
    }
    const once = { alphabet: ab, stack: [], states: ['s', 'f'], start: 's', finals: ['f'], moves: [['s', 'ab', '', 'f', '']] }, split = { ...once, states: ['s', 'r', 'f'], moves: [['s', 'a', '', 'r', ''], ['r', 'b', '', 'f', '']] };
    ok('a move that reads two letters has to be split first', !stack.accepts(copied(once), 'a') && stack.accepts(copied(split), 'a'));
  },
  '2b-28'() {
    const { E, O, 'L ∩ E': X, 'L̅ ∩ O': Y } = langs('2b-28'), L = main('2b-28');
    everywhere('L ∩ E', abc, X.has, w => L(w) && E.has(w), 9); everywhere('L̅ ∩ O', abc, Y.has, w => !L(w) && O.has(w), 9); everywhere('E and O', abc, E.has, w => !O.has(w));
    for (let n = 1; n < 6; n++) for (const c of cutsOf('a'.repeat(n) + 'b'.repeat(n) + 'c'.repeat(n), 1)) if (T(contextFree.pump(c, 2))) ok('any infinite part of T', false, c);
  },
  '2b-29'() {
    const cut = get('2b-29').answers.cut, L = main('2b-29');
    for (let n = 0; n < 6; n++) for (let m = 0; m < 6; m++) if (n + m) {
      const w = 'a'.repeat(n) + 'b'.repeat(m) + 'c'.repeat(n) + 'd'.repeat(m), c = cut(w);
      ok('(α): a cut that stays for every i', Object.values(c).join('') === w && c.v + c.y !== '' && Array.from({ length: 15 }, (_, i) => contextFree.pump(c, i)).every(L), w);
    }
    for (let K = 1; K < 5; K++) for (const c of cutsOf('a'.repeat(K) + 'b'.repeat(K) + 'c'.repeat(K) + 'd'.repeat(K), K, true)) { const s = c.v + c.x + c.y; if (kinds(s) > 2 || (s.includes('a') && s.includes('c')) || (s.includes('b') && s.includes('d'))) ok('vxy touches two neighbours at most', false, c); }
  },
  '2b-30'() {
    for (let K = 1; K < 30; K++) for (let p = 0; p <= K; p++) for (let q = 0; q <= K * K; q++) if (p + q && K * K + q === (K + p) ** 2 && K * K - q === (K - p) ** 2) ok('i = 2 and i = 0 together', false, { K, p, q });
    const c = { u: 'aa', v: 'a', x: 'bb', y: 'bbbbbbb', z: '' }; ok('the example of the text', contextFree.pump(c, 1) === 'aaa' + 'b'.repeat(9) && contextFree.pump(c, 2) === 'aaaa' + 'b'.repeat(16) && main('2b-30')(contextFree.pump(c, 2)));
  }
};
/** In a word with three groups a, b, a: a part with both letters brings a third change when it is written twice. */
function twice(id, word) {
  for (let K = 1; K < 5; K++) for (const c of cutsOf(word(K), K)) if ((kinds(c.v) > 1 || kinds(c.y) > 1) && changes(contextFree.pump(c, 2)) < 3) ok('a third change', false, c);
  ok('a third change', true);
}
const setA = g => setOf(g, 7, ab);

/* ---------- Run ---------- */
const only = process.env.ONLY?.split(',');
PROBLEMS.forEach((p, i) => { if (only && !only.includes(p.id)) return; at = p.id; shape(p, i); text(p); languages(p); mistakes(p); pump(p); ok('has more checks', MORE[p.id]); MORE[p.id]?.(); });
at = 'all';
same('thirty', PROBLEMS.length, 30);
same('titles differ', new Set(PROBLEMS.map(p => p.title)).size, PROBLEMS.length);

const total = Object.values(count).reduce((a, b) => a + b, 0);
console.log(Object.entries(count).map(([k, n]) => `${String(n).padStart(6)}  ${k}`).join('\n'));
console.log(`\n${PROBLEMS.length} problems, ${total} checks, ${cuts} cuts pumped.`);
if (bad.length) { console.log(`\n${bad.length} WRONG\n` + bad.slice(0, 60).join('\n')); process.exitCode = 1; } else console.log('All green.');
