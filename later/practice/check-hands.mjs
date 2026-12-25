/* Checks the ten orders of hands.md against src/theory of the project. Run:
   timeout 60 /home/alexturing/study_project/tools/cap.sh node /home/alexturing/.claude/jobs/bdb68482/tmp/practice/check-hands.mjs */
const T = '/home/alexturing/study_project/src/theory/';
const A = await import(T + 'automata.js'), R = await import(T + 'regex.js'), G = await import(T + 'grammar.js');
const P = await import(T + 'pushdown.js'), U = await import(T + 'pumping.js'), M = await import(T + 'turing.js'), W = await import(T + 'words.js');

const AB = ['a', 'b'], count = (w, c) => [...w].filter(x => x === c).length;
let bad = 0;
const say = (name, ok, more = '') => { if (!ok) bad++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${more ? '   ' + more : ''}`); };
const dfa = (states, start, finals, table) => ({ alphabet: AB, states, start, finals, moves: Object.entries(table).flatMap(([q, [a, b]]) => [[q, 'a', a], [q, 'b', b]]) });
/** The shortlex-first word on which machine m and the predicate has() disagree, up to n letters. */
const firstBad = (accepts, has, n = 9, alphabet = AB) => { for (const w of W.upTo(alphabet, n)) if (accepts(w) !== has(w)) return { word: w, mine: accepts(w), right: has(w) }; return null; };
const show = d => d ? `«${W.show(d.word)}» δική του: ${d.mine ? 'ΝΑΙ' : 'ΟΧΙ'}, σωστό: ${d.right ? 'ΝΑΙ' : 'ΟΧΙ'}` : 'καμία ως 9 γράμματα';

/* 1. Καφετιέρα: τουλάχιστον ένα a και ένα b */
{
  const has = w => w.includes('a') && w.includes('b');
  const good = dfa(['q0', 'q1', 'q2', 'q3'], 'q0', ['q3'], { q0: ['q1', 'q2'], q1: ['q1', 'q3'], q2: ['q3', 'q2'], q3: ['q3', 'q3'] });
  const wrong = dfa(['q0', 'q1', 'q2'], 'q0', ['q2'], { q0: ['q1', 'q0'], q1: ['q1', 'q2'], q2: ['q2', 'q2'] });
  say('1 σωστό', !firstBad(w => A.accepts(good, w), has)); say('1 ελάχιστο 4', A.minimize(good).states.length === 4);
  const d = firstBad(w => A.accepts(wrong, w), has); say('1 λάθος πέφτει στην ba', d?.word === 'ba', show(d));
}
/* 2. Πλυντήριο: μετά από κάθε a τουλάχιστον δύο b */
{
  const has = w => !/a(?!bb)/.test(w);
  const good = dfa(['q0', 'q1', 'q2', 'q3'], 'q0', ['q0'], { q0: ['q1', 'q0'], q1: ['q3', 'q2'], q2: ['q3', 'q0'], q3: ['q3', 'q3'] });
  const wrong = dfa(['q0', 'q1', 'q2'], 'q0', ['q0'], { q0: ['q1', 'q0'], q1: ['q1', 'q2'], q2: ['q1', 'q0'] });
  say('2 σωστό', !firstBad(w => A.accepts(good, w), has)); say('2 ελάχιστο 4', A.minimize(good).states.length === 4);
  const d = firstBad(w => A.accepts(wrong, w), has); say('2 λάθος πέφτει στην aabb', d?.word === 'aabb', show(d));
}
/* 2β. Γερανός του λιμανιού: το πολύ δύο a (στον κατάλογο) */
{
  const has = w => count(w, 'a') <= 2;
  const good = dfa(['q0', 'q1', 'q2', 'q3'], 'q0', ['q0', 'q1', 'q2'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q3', 'q2'], q3: ['q3', 'q3'] });
  const wrong = dfa(['q0', 'q1', 'q2'], 'q0', ['q0', 'q1', 'q2'], { q0: ['q1', 'q0'], q1: ['q2', 'q1'], q2: ['q2', 'q2'] });
  say('2β σωστό', !firstBad(w => A.accepts(good, w), has));
  const d = firstBad(w => A.accepts(wrong, w), has); say('2β λάθος πέφτει στην aaa', d?.word === 'aaa', show(d));
}
/* 3. Μηχανοδηγός: χωρίς aa */
{
  const has = w => !w.includes('aa'), re = t => { const tree = R.parse(t, AB); return w => R.accepts(tree, w); };
  say('3 σωστό', !firstBad(re('(b ∪ ab)*(a ∪ ε)'), has)); say('3 σωστό και (a ∪ ε)(b ∪ ba)*', !firstBad(re('(a ∪ ε)(b ∪ ba)*'), has));
  const d = firstBad(re('(b ∪ ab)*'), has); say('3 λάθος (b ∪ ab)* πέφτει στην a', d?.word === 'a', show(d));
  const d2 = firstBad(re('(ab)*'), has); console.log('     (ab)*: ' + show(d2));
  const m = A.minimize(R.toNFA(R.parse('(b ∪ ab)*(a ∪ ε)', AB), AB)); console.log('     βγάζει πρώτα: ' + A.words(m, 7).map(W.show).join(', '));
}
/* 4. Καροτσέρης: a^n b^m, n + m άρτιο */
{
  const has = w => /^a*b*$/.test(w) && w.length % 2 === 0, re = t => { const tree = R.parse(t, AB); return w => R.accepts(tree, w); };
  say('4 σωστό', !firstBad(re('(aa)*(bb)* ∪ a(aa)*b(bb)*'), has));
  const d = firstBad(re('(aa)*(bb)*'), has); say('4 λάθος (aa)*(bb)* πέφτει στην ab', d?.word === 'ab', show(d));
  const d2 = firstBad(re('(aa ∪ bb ∪ ab)*'), has); console.log('     (aa ∪ bb ∪ ab)*: ' + show(d2));
}
/* 5. Ισομετρητής: ίσα a και b, πέντε κύκλοι από −2 ως +2 */
{
  const has = w => count(w, 'a') === count(w, 'b'), n = ['m2', 'm1', 'z', 'p1', 'p2'];
  const sold = dfa(n, 'z', ['z'], Object.fromEntries(n.map((q, i) => [q, [n[Math.min(4, i + 1)], n[Math.max(0, i - 1)]]])));
  const d = firstBad(w => A.accepts(sold, w), has); say('5 η μηχανή πέφτει πρώτα στην aaabb', d?.word === 'aaabb', show(d));
  say('5 στην aabb απαντάει σωστά', A.accepts(sold, 'aabb') === has('aabb'));
  say('5 στην aaabbb λέει ΟΧΙ, λάθος', !A.accepts(sold, 'aaabbb') && has('aaabbb'));
}
/* 6. Μονομαχία: ίσα a και b, p = 4 */
{
  const has = w => count(w, 'a') === count(w, 'b');
  say('6 η aaaabbbb κερδίζει κάθε κόψιμο', U.beats(has, 'aaaabbbb', 4) === true);
  const o = U.opponent(has, 'abababab', 4); say('6 η abababab χάνει', U.beats(has, 'abababab', 4) === false, `κόψιμο: x=${W.show(o.x)} y=${W.show(o.y)} z=${W.show(o.z)} · έξοδος: ${U.escape(has, o)}`);
  const c = U.opponent(has, 'aaaabbbb', 4); console.log(`     απέναντι στην aaaabbbb: x=${W.show(c.x)} y=${W.show(c.y)} z=${W.show(c.z)} · i=${U.escape(has, c)} → ${U.pump(c, U.escape(has, c))}`);
}
/* 7. Καμάρα: παλίνδρομα */
{
  const has = w => w === W.reverse(w);
  const good = G.parse('S → aSa | bSb | a | b | ε', AB), wrong = G.parse('S → aSa | bSb | ε', AB);
  say('7 σωστό', G.differ(good, has, 9, { alphabet: AB }) === null);
  const d = G.differ(wrong, has, 9, { alphabet: AB }); say('7 λάθος πέφτει στην a', d?.word === 'a', JSON.stringify(d));
  console.log('     βγάζει πρώτα: ' + G.words(good, 3).map(W.show).join(', '));
}
/* 8. Βαρίδια: a^m b^n, m ≤ 2n */
{
  const has = w => /^a*b*$/.test(w) && count(w, 'a') <= 2 * count(w, 'b');
  const good = G.parse('S → aSb | aaSb | Sb | ε', AB), wrong = G.parse('S → aaSb | ε', AB), wrong2 = G.parse('S → aSb | aaSb | ε', AB);
  say('8 σωστό', G.differ(good, has, 10, { alphabet: AB }) === null);
  const d = G.differ(wrong, has, 10, { alphabet: AB }); say('8 λάθος S → aaSb | ε πέφτει στην b', d?.word === 'b', JSON.stringify(d));
  console.log('     S → aSb | aaSb | ε: ' + JSON.stringify(G.differ(wrong2, has, 10, { alphabet: AB })));
  const other = G.parse('S → aaSb | aSb | Sb | ε', AB); say('8 και με άλλη σειρά', G.differ(other, has, 10, { alphabet: AB }) === null);
}
/* 9. Στοίβα με σακιά: κάθε b βγάζει ένα a που μπήκε πριν, και στο τέλος άδεια */
{
  const has = w => { let n = 0; for (const c of w) { n += c === 'a' ? 1 : -1; if (n < 0) return false; } return n === 0; };
  const good = { alphabet: AB, stack: ['a'], states: ['q0'], start: 'q0', finals: ['q0'], moves: [['q0', 'a', '', 'q0', 'a'], ['q0', 'b', 'a', 'q0', '']] };
  const wrong = { ...good, moves: [['q0', 'a', '', 'q0', 'a'], ['q0', 'b', '', 'q0', '']] };
  say('9 σωστό', P.differ(good, has, 9, { alphabet: AB }) === null);
  const d = P.differ(wrong, has, 9, { alphabet: AB }); say('9 λάθος πέφτει στην b', d?.word === 'b', JSON.stringify(d));
}
/* 10. Γόμα: σβήνει κάθε a, αφήνει τα b, σταματάει στο πρώτο κενό μετά τη λέξη */
{
  const good = { symbols: AB, states: ['q0', 'q1', 'h'], start: 'q0', halts: ['h'], moves: [['q0', '⊔', 'q1', '→'], ['q1', 'a', 'q0', '⊔'], ['q1', 'b', 'q1', '→'], ['q1', '⊔', 'h', '⊔']] };
  const wrong = { ...good, moves: [['q0', '⊔', 'q1', '→'], ['q1', 'a', 'q1', '⊔'], ['q1', 'b', 'q1', '→'], ['q1', '⊔', 'h', '⊔']] };
  const want = w => w.replace(/a/g, '⊔').replace(/⊔+$/, ''), out = (m, w) => { const r = M.run(m, w, { limit: 2000 }); return r.end === 'halted' ? r.tape.replace(/^▷⊔/, '').replace(/⊔+$/, '') : r.end; };
  let first = null, firstWrong = null;
  for (const w of W.upTo(AB, 6)) { if (first === null && out(good, w) !== want(w)) first = w; if (firstWrong === null && out(wrong, w) !== want(w)) firstWrong = w; }
  say('10 σωστό', first === null, first === null ? '' : `«${first}» → ${out(good, first)} αντί ${want(first)}`);
  say('10 λάθος πέφτει στην aa', firstWrong === 'aa', `«${firstWrong}» → ${out(wrong, firstWrong ?? '')} αντί ${want(firstWrong ?? '')}`);
  console.log('     προβλήματα: ' + JSON.stringify(M.problems(good).map(p => p.kind)));
  console.log('     aab: ' + M.run(good, 'aab', { trace: true }).trace.map(M.show).join(' ⊢ '));
  console.log('     λάθος στην a: ' + M.run(wrong, 'a', { trace: true }).trace.slice(0, 5).map(M.show).join(' ⊢ ') + ' → ' + M.run(wrong, 'a').end);
}
console.log(bad ? `\n${bad} ΛΑΘΗ` : '\nόλα σωστά');
process.exit(bad ? 1 : 0);
