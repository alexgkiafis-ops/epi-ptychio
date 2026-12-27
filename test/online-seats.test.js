/* Sharing a seat. The places say where people fit. The line says who sits there, even out of sight and before his picture has caught up. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { free } from '../src/online/seats.js';

const row = [-2, -1, 0, 1, 2].map(n => ({ x: 7 + n * .85, y: 14.47, z: 3.32, yaw: 0, taken: n === -1 || n === 0 }));
const sitting = p => ({ ...p, doing: 'seat', reads: true });

test('he takes the nearest empty place, leaving room for the two residents, or has no seat to take', () => {
  const me = { x: 8.6, z: 4 }, all = new Map(), near = () => free(row, me, all);
  assert.equal(free(row, me), row[4]);
  assert.equal(free(row, row[2]), row[3]);
  all.set(1, { on: false, s: sitting(row[4]) }); assert.equal(near(), row[3]);
  all.set(2, { s: { ...sitting(row[3]), reads: false } }); assert.equal(near(), row[0]);
  all.set(3, { s: sitting(row[0]) }); assert.equal(near(), null);
  all.delete(2); assert.equal(near(), row[3]);
  assert.equal(free([], me, all), null);
});

test('a late picture, a turned bench, a reader on the ground and the same place one floor higher', () => {
  const a = { x: 94, y: 2.48, z: -7.075, yaw: -Math.PI / 2 }, b = { ...a, z: -7.925 };
  const v = { trail: [{ ...sitting(a), z: -7.08 }], s: null }, all = new Map([[1, v]]), near = () => free([a, b], a, all);
  assert.equal(near(), b);
  v.s = sitting(a);
  for (const change of [{ doing: null }, { doing: 'sit' }, { y: 3.48 }]) { v.trail.push({ ...sitting(a), ...change }); assert.equal(near(), a); }
  v.trail.push(sitting(a)); v.next = true; assert.equal(near(), a);
});

test('27/12/2026. A friend at the other end leaves the middle for him', () => {
  const places = [0, 1, 2].map(x => ({ x, y: 1, z: 2 }));
  const all = new Map([[1, { s: sitting(places[2]) }]]);
  assert.equal(free(places, places[0], all), places[1]);
  all.get(1).next = true;
  assert.equal(free(places, places[0], all), places[0]);
});
