/* The yard as a place of the game (docs/engine.md): what you can use there, who answers, and the door of Κ25, which opens by itself
   when you come near and takes you in. What the yard looks like is in yard.js, and what is said there in src/content/talk.js.
   nearest() and within() serve every place: which spot is the player at, and has he walked out? */
import { hasBag, takeBag, wear } from '../content/bag.js';
import { BARRIERS, COURSES, GRANNY, THINGS, WORDS } from '../content/talk.js';
import { save } from '../game/save.js';
import { CLEANER, DOORS, GRANNY as SEAT, NOTICE_BOARDS, SOUTH, SPAWN, VANS, WET, door, facing } from './layout.js';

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

/** Is x, z on this piece of ground? A rectangle w × d around (x, z), or a circle { x, z, r }. */
export const within = (a, x, z) => a.w === undefined ? Math.hypot(x - a.x, z - a.z) < a.r : Math.abs(x - a.x) < a.w / 2 && Math.abs(z - a.z) < a.d / 2;

/* ---------- The yard ---------- */
const K25 = door('k25'), OUT = 3;   /* metres in front of a door, where you stand when you have come out of it: the camera fits between you and the wall */
const van = id => VANS.find(v => v.id === id), driver = van('driver'), parked = van('parked');

/** Granny, the bag, and what is to be done in the yard (docs/places/coast.md, 6.0). She sits on the kerb near the place where the game starts
    and calls nobody: the goal line says to talk to her. Then she tells what has happened, line by line, holds the bag out, and as soon
    as it has been taken she says where to go. None of it is needed to go through the door: whoever walks past her gets the
    bag in the village. She never leaves: she sits here and knits for as long as the game lasts, and she is in the other country too
    (docs/world.md, «Η γιαγιά που ξέρει»). Whoever comes back from there hears what she has seen of it, and then the rest.
    → { start(), update(dt), spot } */
const FAR = 6.5;   /* metres. Whoever has gone this far is not listening any more */
function grannyOf(game, granny) {
  const mem = game.mem, { goals, turns } = GRANNY, { at } = granny, over = (p, up) => ({ at: { x: p.x, y: p.y + up, z: p.z } });
  const TO = { talk: over(at, .75), bag: over(at, .75), door: over({ x: K25.x, y: K25.h, z: K25.z + .1 }, 1.5) };
  const near = () => Math.hypot(game.hero.x - at.x, game.hero.z - at.z) < FAR, offers = () => !!mem.told && !hasBag();
  /* What he has done there, and whether he has been there at all: she knows. */
  const land = () => save.course(K25.id).places, been = () => !!land()['k25/coast']?.seen, lit = () => land()['k25/land']?.lit ?? {};
  let stitch = 1;
  /** Her lines, each when the one before has been read. true: all of them were heard. */
  const tell = (id, lines, done) => game.scene(id, async s => { for (const line of lines) { if (!near()) return; await (line.me ? s.say(null, line.me) : s.say(granny, line)); } done?.(); }, { free: true });
  function take() { granny.give(game.hero, () => { takeBag(game); tell('door', GRANNY.then); }); }
  function talk() {
    if (!mem.told) return tell('first', GRANNY.first, () => { mem.told = true; game.keep(); granny.offer(true); });
    if (offers()) return take();
    if (been()) {
      const news = Object.keys(GRANNY.did).reverse().find(id => lit()[id]), n = mem.asks ?? 0;
      if (news && !mem.heard?.[news]) { mem.heard = { ...mem.heard, ...Object.fromEntries(Object.keys(lit()).map(id => [id, true])) }; game.keep(); return tell('news', [GRANNY.did[news]]); }
      mem.asks = n + 1; game.keep();
      return tell('back', [GRANNY.back[n % GRANNY.back.length]]);
    }
    const n = mem.talks ?? 0;
    mem.talks = n + 1; game.keep();
    return tell('turn', [turns[Math.min(n, turns.length - 1)]]);
  }
  return {
    start() { granny.here(true); granny.has(!hasBag()); granny.offer(offers()); wear(game); },
    update(dt) {
      const now = hasBag() || been() ? 'door' : mem.told ? 'bag' : 'talk';
      game.goal(goals[now], TO[now]);
      /* Two needles, never quite in time. They stop while she talks, and while she holds the bag out. */
      if ((stitch -= dt) <= 0) { stitch = .55 + Math.random() * .9; if (!game.ui.saying && !granny.busy) game.sound('needles', { x: at.x, z: at.z, far: 5 }); }
    },
    spot: { id: 'granny', x: granny.seat?.x ?? at.x, z: granny.seat?.z ?? at.z, reach: 2, verb: () => offers() ? GRANNY.bag.verb : GRANNY.verb, title: () => offers() ? GRANNY.bag.title : GRANNY.title, when: () => !granny.giving, do: talk }
  };
}

/** yard: what createYard() returns. */
export function live(game, yard) {
  const bark = id => game.say(BARRIERS[id], { about: id, from: driver });
  const thing = id => { const { name, verb, says, barrier } = THINGS[id]; return { id, title: name, verb, do: () => barrier ? bark(barrier) : game.say(says) }; };
  const entrance = d => {
    const { code, name, says, voice = 'door' } = COURSES[d.id], along = facing[d.face][0] ? 'd' : 'w';
    return { id: d.id, x: d.x, z: d.z, [along]: d.w, reach: 1.5, code, title: name, verb: WORDS.open, do() {
      if (d.open) return go();
      game.sound('locked'); yard.knock(d.id);
      game.say(says, { who: [code, name].filter(Boolean).join(' · '), voice });
    } };
  };
  const { x0, x1 } = NOTICE_BOARDS, granny = grannyOf(game, yard.granny), go = () => game.resume(K25.id);
  const spots = [
    ...DOORS.map(entrance), granny.spot,
    { ...thing('board'), x: (x0 + x1) / 2, z: SOUTH, w: x1 - x0 },
    { ...thing('parked'), x: parked.x, z: parked.z, w: .6, d: .6, reach: 2.4 },
    { ...thing('note'), x: driver.x + 2.3, z: driver.z + .7, w: .4, d: 1, reach: 1.8 },
    { ...thing('guard'), x: CLEANER.x, z: CLEANER.z, reach: CLEANER.x - WET.x0 + 1 }
  ];

  let open = false, ajar = 0, shown = null;
  return {
    ...yard, spots, sounds: new URL('../courses/k25/yard/sounds.js', import.meta.url),
    /** Whoever comes back from a course steps out of its own door. */
    spawn(from) {
      const d = door(from?.split('/')[0]);
      /* On a phone on its side the talk box is over the top of the picture, and the one who talks sits up there. */
      /* Held upright the picture is narrow: then it looks at granny, and not between her and the door. */
      if (!d) return globalThis.innerHeight < 480 ? { ...SPAWN, pitch: -.04 } : globalThis.innerWidth < globalThis.innerHeight ? { ...SPAWN, look: Math.atan2(SEAT.x - SPAWN.x, SEAT.z - SPAWN.z) + .12 } : SPAWN;
      const [fx, fz] = facing[d.face];
      return { x: d.x + fx * OUT, z: d.z + fz * OUT, yaw: Math.atan2(fx, fz) };
    },
    start() { granny.start(); },
    update(dt, time, who) {
      if (game.mode !== 'title') granny.update(dt);
      const away = Math.hypot(who.x - K25.x, who.z - K25.z), was = open;
      open = away < (open ? 4.6 : 3.4);
      if (open !== was) { game.sound(open ? 'open' : 'close', K25); if (open) game.fetch('k25'); }
      ajar += ((open ? 1 : 0) - ajar) * (1 - Math.exp(-dt * 7));
      yard.setDoor('k25', ajar);
      game.audio.near(Math.max(0, Math.min(1, (8.5 - away) / 5.5)));
      if (who.z < K25.z - .25 && Math.abs(who.x - K25.x) < K25.w / 2) go();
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
