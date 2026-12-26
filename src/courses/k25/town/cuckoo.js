/* The bakery errand, beside the road to the painter. createCuckoo owns the spots, camera, optional goal and grandma's place
   while the pigeon is here. alive keeps the clock running on either bank. baking.js moves the baker, drawing.js reads the floor.
   A sequence yields only to game time. E can hurry the walk without answering the question at its end. */
import { button, row } from '../../../ui/pieces.js';
import { AT, SHOP } from './oven.js';
import { BIRD as B, CARDS as C, LINES, ORDER as G } from './lines.js';
import { WORDS, accident, alone, answer, beginTray, calls, fail, phase, tray } from './play.js';
import { drawing, EDGE, side } from './drawing.js';
import { baking, run } from './baking.js';

const BASKET = { x: 10.15, z: 20.6, yaw: -1.08 }, GUARD = .45;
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
  const design = await drawing(game, room, story, d => begin('trial', trial(d)), rest), { D } = design, baker = baking(pop, oven);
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
  /* On a tall screen the lens has to stand further back. Look across the tray from the street, clear of grandma. */
  const shownTray = (w, h) => ({ from: w < h ? { x: 3.53, y: 4.6, z: 23.35 } : { x: 5.38, y: 4.51, z: 24.44 },
    at: { x: 5.46, y: 3.84, z: 22.74 }, across: 1.98, alone: true });
  const basket = { from: { x: 10.4, y: 4.65, z: 21.87 }, at: { x: 9, y: 3.8, z: 19.8 }, across: 2.4 };
  /* Read the stamp from the front of the parcel itself. Grandma may have turned to answer him. */
  const parcel = () => {
    const m = oven.parcel.matrixWorld.elements, a = Math.max(-1.04, Math.min(1.04, Math.atan2(m[8], m[10]))), x = m[12], y = m[13] + .14, z = m[14];
    return { from: { x: x + Math.sin(a) * 2.08, y: y + .24, z: z + Math.cos(a) * 2.08 }, at: { x, y, z }, across: 1.4, alone: true };
  };
  const door = () => Math.hypot(h.x - SHOP[0], h.z - SHOP[2], h.y - 3);
  const near = () => granny.here && door() <= 12, now = () => phase(mem, near());
  const under = () => Math.abs(h.y - 3) < 1 && Math.hypot(h.x - AT.under[0], h.z - AT.under[2]) < 1.12;
  let post = null, view = null, task = null, work = null, fast = false, stood = 0, watching = false, waiting = false, asking = null, yes = null, since = 0, visit = 0;
  let day = null, pulls = 0, sound = false, served = null, opening = false, question = 0;
  function send(p) {
    if (p === post || !granny.here) return;
    post = p;
    if (p) granny.walks.send(lady, p); else granny.walks.beside(lady);
  }
  function carry(what) { lady.carry(what); lady.pose(what ? 'hold' : 'idle'); }
  const done = () => !story.talking;
  function hurry() { if (story.talking) return false; fast = true; }
  function begin(name, steps) {
    if (work) return;
    if (design.open) design.update(false);
    task = name; work = run(steps); fast = false;
    game.keys({ KeyE: hurry, Enter: hurry });
  }
  function end() {
    work = task = asking = view = null; fast = false; panel(null); game.keys(null); baker.release();
  }
  function away() {
    story.paper?.remove();
    visit++; opening = waiting = watching = false; stood = 0;
    if (work) end();
    if (design.open) design.update(false);
    carry(null); if (post) send(null);
    if (mem.called && mem.called < 5) { mem.called = beginTray(mem.called); game.keep(); }
    if (!mem.sings) { D.light(null); D.lamp(null); D.glow(null); }
  }
  function start() {
    visit++; post = null;
    /* Coming over the bridge can be the middle of a tray, already visible from the plain. */
    if (day && mem.sings) return;
    if (day) baker.release();
    day = served = null; sound = false; pulls = 0;
    if (mem.called) { mem.hung ??= mem.called; mem.called = beginTray(mem.called); }
    design.load();
    if (mem.sings) { shared.buns = 'good'; oven.basket('gold').put('counter', 'gold').steam(true); }
  }

  /* ---------- The black bun, then the tray everyone has been waiting for ---------- */
  function first() {
    const v = visit; mem.baker = 1; shared.buns ??= 'burnt'; game.keep();
    tell(null, B.first, { still: near, shows: [basket, bun, closed], between(i) { if (i === 1) carry(oven.bun); } }).then(() => { if (v === visit) carry(null); });
  }
  function* burn() {
    view = bakery; send(BASKET); yield .47;
    tell('baker', B.burn[0]); yield* baker.ready(); yield* baker.put(); yield* baker.pull(); oven.chain(); yield .58; yield done;
    tell('baker', B.burn[1]); yield* baker.flip(); yield* baker.pull(); oven.chain(); yield .68; yield done;
    tell('baker', B.burn[2]); yield* baker.flip(true); yield* baker.take('black'); yield done;
    yield* baker.serveBurnt(); baker.clear();
    mem.baker = 2; mem.called = 0; game.keep();
    tell(null, B.offer, { still: near }); yield done; waiting = true;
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
    const a = accident(i);
    if (a === 2) yield* baker.flip(true);
    yield* baker.take(['', 'pale', 'black'][a], trial);
    if (trial) {
      view = shownTray;
      yield 1.53; view = D;
    }
    tell('baker', (trial ? B.trial : B.tray)[a]); yield done;
    oven.smoke(false);
  }
  function* trays() {
    view = bakery; send(BASKET);
    while (mem.called < 5) {
      const i = mem.called, second = i > 2, fresh = i === beginTray(i);
      if (fresh) {
        question = i; baker.clear(); card(second ? 2 : 0); yield* baker.ready(); yield .42;
        if (second && !mem.listened) { tell('granny', B.listen); yield done; mem.listened = true; game.keep(); }
      }
      if (i) {
        if (second) { view = clock; panel(null); yield .36; }
        if (calls(i)) { yield* baker.knead(.45); yield* baker.flip(); } else yield* baker.put();
        yield* baker.pull(); oven.chain(); question = i;
      }
      /* After the third miss grandma answers the question actually before him. Restarting a tray may have changed it. */
      if (alone(mem, i)) { tell('granny', B.call[+calls(i)]); yield done; }
      fast = false; since = game.time; asking = i; card(i, true);
      game.keys({ KeyE: () => choose(true), Enter: () => choose(true), KeyQ: () => choose(false) });
      yield () => asking === null;
      game.keys({ KeyE: hurry, Enter: hurry });
      view = bakery; card(i);
      if (yes) { h.act('cheer'); game.sound('coo', at(AT.under)); }
      const right = answer(mem, yes); game.keep();
      if (right) { D.hang(WORDS[i], side(i)); D.light(side(i)); }
      /* After listening, enough time to read the whole word before looking up again. */
      yield second && right && !yes ? 2.05 : second ? .82 : .48;
      if (!right) {
        yield* mistake(i, false);
        const n = mem.fails[tray(i)];
        if (n === 2) { tell('granny', B.think[+second]); yield done; }
      } else if (yes) {
        yield* baker.take('gold'); yield* baker.serve();
        if (!second) { tell('baker', B.gold); yield done; }
      }
    }
    panel(null); D.light(null); send(EDGE);
    tell('granny', B.road, { shows: [bakery, D] }); yield done;
  }

  /* ---------- A real bake. Under the awning for the work, overhead before each pull. ---------- */
  function lamp(i, bad) {
    const out = D.finals.includes(D.lit);
    if (out) oven.cuckoo();
    D.light(out ? 'yes' : 'no'); D.glow(WORDS[i]);
    if (bad) D.blame({ word: WORDS[i] });
    return out;
  }
  function* trial(d) {
    send(EDGE); baker.hold(); D.lamp('p0'); D.blame(null); D.blame({ word: null }); D.light(null); D.glow(null);
    const last = d?.word.length ?? 4;
    for (let i = 0; i <= last; i++) {
      view = bakery;
      if (!i || i === 3) { yield* baker.ready(); baker.look(); yield .42; }
      if (i) {
        if (calls(i)) { yield* baker.knead(.42); yield* baker.flip(); } else yield* baker.put();
        view = D; yield* baker.pull(); oven.chain(); D.roll('a'); yield () => !!D.lit;
      } else view = D;
      const bad = d && i === last, out = lamp(i, bad);
      yield out ? .51 : .85;
      if (out) { view = perch; yield 1.09; }
      if (bad) {
        const n = fail(mem, d.type); design.wrong(d);
        view = bakery; yield* mistake(i, true);
        if (n > 1) { tell('granny', n === 2 ? B.second[d.type] : B.together[d.help]); yield done; }
        return;
      }
      if (out) { view = bakery; yield* baker.take('gold'); yield* baker.serve(); }
    }
    mem.sings = true; shared.buns = 'good'; oven.basket('gold'); game.keep();
    game.won(['dfa-design', 'dfa-state-meaning'], { spot: 'cuckoo' });
    tell(null, B.sings, { shows: [bakery, D] }); yield done;
  }
  function* wrap() {
    view = bakery; send(BASKET); day = served = null; baker.clear();
    const since = game.time;
    yield* baker.wrap(); yield () => Math.hypot(lady.x - BASKET.x, lady.z - BASKET.z) < .45 || game.time - since > 5;
    tell(null, B.wrap, { shows: [bakery, bakery, parcel, bakery], between(i) { if (i === 1) { baker.carry(null); carry(oven.parcel); } } });
    yield done; mem.took = true; game.keep(); send(EDGE);
  }
  async function write() {
    const v = visit; opening = true;
    try {
      const { JUN15_1A } = await import('./papers.js');
      if (v !== visit || now() !== 'paper') return;
      await story.exam('cuckoo', JUN15_1A, { by: 'granny', after: B.solved, view: paper, tag: G.paper.tag, skills: ['exponent-pattern', 'empty-word', 'one-letter-lengths', 'exam-regular-answer'] });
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
  pop.says('baker', () => mem.sings ? B.warm : !granny.here || mem.baker !== 2 ? null : mem.called === 5 ? B.drawing : B.baking);
  const look = (id, p, title, text, view, when) => spots.push(spot(id, p, 'Κοίτα', title, 1, when, () => tell(null, text, { shows: [view] })));
  spots.unshift(...D.spots, spot('cuckoo', AT.pull, C.pull, C.chain, 1.42, () => !D.held, pull),
    spot('buns', [AT.counter[0], 3, 19.96], C.take, C.buns, 1.65, () => now() === 'buns', () => begin('wrap', wrap())));
  look('clockface', [4.1, 3, 19.43], 'Ρολόι του κούκου', B.looks.clock, closed, () => !mem.sings && h.x < 4.38);
  look('basket', AT.basket, 'Καλάθι', B.looks.basket, basket, () => !mem.sings);
  look('papers', AT.papers, 'Χαρτιά', B.looks.papers, bakery, () => now() !== 'buns');
  look('drawing', [-2.1, 3, 22.4], 'Σχέδιο του κούκου', B.looks.drawing, D, () => !(mem.baker >= 2));
  function update(dt) {
    const here = near(), free = !story.busy() && !story.talking && !game.ui?.saying;
    if (!here && (post || waiting || work || design.open)) away();
    if (!mem.baker && here && free && door() <= 9 && h.y < 3.6 && h.z >= 19.3 && h.z < 24.7 && granny.near(4)) first();
    if (work) {
      const repeat = task === 'trial' ? mem.red : task === 'trays' && mem.fails?.[tray(question)];
      if (work(dt * (fast ? 5 : repeat ? 1.28 : 1))) end();
      return;
    }
    if (waiting && under() && free) { waiting = false; begin('trays', trays()); return; }
    const phase = now(), drawing = phase === 'drawing';
    if (here && (drawing || phase === 'paper' || phase === 'buns' || mem.sings && D.inside(h.x, h.z, 1))) {
      if (phase === 'paper' && post !== EDGE) carry(oven.parcel);
      send(EDGE);
    } else if (post && !waiting && !opening) { carry(null); send(null); }
    stood = game.input?.ahead || game.input?.right ? 0 : stood + dt;
    watching = !!(here && (drawing || mem.sings) && h.y < 4.55 && h.x < 4.18 && D.inside(h.x, h.z, watching ? 1 : .15) && (watching || stood > .22 || D.held));
    if (drawing || design.open) design.update(drawing && watching && !story.busy());
  }
  const questionGoal = i => ({ ...G.answer, text: G.answer.text.replace('1', i + 1) });
  function goal() {
    if (!near()) return null;
    if (task === 'burn') return G.burn;
    if (task === 'trial') return G.trial;
    if (task === 'trays') return view === clock ? G.listen : questionGoal(question);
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
    alive(dt, time, who, here) { D.update(dt * (fast ? 3 : design.rolling ? 1.85 : 1.55), time, who); if (mem.sings && !work) forever(dt, here); }
  };
}
