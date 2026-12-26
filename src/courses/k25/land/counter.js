/* A machine that counts, as well as circles can (docs/places/plain.md, 4: the silo). One row: Λάθος, 0, 1, 2, and empty places for 3 and 4. a goes one to the right, over the
   row, and b one to the left, under it. At the last circle an a turns back into the same one: from there on it does not know how many there are. Below it is a floor (floor.js).
   It knows two numbers: what the machine believes, which is the circle he stands on, and what is really there, sack for sack. While nothing is there b does not open. So he comes
   to «Λάθος» only when the machine believes that the ramp is empty and it is not.

     const counter = createCounter(game, placed(COUNTER, room.floors.counter), { y: 1, see, on, silent });   scene.add(counter.group), solids, spots, update as with a floor
       machine    { id, x, y, face, r, step, upto, most, post }   x, y: the middle of the row, x, z of the world. step: from one circle to the next. upto: it counts as far as
                  this in the beginning. most: the last place there is. The ready one: COUNTER of floor-plain.js
       see        [{ x, z, up }…] what else belongs into counter.frame: the ramp with the sacks on it. up: metres over the ground
       on         ready()    he stands on 0, the ramp is empty and the word begins
                  step({ letter, shows, real, word, from, to })     one letter. shows: the number of the circle, null on Λάθος. real: how many sacks there are now
                  refused('b')    there is no sack to take: the arrow stays shut, he is set back on his circle, and the word is as it was
                  end({ word, yes, shows, real, right })            yes: what it said, all of them are in. right: is that true
                  press(arrow)  back(arrow)  wrong(e)     as in a floor
     counter.walk(prefix)       resume a word, or with no prefix he walks as he likes, from 0 on, and every arrow is a letter       counter.end()  «Τέλος λέξης»: the word is over, on.end      counter.rest()
     counter.reading            as floor.reading      counter.word  counter.shows  counter.real
     await counter.grow()       the next circle comes up, and the loop goes over to it by itself. false: there is no place left       counter.upto
     counter.marks(true, word)  under the circles where he stood in this word stand in chalk the sacks that were really there: one under 1, and under 2 two and three. As far as the
                                moment when the same circle meant two numbers, and that one blinks: what came after it is wrong already. word: of this one, although nobody has
                                walked it. false: gone
     counter.twice              that circle, or null      counter.counts  the two numbers, [2, 3], for whoever says it
     counter.text()  counter.load(text)  counter.clear()     how far it counts · back again, up or down, at once · as in the beginning
     run lamp light sign show hint blame where inside frame    of the floor. On a screen that is held upright counter.frame is a window that goes along with him

   Without a picture, for the tests    chain(upto) → { alphabet, states, start, finals, moves } for src/theory/automata.js
     count(word, upto) → { shows, real, yes, right }, or null: nobody can walk this word, because a b came while nothing was there */
import { createFloor } from './floor.js';

const AB = ['a', 'b'], LOST = 'lost';
const arrows = upto => [[LOST, 'a', LOST], [LOST, 'b', LOST], ...Array.from({ length: upto + 1 }, (_, i) => [[`${i}`, 'a', `${Math.min(i + 1, upto)}`], [`${i}`, 'b', i ? `${i - 1}` : LOST]]).flat()];
export const chain = upto => ({ alphabet: [...AB], states: [LOST, ...Array.from({ length: upto + 1 }, (_, i) => `${i}`)], start: '0', finals: ['0'], moves: arrows(upto) });
/** One letter more, for both of them at once: what it believes, and what is there. */
const next = ({ shows, real }, letter, upto) => ({ shows: shows === null ? null : letter === 'a' ? Math.min(shows + 1, upto) : shows ? shows - 1 : null, real: real + (letter === 'a' ? 1 : -1) });
const verdict = s => { const yes = s.shows === 0; return { ...s, yes, right: yes === (s.real === 0) }; }, FRESH = { shows: 0, real: 0 };
export function count(word, upto) { let s = FRESH; for (const l of word) { if (l === 'b' && !s.real) return null; s = next(s, l, upto); } return verdict(s); }

export function createCounter(game, { id = 'counter', x = 0, y: z = 0, face = Math.PI, r = 1.3, step = 3.7, upto = 2, most = 4, post }, { y = 0, on = {}, silent = false, see = [] } = {}) {
  const at = i => { const d = (i - (most + 1) / 2) * step; return { x: x - d * Math.cos(face), y: z + d * Math.sin(face) }; }, tell = (what, ...a) => on[what]?.(...a);
  const machine = {
    ...chain(upto), id, face, r, arcs: true, near: true, window: 3.2 * step, below: 1.6 * r + 1.9, miss: [], down: Array.from({ length: most - upto }, (_, i) => `${upto + 1 + i}`),
    states: [{ id: LOST, name: 'Λάθος', loop: 0, ...at(0) }, ...Array.from({ length: most + 1 }, (_, i) => ({ id: `${i}`, name: `${i}`, loop: 30, ...at(i + 1) }))]
  };
  const first = upto;
  let now = { ...FRESH }, word = '', stood = new Map(), twice = null, chalked = false;   /* twice: the circle where he stood with two different numbers of sacks. What came after that is not chalked: the machine is wrong from there on */
  const stand = ({ shows, real }) => { if (twice || shows === null) return; const circle = `${shows}`, l = stood.get(circle) ?? []; if (l.length && !l.includes(real)) twice = circle; if (!l.includes(real)) l.push(real); stood.set(circle, l); if (chalked) chalk(); };
  const afresh = () => { stood = new Map(); twice = null; stand(FRESH); };
  const floor = createFloor(game, machine, { y, post, see, silent, opens: ({ letter }) => letter === 'a' || now.real > 0, on: {
    refused(e) { tell('refused', e.letter); },
    ready() { now = { ...FRESH }; word = ''; afresh(); tell('ready'); },
    step(e) { now = next(now, e.letter, upto); word += e.letter; stand(now); tell('step', { letter: e.letter, ...now, word, from: e.from, to: e.to }); },
    end() { tell('end', { word, ...verdict(now) }); },
    press: e => tell('press', e), back: e => tell('back', e), wrong: e => tell('wrong', e)
  } });

  /* ---------- Chalk: how many there really were ---------- */
  /* Under each circle, clear of the arrows that go left there, the ramp as somebody draws it who counts: a line with the sacks on it, one for each number. The circle where it is
     two numbers calls for him. */
  let called = false;   /* the circle blinks because of the chalk, and not because the place asked for it */
  const signs = new Map(), W = 2 * r + .5, ROW = .98, LOW = 1.6 * r;
  function sack(p, x, y, k) { p.line([[-.3, 0], [-.42, -.3], [-.32, -.54], [-.12, -.68], [-.2, -.9], [.2, -.9], [.12, -.68], [.32, -.54], [.42, -.3], [.3, 0]].map(([a, b]) => [x + a * k, y + b * k]), { line: .05 * k, close: true, ink: '#fff', fill: '#fff' }); }
  function chalk() {
    for (const q of floor.plan.states) {
      const list = chalked ? (stood.get(q.id) ?? []).filter(n => n) : [], H = 2 * ROW + .1;
      if (!signs.has(q.id)) { if (!list.length) continue; signs.set(q.id, game.writing({ on: floor.group, at: { x: q.x, y: .02, z: q.y + LOW + H / 2 }, face: 'up', look: Math.PI, w: W, h: H, worn: .22, text: '' })); }
      const w = signs.get(q.id); w.show(list.length > 0);
      if (list.length) w.draw(p => list.forEach((n, i) => { const k = Math.min(.84, (W - .1) / n / .94), y = ROW * (i + 1) - .06, half = n * .47 * k; p.line([[W / 2 - half, y], [W / 2 + half, y]], { line: .07, ink: '#fff' }); for (let j = 0; j < n; j++) sack(p, W / 2 + (j - (n - 1) / 2) * .94 * k, y - .05, k); }));
    }
    const calls = chalked && !!twice; if (calls || called) floor.hint(calls ? { state: twice } : null); called = calls;
  }

  async function grow({ now: at = false } = {}) {
    if (upto >= most) return false;
    const last = `${upto}`, one = `${++upto}`;
    floor.raise(one); floor.wire([[last, 'a', one], [one, 'a', one], [one, 'b', last]], at ? {} : { carry: [[last, last], [one, one]] });
    if (at) floor.hurry(); else if (!silent) game.sound?.('lay-a', floor.where({ state: one }));
    return true;
  }
  const own = Object.create(floor, {
    upto: { get: () => upto }, word: { get: () => word }, shows: { get: () => now.shows }, real: { get: () => now.real }, twice: { get: () => twice }, counts: { get: () => twice && [...stood.get(twice)] },
    update: { value(dt, time, who) { floor.update(dt, time, who); for (const [q, w] of signs) w.tint(chalked && q === twice && Math.sin(time * 6.5) < 0 ? '#ffe34d' : '#ffffff'); } }
  });
  return Object.assign(own, {
    walk(prefix = '') {
      word = prefix; now = FRESH; afresh();
      for (const l of word) stand(now = next(now, l, upto));
      floor.walk(null, { once: true, prefix, from: now.shows === null ? LOST : String(now.shows) }); return own;
    }, grow,
    marks(yes = true, of = null) {
      if (yes && of !== null) { afresh(); let s = FRESH; for (const l of of) stand(s = next(s, l, upto)); }
      chalked = !!yes; floor.lower(chalked); chalk(); return own;
    },
    text: () => JSON.stringify({ upto }),
    load(t) {
      let n = null; try { n = JSON.parse(t).upto; } catch { /* a text that was cut off is no text */ }
      n = Number.isInteger(n) ? Math.max(first, Math.min(n, most)) : first;
      while (upto < n) void grow({ now: true });
      while (upto > n) { floor.sink(`${upto--}`); floor.wire([[`${upto}`, 'a', `${upto}`]]); floor.hurry(); }
      return own;
    },
    clear: () => own.load('')
  });
}
