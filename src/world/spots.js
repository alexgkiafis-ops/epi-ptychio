/* The yard as a place of the game (docs/engine.md): what you can use there, who answers, and the door of Κ25, which opens by itself
   when you come near and takes you in. What the yard looks like is in yard.js, and what is said there in src/content/talk.js.
   nearest() and within() serve every place: which spot is the player at, and has he walked out? */
import { BARRIERS, COURSES, GRANNY, THINGS, WORDS } from '../content/talk.js';
import { CLEANER, DOORS, LAMP, NOTICE_BOARDS, SOUTH, SPAWN, VANS, WET, door, facing } from './layout.js';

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
const K25 = door('k25'), OUT = 1.5;   /* metres in front of a door, where you stand when you have come out of it */
const van = id => VANS.find(v => v.id === id), driver = van('driver'), parked = van('parked');

/* Granny throws the bag as soon as somebody is this near her post, or this near the door of Κ25 without it. At CRY metres from the
   door she shouts the last thing after him. */
const UNDER = 2.5, PAST = 4, CRY = 6, CALLS = 40, FULL = 12;

/** Granny and the bag. The first minute of the game: she calls, the bag falls on whoever passes, she says what it is for. All of it
    while the player runs. Afterwards she has a word for whoever comes by.
    → { start(), update(dt, who), ready, spot }   ready: the pigeon has its bag, so there is something to go in for */
function bagOf(game, granny) {
  const mem = game.mem, say = (text, o) => game.say(text, { who: granny, from: granny.at, ...o });
  let next = null, wait = 0, since = 0, spoke = false, cry = false, saved = null, desk = false, mark = null;
  const day = () => new Date(Date.now() - 4 * 36e5).toLocaleDateString('sv');   /* whoever plays at two in the morning is still in yesterday */
  /** What is said next: when the last line has been read, or after so many seconds, but not at once. */
  const then = (secs, f) => { next = f; wait = secs; since = 0; };
  function fall() {
    next = null;
    granny.drop(game.hero, () => {
      mem.bag = true; mem.granny = Math.max(1, mem.granny ?? 0); game.keep(); spoke = true;
      game.hero.bag(FULL, { full: true }); game.sound('bag'); game.sound('tally', { delay: .35 }); game.shake(.18);
      say(GRANNY.bag); cry = true;
      then(CALLS, call);
    });
  }
  /** He is almost there: she points at the sun, and the sign over the door blinks once. */
  function shout() {
    cry = false; say(GRANNY.go); granny.point(3.2);
    mark = game.label({ text: 'Κ25', at: { x: K25.x, y: K25.h + .95, z: K25.z + .2 }, look: 'final hot', far: 40, through: true });
    then(1.1, () => { mark.remove(); mark = null; then(CALLS, call); });
  }
  function call() { if (!game.ui.saying) { say(GRANNY.lost); granny.point(2.5); } then(CALLS, call); }
  function talk() {
    const { visit, turns } = GRANNY, days = mem.days?.length ?? 1, now = game.progress('k25'), first = !spoke;
    let line = null;
    if (first) line = fresh && days === 3 ? visit.third : fresh && days > 1 ? visit.day : desk ? visit.desk : now.doors && !now.saved ? visit.below : !now.doors ? visit.still : null;
    if (line === visit.desk) desk = false;
    if (!line) { const n = mem.talks ?? 0; line = turns[Math.min(n, turns.length - 1)]; mem.talks = n + 1; }
    spoke = true; mem.granny = (mem.granny ?? 0) + 1; game.keep();
    say(line); then(CALLS, call);
  }
  let fresh = false, stitch = 1;
  return {
    get ready() { return !!mem.bag; },
    start() {
      const today = day(), now = game.progress('k25');
      if (!mem.days?.includes(today)) { fresh = !!mem.days?.length; mem.days = [...mem.days ?? [], today]; game.keep(); }
      if (saved !== null && now.saved > saved) { desk = true; spoke = false; }
      saved = now.saved;
      mark?.remove(); mark = null; cry = false;
      granny.has(!mem.bag);
      if (mem.bag) { game.hero.bag(FULL - now.signed); then(CALLS, call); } else then(.35, () => { say(GRANNY.hello); then(CALLS, () => { say(GRANNY.hello); }); });
    },
    update(dt, who) {
      if (!mem.bag && !granny.falling && (Math.hypot(who.x - LAMP.x, who.z - LAMP.z) < UNDER || Math.hypot(who.x - K25.x, who.z - K25.z) < PAST) && since > .1) fall();
      if (cry && !granny.falling && since > .9 && Math.hypot(who.x - K25.x, who.z - K25.z) < CRY) shout();
      since += dt;
      /* Two needles, never quite in time. They stop while she talks. */
      if ((stitch -= dt) <= 0) { stitch = .55 + Math.random() * .9; if (!game.ui.saying) game.sound('needles', { x: granny.at.x, z: granny.at.z, far: 5 }); }
      if (next && since > wait) { const f = next; next = null; f(); }
      /* Whoever has been in needs nobody to shout where it is. */
      if (next === call && game.progress('k25').doors) next = null;
    },
    spot: { id: 'granny', x: LAMP.x, z: LAMP.z, reach: 2, verb: GRANNY.verb, title: GRANNY.title, when: () => !!mem.bag && next !== null && wait === CALLS || !!mem.bag && next === null, do: talk }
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
      if (!d) return globalThis.innerHeight < 480 ? { ...SPAWN, pitch: -.04 } : SPAWN;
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
