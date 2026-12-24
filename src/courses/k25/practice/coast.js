/* The lanterns of the coast: words, languages, finite automata, word equations. How a region file is made: kit.js. */
import { run, words as accepted } from '../../../theory/automata.js';
import { finitelyMany } from '../../../theory/sets.js';
import { count, index, nth, reverse } from '../../../theory/words.js';
import { splits } from '../../../theory/pumping.js';
import { choice, claim, mixed, near, num, open, ε } from './kit.js';
import * as L from './langs.js';
import { NONE, read, sorted, steady } from './doing.js';
import { ALL6, apart, arrow, finals, making, member, oneWord, pairs, path, patterns, taken, which } from './asks.js';

const { draw, ends, has, hasnt, starts, mod, atmost, atleast, exactly, length, after, before, order, two, name, seen, spell, letter, other } = L;

const stops = (r, m, n) => {
  const w = spell(r, n), goal = run(m, w).at(-1).at[0], q0 = m.start;
  if (new Set(run(m, w).map(s => s.at[0])).size < 2) return null;
  return choice(r, {
    ask: `Το αυτόματο διαβάζει τη λέξη ${w}. Σε ποια κατάσταση βρίσκεται όταν τελειώσει η λέξη;`, show: seen(m, { word: w }), wants: 'arrow',
    hand: { kind: 'walk', machine: seen(m).machine, word: w, path: run(m, w).map(s => s.at[0]), ask: `Το αυτόματο διαβάζει τη λέξη ${w}. Πήγαινε εσύ από κατάσταση σε κατάσταση, ένα γράμμα κάθε φορά.`, ...steady(`Η λέξη ${w} τελειώνει στην ${name(goal)}${m.finals.includes(goal) ? ', που είναι τελική. Άρα παίρνει ΝΑΙ.' : ', που δεν είναι τελική. Άρα παίρνει ΟΧΙ.'}`) },
    right: [name(goal), `Περνάει με τη σειρά από τις ${path(m, w)}. Η τελευταία είναι η ${name(goal)}.`, goal],
    wrong: m.states.filter(q => q !== goal).map(q => [name(q), q === q0 && w ? `Από την ${name(q)} ξεκινάει. Μετά περνάει από τις ${path(m, w).split(', ').slice(1).join(', ')}, και εκεί τελειώνει.` : `Τα βέλη τη στέλνουν με τη σειρά στις ${path(m, w)}. Δεν τελειώνει στην ${name(q)}.`, q])
  });
};
const meaning = (r, lang) => {
  const m = lang.machine, q = r.of(m.states), there = accepted({ ...m, finals: [q] }, 12) ?? [], one = there.find(w => w.length > 1) ?? there.at(-1), at = m.states.map(s => accepted({ ...m, finals: [s] }, 2) ?? []);
  return choice(r, {
    ask: `Τι ισχύει για μια λέξη ακριβώς όταν το αυτόματο, αφού τη διαβάσει, βρίσκεται στην ${name(q)};`, show: seen(m),
    hand: making({ ask: `Φτιάξε μια λέξη που τελειώνει στην κατάσταση ${name(q)}.`, min: Math.min(2, one.length), machine: seen(m).machine, best: one, inside: w => run(m, w).at(-1).at[0] === q, trial: a => ({ machine: L.picture(m), word: read(a) }),
      say: w => { const s = run(m, w).at(-1).at[0]; return s === q ? `Στην ${name(q)} τελειώνει κάθε λέξη που ${lang.means[q]}.` : `Η ${ε(w)} τελειώνει στην ${name(s)}. Εκεί η λέξη ${lang.means[s]}.`; } }),
    right: [`Η λέξη ${lang.means[q]}`, `Σωστά. Για παράδειγμα, στην ${name(q)} καταλήγουν οι λέξεις ${at[m.states.indexOf(q)].map(ε).join(' και ')}.`],
    wrong: m.states.filter(s => s !== q).map(s => { const w = at[m.states.indexOf(s)][0]; return [`Η λέξη ${lang.means[s]}`, `Αυτό ισχύει για τη λέξη ${ε(w)}, και εκείνη καταλήγει στην ${name(s)}, όχι στην ${name(q)}.`]; })
  });
};
const smallest = (r, lang) => {
  const n = lang.machine.states.length, need = `Το αυτόματο πρέπει να ξεχωρίζει ${num(n, 'f')} περιπτώσεις. Η λέξη ως εδώ: ${lang.machine.states.map(q => lang.means[q]).join(' · ')}.`;
  return choice(r, {
    ask: `Ένα αυτόματο πρέπει να δέχεται τις λέξεις που ${lang.all}. Από κάθε κατάσταση φεύγει ένα βέλος a και ένα βέλος b. Πόσες καταστάσεις χρειάζεται το λιγότερο;`, order: true,
    right: [String(n), need], wrong: near(n, [], 1).map(k => [String(k), `${k < n ? `Με ${num(k, 'f')} δεν φτάνει.` : `Γίνεται και με λιγότερες από ${num(k, 'f')}.`} ${need}`])
  });
};
const grid = (r, m = 2) => { const x = letter(r); return two(mod(x, m, r.int(m)), r.of([() => mod(other(x), 2, r.int(2)), () => atmost(other(x), 1), () => mod(other(x), 2, r.int(2))])()); };

/* ---------- Digits ---------- */
/** The number in base b leaves k with m. States are the remainders, so q_2 is 2. */
const digits = (b, m, k = 0) => {
  const alphabet = Array.from({ length: b }, (_, i) => String(i)), states = Array.from({ length: m }, (_, i) => `q${i}`), value = w => [...w].reduce((n, d) => n * b + +d, 0);
  const all = k ? `με το ${m} αφήνουν υπόλοιπο ${k}` : `είναι πολλαπλάσια του ${m}`, is = k ? `με το ${m} αφήνει υπόλοιπο ${k}` : `είναι πολλαπλάσιο του ${m}`;
  return { alphabet, all, is, isnt: k ? `με το ${m} δεν αφήνει υπόλοιπο ${k}` : `δεν ${is}`, of: `τους αριθμούς στο ${b === 2 ? 'δυαδικό' : `σύστημα με βάση το ${b}`} που`, has: w => value(w) % m === k, means: Object.fromEntries(states.map((q, i) => [q, `είναι αριθμός που με το ${m} αφήνει υπόλοιπο ${i}`])),
    machine: { alphabet, states, start: 'q0', finals: [`q${k}`], moves: states.flatMap((q, i) => alphabet.map(d => [q, d, `q${(i * b + +d) % m}`])) } };
};
const digit = (r, b, m) => {
  const old = r.int(m), d = r.int(b), now = (old * b + d) % m;
  return choice(r, {
    ask: `Ένα αυτόματο διαβάζει έναν αριθμό ${b === 10 ? 'στο δεκαδικό' : b === 2 ? 'στο δυαδικό' : `με βάση το ${b}`} από αριστερά, ψηφίο ψηφίο. Ως εδώ ο αριθμός αφήνει υπόλοιπο ${old} με το ${m}. Τώρα έρχεται το ψηφίο ${d}. Ποιο είναι το καινούργιο υπόλοιπο;`, order: true,
    right: [String(now), `Ένα ψηφίο ακόμα κάνει τον αριθμό ${b} φορές μεγαλύτερο και προσθέτει ${d}. ${b} · ${old} + ${d} = ${b * old + d}, και με το ${m} αφήνει ${now}.`],
    wrong: Array.from({ length: m }, (_, i) => i).filter(i => i !== now).map(i => [String(i), i === (old + d) % m ? `Δεν φτάνει να προσθέσεις το ψηφίο. Πρώτα ο αριθμός γίνεται ${b} φορές μεγαλύτερος: ${b} · ${old} + ${d} = ${b * old + d}.` : `Το καινούργιο υπόλοιπο βγαίνει από το ${b} · ${old} + ${d} = ${b * old + d}, και το ${b * old + d} με το ${m} δεν αφήνει ${i}.`])
  });
};

/* ---------- a times b ---------- */
const product = (r, m) => {
  const odd = m === 2, good = (i, j) => odd ? i * j % 2 === 1 : i * j % m === 0, wish = odd ? 'περιττός αριθμός' : `πολλαπλάσιο του ${m}`, say = (i, j) => `${i} για τα a, ${j} για τα b`;
  const all = Array.from({ length: m * m }, (_, k) => [Math.floor(k / m), k % m]), yes = all.filter(([i, j]) => good(i, j)), no = all.filter(([i, j]) => !good(i, j)), want = odd || no.length < 3 ? true : yes.length < 3 ? true : r.yes();
  const [one, rest] = want ? [r.of(yes), no] : [r.of(no), yes];
  const why = ([i, j]) => `${i} · ${j} = ${i * j}, που ${odd ? `είναι ${i * j % 2 ? 'περιττός' : 'άρτιος'}` : `${i * j % m ? 'δεν είναι' : 'είναι'} πολλαπλάσιο του ${m}`}. ${good(i, j) ? 'Άρα η κατάσταση είναι τελική.' : 'Άρα η κατάσταση δεν είναι τελική.'}`;
  return choice(r, {
    ask: `Ένα αυτόματο δέχεται τις λέξεις όπου το πλήθος των a επί το πλήθος των b είναι ${wish}. Κάθε κατάσταση θυμάται δύο υπόλοιπα με το ${m}. Ποια από αυτές ${want ? 'είναι' : 'δεν είναι'} τελική;`,
    right: [say(...one), why(one)], wrong: rest.map(p => [say(...p), why(p)]),
    hand: sorted(r, { ask: `Ένα αυτόματο δέχεται τις λέξεις όπου το πλήθος των a επί το πλήθος των b είναι ${wish}. Κάθε κατάσταση θυμάται δύο υπόλοιπα με το ${m}. Ποιες είναι τελικές;`, boxes: ['Τελική', 'Όχι τελική'], items: all.map(p => [say(...p), good(...p) ? 0 : 1, why(p)]), right: 'Για κάθε κατάσταση πολλαπλασιάζεις τα δύο υπόλοιπα, και κοιτάς αν το γινόμενο κάνει.' })
  });
};
const productWord = (r, m) => {
  const inside = w => count(w, 'a') * count(w, 'b') % m === (m === 2 ? 1 : 0), wish = m === 2 ? 'περιττός αριθμός' : `πολλαπλάσιο του ${m}`;
  return oneWord(r, { inside, max: 6, min: 2, ask: yes => `Η γλώσσα L έχει τις λέξεις όπου το πλήθος των a επί το πλήθος των b είναι ${wish}. Ποια από αυτές ${yes ? 'ανήκει' : 'δεν ανήκει'} στην L;`, show: null,
    say: w => `Η ${w} έχει ${count(w, 'a')} a και ${count(w, 'b')} b. Το γινόμενο είναι ${count(w, 'a') * count(w, 'b')}, που ${inside(w) ? 'είναι' : 'δεν είναι'} ${wish}.` });
};

/* ---------- Words ---------- */
const lines = (...l) => ({ kind: 'text', text: l.join('\n') });
const mirror = (r, n) => { const w = spell(r, n), back = reverse(w); if (back === w) return null;
  const swap = [...w].map(other).join(''), turn = w.slice(1) + w[0];
  return choice(r, { hand: 'word', ask: `Ποια είναι η wᴿ, αν w = ${w};`, right: [back, `Η wᴿ είναι η w από το τέλος προς την αρχή: ${back}.`],
    wrong: [w, swap, turn, w.at(-1) + w.slice(0, -1), back.slice(1) + back[0], reverse(swap)].filter(x => x !== back).map(x => [x, x === w ? 'Αυτή είναι η ίδια η w. Τη wᴿ τη γράφεις ξεκινώντας από το τελευταίο γράμμα.' : `Το τελευταίο γράμμα της w γίνεται πρώτο, το προτελευταίο δεύτερο, και ούτω καθεξής. Έτσι βγαίνει ${back}, όχι ${x}.`]) });
};
const palindrome = r => oneWord(r, { inside: w => w === reverse(w), max: 6, min: 4, show: null, ask: yes => yes ? 'Ποια από αυτές τις λέξεις είναι παλίνδρομο, δηλαδή ίδια με την αντίστροφή της;' : 'Ποια από αυτές τις λέξεις δεν είναι παλίνδρομο;', say: w => `Αν διαβάσεις τη ${w} από το τέλος, βγαίνει ${reverse(w)}. ${w === reverse(w) ? 'Είναι η ίδια λέξη' : 'Δεν είναι η ίδια λέξη'}.` });
const turned = r => {   /* the language backwards */
  const p = spell(r, 2 + r.int(2)), q = reverse(p); if (p === q) return null;
  const [A, R, no] = r.of([[ends(p), starts(q), [starts(p), ends(q), ends(p)]], [starts(p), ends(q), [ends(p), starts(q), starts(p)]], [has(p), has(q), [has(p), hasnt(p), starts(q)]]]);
  const both = w => R.has(w) && !A.has(w), hand = ALL6.some(both) ? making({ ask: `Η γλώσσα L έχει τις λέξεις που ${A.all}. Φτιάξε μια λέξη της Lᴿ, δηλαδή ανάποδα γραμμένη λέξη της L, που να μην ανήκει στην L.`, inside: both, best: ALL6.find(both), say: w => `Η αντίστροφη της ${ε(w)} είναι η ${ε(reverse(w))}, που ${A.has(reverse(w)) ? A.is : A.isnt}. Άρα η ${ε(w)} ${R.has(w) ? 'ανήκει' : 'δεν ανήκει'} στην Lᴿ${both(w) ? `. Η Lᴿ έχει όσες λέξεις ${R.all}.` : A.has(w) ? ', αλλά ανήκει στην L.' : '.'}` }) : null;
  return choice(r, { hand, ask: `Η γλώσσα L έχει τις λέξεις που ${A.all}. Ποιες λέξεις έχει η Lᴿ, δηλαδή οι αντίστροφες των λέξεων της L;`, right: [`Όσες ${R.all}`, `Αν μια λέξη ${A.is}, η αντίστροφή της ${R.is}. Για παράδειγμα, από την ${p} βγαίνει η ${q}.`],
    wrong: no.map(o => { const v = ALL6.find(x => o.has(x) !== R.has(x)); return [`Όσες ${o.all}`, o.has(v) ? `Η ${ε(v)} ${o.is}, αλλά η αντίστροφή της, η ${ε(reverse(v))}, ${A.isnt}. Άρα η ${ε(v)} δεν ανήκει στην Lᴿ.` : `Η ${reverse(v)} ανήκει στην L, άρα η ${v} ανήκει στην Lᴿ. Όμως η ${v} ${o.isnt}.`]; }) });
};
const glueBack = r => { const x = spell(r, 2 + r.int(2)), y = spell(r, 2 + r.int(2)), X = reverse(x), Y = reverse(y), good = Y + X; if (good === x + y) return null;
  return choice(r, { hand: 'word', ask: `Έστω x = ${x} και y = ${y}. Ποια είναι η (xy)ᴿ;`, right: [good, `xy = ${x + y}, και από το τέλος προς την αρχή βγαίνει ${good}. Είναι η yᴿ και μετά η xᴿ.`],
    wrong: [[X + Y, 'xᴿyᴿ'], [y + x, 'yx'], [x + y, 'xy'], [X + y, 'xᴿy'], [Y + x, 'yᴿx']].filter(([w]) => w !== good).map(([w, n]) => [w, `Αυτή είναι η ${n}. Όταν γυρίζεις την xy, το τέλος της y έρχεται πρώτο, άρα βγαίνει yᴿxᴿ = ${good}.`]) });
};

/* ---------- Σ* ---------- */
const ALPHABETS = [['a', 'b'], ['0', '1'], ['a', 'b', 'c']];
const howMany = r => { const S = r.of(ALPHABETS), k = S.length, n = 2 + r.int(k === 3 ? 2 : 4), v = k ** n;
  return choice(r, { ask: `Πόσες λέξεις με μήκος ${n} υπάρχουν πάνω από το αλφάβητο {${S.join(', ')}};`, order: true, right: [String(v), `Για κάθε θέση έχεις ${num(k, 'f')} επιλογές, και οι θέσεις είναι ${n}: ${Array(n).fill(k).join(' · ')} = ${v}.`],
    wrong: [k * n, n ** k, v * k, v - 1, v / k].filter(x => x !== v && x > 1).map(x => [String(x), x === k * n ? `Οι επιλογές πολλαπλασιάζονται, δεν προσθέτονται: ${Array(n).fill(k).join(' · ')} = ${v}.` : x === v * k ? `Τόσες είναι οι λέξεις με μήκος ${n + 1}. Με μήκος ${n} είναι ${v}.` : x === v / k ? `Τόσες είναι οι λέξεις με μήκος ${n - 1}. Κάθε γράμμα παραπάνω δίνει ${k} φορές περισσότερες, άρα ${v}.` : `Κάθε θέση έχει ${num(k, 'f')} επιλογές, και οι θέσεις είναι ${n}. Άρα ${Array(n).fill(k).join(' · ')} = ${v}.`]) });
};
const upToN = r => { const n = 2 + r.int(4), v = 2 ** (n + 1) - 1, sum = Array.from({ length: n + 1 }, (_, i) => 2 ** i).join(' + ');
  return choice(r, { ask: `Πόσες λέξεις από a και b έχουν μήκος το πολύ ${n}; Μετράει και η ε.`, order: true, right: [String(v), `Για κάθε μήκος από 0 ως ${n} προσθέτεις πόσες υπάρχουν: ${sum} = ${v}.`],
    wrong: [[2 ** n, `Τόσες έχουν μήκος ακριβώς ${n}. Λείπουν οι πιο κοντές: ${sum} = ${v}.`], [v - 1, `Ξέχασες την ε, που έχει μήκος 0. ${sum} = ${v}.`], [v + 1, `Τόσες έχουν μήκος ακριβώς ${n + 1}. Εδώ θέλουμε ως ${n}: ${sum} = ${v}.`], [2 * n + 1, `Σε κάθε μήκος οι λέξεις διπλασιάζονται, δεν αυξάνονται κατά δύο: ${sum} = ${v}.`]].map(([k, t]) => [String(k), t]) });
};
const follows = r => { const S = r.of(ALPHABETS), k = 3 + r.int(S.length === 3 ? 30 : 50), w = nth(S, k), good = nth(S, k + 1);
  return choice(r, { hand: 'word', ask: `Γράφουμε όλες τις λέξεις πάνω από το {${S.join(', ')}} στη σειρά: πρώτα οι πιο κοντές, και στο ίδιο μήκος αλφαβητικά. Ποια έρχεται αμέσως μετά την ${w};`, right: [good, `Μετά την ${w} δεν χωράει καμία άλλη πριν από την ${good}.`],
    wrong: [w + S[0], S[0].repeat(w.length + 1), nth(S, k + 2), nth(S, k - 1), nth(S, k + S.length)].filter(x => x && x !== good).map(x => [x, index(S, x) < k ? `Η ${x} έρχεται πριν από την ${w}, όχι μετά.` : `Η ${x} έρχεται πιο μετά. Πριν από αυτήν είναι η ${good}.`]) });
};
const starClaims = claim([
  { s: 'Η ε ανήκει στο {a, b}*.', ok: ['Σωστό: είναι η λέξη με μηδέν γράμματα.', 'Το {a, b}* έχει κάθε λέξη με όσα a και b θέλεις, και μηδέν γράμματα.'], no: [['Λάθος: η ε δεν είναι γράμμα του {a, b}.', 'Η ε δεν είναι γράμμα, είναι λέξη. Το {a, b}* έχει μέσα λέξεις, και η ε είναι η λέξη χωρίς γράμματα.'], ['Λάθος: η ε ανήκει μόνο στο ∅*.', 'Και το ∅* και το {a, b}* έχουν μέσα την ε. Κάθε γλώσσα με αστέρι την έχει.']] },
  { s: 'Στο {a, b}* υπάρχει μία λέξη με άπειρα a.', ok: ['Λάθος: κάθε λέξη κάπου τελειώνει.', 'Το {a, b}* έχει άπειρες λέξεις, αλλά καθεμία έχει πεπερασμένο μήκος.'], no: [['Σωστό: το * επιτρέπει άπειρες επαναλήψεις.', 'Το * σημαίνει όσες φορές θέλεις, αλλά κάθε φορά έναν αριθμό: 0, 1, 2 και συνεχίζει. Ποτέ άπειρες.'], ['Σωστό: το {a, b}* είναι άπειρο.', 'Άπειρες είναι οι λέξεις του σε πλήθος. Καμία λέξη δεν έχει άπειρο μήκος.']] },
  { s: 'Αν το Σ είναι πεπερασμένο, τότε και το Σ* είναι πεπερασμένο.', ok: ['Λάθος: με Σ = {a} έχει τις ε, a, aa, aaa, …', 'Και με ένα μόνο γράμμα βγαίνει μία λέξη για κάθε μήκος, άρα άπειρες λέξεις.'], no: [['Σωστό: τα γράμματα είναι λίγα, άρα και οι λέξεις.', 'Τα γράμματα είναι λίγα, αλλά το μήκος μεγαλώνει όσο θέλεις. Από το a βγαίνουν ήδη a, aa, aaa, …'], ['Σωστό: κάθε λέξη έχει πεπερασμένο μήκος.', 'Κάθε λέξη έχει πεπερασμένο μήκος, αλλά οι λέξεις είναι άπειρες σε πλήθος.']] },
  { s: 'Η abc ανήκει στο {a, b}*.', ok: ['Λάθος: το c δεν είναι στο αλφάβητο.', 'Οι λέξεις του {a, b}* έχουν μόνο a και b.'], no: [['Σωστό: το {a, b}* έχει μέσα όλες τις λέξεις.', 'Έχει όλες τις λέξεις που γράφονται με a και b. Η abc έχει και c.'], ['Σωστό: αρχίζει με a και b.', 'Πρέπει κάθε γράμμα της λέξης να είναι a ή b, όχι μόνο τα πρώτα.']] }
]);

/* ---------- Equations ---------- */
const side = t => t.replace(/X'/g, 'xᴿ').replace(/X/g, 'x') || 'ε', EQ = new Map();
/** What the theory says of an equation, each asked once. */
const solve = (l, r) => { const k = `${l}=${r}`; if (!EQ.has(k)) EQ.set(k, finitelyMany(l, r, ['a', 'b'], 6)); return EQ.get(k); };
const equation = (r, { back = false, most = 2, twice = false }) => {
  const X = () => back && r.yes(.6) ? "X'" : 'X', bit = () => spell(r, r.int(most + 1));
  if (twice) return [0, 0].map(() => bit() + X() + bit() + X());
  /* The same letters on both sides, often: otherwise counting them answers everything. */
  const one = bit() + bit(), two = r.yes(.75) ? r.of([one, r.mix([...one]).join('')]) : bit() + bit(), cut = w => { const i = r.int(w.length + 1); return w.slice(0, i) + X() + w.slice(i); };
  return [cut(one), cut(two)];
};
const shown = (l, r) => ({ kind: 'equation', left: side(l), right: side(r), text: `${side(l)} = ${side(r)}` });
const loose = t => t.replace(/X'?/g, '');
const both = (l, r, x) => `Με x = ${ε(x)} το αριστερό μέλος γίνεται ${ε(put(l, x))} και το δεξί ${ε(put(r, x))}`;
const put = (t, x) => t.replace(/X'?/g, X => X === 'X' ? x : reverse(x)), holds = (l, r, x) => put(l, x) === put(r, x);
const none = (l, r, v) => { if (v.why === 'count') return `Χωρίς τα x, το αριστερό μέλος έχει ${v.left} ${v.symbol} και το δεξί ${v.right}. Τα x δίνουν τα ίδια και στις δύο πλευρές, άρα τα μέλη δεν βγαίνουν ποτέ ίσα.`;
  return v.why === 'clash' && !v.from ? `Τα δύο μέλη ${v.at < 0 ? 'τελειώνουν' : 'αρχίζουν'} πάντα με διαφορετικό γράμμα, άρα δεν βγαίνουν ποτέ ίσα.` : 'Καμία λέξη δεν κάνει τα δύο μέλη ίσα: με την ε διαφέρουν, και με κάθε άλλη δεν ταιριάζουν τα γράμματα στις άκρες.'; };
const total = v => v.verdict === 'none' ? 0 : v.verdict === 'infinite' ? Infinity : v.solutions.length;
/** Throws until the equation has as many solutions as were wished for, so that the answers come about equally often. */
const wished = (r, how, good) => { for (let i = 0; i < 80; i++) { const [l, k] = equation(r, how), v = l === k || !loose(l + k) ? null : solve(l, k); if (v && good(v, l, k)) return [l, k, v]; } return null; };
/** He writes a solution, or says that there is none. one: a solution, null where there is none. */
const solving = (l, k, one, truth, { ask = 'Φτιάξε μια λέξη x, από a και b, που κάνει τα δύο μέλη ίσα. Αν δεν υπάρχει καμία, πάτα «Δεν υπάρχει».', min = 0 } = {}) => {
  const ok = a => a !== NONE && read(a).length >= min && holds(l, k, read(a));
  return { kind: 'write', ask, tiles: ['a', 'b'], max: 10, none: 'Δεν υπάρχει', best: one === null ? NONE : read(one), check: a => one === null ? a === NONE : ok(a),
    why: a => a === NONE ? one === null ? truth : `Υπάρχει λύση. ${both(l, k, read(one))}.` : read(a).length < min ? 'Θέλουμε μια λέξη που έχει τουλάχιστον ένα γράμμα.' : `${both(l, k, read(a))}. ${ok(a) ? `Είναι ίσα. ${truth}` : 'Δεν είναι ίσα.'}` };
};
const howManySolutions = (r, how) => {
  const n = r.of([0, 0, 1, Infinity, Infinity]), e = wished(r, how, v => total(v) === n);
  if (!e) return null;
  const [l, k, v] = e;
  const say = { 0: 'Καμία', 1: 'Ακριβώς μία', 2: 'Ακριβώς δύο', Infinity: 'Άπειρες' }, some = n === Infinity ? ALL6.filter(x => holds(l, k, x)).slice(0, 3) : [];
  const truth = n === 0 ? none(l, k, v) : n === 1 ? `Μόνο η x = ${ε(v.solutions[0].X)} κάνει τα δύο μέλη ίσα.` : `Λύσεις είναι οι ${some.map(ε).join(', ')}, και συνεχίζουν έτσι χωρίς τέλος.`;
  if (n === Infinity && some.length < 2) return null;
  const why = m => m === n ? truth : n === 0 ? `Δεν υπάρχει ${m === 1 ? 'ούτε μία λύση' : 'καμία λύση'}. ${truth}` : m === 0 ? `Υπάρχει λύση. ${both(l, k, n === 1 ? v.solutions[0].X : some[0])}.` : n === 1 ? `${truth} ${v.why === 'clash' ? 'Για κάθε άλλη λέξη χαλάνε τα γράμματα στις άκρες.' : 'Καμία άλλη λέξη δεν κάνει.'}` : truth;
  return choice(r, { hand: solving(l, k, n ? ε(n === 1 ? v.solutions[0].X : some[0]) : null, truth), ask: 'Στην εξίσωση το x είναι μια λέξη από a και b, η ίδια όπου κι αν γράφεται. Πόσες λύσεις έχει;', show: shown(l, k), right: [say[n], why(n)], wrong: [0, 1, 2, Infinity].filter(m => m !== n).map(m => [say[m], why(m)]) });
};
const findSolution = (r, how, min = 0) => {
  const [l, k] = equation(r, how); if (l === k || !loose(l + k)) return null;
  const good = ALL6.filter(x => x.length >= min && x.length < 5 && holds(l, k, x)); if (!good.length) return null;
  const x = r.of(good), bad = r.mix(ALL6.filter(y => y.length < 5 && !holds(l, k, y))).sort((a, b) => Math.abs(a.length - x.length) - Math.abs(b.length - x.length)).slice(0, 3);
  if (bad.length < 3) return null;
  return choice(r, { hand: making({ ask: 'Φτιάξε μια λέξη που λύνει την εξίσωση. Όπου γράφει x βάζεις την ίδια λέξη.', min, best: x, inside: y => holds(l, k, y), say: y => `${both(l, k, y)}. ${holds(l, k, y) ? 'Είναι ίσα.' : 'Δεν είναι ίσα.'}` }), ask: 'Ποια λέξη λύνει την εξίσωση; Όπου γράφει x βάζεις την ίδια λέξη.', show: shown(l, k), right: [ε(x), `${both(l, k, x)}. Είναι ίσα.`], wrong: bad.map(y => [ε(y), `${both(l, k, y)}. Δεν είναι ίσα.`]) });
};
const writeSolution = (r, how) => {
  const [l, k] = equation(r, how); if (l === k || !loose(l + k)) return null;
  const good = ALL6.filter(x => holds(l, k, x)); if (!good.length || holds(l, k, '')) return null;
  const read = a => a === 'ε' ? '' : String(a ?? '').trim(), fits = w => /^[ab]{0,200}$/.test(w);
  return open({ wants: 'word', best: ε(good[0]), ask: 'Γράψε μια λέξη x, από a και b, που κάνει τα δύο μέλη ίσα.', show: shown(l, k), check: a => fits(read(a)) && holds(l, k, read(a)),
    why: a => !fits(read(a)) ? 'Η x πρέπει να έχει μόνο τα γράμματα a και b.' : `${both(l, k, read(a))}. ${holds(l, k, read(a)) ? 'Είναι ίσα.' : 'Δεν είναι ίσα.'}` });
};
/* u x v = vᴿ xᴿ uᴿ asks only that u x v is a palindrome. */
const hidden = (r, n) => { const u = spell(r, r.int(n + 1)), v = spell(r, r.int(n + 1)); return !u && !v || u === reverse(v) ? null : [u + 'X' + v, reverse(v) + "X'" + reverse(u), u + 'x' + v, u, v]; };
const hiddenMeaning = r => { const h = hidden(r, 2); if (!h) return null; const [l, k, w, u, v] = h, pal = x => x === reverse(x);
  const bad = [['Η x να είναι παλίνδρομο', x => pal(x)], ['Τίποτα: ισχύει για κάθε x', () => true], ['Κάτι που καμία λέξη δεν έχει', () => false], [`Η ${v}x${u} να είναι παλίνδρομο`, x => pal(v + x + u)], [`Η x να τελειώνει σε ${u || v}`, x => x.endsWith(u || v)]]
    .filter(([, f]) => ALL6.some(x => f(x) !== pal(u + x + v)));
  const one = ALL6.find(x => x && holds(l, k, x));
  return choice(r, { hand: one && making({ ask: 'Το δεξί μέλος είναι το αριστερό γραμμένο ανάποδα. Φτιάξε μια λέξη x, με τουλάχιστον ένα γράμμα, που κάνει τα δύο μέλη ίσα.', min: 1, best: one, inside: x => holds(l, k, x), say: x => `Τότε το αριστερό μέλος είναι ${u + x + v}, που ανάποδα διαβάζεται ${reverse(u + x + v)}. ${holds(l, k, x) ? `Η εξίσωση ζητάει η ${w} να είναι παλίνδρομο.` : 'Δεν είναι παλίνδρομο.'}` }), ask: 'Γύρισε ανάποδα το αριστερό μέλος και σύγκρινέ το με το δεξί. Τι ζητάει η εξίσωση από τη x;', show: shown(l, k), right: [`Η ${w} να είναι παλίνδρομο`, `Το δεξί μέλος είναι το αριστερό γραμμένο ανάποδα. Άρα η εξίσωση λέει ότι η ${w} διαβάζεται ίδια και από τις δύο μεριές.`],
    wrong: bad.map(([t, f]) => { const x = ALL6.find(y => f(y) !== pal(u + y + v)); return [t, `${both(l, k, x)}, άρα ${pal(u + x + v) ? 'είναι λύση' : 'δεν είναι λύση'}.`]; }) });
};
const hiddenSolution = min => r => { const h = hidden(r, 2); if (!h) return null; const [l, k, , u, v] = h, good = ALL6.filter(x => x.length >= min && x.length < 5 && holds(l, k, x)); if (!good.length) return null;
  const x = r.of(good), bad = r.mix(ALL6.filter(y => y.length >= min && y.length < 5 && !holds(l, k, y))).slice(0, 3);
  return choice(r, { hand: making({ ask: 'Φτιάξε μια λέξη που λύνει την εξίσωση. Το δεξί μέλος είναι το αριστερό γραμμένο ανάποδα, άρα ψάχνεις παλίνδρομο.', min, best: x, inside: y => holds(l, k, y), say: y => `Τότε το αριστερό μέλος είναι ${u + y + v}, που ανάποδα διαβάζεται ${reverse(u + y + v)}. ${holds(l, k, y) ? 'Είναι παλίνδρομο.' : 'Δεν είναι παλίνδρομο.'}` }), ask: 'Ποια λέξη λύνει την εξίσωση; Το δεξί μέλος είναι το αριστερό γραμμένο ανάποδα, άρα ψάχνεις παλίνδρομο.', show: shown(l, k), right: [ε(x), `Τότε το αριστερό μέλος είναι ${u + x + v}, που διαβάζεται ίδιο και ανάποδα.`], wrong: bad.map(y => [ε(y), `Τότε το αριστερό μέλος είναι ${u + y + v}, που ανάποδα διαβάζεται ${reverse(u + y + v)}. Δεν είναι παλίνδρομο.`]) });
};
/* Only ε solves it, or not: the ends of the word decide. */
const onlyEmpty = (r, most) => {
  const alone = r.yes(.55), e = wished(r, { back: true, most }, (v, l, k) => total(v) === (alone ? 1 : Infinity) && holds(l, k, '')); if (!e) return null;
  const [l, k, v] = e;
  const more = ALL6.filter(x => x && holds(l, k, x)).slice(0, 2); if (!alone && more.length < 2) return null;
  const x = r.of(['a', 'b', 'ab', 'ba']), fail = ALL6.find(y => y && !holds(l, k, y));
  const truth = alone ? 'Μόνο η ε είναι λύση: για κάθε άλλη x τα δύο μέλη έχουν κάπου διαφορετικό γράμμα.' : `Λύσεις είναι και οι ${more.join(', ')}, και συνεχίζουν χωρίς τέλος.`;
  return choice(r, { hand: solving(l, k, alone ? null : more[0], truth, { min: 1, ask: 'Με x = ε η εξίσωση ισχύει. Φτιάξε μια άλλη λέξη που τη λύνει. Αν δεν υπάρχει καμία, πάτα «Δεν υπάρχει».' }), ask: 'Με x = ε η εξίσωση ισχύει. Τι γίνεται με τις άλλες λέξεις;', show: shown(l, k),
    right: alone ? ['Καμία άλλη δεν είναι λύση', v.why === 'clash' && v.from ? `Αν η x έχει γράμματα, το ${v.at === 0 ? 'πρώτο' : v.at === -1 ? 'τελευταίο' : `${v.at < 0 ? -v.at + 'ο από το τέλος' : v.at + 1 + 'ο'}`} γράμμα της θα έπρεπε να είναι και ${v.letters.join(' και ')}. Δεν γίνεται.` : 'Για κάθε άλλη x τα δύο μέλη έχουν κάπου διαφορετικό γράμμα.'] : ['Λύνουν και άλλες, άπειρες', `Λύσεις είναι και οι ${more.join(', ')}, και συνεχίζουν χωρίς τέλος.`],
    wrong: [alone ? ['Λύνουν και άλλες, άπειρες', `${both(l, k, x)}. Δεν είναι ίσα, και το ίδιο συμβαίνει με κάθε λέξη που έχει γράμματα.`] : ['Καμία άλλη δεν είναι λύση', `Υπάρχει κι άλλη. ${both(l, k, more[0])}.`],
      ['Κάθε λέξη είναι λύση', `${both(l, k, fail)}. Δεν είναι ίσα.`],
      [`Λύνει μόνο μία ακόμα, η ${x}`, holds(l, k, x) ? `Η ${x} είναι λύση, αλλά δεν είναι η μόνη: λύση είναι και η ${more.find(y => y !== x)}.` : `${both(l, k, x)}. Δεν είναι ίσα.`]] });
};

/* ---------- Pieces, words, ε ---------- */
const part = r => { const [x, y, z] = [spell(r, 1 + r.int(2)), spell(r, 1 + r.int(2)), spell(r, 1 + r.int(2))], w = x + y + z;
  const at = [x.length, x.length + y.length], cutBy = a => [w.slice(0, a[0]), w.slice(a[0], a[1]), w.slice(a[1])], hand = { kind: 'cut', word: w, names: ['x', 'y', 'z'], ask: `Κόψε τη λέξη w = ${w} σε τρία κομμάτια, w = xyz, ώστε x = ${x} και z = ${z}.`, best: at, check: a => a?.join() === at.join(), why: a => a?.join() === at.join() ? `Στη μέση μένει το y = ${y}.` : `Τώρα είναι x = ${ε(cutBy(a)[0])} και z = ${ε(cutBy(a)[2])}. Θέλουμε x = ${x} και z = ${z}.` };
  return choice(r, { hand, ask: `Κόβουμε τη λέξη w = ${w} σε τρία κομμάτια, w = xyz. Αν x = ${x} και z = ${z}, ποιο είναι το y;`, right: [y, `Αν βγάλεις από την αρχή το ${x} και από το τέλος το ${z}, μένει ${y}.`],
    wrong: [reverse(y), y + z, x + y, y + 'a', y + 'b', other(y[0]) + y.slice(1), y.slice(1)].filter(t => t !== y).map(t => [ε(t), `Τότε xyz = ${x + t + z}, και όχι ${w}.`]) });
};
const occurrences = r => { const p = r.of([...pairs, 'aba', 'bab', 'a', 'b']), w = spell(r, 5 + r.int(2)), n = count(w, p); if (!n && r.yes(.7)) return null;
  return choice(r, { ask: `Σε πόσες θέσεις της λέξης ${w} βρίσκεται η ${p}, με τα γράμματά της κολλητά;`, order: true, right: [String(n), `Ξεκινώντας από κάθε θέση, η ${p} βρίσκεται ${n === 1 ? 'μία φορά' : `${n} φορές`}. Μετράνε και όσες πατάνε η μία πάνω στην άλλη.`],
    wrong: near(n).map(k => [String(k), k < n ? `Υπάρχουν κι άλλες. Κοίτα κάθε θέση χωριστά: δύο εμφανίσεις μπορούν να έχουν κοινό γράμμα. Το σωστό είναι ${n}.` : `Μέτρησες και θέσεις όπου τα γράμματα δεν είναι ακριβώς ${p} και κολλητά. Το σωστό είναι ${n}.`]) });
};
const cuts = r => { const n = 3 + r.int(5), w = spell(r, n);
  return choice(r, { ask: `Με πόσους τρόπους γράφεται η λέξη ${w} ως xy; Επιτρέπεται το x ή το y να είναι η ε.`, order: true, right: [String(n + 1), `Μπορείς να κόψεις πριν από το πρώτο γράμμα, μετά το τελευταίο, και σε κάθε θέση ανάμεσα: ${n + 1} τρόποι.`],
    wrong: [[n, `Ξέχασες έναν. Και το x = ε και το y = ε μετράνε, άρα είναι ${n + 1}.`], [n - 1, `Τόσοι είναι αν κανένα κομμάτι δεν είναι η ε. Εδώ επιτρέπεται, άρα είναι ${n + 1}.`], [n + 2, `Οι θέσεις για το κόψιμο είναι ${n + 1}: μία πριν από κάθε γράμμα και μία στο τέλος.`], [2 * n, `Κάθε κόψιμο είναι μία θέση μέσα στη λέξη, και οι θέσεις είναι ${n + 1}.`]].map(([k, t]) => [String(k), t]) });
};
const legalCuts = r => { const p = 2 + r.int(3), w = spell(r, p + 1 + r.int(3)), n = splits(w, p).length;
  const k = 1 + r.int(p), fine = a => a[1] - a[0] === k && a[1] <= p, hand = { kind: 'cut', word: w, names: ['x', 'y', 'z'], ask: `Κόψε τη λέξη σε xyz ώστε |xy| ≤ ${p}, και το y να έχει ${k === 1 ? 'ένα γράμμα' : `${num(k)} γράμματα`}.`, best: [0, k], check: fine, why: a => { const n = a[1], m = a[1] - a[0]; return fine(a) ? `Το xy έχει ${n === 1 ? 'ένα γράμμα' : `${num(n)} γράμματα`}, άρα |xy| ≤ ${p}, και y ≠ ε.` : m !== k ? `Το y έχει τώρα ${m === 1 ? 'ένα γράμμα' : `${num(m)} γράμματα`}. Θέλουμε ${num(k)}.` : `Το xy έχει ${num(n)} γράμματα, και επιτρέπονται το πολύ ${num(p)}.`; } };
  return choice(r, { hand, ask: `Κόβουμε τη λέξη ${w} σε xyz, με y ≠ ε και |xy| ≤ ${p}. Πόσα διαφορετικά κοψίματα υπάρχουν;`, order: true, right: [String(n), `Το xy έχει από 1 ως ${p} γράμματα. Όταν έχει k γράμματα, το y μπορεί να έχει 1 ως k. Σύνολο ${Array.from({ length: p }, (_, i) => i + 1).join(' + ')} = ${n}.`],
    wrong: near(n, [p, p + 1, n + p + 1], 1).map(k => [String(k), k === p ? `Τόσα μήκη μπορεί να έχει το xy. Για κάθε μήκος υπάρχουν και διαφορετικά y, άρα βγαίνουν ${n}.` : k === n + p + 1 ? `Μέτρησες και τα κοψίματα με y = ε. Δεν επιτρέπονται, άρα μένουν ${n}.` : `Μέτρα για κάθε μήκος του xy πόσα y γίνονται: ${Array.from({ length: p }, (_, i) => i + 1).join(' + ')} = ${n}.`]) });
};
const glue = r => { const x = spell(r, 1 + r.int(3)), y = spell(r, 1 + r.int(3)); if (x + y === y + x) return null;
  return choice(r, { hand: 'word', ask: `Αν x = ${x} και y = ${y}, ποια λέξη είναι η xy;`, right: [x + y, `Γράφεις πρώτα τη x και κολλητά πίσω της τη y: ${x + y}.`],
    wrong: [[y + x, `Αυτή είναι η yx. Στην xy έρχεται πρώτα η x, άρα ${x + y}.`], [reverse(x + y), `Στην παράθεση τα γράμματα δεν γυρίζουν ανάποδα. Βγαίνει ${x + y}.`], [x + x + y, `Εδώ η x γράφτηκε δύο φορές. Η xy έχει τη x μία φορά: ${x + y}.`], [x + y + y, `Εδώ η y γράφτηκε δύο φορές. Η xy έχει τη y μία φορά: ${x + y}.`]].filter(([w]) => w !== x + y) });
};
const measure = r => { const x = spell(r, 1 + r.int(4)), y = spell(r, 1 + r.int(4)), [t, i, j] = r.of([['xyx', 2, 1], ['xxy', 2, 1], ['yxy', 1, 2], ['xyyx', 2, 2], ['yyyx', 1, 3]]), n = i * x.length + j * y.length;
  return choice(r, { ask: `Αν x = ${x} και y = ${y}, πόσο είναι το |${t}|, δηλαδή πόσα γράμματα έχει η ${t};`, order: true, right: [String(n), `Η x έχει ${x.length} και η y ${y.length}. Η x μπαίνει ${i === 1 ? 'μία φορά' : `${i} φορές`} και η y ${j === 1 ? 'μία' : j}, άρα ${n}.`],
    wrong: near(n, [t.length, x.length + y.length], 1).map(k => [String(k), k === t.length ? `Τα x και y δεν είναι γράμματα. Είναι ονόματα για ολόκληρες λέξεις, άρα μετράς τα γράμματα που έχουν μέσα: ${n}.` : k === x.length + y.length ? `Τόσα έχει η xy. Εδώ κάποια λέξη μπαίνει πάνω από μία φορά, άρα ${n}.` : `Βάλε στη θέση του x και του y τις λέξεις και μέτρα: βγαίνουν ${n} γράμματα.`]) });
};
const commute = r => oneWordPair(r);
function oneWordPair(r) {
  const same = ([x, y]) => x + y === y + x, some = Array.from({ length: 60 }, () => [spell(r, 1 + r.int(3)), spell(r, 1 + r.int(4))]).filter(([x, y]) => x !== y), yes = some.filter(same), no = some.filter(p => !same(p)); if (!yes.length) return null;
  const t = ([x, y]) => `x = ${x}, y = ${y}`, w = ([x, y]) => `xy = ${x + y} και yx = ${y + x}.`;
  const [X, Y] = yes[0], swaps = y => X + y === y + X;
  return choice(r, { hand: { kind: 'write', tiles: ['a', 'b'], max: 10, best: Y, ask: `Έστω x = ${X}. Φτιάξε μια άλλη λέξη y, όχι την ε, ώστε xy = yx.`, check: a => !!read(a) && read(a) !== X && swaps(read(a)), why: a => !read(a) || read(a) === X ? 'Θέλουμε μια λέξη y που δεν είναι ούτε η ε ούτε η ίδια η x.' : `${w([X, read(a)])} ${swaps(read(a)) ? 'Είναι η ίδια λέξη.' : 'Δεν είναι ίδιες.'}` }, ask: 'Η σειρά στην παράθεση συνήθως μετράει. Για ποιες από αυτές τις λέξεις ισχύει όμως xy = yx;', right: [t(yes[0]), `${w(yes[0])} Είναι η ίδια λέξη.`], wrong: no.slice(0, 6).map(p => [t(p), `${w(p)} Δεν είναι ίδιες.`]) });
}
const powers = r => { const x = spell(r, 1), y = other(x), n = 2 + r.int(3), good = (x + y).repeat(n);
  const [t, v] = r.of([[`(${x}${y})^${n}`, good], [`${x}${y}^${n}`, x + y.repeat(n)], [`${x}^${n}${y}`, x.repeat(n) + y]]);
  return choice(r, { hand: 'word', ask: `Ποια λέξη είναι η ${t};`, right: [v, t[0] === '(' ? `Επαναλαμβάνεται ό,τι είναι μέσα στην παρένθεση, ${n} φορές.` : `Χωρίς παρένθεση ο εκθέτης πιάνει μόνο το γράμμα που ακουμπάει: ${v}.`],
    wrong: [good, x + y.repeat(n), x.repeat(n) + y, x.repeat(n) + y.repeat(n), x + y].filter(w => w !== v).map(w => [w, t[0] === '(' ? `Η παρένθεση πιάνει ολόκληρο το ${x}${y}. Το γράφεις ${n} φορές στη σειρά: ${v}.` : `Ο εκθέτης ${n} πιάνει μόνο το γράμμα που ακουμπάει, και μόνο εκείνο επαναλαμβάνεται: ${v}.`]) });
};
const emptyLength = r => { const x = spell(r, 1 + r.int(3)), y = spell(r, 1 + r.int(2)), t = r.of([[`${x} ◦ ε`, x], [`ε ◦ ${x} ◦ ε`, x], [`${x} ◦ ε ◦ ${y}`, x + y], [`(${x})^0 ◦ ${y}`, y], [`ε ◦ ε`, '']]), n = t[1].length;
  return choice(r, { ask: `Πόσα γράμματα έχει η λέξη ${t[0]};`, order: true, right: [String(n), `Η ε δεν έχει κανένα γράμμα, και όπου την κολλήσεις δεν αλλάζει τίποτα. Μένει η ${ε(t[1])}, με μήκος ${n}.`],
    wrong: [n + 1, n + 2, n + 3, n - 1, x.length + y.length].filter(k => k !== n && k >= 0).map(k => [String(k), k > n ? `Η ε δεν είναι γράμμα, είναι η λέξη με μήκος 0. Μένει η ${ε(t[1])}, με μήκος ${n}.` : `Μέτρησε τα γράμματα που μένουν όταν βγάλεις την ε: η ${ε(t[1])} έχει ${n}.`]) });
};
const emptyClaims = claim([
  { s: 'Το ∅ και το {ε} είναι η ίδια γλώσσα.', ok: ['Λάθος: το {ε} έχει μία λέξη, το ∅ καμία.', 'Η ε είναι λέξη. Μια γλώσσα που την έχει μέσα δεν είναι κενή.'], no: [['Σωστό: και στα δύο δεν υπάρχει τίποτα.', 'Στο {ε} υπάρχει μία λέξη, η ε. Στο ∅ δεν υπάρχει καμία.'], ['Σωστό: η ε έχει μήκος 0.', 'Μήκος 0 έχει η λέξη. Η γλώσσα {ε} έχει πλήθος 1.']] },
  { s: 'Ένα αυτόματο δέχεται την ε ακριβώς όταν η αρχική του κατάσταση είναι και τελική.', ok: ['Σωστό: με την ε δεν παίρνει κανένα βέλος.', 'Μένει στην αρχική. Άρα τη δέχεται μόνο αν εκείνη είναι τελική.'], no: [['Λάθος: χρειάζεται ένα βέλος με ε.', 'Αυτό το αυτόματο έχει βέλη μόνο με γράμματα. Με την ε απλώς μένει στην αρχική.'], ['Λάθος: η ε δεν είναι λέξη.', 'Η ε είναι λέξη, αυτή με μηδέν γράμματα. Το αυτόματο απαντά και σε αυτήν.']] },
  { s: 'Κάθε γλώσσα έχει μέσα την ε.', ok: ['Λάθος: η {a, ab} δεν την έχει.', 'Μια γλώσσα έχει ακριβώς όσες λέξεις της βάλεις. Η ε δεν μπαίνει μόνη της.'], no: [['Σωστό: η ε υπάρχει μέσα σε κάθε λέξη.', 'Μέσα στη γλώσσα πρέπει να είναι η ίδια η ε, σαν ξεχωριστή λέξη. Στην {a, ab} δεν είναι.'], ['Σωστό: το ∅ είναι υποσύνολο κάθε συνόλου.', 'Αυτό ισχύει για το ∅. Η ε είναι στοιχείο, και πρέπει να ελέγξεις αν είναι μέσα.']] },
  { s: 'Η ε ανήκει στη γλώσσα {aⁿbⁿ | n ≥ 0}.', ok: ['Σωστό: βγαίνει με n = 0.', 'Με n = 0 γράφεις μηδέν a και μηδέν b, δηλαδή την ε.'], no: [['Λάθος: κάθε λέξη της έχει ένα a.', 'Από n = 1 και πάνω έχει. Με n = 0 δεν έχει κανένα γράμμα, και το 0 επιτρέπεται.'], ['Λάθος: το 0 δεν είναι φυσικός αριθμός.', 'Εδώ γράφει καθαρά n ≥ 0, και στο μάθημα το ℕ αρχίζει από το 0.']] }
]);

const small = list => `{${list.map(ε).join(', ')}}`;
const describe = r => { const A = draw(r, 1 + r.int(2)), family = [draw(r, 1), draw(r, 2), draw(r, 1), draw(r, 2)], len = 2 + r.int(2), of = o => ALL6.filter(w => w.length <= len && o.has(w)), mine = of(A);
  if (mine.length < 2 || mine.length > 7) return null;
  const others = family.filter(o => of(o).join() !== mine.join());
  return others.length < 3 ? null : choice(r, { ask: `Αυτές είναι όλες οι λέξεις της L με μήκος ως ${len}. Ποιος κανόνας τις δίνει;`, show: { kind: 'words', words: mine, text: small(mine) }, right: [`Όσες ${A.all}`, `Κάθε λέξη της λίστας ${A.is}, και καμία τέτοια λέξη δεν λείπει.`],
    wrong: others.map(o => { const w = ALL6.find(x => x.length <= len && o.has(x) !== A.has(x)); return [`Όσες ${o.all}`, o.has(w) ? `Η ${ε(w)} ${o.is}, αλλά δεν είναι στη λίστα.` : `Η ${ε(w)} είναι στη λίστα, αλλά ${o.isnt}.`]; }) });
};
const starters = r => r.of([atmost, atleast, exactly])(letter(r), 1 + r.int(2));

/* Most points first, as in docs/adventure.md. */
export default {
  'dfa-pattern': [
    r => arrow(r, r.of([ends, has])(spell(r, 1 + r.int(2))), { means: true }),
    mixed(r => arrow(r, r.of([ends, has, hasnt])(spell(r, 2))), r => { const p = r.of(pairs), l = patterns(p); return which(r, r.of(l), l); }),
    mixed(r => { const p = spell(r, 3), A = r.of([ends, has, hasnt])(p); return arrow(r, A, { which: ([q, , t]) => +t[1] <= +q[1] && +q[1] }); }, r => { const p = spell(r, 3); return apart(r, r.of([ends, has])(p), r.of([ends, has, starts])(r.yes() ? p : spell(r, 2))); })
  ],
  'reverse-word': [mixed(r => mirror(r, 3 + r.int(2)), palindrome), glueBack, turned],
  'dfa-design': [
    r => arrow(r, r.of([starters, () => after(letter(r)), () => order(letter(r)), () => starts(spell(r, 1 + r.int(2)))])(r), { means: true }),
    mixed(r => finals(r, r.of([starters, () => before(letter(r)), () => order(letter(r)), () => after(letter(r))])(r)), r => arrow(r, r.of([() => before(letter(r)), () => after(letter(r)), () => order(letter(r)), () => atmost(letter(r), 2)])())),
    mixed(r => smallest(r, draw(r, 2 + r.int(2))), r => apart(r, r.of([after, before, order])(letter(r)), r.of([after, before, order])(letter(r))))
  ],
  'dfa-two-things': [r => arrow(r, grid(r), { means: true }), mixed(r => finals(r, grid(r)), r => arrow(r, grid(r))), mixed(r => arrow(r, grid(r, 3)), r => finals(r, two(atmost(letter(r), 1), mod('b', 2, r.int(2)))), r => smallest(r, grid(r)))],
  'equation-answer': [r => howManySolutions(r, { most: 1 }), r => howManySolutions(r, { most: 2 }), mixed(r => howManySolutions(r, { most: 3 }), r => howManySolutions(r, { most: 2, back: true }), r => howManySolutions(r, { most: 1, twice: true }))],
  'sigma-star': [mixed(howMany, starClaims), follows, mixed(upToN, starClaims, follows)],
  'dfa-remainder': [r => arrow(r, r.of([() => mod(letter(r), 2 + r.int(2), 0), () => length(2 + r.int(2), 0)])(), { means: true }), mixed(r => { const x = letter(r), m = 3; return which(r, mod(x, m, r.int(m)), [0, 1, 2].flatMap(k => [mod(x, m, k), mod(other(x), m, k), length(m, k)])); }, r => finals(r, mod(letter(r), 3, r.int(3)))), r => arrow(r, r.of([() => mod(letter(r), 4 + r.int(2), r.int(4)), () => length(4 + r.int(2), r.int(4))])())],
  'dfa-count-product': [r => productWord(r, 2 + r.int(2)), mixed(r => product(r, 2), r => product(r, 3)), mixed(r => product(r, 4), r => product(r, 6), r => productWord(r, 4))],
  'dfa-digits': [r => digit(r, 2, 3 + r.int(2)), mixed(r => digit(r, 3, 2 + r.int(3)), r => digit(r, 10, 3 + 4 * r.int(2)), r => digit(r, 2, 5)), r => { const m = 3 + r.int(3); return arrow(r, digits(2, m, r.int(m))); }],
  'cut-word': [part, mixed(cuts, occurrences), legalCuts],
  word: [glue, measure, commute],
  language: [r => member(r, draw(r, 1), 4), r => member(r, draw(r, 2), 5), describe],
  'empty-word': [emptyLength, powers, emptyClaims],
  'word-equation': [r => findSolution(r, { most: 1 }), r => findSolution(r, { most: 2 }, 1), r => writeSolution(r, { most: 2, back: r.yes(.4) })],
  'dfa-run': [r => stops(r, draw(r, 1).machine, 2 + r.int(2)), r => taken(r, draw(r, 2), 5), r => apart(r, draw(r, 2), draw(r, 2))],
  'dfa-state-meaning': [r => meaning(r, draw(r, 1)), r => meaning(r, draw(r, 2)), r => meaning(r, draw(r, 3))],
  'hidden-palindrome': [hiddenMeaning, hiddenSolution(1), hiddenSolution(3)],
  'only-empty-solution': [r => onlyEmpty(r, 1), r => onlyEmpty(r, 2), r => onlyEmpty(r, 3)]
};
