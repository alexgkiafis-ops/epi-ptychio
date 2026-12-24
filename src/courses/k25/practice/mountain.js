/* The lanterns of the mountain: grammars (grams.js), stack machines, the pumping theorem with uvxyz. What is argued is in mountain-says.js. */
import { accepts, isRegularGrammar, parse, twoTrees, words } from '../../../theory/grammar.js';
import * as stack from '../../../theory/pushdown.js';
import { contextFree } from '../../../theory/pumping.js';
import { choice, mixed, ε } from './kit.js';
import { NONE, exact, read, sorted } from './doing.js';
import { making as build } from './asks.js';
import { draw, name, seen } from './langs.js';
import { FREE, HARD, REGULAR, signs } from './bank.js';
import { blocks, EVERY, KINDS as K, making, missing, showGrammar, stepBy, stepsTo, whole, word } from './grams.js';
import * as S from './mountain-says.js';

const language = (t, ...more) => ({ kind: 'language', language: t, text: [`L = ${t}`, ...more].join('\n') });

/* ---------- Which class ---------- */
const CLASSES = ['Κανονική', 'Χωρίς συμφραζόμενα, αλλά όχι κανονική', 'Ούτε χωρίς συμφραζόμενα'];
const three = r => { const of = (list, k, say) => r.some(list, 2).map(x => [signs(x[0]).language, k, say(x)]); return sorted(r, { ask: 'Βάλε κάθε γλώσσα στην πιο μικρή κλάση όπου ανήκει.', boxes: ['Κανονική', 'Χωρίς συμφραζόμενα', 'Τίποτα από τα δύο'], n: 3, items: [...of(REGULAR, 0, x => `είναι κανονική. ${x[2]}`), ...of(FREE, 1, x => `πρέπει να θυμάται ${x[1]}. Αυτό το κρατάει μία στοίβα, αλλά όχι ένα πεπερασμένο αυτόματο.`), ...of(HARD, 2, x => x[1])], right: 'Κάθε κανονική είναι και χωρίς συμφραζόμενα. Μετράει η πιο μικρή κλάση.' }); };
const classes = (r, k, id, because) => choice(r, {
  hand: three(r),   ask: 'Σε ποια κλάση ανήκει η L;', show: signs(id), order: true, right: [CLASSES[k], because],
  wrong: CLASSES.filter((_, i) => i !== k).map(c => [c, [`Δεν χρειάζεται στοίβα. ${because}`, c === CLASSES[0] ? `Δεν φτάνει πεπερασμένη μνήμη. ${because}` : `Φτάνει μία στοίβα, άρα έχει γραμματική. ${because}`, `Δεν φτάνει μία στοίβα. ${because}`][k]])
});
const whichClass = r => {
  const k = r.int(3); if (k === 0) { const [id, , because] = r.of(REGULAR); return classes(r, 0, id, because); }
  if (k === 2) { const [id, because] = r.of(HARD); return classes(r, 2, id, because); }
  const [id, need] = r.of(FREE); return classes(r, 1, id, `Πρέπει να θυμάται ${need}, και αυτό μεγαλώνει χωρίς όριο. Το κρατάει μία στοίβα.`);
};
/* Which counts are tied, by the places of the groups. Next to each other or one inside the other is fine for one stack. */
const NESTED = [
  ['{aⁿbⁿcᵐdᵐ | n, m ≥ 0}', 'Τα ζευγάρια a, b και c, d είναι το ένα δίπλα στο άλλο. Η στοίβα αδειάζει στη μέση και ξεκινάει από την αρχή.'], ['{aⁿbᵐcᵐdⁿ | n, m ≥ 0}', 'Το ζευγάρι b, c είναι μέσα στο ζευγάρι a, d. Ό,τι μπήκε τελευταίο στη στοίβα βγαίνει πρώτο.'], ['{aⁿbᵐcⁿ | n, m ≥ 0}', 'Μόνο τα a είναι δεμένα με τα c. Τα b δεν πειράζουν τη στοίβα.'],
  ['{aⁱbʲcᵏ | j = i + k}', 'Τα πρώτα b βγάζουν τα a, και τα υπόλοιπα b μπαίνουν για να τα βγάλουν τα c.'], ['{aⁱbʲcᵏ | i = j ή j = k}', 'Στο «ή» το αυτόματο μαντεύει ποιο από τα δύο ισχύει, και ελέγχει μόνο εκείνο.'], ['{aⁿb²ⁿ | n ≥ 0}', 'Για κάθε a μπαίνουν δύο στη στοίβα, και κάθε b βγάζει ένα.'], ['{wcwᴿ | w ∈ {a, b}*}', 'Η στοίβα βγάζει τη w ανάποδα, και ανάποδα τη ζητάει και η γλώσσα.'], ['{aⁱbʲcᵏ | k = i + j}', 'Κάθε a και κάθε b μπαίνει στη στοίβα, και κάθε c βγάζει ένα.']
];
const CROSSED = [
  ['{aⁿbⁿcⁿ | n ≥ 0}', 'Τα b αδειάζουν τη στοίβα από τα a. Όταν έρθουν τα c, δεν έμεινε τίποτα για σύγκριση.'], ['{aⁿbᵐcⁿdᵐ | n, m ≥ 0}', 'Τα ζευγάρια a, c και b, d σταυρώνουν: όταν έρθουν τα c, πάνω από τα a στη στοίβα είναι τα b.'], ['{wcw | w ∈ {a, b}*}', 'Η στοίβα βγάζει τη w ανάποδα, ενώ η γλώσσα τη ζητάει με την ίδια σειρά.'],
  ['{aⁱbʲcᵏ | i = j και j = k}', 'Τρία πλήθη είναι δεμένα μαζί. Η στοίβα συγκρίνει δύο, και μετά έχει αδειάσει.'], ['{aⁿb²ⁿc³ⁿ | n ≥ 0}', 'Τρία πλήθη είναι δεμένα μαζί. Τα b αδειάζουν τη στοίβα πριν έρθουν τα c.'], ['{aⁿbⁿaⁿ | n ≥ 0}', 'Τρεις ομάδες πρέπει να είναι ίσες. Μετά τα b η στοίβα έχει αδειάσει.'], ['{ww | w ∈ {a, b}*}', 'Η στοίβα βγάζει τη w ανάποδα, ενώ η δεύτερη w έρχεται με την ίδια σειρά.']
];
const oneStack = r => { const yes = r.yes(), [good, bad] = yes ? [NESTED, CROSSED] : [CROSSED, NESTED]; return choice(r, { hand: sorted(r, { ask: 'Για ποιες γλώσσες φτάνει μία στοίβα;', boxes: ['Φτάνει', 'Δεν φτάνει'], items: [...NESTED.map(([t, w]) => [t, 0, w]), ...CROSSED.map(([t, w]) => [t, 1, w])], right: 'Μία στοίβα συγκρίνει δύο πλήθη κάθε φορά, και βγάζει πρώτο ό,τι μπήκε τελευταίο.' }), ask: `Για ποια γλώσσα ${yes ? 'φτάνει' : 'δεν φτάνει'} μία στοίβα;`, right: r.of(good), wrong: r.some(bad, 6) }); };
const stackWhy = r => {
  const yes = r.yes(), all = yes ? NESTED : CROSSED, [t, why] = r.of(all), rest = r.some([...NESTED, ...CROSSED].filter(x => x[0] !== t), 9).map(x => x[1]);
  const wrong = [yes ? ['Όχι: τα πλήθη που δένονται σταυρώνουν.', `Φτάνει. ${why}`] : ['Ναι: κάθε πλήθος μπαίνει στη στοίβα.', `Δεν φτάνει. ${why}`], yes ? ['Όχι: οι λέξεις μεγαλώνουν χωρίς όριο.', `Και η στοίβα μεγαλώνει χωρίς όριο. ${why}`] : ['Όχι: οι λέξεις μεγαλώνουν χωρίς όριο.', `Και η στοίβα μεγαλώνει χωρίς όριο, άρα δεν είναι αυτός ο λόγος. ${why}`], yes ? null : ['Ναι: ελέγχει δύο πλήθη κάθε φορά.', `Η στοίβα ελέγχει κάθε πλήθος μία φορά, γιατί αδειάζει. ${why}`]].filter(Boolean);
  return rest.length ? choice(r, { ask: 'Φτάνει μία στοίβα για την L;', show: language(t), right: [yes ? `Ναι. ${SHORT[t]}` : `Όχι. ${SHORT[t]}`, why], wrong }) : null;
};
const SHORT = {
  '{aⁿbⁿcᵐdᵐ | n, m ≥ 0}': 'Τα ζευγάρια είναι δίπλα δίπλα.', '{aⁿbᵐcᵐdⁿ | n, m ≥ 0}': 'Το ένα ζευγάρι είναι μέσα στο άλλο.', '{aⁿbᵐcⁿ | n, m ≥ 0}': 'Μόνο δύο πλήθη είναι δεμένα.', '{aⁱbʲcᵏ | j = i + k}': 'Τα b μοιράζονται στα a και στα c.', '{aⁱbʲcᵏ | i = j ή j = k}': 'Μαντεύει ποιο από τα δύο ισχύει.', '{aⁿb²ⁿ | n ≥ 0}': 'Για κάθε a βάζει δύο.', '{wcwᴿ | w ∈ {a, b}*}': 'Η w ζητιέται ανάποδα.', '{aⁱbʲcᵏ | k = i + j}': 'Τα c βγάζουν και τα a και τα b.',
  '{aⁿbⁿcⁿ | n ≥ 0}': 'Στα c έχει ήδη αδειάσει.', '{aⁿbᵐcⁿdᵐ | n, m ≥ 0}': 'Τα ζευγάρια σταυρώνουν.', '{wcw | w ∈ {a, b}*}': 'Η w ζητιέται με την ίδια σειρά.', '{aⁱbʲcᵏ | i = j και j = k}': 'Τρία πλήθη είναι δεμένα μαζί.', '{aⁿb²ⁿc³ⁿ | n ≥ 0}': 'Τρία πλήθη είναι δεμένα μαζί.', '{aⁿbⁿaⁿ | n ≥ 0}': 'Στα τελευταία a έχει ήδη αδειάσει.', '{ww | w ∈ {a, b}*}': 'Η δεύτερη w έρχεται με την ίδια σειρά.'
};

/* ---------- Grammars ---------- */
const notRegular = ['S → aSb | ε', 'S → Sa | b', 'S → SS | a', 'S → aSa | b', 'S → AB, A → aA | ε, B → b', 'S → Ab, A → aA | a', 'S → aSS | b'], isRegular = ['S → abS | ε', 'S → aS | bB, B → bB | ε', 'S → aA | b, A → bS | a', 'S → aaS | bS | a', 'S → A | b, A → aA | a', 'S → aS | bS | ε'];
const culprit = t => parse(t).rules.find(([, s]) => !isRegularGrammar({ start: 'S', rules: [['S', s]] }) );
const whyRegular = t => { const bad = culprit(t); return bad ? `Ο κανόνας ${bad[0]} → ${bad[1].join('')} δεν επιτρέπεται: ${bad[1].filter(s => /[A-Z]/.test(s)).length > 1 ? 'έχει δεξιά δύο μη τερματικά' : 'μετά το μη τερματικό υπάρχει και τερματικό'}.` : 'Σε κάθε κανόνα, δεξιά γράφονται πρώτα τερματικά και μετά το πολύ ένα μη τερματικό.'; };
const isItRegular = r => { const yes = r.yes(), [good, bad] = yes ? [isRegular, notRegular] : [notRegular, isRegular], g = r.of(good); return choice(r, { hand: sorted(r, { ask: 'Ποιες γραμματικές είναι κανονικές;', boxes: ['Κανονική', 'Όχι κανονική'], n: 3, items: [...isRegular.map(t => [t, 0, whyRegular(t)]), ...notRegular.map(t => [t, 1, whyRegular(t)])], right: 'Σε κανονική γραμματική, δεξιά γράφονται πρώτα τερματικά και μετά το πολύ ένα μη τερματικό.' }), ask: `Ποια γραμματική ${yes ? 'είναι' : 'δεν είναι'} κανονική;`, right: [g, whyRegular(g)], wrong: r.some(bad, 5).map(t => [t, whyRegular(t)]) }); };
const arrowRule = r => {
  const m = draw(r, 2).machine, [p, l, q] = r.of(m.moves), V = s => 'SPQR'[+s.slice(1)], say = (x, y, z) => `${V(x)} → ${y}${z ? V(z) : ''}`;
  if (p === q || m.states.length > 4) return null;
  const names = m.states.map(s => `${V(s)} για την ${name(s)}`).join(', '), becomes = `Από την ${name(p)} διαβάζει ${l} και πάει στην ${name(q)}. Ο κανόνας γράφει ${l} και συνεχίζει με ${V(q)}.`;
  return choice(r, { hand: exact([l + V(q), becomes], [[l + V(p), `Έτσι μένει στην ${name(p)}. Το βέλος πάει στην ${name(q)}.`], [V(q) + l, 'Σε κανονική γραμματική το τερματικό γράφεται πρώτο και το μη τερματικό στο τέλος.']], { lead: `${V(p)} →`, tiles: ['a', 'b', ...m.states.map(V)], max: 4, ask: `Κάνουμε το αυτόματο κανονική γραμματική, με ${names}. Γράψε τον κανόνα που βγαίνει από το βέλος ${l} της ${name(p)}.` }),
    ask: `Κάνουμε το αυτόματο κανονική γραμματική. Τα μη τερματικά είναι ${m.states.map(s => `${V(s)} για την ${name(s)}`).join(', ')}. Ποιος κανόνας βγαίνει από το βέλος ${l} της ${name(p)};`, show: seen(m), right: [say(p, l, q), `Από την ${name(p)} διαβάζει ${l} και πάει στην ${name(q)}. Ο κανόνας γράφει ${l} και συνεχίζει με ${V(q)}.`],
    wrong: [[say(q, l, p), `Αυτός λέει ότι από την ${name(q)} πάει στην ${name(p)}. Το βέλος πάει ανάποδα.`], [`${V(p)} → ${V(q)}${l}`, 'Σε κανονική γραμματική το τερματικό γράφεται πρώτο και το μη τερματικό στο τέλος.'], [say(p, l === 'a' ? 'b' : 'a', q), `Το βέλος διαβάζει ${l}.`], [say(p, l, p), `Έτσι μένει στην ${name(p)}. Το βέλος πάει στην ${name(q)}.`]] });
};
/** A variable that never ends: what is left? */
const DEAD = [['S → aS | bB | a, B → bB', '{aⁿ | n ≥ 1}', 'B'], ['S → AB, A → aA | a, B → bB', '∅', 'B'], ['S → aSb | C | ε, C → cC', '{aⁿbⁿ | n ≥ 0}', 'C'], ['S → aA | b, A → aA', '{b}', 'A'], ['S → aS | A, A → bA', '∅', 'A'], ['S → bS | aC | ε, C → aC | bC', '{bⁿ | n ≥ 0}', 'C'], ['S → aS', '∅', 'S'], ['S → AS | a, A → aA', '{a}', 'A']];
const dead = r => {
  const [t, good, v] = r.of(DEAD), first = words(parse(t), 4).slice(0, 3).map(ε), why = `Το ${v} δεν φεύγει ποτέ, άρα κάθε κανόνας με ${v} δεξιά σβήνεται.`;
  const g = parse(t), none = !first.length, end = none ? 'Δεν βγαίνει καμία λέξη, ούτε η ε.' : `Η γραμματική βγάζει τη γλώσσα ${good}.`;
  const hand = { kind: 'write', tiles: ['a', 'b'], max: 8, none: 'Δεν βγαίνει καμία', best: none ? NONE : first.map(read).find(w => w) ?? '', ask: 'Φτιάξε μια λέξη που βγαίνει από αυτή τη γραμματική. Αν δεν βγαίνει καμία, πάτα «Δεν βγαίνει καμία».', check: a => none ? a === NONE : a !== NONE && accepts(g, read(a)), why: a => a === NONE ? none ? `${why} ${end}` : `Βγαίνει τουλάχιστον η λέξη ${first[0]}. ${why}` : `Η ${ε(read(a))} ${accepts(g, read(a)) ? 'βγαίνει' : 'δεν βγαίνει'}. ${why} ${end}` };
  return choice(r, { hand, ask: 'Ποια γλώσσα βγάζει αυτή η γραμματική;', show: showGrammar(t), right: [good, `${why} ${first.length ? `Μένουν λέξεις όπως ${first.join(', ')}.` : 'Δεν βγαίνει καμία λέξη, ούτε η ε.'}`], wrong: [['∅', first.length ? `Βγαίνει τουλάχιστον η λέξη ${first[0]}.` : ''], ['{ε}', first.includes('ε') ? `Βγαίνουν κι άλλες λέξεις, όπως η ${first[1]}.` : 'Η ε δεν βγαίνει με κανέναν κανόνα.'], ['{aⁿbⁿ | n ≥ 0}', `${why} Εδώ δεν βγαίνουν ζευγάρια a και b.`], ['{aⁿbᵐ | n, m ≥ 0}', `${why} Δεν μπορεί να βγει κάθε λέξη με a και μετά b.`], ['{aⁿ | n ≥ 1}', `${why} Εδώ δεν βγαίνει κάθε λέξη με a.`]].filter(([l]) => l !== good) });
};
/** S → SaaS | a : the word grows by the same number every time. */
const growing = r => {
  const m = r.of([1, 1, 2, 2, 3]), t = 1 + r.int(3), b = 1 + r.int(2), step = t + (m - 1) * b, side = r.mix([...Array(m).fill('S'), ...Array(t).fill('a')]).join(''), g = `S → ${side} | ${'a'.repeat(b)}`, list = [0, 1, 2, 3].map(i => b + i * step), row = l => `${l.join(', ')}, …`;
  return { m, t, b, step, g, list, row, why: `Ο κανόνας ${`S → ${side}`} ${m > 1 ? `προσθέτει ${t === 1 ? 'ένα a' : `${t} a`} και ${m - 1 === 1 ? 'ένα S' : `${m - 1} S`}, και κάθε S δίνει τουλάχιστον ${b}` : `προσθέτει ${t}`}. Άρα το μήκος ξεκινάει από ${b} και ανεβαίνει κατά ${step}.` };
};
const lengthsOf = r => {
  const x = growing(r), all = [[x.b, x.step + 1], [x.step, x.step], [x.b + 1, x.step], [x.b, x.t], [x.b, 1], [0, x.step], [x.b, x.step + 2]].filter(([s, d]) => s !== x.b || d !== x.step).map(([s, d]) => [0, 1, 2, 3].map(i => s + i * d));
  return choice(r, { ask: 'Ποια μήκη έχουν οι λέξεις που βγάζει αυτή η γραμματική;', show: showGrammar(x.g), right: [x.row(x.list), x.why], wrong: all.map(l => [x.row(l), x.why]) });
};
const lengthIn = r => {
  const x = growing(r), n = x.b + x.step * (2 + r.int(3)), bad = [n + 1, n - 1, n + 2, n - 2, n + 3, n * 2].filter(k => k > 0 && (k - x.b) % x.step); return x.step < 2 || bad.length < 2 ? null : choice(r, { hand: { ...exact([String(n), ''], [], { digits: true, ask: 'Γράψε ένα μήκος μεγαλύτερο από 10, που το έχει κάποια λέξη αυτής της γραμματικής.' }), best: String(x.b + x.step * Math.ceil((11 - x.b) / x.step)), check: a => +a > 10 && (+a - x.b) % x.step === 0, why: a => +a > 10 ? `${x.why} Βγαίνουν ${x.row(x.list)}${(+a - x.b) % x.step ? ` Το ${+a} δεν βγαίνει ποτέ.` : ''}` : 'Θέλουμε μήκος μεγαλύτερο από 10.' }, ask: 'Ποιο μήκος έχει κάποια λέξη που βγάζει αυτή η γραμματική;', show: showGrammar(x.g), order: true, right: [String(n), `${x.why} Βγαίνουν ${x.row(x.list)}`], wrong: bad.map(k => [String(k), `${x.why} Βγαίνουν ${x.row(x.list)} και το ${k} δεν είναι ανάμεσά τους.`]) });
};
/* The place where a word with as many a as b falls in two. */
const cutHalf = r => {
  const all = words(parse('S → SS | aSb | bSa | ε'), 8).filter(w => w.length > 5), zero = w => { let d = 0; return [...w].map(c => d += c === 'a' ? 1 : -1); }, w = r.of(all), d = zero(w), at = d.slice(0, -1).map((v, i) => v ? 0 : i + 1).filter(Boolean); if (!at.length) return null;
  const good = r.of(at), say = i => `${w.slice(0, i)} και ${w.slice(i)}`, over = i => { const v = d[i - 1]; return `Στο πρώτο κομμάτι ${Math.abs(v) === 1 ? 'περισσεύει ένα' : `περισσεύουν ${Math.abs(v)}`} ${v > 0 ? 'a' : 'b'}.`; };
  const hand = { kind: 'cut', word: w, names: ['πρώτο', 'δεύτερο'], best: [good], ask: `Η λέξη έχει όσα a τόσα b. Κόψε την σε δύο κομμάτια που να έχουν κι αυτά όσα a τόσα b.`, check: a => at.includes(a?.[0]), why: a => !a?.[0] || a[0] >= w.length ? 'Και τα δύο κομμάτια πρέπει να έχουν γράμματα.' : at.includes(a[0]) ? 'Σε κανένα κομμάτι δεν περισσεύει ούτε a ούτε b. Έτσι κόβει τη λέξη ο κανόνας S → SS.' : over(a[0]) };
  return choice(r, { hand, ask: `Η λέξη ${w} έχει όσα a τόσα b. Για τον κανόνα S → SS πρέπει να κοπεί σε δύο λέξεις που έχουν κι αυτές όσα a τόσα b. Πού κόβεται;`, right: [say(good), `Μετά από ${good} γράμματα δεν περισσεύει ούτε a ούτε b.`], wrong: r.some(d.map((_, i) => i + 1).filter(i => i < w.length && d[i - 1]), 5).map(i => [say(i), over(i)]) });
};
export const AMBIGUOUS = [['S → S+S | x', 'x+x+x'], ['S → SS | a', 'aaa'], ['S → aS | Sa | a', 'aa'], ['S → aSb | aS | Sb | ab', 'aabb'], ['S → A | B, A → aA | a, B → aB | b | a', 'a'], ['S → bSa | Sa | b', 'bbaa']], CLEAR = ['S → aSb | ε', 'S → x+S | x', 'S → aS | a', 'S → aSa | bSb | c', 'S → aS | bS | ε', 'S → AB, A → aA | ε, B → bB | ε', 'S → aSbb | b'];
const ambiguous = r => { const yes = r.yes(.6), pair = r.of(AMBIGUOUS), two = ([, w]) => `Η λέξη ${w} έχει δύο διαφορετικά συντακτικά δέντρα, άρα η γραμματική είναι διφορούμενη.`, one = 'Κάθε λέξη της βγαίνει με έναν μόνο τρόπο, άρα έχει ένα μόνο συντακτικό δέντρο.', c = r.of(CLEAR);
  return choice(r, { hand: sorted(r, { ask: 'Ποιες γραμματικές είναι διφορούμενες;', boxes: ['Διφορούμενη', 'Όχι διφορούμενη'], n: 3, items: [...AMBIGUOUS.map(p => [p[0], 0, `η λέξη ${p[1]} έχει δύο διαφορετικά συντακτικά δέντρα.`]), ...CLEAR.map(t => [t, 1, 'κάθε λέξη της έχει ένα μόνο συντακτικό δέντρο.'])], right: 'Διφορούμενη είναι μια γραμματική όταν κάποια λέξη της έχει δύο διαφορετικά συντακτικά δέντρα.' }), ask: `Ποια γραμματική ${yes ? 'είναι' : 'δεν είναι'} διφορούμενη;`, right: yes ? [pair[0], two(pair)] : [c, one], wrong: yes ? r.some(CLEAR, 5).map(t => [t, one]) : AMBIGUOUS.map(p => [p[0], two(p)]) }); };
const TWO = [['S → S+S | x*S | x', ['x', '+', '*']], ['S → aS | Sb | ab', ['a', 'b']], ['S → SS | ab | ba', ['a', 'b']], ['S → aSb | aS | b', ['a', 'b']], ['S → SaS | b', ['a', 'b']], ['S → AB, A → aA | a, B → aB | b', ['a', 'b']]];
const twice = r => {
  const [t] = r.of(TWO), g = parse(t), all = words(g, 7, { limit: 400 }), two = all.filter(w => twoTrees(g, w)), one = all.filter(w => !twoTrees(g, w)); if (one.length < 2 || !two.length) return null;
  const w = r.of(two.slice(0, 6)), hand = build({ ask: 'Φτιάξε μια λέξη που έχει δύο διαφορετικά συντακτικά δέντρα σε αυτή τη γραμματική.', tiles: r.of([TWO.find(x => x[0] === t)[1]]), max: 7, best: w, inside: v => accepts(g, v) && !!twoTrees(g, v), say: v => !accepts(g, v) ? `Η ${ε(v)} δεν βγαίνει από αυτή τη γραμματική.` : twoTrees(g, v) ? `Υπάρχουν δύο δέντρα για την ${v}. Άρα η γραμματική είναι διφορούμενη.` : `Η ${v} έχει ένα μόνο δέντρο. Αν αλλάξει μόνο η σειρά των βημάτων, το δέντρο μένει ίδιο.` }); return choice(r, { hand, ask: 'Ποια λέξη έχει δύο διαφορετικά συντακτικά δέντρα σε αυτή τη γραμματική;', show: showGrammar(t), right: [w, `Υπάρχουν δύο δέντρα για την ${w}, με άλλους κανόνες σε κάποιο ίδιο σημείο. Άρα η γραμματική είναι διφορούμενη.`], wrong: r.some(one.slice(0, 8), 4).map(v => [v, `Η ${v} έχει ένα μόνο δέντρο. Αν αλλάξει μόνο η σειρά των βημάτων, το δέντρο μένει ίδιο.`]) });
};

/* ---------- Stack machines: [language, machine, what the stack keeps] ---------- */
const P = (alphabet, moves, finals = ['f']) => ({ alphabet: [...alphabet], stack: [...alphabet], states: [...new Set(moves.flatMap(m => [m[0], m[3]]))], start: 's', finals, moves });
export const STACKS = [
  ['{aⁿbⁿ | n ≥ 0}', P('ab', [['s', 'a', '', 's', 'a'], ['s', '', '', 'f', ''], ['f', 'b', 'a', 'f', '']]), 'Κάθε a μπαίνει στη στοίβα, και κάθε b βγάζει ένα.', w => blocks(w, 'ab')?.[0] === w.length / 2],
  ['{aⁿb²ⁿ | n ≥ 0}', P('ab', [['s', 'a', '', 's', 'aa'], ['s', '', '', 'f', ''], ['f', 'b', 'a', 'f', '']]), 'Κάθε a βάζει δύο a στη στοίβα, και κάθε b βγάζει ένα.', w => blocks(w, 'ab')?.[0] === w.length / 3],
  ['{wcwᴿ | w ∈ {a, b}*}', P('abc', [['s', 'a', '', 's', 'a'], ['s', 'b', '', 's', 'b'], ['s', 'c', '', 'f', ''], ['f', 'a', 'a', 'f', ''], ['f', 'b', 'b', 'f', '']]), 'Πριν από το c τα γράμματα μπαίνουν στη στοίβα, και μετά το c βγαίνουν ανάποδα.', w => [...w].filter(c => c === 'c').length === 1 && w === [...w].reverse().join('')],
  ['{w ∈ {a, b}* | η w έχει όσα a και b}', P('ab', [['s', 'a', '', 's', 'a'], ['s', 'a', 'b', 's', ''], ['s', 'b', '', 's', 'b'], ['s', 'b', 'a', 's', '']], ['s']), 'Στη στοίβα είναι τα γράμματα που περισσεύουν. Το άλλο γράμμα βγάζει ένα.', w => [...w].filter(c => c === 'a').length === w.length / 2],
  ['{aᵐbⁿ | m ≥ n}', P('ab', [['s', 'a', '', 's', 'a'], ['s', '', '', 'f', ''], ['f', 'b', 'a', 'f', ''], ['f', '', 'a', 'f', '']]), 'Κάθε a μπαίνει στη στοίβα. Κάθε b βγάζει ένα, και όσα a περισσεύουν βγαίνουν με ε.', w => { const n = blocks(w, 'ab'); return !!n && n[0] >= n[1]; }]
];
const moveText = ([p, u, b, q, g]) => `((${p}, ${ε(u)}, ${ε(b)}), (${q}, ${ε(g)}))`, stackShow = (m, ...more) => ({ kind: 'stack', machine: m, text: [`αρχική s, τελική ${m.finals.join(', ')}`, ...m.moves.map(moveText), ...more].join('\n') }), pile = s => s ? `${s}, με το ${s[0]} στην κορυφή` : 'άδεια';
const inWords = r => {
  const [, m] = r.of(STACKS), [p, u, b, q, g] = r.of(m.moves), say = (p, u, b, q, g) => `Από την ${p}, ${u ? `διαβάζει ${u}` : 'χωρίς να διαβάσει'}, ${b ? `βγάζει ${b}` : 'δεν βγάζει τίποτα'}, ${g ? `βάζει ${g}` : 'δεν βάζει τίποτα'} και πάει στην ${q}.`, good = say(p, u, b, q, g);
  const why = 'Το πρώτο ζευγάρι λέει: κατάσταση, τι διαβάζει, τι βγάζει. Το δεύτερο λέει: νέα κατάσταση, τι βάζει.'; return choice(r, { ask: `Τι κάνει η κίνηση ${moveText([p, u, b, q, g])} ενός αυτομάτου στοίβας;`, right: [good, why], wrong: [say(p, u, g, q, b), say(q, u, b, p, g), say(p, b, u, q, g), say(p, g, b, q, u), say(p, u, b || 'a', q, g || 'b')].filter(t => t !== good).map(t => [t, why]) });
};
const onStack = r => {
  const [, m, how] = r.of(STACKS), all = stack.words(m, 7).filter(w => w.length > 3); if (!all.length) return null;
  const w = r.of(all), { trace } = stack.run(m, w), i = 2 + r.int(3), at = trace[Math.min(i, trace.length - 1)], moves = trace.indexOf(at); if (moves < 2) return null;
  const s = at.stack, bad = [...new Set([s.slice(1), s + (s[0] ?? 'a'), [...s].reverse().join(''), w.slice(0, moves), (s[0] ?? 'b') + 'b', ''])].filter(t => t !== s && t.length < 7);
  const steps = trace.slice(1, moves + 1).map(t => ε(t.stack)).join(', '); return choice(r, { hand: exact([s, `Μετά από κάθε κίνηση η στοίβα είναι: ${steps}. ${how}`], [], { tiles: m.stack, max: 8, ask: `Το αυτόματο κάνει τις κινήσεις που δέχονται τη λέξη ${w}. Γράψε τι έχει η στοίβα μετά από ${moves} κινήσεις, από πάνω προς τα κάτω.` }), ask: `Το αυτόματο δέχεται τη λέξη ${w}. Κάνει τις κινήσεις που τη δέχονται. Τι έχει η στοίβα μετά από ${moves} κινήσεις;`, show: stackShow(m, `λέξη: ${w}`), right: [pile(s), `Μετά από κάθε κίνηση η στοίβα είναι: ${steps}. ${how}`], wrong: bad.map(t => [pile(t), `Μετά από κάθε κίνηση η στοίβα είναι: ${steps}.`]) });
};
const near2 = (r, m, w) => { const s = [...w], i = r.int(s.length || 1); if (r.yes(.4)) s.splice(i, 1); else if (r.yes()) s[i] = r.of(m.alphabet); else s.splice(i, 0, r.of(m.alphabet)); return s.join(''); };
const stackWord = r => {
  const [, m, how] = r.of(STACKS), all = stack.words(m, 6), good = r.of(all.filter(w => w.length > 1)), bad = new Set(); for (let i = 0; i < 20 && bad.size < 4; i++) { const w = near2(r, m, r.of(all)); if (!stack.accepts(m, w)) bad.add(w); }
  const stuck = w => { const t = stack.run(m, w).trace.at(-1); return t.left ? `Μένει να διαβαστεί ${t.left}, και καμία κίνηση δεν ταιριάζει.` : t.stack ? `Η λέξη τελείωσε, αλλά στη στοίβα έμεινε ${t.stack}.` : 'Η λέξη τελείωσε σε κατάσταση που δεν είναι τελική.'; };
  const hand = build({ ask: 'Φτιάξε μια λέξη που δέχεται αυτό το αυτόματο στοίβας.', tiles: m.alphabet, max: 8, min: Math.min(3, good.length), best: good, inside: w => stack.accepts(m, w), say: w => stack.accepts(m, w) ? `${how} Στο τέλος η στοίβα είναι άδεια και η κατάσταση τελική.` : `Δεν τη δέχεται με κανέναν δρόμο. ${stuck(w)}` });
  return bad.size < 3 ? null : choice(r, { hand, ask: 'Ποια λέξη δέχεται αυτό το αυτόματο στοίβας;', show: stackShow(m), right: [good, `${how} Στο τέλος η στοίβα είναι άδεια και η κατάσταση τελική.`], wrong: [...bad].map(w => [ε(w), `Δεν τη δέχεται με κανέναν δρόμο. Ο δρόμος που φτάνει πιο μακριά: ${stuck(w).replace(/^./, c => c.toLowerCase())}`]) });
};
const missingMove = r => {
  const [t, m, how] = r.of(STACKS), i = r.int(m.moves.length), [p, u, b, q, g] = m.moves[i], rest = m.moves.filter((_, j) => j !== i), bad = [];
  for (const v of [[p, u, g, q, b], [p, u, b, q, g ? '' : u || 'a'], [p, u, b ? '' : 'a', q, g], [p, u === 'a' ? 'b' : 'a', b, q, g], [p, '', b, q, g], [p, u, b, q, g + g], [q, u, b, p, g]]) { if (moveText(v) === moveText(m.moves[i]) || rest.some(x => moveText(x) === moveText(v))) continue; const d = stack.differ({ ...m, moves: [...rest, v] }, m, 6); if (d && d.word !== null) bad.push([moveText(v), `Τότε ${d.a ? `δέχεται και τη λέξη ${ε(d.word)}, που δεν ανήκει στην L` : `δεν δέχεται τη λέξη ${ε(d.word)}, που ανήκει στην L`}.`]); }
  return bad.length < 2 ? null : choice(r, { ask: 'Από αυτό το αυτόματο στοίβας λείπει μία κίνηση. Ποια, για να δέχεται ακριβώς την L;', show: { ...stackShow({ ...m, moves: rest }), language: t, text: `L = ${t}\n${stackShow({ ...m, moves: rest }).text}` }, right: [moveText(m.moves[i]), how], wrong: bad });
};

/* ---------- uvxyz ---------- */
const cutSay = c => `u = ${ε(c.u)}, v = ${ε(c.v)}, x = ${ε(c.x)}, y = ${ε(c.y)}, z = ${ε(c.z)}`, cutShow = (w, c, ...t) => ({ kind: 'cut', word: w, parts: c, text: [...t, `w = ${w}`, cutSay(c)].join('\n') });
const someCut = (r, w) => { const p = Array.from({ length: 4 }, () => r.int(w.length + 1)).sort((x, y) => x - y); return { u: w.slice(0, p[0]), v: w.slice(p[0], p[1]), x: w.slice(p[1], p[2]), y: w.slice(p[2], p[3]), z: w.slice(p[3]) }; };
const both = r => {
  const w = r.of(['aabbcc', 'aaabbb', 'abcabc', 'aabbaabb']), c = someCut(r, w), i = r.of([0, 2, 3]); if (!c.v || !c.y || c.v.length + c.y.length > 5) return null; const f = (i, j) => c.u + c.v.repeat(i) + c.x + c.y.repeat(j) + c.z, good = f(i, i);
  return choice(r, { hand: 'word', ask: `Ποια λέξη είναι η uvⁱxyⁱz για i = ${i};`, show: cutShow(w, c), right: [ε(good), i ? `Και το v και το y γράφονται ${i} φορές.` : 'Με i = 0 φεύγουν και το v και το y. Μένει η uxz.'], wrong: [[i, 1, 'Εδώ άλλαξε μόνο το v. Το i είναι το ίδιο και στα δύο.'], [1, i, 'Εδώ άλλαξε μόνο το y. Το i είναι το ίδιο και στα δύο.'], [1, 1, 'Αυτή είναι η αρχική λέξη, για i = 1.'], [i + 1, i + 1, `Αυτή βγαίνει για i = ${i + 1}.`]].filter(([a, b]) => f(a, b) !== good).map(([a, b, t]) => [ε(f(a, b)), t]) });
};
const TRIPLES = [['{aⁿbⁿcⁿ | n ≥ 0}', w => { const n = blocks(w, 'abc'); return !!n && n[0] === n[1] && n[1] === n[2]; }, 'aabbcc'], ['{aⁿbⁿ | n ≥ 0}', w => { const n = blocks(w, 'ab'); return !!n && n[0] === n[1]; }, 'aaabbb'], ['{w ∈ {a, b}* | w = wᴿ}', w => w === [...w].reverse().join(''), 'abaaba']];
const survive = r => {
  const [t, inside, w] = r.of(TRIPLES.slice(1)), out = c => [0, 2, 3].find(i => !inside(contextFree.pump(c, i))), good = [], bad = []; for (let i = 0; i < 160 && (good.length < 2 || bad.length < 5); i++) { const c = someCut(r, w); if (!c.v && !c.y || !c.v !== !c.y && r.yes(.6)) continue; const o = out(c); (o === undefined ? good : bad).push([c, o]); }
  if (!good.length || bad.length < 3) return null; const [g] = good[0]; const of5 = a => ({ u: w.slice(0, a[0]), v: w.slice(a[0], a[1]), x: w.slice(a[1], a[2]), y: w.slice(a[2], a[3]), z: w.slice(a[3]) }), lost = a => { const c = of5(a); if (!c.v && !c.y) return 'Το v και το y είναι και τα δύο ε. Το θεώρημα ζητάει vy ≠ ε.'; const o = out(c); return o === undefined ? null : `Με i = ${o} βγαίνει η ${ε(contextFree.pump(c, o))}, που δεν ανήκει στην L.`; };
  const hand = { kind: 'cut', word: w, names: ['u', 'v', 'x', 'y', 'z'], best: [g.u, g.v, g.x, g.y].map((_, i, l) => l.slice(0, i + 1).join('').length), ask: 'Είσαι ο αντίπαλος. Κόψε τη λέξη σε πέντε κομμάτια, ώστε η uvⁱxyⁱz να μένει μέσα στην L για κάθε i.', check: a => !lost(a), why: a => lost(a) ?? `Για i = 0, 2 βγαίνουν ${ε(contextFree.pump(of5(a), 0))} και ${contextFree.pump(of5(a), 2)}, και οι δύο ανήκουν στην L.` };
  return choice(r, { hand, ask: `Ο αντίπαλος κόβει τη λέξη ${w}. Με ποιο κόψιμο η uvⁱxyⁱz μένει μέσα στην L για κάθε i;`, show: language(t, `w = ${w}`), right: [cutSay(g), `Για i = 0, 2 βγαίνουν ${ε(contextFree.pump(g, 0))} και ${contextFree.pump(g, 2)}, και οι δύο ανήκουν στην L.`], wrong: bad.map(([c, o]) => [cutSay(c), `Με i = ${o} βγαίνει η ${ε(contextFree.pump(c, o))}, που δεν ανήκει στην L.`]) });
};
const whatBreaks = r => {
  const [t, inside, w] = TRIPLES[0], c = someCut(r, w); if (!c.v && !c.y) return null; const n = contextFree.pump(c, 2), order = !blocks(n, 'abc'), counts = ['a', 'b', 'c'].map(l => [...n].filter(x => x === l).length); if (inside(n)) return null; const same = counts[0] === counts[1] && counts[1] === counts[2];
  const say = [['Χαλάει μόνο η σειρά', `Βγαίνει η ${n}, με ${counts.join(', ')} από a, b, c.`], ['Χαλάνε μόνο τα πλήθη', `Βγαίνει η ${n}, με ${counts.join(', ')} από a, b, c.`], ['Χαλάνε και τα δύο', `Βγαίνει η ${n}, με ${counts.join(', ')} από a, b, c.`], ['Δεν χαλάει τίποτα', `Βγαίνει η ${n}, που δεν ανήκει στην L.`]], k = order ? same ? 0 : 2 : 1;
  return choice(r, { ask: 'Παίρνουμε i = 2 και βγαίνει η uv²xy²z. Τι χαλάει, η σειρά a, b, c ή τα ίσα πλήθη;', show: { ...cutShow(w, c, `L = ${t}`), language: t }, order: true, right: [say[k][0], `${say[k][1]} ${order ? 'Κάποιο γράμμα έρχεται πριν από γράμμα που έπρεπε να προηγείται.' : 'Η σειρά είναι σωστή.'}`], wrong: say.filter((_, i) => i !== k).map(([a, b]) => [a, `${b}${order ? ' Η σειρά χάλασε.' : ' Η σειρά είναι σωστή.'}`]) });
};
const BEYOND = ['grammar-outside-in', 'grammar-side-by-side', 'grammar-split-sum', 'grammar-either-or'].flatMap(k => K[k]);

/* Most points first, as in docs/adventure.md. */
export default {
  'exam-grammar-answer': [whole(BEYOND), S.examGrammar, mixed(whole([...K['grammar-split-sum'], ...K['grammar-either-or'], ...K['grammar-at-most']]), making(BEYOND))],
  'one-stack-enough': [oneStack, stackWhy],
  'cf-meets-regular': [S.meets],
  'grammar-side-by-side': [missing(K['grammar-side-by-side']), whole(K['grammar-side-by-side'])],
  'grammar-split-sum': [missing(K['grammar-split-sum']), whole(K['grammar-split-sum'])],
  'grammar-outside-in': [missing(K['grammar-outside-in']), whole(K['grammar-outside-in'])],
  'grammar-either-or': [missing(K['grammar-either-or']), whole(K['grammar-either-or'])],
  'exam-closure-answer': [S.examClosure],
  'which-class': [whichClass],
  'language-of-grammar': [making(K['regular-grammar'].concat(K['grammar-outside-in'])), dead, making(BEYOND)],
  'grammar-equal-lengths': [missing(K['grammar-equal-lengths']), whole(K['grammar-equal-lengths'])],
  'cf-closure': [S.joins, S.closed],
  'cf-not-closed': [S.notClosed],
  'grammar-all-but': [word(K['grammar-all-but'], 4), missing(K['grammar-all-but'])],
  'regular-grammar': [isItRegular, arrowRule, S.regularClaims],
  'grammar-at-most': [missing(K['grammar-at-most']), whole(K['grammar-at-most'])],
  'uvxyz-write-proof': [S.proofs],
  'grammar-one-bad-pair': [word(K['grammar-one-bad-pair'], 5), missing(K['grammar-one-bad-pair'])],
  'shuffled-letters': [S.shuffled],
  'palindrome-ties-ends': [S.ties],
  'one-letter-cf-regular': [S.oneLetter],
  'deterministic-stack': [S.determined],
  'context-free-witness': [S.witness],
  'uvxyz-game': [both, mixed(whatBreaks, S.pumpClaims), survive],
  'run-stack-machine': [inWords, onStack, stackWord],
  'write-stack-machine': [S.stackPlans, missingMove],
  'derive-word': [stepBy(EVERY), word(EVERY), stepsTo(EVERY)],
  'equal-counts': [word(K['equal-counts']), cutHalf, missing(K['equal-counts'])],
  'parse-tree': [S.treeClaims, twice, ambiguous],
  'uvxyz-same-letter': [S.sameLetter],
  'grammar-step-count': [lengthIn, lengthsOf]
};
