/* A clock of our own for how far the computer can see, behind the curtain and with the player watching. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPace, detail } from '../src/engine/pace.js';

function computer(cost, choice = 'sharp', his = true, reach) {
  const asks = [], good = [], p = createPace({ show() {}, cost() { asks.push(detail.reach); return cost(detail.reach); }, reach, fine() { good.push(true); } });
  p.reset(choice, his);
  const run = (fps, seconds) => { for (let i = 0; i < Math.round(fps * seconds); i++) p.tick(1 / fps); };
  return { p, run, asks, good };
}

test('no extra distance on its own, in a normal or low picture, or in a tool unless asked', () => {
  assert.deepEqual(detail, { step: 'sharp', reach: 1 });
  for (const step of ['normal', 'low', 'sharp']) {
    const { p, asks, run } = computer(() => 2, step, true, 1);
    p.look(); run(60, 10); assert.equal(detail.reach, 1); assert.deepEqual(asks, []);
  }
  const { p, run } = computer(() => 50, 'sharp', true, 2.2);
  p.look(); run(30, 12); assert.equal(detail.reach, 2.2);
  p.reset('normal'); assert.equal(detail.reach, 1);
});

test('both measurements must fit at the same distance, including when the player chose sharp', () => {
  const times = [11, 13, 12, 12], { p, asks } = computer(() => times.shift());
  p.look(); assert.deepEqual(asks, [2.5, 2.5, 1.6, 1.6]); assert.equal(detail.reach, 1.6);
  for (const [ms, reach] of [[12, 2.5], [12.01, 1]]) {
    const { p } = computer(r => r === 1 ? 5 : ms, 'sharp', false);
    p.look(); assert.equal(detail.reach, reach); assert.equal(p.step, 'sharp');
  }
  const weak = computer(() => 40, 'sharp', false);
  weak.p.look(); assert.deepEqual(weak.asks, [1, 1]); assert.deepEqual(detail, { step: 'normal', reach: 1 });
});

test('two slow seconds, two seconds to glide, one step at a time before any pixels go', () => {
  const { p, run } = computer(() => 3, 'auto');
  p.look(); assert.deepEqual(detail, { step: 'sharp', reach: 2.5 });
  run(57, 8); run(56, 1); run(60, 1); run(40, 1); p.rest(3); run(40, 4);
  assert.equal(detail.reach, 2.5);
  run(40, 1); assert.equal(detail.reach, 2.5);
  run(40, 1); assert.ok(Math.abs(detail.reach - 2.05) < .001);
  run(40, 1); assert.equal(detail.reach, 1.6);
  run(60, 20); assert.equal(detail.reach, 1.6);
  run(40, 3); assert.ok(Math.abs(detail.reach - 1.3) < .001);
  run(40, 1); assert.deepEqual(detail, { step: 'sharp', reach: 1 });
  run(40, 2.2); assert.deepEqual(detail, { step: 'normal', reach: 1 });
});

test('only another closed curtain gives distance back, and his choice of sharp stays', () => {
  const { p, run } = computer(() => 5);
  p.look(); run(30, 30); run(60, 30); assert.deepEqual(detail, { step: 'sharp', reach: 1 });
  p.look(); assert.equal(detail.reach, 2.5); run(30, 4); assert.ok(detail.reach < 2.5);
  p.reset('low'); run(60, 3); assert.deepEqual(detail, { step: 'low', reach: 1 });
  const fast = computer(() => 5, 'sharp', false);
  fast.p.look(); fast.run(60, 90); assert.deepEqual(fast.good, [true]);
});

test('with others in the picture only the distance is judged, never how sharp it is', () => {
  const { p } = computer(() => 3, 'auto'), crowd = (fps, seconds) => { for (let i = 0; i < Math.round(fps * seconds); i++) p.tick(1 / fps, true); };
  p.look(); assert.deepEqual(detail, { step: 'sharp', reach: 2.5 });
  crowd(60, 20); assert.equal(detail.reach, 2.5);
  crowd(40, 5.2); assert.equal(detail.reach, 1.6);
  crowd(40, 30); assert.deepEqual(detail, { step: 'sharp', reach: 1 });
  p.reset('auto');
});
