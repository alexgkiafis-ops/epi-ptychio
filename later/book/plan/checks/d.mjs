// Part D: the machines of 28, the rounds of 30, the helpers of 32, 33 and 35, the grammars of 34.
import * as T from '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/theory/turing.js';
import * as G from '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/theory/grammar.js';
import { upTo, reverse } from '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/theory/words.js';
let bad = 0;
const ok = (name, yes) => { if (!yes) bad++; console.log(yes ? 'ok   ' : 'WRONG', name); };
const W = [...upTo(['a', 'b'], 6)];
const edge = states => states.map(q => [q, '▷', q, '→']);

// 28.3 the swapping machine
const swap = { symbols: ['a', 'b'], states: ['s', 'q', 'r', 'p', 'h'], start: 's', halts: ['h'], moves: [
  ['s', '⊔', 'q', '→'], ['q', 'a', 'r', 'b'], ['q', 'b', 'r', 'a'], ['r', 'a', 'q', '→'], ['r', 'b', 'q', '→'], ['q', '⊔', 'p', '←'],
  ['p', 'a', 'p', '←'], ['p', 'b', 'p', '←'], ['p', '⊔', 'h', '⊔'], ...edge(['s', 'q', 'r', 'p'])] };
ok('28.3 swap', W.every(w => { const r = T.run(swap, w); return r.end === 'halted' && T.output(r) === [...w].map(c => c === 'a' ? 'b' : 'a').join('') && T.isOutput(r); }));
console.log('     run on ab:', T.run(swap, 'ab', { trace: true }).trace.map(T.show).join(' ⊢ '));
console.log('     run on b :', T.run(swap, 'b', { trace: true }).trace.map(T.show).join(' ⊢ '));

// 28.6 has b, decides and semidecides
const hasB = last => ({ symbols: ['a', 'b'], states: ['s', 'q', 'y', 'n'], start: 's', halts: ['y', 'n'], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', 'b', 'y', 'b'], ['q', '⊔', ...last], ...edge(['s', 'q'])] });
const M1 = hasB(['n', '⊔']), M2 = hasB(['q', '→']);
ok('28.6 M1 decides «has b»', W.every(w => T.answer(M1, w) === (w.includes('b') ? 'yes' : 'no')));
ok('28.6 M2 stops only with b', W.every(w => T.run(M2, w).end === (w.includes('b') ? 'halted' : 'loop')));

// 28.7 two machines that never stop
const one = moves => ({ symbols: ['a', 'b'], states: ['s', 'h'], start: 's', halts: ['h'], moves });
ok('28.7 there and back', T.run(one([['s', '⊔', 's', '←'], ['s', '▷', 's', '→']]), '').end === 'loop');
ok('28.7 always right', T.run(one([['s', '⊔', 's', '→'], ['s', '▷', 's', '→']]), '').end === 'loop');

// 28 problem 5, 8, 9
const toA = { symbols: ['a', 'b'], states: ['s', 'q', 'h'], start: 's', halts: ['h'], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', 'b', 'q', 'a'], ['q', '⊔', 'h', '⊔'], ...edge(['s', 'q'])] };
ok('28 p5 every b becomes a, four lines', W.every(w => { const r = T.run(toA, w); return r.end === 'halted' && T.output(r) === 'a'.repeat(w.length); }));
const even = { symbols: ['a', 'b'], states: ['s', 'A', 'B', 'y', 'n'], start: 's', halts: ['y', 'n'], moves: [['s', '⊔', 'A', '→'], ['A', 'a', 'B', '→'], ['A', 'b', 'A', '→'], ['B', 'a', 'A', '→'], ['B', 'b', 'B', '→'], ['A', '⊔', 'y', '⊔'], ['B', '⊔', 'n', '⊔'], ...edge(['s', 'A', 'B'])] };
ok('28 p8 even number of a', W.every(w => T.answer(even, w) === ([...w].filter(c => c === 'a').length % 2 ? 'no' : 'yes')));
const end = { symbols: ['a', 'b'], states: ['s', 'q', 'h'], start: 's', halts: ['h'], moves: [['s', '⊔', 'q', '→'], ['q', 'a', 'q', '→'], ['q', 'b', 'q', '→'], ['q', '⊔', 'h', '⊔'], ...edge(['s', 'q'])] };
ok('28 p9 n + 2 steps', W.every(w => T.run(end, w).steps === w.length + 2));

// 28.8 the machine in words, and the wrong one without the first step
const abc = (w, order) => { if (order && !/^a*b*c*$/.test(w)) return false; let t = w; while (t) { if (!t.includes('a') || !t.includes('b') || !t.includes('c')) return false; for (const x of 'abc') t = t.replace(x, ''); } return true; };
const W3 = [...upTo(['a', 'b', 'c'], 7)], isAbc = w => { const n = w.length / 3; return Number.isInteger(n) && w === 'a'.repeat(n) + 'b'.repeat(n) + 'c'.repeat(n); };
ok('28.8 aⁿbⁿcⁿ in words', W3.every(w => abc(w, true) === isAbc(w)));
ok('28.8 without (1) it takes abcabc', abc('abcabc', false) && !isAbc('abcabc'));
const pow2 = m => { if (!m) return false; while (m > 1) { if (m % 2) return false; m /= 2; } return true; };
ok('28 p11 powers of two', [...Array(200).keys()].every(m => pow2(m) === [1, 2, 4, 8, 16, 32, 64, 128].includes(m)));

// 30.4 round max(j, t)
const seen = (j, t) => { for (let i = 1; ; i++) if (j <= i && t <= i) return i; };
ok('30.4 max(place, steps)', [...Array(12).keys()].every(j => [...Array(12).keys()].every(t => seen(j + 1, t + 1) === Math.max(j + 1, t + 1))) && seen(5, 8) === 8 && seen(9, 2) === 9);
// 30.C range(f): one word a step at most, f(x) = the last word that came in |x| steps, or w0
const comes = [null, 'b', null, null, 'ab', 'b', null, 'aab', null], f = x => { let last = 'b'; for (let i = 0; i < x && i < comes.length; i++) if (comes[i]) last = comes[i]; return last; };
ok('30.C the image is the list', JSON.stringify([...new Set([...Array(12).keys()].map(f))].sort()) === JSON.stringify(['aab', 'ab', 'b']));

// Helpers. M with w stops after t steps, or never (t = Infinity). accepts(x) is what the built machine does with x, on all words to length 7.
const X = [...upTo(['a', 'b'], 7)], times = [1, 2, 3, 4, Infinity];
const lang = (h, t) => new Set(X.filter(x => h(x, t)));
const plain = (x, t) => t < Infinity;
ok('32.5 all or nothing', times.every(t => lang(plain, t).size === (t < Infinity ? X.length : 0)));
const onlyA = (x, t) => x === 'a' && t < Infinity;
ok('32.8 exactly one word', times.every(t => (lang(onlyA, t).size === 1) === (t < Infinity)));
const sym = (x, t) => x === 'ab' || (x === 'ba' && t < Infinity), isSym = L => [...L].every(w => L.has(reverse(w)));
ok('32.B symmetric', times.every(t => isSym(lang(sym, t)) === (t < Infinity)));
ok('32.8 Σ* and ∅ say the same for these two', isSym(new Set(X)) && isSym(new Set()) && X.length !== 1);
ok('32 p11 and', times.every(t => { const L = lang(onlyA, t); return (L.size > 0 && L.size < X.length) === (t < Infinity); }));
const running = (x, t) => x.length < t;
ok('33.8 infinite only if M never stops', times.every(t => (lang(running, t).size === X.length) === (t === Infinity) && (t === Infinity || [...lang(running, t)].every(x => x.length < t))));
const timed = (x, t) => /^a*$/.test(x) && x.length >= t;
ok('33.C ∅ ⊂ L2', times.every(t => (lang(timed, t).size > 0) === (t < Infinity)));
const half = (x, t) => x === 'a' || (x === 'b' && t < Infinity);
ok('33 p8 a yes, b no: only if M never stops', times.every(t => { const L = lang(half, t); return (L.has('a') && !L.has('b')) === (t === Infinity); }));
ok('33 p10 stops with every word: only if M never stops', times.every(t => X.every(x => running(x, t)) === (t === Infinity)));
const odd = (x, t) => t < Infinity;
ok('35 p6 only even lengths: only if M never stops', times.every(t => [...lang(odd, t)].every(x => x.length % 2 === 0) === (t === Infinity)));
ok('33 try: words with at most 3 letters', [...upTo(['a', 'b'], 3)].length === 15);

// 34
const S = (text, n = 5) => new Set(G.words(G.parse(text, ['a', 'b']), n, { alphabet: ['a', 'b'] })), all = [...upTo(['a', 'b'], 5)];
const list = [['S → aS | ε', 'b'], ['S → aS | bS | ε', null], ['S → aSb | SS | ε', 'a'], ['S → aS | bS | a | b', '']];
for (const [text, first] of list) {
  const L = S(text), miss = all.find(w => !L.has(w)) ?? null, more = S(text.replace(/^S/, 'S') + '\nZ → S | A\nA → ε | aA | bA');
  ok(`34.7 ${text}: first word missing is ${miss === '' ? 'ε' : miss}`, miss === first);
}
const build = text => S(`Z → ε | aS | bS\n${text}`.replace(/^/, ''), 5);
for (const [text] of list) {
  const L = new Set(G.words({ ...G.parse(`S → ε | aT | bT\n${text.replace(/S/g, 'T')}`, ['a', 'b']) }, 5, { alphabet: ['a', 'b'] })), inner = S(text, 4);
  const missing = all.filter(w => !L.has(w)).length, innerMissing = [...upTo(['a', 'b'], 4)].filter(w => !inner.has(w)).length;
  ok(`34 p9 ${text}: ${innerMissing} missing give ${missing}`, missing === 2 * innerMissing);
}
// 35.4: with a pretended H (any set): A, B and the union
const H = new Set(all.filter((_, i) => i % 3 === 0)), A = w => w[0] === 'b' || (w[0] === 'a' && !H.has(w.slice(1))), B = w => w[0] === 'a' || (w[0] === 'b' && !H.has(w.slice(1)));
ok('35.4 union is all but ε', all.every(w => (A(w) || B(w)) === (w !== '')));
console.log(bad ? `${bad} WRONG` : 'all right');
