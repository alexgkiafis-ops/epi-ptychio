/* The blackboard of classroom Κ25: what is chalked on it and where. It is really written on it (src/engine/writing.js), so it is read
   as anything on a wall is read: whatever matters is large enough for that from the door, on a computer and on a phone, and
   the rest is for whoever walks up to it. All in metres from its top left corner.

     BOARD                         the board in the room: x half its width, y0 and y1 its foot and its top over the floor
     SKETCH                        what the professor draws in his lecture, one thing after the other (docs/world.md): { line, box, lamps, circles }.
                                   They are places of the country: the edge of the mountains, the Tower, its two lamps. eyes.js draws the same strokes
                                   again on the inside of the eyelids, and there they fall on the real things
     DRAWN                         how many things that is, with the question: chalk(pen, { drawn }) goes from 0 to DRAWN, and in between a thing is half drawn
     GRID                          the sheet of June on it: june where its row of boxes begins, point the width of one point, row its top and
                                   its foot, tick how far down the pass mark goes. x(v) of a circle of plan(), y and r of all of them
     LAMP                          the third lamp, which only the player draws, at the end (answer.js): { x, y, r }. There has always been room for it under the other two
     WORDS                         what he writes beside it: { text, x, y, size, w }, x where it begins, w how wide it comes out
     chalk(pen, { drawn, filled, plan, answer })   top left the name of the lecture. plan: the sheet has been written, so its machine is there in place of the two circles,
                                   and filled: its boxes. answer: what he has written himself: { strokes: [[[x, y]…]…], said: how many letters, lit,
                                   guide: 'lamp' | 'words' | null: the pale marks he goes over */
import { TEXT } from './lines.js';
import { EXAM, HEADING, JUNE, QUESTION } from './seats.js';

export const BOARD = { x: 3, y0: .86, y1: 2.42 };
export const CHALK = '#f4f2e4', YELLOW = '#ffe07a', PALE = '#a8c2a8';
export const GRID = { june: 3.42, point: .0242, row: [.1, .34], tick: .43, x: v => 3.62 + (v - 60) * .0071, y: .9, r: .19 };

const LEVEL = 1.2;
export const SKETCH = {
  line: [[.12, LEVEL + .005], [1.5, LEVEL - .006], [3, LEVEL + .004], [4.6, LEVEL - .004], [5.88, LEVEL]],
  box: [[2.62, LEVEL], [2.61, .7], [2.625, .14], [2.86, .13], [3.11, .14], [3.12, .7], [3.115, LEVEL]],
  lamps: [{ x: 2.865, y: .325, r: .15, text: 'ΝΑΙ' }, { x: 2.865, y: .66, r: .15, text: 'ΟΧΙ' }],
  circles: [{ x: 4.05, y: .84, r: .23 }, { x: 5.25, y: .84, r: .23 }]
};
export const LAMP = { x: 2.865, y: .995, r: .15 }, WORDS = { text: 'ΔΕΝ ΓΝΩΡΙΖΩ', x: .92, y: .985, size: .31, w: 1.6 };
export const DRAWN = 5;
/** The first part of a stroke, k from 0 to 1 of its length. */
export function part(points, k) {
  if (k >= 1) return points;
  const long = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1])), out = [points[0]];
  let left = k * long.reduce((a, b) => a + b);
  for (let i = 0; i < long.length && left > 0; i++) { const u = Math.min(1, left / long[i]), [x, y] = points[i], [a, b] = points[i + 1]; out.push([x + (a - x) * u, y + (b - y) * u]); left -= long[i]; }
  return out;
}

export function chalk(pen, { drawn = DRAWN, filled = [], plan = null, answer = null }) {
  const { text, line } = pen;
  /* which lecture this is, as it stood there before anybody came in */
  text(HEADING.code, .16, .24, { size: .36, align: 'left' });
  text(HEADING.name, .16, .55, { size: .2, align: 'left' });
  line([[.16, .7], [1, .692], [1.88, .704]], { line: .022, ink: PALE });
  sketch(pen, drawn, plan);
  const words = QUESTION.split(' '), said = words.slice(0, Math.round(words.length * Math.max(0, Math.min(1, drawn - 4)))).join(' ');
  if (said) text(said, .3, 1.39, { size: .222, align: 'left', wide: 5.5 * said.length / QUESTION.length, ink: YELLOW });
  if (answer) own(pen, answer);
  if (!plan) return void text(EXAM.replace(', ', ',\n'), 4.65, .26, { size: .19, ink: PALE });
  june(pen, filled); machine(pen, plan);
}

/** One thing for each line of the lecture. */
function sketch({ text, line, ring, arrow }, drawn, plan) {
  const { line: level, box, lamps, circles: [a, b] } = SKETCH, k = i => Math.max(0, Math.min(1, drawn - i));
  if (k(0)) line(part(level, k(0)), { line: .03 });
  if (k(1)) line(part(box, k(1)), { line: .03 });
  lamps.forEach((l, i) => { if (k(2) > i * .5) { ring(l.x, l.y, l.r, { line: .024 }); text(l.text, l.x, l.y, { size: .13 }); } });
  if (plan || !k(3)) return;
  ring(a.x, a.y, a.r, { line: .028 });
  if (k(3) > .35) ring(b.x, b.y, b.r, { line: .028 });
  if (k(3) > .7) arrow([[a.x + a.r + .03, a.y], [b.x - b.r - .03, b.y]], { line: .028, tip: .13 });
}

/** The answer, in the player's own hand and in his yellow. */
function own({ text, line, ring }, { strokes = [], said = 0, lit = false, guide = null }) {
  const { x, y, r } = LAMP, w = WORDS;
  if (guide === 'lamp') ring(x, y, r, { line: .016, ink: PALE, dash: [.03, .034] });
  if (lit) ring(x, y, r * .94, { line: 0, fill: 'rgba(255,224,122,.34)' });
  for (const s of strokes) line(s, { line: .028, ink: YELLOW });
  if (guide === 'words') text(w.text, w.x, w.y, { size: w.size, align: 'left', ink: 'rgba(168,194,168,.42)' });
  if (said) text(w.text.slice(0, said), w.x, w.y, { size: w.size, align: 'left', ink: YELLOW });
}

/** The questions of June in a row, as wide as their points, and where half of them ends. */
function june({ text, line, box }, filled) {
  const [top, foot] = GRID.row;
  let x = GRID.june;
  for (const [name, points] of JUNE) {
    const w = points * GRID.point, done = filled.includes(name);
    box(x, top, w, foot - top, { line: .016, ink: CHALK, fill: done ? CHALK : undefined });
    text(name, x + w / 2, (top + foot) / 2, { size: .21, wide: w * .86, ink: done ? '#24493a' : CHALK });
    x += w;
  }
  x = GRID.june + 50 * GRID.point;
  line([[x, top - .03], [x, GRID.tick]], { line: .024, ink: YELLOW });
  text(TEXT.pass, x + .04, GRID.tick - .02, { size: .13, align: 'left', ink: YELLOW });
}

/** Where the letter of an arrow stands. A loop has it on top, an arrow that bends on the outside: over the long line of the lecture, which goes on right below it. */
export const letterAt = e => e.from === e.to ? [GRID.x(e.x0) + e.side * .03, GRID.y - GRID.r - .265] : [(GRID.x(e.x0) + GRID.x(e.x1)) / 2, GRID.y + (e.bend > 0 ? .185 : e.bend < 0 ? -.17 : -.12)];

/** The machine of the player, as an exam wants it: under the question it is the answer to. */
function machine({ text, ring, arrow, line: stroke }, { nodes, edges }) {
  const { x: X, y, r } = GRID, line = .02;
  for (const n of nodes) {
    ring(X(n.x), y, r, { line, ink: YELLOW }); if (n.final) ring(X(n.x), y, r - .045, { line: .014, ink: YELLOW });
    /* The slides mark the start with a > that touches the circle. Straight from the left an arrow is in its way, so it stands higher. */
    if (n.start) { const x = X(n.x) - r * .6, h = y - r * .84; stroke([[x - .13, h - .085], [x, h], [x - .13, h + .085]], { line: .026, ink: YELLOW }); }
    text(n.q.replace(/(\d)/, '_$1'), X(n.x), y, { size: .2 });
  }
  for (const e of edges) {
    const a = X(e.x0), b = X(e.x1), d = Math.sign(b - a), up = e.bend * .055, foot = Math.sqrt(r * r - up * up);
    if (d) arrow([[a + d * foot, y + up], [b - d * (foot + .01), y + up]], { line, ink: YELLOW, tip: .1 });
    else arrow(Array.from({ length: 15 }, (_, i) => { const q = Math.PI * (.86 + i / 14 * 1.28); return [a + e.side * .03 + Math.cos(q) * .1, y - r - .06 + Math.sin(q) * .12]; }), { line, ink: YELLOW, tip: .09 });
    text(e.both ? 'a, b' : e.letter, ...letterAt(e), { size: .21, ink: YELLOW });
  }
}
