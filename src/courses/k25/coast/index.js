/* The coast: from the hill to the first question of an exam. This file makes it happen. The way itself, station by station, and what there is
   to know about it is play.js (machines, questions, goals), what is said is lines.js, what one sees is room.js, and an automaton on the ground
   is land/floor.js. Read them in that order, then this.

   How it hangs together
     mem          what is remembered, listed in play.js. It only grows, and whatever is achieved is written at once, at the end of a talk
     update()     looks where the player is, and everything else follows from that and from mem: where grandma stands, which machine is at
                  hand, what the goal line says. So a reload, a way out in the middle and somebody who runs ahead need no case of their own
     tell()       one talk after the other, every line waits for E, and the player walks on meanwhile
     wrong(id)    the same mistake again: 1 he sees what happens, 2 he also hears the hint, 3 grandma does it with him. Always here, never elsewhere
   The little gate, the lighthouse, the tolls, the sheet, in this order below. tools/play/coast.mjs plays it.
   The boat, the telegraph and the ribbons (village*.js) wait: nothing here makes createVillage(), so nothing of them stands there. What is remembered of them stays remembered. */
import { hasBag, takeBag } from '../../../content/bag.js';
import { save } from '../../../game/save.js';
import { box } from '../../../engine/physics.js';
import { role } from '../../../people/cast.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { createExam } from '../../../ui/exam.js';
import { button, row, word } from '../../../ui/pieces.js';
import { createFloor } from '../land/floor.js';
import { JUNE_1A } from '../sheets/june.js';
import { ARROWS, ASKS, ASTRAY, BAG, HANDS, HILL, IDLE, LANGUAGE, LIGHT as SAID, LOOKS, NEXT, PIER, SHEET, SHORTLY, SQUARE, STATHIS, TELESCOPE, TOLL, TURN, WALK } from './lines.js';
import { LIGHT, PAPER, TOLLS, TURNSTILE, aside, goal, goes, keepRight, keepText, lesson, lost, railsSeen, short, step as asked, task as taskOf, untried } from './play.js';
import { Sphere } from 'three';
import { LYING, slopeWalk } from './hill.js';
import { createRoom } from './room.js';
import { between, clear as wideOpen, eyes, seen as onLids, wake as openEyes } from '../class/eyes.js';

const step = (m, q, l) => m.moves.find(([p, k]) => p === q && k === l)[2];
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
/* Pictures for the few seconds the camera is not his. across: what a phone held upright must show too. Without it, it stands back until it is
   behind a wall or out at sea. */
const SHOTS = {
  light: { from: { x: -46, y: 5, z: 15 }, at: { x: -68, y: 9, z: 0 }, across: 14 }, boats: { from: { x: -57, y: 3, z: 29 }, at: { x: -70, y: 4.5, z: 6 }, across: 15 },
  bridge: { from: { x: 2.2, y: 4.2, z: -37.5 }, at: { x: 6.2, y: 1.8, z: -52 }, across: 7 }
};
/* While he plays: what he does and what it does to the lantern, in one picture. The bar behind the two discs, the levers behind the three, the
   tolls while they are tried, and the sheet beside the floor it asks about. */
const VIEWS = {
  bar: { from: { x: 5, y: 11.6, z: 0 }, at: { x: -6.8, y: 1, z: 0 }, across: 14 }, pull: (w, h) => ({ from: { x: -42, y: 10, z: 0 }, at: { x: -61, y: 3, z: 0 }, across: w <= h ? 22 : 17 }),
  /* On a phone on its side the floor lies to the right of the goal and of the thumb. */
  trial: (w, h) => { if (w <= h) return { from: { x: -1.4, y: 14, z: -28.6 }, at: { x: -1.4, y: 1, z: -38.3 }, across: 17.6 }; const x = h < 480 ? -2.8 : .4; return { from: { x, y: 14, z: -29.2 }, at: { x, y: 1, z: -38.9 }, across: 14.5 }; },
  /* The floor in what the sheet leaves free: on its right, or above it on a phone that is held upright. */
  paper: (w, h) => w <= h ? { from: { x: -.9, y: 16.5, z: -23.6 }, at: { x: -.9, y: 1, z: -27.75 }, across: 6 } : h < 480 ? { from: { x: -13.2, y: 22, z: -26.4 }, at: { x: -13.2, y: 1, z: -37.6 } } : { from: { x: -8, y: 17, z: -28 }, at: { x: -8, y: 1, z: -37 } }
};
const KEPT = { light: 'light', tolls: 'toll' }, TOLL_WIRES = { locked: 'locked', open: 'unlocked', alarm: 'alarm' };

export function createPlace(game) {
  const { mem, shared } = game, h = game.hero, keep = () => game.keep();
  const room = createRoom(game), { scene, world, points: P } = room, spots = [];

  const BOOKS = [['words', P.bookWords], ['automaton', P.bookAutomaton]], payer = { x: P.tollBar.x, z: P.tollBar.z + 1 }, payed = { x: P.tollBar.x, z: P.tollBar.z - .35 };

  /* ---------- People ---------- */
  const granny = game.actor({ ...role('granny'), ...P.granny.square, give: .2 });
  const fani = mem.sheet ? null : game.actor({ ...role('fani'), ...P.fani, give: .1 });
  /* Nobody can sit inside something solid: the bench leaves him his place, and he is solid there himself. */
  const seat = world.solids.findIndex(b => b.x0 < P.bench.x && b.x1 > P.bench.x && b.z0 < P.bench.z && b.z1 > P.bench.z && b.y1 - P.bench.y > .3 && b.y1 - P.bench.y < .6);
  if (seat >= 0) { const { x0, x1, z0, z1, y0, y1 } = world.solids[seat]; world.solids.splice(seat, 1, box(x0, P.stathis.x - .34, z0, z1, y0, y1, { cam: false }), box(P.stathis.x + .34, x1, z0, z1, y0, y1, { cam: false })); world.grid = null; }
  const stathis = game.actor({ ...role('stathis'), ...P.stathis, give: 0 });   /* whoever had helped him in an older version has him in class */
  let argyris = mem.lamp ? null : game.actor({ ...role('argyris'), ...P.argyrisDown, give: .1 });   /* at the door of his lighthouse, where whoever comes along the pier sees him */
  let sheetGiver = fani;
  const WHO = { granny, fani, stathis, get argyris() { return argyris; } };
  argyris?.look('hero');
  stathis.seat(P.stathis.seat ?? .45); stathis.pose('sit');

  /* ---------- Talk: one after the other ---------- */
  const line = [];
  let talking = false, speaker = null;   /* who has the word: a name of WHO */
  /** lines: a text, a list, or [[who, text]…]. between: called with the index before each line. still: false, and what is left is not said. → a promise, kept when it has been read */
  function tell(who, lines, { between, still, first = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? [WHO[l[0]] ?? l[0], l[1]] : [who, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line[first ? 'unshift' : 'push']({ all, between, still, done }); talk(); });
  }
  /** A question at the end of what is said. → a promise of 0 for the first answer */
  const ask = (who, text, options) => new Promise(done => { line.push({ all: [[who, text]], options, done }); talk(); });
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) {
        const t = line.shift();
        if (t.options) { const [who, text] = t.all[0]; speaker = null; t.done(await s.ask(who, text, t.options)); await s.wait(.05); continue; }
        for (const [i, [who, text]] of t.all.entries()) { if (t.still && !t.still()) break; t.between?.(i); speaker = Object.keys(WHO).find(k => WHO[k] && WHO[k] === who) ?? null; await s.say(who, text); }
        t.done();
        await s.wait(.05);
      }
    }, { free: true }).then(() => { talking = false; speaker = null; talk(); });
  }

  /** The same mistake once more → 1, 2, 3… It is counted for as long as he stays, and written down for the skill map. */
  const counts = new Map(), wrong = id => { const n = (counts.get(id) ?? 0) + 1; counts.set(id, n); mem.fails = { ...mem.fails, [id]: Math.max(n, mem.fails?.[id] ?? 0) }; keep(); return n; };

  const { sign } = room;   /* on the ground below the drawing. The board on the post of a floor stays empty */

  /* ---------- The machines ---------- */
  /* The music makes room while a word is heard: a is a low note and b a high one. */
  const alive = () => ['calm', ...walked() > 5 ? ['turnstile'] : [], ...mem.lamp ? ['lamp'] : [], ...mem.bridge ? ['bridge'] : []];
  let hushed = false;
  const hush = yes => { if (hushed === yes) return; hushed = yes; for (const l of alive()) game.audio.layer(l, yes ? .1 : 1, .6); };
  const hum = (id, yes, secs) => game.audio.bed(`wire-${id}`, yes ? 1 : 0, secs);
  const F = {}, floors = [];
  function lay(machine, o) {
    const f = createFloor(game, machine, { y: 1, ...o });
    scene.add(f.group); world.solids.push(...f.solids); world.grid = null; spots.push(...f.spots); floors.push(f);
    f.id = machine.id;
    return F[machine.id] = f;
  }

  /* ================ The turnstile ================ */
  let lamp = 'locked', turning = false, view = null, walkOn = false, wasBuilt = false;
  const T = lay(TURNSTILE, { post: room.floors.turnstile.post, on: {
    ready() { hush(true); hintWalk(); buttons(); begins(); },
    press() { T.hint(null); },
    step(e) { unsay(); if (T.reading?.free) chip(e.word, e.word.length); else view?.at(e.i); if (e.left) hintWalk(); buttons(); },
    end: ended, wrong: astray
  } });
  const walked = () => mem.walked ?? 0, hands = () => mem.hands ?? 0;
  const swept = () => hands() > 3, reading = () => !!mem.letters && !!taskOf(mem) && taskOf(mem) !== 'end';
  const past = () => h.x < P.bar.x - .2 && h.x > -46;
  let gate = null;
  /** The little gate lets one out, and whoever has come back through it once finds it open. */
  const gates = () => { const open = hands() > 2 || past() && h.x > P.bar.x - 4; if (gate !== open) { gate = open; room.gate(open); } };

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
      const from = lamp;
      lamp = step(TURNSTILE, from, 'a');
      if (from === 'locked') { game.sound('bar-locked', P.bar); game.shake(.12); }
      else {
        game.sound('bar', P.bar); room.turnBar(); room.turnstile({ open: false }); game.sound('red', { ...P.bar, delay: .5 });
        /* Whoever pushes it unlocked goes through, always: that is what the machine says happens. The little gate beside it lets him back. */
        await h.fly({ x: h.x < P.bar.x ? P.bar.x + 1.3 : P.beyond.x, y: 1, z: P.beyond.z }, .55, { arc: .12 });
      }
      await happened('a', from);
    } finally { turning = false; }
  }
  async function coin() {
    if (turning) return;
    if (!hasBag()) return void tell(null, LOOKS.coin);
    turning = true;
    try {
      const from = lamp;
      lamp = 'open'; game.sound('coin', P.slot); room.coin(); room.turnstile({ open: true }); game.sound('green', { ...P.slot, delay: .35 });
      await happened('b', from);
    } finally { turning = false; }
  }
  /** Something was done at the turnstile: the lantern shows it, and grandma has a word for what is new. */
  async function happened(letter, from) {
    const close = near(granny, h, 14);
    if (!swept()) {
      if (letter === 'b') { if (hands() < 2) mem.hands = 2; if (close) tell(granny, HANDS.open); }
      else if (from === 'locked') { const first = !hands(); if (first) mem.hands = 1; if (!close) { if (!talking) tell(null, LOOKS.shut); } else if (first) tell(granny, hasBag() ? HANDS.shut : BAG); }
      else if (hands() < 3) { mem.hands = 3; if (close) tell(granny, lesson(mem) ? HANDS.passed : HANDS.passed[0]); }
      return void keep();
    }
    if (reading()) return;
    const k = `${from} ${letter}`, fresh = !mem.rails?.[k];
    if (fresh && railsSeen(mem) < 4) { T.dim([['locked', 'a'], ['locked', 'b'], ['open', 'a'], ['open', 'b']].filter(([p, l]) => `${p} ${l}` !== k && !mem.rails?.[`${p} ${l}`])); T.shine(from, letter); }
    await T.roll(letter);
    if (fresh && railsSeen(mem) < 4) {
      T.plate(from, letter, 'word');
      mem.rails = { ...mem.rails, [k]: true }; keep();
      tell(granny, HANDS.rails[k]);
      if (railsSeen(mem) === 4) letters();
    }
  }
  function sweep() {   /* he is back from the other side: the sand goes, and the mind of the turnstile is there */
    if (sweep.on) return;
    sweep.on = true; game.sound('sweep', T.where({ state: 'locked' }));
    game.scene('sweep', async s => {
      T.show({ discs: true, names: true, rails: true, plates: 'none', start: false, finals: false, post: false }); T.dim(true); T.lamp(lamp);
      if (!sweep.done) await s.wait(1.6, k => { T.sand(1 - k); room.sand(1 - k); });
      sweep.done = true;
      /* Whoever walks on hears it when he comes back, and not from far away. */
      const here = () => near(granny, h, 13);
      tell(granny, HANDS.mind, { still: here }).then(() => { if (here()) { mem.hands = 4; keep(); } sweep.on = false; });
    }, { free: true });
  }
  /** All four arrows have been seen: what such a drawing is called, and how the exam writes on it. */
  function letters() {
    if (letters.on) return;
    letters.on = true;
    tell(granny, HANDS.all, { between: i => { if (i === 2) { sign('turnstile', board(TURNSTILE)); for (const p of ['locked', 'open']) for (const l of ['a', 'b']) T.plate(p, l, 'letter'); } } })
      .then(() => { mem.letters = true; letters.on = false; keep(); T.show({ plates: 'letter' }); T.lamp(null); });
  }

  /* ---------- Walking a word ---------- */
  let guided = false, begun = null;   /* guided: grandma does ab with him, after three words that took the other lamp. begun: what has been said to this word */
  const task = () => taskOf(mem), free = () => ['empty', 'own'].includes(task()) && !guided, afresh = () => T.walk(null, { from: 'locked', once: true });
  function beginWalk() {
    const w = guided ? 'ab' : task();
    walkOn = true; T.light(null); T.show({ post: true, start: walked() > 2 });
    if (free()) afresh(); else T.walk(w, { from: 'locked' });
    view = word(free() ? '' : w, { at: free() ? null : 0, name: 'Λέξη' }); if (free()) chip('', null);
    panelWalk(); T.hint({ state: 'locked' });
  }
  /** He stands where the word begins: now he is told what it is, and not before. */
  function begins() {
    const w = task();
    if (guided || begun === w) return;
    begun = w;
    tell(granny, WALK[w].at, { between: i => { if (w === 'ba' && i === 0) { T.show({ start: true }); game.sound('mark', T.where({ state: 'locked' })); } } });
  }
  const endWord = button('Τέλος λέξης', () => T.end(), { key: 'KeyT' }), wipe = button('Σβήσε τη λέξη', () => { if (!T.reading?.over) clean(); }, { key: 'KeyX' });
  /** The word is wiped away, and the next one begins at the > again. */
  function clean() { T.light(null); afresh(); view?.look(''); chip('', null); T.hint({ state: 'locked' }); buttons(); }
  /* Nothing read yet: no chip at all. */
  const chip = (w, i) => { view?.set(w, i); if (view) view.style.display = w ? '' : 'none'; };
  function panelWalk() { show(free() ? row(view, endWord, wipe) : row(view)); buttons(); }
  function buttons() { const R = T.reading, n = R?.word?.length ?? 0; wipe.disabled = !n || R.over; endWord.disabled = !(n || R?.ready && task() === 'empty') || R.over; }
  /** What blinks: the arrow of the letter that is read now. In a word of his own nothing does. */
  function hintWalk() { const r = T.reading; T.hint(r && !r.free && r.letter ? { arrow: [r.at, r.letter] } : null); }
  function leaveWalk() { walkOn = false; T.rest(); T.hint(null); hush(false); hidePanel(); }

  function ended({ word: w, yes }) {
    const t = task(), said = WALK[t], together = guided, good = together || (t === 'empty' ? !w : t !== 'own' || yes && w !== 'b');
    unsay(); view?.look(yes ? 'good' : 'bad'); hush(false); if (t === 'empty' && good && view) { view.set('', null); view.style.display = ''; } buttons();
    if (yes) { mem.hung = { ...mem.hung, [w]: true }; keep(); T.hang(w); game.sound('tear', { ...P.bar, delay: .6 }); }
    /* Not the one that is wanted: it is said why, it is wiped away, and the next one begins by itself. */
    if (!good) {
      const known = t === 'own' && yes, n = known || t === 'empty' ? 0 : wrong('own word');
      return void tell(granny, t === 'empty' ? ASTRAY.letters : known ? ASTRAY.known : [ASTRAY.no(short(w)), ...n === 2 ? [ASTRAY.take] : n > 2 ? [ASTRAY.together] : []]).then(() => {
        if (!walkOn || task() !== t || !T.reading?.over) return;
        if (n > 2) { guided = true; beginWalk(); } else clean();
      });
    }
    tell(granny, together ? ASTRAY.both : typeof said.after === 'function' ? said.after(short(w)) : said.after, { between: i => { if (i === said.ring) { T.show({ finals: true }); game.sound('mark', T.where({ state: 'open' })); } } }).then(() => {
      if (t === 'empty') mem.empty = true; else mem.walked = Math.max(walked(), { b: 1, ba: 3, own: 5 }[t]);
      if (t === 'b') T.show({ finals: true });
      guided = false; keep(); leaveWalk();
      if (task() === 'end') language();
    });
  }
  /** All that he has done now gets the names it has in the exam. */
  function language() {
    if (language.on) return;
    language.on = true;
    tell(granny, LANGUAGE, { between: i => { if (i === 1) sign('turnstile', board(TURNSTILE, true)); } }).then(() => {
      mem.walked = 6; shared.lit = { ...shared.lit, turnstile: true }; keep(); T.light(null); lamp = 'locked'; T.lamp(lamp); room.turnstile({ open: false });
      game.won(['dfa-run'], { spot: 'turnstile' }); game.note('dfa-run'); game.audio.layer('turnstile', 1, 4);
    });
  }
  /** A correction that still stands there is out of date as soon as he does the right thing. */
  let astrayNow = false;
  function unsay() { if (astrayNow) { astrayNow = false; game.ui.hush?.(); } }
  function astray(e) {
    const { kind, want, at } = e, name = id => TURNSTILE.states.find(s => s.id === id).name;
    const say = text => { if (talking) return; astrayNow = true; tell(granny, text, { still: () => astrayNow }).then(() => { astrayNow = false; }); };
    if (kind === 'letter') return say(ASTRAY.letter(e.got, want));
    if (kind === 'away') return say(ASTRAY.away(name(e.arrow.from), name(at)));
    if (!e.arrow) return say(ASTRAY.none(name(at)));
    const { from, letter, to } = e.arrow;
    T.hint({ arrow: [from, letter] }); say(ASTRAY.disc(letter, name(from), name(to)));
  }

  /* ================ Laying an arrow: the same at the lighthouse and at the tolls ================ */
  /* What is asked stands on the screen for as long as he thinks, and with an arrow in his beak also the way to put it back. */
  const question = document.createElement('p'); question.className = 'piece asks';
  const back = button('Άφησέ το', () => floorNow()?.drop(), { key: 'KeyQ' });
  const floorNow = () => area && area !== 'turnstile' ? F[area] : null;
  let help = null;   /* the disc grandma names after the third mistake */
  function panelBuild() {
    const f = floorNow(), s = f === B && ready() ? asked(B) : null, held = f?.held;
    const text = paper || acting ? null : f === L && held ? ASKS : s?.arrow ? ARROWS[s.arrow.join(' ')].asks : s?.start ? TOLL.start.asks : s?.finals ? TOLL.finals.asks : null;
    if (!text) return hidePanel();
    if (shown === `${text} ${!!held}`) return;
    question.textContent = text; show(held ? row(question, back) : row(question), `${text} ${!!held}`);
  }
  /** A wire hums as long as it is in its socket. */
  function hums(secs = .05) {
    const off = f => !f.missing.length || !!f.held && f.missing.length < 2;
    room.wire('light', !off(L)); hum('lamp', !off(L), secs); room.wire('tolls', !off(B));
    for (const [p, l] of TOLLS.miss) hum(`${TOLL_WIRES[p]}-${l}`, B.missing.some(([q, k]) => q === p && k === l) && !(B.held?.from === p && B.held?.letter === l), secs);
  }

  /* ================ The lighthouse ================ */
  const L = lay(LIGHT, { post: room.floors.light.post, poles: room.floors.light.poles, on: {
    take() { hums(); L.hint(help ? { state: help } : null); panelBuild(); }, drop() { hums(); L.hint(L.told ? { socket: ['low', 'a'] } : null); panelBuild(); },
    lay() { hums(); L.hint(null); keepText(mem, 'light', L.text()); keep(); panelBuild(); }
  } });
  let pulling = false, waited = 0, linger = 0;   /* waited: for grandma, who is on her way. linger: the picture stays a moment after the lever, so that one sees where the lantern has stopped */
  const GLOW = { off: 'off', low: 'low', high: 'high' };
  function dressLight() {
    L.load(mem.light?.text ?? ''); L.lamp(mem.lamp ? 'high' : 'low'); room.lamp(mem.lamp ? 'high' : 'low', { now: true });
    sign('light', board(LIGHT)); L.may(null); L.blame(null); L.hint(null);
    L.dim(mem.lamp || L.told ? false : LIGHT.moves.filter(([p]) => p !== 'low').map(([p, l]) => [p, l]));
  }
  const lampTo = id => { L.lamp(id); room.lamp(GLOW[id]); };
  async function pull(letter) {
    const where = letter === 'a' ? P.up : P.down, who = near(granny, h, 20) ? granny : argyris ?? granny;   /* the picture is from above: she stands in it, he is a dot at his door */
    if (pulling || L.held) return;
    pulling = true; game.sound(letter === 'a' ? 'up' : 'down', where); room.lever(letter === 'a' ? 'up' : 'down');
    try {
      const from = L.lit, laid = L.machine.moves.some(([p, l]) => p === from && l === letter), to = await L.roll(letter);
      if (!laid) { game.sound('question', where); return void tell(who, SAID.empty); }
      room.lamp(GLOW[to]); if (to === 'off' && from !== 'off') game.sound('dim', P.light); if (to === 'low' && from !== 'low') game.sound('low', P.light);
      if (letter === 'b' || mem.lamp || from !== 'low') return;
      if (to === 'high') return void shines();
      /* Not what the lever is for: it is seen, it is said, and the arrow is in its socket again. */
      const n = wrong('arrow low a');
      game.lost(['dfa-state-meaning'], { spot: 'lighthouse' }); L.blame({ arrow: ['low', 'a'] });
      await tell(who, to === 'off' ? SAID.off : SAID.same);
      if (n > 1) await tell(who, n > 2 ? [SAID.hint, SAID.together] : SAID.hint);
      if (n > 2) help = 'high';
      L.blame(null); lampTo('low'); if (L.take('low', 'a')) L.drop(); keepText(mem, 'light', L.text()); keep();
    } finally { pulling = false; linger = 1.6; }
  }
  let shining = false;
  const shines = () => game.scene('shines', async s => {
    shining = true;
    hidePanel(); game.frame(null); view = null; frameOn = null; linger = 0; help = null;
    game.sound('lighthouse', P.light); game.sound('horn', { delay: 1.5 }); game.audio.layer('lamp', 1, 4); game.audio.bed('beam', 1, 3);
    room.lamp('high');
    await film(s, [{ ...SHOTS.light, secs: 1.2, hold: 2.2 }, { ...SHOTS.boats, secs: 1.6, hold: 2.4 }]);
    s.look(null);
    shining = false;
    mem.lamp = true; shared.lit = { ...shared.lit, lighthouse: true }; keep();
    L.may(null); game.won(['dfa-state-meaning'], { spot: 'lighthouse' });
    tell(argyris, SAID.shines).then(() => game.rescue('argyris')); tell(granny, mem.sheet ? SHEET.end : mem.bridge ? IDLE.sheet : SAID.road);
  });
  /** Αργύρης waits until he is spoken to. Then it is his lighthouse that is mended. */
  async function talkArgyris() {
    if (mem.lamp) return tell(argyris, SAID.after);
    if (mem.called) return tell(argyris, SAID.again);
    if (lesson(mem) && !await knows(argyris, TURN.argyris)) return;
    tell(argyris, SAID.call).then(() => { mem.called = true; keep(); });
  }
  /** On his floor: what the letters are here, and what is missing. What is dull lights up as it is named. Grandma says it, and if she is not here yet, whose lighthouse it is. */
  function tellLight() {
    if (L.told || tellLight.on) return;
    tellLight.on = true;
    tell(near(granny, h, 16) ? granny : argyris ?? granny, SAID.see, { between: i => { if (i === 1) { L.dim(false); L.shine('low', 'b'); L.hint(L.missing.length ? { socket: ['low', 'a'] } : null); } } }).then(() => { L.told = true; tellLight.on = false; });
  }

  /** The camera shows something for a few seconds, and E gives it back. */
  async function film(s, shots) {
    let free = false, ready = false;   /* the E that closed the last line, or one too many, does not take the film away */
    const go = () => { free = ready; }, b = button('Συνέχισε', go, { key: 'KeyE' });
    setTimeout(() => { ready = true; }, 700);
    game.keys({ KeyE: go, Enter: go, Space: go }, { free: false }); game.panel(row(b));
    try {
      for (const { from, at, across, secs, hold = 0, each } of shots) {
        if (free) { each?.(1); continue; }
        s.look({ from, at, across }, { secs });
        const all = secs + hold;
        for (let t = 0; t < all && !free && !s.skipped; t += .1) { await s.wait(.1); each?.(Math.min(1, t / all)); }
        each?.(1);
      }
    } finally { game.keys(null); game.panel(null); shown = null; }
  }

  /* ================ The tolls ================ */
  /* One question after the other (step() in play.js). Grandma does at the real bar what is asked, he takes the arrow to a circle, and the tolls do at once
     what he has laid: bell, bar, or nothing. Right: it stays and is kept. Wrong: it is seen why nobody wants that, and the arrow is in his beak again. */
  const B = lay(TOLLS, { yours: { start: true, finals: true }, post: room.floors.tolls.post, poles: room.floors.tolls.poles, on: {
    take() { hums(); B.hint(help ? { state: help } : null); panelBuild(); }, drop() { hums(); if (!acting) showWhere(); panelBuild(); },
    lay(e) { hums(); if (!putting) laid(e); }, start(id) { if (id && !putting) started(id); }, final(id, yes) { if (!putting) ringed(id, yes); }
  } });
  /* A disc answers wherever he stands on it, not only in its middle. */
  for (const o of B.spots) if (/-(start|final)$/.test(o.id)) o.reach = Math.max(o.reach, B.plan.r);
  let acting = false, asking = false, paper = null, wishing = false, saying = null, putting = false, trialOn = false, lowering = false;   /* saying: the question that has been asked. putting: it is me who moves something, not he */
  const ready = () => !!mem.wish && !!mem.told && !mem.bridge, idOf = s => s.arrow ? `arrow ${s.arrow.join(' ')}` : s.start ? 'start' : s.finals ? `final ${s.finals.length}` : 'ready';
  const mine = f => { putting = true; try { return f(); } finally { putting = false; } }, store = () => { keepText(mem, 'toll', B.text()); keep(); };
  /** The tolls are in this state: the lantern, the bar, the bell. */
  function stage(id) { B.lamp(id); room.tollBar(id === 'open'); ring(id === 'alarm'); }
  /** What blinks while he looks for it. */
  function showWhere() { const s = asked(B); B.hint(help ? { state: help } : s.arrow ? { socket: s.arrow } : null); }
  function dressTolls() {
    B.load(mem.bridge ? JSON.stringify({ moves: TOLLS.moves, start: TOLLS.start, finals: TOLLS.finals }) : keepRight(mem.toll?.text ?? '')); B.may(null); B.blame(null); B.hint(null); B.light(null);
    B.show({ post: !!mem.bridge || ready() && !!asked(B).finals || !!asked(B).ready }); B.lamp(mem.wish ? 'locked' : null);
    sign('tolls', mem.wish ? wishSign() : []); room.bridge(mem.bridge ? 1 : 0, { now: true }); room.tollBar(!!mem.bridge);
  }
  const wishSign = () => mem.bridge ? [TOLLS.sign.language, TOLLS.sign.letters] : [TOLLS.sign.wish, TOLLS.sign.letters];
  async function wish() {
    if (wishing || mem.wish) return;
    wishing = true;
    try { if (lesson(mem) && !await knows(fani, TURN.fani)) return; await tell(fani, near(granny, h, 12) ? TOLL.wish : TOLL.wish.filter(([who]) => who !== 'granny')); mem.wish = true; keep(); sign('tolls', wishSign()); B.lamp('locked'); game.sound('mark', P.fani); } finally { wishing = false; }
  }
  let rings = false;
  function ring(yes) { if (rings === yes) return; rings = yes; room.tollBell(yes); if (yes) game.sound('alarm', P.fani); game.audio.bed('alarm', yes ? 1 : 0, .03); if (yes) game.audio.bed('alarm', .18, 2.5); }   /* it never stops, but one can think beside it */

  /** The next question, asked by what grandma does. */
  function askNext(s) {
    saying = idOf(s);
    acting = asking = true; help = null; B.may(null); B.hint(null);
    game.scene('asks', async c => {
      try {
        if (!mem.told) { await tell(granny, TOLL.floor); mem.told = true; keep(); }
        if (!s.ready && !near(granny, payer, 1)) await c.walk(granny, payer.x, payer.z, { run: true });
        granny.look('hero');
        if (s.arrow) { const [p, l] = s.arrow, Q = ARROWS[`${p} ${l}`]; if (B.lit !== p) stage(p); else ring(p === 'alarm'); await c.wait(.3); c.pose(granny, 'point'); game.sound(l === 'b' ? 'coin' : p === 'open' ? 'bar' : 'bar-locked', l === 'b' ? P.tollSlot : P.tollBar); await tell(granny, Q.say); c.pose(granny, 'idle'); }
        else if (s.start) { stage('locked'); await tell(granny, TOLL.start.say); }
        else if (s.finals) { stage('locked'); B.show({ post: true }); await tell(granny, s.finals.length > 1 ? TOLL.finals.say : TOLL.finals.more); }
        else await tell(granny, TOLL.ready);
      } finally { acting = asking = false; showWhere(); panelBuild(); }
    }, { free: true });
  }
  /** Whatever he did: the tolls do it, somebody says what it was, and what was wrong is taken away again. redo: how it is taken away. */
  const act = (kind, happens, yes, no, redo) => {
    acting = true; B.may(null); B.hint(null); hidePanel();
    game.scene('acts', async c => {
      try {
        await happens(c);
        if (!no) { help = null; store(); game.sound('mark', P.fani); return void await tell(granny, yes); }
        const n = wrong(kind);
        await tell(granny, [no.what, ...n === 2 ? [no.hint] : n > 2 ? [no.hint, no.together] : []]);
        help = n > 2 ? no.right : null; mine(redo);
      } finally { acting = false; if (B.held) B.hint(help ? { state: help } : null); else showWhere(); panelBuild(); }
    }, { free: true });
  };
  function laid({ from, letter, to }) {
    const Q = ARROWS[`${from} ${letter}`], right = goes(from, letter), through = letter === 'a' && (from === 'open' || to === 'open');
    if (to !== right) { const l = lost({ arrow: [from, letter] }); game.lost([l.skill], { spot: 'tolls', ...l.sign && { sign: l.sign } }); }
    act(`arrow ${from} ${letter}`, async c => {
      if (B.lit !== from) B.lamp(from);
      await c.wait(.25); await B.roll(letter); ring(to === 'alarm');
      if (through) { room.tollBar(true); game.sound('bar', P.tollBar); await c.walk(granny, payed.x, payed.z); await c.walk(granny, payer.x, payer.z); } else if (letter === 'a') game.sound('bar-locked', P.tollBar);
      room.tollBar(to === 'open'); granny.look('hero'); await c.wait(.35);
    }, Q.yes, to !== right && { what: Q.no[to], hint: Q.hint, together: TOLL.together(TOLLS.states.find(q => q.id === right).name), right }, () => {
      stage(from); B.take(from, letter); if (!B.inside(h.x, h.z, 2)) B.drop();
    });
  }
  function started(id) {
    const S = TOLL.start;
    act('start', async c => { stage(id); await c.wait(.4); if (id === 'open') { game.sound('bar', P.tollBar); await c.walk(granny, payed.x, payed.z); await c.walk(granny, payer.x, payer.z); granny.look('hero'); } }, S.yes, id !== TOLLS.start && { what: S.no[id], hint: S.hint, together: S.together, right: TOLLS.start },
      () => { B.put('start', id); stage('locked'); });
  }
  function ringed(id, yes) {
    const S = TOLL.finals, right = TOLLS.finals.includes(id);
    if (!yes) { if (right) mine(() => B.put('final', id)); return; }   /* what was right stays */
    act('final', async c => { stage(id); await c.wait(.4); B.light('yes'); game.sound('yes'); await c.wait(.7); }, [S.yes[id]], !right && { what: S.no, hint: S.hint, together: S.together(TOLLS.states.find(q => q.id === asked(B).finals[0]).name), right: asked(B).finals[0] },
      () => { B.put('final', id); B.light(null); stage('locked'); });
  }
  /** It works by itself, from start to finish: she pushes without a coin, and then she pays and goes through. */
  function lever() {
    if (acting || !ready() || !asked(B).ready) return;
    game.sound('lever', P.lever); room.lever('test');
    acting = trialOn = true; hush(true); B.may(null); B.hint(null);
    game.scene('trial', async s => {
      const strip2 = word('a', { at: 0, name: 'Λέξη' });
      try {
        /* First the word that must not pass, then the one that must: it ends with ΝΑΙ, and with that the bridge comes down. */
        for (const w of ['a', 'ba']) {
          if (rings) game.sound('alarm-off', P.fani);
          B.light(null); stage('locked'); strip2.set(w, 0); strip2.look(''); show(row(strip2), 'trial'); await s.wait(1);
          for (const [i, l] of [...w].entries()) {
            const free = B.lit === 'open';
            if (l === 'b') { s.pose(granny, 'point'); game.sound('coin', P.tollSlot); await s.wait(.35); }
            else if (free) { game.sound('bar', P.tollBar); await s.walk(granny, payed.x, payed.z); await s.walk(granny, payer.x, payer.z); }
            else { game.sound('bar-locked', P.tollBar); await s.wait(.4); }
            const at = await B.roll(l); strip2.at(i + 1); room.tollBar(at === 'open'); ring(at === 'alarm'); s.pose(granny, 'idle'); await s.wait(.7);
          }
          const yes = TOLLS.finals.includes(B.lit); B.light(yes ? 'yes' : 'no'); strip2.look(yes ? 'good' : 'bad'); game.sound(yes ? 'yes' : 'no'); await s.wait(1.6);
        }
        granny.look('hero'); await tell(granny, TOLL.trial);
        s.pose(fani, 'point'); await s.wait(.6); s.pose(fani, 'idle');
      } finally { acting = trialOn = false; ring(false); hush(false); hidePanel(); }
    }, { free: true }).then(() => down());
  }
  const down = () => game.scene('bridge', async s => {
    lowering = true;
    game.frame(null); frameOn = null; hidePanel();
    game.sound('bridge', P.bridge); game.audio.layer('bridge', 1, 4);
    await film(s, [{ ...SHOTS.bridge, secs: .8, hold: 5.4, each: k => room.bridge(k) }]);
    room.bridge(1); s.look(null); lowering = false;
    /* No mistake, from somebody who never read a word at the little gate: he knew it. */
    const knew = walked() < 3 && !Object.keys(mem.fails ?? {}).some(k => /^(arrow (locked|open|alarm)|start|final)/.test(k));
    mem.bridge = true; shared.lit = { ...shared.lit, tolls: true }; keep();
    room.tollBar(true); B.light(null); B.lamp('locked'); help = null; hums();
    game.won(['dfa-design'], { spot: 'tolls', hard: knew ? 2 : 1 }); game.note('dfa-design');
    tell(granny, TOLL.after, { between: i => { if (i === 0) sign('tolls', wishSign()); } });
  });

  /* ================ Whoever has not learned to read a drawing yet ================ */
  /** Whoever stands at the machine asks him. Not yet: he hears where he learns it, and nothing here is taken from him. → true: he knows it, he says */
  async function knows(who, why) {
    tell(who, why);
    if (await ask(who, TURN.ask, TURN.options)) { mem.turn = 'later'; keep(); return true; }
    await tell(who, TURN.no); return false;
  }

  /* ================ The sheet ================ */
  async function sheet() {
    if (paper || sheet.on) return;
    sheet.on = true;
    await tell(fani, SHEET.give);
    game.scene('sheet', async s => {
      hidePanel(); B.may(null); B.light(null); B.lamp(null); B.hint(null);
      paper = createExam(game, JUNE_1A, PAPER, { floor: B });
      try { await paper.write(s); } finally { paper.remove(); paper = null; sheet.on = false; game.frame(null); frameOn = null; }
      mem.sheet = true; keep(); game.award('june-1a');
      B.lamp('locked');
      /* She comes to him, and the picture is his again: from her window nobody would see who speaks. */
      if (fani && !near(fani, h, 5)) await Promise.race([fani.walk(h.x + (h.x < fani.x ? 1.9 : -1.9), h.z - .5, { run: true }), s.wait(3.5)]);
      await s.wait(.9);
      tell(fani, SHEET.thanks).then(() => { game.rescue('arrow'); sheetGiver = null; fani?.walk(9, -29).then(() => fani.remove()); });
      tell(granny, [...SHEET.after, mem.lamp ? SHEET.end : SHEET.light]);
    }, { free: true });
  }

  /* ================ Who stands where ================ */
  let area = null, post = null, frameOn = null, shown = null;
  function show(element, id = '') { if (shown === (id || element)) return; shown = id || element; game.panel(element); }
  function hidePanel() { if (shown) { shown = null; game.panel(null); } view = area === 'turnstile' ? view : null; }
  /** The bar of the pier is still between him and the lighthouse, and nobody taught him how it opens. */
  const shut = () => !lesson(mem) && !mem.lamp && hands() < 3 && h.x > P.bar.x - .2 && (area !== 'tolls' || !!mem.sheet);
  /** Beside which machine is he? A little further out than in, so that nobody stands on the line. */
  function place() {
    const { x, z } = h, r = id => area === id ? 1.5 : 0;
    if (x < 1 + r('turnstile') && x > -14 - r('turnstile') && Math.abs(z) < 10 + r('turnstile')) return 'turnstile';
    if (x < -46 + r('light')) return 'light';
    if (z < -29 + r('tolls') && x < 16) return 'tolls';
    return null;
  }
  /** Where grandma waits: where the next thing is, or where the player has run ahead to. bar: at the bar of the tolls, where she plays whoever comes by. */
  const POSTS = { ...P.granny, bar: { x: payer.x, y: 1, z: payer.z, yaw: Math.PI } };
  function stand() {
    if (mem.hill === 'new') return 'hill';
    if (lesson(mem)) return !mem.met ? 'square' : mem.pier ? 'turnstile' : 'pier';
    if (shut()) return 'pier';   /* without a coin nobody gets past the bar, and she has his bag */
    if (aside(mem) && !area) return post === 'light' ? 'light' : 'turnstile';
    if (aside(mem) && area === 'turnstile') return 'turnstile';
    if (mem.bridge && !mem.sheet) return 'tolls';
    if (!mem.lamp && (mem.sheet || area === 'light')) return 'light';
    if (mem.sheet) return 'tolls';
    if (mem.wish && (area === 'tolls' || mem.lamp)) return 'bar';
    return area === 'tolls' || mem.lamp ? 'tolls' : 'light';
  }
  function move(now = false) {
    const to = stand(), p = POSTS[to];
    if (to === post || acting || talking && !now) return;
    post = to;
    const far = now || !near(granny, h, 30) || Math.hypot(granny.x - p.x, granny.z - p.z) > 45;
    granny.seat(p.seat ?? null); granny.pose(p.seat ? 'knit' : 'idle'); room.basket(!!p.seat);
    if (to === 'square' && granny.x > 66 && !now) return void descend(p);
    if (far) { granny.place(p.x, p.z, p.yaw, p.y); return; }
    stroll(p).then(ok => { if (!ok && post === to) granny.place(p.x, p.z, p.yaw, p.y); });
  }
  /** Down the path and the steps, at her own pace. If he is far ahead of her she is there when he comes (update). */
  async function descend(p) {
    for (const c of slopeWalk) if (post !== 'square' || !await granny.walk(c.x, c.z)) break;
    if (post !== 'square' || near(granny, p, 6)) return;
    if (!await stroll(p) && post === 'square') granny.place(p.x, p.z, p.yaw, p.y);
  }
  /** The road to the bridge is too long for one look: she takes it from corner to corner. */
  const ROADSIDE = [{ x: 14.5, z: -12.5 }, { x: 8.8, z: -24 }, { x: 6.5, z: -34 }];
  async function stroll(p) {
    const south = granny.z > -29, on = ROADSIDE.filter(c => south ? c.z < granny.z && c.z > p.z : c.z > granny.z && c.z < p.z), run = Math.hypot(granny.x - p.x, granny.z - p.z) > 9;
    if (!south) on.reverse();
    if (south !== p.z > -29) for (const c of on) if (!await granny.walk(c.x, c.z, { run })) return false;
    return granny.walk(p.x, p.z, { run, yaw: p.yaw });
  }

  /** Whoever speaks to her hears what is to be done now, once more and in other words. */
  function talkGranny() {
    const read = ['words', 'automaton'].find(b => hasBook(game, b) && !mem.shown?.[b]), W = task();
    if (mem.hill === 'new') return void hillTalk();
    if (lesson(mem) && !mem.met && granny.x > 30) return void tell(granny, HILL.come);
    if (lesson(mem) && !mem.met) return void tell(granny, [...mem.heard ? SQUARE : [...h.x < 60 && mem.hill === 'told' && mem.ran ? [HILL.wait] : [], ...SHORTLY], ...hasBag() ? [] : [BAG]]).then(() => { if (!hasBag()) takeBag(game); mem.met = true; keep(); move(); });
    if (!hasBag()) return void tell(granny, BAG).then(() => takeBag(game));
    if (lesson(mem) && swept() && railsSeen(mem) > 3 && !mem.letters) return letters();
    if (lesson(mem) && W === 'end') return language();
    if (aside(mem) && area !== 'tolls' && area !== 'light') return void tell(granny, NEXT).then(() => { mem.next = true; keep(); move(); });
    if (read && !acting) tell(granny, IDLE.book[read]).then(() => { mem.shown = { ...mem.shown, [read]: true }; keep(); });
    tell(granny, said());
  }
  /** What is to be done now, in other words than the goal has. */
  function said() {
    const W = task(), s = ready() && area === 'tolls' ? asked(B) : null;
    if (mem.sheet && mem.lamp) return IDLE.end;
    if (lesson(mem) && !mem.bridge) {
      if (!mem.pier) return PIER;
      if (hands() < 3) return IDLE.gate;
      if (!swept()) return IDLE.back;
      if (railsSeen(mem) < 4) { const k = `${lamp} ${untried(mem, lamp)}`; return mem.rails?.[k] ? IDLE.over[k] : IDLE.try[k]; }
      return guided ? IDLE.word('ab') : W === 'empty' ? IDLE.empty : W === 'own' ? IDLE.own : IDLE.word(W);
    }
    if (mem.bridge && !mem.sheet) return IDLE.sheet;
    if (s) return s.arrow ? [...TOLL.again, ARROWS[s.arrow.join(' ')].hint] : s.start ? TOLL.start.hint : s.finals ? TOLL.finals.hint : TOLL.ready;
    if (shut()) return IDLE.gate;
    if (!mem.sheet && !mem.lamp && area === 'tolls' || mem.lamp) return mem.wish ? TOLL.floor : IDLE.toTolls;
    return !mem.called ? IDLE.toLight : !L.told ? IDLE.see : L.missing.length ? IDLE.light : IDLE.pull;
  }
  const telescope = () => game.scene('telescope', async s => {
    for (const t of TELESCOPE) {
      const at = P[t.at], d = Math.hypot(at.x - P.telescope.x, at.z - P.telescope.z), k = Math.max(0, (d - (d > 160 ? 90 + d * .16 : 30)) / d);
      game.sound('telescope', P.telescope);
      await s.look({ from: { x: P.telescope.x + (at.x - P.telescope.x) * k, y: 7 + at.y * .4, z: P.telescope.z + (at.z - P.telescope.z) * k }, at, across: 4 }, { secs: .7 });
      await s.say(null, t[t.at === 'light' && mem.lamp ? 'lamp' : t.at === 'bridge' && mem.bridge ? 'bridge' : 'text']);
    }
    await s.look(null);
  });
  /* ================ The hill ================ */
  let lens = null, lying = false;
  const eye = scene.onBeforeRender;
  /* One sees the whole village at once from the hill, and half of it from anywhere. What is far has no black outlines then: they would be a third of
     the triangles, for lines thinner than a dot. A shape goes by its nearest side, a figure by its feet. */
  const FAR = 34, ball = new Sphere();
  let inks = [], count = 0;
  scene.onBeforeRender = function (r, s, camera, ...more) {
    lens = camera; eye?.call(this, r, s, camera, ...more);
    if (count++ % 30 === 0 || !inks.some(o => o.isSkinnedMesh)) { inks = []; scene.traverse(o => { if (o.isMesh && o.material.isShaderMaterial && o.material.fragmentShader.includes('away < ')) inks.push(o); }); }
    const c = camera.position, back = scene.getObjectByName('back');
    /* Whoever looks west from the hill has its east end behind him, and stands too near to it for the usual sum to notice. */
    if (back) back.visible = !(c.x < 89.5 && camera.matrixWorld.elements[8] > .8);
    for (const o of inks) {
      if (o.isSkinnedMesh) { const m = o.matrixWorld.elements; const d = Math.hypot(m[12] - c.x, m[14] - c.z); o.visible = d < FAR + 4; for (const b of o.parent.children) if (b !== o && b.isSkinnedMesh) b.visible = d < 76; continue; }
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); o.visible = ball.distanceToPoint(c) < FAR;
    }
  };
  /** The strokes of the blackboard (SKETCH in class/board.js), where the real things are: the horizon of the sea, the Tower, its two lamps. */
  function country() {
    const e = LYING.from, on = p => onLids(p, { camera: lens }) ?? [.5, .5], tower = (z, up) => { const p = room.country.point('tower', up); return on({ ...p, z: p.z + z }); };
    const round = z => Array.from({ length: 19 }, (_, i) => tower(z + Math.cos(i / 18 * Math.PI * 2) * 5, 27 - Math.sin(i / 18 * Math.PI * 2) * 5));
    return [[50, 25, 0, -25, -50].map(a => on({ x: e.x - Math.cos(a * Math.PI / 180) * 1e5, y: 0, z: e.z + Math.sin(a * Math.PI / 180) * 1e5 })),
      [[9, 0], [6.5, 60], [4, 112], [0, 118], [-4, 112], [-6.5, 60], [-9, 0]].map(([z, up]) => tower(z, up)), round(0), round(-8.3)];
  }
  /** He opens his eyes in the grass. The chalk that is still on his eyelids lies over what it was drawn after, and fades. The first key, or a finger on the
      glass, gets him up, and then the camera is his. */
  const rise = () => game.scene('rise', async s => {
    let up = false;
    const soft = k => k * k * (3 - 2 * k), wants = e => { if (!e.repeat && !['Escape', 'KeyM'].includes(e.code)) up = true; }, marks = eyes.marks;
    lying = true; h.freeze('calm'); eyes.open = 0; eyes.draw();
    try {
      s.look(LYING, { secs: 0 });
      await s.wait(.3);
      for (let i = 0; i < 20 && !lens; i++) await s.wait(.05);
      if (marks.length && lens) { const to = country(); await s.wait(1.2, k => { eyes.marks = between(marks, to, soft(k)); eyes.draw(); }); await s.wait(.5); } else eyes.ink = 0;
      addEventListener('keydown', wants); addEventListener('pointerdown', wants);
      await s.wait(2.2, k => { eyes.open = k < .35 ? .34 * soft(k / .35) : k < .5 ? .34 - .2 * soft((k - .35) / .15) : .14 + .86 * soft((k - .5) / .5); eyes.dim = .5 * (1 - k); if (marks.length && lens) eyes.marks = country(); eyes.draw(); });
      for (let t = 0; t < 2 && !up; t += .05) { eyes.ink = Math.min(eyes.ink, 1 - soft(t / 2)); eyes.draw(); await s.wait(.05); }
      wideOpen(); if (!up) game.region?.();
      while (!up) await s.wait(.05);
      s.look(null, { secs: .55 }); game.sound('step-grass', h);
      await s.wait(.35);
    } finally { removeEventListener('keydown', wants); removeEventListener('pointerdown', wants); wideOpen(); lying = false; h.freeze(false); mem.seen = true; keep(); }
  }, { free: true });
  /** Whoever played here before there was a hill opens his eyes on it too, once. Then his goal leads him back to where he was. */
  const first = how => !!how?.asleep && !!mem.seen && !mem.hill;
  function hillTalk() {
    const told = !!save.course('campus').places.yard?.told;
    tell(granny, [...told ? HILL.told : HILL.new, ...HILL.why]).then(() => { if (mem.hill === 'new') { mem.hill = 'told'; mem.heard = true; keep(); move(); } });
  }

  /* ================ What can be used ================ */
  const on = ({ x, z }) => ({ x, z });   /* a point is where the hands go. The spot is on whatever floor is there */
  const say = (id, who, text, verb = 'Κοίτα', title, more = {}) => ({ id, ...on(P[id]), w: .5, d: .5, reach: 1.5, verb, title, when: () => !paper, do: () => tell(who, text), ...more });
  spots.push(
    granny.spot({ id: 'granny', when: () => !paper && !acting && !floorNow()?.held, do: talkGranny }),
    stathis.spot({ id: 'stathis', reach: 2.4, do: () => tell(stathis, STATHIS[mem.stathis ? 1 : 0]).then(() => { mem.stathis = true; keep(); }) }),
    ...fani ? [fani.spot({ id: 'fani', when: () => !!sheetGiver && !paper && !acting && !wishing && !B.held && !mem.sheet, do: () => { mem.bridge ? sheet() : mem.wish ? tell(fani, TOLL.again) : wish(); } })] : [],
    ...argyris ? [argyris.spot({ id: 'argyris', when: () => !!argyris && !shining && !L.held, do: () => { talkArgyris(); } })] : [],
    { id: 'telescope', ...on(P.telescope), w: .4, d: .4, reach: 1.4, verb: 'Κοίτα', title: 'Κιάλι', do: telescope },
    say('clock', null, LOOKS.clock, 'Κοίτα', 'Ρολόι'), say('lamp', null, LOOKS.lamp, 'Κοίτα', 'Φανάρι'),
    { id: 'bar', ...on(P.bar), w: .4, d: 1, reach: 1.1, peck: true, verb: 'Σπρώξε', title: 'Μπάρα', when: () => !turning && !paper, do: push },
    { id: 'slot', ...on(P.slot), w: .3, d: .3, reach: 1, peck: true, verb: 'Ρίξε κέρμα', title: 'Σχισμή', when: () => !turning && !paper, do: coin },
    { id: 'up', ...on(P.up), w: .3, d: .3, reach: 1.2, peck: true, verb: 'Τράβα', title: 'Δυνάμωσε', when: () => !L.held && !pulling && !!mem.called, do: () => pull('a') },
    { id: 'down', ...on(P.down), w: .3, d: .3, reach: 1.2, peck: true, verb: 'Τράβα', title: 'Χαμήλωσε', when: () => !L.held && !pulling && !!mem.called, do: () => pull('b') },
    { id: 'lever', ...on(P.lever), w: .3, d: .3, reach: 1.2, peck: true, verb: 'Τράβα', title: 'Μοχλός της δοκιμής', when: () => !acting && !paper && ready() && !!asked(B).ready, do: lever },
    ...BOOKS.map(([id, p]) => ({ id: `book-${id}`, ...on(p), w: .4, d: .4, reach: 1.4, verb: 'Πάρε', title: 'Εγχειρίδιο', when: () => !hasBook(game, id), do: () => { collectBook(game, id); room.book(id, false); } }))
  );

  /* ================ What to do now ================ */
  const now = {}, state = {}, ui = document.getElementById('ui');
  function look(f) {
    if (!f) return null;
    return Object.assign(state, { reading: f.reading, held: f.held, missing: f.missing, start: f.start, finals: f.finals });
  }
  const mark = { x: 0, y: 0, z: 0 };
  /** The place in the world of what the goal names, a little above it. */
  function point(at) {
    if (!at) return null;
    const [what, id, o] = at, set = (p, up) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 1) + up; mark.z = p.z; return mark; };
    if (what in WHO) { const who = WHO[what]; return set(who ?? P[what === 'argyris' ? 'argyrisDown' : what], (who?.tall ?? 1.4) + .5); }
    if (what === 'floor') return o ? set(F[id].where(o), o.state ? .9 : .35) : set(centre({ light: LIGHT, tolls: TOLLS, turnstile: TURNSTILE }[id]), 1.6);
    return set(P[what], P[what]?.mark ?? 1.2);
  }
  const centre = m => ({ x: m.states.reduce((n, s) => n + s.x, 0) / m.states.length, y: 1, z: m.states.reduce((n, s) => n + s.y, 0) / m.states.length });
  let want = null;
  const target = { at: () => point(want), want: null, why: null };

  /* ================ The place ================ */
  let glint = 0, restarted = null, calm = 0, turned = 0;
  const W = -Math.PI / 2, STATIONS = { turnstile: { x: 1.5, y: 1, z: 0, yaw: W, look: W }, light: { x: -47, y: 1, z: 0, yaw: W, look: W }, tolls: { x: 6.5, y: 1, z: -29.5, yaw: Math.PI - .6, look: Math.PI - .6 } };
  function enter(to) {
    if (to === area) return;
    if (area === 'turnstile' && walkOn) leaveWalk();
    if (area && area !== 'turnstile') F[area]?.drop();   /* an arrow does not leave its machine */
    area = to; help = null; hidePanel(); if (frameOn) { frameOn = null; game.frame(null); }
    if (to) { if (mem.at?.text !== to) { keepText(mem, 'at', to); keep(); } panelBuild(); }
  }

  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'silence',
    sounds: new URL('./sounds.js', import.meta.url),
    leave: { to: 'k25' },
    spawn(from, how) {
      if (restarted) { const p = STATIONS[restarted]; restarted = null; return p ?? room.spawn; }
      return first(how) ? room.spawn : STATIONS[mem.at?.text] ?? (mem.sheet ? STATIONS.tolls : room.spawn);
    },
    start(from, how) {
      const wakes = first(how);
      if (!mem.hill) mem.hill = mem.seen ? wakes ? 'told' : undefined : 'new';
      line.length = 0; talking = turning = pulling = acting = asking = trialOn = walkOn = shining = lowering = hushed = guided = putting = wishing = false; linger = waited = 0; sweep.on = sweep.done = letters.on = language.on = sheet.on = tellLight.on = L.told = false;
      lamp = 'locked'; help = area = post = frameOn = shown = saying = begun = speaker = null; counts.clear();
      room.turnstile({ open: false, now: true }); room.print('');
      dress(); dressLight(); dressTolls(); hums(.01);
      for (const [layer, on] of [['turnstile', walked() > 5], ['lamp', mem.lamp], ['bridge', mem.bridge]]) game.audio.layer(layer, on ? 1 : 0, .05);
      game.audio.bed('beam', mem.lamp ? 1 : 0, .05);
      if (mem.lamp && argyris) { argyris.remove(); argyris = null; }
      if (mem.sheet) sheetGiver = null;
      if (mem.lamp) game.rescue('argyris'); if (mem.sheet) game.rescue('arrow');   /* whoever left before they had finished talking. Nothing happens the second time */
      enter(place()); move(true);
      if ((wakes || mem.hill === 'new' && !mem.seen) && h.x > 70) rise(); else if (eyes.open < 1) setTimeout(() => openEyes(1.6), 280);
    },
    stop() { if (walkOn) leaveWalk(); for (const f of floors) f.drop?.(); game.panel(null); game.frame(null); game.audio.layer('calm', null); ring(false); },
    /** Only the machine that is not finished yet, and he stands beside it. What lives stays alive. */
    restart() {
      const open = { light: !mem.lamp && mem.light && 'light', tolls: !mem.bridge && mem.toll && 'tolls' }, which = open[mem.at?.text] || open.tolls || open.light;
      if (which) { F[which].clear(); keepText(mem, KEPT[which], F[which].text()); keep(); }
      restarted = which || (mem.at?.text ?? null);
    },
    update(dt, time, who) {
      room.update(dt, time, who);
      for (const f of floors) f.update(dt, time, who);
      enter(place()); gates();
      const f = area === 'turnstile' ? T : floorNow(), gap = near(granny, h, 8);
      if (!paper && f?.held && !f.inside(who.x, who.z, 3)) f.drop();   /* an arrow does not leave its machine */
      if (mem.met && !mem.pier && gap && post === 'pier' && near(granny, P.granny.pier, 1.2) && !talking && h.x < 0) tell(granny, PIER).then(() => { mem.pier = true; keep(); });
      if (area === 'turnstile' && !talking && lesson(mem)) {
        if (hands() === 3 && !past() && gap) sweep();
        else if (swept() && !mem.letters && railsSeen(mem) > 3 && gap) letters();
        else if (reading() && !walkOn) beginWalk();
        else if (task() === 'end' && gap) language();
      }
      if (area === 'light') { L.may({ arrows: !mem.lamp && !!L.told && !pulling, centre: null }); waited = mem.called && !mem.lamp && !talking && L.inside(who.x, who.z) ? waited + dt : 0; if (waited > (near(granny, h, 16) ? 0 : 3)) tellLight(); }
      if (area === 'tolls' && !paper && mem.wish && !mem.bridge) {
        const s = asked(B), n = B.near();
        const due = !acting && !talking && !B.held && saying !== idOf(s) && (mem.told && near(granny, h, 11) || B.inside(who.x, who.z));
        if ((waited = due ? waited + dt : 0) > (post === 'bar' && near(granny, payer, 3) ? 0 : 4)) askNext(s);   /* she is at the bar first, where the picture shows her, and then she speaks */
        /* Only the arrow that is asked for answers his E. */
        B.may({ arrows: !acting && !!mem.told && !!s.arrow && n?.join() === s.arrow.join(), centre: acting || !mem.told ? null : s.start ? 'start' : s.finals ? 'final' : null });
      }
      move();
      /* He goes down without a word to her. */
      if (mem.hill === 'new' && !lying && !talking && h.x < 73.5) { mem.hill = 'told'; mem.ran = true; keep(); }
      if (post === 'square' && granny.x > 30 && h.x < granny.x - 18) { const p = P.granny.square; post = null; granny.place(p.x, p.z, p.yaw, p.y); }
      /* From above only while there is something to be read or laid on the floor. */
      const busy = f && (f === T ? swept() && walked() < 6 && mem.turn !== 'later' : f === L ? !mem.lamp && !!mem.called : mem.wish && !mem.bridge);
      if (!pulling && linger > 0) linger -= dt;
      const hand = area === 'turnstile' && (swept() || sweep.on) && !reading() && walked() < 6 && h.x > P.bar.x - 2.2 && h.x < (frameOn === 'bar' ? 2.4 : 1) && Math.abs(h.z) < (frameOn === 'bar' ? 9.4 : 8);
      const on = paper ? 'paper' : shining ? null : f === B && busy && (acting || B.inside(who.x, who.z, frameOn === 'trial' ? 3 : 1.2) || trialOn) ? 'trial' : pulling || linger > 0 ? 'pull' : hand ? 'bar' : busy && f.inside(who.x, who.z, f === T && reading() ? 3.4 : frameOn === f.id ? 1.9 : .5) ? f.id : null;
      if (on !== frameOn) { frameOn = on; game.frame(typeof VIEWS[on] === 'function' ? VIEWS[on](document.documentElement.clientWidth, document.documentElement.clientHeight) : VIEWS[on] ?? (on ? f.frame : null), on === 'bar' ? 1.2 : .9); }
      /* What is written on a floor stays upright: if he has turned the picture and leaves it alone for a while, it comes back. */
      if (lens && on && on === f?.id) {
        const e = lens.matrixWorld.elements, yaw = Math.atan2(-e[8], -e[10]), off = Math.abs(Math.atan2(Math.sin(yaw - f.frame.yaw), Math.cos(yaw - f.frame.yaw)));
        calm = off > .2 && Math.abs(yaw - turned) < .004 ? calm + dt : 0; turned = yaw;
        if (calm > 1.4) { calm = 0; game.frame(f.frame, .7); }
      } else calm = 0;
      /* A book is heard before it is seen. */
      if ((glint -= dt) < 0) { glint = 4; for (const [id, p] of BOOKS) if (!hasBook(game, id) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); }
      if ((area === 'light' || area === 'tolls') && !trialOn && !paper) panelBuild();
      const g = goal(mem, Object.assign(now, { lying, area, lamp, speaks: talking ? speaker ?? 'nobody' : null, high: h.x > 27, bag: hasBag(), past: past(), away: h.x > 8 || h.x < -16 || Math.abs(h.z) > 14, told: !!L.told, asks: asking, acts: acting || pulling, waits: waited > 0, about: saying?.split(' ')[0], shut: shut(), touch: ui.dataset.hands === 'touch', film: shining ? 'light' : lowering ? 'bridge' : null,
        help, paper: paper?.goal ? asGoal(paper.goal) : null, floor: look(area ? F[area] : null) }));
      want = g.at; target.want = g.want ?? null; target.why = g.why ?? null; game.goal(g.text, target);
    },
    on: { insist() {} },
    /* for tools/play/coast.mjs */
    probe: { F, room, P, granny, get area() { return area; }, get lamp() { return lamp; }, get talking() { return talking; }, get acting() { return acting; }, get help() { return help; }, get paper() { return paper; }, get walkOn() { return walkOn; }, get post() { return post; }, get asks() { return { want: target.want, why: target.why }; } }
  };
  function asGoal(g) { return typeof g === 'string' ? { text: g, at: null } : g; }
}
