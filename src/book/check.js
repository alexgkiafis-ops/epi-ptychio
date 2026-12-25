/* Is what a chapter says true? Everything that a machine can know about it is tried here (docs/book-format.md, «Ο έλεγχος»). No page: tools/book.mjs and test/book.test.js ask.

     checkChapter(chapter, { chapters, planned, skills, exams, named }) → [{ line, what, fix, note }…]   in the order of the file. note: true, worth a look, nothing is broken
       chapter    from parse.js          chapters   all of them, for what one says about another          planned   id → title of those that are not written yet
       skills     (id) → is there one    exams      ['2026-06'…]                                         named     (name) → a language of src/theory/languages.js or of a langs.js
     machinesOf(chapter) → (kind, id) → the machine or grammar that is drawn under that name in this chapter
     drawn(block) → what a :::draw holds, read by machines.js: { machine | grammar, …, complaints }
     setsOf(block) → the sets of a :::draw sets, by their names: [[name, [what is in it…]]…]          placesOf(show, [name, name]) → which places «L_1 ∩ L̅_2» colours: 'out' 'a' 'b' 'both', or null
     PARTS        the parts of the book, as `part:` writes them */
import { accepts as runs, isDeterministic } from '../theory/automata.js';
import { accepts as makes, derivation, differ as differG, tree, twoTrees } from '../theory/grammar.js';
import { accepts as takes } from '../theory/pushdown.js';
import { answer as asked, run as runT } from '../theory/turing.js';
import { KINDS, specOf } from './answers.js';
import { judge, langOf, wanted } from './judge.js';
import { differ, firsts, language } from './lang.js';
import { automaton, pushdown, rules, turing } from './machines.js';
import { letters, tell, unword } from './names.js';
import { field, fields, inline, items, nearest, parts, walk, whole } from './parse.js';

export const PARTS = ['Πριν αρχίσεις', 'Θέμα 1', 'Θέμα 2', 'Θέμα 3', 'Θέμα 4', 'Στο τέλος'];
/* Words that make somebody who does not see it feel stupid. */
const NEVER = [[/προφαν(ώς|ές|ή)/i, 'προφανώς'], [/(^|[^Α-Ωα-ωά-ώ])(απλώς|απλά)(?![Α-Ωα-ωά-ώ])/i, 'απλώς'], [/εύκολα (βλέπουμε|φαίνεται|αποδεικν|προκύπτ|βλέπεις)/i, 'εύκολα βλέπουμε'], [/είναι (εύκολο|φανερό|σαφές) (να|ότι|πως)/i, 'είναι φανερό ότι'], [/ως γνωστόν?/i, 'ως γνωστόν']];

export function drawn(b) {
  const own = letters(field(b, 'alphabet')?.value), sigma = own.length ? own : undefined;
  if (b.kind === 'automaton') return automaton(b.raw, { alphabet: sigma, place: field(b, 'place') && [...field(b, 'place').value ? [{ text: field(b, 'place').value, line: field(b, 'place').line }] : [], ...field(b, 'place').lines] });
  const moves = [...field(b, 'moves')?.value ? [{ text: field(b, 'moves').value, line: field(b, 'moves').line }] : [], ...field(b, 'moves')?.lines ?? [], ...b.raw];
  if (b.kind === 'pushdown') return pushdown({ start: field(b, 'start'), final: field(b, 'final'), moves, alphabet: sigma, stack: field(b, 'stack') });
  if (b.kind === 'turing') return turing({ start: field(b, 'start'), halt: field(b, 'halt'), moves, diagram: field(b, 'diagram'), alphabet: sigma });
  if (b.kind === 'grammar') return rules(b.raw, sigma);
  return { complaints: [] };
}
export function machinesOf(chapter) {
  const all = new Map();
  walk(chapter.nodes, n => { if (n.name === 'draw' && n.id && ['automaton', 'pushdown', 'grammar'].includes(n.kind)) { const d = drawn(n); all.set(`${n.kind} ${n.id}`, d.machine ?? d.grammar); } });
  return (kind, id) => all.get(`${kind} ${id}`) ?? undefined;
}
/** The words of a line «in: ε, ab» */
export const listed = f => f ? f.value.split(/[\s,]+/).filter(Boolean).map(unword) : [];

export function checkChapter(chapter, { chapters = [], planned = new Map(), skills = () => true, exams = null, named = () => undefined } = {}) {
  const out = chapter.complaints.map(c => ({ ...c, note: false })), refs = machinesOf(chapter), others = new Map(chapters.map(c => [c.id, c]));
  const say = (line, what, fix = '') => out.push({ line, what, fix, note: false }), hint = (line, what, fix = '') => out.push({ line, what, fix, note: true });
  others.set(chapter.id, chapter);

  /* ----- sentences ----- */
  function sentence(text, line) {
    if (!text) return;
    for (const [bad, word] of NEVER) if (bad.test(text)) hint(line, `Γράφει «${word}» ή κάτι παρόμοιο.`, 'Όποιος δεν το βλέπει νιώθει χαζός. Πες τον λόγο, ή σβήσ’ το.');
    if ((text.replace(/\\`/g, '').split('`').length - 1) % 2) say(line, 'Ένα ` δεν κλείνει.', '`a^n b^n`');
    const bare = text.replace(/`[^`]*`/g, '');
    if ((bare.match(/\[\[/g) ?? []).length !== (bare.match(/\]\]/g) ?? []).length) say(line, 'Ένα [[ δεν κλείνει.', '[[κατάσταση|state]]');
    const look = list => { for (const p of list) { if (p.kids) look(p.kids); if (p.t === 'link') link(p.to, line); if (p.t === 'term' && !p.en) hint(line, `Ο όρος «${p.lemma}» δεν έχει αγγλικά.`, `[[${p.shown}|english]], για το λεξικό.`); if (p.t === 'text' && /\*\*/.test(p.s)) hint(line, 'Δύο αστέρια μόνα τους.', 'Για έντονα **έτσι**. Αν είναι έκφραση, βάλ’ τη σε `…`.'); } };
    look(inline(text));
  }
  function link(to, line) {
    if (/^https?:/.test(to)) return void say(line, `Σύνδεσμος έξω από το βιβλίο: ${to}`, 'Το βιβλίο στέκεται μόνο του. Εξήγησέ το εδώ.');
    if (to[0] === '?') { const t = to.slice(1).trim().toLowerCase(); if (![...others.values()].some(c => termsOf(c).some(x => x.lemma.toLowerCase() === t))) (planned.size ? hint : say)(line, `Κανένα κεφάλαιο δεν εξηγεί ακόμα τον όρο «${to.slice(1)}».`, 'Εκεί που εξηγείται γράφεται [[όρος|english]], ή έχει :::def.'); return; }
    const [id, at] = to.split('#'), there = id ? others.get(id) : chapter;
    if (!there) return void (planned.has(id) ? hint(line, `Το κεφάλαιο «${id}» δεν έχει γραφτεί ακόμα.`) : say(line, `Δεν υπάρχει κεφάλαιο «${id}».`, `${nearest(id, [...others.keys(), ...planned.keys()]) ? `Μήπως το ${nearest(id, [...others.keys(), ...planned.keys()])}; ` : ''}Γράφεται χωρίς τον αριθμό: [κείμενο](automata), [κείμενο](automata#state).`));
    if (at && !there.ids.has(at)) (there === chapter ? say : hint)(line, `Στο «${there.id}» δεν υπάρχει #${at}.`, `Υπάρχουν: ${[...there.ids.keys()].slice(0, 12).map(i => '#' + i).join(' ')}`);
  }

  /* ----- languages and words ----- */
  const lang = (b, key = 'language') => { const f = field(b, key); if (!f) return null; try { return language(whole(f), { alphabet: letters(field(b, 'alphabet')?.value), also: [...[...fields(b, 'in'), ...fields(b, 'out')].flatMap(listed).join('')], refs, named }); } catch (e) { say(f.line, e.message, e.fix); return null; } };
  function wordsOf(b, has, of) {
    for (const [key, want] of [['in', true], ['out', false]]) for (const f of fields(b, key)) for (const w of listed(f)) if (!!has(w) !== want) say(f.line, `Η ${tell(w)} ${want ? 'δεν ανήκει' : 'ανήκει'} ${of}.`, want ? 'Βγάλ’ την από το in:, ή διόρθωσε τη γλώσσα.' : 'Βγάλ’ την από το out:, ή διόρθωσε τη γλώσσα.');
  }
  function compared(l, other, line, who, most) {
    const d = differ(l, other, most);
    if (d) say(line, `${who} δεν δίνει αυτή τη γλώσσα: η ${tell(d.word)} ${d.there ? 'ανήκει στη γλώσσα και αυτό την απορρίπτει' : 'δεν ανήκει στη γλώσσα και αυτό τη δέχεται'}.`, 'Διόρθωσε το ένα από τα δύο.');
    else if (d === undefined) hint(line, `${who}: η σύγκριση με τη γλώσσα δεν τελείωσε.`, 'Γράψε τη γλώσσα πιο απλά, ή κάνε το σχέδιο μικρότερο.');
  }

  /* ----- drawings ----- */
  function drawing(b) {
    const d = drawn(b); for (const c of d.complaints) say(c.line, c.what, c.fix);
    const ok = !d.complaints.length, l = lang(b), at = field(b, 'language')?.line ?? b.line, tried = fields(b, 'run').flatMap(listed);
    if (b.kind === 'automaton' && ok) {
      if (d.missing.arrows.length || d.missing.finals.length) say(b.line, 'Ένα σχέδιο που λείπει κάτι ανήκει σε ερώτηση.', ':::try με answer: missing');
      if (l) compared(l, { machine: d.machine }, at, 'Το αυτόματο'); else if (!field(b, 'language')) hint(b.line, 'Το αυτόματο δεν λέει ποια γλώσσα δέχεται, άρα κανείς δεν το ελέγχει.', 'language: regex …');
      wordsOf(b, w => runs(d.machine, w), 'σε όσες δέχεται το αυτόματο');
      for (const w of tried) if ([...w].some(c => !d.machine.alphabet.includes(c))) say(field(b, 'run').line, `Η ${tell(w)} έχει γράμμα που δεν διαβάζει το αυτόματο.`, `Αλφάβητο: ${d.machine.alphabet.join(' ')}`);
      const show = field(b, 'show'); for (const s of show?.value.split(/\s+/).filter(Boolean) ?? []) if (!['drawing', 'table', 'formal'].includes(s)) say(show.line, `Το show: δεν ξέρει «${s}».`, 'show: drawing table formal, όσα από αυτά θέλεις');
    }
    if (b.kind === 'pushdown' && ok) { const has = w => takes(d.machine, w); if (l) compared(l, { alphabet: d.machine.alphabet, has }, at, 'Το αυτόματο στοίβας', 9); else if (!field(b, 'language')) hint(b.line, 'Το αυτόματο στοίβας δεν λέει ποια γλώσσα δέχεται.', 'language: {a^n b^n | n ≥ 0}'); wordsOf(b, has, 'σε όσες δέχεται το αυτόματο στοίβας'); }
    if (b.kind === 'turing' && ok && d.machine) {
      const says = w => asked(d.machine, w), answers = d.machine.halts.some(h => /^(no|n|όχι)$/i.test(h));
      for (const [key, want] of [['in', 'yes'], ['out', answers ? 'no' : 'loop']]) for (const f of fields(b, key)) for (const w of listed(f)) { const got = says(w); if (got !== want) say(f.line, `Με είσοδο ${tell(w)} η μηχανή ${{ yes: d.machine.halts.some(h => /^(yes|y|ναι)$/i.test(h)) ? 'λέει ναι' : 'σταματάει', no: 'λέει όχι', loop: 'δεν σταματάει' }[got] ?? 'κολλάει'}.`, key === 'in' ? 'in: όσες δέχεται' : 'out: όσες δεν δέχεται'); }
      for (const w of tried) { const r = runT(d.machine, w, { limit: 5000 }); if (r.end === 'stuck') say(field(b, 'run').line, `Με είσοδο ${tell(w)} η μηχανή κολλάει στην ${r.state}: λείπει κίνηση.`, 'Συμπλήρωσε την κίνηση που λείπει.'); }
      if (l) for (const w of short(d.machine.symbols.filter(c => l.alphabet.includes(c)), 6)) { const got = says(w); if ((got === 'yes') !== l.has(w)) { say(at, `Η μηχανή δεν συμφωνεί με τη γλώσσα στην ${tell(w)}.`, 'Διόρθωσε το ένα από τα δύο.'); break; } }
    }
    if (b.kind === 'grammar' && ok) { const g = d.grammar, has = w => makes(g, w) === true; if (l) compared(l, { alphabet: d.alphabet, grammar: g }, at, 'Η γραμματική'); else if (!field(b, 'language')) hint(b.line, 'Η γραμματική δεν λέει ποια γλώσσα βγάζει.', 'language: {a^n b^n | n ≥ 0}'); wordsOf(b, has, 'σε όσες βγάζει η γραμματική'); }
    if (b.kind === 'derivation' || b.kind === 'tree') {
      const g = grammarIn(b), w = field(b, 'word');
      if (!g) return;
      if (!w && !(b.kind === 'derivation' && field(b, 'steps'))) return void say(b.line, 'Λείπει η λέξη.', 'word: aabb');
      if (w && !(b.kind === 'derivation' ? derivation : tree)(g, unword(w.value))) return void say(w.line, `Η ${tell(unword(w.value))} δεν βγαίνει από αυτή τη γραμματική.`, 'Άλλαξε τη λέξη ή τους κανόνες.');
      if (b.kind === 'tree' && field(b, 'trees')?.value === '2' && !twoTrees(g, unword(w.value))) say(field(b, 'trees').line, `Η ${tell(unword(w.value))} έχει μόνο ένα δέντρο.`, 'Σβήσε το trees: 2, ή άλλαξε τη λέξη.');
      const s = field(b, 'steps'); if (s) { const forms = whole(s).split(/⇒|=>/).map(unword), r = judge({ ask: 'derivation', grammar: g, word: w ? unword(w.value) : forms.at(-1) }, forms); if (!r.ok && w) say(s.line, r.says, 'Κάθε ⇒ είναι ένας κανόνας.'); else if (!r.ok && !/μη τερματικό/.test(r.says)) say(s.line, r.says, 'Κάθε ⇒ είναι ένας κανόνας.'); }
    }
    if (['word', 'tape', 'stack', 'sets', 'classes', 'flow', 'grid'].includes(b.kind) && !b.raw.some(l => l.text.trim())) say(b.line, `Το :::draw ${b.kind} είναι άδειο.`, 'Δες το παράδειγμα στο docs/book-format.md.');
    if (b.kind === 'word') groups(b.raw).forEach(g => { const n = g[0].text.split(' | ').length; for (const r of g) if (r.text.split(' | ').length !== n) say(r.line, `Η γραμμή έχει ${r.text.split(' | ').length} κομμάτια και η λέξη ${n}.`, 'aa | a | bbb και από κάτω x | y | z'); });
    if (b.kind === 'tape') for (const r of b.raw.filter(l => l.text.trim())) { const n = (r.text.split(' | ')[0].match(/\[[^\]]*\]/g) ?? []).length; if (n !== 1) (n ? say : hint)(r.line, n ? 'Στην ταινία μία κεφαλή, σε αγκύλες.' : 'Η ταινία δεν δείχνει πού είναι η κεφαλή.', '▷ ⊔ [a] b | q1 | τι γίνεται εδώ'); }
    if (b.kind === 'sets') {
      const all = setsOf(b), show = field(b, 'show'), names = all.map(s => s[0]);
      if (all.length !== 2 && b.raw.some(l => l.text.trim())) say(b.line, all.length < 2 ? 'Λείπει ένα από τα δύο σύνολα.' : `Το σχέδιο έχει δύο σύνολα, όχι ${all.length}.`, 'A: 1 2 3\nB: 3 4\nshow: A ∪ B');
      else if (show && !placesOf(show.value, names)) say(show.line, `Δεν ξέρω τι να χρωματίσω για το «${show.value}».`, `Με τα ονόματα ${names.join(' και ')}: ∪ ∩ − και παρενθέσεις. Το συμπλήρωμα γράφεται ${names[0][0]}̅${names[0].slice(1)}.`);
    }
  }
  function grammarIn(b) {
    const f = field(b, 'grammar'); if (!f) { say(b.line, 'Λείπει η γραμματική.', 'grammar: #όνομα, ή grammar: S → aSb | ε'); return null; }
    if (f.value.startsWith('#')) { const g = refs('grammar', f.value.slice(1)); if (!g) say(f.line, `Δεν υπάρχει γραμματική ${f.value} σε αυτό το κεφάλαιο.`, `:::draw grammar Τίτλος ${f.value}`); return g; }
    const r = rules([...f.value ? [{ text: f.value, line: f.line }] : [], ...f.lines]); for (const c of r.complaints) say(c.line, c.what, c.fix); return r.grammar;
  }

  /* ----- what is asked ----- */
  function question(b) {
    const { spec, complaints } = specOf(b, { refs, named });
    for (const c of complaints) say(c.line, c.what, c.fix);
    if (!spec || complaints.length) return;
    const kind = KINDS[spec.ask], o = { named };
    spec.right.forEach((a, i) => { const r = judge(spec, a, o); if (!r.ok) say(spec.lines_[i] ?? field(b, 'answer').line, `Η σωστή απάντηση δεν περνάει: ${r.says}${r.why ? ` ${r.why}` : ''}`, 'Διόρθωσε την απάντηση, ή τη γλώσσα.'); });
    for (const w of spec.wrong ?? []) {
      const r = judge(spec, w.answer, o);
      if (r.ok) say(w.line, `Η «${w.text || 'λάθος απάντηση'}» είναι σωστή.`, 'Βάλ’ τη στο right:, ή άλλαξέ τη.');
      else if (r.unread) say(w.line, `Η λάθος απάντηση δεν διαβάζεται: ${r.says}`, 'Ένα λάθος που γίνεται διαβάζεται, αλλά δεν δίνει τη γλώσσα.');
      else if (kind.tests && r.word === undefined) say(w.line, `Πριν δοκιμαστεί λέξη: ${r.says}`, spec.ask === 'automaton' ? 'Συμπλήρωσε τα βέλη, ή γράψε kind: any.' : '');
      else if (kind.tests && w.word !== undefined && r.word !== w.word) say(w.line, `Αποτυγχάνει στην ${tell(r.word)}, όχι στην ${tell(w.word)}.`, `wrong: ${w.text || ''} :: ${tell(r.word)} :: …   Ο αναγνώστης βλέπει πάντα την πρώτη: πρώτα η πιο μικρή, μετά αλφαβητικά.`);
    }
    if (spec.ask === 'automaton' && spec.states && spec.right.length && !spec.right.some(m => m.states.length <= spec.states)) say(field(b, 'states').line, `Λέει ότι γίνεται με ${spec.states} ${spec.states === 1 ? 'κατάσταση' : 'καταστάσεις'}, αλλά η σωστή απάντηση έχει ${Math.min(...spec.right.map(m => m.states.length))}.`, `states: ${Math.min(...spec.right.map(m => m.states.length))}, ή μια μικρότερη απάντηση στο right:`);
    if (spec.ask === 'word' && spec.language && !spec.right.length) { const l = langOf(spec.language, named); if (!firsts(l, 60).some(w => spec.length === undefined || w.length === spec.length)) say(b.line, 'Δεν βρήκα καμία λέξη που να κάνει.', 'Γράψε και right: μία που κάνει.'); }
    if (spec.ask === 'words' && spec.language) { const all = wanted(spec, langOf(spec.language, named)); if (all.length > 24) say(b.line, `Ζητάει ${all.length} λέξεις.`, 'upto: 3, για να είναι λίγες.'); if (!all.length && !spec.right.length) hint(b.line, 'Το σύνολο που ζητάει είναι άδειο.'); }
    if (['yesno', 'truth'].includes(spec.ask) && !spec.reasons && !field(b, 'why')) say(b.line, 'Δεν λέει πουθενά το γιατί.', 'reasons: με + και -, ή why: μια πρόταση');
    if (spec.ask === 'choice' && spec.options.some(x => !x.ok && !x.why)) say(spec.options.find(x => !x.ok && !x.why).line, 'Μια λάθος επιλογή δεν λέει γιατί.', '- η επιλογή :: γιατί δεν είναι αυτή');
    if (spec.reasons?.some(x => !x.ok && !x.why)) say(spec.reasons.find(x => !x.ok && !x.why).line, 'Ένας λάθος λόγος δεν λέει γιατί.', '- ο λόγος :: γιατί δεν στέκει');
    for (const [list, key] of [[spec.options, 'why'], [spec.reasons, 'why'], [spec.items, 'why']]) for (const x of list ?? []) { sentence(x.text, x.line); sentence(x[key], x.line); }
    for (const w of spec.wrong ?? []) sentence(w.why, w.line);
    for (const s of spec.steps ?? []) sentence(s.text, s.line);
  }

  /* ----- each block ----- */
  let spoken = null;
  walk(chapter.nodes, (n, inside) => {
    if (['p', 'h2', 'h3'].includes(n.type)) sentence(n.text, n.line);
    if (n.items) for (const i of n.items) sentence(i.text, i.line);
    if (n.type === 'table') for (const r of [n.head ?? [], ...n.rows]) for (const c of r) sentence(c, n.line);
    if (n.type === 'h2' && !n.id) say(n.line, `Η ενότητα «${n.text}» δεν έχει όνομα.`, `## ${n.text} #two-states   Με αυτό στέλνει κάποιος τη διεύθυνσή της.`);
    if (n.type !== 'block') return;
    if (n.title) sentence(n.title.replace(/\s*\|.*$/, ''), n.line);
    if (inside && ['head', 'try', 'problem', 'def', 'recipe', 'game', 'paper', 'solved'].includes(n.name) && !(n.name === 'paper' && ['problem', 'solved', 'recipe'].includes(inside.name)) && !(n.name === 'try' && inside.name === 'solved')) say(n.line, `Το :::${n.name} δεν μπαίνει μέσα σε :::${inside.name}.`, 'Γράψ’ το μετά από αυτό.');
    for (const f of fields(n, 'skills')) for (const s of f.value.split(/[\s,]+/).filter(Boolean)) if (!skills(s)) say(f.line, `Δεν υπάρχει δεξιότητα «${s}».`, 'Τα ονόματα είναι στο src/courses/k25/skills.');
    const empty = !n.body.length && !n.raw.some(l => l.text.trim());
    if (n.name === 'draw') drawing(n);
    if (n.name === 'example' || n.name === 'counter' || n.name === 'def') { const l = lang(n); if (l) wordsOf(n, l.has, 'στη γλώσσα'); else if (field(n, 'in') || field(n, 'out')) { if (!field(n, 'language')) say((field(n, 'in') ?? field(n, 'out')).line, 'Λέει λέξεις χωρίς να λέει τη γλώσσα.', 'language: regex …'); } if (empty && !n.fields.length) say(n.line, `Το :::${n.name} είναι άδειο.`); }
    if (n.name === 'def') { if (empty) say(n.line, 'Ο ορισμός δεν λέει τι είναι, με απλά λόγια.', 'Πρώτα μια απλή πρόταση, μετά exam: όπως το γράφει η εξέταση.'); if (!field(n, 'exam')) hint(n.line, 'Ο ορισμός δεν λέει πώς τον γράφει η εξέταση.', 'exam: …'); for (const f of fields(n, 'signs')) for (const s of items(f.lines)) if (parts(s.text).length < 2) say(s.line, 'Το σημάδι δεν εξηγείται.', '- δ :: λέει πού πάει από κάθε κατάσταση με κάθε γράμμα'); else sentence(parts(s.text)[1], s.line); if (!n.title.includes('|')) hint(n.line, `Ο όρος «${n.title}» δεν έχει αγγλικά.`, `:::def ${n.title} | english`); }
    if (n.name === 'recipe') {
      const steps = n.body.find(x => x.type === 'ol'), e = field(n, 'example'), done = e?.nodes.find(x => x.type === 'ol');
      if (!steps) say(n.line, 'Η συνταγή δεν έχει αριθμημένα βήματα.', '1. …\n2. …');
      if (!e) say(n.line, 'Η συνταγή δεν έχει παράδειγμα με αυτά τα βήματα.', 'example: Τι φτιάχνουμε, και από κάτω 1. … 2. …');
      else if (!done) say(e.line, 'Το παράδειγμα δεν ακολουθεί αριθμημένα βήματα.', 'Ένα βήμα για κάθε βήμα της συνταγής.');
      else if (steps && done.items.length !== steps.items.length) say(done.line, `Η συνταγή έχει ${steps.items.length} βήματα και το παράδειγμα ${done.items.length}.`, 'Ένα προς ένα, με την ίδια σειρά.');
    }
    if (n.name === 'solved') { for (const [k, s] of [['look', 'τι κοιτάς πρώτα'], ['write', 'τι γράφεις']]) if (!field(n, k)) say(n.line, `Το λυμένο δεν λέει ${s}.`, `${k}: …`); if (empty) say(n.line, 'Το λυμένο δεν λέει τι ζητάει.', 'Η εκφώνηση μπαίνει πριν από το look:'); }
    if (n.name === 'mistake') {
      for (const [k, s] of [['why', 'γιατί γίνεται'], ['instead', 'ποιο είναι το σωστό']]) if (!field(n, k)) say(n.line, `Το λάθος δεν λέει ${s}.`, `${k}: …`);
      if (empty && !n.title) say(n.line, 'Δεν λέει ποιο είναι το λάθος.', ':::mistake Το αστέρι πιάνει όλη την ab στην ab*');
      const l = lang(n); if (l) for (const f of fields(n, 'wrong')) { const [e, w] = parts(f.value); try { const d = differ(l, language(/^(regex|grammar|words|\{|not)/.test(e) ? e : /→|->/.test(e) ? `grammar ${e}` : `regex ${e}`, { alphabet: l.alphabet, refs, named })); if (!d) say(f.line, `Η ${e} δίνει ακριβώς αυτή τη γλώσσα. Δεν είναι λάθος.`); else if (w === undefined) say(f.line, 'Δεν λέει σε ποια λέξη αποτυγχάνει.', `wrong: ${e} :: ${tell(d.word)}`); else if (d.word !== unword(w)) say(f.line, `Αποτυγχάνει στην ${tell(d.word)}, όχι στην ${w}.`, `wrong: ${e} :: ${tell(d.word)}`); } catch (x) { say(f.line, x.message, x.fix); } }
    }
    if (n.name === 'try' || n.name === 'problem') { if (empty) say(n.line, 'Δεν ρωτάει τίποτα.', 'Η ερώτηση μπαίνει πριν από το answer:'); question(n); }
    if (n.name === 'problem') {
      if (!field(n, 'solution')) say(n.line, 'Το πρόβλημα δεν έχει λύση.', 'solution: ολόκληρη, όπως τη θέλει ο διορθωτής');
      if (!field(n, 'hint') && n.level > 1) hint(n.line, 'Το πρόβλημα δεν έχει υπόδειξη.', 'hint: …, μία ή περισσότερες φορές');
      if (!field(n, 'corrector')) (n.level > 2 ? say : hint)(n.line, 'Δεν λέει τι θέλει να δει ο διορθωτής.', 'corrector: και από κάτω - 5 :: …');
      for (const f of fields(n, 'corrector')) for (const i of items(f.lines)) { const p = parts(i.text); if (p.length > 1 && !/^\d+([.,]\d+)?$/.test(p[0])) say(i.line, `Το «${p[0]}» δεν είναι μονάδες.`, '- 5 :: Λέει ποια γλώσσα είναι και γιατί'); sentence(p.at(-1), i.line); }
      const like = field(n, 'like'); if (like && exams) { const e = like.value.split(/\s+/)[0]; if (!exams.includes(e)) say(like.line, `Δεν υπάρχει εξέταση «${e}».`, `like: 2026-06 1α. Υπάρχουν: ${exams.slice(-6).join(', ')}, …`); }
    }
    if (n.name === 'paper' && empty) say(n.line, 'Το «Στο χαρτί» είναι άδειο.');
    if (n.name === 'game') { const all = `${n.what ?? ''} ${n.title}`.trim().split(/[\s,]+/).filter(Boolean); if (!all.length) say(n.line, 'Δεν λέει τι έζησε εκεί ο παίκτης.', ':::game dfa-run   Ένα ή περισσότερα ονόματα δεξιοτήτων, για να μπει η κορδέλα.'); for (const s of all) if (!skills(s)) say(n.line, `Δεν υπάρχει δεξιότητα «${s}».`, 'Τα ονόματα είναι στο src/courses/k25/skills.'); if (empty) say(n.line, 'Δεν λέει πού στο παιχνίδι.'); }
    if (n.name === 'check') { spoken = null; for (const l of n.raw.filter(l => l.text.trim())) claim(l); }
  });

  function claim({ text, line }) {
    const [, key, rest] = /^\s*([a-z]+):\s*(.*)$/.exec(text) ?? [], p = parts(rest ?? ''), of = (s, also = []) => language(s, { alphabet: spoken, also, refs, named }), list = t => t.split(/[\s,]+/).filter(Boolean).map(unword);
    /* Two languages are compared over the letters of both: «not words a» beside a language with a and b means every other word of these two. */
    const two = (x, y) => { const a = of(x), b = of(y), all = [...new Set([...a.alphabet, ...b.alphabet])]; return [a.alphabet.length < all.length ? of(x, all) : a, b.alphabet.length < all.length ? of(y, all) : b]; };
    try {
      if (key === 'alphabet') spoken = letters(rest);
      else if (key === 'in' || key === 'out') { const l = of(p[1], [...list(p[0]).join('')]); for (const w of p[0].split(/[\s,]+/).filter(Boolean).map(unword)) if (l.has(w) !== (key === 'in')) say(line, `Η ${tell(w)} ${key === 'in' ? 'δεν ανήκει' : 'ανήκει'} στη γλώσσα ${p[1]}.`); }
      else if (key === 'same') { const d = differ(...two(p[0], p[1])); if (d) say(line, `Δεν είναι ίδιες: διαφέρουν στην ${tell(d.word)}.`); }
      else if (key === 'differ') { const d = differ(...two(p[0], p[1])); if (!d) say(line, 'Είναι η ίδια γλώσσα.'); else if (p[2] !== undefined && d.word !== unword(p[2])) say(line, `Η πρώτη λέξη όπου διαφέρουν είναι η ${tell(d.word)}, όχι η ${p[2]}.`); }
      else if (key === 'first') { const want = list(p[0]), got = firsts(of(p[1], [...want.join('')]), want.length); if (want.join('|') !== got.join('|')) say(line, `Οι πρώτες λέξεις είναι ${got.map(tell).join(', ')}.`); }
      else if (key === 'deterministic') { const m = refs('automaton', p[0].replace('#', '')); if (!m) say(line, `Δεν υπάρχει αυτόματο ${p[0]}.`); else if (!isDeterministic(m)) say(line, `Το ${p[0]} δεν είναι ντετερμινιστικό.`); }
      else say(line, `Δεν ξέρω να ελέγξω «${text.trim().slice(0, 40)}».`, 'in: ab, aab :: regex a*b   out: …   same: … :: …   differ: … :: … :: λέξη   first: ε, ab :: …   deterministic: #id');
    } catch (e) { say(line, e.message, e.fix); }
  }

  /* ----- the chapter as a whole ----- */
  const h = chapter.head;
  if (chapter.number === null) say(1, `Το όνομα του αρχείου «${chapter.file.split('/').pop()}» δεν κάνει.`, 'NN-id.md, π.χ. 05-dfa-design.md');
  if (!h) say(1, 'Το κεφάλαιο δεν έχει :::head.', ':::head με part:, title:, after:, exam:');
  else {
    for (const [k, fix] of [['part', PARTS.join(' · ')], ['title', 'title: Πεπερασμένα αυτόματα'], ['after', 'after: και από κάτω - φτιάχνεις …'], ['exam', 'exam: Θέμα 1α, 15 μονάδες']]) if (!field(h, k)) say(h.line, `Στο :::head λείπει ${k}:.`, fix);
    if (field(h, 'part') && !PARTS.includes(field(h, 'part').value)) say(field(h, 'part').line, `Δεν υπάρχει μέρος «${field(h, 'part').value}».`, PARTS.join(' · '));
    const after = field(h, 'after')?.nodes?.find(n => n.items)?.items ?? []; if (field(h, 'after') && (after.length < 2 || after.length > 4)) say(field(h, 'after').line, `Το after: έχει ${after.length} γραμμές.`, 'Δύο ως τέσσερα πράγματα που μπορεί να κάνει μετά, με - μπροστά.');
    for (const i of after) sentence(i.text, i.line);
    for (const s of field(h, 'skills')?.value.split(/[\s,]+/).filter(Boolean) ?? []) if (!skills(s)) say(field(h, 'skills').line, `Δεν υπάρχει δεξιότητα «${s}».`, 'Τα ονόματα είναι στο src/courses/k25/skills.');
    for (const c of field(h, 'needs')?.value.split(/[\s,]+/).filter(Boolean) ?? []) link(c, field(h, 'needs').line);
    if ((field(h, 'short')?.value ?? field(h, 'title')?.value ?? '').length > 30) hint(h.line, 'Ο τίτλος είναι μεγάλος για τα περιεχόμενα.', 'short: ως 30 γράμματα');
    if (!chapter.nodes.some(n => n.name === 'problem')) hint(h.line, 'Το κεφάλαιο δεν έχει κανένα πρόβλημα.');
  }
  return out.sort((a, b) => a.line - b.line || a.note - b.note);
}
const short = (sigma, n) => { const out = ['']; for (let i = 0, from = 0; i < n && out.length < 400; i++) { const to = out.length; for (let k = from; k < to; k++) for (const c of sigma) out.push(out[k] + c); from = to; } return out; };
const OVER = /[\u0304\u0305]/;
export const setsOf = b => b.raw.flatMap(l => { const m = /^\s*([^\s:]+)\s*:\s*(.*)$/.exec(l.text); return m ? [[m[1], m[2].split(/[\s,]+/).filter(Boolean)]] : []; });
export function placesOf(show, [A, B]) {
  const all = ['out', 'a', 'b', 'both'], is = { [A.normalize('NFD')]: ['a', 'both'], [B.normalize('NFD')]: ['b', 'both'], '∅': [] }, not = s => all.filter(x => !s.includes(x));
  const t = String(show ?? '').normalize('NFD').match(/[()∪∩¯⊕△]|[−–\\∖-]|[^\s()∪∩¯⊕△−–\\∖{}-]+|[{}]/g) ?? []; let at = 0;
  const some = () => { let s = most(); while (/^[∪−–\\∖⊕△-]$/.test(t[at] ?? '')) { const op = t[at++], r = most(); s = all.filter(x => op === '∪' ? s.includes(x) || r.includes(x) : /[⊕△]/.test(op) ? s.includes(x) !== r.includes(x) : s.includes(x) && !r.includes(x)); } return s; };
  const most = () => { let s = one(); while (t[at] === '∩') { at++; const r = one(); s = s.filter(x => r.includes(x)); } return s; };
  const one = () => { const w = t[at++]; if (w === '¯') return not(one()); if (w === '(' || w === '{') { const s = some(); if (t[at++] !== (w === '(' ? ')' : '}')) throw 0; return /^[\u0304\u0305]+$/.test(t[at] ?? '') ? (at++, not(s)) : s; } const s = is[(w ?? '').split(OVER).join('')]; if (!s) throw 0; return OVER.test(w) ? not(s) : s; };
  try { const s = some(); return at === t.length ? s : null; } catch { return null; }
}
export const groups = lines => { const out = []; let now = null; for (const l of lines) { if (!l.text.trim()) { now = null; continue; } if (!now) out.push(now = []); now.push(l); } return out; };

/** The terms that a chapter explains: from its definitions, and from [[…]] in its sentences. [{ lemma, en, line, at: id | null, says, def }] */
export function termsOf(chapter) {
  if (chapter.terms) return chapter.terms;
  const out = []; let at = null;
  const from = (text, line) => { for (const p of inline(text)) for (const q of [p, ...p.kids ?? []]) if (q.t === 'term') out.push({ lemma: q.lemma, en: q.en, line, at, says: text, def: false }); };
  walk(chapter.nodes, (n, inside) => {
    if (n.id && !inside) at = n.id;
    if (n.name === 'def') { const [lemma, en = ''] = n.title.split('|').map(s => s.trim()); out.push({ lemma, en, line: n.line, at: n.id ?? at, says: n.body.find(x => x.type === 'p')?.text ?? '', def: true }); }
    if (n.text && !['h2', 'h3'].includes(n.type)) from(n.text, n.line);
    for (const i of n.items ?? []) from(i.text, i.line);
  });
  return chapter.terms = out;
}
