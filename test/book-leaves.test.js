/* The pages of the open book (src/book/leaves.js): the numbers that were counted once (node tools/book.mjs leaves) are those of the chapters as they are now, every address leads back
   to its page, and what he read, marked and left in one edition is found again in another. How the pages look and turn is played in a browser: tools/play/book.mjs. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { keep } from '../src/book/keep.js';
import { bind } from '../src/book/leaves.js';
import { PARTS } from '../src/book/shell.js';
import { save } from '../src/game/save.js';
import { FILE, mark, texts } from '../tools/book/leaves.mjs';

const LEAVES = JSON.parse(readFileSync(FILE, 'utf8')), all = await texts(), AGAIN = 'The pages have to be counted again: STUDY_FAR=0 tools/turn.sh tools/cap.sh 2G node tools/book.mjs leaves';
const chapters = () => all.map(({ id, number }) => ({ id, number, part: PARTS[number < 8 ? 0 : 1][0] }));

test('the pages were counted after the last change of every chapter', () => {
  assert.deepEqual(Object.keys(LEAVES), all.map(c => c.id), AGAIN);
  for (const c of all) assert.equal(LEAVES[c.id].mark, mark(c.html), `${c.number}, ${c.id}: its text is another one now. ${AGAIN}`);
});

test('every chapter opens on the left, every block lies on one leaf, and every page is found again by its address', () => {
  const list = chapters(), { pages, total, pageAt, addressOf, pageOf, own, of } = bind(list, LEAVES);
  assert.equal(total % 2, 0); assert.deepEqual([pages[1].type, pages[2].type, list[0].first], ['title', 'contents', 3]);
  for (const c of list) {
    assert.equal(c.first % 2, 1, c.id); const { cuts, starts, anchors } = LEAVES[c.id]; assert.equal(cuts[0], 0); for (let i = 1; i < cuts.length; i++) assert.ok(cuts[i] > cuts[i - 1], c.id);
    for (const [id, b] of Object.entries(starts)) { assert.equal(pageAt(`${c.id}#${id}`), pageOf(c, id), `${c.id}#${id}`); assert.ok(b < cuts.at(-1)); assert.ok(own(pageOf(c, id)).includes(id)); assert.equal(of(c, id)[0], pageOf(c, id)); }
    for (const [id, leaf] of Object.entries(anchors)) assert.ok(leaf >= 0 && leaf < cuts.length - 1, `${c.id}#${id}`);
  }
  for (let n = 1; n <= total; n++) assert.equal(pageAt(addressOf(n)), n, addressOf(n));
  assert.equal(new Set(Array.from({ length: total }, (_, i) => addressOf(i + 1))).size, total);
  assert.deepEqual([pageAt(''), pageAt('gone'), pageAt('gone#a/2')], [0, 0, 0]);
});

test('an address holds in another edition and in the old book', () => {
  const list = () => [{ id: 'a', number: 1, part: 'x' }, { id: 'b', number: 2, part: 'y' }], first = { a: { cuts: [0, 2, 5, 9], starts: { run: 2, table: 6 }, anchors: { run: 1, table: 2, sign: 2 } }, b: { cuts: [0, 4], starts: {}, anchors: {} } };
  const own = list(), now = bind(own, first); assert.deepEqual(now.pages.slice(3).map(p => p.type ?? `${p.c.id}${p.start}`), ['a0', 'a2', 'a5', 'review', 'b0', 'review']);
  assert.deepEqual([3, 4, 5, 6, 7, 8].map(now.addressOf), ['a', 'a#run', 'a#run/3', 'a#/end', 'b', 'b#/end']); assert.deepEqual(now.first, [3, 7]);
  assert.deepEqual(['a', 'a#run', 'a#run/3', 'a#run/4', 'a#table', 'a#sign', 'a#run/3.2+1', 'a#gone', 'a#/end', 'title', 'contents'].map(now.pageAt), [3, 4, 5, 5, 5, 5, 4, 3, 6, 1, 2]);
  /* Two blocks came in before «run», and the leaves are cut elsewhere: block 3 of «run» is found where it lies now. */
  const later = bind(list(), { ...first, a: { cuts: [0, 4, 6, 8, 11], starts: { run: 4, table: 8 }, anchors: { run: 1, table: 3 } } }); assert.deepEqual([later.pageAt('a#run/3'), later.pageAt('a#run'), later.pageAt('a#table')], [5, 4, 6]);
  assert.deepEqual([now.own(5), now.of(own[0], 'run'), now.of(own[0], 'table')], [['run', 'table'], [4, 5], [5]], 'a page on which two sections meet belongs to both');
  /* A chapter nobody has counted yet is one long leaf, and not nothing. */
  const raw = bind(list(), {}); assert.deepEqual([raw.total, raw.pages[3].end], [6, Infinity]);
});

test('ribbons can be taken off again, pages only grow, and two saves join', () => {
  const book = () => save.course('k25').book; delete save.course('k25').book;
  keep.mark(['a#run', 'b']); keep.mark(['b']); assert.deepEqual([keep.marks(), book().marks.n], [['b'], 2]);
  keep.turn('a#run/3'); keep.turn('a'); assert.deepEqual([keep.turned('a#run/3'), keep.turned('a'), keep.turned('a#run'), book().pages], [true, true, false, { a: { 'run/3': 1, 0: 1 } }]);
  const other = JSON.parse(save.text()); other.courses.k25.book = { at: 'b', marks: { n: 1, text: '["c"]' }, pages: { a: { run: 1 } } }; assert.ok(save.merge(JSON.stringify(other)).ok);
  assert.deepEqual(keep.marks(), ['b'], 'the one that was changed more often'); assert.ok(keep.turned('a#run') && keep.turned('a#run/3'));
  book().marks.text = '{'; assert.deepEqual(keep.marks(), []); delete save.course('k25').book;
});
