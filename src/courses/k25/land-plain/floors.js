/* The automaton «Γύρισε από το Βουνό;» and the floor of the silo, for the empty test place (index.js). */
import { createChalk } from '../land/chalk.js';
import { createFloor } from '../land/floor.js';
import { createMany } from '../land/many.js';

export const BACK = {
  id: 'back', face: Math.PI, alphabet: ['a', 'b'], start: 'q0', finals: ['q2'],
  states: [{ id: 'q0', name: 'q_0', x: -44, y: 0, loop: 0 }, { id: 'q1', name: 'q_1', x: -36, y: 0, loop: 0 }, { id: 'q2', name: 'q_2', x: -36, y: 8, loop: 90 }, { id: 'trap', name: 'Παγίδα', x: -44, y: 8, loop: 270 }],
  moves: [['q0', 'b', 'q1'], ['q1', 'b', 'q2'], ['q2', 'a', 'q2'], ['q2', 'b', 'q2'], ['q0', 'a', 'trap'], ['q1', 'a', 'trap'], ['trap', 'a', 'trap'], ['trap', 'b', 'trap']]
};
export function createFloors(game, scene, on) {
  const back = createMany(game, BACK, { yours: { start: true, finals: true }, on, silent: true });
  back.sign('Γύρισε από το Βουνό;\na: σιτάρι · b: επιβάτες').may({ turn: [['q0', 'b', 'q1'], ['q1', 'b', 'q2']] });
  const once = createFloor(game, { ...BACK, id: 'once', states: BACK.states.map(q => ({ ...q, y: q.y - 20 })) }, { on, silent: true }), chalk = createChalk(game, once);
  scene.add(back.group, once.group); globalThis.chalk = chalk;
  return { back, once: { ...once, group: once.group, solids: once.solids, spots: once.spots, update(dt, time, who) { once.update(dt, time, who); chalk.update(dt, time); } } };
}
