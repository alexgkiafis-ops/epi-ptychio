/* The machine of question 1(α) of June 2026 as it is chalked on the board: three circles in a row, so that no arrow crosses another. It is the one
   the player has built at the tolls of the coast (TOLLS in ../coast/play.js). No picture here, so the tests can check it.

     plan(machine) → { nodes: [{ id, name, x, q, start, final }], edges: [{ from, to, letter, x0, x1, bend, side, both }], all }
       x: 0 to 360, the middle of the circle   q: 'q0' for the start, then as they are met, b before a   bend: −1 over, 1 under, 0 straight
       side: which side of its circle a loop leans to   both: this arrow back to itself stands for all the letters */
import { TOLLS } from '../coast/play.js';

const AT = { alarm: 60, locked: 180, open: 300 };

export function plan({ alphabet, states, start, finals, moves } = TOLLS) {
  const order = [start], to = (p, u) => moves.find(m => m[0] === p && m[1] === u)[2];
  for (const p of order) for (const u of [...alphabet].reverse()) if (!order.includes(to(p, u))) order.push(to(p, u));
  const nodes = order.map((id, i) => ({ id, name: states.find(s => s.id === id).name, x: AT[id], q: 'q' + i, start: id === start, final: finals.includes(id) }));
  const all = moves.map(([from, letter, end]) => {
    const back = from !== end && moves.some(m => m[0] === end && m[2] === from);
    return { from, to: end, letter, x0: AT[from], x1: AT[end], bend: back ? AT[end] > AT[from] ? -1 : 1 : 0, side: from === end ? letter === 'a' ? -1 : 1 : 0, both: false };
  });
  /* Two arrows from a circle back to itself are one arrow with two letters. */
  for (const n of nodes) { const own = all.filter(e => e.from === n.id && e.to === n.id); if (own.length === alphabet.length) own[0].both = true; else if (own.length) own[0].side = 0; }
  return { nodes, edges: all.filter(e => !(e.from === e.to && !e.both && all.some(o => o.both && o.from === e.from))), all };
}
