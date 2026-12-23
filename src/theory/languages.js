/* Every concrete language of the course that a program can decide: those in questions 1 and 2 of all past exams, the ones in
   questions 3 and 4 that are worth meeting, and the examples of the slides. Each definition has its own entry, so {a,b}* is
   here three times: two exams hid it behind a definition that looks hard.

   LANGUAGES = { id: {
     text        the definition, in the course's notation and in our own words
     kind        the smallest class that has it: 'finite' | 'regular' | 'context-free' | 'decidable'
     alphabet    ['a', 'b']
     asked       ['2024-06 1α', …] the file in material/exams/text and the question, [] if no exam has it
     slides      ['5 σ. 6', …] lecture and page, missing if it is not there
     has         word → boolean, written from the definition. A word with a symbol outside the alphabet is never in
     regex       text for parse() of regex.js. Regular languages have this or a machine, often both
     machine     for automata.js, the one of the slides if they have one
     grammar     for grammar.js, the one that the exam or the slide gave if it gave one. Context-free languages always have it
     grammars    more grammars that exams gave for the same language
     winner      p → a word that wins the pumping duel against an opponent who says p. null if p is not a natural number, if
                 the word would pass 10⁶ letters like in pump(), and where the word is slow to find: decimalPrimes for p > 100,
                 binaryPrimes and root2 for p > 400
     duel        the duel it wins, 'regular' or 'contextFree', as pumping.js calls them
   } }

   So pumping[L.duel].beats(L.has, L.winner(p), p) is true for every L with a winner, unless one of the two gives up
   with null. A word that wins the contextFree duel wins the regular one too. Those that need more than the lemma:
     equalAbc, repeatedBlocks, compositeLength, squares    not context-free, but their winner is only for the regular duel.
        The course's lemma does not bound |vxy|, so in the other duel there is an answer to every word (but for aaaa when p < 4),
        like the same letter in both halves of ww. The first two fall after an intersection with a regular language and the third
        has primeLength as its complement (plus ε and a). squares falls only to the stronger lemma of the book, problem 3.5.7
     onesInFrontOrOdd    not regular, and still no word wins its duel once p > 1. Intersect with the even lengths first
   Different lengths, like aⁿbᵐ with n ≠ m, need winners that grow fast (12 letters more for p = 4, 60 for p = 5, 420 for
   p = 7, where a duel is close to the usual limit of pumping.js, and 720720 for p = 16, the last p with an answer: with three
   blocks it is 15). Closure is the short way.

   Not here: questions about any L (2024-06 1β), languages that no program decides (H, and 2015-02 3) or that need an encoding
   we would have to invent (graphs, ⟨⟨M⟩⟩), and 2024-06 4θ, because nobody knows which words it has. */
import { count, reverse } from './words.js';

/* ---------- Alphabets ---------- */

const a = ['a'], ab = ['a', 'b'], abc = ['a', 'b', 'c'], bits = ['0', '1'], trits = ['0', '1', '2'], digits = [...'0123456789'];
const marked = ['0', '1', '#'], walk = ['u', 'r'], round = ['(', ')'], square = ['[', ']'];

/* ---------- Ways to say a definition ---------- */

const oneOf = (...words) => w => words.includes(w);

/** Blocks of equal letters, aⁱbʲcᵏ for 'abc', with lengths that satisfy ok(i, j, k). */
const blocks = (letters, ok = () => true) => w => {
  let at = 0;
  const lengths = [...letters].map(s => { const from = at; while (w[at] === s) at++; return at - from; });
  return at === w.length && ok(...lengths);
};

/** Words separated by #, as many as ok takes. */
const parts = ok => w => { const list = w.split('#'); return list.length === ok.length && ok(...list); };

/** ok(w, i) at every place i that has this letter. */
const each = (letter, ok) => w => { for (let i = 0; i < w.length; i++) if (w[i] === letter && !ok(w, i)) return false; return true; };

/** Some n fits, from 0 up to |w|. */
const some = ok => w => { for (let n = 0; n <= w.length; n++) if (ok(w, n)) return true; return false; };

/** {…}* for a finite set: the word can be cut in these pieces. */
const star = (...pieces) => w => {
  const cut = [true];
  for (let i = 0; i < w.length; i++) if (cut[i]) for (const p of pieces) if (w.startsWith(p, i)) cut[i + p.length] = true;
  return cut[w.length] === true;
};

/** Every opening mark is closed later, and nothing closes that was not open. */
const balanced = (w, open, close) => {
  let depth = 0;
  for (const s of w) if (s === open) depth++; else if (s === close && --depth < 0) return false;
  return depth === 0;
};

const sorted = w => [...w].sort().join('');

/* Numbers, written as in the slides: only 0 itself starts with 0, and ε is not a number. */
const numeral = w => w === '0' || (w !== '' && w[0] !== '0');
const rest = (w, base, m) => { let r = 0; for (const d of w) r = (r * base + +d) % m; return r; };

/** x · y mod n for whole numbers below n < 2⁵⁰, without BigInt, which is many times slower. A double keeps only the front of a
    product, and lost() gives exactly what fell off its end (Dekker). */
const front = x => { const t = x * 134217729; return t - (t - x); };
const lost = (x, y, xy) => { const a = front(x), b = x - a, c = front(y), d = y - c; return a * c - xy + a * d + b * c + b * d; };
function times(x, y, n) {
  const xy = x * y, q = Math.floor(xy / n), qn = q * n, r = xy - qn + (lost(x, y, xy) - lost(q, n, qn));
  return r < 0 ? r + n : r >= n ? r - n : r;
}

/** Miller and Rabin: certain up to 3·10¹⁴ with the first seven primes, and up to 3·10²³ with all twelve. A longer number could fool it, but not by chance. */
const FIRST = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37], BIG = FIRST.map(BigInt), SMALL = 3n * 10n ** 14n;
function prime(n) {
  if (n < 2n) return false;
  const small = n < SMALL, m = small ? Number(n) : 0;
  if (small) { for (const p of FIRST) if (m % p === 0) return m === p; } else if (BIG.some(p => n % p === 0n)) return false;
  if (n < 1681n) return true;
  const bits = (n - 1n).toString(2), end = bits.lastIndexOf('1') + 1;   /* n − 1 = odd · 2ᵏ, and the zeros at the end are the k */
  const passes = (one, minus, next) => {
    let x = one;
    for (let i = 0; i < end; i++) x = next(x, bits[i] === '1');
    if (x === one) return true;
    for (let i = end; i <= bits.length; i++, x = next(x, false)) if (x === minus) return true;
    return false;
  };
  return small ? FIRST.slice(0, 7).every(p => passes(1, m - 1, (x, on) => { const xx = times(x, x, m); return on ? times(xx, p, m) : xx; }))
    : BIG.every(p => passes(1n, n - 1n, (x, on) => on ? x * x * p % n : x * x % n));
}
const primeFrom = n => { while (!prime(n)) n++; return n; };

/** A beginning of √2 = 1.41421…: with k decimals, w² ≤ 2 < (w + 10⁻ᵏ)². */
function startsRoot2(w) {
  if (!/^1(\.\d+)?$/.test(w)) return false;
  const n = BigInt(w.replace('.', '')), two = 2n * 100n ** BigInt(Math.max(0, w.length - 2));
  return n * n <= two && two < (n + 1n) ** 2n;
}

/* ---------- Ways to write machines, grammars and winners ---------- */

/** A deterministic machine from a table like the ones in the slides: for each state, where it goes on each symbol. The first is the start. */
function table(alphabet, finals, rows) {
  const states = Object.keys(rows);
  return { alphabet, states, start: states[0], finals, moves: states.flatMap(q => rows[q].split(' ').map((to, i) => [q, alphabet[i], to])) };
}

/** The machine that reads a number digit by digit and remembers what is left of it when divided by m. */
function divider(alphabet, base, m) {
  const left = Array.from({ length: m }, (_, r) => `r${r}`), states = ['start', 'zero', ...left, 'dead'];
  const go = (q, d) => d >= base || q === 'zero' || q === 'dead' ? 'dead' : q !== 'start' ? left[(q.slice(1) * base + d) % m] : d ? left[d % m] : 'zero';
  return { alphabet, states, start: 'start', finals: ['zero', 'r0'], moves: states.flatMap(q => alphabet.map((s, d) => [q, s, go(q, d)])) };
}

/** A grammar from text with a space between all symbols: 'S → a S b | ε, …'. */
function rules(text) {
  const list = text.split(', ').flatMap(line => {
    const [left, right] = line.split(' → ');
    return right.split(' | ').map(side => [left, side === 'ε' ? [] : side.split(' ')]);
  });
  return { start: list[0][0], rules: list };
}

/** pow('a', 2, 'b', 3) is a²b³. null if it is longer than LONGEST. */
const LONGEST = 1e6;
const pow = (...list) => {
  let w = '';
  for (let i = 0; i < list.length; i += 2) {
    if (w.length + list[i].length * list[i + 1] > LONGEST) return null;
    w += list[i].repeat(list[i + 1]);
  }
  return w;
};

/** The least common multiple of 1 … p: a difference that any loose part of up to p letters can cover exactly. It stops when it is too big for pow(). */
const gap = p => { let m = 1; for (let k = 2; k <= p && m <= LONGEST; k++) { let x = m, y = k; while (y) [x, y] = [y, x % y]; m *= k / x; } return m; };

/* Pieces of grammars that come back: any word, and Dᵢ for aⁱbʲ with i ≠ j. */
const ANY_AB = 'U → a U | b U | ε', ANY_ABC = 'U → a U | b U | c U | ε', AS_NOT_BS = 'D → a D b | A | B, A → a A | a, B → b B | b';

export const LANGUAGES = {

  /* ---------- Finite ---------- */

  empty: { kind: 'finite', alphabet: ab, asked: ['2006-09 2β', '2012-02 4γ', '2015-02 2α', '2015-06 2α'], slides: ['1 σ. 9'],
    text: '∅',
    has: () => false,
    regex: '∅',
    grammar: rules('S → A B S, A → S, B → a B b | ε'),
    grammars: [rules('S → X A O S, X → X X X | ε, A → a A a | ε, O → b O | O | ε'), rules('S → a S | S a')] },
  epsilon: { kind: 'finite', alphabet: ab, asked: ['2012-02 2α'], slides: ['1 σ. 9', '1 σ. 11'],
    text: '{ε}',
    has: w => w === '',
    regex: 'ε',
    grammar: rules('S → a S b A | ε, A → a B, B → b A') },
  eachFollowed: { kind: 'finite', alphabet: ab, asked: ['2019-09 4δ'],
    text: '{w ∈ {a,b}* | αμέσως μετά από κάθε a υπάρχει b, και αμέσως μετά από κάθε b υπάρχει a}',
    has: w => each('a', (w, i) => w[i + 1] === 'b')(w) && each('b', (w, i) => w[i + 1] === 'a')(w),
    regex: 'ε' },
  aaOrBb: { kind: 'finite', alphabet: ab, asked: ['2014-07 1β'],
    text: '{aa, bb}',
    has: oneOf('aa', 'bb'),
    regex: 'aa ∪ bb' },
  abOrAbabb: { kind: 'finite', alphabet: ab, asked: ['2021-06-1500 2β'],
    text: '{ab, ababb}',
    has: oneOf('ab', 'ababb'),
    regex: 'ab ∪ ababb' },
  shuffled: { kind: 'finite', alphabet: ab, asked: ['2021-06-1500 2β'],
    text: '{w ∈ {a,b}* | η w έχει τα γράμματα της ab ή της ababb, με όποια σειρά}',
    has: w => ['ab', 'ababb'].some(v => sorted(v) === sorted(w)),
    regex: 'ab ∪ ba ∪ aabbb ∪ ababb ∪ abbab ∪ abbba ∪ baabb ∪ babab ∪ babba ∪ bbaab ∪ bbaba ∪ bbbaa' },
  threeNumbers: { kind: 'finite', alphabet: digits, asked: [], slides: ['1 σ. 9'],
    text: '{23, 044, 9999}',
    has: oneOf('23', '044', '9999'),
    regex: '23 ∪ 044 ∪ 9999' },
  twoBits: { kind: 'finite', alphabet: bits, asked: [], slides: ['1 σ. 7'],
    text: '{0,1}²',
    has: w => w.length === 2,
    regex: '(0 ∪ 1)(0 ∪ 1)' },
  concatLeft: { kind: 'finite', alphabet: bits, asked: [], slides: ['1 σ. 10'],
    text: '{0, 1, 00}',
    has: oneOf('0', '1', '00'),
    regex: '0 ∪ 1 ∪ 00' },
  concatRight: { kind: 'finite', alphabet: bits, asked: [], slides: ['1 σ. 10'],
    text: '{ε, 00}',
    has: oneOf('', '00'),
    regex: 'ε ∪ 00' },
  concatenation: { kind: 'finite', alphabet: bits, asked: [], slides: ['1 σ. 10'],
    text: '{0, 1, 00} ◦ {ε, 00}',
    has: w => ['0', '1', '00'].some(x => w === x || w === x + '00'),
    regex: '(0 ∪ 1 ∪ 00)(ε ∪ 00)' },
  zeroOr11: { kind: 'finite', alphabet: bits, asked: [], slides: ['1 σ. 11'],
    text: '{0, 11}',
    has: oneOf('0', '11'),
    regex: '0 ∪ 11' },

  /* ---------- Regular, from the slides ---------- */

  bitWords: { kind: 'regular', alphabet: bits, asked: [], slides: ['1 σ. 7', '1 σ. 14'],
    text: '{0,1}*',
    has: () => true,
    regex: '(0 ∪ 1)*' },
  ones: { kind: 'regular', alphabet: digits, asked: [], slides: ['1 σ. 9'],
    text: '{ε, 1, 11, 111, …}',
    has: w => w === '1'.repeat(w.length),
    regex: '1*' },
  zeroOr11Star: { kind: 'regular', alphabet: bits, asked: [], slides: ['1 σ. 11'],
    text: '{0, 11}*',
    has: star('0', '11'),
    regex: '(0 ∪ 11)*' },
  letterThenAs: { kind: 'regular', alphabet: ab, asked: [], slides: ['2 σ. 3'],
    text: '{a,b} ◦ {a}*',
    has: w => w !== '' && !w.includes('b', 1),
    regex: '(a ∪ b)a*' },
  onlyAs: { kind: 'regular', alphabet: ab, asked: [], slides: ['2 σ. 3'],
    text: '{w ∈ {a,b}* | η w δεν έχει κανένα b}',
    has: w => !w.includes('b'),
    regex: '(a ∪ a*)*' },
  abWords: { kind: 'regular', alphabet: ab, asked: [], slides: ['2 σ. 4'],
    text: '{a,b}*',
    has: () => true,
    regex: '(a ∪ b)*' },
  aAfterB: { kind: 'regular', alphabet: ab, asked: [], slides: ['2 σ. 5'],
    text: '{w ∈ {a,b}* | αμέσως μετά από κάθε b υπάρχει a}',
    has: each('b', (w, i) => w[i + 1] === 'a'),
    regex: '(a ∪ ba)*' },
  oddA: { kind: 'regular', alphabet: ab, asked: [], slides: ['2 σ. 7'],
    text: '{w ∈ {a,b}* | το πλήθος των a στη w είναι περιττό}',
    has: w => count(w, 'a') % 2 === 1,
    regex: 'b*a(b*ab*a)*b*',
    machine: table(ab, ['q1'], { q0: 'q1 q0', q1: 'q0 q1' }) },
  onesBy3: { kind: 'regular', alphabet: bits, asked: [], slides: ['3 σ. 3'],
    text: '{w ∈ {0,1}* | το πλήθος των 1 στη w είναι πολλαπλάσιο του 3}',
    has: w => count(w, '1') % 3 === 0,
    regex: '(0 ∪ 10*10*1)*',
    machine: table(bits, ['q0'], { q0: 'q0 q1', q1: 'q1 q2', q2: 'q2 q0' }) },
  evenOnes: { kind: 'regular', alphabet: bits, asked: [], slides: ['3 σ. 5', '3 σ. 8'],
    text: '{w ∈ {0,1}* | το πλήθος των 1 στη w είναι άρτιο}',
    has: w => count(w, '1') % 2 === 0,
    regex: '(0 ∪ 10*1)*',
    machine: table(bits, ['q0'], { q0: 'q0 q1', q1: 'q1 q0' }) },
  /* The slide gives only the machine. A round goes from p to r to s and back to p, and a word fails when it stops at s. */
  threeStates: { kind: 'regular', alphabet: bits, asked: [], slides: ['3 σ. 6'],
    text: '{w ∈ {0,1}* | το αυτόματο με τις καταστάσεις p, r, s δέχεται τη w}',
    has: w => !/^0*10*1+$/.test(w.replace(/^(0*10*1+0)+/, '')),
    regex: '(0 ∪ 10*11*0)*(ε ∪ 10*)',
    machine: table(bits, ['p', 'r'], { p: 'p r', r: 'r s', s: 'p s' }) },
  no11: { kind: 'regular', alphabet: bits, asked: [], slides: ['3 σ. 9'],
    text: '{w ∈ {0,1}* | μέσα στη w δεν υπάρχει το 11}',
    has: w => !w.includes('11'),
    regex: '(0 ∪ 10)*(1 ∪ ε)',
    machine: table(bits, ['A', 'B'], { A: 'A B', B: 'A C', C: 'C C' }) },
  has11: { kind: 'regular', alphabet: bits, asked: [], slides: ['3 σ. 9'],
    text: '{w ∈ {0,1}* | μέσα στη w υπάρχει το 11}',
    has: w => w.includes('11'),
    regex: '(0 ∪ 1)*11(0 ∪ 1)*',
    machine: table(bits, ['C'], { A: 'A B', B: 'A C', C: 'C C' }) },
  pieces01And011: { kind: 'regular', alphabet: bits, asked: [], slides: ['3 σ. 11', '3 σ. 12', '3 σ. 13'],
    text: '{01, 011}*',
    has: star('01', '011'),
    regex: '(01 ∪ 011)*',
    machine: { alphabet: bits, states: ['q0', 'q1', 'q2', 'q3'], start: 'q0', finals: ['q0'],
      moves: [['q0', '0', 'q1'], ['q1', '1', 'q2'], ['q2', '1', 'q3'], ['q2', '', 'q0'], ['q3', '', 'q0']] } },
  openThenClose: { kind: 'regular', alphabet: round, asked: [], slides: ['4 σ. 5'],
    text: '{(ⁱ)ʲ | i, j ≥ 0}',
    has: blocks('()'),
    machine: table(round, ['q0', 'q1'], { q0: 'q0 q1', q1: 'q2 q1', q2: 'q2 q2' }) },
  pieces01And010: { kind: 'regular', alphabet: bits, asked: [], slides: ['5 σ. 8'],
    text: '{01, 010}*',
    has: star('01', '010'),
    regex: '(01 ∪ 010)*',
    grammar: rules('S → 0 1 S | 0 1 0 S | ε') },
  binaryNumbers: { kind: 'regular', alphabet: bits, asked: ['2024-09 4ι'], slides: ['8 σ. 3'],
    text: '{w ∈ {0,1}* | η w είναι φυσικός αριθμός στο δυαδικό σύστημα}',
    has: numeral,
    regex: '0 ∪ 1(0 ∪ 1)*' },

  /* ---------- Regular, from the exams ---------- */

  notAaNorBb: { kind: 'regular', alphabet: ab, asked: ['2006-02 1α'],
    text: '{a,b}* − {aa, bb}',
    has: w => w !== 'aa' && w !== 'bb',
    regex: 'ε ∪ a ∪ b ∪ ab ∪ ba ∪ (a ∪ b)(a ∪ b)(a ∪ b)(a ∪ b)*' },
  /* The names of the states say what is even (e) and odd (o): first the a, then the b. */
  oddAEvenB: { kind: 'regular', alphabet: ab, asked: ['2006-09 1β'],
    text: '{w ∈ {a,b}* | η w έχει περιττό πλήθος από a και άρτιο από b}',
    has: w => count(w, 'a') % 2 === 1 && count(w, 'b') % 2 === 0,
    machine: table(ab, ['oe'], { ee: 'oe eo', oe: 'ee oo', eo: 'oo ee', oo: 'eo oe' }) },
  notOddAEvenB: { kind: 'regular', alphabet: ab, asked: ['2006-09 1β'],
    text: '{a,b}* − {w | η w έχει περιττό πλήθος από a και άρτιο από b}',
    has: w => !(count(w, 'a') % 2 === 1 && count(w, 'b') % 2 === 0),
    machine: table(ab, ['ee', 'eo', 'oo'], { ee: 'oe eo', oe: 'ee oo', eo: 'oo ee', oo: 'eo oe' }) },
  evenFrom92: { kind: 'regular', alphabet: a, asked: ['2007-07 4ε'],
    text: '{aⁿ | n άρτιος, n ≥ 92}',
    has: w => w.length % 2 === 0 && w.length >= 92,
    regex: 'a^92(aa)*' },
  evenAOddB: { kind: 'regular', alphabet: ab, asked: ['2007-09 1α'],
    text: '{a²ⁱb²ʲ⁺¹ | i, j ≥ 0}',
    has: blocks('ab', (n, m) => n % 2 === 0 && m % 2 === 1),
    regex: '(aa)*b(bb)*' },
  evenAboveRoot: { kind: 'regular', alphabet: a, asked: ['2007-09 4θ'],
    text: '{aⁿ | n άρτιος, n > √143 + 12}',
    has: w => w.length % 2 === 0 && w.length > Math.sqrt(143) + 12,
    regex: 'a^24(aa)*' },
  oddFrom3: { kind: 'regular', alphabet: a, asked: ['2008-02 1α'],
    text: '{a²ⁱ⁺³ | i ≥ 0}',
    has: w => w.length >= 3 && (w.length - 3) % 2 === 0,
    regex: 'aaa(aa)*' },
  by3And5: { kind: 'regular', alphabet: a, asked: ['2008-09 1α'],
    text: '{aⁿ | ο n διαιρείται και με το 3 και με το 5}',
    has: w => w.length % 3 === 0 && w.length % 5 === 0,
    regex: '(a^15)*' },
  atMostTwoA: { kind: 'regular', alphabet: ab, asked: ['2012-02 1α'],
    text: '{w ∈ {a,b}* | η w έχει το πολύ δύο a}',
    has: w => count(w, 'a') <= 2,
    regex: 'b*(a ∪ ε)b*(a ∪ ε)b*' },
  eitherOrder: { kind: 'regular', alphabet: ab, asked: ['2012-02 1β'],
    text: '{aⁱbʲ | i, j ≥ 0} ∪ {bⁱaʲ | i, j ≥ 0}',
    has: w => blocks('ab')(w) || blocks('ba')(w),
    regex: 'a*b* ∪ b*a*' },
  neitherOrder: { kind: 'regular', alphabet: ab, asked: ['2012-02 1β'],
    text: '{a,b}* − ({aⁱbʲ | i, j ≥ 0} ∪ {bⁱaʲ | i, j ≥ 0})',
    has: w => !blocks('ab')(w) && !blocks('ba')(w),
    regex: 'aa*bb*a(a ∪ b)* ∪ bb*aa*b(a ∪ b)*' },
  oddAbs: { kind: 'regular', alphabet: ab, asked: ['2012-09 1β'],
    text: '{(ab)ⁿ | n περιττός}',
    has: some((w, n) => n % 2 === 1 && w === 'ab'.repeat(n)),
    regex: 'ab(abab)*',
    grammar: rules('S → S a b S | a b') },
  bWithoutC: { kind: 'regular', alphabet: abc, asked: ['2014-03 1α'],
    text: '{w ∈ {a,b,c}* | η w έχει τουλάχιστον ένα b και κανένα c}',
    has: w => w.includes('b') && !w.includes('c'),
    regex: 'a*b(a ∪ b)*' },
  /* 2 is the only even prime, so the rest are odd anyway. */
  primeOrOddA: { kind: 'regular', alphabet: ab, asked: ['2014-03 1β'],
    text: '{w ∈ {a,b}* | το πλήθος των a στη w είναι πρώτος ή περιττός αριθμός}',
    has: w => { const n = count(w, 'a'); return prime(BigInt(n)) || n % 2 === 1; },
    regex: 'b*a(b*ab*a)*b* ∪ b*ab*ab*' },
  neitherPrimeNorOddA: { kind: 'regular', alphabet: ab, asked: ['2014-03 1β'],
    text: '{w ∈ {a,b}* | το πλήθος των a στη w δεν είναι ούτε πρώτος ούτε περιττός αριθμός}',
    has: w => { const n = count(w, 'a'); return !prime(BigInt(n)) && n % 2 === 0; },
    regex: 'b* ∪ b*ab*ab*ab*ab*(ab*ab*)*' },
  aThenSomeB: { kind: 'regular', alphabet: ab, asked: ['2014-03 2α', '2021-09 1α'],
    text: '{ab, abb, abbb, …}',
    has: blocks('ab', (n, m) => n === 1 && m >= 1),
    regex: 'abb*',
    grammar: rules('S → a A b, A → b A | ε, A → a B, B → b B, B → a B') },
  bothLetters: { kind: 'regular', alphabet: ab, asked: ['2014-07 1α'],
    text: '{w ∈ {a,b}* | η w έχει τουλάχιστον ένα a και τουλάχιστον ένα b}',
    has: w => w.includes('a') && w.includes('b'),
    regex: 'aa*b(a ∪ b)* ∪ bb*a(a ∪ b)*' },
  asThenBs: { kind: 'regular', alphabet: ab, asked: ['2014-07 2α', '2022-06 2β'],
    text: '{w ∈ {a,b}* | όλα τα a της w είναι πριν από όλα τα b}',
    has: blocks('ab'),
    regex: 'a*b*',
    grammar: rules('S → A B C, A → a A | ε, B → a B b | ε, C → C b | ε') },
  notEndingAa: { kind: 'regular', alphabet: ab, asked: ['2015-02 1α'],
    text: '{w ∈ {a,b}* | η w δεν τελειώνει σε aa}',
    has: w => !w.endsWith('aa'),
    regex: '((a ∪ b)*b ∪ ε)(a ∪ ε)' },
  /* 2021-06-1300 2α survives as «το πλήθος των a και b είναι περιττό». If it meant their sum, it is oddLength. */
  oddProduct: { kind: 'regular', alphabet: ab, asked: ['2015-02 1β', '2021-06-1300 2α'],
    text: '{w ∈ {a,b}* | το πλήθος των a επί το πλήθος των b στη w είναι περιττός αριθμός}',
    has: w => count(w, 'a') * count(w, 'b') % 2 === 1,
    machine: table(ab, ['oo'], { ee: 'oe eo', oe: 'ee oo', eo: 'oo ee', oo: 'eo oe' }) },
  oddPlusOdd: { kind: 'regular', alphabet: a, asked: ['2015-06 1α'],
    text: '{aⁿ⁺ᵐ | n, m περιττοί}',
    has: some((w, n) => n % 2 === 1 && (w.length - n) % 2 === 1),
    regex: 'aa(aa)*' },
  /* «Πριν», not «αμέσως πριν»: the # may be anywhere before. The other reading is bBeforeA with # in the place of b. */
  hashBeforeA: { kind: 'regular', alphabet: ['a', '#'], asked: ['2015-06 1β'],
    text: '{w ∈ {a,#}* | κάπου πριν από κάθε a υπάρχει τουλάχιστον ένα #}',
    has: each('a', (w, i) => w.lastIndexOf('#', i) >= 0),
    regex: 'ε ∪ #(a ∪ #)*' },
  evenTotal: { kind: 'regular', alphabet: ab, asked: ['2016-09 1α'],
    text: '{aⁿbᵐ | n + m άρτιος}',
    has: blocks('ab', (n, m) => (n + m) % 2 === 0),
    regex: '(aa)*(bb)* ∪ a(aa)*b(bb)*' },
  twoBSomeA: { kind: 'regular', alphabet: ab, asked: ['2016-09 1β'],
    text: '{w ∈ {a,b}* | η w έχει ακριβώς δύο b και τουλάχιστον δύο a}',
    has: w => count(w, 'b') === 2 && count(w, 'a') >= 2,
    regex: 'aaa*ba*ba* ∪ a*baaa*ba* ∪ a*ba*baaa* ∪ aa*baa*ba* ∪ aa*ba*baa* ∪ a*baa*baa*' },
  atLeastTwo: { kind: 'regular', alphabet: ab, asked: ['2017-06 1α'],
    text: '{aⁿbᵐ | n, m ≥ 0, n + m ≥ 2}',
    has: blocks('ab', (n, m) => n + m >= 2),
    regex: 'aaa*b* ∪ abb* ∪ bbb*' },
  productBy3: { kind: 'regular', alphabet: ab, asked: ['2017-06 1β', '2023-09 1β'],
    text: '{w ∈ {a,b}* | το πλήθος των a επί το πλήθος των b στη w είναι πολλαπλάσιο του 3}',
    has: w => count(w, 'a') * count(w, 'b') % 3 === 0,
    regex: '(b*ab*ab*a)*b* ∪ (a*ba*ba*b)*a*' },
  threeOnes: { kind: 'regular', alphabet: bits, asked: ['2017-06 2α', '2023-09 2α'],
    text: '{w ∈ {0,1}* | η w έχει τουλάχιστον τρία 1}',
    has: w => count(w, '1') >= 3,
    regex: '0*10*10*1(0 ∪ 1)*',
    grammar: rules('S → T 1 T 1 T 1 T, T → 0 T | 1 T | ε') },
  threesAndTwos: { kind: 'regular', alphabet: ab, asked: ['2017-09 1α'],
    text: '{a³ⁿ⁺¹b²ᵐ⁻¹ | n ≥ 0, m ≥ 1}',
    has: blocks('ab', (n, m) => n % 3 === 1 && m % 2 === 1),
    regex: '(aaa)*ab(bb)*' },
  /* The names of the states: the length so far divided by 3, and whether the a are even (e) or odd (o). */
  lengthBy3EvenA: { kind: 'regular', alphabet: ab, asked: ['2017-09 1β'],
    text: '{w ∈ {a,b}* | το |w| είναι πολλαπλάσιο του 3 και το πλήθος των a στη w είναι άρτιο}',
    has: w => w.length % 3 === 0 && count(w, 'a') % 2 === 0,
    machine: table(ab, ['0e'], { '0e': '1o 1e', '0o': '1e 1o', '1e': '2o 2e', '1o': '2e 2o', '2e': '0o 0e', '2o': '0e 0o' }) },
  bAfterA: { kind: 'regular', alphabet: ab, asked: ['2018-06 1α'],
    text: '{w ∈ {a,b}* | αμέσως μετά από κάθε a υπάρχει b}',
    has: each('a', (w, i) => w[i + 1] === 'b'),
    regex: '(b ∪ ab)*' },
  abOnce: { kind: 'regular', alphabet: ab, asked: ['2018-06 1β'],
    text: '{w ∈ {a,b}* | μέσα στη w το ab υπάρχει ακριβώς μία φορά}',
    has: w => count(w, 'ab') === 1,
    regex: 'b*aa*bb*a*' },
  aBeforeO: { kind: 'regular', alphabet: ['a', 'o'], asked: ['2018-06 2α'],
    text: '{w ∈ {a,o}* | αμέσως πριν από κάθε o υπάρχει a, και η w δεν τελειώνει σε a}',
    has: w => each('o', (w, i) => w[i - 1] === 'a')(w) && !w.endsWith('a'),
    regex: '(aa*o)*',
    grammar: rules('S → X a M o S | ε, X → X a X a | a | ε, M → M a M a | ε') },
  twoBAfterA: { kind: 'regular', alphabet: ab, asked: ['2019-06 1α'],
    text: '{w ∈ {a,b}* | αμέσως μετά από κάθε a υπάρχουν τουλάχιστον δύο b}',
    has: each('a', (w, i) => w.startsWith('bb', i + 1)),
    regex: '(b ∪ abb)*' },
  wrapped: { kind: 'regular', alphabet: ab, asked: ['2019-06 1β'],
    text: '{aⁿwbⁿ | n ≥ 0, w ∈ {a,b}*}',
    has: some((w, n) => 2 * n <= w.length && w.startsWith('a'.repeat(n)) && w.endsWith('b'.repeat(n))),
    regex: '(a ∪ b)*' },
  noDoubles: { kind: 'regular', alphabet: ab, asked: ['2019-09 1α'],
    text: '{w ∈ {a,b}* | μέσα στη w δεν υπάρχει ούτε το aa ούτε το bb}',
    has: w => !w.includes('aa') && !w.includes('bb'),
    regex: '(a ∪ ε)(ba)*(b ∪ ε)' },
  noAb: { kind: 'regular', alphabet: ab, asked: ['2020-07 1α'],
    text: '{w ∈ {a,b}* | μέσα στη w δεν υπάρχει το ab}',
    has: w => !w.includes('ab'),
    regex: 'b*a*' },
  /* Each of them starts with ab, and ab is one of them. */
  noAbToAnyLength: { kind: 'regular', alphabet: ab, asked: ['2021-09 1α'],
    text: '{w ∈ {a,b}* | μέσα στη w δεν υπάρχει καμία από τις ab, abb, abbb, …}',
    has: each('a', (w, i) => w[i + 1] !== 'b'),
    regex: 'b*a*' },
  atMostThreeB: { kind: 'regular', alphabet: ab, asked: ['2020-09 1α'],
    text: '{w ∈ {a,b}* | η w έχει το πολύ τρία b}',
    has: w => count(w, 'b') <= 3,
    regex: 'a*(b ∪ ε)a*(b ∪ ε)a*(b ∪ ε)a*' },
  sameAtBothEnds: { kind: 'regular', alphabet: ab, asked: ['2020-09 1β'],
    text: '{wuw | w, u ∈ {a,b}*}',
    has: some((w, n) => 2 * n <= w.length && w.endsWith(w.slice(0, n))),
    regex: '(a ∪ b)*' },
  /* The two kinds of turn alternate, so only the ends matter. */
  sameAbBa: { kind: 'regular', alphabet: ab, asked: ['2020-09 2β', '2025-09 4ε'],
    text: '{w ∈ {a,b}* | μέσα στη w το ab υπάρχει όσες φορές και το ba}',
    has: w => count(w, 'ab') === count(w, 'ba'),
    regex: 'ε ∪ a ∪ b ∪ a(a ∪ b)*a ∪ b(a ∪ b)*b' },
  differentAbBa: { kind: 'regular', alphabet: ab, asked: ['2020-09 2β'],
    text: '{a,b}* − {w | μέσα στη w το ab υπάρχει όσες φορές και το ba}',
    has: w => count(w, 'ab') !== count(w, 'ba'),
    regex: 'a(a ∪ b)*b ∪ b(a ∪ b)*a' },
  abOrBaNotBoth: { kind: 'regular', alphabet: ab, asked: ['2021-06-1300 1α'],
    text: '{w ∈ {a,b}* | μέσα στη w υπάρχει το ab ή το ba, αλλά όχι και τα δύο}',
    has: w => w.includes('ab') !== w.includes('ba'),
    regex: 'aa*bb* ∪ bb*aa*' },
  oddLength: { kind: 'regular', alphabet: bits, asked: ['2021-06-1300 4στ'],
    text: '{w ∈ {0,1}* | το |w| είναι περιττό}',
    has: w => w.length % 2 === 1,
    regex: '(0 ∪ 1)((0 ∪ 1)(0 ∪ 1))*' },
  noAbb: { kind: 'regular', alphabet: ab, asked: ['2021-06-1500 1α'],
    text: '{w ∈ {a,b}* | μέσα στη w δεν υπάρχει το abb}',
    has: w => !w.includes('abb'),
    regex: 'b*(a ∪ ab)*' },
  inOrder: { kind: 'regular', alphabet: trits, asked: ['2021-06-1500 1β'],
    text: '{0ⁱ1ʲ2ᵏ | i, j, k ≥ 0}',
    has: blocks('012'),
    regex: '0*1*2*' },
  outOfOrder: { kind: 'regular', alphabet: trits, asked: ['2021-06-1500 1β'],
    text: '{0,1,2}* − {0ⁱ1ʲ2ᵏ | i, j, k ≥ 0}',
    has: w => !blocks('012')(w),
    regex: '(0 ∪ 1 ∪ 2)*(10 ∪ 20 ∪ 21)(0 ∪ 1 ∪ 2)*' },
  evenProduct: { kind: 'regular', alphabet: ab, asked: ['2021-06-1500 2α'],
    text: '{aⁿbᵐ | n · m άρτιος}',
    has: blocks('ab', (n, m) => n * m % 2 === 0),
    regex: '(aa)*b* ∪ a*(bb)*' },
  bothAbAndBa: { kind: 'regular', alphabet: ab, asked: ['2022-06 1α'],
    text: '{w ∈ {a,b}* | μέσα στη w υπάρχει και το ab και το ba}',
    has: w => w.includes('ab') && w.includes('ba'),
    regex: 'aa*bb*a(a ∪ b)* ∪ bb*aa*b(a ∪ b)*' },
  notBothAAndB: { kind: 'regular', alphabet: abc, asked: ['2023-09 1α'],
    text: '{w ∈ {a,b,c}* | αν η w έχει a δεν έχει b, και αν έχει b δεν έχει a}',
    has: w => !(w.includes('a') && w.includes('b')),
    regex: '(a ∪ c)* ∪ (b ∪ c)*' },
  aaOrBbNotBoth: { kind: 'regular', alphabet: ab, asked: ['2024-06 1α'],
    text: '{w ∈ {a,b}* | μέσα στη w υπάρχει το aa ή το bb, αλλά όχι και τα δύο}',
    has: w => w.includes('aa') !== w.includes('bb'),
    regex: '(b ∪ ε)(a ∪ ab)*aa(a ∪ ba)*(b ∪ ε) ∪ (a ∪ ε)(b ∪ ba)*bb(b ∪ ab)*(a ∪ ε)' },
  base3By3: { kind: 'regular', alphabet: trits, asked: ['2024-06 4στ'],
    text: '{w ∈ {0,1,2}* | η w είναι αριθμός με βάση το 3 και διαιρείται με το 3}',
    has: w => numeral(w) && rest(w, 3, 3) === 0,
    regex: '0 ∪ (1 ∪ 2)(0 ∪ 1 ∪ 2)*0',
    machine: divider(trits, 3, 3) },
  abAndBaOnce: { kind: 'regular', alphabet: ab, asked: ['2024-09 1α', '2025-09 1α'],
    text: '{w ∈ {a,b}* | μέσα στη w το ab υπάρχει ακριβώς μία φορά, και το ba ακριβώς μία}',
    has: w => count(w, 'ab') === 1 && count(w, 'ba') === 1,
    regex: 'aa*bb*aa* ∪ bb*aa*bb*' },
  evenZerosEvenOnes: { kind: 'regular', alphabet: bits, asked: ['2024-09 4δ'],
    text: '{w ∈ {0,1}* | η w έχει άρτιο πλήθος από 0 και άρτιο από 1}',
    has: w => count(w, '0') % 2 === 0 && count(w, '1') % 2 === 0,
    regex: '(00 ∪ 11 ∪ (01 ∪ 10)(00 ∪ 11)*(01 ∪ 10))*',
    machine: table(bits, ['ee'], { ee: 'oe eo', oe: 'ee oo', eo: 'oo ee', oo: 'eo oe' }) },
  by7: { kind: 'regular', alphabet: digits, asked: ['2024-09 4ε'],
    text: '{w ∈ {0,1,…,9}* | η w είναι φυσικός αριθμός και διαιρείται με το 7}',
    has: w => numeral(w) && rest(w, 10, 7) === 0,
    machine: divider(digits, 10, 7) },
  binaryBy3: { kind: 'regular', alphabet: trits, asked: ['2025-06 4ε'],
    text: '{w ∈ {0,1,2}* | η w είναι αριθμός στο δυαδικό σύστημα και διαιρείται με το 3}',
    has: w => !w.includes('2') && numeral(w) && rest(w, 2, 3) === 0,
    regex: '0 ∪ 1(01*0)*1(0 ∪ 1(01*0)*1)*',
    machine: divider(trits, 2, 3) },
  /* The names of the states are the letters seen so far. */
  allThree: { kind: 'regular', alphabet: abc, asked: ['2025-09 2β'],
    text: '{w ∈ {a,b,c}* | η w έχει και a και b και c}',
    has: w => w.includes('a') && w.includes('b') && w.includes('c'),
    machine: table(abc, ['abc'], { '∅': 'a b c', a: 'a ab ac', b: 'ab b bc', c: 'ac bc c', ab: 'ab ab abc', ac: 'ac abc ac', bc: 'abc bc bc', abc: 'abc abc abc' }) },
  notAllThree: { kind: 'regular', alphabet: abc, asked: ['2023-09 2β', '2025-09 2β'],
    text: '{w ∈ {a,b,c}* | από τη w λείπει τουλάχιστον ένα από τα a, b, c}',
    has: w => !w.includes('a') || !w.includes('b') || !w.includes('c'),
    regex: '(a ∪ b)* ∪ (b ∪ c)* ∪ (a ∪ c)*' },
  bBeforeA: { kind: 'regular', alphabet: ab, asked: ['2026-06 1α'],
    text: '{w ∈ {a,b}* | αμέσως πριν από κάθε a υπάρχει b}',
    has: each('a', (w, i) => w[i - 1] === 'b'),
    regex: '(b ∪ ba)*' },
  thirdFromEndA: { kind: 'regular', alphabet: ab, asked: ['2026-06 2β'],
    text: '{w ∈ {a,b}* | το τρίτο γράμμα της w από το τέλος είναι a}',
    has: w => w.at(-3) === 'a',
    regex: '(a ∪ b)*a(a ∪ b)(a ∪ b)',
    machine: { alphabet: ab, states: ['q0', 'q1', 'q2', 'q3'], start: 'q0', finals: ['q3'],
      moves: [['q0', 'a', 'q0'], ['q0', 'b', 'q0'], ['q0', 'a', 'q1'], ['q1', 'a', 'q2'], ['q1', 'b', 'q2'], ['q2', 'a', 'q3'], ['q2', 'b', 'q3']] } },

  /* ---------- Context-free, from the slides ---------- */

  equal01: { kind: 'context-free', alphabet: bits, asked: [], slides: ['2 σ. 1'],
    text: '{w ∈ {0,1}* | η w έχει όσα 0 και 1}',
    has: w => count(w, '0') === count(w, '1'),
    grammar: rules('S → 0 S 1 | 1 S 0 | S S | ε'),
    winner: p => pow('0', p, '1', p) },
  anbn: { kind: 'context-free', alphabet: ab, asked: ['2006-02 2β', '2014-03 4στ'], slides: ['4 σ. 4'],
    text: '{aⁿbⁿ | n ≥ 0}',
    has: blocks('ab', (n, m) => n === m),
    grammar: rules('S → a S b | ε'),
    winner: p => pow('a', p, 'b', p) },
  parentheses: { kind: 'context-free', alphabet: round, asked: [], slides: ['4 σ. 5', '5 σ. 4'],
    text: '{w ∈ {(,)}* | κάθε παρένθεση που ανοίγει στη w κλείνει, και καμία δεν κλείνει χωρίς να έχει ανοίξει}',
    has: w => balanced(w, '(', ')'),
    grammar: rules('S → S S | ( S ) | ε'),
    winner: p => pow('(', p, ')', p) },
  nestedParentheses: { kind: 'context-free', alphabet: round, asked: [], slides: ['4 σ. 5'],
    text: '{(ⁿ)ⁿ | n ≥ 0}',
    has: blocks('()', (n, m) => n === m),
    grammar: rules('S → ( S ) | ε'),
    winner: p => pow('(', p, ')', p) },
  zerosOnes: { kind: 'context-free', alphabet: bits, asked: [], slides: ['5 σ. 1', '5 σ. 3'],
    text: '{0ⁿ1ⁿ | n ≥ 0}',
    has: blocks('01', (n, m) => n === m),
    grammar: rules('S → 0 S 1 | ε'),
    winner: p => pow('0', p, '1', p) },
  /* Between two neighbours there is either a sign or a parenthesis, and the word begins and ends like an expression. */
  expressions: { kind: 'context-free', alphabet: ['x', 'y', '+', '*', '(', ')'], asked: [], slides: ['5 σ. 5'],
    text: '{w | η w είναι αριθμητική έκφραση με τα σύμβολα x, y, +, *, (, )}',
    has: w => balanced(w, '(', ')') && /^[xy(]/.test(w) && /[xy)]$/.test(w) && !/[xy)][xy(]|[+*(][+*)]/.test(w),
    grammar: rules('S → E, E → T | T + E, T → F | F * T, F → x | y | ( E )'),
    winner: p => pow('(', p, 'x', 1, ')', p) },
  evenPalindromes01: { kind: 'context-free', alphabet: bits, asked: [], slides: ['5 σ. 6'],
    text: '{wwᴿ | w ∈ {0,1}*}',
    has: w => w.length % 2 === 0 && w === reverse(w),
    grammar: rules('S → ε | 0 S 0 | 1 S 1'),
    winner: p => pow('0', p, '1', 2, '0', p) },
  mirrored01: { kind: 'context-free', alphabet: marked, asked: [], slides: ['5 σ. 12'],
    text: '{w#wᴿ | w ∈ {0,1}*}',
    has: parts((x, y) => y === reverse(x)),
    grammar: rules('S → 0 S 0 | 1 S 1 | #'),
    winner: p => pow('0', p, '#', 1, '0', p) },
  brackets: { kind: 'context-free', alphabet: square, asked: [], slides: ['5 σ. 13'],
    text: '{w ∈ {[,]}* | κάθε αγκύλη που ανοίγει στη w κλείνει, και καμία δεν κλείνει χωρίς να έχει ανοίξει}',
    has: w => balanced(w, '[', ']'),
    grammar: rules('S → ε | [ S ] | S S'),
    winner: p => pow('[', p, ']', p) },
  anbnThenC: { kind: 'context-free', alphabet: abc, asked: ['2020-07 2β'], slides: ['6 σ. 5'],
    text: '{aⁿbⁿcᵐ | n, m ≥ 0}',
    has: blocks('abc', (i, j) => i === j),
    grammar: rules('S → X C, X → a X b | ε, C → c C | ε'),
    winner: p => pow('a', p, 'b', p) },
  aThenBmcm: { kind: 'context-free', alphabet: abc, asked: [], slides: ['6 σ. 5'],
    text: '{aⁿbᵐcᵐ | n, m ≥ 0}',
    has: blocks('abc', (i, j, k) => j === k),
    grammar: rules('S → a S | X, X → b X c | ε'),
    winner: p => pow('b', p, 'c', p) },

  /* ---------- Context-free, from the exams ---------- */

  anbnFrom3: { kind: 'context-free', alphabet: ab, asked: ['2006-02 2α'],
    text: '{aⁿbⁿ | n > 2}',
    has: blocks('ab', (n, m) => n === m && n > 2),
    grammar: rules('S → a S b | a a a b b b'),
    winner: p => pow('a', p + 2, 'b', p + 2) },
  notAnbn: { kind: 'context-free', alphabet: ab, asked: ['2006-02 2β', '2019-09 4ε'],
    text: '{a,b}* − {aⁿbⁿ | n ≥ 0}',
    has: w => !blocks('ab', (n, m) => n === m)(w),
    grammar: rules(`S → U b a U | D, ${AS_NOT_BS}, ${ANY_AB}`),
    winner: p => pow('a', p, 'b', p + gap(p)) },
  equalAb: { kind: 'context-free', alphabet: ab, asked: ['2006-09 1α', '2016-09 2α'],
    text: '{w ∈ {a,b}* | η w έχει όσα a και b}',
    has: w => count(w, 'a') === count(w, 'b'),
    grammar: rules('S → a S b | b S a | S S | ε'),
    winner: p => pow('a', p, 'b', p) },
  evenAnbn: { kind: 'context-free', alphabet: ab, asked: ['2006-09 2γ'],
    text: '{a²ⁿb²ⁿ | n ≥ 0}',
    has: blocks('ab', (n, m) => n === m && n % 2 === 0),
    grammar: rules('S → a a S b b | ε'),
    winner: p => pow('a', 2 * p, 'b', 2 * p) },
  evenPalindromes: { kind: 'context-free', alphabet: ab, asked: ['2007-07 2α'],
    text: '{wwᴿ | w ∈ {a,b}*}',
    has: w => w.length % 2 === 0 && w === reverse(w),
    grammar: rules('S → a S a | b S b | ε'),
    winner: p => pow('a', p, 'b', 2, 'a', p) },
  palindromes: { kind: 'context-free', alphabet: ab, asked: ['2007-09 2α'],
    text: '{w ∈ {a,b}* | w = wᴿ}',
    has: w => w === reverse(w),
    grammar: rules('S → a S a | b S b | a | b | ε'),
    winner: p => pow('a', p, 'b', 1, 'a', p) },
  notEqualAb: { kind: 'context-free', alphabet: ab, asked: ['2008-02 1β'],
    text: '{w ∈ {a,b}* | η w δεν έχει όσα a και b}',
    has: w => count(w, 'a') !== count(w, 'b'),
    grammar: rules('S → A | B, A → T a A | T a T, B → T b B | T b T, T → a T b | b T a | T T | ε'),
    winner: p => pow('a', p, 'b', p + gap(p)) },
  doubleAndOne: { kind: 'context-free', alphabet: ab, asked: ['2008-02 2α'],
    text: '{aⁿb²ⁿ⁺¹ | n ≥ 0}',
    has: blocks('ab', (n, m) => m === 2 * n + 1),
    grammar: rules('S → a S b b | b'),
    winner: p => pow('a', p, 'b', 2 * p + 1) },
  aNotAsManyB: { kind: 'context-free', alphabet: ab, asked: ['2008-02 2β', '2015-02 2β'],
    text: '{aⁿbᵐ | n ≠ m}',
    has: blocks('ab', (n, m) => n !== m),
    grammar: rules('S → a S b | A | B, A → a A | a, B → b B | b'),
    winner: p => pow('a', p, 'b', p + gap(p)) },
  mirrored: { kind: 'context-free', alphabet: abc, asked: ['2008-09 2α'],
    text: '{wcwᴿ | w ∈ {a,b}*}',
    has: w => count(w, 'c') === 1 && w === reverse(w),
    grammar: rules('S → a S a | b S b | c'),
    winner: p => pow('a', p, 'c', 1, 'a', p) },
  notAllEqual: { kind: 'context-free', alphabet: abc, asked: ['2008-09 2β', '2012-02 2β', '2015-06 2β'],
    text: '{aⁱbʲcᵏ | i ≠ j ή j ≠ k}',
    has: blocks('abc', (i, j, k) => i !== j || j !== k),
    grammar: rules(`S → D C | E F, ${AS_NOT_BS}, F → b F c | B | G, G → c G | c, C → c C | ε, E → a E | ε`),
    winner: p => pow('a', p, 'b', p + gap(p), 'c', p + gap(p)) },
  differentOrEqual: { kind: 'context-free', alphabet: abc, asked: ['2012-09 2α'],
    text: '{aⁱbʲcᵏ | i ≠ j ή j = k}',
    has: blocks('abc', (i, j, k) => i !== j || j === k),
    grammar: rules(`S → D C | E F, ${AS_NOT_BS}, F → b F c | ε, C → c C | ε, E → a E | ε`),
    winner: p => pow('a', p, 'b', p + gap(p)) },
  doubleEitherWay: { kind: 'context-free', alphabet: ab, asked: ['2012-09 2β'],
    text: '{aⁿbᵐ | n = 2m ή m = 2n}',
    has: blocks('ab', (n, m) => n === 2 * m || m === 2 * n),
    grammar: rules('S → X | Y, X → a a X b | ε, Y → a Y b b | ε'),
    winner: p => pow('a', p, 'b', 2 * p) },
  asManyCAsA: { kind: 'context-free', alphabet: ['a', 'b', 'c', 'd'], asked: ['2014-03 2β'],
    text: '{aⁱbʲcⁱdᵏ | i, j, k ≥ 0}',
    has: blocks('abcd', (i, j, k) => i === k),
    grammar: rules('S → X D, X → a X c | B, B → b B | ε, D → d D | ε'),
    winner: p => pow('a', p, 'c', p) },
  /* The second set is the first one with n and m swapped. */
  sameSetTwice: { kind: 'context-free', alphabet: abc, asked: ['2014-07 2β'],
    text: '{aⁿbᵐcᵐ | n, m ≥ 0} ∩ {aᵐbⁿcⁿ | n, m ≥ 0}',
    has: w => blocks('abc', (n, m, k) => m === k)(w) && blocks('abc', (m, n, k) => n === k)(w),
    grammar: rules('S → a S | X, X → b X c | ε'),
    winner: p => pow('b', p, 'c', p) },
  walkToDiagonal: { kind: 'context-free', alphabet: walk, asked: ['2016-09 2β'],
    text: '{w ∈ {u,r}* | από το (0,0), με u για πάνω και r για δεξιά, η w βγάζει σε σημείο (z, z)}',
    has: w => count(w, 'r') === count(w, 'u'),
    grammar: rules('S → u S r | r S u | S S | ε'),
    winner: p => pow('u', p, 'r', p) },
  walkBelowDiagonal: { kind: 'context-free', alphabet: walk, asked: ['2017-06 2β'],
    text: '{w ∈ {u,r}* | από το (0,0), με u για πάνω και r για δεξιά, η w βγάζει σε σημείο (m, n) με m ≥ n}',
    has: w => count(w, 'r') >= count(w, 'u'),
    grammar: rules('S → u S r | r S u | S S | r | ε'),
    winner: p => pow('u', p, 'r', p) },
  threePairs: { kind: 'context-free', alphabet: ['a', 'b', 'c', 'd', 'e', 'j'], asked: ['2017-09 2α'],
    text: '{aⁿbⁿcᵐdᵐeᵏjᵏ | n, m, k ≥ 0}',
    has: blocks('abcdej', (n, n2, m, m2, k, k2) => n === n2 && m === m2 && k === k2),
    grammar: rules('S → X Y Z, X → a X b | ε, Y → c Y d | ε, Z → e Z j | ε'),
    winner: p => pow('a', p, 'b', p) },
  sumInMiddleC: { kind: 'context-free', alphabet: abc, asked: ['2017-09 2β'],
    text: '{aⁿcⁿ⁺ᵐbᵐ | n, m ≥ 0}',
    has: blocks('acb', (n, k, m) => k === n + m),
    grammar: rules('S → X Y, X → a X c | ε, Y → c Y b | ε'),
    winner: p => pow('a', p, 'c', p) },
  oneShorter: { kind: 'context-free', alphabet: marked, asked: ['2018-06 2β', '2021-06-1500 4ε', '2023-09 4ε'],
    text: '{x#y | x, y ∈ {0,1}*, |x| = |y| − 1}',
    has: parts((x, y) => x.length === y.length - 1),
    grammar: rules('S → 0 S 0 | 0 S 1 | 1 S 0 | 1 S 1 | # 0 | # 1'),
    winner: p => pow('0', p, '#', 1, '0', p + 1) },
  eitherWay: { kind: 'context-free', alphabet: abc, asked: ['2019-06 2α'],
    text: '{aᵐbⁿcⁿ | m ≤ n ή n ≤ m}',
    has: blocks('abc', (m, n, k) => n === k && (m <= n || n <= m)),
    grammar: rules('S → a S | X, X → b X c | ε'),
    winner: p => pow('b', p, 'c', p) },
  notSquares: { kind: 'context-free', alphabet: ab, asked: ['2019-06 2β'],
    text: '{a,b}* − {ww | w ∈ {a,b}*}',
    has: w => w.slice(0, w.length / 2) !== w.slice(w.length / 2),
    grammar: rules('S → A | B | A B | B A, A → a | a A a | a A b | b A a | b A b, B → b | a B a | a B b | b B a | b B b'),
    winner: p => pow('a', p, 'b', 1, 'a', p + gap(p), 'b', 1) },
  sameAroundB: { kind: 'context-free', alphabet: ab, asked: ['2019-06 4γ'],
    text: '{aⁿbaⁿ | n ≥ 0}',
    has: blocks('aba', (n, one, m) => one === 1 && n === m),
    grammar: rules('S → a S a | b'),
    winner: p => pow('a', p, 'b', 1, 'a', p) },
  /* The n of the definition is known, here and in oneMoreB: the a in front of the first b. */
  endsAsItBegins: { kind: 'context-free', alphabet: ab, asked: ['2019-09 1β'],
    text: '{aⁿbwaⁿ | n ≥ 0, w ∈ {a,b}*}',
    has: w => { const n = w.indexOf('b'); return n >= 0 && 2 * n < w.length && w.endsWith('a'.repeat(n)); },
    grammar: rules(`S → a S a | b U, ${ANY_AB}`),
    winner: p => pow('a', p, 'b', 1, 'a', p) },
  dForEach: { kind: 'context-free', alphabet: ['a', 'b', 'c', 'd'], asked: ['2019-09 2α'],
    text: '{aⁱbʲcᵏdˡ | l = i + j + k}',
    has: blocks('abcd', (i, j, k, l) => l === i + j + k),
    grammar: rules('S → a S d | X, X → b X d | Y, Y → c Y d | ε'),
    winner: p => pow('a', p, 'd', p) },
  /* The variables say what w has so far, first a and then b: S both even, A odd and even, B even and odd, C both odd. */
  mirroredEvenOdd: { kind: 'context-free', alphabet: [...ab, '#'], asked: ['2019-09 2β'],
    text: '{w#wᴿ | w ∈ {a,b}*, η w έχει άρτιο πλήθος από a και περιττό από b}',
    has: parts((x, y) => y === reverse(x) && count(x, 'a') % 2 === 0 && count(x, 'b') % 2 === 1),
    grammar: rules('S → a A a | b B b, A → a S a | b C b, B → a C a | b S b | #, C → a B a | b A b'),
    winner: p => pow('a', 2 * p, 'b', 1, '#', 1, 'b', 1, 'a', 2 * p) },
  oneMoreB: { kind: 'context-free', alphabet: ab, asked: ['2019-09 4γ'],
    text: '{aⁿbⁿ⁺¹w | n ≥ 0, w ∈ {a,b}*}',
    has: w => { const n = w.indexOf('b'); return n >= 0 && w.startsWith('b'.repeat(n + 1), n); },
    grammar: rules(`S → X b U, X → a X b | ε, ${ANY_AB}`),
    winner: p => pow('a', p, 'b', p + 1) },
  bForEach: { kind: 'context-free', alphabet: ['a', 'b', 'c', 'd'], asked: ['2020-07 2α'],
    text: '{aⁱbʲcᵏdˡ | j = i + k + l}',
    has: blocks('abcd', (i, j, k, l) => j === i + k + l),
    grammar: rules('S → X Y, X → a X b | ε, Y → b Y d | Z, Z → b Z c | ε'),
    winner: p => pow('a', p, 'b', p) },
  notAnbnThenC: { kind: 'context-free', alphabet: abc, asked: ['2020-07 2β'],
    text: '{a,b,c}* − {aⁿbⁿcᵐ | n, m ≥ 0}',
    has: w => !blocks('abc', (i, j) => i === j)(w),
    grammar: rules(`S → U b a U | U c a U | U c b U | D C, ${AS_NOT_BS}, C → c C | ε, ${ANY_ABC}`),
    winner: p => pow('a', p, 'b', p + gap(p)) },
  threeForTwo: { kind: 'context-free', alphabet: ['a', 'b', 'c', 'd'], asked: ['2020-09 2α'],
    text: '{a³ⁿb²ⁿcᵏd²ᵏ | n, k ≥ 0}',
    has: blocks('abcd', (i, j, k, l) => i % 3 === 0 && 2 * i === 3 * j && l === 2 * k),
    grammar: rules('S → X Y, X → a a a X b b | ε, Y → c Y d d | ε'),
    winner: p => pow('a', 3 * p, 'b', 2 * p) },
  notPalindromes: { kind: 'context-free', alphabet: ab, asked: ['2021-06-1300 2β', '2024-06 4ζ'],
    text: '{w ∈ {a,b}* | w ≠ wᴿ}',
    has: w => w !== reverse(w),
    grammar: rules(`S → a S a | b S b | a U b | b U a, ${ANY_AB}`),
    winner: p => pow('a', p, 'b', 1, 'a', p + gap(p)) },
  onesInFront: { kind: 'context-free', alphabet: bits, asked: ['2021-06-1300 4ε'],
    text: '{xy | x ∈ {1}*, y ∈ {0,1}*, |x| = |y|}',
    has: w => w.length % 2 === 0 && w.startsWith('1'.repeat(w.length / 2)),
    grammar: rules('S → 1 S 0 | 1 S 1 | ε'),
    winner: p => pow('1', p, '0', p) },
  /* The opponent repeats a 1 of the front, or two letters of an odd word, and never leaves. */
  onesInFrontOrOdd: { kind: 'context-free', alphabet: bits, asked: ['2021-06-1300 4στ'],
    text: '{xy | x ∈ {1}*, y ∈ {0,1}*, |x| = |y|} ∪ {w ∈ {0,1}* | το |w| είναι περιττό}',
    has: w => w.length % 2 === 1 || w.startsWith('1'.repeat(w.length / 2)),
    grammar: rules('S → X | O, X → 1 X 0 | 1 X 1 | ε, O → 0 E | 1 E, E → 0 O | 1 O | ε') },
  moreAOrMoreC: { kind: 'context-free', alphabet: ['a', 'b', 'c', 'd'], asked: ['2021-09 2α'],
    text: '{aⁿbᵐcʳdᵏ | n > m ή r > k}',
    has: blocks('abcd', (n, m, r, k) => n > m || r > k),
    grammar: rules('S → X C D | A B Y, X → a X b | a A, Y → c Y d | c C, A → a A | ε, B → b B | ε, C → c C | ε, D → d D | ε'),
    winner: p => pow('a', p + 1, 'b', p) },
  reversedInside: { kind: 'context-free', alphabet: marked, asked: ['2018-06 4ζ', '2021-09 2β'],
    text: '{w#x | w, x ∈ {0,1}*, μέσα στη x υπάρχει η wᴿ}',
    has: parts((w, x) => x.includes(reverse(w))),
    grammar: rules('S → X U, X → 0 X 0 | 1 X 1 | # U, U → 0 U | 1 U | ε'),
    winner: p => pow('0', p, '#', 1, '0', p) },
  aNotAsManyBThenC: { kind: 'context-free', alphabet: abc, asked: ['2022-06 2α'],
    text: '{aⁱbʲcᵏ | i ≠ j}',
    has: blocks('abc', (i, j) => i !== j),
    grammar: rules(`S → D C, ${AS_NOT_BS}, C → c C | ε`),
    winner: p => pow('a', p, 'b', p + gap(p)) },
  atMostDouble: { kind: 'context-free', alphabet: ab, asked: ['2024-06 2α'],
    text: '{aᵐbⁿ | m ≤ 2n}',
    has: blocks('ab', (m, n) => m <= 2 * n),
    grammar: rules('S → a a S b | a S b | S b | ε'),
    winner: p => pow('a', 2 * p, 'b', p) },
  /* The answer to «find a context-free language whose complement is not»: its complement is anbncn. */
  notAnbncn: { kind: 'context-free', alphabet: abc, asked: ['2024-06 2β'],
    text: '{a,b,c}* − {aⁿbⁿcⁿ | n ≥ 0}',
    has: w => !blocks('abc', (i, j, k) => i === j && j === k)(w),
    grammar: rules(`S → U b a U | U c a U | U c b U | D C | E F, ${AS_NOT_BS}, F → b F c | B | G, G → c G | c, C → c C | ε, E → a E | ε, ${ANY_ABC}`),
    winner: p => pow('a', p, 'b', p + gap(p), 'c', p + gap(p)) },
  palindromesWithTwoA: { kind: 'context-free', alphabet: ab, asked: ['2024-09 2α'],
    text: '{w ∈ {a,b}* | w = wᴿ, και η w έχει τουλάχιστον δύο a}',
    has: w => w === reverse(w) && count(w, 'a') >= 2,
    grammar: rules('S → b S b | a P a, P → a P a | b P b | a | b | ε'),
    winner: p => pow('a', p, 'b', 1, 'a', p) },
  palindromes01: { kind: 'context-free', alphabet: bits, asked: ['2024-09 2β'],
    text: '{w ∈ {0,1}* | w = wᴿ}',
    has: w => w === reverse(w),
    grammar: rules('S → 0 S 0 | 1 S 1 | 0 | 1 | ε'),
    winner: p => pow('0', p, '1', 1, '0', p) },
  sumInMiddleB: { kind: 'context-free', alphabet: ab, asked: ['2024-09 4στ'],
    text: '{aⁱbʲaᵏ | i + k = j}',
    has: blocks('aba', (i, j, k) => i + k === j),
    grammar: rules('S → X Y, X → a X b | ε, Y → b Y a | ε'),
    winner: p => pow('a', p, 'b', p) },
  pairs: { kind: 'context-free', alphabet: abc, asked: ['2025-09 2α'],
    text: '{(ab)ⁿ(bc)ᵐ(ac)ⁿ | m, n ≥ 0}',
    has: w => { const n = count(w, 'ab'), m = w.length / 2 - 2 * n; return m >= 0 && w === 'ab'.repeat(n) + 'bc'.repeat(m) + 'ac'.repeat(n); },
    grammar: rules('S → a b S a c | X, X → b c X | ε'),
    winner: p => pow('ab', p, 'ac', p) },
  sumInMiddle: { kind: 'context-free', alphabet: abc, asked: ['2026-06 2α'],
    text: '{aⁱbʲcᵏ | i, j, k ≥ 0, j = i + k}',
    has: blocks('abc', (i, j, k) => j === i + k),
    grammar: rules('S → X Y, X → a X b | ε, Y → b Y c | ε'),
    winner: p => pow('a', p, 'b', p) },

  /* ---------- Not context-free, but decidable ---------- */

  decimalPrimes: { kind: 'decidable', alphabet: digits, asked: [], slides: ['1 σ. 9'],
    text: '{w ∈ {0,1,…,9}* | η w είναι πρώτος αριθμός στο δεκαδικό σύστημα}',
    has: w => numeral(w) && prime(BigInt(w)),
    winner: p => p > 100 ? null : String(primeFrom(10n ** BigInt(p))) },
  binaryPrimes: { kind: 'decidable', alphabet: bits, asked: [], slides: ['1 σ. 9'],
    text: '{w ∈ {0,1}* | η w είναι πρώτος αριθμός στο δυαδικό σύστημα}',
    has: w => numeral(w) && prime(BigInt('0b' + w)),
    winner: p => p > 400 ? null : primeFrom(2n ** BigInt(p)).toString(2) },
  anbncn: { kind: 'decidable', alphabet: abc, asked: [], slides: ['6 σ. 4', '6 σ. 5'],
    text: '{aⁿbⁿcⁿ | n ≥ 0}',
    has: blocks('abc', (i, j, k) => i === j && j === k),
    winner: p => { const m = Math.floor(p / 3) + 1; return pow('a', m, 'b', m, 'c', m); } },
  cubes: { kind: 'decidable', alphabet: a, asked: ['2006-09 2α'],
    text: '{aᵐ | m = n³, n ≥ 0}',
    has: some((w, n) => n ** 3 === w.length),
    winner: p => { let n = 1; while (n ** 3 <= p) n++; return pow('a', n ** 3); } },
  powersOf2: { kind: 'decidable', alphabet: a, asked: ['2007-07 1α'],
    text: '{aᵐ | m = 2ⁿ, n ≥ 0}',
    has: some((w, n) => 2 ** n === w.length),
    winner: p => { let m = 1; while (m <= p) m *= 2; return pow('a', m); } },
  root2: { kind: 'decidable', alphabet: ['.', ...digits], asked: ['2008-02 3α'],
    text: '{1, 1.4, 1.41, 1.414, …}, οι αρχές του √2 στο δεκαδικό σύστημα',
    has: startsRoot2,
    winner: p => { if (p > 400) return null; let w = '1.'; do w += digits.find(d => startsRoot2(w + d)); while (w.length <= p); return w; } },
  /* The opponent repeats as many letters as a divisor of n, and n stays composite. With at most p letters and n = q² they cannot. */
  compositeLength: { kind: 'decidable', alphabet: a, asked: ['2008-02 4δ'],
    text: '{aⁿ | n σύνθετος αριθμός}',
    has: w => w.length > 1 && !prime(BigInt(w.length)),
    winner: p => pow('a', Number(primeFrom(BigInt(p + 1))) ** 2), duel: 'regular' },
  primeLength: { kind: 'decidable', alphabet: a, asked: [],
    text: '{aⁿ | n πρώτος αριθμός}',
    has: w => prime(BigInt(w.length)),
    winner: p => pow('a', Number(primeFrom(BigInt(p + 1)))) },
  equalAbc: { kind: 'decidable', alphabet: abc, asked: ['2008-02 4ε'],
    text: '{w ∈ {a,b,c}* | η w έχει όσα a, τόσα b και τόσα c}',
    has: w => count(w, 'a') === count(w, 'b') && count(w, 'b') === count(w, 'c'),
    winner: p => pow('a', p, 'b', p, 'c', p), duel: 'regular' },
  repeatedBlocks: { kind: 'decidable', alphabet: ab, asked: ['2012-09 1α'],
    text: '{(aⁿbᵐ)ʳ | n, m, r ≥ 0}',
    has: w => { const [one] = /^a*b*/.exec(w); return w === one.repeat(w.length / (one.length || 1)); },
    winner: p => pow('a', p, 'b', 1, 'a', p, 'b', 1), duel: 'regular' },
  anbnan: { kind: 'decidable', alphabet: ab, asked: ['2015-02 4δ'],
    text: '{aⁿbⁿaⁿ | n ≥ 0}',
    has: blocks('aba', (i, j, k) => i === j && j === k),
    winner: p => { const m = Math.floor(p / 3) + 1; return pow('a', m, 'b', m, 'a', m); } },
  squares: { kind: 'decidable', alphabet: ab, asked: ['2019-06 2β', '2019-06 4δ'],
    text: '{ww | w ∈ {a,b}*}',
    has: w => w.slice(0, w.length / 2) === w.slice(w.length / 2),
    winner: p => pow('a', p, 'b', 1, 'a', p, 'b', 1), duel: 'regular' },
  stairs: { kind: 'decidable', alphabet: marked, asked: ['2021-06-1500 4στ'],
    text: '{x#y#z | x, y, z ∈ {0,1}*, |x| = |y| − 1 = |z| − 2}',
    has: parts((x, y, z) => x.length === y.length - 1 && x.length === z.length - 2),
    winner: p => { const m = Math.floor(p / 3) + 1; return pow('0', m, '#', 1, '0', m + 1, '#', 1, '0', m + 2); } },
  growing: { kind: 'decidable', alphabet: marked, asked: ['2023-09 4στ'],
    text: '{x#y#z | x, y, z ∈ {0,1}*, |x| < |y| < |z|}',
    has: parts((x, y, z) => x.length < y.length && y.length < z.length),
    winner: p => { const m = Math.floor(p / 3) + 1; return pow('0', m, '#', 1, '0', m + 1, '#', 1, '0', m + 2); } },
  fibonacciLength: { kind: 'decidable', alphabet: a, asked: ['2026-06 4ε'],
    text: '{aⁿ | n αριθμός Fibonacci}',
    has: w => { let x = 0, y = 1; while (x < w.length) [x, y] = [y, x + y]; return x === w.length; },
    winner: p => { let x = 1, y = 2; while (x <= p) [x, y] = [y, x + y]; return pow('a', x); } }
};

for (const L of Object.values(LANGUAGES)) {
  const { has, winner } = L, inside = new RegExp(`^[${L.alphabet.map(s => s.replace(/\W/, '\\$&')).join('')}]*$`);
  L.has = w => inside.test(w) && has(w);
  if (!winner) continue;
  L.winner = p => Number.isInteger(p) && p >= 0 && p <= LONGEST ? winner(p) : null;
  L.duel ??= L.kind === 'decidable' ? 'contextFree' : 'regular';
}
