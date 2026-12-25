/* NOT COMMITTED: a stand-in of the hand of the yard, so that the place opens while the flow is being written. */
import { role } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { button } from '../../../ui/pieces.js';
import { createStacker } from '../land/stacker.js';
import { createRoom } from './room.js';
const HOIST = { id: 'hoist', face: Math.PI, alphabet: ['a', 'b'], stack: ['a'], start: 'q_0', finals: ['q_0', 'q_1'], states: ['Κατεβαίνουν', 'Φορτώνονται'].map((name, i) => ({ id: `q_${i}`, name, loop: 180 })), moves: [['q_0', 'a', '', 'q_0', 'a'], ['q_0', 'b', 'a', 'q_1', ''], ['q_1', 'b', 'a', 'q_1', '']] };
const DRIVER = { name: 'Μηχανοδηγός', voice: { like: 'argyris', pitch: .82, rough: .3 }, look: { species: 'tortoise', build: ['short', { tall: 1.36, round: .85, legs: .27 }], top: ['vest', '#3d4f7a', '#e8d6b0'], bottom: ['trousers', '#3a3542'], shoes: ['boots', '#2a2430'], extras: ['cap', 'moustache'], hat: '#26364f', hat2: '#f2c230', hair: '#d8cdbc', face: { lids: .3 } } };
export function createPlace(game) {
  const room = createRoom(game), spots = [], P = room.points; globalThis.room = room; globalThis.heard = [];
  room.heard = (what, at) => { if (!at || [at.x, at.y, at.z].some(v => !Number.isFinite(v))) console.error('heard without a place', what, at); globalThis.heard.push(what); };
  const f = room.floors.hoist, at = [...f.discs].sort((a, b) => a[0] - b[0]);
  const m = createStacker(game, { ...HOIST, states: HOIST.states.map((s, i) => ({ ...s, x: at[i][0], y: at[i][1] })) }, { y: f.y, pile: room.pile, post: f.post, see: f.see, legend: true, on: { end: e => room.board.yard(e.yes) } });
  room.scene.add(m.group); room.world.solids.push(...m.solids); room.world.grid = null; spots.push(...m.spots); globalThis.stacker = m;
  globalThis.layIt = begun => { m.walk(null, { begun }); game.panel(m.panel(button('Τέλος λέξης', () => m.end(), { key: 'KeyR' }))); game.goal('Κατέβασε τα τρία σακιά: ανέβα στο βέλος a (1 από 3)', { at: m.where({ arrow: 0 }), want: 'Να μπουν στο βαγονέτο όσα σακιά κατέβηκαν.', why: 'Τότε φεύγει, και ανοίγει η έξοδος.' }); game.frame(m.frame, 0); };
  const who = globalThis.who = { granny: game.actor({ ...role('granny'), ...P.granny.gate, give: .2 }), driver: game.actor({ id: 'driver', name: DRIVER.name, voice: DRIVER.voice, model: person(DRIVER.look), ...P.driver.gate, give: .1 }) };
  return { scene: room.scene, world: room.world, spots, actors: Object.values(who), people: Object.values(who), lightAt: room.lightAt, mood: 'silence', leave: { to: 'k25' }, spawn: () => room.spawn, start() {}, stop() {}, restart() {},
    update(dt, time, body) { room.update(dt, time, body); m.update(dt, time, body); }, on: { insist: b => { globalThis.insisted = b; } }, probe: { room } };
}
