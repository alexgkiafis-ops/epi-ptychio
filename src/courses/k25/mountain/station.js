/* The yard of the station (docs/script-mountain.md, «Ο σταθμός»): the wagonette stands in the only opening and leaves only when the three sacks that are still on the train are in it. A stack machine takes them
   from the train, one on top of the other, and puts them into the wagonette. Two go in, and the word that fooled the silo does not fool this one. Then the last one: ΝΑΙ, the way out is open, and the driver
   gives him the letter for Δέσπω. A station of the way as the header of index.js has them. The machine is land/stacker.js, its pile, the wagonette and the board are the yard's (yard.js), every word is lines.PILE.

   How it goes, and all of it follows from mem
     blocked       he stands before the wagonette, or pushes against it, or steps on the drawing first: the driver says what it waits for
     sacks         0 to 3 are down. Until all are, the arrow b is shut, and from then on the arrow a. So no word but aaa and what can follow it is ever walked here
     fooled        he has ended the word with a sack left on the pile: ΟΧΙ. He goes on from where he stands
     cart          ΝΑΙ. Written down the moment it is said: whoever closes the page while the wagonette rolls finds it at the ravine, and has the letter
     hoist         { n, text } his word, letter by letter, so that whoever comes back finds the pile as he left it: 'aaab', and two sacks lie there. Without it: as many a as sacks, and bb if it was fooled

   DECIDED HERE
     What a letter does is shown once, large, while it happens: the first sack that comes off the train, and the first that slides down the wire. Whoever walks on has his own picture back at once.
     What she speaks of is in the picture: the pile when she speaks of the stack, the empty wagon when he wants a fourth sack.
     At ΝΑΙ the wagonette leaves first. Then, with the machine in the picture as it stands, grandma says why it was ΝΑΙ. Then the driver, who has come over to him meanwhile, gives him the letter: he carries it
     on his head until Δέσπω has read it. So nobody has to be found, and the goal names the letter only when he has it.
     A mistake counts as one (game.lost) where it is about the machine: an arrow that does not leave from here, a stack that has nothing, a word that is ended with all three on the pile. Not that he was early. */
import { C, bar, moving, sheet } from '../land/tools.js';
import { createStacker } from '../land/stacker.js';
import { GOAL, HOIST, keepText, settle } from './play.js';

const ALL = 3, TURN = 1.15, W = -Math.PI / 2;   /* the sacks that are on the train · so long a cell of a plate is lit while somebody speaks of it */
const DOWN = 0, FIRST = 1, NEXT = 2;   /* the arrows of HOIST: a, the first b, every b after it */
const KNOWS = ['back', 'emptyPile', 'none'];   /* the mistakes that are about the machine, by their names in lines.PILE.wrong */
const many = (w, l) => [...w].filter(c => c === l).length, lies = (w, h) => w > h && h < 480;

/* ---------- Pictures ---------- */
/* LIFT: the derrick, with the wagon and the pile. LAND: a sack comes down the wire into the wagonette. STACK: the pile, and nothing before it. LEAVES: the wagonette goes out through the opening.
   On a phone on its side what is said lies over the top of the picture, on one held upright too: there it looks a little higher */
const view = (from, at, across, up = .5) => (w, h) => ({ from, at: lies(w, h) || w < h ? { ...at, y: at.y + up } : at, across });
const LIFT = view({ x: 55.9, y: 3.6, z: 10.6 }, { x: 57.6, y: 2.2, z: 2.4 }, 8.4), LAND = view({ x: 45.4, y: 2.7, z: 4.8 }, { x: 41.6, y: 1.4, z: .3 }, 5), STACK = view({ x: 57.4, y: 2.5, z: 9.3 }, { x: 55.7, y: 1.25, z: 4 }, 4.6), LEAVES = view({ x: 48.6, y: 2.8, z: -1.2 }, { x: 39, y: 1.1, z: .1 }, 7);

/** The letter of Tasos: an envelope with a red seal, large enough for a beak. */
function envelope(game) {
  const g = moving([[bar(-.3, .3, 0, .04, -.2, .2), C.cream]]);
  sheet(game, g, { at: { x: 0, y: .044, z: 0 }, face: 'up', w: .58, h: .38, ground: C.white, draw(p) { p.line([[.02, .02], [.29, .23], [.56, .02]], { line: .02 }); p.ring(.29, .21, .055, { fill: C.bad, line: .014 }); } });
  return g;
}

export function createPile(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { PILE: T, IDLE, GOALS }, views, keep, did, tell, act, film, lay, on, near, wrong, panel, button, busy, talking, sides, walks, pause } = ctx, floor = room.floors.hoist, SAY = T.wrong;
  const later = (secs, f) => { const v = visit; pause(secs).then(() => { if (v === visit) f(); }); };
  let mine = false, visit = 0, told = false, hello = null, no = false, ending = false;   /* told: the driver is saying it now. hello: null, 'on' while she explains how it is read, 'done'. no: the board says ΟΧΙ. ending: what follows ΝΑΙ */

  /* ================ The sacks ================ */
  /* The machine moves the pile of the yard, and a sack needs longer than he does: moves is kept when all of them lie where they belong. */
  let moves = Promise.resolve(); const goes = p => { moves = Promise.all([moves, p]); }, rest = f => { const v = visit; moves.then(() => { if (v === visit) f(); }); };
  const pile = Object.create(room.pile, {
    push: { value(sign, o) { if (o?.back || room.pile.full) return room.pile.push(sign, o); goes(room.sacks.down()); return true; } },
    pop: { value(o) { const { top } = room.pile; if (o?.back || top === null) return room.pile.pop(o); goes(room.sacks.load()); return top; } }
  });

  /* ================ The machine ================ */
  /* window: on a phone held upright only the drawing and the pile are in the picture. The wagon and the wagonette would make it half as large */
  const M = lay(createStacker(game, { ...settle(HOIST, floor), window: 14.8 }, { y: floor.y, pile, post: null, see: floor.see, legend: true, on: { press, step, shut, wrong: refused, end: ended } }), 'hoist');
  /* What the letters are here is painted on the ground before it, under the words for the three cells. */
  { const { x, y, w, h: long } = M.plan.box, at = M.plan.world(x, y + long / 2 + 1.85); game.writing({ at: { ...at, y: floor.y + .03 }, face: 'up', w, h: .7, fine: 60, tint: '#2a1a0c', fog: true, draw(pen) { pen.text(T.sign, w / 2, .35, { size: .52, ink: '#fff', wide: w }); } }); }

  /** His word as the memory has it. */
  function so() { const n = Math.min(ALL, mem.sacks ?? 0), w = mem.hoist?.text ?? ''; return /^a*b*$/.test(w) && many(w, 'a') === n && many(w, 'b') <= (n < ALL ? 0 : n) ? w : 'a'.repeat(n) + (mem.fooled ? 'bb' : ''); }
  const word = () => M.reading?.word ?? so(), loaded = () => many(word(), 'b'), all = () => (mem.sacks ?? 0) >= ALL, may = () => M.may({ shut: [['q_0', all() ? 'a' : 'b']] });
  /** Everything as this word has left it, at once. */
  function put(w) {
    const a = many(w, 'a'), b = many(w, 'b'); room.sacks.put({ wagon: ALL - a, pile: a - b, cart: 4 + b }); room.board.yard(null); moves = Promise.resolve(); no = false; may(); M.walk(null, { begun: w });
  }

  function press({ read }) {
    room.board.yard(null); if (no && loaded() && !mem.fooled) did('fooled'); no = false;
    if (read === 'a' ? !mem.sacks : !loaded()) cut = { t: 0, shots: read === 'a' ? [[6, LIFT]] : [[1.7, LIFT], [6, LAND]] };
  }
  function step({ read, word: w }) {
    const n = many(w, 'a'), out = many(w, 'b');
    keepText(mem, 'hoist', w); if (read === 'a' && n > (mem.sacks ?? 0)) mem.sacks = n; keep(); may();
    if (read === 'a' && n === 1) rest(() => reads(T.first, DOWN, () => !loaded()));
    if (read === 'a' && n === ALL) rest(() => tell('granny', T.three, { still: () => mine && !mem.fooled && !no && loaded() < 2 }));
    if (read === 'b' && out === 1) rest(() => reads(T.loaded, FIRST, () => mine && !no && loaded() > 0));
  }
  let cut = null;   /* { t, shots: [[until, picture]…] }: what is shown while a sack is on its way for the first time. t: since when */
  /** She reads out what is written on this arrow, one cell after the other, and then the one thing that is new in it: the ε, or the sack on top. */
  function reads(lines, arrow, still) {
    cut = null; const down = arrow === DOWN;
    tell('granny', lines, { still, shows: [null, down ? null : STACK], between(i) { if (!i) lights(arrow); else if (down) lights(arrow, 1); else { lights(null); M.hint({ pile: true }); } } }).then(() => { lights(null); M.hint(null); });
  }
  let cell = null;   /* { arrow, only, t }: the cells that are lit one after the other, or one of them */
  function lights(arrow, only = null) { cell = arrow === null ? null : { arrow, only, t: 0 }; if (!cell) M.cell(null); }

  /* ---------- What does not count ---------- */
  const says = (line, picture = null) => { if (!talking() && !busy()) tell('granny', line, { shows: [picture] }); };
  function fails(row) { if (wrong(`pile ${row}`) === 1 && KNOWS.includes(row)) game.lost(['run-stack-machine'], { spot: 'pile' }); return SAY[row]; }
  function shut({ arrow }) { if (arrow.read === 'b') says(fails('early')); else says(fails('fourth'), LIFT); }
  /** a: he is in the second circle, and wants another sack. b: one that begins at the other circle. Once all are down nobody has to say that: the one that counts blinks. */
  function refused({ kind, arrow }) {
    if (kind === 'stack') { says(fails('emptyPile'), STACK); return void later(.8, () => room.pile.shake()); }   /* and once more, when one sees it */
    if (kind === 'away' && arrow.read === 'a') return says(fails('back'));
    if (kind === 'away' && !all()) return says(fails('early'));
    const a = next(); if (a === null) return kind === 'away' ? says(asks()) : null;
    M.hint({ arrow: a }); blinks = 2.6;
  }
  let blinks = 0;   /* seconds: the arrow that is next blinks */
  /** The button is next, and that is what she says. */
  const asks = () => mem.fooled || loaded() === ALL ? SAY.emptyPile : T.three;

  /* ---------- «Τέλος λέξης» ---------- */
  function ended({ yes }) {
    const n = loaded(); room.board.yard(yes); no = !yes; cut = null;
    if (yes) return leaves();
    does('think', 2.6); if (n && mem.fooled) return says(IDLE.load, STACK);
    M.hint({ pile: true });
    tell('granny', n ? T.found : fails('none'), { shows: [STACK], still: () => no }).then(() => { M.hint(null); if (n && mine) did('fooled'); });
  }
  /** ΝΑΙ: the wagonette leaves, and the way out is open. */
  function leaves() {
    const v = visit, first = mem.fooled ? [] : [SAY.allAtOnce], clean = !KNOWS.some(row => mem.fails?.[`pile ${row}`]);
    ending = true; mem.fooled = true; did('cart');
    game.won(['run-stack-machine'], { spot: 'pile', hard: clean ? 1 : .5 }); game.note('run-stack-machine'); game.audio.layer('hoist', 1, 4);
    const goal = { ...GOALS.pile.out };
    act(goal, async s => {
      does('cheer', .9); later(1, () => { WHO.driver.carry(letter()); brings(); });
      await s.wait(.7); await moves; room.cart.go('edge');
      await film(s, [{ ...LEAVES(innerWidth, innerHeight), secs: .05, hold: 4.4 }]); s.look(null, { secs: .9 });
      M.hint({ pile: true }); await tell('granny', [...first, ...T.done]); M.hint(null);
      for (let i = 0; i < 50 && !near(WHO.driver, h, 2.4); i++) { if (i % 8 === 7) brings(); await s.wait(.15); }
      walks.halt(WHO.driver); WHO.driver.face(h.x, h.z); h.face(WHO.driver.x, WHO.driver.z);
      await tell('driver', T.letter, { shows: [hands()] }); gives();
    }, M).then(() => { if (v !== visit) return; ending = false; M.rest(); game.frame({ yaw: Math.atan2(P.gate.x - 6 - h.x, P.gate.z - h.z) }, 0); });
  }

  /* ================ The letter ================ */
  let paper = null, his = false, worn = false;   /* his: he has it, and wears it on his head until Δέσπω has read it */
  const letter = () => paper ??= envelope(game);
  /** The driver comes over with it, to the side of him where the way out is, so that one sees both of them and the opening. */
  function brings() { const { driver: a } = WHO; walks.send(a, { x: h.x - 1.25, y: floor.y, z: h.z - 1.3, yaw: .8 }, { run: !near(a, h, 5) }); }
  /** Both of them, or, if he has run off and is still too far away, the one who speaks. */
  const hands = () => { const { driver: a } = WHO, k = near(a, h, 4) ? .5 : 0, x = a.x + (h.x - a.x) * k, z = a.z + (h.z - a.z) * k; return view({ x: x + 3.6, y: 2.3, z: z + 2.6 }, { x: x - .4, y: 1.05, z: z - .2 }, 3.4); };
  function gives() { if (WHO.driver.model.hold.children.includes(paper)) WHO.driver.carry(null); his = true; game.sound('page', h); }
  function wears(yes) { if (yes === worn) return; worn = yes; if (yes) h.carry(letter(), { weight: .04, hold: false }); else if (paper && h.carrying === paper) h.carry(null); }

  /* ================ The driver ================ */
  /** What he makes of it, if he stands there and is not on his way. */
  function does(pose, secs) { const { driver: a } = WHO; if (walks.on(a)) return; a.pose(pose); later(secs, () => { if (!walks.on(a)) a.pose('idle'); }); }
  /** What the wagonette waits for. where: 'gate' he stands before it, 'drawing' he has stepped on the drawing first, and sees it from there, 'asked' he has spoken to the driver on the way. */
  async function blocked(where) {
    const v = visit, [thinks, ...says] = T.gate, gate = where === 'gate';
    told = true; if (gate) await tell(...thinks);
    for (let i = 0; i < 50 && where !== 'asked' && v === visit && !near(WHO.driver, gate ? h : P.driver.gate, gate ? 4.5 : 2); i++) await pause(.15);   /* he is still on his way */
    if (v !== visit) return;
    await tell('driver', says.map(l => l[1]), { shows: [gate ? null : views.gate, M] });
    if (v !== visit) return;
    told = false; if (!mem.blocked) did('blocked');
    if (!on(M)) { const { x, y } = M.plan.box, p = M.plan.world(x, y); game.frame({ yaw: Math.atan2(p.x - h.x, p.z - h.z) }, 0); }   /* and he looks at where he is to go */
  }

  /* ================ What is on the screen ================ */
  const ends = button(T.end, () => M.end(), { key: 'KeyT' });
  let touch = false;
  function hang(here) {
    const R = M.reading; if (!here || !R || mem.cart) return panel(null);
    ends.disabled = R.over || !!R.led; const now = all() && !next(); if (ends.next !== now) { ends.next = now; ends.style.borderColor = now ? 'var(--yellow)' : ''; ends.style.color = now ? 'var(--yellow)' : ''; }
    panel(all() ? 'hoist end' : 'hoist', () => { if (!all()) return M.panel(); const box = M.panel(ends); if (!touch) box.append(box.children[1]); return box; });   /* the stack last: it hangs down over the ground there, and not over the question on the board */
  }
  /** The arrow that is next, or null: then it is the button. */
  function next() { const n = loaded(); return !all() ? DOWN : !n ? FIRST : n < (mem.fooled ? ALL : 2) ? NEXT : null; }

  const HELPS = { x: 53.7, y: 0, z: 2.5, yaw: .9 };   /* the driver, beside the pile, and never before it */
  const beside = sides({ x: 43.2, y: 0, z: 8.4, yaw: Math.PI / 2 }, { x: 55.4, y: 0, z: 8.4, yaw: W }, [{ x: 43.6, z: 13 }, { x: 55, z: 13 }]);
  return {
    goal(now) { ({ touch } = now); const here = on(M), a = next(), g = GOAL.pile(mem, { ...now, here, mark: !mem.blocked || a === null ? null : ['hoist', { arrow: a }] }); return here && mem.blocked && a === null ? { ...g, at: null } : g; },
    talk: {
      driver() { if (mem.blocked) return false; if (!told) blocked('asked'); },
      granny() { if (!on(M) || !mem.blocked || next() !== null) return false; tell('granny', asks()); }   /* the hint of the goal is about an arrow */
    },
    people: () => mem.blocked ? { granny: beside(), driver: HELPS } : {},
    view: () => cut?.shots.find(([until]) => cut.t < until)?.[1] ?? (on(M) ? M : null),
    insist(barrier) { if (barrier !== 'gate' || mem.blocked) return false; if (!told) blocked('gate'); return true; },
    update(dt, time, who, turn) {
      mine = turn; wears(his && !mem.letter);
      if (cell) { cell.t += dt; M.cell(cell.arrow, cell.only ?? Math.floor(cell.t / TURN) % 3); }
      if (blinks > 0 && (blinks -= dt) <= 0) M.hint(null);
      if (!turn) return;
      const here = on(M), R = M.reading;
      if (cut && ((cut.t += dt) > cut.shots.at(-1)[0] || !here || who.moving && !R?.pressed && !R?.led)) cut = null;
      if (!mem.blocked && !told && !talking() && !busy() && (here || near(h, P.gate, 4))) blocked(here ? 'drawing' : 'gate');
      if (here && mem.blocked && !hello && !mem.sacks && !busy() && !talking() && near(WHO.granny, h, 9)) {
        const v = visit; hello = 'on';
        tell('granny', T.hello, { shows: [null, STACK, null], still: () => v === visit && (mem.sacks ?? 0) < 2, between(i) { if (i === 1) M.hint({ pile: true }); if (i === 2) { M.hint(null); lights(DOWN); } } }).then(() => { if (v !== visit) return; hello = 'done'; M.hint(null); lights(null); });
      }
      if (!busy()) hang(here);
    },
    load() { visit++; told = ending = no = worn = false; hello = cut = null; his = !!mem.cart; lights(null); M.hint(null); if (mem.cart) { M.rest(); room.board.yard(true); } else put(so()); },
    begun: () => !mem.cart && loaded() > 0, restart() { if (mem.cart) return; keepText(mem, 'hoist', 'a'.repeat(mem.sacks ?? 0)); put(so()); },
    stop() { if (!ending) M.rest(); wears(false); },
    get thinks() { return told || ending; },
    probe: { M, get moves() { return moves; }, get next() { return next(); }, get cut() { return cut; }, get letter() { return his && !mem.letter; } }
  };
}
