/* The Βουνό (docs/places/mountain.md): the quarry where the rails end, the stone bridge that is built from both banks towards the middle, and the cable car. This file is the frame: the place, the people,
   who speaks, which station has its turn, the cabin, and what is on the screen. What there is to know without a picture is play.js, what is said is lines.js, what one sees is room.js with bridge.js,
   yard.js, deck.js and life.js, what is right is check.js, the papers are papers.js, and each station is made in a file of its own: station.js (createPile), arch.js (createGround, createCrane,
   createCrossing), cable.js (createRope, createRule, createBoth). It reads as plain/index.js does, on purpose.

   How it hangs together, as in coast/index.js
     mem          what is remembered (play.js). It only grows, and whatever is achieved is written at once, at the end of a talk
     update()     looks whose turn it is (turn() of play.js), and everything else follows from that and from mem: where everybody stands, what is built, what the goal line says.
                  So a reload, a way out in the middle and somebody who runs ahead need no case of their own
     tell()       one talk after the other, every line waits for E, and the player walks on meanwhile

   A STATION   createPile(ctx) → what it does, each may be left out but goal. null: nobody has built it yet, and it is passed by itself (see skipped() below)
     goal(now) → { text, want, why, at, hint } | null      what to do now: GOAL of play.js with what the station knows. now: { touch, speaks, sits }. speaks: who has the word, a name of WHO, or null.
                                                     null: here is nothing to do at this moment, and the goal of before stays
     talk: { despo() { … }, granny() { … } }         what somebody says when he is spoken to while this station has its turn. false: nothing of his own, and he says what he always says: grandma the hint of the
                                                     goal, everybody else says() of play.js. Whoever still has a paper for him (WAITS of play.js) is asked by the station that the paper belongs to,
                                                     whoever's turn it is by then: talk.stavros() of createCrossing, talk.eleftheria() of createBoth
     people() → { granny: P.granny.ground, despo: … }   where they are to be now (a point, with way: the corners before it, if they are not to go straight; seat: so high he sits there), while this station has its
                                                     turn. They go there on their own feet. Whoever is not named is where the frame has him: homes() below, and for most of it that will do. Grandma: beside
                                                     him ('beside') until he is near her place, and then there
     view() → a machine | a picture | null           the picture while he is at work: something that was laid (its own .frame), { from, at, across } or a function of the width and height of the screen, always the
                                                     same object for the same picture. ctx.on(machine) says whether he is on it
     insist(barrier) → true                          he pushes against something that is shut (BARRIERS of lines.js has their names), and the station has said something about it itself. Otherwise the pigeon has
                                                     its one thought
     board()                                         he has pressed E at the ladder of the cable car, wanting to get in. Without it he hears what is missing there (BARRIERS, 'cabin.…')
     spots: [ … ]                                    what else E does here, as in docs/engine.md. They exist all the time, so give them a when(). None answers while something is being shown
     update(dt, time, who, mine)                     in every frame. mine: this station has its turn
     load()                                          everything of its own as mem says it, at once: when he comes in, and after restart(). The place itself (the wagonette, the bridge, the stones on the ground,
                                                     the rope, the lamps) stands already as stands(mem) of play.js has it: a station only moves it from there
     restart()  begun()                              forgets what is not finished here, and only that. begun(): is there anything of the kind? Then the menu offers it
     stop()                                          he goes away

   CTX   what a station gets
     game mem shared room hero lines                 lines: all of lines.js            P   room.points
     WHO                                             { granny, driver, despo, stavros, mitsos, eleftheria } and the six of room.folk by their names (FOLK of play.js): the characters
     keep()   did(key, value = true)                 writes the memory down · mem[key] = value, and writes it down. The texts that he makes: keepText(mem, key, text) of play.js, and then keep()
     tell(who, lines, { between, shows, still, first })   → a promise, kept when it has been read. who: a name of WHO, or null for what the pigeon thinks. lines: a text, a list, or [[who, text]…].
                                                     between(i): before each line. shows: [null, picture]: what the camera shows while line i is there. still(): false, and what is left is not said.
                                                     first: before everything else that waits to be said
     ask(who, text, options)                         → a promise of 0 for the first answer
     act(goal, async s => { … }, view)               something happens and he looks on: nothing answers his E, `goal` is the goal line ({ text, want, why }), and the camera has `view`, if there is one. One at a
                                                     time → a promise of what it returns. s: as in game.scene
     film(s, [{ from, at, across, secs, hold, each }…])   inside act(): the camera shows something for some seconds, and E gives it back
     exam(id, sheet, { give, after, award, seat, skills, view })   a paper, `give` before and `after` afterwards, said by WHO[id]. It writes mem.sheets[id] → true when it is written. Put away it stays with
                                                     him, and the way goes on (mem.over)
     lay(machine, id)                                puts it into the place: its picture, what is solid, its spots, and its update() in every frame → the machine. A drawing on the ground or the board of the crane.
                                                     things[id]
     on(machine, more)                               is he on it? A little further out than in, so that nobody stands on the line
     near(a, b, r)   wrong(id)                       two points within r metres · the same mistake again → 1, 2, 3…
     panel(id, make)                                 what hangs on the screen: make() builds it when `id` is not there yet. panel(null): nothing     button row word: the pieces of ui/pieces.js
     busy()   talking()                              something is being shown, written or ridden · somebody has the word
     sides(west, east, round)                        → a function for people(): where grandma stands beside a drawing, on the side where he is. round: the corners from west to east, so that she never walks across it
     sit()   ring()   rise()                         he sits down in the cabin at the ladder (and grandma beside him, if the row can start: mem.both) · he rings the bell: false if he got off before · he gets
                                                     off. Each a promise.       sits(): true while he sits there       bench.may = false: he may not get off now
     hops(id, to, { sits })                          somebody jumps onto something, or down from it: to: { x, y, z, yaw }, and if it moves he goes with it. sits: the pose there ('sit', 'knit'), y is then the
                                                     top of the seat. Without it he stands on his own feet afterwards → a promise
     dress()                                         the whole place as stands(mem) has it, at once
     walks                                           send(), seen() … of src/game/walks.js
     views                                           pictures that more than one needs: cable (its station up on the rock, and the Tower behind), gate (the wagonette in the only opening), gap (the first opening of the
                                                     bridge), second (the other one), below (bridge and station, from the first terrace)
     pause(secs)                                     so many seconds of the game */
import { createWalks } from '../../../game/walks.js';
import { OPEN } from '../../../game/places.js';
import { role } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { createAnswer } from '../../../ui/answer.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { button, row, word } from '../../../ui/pieces.js';
import { clear as wideOpen, shut } from '../class/eyes.js';
import { SEATS } from '../class/seats.js';
import { createRide } from '../land/ride.js';
import * as L from './lines.js';
import { FOLK, GOAL, STATIONS, WAITS, after, barrier, keepText, lit, next, says, stands, steady, turn } from './play.js';
import { createRoom } from './room.js';

const near = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r, E = Math.PI / 2;
/* Δέσπω the stonemason: a goat of the mountain, broad in the shoulders, in an apron white with dust, a kerchief over her horns. Μήτσος of the cable car: a big brown bear in the blue of the railway, with a red cap
   and a moustache. The driver: as at the window of his engine (plain/train.js), here on his own feet. The two students look as in class (class/seats.js: 'stack' and 'free'). */
const student = (id, voice) => { const { name, look } = SEATS.find(s => s.id === id); return { name, voice, look }; };
const LOOKS = {
  driver: { name: 'Μηχανοδηγός', voice: { like: 'argyris', pitch: .82, rough: .3 }, look: { species: 'tortoise', build: ['short', { tall: 1.36, round: .85, legs: .27 }], top: ['vest', '#3d4f7a', '#e8d6b0'], bottom: ['trousers', '#3a3542'], shoes: ['boots', '#2a2430'], extras: ['cap', 'moustache'], hat: '#26364f', hat2: '#f2c230', hair: '#d8cdbc', face: { lids: .3 } } },
  despo: { name: 'Δέσπω', voice: 'thought', look: { species: 'goat', build: ['broad', { tall: 1.66, round: .62, head: .28 }], fur: '#eadfca', alt: '#fbf5e8', top: ['apron', '#7c64a6', '#f3e8da'], bottom: ['trousers', '#6a5a52'], shoes: ['boots', '#4a3a30'], extras: ['beanie'], hat: '#d9725a', hat2: '#f3e0b0', marks: ['freckles'], face: { lids: .28, frown: .12 }, style: { bounce: .7, swing: .8 } } },
  mitsos: { name: 'Μήτσος', voice: 'door', look: { species: 'bear', build: ['broad', { tall: 1.84, round: .8 }], fur: '#8f6540', alt: '#e2c39a', top: ['uniform', '#35557e', '#f2b530'], bottom: ['trousers', '#2f3a52'], shoes: ['boots', '#2a2430'], extras: ['cap', 'moustache', 'lanyard'], hat: '#c8322a', hat2: '#f2b530', hair: '#4a3020', lanyard: '#f2b530', face: { lids: .38, frown: .05 }, style: { bounce: .5, swing: .6 } } },
  stavros: student('stack', { like: 'mouse', pitch: .95 }), eleftheria: student('free', { like: 'crow', pitch: .95 })
};
const CHAIRS = { stavros: 'stack', eleftheria: 'free' };
/* What the pieces of the place do (room.heard) has the same name in sounds.js, but for these. */
const HEARD = { step: 'step-stone' };

/* ---------- Pictures for the few seconds the camera is not his ---------- */
/* across: what a phone held upright must show too. On a phone on its side the talk lies over the lower third, and over the upper one as long as he stands at a drawing: there it looks so much lower, or
   higher, and what is spoken of stands clear of it. */
let onTop = () => false;
const lies = (w, h) => w > h && h < 480, lower = ({ at, ...shot }, by) => (w, h) => ({ ...shot, at: lies(w, h) ? { ...at, y: at.y + (onTop() ? by : -by) } : at });
const VIEWS = {
  cable: lower({ from: { x: -20, y: 22, z: 32 }, at: { x: -74, y: 30, z: -2 }, across: 24 }, 5), gate: lower({ from: { x: 47.5, y: 3, z: -2.6 }, at: { x: 40.4, y: 1, z: .4 }, across: 7 }, .8), below: lower({ from: { x: -9.6, y: 13.4, z: 13.6 }, at: { x: 24, y: 0, z: 1 }, across: 30 }, 3),
  /* the bridge always from the north: there one reads it as one walks */
  gap: lower({ from: { x: 23, y: 5, z: -13 }, at: { x: 20.6, y: .2, z: 0 }, across: 21 }, 1.4), second: lower({ from: { x: 14, y: 4.5, z: -11 }, at: { x: 12.4, y: -.2, z: 0 }, across: 9 }, 1)
};

/* Every station that is there. */
const FILES = import.meta.glob(['./station.js', './arch.js', './cable.js'], { eager: true });
const MAKE = { pile: ['station', 'createPile'], ground: ['arch', 'createGround'], crane: ['arch', 'createCrane'], crossing: ['arch', 'createCrossing'], rope: ['cable', 'createRope'], rule: ['cable', 'createRule'], both: ['cable', 'createBoth'] };

export function createPlace(game) {
  const { mem, shared } = game, h = game.hero, keep = () => game.keep(), room = createRoom(game), { scene, world, points: P } = room, spots = [], ui = document.getElementById('ui');
  const did = (key, value = true) => { mem[key] = value; keep(); }, open = () => OPEN.includes('k25/plateau');

  /* ---------- People ---------- */
  const person_ = (id, at) => { const { look, ...o } = LOOKS[id]; return game.actor({ id, ...o, model: person(look), ...at, give: .1 }); };
  room.heard = (what, { x, z }) => game.sound(HEARD[what] ?? what, { x, z });
  const WHO = { granny: game.actor({ ...role('granny'), ...P.granny.station, give: .2 }), driver: person_('driver', P.driver.gate), despo: person_('despo', P.despo.ravine), stavros: person_('stavros', P.stavros.bank), mitsos: person_('mitsos', P.mitsos), eleftheria: person_('eleftheria', P.granny.deck) }, granny = WHO.granny;
  for (const { id, actor } of room.folk) WHO[id] = actor;   /* those who work here (life.js) */
  const walks = createWalks(game, { world, talks: () => WHO[speaker] ?? null });

  /* ---------- Talk: one after the other ---------- */
  const line = [];
  let talking = false, speaker = null, spoken = -9;   /* speaker: a name of WHO. spoken: when the last line was still on the screen */
  function tell(by, lines, { between, shows, still, first = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? l : [by, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line[first ? 'unshift' : 'push']({ all, between, shows, still, done }); talk(); });
  }
  const ask = (by, text, options) => new Promise(done => { line.push({ all: [[by, text]], options, done }); talk(); });
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) {
        const t = line.shift();
        for (const [i, [by, text]] of t.all.entries()) {
          if (t.still && !t.still()) break;
          t.between?.(i); shown = t.shows?.[i] ?? null; speaker = by; camera(0);
          if (t.options) t.done(await s.ask(WHO[by] ?? null, text, t.options)); else await s.say(WHO[by] ?? null, text);
        }
        shown = null; if (!t.options) t.done();
        await 0; speaker = line.length ? line[0].all[0][0] : null;   /* whoever waited for the end of it may have more to say */
        await s.wait(.05);
      }
    }, { free: true }).then(() => { talking = false; speaker = null; talk(); });
  }
  const pause = secs => game.scene(`pause ${++pauses % 8}`, s => s.wait(secs), { free: true });
  let pauses = 0;
  const wrong = id => { const n = (counts.get(id) ?? 0) + 1; counts.set(id, n); mem.fails = { ...mem.fails, [id]: Math.max(n, mem.fails?.[id] ?? 0) }; keep(); return n; }, counts = new Map();

  /* ---------- Something happens, and he looks on ---------- */
  let doing = null, paper = null, shown = null;   /* doing: { goal, view }. shown: a picture, for as long as somebody speaks of it */
  const busy = () => !!doing || !!paper || !!bench.on || !!away;
  function act(goal, f, view = null) {
    if (doing) return Promise.resolve(null);
    doing = { goal, view }; panel(null);
    return game.scene('act', async s => { try { return await f(s); } finally { doing = null; } }, { free: true });
  }
  async function film(s, shots) {
    let free = false, ready = false;   /* the E that closed the last line, or one too many, does not take the film away */
    const go = () => { free = ready; }, was = doing;
    setTimeout(() => { ready = true; }, 700); panel(null); game.keys({ KeyE: go, Enter: go, Space: go }, { free: false });
    if (was) was.film = true;
    try {
      for (const { from, at, across, secs, hold = 0, each } of shots) {
        if (free) { each?.(1); continue; }
        s.look({ from, at, across }, { secs });
        for (let t = 0; t < secs + hold && !free && !s.skipped; t += .1) { await s.wait(.1); each?.(Math.min(1, t / (secs + hold))); }
        each?.(1);
      }
    } finally { game.keys(null); if (was) was.film = false; }
  }
  async function exam(id, sheet, { give = [], after: then = [], award, seat, skills = [], view = null } = {}) {
    if (exam.on || busy()) return false;
    exam.on = true;
    try {
      if (!mem.drafts?.[id]) await tell(id, give);
      const got = await game.scene('sheet', async s => {
        panel(null); paper = createAnswer(game, sheet, { reader: 'Η γιαγιά', beside: true, keep: kept => { mem.drafts = { ...mem.drafts, [id]: { kept } }; keep(); } });   /* whoever leaves by the menu finds it as it was */
        paper.view = view;
        try { return await paper.write(s, mem.drafts?.[id]?.kept); } finally { paper.remove(); paper = null; hung = null; }
      }, { free: true });
      for (const w of got.wrong ?? []) if (w.skill) game.lost([w.skill], { spot: `sheet-${id}` });
      mem.drafts = { ...mem.drafts, [id]: { kept: got.kept } };
      if (!got.done) { keep(); waitsNot(id); await tell(id, L.LATER); return false; }
      mem.sheets = { ...mem.sheets, [id]: true };
      keep(); if (award) game.award(award); if (seat) game.rescue(seat); if (skills.length) game.won(skills, { spot: `sheet-${id}`, hard: 2 });
      await tell(id, then);
      return true;
    } finally { exam.on = false; }
  }
  /** Nobody is held by a paper: put away, or passed by on the way up, it stays with whoever has it, and the way goes on. */
  function waitsNot(who) { if (!mem[WAITS[who].after] || mem.sheets?.[who] || mem.over?.[who]) return; mem.over = { ...mem.over, [who]: true }; keep(); }

  /* ---------- What is laid down in the place: the drawings and the board of the crane ---------- */
  const things = {}, laid = [];
  function lay(thing, id = thing.id) {
    const old = things[id];   /* another one in its place */
    if (old) { scene.remove(old.group); laid.splice(laid.indexOf(old), 1); for (const s of old.solids ?? []) world.solids.splice(world.solids.indexOf(s), 1); for (const s of old.spots ?? []) spots.splice(spots.indexOf(s), 1); if (framed === old) framed = null; }
    scene.add(thing.group); world.solids.push(...thing.solids ?? []); world.grid = null; spots.push(...(thing.spots ?? []).map(quietly)); things[id] = thing; laid.push(thing); return thing;
  }
  const inside = (t, more) => !!t?.inside?.(h.x, h.z, more) && Math.abs((t.y ?? middle(t)?.y ?? h.y) - h.y) < 4;   /* what lies on the deck is not under his feet down in the yard */
  onTop = () => laid.some(t => inside(t, 2.5));
  const on = (thing, more = 0) => inside(thing, (framed === thing ? 1.9 : .5) + more), middle = t => { if (!t.plan) return t.where(); const { x, y } = t.plan.box; return t.plan.world(x, y); };
  /** Nothing answers his E while something is being shown. */
  function quietly(spot) { const { when } = spot; if (!spot.ground) spot.when = () => !busy() && (!when || when()); return spot; }

  /* ---------- Onto something that moves, and down again ---------- */
  const LAP = .42, carried = new Map();   /* LAP: from the feet of somebody who sits to his seat. carried: name → { a, to, sits, from, deck, k, done } */
  function hops(id, to, { sits = null, now = false } = {}) {
    const a = WHO[id], from = { x: a.x, y: a.y, z: a.z }, deck = { ...from, yaw: a.yaw, ground: a.y };
    carried.get(id)?.done?.(); walks.halt(a); a.seat(null); a.pose('idle'); a.aboard(deck);
    return new Promise(done => { carried.set(id, { a, to, sits, from, deck, k: now ? 1 : 0, done }); if (now) carry(0); });
  }
  function carry(dt) {
    for (const [id, c] of carried) {
      const { a, to, from, deck } = c, k = c.k = Math.min(1, c.k + dt / .5), low = c.sits ? LAP : 0;
      Object.assign(deck, { x: from.x + (to.x - from.x) * k, y: from.y + (to.y - low - from.y) * k + 1.8 * k * (1 - k), z: from.z + (to.z - from.z) * k, yaw: to.yaw ?? deck.yaw, ground: to.ground ?? to.y - low });
      if (k < 1 || !c.done) continue;
      const { done } = c; c.done = null;
      if (c.sits) { a.seat(LAP); a.pose(c.sits); } else { carried.delete(id); a.aboard(null); a.place(to.x, to.z, deck.yaw, to.y); }
      done();
    }
  }
  /** Back on his own feet, at once. */
  function stand(id) { const c = carried.get(id); if (!c) return; carried.delete(id); c.done?.(); c.a.aboard(null); c.a.seat(null); c.a.pose('idle'); }

  /* ---------- The cabin at the ladder ---------- */
  /* He sits down in it, grandma beside him with her knitting. The camera is his, and until he rings he may get off again. */
  const bench = { on: false, may: true, rings: null, hasted: false }, ride = createRide(game);
  async function sit() {
    if (bench.on) return true;
    bench.on = bench.may = true; bench.rings = null; panel(null);
    const s = room.rope.seat;
    h.face(s.x, s.z); await h.fly({ x: s.x, y: s.y, z: s.z }, .7, { arc: .5 });
    if (!bench.on) return false;
    if (mem.both) comesToo();
    h.act('seat', Infinity); h.freeze('calm');
    game.frame({ reach: 7.5, up: 1.7, pitch: .24, yaw: s.yaw + .5 }, 1); game.frame(null, 0);   /* a little from the side: what hangs behind him hangs in one line with him */
    game.board({
      get spot() { return talking ? null : bench.rings ? bell : bench.may ? off : null; },
      tick() { const p = room.rope.seat, { input } = game; if (bench.may && !talking && input && (input.right || input.ahead)) rise(); return bench.on ? { x: p.x, y: p.y, z: p.z, yaw: p.yaw, ground: p.ground ?? p.y - LAP } : null; }, lost() { bench.on = false; }
    });
    return true;
  }
  const bell = { id: 'bell', x: 0, z: 0, verb: 'Χτύπα', title: 'Καμπανάκι', do() { const { rings } = bench; bench.rings = null; rings(true); } }, off = { id: 'off', x: 0, z: 0, verb: 'Κατέβα', title: 'Καμπίνα', do: () => rise() };
  /** She gets in after him. If she is not there yet she comes first. */
  async function comesToo() {
    walks.halt(granny); const p = room.rope.seat2;
    if (!near(granny, p, 3)) await Promise.race([granny.walk(P.ladder.x, P.ladder.z, { run: true, y: P.ladder.y }), pause(3)]);
    if (bench.on) hops('granny', p, { sits: 'knit' });
  }
  /** It is always he who sends it off. Until he does he may get off again. */
  async function ring() {
    if (!await new Promise(done => { bench.rings = done; })) return false;
    room.bell(); await pause(.9);
    return bench.on;
  }
  async function rise() {
    if (!bench.on || bench.leaves) return;
    bench.leaves = true; bench.rings?.(false); bench.rings = null;
    game.board(null); bench.on = false; h.freeze(false); h.act(null);
    const p = P.ladder; await h.fly({ x: p.x, y: p.y, z: p.z }, .6, { arc: .5 });
    if (carried.has('granny')) await hops('granny', { x: p.x + 1.3, y: p.y, z: p.z + .4, yaw: 0 });
    bench.leaves = false; post = null;
  }

  /* ---------- From the plain with its train, and on to the plateau with the cabin (land/ride.js) ---------- */
  let away = null;   /* 'train' or 'cable': he is under way between two regions. The vehicle is that of ride.js, and grandma sits beside him in it */
  const lap = { x: 0, y: 0, z: 0, yaw: 0 };
  function rides({ id: by, on: goes }) {
    away = goes ? by : null;
    if (by === 'train') room.train.put?.(goes ? 'away' : 'stop'); else room.rope.away(goes);
    if (goes) { besides(); hops('granny', lap, { sits: 'knit', now: true }); return; }
    seamless = false; hops('granny', beside()).then(() => { post = null; });
  }
  /** On his left, as wide as the bench of the train. In the cabin he may turn round, and she stays on her side of it. */
  function besides() { const { seat, seat2 } = room.rope, cabin = away === 'cable', yaw = cabin ? seat2.yaw : h.yaw; Object.assign(lap, { x: h.x + (cabin ? seat2.x - seat.x : Math.cos(yaw) * 1.06), y: h.y, z: h.z + (cabin ? seat2.z - seat.z : -Math.sin(yaw) * 1.06), yaw }); }

  /* ---------- The stations ---------- */
  const ctx = { game, mem, shared, room, P, WHO, hero: h, lines: L, views: VIEWS, keep, did, tell, ask, act, film, exam, lay, things, on, near, wrong, panel, button, row, word, busy, talking: () => talking, sides, sit, ring, rise, bench, sits: () => bench.on, hops, dress, walks, pause };
  /** Off the train: where one goes from here. */
  const arrive = {
    goal: now => GOAL.arrive(mem, now), people: () => ({ driver: away || seamless ? GREETS : arrive.at ??= { x: h.x - 2.9, y: h.y, z: h.z + .5, yaw: E } }),   /* he comes to where they have got off */
    update(dt, time, who, mine) {
      if (!mine || arrive.on || away || !near(granny, h, 6) || !near(WHO.driver, h, 4.5)) return;
      arrive.on = true; tell(null, L.ARRIVE, { shows: [null, VIEWS.cable] }).then(() => { arrive.on = false; did('met'); });
    }, load() { arrive.on = false; arrive.at = null; }
  };
  /** On the first terrace, once: from up here one sees the bridge and the station together. */
  function looksDown() {
    if (mem.terrace || looksDown.on || (mem.step ?? 0) < 3 || h.y < 8 || h.y > 12 || talking || busy() || !near(h, P.stairsTop, 7) || !near(granny, h, 6)) return;
    looksDown.on = true; tell('granny', L.ROPE.down, { shows: [VIEWS.below] }).then(() => { looksDown.on = false; did('terrace'); });
  }
  /** The last station. As long as the plateau is not there the cabin leaves with him all the same, and he falls asleep in it: he wakes up in class. Whoever comes back finds it at the ladder. */
  const leave = {
    goal: now => mem.gone && !open() && !now.sits ? { ...L.SOFAR, text: L.SOFAR.goal, at: null, hint: L.IDLE.leave } : GOAL.leave(mem, now),
    async board() {
      if (!await sit() || !await ring()) return;
      if (open()) { did('gone'); ride('cable', { vehicle: room.rope.vehicle(), start: 'cable', say: [...L.LEAVING.ride, ...L.LEAVING.high, L.LEAVING.cold].map((text, i) => ({ at: .06 + i * .15, who: granny, text })) }); return; }
      bench.may = false;
      act(L.GOALS.leave.ride, async s => {
        game.sound('cable', h); room.rope.leave(1);
        await s.wait(2.4); await tell('granny', L.LEAVING.ride); await s.wait(1.6); await tell('granny', [...L.LEAVING.high, L.LEAVING.sleep]); did('gone');
        await shut(1.6); if (bench.on && !await game.travel('k25')) wideOpen();
      });
    }
  };
  /** Nobody has built it yet: its goals are those of play.js, and each piece of it (STEPS) is done as soon as he stands where the goal points, or after two seconds where it points nowhere. */
  const skipped = id => {
    let t = 0;
    const pass = () => { const piece = next(mem); if (!piece) return; Object.assign(mem, after(mem, piece)); keep(); t = 0; dress(); for (const s of Object.values(S)) s.load?.(); };
    return { skipped: true, pass, goal: now => GOAL[id](mem, now), update(dt, time, who, mine) { if (!mine || talking || busy()) return; const p = point(want); t = !p || near(p, h, 2.6) ? t + dt : 0; if (t > (p ? .8 : 2)) pass(); } };
  };
  const S = Object.fromEntries(STATIONS.map(id => { const [file, make] = MAKE[id] ?? []; return [id, { arrive, leave }[id] ?? FILES[`./${file}.js`]?.[make]?.(ctx) ?? skipped(id)]; }));
  for (const s of Object.values(S)) spots.push(...(s.spots ?? []).map(quietly));
  let id = turn(mem);   /* the station that has its turn */
  /** The whole place as mem has it, at once. */
  function dress() {
    const { cart, sacks, bridge, open: over, hold, ground, closed, row: hangs, lamps } = stands(mem);
    room.cart.put(cart); room.sacks.put(sacks); room.bridge.put(bridge); room.bridge.open(over); room.crane.hold(hold); room.ground.put(ground); if (closed) room.ground.close({ fast: true });
    room.rope.put(hangs); room.rope.door(!!mem.both); for (const [name, yes] of Object.entries(lamps)) room.lamp(name, yes); room.folk.after(over, { now: true }); tunes(.05);
  }
  /** One more layer of the music for each thing that works again. */
  function tunes(secs) { for (const [layer, plays] of [['hoist', mem.cart], ['shafts', mem.step], ['lift', mem.step > 2], ['cable', mem.both]]) game.audio.layer(layer, plays ? 1 : 0, secs); }
  /** What the rest of the country sees of it: the quarry far away, the cabins of the next mountain. And over the bridge the donkey goes first. */
  function lights() { for (const k of Object.keys(lit(mem))) if (!shared.lit?.[k]) { shared.lit = { ...shared.lit, [k]: true }; keep(); if (k === 'bridge') room.folk.after(true); } }

  /* ---------- Who stands where ---------- */
  /* on: he sits on something, y is its top: the stone of the crane, which moves, the bench on the deck, the stairs. GREETS: where the driver waits for the train */
  const STONE = { on: 'sit' }, HOME = { mitsos: P.mitsos, eleftheria: { ...P.bench, y: P.bench.y + .47, on: 'sit' } }, GREETS = { x: P.arrive.x - 2.9, y: P.arrive.y, z: P.arrive.z + .7, yaw: E }, STEP = { on: 'sit', x: 7.3, y: .62, z: P.stavros.step.z, yaw: E, foot: { x: 8.8, y: 0, z: P.stavros.step.z, yaw: E } };
  /** Where everybody is when no station says anything else. */
  const homes = () => {
    const { ground = 0, step = 0 } = mem, { granny: hers, despo = {}, stavros = {}, driver = {} } = P;
    return {
      granny: { pile: mem.blocked ? hers.pile : hers.gate, ground: mem.letter ? hers.ground : hers.ravine, crane: step === 1 && !mem.gap ? hers.ravine : hers.board, crossing: mem.crossed ? hers.far : null, rope: mem.mitsos ? hers.deck : null, rule: hers.rule, both: hers.deck, leave: hers.ladder }[id] ?? 'beside', driver: mem.letter ? driver.platform : mem.blocked ? driver.pile : driver.gate, despo: !mem.letter ? despo.ravine : ground < 4 ? despo.ground : mem.crossed ? despo.far : despo.board,
      stavros: !step ? STONE : step < 3 ? stavros.bank : STEP, ...HOME
    };
  };
  let seamless = false;   /* he has come with the train just now, and she with him */
  let post = null; const posts = {};   /* post: where grandma has been sent, or 'beside' */
  function move(now = false) {
    const to = { ...homes(), ...S[id].people?.() };
    if (!bench.on && !bench.leaves && !away && !carried.has('granny') && !(talking && speaker === 'granny' && !now)) {
      const p = to.granny, there = p !== 'beside' && p && near(h, p, post === p ? 16 : 11) ? p : 'beside';
      if (now) { post = there; walks.halt(granny); if (there !== 'beside' || !seamless || !walks.meet(granny)) { const q = there === 'beside' ? beside() : there; granny.place(q.x, q.z, q.yaw ?? h.yaw, q.y); } if (there === 'beside') walks.beside(granny); }
      else if (there !== post) { post = there; if (there === 'beside') walks.beside(granny); else walks.send(granny, there, { way: there.way }); }
    }
    for (const who of ['driver', 'despo', 'stavros', 'mitsos', 'eleftheria']) {
      const a = WHO[who], p = to[who];
      if (!p || posts[who] === p || talking && speaker === who && !now) continue;
      if (p.on) {   /* when a place opens everybody is put on its floor once: he sits down in the frame after that. Otherwise he walks there first */
        if (now) continue;
        const fresh = !posts[who], seat = p === STONE ? room.crane.seat : p, sits = p.on; posts[who] = p;
        if (fresh) hops(who, seat, { sits, now: true }); else { a.seat(null); a.pose('idle'); walks.send(a, p.foot, { then: () => hops(who, seat, { sits }) }); }
        continue;
      }
      posts[who] = p; const sits = () => { a.seat(p.seat ?? null); a.pose(p.seat ? 'sit' : 'idle'); };
      if (now) { stand(who); a.place(p.x, p.z, p.yaw ?? 0, p.y); sits(); }
      else if (carried.has(who)) hops(who, P[who]?.down ?? p).then(() => a.walk(p.x, p.z, { y: p.y, yaw: p.yaw, through: true })).then(sits);   /* off his stone, and down over the others: for everybody else the bridge is still shut */
      else { a.seat(null); a.pose('idle'); walks.send(a, p, { way: p.way, then: sits }); }
    }
  }
  function sides(west, east, round) {
    const L_ = { ...west, way: [] }, R_ = { ...east, way: [] }, middle = (west.x + east.x) / 2, far = (east.x - west.x) / 4; let now = null, since = 0;
    return () => {
      const away = now && (now === R_ ? middle - h.x : h.x - middle) > far; if (!away) since = game.time;   /* not for every step to and fro: only when he has been over there for a while */
      const to = !now ? h.x < middle ? L_ : R_ : away && game.time - since > 2.5 && !talking ? now === R_ ? L_ : R_ : now;
      if (to !== now) { to.way = now && near(granny, now, 4) ? to === R_ ? round : [...round].reverse() : []; now = to; }
      return now;
    };
  }
  /** A place beside him, where there is room. */
  function beside() { for (const a of [E, -E, Math.PI, 2.2, -2.2]) { const p = { x: h.x + Math.sin(h.yaw + a) * 1.5, z: h.z + Math.cos(h.yaw + a) * 1.5, yaw: h.yaw, y: h.y }; if (!world.solids.some(s => s.y1 > h.y + .3 && s.y0 < h.y + 1.4 && s.x0 < p.x + .4 && s.x1 > p.x - .4 && s.z0 < p.z + .4 && s.z1 > p.z - .4)) return p; } return { x: h.x, z: h.z + 1.5, yaw: h.yaw, y: h.y }; }

  /* ---------- What can be used ---------- */
  const PAUSE = 1, rested = spot => { const { when } = spot; spot.when = () => game.time - spoken > PAUSE && (!when || when()); return quietly(spot); };   /* the E that closed the last line is often pressed once too often */
  /** The station whose paper he still has. */
  const paperOf = who => { const w = WAITS[who]; return w && mem[w.after] && !mem.sheets?.[who] ? S[w.station].talk?.[who] : null; };
  function speak(who) {
    walks.asked(WHO[who]);
    if (who === 'granny') { const b = Object.keys(BOOKS).find(b => hasBook(game, b) && !mem.shown?.[b]); if (b) { mem.shown = { ...mem.shown, [b]: true }; keep(); return void tell('granny', L.IDLE.book); } }
    const own = paperOf(who) ?? S[id].talk?.[who]; if (own && own() !== false) return;
    const text = who === 'granny' ? last?.hint : says(who, mem); if (text) tell(who, text);
  }
  /** He pushes against something that is shut, or tries it with E: one thought for each. Of the door of the cabin it is Μήτσος who speaks. */
  function shuts(name) {
    if (!name || talking || busy() || S[id].insist?.(name)) return;
    const what = barrier(name, mem); if (what) tell(what === 'cabin.shut' ? 'mitsos' : null, L.BARRIERS[what]);
  }
  const up = () => carried.has('stavros');   /* he sits on the stone, over the water: one calls to him from the edge */
  for (const who of Object.keys(WHO)) spots.push(rested({ ...room.folk.find(f => f.id === who)?.spot ?? WHO[who].spot({}), id: who, do: () => speak(who), when: () => WHO[who].model.root.visible && !(who === 'stavros' && up()) }));
  spots.push(rested({ id: 'stavros-up', x: P.edge.x, z: P.edge.z, w: 1.6, d: 2, reach: 1.8, verb: 'Μίλα', title: WHO.stavros.name, when: up, do: () => speak('stavros') }));
  const look = (what, p, verb, title, text, o = {}) => p && spots.push(rested({ id: what, x: p.x, y: p.y, z: p.z, w: .5, d: .5, reach: 1.6, verb, title, do: () => tell(null, text), ...o })), here = (name, x, z, y = 0) => P[name] ?? { x, y, z };   /* a point of the place, or, as long as it has no name there, where it stands */
  const middleOf = floor => { const f = room.floors[floor]; return { x: f.discs.reduce((t, d) => t + d[0], 0) / f.discs.length, y: f.y, z: f.z }; }, early = () => (mem.ground ?? 0) < 4, dark = () => !mem.lamp;
  look('clock', here('clock', 74.9, -6.3, .5), 'Κοίτα', 'Ρολόι', L.LOOKS.clock); look('crates', here('crates', 83.2, -4.2, .5), 'Κοίτα', 'Κασόνια', L.LOOKS.crates); look('mirrors', here('mirrors', 67.2, -7.7, .5), 'Διάβασε', 'Χαρτί στην πόρτα', L.LOOKS.mirrors); look('sacks', P.sacks, 'Κοίτα', 'Σακιά', L.LOOKS.sacks, { reach: 2.2, when: () => !mem.sacks }); look('handcar', P.handcar, 'Κοίτα', 'Βαγονάκι', L.LOOKS.handcar, { reach: 2 });
  room.lanterns.forEach((p, i) => look(`lantern-${i}`, { x: p.x, z: p.z }, 'Κοίτα', 'Φανάρι', L.LOOKS.lantern, { reach: 1.3 })); look('ravine', here('ravine', 30.4, 5), 'Κοίτα', 'Χαράδρα', L.LOOKS.ravine, { reach: 2.4, when: () => (mem.step ?? 0) < 3 }); look('planks', P.planks, 'Κοίτα', 'Σανίδες', L.LOOKS.planks, { reach: 2.4 });
  look('crane', P.crane, 'Κοίτα', 'Γερανός', L.LOOKS.crane, { reach: 2.2, when: () => !mem.step }); look('lever', P.lever, 'Κοίτα', 'Μοχλός', L.LOOKS.lever, { when: early }); look('heapB', P.heapB, 'Κοίτα', 'Πέτρες b', L.LOOKS.heapB, { when: () => mem.letter && early() }); look('board', P.board, 'Κοίτα', 'Πίνακας του γερανού', L.LOOKS.board, { when: early }); look('flats', P.flats, 'Κοίτα', 'Ίσιες πέτρες', L.LOOKS.flats, { reach: 2 }); look('lifts', P.lift, 'Κοίτα', 'Ασανσέρ', L.LOOKS.lifts, { reach: 2.6 });
  look('stack', middleOf('cargo'), 'Κοίτα', 'Σχέδιο με στοίβα', L.LOOKS.stack, { reach: 2.6, when: () => mem.mitsos > 0 }); look('dust', middleOf('stairs'), 'Κοίτα', 'Σκονισμένο σχέδιο', L.LOOKS.dust, { reach: 2.6, when: dark }); look('places', P.places, 'Κοίτα', 'Θέσεις', L.LOOKS.places, { reach: 2 }); look('lamp', P.lampDark, 'Κοίτα', 'Φως', L.LOOKS.lamp, { reach: 2, when: dark });
  look('up', P.up, 'Κοίτα', 'Σκοινί', L.LOOKS.up, { reach: 2, when: () => !mem.both }); look('crank', P.crank, 'Γύρνα', 'Μανιβέλα', null, { do: () => shuts('crank') });
  /* He gets in at the ladder. Whoever does so while Ελευθερία still has a paper for him goes without it. */
  spots.push(rested({ id: 'cabin', x: P.ladder.x, y: P.ladder.y, z: P.ladder.z, w: .8, d: .8, reach: 1.4, verb: 'Ανέβα', title: 'Σκάλα', do() { waitsNot('eleftheria'); const { board } = S[turn(mem)]; if (board) board(); else shuts('cabin'); } }));
  /* And back to the plain, once its train has nothing left to unload. */
  spots.push(rested({ id: 'train', get x() { return room.train.door().x; }, get z() { return room.train.door().z; }, w: 1.4, d: .6, reach: 1.9, verb: 'Ανέβα', title: 'Τρένο', do() { if (mem.cart) ride('train', { vehicle: room.train.coaches?.(), start: 'train' }); else tell('driver', says('driver', mem)); } }));
  const BOOKS = { stack: ['stack', P.bookStack], grammars: ['grammars', P.bookGrammars], classes: ['which', P.bookWhich] };   /* of ui/books.js → its name in the room, and where it lies */
  for (const [b, [there, p]] of Object.entries(BOOKS)) spots.push(quietly({ id: `book-${b}`, x: p.x, y: p.y, z: p.z, w: .4, d: .4, reach: 1.5, verb: 'Πάρε', title: 'Βιβλίο', when: () => !hasBook(game, b), do() { collectBook(game, b); room.book(there, false); } }));

  /* ---------- What is on the screen ---------- */
  let framed = null, hung = null, turned = 0, calm = 0, shape = 0;   /* framed: the picture there is now. hung: the id of what is on the panel */
  function panel(id_, make) { if (hung === (id_ ?? null)) return; hung = id_ ?? null; game.panel(id_ ? make() : null); }
  const picture = v => !v ? null : typeof v === 'function' ? v(document.documentElement.clientWidth, document.documentElement.clientHeight) : v.frame ?? v;
  function camera(dt) {
    const v = doing?.film ? framed : paper ? paper.view : shown ?? doing?.view ?? (bench.on || away ? null : S[id].view?.()) ?? null, wide = innerWidth / innerHeight;
    if (v !== framed || typeof v === 'function' && shape !== wide) { framed = v; shape = wide; game.frame(picture(v), .9); }
    /* What is written on a floor stays upright: if he has turned the picture and leaves it alone for a while, it comes back. */
    if (!v?.frame) return void (calm = 0);
    const e = game.view.camera.matrixWorld.elements, yaw = Math.atan2(-e[8], -e[10]), aside = Math.abs(Math.atan2(Math.sin(yaw - v.frame.yaw), Math.cos(yaw - v.frame.yaw)));
    calm = aside > .2 && Math.abs(yaw - turned) < .004 ? calm + dt : 0; turned = yaw;
    if (calm > 1.4) { calm = 0; game.frame(picture(v), .7); }
  }

  /* ---------- What to do now ---------- */
  const mark = { x: 0, y: 0, z: 0 }, set = (p, up) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 0) + up; mark.z = p.z; return mark; };
  /** The place in the world of what the goal names, a little above it (`at` in play.js). */
  function point(at) {
    if (!at) return null;
    if (Array.isArray(at)) { const t = things[at[0]]; return !t ? null : at[1] === undefined ? set(middle(t), 1.6) : set(t.where(at[1]), at[1].state ? .9 : .35); }
    if (typeof at === 'object') return set(at, .6);
    if (WHO[at]) return set(WHO[at], (WHO[at].tall ?? 1.4) + .5);
    return set(at.split('.').reduce((o, k) => o?.[k], P), 1.6);
  }
  let want = null, last = null;
  const target = { at: () => point(want), want: null, why: null }, card = steady(), now = {};
  function goal(dt) {
    if (away === 'train') return;   /* what stood there when it left still does */
    Object.assign(now, { touch: ui.dataset.hands === 'touch', speaks: talking ? speaker ?? 'nobody' : null, sits: bench.on });
    const g = paper ? paper.goal && (typeof paper.goal === 'string' ? { text: paper.goal, at: null } : paper.goal) : away ? { ...L.GOALS.leave.ride, at: null } : doing?.goal ? { at: null, ...doing.goal } : S[id].goal(now);
    last = g ?? (last && { ...last, at: null }); if (!last) return;
    const c = card.show(last, dt, !!paper); want = c.at; target.want = c.want ?? null; target.why = c.why ?? null; game.goal(doing?.film ? null : c.text, target);
  }

  /* ---------- The place ---------- */
  let glint = 0;
  /** Where he goes on, station by station: the points of the place, and a step back from them, so that he sees what it is about. */
  const AT = () => { const road = { x: 37.4, y: 0, z: 1.4, yaw: -E }, p = { pile: mem.blocked ? P.drawing : null, ground: mem.letter ? P.signS : road, crane: mem.step === 1 && !mem.gap ? road : P.board, crossing: mem.crossed ? P.far : P.edge, rope: mem.mitsos ? P.stand : P.far, rule: P.rule, both: P.stand, leave: P.ladder }[id]; if (!p) return null; const yaw = p.yaw ?? -E; return { x: p.x - Math.sin(yaw) * 1.2, y: p.y ?? 0, z: p.z - Math.cos(yaw) * 1.2, yaw }; };   /* road: behind the wagonette, as long as it stands at the edge */
  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'silence', sounds: new URL('./sounds.js', import.meta.url), leave: { to: 'k25' },
    spawn(from) { const p = from === 'k25/plain' ? null : from === 'k25/plateau' ? P.ladder : AT(); return p ? { x: p.x, y: p.y, z: p.z, yaw: p.yaw, look: p.yaw } : room.spawn; },
    start(from, how) {
      seamless = !!how?.seamless; line.length = 0; talking = false; doing = paper = speaker = shown = framed = hung = last = away = null; exam.on = looksDown.on = bench.on = bench.leaves = false; bench.rings = null; for (const who of [...carried.keys()]) stand(who); walks.clear(); card.clear(); counts.clear(); for (const k in posts) delete posts[k];
      id = turn(mem); dress(); for (const s of Object.values(S)) s.load?.();
      for (const [b, [there]] of Object.entries(BOOKS)) room.book(there, !hasBook(game, b));
      for (const [who, seat] of Object.entries(CHAIRS)) if (mem.sheets?.[who]) game.rescue(seat);   /* whoever left before they had finished talking. Nothing happens the second time */
      lights(); move(true);
    },
    stop() { walks.part(granny); bench.on = false; for (const s of Object.values(S)) s.stop?.(); for (const t of laid) if (t.stop) t.stop(); else t.drop?.(); game.panel(null); game.frame(null); },
    begun: () => S[id].begun?.() ? { name: 'Ξεκίνα αυτή τη μηχανή από την αρχή', sub: 'φεύγει μόνο ό,τι έβαλες εδώ' } : null,
    restart() { S[id].restart?.(); keep(); },
    update(dt, time, who) {
      if (game.ui?.saying) spoken = game.time;
      room.update(dt, time, who); room.train.driver.model.root.visible = false;   /* he is out here, on his own feet */
      if (away) besides(); carry(dt);
      for (const t of laid) t.update(dt, time, who);
      if (h.y > 4) waitsNot('stavros');   /* he has gone up the stairs without it */
      looksDown();
      const has = turn(mem); if (has !== id) { S[id].stop?.(); id = has; keepText(mem, 'at', id); lights(); tunes(4); keep(); }
      for (const [k, s] of Object.entries(S)) s.update?.(dt, time, who, k === id);
      move(); walks.update(dt); camera(dt); goal(dt);
      /* Whoever and whatever is too far to be made out is not drawn: from the deck one sees the whole quarry. */
      for (const [who, a] of Object.entries(WHO)) if (!FOLK.includes(who)) { const { root, line } = a.model, up = Math.abs(a.y - h.y); root.visible = near(a, h, (root.visible ? 58 : 54) - up); line.visible = near(a, h, line.visible ? 27 : 25); }   /* further away an outline is thinner than a dot. Those who work here life.js looks after */
      for (const t of laid) { const p = middle(t); t.group.visible = !p || near(p, h, t.group.visible ? 58 : 54); }
      if ((glint -= dt) < 0) { glint = 4; for (const [b, [, p]] of Object.entries(BOOKS)) if (!hasBook(game, b) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); }
    },
    on: { ride: rides, insist: e => shuts(e?.barrier) },
    /* for tools/play/mountain.mjs. pass(): the next piece of a station that nobody has built yet */
    probe: { room, P, WHO, things, S, walks, bench, mem, pass: () => S[id].pass?.(), get station() { return id; }, get busy() { return busy(); }, get doing() { return doing; }, get talking() { return talking; }, get speaker() { return speaker; }, get thinks() { return !!S[id].thinks; }, get shown() { return shown; }, get paper() { return paper; }, get post() { return post; }, get asks() { return { want: target.want, why: target.why, at: point(want) && { ...mark } }; } }
  };
}
