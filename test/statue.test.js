/* From far away an exercise is one thing (engine/statue.js), and every thing of the plain goes as a whole (plain/built.js): «their poles are invinsible, their top is visible, so its stuff flying» (the user). */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import './kit/place.js';   /* a document to paint on */
import { ink } from '../src/engine/ink.js';
import { detail } from '../src/engine/pace.js';
import { statue } from '../src/engine/statue.js';

const box = (color, x = 0, more = {}) => { const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color, ...more })); m.position.x = x; return m; };
/** What would be drawn: whatever is visible and on the layer of the camera. */
const drawn = group => { const out = []; const walk = o => { if (!o.visible) return; if (o.isMesh && o.layers.test(new THREE.PerspectiveCamera().layers)) out.push(o); o.children.forEach(walk); }; walk(group); return out; };

test('many things are one, in their colours and where they stand, and they are themselves again when one comes near', () => {
  const g = new THREE.Group(), red = box('#ff0000', 2), blue = box('#0000ff', -3), child = box('#00ff00', 1), gone = box('#ffffff', 9); g.position.set(5, 1, 7); g.rotation.y = 1; red.add(child); gone.visible = false; g.add(red, blue, gone);
  const far = statue(g); assert.equal(drawn(g).length, 3); far(true); const one = drawn(g); assert.equal(one.length, 1); assert.equal(far.meshes, 1); assert.ok(far.on);
  const p = one[0].geometry.attributes; assert.equal(p.position.count, 36 * 3, 'three of them, not the one that nobody sees'); one[0].geometry.computeBoundingBox(); assert.deepEqual([one[0].geometry.boundingBox.min.x, one[0].geometry.boundingBox.max.x], [-3.5, 3.5]);
  assert.deepEqual([...p.color.array.slice(0, 3)], [1, 0, 0]); far(false); assert.deepEqual(drawn(g), [red, child, blue]); assert.equal(red.layers.mask, 1);
});
test('while he looks on from afar somebody may move something: then it is joined anew, and only then', () => {
  const g = new THREE.Group(), a = box('#ff0000'), b = box('#00ff00', 2); g.add(a, b); const far = statue(g); far(true); const first = drawn(g)[0]; far(true); assert.equal(drawn(g)[0], first, 'nothing has changed');
  b.position.x = 6; far(true); const next = drawn(g)[0]; assert.notEqual(next, first); next.geometry.computeBoundingBox(); assert.equal(next.geometry.boundingBox.max.x, 6.5);
  a.visible = false; far(true); assert.equal(drawn(g)[0].geometry.attributes.position.count, 36); a.visible = true; b.material.color.set('#0000ff'); far(true); assert.equal(drawn(g)[0].geometry.attributes.position.count, 72);
  const c = box('#ffffff', 3); g.add(c); far(true); assert.equal(drawn(g)[0].geometry.attributes.position.count, 108); far(false); assert.deepEqual(drawn(g), [a, b, c]);
});
test('a black edge stays one, a writing is a plate or nothing, and what cannot be joined stays', () => {
  const g = new THREE.Group(), edges = [0, 3].map(x => { const m = box('#000000', x); m.material = ink({ line: .02 }); return m; }), plate = box('#ffffff', 1, { map: new THREE.Texture() }), marks = box('#ffffff', 1, { map: new THREE.Texture(), transparent: true }), glass = box('#88ccff', 4, { transparent: true });
  plate.userData.plate = '#f6ead2'; marks.userData.plate = null; g.add(...edges, plate, marks, glass); const far = statue(g); far(true); const all = drawn(g);
  assert.equal(all.length, 3, 'the edges, the plate, the glass'); assert.ok(all.includes(glass)); const black = all.find(m => m.material.isShaderMaterial); assert.equal(black.geometry.attributes.position.count, 72); assert.ok(black.geometry.attributes.normal);
  assert.ok(!all.some(m => m !== glass && m.material.map));
});

test('from down the line the upright placards keep their letters while the track plates flatten', () => {
  const g = new THREE.Group(), sign = box('#ffffff'), floor = box('#ffffff');
  sign.userData.plate = floor.userData.plate = '#fffddd'; floor.rotation.x = -Math.PI / 2; g.add(sign, floor);
  const far = statue(g, { signs: true }); far(true);
  assert.ok(drawn(g).includes(sign)); assert.ok(!drawn(g).includes(floor)); assert.equal(far.meshes, 1);
  far(false); assert.deepEqual(drawn(g), [sign, floor]);
});

test('the parts of one thing go together: no rung without its ladder, no lamp without its pole. Only a knob goes alone', async () => {
  const { createStill, whole } = await import('../src/courses/k25/plain/built.js'), { block } = await import('../src/engine/shapes.js'), { createEye } = await import('../src/engine/sieve.js'), mat = new THREE.MeshBasicMaterial();
  const B = (...b) => ({ s: block(...b, { size: 0 }) }), pole = B(-.05, .05, 0, 3, -.05, .05), light = B(-.2, .2, 3, 3.5, -.2, .2), rungs = Array.from({ length: 9 }, (_, i) => B(.4, .9, i * .3, i * .3 + .04, 0, .04)), knob = B(0, .04, 1, 1.04, .05, .09), parts = [pole, light, ...rungs, knob];
  const still = createStill({ bake: () => [1, 1, 1] }); for (const p of parts) still.add(p.s, mat, { whole: whole(parts) }); const group = still.build(), mesh = group.children[0], n = p => p.s.pos.length / 9, eye = createEye(), was = detail.reach, seen = d => { const cam = new THREE.PerspectiveCamera(55, 16 / 9, .1, 900); cam.position.set(0, 1.6, d); cam.lookAt(0, 1.6, 0); cam.updateMatrixWorld(); still.look(eye.look(cam)); return mesh.geometry.drawRange.count === Infinity ? mesh.geometry.index.count / 3 : mesh.geometry.drawRange.count / 3; };
  try { detail.reach = 1; const some = seen(4), far = seen(60); assert.ok(far > 0 && far >= some - n(knob) - 2, `${some} from near, ${far} from sixty metres`); assert.ok(seen(20) >= far); } finally { detail.reach = was; }
  assert.throws(() => still.add(pole.s, undefined, {}), /without a picture/);
});
