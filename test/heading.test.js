import test from 'node:test';
import assert from 'node:assert/strict';
import { createHeading } from '../src/engine/heading.js';

const W = { right: 0, ahead: 1 }, D = { right: 1, ahead: 0 }, none = { right: 0, ahead: 0 };

test('a key that is held means the same direction when the picture changes, until it is let go', () => {
  const h = createHeading();
  assert.equal(h.yaw(1, W), 1);
  h.keep(1, W); assert.equal(h.yaw(-2, W), 1, 'the picture has turned, he has not');
  h.keep(-2, W); assert.equal(h.yaw(.5, W), 1, 'and it may change again and again');
  assert.equal(h.yaw(.5, none), .5); assert.equal(h.yaw(.5, W), .5, 'pressed anew, it goes where the picture looks');
});
test('another key, or the picture looking that way again, ends it; the mouse still steers', () => {
  const h = createHeading();
  h.keep(1, W); assert.equal(h.yaw(-2, D), -2);
  h.keep(1, W); assert.ok(Math.abs(h.yaw(-2, W, .3) - 1.3) < 1e-9);
  assert.equal(h.yaw(1.25, W, 0, true), 1.25); assert.equal(h.yaw(-2, W), -2);
  h.keep(1, none); assert.equal(h.yaw(-2, W), -2, 'nothing was held, so there is nothing to keep');
});
test('nobody is caught on the edge of a floor, whichever way he walks off it', () => {
  for (let a = 0; a < 16; a++) {   /* the picture over the floor looks one way (0), he comes from anywhere and holds W all the time */
    const h = createHeading(), go = a * Math.PI / 8; let x = -Math.sin(go) * 6, z = -Math.cos(go) * 6, cam = go, on = false, changes = 0;
    for (let i = 0; i < 400; i++) {
      const now = Math.max(Math.abs(x), Math.abs(z)) < (on ? 4.8 : 3.5);
      if (now !== on) { h.keep(h.yaw(cam, W, 0, !on), W); on = now; changes++; if (on) cam = 0; }
      const y = h.yaw(cam, W, 0, !on); x += Math.sin(y) * .08; z += Math.cos(y) * .08;
    }
    assert.equal(changes, 2, `from ${a}: once in and once out`); assert.ok(Math.hypot(x, z) > 15);
  }
});
