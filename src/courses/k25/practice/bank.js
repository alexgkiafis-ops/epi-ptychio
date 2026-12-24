/* Languages of the exams and the slides, by their id in src/theory/languages.js, with what has to be remembered and why. The class, the words
   and the expressions come from there. test/practice.test.js holds every line against it.

     REGULAR  [id, what it seems to need, why it does not]
     FREE     [id, what grows without end, an expression that looks right and is not]          context-free, not regular
     HARD     [id, why one stack is not enough]                                                not even context-free
     entry(id)    { id, text, has, alphabet, kind, … } and for regular ones what langs.js gives: machine, regex, is, isnt
     signs(id)    show: the language in signs
     fails(regex, L)   { word, extra } the first word on which an expression and L do not agree, null when there is none among the first 3000
     classHand(L, need, because)   hand (doing.js) for that question: the expression, or «Δεν είναι κανονική»
     classOf(ids)      maker: «Είναι η L κανονική;» with the reason, on one of these ids, on any of them if not told */
import { minimize } from '../../../theory/automata.js';
import { LANGUAGES } from '../../../theory/languages.js';
import { parse, print, toNFA } from '../../../theory/regex.js';
import { nth } from '../../../theory/words.js';
import { choice, ε } from './kit.js';
import { change, written } from './asks.js';
import { NONE } from './doing.js';

export const REGULAR = [
  ['bAfterA', 'πόσα a διάβασε', 'Αρκεί να θυμάται αν το τελευταίο a περιμένει ακόμα το b του.'],
  ['bBeforeA', 'πόσα b διάβασε', 'Αρκεί να θυμάται αν το τελευταίο γράμμα ήταν b.'],
  ['sameAbBa', 'πόσα ab και πόσα ba διάβασε', 'Τα ab και τα ba έρχονται εναλλάξ. Είναι ίσα ακριβώς όταν η λέξη αρχίζει και τελειώνει με το ίδιο γράμμα, ή είναι η ε.'],
  ['wrapped', 'πόσα a είχε στην αρχή', 'Για n = 0 το w μπορεί να είναι όποια λέξη θέλεις, άρα η γλώσσα έχει όλες τις λέξεις.'],
  ['sameAtBothEnds', 'ολόκληρη τη w της αρχής', 'Για w = ε το u μπορεί να είναι όποια λέξη θέλεις, άρα η γλώσσα έχει όλες τις λέξεις.'],
  ['evenTotal', 'πόσα a διάβασε', 'Αρκεί να θυμάται αν τα γράμματα ως εδώ είναι άρτια ή περιττά, και αν άρχισαν τα b.'],
  ['evenProduct', 'πόσα a διάβασε', 'Αρκεί να θυμάται αν τα a είναι άρτια και αν τα b είναι άρτια.'],
  ['abOnce', 'πόσα ab διάβασε', 'Αρκεί να θυμάται αν τα ab είναι κανένα, ένα ή περισσότερα, και το τελευταίο γράμμα.'],
  ['noDoubles', 'όλα τα γράμματα που διάβασε', 'Αρκεί να θυμάται το τελευταίο γράμμα.'],
  ['atLeastTwo', 'πόσα a και πόσα b διάβασε', 'Μετά τα δύο γράμματα δεν χρειάζεται να μετράει άλλο.'],
  ['oddPlusOdd', 'πόσα a διάβασε', 'Το άθροισμα δύο περιττών είναι άρτιο. Αρκεί να θυμάται αν τα a είναι άρτια, και αν είναι τουλάχιστον δύο.'],
  ['twoBAfterA', 'πόσα b διάβασε', 'Μετά από κάθε a μετράει μόνο ως το δύο.'],
  ['thirdFromEndA', 'ολόκληρη τη λέξη', 'Αρκεί να θυμάται τα τρία τελευταία γράμματα.'],
  ['evenAOddB', 'πόσα a διάβασε', 'Τα a και τα b δεν συγκρίνονται μεταξύ τους. Αρκεί το υπόλοιπο με το 2.'],
  ['oddAbs', 'πόσα ab διάβασε', 'Αρκεί να θυμάται αν τα ab είναι άρτια ή περιττά.'],
  ['noAbb', 'πόσα a διάβασε', 'Αρκεί να θυμάται αν η λέξη ως εδώ τελειώνει σε a ή σε ab.'],
  ['atMostTwoA', 'πόσα b διάβασε', 'Για τα b δεν υπάρχει κανόνας, και τα a τα μετράει μόνο ως το δύο.'],
  ['notEndingAa', 'ολόκληρη τη λέξη', 'Αρκεί να θυμάται τα δύο τελευταία γράμματα.'],
  ['abOrBaNotBoth', 'πόσα a και πόσα b διάβασε', 'Αρκεί να θυμάται ποιο γράμμα ήρθε πρώτο και πόσες φορές άλλαξε, ως το δύο.'],
  ['differentAbBa', 'πόσα ab και πόσα ba διάβασε', 'Τα ab και τα ba έρχονται εναλλάξ. Διαφέρουν ακριβώς όταν η λέξη αρχίζει με ένα γράμμα και τελειώνει με το άλλο.']
];
export const FREE = [
  ['anbn', 'πόσα a διάβασε', 'a*b*'], ['equalAb', 'πόσα a περισσεύουν από τα b', '(ab ∪ ba)*'], ['notAnbn', 'πόσα a διάβασε', '(a ∪ b)*b(a ∪ b)*a(a ∪ b)*'],
  ['aNotAsManyB', 'πόσα a διάβασε', 'a*b*'], ['doubleAndOne', 'πόσα a διάβασε', 'a*b(bb)*'], ['sameAroundB', 'πόσα a είχε πριν από το b', 'a*ba*'],
  ['atMostDouble', 'πόσα a διάβασε', 'a*b*'], ['evenAnbn', 'πόσα a διάβασε', '(aa)*(bb)*'], ['anbnFrom3', 'πόσα a διάβασε', 'aaaa*bbbb*'], ['doubleEitherWay', 'πόσα a διάβασε', 'a*(bb)* ∪ (aa)*b*'],
  ['palindromes', 'όλα τα γράμματα ως τη μέση', 'a*b*a* ∪ b*a*b*'], ['evenPalindromes', 'όλα τα γράμματα ως τη μέση', '(aa ∪ bb)*'], ['endsAsItBegins', 'πόσα a είχε στην αρχή', 'a*b(a ∪ b)*'], ['oneMoreB', 'πόσα a είχε στην αρχή', 'a*b(a ∪ b)*']
];
export const HARD = [
  ['anbncn', 'Η στοίβα ζευγαρώνει τα a με τα b. Όταν έρθουν τα c, έχει ήδη αδειάσει.'], ['equalAbc', 'Πρέπει να συγκρίνει τρία πλήθη μαζί, και η στοίβα κρατά μία διαφορά.'],
  ['anbnan', 'Τα τρία πλήθη είναι ίσα. Η στοίβα φτάνει για τα δύο πρώτα, και μετά έχει αδειάσει.'], ['squares', 'Η στοίβα βγάζει τη w ανάποδα, ενώ η δεύτερη w έρχεται με την ίδια σειρά.'],
  ['repeatedBlocks', 'Κάθε ομάδα πρέπει να είναι ίδια με την πρώτη, και η στοίβα την ξεχνά μόλις τη συγκρίνει μία φορά.'],
  ['powersOf2', 'Με ένα μόνο γράμμα, χωρίς συμφραζόμενα σημαίνει κανονική. Εδώ όμως τα κενά ανάμεσα στα μήκη μεγαλώνουν χωρίς τέλος.'],
  ['primeLength', 'Με ένα μόνο γράμμα, χωρίς συμφραζόμενα σημαίνει κανονική. Οι πρώτοι αριθμοί όμως δεν ακολουθούν σταθερό βήμα.'],
  ['cubes', 'Με ένα μόνο γράμμα, χωρίς συμφραζόμενα σημαίνει κανονική. Εδώ όμως τα κενά ανάμεσα στα μήκη μεγαλώνουν χωρίς τέλος.']
];

const kept = new Map();
export function entry(id) {
  if (!kept.has(id)) {
    const L = LANGUAGES[id], more = L.kind === 'regular' ? { machine: minimize(toNFA(parse(L.regex, L.alphabet), L.alphabet)) } : {};
    kept.set(id, { ...L, id, all: 'ανήκουν στην L', is: 'ανήκει στην L', isnt: 'δεν ανήκει στην L', ...more });
  }
  return kept.get(id);
}
export const signs = id => ({ kind: 'language', language: LANGUAGES[id].text, text: `L = ${LANGUAGES[id].text}` });

const found = new Map();
export function fails(regex, L) {
  const key = `${L.id} ${regex}`;
  if (!found.has(key)) found.set(key, look(regex, L));
  return found.get(key);
}
function look(regex, L) {
  const m = minimize(toNFA(parse(regex, L.alphabet), L.alphabet)), to = new Map(m.moves.map(([p, l, q]) => [p + l, q])), end = new Set(m.finals);
  for (let i = 0; i < 3000; i++) {
    const w = nth(L.alphabet, i); let q = m.start;
    for (const c of w) q = to.get(q + c);
    if (end.has(q) !== L.has(w)) return { word: w, extra: end.has(q) };
  }
  return null;
}

/** Question 1(α) as the exam puts it: he writes an expression, or says that there is none. need: what an automaton cannot remember, null when L is regular. */
export function classHand(L, need, because) {
  const ask = 'Είναι η γλώσσα L κανονική; Αν ναι, γράψε μια κανονική έκφραση για αυτήν. Αν όχι, πάτα «Δεν είναι κανονική».', none = { label: 'Δεν είναι κανονική', right: !!need };
  if (!need) return written(L, ask, { ...none, why: `Είναι κανονική. ${because}` });
  const why = `Δεν είναι κανονική: ένα αυτόματο θα έπρεπε να θυμάται ${need}. Αυτό μεγαλώνει χωρίς όριο, και οι καταστάσεις του είναι συγκεκριμένες.`;
  return { ...written(L, ask, { ...none, why }), best: NONE, check: a => a === NONE, why: a => { if (a === NONE) return why; try { const f = fails(String(a).replace(/\s/g, ''), L); return f ? `Η έκφραση ${f.extra ? `βγάζει και την ${ε(f.word)}, που δεν ανήκει στην L` : `δεν βγάζει την ${ε(f.word)}, που ανήκει στην L`}.` : why; } catch (e) { return e.message; } } };
}
const INFINITE = ['Όχι: έχει άπειρες λέξεις', 'Και η a* έχει άπειρες λέξεις, και είναι κανονική. Μετράει τι πρέπει να θυμάται το αυτόματο, όχι πόσες είναι οι λέξεις.'];
export const classOf = ids => r => {
  const pick = list => ids ? list.filter(([id]) => ids.includes(id)) : list, good = pick(REGULAR), bad = pick(FREE), ask = 'Είναι η γλώσσα L κανονική;';
  if (r.yes() && good.length) {
    const [id, need, because] = r.of(good), L = entry(id), tree = parse(L.regex, L.alphabet), wrong = [[`Όχι: πρέπει να θυμάται ${need}`, `Δεν χρειάζεται. ${because}`], INFINITE];
    for (let i = 0; i < 8 && wrong.length < 5; i++) {
      const t = print(change(r, tree, L.alphabet), L.alphabet), f = t.length > 2 && fails(t, L);
      if (f) wrong.push([`Ναι: την παράγει η ${t}`, f.extra ? `Κανονική είναι, αλλά αυτή η έκφραση βγάζει και την ${ε(f.word)}, που δεν ανήκει στην L.` : `Κανονική είναι, αλλά αυτή η έκφραση δεν βγάζει την ${ε(f.word)}, που ανήκει στην L.`]);
    }
    return choice(r, { hand: classHand(L, null, because), ask, show: signs(id), right: [`Ναι: την παράγει η ${L.regex}`, because], wrong });
  }
  const [id, need, loose] = r.of(bad), f = fails(loose, entry(id));
  return choice(r, {
    hand: classHand(entry(id), need), ask, show: signs(id), right: [`Όχι: πρέπει να θυμάται ${need}`, 'Αυτό μεγαλώνει χωρίς όριο, και ένα πεπερασμένο αυτόματο έχει συγκεκριμένο αριθμό καταστάσεων.'],
    wrong: [[`Ναι: την παράγει η ${loose}`, `Αυτή η έκφραση ${f.extra ? `βγάζει και την ${ε(f.word)}, που δεν ανήκει στην L` : `δεν βγάζει την ${ε(f.word)}, που ανήκει στην L`}.`], INFINITE,
      ['Ναι: είναι ένωση των λέξεών της', 'Μόνο ένωση με πεπερασμένα πολλές λέξεις δίνει κανονική έκφραση. Η L έχει άπειρες, και η έκφραση δεν θα τελείωνε ποτέ.']]
  });
};
