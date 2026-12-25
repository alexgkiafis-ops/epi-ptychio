/* LOCAL STAND-IN of the hand of the land, never committed: only the room, so that the page opens while the flow is being written anew. */
import { createRoom } from './room.js';
export function createPlace(game) {
  const room = createRoom(game);
  return { scene: room.scene, world: room.world, spots: [], lightAt: room.lightAt, mood: 'silence', leave: { to: 'k25' }, spawn: () => room.spawn, start() { room.lights(true); for (const id of ['stack', 'grammars', 'which']) room.book(id, true); }, stop() {}, update(dt, time, body) { room.update(dt, time, body); }, on: {}, probe: { room } };
}
