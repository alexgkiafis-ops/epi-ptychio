/* Everything the book can ask: what a :::try or a :::problem says about its answer, read from the text. Whether an answer holds is said by judge.js. No page.

     specOf(block, { refs, named, alphabet }) → { spec, complaints }     what a :::try or :::problem asks, as plain data that can travel to the page
       spec: { ask, language?, alphabet, right: [answer…], wrong: [{ answer, word?, why }…], … and what the kind needs }
       answer, by ask:
         word        'ab', '' for ε                                      words       ['', 'ab']
         yesno       { says: true | false, why: index | null }           truth       the same, with Σωστό and Λάθος
         choice      [index…]                                            number      '8', '17.5' for 17,5
         regex       '(a ∪ b)*ab'                                        grammar     'S → aSb | ε'
         automaton   a machine of src/theory                             missing     the given one with its holes filled
         pushdown    a machine of src/theory                             derivation  ['S', 'aSb', 'ab']
         pump        { word } or { i } or { cut: ['a', 'a', 'bb'] }      path        ['q0', 'q1']
         order       [id…]       blanks   [index…]       sort   [index of the box…]                paper   nothing: he ticks for himself
       spec.look: how the author has written his first right: { names, notes, seats } of an automaton, { names, notes } of a stack machine. Notes are what each state remembers
     drawnAnswer(spec) → that answer as a drawing, for strokes.js and figure.js: with its notes, and on the seats of the one that was given
     KINDS        name → what it needs, for the checker and for the documents
     pack(language) → what of it goes to the page: judge.js makes the language of it again */
import { isDeterministic, minimize, run } from '../theory/automata.js';
import { derivation } from '../theory/grammar.js';
import { language } from './lang.js';
import { automaton, pushdown, rules } from './machines.js';
import { letters, tell, unword } from './names.js';
import { field, fields, items, parts, whole } from './parse.js';

export const KINDS = {
  word: { does: 'γράφει μια λέξη', needs: ['language|right'] }, words: { does: 'γράφει όλες τις λέξεις ενός συνόλου', needs: ['language|right'] },
  yesno: { does: 'λέει ναι ή όχι, και γιατί', needs: ['right'] }, truth: { does: 'λέει Σωστό ή Λάθος, και γιατί', needs: ['right'] },
  choice: { does: 'διαλέγει μία ή περισσότερες απαντήσεις', needs: ['options'] }, number: { does: 'γράφει έναν αριθμό', needs: ['right'] },
  regex: { does: 'γράφει κανονική έκφραση', needs: ['language', 'right', 'wrong'], tests: true }, automaton: { does: 'φτιάχνει αυτόματο', needs: ['language', 'right', 'wrong'], tests: true },
  missing: { does: 'βάζει ό,τι λείπει από ένα αυτόματο', needs: ['automaton', 'language', 'right'], tests: true }, grammar: { does: 'γράφει γραμματική', needs: ['language', 'right', 'wrong'], tests: true },
  pushdown: { does: 'γράφει αυτόματο στοίβας', needs: ['language', 'right', 'wrong'], tests: true }, derivation: { does: 'βγάζει μια λέξη από το S, βήμα βήμα', needs: ['grammar', 'word'] },
  path: { does: 'λέει από ποιες καταστάσεις περνάει μια λέξη', needs: ['automaton', 'word'] }, pump: { does: 'παίζει την άντληση', needs: ['language', 'n', 'ask'] },
  order: { does: 'βάζει τα βήματα μιας απόδειξης στη σειρά', needs: ['steps'] }, blanks: { does: 'συμπληρώνει τα κενά ενός κειμένου', needs: ['text'] },
  sort: { does: 'βάζει κάθε πράγμα εκεί που ανήκει', needs: ['boxes', 'items'] }, paper: { does: 'γράφει στο χαρτί και βάζει μόνος του βαθμό', needs: ['solution', 'corrector'] }
};
const YES = { ναι: true, σωστό: true, όχι: false, λάθος: false };
const HOLE = /(?<!\\)\[([^\[\]]+)\]/g;

export const drawnAnswer = ({ right, names, notes, seats, look }) => ({ machine: right[0], names: { ...names, ...look?.names }, notes: Array.isArray(look?.notes) ? look.notes : { ...notes, ...look?.notes }, seats: seats ?? look?.seats });

/* ---------- From the text ---------- */
export function pack(l) {
  if (!l) return null;
  if (l.machine) { const m = minimize(l.machine) ?? l.machine; return { alphabet: l.alphabet, machine: { alphabet: m.alphabet, states: m.states, start: m.start, finals: m.finals, moves: m.moves } }; }
  if (l.pushdown) return { alphabet: l.alphabet, pushdown: l.pushdown };
  return l.source.startsWith('{') || l.source.startsWith('not') || !l.grammar ? { alphabet: l.alphabet, source: l.source } : { alphabet: l.alphabet, grammar: l.grammar };
}
export function specOf(b, { refs, named, alphabet: usual } = {}) {
  const complaints = [], complain = (line, what, fix = '') => complaints.push({ line, what, fix }), ask = field(b, 'answer')?.value.split(/\s+/)[0] ?? '', kind = KINDS[ask];
  if (!ask) { complain(b.line, 'Δεν λέει τι απάντηση περιμένει.', `answer: και ένα από ${Object.keys(KINDS).join(', ')}`); return { spec: null, complaints }; }
  if (!kind) { complain(field(b, 'answer').line, `Δεν υπάρχει απάντηση «${ask}».`, `Υπάρχουν: ${Object.keys(KINDS).join(', ')}.`); return { spec: null, complaints }; }
  for (const n of kind.needs) if (!n.split('|').some(k => field(b, k))) complain(field(b, 'answer').line, `Στο answer: ${ask} λείπει ${n.split('|').map(k => `${k}:`).join(' ή ')}.`, NEED[n] ?? '');
  const looks = new Map(), spec = { ask }, own = letters(field(b, 'alphabet')?.value), source = field(b, 'language');
  if (source) try { const l = language(whole(source), { alphabet: own.length ? own : usual, refs, named }); spec.language = pack(l); spec.alphabet = l.alphabet; spec.exact = !!l.exact; } catch (e) { complain(source.line, e.message, e.fix); }
  spec.alphabet ??= own.length ? own : ['a', 'b'];
  for (const k of ['upto', 'length', 'states', 'n']) { const f = field(b, k); if (f) { spec[k] = parseInt(f.value, 10); if (!Number.isInteger(spec[k])) complain(f.line, `Το ${k}: θέλει έναν αριθμό.`, `${k}: 3`); } }
  const list = key => items([...field(b, key)?.value ? [{ text: field(b, key).value, line: field(b, key).line }] : [], ...field(b, key)?.lines ?? []].filter(l => l.text.trim()));
  const given = key => { const f = field(b, key); if (!f) return null; if (f.value.startsWith('#')) { const m = refs?.(key, f.value.slice(1)); if (!m) complain(f.line, `Δεν υπάρχει ${key} με όνομα ${f.value} σε αυτό το κεφάλαιο.`, `:::draw ${key} Τίτλος ${f.value}`); return m && { machine: m, grammar: m }; } return key === 'grammar' ? rules([...f.value ? [{ text: f.value, line: f.line }] : [], ...f.lines], own) : automaton(f.lines, { alphabet: own }); };
  /** right: and wrong: as answers of this kind. lines: what stands below the key, for whatever does not fit beside it. */
  const answer = (value, f) => {
    const below = f.lines.filter(l => l.text.trim());
    switch (ask) {
      case 'word': return unword(value);
      case 'words': return value.trim() === '∅' ? [] : value.replace(/[{}]/g, '').split(/[,\s]+/).filter(Boolean).map(unword);
      case 'yesno': case 'truth': { const v = YES[value.toLowerCase()]; if (v === undefined) complain(f.line, `Το «${value}» δεν είναι απάντηση.`, ask === 'yesno' ? 'ναι ή όχι' : 'σωστό ή λάθος'); return { says: v, why: null }; }
      case 'regex': return value;
      case 'grammar': return [value, ...below.map(l => l.text)].filter(t => t.trim()).join('\n').replace(/ ; /g, '\n');
      case 'automaton': case 'missing': { const r = automaton([...value ? [{ text: value, line: f.line }] : [], ...f.lines], { alphabet: spec.alphabet }); complaints.push(...r.complaints); looks.set(r.machine, { names: r.names, notes: r.notes, seats: r.seats }); return r.machine; }
      case 'pushdown': { const key = k => { const l = below.find(l => l.text.trim().startsWith(k + ':')); return l && { value: l.text.trim().slice(k.length + 1).trim(), line: l.line }; }, r = pushdown({ start: key('start'), final: key('final'), moves: below.filter(l => !/^\s*[a-z]+:/.test(l.text)), alphabet: spec.alphabet }); complaints.push(...r.complaints); looks.set(r.machine, { names: r.names, notes: r.notes }); return r.machine; }
      case 'pump': return spec.job === 'word' ? { word: unword(value) } : spec.job === 'i' ? { i: +value } : { cut: value.split('|').map(unword) };
      case 'derivation': return value.split(/⇒|=>/).map(unword);
      case 'number': return value.trim().replace(',', '.');
      case 'path': return value.split(/[\s,]+/).filter(Boolean).map(q => q.replace(/_/g, ''));
      default: return value.trim();
    }
  };
  if (ask === 'choice') { spec.options = list('options').map(o => { const [text, why = ''] = parts(o.text); if (o.mark !== '+' && o.mark !== '-') complain(o.line, 'Κάθε επιλογή αρχίζει με + ή με -.', '+ η σωστή :: γιατί'); return { text, why, ok: o.mark === '+', line: o.line }; }); spec.right = [spec.options.flatMap((o, i) => o.ok ? [i] : [])]; if (field(b, 'options') && (spec.options.length < 2 || !spec.right[0].length)) complain(field(b, 'options').line, 'Θέλει τουλάχιστον δύο επιλογές, και μία σωστή με +.', '+ η σωστή :: γιατί\n- η λάθος :: γιατί όχι'); }
  if ((ask === 'yesno' || ask === 'truth') && field(b, 'reasons')) { spec.reasons = list('reasons').map(o => { const [text, why = ''] = parts(o.text); return { text, why, ok: o.mark === '+', line: o.line }; }); if (spec.reasons.length < 2 || !spec.reasons.some(r => r.ok)) complain(field(b, 'reasons').line, 'Οι λόγοι είναι τουλάχιστον δύο, και ένας σωστός με +.', '+ ο σωστός λόγος\n- ένας λάθος :: γιατί δεν στέκει'); }
  if (ask === 'order') {
    const cards = list('steps').filter(s => typeof s.mark === 'number'); spec.steps = cards.map((s, i) => ({ id: `s${s.mark}`, text: s.text, needs: s.after ? s.after.map(n => `s${n}`) : i ? [`s${cards[i - 1].mark}`] : [], line: s.line }));
    for (const s of cards) for (const n of s.after ?? []) if (!cards.some(c => c.mark === n)) complain(s.line, `Το βήμα ${s.mark} περιμένει το ${n}, που δεν υπάρχει.`, `${s.mark} after ${s.mark - 1}. …`);
    if (field(b, 'steps') && cards.length < 3) complain(field(b, 'steps').line, 'Τρία βήματα τουλάχιστον, αλλιώς δεν έχει τι να βάλει στη σειρά.', '1. …');
    spec.cards = fields(b, 'wrong').flatMap((f, i) => { const [text, why = ''] = parts(f.value); if (!why) complain(f.line, 'Το βήμα που δεν ανήκει δεν λέει γιατί.', 'wrong: Διαλέγω το y. :: Το y το διαλέγει ο αντίπαλος.'); return [{ id: `w${i}`, text, why }]; });
    spec.right = [spec.steps.map(s => s.id)];
  }
  if (ask === 'blanks') {
    const f = field(b, 'text'); spec.lines = [...f?.value ? [f.value] : [], ...(f?.lines ?? []).map(l => l.text)].join('\n').trim().split(/\n/).map(t => t.trim()).filter(Boolean); spec.holes = [];
    for (const l of [...f?.value ? [{ text: f.value, line: f.line }] : [], ...f?.lines ?? []]) for (const [, inside] of l.text.matchAll(HOLE)) { const all = inside.split(/\s\/\s/).map(t => { const [text, why = ''] = parts(t); return { text, why }; }); if (all.length < 2) complain(l.line, `Το κενό [${inside}] έχει μόνο μία επιλογή.`, '[η σωστή / μια λάθος :: γιατί όχι]'); if (all.slice(1).some(o => !o.why)) complain(l.line, `Στο κενό [${inside.slice(0, 30)}] μια λάθος επιλογή δεν λέει γιατί.`, '[η σωστή / μια λάθος :: γιατί όχι]'); spec.holes.push(all.map((o, i) => ({ ...o, ok: !i }))); }
    if (f && !spec.holes.length) complain(f.line, 'Το κείμενο δεν έχει κανένα κενό.', 'Έστω ότι η L είναι [κανονική / πεπερασμένη :: …].');
    spec.right = [spec.holes.map(() => 0)];
  }
  if (ask === 'sort') {
    spec.boxes = (field(b, 'boxes')?.value ?? '').split(/\s\/\s/).map(t => t.trim()).filter(Boolean); if (field(b, 'boxes') && spec.boxes.length < 2) complain(field(b, 'boxes').line, 'Θέλει δύο κουτιά τουλάχιστον.', 'boxes: αριθμήσιμο / μη αριθμήσιμο');
    spec.items = list('items').map(o => { const [text, box = '', why = ''] = parts(o.text), at = spec.boxes.indexOf(box); if (at < 0) complain(o.line, `Το κουτί «${box}» δεν υπάρχει.`, `- ${text} :: ${spec.boxes[0] ?? 'κουτί'} :: γιατί. Κουτιά: ${spec.boxes.join(' / ')}`); if (!why) complain(o.line, `Το «${text.slice(0, 30)}» δεν λέει γιατί.`, `- ${text} :: ${box || spec.boxes[0]} :: γιατί`); return { text, box: at, why, line: o.line }; });
    spec.right = [spec.items.map(i => i.box)];
  }
  if (ask === 'pump') {
    spec.job = field(b, 'ask')?.value ?? ''; spec.lemma = /context|συμφρ/.test(field(b, 'lemma')?.value ?? '') ? 'contextFree' : 'regular';
    if (field(b, 'ask') && !['word', 'i', 'cut'].includes(spec.job)) complain(field(b, 'ask').line, `Το ask: δεν λέει τι κάνει ο αναγνώστης.`, 'ask: word (διαλέγει τη λέξη), ask: i (διαλέγει το i), ask: cut (κόβει αυτός)');
    if (field(b, 'word')) spec.word = unword(field(b, 'word').value); else if (spec.job !== 'word') complain(b.line, 'Λείπει η λέξη που κόβεται.', 'word: aaabbb');
    if (field(b, 'cut')) { spec.cut = field(b, 'cut').value.split('|').map(unword); const n = spec.lemma === 'regular' ? 3 : 5; if (spec.cut.length !== n || spec.cut.join('') !== spec.word) complain(field(b, 'cut').line, `Το cut: πρέπει να έχει ${n} κομμάτια που μαζί κάνουν τη λέξη ${tell(spec.word ?? '')}.`, n === 3 ? 'cut: a | a | abbb   (x, y, z)' : 'cut: a | a | ab | b | b   (u, v, x, y, z)'); } else if (spec.job === 'i') complain(b.line, 'Λείπει πώς κόβεται η λέξη.', 'cut: a | a | abbb');
  }
  if (ask === 'missing' || ask === 'path') { const g = given('automaton'); if (g) { complaints.push(...g.complaints ?? []); spec.given = g.machine; spec.names = g.names; spec.notes = g.notes; spec.seats = g.seats; spec.holes = g.missing ?? { arrows: [], finals: [] }; if (ask === 'missing' && !spec.holes.arrows.length && !spec.holes.finals.length) complain(field(b, 'automaton').line, 'Από το αυτόματο δεν λείπει τίποτα.', 'a → ? για βέλος που λείπει, (q1)? για το αν είναι τελική.'); } }
  if (ask === 'derivation') { const g = given('grammar'); if (g) { complaints.push(...g.complaints ?? []); spec.grammar = g.grammar; } }
  if (['derivation', 'path'].includes(ask) && field(b, 'word')) spec.word = unword(field(b, 'word').value);
  if (ask === 'automaton') { const k = field(b, 'kind')?.value ?? 'deterministic'; if (!['deterministic', 'any'].includes(k)) complain(field(b, 'kind').line, `Το kind: «${k}» δεν υπάρχει.`, 'kind: deterministic (αν δεν πεις τίποτα) ή kind: any για μη ντετερμινιστικό'); spec.kind = k === 'any' ? 'any' : 'deterministic'; }

  if (!spec.right) spec.right = fields(b, 'right').flatMap(f => ask === 'yesno' || ask === 'truth' ? [{ ...answer(f.value, f), why: spec.reasons ? spec.reasons.findIndex(r => r.ok) : null }] : ask === 'number' ? f.value.split(/,?\s+/).map(v => answer(v, f)) : ask === 'pump' && spec.job === 'i' ? f.value.split(/[\s,]+/).map(v => answer(v, f)) : [answer(f.value, f)]);
  if (ask === 'path' && spec.given && spec.word !== undefined) { const p = isDeterministic(spec.given) ? run(spec.given, spec.word).map(s => s.at[0]) : null; if (!p) complain(field(b, 'automaton').line, 'Το αυτόματο δεν είναι ντετερμινιστικό, άρα δεν υπάρχει ένας μόνο δρόμος.', 'Βάλε ένα βέλος για κάθε γράμμα.'); else spec.right = [p]; }
  if (ask === 'derivation' && spec.grammar && spec.word !== undefined && !spec.right.length) { const d = derivation(spec.grammar, spec.word); if (!d) complain(field(b, 'word').line, `Η ${tell(spec.word)} δεν βγαίνει από αυτή τη γραμματική.`, 'Άλλαξε τη λέξη ή τους κανόνες.'); else spec.right = [d.map(f => f.form.join(''))]; }
  if (ask !== 'order') spec.wrong = fields(b, 'wrong').map(f => {
    const cut = parts(f.value), tests = kind.tests, value = cut[0], word = tests ? cut[1] : undefined, why = (tests ? cut[2] : cut[1]) ?? '';
    if (tests && !word) complain(f.line, `Η λάθος απάντηση δεν λέει σε ποια λέξη αποτυγχάνει.`, `wrong: ${value || '…'} :: ab :: γιατί το κάνει κάποιος`);
    if (!why && !tests) complain(f.line, 'Η λάθος απάντηση δεν λέει γιατί είναι λάθος.', `wrong: ${value || '…'} :: γιατί`);
    return { answer: answer(value, f), ...tests && word && { word: unword(word) }, why, line: f.line, text: value };
  });
  if (looks.has(spec.right?.[0])) spec.look = looks.get(spec.right[0]);
  spec.lines_ = fields(b, 'right').map(f => f.line);
  return { spec, complaints };
}
const NEED = { language: 'language: regex (a ∪ b)*ab, ή grammar S → aSb | ε, ή anbn, ή {a^i b^j | i ≠ j}', right: 'right: μια σωστή απάντηση, όπως θα την έγραφε ο αναγνώστης', wrong: 'wrong: μια λάθος απάντηση :: η λέξη όπου αποτυγχάνει :: γιατί το κάνει κάποιος', options: 'options: και από κάτω + σωστή, - λάθος :: γιατί', 'language|right': 'language: για ό,τι λέξη ανήκει, ή right: ab', steps: 'steps: και από κάτω 1. … 2. …', text: 'text: και από κάτω το κείμενο με [σωστό / λάθος :: γιατί]', n: 'n: 4', ask: 'ask: word ή i ή cut', corrector: 'corrector: και από κάτω - 5 :: τι θέλει να δει', solution: 'solution: ολόκληρη η λύση' };
