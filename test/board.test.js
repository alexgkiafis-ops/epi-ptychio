/* The blackboard of Κ25 (src/courses/k25/class/board.js): what is chalked on it, whether it can be read from the door, and that nothing is over
   anything else. With a pen that only remembers. How it looks needs a browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, GRID, chalk } from '../src/courses/k25/class/board.js';
import { plan } from '../src/courses/k25/class/plan.js';

/** A pen that only remembers. A letter of the game is about half as wide as its line is high. */
function noted(what) {
  const texts = [], pen = { text(words, x, y, { size = .3, align = 'centre', wide = 0, wrap = 0 } = {}) {
    let lines = String(words).split('\n');
    if (wrap) lines = lines.flatMap(l => { const n = Math.ceil(l.length * size * .47 / wrap); return Array(n).fill('x'.repeat(Math.ceil(l.length / n))); });
    const long = Math.max(...lines.map(l => l.replace(/_/g, '').length)) * .47;
    if (wide) size = Math.min(size, wide / long);
    const w = long * size, h = (lines.length - 1) * size * 1.08 + size * .8, x0 = x - (align === 'left' ? 0 : align === 'right' ? w : w / 2);
    texts.push({ words, size, x0, x1: x0 + w, y0: y - h / 2, y1: y + h / 2 });
    return { w, h, size };
  }, line() {}, ring() {}, arrow() {}, box() {} };
  chalk(pen, what);
  return texts;
}
const SHEETS = [...Array(13).keys()].flatMap(n => [{ n }, { n, filled: ['1α'], plan: plan() }]);

test('on the board nothing is chalked over anything else, and nothing over its edge', () => {
  for (const what of SHEETS) {
    const all = noted(what), name = `with ${what.n} desks${what.plan ? ' and the sheet' : ''}`;
    for (const t of all) assert.ok(t.x0 > .1 && t.x1 < BOARD.x * 2 - .1 && t.y0 > .04 && t.y1 < BOARD.y1 - BOARD.y0 - .04, `${name}: «${t.words}» is on the board`);
    for (const a of all) for (const b of all) if (a !== b) assert.ok(a.x0 >= b.x1 - .01 || a.x1 <= b.x0 + .01 || a.y0 >= b.y1 - .01 || a.y1 <= b.y0 + .01, `${name}: «${a.words}» and «${b.words}»`);
  }
});

test('whatever matters on the board can be read by whoever comes in, at the pixels everybody has', () => {
  /* From the camera in the doorway to the wall, 360 lines, 55 degrees: a line has to be ten pixels high. The machine and its boxes are for whoever stands in the middle */
  const pixels = (size, far) => size * 360 / (2 * Math.tan(27.5 * Math.PI / 180) * far);
  for (const what of SHEETS) {
    const all = noted(what), size = text => all.find(t => text.test(t.words)).size;
    assert.ok(pixels(size(/^\d+$/), 9.5) > 20, 'the count');
    for (const t of [/ΠΑΡΟΝΤΑ/, /Το μάθημα/, ...what.plan ? [] : [/ΕΞΕΤΑΣΗ/]]) assert.ok(pixels(size(t), 9.5) > (what.plan ? 8.5 : 9), `${t} with ${what.n}`);
    if (what.plan) for (const t of [/^1α$/, /^q_0$/, /^a$/, /ΕΞΕΤΑΣΗ/]) assert.ok(pixels(size(t), 7) > 9, `${t}`);
  }
});

test('the machine stands under the question it answers, and the pass mark is nobody\'s arrow', () => {
  const p = plan(), mark = GRID.june + 50 * GRID.point, start = p.nodes.find(n => n.start), xs = p.nodes.map(n => GRID.x(n.x));
  assert.ok(Math.abs(GRID.x(start.x) - mark) > .14, 'the arrow that comes from nowhere is not the mark going on');
  assert.ok(Math.min(...xs) - GRID.r >= GRID.june - .02 && Math.max(...xs) + GRID.r <= GRID.june + 100 * GRID.point, 'as wide as its row of boxes');
  assert.ok(GRID.y - GRID.r - .24 >= GRID.tick - .001 && GRID.y + GRID.r < BOARD.y1 - BOARD.y0 - .1, 'below the mark, and on the board');
});
