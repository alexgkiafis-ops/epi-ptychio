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

/* [x, z, yaw]. What a weak computer draws, which sees 1.6 times as far as a thing asks for, and what a strong one draws. Measured on one core without a card: 200 things and 39,000 triangles cost 1.2 times
   the yard. Triangles that stand still are cheap; it is the number of things that counts (engine/statue.js). */
const WEAK = [1.6, 230, 44000, 'low'], STRONG = [2.5, 300, 53000, 'sharp'];
for (const [region, views] of Object.entries({
  plain: [[40, 62.6, 200], [40, 44, 225], [36, 7.6, 270], [40, 30, 250], [-40, 10, 90]],
  coast: [[15, 0, 180], [80, 1, 270], [6, -34, 0]]
})) test(region + ' fits into what a weak and a strong computer can draw, and a distance that was too much leaves nothing behind', async () => {
  const name = 'k25/' + region, g = await enter(await import('../src/courses/' + name + '/index.js'), { name, mem: region === 'coast' ? { seen: true, hill: 'told' } : {} });
  let asked = 0; const pace = createPace({ show() {}, cost() { g.place.preview(g.game.hero); count(g); return asked++ < 1 ? 3 : 30; } }), was = detail.step;   /* the pixels are cheap, the distance is not */
  try {
    for (const [x, z, yaw] of views) {
      const seen = [];
      for (const [reach, most, triangles, step] of [WEAK, STRONG]) {
        detail.reach = reach; detail.step = step; g.stand(x, z, yaw * Math.PI / 180); await g.run(.5); const n = count(g); seen.push(n);
        assert.ok(n[0] <= most && n[1] <= triangles, [region, x, z, reach, ...n].join(' '));
      }
      assert.ok(seen[1][1] >= seen[0][1], 'further is more');
      detail.step = 'sharp'; detail.reach = WEAK[0]; g.stand(x, z, yaw * Math.PI / 180); await g.run(.5); seen[0] = count(g);   /* the same distance with the wheat of the sharp picture */
      asked = 0; pace.reset('auto'); pace.look(); assert.equal(detail.reach, WEAK[0]); g.place.preview(g.game.hero); await g.run(.5);
      const left = count(g); assert.ok(left[0] <= seen[0][0] + 3 && left[1] <= seen[0][1] * 1.08, 'only what lies in the four metres of play: ' + [left, seen[0]].join(' '));
    }
  } finally { detail.reach = 1; detail.step = was; }
});
