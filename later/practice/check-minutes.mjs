/* The lists «βγάζει:» and the second mistakes that the three minutes of hands.md show. */
const T = '/home/alexturing/study_project/src/theory/';
const A = await import(T + 'automata.js'), R = await import(T + 'regex.js'), G = await import(T + 'grammar.js'), W = await import(T + 'words.js');
const AB = ['a', 'b'], count = (w, c) => [...w].filter(x => x === c).length;
const first = (text, n = 6) => A.words(A.minimize(R.toNFA(R.parse(text, AB), AB)), n).map(W.show).join(', ');
const makes = (text, n = 6) => G.words(G.parse(text, AB), 8).slice(0, n).map(W.show).join(', ');
for (const t of ['(b ∪ ab)*', '(b ∪ ab)*(a ∪ ε)', '(aa)*(bb)*', '(aa)*(bb)* ∪ a(aa)*b(bb)*']) console.log(t.padEnd(28), first(t));
for (const t of ['S → aSa | bSb | ε', 'S → aSa | bSb | ε | a | b', 'S → aaSb | ε', 'S → aaSb | ε | Sb', 'S → aaSb | ε | Sb | aSb']) console.log(t.padEnd(28), makes(t));
const has = w => /^a*b*$/.test(w) && count(w, 'a') <= 2 * count(w, 'b');
for (const t of ['S → aaSb | ε', 'S → aaSb | ε | Sb', 'S → aaSb | ε | Sb | aSb']) console.log(t.padEnd(28), JSON.stringify(G.differ(G.parse(t, AB), has, 9, { alphabet: AB })));
console.log('abba:', G.derivation(G.parse('S → aSa | bSb | ε | a | b', AB), 'abba').map(s => s.form.join('') || 'ε').join(' ⇒ '));
