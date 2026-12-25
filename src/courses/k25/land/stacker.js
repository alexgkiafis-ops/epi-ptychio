/* A stack machine on the ground (docs/places/mountain.md), the αυτόματο στοίβας: a floor as floor.js has it, a pile beside it (pile.js), and on every arrow a plate with three cells as the
   exam writes them: what it reads, what it takes off the stack, what it puts on. ε is ''. He walks it, or somebody feeds it a word from outside. It never says what is right, it only does what
   a stack machine does. Without a picture, for the tests: stackhands.js. The whole of it in Node: test/stack-feed.test.js. Try it: ?place=k25/land-mountain

     const m = createStacker(game, machine, { y, pile, post, see, also, on, silent, legend });   scene.add(m.group), world.solids.push(...m.solids), m.spots, m.update(dt, time, who)
       machine   as src/theory/pushdown.js: { id, alphabet: ['a', 'b'], stack: ['a'], states: [{ id, name, x, z?, y, loop }], start, finals,
                 moves: [['q_0', 'a', '', 'q_0', 'a'], …] }, and face, r, post as for createFloor (there too y of a state is the z of the world)
                 A cell that is null is a «?» which the player writes (see Writing). Discs 6.5 m apart give the plates their full size, nearer than that they are narrower
       pile      { x, z, y, face, most } → the pile is built and is m.pile. Or one that is there already, of true things (pile.js says which calls it needs): it is only moved from here, and
                 the place draws it, updates it and adds its solids. Left out: a pile without a picture
       see also  what else belongs into m.frame, as for createFloor. The pile and the legend do, as well as the discs. What see names is not in it on a screen that is held upright: it is narrow,
                 and the letters would be too small
       legend    true: a plate without an arrow in front of the drawing that says what the three cells are: «διαβάζει», «βγάζει», «βάζει». { x, z }: there
       An arrow is told as { i, from, to, read, out, in }: i is its place in machine.moves. Where an arrow is asked for, i or [from, read] will do
       on        ready(id)   he has begun: he stands on the disc where the word is, or has gone straight to an arrow that leaves it
                 press(arrow)   the plate goes down, and the stack changes with it     back(arrow)   he went back, and so did the stack
                 step({ …arrow, n, left, word, stack })   he has arrived. n: letters read, left: those still to come, stack: from the bottom up
                 end({ word, left, at, stack, final, empty, yes })   the word is over: final and empty are the two things, yes is both (and nothing left)
                 shut({ arrow })      he went for one that leaves his disc and is shut (may): its plate stays up, nothing is read, he is back on his disc. Every time he tries. The place says why
                 wrong({ kind, … , at, want })   'stack': { arrow, top } the right letter, but the stack has not on top what the plate takes off (top: null, it is empty). He is back on his disc
                                      'letter' { arrow }   'disc' { to }   as in a floor     'unwritten' { arrow } one of its cells is still a «?»
                                      'away' { arrow } it begins at another disc, shut or not: as soon as he goes along it from there, or stays on its plate, and again whenever he comes back to it
                 stuck({ at, want, left, stack, arrow })   with 'stack' or without any arrow: from here nothing can be read. It is for the place to call m.end()
                 push(symbol, back)  pop(symbol, back)   the pile has just moved by one, whoever moved the machine. back: a letter was taken back, so this thing goes to where it had come from.
                                      What is there at once (walk, put, more than two things together) is not told
                 cell({ i, cell, sign })  write({ i, cells })
   Walking   m.walk('aabb', { from, stack = [] })   he reads this word. It is over with its last letter, unless an arrow with ε can still be taken: such a one may be taken whenever the stack
                                      allows it
             m.walk(null, { begun, once })   he walks as he likes, and what he walks is the word. m.end() ends it, and he may go on from there, or nothing more is read, if once is true.
                                      begun: 'aaa', as far as he had come: he goes on when he stands on the disc where that leads, which blinks, and m.end() counts already. In the middle of an
                                      arrow m.end() counts as soon as he is at the end of it
             As on a floor an arrow takes him, from where he steps off his disc or onto any part of it, in two hops: to the plate (press) and to its disc (step). If it is the only one that is
             open he need only go more or less its way
             His disc blinks until he has begun. He need not stand on it for that: whoever steps onto an open plate that leaves it has begun with this arrow. Before that nothing is said to
             somebody who only crosses the drawing, and a plate on which walk() has found him waits a moment, whether he stays there. reading.ready: he has begun
             m.may({ shut: [['q_0', 'b']] })   these arrows are shut, and dull as long as somebody walks. All others are open. []: none is shut. It holds for every walk that comes
             m.rest()   nobody reads any more. A pile that was built here is empty then. True things stay where they lie, until walk() or put() needs them otherwise
             m.reading → null or { free, word, i, letter, left, at, ready, pressed, led, over, yes, stack, open: [arrows he may take now] }
   Fed       A word that hangs somewhere else, letter by letter, while nobody walks: the rope of the cable car. The machine is always as it is after the whole of that word, so what is taken
             back is as it was, whatever came in between
             m.feed('b')   the lantern goes over the arrow that reads it, and the pile moves with it. No arrow: it stands and is dark, until this letter is taken back
             m.unfeed()    the last letter back, and the lantern too, also in the middle of an arrow. Nothing is fed: null. Both → promise of { stuck, final, empty, yes, stack, word, left, at }: what the machine
                           says when its lantern stands, less than half a second after the last of several calls. All that were made meanwhile get this one answer
             m.put('bba')  as after this word, at once → the same answer, without a promise. m.put('') is the beginning       m.fed   it, as it is now, or null: walk() and rest() end it
             A machine that has a choice is on the way that accepts, or else on the one that gets furthest, and may have to go back for it
   Alone     await m.run('aabb', { from, each, fast })   the lantern reads it → { word, left, at, stack, final, empty, yes, stuck, path: [ids] }   each(arrow, n, stack): after every arrow
             m.lamp(id | null)   m.lit  the disc it stands on   m.burns  is it there, and alight      m.hurry()  whatever moves is there at once
             Whoever moves the machine last is the only one who does: a run that something else has overtaken only gives its answer, and whoever is on his way along an arrow comes down where this
             hop ends, and nothing is read
   Seen      show  dim  hint  blame  name  sand  light  sign  hang  where  inside  frame  drawing   as in a floor, where an arrow is { arrow: i }. where({ pile: true }), where({ lantern: true })
             m.says  'yes', 'no' or null: what the post shows, also where there is no post
             m.cell(i, 0 | 1 | 2 | null)   this cell of the plate has a yellow ground while somebody talks about it, and its word in the legend     m.plates('none' | 'cells')   all plates
   Writing   m.write(i | null)   the plate is open: m.panel() has the symbols as buttons, one cell after the other (on.panel(): it is another now). on.write when all three are there. m.may({ write: true }):
             E at a plate with cells of the player's does the same     m.choose(sign)   m.text()  m.load(text)  m.clear()   what the player wrote, as one text
             m.machine   { alphabet, stack, states: [ids], start, finals, moves } as it lies there, for src/theory/pushdown.js
   Panel     m.panel(…more) → for game.panel(): the word with its letter, and the stack, both always as they are now, while he walks and while the lantern runs. While a plate is open: the buttons.
             more: buttons of the place, such as «Τέλος λέξης» for m.end()       on.panel()   it is another one now, or null, or not null any more: game.panel(m.panel()) again */
import { circle, turned } from '../../../engine/physics.js';
import { button, row, stack as stackPiece, word as wordPiece } from '../../../ui/pieces.js';
import { createView } from './floor-share.js';
import { TAG, TINT, createLook } from './look.js';
import { createPile } from './pile.js';
import { RISE, createPlan } from './plan.js';
import { CELLS, after, cellplan, createStackHands, createTrail, key } from './stackhands.js';
import { INK, THREE, ease } from './tools.js';

const SPEED = 7.5, HOP = 7.5, FEED = .45, ON = .068;   /* metres a second: the lantern that runs alone, the pigeon along an arrow. Seconds: the lantern that is fed. How high a plate is under a foot */
const CELL = .7, SMALL = .54, HIGH = .86;   /* a cell of a plate at r 1.7, as high as the letter of any other floor. SMALL: where two discs stand close to each other */
export const NAMES = ['διαβάζει', 'βγάζει', 'βάζει'];
const nothing = { items: [], push(s) { this.items.push(s); }, pop() { return this.items.pop() ?? null; }, set(l) { this.items = [...l]; }, blink() {}, hint() {}, shake() {}, hurry() {}, update() {}, solids: [], group: null, where: null };
const DULL = new THREE.Color('#5a5370'), CLEAR = new THREE.Color('#ffffff');   /* over a lantern that has gone out, and over one that burns */

export function createStacker(game, machine, { y = 0, pile: place = null, post, see = [], also = [], on = {}, silent = false, legend = false } = {}) {
  const theirs = !!place?.push, pile = place === null ? { ...nothing, items: [] } : theirs ? place : createPile(game, { id: machine.id, y, face: (machine.face ?? Math.PI) + Math.PI, silent, ...place });
  /* The pile belongs into the picture as much as the discs: its foot is read with them, on the page as plan.js has it, and the first things that lie on it are not cut off. */
  const at = pile.where, face = machine.face ?? Math.PI, sin = Math.sin(face), cos = Math.cos(face), sides = at ? [-.8, .8].map(d => ({ x: at.x - d * cos, z: at.z + d * sin, up: Math.min(2.2, at.y - y - .7) })) : [];
  const ids = machine.moves.map((_, i) => key(i)), draw = (marks = [], more = see) => createPlan({ ...machine, alphabet: ids, miss: [] }, { y, post: post === undefined ? machine.post : post, see: [...more, ...sides], also: [...also.map(f => f.plan), { marks: [...sides.map(p => [p.z * sin - p.x * cos, .5 - p.x * sin - p.z * cos, ['pile']]), ...marks] }] });
  /* So do the words in front of it: they are read while somebody speaks, and whoever speaks takes the lower edge of the picture. */
  let plan = draw(), words = null; const s = Math.max(plan.s, .6);
  if (legend) { const { x, y } = legend === true ? { x: plan.box.x, y: plan.box.y + plan.box.h / 2 + .75 } : plan.page(legend.x, legend.z); words = { x, y, w: 5.1 * s, h: .78 * s }; plan = draw([-1, 1].flatMap(i => [-1, 1].map(j => [x + i * words.w / 2, y + j * words.h / 2, ['legend']]))); }
  /* A screen that is held upright has no room for what the place shows besides: the letters on the plates would be too small. There it is the machine and its pile. */
  if (see.length) { const slim = draw([], []), { fit } = plan; plan.fit = (aspect, ...o) => { if (!(aspect < 1)) return fit(aspect, ...o); const { pitch, reach, across, home, lens } = slim.fit(aspect, ...o); if (plan.frame.lens !== lens) { Object.assign(plan.frame, { pitch, reach, across, home, lens }); plan.follow(0, 0, 0); } return plan.frame; }; }
  const { r, states } = plan, room = Math.min(...machine.moves.map(([p, , , q]) => p === q ? Infinity : (plan.way(p, q)?.length ?? Infinity) - .75 * plan.size.head.long));   /* most of the point of an arrow is seen beside its plate */
  const size = { w: 3 * Math.max(SMALL * s, Math.min(CELL * s, room / 3)), h: HIGH * s }, plates = cellplan(plan, machine.moves, size), look = createLook(game, plan), view = createView(game, plan);
  const tell = (what, ...e) => on[what]?.(...e), noise = (what, at, o) => { if (!silent) game.sound?.(what, { ...at && { x: at.x, z: at.z }, ...o }); };
  const spot3 = (p, up) => { const w = plan.world(p.x, p.y); return { x: w.x, y: y + up, z: w.z }; };
  const shown = { discs: true, names: true, rails: true, start: true, finals: true, plates: true, post: true };
  let dims = new Set(), hint = null, blamed = null, hero = { x: 0, z: 0 }, still = true, talk = null, alone = null, led = null, trodden = null;   /* alone: the word that nobody walks, for the panel */

  /* ---------- The pile: nothing else moves it ---------- */
  let most = Infinity;   /* it has turned out that it holds no more than so many */
  const holds = list => pile.items.join() === list.slice(0, most).join(), lay = list => { pile.set(list.slice(0, most)); };
  /** This is on the stack from now on. What comes or goes one by one is seen, a greater change is there at once. → what is to be told of it: tells() does, when all the rest is as it should
      be, because whoever hears it may move the machine himself. */
  function heap(list, back = false) {
    const want = list.slice(0, most), now = [...pile.items], moved = [];
    let same = 0; while (same < want.length && want[same] === now[same]) same++;
    if (now.length + want.length - 2 * same > 2) { lay(list); return moved; }
    for (const sign of now.slice(same).reverse()) { pile.pop({ back }); moved.push(['pop', sign, back]); }
    for (const sign of want.slice(same)) { if (pile.push(sign, { back }) === false) { most = pile.items.length; break; } moved.push(['push', sign, back]); }
    return moved;
  }
  const tells = moved => { for (const m of moved) tell(...m); };
  let hung = false; const read = () => !!(hands.reading ?? alone), panels = () => { hung = read(); tell('panel'); }, hangs = () => { if (read() !== hung) panels(); };   /* hung: the panel has a word. That there is one now, or none any more, is told last of all, as what has moved */

  /* ---------- Along an arrow: two hops, and the plate between them reads the letter, as on a floor ---------- */
  let air = 0;   /* he hops, and his feet read nothing: also when nobody leads him any more, until he comes down */
  function lead(a, from) {
    const h = game.hero, hop = (p, up, arc) => { const to = spot3(p, up), d = Math.hypot(to.x - h.x, to.z - h.z); h.face(to.x, to.z); air++; return h.fly(to, Math.max(.2, Math.min(.55, d / HOP)), { arc: arc + d * .06 }).finally(() => { air--; }); };
    if (from === 'back') {
      const q = plan.state(a.from), p = plan.page(h.x, h.z), k = r * .5 / (Math.hypot(p.x - q.x, p.y - q.y) || 1);
      return void hop({ x: q.x + (p.x - q.x) * k, y: q.y + (p.y - q.y) * k }, RISE, .2).finally(() => hands.lost(a));
    }
    led = a;
    (async () => {
      if (from === 'foot') {
        if (!await hop(plates.at(a.i), ON, .26)) return;
        hands.trod(a); await rest(.1);
        if (led !== a || plates.tread(h.x, h.z).find(p => p.i === a.i).off > .2) return;   /* nobody reads this arrow any more, or he has been put somewhere else */
      }
      if (await hop(plan.land(a.from, a.to), RISE, .3)) hands.arrive(a);
    })().finally(() => { if (led === a) led = null; hands.lost(a); });
  }

  const rattle = a => { const p = look.plates.get(`${a.from} ${key(a.i)}`); if (p) p.shake = 1; noise('stuck'); };
  const hands = createStackHands(machine, { plan, tread: plates.tread, lead: game.hero?.fly ? lead : null, on: {
    laid(list, over) { if (!holds(list) && !(over && theirs)) lay(list); pile.blink(false); fresh(); }, stack(list, back) { tells(heap(list, back)); }, changed() { if (fed) follow(fed.word); else { fresh(); hangs(); } },   /* another machine may say something else to the same word */
    ready(id) { if (!hands.reading.over) look.post.light = null; fresh(); tell('ready', id); },
    press(a) { look.post.light = null; pile.blink(false); noise(a.read || 'disc', where({ plate: a.i })); fresh(); tell('press', a); }, back(a) { noise('back'); fresh(); tell('back', a); },
    step(e) { fresh(); tell('step', e); },
    end(e) { look.post.light = e.yes ? 'yes' : 'no'; pile.blink(!e.empty); noise(e.yes ? 'yes' : 'no', null, { delay: .45 }); fresh(); tell('end', e); },
    shut(e) { rattle(e.arrow); tell('shut', e); },
    wrong(e) { if (e.kind !== 'disc' && e.arrow) rattle(e.arrow); else noise('stuck'); if (e.kind === 'stack') pile.shake(); tell('wrong', e); },
    stuck(e) { tell('stuck', e); }, cell(e) { noise('flip'); tell('cell', e); }, write(e) { noise('disc'); if (blamed?.arrow === e.i) blamed = null; tell('write', e); }
  } });

  function where(o = {}) {
    if (o.post) return plan.post && spot3(plan.post, plan.post.tall + .5);
    if (o.pile) return pile.where;
    if (o.lantern) return here ? spot3(trail, .9) : null;
    if (o.state) return plan.state(o.state) ? spot3(plan.state(o.state), 1.1) : null;
    const p = plates.at(hands.find(o.plate ?? o.arrow ?? o.rail));
    return p && spot3(p, .6);
  }

  /* ---------- The plates: three cells ---------- */
  const group = look.group, faces = new Map();
  function paint(i) {
    const f = faces.get(i), cells = hands.cells(i), pen = hands.pen?.i === i ? hands.pen.j : null, on = talk?.i === i ? talk.j : null, was = JSON.stringify([cells, pen, on]);
    if (was === f.was) return;
    f.was = was;
    const { w, h } = size, c = w / 3;
    f.sign.draw(p => {
      p.box(0, 0, w, h, { line: 0, fill: TINT.cream });
      cells.forEach((v, j) => {
        const mine = v === null || v === undefined;
        if (on === j || pen === j) p.box(c * j, 0, c, h, { line: 0, fill: TINT.hot }); else if (mine) p.box(c * j, 0, c, h, { line: 0, fill: '#e3cf9a' });
        p.text(mine ? '?' : v === '' ? 'ε' : v, c * (j + .5), h / 2, { size: h * .94, wide: c * .86 });
      });
      for (const j of [1, 2]) p.line([[c * j, .05], [c * j, h - .05]], { line: .035 });
      p.box(.025, .025, w - .05, h - .05, { line: .05 });
    });
  }
  const lines = plan.rails(hands.arrows.map(a => [a.from, key(a.i), a.to])).map(w => ({ ...w, plates: Object.fromEntries(w.letters.map(l => [l, plates.at(+l.slice(1))])) }));
  look.set(lines, true);
  for (const p of look.plates.values()) {
    const i = +p.letter.slice(1), { w, h } = size;
    p.signs.letter?.remove(); delete p.signs.letter;
    p.signs.word = game.writing({ on: p.g, face: 'up', look: Math.PI, fine: 120, ink: INK, at: { x: 0, y: .1, z: 0 }, w, h, ground: TINT.cream, draw: () => {} });
    p.side = 'word'; p.now(); faces.set(i, { p, sign: p.signs.word, was: null }); paint(i);
  }
  let key3 = null, told = null;   /* the words in front of the drawing, and which of them is yellow */
  if (words) {
    const { w, h } = words, c = w / 3, write = p => {
      p.box(0, 0, w, h, { line: 0, fill: TINT.cream }); if (told !== null) p.box(c * told, 0, c, h, { line: 0, fill: TINT.hot });
      NAMES.forEach((t, j) => p.text(t, c * (j + .5), h / 2, { size: h * .62, wide: c * .92 }));
      for (const j of [1, 2]) p.line([[c * j, .05], [c * j, h - .05]], { line: .035 }); p.box(.025, .025, w - .05, h - .05, { line: .05 });
    };
    const board = game.writing({ on: group, face: 'up', look: Math.PI, at: { x: words.x, y: .02, z: words.y }, w, h, fine: 110, ink: INK, ground: TINT.cream, draw: write });
    key3 = on => { board.show(on); const j = talk?.j ?? null; if (j !== told) { told = j; board.draw(write); } };
  }

  /* ---------- What E does, and a finger on the drawing, as in floor.js ---------- */
  const id = machine.id ?? 'stack', spots = machine.moves.flatMap((_, i) => { if (!hands.own(i)) return []; const p = spot3(plates.at(i), 0); return [{ id: `${id}-cell-${i}`, x: p.x, z: p.z, y, w: .8, d: .4, reach: .9, floor: true, verb: 'Γράψε', title: () => `Πλάκα · ${plan.state(hands.arrow(i).from).name}`, when: () => hands.allowed.write && !hands.pen, do() { hands.write(i); noise('flip', p); } }]; });
  /** A plate or a disc under this point of the ground, for whoever walks there or writes there. */
  function pointed(x, z) {
    if (!hands.reading && !hands.allowed.write) return null;
    const [c] = plates.tread(x, z), p = plan.page(x, z), inside = b => b && Math.abs(b.x - p.x) < b.w / 2 && Math.abs(b.y - p.y) < b.h / 2;
    if (c?.off < .25) { const { x, y } = plates.at(c.i); return { ...plan.world(x, y), spots: spots.filter(o => o.id === `${id}-cell-${c.i}`) }; }
    const q = states.find(q => Math.hypot(q.x - p.x, q.y - p.y) < r + .35 || inside(plan.label(q.id))), k = q && Math.min(1, r * .55 / (Math.hypot(p.x - q.x, p.y - q.y) || 1));
    return q ? { ...plan.world(q.x + (p.x - q.x) * k, q.y + (p.y - q.y) * k), spots: [] } : null;
  }
  { const c = plan.world(plan.box.x, plan.box.y); spots.push({ id: `${id}-ground`, x: c.x, z: c.z, y, w: 0, d: 0, reach: 0, verb: '', title: '', when: () => false, do() {}, floor: true, ground: { y: y + RISE, inside: (x, z, m) => plan.inside(x, z, m), pointed } }); }

  /* ---------- The lantern ---------- */
  const trail = createTrail(plan, hands.arrow), waits = [], rest = secs => new Promise(done => waits.push({ secs, done }));   /* seconds of the game, not of the clock on the wall */
  let here = false, dark = false, fed = null, turn = 0;   /* is there a lantern · has it gone out · the word that is fed, as after() has it · one more for each who moves it: only the last one does */
  const owed = [], answer = ({ word, left, at, stack, final, empty, yes, stuck }) => ({ word, left, at, stack: [...stack], final, empty, yes, stuck });
  const wake = () => { for (const w of waits.splice(0)) w.done(); }, pay = () => { for (const ok of owed.splice(0)) ok(answer(fed)); };
  /** Somebody else moves it from now on. Whoever waits for an answer gets what there is. */
  function quit() { turn++; wake(); pay(); }
  /** Nobody walks it any more. Whoever is on his way along an arrow comes down where this hop ends. */
  function halt() { led = null; hands.stop(); }
  function stand(id) { here = !!plan.state(id); dark = false; if (here) trail.put(id, []); }

  /** The machine as it is after this word, whatever it was doing until now. secs: so long its lantern is on the way, 0: all of it is there at once. back: a letter less. */
  function follow(word, secs = 0, back = false) {
    const was = fed ?? after(hands.machine, ''), mine = ++turn;
    fed = after(hands.machine, word); halt(); wake(); pile.blink(false);
    /* What somebody else has done meanwhile does not count: from the word before it goes on, with one arrow and one thing on the pile. */
    if (!here || trail.from !== machine.start || trail.way.join() !== was.way.join()) trail.put(machine.start, was.way);
    if (secs && !holds(was.stack)) lay(was.stack);
    here = true; if (!fed.stuck) dark = false;
    alone = { word, i: [...word].length - [...fed.left].length, over: false, yes: false, stack: fed.stack };
    const moves = fed.way.join() !== was.way.join(), a = moves && !back ? hands.arrow(fed.way.at(-1)) : null, moved = secs ? heap(fed.stack, back) : [];
    const there = () => {
      if (mine !== turn) return;
      if (secs && moves) noise('disc', where({ state: fed.at }));
      if (secs && fed.stuck && !dark) { look.lantern.no = 1; noise('stuck', where({ state: fed.at })); }
      dark = fed.stuck; look.post.light = fed.yes ? 'yes' : 'no'; alone.over = fed.yes || dark; alone.yes = fed.yes; fresh(); pay();
    };
    if (secs) { if (back) { if (was.word) noise('back'); } else if (a) noise(a.read || 'roll', where({ plate: a.i })); trail.go(fed.way, secs, there); }
    else { lay(fed.stack); trail.put(machine.start, fed.way); still = true; there(); }
    fresh(); const now = answer(fed); tells(moved); hangs();
    return now;
  }
  const feeds = (word, back) => new Promise(ok => { owed.push(ok); follow(word, FEED, back); });

  /** The way that accepts, or else the one that gets furthest: the lantern takes no wrong turn that the machine does not have to take. */
  async function run(w, { from = machine.start, each, fast } = {}) {
    quit(); halt();
    const mine = turn, so = after(hands.machine, w, from), said = { ...answer(so), path: so.path }, list = [], quick = () => !!fast?.();
    stand(from); alone = { word: w, i: 0, over: false, yes: so.yes, stack: list }; pile.set([]); pile.blink(false); look.post.light = null; fresh(); hangs();
    if (!quick()) await rest(.45);
    for (const [k, i] of so.way.entries()) {
      if (mine !== turn) return said;
      const a = hands.arrow(i), way = so.way.slice(0, k + 1);
      if (a.out) list.pop(); if (a.in) list.push(a.in); tells(heap(list)); if (mine !== turn) return said;
      fresh();
      if (quick()) trail.put(from, way);
      else { noise(a.read || 'roll', where({ plate: i })); await new Promise(ok => trail.go(way, Math.min(1.5, trail.long(i) / SPEED / plan.s), ok)); if (mine !== turn) return said; noise('disc', where({ state: a.to })); }
      if (a.read) alone.i++; fresh();
      await each?.(a, alone.i, [...list]);
      if (mine === turn && !quick()) await rest(.2);
    }
    if (mine !== turn) return said;
    dark = so.stuck; look.post.light = so.yes ? 'yes' : 'no'; alone.over = true; fresh(); pile.blink(!so.yes && !so.left && !so.empty); noise(so.yes ? 'yes' : 'no', null, { delay: quick() ? 0 : .1 });
    return said;
  }

  /* ---------- Every frame ---------- */
  function dress(time) {
    const R = hands.reading, focus = R?.ready && (!R.over || R.free) ? R.at : null, blink = .5 + .5 * Math.sin(time * 6.5), lamp = here && !dark ? trail.at : null, under = here ? trail.on : null, pressed = R?.pressed ?? led ?? (under === null ? null : hands.arrow(under));
    const shut = R && hands.allowed.shut.length ? new Set(hands.arrows.filter(a => hands.shut(a.i)).map(a => a.i)) : null, soft = i => dims === true || dims.has?.(i) || shut?.has(i), feet = Math.abs((hero.y ?? y) - y) < RISE + .1 && !led ? hands.over : null;
    if (feet !== trodden) { trodden = feet; if (feet) noise('disc', where({ state: feet }), R ? {} : { gain: .5 }); }
    for (const d of look.discs.values()) {
      d.on = shown.discs; d.named = shown.names; d.twice = shown.finals && machine.finals.includes(d.id); d.trod = feet === d.id;
      let glow = null, much = 0;
      if (lamp === d.id || focus === d.id) { glow = TINT.hot; much = .62; }
      if (R?.over && R.at === d.id) { glow = R.yes ? TINT.good : TINT.bad; much = .55; }
      if (R && !R.ready && !R.over && R.at === d.id || R?.pressed?.to === d.id) { glow = TINT.hot; much = .25 + .5 * blink; }
      if (hint?.state === d.id) { glow = TINT.hot; much = .25 + .55 * blink; }
      if (blamed?.state === d.id) { glow = TINT.bad; much = .55 + .25 * blink; }
      if (glow) d.glow = glow; d.much = much;
    }
    const a = look.arms; a.on = shown.start && shown.discs; a.id = machine.start; a.glow = TINT.hot; a.much = hint?.start ? blink : 0;
    const is = (o, i) => o?.arrow !== undefined && hands.find(o.arrow) === i, writing = hands.pen?.i;
    for (const w of look.rails.values()) {
      const mine = w.letters.map(l => +l.slice(1)), off = mine.every(soft), away = focus && w.from !== focus;
      w.on = shown.rails && shown.discs; w.dim = off ? 1 : away ? .8 : 0; w.glow = TINT.hot; w.much = 0; w.flow = 0;
      if (pressed && mine.includes(pressed.i)) { w.much = .9; w.dim = 0; w.flow = 1; }
      if (mine.some(i => is(hint, i))) { w.much = blink; w.dim = 0; w.flow = 1; }
      if (mine.some(i => is(blamed, i))) { w.glow = TINT.bad; w.much = .75 + .25 * blink; w.dim = 0; }
    }
    for (const [i, f] of faces) {
      const p = f.p, on = pressed?.i === i;
      p.on = shown.rails && shown.discs && shown.plates; p.side = p.on ? 'word' : 'none'; p.down = on && !!R?.pressed; p.dim = (soft(i) || focus && p.from !== focus) && !on && talk?.i !== i ? 1 : 0;
      p.glow = is(blamed, i) ? '#ff8a70' : on || is(hint, i) && blink > .5 || writing === i ? '#fff0a0' : null; paint(i);
    }
    look.post.on = shown.post; key3?.(shown.rails && shown.plates && shown.discs);
  }
  /* A lantern that has gone out: no light on the ground round it, and its glass is dull. */
  const metal = [], pool = group.children.find(o => o.material?.uniforms?.much); look.lantern.g.traverse(o => { if (o.material?.vertexColors) metal.push(o.material); });
  let gleam = 1;
  function shine(dt) { gleam = still ? +!dark : ease(gleam, +!dark, dt, 14); for (const m of metal) m.color.lerpColors(DULL, CLEAR, gleam); if (pool) pool.material.uniforms.much.value *= gleam; }

  /* Whatever stands a hand high is a step, as on a floor: the plates with the names, and those of the arrows as high as they are under a foot. Otherwise he stands in them up to his laces. */
  const step = (what, { x, y: v }, w, h, high) => { const p = plan.world(x, v); return { what, high, solid: turned(p.x, p.z, w, h, plan.face - Math.PI, y, y, { cam: false, tag: 'plate' }) }; };
  const steps = [...[...plan.tags(lines).values()].map(b => step('names', b, b.w, b.h, TAG)), ...machine.moves.map((_, i) => step('plates', plates.at(i), size.w, size.h, ON))];
  const bed = () => { for (const o of steps) o.solid.y1 = shown.discs && shown[o.what] && (o.what === 'names' || shown.rails) ? y + o.high : y; };

  function update(dt, time, who = hero) {
    hero = who; if (!air) hands.feel(who.x, who.z, dt);
    for (const w of waits.splice(0)) if ((w.secs -= dt) > 0) waits.push(w); else w.done();
    trail.tick(dt);
    const l = look.lantern; l.on = here; l.moving = here && trail.on !== null; if (here) { l.x = trail.x; l.z = trail.y; }
    if (hands.pen) { const p = where({ plate: hands.pen.i }); if (Math.hypot(p.x - who.x, p.z - who.z) > 3.5) hands.write(null); }
    const c = plan.world(plan.box.x, plan.box.y), far = Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - Math.max(plan.box.w, plan.box.h) / 2);
    look.awake = far < 2.5 || here; bed(); dress(time); view.watch(dt, who, far); look.update(dt, time, far);
    shine(dt); if (still) { still = false; look.now(); }
    for (const f of faces.values()) { const box = f.p.g.children[0], P = plan.size.plate; box.scale.set(size.w / P, 1, size.h / P); }
    if (!theirs) pile.update(dt, time);
  }

  /* ---------- The panel ---------- */
  let wordNow = null, stackNow = null, asked = false;
  function fresh() {
    const R = hands.reading ?? alone;
    if (wordNow && R) wordNow.set(R.word, R.word ? R.i : null).look?.(R.over ? R.yes ? 'good' : 'bad' : '');
    if (stackNow && R) { const now = stackNow.items, to = R.stack; if (to.length === now.length + 1) stackNow.push(to.at(-1)); else if (to.length === now.length - 1) stackNow.pop(); else if (to.join() !== now.join()) stackNow.set(to); }
    if (asked !== !!hands.pen || hands.pen) { asked = !!hands.pen; panels(); }
  }
  function panel(...more) {
    const pen = hands.pen, R = hands.reading ?? alone;
    if (pen) { wordNow = stackNow = null; return row(...more, wordPiece(hands.cells(pen.i).map(v => v === null ? '?' : v || 'ε'), { at: pen.j, name: `Τι ${NAMES[pen.j]};` }), ...hands.signs(pen.j).map((t, i) => button(t, () => hands.choose(t), { key: `Digit${i + 1}` })), button('Άσε το', () => hands.write(null), { key: 'KeyQ' })); }
    if (!R) { wordNow = stackNow = null; return more.length ? row(...more) : null; }
    wordNow = wordPiece(R.word, { at: R.word ? R.i : null, name: 'Λέξη' }); stackNow = stackPiece(R.stack, { name: 'Στοίβα' });
    return row(wordNow, stackNow, ...more);
  }

  const solids = [...states.map(q => { const w = plan.world(q.x, q.y); return circle(w.x, w.z, r, y, y + RISE, { cam: false, tag: 'disc' }); }), ...steps.map(o => o.solid), ...theirs ? [] : pile.solids];
  if (plan.post) { const w = plan.world(plan.post.x, plan.post.y); solids.push(circle(w.x, w.z, .22, y, y + plan.post.tall, { cam: false, tag: 'post' })); }
  const root = new THREE.Group(); root.name = `stacker ${machine.id ?? ''}`; root.add(group); if (!theirs && pile.group) root.add(pile.group);
  const me = {
    group: root, solids, spots, plan, pile, update, where, inside: plan.inside, drawing: plan.drawing,
    show(o, { now = false } = {}) { Object.assign(shown, o); still ||= now; return me; }, plates(what) { shown.plates = what !== 'none'; return me; },
    dim(list) { dims = Array.isArray(list) ? new Set(list.map(hands.find)) : list === true ? true : new Set(); return me; },
    hint(o) { hint = o ?? null; pile.hint(!!o?.pile); return me; }, blame(o) { if (o) noise('blame'); blamed = o ?? null; return me; }, get blamed() { return blamed; },
    cell(i, j = null) { talk = i === null || j === null ? null : { i: hands.find(i), j: typeof j === 'string' ? CELLS.indexOf(j) : j }; return me; },
    name(id, words) { const d = look.discs.get(id); if (d && d.words !== words) { d.words = words; d.paint(); } return me; },
    sand(k) { look.sand(k); return me; }, light(what) { look.post.light = what ?? null; return me; }, get says() { return look.post.light; }, sign(text) { look.post.sign(text ?? null); return me; }, hang(w) { look.post.hang(w); return me; },
    /* walked */
    walk(w, o) { quit(); halt(); fed = alone = null; stand(null); look.post.light = null; hands.walk(w, o); hangs(); return me; }, end: () => hands.end(), rest() { quit(); halt(); fed = alone = null; stand(null); look.post.light = null; hands.rest(); hangs(); return me; },
    may(o) { hands.may(o); return me; }, get reading() { return hands.reading; }, get over() { return hands.over; },
    /* fed */
    feed: letter => feeds((fed?.word ?? '') + letter, false), put: word => follow(word ?? ''), get fed() { return fed && answer(fed); },
    unfeed: () => fed ? feeds([...fed.word].slice(0, -1).join(''), true) : Promise.resolve(null),
    /* alone */
    run, lamp(id) { quit(); stand(id); return me; }, get lit() { return here ? trail.at : null; }, get burns() { return here && !dark; }, hurry() { trail.hurry(); wake(); pile.hurry(); still = true; return me; },
    /* written */
    write: i => hands.write(i === null ? null : hands.find(i)), choose: t => hands.choose(t), clear() { blamed = null; hands.clear(); return me; }, text: hands.text, load(t) { blamed = null; hands.load(t); return me; },
    get machine() { return hands.machine; }, get arrows() { return hands.arrows; }, get missing() { return hands.arrows.filter(a => [a.read, a.out, a.in].some(v => v === null || v === undefined)).map(a => a.i); },
    panel,
    get frame() { return view.frame; }
  };
  return me;
}
