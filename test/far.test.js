/* The far country as a whole (land/far): few things to draw, the pattern of the ground only where one can see it, and a village with windows. */
import { detail } from '../src/engine/pace.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const { VILLAGE, createCountry } = await import('../src/courses/k25/land/country.js'), { fronts } = await import('../src/courses/k25/land/far/fronts.js');
const { grained, join } = await import('../src/courses/k25/land/far/thrift.js'), { whole } = await import('../src/engine/sieve.js');
const country = name => { const scene = new THREE.Scene(); return { scene, all: createCountry(`k25/${name}`, { scene, lit: () => ({}) }).group.children }; }, seen = name => country(name).all, count = o => (whole(o.geometry)?.length ?? o.geometry.attributes.position.count) / 3;

test('from the bay all that stands still is four things, and joining loses no triangle and no colour', () => {
  const all = seen('coast'), names = all.map(o => o.name), four = ['far fields', 'far slopes', 'far things', 'far country'].map(n => all.find(o => o.name === n)); assert.ok(four.every(Boolean), names.join());
  for (const n of ['far quarry', 'far cape', 'far tower afar', 'far massif', 'far track', 'far ranges', 'far near mill']) assert.ok(!names.includes(n), `${n} is still drawn by itself`);
  const alone = seen('mountain').filter(o => /^far (massif|steps|plateau|archive|cape|fields|ranges|track)$/.test(o.name)); assert.equal(alone.length, 8, alone.map(o => o.name).join());
  assert.ok(four.reduce((n, o) => n + count(o), 0) > alone.reduce((n, o) => n + count(o), 0));
  for (const o of four) { for (const a of Object.values(o.geometry.attributes)) { assert.equal(a.count, o.geometry.attributes.position.count); assert.ok(a.array.every(Number.isFinite)); } assert.ok(whole(o.geometry).reduce((m, i) => Math.max(m, i), 0) < o.geometry.attributes.position.count); }
  /* and by itself: three things, of which two belong together */
  const thing = (x, tint) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from([x, 0, 0, x + 1, 0, 0, x, 1, 0]), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(9).fill(tint), 3)); g.setIndex([0, 1, 2]); return { object: new THREE.Mesh(g) }; };
  const list = [thing(0, .1), thing(5, .2), thing(9, .3)], [a, b, c] = list; join(list, o => o !== b.object, 'both'); assert.deepEqual(list, [a, b]); assert.equal(a.object.name, 'both');
  assert.deepEqual([...a.object.geometry.index.array], [0, 1, 2, 3, 4, 5]); assert.equal(a.object.geometry.attributes.position.array[9], 9); assert.deepEqual([...a.object.geometry.attributes.color.array].map(v => +v.toFixed(1)), [...Array(9).fill(.1), ...Array(9).fill(.3)]); assert.notEqual(c.object.geometry, a.object.geometry);
});
test('what is far away reads no picture, what is near keeps the pattern of its ground', () => {
  const all = seen('coast'), one = n => all.find(o => o.name === n), reads = n => /texture2D/.test(one(n).material.fragmentShader);
  for (const n of ['far things', 'far country', 'far south train']) assert.ok(!reads(n), n);
  for (const n of ['far slopes', 'far fields']) assert.ok(reads(n), n);
  /* a hill of the village has its pattern, and nobody who is near anything with a pattern sees it bald */
  assert.ok(grained(one('far slopes').geometry, { x: 80, z: 0 }));
});
test('the village has windows on the sides that the plain and the bay see, none inside another house', () => {
  const quads = [], p = { quad: (...q) => { quads.push(q); return p; }, add: () => p };
  fronts(p, VILLAGE, { S: () => null, C: { blue: '#2f5fa8' }, loft: () => null });
  assert.ok(quads.length > 120 && quads.length < 420, String(quads.length));
  for (const q of quads.filter(q => q[4] === '#2f5fa8')) { const [x, z] = [0, 2].map(k => (q[0][k] + q[2][k]) / 2); assert.ok(!VILLAGE.some(([a, b, c, d, top]) => x > a && x < b && z > c && z < d && top > q[2][1]), `${x}, ${z}`); }
});
test('from the hill the far country costs a third of what it is, and by boat it is there all the way', () => {
  const { scene, all } = country('coast'), total = all.filter(o => o.isMesh).reduce((n, o) => n + count(o), 0);
  const look = (x, y, z, yaw) => { const c = new THREE.PerspectiveCamera(52, 16 / 9, .1, 9000), a = yaw * Math.PI / 180; c.position.set(x, y, z); c.lookAt(x + Math.sin(a), y - .04, z + Math.cos(a)); c.updateMatrixWorld(true); scene.onBeforeRender(null, scene, c); return all.filter(o => o.isMesh && o.visible && o.layers.mask).reduce((n, o) => n + (o.geometry.index ? Math.min(o.geometry.drawRange.count, o.geometry.index.count) : o.geometry.attributes.position.count) / 3, 0); };
  for (const yaw of [225, 250, 270, 290, 315]) { const n = look(80.5, 18.6, 1.5, yaw); assert.ok(n > 2000 && n < total * .36, `${yaw}: ${n} of ${total}`); }
  for (const x of [-100, -200, -300, -400]) assert.ok(look(x, 3, 30, 280) > 1200, String(x));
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

test('a change of reach brings the grain back on a region built earlier, without changing its meshes', () => {
  const { scene, all } = country('coast'), cam = new THREE.PerspectiveCamera(), hills = all.find(o => o.name === 'far country'), flat = hills.material;
  const draw = r => { detail.reach = r; scene.onBeforeRender(null, scene, cam); };
  try {
    draw(1); assert.equal(hills.material, flat);
    draw(2.5); assert.match(hills.material.fragmentShader, /texture2D/);
    draw(1); assert.equal(hills.material, flat);
  } finally { detail.reach = 1; }
});
