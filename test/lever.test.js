/* Every lever does what its arrow says, whoever pulls it. The user pulled «χαμήλωσε» first, and Αργύρης said «Είδες; Τίποτα.», though on the drawing before him an arrow b leaves «Χαμηλά»
   for «Σβηστός». Only «δυνάμωσε» in «Χαμηλά» has no arrow. Here the levers of the lighthouse are pulled in the real place (test/kit/place.js), from every circle, before anybody
   has explained the drawing and after, by whoever has been greeted and whoever has not. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { LIGHT, TOLLS, TURNSTILE, lever } from '../src/courses/k25/coast/play.js';
import * as LINES from '../src/courses/k25/coast/lines.js';

const coast = await import('../src/courses/k25/coast/index.js');   /* after the kit: it knows what a style sheet is */
const SAID = LINES.LIGHT, STUCK = LIGHT.moves.filter(([p, l]) => !LIGHT.miss.some(([q, k]) => q === p && k === l)), NOTHING = [SAID.nothing, SAID.empty], arrow = (moves, p, l) => moves.find(([q, k]) => q === p && k === l)?.[2] ?? null;

test('a lever goes along its arrow from every circle, and only where there is none does somebody say that nothing happened', () => {
  for (const moves of [STUCK, LIGHT.moves, [...STUCK, ['low', 'a', 'off']], [...STUCK, ['low', 'a', 'low']]]) for (const { id: lit } of LIGHT.states) for (const letter of LIGHT.alphabet) for (const told of [false, true]) for (const lowered of [false, true]) for (const mended of [false, true]) {
    const { to, says } = lever(letter, { lit, moves, told, lowered, mended }), why = `${letter} in ${lit}, ${moves.length} arrows, told ${told}`;
    assert.equal(to, arrow(moves, lit, letter), why); assert.equal(NOTHING.includes(SAID[says]), to === null, why); if (says) assert.ok(SAID[says], why);
    if (says === 'lower') assert.ok(letter === 'b' && lit === 'low' && to === 'off' && moves.length < LIGHT.moves.length && !lowered, why);
  }
  /* from the lamp gone out one comes back, and never is there a circle without a way on */
  for (const { id } of LIGHT.states) assert.ok(LIGHT.alphabet.some(l => arrow(STUCK, id, l)), id); assert.equal(arrow(STUCK, 'off', 'a'), 'low');
});

const square = { seen: true, hill: 'told', heard: true, met: true, pier: true }, learnt = { ...square, hands: 7, letters: true, walked: 6, rails: { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 } };
/* who comes to the levers: [what he remembers, has the drawing been explained to him, what he answers when he is asked whether he can read one: 0 not yet, 1 yes] */
const WHO = { 'greeted, and not told': [{ ...learnt, called: true }, false], 'told': [{ ...learnt, called: true }, true], 'not greeted': [learnt, false],
  'he has run past everybody, and says that he can read a drawing': [{ seen: true, hill: 'new' }, false, 1], 'he has run past everybody, and cannot': [{ seen: true, hill: 'new' }, false, 0], 'asked already': [{ ...square, hailed: true }, false, 0] };

for (const [name, [mem, told, can]] of Object.entries(WHO)) test(`the levers of the lighthouse in the real place: ${name}`, async () => {
  const g = await enter(coast, { mem: structuredClone({ ...mem, at: { text: 'light' } }), bag: true }), { F, P } = g.probe, L = F.light; await g.run(1);
  const at = { a: P.up, b: P.down }, spot = { a: 'up', b: 'down' };
  const pull = async letter => {
    const from = L.lit, to = arrow(L.machine.moves, from, letter), n = g.said.length, why = `${letter} in ${from}`, dim = [];
    g.stand(at[letter].x + 1, at[letter].z); g.face(at[letter]); await g.run(.2); assert.equal(g.offered(), spot[letter], why); g.act();
    await g.until(() => L.lit === null || g.said.length > n, 1); for (const p of LIGHT.states) for (const l of LIGHT.alphabet) if (arrow(L.machine.moves, p.id, l) && L.dull(p.id, l)) dim.push(`${p.id} ${l}`);
    if (can !== undefined) g.answer(can); await g.run(3.4); await g.read(12); const said = g.said.slice(n).map(([, t]) => t);
    assert.equal(L.lit, to ?? from, `${why}: the lantern`); assert.equal(said.some(t => NOTHING.includes(t)), to === null, `${why}: ${said.join(' | ')}`); if (!told) assert.deepEqual(dim, [], `${why}: an arrow that works looks dead`);
    return said;
  };
  if (told) { g.stand(LIGHT.states[1].x, LIGHT.states[1].y); await g.until(() => g.said.some(([, t]) => t === SAID.see.at(-1)), 20); await g.read(12); assert.ok(L.told); }
  const first = await pull('b'); assert.ok(first.includes(SAID.lower), first.join(' | ')); assert.equal(L.lit, 'off');
  if (!mem.called) assert.equal(first[0], mem.hailed ? SAID.lower : SAID.call[0], 'he greets him first, once');
  assert.ok(!first.includes(SAID.call[1]), 'nobody says that it is stuck at low when it is out');
  assert.deepEqual(await pull('b'), [], 'out, and further down it does not go: that has been said'); assert.equal(L.lit, 'off');
  assert.deepEqual(await pull('a'), []); assert.equal(L.lit, 'low');
  const stuck = await pull('a'); assert.ok(stuck.includes(told ? SAID.empty : SAID.nothing), stuck.join(' | '));
  assert.ok(!(await pull('b')).includes(SAID.lower), 'he says it once'); assert.deepEqual(await pull('a'), []); assert.equal(L.lit, 'low');
  g.leave();
});

test('the lamp that shines: every lever does what its arrow says, and nobody says a word', async () => {
  const g = await enter(coast, { mem: structuredClone({ ...learnt, called: true, light: { n: 1, text: JSON.stringify({ moves: LIGHT.moves }) }, lamp: true, wish: true }) }), { F, P } = g.probe, L = F.light; await g.run(1); await g.read(12);
  assert.equal(L.lit, 'high'); const seen = new Set();
  for (const letter of 'abbbabaa') {
    const from = L.lit, spot = letter === 'a' ? P.up : P.down, n = g.said.length; g.stand(spot.x + 1, spot.z); g.face(spot); await g.run(.2); assert.equal(g.offered(), letter === 'a' ? 'up' : 'down'); g.act(); await g.run(3.6); seen.add(`${from} ${letter}`);
    assert.equal(L.lit, arrow(LIGHT.moves, from, letter), `${letter} in ${from}`); assert.equal(g.said.slice(n).filter(([, t]) => Object.values(SAID).flat().includes(t)).length, 0, `${letter} in ${from}`);
  }
  assert.equal(seen.size, 6, 'every circle and every lever'); g.leave();
});

test('no other machine of the coast says that nothing happens where it has an arrow', () => {
  /* the gate of the pier has all its arrows from the beginning, the tolls none: what is said there after a letter is what one sees there */
  assert.deepEqual(TURNSTILE.miss, []); assert.equal(TOLLS.miss.length, TOLLS.moves.length);
  for (const [k, Q] of Object.entries(LINES.ARROWS)) for (const [to, t] of [...Object.entries(Q.no), [arrow(TOLLS.moves, ...k.split(' ')), Q.yes[0]]]) if (/δεν έγινε τίποτα/.test(t)) assert.equal(to, k.split(' ')[0], `${k}: ${t}`);
});
