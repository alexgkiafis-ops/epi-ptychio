/* The signal of the station (docs/places/plain.md, 2, lines 2 and 4). Two stations of the way, each as the header of index.js has them.

   createEntry   which trains come in. One circle lies there. For every wagon that rolls past grandma asks the same: does anything change for the next ones? If not, the arrow goes back to the same circle.
                 If so, to another that fits, or to an empty place, and there a new one comes up. When all of it lies there the real train comes in, and every wagon of it takes the lantern one step.
   createExit    he sits down in the train and blows the whistle, it backs out, and the same lantern falls into «Λάθος σειρά»: red. On the other side of the line he copies the first drawing and turns it
                 round with his own hands, one thing after each line: two arrows, the trap out, a new circle in, its two arrows ε, one ring less. Two lanterns read abb on it. Then it is green, and
                 Marina has a paper about just that.

   What lies there is told in names (play.js): clear cargo mess, and at the exit fresh. At the entry a circle has its name from the first arrow that led to it, wherever he has put it. */
import { createDiscs } from '../land/discs.js';
import { ENTRY, TURNS, exitOf, placed } from '../land/floor-plain.js';
import { createMany } from '../land/many.js';
import { GOAL, WHOLE, calls, entry as asked, goes, keepText } from './play.js';
import { SEP25_1B } from './papers.js';

/* ---------- Pictures ---------- */
/* waits: the train as one reads it from the drawing, bba. comes: the drawing with the signal and the line behind it, while it rolls in or out. Held upright a phone looks along the diagonal, from the last circle to the signal: so they lie over each
   other and not beside each other, twice as large, and the wagon is in the picture before the lantern moves for it. On its side the last circle is clear of the thumb. marina: she gets off. other: from the south side, abb, with the mast of the signal between two letters */
const tall = (w, h) => w <= h, VIEWS = {
  waits: (w, h) => tall(w, h) ? { from: { x: 7.4, y: 8.4, z: -11 }, at: { x: 7, y: 1.8, z: 3.4 }, across: 15 } : { from: { x: 15, y: 4, z: -13.5 }, at: { x: 10.2, y: 2, z: 4 }, across: 25 },
  comes: (w, h) => tall(w, h) ? { from: { x: -1.8, y: 6.6, z: -14.5 }, at: { x: 4.1, y: 1, z: -9.55 }, across: 8.8 } : (x => ({ from: { x, y: 13.6, z: -17.6 }, at: { x, y: 1, z: -3.2 }, across: 27 }))(w > 1.9 * h ? 10.8 : 12.4), marina: { from: { x: 49.8, y: 3.3, z: 9.5 }, at: { x: 45, y: 2.4, z: 6.4 }, across: 5, bare: true },
  other: (w, h) => tall(w, h) ? { from: { x: 23.2, y: 7, z: 20 }, at: { x: 23.8, y: 1.8, z: 4.6 }, across: 15.6 } : { from: { x: 18.2, y: 6, z: 18.2 }, at: { x: 25.4, y: 2.2, z: 4.6 }, across: 15 },
  /* hers: Marina on her suitcase, and behind her the train as the signal reads it: a, b, b */
  hers: { from: { x: 19.8, y: 3.4, z: 19.6 }, at: { x: 24.6, y: 2.3, z: 10 }, across: 8 },
  /* beside the paper: the drawing lies in the right half */
  paper: (w, h) => w > h ? { from: { x: 5, y: 17.6, z: 30.6 }, at: { x: 5, y: 1, z: 17.4 }, across: 32 } : { from: { x: 14, y: 20, z: 31 }, at: { x: 14, y: 1, z: 20 }, across: 15 }
};

/* ================ The way in ================ */
export function createEntry(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { ENTRY: T, CIRCLES, GOALS, IDLE, ROAD }, tell, act, lay, on, near, wrong, panel, button, row, word, busy, talking, keep, pause, sides } = ctx;
  const name = id => Object.keys(CIRCLES).find(k => CIRCLES[k] === D.words(id)) ?? null, id = called => D.find(CIRCLES[called]);
  const D = lay(createDiscs(game, placed(ENTRY, room.floors.signalIn), { y: 1, words: (at, { from, letter }) => CIRCLES[calls(name(from), letter)], on: { take: may, drop: may, lay: laid, final: ringed } }), 'entry');
  const aside = sides(P.granny.signalIn, { x: 13.6, y: 1, z: -10.8, yaw: -Math.PI / 2 }, [{ x: .2, z: -13.4 }, { x: 15.6, z: -13.4 }]);
  let told = false, said = null, thinks = false, help = null, mine = false, waited = 0;   /* told: he knows what is missing. said: the question that has been asked. thinks: somebody says what became of his arrow. help: after the third mistake she has said where it goes. mine: it is me who moves a ring, not he */

  /** What is there and what is missing, in names. */
  const now = () => asked({ missing: D.missing.filter(([p]) => D.laid.includes(p)).map(([p, l]) => [name(p), l]).filter(([p]) => p && p !== 'mess'), finals: D.finals.map(name) });
  const store = () => { keepText(mem, 'entry', D.text()); keep(); }, socket = ([p, l]) => ({ socket: [id(p), l] }), place = to => to === 'fresh' ? D.down[0] : id(to);
  /** One arrow is asked for at a time, and he can take that one and no other, anywhere on its circle: so the question, the goal, the wagon on its rails and the answer always speak of the letter that he holds. He lays it where
      he likes, or, once she has said where it goes, only there. A circle that is double stays double. */
  function may() {
    const { arrow, finals } = now(), free = told && !thinks && !comes.on && !mem.entered;
    D.may({ arrows: free && !!arrow && [[id(arrow[0]), arrow[1]]], to: arrow ? help && (help === 'fresh' ? D.down : [id(help)]) : D.laid.filter(q => !D.finals.includes(q)), centre: free && finals !== undefined ? 'final' : null });
    D.hint(!free || !arrow ? null : !D.held ? socket(arrow) : help && { state: place(help) }); asks();
  }
  /** The question stands there for as long as he thinks, and with an arrow in his beak the way to put it back. */
  const question = document.createElement('p'), back = button('Άκυρο', () => D.drop(), { key: 'KeyQ' }); question.className = 'piece asks';
  function asks() { const { arrow } = now(), text = told && !thinks && !busy() && arrow && on(D, .4) ? T.arrows[arrow.join(' ')].asks : null; if (!text) return panel(null); question.textContent = text; panel(`entry ${arrow} ${!!D.held}`, () => D.held ? row(question, back) : row(question)); }

  /** The next question: a wagon rolls past the drawing, and she asks whether it changes anything for those after it. */
  function next() {
    const s = now(), key = JSON.stringify(s);
    if (said === key) return;
    said = key; help = null;
    if (s.ready) return comes();
    may();
    if (s.arrow) { const [p, l] = s.arrow; D.lamp(id(p)); D.passes(l); tell('granny', T.arrows[s.arrow.join(' ')].say); }
    else if (!s.finals) tell('granny', T.finals.say);
  }
  function laid({ from, letter, to, fresh }) {
    if (thinks) return;
    const p = name(from), q = name(to), k = `${p} ${letter}`, Q = T.arrows[k], right = goes(p, letter), there = !fresh || D.laid.some(i => i !== to && name(i) === right), good = fresh ? !there : q === right;
    thinks = true; may();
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
    })().finally(() => { thinks = false; if (!now().arrow || good) said = null; may(); });
  }
  function ringed(at) {
    if (mine || thinks) return;
    const q = name(at), F = T.finals, then = f => { thinks = true; may(); f().finally(() => { thinks = false; may(); }); }, put = () => { mine = true; D.put('final', at); mine = false; };
    if (q === 'mess') return then(async () => { D.blame({ final: at }); const n = wrong('entry final'); D.light('no'); await tell('granny', n > 1 ? F.no : F.no[0]); D.blame(null); D.light(null); put(); });
    then(async () => { D.lamp(at); D.light('yes'); store(); const n = D.finals.length; await tell('granny', F.yes[n - 1]); D.light(null); if (n < 2) said = JSON.stringify(now()); });
  }

  /* ---------- The real train ---------- */
  /** Every wagon that passes the signal takes the lantern one step along the drawing, and its letter is on the tape, bright until the step is done. */
  let tape = null;
  const steps = async (letter, i, all) => { tape.set(all.slice(0, i + 1), i); D.passed = D.roll(letter); await D.passed; tape.at(i + 1); };
  function comes() {
    if (comes.on || mem.entered) return;
    comes.on = true; may(); D.close(true);
    act(GOALS.entry.comes, async s => {
      tape = word('', { name: 'Λέξη' });   /* it hangs there from the first wagon on: before that there is no word yet */
      D.lamp(id('clear')); D.light(null); room.signal('in', true); game.sound('signal', P.signal ?? { x: 25.5, z: 5.6 }); tell('lena', T.comes[0][1]);
      await ctx.ride('platform', { pass(l, i) { if (!i) panel('train', () => row(tape)); steps(l, i, 'bba'); } });
      await D.passed; D.light('yes'); tape.look('good'); game.sound('yes', { x: 14, z: -3 });
      mem.entered = true; store(); game.audio.layer('signal', 1, 4); game.won(['dfa-design', 'dfa-state-meaning'], { spot: 'signal', hard: Object.keys(mem.fails ?? {}).some(k => k.startsWith('entry')) ? 1 : 2 }); game.note('dfa-design');
      await s.wait(1); panel(null);
    }, VIEWS.comes).then(async () => {
      comes.on = false; D.light(null); D.lamp(null);
      room.train.off(WHO.marina); tell('marina', T.comes[1][1], { shows: [VIEWS.marina] }); tell('granny', T.comes[2][1]);
    });
  }

  return {
    goal: ({ touch }) => thinks ? null : GOAL.entry(mem, (s => ({ touch, here: on(D, 3), told, held: !!D.held, to: help, asks: s.arrow ?? null, doubles: s.finals ?? 0, mark: !told ? ['entry', { state: 'p0' }] : D.held ? help && ['entry', { state: place(help) }] : s.arrow ? ['entry', socket(s.arrow)] : null }))(now())),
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
      told = D.machine.moves.length > 0; hello.on = hello.said = told; D.close(!!id('mess'), { now: true }); may(); D.lamp(mem.entered ? null : 'p0');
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
  const aside = sides(P.granny.signalOut, { x: 20.8, y: 1, z: 19.4, yaw: -Math.PI / 2 }, [{ x: 6.2, z: 23.4 }, { x: 21.8, z: 23.4 }]);
  let X = null, made = null, thinks = false, mine = false, heard = {}, was = [], backs = false;   /* made: the text of the entry from which X was copied: his circles lie where he has put them there. was: the arrows ε that were missing when he took one. backs: it backs out, or they speak of it */
  const store = () => { keepText(mem, 'exit', X.text()); keep(); }, turned = () => X.turned.length, newcomer = () => X.start === 'fresh', laid = () => newcomer() ? 2 - X.missing.length : 0;

  function make() {
    const text = mem.entry?.text ?? WHOLE.entry;
    if (made === text && X) return;
    made = text;
    X = lay(createMany(game, placed(exitOf(text), room.floors.signalOut), { y: 1, yours: { finals: true }, on: { turn: rounds, away: () => says(T.from), start: () => says(T.start), take: hands, drop: hands, lay: started, final: ringed } }), 'exit');
    if (!mem.copied) X.blank();
  }
  const back = button('Άκυρο', () => X.drop(), { key: 'KeyQ' });
  function hands() { if (X.held) { was = X.missing.map(k => k[1]); panel('exit held', () => row(back)); } else panel(null); }
  /** One thing after the other, and only that answers his E on the drawing now: what he has done right stays. */
  const step = () => newcomer() ? laid() < 2 ? 'start' : 'single' : turned() < 2 ? 'turn' : X.gone.length ? 'begin' : 'away', NO = { turn: false, away: null, begin: false, arrows: false, centre: null, to: null }, left = () => TURNS.filter(([p, , q]) => !X.turned.some(t => t[0] === p && t[2] === q)),
    MAY = { turn: () => ({ turn: left() }), away: () => ({ away: ['mess'] }), begin: () => ({ begin: true }), start: () => ({ arrows: X.missing }), single: () => ({ centre: 'final', to: X.finals }) };
  function may() { X.may({ ...NO, ...!mem.copied || mem.out || thinks ? null : MAY[step()]() }); }
  const later = f => { thinks = true; may(); f().finally(() => { thinks = false; may(); }); };

  /** A copy with chalk, on this side of the line. */
  const copy = () => act(GOALS.exit.copy, async s => { game.sound('chalk', X.where({ state: 'clear' })); await X.draw(5, { fast: () => s.skipped }); did('copied'); store(); }, X).then(() => tell('granny', T.copied)).then(may);
  /** He has done one thing, and one sees it. Then she says why the next. */
  const says = lines => { store(); later(async () => { await pause(.8); await tell('granny', lines); }); };
  function rounds() { store(); if (turned() < 2) may(); else says(T.trap); }
  function started({ to, twice }) {
    const laying = was.find(l => !X.missing.some(k => k[1] === l));   /* both are written ε */
    if (to === 'fresh' || twice) return void later(async () => { wrong('exit start'); await tell('granny', twice ? T.twice : T.self); X.take('fresh', laying); if (!X.inside(h.x, h.z, 2)) X.drop(); });
    store(); hands(); if (laid() < 2) return may();
    later(async () => { X.hint({ state: 'clear' }); await tell('granny', T.ends); X.hint(null); });
  }
  function ringed(id) {
    if (mine) return;
    const put = () => { mine = true; X.put('final', id); mine = false; };
    if (id !== 'cargo') { wrong('exit final'); game.lost(['rewire-arrows'], { spot: 'signal-out' }); return later(async () => { await tell('granny', T.stays); put(); }); }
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
      v.look(r.yes ? 'good' : 'bad'); X.shine(r.way); await tell('granny', T.run.yes);
      X.shine(null); X.hint({ state: 'cargo', arrow: ['cargo', 'a'] }); await tell('granny', T.name); X.hint(null); panel(null);   /* it has its name while one looks at it */
      room.signal('out', true); game.sound('signal', { x: 25.5, z: 5.6 });
      mem.out = true; store(); game.won(['rewire-arrows', 'nfa-accepts'], { spot: 'signal-out' });
    }, X).then(() => { trial.on = false; may(); X.lamps(null); tell('driver', T.green, { shows: [views.driver] }); });
  }

  /* ---------- He sits down, and the train backs out ---------- */
  async function board() {
    if (mem.red) return void tell('driver', SWITCH.waits, { shows: [views.driver] });
    if (!await ctx.sit() || !await ctx.blow()) return;
    backs = true;
    act(GOALS.exit.ride, async s => {
      const D = things.entry, tape = word('', { name: 'Λέξη' }); let steps = Promise.resolve();
      game.shared.lit = { ...game.shared.lit, train: true }; game.audio.layer('train', 1, 3);
      D.lamp(D.find('Χωρίς φορτίο'));
      await ctx.ride('red', { pass(l, i) { if (!i) panel('red', () => row(tape)); tape.set('abb'.slice(0, i + 1), i); steps = steps.then(() => D.roll(l)).then(() => { tape.at(i + 1); if (l === 'b') { D.light('no'); tape.look('bad'); room.signal('out', false); game.sound('no', { x: 25.5, z: 5.6 }); game.audio.layer('train', 0, 2); } }); } });
      await steps; await s.wait(.8); panel(null);
    }, VIEWS.comes).then(async () => {
      if (!ctx.sits()) return void (backs = false);
      await tell(null, T.red, { shows: [views.driver], between(i) { if (i === T.red.length - 1) { backs = false; did('red'); } } });
      things.entry.light(null); things.entry.lamp(null); bench.may = true;
    });
  }

  return {
    goal: () => thinks || backs ? null : GOAL.exit(mem, !X ? {} : { sits: !!ctx.sits(), here: on(X, 1), step: step(), turned: turned(), started: laid(), mark: marks() }),
    talk: {
      granny() { tell('granny', !mem.red ? IDLE.train : !on(X, 1) ? IDLE.exit : !mem.copied ? IDLE.copy : { turn: IDLE.turn, away: T.trap, begin: T.from, start: IDLE.start, single: IDLE.single }[step()]); },
      marina() { if (!mem.out) return false; exam('marina', SEP25_1B, { ...MARINA_SHEET, award: 'sept-1b', seat: ctx.seat('marina'), skills: ['rewire-arrows', 'exam-regular-property'], view: VIEWS.paper, shows: [VIEWS.hers] }).then(ok => { if (ok) ctx.leaves('marina', [[27, 13], [34, 16.6], [40, 24], [40, 46]].map(([x, z]) => ({ x, z }))); }); }
    },
    people: () => ({ granny: mem.red ? aside() : 'beside' }),
    view: () => X && !mem.out && mem.red && on(X) ? X : null,
    board,
    spots: [
      { id: 'copy', get x() { return middle().x; }, get z() { return middle().z; }, w: 13, d: 10, reach: .3, verb: 'Αντίγραψε', title: 'Το πρώτο σχέδιο', when: () => !!mem.red && !mem.copied && !!X && !talking(), do: copy },
      ...[['clear', 'b'], ['cargo', 'a']].map(([q, l]) => ({ id: `exit-loop-${q}`, get x() { return X?.where({ plate: [q, l, q] })?.x ?? 1e6; }, get z() { return X?.where({ plate: [q, l, q] })?.z ?? 1e6; }, w: .8, d: .8, reach: 1, verb: 'Γύρνα το ανάποδα', title: `Βέλος ${l}`, when: () => !!mem.copied && !mem.out && !thinks && step() === 'turn', do: () => { tell('granny', T.loop); } }))
    ],
    update(dt, time, who, turn) {
      if (mem.entered && !busy()) make();
      if (mem.out && !heard.offer && !mem.sheets?.marina && !busy() && !talking() && near(WHO.marina, h, 8.5)) { heard.offer = true; tell('marina', T.offer, { shows: [VIEWS.hers] }); }   /* it is green, and the way goes on: then she calls him */
      if (!turn || !X || busy()) return;
      if (X.held && !X.inside(who.x, who.z, 3)) X.drop();
      if (!mem.red && !heard.whistle && !talking() && near(WHO.lena, h, 9)) { heard.whistle = true; tell('lena', T.whistle); }
      if (mem.red && !mem.copied && !heard.hello && X.inside(who.x, who.z, .6) && near(WHO.granny, h, 9) && near(WHO.marina, P.marina.signalOut, 1)) { heard.hello = true; tell(null, T.hello, { shows: [VIEWS.other, VIEWS.hers, things.entry] }); }   /* and what he copies: the first drawing */
      if (mem.copied && !mem.out && !thinks && !talking() && newcomer() && laid() > 1 && !X.finals.includes('cargo') && on(X, 1)) trial();   /* he went away in the middle of it */
      hands();
    },
    load() {
      heard = {}; thinks = backs = trial.on = false; if (!mem.entered) return;
      make(); if (mem.copied) X.load(mem.out && !/"begun":true/.test(mem.exit?.text ?? '') ? WHOLE.exit : mem.exit?.text ?? ''); else X.blank();
      X.lamps(null); X.light(null); X.shine(null); may();
    },
    get thinks() { return thinks || backs; }, begun: () => !!mem.copied && !mem.out, restart() { if (mem.out) return; X?.clear(); keepText(mem, 'exit', ''); }, stop() { X?.drop(); }
  };
  /** Where the arrow of the goal stands: the chalk, the arrow, the circle or the empty place it speaks of. */
  function marks() { const at = !mem.copied ? { state: 'clear' } : { turn: { plate: left()[0] }, away: { state: 'mess' }, begin: { state: 'fresh' }, start: X.held ? null : { socket: X.missing[0] } }[step()]; return at ? ['exit', at] : null; }
  function middle() { const f = room.floors.signalOut; return { x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 }; }
}
