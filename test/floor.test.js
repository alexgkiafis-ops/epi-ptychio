/* An automaton on the ground (src/courses/k25/land): where its pieces are, building it with the hands and walking a word on it. No picture. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { LANTERNS, LIGHT, TOLLS, TURNSTILE } from '../src/courses/k25/coast/play.js';
import { createHands } from '../src/courses/k25/land/hands.js';
import { createPlan } from '../src/courses/k25/land/plan.js';
import { accepts, problems } from '../src/theory/automata.js';
import { layout } from '../src/ui/drawing.js';

const ALL = [TURNSTILE, LIGHT, TOLLS, ...LANTERNS], far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function floor(machine, o = {}) {
  const log = [], on = Object.fromEntries(['ready', 'press', 'back', 'step', 'end', 'wrong', 'take', 'lay', 'drop', 'start', 'final'].map(k => [k, (...a) => log.push([k, ...a])]));
  const plan = createPlan(machine), hands = createHands(machine, { plan, on, ...o });
  let at = { x: 1e3, z: 1e3 };
  /** Straight there, a step of a fast runner at a time. */
  const go = (x, z) => { const n = Math.ceil(Math.hypot(x - at.x, z - at.z) / .4), from = at; if (from.x < 1e3) for (let i = 1; i < n; i++) hands.feel(from.x + (x - from.x) * i / n, from.z + (z - from.z) * i / n); at = { x, z }; hands.feel(x, z); };
  const f = {
    log, plan, hands, go, names: () => log.map(e => e[0]), last: name => log.filter(e => e[0] === name).at(-1)?.[1],
    disc(id) { const q = plan.state(id), w = plan.world(q.x, q.y); go(w.x, w.z); },
    plate(from, letter) { const p = plan.rails(hands.moves).find(w => w.from === from && w.letters.includes(letter)).plates[letter], w = plan.world(p.x, p.y); go(w.x, w.z); }
  };
  return f;
}
const word = (f, w) => { f.hands.walk(w); f.disc(f.hands.reading.from); for (const l of w) { const { at } = f.hands.reading, to = f.hands.to(at, l); f.plate(at, l); f.disc(to); } };

test('the page is the world, turned to whoever reads it', () => {
  for (const m of ALL) {
    const p = createPlan(m);
    for (const q of m.states) { const w = p.world(p.state(q.id).x, p.state(q.id).y); assert.ok(Math.hypot(w.x - q.x, w.z - q.y) < 1e-9); }
    /* The start is on the left of what comes next, for whoever comes along the road. */
    assert.ok(p.states[0].x < p.states[1].x - 1, m.id);
  }
  const t = createPlan(TURNSTILE);
  for (const q of ['locked', 'open']) assert.equal(Math.round(t.state(q).loop), 0, 'both loops stand above, clear of the > and of each other');
});

test('floor and paper are one drawing', () => {
  for (const m of ALL) {
    const p = createPlan(m), paper = layout(p.drawing);
    for (const q of m.states) assert.deepEqual(p.mark(q.id), paper.state(q.id).mark);
    for (const w of p.rails(m.moves)) {
      const its = paper.route(w.from, w.to).pts, top = pts => Math.max(...pts.map(([x, y]) => far({ x, y }, p.state(w.from))));
      if (!w.loop) { assert.deepEqual(w.pts, its); continue; }
      /* A loop has the same feet and the same height. */
      for (const i of [0, -1]) assert.ok(Math.hypot(w.pts.at(i)[0] - its.at(i)[0], w.pts.at(i)[1] - its.at(i)[1]) < 1e-6);
      assert.ok(Math.abs(top(w.pts) - top(its)) < .1 * p.r, `${m.id} ${top(w.pts)} ${top(its)}`);
    }
  }
});

test('two sockets never answer the same E, and nothing lies on them', () => {
  for (const m of ALL) {
    const p = createPlan(m), all = m.miss.map(k => ({ ...p.socket(...k), of: k[0] }));
    for (const a of all) {
      for (const b of all) if (a !== b) assert.ok(far(a, b) > 1.7 * p.s, `${m.id} ${far(a, b)}`);
      for (const w of p.rails(p.states.flatMap(q => p.states.map(o => [q.id, 'a', o.id])))) for (const [x, y] of w.pts) assert.ok(far(a, { x, y }) > .4 * p.s, `${m.id}: a rail runs over a socket`);
      for (const q of p.states) assert.ok(far(q, a) > p.r, 'a socket is at the rim');
    }
  }
});

test('no plate lies on another one or on a disc', () => {
  for (const m of ALL) {
    const p = createPlan(m), plates = p.rails(m.moves).flatMap(w => Object.values(w.plates));
    plates.forEach((a, i) => plates.forEach((b, j) => { if (i < j) assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= p.size.plate - .01, `${m.id}`); }));
    for (const a of plates) for (const q of p.states) assert.ok(far(a, q) > p.r + .1, m.id);
  }
});

test('two letters on one arrow are one rail with two plates, a before b', () => {
  const p = createPlan(TOLLS), w = p.rails(TOLLS.moves).find(w => w.key === 'alarm>alarm');
  assert.deepEqual(w.letters, ['a', 'b']); assert.equal(p.rails(TOLLS.moves).length, 5);
  assert.ok(w.plates.a.x < w.plates.b.x - .1 || w.plates.a.y < w.plates.b.y - .1);
});

test('walking a word: plate, disc, end', () => {
  const f = floor(TURNSTILE);
  f.hands.walk('ba');
  assert.equal(f.hands.reading.ready, false);
  f.disc('locked');
  assert.deepEqual([f.hands.reading.ready, f.hands.reading.letter, f.hands.reading.at], [true, 'b', 'locked']);
  f.plate('locked', 'b'); assert.deepEqual(f.hands.reading.pressed, { from: 'locked', letter: 'b', to: 'open' });
  f.disc('open'); assert.deepEqual(f.last('step'), { from: 'locked', letter: 'b', to: 'open', i: 1, left: 'a', word: 'ba' });
  assert.equal(f.last('end'), undefined, 'a second ring does not end a word');
  f.plate('open', 'a'); f.disc('locked');
  assert.deepEqual(f.last('end'), { word: 'ba', at: 'locked', yes: false }); assert.equal(f.hands.reading.over, true);
  assert.ok(!f.names().includes('wrong'));
});

test('a loop: out to its plate and back into the same disc', () => {
  const f = floor(TURNSTILE);
  word(f, 'a');
  assert.deepEqual(f.names(), ['ready', 'press', 'step', 'end']); assert.equal(f.last('end').yes, false);
});

test('every short word ends as the theory says, on every machine', () => {
  const words = ['']; for (let i = 0; words[i].length < 4; i++) words.push(words[i] + 'a', words[i] + 'b');
  for (const m of ALL) for (const w of words) {
    const f = floor({ ...m, miss: [] });
    word(f, w);
    const M = { alphabet: m.alphabet, states: m.states.map(q => q.id), start: m.start, finals: m.finals, moves: m.moves };
    assert.deepEqual([f.last('end')?.word, f.last('end')?.yes, f.names().includes('wrong')], [w, accepts(M, w), false], `${m.id} ${w}`);
  }
});

test('wrong plate, wrong disc: said once, and nothing moves', () => {
  const f = floor(TURNSTILE);
  f.hands.walk('ab'); f.disc('locked');
  f.plate('locked', 'b'); f.hands.feel(...Object.values(f.plan.world(f.plan.rails(f.hands.moves).find(w => w.key === 'locked>open').plates.b.x, f.plan.rails(f.hands.moves).find(w => w.key === 'locked>open').plates.b.y)));
  assert.equal(f.names().filter(n => n === 'wrong').length, 1);
  assert.deepEqual([f.last('wrong').kind, f.last('wrong').got, f.last('wrong').want, f.last('wrong').at], ['letter', 'b', 'a', 'locked']);
  f.disc('open');
  assert.deepEqual([f.last('wrong').kind, f.last('wrong').to, f.last('wrong').arrow], ['disc', 'open', { from: 'locked', letter: 'a', to: 'locked' }]);
  assert.equal(f.hands.reading.i, 0);
  f.disc('locked'); f.plate('locked', 'a'); f.disc('locked');
  assert.deepEqual([f.hands.reading.i, f.hands.reading.letter], [1, 'b']);
});

test('whoever steps on the plate and turns back has read nothing', () => {
  const f = floor(TURNSTILE);
  f.hands.walk('b'); f.disc('locked'); f.plate('locked', 'b'); f.disc('locked');
  assert.deepEqual([f.hands.reading.pressed, f.hands.reading.i, f.last('back')?.letter], [null, 0, 'b']);
});

test('straight from disc to disc, between the two lanes, is the arrow that leads there', () => {
  const f = floor(TURNSTILE);
  f.hands.walk('ba'); f.disc('locked'); f.disc('open'); f.disc('locked');
  assert.deepEqual([f.last('end')?.word, f.names().includes('wrong')], ['ba', false]);
});

test('walking freely writes the word, and the end may come more than once', () => {
  const f = floor(TURNSTILE);
  f.hands.walk(null); f.disc('locked');
  f.plate('locked', 'a'); f.disc('locked'); f.plate('locked', 'b'); f.disc('open');
  assert.equal(f.hands.reading.word, 'ab');
  assert.deepEqual(f.hands.end(), { word: 'ab', at: 'open', yes: true }); assert.equal(f.hands.reading.over, true); assert.equal(f.hands.end(), null);
  f.plate('open', 'a'); assert.equal(f.hands.reading.over, false); assert.equal(f.hands.end(), null, 'not in the middle of an arrow');
  f.disc('locked'); assert.deepEqual(f.hands.end(), { word: 'aba', at: 'locked', yes: false });
  f.hands.rest(); assert.equal(f.hands.reading, null);
});

test('the empty word ends where it begins', () => {
  const f = floor({ ...TOLLS, miss: [] });
  f.hands.walk(''); f.disc('locked');
  assert.deepEqual(f.last('end'), { word: '', at: 'locked', yes: true });
});

test('an arrow is taken, laid, lifted and dropped', () => {
  const f = floor(LIGHT), h = f.hands;
  assert.deepEqual(h.missing, [['low', 'a']]);
  assert.equal(h.take('low', 'b'), false, 'what grandma laid stays'); assert.ok(h.take('low', 'a')); assert.deepEqual(h.held, { from: 'low', letter: 'a' });
  assert.equal(h.take('low', 'a'), false); assert.equal(h.lay(null), false);
  f.disc('high'); assert.ok(h.lay()); assert.equal(h.to('low', 'a'), 'high'); assert.deepEqual(problems(h.machine), []); assert.equal(h.held, null);
  h.take('low', 'a'); assert.equal(f.last('take').lifted, true); h.drop(); assert.equal(h.to('low', 'a'), null); assert.deepEqual(h.missing, [['low', 'a']]);
});

test('what the player built is a text, and what is broken is nothing', () => {
  const f = floor(TOLLS, { yours: { start: true, finals: true } }), h = f.hands;
  assert.deepEqual([h.start, h.finals, h.moves, h.missing.length], [null, [], [], 6]);
  for (const [p, l, q] of TOLLS.moves) { h.take(p, l); h.lay(q); }
  h.put('start', 'open'); h.put('start', 'locked'); h.put('final', 'alarm'); h.put('final', 'alarm'); h.put('final', 'locked'); h.put('final', 'open');
  assert.deepEqual([h.start, h.finals], ['locked', ['locked', 'open']]);
  assert.ok(accepts(h.machine, 'bab') && !accepts(h.machine, 'baa'));
  const text = h.text(), g = floor(TOLLS, { yours: { start: true, finals: true } }).hands;
  g.load(text); assert.deepEqual(g.machine, h.machine); assert.equal(g.text(), text);
  g.take('open', 'a'); g.clear(); assert.deepEqual([g.start, g.finals, g.moves, g.held], [null, [], [], null]);
  for (const t of ['', undefined, null, '{"moves":[["open"', '[]', '{"moves":[["nobody","a","open"],["open","a","nowhere"],3],"start":7,"finals":["x"]}']) { g.load(t); assert.deepEqual([g.start, g.finals, g.moves], [null, [], []]); }
  const l = floor(LIGHT).hands; assert.equal(l.put('start', 'low'), false, 'the > of the lighthouse is not his'); l.clear(); assert.equal(l.start, 'off'); assert.equal(l.moves.length, 5);
});
