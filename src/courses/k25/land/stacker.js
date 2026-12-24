/* A stack machine on the ground (docs/places/mountain.md, 1 and 8), the αυτόματο στοίβας: a floor as floor.js has it, a pile beside it (pile.js), and on every
   arrow a plate with three cells as the exam writes them: what it reads, what it takes off the stack, what it puts on. ε is ''. Without a picture, for the
   tests: stackhands.js. It never says what is right, it only does what a stack machine does. Try it: ?place=k25/land-mountain

     const m = createStacker(game, machine, { y, pile, post, poles, on, silent, legend });   scene.add(m.group), world.solids.push(...m.solids), m.spots, m.update(dt, time, who)
       machine   as src/theory/pushdown.js: { id, alphabet: ['a', 'b'], stack: ['a'], states: [{ id, name, x, z?, y, loop }], start, finals,
                 moves: [['q_0', 'a', '', 'q_0', 'a'], …] }, and face, r, post as for createFloor (there too y of a state is the z of the world)
                 A cell that is null is a «?» which the player writes (see Writing)
       pile      { x, z, y, face, most } → the pile is built and is m.pile. Or one that is there already. Left out: a pile without a picture
       legend    true: a plate without an arrow in front of the drawing that says what the three cells are: «διαβάζει», «βγάζει», «βάζει»
       An arrow is told as { i, from, to, read, out, in }: i is its place in machine.moves. Where an arrow is asked for, i or [from, read] will do
       on        ready(id)   press(arrow)   the plate goes down, and the stack changes with it     back(arrow)   he went back, and so did the stack
                 step({ …arrow, n, left, word, stack })   he has arrived. n: letters read, left: those still to come, stack: from the bottom up
                 end({ word, left, at, stack, final, empty, yes })   the word is over: final and empty are the two things, yes is both (and nothing left)
                 wrong({ kind, … , at, want })   'stack': { arrow, top } the right letter, but the stack has not on top what the plate takes off (top: null, it is empty)
                                      'letter' { arrow }   'disc' { to }   'away' { arrow }   as in a floor
                 stuck({ at, want, left, stack, arrow })   with 'stack' or without any arrow: from here nothing can be read. It is for the place to call m.end()
                 cell({ i, cell, sign })  write({ i, cells })
   Walking   m.walk('aabb', { from, stack = [] })   m.end()   m.rest()   m.reading → null or { word, i, letter, at, ready, pressed, over, stack, open: [arrows he may take now] }
             An arrow that reads ε may be taken whenever the stack allows it. The word is over with its last letter, unless an arrow with ε can still be taken
   Alone     await m.run('aabb', { from, each, fast })   the lantern reads it → { word, left, at, stack, final, empty, yes, path: [ids] }   each(arrow, n, stack): after every arrow
             m.lamp(id | null)   m.hurry()
   Seen      show  dim  hint  blame  name  sand  light  sign  hang  where  inside  frame  drawing   as in a floor, where an arrow is { arrow: i }
             m.cell(i, 0 | 1 | 2 | null)   this cell of the plate has a yellow ground while somebody talks about it     m.plates('none' | 'cells')   all plates
   Writing   m.write(i | null)   the plate is open: m.panel() has the symbols as buttons, one cell after the other (on.panel(): it is another now). on.write when all three are there. m.may({ write: true }):
             E at a plate with cells of the player's does the same     m.text()  m.load(text)  m.clear()   what the player wrote, as one text
             m.machine   { alphabet, stack, states: [ids], start, finals, moves } as it lies there, for src/theory/pushdown.js
   Panel     m.panel(…more) → for game.panel(): the word with its letter, and the stack, both always as they are now, while he walks and while the lantern runs. While a plate is open: the buttons.
             on.panel()   it is another one now: game.panel(m.panel()) again */
import { circle } from '../../../engine/physics.js';
import { accepts, run as runs } from '../../../theory/pushdown.js';
import { button, row, stack as stackPiece, word as wordPiece } from '../../../ui/pieces.js';
import { TINT, createLook } from './look.js';
import { createPile } from './pile.js';
import { RISE, createPlan } from './plan.js';
import { CELLS, cellplan, createStackHands, key } from './stackhands.js';
import { INK, THREE } from './tools.js';

const SPEED = 7.5, CELL = .54, HIGH = .7;   /* the lantern, metres a second. A cell of a plate at r 1.7 */
export const NAMES = ['διαβάζει', 'βγάζει', 'βάζει'];
const nothing = { items: [], push(s) { this.items.push(s); }, pop() { return this.items.pop() ?? null; }, set(l) { this.items = [...l]; }, blink() {}, hint() {}, shake() {}, hurry() {}, update() {}, solids: [], group: null, where: null };

export function createStacker(game, machine, { y = 0, pile: place = null, post, poles, on = {}, silent = false, legend = false } = {}) {
  const ids = machine.moves.map((_, i) => key(i)), plan = createPlan({ ...machine, alphabet: ids, miss: [] }, { y, post: post === undefined ? machine.post : post, poles }), { r, states } = plan, s = Math.max(plan.s, .6);
  const size = { w: CELL * 3 * s, h: HIGH * s }, plates = cellplan(plan, machine.moves, size), look = createLook(game, plan);
  const tell = (what, e) => on[what]?.(e), noise = (what, at, o) => { if (!silent) game.sound?.(what, { ...at && { x: at.x, z: at.z }, ...o }); };
  const spot3 = (p, up) => { const w = plan.world(p.x, p.y); return { x: w.x, y: y + up, z: w.z }; };
  const pile = place === null ? { ...nothing, items: [] } : place.push ? place : createPile(game, { id: machine.id, y, face: plan.face + Math.PI, silent, ...place });
  const shown = { discs: true, names: true, rails: true, start: true, finals: true, plates: true, post: true };
  let dims = new Set(), hint = null, blamed = null, lit = null, lamp = null, going = null, hero = { x: 0, z: 0 }, still = true, talk = null, alone = null;

  const hands = createStackHands(machine, { plan, tread: plates.tread, on: {
    laid(list) { pile.set(list); pile.blink(false); fresh(); }, changed() { fresh(); },
    stack({ out, in: put }) { if (out) pile.pop(); if (put) pile.push(put); fresh(); },
    ready(id) { look.post.light = null; noise('disc', where({ state: id })); fresh(); tell('ready', id); },
    press(a) { noise(a.read || 'disc', where({ plate: a.i })); fresh(); tell('press', a); }, back(a) { noise('back'); fresh(); tell('back', a); },
    step(e) { noise('disc', where({ state: e.to })); fresh(); tell('step', e); },
    end(e) { look.post.light = e.yes ? 'yes' : 'no'; pile.blink(!e.empty); noise(e.yes ? 'yes' : 'no', null, { delay: .45 }); fresh(); tell('end', e); },
    wrong(e) { const p = e.kind !== 'disc' && e.arrow && look.plates.get(`${e.arrow.from} ${key(e.arrow.i)}`); if (p) p.shake = 1; if (e.kind === 'stack') pile.shake(); noise('stuck'); tell('wrong', e); },
    stuck(e) { tell('stuck', e); }, cell(e) { noise('flip'); tell('cell', e); }, write(e) { noise('disc'); if (blamed?.arrow === e.i) blamed = null; tell('write', e); }
  } });

  function where({ state, plate, arrow, rail, post: top, pile: heap } = {}) {
    if (top) return plan.post && spot3(plan.post, plan.post.tall + .5);
    if (heap) return pile.where;
    if (state) return plan.state(state) ? spot3(plan.state(state), 1.1) : null;
    const p = plates.at(hands.find(plate ?? arrow ?? rail));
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
  function build() {
    const list = plan.rails(hands.arrows.map(a => [a.from, key(a.i), a.to])).map(w => ({ ...w, plates: Object.fromEntries(w.letters.map(l => [l, plates.at(+l.slice(1))])) }));
    look.set(list, true);
    for (const p of look.plates.values()) {
      const i = +p.letter.slice(1), { w, h } = size;
      p.signs.letter?.remove(); delete p.signs.letter;
      p.signs.word = game.writing({ on: p.g, face: 'up', look: Math.PI, fine: 120, ink: INK, at: { x: 0, y: .1, z: 0 }, w, h, ground: TINT.cream, draw: () => {} });
      p.side = 'word'; p.now(); faces.set(i, { p, sign: p.signs.word, was: null }); paint(i);
    }
  }
  build();
  let key3 = null;
  if (legend) {
    const w = 5.1 * s, h = .78 * s, c = w / 3, spot = legend === true ? { x: plan.box.x, y: plan.box.y + plan.box.h / 2 + .75 } : plan.page(legend.x, legend.z);
    key3 = game.writing({ on: group, face: 'up', look: Math.PI, at: { x: spot.x, y: .02, z: spot.y }, w, h, fine: 110, ink: INK, ground: TINT.cream, draw(p) {
      p.box(0, 0, w, h, { line: 0, fill: TINT.cream }); NAMES.forEach((t, j) => p.text(t, c * (j + .5), h / 2, { size: h * .62, wide: c * .92 }));
      for (const j of [1, 2]) p.line([[c * j, .05], [c * j, h - .05]], { line: .035 }); p.box(.025, .025, w - .05, h - .05, { line: .05 });
    } });
  }

  /* ---------- What E does ---------- */
  const spots = machine.moves.flatMap((_, i) => { if (!hands.own(i)) return []; const p = spot3(plates.at(i), 0); return [{ id: `${machine.id ?? 'stack'}-cell-${i}`, x: p.x, z: p.z, y, w: .8, d: .4, reach: .9, verb: 'Γράψε', title: () => `Πλάκα · ${plan.state(hands.arrow(i).from).name}`, when: () => hands.allowed.write && !hands.pen, do() { hands.write(i); noise('flip', p); } }]; });

  /* ---------- The lantern ---------- */
  function stand(id) { going?.done(); going = null; lamp = plan.state(id) ? id : null; look.lantern.moving = false; look.lantern.on = !!lamp; if (lamp) { const p = plan.seat(lamp); look.lantern.x = p.x; look.lantern.z = p.y; } }
  const rest = secs => new Promise(done => { going = { rest: secs, done }; });
  async function roll(a, fast) {
    if (a.out) pile.pop(); if (a.in) pile.push(a.in); fresh();
    if (fast) return stand(a.to);
    const pts = plan.path(a.from, a.to), long = pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
    noise(a.read || 'roll', where({ plate: a.i })); lit = a; look.lantern.moving = true; lamp = null;
    await new Promise(done => { going = { pts, s: 0, long, speed: Math.max(SPEED * plan.s, long / 1.5), done }; });
    lit = null; going = null; stand(a.to); noise('disc', where({ state: a.to }));
  }
  /** The way that accepts, or else the one that gets furthest: the lantern takes no wrong turn that the machine does not have to take. */
  async function run(w, { from = machine.start, each, fast } = {}) {
    hands.rest(); alone = { word: w, i: 0, over: false }; pile.set([]); pile.blink(false); look.post.light = null; stand(from); fresh(); tell('panel');
    const now = { ...hands.machine, start: from }, quick = () => !!fast?.(), { trace } = runs(now, w), path = [from];
    if (!quick()) await rest(.45);
    let left = w, n = 0;
    for (const t of trace.slice(1)) {
      const a = hands.arrow(t.move);
      await roll(a, quick()); path.push(a.to); left = t.left; if (a.read) n++; alone.i = n; fresh();
      await each?.(a, n, [...pile.items]);
      if (!quick()) await rest(.2);
    }
    const at = path.at(-1), final = machine.finals.includes(at), empty = !pile.items.length, yes = accepts(now, w);
    look.post.light = yes ? 'yes' : 'no'; alone.over = true; fresh(); pile.blink(!yes && !left && !empty); noise(yes ? 'yes' : 'no', null, { delay: quick() ? 0 : .1 });
    return { word: w, left, at, stack: [...pile.items], final, empty, yes, path };
  }

  /* ---------- Every frame ---------- */
  function dress(time) {
    const R = hands.reading, focus = R?.ready && !R.over ? R.at : null, blink = .5 + .5 * Math.sin(time * 6.5), pressed = R?.pressed ?? lit, soft = i => dims === true || dims.has?.(i), open = new Set(R?.open.map(a => a.i));
    for (const d of look.discs.values()) {
      d.on = shown.discs; d.named = shown.names; d.twice = shown.finals && machine.finals.includes(d.id);
      let glow = null, much = 0;
      if (lamp === d.id || focus === d.id) { glow = TINT.hot; much = .62; }
      if (R?.over && R.at === d.id) { glow = look.post.light === 'yes' ? TINT.good : TINT.bad; much = .55; }
      if (R && !R.ready && R.at === d.id || R?.pressed?.to === d.id) { glow = TINT.hot; much = .25 + .5 * blink; }
      if (hint?.state === d.id) { glow = TINT.hot; much = .25 + .55 * blink; }
      if (blamed?.state === d.id) { glow = TINT.bad; much = .55 + .25 * blink; }
      if (glow) d.glow = glow; d.much = much;
    }
    const a = look.arms; a.on = shown.start && shown.discs; a.id = machine.start; a.glow = TINT.hot; a.much = hint?.start ? blink : 0;
    const is = (o, i) => o?.arrow !== undefined && hands.find(o.arrow) === i, writing = hands.pen?.i;
    for (const w of look.rails.values()) {
      const mine = w.letters.map(l => +l.slice(1)), off = mine.every(soft), away = focus && w.from !== focus;
      w.on = shown.rails && shown.discs; w.dim = off ? 1 : away ? .8 : 0; w.run = off || away ? 0 : 1; w.glow = TINT.hot; w.much = 0;
      if (pressed && mine.includes(pressed.i)) { w.much = .9; w.dim = 0; w.run = 1; }
      if (mine.some(i => is(hint, i))) { w.much = blink; w.dim = 0; w.run = 1; }
      if (mine.some(i => is(blamed, i))) { w.glow = TINT.bad; w.much = .75 + .25 * blink; w.dim = 0; }
    }
    for (const [i, f] of faces) {
      const p = f.p, on = pressed?.i === i;
      p.on = shown.rails && shown.discs && shown.plates; p.side = p.on ? 'word' : 'none'; p.down = on && !!R?.pressed; p.dim = soft(i) || focus && p.from !== focus && !on ? 1 : 0;
      p.glow = is(blamed, i) ? '#ff8a70' : on || is(hint, i) && blink > .5 || writing === i ? '#fff0a0' : null; paint(i);
    }
    look.post.on = shown.post; key3?.show(shown.rails && shown.plates && shown.discs);
  }
  function update(dt, time, who = hero) {
    hero = who; hands.feel(who.x, who.z);
    if (going?.pts) {
      const g = going; g.s = Math.min(g.long, g.s + dt * g.speed);
      let d = g.s, i = 1;
      for (; i < g.pts.length - 1; i++) { const l = Math.hypot(g.pts[i][0] - g.pts[i - 1][0], g.pts[i][1] - g.pts[i - 1][1]); if (d <= l) break; d -= l; }
      const [a, b] = [g.pts[i - 1], g.pts[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      look.lantern.x = a[0] + (b[0] - a[0]) * Math.min(1, d / l); look.lantern.z = a[1] + (b[1] - a[1]) * Math.min(1, d / l);
      if (g.s >= g.long) g.done();
    } else if (going && (going.rest -= dt) <= 0) { const { done } = going; going = null; done(); }
    if (hands.pen) { const p = where({ plate: hands.pen.i }); if (Math.hypot(p.x - who.x, p.z - who.z) > 3.5) hands.write(null); }
    dress(time);
    const c = plan.world(plan.box.x, plan.box.y);
    look.update(dt, time, Math.max(0, Math.hypot(who.x - c.x, who.z - c.z) - Math.max(plan.box.w, plan.box.h) / 2));
    if (still) { still = false; look.now(); }
    for (const f of faces.values()) { const box = f.p.g.children[0], P = plan.size.plate; box.scale.set(size.w / P, 1, size.h / P); }
    if (!place?.push) pile.update(dt, time);
  }

  /* ---------- The panel ---------- */
  let wordNow = null, stackNow = null, asked = false;
  function fresh() {
    const R = hands.reading ?? alone;
    if (wordNow && R) wordNow.set(R.word, R.word ? R.i : null).look?.(R.over ? look.post.light === 'yes' ? 'good' : 'bad' : '');
    if (stackNow) { const now = stackNow.items, to = R?.stack ?? pile.items; if (to.length === now.length + 1) stackNow.push(to.at(-1)); else if (to.length === now.length - 1) stackNow.pop(); else if (to.join() !== now.join()) stackNow.set(to); }
    if (asked !== !!hands.pen || hands.pen) { asked = !!hands.pen; tell('panel'); }
  }
  function panel(...more) {
    const pen = hands.pen, R = hands.reading ?? alone;
    if (pen) { wordNow = stackNow = null; return row(...more, wordPiece(hands.cells(pen.i).map(v => v === null ? '?' : v || 'ε'), { at: pen.j, name: `Τι ${NAMES[pen.j]};` }), ...hands.signs(pen.j).map((t, i) => button(t, () => hands.choose(t), { key: `Digit${i + 1}` })), button('Άσε το', () => hands.write(null), { key: 'KeyQ' })); }
    if (!R) { wordNow = stackNow = null; return more.length ? row(...more) : null; }
    wordNow = wordPiece(R.word, { at: R.word ? R.i : null, name: 'Λέξη' }); stackNow = stackPiece(R.stack ?? pile.items, { name: 'Στοίβα' });
    return row(wordNow, stackNow, ...more);
  }

  const solids = [...states.map(q => { const w = plan.world(q.x, q.y); return circle(w.x, w.z, r, y, y + RISE, { cam: false, tag: 'disc' }); }), ...place?.push ? [] : pile.solids];
  if (plan.post) { const w = plan.world(plan.post.x, plan.post.y); solids.push(circle(w.x, w.z, .22, y, y + plan.post.tall, { cam: false, tag: 'post' })); }
  const root = new THREE.Group(); root.name = `stacker ${machine.id ?? ''}`; root.add(group); if (pile.group && !place?.push) root.add(pile.group);
  const me = {
    group: root, solids, spots, plan, pile, update, where, inside: plan.inside,
    show(o, { now = false } = {}) { Object.assign(shown, o); still ||= now; return me; }, plates(what) { shown.plates = what !== 'none'; return me; },
    dim(list) { dims = Array.isArray(list) ? new Set(list.map(hands.find)) : list === true ? true : new Set(); return me; },
    hint(o) { hint = o ?? null; pile.hint(!!o?.pile); return me; }, blame(o) { if (o) noise('blame'); blamed = o ?? null; return me; }, get blamed() { return blamed; },
    cell(i, j = null) { talk = i === null || j === null ? null : { i: hands.find(i), j: typeof j === 'string' ? CELLS.indexOf(j) : j }; return me; },
    name(id, words) { const d = look.discs.get(id); if (d && d.words !== words) { d.words = words; d.paint(); } return me; },
    sand(k) { look.sand(k); return me; }, light(what) { look.post.light = what ?? null; return me; }, sign(text) { look.post.sign(text ?? null); return me; }, hang(w) { look.post.hang(w); return me; },
    walk(w, o) { alone = null; look.post.light = null; stand(null); hands.walk(w, o); return me; }, end: () => hands.end(), rest() { alone = null; hands.rest(); look.post.light = null; return me; }, get reading() { return hands.reading; }, get over() { return hands.over; },
    run, lamp(id) { stand(id); return me; }, get lit() { return lamp; }, hurry() { const g = going; going = null; g?.done(); pile.hurry(); still = true; return me; },
    may(o) { hands.may(o); return me; }, write: i => hands.write(i === null ? null : hands.find(i)), put: (i, j, sign) => hands.put(hands.find(i), j, sign), choose: t => hands.choose(t), clear() { blamed = null; hands.clear(); return me; },
    text: hands.text, load(t) { blamed = null; hands.load(t); return me; }, get machine() { return hands.machine; }, get arrows() { return hands.arrows; }, get missing() { return hands.arrows.filter(a => [a.read, a.out, a.in].some(v => v === null || v === undefined)).map(a => a.i); },
    panel,
    /* The pile is in the picture too: the stack is half of what there is to see. */
    frame: (() => { const at = place?.x !== undefined ? plan.page(place.x, place.z).x : plan.box.x, x0 = Math.min(plan.box.x - plan.box.w / 2, at - .7), x1 = Math.max(plan.box.x + plan.box.w / 2, at + .7), tall = plan.box.h > 10, c = plan.world((x0 + x1) / 2, plan.box.y + 1.2 * plan.s); return { yaw: plan.face, pitch: plan.s > .7 ? .98 : .9, reach: plan.s > .7 ? tall ? 12.8 : 11.5 : 7, across: Math.max(6.5, Math.min(22, x1 - x0 + 3)), about: { x: c.x, z: c.z, k: .6 } }; })()
  };
  return me;
}
