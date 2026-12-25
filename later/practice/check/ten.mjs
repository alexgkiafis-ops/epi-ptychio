// Checks the ten orders of learning.md against src/theory: the answer is right, and the wrong answer fails first on the word that is written there.
import { LANGUAGES } from '/home/alexturing/study_project/src/theory/languages.js';
import { accepts, differ, minimize } from '/home/alexturing/study_project/src/theory/automata.js';
import * as RX from '/home/alexturing/study_project/src/theory/regex.js';
import * as GR from '/home/alexturing/study_project/src/theory/grammar.js';
import { upTo, show } from '/home/alexturing/study_project/src/theory/words.js';
import { regular as duel } from '/home/alexturing/study_project/src/theory/pumping.js';
import { judge } from '/home/alexturing/study_project/src/courses/k25/coast/village-play.js';

let bad = 0;
const ok = (name, cond, more = '') => { console.log(`${cond ? 'ok  ' : 'FAIL'} ${name}${more ? '   ' + more : ''}`); if (!cond) bad++; };
const first = (alphabet, n, f, g) => upTo(alphabet, n).find(w => !!f(w) !== !!g(w));
const M = (alphabet, states, start, finals, rows) => ({ alphabet, states, start, finals, moves: rows.trim().split(/\s*[;\n]\s*/).map(r => r.trim().split(/\s+/)).map(([p, l, q]) => [p, l, q]) });
const AB = ['a', 'b'];
const mach = (name, id, right, wrong, word, n = 10) => {
  const L = LANGUAGES[id];
  ok(`${name} answer = ${id}`, first(L.alphabet, n, w => accepts(right, w), L.has) === undefined, `${right.states.length} circles, fewest ${minimize(right).states.length}`);
  const d = differ(wrong, right), f = first(L.alphabet, n, w => accepts(wrong, w), L.has);
  ok(`${name} wrong fails first on ${show(word)}`, d?.word === word && f === word, `differ: ${show(d?.word)} (wrong says ${d?.a ? 'ΝΑΙ' : 'ΟΧΙ'}), against has(): ${show(f)}`);
  return judge(wrong, right);
};
const rex = (name, id, right, wrongs, n = 9) => {
  const L = LANGUAGES[id], t = RX.parse(right, L.alphabet);
  ok(`${name} answer ${right} = ${id}`, first(L.alphabet, n, w => RX.accepts(t, w), L.has) === undefined);
  for (const [text, word] of wrongs) { const u = RX.parse(text, L.alphabet), f = first(L.alphabet, n, w => RX.accepts(u, w), L.has); ok(`${name} wrong ${text} fails first on ${show(word)}`, f === word, `found ${show(f)}: expression ${RX.accepts(u, f ?? '') ? 'makes it' : 'does not make it'}, language ${L.has(f ?? '') ? 'has it' : 'has it not'}`); }
};
const gram = (name, id, right, wrongs, n = 8) => {
  const L = LANGUAGES[id], g = GR.parse(right, L.alphabet);
  ok(`${name} answer ${right} = ${id}`, first(L.alphabet, n, w => GR.accepts(g, w), L.has) === undefined);
  for (const [text, word] of wrongs) { const u = GR.parse(text, L.alphabet), f = first(L.alphabet, n, w => GR.accepts(u, w), L.has); ok(`${name} wrong ${text} fails first on ${show(word)}`, f === word, `found ${show(f)}: grammar ${GR.accepts(u, f ?? '') ? 'makes it' : 'does not make it'}, language ${L.has(f ?? '') ? 'has it' : 'has it not'}`); }
};

/* 1. The scale from the Tower: «έχει και ψάρια και πάγο» (7/2014 1α). He finds the word. */
{
  const tower = M(AB, ['q0', 'q1', 'q2'], 'q0', ['q2'], 'q0 a q1; q0 b q0; q1 a q1; q1 b q2; q2 a q2; q2 b q2');
  const L = LANGUAGES.bothLetters, f = first(AB, 8, w => accepts(tower, w), L.has);
  ok('1 the machine of the Tower fails first on ba', f === 'ba', `found ${show(f)}: machine ${accepts(tower, 'ba') ? 'ΝΑΙ' : 'ΟΧΙ'}, language ${L.has('ba') ? 'ΝΑΙ' : 'ΟΧΙ'}`);
  const right = M(AB, ['q0', 'q1', 'q2', 'q3'], 'q0', ['q3'], 'q0 a q1; q0 b q2; q1 a q1; q1 b q3; q2 b q2; q2 a q3; q3 a q3; q3 b q3');
  ok('1 the machine he builds later (4 circles)', first(AB, 10, w => accepts(right, w), L.has) === undefined && minimize(right).states.length === 4);
  ok('1 every word the Tower machine gets wrong has b before its first a', upTo(AB, 8).filter(w => accepts(tower, w) !== L.has(w)).every(w => /^b+a+$/.test(w)), 'all of the form b…ba…a');
}
/* 2. The boat: at most two passengers (2/2012 1α), circles that say what they remember. */
{
  const right = M(AB, ['n0', 'n1', 'n2', 'over'], 'n0', ['n0', 'n1', 'n2'], 'n0 a n1; n1 a n2; n2 a over; over a over; n0 b n0; n1 b n1; n2 b n2; over b over');
  const wrong = M(AB, ['n0', 'n1', 'n2'], 'n0', ['n0', 'n1', 'n2'], 'n0 a n1; n1 a n2; n2 a n2; n0 b n0; n1 b n1; n2 b n2');
  console.log('     judge:', JSON.stringify(mach('2', 'atMostTwoA', right, wrong, 'aaa')));
}
/* 3. Fish and ice: after every a at once a b (6/2018 1α), empty floor. */
{
  const right = M(AB, ['q0', 'q1', 'q2'], 'q0', ['q0'], 'q0 a q1; q0 b q0; q1 a q2; q1 b q0; q2 a q2; q2 b q2');
  const wrong = M(AB, ['q0', 'q1'], 'q0', ['q0'], 'q0 a q1; q0 b q0; q1 a q1; q1 b q0');
  console.log('     judge:', JSON.stringify(mach('3', 'bAfterA', right, wrong, 'aab')));
  const wrong2 = M(AB, ['q0', 'q1', 'q2'], 'q0', ['q0', 'q1'], 'q0 a q1; q0 b q0; q1 a q2; q1 b q0; q2 a q2; q2 b q2');
  console.log('     second wrong (q1 double):', show(differ(wrong2, right).word), JSON.stringify(judge(wrong2, right)));
}
/* 4. Sealed: ab or ba, not both (6/2021 13:00 1α), six circles. */
{
  const right = M(AB, ['s', 'A', 'AB', 'B', 'BA', 'T'], 's', ['AB', 'BA'], 's a A; s b B; A a A; A b AB; AB b AB; AB a T; B b B; B a BA; BA a BA; BA b T; T a T; T b T');
  const wrong = M(AB, ['s', 'A', 'AB', 'B', 'BA'], 's', ['AB', 'BA'], 's a A; s b B; A a A; A b AB; AB b AB; AB a AB; B b B; B a BA; BA a BA; BA b BA');
  console.log('     judge:', JSON.stringify(mach('4', 'abOrBaNotBoth', right, wrong, 'aba')));
  ok('4 as an expression aa*bb* ∪ bb*aa*', first(AB, 10, w => RX.accepts(RX.parse('aa*bb* ∪ bb*aa*'), w), LANGUAGES.abOrBaNotBoth.has) === undefined);
}
/* 5. Expression, pieces in a round: after every a at least two b (6/2019 1α). */
rex('5', 'twoBAfterA', '(b ∪ abb)*', [['(abb)*b*', 'babb'], ['(abb)*', 'b'], ['b*(abb)*b*', 'abbbabb'], ['(b ∪ ab)*', 'ab'], ['(b ∪ abb*)*', 'ab']]);
/* 6. Sealed expression: ab once and ba once (9/2024 and 9/2025 1α). */
rex('6', 'abAndBaOnce', 'aa*bb*aa* ∪ bb*aa*bb*', [['a*b*a* ∪ b*a*b*', ''], ['aba ∪ bab', 'aaba'], ['aa*bb*aa*', 'bab']]);
ok('6 the automaton would need 8 circles', minimize(RX.toNFA(RX.parse('aa*bb*aa* ∪ bb*aa*bb*'), AB)).states.length === 8);
/* 7. The duel: aⁿ b w aⁿ (9/2019 1β) is not regular, and its twin aⁿ w bⁿ (6/2019 1β) is everything. */
{
  const L = LANGUAGES.endsAsItBegins, N = 4, w = L.winner(N);
  ok('7 his word for N = 4 is aaaabaaaa', w === 'aaaabaaaa' && L.has(w) && duel.beats(L.has, w, N) === true);
  const cuts = duel.splits(w, N);
  ok('7 every cut has y inside the first a', cuts.length > 0 && cuts.every(c => /^a+$/.test(c.y) && (c.x + c.y).length <= N), `${cuts.length} cuts`);
  ok('7 i = 2 leaves the language at every cut', cuts.every(c => !L.has(duel.pump(c, 2))), `e.g. ${duel.pump(cuts[0], 2)}`);
  ok('7 i = 0 stays inside at every cut', cuts.every(c => L.has(duel.pump(c, 0))), `e.g. ${duel.pump(cuts[0], 0)} is still in L`);
  ok('7 a word that does not grow with N loses: aba', duel.beats(L.has, 'aba', N) !== true, `beats: ${duel.beats(L.has, 'aba', N)}, opponent: ${JSON.stringify(duel.opponent(L.has, 'aba', N))}`);
  for (const lose of ['abaaaaaa', 'aaaabbaaaa', 'abababab']) console.log(`     ${lose}: in L ${L.has(lose)}, beats ${duel.beats(L.has, lose, N)}, opponent ${JSON.stringify(duel.opponent(L.has, lose, N))}`);
  const T = LANGUAGES.wrapped;
  ok('7 twin aⁿwbⁿ has every word', upTo(AB, 9).every(T.has) && T.has('ba'));
  ok('7 twin: no word wins the duel', ['aaaabbbb', 'aaaabaaaa', 'abababab'].every(x => duel.beats(T.has, x, N) === false), JSON.stringify(duel.opponent(T.has, 'aaaabbbb', N)));
}
/* 8. Grammar with a middle: (ab)ⁿ(bc)ᵐ(ac)ⁿ (9/2025 2α). */
gram('8', 'pairs', 'S → abSac | T\nT → bcT | ε', [['S → abSac | bcS | ε', 'bcabac'], ['S → abSac | ε\nT → bcT | ε', 'bc'], ['S → abSac | bc | ε', 'bcbc']], 8);
/* 9. Sealed grammar: aᵐbⁿ, m ≤ 2n (6/2024 2α). */
gram('9', 'atMostDouble', 'S → aaSb | aSb | Sb | ε', [['S → aaSb | ε', 'b'], ['S → aaSb | aSb | ε', 'b'], ['S → aaSb | aSb | bS | ε', 'bab'], ['S → aSb | aaSb | Sb', '']], 9);
console.log(bad ? `\n${bad} FAILED` : '\nall right');
