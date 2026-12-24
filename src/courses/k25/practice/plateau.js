/* The lanterns of the plateau: countable sets, Turing machines, what is recursive. What is argued is in plateau-says.js. */
import { accepts, parse, variables } from '../../../theory/grammar.js';
import { diagonal, integer, pair } from '../../../theory/sets.js';
import { answer, build, run, show as config } from '../../../theory/turing.js';
import { choice, mixed, near, num, ε } from './kit.js';
import { NONE, exact, sorted, steady } from './doing.js';
import { spell } from './langs.js';
import { showGrammar } from './grams.js';
import * as S from './plateau-says.js';

/* ---------- Countable or not ---------- */
const { SETS } = S, WHY = { text: 'Ναι: κάθε στοιχείο έχει πεπερασμένη περιγραφή', free: 'Όχι: υπάρχουν άπειρες ελεύθερες επιλογές', real: 'Όχι: κάθε πραγματικός αριθμός δίνει άλλο στοιχείο' };
const which = (pool, others = SETS) => r => {
  const [t, ok, why] = r.of(pool), rest = others.filter(x => x[1] !== ok);
  const hand = sorted(r, { ask: 'Βάλε κάθε σύνολο στη θέση του.', boxes: ['Αριθμήσιμο', 'Μη αριθμήσιμο'], n: 3, items: [...pool, ...others].filter((x, i, all) => all.findIndex(y => y[0] === x[0]) === i).map(x => [x[0], x[1] ? 0 : 1, x[2]]), right: 'Αριθμήσιμο είναι ένα σύνολο όταν τα στοιχεία του μπαίνουν όλα σε μία λίστα.' });
  return choice(r, { hand, ask: `Ποιο σύνολο ${ok ? 'είναι' : 'δεν είναι'} αριθμήσιμο;`, right: [t, why], wrong: r.some(rest, 8).map(x => [x[0], x[2]]) });
};
const reason = pool => r => {
  const [t, ok, why, kind] = r.of(pool), wrong = ok ? [['Όχι: έχει άπειρα στοιχεία', `Και το ℕ έχει άπειρα στοιχεία, και είναι αριθμήσιμο. ${why}`], [WHY.free, `Εδώ δεν γίνονται άπειρες επιλογές για το ίδιο στοιχείο. ${why}`], [WHY.real, `Οι πραγματικοί είναι περισσότεροι από τα στοιχεία του. ${why}`]]
    : [[WHY.text, `Δεν γράφονται όλα έτσι. ${why}`], ['Ναι: τα στοιχεία του μπαίνουν σε λίστα', `Από κάθε λίστα λείπει κάποιο. ${why}`], ['Όχι: έχει άπειρα στοιχεία', `Αυτός ο λόγος δεν φτάνει: και το ℕ έχει άπειρα στοιχεία. ${why}`]];
  return choice(r, { ask: `Είναι αριθμήσιμο το σύνολο που έχει μέσα: ${t};`, right: [WHY[kind], why], wrong });
};
const FREE = SETS.filter(x => /γλώσσ|υποσύνολ|συναρτήσ/.test(x[0])), REAL = SETS.filter(x => x[3] === 'real'), TEXT = SETS.filter(x => x[3] === 'text');
const LIMITS = [['οι γλώσσες που έχουν μόνο λέξεις με το πολύ 3 γράμματα', true, 'Διαλέγεις μόνο για τις 15 λέξεις με το πολύ 3 γράμματα. Οι επιλογές είναι πεπερασμένες, άρα το σύνολο είναι πεπερασμένο.'], ['οι γλώσσες που είναι μέσα στην {a, b, ab}', true, 'Διαλέγεις μόνο για 3 λέξεις. Βγαίνουν 8 γλώσσες.'], ['οι γλώσσες που έχουν το πολύ 10 λέξεις', true, 'Κάθε μία γράφεται ολόκληρη, λέξη λέξη.'], ['οι γλώσσες που έχουν όλες τις λέξεις εκτός από μία', true, 'Κάθε μία περιγράφεται από τη λέξη που λείπει, και οι λέξεις μπαίνουν στη σειρά.'],
  ['οι γλώσσες που δεν έχουν μέσα τη λέξη ab', false, 'Για την ab έχει αποφασίσει ο κανόνας. Για τις υπόλοιπες, που είναι άπειρες, διαλέγεις.'], ['οι γλώσσες που έχουν μέσα όλες τις λέξεις με περιττό μήκος', false, 'Για το περιττό μήκος έχει αποφασίσει ο κανόνας. Για κάθε λέξη με άρτιο μήκος διαλέγεις, και είναι άπειρες.'], ['οι γλώσσες που έχουν μόνο a στις λέξεις τους', false, 'Για κάθε λέξη aⁿ διαλέγεις αν ανήκει, και τα n είναι άπειρα.'], ['οι γλώσσες που για κάθε n έχουν ή την aⁿ ή την bⁿ, όχι και τις δύο', false, 'Για κάθε n από το 1 και πάνω διαλέγεις μία από τις δύο. Τα n είναι άπειρα.']];
const howFree = r => { const pool = LIMITS, [t, ok, why] = r.of(pool); return choice(r, { hand: sorted(r, { ask: 'Σκέψου γλώσσες πάνω από το {a, b}. Βάλε κάθε σύνολο στη θέση του.', boxes: ['Αριθμήσιμο', 'Μη αριθμήσιμο'], n: 3, items: pool.map(x => [x[0], x[1] ? 0 : 1, x[2]]), right: 'Αν διαλέγεις για άπειρες λέξεις, το σύνολο δεν είναι αριθμήσιμο.' }), ask: `Σκέψου γλώσσες πάνω από το {a, b}. Ποιο σύνολο ${ok ? 'είναι' : 'δεν είναι'} αριθμήσιμο;`, right: [t, why], wrong: pool.filter(x => x[1] !== ok).map(x => [x[0], x[2]]) }); };

/* ---------- Lists ---------- */
const neg = z => String(z).replace('-', '−');
const place = r => {
  const kind = r.int(4), i = 4 + r.int(12);
  const [name, at] = [['τους άρτιους φυσικούς: 0, 2, 4, 6, …', n => 2 * n], ['τους ακέραιους: 0, 1, −1, 2, −2, …', integer], ['τα τετράγωνα: 0, 1, 4, 9, …', n => n * n], ['τους περιττούς φυσικούς: 1, 3, 5, 7, …', n => 2 * n + 1]][kind], x = at(i), first = [0, 1, 2, 3, 4, 5].map(n => `${n}: ${neg(at(n))}`).join(', ');
  return choice(r, { ask: `Γράφουμε σε λίστα ${name} Η πρώτη θέση είναι η θέση 0. Σε ποια θέση είναι το ${neg(x)};`, order: true, right: [String(i), kind === 0 ? `Στη θέση n είναι το 2n, και 2 · ${i} = ${x}.` : kind === 1 ? `Τα θετικά z είναι στη θέση 2z − 1 και τα αρνητικά −z στη θέση 2z.` : kind === 2 ? `Στη θέση n είναι το n², και ${i}² = ${x}.` : `Στη θέση n είναι το 2n + 1, και 2 · ${i} + 1 = ${x}.`],
    wrong: near(i, [Math.abs(x), 2 * i + 1]).filter(k => k >= 0).map(k => [String(k), `Στη θέση ${k} είναι το ${neg(at(k))}. Η αρχή της λίστας είναι ${first}.`]) });
};
const LISTS = [['άρτιους', n => 2 * n], ['περιττούς', n => 2 * n + 1], ['τετράγωνα', n => n * n], ['δυνάμεις του 2', n => 2 ** n], ['πολλαπλάσια του 5', n => 5 * n]];
const inTurn = r => {
  const [A, B] = r.some(LISTS, 2), i = 3 + r.int(7), at = n => n % 2 ? B[1]((n - 1) / 2) : A[1](n / 2), first = l => [0, 1, 2, 3].map(l[1]).join(', ') + ', …', good = at(i), pool = [A[1](i), B[1](i), at(i + 1), at(i - 1), at(i + 2)].filter(v => v !== good);
  return choice(r, { ask: `Έχουμε δύο λίστες: ${first(A)} και ${first(B)} Τις ενώνουμε σε μία, παίρνοντας εναλλάξ, με πρώτο το ${A[1](0)} της πρώτης. Ποιος αριθμός είναι στη θέση ${i}, αν η αρχή είναι η θέση 0;`, order: true, right: [String(good), `Η νέα λίστα αρχίζει: ${Array.from({ length: i + 1 }, (_, n) => at(n)).join(', ')}.`], wrong: pool.map(v => [String(v), `Η νέα λίστα αρχίζει: ${Array.from({ length: i + 1 }, (_, n) => at(n)).join(', ')}. Στη θέση ${i} είναι το ${good}.`]) });
};
const pairs = r => {
  const i = 3 + r.int(11), say = n => `(${pair(n).join(', ')})`, [x, y] = pair(i), list = Array.from({ length: i + 1 }, (_, n) => say(n)).join(', ');
  const wish = `Γράφουμε σε λίστα τα ζεύγη του ℕ × ℕ, πρώτα όσα έχουν μικρό άθροισμα και μετά με μικρό πρώτο αριθμό: (0, 0), (0, 1), (1, 0), (0, 2), … `;
  return choice(r, { hand: exact([`${x},${y}`, `Η λίστα πάει ${list}.`], [], { tiles: [...'0123456789', ','], max: 5, ask: `${wish}Γράψε το ζεύγος στη θέση ${i}, αν η αρχή είναι η θέση 0.` }), ask: `Γράφουμε σε λίστα τα ζεύγη του ℕ × ℕ, πρώτα όσα έχουν μικρό άθροισμα και μετά με μικρό πρώτο αριθμό: (0, 0), (0, 1), (1, 0), (0, 2), … Ποιο ζεύγος είναι στη θέση ${i}, αν η αρχή είναι η θέση 0;`, right: [say(i), `Η λίστα πάει ${list}.`], wrong: [[y, x], ...[i + 1, i - 1, i + 2].map(pair)].filter(([a, b]) => a !== x || b !== y).map(([a, b]) => [`(${a}, ${b})`, `Η λίστα πάει ${list}.`]) });
};

/* ---------- The diagonal ---------- */
const flip = c => c === '0' ? '1' : '0';
const newRow = k => r => {
  const rows = Array.from({ length: k }, () => Array.from({ length: k }, () => r.of(['0', '1'])).join('')), { row } = diagonal(rows, '01'), d = rows.map((s, i) => s[i]).join('');
  const bad = [d, ...rows, ...Array.from({ length: k }, (_, i) => row.slice(0, i) + flip(row[i]) + row.slice(i + 1))].filter(s => s !== row), names = i => `σειρά ${i}`;
  return choice(r, { hand: exact([row, `Στη διαγώνιο υπάρχουν ${[...d].join(', ')}, και τα γυρίζεις όλα.`], [], { tiles: ['0', '1'], max: k, ask: 'Κάθε σειρά είναι μια γλώσσα: 1 αν η λέξη ανήκει, 0 αν όχι. Γράψε τη σειρά που στη θέση n έχει το αντίθετο από ό,τι έχει εκεί η σειρά n.' }), ask: 'Κάθε σειρά είναι μια γλώσσα: 1 αν η λέξη ανήκει, 0 αν όχι. Φτιάχνουμε νέα σειρά, που στη θέση n έχει το αντίθετο από ό,τι έχει εκεί η σειρά n. Ποια είναι;', show: { kind: 'table', rows: rows.map((s, i) => [names(i), ...s]), text: [`θέσεις: ${rows.map((_, i) => i).join(' ')}`, ...rows.map((s, i) => `${names(i)}: ${[...s].join(' ')}`)].join('\n') }, right: [row, `Στη διαγώνιο υπάρχουν ${[...d].join(', ')}, και τα γυρίζεις όλα.`],
    wrong: r.some(bad, 6).map(s => { const i = [...s].findIndex((c, j) => c === d[j]); return [s, `Στη θέση ${i} έχει ${s[i]}, όσο έχει εκεί και η σειρά ${i}. Έπρεπε να έχει το αντίθετο.`]; }) });
};
const digits = r => {
  const k = 3 + r.int(2), rows = Array.from({ length: k }, () => Array.from({ length: k }, () => r.of(['3', '4', '5', '5', '7'])).join('')), good = rows.map((s, i) => s[i] === '5' ? '4' : '5').join(''), d = rows.map((s, i) => s[i]).join(''), bad = [d, rows[0].replace(/./g, c => c === '5' ? '4' : '5'), good.replace(/^./, c => c === '4' ? '5' : '4'), good.slice(0, -1) + (good.at(-1) === '4' ? '5' : '4')].filter(s => s !== good);
  return choice(r, { hand: exact([good, `Τα ψηφία της διαγωνίου είναι ${[...d].join(', ')}. Το 5 γίνεται 4, και όλα τα άλλα γίνονται 5.`], [], { lead: '0,', tiles: ['4', '5'], max: k, ask: 'Φτιάξε έναν αριθμό που λείπει από τη λίστα. Στο n-οστό ψηφίο βάλε 4 αν ο n-οστός αριθμός έχει εκεί 5, και 5 αλλιώς.' }), ask: 'Από μια λίστα πραγματικών αριθμών φτιάχνουμε έναν που λείπει. Στο n-οστό ψηφίο του βάζουμε 4 αν ο n-οστός αριθμός έχει εκεί 5, και 5 αλλιώς. Πώς αρχίζει;', show: { kind: 'table', rows: rows.map((s, i) => [String(i + 1), `0,${s}…`]), text: rows.map((s, i) => `${i + 1}ος: 0,${s}…`).join('\n') }, right: [`0,${good}…`, `Τα ψηφία της διαγωνίου είναι ${[...d].join(', ')}. Το 5 γίνεται 4, και όλα τα άλλα γίνονται 5.`],
    wrong: bad.map(s => { const i = [...s].findIndex((c, j) => c !== good[j]); return [`0,${s}…`, `Στο ${i + 1}ο ψηφίο ο ${i + 1}ος αριθμός έχει ${rows[i][i]}, άρα εδώ μπαίνει ${good[i]}.`]; }) });
};

/* ---------- Turing machines ---------- */
const nice = q => q.replace(/^q(\d)$/, 'q_$1'), TAPE = ' Το υπογραμμισμένο σύμβολο είναι κάτω από την κεφαλή.', line = c => config(c).replace(/^\(q(\d)/, '(q_$1');
const act = ([q, a, p, b]) => `δ(${nice(q)}, ${a}) = (${nice(p)}, ${b})`, tableText = m => m.states.filter(q => !m.halts.includes(q)).map(q => m.moves.filter(x => x[0] === q).map(act).join(', ')).join('\n');
const tapeShow = (m, w) => ({ kind: 'tape', machine: m, word: w, text: `${tableText(m)}\nλέξη: ${ε(w)}` });
function anyMachine(r, halts) {
  const states = ['q0', 'q1'], goal = () => r.of(['q0', 'q1', 'q1', ...halts]);
  return { symbols: ['a', 'b'], states: [...states, ...halts], start: 'q0', halts, moves: states.flatMap(q => [...['a', 'b', '⊔'].map(a => [q, a, goal(), r.of(['→', '→', '→', '←', ...['a', 'b', '⊔'].filter(b => b !== a)])]), [q, '▷', q, '→']]) };
}
/** He is the machine. trace: what it does, from the first configuration. */
const script = (m, trace) => trace.slice(0, -1).map(c => { const a = [...c.tape][c.head] ?? '⊔', x = m.moves.find(x => x[0] === c.state && x[1] === a); return { act: x[3], state: x[2], why: `Στην ${nice(c.state)} με ${a} ο πίνακας λέει ${act(x)}.` }; });
const beTheMachine = (m, w, trace, ask, because, more = {}) => ({ kind: 'tape', machine: m, tape: trace[0].tape, head: trace[0].head, state: trace[0].state, script: script(m, trace), acts: ['←', '→', 'a', 'b', '⊔'], states: m.states, ask, ...steady(because), ...more });
const BE = 'Κάνε εσύ τη μηχανή. Σε κάθε βήμα διάλεξε τι κάνει η κεφαλή, και μετά την κατάσταση.';
const steps = k => r => {
  const m = anyMachine(r, ['h']), w = spell(r, 2 + r.int(2)), { trace } = run(m, w, { trace: true, limit: 40 }); if (trace.length < k + 1) return null;
  const good = line(trace[k]), c = trace[k], moved = d => line({ ...c, head: c.head + d }), used = trace.slice(0, k).map(t => { const a = [...t.tape][t.head] ?? '⊔'; return act(m.moves.find(x => x[0] === t.state && x[1] === a)); });
  const why = k === 1 ? `Στην ${nice(trace[0].state)} διαβάζει ${[...trace[0].tape][trace[0].head] ?? '⊔'}, άρα ${used[0]}. Σε ένα βήμα ή γράφει ή κουνιέται, ποτέ και τα δύο.` : `Τα βήματα είναι: ${trace.slice(0, k + 1).map(line).join(' ⊢ ')}.`;
  const bad = [trace[k + 1], trace[k - 1], trace[k - 2]].filter(Boolean).map(line).concat([...c.tape][c.head + 1] ? [moved(1)] : [], c.head > 1 ? [moved(-1)] : [], line({ ...c, state: c.state === 'q0' ? 'q1' : 'q0' })).filter(t => t !== good);
  const all = trace.map(line), wrongAt = t => { const i = all.indexOf(t); return i === 0 ? 'Έτσι είναι στην αρχή, πριν από κάθε βήμα.' : i > 0 ? `Εκεί βρίσκεται μετά από ${i === 1 ? 'ένα βήμα' : `${num(i)} βήματα`}.` : t.replace(/^[^,]*/, '') === good.replace(/^[^,]*/, '') ? 'Η ταινία και η κεφαλή είναι σωστές, αλλά η κατάσταση είναι άλλη.' : 'Η κατάσταση και τα γράμματα είναι σωστά, αλλά η κεφαλή είναι αλλού.'; };
  const hand = beTheMachine(m, w, trace.slice(0, k + 1), `${BE} Κάνε ${k === 1 ? 'ένα βήμα' : `${num(k)} βήματα`}.`, `${why} Τώρα βρίσκεται στη ${good}.`);
  return new Set(bad).size < 3 ? null : choice(r, { hand, ask: `Η μηχανή ξεκινάει στην κατάσταση ${line(trace[0])}. Πού βρίσκεται μετά από ${k === 1 ? 'ένα βήμα' : `${num(k)} βήματα`};${TAPE}`, show: tapeShow(m, w), right: [good, why], wrong: bad.map(t => [t, `${wrongAt(t)} ${why}`]) });
};
const endOf = r => {
  const m = anyMachine(r, ['h']), w = spell(r, 2 + r.int(2)), x = run(m, w, { trace: true, limit: 60 }); if (x.end !== 'halted' || x.steps < 4 || x.steps > 11) return null;
  const read = c => c.tape.replace('▷', '').replace(/^⊔+|⊔+$/g, ''), good = read(x), why = `Τα βήματα είναι: ${x.trace.map(line).join(' ⊢ ')}.`, bad = [w, ...x.trace.map(read), good + 'a', good.slice(1), [...good].reverse().join('')].filter(t => t !== good && !t.includes('⊔')); if (good.includes('⊔')) return null;
  return new Set(bad).size < 2 ? null : choice(r, { hand: beTheMachine(m, w, x.trace, `${BE} Συνέχισε ώσπου να σταματήσει στην h.`, `Σταμάτησε, και στην ταινία μένει ${ε(good)}.`), ask: `Η μηχανή ξεκινάει με τη λέξη ${w}, με την κεφαλή στο κενό πριν από αυτήν. Τι έχει γραμμένο η ταινία όταν σταματήσει, χωρίς τα κενά;`, show: tapeShow(m, w), right: [ε(good), why], wrong: bad.map(t => [ε(t), why]) });
};
const VERDICTS = { yes: 'Δέχεται', no: 'Απορρίπτει', loop: 'Τρέχει για πάντα' };
const verdictOf = r => {
  const m = anyMachine(r, ['y', 'n']), w = spell(r, 1 + r.int(3)), v = answer(m, w), want = r.of(['yes', 'no', 'loop']); if (v !== want) return null;
  const x = run(m, w, { trace: true, limit: 60 }), seen = new Map(); let again = null; for (const [i, c] of x.trace.entries()) { const t = line(c); if (seen.has(t)) { again = [seen.get(t), i, t]; break; } seen.set(t, i); }
  if (v !== 'loop' && x.steps < 3 || v !== 'loop' && x.steps > 9) return null;
  const why = v === 'loop' ? again && again[1] < 9 ? `Τα βήματα είναι: ${x.trace.slice(0, again[1] + 1).map(line).join(' ⊢ ')}. Η ${again[2]} ξαναβγήκε, άρα η μηχανή κάνει τα ίδια για πάντα.` : again ? null : `Μετά τη λέξη βρίσκει μόνο κενά και κάνει κάθε φορά τα ίδια, όλο και πιο δεξιά: ${x.trace.slice(0, 7).map(line).join(' ⊢ ')} ⊢ …` : `Τα βήματα είναι: ${x.trace.map(line).join(' ⊢ ')}. Σταματά στην ${v === 'yes' ? 'y' : 'n'}.`;
  const loops = v === 'loop', hand = beTheMachine(m, w, loops ? x.trace.slice(0, Math.max(again?.[1] ?? 0, 12) + 1) : x.trace, `${BE} Στην y λέει «ναι» και στην n «όχι». Αν δεις ότι δεν θα σταματήσει, πάτα «Τρέχει για πάντα».`, why, { none: 'Τρέχει για πάντα', loops, ...loops && { best: NONE, check: a => a === NONE }, why: a => a === NONE && !loops ? `Σταματάει. ${why}` : why });
  return why && choice(r, { hand, ask: `Η y σημαίνει «ναι» και η n «όχι». Τι κάνει η μηχανή με τη λέξη ${w};`, show: tapeShow(m, w), right: [VERDICTS[v], why], wrong: Object.keys(VERDICTS).filter(k => k !== v).map(k => [VERDICTS[k], why]) });
};
const PIECES = { R: 'πάει μία δεξιά', L: 'πάει μία αριστερά', a: 'γράφει a', b: 'γράφει b', '⊔': 'γράφει κενό', 'R_⊔': 'πάει δεξιά ως το κενό', 'L_⊔': 'πάει αριστερά ως το κενό' };
const inRow = r => {
  const list = Array.from({ length: 3 + r.int(2) }, () => r.of(Object.keys(PIECES))), w = spell(r, 2 + r.int(2)); if (list.some((p, i) => i && 'ab⊔'.includes(p) && 'ab⊔'.includes(list[i - 1]) || p === 'L' && list[i - 1] === 'R' || p === 'R' && list[i - 1] === 'L') || !list.some(p => 'ab⊔'.includes(p))) return null;
  const at = k => run(build(list.slice(0, k).join(' ')), w, { limit: 200 }), x = at(list.length); if (x.end !== 'halted' || x.head < 1) return null;
  const tape = c => line(c).replace(/^\([^,]*, /, '').replace(/\)$/, ''), all = list.map((_, k) => at(k + 1)); if (all.some(c => c.end !== 'halted')) return null;
  const good = tape(x), why = `Ένα ένα: ${list.map((p, k) => `${p} ${PIECES[p]}, ${tape(all[k])}`).join(' · ')}.`, bad = [...all.slice(0, -1).map(tape), ...['R', 'L', 'a', 'b', 'R_⊔'].map(p => { const y = run(build([...list.slice(0, -1), p].join(' ')), w, { limit: 200 }); return y.end === 'halted' ? tape(y) : good; })].filter(t => t !== good);
  const from = [{ tape: `▷⊔${w}`, head: 1 }, ...all], moves = list.flatMap((p, k) => 'ab⊔'.includes(p) ? [{ act: p, piece: k }] : Array.from({ length: Math.abs(from[k + 1].head - from[k].head) }, () => ({ act: p[0] === 'R' ? '→' : '←', piece: k }))).map(s => ({ ...s, why: `Τώρα είναι η σειρά του ${list[s.piece]}, που ${PIECES[list[s.piece]]}.` }));
  const hand = from.some(c => c.head < 1) ? null : { kind: 'tape', tape: from[0].tape, head: from[0].head, state: null, script: moves, pieces: list, acts: ['←', '→', 'a', 'b', '⊔'], states: null, ask: `Κάνε εσύ τη μηχανή ${list.join(' ')}, από αριστερά προς τα δεξιά. Κάθε φορά η κεφαλή ή γράφει ή πάει μία θέση.`, ...steady(why) };
  return new Set(bad).size < 3 ? null : choice(r, { hand, ask: `Η μηχανή ${list.join(' ')} ξεκινάει με τη λέξη ${w}, με την κεφαλή στο κενό πριν από αυτήν. Πώς είναι η ταινία στο τέλος;${TAPE}`, show: { kind: 'text', text: [...new Set(list)].map(p => `${p}: ${PIECES[p]}`).join('\n') }, right: [good, why], wrong: bad.map(t => { const k = all.slice(0, -1).map(tape).lastIndexOf(t); return [t, `${k < 0 ? 'Το τελευταίο βήμα είναι άλλο.' : `Έτσι είναι μετά το ${list[k]}, και μένει ακόμα ${list.slice(k + 1).join(' ')}.`} ${why}`]; }) });
};

/* ---------- Two at once, searching, crossing out ---------- */
const together = r => {
  const both = r.yes(.4), k = [2 + r.int(6), 2 + r.int(6)], never = both ? -1 : r.of([-1, -1, 0, 1]), total = i => i ? 2 * k[1] : 2 * k[0] - 1, live = [0, 1].filter(i => i !== never), n = both ? Math.max(total(0), total(1)) : Math.min(...live.map(total));
  const say = i => i === never ? 'δεν σταματά ποτέ' : `σταματά στο δικό της βήμα ${k[i]}`, why = `Η M₁ κάνει τα συνολικά βήματα 1, 3, 5, … και η M₂ τα 2, 4, 6, … ${live.map(i => `Η M${'₁₂'[i]} σταματά στο συνολικό βήμα ${total(i)}.`).join(' ')} ${both ? 'Για την τομή περιμένουμε και τις δύο' : 'Για την ένωση φτάνει η πρώτη που θα σταματήσει'}, άρα ${n}.`;
  return choice(r, { ask: `Τρέχουμε δύο μηχανές εναλλάξ, ένα βήμα η καθεμία, με πρώτη την M₁. Με τη λέξη w η M₁ ${say(0)}, και η M₂ ${say(1)}. Θέλουμε να ξέρουμε αν η w ανήκει στην ${both ? 'τομή' : 'ένωση'} των γλωσσών τους. Μετά από πόσα συνολικά βήματα το ξέρουμε;`, order: true, right: [String(n), why], wrong: near(n, [...live.map(i => k[i]), k[0] + k[1], ...live.map(total)], 1).map(v => [String(v), `${v < n ? 'Τόσο νωρίς δεν το ξέρουμε ακόμα.' : 'Το ξέρουμε πιο νωρίς.'} ${why}`]) });
};
const NUMBERS = [['√2', '1', '41421356237309504880168872420969807856967187537694'], ['π', '3', '14159265358979323846264338327950288419716939937510'], ['√3', '1', '73205080756887729352744634150587236694280525381038']];
const find = r => {
  const [name, whole, d] = r.of(NUMBERS), at = 3 + r.int(24), w = d.slice(at, at + 2), first = d.indexOf(w), n = first + 2;
  return choice(r, { ask: `Τα δεκαδικά ψηφία του ${name} είναι ${d.slice(0, 32)}… Τα κοιτάζουμε ένα ένα και σταματάμε μόλις δούμε ολόκληρο το ${w}. Μετά από πόσα ψηφία σταματάμε;`, order: true, right: [String(n), `Τα πρώτα ${n} ψηφία είναι ${d.slice(0, n)}, και εκεί τελειώνει για πρώτη φορά το ${w}.`], wrong: near(n, [n - 1], 2).map(k => [String(k), k < n ? `Τα πρώτα ${k} ψηφία είναι ${d.slice(0, k)}, και το ${w} δεν έχει φανεί ακόμα ολόκληρο.` : `Σταματάμε νωρίτερα. Τα πρώτα ${n} ψηφία είναι ${d.slice(0, n)}.`]) });
};
const crossed = r => {
  const low = 1 + r.int(3), n = r.mix([low, low + r.int(3), low + r.int(3)]), w = 'abc'.split('').map((c, i) => c.repeat(n[i])).join(''), k = Math.min(...n), left = 'abc'.split('').map((c, i) => c.repeat(n[i] - k)).join(''), same = !left;
  if (r.yes()) { const after = i => 'abc'.split('').map((c, j) => c.repeat(n[j] - i)).join(''); const good = after(1), bad = [w.slice(1), w.slice(3), after(0), w.replace('a', ''), w.replace('a', '').replace('b', ''), good.slice(1), good + 'c'].filter(t => t !== good); return choice(r, { hand: 'word', ask: `Η μηχανή της {aⁿbⁿcⁿ | n ≥ 0} σβήνει σε κάθε γύρο ένα a, ένα b και ένα c. Τι μένει από τη λέξη ${w} μετά τον πρώτο γύρο;`, right: [ε(good), 'Φεύγει ένα γράμμα από κάθε είδος, και τα υπόλοιπα μένουν στη θέση τους.'], wrong: bad.map(t => [ε(t), `Πρέπει να φύγει ακριβώς ένα a, ένα b και ένα c. Μένει ${ε(good)}.`]) }); }
  const say = i => i === 1 ? 'έναν γύρο' : `${num(i, 'm')} γύρους`; const right = same ? `«Ναι», μετά από ${say(k)}` : `«Όχι», μετά από ${say(k)}`;
  return choice(r, { ask: `Η μηχανή της {aⁿbⁿcⁿ | n ≥ 0} σβήνει σε κάθε γύρο ένα a, ένα b και ένα c. Τι απαντά στη λέξη ${w}, και πόσους ολόκληρους γύρους κάνει πριν απαντήσει;`, right: [right, same ? 'Τελειώνουν όλα μαζί, άρα τα πλήθη είναι ίσα.' : `Μετά από ${say(k)} μένει ${left}. Κάποιο γράμμα τελείωσε και κάποιο άλλο περισσεύει.`], wrong: [[!same, k], [same, k + 1], [same, k - 1], [!same, k + 1]].filter(([, i]) => i > 0).map(([yes, i]) => [`«${yes ? 'Ναι' : 'Όχι'}», μετά από ${say(i)}`, `Τα πλήθη είναι ${n.join(', ')}. Το μικρότερο είναι ${k}, άρα οι γύροι είναι ${k}${same ? ' και δεν περισσεύει τίποτα' : `, και μένει ${left}`}.`]) });
};
/* The table of cf-recursive: which variables make this piece of the word? */
const TABLES = ['S → AB | BA, A → AA | a, B → AB | b', 'S → AB, A → BB | a, B → AA | b', 'S → AB | SS, A → a, B → SB | b', 'S → AC | BA, C → SB | b, A → a, B → BB | b'];
const pieces = r => {
  const t = r.of(TABLES), g = parse(t), w = spell(r, 2 + r.int(3)), V = variables(g), makes = V.filter(v => accepts({ ...g, start: v }, w)), sets = V.reduce((l, v) => l.flatMap(s => [s, [...s, v]]), [[]]), say = s => s.length ? s.join(', ') : 'κανένα'; if (!makes.length && r.yes(.7)) return null;
  const cuts = Array.from({ length: w.length - 1 }, (_, i) => [w.slice(0, i + 1), w.slice(i + 1)]).map(([a, b]) => `${a} και ${b}`).join(', ');
  const hand = sorted(r, { ask: `Από ποια μη τερματικά βγαίνει το ${w};`, boxes: ['Βγαίνει', 'Δεν βγαίνει'], n: V.length, items: V.map(v => [v, makes.includes(v) ? 0 : 1, makes.includes(v) ? `βγάζει το ${w}. Κόψ’ το αλλιώς: ${cuts}.` : `δεν βγάζει το ${w}, όπως κι αν το κόψεις: ${cuts}.`]), right: `Το ${w} κόβεται σε ${cuts}. Βάζεις ένα μη τερματικό όταν κάποιος κανόνας του βγάζει τα δύο κομμάτια με τη σειρά.` });
  return choice(r, { hand, ask: `Για κάθε κομμάτι μιας λέξης βρίσκουμε ποια μη τερματικά το βγάζουν. Ποια βγάζουν το ${w};`, show: showGrammar(t), right: [say(makes), `Το ${w} κόβεται σε ${cuts}. Βάζεις ένα μη τερματικό όταν κάποιος κανόνας του βγάζει τα δύο κομμάτια με τη σειρά.`],
    wrong: r.some(sets.filter(s => say(s) !== say(makes)), 6).map(s => { const extra = s.find(v => !makes.includes(v)), miss = makes.find(v => !s.includes(v)); return [say(s), extra ? `Το ${extra} δεν βγάζει το ${w}, όπως κι αν το κόψεις: ${cuts}.` : `Λείπει το ${miss}, που βγάζει κι αυτό το ${w}.`]; }) });
};
/* What the machine leaves on the tape is f(w). */
const FUNCTIONS = [['σβήνει το πρώτο γράμμα', w => w.slice(1)], ['αλλάζει κάθε a σε b και κάθε b σε a', w => w.replace(/./g, c => c === 'a' ? 'b' : 'a')], ['γράφει ένα a στο τέλος', w => w + 'a'], ['γράφει τη λέξη άλλη μία φορά στο τέλος', w => w + w], ['σβήνει όλα τα b και μαζεύει ό,τι μένει', w => w.replace(/b/g, '')], ['γυρίζει τη λέξη ανάποδα', w => [...w].reverse().join('')]];
const twoInRow = r => {
  const [F, H] = r.some(FUNCTIONS, 2), w = spell(r, 3 + r.int(2)), good = H[1](F[1](w)), why = `Πρώτα f(${w}) = ${ε(F[1](w))}, και μετά g(${ε(F[1](w))}) = ${ε(good)}.`, bad = [F[1](H[1](w)), F[1](w), H[1](w), w].filter(t => t !== good);
  return new Set(bad).size < 2 ? null : choice(r, { hand: 'word', ask: `Η μηχανή της f ${F[0]}. Η μηχανή της g ${H[0]}. Τι αφήνουν στην ταινία για το g(f(${w}));`, right: [ε(good), why], wrong: bad.map(t => [ε(t), t === F[1](w) ? `Αυτό είναι το f(${w}). Πρέπει να τρέξει και η g. ${why}` : t === F[1](H[1](w)) ? `Εδώ έτρεξε πρώτα η g. ${why}` : why]) });
};

/* Most points first, as in docs/adventure.md. */
export default {
  'countable-or-not': [which(SETS.slice(0, 7).concat(SETS.filter(x => /^ℝ|^όλες|^όλα/.test(x[0])))), which(SETS), reason(SETS)],
  'recursive-function': [twoInRow, S.functions],
  'uncountable-inside': [S.inside],
  'recursive-language': [S.decides],
  'runs-forever': [verdictOf, S.loopsClaims],
  'recursive-closure': [S.closed],
  'finite-description': [which(TEXT), reason(TEXT.concat(SETS.filter(x => !x[1]).slice(0, 6)))],
  'cf-recursive': [pieces, S.cfClaims],
  'recursively-enumerable': [S.enumerable],
  'diagonal-proof': [S.diagonalProof],
  'run-in-turns': [together, S.turns],
  'endless-search': [find, S.searching],
  diagonal: [newRow(3), newRow(4), mixed(newRow(5), digits)],
  'church-turing': [S.algorithms],
  'free-choices': [howFree, reason(FREE)],
  'machine-run': [steps(2), steps(3), endOf],
  'countable-list': [place, inTurn, pairs],
  'one-per-real': [which(REAL, TEXT), reason(REAL.concat(TEXT.slice(0, 4)))],
  'tape-head': [steps(1), steps(2)],
  'machines-in-a-row': [inRow],
  'cross-out': [crossed, S.crossClaims],
  'many-tapes': [S.tapes]
};
