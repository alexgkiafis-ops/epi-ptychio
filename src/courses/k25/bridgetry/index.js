/* Only to look at the bridge while the Mountain has no flow: the room, the board of the crane, somebody on the stone. Never committed. */
import { person } from '../../../people/people.js';
import { createSlab } from '../land/slab.js';
import { createRoom } from '../mountain/room.js';
const line = (left, body, open = false) => ({ left, body: body === null ? null : body === 'ε' ? [] : [...body], open });
export async function createPlace(game) {
  const room = createRoom(game), heard = [], R = room;
  room.heard = (what, at) => heard.push([what, at]);
  const slab = createSlab(game, { letters: ['a', 'b', 'S', 'ε'], lines: [line('S', null, true), line('S', null, true)] }, { id: 'crane', ...room.slabAt, title: 'Τον κανόνα', on: { write() {}, panel() { game.panel(slab.panel()); aim(); } } });
  room.scene.add(slab.group); room.world.solids.push(...slab.solids);
  const man = person({ species: 'tortoise', build: ['student', { tall: 1.6 }], top: ['hoodie', '#4a6fb0', '#f3e8da'], bottom: ['trousers', '#4a3a55'], shoes: ['sneakers', '#f0e8da'] }); room.scene.add(man.root); man.root.visible = false;
  let framed = '', sits = false;
  function aim() { const v = slab.writing !== null ? `${innerWidth} ${innerHeight}` : ''; if (v === framed) return; framed = v; game.frame(v ? slab.view(innerWidth, innerHeight) : null, 0); }
  return { scene: room.scene, world: room.world, spots: [...slab.spots], lightAt: room.lightAt, mood: 'silence', spawn: () => ({ ...R.points.edge, x: 36 }), start() {}, stop() { slab.stop(); game.panel(null); game.frame(null); },
    update(dt, time, body) { room.update(dt, time, body); slab.update(dt, time, body); if (sits) { const s = room.crane.seat; man.root.visible = true; man.root.position.set(s.x, s.y, s.z); man.root.rotation.y = s.yaw; man.strike('sit', time, { seat: 0 }); } else man.root.visible = false; },
    probe: { room, heard, slab, sit(yes) { sits = yes; } } };
}
