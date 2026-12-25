// Order 7 of learning.md: «όσα φορτία, τόσοι και επιβάτες» (equal a and b), its twin «όσα ab, τόσα ba», and the machine of the Tower with four circles.
import { LANGUAGES } from '/home/alexturing/study_project/src/theory/languages.js';
import { accepts, differ, minimize, loop, run } from '/home/alexturing/study_project/src/theory/automata.js';
import * as RX from '/home/alexturing/study_project/src/theory/regex.js';
import { upTo, show } from '/home/alexturing/study_project/src/theory/words.js';
import { regular as duel } from '/home/alexturing/study_project/src/theory/pumping.js';
let bad = 0; const ok = (n, c, m = '') => { console.log(`${c ? 'ok  ' : 'FAIL'} ${n}${m ? '   ' + m : ''}`); if (!c) bad++; };
const AB = ['a', 'b'];
const ids = Object.entries(LANGUAGES).filter(([, L]) => /όσα a και b|όσες φορές και το ba/.test(L.text)).map(([id, L]) => `${id}: ${L.text} [${L.kind}] ${L.asked.join(' ')}`);
console.log(ids.join('\n'));
const E = Object.entries(LANGUAGES).find(([, L]) => L.text === '{w ∈ {a,b}* | η w έχει όσα a και b}')[1], T = LANGUAGES.sameAbBa;
// The machine of the Tower: it counts how many more a than b there are, up to one. Four circles.
const tower = { alphabet: AB, states: ['ίσα', 'a+1', 'b+1', 'χαμένο'], start: 'ίσα', finals: ['ίσα'], moves: [['ίσα', 'a', 'a+1'], ['ίσα', 'b', 'b+1'], ['a+1', 'b', 'ίσα'], ['a+1', 'a', 'χαμένο'], ['b+1', 'a', 'ίσα'], ['b+1', 'b', 'χαμένο'], ['χαμένο', 'a', 'χαμένο'], ['χαμένο', 'b', 'χαμένο']] };
ok('7 the machine of the Tower is (ab ∪ ba)*', differ(tower, RX.toNFA(RX.parse('(ab ∪ ba)*'), AB)) === null && minimize(tower).states.length === 4);
const f = upTo(AB, 8).find(w => accepts(tower, w) !== E.has(w));
ok('7 it fails first on aabb', f === 'aabb', `found ${show(f)}: machine ${accepts(tower, f) ? 'ΝΑΙ' : 'ΟΧΙ'}, language ${E.has(f) ? 'ΝΑΙ' : 'ΟΧΙ'}`);
const N = 4;
ok('7 abababab is in L and loses the duel', E.has('abababab') && duel.beats(E.has, 'abababab', N) === false, 'cut of the opponent: ' + JSON.stringify(duel.opponent(E.has, 'abababab', N)));
const o = duel.opponent(E.has, 'abababab', N);
ok('7 with that cut every i stays inside', [0, 1, 2, 3, 4, 5].every(i => E.has(duel.pump(o, i))));
ok('7 aaaabbbb wins the duel', duel.beats(E.has, 'aaaabbbb', N) === true, `winner(4) of the catalogue: ${E.winner?.(4)}`);
const cuts = duel.splits('aaaabbbb', N);
ok('7 every cut of aaaabbbb has only a in y, and i = 2 and i = 0 both leave L', cuts.every(c => /^a+$/.test(c.y) && !E.has(duel.pump(c, 2)) && !E.has(duel.pump(c, 0))), `${cuts.length} cuts`);
// What the machine of the Tower itself does with the two words: where does its lantern stand a second time?
for (const w of ['abababab', 'aaaabbbb']) { const l = loop(tower, w); console.log(`     loop(tower, ${w}) =`, JSON.stringify(l), '→ twice round:', l.x + l.y + l.y + l.z, 'machine:', accepts(tower, l.x + l.y + l.y + l.z) ? 'ΝΑΙ' : 'ΟΧΙ', 'language:', E.has(l.x + l.y + l.y + l.z) ? 'ΝΑΙ' : 'ΟΧΙ', '| the word itself: machine', accepts(tower, w) ? 'ΝΑΙ' : 'ΟΧΙ', 'language', E.has(w) ? 'ΝΑΙ' : 'ΟΧΙ'); }
// The twin: as often ab as ba is regular.
const twin = 'ε ∪ a ∪ b ∪ a(a ∪ b)*a ∪ b(a ∪ b)*b';
ok('7 twin: ' + twin, upTo(AB, 10).every(w => RX.accepts(RX.parse(twin), w) === T.has(w)), `${minimize(RX.toNFA(RX.parse(twin), AB)).states.length} circles`);
ok('7 twin: no word wins the duel', ['abababab', 'aaaabbbba', 'abbbbbba'].every(w => !T.has(w) || duel.beats(T.has, w, N) === false));
console.log(bad ? `\n${bad} FAILED` : '\nall right');
