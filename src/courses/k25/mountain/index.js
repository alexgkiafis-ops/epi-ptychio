/* The mountain (docs/places/mountain.md): a stack machine at the well, a grammar in the yard of the stonemason, the rule that is missing at the double lift,
   all the rules of the great lift, the cable car that wants two machines to say ΝΑΙ, and the two halves of question 2. This file makes it happen. What
   there is to know about it is play.js (machines, goals, checks), what is said is lines.js, the sheets are papers.js, what one sees is room.js. A stack machine
   on the ground is land/stacker.js, rules and their bench are land/slab.js.
   How it hangs together is as in coast/index.js: mem only grows, update() looks where the player is and everything else follows from that and from
   mem, tell() says one thing after the other and every line waits for E, act() shows one thing at a time and the goal says what it is. Hoist (1), yard (2), double
   lift (4), great lift (6), sheets (7, 9), cable car (8), riding, lanterns, in this order below. tools/play/mountain.mjs plays it. */
import { detail } from '../../../engine/pace.js';
import * as THREE from 'three';
import { role } from '../../../people/cast.js';
import { person } from '../../../people/people.js';
import { createAnswer } from '../../../ui/answer.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { createDrawing } from '../../../ui/drawing.js';
import { maths } from '../../../ui/maths.js';
import { button, row, stack, word } from '../../../ui/pieces.js';
import { SEATS } from '../class/seats.js';
import { createMany } from '../land/many.js';
import { createSlab } from '../land/slab.js';
import { createStacker } from '../land/stacker.js';
import { next as exercise } from '../practice/index.js';
import * as L from './lines.js';
import { JUN26_2B, june2a } from './papers.js';
import { CARGO, DOOR, HELP, HOIST, LAMPS, LIFT, MADE, RIBBON, SHAFTS, TRIALS, WALKS, YARD, check, goal, keepText, moves, settle } from './play.js';
import { C } from './look.js';
import { createRoom } from './room.js';

const near = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r;
/* While a machine shows something: all of it in one picture. */
const VIEWS = {
  shafts: { from: { x: 13, y: 7, z: 8 }, at: { x: -3, y: 0, z: 0 }, across: 11 }, lift: { from: { x: -33, y: 16, z: 12 }, at: { x: -46.4, y: 11.4, z: -2 }, across: 15 },
  hoist: { from: { x: 47, y: 13, z: 32 }, at: { x: 45.5, y: -.5, z: 17 }, across: 15 }, deck: { from: { x: -62.5, y: 44, z: 19 }, at: { x: -62.5, y: 24, z: -.5 }, across: 27 }, cabin: { from: { x: -64, y: 29, z: 9 }, at: { x: -77, y: 26, z: 0 }, across: 11 },
  /* riding: from outside, or the walls of the car fill the screen */
  big: { from: { x: -24, y: 21, z: 17 }, at: { x: -50, y: 17, z: 0 }, across: 19 }, left: { from: { x: 13, y: 9, z: 7 }, at: { x: -3, y: 5, z: 0 }, across: 13 }, right: { from: { x: 13, y: 9, z: 7 }, at: { x: -3, y: 5, z: 0 }, across: 13 }
};

/* The two who live here, as they look everywhere (docs/world.md, «Οι ντόπιοι»). Δέσπω the stonemason: a goat of the mountain, broad in the shoulders, in an apron
   white with dust, with a kerchief over her horns. Μήτσος who runs the lifts: a big brown bear in the blue of the railway, with the red cap
   of the lift towers and a moustache. */
const LOOKS = {
  despo: { species: 'goat', build: ['broad', { tall: 1.66, round: .62, head: .28 }], fur: '#eadfca', alt: '#fbf5e8', top: ['apron', '#7c64a6', '#f3e8da'], bottom: ['trousers', '#6a5a52'], shoes: ['boots', '#4a3a30'], extras: ['beanie'], hat: '#d9725a', hat2: '#f3e0b0', marks: ['freckles'], face: { lids: .28, frown: .12 }, style: { bounce: .7, swing: .8 } },
  mitsos: { species: 'bear', build: ['broad', { tall: 1.84, round: .8 }], fur: '#8f6540', alt: '#e2c39a', top: ['uniform', '#35557e', '#f2b530'], bottom: ['trousers', '#2f3a52'], shoes: ['boots', '#2a2430'], extras: ['cap', 'moustache', 'lanyard'], hat: '#c8322a', hat2: '#f2b530', hair: '#4a3020', lanyard: '#f2b530', face: { lids: .38, frown: .05 }, style: { bounce: .5, swing: .6 } }
};

export function createPlace(game) {
  const { mem, shared } = game, h = game.hero, keep = () => game.keep();
  const room = createRoom(game), { scene, world, points: P } = room, spots = [], G = P.granny;
  const did = (key, value = true) => { mem[key] = value; keep(); }, sheet = id => !!mem[`sheet${id}`]?.done;

  /* ---------- People. The two students look as in class (seats.js: 'stack' and 'free'). Δέσπω and Μήτσος have their own (LOOKS) ---------- */
  const who = (id, as, name, at) => game.actor({ ...typeof as === 'string' ? role(as) : as, id, name, ...at, give: .1 }), student = (id, voice) => ({ voice, model: person(SEATS.find(s => s.id === id).look) });
  const granny = game.actor({ ...role('granny'), ...G.station, give: .2 });
  const WHO = { granny, despo: who('despo', { voice: 'thought', model: person(LOOKS.despo) }, 'Δέσπω', P.despo), mitsos: who('mitsos', { voice: 'door', model: person(LOOKS.mitsos) }, 'Μήτσος', P.mitsos.lift), stavros: mem.out ? null : who('stavros', student('stack', { like: 'mouse', pitch: .95 }), 'Σταύρος', P.stavros), eleftheria: sheet('B') ? null : who('eleftheria', student('free', { like: 'crow', pitch: .95 }), 'Ελευθερία', P.eleftheria.lift) };

  /* ---------- Talk: one after the other, as on the coast ---------- */
  const line = [];
  let talking = false;
  function tell(by, lines, { between } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? [WHO[l[0]] ?? l[0], l[1]] : [WHO[by] ?? by, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line.push({ all, between, done }); talk(); });
  }
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) {
        const t = line.shift();
        for (const [i, [by, text]] of t.all.entries()) { t.between?.(i); await s.say(by, text); }
        t.done(); await s.wait(.05);
      }
    }, { free: true }).then(() => { talking = false; talk(); });
  }
  let busy = null;
  function act(what, f, view) {
    if (busy) return Promise.resolve();
    busy = what; refresh(); if (view) aim(view);
    return game.scene('act', async s => { try { await f(s); } finally { busy = null; refresh(); } }, { free: true });
  }
  const aim = view => { frameOn = view; game.frame(view, .8); };
  /** Waits for something that the land moves. It never waits longer than it can take. */
  const until = async (s, ok, most = 12) => { for (let t = 0; t < most && !s.skipped && !ok(); t += .05) await s.wait(.05); };
  const hush = yes => { for (const [l, on] of Object.entries(alive())) if (on) game.audio.layer(l, yes ? .1 : 1, .6); };
  const alive = () => ({ calm: true, hoist: mem.gave, shafts: mem.out, lift: mem.up, cable: mem.both });

  /* ---------- What stands there ---------- */
  const F = {}, B = {}, bad = {};
  const lay = thing => { scene.add(thing.group); world.solids.push(...thing.solids); world.grid = null; spots.push(...thing.spots); return thing; };
  const floors = room.floors, ground = f => ({ y: f?.y ?? 0, post: f?.post });
  const hoist = settle(HOIST, floors.hoist), cargo = settle(CARGO, floors.cargo), door = settle(DOOR, floors.door);
  F.hoist = lay(createStacker(game, hoist, { ...ground(floors.hoist), pile: hoist.pile, legend: { x: 45.7, z: 17.5 }, on: {
    ready() { if (walkOn && walked() === 0 && !plates.a) plate('a'); }, step(e) { if (walkOn && walked() === 0 && e.n === 2) plate('b'); refresh(); },
    end: ended, wrong: astray, stuck() { if (!walkOn || stuck) return; stuck = true; tell('granny', L.WALK[walked()].stuck ?? L.WALK[2].stuck).then(() => F.hoist.end()); }, panel: () => refresh()
  } }));
  F.hoist.group.traverse(o => { const u = o.material?.uniforms; if (u?.k && u.tint && u.ext) u.tint.value = new THREE.Color(C.dust); });   /* here it is the dust of cut stone, not the sand of the coast */
  F.cargo = lay(createStacker(game, cargo, { ...ground(floors.cargo), pile: cargo.pile, on: {} }));
  F.door = lay(createMany(game, door, { ...ground(floors.door), post: { ...floors.door?.post, face: 0 }, on: {} }));
  const liftSign = () => room.sign('lift', LIFT.sign, { word: LIFT.plays, by: { a: -1, b: 1, c: -1 }, parts: mem.helped || mem.up ? 2 : 0, last: mem.up ? LIFT.language : null });
  const slabs = room.slabs, flat = { lift: { x: slabs.lift.x - .9, z: slabs.lift.z - .6, bench: { ...slabs.lift.bench, x: slabs.lift.x + 6.1, long: 8.6 } } };
  const lift = (id, def, on) => B[id] = lay(createSlab(game, def.grammar, { ...slabs[id], ...flat[id], id, lines: def.lines, spare: def.spare, yours: def.yours, letters: def.yours ? def.alphabet : null, vars: def.vars, on: { letter: e => { if (!talking) tell('granny', L.LETTER(e.sign)); }, full: () => { if (!talking) tell('granny', L.FULL); }, panel: () => refresh(), ...on } }));
  const changed = id => () => { if (bad[id]) { bad[id] = null; B[id].blame(null); } keepText(mem, id, B[id].text()); keep(); room.wire(id, !!B[id].missing); if (help?.of === id) help = null; };

  /* ================ 1: the hoist ================ */
  let depth = 0, turning = false, walkOn = false, stuck = false, plates = {}, sweeping = false;
  const walked = () => mem.walked ?? 0, car = room.cars.hoist, onHoist = () => Math.abs(h.x - car.x) < 1.9 && Math.abs(h.z - car.z) < 1.9;
  async function pull(by) {
    if (turning || busy || walkOn && F.hoist.reading?.ready) return;
    const p = by > 0 ? P.hoistDown : P.hoistUp;
    room.lever(by > 0 ? 'hoistDown' : 'hoistUp'); game.sound('lever', p);
    if (by > 0 && depth > 3) return void (talking || tell(null, L.LOOKS.deep));
    if (by < 0 && !depth) { F.hoist.pile.shake(); return void (talking || tell('granny', L.LOOKS.top)); }
    turning = true; if ((mem.rode ?? 0) < 2) aim(VIEWS.hoist); if (!depth) { room.door('hoist', false); game.sound('gate', P.hoistGate); }
    depth += by; game.sound('car', car); if (walkOn) endWalk();
    if (by > 0) F.hoist.pile.push('a'); else F.hoist.pile.pop();
    room.car('hoist', -car.floor * depth);
    await game.scene('hoist', s => until(s, () => !room.moving('hoist'), 6), { free: true });
    if ((mem.rode ?? 0) < 2) await game.scene('stack', s => s.wait(.7), { free: true });
    turning = false;
    if (!depth) { room.door('hoist', true); game.sound('gate', P.hoistGate); }
    const rode = mem.rode ?? 0;
    if (!rode && depth > 1) { did('rode', 1); tell('granny', L.HOIST.down); }
    if (rode === 1 && !depth) { did('rode', 2); tell('granny', L.HOIST.up); }
  }
  function sweep() {
    if (sweeping || mem.drawn) return;
    sweeping = true; game.sound('sweep', F.hoist.where({ state: 'q_0' }));
    game.scene('sweep', async s => {
      room.dust(0); F.hoist.show({ discs: true, names: true, rails: true, start: true, finals: true, plates: true, post: true });
      await s.wait(1.5, k => F.hoist.sand(1 - k));
      tell('granny', L.HOIST.drawing, { between: i => { if (i === 1) room.sign('hoist', HOIST.sign); } }).then(() => { sweeping = false; did('drawn'); });
    }, { free: true });
  }
  function dressHoist() {
    const d = !!mem.drawn; F.hoist.sand(d ? 0 : 1); room.dust(d ? 0 : 1, { now: true });
    F.hoist.show({ discs: d, names: d, rails: d, start: d, finals: d, plates: d, post: d }, { now: true });
    room.sign('hoist', d ? [...HOIST.sign, ...mem.lang ? [HOIST.language] : []] : []);
    F.hoist.pile.set([]); room.car('hoist', 0, { now: true }); room.door('hoist', true);
  }
  function beginWalk() {
    const i = walked(); walkOn = true; stuck = false; plates = {};
    F.hoist.light(null); F.hoist.walk(WALKS[i].word); hush(true); refresh(); F.hoist.hint({ state: 'q_0' });
    tell('granny', L.WALK[i].before);
  }
  function endWalk() { walkOn = false; F.hoist.rest(); F.hoist.hint(null); hush(false); refresh(); }
  /** What stands on a plate is told when he needs it, and the cell that is meant turns yellow. */
  function plate(which) {
    if (plates[which]) return;
    plates[which] = true; F.hoist.hint(null);
    const list = L.WALK[0][which === 'a' ? 'plateA' : 'plateB'];
    tell('granny', list.map(l => l[0]), { between: i => { F.hoist.cell(list[i][1], list[i][2]); } }).then(() => F.hoist.cell(list[0][1], null));
  }
  function ended({ word: w, yes }) {
    if (!walkOn || w !== WALKS[walked()]?.word || yes !== WALKS[walked()].yes) return;
    const i = walked();
    if (yes) F.hoist.hang(w);
    tell('granny', L.WALK[i].after).then(() => { mem.walked = Math.max(walked(), i + 1); keep(); endWalk(); F.hoist.light(null); if (walked() > 2) language(); });
  }
  function language() {
    if (mem.lang || language.on) return;
    language.on = true;
    tell('granny', L.LANGUAGE, { between: i => { if (i === 1) room.sign('hoist', [...HOIST.sign, HOIST.language]); } }).then(() => { language.on = false; did('lang'); game.won(['run-stack-machine'], { spot: 'hoist' }); game.note('run-stack-machine'); });
  }
  function astray(e) {
    if (talking || !walkOn || e.kind === 'stack') return;
    if (e.kind === 'letter') tell('granny', L.ASTRAY.letter(e.arrow.read, e.want)); else if (e.kind === 'away') tell('granny', L.ASTRAY.away(hoist.states.find(s => s.id === e.at)?.name));
    else tell('granny', e.arrow && e.arrow.from === e.arrow.to ? L.ASTRAY.loop : L.ASTRAY.disc);
  }

  /* ================ 2: the yard ================ */
  const made = () => mem.made ?? 0;
  let begun = false, wordy = false;
  lift('yard', YARD, {
    rule({ form }) { const f = form.join(''); if (made() || !mem.despo) return; if (f === 'aSb') tell('granny', L.YARD.one); if (f === 'aaSbb') tell('granny', L.YARD.two); },
    over() { if (!talking) tell('granny', L.YARD.over(MADE[made()] ?? RIBBON)); },
    async word(w) {
      const i = made(), want = MADE[i];
      if (!want || !mem.despo || wordy) return;
      if (w !== want) { game.lost(['derive-word'], { spot: 'yard' }); keep(); return void tell('granny', L.YARD.other(w, want)); }
      wordy = true;
      await tell('granny', [L.YARD.done, L.YARD.ab, L.YARD.equal][i]);
      mem.made = i + 1; keep(); wordy = false; B.yard.want(MADE[i + 1] ?? null);
      if (MADE[i + 1]) return void B.yard.clear();
      game.won(['derive-word', 'grammar-outside-in'], { spot: 'yard' }); game.note('derive-word');
      game.sound('print', P.despo); tell(null, L.DESPO.or).then(takeRibbon);
    }
  });
  let ribbon = null;
  function takeRibbon() {
    if (ribbon || mem.gave || made() < 3) return;
    ribbon = new THREE.Group(); ribbon.sign = game.writing({ on: ribbon, at: { x: 0, y: .2, z: 0 }, face: 0, w: 1.1, h: .34, ground: '#fff6d8', ink: '#2a1c3c', text: RIBBON });
    ribbon.back = game.writing({ on: ribbon, at: { x: 0, y: .2, z: -.02 }, face: Math.PI, w: 1.1, h: .34, ground: '#fff6d8', ink: '#2a1c3c', text: RIBBON }); h.carry(ribbon, { weight: .1 });
  }
  function dropRibbon() { if (!ribbon) return; if (h.carrying === ribbon) h.carry(null); ribbon.sign.remove(); ribbon.back.remove(); ribbon.removeFromParent(); ribbon = null; }
  const give = () => act('Το ασανσέρ διαβάζει τη λέξη aaabbb', async s => {
    dropRibbon(); hush(true); if (depth) { depth = 0; room.car('hoist', 0); await until(s, () => !room.moving('hoist'), 8); } room.door('hoist', false);
    await F.hoist.run(RIBBON, { fast: () => s.skipped, each: async (a, n, stack) => { room.car('hoist', -car.floor * stack.length, { secs: .6 }); await until(s, () => !room.moving('hoist'), 4); } });
    room.car('hoist', 0); room.door('hoist', true); game.sound('gate', P.hoistGate); hush(false);
    did('gave'); game.audio.layer('hoist', 1, 4); await tell('granny', L.RIBBON.runs); F.hoist.light(null); F.hoist.lamp(null);
  }, VIEWS.hoist);

  /* ================ 4 and 6: a word that is played by a lift ================ */
  async function play(s, w, def) {
    const at = {}; let end = false;
    for (const { letter, car: id, by } of moves(w, def.letters)) {
      const c = room.cars[id], to = (at[id] ??= c.home) + by * c.floor;
      game.sound(letter, c); game.sound('car', c);
      if (to < c.low - .01 || to > c.top + .01) { end = true; await s.wait(.5); continue; }
      at[id] = to; room.car(id, to, { secs: .8 }); await until(s, () => !room.moving(id), 3); await s.wait(.12);
    }
    return end;
  }
  const home = async (s, def) => { for (const id of new Set(Object.values(def.letters).map(l => l[0]))) room.car(id, room.cars[id].home, { secs: .4 }); await until(s, () => Object.values(def.letters).every(([id]) => !room.moving(id)), 8); };
  /** The lever of the trial: a short word on which his rules are wrong, or the one that shows that they are right. → is it right? */
  async function trial(s, id, def) {
    const slab = B[id], no = check(slab.grammar, def), fast = { fast: () => s.skipped };
    hush(true); slab.lock(true); slab.blame(null); aim(slab.frame); await s.wait(.5);
    try {
      if (!no) { await slab.derive(def.plays, { ...fast, secs: .5 }); aim(VIEWS[id]); await s.wait(.7); await play(s, def.plays, def); return true; }
      if (no.kind === 'missing') { slab.ghost(no.word); await s.wait(1.2); }
      if (no.kind === 'extra') { await slab.derive(no.word, { ...fast, bad: true, secs: .5 }); await s.wait(.4); aim(VIEWS[id]); await s.wait(.7); const end = await play(s, no.word, def); await s.wait(.5); if (end) await tell('granny', L.LIFT.end); }
      bad[id] = no; slab.blame(no.blame); game.lost([no.kind === 'dead' ? 'language-of-grammar' : def.skill], { spot: id });
      await tell('granny', no.said);
      await home(s, def);
      const missing = game.stuck(id); keep();
      if (missing && !mem.sent?.[id]) { const lamp = HELP[id].find(i => !burns(i)); if (lamp !== undefined) { mem.sent = { ...mem.sent, [id]: true }; keep(); help = { of: id, lamp }; tell('granny', L.LIFT.lamp); } }
      return false;
    } finally { slab.lock(false); hush(false); }
  }
  let help = null;

  /* ---------- the double lift ---------- */
  let ended_ = 0, called = false;
  SHAFTS.skill = 'grammar-side-by-side'; LIFT.skill = 'grammar-split-sum';
  lift('shafts', SHAFTS, {
    rule({ rule }) { if (rule[0] === 'Y' && rule[1].includes('Y') && B.shafts.missing && ++ended_ > 1 && !mem.tried) { did('tried'); tell('granny', L.SHAFTS.dead).then(() => B.shafts.hint('heap')); } },
    take(e) { B.shafts.hint(null); if (e.from !== null) changed('shafts')(); }, lay: changed('shafts'), drop: changed('shafts')
  });
  const pullShafts = () => act('Κοίτα τι κάνει το διπλό ασανσέρ', async s => {
    room.lever('shafts'); game.sound('lever', P.shaftsLever);
    if (B.shafts.missing) { game.sound('question', P.shaftsLever); return tell(null, L.LOOKS.wire); }
    if (!await trial(s, 'shafts', SHAFTS)) return;
    const c = room.cars.left; game.sound('free', c); game.shake(.2); room.car('left', 0); await until(s, () => !room.moving('left'), 5); room.door('left', true); room.car('right', 0);
    room.sign('shafts', [...SHAFTS.sign, SHAFTS.language]);
    did('out'); shared.lit = { ...shared.lit, shafts: true }; keep(); game.audio.layer('shafts', 1, 4); B.shafts.lock(true);
    game.rescue('stack'); game.won(['grammar-side-by-side', 'language-of-grammar'], { spot: 'shafts' }); game.note('grammar-side-by-side');
    const one = WHO.stavros; tell('stavros', L.SHAFTS.out).then(() => { WHO.stavros = null; one?.walk(6, 2.4).then(() => one.walk(26, 0)).then(() => one.remove()); });
    tell('granny', L.SHAFTS.right); tell('granny', L.SHAFTS.after);
  });

  /* ---------- the great lift ---------- */
  lift('lift', LIFT, { write(e) { if (!mem.mitsos) did('mitsos'); changed('lift')(e); }, erase: changed('lift'), clear: changed('lift') });
  const rules = () => B.lift.lines.filter(l => l.rule).length;
  const pullLift = () => act('Κοίτα τι κάνει το μεγάλο ασανσέρ', async s => {
    room.lever('lift'); game.sound('lever', P.liftLever); if (!mem.mitsos) did('mitsos');
    if (!rules()) { game.sound('question', P.liftLever); return tell(null, L.LOOKS.empty); }
    mem.pulled = (mem.pulled ?? 0) + 1; keep(); room.redLine(true);
    if (!await trial(s, 'lift', LIFT)) return void (!mem.helped && begin());
    room.door('big', true); game.sound('works', room.cars.big);
    did('up'); liftSign(); shared.lit = { ...shared.lit, lift: true }; keep(); game.audio.layer('lift', 1, 4); B.lift.lock(true);
    /* Right at the first pull, and nobody told him how: he knew it. */
    game.won(['grammar-split-sum', 'grammar-side-by-side'], { spot: 'lift', hard: mem.pulled === 1 && !mem.helped ? 2 : 1 }); game.note('grammar-split-sum');
    tell('mitsos', L.LIFT.right); if (!sheet('A') && !mem.offered) tell('eleftheria', L.SHEET_A.give).then(() => did('offered'));
  });
  const begin = () => { mem.helped = true; keep(); liftSign(); return tell('granny', L.LIFT.help); };   /* the two pieces of the way on the board take two colours */

  /* ================ 7 and 9: the sheets ================ */
  let paper = null, giving = false;
  async function exam(id) {
    if (giving || paper || busy) return;
    giving = true;
    const o = id === 'A' ? L.SHEET_A : L.SHEET_B, key = `sheet${id}`;
    try {
      if (!mem[key] && !(id === 'A' && mem.offered)) await tell('eleftheria', o.give);
      refresh();
      const done = await game.scene('sheet', async s => {
        paper = createAnswer(game, id === 'A' ? june2a(mem.lift?.text) : JUN26_2B, { reader: 'Η γιαγιά', keep: kept => { mem[key] = { n: (mem[key]?.n ?? 0) + 1, kept }; keep(); } });
        try {
          const got = await paper.write(s, mem[key]?.kept);
          for (const w of got.wrong ?? []) if (w.skill) game.lost([w.skill], { spot: `sheet-${id}` });
          mem[key] = { n: (mem[key]?.n ?? 0) + 1, kept: got.kept, done: got.done }; keep();
          return got.done;
        } finally { paper.remove(); paper = null; }
      }, { free: true });
      if (!done) return;
      if (id === 'A') { game.award('june-2a'); game.won(['exam-grammar-answer'], { spot: 'lift', hard: 2 }); }
      else { game.award('june-2b'); game.rescue('free'); game.won(['exam-closure-answer'], { spot: 'top', hard: 2 }); room.lights(true); shared.lit = { ...shared.lit, cable: true }; keep(); }
      await tell(null, o.after);
      if (id === 'B') { const one = WHO.eleftheria; WHO.eleftheria = null; one?.walk(P.west.x, P.west.z).then(() => one.remove()); }
    } finally { giving = false; refresh(); }
  }

  /* ================ 8: the cable car ================ */
  const trials = () => mem.trials ?? 0;
  const pullDeck = async () => {
    if (busy) return;
    if (!mem.deck) { await tell('mitsos', L.DECK.mitsos); did('deck'); }
    if (!trials()) await tell('granny', L.DECK.lever);
    const n = Math.min(trials(), 2), w = TRIALS[n];
    return act(`Κοίτα τα δύο δάπεδα: διαβάζουν τη λέξη ${w}`, async s => {
      room.lever('deck'); game.sound('lever', P.deckLever); hush(true); shown = 'trial';
      const says = { i: 0, pile: [], cargo: '…', door: '…' }, tellAll = () => game.panel(row(word(w, { name: 'Λέξη', at: says.i < w.length ? says.i : null }), stack(says.pile, { name: 'Στοίβα' }), word([says.cargo], { name: 'Φορτίο' }), word([says.door], { name: 'Πόρτα' }))); tellAll();
      F.cargo.light(null); F.door.light(null); await s.wait(.8);
      const fast = { fast: () => s.skipped }; const heard = (id, r) => { says[id] = r.yes ? 'ΝΑΙ' : 'ΟΧΙ'; tellAll(); };
      await Promise.all([F.cargo.run(w, { ...fast, each: (_, n, pile) => { says.pile = [...pile]; tellAll(); } }).then(r => heard('cargo', r)), F.door.run(w, { ...fast, each: (_, i) => { says.i = i + 1; tellAll(); } }).then(r => heard('door', r))]); await s.wait(.8);
      if (trials() <= n && trials() < 3) did('trials', n + 1);
      await tell('granny', L.DECK.after[n]); hush(false);
    }, VIEWS.deck);
  };
  const turnSwitch = () => act('Διάλεξε πότε φεύγει η καμπίνα', async s => {
    room.wire('switch', false); game.sound('unplug', P.switch);
    const k = await s.ask(null, L.DECK.switch, L.SWITCH); game.sound('switch', P.switch); room.switch(k ? 'either' : 'both'); await s.wait(.5);
    if (k) {
      aim(VIEWS.cabin); await s.wait(.6); game.sound('cable', P.cabin); room.cabin(.05, { secs: 40 }); await s.wait(1.8); game.sound('brake', P.cabin); game.shake(.15); room.cabin(0, { secs: 20 });
      game.lost(['cf-meets-regular'], { spot: 'cable' }); keep(); await tell('mitsos', L.DECK.either); await until(s, () => !room.moving('cabin'), 4); return room.switch(null);
    }
    did('both'); room.door('cabin', true); game.sound('gate', P.cabin); game.audio.layer('cable', 1, 4);
    game.won(['cf-meets-regular', 'one-stack-enough'], { spot: 'cable' }); game.note('cf-meets-regular');
    tell('granny', L.DECK.cut);
  });
  let cabinAt = 0, crossing = false;
  const inCabin = () => near(h, cabinAt ? P.cabinTop : P.cabin, 1.25) && Math.abs(h.y - (cabinAt ? P.cabinTop : P.cabin).y) < .8;
  const cross = () => act(cabinAt ? 'Το τελεφερίκ κατεβαίνει στο Βουνό' : 'Το τελεφερίκ ανεβαίνει στο Οροπέδιο', async s => {
    const to = cabinAt ? 0 : 1; room.door('cabin', false); game.sound('gate', h); h.freeze('calm'); posts.granny = null; crossing = true;
    try {
      await s.wait(.7); game.sound('cable', h); room.cabin(to, { secs: 24 });
      if (to && !mem.crossed) { tell('granny', L.DECK.theorem); tell('granny', L.DECK.plateau); }
      await until(s, () => !room.moving('cabin'), 40); if (s.skipped) room.cabin(to, { now: true });
    } finally { h.freeze(false); crossing = false; }
    cabinAt = to; room.door('cabin', true); game.sound('gate', h); if (to) did('crossed');
  });

  /* ================ Riding the lifts ================ */
  const RIDES = [['right', () => mem.out, 'rightTop', 0, 9, P.rightDoor], ['left', () => mem.out && !WHO.stavros, 'leftTop', 0, 9, P.leftDoor], ['big', () => mem.up, 'bigTop', 9, 24, P.liftDoor]].map(([id, works, top, low, high, at]) => ({ id, works, doors: [id, top], ys: [low, high], at: [at ?? { x: room.cars[id].x + 2.4, z: room.cars[id].z }, { x: 2 * room.cars[id].x - (at?.x ?? room.cars[id].x + 2.4), z: room.cars[id].z }] }));
  const inCar = r => { const c = room.cars[r.id]; return Math.abs(h.x - c.x) < 1.5 && Math.abs(h.z - c.z) < 1.4 && Math.abs(h.y - c.y) < .7; }, level = r => +(Math.abs(room.cars[r.id].y - r.ys[1]) < .1);
  const go = (r, to, held) => act(to ? 'Το ασανσέρ ανεβαίνει' : 'Το ασανσέρ κατεβαίνει', async s => {
    for (const d of r.doors) room.door(d, false); game.sound('gate', room.cars[r.id]); if (held) h.freeze('calm');
    try { await s.wait(.6); const n = Math.abs(r.ys[1] - r.ys[0]) / room.cars[r.id].floor; for (let i = 0; i < n; i++) game.sound('car', { ...room.cars[r.id], delay: i * .7 }); room.car(r.id, r.ys[to], { secs: .7 }); await until(s, () => !room.moving(r.id), 14); if (room.moving(r.id)) room.car(r.id, r.ys[to], { now: true }); } finally { h.freeze(false); }
    room.door(r.doors[to], true); game.sound('gate', room.cars[r.id]);
  }, held ? VIEWS[r.id] : null);
  for (const r of RIDES) {
    const c = room.cars[r.id];
    spots.push({ id: `ride-${r.id}`, x: c.x, z: c.z, w: .6, d: .6, reach: 1.6, verb: () => level(r) ? 'Κατέβα' : 'Ανέβα', title: 'Ασανσέρ', when: () => !busy && !paper && r.works() && inCar(r), do: () => go(r, 1 - level(r), true) });
    r.at.forEach((p, i) => spots.push({ id: `call-${r.id}-${i}`, x: p.x, z: p.z, w: .8, d: .8, reach: 1.7, y: r.ys[i], verb: 'Φώναξε', title: 'Το ασανσέρ', when: () => !busy && !paper && r.works() && !inCar(r) && level(r) !== i && Math.abs(h.y - r.ys[i]) < 1, do: () => go(r, i, false) }));
  }

  /* ================ The lanterns ================ */
  const burns = i => !!mem.road?.[i];
  const lamp = i => act('Ένα φανάρι του δρόμου', async s => {
    const { skill, level: l = 1, say, after, red, more } = LAMPS[i], at = room.lanterns[i], n = mem.turns?.[i] ?? 0, other = more && burns(i) && n % 2;
    if (after && !after[1](mem)) await s.say(null, L.LAMP.later[after[0]]);
    if (say && !mem.told?.[i]) { for (const t of L.LAMP.first[say]) await s.say(near(granny, h, 9) ? granny : null, t); mem.told = { ...mem.told, [i]: true }; }
    let x; try { x = exercise({ region: 'mountain', skill: other ? more : skill, level: other ? 1 : l, seed: i * 97 + n * 13 + 1, not: lamp.last }); } catch (e) { console.error(e); return; }
    lamp.last = x.key; mem.turns = { ...mem.turns, [i]: n + 1 }; keep();
    const what = x.show && exhibit(x.show);
    if (what) { game.panel(what); shown = 'lamp'; }
    const answers = x.answers ?? [x.best], k = await s.ask(null, x.ask, [...answers, ...answers.length < 4 ? [L.LAMP.not] : []]);
    if (k >= answers.length) return;
    if (!x.check(k)) { game.sound('stuck', at); game.lost([x.skill], { spot: `lantern-${i}` }); keep(); return s.say(null, x.why(k)); }
    const first = !burns(i); mem.road = { ...mem.road, [i]: true }; keep(); room.lantern(i, true); game.sound('switch', at); if (help?.lamp === i) help = null;
    game.won([x.skill], { spot: `lantern-${i}`, hard: red ? 2 : x.hard, quiet: true }); await s.say(null, x.why(k)); if (first) await s.say(null, L.LAMP.done);
  });
  function exhibit(o) {
    const box = document.createElement('div'); box.className = 'piece';
    if (o.kind === 'machine' && o.machine) { try { const d = createDrawing(o.machine); d.el.style.cssText = 'width:min(46vw,22rem);height:auto;max-height:38vh'; box.append(d.el); return row(box, ...o.word ? [word(o.word, { name: 'Λέξη' })] : []); } catch (e) { console.warn(e); } }
    if (!o.text) return null;
    const text = document.createElement('span'); text.innerHTML = o.text.split('\n').map(maths).join('<br>'); box.append(text);   /* one child: the pieces lie in a row otherwise, and every exponent would be one of them */
    return row(box);
  }

  /* What is said on the way, once, when he gets there. */
  const LATER = [
    ['heard1', () => mem.met && area === 'road' && !mem.rode && h.x > 34, 'granny', L.HOIST_WAY], ['heard2', () => area === 'hoist' && !mem.rode && near(P.hoist, h, 7), 'granny', L.HOIST.begin],
    ['paper', () => mem.lang && area === 'road' && !mem.gave, 'granny', L.PAPER], ['heard3', () => mem.gave && (area === 'road' || area === 'shafts'), 'granny', L.RIBBON.free], ['heard4', () => area === 'shafts' && !mem.out && near(P.leftDoor ?? P.stavros, h, 17), 'stavros', L.SHAFTS.call],
    ['heard5', () => area === 'shafts' && !mem.out && !mem.tried && byBench('shafts'), 'granny', L.SHAFTS.bench], ['asked', () => area === 'lift' && mem.mitsos && !mem.up && near(B.lift.where('slab'), h, 5.5), 'granny', L.LIFT.slab],
    ['heard6', () => trials() > 2 && area === 'deck' && h.x < -59 && !mem.both, 'granny', L.DECK.together], ['heard7', () => sheet('A') && area === 'lift', 'mitsos', L.LIFT.works]
  ];
  const later = () => { if (!talking && !busy && !paper && !giving) for (const [key, when, by, lines] of LATER) if (!mem[key] && when()) { mem[key] = true; keep(); return tell(by, lines); } };

  /* ================ Who stands where, and what is on the screen ================ */
  let area = null, shown = null, frameOn = null; const posts = {};
  /** Bench and slab in one picture. The slab of the double lift stands further back: the picture goes down, or the panel covers its first rule. */
  const benchFrame = b => { const f = b.frame, back = b === B.shafts ? 2.6 : b === B.yard ? .9 : 0; return { ...f, reach: 7.6, about: { ...f.about, z: f.about.z - back } }; };
  function byBench(id, r = 5.4) { const p = B[id].where('bench'); return !!p && Math.abs(h.x - p.x) < r && Math.abs(h.z - p.z) < 2.9 && Math.abs(h.y - p.y) < 3; }
  /** The panel is that of the machine he is at. Called whenever one of them says that it shows something else. */
  function refresh() {
    if (paper || shown === 'film') return;
    const el = busy || giving ? null : area === 'hoist' && walkOn ? F.hoist.panel() : B[area] ? B[area].panel() : null;
    if (el || shown) { shown = el ? 'panel' : null; game.panel(el); }
  }
  function place() {
    const { x, y, z } = h, m = id => area === id ? 1.5 : 0;
    if (y > 35 || x < -90) return 'upper';
    if (y > 17) return 'deck';
    if (y > 7 && x < 0) return x < -31 + m('lift') ? 'lift' : 'terrace';
    if (x > 37 - m('hoist') && z > 7.5 - m('hoist') && x < 58) return 'hoist';
    if (x > 38 - m('yard') && x < 56 && z < -6 + m('yard')) return 'yard';
    if (x < 13 + m('shafts')) return 'shafts';
    return x > 57 ? 'station' : 'road';
  }
  function posted() {   /* where each of them is wanted now */
    const w = walked(), hoistNow = (mem.rode ?? 0) < 2 ? 'hoist' : 'floor';
    const g = area === 'upper' ? 'upper' : area === 'deck' ? (trials() < 3 ? 'lever' : 'deck') : area === 'lift' ? (mem.up ? 'lift' : 'slab') : area === 'terrace' ? 'terrace' : area === 'shafts' ? (mem.out ? 'shafts' : 'bench') : area === 'yard' ? 'yard'
      : !mem.met ? 'station' : w < 3 || !mem.lang || made() > 2 && !mem.gave ? hoistNow : made() < 3 ? 'yard' : mem.out ? 'terrace' : area === 'road' || area === 'station' ? 'road' : 'shafts';
    const e = area === 'upper' ? 'upper' : area === 'deck' ? 'deck' : 'lift';
    return { granny: G[g], mitsos: P.mitsos[area === 'deck' || area === 'upper' ? 'deck' : 'lift'], eleftheria: P.eleftheria[e] };
  }
  function move(now = false) {
    if (busy || paper || giving || talking && !now) return;
    for (const [id, p] of Object.entries(posted())) {
      const a = WHO[id]; if (!a || !p || posts[id] === p) continue;
      const up = Math.abs(a.y - p.y) > 1.5; posts[id] = p; a.pose('idle');
      if (now || up || !near(a, h, 32) || !near(a, p, 40)) { a.place(p.x, p.z, p.yaw ?? 0, p.y); continue; }
      a.walk(p.x, p.z, { run: !near(a, p, 9), yaw: p.yaw, y: p.y }).then(ok => { if (!ok && posts[id] === p) a.place(p.x, p.z, p.yaw ?? 0, p.y); });
    }
  }

  const BOOKS = [['grammars', 'grammars', P.bookGrammars], ['stack', 'stack', P.bookStack], ['classes', 'which', P.bookWhich]];
  const meet = () => tell('granny', L.STATION).then(() => did('met'));
  function talkGranny() {
    if (!mem.met && area === 'station') return void meet();
    if (area === 'hoist') { if (mem.rode > 1 && !mem.drawn) return sweep(); if (walked() > 2) return mem.lang ? void tell('granny', L.PAPER).then(() => did('paper')) : language(); if (!mem.rode) return void tell('granny', L.HOIST.begin); return void tell('granny', mem.drawn ? L.IDLE.hoist : L.HOIST.down.slice(1)); }
    if (area === 'yard' && made() < 3) return void tell('granny', made() || !mem.despo ? L.IDLE.yard : L.YARD.first);
    if (area === 'shafts' && !mem.out) return void tell('granny', mem.tried ? L.SHAFTS.dead.slice(1) : L.SHAFTS.bench);
    if (area === 'lift' && !mem.up) return void (mem.helped ? tell('granny', L.LIFT.hint) : begin());
    const b = BOOKS.find(([b]) => hasBook(game, b) && !mem.shown?.[b]);
    if (b) return void tell('granny', L.IDLE.book[b[0]]).then(() => { mem.shown = { ...mem.shown, [b[0]]: true }; keep(); });
    if (area === 'deck') return void tell('granny', mem.both ? L.IDLE.ready : trials() < 3 ? L.DECK.lever : L.IDLE.deck);
    tell('granny', L.IDLE[area === 'yard' ? 'road' : area] ?? L.IDLE.road);
  }
  function talkDespo() {
    if (mem.despo) return void tell('despo', made() < 3 ? L.DESPO.again : mem.up ? L.DESPO.end : L.DESPO.work);
    tell('despo', L.DESPO.hello).then(() => { did('despo'); B.yard.want(MADE[made()]); });
  }
  function talkMitsos() {
    if (area === 'deck') return void tell('mitsos', L.DECK.mitsos).then(() => did('deck'));
    if (mem.mitsos) return void tell('mitsos', mem.up ? L.LIFT.works : L.LIFT.mitsos);
    tell('mitsos', L.LIFT.mitsos); tell('eleftheria', L.LIFT.wait).then(() => did('mitsos'));
  }
  const talkEleftheria = () => !mem.up && !sheet('A') && area === 'lift' ? void tell('eleftheria', L.IDLE.eleftheria) : sheet('A') ? area === 'upper' ? exam('B') : void tell('eleftheria', L.LIFT.wait) : exam('A');
  const telescope = (list, from) => game.scene('telescope', async s => {
    for (const t of list) {
      const at = P[t.at]; if (!at) continue;
      const d = Math.hypot(at.x - from.x, at.z - from.z), k = Math.max(0, (d - (d > 150 ? 90 : 24)) / d), y = Math.max(at.y, 0) + 5;
      game.sound('telescope', from);
      await s.look({ from: { x: from.x + (at.x - from.x) * k, y, z: from.z + (at.z - from.z) * k + 4 }, at: { x: at.x, y: at.y + 2, z: at.z }, across: 10 }, { secs: .7 });
      await s.say(null, t.done && mem[t.done[0]] ? t.done[1] : t.text);
    }
    await s.look(null);
  });
  const arrive = () => game.scene('arrive', async s => {
    let free = false, ready = false; const on = () => { free = ready; }; setTimeout(() => { ready = true; }, 700);
    game.keys({ KeyE: on, Enter: on, Space: on }, { free: false }); shown = 'film'; game.panel(row(button('Συνέχισε', on, { key: 'KeyE' })));
    try { for (const v of room.sights) { if (free) break; s.look({ across: 6, ...v }, { secs: 1.1 }); for (let t = 0; t < 1.6 && !free && !s.skipped; t += .1) await s.wait(.1); } } finally { game.keys(null); shown = null; game.panel(null); }
    s.look(null); did('seen');
  });
  /** By the train back to the plain, on foot to the plateau. If a place is not there yet, he stays where he is and hears it. */
  const travel = (to, no) => { const at = { x: h.x, y: h.y, z: h.z, yaw: h.yaw }; Promise.resolve(game.travel(to, { from: 'k25/mountain' })).then(ok => { if (ok === false) { h.place(at.x, at.z, at.yaw, at.y); tell(null, no); } }, () => tell(null, no)); };

  /* ================ What can be used ================ */
  const free = () => !busy && !paper && !giving, held = () => Object.values(B).some(b => b.held || b.busy);
  const thing = (id, p, verb, title, f, o = {}) => p && spots.push({ id, x: p.x, z: p.z, w: .4, d: .4, reach: 1.5, verb, title, do: f, ...o, when: () => free() && !held() && (!o.when || o.when()) });
  const talks = (id, f, when = () => true) => WHO[id] && spots.push(WHO[id].spot({ id, when: () => free() && !!WHO[id] && !held() && when(), do: f }));
  talks('granny', talkGranny, () => !turning && !sweeping); talks('despo', talkDespo); talks('mitsos', talkMitsos); talks('eleftheria', talkEleftheria);
  if (WHO.stavros) spots.push({ id: 'stavros', x: (P.leftDoor ?? P.stavros).x + .4, z: P.stavros.z, w: .6, d: .6, reach: 1.7, verb: 'Μίλα', title: 'Σταύρος', when: () => free() && !!WHO.stavros && !mem.out && h.y < 2, do: () => tell('stavros', mem.heard4 ? L.SHAFTS.waits : L.SHAFTS.call).then(() => { mem.heard4 = true; keep(); }) });
  thing('telescope', P.telescope, 'Κοίτα', 'Κιάλι', () => telescope(L.TELESCOPE, P.telescope)); thing('telescope2', P.telescope2, 'Κοίτα', 'Κιάλι', () => telescope(L.TELESCOPE_2, P.telescope2));
  thing('wagon', P.wagon, 'Κοίτα', 'Βαγονέτο', () => tell(null, L.LOOKS.wagon), { reach: 2.2 }); thing('train', { x: room.exits.plain.x, z: room.exits.plain.z }, 'Γύρνα', 'Στον Κάμπο, με το τρένο', () => travel('k25/plain', L.LOOKS.crane), { reach: 1.9 });
  thing('hoist-down', P.hoistDown, 'Τράβα', 'Κάτω', () => pull(1), { peck: true, reach: 1.3, when: () => !turning && onHoist() }); thing('hoist-up', P.hoistUp, 'Τράβα', 'Πάνω', () => pull(-1), { peck: true, reach: 1.3, when: () => !turning && onHoist() });
  thing('ribbon', P.hoistGate, 'Δώσε', 'Την κορδέλα στο ασανσέρ', give, { reach: 2.4, when: () => made() > 2 && !mem.gave && !turning });
  thing('shafts-lever', P.shaftsLever, 'Τράβα', 'Μοχλός της δοκιμής', pullShafts, { peck: true, when: () => !mem.out }); thing('lift-lever', P.liftLever, 'Τράβα', 'Μοχλός της δοκιμής', pullLift, { peck: true, when: () => !mem.up });
  thing('deck-lever', P.deckLever, 'Τράβα', 'Μοχλός της δοκιμής', pullDeck, { peck: true }); thing('switch', P.switch, 'Γύρνα', 'Διακόπτης της καμπίνας', turnSwitch, { peck: true, when: () => !mem.both });
  thing('cabin', P.cabin, 'Ξεκίνα', 'Τελεφερίκ', cross, { reach: 1.4, when: () => mem.both && !cabinAt && inCabin() }); thing('cabin-top', P.cabinTop, 'Γύρνα κάτω', 'Με το τελεφερίκ', cross, { reach: 1.4, when: () => !!cabinAt && inCabin() });
  thing('west', P.west, 'Προχώρα', 'Στο Οροπέδιο', () => travel('k25/plateau', L.LOOKS.plateau), { reach: 2.6 });
  room.lanterns.forEach((p, i) => thing(`lantern-${i}`, p, () => burns(i) ? 'Άλλη μία άσκηση' : 'Άναψε', LAMPS[i].red ? 'Κόκκινο φανάρι' : 'Φανάρι', () => lamp(i), { reach: 1.4, y: p.y }));
  for (const [id, there, p] of BOOKS) thing(`book-${id}`, p, 'Πάρε', 'Βιβλίο', () => { collectBook(game, id); room.book(there, false); }, { reach: 1.7, when: () => !hasBook(game, id) && (id !== 'stack' || Math.abs(room.cars.right.y) < .3 || mem.out && Math.abs(h.y - room.cars.right.y) < 1) });

  /* ================ What to do now ================ */
  const mark = { x: 0, y: 0, z: 0 }, set = (p, up) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 0) + up; mark.z = p.z; return mark; };
  function point(at) {
    if (!at) return null;
    const [what, id, o] = at;
    if (what in WHO) { const a = WHO[what]; return a ? set(a, (a.tall ?? 1.4) + .5) : null; }
    if (what === 'floor') return set(F[id].where(o), o.pile ? .6 : o.state ? .3 : .2);
    if (what === 'slab') return set(B[id].where(o), o?.stone !== undefined ? -.25 : .2);   /* low over the stone, so that it does not cover the rules behind it */
    if (what === 'lantern') return set(room.lanterns[id], 3.6);
    if (what === 'cabin' && cabinAt) return set(P.cabinTop, 2.6);
    return set(P[what], P[what]?.mark ?? (P[what]?.y % 1 > .1 ? .9 : 2.4));
  }
  let want = null;
  const target = { at: () => point(want) }, now = {};
  function look() {
    const r = area === 'hoist' && walkOn ? F.hoist.reading : null, b = B[area];
    Object.assign(now, { area, busy, paper: paper?.goal ? (typeof paper.goal === 'string' ? { text: paper.goal, at: null } : paper.goal) : null, depth, sweeping, help: help ? { lamp: help.lamp } : null, form: b?.form.join('') ?? null, word: b?.word ?? null, open: b?.busy ?? false, held: b?.held ?? null,
      laid: !B.shafts.missing && !B.shafts.held, bad: bad[area] ?? null, rules: area === 'lift' ? rules() : 0, writing: !!B.lift.hands.pen });
    now.walk = r && { ready: r.ready, over: r.over, pressed: r.pressed, word: r.word, i: r.i, at: r.at, next: stuck ? null : r.open[0]?.i ?? hoist.moves.findIndex(([p, l]) => p === r.at && l === r.letter) };
    return now;
  }

  /* ================ The place ================ */
  let restarted = null, glint = 0;
  const STATIONS = { hoist: { ...G.floor, x: G.floor.x - 5, z: G.floor.z }, yard: { x: 46, y: 0, z: -6.6, yaw: Math.PI }, shafts: { x: 10.5, y: 0, z: -2.4, yaw: -Math.PI / 2 }, terrace: P.stairsTop, lift: { x: -38, y: 9, z: 1, yaw: -2.2 }, deck: { x: -58.4, y: P.liftTop.y, z: .6, yaw: -Math.PI / 2 }, lever: { x: -60.5, y: P.liftTop.y, z: .4, yaw: Math.PI / 2 }, upper: { ...P.upper, x: -117 }, west: { ...P.upper, x: -121, yaw: Math.PI / 2 } };
  for (const p of Object.values(STATIONS)) p.look ??= p.yaw;
  function enter(to) {
    if (to === area) return;
    if (area === 'hoist' && walkOn) endWalk();
    area = to; refresh(); room.redLine(to === 'lift' || to === 'terrace');
    if (STATIONS[to] && mem.met && mem.at?.text !== to) { keepText(mem, 'at', to); keep(); }
  }
  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'silence', sounds: new URL('./sounds.js', import.meta.url),
    leave: { to: 'k25' },
    spawn(from) { const key = restarted ?? (from === 'k25/plain' ? null : from === 'k25/plateau' ? 'west' : mem.at?.text); restarted = null; return STATIONS[key === 'deck' && (mem.trials ?? 0) < 3 ? 'lever' : key] ?? room.spawn; },
    start() {
      line.length = 0; talking = turning = walkOn = stuck = sweeping = giving = begun = wordy = language.on = false; busy = area = shown = frameOn = help = null; depth = 0; ended_ = 0; for (const k in posts) delete posts[k]; for (const k in bad) delete bad[k];
      dressHoist();
      B.yard.want(mem.despo ? MADE[made()] ?? null : null); B.yard.clear(); room.sign('yard', L.SIGNS.yard);
      for (const id of ['shafts', 'lift']) { B[id].lock(false).load(mem[id]?.text ?? ''); room.wire(id, !!B[id].missing && !(id === 'lift' ? mem.up : mem.out), { now: true }); }
      if (mem.out) { B.shafts.put(4, ['Y', []]); B.shafts.lock(true); } if (mem.up) B.lift.lock(true);
      room.sign('shafts', [...SHAFTS.sign, ...mem.out ? [SHAFTS.language] : []]); liftSign(); room.sign('cargo', CARGO.sign); room.sign('door', DOOR.sign); room.sign('cabin', L.SIGNS.cabin);
      room.car('left', mem.out ? 0 : room.cars.left.home, { now: true }).car('right', 0, { now: true }).car('big', room.cars.big.home, { now: true });
      for (const [d, on] of [['left', mem.out], ['right', true], ['leftTop', false], ['rightTop', false], ['big', mem.up], ['bigTop', false]]) room.door(d, !!on);
      room.wire('switch', !mem.both, { now: true }).switch(mem.both ? 'both' : null, { now: true }).lights(sheet('B'));
      cabinAt = +(h.x < -90); room.cabin(cabinAt, { now: true }); room.door('cabin', !!mem.both || !!cabinAt); if (h.y > 17 && h.y < 35) { room.car('big', 24, { now: true }).door('big', false).door('bigTop', true); }
      room.lanterns.forEach((_, i) => room.lantern(i, burns(i))); for (const [id, there] of BOOKS) room.book(there, !hasBook(game, id));
      for (const [l, on] of Object.entries(alive())) if (l !== 'calm') game.audio.layer(l, on ? 1 : 0, .05);
      enter(place()); move(true); takeRibbon();
      if (!mem.seen && area === 'station') arrive();
    },
    stop() { for (const b of Object.values(B)) b.drop(); for (const f of Object.values(F)) f.rest(); dropRibbon(); h.freeze(false); game.panel(null); game.frame(null); },
    /** Only what is not finished where he is: the word at the hoist, the rules of the slab. */
    restart() { const a = mem.at?.text; restarted = a ?? null; if (a === 'shafts' && !mem.out || a === 'lift' && !mem.up) { B[a].wipe(); keepText(mem, a, ''); } keep(); },
    update(dt, time, body) {
      room.update(dt, time, body);
      for (const f of Object.values(F)) f.update(dt, time, body);
      for (const b of Object.values(B)) b.update(dt, time, body);
      /* What is a hundred metres away and lies flat is not drawn: from the top the machines of the quarry, from below those of the deck. */
      F.hoist.group.visible = B.yard.group.visible = B.shafts.group.visible = h.x > 6 - 68 * detail.reach; F.cargo.group.visible = F.door.group.visible = h.y > 24 - 12 * detail.reach || shown === 'film'; B.lift.group.visible = h.x < -44 + 84 * detail.reach || h.y > 5 || shown === 'film';
      /* Nor is whoever stands at the other end of the quarry. */
      for (const [id, d] of [['despo', 95], ['mitsos', 95], ['eleftheria', 95], ['stavros', 70]]) { const a = WHO[id]; if (a?.model?.root) a.model.root.visible = shown === 'film' || Math.hypot(a.x - h.x, a.z - h.z) < d * detail.reach; }
      if (crossing) { const c = room.cabinAt(); granny.place(c.x + .75, .55, Math.PI / 2, c.y); }
      enter(place());
      if (!mem.met && mem.seen && !talking && !busy && area === 'station' && near(granny, h, 7) && !begun) { begun = true; meet(); }
      if (area === 'hoist' && !talking && !busy) {
        if (mem.rode > 1 && !mem.drawn && !onHoist()) sweep();
        if (mem.drawn && walked() < 3 && !walkOn && !depth && !onHoist()) beginWalk();
        if (walked() > 2 && !mem.lang) language();
      }
      if (area === 'yard' && mem.despo && !made() && !begun_() && !talking) { mem.stone = true; keep(); tell('granny', L.YARD.first); }
      later(); move();
      const b = B[area], busyNow = busy || paper || turning, on = busyNow ? frameOn : b && !b.locked && b.hands.pen ? 'pen' : b && !b.locked && byBench(area) && !(area === 'yard' && !mem.despo) ? `bench ${Math.ceil(b.form.length / 3)}` : area === 'hoist' && (walkOn || sweeping) && F.hoist.inside(body.x, body.z, frameOn === 'floor' ? 2 : .8) ? 'floor' : null;
      if (on !== frameOn) { frameOn = on; game.frame(on === 'pen' ? b.slabFrame : on === 'floor' ? { ...F.hoist.frame, across: (F.hoist.frame.across ?? 14) + 2.5 } : on ? benchFrame(b) : null, .9); }
      if ((glint -= dt) < 0) { glint = 4; for (const [id, , p] of BOOKS) if (p && !hasBook(game, id) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); }
      const g = goal(mem, look()); want = g.at; game.goal(g.text, target);
    },
    on: { insist(e) { if (e.barrier === 'cabin' && !talking && free() && !mem.both) tell('mitsos', L.DECK.cabin); } },
    /* for tools/play/mountain.mjs */
    probe: { F, B, P, room, granny, WHO, now, bad, LAMPS, get area() { return area; }, get busy() { return busy; }, get talking() { return talking; }, get paper() { return paper; }, get walkOn() { return walkOn; }, get depth() { return depth; }, get turning() { return turning; }, get help() { return help; }, get giving() { return giving; } }
  };
  function begun_() { return !!mem.stone; }
}
