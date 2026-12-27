/* The Κάμπος (docs/places/plain.md): the train that waits before a red light, the signal, the telegraph, the switch and the silo. This file is the frame: the place, the people, who speaks, which
   station has its turn, the way with the train, and what is on the screen. What there is to know without a picture is play.js, what is said is lines.js, what one sees is room.js and train.js,
   and each station is a file of its own: signal.js (createEntry, createExit), wire.js (createWire), hour.js (createHour, up to town and back), switch.js (createSwitch), silo.js (createSilo).

   How it hangs together, as in coast/index.js
     mem          what is remembered (play.js). Results are kept when seen. lessons points to the unread explanation and restores its cast and camera there
     update()     looks whose turn it is (turn() of play.js), and everything else follows from that and from mem: where everybody stands, where the train is, what the goal line says.
                  So a reload, a way out in the middle and somebody who runs ahead need no case of their own
     tell()       as in ../story.js, shared with the town: one talk after the other, every line waits for E, and the player walks on meanwhile

   A STATION   createWire(ctx) → what it does, each may be left out but goal:
     goal(now) → { text, want, why, at } | null      what to do now: GOAL of play.js with what the station knows. now: { touch, speaks, platform }. speaks: who has the word, a name of WHO, or null.
                                                     null: here is nothing to do at this moment, and the goal of before stays. false clears it
     talk: { lena() { … }, granny() { … } }          what somebody says when he is spoken to while this station has its turn. false: nothing of his own, and he says what he always says (says() below).
                                                     Whoever still has a paper for him (PAPERS of play.js) is asked by the station that the paper belongs to, whoever's turn it is by then
     people() → { granny: P.granny.wire, lena: … }   where they are to be now (a point, with way: the corners before it, if they are not to go straight, and run: true if she is to run), while this station has its turn. They go there on their own feet. Grandma: beside him ('beside', as if she were not named) until he is
                                                     near that place, and then there. null: he has gone. Whoever is not named is where the frame has him (homes() below)
     view() → a machine | a picture | null           the picture while he is at work: something that was laid (its own .frame), { from, at, across, bare, cut } (cut: no flight to or from this picture. bare: no machine can be seen in it, none is drawn) or a function of the width and height of the screen, always the
                                                     same object for the same picture. ctx.on(machine) says whether he is on it
                                                     It comes when he has stopped there, and not for whoever only runs past (camera() below)
     needs()                                         true: he cannot do without that picture now, and it comes at once: he writes, or somebody explains what stands in it
     board()                                         he gets on: he has pressed E at the open coach. Without it the driver says why the train does not go
     spots: [ … ]                                    what else E does here, as in docs/engine.md. They exist all the time, so give them a when(). None answers while something is being shown
     update(dt, time, who, mine)                     in every frame. mine: this station has its turn
     load()                                          everything as mem says it, at once: when he comes in, and after restart()
     restart()  begun()                              forgets what is not finished here, and only that. begun(): is there anything of the kind? Then the menu offers it
     stop()                                          he goes away

   CTX   what a station gets
     game mem shared room hero lines                 lines: all of lines.js            P   room.points
     WHO                                             { granny, lena, marina, tasos, driver, carter, reaper, ewe, uncle, elder, lad, captain, wife, man, lady }: the characters, null for somebody who is not here (yet, or
                                                     any more). The five from reaper to lad work in the fields: farm.js makes them. shore.js makes the captain and his wife
     keep()   did(key, value = true)                 writes the memory down · mem[key] = value, and writes it down
     tell(who, lines, { between, shows, still, first, hideGoal })   → a promise, kept when it has been read. who: a name of WHO, or null for what the pigeon thinks. lines: a text, a list, or [[who, text]…].
                                                     between(i): before each line. shows: [null, picture]: what the camera shows while line i is there. still(): false, and what is left is not said.
                                                     first: before everything else that waits to be said. hideGoal: the task is done, the new one waits for the last word
     ask(who, text, options)                         → a promise of 0 for the first answer
     act(goal, async s => { … }, view)               something happens and he looks on: nothing answers his E, `goal` is the goal line ({ text, want, why }), and the camera has `view`, if there is one. One at a
                                                     time → a promise of what it returns. s: as in game.scene
     film(s, [{ from, at, across, secs, hold, each }…])   inside act(): the camera shows something for some seconds, and E gives it back
     exam(id, sheet, { give, after, award, seat, skills, view, shows })   a paper, `give` before (with the pictures `shows`) and `after` afterwards, said by WHO[id]. It writes mem.sheets[id] → true when it is written. The letter: { key: 'letter' }.
                                                     Put away it stays with him, and the train waits no longer for it
     lay(machine, id)                                puts it on the ground: its picture, what is solid, its spots, and its update() in every frame → the machine.      things[id]
     on(machine, more)                               is he on it? A little further out than in, so that nobody stands on the line
     near(a, b, r)   wrong(id)                       two points within r metres · the same mistake again → 1, 2, 3…
     panel(id, make)                                 what hangs on the screen: make() builds it when `id` is not there yet. panel(null): nothing     button row word: the pieces of ui/pieces.js
     busy()   talking()                              something is being shown, written or ridden · somebody has the word
     sit()   blow()   ride(where, { pass, say })   rise()    he sits down on the bench of the open coach, grandma beside him · he blows the whistle, and the engine answers: false if he got off before · the train goes
                                                     there with him · he gets off. Each a promise.       sits(): 'sits' or null       bench.may = true: from now on he may get off, with E or by walking
     walks                                           send(), seen() … of src/game/walks.js: somebody goes away for good: leaves(id, way)
     sides(west, east, floor)                        → a function for people(): she stands at the edge where he came to floor() until he leaves the drawing
     gift                                            Lena's whistle (whistle.js): wear on arrival, give at the door. on.blow answers the seated move at all three stops
     views                                           pictures that more than one needs: driver, at his window, wherever the train stands
     pause(secs)                                     so many seconds of the game     hurries(go): his E does this, until game.keys(null) */
import { costume } from '../../../engine/paint.js';
import { LINED } from '../../../engine/rig.js';
import { slices } from '../../../game/next.js';
import { atCrossing } from '../town/crossing.js';
import { pixel } from '../../../engine/ink.js';
import { detail, trial } from '../../../engine/pace.js';
import { fades } from '../../../engine/batch.js';
import { createBreath } from '../../../game/breath.js';
import { walkers } from '../../../game/walkers.js';
import { createCompany } from '../../../game/company.js';
import { createWalks } from '../../../game/walks.js';
import { OPEN } from '../../../game/places.js';
import { role } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { createAnswer } from '../../../ui/answer.js';
import { createExam } from '../../../ui/exam.js';
import { createStory, owes } from '../story.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { button, row, word } from '../../../ui/pieces.js';
import { clear as wideOpen, shut } from '../class/eyes.js';
import { createRide } from '../land/ride.js';
import { ENDS } from '../sofar.js';
import * as L from './lines.js';
import { GOAL, PAPERS, UNLOAD, berth, keepText, standing, turn } from './play.js';
import { createRoom } from './room.js';
import { ashore, createFishers } from './shore.js';
import { COOK } from '../wheel/lines.js';
import { cook } from './fork.js';
import { createFarm } from './farm.js';
import { createEntry, createExit } from './signal.js';
import { createSilo } from './silo.js';
import { createSwitch } from './switch.js';
import { createHour } from './hour.js';
import { benchView, createWhistle } from './whistle.js';
import { createWire, YARD, ARMS, FOUR, rail } from './wire.js';

const near = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r, E = Math.PI / 2;
/* The three of this region. In class they sit at 'loop', 'union' and 'pump' of class/seats.js, in the same clothes. */
const LOOKS = {
  cook: { name: 'Μάγειρας', voice: { like: 'guard', pitch: 1.15 }, look: { species: 'pig', build: 'round', top: ['apron', '#365985', '#f7e6be'], bottom: 'trousers', extras: ['cap'], hat: '#fff1cb' } },
  lena: { name: 'Λένα', voice: { like: 'mouse', pitch: 1.05 }, look: { species: 'rabbit', top: ['sweater', '#d8674a'], extras: ['glasses'] } },
  marina: { name: 'Μαρίνα', voice: { like: 'crow', pitch: 1 }, look: { species: 'goat', top: ['sweater', '#b8506e'] } },
  tasos: { name: 'Τάσος', voice: { like: 'argyris', pitch: .9 }, look: { species: 'bear', build: 'broad', top: ['tracksuit', '#c9785f'], bottom: 'tracksuit', extras: ['frappe'] } },
  /* the carter of the coast: a hedgehog in a waistcoat, a cap against the sun. Who works in the fields: farm.js */
  carter: { name: 'Καροτσέρης', voice: { like: 'guard', pitch: 1.08, rough: .2 }, look: { species: 'hedgehog', build: ['short', { tall: 1.34, round: .8 }], top: ['vest', '#6a7a4a', '#e8d6b0'], bottom: ['trousers', '#5a4a3a'], shoes: ['boots', '#5a3a22'], extras: ['cap'], hat: '#8a5a3a', hat2: '#e8d6b0', face: { lids: .3 } } }
};
const SEATS = { lena: 'loop', marina: 'union', tasos: 'pump' };
/* What the land and the train do (room.heard) has the same name in sounds.js, but for these. */
const HEARD = { a: 'wagon-a', b: 'wagon-b', step: 'step-stone' };

/* ---------- Pictures for the few seconds the camera is not his ---------- */
/* across: what a phone held upright must show too. On a phone on its side the talk lies over the lower third, and over the upper one as long as he stands at a drawing: there it looks so much lower, or
   higher, and what is spoken of stands clear of it. */
let onTop = () => false;
const lies = (w, h) => w > h && h < 480, lower = ({ at, ...shot }, by) => (w, h) => ({ ...shot, at: lies(w, h) ? { ...at, y: at.y + (onTop() ? by : -by) } : at });
/* light: the two arms of the signal, both red, and behind them the train. More of them in room.js */
export const VIEWS = { light: lower({ from: { x: 29.4, y: 3.6, z: 10 }, at: { x: 25.2, y: 5, z: 5.4 }, across: 5 }, 1) };

export async function createPlace(game) {
  const rest = slices(game.breathe);
  const { mem, shared } = game, h = game.hero, keep = () => game.keep(), room = await createRoom(game), { scene, world, points: P } = room, spots = [], ui = document.getElementById('ui');
  const did = (key, value = true) => { mem[key] = value; keep(); }, open = () => OPEN.includes('k25/mountain'), SOFAR = ENDS['k25/plain'];

  room.train.STANDS.west = -150;   /* where it goes with him as long as the Mountain is not open: he is asleep long before */
  P.lena.train = { ...P.lena.train, x: 32.2 };   /* beside the open coach, and not in its door: there E gets him on */

  /* ---------- People ---------- */
  const person_ = (id, at) => { const { look, ...o } = LOOKS[id]; return game.actor({ id, ...o, model: person(look), ...at, give: .1 }); };
  room.heard = (what, { x, z }) => game.sound(HEARD[what] ?? what, { x, z });
  await rest();
  const farm = await createFarm({ game, room, speaks: () => story.speaker }, rest), fishers = await costume(rest, () => createFishers(game, room.shore));
  await rest();
  /* They leave after their thanks. Building again from the save must keep them there too. */
  const thanks = { lena: 'sheet-lena', marina: 'sheet-marina', tasos: 'mills' };
  const finished = who => (who === 'tasos' ? mem.loaded : mem.sheets?.[who]) && !owes(mem, thanks[who]);
  const leftForHome = who => finished(who) && (who !== 'lena' || mem.atSwitch);
  const riders = room.train.riders ?? {}, WHO = { granny: await costume(rest, () => game.actor({ ...role('granny'), ...P.granny.bridge, give: .2 })), lena: leftForHome('lena') ? null : await costume(rest, () => person_('lena', P.lena.platform)), marina: leftForHome('marina') ? null : await costume(rest, () => person_('marina', P.marina)), tasos: leftForHome('tasos') ? null : await costume(rest, () => person_('tasos', P.tasos.ramp)),
    cook: await costume(rest, () => person_('cook', cook)), driver: room.train.driver ?? null, carter: P.carter ? await costume(rest, () => person_('carter', P.carter)) : null, ...farm.who, ...fishers.who, man: riders.man ?? null, lady: riders.lady ?? null }, granny = WHO.granny;
  /* Who walks about, for the wheat that gives way (room.crowd, engine/tufts.js), and what one hears of it: a rustle as fast as he goes, and a swish where somebody comes down (room.heard). */
  const walk = walkers(game), crowd = who => { room.crowd = walk.crowd(who, WHO); }; room.brushed = walk.brushed;
  /** Whoever looks out of the train, wherever it stands: seen from the road. */
  const looksOut = p => lower({ from: { get x() { return p().x - 1.4; }, y: 3.1, z: 9.3 }, at: { get x() { return p().x + .3; }, y: 3, z: 4.7 }, across: 4.6 }, .6), views = { driver: looksOut(() => P.driver), window: looksOut(() => P.window) };
  const walks = createWalks(game, { world, talks: () => WHO[story.speaker] ?? null, wanted: () => WHO[story.want] ?? null, may: () => { const a = S.wire.apart(); return a === undefined ? a : !a; }, posts: (him, who) => S.wire.posts(who) });   /* she never walks on the small lines beside him */
  /* Over the two other bridges she goes with him too (game/company.js): the boards that stand in both places. */
  const hers = createCompany('k25/plain', { game, scene, who: granny, walks, decks: [
    /* The village also builds the road as far as the wall at -74. If the plain took a while to
       open, both may be past the bridge already. Neither needs to turn round. */
    { to: 'k25/coast', x: 40, z: 64, w: 3.5, d: 7.3 }, { to: 'k25/coast', x: 40, z: 50, w: 5.2, d: 20 },
    { to: 'k25/wheel', x: 70.2, z: 36, w: 3.8, d: 2.6 }, { to: 'k25/town', x: 50, z: -61.9, w: 2.5, d: 3.7 }] });
  /* Whoever stands right before the lens dissolves: the back of a head would fill the screen of a phone. Whoever talks is further away. Only in the close shots of the whistle (whistle.js, `close`)
     Lena and grandma stay whole, nearer than that, and for no frame longer. */
  const lensNear = { value: 1 }, dissolves = a => fades(a.model.root, 1.6, 2.4, a === granny || a === WHO.lena ? lensNear : null);
  for (const a of Object.values(WHO)) if (a && a !== WHO.driver) dissolves(a);
  /** Somebody goes away for good, on his own feet, and is taken out as soon as nobody sees it. */
  function leaves(id, way) { const who = WHO[id]; if (!who || gone.has(id)) return; const [last, ...rest] = [...way].reverse(); gone.add(id); walks.send(who, last, { way: rest.reverse(), run: false, gone: true, then: () => { who.remove(); WHO[id] = null; } }); }
  const gone = new Set(), INTO = [[36, 8.6], [40, 9.6], [40, 13], [40, 24], [40, 46]].map(([x, z]) => ({ x, z }));   /* INTO: from the platform through the station and away */

  const story = createStory(game, WHO, { camera, point, createAnswer, createExam, occupied: () => !!bench.on || ride.on, later(id) { if (!PAPERS[id]) return; if (id === 'lena') did('unloaded'); return L.LATER; } });
  const { lessons, tell, ask, pause, act, film, exam, busy, panel, picture } = story;
  let spoken = -9;   /* when the last line was still on the screen */
  const wrong = id => { const n = (counts.get(id) ?? 0) + 1; counts.set(id, n); mem.fails = { ...mem.fails, [id]: Math.max(n, mem.fails?.[id] ?? 0) }; keep(); return n; }, counts = new Map();

  /** They unload while he is with Lena. A minute, and the train is ready, whether her paper is written or not. */
  let left = UNLOAD;
  function unloads(dt) { if (id === 'wire' && mem.sent && !busy() && !story.talking && near(WHO.lena, h, 14) && (left -= dt) < 0) did('unloaded'); }

  /* ---------- Machines on the ground ---------- */
  const things = {}, laid = [];
  function lay(thing, id = thing.id) {
    const old = things[id];   /* another one in its place */
    if (old) { scene.remove(old.group); laid.splice(laid.indexOf(old), 1); for (const s of old.solids ?? []) world.solids.splice(world.solids.indexOf(s), 1); for (const s of old.spots ?? []) spots.splice(spots.indexOf(s), 1); if (framed === old) framed = null; }
    scene.add(thing.group); world.solids.push(...thing.solids ?? []); world.grid = null; spots.push(...(thing.spots ?? []).map(quietly)); things[id] = thing; laid.push(thing); return thing;
  }
  onTop = () => laid.some(t => t.inside(h.x, h.z, 2.5));
  const on = (thing, more = 0) => !!thing?.inside(h.x, h.z, (framed === thing ? 1.9 : .5) + more), middle = t => { if (!t.plan) return t.where({ start: true }); const { x, y } = t.plan.box; return t.plan.world(x, y); };
  /** Nothing answers his E while something is being shown. */
  function quietly(spot) { const { when } = spot; if (!spot.ground) spot.when = () => !busy() && (!when || when()); return spot; }

  /* What the letters of a drawing are is painted large on the ground below it, where one reads it from. */
  for (const [f, lines] of [['signalIn', L.ENTRY.sign], ['counter', L.SILO.sign]]) {
    const { x0, x1, z0, z1, face } = room.floors[f], w = x1 - x0, hh = lines.length * .62, d = f === 'counter' ? 3.5 : (z1 - z0) / 2 + .1 + hh / 2, size = Math.min(.66, w / Math.max(...lines.map(t => t.length)) / .5);
    game.writing({ at: { x: (x0 + x1) / 2 - Math.sin(face) * d, y: 1.03, z: (z0 + z1) / 2 - Math.cos(face) * d }, face: 'up', look: face, w, h: hh, fine: 40, tint: '#2a1a0c', fog: true, draw(pen) { lines.forEach((t, i) => pen.text(t, w / 2, .31 + i * .62, { size, ink: '#fff', wide: w })); } });
  }

  /* ---------- The way with the train ---------- */
  /* He sits on the bench of the open coach, grandma beside him with her knitting. The camera is his. Nothing throws him off: whatever he presses goes faster, and only where the train stands he may get off. */
  const bench = { on: null, breath: false, hers: false, may: false, haste: false, blows: null, way: null }, ride = createRide(game), LAP = .42;   /* hers: grandma sits as well. LAP: from the floor of the coach to the bench */
  const deck = { x: 0, y: 0, z: 0, yaw: 0, ground: 0 }, lap = () => { const { x, y, z, yaw } = room.train.seat(1); return { x, y: y - LAP, z, yaw }; };
  let hop = null;   /* she is in the air, up onto the bench or down from it: { from, to(), k, then } */
  function hops(to, then) { hop = { from: { x: granny.x, y: granny.y, z: granny.z }, to, k: 0, then }; Object.assign(deck, hop.from, { hop: 0, ride: false, yaw: granny.yaw, ground: hop.from.y }); granny.seat(null); granny.pose('idle'); granny.aboard(deck); }
  function carried(dt) {
    if (!hop) { if (bench.hers) { const p = lap(); Object.assign(deck, p, { ground: p.y }); } return; }
    const { from, to, then } = hop, p = to(), k = hop.k = Math.min(1, hop.k + dt / .5);
    Object.assign(deck, { hop: k, x: from.x + (p.x - from.x) * k, y: from.y + (p.y - from.y) * k + 1.8 * k * (1 - k), z: from.z + (p.z - from.z) * k, yaw: p.yaw, ground: p.y });
    if (k === 1) { hop = deck.hop = null; deck.ride = true; then(); }
  }
  /** She gets on after him, while he is still sitting down: the whistle waits for her, and nobody is to wait long. From nearby she comes on her own feet. Whoever is further off is there already: the lens has only just turned.
      calls: he may have got off and on again before she came, and then only the last time counts. */
  let calls = 0;
  async function comesToo() {
    const mine = ++calls, d = room.train.door();
    while (bench.leaves) await pause(.05);   /* she is still on her way down from the last time */
    walks.halt(granny);
    if (!near(granny, d, 6)) granny.place(d.x + 1.8, d.z + 1, -E, d.y);
    await Promise.race([near(granny, d, 2.6) ? pause(.3) : granny.walk(d.x + .8, d.z + .5, { run: true, y: d.y }), pause(1.2)]);
    if (bench.on && mine === calls && !bench.hers) hops(lap, () => { bench.hers = true; granny.seat(LAP); granny.pose('knit'); });
  }
  /* While he flies up to the bench or down from it nothing of the train is a wall for the lens: it was pressed into the boards of the coach. */
  const air = { spot: null, around: { solids: [], floor: 1 }, tick: () => null, lost() { bench.on = null; } };
  async function sit() {
    if (bench.on) return true;
    bench.on = 'sits'; bench.may = bench.haste = false; bench.blows = null; panel(null);
    const s = room.train.seat(0); let free = false; h.face(s.x, s.z);   /* free: he has let go of the key that brought him here. Held down it threw him off the bench again */
    game.board(air); comesToo();
    await h.fly({ x: s.x, y: s.y, z: s.z }, .7, { arc: .5 });
    if (!bench.on) return false;
    h.act('seat', Infinity); h.freeze('calm');
    game.frame({ reach: 7.5, up: 1.7, pitch: .2, yaw: s.look ?? s.yaw }, 1); game.frame(null, 0);
    bench.way = {
      get spot() { return story.talking ? null : bench.blows && bench.hers ? whistle : bench.may ? off : room.train.moving && !bench.haste ? faster : null; },
      tick() { const p = room.train.seat(0), { input } = game, walks = !!input && !!(input.right || input.ahead); free ||= !walks; if (walks && free && (bench.may || bench.blows) && !story.talking) rise(); return bench.on ? { x: p.x, y: p.y, z: p.z, yaw: p.yaw, ground: 1.2 } : null; }, lost() { bench.on = null; }
    };
    game.board(bench.way);
    return true;
  }
  const faster = { id: 'faster', x: 0, z: 0, verb: 'Πιο γρήγορα', title: 'Τρένο', do() { bench.haste = true; } }, off = { id: 'off', x: 0, z: 0, verb: 'Κατέβα', title: 'Τρένο', do: () => rise() }, whistle = { id: 'whistle', x: 0, z: 0, verb: L.EXIT.blow, title: 'Σφυρίχτρα', do() { const { blows } = bench; bench.blows = null; blows(true); } };
  /** It is always he who sends the train off. Until he does he may get off again. */
  async function blow() {
    if (!await new Promise(done => { bench.blows = done; })) return false;
    bench.breath = true; game.ui.keys?.(true);
    const whole = await act(null, () => Promise.race([h.act('blow'), new Promise(done => { bench.sees = done; })]), benchView(room.train.seat(0)));
    bench.breath = false; game.keys(null); game.ui.keys?.(false);
    return whole && bench.on === 'sits';
  }
  /* On the hit of the move, never on a timer from E. Twelve poses later, steam. From then on E goes on, for whoever has seen it before: he looks back at the engine while it already pulls. */
  function sounds() {
    game.sound('whistle-lena', h); granny.model.startle();
    pause(.75).then(() => { room.train.whistle(); game.sound('engine', room.train.seat(0)); if (bench.breath) hurries(() => bench.sees(true)); });
  }
  /** Until game.keys(null) his E does this, and nothing else. The stick, and whatever waits to be announced, stay away all the while. */
  function hurries(go) { game.keys({ KeyE: go, Enter: go, Space: go }, { free: false }); game.ui.keys?.(true); }
  /** Arrival is when the wheels stop. What she says on the road expires with the ride. */
  function go(where, { pass = null, say = [] } = {}) {
    bench.may = bench.haste = false;
    let rolling = true, speaking = false;
    if (say.length) pause(1.6).then(() => {
      if (rolling) tell('granny', say, { still: () => rolling, between: () => { speaking = true; }, after: () => { speaking = false; } });
    });
    return room.train.go(where, { pass, fast: () => bench.haste }).then(() => {
      rolling = false; if (speaking) game.ui.hush();
    });
  }
  /** Down on the south side. By himself, when he moves or presses E, once `may` is true. */
  async function rise() {
    if (!bench.on || bench.leaves) return;
    bench.leaves = true; bench.may = false; bench.blows?.(false); bench.blows = null;
    const d = room.train.door();
    game.board(air); bench.on = null; h.freeze(false); h.act(null);
    await h.fly({ x: d.x, y: d.y, z: d.z + .5 }, .6, { arc: .5 });
    game.board(null);
    const off = () => { stands(); bench.leaves = false; post = null; };
    if (hop || bench.hers) hops(() => ({ x: d.x - 1.4, y: d.y, z: d.z + 1, yaw: 0 }), () => { const { x, y, z, yaw } = deck; off(); granny.place(x, z, yaw, y); }); else off();
    game.frame({ yaw: -E, pitch: .16 }, 1.1); game.frame(null, 1.1);   /* he looks along the train, to where they go now, and not at its side */
  }
  const stands = () => { hop = null; bench.hers = false; granny.seat(null); granny.pose('idle'); granny.aboard(null); };
  /** On to the Mountain (land/ride.js): half way it is the other region. Whoever comes back finds the train at the stop. */
  let away = false;
  function rides({ on: goes }) {
    away = goes;
    if (goes) { did('gone'); room.train.put('away'); walks.halt(granny); granny.seat(LAP); granny.pose('knit'); } else { room.train.put('stop'); stands(); post = null; }
  }

  /* ---------- The stations ---------- */
  /* A callback can come from the far end of a little line. Bring her to its side before cutting to the drawing. */
  function besideLesson() {
    if (bench.on || near(granny, h, 9)) return;
    const p = beside(); post = null; walks.halt(granny); granny.place(p.x, p.z, p.yaw ?? h.yaw, p.y);
  }
  const ctx = { lessons, beside: besideLesson, game, mem, shared, room, P, WHO, hero: h, lines: L, views, keep, did, tell, ask, act, film, exam, lay, things, on, near, wrong, panel, button, row, word, busy, talking: () => story.talking, sit, blow, ride: go, rise, bench, sides, hurries, sits: () => bench.on, whistle: () => S.exit.whistle(), walks, leaves, pause, seat: id => SEATS[id] };
  if (WHO.lena) { await rest(); ctx.gift = await costume(rest, () => createWhistle(ctx, story)); dissolves(WHO.lena); }
  /** He has got to the station: near the platform, near the train that waits outside it, or near its signal. From the road, from the shore or through the fields: what stands there has nobody told him. */
  const arrives = () => { const x = room.train.STANDS.wait, out = (x0, x1, z0, z1) => Math.hypot(Math.max(0, x0 - h.x, h.x - x1), Math.max(0, z0 - h.z, h.z - z1)); return out(26, 54, 5.9, 10.2) < 6 || out(x - 12, x + 12, 2.76, 5.24) < 9 || near(h, P.signal, 12); };
  const onPlatform = () => h.x > 25.5 && h.x < 54.5 && h.z > 5.6 && h.z < 10.6;
  for (const [name, by, sheet] of [['lena', 'lena', L.LENA_SHEET], ['marina', 'marina', L.MARINA_SHEET], ['letter', 'tasos', L.LETTER], ['tasos', 'granny', L.BOX_SHEET]])
    lessons.add(by, { ['sheet-' + name]: sheet.after });
  lessons.add(null, { lena: L.ROAD.lena, arrival: L.ROAD.seen });
  lessons.add('granny', { crossing: L.ROAD.bridge });
  lessons.moment('sheet-lena lena', { goal: L.GOALS.wire.back, place: () => ({ ...P.lena.platform, x: P.lena.platform.x + 1.8 }) });
  lessons.moment('sheet-marina offer', { goal: L.GOALS.exit.there, place: () => ({ ...P.marina.signalOut, z: P.marina.signalOut.z + 1.8 }) });
  lessons.moment('lena', { views: { signal: VIEWS.light, where: room.views.signalIn } });
  lessons.moment('arrival', { views: { train: room.views.stands }, between(key) { h.freeze(key === 'train' ? 'calm' : false); }, finish() { h.freeze(false); } });
  lessons.moment('crossing', { view: room.views.far });
  const road = {
    goal: () => GOAL.road(mem),
    talk: {
      granny: () => { tell('granny', mem.seen || mem.stuck ? L.IDLE.platform : L.IDLE.road); },
      lena() { mem.met = mem.seen = true; did('lena', 1); lessons.say('lena'); }
    },
    update(dt, time, who, mine) {
      if (!mine) return;
      if (!mem.seen && !mem.stuck && !road.sees && arrives()) {   /* before anything else that waits to be said */
        road.sees = true; mem.met = true; did('seen');   /* he stands still while he looks: with the key held down he ran on blindly, through the station and over the lines, and had the train behind him when he saw himself again */
        lessons.say('arrival', { first: true }).then(() => { road.sees = false; });
      }
      if (mem.met || road.on || h.z > 57.5) return;
      if (h.z < 30) return void did('met');   /* he has run past her. The goal says the same */
      if (!near(granny, h, 5)) return;
      road.on = true; did('met'); lessons.say('crossing').then(() => { road.on = false; });
    }, load() { road.on = road.sees = false; }
  };
  /** The last station. As long as the next region is not there the train leaves with him all the same, and he falls asleep in it: he wakes up in class. Whoever comes back finds it at the stop, and there it waits: ended. */
  const ended = () => !!mem.gone && !open(), leave = {
    goal: now => ended() && !now.sits ? { text: SOFAR.goal, want: SOFAR.want, why: SOFAR.why, at: null } : GOAL.leave(mem, now),
    talk: { granny: () => { tell('granny', ended() ? SOFAR.granny : L.IDLE.train); }, driver: () => { tell('driver', ended() ? L.LEAVING.waits : L.LEAVING.ready); } },
    update(dt, time, who, mine) { if (mine && !mem.gone && !lessons.heard('depart') && !busy() && !story.talking && near(WHO.driver, h, 9)) { lessons.once('depart', () => tell('driver', L.LEAVING.ready, { shows: [views.driver] })); } },
    async board() {
      if (!await sit() || !await blow()) return;
      if (open()) { ride('train', { vehicle: room.train.coaches(), start: 'train', say: L.LEAVING.ride.map((text, i) => ({ at: .1 + i * .17, who: granny, text })) }); return; }
      let still = false;   /* he is still here: the class could not be fetched. The train stands at the stop again, with its whistle */
      await act(L.GOALS.leave.ride, async s => {
        room.train.go('west'); await s.wait(3.4); did('gone'); await tell('granny', L.LEAVING.sleep);
        await shut(1.6); await s.wait(.05);   /* behind the menu the clock of a scene stands still, and nobody can travel from there: he goes when it is closed */
        if (bench.on && !await game.travel('k25')) { room.train.put('stop'); wideOpen(); still = true; }
      });
      if (still) leave.board();
    }
  };
  const S = { road };
  /* What a sign of the small lines means is owed from the moment his train has come to the end of one (ended() of wire.js), also while grandma is still on her way there. Here is what is said on return, and where. */
  const tracks = new Set();
  function telegraph(ctx) {
    const W = L.WIRE;
    for (const { sign } of YARD) lessons.add('granny', { [rail(sign, true)]: W.signs[sign]('a'), [rail(sign, false)]: W.signs[sign]('') });
    lessons.add('lena', { call: W.call, knows: W.yes, learn: W.no });
    lessons.moment('call', { views: { red: ARMS }, directions: ['desk'] });
    lessons.moment('knows learn', { goal: L.GOALS.wire.go, place: () => ({ ...P.telegraph, z: P.telegraph.z + 2.4, yaw: Math.PI }) });
    lessons.moment('lena call knows learn', { before() {
      if (WHO.lena && !near(WHO.lena, h, 9)) { const p = beside(); walks.halt(WHO.lena); WHO.lena.place(p.x, p.z, p.yaw, p.y); delete posts.lena; }
    } });
    lessons.moment('learn', { view: FOUR });
    const station = createWire({ ...ctx, lines: { ...L, WIRE: { ...W, yes: [{ lesson: 'knows' }], no: [{ lesson: 'learn' }] } },
      async tell(by, lines, opts) {
        if (lines === W.call) return lessons.read('call', opts);
        if (!Array.isArray(lines) || !lines.every(l => l?.lesson)) return tell(by, lines, opts);
        for (const { lesson } of lines) await lessons.say(lesson, opts);
      } });
    YARD.forEach(({ sign }, i) => {
      const t = things['line-' + i]; tracks.add(t);
      for (const word of ['a', '']) lessons.moment([rail(sign, word)], { goal: L.GOALS.wire.walk, radius: 2.5, place: () => t.where({ end: true }), view: station.probe.views[i],   /* on return the train of which she speaks stands there again */
        before() { besideLesson(); if (lessons.returning) t.train(word && (sign.includes('ba') ? 'ba' : 'a')); }, finish() { station.taught(i, word); if (lessons.returning) t.walk(); } });
    });
    return station;
  }
  for (const [name, make] of Object.entries({ entry: createEntry, wire: telegraph, hour: createHour, exit: createExit, switch: createSwitch, silo: createSilo })) { await rest(); S[name] = make(ctx); }   /* each plans its own drawing, and that is a frame's work by itself */
  S.leave = leave; await rest();
  for (const s of Object.values(S)) spots.push(...(s.spots ?? []).map(quietly));
  let id = turn(mem);   /* the station that has its turn */
  const junction = () => lessons.has('complement');
  const load = (sounds = true) => { for (const s of Object.values(S)) s.load?.(sounds); room.train.put(junction() ? 'switch' : standing(mem)); room.signal('in', !!mem.entered); room.signal('out', !!(mem.red ? mem.out : mem.sent)); room.lamp('silo', true); room.lamp('mountain', !!mem.lamp && !junction()); room.mills(!!shared.lit?.mills);
    if (sounds) for (const [layer, plays] of [['signal', mem.entered], ['board', mem.sent], ['train', mem.out], ['switch', mem.lamp], ['mills', shared.lit?.mills]]) game.audio.layer(layer, plays ? 1 : 0, .05);
  };
  const breath = createBreath(game, () => ['calm', ...mem.entered ? ['signal'] : [], ...mem.sent ? ['board'] : [], ...mem.out ? ['train'] : [], ...mem.lamp ? ['switch'] : [], ...shared.lit?.mills ? ['mills'] : []]);
  /** Whoever was on the way out when he left the plain has got there meanwhile: the same three as when the place is built. */
  const departed = () => { for (const who of Object.keys(SEATS)) if (leftForHome(who) && WHO[who]) { WHO[who].remove(); WHO[who] = null; gone.add(who); } };

  /* ---------- Who stands where ---------- */
  /** Where everybody is when no station says anything else. */
  const homes = () => ({ granny: 'beside', lena: !mem.lena ? P.lena.platform : !mem.entered ? P.lena.signal : !mem.sent ? P.lena.wire : P.lena.train, marina: mem.red ? P.marina.signalOut : P.marina.platform, tasos: P.tasos.ramp });
  let seamless = false;   /* he has come over the bridge just now, and she with him */
  let post = null; const posts = {};   /* post: where grandma has been sent, or 'beside' */
  /** now: everybody is there at once. comes: but for her, who has walked here. */
  function move(now = false, comes = false) {
    const to = { ...homes(), ...S[id].people?.() };
    if (lessons.has('lena') || lessons.has('sheet-lena')) to.lena = P.lena.platform;
    if (lessons.has('telegram') || lessons.has('expression') || lessons.has('simpler')) to.lena = P.lena.wire;
    if (!comes && !hers.calls && !bench.on && !bench.leaves && !away && !(story.talking && story.speaker === 'granny' && !now)) {
      /* If left far behind she first catches up out of sight (walks.beside), then walks to the edge in view. */
      const p = to.granny, there = ashore(h) || (p !== 'beside' && p && (p.watch ? p.watch(post === p ? 5 : 3) && (now || post === p || near(granny, h, 18)) : near(h, p, post === p ? 16 : 11)) ? p : 'beside');
      if (now) { post = there; walks.halt(granny); stands(); const q = there !== 'beside' ? there : seamless && walks.back(granny) || beside(); granny.place(q.x, q.z, q.yaw ?? h.yaw, q.y); if (there === 'beside') walks.beside(granny); }
      else if (there !== post) { post = there; if (there === 'beside') walks.beside(granny); else walks.send(granny, there, { way: there.way, run: there.run }); }
    }
    for (const who of ['lena', 'marina', 'tasos']) {
      const a = WHO[who], p = to[who];
      if (!a || gone.has(who) || !p || posts[who] === p || story.talking && story.speaker === who && !now) continue;
      posts[who] = p; if (who === 'marina') room.suitcase?.(!mem.entered ? null : p.seat ? 'signalOut' : 'platform');
      if (now) { a.place(p.x, p.z, p.yaw ?? 0, p.y); a.seat(p.seat ?? null); a.pose(p.seat ? 'sit' : 'idle'); } else { a.seat(null); a.pose('idle'); walks.send(a, p, { way: p.way, then: () => { a.seat(p.seat ?? null); if (p.seat) a.pose('sit'); } }); }
    }
  }
  /** Choose the nearer edge on arrival. While he works it is the drawing he must leave, however far the other edge is from her. */
  function sides(west, east, floor) {
    const watch = d => floor()?.inside(h.x, h.z, d), left = { ...west, watch }, right = { ...east, watch };
    return () => post === left || post === right ? post : h.x < (west.x + east.x) / 2 ? left : right;
  }
  /** A place beside him, where there is room. */
  function beside() { for (const a of [E, -E, Math.PI, 2.2, -2.2]) { const p = { x: h.x + Math.sin(h.yaw + a) * 1.5, z: h.z + Math.cos(h.yaw + a) * 1.5, yaw: h.yaw, y: h.y }; if (!world.solids.some(s => s.y1 > h.y + .3 && s.y0 < h.y + 1.4 && s.x0 < p.x + .4 && s.x1 > p.x - .4 && s.z0 < p.z + .4 && s.z1 > p.z - .4)) return p; } return { x: h.x, z: h.z + 1.5, yaw: h.yaw, y: h.y }; }

  /* ---------- What can be used ---------- */
  /** The driver or the signal has told him why the train stands there. From then on he asks in the station why it stays red. */
  const red = () => { if (id === 'road' && !mem.stuck) did('stuck'); };
  /** Whoever is spoken to and has nothing of this station to say. */
  let course = 0, peeks = 0;   /* peeks: how often he has spoken to whoever looks out of the train. The second time he sees what that one sees */
  const says = {
    cook: () => COOK[course++ % COOK.length],
    granny: () => L.IDLE.train, lena: () => !mem.entered ? L.ROAD.again : mem.red && !mem.out ? L.EXIT.lena : L.EXIT.whistle[1], marina: () => L.EXIT.marina[mem.red ? 1 : 0], tasos: () => mem.lamp ? L.SILO.again : L.SILO.before,
    driver: () => ({ wait: L.ROAD.early.driver, platform: L.PEOPLE.driver[!mem.sent ? 0 : mem.hung || mem.red ? 2 : 1], red: mem.out ? L.EXIT.green : L.SWITCH.waits, switch: L.SWITCH.again, stop: L.PEOPLE.driver[3] })[room.train.at],
    carter: () => L.PEOPLE.carter[mem.atSwitch ? 1 : 0], ...Object.fromEntries(Object.keys(farm.who).map(id => [id, () => L.PEOPLE[id][0]])), man: () => mem.entered ? L.PEOPLE.man[0] : L.ROAD.early.window[peeks++ % 2], lady: () => L.PEOPLE.woman[0]
  };
  const RIDERS = ['man', 'lady'], FAINT = ['carter', ...RIDERS];   /* FAINT: who is there for whoever passes, and seen from no further away. Who works in the fields: farm.js says */
  const PAUSE = 1, rested = spot => { const { when } = spot; spot.when = () => game.time - spoken > PAUSE && (!when || when()); return quietly(spot); };   /* the E that closed the last line is often pressed once too often */
  if (room.town) spots.push(...atCrossing(game, S.hour).map(rested));   /* he stands right below the board when Lena hands him the whistle, and one E more showed it to him once again */
  /** The station whose paper he still has. */
  const paperOf = who => { const p = PAPERS[who]; return p && mem[p.after] && !mem.sheets?.[who] ? S[p.station].talk?.[who] : null; };
  function speak(who) {
    if (fishers.who[who]) return fishers.speak(who, tell);
    walks.asked(WHO[who]); farm.asked(who);
    if (who === 'granny') { const b = BOOKS.find(b => hasBook(game, b) && !mem.shown?.[b]); if (b) { mem.shown = { ...mem.shown, [b]: true }; keep(); return void tell('granny', L.IDLE.book); } }
    /* Lena answers about the sign first. If he left his drawing with her, she still has it, even now. */
    if (id === 'hour' && who === 'lena') {
      const left = shared.plate && paperOf(who);
      return S.hour.talk.lena().then(() => { if (left) left(); });
    }
    const own = paperOf(who) ?? S[id].talk?.[who]; if (own && own() !== false) return;
    if (who === 'driver') red();
    const text = says[who]?.(); if (text) tell(who, text, ['driver', 'man'].includes(who) && !mem.entered ? { shows: [who === 'driver' ? views.driver : text === L.ROAD.early.window[1] ? room.views.scarecrow : views.window] } : {});
  }
  spots.push(...fishers.spots(tell).map(rested));
  for (const who of Object.keys(WHO)) if (WHO[who] && who !== 'driver') spots.push(rested(WHO[who].spot({ id: who, do: () => speak(who), when: () => !!WHO[who] && WHO[who].model.root.visible && !gone.has(who) && !S.wire.rides() && (!RIDERS.includes(who) || !!mem.entered) })));   /* on the small lines E is for the round, and for nobody he runs past */
  /* Whoever looks out of the train is spoken to from below. */
  spots.push(rested({ id: 'window', get x() { return P.window.x; }, get z() { return P.window.z; }, w: .6, d: .6, reach: 1.5, verb: 'Μίλα', title: WHO.man?.name, when: () => !mem.entered && room.train.at === 'wait' && !room.train.moving, do: () => speak('man') }));
  if (WHO.driver) spots.push(rested({ id: 'driver', get x() { return P.driver.x; }, get z() { return P.driver.z; }, w: .6, d: .6, reach: 1.7, verb: 'Μίλα', title: WHO.driver.name, when: () => room.train.at !== 'away' && !room.train.moving, do: () => speak('driver') }));   /* he is up in his cabin, and one talks to him from below */
  function middleOf(floor) { const { x0, x1, z0, z1 } = room.floors[floor]; return { x: (x0 + x1) / 2, z: (z0 + z1) / 2 }; }
  const look = (what, p, verb, title, text, o = {}) => p && spots.push(rested({ id: what, x: p.x, z: p.z, w: .5, d: .5, reach: 1.6, verb, title, do: () => tell(null, typeof text === 'function' ? text() : text), ...o }));
  look('clock', P.clock, 'Κοίτα', 'Ρολόι', L.LOOKS.clock); (P.lanterns ?? []).forEach((p, i) => look(`lantern-${i}`, p, 'Κοίτα', 'Φανάρι', L.LOOKS.lantern, { reach: 1.3, when: () => i !== 1 || shared.plate !== 2 }));
  look('signal', P.signal, 'Κοίτα', 'Σήμα', L.LOOKS.signal, { when: () => !mem.entered, do: () => { red(); tell(null, L.LOOKS.signal); } }); look('plan', middleOf('signalIn'), 'Κοίτα', 'Σχέδιο του σήματος', L.LOOKS.plan, { reach: 3, when: () => !mem.lena && !!(mem.seen || mem.stuck) });
  for (const [floor, there, title] of [['toSilo', 'atSwitch', 'Σχέδιο για το σιλό'], ['toMountain', 'atSwitch', 'Σχέδιο για το Βουνό'], ['counter', 'lamp', 'Σχέδιο του σιλό']]) look(`later-${floor}`, middleOf(floor), 'Κοίτα', title, L.LOOKS.later, { reach: 3, when: () => !mem[there] });
  look('early-lever', P.handle, 'Κοίτα', 'Σχέδιο του σήματος', L.LOOKS.plan, { d: 1.4, when: () => !mem.lena && !!(mem.seen || mem.stuck) });
  look('early-desk', P.telegraph, 'Κοίτα', 'Τηλέγραφος', L.LOOKS.desk, { when: () => mem.seen && !mem.entered });
  look('early-counter', middleOf('counter'), 'Κοίτα', 'Σχέδιο του σιλό', L.LOOKS.counter, { w: 24, d: 10, when: () => mem.lamp && !mem.tasos && on(things.counter) });
  look('handcar', P.handcar, 'Διάβασε', 'Χαρτί στην άδεια γραμμή', L.LOOKS.handcar); look('mill', P.millDoor, 'Διάβασε', 'Χαρτί στην πόρτα του μύλου', L.LOOKS.mill, { when: () => !shared.lit?.mills }); look('scarecrow', P.scarecrow, 'Κοίτα', 'Σκιάχτρο', L.LOOKS.scarecrow); look('ribbon', P.ribbon, 'Κοίτα', 'Ταινία της Λένας', L.LOOKS.ribbon, { w: 3, reach: 1.2 }); look('tank', P.tank, 'Κοίτα', 'Δεξαμενή', L.LOOKS.tank, { reach: 2 });
  look('sacks', P.sacks, 'Κοίτα', 'Σακιά', L.LOOKS.sacks); look('dovecote', P.dovecote, 'Κοίτα', 'Περιστερώνας', L.LOOKS.dovecote, { reach: 2.2 }); look('rails', P.ditch, 'Κοίτα', 'Γραμμές', L.LOOKS.rails, { reach: 2.4 });
  /* He gets on at the open coach, wherever the train stands. Only at the platform they unload first, and at the very end, as long as nothing comes after it, it takes nobody. */
  spots.push(rested({ id: 'train', get x() { return room.train.door().x; }, get z() { return room.train.door().z; }, w: 1.4, d: .6, reach: 1.9, verb: 'Ανέβα', title: 'Τρένο', when: () => room.train.at !== 'away' && !room.train.moving && !(id === 'leave' && ended()), do() {
    if (!mem.entered) return void tell('driver', L.ROAD.early.board, { shows: [views.driver] });
    const { board } = S[turn(mem)]; if (board) board(); else tell('driver', says.driver(), { shows: [views.driver] });
  } }));
  spots.push({ ...faster, get x() { return h.x; }, get z() { return h.z; }, w: 1, d: 1, reach: 1, when: () => !!story.doing && !bench.on && room.train.moving && !bench.haste });   /* he looks on while it comes in, and it hurries for him as it does when he sits in it */
  const BOOKS = ['expressions', 'guessing', 'closure', 'pumping'], bookAt = b => P[`book${b[0].toUpperCase()}${b.slice(1)}`];
  for (const b of BOOKS) if (bookAt(b)) spots.push(quietly({ id: `book-${b}`, get x() { return bookAt(b).x; }, get z() { return bookAt(b).z; }, w: .4, d: .4, reach: 1.5, verb: 'Πάρε', title: 'Βιβλίο', when: () => !hasBook(game, b), do() { collectBook(game, b); room.book(b, false); } }));

  /* ---------- What is on the screen ---------- */
  let framed = null, cut = false, turned = 0, calm = 0, shape = 0, wasX = 0, wasZ = 0, stood = 0, looks = false;   /* framed: the picture there is now. wasX, wasZ: where he was a frame ago. stood: for so many seconds he has been standing, or nearly.
     looks: he has stopped at the drawing he is on, and sees it from above */
  /** The picture over a small line is one that he can turn, like that of every other drawing on the ground: the arrow keys are the camera’s there too. And when he walks off it comes down
      behind him looking the same way, so that he still knows where he is, and the ground with the lines before him. Where the train is at his back it does not turn aside (it stood in his neck then, or before a wagon, 27/12/2026): it rises
      and looks down on him, as it does for everybody who walks along the train (narrow of room.js). */
  let level = null, lined = false;
  const turns = ({ from, at }) => { const x = at.x - from.x, y = from.y - at.y, z = at.z - from.z, flat = Math.hypot(x, z); return level = { reach: Math.hypot(flat, y), across: .1, pitch: Math.atan2(y, flat), yaw: Math.atan2(x, z), up: 0, about: { x: at.x, z: at.z, k: 1 }, through: true, then: .5 }; };
  function camera(dt) {
    stood = Math.hypot(h.x - wasX, h.z - wasZ) > 1.5 * dt || Math.hypot(game.input?.ahead ?? 0, game.input?.right ?? 0) > .1 ? 0 : stood + dt; wasX = h.x; wasZ = h.z;
    /* The picture of a drawing on the ground comes when he stops there, and not for whoever only runs past. It looks from the south: whoever came from the north with his finger on «ahead» was suddenly running back the way he
       had come, out of it, had his own picture again, and ran in once more («the forward I Was pressing now takes the character back leaving … annoying to walk past», the user, 26/12/2026). Once it is there it stays while he
       walks about on it. Whoever has run into something and still wants on has not stopped. What a scene or somebody who talks has to show comes at once, and so does what he cannot do without (S[…].needs). The five small lines have one rule of their own, whichever station has its turn, and nothing waits there: over() of wire.js. */
    const own = bench.on || away, line = own ? null : S.wire.over(), here = own ? null : S.wire.desk() ?? S.switch.practice() ?? (mem.loaded && things.counter.reading && on(things.counter) ? things.counter : S[id].view?.() ?? null); looks = !!here && (looks || stood > .25 || !!S[id].needs?.());
    const v = story.doing?.film ? framed : story.paper ? story.paper.view : story.shown ?? story.doing?.view ?? line ?? (looks ? here : null), wide = innerWidth / innerHeight;
    if (v !== framed || typeof v === 'function' && shape !== wide) {
      const to = v && v === line ? turns(picture(v)) : picture(v), lens = game.view.camera.position, far = to?.from && Math.hypot(to.from.x - lens.x, to.from.z - lens.z) > 45;   /* from one end of the plain to the other nobody flies, nor from the first drawing to the platform, through the engine: there the picture changes at once */
      if (!v && lined) { const yaw = game.camera ? game.camera.yaw : level.yaw; game.frame({ yaw: Math.abs(Math.atan2(Math.sin(yaw - level.yaw), Math.cos(yaw - level.yaw))) < .1 ? level.yaw : yaw, pitch: .5, then: .5 }, .9); }   /* what he has turned himself stays */
      lined = !!v && v === line; framed = v; shape = wide; game.frame(to, far || cut || to?.cut ? .01 : .9); cut = !!to?.cut; lensNear.value = to?.close ? .35 : 1;
    }
    /* What is written on a floor stays upright: if he has turned the picture and leaves it alone for a while, it comes back. */
    const upright = v?.frame ?? (v && v === line ? level : null); if (!upright) return void (calm = 0);
    const e = game.view.camera.matrixWorld.elements, yaw = Math.atan2(-e[8], -e[10]), aside = Math.max(Math.abs(Math.atan2(Math.sin(yaw - upright.yaw), Math.cos(yaw - upright.yaw))), upright === level ? Math.abs(Math.asin(e[9]) - level.pitch) : 0);
    calm = aside > .2 && Math.abs(yaw - turned) < .004 ? calm + dt : 0; turned = yaw;
    if (calm > 1.4) { calm = 0; game.frame(upright === level ? level : picture(v), .7); }
  }

  /* ---------- What to do now ---------- */
  const mark = { x: 0, y: 0, z: 0 }, set = (p, up) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 1) + up; mark.z = p.z; return mark; };
  /** The place in the world of what the goal names, a little above it (`at` in play.js). */
  function point(at) {
    if (!at) return null;
    if (Array.isArray(at)) { const t = things[at[0]]; return !t ? null : at[1] ? set(t.where(at[1]), at[1].state ? .9 : .35) : set(middle(t), 1.6); }
    if (typeof at === 'object') return set(at, .6);
    if (at === 'train') return set(room.train.door(), 1.6);
    if (WHO[at]) return set(WHO[at], (WHO[at].tall ?? 1.4) + .5);
    const p = at.split('.').reduce((o, k) => o?.[k], P);
    return set(p, 1.6);
  }
  const now = {};
  function goal(dt, next) {   /* The question that follows a lesson has to wait for its last line. */
    Object.assign(now, { touch: ui.dataset.hands === 'touch', speaks: story.talking ? story.speaker ?? 'nobody' : null, platform: onPlatform(), sits: !!bench.on });
    story.goal(dt, () => next === 'wire' && mem.lena < 2 ? GOAL.wire(mem, now) : next === id && !bench.breath && !ctx.gift?.showing && !S.hour.hanging && S[id].goal(now), away ? L.GOALS.leave.ride : null);
  }

  /* ---------- The place ---------- */
  /** Whoever and whatever is too far to be made out is not drawn: the plain is 170 m long, and from one end one sees the other. Nor is who stands behind a house or the train; beside him everybody is, as long as
      the picture is his. he: where he is in the metres of the plain. That is not always the hero: from the village one sees the plain too (alive). */
  function far(he) {
    const his = !framed || !!framed.frame, eye = game.view.camera.position, about = (p, r) => near(p, he, r * detail.reach) || near(p, eye, r * detail.reach);
    for (const [k, a] of Object.entries(WHO)) if (a?.model?.root && !a.away && k !== 'driver' && !farm.who[k] && !fishers.who[k]) {
      const { root, line } = a.model, metres = 64;
      root.visible = (k !== 'marina' || !!mem.entered) && about(a, Math.max(metres, .13 / pixel.value) + (root.visible ? 4 : 0)) && (his && near(a, he, 8) || k === story.speaker || !room.hides(a, a.tall + .4));
      a.distant = detail.reach > 1 && !near(a, eye, metres) && !near(a, he, metres);
      line.visible = near(a, eye, LINED * detail.reach);
    }
    if (story.speaker !== 'cook') WHO.cook.pose(game.time % 9 < 1.5 ? 'think' : 'wipe');
    fishers.update(he, eye, room.hides);
    if (story.speaker === 'driver') WHO.driver.model.root.visible = true;   /* the picture shows him, however far away he is */
    /* The circles lie flat but the boards and wagons stand upright. Keep the distant
       models until a two metre sign is about seven pixels tall, even across the field. */
    const signs = Math.max(50, .18 / pixel.value);
    for (const t of laid) t.group.visible = !framed?.bare && about(middle(t), signs + (t.group.visible ? 4 : 0));
  }
  /* Give every trial the same starting picture, including what was already near enough to stay. */
  let prior;
  function preview(he) {
    if (prior) { for (const [o, on] of prior) o.visible = on; prior = null; }
    if (trial) {
      prior = laid.map(t => [t.group, t.group.visible]);
      for (const a of Object.values(WHO)) if (a?.model?.root && a.model.line) for (const o of [a.model.root, a.model.line]) prior.push([o, o.visible]);
    }
    far(he);
  }
  let glint = 0;
  /** Where he goes on, station by station. */
  const AT = () => { const at = standing(mem), train = { x: room.train.STANDS[at] - 5.2, y: at === 'platform' || at === 'stop' ? 1.2 : 1, z: 8.2, yaw: Math.PI }; return { road: mem.seen || mem.stuck ? { x: 31, y: 1.2, z: 8.4, yaw: -E } : mem.met ? { x: 40, y: 1, z: 25, yaw: Math.PI } : null,   /* who has not been at the station yet finds it before him */
    entry: { x: 16.8, y: 1, z: -9, yaw: -E }, wire: mem.sent ? train : (mem.lena ?? 0) > 1 ? { ...P.telegraph, z: P.telegraph.z + 2.4 } : { x: 16.8, y: 1, z: -9.4, yaw: 0 },
    hour: lessons.place('hour'), exit: mem.red ? { x: 22.4, y: 1, z: 18.6, yaw: -E } : train, switch: mem.atSwitch ? { x: -51, y: 1, z: 20.4, yaw: -E } : train, silo: mem.atStop ? { x: -75.4, y: 1, z: 13, yaw: -E } : { x: -60, y: 1, z: 8.4, yaw: -E }, leave: train }[id]; };
  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'silence', sounds: new URL('./sounds.js', import.meta.url), leave: { to: 'k25' }, passages: room.exit ? [...(room.town ? [room.town] : []), { ...room.exit, to: 'k25/coast', beside: true, twice: room.twice },
      { x: 71.95, z: 36, w: 1.5, d: 3.4, to: 'k25/wheel', beside: true, open: () => OPEN.includes('k25/wheel'), see: 26 }] : [],   /* twice: what is the village's and stands here too, until the village itself is drawn beside the plain (docs/engine.md, «Περάσματα») */
    spawn(from) { const p = from === 'k25/coast' ? null : lessons.place() ?? AT(); return p ? { x: p.x, y: p.y, z: p.z, yaw: p.yaw, look: p.yaw } : room.spawn; },
    start(from, how) {
      seamless = !!how?.seamless; if (!seamless || !hers.here) { walks.clear(); stands(); } story.clear(); spoken = -9; calls++; road.sees = road.on = false; bench.may = bench.haste = false; away = looks = cut = false; framed = null; stood = 0; bench.on = bench.blows = null; bench.leaves = bench.breath = false; left = UNLOAD;
      departed(); counts.clear(); for (const k in posts) delete posts[k];
      id = turn(mem); load(); for (const t of tracks) t.board(false);
      for (const b of BOOKS) room.book(b, !hasBook(game, b));
      for (const [who, seat] of Object.entries(SEATS)) if (finished(who)) game.rescue(seat);   /* whoever left before they had finished talking. Nothing happens the second time */
      if (mem.entered) room.train.off(null, { now: true });
      /* Out of the valley or the town she comes with him, and whoever has left her here at her work finds her there, or on her way to him. */
      const came = seamless ? hers.over(from) : null; if (!hers.here && !hers.calls) hers.take();
      if (came) post = came === 'here' ? null : 'beside';
      move(true, !!came); breath.start();
      lessons.resume(id => {
        for (const [who, name] of Object.entries(thanks)) if (id === name) game.rescue(SEATS[who]);
        if (id === thanks.marina) S.exit.bye();
        if (id === thanks.tasos) S.silo.bye();
      });
    },
    stop() { bench.on = null; lensNear.value = 1; for (const s of Object.values(S)) s.stop?.(); for (const t of laid) t.drop?.(); game.panel(null); game.frame(null); },
    begun: () => S[id].begun?.() ? { name: 'Ξεκίνα αυτή τη μηχανή από την αρχή', sub: id === 'entry' || id === 'exit' ? 'φεύγουν μόνο τα βέλη που έβαλες' : '' } : null,
    restart() { S[id].restart?.(); keep(); },
    preview,
    alive(dt, time, who) { crowd(who); room.update(dt, time, who); farm.update(dt, who); hers.alive(dt, who); far(who); },   /* the wheat, the mills, the train and who works in the fields, while he takes his book out, or looks over from the village */
    /** As the story has left it, at once, without a sound and without a word: for whoever sees the plain from the village and has not been in it today (game/next.js, «beside»). Γιαγιά is with him, over there. */
    dress() {
      const heard = room.heard; room.heard = null;   /* the ribbon of the telegraph is laid out without its noise */
      departed(); id = turn(mem); try { load(false); } finally { room.heard = heard; } for (const b of BOOKS) room.book(b, !hasBook(game, b)); if (mem.entered) room.train.off(null, { now: true });
      const to = { ...homes(), ...S[id].people?.() };
      if (!hers.here) hers.away();   /* he has her beside him, wherever he is */
      for (const who of ['lena', 'marina', 'tasos']) { const a = WHO[who], p = to[who]; if (!a || !p || typeof p !== 'object') continue; posts[who] = p; a.place(p.x, p.z, p.yaw ?? 0, p.y); a.seat(p.seat ?? null); a.pose(p.seat ? 'sit' : 'idle'); if (who === 'marina') { room.suitcase?.(!mem.entered ? null : p.seat ? 'signalOut' : 'platform'); a.model.root.visible = !!mem.entered; } }
    },
    update(dt, time, who) {
      if (game.ui?.saying) spoken = game.time; breath.tick(dt);
      lessons.update();
      crowd(who); room.update(dt, time, who); carried(dt); farm.update(dt, h);
      for (const t of laid) {
        t.update(dt, time, (tracks.has(t) || t === things.five) && (room.train.moving || lessons.returning) ? null : who);
      }
      if (!lessons.returning && mem.lamp && !mem.atStop && room.train.at === 'stop' && !room.train.moving) did('atStop');
      unloads(dt); if (mem.atSwitch && finished('lena')) leaves('lena', INTO);   /* she stays as long as there is something to see to */
      const next = turn(mem); if (next !== id && !story.doing && !story.talking) { S[id].stop?.(); id = next; keepText(mem, 'at', id); keep(); }
      /* From Ρολογάδες and the village one sees the train of the far country: it stands where this one does (land/country.js, lit.stands), and the telescope of the square goes by it */
      if ((shared.lit?.stands ?? 0) !== berth(mem)) { shared.lit = { ...shared.lit, stands: berth(mem) }; keep(); }
      for (const [k, s] of Object.entries(S)) s.update?.(dt, time, who, k === id);
      move(); hers.update(dt); camera(dt); goal(dt, next);
      far(h);
      if ((glint -= dt) < 0) { glint = 4; for (const b of BOOKS) { const p = bookAt(b); if (p && !hasBook(game, b) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); } }
    },
    /* Not in the north: there he has Ρολογάδες before him, and no wheat */
    on: { ride: rides, blow: sounds, insist(e) { if (e?.barrier === 'ditch' && !story.talking && !busy() && h.z > -55) tell(null, Math.abs(h.z - 4) < 5 && h.x < -90 ? L.LOOKS.rails : L.LOOKS.ditch); } },
    /* for tools/play/plain.mjs */
    probe: { lessons, room, P, WHO, farm, things, S, walks, bench, mem, get station() { return id; }, get area() { return id; }, /* for the book: src/book/stations.js */ get busy() { return busy(); }, get doing() { return story.doing; }, get talking() { return story.talking; }, get speaker() { return story.speaker; }, get thinks() { return !!S[id].thinks; }, get shown() { return story.shown; }, get paper() { return story.paper; }, get post() { return post; }, get asks() { return story.asks; } }
  };
}
