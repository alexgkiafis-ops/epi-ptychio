/* What would reach the card in a sharp picture, including the people and the moving things. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Frustum, Matrix4 } from 'three';
import { enter } from './kit/place.js';
import { createPace, detail } from '../src/engine/pace.js';

function count({ place: { scene }, game: { view: { camera } } }) {
  const view = new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
  scene.updateMatrixWorld(); scene.onBeforeRender(null, scene, camera);
  let objects = 0, triangles = 0;
  scene.traverseVisible(o => {
    if (!o.geometry || !camera.layers.test(o.layers) || !o.material.visible || o.frustumCulled && !view.intersectsObject(o)) return;
    const g = o.geometry, n = Math.min(g.drawRange.count, (g.index ?? g.attributes.position).count - g.drawRange.start) * (o.isInstancedMesh ? o.count : 1);
    if (n > 0) { objects++; if (o.isMesh) triangles += n / 3; }
  });
  scene.onAfterRender(null, scene, camera);
  return [objects, triangles];
}

/* [x, z, yaw, visible objects, triangles] measured before the change, at 12642a9. */
for (const [region, views] of Object.entries({
  plain: [[40, 62.6, 200, 132, 22018], [40, 44, 225, 127, 22238], [36, 7.6, 270, 143, 21695]],
  coast: [[15, 0, 180, 65, 10879], [80, 1, 270, 83, 19431], [6, -34, 0, 60, 12790]]
})) test(region + ' draws the same things at the original distance', async () => {
  const name = 'k25/' + region, g = await enter(await import('../src/courses/' + name + '/index.js'), { name, mem: region === 'coast' ? { seen: true, hill: 'told' } : {} });
  const pace = createPace({ show() {}, cost() { g.place.preview(g.game.hero); count(g); return 13; } });
  pace.reset('sharp');
  for (const [x, z, yaw, objects, triangles] of views) {
    g.stand(x, z, yaw * Math.PI / 180); await g.run(.5);
    assert.equal(detail.reach, 1);
    assert.deepEqual(count(g), [objects, triangles], [region, x, z].join(' '));
    const settled = count(g);   /* On the second picture the village has cut the newly visible outlines too. */
    pace.look(); g.place.preview(g.game.hero);
    assert.deepEqual(count(g), settled, 'also after both longer distances were too expensive');
  }
  try {
    const [x, z, yaw] = views[1];
    detail.reach = 2.5;
    g.stand(x, z, yaw * Math.PI / 180); await g.run(.5);
    const [objects, triangles] = count(g);
    assert.ok(objects > views[1][3] && triangles > views[1][4], [objects, triangles].join(' '));
  } finally { detail.reach = 1; }
});
