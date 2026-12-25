/* Scratch, never committed: what docs/script-mountain.md claims about languages, held against src/theory. */
import { parse as G, differ, words } from '../src/theory/grammar.js';
import { parse as R, accepts as racc } from '../src/theory/regex.js';
import { LANGUAGES as L } from '../src/theory/languages.js';

const count = (w, c) => [...w].filter(x => x === c).length;
const anbn = w => /^a*b*$/.test(w) && count(w, 'a') === count(w, 'b');
const mid = w => /^a*d*b*$/.test(w) && count(w, 'a') === count(w, 'b');
const whole = w => { const m = /^(a*)(d*)(b*)(c*)$/.exec(w); return !!m && m[3].length === m[1].length + m[4].length; };
const show = (name, text, lang, alpha, max = 8) => {
  let g; try { g = G(text, alpha); } catch (e) { return console.log(name, '|', text, '| ERR', e.message); }
  const d = differ(g, lang, max, { alphabet: alpha }), ws = words(g, 6, { alphabet: alpha, limit: 2000 });
  console.log(name.padEnd(12), '|', text.padEnd(40), '|', d ? (d.word === null ? 'gave up' : `${d.word || 'ε'} ${d.a ? 'made, wrong' : 'missing'}`) : 'SAME', '| first:', (ws || []).slice(0, 5).map(w => w || 'ε').join(' '));
};
console.log('--- pairs');
for (const [n, t] of [['right', 'S → aSb | ε'], ['noStop', 'S → aSb'], ['noMate', 'S → aS | ε'], ['noMateB', 'S → Sb | ε'], ['beside', 'S → abS | ε'], ['beside2', 'S → Sab | ε'], ['one', 'S → ab | ε'], ['one2', 'S → ab'], ['lean', 'S → aaSb | ε'], ['lean2', 'S → aSbb | ε'], ['turned', 'S → bSa | ε'], ['twoByTwo', 'S → aaSbb | ε'], ['onlyHere', 'S → aaabbb | ε'], ['onlyHere2', 'S → aaabbb'], ['noPair', 'S → ε'], ['atLeast', 'S → aSb | ab'], ['other', 'S → aSa | ε'], ['other2', 'S → aSb | b'], ['other3', 'S → aSb | a'], ['aSbS', 'S → aSbS | ε'], ['SS', 'S → aSb | SS | ε'], ['aabb', 'S → aabb | ε']]) show(n, t, anbn, ['a', 'b'], 10);
console.log('--- middle');
for (const [n, t] of [['right', 'S → aSb | D, D → dD | ε'], ['one', 'S → aSb | D, D → d'], ['one+eps', 'S → aSb | D, D → d | ε'], ['noStop', 'S → aSb | D, D → dD'], ['under', 'S → aSb | dS | D, D → ε'], ['kept', 'S → aSb | ε, D → dD | ε'], ['twoByTwo', 'S → aSb | D, D → dDd | ε'], ['dd', 'S → aSb | D, D → dd | ε'], ['dd2', 'S → aSb | D, D → dd'], ['atLeast', 'S → aSb | D, D → dD | d'], ['ddd', 'S → aSb | D, D → ddd | ε'], ['Dd', 'S → aSb | D, D → Dd | ε'], ['both', 'S → aSb | D | ε, D → dD | ε'], ['DD', 'S → aSb | D, D → DD | d | ε'], ['aDb', 'S → aSb | D, D → aDb | ε'], ['S in D', 'S → aSb | D, D → dS | ε']]) show(n, t, mid, ['a', 'b', 'd'], 8);
console.log('--- pieces');
const X = 'X → aXb | D, D → dD | ε';
for (const [n, t] of [['right', `S → XY, ${X}, Y → bYc | ε`], ['swapped', `S → YX, ${X}, Y → bYc | ε`], ['onlyX', `S → X, ${X}, Y → bYc | ε`], ['onlyY', `S → Y, ${X}, Y → bYc | ε`], ['noStop', `S → XY, ${X}, Y → bYc`], ['beside', `S → XY, ${X}, Y → bcY | ε`], ['turned', `S → XY, ${X}, Y → cYb | ε`], ['copied', `S → XY, ${X}, Y → aYb | ε`], ['noMate', `S → XY, ${X}, Y → bY | ε`], ['noMateC', `S → XY, ${X}, Y → Yc | ε`], ['one', `S → XY, ${X}, Y → bc | ε`], ['atLeast', `S → XY, ${X}, Y → bYc | bc`], ['lean', `S → XY, ${X}, Y → bbYc | ε`], ['onlyHere', `S → XY, ${X}, Y → bbcc`], ['onlyHere2', `S → XY, ${X}, Y → bbcc | ε`], ['noPair', `S → XY, ${X}, Y → ε`], ['D in Y', `S → XY, ${X}, Y → bYc | D`], ['XX', `S → XX, ${X}, Y → bYc | ε`], ['XYX', `S → XYX, ${X}, Y → bYc | ε`], ['aSc', `S → aSc | XY, ${X}, Y → bYc | ε`], ['YY', `S → YY, ${X}, Y → bYc | ε`]]) show(n, t, whole, ['a', 'b', 'c', 'd'], 7);
console.log('--- paper 2a');
const sum = L.sumInMiddle;
for (const [n, t] of [['right', 'S → XY, X → aXb | ε, Y → bYc | ε'], ['aSb', 'S → aSb, X → aXb | ε, Y → bYc | ε'], ['aX', 'S → XY, X → aX | ε, Y → bYc | ε'], ['abX', 'S → XY, X → abX | ε, Y → bYc | ε'], ['cYb', 'S → XY, X → aXb | ε, Y → cYb | ε']]) show(n, t, sum, ['a', 'b', 'c'], 9);
console.log('abc in L', sum.has('abc'), '| ab in L', sum.has('ab'), '| abbc in L', sum.has('abbc'), '| ε', sum.has(''), '| bc', sum.has('bc'));
console.log('--- stairs');
const third = L.thirdFromEndA, ab = ['a', 'b'];
const up = n => { const out = ['']; for (let i = 0, from = 0; i < n; i++) { const to = out.length; for (let j = from; j < to; j++) for (const c of ab) out.push(out[j] + c); from = to; } return out; };
const W = up(8);
for (const [n, t] of [['right', '(a ∪ b)*a(a ∪ b)(a ∪ b)'], ['last', '(a ∪ b)*a'], ['anywhere', '(a ∪ b)*a(a ∪ b)*'], ['fromStart', '(a ∪ b)(a ∪ b)a(a ∪ b)*'], ['three', 'a(a ∪ b)(a ∪ b)'], ['second', '(a ∪ b)*a(a ∪ b)'], ['aaa', '(a ∪ b)*aaa'], ['all', '(a ∪ b)*'], ['aa', '(a ∪ b)*aa'], ['fourth', '(a ∪ b)*a(a ∪ b)(a ∪ b)(a ∪ b)'], ['a*', 'a*'], ['starInside', '(a ∪ b)*a(a ∪ b)*(a ∪ b)*'], ['abb', '(a ∪ b)*abb'], ['justA', 'a'], ['bstar', 'b*a(a ∪ b)(a ∪ b)'], ['aStarFirst', 'a*a(a ∪ b)(a ∪ b)'], ['starEnd', '(a ∪ b)*a(a ∪ b)(a ∪ b)*']]) {
  const tr = R(t, ab), w = W.find(w => racc(tr, w) !== third.has(w));
  console.log(n.padEnd(11), '|', t.padEnd(32), '|', w === undefined ? 'SAME' : `${w || 'ε'} ${racc(tr, w) ? 'made, wrong' : 'missing'} | letters ${w.length} | third from end: ${w.length >= 3 ? w[w.length - 3] : 'none'}`);
}
console.log('--- rope');
const bal = w => /^b*a*$/.test(w) && count(w, 'a') === count(w, 'b');
for (const w of ['', 'b', 'bb', 'bbb', 'ba', 'bba', 'bbaa', 'bbba', 'bbbaa', 'bbbaaa', 'bbbbaaaa', 'a', 'aa', 'aaa', 'baa', 'bbaaa', 'aab', 'bab', 'baab', 'aabb', 'abaa', 'bbbaaaa', 'bbbaaab', 'baaa', 'aaab']) console.log((w || 'ε').padEnd(9), 'balance', bal(w) ? 'ΝΑΙ' : 'όχι', '| stairs', third.has(w) ? 'ΝΑΙ' : 'όχι', '| order', /^b*a*$/.test(w) ? 'ok' : 'b after a', '| more', count(w, 'b') > count(w, 'a') ? 'weights' : count(w, 'b') < count(w, 'a') ? 'cabins' : 'even');
show('rope gram', 'S → bSa | ε', bal, ab, 10);
console.log('both, up to 8 letters:', W.filter(w => bal(w) && third.has(w)).join(' '));
