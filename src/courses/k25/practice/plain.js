/* The lanterns of the plain: expressions, nondeterminism, closure, the pumping theorem (pump.js). What is argued and not calculated is in
   plain-says.js. How a region file is made: kit.js. */
import { accepts, differ, minimize, run, words as accepted } from '../../../theory/automata.js';
import { accepts as matches, parse, toNFA } from '../../../theory/regex.js';
import { count, reverse } from '../../../theory/words.js';
import { choice, mixed, near, num, open, ε } from './kit.js';
import * as L from './langs.js';
import { ALL6, finals, making, oneWord, pairs, rule } from './asks.js';
import { classHand, classOf, entry, FREE, REGULAR, signs } from './bank.js';
import { asked, exact, read, same, setOf, sorted } from './doing.js';
import * as S from './plain-says.js';
import * as P from './pump.js';

const { draw, ends, has, hasnt, starts, mod, atmost, atleast, exactly, length, after, before, order, name, seen, tell, spell, letter, other } = L;
const AB = ['a', 'b'], set = list => list.length ? `{${list.map(ε).join(', ')}}` : '∅', regexShow = t => ({ kind: 'regex', regex: t, text: t });
const inStates = l => `${l.length > 1 ? 'στις' : 'στην'} ${l.map(name).join(', ')}`;
const byLength = list => [...new Set(list)].sort((x, y) => x.length - y.length || (x < y ? -1 : 1));

/* ---------- Expressions ---------- */
const examRule = r => { const [id] = r.of(REGULAR), x = rule(r, entry(id), { ask: 'Ποια κανονική έκφραση δίνει ακριβώς τη γλώσσα L;' }); return x && { ...x, show: signs(id) }; };
const easy = r => { const x = letter(r); return r.of([() => ends(spell(r, 1 + r.int(2))), () => starts(spell(r, 1 + r.int(2))), () => has(spell(r, 2)), () => atleast(x, 1), () => exactly(x, 1), () => order(x)])(); };
const middle = r => { const x = letter(r); return r.of([() => atmost(x, 1), () => exactly(x, 2), () => atleast(x, 2), () => mod(x, 2, r.int(2)), () => length(2, r.int(2)), () => after(x), () => before(x), () => hasnt(x + x)])(); };
const REGEXES = ['a*b', 'ab*', '(ab)*', 'a*b*', 'a*(b ∪ ba)', '(a ∪ b)*a', 'a(a ∪ b)*', '(aa)*b', 'b*ab*', '(a ∪ ba)*', 'a*ba*', '(aa ∪ b)*', '(a ∪ b)b*', 'aa* ∪ bb*'];
const HARDER = ['b*(ab*ab*)*', '(b ∪ ab)*', '(a ∪ bb)*b', 'a*(b ∪ ε)a*', '(ab ∪ ba)*', '(aa ∪ bb)*', '(a ∪ b)*ab(a ∪ b)*', '(b ∪ ab)*(a ∪ ε)', 'a*b*a*', '(ab)*a', 'b(ab)* ∪ a'];
/** What each part of a* b … gives, when the expression is a row of parts: ' Τα κομμάτια …', or ''. */
const partsOf = (tree, w) => {
  if (tree[0] !== 'cat' || !w) return '';
  const cut = (i, rest) => { if (i === tree.length) return rest ? null : []; for (let n = rest.length; n >= 0; n--) if (matches(tree[i], rest.slice(0, n))) { const more = cut(i + 1, rest.slice(n)); if (more) return [rest.slice(0, n), ...more]; } return null; }, got = cut(1, w);
  return got ? ` Τα κομμάτια της έκφρασης, με τη σειρά, δίνουν ${got.map(ε).join(', ')}.` : '';
};
const stuckAt = (tree, w) => {
  const m = minimize(toNFA(tree, AB)), at = run(m, w).findIndex(s => !accepted({ ...m, start: s.at[0] }, 1).length);
  return at > 0 ? `Καμία λέξη της έκφρασης δεν αρχίζει με ${w.slice(0, at)}.` : 'Η αρχή της ταιριάζει, αλλά καμία λέξη της έκφρασης δεν τελειώνει ακριβώς εκεί.';
};
const made = (list, max) => r => {
  const t = r.of(list), tree = parse(t);
  return oneWord(r, { inside: w => matches(tree, w), max, min: 0, show: regexShow(t), ask: yes => yes ? 'Ποια λέξη βγαίνει από την κανονική έκφραση;' : 'Ποια λέξη δεν βγαίνει από την κανονική έκφραση;', say: w => matches(tree, w) ? `Η ${ε(w)} βγαίνει.${partsOf(tree, w)}` : `Η ${ε(w)} δεν βγαίνει. ${stuckAt(tree, w)}` });
};
/** An expression that is nearly right. He writes the word that shows what is wrong with it. */
const checkRule = r => {
  const lang = r.of([easy, middle])(r), x = rule(r, lang);
  if (!x) return null;
  const t = r.of(x.answers.filter(q => q !== x.best)), tree = parse(t), read = q => q === 'ε' ? '' : String(q ?? '').trim(), fits = w => /^[ab]{0,60}$/.test(w), shows = w => matches(tree, w) !== lang.has(w), best = ALL6.find(shows);
  if (best === undefined) return null;
  return open({
    wants: 'word', best: ε(best), show: regexShow(t), ask: `Θέλαμε τις λέξεις από a και b που ${lang.all}. Αυτή η έκφραση έχει λάθος. Γράψε μια λέξη που λείπει ή που περισσεύει.`, check: q => fits(read(q)) && shows(read(q)),
    why: q => { const w = read(q); return !fits(w) ? 'Η λέξη πρέπει να έχει μόνο τα γράμματα a και b.' : `Η ${ε(w)} ${tell(lang, w)}, και από την έκφραση ${matches(tree, w) ? 'βγαίνει' : 'δεν βγαίνει'}. ${shows(w) ? 'Αυτή η λέξη δείχνει το λάθος.' : 'Σε αυτή τη λέξη η έκφραση είναι σωστή, άρα δεν δείχνει το λάθος.'}`; }
  });
};
const spotWord = r => {
  const x = checkRule(r), words = ALL6.filter(w => w.length < 5), good = x ? words.filter(x.check) : [], fine = x ? words.filter(w => !x.check(w)) : [];
  if (!good.length || fine.length < 3) return null;
  const g = r.of(good.slice(0, 4));
  return choice(r, { ask: x.ask.replace('Γράψε μια λέξη που λείπει ή που περισσεύει.', 'Ποια λέξη λείπει ή περισσεύει;'), show: x.show, right: [ε(g), x.why(g)], wrong: r.some(fine, 6).map(w => [ε(w), x.why(w)]), hand: x.hand });
};

/* ---------- Tiles, groups, stars ---------- */
const SETS = [['a', 'bb'], ['b', 'ab'], ['ab', 'ba'], ['aa', 'b'], ['a', 'ab'], ['aa', 'aaa'], ['ab', 'b', 'aa'], ['a', 'bab'], ['aba', 'b'], ['ab', 'aab']];
const starOf = s => ['star', ['or', ...s.map(w => ['cat', ...[...w].map(c => ['sym', c])])]], starred = s => toNFA(starOf(s), AB);
const tiles = (s, w) => { if (!w) return []; for (const t of s) if (w.startsWith(t)) { const rest = tiles(s, w.slice(t.length)); if (rest) return [t, ...rest]; } return null; };
const builds = max => r => {
  const s = r.of(SETS);
  return oneWord(r, { inside: w => !!tiles(s, w), max, min: 3, show: { kind: 'words', words: s, text: `L = ${set(s)}` }, ask: yes => yes ? 'Ποια λέξη ανήκει στην L*, δηλαδή χτίζεται αν κολλήσεις λέξεις της L τη μία πίσω από την άλλη;' : 'Ποια λέξη δεν ανήκει στην L*, δηλαδή δεν χτίζεται από λέξεις της L;',
    say: w => { const t = tiles(s, w); return t ? `Η ${w} κόβεται σε ${t.join(', ')}, και όλα είναι λέξεις της L.` : `Όπως κι αν κόψεις την ${w}, κάποιο κομμάτι δεν είναι λέξη της L.`; } });
};
const sameStar = r => {
  const s = r.of(SETS), mine = starred(s), extra = r.of([s[0] + s[1], s[1] + s[0], s[0] + s[0], s[1] + s[1]]);
  const pool = [...r.some(SETS.filter(t => t !== s), 4), s.slice(1), s.map(w => w + w), ...r.some(['a', 'b', 'aab', 'bba', 'ab', 'ba', 'bb', 'aa', 'bab'], 4).map(w => [...s, w])].map(t => [t, differ(starred(t), mine)]).filter(([, d]) => d);
  return choice(r, { hand: sorted(r, { ask: `Έστω L = ${set(s)}. Ποιες γλώσσες έχουν το ίδιο αστέρι με την L;`, boxes: ['Ίδιο αστέρι', 'Άλλο αστέρι'], n: 3, items: [[set(byLength([...s, extra])), 0, `η ${extra} χτίζεται ήδη από λέξεις της L.`], [set(byLength([...s, extra, s[0] + s[0]])), 0, 'οι καινούργιες λέξεις χτίζονται ήδη από λέξεις της L.'], ...pool.slice(0, 3).map(([t, d]) => [set(byLength(t)), 1, `${d.a ? `από αυτήν χτίζεται η ${d.word}, που δεν χτίζεται από την L` : `από την L χτίζεται η ${d.word}, που δεν χτίζεται από αυτήν`}.`])], right: 'Αν μια καινούργια λέξη χτίζεται ήδη από λέξεις της L, το αστέρι μένει ίδιο.' }), ask: `Έστω L = ${set(s)}. Ποια γλώσσα έχει ακριβώς το ίδιο αστέρι με την L;`, right: [set(byLength([...s, extra])), `Η ${extra} χτίζεται ήδη από λέξεις της L, άρα στο αστέρι δεν προσθέτει καμία λέξη.`],
    wrong: pool.map(([t, d]) => [set(byLength(t)), d.a ? `Από αυτήν χτίζεται η ${d.word}, που δεν χτίζεται από την L.` : `Από την L χτίζεται η ${d.word}, που δεν χτίζεται από αυτήν.`]) });
};
/* Runs of the same letter, and how often ab and ba stand where one ends and the next begins. */
const RUNS = [[1, 0, 'aa*bb*'], [0, 1, 'bb*aa*'], [1, 1, 'aa*bb*aa* ∪ bb*aa*bb*'], [2, 1, 'aa*bb*aa*bb*'], [1, 2, 'bb*aa*bb*aa*']], times = n => n === 1 ? 'ακριβώς μία φορά' : `ακριβώς ${num(n, 'f')} φορές`;
const sample = r => { const x = letter(r); return Array.from({ length: 2 + r.int(3) }, (_, i) => (i % 2 ? other(x) : x).repeat(1 + r.int(3))); };
const groups = r => {
  const g = sample(r), w = g.join(''), k = g.length, want = r.of(['ab', 'ba']), n = count(w, want), are = `Οι ομάδες είναι ${g.join(', ')}`;
  return r.yes() ? choice(r, { ask: `Χωρίζουμε τη λέξη ${w} σε ομάδες από ίδια γράμματα που είναι κολλητά. Πόσες ομάδες βγαίνουν;`, order: true, right: [String(k), `${are}.`], wrong: near(k, [w.length], 1).map(i => [String(i), i === w.length ? `Τόσα είναι τα γράμματα. Ίδια γράμματα που είναι κολλητά κάνουν μία ομάδα. ${are}.` : `${are}, δηλαδή ${k}.`]) })
    : choice(r, { ask: `Πόσες φορές υπάρχει το ${want} μέσα στη λέξη ${w};`, order: true, right: [String(n), `Το ${want} υπάρχει μόνο εκεί όπου μια ομάδα ${want[0]} συναντάει μια ομάδα ${want[1]}. ${are}.`], wrong: near(n).map(i => [String(i), `Μετράς μόνο τα σημεία όπου μια ομάδα ${want[0]} συναντάει μια ομάδα ${want[1]}. ${are}, άρα ${n}.`]) });
};
const alternate = r => {
  const x = r.of(['ab', 'ba']), y = reverse(x), n = 2 + r.int(4);
  return choice(r, { ask: `Μια λέξη από a και b έχει μέσα το ${x} ακριβώς ${num(n, 'f')} φορές. Πόσες φορές μπορεί να έχει το ${y};`, right: [`${n - 1}, ${n} ή ${n + 1}`, `Ανάμεσα σε δύο ${x} υπάρχει πάντα ακριβώς ένα ${y}. Άρα τα πλήθη διαφέρουν το πολύ κατά ένα.`], wrong: [
    ['Όσες φορές θέλεις', `Για να ξανάρθει ${y} πρέπει πρώτα να έρθει πάλι ${x}. Άρα τα πλήθη διαφέρουν το πολύ κατά ένα.`], [`Ακριβώς ${n}`, 'Μπορεί να έχει και ένα λιγότερο ή ένα παραπάνω. Εξαρτάται από το πρώτο και το τελευταίο γράμμα της λέξης.'],
    [`${n} ή ${n + 1}`, `Μπορεί να έχει και ${n - 1}: τότε η λέξη αρχίζει με ${x[0]} και τελειώνει με ${x[1]}.`], [`Από 0 ως ${n}`, `Με ${num(n, 'f')} ${x} υπάρχουν σίγουρα ${n - 1} ${y} ανάμεσά τους.`]] });
};
const groupRule = r => {
  const [i, j, t] = r.of(RUNS), counts = (yes, no) => !i ? `${no} το ab, και ${yes} το ba ${times(j)}` : !j ? `${yes} το ab ${times(i)}, και ${no} το ba` : `${yes} το ab ${times(i)} και το ba ${times(j)}`;
  return rule(r, { alphabet: AB, has: w => count(w, 'ab') === i && count(w, 'ba') === j, machine: minimize(toNFA(parse(t), AB)), regex: t, all: counts('έχουν', 'δεν έχουν'), is: counts('έχει', 'δεν έχει'), isnt: 'δεν έχει ακριβώς όσα ab και ba ζητάμε' }, { more: ['a*b*', 'aa*bb*', 'a*b*a*', '(ab)*(ba)*', 'aa*bb*aa*'] });
};
const tileRule = r => {
  const x = letter(r), y = other(x), lang = r.of([after(x), before(x), hasnt(x + x)]);
  return rule(r, lang, { more: [`(${y} ∪ ${x}${y})*`, `(${y} ∪ ${y}${x})*`, `(${x}${y})*`, `(${x} ∪ ${y}${x})*`, `${y}*(${x}${y})*`, `(${y} ∪ ${x}${y})*(${x} ∪ ε)`, `(a ∪ b)*${x}${y}`] });
};
const whatTiles = r => {
  const x = letter(r), y = other(x), [lang, good, why] = r.of([[after(x), [y, x + y], `Κάθε ${x} μπαίνει μαζί με το ${y} που το ακολουθεί, και το ${y} μπαίνει και μόνο του.`], [before(x), [y, y + x], `Κάθε ${x} μπαίνει μαζί με το ${y} που είναι πριν από αυτό, και το ${y} μπαίνει και μόνο του.`], [mod(x, 1), [x, y], ''], [length(2), ['aa', 'ab', 'ba', 'bb'], 'Κάθε λέξη με άρτιο μήκος κόβεται σε δυάδες, και κάθε δυάδα είναι μία από αυτές τις τέσσερις.']].filter(t => t[2]));
  const fault = a => { const l = read(a).split(',').filter(w => w && w !== 'ε'); if (!l.length) return 'Γράψε τουλάχιστον ένα κομμάτι.'; const d = differ(starred(l), lang.machine); return d ? d.a ? `Με αυτά χτίζεται και η ${ε(d.word)}, που ${lang.isnt}.` : `Με αυτά δεν χτίζεται η ${ε(d.word)}, που ${lang.is}.` : null; };
  const bad = [[y, x + y], [y, y + x], [x, y], [x + y], [y + x], [x + y, y + x], [x, y + x], [x, x + y], ['aa', 'bb']].filter(s => s.join() !== good.join()).map(s => [s, differ(starred(s), lang.machine)]).filter(([, d]) => d);
  return choice(r, { hand: { ...setOf(good, why, { ask: `Θέλουμε τις λέξεις που ${lang.all}. Γράψε τα κομμάτια που χρειάζονται για να χτιστούν, όσες φορές θέλουμε το καθένα.`, max: 16 }), check: a => !fault(a), why: a => fault(a) ?? why }, ask: `Θέλουμε τις λέξεις που ${lang.all}. Τις χτίζουμε κολλώντας κομμάτια, όσες φορές θέλουμε το καθένα. Με ποια κομμάτια βγαίνουν ακριβώς αυτές;`, right: [good.join(', '), why], wrong: bad.map(([s, d]) => [s.join(', '), d.a ? `Με αυτά χτίζεται και η ${ε(d.word)}, που ${lang.isnt}.` : `Με αυτά δεν χτίζεται η ${ε(d.word)}, που ${lang.is}.`]) });
};

/* ---------- Languages and what is done to them ---------- */
const complements = r => {
  const x = letter(r), y = other(x), p = r.of(pairs), k = 1 + r.int(2);
  return r.of([[atmost(x, k), atleast(x, k + 1), [atleast(x, k), exactly(x, k + 1), atmost(y, k), exactly(x, k)]], [atleast(x, k + 1), atmost(x, k), [atmost(x, k + 1), exactly(x, k), atleast(y, k + 1)]], [has(p), hasnt(p), [has(reverse(p)), hasnt(reverse(p)), ends(p), starts(reverse(p))]], [hasnt(p), has(p), [hasnt(reverse(p)), has(reverse(p)), ends(p)]],
    [order(x), has(y + x), [order(y), has(x + y), ends(y + x)]], [mod(x, 2), mod(x, 2, 1), [mod(y, 2), mod(y, 2, 1), atleast(x, 1)]], [length(2, 1), length(2), [mod(x, 2), mod(y, 2), length(3)]]]);
};
const rest = r => {
  const [A, C, wrong] = complements(r), bad = wrong.map(o => [o, ALL6.find(w => o.has(w) !== C.has(w))]).filter(([, w]) => w !== undefined);
  return bad.length < 2 ? null : choice(r, { hand: sorted(r, { ask: `Η L έχει τις λέξεις από a και b που ${A.all}. Βάλε κάθε λέξη στη γλώσσα της.`, boxes: ['L', 'Συμπλήρωμα της L'], items: ALL6.filter(w => w.length < 5).map(w => [ε(w), A.has(w) ? 0 : 1, `${tell(A, w)}.`]), right: `Το συμπλήρωμα έχει όσες λέξεις ${C.all}.` }), ask: `Η L έχει τις λέξεις από a και b που ${A.all}. Ποιες λέξεις έχει το συμπλήρωμά της, δηλαδή όσες δεν ανήκουν στην L;`, right: [`Όσες ${C.all}`, 'Κάθε λέξη από a και b ανήκει ή στη μία ή στην άλλη, και ποτέ και στις δύο.'],
    wrong: bad.map(([o, w]) => [`Όσες ${o.all}`, o.has(w) ? `Η ${ε(w)} ${o.is}, αλλά ανήκει και στην L. Στο συμπλήρωμα δεν μπαίνει καμία λέξη της L.` : `Η ${ε(w)} δεν ανήκει στην L, άρα πρέπει να είναι στο συμπλήρωμα. Όμως η ${ε(w)} ${tell(o, w)}.`]) });
};
const outside = r => {
  const id = r.of(FREE.map(x => x[0]).filter(i => i !== 'notAnbn')), lang = entry(id);
  return oneWord(r, { inside: w => !lang.has(w), max: 5, min: 0, show: signs(id), ask: yes => `Ποια λέξη ${yes ? 'ανήκει' : 'δεν ανήκει'} στο συμπλήρωμα της L, δηλαδή στο {a, b}* − L;`, say: w => `Η ${ε(w)} ${lang.has(w) ? 'ανήκει στην L, άρα δεν είναι στο συμπλήρωμα' : 'δεν ανήκει στην L, άρα είναι στο συμπλήρωμα'}.` });
};
const flipped = r => {
  const lang = draw(r, 2), m = lang.machine, x = finals(r, { ...lang, has: w => !lang.has(w), is: lang.isnt, isnt: lang.is, machine: { ...m, finals: m.states.filter(q => !m.finals.includes(q)) } });
  return x && { ...x, hand: { ...x.hand, machine: seen(m).machine, ask: `Το αυτόματο δέχεται τις λέξεις που ${lang.all}. Άλλαξε τους διπλούς κύκλους, για να δέχεται όλες τις άλλες λέξεις.` }, ask: `Αυτό είναι ένα ντετερμινιστικό αυτόματο για την L, που έχει τις λέξεις που ${lang.all}. Κρατάμε τα ίδια βέλη. Ποιες καταστάσεις πρέπει να είναι τελικές για να δέχεται το συμπλήρωμα της L;`, show: seen(m) };
};
const flippedGuess = r => {
  const m = guess(r), no = { ...m, finals: m.states.filter(q => !m.finals.includes(q)) }, both = w => accepts(m, w) && accepts(no, w), words = r.mix(ALL6.filter(w => w && w.length < 5)), good = words.find(both), bad = words.filter(w => !both(w)).slice(0, 5), say = w => { const at = run(m, w).at(-1).at; return at.length ? `Με την ${w} μπορεί να τελειώσει ${inStates(at)}.` : `Με την ${w} κάθε δρόμος κολλάει πριν τελειώσει η λέξη.`; };
  return good && bad.length > 2 ? choice(r, { hand: making({ ask: 'Αυτό το αυτόματο είναι μη ντετερμινιστικό. Αλλάζουμε τις τελικές με τις μη τελικές. Φτιάξε μια λέξη που δέχεται και πριν και μετά την αλλαγή.', inside: both, best: good, max: 8, say: w => `${say(w)}${both(w) ? ' Υπάρχει και τελική και μη τελική ανάμεσά τους.' : ' Θέλουμε ανάμεσά τους και τελική και μη τελική.'}` }), ask: 'Αυτό το αυτόματο είναι μη ντετερμινιστικό. Αλλάζουμε τις τελικές με τις μη τελικές. Ποια λέξη δέχεται και πριν και μετά την αλλαγή;', show: seen(m), right: [good, `${say(good)} Υπάρχει και τελική και μη τελική ανάμεσά τους, άρα τη δέχεται και πριν και μετά.`], wrong: bad.map(w => [w, `${say(w)} ${run(m, w).at(-1).at.length ? `Εκεί δεν υπάρχει ${accepts(m, w) ? 'μη τελική, άρα τη δέχεται μόνο πριν' : 'τελική, άρα τη δέχεται μόνο μετά'}.` : 'Δεν τη δέχεται ούτε πριν ούτε μετά.'}`]) }) : null;
};
const glueAll = (X, Y) => byLength(X.flatMap(x => Y.map(y => x + y)));
const glueSets = r => {
  const pool = ['a', 'b', 'ab', 'ba', 'aa', 'bb', ''], X = r.some(pool, 2), Y = r.some(pool, 2), good = glueAll(X, Y);
  const bad = [[glueAll(Y, X), 'Αυτή είναι η L₂ ◦ L₁. Στην L₁ ◦ L₂ η λέξη της L₁ γράφεται πρώτη.'], [byLength([...X, ...Y]), 'Αυτή είναι η ένωση. Στην παράθεση κάθε λέξη της L₁ κολλάει με μία λέξη της L₂.'], [byLength([X[0] + Y[0], X[1] + Y[1]]), 'Εδώ κόλλησε η πρώτη με την πρώτη και η δεύτερη με τη δεύτερη. Πρέπει να κολλήσουν όλες με όλες.'], [good.slice(0, -1), `Λείπει η ${ε(good.at(-1))}.`]].filter(([l]) => set(l) !== set(good));
  return choice(r, { hand: setOf(good, 'Κάθε λέξη της L₁ κολλάει με κάθε λέξη της L₂. Αν μια λέξη βγει δύο φορές, γράφεται μία.', { ask: `Έστω L₁ = ${set(X)} και L₂ = ${set(Y)}. Γράψε όλες τις λέξεις της L₁ ◦ L₂.` }), ask: `Έστω L₁ = ${set(X)} και L₂ = ${set(Y)}. Ποια είναι η L₁ ◦ L₂;`, right: [set(good), 'Κάθε λέξη της L₁ κολλάει με κάθε λέξη της L₂. Αν μια λέξη βγει δύο φορές, γράφεται μία.'], wrong: bad.map(([l, t]) => [set(l), t]) });
};
const emptySets = r => {
  const l = r.some(['a', 'b', 'ab', 'ba', 'aa', 'bb'], 2), X = set(l), E = set(['', ...l]), none = 'Χρειάζεσαι μία λέξη από κάθε πλευρά, και το ∅ δεν έχει καμία.', same = 'Κάθε λέξη κολλάει με την ε και μένει ίδια.';
  const [q, good, why] = r.of([[`${X} ◦ ∅`, '∅', none], [`∅ ◦ ${X}`, '∅', none], [`${X} ◦ {ε}`, X, same], [`{ε} ◦ ${X}`, X, same], [`${X} ∪ ∅`, X, 'Η ένωση με το ∅ δεν προσθέτει καμία λέξη.'], [`${X} ∪ {ε}`, E, 'Η ένωση προσθέτει μία λέξη ακόμα, την ε.']]);
  const words = good === '∅' ? [] : good.replace(/[{} ]/g, '').split(',').map(w => w === 'ε' ? '' : w);
  return choice(r, { hand: { ...setOf(words, why, { ask: `Γράψε όλες τις λέξεις της ${q}. Αν δεν έχει καμία, άφησέ την κενή.` }), empty: true }, ask: `Ποια γλώσσα είναι η ${q};`, right: [good, why], wrong: ['∅', '{ε}', X, E].filter(x => x !== good).map(x => [x, `${why} Άρα βγαίνει ${good}.`]) });
};
const howManyGlued = r => {
  const X = byLength(r.some(['', 'a', 'aa', 'aaa', 'b', 'ab'], 2 + r.int(2))), Y = byLength(r.some(['', 'a', 'aa', 'b', 'ba', 'ab'], 2 + r.int(2))), n = glueAll(X, Y).length, all = X.length * Y.length;
  return n === all && r.yes(.8) ? null : choice(r, { ask: `Έστω L₁ = ${set(X)} και L₂ = ${set(Y)}. Πόσες διαφορετικές λέξεις έχει η L₁ ◦ L₂;`, order: true, right: [String(n), n < all ? `Τα ζευγάρια είναι ${all}, αλλά μερικά δίνουν την ίδια λέξη. Βγαίνει ${set(glueAll(X, Y))}.` : `Τα ζευγάρια είναι ${all}, και όλα δίνουν διαφορετική λέξη.`],
    wrong: near(n, [all, X.length + Y.length], 1).map(k => [String(k), k === all ? `Τόσα είναι τα ζευγάρια. Μερικά όμως δίνουν την ίδια λέξη: βγαίνει ${set(glueAll(X, Y))}.` : `Κόλλησε κάθε λέξη της L₁ με κάθε λέξη της L₂ και σβήσε όσες βγαίνουν δύο φορές: βγαίνει ${set(glueAll(X, Y))}.`]) });
};
/* And, or, not, as operations. A word has one of four places: in both, only in A, only in B, in none. */
const FORMS = [['A ∩ B', (a, b) => a && b], ['A ∪ B', (a, b) => a || b], ['A ∩ B̅', (a, b) => a && !b], ['A̅ ∩ B', (a, b) => !a && b], ['A̅ ∩ B̅', (a, b) => !a && !b], ['A̅ ∪ B̅', (a, b) => !a || !b], ['(A ∩ B̅) ∪ (A̅ ∩ B)', (a, b) => a !== b], ['A̅ ∪ B', (a, b) => !a || b]];
const WISH = [['ανήκουν στην A αλλά όχι στη B', 2], ['δεν ανήκουν ούτε στην A ούτε στη B', 4], ['ανήκουν σε τουλάχιστον μία από τις δύο', 1], ['ανήκουν και στις δύο', 0], ['ανήκουν σε ακριβώς μία από τις δύο', 6], ['λείπουν από τουλάχιστον μία από τις δύο', 5], ['ανήκουν στη B αλλά όχι στην A', 3]];
const FOUR = [[true, true, 'ανήκει και στις δύο'], [true, false, 'ανήκει μόνο στην A'], [false, true, 'ανήκει μόνο στη B'], [false, false, 'δεν ανήκει σε καμία']];
const formula = (r, ask, k) => {
  const f = FORMS[k][1];
  return choice(r, { ask, right: [FORMS[k][0], `Μια λέξη μπαίνει εδώ ακριβώς όταν ${FOUR.filter(([a, b]) => f(a, b)).map(x => x[2]).join(', ή όταν ')}.`], wrong: FORMS.filter((_, i) => i !== k).map(([t, g]) => { const [a, b, say] = FOUR.find(([a, b]) => f(a, b) !== g(a, b)); return [t, `Μια λέξη που ${say} ${g(a, b) ? 'μπαίνει εδώ, ενώ δεν πρέπει' : 'δεν μπαίνει εδώ, ενώ πρέπει'}.`]; }) });
};
const operations = r => { const [w, k] = r.of(WISH); return formula(r, `Οι A και B είναι γλώσσες, και A̅ είναι το συμπλήρωμα της A. Ποια πράξη δίνει τις λέξεις που ${w};`, k); };
const operationsOf = r => {
  const x = letter(r), y = other(x), A = r.of([atleast(x, 2), ends(x), mod(x, 2), starts(y)]), B = r.of([has(y + y), length(2), atleast(y, 1), has(x + y)]), not = B.isnt.replace(/^δεν έχει/, 'δεν έχουν').replace(/^έχει/, 'έχουν');
  const [k, t] = r.of([[0, `${A.all}, και επίσης ${B.all}`], [1, `${A.all}, ή ${B.all}, ή και τα δύο`], [2, `${A.all}, και ${not}`]]);
  return formula(r, `A είναι οι λέξεις που ${A.all}. B είναι οι λέξεις που ${B.all}. Με ποια πράξη παίρνεις τις λέξεις που ${t};`, k);
};
/* ---------- Definitions he sees for the first time: [what L′ is, what comes out of one word] ---------- */
const DEFS = [
  ['Η L′ έχει ό,τι μένει αν σβήσεις το πρώτο γράμμα από κάθε λέξη της L', w => w.slice(1)], ['Η L′ έχει τις λέξεις της L με ένα a κολλημένο στο τέλος', w => w + 'a'], ['Η L′ έχει τις λέξεις ww, για κάθε w της L', w => w + w], ['Η L′ έχει ό,τι μένει αν σβήσεις όλα τα b από κάθε λέξη της L', w => w.replace(/b/g, '')],
  ['Η L′ έχει τις λέξεις της L με κάθε γράμμα γραμμένο δύο φορές', w => w.replace(/./g, '$&$&')], ['Η L′ έχει τις λέξεις wwᴿ, για κάθε w της L', w => w + reverse(w)], ['Η L′ έχει τις λέξεις της L με το πρώτο γράμμα μεταφερμένο στο τέλος', w => w.slice(1) + w[0]], ['Η L′ έχει τις λέξεις της L με ένα b μετά από κάθε γράμμα', w => w.replace(/./g, '$&b')]
];
const newWord = n => r => {
  const l = r.some(ALL6.filter(w => w.length > 1 && w.length < 5), n), [say, one] = r.of(DEFS), good = byLength(l.map(one)), bad = [...DEFS.map(d => byLength(l.map(d[1]))), byLength(l), byLength(l.map(reverse))].filter(x => set(x) !== set(good));
  return choice(r, { hand: setOf(l.map(one), 'Κάνεις το ίδιο σε κάθε λέξη της L.', { ask: `Έστω L = ${set(l)}. ${say}. Γράψε όλες τις λέξεις της L′.` }), ask: `Έστω L = ${set(l)}. ${say}. Ποια είναι η L′;`, right: [set(good), `Κάνεις το ίδιο σε κάθε λέξη. Για παράδειγμα, από την ${l[0]} βγαίνει η ${ε(one(l[0]))}.`],
    wrong: bad.map(x => { const w = l.find(v => !x.includes(one(v))); return [set(x), w ? `Από την ${w} πρέπει να βγει η ${ε(one(w))}, και εδώ δεν υπάρχει.` : `Εδώ υπάρχει η ${ε(x.find(v => !good.includes(v)))}, που δεν βγαίνει από καμία λέξη της L.`]; }) });
};

/* ---------- Nondeterministic machines ---------- */
function guess(r) {
  const q = i => `q${i}`, moves = [];
  for (let i = 0; i < 3; i++) for (const l of AB) for (const j of r.some([0, 1, 2], r.of([0, 1, 1, 2]))) moves.push([q(i), l, q(j)]);
  if (r.yes(.35)) { const i = r.int(3); moves.push([q(i), '', q((i + 1 + r.int(2)) % 3)]); }
  return { alphabet: AB, states: [0, 1, 2].map(q), start: 'q0', finals: [q(1 + r.int(2))], moves };
}
const reach = (m, w) => run(m, w).at(-1).at, silent = m => m.moves.some(x => x[1] === '');
const nfaWord = max => r => {
  const m = guess(r);
  if (ALL6.filter(w => w.length <= max && accepts(m, w)).length < 3) return null;
  return oneWord(r, { inside: w => accepts(m, w), max, show: seen(m), ask: yes => `Ποια λέξη ${yes ? 'δέχεται' : 'δεν δέχεται'} αυτό το μη ντετερμινιστικό αυτόματο;`,
    say: w => { const at = reach(m, w); return !at.length ? `Με την ${w} κάθε δρόμος κολλάει πριν τελειώσει η λέξη, άρα ΟΧΙ.` : `Με την ${w} μπορεί να τελειώσει ${inStates(at)}. ${accepts(m, w) ? at.length > 1 ? 'Ανάμεσά τους υπάρχει τελική, και φτάνει ένας δρόμος, άρα ΝΑΙ.' : 'Είναι τελική, άρα ΝΑΙ.' : at.length > 1 ? 'Καμία δεν είναι τελική, άρα ΟΧΙ.' : 'Δεν είναι τελική, άρα ΟΧΙ.'}`; } });
};
const groupOf = l => l.length ? `{${l.map(name).join(', ')}}` : '∅', SUBSETS = [0, 1, 2, 3, 4, 5, 6, 7].map(k => ['q0', 'q1', 'q2'].filter((_, i) => k >> i & 1));
const subsets = free => r => {
  const m = guess(r); if (silent(m) !== free) return null;
  const words = r.mix(ALL6.filter(w => w.length < 4)), w = words.find(x => reach(m, x).length > 1), l = letter(r); if (w === undefined) return null;
  const from = reach(m, w), good = reach(m, w + l), one = q => m.moves.filter(x => x[0] === q && x[1] === l).map(x => x[2]).sort();
  const how = `Με ${l}: ${from.map(q => `από την ${name(q)} ${one(q).length ? `πας ${inStates(one(q))}` : 'δεν πας πουθενά'}`).join(', ')}.${free ? ' Μετά παίρνεις και όσες φτάνεις με ε.' : ''}`;
  const all = () => `${how} Όλες μαζί: ${groupOf(good)}.`;
  return choice(r, { hand: { kind: 'circles', machine: seen(m).machine, start: from, best: good, check: s => same(s ?? [], good), why: s => { const miss = good.find(q => !s.includes(q)), more = s.find(q => !good.includes(q)); return same(s, good) ? all() : `${miss ? `Λείπει η ${name(miss)}.` : `Η ${name(more)} περισσεύει.`} ${how}`; }, ask: `Μπορεί να βρίσκεσαι ${inStates(from)}. Διαβάζεις ${l}. Σημάδεψε όλες τις καταστάσεις όπου μπορεί να φτάσεις.` },
    ask: `Κάνουμε το αυτόματο ντετερμινιστικό. Κάθε νέα κατάσταση είναι ένα σύνολο από παλιές. Από την ${groupOf(from)}, πού πάει το βέλος ${l};`, show: seen(m), right: [groupOf(good), `${how} Όλες μαζί: ${groupOf(good)}.`], wrong: SUBSETS.filter(s => groupOf(s) !== groupOf(good)).map(s => { const miss = good.find(q => !s.includes(q)); return [groupOf(s), `${miss ? `Λείπει η ${name(miss)}.` : `Η ${name(s.find(q => !good.includes(q)))} περισσεύει.`} ${how}`]; }) });
};
const subsetFinal = r => {
  const m = guess(r), old = m.finals[0], ends = s => s.includes(old), yes = r.yes(), one = r.of(SUBSETS.filter(s => ends(s) === yes)), say = s => !s.length ? 'Το ∅ δεν έχει μέσα καμία κατάσταση, άρα δεν είναι τελική. Είναι η παγίδα.' : ends(s) ? `Έχει μέσα την ${name(old)}, που ήταν τελική. Άρα είναι τελική.` : `Δεν έχει μέσα την ${name(old)}, τη μόνη παλιά τελική. Άρα δεν είναι τελική.`;
  return choice(r, { hand: sorted(r, { ask: 'Κάνουμε αυτό το αυτόματο ντετερμινιστικό. Κάθε νέα κατάσταση είναι ένα σύνολο από παλιές. Ποιες νέες είναι τελικές;', boxes: ['Τελική', 'Όχι τελική'], items: SUBSETS.map(s => [groupOf(s), ends(s) ? 0 : 1, say(s)]), right: `Τελικές είναι όσες έχουν μέσα την ${name(old)}, την παλιά τελική.` }), ask: `Κάνουμε αυτό το αυτόματο ντετερμινιστικό. Κάθε νέα κατάσταση είναι ένα σύνολο από παλιές. Ποια από αυτές ${yes ? 'είναι' : 'δεν είναι'} τελική;`, show: seen(m), right: [groupOf(one), say(one)], wrong: SUBSETS.filter(s => ends(s) !== yes).map(s => [groupOf(s), say(s)]) });
};
const labelled = r => {
  const t = r.of(['ab', 'ba', 'aba', 'bab', 'aab', 'bba']), m = { alphabet: AB, states: ['q0', 'q1'], start: 'q0', finals: ['q1'], moves: [['q0', letter(r), 'q0'], ['q0', t, 'q1'], ['q1', letter(r), 'q1']] };
  return oneWord(r, { inside: w => accepts(m, w), max: 6, min: t.length, show: seen(m), ask: yes => `Το βέλος ${t} διαβάζει όλα του τα γράμματα μαζί, με τη σειρά. Ποια λέξη ${yes ? 'δέχεται' : 'δεν δέχεται'} το αυτόματο;`,
    say: w => accepts(m, w) ? `Η ${w} έχει το ${t} στη θέση που πρέπει, και τα υπόλοιπα γράμματα τα διαβάζουν τα βέλη που γυρίζουν στην ίδια κατάσταση.` : `Για την ${w} δεν υπάρχει δρόμος που να διαβάζει όλα τα γράμματα και να περνάει από το βέλος ${t} στην q_1.` });
};
const splitLabel = r => {
  const k = 2 + r.int(4), t = spell(r, k);
  return choice(r, { ask: `Ένα βέλος διαβάζει ολόκληρη τη λέξη ${t}. Το σπάμε σε βέλη που διαβάζουν ένα γράμμα το καθένα. Πόσες καινούργιες καταστάσεις μπαίνουν στη μέση;`, order: true, right: [String(k - 1), `Τα βέλη γίνονται ${k}, και ανάμεσά τους ${k === 2 ? 'χωράει 1 κατάσταση' : `χωράνε ${k - 1} καταστάσεις`}. Δεν είναι τελικές.`],
    wrong: near(k - 1, [k]).map(i => [String(i), i === k ? `Τόσα είναι τα βέλη. Οι καταστάσεις ανάμεσά τους είναι μία λιγότερη: ${k - 1}.` : `Τα γράμματα είναι ${k}, άρα τα βέλη είναι ${k} και οι καταστάσεις ανάμεσά τους ${k - 1}.`]) });
};
/** Both machines on one sheet, the first on the left. s: a new state before them. */
const bench = (m, k, s) => {
  const [A, B] = [seen(m).machine, seen(k).machine], far = 7 + Math.max(...A.states.map(q => q.x)) - Math.min(...B.states.map(q => q.x)), nice = q => q.replace(/^([qp])/, '$1_');
  const states = [...A.states, ...B.states.map(q => ({ ...q, x: q.x + far }))].map(q => ({ ...q, name: nice(q.id) })); if (s) states.unshift({ id: 's', name: 's', x: Math.min(...states.map(q => q.x)) + far / 2, y: Math.min(...states.map(q => q.y)) - 7, loop: 0 });
  return { id: 'bench', alphabet: ['a', 'b', 'ε'], states, moves: [...A.moves, ...B.moves] };
};
/* Two machines become one. Every set of ε arrows is tried out by the theory. The states of the second are called p. */
const joined = how => r => {
  const m = r.of([exactly(letter(r), 1), ends(spell(r, 1)), atmost(letter(r), 1), order(letter(r)), length(2)]).machine, k0 = r.of([ends(spell(r, 1)), exactly(letter(r), 1), has(r.of(pairs)), length(2, 1)]).machine, p = q => q.replace('q', 'p');
  const k = { ...k0, states: k0.states.map(p), start: p(k0.start), finals: k0.finals.map(p), moves: k0.moves.map(([x, l, y]) => [p(x), l, p(y)]) }, nice = q => q.replace(/^([qp])/, '$1_'), say = l => l.map(([x, y]) => `${nice(x)} → ${nice(y)}`).join(' · ');
  const make = (list, start, end) => ({ alphabet: AB, states: ['s', ...m.states, ...k.states], start, finals: end, moves: [...m.moves, ...k.moves, ...list.map(([x, y]) => [x, '', y])] }), into = l => l.map(x => [x, k.start]);
  const [ask, start, end, good, others, because] = how === 'cat'
    ? ['Θέλουμε ένα αυτόματο για την L₁ ◦ L₂. Αρχική είναι η q_0, και τελικές μένουν μόνο οι τελικές του δεύτερου. Ποια βέλη με ε προσθέτουμε;', m.start, k.finals, into(m.finals), [into([m.start]), m.finals.flatMap(x => k.finals.map(y => [x, y])), into(m.states), into(m.states.filter(x => !m.finals.includes(x))), k.finals.map(y => [y, m.start])], 'Μόλις τελειώσει μια λέξη της L₁, σε τελική του πρώτου, αρχίζει να διαβάζει τη λέξη της L₂ από την αρχική του δεύτερου.']
    : ['Θέλουμε ένα αυτόματο για την L₁ ∪ L₂. Βάζουμε νέα αρχική s, και τελικές μένουν όσες ήταν τελικές στα δύο αυτόματα. Ποια βέλη με ε προσθέτουμε;', 's', [...m.finals, ...k.finals], [['s', m.start], ['s', k.start]], [[['s', m.start]], [['s', k.start]], [['s', m.start], ...into(m.finals)], [...m.finals, ...k.finals].map(x => ['s', x]), [['s', k.start], ...k.finals.map(y => [y, m.start])]], 'Από την s μαντεύει ποιο από τα δύο αυτόματα θα διαβάσει τη λέξη, και ξεκινάει από την αρχική του.'];
  const right = make(good, start, end), bad = others.map(o => [o, differ(make(o, start, end), right)]).filter(([o, d]) => o.length && d), view = x => { const s = seen(x).machine; return { ...s, states: s.states.map(q => ({ ...q, name: nice(q.id) })) }; }, lines = x => L.table(x).replace(/(^|\s)([qp])(\d)/g, '$1$2_$3');
  const wide = bench(m, k, how === 'or'), tried = list => differ(make(list, start, end), right), told = how === 'cat' ? 'Θέλουμε ένα αυτόματο για την L₁ ◦ L₂: πρώτα μια λέξη του πρώτου, μετά μια του δεύτερου. Βάλε τα βέλη ε που λείπουν.' : 'Θέλουμε ένα αυτόματο για την L₁ ∪ L₂. Από τη νέα αρχική s, βάλε τα βέλη ε που λείπουν.';
  const hand = { kind: 'link', machine: { ...wide, start, finals: end }, best: good, ask: told, check: l => !!l?.length && !tried(l), why: l => { if (!l?.length) return 'Δεν έβαλες ακόμα κανένα βέλος.'; const d = tried(l); return d ? `Με αυτά τα βέλη η λέξη ${ε(d.word)} παίρνει ${d.a ? 'ΝΑΙ' : 'ΟΧΙ'}, ενώ ${d.b ? 'ανήκει' : 'δεν ανήκει'} στην ${how === 'cat' ? 'L₁ ◦ L₂' : 'L₁ ∪ L₂'}.` : because; } };
  return bad.length < 2 ? null : choice(r, { hand, ask, show: { kind: 'machines', machines: [{ ...view(m), id: 'one' }, { ...view(k), id: 'other' }], text: `Αυτόματο της L₁\n${lines(m)}\nΑυτόματο της L₂\n${lines(k)}` }, right: [say(good), because], wrong: bad.map(([o, d]) => [say(o), `Με αυτά τα βέλη η λέξη ${ε(d.word)} παίρνει ${d.a ? 'ΝΑΙ' : 'ΟΧΙ'}, ενώ ${d.b ? 'ανήκει' : 'δεν ανήκει'} στην ${how === 'cat' ? 'L₁ ◦ L₂' : 'L₁ ∪ L₂'}.`]) });
};
const turnArrows = r => {
  const m = draw(r, 2).machine, [p, l, q] = r.of(m.moves.filter(x => x[0] !== x[2])), f = m.finals.map(name).join(', '), s = name(m.start), v = (x, y, c) => `Από την ${name(x)} στην ${name(y)}, με ${c}`;
  if (r.yes()) return choice(r, { ask: `Φτιάχνουμε αυτόματο για την Lᴿ από το αυτόματο της L. Στο παλιό υπάρχει βέλος από την ${name(p)} στην ${name(q)}, με ${l}. Πώς γίνεται στο καινούργιο;`, show: seen(m), right: [v(q, p, l), 'Το βέλος γυρίζει ανάποδα και κρατάει το γράμμα του. Έτσι κάθε δρόμος διαβάζεται από το τέλος προς την αρχή.'], wrong: [[v(p, q, l), 'Αν μείνει όπως ήταν, διαβάζει πάλι τις λέξεις της L.'], [v(q, p, other(l)), 'Το γράμμα δεν αλλάζει. Αλλάζει μόνο η φορά του βέλους.'], [v(p, q, other(l)), 'Αλλάζει η φορά, όχι το γράμμα.'], [v(q, p, 'ε'), 'Το βέλος πρέπει να διαβάζει ακόμα το γράμμα του.']] });
  return m.finals.join() === m.start ? null : choice(r, { ask: 'Φτιάχνουμε αυτόματο για την Lᴿ, και έχουμε ήδη γυρίσει όλα τα βέλη. Ποια είναι η αρχική και ποιες οι τελικές;', show: seen(m), right: [`Νέα αρχική με ε προς ${f}. Τελική η ${s}.`, 'Οι λέξεις διαβάζονται ανάποδα: ξεκινάς από εκεί που τελείωναν, και τελειώνεις εκεί που ξεκινούσαν.'],
    wrong: [[`Αρχική η ${s}. Τελικές ${f}, όπως πριν.`, 'Με γυρισμένα βέλη ο δρόμος ξεκινάει από το τέλος. Πρέπει να αλλάξουν ρόλο η αρχική και οι τελικές.'], [`Νέα αρχική με ε προς ${s}. Τελικές ${f}.`, 'Έτσι ξεκινάς πάλι από την παλιά αρχή, ενώ τα βέλη πάνε ανάποδα.'], [`Νέα αρχική με ε προς ${f}. Τελικές ${f}.`, `Τελική πρέπει να είναι η ${s}, εκεί όπου άρχιζαν οι λέξεις της L.`]] });
};
const relabelled = r => {
  const x = letter(r), y = other(x), [say, good, bad] = r.of([
    [`σβήνεις κάθε ${x}`, `Το βέλος ${x} γίνεται ε`, [[`Το βέλος ${x} φεύγει`, 'Τότε χάνονται ολόκληροι δρόμοι. Το γράμμα σβήνεται, αλλά η κατάσταση πρέπει να αλλάζει όπως πριν.'], [`Το βέλος ${y} γίνεται ε`, `Σβήνονται τα ${x}, όχι τα ${y}.`], [`Το βέλος ${x} γίνεται ${y}`, `Τότε στη θέση κάθε ${x} μπαίνει ένα ${y}. Εδώ δεν μένει τίποτα.`]]],
    [`βάζεις ένα ${y} αμέσως μετά από κάθε γράμμα`, `Το βέλος ${x} γίνεται ${x}${y}, το βέλος ${y} γίνεται ${y}${y}`, [[`Το βέλος ${x} γίνεται ${x}${y}, το βέλος ${y} μένει ${y}`, `Το ${y} μπαίνει μετά από κάθε γράμμα, άρα και μετά από κάθε ${y}.`], [`Το βέλος ${x} γίνεται ${y}${x}, το βέλος ${y} γίνεται ${y}${y}`, `Το καινούργιο ${y} μπαίνει μετά το γράμμα, όχι πριν.`], [`Κάθε κατάσταση παίρνει βέλος ${y} προς τον εαυτό της`, `Έτσι μπαίνουν όσα ${y} θέλεις, και κανένα. Εδώ μπαίνει ακριβώς ένα.`]]],
    [`αλλάζεις κάθε ${x} σε ${y}`, `Το βέλος ${x} γίνεται ${y}, το βέλος ${y} μένει ${y}`, [[`Το βέλος ${x} γίνεται ${y}, το βέλος ${y} γίνεται ${x}`, `Αλλάζουν μόνο τα ${x}. Τα ${y} μένουν όπως ήταν.`], [`Το βέλος ${x} φεύγει, το βέλος ${y} μένει ${y}`, `Οι δρόμοι με ${x} πρέπει να μείνουν, απλώς να διαβάζουν ${y}.`], [`Το βέλος ${x} γίνεται ε, το βέλος ${y} μένει ${y}`, `Έτσι τα ${x} σβήνονται. Εδώ γίνονται ${y}.`]]],
    [`γράφεις κάθε ${x} δύο φορές`, `Το βέλος ${x} γίνεται ${x}${x}, το βέλος ${y} μένει ${y}`, [[`Κάθε κατάσταση παίρνει βέλος ${x} προς τον εαυτό της`, `Έτσι μπαίνουν όσα ${x} θέλεις. Εδώ κάθε ${x} γίνεται ακριβώς δύο.`], [`Το βέλος ${x} γίνεται ${x}${x}, το βέλος ${y} γίνεται ${y}${y}`, `Δύο φορές γράφονται μόνο τα ${x}.`], [`Το βέλος ${x} γίνεται ${x}${y}, το βέλος ${y} μένει ${y}`, `Μετά το ${x} πρέπει να έρθει άλλο ένα ${x}, όχι ${y}.`]]]
  ]);
  return choice(r, { ask: `Έχεις το αυτόματο της L. Θέλεις αυτόματο για ό,τι βγαίνει όταν σε κάθε λέξη της L ${say}. Πώς αλλάζουν τα βέλη;`, right: [good, 'Οι καταστάσεις μένουν ίδιες, και κάθε βέλος διαβάζει τώρα ό,τι μπήκε στη θέση του γράμματός του.'], wrong: bad });
};

/* ---------- Memory ---------- */
const memory = r => {
  const ask = 'Ένα αυτόματο διαβάζει τη λέξη από αριστερά, και έχει λίγες καταστάσεις για να θυμάται. Φτάνουν για την L;', grows = 'Όχι: οι λέξεις μεγαλώνουν χωρίς όριο';
  if (r.yes()) { const [id, need, because] = r.of(REGULAR); return choice(r, { hand: classHand(entry(id), null, because), ask, show: signs(id), right: ['Ναι: φτάνουν λίγες καταστάσεις', because], wrong: [[`Όχι: πρέπει να ξέρει ${need}`, `Δεν χρειάζεται. ${because}`], [grows, `Η λέξη μεγαλώνει, αλλά το αυτόματο δεν χρειάζεται να τη θυμάται ολόκληρη. ${because}`]] }); }
  const [id, need] = r.of(FREE);
  return choice(r, { hand: classHand(entry(id), need), ask, show: signs(id), right: [`Όχι: πρέπει να ξέρει ${need}`, 'Αυτό μεγαλώνει χωρίς όριο, και οι καταστάσεις είναι συγκεκριμένες σε πλήθος.'], wrong: [['Ναι: φτάνουν λίγες καταστάσεις', `Πρέπει να ξέρει ${need}, και αυτό δεν χωράει σε λίγες καταστάσεις.`], [grows, 'Και στην a* μεγαλώνουν χωρίς όριο, και φτάνει μία κατάσταση. Μετράει τι πρέπει να θυμάται.']] });
};
const TRICKY = ['wrapped', 'sameAtBothEnds', 'sameAbBa', 'evenTotal', 'evenProduct', 'oddPlusOdd', 'abOnce', 'differentAbBa', 'anbn', 'endsAsItBegins', 'oneMoreB', 'sameAroundB', 'doubleEitherWay'];
const trickyWord = r => {
  const id = r.of(['sameAbBa', 'evenTotal', 'evenProduct', 'abOnce', 'differentAbBa', 'endsAsItBegins', 'oneMoreB', 'doubleEitherWay']), lang = entry(id);
  return oneWord(r, { inside: lang.has, max: 5, min: 0, show: signs(id), ask: yes => `Ποια λέξη ${yes ? 'ανήκει' : 'δεν ανήκει'} στην L;`, say: w => lang.has(w) ? `Η ${ε(w)} ανήκει στην L: υπάρχει τουλάχιστον ένας τρόπος να ταιριάξει με τον ορισμό.` : `Η ${ε(w)} δεν ανήκει στην L: με κανέναν τρόπο δεν ταιριάζει με τον ορισμό.` });
};

/* Most points first, as in docs/adventure.md. */
export default {
  'exam-regular-answer': [classOf(['bAfterA', 'bBeforeA', 'atMostTwoA', 'evenTotal', 'anbn', 'equalAb', 'aNotAsManyB']), classOf(), mixed(examRule, classOf(TRICKY))],
  'new-definition': [newWord(2), newWord(3), mixed(S.property, newWord(4))],
  'letter-groups': [groups, alternate, groupRule],
  'regex-write': [r => rule(r, easy(r)), r => rule(r, middle(r)), examRule],
  'language-complement': [rest, outside, mixed(outside, rest)],
  'looks-like-counting': [trickyWord, classOf(TRICKY)],
  'dfa-complement': [flipped, S.complementClaims, flippedGuess],
  'regex-tiles': [whatTiles, tileRule, made(['(b ∪ ab)*', '(a ∪ ba)*', '(b ∪ aa)*', '(ab ∪ ba)*', '(b ∪ ab)*(a ∪ ε)', '(aa ∪ bab)*'], 6)],
  'exam-regular-property': [S.property, mixed(S.property, S.closed), mixed(S.property, S.notAlways)],
  'concat-languages': [glueSets, emptySets, howManyGlued],
  'closure-way-back': [S.back],
  'automaton-join': [joined('or'), joined('cat'), S.joinClaims],
  'language-as-operations': [operations, operationsOf, S.contained],
  'regular-closure': [S.closed],
  'pumping-choose-i': [P.pumpWord, P.pumpOut],
  'unknown-automaton': [S.five],
  'exam-not-always-regular': [S.notAlways, mixed(S.notAlways, S.back)],
  'nonregular-by-closure': [P.slice, S.cutProof],
  'pumping-write-proof': [S.proofs],
  'pumping-choose-word': [P.wordFor],
  'one-letter-lengths': [P.unaryRule, P.lengths],
  'rewire-arrows': [turnArrows],
  'change-arrows': [relabelled],
  'hide-in-lengths': [S.sums],
  'finite-memory-enough': [memory],
  star: [builds(4), builds(6), S.starClaims],
  'star-compare': [sameStar],
  'regex-check': [spotWord, checkRule],
  'regular-one-witness': [S.witness],
  'subset-construction': [subsets(false), subsetFinal, subsets(true)],
  'two-copies': [S.copies],
  'loop-gives-xyz': [P.cycle, P.surely],
  'exponent-pattern': [P.fill, P.inPattern(5), P.inPattern(6)],
  'regex-match': [made(REGEXES, 4), made(HARDER, 5)],
  'word-induction': [S.induction],
  'nfa-accepts': [nfaWord(3), nfaWord(5)],
  'pumping-game': [S.whoPlays, P.legal, P.survives],
  'fall-in-gap': [P.gap, S.gapProof],
  'word-arrow': [splitLabel, labelled, S.labelClaims]
};
