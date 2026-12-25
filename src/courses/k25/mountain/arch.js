/* The bridge (docs/script-mountain.md, «Το γεφύρι», «Το χαρτί του Σταύρου»): it is built from both banks towards the middle, and a board S hangs wherever stones are still missing. Three stations of the way as the
   header of index.js has them: on the ground, for the crane, and over it. What is right is check.js, the bridge with its crane and the ground of Δέσπω is bridge.js, the board is land/slab.js.

   createGround    T = lines.GROUND. The letter, and three pairs on the ground of Δέσπω
     hello         He comes within HEARS metres of her at the ravine: a picture of Σταύρος on his stone in the air, then she who speaks, then the opening. Once per visit
     letter        He speaks to her: she holds it in her hands and reads. While grandma speaks the stones that stand light up pair by pair → did('letter'), and the plank S lies on the ground
     here          He stands on her ground, and she is there: T.here. Then he may take a stone
     a pair        E at the heap: a stone a on his head. She has her b ready by then (she fetches it while he fetches his). E at the end of the plank: it leaves him, she lays hers, and between them lies the
                   plank, shorter → did('ground', n), T.laid. After the third: E takes the plank away → did('ground', 4), T.done
     the picture   as long as he is on her ground: room.ground.frame, over the row and under its beam at the true bridge. The row reads as the word does, a … b from left to right

   createCrane     T = lines.CRANE[stage], stage = STAGE[mem.step]. The same for the crane, as rules on its board
     the board     one for all three steps, always board(mem.step, mem.rules?.text) of play.js. The two lines of D come out when he is back from the edge, the two of Y as soon as the line of S says something
     hello         before he may write, once per visit and only while the step has nothing written yet. pairs: when he comes to the board. middle: at the edge → did('gap'); whoever goes to the board or to the
                   lever instead hears it there. pieces: right after the middle stands, and then every S on the board becomes an X before his eyes
     the lever     always, also when nothing is written. While it builds: the opening from the north, and on the screen the rule that is at work and the word as it stands, its boards in blue (BUILDS). E, or
                   the button, and the crane makes haste. What he has seen it build rightly in this step it builds in a hurry by itself
     wrong         the hook of Σταύρος comes down, finds no hold and goes up, the bridge falls as judge() says, and Δέσπω, who stands beside it, says what she saw. The rule that did it is red, on the screen and on
                   the board. From the second time on grandma helps (teaches()). What stood there before stands there again as soon as nobody looks at it (mends())
     right         written at once. pairs: his own hook brings the third a, and Σταύρος gets off. middle: straight on to the pieces. pieces: the wagonette goes over it, and the page of the notebook
                   Right all but one line (row 'atLeast'): Δέσπω changes that line herself, and it is right

   createCrossing  T = lines.CROSSING. Over his own word
     over          the letter of the stone he stands on lights up and is heard, and the word grows on the screen. Back on our bank it begins anew. On the far bank: did('crossed'), T.done, and with the first line
                   every b lights up with its a or its c
     the paper     talk.stavros(), at any time. After it, or once he has gone past it: lines.ROPE.up, by grandma, once

   Without a picture, for test/mountain-arch.test.js: asked() teaches() rewrites() undone() MATES
   Played by tools/play/mountain/arch.mjs (what that has to export stands at the head of tools/play/mountain.mjs). */
import { createSlab } from '../land/slab.js';
import { bar, moving } from '../land/tools.js';
import { judge } from './check.js';
import { JUN26_2A } from './papers.js';
import { BUILT, GOAL, RIGHT, STAGE, board, despo as verdict, keepText } from './play.js';

const HEARS = 9, WORD = BUILT[3], near = (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r;

/* ================ What there is to know without a picture ================ */
const S_ = 'S', is = (l, text) => l.body?.join('') === text, capital = c => /[A-Z]/.test(c);
/** Which line of the board wants him: { asks, line }. asks: 'rule' the open line of S, in the first step the one that is to have an S in it · 'end' the other kind · null nothing is empty and nothing is to blame: the
    lever. pen: the line he writes. bad: the line that is red. */
export function asked(stage, lines, { pen = null, bad = null } = {}) {
  const kind = i => stage !== 'pairs' ? lines[i].left === S_ ? 'rule' : 'end' : lines.some((l, k) => k !== i && l.body?.includes(S_)) ? 'end' : 'rule';
  const old = stage === 'middle' ? lines.findIndex(l => l.left === S_ && l.open && l.body?.length === 0) : -1, empty = lines.findIndex(l => l.open && l.body === null);
  const line = pen ?? (old >= 0 ? old : empty >= 0 ? empty : bad);
  return line === null ? { asks: null, line } : { asks: kind(line), line };
}
/** What grandma says after Δέσπω: nothing the first time, a hint for what is wrong the second time, and then all of it. */
export function teaches(stage, help, v, rules, n) {
  if (n < 2) return null;
  return n > 2 ? help.third : (stage === 'pairs' ? rules.some(r => is(r, 'aSb')) : v.sign === S_) ? help.line : help.second;
}
/** The word as the crane has it: [{ c, space }…], a board with the places it hangs over. step: one of judge(). body: what the rule of that step says. */
export function rewrites(word, { sign, space, boards }, body) {
  const i = word.findIndex(w => w.c === sign && w.space?.[0] === space[0] && w.space[1] === space[1]), next = [...boards], at = i < 0 ? word.findIndex(w => w.c === sign) : i; if (at < 0) return word;
  return [...word.slice(0, at), ...body.map(c => capital(c) ? { c, space: next.find((b, k) => b.sign === c && next.splice(k, 1))?.space ?? space } : { c }), ...word.slice(at + 1)];
}
/** The board without what he has written in this step, for whoever begins it anew. */
export function undone(step, text = '') {
  const lines = text.split('\n').filter(Boolean), of = (...signs) => lines.filter(l => signs.includes(l[0]));
  return !step ? '' : step === 1 ? (l => (l.some(x => x === 'S → aSb') ? l.map(x => x === 'S → aSb' ? x : 'S → ε') : RIGHT[0].split('\n')).join('\n'))(of(S_)) : (of('X').length ? of('X', 'D') : lines).join('\n');
}
/** Every b of the whole bridge with its a or its c, from the banks to the middle of each arch. */
export const MATES = [[0, 8], [1, 7], [2, 6], [9, 12], [10, 11]];

/* ================ Pictures ================ */
/* The bridge always from the north: there one reads it as one walks. On a phone on its side what is said lies over the lower third, on one held upright a whole arch is as wide as the screen. */
const lies = (w, h) => w > h && h < 480, tall = (w, h) => h > w, shot = (from, at, across) => ({ from, at, across });
const FIRST = (w, h) => tall(w, h) ? shot({ x: 23.4, y: 5.4, z: -14 }, { x: 23.2, y: -.4, z: 0 }, 13.4) : lies(w, h) ? shot({ x: 23.4, y: 4.4, z: -12.2 }, { x: 22.9, y: -.5, z: 0 }, 16) : shot({ x: 23.4, y: 4.3, z: -12.2 }, { x: 23, y: .4, z: 0 }, 16);
const SECOND = (w, h) => tall(w, h) ? shot({ x: 12, y: 3.8, z: -10 }, { x: 12.7, y: -.7, z: 0 }, 8.6) : shot({ x: 11.8, y: 3.4, z: -9.4 }, { x: 13, y: lies(w, h) ? -.8 : -.1, z: 0 }, 12);
const WHOLE = (w, h) => tall(w, h) ? shot({ x: 20, y: 8, z: -18 }, { x: 19.6, y: -1.5, z: 0 }, 21) : shot({ x: 20.2, y: 6, z: -16.6 }, { x: 19.6, y: lies(w, h) ? -1.4 : -.3, z: 0 }, 24);
/** The steps that lead up to the gap, from beside them: a fourth pair would be the next. */
const STEEP = (w, h) => tall(w, h) ? shot({ x: 27.4, y: 3.4, z: -7.4 }, { x: 25.2, y: -.2, z: 0 }, 5.6) : shot({ x: 26.8, y: 2.8, z: -6.6 }, { x: 25, y: lies(w, h) ? 0 : .7, z: 0 }, 7.4);
/** Σταύρος on his stone, and under it what the crane has left undone. */
const UP = (w, h) => shot({ x: 30.6, y: 5.6, z: -16 }, { x: 27, y: lies(w, h) ? 4 : 3.4, z: -8 }, 5);

/* ================ On the ground ================ */
/* The row in its own measures, as room.ground has it: x to the left of whoever stands before it, z away from him. Six places of .9 m, the a from the left end on. */
const PLACE = .9, END = 2.25;
export function createGround(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: L, did, tell, act, busy, talking, pause, walks } = ctx, T = L.GROUND, G = L.GOALS.ground, { despo } = WHO, row = room.ground, { yaw, about } = row.frame, laid = () => mem.ground ?? 0;
  const sin = Math.sin(yaw), cos = Math.cos(yaw), on = (x, z, more) => ({ x: about.x + x * cos + z * sin, z: about.z - x * sin + z * cos, ...more }), own = p => { const x = p.x - about.x, z = p.z - about.z; return { x: x * cos - z * sin, z: x * sin + z * cos }; };
  const LETTER = moving([[bar(-.15, .15, 0, .015, -.1, .1), '#fffaea']], .01);
  let mine = false, over = false, visit = 0, hail = null, hailed = false, here = null, reads = false, waits = 0, his = null, hers = null;   /* over: he is on her ground. hailed: T.hello has been said. here: T.here, 'says' or 'said'. waits: how long he has waited for her. his: the stone on his head. hers: 'way' she fetches her b, 'ready' she holds it */
  const inside = more => { const { x, z } = own(h); return Math.abs(x) < 4.2 + more && z > -4 - more && z < .4 + more; }, may = () => mine && !!mem.letter && over && (here === 'said' || laid() > 0);
  /** Where she stands to lay the next b, and where the next a goes. */
  const place = n => on(PLACE * n - END, -1.75), next = () => on(END - PLACE * laid(), -.55);

  /* ---------- The letter ---------- */
  const hello = () => hail ??= tell('despo', T.hello, { shows: [UP, null, FIRST] }).then(() => { hailed = true; });
  /** The two pairs that stand, one after the other: each a with its b. */
  async function pairs() { for (const [a, b] of [[0, 8], [1, 7]]) { await pause(.5); room.bridge.light(a, reads); room.bridge.light(b, reads); } }
  const dark = () => { for (const p of [0, 1, 7, 8]) room.bridge.light(p, false); };
  async function letter() {
    if (reads) return;
    reads = true; await hello(); despo.carry(LETTER);
    await tell('despo', T.letter, { shows: [null, FIRST, null], between: i => { if (i === 1) pairs(); if (i === 2) { reads = false; dark(); } } });
    reads = false; despo.carry(null); row.put(0); did('letter');
  }

  /* ---------- A pair ---------- */
  /** She has her b ready before he has his a: from the heap beside her to the place where it goes. */
  function fetches() {
    if (hers || laid() > 2 || walks.on(despo)) return;
    const me = visit, to = place(laid()); hers = 'way';
    (async () => {
      if (!near(despo, P.despo.ground, .5)) await despo.walk(P.despo.ground.x, P.despo.ground.z, { yaw: P.heapB.yaw }); if (me !== visit) return;
      const heap = on(-4.3, -.6); despo.face(heap.x, heap.z); await pause(.45); if (me !== visit) return;
      despo.carry(row.take('b')); game.sound('lift', despo); await pause(.2); if (me !== visit) return;
      await despo.walk(to.x, to.z, { yaw }); if (me !== visit) return;
      hers = 'ready';
    })();
  }
  function take() { his = row.take('a'); h.carry(his, { weight: .45 }); }
  function lays() {
    if (!carries()) return;
    const n = laid() + 1; h.carry(his = null);
    act(G.lay(n), async s => {
      const see = async p => { await p; await s.wait(0); };
      await see(row.lay('a')); for (let t = 0; t < 4 && hers !== 'ready'; t += .1) await s.wait(.1);
      despo.carry(null); await see(row.lay('b')); hers = null; if (n > 2) despo.walk(P.despo.ground.x, P.despo.ground.z, { yaw: P.despo.ground.yaw }); did('ground', n);
    }, row).then(() => tell('despo', T.laid[n - 1]));
  }
  function closes() { act(G.close, async s => { await row.close(); await s.wait(.3); did('ground', 4); }, row).then(() => tell('granny', T.done, { shows: [row] })); }

  const carries = () => !!his && h.carrying === his, drops = () => { visit++; hers = null; if (carries()) h.carry(null); his = null; despo.carry(null); };
  return {
    view: () => over && mem.letter ? row : null,
    goal: now => GOAL.ground(mem, { ...now, far: !hailed, there: may(), carries: carries(), mark: may() && laid() < 3 && carries() ? next() : undefined }),
    talk: { despo() { if (mem.letter) return false; letter(); } },
    spots: [
      { id: 'heap-a', ...on(4.2, -.7), w: 1.4, d: 1.4, reach: 2, verb: 'Πάρε', title: 'Πέτρα a', peck: true, when: () => may() && laid() < 3 && !h.carrying, do: take },
      { id: 'lay-a', get x() { return next().x; }, get z() { return next().z; }, w: .5, d: .5, reach: 1.7, verb: 'Βάλε', title: 'Πέτρα a', when: () => may() && laid() < 3 && carries(), do: lays },
      { id: 'sign-s', x: P.signS.x, z: P.signS.z, w: .5, d: .5, reach: 1.9, verb: 'Βγάλε', title: 'Πινακίδα S', peck: true, when: () => may() && laid() === 3, do: closes }
    ],
    update(dt, time, who, mine_) {
      mine = mine_; if (!mine) return;
      if (!mem.letter) { if (!hail && near(h, P.despo.ravine, HEARS) && !busy()) hello(); return; }
      over = inside(over ? 1.6 : 0);
      if (over && !here && !laid() && !talking() && !busy() && (near(despo, P.despo.ground, 2.5) || (waits += dt) > 6)) { here = 'says'; tell('despo', T.here).then(() => { here = 'said'; }); }   /* if she does not come he hears it all the same */
      if ((here === 'said' || laid()) && laid() < 3 && near(h, P.despo.ground, 12)) fetches();
    },
    load() { drops(); hail = here = null; hailed = reads = over = false; waits = 0; }, stop() { drops(); dark(); over = false; }
  };
}

/* ================ For the crane ================ */
/* What hangs on the screen while it builds: the rule that is at work, and the word as it stands. A board in it is blue, as on the slate, and the one whose turn it is now is yellow. */
const LOOK = `.makes{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:.5rem .7rem}.makes .word{--cell:1.5rem}.makes .word b.read{color:inherit}.makes .word b:is([data-c=S],[data-c=D],[data-c=X],[data-c=Y]):not(.at){color:#8fd2ff}.makes .rule:not([data-look=bad]){border-color:#c08a3c}.makes .word .mark{display:none}
@media(max-height:480px){.makes .press{min-height:0}}`;
export function createCrane(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: L, did, keep, tell, act, lay, wrong, panel, button, word, busy, talking, walks } = ctx, { crane, bridge, slabAt } = room, G = L.GOALS.crane;
  const step = () => mem.step ?? 0, stage = () => STAGE[step()], T = () => L.CRANE[stage()], up = () => !step();   /* up: Σταύρος sits on his stone */
  let mine = false, greets = null, slate = null, builds = false, haste = false, wrecked = false, said = 0, pens = 0, bad = null, waits = 0;   /* greets: the step whose first words have been said. slate: the step whose board hangs there. wrecked: a wrong bridge has fallen, and what stood there before is gone. bad: the line that is red */
  const EDGE = { despo: P.despo.ravine };   /* she stands where the bridge begins and looks on: so one sees her beside what she speaks of */
  const seen = new Set(), once = new Set();   /* the rules he has seen build what they should, 'S → aSb', and by the name they have afterwards, 'X → aXb'. once: what is said once per visit */

  /* ---------- The board ---------- */
  const B = lay(createSlab(game, board(0), {
    id: 'crane', ...slabAt,
    on: {
      write({ line, leaves }) {
        if (line === bad) bad = null;
        keepText(mem, 'rules', text()); keep(); if (leaves) return;
        if (!step() && !once.has('chooses') && B.missing === 1) { once.add('chooses'); tell('granny', T().chooses); }
        if (step() === 2 && !line && !B.lines.some(l => l.left === 'Y')) { dresses(); if (!once.has('second')) { once.add('second'); tell('despo', T().second, { shows: [SECOND] }); } }
      },
      panel() { const el = B.panel(); if (el) panel(`slate ${++pens}`, () => el); else if (!builds) panel(null); }
    }
  }), 'crane');
  /** What he has written, a rule in every line. A line with nothing in it says nothing. */
  function text() { return B.lines.filter(l => l.body).map(l => `${l.left} → ${l.body.join('') || 'ε'}`).join('\n'); }
  /** What stands on it: in the second step the board of the first one, until he has seen what is missing. */
  function dresses(now = false) { slate = step() === 1 && !mem.gap ? 0 : Math.min(2, step()); return B.set(board(slate, mem.rules?.text), { now }); }
  const written = () => B.lines.some(l => l.open && l.body !== null && (step() !== 1 || l.left !== S_ || l.body.length)), there = r => near(h, P.board, r);
  /** Before he may write: what it is about, once per visit, and only as long as the step has nothing written yet. */
  const greeted = () => greets === step() || step() > 2 || written();
  async function hello() {
    if (greets === step()) return;
    greets = step();
    if (step() === 1 && !mem.gap) { greets = null; await tell('despo', T().hello, { shows: [FIRST, STEEP, FIRST] }); did('gap'); return; }
    await tell('granny', step() === 1 ? T().board : T().hello, { shows: [[null, B.view], [B.view], [SECOND, WHOLE, B.view]][step()] });
  }

  /** Whoever is to speak is there. If somebody cannot come he hears it all the same. */
  function comes(who, dt) { if (!near(who, h, HEARS - 1) && (waits += dt) < 5) return false; waits = 0; return true; }

  /* ---------- What is on the screen while it builds ---------- */
  function shows() {
    const box = document.createElement('div'), rule = word('S'), makes = word('S', { name: 'Λέξη' }), quick = button('Πιο γρήγορα', () => { haste = true; quick.disabled = true; }, { key: 'KeyE' });
    box.className = 'makes'; box.innerHTML = `<style>${LOOK}</style>`; rule.classList.add('rule'); rule.hidden = true; box.append(rule, makes, quick); panel('makes', () => box);
    return { rule(r, look = '') { rule.hidden = !r; if (r) rule.set(`${r.sign}→${r.body ? r.body.join('') || 'ε' : ''}`); rule.look(look); }, word(w, i = null) { makes.set(w.map(x => x.c).join(''), i !== null && i >= 0 ? i : null); }, look: k => makes.look(k), quick };
  }

  /* ---------- The lever ---------- */
  const see = (s, v, secs = .9) => s.look(typeof v === 'function' ? v(innerWidth, innerHeight) : v, { secs }), slateView = () => B.view(innerWidth, innerHeight);
  async function pulls() {
    if (builds || busy()) return;
    if (step() === 1 && !mem.gap) return void hello();   /* he has not seen yet what is missing, and from here one sees it */
    if (slate !== step()) await dresses(true);
    const at = stage(), rules = B.rules(), v = judge(rules, at), said_ = v.ok ? [] : verdict(at, v), fine = v.ok || said_.length > 1, first = !mem.tries, all = step() > 1;
    mem.tries = (mem.tries ?? 0) + 1; keep();
    builds = true; haste = false; let help = null;
    await act(G.builds, async s => {
      const on = async p => { await p; await s.wait(0); }, rule = i => `${rules[i].sign} → ${rules[i].body.join('') || 'ε'}`; let ui = null, w = [{ c: S_, space: [0, all ? 13 : 9] }];
      try {
        B.lock(true); B.blame(bad = null); wrecked = true; h.face(P.lever.x, P.lever.z); h.freeze('calm'); crane.lever(true); await s.wait(.45);
        const E = () => talking() ? false : void (haste = true); game.keys({ KeyE: E, Enter: E, Space: E }, { free: false }); ui = shows();
        see(s, all ? WHOLE : FIRST); const fast = () => haste, told = first ? tell('despo', L.CRANE.alone) : null;
        ui.word([], null); await on(bridge.clear({ fast, over: all ? 'both' : 'one' })); ui.word(w); if (told) await on(told); await s.wait(haste ? .1 : .5);
        for (const x of v.steps) {
          const known = seen.has(rule(x.line)), quick = () => haste || known;
          B.shine(x.line); ui.rule(rules[x.line]); ui.word(w, w.findIndex(q => q.c === x.sign)); if (all && x.sign === 'Y') see(s, SECOND); await s.wait(quick() ? .05 : .35);
          w = rewrites(w, x, rules[x.line].body); await on(bridge.step(x, { fast: quick, spare: fine && up() })); ui.word(w);
          if (fine && up() && x.lay.some(l => l.place === 2 && l.letter === 'a')) await on(crane.down({ fast }));   /* the third a is his */
        }
        B.shine(null); ui.rule(null); ui.look(fine ? 'good' : 'bad'); crane.lever(false); ui.quick.hidden = true;
        if (fine) await right(s, said_, v, ui, on, fast); else help = await fails(s, v, ui, on, fast, at, rules);
      } finally { builds = false; game.keys(null); h.freeze(false); B.lock(false); B.shine(null); panel(null); s.look(null, { secs: .8 }); }
    });
    builds = false; if (help) tell('granny', help);
  }

  /** It does not hold, and one sees why. */
  async function fails(s, v, ui, on, fast, at, rules) {
    const n = wrong(`crane ${at}`), T = L.CRANE[at];
    if (v.steps.length && up()) await Promise.all([on(crane.dip({ fast })), on(tell('stavros', L.CRANE.dips[Math.min(n, 3) - 1]))]);
    await on(bridge.fall(v.end, { fast })); await s.wait(.3); game.lost(SKILLS[at](v), { spot: `crane ${at}` });
    /* what she says of it, and with it the rule that did it, in red as on the board */
    B.blame(bad = v.line); if (v.line !== null) ui.rule(rules[v.line], 'bad'); if (step() > 1) see(s, WHOLE); await on(tell('despo', verdict(at, v)));
    return teaches(at, T.help, v, rules, n);
  }

  /** It stands. */
  async function right(s, said, v, ui, on, fast) {
    const at = stage(), T = L.CRANE[at], was = step();
    if (said.length) {   /* all but a line or two: she changes them herself, and it goes on as if he had written it */
      await on(tell('despo', [said[0]])); see(s, slateView()); await s.wait(.7);
      await on(Promise.all([B.rewrite(v.fix ?? truth(v.sign), { fast }), tell('despo', [said[1]])])); await s.wait(.4); see(s, was > 1 ? WHOLE : FIRST);
    }
    keepText(mem, 'rules', text()); for (const r of text().split('\n')) seen.add(r).add(r.replaceAll(S_, 'X')); wrecked = false;
    game.won(SKILLS[at](v, true), { spot: `crane ${at}`, hard: mem.fails?.[`crane ${at}`] ? 1 : 2 }); did('step', was + 1); game.sound('yes', h);
    if (was > 1) { see(s, WHOLE); ui.word([...WORD].map(c => ({ c }))); bridge.open(true); await goes(s); game.note('exam-bridges'); }
    await on(tell('despo', T.done));
    if (was === 1) await second(s, on);
  }
  /** The lines of this sign as they should be, for the lines of the board that are his. */
  const truth = sign => { const say = board(step(), RIGHT[step()]).lines.filter(l => l.left === sign); return B.lines.flatMap((l, line) => l.left === sign ? [{ line, body: say.shift().body }] : []); };
  /** The wagonette goes over it, and in a hurry as soon as he is in one. */
  async function goes(s) { let there = false, quick = haste; const go = () => { room.cart.go('over', { fast: quick }).then(() => { there = true; }); }; go(); while (!there) { await s.wait(.1); if (haste && !quick) { quick = true; go(); } } }
  /** From the first arch to both of them: S is all of it now, so what builds the first one is called X from here on. */
  async function second(s, on) {
    greets = 2; panel(null); see(s, SECOND); await on(tell('despo', L.CRANE.pieces.hello.slice(0, 1))); see(s, WHOLE); await on(tell('granny', L.CRANE.pieces.hello.slice(1, 2)));
    see(s, slateView()); await on(tell('granny', [L.CRANE.pieces.hello[2]])); await on(B.rename('S', 'X')); await on(dresses()); await s.wait(.5);
  }

  /* ---------- Afterwards ---------- */
  /** What stood there before stands there again, as soon as nobody looks at it. */
  function mends() { if (!wrecked || builds || busy() || talking() || [[25, .6], [20.5, .6], [13, .6]].some(([x, y]) => walks.seen({ x, y, z: 0 }))) return; wrecked = false; bridge.put(BUILT[step()], { now: true }); }
  const wants = () => asked(stage(), B.lines, { pen: B.writing, bad });

  return {
    view: () => B.writing !== null ? B.view : null,
    goal(now) { const { asks, line } = wants(); return GOAL.crane(mem, { ...now, asks, builds, away: !written() && !there(7) && B.writing === null, mark: line !== null && asks ? B.where(line) ?? undefined : undefined }); },
    people: () => EDGE,
    spots: [{ id: 'crane-lever', get x() { return P.lever.x; }, get z() { return P.lever.z; }, w: .5, d: .5, reach: 1.5, verb: 'Τράβα', title: 'Μοχλός του γερανού', peck: true, when: () => mine && !builds && B.writing === null && !B.busy && game.time - said > 1, do: pulls }],
    update(dt, time, who, mine_) {
      if (game.ui?.saying) said = game.time;
      mine = mine_; if (!mine) return void (B.locked || B.lock(true));
      if (step() === 1 && !mem.gap) {
        if (!B.locked) B.lock(true);
        if (!busy() && !talking() && near(h, P.edge, 4.4) && comes(WHO.despo, dt)) hello();
      } else if (!builds && !busy()) {
        if (slate !== step() && there(9)) dresses();
        if (!greeted() && there(6.5) && !talking() && comes(WHO.granny, dt)) hello();
        const shut = !greeted() || greets === step() && talking() && !written() && B.writing === null; if (B.locked !== shut && !B.busy) B.lock(shut);
      }
      mends();
    },
    load() { builds = haste = wrecked = false; greets = slate = bad = null; waits = 0; seen.clear(); once.clear(); dresses(true); B.lock(true); },
    begun: () => step() < 3 && written(), restart() { keepText(mem, 'rules', undone(step(), mem.rules?.text)); },
    stop() { B.write(null); }
  };
}
/** What a mistake says about him, and what a bridge that stands does. */
const SKILLS = {
  pairs: () => ['grammar-outside-in'], middle: (v, stands) => stands ? ['grammar-outside-in', 'grammar-step-count'] : v.sign === S_ ? ['grammar-outside-in'] : ['grammar-step-count'],
  pieces: (v, stands) => stands ? ['grammar-side-by-side', 'grammar-split-sum'] : v.sign === S_ ? ['grammar-side-by-side'] : ['grammar-split-sum']
};

/* ================ Over it ================ */
export function createCrossing(ctx) {
  const { game, mem, room, P, WHO, hero: h, lines: L, did, tell, exam, panel, word, busy, talking, pause } = ctx, T = L.CROSSING, { bridge } = room;
  const EDGE = { despo: P.despo.ravine }, THERE = {};
  let count = 0, over = false, asks = false, told = false, chip = null;   /* count: so many letters of the word he has walked over. told: grandma has said where one goes from here */
  const lights = (list, on) => { for (const p of list) bridge.light(p, on); }, dark = () => lights([...WORD].keys(), false), done = () => !!(mem.sheets?.stavros || mem.over?.stavros);
  function anew() { count = 0; dark(); panel(null); chip = null; }
  /** Every b with its a or its c. */
  async function mates() { dark(); for (const two of MATES) { await pause(.45); lights(two, true); } }
  function crossed() {
    over = false; chip?.look('good'); did('crossed');
    tell('granny', T.done, { shows: [WHOLE], between: i => { if (!i) mates(); if (i === 1) { panel(null); dark(); } } });
  }
  async function paper() { if (asks) return; asks = true; try { await exam('stavros', JUN26_2A, { give: T.paper, after: T.written, award: 'june-2a', seat: 'stack', skills: ['exam-grammar-answer', 'grammar-split-sum'], view: WHOLE }); } finally { asks = false; } }
  return {
    goal: now => GOAL.crossing(mem, { ...now, over }), talk: { stavros: () => void paper() }, people: () => mem.crossed ? THERE : EDGE,
    update(dt, time, who, mine) {
      if (!told && done() && !talking() && !busy() && !asks) { told = true; tell('granny', L.ROPE.up); }
      if (!mine || mem.crossed || busy()) return;
      const p = Math.abs(h.z) < 1.9 ? bridge.under(h.x) : null; over = p !== null || h.x < 29 && h.x > 10;
      if (h.x > 29.4 && count) anew();
      const far = h.x < 9.7, to = far ? 12 : p ?? -1;
      while (count <= to) { bridge.light(count, true); game.sound(WORD[count], h); count++; chip ??= word('', { name: 'Λέξη' }); chip.set(WORD.slice(0, count)); panel('word', () => chip); }
      if (far) crossed();
    },
    load() { count = 0; over = asks = false; chip = null; told = done(); }, stop() { over = false; dark(); }
  };
}
