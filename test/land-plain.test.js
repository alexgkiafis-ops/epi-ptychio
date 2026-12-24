/* What stands on the ground of the Κάμπος, without a picture: the rails of an expression (land/track.js) and an automaton with several lanterns (land/crowd.js). */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createCrowd, trace } from '../src/courses/k25/land/crowd.js';
import { createPlan } from '../src/courses/k25/land/plan.js';
import { close, createNet, createWalk, room, route, spell } from '../src/courses/k25/land/track.js';
import { accepts, differ, reversal, run } from '../src/theory/automata.js';
import { accepts as fits, parse, print } from '../src/theory/regex.js';

const all = n => { const out = ['']; for (let i = 0; out.length < 2 ** (n + 1) - 1; i++) out.push(out[i] + 'a', out[i] + 'b'); return out; };
const TEXTS = ['ab', 'a ∪ b', 'a*', '(b ∪ ba)*', '(ab)*', 'ab*', 'b*a*', 'ε', 'a ∪ ε', 'ab ∪ b', '(a ∪ b)*a', 'a ∪ a(a ∪ b)*a', 'b*(a ∪ ε)b*(a ∪ ε)b*', 'b*(a ∪ ab)*', '(a*b*)*', '(b)*(aa* ∪ ε)', '((a ∪ b)(a ∪ b))*'];

test('the rails give the words of the expression, and no others', () => {
  for (const t of TEXTS) { const tree = parse(t), net = createNet(tree); for (const w of all(6)) assert.equal(route(net, w).yes, fits(tree, w), `${t}: ${w || 'ε'}`); }
});
test('the expression is written as everywhere', () => { for (const t of TEXTS) { const text = spell(parse(t)).map(o => o.text).join(''); assert.equal(text, t.replace('(b)', 'b')); assert.deepEqual(print(parse(text)), print(parse(t))); } });
test('it says how much room it takes', () => {
  for (const t of TEXTS) { const r = room(parse(t)), { box } = createNet(parse(t), { fit: 1e3 }); assert.ok(Math.abs(box.y0 + r.up) < .1 && Math.abs(box.y1 - r.down) < .1 && Math.abs(box.x1 - .3 - r.long) < .1, t); }
  assert.ok(createNet(parse('b*(a ∪ ε)b*(a ∪ ε)b*'), { fit: 40 }).s > .99, 'the longest of the plan fits into its place');
  assert.equal(createNet(parse('ab'.repeat(20)), { fit: 40 }).fits, false);
});
test('a curve closes before any part, and the plates stay where they are', () => {
  const whole = parse('(ab)*'), at = t => createNet(t).edges.filter(e => e.plate).map(e => [e.letter, e.plate.x, e.plate.y].join());
  assert.equal(print(close(whole, [], null)), 'ab'); assert.equal(print(close(whole, [], 0)), '(ab)*'); assert.equal(print(close(whole, [], 1)), 'ab*');
  for (const i of [0, 1]) assert.deepEqual(at(close(whole, [], i)), at(close(whole, [], null)));
  assert.equal(spell(whole, { ask: [] }).map(o => o.text).join(''), '(ab)?');
});

/** Somebody who walks along the edges, a step at a time. */
function walker(text, word, face = Math.PI) {
  const tree = parse(text), net = createNet(tree, { x: 3, z: -5, face }), log = [], on = new Proxy({}, { get: (_, k) => e => log.push([k, e]) }), walk = createWalk(net, { word, tree, on });
  let at = null;
  const go = (px, py) => { const from = at ?? { x: px, y: py }, n = Math.max(1, Math.ceil(Math.hypot(px - from.x, py - from.y) / .25)); for (let i = 1; i <= n; i++) { const w = net.world(from.x + (px - from.x) * i / n, from.y + (py - from.y) * i / n); walk.feel(w.x, w.z); } at = { x: px, y: py }; };
  const f = { net, walk, log, go, along(e) { for (const [x, y] of e.pts) go(x, y); }, start() { go(0, 0); }, plate(e) { go(e.plate.x, e.plate.y); }, last: k => log.filter(e => e[0] === k).at(-1)?.[1], count: k => log.filter(e => e[0] === k).length };
  return f;
}
test('whoever walks along the rails writes the word', () => {
  for (const t of TEXTS.slice(0, 14)) for (const w of all(4)) for (const face of [Math.PI, .7]) {
    const r = route(createNet(parse(t)), w); if (!r.yes) continue;
    for (const word of [w, null]) { const f = walker(t, word, face); f.start(); for (const { i } of r.edges) f.along(f.net.edges[i]); assert.deepEqual(f.last('end'), { word: w, yes: true, why: 'out' }, `${t} ${w} ${word === null}`); assert.equal(f.count('wrong'), 0, `${t} ${w}`); assert.equal(f.count('end'), 1); }
  }
});
test('rounds are counted', () => {
  const f = walker('a*', null), e = f.net.edges, loop = [e.find(o => o.letter), e.find(o => o.part === 'back')];
  f.start(); for (const o of [...loop, ...loop]) f.along(o); f.along(e.find(o => o.part === 'past')); f.along(e.find(o => o.part === 'out'));
  assert.equal(f.last('end').word, 'aa'); assert.equal(f.last('around').i, 2);
});
test('a word that does not come out ends with ΟΧΙ when every branch was tried', () => {
  const f = walker('(b ∪ ba)*', 'ab'), b = f.net.edges.filter(e => e.letter === 'b');
  f.start(); f.go(3, 0); f.plate(b[0]); assert.equal(f.last('wrong').kind, 'letter'); assert.equal(f.count('end'), 0);
  f.go(3, 0); f.plate(b[1]); assert.deepEqual(f.last('end'), { word: 'ab', yes: false, why: 'stuck' });
  const g = walker('(b ∪ ba)*', 'ab'); g.start(); g.along(g.net.edges.find(e => e.part === 'past')); g.along(g.net.edges.find(e => e.part === 'out')); assert.deepEqual(g.last('end'), { word: 'ab', yes: false, why: 'left' });
});
test('nobody is ever stuck: one goes back to the fork and takes the other branch', () => {
  const f = walker('(b ∪ ba)*', 'bab'), n = f.net, b = n.edges.filter(e => e.letter === 'b'), a = n.edges.find(e => e.letter === 'a'), back = n.edges.find(e => e.part === 'back');
  f.start(); f.go(3, 0); f.plate(b[0]); assert.equal(f.walk.reading.word, 'bab'); assert.equal(f.walk.reading.i, 1);
  f.along({ pts: b[0].pts.filter(p => p[0] > b[0].plate.x) }); f.along(back); f.plate(b[1]); assert.ok(f.last('wrong').dead, 'from here it does not go on, but the word can be done');
  f.go(3, 0); f.go(0, 0); assert.equal(f.count('ready'), 2, 'back at the > it begins again');
  f.go(3, 0); f.plate(b[0]); f.go(3, 0); f.plate(b[1]); assert.deepEqual([f.last('back').i, f.walk.reading.i], [0, 1]);
  f.plate(a); f.along({ pts: a.pts.slice(-6) }); f.along(back); f.plate(b[0]); f.along({ pts: b[0].pts.slice(-6) }); f.along(n.edges.find(e => e.part === 'out'));
  assert.equal(f.last('end').yes, true);
});
test('the empty word, and one that ends too early', () => {
  const f = walker('ab', ''); f.start(); assert.deepEqual(f.last('end'), { word: '', yes: false, why: 'short' });
  const g = walker('ab', 'a'); g.start(); g.plate(g.net.edges[0]); assert.deepEqual(g.last('end'), { word: 'a', yes: false, why: 'short' });
});
test('the cart stops where the word does not go on', () => {
  const r = (t, w) => { const o = route(createNet(parse(t)), w); return [o.yes, o.read, o.why, o.letter]; };
  assert.deepEqual(r('(b ∪ ba)*', 'ab'), [false, '', 'stuck', 'a']); assert.deepEqual(r('(ba)*', 'a'), [false, '', 'stuck', 'a']);
  assert.deepEqual(r('ba*', ''), [false, '', 'short', null]); assert.deepEqual(r('b* ∪ a*', 'ba'), [false, 'b', 'stuck', 'a']); assert.deepEqual(r('ab*', 'abb'), [true, 'abb', 'out', null]);
});

/* ---------- Several lanterns ---------- */
const MOUNTAIN = {
  id: 'mountain', face: Math.PI, alphabet: ['a', 'b'], start: 'q0', finals: ['q2'],
  states: [{ id: 'q0', name: 'q_0', x: 0, y: 0 }, { id: 'q1', name: 'q_1', x: 8, y: 0 }, { id: 'q2', name: 'q_2', x: 8, y: 8, loop: 90 }, { id: 'trap', name: 'Παγίδα', x: 0, y: 8, loop: 270 }],
  moves: [['q0', 'b', 'q1'], ['q1', 'b', 'q2'], ['q2', 'a', 'q2'], ['q2', 'b', 'q2'], ['q0', 'a', 'trap'], ['q1', 'a', 'trap'], ['trap', 'a', 'trap'], ['trap', 'b', 'trap']]
};
const PLAIN = { ...MOUNTAIN, states: MOUNTAIN.states.map(q => q.id) };
function crowd(machine = MOUNTAIN) {
  const log = [], on = new Proxy({}, { get: (_, k) => (...e) => log.push([k, ...e]) }), plan = createPlan({ ...machine, miss: [] }), c = createCrowd(machine, { plan, yours: { start: true, finals: true }, on });
  let at = null;
  const go = (x, z) => { const from = at ?? { x, z }, n = Math.max(1, Math.ceil(Math.hypot(x - from.x, z - from.z) / .3)); for (let i = 1; i <= n; i++) c.feel(from.x + (x - from.x) * i / n, from.z + (z - from.z) * i / n); at = { x, z }; };
  const jump = (x, z) => { at = { x, z }; c.feel(x, z); }, place = q => { const s = plan.state(q); return plan.world(s.x, s.y); }, plate = (p, l, q) => { const s = plan.rails(c.moves).find(w => w.from === p && w.to === q).plates[l]; return plan.world(s.x, s.y); };
  return { c, log, plan, last: k => log.filter(e => e[0] === k).at(-1)?.[1], count: k => log.filter(e => e[0] === k).length, disc(q) { const w = place(q); jump(w.x, w.z); }, step(p, l, q) { const w = plate(p, l, q), d = place(q); jump(w.x, w.z); jump(d.x, d.z); }, go };
}
const turned = () => { const o = crowd(); o.c.turn('q0', 'b', 'q1'); o.c.turn('q1', 'b', 'q2'); o.c.put('start', 'q2'); o.c.put('final', 'q2'); o.c.put('final', 'q0'); o.c.away(['trap']); return o; };

test('turned round, it takes the words from the end to the beginning', () => {
  const { c } = turned();
  assert.equal(differ(c.machine, reversal(PLAIN)), null); assert.deepEqual(c.machine.states, ['q0', 'q1', 'q2']);
  const text = c.text(), other = crowd(); other.c.load(text); assert.equal(differ(other.c.machine, c.machine), null); assert.equal(other.c.text(), text);
  other.c.load('{"turned":[["x"'); assert.equal(differ(other.c.machine, PLAIN), null, 'a text that is broken is no text');
  other.c.turn('q0', 'b', 'q1'); other.c.turn('q1', 'b', 'q0'); assert.deepEqual(other.c.turned, [], 'twice round is as it was');
  assert.equal(other.c.turn('q2', 'a', 'q2'), false, 'a loop stays the same loop');
});
test('the mistakes of the plan show themselves with the words of the plan', () => {
  const says = (f, w) => { const o = turned(); f(o.c); return accepts(o.c.machine, w); };
  assert.equal(says(c => c.turn('q1', 'b', 'q0'), 'bb'), false); assert.equal(says(c => c.put('start', 'q0'), 'bb'), false); assert.equal(says(c => c.put('final', 'q1'), 'b'), true); assert.equal(says(c => c.put('final', 'q2'), ''), true);
});
test('abb is walked by one, and two others take the other ways', () => {
  const o = turned(); o.c.walk('abb'); o.disc('q2'); assert.deepEqual(o.last('ready'), 'q2');
  o.step('q2', 'a', 'q2'); o.step('q2', 'b', 'q2'); assert.deepEqual(o.last('step').born, [['q2', 'b', 'q1']]); assert.deepEqual([...o.last('step').lights].sort(), ['q1', 'q2']);
  o.step('q2', 'b', 'q2'); assert.deepEqual([...o.last('step').lights].sort(), ['q0', 'q1', 'q2']);
  assert.deepEqual([o.last('end').yes, o.last('end').by], [true, ['q0']]); assert.equal(o.count('wrong'), 0);
  assert.deepEqual(trace(o.c.machine, 'abb'), ['q2', 'q2', 'q1', 'q0']);
});
test('whoever has no arrow left goes on as the lantern that still burns', () => {
  const o = turned(); o.c.walk('bba'); o.disc('q2'); o.step('q2', 'b', 'q1'); o.step('q1', 'b', 'q0');
  assert.deepEqual(o.last('lost'), { letter: 'a', at: 'q0', near: 'q2' }); o.disc('q2'); assert.equal(o.last('found'), 'q2');
  o.step('q2', 'a', 'q2'); assert.deepEqual([...o.last('step').out].sort(), ['q0', 'q1']); assert.equal(o.last('end').yes, false);
  const p = turned(); p.c.put('start', 'q0'); p.c.walk('bb'); p.disc('q0'); assert.deepEqual([p.last('step').out, p.last('end').yes], [['q0'], false], 'no arrow at all: it goes out at the first letter');
});
test('the lanterns are where the theory says, for every word', () => {
  const { c } = turned(), M = c.machine;
  for (const w of all(6)) assert.equal(!!trace(M, w), accepts(M, w), w);
  const U = { alphabet: ['a', 'b'], states: ['s', 'p', 'q'], start: 's', finals: ['p'], moves: [['s', 'ε', 'p'], ['s', 'ε', 'q'], ['p', 'a', 'p'], ['q', 'b', 'q']] };
  const T = { ...U, moves: U.moves.map(([a, l, b]) => [a, l === 'ε' ? '' : l, b]) };
  for (const w of all(4)) assert.equal(!!trace(U, w), accepts(T, w), w);
  assert.equal(run(T, '')[0].at.length, 3);
});
