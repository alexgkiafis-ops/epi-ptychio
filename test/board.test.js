/* The blackboard of Κ25 (src/courses/k25/class/board.js): what is chalked on it, whether it can be read from the door, and that nothing is over
   anything else. With a pen that only remembers. How it looks needs a browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOARD, GRID, LAMP, SKETCH, WORDS, chalk } from '../src/courses/k25/class/board.js';
import { circle, covered, createAnswer, letters } from '../src/courses/k25/class/answer.js';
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
const HIS = { strokes: [], said: WORDS.text.length, lit: true };
const SHEETS = [{}, { drawn: 0 }, { filled: ['1α'], plan: plan() }, { answer: HIS }, { answer: HIS, filled: ['1α'], plan: plan() }];

test('on the board nothing is chalked over anything else, and nothing over its edge', () => {
  for (const what of SHEETS) {
    const all = noted(what), name = `${what.answer ? 'answered' : 'asked'}${what.plan ? ', with the sheet' : ''}`;
    for (const t of all) assert.ok(t.x0 > .1 && t.x1 < BOARD.x * 2 - .1 && t.y0 > .04 && t.y1 < BOARD.y1 - BOARD.y0 - .04, `${name}: «${t.words}» is on the board`);
    for (const a of all) for (const b of all) if (a !== b) assert.ok(a.x0 >= b.x1 - .01 || a.x1 <= b.x0 + .01 || a.y0 >= b.y1 - .01 || a.y1 <= b.y0 + .01, `${name}: «${a.words}» and «${b.words}»`);
  }
});

test('no letter of the machine is struck through by a line, neither by the long one of the lecture nor by the boxes over it', () => {
  const p = plan(), level = SKETCH.line.map(q => q[1]), all = noted({ filled: ['1α'], plan: p }).filter(t => /^(a|b|a, b)$/.test(t.words));
  assert.equal(all.length, p.edges.length);
  /* a small letter is half as high as its line and sits low in it, one with a stem reaches up to its top */
  for (const { words, size, y0, y1 } of all) { const mid = (y0 + y1) / 2; assert.ok(mid + size * .36 < Math.min(...level) - .03, `«${words}» stands clear of the long line`); assert.ok(mid - size * .36 > GRID.row[1] + .02, `«${words}» stands clear of the boxes`); }
});

test('whatever matters on the board can be read by whoever comes in, at the pixels everybody has', () => {
  /* From the camera behind whoever has just come in, seven metres from the wall, 360 lines, 55 degrees: a line has to be ten pixels high. The machine and its boxes are for whoever stands in the middle */
  const pixels = (size, far) => size * 360 / (2 * Math.tan(27.5 * Math.PI / 180) * far);
  for (const what of SHEETS) {
    const all = noted(what), size = text => all.find(t => text.test(t.words)).size;
    assert.ok(!all.some(t => /ΘΡΑΝ|ΠΑΡΟΝ/.test(t.words)), 'nothing is counted on it');
    for (const t of [/^Κ25$/, ...what.drawn === 0 ? [] : [/Υπάρχει/], ...what.plan ? [] : [/ΕΞΕΤΑΣΗ/]]) assert.ok(pixels(size(t), 7) > 9, `${t}`);
    if (what.plan) for (const t of [/^1α$/, /^q_0$/, /^a$/]) assert.ok(pixels(size(t), 7) > 9, `${t}`);
  }
});

test('the machine stands under the question it answers, and the pass mark is nobody\'s arrow', () => {
  const p = plan(), mark = GRID.june + 50 * GRID.point, start = p.nodes.find(n => n.start), xs = p.nodes.map(n => GRID.x(n.x));
  assert.ok(Math.abs(GRID.x(start.x) - mark) > .14, 'the arrow that comes from nowhere is not the mark going on');
  assert.ok(Math.min(...xs) - GRID.r >= GRID.june - .02 && Math.max(...xs) + GRID.r <= GRID.june + 100 * GRID.point, 'as wide as its row of boxes');
  assert.ok(GRID.y - GRID.r - .24 >= GRID.tick - .001 && GRID.y + GRID.r < BOARD.y1 - BOARD.y0 - .1, 'below the mark, and on the board');
});

/* ---------- The answer, by hand (answer.js) ---------- */
test('there has always been room in the box for a third lamp, and he may draw it as he likes', () => {
  const xs = SKETCH.box.map(p => p[0]), foot = Math.max(...SKETCH.box.map(p => p[1])), [, no] = SKETCH.lamps;
  assert.ok(LAMP.x - LAMP.r > Math.min(...xs) && LAMP.x + LAMP.r < Math.max(...xs) && LAMP.y + LAMP.r < foot - .02 && LAMP.y - LAMP.r > no.y + no.r, 'inside the box, under the other two');
  assert.ok(WORDS.x + WORDS.w < Math.min(...xs) && Math.abs(WORDS.y - LAMP.y) < .05, 'and the words fit beside it');
  assert.equal(covered([]), 0); assert.ok(covered([circle(0, .5)]) > .4 && covered([circle(0, .5)]) < .6, 'half a lamp is half');
  assert.equal(covered([circle(0, .5), circle(1.5, 2.02)]), 1, 'in two strokes');
  const egg = Array.from({ length: 40 }, (_, i) => { const a = i / 39 * 6.4; return [LAMP.x + Math.cos(a) * .2, LAMP.y + Math.sin(a) * .11]; }); assert.ok(covered([egg]) > .9, 'an egg is a lamp');
  assert.equal(covered([[[LAMP.x, LAMP.y], [LAMP.x + .01, LAMP.y]]]), 0, 'a dot is none'); assert.ok(covered([[[LAMP.x - .2, LAMP.y], [LAMP.x + .2, LAMP.y]]]) < .2, 'nor is a line');
});
test('the letters come where the chalk goes, from the left, and none is skipped', () => {
  const all = WORDS.text.length, y = WORDS.y;
  assert.equal(letters(0, [WORDS.x, y], [WORDS.x + WORDS.w, y]), all, 'one sweep writes it all'); assert.equal(letters(0, [WORDS.x + WORDS.w, y], [WORDS.x + WORDS.w, y]), 0, 'a click at the end writes nothing');
  assert.equal(letters(0, [WORDS.x, y - .5], [WORDS.x + WORDS.w, y - .5]), 0, 'nor does chalk somewhere else');
  const half = letters(0, [WORDS.x, y], [WORDS.x + WORDS.w / 2, y]); assert.ok(half > 4 && half < 8); assert.equal(letters(half, [WORDS.x + WORDS.w / 2, y + .1], [WORDS.x + WORDS.w, y]), all, 'and he may lift his hand');
});
test('with E held down it is drawn and written too, and nothing happens before he does something', () => {
  const steps = [], shown = [], keys = []; let given = null;
  const a = createAnswer({ keys: m => keys.push(m) }, { point: () => null, shown: s => shown.push(s), step: s => steps.push(s), done: s => { given = s; } });
  a.begin(() => {}); assert.deepEqual([steps, shown.at(-1).guide], [['lamp'], 'lamp']);
  const run = secs => { for (let t = 0; t < secs; t += 1 / 60) a.update(1 / 60); };
  run(2); assert.equal(covered(shown.at(-1).strokes), 0, 'nothing is drawn for him');
  keys.at(-1).KeyE.down(); run(.6); keys.at(-1).KeyE.up(); run(1); assert.ok(covered(shown.at(-1).strokes) > .15 && steps.length === 1); keys.at(-1).KeyE.down(); run(2.4); keys.at(-1).KeyE.up();
  assert.deepEqual(steps, ['lamp', 'words']); run(1); assert.equal(shown.at(-1).said, 0); keys.at(-1).KeyE.down(); run(2.4);
  assert.ok(given && covered(given) > .85 && !a.on && keys.at(-1) === null); assert.deepEqual([shown.at(-1).said, shown.at(-1).lit, shown.at(-1).guide], [WORDS.text.length, true, null]); assert.ok(JSON.stringify(given).length < 2500, 'little enough to keep');
});
