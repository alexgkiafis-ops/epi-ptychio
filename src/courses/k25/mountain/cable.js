/* The cable car (docs/script-mountain.md, «Το τελεφερίκ»). What hangs on the rope is a word: b a weight, a a cabin. What he hangs comes in at place 1 and pushes the others one place on, and at place 3, down here,
   stands the ladder. Two machines read it and two lamps say what they found: ΙΣΟΡΡΟΠΕΙ has a stack and works, ΣΚΑΛΑ lies under the dust. Three stations of the way as the header of index.js has them: they share the
   rope and the two drawings (rig). What there is to know without a picture is cable-text.js and check.js, the place is deck.js.

   How it goes, all of it from mem
     rope   Μήτσος says what hangs there (mem.mitsos 1). He hangs what he likes (mem.row), and whenever he stands still for a moment Μήτσος says what he sees. It balances, and nobody can get in (mem.even).
            Then a cabin stands at the ladder, it balances, and still one lamp is dark (mem.mitsos 2)
     rule   at the board over the crank he writes which words have a cabin at the ladder (mem.stairs). Is it wrong, the drawing coughs, and the shortest word it is wrong on hangs on the rope, until he writes on. Is it
            right, the dust flies away, and Μήτσος takes everything down (mem.lamp)
     both   he hangs again, and both machines read every letter. With the first cabin grandma tells of the two lanterns (mem.two), and when both lamps burn the door of the cabin opens (mem.both). The paper of
            Ελευθερία holds nobody
   What is told is told because of what hangs there and what mem says, not because of what has just been pressed: so whoever leaves in the middle of a sentence hears it again. */
import { createMany } from '../land/many.js';
import { createStacker } from '../land/stacker.js';
import { SIGNS, add, back, due, fits, lanterns, may, next, signs, sketch } from './cable-text.js';
import { rope as sees, stairs } from './check.js';
import { MOST } from './deck.js';
import { JUN26_2B } from './papers.js';
import { CARGO, GOAL, LADDER, keepText, settle } from './play.js';

const ANY = SIGNS[2], DUST = .8, lies = (w, h) => w > h && h < 480;   /* a phone on its side */

/* ================ The rope and the two drawings ================ */
const rigs = new WeakMap();
/** What the three stations have in common: made by whichever comes first. */
function rig(ctx) {
  if (rigs.has(ctx)) return rigs.get(ctx);
  const { game, mem, room, P, WHO, hero: h, lines: L, keep, did, tell, lay, near, busy, talking } = ctx, { rope, floors } = room, T = L.ROPE;
  /* No posts with ΝΑΙ and ΟΧΙ: what each of them says is the lamp over the rope that has its name. */
  const C = lay(createStacker(game, settle(CARGO, floors.cargo), { y: floors.cargo.y, pile: floors.cargo.pile, post: null }), 'cargo'), D = lay(createMany(game, settle(LADDER, floors.stairs), { y: floors.stairs.y, post: null, silent: true }), 'stairs');

  /* ---------- Pictures ---------- */
  /* All of them look north, so that the word is read from left to right on the rope as on the drawings, and place 3 is over the ladder. On a phone held flat what is said lies over the lower or the upper third, and
     the task over the upper edge. */
  const { rule } = room, x3 = rope.at(3).x, y = floors.cargo.y, { stairs: F } = floors, S = P.stand, stands = rule.z > F.z;   /* stands: the board stands on the planks before its drawing. Otherwise it hangs over the crank */
  /** from and at: [x, y over the planks, z]. across: metres that have to be seen from side to side, whatever the screen. */
  const seen = ([x, up, z], [ax, ay, az], across = 1) => ({ from: { x, y: y + up, z }, at: { x: ax, y: y + ay, z: az }, across }), tall = (w, h) => w < h, screens = (wide, upright, flat) => (w, h) => seen(...tall(w, h) ? upright : lies(w, h) ? flat : wide);
  const V = {
    /* the lamps, the rope, the three places, the machine with the stack and him, as long as the other drawing lies under its dust, and then with both */
    one: (w, h) => tall(w, h) || lies(w, h) ? screens(null, [[S.x - 7.8, 24, 16.6], [S.x - 7.8, 0, 4.6]], [[S.x - 6.8, 11.3, 18], [S.x - 6.8, 1.9, 3.4]])(w, h) : rope.frame,
    both: screens([[S.x - 7.4, 15, 22.6], [S.x - 7.4, 1, 5]], [[S.x - 7.8, 24, 16.6], [S.x - 7.8, 0, 4.6]], [[S.x - 7.2, 15, 21.6], [S.x - 7.2, .9, 4.6]]),
    /* the three places under the rope, with the ladder at the third, and a fourth thing if there is one */
    places: screens([[x3 + 1.6, 7, 12.5], [x3 + 1.6, 2.2, 1]], [[x3 + 1.6, 11, 12], [x3 + 1.6, .6, 1.6]], [[x3 + 1.6, 7, 14], [x3 + 1.6, 2, 1]]),
    /* the drawing of the ladder, under its dust or not */
    ladder: screens([[F.x, 9, F.z + 9.5], [F.x, -.2, F.z + .2], 16], [[F.x, 9, F.z + 9.5], [F.x, 1, F.z + .2], 16], [[F.x, 9, F.z + 9.5], [F.x, .4, F.z + .2], 16]),
    /* its board, and behind it, or beside it, the three places it speaks of */
    board: stands ? screens([[rule.x + .7, 8, rule.z + 8.5], [rule.x + .7, 2.6, rule.z - 4]], [[rule.x + .4, 13, rule.z + 7], [rule.x + .4, 0, rule.z - 4]], [[rule.x + .8, 9, rule.z + 9], [rule.x + .8, 2.9, rule.z - 4]])
      : screens([[rule.x - 5.4, 6.4, rule.z + 9.8], [rule.x - 4.3, 2.3, rule.z]], [[rule.x - 5, 12.5, rule.z + 11], [rule.x - 4.4, 1.2, rule.z + .6]], [[rule.x - 5.4, 6.2, rule.z + 9.6], [rule.x - 4.2, 2.6, rule.z]]),
    /* the two shelves with their letters */
    shelves: screens([[S.x, 4.8, S.z + 5.6], [S.x, 1.2, S.z - 2]], [[S.x, 6, S.z + 7], [S.x, 2, S.z - 2], 10], [[S.x, 4.8, S.z + 5.6], [S.x, 1.2, S.z - 2]]),
    mitsos: screens([[P.mitsos.x - 2.6, 2.3, P.mitsos.z + 4.4], [P.mitsos.x, 1, P.mitsos.z]], [[P.mitsos.x - 2.6, 2.3, P.mitsos.z + 4.4], [P.mitsos.x, 1.4, P.mitsos.z]], [[P.mitsos.x - 2.6, 2.3, P.mitsos.z + 4.4], [P.mitsos.x, 1, P.mitsos.z]])
  };
  const all = () => mem.lamp ? V.both : V.one;

  /* ---------- What he hangs, and what the machines read ---------- */
  let visit = {}, read = '', moving = 0, rolls = null;   /* visit: another one each time he comes in, and what was still on its way before counts for nothing. read: the word that both machines have read. moving: so much is on its way. rolls: the lanterns of the ladder */
  let quiet = 0, asks = false, last = null, evens = 0, tells = false;   /* quiet: so many seconds he has stood still, and so has everything else. asks: Μήτσος has not said yet what he sees. last: what he said last. evens: so often it has balanced, and nobody could get in. tells: a station tells something, and nothing is hung meanwhile */
  const now = () => sees(rope.row, !!mem.lamp), works = () => mem.mitsos === 1 || !!mem.lamp && !mem.both;   /* works: he may hang something */
  /** The lanterns of the ladder go along the arrows of the last letter: what is before it is there at once. */
  function lights(back) {
    const word = read, mine = rolls = {}; let n = 0;
    if (!mem.lamp) return;
    D.shine(null); if (back || !word) return void D.lamps(lanterns(word));
    D.hurry(); return D.run(word, { fast: () => rolls !== mine || n !== word.length - 1, each() { n++; } }).then(r => { if (rolls !== mine) return; if (r.yes) D.shine(r.way); else D.lamps(r.lights); });
  }
  const shine = () => { const { balance, stairs: ladder } = sees(read, !!mem.lamp); for (const [name, yes] of [['balance', balance], ['stairs', ladder]]) if (shown[name] !== yes) { shown[name] = yes; room.lamp(name, yes); } }, shown = {};
  /** As soon as it hangs there both machines read it, and then the lamps say what they found. */
  async function reads(letter) {
    const mine = visit; read = letter ? read + letter : read.slice(0, -1);
    const word = read, rolled = lights(!letter); await Promise.all([letter ? C.feed(letter) : C.unfeed(), rolled]);
    if (word !== read || mine !== visit) return;
    shine(); const { row, balance } = sees(read, !!mem.lamp);
    if (balance && read && read === rope.row && !mem.even && mem.mitsos === 1 && row !== 'ready') did('even');
  }
  /** letter: from its shelf to place 1. Without one the last thing goes back. */
  function hang(letter) {
    const { row } = rope; if (letter ? row.length >= MOST : !row) { game.sound('stuck', { x: h.x, z: h.z }); if (letter && !talking()) { asks = false; tell('mitsos', T.full); } return Promise.resolve(); }
    const done = letter ? rope.hang(letter) : rope.off(); keepText(mem, 'row', rope.row); keep();
    const mine = visit; quiet = 0; asks = true; moving++;
    return done.then(() => mine === visit && reads(letter)).then(() => { if (mine === visit) moving--; });
  }
  /** A word that he has not hung himself: it is there at once, but for its last letter, which comes in at place 1 like any other. null: what he has hung is back. */
  async function tries(word) {
    const mine = visit, all = word ?? mem.row?.text ?? ''; read = word ? all.slice(0, -1) : all; rope.put(read); C.put(read); shine();
    if (word) { await rope.hang(word.at(-1)); if (mine === visit && rope.row === word) await reads(word.at(-1)); }
  }
  /** All of it goes back, one after the other. */
  async function clears() { const mine = visit; asks = false; while (rope.row && mine === visit) { await rope.off({ fast: true }); if (mine === visit) reads(''); } }

  /* ---------- What Μήτσος sees ---------- */
  const up = () => h.y > y - 3;   /* he is on the deck */
  async function says(row = now().row) {
    const ladder = row === 'short' || row === 'weightAtLadder';   /* it balances, and nobody can get in: one sees it from near */
    asks = false; last = row; await tell('mitsos', T.sees[row], { shows: [ladder ? V.places : null] });
    if (!ladder || now().row !== row) return;
    evens++; const help = mem.lamp ? evens > 1 && L.BOTH.help : T.help[Math.min(evens, 3) - 2]; if (help) await tell('granny', help);
  }
  /** When he stands still for a moment. Not the same thing twice in a row, unless he has asked for it. */
  function watches(dt, who) {
    quiet = moving || who.moving || talking() || busy() || !up() ? 0 : quiet + dt;
    if (!asks || !works() || tells || quiet < 2) return;
    const { row } = now(); if (row === 'ready' || row === 'both') return;   /* the station has its own for these */
    if (row === last) asks = false; else says(row);
  }

  /* ---------- Where he does it ---------- */
  let at = false;   /* he is at the shelves. A little further out than in, so that nobody stands on the line */
  const spots = [['shelf-b', P.shelfB, 'Κρέμασε', 'Βαρίδι b', 'b'], ['shelf-a', P.shelfA, 'Κρέμασε', 'Καμπίνα a', 'a'], ['unhook', P.unhook, 'Ξεκρέμασε', 'Το τελευταίο', '']].map(([id, p, verb, title, letter]) => ({
    id, get x() { return p.x; }, get z() { return p.z; }, y, w: .5, d: .3, reach: 1.7, verb, title, when: () => !tells && (works() ? !!letter || !!rope.row : !!letter && me.early()), do() { if (works()) hang(letter); else me.hello?.(true); }
  }));
  /* A finger, or the mouse, on a shelf or on the lever means its handle, and he goes there. One looks down on them from the south, so what is meant stands somewhere on the line from the camera to the ground that is
     hit behind it. Metres from the stand: [x0, x1, z0, z1, how high]. */
  const reach = [[spots[0], -5.2, -.9, -3.2, -.4, 3.4], [spots[1], .9, 6.4, -3.2, -.4, 4.2], [spots[2], -.9, .9, -1.8, -.4, 2]], ground = C.spots.find(s => s.ground).ground, { pointed } = ground;
  ground.pointed = (px, pz) => {
    const e = game.view.camera.position; let best = null, first = 1;
    for (const [spot, x0, x1, z0, z1, up] of reach) {
      let from = 0, to = 1; for (const [a, b, low, high] of [[e.x, px, S.x + x0, S.x + x1], [e.y, y, y, y + up], [e.z, pz, S.z + z0, S.z + z1]]) { const d = b - a || 1e-9, [t0, t1] = [(low - a) / d, (high - a) / d].sort((m, n) => m - n); from = Math.max(from, t0); to = Math.min(to, t1); }
      if (from < to && from < first) { first = from; best = spot; }
    }
    return best?.when() ? { x: best.x, z: best.z + .75, spots: [best] } : pointed(px, pz);
  };
  const me = {
    C, D, V, all, stands, hang, tries, clears, says, said() { asks = false; }, watches, now, up, works, lights, shine,
    get row() { return rope.row; }, get read() { return read; }, get still() { return !moving; }, clearing: false,   /* clearing: Μήτσος goes to the lever and takes everything down */ get tells() { return tells; }, set tells(v) { tells = v; }, get evens() { return evens; },
    /** Whoever tries it before he has heard anything is told. */
    hello: null, early: () => !mem.mitsos && !!me.hello,
    spots,
    get mark() { const what = next(rope.row, !!mem.even); return what ? P[what] : null; },
    view: () => { at = up() && near(h, P.stand, at ? 4.4 : 2.6); return at || moving ? all() : null; },
    load() {
      visit = {}; moving = quiet = evens = 0; rolls = last = null; asks = tells = me.clearing = false; read = rope.row; for (const k in shown) delete shown[k];
      C.put(read); shine(); D.sand(mem.lamp ? 0 : DUST); D.show({ plates: 'letter' }); D.shine(null); if (mem.lamp) D.lamps(lanterns(read)); else D.lamps(null);
    }
  };
  rigs.set(ctx, me);
  return me;
}

/* ================ Until a cabin stands at the ladder, it balances, and still one lamp is dark ================ */
export function createRope(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: L, did, tell, near, busy, talking } = ctx, R = rig(ctx), T = L.ROPE;
  let greets = false, line = 0, since = 0;   /* which line of «ready» is there, and since when */
  /** early: he has gone to the shelves first, and one sees who calls him there. */
  function hello(early = false) {
    if (greets || mem.mitsos) return;
    greets = true; tell('mitsos', T.hello, { shows: [early ? R.V.mitsos : null, early ? R.V.mitsos : null, R.V.shelves, R.V.one] }).then(() => { greets = false; if (R.up()) did('mitsos', 1); });
  }
  R.hello = hello;
  /** It balances, a cabin stands at the ladder, and nothing starts: now he hears why, and sees the other drawing. */
  function ready() { R.said(); R.tells = true; line = 0; tell('mitsos', [T.sees.ready, ...T.why], { between: i => { line = i; since = game.time; } }).then(() => { R.tells = false; if (R.now().row === 'ready') did('mitsos', 2); }); }
  /** The corners on the way up, so that the arrow does not stand over a cliff. */
  const climb = () => { const { stairsFoot, stairsTop, stairs2Foot, stairs2Top } = P, flat = Math.abs(h.y - (h.y < 5 ? 0 : stairsTop.y)) < .3, [foot, top] = h.y < stairsTop.y - .3 ? [stairsFoot, stairsTop] : [stairs2Foot, stairs2Top]; return flat && !near(h, foot, 3) ? foot : top; };
  return {
    goal: now => GOAL.rope(mem, { ...now, far: !mem.mitsos && !R.up(), mark: !R.up() ? climb() : mem.mitsos ? R.mark : null }),
    talk: { mitsos() { if (!mem.mitsos) hello(); else if (R.row && !R.tells) R.says(); else return void tell('mitsos', T.again); } },
    view: () => R.tells ? line < 2 ? R.V.one : game.time - since < 2.2 ? R.V.ladder : R.V.board : mem.mitsos || greets ? R.view() : null,
    spots: R.spots,
    update(dt, time, who, mine) {
      if (!mine) return;
      if (!mem.mitsos) { if (!greets && !busy() && !talking() && R.up() && near(h, WHO.mitsos, 4)) hello(); return; }
      if (!R.tells && R.still && !busy() && !talking() && R.up() && R.now().row === 'ready') ready();
      R.watches(dt, who);
    },
    load() { greets = false; R.load(); },
    begun: () => !!mem.mitsos && !!R.row, restart() { keepText(mem, 'row', ''); room.rope.put(''); R.load(); },
    probe: R
  };
}

/* ================ The board over the crank ================ */
const KEYS = { KeyA: 'a', KeyB: 'b', KeyU: ANY, Digit9: ANY, Digit8: '*', NumpadMultiply: '*' }, SHOWN = { a: 'KeyA', b: 'KeyB', [ANY]: 'KeyU', '*': 'Digit8' };
export function createRule(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: L, keep, did, tell, act, film, near, wrong, panel, busy, talking } = ctx, R = rig(ctx), T = L.RULE, { rule } = room;
  let text = '', fault = null, told = false, asking = false, writing = false, sending = false, right = false, mine = false;   /* fault: the word it is wrong on */
  const together = () => (mem.fails?.ladder ?? 0) > 2;   /* from the third time on grandma does it with him, and the sign that comes next blinks */

  /* ---------- What stands on the board ---------- */
  const board = game.writing({ at: { x: rule.x, y: rule.y, z: rule.z }, face: rule.face, tilt: rule.tilt ?? 0, w: rule.w, h: rule.h, draw: () => {} });
  function writes() {
    if (!mem.lamp && mem.mitsos !== 2) return void board.draw(() => {});
    board.draw(pen => {
      const low = fault === null ? rule.h / 2 : rule.h * .33; pen.text(text || '…', rule.w / 2, low, { size: fault === null ? .72 : .56, wide: rule.w - .3, ink: right ? '#ffd21f' : '#fff6e2' });
      if (fault !== null) pen.text(fault || 'ε', rule.w / 2, rule.h * .78, { size: .46, wide: rule.w - .3, ink: '#ffb39c' });
    });
  }
  const desk = createDesk(ctx, { type, erase, send, leave: () => leaves() });
  const draws = () => { desk.write({ text, word: fault, busy: sending, next: together() && !sending ? due(text) : null }); };
  function changes(t) { text = t; fault = null; keepText(mem, 'stairs', text); keep(); writes(); draws(); }
  function type(sign) { if (!writing || sending || talking()) return; if (!may(text, sign)) return void game.sound('stuck', P.rule); game.sound('mark', P.rule); changes(add(text, sign)); }
  function erase() { if (!writing || sending || talking() || !text) return; game.sound('unmark', P.rule); changes(back(text)); }

  /* ---------- He writes ---------- */
  async function hello() {
    if (told || text || asking) return;
    asking = true; for (let t = 0; t < 4 && !near(WHO.granny, h, 7); t += .2) await ctx.pause(.2);
    await tell('granny', T.hello, { shows: [null, R.V.places, null], still: () => near(h, P.rule, 9) }); asking = false; if (near(h, P.rule, 9)) told = true;
  }
  async function opens() {
    if (writing || asking || busy()) return;
    if (!told && !text) await hello();
    if (writing || busy() || mem.lamp || !near(h, P.rule, 3)) return;
    writing = true; draws(); panel('ladder', () => desk.element);
    const up = () => { if (sending) return; leaves(); return false; }, go = () => talking() ? false : send();
    game.keys({ ...Object.fromEntries(Object.entries(KEYS).map(([k, s]) => [k, () => type(s)])), Backspace: erase, Delete: erase, KeyX: erase, KeyE: go, Enter: go, KeyQ: () => leaves(), KeyW: up, KeyS: up, KeyD: up, ArrowUp: up, ArrowDown: up, ArrowLeft: up, ArrowRight: up });
    if (!near(h, P.rule, .3)) await game.scene('to the board', s => s.walk(h, P.rule.x, P.rule.z), { free: true });
    if (writing) { h.face(P.rule.x, P.rule.z - 2); h.freeze('calm'); }
  }
  function leaves(over = false) { if (!writing || sending && !over) return; writing = false; h.freeze(false); game.keys(null); panel(null); }

  function send() {
    if (!writing || sending || busy()) return;
    const { ok, row, word } = stairs(text), read = ok || word !== null;
    sending = true; draws();
    act(ok ? { ...L.GOALS.rule.write } : null, async s => {
      if (ok) return void await wakes(s);
      panel('ladder', () => desk.element);
      if (!read) { game.sound('stuck', P.rule); await tell('mitsos', T.wrong[row]); return; }
      const n = wrong('ladder'), says = [T.wrong[row]].flat(); game.lost(['regex-write'], { spot: 'ladder' });
      await coughs(s); fault = word; writes(); draws(); R.tries(word);
      await tell('mitsos', says, { shows: says.map(() => R.V.places) }); R.tries(null);
      if (n > 1) await tell('granny', T.help[n > 2 ? 'third' : 'second']);
    }, R.V.board).then(() => { sending = false; if (writing) { draws(); panel('ladder', () => desk.element); } });
  }
  /** It wakes for a moment, its lamp flickers, and the dust comes down again. */
  async function coughs(s) {
    game.sound('stuck', { x: room.floors.stairs.x, z: room.floors.stairs.z });
    for (let i = 0, n = 14; i <= n; i++) { const k = i / n; R.D.sand(DUST - .4 * Math.sin(Math.PI * k)); room.lamp('stairs', i < n && (i % 5 === 1 || i % 5 === 2)); if (!s.skipped) await s.wait(.07); }
    R.D.sand(DUST); room.lamp('stairs', false);
  }
  /** Right: the dust flies away, and as this machine has read nothing yet, Μήτσος takes everything down again. */
  async function wakes(s) {
    const tries = mem.fails?.ladder ?? 0;
    right = true; writes(); leaves(true); keepText(mem, 'row', ''); did('lamp'); R.clearing = stood === true;
    game.won(['regex-write'], { spot: 'ladder', hard: tries ? 1 : 2 });
    const { from, at, across } = R.V.ladder(innerWidth, innerHeight); game.sound('works', { x: room.floors.stairs.x, z: room.floors.stairs.z });
    await film(s, [{ from, at, across, secs: .8, hold: 2, each: k => { R.D.sand(DUST * Math.max(0, 1 - k / .7)); if (k > .75) R.D.lamps(lanterns('')); } }]); R.D.sand(0); R.D.lamps(lanterns(''));
    const off = R.clears(); await tell(null, T.done, { shows: T.done.map(() => R.V.both) }); await off; R.shine(); R.clearing = false;
  }

  /* Does the board stand far from his crate, Μήτσος gets up and comes along: he has something to say to what is written there. stood: 'up', he is just getting up */
  const beside = { x: rule.x + rule.w / 2 + .9, y: P.rule.y, z: P.rule.z - .1, yaw: Math.PI + .6 }; let stood = false;
  return {
    goal: now => GOAL.rule(mem, { ...now, there: writing || near(h, P.rule, 3), mark: null }),
    people: () => ({ granny: P.granny.rule, ...stood === true && { mitsos: beside } }),
    view: () => writing || sending ? R.V.board : null,
    spots: [{ id: 'ladder-board', x: P.rule.x, y: P.rule.y, z: P.rule.z - .5, w: 2, d: .4, reach: 1.4, verb: 'Γράψε', title: 'Πίνακας της σκάλας', when: () => mine && !writing && !asking && !sending, do: () => { opens(); } }],
    update(dt, time, who, turn) {
      if (turn && !mine) writes();
      mine = turn; if (!mine) return;
      if (R.stands && !stood && !talking()) { stood = 'up'; ctx.hops('mitsos', P.mitsos.foot).then(() => { stood = true; }); }
      if (!told && !text && !asking && !busy() && !talking() && near(h, P.rule, 2.6)) hello();
    },
    load() {
      leaves(true); sending = asking = told = mine = false; fault = null; right = !!mem.lamp; text = fits(mem.stairs?.text); stood = R.stands && mem.mitsos === 2 && !mem.lamp;
      R.load(); writes(); draws();
    },
    begun: () => !!text, restart() { changes(''); },
    stop() { leaves(true); },
    probe: { desk, type, erase, send, get text() { return text; }, get writing() { return writing; }, get sending() { return sending; }, get fault() { return fault; } }
  };
}

/** What cable-text.js draws, for the screen. */
const drawing = ({ w, h, shapes, letters }) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${shapes.map(({ d, fill, ink, line = .05, dash, open }) => `<path d="M${d.map(p => p.join(' ')).join('L')}${open ? '' : 'Z'}" fill="${fill ?? 'none'}"${ink ? ` stroke="${ink}" stroke-width="${line}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''}/>`).join('')}${letters.map(({ text, x, y, size, ink }) => `<text x="${x}" y="${y + size * .33}" font-size="${size * 1.35}" fill="${ink}">${text}</text>`).join('')}</svg>`;

/* ---------- What hangs on the screen while he writes ---------- */
/* The line has room for the right answer, under it for the word it is wrong on, and beside it for the picture of the rope, so that nothing moves while he types. While it is being read the buttons are gone:
   one looks at the rope. With a finger: held upright all of it is down by the thumbs, on its side the signs are under the left one and the rest under the right. */
const STYLE = `.ladder{display:flex;flex-wrap:wrap;justify-content:center;align-items:stretch;gap:.4rem}
.ladder .line{align-items:center;gap:.6rem;width:28rem;max-width:100%;height:5.8rem;padding:.2rem .4rem .2rem .8rem}
.ladder .line>div:first-child{flex:1;min-width:0}
.ladder .line b{display:block;font:700 1.95rem/1.1 var(--big);word-spacing:-.12em}
.ladder .line.long b{font-size:1.4rem}
.ladder .line b::after{content:'';display:inline-block;width:.1em;height:.8em;margin-left:.12em;background:var(--yellow);vertical-align:-.08em;animation:caret 1s steps(2,start) infinite}
@keyframes caret{50%{opacity:0}}
.ladder .line p{margin:.15rem 0 0;min-height:1.05em;color:#ffb39c;font:700 1.5rem/1 var(--big);letter-spacing:.04em}
.ladder .rope{flex:none;height:5.1rem}.ladder .rope svg{display:block;height:100%}.ladder .rope text{font-family:var(--big);font-weight:700;text-anchor:middle}
.ladder .rows{display:flex;gap:.7rem;justify-content:center;align-items:stretch;transition:opacity .15s}
.ladder.busy .rows{opacity:0;visibility:hidden}
.ladder :is(.signs,.acts){display:flex;gap:.35rem}
#ui .ladder .signs .press{flex-direction:column;justify-content:center;gap:0;min-width:3.6rem;padding:.15rem .6rem .3rem}
#ui .ladder .signs span{font:700 1.8rem/1 var(--big);white-space:nowrap}#ui .ladder .signs small{color:var(--dim);font:600 .82rem/1.1 Commissioner,system-ui,sans-serif;white-space:nowrap}
#ui .ladder .press.next{border-color:var(--yellow);background:var(--yellow);color:var(--ink);animation:nextsign 1s steps(2,start) infinite}#ui .ladder .press.next small{color:inherit}
@keyframes nextsign{50%{background:var(--ink);color:var(--cream)}}
#ui .ladder .press.main:not(:disabled){border-color:var(--yellow)}
@media(max-aspect-ratio:1/1){[data-hands=touch] .panel:has(.ladder){top:auto;bottom:max(12px,env(safe-area-inset-bottom) + 8px)}[data-hands=touch] .ladder{flex-direction:column;flex-wrap:nowrap;width:calc(100vw - 2*var(--l) - 4px)}[data-hands=touch] .ladder .line{width:100%;height:5.4rem}
[data-hands=touch] .ladder .rows{flex-direction:column;gap:6px;width:100%}[data-hands=touch] .ladder :is(.signs,.acts){width:100%;gap:6px}#ui[data-hands=touch] .ladder .press{flex:1 1 auto;justify-content:center;min-width:0;padding-inline:.4rem}}
@media(max-height:480px){[data-hands=touch] .panel:has(.ladder){top:0;bottom:0;padding:0}[data-hands=touch] .ladder{position:absolute;inset:0;display:block}
[data-hands=touch] .ladder .line{position:absolute;left:50%;top:calc(var(--t) + var(--row,0px));width:min(26rem,calc(100% - var(--l) - var(--r) - 8rem));height:4.3rem;transform:translateX(-50%)}[data-hands=touch] .ladder .line b{font-size:1.5rem}[data-hands=touch] .ladder .line p{font-size:1.2rem}[data-hands=touch] .ladder .rope{height:3.8rem}
[data-hands=touch] .ladder .signs{position:absolute;left:var(--l);bottom:var(--b);display:grid;grid-template-columns:repeat(2,auto);gap:6px}[data-hands=touch] .ladder .acts{position:absolute;right:var(--r);bottom:var(--b);flex-direction:column;gap:6px}#ui[data-hands=touch] .ladder .signs .press{min-width:58px;padding-inline:.5rem}}`;
function createDesk({ button, lines: L }, { type, erase, send, leave }) {
  const el = (tag, name, ...inside) => { const e = document.createElement(tag); e.className = name; e.append(...inside); return e; }, style = document.createElement('style'); style.textContent = STYLE;
  const written = el('b', ''), wrong = el('p', ''), rope = el('div', 'rope'), line = el('div', 'piece word line', el('div', '', written, wrong), rope); wrong.setAttribute('role', 'status');
  const tiles = SIGNS.map(s => { const b = button(s === '*' ? '∗' : s, () => type(s), { key: SHOWN[s] }), means = L.RULE.signs[s]; if (means) b.append(el('small', '', means)); return b; });
  const last = button('Σβήσε ένα', erase, { key: 'KeyX' }), go = button('Δώσ’ το στη μηχανή', send, { key: 'KeyE' }), up = button('Άφησέ το', leave, { key: 'KeyQ' }); go.classList.add('main'); delete up.dataset.key;   /* otherwise ui.js would put it where E is */
  const element = el('div', 'ladder', style, line, el('div', 'rows', el('div', 'signs', ...tiles), el('div', 'acts', last, go, up)));
  let drawn;
  return {
    element,
    write({ text, word, busy, next: hint }) {
      written.textContent = text; wrong.textContent = word === null ? '' : word || 'ε'; line.classList.toggle('long', signs(text).length > 6); line.dataset.look = word === null ? '' : 'bad'; element.classList.toggle('busy', busy);
      if (drawn !== word) { drawn = word; rope.innerHTML = drawing(sketch(word)); }
      tiles.forEach((b, i) => { b.disabled = busy || !may(text, SIGNS[i]); b.classList.toggle('next', hint === SIGNS[i]); }); last.disabled = busy || !text; last.classList.toggle('next', hint === 'back'); go.disabled = up.disabled = busy; go.classList.toggle('next', hint === 'send');
    }
  };
}

/* ================ The same rope, and both machines read it ================ */
export function createBoth(ctx) {
  const { game, mem, room, P, lines: L, did, tell, act, exam, busy, talking } = ctx, R = rig(ctx), T = L.BOTH;
  const lever = { x: P.unhook.x, y: P.stand.y, z: P.unhook.z + .8, yaw: Math.PI };
  /** The first cabin hangs there, and one lantern has become two: once. */
  function two() { R.tells = true; tell('granny', T.two, { shows: T.two.map(() => R.V.ladder) }).then(() => { R.tells = false; did('two'); }); }
  /** Both lamps burn: the door of the cabin opens. */
  function opens() {
    R.tells = true;
    act({ ...L.GOALS.both.hang }, async s => {
      game.sound('yes', P.ladder); game.audio.layer('cable', 1, 4); await s.wait(.4);
      await tell('mitsos', L.ROPE.sees.both); room.rope.door(true); did('both'); game.won(['cf-meets-regular'], { spot: 'rope', hard: 1 }); await s.wait(.7);
      await tell('granny', T.done);
    }, R.V.both).then(() => { R.tells = false; });
  }
  return {
    goal: now => GOAL.both(mem, { ...now, mark: mem.both ? null : R.mark }),
    talk: {
      mitsos() { if (mem.both) return false; if (R.row) R.says(); else tell('mitsos', L.ROPE.again); },
      eleftheria() { if (!mem.both) return false; exam('eleftheria', JUN26_2B, { give: T.paper, after: T.written, award: 'june-2b', seat: 'free', skills: ['exam-closure-answer', 'cf-meets-regular'], view: beside }); }
    },
    people: () => R.clearing ? { mitsos: lever } : {},
    view: () => mem.both ? null : R.view(),
    update(dt, time, who, mine) {
      if (!mine || mem.both) return;
      if (!R.tells && !busy() && !talking() && R.up()) { if (R.still && R.now().row === 'both') opens(); else if (!mem.two && R.read.includes('a')) two(); }
      R.watches(dt, who);
    },
    load() { R.load(); },
    begun: () => !mem.both && !!R.row, restart() { keepText(mem, 'row', ''); room.rope.put(''); R.load(); },
    probe: R
  };
  /** Beside her paper: the ladder with its cabin, and the two lamps. */
  function beside(w, h) { const { from, at, across } = R.V.both(w, h), off = w > h && h > 480 ? 9 : 0; return { from: { ...from, x: from.x + off }, at: { ...at, x: at.x + off }, across }; }
}
