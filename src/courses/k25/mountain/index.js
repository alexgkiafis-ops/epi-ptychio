/* NOT TO BE COMMITTED: the hand of the people who work opens the room with nothing but the room in it, to look at its piece (the flow writes the true one). */
import { createRoom } from './room.js';
const SAY = { hammer: ['Σπάω πέτρα με το χέρι. Το χέρι μου δεν ρωτάει κανέναν.'], barrow: ['Αυτές είναι οι ίσιες, για τον δρόμο. Τις λέμε d.'], carrier: ['Πάω την πέτρα στον γερανό. Είναι πιο βαριά από εμένα.'], donkey: ['Το γαϊδουράκι κουβαλάει μόνο όποτε θέλει. Τώρα δεν θέλει.'], cauldron: ['Βράζω φασόλια για όλους. Από χθες δεν πρόλαβε να φάει κανείς.'], rope: ['Περίμενα τον γερανό να τελειώσει. Τώρα κουβαλάω μόνος μου.'] };
export function createPlace(game) {
  const room = createRoom(game), spots = [], heard = [];
  room.heard = (what, at) => { heard.push([what, at]); if (heard.length > 200) heard.shift(); };
  if (room.folk) { room.folk.say = id => SAY[id]; for (const f of room.folk) spots.push({ ...f.spot, do: () => game.scene('talk', async s => { for (const l of room.folk.say(f.id)) await s.say(f.actor, l); }) }); }
  return {
    scene: room.scene, world: room.world, spots, lightAt: room.lightAt, mood: 'silence', leave: { to: 'k25' },
    spawn: () => room.spawn, start() {}, stop() {},
    update(dt, time, body) { room.update(dt, time, body); },
    probe: { room, heard }
  };
}
