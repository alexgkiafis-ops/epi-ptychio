/* The measures of the land of the tower (src/courses/k25/tower/plan.js, which room.js builds from): the stairs are what docs/places/tower.md, 2 says, and nobody has to jump. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { STEP } from '../src/engine/physics.js';
import { CLIFF, FLIGHTS, NECK, PIER, SEA, cliffY, stairY } from '../src/courses/k25/tower/plan.js';

test('ninety steps of twenty centimetres lead from the yard to the top, with the two landings where the map has them', () => {
  assert.equal(FLIGHTS.reduce((n, f) => n + f.n, 0), 90);
  assert.equal(stairY(19.9), 2, 'the foot of the stairs is the yard');
  assert.equal(+stairY(180).toFixed(2), 7.6, 'first landing, west');
  assert.equal(+stairY(303.7).toFixed(2), 12, 'the step of the miller');
  assert.equal(+stairY(360).toFixed(2), 13, 'landing of the office, east');
  assert.equal(+stairY(560).toFixed(2), 20, 'the top');
  FLIGHTS.forEach((f, i) => { const end = f.y0 + f.n * .2, next = FLIGHTS[i + 1]?.y0 ?? 20; assert.equal(+end.toFixed(2), next, `flight ${i} ends on its landing`); });
});

test('every step is one that feet walk up, and wide enough to stand on', () => {
  let last = stairY(20);
  for (let a = 20; a <= 560; a += .25) { const y = stairY(a); assert.ok(y >= last - 1e-9 && y - last <= STEP + 1e-9, `at ${a}° it goes from ${last} to ${y}`); last = y; }
  for (const f of FLIGHTS) { const tread = (f.a1 - f.a0) / f.n * Math.PI / 180 * 6; assert.ok(tread > .5, `a tread at the wall is ${tread.toFixed(2)} m`); }
});

test('the third flight goes over the first with room for a head, and the neck and the pier are where the map has them', () => {
  for (let a = 30; a <= 170; a += 5) assert.ok(stairY(a + 360) - .45 - stairY(a) > 4, `at ${a}° there are ${(stairY(a + 360) - stairY(a)).toFixed(1)} m between the two laps`);
  assert.deepEqual([NECK.x1, NECK.y0, NECK.y1], [70, 2, 6]);
  assert.deepEqual([PIER.x0 < 10 && PIER.x1 > 10, PIER.z1 >= 26, PIER.y - SEA], [true, true, .5]);
});

test('the stairs in the rock lead from the yard down to the pier in one piece, and nowhere does the ground jump', () => {
  const z = i => (CLIFF.z[i] + CLIFF.z[i + 1]) / 2, w = CLIFF.x0 + 1, e = CLIFF.x1 - 1, way = [[e, z(0)], [w, z(0)], [w, z(1)], [e, z(1)], [e, z(2)], [w, z(2)], [w, z(3)], [10, z(3)], [10, PIER.z1 - .5]];
  assert.equal(cliffY(...way[0]), 2, 'it begins at the yard');
  let last = 2, long = 0;
  way.slice(1).forEach(([x, q], i) => { const [a, b] = way[i], l = Math.hypot(x - a, q - b), n = Math.ceil(l / .05); long += l; for (let k = 1; k <= n; k++) { const y = cliffY(a + (x - a) * k / n, b + (q - b) * k / n); assert.ok(y !== undefined && Math.abs(y - last) < .06, `at ${a + (x - a) * k / n}, ${b + (q - b) * k / n} from ${last} to ${y}`); last = y; } });
  assert.equal(last, PIER.y); assert.ok(long < 130, `${long} m`);
  assert.equal(cliffY(10, 12), undefined); assert.equal(cliffY(15, 20), undefined, 'that is water');
});
