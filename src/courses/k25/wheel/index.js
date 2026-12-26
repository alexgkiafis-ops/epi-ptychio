/* Τροχός. No story to advance, no ticket. Leave the lens in the player's hands. */
import { OPEN } from '../../../game/places.js';
import { createBreath } from '../../../game/breath.js';
import { createRoom } from './room.js';
import { family, orchard } from './people.js';
import { end } from './ride.js';
import { WHEEL, here } from '../land/far/mill.js';

export async function createPlace(game) {
  const room = await createRoom(game), { scene, world, ride } = room;
  const [x, z] = here(-6.5, 20);
  const fish = family(game, room);
  let frame, manual, beat = -1; const breath = createBreath(game, () => ['calm']);
  return { scene, world, lightAt: room.lightAt, spots: [...fish.spots, ...orchard(game, room)], mood: 'silence', sounds: new URL('./sounds.js', import.meta.url),
    passages: [{ x: -91.5, z: 20, w: 1.6, d: 3.4, to: 'k25/plain', twice: room.twice, beside: true, open: () => OPEN.includes('k25/plain'), see: 26 }], leave: { to: 'k25' }, probe: { room, ride, fish },
    spawn: () => ({ x, z, y: 1.15, yaw: Math.PI + WHEEL.yaw, pitch: .12 }),
    start() { ride.reset(); frame = null; game.goal(null); breath.start(); }, stop() { game.frame(null); },
    dress() { ride.reset(); },
    alive(dt, t, who) { ride.turn(); room.update(dt, t, who); fish.update(t); },
    update(dt, t) {
      const m = game.motor, b = m.body;
      ride.after(m); room.update(dt, t, b); fish.update(t); breath.tick(dt);
      const now = Math.floor(ride.angle / (Math.PI * 2) * WHEEL.count);
      if (beat !== now && Math.hypot(b.x, b.z) < 38) game.sound('axle', { x: 0, z: 0 });
      beat = now;
      const next = ride.slide ? 'slide' : b.grounded && b.floor?.bucket ? 'bucket' : ride.pouring ? 'pour' : null;
      /* Show the plain on the way up, unless the rider chose a view. Keep it until the pour. */
      if (next !== 'bucket') manual = false;
      else if (game.camera?.idle <= dt + .001) manual = true;
      if (next === 'bucket' && frame === next && !manual && game.camera?.idle > 1.2) {
        const c = game.camera, a = b.floor.a;
        const target = a < 2.49 ? 4.75 : end.yaw, speed = a < 2.49 ? .61 : 1.45;
        const turn = Math.atan2(Math.sin(target - c.yaw), Math.cos(target - c.yaw));
        c.yaw += Math.sign(turn) * Math.min(dt * speed, Math.abs(turn));
      }
      if (frame !== next) {
        frame = next;
        game.frame(next === 'bucket' ? { reach: 6.7, pitch: .25 } : next === 'slide' ? { reach: 5.8, yaw: -1.34, pitch: .36, up: 1.05 } : next === 'pour' ? { reach: 5, pitch: .26, yaw: end.yaw } : null, .65);
      }
    }
  };
}
