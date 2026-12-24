/* The plain (docs/places/plain.md): expressions at the station, two floors at the switch, the pumping theorem at the silo, and the train. This file makes it
   happen. What there is to know about it is play.js (machines, goals, checks), what is said is lines.js, the sheets are papers.js, what one sees is
   room.js. An expression on the ground is land/rails.js, an automaton land/floor.js, one that has several lanterns land/many.js.
   How it hangs together is as in coast/index.js: mem only grows, update() looks where the player is and everything else follows from that and from
   mem, tell() says one thing after the other and every line waits for E. Station (1 to 6), switch (8 to 10), silo (11 to 13), train (14), lanterns of
   the road, in this order below. tools/play/plain.mjs plays it.

   Where things are and what moves is asked of room.js by the names in its header. Whatever is not there is left out, nothing breaks. */
import { role } from '../../../people/cast.js';
import { folk } from '../tower/folk.js';
import { person } from '../../../people/people.js';
import { differ } from '../../../theory/automata.js';
import { accepts as gives, parse, toNFA } from '../../../theory/regex.js';
import { createAnswer } from '../../../ui/answer.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { createDrawing } from '../../../ui/drawing.js';
import { maths } from '../../../ui/maths.js';
import { button, row, word } from '../../../ui/pieces.js';
import { createChalk } from '../land/chalk.js';
import { createFloor } from '../land/floor.js';
import { createMany } from '../land/many.js';
import { createRails } from '../land/rails.js';
import { createRide } from '../land/ride.js';
import { pathOf, spell, within } from '../land/track.js';
import { next as exercise } from '../practice/index.js';
import { SEP19_1B } from '../sheets/pumping.js';
import * as L from './lines.js';
import { SEP25_1B, july, proof } from './papers.js';
import { FLOORS, LAMPS, PUMP, RIBBONS, ROADSIDE, SIGNAL, STEPS, TRAINS, TURN, YARD, boardText, checkBack, checkBoard, checkSilo2, cutOf, goal, keepText, pumped, ε } from './play.js';
import { createRoom } from './room.js';

/* The big letters of the panel draw ( like [. An expression has to look as in the exam. */
const SANS = 'Commissioner,system-ui,sans-serif', AB = ['a', 'b'], near = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r, tree = t => { try { return parse(t, AB); } catch { return null; } };
/* The three of this region. In class they sit at 'loop', 'union' and 'pump' of class/seats.js. */
const LOOKS = {
  lena: { name: 'Λένα', voice: { like: 'mouse', pitch: 1.05 }, look: { species: 'rabbit', top: ['sweater', '#d8674a'], extras: ['glasses'] } },
  marina: { name: 'Μαρίνα', voice: { like: 'crow', pitch: 1 }, look: { species: 'goat', top: ['sweater', '#b8506e'] } },
  tasos: { name: 'Τάσος', voice: { like: 'argyris', pitch: .9 }, look: { species: 'bear', build: 'broad', top: ['tracksuit', '#c9785f'], bottom: 'tracksuit', extras: ['frappe'] } }
};

/* The carter of the coast: a hedgehog in a waistcoat, a cap against the sun. */
const CARTER = { species: 'hedgehog', build: ['short', { tall: 1.34, round: .8 }], top: ['vest', '#6a7a4a', '#e8d6b0'], bottom: ['trousers', '#5a4a3a'], shoes: ['boots', '#5a3a22'], extras: ['cap'], hat: '#8a5a3a', hat2: '#e8d6b0', face: { lids: .3 } };

export function createPlace(game) {
  const { mem, shared } = game, h = game.hero, keep = () => game.keep();
  const room = createRoom(game), { scene, world } = room, P = { ...room.points, marina: { ...room.points.marina, x: room.points.marina.x + 1.3 } }, spots = [], does = (what, ...a) => room[what]?.(...a);
  /* Marina stands beside the window with the book, so that E finds one or the other. */
  const did = (key, value = true) => { mem[key] = value; keep(); }, sheets = () => mem.sheets ?? {};

  /* ---------- People ---------- */
  const who = (id, at) => { const { look, ...o } = LOOKS[id]; return game.actor({ id, ...o, model: person(look), ...at, give: .1 }); };
  const granny = game.actor({ ...role('granny'), ...P.grannyDoor, give: .2 });
  /* Who else is in the plain. The carter brought the fish of the coast over the bridge and waits for the train as everybody does. The miller and the
     station mistress stand in the queue of the tower (docs/world.md) until the sun has set: then they are home again. */
  const carter = P.carter && game.actor({ id: 'carter', name: 'Καροτσέρης', voice: { like: 'guard', pitch: 1.08, rough: .2 }, model: person(CARTER), ...P.carter, give: .1 });
  const home = shared.lit?.sun ? { miller: P.miller && game.actor({ ...folk('miller'), ...P.miller, give: .1 }), mistress: P.mistress && game.actor({ ...folk('stationmistress'), id: 'mistress', ...P.mistress, give: .1 }) } : {};
  const WHO = { carter, ...home, granny, lena: sheets().lena ? null : who('lena', P.lenaYard), marina: sheets().marina ? null : who('marina', P.marina), tasos: sheets().tasos ? null : who('tasos', P.tasos) };

  /* ---------- Talk: one after the other, as on the coast ---------- */
  const line = [];
  let talking = false;
  function tell(by, lines, { between, first = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? [WHO[l[0]] ?? LOOKS[l[0]]?.name ?? l[0], l[1]] : [WHO[by] ?? LOOKS[by]?.name ?? by, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line[first ? 'unshift' : 'push']({ all, between, done }); talk(); });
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
  /** From the south, high enough for all of a line: what is written there stands upright, and it is read from left to right. */
  const desk_ = { from: { x: 27.2, y: 8.4, z: -16.2 }, at: { x: 27.2, y: 2.8, z: -28.6 }, across: 21 };   /* what Lena wants, what he has written, and the rails of it, under the panel */
  /** The whole automaton and the question painted under it, wherever he stands on it. */
  const wide_ = f => ({ ...f.frame, reach: f.frame.reach + 2.6, across: 19, about: { ...f.frame.about, z: f.frame.about.z + 2, k: .8 } });
  const over_ = r => { const { x0, x1, z0, z1 } = r.box, w = Math.max(10, x1 - x0), x = (x0 + x1) / 2, z = (z0 + z1) / 2; return { from: { x, y: 2.5 + w * .5, z: z + 3 + w * .42 }, at: { x, y: 1.4, z: z - .6 }, across: w + 3 }; };
  /** One thing at a time: whatever is being shown keeps the next lever waiting, and the goal says what it is. */
  let busy = null;
  function act(what, f, view) {
    if (busy) return Promise.resolve();
    busy = what; hidePanel(); if (view) { frameOn = view; game.frame(view, .8); }
    return game.scene('act', async s => { try { await f(s); } finally { busy = null; if (shown?.startsWith?.('trial')) hidePanel(); } }, { free: true });
  }

  /* ---------- What stands there ---------- */
  const R = {}, F = {}, bad = {};
  /* The post with ΝΑΙ and ΟΧΙ stands on the far side of the floor, or to its left: off the road, and not where the camera goes. */
  const postOf = id => { const { x0, z0 } = room.floors[id]; return id === 'silo' ? { x: x0 + 9.4, z: z0 - .9 } : { x: x0 - 1.4, z: z0 + 6 }; };
  const lay = thing => { scene.add(thing.group); world.solids.push(...thing.solids); world.grid = null; spots.push(...thing.spots); return thing; };
  for (const y of YARD) R[y.id] = lay(createRails(game, tree(y.text), { id: y.id, x: y.x, z: y.z, y: 1, fit: 36, board: room.boards?.[y.id] ?? null, on: { end: e => ended(y.id, e), wrong: e => strayed(y.id, e), step: read, back: read, ready: read, take: () => took(y.id) } }));
  R.signal = lay(createRails(game, tree(SIGNAL.text), { id: 'signal', x: SIGNAL.x, z: SIGNAL.z, y: 1, fit: 18, board: room.boards?.signal ?? null, miss: mem.signal ? null : [], on: { hold() { bad.signal = null; R.signal.blame(null); }, lay() { does('wire', 'signal', false); }, drop() { does('wire', 'signal', true); } } }));
  F.mountain = lay(createFloor(game, FLOORS.mountain, { y: 1, post: postOf('mountain'), on: walkOn('mountain') }));
  F.silo2 = lay(createFloor(game, FLOORS.silo2, { y: 1, post: postOf('silo2'), yours: { finals: true }, on: { ...walkOn('silo2'), final() { bad.silo2 = null; F.silo2.blame(null); store('silo2'); } } }));
  F.back = lay(createMany(game, { ...FLOORS.back, start: 'q0', finals: ['q2'], moves: FLOORS.mountain.moves }, { y: 1, post: postOf('back'), yours: { start: true, finals: true }, on: { ...walkOn('back'), turn: turned, start: changed, final: changed, lost: e => { lost = e.near; if (!talking) tell('granny', L.BACK.lost(e.letter)); }, found: () => { lost = null; } } }));
  F.silo = lay(createFloor(game, FLOORS.silo, { y: 1, post: postOf('silo'), on: walkOn('silo') }));
  const chalk = createChalk(game, F.silo), store = id => { keepText(mem, id, F[id].text()); keep(); };

  /* ================ 1 to 3: the yard ================ */
  const yard = () => mem.yard ?? 0, stepNow = () => mem.lena && yard() < STEPS.length ? STEPS[yard()] : null;
  let strayedAt = false, view = null, over = false;
  /** What a lantern or a cart reads: the word on the screen follows it. */
  function read(e) { strayedAt = false; sheetOf?.lit(e?.path ?? null); const r = R[reading]?.reading; if (r && view) { view.set(r.word ?? '', r.free ? null : r.i ?? 0); view.style.display = r.free && !r.word ? 'none' : ''; } }
  let reading = null, sheetOf = null;
  /** The expression of a line, as its board has it: the board stands at the far end, and from above one does not see it. The part he treads on is lit there too. */
  function written(from, ask = null) {
    const el = document.createElement('div'), list = ask === null ? spell(from) : spell(tree(SIGNAL.text), { ask }), line = document.createElement('b');
    el.className = 'piece'; el.innerHTML = '<span class="tag">Έκφραση</span>'; line.style.cssText = `font:700 1.2em/1.2 ${SANS};white-space:pre`; el.append(line);
    const parts = list.map(o => { const i = document.createElement('i'); i.style.cssText = 'font-style:normal;padding:0 .06em;border-radius:.1em'; i.textContent = o.text === '*' ? '∗' : o.text; line.append(i); return i; });
    el.lit = path => { const at = path === null ? null : pathOf(path); parts.forEach((p, i) => { const on = at !== null && within(list[i].path, at); p.style.background = on ? '#ffd34d' : ''; p.style.color = on ? '#2a1420' : ''; }); };
    return el;
  }
  /** A word that goes by itself: it stands there while it is read. each: for run() */
  function trial(w, ...more) { const v = word(w, { at: 0, name: 'Λέξη' }); shown = null; show(() => row(...more, v), `trial ${w}`); return { each: (_, i) => { v.at(i + 1); }, look: yes => { v.at(null); v.look(yes ? 'good' : 'bad'); } }; }
  function beginLine() {   /* the line that is due has the cart and is lit, those after it are dull */
    const s = stepNow(), id = s && YARD[s.line].id;
    for (const [i, y] of YARD.entries()) if (y.id !== 'five') { R[y.id].dim(!s ? false : i > s.line); if (y.id !== id) { R[y.id].cart(false); R[y.id].rest(); } }
    reading = id; over = strayedAt = false; view = null; hidePanel();
    if (!s) return;
    R[id].cart(true); R[id].walk(s.word ?? null); R[id].light(null);
  }
  function took(id) {
    if (id !== reading) return;
    const s = stepNow(); view = word(s.word ?? '', { at: s.word ? 0 : null, name: 'Λέξη' }); if (s.word == null) view.style.display = 'none';
    sheetOf = written(R[id].tree); show(() => row(sheetOf, view), `yard ${yard()}`);
    if (s.line === 3 && !mem.tolls) tell('granny', L.TOLLS).then(() => did('tolls'));
  }
  function strayed(id, e) {
    if (id !== reading) return;
    if (e.kind === 'letter' || e.kind === 'dead') strayedAt = true;
    if (e.kind === 'letter' && !talking) tell('granny', L.ASTRAY.plate(e.got, e.want));
    if (e.kind === 'left' && !talking) tell('granny', L.ASTRAY.short(ε(stepNow()?.word)));
  }
  function ended(id, { word: w, yes }) {
    const s = stepNow(), i = yard();
    if (id !== reading || !s || over) return;
    over = true; view?.look?.(yes ? 'good' : 'bad');
    const amiss = s.loops === 0 ? w && L.ASTRAY.none : s.loops === 2 ? w.length !== 2 && L.ASTRAY.loops(w.length) : s.word != null && yes !== s.yes && L.ASTRAY.short(ε(s.word));
    if (amiss) return void tell('granny', amiss).then(beginLine);
    if (s.word == null || yes) R[id].hang(ε(w));
    tell('granny', L.AFTER[i](w)).then(async () => {
      did('yard', Math.max(yard(), i + 1)); beginLine();
      if (yard() === STEPS.length) game.won(['regex-match', 'star'], { spot: 'yard' });
    });
  }

  /* ================ 4: the signal ================ */
  function dressSignal() { does('signal', !!mem.signal); does('wire', 'signal', !mem.signal && !!R.signal.missing); R.signal.may(!mem.signal); if (!mem.signal && mem.loop?.text) R.signal.load(mem.loop.text); }
  const pullSignal = () => act('Κοίτα τι τρένο βγαίνει στο σήμα', async s => {
    does('lever', 'signal'); game.sound('lever', P.signalLever);
    const r = R.signal;
    if (r.missing || r.held) { game.sound('question', P.signalLever); return tell(null, L.LOOKS.wire); }
    keepText(mem, 'loop', r.text()); keep();
    const right = !differ(toNFA(tree(SIGNAL.text), AB), toNFA(r.tree, AB)), w = right ? 'abab' : ['abb', 'aab'].find(w => gives(r.tree, w)) ?? 'abb';
    const t = trial(w, written(r.tree)), out = await r.run(w, { fast: () => s.skipped, each: t.each }); t.look(out.yes); await s.wait(.6);
    if (!right) {
      bad.signal = true; r.blame({ socket: true }); game.lost(['star-compare'], { spot: 'signal' }); keep();
      return tell('lena', w === 'aab' ? L.SIGNAL.first : L.SIGNAL.half);
    }
    did('signal'); dressSignal(); game.sound('signal', P.signalLever); game.audio.layer('signal', 1, 4);
    game.won(['star-compare'], { spot: 'signal' });
    return tell(null, L.SIGNAL.after);
  }, over_(R.signal));

  /* ================ 5: the board ================ */
  let text = mem.board?.text ?? '', writing = false;
  const desk = {};   /* the picture of somebody who writes: all of the fifth line */
  const plate = document.createElement('p'); plate.className = 'piece asks'; plate.style.margin = 0;
  const write = t => { if (busy || mem.sent) return; text = t; bad.board = null; R.five.blame(null); keepText(mem, 'board', text); keep(); game.sound(t.length ? 'tile' : 'unmark'); lay5(); };
  function lay5(now) { plate.innerHTML = `<small style="font-size:.7em">Λέξεις χωρίς ab:</small> <span style="font:700 1.05em/1.2 ${SANS}">${text ? maths(text) : '…'}</span>`; erase.disabled = wipe.disabled = !text; const t = tree(text); if (t || !text) R.five.set(t, { now }); if (t && !R.five.fits) plate.innerHTML = `<span>${maths(text)}<br><small>Δεν χωράει να στρωθεί σε ράγες. Η δοκιμή γίνεται κανονικά.</small></span>`; }
  const tiles = ['a', 'b', '∪', '*', '(', ')', 'ε'].map((t, i) => button(t === '*' ? '∗' : t, () => write(text + t), { key: `Digit${i + 1}` }));
  const erase = button('Σβήσε ένα', () => write([...text].slice(0, -1).join('')), { key: 'KeyX' }), wipe = button('Σβήσε όλα', () => write(''), { key: 'KeyC' });
  function wish() { tell('lena', L.BOARD.wish); tell('granny', L.BOARD.letters).then(() => { did('wish'); does('sign', 'board', L.BOARD.sign); R.five.label?.(L.BOARD.sign[2]); }); }
  const pullBoard = () => act('Κοίτα τι τρένο βγαίνει από την έκφρασή σου', async s => {
    does('lever', 'board'); game.sound('lever', P.boardLever);
    const no = checkBoard(text), r = R.five;
    if (no?.error) { bad.board = no; game.sound('stuck'); return; }
    r.set(tree(text), { now: true }); if (r.fits) r.cart(true);
    const go5 = async w => { const t = trial(w, written(tree(text))); if (r.fits) await r.run(w, { fast: () => s.skipped, each: t.each }); t.look(gives(tree(text), w)); }; did('tries', (mem.tries ?? 0) + 1);
    if (no) {
      await go5(no.word); await s.wait(.7);
      bad.board = no; game.lost(['regex-write'], { spot: 'board' }); keep();
      await tell('lena', no.said);
      if (game.stuck('board') && !mem.hinted) { did('hinted'); tell('granny', L.BOARD.hint); }
      return;
    }
    for (const w of ['bbaa', '']) { await go5(w); await s.wait(.6); }
    did('sent'); shared.lit = { ...shared.lit, station: true }; keep(); game.audio.layer('board', 1, 4); game.sound('whistle', P.boardLever);
    game.won(['regex-write'], { spot: 'board', hard: mem.tries === 1 ? 2 : 1 });
    await tell('lena', L.BOARD.works); tell('granny', boardText(mem) === 'b*a*' ? L.BOARD.after : L.BOARD.other(boardText(mem)));
  }, desk_);

  /* ================ The sheets ================ */
  let paper = null;
  function sit(id, sheet, reader = 'Η γιαγιά') {
    if (paper || busy) return Promise.resolve(false);
    hidePanel();
    return game.scene('sheet', async s => {
      paper = createAnswer(game, sheet, { reader, keep: kept => { mem.drafts = { ...mem.drafts, [id]: { ...mem.drafts?.[id], kept } }; keep(); } });   /* whoever leaves by the menu finds it as it was */
      try {
        const got = await paper.write(s, mem.drafts?.[id]?.kept);
        for (const w of got.wrong ?? []) if (w.skill) game.lost([w.skill], { spot: `sheet-${id}` });
        mem.drafts = { ...mem.drafts, [id]: { ...got, n: (mem.drafts?.[id]?.n ?? 0) + 1 } }; keep();
        return got.done;
      } finally { paper.remove(); paper = null; shown = null; }
    }, { free: true });
  }
  /** Whoever goes back to class walks off towards the bridge, and is gone once he is behind the first building. */
  const HOME = { lena: [[21, -8], [21.5, 3], [25, 12.4], [31, 17], [37, 17.6]], marina: [[-47.6, 22], [-47.2, 14], [-44, 16.4]], tasos: [[-66, -24.6], [-57, -9.6], [-46, -1.6], [-41, 9], [-44, 16.4]] };
  async function off(one, way) { for (const [x, z] of way) if (!await one.walk(x, z)) break; one.remove(); }
  /** The sheet of one of the three. Before it: what is said. After it: who goes back to class. */
  async function exam(id, sheet, { give, after, award, seat, skills }) {
    if (exam.on) return;
    exam.on = true;
    try {
      if (!mem.drafts?.[id]) await tell(id, give);
      if (!await sit(id, sheet)) return;
      mem.sheets = { ...sheets(), [id]: true }; keep(); game.award(award); game.rescue(seat); game.won(skills, { spot: `sheet-${id}`, hard: 2 });
      await tell(id, after);
      const one = WHO[id]; WHO[id] = null;
      if (one) off(one, HOME[id]);
    } finally { exam.on = false; }
    return true;
  }

  /* ================ Walking a word on a floor ================ */
  let lost = null, cutView = null;
  function walkOn(id) {
    return { ready() { over = false; lost = null; if (id === 'silo') sackAt(FLOORS.silo.start); showWord(id); }, press() { F[id].hint(null); }, step(e) { showWord(id); if (id === 'silo') sackAt(e.to, e.letter); }, end: e => finished(id, e),
      wrong(e) { if (e.kind === 'letter' && !talking) tell('granny', `Αυτό το βέλος γράφει ${e.got}. Η λέξη τώρα θέλει ${e.want}.`); if (e.kind === 'disc') F[id].hint({ arrow: [e.arrow.from, e.arrow.letter] }); } };
  }
  /** Which word is due where he stands: the goal, the floor and the panel all ask here. null: none */
  function task(id) {
    if (id === 'mountain') return mem.marina && !mem.passed ? 'bba' : null;
    if (id === 'back') return mem.marina > 1 && !mem.rewalk && !mem.switch && ready() ? 'abb' : null;
    if (id !== 'silo' || !mem.tasos || mem.tasos > 1 || (mem.pumped ?? 0) > 2) return null;
    const n = mem.sacks ?? 0;
    return n < 2 ? ['aabb', 'aaabb'][n] : n === 3 ? '*' : n > 3 ? PUMP.words[mem.pumped ?? 0] : null;
  }
  const asked = {};
  function walks(id) {   /* the floor asks for the word that is due, once */
    const w = task(id), f = F[id];
    if (asked[id] === w || busy || talking && w) return;
    asked[id] = w; over = false; lost = null; view = cutView = null; hidePanel();
    if (id === 'silo') chalk.clear();
    if (!w) return void f.rest();
    f.light(null); f.walk(w === '*' ? null : w);
  }
  function showWord(id) {
    const w = task(id), r = F[id].reading;
    if (!w || !r) return;
    if (id === 'silo' && (mem.sacks ?? 0) > 3) { return show(() => cutView = pieces(w, r.i ?? 0), `cut ${w} ${r.i}`); }
    if (!view) view = word(w === '*' ? '' : w, { at: 0, name: 'Λέξη' });
    view.set(r.word ?? '', w === '*' ? null : r.i ?? 0); view.style.display = r.word ? '' : 'none'; show(() => row(view), `walk ${id} ${w}`);
  }
  /** The word with its three parts named: x before the round, y the round, z the rest. */
  function pieces(w, i = 99, cut = null, stops = 0) {   /* stops: over the first letters, how many times it has stood somewhere by then: 1 before the first */
    const { x, y, z } = cut ?? { x: 'aa', y: 'a'.repeat(Math.max(0, w.length - 4)), z: 'bb' }, el = document.createElement('div');
    el.className = 'piece'; el.style.cssText = 'display:flex;gap:.7em;align-items:flex-end';
    let k = 0;
    el.innerHTML = [['x', x, '#8fc7e8'], ['y', y, '#ffd34d'], ['z', z, '#a8dc8c']].map(([n, t, c]) => `<span style="text-align:center"><b style="letter-spacing:.12em;color:${c};font-size:1.25em">${[...t].map(l => { const no = ++k <= stops ? `<sup style="font-size:.5em;color:#fff2cf;letter-spacing:0;margin-right:.1em">${k}</sup>` : ''; return `${no}<i style="font-style:normal;opacity:${k <= i ? 1 : .45}">${l}</i>`; }).join('') || 'ε'}</b><br><small>${n}</small></span>`).join('');
    el.setAttribute('aria-label', `x ${ε(x)}, y ${ε(y)}, z ${ε(z)}`);
    return el;
  }
  function sackAt(state, letter) {
    if (letter) does('sack', letter === 'a' ? 'in' : 'out');
    if (task('silo') !== '*') return;
    if (!letter) chalk.clear();
    chalk.stand(state);
    if (chalk.count === 7 || (F.silo.reading?.word?.length ?? 0) === 6) setTimeout(() => F.silo.end?.(), 60);
  }
  function finished(id, { word: w, yes }) {
    if (over || busy) return;
    const due = task(id);
    if (!due || due !== '*' && w !== due) return;
    over = true; view?.look?.(yes ? 'good' : 'bad');
    const next = () => { asked[id] = undefined; hidePanel(); };
    if (id === 'mountain') return void tell('marina', L.MARINA.passed).then(() => { did('passed'); next(); });
    if (id === 'back') {
      if (!yes) return void tell('marina', checkBack(F.back.machine)?.said ?? L.BACK.dies[2]).then(next);
      F.back.shine?.(F.back.way);
      return void tell(null, L.BACK.walked).then(() => tell('granny', L.BACK.name)).then(() => { did('rewalk'); next(); });
    }
    const n = mem.sacks ?? 0;
    if (n < 2) return void tell('tasos', L.TASOS.sacks[n]).then(() => { did('sacks', n + 1); next(); });
    if (n === 3) return void tell('granny', L.TASOS.six).then(() => { did('sacks', 4); game.won(['pigeonhole'], { spot: 'silo-floor' }); next(); });
    const k = mem.pumped ?? 0;
    tell('granny', L.PUMPING[k]).then(() => { did('pumped', k + 1); if (k === 2) game.won(['loop-gives-xyz'], { spot: 'silo-floor' }); next(); });
  }

  /* ================ 8 and 9: the switch ================ */
  const turns = () => F.back.turned ?? [], ready = () => turns().length === 2 && F.back.start === 'q2' && F.back.finals.includes('q0');
  function changed() { bad.back = null; F.back.blame(null); asked.back = undefined; store('back'); }
  function turned() {
    changed(); game.sound('lift');
    if (!turned.said) { turned.said = true; tell('granny', L.BACK.loop); }
    if (turns().length === 2) { F.back.away(['trap']); if (!mem.sunk) tell('granny', L.BACK.trap).then(() => tell('granny', L.BACK.two)).then(() => did('sunk')); }
  }
  const pullSwitch = () => act('Κοίτα τα φανάρια στα δάπεδα', async s => {
    does('lever', 'switch'); game.sound('lever', P.switchLever);
    const fast = () => s.skipped;
    if (!mem.complement) {
      const no = checkSilo2(F.silo2.finals), both = async w => { const t = trial(w); does('junction', w.startsWith('bb') ? 'mountain' : 'silo'); await Promise.all([F.mountain.run(w, { fast, each: t.each }), F.silo2.run(w, { fast })]); await s.wait(.8); };
      if (!F.silo2.finals.length) return tell('marina', L.MARINA.empty);
      if (no) {
        await both(no.word); bad.silo2 = no; F.silo2.blame(no.extra ? { final: no.state } : { state: no.state });
        game.lost(['dfa-complement'], { spot: 'switch-2' }); keep();
        return tell('marina', no.said);
      }
      for (const w of TRAINS) await both(w);
      did('complement'); mem.passed = true; keep(); paint('silo2'); F.silo2.may(null); game.won(['dfa-complement', 'language-complement'], { spot: 'switch-2' });
      return tell('granny', L.MARINA.after);
    }
    const no = checkBack(F.back.machine), run = async w => { const t = trial(w), out = await F.back.run(w, { fast, each: t.each }); t.look(out.yes); return out; };
    if (no) {
      if (F.back.start) await run(no.word); await s.wait(.6);
      bad.back = no; F.back.blame(no.piece.arrow ? { arrow: no.piece.arrow } : no.piece.final ? (no.piece.extra ? { final: no.piece.final } : { state: no.piece.final }) : { start: F.back.start });
      game.lost(['rewire-arrows'], { spot: 'switch' }); keep();
      return tell('marina', no.said);
    }
    await run('bba'); await tell('granny', L.BACK.dies);
    const won = await run('abb'); if (won.way) F.back.shine(won.way); await s.wait(.8);
    does('junction', 'mountain'); game.sound('junction', P.switchLever); game.audio.layer('switch', 1, 4);
    did('switch'); mem.rewalk = true; keep(); F.back.may({ turn: false, centre: null });
    game.won(['rewire-arrows', 'nfa-accepts'], { spot: 'switch' });
    return tell('granny', L.BACK.after);
  });
  const sign = m => [m.sign.asks, m.sign.letters, ...m.sign.language && (m.id !== 'silo2' || mem.complement) ? [m.sign.language] : []].join('\n');
  /* The question and the letters, painted large on the floor below the drawing, where one reads it from: the board on a post is too small for that.
     It is there while the floor is framed, when all of it is in the picture and upright. Whoever walks past sees the drawing alone. */
  const signs = {};
  /* On the post of every lantern of the road hangs a plate: what one practises there. It is written on both of its sides, and read whole from the road. */
  ROADSIDE.forEach((text, i) => { if (text) for (const p of room.plates?.[i] ?? []) game.writing({ ...p, text }); });
  function paint(id) {
    const { x0, x1, z1 } = room.floors[id], lines = sign(FLOORS[id]).split('\n').flatMap(l => l.length > 44 ? l.split(/(?<=,) /) : [l]), h = lines.length * .74 + .1;
    signs[id] ??= game.writing({ at: { x: (x0 + x1) / 2, y: 1.06, z: z1 - .35 - h / 2 }, face: 'up', look: Math.PI, w: x1 - x0 - .8, h, fine: 34, tint: '#2a1a0c', fog: true, draw() {} });
    signs[id].draw(pen => lines.forEach((l, i) => pen.text(l, (x1 - x0 - .8) / 2, .42 + i * .74, { size: i ? .6 : .7, ink: '#fff', wide: x1 - x0 - 1 })));
  }
  function dressSwitch() {
    for (const id of Object.keys(FLOORS)) paint(id);
    F.silo2.load(mem.complement ? JSON.stringify({ moves: [], start: 'q0', finals: FLOORS.silo2.finals }) : mem.silo2?.text ?? '');
    if (mem.complement && F.silo2.finals.length !== 3) F.silo2.load(mem.silo2?.text ?? '');
    F.back.load(mem.back?.text ?? ''); if (turns().length === 2) F.back.away(['trap'], { now: true });
    does('junction', mem.switch ? 'mountain' : 'silo'); does('train', sheets().marina ? 'stop' : 'stuck', 1);
  }

  /* ================ 11 to 13: the silo ================ */
  const holes = () => act('Κοίτα τα πέντε περιστέρια', async s => {
    does('flock'); game.sound('wings', P.dovecote);
    await film(s, [{ from: { x: P.dovecote.x + 1, y: 3.6, z: P.dovecote.z + 7 }, at: { x: P.dovecote.x, y: 3.6, z: P.dovecote.z }, across: 4, secs: .9, hold: 5 }]);
    s.look(null);
    return tell('granny', L.TASOS.holes).then(() => did('sacks', Math.max(3, mem.sacks ?? 0)));
  });
  let crating = null;   /* null, 'word', 'i' */
  const CHOICE = [...RIBBONS.map((w, i) => button(['aabb', 'a^8b^8', '(ab)^8'][i], () => ribbon(i), { key: `Digit${i + 1}` }))], ROUNDS = [0, 1, 2].map(i => button(`i = ${i}`, () => rounds(i), { key: `Digit${i + 1}` })), leaveCrate = button('Άφησέ το', () => { crating = null; hidePanel(); }, { key: 'KeyQ' });
  const small = t => { const p = document.createElement('p'); p.className = 'piece asks'; p.style.margin = 0; p.innerHTML = `<span>${maths(t)}</span>`; return p; };
  async function openCrate() {
    if (busy || crating || mem.crate) return;
    if (mem.pumped > 2 && !mem.heard4) { did('heard4'); await tell('granny', L.LEMMA); }
    if (!mem.tasos || mem.tasos < 2) { await tell('tasos', L.CRATE.ask); did('tasos', 2); }
    crating = 'word'; does('crate', ''); show(() => row(small('Ποια λέξη δοκιμάζουμε; a^8: οχτώ a στη σειρά'), ...CHOICE, leaveCrate), 'crate word');
  }
  function ribbon(i) {
    if (busy || talking || crating !== 'word') return;
    does('crate', RIBBONS[i]); game.sound('print', P.crate);
    if (i !== 1) { did('misses', (mem.misses ?? 0) + 1); game.lost(['pumping-choose-word'], { spot: 'crate' }); keep(); return void tell('granny', L.CRATE.words[i]); }
    tell('granny', L.CRATE.words[1]).then(() => { crating = 'i'; const cut = cutOf(RIBBONS[1]); show(() => row(pieces(RIBBONS[1], 99, cut, 9), small('i: πόσες φορές γίνεται ο γύρος y'), ...ROUNDS, leaveCrate), 'crate i'); });
  }
  function rounds(i) {
    if (busy || talking || crating !== 'i') return;
    const cut = cutOf(RIBBONS[1]), w = pumped(RIBBONS[1], i), n = w.lastIndexOf('a') + 1;
    act(`Μπαίνουν ${n} σακιά, βγαίνουν 8`, async s => {
      does('crate', w); game.panel(row(pieces(w, 99, { ...cut, y: cut.y.repeat(i) }), small(`Μπήκαν ${n}, βγήκαν 8`))); shown = 'crate out';
      for (const l of w) { does('sack', l === 'a' ? 'in' : 'out'); game.sound(l, P.tasos); await s.wait(.16); }
      await s.wait(.5);
      if (i === 1) { did('misses', (mem.misses ?? 0) + 1); game.lost(['pumping-choose-i'], { spot: 'crate' }); keep(); await tell('granny', L.CRATE.once); busy = null; crating = 'word'; hidePanel(); return ribbonAgain(cut); }
      await tell('granny', L.CRATE.beaten(i));
      crating = null; hidePanel(); did('crate', i + 1); game.won(['pumping-game', 'pumping-choose-word', 'pumping-choose-i'], { spot: 'silo', hard: mem.misses ? 1 : 2 });
    });
  }
  function ribbonAgain(cut) { crating = 'i'; does('crate', RIBBONS[1]); show(() => row(pieces(RIBBONS[1], 99, cut, 9), small('i: πόσες φορές γίνεται ο γύρος y'), ...ROUNDS, leaveCrate), 'crate i'); }
  async function chalkboard() {
    if (mem.proof || !mem.crate || paper) return;
    if (!mem.drafts?.proof) await tell('granny', L.PROOF);
    if (await sit('proof', proof((mem.crate ?? 3) - 1))) { did('proof'); game.won(['pumping-write-proof'], { spot: 'blackboard' }); }
  }

  /* ================ 14: the train ================ */
  async function film(s, shots) {
    let free = false, ready = false;
    const go = () => { free = ready; }; setTimeout(() => { ready = true; }, 700);
    game.keys({ KeyE: go, Enter: go, Space: go }, { free: false }); game.panel(row(button('Συνέχισε', go, { key: 'KeyE' })));
    try {
      for (const { secs, hold = 0, each, ...at } of shots) {
        if (free) { each?.(1); continue; }
        s.look(at, { secs });
        for (let t = 0; t < secs + hold && !free && !s.skipped; t += .1) { await s.wait(.1); each?.(Math.min(1, t / (secs + hold))); }
        each?.(1);
      }
    } finally { game.keys(null); game.panel(null); shown = null; if (frameOn) { frameOn = null; game.frame(null); } }   /* whatever he stands on is framed anew, upright */
  }
  const mills = () => act('Ο Τάσος ξεκλείδωσε τους μύλους', async s => {
    shared.lit = { ...shared.lit, mills: true }; keep(); does('mills', true); game.sound('mills'); game.audio.layer('mills', 1, 4);
    await film(s, [{ from: { x: -29, y: 6, z: -4 }, at: { x: -12, y: 7.4, z: -22 }, across: 15, secs: 1, hold: 3.4 }]);
    s.look(null);
  });
  const starts = () => act('Το τρένο ξεκινάει', async s => {
    game.sound('train', P.train);
    await film(s, [{ from: { x: -67, y: 6, z: 11.5 }, at: { x: -40, y: 2.4, z: 3.4 }, across: 14, secs: .9, hold: 2.6, each: k => does('train', 'stop', k * .55) },
      { from: { x: -66, y: 7, z: 19 }, at: { x: -80, y: 2.2, z: 4 }, across: 18, secs: .9, hold: 2.4, each: k => does('train', 'stop', .55 + k * .45) }]);
    s.look(null); does('train', 'stop', 1);
  });
  /* 25 seconds on the bench of the open coach, grandma beside him with her knitting. Half way it is the Mountain (land/ride.js), and the same train comes back from there. */
  const ride = createRide(game);
  let riding = false;
  const seat = () => granny.place(h.x, h.z - .74, -Math.PI / 2, h.y);
  function rides({ on: goes }) {
    riding = goes; posts.train = null;
    if (goes) { does('train', 'away'); granny.pose('knit'); granny.seat(.45); seat(); return; }
    does('train', 'stop', 1); granny.seat(null); granny.pose('idle'); post = null; move(true);
  }
  function board() {
    if (busy || paper || ride.on) return;
    shared.lit = { ...shared.lit, train: true }; did('gone'); game.audio.layer('train', 1, 3);
    ride('train', { vehicle: room.coaches(), start: 'train', say: sheets().tasos ? L.TRAIN.map((text, i) => ({ at: .1 + i * .17, who: granny, text })) : [] });
  }

  /* ================ The lanterns of the road ================ */
  const burns = i => !!mem.road?.[i];
  let asking = null;
  const lamp = i => act(burns(i) ? 'Διάλεξε την απάντηση' : 'Διάλεξε τη σωστή απάντηση, για να ανάψει το φανάρι', async s => {
    const { skill, level = 1, later, red } = LAMPS[i], at = P.lanterns[i], n = mem.asked?.[i] ?? 0;
    if (later && !later[1](mem)) await s.say(null, L.LAMP.later[later[0]]);
    let x; try { x = exercise({ region: 'plain', skill, level, seed: i * 97 + n * 13 + 1, not: lamp.last }); } catch (e) { console.error(e); return; }
    lamp.last = x.key; asking = x; mem.asked = { ...mem.asked, [i]: n + 1 }; keep();
    const what = x.show && exhibit(x.show);
    if (what) game.panel(what);
    const answers = x.answers ?? [x.best], k = await s.ask(null, x.ask, [...answers, ...answers.length < 4 ? ['Άλλη φορά'] : []]);
    game.panel(null); shown = null;
    if (k >= answers.length) return;
    const ok = x.check(k);
    if (ok) {
      const first = !burns(i); mem.road = { ...mem.road, [i]: true }; keep(); does('lantern', i, true); game.sound('switch', at);
      game.won([skill], { spot: `lantern-${i}`, hard: red ? 2 : x.hard, quiet: true }); await s.say(null, x.why(k)); if (first) await s.say(null, L.LAMP.done);
    } else { game.sound('stuck', at); game.lost([skill], { spot: `lantern-${i}` }); keep(); await s.say(null, x.why(k)); }
  });
  /** What is asked about, on a sheet of paper: a drawing, two of them, or the expression or the language as the exam prints it. */
  function exhibit(o) {
    const card = (inside, title) => {
      const el = document.createElement('div'); el.className = 'piece';
      el.style.cssText = `display:block;background:#f6ead2;color:#2a1420;border-color:#2a1420;text-align:center;font:600 1.3rem/1.35 ${SANS}`;
      if (title) el.innerHTML = `<div>${maths(title)}</div>`;
      el.append(inside); return el;
    };
    const machines = o.kind === 'machine' ? [o.machine] : o.kind === 'machines' ? o.machines : [];
    if (machines.length && machines.every(m => m?.states?.[0]?.x !== undefined)) try {
      return row(...machines.map((m, i) => {
        const d = createDrawing({ states: m.states.map(q => ({ ...q, note: o.means?.[q.id] })), alphabet: m.alphabet, may: m.moves.map(([p, , q]) => [p, q]), ...m.r && { r: m.r } });
        d.set({ start: m.start, finals: m.finals, moves: m.moves }); d.paper(1);
        d.el.style.cssText = `display:block;width:min(${machines.length > 1 ? 40 : 60}vw,${machines.length > 1 ? 18 : 24}rem);height:auto;max-height:36vh`;
        return card(d.el, machines.length > 1 ? `L_${i + 1}` : '');
      }), ...o.word ? [word(o.word, { name: 'Λέξη' })] : []);
    } catch (e) { console.warn(e); }
    if (!o.text) return null;
    const text = document.createElement('span'); text.innerHTML = o.text.split('\n').map(maths).join('<br>');
    return row(card(text));
  }

  /* What is said on the way, once, when he gets there: so that nothing long is said in one go. */
  const LATER = [
    ['heard1', () => area === 'station' && yard() === 4 && near(R.four.where({ start: true }), h, 8), 'granny', L.EXPRESSION], ['heard2', () => mem.complement && area === 'switch' && !mem.switch && F.back.inside(h.x, h.z, 6), 'granny', L.MARINA.complete],
    ['heard3', () => mem.marina > 1 && !mem.switch && F.back.inside(h.x, h.z), 'granny', L.BACK.first], ['heard4', () => mem.pumped > 2 && area === 'silo' && !F.silo.inside(h.x, h.z), 'granny', L.LEMMA],
    ['heard5', () => mem.crate && !mem.proof && area === 'silo' && !near(P.crate, h, 2.4), 'granny', L.CRATE.after]
  ];
  const later = () => { if (!talking && !busy && !paper && !crating) for (const [key, when, by, lines] of LATER) if (!mem[key] && when()) { mem[key] = true; keep(); return tell(by, lines); } };

  /* ================ Who stands where, and what is on the screen ================ */
  let area = null, shown = null, post = null, frameOn = null;
  /** make: what is on the panel, built only when it is not there yet (row() takes the pieces out of the row they are in). */
  function show(make, id) { if (shown === id) return; shown = id; game.panel(make()); }
  function hidePanel() { if (shown) { shown = null; game.panel(null); } }
  function place() {
    const { x, z } = h, m = id => area === id ? 2 : 0;
    if (z < -18 + m('silo') && x < -40 + m('silo')) return 'silo';
    if (x < -39 + m('switch') && z > -14) return x < -66 && z < 9 && sheets().marina ? 'road' : 'switch';
    if (x > 0 - m('station') && z < 26) return 'station';
    return x < 2 ? 'road' : null;
  }
  function stand() {
    if (area === 'silo' && !sheets().tasos) return crating || mem.tasos > 1 ? 'grannyCrate' : 'grannySilo';
    if (area === 'switch' && !sheets().marina) return mem.complement ? 'grannyBack' : 'grannySwitch';
    if (sheets().tasos) return 'grannyTrain';
    if (area === 'station' && !sheets().lena || !mem.met) return !mem.met ? 'grannyDoor' : yard() < STEPS.length ? 'grannyYard' : mem.signal ? 'grannyBoard' : 'grannySignal';
    if (sheets().marina) return 'grannySilo';
    return sheets().lena || area === 'road' ? 'grannySwitch' : 'grannyBoard';
  }
  function move(now = false) {
    const to = stand(), p = P[to];
    if (riding || !p || to === post || busy || paper || talking && !now) return;
    post = to; granny.pose('idle');
    if (now || !near(granny, h, 30) || !near(granny, p, 40)) return granny.place(p.x, p.z, p.yaw ?? 0, p.y);
    granny.walk(p.x, p.z, { run: !near(granny, p, 9), yaw: p.yaw }).then(ok => { if (!ok && post === to) granny.place(p.x, p.z, p.yaw ?? 0, p.y); });
  }
  const posts = {};
  function guests(now) {   /* the three go to where the next thing is */
    const to = { lena: yard() < STEPS.length ? P.lenaYard : mem.signal ? P.lenaBoard : P.lenaSignal, marina: mem.complement && !mem.switch ? P.marinaBack : P.marina, tasos: mem.sacks > 3 && !mem.crate ? P.tasosCrate : P.tasos };
    for (const [id, p] of Object.entries(to)) { const a = WHO[id]; if (!a || !p || posts[id] === p || talking && !now || busy) continue; posts[id] = p; if (now || !near(a, h, 40)) a.place(p.x, p.z, p.yaw ?? 0, p.y); else a.walk(p.x, p.z, { yaw: p.yaw }).then(ok => { if (!ok && posts[id] === p) a.place(p.x, p.z, p.yaw ?? 0, p.y); }); }
  }

  const BOOKS = ['expressions', 'guessing', 'closure', 'pumping'], bookAt = id => P[`book${id[0].toUpperCase()}${id.slice(1)}`];
  function talkGranny() {
    if (!mem.met) return void tell('granny', L.DOOR).then(() => did('met'));
    const b = BOOKS.find(b => hasBook(game, b) && !mem.shown?.[b]);
    if (b) return void tell('granny', L.IDLE.book[b]).then(() => { mem.shown = { ...mem.shown, [b]: true }; keep(); });
    if (area === 'station' && mem.wish && !mem.sent) return void tell('granny', L.BOARD.hint);
    if (area === 'switch' && mem.switch && !sheets().marina) return void tell('granny', L.MARINA_SHEET.how);
    const say = sheets().tasos ? 'end' : area === 'silo' ? (mem.tasos > 1 ? 'crate' : 'silo') : area === 'switch' && !sheets().marina ? (mem.complement ? 'back' : 'silo2') : sheets().lena ? 'road' : !mem.lena ? 'door' : yard() < STEPS.length ? 'yard' : mem.signal ? 'door' : 'signal';
    tell('granny', L.IDLE[say]);
  }
  function talkLena() {
    if (!mem.met) { mem.met = true; keep(); }
    if (mem.sent) return void exam('lena', july(boardText(mem)), { ...L.LENA_SHEET, award: 'july-1a', seat: 'loop', skills: ['exam-regular-answer'] });
    if (!mem.lena) return void tell('lena', L.LENA).then(() => { did('lena', 1); beginLine(); });
    if (yard() < STEPS.length) return void tell('lena', L.LENA[2]);
    if (mem.lena < 2) return void tell('lena', L.SIGNAL.ask).then(() => did('lena', 2));
    if (!mem.signal) return void tell('lena', L.SIGNAL.ask.slice(0, 2));
    if (!mem.wish) return wish();
    tell('lena', L.BOARD.wish);
  }
  function talkMarina() {
    if (mem.switch) return void exam('marina', SEP25_1B, { ...L.MARINA_SHEET, award: 'sept-1b', seat: 'union', skills: ['exam-regular-property', 'unknown-automaton'] }).then(ok => { if (ok) starts(); });
    if (!mem.marina) return void tell('marina', L.MARINA.hello).then(() => tell('marina', L.MARINA.floors)).then(() => did('marina', 1));
    if (!mem.complement) return void tell('marina', L.MARINA.hello.slice(1));
    if (mem.marina < 2) return void tell('marina', L.BACK.ask).then(() => did('marina', 2));
    tell('marina', L.BACK.ask.slice(0, 2));
  }
  function talkTasos() {
    if (mem.proof) return void exam('tasos', SEP19_1B, { ...L.TASOS_SHEET, award: 'sept-1b-no', seat: 'pump', skills: ['pumping-write-proof', 'exam-not-always-regular'] }).then(ok => { if (ok) mills(); });
    if (!mem.tasos) return void tell('tasos', L.TASOS.hello).then(() => tell('granny', L.TASOS.letters)).then(() => did('tasos', 1));
    if ((mem.pumped ?? 0) > 2 && !mem.crate) return void openCrate();
    tell('tasos', mem.crate ? L.CRATE.after[2][1] : L.IDLE.tasos);
  }
  const telescope = () => game.scene('telescope', async s => {
    for (const t of L.TELESCOPE) {
      const at = P[t.at]; if (!at) continue;
      const d = Math.hypot(at.x - P.telescope.x, at.z - P.telescope.z), k = Math.max(0, (d - 24) / d);
      game.sound('telescope', P.telescope);
      await s.look({ from: { x: P.telescope.x + (at.x - P.telescope.x) * k, y: 8, z: P.telescope.z + (at.z - P.telescope.z) * k }, at, across: 12 }, { secs: .7 });
      await s.say(null, t.lit && shared.lit?.[t.lit[0]] ? t.lit[1] : t.text);
    }
    await s.look(null);
  });

  /* ================ What can be used ================ */
  const free = () => !busy && !paper && !crating, thing = (id, p, verb, title, act, o = {}) => p && spots.push({ id, x: p.x, z: p.z, w: .5, d: .5, reach: 1.5, verb, title, when: free, do: act, ...o, ...o.when && { when: () => free() && o.when() } });
  spots.push(granny.spot({ id: 'granny', when: free, do: talkGranny }));
  for (const [id, f] of [['lena', talkLena], ['marina', talkMarina], ['tasos', talkTasos]]) if (WHO[id]) spots.push(WHO[id].spot({ id, when: () => free() && !!WHO[id] && !exam.on, do: f }));
  thing('telescope', P.telescope, 'Κοίτα', 'Κιάλι', telescope); thing('clock', P.clock, 'Κοίτα', 'Ρολόι', () => tell(null, L.LOOKS.clock));
  for (const [id, title] of [['scarecrow', 'Σκιάχτρο'], ['tank', 'Δεξαμενή νερού'], ['shed', 'Αποθήκη του σταθμού'], ['sackCart', 'Κάρο με σακιά']]) thing(id, P[id], 'Κοίτα', title, () => tell(null, L.LOOKS[id]), { reach: 2 });
  if (carter) spots.push(carter.spot({ id: 'carter', when: free, do: () => { const t = L.LOCALS.carter; tell('carter', shared.lit?.train ? t.train : mem.carter ? t.again : t.first).then(() => { if (!mem.carter) did('carter'); }); } }));
  for (const id of ['miller', 'mistress']) if (home[id]) spots.push(home[id].spot({ id, when: free, do: () => tell(id, L.LOCALS[id]) }));
  thing('mill', P.millDoor, 'Διάβασε', 'Χαρτί στον μύλο', () => tell(null, shared.lit?.mills ? L.LOOKS.millOpen : L.LOOKS.mill));
  thing('signal-lever', P.signalLever, 'Τράβα', 'Μοχλός της δοκιμής', pullSignal, { peck: true, when: () => !mem.signal && !R.signal.held });
  thing('board-lever', P.boardLever, 'Τράβα', 'Μοχλός της δοκιμής', () => mem.wish ? pullBoard() : tell(null, L.LOOKS.wire), { peck: true, when: () => !mem.sent });
  thing('switch-lever', P.switchLever, 'Τράβα', 'Μοχλός της δοκιμής', () => mem.marina ? pullSwitch() : tell(null, L.LOOKS.wire), { peck: true, when: () => !mem.switch });
  thing('dovecote', P.dovecote, 'Κοίτα', 'Περιστερώνας', holes, { reach: 2.6, when: () => (mem.sacks ?? 0) > 1 });
  thing('crate', P.crate, 'Δοκίμασε', 'Κλειστό κιβώτιο', openCrate, { reach: 1.8, when: () => !mem.crate });
  thing('blackboard', P.blackboard, 'Γράψε', 'Μαυροπίνακας', chalkboard, { reach: 1.8, when: () => !!mem.crate && !mem.proof });
  thing('train', P.train, 'Ανέβα', 'Τρένο', board, { reach: 2.6, when: () => !!sheets().marina });
  P.lanterns?.forEach((p, i) => thing(`lantern-${i}`, p, () => burns(i) ? 'Άλλη μία άσκηση' : 'Άναψε', LAMPS[i].red ? 'Κόκκινο φανάρι' : 'Φανάρι', () => lamp(i), { reach: 1.3 }));
  for (const id of BOOKS) { thing(`book-${id}`, bookAt(id), 'Πάρε', 'Εγχειρίδιο', () => { collectBook(game, id); does('book', id, false); }, { when: () => !hasBook(game, id) }); Object.defineProperty(spots.at(-1), 'x', { get: () => bookAt(id).x }); }   /* one of them goes with the train */

  /* ================ What to do now ================ */
  const mark = { x: 0, y: 0, z: 0 }, set = (p, up) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 1) + up; mark.z = p.z; return mark; };
  function point(at) {
    if (!at) return null;
    const [what, id, o] = at;
    if (what in LOOKS || what === 'granny') { const a = WHO[what]; return set(a, (a?.tall ?? 1.4) + .5); }
    if (what === 'floor') return o ? set(F[id].where(o), o.state ? .9 : .4) : set(F[id].where({ state: FLOORS[id].start }), 1.5);
    if (what === 'rails') return o?.fork ? null : set(R[id].where(o?.plate ? { path: [0] } : o) ?? null, 1);
    return set(P[what], P[what]?.mark ?? 1.6);
  }
  let want = null;
  const target = { at: () => point(want) }, now = {};
  function look() {
    const s = stepNow(), rr = reading && R[reading], r = rr?.reading, id = area === 'silo' ? 'silo' : mem.complement ? 'back' : 'mountain', f = F[id], fr = f.reading;
    Object.assign(now, { area, busy, riding, paper: paper?.goal ? (typeof paper.goal === 'string' ? { text: paper.goal, at: null } : paper.goal) : null, cart: !!rr?.pulling, held: area === 'station' && !!R.signal.held, laid: !R.signal.missing, writing, text, crating: !!crating, picked: crating === 'i',
      bad: area === 'station' ? (mem.wish ? bad.board : bad.signal) : area === 'switch' ? (mem.complement ? bad.back : bad.silo2) : null, marks: fr?.word?.length ?? 0,
      turned: turns().length, next: TURN.find(t => !turns().some(u => u[0] === t[0] && u[2] === t[2])), start: F.back.start, finals: mem.complement ? F.back.finals : F.silo2.finals });
    now.walk = area === 'station' ? s && { letter: r?.letter, word: r?.word, over, wrong: strayedAt } : fr && { ready: fr.ready, letter: fr.letter, over, pressed: fr.pressed, lost: fr.ready ? lost ?? fr.near ?? null : null, word: fr.word };
    if (now.walk && area === 'station' && r && !r.free) now.walk.word = r.word;
    if (now.walk?.lost && typeof now.walk.lost !== 'string') now.walk.lost = null;
    return now;
  }
  const bench = () => mem.wish && !mem.sent && !busy && !paper && near(P.desk, h, writing ? 3.4 : 2.6);

  /* ================ The place ================ */
  let restarted = null, glint = 0, flipped = false;
  const STOP = { x: -79, y: 1.2, z: 7.6, yaw: Math.PI }, STATIONS = { get station() { return sheets().lena || mem.signal ? P.grannyBoard : yard() < STEPS.length ? { x: 34, y: 1.2, z: 6.6, yaw: Math.PI } : { x: 21.4, y: 1, z: 10.4, yaw: Math.PI }; }, switch: P.grannySwitch, silo: P.grannySilo, get road() { return sheets().marina ? STOP : { x: -4, y: 1, z: 7.6, yaw: -Math.PI / 2 }; } }, at = (p, dx = 1.4) => p && ({ x: p.x + dx, y: p.y ?? 1, z: p.z + .6, yaw: p.yaw ?? Math.PI, look: p === STOP || p.x === -4 ? p.yaw : Math.PI });
  function enter(to) {
    if (to === area) return;
    if (area === 'silo') { crating = null; }
    area = to; hidePanel(); for (const id of Object.keys(asked)) asked[id] = undefined;
    if (to && STATIONS[to] && mem.met && mem.at?.text !== to) { keepText(mem, 'at', to); keep(); }
  }
  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'silence',
    sounds: new URL('./sounds.js', import.meta.url),
    leave: { to: 'k25' }, passages: [{ ...room.exit, to: 'k25/coast' }],
    spawn(from) { if (from === 'k25/mountain' && !restarted) return at(STOP, 0); const key = restarted ?? (from === 'k25/coast' ? null : mem.at?.text); restarted = null; return key && at(STATIONS[key]) || room.spawn; },
    start() {
      line.length = 0; talking = false; busy = crating = area = shown = post = frameOn = lost = view = null; over = writing = exam.on = false; for (const k in posts) delete posts[k]; for (const k in asked) delete asked[k];
      dressSignal(); dressSwitch(); lay5(true); beginLine(); chalk.clear();
      if (mem.wish) does('sign', 'board', L.BOARD.sign);
      does('sign', 'crate', L.CRATE.sign); does('mills', !!shared.lit?.mills); LAMPS.forEach((_, i) => does('lantern', i, burns(i)));
      for (const id of BOOKS) does('book', id, !hasBook(game, id));
      for (const [l, on] of [['signal', mem.signal], ['board', mem.sent], ['switch', mem.switch], ['mills', shared.lit?.mills], ['train', mem.gone]]) game.audio.layer(l, on ? 1 : 0, .05);
      enter(place()); guests(true); move(true);
    },
    stop() { for (const r of Object.values(R)) { r.drop?.(); r.rest(); } for (const f of Object.values(F)) f.rest(); game.panel(null); game.frame(null); },
    /** Only what is not finished where he is. */
    restart() {
      const a = mem.at?.text; restarted = a ?? null;
      if (a === 'station' && mem.wish && !mem.sent) { text = ''; keepText(mem, 'board', ''); }
      else if (a === 'station' && !mem.signal) { R.signal.clear(); keepText(mem, 'loop', ''); }
      else if (a === 'switch' && !mem.complement) { F.silo2.clear(); store('silo2'); }
      else if (a === 'switch' && !mem.switch) { F.back.clear(); F.back.away([], { now: true }); store('back'); }
      for (const k in bad) bad[k] = null; for (const k in R) R[k].blame(null); for (const k in F) F[k].blame(null);
      keep();
    },
    update(dt, time, body) {
      room.update(dt, time, body); if (riding) seat();
      for (const r of Object.values(R)) r.update(dt, time, body);
      for (const f of Object.values(F)) f.update(dt, time, body);
      chalk.update?.(dt, time); later();
      enter(place());
      if (!mem.met && !talking && near(granny, h, 4.5)) talkGranny();
      if (area === 'switch') {
        walks(mem.complement ? 'back' : 'mountain');
        F.silo2.may(mem.passed && !mem.complement && !busy ? { arrows: false, centre: 'final' } : null);
        const t = turns().length;
        F.back.may(mem.marina > 1 && !mem.switch && !busy ? { turn: t < 2 ? TURN : false, centre: t < 2 ? null : F.back.start !== 'q2' ? 'start' : 'final' } : { turn: false, centre: null });
        if (mem.passed && !mem.complement && !flipped && !talking && F.silo2.inside(body.x, body.z)) { flipped = true; tell('granny', L.MARINA.flip); }
      }
      if (area === 'silo') walks('silo');
      const w = bench();
      if (w && (!writing || shown !== 'board')) { writing = true; lay5(); show(() => row(plate, ...tiles, erase, wipe), 'board'); }
      if (!w && writing) { writing = false; if (shown === 'board') hidePanel(); }
      if (crating && !near(P.crate, h, 5)) { crating = null; hidePanel(); }
      move(); guests();
      /* Whoever and whatever is too far to be made out is not drawn: the plain is 170 m long, and from one end one sees the other. */
      for (const a of Object.values(WHO)) if (a?.model?.root) a.model.root.visible = near(a, h, a.model.root.visible ? 84 : 78);
      for (const [id, f] of Object.entries(F)) { const q = room.floors?.[id]; if (q && f.group) f.group.visible = near({ x: (q.x0 + q.x1) / 2, z: (q.z0 + q.z1) / 2 }, h, f.group.visible ? 84 : 78); }
      const on = busy || paper ? frameOn : area === 'station' ? (reading && R[reading].inside(body.x, body.z, frameOn === R[reading] ? 2.6 : 1.5) ? R[reading] : writing ? desk : !mem.signal && mem.lena > 1 && R.signal.inside(body.x, body.z, frameOn === R.signal ? 1.9 : .5) ? R.signal : null)
        : area === 'switch' && !mem.switch ? ['mountain', 'silo2', 'back'].map(id => F[id]).find(f => f.inside(body.x, body.z, frameOn === f ? 1.9 : .5)) ?? null : area === 'silo' && !mem.crate && F.silo.inside(body.x, body.z, frameOn === F.silo ? 1.9 : .5) && !crating ? F.silo : null;
      if (on !== frameOn) { frameOn = on; game.frame(on ? on === desk ? desk_ : area === 'station' ? on.frame : wide_(on) : null, .9); }
      for (const id in signs) { const seen = frameOn === F[id]; if (signs[id].seen !== seen) { signs[id].seen = seen; signs[id].show(seen); } }
      /* What the board of the signal says now, while he works on its rails: with a «?», and then with the star where he has put it. */
      if (on === R.signal && !busy && !paper) { const key = `signal ${R.signal.missing ? '?' : R.signal.words}`; if (shown !== key) { hidePanel(); show(() => row(written(R.signal.tree, R.signal.missing ? [] : null)), key); } } else if (shown?.startsWith?.('signal')) hidePanel();
      if ((glint -= dt) < 0) { glint = 4; for (const id of BOOKS) { const p = bookAt(id); if (p && !hasBook(game, id) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); } }
      const g = goal(mem, look()); want = g.at; game.goal(g.text, target);
    },
    on: { insist(e) { const said = L.LOOKS[e?.barrier]; if (said && !talking && !busy && !paper) tell(null, said); }, ride: rides },
    /* for tools/play/plain.mjs */
    probe: { films: { starts, mills, holes }, get exercise() { return asking && { skill: asking.skill, ask: asking.ask, answers: asking.answers, best: asking.best }; }, R, F, P, room, granny, WHO, now, mem, get area() { return area; }, get busy() { return busy; }, get talking() { return talking; }, get paper() { return paper; }, get crating() { return crating; }, write, get text() { return text; } }
  };
}
