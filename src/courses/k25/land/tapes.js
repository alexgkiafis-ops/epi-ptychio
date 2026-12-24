/* A Turing machine as a word on a ribbon, and one that runs on a tape. No picture, for reel.js, punch.js, twin.js and for the tests (test/land-tower.test.js).
   A machine is that of src/theory/turing.js: { symbols, states, start, halts, moves: [[q, a, p, b]…] }.

     code(machine) → { states: { s: 'q00', … }, symbols: { '⊔': 'a000', '▷': 'a001', '←': 'a010', '→': 'a011', a: 'a100', … }, pieces: ['(q00, a000, q01, a011)', …],
                       parts: [['q00', 'a000', 'q01', 'a011'], …], text, key: 's: q00 · q: q01 · …' }
                       as in slides 10, pages 4 and 5: the start is 0, the others follow, and the last number of all is kept for the halting state, also when
                       the machine has none. One piece for each move, in the order of machine.moves
     rule([q, a, p, b]) → 'δ(s, ⊔) = (q, →)'          how the table writes a move
     line(machine, state, symbol) → the index of its move, or -1
     createRun(machine, word, { after }) → a tape that runs: { state, tape: [signs], head, steps, line, next, halted, stuck, step() }
                       line: the move that was just made, next: the one that comes, -1 if none. halted: it stands in a halting state. stuck: no move for this.
                       step() → true, or false when there was nothing to do. after: so many steps are made at once
     view({ head, first }, cells) → which square of the tape is the first in the window, so that the head stays in it: it rolls to the third square
                       from the end, and from there the tape slides under it */
import { begin, step } from '../../../theory/turing.js';

const bin = (n, wide) => n.toString(2).padStart(wide, '0');

export function code(machine) {
  const { states, symbols, start, halts, moves } = machine;
  const live = [start, ...states.filter(q => q !== start && !halts.includes(q))], end = states.filter(q => halts.includes(q) && q !== start);
  const n = live.length + Math.max(1, end.length), wide = Math.max(1, Math.ceil(Math.log2(n))), top = 2 ** wide;
  const q = Object.fromEntries([...live.map((id, i) => [id, 'q' + bin(i, wide)]), ...end.map((id, i) => [id, 'q' + bin(top - end.length + i, wide)])]);
  const signs = ['⊔', '▷', '←', '→', ...symbols.filter(s => !'⊔▷←→'.includes(s))], deep = Math.ceil(Math.log2(signs.length));
  const a = Object.fromEntries(signs.map((s, i) => [s, 'a' + bin(i, deep)]));
  const parts = moves.map(([p, s, r, b]) => [q[p], a[s], q[r], a[b]]), pieces = parts.map(p => `(${p.join(', ')})`);
  return { states: q, symbols: a, parts, pieces, text: pieces.join(', '), key: [...Object.entries(q), ...Object.entries(a)].map(([k, v]) => `${k}: ${v}`).join(' · ') };
}

export const rule = ([q, a, p, b]) => `δ(${q}, ${a}) = (${p}, ${b})`;
export const line = (machine, state, symbol) => machine.moves.findIndex(([q, a]) => q === state && a === symbol);

export function createRun(machine, word = '', { after = 0 } = {}) {
  let c = begin(machine, word), steps = 0, last = -1;
  const at = () => [...c.tape][c.head] ?? '⊔', next = () => machine.halts.includes(c.state) ? -1 : line(machine, c.state, at());
  const run = {
    machine, word,
    get state() { return c.state; }, get head() { return c.head; }, get steps() { return steps; }, get line() { return last; }, get next() { return next(); },
    get tape() { const t = [...c.tape]; while (t.length <= c.head) t.push('⊔'); return t; },
    get halted() { return machine.halts.includes(c.state); }, get stuck() { return !run.halted && next() < 0; },
    step() {
      const to = next(), then = to < 0 ? null : step(machine, c);
      if (!then) return false;
      last = to; c = then; steps++;
      return true;
    }
  };
  while (steps < after && run.step());
  return run;
}

export function view({ head, first }, cells) {
  if (head > first + cells - 3) return head - cells + 3;
  if (head < first + 1) return Math.max(0, head - 1);
  return first;
}
