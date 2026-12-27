/* Τροχός. The arrow points back across the bridge. He keeps the station plate across the bridge. Leave the lens in the player's hands. The call from below belongs to this ride. */
import { slices } from '../../../game/next.js';
import { costume } from '../../../engine/paint.js';
import { OPEN } from '../../../game/places.js';
import { createBreath } from '../../../game/breath.js';
import { createGranny } from '../granny.js';
import { HELD } from '../town/plate.js';
import { createRoom } from './room.js';
import { ground } from './ground.js';
import { GRANNY, HOLD } from './lines.js';
import { family, orchard } from './people.js';
import { createView, through, within } from './lens.js';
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
const CALL = 25;   /* She calls from the steps, over the noise of the wheel. */
const POSTS = [[-2.9, 20.4], [-3.4, 21.6], [-10.2, 20.6]].map(([u, v]) => { const [x, z] = here(u, v); return { x, z }; }), posts = (h, who) => (onSteps(h) || h.y > 3) && Math.hypot(who.x - POSTS[0].x, who.z - POSTS[0].z) < 25 ? POSTS : [];

export async function createPlace(game) {
  const room = await createRoom(game), { scene, world, ride } = room;
  const [x, z] = here(-6.5, 20);
  const fish = await costume(slices(game.breathe), () => family(game, room));
  world.dry = WATER + .03;
  const granny = createGranny(game, { name: 'k25/wheel', scene, world, lines: GRANNY, may, posts, talks: () => fish.speaking, decks: [{ to: 'k25/plain', x: -89.8, z: 20, w: 3.8, d: 2.6 }] });
  room.folk.granny = granny.who;
  const view = createView(), along = WHEEL.yaw + Math.PI / 2;   /* along: the way the channel goes at first */
  let frame, manual, course = 0, beat = -1, warned = false; const breath = createBreath(game, () => ['calm']);
  return { task: () => granny.waits ? 'wheel' : 'path', scene, world, lightAt: room.lightAt, spots: [...fish.spots, granny.spot, ...orchard(game, room)], mood: 'silence', sounds: new URL('./sounds.js', import.meta.url),
    passages: [{ x: -91.5, z: 20, w: 1.6, d: 3.4, to: 'k25/plain', twice: room.twice, beside: true, open: () => OPEN.includes('k25/plain'), see: 26 }], leave: { to: 'k25' }, probe: { room, ride, fish, granny },
    spawn: () => ({ x, z, y: 1.15, yaw: Math.PI + WHEEL.yaw, pitch: .12 }),
    start(from, how) {
      ride.reset(); view.rest(); frame = null; game.goal('Πέρνα τη γέφυρα για τον Κάμπο', { at: { x: -91.5, y: 2, z: 20 } }); granny.start(from, how); breath.start();
      if (game.shared.plate === 2) game.hero.carry(room.sign, HELD);
    },
    stop() { if (game.hero.carrying === room.sign) game.hero.carry(null); game.frame(null); },
    dress() { ride.reset(); },
    alive(dt, t, who) { ride.turn(); room.update(dt, t, who); fish.update(t); granny.alive(dt, who); },
    update(dt, t) {
      const m = game.motor, b = m.body;
      ride.after(m); room.update(dt, t, b); fish.update(t); granny.update(dt); breath.tick(dt);
      const now = Math.floor(ride.angle / (Math.PI * 2) * WHEEL.count);
      if (beat !== now && Math.hypot(b.x, b.z) < 38) game.sound('axle', { x: 0, z: 0 });
      beat = now;
      const c = game.camera, seat = b.grounded && b.floor?.bucket ? b.floor : null;
      /* A hop in the tray is no reason to take the picture away: it stays until he is out of the wheel. */
      const next = ride.slide ? 'slide' : ride.rushing ? 'rush' : ride.pouring ? 'pour' : seat || frame === 'bucket' && !b.grounded && within(b) ? 'bucket' : null;
      /* While he rides, the lens may stand anywhere round the wheel. Whoever is beside it has it on his side of the wood, from the moment on that it is there: it is not pulled through to him. */
      if (next === 'bucket' || next === 'pour') ride.clear(false); else if (!c || !through(c, b)) ride.clear(true);
      if (c && next === 'bucket') { if (seat && frame === next) view.step(c, b, seat.a, dt, ride.angle); } else view.rest();
      /* Every time he goes up and she stays below, and once for all the rounds of it: it was said once and never again, and the user missed it («isnt there a dialuge the grandma says as I ride the wheel?», 27/12/2026) */
      if (!granny.waits) warned = false; else if (next === 'bucket' && !warned && granny.near(CALL)) { warned = true; granny.say(HOLD, CALL); }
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
