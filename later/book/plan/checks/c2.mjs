const T = '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/theory/';
const G = await import(T + 'grammar.js'), W = await import(T + 'words.js'), P = await import(T + 'pushdown.js');
let bad = 0; const cnt = (w, l) => [...w].filter(c => c === l).length, rev = W.reverse;
const g = (name, text, has, al, max) => { const gr = G.parse(text, al), s = new Set(G.words(gr, max, { limit: 5e5, alphabet: al })); for (const w of W.upTo(al, max, 2e6)) if (s.has(w) !== !!has(w)) { bad++; return console.log('WRONG', name, W.show(w), s.has(w)); } console.log('ok', name); };
const m = (re, f) => w => { const x = re.exec(w); return !!x && f(...x.slice(1).map(s => s.length)); };
const ab = ['a', 'b'], abcd = ['a', 'b', 'c', 'd'], h = ['0', '1', '#'];
g('21.14', 'S → aSd | XYZ\nX → aXb | ε\nY → bYc | ε\nZ → cZd | ε', m(/^(a*)(b*)(c*)(d*)$/, (i, j, k, l) => i + k === j + l), abcd, 8);
g('21.9', 'S → DSD | #DD\nD → 0 | 1', w => { const x = w.split('#'); return x.length === 2 && x[1].length === x[0].length + 2; }, h, 8);
const X = m(/^(a*)(b*)(a*)$/, () => true), good = w => { const x = /^(a*)(b+)(a*)$/.exec(w); return w === '' || !!x && x[1].length === x[2].length && x[2].length === x[3].length; };
g('26.12', 'S → UbaVbU | PA | AQ | R\nU → aU | bU | ε\nV → aV | ε\nA → aA | ε\nP → aPb | M | N\nM → aM | aab | aMx\nN → bN | b\nQ → bQa | K | J\nK → bK | b\nJ → Ja | baa\nR → aR | a'.replace(' | aMx', ''), w => !good(w), ab, 9);
g('27.1', 'S → aSdd | T\nT → bTc | ε', m(/^(a*)(b*)(c*)(d*)$/, (i, j, k, l) => l === 2 * i && j === k), abcd, 8);
g('27.2', 'S → X | B\nX → aXb | aXbb | ε\nB → bB | ε', m(/^(a*)(b*)$/, (n, k) => n === 0 || n <= k && k <= 2 * n), ab, 11);
g('27.3', 'S → aSa | bSb | aa | bb', w => w && w.length % 2 === 0 && w === rev(w), ab, 10);
g('23.11 y ≠ x^R', 'S → 0S0 | 1S1 | 0E1 | 1E0 | FD | DF\nE → DE | ED | #\nF → #  | DF | FD\nD → 0 | 1', w => { const x = w.split('#'); return x.length === 2 && x[1] !== rev(x[0]); }, h, 7);
/* 25.11 product: a^n b^n with even length */
const pda = { alphabet: ab, stack: ['a'], states: ['s0', 's1', 'f0', 'f1'], start: 's0', finals: ['s0', 'f0'], moves: [['s0', 'a', '', 's1', 'a'], ['s1', 'a', '', 's0', 'a'], ['s0', 'b', 'a', 'f1', ''], ['s1', 'b', 'a', 'f0', ''], ['f0', 'b', 'a', 'f1', ''], ['f1', 'b', 'a', 'f0', '']] };
let ok = true; for (const w of W.upTo(ab, 10)) if (P.accepts(pda, w) !== !!m(/^(a*)(b*)$/, (n, k) => n === k)(w)) ok = false; console.log('25.11 (every a^n b^n is even, so nothing changes)', ok);
console.log(bad ? `${bad} to look at` : 'all right');
