/* The yard as a place of the game (docs/engine.md): what you can use there, who answers, and the door of Κ25, which opens by itself
   when you come near and takes you in. What the yard looks like is in yard.js, and what is said there in src/content/talk.js.
   nearest() serves every place: which spot is the player at? */
import { BARRIERS, COURSES, THINGS, WORDS } from '../content/talk.js';
import { CLEANER, DOORS, NOTICE_BOARDS, SOUTH, SPAWN, VANS, WET, door, facing } from './layout.js';

/** The spot the player is at and turned towards. A spot is a rectangle on the ground, w × d around (x, z), or whoever walks (who).
    `held` is kept a little longer, so it does not flicker. A spot with a y of its own cannot be reached from another floor. */
export function nearest(list, x, z, yaw, held, y = 0) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  let best = null, min = Infinity;
  for (const s of list) {
    const m = s.who ?? s, w = (s.w ?? 0) / 2, d = (s.d ?? 0) / 2, reach = s.reach ?? 1.6, mine = s === held;
    const dx = Math.max(m.x - w, Math.min(m.x + w, x)) - x, dz = Math.max(m.z - d, Math.min(m.z + d, z)) - z, away = Math.hypot(dx, dz);
    if (away > reach + (mine ? .25 : 0) || s.y !== undefined && Math.abs(s.y - y) > 1.5) continue;
    if (away > .7 && (dx * sin + dz * cos) / away < (mine ? .1 : .3)) continue;
    const score = away / reach - (mine ? .12 : 0);
    if (score < min && (!s.when || s.when())) { min = score; best = s; }
  }
  return best;
}

/* ---------- The yard ---------- */
const K25 = door('k25'), OUT = 1.5;   /* metres in front of a door, where you stand when you have come out of it */
const van = id => VANS.find(v => v.id === id), driver = van('driver'), parked = van('parked');

/** yard: what createYard() returns. */
export function live(game, yard) {
  const bark = id => game.say(BARRIERS[id], { about: id, from: driver });
  const thing = id => { const { name, verb, says, barrier } = THINGS[id]; return { id, title: name, verb, do: () => barrier ? bark(barrier) : game.say(says) }; };
  const entrance = d => {
    const { code, name, says, voice = 'door' } = COURSES[d.id], along = facing[d.face][0] ? 'd' : 'w';
    return { id: d.id, x: d.x, z: d.z, [along]: d.w, reach: 1.5, code, title: name, verb: d.open ? WORDS.enter : WORDS.open, do() {
      if (d.open) return game.resume(d.id);
      game.sound('locked'); yard.knock(d.id);
      game.say(says, { who: [code, name].filter(Boolean).join(' · '), voice });
    } };
  };
  const { x0, x1 } = NOTICE_BOARDS;
  const spots = [
    ...DOORS.map(entrance),
    { ...thing('board'), x: (x0 + x1) / 2, z: SOUTH, w: x1 - x0 },
    { ...thing('parked'), x: parked.x, z: parked.z, w: .6, d: .6, reach: 2.4 },
    { ...thing('note'), x: driver.x + 2.3, z: driver.z + .7, w: .4, d: 1, reach: 1.8 },
    { ...thing('guard'), x: CLEANER.x, z: CLEANER.z, reach: CLEANER.x - WET.x0 + 1 }
  ];

  let open = false, ajar = 0, shown = null;
  return {
    ...yard, spots,
    /** Whoever comes back from a course steps out of its own door. */
    spawn(from) {
      const d = door(from?.split('/')[0]);
      if (!d) return SPAWN;
      const [fx, fz] = facing[d.face];
      return { x: d.x + fx * OUT, z: d.z + fz * OUT, yaw: Math.atan2(fx, fz) };
    },
    update(dt, time, who) {
      const away = Math.hypot(who.x - K25.x, who.z - K25.z), was = open;
      open = away < (open ? 4.6 : 3.4);
      if (open !== was) { game.sound(open ? 'open' : 'close', K25); if (open) game.fetch('k25'); }
      ajar += ((open ? 1 : 0) - ajar) * (1 - Math.exp(-dt * 7));
      yard.setDoor('k25', ajar);
      game.audio.near(Math.max(0, Math.min(1, (8.5 - away) / 5.5)));
      if (who.z < K25.z - .25 && Math.abs(who.x - K25.x) < K25.w / 2) game.resume('k25');
      /* The desks that are back in class are missing from the pile. */
      const now = game.progress('k25');
      if (now !== shown) { shown = now; yard.setDesks?.(now.saved / now.seats); yard.setBar?.(now.bar); }
      yard.update(dt, time, who);
    },
    on: {
      insist(e) { if (!game.ui.saying || game.about !== e.barrier) bark(e.barrier); },
      slip() { bark('slip'); yard.guard.scold(); }
    }
  };
}

/** It draws on a canvas as soon as it is loaded, so not before somebody wants to see it: the tests do not. */
export const createPlace = async game => live(game, (await import('./yard.js')).createYard());
