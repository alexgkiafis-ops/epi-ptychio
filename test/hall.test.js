/* The papers of the hall: everything that is printed as right is worked out again by src/theory, and the examiner is asked what he gives for what.
   Leave while she marks a paper and take another on the next visit. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { accepts, differ, minimize, problems } from '../src/theory/automata.js';
import { differ as differs } from '../src/theory/grammar.js';
import { problems as proofProblems } from '../src/theory/proofs.js';
import { accepts as gives, parse, toNFA } from '../src/theory/regex.js';
import { upTo } from '../src/theory/words.js';
import { PAPERS, partsOf } from '../src/courses/k25/hall/papers/list.js';
import { mark } from '../src/courses/k25/hall/papers/mark.js';
import { act, choices, fresh, ours, ruled, shelf, signsOf, touched, waiting, whole } from '../src/courses/k25/hall/papers/write.js';
import { where } from '../src/courses/k25/hall/papers/where.js';
import { SKILLS } from '../src/courses/k25/skills/index.js';

const pieces = paper => partsOf(paper).flatMap(p => p.pieces), of = (paper, kind) => pieces(paper).filter(p => p.kind === kind);
const by = Object.fromEntries(PAPERS.map(p => [p.id, p]));

test('every paper has the points of the exam', () => {
  for (const p of PAPERS) {
    assert.deepEqual(p.questions.map(q => q.points), [25, 25, 25, 25]);
    for (const q of p.questions) assert.equal(q.parts.reduce((n, x) => n + x.points, 0), q.points);
    for (const x of partsOf(p)) assert.equal(x.pieces.reduce((n, y) => n + y.of, 0), x.points, `${p.id} ${x.id}`);
    assert.deepEqual(partsOf(p).map(x => x.id), ['1α', '1β', '2α', '2β', '3', '4']);
  }
});
test('our answer gets 100, a white paper 0, the stamp 5', () => {
  for (const p of PAPERS) {
    const m = mark(p, ours(p)); assert.equal(m.points, 100, JSON.stringify(m.parts.map(x => x.got))); assert.deepEqual(m.missed, []); assert.deepEqual(m.lost, []);
    const none = mark(p, fresh(p)); assert.equal(none.points, 0); assert.deepEqual([none.won, none.missed], [[], []]); assert.equal(none.lost.length, 3);
    const k = fresh(p); assert.ok(act(p, k, 'stamp-3', 'say')); assert.equal(mark(p, k).points, 5); assert.ok(!act(p, k, '3-θέση', 'say', 0)); assert.ok(!waiting(p, k, 3));
    assert.ok(act(p, k, 'stamp-3', 'say')); assert.ok(act(p, k, '3-θέση', 'say', 0)); assert.ok(!act(p, k, 'stamp-3', 'say'));
  }
});
test('every piece, step and statement names a skill of the map', () => {
  const known = new Set(SKILLS.map(s => s.id));
  for (const p of PAPERS) for (const x of pieces(p)) for (const s of [x.skill, ...(x.steps ?? []).map(y => y.skill ?? x.skill), ...(x.items ?? []).map(y => y.skill)]) { assert.ok(known.has(s), `${p.id} ${x.id}: ${s}`); assert.match(where(s)?.text ?? '', /Βιβλίο: .+\.$/, s); }
});
test('1(α): the machine, the expression and the definition are the same language', () => {
  for (const p of PAPERS) for (const x of of(p, 'language')) {
    const m = { ...x.machine, alphabet: [...x.alphabet] }, tree = parse(x.regex, m.alphabet);
    assert.deepEqual(problems(m), [], p.id); assert.equal(differ(m, toNFA(tree, m.alphabet)), null, p.id); assert.equal(minimize(m).states.length, m.states.length);
    for (const w of upTo(m.alphabet, 11)) assert.equal(accepts(m, w), x.has(w), `${p.id} ${w}`);
    for (const w of upTo(m.alphabet, 7)) { assert.equal(gives(tree, w), x.has(w)); assert.match(x.why(w), /[.]$/); }
    assert.ok(signsOf(x.regex).length <= 60);
  }
});
test('2(α): the grammar makes exactly the language', () => {
  for (const p of PAPERS) for (const x of of(p, 'grammar')) assert.equal(differs(ruled(ours(p)[x.id], 'S'), x.has, x.upTo + 1, { alphabet: [...x.alphabet] }), null, p.id);
});
test('proofs are in order, and one choice of each hole is right', () => {
  for (const p of PAPERS) for (const x of of(p, 'proof')) {
    assert.deepEqual(proofProblems({ steps: x.steps, wrong: x.wrong }), [], `${p.id} ${x.id}`);
    for (const s of x.steps) assert.equal(/\[hole\]/.test(s.text), !!s.hole, s.id);
    for (const s of x.steps) if (s.hole) { assert.equal(s.hole.choices.filter(c => c.ok).length, 1); assert.ok(s.hole.choices.every(c => c.ok || c.why)); }
    assert.notDeepEqual(shelf(x, 1).map(c => c.id), shelf(x, 2).map(c => c.id));
  }
});
test('question 4 has ten statements, three of each at least, and two sentences of reason', () => {
  const key = { '2026-06': 'ΣΣΣΣΣΛΛΣΛΛ', '2024-09': 'ΣΣΛΣΣΣΣΛΣΛ', '2024-06': 'ΣΛΛΛΣΣΛΛΣΣ' };
  for (const p of PAPERS) for (const x of of(p, 'truth')) { assert.equal(x.items.map(i => i.truth ? 'Σ' : 'Λ').join(''), key[p.id]); assert.equal(x.items.map(i => i.id).join(' '), 'α β γ δ ε στ ζ η θ ι'); for (const i of x.items) assert.ok(i.why.split(/[.;](?: |$)/).filter(Boolean).length >= 2, `${p.id} ${i.id}`); }
});

/* What can be worked out of the words in the proofs and in the statements. */
test('the mathematics inside the proofs', () => {
  const two = n => n > 0 && (n & n - 1) === 0, L = n => n % 2 === 1 || two(n);
  for (let m = 0; m < 300; m++) { let in2 = false; for (let i = 1; i < m; i++) if (L(i) && L(m - i)) in2 = true; assert.equal(in2, m >= 2, `aaa* at ${m}`); }
  for (let n = 1; n < 40; n++) { let D = 1; while (D <= 2 * n) D *= 2; for (let r = 1; r <= n; r++) assert.ok(!L(D + 2 * r), `${n} ${r}`); }
  const g = { start: 'S', rules: [['S', [...'A1Z']], ['A', [...'0A0']], ['A', ['1']], ['Z', ['0', 'Z']], ['Z', []]] };
  assert.equal(differs(g, w => { const m = w.match(/^(0*)1(0*)1(0*)$/); return !!m && m[1] === m[2]; }, 10, { alphabet: ['0', '1'] }), null);
  const pal = { start: 'S', rules: [...['aSa', 'bSb', 'aTb', 'bTa'].map(x => ['S', [...x]]), ['T', ['a', 'T']], ['T', ['b', 'T']], ['T', []]] };
  assert.equal(differs(pal, w => w !== [...w].reverse().join(''), 10, { alphabet: ['a', 'b'] }), null);
  const j = { start: 'S', rules: [['S', ['A', 'B']], ['A', [...'aAb']], ['A', []], ['B', [...'bBa']], ['B', []]] };
  assert.equal(differs(j, w => { const m = w.match(/^(a*)(b*)(a*)$/); return !!m && m[1].length + m[3].length === m[2].length; }, 10, { alphabet: ['a', 'b'] }), null);
  assert.equal(gives(parse('(00 ∪ 11 ∪ (01 ∪ 10)(00 ∪ 11)*(01 ∪ 10))*', ['0', '1']), '01101011'), false);
  const third = parse('(a ∪ b)*a(a ∪ b)(a ∪ b)', ['a', 'b']); for (const w of upTo(['a', 'b'], 9)) assert.equal(gives(third, w), w.at(-3) === 'a');
  for (let n = 0; n < 9; n++) { const u = 'a'.repeat(n) + 'b'; assert.equal([...u].reverse().join('') + 'ab', 'ba' + u); }
});

test('one small change is half, two are nothing, a wrong verdict is nothing at all', () => {
  const p = by['2026-06'], id = '1α-γλώσσα', only = f => { const k = ours(p); k[id].regex = []; f(k); return mark(p, k).parts[0]; };
  assert.equal(only(() => {}).got, 15);
  assert.equal(only(k => act(p, k, id, 'final', 'q_1')).got, 8.5);
  assert.equal(only(k => act(p, k, id, 'arrow', 'q_1', 'a', 'q_0')).got, 8.5);
  assert.equal(only(k => act(p, k, id, 'uncircle', 'q_2')).got, 15, 'without a trap');
  assert.equal(only(k => { act(p, k, id, 'final', 'q_1'); act(p, k, id, 'final', 'q_2'); }).got, 2);
  const noStart = only(k => act(p, k, id, 'start', 'q_0')); assert.equal(noStart.got, 8.5); assert.match(noStart.pieces[1].says[0], />/);
  const wrong = only(k => act(p, k, '1α-θέση', 'say', 1)); assert.equal(wrong.got, 0); assert.deepEqual(wrong.pieces[1].says, ['Το αυτόματό σου είναι σωστό.', 'Έγραψες όμως «Όχι». Γι’ αυτό δεν παίρνει μονάδες.']);
  const regex = text => { const k = ours(p); k[id] = { machine: fresh(p)[id].machine, regex: signsOf(text) }; return mark(p, k).parts[0]; };
  assert.equal(regex('(ba ∪ b)*').got, 15); assert.equal(regex('(b ∪ ba)').got, 8.5); assert.equal(regex('b ∪ ba)*').got, 8.5); assert.equal(regex('a*').got, 2);
  assert.match(regex('(b ∪ ba)').pieces[1].says[0], /^Η κενή λέξη ε ανήκει στην L/);
});
test('two answers to 1(α): the better one counts, and the wrong one is named', () => {
  const p = PAPERS[0], piece = regex => { const k = ours(p); k['1α-γλώσσα'].regex = regex; return mark(p, k).parts[0].pieces[1]; };
  const m = piece(['(', 'b', '∪', 'b', 'a', ')']); assert.equal(m.got, m.of); assert.match(m.says[1], /δεν είναι σωστή/); assert.match(m.says[2], /κενή λέξη ε/);
  assert.equal(piece(['(', 'b', '∪', 'b', 'a', ')', '*']).says.length, 1); assert.equal(piece([]).says.length, 1);
});
test('grammars: half for one rule, never for all the rules of a letter', () => {
  const row = (paper, rows) => { const p = by[paper], k = ours(p); k['2α-γραμματική'] = Object.fromEntries(['S', 'A', 'B'].map(a => [a, signsOf(rows[a] ?? '')])); return mark(p, k).parts[2]; };
  assert.equal(row('2026-06', { S: 'BA', B: 'aBb|ε', A: 'bAc|ε' }).got, 15);
  const less = row('2026-06', { S: 'AB', A: 'aAb', B: 'bBc|ε' }); assert.equal(less.got, 8.5); assert.match(less.pieces[1].says[0], /καμία λέξη/);
  const one = row('2026-06', { S: 'AB', A: 'aAb|ε', B: 'bBc|bc' }); assert.equal(one.got, 8.5); assert.match(one.pieces[1].says[0], /^Η .* ανήκει στην L, αλλά δεν βγαίνει από το S\.$/);
  assert.equal(row('2024-06', { S: 'aaSb|aSb|ε' }).got, 8.5); assert.equal(row('2024-06', { S: 'aSb|ε' }).got, 2); assert.equal(row('2024-06', { S: 'ε' }).got, 2);
  assert.equal(row('2024-06', { A: 'aaAb|aAb|Ab|ε' }).got, 2);
  assert.equal(row('2024-09', { S: 'bSb|aAa', A: 'aAa|bAb|a|b' }).got, 8.5); assert.equal(row('2024-09', { S: 'aSa|bSb|a|b|ε' }).got, 2);
});
test('proofs: each line that has what it needs above it, and each hole', () => {
  const p = by['2026-06'], id = '1β-απόδειξη', part = f => { const k = ours(p); f(k); return mark(p, k).parts[1]; };
  assert.equal(part(k => act(p, k, id, 'fill', 'arrows', 1)).got, 9);
  const hole = part(k => act(p, k, id, 'fill', 'arrows', null)).pieces[1]; assert.match(hole.rows[2].says, /κενό/);
  const early = part(k => act(p, k, id, 'up', 'end')); assert.equal(early.pieces[1].rows.filter(r => !r.ok).length, 1); assert.match(early.pieces[1].rows[5].says, /πιο κάτω/);
  assert.equal(part(k => { act(p, k, id, 'drop', 'end'); act(p, k, id, 'put', 'half'); }).got, 9);
  assert.equal(part(k => { act(p, k, id, 'drop', 'odd'); act(p, k, id, 'put', 'odd'); }).got, 9, 'odd is needed by end: end came too early');
  assert.ok(!act(p, ours(p), id, 'put', 'half'), 'no room');
});
test('Σ and Λ: no minus, but three of each', () => {
  const p = by['2026-06'], id = '4-προτάσεις', all = v => { const k = ours(p); for (const i of 'α β γ δ ε στ ζ η θ ι'.split(' ')) k[id][i] = v; return k; };
  assert.equal(mark(p, all(true)).parts[5].got, 0); assert.match(mark(p, all(true)).parts[5].pieces[0].says[0], /10 Σ και 0 Λ/);
  const k = ours(p); act(p, k, id, 'say', 'α', true); assert.ok(!('α' in k[id])); assert.equal(mark(p, k).parts[5].got, 22.5); act(p, k, id, 'say', 'α', false); assert.equal(mark(p, k).parts[5].got, 22.5); assert.deepEqual(mark(p, k).missed, ['equation-answer']);
});
test('it is marked quickly, also when nothing is right', () => {
  for (const p of PAPERS) {
    const k = ours(p), id = '1α-γλώσσα', m = k[id].machine; for (let i = 0; i < 10; i++) act(p, k, id, 'circle'); for (const [i, q] of m.states.entries()) { act(p, k, id, 'arrow', q, 'b', m.states[(i * 3 + 1) % 10]); act(p, k, id, 'arrow', q, '', m.states[(i * 7 + 2) % 10]); }
    k[id].regex.splice(3, 0, 'b', '∪'); k['2α-γραμματική'].S.push('|', 'S', 'S', '|', 'a', 'A', 'b', '|', 'S', 'b'); 
    const t = performance.now(); mark(p, k); assert.ok(performance.now() - t < 2500, `${p.id}: ${performance.now() - t | 0} ms`); console.log(p.id, performance.now() - t | 0, 'ms');
  }
});
test('writing: whole, touched, and the mix of the choices', () => {
  for (const p of PAPERS) { const w = fresh(p), o = ours(p); for (const x of pieces(p)) { assert.ok(!touched(x, w) && !whole(x, w) && whole(x, o)); for (const s of x.steps ?? []) if (s.hole) assert.deepEqual(choices(x, s, 3).map(c => c.n).sort(), s.hole.choices.map((_, i) => i)); } for (const n of [1, 2, 3, 4]) assert.ok(waiting(p, w, n) && !waiting(p, o, n)); }
});

/* ---------- What happens in the hall ---------- */
import { begin, best, draftOf, goal, hand, hold, note, suggest, tear, tries, verdict, white } from '../src/courses/k25/hall/play.js';
import { LINES } from '../src/courses/k25/hall/lines.js';
const count = t => t.split(/\s+/).filter(w => /[\p{L}\p{N}]/u.test(w)).length;

test('memory: a draft comes back as it was, what is handed in stays, the next one is mixed differently', () => {
  const mem = {}, p = PAPERS[0]; let d = begin(mem, p); const n = mem.draft.n;
  act(p, d.kept, '1α-θέση', 'say', 0); d.secs = 61.4; hold(mem, d); assert.ok(mem.draft.n > n);
  const back = draftOf(JSON.parse(JSON.stringify(mem))); assert.deepEqual(back.kept, d.kept); assert.equal(back.secs, 61); assert.equal(back.kept.mix, 1);
  const r = mark(p, d.kept); hand(mem, d, r, false); assert.equal(draftOf(mem), null); assert.equal(tries(mem, p), 1); assert.equal(best(mem, p), r.points); assert.deepEqual(JSON.parse(mem.last[p.id].text), d.kept);
  d = begin(mem, p); assert.equal(d.kept.mix, 2); tear(mem); assert.equal(draftOf(mem), null); assert.equal(mem.done.length, 1);
  assert.equal(draftOf({ draft: { n: 3, text: '{bad' } }), null); assert.equal(draftOf({ draft: { n: 3, text: '{"paper":"1999","kept":{}}' } }), null);
});
test('the newest paper is suggested, and then the one he knows least', () => { assert.equal(suggest([]).id, '2026-06'); assert.equal(suggest(['june-1a']).id, '2024-09'); assert.equal(suggest(['june-1a', 'sept24-3']).id, '2024-06'); });
test('what she says: 14 words a line, 45 a talk, and there is always a goal of 50 letters', () => {
  const talks = [LINES.meet, LINES.meetNew, LINES.exam, LINES.rules, LINES.page, LINES.time, ...Object.values(LINES.again)];
  for (const p of PAPERS) for (const k of [fresh(p), ours(p), { ...ours(p), '1α-θέση': 1 }, { ...ours(p), '4-προτάσεις': {}, '3-απόδειξη': [], '2β-θέση': null, '1α-θέση': null }, { ...fresh(p), 'stamp-3': true }]) {
    const r = mark(p, k), w = white(p, k); for (const e of [true, false]) talks.push(verdict(p, r, e)); if (w) talks.push([w, LINES.hand]); assert.equal(!w, [1, 2, 3, 4].every(n => !waiting(p, k, n)), w);
    for (const t of note(r)) assert.ok(count(t) <= 30);
  }
  for (const t of talks) { assert.ok(t.reduce((n, l) => n + count(l), 0) <= 45, t.join(' / ')); for (const l of t) assert.ok(count(l) <= 14, l); }
  const b = [false, true]; for (const met of b) for (const isNew of b) for (const draft of [null, {}]) for (const sat of b) for (const filled of b) for (const result of [null, { pass: true }, { pass: false }]) for (const exam of b) for (const ended of b) { const [t, at] = goal({ met, isNew, draft, sat, filled, result, exam, ended }); assert.ok(t.length <= 52 && at, t); }
});

test('a wrong tick is not a blank proof and a blank choice', () => {
  const p = by['2024-09'], k = fresh(p); k['3-θέση'] = 0;
  assert.ok(!verdict(p, mark(p, k), true).includes('Εκεί δεν έγραψες τίποτα.'));
});

test('the seat stays the goal until every answer is in, and the desk waits for the mark', async () => {
  const { enter } = await import('./kit/place.js'), hall = await import('../src/courses/k25/hall/index.js');
  const p = by['2024-09'], mem = { met: true };
  const g = await enter(hall, { name: 'k25/hall', mem }); g.place.spots.find(s => s.id === 'stack-1').do();
  assert.equal(draftOf(mem).paper, p.id); assert.ok(mem.rules); g.leave();
  const draft = draftOf(mem);
  draft.kept = ours(p, 1); draft.kept['4-προτάσεις'] = { α: true }; hold(mem, draft);
  await g.back(); g.stand(0, -5, Math.PI); await g.run(1); await g.read(); assert.ok(mem.rules);
  assert.equal(g.goal.text, 'Κάθισε να συνεχίσεις, ή παράδωσε το φύλλο');
  g.stand(1.9, -5.15, Math.PI); assert.equal(g.offered(), 'hand'); await g.act(); await g.until(() => g.talking); await g.read(); assert.ok(g.asked); g.answer(0); await g.run(.2);
  assert.ok(g.probe.result); assert.equal(g.offered(), null); assert.equal(g.goal, null); g.leave();
  await g.back(); g.stand(0, -5, Math.PI); await g.run(1); assert.ok(g.goal); assert.equal(g.offered(), 'stack-1');
  await g.act(); assert.equal(g.probe.draft.paper, p.id); await g.read();
  g.place.spots.find(s => s.id.startsWith('seat-') && s.when()).do(); await g.run(.1);
  assert.ok(g.probe.seat && g.probe.sheet && g.talking); assert.equal(g.goal, null); g.leave();
});
