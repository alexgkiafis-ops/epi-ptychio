/* Languages that come with a grammar, and what the lanterns ask about them. The mountain takes them (mountain.js), and the tower a few.

     KINDS         { 'grammar-outside-in': [G, …], … } by skill, most of them as in the slides and the exams
     G             { text: '{aⁿbⁿ | n ≥ 0}', letters: 'ab', g: 'S → aSb | ε', has(word), why: 'what the rules do, in a sentence' }
                   test/practice.test.js holds has against g for every word up to 7 letters
     dress(r, G)   the same language with other letters, and rules: the grammar as data
     lines(g)      the rules in one row, as the slides write them
   Makers, all of them r → an exercise or null, from a list of G:
     missing(list)     one rule is gone: which one is it?          whole(list)      which grammar makes exactly L?
     making(list)      which language does the grammar make?       word(list, max)  which word does it make?
     stepBy(list)      which rule takes one form to the next?      stepsTo(list)    how many steps to a word? */
import { accepts, derivation, differ, parse, print, variables, words } from '../../../theory/grammar.js';
import { count, reverse } from '../../../theory/words.js';
import { choice, near, ε } from './kit.js';
import { read, sorted, steady } from './doing.js';
import { making as build } from './asks.js';

/** How many of each letter, when they stand in this order. null when they do not. */
export const blocks = (w, order) => { const at = [...w].map(c => order.indexOf(c)); return at.some((k, i) => i && k < at[i - 1]) ? null : [...order].map(c => count(w, c)); };
const rows = (order, f) => w => { const n = blocks(w, order); return !!n && f(...n); };
const G = (text, letters, g, has, why) => ({ text, letters, g, has, why });
const half = (w, i) => [w.slice(0, i), w.slice(i + 1)];

export const KINDS = {
  'grammar-outside-in': [
    G('{aⁿbⁿ | n ≥ 0}', 'ab', 'S → aSb | ε', rows('ab', (a, b) => a === b), 'Κάθε S βάζει μαζί ένα a αριστερά και ένα b δεξιά, και στο τέλος φεύγει με ε.'),
    G('{aⁿb²ⁿ | n ≥ 0}', 'ab', 'S → aSbb | ε', rows('ab', (a, b) => 2 * a === b), 'Για κάθε a αριστερά μπαίνουν δύο b δεξιά.'),
    G('{a³ⁿb²ⁿ | n ≥ 0}', 'ab', 'S → aaaSbb | ε', rows('ab', (a, b) => a % 3 === 0 && b === a / 3 * 2), 'Κάθε φορά μπαίνουν μαζί τρία a αριστερά και δύο b δεξιά.'),
    G('{aⁿb²ⁿ⁺¹ | n ≥ 0}', 'ab', 'S → aSbb | b', rows('ab', (a, b) => b === 2 * a + 1), 'Για κάθε a μπαίνουν δύο b, και το ένα b που περισσεύει μπαίνει μία φορά, στον κανόνα που σταματάει.'),
    G('{aⁿcbⁿ | n ≥ 0}', 'acb', 'S → aSb | c', rows('acb', (a, c, b) => c === 1 && a === b), 'Το c υπάρχει πάντα και μία φορά, άρα μπαίνει στον κανόνα που σταματάει.'),
    G('{aⁿbⁿ | n ≥ 1}', 'ab', 'S → aSb | ab', rows('ab', (a, b) => a === b && a > 0), 'Ο κανόνας που σταματάει βάζει ένα a και ένα b, άρα η ε δεν βγαίνει.'),
    G('{w ∈ {a, b}* | w = wᴿ}', 'ab', 'S → aSa | bSb | a | b | ε', w => w === reverse(w), 'Στις δύο άκρες μπαίνει το ίδιο γράμμα, και στη μέση μένει ένα γράμμα ή τίποτα.'),
    G('{wwᴿ | w ∈ {a, b}*}', 'ab', 'S → aSa | bSb | ε', w => w.length % 2 === 0 && w === reverse(w), 'Στις δύο άκρες μπαίνει το ίδιο γράμμα, και στο τέλος δεν μένει γράμμα στη μέση.'),
    G('{wcwᴿ | w ∈ {a, b}*}', 'abc', 'S → aSa | bSb | c', w => w === reverse(w) && count(w, 'c') === 1, 'Στις δύο άκρες μπαίνει το ίδιο γράμμα, και στη μέση μένει το c.')
  ],
  'grammar-side-by-side': [
    G('{aⁿbⁿcᵐ | n, m ≥ 0}', 'abc', 'S → XC, X → aXb | ε, C → cC | ε', rows('abc', (a, b) => a === b), 'Το X βγάζει τα a με τα b τους, και το C βγάζει τα c. Το ένα δεν επηρεάζει το άλλο.'),
    G('{aᵐbⁿcⁿ | n, m ≥ 0}', 'abc', 'S → AX, A → aA | ε, X → bXc | ε', rows('abc', (a, b, c) => b === c), 'Το A βγάζει όσα a θέλεις, και το X βγάζει τα b με τα c τους.'),
    G('{aⁿbⁿcᵐ | n ≥ 0, m ≥ 1}', 'abc', 'S → XC, X → aXb | ε, C → cC | c', rows('abc', (a, b, c) => a === b && c > 0), 'Το C σταματάει με c, άρα βγάζει τουλάχιστον ένα.'),
    G('{aⁿbᵐ | n ≥ 1, m ≥ 0}', 'ab', 'S → AB, A → aA | a, B → bB | ε', rows('ab', a => a > 0), 'Το A σταματάει με a, άρα βγάζει τουλάχιστον ένα. Το B σταματάει με ε.'),
    G('{aⁿbⁿcᵐdᵐ | n, m ≥ 0}', 'abcd', 'S → XY, X → aXb | ε, Y → cYd | ε', rows('abcd', (a, b, c, d) => a === b && c === d), 'Το X βγάζει τα a με τα b τους, και το Y βγάζει τα c με τα d τους.')
  ],
  'grammar-split-sum': [
    G('{aⁿbᵐcⁿ | n, m ≥ 0}', 'abc', 'S → aSc | T, T → bT | ε', rows('abc', (a, b, c) => a === c), 'Πρώτα μπαίνουν τα ζευγάρια a και c. Μετά το S γίνεται T, που βγάζει τα b στη μέση.'),
    G('{aⁱbʲcᵏ | j = i + k}', 'abc', 'S → XY, X → aXb | ε, Y → bYc | ε', rows('abc', (a, b, c) => b === a + c), 'Τα b χωρίζονται: τα πρώτα είναι όσα τα a, και τα υπόλοιπα όσα τα c.'),
    G('{aⁱbʲcᵏ | i = j + k}', 'abc', 'S → aSc | X, X → aXb | ε', rows('abc', (a, b, c) => a === b + c), 'Τα έξω a πάνε με τα c, και τα μέσα a πάνε με τα b.'),
    G('{aⁱbʲcᵏ | k = i + j}', 'abc', 'S → aSc | X, X → bXc | ε', rows('abc', (a, b, c) => c === a + b), 'Κάθε a και κάθε b βάζει ένα c στο τέλος. Πρώτα τα a, μετά τα b.'),
    G('{aⁿbᵐcᵐdⁿ | n, m ≥ 0}', 'abcd', 'S → aSd | X, X → bXc | ε', rows('abcd', (a, b, c, d) => a === d && b === c), 'Έξω είναι τα ζευγάρια a και d, και μέσα τους τα ζευγάρια b και c.')
  ],
  'grammar-either-or': [
    G('{aⁿbᵐ | n ≠ m}', 'ab', 'S → aSb | A | B, A → aA | a, B → bB | b', rows('ab', (a, b) => a !== b), 'Αφού μπουν τα ζευγάρια, περισσεύει τουλάχιστον ένα a ή τουλάχιστον ένα b.'),
    G('{aⁿbᵐ | n > m}', 'ab', 'S → aSb | A, A → aA | a', rows('ab', (a, b) => a > b), 'Αφού μπουν τα ζευγάρια, το A βάζει τουλάχιστον ένα a ακόμα.'),
    G('{aⁿbᵐ | n = 2m ή m = 2n}', 'ab', 'S → X | Y, X → aaXb | ε, Y → aYbb | ε', rows('ab', (a, b) => a === 2 * b || b === 2 * a), 'Το «ή» γράφεται S → X | Y. Κάθε λέξη ακολουθεί έναν από τους δύο δρόμους ως το τέλος.'),
    G('{aⁿ | n ≥ 1} ∪ {bⁿ | n ≥ 1}', 'ab', 'S → A | B, A → aA | a, B → bB | b', w => /^(a+|b+)$/.test(w), 'Το S γίνεται ή A ή B, άρα η λέξη έχει ένα μόνο είδος γράμμα.')
  ],
  'grammar-at-most': [
    G('{aᵐbⁿ | m ≤ n}', 'ab', 'S → aSb | Sb | ε', rows('ab', (a, b) => a <= b), 'Κάθε b έρχεται μαζί με ένα a ή μόνο του.'),
    G('{aᵐbⁿ | m ≤ 2n}', 'ab', 'S → aaSb | aSb | Sb | ε', rows('ab', (a, b) => a <= 2 * b), 'Κάθε b φέρνει μαζί του δύο, ένα ή κανένα a.'),
    G('{aᵐbⁿ | n ≤ m}', 'ab', 'S → aSb | aS | ε', rows('ab', (a, b) => b <= a), 'Κάθε a έρχεται μαζί με ένα b ή μόνο του.'),
    G('{aᵐbⁿ | n ≤ m ≤ 2n}', 'ab', 'S → aaSb | aSb | ε', rows('ab', (a, b) => b <= a && a <= 2 * b), 'Κάθε b φέρνει μαζί του ένα ή δύο a, ποτέ κανένα.')
  ],
  'grammar-equal-lengths': [
    G('{x#y | x, y ∈ {0, 1}*, |x| = |y|}', '01#', 'S → DSD | #, D → 0 | 1', w => count(w, '#') === 1 && w.length % 2 === 1 && w[(w.length - 1) / 2] === '#', 'Σε κάθε μεριά μπαίνει ένα γράμμα D, και κάθε D γίνεται 0 ή 1 όπως θέλει.'),
    G('{x#y | x, y ∈ {0, 1}*, |y| = |x| + 1}', '01#', 'S → DSD | #D, D → 0 | 1', w => count(w, '#') === 1 && half(w, w.indexOf('#'))[1].length === w.indexOf('#') + 1, 'Το ένα γράμμα παραπάνω μπαίνει μία φορά, στον κανόνα που σταματάει.'),
    G('{x#y | x, y ∈ {0, 1}*, |x| > |y|}', '01#', 'S → DSD | DS | D#, D → 0 | 1', w => count(w, '#') === 1 && w.indexOf('#') > half(w, w.indexOf('#'))[1].length, 'Τα γράμματα που περισσεύουν μπαίνουν μόνο αριστερά, και τουλάχιστον ένα μπαίνει σίγουρα, δίπλα στο #.')
  ],
  'grammar-one-bad-pair': [
    G('{w ∈ {a, b}* | w ≠ wᴿ}', 'ab', 'S → aSa | bSb | aTb | bTa, T → aT | bT | ε', w => w !== reverse(w), 'Κάπου υπάρχει ένα ζευγάρι με διαφορετικά γράμματα. Έξω από αυτό τα γράμματα ταιριάζουν, και μέσα του είναι ό,τι θέλεις.'),
    G('{w ∈ {a, b}* | η w έχει άρτιο μήκος και w ≠ wᴿ}', 'ab', 'S → aSa | bSb | aTb | bTa, T → DDT | ε, D → a | b', w => w.length % 2 === 0 && w !== reverse(w), 'Το ζευγάρι με τα διαφορετικά γράμματα μπαίνει μία φορά, και μέσα του το T βάζει δύο δύο τα γράμματα.')
  ],
  'grammar-all-but': [
    G('{a, b}* − {aⁿbⁿ | n ≥ 0}', 'ab', 'S → TbaT | X, T → aT | bT | ε, X → aXb | A | B, A → aA | a, B → bB | b', w => !rows('ab', (a, b) => a === b)(w), 'Δύο δρόμοι: κάπου υπάρχει ba, άρα λάθος σειρά, ή η σειρά είναι σωστή και τα πλήθη άνισα.'),
    G('{a, b}* − {aⁿbᵐ | n, m ≥ 0}', 'ab', 'S → TbaT, T → aT | bT | ε', w => w.includes('ba'), 'Η σειρά είναι λάθος ακριβώς όταν κάπου υπάρχει ένα a αμέσως μετά από b.')
  ],
  'equal-counts': [
    G('{w ∈ {a, b}* | η w έχει όσα a και b}', 'ab', 'S → SS | aSb | bSa | ε', w => count(w, 'a') === count(w, 'b'), 'Κάθε κανόνας βάζει ένα a και ένα b μαζί, και το SS κολλάει δύο τέτοιες λέξεις.'),
    G('{w ∈ {a, b}* | η w έχει τουλάχιστον τόσα a όσα b}', 'ab', 'S → SS | aSb | bSa | a | ε', w => count(w, 'a') >= count(w, 'b'), 'Κάθε b έρχεται μαζί με ένα a, και μπορούν να μπουν και a μόνα τους.')
  ],
  'regular-grammar': [
    G('{aⁿbᵐ | n, m ≥ 0}', 'ab', 'S → aS | B, B → bB | ε', rows('ab', () => true), 'Πρώτα βγαίνουν τα a. Όταν το S γίνει B, βγαίνουν μόνο b.'),
    G('{w ∈ {a, b}* | η w τελειώνει σε a}', 'ab', 'S → aS | bS | a', w => w.endsWith('a'), 'Το S βάζει ό,τι γράμμα θέλει, και σταματάει μόνο βάζοντας a.'),
    G('{(ab)ⁿ | n ≥ 0}', 'ab', 'S → abS | ε', w => /^(ab)*$/.test(w), 'Κάθε φορά μπαίνει ολόκληρο το ab.'),
    G('{w ∈ {a, b}* | η w έχει άρτιο πλήθος από a}', 'ab', 'S → bS | aP | ε, P → bP | aS', w => count(w, 'a') % 2 === 0, 'Το S σημαίνει άρτια a ως εδώ, και το P σημαίνει περιττά. Η λέξη τελειώνει μόνο από το S.')
  ]
};
export const EVERY = Object.values(KINDS).flat();

/* ---------- Dressing and undressing ---------- */
const OTHER = { ab: ['ab', 'ba', '01', '10'], abc: ['abc', '012', 'bac'], acb: ['acb', '021'], abcd: ['abcd', '0123'] };
export function dress(r, G) {
  const to = r.of((OTHER[G.letters] ?? [G.letters]).filter(t => !G.text.includes('{a, b}') || !['ba', '10', 'bac'].includes(t))), swap = s => s.replace(/[a-d]/g, c => { const i = G.letters.indexOf(c); return i < 0 ? c : to[i]; }), back = w => [...w].map(c => G.letters[to.indexOf(c)] ?? c).join('');
  const g = swap(G.g), rules = parse(g.replace(/([01])(?=[A-Z01])/g, '$1 ').replace(/([A-Z])(?=[01])/g, '$1 '), [...to]);
  return { ...G, letters: to, text: swap(G.text), g, rules, why: swap(G.why), has: w => G.has(back(w)) };
}
export const lines = g => print(g).split('\n').map(l => l.trim()).join(', ');
const right = side => side.map(s => s).join('') || 'ε', ruleText = ([v, side]) => `${v} → ${right(side)}`;
const grammarShow = (g, ...more) => ({ kind: 'grammar', grammar: g, text: [lines(g), ...more].join('\n') }), language = (t, ...more) => ({ kind: 'language', language: t, text: [`L = ${t}`, ...more].join('\n') });
const known = new Map();
/** Where a grammar and L part, as a sentence. null when they do not. */
const parts = (g, L, first = 'Η γραμματική') => {
  const key = `${lines(g)}|${L.g}`;
  if (!known.has(key)) known.set(key, differ(g, L.rules, 6));
  const d = known.get(key);
  return d && d.word !== null ? `${first} ${d.a ? `βγάζει και τη λέξη ${ε(d.word)}, που δεν ανήκει στην L` : `δεν βγάζει τη λέξη ${ε(d.word)}, που ανήκει στην L`}.` : null;
};
/** One thing changed in a right side. */
function bent(r, side, letters, vars) {
  const s = [...side], i = r.int(Math.max(1, s.length)), how = r.int(5);
  if (!s.length) return [r.of([...letters])];
  if (how === 0) s.splice(i, 1);
  else if (how === 1) s.splice(i, 0, s[i]);
  else if (how === 2 && s.length > 1) { const j = i ? i - 1 : 1; [s[i], s[j]] = [s[j], s[i]]; }
  else if (how === 3) s[i] = vars.includes(s[i]) ? r.of(vars) : r.of([...letters]);
  else s.splice(r.int(s.length + 1), 0, r.of([...letters]));
  return s;
}

/* ---------- Makers ---------- */
export const missing = list => r => {
  const L = dress(r, r.of(list)), { rules } = L, i = r.int(rules.rules.length), gone = rules.rules[i], rest = rules.rules.filter((_, j) => j !== i), vars = variables(rules), bad = new Map(), left = { start: rules.start, rules: rest };
  if (!parts(left, L)) return null;
  for (let k = 0; k < 16 && bad.size < 5; k++) {
    const side = bent(r, gone[1], L.letters, vars), text = ruleText([gone[0], side]);
    if (side.join() === gone[0] || rest.some(q => ruleText(q) === text) || bad.has(text) || side.length > 6) continue;
    const why = parts({ start: rules.start, rules: [...rest, [gone[0], side]] }, L, 'Με αυτόν τον κανόνα η γραμματική');
    if (why) bad.set(text, why);
  }
  /* Whatever rule he writes is tried: the first word on which it goes wrong is said. */
  const fault = a => { const side = [...read(a)]; return a === '' && !gone[1].length ? null : side.length === 1 && side[0] === gone[0] ? `Ο κανόνας ${gone[0]} → ${gone[0]} δεν αλλάζει τίποτα.` : parts({ start: rules.start, rules: [...rest, [gone[0], side]] }, L, 'Με αυτόν τον κανόνα η γραμματική'); };
  const hand = { kind: 'write', lead: `${gone[0]} →`, tiles: [...L.letters, ...vars, 'ε'], max: 9, best: gone[1].join(''), check: a => !fault(a), why: a => fault(a) ?? L.why, ask: `Από τη γραμματική λείπει ένας κανόνας του ${gone[0]}. Γράψε τι γίνεται το ${gone[0]}, για να βγαίνει ακριβώς η γλώσσα L.` };
  return bad.size < 2 ? null : choice(r, { hand, ask: 'Από τη γραμματική λείπει ένας κανόνας. Ποιος, για να βγάζει ακριβώς τη γλώσσα L;', show: { ...grammarShow(left), language: L.text, text: `L = ${L.text}\n${lines(left)}` }, right: [ruleText(gone), L.why], wrong: [...bad] });
};
const bentGrammar = (r, L) => {
  const { rules } = L, i = r.int(rules.rules.length), [v, side] = rules.rules[i], vars = variables(rules), drop = r.yes(.25) && rules.rules.filter(q => q[0] === v).length > 1, next = bent(r, side, L.letters, vars);
  if (!drop && (next.join() === v || next.length > 6 || rules.rules.some(q => ruleText(q) === ruleText([v, next])))) return null;
  return { start: rules.start, rules: drop ? rules.rules.filter((_, j) => j !== i) : rules.rules.map((q, j) => j === i ? [v, next] : q) };
};
export const whole = list => r => {
  const L = dress(r, r.of(list)), bad = new Map();
  for (let k = 0; k < 14 && bad.size < 5; k++) { const g = bentGrammar(r, L), why = g && parts(g, L); if (why) bad.set(lines(g), why); }
  const V = variables(L.rules), model = Object.fromEntries(V.map(v => [v, L.rules.rules.filter(q => q[0] === v).map(q => right(q[1])).join('|')]));
  const part = { ask: 'grammar', rows: V, tiles: [...L.letters, ...V], has: L.has, alphabet: L.letters, why: () => L.why, model, upTo: 8, says: [{ lines: [] }] };
  const hand = { kind: 'rules', part, best: model, ask: 'Γράψε μια γραμματική που βγάζει ακριβώς τις λέξεις της L.' };
  return bad.size < 3 ? null : choice(r, { hand, ask: 'Ποια γραμματική βγάζει ακριβώς τις λέξεις της L;', show: language(L.text), right: [lines(L.rules), L.why], wrong: [...bad] });
};
export const making = (list, more = EVERY) => r => {
  const G0 = r.of(list), same = more.filter(o => o !== G0 && o.letters === G0.letters), L = { ...G0, rules: parse(G0.g, [...G0.letters]) };
  const bad = r.some(same, 5).map(o => { const d = differ(L.rules, parse(o.g, [...o.letters]), 6); return d && d.word !== null && [o.text, d.a ? `Η γραμματική βγάζει τη λέξη ${ε(d.word)}, που δεν ανήκει εδώ.` : `Εδώ ανήκει η λέξη ${ε(d.word)}, που δεν βγαίνει από τη γραμματική.`]; }).filter(Boolean);
  const yes = short(L.rules, 6), no = same.flatMap(o => short(parse(o.g, [...o.letters]), 5)).filter(w => !yes.includes(w)), hand = no.length < 2 ? undefined : sorted(r, { ask: 'Ποιες λέξεις βγαίνουν από αυτή τη γραμματική;', boxes: ['Βγαίνει', 'Δεν βγαίνει'], items: [...r.some(yes, 4).map(w => [ε(w), 0, `βγαίνει έτσι: ${way(L.rules, w)}.`]), ...r.some([...new Set(no)], 4).map(w => [ε(w), 1, 'όποιους κανόνες κι αν διαλέξεις, δεν βγαίνει.'])], right: `Η γραμματική βγάζει ακριβώς τη γλώσσα ${L.text}. ${L.why}` });
  return bad.length < 2 ? null : choice(r, { hand, ask: 'Ποια γλώσσα βγάζει αυτή η γραμματική;', show: grammarShow(L.rules), right: [L.text, L.why], wrong: bad });
};
const way = (g, w) => (derivation(g, w) ?? []).map(s => right(s.form)).join(' ⇒ ');
/* Every short word of a grammar, kept: the dressed grammars are few and come back. */
const SHORT = new Map(), short = (rules, max) => { const k = `${max} ${lines(rules)}`; if (!SHORT.has(k)) SHORT.set(k, words(rules, max)); return SHORT.get(k); };
export const word = (list, max = 6) => r => {
  const L = dress(r, r.of(list)), all = short(L.rules, max), { length } = all; if (length < 3) return null;
  const inside = r.of(all.filter(w => w.length > 1)); if (!inside) return null;
  const turned = new Set(); for (let k = 0; k < 24 && turned.size < 4; k++) { const from = [...r.of(all.slice(-12))], i = r.int(from.length || 1); if (r.yes()) from.splice(i, 1); else if (r.yes()) from[i] = r.of([...L.letters]); else from.splice(i, 0, r.of([...L.letters])); const w = from.join(''); if (!accepts(L.rules, w)) turned.add(w); }
  const not = w => { const same = all.filter(v => v.length === w.length); return `Όποιους κανόνες κι αν διαλέξεις, δεν φτάνεις στην ${ε(w)}. ${w.length > max || same.length > 3 ? L.why : same.length ? `Με τόσα γράμματα ${same.length > 1 ? 'βγαίνουν' : 'βγαίνει'} μόνο ${same.length > 1 ? 'οι' : 'η'} ${same.map(ε).join(', ')}.` : 'Με τόσα γράμματα δεν βγαίνει καμία λέξη.'}`; };
  const how = w => (derivation(L.rules, w) ?? []).map(s => right(s.form)).join(' ⇒ ');
  const wish = yes => build({ ask: `Φτιάξε μια λέξη που ${yes ? '' : 'δεν '}βγαίνει από αυτή τη γραμματική.`, tiles: [...L.letters], min: Math.min(yes ? inside.length : 2, 3), best: yes ? inside : [...turned].sort((a, b) => b.length - a.length)[0], inside: w => w.length < 11 && accepts(L.rules, w) === yes, say: w => accepts(L.rules, w) ? `Η ${ε(w)} βγαίνει: ${how(w)}.` : not(w) });
  if (r.yes(.3) && [...turned].some(w => w.length > 1)) {
    const g = [...turned][0], ins = r.some(all, 4);
    return choice(r, { hand: wish(false), ask: 'Ποια λέξη δεν βγαίνει από αυτή τη γραμματική;', show: grammarShow(L.rules), right: [ε(g), not(g)], wrong: ins.map(w => [ε(w), `Βγαίνει: ${how(w)}.`]) });
  }
  return turned.size < 3 ? null : choice(r, { hand: wish(true), ask: 'Ποια λέξη βγαίνει από αυτή τη γραμματική;', show: grammarShow(L.rules), right: [inside, `${how(inside)}.`], wrong: [...turned].map(w => [ε(w), not(w)]) });
};
/* Both of these walk along one derivation. */
const walk = (r, L, min) => { const all = words(L.rules, 6).filter(w => w.length > 1), w = r.of(all), d = w && derivation(L.rules, w); return d && d.length > min ? { w, d } : null; };
/** He makes the word himself, rule after rule, out of S. */
const derive = (L, w) => ({ kind: 'derive', grammar: L.rules, word: w, ask: `Βγάλε τη λέξη ${ε(w)} από το S. Διάλεγε κάθε φορά τον κανόνα που θα χρησιμοποιήσεις.`, ...steady(`${way(L.rules, w)}. Αυτή λέγεται παραγωγή της ${ε(w)}.`) });
export const stepBy = list => r => {
  const L = dress(r, r.of(list)), x = walk(r, L, 2); if (!x) return null;
  const i = r.int(x.d.length - 1), here = x.d[i], next = x.d[i + 1], used = L.rules.rules[here.rule], v = here.form[here.at], put = side => right([...here.form.slice(0, here.at), ...side, ...here.form.slice(here.at + 1)]);
  const other = L.rules.rules.filter(q => ruleText(q) !== ruleText(used)).map(q => [ruleText(q), q[0] === v ? `Με αυτόν τον κανόνα θα έβγαινε ${put(q[1])}.` : here.form.includes(q[0]) ? `Αυτός ο κανόνας αλλάζει ένα ${q[0]}. Εδώ όμως άλλαξε το ${v}.` : `Δεν υπάρχει ${q[0]} για να αλλάξει.`]);
  return new Set(L.rules.rules.filter(q => q[0] === v && put(q[1]) === right(next.form)).map(ruleText)).size > 1 || other.length < 2 ? null
    : choice(r, { hand: derive(L, x.w), ask: `Σε ένα βήμα της παραγωγής, από το ${right(here.form)} βγήκε ${right(next.form)}. Ποιος κανόνας χρησιμοποιήθηκε στο πρώτο ${v};`, show: grammarShow(L.rules), right: [ruleText(used), `Το ${v} άλλαξε με το δεξί μέλος του κανόνα, δηλαδή με ${right(used[1])}. Όλα τα άλλα έμειναν όπως ήταν.`], wrong: other });
};
export const stepsTo = list => r => {
  const L = dress(r, r.of(list)), x = walk(r, L, 2); if (!x) return null;
  const n = x.d.length - 1, how = x.d.map(s => right(s.form)).join(' ⇒ ');
  return choice(r, { hand: derive(L, x.w), ask: `Πόσα βήματα ⇒ έχει η πιο σύντομη παραγωγή της λέξης ${x.w};`, show: grammarShow(L.rules), order: true, right: [String(n), `${how}.`], wrong: near(n, [n + 1, n - 1], 1).map(k => [String(k), k === n + 1 ? `Τόσες είναι οι γραμμές μαζί με το S της αρχής. Τα βήματα είναι ${n}: ${how}.` : `Τα βήματα είναι ${n}: ${how}.`]) });
};
export const showGrammar = text => grammarShow(parse(text));
