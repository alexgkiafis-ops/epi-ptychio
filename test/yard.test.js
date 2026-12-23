/* «Πας παντού στην αυλή χωρίς να κολλάς, να πέφτεις ή να βγαίνεις έξω.» */
import test from 'node:test';
import assert from 'node:assert/strict';
import { DOORS, EAST, NORTH, SOUTH, WEST, facing, world } from '../src/world/layout.js';
import { explore } from '../tools/reach.mjs';

const { start, seen, back, leaks, places } = explore();

test('nobody ever leaves the yard', () => {
  const lim = (f, k) => places.reduce((a, p) => f(a, p[k]), f === Math.min ? Infinity : -Infinity).toFixed(1);
  console.log(`# ${places.length} places reached, x ${lim(Math.min, 'x')} to ${lim(Math.max, 'x')}, z ${lim(Math.min, 'z')} to ${lim(Math.max, 'z')}, highest ${lim(Math.max, 'y')}`);
  assert.deepEqual(leaks, []);
});

test('from everywhere you can get back to where you started: no traps', () => {
  const ok = new Set([start]), q = [start];
  while (q.length) for (const k of back.get(q.pop()) ?? []) if (!ok.has(k)) { ok.add(k); q.push(k); }
  const stuck = [...seen].filter(([k]) => !ok.has(k)).map(([, p]) => `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`);
  assert.deepEqual(stuck, []);
});

test('the open ground is reachable everywhere, not just in patches', () => {
  /* Any point that is clear of every solid should have been visited, or have a visited neighbour. */
  const flat = places.map(p => [p.x, p.z]), missed = [];
  for (let x = WEST + .5; x < EAST; x += .5) for (let z = NORTH + .5; z < SOUTH; z += .5) {
    const clear = world.solids.every(s => s.y1 <= .5 || x < s.x0 - .4 || x > s.x1 + .4 || z < s.z0 - .4 || z > s.z1 + .4);
    if (clear && !flat.some(([a, b]) => Math.hypot(a - x, b - z) < .75)) missed.push(`${x},${z}`);
  }
  assert.deepEqual(missed, []);
});

test('you can stand in front of every door', () => {
  for (const d of DOORS) {
    const [fx, fz] = facing[d.face], x = d.x + fx * .8, z = d.z + fz * .8;
    assert.ok(places.some(p => Math.hypot(p.x - x, p.z - z) < .6), `cannot reach ${d.id}`);
  }
});
