/* The yard as a place of the game (docs/engine.md): what you can use there, who answers, and the door of Κ25, which opens by itself
   when you come near and takes you in. What the yard looks like is in yard.js, and what is said there in src/content/talk.js.
   nearest() and within() serve every place: which spot is the player at, and has he walked out? */
import { BARRIERS, COURSES, GRANNY, THINGS, WORDS } from '../content/talk.js';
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

/* Granny says hello once, to whoever has walked about a little and comes within HELLO metres of her. Nothing else begins by itself. */
const HELLO = 4.2, WALKED = 1.5, FULL = 12;

/** Granny and the bag. She sits on the kerb near the place where the game starts, and what the player has to do is on the goal line
    from the first moment. She calls nobody: whoever comes near gets one hello, and whoever talks to her gets the bag and, in at most
    three short lines, what it is for, each when the one before has been read. Afterwards she has a word for whoever comes by.
    → { start(), update(dt, who), ready, spot }   ready: the pigeon has its bag, so there is something to go in for */
function bagOf(game, granny) {
  const mem = game.mem, say = (text, o) => game.say(text, { who: granny, from: granny.at, ...o });
  let spoke = false, saved = null, desk = false, more = [], gap = 0, from = null, greeted = false, fresh = false, stitch = 1;
  /* Where the arrow of the goal stands: over her head, and over the door with the light. */
  const TO = { bag: { at: { x: granny.at.x, y: granny.at.y + .75, z: granny.at.z } }, door: { at: { x: K25.x, y: K25.h + 1.5, z: K25.z + .1 } } };
  const day = () => new Date(Date.now() - 4 * 36e5).toLocaleDateString('sv');   /* whoever plays at two in the morning is still in yesterday */
  /** One line now, the rest one by one as each has been read. */
  const tell = lines => { const [first, ...rest] = [lines].flat(); say(first); more = rest; gap = 0; };
  function hand() {
    granny.give(game.hero, () => {
      mem.bag = true; mem.granny = Math.max(1, mem.granny ?? 0); game.keep(); spoke = true;
      game.hero.bag(FULL, { full: true }); game.sound('bag'); game.sound('tally', { delay: .35 });
      tell(GRANNY.bag);
    });
  }
  function talk() {
    if (!mem.bag) return hand();
    const { visit, turns } = GRANNY, days = mem.days?.length ?? 1, now = game.progress('k25'), first = !spoke;
    let line = null;
    if (first) line = fresh && days === 3 ? visit.third : fresh && days > 1 ? visit.day : desk ? visit.desk : now.doors && !now.saved ? visit.below : !now.doors ? visit.still : null;
    if (line === visit.desk) desk = false;
    if (!line) { const n = mem.talks ?? 0; line = turns[Math.min(n, turns.length - 1)]; mem.talks = n + 1; }
    spoke = true; mem.granny = (mem.granny ?? 0) + 1; game.keep();
    tell(line);
  }
  return {
    get ready() { return !!mem.bag; },
    start() {
      const today = day(), now = game.progress('k25');
      if (!mem.days?.includes(today)) { fresh = !!mem.days?.length; mem.days = [...mem.days ?? [], today]; game.keep(); }
      if (saved !== null && now.saved > saved) { desk = true; spoke = false; }
      saved = now.saved;
      more = []; from = null; greeted = !!mem.bag;
      granny.has(!mem.bag);
      if (mem.bag) game.hero.bag(FULL - now.signed);
    },
    update(dt, who) {
      from ??= { x: who.x, z: who.z };
      /* Her one hello: to whoever has left the spot where the game began, and has come her way. */
      if (!greeted && !game.ui.saying && Math.hypot(who.x - from.x, who.z - from.z) > WALKED && Math.hypot(who.x - granny.at.x, who.z - granny.at.z) < HELLO) { greeted = true; say(GRANNY.hello); }
      /* One thing at a time: the next of her lines waits until the one before has been read and sent away. */
      if (more.length && !game.ui.saying && (gap += dt) > .5) { say(more.shift()); gap = 0; }
      game.goal?.(mem.bag ? GRANNY.goals.door : GRANNY.goals.bag, mem.bag ? TO.door : TO.bag);
      /* Two needles, never quite in time. They stop while she talks, and while she holds the bag out. */
      if ((stitch -= dt) <= 0) { stitch = .55 + Math.random() * .9; if (!game.ui.saying && !granny.giving) game.sound('needles', { x: granny.at.x, z: granny.at.z, far: 5 }); }
    },
    spot: { id: 'granny', x: granny.seat?.x ?? granny.at.x, z: granny.seat?.z ?? granny.at.z, reach: 2, verb: GRANNY.verb, title: GRANNY.title, when: () => !granny.giving, do: talk }
  };
}

/** yard: what createYard() returns. */
export function live(game, yard) {
  const bark = id => game.say(BARRIERS[id], { about: id, from: driver });
  const thing = id => { const { name, verb, says, barrier } = THINGS[id]; return { id, title: name, verb, do: () => barrier ? bark(barrier) : game.say(says) }; };
  const entrance = d => {
    const { code, name, says, voice = 'door' } = COURSES[d.id], along = facing[d.face][0] ? 'd' : 'w';
    return { id: d.id, x: d.x, z: d.z, [along]: d.w, reach: 1.5, code, title: name, verb: WORDS.open, ...d.open && { when: ready }, do() {
      if (d.open) return game.resume(d.id);
      game.sound('locked'); yard.knock(d.id);
      game.say(says, { who: [code, name].filter(Boolean).join(' · '), voice });
    } };
  };
  const { x0, x1 } = NOTICE_BOARDS, bag = yard.granny ? bagOf(game, yard.granny) : null, ready = () => !bag || bag.ready;
  const spots = [
    ...DOORS.map(entrance), ...bag ? [bag.spot] : [],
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
      /* Held upright the picture is narrow: then it looks at granny, who has the bag, and not between her and the door. */
      if (!d) return globalThis.innerHeight < 480 ? { ...SPAWN, pitch: -.04 } : globalThis.innerWidth < globalThis.innerHeight ? { ...SPAWN, look: Math.atan2(SEAT.x - SPAWN.x, SEAT.z - SPAWN.z) + .12 } : SPAWN;
      const [fx, fz] = facing[d.face];
      return { x: d.x + fx * OUT, z: d.z + fz * OUT, yaw: Math.atan2(fx, fz) };
    },
    start() { bag?.start(); },
    update(dt, time, who) {
      if (game.mode !== 'title') bag?.update(dt, who);
      const away = Math.hypot(who.x - K25.x, who.z - K25.z), was = open;
      open = ready() && away < (open ? 4.6 : 3.4);
      if (open !== was) { game.sound(open ? 'open' : 'close', K25); if (open) game.fetch('k25'); }
      ajar += ((open ? 1 : 0) - ajar) * (1 - Math.exp(-dt * 7));
      yard.setDoor('k25', ajar);
      game.audio.near(Math.max(0, Math.min(1, (8.5 - away) / 5.5)));
      if (ready() && who.z < K25.z - .25 && Math.abs(who.x - K25.x) < K25.w / 2) game.resume('k25');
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
