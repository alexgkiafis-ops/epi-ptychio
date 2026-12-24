/* The stack machines of the test place (index.js): the hoist, the machine of j = i + k, the hoist again with one plate to write, and the control of the load. */
import { createStacker } from '../land/stacker.js';

export const HOIST = { id: 'hoist', alphabet: ['a', 'b'], stack: ['a'], start: 'q_0', finals: ['q_0', 'q_1'], face: Math.PI, states: [{ id: 'q_0', name: 'Κατεβαίνει', x: 0, y: 14, loop: 0 }, { id: 'q_1', name: 'Ανεβαίνει', x: 6, y: 14, loop: 0 }], moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', 'b', 'a', 'q_1', ''], ['q_1', 'b', 'a', 'q_1', '']] };
const at = (m, x, z, o) => ({ ...m, ...o, states: (o.states ?? m.states).map(q => ({ ...q, x: q.x + x, y: q.y + z })) });
const four = ['q_0', 'q_1', 'q_2', 'q_3'];
export const SUM = { id: 'sum', alphabet: ['a', 'b', 'c'], stack: ['a', 'b'], start: 'q_0', finals: four, face: Math.PI, states: four.map((id, i) => ({ id, name: id, x: 20 + 6.5 * i, y: 14, loop: 0 })), moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', '', '', 'q_1', ''], ['q_1', 'b', 'a', 'q_1', ''], ['q_1', '', '', 'q_2', ''], ['q_2', 'b', '', 'q_2', 'b'], ['q_2', '', '', 'q_3', ''], ['q_3', 'c', 'b', 'q_3', '']] };

export function createFloors(game, scene, log) {
  const on = f => Object.fromEntries(['ready', 'press', 'back', 'step', 'end', 'wrong', 'stuck', 'cell', 'write'].map(k => [k, e => log.push([k, e])]).concat([['panel', () => game.panel(floors[f].panel())]]));
  const make = (id, m, o) => { const f = createStacker(game, m, { on: on(id), silent: true, ...o }); scene.add(f.group); return f; }, floors = {};
  floors.hoist = make('hoist', HOIST, { pile: { x: 10.5, z: 14 }, legend: true });
  floors.hoist.sign('Γύρισε πάνω το αναβατόριο;\na: ένας όροφος κάτω\nb: ένας όροφος πάνω');
  floors.sum = make('sum', SUM, { pile: { x: 43, z: 14 } });
  floors.fill = make('fill', at(HOIST, -24, 0, { id: 'fill', states: HOIST.states.map(q => ({ ...q, name: q.id })), moves: [HOIST.moves[0], ['q_0', 'b', null, 'q_1', null], ['q_1', null, null, 'q_1', null]] }), { pile: { x: -13.5, z: 14 } });
  floors.fill.may({ write: true });
  floors.small = make('small', at(HOIST, -44, 0, { id: 'small', r: 1.1, states: [{ ...HOIST.states[0], name: 'q_0', x: 0 }, { ...HOIST.states[1], name: 'q_1', x: 4.4 }] }), { pile: { x: -37, z: 14, most: 5 } });
  return floors;
}
