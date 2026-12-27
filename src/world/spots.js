/* The yard as a place of the game (docs/engine.md): what you can use there, who answers for the current task, and the door of Κ25, which opens by itself
   when you come near and takes you in. What the yard looks like is in yard.js, and what is said there in src/content/talk.js.
   nearest() and within() serve every place: which spot is the player at, and has he walked out? */
import { UPPER, back } from '../courses/k25/hall/ways.js';
import { hasBag, takeBag } from '../content/bag.js';
import { BARRIERS, COURSES, GRANNY, THINGS, WORDS } from '../content/talk.js';
import { SOFAR, asleep, awake, ended, news as ofRoad, opened, through } from '../courses/k25/sofar.js';
import { save } from '../game/save.js';
import { CLEANER, DOORS, GRANNY as SEAT, MAKER, NOTICE_BOARDS, SOUTH, SPAWN, VANS, WET, door, facing } from './layout.js';
import { box } from '../engine/physics.js';

/** The spot the player is at and turned towards. A spot is a rectangle on the ground, w × d around (x, z), or whoever walks (who).
    `held` is kept a little longer, so it does not flicker. A spot with a y of its own cannot be reached from another floor.
    round: within so many metres it does not matter which way he looks (.7). More is for somebody one walks past, where nothing stops one before his face. */
export function nearest(list, x, z, yaw, held, y = 0) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw);
  let best = null, min = Infinity;
  for (const s of list) {
    const m = s.who ?? s, w = (s.w ?? 0) / 2, d = (s.d ?? 0) / 2, reach = s.reach ?? 1.6, mine = s === held;
    const dx = Math.max(m.x - w, Math.min(m.x + w, x)) - x, dz = Math.max(m.z - d, Math.min(m.z + d, z)) - z, away = Math.hypot(dx, dz);
    if (away > reach + (mine ? .25 : 0) || s.y !== undefined && Math.abs(s.y - y) > 1.5) continue;
    if (away > (s.round ?? .7) && (dx * sin + dz * cos) / away < (mine ? .1 : .3)) continue;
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
    as it has been taken she says where to go. Nobody goes to the class without it (user, 25/12/2026): whoever walks past her to the door hears her call
    after him, sees her hold it out, and the door stays shut until he has it (lacks). She never leaves: she sits here and knits for as long as the game lasts, and she is in the other country too
    (docs/world.md, «Η γιαγιά που ξέρει»). Whoever comes back from there hears how that can be, then a word for each thing he has got going again,
    and then how he gets back there, that the road goes on now, or that it does not yet (src/courses/k25/sofar.js). What she knits has a stripe for every region that is done. When the lecture is over it is finished: she gives it to him as she gave him the bag,
    and after the exam she hears how it went (docs/world.md, «Το τέλος», docs/places/hall.md, 7).
    needles: createNeedles() of src/player/scarf.js, or nothing in the tests.      other(): the goal of somebody else he is talking to at this moment, { text, … }, or null
    → { start(), update(dt), spot, lacks: he may not go in yet, call(): she calls after him, asks: { want, why } of the goal of the moment } */
const FAR = 6.5, PAUSE = 1;   /* metres. Whoever has gone this far is not listening any more. Seconds after her last line until she answers again: the E that closed it does not start it anew */
const K = () => save.course(K25.id);
/** What has opened in a course since he was last there, in one sentence, or null. For the start screen, which would else say what he was about to do then. */
export const news = course => course === K25.id ? ofRoad(K()) : null;
/** How far the story is: the sun has set in the other country, he has answered at the board, he has passed the exam and come out. */
const over = () => !!(K().awards.sunset || K().places.k25?.end), answered = () => !!K().places.k25?.answered, passed = () => !!(K().awards.passed || K().places['k25/hall']?.ended);
function grannyOf(game, granny, needles = null, other = () => null) {
  const mem = game.mem, { goals, turns } = GRANNY, { at } = granny, above = (p, up) => ({ at: { x: p.x, y: p.y + up, z: p.z } });
  const TO = { talk: above(at, .75), bag: above(at, .75), hall: above({ x: UPPER.x, y: UPPER.h, z: UPPER.z - .1 }, 1.45), door: above({ x: K25.x, y: K25.h, z: K25.z + .1 }, 1.5) };
  const near = () => Math.hypot(game.hero.x - at.x, game.hero.z - at.z) < FAR, offers = () => !!mem.told && !hasBag();
  /* What he has done there, and whether he has been there at all: she knows. */
  const land = () => save.course(K25.id).places, been = () => !!land()['k25/coast']?.seen, lit = () => land()['k25/land']?.lit ?? {};
  const E = GRANNY.end, scarfed = () => !!mem.scarf, holds = () => answered() && !!mem.scarfTold && !scarfed();
  const done = () => GRANNY.stripes.filter(id => lit()[id] || id === 'sun' && over()).length;
  let stitch = 1, busy = false, spoken = -9, asks = { want: null, why: null };   /* spoken: when the last line was still on the screen */
  /** The goal line, and what it asks and why: the tools read that back (probe.asks). */
  const goal = (text, o) => { asks = { want: o?.want ?? null, why: o?.why ?? null }; const now = other(); if (now) game.goal(now.text, now); else game.goal(game.ui.saying ? null : text, o); };
  /** The offer is there from the moment he asks. The lines may be cut short. */
  const tell = (id, lines, begin) => game.scene(id, async s => {
    if (!near()) return;
    begin?.();
    for (const line of lines) await (line.me ? s.say(null, line.me) : s.say(granny, line));
  }, { free: true });
  /** He is at the door without it. The first time the picture shows him where she sits and what she holds out to him: from then on one E takes it. */
  let calling = false;
  function call() {
    if (calling) return;
    const first = !mem.called, { x, z, yaw } = SEAT, before = (d, turn, y) => ({ x: x + Math.sin(yaw + turn) * d, y, z: z + Math.cos(yaw + turn) * d });
    calling = mem.called = mem.told = true; game.keep(); granny.offer(true);
    game.scene('call', async s => { try { if (first) s.look({ from: before(3.9, .3, 1.7), at: before(.4, .3, 1.25) }, { secs: .6 }); for (const line of GRANNY.calls) await s.say(granny, line); } finally { calling = false; } }, { free: true });
  }
  /** sent: he has heard that she will be on the hill (the coast asks for it). Whoever has been there already is not told. */
  function take() { granny.give(game.hero, () => { takeBag(game); tell('door', GRANNY.then, () => { mem.sent = true; game.keep(); }); }); }
  function put() {
    const on = () => { mem.scarf = true; game.keep(); game.sound('bag'); game.hero.act?.('cheer'); };
    if (needles) needles.give(game.hero, on); else on();
  }
  /** After the lecture: the scarf, and then she wants to hear about the exam. */
  function ending() {
    if (!scarfed()) return holds() ? put() : tell('scarf', passed() ? E.first.slice(0, 1) : E.first, () => { mem.scarfTold = true; game.keep(); needles?.offer(true); });
    if (passed() && mem.examTold !== true) return heard();
    const list = passed() ? E.after : E.turns, n = mem.ends ?? 0;
    mem.ends = n + 1; game.keep();
    return tell('ends', [list[n % list.length]]);
  }
  async function heard() {
    if (busy) return;
    busy = true;
    const { leaf, story } = await import('../courses/k25/hall/story.js'), best = Math.max(0, ...(K().places['k25/hall']?.done ?? []).filter(d => d.exam).map(d => d.points));
    game.scene('exam', async s => {
      try {
        if (!mem.examTold) {
          mem.examTold = 'grade'; game.keep();   /* she has seen the grade, only the story page is still owed */
          await s.say(granny, E.asks);
          game.hero.carry(leaf(best), { weight: .1, hold: true }); await s.wait(1.2);
          await s.say(granny, E.passed); s.pose(game.hero, 'cheer'); await s.wait(.8);
          await s.say(granny, E.warm);
        }
        if (s.left) return;
        mem.examTold = true; game.keep();
        game.panel(story(K(), () => game.panel(null))); game.sound('page');
      } finally { busy = false; game.hero.carry(null); }
    }, { free: true });
  }
  function talk() {
    if (answered()) return ending();
    if (over()) return tell('wait', E.wait);
    /* Whoever once ran past her has it as well (src/content/bag.js), and knows by now what has happened. */
    if (!mem.told && !hasBag()) return tell('first', GRANNY.first, () => { mem.told = true; game.keep(); granny.offer(true); });
    if (offers()) return take();
    if (been()) {
      const news = Object.keys(GRANNY.did).find(id => lit()[id] && !mem.heard?.[id]);
      if (!mem.woke) return tell('woke', GRANNY.woke[mem.sent ? 'told' : 'new'], () => { mem.woke = true; game.keep(); });
      if (news) return tell('news', [GRANNY.did[news]], () => { mem.heard = { ...mem.heard, [news]: true }; game.keep(); });
      const road = !mem.opened && opened(K()); if (road) return tell('opened', road, () => { mem.opened = true; game.keep(); });   /* the last time he was here it did not */
      return tell('back', [through(K()) ? SOFAR.granny : GRANNY.back]);
    }
    const n = mem.talks ?? 0;
    mem.talks = n + 1; game.keep();
    return tell('turn', [turns[Math.min(n, turns.length - 1)]]);
  }
  return {
    get asks() { return asks; }, get lacks() { return !hasBag(); }, call,
    start() { calling = false; granny.here(true); granny.has(!hasBag()); granny.offer(offers()); needles?.stripes(done()); needles?.away(answered()); if (holds()) needles?.offer(true); busy = false; },
    update(dt, time) {
      needles?.update(dt, time);
      if (game.ui.saying) spoken = game.time;
      if (over()) {
        const now = !answered() ? 'board' : !scarfed() ? holds() ? 'scarf' : 'talk' : !passed() ? 'hall' : mem.examTold !== true ? 'back' : 'free';
        goal(busy ? null : E.goals[now], { ...{ board: TO.door, scarf: TO.talk, talk: TO.talk, hall: TO.hall, back: TO.talk }[now], ...E.wants[now === 'scarf' ? 'talk' : now] });
        if (answered()) return;   /* nothing is left to knit */
      } else {
        const now = hasBag() ? 'door' : mem.told ? 'bag' : 'talk';
        if (ended(K())) goal(SOFAR.goal, SOFAR); else goal(goals[now], { ...TO[now], ...now !== 'door' || !been() ? GRANNY.wants[now] : through(K()) ? { ...GRANNY.wants.awake, ...awake(K()) } : { ...GRANNY.wants.again, ...asleep(K()) } });
      }
      /* Two needles, never quite in time. They stop while she talks, and while she holds the bag out. */
      if ((stitch -= dt) <= 0) { stitch = .55 + Math.random() * .9; if (!game.ui.saying && !granny.busy) game.sound('needles', { x: at.x, z: at.z, far: 5 }); }
    },
    spot: { id: 'granny', speaker: granny, x: granny.seat?.x ?? at.x, z: granny.seat?.z ?? at.z, reach: 2, verb: () => holds() ? E.scarf.verb : offers() ? GRANNY.bag.verb : GRANNY.verb, title: () => holds() ? E.scarf.title : offers() ? GRANNY.bag.title : GRANNY.title, when: () => !granny.giving && !needles?.giving && !(game.time - spoken < PAUSE), do: talk }
  };
}

/** yard: what createYard() returns. needles, doors: what the end of the story puts into it (src/player/scarf.js, src/courses/k25/hall/door.js).
    → the place, and joins(maker): the one who makes the game (maker.js) is there from now on. */
export function live(game, yard, { needles = null, doors = null } = {}) {
  let maker = null;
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
  const { x0, x1 } = NOTICE_BOARDS, granny = grannyOf(game, yard.granny, needles, () => maker?.goal ?? null), go = () => granny.lacks ? granny.call() : game.resume(K25.id);
  /* Without the bag the two leaves stay where they are, and one bumps into them. They are drawn already, this is only what is solid of them. */
  const leaves = box(K25.x - K25.w / 2, K25.x + K25.w / 2, K25.z - .3, K25.z, 0, K25.h, { tag: 'door', barrier: K25.id, cam: false });
  function bar(yes) { const { solids } = yard.world ?? {}; if (!solids || yes === solids.includes(leaves)) return; if (yes) solids.push(leaves); else solids.splice(solids.indexOf(leaves), 1); yard.world.grid = null; }
  const spots = [
    ...DOORS.map(entrance), granny.spot,
    /* The amphitheatre, where the exam is. Its door is on the wall only from the moment the lecture is over: until then the yard is as it always was.
       The other door of it is in the court behind the old pile, and nobody gets there. */
    { id: 'hall', x: UPPER.x, z: UPPER.z, w: 1.8, reach: 1.5, verb: WORDS.enter, title: WORDS.hall, when: answered, do: () => game.travel('k25/hall', { with: { door: 'up', exam: true } }) },
    { ...thing('board'), x: (x0 + x1) / 2, z: SOUTH, w: x1 - x0 },
    { ...thing('parked'), x: parked.x, z: parked.z, w: .6, d: .6, reach: 2.4 },
    { ...thing('note'), x: driver.x + 2.3, z: driver.z + .7, w: .4, d: 1, reach: 1.8 },
    { ...thing('guard'), x: CLEANER.x, z: CLEANER.z, reach: CLEANER.x - WET.x0 + 1 }
  ];

  let open = false, ajar = 0, shown = null, called = false, last = -99;   /* called: she has, since he came to the door. Before he touches it, so that it is never just a locked door. last: when. Whoever goes on pushing does not hear it at once again */
  return {
    task: () => [game.mem.told, game.mem.pack, game.mem.scarfTold, game.mem.scarf, game.mem.examTold].join('/'),
    ...yard, spots, sounds: new URL('../courses/k25/yard/sounds.js', import.meta.url), probe: { get asks() { return granny.asks; }, get maker() { return maker?.him ?? null; } },
    joins(m) { maker = m; spots.push(m.spot); },
    /** Whoever comes back from a course steps out of its own door. */
    spawn(from, how) {
      if (from === 'k25/hall') return back('up');   /* whichever door he took inside: the court behind the pile has no way out */
      if (from === 'trials') return MAKER.back;
      const d = door(from?.split('/')[0]);
      /* On a phone on its side the talk box is over the top of the picture, and the one who talks sits up there. */
      /* Held upright the picture is narrow: then it looks at granny, and not between her and the door. */
      if (!d) return globalThis.innerHeight < 480 ? { ...SPAWN, pitch: -.04 } : globalThis.innerWidth < globalThis.innerHeight ? { ...SPAWN, look: Math.atan2(SEAT.x - SPAWN.x, SEAT.z - SPAWN.z) + .12 } : SPAWN;
      const [fx, fz] = facing[d.face];
      return { x: d.x + fx * OUT, z: d.z + fz * OUT, yaw: Math.atan2(fx, fz) };
    },
    start(from) { granny.start(); maker?.start(from); bar(granny.lacks); called = false; if (doors?.group) doors.group.visible = answered(); if (answered()) game.fetch('k25/hall'); },
    stop() { maker?.stop(); },
    alive(dt, time, who) { yard.update(dt, time, who); },
    update(dt, time, who) {
      if (game.mode !== 'title') granny.update(dt, time);
      maker?.update(dt);
      const away = Math.hypot(who.x - K25.x, who.z - K25.z), was = open, shut = granny.lacks;
      bar(shut); open = !shut && away < (open ? 4.6 : 3.4);
      if (!shut || away > 8) called = false; else if (away < 4 && !called && game.mode !== 'title' && !game.ui.saying) { called = true; last = game.time; granny.call(); }
      if (open !== was) { game.sound(open ? 'open' : 'close', K25); if (open) game.fetch('k25'); }
      ajar += ((open ? 1 : 0) - ajar) * (1 - Math.exp(-dt * 7));
      yard.setDoor('k25', ajar);
      game.audio.near(Math.max(0, Math.min(1, (8.5 - away) / 5.5)));
      if (!shut && who.z < K25.z - .25 && Math.abs(who.x - K25.x) < K25.w / 2) go();
      /* The glass tube over the door of Κ25 fills as the class gets on. */
      const now = game.progress('k25');
      if (now !== shown) { shown = now; yard.setBar?.(now.bar); }
      yard.update(dt, time, who);
    },
    on: {
      insist(e) { if (e.barrier === K25.id) { if (!game.ui.saying && game.time - last > 9) { last = game.time; granny.call(); } } else if (!game.ui.saying || game.about !== e.barrier) bark(e.barrier); },
      slip() { bark('slip'); yard.guard.scold(); },
      /* B before he has the bag: a key that does nothing looks broken. */
      key(code) { if (code === 'KeyB' && granny.lacks && !game.ui.saying) game.say({ text: GRANNY.book }); }
    }
  };
}

/** It draws on a canvas as soon as it is loaded, so not before somebody wants to see it: the tests do not. */
export async function createPlace(game) {
  const [{ createYard }, { createNeedles }, { createDoors }] = await Promise.all([import('./yard.js'), import('../player/scarf.js'), import('../courses/k25/hall/door.js')]);
  const yard = createYard(), doors = createDoors(game, yard.world);
  yard.scene.add(doors.group);
  const place = live(game, yard, { needles: createNeedles(yard.granny), doors });
  /* He stands behind whoever starts, so nobody waits for him: he is brought and painted, a little in each frame, while the start screen is there already. Without him, if his file does not come, the yard
     is what it was. After the others he is painted in any case: every picture takes the next numbers of one die, and theirs stay the same. */
  place.whole = import('./maker.js').then(async m => { place.joins(await m.createMaker(game, yard)); game.prepare?.('yard'); }).catch(console.error);
  return place;
}
