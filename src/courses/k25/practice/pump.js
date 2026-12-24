/* The pumping theorem as exercises: cuts, words, lengths, patterns. The plain takes them (plain.js). Every cut and every winning word is tried
   by src/theory/pumping.js. */
import { beats, escape, pump, splits } from '../../../theory/pumping.js';
import { count, reverse } from '../../../theory/words.js';
import { loop, run } from '../../../theory/automata.js';
import { choice, near, num, ε } from './kit.js';
import { ALL6, oneWord } from './asks.js';
import { read } from './doing.js';
import { draw, name, seen, spell } from './langs.js';

const A = w => count(w, 'a'), B = w => count(w, 'b'), rowed = w => /^a*b*$/.test(w), half = w => w.slice(0, w.length / 2), double = w => w.length % 2 === 0 && half(w) + half(w) === w;
const language = (t, ...more) => ({ kind: 'language', language: t, text: [`L = ${t}`, ...more].join('\n') });
const upto = (n, f) => { for (let i = 0; i < n; i++) if (f(i)) return i; };

/* ---------- xyⁱz ---------- */
const cutShow = (w, c) => ({ kind: 'cut', word: w, parts: c, text: `w = ${w}\nx = ${ε(c.x)}, y = ${ε(c.y)}, z = ${ε(c.z)}` });
export const pumpWord = r => {
  const w = r.of(['aaabbb', 'aabb', 'ababab', 'aaab', 'aabaa', 'abbab']), c = r.of(splits(w, 3 + r.int(2))), i = r.of([0, 2, 3]), good = pump(c, i);
  const bad = [pump(c, 1), pump(c, i + 1), pump(c, i ? i - 1 : 2), c.x + c.y.repeat(i), c.y.repeat(i) + c.z, pump(c, 0)].filter(v => v !== good);
  return choice(r, {
    hand: 'word', ask: `Ποια λέξη είναι η xyⁱz για i = ${i};`, show: cutShow(w, c), right: [ε(good), i ? `Γράφεις το y ${i} φορές και αφήνεις τα x και z όπως είναι.` : 'Με i = 0 το y φεύγει και μένει η xz.'],
    wrong: bad.map(v => { const k = upto(5, j => pump(c, j) === v); return [ε(v), k !== undefined ? `Αυτή βγαίνει για i = ${k}. Για i = ${i} βγαίνει ${ε(good)}.` : `Λείπει ένα κομμάτι. Και το x και το z μένουν στη λέξη, άρα βγαίνει ${ε(good)}.`]; })
  });
};
export const PUMPED = [
  ['{aⁱbʲ | i ≤ j}', w => rowed(w) && A(w) <= B(w), 'aaabbb'], ['{aⁱbʲ | i ≥ j}', w => rowed(w) && A(w) >= B(w), 'aaabbb'], ['{aⁱbʲ | i < j}', w => rowed(w) && A(w) < B(w), 'aaabbbb'], ['{aⁱbʲ | i > j}', w => rowed(w) && A(w) > B(w), 'aaaabbb'],
  ['{aⁱbʲ | j ≤ 2i}', w => rowed(w) && B(w) <= 2 * A(w), 'aaabbbbbb'], ['{aⁱbʲ | i ≤ 2j}', w => rowed(w) && A(w) <= 2 * B(w), 'aaaabb'], ['{aⁿ | n = 1, 2, 4, 8, …}', w => w.length > 0 && Number.isInteger(Math.log2(w.length)), 'aaaa']
];
export const pumpOut = r => {
  const [t, inside, w] = r.of(PUMPED), c = r.of(splits(w, 3)), stays = i => inside(pump(c, i)), out = [0, 1, 2, 3].filter(i => !stays(i)), want = r.yes(.7), stay = [0, 1, 2, 3].filter(stays);
  const [one, rest] = want ? [out, stay] : [stay.filter(i => i !== 1), out], say = i => [`i = ${i}`, `Με i = ${i} βγαίνει η ${ε(pump(c, i))}, που ${stays(i) ? 'ανήκει' : 'δεν ανήκει'} στην L.`];
  if (!one.length || rest.length < 2) return null;
  return choice(r, { ask: `Η λέξη ${w} ανήκει στην L, και ο αντίπαλος την έκοψε έτσι. Ποιο i ${want ? 'βγάζει την xyⁱz έξω από την L' : 'αφήνει την xyⁱz μέσα στην L'};`, show: { ...cutShow(w, c), language: t, text: `L = ${t}\n${cutShow(w, c).text}` }, order: false, right: say(r.of(one)), wrong: rest.map(say) });
};

/* ---------- Which word? Each is made for a p and tried by the theory ---------- */
const a = n => 'a'.repeat(n), b = n => 'b'.repeat(n);
export const WORDS = [
  { t: '{aⁿbⁿ | n ≥ 0}', has: w => rowed(w) && A(w) === B(w), of: { 'aⁿbⁿ': p => a(p) + b(p) } },
  { t: '{w ∈ {a, b}* | η w έχει όσα a και b}', has: w => A(w) === B(w), of: { 'aⁿbⁿ': p => a(p) + b(p), 'bⁿaⁿ': p => b(p) + a(p), '(ab)ⁿ': p => 'ab'.repeat(p), '(aabb)ⁿ': p => 'aabb'.repeat(p) } },
  { t: '{w ∈ {a, b}* | w = wᴿ}', has: w => w === reverse(w), of: { 'aⁿbaⁿ': p => a(p) + 'b' + a(p), 'a²ⁿ': p => a(2 * p), 'bⁿ': p => b(p) } },
  { t: '{aⁿbaⁿ | n ≥ 0}', has: w => /^(a*)b\1$/.test(w), of: { 'aⁿbaⁿ': p => a(p) + 'b' + a(p) } },
  { t: '{ww | w ∈ {a, b}*}', has: double, of: { 'aⁿbaⁿb': p => a(p) + 'b' + a(p) + 'b', 'a²ⁿ': p => a(2 * p), '(ab)²ⁿ': p => 'ab'.repeat(2 * p) } },
  { t: '{aᵐbᵏ | m ≤ k}', has: w => rowed(w) && A(w) <= B(w), of: { 'aⁿbⁿ': p => a(p) + b(p), 'bⁿ': p => b(p), 'abⁿ': p => 'a' + b(p) } },
  { t: '{aᵐbᵏ | m > k}', has: w => rowed(w) && A(w) > B(w), of: { 'aⁿ⁺¹bⁿ': p => a(p + 1) + b(p), 'aⁿ⁺¹': p => a(p + 1), 'a²ⁿ⁺¹bⁿ': p => a(2 * p + 1) + b(p) } }
];
const FIXED = { 'a⁵b⁵': 'aaaaabbbbb', 'a³b³': 'aaabbb', 'a⁴ba⁴': 'aaaabaaaa', aba: 'aba', aabaab: 'aabaab', 'a⁶b⁵': 'aaaaaabbbbb' };
const STRAY = { 'aⁿ': p => a(p), 'aⁿbⁿ⁺¹': p => a(p) + b(p + 1), 'aⁿb': p => a(p) + 'b', 'a²ⁿbⁿ': p => a(2 * p) + b(p), 'aⁿbaⁿ⁺¹': p => a(p) + 'b' + a(p + 1) };
const wins = (inside, f) => [3, 4, 5].every(p => beats(inside, f(p), p));
export const wordFor = r => {
  const { t, has, of } = r.of(WORDS), all = Object.entries(of), good = r.of(all.filter(([, f]) => wins(has, f)));
  const lose = all.filter(([, f]) => !wins(has, f)).map(([k, f]) => { const p = [3, 4, 5].find(q => !beats(has, f(q), q)), c = splits(f(p), p).find(s => escape(has, s) === null); return [k, `Ανήκει στην L, αλλά για n = ${p} ο αντίπαλος κόβει x = ${ε(c.x)}, y = ${c.y}, και κάθε xyⁱz μένει μέσα στην L.`]; });
  const fixed = Object.entries(FIXED).filter(([, w]) => has(w)).map(([k, w]) => [k, `Έχει πάντα ${w.length} γράμματα. Αν ο αντίπαλος πει n = 100, η λέξη είναι πολύ μικρή.`]);
  const stray = Object.entries(STRAY).filter(([k, f]) => !of[k] && [3, 4, 5].every(p => !has(f(p)))).map(([k, f]) => [k, `Δεν ανήκει στην L: για n = 3 είναι η ${f(3)}. Η λέξη που δίνεις πρέπει να ανήκει.`]);
  const N = 3 + r.int(2), hand = { kind: 'write', tiles: ['a', 'b'], max: 5 * N, best: good[1](N), ask: `Δείχνεις ότι η L δεν είναι κανονική. Ο αντίπαλος λέει n = ${N}. Γράψε τη λέξη που του δίνεις.`, check: a => has(read(a)) && read(a).length >= N && beats(has, read(a), N),
    why: a => { const w = read(a); if (!has(w)) return `Η ${ε(w)} δεν ανήκει στην L. Η λέξη που δίνεις πρέπει να ανήκει.`; if (w.length < N) return `Η ${ε(w)} έχει λιγότερα από ${N} γράμματα. Το θεώρημα θέλει τουλάχιστον n.`; const c = splits(w, N).find(s => escape(has, s) === null);
      return c ? `Ο αντίπαλος κόβει x = ${ε(c.x)}, y = ${c.y}, z = ${ε(c.z)}. Τότε κάθε xyⁱz μένει μέσα στην L, και δεν έδειξες τίποτα.` : `Όπου κι αν την κόψει, κάποιο i βγάζει την xyⁱz έξω. Στην απόδειξη, για κάθε n, γράφεις ${good[0]}.`; } };
  return choice(r, { hand, ask: 'Θέλεις να δείξεις με το Θεώρημα Άντλησης ότι η L δεν είναι κανονική. Ο αντίπαλος λέει το n. Ποια λέξη δίνεις;', show: language(t), right: [good[0], 'Ανήκει στην L, έχει τουλάχιστον n γράμματα, και όπου κι αν κοπεί, κάποιο i βγάζει την xyⁱz έξω.'], wrong: [...r.some(lose, 2), ...r.some(fixed, 1), ...r.some(stray, 1)] });
};

/* ---------- Which cut? ---------- */
const cutSay = c => `x = ${ε(c.x)}, y = ${ε(c.y)}, z = ${ε(c.z)}`;
export const legal = r => {
  const p = 3 + r.int(2), w = r.of(['aaaabbbb', 'aaaaabbbbb', 'ababababab', 'aabbaabb']), all = [];
  for (let i = 0; i <= w.length; i++) for (let j = i; j <= w.length; j++) all.push({ x: w.slice(0, i), y: w.slice(i, j), z: w.slice(j) });
  const long = c => c.x.length + c.y.length, why = c => !c.y ? 'Το y είναι η ε, και το θεώρημα λέει y ≠ ε.' : long(c) > p ? `Το xy έχει ${long(c)} γράμματα, και επιτρέπονται το πολύ ${p}.` : `Το y δεν είναι η ε, και το xy έχει ${long(c) === 1 ? '1 γράμμα' : `${long(c)} γράμματα`}, όχι πάνω από ${p}.`;
  const one = r.of(all.filter(c => c.y && long(c) <= p)), empty = r.some(all.filter(c => !c.y && long(c) <= p), 1), far = r.some(all.filter(c => c.y && long(c) > p && long(c) < p + 4), 3);
  const of3 = a => ({ x: w.slice(0, a[0]), y: w.slice(a[0], a[1]), z: w.slice(a[1]) }), k = 1 + r.int(p - 1), hand = { kind: 'cut', word: w, names: ['x', 'y', 'z'], best: [k, k + 1], ask: `Είσαι ο αντίπαλος, με n = ${p}. Κόψε τη λέξη σε xyz όπως επιτρέπει το Θεώρημα Άντλησης, με x ≠ ε.`, check: a => { const c = of3(a); return !!c.x && !!c.y && long(c) <= p; }, why: a => of3(a).x ? why(of3(a)) : 'Το x είναι η ε. Εδώ θέλουμε x ≠ ε.' };
  return choice(r, { hand, ask: `Ο αντίπαλος είπε n = ${p} και κόβει τη λέξη ${w} σε xyz. Ποιο κόψιμο επιτρέπει το Θεώρημα Άντλησης;`, right: [cutSay(one), why(one)], wrong: [...empty, ...far].map(c => [cutSay(c), why(c)]) });
};
/** A word that was a bad choice: which cut saves the opponent? */
export const survives = r => {
  const [t, inside, words] = r.of([['{w ∈ {a, b}* | η w έχει όσα a και b}', w => A(w) === B(w), ['ababab', 'abbaab', 'aabbab', 'baabab']], ['{w ∈ {a, b}* | w = wᴿ}', w => w === reverse(w), ['abaaba', 'abbbba', 'bbabb', 'aabbaa', 'ababa']], ['{aᵐbᵏ | m ≤ k}', w => rowed(w) && A(w) <= B(w), ['abbbb', 'abbb']], ['{ww | w ∈ {a, b}*}', double, ['aaaaaa', 'abababab', 'bbbb']]]);
  const w = r.of(words), p = 3 + r.int(2), all = splits(w, p).map(c => [c, escape(inside, c)]), safe = all.filter(([, i]) => i === null), lost = all.filter(([, i]) => Number.isInteger(i));
  if (!safe.length || lost.length < 2) return null;
  const [g] = r.of(safe);
  const of3 = a => ({ x: w.slice(0, a[0]), y: w.slice(a[0], a[1]), z: w.slice(a[1]) }), out = a => { const c = of3(a), i = escape(inside, c); return !c.y ? 'Το y είναι η ε, και το θεώρημα λέει y ≠ ε.' : c.x.length + c.y.length > p ? `Το xy έχει πάνω από ${p} γράμματα.` : i === null ? null : `Με i = ${i} βγαίνει η ${ε(pump(c, i))}, που δεν ανήκει στην L.`; };
  const hand = { kind: 'cut', word: w, names: ['x', 'y', 'z'], best: [g.x.length, g.x.length + g.y.length], ask: `Είσαι ο αντίπαλος, με n = ${p}. Κόψε τη λέξη ώστε η xyⁱz να μένει μέσα στην L για κάθε i.`, check: a => !out(a), why: a => out(a) ?? `Για i = 0, 2, 3 βγαίνουν ${[0, 2, 3].map(i => ε(pump(of3(a), i))).join(', ')}, και όλες ανήκουν στην L.` };
  return choice(r, { hand, ask: `Κάποιος έδωσε για n = ${p} τη λέξη ${w}, και δεν ήταν καλή επιλογή. Με ποιο κόψιμο η xyⁱz μένει μέσα στην L για κάθε i;`, show: language(t, `w = ${w}`), right: [cutSay(g), `Για i = 0, 2, 3 βγαίνουν ${[0, 2, 3].map(i => ε(pump(g, i))).join(', ')}, και όλες ανήκουν στην L.`], wrong: lost.map(([c, i]) => [cutSay(c), `Με i = ${i} βγαίνει η ${ε(pump(c, i))}, που δεν ανήκει στην L.`]) });
};
export const cycle = r => {
  const m = draw(r, 2).machine, w = spell(r, 4 + r.int(2)), c = loop(m, w), at = run(m, w).map(s => s.at[0]), bad = [];
  if (!c) return null;
  for (let i = 0; i < w.length; i++) for (let j = i + 1; j <= w.length; j++) if (at[i] !== at[j]) bad.push([i, j]);
  return choice(r, {
    ask: `Το αυτόματο διαβάζει τη λέξη ${w}. Ποιο κομμάτι y ξεκινάει και τελειώνει στην ίδια κατάσταση, δηλαδή μπορεί να επαναληφθεί;`, show: seen(m, { word: w }), right: [cutSay(c), `Περνάει από τις ${at.map(name).join(', ')}. Το y ξεκινάει στην ${name(c.state)} και τελειώνει πάλι εκεί.`],
    wrong: r.some(bad, 6).map(([i, j]) => [cutSay({ x: w.slice(0, i), y: w.slice(i, j), z: w.slice(j) }), `Αυτό το y ξεκινάει στην ${name(at[i])} και τελειώνει στην ${name(at[j])}. Αν το επαναλάβεις, η συνέχεια διαβάζεται από άλλη κατάσταση.`])
  });
};
export const surely = r => {
  const n = 2 + r.int(6);
  return choice(r, { ask: `Ένα ντετερμινιστικό αυτόματο έχει ${num(n, 'f')} καταστάσεις. Από ποιο μήκος και πάνω περνάει κάθε λέξη σίγουρα δύο φορές από την ίδια κατάσταση;`, order: true, right: [String(n), `Με ${n} γράμματα βρίσκεται ${n + 1} φορές σε κατάσταση, μαζί με την αρχή. Οι καταστάσεις είναι ${n}, άρα κάποια επαναλαμβάνεται.`],
    wrong: near(n, [], 1).map(k => [String(k), k < n ? `Με ${k} γράμματα βρίσκεται ${k + 1} φορές σε κατάσταση, και μπορεί να είναι όλες διαφορετικές.` : `Γίνεται και νωρίτερα. Με ${n} γράμματα βρίσκεται ήδη ${n + 1} φορές σε κατάσταση, και οι καταστάσεις είναι ${n}.`]) });
};

/* ---------- One letter: only the lengths ---------- */
const steps = (s, d) => ({ list: i => s + d * i, s, d }), GROW = [
  [i => 2 ** i, 'Κάθε κενό είναι διπλάσιο από το προηγούμενο.'], [i => i * i, 'Τα κενά είναι 1, 3, 5, 7, … και μεγαλώνουν πάντα.'], [i => i ** 3, 'Τα κενά είναι 1, 7, 19, … και μεγαλώνουν πάντα.'], [i => i * (i + 1) / 2, 'Τα κενά είναι 1, 2, 3, 4, … και μεγαλώνουν πάντα.'],
  [i => { let [p, q] = [1, 2]; for (; i--;) [p, q] = [q, p + q]; return p; }, 'Κάθε αριθμός είναι το άθροισμα των δύο προηγούμενων, άρα τα κενά μεγαλώνουν χωρίς τέλος.']
];
const row = f => `${[0, 1, 2, 3, 4].map(f).join(', ')}, …`, inside = ({ s, d }, n) => n >= s && (n - s) % d === 0, unary = ({ s, d }) => `${a(s)}(${a(d)})*`;
const otherSteps = (right, more) => more.filter(x => x.d > 0 && x.s >= 0).map(x => [x, upto(200, n => inside(x, n) !== inside(right, n))]).filter(([, n]) => n !== undefined).map(([x, n]) => [x, inside(x, n) ? `Αυτή η έκφραση δίνει και μήκος ${n}, που δεν είναι στη σειρά.` : `Αυτή η έκφραση δεν δίνει μήκος ${n}, που είναι στη σειρά.`]);
const off = ({ s, d }) => [steps(s, d + 1), steps(d, s || d + 1), steps(s + 1, d), steps(s + d, d), steps(s, d - 1)];
export const unaryRule = r => {
  const l = steps(r.int(5), 2 + r.int(4));
  return choice(r, { ask: `Μια γλώσσα έχει μόνο λέξεις από a, και τα μήκη τους είναι ${row(l.list)} Ποια έκφραση τη δίνει;`, right: [unary(l), `${l.s ? `Πρώτα ${num(l.s)} a, και μετά` : 'Κανένα a στην αρχή, και μετά'} ${num(l.d)} κάθε φορά, όσες φορές θέλεις.`], wrong: otherSteps(l, off(l)).map(([x, why]) => [unary(x), why]) });
};
export const lengths = r => {
  const ask = f => `Μια γλώσσα έχει μόνο λέξεις από a, και τα μήκη τους είναι ${row(f)} Είναι κανονική;`, endless = 'Όχι: τα μήκη μεγαλώνουν χωρίς τέλος';
  if (r.yes()) {
    const l = steps(r.int(5), 2 + r.int(4));
    return choice(r, { ask: ask(l.list), right: [`Ναι: ${unary(l)}`, `Τα μήκη ξεκινάνε από το ${l.s} και ανεβαίνουν πάντα κατά ${l.d}.`], wrong: [...r.some(otherSteps(l, off(l)), 2).map(([x, why]) => [`Ναι: ${unary(x)}`, why]), [endless, `Μεγαλώνουν, αλλά πάντα με το ίδιο βήμα, ${l.d}. Γι’ αυτό φτάνει ένας κύκλος με ${l.d} βέλη.`]] });
  }
  const [f, why] = r.of(GROW), shift = r.of([0, 0, 1, 2, 3]), g = i => f(i + (r.at ?? 0)) + shift, first = steps(g(0), g(1) - g(0) || 1);
  return choice(r, { ask: ask(g), right: ['Όχι: τα κενά μεγαλώνουν χωρίς τέλος', `${why} Η άντληση προσθέτει πάντα το ίδιο πλήθος a, και κάπου πέφτει μέσα σε κενό.`], wrong: [[endless, 'Και στην a* μεγαλώνουν χωρίς τέλος, και είναι κανονική. Μετράνε τα κενά ανάμεσά τους.'], [`Ναι: ${unary(first)}`, `Αυτή έχει σταθερό βήμα. Εδώ το βήμα αλλάζει: ${row(g)}`], ['Ναι: έχει μόνο ένα γράμμα', 'Με ένα γράμμα μετράνε τα μήκη. Κανονική είναι μόνο αν από κάπου και μετά επαναλαμβάνονται τα ίδια βήματα.']] });
};
export const gap = r => {
  const square = r.yes(), what = square ? 'τετράγωνο ενός αριθμού' : 'δύναμη του 2', all = square ? [1, 4, 9, 16, 25, 36, 49, 64, 81, 100] : [1, 2, 4, 8, 16, 32, 64, 128, 256], i = (square ? 1 : 2) + r.int(5), [lo, hi] = [all[i], all[i + 1]], g = r.of([lo + 1, hi - 1, lo + 1 + r.int(hi - lo - 1), lo + 2].filter(x => x > lo && x < hi));
  return choice(r, { ask: `Ποιος αριθμός δεν είναι ${what};`, right: [String(g), `Είναι ανάμεσα στο ${lo} και στο ${hi}, που είναι το ένα αμέσως μετά το άλλο. Στη μέση δεν υπάρχει καμία άλλη τέτοια τιμή.`], wrong: r.some(all.slice(Math.max(0, i - 2), i + 4), 4).map(x => [String(x), square ? `Είναι: ${Math.sqrt(x)} · ${Math.sqrt(x)} = ${x}.` : `Είναι: 2^{${Math.log2(x)}} = ${x}.`]) });
};

/* ---------- Patterns with exponents ---------- */
export const PATTERNS = [
  ['{aⁿbⁿ | n ≥ 0}', w => rowed(w) && A(w) === B(w)], ['{aⁿbᵐ | n, m ≥ 0}', rowed], ['{aⁿbᵐaⁿ | n, m ≥ 0}', w => /^(a*)b*\1$/.test(w)], ['{aⁿb²ⁿ | n ≥ 0}', w => rowed(w) && 2 * A(w) === B(w)], ['{(ab)ⁿ | n ≥ 0}', w => /^(ab)*$/.test(w)],
  ['{aⁿbaⁿ | n ≥ 0}', w => /^(a*)b\1$/.test(w)], ['{aⁿbᵐ | n > m}', w => rowed(w) && A(w) > B(w)], ['{a²ⁿbᵐ | n, m ≥ 0}', w => /^(aa)*b*$/.test(w)], ['{aⁿbⁿ⁺¹ | n ≥ 0}', w => rowed(w) && A(w) + 1 === B(w)], ['{abⁿa | n ≥ 0}', w => /^ab*a$/.test(w)]
];
export const inPattern = max => r => { const [t, f] = r.of(PATTERNS); return oneWord(r, {
  inside: f, max, min: 0, show: language(t), ask: yes => yes ? 'Ποια λέξη ανήκει στην L;' : 'Ποια λέξη δεν ανήκει στην L;',
  say: w => f(w) ? `Για την ${ε(w)} υπάρχουν αριθμοί που τη δίνουν, άρα ανήκει στην L.` : `Για την ${ε(w)} δεν υπάρχουν αριθμοί που να τη δίνουν. Το ίδιο γράμμα στον εκθέτη είναι παντού ο ίδιος αριθμός, και η σειρά των γραμμάτων μένει όπως γράφεται.`
}); };
export const fill = r => {
  const n = r.int(4), m = 1 + r.int(3), [t, f] = r.of([['aⁿbᵐaⁿ', (n, m) => a(n) + b(m) + a(n)], ['aⁿb²ⁿaᵐ', (n, m) => a(n) + b(2 * n) + a(m)], ['(ab)ⁿbᵐ', (n, m) => 'ab'.repeat(n) + b(m)], ['bᵐaⁿ⁺¹', (n, m) => b(m) + a(n + 1)]]), good = f(n, m);
  return choice(r, { ask: `Ποια λέξη δίνει το ${t} για n = ${n} και m = ${m};`, right: [ε(good), `Βάζεις n = ${n} και m = ${m} σε κάθε εκθέτη.`], wrong: [[n, m + 1], [n + 1, m], [m, n], [n + 1, m + 1], [Math.max(0, n - 1), m]].map(([i, j]) => [f(i, j), i, j]).filter(([w]) => w !== good).map(([w, i, j]) => [ε(w), `Αυτή βγαίνει για n = ${i} και m = ${j}.`]) });
};

/* ---------- L with as many a as b, cut with something regular ---------- */
const CUTTERS = [['a*b*', '{aⁿbⁿ | n ≥ 0}', rowed], ['b*a*', '{bⁿaⁿ | n ≥ 0}', w => /^b*a*$/.test(w)], ['(ab)*', '{(ab)ⁿ | n ≥ 0}', w => /^(ab)*$/.test(w)], ['a*', '{ε}', w => /^a*$/.test(w)], ['(ba)*', '{(ba)ⁿ | n ≥ 0}', w => /^(ba)*$/.test(w)]];
export const slice = r => {
  const [t, good, f] = r.of(CUTTERS), equal = w => A(w) === B(w), first = ALL6.filter(w => equal(w) && f(w)).slice(0, 3).map(ε).join(', ');
  const say = (here, w) => here ? `Εδώ υπάρχει η ${ε(w)}, που ${equal(w) ? `δεν ανήκει στην ${t}` : 'δεν έχει όσα a και b'}.` : `Λείπει η ${ε(w)}, που ανήκει και στην L και στην ${t}.`;
  return choice(r, { ask: `Η L έχει τις λέξεις με όσα a τόσα b, σε όποια σειρά. Ποια γλώσσα είναι η L ∩ ${t};`, right: [good, `Κρατάς όσες λέξεις της L ανήκουν και στην ${t}. ${t === 'a*' ? 'Μόνο η ε είναι τέτοια.' : `Οι πρώτες είναι ${first}.`}`],
    wrong: [...CUTTERS.filter(c => c[1] !== good).map(([, l, g]) => [l, w => equal(w) && g(w)]), [`{w | w ∈ ${t}}`, f]].map(([l, g]) => { const w = ALL6.find(x => g(x) !== (equal(x) && f(x))); return w !== undefined && [l, say(g(w), w)]; }).filter(Boolean) });
};
