// Checks of part C (20-27) and of the grammars in the mock exams: every grammar against the rule it is said to have.
const T = '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/theory/';
const G = await import(T + 'grammar.js'), P = await import(T + 'pushdown.js'), W = await import(T + 'words.js');
let bad = 0;
const cnt = (w, l) => [...w].filter(c => c === l).length, rev = W.reverse;
const g = (name, text, has, alphabet = ['a', 'b'], max = { 1: 24, 2: 11, 3: 8, 4: 7 }[alphabet.length]) => {
  const gr = G.parse(text, alphabet), in_ = new Set(G.words(gr, max, { limit: 400000, alphabet })); let n = 0, k = 0;
  for (const w of W.upTo(alphabet, max, 2e6)) { const y = !!has(w); n++; if (y) k++; if (in_.has(w) !== y) { bad++; return console.log('WRONG', name, '|', text, '| on', W.show(w), 'grammar', in_.has(w), 'rule', y); } }
  console.log('ok', name, `| ${k} of ${n}`, '| useless:', G.useless(gr).join(' ') || '-');
};
const p = (name, m, has, max = 9) => { for (const w of W.upTo(m.alphabet, max, 1e6)) if (P.accepts(m, w) !== !!has(w)) { bad++; return console.log('WRONG pda', name, 'on', W.show(w), P.accepts(m, w)); } console.log('ok pda', name, P.problems(m).map(x => x.kind).join(' ')); };
const m = (re, f) => w => { const x = re.exec(w); return !!x && (!f || f(...x.slice(1).map(s => s.length))); };
const ab = ['a', 'b'], abc = ['a', 'b', 'c'], abcd = ['a', 'b', 'c', 'd'], O = ['0', '1'];
g('a^n b^n', 'S → aSb | ε', m(/^(a*)(b*)$/, (n, k) => n === k));
g('a^n b^m, m ≥ n', 'S → aSb | T\nT → bT | ε', m(/^(a*)(b*)$/, (n, k) => k >= n));
g('S → TT, T → aT | b', 'S → TT\nT → aT | b', w => /^a*ba*b$/.test(w));
g('a^n b a^n', 'S → aSa | b', m(/^(a*)b(a*)$/, (n, k) => n === k));
g('two twins', 'S → aSb | ab | ε', m(/^(a*)(b*)$/, (n, k) => n === k));
g('a^n b^{3n}', 'S → aSbbb | ε', m(/^(a*)(b*)$/, (n, k) => k === 3 * n));
g('a^2n b^m', 'S → AB\nA → aaA | ε\nB → bB | ε', w => /^(aa)*b*$/.test(w));
g('a^{3n}b^{2n}c^k d^{2k}', 'S → AB\nA → aaaAbb | ε\nB → cBdd | ε', m(/^(a*)(b*)(c*)(d*)$/, (x, y, z, t) => x % 3 === 0 && y === 2 * x / 3 && t === 2 * z), abcd);
g('d = a+b+c', 'S → aSd | T\nT → bTd | U\nU → cUd | ε', m(/^(a*)(b*)(c*)(d*)$/, (x, y, z, t) => t === x + y + z), abcd);
g('b = a+c', 'S → XY\nX → aXb | ε\nY → bYc | ε', m(/^(a*)(b*)(c*)$/, (x, y, z) => y === x + z), abc);
g('b = a+c+d', 'S → XY\nX → aXb | ε\nY → bYd | Z\nZ → bZc | ε', m(/^(a*)(b*)(c*)(d*)$/, (x, y, z, t) => y === x + z + t), abcd);
g('i ≠ j, c free', 'S → XC | YC\nX → aXb | aX | a\nY → aYb | Yb | b\nC → cC | ε', m(/^(a*)(b*)(c*)$/, (x, y) => x !== y), abc);
g('m ≤ 2n', 'S → aaSb | aSb | Sb | ε', m(/^(a*)(b*)$/, (x, y) => x <= 2 * y));
g('n ≤ m ≤ 2n (b, m) a^n b^m', 'S → aSb | aSbb | ε', m(/^(a*)(b*)$/, (n, k) => n <= k && k <= 2 * n));
g('a^i b^j c^i d^k', 'S → TD\nT → aTc | B\nB → bB | ε\nD → dD | ε', m(/^(a*)(b*)(c*)(d*)$/, (x, y, z) => x === z), abcd);
g('(ab)^n (bc)^m (ac)^n', 'S → abSac | T\nT → bcT | ε', w => { const x = /^((?:ab)*)((?:bc)*)((?:ac)*)$/.exec(w); return !!x && x[1].length === x[3].length; }, abc, 10);
g('m = 2n or n = 2m', 'S → X | Y\nX → aXbb | ε\nY → aaYb | ε', m(/^(a*)(b*)$/, (n, k) => k === 2 * n || n === 2 * k));
g('palindromes, two a at least', 'S → bSb | aPa\nP → aPa | bPb | a | b | ε', w => w === rev(w) && cnt(w, 'a') >= 2);
g('n > m or r > k', 'S → XCD | ABY\nX → aXb | aX | a\nY → cYd | cY | c\nA → aA | ε\nB → bB | ε\nC → cC | ε\nD → dD | ε', m(/^(a*)(b*)(c*)(d*)$/, (x, y, z, t) => x > y || z > t), abcd);
g('i ≠ j or j = k', 'S → XC | YC | AZ\nX → aXb | aX | a\nY → aYb | Yb | b\nZ → bZc | ε\nA → aA | ε\nC → cC | ε', m(/^(a*)(b*)(c*)$/, (x, y, z) => x !== y || y === z), abc);
g('x#y same length', 'S → DSD | #\nD → 0 | 1', w => { const x = w.split('#'); return x.length === 2 && x[0].length === x[1].length; }, ['0', '1', '#']);
g('a^n b^n a^m b^m', 'S → XX\nX → aXb | ε', w => { for (let i = 0; i <= w.length; i++) { const f = s => /^(a*)(b*)$/.test(s) && cnt(s, 'a') === cnt(s, 'b'); if (f(w.slice(0, i)) && f(w.slice(i))) return true; } return false; });
/* 22 */
g('ends in b', 'S → aS | bS | b', w => w.endsWith('b'));
g('at least three 1', 'S → T1T1T1T\nT → 0T | 1T | ε', w => cnt(w, '1') >= 3, O);
g('S→ABC', 'S → ABC\nA → aA | ε\nB → aBb | ε\nC → Cb | ε', w => /^a*b*$/.test(w));
g('S → SabS | ab', 'S → SabS | ab', w => /^(ab)(abab)*$/.test(w));
g('never ends B', 'S → aAb\nA → bA | ε | aB\nB → bB | aB', w => /^ab*b$/.test(w));
g('XAOS', 'S → XAOS\nX → XXX | ε\nA → aAa | ε\nO → bO | O | ε', () => false);
g('S → aSbA', 'S → aSbA | ε\nA → aB\nB → bA', w => w === '');
g('XaMoS', 'S → XaMoS | ε\nX → XaXa | a | ε\nM → MaMa | ε', w => /^(aa*o)*$/.test(w), ['a', 'o'], 10);
g('S → TbS', 'S → TbS | ε\nT → cTc | c', w => /^(c(cc)*b)*$/.test(w), ['b', 'c']);
g('aSaSa... 3k', 'S → aaSaS | ε', w => w.length % 3 === 0, ['a']);
g('SaaS | a', 'S → SaaS | a', w => w.length % 3 === 1, ['a']);
g('aSbb then a', 'S → aSbb | T\nT → aT | ε', m(/^(a*)(b*)$/, (n, k) => k % 2 === 0 && n >= k / 2));
{ const gr = G.parse('S → A | B | AB | BA\nA → a | aAa | aAb | bAa | bAb\nB → b | aBa | aBb | bBa | bBb', ab), s = new Set(G.words(gr, 4)); console.log('length 4 outside:', W.upTo(ab, 4).filter(w => w.length === 4 && !s.has(w)).join(' ')); }
/* 23 */
g('equal a b', 'S → SS | aSb | bSa | ε', w => cnt(w, 'a') === cnt(w, 'b'), ab, 10);
g('at least as many a', 'S → SS | aSb | bSa | a | ε', w => cnt(w, 'a') >= cnt(w, 'b'), ab, 10);
g('more a than b', 'S → EaS | EaE\nE → EE | aEb | bEa | ε', w => cnt(w, 'a') > cnt(w, 'b'), ab, 9);
g('not palindromes', 'S → aSa | bSb | aTb | bTa\nT → aT | bT | ε', w => w !== rev(w));
g('all but a^n b^n', 'S → TbaT | X | Y\nT → aT | bT | ε\nX → aXb | aX | a\nY → aYb | Yb | b', w => !m(/^(a*)(b*)$/, (n, k) => n === k)(w));
g('all but a^n b^2n', 'S → TbaT | X | Y | Z\nT → aT | bT | ε\nX → aXbb | aX | a\nY → aYbb | Yb | b\nZ → ab', w => !m(/^(a*)(b*)$/, (n, k) => k === 2 * n)(w));
g('all but a^n b^2n (2)', 'S → TbaT | X | Y\nT → aT | bT | ε\nX → aXbb | aX | a | ab\nY → aYbb | Yb | b', w => !m(/^(a*)(b*)$/, (n, k) => k === 2 * n)(w));
g('all but a^n b^n c^n', 'S → UbaU | UcaU | UcbU | XC | YC | AZ | AW\nU → aU | bU | cU | ε\nA → aA | ε\nC → cC | ε\nX → aXb | aX | a\nY → aYb | Yb | b\nZ → bZc | bZ | b\nW → bWc | Wc | c', w => !m(/^(a*)(b*)(c*)$/, (x, y, z) => x === y && y === z)(w), abc, 7);
g('all but a^n b^n c^m', 'S → UbaU | UcaU | UcbU | XC | YC\nU → aU | bU | cU | ε\nC → cC | ε\nX → aXb | aX | a\nY → aYb | Yb | b', w => !m(/^(a*)(b*)(c*)$/, (x, y) => x === y)(w), abc, 7);
g('all but a^n b^m c^n', 'S → UbaU | UcaU | UcbU | X | Y\nU → aU | bU | cU | ε\nX → aXc | aX | aB\nY → aYc | Yc | Bc\nB → bB | ε', w => !m(/^(a*)(b*)(c*)$/, (x, y, z) => x === z)(w), abc, 7);
g('w#x, x has w^R', 'S → MV\nM → 0M0 | 1M1 | #U\nU → 0U | 1U | ε\nV → 0V | 1V | ε', w => { const x = w.split('#'); return x.length === 2 && x[1].includes(rev(x[0])); }, ['0', '1', '#']);
g('middle letter b', 'S → DSD | b\nD → a | b', w => w.length % 2 === 1 && w[(w.length - 1) / 2] === 'b');
g('#a = 2 #b', 'S → SaSaSbS | SaSbSaS | SbSaSaS | ε', w => cnt(w, 'a') === 2 * cnt(w, 'b'), ab, 9);
/* 25, 27 */
g('a^n b^n then b*', 'S → XY\nX → aXb | ε\nY → bY | ε', m(/^(a*)(b*)$/, (n, k) => k >= n));
g('a^n b^m c^m d^2n', 'S → aSdd | T\nT → bTc | ε', m(/^(a*)(b*)(c*)(d*)$/, (x, y, z, t) => t === 2 * x && y === z), abcd);
g('i+k = j+l', 'S → XYZ | aMd\nX → aXb | ε\nY → bYc | ε\nZ → cZd | ε\nM → aMd | XYZ', m(/^(a*)(b*)(c*)(d*)$/, (x, y, z, t) => x + z === y + t), abcd);
/* mocks */
g('M1 2a: a^n b^m c^{n+2m}', 'S → aSc | T\nT → bTcc | ε', m(/^(a*)(b*)(c*)$/, (x, y, z) => z === x + 2 * y), abc, 9);
g('M2 2a: middle letter a', 'S → aSa | aSb | bSa | bSb | a', w => w.length % 2 === 1 && w[(w.length - 1) / 2] === 'a');
g('M3 2a: k ≠ i+j', 'S → aSc | T | K\nT → bTc | bB | N\nN → c | cN\nB → bB | ε\nK → aA', m(/^(a*)(b*)(c*)$/, (x, y, z) => z !== x + y), abc, 9);
/* 24: machines [p, read, pop, q, push] */
const M = (states, finals, moves, alphabet, stack) => ({ alphabet, stack, states, start: states[0], finals, moves });
p('pairs s f', M(['s', 'f'], ['s', 'f'], [['s', 'a', '', 's', 'a'], ['s', 'b', 'a', 'f', ''], ['f', 'b', 'a', 'f', '']], ab, ['a']), m(/^(a*)(b*)$/, (n, k) => n === k));
p('a^n b^2n', M(['s', 'f'], ['f'], [['s', 'a', '', 's', 'aa'], ['s', '', '', 'f', ''], ['f', 'b', 'a', 'f', '']], ab, ['a']), m(/^(a*)(b*)$/, (n, k) => k === 2 * n));
p('a^n c b^n', M(['s', 'f'], ['f'], [['s', 'a', '', 's', 'a'], ['s', 'c', '', 'f', ''], ['f', 'b', 'a', 'f', '']], abc, ['a']), m(/^(a*)c(b*)$/, (n, k) => n === k), 8);
p('at least as many a', M(['s', 'f'], ['f'], [['s', 'a', '', 's', 'a'], ['s', 'b', '', 's', 'b'], ['s', 'a', 'b', 's', ''], ['s', 'b', 'a', 's', ''], ['s', '', '', 'f', ''], ['f', '', 'a', 'f', '']], ab, ab), w => cnt(w, 'a') >= cnt(w, 'b'));
p('b = a + c', M(['s', 'p', 'q', 'f'], ['f'], [['s', 'a', '', 's', 'a'], ['s', '', '', 'p', ''], ['p', 'b', 'a', 'p', ''], ['p', '', '', 'q', ''], ['q', 'b', '', 'q', 'b'], ['q', '', '', 'f', ''], ['f', 'c', 'b', 'f', '']], abc, ab), m(/^(a*)(b*)(c*)$/, (x, y, z) => y === x + z), 8);
p('i = j or j = k', M(['s', 'p', 'q', 'r', 't', 'u'], ['q', 'u'], [['s', 'a', '', 's', 'a'], ['s', '', '', 'p', ''], ['p', 'b', 'a', 'p', ''], ['p', '', '', 'q', ''], ['q', 'c', '', 'q', ''], ['s', '', '', 'r', ''], ['r', 'a', '', 'r', ''], ['r', '', '', 't', ''], ['t', 'b', '', 't', 'b'], ['t', '', '', 'u', ''], ['u', 'c', 'b', 'u', '']], abc, ab), m(/^(a*)(b*)(c*)$/, (x, y, z) => x === y || y === z), 8);
p('w w^R', M(['s', 'f'], ['f'], [['s', 'a', '', 's', 'a'], ['s', 'b', '', 's', 'b'], ['s', '', '', 'f', ''], ['f', 'a', 'a', 'f', ''], ['f', 'b', 'b', 'f', '']], ab, ab), w => w.length % 2 === 0 && w === rev(w));
console.log(bad ? `${bad} WRONG` : 'all right');
