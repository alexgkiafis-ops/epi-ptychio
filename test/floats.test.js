/* Cheap checks on the two surveys, and on props that have shed parts in real pictures. No camera, no tour of the country. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { floating, pixels } from '../tools/floats.mjs';
import { missing } from '../tools/promise.mjs';

const face = (name, ...pts) => ({ name, v: pts.map(p => new Vector3(...p)) });

test('a joint in the middle of a face carries weight, overlapping boxes alone do not', () => {
  const wall = face('wall', [0, 0, 0], [4, 0, 0], [0, 4, 0]), bar = face('bar', [1, 1, -2], [1, 1, 2]);
  const sign = face('sign', [1, 1.02, 2], [2, 1.02, 2], [1, 2, 2]), loose = face('loose', [3, 3, 0], [3, 4, 0]);
  assert.deepEqual(floating([sign, loose, bar, wall], () => 0).map(o => [...o.names]), [['loose']]);
  assert.equal(floating([wall, bar, sign], () => 0, .01).length, 1);
  assert.ok(pixels(.8, 300, 360) < 1 && pixels(.8, 300, 540) > 1);
});

test('nearby stand-ins count, a second house across the street is a separate promise', () => {
  const wall = x => ({ ...face('wall', [x, 1, 0], [x, 5, 0], [x, 1, 4]), tint: 'brick' });
  const a = [wall(0), wall(6)], b = [wall(1), wall(-7)];
  for (const [left, right, x] of [[a, b, 6], [b, a, -7]]) {
    const lumps = missing(left, right);
    assert.equal(lumps.length, 1); assert.ok(Math.abs(lumps[0].box.min.x - x) < 1e-6); assert.equal(lumps[0].size, 4); assert.deepEqual(lumps[0].paint, ['brick']);
  }
});

test('the plain’s ladders, roofs, benches and wheels have a foot', async () => {
  globalThis.document ??= { createElement: () => ({ getContext: () => ({}) }) };
  const { createProps } = await import('../src/courses/k25/plain/props.js'), p = createProps(new Proxy({}, { get: () => [0, 0, 1, 1] }));
  for (const [name, parts] of Object.entries({ tank: p.tank(), silo: p.silo(), signal: p.signal(), board: p.board(2.4, 2.4, 2.95), bench: p.bench(), cart: p.cart(), lamp: p.lantern() })) {
    const faces = parts.flatMap(({ s }, i) => Array.from({ length: s.pos.length / 9 }, (_, j) => ({ name: i, v: [0, 3, 6].map(k => new Vector3().fromArray(s.pos, 9 * j + k)) })));
    assert.deepEqual(floating(faces, () => 0).map(o => [...o.names]), [], name);
  }
});
