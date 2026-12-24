/* What stands and moves in the near of the far country (land/far/near.js). No picture is needed. */
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const THREE = await import('three');
const { createCountry, heightAt, inBay } = await import('../src/courses/k25/land/country.js');
const { HOME, WAIT, WHEEL } = await import('../src/courses/k25/land/far/near.js');

const world = lit => { const scene = new THREE.Scene(), far = createCountry('k25/coast', { scene, lit: () => lit }), all = n => far.group.children.filter(o => o.name === `far near ${n}`); return { far, all, at: () => all('boat').map(o => [o.position.x, o.position.z]) }; };
const run = (far, from, secs) => { for (let t = from; t < from + secs; t += .1) far.tick(t); };

test('the wheel stands in its stream and has room to turn', () => {
  const { x, y, z, r } = WHEEL, foot = heightAt(x, z);
  assert.ok(y - r < foot && y - r > foot - 2.5, 'its lowest paddles are in the water');
  for (let a = 0; a < Math.PI; a += .3) assert.ok(heightAt(x + Math.cos(a) * r, z) < y + 1);
});

test('the wheel turns with the bridge and not before', () => {
  const lit = {}, { far, all } = world(lit), [wheel] = all('wheel');
  run(far, 0, 3); assert.equal(wheel.rotation.z, 0);
  lit.tolls = true; run(far, 3, 3); assert.ok(Math.abs(wheel.rotation.z) > .5);
});

test('the boats wait for the lighthouse, sail home over water, and are at home for whoever comes later', () => {
  const lit = {}, { far, all, at } = world(lit), near = (a, b) => a.forEach((q, i) => assert.ok(Math.hypot(q[0] - b[i][0], q[1] - b[i][1]) < .01));
  run(far, 0, 2); near(at(), WAIT);
  const on = n => all(n).map(o => o.userData.chunk.on); assert.deepEqual([...on('boats out'), ...on('boats home'), ...on('boat')], [true, false, false, false, false, false], 'one thing to draw while they lie still');
  lit.lighthouse = true;
  for (let t = 2; t < 50; t += .1) { far.tick(t); for (const [x, z] of at()) assert.ok(inBay(x, z), `${x}, ${z} is on land`); }
  near(at(), HOME);
  assert.deepEqual([...on('boats out'), ...on('boats home'), ...on('boat')], [false, true, false, false, false, false]);
  const late = world({ lighthouse: true }); near(late.at(), HOME); assert.equal(late.all('boats home')[0].userData.chunk.on, true);
});

test('birds sleep at night, and the near draws no more triangles at once than its share', () => {
  const lit = {}, { far, all } = world(lit), on = () => ['flock 0', 'storks 0'].map(n => all(n)[0].userData.chunk.on);
  far.tick(1); assert.deepEqual(on(), [true, true]); lit.sun = true; far.tick(2); assert.deepEqual(on(), [false, false]);
  const size = far.group.children.filter(o => o.name.startsWith('far near') && o.userData.chunk.on).reduce((s, o) => s + (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3, 0);
  assert.ok(size <= 5000, `${size} triangles`);
});
