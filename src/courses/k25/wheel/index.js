/* Τροχός. No story to advance, no ticket. Leave the lens in the player's hands. */
import { OPEN } from '../../../game/places.js';
import { createBreath } from '../../../game/breath.js';
import { createRoom } from './room.js';
import { family, orchard } from './people.js';
import { createView, through, within } from './lens.js';
import { WHEEL, here } from '../land/far/mill.js';

export async function createPlace(game) {
  const room = await createRoom(game), { scene, world, ride } = room;
  const [x, z] = here(-6.5, 20);
  const fish = family(game, room);
  const view = createView(), along = WHEEL.yaw + Math.PI / 2;   /* along: the way the channel goes at first */
  let frame, manual, course = 0, beat = -1; const breath = createBreath(game, () => ['calm']);
  return { scene, world, lightAt: room.lightAt, spots: [...fish.spots, ...orchard(game, room)], mood: 'silence', sounds: new URL('./sounds.js', import.meta.url),
    passages: [{ x: -91.5, z: 20, w: 1.6, d: 3.4, to: 'k25/plain', twice: room.twice, beside: true, open: () => OPEN.includes('k25/plain'), see: 26 }], leave: { to: 'k25' }, probe: { room, ride, fish },
    spawn: () => ({ x, z, y: 1.15, yaw: Math.PI + WHEEL.yaw, pitch: .12 }),
    start() { ride.reset(); view.rest(); frame = null; game.goal(null); breath.start(); }, stop() { game.frame(null); },
    dress() { ride.reset(); },
    alive(dt, t, who) { ride.turn(); room.update(dt, t, who); fish.update(t); },
    update(dt, t) {
      const m = game.motor, b = m.body;
      ride.after(m); room.update(dt, t, b); fish.update(t); breath.tick(dt);
      const now = Math.floor(ride.angle / (Math.PI * 2) * WHEEL.count);
      if (beat !== now && Math.hypot(b.x, b.z) < 38) game.sound('axle', { x: 0, z: 0 });
      beat = now;
      const c = game.camera, seat = b.grounded && b.floor?.bucket ? b.floor : null;
      /* A hop in the tray is no reason to take the picture away: it stays until he is out of the wheel. */
      const next = ride.slide ? 'slide' : ride.rushing ? 'rush' : ride.pouring ? 'pour' : seat || frame === 'bucket' && !b.grounded && within(b) ? 'bucket' : null;
      /* While he rides, the lens may stand anywhere round the wheel. Whoever is beside it has it on his side of the wood, from the moment on that it is there: it is not pulled through to him. */
      if (next === 'bucket' || next === 'pour') ride.clear(false); else if (!c || !through(c, b)) ride.clear(true);
      if (c && next === 'bucket') { if (seat && frame === next) view.step(c, b, seat.a, dt, ride.angle); } else view.rest();
      if (frame !== next) {
        frame = next; manual = false; course = ride.bears;
        /* He is tipped out sideways: the lens is behind him already when the water takes him, on the outer side of the wheel. */
        game.frame(next === 'bucket' ? { reach: 6.7, pitch: .25 } : next === 'slide' ? { reach: 5.8, yaw: -1.34, pitch: .36, up: 1.05 } : next === 'pour' ? { reach: 5.4, pitch: .3, yaw: along } : next === 'rush' ? { reach: 5.6, pitch: .3, up: 1.05 } : null, next === 'pour' ? .9 : .65);
      } else if (c && next === 'rush') {
        /* It goes round the bend with him, a little later than he does. Whoever turns it himself keeps the side he has chosen. */
        if (c.idle <= dt + .001) manual = true;
        const to = course + Math.atan2(Math.sin(ride.bears - course), Math.cos(ride.bears - course)) * (1 - Math.exp(-dt * 2.6)); c.yaw += to - course; course = to;
        if (!manual) c.yaw += Math.atan2(Math.sin(course - c.yaw), Math.cos(course - c.yaw)) * (1 - Math.exp(-dt * 2));
      }
    }
  };
}
