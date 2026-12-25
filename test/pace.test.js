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

test('everybody sees 1.6 times as far, and in a tool or a test it is what it was asked to be', () => {
  assert.deepEqual(detail, { step: 'sharp', reach: 1 });
  for (const step of ['normal', 'low']) {
    const { p, asks, run } = computer(() => 200, step); assert.equal(detail.reach, 1.6);
    p.look(); run(12, 30); assert.equal(detail.reach, 1.6, 'and nobody takes that away'); assert.deepEqual(asks, []);
  }
  for (const reach of [1, 2.2]) {
    const { p, asks, run } = computer(() => 50, 'sharp', true, reach);
    p.look(); run(30, 12); assert.equal(detail.reach, reach); assert.deepEqual(asks, []);
    p.reset('normal'); assert.equal(detail.reach, reach);
  }
});

test('in a sharp picture 2.5 times, unless two pictures behind the curtain say that it is far too much', () => {
  for (const [times, reach] of [[[24], 2.5], [[60, 25], 2.5], [[26, 26], 1.6]]) {
    const { p, asks } = computer(() => times.shift()); p.look(); assert.equal(detail.reach, reach); assert.ok(asks.every(r => r === 2.5));
  }
  const weak = computer(() => 40, 'sharp', false);   /* nobody has chosen it: then the pixels go, at the usual distance */
  weak.p.look(); assert.deepEqual(weak.asks, [1.6, 1.6]); assert.deepEqual(detail, { step: 'normal', reach: 1.6 });
});

test('two seconds in which he really feels it, two seconds to glide, and only then the pixels', () => {
  const { p, run } = computer(() => 3, 'auto');
  p.look(); assert.deepEqual(detail, { step: 'sharp', reach: 2.5 });
  run(46, 8); run(40, 1); run(60, 1); run(40, 1); p.rest(3); run(40, 4);
  assert.equal(detail.reach, 2.5);
  run(40, 1); assert.equal(detail.reach, 2.5);
  run(40, 1); assert.ok(Math.abs(detail.reach - 2.05) < .001);
  run(40, 1); assert.equal(detail.reach, 1.6);
  run(60, 20); assert.deepEqual(detail, { step: 'sharp', reach: 1.6 });
  run(40, 3.2); assert.deepEqual(detail, { step: 'normal', reach: 1.6 });
});

test('only another closed curtain gives distance back, and his choice of sharp stays', () => {
  const { p, run } = computer(() => 5);
  p.look(); run(30, 30); run(60, 30); assert.deepEqual(detail, { step: 'sharp', reach: 1.6 });
  p.look(); assert.equal(detail.reach, 2.5); run(30, 4); assert.ok(detail.reach < 2.5);
  p.reset('low'); run(60, 3); assert.deepEqual(detail, { step: 'low', reach: 1.6 });
  const fast = computer(() => 5, 'sharp', false);
  fast.p.look(); fast.run(60, 90); assert.deepEqual(fast.good, [true]);
});

test('with others in the picture only the distance is judged, never how sharp it is', () => {
  const { p } = computer(() => 3, 'auto'), crowd = (fps, seconds) => { for (let i = 0; i < Math.round(fps * seconds); i++) p.tick(1 / fps, true); };
  p.look(); assert.deepEqual(detail, { step: 'sharp', reach: 2.5 });
  crowd(60, 20); assert.equal(detail.reach, 2.5);
  crowd(40, 5.2); assert.equal(detail.reach, 1.6);
  crowd(40, 30); assert.deepEqual(detail, { step: 'sharp', reach: 1.6 });
  p.reset('auto');
});
