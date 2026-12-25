/* The village after the tolls (docs/places/village.md): the boat with its two levers, the workshop where the telegraph gets its automaton, the sheet of
   September 2019 on the same floor, and the ribbons of the telegraph office. It is one part of the coast: index.js makes it and asks it. What there is to know is
   village-play.js, what is said is village-lines.js, circles that come up are land/discs.js, the growing sheet is village-paper.js.

     const V = createVillage(game, room, floors, { granny, stathis, tell });     floors: mine are added to the list, so whoever goes through it updates them too
       V.spots  V.solids            V.start()  V.stop()  V.restart()
       V.update(dt, time, who)      after room.update()
       V.now                        after update(): { goal: { text, at }, view: a name of V.views or null }, or null while nothing of the village is at hand
       V.views                      pictures for game.frame(), to stand beside those of index.js
       V.where(at)                  { x, y, z } of what a goal names: ['village', id, o], ['v-…'], or null
       V.stand()                    where grandma waits: a name in room.points.granny. V.talk()  she is spoken to: true if it was for me. V.stathis() the same
       V.probe                      for tools/play/village.mjs
   It has to do with nothing before mem.sheet: until then the sand lies there, and the levers only move the boat. */
import { detail } from '../../../engine/pace.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { createAnswer } from '../../../ui/answer.js';
import { maths } from '../../../ui/maths.js';
import { button, row, word } from '../../../ui/pieces.js';
import { createDiscs } from '../land/discs.js';
import { createLever } from '../land/lever.js';
import { createLamps } from './village-lamps.js';
import { BACK, BOAT as SAID, BOOK, END, LOOKS, PAPER as SHEET, RELAY as WIRE, RIBBONS, heard, wrongBoat, wrongPaper, wrongRelay } from './village-lines.js';
import { createPaper } from './village-paper.js';
import { AT, BOAT, EQUATIONS, MOST, PAPER, RELAY, SAYS, STATES, checkBoat, checkRelay, examples, goal, judge, lostPaper, nextLever, open, phase, stateOf, step, tryWord, twins } from './village-play.js';
import { SEP19_1A, TRUTH_4A } from './village-sheets.js';
import { createBoat, createBoard } from './village-things.js';
import { keepText } from './play.js';

const W = -Math.PI / 2, near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r, SLOW = 40;

export function createVillage(game, room, floors, { granny, stathis, tell }) {
  const { mem } = game, h = game.hero, { scene, world, points: P } = room, keep = () => game.keep(), spots = [], solids = [], at = (s, up = 1.2) => ({ x: s.x, y: (s.y ?? 1) + up, z: s.z });
  Object.assign(P.granny, AT.granny); P.stathis.x = AT.seat;
  const live = { boat: { x: AT.berth.x, z: AT.berth.z } };
  let area = null, busy = null, listen = 0, said = {}, panel = null, idle = 0, slow = 0, blame = {}, now = null, gone = !!mem.ribbons;
  /** Somebody explains what comes next: until it has been heard the goal line says to listen. */
  const explain = (who, lines, o) => { listen++; return tell(who, lines, o).then(() => { listen--; }); };
  const once = (id, f) => { if (said[id]) return; said[id] = true; f(); };

  /** The question, painted large on the ground where one reads the floor from. */
  const ground = (spot, look, w, h) => { let had = '', sign = null; return text => { text ??= ''; if (text === had) return; had = text; sign?.remove(); sign = text ? game.writing({ at: { x: spot.x, y: 1.02, z: spot.z }, face: 'up', look, w, h, tint: '#5e2f42', draw: pen => pen.text(text, w / 2, h / 2, { size: .6, ink: '#fff', wrap: w - .1 }) }) : null; }; };
  const boatSign = ground(AT.sign, W, 12.6, 2.4), benchSign = ground(AT.signs, Math.PI, 11, 1.5);

  /* ---------- What stands there ---------- */
  const boat = createBoat(game, room, live), board = createBoard(game, room);
  scene.add(boat.group, board.group); solids.push(...boat.solids, ...board.solids);
  const B = createDiscs(game, BOAT, { y: 1, post: { x: 1.4, z: -7.2, face: W + Math.PI, tall: 3 }, cable: AT.cable.boat, words: circleOfBoat, on: { disc: discOfBoat, refused: () => tell(granny, SAID.has(STATES[state].name)), start: marked, final: marked } });
  const written = Object.fromEntries(Object.entries(SAYS).map(([id, s]) => [id, s.text]));
  const R = createDiscs(game, RELAY, { y: 1, post: { x: 13.7, z: -9.6, face: 0, tall: 3 }, cable: AT.cable.bench, written, words: circleOfPaper, on: { disc: discOfBench, take: () => { board2(); touched(); }, lay: () => { store(); touched(); }, drop: () => { store(); touched(); }, start: marked, final: marked } });
  for (const f of [B, R]) { scene.add(f.group); solids.push(...f.solids); spots.push(...f.spots); floors.push(f); }
  const lever = (id, p, face, words, act, when) => { const l = createLever(game, { id, at: p, face, words, title: `Μοχλός «${words}»`, when, do: act }); scene.add(l.group); solids.push(...l.solids); spots.push(...l.spots); return l; };
  const rope = lever('v-rope', AT.rope, Math.PI / 2, 'ΣΚΟΙΝΙ', () => pull('a'), () => !busy && !pulling), engine = lever('v-engine', AT.engine, Math.PI / 2, 'ΜΗΧΑΝΗ', () => pull('b'), () => !busy && !pulling);
  const trial = lever('v-trial', AT.trial, 0, 'ΔΟΚΙΜΗ', () => send(), () => !busy && !R.held && open(mem) && !!mem.bench && !mem.wire), levers = [rope, engine, trial], LEVER = { a: rope, b: engine };
  const store = () => { if (phase(mem) === 'paper') keepText(mem, 'paper', R.text()); else if (!mem.wire) keepText(mem, 'relay', R.text()); if (!mem.sails && mem.swept) keepText(mem, 'boat', B.text()); keep(); };
  const show = (id, element) => { if (panel === id) return; panel = id; game.panel(element?.() ?? null); };
  function touched() { slow = 0; const f = area === 'boat' ? B : R; if (f.blamed && !f.blamed.arrow) f.blame(null); blame[f.id] = null; f.light(null); f.hint(null); paperNow(); panel = panel === 'typing' ? panel : 'old'; }
  function marked() { store(); const id = area === 'boat' ? 'boat' : 'relay', f = id === 'boat' ? B : R; blame[id] = null; f.blame(null); f.light(null); touched(); if (id === 'boat' && f.start && !f.missing.length) once('final', () => tell(granny, SAID.final)); }

  /* ================ 1. The boat ================ */
  let state = 'tied-off', pending = null, pulling = false, sweeping = false;
  const circleFor = s => B.laid.find(id => stateOf(B.words(id)) === s) ?? null, all8 = () => B.laid.length === 4 && !B.missing.length;
  function circleOfBoat() { return circleFor(state) ? null : STATES[state].name; }
  const shows = (s, o) => { state = s; boat.set(STATES[s], o); };
  function discOfBoat(id, up) {
    store();
    if (!up) { pending = null; if (B.lit === null) idle = 0; return touched(); }
    touched();
    const n = B.laid.length, from = pending;
    pending = null; B.hint(null);
    if (from && B.laid.includes(from.from)) { pulling = true; B.lamp(from.from); B.write(from.from, from.letter, id); arrowSaid(from.letter); B.roll(from.letter).then(() => { pulling = false; }); store(); }
    else B.lamp(id);
    if (n === 1) once('one', () => explain(granny, SAID.one));
    if (n === 4) once('four', () => explain(granny, SAID.four));
    whole();
  }
  const arrowSaid = l => once('arrow', () => tell(granny, SAID.arrow(l)));
  const whole = () => { if (all8()) once('eight', () => explain(granny, SAID.eight)); };
  async function pull(letter) {
    const l = letter === 'a' ? 'a' : 'b';
    if (!mem.lamp && !boat.here()) return void tell(null, LOOKS.away);
    if (mem.sails) return void tell(null, 'Τώρα η βάρκα λύνεται και ανάβει μόνη της.');
    if (mem.swept && open(mem) && !B.lit) return void tell(granny, SAID.first);
    pulling = true;
    try {
      const from = B.lit, to = step(state, l);
      shows(to);
      if (mem.swept && from) {
        const id = circleFor(to), have = B.to(from, l);
        if (have) await B.roll(l);
        else if (id) { B.write(from, l, id); store(); arrowSaid(l); await B.roll(l); whole(); }
        else { pending = { from, letter: l }; await B.roll(l); B.lamp(null); B.hint({ socket: [from, l] }); }
        slow = 0;
      } else if (open(mem) && mem.back && !mem.pulls?.[l]) {
        mem.pulls = { ...mem.pulls, [l]: true }; keep(); await explain(granny, SAID[l]);
        if (mem.pulls.a && mem.pulls.b) sweep();
      }
    } finally { pulling = false; }
  }
  function sweep() {
    if (sweeping || mem.swept) return;
    sweeping = true; listen++; game.sound('sweep', B.where({ state: 'p1' }));
    game.scene('sweep', s => s.wait(1.6, k => { B.sand(1 - k); room.sand?.('boat', 1 - k); }), { free: true });
    tell(granny, SAID.sweep, { between: i => { if (i === 2) { rope.pull(); if (state.includes('on')) setTimeout(() => engine.pull(), 300); shows('tied-off'); } } })
      .then(() => { mem.swept = true; keep(); sweeping = false; listen--; dressBoat(); tell(granny, SAID.now); });
  }
  function dressBoat() {
    const made = !!mem.sails;
    B.sand(mem.swept || made ? 0 : 1); B.show({ post: open(mem) && !!(mem.swept || made), floor: !!(mem.swept || made) });
    if (made && !mem.boat) B.load(JSON.stringify({ discs: Object.keys(STATES).map((s, i) => [`p${[0, 1, 3, 4][i]}`, STATES[s].name]), moves: BOAT.right.moves.map(([p, l, q]) => [p, l, q].map(x => STATES[x] ? `p${[0, 1, 3, 4][Object.keys(STATES).indexOf(x)]}` : x)), start: 'p0', finals: ['p4'] })); else B.load(mem.boat?.text ?? '');
    shows('tied-off', { now: true }); B.lamp(circleFor('tied-off')); B.wire(!made); pending = null; blame.boat = null; B.hint(null);
    boatSign(mem.swept || made ? [BOAT.sign.asks, BOAT.sign.letters, ...made ? [BOAT.sign.language] : []].join('\n') : null);
    if (made) boat.sail(true);
  }
  async function ready() {   /* «είναι έτοιμο» */
    const next = nextLever(B.machine, B.lit ?? circleFor(state));
    if (!B.lit) return tell(granny, SAID.first);
    if (B.laid.length < 4 || next) { if (next?.near) { B.hint({ socket: [B.lit, next.letter] }); setTimeout(() => B.hint(null), 4000); } return tell(granny, SAID.early(next?.letter ?? 'a', next?.near ?? true)); }
    if (!B.start) return tell(granny, SAID.noStart);
    busy = 'Δες τη γιαγιά: τραβάει τους μοχλούς'; B.may(null);
    const built = B.machine, bad = checkBoat(built, id => stateOf(B.words(id)));
    let good = false;
    await game.scene('boat-trial', async s => {
      try {
        await tell(granny, SAID.trial); shows('tied-off'); B.light(null); B.lamp(built.start); game.sound('disc', B.where({ state: built.start })); await s.wait(.8);
        const w = bad ? bad.word : 'ab', lamp = () => { const yes = built.finals.includes(B.lit); B.light(yes ? 'yes' : 'no'); game.sound(yes ? 'yes' : 'no'); };
        if (!w) { lamp(); await s.wait(1); }
        for (const l of w) { s.pose(granny, 'point'); LEVER[l].pull(); await s.wait(.35); shows(step(state, l)); await B.roll(l); lamp(); s.pose(granny, 'idle'); await s.wait(.9); if (!bad && l === 'a') await tell(granny, SAID.free); }
        if (bad) { if (bad.kind === 'final' && bad.extra) boat.strain(bad.state); await tell(granny, wrongBoat(bad, STATES[bad.state ?? stateOf(B.words(bad.at))].name)); return; }
        await tell(granny, SAID.goes); game.sound('boat', AT.berth); good = true;
      } finally { busy = null; }
    }, { free: true });
    if (!good) {
      if (!bad) return;
      blame.boat = bad.kind === 'start' ? { start: bad.at } : { final: bad.at, extra: bad.extra }; B.blame(bad.kind === 'start' ? { start: bad.at } : { final: bad.at }); shows('tied-off'); B.lamp(circleFor('tied-off')); B.light(null);
      if (bad.kind === 'final') { game.lost(['dfa-two-things'], { spot: 'boat' }); keep(); }
      return;
    }
    mem.sails = true; keep(); B.may(null); B.blame(null); B.wire(false); boat.sail(true); game.won(['dfa-two-things'], { spot: 'boat' }); game.note('dfa-two-things');
    boatSign([BOAT.sign.asks, BOAT.sign.letters, BOAT.sign.language].join('\n'));
    tell(granny, SAID.after); tell(granny, SAID.sails); if (!mem.wish2) tell(granny, SAID.next);
  }

  /* ================ 2. The telegraph ================ */
  let fails = 0, sweeping2 = false, stood = 0;
  function dressBench() {
    const ph = phase(mem), there = !!mem.bench || !!mem.wire;
    R.sand(there ? 0 : 1); R.show({ post: there, floor: there }); R.wire(!mem.wire);
    if (mem.sheet2 || mem.wire && mem.read) { R.blank(); R.load(mem.paper?.text ?? ''); benchSign(null); }
    else if (mem.wire) { R.blank(); benchSign(null); }
    else { R.load(mem.relay?.text ?? ''); benchSign(there ? `${RELAY.sign.asks}   ${RELAY.sign.letters}\n${RELAY.sign.words}` : null); }
    R.lamp(null); R.may(null); R.light(null); blame.relay = null; if (ph === 'relay') board2();
  }
  /** What stands in the panel while he builds. */
  const drop = button('Άφησέ το', () => R.drop(), { key: 'KeyQ' }), wipe = button('Βγάλε όλα τα δικά μου', () => { R.clear(); store(); touched(); }, { key: 'KeyX' }), done = button('Έτοιμο', () => give(), { key: 'KeyT' });
  const question = Object.assign(document.createElement('p'), { className: 'piece asks' });
  function board2() {
    if (area !== 'bench' || busy) return;
    const held = R.held, ph = phase(mem);
    if (held) { const l = held.letter, ex = ph === 'paper' ? examples(R.machine)[held.from] : null; question.innerHTML = maths(ph === 'paper' ? SHEET.asks(R.words(held.from), ex, l) : WIRE.asks(held.from, l)); return show(`held ${held.from} ${l}`, () => row(question, drop)); }
    if (ph !== 'relay' && ph !== 'paper' || !R.laid.length || !mem.bench && !mem.wire) return show(null);
    const full = ph === 'paper' && R.start && !R.missing.length;
    show(`build ${ph} ${full}`, () => row(...full ? [done] : [], wipe));
  }
  function discOfBench(id, up) {
    store(); touched();
    if (up && phase(mem) === 'relay') once('disc', () => tell(granny, WIRE.one));
    board2();
  }
  function begin() {   /* the sand of the workshop */
    if (sweeping2) return;
    sweeping2 = true; game.sound('sweep', R.where({ state: 'two' }));
    game.scene('sweep', s => s.wait(1.6, k => { R.sand(1 - k); room.sand?.('bench', 1 - k); }), { free: true });
    R.show({ post: true, floor: true }); benchSign(`${RELAY.sign.asks}   ${RELAY.sign.letters}\n${RELAY.sign.words}`);
    explain(granny, mem.sails ? WIRE.bench : WIRE.straight).then(() => { mem.bench = true; keep(); sweeping2 = false; });
  }
  async function send() {
    const f = R;
    if (busy) return;
    if (!f.laid.length) return void tell(granny, WIRE.none);
    if (f.missing.length) { const n = f.near(); f.hint({ socket: n }); setTimeout(() => f.hint(null), 4000); return void tell(granny, WIRE.early); }
    if (!f.start) return void tell(granny, WIRE.noStart);
    busy = 'Δες το φανάρι: διαβάζει τη λέξη'; f.may(null); show(null); f.blame(null); blame.relay = null; f.hint(null);
    const built = f.machine, bad = checkRelay(built), sees = here(stathis) ? stathis : granny;
    let good = false;
    await game.scene('relay-trial', async s => {
      try {
        await tell(sees, WIRE.trial);
        for (const w of bad ? [bad.word] : ['aab', 'aba']) {
          await f.run(w, { each: async (l, i) => { game.sound(l); }, fast: () => s.skipped });
          await s.wait(.4); if (!bad) await tell(sees, w === 'aab' ? WIRE.yes : WIRE.no);
        }
        if (bad) {
          const r = wrongRelay(bad);
          f.blame(blameOf(bad)); await tell(sees, r.stathis);
          if (r.granny && !said[`wrong ${r.key}`]) { said[`wrong ${r.key}`] = true; await tell(granny, r.granny); }
        } else good = true;
      } finally { busy = null; }
    }, { free: true });
    f.lamp(null); if (!good) f.light(null);
    if (!good) {
      if (!bad) return;
      fails++; blame.relay = bad.kind === 'says' ? { arrow: bad.arrow } : bad.kind === 'start' ? { start: bad.at } : bad.at === 'had' && bad.extra ? { pull: 'had' } : { final: bad.at, extra: bad.extra };
      game.lost(...bad.at === 'two' ? [['dfa-design'], { spot: 'telegraph', sign: 'Προσθέτει συνέχεια καταστάσεις: τρία a, τέσσερα a, πέντε a, …' }] : [['dfa-pattern'], { spot: 'telegraph', ...bad.arrow?.[0] === 'ab' && bad.at === 'none' && { sign: 'Ψάχνει το abb. Έχει ab, έρχεται a, και γυρίζει στην αρχή.' } }]);
      if (fails === 2) game.stuck('telegraph');
      keep(); board2(); return;
    }
    const two = twins(built)[0], had = built.finals.some(q => q === 'had' && q in examples(built));
    if (two) { f.hint({ states: two }); await explain(granny, WIRE.twins); f.hint(null); } else if (had) await explain(granny, WIRE.had);
    f.wire(false); game.sound('question', AT.cable.bench);
    mem.wire = true; keep(); board.ticks(true); game.won(['dfa-pattern', 'dfa-design'], { spot: 'telegraph' }); game.note('dfa-method'); game.note('dfa-pattern'); fails = 0; show(null);
    explain(granny, WIRE.works); explain(granny, WIRE.three);
  }
  const blameOf = b => b.kind === 'says' ? { arrow: b.arrow } : b.kind === 'start' ? { start: b.at } : { final: b.at };

  /* ================ 3. The sheet of September ================ */
  let paper = null, reading = false;
  const free = () => { const have = R.laid.map(id => R.words(id)); return [0, 1, 2, 3, 4, 5].map(i => `q_${i}`).find(q => !have.includes(q)); };
  function circleOfPaper() { return phase(mem) === 'paper' ? free() : undefined; }
  const paperNow = () => paper?.phase === 'draw' && paper.set(R.machine, id => R.words(id) ?? '', examples(R.machine));
  const makePaper = () => createPaper(game, SEP19_1A, { ...PAPER, places: RELAY.places });
  async function giveSheet() {
    if (reading || paper) return;
    reading = true;
    try {
      await tell(stathis, SHEET.give);
      benchSign(null); const over = R.flip(); await tell(granny, SHEET.flip); await over;
      paper = makePaper();
      await game.scene('sheet', s => paper.read(s), { free: true });
      mem.read = true; keep(); paperNow(); explain(granny, SHEET.draw);
    } finally { reading = false; }
  }
  async function give() {
    const f = R;
    if (busy || !paper || f.held) return;
    if (!f.laid.length) return void tell(granny, SHEET.none);
    if (f.missing.length) return void tell(granny, SHEET.early);
    if (!f.start) return void tell(granny, SHEET.noStart);
    busy = 'Η γιαγιά διαβάζει το χαρτί'; f.may(null); f.blame(null); blame.relay = null; show(null);
    const built = f.machine, j = judge(built), name = id => f.words(id);
    mem.readings = (mem.readings ?? 0) + 1; keep();
    let wrong = null;
    await game.scene('reads', async s => {
      try {
        const list = j.ok ? ['aba', 'abba'] : j.kind === 'two' ? [...new Set([j.u + j.z, j.v + j.z])] : [j.word];
        let last = -1;
        await paper.play(s, list, { bad: j.ok ? null : { states: [j.disc], arrows: j.arrows ?? [] }, then: (l, i) => { if (i !== last) { last = i; f.lamp(built.start); } f.roll(l); } });
        if (j.ok) return;
        wrong = wrongPaper(j, name); f.blame(j.kind === 'two' ? { state: j.disc, arrows: j.arrows } : { final: j.disc }); await tell(granny, wrong.lines);
      } finally { busy = null; }
    }, { free: true });
    f.hurry(); f.lamp(null); paper?.clean();
    if (!j.ok) {
      if (!wrong) return;
      blame.relay = j.kind === 'two' ? { text: wrong.blame, state: j.disc } : { final: j.disc, extra: j.extra }; fails++;
      const l = lostPaper(j, built); game.lost([l.skill], { spot: 'paper', ...l.sign && { sign: l.sign } }); if (fails === 2) game.stuck('paper'); keep();
      if (j.kind === 'two') hintPaper(); return board2();
    }
    for (const id of j.idle) await explain(granny, SHEET.idle(name(id)));
    if (j.same[0]) await explain(granny, SHEET.spare(name(j.same[0][0]), name(j.same[0][1]), j.means[j.same[0][0]] === 'q3'));
    const means = f.laid.filter(id => id in j.means).map(id => [name(id), SHEET.means[j.means[id]]]).sort((a, b) => a[0] < b[0] ? -1 : 1), four = j.discs === 4 && f.laid.length === 4;
    if (four) means.find(m => m[0] === name(built.start))[1] = SHEET.means.q0;
    mem.sheet2 = true; game.award('sep19-1a'); if (four) game.award('fewest');
    game.won(['dfa-design', 'dfa-pattern', 'dfa-state-meaning'], { spot: 'paper', hard: mem.readings === 1 ? 2 : 1 }); keep();
    if (paper) await game.scene('said', s => paper.said(s, means), { free: true });
    paper?.remove(); paper = null; tell(granny, [...SHEET.done, ...four ? [SHEET.four] : []]);
  }
  let hints = 0;
  const hintPaper = () => { tell(granny, SHEET.slow[Math.min(hints++, 2)]); slow = 0; };

  /* ================ 4. Ribbons ================ */
  let typed = '', chip = null, answers = null, misses = { w: 0, u: 0 }, dirty = true, tried = null;
  const eq = () => mem.eq ?? {}, equation = () => (eq().w?.length ?? 0) < 2 ? 'w' : (eq().u?.length ?? 0) < 2 ? 'u' : null;
  const put = l => () => { if (typed.length >= MOST) return void tell(stathis, RIBBONS.long); typed += l; tried = null; dirty = true; game.sound(l); game.sound('telegraph'); chip.set(typed, null); drawBoard(); };
  const keysA = button('a', put('a'), { key: 'Digit1' }), keysB = button('b', put('b'), { key: 'Digit2' }), rub = button('Σβήσε', () => { typed = ''; tried = null; chip.set('', null); drawBoard(); }, { key: 'KeyX' }), print = button('Έτοιμη', () => printed(), { key: 'KeyT' });
  const typing = () => { chip ??= word('', { at: null, name: 'Κορδέλα' }); chip.set(typed, null); show('typing', () => row(chip, keysA, keysB, rub, print)); };
  /** What hangs on the board now: two rows of pieces, each piece with the words it is called by. */
  function drawBoard() {
    const e = eq(), id = equation();
    if (!mem.sheet2) return board.rows(mem.wire ? [['ab']] : [], mem.wire ? [['ab']] : []);
    if (!e.y) return board.rows([['ab', 'x']], typed ? [[typed, 'y']] : []);
    if (!e.turned) return board.rows([['ab', 'x'], ['b', 'y']], [['b', 'y'], ['ab', 'x']]);
    if (!id) return board.rows(EQUATIONS.u.top(e.u?.[1] ?? 'ab'), EQUATIONS.u.low(e.u?.[1] ?? 'ab'), { good: true });
    const w = tried ?? typed, E = EQUATIONS[id], r = tried === null ? null : tryWord(id, tried);
    board.rows(E.top(w), E.low(w), { hole: tried === null && !typed ? E.id : null, good: r?.right, bad: r && !r.right ? r.at : null });
  }
  function printed() {
    const w = typed, id = equation();
    if (listen) return;
    game.sound('print', at(P.stathis));
    if (!eq().y) {
      if (w !== 'b') return void tell(stathis, RIBBONS.other).then(() => { if (typed === w) { typed = ''; chip.set('', null); drawBoard(); } });
      mem.eq = { ...eq(), y: true }; keep(); typed = ''; drawBoard(); show(null); return void explain(stathis, RIBBONS.glue);
    }
    if (!id) return;
    const had = eq()[id] ?? [], r = tryWord(id, w, had); tried = w; typed = ''; chip.set('', null); drawBoard(); game.sound(r.right ? 'yes' : 'no');
    if (!r.right || r.again) {
      misses[id]++; explain(stathis, [...heard(id, w, r, had.length), ...misses[id] % 3 === 0 ? [RIBBONS.help[id][Math.min(1, had.length)]] : []]).then(() => { if (tried === w) { tried = null; drawBoard(); } });
      return;
    }
    misses[id] = 0; explain(stathis, heard(id, w, r, had.length)).then(() => { tried = null; drawBoard(); if (had.length) tell(stathis, id === 'w' ? RIBBONS.u : RIBBONS.sheet); });
    mem.eq = { ...eq(), [id]: [...had, w] }; keep();
  }
  function turn() {
    if (listen) return;
    listen++; game.sound('flip', at(P.stathis)); board.turn(() => board.rows([['b', 'y^R'], ['ba', 'x^R']], [['b', 'y'], ['ab', 'x']]));
    tell(stathis, RIBBONS.turned).then(() => { listen--; mem.eq = { ...eq(), turned: true }; keep(); drawBoard(); explain(stathis, RIBBONS.w); });
  }
  async function truth() {
    if (answers) return;
    answers = createAnswer(game, TRUTH_4A, { reader: 'Η γιαγιά', keep: kept => { mem.draft2 = { n: (mem.draft2?.n ?? 0) + 1, kept }; keep(); } });
    let got = null;
    try { got = await game.scene('truth', s => answers.write(s, mem.draft2?.kept), { free: true }); } finally { answers?.remove(); answers = null; }
    for (const w of got?.wrong ?? []) game.lost([w.skill ?? 'equation-answer'], { spot: 'ribbons', ...w.id === '1' && { sign: 'Βλέπει ότι οι λύσεις δεν είναι άπειρες' } });
    if (!got?.done) return;
    mem.truth = true; keep(); leave();
  }
  const leave = () => {
    if (leave.on || mem.ribbons) return;
    leave.on = true; explain(stathis, RIBBONS.end).then(() => {
      mem.ribbons = true; keep(); game.rescue('epsilon'); game.note('reverse-word'); game.won(['word-equation', 'reverse-word', 'equation-answer'], { spot: 'ribbons' });
      stathis.seat(null); stathis.pose('idle'); stathis.walk(47, -1).then(() => { gone = true; stathis.place(200, 200, 0, 0); });
    });
  };

  /* ================ People ================ */
  const here = who => near(who, h, 16);
  let post = null;
  function postOf() { const ph = phase(mem); return mem.ribbons ? 'gone' : (ph === 'relay' && mem.wish2 || ph === 'paper') ? 'bench' : 'seat'; }
  function moveStathis(at1 = false) {
    const to = postOf();
    if (to === post || busy || listen && !at1) return;
    const was = post; post = to;
    if (to === 'gone') { if (was === null) { gone = true; stathis.place(200, 200, 0, 0); } return; }
    const p = to === 'bench' ? AT.stathis : P.stathis, sit = () => { if (post !== to) return; stathis.place(p.x, p.z, p.yaw ?? 0, p.y); if (to === 'seat') { stathis.seat(P.stathis.seat ?? .45); stathis.pose('sit'); } else { stathis.seat(null); stathis.pose('idle'); } };
    if (at1 || was === null || !near(stathis, h, 26)) return sit();
    stathis.seat(null); stathis.pose('idle');
    const way = to === 'bench' ? [[37, -.6], [29, -.6], [25.4, -4], [p.x, p.z]] : [[25.4, -4], [29, -.6], [37, -.6], [38, -2.6]];
    (async () => { for (const [x, z] of way) if (post !== to || !await stathis.walk(x, z, { run: true })) break; sit(); })();
  }
  function talkStathis() {
    const ph = phase(mem);
    if (!ph || gone) return false;
    if (ph === 'boat' || ph === 'relay' && !mem.wish2) return tell(stathis, WIRE.office).then(() => { mem.wish2 = true; keep(); }), true;
    if (ph === 'relay') return tell(stathis, area === 'bench' ? WIRE.berth : WIRE.again), true;
    if (ph === 'paper') return mem.read ? tell(granny, SHEET.reads) : giveSheet(), true;
    if (mem.truth) return leave(), true;
    return tell(stathis, !eq().y ? RIBBONS.x : !eq().turned ? RIBBONS.glue : equation() ? RIBBONS[equation()] : RIBBONS.sheet), true;
  }
  function talkGranny() {
    const ph = phase(mem);
    if (!ph) return false;
    if (busy) return true;
    if (!mem.back) return explain(granny, [...BACK.first, ...mem.lamp ? BACK.boat : []]).then(() => { mem.back = true; keep(); if (!mem.lamp) tell(granny, BACK.dark); }), true;
    if (!mem.sails && (ph === 'boat' || area === 'boat')) {
      if (!mem.lamp) return tell(granny, BACK.dark), true;
      if (area !== 'boat') return tell(granny, BACK.boat), true;
      if (!mem.pulls?.a || !mem.pulls?.b) return tell(granny, SAID.levers), true;
      if (!mem.swept) return sweep(), true;
      return ready(), true;
    }
    if (ph === 'relay') return tell(granny, !mem.wish2 ? SAID.next : area === 'bench' && mem.bench ? WIRE.idle : WIRE.straight), true;
    if (ph === 'paper') { if (!mem.read) tell(granny, 'Ο Στάθης έχει ένα παλιό θέμα. Πάρε το χαρτί του.'); else if (R.laid.length && !R.missing.length && R.start) give(); else tell(granny, SHEET.slow[Math.min(hints, 2)]); return true; }
    if (ph === 'ribbons') return tell(granny, 'Ο Στάθης σε περιμένει στο τηλεγραφείο, με τις κορδέλες.'), true;
    return tell(granny, mem.bye ? END.at(-1) : END).then(() => { mem.bye = true; keep(); }), true;
  }

  /* ================ What else can be used ================ */
  const office = { x: AT.board.x, y: P.stathis.y, z: AT.board.z };
  spots.push(
    { id: 'v-berth', x: -11.3, z: 5.9, w: .6, d: .6, reach: 1.4, verb: 'Κοίτα', title: 'Άδεια θέση', do: () => tell(null, LOOKS.berth) },
    { id: 'v-keys', x: AT.keys.x, z: AT.keys.z, w: .5, d: .4, reach: 1.3, peck: true, verb: 'Χτύπα', title: 'Τηλέγραφος', when: () => panel !== 'typing' && !listen && !answers && !(eq().y && !eq().turned) && !(mem.sheet2 && eq().turned && !equation()), do: () => phase(mem) === 'ribbons' ? typing() : void tell(null, LOOKS.keys) },
    { id: 'v-board', x: AT.board.x, z: AT.board.z + .3, w: 1.6, d: .4, reach: 1.7, verb: () => eq().turned ? 'Γράψε' : 'Γύρνα', title: () => eq().turned ? 'Χαρτί' : 'Κορδέλα', when: () => phase(mem) === 'ribbons' && !listen && !answers && !!eq().y && (!eq().turned || !equation() && !mem.truth), do: () => eq().turned ? truth() : turn() },
    { id: 'v-ride', x: AT.plank.x, z: AT.plank.z, w: .8, d: .8, reach: 1.1, verb: 'Μπες', title: 'Βάρκα', when: () => !!mem.sails && boat.waits() === 'berth' && !boat.riding, do: () => boat.board() },
    { id: 'v-ride-far', x: AT.far.x, z: AT.far.z, w: 1.6, d: 1, reach: 1.3, verb: 'Μπες', title: 'Βάρκα', when: () => !!mem.sails && boat.waits() === 'far' && !boat.riding, do: () => boat.board() },
    { id: 'v-book', x: AT.book.x, z: AT.book.z, w: .5, d: .5, reach: 1.4, verb: 'Πάρε', title: 'Βιβλίο', when: () => !hasBook(game, 'memory'), do: () => { collectBook(game, 'memory'); board.book(false); tell(granny, BOOK); } }
  );
  const lamps = createLamps(game, room, { tell, mem, busy: () => !!(busy || listen || answers || paper) });
  spots.push(...lamps.spots); scene.add(lamps.group);

  /* ================ Every moment ================ */
  function place() {
    const { x, z } = h, m = id => area === id ? 1.2 : 0;
    if (B.inside(x, z, 1 + m('boat')) || x < -8.4 + m('boat') && x > -14.5 && z < -8.3 + m('boat') && z > -14.5 - m('boat')) return 'boat';
    if (R.inside(x, z, .8 + m('bench')) || Math.abs(x - 21) < 8 + m('bench') && z < 1.4 + m('bench') && z > -12) return 'bench';
    if (x > 34 - m('office') && x < 44 && z < .4 + m('office') && z > -4.4) return 'office';
    return null;
  }
  const VIEWS = {
    'v-boat': { from: { x: 4.4, y: 13.6, z: -13 }, at: { x: -5, y: 1, z: -13 }, across: 13 }, 'v-levers': { from: { x: -2.2, y: 6.4, z: -11.1 }, at: { x: -12.4, y: 1.2, z: -11.3 }, across: 7 },
    'v-bench': { from: { x: 24.2, y: 15.4, z: 4.6 }, at: { x: 20.7, y: 1, z: -5.4 }, across: 13.4 },
    'v-paper': (w, h) => w <= h ? { from: { x: 24.6, y: 17.4, z: 7 }, at: { x: 21, y: 1, z: -2 }, across: 13.8 } : { from: { x: 18.4, y: 18.4, z: 4.4 }, at: { x: 13.4, y: 1, z: -6 } },
    'v-office': { from: { x: AT.board.x + .3, y: P.stathis.y + 2.2, z: 1.3 }, at: { x: AT.board.x + .3, y: P.stathis.y + 1.35, z: AT.board.z }, across: 4 }
  };
  const N = { area: null }, floor = {};
  function look(f, id) { return Object.assign(floor, { discs: f.laid.length, held: f.held, missing: f.missing, near: f.near(), start: f.start, finals: f.finals, blame: blame[id] ?? null }); }
  function enter(to) {
    if (to === area) return;
    if (panel) { panel = null; game.panel(null); }
    if (area === 'bench') { R.drop(); if (paper && to !== 'bench' && !reading) { paper.remove(); paper = null; } }
    area = to; slow = 0;
    if (to === 'bench') board2();
    if (to && open(mem)) { keepText(mem, 'at', to); keep(); }
  }
  const V = {
    spots, solids, views: VIEWS, now: null, get busy() { return busy; },
    stand() { const ph = phase(mem); return !ph || !mem.back ? 'square' : ph === 'boat' ? mem.lamp ? 'boat' : 'square' : area === 'boat' && !mem.sails ? 'boat' : ph === 'end' ? mem.bye ? 'tolls' : 'square' : 'bench'; },
    talk: talkGranny, stathis: talkStathis, get stathisGone() { return gone; },
    where(to) {
      const [what, id, o] = to;
      if (what === 'village') { const f = id === 'boat' ? B : R; return o ? f.where(o) : { ...f.where({ state: id === 'boat' ? 'p1' : 'two' }) }; }
      return { 'v-rope': rope.where, 'v-engine': engine.where, 'v-trial': trial.where, 'v-keys': { x: AT.keys.x, y: P.stathis.y + 1.2, z: AT.keys.z }, 'v-board': { ...office, y: office.y + 2.5 } }[what] ?? null;
    },
    start() {
      busy = null; listen = 0; panel = null; area = null; pulling = sweeping = sweeping2 = reading = false; paper = null; answers = null; typed = ''; tried = null; slow = 0; fails = 0; post = null; leave.on = false;
      boat.reset(); dressBoat(); dressBench(); drawBoard(); board.ticks(!!mem.wire); board.book(!hasBook(game, 'memory')); lamps.start(); moveStathis(true);
    },
    stop() { R.drop(); paper?.remove(); paper = null; answers?.remove(); answers = null; boat.leave(); },
    /** Only the machine that is not finished yet, where he stands. */
    restart() { if (mem.at?.text === 'boat' && !mem.sails) { B.clear(); store(); return 'boat'; } if (mem.at?.text === 'bench' && !mem.sheet2) { R.clear(); store(); return 'bench'; } return null; },
    stations: { boat: { x: -9.2, y: 1, z: -11.2, yaw: W, look: W }, bench: { x: 21, y: 1, z: 1, yaw: Math.PI, look: Math.PI }, office: { x: 37, y: P.stathis.y, z: -1.6, yaw: Math.PI, look: Math.PI } },
    update(dt, time, who) {
      board.group.visible = Math.hypot(who.x - AT.board.x, who.z - AT.board.z) < 30 * detail.reach;
      boat.update(dt, time, who, B); board.update(dt, time); for (const l of levers) l.update(dt, time); lamps.update(dt, time, who);
      if (!open(mem)) { V.now = null; return; }
      enter(place()); moveStathis();
      const ph = phase(mem), building = area === 'bench' && (ph === 'relay' && mem.bench || ph === 'paper' && paper?.phase === 'draw') && !busy, onFloor = R.inside(who.x, who.z, .2);
      if (area === 'boat' && !mem.sails && mem.back && mem.lamp && near(granny, h, 9)) once('levers', () => { if (!mem.swept) tell(granny, mem.pulls?.a && mem.pulls?.b ? [] : SAID.levers); });
      if (area === 'boat' && mem.pulls?.a && mem.pulls?.b && !mem.swept && !listen && !pulling && near(granny, h, 12)) sweep();
      if (!mem.sails) B.may(mem.swept && !busy && !listen ? { discs: true, arrows: false, centre: all8() ? !B.start || blame.boat?.start ? 'start' : 'final' : null } : null);
      if (area === 'bench' && ph === 'relay' && mem.wish2 && !mem.bench && !listen) begin();
      if (area === 'bench' && ph === 'relay' && mem.bench && onFloor && !listen) once('floor', () => explain(granny, WIRE.floor));
      if (ph === 'paper' && mem.read && area === 'bench' && !paper && !reading && !busy) { paper = makePaper().open(); paperNow(); }
      R.may(building ? { discs: true, arrows: true, centre: ph === 'paper' ? !R.laid.length ? null : !R.start || blame.relay?.start ? 'start' : 'final' : R.missing.length || !R.laid.length ? null : !R.start || blame.relay?.start ? 'start' : 'final' } : null);
      if (building) {
        board2();
        /* he stands with an arrow on a circle that is down, and waits */
        const under = R.held && ph === 'relay' && !R.over && R.plan.disc(who.x, who.z); stood = under && !R.laid.includes(under) ? stood + dt : 0; if (stood > 1.3) once('down', () => tell(granny, WIRE.down));
        const quiet = !R.held && (R.missing.length || !R.start || R.laid.length < 3);
        if (!listen && quiet && (slow += dt) > SLOW) { slow = 0; if (ph === 'paper') hintPaper(); else tell(granny, !R.laid.includes('a') ? WIRE.slow : !R.laid.includes('ab') && !R.laid.includes('had') ? WIRE.slowAb : !R.laid.includes('none') ? WIRE.slower : WIRE.early); }
      }
      if (area === 'office' && ph === 'ribbons') { if (!eq().y && post === 'seat') once('x', () => explain(stathis, RIBBONS.x)); if (panel === 'typing' && (!near(AT.keys, h, 2.6) || !listen && (eq().turned ? !equation() : eq().y))) show(null); if (mem.truth) leave(); }
      else if (panel === 'typing') show(null);
      if (mem.ribbons && !mem.bye && near(granny, h, 9)) once('end', () => tell(granny, END).then(() => { mem.bye = true; keep(); }));
      if (mem.sails && area === 'boat' && boat.leaving) { boat.leaving = false; if (near(AT.berth, h, 24)) B.run('ab'); }
      Object.assign(N, { area, busy, listen: listen > 0, name: id => (area === 'boat' ? B : R).words(id) ?? '', state, lit: B.lit, built: B.machine, paper: paper?.phase ?? null, typed, sheet: answers ? { text: answers.goal?.text ?? answers.goal ?? 'Διάβασε το χαρτί', at: null } : null,
        floor: area === 'boat' ? mem.swept ? look(B, 'boat') : null : area === 'bench' && (mem.bench || mem.wire) ? look(R, 'relay') : null });
      if (pulling && !N.lit && !pending) N.lit = B.laid[0] ?? null;
      const g = boat.riding ? { text: boat.waits() ? 'Κατέβα από τη βάρκα: E' : 'Η βάρκα πάει τα ψάρια', at: null } : lamps.goal ?? goal(mem, N);
      const v = boat.riding || answers ? null : area === 'bench' && paper ? 'v-paper' : area === 'boat' && !mem.sails && mem.back && mem.lamp ? mem.swept || sweeping ? B.inside(who.x, who.z, .4) || busy || pulling ? 'v-boat' : 'v-levers' : 'v-levers' : area === 'bench' && (sweeping2 || ph === 'relay' && mem.bench || ph === 'paper' && listen && !reading) ? 'v-bench' : area === 'office' && ph === 'ribbons' && near(AT.board, h, 3) ? 'v-office' : null;
      /* on a phone there is no key E to be named */
      V.now = { goal: document.getElementById('ui').dataset.hands === 'touch' ? { ...g, text: g.text.replace(/: E( για το επόμενο)?/, '') } : g, view: v };
    },
    probe: { B, R, boat, board, lamps, get area() { return area; }, get busy() { return busy; }, get listen() { return listen; }, get state() { return state; }, get paper() { return paper; }, get answers() { return answers; }, get panel() { return panel; }, blame }
  };
  return V;
}
