/* The bakery errand, beside the road to the painter. createCuckoo owns the spots, camera, optional goal and grandma's place
   while the pigeon is here. alive keeps the clock running on either bank. baking.js moves the baker, drawing.js reads the floor.
   The second pull and the last golden tray count when seen. story restores the views and what they carry with each unread line. A sequence yields only to game time. E can hurry the walk without answering the question at its end. */
import { button, row } from '../../../ui/pieces.js';
import { AT, SHOP } from './oven.js';
import { BIRD as B, CARDS as C, LINES, ORDER as G } from './lines.js';
import { WORDS, accident, alone, answer, beginTray, calls, fail, phase, tray } from './play.js';
import { drawing, EDGE, side } from './drawing.js';
import { baking, brisk, run } from './baking.js';

const BASKET = { x: 10.15, z: 20.6, yaw: -1.08 }, GUARD = .45;
/* How much faster than in her daily round she works while he can only watch: with him as the cuckoo, and with his own cuckoo. AGAIN: what he has seen before. HURRY: with E.
   LET: a direction pushed for so long, and not still held from before the lens left him, takes him away. */
const BRISK = 1.3, BAKES = 1.4, AGAIN = 1.5, HURRY = 5, LET = .3;
const at = ([x, y, z]) => ({ x, y, z }), spot = (id, p, verb, title, reach, when, act) => ({ id, ...at(p), y: 3, w: .34, d: .34, verb, title, reach, when, do: act });
/* Leave the uncovered part of a phone for the drawing: above the paper upright, to its right on its side. */
function paper(w, h) {
  if (w < h) return { from: { x: -2.35, y: 22, z: 33.65 }, at: { x: -2.35, y: 3, z: 33.64 }, across: 15.8 };
  const narrow = w < 900;
  const x = narrow ? -14.2 : -11.2;
  return { from: { x, y: 20, z: 28 }, at: { x, y: 3, z: 23 }, across: narrow ? 39.5 : 32 };
}

export async function createCuckoo(game, room, pop, granny, story, spots, rest) {
  const { hero: h, mem, shared } = game, { oven } = room, { tell, panel } = story, lady = granny.who;
  const { lessons } = story;
  lessons.add(null, { bun: B.first, offer: B.offer, gold: B.sings, parcel: B.wrap });
  lessons.add('baker', { burnt: B.burn.parts.burnt });
  lessons.add('granny', { listen: B.listen, drawing: B.road, 'sheet-cuckoo': B.solved });
  const design = await drawing(game, room, story, test, rest), { D } = design, baker = baking(pop, oven);
  /* The answer buttons sit across the bottom on a tall phone. Put the knob just above them. */
  const lens = name => (w, h) => name === 'clockface' && w < h ?
    { from: { x: 4.26, y: 4.04, z: 21.67 }, at: { x: 4.71, y: 4.41, z: 19.74 }, across: 1.52, alone: true } :
    { ...oven.lens(name, w, h), alone: name === 'clockface' }, bakery = lens('bakery'), clock = lens('clockface');
  /* When she explains the clock the dialogue covers the bottom of the picture. Keep the chain above it. */
  const closed = (w, h) => w < h ? clock(w, h) : { from: { x: 4.24, y: 4.42, z: 22.56 }, at: { x: 4.68, y: 4.49, z: 19.65 }, across: 2, alone: true };
  const perch = { from: { x: 4.12, y: 4.79, z: 21.64 }, at: at(AT.door), across: 1.53, alone: true };
  const bun = () => {
    const { x, y, z, yaw } = lady;
    return { from: { x: x + 2.78 * Math.sin(yaw), y: y + 1.65, z: z + 2.78 * Math.cos(yaw) }, at: { x, y: y + .97, z }, across: 1.62, alone: true };
  };
  /* From her side, as high as her hat, so that one sees the tray from above and her boots under it. Her clock and her oven are behind her, and grandma beside the drawing is out of it. */
  const shownTray = { from: { x: 6.3, y: 4.62, z: 24.85 }, at: { x: 5.52, y: 3.82, z: 22.4 }, across: 1.9, alone: true };
  const basket = { from: { x: 10.4, y: 4.65, z: 21.87 }, at: { x: 9, y: 3.8, z: 19.8 }, across: 2.4 };
  /* Read the stamp from the front of the parcel itself. Grandma may have turned to answer him. Not from nearer: whoever is within 2.4 m of the lens dissolves (granny.js), and her wings are before the parcel. */
  const parcel = () => {
    const m = oven.parcel.matrixWorld.elements, a = Math.max(-1.04, Math.min(1.04, Math.atan2(m[8], m[10]))), x = m[12], y = m[13] + .14, z = m[14];
    return { from: { x: x + Math.sin(a) * 2.6, y: y + .24, z: z + Math.cos(a) * 2.6 }, at: { x, y, z }, across: 1.4, alone: true };
  };
  const door = () => Math.hypot(h.x - SHOP[0], h.z - SHOP[2], h.y - 3);
  const near = () => granny.here && door() <= 12, now = () => phase(mem, near());
  const under = () => Math.abs(h.y - 3) < 1 && Math.hypot(h.x - AT.under[0], h.z - AT.under[2]) < 1.12;
  let post = null, view = null, task = null, work = null, fast = false, stood = 0, watching = false, waiting = false, asking = null, yes = null, since = 0, visit = 0, loose = false, pushed = 0, gone = false;
  let day = null, pulls = 0, sound = false, served = null, opening = false, question = 0;
  function send(p) {
    if (p === post || !granny.here) return;
    post = p;
    if (p) granny.walks.send(lady, p); else granny.walks.beside(lady);
  }
  /** The picture changes now, and she is in the next one or crosses it: there she stands already. */
  function stand(p) {
    if (post !== p || Math.hypot(lady.x - p.x, lady.z - p.z) > .3) { granny.walks.halt(lady); lady.place(p.x, p.z, p.yaw, 3); }
    post = p;
  }
  /** Only whoever had something in her hands is told to let them down. As he leaves the town all this is put away, and she walks beside him with nothing: told to stand there she glided into the plain without moving a leg (the user, 27/12/2026). */
  function carry(what) { const held = lady.carry(what); if (what || held) lady.pose(what ? 'hold' : 'idle'); }
  lessons.moment('bun burnt offer listen drawing gold parcel sheet-cuckoo', { near, place: () => at(AT.under), goal: G.under });
  lessons.moment('bun', { holds: true, views: { bun: basket, black: bun, clock: closed }, between(key) { if (key === 'black') carry(oven.bun); }, finish() { carry(null); } });
  lessons.moment('listen drawing', { before() { stand(BASKET); } });
  lessons.moment('sheet-cuckoo', { before() { stand(EDGE); } });
  lessons.moment('drawing', { views: { memory: bakery, drawing: D }, between(key) { if (key === 'drawing') send(EDGE); } });
  lessons.moment('burnt offer', { view: bakery, before() { stand(BASKET); } });
  const resumeBaking = () => { if (!work) baker.release(); };
  lessons.moment('gold', { before() { stand(EDGE); baker.greet(); oven.basket('gold').put('counter', 'gold').steam(true); }, finish: resumeBaking, views: { gold: bakery, memory: D } });
  lessons.moment('parcel', { before() { stand(BASKET); baker.offer(); baker.carry('parcel'); }, finish: resumeBaking, views: { give: bakery, thanks: bakery, paper: parcel, ask: bakery }, between(key) { if (key !== 'give') { baker.carry(null); carry(oven.parcel); } } });
  const done = () => !story.talking;
  function hurry() { if (story.talking) return false; fast = true; }
  function begin(name, steps) {
    if (work) return;
    if (design.open) design.update(false);
    task = name; work = run(steps); fast = loose = false; pushed = 0;
    h.freeze('calm');   /* the lens leaves him. With the key held he ran on blindly, before the clock and before the oven */
    game.keys({ KeyE: hurry, Enter: hurry });
  }
  function end() {
    work = task = asking = view = null; fast = false; panel(null); game.keys(null); h.freeze(false); baker.release();
  }
  function away() {
    story.paper?.remove();
    visit++; opening = waiting = watching = false;
    if (task === 'trial') {
      design.mark();
      if (mem.sings) { D.lamp('p0'); oven.basket('gold').put('counter', 'gold').steam(true); }
      else oven.put('counter').steam(false);
    }
    if (work) end(); else if (lessons.returning && (lessons.has('gold') || lessons.has('parcel'))) baker.release();
    if (design.open) design.update(false);
    carry(null); if (post) send(null);
    if (mem.called && mem.called < 5) { mem.called = beginTray(mem.called); game.keep(); }
    if (!mem.sings) { D.light(null); D.lamp(null); D.glow(null); }
  }
  /** Whoever pushes a direction anew wants to go. The key he came with says nothing until it is let go. */
  function leaves(dt) {
    const { ahead = 0, right = 0 } = game.input ?? {};
    if (Math.hypot(ahead, right) < .3) { loose = true; pushed = 0; } else if (loose) pushed += dt;
    return pushed > LET;
  }
  function start() {
    visit++; post = null;
    /* Coming over the bridge can be the middle of a tray, already visible from the plain. */
    if (day && mem.sings && !lessons.has('parcel') && !lessons.has('gold')) { design.sign(); return; }
    if (day) baker.release();
    day = served = null; sound = false; pulls = 0;
    if (mem.called) { mem.hung ??= mem.called; mem.called = beginTray(mem.called); }
    design.load();
    if (mem.sings) { shared.buns = 'good'; oven.basket('gold').put('counter', 'gold').steam(true); }
  }

  /* ---------- The black bun, then the tray everyone has been waiting for ---------- */
  function first() {
    mem.baker = 1; shared.buns ??= 'burnt'; game.keep();
    lessons.say('bun');
  }
  function* burn() {
    const quick = steps => brisk(BRISK, steps), read = function* () { yield done; fast = false; };   /* one E, one step */
    view = bakery; stand(BASKET); yield .47;
    tell('baker', B.burn.parts.pull); yield* quick(baker.ready()); yield* quick(baker.put()); yield* quick(baker.pull()); oven.chain(); yield .58; yield* read();
    tell('baker', B.burn.parts.second); yield* quick(baker.flip()); yield* read();
    yield* quick(baker.pull()); oven.chain(); view = perch; oven.cuckoo();
    yield () => oven.state.out >= .9;
    mem.baker = 2; mem.called = 0; lessons.owe('burnt', 'offer');
    yield .68; view = bakery;
    lessons.read('burnt'); yield* quick(baker.flip(true)); yield* quick(baker.take('black')); yield* read();
    yield* quick(baker.serveBurnt()); baker.clear();
    lessons.read('offer'); yield done; waiting = true;
  }
  /* A word and the buttons are one panel, so the thumbs and the goal always leave room for both. */
  function choose(y) {
    if (asking === null || game.time - since < GUARD || alone(mem, asking) && y !== calls(asking)) return;
    yes = y; asking = null;
  }
  function card(i, ask = false) {
    panel('tray ' + i + ask, () => {
      const part = document.createElement('div'); part.className = 'piece word cuckoo-card';
      part.textContent = ask && i > 2 ? C.more : 'Λέξη: ' + (WORDS[i] || 'ε');
      if (!i) { const note = document.createElement('small'); note.textContent = C.empty; part.append(note); }
      const buttons = ask ? [true, false].filter(y => !alone(mem, i) || y === calls(i)).map(y => {
        const b = button(y ? C.yes : C.no, () => choose(y), { key: y ? 'KeyE' : 'KeyQ' }); if (!y) delete b.dataset.key; return b;
      }) : [];
      const r = row(part, ...buttons); r.classList.add('cuckoo-tray'); return r;
    });
  }
  function* mistake(i, trial) {
    const a = accident(i), quick = steps => brisk(BRISK, steps), what = ['', 'pale', 'black'][a];
    if (trial) {
      view = bakery; baker.back();
      if (a === 2) yield* quick(baker.flip(true));
      yield* baker.fetch(what); view = shownTray; baker.shows(); yield 1.6; view = D;
    } else {
      if (a === 2) yield* quick(baker.flip(true));
      yield* quick(baker.take(what));
    }
    tell('baker', (trial ? B.trial : B.tray)[a]); yield done;
    oven.smoke(false);
  }
  function* trays() {
    const quick = steps => brisk(BRISK, steps);
    view = bakery; stand(BASKET);
    while (mem.called < 5) {
      const i = mem.called, second = i > 2, fresh = i === beginTray(i);
      if (fresh) {
        question = i; baker.clear(); card(second ? 2 : 0); yield* quick(baker.ready()); yield .42;
        if (second && !mem.listened) { mem.listened = true; lessons.say('listen'); yield done; }
      }
      if (i) {
        /* What she does with the tray is not to be seen now, and nobody looks at a wall for eight seconds. A moment of silence, and there she comes. */
        if (second) { view = clock; panel(null); baker.done(calls(i)); yield .9; }
        else if (calls(i)) { yield* quick(baker.knead(.45)); yield* quick(baker.flip()); } else yield* quick(baker.put());
        yield* quick(baker.pull()); oven.chain(); question = i;
      }
      /* After the third miss grandma answers the question actually before him. Restarting a tray may have changed it. */
      if (alone(mem, i)) { tell('granny', B.call[+calls(i)]); yield done; }
      fast = false; since = game.time; asking = i; card(i, true);
      game.keys({ KeyE: () => choose(true), Enter: () => choose(true), KeyQ: () => choose(false) });
      yield () => asking === null;
      game.keys({ KeyE: hurry, Enter: hurry });
      view = bakery; card(i);
      if (yes) { h.act('cheer'); game.sound('coo', at(AT.under)); }
      const right = answer(mem, yes); if (mem.called === WORDS.length) lessons.owe('drawing'); else game.keep();
      if (right) { D.hang(WORDS[i], side(i)); D.light(side(i)); }
      /* After listening, enough time to read the whole word before looking up again. */
      yield second && right && !yes ? 2.05 : second ? .82 : .48;
      if (!right) {
        yield* mistake(i, false);
        const n = mem.fails[tray(i)];
        if (n === 2) { tell('granny', B.think[+second]); yield done; }
      } else if (yes) {
        yield* quick(baker.take('gold')); yield* quick(baker.serve());
        if (!second) { tell('baker', B.gold); yield done; }
      }
    }
    panel(null); D.light(null); question = 5;
    lessons.read('drawing'); yield done; send(EDGE);
  }

  /* ---------- A real bake. Under the awning for the work, overhead for each pull. ----------
     The lens cuts from the oven to the drawing, and what she walks meanwhile nobody waits for. The second tray goes quicker than the first, and all of it once he has seen her bake with his cuckoo. */
  function lamp(i, bad) {
    const out = D.finals.includes(D.lit);
    if (out) oven.cuckoo();
    D.light(out ? 'yes' : 'no'); D.glow(WORDS[i]);
    if (bad) D.blame({ word: WORDS[i] });
    return out;
  }
  function test(d) {
    const seen = ['start', 'same', 'extra', 'missing'].some(k => mem.fails?.[k]) ? AGAIN : 1;
    if (d) { fail(mem, d.type); design.wrong(d); game.keep(); }
    begin('trial', trial(d, seen));
  }
  function* trial(d, seen) {
    stand(EDGE); baker.hold(); baker.begins(); D.lamp('p0'); D.blame(null); D.blame({ word: null }); D.light(null); D.glow(null);
    const last = d?.word.length ?? 4;
    for (let i = 0; i <= last; i++) {
      const pace = BAKES * seen * (i > 2 ? 1.25 : 1), quick = steps => brisk(pace, steps);
      view = bakery; fast = false;   /* one E, one step: the E of an impatient hand does not take the whole bake away */
      if (!i || i === 3) { yield* quick(baker.ready()); baker.look(); yield .42 / seen; }
      if (i) {
        if (calls(i)) { baker.back(); yield* quick(baker.flip()); } else yield* quick(baker.put());
        view = D; baker.leaves(); yield* quick(baker.pull()); oven.chain(); D.roll('a'); yield () => !!D.lit;
      } else view = D;
      const bad = d && i === last, out = lamp(i, bad);
      yield (out ? .51 : .85) / seen;
      if (out) { view = perch; yield 1.09 / seen; }
      if (bad) {
        fast = false;
        const n = mem.fails[d.type]; design.mark();
        yield* mistake(i, true);
        if (n > 1) { tell('granny', n === 2 ? B.second[d.type] : B.together[d.help]); yield done; }
        return;
      }
      if (out) {
        view = bakery;
        yield* quick(baker.gold(() => {
          if (i !== last) return;
          mem.sings = true; shared.buns = 'good'; lessons.owe('gold');
          game.won(['dfa-design', 'dfa-state-meaning'], { spot: 'cuckoo' });
        }));
      }
    }
    yield* brisk(BAKES, baker.approach());
    lessons.read('gold'); yield done;
  }
  function* wrap() {
    view = bakery; stand(BASKET); day = served = null; baker.clear();
    yield* brisk(BRISK, baker.wrap(() => { mem.took = true; lessons.owe('parcel'); }));
    lessons.read('parcel');
    yield done; send(EDGE);
  }
  async function write() {
    const v = visit; opening = true;
    try {
      const { JUN15_1A } = await import('./papers.js');
      if (v !== visit || now() !== 'paper') return;
      await story.exam('cuckoo', JUN15_1A, { by: 'granny', after: [B.solved], view: paper, tag: G.paper.tag, skills: ['exponent-pattern', 'empty-word', 'one-letter-lengths', 'exam-regular-answer'] });
      if (v === visit && mem.sheets?.cuckoo) { design.sign(); carry(null); }
    } finally { if (v === visit) opening = false; }
  }

  /* Only one lantern. Even two pulls within one roll both count. Wait for its arrival before moving a tray. */
  function ring() { pulls++; oven.chain(); }
  function forever(dt, here) {
    if (!day) { baker.hold(); day = run(baker.round(ring)); }
    if (sound && D.lit) {
      sound = false;
      const out = D.finals.includes(D.lit); D.light(out ? 'yes' : 'no'); D.glow(null);
      if (out) {
        oven.cuckoo();
        if (baker.tray && !served) {
          served = baker.tray === 'turned' ? 'gold' : 'pale';
          if (served === 'pale' && here && door() <= 8 && !story.busy() && done()) tell('baker', B.pale);
          day = run(baker.out(served));
        }
      }
    }
    if (pulls && !sound) { pulls--; sound = true; D.roll('a'); }
    if (!sound && day(dt)) { day = served = null; }
  }
  function pull() {
    h.act('peck');
    if (!granny.here) { oven.chain(); return tell('baker', B.alone, { shows: [closed] }); }
    if (mem.sings) return ring();
    oven.chain();
    if (!(mem.baker >= 2)) { shared.buns ??= 'burnt'; return begin('burn', burn()); }
    if (mem.called < 5) { waiting = true; send(BASKET); return tell('baker', B.again); }
  }
  const paperHere = () => now() === 'paper';
  const ordinary = granny.spot.do;
  Object.assign(granny.spot, { verb: () => paperHere() ? C.write : 'Μίλα', title: () => paperHere() ? C.sheet : lady.name, do: () => paperHere() ? write() : ordinary() });
  pop.says('baker', () => mem.sings ? mem.took ? [B.fed, B.warm[1]] : B.warm : !granny.here || mem.baker !== 2 ? null : mem.called === 5 ? B.drawing : B.baking);
  const look = (id, p, title, text, view, when) => spots.push(spot(id, p, 'Κοίτα', title, 1, when, () => tell(null, text, { shows: [view] })));
  spots.unshift(...D.spots, spot('cuckoo', AT.pull, C.pull, C.chain, 1.42, () => !D.held, pull),
    spot('buns', [AT.counter[0], 3, 19.96], C.take, C.buns, 1.65, () => now() === 'buns', () => begin('wrap', wrap())));
  look('clockface', [4.1, 3, 19.43], 'Ρολόι του κούκου', B.looks.clock, closed, () => !mem.sings && h.x < 4.38);
  look('basket', AT.basket, 'Καλάθι', B.looks.basket, basket, () => !mem.sings);
  look('papers', AT.papers, 'Χαρτιά', B.looks.papers, bakery, () => now() !== 'buns');
  look('drawing', [-2.1, 3, 22.4], 'Σχέδιο του κούκου', B.looks.drawing, D, () => !(mem.baker >= 2));
  function update(dt) {
    const here = near(), free = !story.busy() && !story.talking && !game.ui?.saying;
    stood = game.input?.ahead || game.input?.right ? 0 : stood + dt;
    if (!here && (post || waiting || work || design.open)) away();
    if (lessons.returning) return;
    if (!mem.baker && here && free && door() <= 9 && h.y < 3.6 && h.z >= 19.3 && h.z < 24.7 && granny.near(4)) first();
    if (work) {
      if (leaves(dt)) { gone = true; return away(); }
      if (work(dt * (fast ? HURRY : task === 'trays' && mem.fails?.[tray(question)] ? AGAIN : 1))) end();
      return;
    }
    /* Whoever went away and comes back does what the goal says, and she begins. As soon as he stands there, or the last step he takes to it would take him away again. Who has just pushed himself out of it may stop for breath. */
    if (here && now() === 'tray') waiting = true;
    if (!under()) gone = false;
    if (waiting && under() && free && stood > (gone ? 1.2 : .12)) { waiting = gone = false; begin('trays', trays()); return; }
    const phase = now(), drawing = phase === 'drawing';
    if (here && (drawing || phase === 'paper' || phase === 'buns' || mem.sings && D.inside(h.x, h.z, 1))) {
      if (phase === 'paper' && post !== EDGE) carry(oven.parcel);
      send(phase === 'buns' ? BASKET : EDGE);
    } else if (post && !waiting && !opening) { carry(null); send(null); }
    watching = !!(here && (drawing || mem.sings) && h.y < 4.55 && h.x < 4.18 && D.inside(h.x, h.z, watching ? 1 : .15) && (watching || stood > .22 || D.held));
    if (drawing || design.open) design.update(drawing && watching && !story.busy());
  }
  const questionGoal = i => ({ ...G.answer, text: G.answer.text.replace('1', i + 1) });
  function goal() {
    if (!near()) return null;
    if (task === 'wrap') return false;
    if (task === 'burn') return G.burn;
    if (task === 'trial') return G.trial;
    if (task === 'trays') return question > 4 ? false : view === clock ? G.listen : questionGoal(question);
    switch (now()) {
      case 'tray': return waiting && under() ? questionGoal(mem.called) : { ...G.under, at: at(AT.under) };
      case 'drawing': return design.goal();
      case 'buns': return { ...G.buns, at: at(AT.counter) };
      case 'paper': return { ...G.paper, at: 'granny' };
    }
  }
  return { start, update, goal, stop: away, D, design, get view() { return view ?? (watching ? D : null); },
    get task() { return task; }, get showingTray() { return view === shownTray; }, get asking() { return asking; }, get blocked() { return !!work || opening; },
    line: () => now() === 'tray' ? B.granny.tray : now() === 'drawing' ? design.line() : now() === 'buns' ? LINES.granny : null,
    alive(dt, time, who, here) { D.update(dt * (fast ? 3 : design.rolling ? 1.85 : 1.55), time, who); if (mem.sings && !work && !lessons.has('parcel') && !lessons.has('gold')) forever(dt, here); }
  };
}
