/* The music of the country comes and goes while he walks about (src/game/breath.js), and every place of it has the calm layer it asks for. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createBreath, fresh } from '../src/game/breath.js';

const make = layers => { const said = [], game = { audio: { layer: (n, v) => said.push([n, v]) } }, b = createBreath(game, () => layers); return { b, said, run: (secs, still) => { for (let t = 0; t < secs; t += 1 / 30) b.tick(1 / 30, still); } }; };

test('it begins a few seconds after he has come, plays, rests and comes back; and nothing is said in between', () => {
  fresh(); const { b, said, run } = make(['calm']); b.start();
  run(3); assert.deepEqual(said.filter(s => s[1]), [], 'first one hears the place'); run(4); assert.deepEqual(said.at(-1), ['calm', 1]); assert.equal(b.level, 1);
  const n = said.length; run(60); assert.equal(said.length, n); run(40); assert.deepEqual(said.at(-1), ['calm', 0]); run(50); assert.deepEqual(said.at(-1), ['calm', 1]);
});

test('what he has repaired is heard at once, also while the music rests, and from then on it comes and goes with the rest', () => {
  fresh(); const has = ['calm'], { b, said, run } = make(has); b.start(); run(5 + 95 + 10); assert.equal(b.level, 0);
  has.push('signal'); run(.1); assert.deepEqual(said.slice(-2), [['calm', 1], ['signal', 1]]); run(96); assert.deepEqual(said.slice(-2), [['calm', 0], ['signal', 0]]);
});

test('over a bridge it goes on as it was, and while a machine runs or he has not woken up yet nobody touches it', () => {
  fresh(); const one = make(['calm']); one.b.start(); one.run(20); const two = make(['calm']); two.b.start(); two.run(.1); assert.deepEqual(two.said, [['calm', 1]], 'it plays on in the next place');
  fresh(); const three = make([]); three.b.start(); three.run(30); assert.deepEqual(three.said, []); const four = make(['calm']); four.b.start(); four.run(30, true); assert.deepEqual(four.said, []);
});

test('every open place of the country has a calm layer to play', async () => {
  for (const place of ['coast', 'plain', 'town', 'wheel']) { const { SCORE } = await import(`../src/courses/k25/${place}/sounds.js`); assert.ok(SCORE?.layers?.calm, `${place} has none`); }
});
