/* The blackboard of classroom Κ25: what is chalked on it and where. It is really written on it (src/engine/writing.js), so it is read
   as anything on a wall is read: whatever matters is large enough for that from the door, on a computer and on a phone, and
   the rest is for whoever walks up to it. All in metres from its top left corner.

     BOARD                         the board in the room: x half its width, y0 and y1 its foot and its top over the floor
     GRID                          the sheet of June on it: june where its row of boxes begins, point the width of one point, row its top and
                                   its foot, tick how far down the pass mark goes. x(v) of a circle of plan(), y and r of all of them
     chalk(pen, { n, filled, plan })   n desks are back. plan: the sheet has been written, so its machine is there, and filled: its boxes */
import { TEXT } from './lines.js';
import { EXAM, JUNE, board } from './seats.js';

export const BOARD = { x: 3, y0: .86, y1: 2.42 };
export const CHALK = '#f4f2e4', YELLOW = '#ffe07a', PALE = '#a8c2a8';
export const GRID = { june: 3.42, point: .0242, row: [.4, .66], tick: .76, x: v => 3.62 + (v - 60) * .0071, y: 1.2, r: .19 };

export function chalk(pen, { n, filled = [], plan = null }) {
  const t = board(n), { text, line } = pen;
  /* how many are here, above the heads of the first row. Which room this is, everybody knows by now */
  text(t.count.join(' '), .16, .24, { size: .29, align: 'left', wide: 1.68 });
  text(String(t.tally), 1.32, .74, { size: .72, ink: YELLOW });
  text('Κ25', .18, .74, { size: .44, align: 'left' });
  line([[.18, .96], [.55, .965], [.94, .955]], { line: .02 }); line([[.2, 1], [.6, 1.005], [.88, 1]], { line: .014 });
  /* one stroke for each desk, the fifth across the other four */
  for (let i = 0; i < t.tally; i++) { const x = .2 + Math.floor(i / 5) * .42; if (i % 5 < 4) line([[x + (i % 5) * .075, 1.22 + (i * 3) % 2 * .012], [x + (i % 5) * .075 + .008, 1.4]], { line: .02 }); else line([[x - .05, 1.38], [x + .29, 1.25]], { line: .02 }); }
  /* what everybody waits for. The line under it is small on purpose, and the pigeon reads it aloud */
  const mid = plan ? 2.56 : 3.08, wide = plan ? 1.42 : 2.34;
  /* beside the machine there is less room, so a long sentence goes into more lines and not into smaller letters */
  if (plan && t.big.length > 2) text(t.big.join(' '), mid, .6, { size: .236, wrap: 1.46 }); else text(t.big.join('\n'), mid, plan ? .58 : .6, { size: plan ? .25 : t.big.length > 2 ? .335 : .44, wide });
  const small = text(t.small, mid, plan ? 1.36 : 1.34, { size: plan ? .1 : .13, wrap: wide * .8, ink: PALE });
  if (t.struck) for (const d of [-1, 1]) line([[mid - small.w / 2 - .03, 1.35 + d * small.size * .54], [mid, 1.34 + d * small.size * .54], [mid + small.w / 2 + .03, 1.355 + d * small.size * .54]], { line: .015 });
  line([[plan ? 3.31 : 4.32, .14], [plan ? 3.315 : 4.33, .8], [plan ? 3.305 : 4.32, 1.42]], { line: .014, ink: PALE });
  if (!plan) { text(EXAM.split(' ', 2).join('\n') + '\n' + EXAM.split(' ').slice(2).join(' '), 5.14, .6, { size: .335, wide: 1.5 }); return; }
  text(EXAM, (GRID.june + GRID.june + 100 * GRID.point) / 2, .22, { size: .25, wide: 100 * GRID.point });
  june(pen, filled); machine(pen, plan);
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
  text(TEXT.pass, x + .04, GRID.tick - .02, { size: .15, align: 'left', ink: YELLOW });
}

/** Where the letter of an arrow stands. A loop has it on top, an arrow that bends on the outside. */
export const letterAt = e => e.from === e.to ? [GRID.x(e.x0) + e.side * .03, GRID.y - GRID.r - .285] : [(GRID.x(e.x0) + GRID.x(e.x1)) / 2, GRID.y + (e.bend > 0 ? .2 : e.bend < 0 ? -.17 : -.12)];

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
