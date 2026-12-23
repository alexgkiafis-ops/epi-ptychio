/* The mind of the newcomer as it is drawn on paper and on the board: three circles in a row, so that no arrow crosses another.
   Whatever the player built, it opens for every word it should, so it is this machine: at most two discs have changed places, and
   with them their names (roles() in ../doors/mind.js). No picture here, so the tests can check it against the door itself.

     plan(door) → { nodes: [{ id, name, x, q, start, final }], edges: [{ from, to, letter, x0, x1, bend, side, both }] }
       x: 0 to 360, the middle of the circle   q: 'q0' for the start, then as they are met, a before b   bend: −1 over, 1 under, 0 straight
       side: which side of its circle a loop leans to   both: this arrow back to itself stands for all the letters
     asks(plan) → { start, finals, letters }   what the player fills in on the sheet
     shown(clean, helped) → ids of skills, for game.won: what the sheet has shown a second time. clean: { start, keys, letters }, true where
       everything of that kind was put in its place at the first try. What slid to its place by itself shows nothing, and is no loss
       either: one press does not tell a mistake from curiosity. The skills of question 1(α) itself are never among them: the player found
       the arrows and the keys, not the states, and Argyris says so */
import { DOORS } from '../doors/data.js';

const AT = { hurt: 60, quiet: 180, ready: 300 };

export function plan(door = DOORS.neos) {
  const order = [door.start], to = (p, u) => door.bridges.find(b => b[0] === p && b[1] === u)[2], x = id => AT[id];
  for (const p of order) for (const u of [...door.alphabet].reverse()) if (!order.includes(to(p, u))) order.push(to(p, u));
  const nodes = order.map((id, i) => ({ id, name: door.moods.find(m => m.id === id).name, x: x(id), q: 'q' + i, start: id === door.start, final: door.keys.includes(id) }));
  const edges = door.bridges.map(([from, letter, end]) => {
    const back = from !== end && door.bridges.some(b => b[0] === end && b[2] === from);
    return { from, to: end, letter, x0: x(from), x1: x(end), bend: back ? x(end) > x(from) ? -1 : 1 : 0, side: from === end ? letter === 'a' ? -1 : 1 : 0, both: false };
  });
  /* Two arrows from a circle back to itself are one arrow with two letters. */
  for (const n of nodes) { const own = edges.filter(e => e.from === n.id && e.to === n.id); if (own.length === door.alphabet.length) own[0].both = true; else if (own.length) own[0].side = 0; }
  return { nodes, edges: edges.filter(e => !(e.from === e.to && !e.both && edges.some(o => o.both && o.from === e.from))), all: edges };
}

/** What the player fills in: where it wakes up, where it opens, and the letters of two arrows. */
export const asks = p => ({
  start: p.nodes.find(n => n.start).id, finals: p.nodes.filter(n => n.final).map(n => n.id),
  letters: [p.edges.find(e => e.bend === 0 && e.from !== e.to), p.edges.find(e => e.from === e.to && !e.both)]
});

/** Where a run begins and which arrow a letter takes is running the machine. Where it opens is what its states mean, and one of those
    is where it wakes up: so it opens for the word without letters. helped: somebody else found the states, as in the head (../doors/data.js). */
export const shown = ({ start, keys, letters }, helped = false) => [...start && letters ? ['dfa-run'] : [], ...keys ? ['empty-word', ...helped ? [] : ['dfa-state-meaning']] : []];
