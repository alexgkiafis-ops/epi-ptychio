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
test('from the plain one sees where the rails go: the Tower before the sun and the Mountain, however short the lens', () => {
  const scene = new THREE.Scene(), country = createCountry('k25/plain', { scene, lit: () => ({}) }), cam = new THREE.PerspectiveCamera(55, 16 / 9, .1, scene.userData.far), TOWER = [-833, -110], PEAK = [-490, -345];
  /** How high whatever is drawn reaches there now, in the metres of the country. */
  const high = ([x, z], r) => Math.max(0, ...country.group.children.filter(o => o.visible && o.isMesh && o.geometry.index && /^far/.test(o.material.name)).flatMap(o => { const q = o.geometry.attributes.position.array, { index, drawRange: d } = o.geometry, n = Math.min(index.count, d.count); return Array.from(index.array.subarray(0, n)).filter(i => Math.hypot(q[i * 3] - x, q[i * 3 + 2] - z) < r).reduce((m, i) => Math.max(m, q[i * 3 + 1]), 0); }));
  const look = (x, z, yaw) => { cam.position.set(x, 3, z); cam.lookAt(x - Math.sin(yaw), 3, z - Math.cos(yaw)); cam.updateMatrixWorld(true); scene.onBeforeRender(null, scene, cam); };
  assert.ok(cam.far < 300, 'the lens itself ends long before them');
  for (const x of [40, 14, -30, -95]) { look(x, 6, Math.PI / 2); assert.ok(high(TOWER, 14) > 150, `from ${x} no Tower at the end of the rails`); assert.ok(high(PEAK, 60) > 120 || x < -80, `from ${x} no Mountain`); }
  look(40, 6, -Math.PI / 2); assert.equal(high(TOWER, 14), 0, 'and behind him it is not drawn');
});
