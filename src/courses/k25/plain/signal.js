/* Both finished drawings release the camera on walking off. Lights and views return with the unread words. The exit trial rebuilds its lanterns by running abb.
   The signal of the station (docs/places/plain.md, 2, lines 2 and 4). Two stations of the way, each as the header of index.js has them.

   createEntry   which trains come in. First he is the signal himself: at the lever beside the board he says ΝΑΙ or ΟΧΙ to five small trains, the last two as the signal sees them, wagon by wagon. What he has
                 answered hangs under the two lamps. Then the drawing: one circle lies there. A small wagon rolls past, and the card asks the same every time: does anything change from here on? If not, the
                 arrow goes back to the same circle. If so, to another that fits, or to an empty place, and there a new one comes up. When all of it lies there the real train comes in, and every wagon of it
                 takes the lantern one step.
   createExit    Lena throws him her whistle once (whistle.js), he sits down in the train and blows the whistle, it backs out, and the same lantern falls into «Λάθος σειρά»: red. On the other side of the line he copies the first drawing and turns it
                 round with his own hands, one thing after each line: two arrows, the trap out, a new circle in, its two arrows ε, one ring less. Two lanterns read abb on it. Then it is green, and
                 Marina has a paper about just that. A later explanation can light the lanterns without running the trial.

   What lies there is told in names (play.js): clear cargo mess, and at the exit fresh. At the entry a circle has its name from the first arrow that led to it, wherever he has put it. */
import { createDiscs } from '../land/discs.js';
import { ENTRY, TURNS, exitOf, placed } from '../land/floor-plain.js';
import { createMany } from '../land/many.js';
import { GOAL, TRAINS, WHOLE, calls, entry as asked, goes, keepText, lets } from './play.js';
import { SEP25_1B } from './papers.js';

/* ---------- Pictures ---------- */
/* judge: the small line with its board and the lever, and behind it the word of the train that waits. comes: the drawing with the signal and the line behind it, while it rolls in or out. Held upright a phone looks along the diagonal, from the last circle to the signal: so they lie over each
   other and not beside each other, twice as large, and the wagon is in the picture before the lantern moves for it. On its side the last circle is clear of the thumb. The upper arm, the one that has just turned green, is below the line of the goal. marina: she gets off. other: from the south side, abb, with the mast of the signal between two letters */
const tall = (w, h) => w <= h; export const VIEWS = {
  judge: (w, h) => (x => ({ from: { x, y: 14.2, z: -12.8 }, at: { x, y: 1, z: .7 }, across: tall(w, h) ? 21 : 19 }))(tall(w, h) ? 7.3 : 6.3),
  comes: (w, h) => tall(w, h) ? { from: { x: -1.8, y: 6.6, z: -14.5 }, at: { x: 4.1, y: 1, z: -9.55 }, across: 8.8 } : (x => ({ from: { x, y: 13.6, z: -19.4 }, at: { x, y: 2.2, z: -3.2 }, across: 29 }))(w > 1.9 * h ? 10.8 : 12.4), marina: { from: { x: 49.8, y: 3.3, z: 9.5 }, at: { x: 45, y: 2.4, z: 6.4 }, across: 5, bare: true },
  other: (w, h) => tall(w, h) ? { from: { x: 23.2, y: 7, z: 20 }, at: { x: 23.8, y: 1.8, z: 4.6 }, across: 15.6 } : { from: { x: 18.2, y: 6, z: 18.2 }, at: { x: 25.4, y: 2.2, z: 4.6 }, across: 15 },
  /* hers: Marina on her suitcase, and behind her the train as the signal reads it: a, b, b */
  hers: { from: { x: 19.8, y: 3.4, z: 19.6 }, at: { x: 24.6, y: 2.3, z: 10 }, across: 8 },
  /* beside the paper: the drawing lies in the right half */
  paper: (w, h) => w > h ? { from: { x: 5, y: 17.6, z: 30.6 }, at: { x: 5, y: 1, z: 17.4 }, across: 32 } : { from: { x: 14, y: 20, z: 31 }, at: { x: 14, y: 1, z: 20 }, across: 15 }
};

/* ================ The way in ================ */
export function createEntry(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { ENTRY: T, CIRCLES, GOALS, IDLE, ROAD }, tell, act, lay, on, near, wrong, panel, button, row, word, busy, talking, keep, pause, sides } = ctx, J = T.judge;
  const { lessons } = ctx;
  lessons.add('granny', { judge: J.over, entry: k => T.arrows[k]?.yes, trap: T.trap, ring: q => T.finals.yes[q], complete: [T.comes.parts.complete] });
  const name = id => Object.keys(CIRCLES).find(k => CIRCLES[k] === D.words(id)) ?? null, id = called => D.find(CIRCLES[called]);
  const D = lay(createDiscs(game, placed(ENTRY, room.floors.signalIn), { y: 1, words: (at, { from, letter }) => CIRCLES[calls(name(from), letter)], on: { take: may, drop: may, lay: laid, final: ringed } }), 'entry');
  const aside = sides(P.granny.signalIn, { x: 14.9, y: 1, z: -6.5, yaw: -Math.PI / 2 }, () => D);
  let told = false, said = null, thinks = false, help = null, mine = false, waited = 0;   /* told: he knows what is missing. said: the question that has been asked. thinks: somebody says what became of his arrow. help: after the third mistake she has said where it goes. mine: it is me who moves a ring, not he */

  lessons.add(null, { platform: T.hello });
  lessons.add('granny', { doubles: T.finals.say, arrows: T.first });
  lessons.moment('platform entry judge arrows trap ring doubles complete', { place: () => ({ x: 14, y: 1, z: -8.5, yaw: -Math.PI / 2 }) });
  lessons.moment('complete', { place: () => P.lever, before() { ctx.beside(); } });
  lessons.moment('platform', { once: true, views: { crane: room.views.crane, lever: room.views.lever } });
  lessons.moment('arrows', {
    once: true, view: D, before() { D.lamp('p0'); },
    between(key) { D.hint(key === 'other' ? { states: D.down } : null); },
    finish() { told = true; may(); }
  });
  lessons.moment('doubles', { once: true, view: D, before: () => may(), finish: () => may() });
  lessons.moment('entry', { view: D, before(k) { D.lamp(id(goes(...k.split(' ')))); } });
  lessons.moment('trap', { view: D, before() { D.lamp(id('mess')); } });
  lessons.moment('ring', { view: D, before(q) { D.lamp(id(q)); D.light('yes'); }, finish() { D.light(null); } });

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
  /** The first time: he stands on the circle, a wagon has gone by and the card asks. Then she says where an arrow can go, and with that he may take it. */
  function first() {
    const [p, l] = now().arrow; hello.first = true; said = JSON.stringify(now()); D.lamp(id(p)); D.passes(l);
    lessons.say('arrows');
  }
  /** The question stands there for as long as he thinks, and with an arrow in his beak the way to put it back. */
  const question = document.createElement('p'), back = button('Άκυρο', () => D.drop(), { key: 'KeyQ' }); question.className = 'piece asks';
  function asks() { const { arrow } = now(), text = (told || hello.first) && !thinks && !busy() && arrow && on(D, .4) ? T.arrows[arrow.join(' ')].asks : null; if (!text) return panel(null); question.textContent = text; panel(`entry ${arrow} ${!!D.held}`, () => D.held ? row(question, back) : row(question)); }

  /** The next question: a wagon rolls past the drawing, and the card asks whether it changes anything from here on. */
  function next() {
    const s = now(), key = JSON.stringify(s);
    if (said === key) return;
    said = key; help = null;
    if (s.ready) return comes();
    may();
    if (s.arrow) { const [p, l] = s.arrow; D.lamp(id(p)); D.passes(l); }
    else if (!s.finals) lessons.say('doubles');
  }
  function laid({ from, letter, to, fresh }) {
    if (thinks) return;
    const p = name(from), q = name(to), k = `${p} ${letter}`, Q = T.arrows[k], right = goes(p, letter), there = !fresh || D.laid.some(i => i !== to && name(i) === right), good = fresh ? !there : q === right;
    thinks = true; may();
    if (good) { store(); lessons.owe('entry:' + k, ...fresh && q === 'mess' ? ['trap'] : []); }
    D.passes(letter);
    (async () => {
      D.lamp(from); await pause(.15); await D.roll(letter);
      if (good) {
        await lessons.read('entry:' + k);
        if (fresh && q === 'mess') { for (const l of ['a', 'b']) { D.write(to, l, to); await pause(.5); } store(); D.close(true); await lessons.read('trap'); }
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
    then(async () => { store(); const n = D.finals.length; await lessons.say('ring:' + q); if (n < 2) said = JSON.stringify(now()); });
  }

  /* ---------- He is the signal himself ---------- */
  /* small: the train he answers for: { i, w: its word, by: it goes past wagon by wagon, there: it stands there or has gone by, and he may answer }. known: he has seen this one before, so nothing is spelt out again.
     only: the third time she has said which button it is. asking: the buttons hang there, and their keys are his. doing: something rolls */
  let small = null, known = -1, only = null, asking = false, doing = false, eyed = false, since = 0;   /* since: when he was asked. The E that hurried the train on is not yet his answer: GUARD, as at a paper of the exam */
  const GUARD = .45;
  const judged = () => mem.judged ?? 0, atLever = () => near(h, P.lever, small ? 1.9 : 1.15) || near(h, P.handle, 1.15), card = word('\u00a0', { name: 'Λέξη' }), note = document.createElement('small'), GONE = '\u00a0';
  const says = y => button(y ? J.yes : J.no, () => answers(y), { key: y ? 'KeyE' : 'KeyQ' }), yes = says(true), no = says(false), more = button(J.more, () => again(), { key: 'KeyT' }); delete no.dataset.key;   /* otherwise ui.js would put it over the right thumb, far from the other */
  /* The word, and right under it in small letters what the empty one is called. */
  const both = document.createElement('div'); both.className = 'spelt'; both.append(card, note); note.className = 'piece'; both.style.cssText = 'position:relative'; note.style.cssText = 'position:absolute;top:calc(100% + .3rem);left:0;padding:.2rem .6rem .3rem;font:600 1rem/1.2 Commissioner,system-ui,sans-serif;white-space:nowrap';
  /** What stands on the card. '': the engine alone, and then it says what that is called. */
  const spells = (w, at = null, look = '') => { card.set(w, at); card.look(look); note.textContent = J.empty; note.style.display = w === '' ? '' : 'none'; }, hangs = () => panel('small', () => row(both));
  function rests() { if (asking) { asking = false; game.keys(null); } panel(null); }
  function asksHim() {
    if (asking) return;
    const key = f => () => talking() ? false : void f(); asking = true; since = game.time; yes.disabled = only === 'no'; no.disabled = only === 'yes';
    panel(`small ${small.i} ${only}`, () => row(both, yes, no, ...small.by ? [more] : [])); game.keys({ KeyE: key(() => answers(true)), Enter: key(() => answers(true)), KeyQ: key(() => answers(false)), ...small.by && { KeyT: key(again) } });
  }
  /** The next small train comes. The first three stop, and their word is written letter by letter from the engine back, each with its wagon lit. The others go past the board as the signal sees them, and he looks from close by. */
  async function brings() {
    const i = judged(), w = TRAINS[i], by = i > 2, first = known !== i; small = { i, w, by, there: false }; doing = true; if (first) only = null;
    try {
      if (by && !eyed) { eyed = true; spells(GONE); for (let t = 0; t < 4 && !near(WHO.granny, h, 6); t += .2) await pause(.2); await tell('granny', J.eye); }   /* whoever comes back in the middle is at the lever before her */
      await act(by ? GOALS.entry.eye : GOALS.entry.judge(i + 1), async s => {
        const fast = () => s.skipped; spells(GONE); hangs();
        if (by) { D.goes(false); await s.wait(.9); await D.train(w, { eye: P.eye, fast, each: l => spells(l ?? GONE) }); return; }
        await D.train(w, { fast }); if (!small) return; if (first && !i) tell('granny', J.letters);
        if (first) for (let k = 0; k < w.length; k++) { D.lights(k); spells(w.slice(0, k + 1), k); game.sound(w[k], { x: 8, z: 1, gain: .6 }); await s.wait(.5); }
        D.lights(null); spells(w);
      }, by ? room.views.eye : VIEWS.judge);
      small.there = true; known = i;
    } finally { doing = false; }
  }
  /** Once more past the board, as often as he likes. */
  function again() { if (!asking || doing) return; rests(); brings(); }
  /** What he has said happens, right or wrong: the lever, the lamp, the train. When it was wrong the lamp is out before anybody speaks, the wagon that is to blame is red, and the same train comes again.
      small is gone: he has left in the middle of it, and what still rolled has been cleared away (load()). Then nothing of it goes on. */
  async function answers(y) {
    if (!asking || doing || game.time - since < GUARD || (only && only !== (y ? 'yes' : 'no'))) return;
    const { i, w, by } = small, side = y ? 'yes' : 'no', right = lets(w) === y; rests(); doing = true;
    try {
      await act(GOALS.entry.judge(i + 1), async s => {
        const fast = () => s.skipped; spells(by ? GONE : w); hangs(); room.lever('entry', side); game.sound('lever', P.lever); await s.wait(.3); D.light(side);
        if (right) {
          mem.judged = i + 1; if (mem.judged === TRAINS.length) lessons.owe('judge'); else keep();
          game.sound(side, P.lever); spells(w, null, 'good'); D.hang(w, side); if (by) await s.wait(1.3); else await D.goes(y, { fast });
        } else {
          if (by) await s.wait(.5); else await D.goes(y, { far: false, fast }); if (!small) return; D.light(null); room.lever('entry', null); if (by || !y) await D.train(w, { fast }); if (!small) return;   /* gone back a little its last wagon is behind the board, and just that one Lena speaks of */
          const at = lets(w) ? null : w.indexOf('ab') + 1; D.blames(at); spells(w, at, 'bad'); const n = wrong(`judge ${i}`), it = lets(w) ? 'yes' : 'no';
          await tell('lena', [J.wrong[w], ...n === 2 ? [['granny', J.look]] : n > 2 ? [['granny', J.together[it]]] : []]); if (n > 2) only = it;
          D.blames(null);
        }
        D.light(null); room.lever('entry', null); panel(null);
      }, VIEWS.judge);
      small = null; if (right) only = null; if (right && i === TRAINS.length - 1) await lessons.read('judge');
    } finally { doing = false; }
  }
  /** He stands at the lever, or he has gone away from it: then the small train waits. */
  function judges() {
    if (doing || busy()) return;
    if (!atLever()) { if (asking) rests(); return; }
    if (small?.there) { if (!talking()) asksHim(); } else if (!talking()) brings();
  }

  /* ---------- The real train ---------- */
  /** Every wagon that passes the signal takes the lantern one step along the drawing, and its letter is on the tape, bright until the step is done. */
  let tape = null;
  const steps = async (letter, i, all) => { tape.set(all.slice(0, i + 1), i); D.passed = D.roll(letter); await D.passed; tape.at(i + 1); };
  function comes() {
    if (comes.on || mem.entered) return;
    const run = comes.on = {}; may(); D.close(true);
    act(null, async s => {
      D.train(null);
      tape = word('', { name: 'Λέξη' });   /* it hangs there from the first wagon on: before that there is no word yet */
      D.lamp(id('clear')); D.light(null); room.signal('in', true); game.sound('signal', P.signal ?? { x: 25.5, z: 5.6 }); tell('lena', T.comes.parts.green[1]);
      await ctx.ride('platform', { pass(l, i) { if (!i) panel('train', () => row(tape)); steps(l, i, 'bba'); } });
      await D.passed; if (comes.on !== run) return;   /* he has left while it came: when he is back it stands outside again, and comes once more */
      D.light('yes'); tape.look('good'); game.sound('yes', { x: 14, z: -3 });
      mem.entered = true; store(); lessons.owe('complete', 'call'); game.audio.layer('signal', 1, 4); game.won(['dfa-design', 'dfa-state-meaning'], { spot: 'signal', hard: Object.keys(mem.fails ?? {}).some(k => k.startsWith('entry')) ? 1 : 2 }); game.note('dfa-design');
      await s.wait(1); panel(null);
      /* Queue the passenger before releasing the station, or Lena can call ahead of her on the next frame. */
      comes.on = false; D.light(null); D.lamp(null);
      room.train.off(WHO.marina); room.suitcase?.('platform'); tell('marina', T.comes.parts.passenger[1], { shows: [VIEWS.marina] }); lessons.read('complete');
    }, VIEWS.comes);
  }

  const examples = [...TRAINS, 'ba', 'abb', 'bbb']; let sample = 0;
  let sampling = null;
  function send(onFloor = false) {
    const run = sampling = { onFloor };
    const w = examples[sample++ % examples.length], yes = lets(w);
    act(null, async s => {
      D.light(null); D.lamp('p0'); spells(w ? GONE : ''); hangs();
      let rolling;
      await D.train(w, { slow: true, each(l, i) { if (l) { spells(w.slice(0, i + 1), i); rolling = D.roll(l); } } });
      await rolling; if (sampling !== run) return; D.light(yes ? 'yes' : 'no'); spells(w, null, yes ? 'good' : 'bad');
      await D.goes(yes); if (sampling === run) { sampling = null; panel(null); }
    }, D);
  }
  const ready = () => mem.entered && !room.train.moving && !talking();
  return {
    spots: [
      { id: 'lever', ...P.handle, d: 1.4, reach: 1.3, verb: 'Στείλε μικρό τρένο', title: 'Μοχλός', when: ready, do: () => send() },
      { id: 'entry-test', get x() { return h.x; }, get z() { return h.z; }, reach: 1, verb: 'Στείλε μικρό τρένο', title: 'Σχέδιο του σήματος', when: () => ready() && !!D.over, do: () => send(true) }
    ],
    goal: ({ touch }) => comes.on ? GOALS.entry.comes : told && now().ready ? false : thinks || doing ? null : GOAL.entry(mem, (s => ({ touch, here: hello.said && on(D, 3), small: judged() > 4 ? null : small && atLever() ? judged() + 1 : 0, told, held: !!D.held, to: help, asks: s.arrow ?? null, doubles: s.finals ?? 0, mark: !told ? ['entry', { state: 'p0' }] : D.held ? help && ['entry', { state: place(help) }] : s.arrow ? ['entry', socket(s.arrow)] : null }))(now())),
    talk: {
      granny() { const s = now(); tell('granny', !on(D, 3) ? IDLE.toEntry : judged() < 5 ? small ? IDLE.judge : IDLE.lever : !told ? IDLE.first : s.arrow ? T.arrows[s.arrow.join(' ')].asks : IDLE.finals); },
      lena() { const here = on(D, 4); tell('lena', here ? T.hello.parts.crane[1] : ROAD.again, { shows: [here ? room.views.crane : null] }); }
    },
    people: () => ({ granny: aside(), lena: P.lena.signal }),
    view: () => judged() < 5 && hello.said && (doing || atLever()) ? VIEWS.judge : on(D) ? D : null, needs: () => judged() < 5 && !!doing,
    update(dt, time, who, turn) {
      if (sampling && !(sampling.onFloor ? on(D) : atLever())) {
        sampling = null; D.train(null); D.hurry(); D.lamp(null); D.light(null); panel(null);
      }
      if (!turn || busy()) return;
      if (D.held && !D.inside(who.x, who.z, 3)) D.drop();   /* an arrow does not leave its machine */
      const here = D.inside(who.x, who.z, 3.5), close = near(WHO.lena, h, 9) && near(WHO.granny, h, 9);
      waited = here ? waited + dt : 0;
      if (!hello.on && !talking() && !told && here && (close || waited > 5)) { hello.on = true; lessons.say('platform').then(() => { hello.said = true; }); }
      if (hello.said && judged() < 5) return void judges();
      if (hello.said && !told && !hello.first && !doing && !talking() && D.over === 'p0') first();
      if (told && !thinks && !talking() && (here || now().ready)) next();
      if (!busy()) asks();
    },
    load() {
      sampling = null; sample = 0; hello.on = hello.said = hello.first = comes.on = thinks = false; said = help = null; waited = 0;
      D.load(mem.entered && !whole() ? WHOLE.entry : mem.entry?.text ?? ''); D.blame(null); D.hint(null); D.light(null);
      /* He may have left on the fourth answer, before the two automatic loops. */
      const trap = id('mess');
      if (trap && D.missing.some(([q]) => q === trap)) { for (const [q, l] of D.missing) if (q === trap) D.write(q, l, q); store(); }
      small = only = null; known = -1; asking = doing = eyed = false; D.train(null); room.lever('entry', null);
      told = D.machine.moves.length > 0 || lessons.heard('arrows'); if (told) mem.judged = 5;   /* whoever has laid an arrow has no more to do with the small trains */
      hello.on = hello.said = told || judged() > 0 || lessons.heard('platform'); D.hang(null); for (const w of TRAINS.slice(0, judged())) D.hang(w, lets(w) ? 'yes' : 'no');
      D.close(!!id('mess'), { now: true }); may(); D.lamp(mem.entered ? null : 'p0');
    },
    get thinks() { return thinks || doing; }, begun: () => !mem.entered && D.machine.moves.length > 0, restart() { lessons.forget('entry trap ring doubles arrows'); D.clear(); keepText(mem, 'entry', ''); }, stop() { if (asking) rests(); D.drop(); },
    probe: { get small() { return small && { ...small, asking, only }; }, get card() { return card; }, answers, again }
  };
  function hello() {}
  /** Is what he has built all of it? */
  function whole() { let t = null; try { t = JSON.parse(mem.entry?.text); } catch { /* nothing yet */ } return t?.moves?.length === 6 && t.finals?.length === 2; }
}

/* ================ The way out ================ */
export function createExit(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: { EXIT: T, GOALS, IDLE, MARINA_SHEET, SWITCH }, tell, act, exam, lay, on, near, wrong, panel, button, row, word, busy, talking, keep, pause, things, bench, sides, views } = ctx;
  const aside = sides(P.granny.signalOut, { x: 21, y: 1, z: 17, yaw: -Math.PI / 2 }, () => X);
  const { lessons } = ctx;
  lessons.add('granny', { red: T.red, copy: T.copied, reverse: T.trap, from: T.from, start: T.start,
    ends: T.ends, trial: T.trial, split: T.run.two, out: T.run.a, yes: T.run.yes, name: T.name });
  lessons.add(null, { backwards: T.hello });
  lessons.add('marina', { offer: T.offer });
  lessons.moment('backwards copy reverse from start ends trial split out yes name', { place: () => ({ x: 18, y: 1, z: 18, yaw: -Math.PI / 2 }) });
  lessons.moment('backwards', { once: true, views: { train: VIEWS.other, reverse: VIEWS.hers, copy: things.entry } });
  lessons.moment('offer', { once: true, view: VIEWS.hers, near: () => near(WHO.marina, h, 8.5) });
  lessons.moment('red', { view: views.driver,
    place: () => ({ x: room.train.STANDS.red + 3, z: 8.2, y: 1.2, yaw: Math.PI }) });
  lessons.moment('copy reverse from start ends', { picture: () => X });
  lessons.moment('ends', { before() { X.hint({ state: 'clear' }); }, finish() { X.hint(null); } });
  let X = null, made = null, thinks = false, mine = false, heard = {}, was = [], backs = false;   /* made: the text of the entry from which X was copied: his circles lie where he has put them there. was: the arrows ε that were missing when he took one. backs: it backs out, or they speak of it */
  const store = () => { keepText(mem, 'exit', X.text()); keep(); }, turned = () => X.turned.length, newcomer = () => X.start === 'fresh', laid = () => newcomer() ? 2 - X.missing.length : 0;

  function make() {
    const text = mem.entry?.text ?? WHOLE.entry;
    if (made === text && X) return;
    made = text;
    X = lay(createMany(game, placed(exitOf(text), room.floors.signalOut), { y: 1, yours: { finals: true }, on: { turn: rounds, away: () => says('from'), start: () => says('start'), take: hands, drop: hands, lay: started, final: ringed } }), 'exit');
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
  const copy = () => act(GOALS.exit.copy, async s => { game.sound('chalk', X.where({ state: 'clear' })); await X.draw(5, { fast: () => s.skipped }); await s.wait(0); mem.copied = true; store(); lessons.owe('copy'); }, X).then(() => lessons.read('copy')).then(may);
  /** He has done one thing, and one sees it. Then she says why the next. */
  const says = id => { store(); lessons.owe(id); later(async () => { await pause(.8); await lessons.read(id); }); };
  function rounds() { store(); if (turned() < 2) may(); else says('reverse'); }
  function started({ to, twice }) {
    const laying = was.find(l => !X.missing.some(k => k[1] === l));   /* both are written ε */
    if (to === 'fresh' || twice) return void later(async () => { wrong('exit start'); await tell('granny', twice ? T.twice : T.self); X.take('fresh', laying); if (!X.inside(h.x, h.z, 2)) X.drop(); });
    store(); hands(); if (laid() < 2) return may();
    later(async () => { await lessons.say('ends'); });
  }
  function ringed(id) {
    if (mine) return;
    const put = () => { mine = true; X.put('final', id); mine = false; };
    if (id !== 'cargo') { wrong('exit final'); game.lost(['rewire-arrows'], { spot: 'signal-out' }); return later(async () => { await tell('granny', T.stays); put(); }); }
    trial();
  }
  /** abb, letter by letter: two arrows ε, so two lanterns. */
  const demonstration = 'trial split out yes name';
  /* The trial runs once. A later conversation may light the lanterns but cannot
     start a second trial, change the signal or take charge of the drawing. */
  for (const [id, lights] of Object.entries({ trial: [], split: ['clear', 'cargo'], out: ['cargo'], yes: ['clear'], name: ['clear'] }))
    lessons.moment(id, { picture: () => X, before() { if (!trial.on) X.lamps(lights); }, finish() { if (!trial.on) X.lamps(null); } });
  function trial() {
    if (trial.on || mem.out) return;
    mem.out = true; lessons.forget('red'); store(); lessons.owe(...demonstration.split(' ')); game.won(['rewire-arrows', 'nfa-accepts'], { spot: 'signal-out' });
    demonstrate();
  }
  function demonstrate() {
    const run = trial.on = {}; may(); room.signal('out', false);
    return act(GOALS.exit.trial, async s => {
      const v = word('abb', { at: 0, name: 'Λέξη' }), fast = () => s.skipped; panel('trial', () => row(v));
      const caption = id => trial.on === run && lessons.read(id);
      await caption('trial');
      const r = await X.run('abb', { fast, split: () => caption('split'), out: ({ i }) => !i && caption('out'), each: (l, i) => { v.at(i + 1); } });
      if (trial.on !== run) return;
      v.look(r.yes ? 'good' : 'bad'); X.shine(r.way); await lessons.read('yes');
      X.shine(null); X.hint({ state: 'cargo', arrow: ['cargo', 'a'] }); await lessons.read('name'); X.hint(null); panel(null);   /* it has its name while one looks at it */
      room.signal('out', true); game.sound('signal', { x: 25.5, z: 5.6 });
    }, X).then(() => { if (trial.on !== run) return; trial.on = false; may(); X.lamps(null); tell('driver', T.green, { shows: [views.driver] }); });
  }

  /* ---------- He sits down, and the train backs out ---------- */
  async function board() {
    if (mem.red) return void tell('driver', SWITCH.waits, { shows: [views.driver] });
    if (!ctx.shared.whistle) return whistle();
    if (!await ctx.sit() || !await ctx.blow()) return;
    backs = true;
    act(GOALS.exit.ride, async s => {
      const D = things.entry, tape = word('', { name: 'Λέξη' }); let steps = Promise.resolve();
      game.shared.lit = { ...game.shared.lit, train: true }; game.audio.layer('train', 1, 3);
      D.lamp(D.find('Χωρίς φορτίο'));
      await ctx.ride('red', { pass(l, i) { if (!i) panel('red', () => row(tape)); tape.set('abb'.slice(0, i + 1), i); steps = steps.then(() => D.roll(l)).then(() => { tape.at(i + 1); if (l === 'b') { D.light('no'); tape.look('bad'); room.signal('out', false); game.sound('no', { x: 25.5, z: 5.6 }); game.audio.layer('train', 0, 2); } }); } });
      await steps; if (!ctx.sits()) return; mem.red = true; lessons.owe('red'); await s.wait(.8); panel(null);
    }, VIEWS.comes).then(async () => {
      if (!ctx.sits()) return void (backs = false);
      await lessons.read('red'); backs = false;
      things.entry.light(null); things.entry.lamp(null); bench.may = true;
    });
  }

  /* When the plate has just gone up she calls from the door at once. On a return visit she waits for him there. */
  function whistle() { heard.whistle = true; return ctx.gift.give(); }
  const samples = ['abb', 'ba', 'aab', 'bab']; let sample = 0, sampling = false;
  const bye = () => ctx.leaves('marina', [[27, 13], [34, 16.6], [40, 24], [40, 46]].map(([x, z]) => ({ x, z })));
  return {
    whistle, bye,
    goal: () => thinks || backs ? null : GOAL.exit(mem, !X ? {} : { sits: !!ctx.sits(), here: on(X, 1), step: step(), turned: turned(), started: laid(), mark: marks() }),
    talk: {
      granny() { tell('granny', !mem.red ? IDLE.train : !on(X, 1) ? IDLE.exit : !mem.copied ? IDLE.copy : { turn: IDLE.turn, away: T.trap, begin: T.from, start: IDLE.start, single: IDLE.single }[step()]); },
      marina() { if (!mem.out) return false; exam('marina', SEP25_1B, { ...MARINA_SHEET, award: 'sept-1b', seat: ctx.seat('marina'), skills: ['rewire-arrows', 'exam-regular-property'], view: VIEWS.paper, shows: [VIEWS.hers] }).then(ok => { if (ok) bye(); }); }
    },
    people: () => ({ granny: mem.red ? aside() : 'beside' }),
    view: () => X && !mem.out && mem.red && on(X) ? X : null,
    board,
    spots: [
      { id: 'exit-test', get x() { return h.x; }, get z() { return h.z; }, reach: 1, verb: () => 'Δοκίμασε το ' + samples[sample], title: 'Το δεύτερο σχέδιο',
        when: () => mem.out && !room.train.moving && !talking() && !!X?.over,
        do() { const w = samples[sample]; sample = (sample + 1) % samples.length; sampling = true; act(null, () => X.run(w), X).then(() => { sampling = false; }); } },
      { id: 'copy', get x() { return middle().x; }, get z() { return middle().z; }, w: 13, d: 10, reach: .3, verb: 'Αντίγραψε', title: 'Το πρώτο σχέδιο', when: () => !!mem.red && !mem.copied && !!X && !talking(), do: copy },
      ...[['clear', 'b'], ['cargo', 'a']].map(([q, l]) => ({ id: `exit-loop-${q}`, get x() { return X?.where({ plate: [q, l, q] })?.x ?? 1e6; }, get z() { return X?.where({ plate: [q, l, q] })?.z ?? 1e6; }, w: .8, d: .8, reach: 1, verb: 'Γύρνα το ανάποδα', title: `Βέλος ${l}`, when: () => !!mem.copied && !mem.out && !thinks && step() === 'turn', do: () => { tell('granny', T.loop); } }))
    ],
    update(dt, time, who, turn) {
      if (sampling && !on(X)) { sampling = false; X.rest(); }
      if (mem.entered && !busy()) make();
      if (mem.out && !lessons.heard('offer') && !mem.sheets?.marina && !busy() && !talking() && near(WHO.marina, h, 8.5)) { lessons.say('offer'); }   /* it is green, and the way goes on: then she calls him */
      if (!turn || !X || busy()) return;
      if (X.held && !X.inside(who.x, who.z, 3)) X.drop();
      if (!mem.red && !ctx.shared.whistle && !heard.whistle && !talking() && near(WHO.lena, h, 9)) whistle();
      if (mem.red && !mem.copied && !talking() && !lessons.heard('backwards') && X.inside(who.x, who.z, .6) && near(WHO.granny, aside(), 2) && near(WHO.marina, P.marina.signalOut, 1)) { lessons.say('backwards'); }   /* and what he copies: the first drawing */
      if (mem.copied && !mem.out && !thinks && !talking() && newcomer() && laid() > 1 && !X.finals.includes('cargo') && on(X, 1)) trial();   /* he went away in the middle of it */
      if (X.held) hands();   /* the panel at the other end of the station belongs to the desk */
    },
    load() {
      if (mem.out) lessons.forget('red');   /* an older save may still report the red signal */
      if (mem.red && !ctx.shared.whistle) { ctx.shared.whistle = true; keep(); }
      ctx.gift?.wear();
      sampling = false; sample = 0; heard = {}; thinks = backs = trial.on = false; if (!mem.entered) return;
      make(); if (mem.copied) X.load(mem.out && !/"begun":true/.test(mem.exit?.text ?? '') ? WHOLE.exit : mem.exit?.text ?? ''); else X.blank();
      X.lamps(null); X.light(null); X.shine(null); may();
    },
    get thinks() { return thinks || backs; }, begun: () => !!mem.copied && !mem.out, restart() { if (mem.out) return; lessons.forget('copy reverse from start ends'); X?.clear(); keepText(mem, 'exit', ''); }, stop() { X?.drop(); }
  };
  /** Where the arrow of the goal stands: the chalk, the arrow, the circle or the empty place it speaks of. */
  function marks() { const at = !mem.copied ? { state: 'clear' } : { turn: { plate: left()[0] }, away: { state: 'mess' }, begin: { state: 'fresh' }, start: X.held ? null : { socket: X.missing[0] } }[step()]; return at ? ['exit', at] : null; }
  function middle() { const f = room.floors.signalOut; return { x: (f.x0 + f.x1) / 2, z: (f.z0 + f.z1) / 2 }; }
}
