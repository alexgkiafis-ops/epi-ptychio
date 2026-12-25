/* Checks every order written out in people.md against src/theory: the language, the answer, and the word on which the usual wrong answer fails.
   Run: timeout 120 /home/alexturing/study_project/tools/cap.sh node /home/alexturing/.claude/jobs/bdb68482/tmp/practice/check-people.mjs */
const T = '/home/alexturing/study_project/src/theory/';
const A = await import(T + 'automata.js'), R = await import(T + 'regex.js'), G = await import(T + 'grammar.js'), TM = await import(T + 'turing.js'), P = await import(T + 'pumping.js'), W = await import(T + 'words.js');
const ε = w => w === '' ? 'ε' : w, AB = ['a', 'b'];
const dfa = (states, start, finals, table) => ({ alphabet: AB, states, start, finals, moves: states.flatMap(q => AB.flatMap((l, i) => table[q]?.[i] ? [[q, l, table[q][i]]] : [])) });
const rx = t => A.minimize(R.toNFA(R.parse(t, AB), AB));
const first = (m, has, n = 12) => { for (const w of W.shortlex(AB)) { if (w.length > n) return null; if (A.accepts(m, w) !== has(w)) return { word: w, machine: A.accepts(m, w), should: has(w) }; } };
const say = (name, x) => console.log(name.padEnd(46), typeof x === 'string' ? x : JSON.stringify(x));
const yesno = (has, n = 5) => { const y = [], no = []; for (const w of W.shortlex(AB)) { if (w.length > n) break; (has(w) ? y : no).push(ε(w)); } return { ΝΑΙ: y.slice(0, 7).join(' '), ΟΧΙ: no.slice(0, 7).join(' ') }; };
let bad = 0; const must = (ok, what) => { if (!ok) { bad++; console.log('  !!! ' + what); } };

console.log('--- 1. Ο σκέτος: τουλάχιστον ένα a, κανένα b');
{ const has = w => /^a+$/.test(w);
  const right = dfa(['q0', 'q1', 'q2'], 'q0', ['q1'], { q0: ['q1', 'q2'], q1: ['q1', 'q2'], q2: ['q2', 'q2'] });
  must(first(right, has) === null, 'right machine'); must(A.differ(right, rx('aa*')) === null, 'regex aa*'); say('states of the smallest', A.minimize(right).states.length);
  const two = dfa(['q0', 'q1'], 'q0', ['q1'], { q0: ['q1', 'q0'], q1: ['q1', 'q0'] }); say('two circles, b goes back to q0', first(two, has));
  const loop = dfa(['q0', 'q1', 'q2'], 'q0', ['q1'], { q0: ['q1', 'q0'], q1: ['q1', 'q2'], q2: ['q2', 'q2'] }); say('b stays on q0, trap after q1', first(loop, has));
  const empty = { ...right, finals: ['q0', 'q1'] }; say('start double too', first(empty, has)); say('words', yesno(has, 3)); }

console.log('--- 2. Οι δύο θέσεις: πάντα 0, 1 ή 2 βάρκες μέσα');
{ const has = w => { let n = 0; for (const c of w) { n += c === 'a' ? 1 : -1; if (n < 0 || n > 2) return false; } return true; };
  const right = dfa(['n0', 'n1', 'n2', 'x'], 'n0', ['n0', 'n1', 'n2'], { n0: ['n1', 'x'], n1: ['n2', 'n0'], n2: ['x', 'n1'], x: ['x', 'x'] });
  must(first(right, has) === null, 'right machine'); say('states of the smallest', A.minimize(right).states.length);
  say('b stays on «0 μέσα»', first(dfa(['n0', 'n1', 'n2', 'x'], 'n0', ['n0', 'n1', 'n2'], { n0: ['n1', 'n0'], n1: ['n2', 'n0'], n2: ['x', 'n1'], x: ['x', 'x'] }), has));
  say('a stays on «2 μέσα»', first(dfa(['n0', 'n1', 'n2', 'x'], 'n0', ['n0', 'n1', 'n2'], { n0: ['n1', 'x'], n1: ['n2', 'n0'], n2: ['n2', 'n1'], x: ['x', 'x'] }), has));
  say('no trap at all (both stay)', first(dfa(['n0', 'n1', 'n2'], 'n0', ['n0', 'n1', 'n2'], { n0: ['n1', 'n0'], n1: ['n2', 'n0'], n2: ['n2', 'n1'] }), has));
  say('trap double as well', first({ ...right, finals: ['n0', 'n1', 'n2', 'x'] }, has)); say('words', yesno(has, 4)); }

console.log('--- 3. Το κουδούνι του Πύργου: τελειώνει σε ab');
{ const has = w => w.endsWith('ab');
  const right = dfa(['q0', 'q1', 'q2'], 'q0', ['q2'], { q0: ['q1', 'q0'], q1: ['q1', 'q2'], q2: ['q1', 'q0'] }); must(first(right, has) === null, 'right machine');
  const box = dfa(['q0', 'q1', 'q2'], 'q0', ['q2'], { q0: ['q1', 'q0'], q1: ['q1', 'q2'], q2: ['q0', 'q0'] }); say('the box (a from q2 back to q0)', first(box, has));
  const wrongs = []; for (const w of W.shortlex(AB)) { if (w.length > 6) break; if (A.accepts(box, w) !== has(w)) wrongs.push(w); } say('all words up to 6 on which it fails', wrongs.join(' '));
  const tried = ['ab', 'aab', 'bab', 'abb', 'aba'].map(w => `${w}:${A.accepts(box, w) === has(w) ? 'σωστά' : 'ΛΑΘΟΣ'}`); say('what one tries first', tried.join(' ')); }

console.log('--- 4. Έκφραση: κάθε a έχει αμέσως πριν ένα b');
{ const has = w => !w.startsWith('a') && !w.includes('aa');
  must(first(rx('(b ∪ ba)*'), has) === null, '(b ∪ ba)*'); say('(ba)*', first(rx('(ba)*'), has)); say('b*(ba)*', first(rx('b*(ba)*'), has)); say('b*a*', first(rx('b*a*'), has)); say('(b ∪ ab)*', first(rx('(b ∪ ab)*'), has));
  say('states of the smallest', rx('(b ∪ ba)*').states.length); say('words', yesno(has, 3)); }

console.log('--- 5. Η άλλη ράμπα: συμπλήρωμα του a*b*, από σχέδιο χωρίς παγίδα');
{ const has = w => !/^a*b*$/.test(w);
  const given = { alphabet: AB, states: ['q0', 'q1'], start: 'q0', finals: ['q0', 'q1'], moves: [['q0', 'a', 'q0'], ['q0', 'b', 'q1'], ['q1', 'b', 'q1']] };
  must(A.differ(given, rx('a*b*')) === null, 'given is a*b*');
  const swapped = { ...given, finals: [] }; say('only the double circles changed', first(swapped, has));
  const right = { alphabet: AB, states: ['q0', 'q1', 'q2'], start: 'q0', finals: ['q2'], moves: [...given.moves, ['q1', 'a', 'q2'], ['q2', 'a', 'q2'], ['q2', 'b', 'q2']] }; must(first(right, has) === null, 'right machine');
  const kept = { ...right, finals: ['q0', 'q1', 'q2'].filter(q => !['q0', 'q1'].includes(q)) }; must(first(kept, has) === null, 'same');
  say('new circle but still not double', first({ ...right, finals: [] }, has)); say('new circle double, old ones left double', first({ ...right, finals: ['q0', 'q1', 'q2'] }, has)); say('words', yesno(has, 3)); }

console.log('--- 6. Ο μέτριος: όσα a, τόσα b, με όποια σειρά');
{ const has = w => W.count(w, 'a') === W.count(w, 'b');
  for (const t of ['(ab ∪ ba)*', '(ab)*', 'a*b*', '(a ∪ b)*', '(ab ∪ ba ∪ aabb ∪ bbaa)*']) say(t, first(rx(t), has));
  for (const p of [2, 3, 4]) { const w = 'a'.repeat(p) + 'b'.repeat(p); must(P.regular.beats(has, w, p) === true, 'a^p b^p wins for p = ' + p); }
  say('a^3 b^3 wins against p = 3', P.regular.beats(has, 'aaabbb', 3)); say('(ab)^3 wins against p = 3', P.regular.beats(has, 'ababab', 3)); say('what the opponent does with (ab)^3', P.regular.opponent(has, 'ababab', 3));
  const cuts = P.regular.splits('aaabbb', 3); say('cuts of aaabbb with p = 3', cuts.map(c => `${ε(c.x)}|${c.y}|${c.z}`).join('  ')); say('xy²z of each', cuts.map(c => P.regular.pump(c, 2)).join(' ')); }

console.log('--- 7. Το τόξο: w c wᴿ');
{ const al = ['a', 'b', 'c'], has = w => { const i = w.indexOf('c'); return i >= 0 && w.indexOf('c', i + 1) < 0 && w.slice(0, i) === W.reverse(w.slice(i + 1)); };
  const right = G.parse('S → aSa | bSb | c', al); must(G.differ(right, has, 9, { alphabet: al }) === null, 'right grammar'); say('S → aSa | bSb | c up to 9', G.differ(right, has, 9, { alphabet: al }));
  for (const t of ['S → aSb | bSa | c', 'S → aSa | bSb | ε', 'S → aSa | bSb', 'S → aSa | c', 'S → aSa | bSb | cS | c']) say(t, G.differ(G.parse(t, al), has, 7, { alphabet: al }));
  say('what S → aSb | bSa | c makes', G.words(G.parse('S → aSb | bSa | c', al), 5, { alphabet: al }).map(ε).join(' ')); say('right words up to 5', G.words(right, 5, { alphabet: al }).map(ε).join(' ')); }

console.log('--- 8. Ο μέτριος με κανόνες: όσα a, τόσα b');
{ const has = w => W.count(w, 'a') === W.count(w, 'b');
  const right = G.parse('S → aSb | bSa | SS | ε', AB); say('S → aSb | bSa | SS | ε up to 10', G.differ(right, has, 10, { alphabet: AB })); must(G.differ(right, has, 10, { alphabet: AB }) === null, 'right grammar');
  for (const t of ['S → aSb | bSa | ε', 'S → aSb | ε', 'S → abS | baS | ε', 'S → aSb | bSa | SS', 'S → aSbS | bSaS | ε', 'S → aS | bS | ε']) say(t, G.differ(G.parse(t, AB), has, 8, { alphabet: AB }));
  say('S → aSb | bSa | ε makes', G.words(G.parse('S → aSb | bSa | ε', AB), 4, { alphabet: AB }).map(ε).join(' ')); }

console.log('--- 8β. Ένα βαρίδι, ως δύο καμπίνες: a^m b^n, m ≤ 2n (για τον πίνακα των περιοχών)');
{ const has = w => /^a*b*$/.test(w) && W.count(w, 'a') <= 2 * W.count(w, 'b');
  say('S → aSb | aaSb | Sb | ε up to 10', G.differ(G.parse('S → aSb | aaSb | Sb | ε', AB), has, 10, { alphabet: AB }));
  for (const t of ['S → aaSb | ε', 'S → aSb | aaSb | ε', 'S → aaSb | Sb | ε']) say(t, G.differ(G.parse(t, AB), has, 8, { alphabet: AB })); }

console.log('--- 9. Το κουτί «ΑΠΑΝΤΑΕΙ ΠΑΝΤΑ»: έχει μέσα aa;');
{ const has = w => w.includes('aa'), B = '⊔';
  const table = last => ({ symbols: AB, states: ['Αρχή', 'Ψάχνω', 'Είδα a', 'ΝΑΙ', 'ΟΧΙ'], start: 'Αρχή', halts: ['ΝΑΙ', 'ΟΧΙ'],
    moves: [['Αρχή', B, 'Ψάχνω', '→'], ['Ψάχνω', 'a', 'Είδα a', '→'], ['Ψάχνω', 'b', 'Ψάχνω', '→'], ['Ψάχνω', B, 'ΟΧΙ', B], ['Είδα a', 'a', 'ΝΑΙ', 'a'], ['Είδα a', 'b', 'Ψάχνω', '→'], ['Είδα a', B, ...last]] });
  const look = (m, n = 7) => { const out = { loops: [], wrong: [] }; for (const w of W.shortlex(AB)) { if (w.length > n) break; const a = TM.answer(m, w); if (a === 'loop' || a === null) out.loops.push(ε(w)); else if ((a === 'yes') !== has(w)) out.wrong.push(ε(w)); } return { loops: out.loops.slice(0, 8).join(' ') || '-', wrong: out.wrong.slice(0, 8).join(' ') || '-' }; };
  say('problems of the box', TM.problems(table(['Ψάχνω', '←'])).filter(p => p.kind !== 'missing').map(p => p.kind).join(' ') || 'none');
  say('the box: δ(Είδα a, ⊔) = (Ψάχνω, ←)', look(table(['Ψάχνω', '←']))); say('run on a', (({ end, steps }) => ({ end, steps }))(TM.run(table(['Ψάχνω', '←']), 'a')));
  say('mended: (ΟΧΙ, ⊔)', look(table(['ΟΧΙ', B]))); must(look(table(['ΟΧΙ', B])).loops === '-' && look(table(['ΟΧΙ', B])).wrong === '-', 'mended machine decides');
  say('wrong mend: (ΝΑΙ, ⊔)', look(table(['ΝΑΙ', B]))); say('other mend: (Ψάχνω, →)', look(table(['Ψάχνω', '→']))); say('other mend: (Είδα a, →)', look(table(['Είδα a', '→'])));
  say('steps on aa / on ba with the mended one', [TM.run(table(['ΟΧΙ', B]), 'aa').steps, TM.run(table(['ΟΧΙ', B]), 'ba').steps].join(' / ')); }

console.log(bad ? `\n${bad} PROBLEMS` : '\nall checks hold');
