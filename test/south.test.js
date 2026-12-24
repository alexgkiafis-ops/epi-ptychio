/* The south of the far country (src/courses/k25/land/far/south.js): what stands there keeps to its share, and what moves goes on from where it hangs. */
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const THREE = await import('three');
const { createCountry, inBay } = await import('../src/courses/k25/land/country.js');
const { kit } = await import('../src/courses/k25/land/far/kit.js');
const { CRANE, RAILS, ROPE, cabinsAt, craneAt, faces, outside, trainAt } = await import('../src/courses/k25/land/far/south.js');

const lit = {}, far = createCountry('k25/ways', { scene: new THREE.Scene(), lit: () => lit });
const mine = () => far.group.children.filter(o => o.isMesh && /^far south (?!hills)/.test(o.name)), size = o => (o.geometry.index ?? o.geometry.attributes.position).count / 3;
const steady = (fn, from, to, most, what) => { for (let s = from, last = fn(s); s < to; s += .05) { const now = fn(s + .05); last.forEach((v, i) => assert.ok(Math.abs(now[i] - v) < most[i], `${what} jumps at ${s.toFixed(2)}: ${v} → ${now[i]}`)); last = now; } };

test('the south keeps to its share: 7,100 triangles, six parts and what moves', () => {
  const all = mine(), sum = all.reduce((n, o) => n + size(o), 0);
  assert.ok(sum <= 7100, `${sum} triangles: ${all.map(o => `${o.name.slice(10)} ${size(o)}`).join(', ')}`);
  assert.ok(all.filter(o => /west|town|river|near|back|lias/.test(o.name)).length <= 6);
  /* the view to the west from the hill is the dearest of the game: 85 degrees wide, so till yaw 313 */
  for (const n of ['near', 'back']) { const g = all.find(o => o.name === `far south ${n}`).geometry; g.computeBoundingBox(); const { min, max } = g.boundingBox; for (const z of [min.z, max.z]) assert.ok(Math.atan2(min.x - 80.5, z - 1.5) * 180 / Math.PI > -47, `${n} is not in the picture to the west: ${min.x.toFixed(0)}, ${z.toFixed(0)}`); }
});

test('nothing moves before it is repaired, and then it goes on from where it hung', () => {
  const at = name => { const o = mine().find(o => o.name === `far south ${name}`); return [...o.position.toArray(), o.rotation.y]; }, names = ['train', 'cabin 0', 'cabin 1', 'crane', 'crane rope', 'bow'], still = t => { far.tick(t); return names.map(at); };
  const before = still(3); assert.ok(Math.abs(before[0][0] - (RAILS.a[0] + RAILS.b[0]) / 2) < 1, 'from the first picture on'); assert.deepEqual(still(400), before);
  lit.train = lit.cable = true;
  still(500).forEach((v, i) => v.forEach((c, k) => assert.ok(Math.abs(c - before[i][k]) < .1, `${names[i]} jumps when it starts`)));
  const later = still(506); for (const n of ['train', 'cabin 0', 'cabin 1', 'bow']) assert.notDeepEqual(later[names.indexOf(n)], before[names.indexOf(n)], `${n} goes`);
});

test('the train crosses, goes into the hill and comes back, and never jumps', () => {
  assert.ok(Math.abs(trainAt(0) - .5) < 1e-9); assert.deepEqual(outside(.5), [0, RAILS.wagons]);
  steady(s => [trainAt(s)], 0, 160, [.02], 'the train');
  const seen = Array.from({ length: 320 }, (_, i) => outside(trainAt(i / 4))); assert.ok(seen.some(o => !o), 'sometimes it is in the hill'); assert.ok(seen.filter(Boolean).length > 200, 'most of the time one sees it');
});

test('cabins and crane go without a jump, and the crane sets down where the ship and the timber are', () => {
  steady(cabinsAt, 0, 200, [.02, .02], 'a cabin'); steady(s => { const c = craneAt(s); return [c.turn, c.hook]; }, 0, 200, [.03, .5], 'the crane');
  for (let s = 0; s < 200; s += .5) for (const k of cabinsAt(s)) assert.ok(k > .06 && k < .94, 'a cabin stops before the station');
  const [a, b] = cabinsAt(70); assert.ok(Math.abs(a + b - 1) < .02, 'one is up when the other is down');
  assert.equal(craneAt(-1).load, 'bow'); assert.equal(craneAt(-1).hook, craneAt(0).hook);
  for (let s = 0, last = craneAt(0); s < 150; s += .05) { const c = craneAt(s); if (c.load !== last.load) assert.ok(c.hook < 19, `${last.load} becomes ${c.load} up in the air`); last = c; }
  assert.ok(inBay(CRANE.x, CRANE.z - CRANE.bow), 'the bow hangs over the water');
});

test('the cable car hangs over the ground all the way', () => {
  const rope = ROPE(kit); for (let i = 1; i < rope.length; i++) for (let k = .1; k <= .9; k += .1) { const q = rope[i].map((v, j) => rope[i - 1][j] + (v - rope[i - 1][j]) * k); assert.ok(q[1] - 5 > kit.ground(q[0], q[2]), `${q.map(Math.round)}`); }
});

test('only a triangle that nobody can ever see is left out', () => {
  assert.ok(!faces([0, 0, 300], [10, 0, 300], [10, 10, 300]), 'a wall that looks south, far in the south'); assert.ok(faces([10, 0, 300], [0, 0, 300], [0, 10, 300]), 'and one that looks north');
  assert.ok(faces([0, 5, 300], [0, 5, 310], [10, 5, 310]), 'a flat roof');
});
