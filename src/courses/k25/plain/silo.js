/* The silo (docs/places/plain.md, 2, line 6; every word: docs/script-plain.md). A machine counts sacks with circles: with a one comes down the chute onto the ramp, with b one goes into the wagon. The
   circle says how many it believes lie on the ramp, and the ramp shows how many there are. He looks for a word where the two part, gives the machine a circle more, and fools it again: however many
   circles it has, there is one sack more. That is the letter he writes then, and Tasos counts the last five with pebbles, which need no circles.
   The saved word restores the verdict, lamp, sacks and chalk after a trip to class. Once loaded the counter is his to try without Tasos.
   The machine is land/counter.js, what there is to know without a picture silo-count.js, the ramp and the box with the pebbles are the room's. A station as the header of index.js has them.

   How it goes, and all of it follows from mem: the train has come and the machine loads it by itself, wrongly · Tasos says so (atStop, tasos 1) · any word he likes, ended by himself, until it is
   fooled (fooled 1) · a circle more (upto) · fooled again (fooled 2) · Tasos asks for the letter (tasos 2) · the lantern goes round as often as he sends it (round: round.js), and he writes it (letter) ·
   each pebble (mem.pebbles), and the last (loaded, shared.lit.mills): Tasos goes to open the mills, and the train may leave. The verdict and the unread lesson are kept separately. In the empty box lies a paper for whoever wants it (sheets.tasos) */
import { createCounter, count as result } from '../land/counter.js';
import { COUNTER, placed } from '../land/floor-plain.js';
import { LETTER, SEP19_1B } from './papers.js';
import { GOAL, keepText } from './play.js';
import { createRound } from './round.js';
import { SACK, fooling, fools, hint, verdict } from './silo-count.js';

const FIVE = 5, WHEAT = 9, HEARS = 5.5, NEXT = { x: -78.2, z: 7.4 };   /* the sacks he counts with pebbles · how many lie in the wagon for somebody who comes back · metres to Tasos while he tells what has happened · the sack that goes next */

/* ---------- Pictures ---------- */
const lies = (w, h) => w > h && h < 480, small = () => innerWidth < innerHeight || lies(innerWidth, innerHeight);   /* a phone on its side · a phone */
/* SAYS: the post that says ΝΑΙ. HAND: the sack that was left, and Tasos beside it at the ramp. RAMP: only the ramp, for a screen where it is small while he walks. HALF: the row, small, beside a paper. */
const SAYS = { from: { x: -86.4, y: 3.2, z: 18 }, at: { x: -87.6, y: 1.5, z: 12.8 }, across: 5 };
const HAND = { from: { x: -80.6, y: 4.2, z: 12.6 }, at: { x: -78, y: 2, z: 7 }, across: 5 }, RAMP = (w, h) => ({ from: { x: -81.5, y: 4.6, z: 14 }, at: { x: -80, y: lies(w, h) ? 2.7 : 1.9, z: 8 }, across: 6.6 });
const HALF = (w, h) => { const half = w > h && !lies(w, h), x = half ? -98.7 : -86; return { from: { x, y: 18, z: 36.4 }, at: { x, y: 1, z: 15.6 }, across: half ? 46 : 25 }; };
/* BOX: the pigeon from the side, so that one sees the pebbles go over, and the sacks behind it. MILLS: he walks off along the line, and then all three of them. */
const BOX = { from: { x: -78, y: 4.6, z: 14 }, at: { x: -80, y: 1.4, z: 8.4 }, across: 6.4 };
const MILLS = [{ from: { x: -84, y: 6.4, z: 12.4 }, at: { x: -60, y: 3, z: 6 }, across: 10, secs: .05, hold: 2.2 }, { from: { x: -45, y: 9, z: 41 }, at: { x: -22, y: 6, z: 8 }, across: 20, secs: .05, hold: 3.4 }];

/* ---------- The ramp beside the word ---------- */
/* As the chalk under the circles draws it: a line, and on it a sack for each that is there. So nobody has to count them from afar, and the chalk is known when it comes. */
const LOOK = `.sacks svg{flex:none;display:block;height:2.1rem}.sacks path{fill:#d9c39a;stroke:var(--ink);stroke-width:.05}.sacks line{stroke:#d9c39a;stroke-width:.09}
.count{display:flex;align-items:flex-start;gap:.5rem;width:100%}.count .word{--cell:1.35rem}.count .acts{display:flex;gap:.4rem}
[data-hands=touch] .count{gap:6px}[data-hands=touch] .count .word{flex-direction:row;align-items:center;--cell:1.15rem}[data-hands=touch] .count .acts{gap:6px}[data-hands=touch] .count .press{justify-content:center;white-space:nowrap}
@media(max-aspect-ratio:1/1){[data-hands=touch] .count{flex-wrap:wrap}[data-hands=touch] .count .word{flex:1 1 40%}[data-hands=touch] .count .acts{width:100%}[data-hands=touch] .count .press{flex:1 1 auto;padding-inline:.3rem;font-size:.95rem}}
@media(max-height:480px){[data-hands=touch] .count .tag{display:none}[data-hands=touch] .count .press{padding-inline:.6rem}}`;
function sacks(name) {
  const box = document.createElement('div'); let n = -1;
  box.className = 'piece sacks'; box.setAttribute('role', 'img'); box.innerHTML = `<style>${LOOK}</style><span class="tag">${name}</span><svg></svg>`;
  box.look = k => { box.dataset.look = k ?? ''; return box; };
  box.put = now => {
    if (n === (n = now)) return box;
    const svg = box.lastChild; if (n > 20) { svg.setAttribute('viewBox', '0 0 3 1.1'); svg.style.width = '5.7rem'; svg.innerHTML = `<text x="1.5" y=".9" font-size="1" text-anchor="middle" fill="currentColor">${n}</text>`; box.setAttribute('aria-label', `${name}: ${n}`); return box; }
    const W = Math.max(3, Math.min(n, 6)) * .94, k = Math.min(1, W / .94 / Math.max(n, 1)), one = (_, i) => `<path d="M${SACK.map(([x, y]) => `${W / 2 + ((i - (n - 1) / 2) * .94 + x) * k} ${1 + y * k}`).join('L')}Z"/>`;
    svg.setAttribute('viewBox', `0 0 ${W} 1.1`); svg.style.width = `${W / 1.1 * 2.1}rem`; svg.innerHTML = `${Array.from({ length: n }, one).join('')}<line x1="0" y1="1.04" x2="${W}" y2="1.04"/>`;
    box.setAttribute('aria-label', `${name}: ${n}`); return box;
  };
  return box.put(0);
}

export function createSilo(ctx) {
  const { game, mem, shared, room, P, WHO, hero: h, lines: L, keep, tell, act, film, exam, lay, on, near, panel, button, word, busy, talking, leaves, walks } = ctx, SAY = L.SILO, { ramp } = room;
  const { lessons } = ctx;
  lessons.add('tasos', { load: SAY.hello, verdict: id => SAY.end[id], mills: L.PEBBLES_SAID.done });
  lessons.add('granny', { fooled: SAY.fooled, never: SAY.never, three: SAY.three, four: SAY.four });
  const fooled = () => mem.fooled ?? 0, open = () => mem.loaded || mem.tasos > 0 && fooled() < 2, there = () => room.train.at === 'stop' && !room.train.moving;
  let mine = false, greets = false, zero = false, telling = false, works = false;   /* zero: he was on the start of the counter last frame. telling: what happened at the end of a word is being told. works: the machine loads the train by itself, or has done it */

  /* ================ The sacks ================ */
  /* What he does with the letters is done with sacks. They need longer than he does: moves is kept when all of them lie where they belong, and nothing new comes before what is left has been cleared. */
  let moves = Promise.resolve(), cleared = moves;
  const after = f => { const c = cleared; moves = Promise.all([moves, c.then(f)]); }, sack = letter => after(() => letter === 'a' ? ramp.down() : ramp.load());
  /** Whatever still lies there goes into the wagon, all at once, before the next word begins. */
  function clears() { moves = cleared = moves.then(() => Promise.all(Array.from({ length: ramp.count }, () => ramp.load()))); }

  /* ================ The machine that counts ================ */
  const C = lay(createCounter(game, placed(COUNTER, room.floors.counter), { y: 1, see: [-83.9, -77.3].map(x => ({ x, z: 7.7, up: 1.6 })), on: { ready() { begins(); }, step, end(e) { ended(e); }, refused() { empty(); } } }), 'counter');
  const round = createRound(ctx, { C, sack, clears, lies: () => moves, sacks });
  let rights = 0, last = null, said = 0;   /* rights: how many words it has answered right since it was fooled last. last: the word he ended last. said: when Tasos has said that there is no sack */
  const chip = word('', { name: 'Λέξη' }), pile = sacks('Ράμπα'), ends = button('Τέλος λέξης', () => C.end(), { key: 'KeyT' }), wipe = button('Σβήσε τη λέξη', () => fresh(), { key: 'KeyX' }), again = button('Δείξε την ξανά', () => shows(), { key: 'KeyR' });
  const acts = document.createElement('div'), all = document.createElement('div'); acts.className = 'acts'; acts.append(ends, wipe, again); all.className = 'count'; all.append(chip, pile, acts);
  const hang = () => panel('count', () => all);
  function buttons() { const R = C.reading, n = R?.word?.length ?? 0; ends.disabled = !R?.ready || !!R.led || !!R.pressed || R.over; wipe.disabled = !!R?.led || !n && !R?.over; again.hidden = last === null; again.disabled = !!R?.led || !!n && !R?.over; }
  function blank() { chalk(false); C.light(null); C.lamp(null); chip.set('', null); chip.look(''); pile.look('').put(0); buttons(); }
  /** The chalk under the circles takes the place of what is written there. */
  function chalk(yes, w) { C.marks(yes, w); ctx.signs?.counter?.show(!yes); }
  function begins() { blank(); C.hint(null); clears(); }
  /** The next word: he stands on 0 and begins. */
  function save(key, text) { keepText(mem, key, text); keep(); }
  function fresh() { if (mem.walk?.text) save('walk', ''); C.walk(); blank(); if (!C.reading?.ready) C.hint({ state: '0' }); clears(); }
  function step({ letter, word: w, real }) { save('walk', w); sack(letter); chip.set(w, null); pile.put(real); buttons(); }
  function empty() { if (talking() || game.time - said < 2) return; said = game.time; if (mem.loaded) tell(null, L.LOOKS.empty); else tell('tasos', SAY.none); }
  /* On a phone the ramp is far away or behind what is said, and one that is held upright shows only a part of the row: there one looks at the ramp while Tasos speaks of it, and at the circle that
     means two numbers while grandma does. */
  const twice = {}, under = () => { const id = C.twice ?? '2', { x } = C.where({ state: id }); return innerWidth < innerHeight ? twice[id] ??= { from: { x, y: 9, z: 27 }, at: { x, y: 1, z: 17.4 }, across: 9.4 } : null; }, tells = async (yes, n) => {
    if (mem.loaded) return fools({ yes, real: n }) ? tell(null, SAY.end[verdict({ yes, real: n })]) : undefined;
    for (let t = 0; t < 4 && walks.on(WHO.tasos); t += .1) await ctx.pause(.1);   /* he comes along the edge with him, and says it when he is there, not from behind the post */
    const key = verdict({ yes, real: n }), opts = { shows: [small() ? RAMP : null] };
    return lessons.has('verdict:' + key) ? lessons.read('verdict:' + key) : tell('tasos', SAY.end[key], opts);
  };
  /** «Τέλος λέξης»: the post answers, and the ramp shows what is true. */
  const showWord = marks => {
    const w = mem.lastWord?.text, r = w && result(w, C.upto);
    if (!r) return;
    telling = true;
    if (WHO.tasos && !near(WHO.tasos, h, 9)) { walks.halt(WHO.tasos); WHO.tasos.place(tasos.x, tasos.z, tasos.yaw, tasos.y); }
    ctx.beside(); ramp.put(r.real); C.lamp(r.shows === null ? 'lost' : String(r.shows)); C.light(r.yes ? 'yes' : 'no');
    chip.set(w, null); chip.look(r.yes ? 'good' : 'bad'); pile.put(r.real); pile.look('hot'); hang();
    if (marks) chalk(true, w);
  };
  lessons.moment('floor verdict fooled never three four', { goal: L.GOALS.silo.floor, place: () => ({ x: -84, y: 1, z: 15, yaw: Math.PI }), view: C });
  lessons.moment('verdict', { before: () => showWord(false), picture: () => small() ? RAMP : C });
  lessons.moment('fooled never', {
    before: () => showWord(true), view: (w, h) => under() ?? C.frame,
    finish() { if (lessons.returning) { telling = false; blank(); panel(null); ramp.put(0); } }
  });
  function ended({ word: w, yes, real }) {
    const wrong = fools({ yes, real }), first = !fooled(), why = first ? 'fooled:' + (C.counts?.[1] ?? 3) : 'never';
    if (wrong && !mem.loaded) {
      mem.fooled = first ? 1 : 2; lessons.owe('verdict:' + verdict({ yes, real }), why);
      if (!first) game.won(['finite-memory-enough'], { spot: 'silo', hard: 2 });
    }
    keepText(mem, 'walk', ''); save('lastWord', w);
    last = w; telling = true; chip.look(yes ? 'good' : 'bad'); buttons();
    act(null, async s => {
      hang(); await moves; await s.wait(.4); if (wrong) pile.look('hot');
      await tells(yes, real); if (mem.loaded) return;
      if (!wrong) { const [key, i] = hint(++rights, C.upto, !fooled()) ?? []; if (key) await tell('granny', SAY[key][i]); return; }
      rights = 0; await s.wait(.5);
      await lessons.read(why);
    }).then(() => { telling = false; if (mem.loaded) return; if (!open()) { C.rest(); blank(); C.hint(null); panel(null); clears(); } else if (asked()) { C.rest(); panel(null); clears(); } else fresh(); });
  }
  /** The lantern walks the word that he ended last, on the machine as it is now: nobody has to do it twice to see what one circle more changes. */
  function shows() {
    if (last === null || busy()) return;
    act(null, async s => {
      C.rest(); blank(); C.hint(null); hang(); clears(); await cleared; let n = 0, w = '';
      const { yes } = await C.run(last, { fast: () => s.skipped, each(l) { sack(l); chip.set(w += l, null); pile.put(n += l === 'a' ? 1 : -1); } });
      await moves; await s.wait(.4); chip.look(yes ? 'good' : 'bad'); if (fools({ yes, real: n })) pile.look('hot'); await tells(yes, n);
    }).then(() => { if (open()) fresh(); });
  }

  /* ---------- A circle more ---------- */
  /** The third is asked for, and until it is there no word begins. The fourth he may add as well. It lies on the empty place beside the last circle. */
  const asked = () => fooled() === 1 && C.upto < 3, more = () => fooled() === 1 && C.upto < 4 && !telling && !C.reading?.word, place = () => C.where({ state: `${Math.min(4, C.upto + 1)}` }) ?? { x: 0, z: 0 };
  function grows() { act(null, async s => { C.hint(null); blank(); await C.grow(); await s.wait(0); mem.upto = C.upto; const id = C.upto === 3 ? 'three' : 'four'; lessons.owe(id); await s.wait(.6); for (let i = 0; i < 12 && !near(WHO.granny, h, 8); i++) await s.wait(.2); await lessons.read(id); }).then(() => fresh()); }

  /* ================ Tasos ================ */
  /** The train has come. The machine loads it by itself, with the word that fools it, and says ΝΑΙ. */
  function loads() { works = true; ramp.wagon(0); C.run(fooling(2), { each: sack }).then(() => moves).then(() => { works = 'done'; }); }
  /** What he does with the sack that is next at the ramp. null: nothing */
  const does = pose => { WHO.tasos?.pose(pose ?? 'idle'); WHO.tasos?.look(pose ? NEXT : null); };
  /** He shows what has happened, there where it happened. Whoever goes away in the middle hears the rest when he comes back. */
  lessons.add(null, { floor: SAY.floor });
  lessons.add('tasos', { putStone: L.PEBBLES_SAID.in, takeStone: L.PEBBLES_SAID.out });
  lessons.moment('floor putStone takeStone', { once: true });
  lessons.moment('putStone takeStone mills sheet-tasos sheet-letter', { goal: L.GOALS.silo.go, place: () => P.pebbles, picture: () => innerWidth < innerHeight ? HAND : null });
  lessons.moment('load', {
    goal: L.GOALS.silo.talk, place: () => ({ x: -75.4, y: 1, z: 10, yaw: Math.PI }), near: () => near(WHO.tasos, h, HEARS),
    views: { verdict: SAYS, sack: HAND, help: HAND },
    between(key) { does(key === 'sack' ? 'point' : null); if (key === 'help') sack('b'); },
    finish() { does(null); ctx.did('tasos', 1); blank(); }
  });
  async function hello() {
    greets = true; mem.atStop = true; keep();
    await lessons.say('load', { still: () => near(WHO.tasos, h, HEARS) && (works === 'done' || lessons.returning || mem.owed.includes('load#wait')) });
    greets = false; does(null);
  }
  async function letter() {
    mem.tasos = 2; keep();
    if (!mem.round) { await tell('tasos', L.LETTER.give); await round(); }
    chalk(true, fooling(C.upto));
    try { await exam('tasos', LETTER, { after: L.LETTER.after, key: 'letter', view: HALF }); } finally { chalk(false); }
  }
  /** Every sack is in: he goes to open the mills, and from here on the train may leave. */
  const bye = () => leaves('tasos', [{ x: -70, z: 9.4 }, { x: -44, z: 8.6 }, { x: -30, z: 14 }, P.millDoors[2]]);
  function goes() {
    left.show(true); bye();
    act(null, async s => { await film(s, [MILLS[0], { ...MILLS[1], each(k) { if (k > .2) room.mills(true); } }]); room.mills(true); game.audio.layer('mills', 1, 4); s.look(null, { secs: .8 }); });
  }
  /** What he has left in the empty box: the same proof for another language. No goal speaks of it, and the train does not wait for it. */
  const paper = () => exam('tasos', SEP19_1B, { after: L.BOX_SHEET.after, award: 'sept-1b-no', skills: ['pumping-write-proof', 'exam-not-always-regular'], view: HALF }).then(() => left.show(inBox()));
  const inBox = () => !!mem.loaded && !mem.sheets?.tasos;

  /* ---------- The pebbles ---------- */
  /* Five more come down, and he puts a pebble into the box for each. Then they go into the wagon, and he takes one out for each. Each sack waits for the pebble of the one before it: one sees what is
     counted. Nobody holds him. */
  const begin = () => ({ way: 'put', goes: false, on: false, there: 0, done: 0 });   /* there: so many have come down, or have gone in. done: so many pebbles he has moved */
  let five = begin();
  /** Held upright a phone has no room for Tasos beside the box: while he speaks one looks over to him, and to the sacks. */
  const counts = part => tell('tasos', L.PEBBLES_SAID[part], { shows: [innerWidth < innerHeight && near(h, P.pebbles, 2) ? HAND : null] });
  const pebbles = () => mem.letter && !mem.loaded;
  function count() {
    const f = five, down = f.way === 'put';
    if (!f.goes) { if (!talking() && !busy() && near(h, P.pebbles, 7)) { if (down && !f.done) { clears(); room.pebbles(0); } (f.done ? Promise.resolve() : lessons.say(down ? 'putStone' : 'takeStone')).then(() => { f.goes = true; }); } return; }
    if (f.done === FIVE) {
      five = { ...begin(), way: 'take' }; return;
    }
    if (!f.on && f.there === f.done && near(h, P.pebbles, 7)) { f.on = true; after(async () => { if (!down) does('hold'); await (down ? ramp.down() : ramp.load()); if (!down) does(null); f.there++; f.on = false; }); }
  }
  function pebble() {
    const f = five, down = f.way === 'put'; f.done++; room.pebbles(down ? f.done : FIVE - f.done);
    mem.pebbles = (down ? 0 : FIVE) + f.done;
    if (mem.pebbles < 2 * FIVE) return keep();
    f.goes = false; mem.loaded = true; shared.lit = { ...shared.lit, mills: true }; lessons.owe('mills');
    lessons.read('mills').then(() => { game.rescue(ctx.seat('tasos')); goes(); });
  }

  /* ================ Who stands where ================ */
  /* Both watch from the strip between the rails and the drawing, clear of the post and the longest row of circles. */
  const edge = x => ({ x, y: 1, z: 12.4, yaw: 0, watch: d => C.inside(h.x, h.z, d) });
  const granny = edge(-83.7), tasos = edge(-85.3), stays = () => !mem.loaded && !greets && (telling || open() && granny.watch(5));

  /* grandma beside him at the box. She gets there behind his back, and never between him and what he has to do */
  const watches = { x: -83.4, y: 1, z: 11.2, yaw: 2.1, way: [{ x: -78.2, y: 1, z: 12.3 }, { x: -82.2, y: 1, z: 12.3 }] }, box = { x: P.pebbles.x, y: 1.9, z: P.pebbles.z - 1.3 };
  const left = game.writing({ at: { x: box.x - .38, y: P.tasos.ramp.y + .92, z: box.z }, face: 'up', w: .54, h: .4, ground: '#fff3d2', fog: true, draw(pen) { pen.text('ΣΕΠ 2019', .27, .09, { size: .1, ink: '#b23a2a' }); for (const [y, x] of [[.18, .48], [.24, .44], [.3, .48], [.36, .3]]) pen.line([[.06, y], [x, y]], { line: .014, ink: '#4a4038' }); } });

  return {
    bye, goal: now => GOAL.silo(mem, {
      ...now, far: !near(h, P.tasos.ramp, 16), here: on(C) || telling, ramp: near(h, WHO.tasos, 4), pebble: pebbles() ? { [five.way]: Math.min(FIVE, five.done + 1) } : null,
      mark: pebbles() ? box : asked() ? place() : C.reading?.ready ? null : C.where({ state: '0' })
    }),
    talk: {
      tasos() {
        if (!there()) return void tell('tasos', SAY.before);
        if (!mem.tasos && works !== 'done') return void hello();
        if (pebbles()) return void (five.goes ? counts(five.way === 'put' ? 'in' : 'out') : 0);
        if (!mem.tasos) hello(); else if (fooled() > 1) letter(); else tell('tasos', SAY.again);
      },
      granny() { const I = L.IDLE; tell('granny', mem.letter ? I.pebbles : fooled() > 1 ? I.letter : asked() ? I.three : mem.tasos ? I.silo : near(h, P.tasos.ramp, 16) ? I.tasos : I.toStop); }
    },
    people: () => stays() ? { granny, tasos } : { granny: pebbles() ? watches : 'beside', tasos: P.tasos.ramp },
    view: () => open() && !greets && (on(C) || telling) ? C : pebbles() && near(h, P.pebbles, 2) ? BOX : null, needs: () => telling,
    spots: [
      { id: 'counter-look', get x() { return h.x; }, get z() { return h.z; }, reach: 1, verb: 'Κοίτα', title: 'Σχέδιο του σιλό', when: () => mem.loaded && on(C) && !C.reading?.ready, do: () => tell(null, L.LOOKS.start) },
      { id: 'grow', get x() { return place().x; }, get z() { return place().z; }, w: 2.4, d: 2.4, reach: .5, verb: 'Βάλε κύκλο', title: () => `«${Math.min(4, C.upto + 1)}»`, when: () => mine && more(), do: grows },
      { id: 'pebble', x: box.x, z: box.z, w: 1.4, d: .6, reach: 1.9, verb: () => five.way === 'put' ? 'Βάλε' : 'Βγάλε', title: 'Πετραδάκι', when: () => mine && pebbles() && five.goes && five.done < five.there, do: pebble },
      { id: 'box', x: box.x, z: box.z, w: 1.4, d: .6, reach: 1.9, verb: L.BOX_SHEET.verb, title: L.BOX_SHEET.title, when: () => inBox() && !talking(), do: paper }
    ],
    update(dt, time, who, turn) {
      const entered = !zero && C.over === '0'; zero = C.over === '0';
      mine = turn; if (!mine && !mem.loaded) return;
      if (!mem.tasos) {
        if (!works && there() && !lessons.has('closure')) loads();
        if (works === 'done' && !greets && !busy() && !talking() && near(h, WHO.tasos, 4.5)) hello();
        return;
      }
      if (pebbles()) count();
      if (!open()) return;
      const here = on(C);
      if (!mem.loaded && !fooled() && here && !lessons.heard('floor') && !busy() && !talking() && near(WHO.granny, granny, 2) && near(WHO.tasos, tasos, 2)) lessons.say('floor');
      if (busy() || telling || lessons.has('floor') || asked() || room.train.moving) return;
      if (mem.loaded && (entered || zero && who.moving) && C.reading?.over) fresh();
      if (mem.loaded && !C.reading && !entered) return;
      if (!here) { if (C.reading) { C.rest(); C.hint(null); panel(null); } return; }
      if (!C.reading) {
        const w = mem.walk?.text;
        if (w) { C.walk(w); blank(); chip.set(w, null); pile.put(C.real); ramp.put(C.real); }
        else fresh();
      }
      buttons(); if (!mem.loaded || C.reading.ready) hang(); else panel(null);
    },
    load() {
      greets = telling = false; zero = false; rights = 0; last = mem.lastWord?.text ?? null; five = begin(); moves = cleared = Promise.resolve(); works = mem.lamp && !lessons.has('complement') && !lessons.has('closure') ? 'done' : false;
      C.rest(); C.load(JSON.stringify({ upto: mem.upto ?? 2 })); C.may(null); C.hint(null); blank(); room.pebbles(0); left.show(inBox());
      const n = pebbles() ? mem.pebbles ?? 0 : 0, inside = Math.min(n, 2 * FIVE - n);
      if (n >= FIVE) five.way = 'take';
      five.done = five.there = n % FIVE; room.pebbles(inside);
      const one = works && !mem.tasos; ramp.put(one ? 1 : inside); ramp.wagon(!mem.lamp ? 0 : WHEAT + (mem.loaded ? FIVE : Math.max(0, n - FIVE))); if (one) { C.light('yes'); C.lamp('0'); }
    },
    stop() { C.rest(); },
    probe: { C, ramp, get five() { return five; }, get telling() { return telling; }, get works() { return works; } }
  };
}
