/* Only to look at the board of the crane in its real place. Never committed. */
import { person } from '../../../people/people.js';
import { createSlab } from '../land/slab.js';
import { createRoom } from '../mountain/room.js';
import { STEPS, LATE } from '../land-mountain/index.js';
const line = (left, body, open = false) => ({ left, body: body === null ? null : body === 'ε' ? [] : [...body], open });
export async function createPlace(game) {
  const room = createRoom(game); room.heard = () => {};
  const slab = createSlab(game, STEPS[0], { id: 'crane', ...room.slabAt, on: { panel() { game.panel(slab.panel()); aim(); } } });
  room.scene.add(slab.group); room.world.solids.push(...slab.solids);
  const P = room.points, who = (name, p, look) => game.actor({ name, voice: 'thought', model: person(look), x: p.x, z: p.z, yaw: p.yaw ?? 0, y: p.y ?? 0, give: .1 });
  who('Δέσπω', P.despo.board, { species: 'goat', build: ['broad', { tall: 1.66, round: .62, head: .28 }], fur: '#eadfca', top: ['apron', '#7c64a6', '#f3e8da'], shoes: ['boots', '#4a3a30'] }); who('Γιαγιά', P.granny.board, { species: 'tortoise', build: ['short', { tall: 1.25, round: .85 }], top: ['vest', '#8a5a9a', '#e8d6b0'], bottom: ['trousers', '#3a3542'], shoes: ['boots', '#2a2430'] });
  let framed = '';
  function aim() { const v = slab.writing !== null || slab.busy ? `${innerWidth} ${innerHeight}` : ''; if (v === framed) return; framed = v; game.frame(v ? slab.view(innerWidth, innerHeight) : null, .7); }
  Object.assign(globalThis, { slab, room, LATE, STEPS });
  return { scene: room.scene, world: room.world, spots: [...slab.spots], lightAt: room.lightAt, mood: 'silence', spawn: () => ({ ...P.board }), start() { room.bridge.put('aaSbb', { now: true }); room.crane.hold?.(true); }, stop() { slab.stop(); game.panel(null); game.frame(null); }, update(dt, time, body) { room.update(dt, time, body); slab.update(dt, time, body); aim(); } };
}
