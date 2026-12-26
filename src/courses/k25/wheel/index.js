/* Τροχός. No story to advance, no ticket. Leave the lens in the player's hands. */
import { OPEN } from '../../../game/places.js';
import { createGranny } from '../granny.js';
import { createRoom } from './room.js';
import { ground } from './ground.js';
import { GRANNY, HOLD } from './lines.js';
import { family, orchard } from './people.js';
import { end } from './ride.js';
import { BOARD, CISTERN, LEVEL, WATER, WHEEL, here, local } from '../land/far/mill.js';

/* Where Γιαγιά goes with him: the paths, the grass and the two footbridges. Not the steps of the wheel nor its trays, no channel, no slide and no water. Whoever has gone up without her comes down before she is
   with him again, for she has said that she waits below. */
const onSteps = ({ x, y, z }) => { const [u, v] = local(x, z); return y > 1.2 && Math.abs(u - BOARD) < 5.2 && v > -1.7 && v < 19.02; };
const bridged = ({ x, y, z }) => y < 1.4 && (x < -87.4 && Math.abs(z - 20) < 1.7 || x > -45.2 && x < -30.8 && Math.abs(z - 34) < 1.7);
function may(h, who, waits) {
  if (onSteps(h) || !bridged(h) && (h.y < WATER || h.y > ground(h.x, h.z) + .55)) return false;
  const [a, b, c, d] = CISTERN;
  return !(h.y > LEVEL - .5 && h.x > a && h.x < b && h.z > c && h.z < d) && !(waits && h.y > who.y + 5);
}
/* Beside the foot of the steps, clear of them, with the wheel before her. */
const POSTS = [[-2.9, 20.4], [-3.4, 21.6], [-10.2, 20.6]].map(([u, v]) => { const [x, z] = here(u, v); return { x, z }; }), posts = (h, who) => (onSteps(h) || h.y > 3) && Math.hypot(who.x - POSTS[0].x, who.z - POSTS[0].z) < 25 ? POSTS : [];

export async function createPlace(game) {
  const room = await createRoom(game), { scene, world, ride } = room;
  const [x, z] = here(-6.5, 20);
  const fish = family(game, room);
  world.dry = WATER + .03;
  const granny = createGranny(game, { name: 'k25/wheel', scene, world, lines: GRANNY, may, posts, talks: () => fish.speaking, decks: [{ to: 'k25/plain', x: -89.8, z: 20, w: 3.8, d: 2.6 }] });
  room.folk.granny = granny.who;
  let frame, manual, beat = -1;
  return { scene, world, lightAt: room.lightAt, spots: [...fish.spots, granny.spot, ...orchard(game, room)], mood: 'silence', sounds: new URL('./sounds.js', import.meta.url),
    passages: [{ x: -91.5, z: 20, w: 1.6, d: 3.4, to: 'k25/plain', twice: room.twice, beside: true, open: () => OPEN.includes('k25/plain'), see: 26 }], leave: { to: 'k25' }, probe: { room, ride, fish, granny },
    spawn: () => ({ x, z, y: 1.15, yaw: Math.PI + WHEEL.yaw, pitch: .12 }),
    start(from, how) { ride.reset(); frame = null; game.goal(null); granny.start(from, how); }, stop() { game.frame(null); },
    dress() { ride.reset(); },
    alive(dt, t, who) { ride.turn(); room.update(dt, t, who); fish.update(t); granny.alive(dt, who); },
    update(dt, t) {
      const m = game.motor, b = m.body;
      ride.after(m); room.update(dt, t, b); fish.update(t); granny.update(dt);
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
        if (next === 'bucket' && granny.waits && !game.mem.held && granny.near(25)) { game.mem.held = true; game.keep(); granny.say(HOLD); }
        game.frame(next === 'bucket' ? { reach: 6.7, pitch: .25 } : next === 'slide' ? { reach: 5.8, yaw: -1.34, pitch: .36, up: 1.05 } : next === 'pour' ? { reach: 5, pitch: .26, yaw: end.yaw } : null, .65);
      }
    }
  };
}
