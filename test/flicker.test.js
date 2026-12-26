/* A different picture on the same patch of wall can flash as the camera moves. Check the actual batches, including both ways of looking into the distance. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, Scene, Texture, Vector3 } from 'three';
import { survey, vec } from '../tools/floats.mjs';
import { twins, surfaces, inspect } from '../tools/flicker.mjs';

test('a face touching just an edge is safe, a second skin on it is not', () => {
  const face = (x, z) => ({ name: 'sill', v: [[x, 0], [x + 1, 0], [x, 1]].map(([u, v]) => new Vector3(u, v, z)) });
  const a = face(0, 0);
  assert.equal(twins([a, face(1, 0), face(0, .006)]).length, 0);
  assert.equal(twins([a, face(.5, .002)])[0].area, .125);
});

test('only identical paint can share a plane, even within one batch', () => {
  const scene = new Scene(), m = new MeshBasicMaterial({ map: new Texture(), vertexColors: true });
  const plane = () => new Mesh(new PlaneGeometry().setAttribute('color', new Float32BufferAttribute(Array(12).fill(1), 3)), m);
  const a = plane(), b = plane(), count = () => twins(surfaces(scene, false)).length;
  scene.add(a, b);
  assert.equal(count(), 0);
  b.geometry.attributes.uv.setX(0, .5);
  assert.ok(count());
  b.geometry.attributes.uv.setX(0, 0);
  b.geometry.attributes.color.setX(1, .6);
  assert.ok(count());
  b.visible = false;
  assert.equal(count(), 0);
});

survey();
for (const id of ['yard', 'class', 'hall', 'coast', 'plain', 'far']) test(id + ' has no competing surfaces of five square centimetres or more', async () => {
  const hits = await inspect(id, .00401, .0005); /* include 4 mm even after conversion to Float32 */
  assert.deepEqual(hits.slice(0, 10).map(t => [vec(t.at), t.a, t.b]), [], 'node tools/flicker.mjs ' + id + ' --gap=.00401 --least=.0005');
});
