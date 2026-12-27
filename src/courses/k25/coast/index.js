/* The coast: from the hill to the first question of an exam. Each lesson sets its own lamps, bar, view and the arrow back to it. The way itself, station by station, and what there is
   to know about it is play.js (machines, questions, goals), what is said is lines.js, what one sees is room.js, and an automaton on the ground
   is land/floor.js. Read them in that order, then this.

   How it hangs together
     mem          what is remembered, listed in play.js. Achievements are kept when seen. lessons keeps the unread lines and the bridge film. The free walk after the lesson remembers nothing
     update()     looks where the player is, and everything else follows from that and from mem: where grandma stands, which machine is at
                  hand, what the goal line says (goal() and steady() of play.js). So a reload, a way out in the middle and somebody who runs ahead need no case of their own
     tell()       one talk after the other, every line waits for E, and the player walks on meanwhile
     wrong(id)    the same mistake again: 1 he sees what happens, 2 he also hears the hint, 3 grandma does it with him. Always here, never elsewhere
     send()       nobody is gone in the middle of the picture: whoever goes somewhere else turns and goes there on his own feet (treks). Nothing that waits for the end
                  of a walk waits for ever: trek() sees to it that everybody gets there. And whoever the goal names answers E wherever he is on his way (test/meet.test.js)
   The little gate, the lighthouse, the tolls, the sheet, in this order below, then the hill, the water, and the wooden gate where the road ends for now. tools/play/coast.mjs plays it.
   The boat, the telegraph and the ribbons (village*.js) wait: nothing here makes createVillage(), so nothing of them stands there. What is remembered of them stays remembered. */
import { createLessons } from '../story.js';
import { named } from '../lines.js';
import { costume } from '../../../engine/paint.js';
import { slices } from '../../../game/next.js';
import { detail } from '../../../engine/pace.js';
import { save } from '../../../game/save.js';
import { createEyepiece } from '../land/eyepiece.js';
import { box, floorAt } from '../../../engine/physics.js';
import { role } from '../../../people/cast.js';
import { footing, free as fits } from '../../../people/steer.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { createExam } from '../../../ui/exam.js';
import { button, row, word } from '../../../ui/pieces.js';
import { LANDMARKS } from '../land/country.js';
import { createFloor } from '../land/floor.js';
import { JUNE_1A } from '../sheets/june.js';
import { createBreath } from '../../../game/breath.js';
import { createCompany } from '../../../game/company.js';
import { createWalks } from '../../../game/walks.js';
import { SOFAR, over as roadEnds } from '../sofar.js';
import { ARROWS, ASTRAY, HANDS, HILL, IDLE, KNOWS, LANGUAGE, LIGHT as SAID, LOOKS, NOTE, ONWARD, OVER, PIER, SHEET, SQUARE, STATHIS, TELESCOPE, TOLL, TURN, WALK } from './lines.js';
import { VISIT, FROM, LIGHT, PAPER, TOLLS, TURNSTILE, back as isBack, goal, goes, keepRight, keepText, lesson, lever, lost, railsSeen, short, steady, step as asked, task as taskOf, unlearnt, untried } from './play.js';
import { Sphere, Vector3 } from 'three';
import { free as clearWay } from '../../../engine/shot.js';
import { LYING, slopeWalk } from './hill.js';
import { createRoom, GATEWAY } from './room.js';
import { country } from './waking.js';
import { createWet } from './wet.js';
import { clear as wideOpen, eyes, wake as openEyes } from '../class/eyes.js';

const step = (m, q, l) => m.moves.find(([p, k]) => p === q && k === l)[2], ALL = TURNSTILE.moves.map(([p, l]) => [p, l]);
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
/* Pictures for the few seconds the camera is not his. across: what a phone held upright must show too. Without it, it stands back until it is
   behind a wall or out at sea. */
const SHOTS = {
  light: { from: { x: -44, y: 6, z: 17 }, at: { x: -69, y: 13, z: 0 }, across: 14 },
  boats: { from: { x: -57, y: 3, z: 29 }, at: { x: -70, y: 3, z: 19 }, across: 9 },   /* it goes beside the first boat, the one with Φανή (beside()) */
  /* over the middle of the canal, from the side: both halves with the water between them, and the two who stand before it */
  bridge: { from: { x: -2.4, y: 4.3, z: -49.5 }, at: { x: 6, y: 2.3, z: -48.8 }, across: 13.4 },
  /* what grandma speaks of in the square: the bridge that stayed up, and the lighthouse that stayed low, with the boats that wait */
  raised: { from: { x: 4.5, y: 4.6, z: -30 }, at: { x: 6, y: 4, z: -52 }, across: 9 }, dim: { from: { x: -34, y: 6.5, z: 18 }, at: { x: -72, y: 8.5, z: 6 }, across: 22 }
};
/** On a phone on its side the talk lies over the lower third of the picture: there it looks so much lower, and what is spoken of stands above it. */
const lies = (w, h) => w > h && h < 480, lower = ({ at, ...shot }, down) => (w, h) => ({ ...shot, at: lies(w, h) ? { ...at, y: at.y - down } : at });
/** From here to the tower. up: how much higher it looks 8 m ahead, across: what a narrow screen must show there. */
const west = (x, y, z, up, across) => { const { x: X, z: Z } = LANDMARKS.tower, k = 8 / Math.hypot(X - x, Z - z); return { from: { x, y, z }, at: { x: x + (X - x) * k, y: y + up, z: z + (Z - z) * k }, across }; };
/* While he plays: what he does and what it does to the lantern, in one picture. The bar behind the two discs, the levers behind the three. And from
   play.js: tolls, with their booth and bar and the three circles, and paper, the sheet beside the floor it asks about. */
const VIEWS = {
  /* «Βλέπεις τον πύργο απέναντι;»: from behind the pine, with the two of them in the picture. Whoever hears of it in the square cannot see it from there: he gets a picture from
     far out on the bay, where nothing else stands upright. The lens does not fly there and back, it is a cut */
  tower: (w, h) => w > h ? west(86.2, 19.1, 1.9, lies(w, h) ? -.7 : -.2, 7) : west(85.6, 19.1, 2.1, .6, 4.5), bay: (w, h) => west(-260, 20, -30, w > h ? .9 : 1.3, 6),
  /* what he looks up at while he says something about it: he stands under it */
  clock: { from: { x: 8.4, y: 2.4, z: -2.6 }, at: { x: 7, y: 4.6, z: -10.3 }, across: 5 }, lamp: { from: { x: 39.8, y: 4.9, z: -.9 }, at: { x: 45.1, y: 6, z: 2.3 }, across: 4 },
  raised: lower(SHOTS.raised, 2.4), dim: lower(SHOTS.dim, 3),
  bar: { from: { x: 5, y: 11.6, z: 0 }, at: { x: -6.8, y: 1, z: 0 }, across: 14 },
  /* the lever is pulled: the lantern on the drawing and the lamp of the lighthouse over it. From the south east, so that the sun is not behind the lamp. On a phone on its side
     the card of the goal reaches past the middle of the picture: there the lamp stands to the right of it */
  pull: (w, h) => ({ from: { x: -40, y: 16, z: 15 }, at: lies(w, h) ? { x: -64, y: 9.9, z: 4 } : { x: -64, y: w <= h ? 9 : 9.7, z: -.4 }, across: w <= h ? 20 : lies(w, h) ? 24 : 19 }),
  ...FROM
};
/** Whoever is here sees the tolls from above. m: metres round it. */
const atTolls = (x, z, m = 0) => x > -6 - m && x < 12.6 + m && z < -31 + m;
const KEPT = { light: 'light', tolls: 'toll' }, TOLL_WIRES = { locked: 'locked', open: 'unlocked', alarm: 'alarm' };

export async function createPlace(game) {
  const rest = slices(game.breathe);
  const { mem, shared } = game, h = game.hero, keep = () => game.keep();
  const room = await createRoom(game), { scene, world, points: P } = room, spots = [], goesOn = !!room.onward;   /* goesOn: the plain behind the bridge is in the game (src/game/places.js) */

  const BOOKS = [['words', P.bookWords], ['automaton', P.bookAutomaton]];

  /* ---------- People ---------- */
  await rest();
  const granny = await costume(rest, () => game.actor({ ...role('granny'), ...P.granny.square, give: .2 }));
  let fani = mem.sheet ? null : await costume(rest, () => game.actor({ ...role('fani'), ...P.fani, give: .1 }));
  /* Nobody can sit inside something solid: the bench leaves him his place, and he is solid there himself. */
  const seat = world.solids.findIndex(b => b.x0 < P.bench.x && b.x1 > P.bench.x && b.z0 < P.bench.z && b.z1 > P.bench.z && b.y1 - P.bench.y > .3 && b.y1 - P.bench.y < .6);
  if (seat >= 0) { const { x0, x1, z0, z1, y0, y1 } = world.solids[seat]; world.solids.splice(seat, 1, box(x0, P.stathis.x - .34, z0, z1, y0, y1, { cam: false }), box(P.stathis.x + .34, x1, z0, z1, y0, y1, { cam: false })); world.grid = null; }
  await rest();
  const stathis = await costume(rest, () => game.actor({ ...role('stathis'), ...P.stathis, give: 0 }));   /* whoever had helped him in an older version has him in class */
  let argyris = mem.lamp ? null : await costume(rest, () => game.actor({ ...role('argyris'), ...P.argyrisDown, give: .1 }));   /* at the door of his lighthouse, where whoever comes along the pier sees him */
  const WHO = { granny, stathis, get fani() { return fani; }, get argyris() { return argyris; } };
  argyris?.look('hero');
  stathis.seat(P.stathis.seat ?? .45); stathis.pose('sit');

  /* ---------- Talk: one after the other ---------- */
  const line = [];
  let talking = false, speaker = null;   /* who has the word: a name of WHO */
  const known = who => Object.keys(WHO).find(k => WHO[k] && WHO[k] === who) ?? null;
  /** lines: a text, a list, or [[who, text]…], where who is a name of WHO, or null for what the pigeon thinks. between: called with the index before each line. still: false, and what is left is not said. → a promise, kept when it has been read */
  function tell(who, lines, { after, between, still, first = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? [WHO[l[0]] ?? l[0], l[1]] : [who, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line[first ? 'unshift' : 'push']({ all, after, between, still, done }); talk(); });
  }
  /** A question at the end of what is said. → a promise of 0 for the first answer */
  const ask = (who, text, options) => new Promise(done => { line.push({ all: [[who, text]], options, done }); talk(); });
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) {
        const t = line.shift();
        if (t.options) { const [who, text] = t.all[0]; speaker = known(who); t.done(await s.ask(who, text, t.options)); }
        else { for (const [i, [who, text]] of t.all.entries()) { if (t.still && !t.still()) break; t.between?.(i); speaker = known(who); await s.say(who, text); t.after?.(i); } t.done(); }
        await 0; speaker = line.length ? known(line[0].all[0][0]) : null;   /* whoever waited for the end of it may have more to say */
        await s.wait(.05);
      }
    }, { free: true }).then(() => { talking = false; speaker = null; talk(); });
  }

  const lessons = createLessons(game, (who, lines, opts) => tell(who, lines, { ...opts, between(i) {
    if (who === granny) besideLesson(); opts.between(i);
  } }), () => !talking && !acting && !paper && !pulling && !filming && !turning && !game.ui?.saying);
  /* The next task may have sent her to a different post. Use a clear patch beside the reader. */
  function besideLesson() {
    if (near(granny, h, 9) || walks.with(granny)) return;
    if (place0 && near(place0, h, 9)) {
      halt(granny); settles(place0); granny.place(place0.x, place0.z, place0.yaw, place0.y); return;
    }
    const p = [-1, 1, -2, 2].map(dx => ({ x: h.x + dx * 1.6, z: h.z - 1 })).find(p => holds(granny, p));
    if (p) { halt(granny); post = null; settles(p); granny.place(p.x, p.z, 0, h.y); granny.look('hero'); }
  }
  lessons.add(granny, {
    mind: () => mem.lamp ? named({ ...HANDS.mind.parts, light: HANDS.late }) : HANDS.mind,
    rail: k => HANDS.rails[k], letters: HANDS.all, b: WALK.b.after, ba: WALK.ba.after, empty: WALK.empty.after,
    own: WALK.own.after, language: LANGUAGE, onward: ONWARD, knows: KNOWS, road: SAID.road,
    arrow: k => ARROWS[k]?.yes, start: TOLL.start.yes, final: k => TOLL.finals.yes[k], trap: TOLL.finals.trap,
    twice: TOLL.twice, bridge: TOLL.after, sheet: SHEET.after
  });
  lessons.add(fani, { rings: TOLL.rings, works: TOLL.works });
  /** The same mistake once more → 1, 2, 3… It is counted for as long as he stays, and written down for the skill map. */
  const counts = new Map(), wrong = id => { const n = (counts.get(id) ?? 0) + 1; counts.set(id, n); mem.fails = { ...mem.fails, [id]: Math.max(n, mem.fails?.[id] ?? 0) }; keep(); return n; };

  const { sign } = room;   /* on the ground below the drawing. The board on the post of a floor stays empty */

  /* ---------- The machines ---------- */
  /* The music makes room while a word is heard: a is a low note and b a high one. */
  const alive = () => ['calm', ...walked() > 5 ? ['turnstile'] : [], ...mem.lamp ? ['lamp'] : [], ...mem.bridge ? ['bridge'] : []];
  let hushed = false;
  const breath = createBreath(game, () => mem.hill === 'told' ? alive() : []);   /* he wakes up in silence, and the music comes once she has told him what there is to tell */
  const hush = yes => { if (hushed === yes) return; hushed = yes; for (const l of alive()) game.audio.layer(l, (yes ? .1 : 1) * breath.level, .6); };
  const hum = (id, yes, secs) => game.audio.bed(`wire-${id}`, yes ? 1 : 0, secs);
  const F = {}, floors = [];
  function lay(machine, o) {
    const f = createFloor(game, machine, { y: 1, ...o });
    scene.add(f.group); world.solids.push(...f.solids); world.grid = null; spots.push(...f.spots); floors.push(f);
    f.id = machine.id;
    return F[machine.id] = f;
  }

  /* ================ The turnstile ================ */
  let lamp = 'locked', turning = false, view = null, walkOn = false, wasBuilt = false, stay = 0;   /* stay: how often he has come here. What he left in the middle does nothing when he is back */
  await rest();
  const T = lay(TURNSTILE, { post: room.floors.turnstile.post, on: {
    ready() { hush(true); hintWalk(); buttons(); begins(); },
    press() { T.hint(null); },
    step(e) { unsay(); if (T.reading?.free) chip(e.word, e.word.length); else view?.at(e.i); if (e.left) hintWalk(); buttons(); },
    end: ended, wrong: astray
  } });
  const walked = () => mem.walked ?? 0, hands = () => mem.hands ?? 0;
  const swept = () => hands() > 3, reading = () => !!mem.letters && !!taskOf(mem) && taskOf(mem) !== 'end';
  const past = () => h.x < P.bar.x - .2 && h.x > -46;
  /* The lesson of the little gate waits for whoever has walked past it: he has said that he can read a drawing, or went on without a word. takes: he has come back for it. It begins when he does something at
     the bar, when he steps onto the drawing that lies bare already, or as soon as he comes there with nothing else left to do. Grandma comes to him, and goes back when he leaves. */
  let takes = false;
  const learns = () => lesson(mem) || takes, finished = () => !!(mem.sheet && mem.lamp);
  function take() { takes = true; mem.met = mem.pier = true; keep(); attend(); }
  let gate = null;
  /** The little gate lets one out, and whoever has been through the bar once finds it open. */
  const gates = () => { const open = hands() === 3 || !!mem.rails?.['open a'] || walked() > 5 || past() && h.x > P.bar.x - 4; if (gate !== open) { gate = open; room.gate(open); } };

  function dress() {   /* the floor of the turnstile as it is now, for whoever comes in or comes back */
    const seen = mem.rails ?? {}, all = [['locked', 'a'], ['locked', 'b'], ['open', 'a'], ['open', 'b']];
    T.sand(swept() ? 0 : 1); room.sand(swept() ? 0 : 1, { now: true });
    T.show({ discs: swept(), names: swept(), rails: swept(), plates: mem.letters ? 'letter' : 'none', start: walked() > 2, finals: walked() > 0, post: walked() > 0 }, { now: true });
    if (!mem.letters) for (const [p, l] of all) if (seen[`${p} ${l}`]) T.plate(p, l, 'word');
    T.dim(swept() && !mem.letters ? all.filter(([p, l]) => !seen[`${p} ${l}`]) : false);
    T.lamp(swept() && !reading() ? lamp : null); T.may(null);
    sign('turnstile', mem.letters ? board(TURNSTILE, walked() > 5) : []);
    for (const w in mem.hung ?? {}) T.hang(w);
  }
  const board = (m, language) => [m.sign.asks, m.sign.letters, ...language ? [m.sign.language] : []];

  async function push() {
    if (turning) return;
    turning = true;
    try {
      const from = lamp, mine = stay;
      if (from === 'locked') { game.sound('bar-locked', P.bar); game.shake(.12); if (h.x < P.bar.x) return void tell(null, LOOKS.inside); }   /* there is no slot on this side, so it is no arrow either */
      else {
        game.sound('bar', P.bar); room.turnBar(); room.turnstile({ open: false }); game.sound('red', { ...P.bar, delay: .5 });
        /* Whoever pushes it unlocked goes through, always: that is what the machine says happens. The little gate beside it lets him back. */
        await h.fly({ x: h.x < P.bar.x ? P.bar.x + 1.3 : P.beyond.x, y: 1, z: P.beyond.z }, .55, { arc: .12 });
      }
      await happened('a', from); if (mine === stay) lamp = step(TURNSTILE, from, 'a');   /* not before he is through and the lantern has moved: the goal goes by it */
    } finally { turning = false; }
  }
  async function coin() {
    if (turning) return;
    turning = true;
    try {
      const from = lamp, mine = stay;
      game.sound('coin', P.slot); room.coin(); room.turnstile({ open: true }); game.sound('green', { ...P.slot, delay: .35 });
      await happened('b', from); if (mine === stay) lamp = step(TURNSTILE, from, 'b');
    } finally { turning = false; }
  }
  /** Something was done at the turnstile: the lantern shows it, and grandma has a word for what is new. */
  async function happened(letter, from) {
    const mine = stay, k = `${from} ${letter}`;
    if (!swept() && !sweep.on) {
      const been = hands() > 2 || finished();
      mem.hands = Math.max(hands(), letter === 'b' ? 2 : from === 'open' ? 3 : 1); keep();
      if ((lesson(mem) ? mem.met : been && unlearnt(mem)) && !past()) { if (!lesson(mem)) take(); return sweep(k); }
      if (k === 'locked a' && !talking) { if (near(granny, h, 14)) tell(granny, HANDS.shut); else tell(null, LOOKS.shut); }
      return;
    }
    if (reading() || walkOn) return;
    const fresh = !mem.rails?.[k] && railsSeen(mem) < 4;
    if (fresh) { T.dim(ALL.filter(([p, l]) => `${p} ${l}` !== k && !mem.rails?.[`${p} ${l}`])); T.shine(from, letter); mem.rails = { ...mem.rails, [k]: true }; lessons.owe('rail:' + k, ...railsSeen(mem) === 4 ? ['letters:' + k] : []); }
    await T.roll(letter);
    if (!fresh || mine !== stay) return;
    T.plate(from, letter, 'word');
    lessons.read('rail:' + k);
    if (railsSeen(mem) === 4) letters('letters:' + k);
    if (k === 'open a') tell(granny, IDLE.back, { still: past });   /* the way to the lighthouse lies open before him, and there is more to see here */
  }
  /** The saved rail and the single hands milestone determine the gate under the sand. first: what he has just done at the bar. She stops him before he is through, and that is the first of the four arrows
      already: the lantern stands where it has brought it. Without it he comes back from the other side, or was away in the middle of this. What he does meanwhile counts too. */
  const lastRail = k => {
    if (!k) return;
    const [p, l] = k.split(' '); lamp = step(TURNSTILE, p, l); T.lamp(lamp);
    room.turnstile({ open: lamp === 'open', now: true });
  };
  lessons.moment('mind rail letters', { before(k) {
    mem.hands = 4; keep(); dress(); lastRail(k ?? mem.owed.find(id => id.startsWith('rail:'))?.split(':')[1]);
  } });
  lessons.moment('rail', { between(_, k) { T.shine(...k.split(' ')); } });
  lessons.moment('letters', {
    between(key) { if (key === 'letters') { sign('turnstile', board(TURNSTILE)); for (const [p, l] of ALL) T.plate(p, l, 'letter'); } },
    finish() { mem.letters = true; letters.on = false; keep(); T.show({ plates: 'letter' }); T.lamp(null); }
  });
  function sweep(first = null) {
    if (sweep.on) return;
    const [from, letter] = first?.split(' ') ?? [], stand = first ? step(TURNSTILE, from, letter) : lamp, mine = stay;
    sweep.on = true; mem.pier = true; if (first) mem.rails = { ...mem.rails, [first]: true };
    if (!lessons.has('mind')) lessons.owe('mind', ...first ? ['rail:' + first] : []);
    if (post !== 'turnstile') attend();
    T.show({ discs: true, names: true, rails: true, plates: 'none', start: false, finals: false, post: false }); T.dim(true); T.lamp(stand);
    /* She calls him also from further away. The rest is said beside him: whoever walks on hears it when he comes back, and nothing of it twice. Then the goal says what he does next. */
    const explain = async () => {
      await lessons.read('mind', { still: () => near(granny, h, 13) });
      if (mine !== stay) return;
      sweep.on = false;
      if (lessons.has('mind')) return;
      const rail = first ? 'rail:' + first : mem.owed.find(k => k.startsWith('rail:'));
      if (rail) lessons.read(rail, { first: true });
      else if (railsSeen(mem) < 4) tell(granny, IDLE.try[`${lamp} ${untried(mem, lamp)}`], { first: true });   /* before what she has to say to anything he has done meanwhile */
    };
    if (first) tell(granny, HANDS.stop);
    game.sound('sweep', T.where({ state: 'locked' }));
    game.scene('sweep', async s => { await s.wait(1.6, k => { T.sand(1 - k); room.sand(1 - k); }); explain(); }, { free: true });
  }
  /** She is there when something happens at the bar. However fast he has run, she comes the last steps from behind him, where he does not look, past the drawing and not over it. */
  function attend() {
    const p = POSTS.turnstile, from = { x: h.x + 9.5, z: Math.sign(p.z) * 6.4 };   /* on the side where her place is */
    if (walks.with(granny)) walks.halt(granny);   /* she was on her way over the bridge with him */
    post = 'turnstile'; place0 = p; halt(granny); settles(p);
    if (!near(granny, h, 11) && !seenAt(from) && !seenAt(granny)) granny.place(from.x, from.z, -Math.PI / 2, 1);
    send(granny, p, [], { run: !near(granny, p, 4) });
  }
  /** All four arrows have been seen: what such a drawing is called, and how the exam writes on it. */
  function letters(id = 'letters') {
    if (letters.on) return;
    letters.on = true; lessons.say(id);
  }

  /* ---------- Walking a word ---------- */
  let guided = false, begun = null;   /* guided: grandma does ab with him, after three words that took the other lamp. begun: what has been said to this word */
  const task = () => taskOf(mem), practice = () => walked() === 6, free = () => practice() || ['empty', 'own'].includes(task()) && !guided, afresh = () => T.walk(null, { from: 'locked', once: true });
  function beginWalk() {
    const w = guided ? 'ab' : task();
    walkOn = true; T.lamp(null); T.light(null); T.show({ post: true, start: walked() > 2 });
    if (free()) afresh(); else T.walk(w, { from: 'locked' });
    view = word(free() ? '' : w, { at: free() ? null : 0, name: 'Λέξη' }); if (free()) chip('', null);
    panelWalk(); T.hint({ state: 'locked' });
  }
  /** He stands where the word begins: now he is told what it is, and not before. */
  function begins() {
    const w = task();
    if (practice() || guided || begun === w) return;
    begun = w;
    tell(granny, WALK[w].at, { between: i => { if (w === 'ba' && i === 0) { T.show({ start: true }); game.sound('mark', T.where({ state: 'locked' })); } } });
  }
  const endWord = button('Τέλος λέξης', () => T.end(), { key: 'KeyT' }), wipe = button('Σβήσε τη λέξη', () => { if (practice() || !T.reading?.over) clean(); }, { key: 'KeyX' });
  /** The word is wiped away, and the next one begins at the > again. */
  function clean() { T.light(null); afresh(); view?.look(''); chip('', null); T.hint({ state: 'locked' }); buttons(); }
  /* Nothing read yet: no chip at all. */
  const chip = (w, i) => { view?.set(w, i); if (view) view.style.display = w ? '' : 'none'; };
  /** What the letters of a machine mean. It is written on the ground too, but on a phone on its side that line lies below the picture, and on a short one under the word. Only a finger sees it (play.css). */
  const means = m => Object.assign(document.createElement('p'), { className: 'means', textContent: m.sign.letters });
  function panelWalk() { show(free() ? row(view, means(TURNSTILE), endWord, wipe) : row(view, means(TURNSTILE))); buttons(); }
  function buttons() { const R = T.reading, n = R?.word?.length ?? 0; wipe.disabled = R?.over ? !practice() : !n; endWord.disabled = !(n || R?.ready && (practice() || task() === 'empty')) || R.over; }
  /** What blinks: the arrow of the letter that is read now. In a word of his own nothing does. */
  function hintWalk() { const r = T.reading; T.hint(r && !r.free && r.letter ? { arrow: [r.at, r.letter] } : null); }
  function leaveWalk() { walkOn = false; T.rest(); if (practice()) T.lamp(lamp); T.hint(null); hush(false); hidePanel(); }

  const showEnd = yes => { T.show({ post: true }); T.lamp(yes ? 'open' : 'locked'); T.light(yes ? 'yes' : 'no'); };
  lessons.moment('b own', { before() { showEnd(true); } });
  lessons.moment('ba empty', { before() { showEnd(false); } });
  lessons.moment('b', {
    between(key) { T.show({ finals: key === 'double' }); if (key === 'double') game.sound('mark', T.where({ state: 'open' })); },
    finish() { T.show({ finals: true }); }
  });
  lessons.moment('language', {
    before() { T.lamp(null); T.light(null); },
    between(key) { if (key === 'ending') sign('turnstile', board(TURNSTILE, true)); },
    finish() { mem.walked = 6; keep(); T.light(null); lamp = 'locked'; T.lamp(lamp); room.turnstile({ open: false }); }
  });
  lessons.moment('onward', { directions: ['go', 'keeper'] });
  lessons.moment('road', { directions: ['back', 'go'] });
  function ended({ word: w, yes }) {
    const t = task(), good = guided || (t === 'empty' ? !w : t !== 'own' || yes);
    unsay(); view?.look(yes ? 'good' : 'bad'); hush(false); if (!w && (practice() || t === 'empty') && view) { view.set('', null); view.style.display = ''; } buttons();
    if (practice()) return;
    if (good) {
      if (t === 'empty') mem.empty = true; else mem.walked = Math.max(walked(), { b: 1, ba: 3, own: 5 }[t]);
    }
    if (yes) { mem.hung = { ...mem.hung, [w]: true }; T.hang(w); game.sound('tear', { ...P.bar, delay: .6 }); }
    if (good && t === 'own') {
      shared.lit = { ...shared.lit, turnstile: true }; game.won(['dfa-run'], { spot: 'turnstile' }); game.note('dfa-run');
    }
    if (good || yes) keep();
    /* Not the one that is wanted: it is said why, it is wiped away, and the next one begins by itself. */
    if (!good) {
      const n = t === 'empty' ? 0 : wrong('own word');
      return void tell(granny, t === 'empty' ? ASTRAY.letters : [ASTRAY.no(short(w)), ...n === 2 ? [ASTRAY.take] : n > 2 ? [ASTRAY.together] : []]).then(() => {
        if (!walkOn || task() !== t || !T.reading?.over) return;
        if (n > 2) { guided = true; beginWalk(); } else clean();
      });
    }
    const id = t === 'own' ? 'own:' + short(w) : t;
    lessons.owe(id, ...t === 'own' ? ['language', mem.lamp ? 'knows' : 'onward'] : []);
    lessons.read(id).then(() => {
      guided = false; leaveWalk();
      if (task() === 'end') language();
    });
  }
  /** All that he has done now gets the names it has in the exam. Then he does something again, and with his first steps she says where they go. */
  let bye = null;   /* where he stood when she was done */
  function language() {
    if (language.on) return;
    language.on = true;
    if (!lessons.has('language')) lessons.owe('language', mem.lamp ? 'knows' : 'onward');
    lessons.read('language').then(() => {
      game.audio.layer('turnstile', 1, 4);
      bye = { x: h.x, z: h.z }; if (!mem.lamp) send(granny, P.granny.pier, corners(granny, P.granny.pier));   /* to the bar: from there they go on */
    });
  }
  const onward = () => { bye = null; lessons.read(lessons.has('knows') ? 'knows' : 'onward'); };
  /** A correction that still stands there is out of date as soon as he does the right thing. */
  let astrayNow = false;
  function unsay() { if (astrayNow) { astrayNow = false; game.ui.hush?.(); } }
  function astray(e) {
    if (practice()) return;
    const { kind, want, at } = e, name = id => TURNSTILE.states.find(s => s.id === id).name;
    const say = text => { if (talking) return; astrayNow = true; tell(granny, text, { still: () => astrayNow }).then(() => { astrayNow = false; }); };
    if (kind === 'letter') return say(ASTRAY.letter(e.got, want));
    if (kind === 'away') return say(ASTRAY.away(name(at)));
    if (e.arrow) T.hint({ arrow: [e.arrow.from, e.arrow.letter] });
    say(ASTRAY.disc(name(at)));
  }

  /* ================ Laying an arrow: the same at the lighthouse and at the tolls ================ */
  /* At the tolls what is asked stands on the screen for as long as he thinks. With an arrow in his beak also the way to put it back: at the lighthouse
     only that, because there is one arrow, and the goal says what it is for. */
  const question = document.createElement('p'); question.className = 'piece asks';
  const back = button('Άφησέ το', () => floorNow()?.drop(), { key: 'KeyQ' });
  const floorNow = () => area && area !== 'turnstile' ? F[area] : null;
  let help = null;   /* the disc grandma names after the third mistake */
  function panelBuild() {
    const f = floorNow(), s = f === B && ready() ? asked(B) : null, held = f?.held;
    if (f === L) return !held ? hidePanel() : shown === 'back' ? undefined : show(row(back), 'back');
    /* On a phone on its side the talk has to stand at the top, over nothing that he needs: the word makes way for it. */
    if (f === B && done && !paper) { if (talking && ui.dataset.hands === 'touch' && innerHeight < 480) hidePanel(); else if (shown !== 'tape') show(row(tape, means(TOLLS)), 'tape'); return; }
    const text = paper || acting || lessons.dueAt(VISIT.tolls) ? null : s?.arrow ? ARROWS[s.arrow.join(' ')].asks : s?.start ? TOLL.start.asks : s?.finals ? TOLL.finals.asks : null;
    if (!text) return hidePanel();
    if (shown === `${text} ${!!held}`) return;
    question.textContent = text; show(held ? row(question, means(TOLLS), back) : row(question, means(TOLLS)), `${text} ${!!held}`);
  }
  /** A wire hums as long as it is in its socket. */
  function hums(secs = .05) {
    const off = f => !f.missing.length || !!f.held && f.missing.length < 2;
    room.wire('light', !off(L)); hum('lamp', !off(L), secs); room.wire('tolls', !off(B));
    for (const [p, l] of TOLLS.miss) hum(`${TOLL_WIRES[p]}-${l}`, B.missing.some(([q, k]) => q === p && k === l) && !(B.held?.from === p && B.held?.letter === l), secs);
  }

  /* ================ The lighthouse ================ */
  /* No post with ΝΑΙ and ΟΧΙ: no word is read here, and one sees whether it shines. */
  await rest();
  const saveLight = () => { keepText(mem, 'light', L.text()); keep(); };
  const L = lay(LIGHT, { post: null, on: {
    take({ lifted }) { if (lifted) saveLight(); hums(); L.hint(help ? { state: help } : null); panelBuild(); }, drop() { hums(); L.hint(L.told ? { socket: ['low', 'a'] } : null); panelBuild(); },
    lay() { saveLight(); hums(); L.hint(null); panelBuild(); }
  } });
  let stays = false;   /* grandma does not go yet: she has something to say as soon as Αργύρης is in */
  let pulling = false, waited = 0, linger = 0, helped = 0, lowered = false;   /* lowered: he has heard that the lamp can go down, and only not up. waited: for grandma, who is on her way. linger: the picture stays a moment after the lever, so that one sees where the lantern has stopped. helped: how often he has asked her for help here */
  const GLOW = { off: 'off', low: 'low', high: 'high' };
  function dressLight() {
    L.load(mem.light?.text ?? ''); L.lamp(mem.lamp ? 'high' : 'low'); L.wake(mem.called || mem.lamp ? null : false); room.lamp(mem.lamp ? 'high' : 'low', { now: true });
    sign('light', board(LIGHT)); L.may(null); L.blame(null); L.hint(null);
    L.dim(mem.lamp || L.told ? false : LIGHT.moves.filter(([p]) => p !== 'low').map(([p, l]) => [p, l]));
  }
  /** So many seconds of the game. */
  const pause = secs => game.scene(`pause ${++pauses}`, s => s.wait(secs), { free: true }); let pauses = 0;
  const lampTo = id => { L.lamp(id); room.lamp(GLOW[id]); };
  async function pull(letter) {
    const where = letter === 'a' ? P.up : P.down, his = argyris ?? granny, hers = near(granny, h, 20) ? granny : his;   /* what happened he says, whose lighthouse it is. What it takes she says */
    if (pulling || L.held) return;
    game.sound(letter === 'a' ? 'up' : 'down', where); room.lever(letter === 'a' ? 'up' : 'down');
    pulling = true;
    try {
      const v = visit, from = L.lit, { to, says } = lever(letter, { lit: from, moves: L.machine.moves, mended: !!mem.lamp, told: !!L.told, lowered });
      /* Also for whoever has not been told yet what the drawing is. From the first lever on it lies there bright, with all its arrows: he has just seen one of them work */
      if (!mem.lamp && !L.told) { L.wake(null); L.dim(false); }
      const fixed = to === 'high' && from === 'low' && !mem.lamp;
      if (fixed) {
        shining = stays = true;
      } else if (says === 'off' || says === 'same') { keepText(mem, 'light', ''); keep(); }
      await L.roll(letter); if (v !== visit) return;
      if (!to) { game.sound('question', where); return void (says === 'empty' ? tell(his, SAID.empty) : talking || talkArgyris('nothing')); }
      room.lamp(GLOW[to]); if (to === 'off' && from !== 'off') game.sound('dim', P.light); if (to === 'low' && from !== 'low') game.sound('low', P.light);
      if (fixed) {
        mem.lamp = true; shared.lit = { ...shared.lit, lighthouse: true };
        if (mem.bridge) keep(); else lessons.owe('road');
        game.won(['dfa-state-meaning'], { spot: 'lighthouse' }); return void shines();
      }
      if (!says) return;
      await pause(1.3);   /* one sees what the lamp does, and then somebody says it */
      if (says === 'lower') return void (talking || talkArgyris('lower'));
      /* Not what the lever is for: it is seen, it is said, and the arrow is in its socket again. */
      const n = wrong('arrow low a');
      game.lost(['dfa-state-meaning'], { spot: 'lighthouse' }); L.blame({ arrow: ['low', 'a'] });
      await tell(his, SAID[says]);
      if (n > 1) await tell(hers, n > 2 ? SAID.together : SAID.hint);
      if (n > 2) help = 'high';
      L.blame(null); lampTo('low'); if (L.take('low', 'a')) L.drop();
    } finally { pulling = false; linger = 1.6; }
  }
  let shining = false;
  const shines = () => game.scene('shines', async s => {
    const tall = innerWidth < innerHeight, side = P.granny[tall ? 'besideTall' : 'beside']; settles(side); send(granny, side);   /* she comes to them while it grows bright: she has something to say about the boats */
    hidePanel(); game.frame(null); view = null; frameOn = null; linger = 0; help = null;
    game.sound('lighthouse', P.light); game.sound('horn', { delay: 1.5 }); game.audio.layer('lamp', 1, 4); game.audio.bed('beam', 1, 3);
    room.lamp('high'); sail();
    await film(s, [{ ...SHOTS.light, secs: 1.2, hold: 2.2 }]);
    /* «Κοίτα»: he says it while one looks at the boats. */
    s.look(SHOTS.boats, { secs: 1.6 }); await s.wait(.7); await s.say(argyris, SAID.boats);
    game.frame({ yaw: -Math.PI / 2, pitch: .16 }); game.frame(null); s.look(null);   /* the door with all three before it */
    shining = false;
    B.wake(null); room.note(false); L.may(null);
  }).then(() => game.scene('thanks', async s => {
    await tell(argyris, SAID.shines); game.rescue('argyris'); toBed(); await s.wait(1.2);   /* one sees him go before somebody else has the word */
    if (!near(granny, h, 3)) send(granny, P.argyrisDown, [], { run: true }); await s.wait(.7);   /* and she comes to where he stood */
    if (mem.bridge) await tell(granny, mem.sheet ? goesOn ? OVER.back : unlearnt(mem) ? IDLE.left : SHEET.over : IDLE.sheet); else await lessons.read('road'); stays = false;
  }, { free: true }));
  /** Αργύρης goes to lie down, as he says: to the blue door of his lighthouse, it opens, he is in the dark behind it, and it shuts. */
  const toBed = () => game.scene('to-bed', async s => {
    const a = argyris, D = P.door;
    if (!a) return;
    for (let i = 0; !await a.walk(D.x, D.z, { yaw: -Math.PI / 2, through: i > 2 }); i++) await s.wait(.5);   /* whoever stands before it is waited for, and nothing else keeps him from it */
    room.door(true); game.sound('open', D); await s.wait(.3);
    const { x } = a, on = { x, y: a.y, z: a.z, yaw: a.yaw }; a.aboard(on);
    await s.wait((x - D.in) / a.model.gait.speed.walk, k => { on.x = x + (D.in - x) * k; on.yaw += (-Math.PI / 2 - on.yaw) * .2; });
    a.remove(); if (argyris === a) argyris = null;
    room.door(false); game.sound('close', D);
  }, { free: true });
  /** Αργύρης waits until he is spoken to, or until somebody pulls a lever. Then it is his lighthouse that is mended. Whoever cannot read a drawing yet is asked first, and what he has
      heard by then he does not hear again (mem.hailed). pulled: what he has just seen, 'nothing' or 'lower'. To whoever finds the lamp gone out he does not say that it is stuck at low. */
  async function talkArgyris(pulled = !mem.lamp && !lowered && L.lit === 'off' ? 'lower' : null) {
    if (pulled === 'lower') lowered = true;
    if (mem.called || mem.lamp) return tell(argyris, SAID[pulled] ?? SAID.again[mem.lamp ? 'after' : 'before']);
    const hail = mem.hailed ? [] : SAID.call.slice(0, pulled ? 1 : 3), done = () => { mem.called = true; L.wake(null); keep(); };
    const lines = to => [...hail, ...pulled ? [SAID[pulled]] : [], ...pulled === 'nothing' ? [] : [to]];   /* «nothing» sends him to the drawing itself */
    if (!lesson(mem)) return tell(argyris, lines(SAID.call[3])).then(done);
    const yes = await knows(argyris, lines(TURN.argyris));
    mem.hailed = true; if (!yes) mem.met = true;   /* she is at the little gate then, as he says, also for whoever has run past her in the square */
    keep(); if (yes) done();
  }
  /** On his floor: what the letters are here, and what is missing. What is dull lights up as it is named. Grandma says it, and if she is not here yet, whose lighthouse it is. Whoever has
      laid the arrow before he went away finds it where he has laid it, and she only says what is left. */
  function tellLight() {
    if (L.told || tellLight.on) return;
    const who = near(granny, h, 16) ? granny : argyris ?? granny, laid = !L.missing.length; tellLight.on = known(who);
    if (laid) L.dim(false);
    tell(who, laid ? IDLE.pull : SAID.see, { between: i => { if (i === 1) { L.dim(false); L.shine('low', 'b'); L.hint({ socket: ['low', 'a'] }); } } }).then(() => { L.told = true; tellLight.on = null; });
  }

  /** The camera shows something for a few seconds, and E gives it back. Nothing of the screen lies over it meanwhile, no goal and no button. */
  let filming = false;
  async function film(s, shots) {
    let free = false, ready = false;   /* the E that closed the last line, or one too many, does not take the film away */
    const go = () => { free = ready; };
    setTimeout(() => { ready = true; }, 700);
    game.keys({ KeyE: go, Enter: go, Space: go }, { free: false }); game.panel(null); filming = true;
    try {
      for (const { from, at, across, secs, hold = 0, each } of shots) {
        if (free) { each?.(1); continue; }
        s.look({ from, at, across }, { secs });
        const all = secs + hold;
        for (let t = 0; t < all && !free && !s.skipped; t += .1) { await s.wait(.1); each?.(Math.min(1, t / all)); }
        each?.(1);
      }
    } finally { game.keys(null); shown = null; filming = false; }
  }

  /* ================ The tolls ================ */
  /* One question after the other (step() in play.js). Grandma does at the real tolls what is asked, and stays in the middle of it: right under the bar, or with her
     money on the tray. He takes the arrow to a circle, and the tolls do at once what he has laid: siren, bar, or nothing. Right: it stays and is kept. Wrong: it is seen
     why nobody wants that, and the arrow is in his beak again. When all of it lies there he tries them himself, on foot, at the window and at the bar. */
  await rest();
  const B = lay(TOLLS, { yours: { start: true, finals: true }, post: room.floors.tolls.post, on: {
    take() { hums(); B.hint(help ? { state: help } : null); panelBuild(); }, drop() { hums(); if (!acting) showWhere(); panelBuild(); },
    lay(e) { hums(); if (!putting) laid(e); }, start(id) { if (id && !putting) started(id); }, final(id, yes) { if (!putting) ringed(id, yes); }
  } });
  let acting = false, asking = false, paper = null, wishing = false, saying = null, putting = false, lowering = false;   /* acting: the tolls are at work, and nothing answers his E. saying: the question that has been asked. putting: it is me who moves something, not he */
  for (const o of B.spots) {
    const { when } = o, final = o.id.endsWith('-final');
    o.when = () => !acting && when() && !(final && B.finals.includes(B.over));
    if (/-(start|final)$/.test(o.id)) o.reach = Math.max(o.reach, B.plan.r);   /* a disc answers wherever he stands on it, not only in its middle */
  }
  const ready = () => !!mem.lamp && !!mem.wish && !!mem.told && !mem.bridge, idOf = s => s.arrow ? `arrow ${s.arrow.join(' ')}` : s.start ? 'start' : s.finals ? `final ${s.finals.length}` : 'ready';
  const mine = f => { putting = true; try { return f(); } finally { putting = false; } }, store = () => { keepText(mem, 'toll', B.text()); keep(); }, called = id => TOLLS.states.find(q => q.id === id).name;
  const LINE = P.tollBar.z, inLane = x => Math.max(4.6, Math.min(7.2, x));
  let raised = false, rings = false;
  function bar(up) { if (raised !== up) game.sound(up ? 'lift' : 'back', P.tollBar); raised = up; room.tollBar(up, { now: lessons.returning }); }
  function ring(yes) { if (rings === yes) return; rings = yes; room.siren(yes); if (yes) game.sound('alarm', P.tollTray); game.audio.bed('alarm', yes ? 1 : 0, .03); if (yes) game.audio.bed('alarm', .18, 2.5); }   /* it never stops, but one can think beside it */
  /** The tolls are in this state: the lantern, the bar, the siren. */
  function stage(id) { B.lamp(id); bar(id === 'open'); ring(id === 'alarm'); }
  /** What blinks while he looks for it. */
  const tollLessons = 'arrow start final trap try free twice rings works lower bridge';
  lessons.moment('mind rail letters b ba empty own language knows onward', { goal: VISIT.gate, place: () => STATIONS.turnstile });
  lessons.moment('road', { goal: VISIT.light, place: () => ({ ...P.up, x: P.up.x + 1.5, yaw: -Math.PI / 2 }) });
  lessons.moment('sheet', { goal: VISIT.tolls, place: () => P.tollWait });
  lessons.moment(tollLessons, { goal: VISIT.tolls, place: () => ({ x: 5.2, y: 1, z: -35, yaw: Math.PI }), before() { B.hint(null); } });
  lessons.moment('arrow', { before(k) { stage(goes(...k.split(' '))); B.light(null); B.hint(null); } });
  lessons.moment('start', { before() { stage('locked'); B.light(null); } });
  lessons.moment('final', { before(q) { stage(q); B.light('yes'); } });
  lessons.moment('trap', { before() { stage('alarm'); B.light('no'); B.hint({ state: 'alarm' }); }, finish() { stage('locked'); B.light(null); B.hint(null); } });
  lessons.moment('twice rings', { before() { stage('alarm'); B.light('no'); } });
  lessons.moment('rings', { finish() { if (lessons.returning) { stage('locked'); B.light(null); } } });
  lessons.moment('works', { before() { stage('open'); B.light(null); } });
  function showWhere() { const s = asked(B); B.hint(help ? { state: help } : s.arrow ? { socket: s.arrow } : null); }
  function dressTolls() {
    B.wake(isBack(mem) ? null : false); room.note(!isBack(mem));
    B.load(mem.bridge ? JSON.stringify({ moves: TOLLS.moves, start: TOLLS.start, finals: TOLLS.finals }) : keepRight(mem.toll?.text ?? '')); B.may(null); B.blame(null); B.hint(null); B.light(null);
    done = !mem.bridge && asked(B).ready && mem.paid?.text || ''; side = 1; under = null; tape.set(done, done.length); tape.look(done ? 'good' : '');
    if (done) { B.light('yes'); saying = 'ready'; }
    raised = !!(mem.bridge || done); room.tollBar(raised, { now: true }); B.lamp(raised ? 'open' : mem.wish && !asked(B).start ? 'locked' : null); room.money(null); bow(0); granny.pose('idle');
    sign('tolls', mem.wish ? wishSign() : []); room.bridge(mem.bridge && !lessons.has('lower') ? 1 : 0, { now: true });
  }
  const wishSign = () => mem.bridge ? [TOLLS.sign.language, TOLLS.sign.letters] : [TOLLS.sign.wish, TOLLS.sign.letters];
  async function wish() {
    if (wishing || mem.wish) return;
    wishing = true;
    try { if (lesson(mem) && !await knows(fani, TURN.fani)) return; await tell(fani, TOLL.wish); mem.wish = true; keep(); sign('tolls', wishSign()); B.lamp('locked'); game.sound('mark', P.fani); } finally { wishing = false; }
  }

  /* ---------- Grandma there ---------- */
  /* bowed: 0 she stands, 1 she is as low as the bar. For her alone, and only close to it, the bar that is down is no wall. */
  let bowed = 0;
  const bow = v => { bowed = v; granny.model.root.scale.set(1 + .1 * v, 1 - .4 * v, 1 + .1 * v); }, beyond = () => granny.z < LINE - .3, go = (c, p, o) => c.walk(granny, p.x, p.z, { run: true, ...o });
  for (const name of ['update', 'walk']) { const own = granny[name]; granny[name] = (...a) => Math.abs(granny.z - LINE) < 1.7 && granny.x < P.tollBar.x + 2 ? room.under(() => own(...a)) : own(...a); }
  /** Right under the bar, from the side where she is. Down she has to bow for it. */
  async function toBar(c) {
    room.money(null); c.pose(granny, 'idle');
    if (Math.abs(granny.z - LINE) < .3) return;
    const from = beyond() ? P.tollBeyond : P.tollFront;
    if (!near(granny, from, .35)) await go(c, from);
    if (!raised) await c.wait(.18, bow);
    await go(c, { x: from.x, z: LINE + (from.z > LINE ? .12 : -.12) }, { run: raised });   /* a hand's breadth short of it: where she stands says where she came from */
    if (raised) return;
  }
  /** And on to the other side. */
  async function through(c) { await go(c, granny.z > LINE ? P.tollBeyond : P.tollFront); if (bowed) await c.wait(.18, k => bow(1 - k)); }
  async function toWindow(c) {
    if (beyond()) { await toBar(c); await through(c); }
    if (!near(granny, P.tollPay, .3)) await go(c, P.tollPay, { yaw: Math.PI });
    granny.look({ x: P.tollTray.x, y: P.tollTray.y, z: P.tollTray.z }); c.pose(granny, 'point'); await c.wait(.25); room.money('tray'); game.sound('coin', P.tollTray); await c.wait(.3);
  }
  /** Out of his way: the lane belongs to him now. */
  const aside = c => { room.money(null); c.pose(granny, 'idle'); if (!near(granny, P.tollWait, .5)) go(c, P.tollWait).then(() => granny.look('hero')); };
  /** She is doing what this letter means, up to the moment that the question describes. */
  const does = (c, letter) => letter === 'b' ? toWindow(c) : toBar(c);
  /** Φανή has the key of the siren. What was done before is over, and the tolls begin anew. */
  async function stops(c) { presses = true; fani?.look({ x: P.tollTray.x, y: her.at === 'booth' ? 2 : 4, z: P.tollTray.z }); if (fani) c.pose(fani, 'point'); await c.wait(.45); game.sound('alarm-off', P.fani); ring(false); B.light(null); await c.wait(.35); presses = false; if (fani) { c.pose(fani, 'idle'); fani.look(null); } }

  /** The next question, asked by what grandma does. */
  function askNext(s) {
    saying = idOf(s); halt(granny); if (s.ready && her.at === 'tolls') goesIn();
    acting = asking = true; help = null; B.may(null); B.hint(null); hidePanel();
    game.scene('asks', async c => {
      try {
        if (!mem.told) { await tell(granny, TOLL.floor); mem.told = true; keep(); }
        granny.look('hero');
        if (s.arrow) {
          const [p, l] = s.arrow, Q = ARROWS[`${p} ${l}`], twice = p === 'open' && l === 'b';
          if (p === 'locked' && l === 'b') { if (B.lit !== 'alarm') { stage('alarm'); await c.wait(.8); } await Promise.all([stops(c), beyond() ? null : go(c, P.tollFront)]); granny.look('hero'); }   /* he sees who stops it, whenever he comes to this question */
          if (B.lit !== p) stage(p);
          if (twice) await does(c, l);
          await tell(granny, Q.say);
          if (!twice) await does(c, l);
        } else if (s.start) {
          /* Nobody has come yet: no lantern on any circle. Φανή opens for her once, or she would set off the alarm on her way back. */
          B.lamp(null); if (beyond()) { bar(true); await c.wait(.3); await toBar(c); await through(c); } bar(false); await go(c, P.tollWait); granny.look('hero'); await tell(granny, TOLL.start.say);
        } else if (s.finals) {
          aside(c); stage('locked'); B.light(null); if (s.finals.length < 2) return void await tell(granny, TOLL.finals.more);
          await tell(granny, TOLL.finals.say, { between: i => { if (!i) blink(); } });
        } else { aside(c); stage('locked'); B.light(null); if (!mem.tried?.alarm && !mem.tried?.pass) await tell(granny, TOLL.ready); }
      } finally { acting = asking = false; showWhere(); panelBuild(); }
    }, { free: true });
  }
  /** Both lamps of the post, one after the other: this is what grandma speaks of. */
  const blink = () => game.scene('blink', async c => { for (const l of ['yes', 'no', 'yes', 'no', null]) { B.light(l); await c.wait(.28); } }, { free: true });
  /** Whatever he laid: the tolls do it, somebody says what it was, and what was wrong is taken away again. redo: how. back: grandma is again where she was asked from. */
  const act = (kind, happens, yes, no, redo, back = () => {}) => {
    acting = true; B.may(null); B.hint(null); hidePanel();
    if (!no) { store(); lessons.owe(...yes); }
    game.scene('acts', async c => {
      try {
        await happens(c);
        if (!no) {
          help = null; game.sound('mark', P.fani);
          for (const id of yes) await lessons.read(id);
          return;
        }
        const n = wrong(kind); no.seen?.();
        await tell(granny, [no.what, ...n === 2 ? [no.hint] : n > 2 ? [no.hint, no.together] : []]);
        help = n > 2 ? no.right : null; mine(redo); await back(c);
      } finally { acting = false; if (B.held) B.hint(help ? { state: help } : null); else showWhere(); panelBuild(); }
    }, { free: true });
  };
  function laid({ from, letter, to }) {
    const Q = ARROWS[`${from} ${letter}`], right = goes(from, letter), open = from === 'open', passes = letter === 'a';
    if (to !== right) { const l = lost({ arrow: [from, letter] }); game.lost([l.skill], { spot: 'tolls', ...l.sign && { sign: l.sign } }); }
    act(`arrow ${from} ${letter}`, async c => {
      if (B.lit !== from) B.lamp(from);
      await c.wait(.2); ring(to === 'alarm'); if (to === 'open') bar(true); else if (!passes) bar(false);
      const rolled = B.roll(letter);
      if (passes) { game.sound('a', { ...P.tollBar, delay: .1 }); if (raised && bowed) await c.wait(.18, k => bow(1 - k)); await through(c); if (to !== 'open') bar(false); } else { room.money('in'); await c.wait(.45); c.pose(granny, 'idle'); }
      await rolled; granny.look('hero'); await c.wait(.35);
    }, ['arrow:' + from + ' ' + letter], to !== right && { what: Q.no[to], hint: Q.hint, together: TOLL.together(called(right)), right }, () => {
      stage(from); B.take(from, letter); if (!B.inside(h.x, h.z, 2)) B.drop();
    }, c => does(c, letter));
  }
  function started(id) {
    const S = TOLL.start;
    act('start', async c => { stage(id); await c.wait(.4); if (id === 'open') { await toBar(c); await through(c); granny.look('hero'); } }, ['start'], id !== TOLLS.start && { what: S.no[id], hint: S.hint, together: TOLL.together(called(TOLLS.start)), right: TOLLS.start },
      () => { B.put('start', id); B.lamp(null); ring(false); }, async c => { if (beyond()) { await toBar(c); await through(c); } bar(false); });
  }
  function ringed(id, yes) {
    const S = TOLL.finals, right = TOLLS.finals.includes(id);
    if (!yes) return;
    act('final', async c => { stage(id); await c.wait(.4); B.light('yes'); game.sound('yes'); await c.wait(.7); }, ['final:' + id, ...asked(B).ready ? ['trap'] : []], !right && { what: S.no, seen: () => { B.light('no'); game.sound('no'); }, hint: S.hint, together: S.together(called(asked(B).finals[0])), right: asked(B).finals[0] },
      () => { B.put('final', id); B.light(null); stage('locked'); });
  }

  /* ---------- He tries them himself ---------- */
  /* done: his letters since the tolls were last set back, and so they stand on the tape. side: 1 he is before the bar, −1 behind it. under: he is on his way below it, to this side. */
  const tape = word('', { name: 'Λέξη' }), tries = () => ready() && !!asked(B).ready && !paper && !lowering;
  let done = '', side = 1, under = null, visit = 0;   /* visit: whoever has left and come back finds nothing of before still going on */
  /** The tolls do what he has built with what he has just done: his letter is on the tape, the light goes along its arrow, and the post answers. */
  async function happens(letter) {
    const from = B.lit, to = goes(from, letter), v = visit;
    acting = true; if (!done) hush(true);
    done += letter; tape.set(done, done.length); tape.look(''); panelBuild(); B.light(null);
    keepText(mem, 'paid', letter === 'b' ? done : '');
    if (letter === 'a') {
      game.sound('a', P.tollBar);
      mem.tried = { ...mem.tried, [to === 'alarm' ? 'alarm' : 'pass']: true };
    }
    if (to === 'alarm' && twice()) lessons.owe('twice');
    if (mem.tried?.alarm && mem.tried.pass) opened(true);
    else if (to === 'alarm') lessons.owe('rings');
    else keep();
    ring(to === 'alarm'); bar(to === 'open');
    await B.roll(letter); if (v !== visit) return;
    const yes = TOLLS.finals.includes(to); B.light(yes ? 'yes' : 'no'); tape.look(yes ? 'good' : 'bad'); game.sound(yes ? 'yes' : 'no');
    acting = false;
    if (to === 'alarm') tried('alarm'); else if (letter === 'a') tried('pass');
  }
  const pay = () => {
    room.money('in'); game.sound('coin', P.tollTray);
    if (her.at === 'booth') { presses = true; fani.pose('point'); pause(.6).then(() => { presses = false; fani.pose('idle'); }); }   /* she takes it */
    return happens('b');
  };
  /** Below the bar that is down. It counts when he is under it: watch() sees that. Before the tolls are ready it counts for nothing: it only lets somebody out again who
      ran through behind grandma while the bar was up. */
  function duck() { const to = h.z > LINE ? -1 : 1; if (tries()) { acting = true; under = to; } h.fly({ x: inLane(h.x), y: 1, z: LINE + to * 1.25 }, .8, { arc: 0, pose: 'duck' }); }
  /** Every frame while he tries them: has he gone past the bar? */
  function watch() {
    const now = h.z < LINE - .45 ? -1 : h.z > LINE + .45 ? 1 : side;
    if (under) { if ((h.z - LINE) * under < 0) return; side = under; under = null; return void happens('a'); }
    if (now === side) return;
    if (!raised || h.x < GATEWAY.x0 || h.x > GATEWAY.x1) side = now; else if (!acting) { side = now; happens('a'); }
  }
  const twice = () => { const times = l => done.split(l).length - 1; return times('b') > 1 && times('b') >= times('a'); };
  /** He has seen this. After both Φανή lowers the bridge. */
  function tried(what) {
    const { alarm, pass } = mem.tried, v = visit;
    if (what === 'pass') return alarm ? works() : void tell(granny, TOLL.free);
    acting = true;
    game.scene('rang', async c => {
      try {
        await c.wait(.8); await lessons.read('twice');
        if (pass) await tell(fani, TOLL.ringsLast); else await lessons.read('rings');
        await stops(c);
        done = ''; tape.set(''); hidePanel();
        /* She lets him back to where one pays: the bar goes up for him, and what was done before does not count any more. */
        if (!pass) { B.lamp(null); if (h.z < LINE + .5) { bar(true); await c.wait(.3); await c.walk(h, inLane(h.x), LINE + 1.5); } side = 1; stage('locked'); }
      } finally { acting = false; panelBuild(); }
    }, { free: true }).then(() => { if (pass && v === visit) works(); });
  }
  /** The tolls do both, and the bridge is down for good. The film itself is owed until both halves are down. */
  function opened(show = false) {
    /* No mistake, from somebody who never read a word at the little gate: he knew it. */
    const knew = walked() < 3 && !Object.keys(mem.fails ?? {}).some(k => /^(arrow (locked|open|alarm)|start|final)/.test(k));
    mem.bridge = true; shared.lit = { ...shared.lit, tolls: true }; if (show) lessons.owe('works', 'lower', 'bridge'); else keep();
    game.won(['dfa-design'], { spot: 'tolls', hard: knew ? 2 : 1 }); game.note('dfa-design');
  }
  const works = async () => {
    acting = true; await lessons.read('works'); await lessons.read('lower'); await lessons.read('bridge');
  };
  const down = () => game.scene('bridge', async s => {
    acting = lowering = filming = true;
    game.frame(null); frameOn = null; hidePanel(); hush(false); done = ''; tape.set('');
    stage('open'); B.light(null); await s.wait(.6);
    /* Both of them go up to the bridge, under the bar that stays up. One sees them go there, from the side, and both halves that still stand up. Then they come down. */
    halt(granny); const E = P.tollEdge, G = P.tollSide, late = o => o.z > LINE - .4, step = async (who, to, o) => { if (late(who)) await s.walk(who, P.tollFront.x, P.tollFront.z, o); await s.walk(who, to.x, to.z, o); };
    for (const go of [step(granny, G, { run: true }), step(h, E)]) go.catch(() => {});   /* he may leave in the middle of it */
    await film(s, [{ ...SHOTS.bridge, secs: 1.3, hold: .3, each: k => { if (k === 1) { game.sound('bridge', P.bridge); game.audio.layer('bridge', 1, 4); } } }, { ...SHOTS.bridge, secs: 0, hold: 6.6, each: k => room.bridge(Math.min(1, k * 6.6 / 5)) }]);   /* five seconds: then the bridge is heard to land too (sounds.js) */
    if (!near(h, E, .7)) h.place(E.x, E.z, E.yaw); if (!near(granny, G, .7)) granny.place(G.x, G.z, G.yaw); h.face(P.bridge.x, P.bridge.z); granny.look('hero');
    room.bridge(1); game.frame({ yaw: Math.PI, pitch: .16 }); game.frame(null); s.look(null, { secs: 1.5 }); lowering = acting = false;   /* the camera is his again, and looks over the bridge along the road behind it */
    post = 'edge'; help = null; hums();
    sign('tolls', wishSign());
  }, { always: true });
  lessons.film('lower', down);

  /* ================ Whoever has not learned to read a drawing yet ================ */
  /** Whoever stands at the machine asks him. Not yet: he hears where he learns it, and nothing here is taken from him. → true: he knows it, he says */
  async function knows(who, why) {
    tell(who, why);
    if (await ask(who, TURN.ask, TURN.options)) { mem.turn = 'later'; keep(); return true; }
    tell(who, TURN.no); return false;
  }

  /* ================ Φανή, who is out with her boat until the lighthouse is bright ================ */
  /* at: 'sea' nobody sees her · 'boat' she stands in the first boat that comes in, until she has stepped off it · 'quay' she runs to the tolls · 'tolls' there she stands and says what
     she wants · 'booth' as soon as the tolls are whole she is behind their window, takes the money there and stops the alarm, and leans out when she speaks · 'door' she runs round to its door ·
     'sill' half a second, through it, in or out. From the moment she has landed she can be spoken to in every one of them (ashore): she once stood at 'door' for ever, because there was no way
     for her between the shelf of the window and the post, and the goal sent him to somebody who did not answer (docs/feedback.md, 27) */
  const MOOR = { x: -20, z: 4.7 }, QUAY = { x: MOOR.x, y: 1, z: 1.9 };
  /* Where her shoes are on the planks, in metres of the boat itself (props.js, 1.1 times as large in room.js): ahead of the mast and clear of the nets. RAIL: at its side,
     from where she leaps onto the pier. LEAVE: seconds from one to the other, until her feet leave the planks, and until she has landed. SIDE, EDGE: z of the side of the
     boat and of the edge of the pier. What is between them is water, and there lies her shadow */
  const DECK = new Vector3(-.46, .682, .33), RAIL = new Vector3(-.3, .682, -.74), LEAVE = { deck: .45, up: .62, all: 1.06 }, SIDE = 3.45, EDGE = 2.5;
  /** The first boat of the harbour (FLEET in room.js), by where it lies in the morning. */
  const boat = room.boats[0];
  /** The picture of the boats that come home: beside hers, so that she stays in it however long he reads. The lighthouse goes past behind her. Off the end of the pier it stops, and only looks after her. */
  function beside() { const { x, z } = boat.position, { from, at } = SHOTS.boats; Object.assign(from, { x: Math.min(x + 3.4, -33), y: 3.3, z: Math.max(z + 11, 20.4) }); Object.assign(at, { x: x + .4, y: 2.9, z }); }
  const her = { at: 'tolls', boat, off: 0, on: { x: 0, y: 0, z: 0, yaw: 0, ground: 0 } }, plank = new Vector3();   /* off: seconds since the boat lay still and she went. on: where she is carried (aboard() in actor.js) */
  /** She waves at whoever looks: at us as long as the film shows her, and then at him who made the lighthouse shine. */
  const greets = () => { const to = shining ? SHOTS.boats.from : h; return Math.atan2(to.x - her.on.x, to.z - her.on.z); };
  function sail() {
    if (!fani || mem.bridge) return;
    her.at = 'boat'; her.off = 0;
    stands(); her.on.yaw = greets(); fani.pose('wave'); fani.aboard(her.on);
  }
  function dressFani() {
    if (!fani) return;
    her.at = isBack(mem) ? 'tolls' : 'sea'; fani.pose('idle');
    if (her.at === 'tolls') { if (whole() && !mem.sheet) atWindow(); else fani.place(P.fani.x, P.fani.z, P.fani.yaw, P.fani.y); }
  }
  /** Her place in the booth. sits: where she is carried (aboard() of actor.js), out: how far she leans over the board, presses: she does something there. */
  const sits = { ...P.tollSeat, ride: true, ground: 1, lean: 0 }, whole = () => !!mem.bridge || !!mem.wish && !!asked(B).ready;
  let out = 0, presses = false;
  function atWindow() { her.at = 'booth'; out = 0; presses = false; fani.pose('idle'); fani.look(null); fani.aboard(sits); }
  /** To the tolls. If he stands on her very place she is there as well (close). */
  const comesUp = () => { her.at = 'quay'; send(fani, P.fani, corners(fani, P.fani), { run: true, close: 3, then: () => { her.at = 'tolls'; } }); };
  /** Round the corner to the door on the far side of the booth, and in. */
  const goesIn = () => { her.at = 'door'; send(fani, P.tollDoor, [P.tollGap, P.tollCorner].slice(fani.x > P.tollGap.x ? 1 : 0), { run: true, then: () => sill(true) }); };
  /** From wherever she is on that way to her place outside. */
  const goesOut = () => { her.at = 'tolls'; send(fani, P.fani, [P.tollCorner, P.tollGap].slice(fani.z < P.tollCorner.z - .3 ? 0 : fani.x > P.tollGap.x ? 1 : 2)); };
  /** Through the door. */
  const sill = inside => game.scene(`her door ${++pauses}`, async s => {
    const D = P.tollDoor, on = { ...D, x: inside ? D.x : D.x - 1, yaw: inside ? D.yaw : -D.yaw, ground: 1 };
    her.at = 'sill'; fani.aboard(on);
    await s.wait(.5, k => { on.x = D.x - (inside ? k : 1 - k); });
    if (inside) return atWindow();
    fani.pose('idle'); fani.aboard(null); goesOut();
  }, { free: true });
  /** She has landed, and answers. Only while he tries the tolls, E at her window pays. */
  const ashore = () => !!fani && !['sea', 'boat'].includes(her.at) && !(['door', 'sill', 'booth'].includes(her.at) && tries());
  function talkFani() {
    if (her.at !== 'quay' && !mem.sheet && mem.bridge) return void sheet();
    waits(fani);
    if (mem.sheet) return void tell(fani, SHEET.thanks);
    if (her.at === 'quay') return void tell(fani, SAID.landed);
    if (mem.wish) tell(fani, TOLL.again); else wish();
  }
  /** Her shoes are on the deck, however the boat turns and rolls. Once it lies still she goes to its side, and from there she leaps over to the pier, her wings up. */
  function stands() {
    const t = her.off, k = Math.min(1, t / LEAVE.deck), u = Math.max(0, (t - LEAVE.up) / (LEAVE.all - LEAVE.up)), on = her.on;
    boat.updateMatrix(); plank.lerpVectors(DECK, RAIL, k).applyMatrix4(boat.matrix);
    on.x = plank.x + (QUAY.x - plank.x) * u; on.y = plank.y + (QUAY.y - plank.y) * u + 1.3 * u * (1 - u); on.z = plank.z + (QUAY.z - plank.z) * u;
    on.ride = !t || t >= LEAVE.deck && t < LEAVE.up;
    on.hop = t >= LEAVE.up ? u : null;
    on.ground = !u ? on.y : on.z > SIDE ? plank.y : on.z > EDGE ? 0 : QUAY.y;
  }
  function follow(dt) {
    beside();
    if (her.at === 'booth') { out += ((speaker === 'fani' || presses ? 1 : 0) - out) * Math.min(1, dt * 7); sits.lean = .4 * out; }
    if (!fani || mem.sheet) return;
    fani.model.root.visible = her.at !== 'sea';
    if (her.at === 'sea') fani.place(MOOR.x - 8, MOOR.z + 8, 0, 0);
    /* Between two places she is always on her way: should anything have taken that from her, she sets off again. */
    if (!treks.has(fani)) { if (her.at === 'quay') comesUp(); else if (her.at === 'door') goesIn(); }
    if (her.at !== 'boat') return;
    if (Math.hypot(boat.position.x - MOOR.x, boat.position.z - MOOR.z) < .02) { const was = her.off; her.off = Math.min(LEAVE.all, was + dt); if (!was) fani.pose('idle'); else if (was < LEAVE.deck && her.off >= LEAVE.deck) fani.pose('cheer'); }
    stands();
    const d = (her.off ? Math.PI : greets()) - her.on.yaw, turn = Math.atan2(Math.sin(d), Math.cos(d));
    her.on.yaw += Math.sign(turn) * Math.min(Math.abs(turn), dt * (her.off ? 7 : 2.4));
    if (her.off < LEAVE.all) return;
    fani.pose('idle'); fani.place(QUAY.x, QUAY.z, Math.PI, QUAY.y); comesUp();
  }

  /** She is not here any more: she is awake, in the class. */
  const VILLAGE = { x: 26, z: -1, yaw: Math.PI / 2 }, leaves = () => { if (!fani) return; treks.delete(fani); fani.remove(); fani = null; };

  /** Grandma comes up to him, to say something: two metres before him, on the side where she is, or beside that where he stands on the bridge or at the edge of the water. */
  const comes = () => {
    if (near(granny, h, 4)) return Promise.resolve();
    const a = Math.atan2(granny.x - h.x, granny.z - h.z), p = [0, .7, -.7, 1.4, -1.4, 2.1, -2.1, Math.PI].map(by => ({ x: h.x + 2 * Math.sin(a + by), z: h.z + 2 * Math.cos(a + by), yaw: a + by + Math.PI })).find(c => holds(granny, c));
    return p ? Promise.race([pause(4), new Promise(there => { send(granny, p, [], { run: true, then: there }); })]) : Promise.resolve();
  };

  /* ================ The sheet ================ */
  let took = null;   /* where he stood when he took it, and has he been on the drawing since? */
  /** Whoever walks away from the drawing puts the sheet away: there the picture would no longer show him, and he could do nothing with it. */
  const walksOff = () => { if (B.inside(h.x, h.z, 1)) took.on = true; if (!B.inside(h.x, h.z, 2.2) && (took.on || !near(took, h, 3))) paper.leave(); };
  async function sheet() {
    if (paper || sheet.on) return;
    sheet.on = true;
    if (her.at === 'door') goesOut();   /* on her way in, and he wants it now */
    waits(fani); await tell(fani, mem.papers?.[JUNE_1A.id] ? SHEET.back : SHEET.give);
    game.scene('sheet', async s => {
      while (her.at === 'sill') await s.wait(.05);
      if (her.at === 'booth') sill(false);   /* she comes out, and stands beside him when it is written */
      hidePanel(); B.may(null); B.light(null); B.lamp(null); B.hint(null);
      const written = () => { if (mem.sheet) return; mem.sheet = true; lessons.owe('sheet'); game.award('june-1a'); };
      const page = paper = createExam(game, JUNE_1A, PAPER, { floor: B, written }); took = { x: h.x, z: h.z, on: false };
      let done; try { done = await page.write(s); } finally {
        page.remove();   /* A cut may finish unwinding after the next visit has already started. */
        if (paper === page) { paper = null; sheet.on = false; game.frame(null); frameOn = null; }
      }
      if (!done && !mem.sheet) { B.lamp('open'); if (fani && near(fani, h, 9)) tell(fani, SHEET.kept); return; }   /* he has put it away, and may have it again whenever he likes */
      B.lamp('open');
      /* She comes to him, and the picture is his again: from her window nobody would see who speaks. Then she goes, and grandma comes. */
      while (her.at === 'sill') await s.wait(.05);
      if (fani) halt(fani); if (fani && !near(fani, h, 5)) await Promise.race([fani.walk(h.x + (h.x < fani.x ? 1.9 : -1.9), h.z - .5, { run: true }), s.wait(3.5)]);
      await s.wait(.9);
      tell(fani, SHEET.thanks).then(() => { game.rescue('arrow'); if (fani) send(fani, VILLAGE, corners(fani, VILLAGE), { run: false, gone: true, then: leaves }); return comes(); }).then(() => lessons.read('sheet')).then(() => tell(granny, !mem.lamp ? SHEET.light : goesOn ? OVER.sheet : unlearnt(mem) ? SHEET.left : SHEET.end));   /* down the road, as far as one sees her */
    }, { free: true });
  }

  /* ================ Who stands where ================ */
  let area = null, post = null, place0 = null, frameOn = null, shown = null, shows = null, gazes = null;   /* shows: a picture of SHOTS or VIEWS, for as long as somebody speaks of it. gazes: where he stood when he looked up at something */
  function show(element, id = '') { if (shown === (id || element)) return; shown = id || element; game.panel(element); }
  function hidePanel() { if (shown) { shown = null; game.panel(null); } view = area === 'turnstile' ? view : null; }
  /** The bar of the pier is still between him and the lighthouse, and nobody taught him how it opens. */
  const shut = () => !lesson(mem) && !mem.lamp && hands() < 3 && h.x > P.bar.x - .2;
  /** Beside which machine is he? A little further out than in, so that nobody stands on the line. */
  function place() {
    const { x, z } = h, r = id => area === id ? 1.5 : 0;
    if (x < 1 + r('turnstile') && x > -14 - r('turnstile') && Math.abs(z) < 10 + r('turnstile')) return 'turnstile';
    if (x < -46 + r('light')) return 'light';
    if (z < -29 + r('tolls') && x < 16) return 'tolls';
    return null;
  }
  /** Where grandma waits: where the next thing is, or where the player has run ahead to. bar: beside the bar of the tolls, where she plays whoever comes by. edge: beside
      him, before the bridge that has come down, until he goes back. */
  const POSTS = { ...P.granny, get turnstile() { return innerWidth < innerHeight ? P.granny.turnstileTall : P.granny.turnstile; }, bar: P.tollWait, edge: P.tollSide };
  function stand() {
    if (mem.hill === 'new') return 'hill';
    if (takes) return 'turnstile';
    if (lesson(mem)) return !mem.met ? 'square' : mem.pier ? 'turnstile' : 'pier';
    if (mem.bridge && !mem.sheet) return post === 'edge' && h.z < LINE + .5 ? post : 'tolls';
    if (shut()) return 'pier';   /* without a coin nobody gets past the bar, and she has his bag */
    return !mem.lamp ? 'light' : mem.sheet || !mem.wish ? 'tolls' : 'bar';
  }
  /* Over the bridge they go together, once the road goes on there: she walks beside him as soon as there is nothing left to do here, or when he goes without it. In the plain she is beside him all the way. */
  const walks = createWalks(game, { world, talks: () => talking && speaker === 'granny' ? granny : null }), goesAlong = () => goesOn && !!mem.bridge && !paper && !takes && (!!mem.sheet && !!mem.lamp || h.z < LINE - 3);
  const hers = createCompany('k25/coast', { game, scene, who: granny, walks, decks: [{ to: 'k25/plain', x: 6, z: -50, w: 3.5, d: 7.3 }] });
  function move(now = false) {
    if (hers.calls) return;
    if (goesAlong() && !acting && !stays) { if (!walks.with(granny)) { post = 'along'; place0 = null; treks.delete(granny); settles({}); if (now) granny.place(h.x - 1.6, h.z + .6, h.yaw, h.y); walks.beside(granny); } return; }
    if (post === 'along') { walks.halt(granny); post = null; }
    const to = stand(), p = POSTS[to];
    if (to === post && p === place0 || acting || (talking || bye || stays) && !now) return;   /* a phone that is turned has another place for her */
    post = to; place0 = p; halt(granny);
    if (now) { settles(p); return void granny.place(p.x, p.z, p.yaw, p.y); }
    if (to === 'square' && granny.x > 66) return void descend(p);
    settles(p); send(granny, p, corners(granny, p));
  }
  const settles = p => { granny.seat(p.seat ?? null); granny.pose(p.seat ? 'knit' : 'idle'); room.basket(!!p.seat); };
  /* Off her bench there is one way, between her knees and the edge, and whoever talks to her may stand right in it: ROOM, where he is out of it. OFF: how far
     ahead of her seat she stands clear of the stones. */
  const inHerWay = () => h.y > granny.y - .4 && h.x < 80.5 && h.z > 2.3 && h.z < 4.45, ROOM = [{ x: 81.4, z: 1.7 }, { x: 79.85, z: 5.3 }], OFF = .62;
  /** Down the path and the steps, at her own pace. If he is far ahead of her she is there when he comes (trek). She keeps her seat as long as he is in her way:
      he takes a few steps aside for her, unless he goes by himself. */
  let trip = 0;   /* which of her walks down is the one that counts: whoever has been set down below does not go on with the one before */
  const descend = p => game.scene('descends', async s => {
    const mine = ++trip, goes = () => post === 'square' && mine === trip;
    for (let still = 0; goes() && inHerWay();) {
      const x = h.x, z = h.z; await s.wait(.1); still = near(h, { x, z }, .02) && !talking ? still + .1 : 0;
      if (still > .35) { const to = ROOM[h.z > 3.9 ? 1 : 0]; await s.walk(h, to.x, to.z); h.face(granny.x, granny.z); }
    }
    if (!goes() || granny.x < 66) return;
    const { x, y, z, yaw } = granny, on = { x, y, z, yaw, hop: 0 }; granny.aboard(on);
    await s.wait(.34, k => { on.hop = k; on.x = x + Math.sin(yaw) * OFF * k; on.z = z + Math.cos(yaw) * OFF * k; on.y = y + .3 * k * (1 - k); if (k > .7) settles(p); });
    granny.aboard(null); if (goes()) send(granny, p, slopeWalk, { run: false });
  }, { free: true });

  /* ---------- Whoever goes somewhere else goes there ---------- */
  /* On their own feet, from corner to corner. Whoever is spoken to on the way stands still, answers and goes on. Nobody is gone in the middle of the picture: only who is out
     of it for a while and LOST metres from him is set down where he was going, and only where that is out of the picture too, or so far from the lens that nobody is told
     apart there (TINY). Whoever has been left behind makes haste as long as nobody sees it, and whoever comes up behind him while he walks stays back: nobody's back is
     between him and the lens.
     Everybody gets there, whatever keeps him from it, because somebody may be waiting for it: a goal, a door, a talk. Who finds no way to the next corner twice, or is not there
     after the time it takes and SPARE seconds more, goes straight to it through whatever is solid (late). And who is not there even so is put there. Where nobody can stand, in the
     water or on somebody else's feet, he is as near as one gets. Only the player is never gone through, and as long as he stands before her (FACE) no time runs: there he can talk to her.
     treks: who → { way: the corners still to come, p: the last of them, out: seconds out of the picture, asked: seconds until she goes on, after he has spoken to her,
                    left: seconds until the next corner has to be reached, misses: how often there was no way to it, through: so she goes straight, there: she has arrived, and only waits to be gone } */
  const treks = new Map(), LOST = 14, TINY = 52, LOOK = .15, SPARE = 4, FACE = 1.3;
  /** p: where to, with yaw. way: the corners before it. gone: he does not stay there, but is taken away as soon as nobody sees it. then: what happens when he is there, or gone.
      close: metres before it where it counts as well, when the player stands on it or before it */
  function send(who, p, way = [], { run = Math.hypot(who.x - p.x, who.z - p.z) > 9, gone = false, close = 0, then } = {}) { const t = { way: [...way, p], p, run, gone, close, then, out: 0, on: false, rest: 0, look: 0, asked: 0, left: 0, misses: 0, through: false, there: false, legs: 0 }; treks.set(who, t); times(who, t); leg(who, t); }
  const times = (who, t) => { const c = t.way[0]; t.left = SPARE + 1.6 * Math.hypot(c.x - who.x, c.z - who.z) / who.model.gait.speed[t.run ? 'run' : 'walk']; };
  /** Spoken to on her way: she stands still, turned to him, until she has answered, and then she goes on. */
  const waits = who => { const t = treks.get(who); if (!t) return; t.asked = 1; who.walk(who.x, who.z, { yaw: Math.atan2(h.x - who.x, h.z - who.z) }); };
  const halt = who => { treks.delete(who); who.haste = 1; }, over = (who, t) => { halt(who); t.then?.(); };
  function leg(who, t) {
    const c = t.way[0], n = ++t.legs; t.on = true;
    who.walk(c.x, c.z, { run: t.run, through: t.through, ...t.way.length < 2 && { yaw: c.yaw } }).then(ok => {
      if (treks.get(who) !== t || n !== t.legs) return;
      if (ok) return corner(who, t);
      t.on = false; t.rest = 1; if (t.asked <= 0 && ++t.misses > 1) late(who, t);
    });
  }
  /** Can somebody stand there: dry floor, and nothing solid on it? */
  const holds = (who, { x, y, z }) => { const r = who.r * .8, tall = who.tall * .9, floor = y ?? footing(world, x, z, r, who.y, tall); return floor > .2 && fits(world, x, z, r, floor, tall); };
  function late(who, t) {
    const c = t.way[0];
    if (!holds(who, c)) return corner(who, t);
    if (t.through) { who.place(c.x, c.z, c.yaw, c.y); return corner(who, t); }
    t.through = true; times(who, t); leg(who, t);
  }
  /** She is at the next corner: on to the one after it. */
  function corner(who, t) {
    if (t.way.length > 1) { t.way.shift(); t.misses = 0; t.through = false; times(who, t); leg(who, t); } else if (t.gone) t.there = true; else over(who, t);
  }
  /** Between him and the lens? Then one sees her and not him. */
  function hides(who) { const e = game.view.camera.position, x = h.x - e.x, z = h.z - e.z, far = Math.hypot(x, z) || 1, sx = who.x - e.x, sz = who.z - e.z, k = (sx * x + sz * z) / far; return k > -.6 && k < far && Math.abs(sx * z - sz * x) / far < .9; }
  function trek(dt, moving) {
    for (const [who, t] of treks) {
      if (t.there) { /* she stands where she was going */ }
      else if (t.asked > 0) t.asked = WHO[speaker] === who && near(who, h, 5) ? 1 : t.asked - dt;
      else if (near(who, h, FACE)) { if (t.close && t.way.length < 2 && near(who, t.p, t.close) && (t.met = (t.met ?? 0) + dt) > .5) { over(who, t); continue; } }   /* before him */
      else if ((t.left -= dt * who.haste) < 0) { late(who, t); if (treks.get(who) !== t) continue; }
      if (!t.on && !t.there && t.asked <= 0 && (t.rest -= dt) <= 0) leg(who, t);   /* something was in the way, or she was asked something: on again */
      if ((t.look -= dt) > 0) continue;
      t.look = LOOK; t.out = seenAt(who) ? 0 : t.out + LOOK;
      const lost = t.out > .4 && !near(who, h, LOST), e = game.view.camera.position;
      who.haste = lost ? 2 : moving && hides(who) ? .45 : 1;
      if (!lost || !t.gone && Math.hypot(t.p.x - e.x, t.p.z - e.z) < TINY && seenAt(t.p)) continue;
      if (!t.gone) who.place(t.p.x, t.p.z, t.p.yaw, t.p.y);
      over(who, t);
    }
  }
  /** Does one see somebody who stands there? In the picture or right beside it, and no house in between. */
  function seenAt({ x, y = 1, z }) {
    const c = game.view.camera, m = c.matrixWorldInverse.elements, q = c.projectionMatrix.elements, e = c.matrixWorld.elements, at = i => m[i] * x + m[i + 4] * (y + .8) + m[i + 8] * z + m[i + 12], deep = -at(2);
    if (deep < -1 || (Math.abs(at(0)) - 1.1) * q[0] > deep || (Math.abs(at(1)) - 1.3) * q[5] > deep) return false;
    return [[0, 1.3], [.45, .7], [-.45, .7]].some(([side, up]) => clearWay(world, e[12], e[13], e[14], x + e[0] * side, y + up, z + e[2] * side));
  }
  /** The corners between the stations: along the pier, on its north side because he walks in the middle, and through its blue gate, along the quay to the tolls, and from the square up the road to the bridge. */
  const PIERWAY = [{ x: -9.2, z: 1.97 }, { x: -14.8, z: .5 }, { x: -18.5, z: -1.3 }, { x: -46.5, z: -1.3 }], QUAYSIDE = [{ x: -5, z: -9 }, { x: 0, z: -27 }], ROADSIDE = [{ x: 14.5, z: -12.5 }, { x: 8.8, z: -24 }, { x: 6.5, z: -34 }];
  function corners(a, c) {
    const west = p => p.x < -12, north = p => p.z < -29, road = (north(a) ? c : a).x > 8 ? ROADSIDE : QUAYSIDE, way = [];
    if (west(a) && !west(c)) way.push(...PIERWAY.filter(p => p.x > a.x).reverse());
    if (!north(a) && north(c)) way.push(...road.filter(p => p.z < (west(a) ? 0 : a.z) && p.z > c.z)); else if (north(a) && !north(c)) way.push(...road.filter(p => p.z > a.z && (west(c) || p.z < c.z)).reverse());
    if (west(c) && !west(a)) way.push(...PIERWAY.filter(p => p.x < a.x));
    return way;
  }

  /** What the little gate is, once, before he does anything there. */
  function pier() {
    if (mem.pier || pier.on) return;
    pier.on = true; tell(granny, PIER, { still: () => !mem.pier }).then(() => { pier.on = false; mem.pier = true; keep(); });
  }
  /** Whoever speaks to her hears what is to be done now, once more and in other words. */
  function talkGranny() {
    waits(granny);
    const read = ['words', 'automaton'].find(b => hasBook(game, b) && !mem.shown?.[b]), W = task();
    if (mem.hill === 'new') return void hillTalk();
    if (lesson(mem) && !mem.met && granny.x > 30) return void tell(granny, HILL.come);
    /* Whoever ran past her on the hill hears first what the tower is, and asks her then how they get there. */
    if (lesson(mem) && !mem.met && !mem.heard) return void tell(granny, HILL.tower, { between: i => { shows = i ? null : 'bay'; } }).then(() => { shows = null; mem.heard = true; keep(); });
    if (lesson(mem) && !mem.met) return void tell(granny, SQUARE, { between: i => { shows = i === 0 ? 'raised' : i > 1 ? 'dim' : null; } }).then(() => { shows = null; mem.met = true; keep(); move(); });
    if (bye) return onward();
    if (lesson(mem) && !mem.pier) return near(granny, P.granny.pier, 1.5) ? pier() : void tell(granny, SQUARE.at(-1));   /* she is on her way there */
    if (learns() && past()) return void tell(granny, IDLE.back, { still: past });
    if (learns() && swept() && railsSeen(mem) > 3 && !mem.letters && !lessons.pending) return letters();
    if (learns() && W === 'end') return language();
    if (read && !acting) tell(granny, IDLE.book).then(() => { mem.shown = { ...mem.shown, [read]: true }; keep(); });
    if (!lesson(mem) && mem.called && !mem.lamp && !L.told && area === 'light') return tellLight();
    tell(granny, said());
  }
  /** What is to be done now, in other words than the goal has. */
  function said() {
    const W = task(), s = ready() && area === 'tolls' ? asked(B) : null;
    if (learns()) {
      if (!swept()) return IDLE.gate;
      if (railsSeen(mem) < 4) return IDLE.try[`${lamp} ${untried(mem, lamp)}`];
      const r = T.reading; if (r?.i && r.letter) return IDLE.next(r.letter);
      return W === 'empty' ? IDLE.empty : W === 'own' && !guided ? IDLE.own : IDLE.word;
    }
    if (finished()) return goesOn && !atEnd() ? OVER.back : unlearnt(mem) ? IDLE.left : atEnd() ? SOFAR.granny : IDLE.end;
    if (mem.bridge && !mem.sheet) return IDLE.sheet;
    if (s) return s.arrow ? ARROWS[s.arrow.join(' ')].asks : s.start ? TOLL.start.asks : s.finals ? TOLL.finals.asks : IDLE.tolls[raised ? 'go' : mem.tried?.alarm && !mem.tried.pass ? 'pay' : 'free'];
    if (shut()) return lamp === 'open' ? IDLE.try['open a'] : IDLE.gate;
    if (mem.lamp) return mem.wish ? TOLL.floor : IDLE.toTolls;
    return !mem.called ? IDLE.toLight : !L.missing.length ? IDLE.pull : helped++ ? IDLE.light : IDLE.ask;
  }

  /* ================ The telescope ================ */
  /* It stands on the hill, and from there one looks through it (land/eyepiece.js). What one looks at goes from so many metres under its point of room.js to so many over it.
     Round the picture is the dark of the tube, in three steps. side: on a phone on its side its round end is as it was built, for words that stood above it. */
  const SIGHTS = { light: [-20.8, 5.2], bridge: [-7.8, 6.6], tower: [-84, 50] };
  const glass = createEyepiece(game, { scope: there => room.scope(there), side: { y: .64, r: .33, from: .43, to: .89 }, rim(g, w, h, y, open) { for (const [out, alpha] of [[0, .35], [.035, .55], [.07, 1]]) { g.globalAlpha = alpha; g.fillStyle = '#0d070c'; g.beginPath(); g.rect(0, 0, w, h); g.arc(w / 2, h * y, open * (1 + out), 0, Math.PI * 2, true); g.fill('evenodd'); } } });
  const telescope = () => game.scene('telescope', s => glass.look(s, { x: P.telescope.x - 1.4, y: P.telescope.y + 1.42, z: P.telescope.z },
    TELESCOPE.map(t => ({ at: P[t.at], span: SIGHTS[t.at], text: () => t[t.at === 'light' ? L.lit === 'high' ? 'lamp' : L.lit === 'off' ? 'off' : 'text' : t.at === 'bridge' && mem.bridge ? 'bridge' : 'text'] })), P.telescope), { always: true });
  /* ================ The hill ================ */
  let lens = null, lying = false, chalk = null;   /* chalk: lays the strokes on his eyelids, right before a picture is drawn, when it is known how the camera stands in it */
  const eye = scene.onBeforeRender;
  /* One sees the whole village at once from the hill, and half of it from anywhere. What is far has no black outlines then: they would be a third of
     the triangles, for lines thinner than a dot. A shape goes by its nearest side, a figure by its feet. */
  const FAR = 34, ball = new Sphere();
  let inks = [], count = 0;
  scene.onBeforeRender = function (r, s, camera, ...more) {
    lens = camera; chalk?.(); eye?.call(this, r, s, camera, ...more);
    if (count++ % 30 === 0 || !inks.some(o => o.isSkinnedMesh)) { inks = []; scene.traverse(o => { if (o.isMesh && o.material.isShaderMaterial && o.material.fragmentShader.includes('away < ')) inks.push(o); }); }
    const c = camera.position, z = camera.zoom * detail.reach;   /* z: through the telescope a thing is that many times nearer */
    for (const o of inks) {
      if (o.isSkinnedMesh) { let top = o; while (top.parent) top = top.parent; if (top !== scene) continue;   /* he has gone over into the next place, and this one is still drawn beside it */
        const m = o.matrixWorld.elements; const d = Math.hypot(m[12] - c.x, m[14] - c.z); o.visible = d < (FAR + 4) * z; for (const b of o.parent.children) if (b !== o && b.isSkinnedMesh) b.visible = d < 76 * z; continue; }
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); o.visible = ball.distanceToPoint(c) < FAR * z;
    }
  };
  /** He opens his eyes in the grass. The chalk that is still on his eyelids becomes what it was drawn after (waking.js), lies over it when they open, and fades. The first
      key, or a finger on the glass, gets him up, and then the camera is his. */
  const rise = () => game.scene('rise', async s => {
    let up = false;
    const soft = k => k * k * (3 - 2 * k), wants = e => { if (!e.repeat && !['Escape', 'KeyM'].includes(e.code)) up = true; }, board = eyes.marks, edge = board.length ? room.country.ridge(LYING.from, { yaw: Math.atan2(LYING.at.x - LYING.from.x, LYING.at.z - LYING.from.z), side: 80 }) : null;
    let way = 0;
    chalk = () => { if (edge) eyes.marks = country(board, game.view, { up: edge, point: room.country.point }, way); eyes.draw(); };
    lying = true; h.freeze('calm'); eyes.open = 0; eyes.draw();
    try {
      s.look(LYING, { secs: 0 });
      await s.wait(.3);
      if (edge) { await s.wait(2.2, k => { way = k; }); await s.wait(.4); } else eyes.ink = 0;
      addEventListener('keydown', wants); addEventListener('pointerdown', wants);
      await s.wait(2.2, k => { eyes.open = k < .35 ? .34 * soft(k / .35) : k < .5 ? .34 - .2 * soft((k - .35) / .15) : .14 + .86 * soft((k - .5) / .5); eyes.dim = .5 * (1 - k); });
      for (let t = 0; t < 2 && !up; t += .05) { eyes.ink = Math.min(eyes.ink, 1 - soft(t / 2)); await s.wait(.05); }
      if (!up) { chalk = null; wideOpen(); game.region?.(); while (!up) await s.wait(.05); }
      const left = eyes.ink;   /* whoever gets up at once takes the last of the chalk with him */
      s.look(null, { secs: .55 }); game.sound('step-grass', h);
      await s.wait(.35, k => { eyes.ink = left * (1 - k); });
    } finally { removeEventListener('keydown', wants); removeEventListener('pointerdown', wants); chalk = null; wideOpen(); lying = false; h.freeze(false); mem.seen = true; keep(); }
  }, { free: true });
  /** Whoever played here before there was a hill opens his eyes on it too, once. Then his goal leads him back to where he was. */
  const first = how => !!how?.asleep && !!mem.seen && !mem.hill;
  function hillTalk() {
    const hello = save.course('campus').places.yard?.sent ? HILL.told : HILL.new;
    tell(granny, [...hello, ...HILL.tower, HILL.go], { between: i => { shows = i === hello.length ? 'tower' : null; } }).then(() => { shows = null; if (mem.hill === 'new') { mem.hill = 'told'; mem.heard = true; keep(); move(); } });
  }

  /* ================ The water ================ */
  /* Nobody gets over it, and nobody stays in it. Unseen walls stop him at the edge of the quay, the pier and the canal: the first time he says himself why he does not simply fly.
     Should he ever fall in, he is on the last dry stone again after a second and a half, and drips. */
  const wet = createWet(scene, { sound: at => game.sound('drip', { x: at.x, z: at.z, gain: .5 }) }), DEEP = -.6, SOAKED = .9;   /* DEEP: lower than one wades at the beach */
  let leans = 0, soaked = 0, dry = [];   /* leans: seconds at the edge. dry: the last places where he stood on dry ground, half a metre from each other: the first of them is not at the edge */
  function water(dt, who) {
    wet.update(dt, who);
    if (soaked) {
      if (soaked < 0 || (soaked += dt) < SOAKED) return;
      soaked = -1; const to = dry[0] ?? room.spawn, v = visit;
      return void h.fly(to, .6, { arc: 1.2 }).then(() => { if (v !== visit) return; soaked = 0; h.place(to.x, to.z, to.yaw, to.y); h.freeze(false); wet.start(); tell(null, LOOKS.wet); });
    }
    if (h.y < DEEP) { soaked = 1e-6; h.freeze('calm'); return game.sound('splash', { x: h.x, z: h.z }); }
    if (h.grounded && h.y > .2 && !(dry.length && near(dry.at(-1), h, .5))) { dry.push({ x: h.x, y: h.y, z: h.z, yaw: h.yaw }); if (dry.length > 4) dry.shift(); }
    if (mem.wings || paper) return;
    /* something that is not seen, taller than he can jump, and behind it the ground ends */
    const edge = !who.moving && game.motor.body.touching.some(({ solid, nx, nz }) => solid.cam === false && solid.y1 > h.y + 1.5 && floorAt(world, h.x - nx * 1.2, h.z - nz * 1.2, .1, h.y) < h.y - .6);
    leans = edge ? leans + dt : 0;
    if (leans > .3 && !talking) { mem.wings = true; keep(); tell(null, LOOKS.wings); }
  }
  /* The small boats (room.js, shore.js): [x, z, how long along x, along z, reach]. Three on the sand, and two in the water below the quay, where one speaks of them from its edge */
  const ROWBOATS = [[5.5, 36.2, 4, 3, 1.6], [14.5, 37.6, 4, 2.6, 1.6], [22, 35.4, 4, 3, 1.6], [-13.7, 10.9, 1.6, 4, 2.6], [-13.9, 21.2, 1.8, 4, 2.8]];

  /* ================ The wooden gate behind the bridge ================ */
  /* The plain begins there, and it stands open (goesOn). Were the plain not in the game it would be shut, and say so by itself to whoever comes up to it, and again whenever he tries it. */
  const GATE = { x: 6, z: -65.7 }, stopsThere = () => mem.sheet ? 'after' : 'before';
  let shutAt = null;   /* what he has thought there since he came here */
  const shutGate = () => { shutAt = stopsThere(); return tell(null, LOOKS.road[shutAt]); };

  /* ================ What can be used ================ */
  /* The E that closed the last line is often pressed once too often. So nobody who has just spoken answers for a moment, and nothing that is only looked at. */
  const PAUSE = 1, rested = spot => { const { when } = spot; spot.when = () => game.time - spoken > PAUSE && (!when || when()); return spot; };
  let spoken = -9;   /* when the last line was still on the screen */
  const on = ({ x, z }) => ({ x, z });   /* a point is where the hands go. The spot is on whatever floor is there */
  const say = (id, who, text, verb = 'Κοίτα', title, more = {}) => ({ id, ...on(P[id] ?? more), w: .5, d: .5, reach: 1.5, verb, title, when: () => !paper, do: () => tell(who, text), ...more });
  /** He looks up at it while he says what he thinks of it, and so does the picture, until he walks on. */
  const gaze = (id, title) => ({ id, ...on(P[id]), w: .5, d: .5, reach: 1.5, verb: 'Κοίτα', title, when: () => !paper, do: () => { shows = id; gazes = { x: h.x, z: h.z }; tell(null, LOOKS[id]).then(() => { if (shows === id) shows = null; }); } });
  await rest();
  const bounds = T.plan.box;   /* the pier drawing faces west */
  const talks = [
    granny.spot({ id: 'granny', when: () => hers.here && !paper && !acting && !floorNow()?.held, do: talkGranny }),
    stathis.spot({ id: 'stathis', reach: 2.4, do: () => tell(stathis, STATHIS[mem.stathis ? 1 : 0]).then(() => { mem.stathis = true; keep(); }) }),
    ...fani ? [Object.defineProperty(fani.spot({ id: 'fani', when: () => ashore() && !paper && !acting && !wishing && !B.held, do: talkFani }), 'reach', { get: () => ['door', 'sill', 'booth'].includes(her.at) ? 2.5 : 1.6 })] : [],   /* 2.5: over the board of her window */
    ...argyris ? [argyris.spot({ id: 'argyris', when: () => !!argyris && !shining && !L.held, do: () => { talkArgyris(); } })] : [],
    ...room.spots,   /* three people of the village, who stand there from now on (life.js) */
    { id: 'telescope', ...on(P.telescope), w: .4, d: .4, reach: 1.4, verb: 'Κοίτα', title: 'Κιάλι', do: telescope },
    { id: 'note', ...on(P.tollNote), w: .8, d: .3, reach: 1.7, verb: 'Διάβασε', title: 'Χαρτί της Φανής', when: () => !isBack(mem), do: () => tell({ who: NOTE.who, voice: 'paper' }, NOTE.text).then(() => { mem.noted = true; keep(); }) },
    gaze('clock', 'Ρολόι'),
    /* every lamp of the streets, but the one under which the neighbour hangs up her washing: there E is hers */
    ...P.lamps.filter(at => !room.spots.some(o => near(o.who, at, 1))).map((at, i) => !i ? gaze('lamp', 'Φανάρι') : say(`lamp-${i + 1}`, null, LOOKS.lamp, 'Κοίτα', 'Φανάρι', { ...on(at) })),
    ...ROWBOATS.map(([x, z, w, d, reach], i) => say(`boat-${i + 1}`, null, LOOKS.boat, 'Κοίτα', 'Βάρκα', { x, z, w, d, reach })),
    { id: 'drawing', ...on(T.plan.world(bounds.x, bounds.y)), w: bounds.h, d: bounds.w, verb: 'Κοίτα', title: 'Σχέδιο για το πορτάκι',
      when: () => practice() && !walkOn && !paper && !turning && T.over !== 'locked' && T.inside(h.x, h.z) && !near(granny, h, 2) && !(fani && near(fani, h, 2)),
      do() { T.hint({ state: 'locked' }); tell(null, IDLE.drawing); } },
    { id: 'road', ...GATE, w: 4.4, d: .2, reach: 1.4, verb: 'Άνοιξε', title: 'Πόρτα', when: () => !!mem.bridge && !paper && !goesOn, do: shutGate }
  ];
  spots.push(...talks.map(rested),
    { id: 'bar', ...on(P.bar), w: .4, d: 1, reach: 1.1, peck: true, verb: 'Σπρώξε', title: 'Μπάρα', when: () => !turning && !paper, do: push },
    { id: 'slot', ...on(P.slot), about: { x: P.slot.x, z: P.slot.z, r: .5, tall: 1.6 }, w: .3, d: .3, reach: 1, peck: true, verb: 'Ρίξε κέρμα', title: 'Σχισμή', when: () => !turning && !paper, do: coin },
    { id: 'up', ...on(P.up), about: { x: P.up.x, z: P.up.z, r: .8, tall: 2 }, w: .3, d: .3, reach: 1.2, peck: true, verb: 'Τράβα', title: 'Δυνάμωσε', when: () => !L.held && !pulling && !shining && !stays, do: () => pull('a') },
    { id: 'down', ...on(P.down), about: { x: P.down.x, z: P.down.z, r: .8, tall: 2 }, w: .3, d: .3, reach: 1.2, peck: true, verb: 'Τράβα', title: 'Χαμήλωσε', when: () => !L.held && !pulling && !shining && !stays, do: () => pull('b') },
    { id: 'pay', ...on(P.tollTray), about: { ...P.tollBooth, tall: 3.4 }, w: 1.5, d: .4, reach: 1.25, peck: true, verb: 'Πλήρωσε', title: 'Σπιτάκι', when: () => !acting && tries() && h.z > LINE, do: pay },
    { id: 'under', ...on(P.tollBar), w: 3, d: .2, reach: 1.3, verb: 'Πέρνα από κάτω', title: 'Μπάρα', when: () => !raised && !(mem.bridge && rings) && !paper && !B.held && (tries() ? !acting : h.z < LINE), do: duck },
    ...BOOKS.map(([id, p]) => ({ id: `book-${id}`, ...on(p), w: .4, d: .4, reach: 1.4, verb: 'Πάρε', title: 'Βιβλίο', when: () => !hasBook(game, id), do: () => { collectBook(game, id); room.book(id, false); } }))
  );

  /* ================ What to do now ================ */
  const now = {}, state = {}, ui = document.getElementById('ui');
  function look(f) {
    if (!f) return null;
    return Object.assign(state, { reading: f.reading, over: f.over, held: f.held, missing: f.missing, start: f.start, finals: f.finals });
  }
  const mark = { x: 0, y: 0, z: 0 };
  /** The place in the world of what the goal names, a little above it. */
  function point(at) {
    if (!at) return null;
    const set = (p, up) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 1) + up; mark.z = p.z; return mark; };
    if (!Array.isArray(at)) return set(at, 1.2);
    const [what, id, o] = at;
    if (what === 'note') return set(P.tollNote, .7);
    if (what === 'square') { const at = P.granny.square; return set(near(granny, at, 4) ? granny : at, (granny.tall ?? 1.4) + .5); }   /* where she will be: on her way there she may still be behind him */
    if (what === 'fani' && her.at === 'boat') return set(P.fani, 2);
    if (what in WHO) { const who = WHO[what]; return set(who ?? P[what === 'argyris' ? 'argyrisDown' : what], (who?.tall ?? 1.4) + .5); }
    if (what === 'floor') return o ? set(F[id].where(o), o.state ? .9 : .35) : set(centre({ light: LIGHT, tolls: TOLLS, turnstile: TURNSTILE }[id]), 1.6);
    return set(P[what], P[what]?.mark ?? 1.2);
  }
  const centre = m => ({ x: m.states.reduce((n, s) => n + s.x, 0) / m.states.length, y: 1, z: m.states.reduce((n, s) => n + s.y, 0) / m.states.length });
  let want = null;
  const target = { at: () => above(point(want)), want: null, why: null }, card = steady(), atEnd = () => roadEnds('k25/coast', save.course('k25'));
  let unseen = false;   /* the goal is not on the screen: then it need not stand there for a while either */
  let then = {};   /* the floor, the bar and the disc that has been named, as they were when the tolls or the lighthouse began to do what he has laid: until they are done nobody knows what comes next */
  /** The arrow is drawn over everything. Where it would lie on the words that hang beside the lamps of the little gate, it names the same place from above them. */
  const WORDS = { x: -8.4, z: -2.7, half: 1.7, top: 3.75 };
  function above(p) {
    if (!p || !mem.hung) return p;
    const c = game.view.camera.position, dx = p.x - c.x, dz = p.z - c.z, far = Math.hypot(dx, dz), sx = WORDS.x - c.x, sz = WORDS.z - c.z, t = (sx * dx + sz * dz) / far / far;
    if (t > 0 && t < 1 && Math.abs(sx * dz - sz * dx) / far < WORDS.half) p.y = Math.max(p.y, c.y + (WORDS.top - c.y) / t);
    return p;
  }

  /* ================ The place ================ */
  let glint = 0, restarted = null, calm = 0, turned = 0, shape = 0;   /* shape: of the screen, when the picture was last chosen */
  const W = -Math.PI / 2, STATIONS = { turnstile: { x: 1.5, y: 1, z: 0, yaw: W, look: W }, light: { x: -47, y: 1, z: 0, yaw: W, look: W }, tolls: { x: 7, y: 1, z: -29.6, yaw: Math.PI, look: Math.PI } };
  function enter(to) {
    if (to === area) return;
    if (area === 'turnstile') { if (walkOn) leaveWalk(); else T.hint(null); }
    if (area && area !== 'turnstile') F[area]?.drop();   /* an arrow does not leave its machine */
    if (area === 'tolls') hush(false);
    area = to; help = null; hidePanel(); if (frameOn) { frameOn = null; game.frame(null); }
    if (to) { if (mem.at?.text !== to) { keepText(mem, 'at', to); keep(); } panelBuild(); }
  }

  return {
    scene, world, spots, lightAt: (x, z) => room.lightAt(x, z) - (wet.much && near(h, { x, z }, .1) ? wet.much : 0), mood: 'silence',   /* wet, he is darker */
    sounds: new URL('./sounds.js', import.meta.url),
    leave: { to: 'k25' }, passages: room.passages.map(p => ({ ...p, when: () => !!(mem.told || mem.bridge), open: () => !!mem.bridge && !lessons.has('lower') })),   /* open: only over a bridge that is down the plain itself is drawn from here (docs/engine.md, «Περάσματα») */   /* nobody gets there before the tolls work, and to build it takes a weak computer a quarter of a minute: it begins while he lays their arrows */
    spawn(from, how) {
      if (restarted) { const p = STATIONS[restarted]; restarted = null; return p ?? room.spawn; }
      return first(how) ? room.spawn : lessons.place() ?? STATIONS[mem.at?.text] ?? (mem.sheet ? STATIONS.tolls : room.spawn);
    },
    start(from, how) {
      const wakes = first(how); stay++; lessons.clear();
      if (!how?.seamless || !hers.here) { walks.clear(); granny.aboard(null); }
      if (!mem.hill) mem.hill = mem.seen ? wakes ? 'told' : undefined : 'new';
      if (mem.tried?.alarm && mem.tried.pass && !mem.bridge) opened();
      visit++; spoken = -9; line.length = 0; treks.clear(); granny.haste = 1; if (fani) fani.haste = 1; room.door(false, { now: true }); talking = turning = pulling = acting = asking = walkOn = shining = stays = filming = lowering = hushed = guided = putting = wishing = false; linger = waited = 0; sweep.on = pier.on = letters.on = language.on = sheet.on = tellLight.on = L.told = false; helped = 0; astrayNow = presses = false; paper = took = gazes = null; lowered = takes = false; card.clear();
      lamp = 'locked'; help = area = post = frameOn = shown = saying = begun = speaker = shutAt = null; counts.clear(); leans = soaked = 0; dry = []; then = {};
      room.turnstile({ open: false, now: true }); room.print('');
      dress(); dressLight(); dressTolls(); dressFani(); hums(.01); shows = bye = null;
      for (const [layer, on] of [['turnstile', walked() > 5], ['lamp', mem.lamp], ['bridge', mem.bridge]]) game.audio.layer(layer, on ? 1 : 0, .05); breath.start();
      game.audio.bed('beam', mem.lamp ? 1 : 0, .05);
      if (mem.lamp && argyris) { argyris.remove(); argyris = null; }
      if (mem.sheet) leaves();
      if (mem.lamp) game.rescue('argyris'); if (mem.sheet) game.rescue('arrow');   /* whoever left before they had finished talking. Nothing happens the second time */
      enter(place());
      const came = how?.seamless && hers.over(from); if (!hers.here && !hers.calls) hers.take();
      if (came && (hers.calls || walks.with(granny))) { post = 'along'; place0 = null; settles({}); } else move(true);
      lessons.resume();
      if ((wakes || mem.hill === 'new' && !mem.seen) && h.x > 70) rise(); else if (eyes.open < 1) setTimeout(() => openEyes(1.6), 280);
    },
    stop() { visit++; wet.stop(); if (soaked) h.freeze(false); if (walkOn) leaveWalk(); for (const f of floors) f.drop?.(); game.panel(null); game.frame(null); ui.removeAttribute('data-crowd'); game.audio.layer('calm', null); ring(false); },
    /** Only the machine that is not finished yet, and he stands beside it. What lives stays alive. */
    begun: () => (mem.lamp ? !mem.bridge && (B.missing.length < TOLLS.miss.length || B.start || B.finals.length) : !L.missing.length) ? { name: 'Ξεκίνα αυτή τη μηχανή από την αρχή', sub: 'φεύγουν μόνο τα βέλη που έβαλες' } : null,
    restart() {
      const open = { light: !mem.lamp && mem.light && 'light', tolls: mem.lamp && !mem.bridge && mem.toll && 'tolls' }, which = open[mem.at?.text] || open.tolls || open.light;
      if (which) { F[which].clear(); keepText(mem, KEPT[which], F[which].text()); if (which === 'light') lessons.forget('road'); if (which === 'tolls') { lessons.forget(tollLessons); delete mem.tried; keepText(mem, 'paid', ''); } keep(); }
      restarted = which || (mem.at?.text ?? null);
    },
    preview: room.preview,
    alive(dt, time, who) { room.update(dt, time, who); hers.alive(dt, who); },   /* she goes on while he reads, or has just crossed the bridge */
    /** As the story has left it, at once, without a sound and without a word: for whoever sees the village from the plain and has not been in it today (game/next.js, «beside»). The bridge he walks on is this one. */
    dress() { if (!hers.here) hers.away(); dress(); dressLight(); dressTolls(); dressFani(); if (mem.lamp && argyris) { argyris.remove(); argyris = null; } if (mem.sheet) leaves(); for (const f of floors) { f.hurry(); for (const dt of [0, 2, 2]) f.update(dt, dt, { x: 6, y: 1, z: -51.6 }); } },   /* the drawings on the ground too, as if he had just gone over the bridge: they lay there only once he was in the village, all at once */
    update(dt, time, who) {
      if (game.ui?.saying) spoken = game.time; breath.tick(dt, hushed || eyes.open < 1);
      room.update(dt, time, who); glass.fit();   /* the window has changed */
      lessons.update();
      const was = T.over;
      for (const f of floors) f.update(dt, time, who);
      follow(dt);
      enter(place()); gates();
      const f = area === 'turnstile' ? T : floorNow(), gap = near(granny, h, f === T ? 12.5 : 8);   /* there she stands beside the drawing, and the other circle is far from her */
      if (paper) walksOff();
      if (!paper && f?.held && !f.inside(who.x, who.z, 3)) f.drop();   /* an arrow does not leave its machine */
      if (mem.met && !mem.pier && post === 'pier') {
        if (hands() > 2) { mem.pier = true; keep(); }   /* he has been through before she knew him */
        else if (gap && near(granny, P.granny.pier, 1.2) && !talking && h.x < 0) lamp === 'open' ? sweep('locked b') : pier();
      }
      if (bye && !talking && !near(bye, h, 1.2)) onward();
      water(dt, who);
      if (mem.bridge && !goesOn && !talking && !paper && h.z < GATE.z + 2.2 && shutAt !== stopsThere()) shutGate();
      if (!lesson(mem) && !talking && !bye && !sweep.on) {
        const at = area === 'turnstile' && unlearnt(mem) && !paper && !acting && !stays;
        if (!takes && at && !past() && (swept() ? T.inside(h.x, h.z) : finished())) take();
        else if (takes && !at) { takes = false; if (walkOn) leaveWalk(); T.lamp(lamp); move(); }
      }
      if (f === T && practice()) {
        if (walkOn && !T.inside(h.x, h.z)) leaveWalk();
        else if (T.over === 'locked' && (!walkOn || was !== T.over) && !turning && !paper) {
          if (!walkOn) beginWalk(); else if (T.reading.over) clean();
        }
      }
      if (area === 'turnstile' && !talking && !lessons.returning && learns()) {
        if (!swept() && (hands() === 3 || railsSeen(mem)) && !past() && gap) sweep();
        else if (swept() && !mem.letters && railsSeen(mem) > 3 && gap && !lessons.pending) letters();
        else if (reading() && !walkOn && !past()) beginWalk();
        else if (task() === 'end' && gap) language();
      }
      if (area === 'light') { L.may({ arrows: !mem.lamp && !!L.told && !lessons.returning && !pulling, centre: null }); waited = mem.called && !mem.lamp && !talking && L.inside(who.x, who.z) ? waited + dt : 0; if (waited > (near(granny, h, 16) ? 0 : 3)) tellLight(); }
      /* The plan of the tolls lies there from the first minute, with every arrow off, and only she knows how they are to be. */
      if (area === 'tolls' && !isBack(mem) && !mem.wonders && (mem.met || mem.noted) && !talking && B.inside(who.x, who.z)) { mem.wonders = true; keep(); tell(null, LOOKS.arrows); }
      if (area === 'tolls' && !lessons.returning && !paper && mem.lamp && mem.wish && !mem.bridge) {
        const s = asked(B);
        const due = !lessons.dueAt(VISIT.tolls) && !acting && !talking && !B.held && saying !== idOf(s) && (mem.told && near(granny, h, 7.5) || B.inside(who.x, who.z));
        if ((waited = due ? waited + dt : 0) > (post === 'bar' && near(granny, P.tollBar, 5) ? 0 : 4)) askNext(s);   /* she is at the bar first, where the picture shows her, and then she speaks */
        if (tries()) watch();
        /* Only the arrow that is asked for answers his E, and it does so wherever he stands beside its letter. */
        B.may({ arrows: !acting && !!mem.told && !!s.arrow && saying === idOf(s) && [s.arrow], centre: acting || !mem.told ? null : s.start ? 'start' : s.finals ? 'final' : null });
      }
      move(); trek(dt, who.moving); hers.update(dt);
      /* He goes down without a word to her. */
      if (mem.hill === 'new' && !lying && !talking && h.x < 73.5) { mem.hill = 'told'; keep(); }
      if (gazes && !near(gazes, h, 1.2)) { if (LOOKS[shows]) shows = null; gazes = null; }
      /* From above only while there is something to be read or laid on the floor. */
      const busy = f && (f === T ? walkOn || swept() && walked() < 6 && mem.turn !== 'later' : f === L ? !mem.lamp && !!mem.called : mem.lamp && mem.wish && !mem.bridge && !lowering);
      if (!pulling && linger > 0) linger -= dt;
      const hand = area === 'turnstile' && (swept() || sweep.on) && !reading() && walked() < 6 && h.x > P.bar.x - 2.2 && h.x < (frameOn === 'bar' ? 2.4 : 1) && Math.abs(h.z) < (frameOn === 'bar' ? 9.4 : 8);
      const on = lessons.pending && !lessons.route() && !filming && area === 'tolls' && !mem.bridge ? 'tolls' : shows ? shows : paper ? 'paper' : shining ? null : f === B && busy && (acting || atTolls(who.x, who.z, frameOn === 'tolls' ? 1.6 : 0)) ? 'tolls' : pulling || linger > 0 ? 'pull' : hand ? 'bar' : busy && f.inside(who.x, who.z, f === T && reading() ? 3.4 : frameOn === f.id ? 1.9 : .5) ? f.id : null;
      if (ui.hasAttribute('data-crowd') !== (on === 'tolls')) ui.toggleAttribute('data-crowd', on === 'tolls');   /* the names lie where the button of a low phone would be */
      const picture = () => typeof VIEWS[on] === 'function' ? VIEWS[on](document.documentElement.clientWidth, document.documentElement.clientHeight) : VIEWS[on] ?? (on ? shows ? SHOTS[on] : f.frame : null), turnedOver = typeof VIEWS[on] === 'function' && shape !== innerWidth / innerHeight;
      if (on !== frameOn || turnedOver) { const cut = on === 'bay' || frameOn === 'bay'; frameOn = on; shape = innerWidth / innerHeight; game.frame(picture(), cut ? 0 : on === 'bar' ? 1.2 : .9); }   /* a phone that is turned gets the picture for the other way round */
      /* What is written on a floor stays upright: if he has turned the picture and leaves it alone for a while, it comes back. */
      if (lens && on && on === f?.id) {
        const e = lens.matrixWorld.elements, yaw = Math.atan2(-e[8], -e[10]), off = Math.abs(Math.atan2(Math.sin(yaw - f.frame.yaw), Math.cos(yaw - f.frame.yaw)));
        calm = off > .2 && Math.abs(yaw - turned) < .004 ? calm + dt : 0; turned = yaw;
        if (calm > 1.4) { calm = 0; game.frame(picture(), .7); }
      } else calm = 0;
      /* A book is heard before it is seen. */
      if ((glint -= dt) < 0) { glint = 4; for (const [id, p] of BOOKS) if (!hasBook(game, id) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); }
      if ((area === 'light' || area === 'tolls') && !paper) panelBuild();
      if (!(acting && !asking) && !pulling) then = { floor: area ? { ...look(F[area]) } : null, up: raised, help };
      const route = lessons.route();
      const g = card.show(route ?? goal(mem, Object.assign(now, { lying, area, lamp, speaks: talking ? speaker ?? 'nobody' : null, high: h.x > 27, past: past(), away: h.x > 8 || h.x < -16 || Math.abs(h.z) > 14, stops: !!sweep.on && !swept(), tells: tellLight.on, told: !!L.told, asks: asking, ...then, waits: area === 'tolls' ? B.inside(h.x, h.z) : area === 'light' && L.inside(h.x, h.z) && !near(granny, h, 16), comes: !!mem.lamp && ['sea', 'boat', 'quay'].includes(her.at), shut: shut(), touch: ui.dataset.hands === 'touch', film: shining ? 'light' : lowering || acting && mem.bridge ? 'bridge' : null,
        ended: atEnd(), goesOn, takes, paper: paper?.goal ? asGoal(paper.goal) : null })), dt, !!route || !!paper || lying || unseen || asking);
      want = glass.shut ? null : g.at; target.want = g.want ?? null; target.why = g.why ?? null; unseen = !route && (lessons.pending || eyes.open < .99 || eyes.ink > 0) || filming || shining; game.goal(unseen ? null : g.text, target);   /* nothing lies over the picture while he opens his eyes, or looks on */
    },
    on: { insist() {} },
    /* for tools/play/coast.mjs and test/meet.test.js */
    probe: { lessons, F, room, P, get shown() { return VIEWS[frameOn] ?? F[frameOn]; }, granny, walks, treks, send, get area() { return area; }, get lamp() { return lamp; }, get talking() { return talking; }, her, get fani() { return fani; }, get argyris() { return argyris; }, get acting() { return acting; }, get film() { return shining ? 'light' : lowering ? 'bridge' : null; }, get tolls() { return { up: raised, rings, done, side, bowed, lit: B.lit, says: saying }; }, get help() { return help; }, get paper() { return paper; }, get walkOn() { return walkOn; }, get post() { return post; }, get asks() { return { want: target.want, why: target.why, at: point(want) && { ...mark } }; } }
  };
  function asGoal(g) { return typeof g === 'string' ? { text: g, at: null } : g; }
}
