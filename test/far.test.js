/* The far country as a whole (land/far): few things to draw, the pattern of the ground only where one can see it, and a village with windows. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const { VILLAGE, createCountry } = await import('../src/courses/k25/land/country.js'), { fronts } = await import('../src/courses/k25/land/far/fronts.js');
const seen = name => createCountry(`k25/${name}`, { scene: new THREE.Scene(), lit: () => ({}) }).group.children, count = o => (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;

test('from the bay the west is one thing, and joining loses no triangle and no colour', () => {
  const names = seen('coast').map(o => o.name), west = seen('coast').find(o => o.name === 'far west');
  for (const n of ['far quarry', 'far cape', 'far tower afar', 'far massif', 'far track']) assert.ok(!names.includes(n), `${n} is still drawn by itself`);
  const alone = seen('mountain').filter(o => /^far (massif|steps|plateau|archive|cape)$/.test(o.name)); assert.equal(alone.length, 5);
  assert.ok(count(west) > alone.reduce((n, o) => n + count(o), 0));
  for (const a of Object.values(west.geometry.attributes)) { assert.equal(a.count, west.geometry.attributes.position.count); assert.ok(a.array.every(Number.isFinite)); }
  assert.ok(Math.max(...west.geometry.index.array) < west.geometry.attributes.position.count);
});
test('what is far away reads no picture, what is near keeps the pattern of its ground', () => {
  const all = seen('coast'), reads = n => /texture2D/.test(all.find(o => o.name === n).material.fragmentShader);
  for (const n of ['far west', 'far west hills', 'far south town']) assert.ok(!reads(n), n);
  for (const n of ['far fields', 'far south hills -225', 'far near mill']) assert.ok(reads(n), n);
});
test('the village has windows on the sides that the plain and the bay see, none inside another house', () => {
  const quads = [], p = { quad: (...q) => { quads.push(q); return p; }, add: () => p };
  fronts(p, VILLAGE, { S: () => null, C: { blue: '#2f5fa8' }, loft: () => null });
  assert.ok(quads.length > 120 && quads.length < 420, String(quads.length));
  for (const q of quads.filter(q => q[4] === '#2f5fa8')) { const [x, z] = [0, 2].map(k => (q[0][k] + q[2][k]) / 2); assert.ok(!VILLAGE.some(([a, b, c, d, top]) => x > a && x < b && z > c && z < d && top > q[2][1]), `${x}, ${z}`); }
});
test('whoever walks in the village draws only what can turn to him, and whoever comes by boat sees no holes', () => {
  const scene = new THREE.Scene(), all = createCountry('k25/coast', { scene, lit: () => ({}) }).group.children, size = () => all.reduce((n, o) => n + (o.geometry.index?.count ?? 0) / 3, 0), look = x => { const c = new THREE.PerspectiveCamera(); c.position.set(x, 3, 30); c.updateMatrixWorld(true); scene.onBeforeRender(null, scene, c); };
  look(0); const home = size(); look(-400); const boat = size(); look(0); assert.equal(size(), home); assert.ok(home < boat - 700, `${home} ${boat}`);
});
