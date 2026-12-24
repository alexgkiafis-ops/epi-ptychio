/* The coast (docs/places/coast.md): from the balcony over the bay to the first question of an exam. This file makes it happen. What there is to
   know about it is play.js (machines, goals, the check), what is said is lines.js, what one sees is room.js, and an automaton on the ground
   is land/floor.js. Read them in that order, then this.

   How it hangs together
     mem          what is remembered, listed in play.js. It only grows, and whatever is achieved is written at once, at the end of a talk
     update()     looks where the player is, and everything else follows from that and from mem: where grandma stands, which machine is at
                  hand, what the goal line says. So a reload, a way out in the middle and somebody who runs ahead need no case of their own
     tell()       one talk after the other, every line waits for E, and the player walks on meanwhile
   Turnstile (5, 6, 7), lighthouse (8), tolls (9), lanterns, sheet (10), in this order below. tools/play/coast.mjs plays it. */
import { hasBag, takeBag } from '../../../content/bag.js';
import { save } from '../../../game/save.js';
import { box } from '../../../engine/physics.js';
import { role } from '../../../people/cast.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { createExam } from '../../../ui/exam.js';
import { button, row, word } from '../../../ui/pieces.js';
import { createFloor } from '../land/floor.js';
import { JUNE_1A } from '../sheets/june.js';
import { ASTRAY, BAG, HANDS, HELD, HILL, IDLE, LANGUAGE, LANTERN, LETTERS, LIGHT as SAID, LOOKS, PIER, RIBBON, ROAD, SHEET, SQUARE, STATHIS, TELESCOPE, TOLL, WALK } from './lines.js';
import { LIGHT, TOLLS, TURNSTILE, WALKS, check, goal, keepText, railsSeen } from './play.js';
import { Sphere } from 'three';
import { LYING, slopeWalk } from './hill.js';
import { createRoom } from './room.js';
import { between, clear as wideOpen, eyes, seen as onLids, wake as openEyes } from '../class/eyes.js';

const step = (m, q, l) => m.moves.find(([p, k]) => p === q && k === l)[2];
const near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;
/* Pictures for the few seconds the camera is not his. across: what a phone held upright must show too. Without it, it stands back until it is
   behind a wall or out at sea. */
const SHOTS = {
  light: { from: { x: -46, y: 5, z: 15 }, at: { x: -68, y: 9, z: 0 }, across: 14 }, boats: { from: { x: -57, y: 3, z: 29 }, at: { x: -70, y: 4.5, z: 6 }, across: 15 },
  bridge: { from: { x: 2.2, y: 4.2, z: -37.5 }, at: { x: 6.2, y: 1.8, z: -52 }, across: 7 }
};
/* While he plays: what he does and what it does to the lantern, in one picture. The bar behind the two discs, the levers behind the three, the
   tolls while they are tried, and the sheet beside the floor it asks about. */
const VIEWS = {
  bar: { from: { x: 5, y: 11.6, z: 0 }, at: { x: -6.8, y: 1, z: 0 }, across: 14 }, pull: { from: { x: -42, y: 10, z: 0 }, at: { x: -61, y: 3, z: 0 }, across: 17 },
  trial: { from: { x: 1.4, y: 14.5, z: -22 }, at: { x: 1, y: 1, z: -37.6 }, across: 17 },
  /* The floor in what the sheet leaves free: on its right, or above it on a phone that is held upright. */
  paper: (w, h) => w <= h ? { from: { x: -.9, y: 16.5, z: -23.6 }, at: { x: -.9, y: 1, z: -27.75 }, across: 6 } : h < 480 ? { from: { x: -13.2, y: 22, z: -26.4 }, at: { x: -13.2, y: 1, z: -37.6 } } : { from: { x: -8, y: 17, z: -28 }, at: { x: -8, y: 1, z: -37 } }
};
const TOLL_WIRES = { locked: 'locked', open: 'unlocked', alarm: 'alarm' };

export function createPlace(game) {
  const { mem, shared } = game, h = game.hero, keep = () => game.keep();
  const room = createRoom(game), { scene, world, points: P } = room, spots = [];

  const BOOKS = [['words', P.bookWords], ['automaton', P.bookAutomaton]], payer = { x: P.tollBar.x, z: P.tollBar.z + 1 }, payed = { x: P.tollBar.x, z: P.tollBar.z - .35 };

  /* ---------- People ---------- */
  const granny = game.actor({ ...role('granny'), ...P.granny.square, give: .2 });
  const fani = mem.sheet ? null : game.actor({ ...role('fani'), ...P.fani, give: .1 });
  /* Nobody can sit inside something solid: the bench leaves him his place, and he is solid there himself. */
  const seat = world.solids.findIndex(b => b.x0 < P.bench.x && b.x1 > P.bench.x && b.z0 < P.bench.z && b.z1 > P.bench.z && b.y1 - P.bench.y > .3 && b.y1 - P.bench.y < .6);
  if (seat >= 0) { const { x0, x1, z0, z1, y0, y1 } = world.solids[seat]; world.solids.splice(seat, 1, box(x0, P.stathis.x - .34, z0, z1, y0, y1, { cam: false }), box(P.stathis.x + .34, x1, z0, z1, y0, y1, { cam: false })); world.grid = null; }
  const stathis = game.actor({ ...role('stathis'), ...P.stathis, give: 0 });
  let argyris = mem.lamp ? null : game.actor({ ...role('argyris'), ...P.argyrisDown, give: 0 });
  /* The four street lanterns with a machine each are gone: they lay all over the road, and nobody knew what they were for. */
  const LANTERNS = [];
  let sheetGiver = fani;
  const WHO = { granny, fani, stathis, get argyris() { return argyris; } };
  argyris?.look('hero');
  stathis.seat(P.stathis.seat ?? .45); stathis.pose('sit');

  /* ---------- Talk: one after the other ---------- */
  const line = [];
  let talking = false;
  /** lines: a text, a list, or [[who, text]…]. between: called with the index before each line. → a promise, kept when it has been read */
  function tell(who, lines, { between, first = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? [WHO[l[0]] ?? l[0], l[1]] : [who, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(done => { line[first ? 'unshift' : 'push']({ all, between, done }); talk(); });
  }
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) {
        const t = line.shift();
        for (const [i, [who, text]] of t.all.entries()) { t.between?.(i); await s.say(who, text); }
        t.done();
        await s.wait(.05);
      }
    }, { free: true }).then(() => { talking = false; talk(); });
  }

  const { sign } = room;   /* on the ground below the drawing. The board on the post of a floor stays empty */

  /* ---------- The machines ---------- */
  /* The music makes room while a word is heard: a is a low note and b a high one. */
  const alive = () => ['calm', ...walked() > 5 ? ['turnstile'] : [], ...mem.lamp ? ['lamp'] : [], ...mem.bridge ? ['bridge'] : []];
  let hushed = false;
  const hush = yes => { if (hushed === yes) return; hushed = yes; for (const l of alive()) game.audio.layer(l, yes ? .1 : 1, .6); };
  const hum = (id, yes, secs) => game.audio.bed(`wire-${id}`, yes ? 1 : 0, secs);
  const F = {}, blame = {}, floors = [];
  function lay(machine, o) {
    const f = createFloor(game, machine, { y: 1, ...o });
    scene.add(f.group); world.solids.push(...f.solids); world.grid = null; spots.push(...f.spots); floors.push(f);
    f.id = machine.id;
    return F[machine.id] = f;
  }

  /* ================ The turnstile ================ */
  let lamp = 'locked', made = '', turning = false, view = null, walkOn = false, wasBuilt = false;
  const T = lay(TURNSTILE, { post: room.floors.turnstile.post, on: {
    ready() { hush(true); hintWalk(); },
    press() { T.hint(null); },
    step(e) { if (WALKS[walked()].free) chip(e.word, e.word.length); else view?.at(e.i); if (e.left) hintWalk(); buttons(); },
    end: ended, wrong: astray
  } });
  const walked = () => mem.walked ?? 0, hands = () => mem.hands ?? 0;
  const swept = () => hands() > 3, reading = () => !!mem.ribbon && walked() < 6;
  const past = () => h.x < P.bar.x - .2 && h.x > -46;
  let gate = null;
  /** The little gate lets one out, and whoever has come back through it once finds it open. */
  const gates = () => { const open = hands() > 2 || past() && h.x > P.bar.x - 4; if (gate !== open) { gate = open; room.gate(open); } };

  function dress() {   /* the floor of the turnstile as it is now, for whoever comes in or comes back */
    const seen = mem.rails ?? {}, all = [['locked', 'a'], ['locked', 'b'], ['open', 'a'], ['open', 'b']];
    T.sand(swept() ? 0 : 1); room.sand(swept() ? 0 : 1, { now: true });
    T.show({ discs: swept(), names: swept(), rails: swept(), plates: mem.letters ? 'letter' : 'none', start: walked() > 1, finals: walked() > 2, post: !!mem.ribbon }, { now: true });
    if (!mem.letters) for (const [p, l] of all) if (seen[`${p} ${l}`]) T.plate(p, l, 'word');
    T.dim(swept() && !mem.letters ? all.filter(([p, l]) => !seen[`${p} ${l}`]) : false);
    T.lamp(swept() && !reading() ? lamp : null); T.may(null);
    sign('turnstile', mem.letters ? board(TURNSTILE, walked() > 5) : []);
    for (const w in mem.hung ?? {}) T.hang(w);
  }
  const board = (m, language) => [m.sign.asks, m.sign.letters, ...language ? [m.sign.language] : []];

  async function push() {
    if (turning) return;
    turning = true;
    try {
      const from = lamp;
      lamp = step(TURNSTILE, from, 'a');
      if (from === 'locked') { game.sound('bar-locked', P.bar); game.shake(.12); }
      else {
        game.sound('bar', P.bar); room.turnBar(); room.turnstile({ open: false }); game.sound('red', { ...P.bar, delay: .5 });
        /* Whoever pushes it unlocked goes through, always: that is what the machine says happens. The little gate beside it lets him back. */
        await h.fly({ x: h.x < P.bar.x ? P.bar.x + 1.3 : P.beyond.x, y: 1, z: P.beyond.z }, .55, { arc: .12 });
      }
      await happened('a', from);
    } finally { turning = false; }
  }
  async function coin() {
    if (turning) return;
    if (!hasBag()) return void tell(null, LOOKS.coin);
    turning = true;
    try {
      const from = lamp;
      lamp = 'open'; game.sound('coin', P.slot); room.coin(); room.turnstile({ open: true }); game.sound('green', { ...P.slot, delay: .35 });
      await happened('b', from);
    } finally { turning = false; }
  }
  /** Something was done at the turnstile: the lantern shows it, and grandma has a word for what is new. */
  async function happened(letter, from) {
    const close = near(granny, h, 14);
    if (!swept()) {
      if (letter === 'b') { if (hands() < 2) mem.hands = 2; if (close) tell(granny, HANDS.open); }
      else if (from === 'locked') { if (!hands()) { mem.hands = 1; if (close) tell(granny, hasBag() ? HANDS.shut : BAG); } }
      else if (hands() < 3) { mem.hands = 3; if (close) tell(granny, HANDS.passed); }
      return void keep();
    }
    if (reading()) return;
    const k = `${from} ${letter}`, fresh = !mem.rails?.[k];
    if (fresh && railsSeen(mem) < 4) { T.dim([['locked', 'a'], ['locked', 'b'], ['open', 'a'], ['open', 'b']].filter(([p, l]) => `${p} ${l}` !== k && !mem.rails?.[`${p} ${l}`])); T.shine(from, letter); }
    await T.roll(letter);
    if (fresh && railsSeen(mem) < 4) {
      T.plate(from, letter, 'word');
      mem.rails = { ...mem.rails, [k]: true }; keep();
      tell(granny, HANDS.rails[k]);
      if (railsSeen(mem) === 4) tell(granny, HANDS.all);
    } else if (mem.letters && !mem.ribbon && made.length < 3) {
      made += letter; view?.set(made, null); room.print(made); game.sound('print', P.slot);
      if (made.length === 3) tell(granny, RIBBON(made)).then(() => { mem.ribbon = true; keep(); game.note('word'); made = ''; room.print(''); T.lamp(null); hidePanel(); });
    }
  }
  function sweep() {   /* he is back from the other side: the sand goes, and the mind of the turnstile is there */
    if (sweep.on) return;
    sweep.on = true; game.sound('sweep', T.where({ state: 'locked' }));
    game.scene('sweep', async s => {
      T.show({ discs: true, names: true, rails: true, plates: 'none', start: false, finals: false, post: false }); T.dim(true); T.lamp(lamp);
      await s.wait(1.6, k => { T.sand(1 - k); room.sand(1 - k); });
      tell(granny, HANDS.mind).then(() => { mem.hands = 4; keep(); sweep.on = false; });
    }, { free: true });
  }
  function letters() {
    tell(granny, LETTERS, { between: i => {
      if (i === 1) { sign('turnstile', board(TURNSTILE)); for (const p of ['locked', 'open']) T.plate(p, 'a', 'letter'); }
      if (i === 2) for (const p of ['locked', 'open']) T.plate(p, 'b', 'letter');
    } }).then(() => { mem.letters = true; keep(); T.show({ plates: 'letter' }); });
  }

  /* ---------- Walking a word ---------- */
  const task = () => WALKS[walked()];
  function beginWalk() {
    walkOn = true; T.show({ post: true });
    const t = task(), i = walked();
    if (i === 2) { T.show({ start: true }); game.sound('mark', T.where({ state: 'locked' })); }
    const go = () => { if (!walkOn || walked() !== i) return; T.light(null); T.walk(t.word ?? null, { from: 'locked' }); view = word(t.word ?? '', { at: t.word ? 0 : null, name: 'Λέξη' }); if (!t.word) chip('', null); panelWalk(); T.hint({ state: 'locked' }); };
    const before = [...i === 0 ? [LANTERN] : [], ...WALK[i].before];
    if (before.length && beginWalk.said !== i) { beginWalk.said = i; go(); tell(granny, before); } else go();
  }
  const endWord = button('Τέλος λέξης', () => T.end(), { key: 'KeyT' }), wipe = button('Σβήσε τη λέξη', () => { T.light(null); T.walk(null, { from: 'locked' }); chip('', null); T.hint({ state: 'locked' }); buttons(); }, { key: 'KeyX' });
  /* Nothing read yet: no chip at all. What ε is comes later in the course. */
  const chip = (w, i) => { view?.set(w, i); if (view) view.style.display = w ? '' : 'none'; };
  function panelWalk() { show(task().free ? row(view, endWord, wipe) : row(view)); buttons(); }
  function buttons() { const n = T.reading?.word?.length ?? 0; endWord.disabled = wipe.disabled = !n; }
  /** What blinks: the rail of the letter, as long as this is new. Later the word on the screen has to do. */
  function hintWalk() { const r = T.reading; T.hint(r && !r.free && walked() < 2 && r.letter ? { arrow: [r.at, r.letter] } : null); }
  function leaveWalk() { walkOn = false; T.rest(); T.hint(null); hush(false); hidePanel(); }

  function ended({ word: w, yes }) {
    const i = walked(), t = task(), good = t.word || yes === t.yes && (!t.long || w.length === t.long);
    view?.look(yes ? 'good' : 'bad'); hush(false); buttons();
    if (yes) { mem.hung = { ...mem.hung, [w]: true }; keep(); T.hang(w); game.sound('tear', { ...P.bar, delay: .6 }); }
    /* Not the one that was asked for: it is said why, and wiped away, so that the next one can begin at once. */
    if (!good) return void tell(granny, t.long && !yes ? ASTRAY.long(w) : ASTRAY.other(w, yes)).then(() => { if (!walkOn || walked() !== i || !T.reading?.over) return; T.light(null); T.walk(null, { from: 'locked' }); view?.look(''); chip('', null); T.hint({ state: 'locked' }); buttons(); });
    const after = WALK[i].after(w), ring = WALK[i].ring ?? [];
    tell(granny, [...after, ...ring], { between: k => { if (ring.length && k === after.length) { T.show({ finals: true }); game.sound('mark', T.where({ state: 'open' })); } } }).then(() => {
      mem.walked = Math.max(walked(), i + 1); keep(); leaveWalk();
      if (walked() === 5) language();
    });
  }
  function language() {
    if (language.on) return;
    language.on = true;
    tell(granny, LANGUAGE, { between: i => { if (i === 1) sign('turnstile', board(TURNSTILE, true)); } }).then(() => {
      mem.walked = 6; shared.lit = { ...shared.lit, turnstile: true }; keep(); T.light(null); lamp = 'locked'; T.lamp(lamp); room.turnstile({ open: false });
      game.won(['dfa-run'], { spot: 'turnstile' }); game.note('dfa-run'); game.audio.layer('turnstile', 1, 4);
    });
  }
  function astray(e) {
    const { kind, want, at } = e, name = id => TURNSTILE.states.find(s => s.id === id).name;
    if (kind === 'letter') return void (talking || tell(granny, ASTRAY.letter(e.got, want)));
    if (kind === 'away') return void (talking || tell(granny, ASTRAY.away(name(at))));
    const loop = e.arrow.from === e.arrow.to;
    T.hint({ arrow: [e.arrow.from, e.arrow.letter] });
    if (loop) { game.lost(['dfa-run'], { spot: 'turnstile-walk', sign: 'Αλλάζει κατάσταση σε κάθε γράμμα' }); keep(); }
    if (!talking) tell(granny, loop ? ASTRAY.loop(e.arrow.letter, name(e.arrow.to)) : ASTRAY.disc(e.arrow.letter, name(e.arrow.to)));
  }

  /* ================ Laying arrows: the same on every floor that lacks some ================ */
  /** The panel of whoever builds: what the end in his beak means, in plain words, and the ways back. */
  const question = document.createElement('p'); question.className = 'piece asks';
  const back = button('Άφησέ το', () => active()?.drop(), { key: 'KeyQ' }), clear = button('Βγάλε όλα τα βέλη μου', () => { const f = active(); if (!f || testing) return; blame[f.id] = null; f.blame(null); f.clear(); store(f.id); hums(); panelBuild(); }, { key: 'KeyX' });
  /** The floor he can build on now: a lantern of the road if he stands at one, else that of the machine he is at. */
  const active = () => bench ?? (area && area !== 'turnstile' ? F[area] : null);
  const KEPT = { light: 'light', tolls: 'toll' }, store = id => { if (KEPT[id]) keepText(mem, KEPT[id], F[id].text()); keep(); };
  function ask(m, { from, letter }) { return `${m.states.find(s => s.id === from).name}, και ${(HELD[m.id] ?? HELD.lantern)[letter]}. Πού πάει;`; }
  function panelBuild() {
    const f = active(), m = f && ALL[f.id];
    if (!f || paper || m.post && road(m.id)) return hidePanel();
    if (f.held) { question.textContent = ask(m, f.held); return show(row(question, back), `held ${m.id} ${f.held.from} ${f.held.letter}`); }
    const mine = m.miss.length - f.missing.length, open = m.id === 'light' ? !mem.lamp : m.id === 'tolls' ? mem.wish && !mem.bridge && !testing : true;
    if (open && mine) show(row(clear), `clear ${m.id}`); else hidePanel();
  }
  const ALL = Object.fromEntries([TURNSTILE, LIGHT, TOLLS, ...LANTERNS].map(m => [m.id, m]));
  /** What a floor tells while it is being built on. */
  const building = (m, more = {}) => {
    const saved = () => store(m.id);
    const changed = () => { blame[m.id] = null; F[m.id].blame(null); F[m.id].light(null); saved(); panelBuild(); };
    return {
      take(e) { hums(); if (blame[m.id]?.arrow?.join() === [e.from, e.letter].join()) { blame[m.id] = null; } F[m.id].hint(null); panelBuild(); more.take?.(e); },
      lay(e) { changed(); more.lay?.(e); }, drop() { hums(); saved(); panelBuild(); },
      start(id) { changed(); more.start?.(id); }, final(id, yes) { changed(); more.final?.(id, yes); }
    };
  };
  /** A wire hums as long as it is in its socket. */
  function hums(secs = .05) {
    const off = f => !f.missing.length || !!f.held && f.missing.length < 2;
    room.wire('light', !off(L)); hum('lamp', !off(L), secs); room.wire('tolls', !off(B));
    for (const [p, l] of TOLLS.miss) hum(`${TOLL_WIRES[p]}-${l}`, B.missing.some(([q, k]) => q === p && k === l) && !(B.held?.from === p && B.held?.letter === l), secs);
    LANTERNS.forEach((m, i) => { room.wire(`lantern-${i}`, !off(F[m.id])); hum(`lantern-${i + 1}`, !off(F[m.id]), secs); });
  }
  const refuse = where => { game.sound('question', where); if (!talking) tell(null, LOOKS.wire); };

  /* ================ The lighthouse ================ */
  const L = lay(LIGHT, { post: room.floors.light.post, poles: room.floors.light.poles, on: building(LIGHT) });
  let pulling = false, linger = 0;   /* the picture stays a moment after the lever, so that one sees where the lantern has stopped */
  const GLOW = { off: 'off', low: 'low', high: 'high' };
  function dressLight() {
    L.load(mem.light?.text ?? ''); L.lamp(mem.lamp ? 'high' : 'low'); room.lamp(mem.lamp ? 'high' : 'low', { now: true });
    sign('light', board(LIGHT)); L.may({ arrows: !mem.lamp, centre: null }); blame.light = null; L.blame(null); L.hint(null);
    L.dim(mem.lamp || L.told ? false : LIGHT.moves.filter(([p]) => p !== 'low').map(([p, l]) => [p, l]));
  }
  async function pull(letter) {
    const where = letter === 'a' ? P.up : P.down;
    if (pulling || L.held) return;
    if (mem.lamp) return void tell(argyris ?? granny, SAID.after);
    pulling = true; game.sound(letter === 'a' ? 'up' : 'down', where); room.lever(letter === 'a' ? 'up' : 'down');
    try {
      const from = L.lit, laid = L.machine.moves.find(([p, l]) => p === from && l === letter);
      if (!laid) { await L.roll(letter); return refuse(where); }
      const to = await L.roll(letter);
      room.lamp(GLOW[to]); if (to === 'off' && from !== 'off') game.sound('dim', P.light); if (to === 'low' && from !== 'low') game.sound('low', P.light);
      if (letter === 'b') return;
      if (from === 'low' && to === 'high') return void shines();
      if (from === 'low') {
        blame.light = { arrow: ['low', 'a'] }; L.blame(blame.light);
        game.lost(['dfa-state-meaning'], { spot: 'lighthouse' }); keep();
        return void tell(argyris, to === 'off' ? SAID.off : SAID.same);
      }
      if (from === 'off') tell(argyris, SAID.dim);
    } finally { pulling = false; linger = 1.6; }
  }
  let shining = false;
  const shines = () => game.scene('shines', async s => {
    shining = true;
    hidePanel(); game.frame(null); view = null; frameOn = null; linger = 0;
    game.sound('lighthouse', P.light); game.sound('horn', { delay: 1.5 }); game.audio.layer('lamp', 1, 4); game.audio.bed('beam', 1, 3);
    room.lamp('high');
    await film(s, [{ ...SHOTS.light, secs: 1.2, hold: 2.2 }, { ...SHOTS.boats, secs: 1.6, hold: 2.4 }]);
    s.look(null);
    shining = false;
    /* All of it here, with nothing to wait for in between. */
    mem.lamp = true; shared.lit = { ...shared.lit, lighthouse: true }; keep();
    L.may(null); game.rescue('argyris'); game.won(['dfa-state-meaning'], { spot: 'lighthouse' });
    tell(argyris, SAID.shines); tell(granny, SAID.two); tell(argyris, SAID.comes);
  });
  /** Whoever steps on the floor for the first time hears what he sees, and what is dull lights up as it is named. */
  let calling = false;   /* while he speaks the picture stays with him, and only then goes up over the drawing */
  function callLight() { if (calling) return; calling = true; told = 'light'; tell(argyris, SAID.call).then(() => { calling = false; }); }
  function tellLight() {
    if (L.told || mem.lamp) return;
    L.told = true;
    tell(granny, [SAID.low, ...SAID.gone], { between: i => {
      if (i === 0) { L.shine('low', 'b'); L.hint({ arrow: ['low', 'b'] }); }
      if (i === 1) { L.dim(false); L.hint(L.missing.length ? { socket: ['low', 'a'] } : null); }
    } });
  }

  /** The camera shows something for a few seconds, and E gives it back. */
  async function film(s, shots) {
    let free = false, ready = false;   /* the E that closed the last line, or one too many, does not take the film away */
    const go = () => { free = ready; }, b = button('Συνέχισε', go, { key: 'KeyE' });
    setTimeout(() => { ready = true; }, 700);
    game.keys({ KeyE: go, Enter: go, Space: go }, { free: false }); game.panel(row(b));
    try {
      for (const { from, at, across, secs, hold = 0, each } of shots) {
        if (free) { each?.(1); continue; }
        s.look({ from, at, across }, { secs });
        const all = secs + hold;
        for (let t = 0; t < all && !free && !s.skipped; t += .1) { await s.wait(.1); each?.(Math.min(1, t / all)); }
        each?.(1);
      }
    } finally { game.keys(null); game.panel(null); shown = null; }
  }

  /* ================ The tolls ================ */
  const B = lay(TOLLS, { yours: { start: true, finals: true }, post: room.floors.tolls.post, poles: room.floors.tolls.poles, on: building(TOLLS, {
    lay() { if (help && !help.near && !help.lit) help = null;   /* he would rather go on here */ if (!mem.lift) { mem.lift = true; keep(); tell(granny, TOLL.lift); } },
    start(id) { if (id && !B.missing.length && !B.said) { B.said = true; tell(granny, TOLL.finals); } }
  }) });
  let testing = false, paper = null, help = null, wishing = false;
  function dressTolls() {
    B.load(mem.toll?.text ?? ''); if (mem.bridge) B.load(JSON.stringify({ moves: TOLLS.moves, start: TOLLS.start, finals: TOLLS.finals }));
    B.lamp(mem.bridge ? 'locked' : null); sign('tolls', mem.wish ? wishSign() : []); B.blame(null); blame.tolls = null;
    room.bridge(mem.bridge ? 1 : 0, { now: true }); room.tollBar(!!mem.bridge); if (mem.bridge) B.may(null);
  }
  const wishSign = () => mem.bridge ? [TOLLS.sign.language, TOLLS.sign.letters] : [TOLLS.sign.wish, TOLLS.sign.letters];
  function wish() {
    if (wishing || mem.wish) return;
    wishing = true;
    tell(fani, TOLL.wish).then(() => { mem.wish = true; keep(); wishing = false; sign('tolls', wishSign()); game.sound('mark', P.fani); });
  }
  async function lever() {
    if (testing || B.held || mem.bridge) return;
    game.sound('lever', P.lever); room.lever('test');
    if (!mem.wish) return void refuse(P.lever);
    if (B.missing.length) { if (B.missing.length === 6) refuse(P.lever); else tell(granny, TOLL.early); return; }
    if (!B.start) return void tell(granny, 'Από πού ξεκινάει ο καθένας; Λείπει το >.');
    testing = true; hush(true); B.may(null); hidePanel(); blame.tolls = null; B.blame(null);
    mem.tries = (mem.tries ?? 0) + 1; keep();
    const built = B.machine, bad = check(built);
    game.scene('trial', async s => {
      try { await trial(s, built, bad); } finally { testing = false; ring(false); hush(false); }
    }, { free: true }).then(() => { if (!bad) down(); });
  }
  let rings = false;
  function ring(yes) { if (rings === yes) return; rings = yes; room.tollBell(yes); if (yes) game.sound('alarm', P.fani); game.audio.bed('alarm', yes ? 1 : 0, .03); }
  /** Grandma is the visitor: she does with the real bar what the word says, and the lantern goes along the arrows of the player. */
  async function trial(s, built, bad) {
    const w = bad ? bad.word : 'baa', shows = id => { B.light(built.finals.includes(id) ? 'yes' : 'no'); ring(id === 'alarm'); room.tollBar(id === 'open'); };
    await tell(granny, TOLL.visitor);
    granny.look({ x: P.tollBar.x, z: P.tollBar.z });
    B.light(null); B.lamp(built.start); game.sound('disc', P.tollBar); ring(built.start === 'alarm'); room.tollBar(built.start === 'open');
    await s.walk(granny, payer.x, payer.z, { run: true });
    await s.wait(.5);
    if (!w) { shows(built.start); await s.wait(1.4); }
    let at = built.start;
    for (const l of w) {
      const free = at === 'open';
      if (l === 'b') { s.pose(granny, 'point'); game.sound('coin', P.tollSlot); await s.wait(.35); }
      else if (free) { game.sound('bar', P.tollBar); await s.walk(granny, payed.x, payed.z); await s.walk(granny, payer.x, payer.z); }
      else { game.sound('bar-locked', P.tollBar); room.tollBar(false); await s.wait(.4); }
      at = await B.roll(l) ?? at;
      shows(at); s.pose(granny, 'idle');
      await s.wait(.7);
    }
    await s.wait(.5);
    if (!bad) {
      await tell(granny, TOLL.caught);
      game.sound('alarm-off', P.fani); ring(false); s.pose(fani, 'point'); await s.wait(.6); s.pose(fani, 'idle');
      return;
    }
    await tell(granny, bad.said);
    ring(false); granny.look(null);
    blame.tolls = bad.piece; B.blame(bad.piece.start || bad.piece.arrow ? bad.piece : { final: bad.piece.final });
    game.lost([bad.lost.skill], { spot: 'tolls', sign: bad.lost.sign });
    const missing = game.stuck('tolls'); keep();
  }
  let lowering = false;
  const down = () => game.scene('bridge', async s => {
    lowering = true;
    game.frame(null); frameOn = null; hidePanel();
    game.sound('bridge', P.bridge); game.audio.layer('bridge', 1, 4);
    await film(s, [{ ...SHOTS.bridge, secs: .8, hold: 5.4, each: k => room.bridge(k) }]);
    room.bridge(1); s.look(null); lowering = false;
    /* A machine that is right at the first pull, from somebody who never read a word at the turnstile: he knew it. */
    const knew = mem.tries === 1 && walked() < 3;
    mem.bridge = true; shared.lit = { ...shared.lit, tolls: true }; keep();
    room.tollBar(true); B.light(null); B.lamp('locked'); help = null;
    game.won(['dfa-design'], { spot: 'tolls', hard: knew ? 2 : 1 }); game.note('dfa-design');
    tell(granny, TOLL.after, { between: i => { if (i === 1) sign('tolls', wishSign()); } });
  });

  /* ================ The four lanterns of the road ================ */
  const road = id => !!mem.road?.[LANTERNS.findIndex(m => m.id === id)];
  LANTERNS.forEach((m, i) => {
    const f = lay(m, { post: null, poles: room.floors.lanterns[i].poles, on: building(m) }), [from, l] = m.miss[0];
    f.dressed = () => { if (road(m.id)) f.load(JSON.stringify({ moves: m.moves.filter(([p, k]) => p === from && k === l) })); f.lamp(road(m.id) ? 'on' : from); f.may(road(m.id) ? null : { arrows: true, centre: null }); room.lantern(i, road(m.id), { now: true }); };
    spots.push({ id: `switch-${i}`, x: m.post.x, z: m.post.z, w: .4, d: .4, reach: 1.2, verb: 'Δοκίμασε', title: 'Φανάρι', peck: true, when: () => !f.held && !road(m.id) && !f.trying, async do() {
      game.sound('switch', m.post);
      if (walked() < 6 && !mem.wish) return void tell(null, LOOKS.lamp);
      if (f.missing.length) return refuse(m.post);
      f.trying = true; f.lamp(from);
      const to = await f.roll(l), right = m.moves.find(([p, k]) => p === from && k === l)[2];
      room.lantern(i, to === 'on');
      if (to === right && to !== 'on') await f.roll('a');   /* it is whole now: whoever wants light gets it */
      f.trying = false;
      if (to !== right) {
        blame[m.id] = { arrow: [from, l] }; f.blame(blame[m.id]); game.lost(['dfa-state-meaning'], { spot: `lantern-${i}` }); keep();
        return void tell(granny.x && near(granny, h, 9) ? granny : null, l === 'a' ? (from === 'on' ? ROAD.off : ROAD.dark) : (from === 'on' ? ROAD.on : ROAD.lit));
      }
      mem.road = { ...mem.road, [i]: true }; shared.lit = { ...shared.lit, [m.id]: true }; keep();
      f.lamp('on'); room.lantern(i, true); f.may(null); hidePanel();
      game.won(['dfa-state-meaning'], { spot: `lantern-${i}`, quiet: true });
      if (help?.machine === m) { help.lit = true; tell(granny, TOLL.back); } else tell(null, ROAD.done);
    } });
  });
  /** Two trials failed: grandma goes ahead to the first lantern that is still dark, where only one arrow is missing. */
  function begHelp() {
    const m = LANTERNS.find(m => !road(m.id));
    if (!m) return;
    mem.helped = true; keep();   /* once: after that the goal names the piece that is wrong, and nobody is sent away from it again */
    help = { machine: m, near: false, lit: false };
    tell(granny, TOLL.help);
  }

  /* ================ The sheet ================ */
  async function sheet() {
    if (paper || sheet.on) return;
    sheet.on = true;
    await tell(fani, SHEET.give);
    game.scene('sheet', async s => {
      hidePanel(); B.may(null); B.light(null); B.lamp(null);
      paper = createExam(game, JUNE_1A, { ...TOLLS }, { floor: B });
      try { await paper.write(s); } finally { paper.remove(); paper = null; sheet.on = false; game.frame(null); frameOn = null; }
      mem.sheet = true; keep(); game.award('june-1a'); game.rescue('arrow');
      B.lamp('locked');
      tell(null, SHEET.after).then(() => { sheetGiver = null; fani?.walk(P.fani.x + 6, P.fani.z + 4).then(() => fani.remove()); });
    }, { free: true });
  }

  /* ================ Who stands where ================ */
  let area = null, bench = null, post = null, frameOn = null, shown = null;
  function show(element, id = '') { if (shown === (id || element)) return; shown = id || element; game.panel(element); }
  function hidePanel() { if (shown) { shown = null; game.panel(null); } view = area === 'turnstile' ? view : null; }
  /** Beside which machine is he? A little further out than in, so that nobody stands on the line. */
  function place() {
    const { x, z } = h, r = id => area === id ? 1.5 : 0;
    if (x < 1 + r('turnstile') && x > -14 - r('turnstile') && Math.abs(z) < 10 + r('turnstile')) return 'turnstile';
    if (x < -46 + r('light')) return 'light';
    if (z < -29 + r('tolls') && x < 16) return 'tolls';
    return null;
  }
  /** Where grandma waits: where the next thing is, or where the player has run ahead to. */
  function stand() {
    if (mem.hill === 'new') return 'hill';
    if (help) return help.lit ? 'tolls' : 'help';
    if (area === 'tolls' && !mem.sheet) return 'tolls';
    if (area === 'light' && !mem.lamp) return 'light';
    if (!mem.met) return 'square';
    if (mem.sheet) return area === 'turnstile' && walked() < 6 ? 'turnstile' : 'square';
    if (mem.bridge || mem.lamp) return 'tolls';
    if (walked() >= 6) return 'light';
    return mem.pier ? 'turnstile' : 'pier';
  }
  function move(now = false) {
    const to = stand(), p = to === 'help' ? { ...P.granny.lantern, ...help.machine !== LANTERNS[0] && { x: help.machine.post.x, z: help.machine.post.z + 1.6 } } : to === 'tolls' ? P.granny.tolls : P.granny[to];
    if (to === post || testing || talking && !now) return;
    post = to;
    const far = now || !near(granny, h, 30) || Math.hypot(granny.x - p.x, granny.z - p.z) > 45;
    granny.seat(p.seat ?? null); granny.pose(p.seat ? 'knit' : 'idle'); room.basket(!!p.seat);
    if (to === 'square' && granny.x > 66 && !now) return void descend(p);
    if (far) { granny.place(p.x, p.z, p.yaw, p.y); return; }
    stroll(p).then(ok => { if (!ok && post === to) granny.place(p.x, p.z, p.yaw, p.y); });
  }
  /** Down the path and the steps, at her own pace. If he is far ahead of her she is there when he comes (update). */
  async function descend(p) {
    for (const c of slopeWalk) if (post !== 'square' || !await granny.walk(c.x, c.z)) break;
    if (post !== 'square' || near(granny, p, 6)) return;
    if (!await stroll(p) && post === 'square') granny.place(p.x, p.z, p.yaw, p.y);
  }
  /** The road to the bridge is too long for one look: she takes it from corner to corner. */
  const ROADSIDE = [{ x: 14.5, z: -12.5 }, { x: 8.8, z: -24 }, { x: 6.5, z: -34 }];
  async function stroll(p) {
    const south = granny.z > -29, on = ROADSIDE.filter(c => south ? c.z < granny.z && c.z > p.z : c.z > granny.z && c.z < p.z), run = Math.hypot(granny.x - p.x, granny.z - p.z) > 9;
    if (!south) on.reverse();
    if (south !== p.z > -29) for (const c of on) if (!await granny.walk(c.x, c.z, { run })) return false;
    return granny.walk(p.x, p.z, { run, yaw: p.yaw });
  }

  function talkGranny() {
    const read = ['words', 'automaton'].find(b => hasBook(game, b) && !mem.shown?.[b]);
    if (mem.hill === 'new') return void hillTalk();
    if (!mem.met && granny.x > 30) return void tell(granny, HILL.come);
    if (!mem.met) return void tell(granny, [...SQUARE, ...hasBag() ? [] : [BAG]]).then(() => { if (!hasBag()) takeBag(game); mem.met = true; keep(); move(); });
    if (!hasBag()) return void tell(granny, BAG).then(() => takeBag(game));
    if (area === 'turnstile' && swept() && railsSeen(mem) > 3 && !mem.letters) return letters();
    if (area === 'turnstile' && walked() === 5) return language();
    if (read) return void tell(granny, IDLE.book[read]).then(() => { mem.shown = { ...mem.shown, [read]: true }; keep(); });
    tell(granny, mem.sheet ? IDLE.end : area === 'tolls' ? IDLE.tolls : area === 'light' ? IDLE.light : reading() ? IDLE.walk : swept() ? IDLE.turnstile : IDLE.square);
  }
  const telescope = () => game.scene('telescope', async s => {
    for (const t of TELESCOPE) {
      const at = P[t.at], d = Math.hypot(at.x - P.telescope.x, at.z - P.telescope.z), k = Math.max(0, (d - (d > 130 ? 90 + d * .16 : 26)) / d);
      game.sound('telescope', P.telescope);
      await s.look({ from: { x: P.telescope.x + (at.x - P.telescope.x) * k, y: 7 + at.y * .4, z: P.telescope.z + (at.z - P.telescope.z) * k }, at, across: 4 }, { secs: .7 });
      await s.say(null, t[t.at === 'light' && mem.lamp ? 'lamp' : t.at === 'bridge' && mem.bridge ? 'bridge' : 'text']);
    }
    await s.look(null);
  });
  /* ================ The hill ================ */
  let lens = null, lying = false;
  const eye = scene.onBeforeRender;
  /* One sees the whole village at once from the hill, and half of it from anywhere. What is far has no black outlines then: they would be a third of
     the triangles, for lines thinner than a dot. A shape goes by its nearest side, a figure by its feet. */
  const FAR = 34, ball = new Sphere();
  let inks = [], count = 0;
  scene.onBeforeRender = function (r, s, camera, ...more) {
    lens = camera; eye?.call(this, r, s, camera, ...more);
    if (count++ % 30 === 0 || !inks.some(o => o.isSkinnedMesh)) { inks = []; scene.traverse(o => { if (o.isMesh && o.material.isShaderMaterial && o.material.fragmentShader.includes('away < ')) inks.push(o); }); }
    const c = camera.position, back = scene.getObjectByName('back');
    /* Whoever looks west from the hill has its east end behind him, and stands too near to it for the usual sum to notice. */
    if (back) back.visible = !(c.x < 89.5 && camera.matrixWorld.elements[8] > .8);
    for (const o of inks) {
      if (o.isSkinnedMesh) { const m = o.matrixWorld.elements; const d = Math.hypot(m[12] - c.x, m[14] - c.z); o.visible = d < FAR + 4; for (const b of o.parent.children) if (b !== o && b.isSkinnedMesh) b.visible = d < 76; continue; }
      if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
      ball.copy(o.geometry.boundingSphere).applyMatrix4(o.matrixWorld); o.visible = ball.distanceToPoint(c) < FAR;
    }
  };
  /** The strokes of the blackboard (SKETCH in class/board.js), where the real things are: the horizon of the sea, the Tower, its two lamps. */
  function country() {
    const e = LYING.from, on = p => onLids(p, { camera: lens }) ?? [.5, .5], tower = (z, up) => { const p = room.country.point('tower', up); return on({ ...p, z: p.z + z }); };
    const round = z => Array.from({ length: 19 }, (_, i) => tower(z + Math.cos(i / 18 * Math.PI * 2) * 5, 27 - Math.sin(i / 18 * Math.PI * 2) * 5));
    return [[50, 25, 0, -25, -50].map(a => on({ x: e.x - Math.cos(a * Math.PI / 180) * 1e5, y: 0, z: e.z + Math.sin(a * Math.PI / 180) * 1e5 })),
      [[9, 0], [6.5, 60], [4, 112], [0, 118], [-4, 112], [-6.5, 60], [-9, 0]].map(([z, up]) => tower(z, up)), round(0), round(-8.3)];
  }
  /** He opens his eyes in the grass. The chalk that is still on his eyelids lies over what it was drawn after, and fades. The first key, or a finger on the
      glass, gets him up, and then the camera is his. */
  const rise = () => game.scene('rise', async s => {
    let up = false;
    const soft = k => k * k * (3 - 2 * k), wants = e => { if (!e.repeat && !['Escape', 'KeyM'].includes(e.code)) up = true; }, marks = eyes.marks;
    lying = true; h.freeze('calm'); eyes.open = 0; eyes.draw();
    try {
      s.look(LYING, { secs: 0 });
      await s.wait(.3);
      for (let i = 0; i < 20 && !lens; i++) await s.wait(.05);
      if (marks.length && lens) { const to = country(); await s.wait(1.2, k => { eyes.marks = between(marks, to, soft(k)); eyes.draw(); }); await s.wait(.5); } else eyes.ink = 0;
      addEventListener('keydown', wants); addEventListener('pointerdown', wants);
      await s.wait(2.2, k => { eyes.open = k < .35 ? .34 * soft(k / .35) : k < .5 ? .34 - .2 * soft((k - .35) / .15) : .14 + .86 * soft((k - .5) / .5); eyes.dim = .5 * (1 - k); if (marks.length && lens) eyes.marks = country(); eyes.draw(); });
      for (let t = 0; t < 2 && !up; t += .05) { eyes.ink = Math.min(eyes.ink, 1 - soft(t / 2)); eyes.draw(); await s.wait(.05); }
      wideOpen(); if (!up) game.region?.();
      while (!up) await s.wait(.05);
      s.look(null, { secs: .55 }); game.sound('step-grass', h);
      await s.wait(.35);
    } finally { removeEventListener('keydown', wants); removeEventListener('pointerdown', wants); wideOpen(); lying = false; h.freeze(false); mem.seen = true; keep(); }
  }, { free: true });
  /** Whoever played here before there was a hill opens his eyes on it too, once. Then his goal leads him back to where he was. */
  const first = how => !!how?.asleep && !!mem.seen && !mem.hill;
  function hillTalk() {
    const told = !!save.course('campus').places.yard?.told;
    tell(granny, [...told ? HILL.told : HILL.new, ...HILL.why]).then(() => { if (mem.hill === 'new') { mem.hill = 'told'; keep(); move(); } });
  }

  /* ================ What can be used ================ */
  const on = ({ x, z }) => ({ x, z });   /* a point is where the hands go. The spot is on whatever floor is there */
  const say = (id, who, text, verb = 'Κοίτα', title, more = {}) => ({ id, ...on(P[id]), w: .5, d: .5, reach: 1.5, verb, title, when: () => !paper, do: () => tell(who, text), ...more });
  spots.push(
    granny.spot({ id: 'granny', when: () => !paper && !testing && !active()?.held, do: talkGranny }),
    stathis.spot({ id: 'stathis', reach: 2.4, do: () => tell(stathis, STATHIS[mem.stathis ? 1 : 0]).then(() => { mem.stathis = true; keep(); }) }),
    ...argyris ? [argyris.spot({ id: 'argyris', reach: 2.4, when: () => !!argyris && !paper, do: () => { if (mem.lamp) tell(argyris, SAID.after); else callLight(); } })] : [],
    ...fani ? [fani.spot({ id: 'fani', when: () => !!sheetGiver && !paper && !testing && !B.held && !mem.sheet, do: () => mem.bridge ? sheet() : mem.wish ? tell(fani, TOLL.again) : wish() })] : [],
    { id: 'telescope', ...on(P.telescope), w: .4, d: .4, reach: 1.4, verb: 'Κοίτα', title: 'Κιάλι', do: telescope },
    say('clock', null, LOOKS.clock, 'Κοίτα', 'Ρολόι'), say('lamp', null, LOOKS.lamp, 'Κοίτα', 'Φανάρι'),
    { id: 'bar', ...on(P.bar), w: .4, d: 1, reach: 1.1, peck: true, verb: 'Σπρώξε', title: 'Μπάρα', when: () => !turning && !paper, do: push },
    { id: 'slot', ...on(P.slot), w: .3, d: .3, reach: 1, peck: true, verb: 'Ρίξε κέρμα', title: 'Σχισμή', when: () => !turning && !paper, do: coin },
    { id: 'up', ...on(P.up), w: .3, d: .3, reach: 1.2, peck: true, verb: 'Τράβα', title: 'Δυνάμωσε', when: () => !L.held && !pulling, do: () => pull('a') },
    { id: 'down', ...on(P.down), w: .3, d: .3, reach: 1.2, peck: true, verb: 'Τράβα', title: 'Χαμήλωσε', when: () => !L.held && !pulling, do: () => pull('b') },
    { id: 'lever', ...on(P.lever), w: .3, d: .3, reach: 1.2, peck: true, verb: 'Τράβα', title: 'Μοχλός της δοκιμής', when: () => !B.held && !testing && !mem.bridge && !paper, do: lever },
    ...BOOKS.map(([id, p]) => ({ id: `book-${id}`, ...on(p), w: .4, d: .4, reach: 1.4, verb: 'Πάρε', title: 'Εγχειρίδιο', when: () => !hasBook(game, id), do: () => { collectBook(game, id); room.book(id, false); } }))
  );

  /* ================ What to do now ================ */
  const now = { bag: false, area: null, high: false, lamp, past: false, made: 0, paper: null, help: null, busy: false, over: false, floor: null }, state = {};
  function look(f) {
    if (!f) return null;
    return Object.assign(state, { reading: f.reading, held: f.held, missing: f.missing, near: f.near(), start: f.start, finals: f.finals, blame: blame[f.id] ?? null });
  }
  const HEAD = { granny: () => granny, fani: () => fani, argyris: () => argyris ?? granny };
  const mark = { x: 0, y: 0, z: 0 };
  /** The place in the world of what the goal names, a little above it. */
  function point(at) {
    if (!at) return null;
    const [what, id, o] = at, set = (p, up) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 1) + up; mark.z = p.z; return mark; };
    if (HEAD[what]) { const who = HEAD[what](); return set(who, (who?.tall ?? 1.4) + .5); }
    if (what === 'floor') return o ? set(F[id].where(o), o.state ? .9 : .35) : set(F[id].frame?.at ?? centre(ALL[id]), 1.6);
    if (what === 'switch') return set(ALL[id].post, 2.2);
    return set(P[what], P[what]?.mark ?? 1.2);
  }
  const centre = m => ({ x: m.states.reduce((n, s) => n + s.x, 0) / m.states.length, y: 1, z: m.states.reduce((n, s) => n + s.y, 0) / m.states.length });
  let want = null;
  const target = { at: () => point(want) };

  /* ================ The place ================ */
  let told = null, glint = 0, restarted = null;
  const W = -Math.PI / 2, STATIONS = { turnstile: { x: 1.5, y: 1, z: 0, yaw: W, look: W }, light: { x: -47, y: 1, z: 0, yaw: W, look: W }, tolls: { x: 6.5, y: 1, z: -29.5, yaw: Math.PI - .6, look: Math.PI - .6 } };
  function enter(to) {
    if (to === area) return;
    if (area === 'turnstile' && walkOn) leaveWalk();
    area = to; hidePanel(); if (frameOn) { frameOn = null; game.frame(null); }
    if (to) { if (mem.at?.text !== to) { keepText(mem, 'at', to); keep(); } panelBuild(); }
  }

  /** Whoever gets over an edge where nobody should, into the water or out of the country, stands again where he stood last on firm ground. */
  let firm = null, firmly = 0;
  function guard(dt) {
    if (paper || lying) return;
    if (h.y < -.55 || h.x > 99.5 || h.x < -79 || h.z > 53 || h.z < -67) { const p = firm ?? room.spawn; game.sound('land', p); h.place(p.x, p.z, p.yaw, p.y); return; }
    if ((firmly += dt) > .4) { firmly = 0; if (h.y > .8 && h.x < 97 && h.x > -74 && h.z < 48 && h.z > -62) firm = { x: h.x, y: h.y, z: h.z, yaw: h.yaw ?? 0 }; }
  }

  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'silence',
    sounds: new URL('./sounds.js', import.meta.url),
    leave: { to: 'k25' },
    spawn(from, how) {
      if (restarted) { const p = STATIONS[restarted]; restarted = null; return p; }
      return first(how) ? room.spawn : STATIONS[mem.at?.text] ?? room.spawn;
    },
    start(from, how) {
      const wakes = first(how);
      if (!mem.hill) mem.hill = mem.seen ? wakes ? 'told' : undefined : 'new';
      line.length = 0; talking = turning = pulling = testing = walkOn = shining = lowering = hushed = false; linger = 0; sweep.on = language.on = sheet.on = wishing = false; made = ''; lamp = 'locked'; help = null; area = post = frameOn = shown = null;
      room.turnstile({ open: false, now: true }); room.print('');
      dress(); dressLight(); dressTolls(); for (const m of LANTERNS) F[m.id].dressed(); hums(.01);
      for (const [layer, on] of [['turnstile', walked() > 5], ['lamp', mem.lamp], ['bridge', mem.bridge]]) game.audio.layer(layer, on ? 1 : 0, .05);
      game.audio.bed('beam', mem.lamp ? 1 : 0, .05);
      if (mem.lamp && argyris) { argyris.remove(); argyris = null; }
      if (mem.sheet) sheetGiver = null;
      enter(place()); move(true);
      if ((wakes || mem.hill === 'new' && !mem.seen) && h.x > 70) rise(); else if (eyes.open < 1) setTimeout(() => openEyes(1.6), 280);
    },
    stop() { if (walkOn) leaveWalk(); for (const f of floors) f.drop?.(); game.panel(null); game.frame(null); game.audio.layer('calm', null); ring(false); },
    /** Only the machine that is not finished yet, and he stands beside it. What lives stays alive. */
    restart() {
      const open = { light: !mem.lamp && mem.light && 'light', tolls: !mem.bridge && mem.toll && 'tolls' }, which = open[mem.at?.text] || open.tolls || open.light;
      if (which) { F[which].clear(); store(which); }
      restarted = which || (mem.at?.text ?? null);
    },
    update(dt, time, who) {
      room.update(dt, time, who); guard(dt);
      for (const f of floors) f.update(dt, time, who);
      enter(place()); gates();
      const at = LANTERNS.find(m => F[m.id].inside(who.x, who.z, .8)), lantern = at && !road(at.id) && (walked() > 5 || mem.wish) ? F[at.id] : null;
      if (lantern !== bench) { bench?.drop(); bench = lantern; panelBuild(); }
      const f = area === 'turnstile' ? T : active(), gap = near(granny, h, 8);
      if (mem.met && !mem.pier && gap && post === 'pier' && !talking && h.x < 0) tell(granny, PIER).then(() => { mem.pier = true; keep(); });
      if (area === 'turnstile') {
        if (hands() === 3 && !past() && gap && !talking) sweep();
        if (reading() && walked() < 5 && !walkOn && !talking) beginWalk();
        if (mem.letters && !mem.ribbon && made && shown !== 'ribbon' && !talking) { view = word(made, { name: 'Κορδέλα' }); show(row(view), 'ribbon'); }
      }
      /* He speaks when one stands before him, and only then is there anything to do. */
      if (area === 'light' && !mem.lamp && argyris && told !== 'light' && !talking && near(argyris, h, 5)) callLight();
      if (area === 'light' && told === 'light' && !calling && !talking && L.inside(who.x, who.z)) tellLight();
      if (area === 'tolls' && !paper) {
        if (!mem.wish && !talking && near(fani ?? P.fani, h, 9)) wish();
        if (mem.wish && !mem.told && B.inside(who.x, who.z) && !talking) tell(granny, TOLL.floor).then(() => { mem.told = true; keep(); });
        const n = B.near();
        if (!mem.bridge && !testing) B.may({ arrows: !!mem.wish, centre: B.missing.length ? null : !B.start || blame.tolls?.start ? 'start' : 'final' });
        const h1 = n && !B.held && !blame.tolls ? n.join() : null;
        if (h1 !== B.hinted) { B.hinted = h1; B.hint(h1 ? { socket: n } : null); }
      }
      if (help) {
        help.near = near(help.machine.post, h, 5);
        if (help.lit && area === 'tolls') help = null;
      }
      move();
      /* He goes down without a word to her. */
      if (mem.hill === 'new' && !lying && !talking && h.x < 73.5) { mem.hill = 'told'; keep(); tell(granny, HILL.wait); }
      if (post === 'square' && granny.x > 30 && h.x < granny.x - 18) { const p = P.granny.square; post = null; granny.place(p.x, p.z, p.yaw, p.y); }
      /* From above only while there is something to be read or laid on the floor. */
      const busy = f && (f === T ? swept() && walked() < 6 : f === L ? !mem.lamp && told === 'light' && !calling : f === B ? mem.wish && !mem.bridge : help || f.held || !f.missing.length);
      if (!pulling && linger > 0) linger -= dt;
      const hand = area === 'turnstile' && (swept() || sweep.on) && !reading() && walked() < 6 && h.x > P.bar.x - 2.2 && h.x < (frameOn === 'bar' ? 2.4 : 1) && Math.abs(h.z) < (frameOn === 'bar' ? 9.4 : 8);
      const on = paper ? 'paper' : shining ? null : testing || blame.tolls && area === 'tolls' && near(P.lever, h, 1.9) ? 'trial' : pulling || linger > 0 ? 'pull' : hand ? 'bar' : busy && f.inside(who.x, who.z, frameOn === f.id ? 1.9 : .5) ? f.id : null;
      if (on !== frameOn) { frameOn = on; game.frame(on === 'paper' ? VIEWS.paper(document.documentElement.clientWidth, document.documentElement.clientHeight) : VIEWS[on] ?? (on ? f.frame : null), on === 'bar' ? 1.2 : .9); }
      /* A book is heard before it is seen. */
      if ((glint -= dt) < 0) { glint = 4; for (const [id, p] of BOOKS) if (!hasBook(game, id) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); }
      Object.assign(now, { met: told === 'light' && !calling, bag: hasBag(), area, high: h.x > 27, lamp, past: past(), made: made.length, paper: paper?.goal ? asGoal(paper.goal) : null, help: help ?? (bench && (bench.held || !bench.missing.length) ? { machine: ALL[bench.id], near: true, lit: false } : null), busy: testing, sweeping: !!sweep.on, over: h.z < P.bridge.z - 4 });
      /* Standing on a lantern of the road is not yet working on it: the goal counts the arrows of the machine it speaks of. */
      now.floor = look(now.help ? f : area ? F[area] : null);
      const g = lying ? { text: HILL.goals.lie, at: null } : mem.hill === 'new' ? { text: HILL.goals.granny, at: ['granny'] } : mem.hill && !mem.met && h.x > 27 ? { text: HILL.goals.down, at: ['granny'] } : shining ? { text: 'Ο φάρος ανάβει', at: null } : lowering ? { text: 'Η γέφυρα κατεβαίνει', at: null } : goal(mem, now);
      want = g.at; game.goal(g.text, target);
    },
    on: { insist() {} },
    /* for tools/play/coast.mjs */
    probe: { F, room, P, granny, get area() { return area; }, get lamp() { return lamp; }, get talking() { return talking; }, get testing() { return testing; }, get help() { return help; }, get paper() { return paper; }, get walkOn() { return walkOn; }, blame, get post() { return post; } }
  };
  function asGoal(g) { return typeof g === 'string' ? { text: g, at: null } : g; }
}
