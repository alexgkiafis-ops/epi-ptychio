/* The parts of the interface that are only logic: mathematics as HTML and as spoken words, where a label goes and how
   big it is, and the two papers of the notebook. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PerspectiveCamera, Vector3 } from 'three';
import { glued, maths, plain, signs } from '../src/ui/maths.js';
import { LIMIT, looks, project, step } from '../src/ui/labels.js';
import { asked, day, first, many, mark, notes, progress, tally } from '../src/ui/sheet.js';

const bare = html => html.replace(/<svg.*?<\/svg>/g, '§');

test('below and above the line: one sign, a whole number, or what is inside braces', () => {
  assert.equal(maths('q_0'), 'q<sub>0</sub>');
  assert.equal(maths('q_12a'), 'q<sub>12</sub>a');
  assert.equal(maths('a^nb^n'), 'a<sup>n</sup>b<sup>n</sup>');
  assert.equal(maths('a_{12}^{n+1}'), 'a<sub>12</sub><sup>n+1</sup>');
  assert.equal(maths('L_{perm}'), 'L<sub>perm</sub>');
  assert.equal(maths('q₀ aⁿ wᴿ'), 'q<sub>0</sub> a<sup>n</sup> w<sup>R</sup>', 'the small signs of Unicode are set the same way');
  assert.equal(maths('(abb)^R = bba'), '(abb)<sup>R</sup> = bba');
});

test('a _ or ^ that is not mathematics stays as it is, and so do the braces of a set', () => {
  for (const t of ['x _ y ^ z', '_a', 'a_', 'L = { a, b }', '^']) assert.equal(maths(t), t);
  assert.equal(maths('L = { a^nb^n : n ≥ 0 }'), 'L = { a<sup>n</sup>b<sup>n</sup> : n ≥ 0 }');
});

test('the bar of the complement and the line under the head', () => {
  assert.equal(maths('L̅'), '<u class="m-bar">L</u>');
  assert.equal(maths('L̅_1 ∩ L_2'), '<u class="m-bar">L</u><sub>1</sub> ∩ L<sub>2</sub>');
  assert.equal(maths('¯{L_1 ∪ L_2}'), '<u class="m-bar">L<sub>1</sub> ∪ L<sub>2</sub></u>');
  assert.equal(maths('ab̲a'), 'a<u class="m-head">b</u>a');
});

test('⟨ ⟩ ▷ ⊔ are drawn, and a word with one of them is never cut by the end of a line', () => {
  assert.equal(bare(maths('⟨⟨M⟩⟩')), '<span class="m-w">§§M§§</span>');
  assert.equal(bare(maths('≪M≫')), bare(maths('⟨⟨M⟩⟩')), 'as the notes of the course write it');
  assert.equal(bare(maths('(s, ▷⊔̲w)')), '(s, <span class="m-w">§<u class="m-head">§</u>w)</span>');
  assert.equal(bare(maths('το ▷ και')), 'το § και', 'alone it needs no glue');
  assert.deepEqual(glued(signs('a ▷b c')), [0, 0, 1, 1, 0, 0]);
  assert.ok(maths('▷').includes('aria-label="αρχή της ταινίας"'), 'a picture has a name for a screen reader');
});

test('nothing a text carries can become HTML', () => {
  assert.equal(maths('<img src=x onerror=alert(1)> & "q"'), '&lt;img src=x onerror=alert(1)&gt; &amp; &quot;q&quot;');
  assert.equal(maths('a^<b>'), 'a<sup>&lt;</sup>b&gt;');
  assert.equal(maths(null), '');
  assert.equal(maths(7), '7');
});

test('the same text as words, for a screen reader', () => {
  assert.equal(plain('q_0 ∈ F'), 'q 0 ανήκει στο F');
  assert.equal(plain('a^nb^n'), 'a στην n b στην n');
  assert.equal(plain('w^R'), 'w ανάποδα');
  assert.equal(plain('L^*'), 'L αστέρι');
  assert.equal(plain('bab ∈ L̅'), 'bab ανήκει στο συμπλήρωμα του L');
  assert.equal(plain('⟨⟨M⟩⟩⟨⟨w⟩⟩'), 'κωδικοποίηση του M κωδικοποίηση του w');
  assert.equal(plain('▷ab⊔'), 'αρχή της ταινίας ab κενό');
  assert.equal(plain('Δεν περνάει κανείς.'), 'Δεν περνάει κανείς.');
});

test('a label is where three.js says the point is, and hidden behind the camera', () => {
  const camera = new PerspectiveCamera(52, 16 / 9, .1, 200), p = {};
  camera.rotation.order = 'YXZ'; camera.position.set(3, 4, -6); camera.rotation.set(-.4, 2.6, 0);
  camera.updateMatrixWorld();
  const view = camera.matrixWorldInverse.elements, lens = camera.projectionMatrix.elements;
  let front = 0;
  for (let i = 0; i < 200; i++) {
    const at = new Vector3(Math.sin(i) * 9, Math.cos(i * 1.7) * 3, Math.sin(i * 2.3) * 9), d = at.distanceTo(camera.position), ahead = at.clone().applyMatrix4(camera.matrixWorldInverse).z < -1e-3;
    project(view, lens, at.x, at.y, at.z, p);
    assert.equal(p.front, ahead, `point ${i}`);
    assert.ok(Math.abs(p.d - d) < 1e-9);
    if (!ahead) continue;
    front++;
    const want = at.clone().project(camera);
    assert.ok(Math.abs(p.x - want.x) < 1e-6 && Math.abs(p.y - want.y) < 1e-6, `point ${i}: ${p.x}, ${p.y} and not ${want.x}, ${want.y}`);
  }
  assert.ok(front > 20 && front < 180, `the test looked both ways: ${front} of 200 in front`);
});

test('a label gets smaller with distance in a few steps, and does not flicker between two of them', () => {
  assert.equal(step(1), 0); assert.equal(step(6), 0); assert.equal(step(60), 4);
  let was = -1, changes = 0, down = [];
  for (let d = 2; d < 30; d += .01) { const s = step(d, was); if (s !== was) { changes++; down.push(s); } was = s; }
  assert.deepEqual(down, [0, 1, 2, 3, 4]);
  /* Walking back and forth over the place where it changed does not change it again. */
  const edge = (() => { let w = 0; for (let d = 6; ; d += .01) { const s = step(d, w); if (s !== w) return d; w = s; } })();
  let s = step(edge, 0);
  for (let i = 0; i < 50; i++) { const next = step(edge + (i % 2 ? .15 : -.15), s); assert.equal(next, s); s = next; }
  assert.equal(changes, 5);
  assert.equal(LIMIT, 60);
});

test('look(): a kind replaces the look, anything else changes only what stands beside the kind', () => {
  assert.equal(looks('plain', 'state hot'), 'state hot');
  assert.equal(looks('state hot', 'good'), 'state good');
  assert.equal(looks('state hot', 'final'), 'final');
  assert.equal(looks('letter hot', ''), 'letter');
  assert.equal(looks('plain', undefined), 'plain');
});

const MODEL = {
  course: { code: 'Κ25', name: 'Θεωρία Υπολογισμού' }, grade: 6.44, bar: .58, seats: 12,
  saved: [{ id: 'porter', name: 'Ο Πορτιέρης', line: 'Περνάς. Σήμερα.' }],
  awards: [{ id: 'a', name: 'Πρώτη λέξη', text: 'Πέρασες μια λέξη.', got: '2026-12-21' }, { id: 'b', name: 'Αντλία', text: 'Χωρίς να χάσεις γύρο.', got: null }],
  notes: [
    { area: 'Γλώσσες', items: [{ id: 'word', name: 'Λέξη', simple: 'Γράμματα στη σειρά.', yes: 'abba', no: 'a b', formal: 'w ∈ Σ*', symbols: [['Σ*', 'όλες οι λέξεις']], asked: ['2024-06 1α'], strength: .9 }] },
    { area: 'Αυτόματα', items: [{ id: 'dfa', name: 'Ο πορτιέρης', simple: 'Θυμάται μόνο τη διάθεσή του.', formal: 'M = (K, Σ, δ, s, F)', symbols: [], asked: [], strength: .2, fresh: true }] }
  ],
  exams: [{ id: '2026-06', name: 'Ιούνιος 2026', share: .71 }, { id: '2023-09', name: 'Σεπτέμβριος 2023', share: .35 }, { id: '2023-06', name: 'Ιούνιος 2023', share: .5 }]
};

test('small words of the notebook', () => {
  assert.equal(asked('2024-06 1α'), 'Ιούν 2024 · 1α');
  assert.equal(asked('2023-09'), 'Σεπ 2023');
  assert.equal(asked('κάποτε'), 'κάποτε');
  assert.equal(mark(6.44), '6,4'); assert.equal(mark(10), '10'); assert.equal(mark(-3), '0'); assert.equal(mark('x'), '0');
  assert.equal(day('2026-12-21'), '21/12/2026'); assert.equal(day(Date.UTC(2026, 0, 5, 12)), '5/1/2026');
  assert.equal(many(1, 'σημείωση', 'σημειώσεις'), '1 σημείωση'); assert.equal(many(3, 'σημείωση', 'σημειώσεις'), '3 σημειώσεις');
  assert.deepEqual(tally(MODEL), { notes: 2, fresh: 1, grade: 6.44, bar: .58 });
  assert.deepEqual(tally(null), { notes: 0, fresh: 0, grade: null, bar: 0 });
  assert.equal(first(MODEL), 1); assert.equal(first({ notes: [] }), -1); assert.equal(first(null), -1);
});

test('the crib sheet: simple words first, a case that works beside one that does not, then the exam\'s wording, its signs, and where it was asked', () => {
  const html = notes(MODEL, 0), order = ['Γράμματα στη σειρά.', 'class="yes"', 'class="no"', 'στην εξέταση το γράφουν', 'w ∈ Σ*', 'όλες οι λέξεις', 'Ιούν 2024 · 1α'].map(s => html.indexOf(s));
  assert.ok(order.every(i => i >= 0), `something is missing: ${order}`);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(html.includes('aria-pressed="true"') && html.match(/data-area=/g).length === 2);
  assert.ok(!html.includes('Θυμάται'), 'only the open area is on the sheet');
  const other = notes(MODEL, 1);
  assert.ok(other.includes('Θυμάται') && other.includes('νέο!') && !other.includes('class="cases"') && !other.includes('class="asked"'), 'what an entry does not have leaves no empty box');
  assert.ok(notes(MODEL, 99).includes('Θυμάται') && notes(MODEL, -4).includes('Γράμματα'), 'an area that does not exist is the nearest one');
});

test('the papers before anything is known', () => {
  assert.ok(notes({ course: MODEL.course, notes: [] }).includes('Λευκή κόλλα'));
  assert.ok(notes(null).includes('Λευκή κόλλα'));
  assert.ok(progress(null).includes('Δεν έχεις μπει ακόμα'));
  const empty = progress({ course: MODEL.course, grade: 0, bar: 0, saved: [], seats: 12, awards: [], exams: [] });
  assert.ok(empty.includes('Όχι ακόμα.') && empty.includes('0 από 12') && empty.includes('Η αίθουσα είναι άδεια'));
  assert.equal(empty.match(/<li>/g).length, 12, 'twelve empty desks');
});

test('progress: the grade, which exams would be passed, who is back, awards', () => {
  const html = progress(MODEL);
  assert.ok(html.includes('<b>6,4</b>') && html.includes('Περνάς.') && html.includes('58%'));
  assert.ok(html.includes('θα περνούσες 2 από 3'), 'half is a pass');
  assert.ok(html.includes('1 από 12') && html.includes('Ο Πορτιέρης') && html.includes('Περνάς. Σήμερα.'));
  assert.ok(html.includes('1 από 2') && html.includes('21/12/2026') && html.includes('Αντλία'));
  assert.ok(progress({ ...MODEL, grade: 4.9 }).includes('Όχι ακόμα.'));
});

test('whatever a save file carries is shown as text', () => {
  const bad = '<img src=x onerror=alert(1)>', html = notes({ course: { code: bad, name: bad }, notes: [{ area: bad, items: [{ id: 'x', name: bad, simple: bad, yes: bad, no: bad, formal: bad, symbols: [[bad, bad]], asked: [bad], strength: 1 }] }] })
    + progress({ course: { code: bad, name: bad }, grade: 1, bar: 1, saved: [{ id: 'x', name: bad, line: bad }], awards: [{ id: 'x', name: bad, text: bad, got: bad }], exams: [{ id: 'x', name: bad, share: 1 }] });
  assert.ok(!html.includes('<img'));
});
