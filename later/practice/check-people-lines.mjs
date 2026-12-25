/* Every spoken line of people.md has at most 14 words, every talk before the player does something at most 45, and two facts of chapter 10 that check-people.mjs does not hold. */
import { readFileSync } from 'node:fs';
const T = '/home/alexturing/study_project/src/theory/';
const A = await import(T + 'automata.js'), R = await import(T + 'regex.js'), TM = await import(T + 'turing.js');
const text = readFileSync(new URL('./people.md', import.meta.url), 'utf8').split('\n');
const words = t => t.replace(/[«»“”.,;:!?·…()]/g, ' ').split(/\s+/).filter(Boolean).length;
let worst = 0, n = 0, bad = 0, talk = 0, talks = [];
for (const [i, line] of text.entries()) {
  const said = [...line.matchAll(/(?:^> |\| )(?:Ευχή\. )?[Α-Ωα-ωά-ώ]{1,2}: «([^»]+)»/g)].map(m => m[1]);
  if (/^> /.test(line) && said.length) { talk += said.reduce((s, t) => s + words(t), 0); } else if (!/^>\s*$/.test(line) && talk) { talks.push(talk); talk = 0; }
  for (const t of said) { const k = words(t); n++; worst = Math.max(worst, k); if (k > 14) { bad++; console.log(`line ${i + 1}: ${k} words: ${t}`); } }
  for (const m of line.matchAll(/«([Α-Ω0-9a-z :.,;·]+[.;])»/g)) if (/[Α-Ω]{4}/.test(m[1]) && words(m[1]) > 14) { bad++; console.log(`tape, line ${i + 1}: ${words(m[1])} words: ${m[1]}`); }
}
console.log(`${n} spoken lines, the longest has ${worst} words, ${bad} too long. Talks before a move: ${talks.join(' ')} words (most 45)`);
const AB = ['a', 'b'], rx = t => A.minimize(R.toNFA(R.parse(t, AB), AB));
console.log('b*(bab*)* is (b ∪ ba)*:', A.differ(rx('b*(bab*)*'), rx('(b ∪ ba)*')) === null);
const B = '⊔', box = { symbols: AB, states: ['Αρχή', 'Ψάχνω', 'Είδα a', 'ΝΑΙ', 'ΟΧΙ'], start: 'Αρχή', halts: ['ΝΑΙ', 'ΟΧΙ'], moves: [['Αρχή', B, 'Ψάχνω', '→'], ['Ψάχνω', 'a', 'Είδα a', '→'], ['Ψάχνω', 'b', 'Ψάχνω', '→'], ['Ψάχνω', B, 'ΟΧΙ', B], ['Είδα a', 'a', 'ΝΑΙ', 'a'], ['Είδα a', 'b', 'Ψάχνω', '→'], ['Είδα a', B, 'Ψάχνω', '←']] };
let c = TM.begin(box, 'a'); const seen = [TM.show(c)]; for (let i = 0; i < 5; i++) { c = TM.step(box, c); seen.push(TM.show(c)); } console.log('the box on a:', seen.join(' ⊢ '));
