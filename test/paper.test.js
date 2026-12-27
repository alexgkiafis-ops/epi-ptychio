/* The sheet of June 2026 and the books of the coast: whatever they say about a word, a machine or an equation is worked out again here.
   Neither needs a page: the drawing and the reader are looked at in a browser. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { GATE, LABELS, NOT_AA, PAGES as MACHINE } from '../src/courses/k25/books/automaton.js';
import { BOOKS } from '../src/courses/k25/books/list.js';
import { PAGES as WORDS } from '../src/courses/k25/books/words.js';
import { TOLLS, TURNSTILE } from '../src/courses/k25/coast/play.js';
import { JUNE_1A } from '../src/courses/k25/sheets/june.js';
import { accepts, differ, minimize } from '../src/theory/automata.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { count, upTo } from '../src/theory/words.js';
import { flat, tells } from '../src/ui/flat.js';
import { layout, merge, wide } from '../src/ui/drawing.js';
import { path } from '../src/ui/pages.js';
import { books } from '../src/ui/sheet.js';

const AB = ['a', 'b'], SHORT = upTo(AB, 7);
const theory = m => ({ states: m.states.map(s => s.id), alphabet: m.alphabet, start: m.start, finals: m.finals, moves: m.moves });
const yes = (m, w) => m.finals.includes(path(m, w).at(-1));
const text = page => page.html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

test('the machine of the tolls is the language of the question', () => {
  const rule = w => !/(^|a)a/.test(w), m = flat(TOLLS, { names: JUNE_1A.names });
  for (const w of SHORT) { assert.equal(yes(m, w), rule(w), w); assert.equal(accepts(theory(m), w), rule(w), w); }
  assert.deepEqual(m.states.map(s => s.name), ['q_0', 'q_1', 'q_2']);
});

test('what the sheet says to a wrong circle is so: the word is judged one way by the right machine and the other way by his', () => {
  const m = flat(TOLLS), rule = w => !/(^|a)a/.test(w);
  assert.deepEqual(Object.keys(JUNE_1A.wrong.start).sort(), m.states.map(s => s.id).filter(id => id !== m.start).sort(), 'every wrong start has its word');
  assert.deepEqual(Object.keys(JUNE_1A.wrong.final), m.states.map(s => s.id).filter(id => !m.finals.includes(id)));
  for (const [start, { word, says }] of Object.entries(JUNE_1A.wrong.start)) { const his = yes({ ...m, start }, word); assert.notEqual(his, rule(word)); assert.ok(says.includes(his ? 'το αυτόματο δέχεται τη λέξη a.' : 'το αυτόματο δεν δέχεται την κενή λέξη ε.'), says); }
  for (const [id, { word }] of Object.entries(JUNE_1A.wrong.final)) { assert.equal(rule(word), false); assert.equal(yes({ ...m, finals: [...m.finals, id] }, word), true); }
});

test('a wrong arrow: why its word gets ΝΑΙ or ΟΧΙ is so, and the circle that is named the third time is the right one', () => {
  const m = flat(TOLLS, { names: JUNE_1A.names }), rule = w => !/(^|a)a/.test(w), name = id => JUNE_1A.names[id], { verdict, help, blank } = JUNE_1A;
  /* his drawing takes the word (yes) exactly when the rule does not: what it did, what it should have done, and the reason from the word itself */
  for (const w of SHORT) {
    const says = verdict(w, !rule(w)); assert.ok(says.startsWith(`Έτσι, το αυτόματο ${rule(w) ? 'δεν ' : ''}δέχεται ${w ? `τη λέξη ${w}` : 'την κενή λέξη ε'}. ${rule(w) ? 'Έπρεπε' : 'Δεν έπρεπε'} όμως να τη δεχτεί`), `${w}: ${says}`);
    assert.equal(says.includes('κανένα a,'), !w.includes('a'), says); assert.equal(says.includes('υπάρχει b.') && !says.includes('δεν υπάρχει'), rule(w) && w.includes('a'), says); assert.equal(says.includes('δεν υπάρχει b.'), w[0] === 'a', says); assert.equal(says.includes('δεν είναι αμέσως μετά από b.'), !rule(w) && w[0] !== 'a', says);
  }
  const asked = m.moves.filter(([p, , q]) => blank.some(b => b[0] === p && b[1] === q));
  assert.deepEqual(Object.keys(help).sort(), ['start', 'finals', ...asked.map(([p, l]) => `${p} ${l}`)].sort(), 'every question has its two helps');
  for (const [p, l, q] of asked) {
    assert.ok(help[`${p} ${l}`][1].includes(`το βέλος ${l} από το ${name(p)} ${p === q ? 'γυρίζει' : 'πάει'} στο ${name(q)}.`), help[`${p} ${l}`][1]);
    for (const { id } of m.states) if (id !== q) { const { word, says } = tells(m, { moves: m.moves.map(x => x[0] === p && x[1] === l ? [p, l, id] : x) }, verdict); assert.equal(says, verdict(word, !rule(word))); }
  }
  assert.ok(help.start[1].includes(name(m.start))); for (const { id } of m.states) assert.equal(help.finals[1].includes(name(id)), m.finals.includes(id));
});

test('every word on the sheet stands in the script', () => {
  const doc = readFileSync(new URL('../docs/script.md', import.meta.url), 'utf8').replace(/\n> /g, '\n').replace(/[*_]/g, ''), stands = t => assert.ok(doc.includes(t.replace(/[*_]/g, '')), `not in docs/script.md: ${t}`), J = JUNE_1A;
  const m = flat(TOLLS, { names: J.names }), wrong = m.moves.filter(([p, , q]) => J.blank.some(b => b[0] === p && b[1] === q)).flatMap(([p, l, q]) => m.states.filter(s => s.id !== q).map(s => tells(m, { moves: m.moves.map(x => x[0] === p && x[1] === l ? [p, l, s.id] : x) }, J.verdict).says));
  for (const t of [J.same, J.named, J.answer, ...J.steps.map(s => s.note[1]), ...J.asked.map(n => n[1]), ...Object.values(J.terms), ...Object.values(J.help).flat(), ...Object.values(J.wrong.start).map(w => w.says), J.wrong.final.alarm.says, ...wrong]) stands(t);
});

test('for a machine without written answers, the word that shows the mistake is found', () => {
  const m = flat(TOLLS);
  for (const start of ['open', 'alarm']) assert.equal(tells(m, { start }).word, JUNE_1A.wrong.start[start].word);
  assert.equal(tells(m, { finals: [...m.finals, 'alarm'] }).word, 'a'); assert.equal(tells(m, {}), null);
  for (const start of ['one', 'two']) { const { word, says } = tells(NOT_AA, { start }); assert.notEqual(yes({ ...NOT_AA, start }, word), yes(NOT_AA, word)); assert.equal(says.includes('ΝΑΙ'), yes(NOT_AA, word)); }
});

test('the sheet: every piece of the formula is explained once, and every blank arrow is one of the machine', () => {
  const ids = JUNE_1A.formula.map(f => f[0]), shown = JUNE_1A.steps.flatMap(s => s.show);
  assert.deepEqual([...new Set(ids)].sort(), [...new Set(shown)].sort()); assert.equal(shown.length, new Set(shown).size);
  const all = merge(TOLLS.moves, AB).map(a => `${a.from} ${a.to}`);
  for (const b of JUNE_1A.blank) assert.ok(all.includes(b.join(' ')), b.join());
  assert.ok(ids.includes(JUNE_1A.over));
});

test('a machine on the ground and on paper: the same places, seen from where the reader stands', () => {
  for (const g of [TOLLS, TURNSTILE]) {
    const m = flat(g), at = id => m.states.find(s => s.id === id), was = id => g.states.find(s => s.id === id);
    for (const a of g.states) for (const b of g.states) assert.ok(Math.abs(Math.hypot(at(a.id).x - at(b.id).x, at(a.id).y - at(b.id).y) - Math.hypot(was(a.id).x - was(b.id).x, was(a.id).y - was(b.id).y)) < .01);
    assert.ok(layout({ ...m, pad: .3 }).box.w > 5);
  }
  const east = flat({ ...TURNSTILE, face: Math.PI / 2 });
  assert.notDeepEqual(east.states.map(s => [s.x, s.y]), flat(TURNSTILE).states.map(s => [s.x, s.y]));
});

test('the book of the turnstile: abb and ba, step by step, and the words that end in b', () => {
  assert.deepEqual(path(GATE, 'abb'), ['locked', 'locked', 'open', 'open']); assert.equal(yes(GATE, 'abb'), true);
  assert.deepEqual(path(GATE, 'ba'), ['locked', 'open', 'locked']); assert.equal(yes(GATE, 'ba'), false);
  assert.equal(yes(GATE, ''), false); assert.deepEqual(path(GATE, 'aa'), ['locked', 'locked', 'locked']);
  for (const w of SHORT) assert.equal(yes(GATE, w), w.endsWith('b'), w);
  const chain = text(MACHINE[3]);
  assert.match(chain.replace(/\s/g, ''), /\(q0,abb\)⊢\(q0,bb\)⊢\(q1,b\)⊢\(q1,ε\)/);
});

test('beside the drawing of the gate every label has its own place: no word lies on an arrow, a circle or another word, and no line goes through one', () => {
  const l = layout({ ...GATE, pad: .2 }), box = ({ text, x, y }) => ({ x0: x - wide(text, .56) / 2, x1: x + wide(text, .56) / 2, y0: y - .42, y1: y + .14 }), words = LABELS.map(box);
  const lines = merge(GATE.moves, GATE.alphabet).map(a => l.route(a.from, a.to).pts), tags = l.states.map(s => s.tag).map(t => ({ x0: t.x - t.w / 2, x1: t.x + t.w / 2, y0: t.y - t.h / 2, y1: t.y + t.h / 2 })), letters = merge(GATE.moves, GATE.alphabet).map(a => l.label(a.from, a.to, a.letters)).map(t => ({ x0: t.x - t.w / 2, x1: t.x + t.w / 2, y0: t.y - t.h / 2, y1: t.y + t.h / 2 }));
  const inside = (b, [x, y], m = 0) => x > b.x0 - m && x < b.x1 + m && y > b.y0 - m && y < b.y1 + m, meet = (a, b) => a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  for (const [i, w] of words.entries()) {
    const { text, to: [ax, ay, bx, by] } = LABELS[i], dots = Array.from({ length: 41 }, (_, k) => [ax + (bx - ax) * k / 40, ay + (by - ay) * k / 40]);
    for (const pts of lines) for (const q of pts) assert.ok(!inside(w, q, .05), `«${text}» lies on an arrow`);
    for (const s of l.states) assert.ok(Math.hypot(Math.max(w.x0 - s.x, 0, s.x - w.x1), Math.max(w.y0 - s.y, 0, s.y - w.y1)) > l.r, `«${text}» lies on a circle`);
    for (const t of [...tags, ...letters, ...words.filter(o => o !== w)]) assert.ok(!meet(w, t), `«${text}» lies on another word`);
    for (const q of dots) { for (const t of [...tags, ...letters]) assert.ok(!inside(t, q), `the line of «${text}» goes through a word`); for (const pts of lines) for (const [x, y] of pts) assert.ok(Math.hypot(q[0] - x, q[1] - y) > .1, `the line of «${text}» goes through an arrow`); }
  }
});

test('the solved question of 2015: the machine drawn there takes exactly the words that do not end in aa, with no state too many', () => {
  const has = LANGUAGES.notEndingAa.has, m = theory(NOT_AA);
  for (const w of SHORT) { assert.equal(accepts(m, w), has(w), w); const tail = /a*$/.exec(w)[0].length; assert.equal(path(NOT_AA, w).at(-1), ['none', 'one', 'two'][Math.min(2, tail)], w); }
  assert.equal(minimize(m).states.length, 3); assert.equal(differ(m, minimize(m)), null);
});

test('the solved question of 2016: xay is never ybx, because of the a', () => {
  const some = upTo(AB, 5);
  for (const x of some) for (const y of some) { assert.notEqual(x + 'a' + y, y + 'b' + x); assert.equal(count(x + 'a' + y, 'a'), count(y + 'b' + x, 'a') + 1); }
});

test('each book has six pages with a title, something to try, and no metaphor for a machine', async () => {
  for (const [id, b] of Object.entries(BOOKS)) {
    const { PAGES } = await b.load();
    assert.equal(PAGES.length, 6, id);
    for (const p of PAGES) {
      assert.ok(p.title && text(p).length > 40, p.title); assert.equal(!!p.live, /class="live/.test(p.html), p.title);
      assert.doesNotMatch(text(p), /undefined|NaN|\[\[|\]\]|δωμάτι|πόρτα|τρένο|_/, p.title);
      assert.ok(text(p).split(' ').length < 190, `${p.title}: ${text(p).split(' ').length} words`);
    }
    assert.ok(PAGES.some(p => p.live));
  }
  assert.ok(WORDS.length && MACHINE.length);
});

test('the shelf shows what is there, and says nothing of what is not', () => {
  const html = books([{ id: 'words', title: '<b>', about: 'x', fresh: true }]);
  assert.ok(html.includes('&lt;b&gt;') && html.includes('νέο') && html.includes('data-read="words"'));
  assert.doesNotMatch(books([]), /\d|λείπ/);
});
