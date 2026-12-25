/* The yard of the station (docs/script-mountain.md, «Ο σταθμός»): the wagonette stands in the only opening and leaves only when the three sacks that are still on the train are in it. A stack machine takes them
   from the train, one on top of the other, and puts them into the wagonette. Two go in, and the word that fooled the silo does not fool this one. Then the last one: ΝΑΙ, the way out is open, and the driver
   has the letter for Δέσπω. A station of the way as the header of index.js has them. The machine is land/stacker.js, its pile, the wagonette and the board are the yard's (yard.js), every word is lines.PILE.

   How it goes, and all of it follows from mem
     blocked       he stands before the wagonette, or pushes against it, or steps on the drawing first: the driver says what it waits for
     sacks         0 to 3 are down. Until then the arrow b is shut, and from then on the arrow a. The same goes for every way he comes here
     fooled        he has ended the word with a sack left on the pile: ΟΧΙ. He goes on from where he stands
     cart          ΝΑΙ. It is written down the moment it is said: whoever closes the page while the wagonette rolls finds it at the ravine
     hoist         { n, text } his word, letter by letter, so that whoever comes back finds the pile as he left it: 'aaab', and two sacks lie there. Without it: as many a as sacks, and bb if it was fooled */
import { createStacker } from '../land/stacker.js';
import { GOAL, HOIST, keepText, settle } from './play.js';

const ALL = 3, TURN = 1.15;   /* the sacks that are on the train · so long a cell of a plate is lit while somebody speaks of it */
const DOWN = 0, FIRST = 1, NEXT = 2;   /* the arrows of HOIST: a, the first b, every b after it */
const many = (w, l) => [...w].filter(c => c === l).length;

export function createPile(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { PILE: T, IDLE, GOALS }, views, keep, did, tell, act, film, lay, on, near, wrong, panel, button, busy, talking, sides, walks, pause } = ctx, floor = room.floors.hoist, SAY = T.wrong;
  let mine = false, visit = 0, told = false, taught = false, hello = false, no = false, left = false;   /* told: the driver is saying it now. taught: she has said how it is read. no: it has just said ΟΧΙ. left: the wagonette left on this visit */

  /* ================ The sacks ================ */
  /* The machine moves the pile of the yard. A sack needs longer than he does: moves is kept when all of them lie where they belong. */
  let moves = Promise.resolve(); const goes = p => { moves = Promise.all([moves, p]); }, rest = f => { const v = visit; moves.then(() => { if (v === visit) f(); }); };
  const pile = Object.create(room.pile, {
    push: { value(sign, o) { if (o?.back || room.pile.full) return room.pile.push(sign, o); goes(room.sacks.down()); return true; } },
    pop: { value(o) { const { top } = room.pile; if (o?.back || top === null) return room.pile.pop(o); goes(room.sacks.load()); return top; } }
  });

  /* ================ The machine ================ */
  const M = lay(createStacker(game, settle(HOIST, floor), { y: floor.y, pile, post: null, see: floor.see, legend: true, on: { press, step, shut, wrong: refused, end: ended } }), 'hoist');
  /** His word as the memory has it. */
  function so() { const n = mem.sacks ?? 0, w = mem.hoist?.text ?? ''; return /^a*b*$/.test(w) && many(w, 'a') === n && (n === ALL || !w.includes('b')) ? w : 'a'.repeat(n) + (mem.fooled ? 'bb' : ''); }
  const word = () => M.reading?.word ?? so(), loaded = () => many(word(), 'b'), all = () => (mem.sacks ?? 0) >= ALL, may = () => M.may({ shut: all() ? [['q_0', 'a']] : [['q_0', 'b']] });
  /** Everything as this word has left it, at once. */
  function put(w) { const a = many(w, 'a'), b = many(w, 'b'); room.sacks.put({ wagon: ALL - a, pile: a - b, cart: 4 + b }); moves = Promise.resolve(); no = false; room.board.yard(null); may(); M.walk(null, { begun: w }); }

  function press() { room.board.yard(null); if (no && loaded() && !mem.fooled) did('fooled'); no = false; }
  function step({ read, word: w }) {
    const n = many(w, 'a'), out = many(w, 'b');
    keepText(mem, 'hoist', w); if (read === 'a' && n > (mem.sacks ?? 0)) mem.sacks = n; keep(); may();
    if (read === 'a' && n === 1) rest(() => says(T.first, DOWN, () => !loaded()));
    if (read === 'a' && n === ALL) rest(() => tell('granny', T.three, { still: () => mine && !mem.fooled && !no && loaded() < 2 }));
    if (read === 'b' && out === 1) rest(() => says(T.loaded, FIRST, () => mine && !no && loaded() > 0));
  }
  /** She reads out what is written on this arrow, one cell after the other, and then the one thing in it that is new. */
  function says([reads, more], arrow, still) { tell('granny', [reads, more], { still, between(i) { if (!i) return lights(arrow); if (arrow === DOWN) lights(arrow, 1); else { lights(null); M.hint({ pile: true }); } } }).then(() => { lights(null); M.hint(null); }); }
  let cell = null;   /* { arrow, only, t }: the cells that are lit one after the other, or one of them */
  function lights(arrow, only = null) { cell = arrow === null ? null : { arrow, only, t: 0 }; if (!cell) M.cell(null); }

  /* ---------- What does not count ---------- */
  function fails(row) { if (wrong(`pile ${row}`) === 1) game.lost(['run-stack-machine'], { spot: 'pile' }); }
  const hint = line => { if (!talking() && !busy()) tell('granny', line); };
  function shut({ arrow }) { const row = arrow.read === 'b' ? 'early' : 'fourth'; wrong(`pile ${row}`); hint(SAY[row]); }
  function refused({ kind, arrow, at }) {
    if (kind === 'stack') { fails('emptyPile'); return hint(SAY.emptyPile); }
    if (kind !== 'away' || at === arrow.from) return;
    if (arrow.read === 'a') { fails('back'); return hint(SAY.back); }   /* he is in the second circle, and wants another sack */
    hint(all() ? IDLE.load : SAY.early);
  }

  /* ---------- «Τέλος λέξης» ---------- */
  function ended({ yes }) {
    const n = loaded(); room.board.yard(yes); no = !yes;
    if (yes) return leaves();
    if (!n) { fails('none'); return void tell('granny', SAY.none, { still: () => no && !loaded() }); }
    if (mem.fooled) return hint(IDLE.load);
    M.hint({ pile: true }); tell('granny', T.found).then(() => { M.hint(null); if (mine) did('fooled'); });
  }
  /** ΝΑΙ: the wagonette leaves, and the way out is open. */
  function leaves() {
    const clean = !Object.keys(mem.fails ?? {}).some(k => k.startsWith('pile')), v = visit;
    left = true;
    act({ ...GOALS.pile.out }, async s => {
      if (!mem.fooled) mem.fooled = true;
      did('cart'); await s.wait(.6); await moves;
      room.cart.go('edge');
      await s.wait(4);
      await tell('granny', T.done, { shows: [M, M] });
    }, views.gate).then(() => { if (v === visit) M.rest(); });
    game.won(['run-stack-machine'], { spot: 'pile', hard: clean ? 1 : .5 });
  }

  /* ================ The driver ================ */
  function blocked(drawing) {
    told = true;
    (drawing ? tell('driver', T.gate.slice(1).map(l => l[1]), { shows: [views.gate, null] }) : tell(null, T.gate, { shows: [null, null, M] })).then(() => { told = false; if (!mem.blocked) did('blocked'); });
  }

  /* ================ What is on the screen ================ */
  const ends = button(T.end, () => M.end(), { key: 'KeyT' });
  function hang(here) {
    const R = M.reading; if (!here || !R || mem.cart) return panel(null);
    ends.disabled = !R.ready || R.over; panel(all() ? 'hoist end' : 'hoist', () => all() ? M.panel(ends) : M.panel());
  }
  /** What is next: the disc where he goes on, an arrow, or nothing: then it is the button. */
  function next() { const R = M.reading, n = loaded(); if (!R || !R.ready) return { state: R?.at ?? 'q_0' }; return !all() ? { arrow: DOWN } : !n ? { arrow: FIRST } : n < (mem.fooled ? ALL : 2) ? { arrow: NEXT } : null; }

  const beside = sides({ x: 43.2, y: 0, z: 8.4, yaw: Math.PI / 2 }, { x: 55.4, y: 0, z: 8.4, yaw: -Math.PI / 2 }, [{ x: 43.6, z: 13 }, { x: 55, z: 13 }]);
  return {
    goal(now) { const here = on(M), to = here ? next() : null, g = GOAL.pile(mem, { ...now, here, mark: to ? ['hoist', to] : null }); return here && !to ? { ...g, at: null } : g; },
    talk: { driver() { if (mem.blocked || told) return false; blocked(false); } },
    people: () => mem.blocked && on(M, 3) ? { granny: beside() } : {},
    view: () => on(M) ? M : null,
    insist(barrier) { if (barrier !== 'gate' || mem.blocked || told) return false; blocked(false); return true; },
    update(dt, time, who, turn) {
      mine = turn;
      if (cell) { cell.t += dt; M.cell(cell.arrow, cell.only ?? Math.floor(cell.t / TURN) % 3); }
      if (!turn) return;
      const here = on(M);
      if (!mem.blocked && !told && !talking() && !busy() && (here || near(h, P.gate, 4))) blocked(here);
      if (here && mem.blocked && !told && !taught && !hello && !(mem.sacks > 0) && !busy() && !talking() && near(WHO.granny, h, 9)) {
        hello = true; const v = visit;
        tell('granny', T.hello, { shows: [null, null, null], still: () => v === visit && (mem.sacks ?? 0) < 2, between(i) { if (i === 1) M.hint({ pile: true }); if (i === 2) { M.hint(null); lights(DOWN); } } }).then(() => { hello = false; taught = true; M.hint(null); lights(null); });
      }
      if (!busy()) hang(here);
    },
    load() {
      visit++; told = hello = left = no = false; lights(null); M.hint(null); if (mem.cart) { M.rest(); room.board.yard(true); } else put(so());
    },
    begun: () => !mem.cart && loaded() > 0, restart() { if (mem.cart) return; keepText(mem, 'hoist', 'a'.repeat(mem.sacks ?? 0)); put(so()); },
    stop() { if (!busy()) M.rest(); },
    probe: { M, get moves() { return moves; }, get left() { return left; } }
  };
}
