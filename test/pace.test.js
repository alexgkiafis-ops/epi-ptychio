/* A clock of our own for how far the computer can see, behind the curtain and with the player watching. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createPace, detail } from '../src/engine/pace.js';
import { LINES } from '../src/config.js';
import { PerspectiveCamera } from 'three';
import { fit, whole } from '../src/engine/view.js';
import { ink, pixel } from '../src/engine/ink.js';
import { createEyepiece } from '../src/courses/k25/land/eyepiece.js';

function computer(cost, choice = 'auto', reach) {
  const asks = [], p = createPace({ show() {}, cost() { asks.push(detail.reach); return cost(detail.reach); }, reach });
  p.reset(choice);
  const run = (fps, seconds) => { for (let i = 0; i < Math.round(fps * seconds); i++) p.tick(1 / fps); };
  return { p, run, asks };
}

test('everybody sees 1.6 times as far, in the best picture 2.5 times, and nobody takes that away. In a tool or a test it is what it was asked to be', () => {
  assert.deepEqual(detail, { step: 'sharp', reach: 1 });
  for (const [step, reach] of [['sharp', 2.5], ['normal', 1.6], ['low', 1.6]]) {
    const { p, asks, run } = computer(() => 200, step); assert.equal(detail.reach, reach);
    p.look(); run(12, 30); assert.deepEqual(detail, { step, reach }); assert.deepEqual(asks, []);
  }
  for (const reach of [1, 2.2]) {
    const { p, asks, run } = computer(() => 50, 'sharp', reach);
    p.look(); run(30, 12); assert.equal(detail.reach, reach); assert.deepEqual(asks, []);
    p.reset('normal'); assert.equal(detail.reach, reach);
  }
});

test('«Αυτόματη»: 2.5 times in a sharp picture, unless two pictures behind the curtain say that it is far too much', () => {
  for (const [times, reach] of [[[24], 2.5], [[60, 25], 2.5], [[26, 26], 1.6]]) {
    const all = [3, ...times], { p, asks } = computer(() => all.shift()); p.look(); assert.deepEqual(detail, { step: 'sharp', reach }); assert.ok(asks.slice(1).every(r => r === 2.5));
  }
});

test('two seconds in which he really feels it, two seconds to glide, and only then the pixels', () => {
  const { p, run } = computer(() => 3);
  p.look(); assert.deepEqual(detail, { step: 'sharp', reach: 2.5 });
  run(46, 8); run(40, 1); run(60, 1); run(40, 1); p.rest(3); run(40, 4);
  assert.equal(detail.reach, 2.5);
  run(40, 1); assert.equal(detail.reach, 2.5);
  run(40, 1); assert.ok(Math.abs(detail.reach - 2.05) < .001);
  run(40, 1); assert.equal(detail.reach, 1.6);
  run(60, 20); assert.deepEqual(detail, { step: 'sharp', reach: 1.6 });
  run(40, 3.2); assert.deepEqual(detail, { step: 'normal', reach: 1.6 });
});

test('only another closed curtain gives distance back', () => {
  const { p, run } = computer(() => 3);
  p.look(); run(48, 1); run(40, 4.2); run(60, 30); assert.deepEqual(detail, { step: 'sharp', reach: 1.6 });
  p.look(); assert.equal(detail.reach, 2.5);
  p.reset('low'); run(60, 3); assert.deepEqual(detail, { step: 'low', reach: 1.6 });
});

test('with others in the picture only the distance is judged, never how sharp it is', () => {
  const { p } = computer(() => 3), crowd = (fps, seconds) => { for (let i = 0; i < Math.round(fps * seconds); i++) p.tick(1 / fps, true); };
  p.look(); assert.deepEqual(detail, { step: 'sharp', reach: 2.5 });
  crowd(60, 20); assert.equal(detail.reach, 2.5);
  crowd(40, 5.2); assert.equal(detail.reach, 1.6);
  crowd(40, 30); assert.deepEqual(detail, { step: 'sharp', reach: 1.6 });
  p.reset('auto');
});

test('«Κανονική» has every dot of the best picture, and «Πρόχειρη» is what is left for a computer without a graphics card: «Αυτόματη» finds it behind the curtain, and stays there', async () => {
  const { LINES } = await import('../src/config.js'); assert.equal(LINES.normal, LINES.sharp); assert.ok(LINES.low < LINES.normal);
  const { p, run } = computer(() => 40); p.look(); assert.deepEqual(detail, { step: 'low', reach: 1.6 }); assert.ok(p.settled); run(20, 30); p.look(); assert.equal(detail.step, 'low');
  const one = computer(() => 12); one.p.look(); assert.deepEqual(detail, { step: 'normal', reach: 1.6 });
  const kept = computer(() => 40, 'normal'); kept.p.look(); kept.run(12, 30); assert.equal(detail.step, 'normal', 'whoever has chosen it keeps it'); kept.p.reset('auto');
});

test('full screen is as sharp as a small window («why the game looks better when I have the browser at window mode», the user, 27/12/2026), and nobody gets less than before', () => {
  const small = whole(1100, 620, LINES.normal); assert.equal(small, 1, 'in a small window every pixel was drawn all along');
  for (const [w, h, now, then] of [[1920, 1080, 2, 1], [1920, 950, 2, 1], [1920, 1200, 2, 1], [1366, 768, 1, 1], [2560, 1440, 3, 1], [3840, 1080, 2, 1], [1080, 3840, 3, 1], [3840, 2160, 4, 2], [2880, 1800, 3, 2], [1170, 2532, 3, 1]]) assert.deepEqual([whole(w, h, LINES.normal), whole(w, h, LINES.every)], [now, then], `${w} x ${h}`);
});

test('one dot for detail, one screen pixel for a line, and the size of the canvas for names and fingers', () => {
  const view = { camera: new PerspectiveCamera(), lines: LINES.every }, line = ink({ gone: true }).uniforms, { value, weight, further } = pixel;
  try {
    fit(view, 1120, 630, 1);
    const dot = pixel.value, far = line.seen.value;
    assert.equal(line.pixel.value, dot); assert.equal(pixel.reach, detail.reach);
    fit(view, 1920, 1080, 1);
    const full = pixel.value;
    assert.ok(Math.abs(full * 1080 - dot * 630) < 1e-12); assert.equal(line.pixel.value, full);
    assert.ok(Math.abs(line.seen.value / far - 1080 / 630) < 1e-12);
    view.camera.zoom = 3;
    fit(view, 3840, 2160, 1);
    assert.deepEqual([view.width, view.height, view.cssWidth, view.cssHeight], [1920, 1080, 3840, 2160]);
    assert.ok(Math.abs(pixel.value * 3 - full) < 1e-12, 'still looking through the telescope');
    view.camera.zoom = 1;
    fit(view, 1170, 2532, 3);
    assert.deepEqual([view.width, view.height, view.cssWidth, view.cssHeight], [1170, 2532, 390, 844]);
    assert.equal(line.pixel.value, pixel.value * 3);
    view.lines = LINES.low; fit(view, 1170, 2532, 3);
    assert.equal(line.pixel.value, pixel.value); assert.equal(pixel.reach, detail.reach);
  } finally { Object.assign(pixel, { value, weight, further }); }
});

test('the telescope still covers the screen when only the size of the canvas changes', () => {
  const view = { camera: new PerspectiveCamera(), lines: LINES.every }, { value, weight, further } = pixel;
  const sky = { style: {}, after() {} }, tube = { style: {}, getContext() {}, remove() {} };
  const resize = (w, h) => { fit(view, w, h, 1); sky.style.width = w + 'px'; sky.style.height = h + 'px'; };
  globalThis.document = { createElement: () => tube, getElementById: id => id === 'view' ? sky : { dataset: {} } };
  try {
    resize(1920, 1080);
    const glass = createEyepiece({ view }, { rim() {} }); glass.narrow(4, 1);
    const dot = pixel.value;
    resize(3840, 2160); glass.fit();
    assert.deepEqual([tube.width, tube.height, tube.style.width, tube.style.height], [1920, 1080, '3840px', '2160px']);
    assert.equal(pixel.value, dot); glass.narrow(1, 0); assert.equal(pixel.value, dot * 4);
  } finally { delete globalThis.document; Object.assign(pixel, { value, weight, further }); }
});
