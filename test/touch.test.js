/* The thumb stick: which way it walks, and that turning back always answers at once. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { STICK } from '../src/config.js';
import { createTouch, landing, push } from '../src/engine/touch.js';

const near = (a, b) => Math.abs(a - b) < 1e-9;

test('a resting thumb does not walk, a pushed one walks at full speed whichever way it points', () => {
  for (const [dx, dy] of [[0, 0], [3, -4], [-6, 2]]) { const p = push({ x: 100, y: 300 }, 100 + dx, 300 + dy); assert.ok(!p.right && !p.ahead); }
  for (let a = 0; a < 6.28; a += .1) for (const d of [STICK * .3, STICK * .9, STICK * 4]) {
    const p = push({ x: 100, y: 300 }, 100 + Math.sin(a) * d, 300 - Math.cos(a) * d);
    assert.ok(near(p.right, Math.sin(a)) && near(p.ahead, Math.cos(a)), `${a.toFixed(1)} at ${d}: ${p.right}, ${p.ahead}`);
  }
});

test('the knob never leaves the stick, and the stick follows a thumb that goes too far', () => {
  const at = { x: 100, y: 300 };
  let p = push(at, 300, 300);
  assert.ok(near(p.dx, STICK) && near(p.dy, 0) && near(at.x, 300 - STICK) && near(at.y, 300));
  /* Coming back: past the middle after one STICK and a little, however far out the thumb had gone. */
  p = push(at, 300 - STICK * 1.3, 300);
  assert.equal(Math.sign(p.right), -1);
});

test('a thumb never lies exactly on a mark: beside it he still walks exactly that way, and between two marks between them', () => {
  const s = { x: 110, y: 290, r: 68 }, way = (dx, dy) => { const p = push(landing(s, 110 + dx, 290 + dy), 110 + dx, 290 + dy); return [p.right, p.ahead].map(v => Math.round(v * 100) / 100 + 0); };
  for (const [dx, dy, right, ahead] of [[0, -50, 0, 1], [26, -42, 0, 1], [-20, -55, 0, 1], [55, 12, 1, 0], [-48, -25, -1, 0], [10, 60, 0, -1], [40, -40, .71, .71], [-38, 40, -.69, -.72]]) assert.deepEqual(way(dx, dy), [right, ahead], `${dx}, ${dy}`);
  assert.deepEqual(landing(s, 120, 300), { x: 120, y: 300 }, 'the knob'); assert.deepEqual(landing(s, 300, 100), { x: 300, y: 100 }, 'anywhere else'); assert.deepEqual(landing(null, 30, 40), { x: 30, y: 40 }, 'no stick is there yet');
});

test('a thumb on a mark of the waiting stick walks that way at once, and one that takes the knob walks as it is pushed', t => {
  const was = { add: globalThis.addEventListener, w: globalThis.innerWidth, h: globalThis.innerHeight }, on = {}, stage = { addEventListener: (type, fn) => { (on[type] ??= []).push(fn); } };
  Object.assign(globalThis, { addEventListener: (type, fn) => { (on[type] ??= []).push(fn); }, innerWidth: 844, innerHeight: 390 });
  t.after(() => Object.assign(globalThis, { addEventListener: was.add, innerWidth: was.w, innerHeight: was.h }));
  let way = null, taps = []; const SPOT = { x: 110, y: 290, r: 68 };
  createTouch(stage, { walk: (right, ahead) => { way = [right, ahead]; }, turn() {}, tap: (x, y) => taps.push([x, y]), stick() {}, rest: () => SPOT }, () => true);
  let time = 0; const send = (type, x, y) => { for (const fn of on[type]) fn({ pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, timeStamp: time += 300 }); };
  send('pointerdown', 110, 290 - 55); assert.ok(near(way[0], 0) && near(way[1], 1), 'on the upper mark: ahead'); send('pointerup', 110, 235); assert.deepEqual(way, [0, 0]);
  send('pointerdown', 110 + 50, 290); assert.ok(near(way[0], 1) && near(way[1], 0), 'on the right one: to the right'); send('pointerup', 160, 290);
  send('pointerdown', 110 + 14, 290 + 9); assert.ok(!way[0] && !way[1], 'on the knob: nothing yet'); send('pointermove', 124, 299 - 60); assert.ok(near(way[0], 0) && near(way[1], 1), 'and pushed straight up it is straight ahead, wherever on the knob it came down'); send('pointerup', 124, 239);
  send('pointerdown', 300, 200); assert.ok(!way[0] && !way[1], 'beside the stick it comes to the thumb'); send('pointermove', 300, 150); assert.ok(near(way[0], 0) && near(way[1], 1)); send('pointerup', 300, 150);
  assert.deepEqual(taps, [], 'none of this was a tap'); time -= 200; for (const fn of on.pointerdown) fn({ pointerId: 8, pointerType: 'touch', clientX: 600, clientY: 120, timeStamp: time }); for (const fn of on.pointerup) fn({ pointerId: 8, pointerType: 'touch', clientX: 600, clientY: 120, timeStamp: time + 90 }); assert.deepEqual(taps, [[600, 120]], 'a tap says where it was');
});
