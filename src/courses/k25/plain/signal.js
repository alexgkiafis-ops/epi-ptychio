/* The signal of the station (docs/places/plain.md, 2, lines 2 and 4). Two stations of the way, each as the header of index.js has them.

   createEntry   which trains come in. One circle lies there. For every wagon that rolls past grandma asks the same: does anything change for the next ones? If not, the arrow goes back to the same circle.
                 If so, to another that fits, or to an empty place, and there a new one comes up. When all of it lies there the real train comes in, and every wagon of it takes the lantern one step.
   createExit    he sits down in the train and blows the whistle, it backs out, and the same lantern falls into «Λάθος σειρά»: red. On the other side of the line he copies the first drawing, turns its
                 arrows round, and reads abb on it with two lanterns. Then it is green, and Marina has a paper about just that.

   What lies there is told in names (play.js): clear cargo mess, and at the exit fresh. At the entry a circle has its name from the first arrow that led to it, wherever he has put it. */
import { createDiscs } from '../land/discs.js';
import { ENTRY, TURNS, exitOf, placed } from '../land/floor-plain.js';
import { createMany } from '../land/many.js';
import { GOAL, WHOLE, calls, entry as asked, goes, keepText } from './play.js';
import { SEP25_1B } from './papers.js';

/* ---------- Pictures ---------- */
/* waits: the train as one reads it from the drawing, bba. comes: the drawing with the line behind it, while it rolls in or out. marina: she gets off. other: from the south side, abb, with the mast of the signal between two letters */
const tall = (w, h) => w <= h, VIEWS = {
  waits: { from: { x: 14.5, y: 3.6, z: -13.5 }, at: { x: 11, y: 2, z: 4 }, across: 25 }, comes: (w, h) => tall(w, h) ? { from: { x: 17, y: 19, z: -20 }, at: { x: 17, y: 1, z: -3 }, across: 17 } : { from: { x: 17, y: 13.4, z: -17.4 }, at: { x: 17, y: 1, z: -3.2 }, across: 24 },
  marina: { from: { x: 49.8, y: 3.3, z: 9.5 }, at: { x: 45, y: 2.4, z: 6.4 }, across: 5 }, other: { from: { x: 18.2, y: 6, z: 18.2 }, at: { x: 25.4, y: 2.2, z: 4.6 }, across: 15 },
  /* hers: Marina on her suitcase, and behind her the train as the signal reads it: a, b, b */
  hers: { from: { x: 19.8, y: 3.4, z: 19.6 }, at: { x: 24.6, y: 2.3, z: 10 }, across: 8 },
  /* beside the paper: the drawing lies in the right half */
  paper: (w, h) => w > h ? { from: { x: 5, y: 17.6, z: 30.6 }, at: { x: 5, y: 1, z: 17.4 }, across: 32 } : { from: { x: 14, y: 20, z: 31 }, at: { x: 14, y: 1, z: 20 }, across: 15 }
};

/* ================ The way in ================ */
export function createEntry(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { ENTRY: T, CIRCLES, GOALS, IDLE, ROAD }, tell, act, lay, on, near, wrong, panel, button, row, word, busy, talking, keep, pause, sides } = ctx;
  const name = id => Object.keys(CIRCLES).find(k => CIRCLES[k] === D.words(id)) ?? null, id = called => D.find(CIRCLES[called]);
  const D = lay(createDiscs(game, placed(ENTRY, room.floors.signalIn), { y: 1, words: (at, { from, letter }) => CIRCLES[calls(name(from), letter)], on: { take: hands, drop: hands, lay: laid, final: ringed } }), 'entry');
  const aside = sides(P.granny.signalIn, { x: 22.6, y: 1, z: -8.4, yaw: -Math.PI / 2 }, [{ x: 6.2, z: -13.4 }, { x: 21.6, z: -13.4 }]);
  let told = false, said = null, thinks = false, help = null, mine = false, waited = 0;   /* told: he knows what is missing. said: the question that has been asked. thinks: somebody says what became of his arrow. mine: it is me who moves a ring, not he */

  /** What is there and what is missing, in names. */
  const now = () => asked({ missing: D.missing.filter(([p]) => D.laid.includes(p)).map(([p, l]) => [name(p), l]).filter(([p]) => p && p !== 'mess'), finals: D.finals.map(name) });
  const store = () => { keepText(mem, 'entry', D.text()); keep(); }, socket = ([p, l]) => ({ socket: [id(p), l] }), place = to => to === 'fresh' ? D.down[0] : id(to);
  function hands() { D.hint(D.held && help ? { state: place(help) } : !D.held && now().arrow ? socket(now().arrow) : null); asks(); }
  /** The question stands there for as long as he thinks, and with an arrow in his beak the way to put it back. */
  const question = document.createElement('p'), back = button('Άφησέ το', () => D.drop(), { key: 'KeyQ' }); question.className = 'piece asks';
  function asks() { const { arrow } = now(), text = told && !thinks && !busy() && arrow && on(D, .4) ? T.arrows[arrow.join(' ')].asks : null; if (!text) return panel(null); question.textContent = text; panel(`entry ${arrow} ${!!D.held}`, () => D.held ? row(question, back) : row(question)); }

  /** The next question: a wagon rolls past the drawing, and she asks whether it changes anything for those after it. */
  function next() {
    const s = now(), key = JSON.stringify(s);
    if (said === key) return;
    said = key; help = null;
    if (s.ready) return comes();
    D.may({ arrows: !!s.arrow, centre: s.arrow ? null : 'final' }); hands();
    if (s.arrow) { const [p, l] = s.arrow; D.lamp(id(p)); D.passes(l); tell('granny', T.arrows[s.arrow.join(' ')].say); }
    else if (!s.finals) tell('granny', T.finals.say);
  }
  function laid({ from, letter, to, fresh }) {
    if (thinks) return;
    const p = name(from), q = name(to), k = `${p} ${letter}`, Q = T.arrows[k], right = goes(p, letter), there = !fresh || D.laid.some(i => i !== to && name(i) === right), good = fresh ? !there : q === right;
    thinks = true; D.may({ arrows: false }); D.hint(null); asks();
    D.passes(letter);
    (async () => {
      D.lamp(from); await pause(.15); await D.roll(letter);
      if (good) {
        store(); await tell('granny', Q.yes);
        if (fresh && q === 'mess') { for (const l of ['a', 'b']) { D.write(to, l, to); await pause(.5); } store(); D.close(true); await tell('granny', T.trap); }
      } else {
        const n = wrong(`entry ${k}`); game.lost(['dfa-design'], { spot: 'signal' }); D.blame({ arrow: [from, letter] });
        const to_ = id(right) && right !== 'fresh' && (!fresh || there) ? right : 'fresh';
        await tell('granny', [Q.no[fresh ? 'fresh' : q] ?? Q.hint, ...n === 2 ? [Q.hint] : n > 2 ? [to_ === 'fresh' ? T.fresh : T.together(CIRCLES[to_])] : []]);
        if (n > 2) help = to_;
        D.blame(null); D.lamp(from); if (fresh) D.sink(to); else { D.take(from, letter); D.drop(); }
        if (D.inside(h.x, h.z, 2)) D.take(from, letter);   /* it is in his beak again */
      }
    })().finally(() => { thinks = false; if (!now().arrow || good) said = null; D.may({ arrows: !!now().arrow }); hands(); });
  }
  function ringed(at, yes) {
    if (mine || thinks) return;
    const q = name(at), F = T.finals, then = f => { thinks = true; D.may({ centre: null }); f().finally(() => { thinks = false; if (now().finals !== undefined) D.may({ centre: 'final' }); }); }, put = () => { mine = true; D.put('final', at); mine = false; };
    if (!yes) return void put();   /* what was right stays */
    if (q === 'mess') return then(async () => { D.blame({ final: at }); const n = wrong('entry final'); D.light('no'); await tell('granny', n > 1 ? F.no : F.no[0]); D.blame(null); D.light(null); put(); });
    then(async () => { D.lamp(at); D.light('yes'); store(); const n = D.finals.length; await tell('granny', F.yes[n - 1]); D.light(null); if (n < 2) said = JSON.stringify(now()); });
  }

  /* ---------- The real train ---------- */
  /** Every wagon that passes the signal takes the lantern one step along the drawing, and its letter is on the tape. */
  let tape = null;
  const steps = async (letter, i, all) => { tape.set(all.slice(0, i + 1), i + 1); D.passed = D.roll(letter); await D.passed; };
  function comes() {
    if (comes.on || mem.entered) return;
    comes.on = true; D.may(null); D.close(true); D.hint(null);
    act(GOALS.entry.comes, async s => {
      tape = word('', { name: 'Λέξη' }); panel('train', () => row(tape));
      D.lamp(id('clear')); D.light(null); room.signal('in', true); game.sound('signal', P.signal ?? { x: 25.5, z: 5.6 }); tell('lena', T.comes[0][1]);
      await room.train.go('platform', { pass: (l, i) => { steps(l, i, 'bba'); }, fast: () => s.skipped });
      await D.passed; D.light('yes'); tape.look('good'); game.sound('yes', { x: 14, z: -3 });
      mem.entered = true; store(); game.audio.layer('signal', 1, 4); game.won(['dfa-design', 'dfa-state-meaning'], { spot: 'signal', hard: Object.keys(mem.fails ?? {}).some(k => k.startsWith('entry')) ? 1 : 2 }); game.note('dfa-design');
      await s.wait(1); panel(null);
    }, VIEWS.comes).then(async () => {
      comes.on = false; D.light(null); D.lamp(null);
      room.train.off(WHO.marina); tell('marina', T.comes[1][1], { shows: [VIEWS.marina] }); tell('granny', T.comes[2][1]);
    });
  }

  return {
    goal: () => thinks ? null : GOAL.entry(mem, (s => ({ here: on(D, 3), told, held: !!D.held, asks: s.arrow ?? null, doubles: s.finals ?? 0, mark: !told ? ['entry', { state: 'p0' }] : D.held ? help && ['entry', { state: place(help) }] : s.arrow ? ['entry', socket(s.arrow)] : null }))(now())),
    talk: {
      granny() { const s = now(); tell('granny', !on(D, 3) ? IDLE.toEntry : !told ? IDLE.first : s.arrow ? T.arrows[s.arrow.join(' ')].asks : IDLE.finals); },
      lena() { tell('lena', on(D, 4) ? T.hello.slice(0, 2).map(l => l[1]) : ROAD.again); }
    },
    people: () => ({ granny: aside(), lena: P.lena.signal }),
    view: () => on(D) ? D : null,
    update(dt, time, who, turn) {
      if (!turn || busy()) return;
      if (D.held && !D.inside(who.x, who.z, 3)) D.drop();   /* an arrow does not leave its machine */
      const here = D.inside(who.x, who.z, 3.5), close = near(WHO.lena, h, 9) && near(WHO.granny, h, 9);
      waited = here ? waited + dt : 0;
      if (!hello.on && !told && here && (close || waited > 5)) { hello.on = true; tell(null, T.hello, { shows: [room.views.crane, null, VIEWS.waits] }).then(() => { hello.said = true; }); }
      if (hello.said && !told && !hello.first && D.over === 'p0') { hello.first = true; tell('granny', T.first).then(() => { told = true; }); }
      if (told && !thinks && !talking() && (here || now().ready)) next();
      if (!busy()) asks();
    },
    load() {
      hello.on = hello.said = hello.first = comes.on = thinks = false; said = help = null; waited = 0;
      D.load(mem.entered && !whole() ? WHOLE.entry : mem.entry?.text ?? ''); D.blame(null); D.hint(null); D.light(null);
      told = D.machine.moves.length > 0; hello.on = hello.said = told; D.close(!!id('mess'), { now: true }); D.may(mem.entered || !told ? null : {}); D.lamp(mem.entered ? null : 'p0');
    },
    get thinks() { return thinks; }, begun: () => !mem.entered && D.machine.moves.length > 0, restart() { D.clear(); keepText(mem, 'entry', ''); }, stop() { D.drop(); }
  };
  function hello() {}
  /** Is what he has built all of it? */
  function whole() { let t = null; try { t = JSON.parse(mem.entry?.text); } catch { /* nothing yet */ } return t?.moves?.length === 6 && t.finals?.length === 2; }
}

/* ================ The way out ================ */
export function createExit(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { EXIT: T, GOALS, IDLE, MARINA_SHEET, SWITCH }, tell, act, exam, lay, on, near, wrong, panel, button, row, word, busy, talking, keep, did, pause, things, bench, sides, views } = ctx;
  const aside = sides(P.granny.signalOut, { x: 22.4, y: 1, z: 19.2, yaw: -Math.PI / 2 }, [{ x: 6.2, z: 23.4 }, { x: 21.8, z: 23.4 }]);
  let X = null, made = null, thinks = false, mine = false, heard = {}, was = [], stood = null, backs = false;   /* made: the text of the entry from which X was copied: his circles lie where he has put them there. was: the arrows ε that were missing when he took one. stood: where he was when it had turned green. backs: it backs out, or they speak of it */
  const store = () => { keepText(mem, 'exit', X.text()); keep(); }, turned = () => X.turned.length, newcomer = () => X.start === 'fresh', laid = () => newcomer() ? 2 - X.missing.length : 0;

  function make() {
    const text = mem.entry?.text ?? WHOLE.entry;
    if (made === text && X) return;
    made = text;
    X = lay(createMany(game, placed(exitOf(text), room.floors.signalOut), { y: 1, yours: { finals: true }, on: { turn: rounds, take: hands, drop: hands, lay: started, final: ringed } }), 'exit');
    if (!mem.copied) X.blank();
  }
  const back = button('Άφησέ το', () => X.drop(), { key: 'KeyQ' });
  function hands() { if (X.held) { was = X.missing.map(k => k[1]); panel('exit held', () => row(back)); if (!heard.reads) { heard.reads = true; tell('granny', T.reads); } } else panel(null); }
  /** What answers his E on the drawing now. */
  function may() { X.may(!mem.copied || mem.out || thinks || !X ? { turn: false, arrows: false, centre: null } : !newcomer() ? { turn: TURNS, arrows: false, centre: null } : { turn: false, arrows: laid() < 2, centre: laid() < 2 ? null : 'final' }); }
  const later = f => { thinks = true; may(); f().finally(() => { thinks = false; may(); }); };

  /** A copy with chalk, on this side of the line. */
  const copy = () => act(GOALS.exit.copy, async s => { game.sound('chalk', X.where({ state: 'clear' })); await X.draw(5, { fast: () => s.skipped }); did('copied'); store(); }, X).then(() => tell('granny', T.copied)).then(may);
  function rounds() {
    store(); if (turned() < 2) return;
    later(async () => {
      await tell('granny', T.from); X.away(['mess']); await pause(1.1); X.begin(); await pause(.9); store(); await tell('granny', T.two);
    });
  }
  function started({ to, twice }) {
    const laying = was.find(l => !X.missing.some(k => k[1] === l));   /* both are written ε */
    if (to === 'fresh' || twice) return void later(async () => { wrong('exit start'); await tell('granny', twice ? T.twice : T.self); X.take('fresh', laying); if (!X.inside(h.x, h.z, 2)) X.drop(); });
    store(); hands(); if (laid() < 2) return;
    later(async () => { X.hint({ state: 'clear' }); await tell('granny', T.ends); X.hint(null); });
  }
  function ringed(id, yes) {
    if (mine) return;
    const put = () => { mine = true; X.put('final', id); mine = false; };
    if (yes || id !== 'cargo') { wrong('exit final'); game.lost(['rewire-arrows'], { spot: 'signal-out' }); return later(async () => { await tell('granny', yes ? IDLE.single : T.stays); put(); }); }
    store(); trial();
  }
  /** abb, letter by letter: two arrows ε, so two lanterns. */
  function trial() {
    if (trial.on || mem.out) return;
    trial.on = true;
    act(GOALS.exit.trial, async s => {
      const v = word('abb', { at: 0, name: 'Λέξη' }), fast = () => s.skipped; panel('trial', () => row(v));
      await tell('granny', T.trial);
      const r = await X.run('abb', { fast, split: () => tell('granny', T.run.two), out: ({ i }) => i ? null : tell('granny', T.run.a), each: (l, i) => { v.at(i + 1); } });
      v.look(r.yes ? 'good' : 'bad'); X.shine(r.way); await tell('granny', T.run.yes); panel(null);
      room.signal('out', true); game.sound('signal', { x: 25.5, z: 5.6 });
      mem.out = true; store(); game.won(['rewire-arrows', 'nfa-accepts'], { spot: 'signal-out' });
    }, X).then(() => { trial.on = false; may(); X.lamps(null); tell('driver', T.green, { shows: [views.driver] }).then(() => { stood = { x: h.x, z: h.z }; }); });
  }

  /* ---------- He sits down, and the train backs out ---------- */
  async function board() {
    if (mem.red) return void tell('driver', SWITCH.waits, { shows: [views.driver] });
    if (!await ctx.sit() || !await ctx.blow()) return;
    backs = true;
    act(GOALS.exit.ride, async s => {
      const D = things.entry, tape = word('', { name: 'Λέξη' }); let steps = Promise.resolve();
      game.shared.lit = { ...game.shared.lit, train: true }; game.audio.layer('train', 1, 3);
      s.look(lens(VIEWS.comes), { secs: 1.4 }); D.lamp(D.find('Χωρίς φορτίο')); panel('red', () => row(tape));
      await ctx.ride('red', { pass(l, i) { tape.set('abb'.slice(0, i + 1), i + 1); steps = steps.then(() => D.roll(l)).then(() => { if (l === 'b') { D.light('no'); tape.look('bad'); room.signal('out', false); game.sound('no', { x: 25.5, z: 5.6 }); game.audio.layer('train', 0, 2); } }); } });
      await steps; await s.wait(.8); panel(null); s.look(null);
    }).then(async () => {
      if (!ctx.sits()) return void (backs = false);
      await tell(null, T.red, { shows: [views.driver], between(i) { if (i === T.red.length - 1) { backs = false; did('red'); } } });
      things.entry.light(null); things.entry.lamp(null); bench.may = true;
    });
  }
  const lens = v => typeof v === 'function' ? v(document.documentElement.clientWidth, document.documentElement.clientHeight) : v;

  return {
    goal: () => thinks || backs ? null : GOAL.exit(mem, !X ? {} : { sits: !!ctx.sits(), here: on(X, 1), turned: turned(), newcomer: newcomer(), started: laid(), mark: !mem.copied ? null : !newcomer() ? turned() < 2 ? ['exit', { plate: TURNS.find(([p, l, q]) => !X.turned.some(t => t[0] === p && t[2] === q)) }] : null : X.held ? null : laid() < 2 ? ['exit', { socket: X.missing[0] }] : null }),
    talk: {
      granny() { tell('granny', !mem.red ? IDLE.train : !on(X, 1) ? IDLE.exit : !mem.copied ? IDLE.copy : !newcomer() ? IDLE.turn : laid() < 2 ? IDLE.start : IDLE.single); },
      marina() { if (!mem.out) return false; exam('marina', SEP25_1B, { ...MARINA_SHEET, award: 'sept-1b', seat: ctx.seat('marina'), skills: ['rewire-arrows', 'exam-regular-property'], view: VIEWS.paper }).then(ok => { if (ok) ctx.leaves('marina', [[27, 13], [34, 16.6], [40, 24], [40, 46]].map(([x, z]) => ({ x, z }))); }); }
    },
    people: () => ({ granny: mem.red ? aside() : 'beside' }),
    view: () => X && !mem.out && mem.red && on(X) ? X : null,
    board,
    spots: [
      { id: 'copy', get x() { return middle().x; }, get z() { return middle().z; }, w: 13, d: 10, reach: .3, verb: 'Αντίγραψε', title: 'Το πρώτο σχέδιο', when: () => !!mem.red && !mem.copied && !!X && !talking(), do: copy },
      ...[['clear', 'b'], ['cargo', 'a']].map(([q, l]) => ({ id: `exit-loop-${q}`, get x() { return X?.where({ plate: [q, l, q] })?.x ?? 1e6; }, get z() { return X?.where({ plate: [q, l, q] })?.z ?? 1e6; }, w: .8, d: .8, reach: 1, verb: 'Γύρνα το ανάποδα', title: `Βέλος ${l}`, when: () => !!mem.copied && !mem.out && !thinks && !newcomer(), do: () => { tell('granny', T.loop); } }))
    ],
    update(dt, time, who, turn) {
      if (mem.entered && !busy()) make();
      if (mem.out && !busy() && !talking()) {   /* it is green, and the way goes on: with his first steps what such a drawing is called, and then Marina calls him */
        if (stood) { if (!near(h, stood, 1.2)) { stood = null; tell('granny', T.name); } }
        else if (!heard.offer && !mem.sheets?.marina && near(WHO.marina, h, 8.5)) { heard.offer = true; tell('marina', T.offer, { shows: [VIEWS.hers] }); }
      }
      if (!turn || !X || busy()) return;
      if (X.held && !X.inside(who.x, who.z, 3)) X.drop();
      if (!mem.red && !heard.whistle && !talking() && near(WHO.lena, h, 9)) { heard.whistle = true; tell('lena', T.whistle); }
      if (mem.red && !mem.copied && !heard.hello && X.inside(who.x, who.z, .6) && near(WHO.granny, h, 9) && near(WHO.marina, P.marina.signalOut, 1)) { heard.hello = true; tell(null, T.hello, { shows: [VIEWS.other, VIEWS.hers] }); }
      if (mem.copied && !mem.out && !thinks && !talking() && newcomer() && laid() > 1 && !X.finals.includes('cargo') && on(X, 1)) trial();   /* he went away in the middle of it */
      hands();
    },
    load() {
      heard = { reads: newcomerIn(mem.exit?.text) }; stood = null; thinks = backs = trial.on = false; if (!mem.entered) return;
      make(); if (mem.copied) X.load(mem.out && !/"begun":true/.test(mem.exit?.text ?? '') ? WHOLE.exit : mem.exit?.text ?? ''); else X.blank();
      if (mem.copied && !newcomer() && turned() > 1) { X.away(['mess'], { now: true }); X.begin(); }
      X.lamps(null); X.light(null); X.shine(null); may();
    },
    get thinks() { return thinks || backs; }, begun: () => !!mem.copied && !mem.out, restart() { if (mem.out) return; X?.clear(); keepText(mem, 'exit', ''); }, stop() { X?.drop(); }
  };
  /** Has he laid one of the two arrows ε already? */
  function newcomerIn(text) { try { return JSON.parse(text).laid?.length > 0; } catch { return false; } }
  function middle() { const f = room.floors.signalOut; return { x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 }; }
}
