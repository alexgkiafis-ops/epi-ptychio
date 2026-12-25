/* The plateau (docs/places/plateau.md): the tape in the yard of the Archive, the machine of the lights at the guard hut, the shelves and the wall of languages,
   the gate with its two machines, and the two sheets. This file makes it happen. What there is to know about it is play.js (machines, goals, checks), what
   is said is lines.js, the sheets are papers.js, what one sees is room.js. The machines are land/strip.js, land/pair.js and land/wall.js.
   How it hangs together is as in plain/index.js: mem only grows, update() looks where the player is and everything else follows from that and from mem,
   tell() says one thing after the other and every line waits for E. Yard (1 to 3), post (5), shelves and wall (6, 7), gate (8, 9), lanterns, in this order
   below. tools/play/plateau.mjs plays it. Where things are and what moves is asked of room.js by the names in its header. */
import { detail } from '../../../engine/pace.js';
import { person } from '../../../people/people.js';
import { role } from '../../../people/cast.js';
import { createAnswer } from '../../../ui/answer.js';
import { collectBook, hasBook } from '../../../ui/books.js';
import { maths } from '../../../ui/maths.js';
import { button, row, tape, word } from '../../../ui/pieces.js';
import { createLever } from '../land/lever.js';
import { createPair } from '../land/pair.js';
import { createStrip } from '../land/strip.js';
import { createWall } from '../land/wall.js';
import { next as exercise } from '../practice/index.js';
import * as L from './lines.js';
import { JUL14_3, JUN26_3 } from './papers.js';
import { DIARY, EMPTY, GATES, JUNE_WALL, LAMPS, LIGHTS, OLD, PLATES, RIBBONS, SEEK, TODAY, TRIALS, WALL, catalogue, checkDiary, checkGate, checkLights, done, fits, goal, keepText, lampSkill, missing, shelfOf } from './play.js';
import { createRoom } from './room.js';

const SOUNDS = { move: 'tick', write: 'pencil', erase: 'rub' };
const near = (a, b, r) => !!a && !!b && Math.hypot(a.x - b.x, a.z - b.z) < r, N = Math.PI;
/* The two of this region. In class they sit at 'tape' and 'reverse' of class/seats.js, and look the same. */
const LOOKS = {
  pavlos: { name: 'Παύλος', look: { species: 'stork', build: 'tall', top: ['shirt', '#4a86b8'] } },
  xenia: { name: 'Ξένια', look: { species: 'owl', build: 'round', top: ['shirt', '#5f9a6a'], extras: ['papers'] } }
};

export async function createPlace(game) {
  const { mem, shared } = game, h = game.hero, keep = () => game.keep();
  const room = createRoom(game), { scene, world, points: P, machines: M } = room, spots = [], does = (what, ...a) => room[what]?.(...a);
  await game.breathe?.();
  const did = (key, value = true) => { mem[key] = value; keep(); }, sheets = () => mem.sheets ?? {}, num = k => mem[k] ?? 0;

  /* ---------- People ---------- */
  const who = (id, at) => { const { look, ...o } = LOOKS[id]; return game.actor({ id, ...o, model: person(look), ...at, give: .1 }); };
  const granny = game.actor({ ...role('granny'), ...P.granny.station, give: .2 });
  const WHO = { granny, pavlos: sheets().pavlos ? null : who('pavlos', P.pavlos.small), xenia: sheets().xenia ? null : who('xenia', { x: 37.3, z: 2.9, yaw: N }) };

  /* ---------- Talk: one after the other, as on the coast ---------- */
  const line = [];
  let talking = false;
  function tell(by, lines, { first = false } = {}) {
    const all = [lines].flat().map(l => Array.isArray(l) ? [WHO[l[0]] ?? LOOKS[l[0]]?.name ?? l[0], l[1]] : [WHO[by] ?? LOOKS[by]?.name ?? by, l]);
    if (!all.length) return Promise.resolve();
    return new Promise(ok => { line[first ? 'unshift' : 'push']({ all, ok }); talk(); });
  }
  function talk() {
    if (talking || !line.length) return;
    talking = true;
    game.scene('talk', async s => {
      while (line.length) { const t = line.shift(); for (const [by, text] of t.all) await s.say(by, text); t.ok(); await s.wait(.05); }
    }, { free: true }).then(() => { talking = false; talk(); });
  }
  /** One thing at a time: whatever is being shown keeps the next lever waiting, and the goal says what it is. */
  let busy = null, watch = null;   /* watch: the machine that runs before his eyes, so all of it is in the picture, however he had turned */
  function act(what, f) {
    if (busy) return Promise.resolve();
    busy = what;
    return game.scene('act', async s => { try { await f(s, () => s.skipped); } finally { busy = watch = null; } }, { free: true });
  }
  /** What is shown for a few seconds, with the camera held. E goes on. */
  async function film(s, shot, secs) {
    let free = false, ready = false; const go = () => { free = ready; }; setTimeout(() => { ready = true; }, 600);
    game.keys({ KeyE: go, Enter: go, Space: go }, { free: false }); shown = 'film'; game.panel(row(button('Συνέχισε', go, { key: 'KeyE' }))); s.look(shot, { secs: 1 });
    try { for (let t = 0; t < secs && !free && !s.skipped; t += .1) await s.wait(.1); } finally { game.keys(null); game.panel(null); shown = null; s.look(null); }
  }

  /* ---------- What stands there ---------- */
  const things = [], lay = o => { scene.add(o.group); world.solids.push(...o.solids ?? []); world.grid = null; spots.push(...o.spots ?? []); things.push(o); return o; }, bad = {};
  const D = lay(createStrip(game, DIARY, { id: 'diary', ...M.strip, word: 'ab', loose: PLATES, sign: 'Μπήκαν πρώτα όλοι, και\nβγήκαν μετά άλλοι τόσοι;\na: μπήκε ένας\nb: βγήκε ένας',
    sounds: SOUNDS,
    on: { ready: () => foot('ready'), move: e => foot('move', e), write: e => foot('write', e), wrong: astray, gap: () => foot('gap'), halt: e => foot('halt', e), lay: () => plated('diary', D), lift: () => lifted('diary', D) } }));
  const small = lay(createStrip(game, null, { id: 'little', ...M.small, cells: 2, word: 'ab', plain: true, sounds: SOUNDS, on: { erase: wiped } }));
  await game.breathe?.();
  const S = lay(createStrip(game, LIGHTS, { id: 'lights', ...M.lights, word: TODAY, loose: SEEK, lantern: true, sign: 'Νύχτωσε;\na: νύχτα\nb: μέρα',
    sounds: SOUNDS, on: { far: () => gone?.(), lay: () => plated('post', S), lift: () => { lifted('post', S); S.home(); }, swap: () => { if (mem.lights && !mem.swapped) swapped(); } } }));
  await game.breathe?.();
  const G = lay(createPair(game, GATES, { id: 'gate', ...M.gate, want: 'or', on: { order: moved, stop: moved, try: tried } }));
  await game.breathe?.();
  const W = lay(createWall(game, { ...WALL, id: 'wall', ...M.wall, room: 6, lever: true, on: { flip: flipped, pull: pulled } }));
  const levers = {
    diary: lay(createLever(game, { id: 'diary-lever', at: { x: 42.3, y: 0, z: -13.5 }, face: 0, words: 'ΤΡΕΞΕ', title: 'Μοχλός της μηχανής', when: () => free() && !!mem.yes, do: runDiary })),
    post: lay(createLever(game, { id: 'post-lever', at: { x: 33.9, y: 0, z: 4.4 }, face: N, words: 'ΤΡΕΞΕ', title: 'Μοχλός της μηχανής', when: () => free() && !!mem.today && S.held === null, do: () => runLights() }))
  };
  const store = (key, text) => { keepText(mem, key, text); keep(); };
  /** A plate that is laid is remembered. One that is taken out goes back to its shelf by itself, so there is always a next step. */
  function plated(key, s) { bad[key] = null; s.blame(null); store(key, s.text()); if (key === 'diary' && walking && bad.again) again(); }
  function lifted(key, s) { bad[key] = null; s.blame(null); setTimeout(() => { s.drop(); store(key, s.text()); if (key === 'diary') again(); }, 0); }

  /* ================ 1: pencil and eraser ================ */
  let gone_ = '';
  function wiped({ sign }) {
    gone_ += sign;
    if (gone_.length < 2) return;
    (gone_[0] === 'b' ? tell('pavlos', L.PAVLOS.order) : Promise.resolve()).then(() => tell('pavlos', L.PAVLOS.wiped)).then(() => { did('little'); small.wipe(false); does('cover', false); game.sound('tarp', D.where('board')); tell('granny', L.TAPE.stand); });
  }

  /* ================ 2 and 3: he is the head ================ */
  let walking = false;
  function again() { walking = true; bad.again = false; D.walk('ab'); D.light(null); }
  /** What happens under his feet: every thing is explained the first time it comes. */
  function foot(what, e) {
    if (!walking) return;
    const once = (key, lines) => { if (!mem[key]) { did(key); tell('granny', lines); } };
    if (what === 'ready') once('heardReady', L.TAPE.ready);
    if (what === 'move' && e.state === 'first') once('heardFirst', L.TAPE.first);
    if (what === 'write' && e.state === 'wipedA') once('heardWiped', L.TAPE.wiped);
    if (what === 'gap') { once('heardGap', L.GAP.ask); D.may({ plates: true }); }
    if (what === 'halt') ended(e.yes);
  }
  function astray({ kind, want }) { if (walking && !talking) tell(kind === 'edge' ? 'granny' : 'pavlos', L.ASTRAY[kind](want)); }
  function ended(ok) {
    walking = false; D.light(ok ? 'yes' : 'no');
    const no = checkDiary(D.laid);
    if (no) { bad.diary = no; D.blame(['go', '⊔']); game.lost(['machine-run'], { spot: 'strip' }); keep(); return void tell('pavlos', L.GAP.wrong[no.plate]); }
    did('yes'); D.paper.all(true); D.may({ plates: false }); D.lines('all');
    game.won(['tape-head'], { spot: 'strip' });
    tell('granny', L.GAP.yes).then(() => { D.lantern(true); D.home(); return tell('pavlos', L.GAP.lantern); });
  }
  function runDiary() {
    if (!mem.yes) return;
    act('Κοίτα το φανάρι: διαβάζει την aab', async (s, fast) => {
      watch = D; hidePanel(); D.paper.all(false); show(() => row(D.paper), 'diary');
      const r = await D.run('aab', { speed: 3, fast }); D.light(r.yes ? 'yes' : 'no'); D.paper.all(true); await s.wait(.5);
      const first = !mem.strip; did('strip'); does('windows', true); game.audio.layer('archive', 1, 4);
      if (!first) return;
      game.won(['tape-head', 'machine-run'], { spot: 'strip' }); await tell(null, L.GAP.no);
    });
  }

  /* ================ 5: the lights ================ */
  let gone = null;
  const past = () => new Promise(ok => { gone = () => { gone = null; ok({ yes: null }); }; });
  const lamps = (on, o) => room.lights(on ? 10 : 0, o);
  const ribbon = () => act(mem.bba ? 'Κοίτα το φανάρι: διαβάζει τη σημερινή κορδέλα' : 'Κοίτα το φανάρι: διαβάζει την bba', async (s, fast) => {
    watch = S; hidePanel(); show(() => row(S.paper), 'lights');
    if (!mem.bba) {
      const r = await S.run(OLD, { speed: 2.5, fast }); S.light(r.yes ? 'yes' : null); lamps(true); game.sound('lamps', P.sill); await s.wait(1.2); did('bba');
      return tell('xenia', L.POST.bba);
    }
    lamps(false, { now: true }); S.light(null); const far = past(); S.run(TODAY, { speed: 4, fast }); if (!fast()) await far; did('today'); game.audio.layer('search', 1, 2);
    game.won(['runs-forever'], { spot: 'post', quiet: true });
    return tell(null, L.POST.far);
  });
  const runLights = () => act('Κοίτα το φανάρι: διαβάζει τη σημερινή κορδέλα', async (s, fast) => {
    watch = S;
    const no = checkLights(S.laid), far = past(); if (!mem.lights) lamps(false, { now: true }); S.light(null);
    const r = await Promise.race([S.run(TODAY, { speed: 4, fast }), far]);
    S.light(r.yes === true ? 'yes' : r.yes === false ? 'no' : null); await s.wait(.5);
    if (no) { bad.post = no; S.blame(['seek', '⊔']); game.lost([no.plate ? 'recursive-language' : 'runs-forever'], { spot: 'post' }); keep(); return tell('xenia', L.POST.wrong[no.plate]); }
    if (mem.lights) return;
    game.audio.layer('search', 0, 1); does('switch', 'free'); game.sound('unlock', P.switch);
    await tell('xenia', L.POST.no);
    does('switch', 'on'); game.sound('lamps', P.switch); lamps(true); did('lights'); shared.lit = { ...shared.lit, lights: true }; keep(); game.audio.layer('lights', 1, 5);
    busy = 'Κοίτα τα φώτα του δρόμου'; await film(s, { from: { x: 44, y: 3.4, z: -.4 }, at: { x: -50, y: 3, z: -1.5 }, across: 10 }, 5);
    game.won(['runs-forever', 'recursive-language'], { spot: 'post' });
    busy = 'Άκου τη γιαγιά'; await tell('granny', L.POST.decides); S.may({ plates: false, swap: true }); tell(null, L.POST.swap);
  });
  function swapped() {
    store('post', S.text());
    act('Κοίτα τις λάμπες: η μηχανή διαβάζει τις δύο κορδέλες', async (s, fast) => {
      watch = S;
      for (const w of [OLD, TODAY]) { const r = await S.run(w, { speed: 5, fast }); S.light(r.yes ? 'yes' : 'no'); await s.wait(.8); }
      did('swapped'); S.may({ swap: false }); game.won(['recursive-closure', 'recursive-language'], { spot: 'post' }); await tell('granny', L.POST.swapped);
    });
  }

  /* ================ 6: the shelves ================ */
  let carries = null;
  const left = () => RIBBONS.filter(w => !(mem.on ?? {})[w]);
  function dressShelves() { for (const w of RIBBONS) does('shelf', shelfOf(w), (mem.on ?? {})[w] ? w : null); does('trolley', left().filter(w => w !== carries)); }
  function take() { if (carries || !mem.shelves) return; carries = left()[0]; game.sound('print', P.trolley); dressShelves(); }
  function put(n) {
    const w = carries, no = fits(w, n);
    if (no) { game.sound('stuck', P.shelf[n]); game.lost(['countable-list'], { spot: 'shelves' }); keep(); const t = L.SHELVES[no]; return void tell('pavlos', typeof t === 'function' ? t(w) : t); }
    carries = null; mem.on = { ...mem.on, [w]: true }; did('shelved', RIBBONS.length - left().length); game.sound('shelf', P.shelf[n]); dressShelves(); hidePanel();
    if (mem.shelved === 3) { game.won(['countable-list'], { spot: 'shelves' }); tell('granny', L.SHELVES.list).then(() => wake()); }
  }
  let awake = false;
  function wake() {
    if (awake) return; awake = true;
    act('Κοίτα τον τοίχο με τις λάμπες', async (s, fast) => { game.audio.layer('wall', 1, 4); watch = W; await W.wake({ fast }); }).then(() => tell(null, L.WALL.hello)).then(() => { W.may(mem.first ? true : [0]); });
  }
  function flipped({ i }) {
    bad.wall = null; W.blame(null); store(mem.june ? 'row' : 'wall', W.text());
    if (!mem.june && i === 0 && !mem.first && W.bits[0] === '0') { did('first'); W.may(true); tell('granny', L.WALL.first); }
    if (i === W.check()?.i) game.sound('unmark', P.granny.wall);
  }
  function dressWall() {
    const j = num('june');
    W.turn(false, { fast: () => true }); W.load(j ? JUNE_WALL : WALL); awake = num('shelved') > 2; W.light(awake ? Infinity : 0);
    if (j > 1) W.flipped(true, { fast: () => true });
    if (j) { if (j > 2) W.set(missing(W.rows)); else W.restore(mem.row?.text ?? '000000'); } else if (mem.wall?.text) W.restore(mem.wall.text);
    if (j > 3) W.turn(true, { fast: () => true }); if (j > 4) W.join(true, { fast: () => true });
    W.may(awake && !mem.diagonal ? mem.first ? true : [0] : j === 2);
  }
  function wrongRow() { const no = W.check(); bad.wall = no; W.blame({ i: no.i }); game.lost(['diagonal'], { spot: 'wall' }); keep(); return tell('granny', L.WALL.same(no.word, no.row)); }
  /** The lever of the wall, and what it does now. */
  function pulled() {
    const j = num('june');
    if (busy || num('shelved') < 3) return;
    if (!mem.diagonal) {
      if (W.check()) return void wrongRow();
      return void act('Κοίτα τις χρυσές λάμπες: εκεί διαφέρουν οι γλώσσες', async (s, fast) => {
        watch = W; await W.compare({ fast }); did('diagonal'); W.may(false); game.won(['countable-list', 'finite-description', 'diagonal'], { spot: 'shelves' }); await tell('granny', L.WALL.done);
      });
    }
    if (j === 1) act('Κοίτα: κάτω από κάθε γλώσσα μπαίνει το συμπλήρωμά της', async (s, fast) => { W.load(JUNE_WALL); W.light(Infinity); await W.flipped(true, { fast }); W.set('000000'); did('june', 2); W.may(true); await tell('granny', L.JUNE.list); });
    if (j === 2) { if (W.check()) return void wrongRow(); act('Κοίτα τις χρυσές λάμπες: εκεί διαφέρουν οι γλώσσες', async (s, fast) => { watch = W; await W.compare({ fast }); did('june', 3); W.may(false); await tell('granny', L.JUNE.missing); }); }
    if (j === 3) act('Κοίτα τη δεύτερη σειρά', async (s, fast) => { await W.turn(true, { fast }); did('june', 4); await tell('granny', L.JUNE.other); });
    if (j === 4) act('Κοίτα: οι δύο σειρές γίνονται μία', async (s, fast) => { await W.join(true, { fast }); did('june', 5); await tell('granny', L.JUNE.union); });
  }

  /* ================ The sheets ================ */
  let paper = null;
  function sit(id, sheet, reader = 'Η γιαγιά') {
    if (paper || busy) return Promise.resolve(false);
    hidePanel();
    return game.scene('sheet', async s => {
      paper = createAnswer(game, sheet, { reader });
      try {
        const got = await paper.write(s, mem.drafts?.[id]?.kept);
        for (const w of got.wrong ?? []) if (w.skill) game.lost([w.skill], { spot: `sheet-${id}` });
        mem.drafts = { ...mem.drafts, [id]: { ...got, n: (mem.drafts?.[id]?.n ?? 0) + 1 } }; keep();
        return got.done;
      } finally { paper.remove(); paper = null; shown = null; }
    }, { free: true });
  }
  let giving = false;
  /** The sheet of one of the two. After it: who goes back to class, on foot towards the upper station. */
  async function exam(id, sheet, { after, award, seat, skills }) {
    if (giving) return;
    giving = true;
    try {
      if (!await sit(id, sheet)) return;
      mem.sheets = { ...sheets(), [id]: true }; keep(); game.award(award); game.rescue(seat); game.won(skills, { spot: `sheet-${id}`, hard: 2 });
      await tell(id, after);
      const one = WHO[id]; WHO[id] = null; one?.pose('idle'); one?.walk(one.x + 12, id === 'pavlos' ? -5 : 0).then(() => one.remove());
    } finally { giving = false; }
  }

  /* ================ 8 and 9: the gate ================ */
  const levers2 = () => ({ order: G.order, stop: G.stop }), wantNow = () => !mem.opened ? 'or' : !mem.inner ? 'and' : num('july') === 1 ? 'and' : 'or';
  function moved() { bad.gate = null; G.blame(null); store('gate', G.text()); if (mem.opened && !mem.chosen) did('chosen'); }
  function tried(e) {
    if (e?.missing || busy) return;
    const want = wantNow(), fresh = !mem.tries;
    if (mem.inner && !(num('july') % 3)) return;
    act('Κοίτα τα δύο φανάρια', async (s, fast) => {
      watch = G; hidePanel(); show(() => row(G.paper), 'pair'); G.want = want;
      const r = await G.trial(TRIALS[want], { speed: 3, fast, each: one => { game.sound(one.opens ? 'signal' : 'question', P.gateway); } }); await s.wait(.4);
      const no = checkGate(levers2(), want);
      if (!r || no) {
        if (!no) return;
        bad.gate = no; G.blame(no.blame); did('tries', num('tries') + 1); game.lost([no.kind === 'row' ? 'run-in-turns' : 'recursive-closure'], { spot: 'gate' }); keep();
        const t = L.GATE[no.kind]; await tell(null, typeof t === 'function' ? t(no.word) : t);
        if (game.stuck('gate') || mem.tries > 1) tell('granny', want === 'or' ? L.GATE.help : L.GATE.helpAnd);
        return;
      }
      if (!mem.opened) {
        did('opened'); busy = 'Άκου τη γιαγιά'; await tell('granny', L.GATE.or); busy = 'Κοίτα την πύλη που ανοίγει'; game.audio.layer('gate', 1, 4); G.want = 'and'; opens('gate'); game.won(['run-in-turns'], { spot: 'gate', hard: fresh ? 2 : 1 });
        await film(s, { from: { x: -36, y: 4.2, z: 2.4 }, at: { x: -52, y: 3.4, z: 0 }, across: 8 }, 3.6);
        busy = 'Άκου τη γιαγιά'; return tell('granny', L.GATE.inner);
      }
      if (!mem.inner) {
        did('inner'); opens('inner'); game.won(['run-in-turns', 'recursive-closure'], { spot: 'gate' }); shared.lit = { ...shared.lit, lights: true }; room.lights(true); keep(); busy = 'Άκου τη γιαγιά';
        return tell('granny', L.GATE.and);
      }
      const j = num('july'); did('july', j + 1); game.won(['recursive-closure'], { spot: 'july' }); if (j === 1) G.want = 'or';
      return tell('granny', j === 1 ? L.JULY.cap : L.JULY.cup);
    });
  }
  function opens(id) { does(id, true); game.sound('gate', id === 'gate' ? P.gateway : P.inner); }

  /* ================ The lanterns of the road ================ */
  const burns = i => !!mem.road?.[i], all = () => LAMPS.every((_, i) => burns(i));
  const lamp = i => act('Ένα φανάρι του δρόμου', async s => {
    const n = mem.asked?.[i] ?? 0, { skill, level } = lampSkill(i, n, all()), { later, red } = LAMPS[i], at = room.lanterns[i];
    if (later && !later[1](mem) && !n) await s.say(null, L.LAMP.later[later[0]]);
    let x; try { x = exercise({ region: 'plateau', skill, level, seed: i * 97 + n * 13 + 1, not: lamp.last }); } catch (e) { console.error(e); return; }
    lamp.last = x.key; mem.asked = { ...mem.asked, [i]: n + 1 }; keep();
    const what = x.show && exhibit(x.show);
    if (what) { shown = 'lamp'; game.panel(what); }
    const answers = x.answers ?? [x.best], k = await s.ask(null, x.ask, [...answers, ...answers.length < 4 ? ['Άλλη φορά'] : []]);
    hidePanel();
    if (k >= answers.length) return;
    if (x.check(k)) {
      const first = !burns(i); mem.road = { ...mem.road, [i]: true }; keep(); does('lantern', i, true); game.sound('switch', at);
      game.won([skill], { spot: `lantern-${i}`, hard: red ? 2 : x.hard, quiet: true }); await s.say(null, x.why(k)); if (first) await s.say(null, L.LAMP.done);
    } else { game.sound('stuck', at); game.lost([skill], { spot: `lantern-${i}` }); keep(); await s.say(null, x.why(k)); }
  });
  function exhibit(o) {
    const box = document.createElement('div'); box.className = 'piece'; box.style.cssText = 'max-width:min(44rem,92vw);line-height:1.5';
    if (o.kind === 'table' && o.rows) { box.innerHTML = `<table style="border-spacing:.9em .1em;text-align:center">${o.rows.map(r => `<tr>${r.map((c, i) => `<td${i ? '' : ' style="opacity:.75;text-align:left"'}>${maths(String(c))}</td>`).join('')}</tr>`).join('')}</table>`; return row(box); }
    box.innerHTML = (o.text ?? '').split('\n').map(maths).join('<br>');
    return box.innerHTML ? row(...o.kind === 'tape' && o.word !== undefined ? [tape(`▷⊔${o.word}`, { head: 1, state: o.machine?.start?.replace(/^q(\d)$/, 'q_$1'), name: 'Ταινία' })] : [], box) : null;
  }

  /* What is said on the way, once, when he gets there: so that nothing long is said in one go. */
  const LATER = [
    ['heardNames', () => mem.strip && (area !== 'yard' || !D.inside(h.x, h.z, 1)) , 'granny', L.GAP.names],
    ['heardSemi', () => mem.swapped && near(P.granny.lamp1, h, 5), 'granny', L.POST.semi], ['heardBoth', () => mem.heardSemi && near(P.granny.lamp2, h, 5), 'granny', L.POST.both],
    ['heardAway', () => mem.diagonal && !mem.june && !near(P.granny.wall, h, 6.5), 'granny', L.WALL.away],
    ['heardGate', () => area === 'gate' && !mem.opened && h.x < -24, null, L.GATE.hello], ['heardDesk', () => mem.heardGate && !mem.opened && near(M.gate.at, h, 5.5), 'granny', L.GATE.desk]
  ];
  const later = () => { if (!talking && !busy && !paper) for (const [key, when, by, lines] of LATER) if (!mem[key] && when()) { did(key); return tell(by, lines).then(() => { if (key === 'heardSemi') game.won(['recursively-enumerable'], { spot: 'post' }); }); } };

  /* ================ Who stands where, and what is on the screen ================ */
  let area = null, shown = null, frameOn = null, watched = null;
  /** make: a function, because a piece stands in one row only: a second row(D.paper) would take it out of the one on the screen. */
  function show(make, id) { if (shown === id) return; shown = id; game.panel(make()); }
  function hidePanel() { if (shown) { shown = null; game.panel(null); } }
  const small_ = t => { const p = document.createElement('p'); p.className = 'piece asks'; p.style.fontFamily = 'Commissioner, sans-serif'; p.style.fontSize = 'min(1.6rem, 4.6vmin + .4rem)'; p.innerHTML = `<span>${maths(t)}</span>`; return p; };
  function place() {
    const { x, z } = h, m = id => area === id ? 1.2 : 0;
    if (z < -7.6 + m('shelves') && x > -14.5 && x < 2.4) return 'shelves';
    if (z < -5.4 + m('yard') && x > 40 && x < 63) return 'yard';
    if (x < -21 + m('gate')) return 'gate';
    if (x > 25.5 - m('post') && x < 40.5 + m('post') && z > -2.4 - m('post')) return 'post';
    return x > 56 ? 'station' : 'road';
  }
  function stand() {
    const g = P.granny;
    if (area === 'yard' && !done.yard(mem)) return !mem.met || !mem.little ? g.yard : g.strip;
    if (area === 'post' && !done.post(mem)) return g.post;
    if (area === 'shelves' && !done.shelves(mem)) return num('shelved') < 3 ? g.shelves : g.wall;
    if (area === 'gate') return !mem.opened && !mem.heardGate ? g.gate : mem.inner && mem.sheets?.xenia ? g.inner : g.desk;
    if (!mem.met) return g.station;
    if (!done.yard(mem)) return g.yard;
    if (!done.post(mem)) return g.post;
    if (!mem.heardBoth) return mem.heardSemi ? g.lamp2 : g.lamp1;
    return !done.shelves(mem) ? g.door : g.gate;
  }
  /* Next to the machines, where nobody hides a letter. */
  const posts = {}, ASIDE = { x: -11.4, y: 0, z: -18.4, yaw: 2.4 }, BEHIND = { x: 54.6, y: 0, z: -12.7, yaw: -.5 }, HUT = { x: 37.3, y: 0, z: 2.9, yaw: N };
  /** Whoever is far away and has to come is set down behind the player's back and walks from there. */
  function send(id, p, now) {
    const a = WHO[id];
    if (!a || !p || posts[id] === p || (busy || paper || talking) && !now) return;
    const sees = near(a, h, 34), far = !near(a, p, 34);
    if (!now && far && sees && !near(p, h, 34)) return;   /* he goes when nobody looks */
    posts[id] = p; a.pose('idle');
    if (now || !near(p, h, 34) && !sees || far && id === 'pavlos' && !near(p, h, 13)) return a.place(p.x, p.z, p.yaw ?? 0, p.y);
    if (far) a.place(Math.min(56, h.x + 14), -1.4, -N / 2, 0);
    a.walk(p.x, p.z, { run: !near(a, p, 8), yaw: p.yaw }).then(ok => { if (!ok && posts[id] === p) a.place(p.x, p.z, p.yaw ?? 0, p.y); });
  }
  function people(now) {
    send('granny', stand(), now);
    send('pavlos', area === 'shelves' || mem.strip ? num('shelved') < 3 ? P.pavlos.shelves : ASIDE : mem.little ? BEHIND : P.pavlos.small, now);
    send('xenia', area === 'gate' || mem.swapped && area !== 'post' ? mem.heardGate ? P.xenia.desk : P.xenia.gate : HUT, now);
  }

  const BOOKS = ['turing', 'recursive', 'countable'], bookAt = id => P[`book${id[0].toUpperCase()}${id.slice(1)}`];
  function hello() { did('met'); return tell('granny', L.STATION); }
  function talkGranny() {
    if (!mem.met) return void hello();
    const b = BOOKS.find(b => hasBook(game, b) && !mem.shown?.[b]);
    if (b) return void tell('granny', L.IDLE.book[b]).then(() => { mem.shown = { ...mem.shown, [b]: true }; keep(); });
    const say = area === 'gate' ? done.gate(mem) ? 'end' : 'gate' : area === 'shelves' && !done.shelves(mem) ? num('shelved') < 3 ? 'shelves' : 'wall' : area === 'post' && !done.post(mem) ? 'post' : !done.yard(mem) ? area !== 'yard' ? 'station' : !mem.little ? 'little' : mem.yes ? 'lever' : D.now.gap || bad.diary ? 'gap' : 'walk' : done.post(mem) ? 'wall' : 'road';
    tell('granny', L.IDLE[say]);
  }
  function talkPavlos() {
    if (area !== 'shelves' && !mem.strip) {
      if (!mem.pavlos) return void tell('pavlos', L.PAVLOS.hello).then(() => { did('pavlos', 1); mem.met = true; small.wipe(true); });
      return void tell('pavlos', mem.yes ? L.GAP.lantern[1] : mem.little ? L.PAVLOS.wiped.slice(1) : L.PAVLOS.hello.slice(3));
    }
    if (!mem.shelves) return void tell('pavlos', L.SHELVES.hello).then(() => did('shelves', 1));
    if (!mem.diagonal) return void tell('pavlos', num('shelved') < 3 ? L.SHELVES.hello : L.WALL.hello[0][1]);
    if (!mem.june) return void tell(null, L.JUNE.give).then(() => did('june', 1));
    if (mem.june > 4) return void exam('pavlos', JUN26_3, { after: L.JUNE.after, award: 'june-3', seat: 'tape', skills: ['diagonal-proof', 'countable-or-not'] });
    tell(null, L.JUNE.give.slice(2));
  }
  function talkXenia() {
    if (area === 'gate' || mem.swapped) {
      if (!mem.inner) return void tell(null, L.GATE.hello.slice(0, 1));
      if (!mem.july) return void tell(null, L.JULY.give).then(() => did('july', 1));
      if (mem.july > 2) return void exam('xenia', JUL14_3, { after: L.JULY.after, award: 'july-2014-3', seat: 'reverse', skills: ['cf-recursive', 'recursive-closure', 'run-in-turns'] });
      return void tell(null, L.JULY.give.slice(1));
    }
    if (!mem.xenia) return void tell('xenia', L.POST.hello).then(() => did('xenia', 1));
    if (!mem.asked2) { did('asked2'); return void tell('xenia', L.POST.passed); }
    tell('xenia', mem.lights ? L.POST.swap[0][1] : L.POST.hello.slice(1, 3));
  }
  const telescope = () => game.scene('telescope', async s => {
    for (const t of L.TELESCOPE) {
      const at = P[t.at]; if (!at) continue;
      const d = Math.hypot(at.x - P.telescope.x, at.z - P.telescope.z), k = Math.max(0, (d - 60) / d), y = (at.y ?? 0) + 10;
      game.sound('telescope', P.telescope);
      await s.look({ from: { x: P.telescope.x + (at.x - P.telescope.x) * k, y: 9 + (y - 9) * k, z: P.telescope.z + (at.z - P.telescope.z) * k }, at, across: 26 }, { secs: .7 });
      await s.say(null, t.lit && shared.lit?.[t.lit[0]] ? t.lit[1] : t.text);
    }
    await s.look(null);
  });

  /* ================ What can be used ================ */
  function free() { return !busy && !paper && !giving; }
  const thing = (id, p, verb, title, f, o = {}) => p && spots.push({ id, x: p.x, z: p.z, w: .5, d: .5, reach: 1.5, verb, title, do: f, ...o, when: () => free() && (!o.when || o.when()) });
  spots.push(granny.spot({ id: 'granny', when: () => free() && !walking, do: talkGranny }));
  if (WHO.pavlos) spots.push(WHO.pavlos.spot({ id: 'pavlos', when: () => free() && !!WHO.pavlos && !walking, do: talkPavlos }));
  if (WHO.xenia) spots.push(WHO.xenia.spot({ id: 'xenia', reach: 2.6, when: () => free() && !!WHO.xenia, do: talkXenia }));
  thing('telescope', P.telescope, 'Κοίτα', 'Κιάλι', telescope); thing('clock', P.clock, 'Κοίτα', 'Ρολόι', () => tell(null, L.LOOKS.clock)); thing('cart', P.cart, 'Κοίτα', 'Καρότσι με κορδέλες', () => tell(null, L.LOOKS.cart), { reach: 2, when: () => room.cartAt !== 'station' });
  thing('tray', P.tray ?? P.sill, 'Βάλε', () => mem.bba ? 'Σημερινή κορδέλα' : 'Κορδέλα bba', ribbon, { reach: 1.7, when: () => !!mem.xenia && !mem.today && !mem.lights });
  thing('switch', P.switch, 'Κοίτα', 'Διακόπτης των φώτων', () => tell(null, L.LOOKS.switch), { when: () => !mem.lights });
  thing('trolley', P.trolley, 'Πάρε', () => `Κορδέλα ${left()[0] ?? ''}`, take, { when: () => !!mem.shelves && !carries && left().length > 0 });
  for (const n of EMPTY) thing(`shelf-${n}`, P.shelf[n], 'Βάλε', () => `Κορδέλα ${carries} στο ράφι ${n}`, () => put(n), { reach: 1.1, when: () => !!carries && !(mem.on ?? {})[catalogue(12)[n]] });
  thing('gate-shut', { x: P.gateway.x + 1, z: 0 }, 'Κοίτα', 'Πύλη του πύργου', () => tell(null, L.LOOKS.gate), { reach: 1.8, when: () => !mem.opened });
  room.lanterns.forEach((p, i) => thing(`lantern-${i}`, p, () => burns(i) ? 'Άλλη μία άσκηση' : 'Άναψε', LAMPS[i].red ? 'Κόκκινο φανάρι' : 'Φανάρι', () => lamp(i), { reach: 1.3 }));
  for (const id of BOOKS) thing(`book-${id}`, bookAt(id), 'Πάρε', 'Βιβλίο', () => { collectBook(game, id); does('book', id, false); }, { when: () => !hasBook(game, id) });

  /* ================ What to do now ================ */
  const mark = { x: 0, y: 0, z: 0 }, set = (p, up) => { if (!p) return null; mark.x = p.x; mark.y = (p.y ?? 0) + up; mark.z = p.z; return mark; };
  function point(at) {
    if (!at) return null;
    const [what, id, o] = at;
    if (what in LOOKS || what === 'granny') { const a = WHO[what]; return a ? set(a, (a.tall ?? 1.4) + .5) : null; }
    if (what === 'strip') return set((id === 'diary' ? D : id === 'little' ? small : S).where(o), o.square !== undefined || o === 'head' ? .5 : o === 'shelf' ? 0 : .3);
    if (what === 'pair') return set(G.where(id), .3);
    if (what === 'wall') return set(W.where(id), .4);
    if (what === 'diaryLever') return set(levers.diary.where, .2); if (what === 'postLever') return set(levers.post.where, .2);
    if (what === 'shelvesDoor') return set(P.door, 2.6); if (what === 'gate') return set(P.gateway, 5);
    return set(P[what], 1.2);
  }
  let want = null;
  const target = { at: () => point(want) }, now = {};
  function look() {
    const n = D.now;
    return Object.assign(now, { area, busy, paper: paper?.goal ? (typeof paper.goal === 'string' ? { text: paper.goal, at: null } : paper.goal) : null, wiped: gone_, bad, carries,
      diary: { ready: walking && ready, due: D.due, steps: n.steps, gap: n.gap, held: D.held, laid: D.laid }, post: { held: S.held, laid: S.laid }, wall: { bits: W.bits, same: W.check() }, gate: levers2() });
  }
  let ready = false;

  /* ================ The place ================ */
  let restarted = null, glint = 0;
  const AT = { yard: 'strip', post: 'post', shelves: 'shelves', gate: 'gate' };
  function enter(to) {
    if (to === area) return;
    area = to; hidePanel();
    if (area !== 'shelves' && carries) { carries = null; dressShelves(); }
    if (AT[to] && mem.at?.text !== to) store('at', to);
  }
  function screen(on) {   /* the piece that belongs to where he is */
    if (busy || paper || shown === 'film' || shown === 'lamp') return;
    if (on === D && mem.little && D.now) return show(() => row(D.paper), 'diary');
    if (on === S && mem.today) return show(() => row(S.paper), 'lights');
    if (on === G && document.querySelector('[data-hands=touch]')) return num('july') % 3 ? show(() => row(small_(L.FORMULA)), 'formula') : hidePanel();   /* on a phone the two tapes would lie over the sign: only while they run */
    if (on === G) return show(() => row(...num('july') % 3 ? [small_(L.FORMULA)] : [], G.paper), `pair ${num('july')}`);
    if (carries) return show(() => row(word(carries, { name: 'Η κορδέλα που κρατάς' })), `ribbon ${carries}`);
    if (on === W && (awake && !mem.diagonal || num('june') === 2)) { const id = `wall ${num('june')} ${!!mem.first}`, el = shown === id ? null : W.panel(); return el ? show(() => row(el), id) : shown === id ? undefined : hidePanel(); }
    if (on === W && mem.june) return show(() => row(small_(L.CLAIM)), `claim ${mem.june}`);
    hidePanel();
  }
  return {
    scene, world, spots, lightAt: room.lightAt, mood: 'silence', sounds: new URL('./sounds.js', import.meta.url),
    leave: { to: 'k25' },
    passages: [{ ...room.exits.mountain, to: 'k25/mountain' }, { ...room.exits.tower, to: 'k25/tower', when: () => !!mem.inner }],
    spawn(from) { const key = restarted ?? (from === 'k25/mountain' ? null : from === 'k25/tower' ? 'tower' : AT[mem.at?.text]); restarted = null; return room.spawns[key] ?? room.spawn; },
    start() {
      line.length = 0; talking = walking = giving = ready = false; busy = paper = area = shown = frameOn = watch = watched = carries = gone = null; gone_ = ''; for (const k in posts) delete posts[k]; for (const k in bad) delete bad[k];
      small.set(mem.little ? '' : 'ab'); small.wipe(!!mem.pavlos && !mem.little);
      D.stop(); D.load(mem.diary?.text ?? ''); D.lantern(!!mem.yes); D.set('ab'); D.lines(mem.yes ? 'all' : 'none'); D.may({ plates: !!mem.heardGap && !mem.yes }); D.light(null); does('cover', !mem.little, { now: true }); does('windows', !!mem.strip);
      S.stop(); S.load(mem.post?.text ?? ''); S.lantern(true); S.may({ plates: !!mem.today && !mem.lights, swap: !!mem.lights && !mem.swapped }); S.light(null);
      if (!mem.lights && S.laid === 0) S.run(TODAY, { speed: 2, after: 60 }); else S.set(TODAY);   /* it has been looking since the morning */
      room.lights(mem.inner ? true : mem.lights ? 10 : 0, { now: true }); room.switch(mem.lights ? 'on' : 'locked', { now: true }); room.cart?.(mem.lights ? 'station' : 'road');
      G.load(mem.gate?.text ?? ''); G.may(true); G.want = wantNow(); does('gate', !!mem.opened, { now: true }); does('inner', !!mem.inner, { now: true }); does('slabs', !!shared.lit?.cable);
      dressShelves(); dressWall(); LAMPS.forEach((_, i) => does('lantern', i, burns(i))); for (const id of BOOKS) does('book', id, !hasBook(game, id));
      for (const [l, on] of [['archive', mem.strip], ['lights', mem.lights], ['wall', awake], ['gate', mem.opened], ['search', !mem.lights && mem.today]]) game.audio.layer(l, on ? 1 : 0, .05);
      enter(place()); people(true);
    },
    stop() { for (const s of [D, small, S]) { s.drop(); s.stop(); } G.stopAll(); game.panel(null); game.frame(null); },
    /** Only what is not finished where he is. */
    restart() {
      const a = mem.at?.text; restarted = AT[a] ?? null;
      if (a === 'yard' && !mem.yes) keepText(mem, 'diary', ''); if (a === 'post' && !mem.lights) keepText(mem, 'post', '');
      if (a === 'shelves') { if (!mem.diagonal) keepText(mem, 'wall', ''); else if (num('june') === 2) keepText(mem, 'row', ''); } if (a === 'gate' && !mem.opened) keepText(mem, 'gate', '');
      keep();
    },
    update(dt, time, body) {
      room.update(dt, time, body); for (const t of things) t.update(dt, time, body);
      G.group.visible = body.x < -36 + 62 * detail.reach; W.group.visible = Math.hypot(body.x + 6, body.z + 16) < 22 * detail.reach;   /* 60 m away, and behind the walls of the hall */
      enter(place()); later();
      if (!mem.met && !talking && near(granny, h, 5)) hello();
      if (mem.little && !mem.yes && !bad.diary && !walking && !busy && area === 'yard' && !(talking && D.now.halted)) { ready = false; again(); }
      if (walking) ready = ready || D.at(body.x, body.z) === 1; else ready = false;
      if (mem.today && !mem.lights && !busy) S.may({ plates: true });
      people();
      if (!busy || shown !== 'film') {
        const s = (o, a, b) => o.inside(body.x, body.z, frameOn === o ? b : a), atWall = num('shelved') > 2 && area === 'shelves' && !done.shelves(mem) && body.z < (frameOn === W ? -14.6 : -16.4), byLights = mem.today && !mem.swapped && Math.abs(body.x - 30.5) < (frameOn === S ? 5.5 : 4) && body.z > (frameOn === S ? -.4 : .9);
        const on = paper ? null : watch ? watch : area === 'yard' && mem.little && (!mem.strip || busy) && s(D, .6, 2.6) ? D : area === 'yard' && mem.pavlos && !mem.little && s(small, .8, 2.2) ? small : area === 'post' && byLights ? S : area === 'gate' && !done.gate(mem) && near(M.gate.at, body, frameOn === G ? 6 : 4.5) ? G : atWall ? W : null;
        if (on !== frameOn || watch !== watched) { frameOn = on; watched = watch; game.frame(on ? on.frame : null, .9); }
        screen(on);
      }
      if ((glint -= dt) < 0) { glint = 4; for (const id of BOOKS) { const p = bookAt(id); if (p && !hasBook(game, id) && near(p, h, 7)) game.sound('glint', { x: p.x, z: p.z, far: 3 }); } }
      const g = goal(mem, look()); want = g.at; game.goal(document.querySelector('[data-hands=touch]') ? g.text.replace(/: E$/, '') : g.text, target);
    },
    /* for tools/play/plateau.mjs */
    probe: { get framed() { return frameOn === D ? 'D' : frameOn === S ? 'S' : frameOn === G ? 'G' : frameOn === W ? 'W' : frameOn ? 'small' : null; }, D, S, G, W, small, P, room, WHO, mem, levers, now, get area() { return area; }, get busy() { return busy; }, get talking() { return talking; }, get paper() { return paper; }, get walking() { return walking; }, get carries() { return carries; } }
  };
}
