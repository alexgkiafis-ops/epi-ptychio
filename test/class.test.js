/* «Η άδεια αίθουσα είναι η πρόοδος»: who sits where in Κ25, what the blackboard says, and when the lamps come on.
   The room itself needs a browser (tools/checks). Here is what it is told. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { AWARDS, BLOCK, COLS, DOING, HONOURS, ROOM, ROWS, SAVED, SEATS, board, boardSays, chair, lit, present, spot, trying, warmth } from '../src/courses/k25/class/seats.js';
import { COURSES } from '../src/game/places.js';
import { STEPS } from '../src/world/layout.js';

const W = 5.5, D = 4.5, PIGEON = .68, words = t => t.trim().split(/\s+/).length;

test('twelve places, one for each step of the pile in the yard, and nobody shares one', () => {
  assert.equal(SEATS.length, 12); assert.equal(SEATS.length, STEPS);
  assert.equal(new Set(SEATS.map(s => s.id)).size, 12);
  assert.equal(new Set(SEATS.map(s => `${s.row},${s.col}`)).size, 12);
  for (const s of SEATS) {
    assert.ok(s.row >= 0 && s.row < ROWS.length && s.col >= 0 && s.col < COLS.length && Math.abs(s.side) === 1, s.id);
    assert.ok(s.name && s.line && words(s.line) <= 45, `${s.id} has a name and a short line`);
    assert.ok(s.look?.species, `${s.id} is somebody`);
  }
});

test('each of them is busy with something of its own', () => {
  assert.equal(new Set(SEATS.map(s => s.doing)).size, 12);
  for (const s of SEATS) assert.ok(DOING.includes(s.doing), `${s.id}: ${s.doing}`);
});

test('the desks leave the way to the blackboard free, and a pigeon gets round every one of them', () => {
  const { desk, chairs } = BLOCK;
  for (const s of SEATS) {
    const { x, z } = spot(s), c = chair(s);
    assert.ok(Math.abs(x) - desk.x > 1.3, `${s.id} stands in the way from the door to the blackboard`);
    assert.ok(Math.abs(x) + desk.x < W - .22 - PIGEON, `${s.id}: no way past along the wall`);
    assert.ok(z + desk.z0 > -D + 1.5 + PIGEON && z + chairs.z1 < D - 1.6, `${s.id} is too near the blackboard or the door`);
    assert.ok(Math.abs(c.x - x) < desk.x && c.z > z + chairs.z0 && c.z < z + chairs.z1, `${s.id} sits at its own desk`);
  }
  for (let i = 1; i < ROWS.length; i++) assert.ok(ROWS[i] + desk.z0 - (ROWS[i - 1] + chairs.z1) > PIGEON + .02, 'between two rows');
  for (let i = 1; i < COLS.length; i++) { const gap = COLS[i] - COLS[i - 1] - 2 * desk.x; assert.ok(gap < .3 || gap > PIGEON + .2, 'two desks stand together, or well apart'); }
});

test('whoever is named takes its own seat, whoever is not takes the first that is free', () => {
  const ids = l => l.map(s => s.id);
  assert.deepEqual(present().here, []);
  assert.deepEqual(ids(present({ saved: ['tape', 'epsilon'] }).here), ['epsilon', 'tape']);
  assert.deepEqual(ids(present({ saved: ['tape', 'epsilon'] }).here), ids(present({ saved: ['epsilon', 'tape'] }).here), 'whoever came first');
  assert.deepEqual(ids(present({ count: 3 }).here), ids(SEATS.slice(0, 3)));
  assert.equal(present({ saved: ['somebody-new', 'tape'], count: 2 }).here.length, 2);
  assert.ok(ids(present({ saved: ['somebody-new', 'tape'] }).here).includes('tape'));
  assert.equal(present({ count: 40 }).here.length, 12);
  assert.equal(present({ saved: ids(SEATS) }).here.length, 12);
  for (let n = 0; n <= 12; n++) assert.equal(present({ saved: ids(SEATS).slice(0, n), count: n }).here.length, n);
});

test('awards go where the list says, and the rest on the shelf, as long as there is room', () => {
  for (const a of AWARDS) assert.ok(['cup', 'frame', 'plant', 'rosette'].includes(a.kind) && a.at in ROOM, a.id);
  const { shown } = present({ awards: [...AWARDS.map(a => a.id), 'new-one'] });
  assert.equal(shown.length, AWARDS.length + 1);
  assert.deepEqual(shown.at(-1), { id: 'new-one', kind: 'cup', at: 'shelf', n: AWARDS.filter(a => a.at === 'shelf').length });
  for (const at in ROOM) { const here = shown.filter(a => a.at === at); assert.deepEqual(here.map(a => a.n), here.map((_, i) => i), `${at}: one after the other`); }
  const many = present({ awards: Array.from({ length: 30 }, (_, i) => 'x' + i) }).shown;
  assert.equal(many.length, ROOM.shelf, 'no more than fit');
});

test('a lamp for every three desks, the next one tries, and the room only ever gets warmer', () => {
  assert.deepEqual([0, 2, 3, 5, 6, 9, 11, 12].map(lit), [0, 0, 1, 1, 2, 3, 3, 4]);
  assert.equal(trying(0), 0); assert.equal(trying(7), 2); assert.equal(trying(12), -1);
  for (let n = 1; n <= 12; n++) assert.ok(warmth(n) > warmth(n - 1) && lit(n) >= lit(n - 1));
  assert.equal(warmth(0), 0); assert.equal(warmth(12), 1);
});

test('the blackboard counts the desks, and changes what it says when the last one is back', () => {
  for (let n = 0; n <= 12; n++) {
    const b = board(n), says = boardSays(n);
    assert.equal(b.tally, n);
    assert.equal(b.struck, n > 0 && n < 12);
    assert.ok(says.length >= 2 && says.every(l => l.text && words(l.text) <= 45));
    assert.ok(says.some(l => l.text.includes(String(n))), `at ${n} it says how many`);
  }
  assert.notEqual(board(12).big[0], board(11).big[0]);
  assert.equal(board(0).big.join(' '), 'Το μάθημα αρχίζει μόλις γυρίσουν τα θρανία.');
});

test('who can be saved and what can be earned is written once, here', () => {
  assert.equal(COURSES.k25.saved, SAVED); assert.equal(COURSES.k25.awards, HONOURS);
  assert.deepEqual(Object.keys(SAVED), SEATS.map(s => s.id)); assert.deepEqual(Object.keys(HONOURS), AWARDS.map(a => a.id));
  assert.equal(COURSES.k25.seats, SEATS.length);
});
