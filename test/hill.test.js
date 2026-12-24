/* The hill over the village (src/courses/k25/coast/hill.js): one can walk all over it, it meets the balcony without a gap, and it is the hill that the
   rest of the country sees. */
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const { BENCH, CHAPEL, LYING, PATH, PINE, STONE, WAKE, ground, slopeWalk } = await import('../src/courses/k25/coast/hill.js');
import { HILL } from '../src/courses/k25/coast/lines.js';
import { LANDMARKS, VILLAGE, heightAt } from '../src/courses/k25/land/country.js';
import { body, cast, move } from '../src/engine/physics.js';
import { route } from '../src/people/steer.js';
import { box } from '../src/engine/physics.js';

const words = t => t.trim().split(/\s+/).length, world = () => ({ solids: [box(58, 68, -6, 6, -3, 5)], floor: -1, ground });

test('the top is a place to stand on, high over the village, and the slope ends exactly at the balcony', () => {
  for (const p of [WAKE, PINE, CHAPEL, BENCH]) assert.ok(Math.abs(ground(p.x, p.z) - 17) < .25, `${p.x}, ${p.z}: ${ground(p.x, p.z)}`);
  for (let z = -6; z <= 6; z += .5) assert.ok(Math.abs(ground(68, z) - 5) < .06, `at the balcony, z ${z}: ${ground(68, z)}`);
  assert.equal(ground(60, 0), undefined, 'the village stands on its own ground');
  for (const [x, z] of [[104, -40], [104, 0], [104, 40], [90, 50]]) assert.ok(Math.abs(ground(x, z) - heightAt(x, z)) < .5, 'and in the east it goes on into the far hills');
  assert.ok(Math.abs(ground(LANDMARKS.chapel.x, LANDMARKS.chapel.z) - LANDMARKS.chapel.y) < .5);
});

test('whoever walks down anywhere, or up and down the path, is on the ground all the way', () => {
  const walk = (from, to) => {
    const w = world(), b = body(from.x, from.y, from.z);
    for (let i = 0; i < 60 * 40; i++) { const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz); if (d < .3) return b; b.vx = dx / d * 5; b.vz = dz / d * 5; move(w, b, 1 / 60, 20); const g = ground(b.x, b.z); if (g !== undefined) assert.ok(Math.abs(b.y - g) < .22 || b.y > g, `${b.x.toFixed(1)}, ${b.z.toFixed(1)}: at ${b.y.toFixed(2)}, and the ground is ${g.toFixed(2)}`); assert.ok(b.y > 3, 'fell'); }
    assert.fail(`stuck at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
  };
  for (const z of [-9, -4, 0, 5, 9]) { const end = walk({ x: 84, y: 17.2, z }, { x: 68.6, z: Math.max(-5, Math.min(5, z)) }); assert.ok(Math.abs(end.y - (ground(end.x, end.z) ?? 5)) < 3.2, `${z}: ${end.y.toFixed(2)}`); }
  let up = { x: 66.5, y: 5.2, z: 3.6 }; for (const p of slopeWalk.filter(p => p.x > 66).reverse()) up = walk(up, p); assert.ok(up.y > 16.5, 'and the path leads up again');
  let at = { x: 80.8, y: 17.2, z: -1.2 }; for (const p of slopeWalk.slice(1, 10)) at = walk(at, p);
});

test('grandma finds her way down it, and the path is never as steep as a stair', () => {
  let at = { x: slopeWalk[0].x, y: ground(slopeWalk[0].x, slopeWalk[0].z), z: slopeWalk[0].z };
  for (const p of slopeWalk.slice(1, 5)) { const r = route(world(), at, p, .3); assert.ok(r.whole, `${at.x} to ${p.x}`); at = r.points.at(-1); }
  for (let i = 0; i + 1 < PATH.length; i++) { const [a, b] = [PATH[i], PATH[i + 1]]; assert.ok(Math.abs(a[1] - b[1]) / Math.hypot(a[0] - b[0], a[2] - b[2]) < .72); }
});

test('the camera never sees through the ground, and nothing of the hill stands before the first view', () => {
  const t = cast(world(), 76, ground(76, 0) + 1.4, 0, 1, .1, 0, 5.2, .2);
  assert.ok(t < 5, 'uphill the slope is in its way');
  const { from: a, at } = LYING, d = Math.hypot(at.x - a.x, at.y - a.y, at.z - a.z);
  assert.equal(cast(world(), a.x, a.y, a.z, (at.x - a.x) / d, (at.y - a.y) / d, (at.z - a.z) / d, 40, .05), 40);
  assert.ok(Math.hypot(STONE.x - 68, STONE.z) < 5);
});

test('grandma on the hill: whole short sentences, and nobody says that it is a dream', () => {
  const all = [HILL.told, HILL.new, HILL.why, HILL.wait, HILL.come].flat().map(l => Array.isArray(l) ? l[1] : l);
  for (const t of all) { assert.ok(words(t) <= 14, t); assert.doesNotMatch(t, /όνειρ/i); }
  assert.ok([...HILL.new, ...HILL.why].reduce((n, t) => n + words(t), 0) <= 45);
});

test('the village that the country shows from afar is the village one walks through, and the chapel stands where the hill has it', async () => {
  const { HOUSES } = await import('../src/courses/k25/coast/town.js');
  assert.deepEqual(VILLAGE.slice(0, HOUSES.length), HOUSES);
  assert.ok(Math.hypot(LANDMARKS.chapel.x - CHAPEL.x, LANDMARKS.chapel.z - CHAPEL.z) < .1);
  /* rows along streets: no house stands in the main street, in the square or on the road to the tolls */
  for (const [x0, x1, z0, z1] of HOUSES) for (const [a, b, c, d, what] of [[28, 58, -3, 3, 'the main street'], [2.5, 28.4, -10.8, 12.2, 'the square'], [-11.5, 2.5, -46, 30, 'the quay'], [9, 14, -33, -19, 'the road north']]) assert.ok(x1 <= a || x0 >= b || z1 <= c || z0 >= d, `a house stands in ${what}`);
});
