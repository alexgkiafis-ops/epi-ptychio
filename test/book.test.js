/* The book of the course: how its text is read (docs/book-format.md), whether an answer is judged rightly, and whether everything that lies in src/courses/k25/book holds. What works on
   the page (src/book/live) is not tried here: that needs a browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { check, load, namedFor } from '../tools/book/files.mjs';
import { drawings, overlaps, touching } from '../tools/book/overlaps.mjs';
import { book as plugin } from '../tools/book/vite.mjs';
import { KINDS, specOf } from '../src/book/answers.js';
import { checkChapter, machinesOf, placesOf, setsOf } from '../src/book/check.js';
import { judge } from '../src/book/judge.js';
import { differ, firsts, grammarOf, language, reach } from '../src/book/lang.js';
import { automaton, pushdown } from '../src/book/machines.js';
import { BLOCKS, DRAWS, field, inline, parse, walk } from '../src/book/parse.js';
import { glossary, mixed, render, stampOf } from '../src/book/render.js';
import { contents, heading } from '../src/book/shell.js';
import { strokes } from '../src/book/strokes.js';

const book = await load(), sample = book.chapters.find(c => c.id === 'dokimi');
const lines = text => text.trim().split('\n').map((text, i) => ({ text, line: i + 1 })), HEAD = ':::head\npart: Θέμα 1\ntitle: Ένα\nafter:\n- βρίσκεις\n- γράφεις\nexam: Θέμα 1α, 15 μονάδες\n:::\n';
const chapter = text => parse(`${HEAD}\n${text}`, '05-ena.md');
/** What the checker does not let pass in a chapter with this text. Notes are left out. */
const wrongs = (text, more = {}) => checkChapter(chapter(text), more).filter(x => !x.note).map(x => x.what);
const kinds = c => { const all = []; walk(c.nodes, b => { if (b.name === 'try' || b.name === 'problem') all.push(b); }); return all; };
const asked = (text, id = 'q') => { const c = chapter(text), b = kinds(c).find(b => b.id === id); return specOf(b, { refs: machinesOf(c), named: () => undefined }); };

/* ---------- The text ---------- */

test('the sample has every block, every drawing and every kind of answer, and nothing in it is wrong', () => {
  const blocks = new Set(['head']), draws = new Set(), asks = new Set();
  walk(sample.nodes, n => { if (n.type !== 'block') return; blocks.add(n.name); if (n.name === 'draw') draws.add(n.kind); if (field(n, 'answer')) asks.add(field(n, 'answer').value); });
  assert.deepEqual(Object.keys(BLOCKS).filter(b => !blocks.has(b)), []);
  assert.deepEqual(Object.keys(DRAWS).filter(b => !draws.has(b)), []);
  assert.deepEqual(Object.keys(KINDS).filter(b => !asks.has(b)), []);
  assert.deepEqual(check(sample, book).filter(x => !x.note), []);
});

test('a chapter becomes its head, its sections and its pieces, each with its line', () => {
  const c = chapter(`Πρώτα λόγια\nσε δύο γραμμές.\n\n    L = {a}\n    M = {b}\n\n## Μια ενότητα #one\n\n- ένα\n  και συνεχίζει\n- δύο\n  - μέσα\n\n1. πρώτο\n2. δεύτερο\n\n| α | β |\n|---|---|\n| \`a|b\` | x \\| y |\n\n:::example Τίτλος #ex\nΛόγια.\nlanguage: regex a*\nin: a,\n:::`);
  assert.deepEqual([c.number, c.id, field(c.head, 'title').value, c.complaints], [5, 'ena', 'Ένα', []]);
  assert.deepEqual(c.nodes.map(n => n.name ?? n.type), ['p', 'formula', 'h2', 'ul', 'ol', 'table', 'example']);
  const [p, formula, h, ul, ol, table, ex] = c.nodes;
  assert.equal(p.text, 'Πρώτα λόγια σε δύο γραμμές.'); assert.deepEqual([h.text, h.id, h.line], ['Μια ενότητα', 'one', 16]);
  assert.deepEqual([ul.items[0].text, ul.items[1].kids[0].items[0].text, ol.items.length], ['ένα και συνεχίζει', 'μέσα', 2]);
  assert.deepEqual([formula.lines, table.head, table.rows], [['L = {a}', 'M = {b}'], ['α', 'β'], [['`a|b`', 'x \\| y']]]);
  assert.deepEqual([ex.title, ex.id, ex.fields.map(f => f.key)], ['Τίτλος', 'ex', ['language', 'in']]);
});

test('a sentence is cut in words, signs, terms and links', () => {
  assert.deepEqual(inline('Η `a*b` και το **έντονο**.').map(p => p.t), ['text', 'signs', 'text', 'strong', 'text']);
  assert.deepEqual(inline('[[καταστάσεις|κατάσταση|state]]')[0], { t: 'term', shown: 'καταστάσεις', lemma: 'κατάσταση', en: 'state' });
  assert.deepEqual(inline('[εκεί](sets#union)')[0].to, 'sets#union'); assert.deepEqual(inline('a\\*b').map(p => p.s), ['a*b']);
});

test('what is written wrongly is said with its line', () => {
  const said = text => chapter(text).complaints.map(c => c.what);
  assert.match(said(':::exmple\nx\n:::')[0], /Δεν υπάρχει κομμάτι «exmple»/); assert.match(said(':::example\nx')[0], /δεν κλείνει/);
  assert.match(said(':::try\nx\nanswer: word\n:::')[0], /θέλει #όνομα/); assert.match(said(':::draw circle\n:::')[0], /Δεν υπάρχει σχέδιο/);
  assert.match(said('## Α #a\n\n## Β #a')[0], /υπάρχει ήδη/); assert.match(said('| a | b |\n|---|---|\n| a |')[0], /1 κελιά/); assert.match(said(':::problem Τίτλος #p\nx\n:::')[0], /επίπεδό του/);
});

/* ---------- Languages ---------- */

test('a language is what stands behind its few signs', () => {
  const has = (source, yes, no, more) => { const l = language(source, more); assert.deepEqual([yes.filter(w => !l.has(w)), no.filter(w => l.has(w))], [[], []], source); return l; };
  has('regex (a ∪ b)*ab', ['ab', 'bab'], ['', 'ba']); has('words ε, a, ab', ['', 'ab'], ['b']); has('grammar S → aSb | ε', ['', 'aabb'], ['a', 'ba']);
  has('{a^i b^j c^k | i = j or j = k}', ['', 'abc', 'aabbc', 'abbcc', 'a'], ['abb', 'aabccc', 'ba']); has('{a^(2n+1) b^n | n ≥ 0}', ['a', 'aaab'], ['', 'ab']); has('{w | #a = 2·#b and not has(ab)}', ['', 'baa'], ['aba', 'ab']);
  has('{a^n b^m c^n | n, m ≥ 1}', ['abc', 'abbc'], ['', 'ac', 'bb']); has('not regex a*', ['b', 'ab'], ['', 'aa'], { alphabet: ['a', 'b'] });
  /* The letters are those that it speaks of. */
  assert.deepEqual(has('{w | #a = #b and #b = #c}', ['', 'cab'], ['ab']).alphabet, ['a', 'b', 'c']); assert.deepEqual(has('{w | #0 % 2 = 1}', ['0', '110'], ['', '1']).alphabet, ['0', '1']);
  assert.throws(() => language('{a^n | n'), /αγκύλη/); assert.throws(() => language('nothing'), /Δεν ξέρω γλώσσα/); assert.throws(() => language('{a^i | i}'), /δεν συγκρίνει/);
});

test('two languages are compared over the letters of both, and that ends', () => {
  const at = performance.now();
  /* a* knows one letter, the other two: with the measure of one letter this were words of forty letters from two. */
  assert.equal(differ(language('regex a*'), language('{w | not has(b)}')), null);
  assert.deepEqual(differ(language('{w | #b = 0 and #a ≥ 1}'), language('regex a*')), { word: '', there: false, here: true });
  assert.deepEqual(differ(language('{a^n b^n | n ≥ 0}'), language('regex a*b*')), { word: 'a', there: false, here: true });
  assert.ok(performance.now() - at < 2000); assert.ok(reach(['a', 'b']) >= 10 && reach(['a', 'b', 'c', 'd']) >= 5);
  assert.deepEqual(firsts(language('{a^n b^n | n ≥ 0}'), 3), ['', 'ab', 'aabb']);
});

test('names of states stay whole, and a new start that stands first is the start', () => {
  const p = pushdown({ start: { value: 's0' }, final: { value: 'f0, f1' }, moves: lines('((s0, a, ε), (f0, A))\n((f0, b, A), (f1, ε))') });
  assert.deepEqual([p.machine.start, p.machine.finals, p.machine.states, p.complaints], ['s0', ['f0', 'f1'], ['s0', 'f0', 'f1'], []]);
  assert.equal(grammarOf('S′ → S | b; S → aSb | ε').start, 'S′'); assert.equal(grammarOf('S → S′ | b; S′ → a').start, 'S');
  const m = automaton(lines("> ((q0)) «άρτια»  a → q1, b → q0\n  (q1)  a → q0, b → ?"));
  assert.deepEqual([m.machine.alphabet, m.machine.finals, m.names.q0, m.notes.q0, m.missing.arrows, m.complaints], [['a', 'b'], ['q0'], 'q_0', 'άρτια', [['q1', 'b']], []]);
  assert.match(automaton(lines('(q0) a → q1')).complaints.map(c => c.what).join(' '), /αρχική.*q1|q1.*αρχική/);
});

test('two sets have whatever names they are given', () => {
  const b = chapter(':::draw sets Διαφορά\nL_1: a aa\nL_2: a b\nshow: L_2 − L_1\n:::').nodes[0];
  assert.deepEqual(setsOf(b), [['L_1', ['a', 'aa']], ['L_2', ['a', 'b']]]);
  for (const [show, on] of [['L_2 − L_1', ['b']], ['L_1 ∩ L_2', ['both']], ['L̅_1', ['out', 'b']], ['¯{L_1} ∩ L_2', ['b']], ['(L_1 ∪ L_2)', ['a', 'b', 'both']], ['A ∪ B', null], ['L_1 ∪', null]]) assert.deepEqual(placesOf(show, ['L_1', 'L_2']), on, show);
});

/* ---------- Answers ---------- */

test('every kind of answer: a right one passes, a wrong one does not, and the author\'s own words come with it', () => {
  const refs = machinesOf(sample), named = namedFor(sample, book), met = new Set();
  /* Where the text has no wrong answer of its own. */
  const other = { missing: s => ({ ...s.right[0], finals: s.right[0].states }), path: s => s.right[0].slice(0, -1), derivation: s => s.right[0].slice(0, -1), order: s => [...s.right[0]].reverse(), blanks: s => s.holes.map(() => 1), sort: s => s.items.map(i => (i.box + 1) % s.boxes.length), truth: s => ({ says: !s.right[0].says }), choice: s => [s.options.findIndex(o => !o.ok)] };
  for (const b of kinds(sample)) {
    const { spec, complaints } = specOf(b, { refs, named }), o = { named }; assert.deepEqual(complaints, [], b.id); met.add(spec.ask); if (spec.ask === 'paper') continue;
    for (const a of spec.right) assert.equal(judge(spec, a, o).ok, true, `${b.id}: ${JSON.stringify(a)}`);
    for (const w of spec.wrong ?? []) { const r = judge(spec, w.answer, o); assert.equal(r.ok, false, b.id); if (w.why) assert.equal(r.why, w.why, b.id); if (w.word !== undefined) assert.equal(r.word, w.word, b.id); assert.ok(r.says); }
    if (other[spec.ask]) { const r = judge(spec, other[spec.ask](spec), o); assert.equal(r.ok, false, b.id); assert.ok(r.says); }
  }
  assert.equal(met.size, Object.keys(KINDS).length);
});

test('a wrong answer is told by the first word on which it fails', () => {
  const { spec } = asked(':::try #q\nΓράψε.\nanswer: regex\nlanguage: regex (a ∪ b)*ab\nright: (a ∪ b)*ab\nwrong: a*b*ab :: baab :: Χάνει τη ba.\n:::');
  assert.deepEqual([judge(spec, '(b ∪ a)*ab').ok, judge(spec, 'a*b*ab').word, judge(spec, '(a*b*)ab').why, judge(spec, 'ab').word, judge(spec, 'ab').why], [true, 'baab', 'Χάνει τη ba.', 'aab', undefined]);
  assert.equal(judge(spec, '(a').unread, true); assert.equal(judge(spec, '').ok, false);
});

test('a right automaton is right with as many circles as it likes, and there is room to draw them', () => {
  const two = '> ((q0)) a → q1, b → q0\n    (q1) a → q0, b → q1', text = n => `:::try #q\nΦτιάξε.\nanswer: automaton\nlanguage: {w | #a % 2 = 0}\nstates: ${n}\nright:\n  ${two}\nwrong: :: aa :: Μένει εκεί.\n  > ((q0)) a → q1, b → q0\n    (q1) a → q1, b → q1\n:::`;
  const { spec } = asked(text(2)), drawn = t => automaton(lines(t), { alphabet: ['a', 'b'] }).machine;
  assert.deepEqual(judge(spec, drawn(two)), { ok: true, says: 'Σωστό.' });
  assert.deepEqual(judge(spec, drawn('> ((q0)) a → q1, b → q2\n(q1) a → q0, b → q1\n((q2)) a → q1, b → q0')), { ok: true, says: 'Σωστό. Γίνεται και με 2 καταστάσεις.' });
  const wrong = judge(spec, drawn('> ((q0)) a → q1, b → q2\n(q1) a → q0, b → q1\n(q2) a → q1, b → q0')); assert.deepEqual([wrong.ok, wrong.word], [false, 'b']);
  /* Three more than are needed, eight at most, and never fewer than the author has. */
  const room = (n, own) => render(chapter(`:::try #q\nΦτιάξε.\nanswer: automaton\nlanguage: regex (a ∪ b)*\nalphabet: a b\n${n ? `states: ${n}\n` : ''}right:\n${Array.from({ length: own }, (_, i) => `  ${i ? '' : '> '}((q${i})) a → q${(i + 1) % own}, b → q0`).join('\n')}\n:::`)).pieces.q.room;
  assert.deepEqual([room(2, 2), room(4, 4), room(7, 7), room(16, 6), room(10, 9), room(0, 3)], [5, 7, 8, 8, 9, 6]);
  assert.deepEqual(wrongs(text(2)), []); assert.match(wrongs(text(1))[0], /γίνεται με 1 κατάσταση, αλλά η σωστή απάντηση έχει 2/);
});

test('no word lies on anything in a drawn automaton, and the rule of the checker sees it when one does', () => {
  const two = automaton(lines('> (A) «το τελευταίο γράμμα δεν ήταν b» a → A, b → B\n  ((B)) «το τελευταίο γράμμα ήταν b» a → A, b → B')), { inside } = strokes(two), rows = [...inside.matchAll(/<tspan x=[^>]*>([^<]*)/g)].map(m => m[1]);
  assert.deepEqual(rows, ['το τελευταίο', 'γράμμα δεν ήταν b', 'το τελευταίο', 'γράμμα ήταν b']); assert.deepEqual(touching(inside), []);
  /* The same with each kind of word pushed where something else is. */
  const pushed = (what, x, y) => touching(inside.replace(what, `$1x="${x}" y="${y}"`)).join('\n'), letter = /(data-to="B" data-l="b"[^]*?<text )x="[^"]*" y="[^"]*"/;
  assert.match(pushed(letter, 0, 0), /το γράμμα b .* πάνω σε το όνομα A|το όνομα A πάνω σε το γράμμα b/); assert.match(pushed(letter, 170, 30), /το γράμμα b .* πάνω στο βέλος b από την A στην B/);
  assert.match(pushed(/(<tspan )x="[^"]*" y="[^"]*"/, 347, 156), /«το τελευταίο γράμμα δεν ήταν b» πάνω σε «το τελευταίο γράμμα ήταν b»/);
});

test('a formula in a title is one piece, and the words round it are not', () => {
  assert.equal(heading('Όταν υπάρχει x^R'), 'Όταν υπάρχει <span class="piece">x<sup>R</sup></span>'); assert.equal(heading('Η πεντάδα: M = (K, Σ, δ, s, F)'), 'Η πεντάδα: <span class="piece">M = (K, Σ, δ, s, F)</span>');
  assert.equal(heading('Ίσα ab και ba <b>'), 'Ίσα ab και ba &lt;b&gt;'); assert.equal(heading(''), '');
});

test('a number may have a comma', () => {
  const c = ':::try #q\nΠόσο;\nanswer: number\nright: 17,5\nwrong: 15 :: Ξέχασες την τύχη.\n:::', { spec } = asked(c), says = a => { const r = judge(spec, a); return r.ok || r.says; };
  assert.deepEqual(spec.right, ['17.5']); assert.deepEqual(['17,5', '17.5', ' 17,50 '].map(says), [true, true, true]);
  assert.deepEqual(['17', '17,4', '5', '', 'δέκα'].map(says), ['Δεν είναι 17.', 'Δεν είναι 17,4.', 'Δεν είναι 5.', 'Γράψε έναν αριθμό.', 'Δεν είναι δέκα.']); assert.equal(judge(spec, '15').why, 'Ξέχασες την τύχη.');
  assert.match(render(chapter(c)).html, /<p>17,5<\/p>/); assert.deepEqual(wrongs(c + '\n'), []);
  assert.deepEqual([asked(c.replace('17,5', '8, 9')).spec.right, judge(asked(c.replace('17,5', '8')).spec, '8,0').ok], [['8', '9'], true]);
});

test('an answer the author promises is tried, and what does not hold is said', () => {
  const q = (right, wrong) => wrongs(`## Α #a\n\n:::try #q\nΓράψε.\nanswer: regex\nlanguage: regex a*b\nright: ${right}\nwrong: ${wrong}\n:::`).join(' ');
  assert.equal(q('a*b', 'ab* :: ε :: Το αστέρι.'), 'Αποτυγχάνει στην a, όχι στην ε.'); assert.equal(q('a*b', 'ab* :: a :: Το αστέρι.'), '');
  assert.match(q('ab*', 'aa :: b :: Όχι.'), /Η σωστή απάντηση δεν περνάει/); assert.match(q('a*b', 'b ∪ aa*b :: ε :: Όχι.'), /είναι σωστή/);
  assert.match(wrongs(':::example\nΗ ab.\nlanguage: regex a*b\nin: ab, ba\n:::')[0], /Η ba δεν ανήκει/);
  assert.match(wrongs(':::check\nin: ba :: regex a*b\n:::')[0], /ba δεν ανήκει/); assert.deepEqual(wrongs(':::check\nalphabet: a b\nin: ab :: not words a\nsame: not words ε :: regex (a ∪ b)(a ∪ b)*\n:::'), []);
  assert.deepEqual(wrongs(':::mistake Ίσα\nΓράφεις.\nwhy: Έτσι.\ninstead: Αλλιώς.\nlanguage: {a^i b^j | i ≠ j}\nwrong: E → aEb | a | b :: aa\n:::'), []);
});

test('a link leads to a chapter that is there or is promised, and never to nothing', () => {
  const planned = new Map([['sets', 'Σύνολα']]), plan = [{ number: 2, id: 'sets', part: 'Πριν αρχίσεις', title: 'Σύνολα' }];
  assert.deepEqual(wrongs('Δες [εκεί](sets).', { planned }), []); assert.match(wrongs('Δες [εκεί](stes).', { planned })[0], /Δεν υπάρχει κεφάλαιο «stes»/); assert.match(wrongs('Δες [εκεί](#nowhere).')[0], /δεν υπάρχει #nowhere/);
  const html = render(chapter('Δες [εκεί](sets#union) και [](sets).'), { plan, href: (id, at) => `../${id ? id + '/' : ''}#${at}` }).html;
  assert.ok(html.includes('<a href="../#sets">εκεί</a>') && html.includes('<a href="../#sets">κεφάλαιο 2, «Σύνολα»</a>'), html);
  const list = contents([], { plan }); assert.ok(list.includes('id="sets"') && list.includes('Γράφεται') && !/<a href="sets/.test(list));
});

/* ---------- What becomes of it ---------- */

/* ---------- What the readers of the chapters stumbled over (25/12/2026) ---------- */
/** Only the words of a piece of HTML. */
const read = html => html.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(), solution = html => /<details class="solution">.*?<\/details>/s.exec(html)[0];

test('what the author wrote beside the states of his answer stands under its circles, and does not come along with the question', () => {
  const r = render(chapter(':::try #q\nΣχεδίασε.\nanswer: automaton\nlanguage: regex (a ∪ b)*b\nright:\n  > (A) «το τέλος δεν ήταν b» a → A, b → B\n    ((B)) «το τέλος ήταν b» a → A, b → B\nwrong: > ((A)) a, b → A :: a\n:::'));
  assert.match(solution(r.html), /class="note"/); assert.match(read(solution(r.html)), /το τέλος ήταν b/); assert.doesNotMatch(JSON.stringify(r.pieces.q), /ήταν|look/);
  const stack = render(chapter(':::try #q\nΓράψε.\nanswer: pushdown\nlanguage: {a^n b^n | n ≥ 0}\nright:\n  start: s\n  final: f\n  ((s, a, ε), (s, a)) «κρατάω ένα a»\n  ((s, ε, ε), (f, ε))\n  ((f, b, a), (f, ε))\nwrong:\n  start: s\n  final: s\n  ((s, a, ε), (s, ε)) :: a\n:::'));
  assert.match(read(solution(stack.html)), /Τι κάνει.*κρατάω ένα a/);
  let all = 0; for (const c of book.chapters) for (const b of kinds(c)) if (field(b, 'answer')?.value === 'automaton') { const { spec } = specOf(b, { refs: machinesOf(c), named: namedFor(c, book) }), has = [field(b, 'right').value, ...field(b, 'right').lines.map(l => l.text)].join('').match(/«/g)?.length ?? 0; assert.equal(Object.keys(spec.look.notes).length, has, `${c.id}#${b.id}`); all += has > 0; }
  assert.ok(all > 9, String(all));
});

test('a link without words is called as what it leads to: a number, or the title of the section or the box, and the chapter only from another one', () => {
  const text = '## Πρώτα #first\n\nΔες [](#sept), [](#first), [](#def), [](#bare), [](#q).\n\n:::solved Σεπτέμβριος 2016: «ίσα» a^n #sept\nΒρες.\nlook: Κοιτάω.\nattempt: Δοκιμάζω.\ntrouble: Χαλάει.\nwrite: Γράφω.\n:::\n\n:::def κατάσταση | state #def\nΌπου είναι.\n:::\n\n:::paper #bare\nΤο κείμενο.\n:::\n\n:::try #q\nΠόσα;\nanswer: number\nright: 8\n:::';
  const here = chapter(text), says = html => [...html.matchAll(/<a href="[^"]*">(.*?)<\/a>/g)].map(m => read(m[1])).filter(s => /^«|^Δοκίμασε|κεφάλαιο/.test(s));
  const own = render(here).html; assert.deepEqual(says(own.slice(own.indexOf('Δες'))).slice(0, 5), ['«Σεπτέμβριος 2016: “ίσα” a n »', '«Πρώτα»', '«κατάσταση»', '«Στο χαρτί»', 'Δοκίμασε 5.1']); assert.match(own, /“ίσα” a<sup>/, 'and its signs are signs');
  const other = parse(`${HEAD}\nΔες [](ena#sept) και [](ena).`, '06-dyo.md'); assert.deepEqual(says(render(other, { chapters: [here, other] }).html), ['«Σεπτέμβριος 2016: “ίσα” a n », κεφάλαιο 5, «Ένα»', 'κεφάλαιο 5, «Ένα»']);
  for (const c of book.chapters) { const html = render(c, { chapters: book.chapters, plan: book.plan, named: namedFor(c, book) }).html; assert.ok(!read(html.slice(html.indexOf('</header>'))).includes(`κεφάλαιο ${c.number}, «`), `${c.id} calls itself by its number`); }
});

test('no label says that what stands under it is true or false', () => {
  const html = render(chapter(':::example\n`5 ∈ A`.\n:::\n:::counter\n`4 ∉ A`.\n:::')).html; assert.deepEqual([...html.matchAll(/<p class="label">(.*?)<\/p>/g)].map(m => m[1]), ['Παράδειγμα', 'Αντίθετα']);
  for (const c of book.chapters) assert.doesNotMatch(render(c, { chapters: book.chapters, plan: book.plan, named: namedFor(c, book) }).html, /<p class="label">[^<]*ισχύει/i, c.id);
});

test('a machine without a state that says yes only stops, or does not', () => {
  const draw = halt => read(render(chapter(`:::draw turing Μία #m\nstart: s\nhalt: ${halt}\nmoves:\n  (s, ⊔) → (q, →)\n  (q, a) → (${halt.split(',')[0]}, a)\n  (q, b) → (q, b)\n  (q, ⊔) → (q, ⊔)\nin: a\nout: b\n:::`)).html);
  assert.match(draw('h'), /Σταματάει a Δεν σταματάει b/); assert.match(draw('y'), /Λέει ναι a Δεν λέει ναι b/);
});

test('no word of a drawing lies on anything, in the figures, in the answers and in what the reader completes', () => {
  const c = chapter(':::try #q\nΒάλε τα βέλη.\nanswer: missing\nlanguage: regex (a ∪ b)*b\nautomaton:\n  > (A)? «όχι b» a → ?, b → ?\n    (B)? a → A, b → B\nright:\n  > (A) «όχι b» a → A, b → B\n    ((B)) a → A, b → B\n:::\n\n:::try #r\nΣχεδίασε.\nanswer: automaton\nlanguage: regex a*\nright: > ((A)) «μόνο a» a → A, b → X; (X) a, b → X\nwrong: > (A) a, b → A :: a\n:::'.replace('; (X)', '\n  (X)'));
  const all = drawings(c, {}); assert.deepEqual(all.map(d => d.called.replace(/, με τα βέλη που λείπουν στην .*/, ', με βέλη')), ['q', 'q, η λύση', 'q, στα χέρια του', 'q, με βέλη', 'q, με βέλη', 'r, η λύση']); assert.deepEqual(all.at(-1).d.notes, { A: 'μόνο a' }); assert.deepEqual(overlaps(c, {}), []);
  const { inside } = strokes({ machine: automaton(lines('> (A) a → B\n((B)) a → A')).machine, notes: { A: 'μία σημείωση' } }); assert.deepEqual(touching(inside), []); assert.ok(touching(inside.replace(/(<text class="note"[^>]*>.*?y=")[-\d.]+/s, '$10')).length, 'and it sees one that does');
  /* two arrows that are asked for of one circle, among three others: their letters lay on each other */
  const pair = book.chapters.find(c => c.id === 'closure'); assert.ok(drawings(pair, { named: namedFor(pair, book) }).some(d => d.called.startsWith('pair-arrows')));
});

test('what a chapter is worth fits on a stamp, or there is none', () => {
  for (const [exam, text, all] of [['Θέμα 1α, 15 μονάδες', 'Θέμα 1α · 15 μονάδες', true], ['Θέμα 4α, 2,5 μονάδες. Μπήκε σε 12 εξετάσεις', 'Θέμα 4α · 2,5 μονάδες', false], ['Θέματα 1β, 2β και 3. Απόδειξη θέλουν 45 μονάδες', 'Θέματα 1β, 2β και 3', false], ['Θέμα 3, και δύο προτάσεις', 'Θέμα 3', false], ['Όλο το φύλλο', 'Όλο το φύλλο', true]]) assert.deepEqual(stampOf(exam), { text, all });
  assert.equal(stampOf('Δεν ρωτιέται μόνο του. Κάθε εκφώνηση είναι γραμμένη με αυτά'), null);
});

test('cards are mixed always the same way, and never lie in their order', () => {
  const cards = ['ένα', 'δύο', 'τρία', 'τέσσερα', 'πέντε'].map(text => ({ text })), a = mixed(cards);
  assert.deepEqual(a, mixed(cards)); assert.notEqual(a[0].text, 'ένα'); assert.equal(new Set(a).size, 5);
});

/* ---------- The chapters that are there ---------- */

test('every chapter passes the checker', () => assert.deepEqual(book.chapters.flatMap(c => check(c, book).filter(x => !x.note).map(x => `${c.file.split('/').pop()}:${x.line} ${x.what}`)), []));

test('every link between chapters leads to one that is written or stands in contents.txt, and each number stands for one chapter', () => {
  const known = new Set([...book.planned.keys(), ...book.chapters.map(c => c.id)]), lost = [];
  for (const c of book.chapters) {
    const look = list => { for (const p of list) { if (p.kids) look(p.kids); if (p.t === 'link' && !/^[?#]/.test(p.to) && !known.has(p.to.split('#')[0])) lost.push(`${c.id} → ${p.to}`); } };
    walk(c.nodes, n => { for (const t of [n.text, n.title, ...(n.items ?? []).map(i => i.text), ...n.type === 'table' ? [n.head ?? [], ...n.rows].flat() : []]) if (t) look(inline(t)); });
  }
  assert.deepEqual(lost, []);
  const at = book.plan.map(p => p.number); assert.deepEqual(at, [...at].sort((a, b) => a - b)); assert.equal(new Set(at).size, at.length);
  for (const c of book.chapters) if (c.number) assert.equal(book.plan.find(p => p.id === c.id)?.number, c.number, `${c.id}: its number and that of contents.txt`);
});

/** The chapters as the site gets them (tools/book/vite.mjs). */
const site = plugin(), given = async id => { const { code } = await site.load(id); return [...code.matchAll(/JSON\.parse\(("(?:[^"\\]|\\.)*")\)/g)].map(m => JSON.parse(JSON.parse(m[1]))); };
site.configResolved({ command: 'build', root: '/', build: { outDir: '/none' } });

test('every chapter becomes a page: no hole in it, no name twice, whatever works has its data', async () => {
  for (const c of book.chapters) if (c.number) {
    const [r] = await given(`/x/src/courses/k25/book/${c.file.split(/[\\/]/).pop()}`), ids = [...r.html.matchAll(/ id="([^"]+)"/g)].map(m => m[1]);
    assert.equal(/undefined|NaN|\[object|class="broken"/.exec(r.html)?.[0], undefined, `${c.id}: ${/.{60}(undefined|NaN|\[object|class="broken").{80}/s.exec(r.html)?.[0]}`);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], c.id);
    assert.deepEqual([...r.html.matchAll(/ data-live="([^"]+)"/g)].map(m => m[1]).filter(k => !r.pieces[k]), [], c.id); assert.ok(r.sections.every(s => s.id && s.title), c.id);
  }
  const terms = glossary(book.chapters); assert.equal(new Set(terms.map(t => t.slug)).size, terms.length);
});

test('the built site has the chapters, says what is still being written, and has no sample', async () => {
  const [list, plan] = await given('\0virtual:book');
  assert.deepEqual(list.map(c => c.id), book.chapters.filter(c => c.number > 0).map(c => c.id)); assert.ok(!list.some(c => c.id === 'dokimi'));
  assert.deepEqual([...list, ...plan].map(c => c.id).sort(), [...new Set([...book.planned.keys(), ...list.map(c => c.id)])].sort());
  assert.deepEqual(await given('/x/src/courses/k25/book/00-dokimi.md'), [null]);
});

/* Two people who read chapter 28 for the first time stopped at «με μια γραμμή κάτω από το σύμβολο»: the page showed a~b, and nowhere in the chapter one saw where the head stands (27/12/2026). */
test('the head of a machine is a line under its symbol in every chapter, and no other sign stands for it', async () => {
  const { readdirSync, readFileSync } = await import('node:fs'), folder = new URL('../src/courses/k25/book/', import.meta.url), all = readdirSync(folder).filter(f => f.endsWith('.md')).map(f => [f, readFileSync(new URL(f, folder), 'utf8')]);
  assert.deepEqual(all.filter(([, t]) => t.includes('~')).map(([f]) => f), []);
  assert.ok(all.find(([f]) => f.startsWith('28-'))[1].split('\u0332').length > 100, 'the chapter that begins with it shows it');
});
