// Checks of what the plan promises: equations (07), regular languages (08-19). Every language is a predicate, compared with the expression up to 9 letters.
const T = '/home/alexturing/.claude/jobs/bdb68482/tmp/w/book/src/theory/';
const R = await import(T + 'regex.js'), A = await import(T + 'automata.js'), W = await import(T + 'words.js'), S = await import(T + 'sets.js');
let bad = 0; const no = (...x) => { bad++; console.log('WRONG', ...x); };
const cnt = (w, l) => [...w].filter(c => c === l).length;
export function same(name, regex, has, alphabet = ['a', 'b'], max = alphabet.length > 2 ? 7 : 10) {
  const m = R.toNFA(R.parse(regex, alphabet), alphabet); let n = 0;
  for (const w of W.upTo(alphabet, max, 1e6)) { const x = A.accepts(m, w), y = !!has(w); n++; if (x !== y) return no(name, regex, 'on', W.show(w), 'expression', x, 'rule', y); }
  const d = A.minimize(A.complete(A.determinize(m))); console.log('ok', name, '| min DFA', d.states.length, 'states');
}
/* ---- 07 equations: [left, right] with X unknown ---- */
const eq = (l, r, max = 8) => { const s = S.solve(l, r, ['a', 'b'], max, 500); return `${s.length}${s.cut ? '+' : ''} up to ${max}: ${s.slice(0, 7).map(v => Object.values(v).map(W.show).join(',')).join(' ')} | finitelyMany: ${S.finitelyMany(l, r, ['a', 'b'])}`; };
for (const [l, r] of [['Xab', 'abX'], ['Xb', 'bX'], ['aXb', 'Xbb'], ['aXb', 'bXa'], ["X'aab", 'aabX'], ['Xba', "abX'"], ['XX', 'abab'], ['XX', 'X'], ['Xaa', 'bbX'], ['Xaab', 'baaX'], ['abX', 'Xba'], ['XbX', 'bXb'], ["X'ab", 'baX'], ["X'b", 'bX'], ["X'ab", 'bXa'], ["X'ba", 'abX'], ['Xab', 'bXa'], ['XaX', 'aXa'], ["XaX'", "X'aX"], ['Xaba', 'abaX'], ["X'aba", 'abaX'], ['aXa', "X'aa"], ['Xabb', 'bbaX'], ['XXa', 'aXX'], ["aX'", 'Xa'], ["X'abb", 'bbaX'], ["bX'a", 'aXb'], ["X'bab", 'babX'], ["XX'a", "aXX'"]]) console.log(l, '=', r, '→', eq(l, r));
/* ---- 09, 10, 11 ---- */
const groups = w => (w.match(/a+|b+/g) ?? []);
same('at most one a', 'b* ∪ b*ab*', w => cnt(w, 'a') <= 1);
same('contains abb', '(a∪b)*abb(a∪b)*', w => w.includes('abb'));
same('no abb', 'b*(a∪ab)*', w => !w.includes('abb'));
same('not ending in aa', 'ε ∪ a ∪ (a∪b)*b ∪ (a∪b)*ba', w => !w.endsWith('aa'));
same('each a at once after b', '(b∪ba)*', w => [...w].every((c, i) => c !== 'a' || w[i - 1] === 'b'));
same('each a at once before b', '(b∪ab)*', w => [...w].every((c, i) => c !== 'a' || w[i + 1] === 'b'));
same('each b at once before a', '(a∪ba)*', w => [...w].every((c, i) => c !== 'b' || w[i + 1] === 'a'));
same('each b at once after a', '(a∪ab)*', w => [...w].every((c, i) => c !== 'b' || w[i - 1] === 'a'));
same('no ba', 'a*b*', w => !w.includes('ba'));
same('no ab', 'b*a*', w => !w.includes('ab'));
same('contains aba', '(a∪b)*aba(a∪b)*', w => w.includes('aba'));
same('not ending in ba', 'ε ∪ a ∪ b ∪ (a∪b)*b ∪ (a∪b)*aa', w => !w.endsWith('ba'));
same('same first and last, not empty', 'a ∪ b ∪ a(a∪b)*a ∪ b(a∪b)*b', w => w && w[0] === w.at(-1));
same('aa exactly once', '(b∪ab)*aa(b∪ba)*', w => W.count(w, 'aa') === 1);
same('each a has b before and after', 'ε ∪ b(b∪ab)*', w => [...w].every((c, i) => c !== 'a' || w[i - 1] === 'b' && w[i + 1] === 'b'));
same('ab at least twice', '(a∪b)*ab(a∪b)*ab(a∪b)*', w => W.count(w, 'ab') >= 2);
same('ab exactly once', 'b*aa*bb*a*', w => W.count(w, 'ab') === 1);
same('ab once and ba once', 'aa*bb*aa* ∪ bb*aa*bb*', w => W.count(w, 'ab') === 1 && W.count(w, 'ba') === 1);
same('ab or ba, not both', 'aa*bb* ∪ bb*aa*', w => w.includes('ab') !== w.includes('ba'));
same('at most one ba', 'a*b*a*b*', w => W.count(w, 'ba') <= 1);
same('each group of a even', '(b∪aa)*', w => groups(w).every(g => g[0] === 'b' || g.length % 2 === 0));
same('no aa, no bb', '(b∪ε)(ab)*(a∪ε)', w => !/aa|bb/.test(w));
same('no aa', '(b∪ab)*(a∪ε)', w => !w.includes('aa'));
same('two b exactly', 'a*ba*ba*', w => cnt(w, 'b') === 2);
same('one a and one b at least', '(a∪b)*ab(a∪b)* ∪ (a∪b)*ba(a∪b)*', w => w.includes('a') && w.includes('b'));
same('a^n b^m n+m>=2', 'aaa*b* ∪ aa*bb* ∪ a*bbb*', w => /^a*b*$/.test(w) && w.length >= 2);
same('two b, at least two a', 'aaa*ba*ba* ∪ a*baaa*ba* ∪ a*ba*baaa* ∪ aa*baa*ba* ∪ aa*ba*baa* ∪ a*baa*baa*', w => cnt(w, 'b') === 2 && cnt(w, 'a') >= 2);
same('not both a and b, abc', '(a∪c)* ∪ (b∪c)*', w => !(w.includes('a') && w.includes('b')), ['a', 'b', 'c']);
same('after each a two b', '(b∪abb)*', w => [...w].every((c, i) => c !== 'a' || w.slice(i + 1, i + 3) === 'bb'));
same('beside each a a b', '(b ∪ ab ∪ ba ∪ aba)*'.replace('∪ aba', ''), w => [...w].every((c, i) => c !== 'a' || w[i - 1] === 'b' || w[i + 1] === 'b'));
same('at most three groups', 'a*b*a* ∪ b*a*b*', w => groups(w).length <= 3);
same('no aaa, no bbb', '(ε∪b∪bb)((a∪aa)(b∪bb))*(ε∪a∪aa)', w => !/aaa|bbb/.test(w));
const par = l => w => cnt(w, l) % 2;
same('odd a times b', '(((a∪b)(a∪b))* )', w => w.length % 2 === 0);
/* machines by function: state after each letter */
const build = (start, step, final, alphabet = ['a', 'b']) => { const moves = [], seen = [start], id = q => JSON.stringify(q); for (let i = 0; i < seen.length; i++) for (const s of alphabet) { const t = step(seen[i], s); if (!seen.some(x => id(x) === id(t))) seen.push(t); moves.push([id(seen[i]), s, id(t)]); } return { alphabet, states: seen.map(id), start: id(start), finals: seen.filter(final).map(id), moves }; };
const machine = (name, m, has, max = 9) => { for (const w of W.upTo(m.alphabet, max, 1e6)) if (A.accepts(m, w) !== !!has(w)) return no(name, 'on', W.show(w)); console.log('ok', name, m.states.length, 'states, min', A.minimize(m).states.length); };
machine('#a mod 3', build(0, (q, s) => s === 'a' ? (q + 1) % 3 : q, q => q === 0), w => cnt(w, 'a') % 3 === 0);
machine('length mod 3 and #a even', build([0, 0], ([l, p], s) => [(l + 1) % 3, s === 'a' ? 1 - p : p], ([l, p]) => l === 0 && p === 0), w => w.length % 3 === 0 && cnt(w, 'a') % 2 === 0);
machine('#a*#b multiple of 3', build([0, 0], ([p, q], s) => s === 'a' ? [(p + 1) % 3, q] : [p, (q + 1) % 3], ([p, q]) => p * q === 0), w => cnt(w, 'a') * cnt(w, 'b') % 3 === 0);
machine('#a - #b divisible by 3', build(0, (q, s) => (q + (s === 'a' ? 1 : 2)) % 3, q => q === 0), w => (((cnt(w, 'a') - cnt(w, 'b')) % 3) + 3) % 3 === 0);
machine('binary mod 3', build(0, (r, d) => (2 * r + +d) % 3, r => r === 0, ['0', '1']), w => parseInt(w || '0', 2) % 3 === 0);
machine('base 3 mod 3', build(0, (r, d) => (3 * r + +d) % 3, r => r === 0, ['0', '1', '2']), w => parseInt(w || '0', 3) % 3 === 0, 7);
machine('#a neither prime nor odd', build(0, (q, s) => s === 'b' ? q : q < 4 ? q + 1 : q === 4 ? 3 : 0, q => q === 0 || q === 4), w => [0, 4, 6, 8, 10].includes(cnt(w, 'a')));
machine('aa or bb not both', build(['', 0, 0], ([l, x, y], s) => [s, x || +(l === 'a' && s === 'a'), y || +(l === 'b' && s === 'b')], ([, x, y]) => x !== y), w => /aa/.test(w) !== /bb/.test(w));
machine('no aba no bab', build(['', 0], ([t, d], s) => { const u = (t + s).slice(-3); return d || u === 'aba' || u === 'bab' ? ['', 1] : [u.slice(-2), 0]; }, ([, d]) => !d), w => !/aba|bab/.test(w));
same('beside each a a b (ch 4, 19)', '(b∪ab∪ba)*', w => [...w].every((c, i) => c !== 'a' || w[i - 1] === 'b' || w[i + 1] === 'b'));
same('even a, then multiple of 3 b', '(aa)*(bbb)*', w => /^(aa)*(bbb)*$/.test(w));
same('complement of a*b* or b*a*', 'aa*bb*a(a∪b)* ∪ bb*aa*b(a∪b)*', w => !/^(a*b*|b*a*)$/.test(w));
same('complement of a*b*c*', '(a∪b∪c)*(ba∪ca∪cb)(a∪b∪c)*', w => !/^a*b*c*$/.test(w), ['a', 'b', 'c']);
same('two a at even distance', '(a∪b)*a((a∪b)(a∪b))*a(a∪b)*', w => [...w].some((c, i) => c === 'a' && [...w].some((d, j) => j > i && d === 'a' && (j - i - 1) % 2 === 0)));
same('equal ab and ba', 'ε ∪ a ∪ b ∪ a(a∪b)*a ∪ b(a∪b)*b', w => W.count(w, 'ab') === W.count(w, 'ba'));
same('(a(ba)*b)* is (ab)*? ', '(ab)*', w => A.accepts(R.toNFA(R.parse('(a(ba)*b)*', ['a', 'b']), ['a', 'b']), w));
same('{aa,aaa}*', 'ε ∪ aaa*', w => /^a*$/.test(w) && w.length !== 1);
same('length ≤ 3', '(a∪b∪ε)(a∪b∪ε)(a∪b∪ε)', w => w.length <= 3);
console.log('words of length 3 with ab once:', W.upTo(['a', 'b'], 3).filter(w => w.length === 3 && W.count(w, 'ab') === 1).join(' '), '| 10th word', W.nth(['a', 'b'], 9), '| palindromes of 4 and 5:', W.upTo(['a', 'b'], 5).filter(w => w.length === 4 && w === W.reverse(w)).length, W.upTo(['a', 'b'], 5).filter(w => w.length === 5 && w === W.reverse(w)).length);
console.log(bad ? `${bad} WRONG` : 'all right');
