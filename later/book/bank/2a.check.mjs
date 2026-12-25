/* Checks everything in 2a.mjs that a machine can check, against src/theory of the project. Nothing is printed for what is right.

     timeout 120 tools/cap.sh 2G node 2a.check.mjs            all of it, about 10 seconds
     REPO=/path/to/repo node 2a.check.mjs                     when the project is not where this file expects it
     node 2a.check.mjs 2a-34                                  only one problem

   What is held against what:
     shape       fields, order of the levels, three hints, 15 points, ids of the skill map, the exam in `like` really has that question
     language    the words that belong and those that do not, the first words of the language. SAID: the set of the statement, built a second time from
                 its formula instead of tested, is the same as has()
     answers     every grammar, stack machine, expression and automaton against has() on every word up to LONG letters, and against each other
     mistakes    the wrong answer fails first, in the order of the alphabet, on exactly the word that is written there
     PARTS       what a solution claims about each variable («από το X παράγονται ακριβώς …»), on every word up to LONG letters
     RECIPES     what a solution does to make an arbitrary word of L. Followed to the letter for every word up to LONG letters
     RUNS        the same for stack machines: the run that the proof describes accepts, and what the stack is said to hold is true in every
                 configuration that can be reached
     texts       every derivation S ⇒ … and every run (s, …) ⊢ … that is written somewhere is legal step by step. Rules, moves, V, Σ, K, Γ, F in the
                 solution are those of the data. TRIED: attempts that `think` rejects, and the word it rejects them with
     proofs      for each n up to 7 and each cut that the theorem allows, the pumped word is out for the i that the proof names
     apart       no two problems have the same language, and none is in src/theory/languages.js or in the practice of the game, not even with other letters
   What it cannot hold is the reasoning between the steps. That was proved twice by hand (see the notes of whoever wrote this part). */
import { PROBLEMS } from './2a.mjs';

const REPO = process.env.REPO ?? new URL('../../w/book', import.meta.url).pathname, load = path => import(`${REPO}/src/${path}`);
const [G, P, R, A, W, D, languages, skills, exams, grams] = await Promise.all(['theory/grammar.js', 'theory/pushdown.js', 'theory/regex.js', 'theory/automata.js', 'theory/words.js',
  'theory/pumping.js', 'theory/languages.js', 'courses/k25/skills/index.js', 'courses/k25/skills/exams.js', 'courses/k25/practice/grams.js'].map(load));

const only = process.argv[2], list = PROBLEMS.filter(p => !only || p.id === only), wrong = [];
let done = 0;
const ok = (id, good, say) => { done++; if (!good) wrong.push(`${id}: ${say}`); return !!good; };
const ε = w => w === '' ? 'ε' : w, LONG = { 1: 30, 2: 12, 3: 9, 4: 7 }, ROOM = { limit: 1 << 24 };
const count = (w, c) => [...w].filter(x => x === c).length, reverse = w => [...w].reverse().join('');
const blocks = (order, good = () => true) => w => { let at = 0; const n = [...order].map(c => { const from = at; while (w[at] === c) at++; return at - from; }); return at === w.length && good(...n); };
const sides = good => w => { const [u, v, more] = w.split('#'); return v !== undefined && more === undefined && good(u, v); };
const grammar = text => G.parse(text.replace(/,\s+(?=[A-Z] → )/g, '\n'), [...new Set(text.replace(/[A-Z] →|\| |ε|\s|,(?=\s)|[A-Z]/g, ''))]);
/** Every word of the alphabet with up to n letters, made once. */
const kept = new Map(), upTo = (alphabet, n) => { const key = alphabet.join('') + n; if (!kept.has(key)) kept.set(key, W.upTo(alphabet, n, 1e7)); return kept.get(key); };

/** The first word on which two descriptions differ, null when there is none up to n letters. A description: grammar, stack machine, automaton, expression as text, function. */
function apart(x, has, alphabet, n = LONG[alphabet.length]) {
  const d = x.rules ? G.differ(x, has, n, { ...ROOM, alphabet }) : x.stack ? P.differ(x, has, n, { ...ROOM, alphabet }) : null;
  if (d) return d.word === null ? { word: '?', a: null } : d;
  if (x.rules || x.stack) return null;
  const inside = typeof x === 'string' ? (m => w => A.accepts(m, w))(A.minimize(R.toNFA(R.parse(x, alphabet), alphabet))) : x.moves ? w => A.accepts(x, w) : x;
  for (const word of upTo(alphabet, n)) if (!!inside(word) !== !!has(word)) return { word, a: !!inside(word), b: !!has(word) };
  return null;
}
const same = (x, y) => JSON.stringify([...x].sort()) === JSON.stringify([...y].sort());
const ruleTexts = g => g.rules.map(([left, side]) => `${left} → ${side.join('') || 'ε'}`), moveText = ([p, u, off, q, on]) => `((${p}, ${ε(u)}, ${ε(off)}), (${q}, ${ε(on)}))`;

/* ---------- What the solutions claim ---------- */

const anbn = blocks('ab', (n, m) => n === m), any = letters => w => [...w].every(c => letters.includes(c)), balance = w => count(w, 'a') - count(w, 'b'), mod3 = n => ((n % 3) + 3) % 3;
const noAA = w => w === reverse(w) && !w.includes('aa');
const PARTS = {
  '2a-04': { X: blocks('ab', (n, m) => n === m && n > 0), C: blocks('c', m => m % 2 === 0) },
  '2a-05': { T: any('cd') },
  '2a-06': { A: any('a') },
  '2a-10': { T: w => { const [x, y, more] = w.split('='); return y !== undefined && more === undefined && /^1+$/.test(x) && x === y; } },
  '2a-11': { X: blocks('bc', (n, m) => n === m) },
  '2a-14': { D: w => w === '0' || w === '1' },
  '2a-15': { X: sides((u, v) => v === reverse(u) && u.endsWith('b')) },
  '2a-17': { A: () => false, B: () => false },
  '2a-20': { X: anbn, B: any('b'), Y: blocks('bc', (n, m) => n === m) },
  '2a-21': { A: w => w !== '' && any('a')(w), B: any('b'), C: w => w !== '' && any('c')(w) },
  '2a-22': { X: anbn, C: any('c'), B: any('b'), Y: blocks('abc', (i, j, k) => i === k) },
  '2a-24': { C: w => w !== '' && any('c')(w) },
  '2a-26': { T: any('ab') },
  '2a-27': { X: anbn },
  /* From A the word so far has remainder 1, so what is still to come must bring it back to 0. */
  '2a-28': { A: w => mod3(1 + balance(w)) === 0, B: w => mod3(2 + balance(w)) === 0 },
  '2a-29': { E: w => balance(w) === 0 },
  '2a-30': { T: () => false, R: () => false },
  '2a-33': { X: blocks('abc', (p, q, k) => k === p + q), Y: blocks('bcd', (j, q, p) => j === p + q), Z: blocks('bc', (n, m) => n === m) },
  '2a-34': { X: anbn, Y: blocks('bc', (n, m) => n === m), B: w => w !== '' && any('b')(w), C: any('c'), P: blocks('ab', (i, j) => i > j), W: blocks('bc', (r, k) => r < k) },
  '2a-36': { X: blocks('a', n => n % 4 === 0), B: any('b'), A: any('a'), Y: blocks('b', n => n % 4 === 0), E: blocks('a', n => n % 2 === 0), F: blocks('b', n => n % 2 === 0) },
  '2a-37': { X: w => noAA(w) && w.startsWith('b') },
  '2a-39': { D: w => w === '0' || w === '1', U: any('01') },
  '2a-40': { T: any('ab'), X: blocks('ab', (n, m) => m > 2 * n), Y: blocks('ab', (n, m) => m < 2 * n) }
};

/* How a solution makes a word of L. Either the rules in the order in which they are used, each on the first such variable, or, where the proof is
   an induction, one step: [rule, the word that each of its variables must make]. These words must be shorter and must be in what is claimed. */
const n = (w, c) => count(w, c), times = (k, rule) => { if (!Number.isInteger(k) || k < 0) throw Error(`${k} times ${rule}`); return Array(k).fill(rule); };
const letters = (w, X, end = 'ε') => [...[...w].map(c => `${X} → ${c}${X}`), `${X} → ${end}`];
const pairs = (w, X, stop) => [...[...w].map(c => `${X} → ${c}${X}${c}`), stop];
const zero = w => { let d = 0; for (let i = 0; i < w.length; i++) if (!(d += w[i] === 'a' ? 1 : w[i] === 'b' ? -1 : 0)) return i + 1; return -1; }; /* where the balance is 0 again for the first time */
const RECIPES = {
  '2a-01': w => [...times(n(w, 'a'), 'S → aSb'), 'S → bb'],
  '2a-02': w => [...times(n(w, 'a'), 'S → aSbb'), 'S → c'],
  '2a-03': w => [...times(n(w, '0') / 2 - 1, 'S → 00S111'), 'S → 00111'],
  '2a-04': w => ['S → XC', ...times(n(w, 'a') - 1, 'X → aXb'), 'X → ab', ...times(n(w, 'c') / 2, 'C → ccC'), 'C → ε'],
  '2a-05': w => [...times(n(w, 'a'), 'S → aSb'), 'S → T', ...letters(w.replace(/[ab]/g, ''), 'T')],
  '2a-06': w => ['S → AbAbA', ...w.split('b').flatMap(x => letters(x, 'A'))],
  '2a-07': w => { const half = (w.length - 1) / 2; return pairs(w.slice(0, half), 'S', `S → ${w[half]}`); },
  '2a-08': w => { const u = w.split('c')[0]; return [...[...u].map(c => `S → ${c}Sd`), 'S → c']; },
  '2a-09': w => [...times(n(w, 'b'), 'S → aSb'), ...times(n(w, 'a') - n(w, 'b') - 2, 'S → aS'), 'S → aa'],
  '2a-10': w => { const [x, y] = w.split(/[+=]/); return [...times(x.length - 1, 'S → 1S1'), 'S → 1+T1', ...times(y.length - 1, 'T → 1T1'), 'T → 1=1']; },
  '2a-11': w => [...times(n(w, 'a'), 'S → aScc'), 'S → X', ...times(n(w, 'b'), 'X → bXc'), 'X → ε'],
  '2a-12': w => { const k = w.length, q = k % 2, p = (k - 3 * q) / 2; return [...times(p, 'S → aaS'), ...times(q, 'S → aaaS'), 'S → ε']; },
  '2a-13': w => [...times(n(w, 'b'), 'S → aaSb'), ...times(n(w, 'a') - 2 * n(w, 'b'), 'S → aS'), 'S → ε'],
  '2a-14': w => { const [u] = w.split('#'); return [...times(u.length, 'S → DSDD'), 'S → #', ...[...w.replace('#', '')].map(c => `D → ${c}`)]; },
  '2a-15': w => { const [u] = w.split('#'); return ['S → aXa', ...pairs(u.slice(1, -1), 'X', 'X → b#b')]; },
  '2a-16': (X, w) => {
    if (!w) return ['S → ε'];
    let open = 0, at = 0;
    for (; at < w.length; at++) if ('[<'.includes(w[at])) open++; else if (!--open) break;
    /* w = [x]y with S ⇒ SS ⇒ [S]S. When y = ε the first step is not needed. */
    const x = w.slice(1, at), y = w.slice(at + 1);
    return y ? ['S → SS', w.slice(0, at + 1), y] : [`S → ${w[0]}S${w.at(-1)}`, x];
  },
  '2a-18': w => { const half = Math.floor(w.length / 2); return pairs(w.slice(0, half), 'S', w.length % 2 ? `S → ${w[half]}` : 'S → ε'); },
  '2a-19': (X, w) => {
    if (!w || w === 'c') return [`S → ${ε(w)}`];
    const cut = zero(w);
    return cut < w.length ? ['S → SS', w.slice(0, cut), w.slice(cut)] : [`S → ${w[0]}S${w.at(-1)}`, w.slice(1, -1)];
  },
  '2a-20': w => { const [i, j, k] = [n(w, 'a'), n(w, 'b'), n(w, 'c')]; return ['S → XBY', ...times(i, 'X → aXb'), 'X → ε', ...times(j - i - k, 'B → bB'), 'B → ε', ...times(k, 'Y → bYc'), 'Y → ε']; },
  '2a-21': w => {
    const [i, j, k] = [n(w, 'a'), n(w, 'b'), n(w, 'c')], B = [...times(j, 'B → bB'), 'B → ε'];
    return i > k ? [...times(k, 'S → aSc'), 'S → AB', ...times(i - k - 1, 'A → aA'), 'A → a', ...B] : [...times(i, 'S → aSc'), 'S → BC', ...B, ...times(k - i - 1, 'C → cC'), 'C → c'];
  },
  '2a-22': w => {
    const [i, j, k] = [n(w, 'a'), n(w, 'b'), n(w, 'c')];
    return i === j ? ['S → XC', ...times(i, 'X → aXb'), 'X → ε', ...times(k, 'C → cC'), 'C → ε'] : ['S → Y', ...times(i, 'Y → aYc'), 'Y → B', ...times(j, 'B → bB'), 'B → ε'];
  },
  '2a-23': w => { const m = n(w, 'a'), b = n(w, 'b'), k = Math.floor(m / 2); return [...times(k, 'S → aaSb'), ...times(b - 1 - k, 'S → Sb'), m % 2 ? 'S → ab' : 'S → b']; },
  '2a-24': w => [...times(w.indexOf('c') / 2, 'S → abSbaba'), 'S → C', ...times(n(w, 'c') - 1, 'C → cC'), 'C → c'],
  '2a-25': (X, w) => w === '#' ? ['S → #'] : w[0] === '1' ? ['S → 1S', w.slice(1)] : w.at(-1) === '0' ? ['S → S0', w.slice(0, -1)] : ['S → 0S1', w.slice(1, -1)],
  '2a-26': w => [`S → ${w[0]}T${w[0]}`, ...letters(w.slice(1, -1), 'T')],
  '2a-27': w => { const x = w.split('c'); return x.flatMap((v, i) => [i < x.length - 1 ? 'S → XcS' : 'S → X', ...times(v.length / 2, 'X → aXb'), 'X → ε']); },
  '2a-28': w => { let d = 0; const Q = () => 'SAB'[mod3(d)], out = []; for (const c of w) { const from = Q(); d += c === 'a' ? 1 : -1; out.push(`${from} → ${c}${Q()}`); } return [...out, `${Q()} → ε`]; },
  '2a-30': w => [...times(w.indexOf('b'), 'S → aSaa'), 'S → b'],
  '2a-31': w => { const m = n(w, 'a'), k = n(w, 'b'), q = (k - m) / 2; return [...times(m - q, 'S → aSb'), ...times(q, 'S → aSbbb'), 'S → ε']; },
  '2a-32': (X, w) => { if (!w) return ['S → ε']; const cut = zero(w); return cut < 0 ? ['S → aS', w.slice(1)] : ['S → aSbS', w.slice(1, cut - 1), w.slice(cut)]; },
  '2a-33': w => {
    const [i, j, k, l] = [...'abcd'].map(c => n(w, c)), [N, p, q, way, side] = i >= l ? [l, i - l, j, 'X', 'aXc'] : [i, l - i, k, 'Y', 'bYd'];
    return [...times(N, 'S → aSd'), `S → ${way}`, ...times(p, `${way} → ${side}`), `${way} → Z`, ...times(q, 'Z → bZc'), 'Z → ε'];
  },
  '2a-34': w => {
    const [i, j, k] = [n(w, 'a'), n(w, 'b'), n(w, 'c')], X = [...times(i, 'X → aXb'), 'X → ε'];
    if (j > i + k) return ['S → XBY', ...X, ...times(j - i - k - 1, 'B → bB'), 'B → b', ...times(k, 'Y → bYc'), 'Y → ε'];
    if (j < i) return ['S → PC', ...times(j, 'P → aPb'), ...times(i - j - 1, 'P → aP'), 'P → a', ...times(k, 'C → cC'), 'C → ε'];
    const r = j - i;
    return ['S → XW', ...X, ...times(r, 'W → bWc'), ...times(k - r - 1, 'W → Wc'), 'W → c'];
  },
  '2a-35': w => { const m = n(w, 'a'), b = n(w, 'b'), k = Math.floor(m / 2), odd = m % 2; return [...times(k, 'S → aaSbbb'), ...times(odd, 'S → aSbb'), ...times(b - 3 * k - 2 * odd, 'S → Sb'), 'S → ε']; },
  '2a-36': w => {
    const a = n(w, 'a'), b = n(w, 'b'), of = (X, side, k) => [...times(k, `${X} → ${side}${X}`), `${X} → ε`];
    return a % 4 === 0 ? ['S → XB', ...of('X', 'aaaa', a / 4), ...of('B', 'b', b)] : b % 4 === 0 ? ['S → AY', ...of('A', 'a', a), ...of('Y', 'bbbb', b / 4)] : ['S → EF', ...of('E', 'aa', a / 2), ...of('F', 'bb', b / 2)];
  },
  '2a-37': (X, w) => w.length < 2 ? [`${X} → ${ε(w)}`] : w[0] === 'b' ? [`${X} → bSb`, w.slice(1, -1)] : ['S → aXa', w.slice(1, -1)],
  '2a-39': w => {
    let [u, v] = w.split('#');
    const out = [], word = x => [...[...x].flatMap(c => ['U → DU', `D → ${c}`]), 'U → ε'];
    while (u && v && u[0] === v.at(-1)) { out.push(`S → ${u[0]}S${u[0]}`); u = u.slice(1); v = v.slice(0, -1); }
    if (!v) return [...out, 'S → DU#', `D → ${u[0]}`, ...word(u.slice(1))];
    if (!u) return [...out, 'S → #UD', ...word(v.slice(0, -1)), `D → ${v.at(-1)}`];
    return [...out, `S → ${u[0]}U#U${v.at(-1)}`, ...word(u.slice(1)), ...word(v.slice(0, -1))];
  },
  '2a-40': w => {
    if (/ba/.test(w)) { const at = w.indexOf('ba'); return ['S → TbaT', ...letters(w.slice(0, at), 'T'), ...letters(w.slice(at + 2), 'T')]; }
    const a = n(w, 'a'), m = n(w, 'b'), k = Math.floor(m / 2);
    return m > 2 * a ? ['S → X', ...times(a, 'X → aXbb'), ...times(m - 2 * a - 1, 'X → Xb'), 'X → b'] : ['S → Y', ...times(k, 'Y → aYbb'), ...times(a - 1 - k, 'Y → aY'), m % 2 ? 'Y → ab' : 'Y → a'];
  }
};

/* Stack machines. go(state, rest, stack): the move that the proof takes now, as it is written on paper, null when it is over.
   holds(state, read, stack): what the solution says of the stack, in every configuration that can be reached. */
const top = (stack, ...moves) => moves.find(([on]) => stack.startsWith(on))?.[1];
const next = (letter, move, jump) => (q, rest) => rest[0] === letter ? move : jump;
const RUNS = {
  '2a-08': { go: (q, rest) => rest ? rest[0] === 'd' ? '((f, d, x), (f, ε))' : rest[0] === 'c' ? '((s, c, ε), (f, ε))' : `((s, ${rest[0]}, ε), (s, x))` : null,
    holds: (q, read, stack) => q !== 's' || stack === 'x'.repeat(read.length) },
  '2a-11': { go: (q, rest) => ({ s: next('a', '((s, a, ε), (s, cc))', '((s, ε, ε), (p, ε))'), p: next('b', '((p, b, ε), (p, c))', '((p, ε, ε), (f, ε))'), f: next('c', '((f, c, c), (f, ε))', null) })[q](q, rest),
    holds: (q, read, stack) => stack === 'c'.repeat(2 * n(read, 'a') + n(read, 'b') - n(read, 'c')) && /^a*b*c*$/.test(read) },
  '2a-14': { go: (q, rest) => !rest ? null : rest[0] === '#' ? '((s, #, ε), (f, ε))' : q === 's' ? `((s, ${rest[0]}, ε), (s, xx))` : `((f, ${rest[0]}, x), (f, ε))`,
    holds: (q, read, stack) => { const [u, v = ''] = read.split('#'); return stack.length === 2 * u.length - v.length; } },
  '2a-16': { go: (q, rest) => !rest ? null : '[<'.includes(rest[0]) ? `((s, ${rest[0]}, ε), (s, ${rest[0]}))` : `((s, ${rest[0]}, ${rest[0] === ']' ? '[' : '<'}), (s, ε))`,
    holds: (q, read, stack) => { let w = read; for (let v; (v = w.replace(/\[\]|<>/g, '')) !== w;) w = v; return stack === reverse(w); } },
  '2a-19': { go: (q, rest, stack) => !rest ? null : rest[0] === 'c' ? '((s, c, ε), (s, ε))' : stack && stack[0] !== rest[0] ? `((s, ${rest[0]}, ${stack[0]}), (s, ε))` : `((s, ${rest[0]}, ε), (s, ${rest[0]}))`,
    holds: (q, read, stack) => balance(stack) === balance(read), pure: 'ab' },
  '2a-22': { go: (q, rest, stack, w) => {
    const eq = n(w, 'a') === n(w, 'b');
    return ({ s: () => `((s, ε, ε), (${eq ? 'p' : 't'}, ε))`, p: next('a', '((p, a, ε), (p, a))', '((p, ε, ε), (q, ε))'), q: next('b', '((q, b, a), (q, ε))', '((q, ε, ε), (r, ε))'), r: next('c', '((r, c, ε), (r, ε))', null),
      t: next('a', '((t, a, ε), (t, a))', '((t, ε, ε), (u, ε))'), u: next('b', '((u, b, ε), (u, ε))', '((u, ε, ε), (v, ε))'), v: next('c', '((v, c, a), (v, ε))', null) })[q](q, rest);
  }, holds: (q, read, stack) => /^a*b*c*$/.test(read) && stack === 'a'.repeat(n(read, 'a') - ('spqr'.includes(q) ? n(read, 'b') : n(read, 'c'))) },
  '2a-25': { go: (q, rest) => !rest ? null : ({ s0: '((s, 0, ε), (s, x))', s1: '((s, 1, ε), (s, ε))', 's#': '((s, #, ε), (f, ε))', f1: '((f, 1, x), (f, ε))', f0: '((f, 0, ε), (f, ε))' })[q + rest[0]],
    holds: (q, read, stack) => { const [u, v = ''] = read.split('#'); return stack.length === n(u, '0') - n(v, '1'); } },
  '2a-29': { go: (q, rest, stack) => rest ? stack && stack[0] !== rest[0] ? `((s, ${rest[0]}, ${stack[0]}), (s, ε))` : `((s, ${rest[0]}, ε), (s, ${rest[0]}))` : stack ? `((${q}, ε, a), (f, ε))` : null,
    holds: (q, read, stack) => q !== 's' || balance(stack) === balance(read), pure: 'ab' },
  '2a-32': { go: (q, rest, stack) => rest ? rest[0] === 'a' ? '((s, a, ε), (s, a))' : '((s, b, a), (s, ε))' : q === 's' ? '((s, ε, ε), (f, ε))' : stack ? '((f, ε, a), (f, ε))' : null,
    holds: (q, read, stack) => q !== 's' || stack === 'a'.repeat(balance(read)) },
  '2a-33': { go: (q, rest) => ({ s: next('a', '((s, a, ε), (s, x))', '((s, ε, ε), (p, ε))'), p: next('b', '((p, b, ε), (p, x))', '((p, ε, ε), (q, ε))'), q: next('c', '((q, c, x), (q, ε))', '((q, ε, ε), (f, ε))'), f: next('d', '((f, d, x), (f, ε))', null) })[q](q, rest),
    holds: (q, read, stack) => /^a*b*c*d*$/.test(read) && stack === 'x'.repeat(n(read, 'a') + n(read, 'b') - n(read, 'c') - n(read, 'd')) },
  '2a-38': { go: (q, rest, stack) => !rest ? null : rest[0] === 'a' ? top(stack, ['x', '((s, a, x), (s, ε))'], ['', '((s, a, ε), (s, a))']) : top(stack, ['aa', '((s, b, aa), (s, ε))'], ['a', '((s, b, a), (s, x))'], ['', '((s, b, ε), (s, xx))']),
    holds: (q, read, stack) => n(stack, 'a') - n(stack, 'x') === n(read, 'a') - 2 * n(read, 'b'), pure: 'ax' }
};

/* The language once more, this time built from what the statement says and not tested: every word of up to N letters. */
const range = (from, to) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => from + i), pow = (x, k) => x.repeat(k), all = (N, k, make) => { const out = []; const go = (e) => e.length === k ? out.push(make(...e)) : range(0, N).forEach(i => go([...e, i])); go([]); return out; };
const flat = (N, k, make) => all(N, k, make).filter(w => w !== null), words = (abc, N) => upTo([...abc], N), exactly = (abc, N) => words(abc, N).filter(w => w.length === N);
/** Every way to put these letters in a row. */
const mix = counts => { const left = Object.entries(counts).filter(([, k]) => k > 0); return left.length ? left.flatMap(([c, k]) => mix({ ...counts, [c]: k - 1 }).map(w => c + w)) : ['']; };
const grow = (N, step, from = ['']) => { const got = new Set(from); for (const w of got) for (const v of step(w)) if (v.length <= N) got.add(v); return got; };
const SAID = {
  '2a-01': N => flat(N, 1, k => pow('a', k) + pow('b', k + 2)),
  '2a-02': N => flat(N, 1, k => pow('a', k) + 'c' + pow('b', 2 * k)),
  '2a-03': N => flat(N, 1, k => k ? pow('0', 2 * k) + pow('1', 3 * k) : null),
  '2a-04': N => flat(N, 2, (k, m) => k && m % 2 === 0 ? pow('a', k) + pow('b', k) + pow('c', m) : null),
  '2a-05': N => range(0, N / 2).flatMap(k => words('cd', N - 2 * k).map(w => pow('a', k) + w + pow('b', k))),
  '2a-06': N => range(2, N).flatMap(k => mix({ a: k - 2, b: 2 })),
  '2a-07': N => range(0, (N - 1) / 2).flatMap(k => exactly('01', k).flatMap(u => ['0', '1'].map(c => u + c + reverse(u)))),
  '2a-08': N => words('ab', (N - 1) / 2).map(w => w + 'c' + pow('d', w.length)),
  '2a-09': N => flat(N, 2, (k, m) => k >= m + 2 ? pow('a', k) + pow('b', m) : null),
  '2a-10': N => flat(N, 2, (k, m) => k && m ? `${pow('1', k)}+${pow('1', m)}=${pow('1', k + m)}` : null),
  '2a-11': N => flat(N, 2, (i, j) => pow('a', i) + pow('b', j) + pow('c', 2 * i + j)),
  '2a-12': N => flat(N, 1, k => k === 1 ? null : pow('a', k)),
  '2a-13': N => flat(N, 2, (m, k) => m >= 2 * k ? pow('a', m) + pow('b', k) : null),
  '2a-14': N => range(0, (N - 1) / 3).flatMap(k => exactly('01', k).flatMap(u => exactly('01', 2 * k).map(v => `${u}#${v}`))),
  '2a-15': N => words('ab', (N - 1) / 2 - 2).map(u => `a${u}b#b${reverse(u)}a`),
  /* A right word stays right when [] or <> is put in anywhere, and each one can be made so. */
  '2a-16': N => grow(N, w => range(0, w.length).flatMap(i => ['[]', '<>'].map(x => w.slice(0, i) + x + w.slice(i)))),
  '2a-17': () => [],
  '2a-18': N => range(0, N / 2).flatMap(k => exactly('ab', k).flatMap(u => ['', 'b'].map(c => u + c + reverse(u)))),
  '2a-19': N => all(N, 2, (k, m) => 2 * k + m > N ? [] : mix({ a: k, b: k, c: m })).flat(),
  '2a-20': N => flat(N, 3, (i, j, k) => j >= i + k ? pow('a', i) + pow('b', j) + pow('c', k) : null),
  '2a-21': N => flat(N, 3, (i, j, k) => i !== k ? pow('a', i) + pow('b', j) + pow('c', k) : null),
  '2a-22': N => flat(N, 3, (i, j, k) => i === j || i === k ? pow('a', i) + pow('b', j) + pow('c', k) : null),
  '2a-23': N => flat(N, 2, (m, k) => m < 2 * k ? pow('a', m) + pow('b', k) : null),
  '2a-24': N => flat(N, 2, (k, m) => m ? pow('ab', k) + pow('c', m) + pow('ba', 2 * k) : null),
  '2a-25': N => all(N, 3, (k, m, l) => 2 * k + m + l + 1 > N ? [] : mix({ 0: k, 1: m }).flatMap(u => mix({ 1: k, 0: l }).map(v => `${u}#${v}`))).flat(),
  '2a-26': N => ['a', 'b'].flatMap(c => words('ab', N - 2).map(w => c + w + c)),
  '2a-27': N => grow(N, w => flat(N, 1, k => `${w}c${pow('a', k)}${pow('b', k)}`), flat(N, 1, k => pow('a', k) + pow('b', k))),
  '2a-28': N => all(N, 2, (k, m) => k + m > N || ![...range(-N, N)].some(t => 3 * t === k - m) ? [] : mix({ a: k, b: m })).flat(),
  '2a-29': N => all(N, 2, (k, m) => k + m > N || k <= m ? [] : mix({ a: k, b: m })).flat(),
  '2a-30': N => flat(N, 1, m => pow('a', m) + 'b' + pow('a', 2 * m)),
  '2a-31': N => flat(N, 2, (m, k) => m <= k && k <= 3 * m && (k - m) % 2 === 0 ? pow('a', m) + pow('b', k) : null),
  /* One more goes in, or one of those inside goes out. */
  '2a-32': N => { let day = [['', 0]]; const out = ['']; for (let i = 0; i < N; i++) { day = day.flatMap(([w, inside]) => inside ? [[w + 'a', inside + 1], [w + 'b', inside - 1]] : [[w + 'a', 1]]); out.push(...day.map(([w]) => w)); } return out; },
  '2a-33': N => flat(N, 4, (i, j, k, l) => i + j === k + l ? pow('a', i) + pow('b', j) + pow('c', k) + pow('d', l) : null),
  '2a-34': N => flat(N, 3, (i, j, k) => j !== i + k ? pow('a', i) + pow('b', j) + pow('c', k) : null),
  '2a-35': N => flat(N, 2, (m, k) => 3 * m <= 2 * k ? pow('a', m) + pow('b', k) : null),
  '2a-36': N => flat(N, 2, (k, m) => Number.isInteger(k * m / 4) ? pow('a', k) + pow('b', m) : null),
  '2a-37': N => range(0, N / 2).flatMap(k => exactly('ab', k).flatMap(u => ['', 'a', 'b'].map(c => u + c + reverse(u)))).filter(w => [...w].every((c, i) => !i || c + w[i - 1] !== 'aa')),
  '2a-38': N => range(0, N / 3).flatMap(k => mix({ a: 2 * k, b: k })),
  '2a-39': N => words('01', N - 1).flatMap(w => words('01', N - 1 - w.length).filter(x => [...x].join() !== [...w].reverse().join()).map(x => `${w}#${x}`)),
  '2a-40': N => { const out = new Set(flat(N, 1, k => pow('a', k) + pow('b', 2 * k))); return words('ab', N).filter(w => !out.has(w)); }
};

/* What `think` tries and rejects without being in the mistakes: [the attempt, a word on which it fails]. The attempt or its new rule stands in the text. */
const TRIED = {
  '2a-01': [['S → aSbbb | bb', 'abbb']],
  '2a-03': [['S → 00S | S111 | 00111', '0000111']],
  '2a-13': [['S → aaSb | aaS | ε', 'a']],
  '2a-19': [['S → aSb | bSa | c | ε', 'abba']],
  '2a-23': [['S → aaSb | aSb | Sb | ε', 'aab']],
  '2a-37': [['S → aSa | bSb | a | b | ε', 'aa'], ['S → aXa | bSb | a | b | ε, X → bSb | b | a', 'aaa']]
};

/* ---------- One problem after the other ---------- */

const FIELDS = ['id', 'level', 'title', 'idea', 'like', 'text', 'language', 'answers', 'hints', 'think', 'solution', 'points', 'mistakes', 'skills'];
const BAD = /προφαν|απλώς|\bαπλά\b|εύκολα|τετριμμ|εύκολο να|κουτ|ηλίθι|χαζ/i, MIXED = /[a-zA-Z][α-ωά-ώΑ-Ω]|[α-ωά-ώΑ-Ω][a-zA-Z]/, LONE = /(?<![\p{L}])[ΑΒΕΖΙΚΜΝΡΤΥΧ](?![\p{L}])/u;

for (const p of list) {
  const { id, language: L, answers: Y } = p, { alphabet, has } = L, long = LONG[alphabet.length], at = (good, say) => ok(id, good, say);

  /* Shape */
  for (const f of FIELDS) at(p[f] !== undefined && p[f] !== '', `the field ${f} is missing`);
  at(p.hints.length === 3 && p.hints.every(h => h.length > 20 && h.length < 330), 'three hints, none empty and none long');
  at(p.points.reduce((sum, [, k]) => sum + k, 0) === 15 && p.points.every(([say, k]) => say && Number.isInteger(k) && k > 0), 'the points must make 15');
  for (const s of p.skills) at(skills.skill(s), `there is no skill ${s}`);
  at(new Set(p.skills).size === p.skills.length && p.skills.length > 0, 'skills twice, or none');
  if (p.like !== 'none') {
    const [, q, month, year, hour] = /^(\d[αβ]), (\d{1,2})\/(\d{4})(?:, (\d\d:\d\d))?$/.exec(p.like) ?? [], exam = `${year}-${String(month).padStart(2, '0')}${hour ? '-' + hour.replace(':', '') : ''}`;
    at(exams.EXAMS[exam]?.needs[q], `${p.like}: there is no such question in skills/exams.js`);
  }
  const texts = [['title', p.title], ['idea', p.idea], ['text', p.text], ...p.hints.map((h, i) => [`hint ${i + 1}`, h]), ['think', p.think], ['solution', p.solution], ...p.points.map(([t]) => ['points', t]),
    ...p.mistakes.flatMap(m => [['mistake', m.answer], ['why', m.why]])];
  for (const [where, t] of texts) {
    at(!BAD.test(t), `${where}: a word that belittles, «${BAD.exec(t)?.[0]}»`);
    at(!MIXED.test(t), `${where}: Greek and Latin in one word, «${t.slice(Math.max(0, (MIXED.exec(t)?.index ?? 0) - 12), (MIXED.exec(t)?.index ?? 0) + 14)}»`);
    at(!LONE.test(t), `${where}: a Greek capital alone where a Latin one is meant, «${t.slice(Math.max(0, (LONE.exec(t)?.index ?? 0) - 12), (LONE.exec(t)?.index ?? 0) + 14)}»`);
    at(!/ {2}|\s$|^\s| [.,;:]|\.\.|[—–]/.test(t), `${where}: spaces or signs, «${/.{0,12}( {2}|\s$|^\s| [.,;:]|\.\.|[—–]).{0,12}/.exec(t)?.[0]}»`);
    at((t.match(/\(/g) ?? []).length === (t.match(/\)/g) ?? []).length && (t.match(/«/g) ?? []).length === (t.match(/»/g) ?? []).length && (t.match(/\{/g) ?? []).length === (t.match(/\}/g) ?? []).length, `${where}: a bracket that does not close`);
  }

  /* Language */
  for (const [side, good] of [['yes', true], ['no', false]]) for (const w of L.words[side]) at([...w].every(c => alphabet.includes(c)) && has(w) === good, `words.${side}: ${ε(w)}`);
  at(new Set([...L.words.yes, ...L.words.no]).size === L.words.yes.length + L.words.no.length, 'an example twice');
  at(upTo(alphabet, Math.min(long, 6)).every(w => typeof has(w) === 'boolean'), 'has() does not say true or false');
  { /* built from the statement, against has() */
    const N = Math.min(long, alphabet.length === 1 ? 30 : alphabet.length === 2 ? 11 : alphabet.length === 3 ? 8 : 6), built = new Set([...SAID[id](N)].filter(w => w.length <= N)), odd = upTo(alphabet, N).find(w => built.has(w) !== has(w));
    at(odd === undefined && [...built].every(w => [...w].every(c => alphabet.includes(c))), `what the statement says and has() differ on ${ε(odd ?? '')}`);
  }
  if (Y.words) {
    const all = [];
    for (const w of upTo(alphabet, long)) { if (all.length === Y.words.length) break; if (has(w)) all.push(w); }
    at(JSON.stringify(all) === JSON.stringify(Y.words), `the first words are ${all.map(ε).join(', ')}`);
    at(Y.words.length > 0 || G.isEmpty(p.given.grammar), 'no first words, although there are some');
  }

  /* Answers */
  const fits = (what, x) => { const d = apart(x, has, alphabet); at(!d, `${what} differs from L on ${ε(d?.word)}, which it ${d?.a ? 'has' : 'misses'}`); };
  if (p.given?.grammar && id !== '2a-09') fits('the given grammar', p.given.grammar);
  if (p.given?.pushdown) fits('the given machine', p.given.pushdown);
  for (const what of ['grammar', 'pushdown', 'regex', 'machine']) if (Y[what]) fits(what, Y[what]);
  at(p.given || Y.grammar || Y.pushdown, 'no answer that is a grammar or a machine');
  at(Y.verdict === undefined || ['regular', 'context-free'].includes(Y.verdictOf), 'a verdict on what?');
  const machine = Y.pushdown ?? p.given?.pushdown, rules = Y.grammar ?? p.given?.grammar;
  if (machine) at(P.problems(machine).length === 0 && same(machine.alphabet, alphabet), `the machine is not legal: ${P.problems(machine).map(x => x.message).join(' ')}`);
  if (rules) at(G.useless(rules).length === 0 || ['2a-17', '2a-30'].includes(id), `variables that make nothing: ${G.useless(rules).join(', ')}`);
  if (machine && rules) { const d = P.differ(machine, rules, alphabet.length < 3 ? 14 : alphabet.length < 4 ? 10 : 8, { limit: 1 << 24 }); at(!d, `grammar and machine differ on ${ε(d?.word)}`); }
  if (Y.verdictOf === 'regular') {
    const m = Y.regex ? A.minimize(R.toNFA(R.parse(Y.regex, alphabet), alphabet)) : Y.machine;
    if (Y.verdict) {
      if (at(m, 'regular, but neither an expression nor an automaton')) { const d = rules && G.differ(rules, m, alphabet.length > 2 ? 10 : 16, ROOM); at(!d, `grammar and expression differ on ${ε(d?.word)}`); }
      if (Y.regex && Y.machine) at(!A.differ(m, Y.machine), 'expression and automaton differ');
      if (rules && G.isRegularGrammar(rules)) at(!A.differ(G.toNFA(rules), m), 'the regular grammar and the automaton are not the same language');
    } else at(!m && (Y.pumping || Y.closure), 'not regular, but nothing that proves it');
  }

  /* Mistakes */
  at(p.mistakes.length >= 2 || id === '2a-08', 'at least two mistakes');
  for (const m of p.mistakes) {
    const x = m.pushdown ?? m.regex ?? m.has ?? grammar(m.answer), d = apart(x, has, alphabet);
    if (at(d, `«${m.answer}» is right`)) at(d.word === m.word, `«${m.answer}» fails first on ${ε(d.word)}, not on ${ε(m.word)}`);
    at(m.pushdown || m.has || !x.rules || G.useless(x).length === 0 || m.word === '', `«${m.answer}» has a variable that makes nothing`);
    if (m.pushdown) at(P.problems({ ...m.pushdown, alphabet }).length === 0, `«${m.answer}» is not a legal machine`);
  }
  for (const [text, word] of TRIED[id] ?? []) at(!!G.accepts(grammar(text), word) !== has(word) && p.think.includes(word), `think: ${text} does not fail on ${word}, or the text does not say so`);
  if (Y.word !== undefined && id === '2a-09') at(apart(p.given.grammar, has, alphabet).word === Y.word && apart(p.given.grammar, blocks('ab', (x, y) => x > y), alphabet) === null, 'the word or the language of the grammar with the mistake');

  /* What every variable makes */
  if (rules) {
    const variables = G.variables(rules).filter(v => v !== rules.start), claims = PARTS[id] ?? {};
    at(same(variables, Object.keys(claims)), `PARTS says something about ${Object.keys(claims).join(', ')}, the grammar has ${variables.join(', ')}`);
    for (const v of variables) if (claims[v]) { const d = apart({ start: v, rules: rules.rules }, claims[v], alphabet); at(!d, `from ${v} it is not what is claimed: ${ε(d?.word)}`); }

    /* The recipe of the solution, on every word */
    const recipe = RECIPES[id], known = new Set(ruleTexts(rules)), into = { S: has, ...claims };
    if (at(recipe || id === '2a-17' || id === '2a-29' || id === '2a-38', 'no recipe for an arbitrary word') && recipe) for (const w of upTo(alphabet, long)) {
      let bad = null;
      if (recipe.length === 1) {
        if (!has(w)) continue;
        try {
          let form = rules.start;
          for (const r of recipe(w)) { const [left, side] = r.split(' → '); if (!known.has(r)) throw Error(`there is no rule ${r}`); if (!form.includes(left)) throw Error(`no ${left} left in ${form}`); form = form.replace(left, () => side === 'ε' ? '' : side); }
          if (form !== w) bad = `it makes ${ε(form)}`;
        } catch (e) { bad = e.message; }
      } else for (const v of Object.keys(into)) if (into[v](w)) {
        const [r, ...pieces] = recipe(v, w), side = r.split(' → ')[1], holes = [...side].filter(c => into[c]);
        let i = 0;
        const made = side === 'ε' ? '' : [...side].map(c => into[c] ? pieces[i++] : c).join('');
        if (!known.has(r) || r[0] !== v) bad = `there is no rule ${r}`;
        else if (made !== w || holes.length !== pieces.length) bad = `${r} makes ${ε(made)}`;
        else if (!pieces.every((x, k) => x.length < w.length && into[holes[k]](x))) bad = `${r}: a piece is not shorter, or not in the language of its variable`;
      }
      if (bad) { at(false, `the recipe fails on ${ε(w)}: ${bad}`); break; }
    }
    if (recipe) done++;
  }
  if (id === '2a-38') triples(p);
  if (id === '2a-29') ladder(p);
  if (machine) runs(p, machine);
  written(p, texts, rules, machine);

  /* Proofs that a language is not regular */
  if (Y.pumping) for (let N = 1; N <= 7; N++) {
    const { word, i } = Y.pumping, w = word(N);
    at(has(w) && w.length >= N, `the word for n = ${N} may not be played`);
    for (const cut of D.splits(w, N)) at(!has(D.pump(cut, i)), `n = ${N}: with x = ${ε(cut.x)}, y = ${cut.y} the word for i = ${i} is still in L`);
    at(p.solution.includes(`Για i = ${i} βγαίνει`), `the solution does not name i = ${i}`);
  }
  if (Y.closure) { const m = R.toNFA(R.parse(Y.closure.with, alphabet), alphabet), d = apart(Y.closure.gives, w => has(w) && A.accepts(m, w), alphabet); at(!d, `the intersection is something else: ${ε(d?.word)}`); }
}

/* ---------- Two proofs that are not a list of rules ---------- */

/** 2a-38, the grammar: in every word of L that is not ε there are three letters in a row with two a and one b, and without them it is still in L. */
function triples({ id, language: { has, alphabet } }) {
  for (const w of upTo(alphabet, LONG[2])) if (w && has(w)) {
    const at = w.search(/aab|aba|baa/), rest = w.slice(0, at) + w.slice(at + 3);
    if (!ok(id, at >= 0 && has(rest) && (w.includes('aa') ? /aab|baa/.test(w) : w === 'aba'), `the three letters of the proof are not in ${w}`)) return;
  }
}
/** 2a-29, the grammar: after the last place where the balance is 0, 1, …, d − 1 there is an a, and between these a the pieces are balanced. */
function ladder({ id, language: { has, alphabet } }) {
  for (const w of upTo(alphabet, LONG[2])) if (has(w)) {
    const d = balance(w), at = Array.from({ length: d }, (_, k) => { let last = 0; for (let i = 0; i <= w.length; i++) if (balance(w.slice(0, i)) === k) last = i; return last; });
    const pieces = [...at, w.length].map((end, k) => w.slice(k ? at[k - 1] + 1 : 0, end));
    if (!ok(id, at.every(i => w[i] === 'a') && pieces.every(x => balance(x) === 0) && pieces.join('a') === w, `the ladder of the proof does not hold for ${w}`)) return;
  }
}

/* ---------- Runs of stack machines ---------- */

function runs({ id, language: { alphabet, has } }, m) {
  const plan = RUNS[id], moves = new Map(m.moves.map(x => [moveText(x), x])), size = Math.min(LONG[alphabet.length], 10);
  if (!ok(id, plan, 'no run for the stack machine')) return;
  for (const w of upTo(alphabet, size)) if (has(w)) {
    let q = m.start, rest = w, stack = '', bad = null;
    for (let k = 0; !bad && k < 60; k++) {
      const text = plan.go(q, rest, stack, w);
      if (!text) break;
      const [from, read, off, to, on] = moves.get(text) ?? [];
      if (from !== q || !rest.startsWith(read) || !stack.startsWith(off)) { bad = `${text} is not possible in (${q}, ${ε(rest)}, ${ε(stack)})`; break; }
      q = to; rest = rest.slice(read.length); stack = on + stack.slice(off.length);
      if (plan.pure && [...plan.pure].every(c => stack.includes(c))) bad = `both ${[...plan.pure].join(' and ')} on the stack`;
    }
    if (!ok(id, !bad && !rest && !stack && m.finals.includes(q), `the run of the proof does not accept ${ε(w)}: ${bad ?? `(${q}, ${ε(rest)}, ${ε(stack)})`}`)) break;
  }
  /* Every configuration that any run reaches on words of up to 6 letters. No machine here can push without reading. */
  for (const w of upTo(alphabet, alphabet.length > 3 ? 5 : 6)) {
    const seen = new Set(), queue = [[m.start, 0, '']];
    for (const [q, at, stack] of queue) {
      if (at === w.length && !plan.holds(q, w, stack)) { ok(id, false, `what is said of the stack is not true: (${q}, ε, ${ε(stack)}) after ${ε(w)}`); return; }
      for (const [from, read, off, to, on] of m.moves) if (from === q && w.startsWith(read, at) && stack.startsWith(off)) {
        const c = [to, at + read.length, on + stack.slice(off.length)], key = c.join('|');
        if (!seen.has(key)) { seen.add(key); queue.push(c); }
      }
    }
  }
  done++;
}

/* ---------- What is written on paper ---------- */

function written({ id, text, given, solution, mistakes, answers }, texts, rules, machine) {
  const at = (good, say) => ok(id, good, say), able = [rules, given?.grammar, ...mistakes.filter(m => !m.pushdown && !m.regex && !m.has).map(m => grammar(m.answer)), ...(TRIED[id] ?? []).map(([t]) => grammar(t))].filter(Boolean);
  const reaches = (g, from, to) => [...from].some((c, i) => g.rules.some(([left, side]) => left === c && from.slice(0, i) + side.join('') + from.slice(i + 1) === (to === 'ε' ? '' : to)));
  for (const [where, t] of texts) {
    for (const [chain] of t.matchAll(/[A-Za-z0-9#+=<>[\]ε]+(?: ⇒ [A-Za-z0-9#+=<>[\]ε]+)+(?![\^{*])/g)) {
      const forms = chain.split(' ⇒ ');
      at(able.some(g => forms.every((f, i) => !i || reaches(g, forms[i - 1], f))), `${where}: no grammar here makes ${chain}`);
    }
    for (const [chain] of t.matchAll(/\(\w, \S+, \S+\)(?: ⊢ \(\w, \S+, \S+\))+/g)) {
      const steps = chain.split(' ⊢ ').map(c => /^\((\w), (\S+), (\S+)\)$/.exec(c).slice(1).map(x => x === 'ε' ? '' : x));
      at(steps.every(([q, rest, stack], i) => !i || machine.moves.some(([from, read, off, to, on]) => from === steps[i - 1][0] && to === q && read + rest === steps[i - 1][1] && steps[i - 1][2].startsWith(off) && on + steps[i - 1][2].slice(off.length) === stack)), `${where}: ${chain} is not a run`);
    }
  }
  const lines = solution.split('\n'), set = name => { const found = new RegExp(`(?<![\\p{L}])${name} = \\{([^}]*)\\}`, 'u').exec(solution); return found?.[1].split(', '); };
  const ruled = lines.filter(l => /^[A-Z] → /.test(l)), moved = lines.filter(l => l.startsWith('(('));
  const asLines = g => [...new Set(g.rules.map(r => r[0]))].map(v => `${v} → ${g.rules.filter(r => r[0] === v).map(r => r[1].join('') || 'ε').join(' | ')}`);
  if (answers.grammar && id !== '2a-08') at(ruled.length ? JSON.stringify(ruled) === JSON.stringify(asLines(rules)) : asLines(rules).every(l => solution.includes(l)), `the rules in the solution are ${ruled.join(', ') || 'not there'}, in the data ${asLines(rules).join(', ')}`);
  if (answers.pushdown) at(JSON.stringify(moved) === JSON.stringify(machine.moves.map(moveText)), 'the moves in the solution are not those of the data');
  if (given?.grammar) at(asLines(given.grammar).every(l => text.includes(l)), 'the grammar in the statement is not the one of the data');
  if (given?.pushdown) at(JSON.stringify(text.split('\n').filter(l => l.startsWith('(('))) === JSON.stringify(given.pushdown.moves.map(moveText)), 'the moves in the statement are not those of the data');
  const V = set('V'), Σ = [...solution.matchAll(/Σ = \{([^}]*)\}/g)].map(m => m[1].split(', '));
  if (V) at(same(V, [...G.variables(rules), ...G.terminals(rules)]), `V = {${V.join(', ')}}`);
  for (const s of Σ) at(same(s, (machine ?? { alphabet: G.terminals(rules) }).alphabet), `Σ = {${s.join(', ')}}`);
  for (const [name, part] of [['K', 'states'], ['Γ', 'stack'], ['F', 'finals']]) { const s = set(name); if (s && machine) at(same(s, machine[part]), `${name} = {${s.join(', ')}}`); }
}

/* ---------- All together ---------- */

if (!only) {
  ok('all', PROBLEMS.length === 40 && PROBLEMS.every((p, i) => p.id === `2a-${String(i + 1).padStart(2, '0')}`), 'forty problems, 2a-01 to 2a-40');
  ok('all', PROBLEMS.every((p, i) => p.level >= 1 && p.level <= 4 && (!i || p.level >= PROBLEMS[i - 1].level)), 'the levels go from 1 to 4');
  ok('all', new Set(PROBLEMS.map(p => p.title)).size === PROBLEMS.length && new Set(PROBLEMS.map(p => p.idea)).size === PROBLEMS.length, 'a title or an idea twice');

  /* Languages as sets of short words, with the letters in every order. */
  const orders = s => s.length < 2 ? [s] : s.flatMap((c, i) => orders([...s.slice(0, i), ...s.slice(i + 1)]).map(rest => [c, ...rest])), SHORT = { 1: 14, 2: 8, 3: 6, 4: 5 };
  const print = (has, alphabet, order = alphabet) => upTo(['0', '1', '2', '3'].slice(0, alphabet.length), SHORT[alphabet.length]).map(w => has([...w].map(c => order[c]).join('')) ? 1 : 0).join('');
  const others = [...Object.entries(languages.LANGUAGES).map(([name, L]) => [`languages.js ${name}`, L.alphabet, L.has]), ...grams.EVERY.map(g => [`practice ${g.text}`, [...g.letters], g.has])].filter(([, a]) => a.length < 5);
  const mine = PROBLEMS.map(p => [p.id, p.language.alphabet, p.language.has]), prints = new Map();
  for (const [name, a, has] of others) prints.set(`${a.length} ${print(has, a)}`, name);
  for (const [id, a, has] of mine) {
    /* ∅ is one language: what is new in 2a-17 is its grammar. */
    for (const order of orders(a)) { const twin = prints.get(`${a.length} ${print(has, a, order)}`); ok(id, !twin || id === '2a-17', `the same language as ${twin}`); }
    for (const order of orders(a)) prints.set(`${a.length} ${print(has, a, order)}`, id);
  }
}

console.log(wrong.length ? `${wrong.length} wrong:\n${wrong.join('\n')}` : `Everything holds: ${list.length} problems, ${done} checks.`);
process.exitCode = wrong.length ? 1 : 0;
