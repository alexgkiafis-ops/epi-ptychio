/* What there is to know about the cable car without a picture (cable.js makes it happen, test/mountain-cable.test.js reads it in Node): what he takes hold of next, where the lanterns of the ladder stand,
   what he writes on its board, and the word he is wrong on as a drawing: what would hang on the rope then, over the places 3, 2, 1.

     HEAVY              so many weights go onto the rope at most. With more of them no row could balance any more, because it holds 8
     next(row, even)    → 'shelfB' 'shelfA' 'unhook', or null: nothing is missing. even: he knows by now that a cabin has to come to the ladder, so it takes three of each
     lanterns(row)      → [ids] the circles of LADDER where a lantern stands after this word

     SIGNS              the four signs of the board, as they stand on the buttons       MOST   so many of them are the most he can write
     signs(text)        → the text as a list of them        may(text, sign)
     add(text, sign)    back(text)       fits(text)   what may stand there: whatever else has been remembered is left out
     due(text)          the sign that comes next in the right answer, 'back' if the last one has to go first, 'send' when all of it stands there
     sketch(word)       → { w, h, shapes: [{ d: [[x, y]…], fill?, ink?, line?, dash?, open? }…], letters: [{ text, x, y, size, ink }…] }, y goes down: the rope, and on it every letter as the thing it is, the last
                        one on the right, over the numbers 3, 2, 1, and the ladder at 3. '': nothing hangs there. null: what is asked for, a cabin at the ladder, two of anything after it, and before it as
                        many as one likes. Whoever draws it scales it */
import { read, spread } from '../land/crowd.js';
import { LADDER } from './play.js';

/* ---------- The rope ---------- */
export const HEAVY = 4;
export function next(row, even) {
  const n = [...row].filter(c => c === 'b').length, k = row.length - n, least = even ? 3 : 2;
  if (/ab/.test(row) || k > n || k && n < least || n > HEAVY) return 'unhook';
  return n < least ? 'shelfB' : k < n ? 'shelfA' : null;
}
export const lanterns = row => [...row].reduce((at, letter) => read(LADDER.moves, at, letter).lights, spread(LADDER.moves, LADDER.start));

/* ---------- The board of the ladder ---------- */
export const SIGNS = ['a', 'b', '(a ∪ b)', '*'], MOST = 9;
const ANSWER = ['(a ∪ b)', '*', 'a', '(a ∪ b)', '(a ∪ b)'];
export const signs = text => text.match(/\(a ∪ b\)|[ab*]/g) ?? [];
export const may = (text, sign) => SIGNS.includes(sign) && signs(text).length < MOST, add = (text, sign) => may(text, sign) ? text + sign : text, back = text => signs(text).slice(0, -1).join('');
export const fits = text => signs(text ?? '').slice(0, MOST).join('');
export function due(text) {
  const has = signs(text), i = has.findIndex((s, k) => s !== ANSWER[k]);
  return i >= 0 ? 'back' : ANSWER[has.length] ?? 'send';
}

/* ---------- The word he is wrong on ---------- */
/* One place is 1 wide. A cabin and a weight look as they do on the deck: red with a cream roof, black iron with a band. */
const INK = '#2a1a28', CREAM = '#fff6e2', RED = '#d8352a', IRON = '#4a4058', BAND = '#e0a23c', ROPE = .2, TOP = .55, FOOT = 1.42, WIDE = 3.4;
const bar = (x0, x1, y0, y1, fill, more) => ({ d: [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], fill, ...more });
export function sketch(word) {
  const letters = [...word ?? '…a??'], n = Math.max(3, letters.length), w = Math.max(WIDE, n + .4), at = k => w - .7 - (k - 1), shapes = [], text = [];   /* at(k): the k-th place from the end */
  shapes.push({ d: [[.1, ROPE], [w - .1, ROPE]], ink: CREAM, line: .07, open: true });
  /* the ladder leads up to place 3, whatever hangs there */
  const x3 = at(3); for (let i = 0; i < 3; i++) shapes.push(bar(x3 - .3, x3 + .3, 1.52 + i * .12, 1.58 + i * .12, CREAM)); shapes.push(...[-1, 1].map(s => ({ d: [[x3 + s * .27, 1.47], [x3 + s * .27, 1.9]], ink: CREAM, line: .06, open: true })));
  letters.forEach((c, i) => {
    const x = at(letters.length - i); if (c === '…') return void text.push({ text: c, x, y: .9, size: .7, ink: CREAM });
    shapes.push({ d: [[x, ROPE], [x, TOP]], ink: CREAM, line: .045, open: true });
    if (c === '?') shapes.push({ d: [[x - .34, TOP], [x + .34, TOP], [x + .34, FOOT], [x - .34, FOOT]], ink: CREAM, line: .05, dash: .14 });
    else if (c === 'a') shapes.push(bar(x - .36, x + .36, .68, FOOT, RED, { ink: INK, line: .05 }), bar(x - .42, x + .42, TOP, .7, CREAM, { ink: INK, line: .05 }));
    else shapes.push({ d: [[x - .16, TOP], [x + .16, TOP], [x + .36, FOOT], [x - .36, FOOT]], fill: IRON, ink: CREAM, line: .04 }, { d: [[x - .318, 1.22], [x + .318, 1.22], [x + .34, 1.32], [x - .34, 1.32]], fill: BAND });
    text.push({ text: c, x, y: c === 'b' ? .95 : 1.04, size: .62, ink: '#fff' });
  });
  for (let k = 1; k <= 3; k++) text.push({ text: String(k), x: at(k), y: 2.16, size: .5, ink: k === 3 ? '#ffd21f' : CREAM });
  return { w, h: 2.4, shapes, letters: text };
}
