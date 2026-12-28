/* The small pictures have no skeleton for kit/place to watch. Read their feet straight out of the triangles.
   A step exchanges the front and back feet. Moving the whole figure or turning it around cannot do that. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { enter } from './kit/place.js';
const { crowd } = await import('../src/courses/k25/land/far/people.js'), { before } = await import('../src/courses/k25/plain/play.js');

/** How far one sole is ahead of the other, in the direction he faces. */
function apart(pos, x, y, z, yaw, kind) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  let l = 0, r = 0, nl = 0, nr = 0, low = Infinity, high = -Infinity;
  for (let i = 0; i < pos.length; i += 3) {
    if (pos[i + 1] < y - .1 || pos[i + 1] > y + .22) continue;
    const dx = pos[i] - x, dz = pos[i + 2] - z;
    if (dx * dx + dz * dz > .5) continue;
    const along = dx * s + dz * c;
    if (kind === 'goat' && along < 0) continue;
    low = Math.min(low, pos[i + 1]); high = Math.max(high, pos[i + 1]);
    if (dx * c - dz * s < 0) { l += along; nl++; } else { r += along; nr++; }
  }
  /* At the benches a single trunk sampled between two pictures can be off centre too.
     Demand a planted sole and a raised one in the same picture. */
  if (kind === 'town' && (Math.abs(low - y) > .002 || high - low < .03 || nl !== nr)) return 0;
  return l / nl - r / nr;
}

test('from the benches the keeper still steps, and so do the washerwoman and the postman', async t => {
  const g = await enter(await import('../src/courses/k25/town/index.js'), { name: 'k25/town', mem: { master: true }, met: { places: { 'k25/coast': { bridge: true } } } });
  t.mock.method(Date, 'now', () => (4000 + g.time) * 1000);
  const { pop } = g.probe, pos = g.place.scene.getObjectByName('people down the street').geometry.attributes.position.array;
  const seen = { bear: 0, wash: 0, post: 0 };
  g.stand(7, 1, -2.2, 14);
  await g.run(53, () => {
    for (const q of pop.all) if (q.id in seen && !q.full && q.distance < 32 && (q.p.pose === 'walk' || q.p.pose === 'push')) {
      const { x, y, z, yaw } = q.p, d = apart(pos, x, y, z, yaw, 'town');
      if (Math.abs(d) > .12) seen[q.id] |= d > 0 ? 1 : 2;
    }
  });
  assert.deepEqual(seen, { bear: 3, wash: 3, post: 3 });
  for (const q of pop.all.filter(q => q.id === 'gold' || q.id === 'grey')) {
    assert.ok(await g.until(() => q.p.y > 8.5 && q.p.y < 8.75 && q.p.hop < .5, 6));
    g.stand(q.p.x, q.p.z + .9, 0, 8.5); g.face(q.a);
    g.place.spots.find(s => s.who === q.a).do();
    await g.run(.25, () => { assert.equal(q.a.posed, 'hop', q.id); });
    await g.read(3);
  }
  g.leave();
});

test('the boy between the heaps steps in the field picture too. On the shore the seated and standing figures keep their feet still', async () => {
  const g = await enter(await import('../src/courses/k25/plain/index.js'), { name: 'k25/plain', mem: before('leave') });
  const { room, WHO } = g.probe, { field } = room, mesh = room.scene.getObjectByName('people in the fields'), lad = field.hands.find(h => h.id === 'lad');
  g.stand(-60, 0); let ahead = 0, behind = 0;
  await g.run(3, () => {
    const { at, back } = field.walker(), d = apart(mesh.geometry.attributes.position.array, lad.x + at - mesh.position.x, lad.y, lad.z - mesh.position.z, lad.yaw + (back ? Math.PI : 0));
    if (d > .12) ahead++; if (d < -.12) behind++;
  });
  assert.ok(ahead > 10 && behind > 10, `feet exchanged in the field: ${ahead}, ${behind}`);
  for (const a of [WHO.captain, WHO.wife]) {
    g.stand(a.x, a.z - 5, 0, a.y); await g.run(.5);
    assert.ok(a.model.root.visible);
    for (const joint of [a.model.joints.footL, a.model.joints.footR]) {
      const foot = () => joint.getWorldPosition(new Vector3()), at = foot();
      await g.run(.8, () => { assert.ok(foot().distanceTo(at) < .02, a.id); });
    }
  }
  g.leave();
});

test('the three passengers take the steps down, even the second time when the lady has already sat down', async () => {
  const g = await enter(await import('../src/courses/k25/plain/index.js'), { name: 'k25/plain', mem: before('exit') });
  const { room, WHO } = g.probe;
  g.stand(43, 9, Math.PI); await g.run(4, () => { if (g.talking) g.game.stage.next(); });   /* they brush against him here: no line keeps its picture up meanwhile */
  for (let i = 0; i < 2; i++) {
    const seen = new Set();
    room.train.off(WHO.marina);
    await g.run(12, () => {
      for (const a of [WHO.marina, WHO.man, WHO.lady]) if (a.y > 1.3 && a.y < 2 && Math.abs(a.x - 45.17) < .3 && a.stride > 0) seen.add(a.id);
    });
    assert.deepEqual(seen, new Set(['marina', 'man', 'lady']));
    assert.equal(WHO.lady.posed, 'sit');
  }
  g.leave();
});

test('in the far country each change of picture exchanges the feet. A climber changes rungs and a seated oarsman rides', () => {
  for (const act of ['walk', 'goat', 'climb', 'row', 'push', 'pull']) {
    const figure = crowd([{ x: 0, z: 0, act, long: 10, step: 0, size: 1 }], { bake: () => [1, 1, 1], ground: () => 0 });
    const pos = new Float32Array(figure.corners * 3);
    const picture = i => {
      figure.pose(pos, i / 5);
      if (act === 'walk' || act === 'goat') return apart(pos, 0, 0, i * (act === 'goat' ? .06 : .25), 0, act);
      if (act === 'climb') return pos[1] - i * .16;
      return pos[2] - (act === 'row' ? i * .15 : 0);
    };
    let last = picture(0);
    for (let i = 1; i < 12; i++) {
      const now = picture(i);
      if (['row', 'push', 'pull'].includes(act)) assert.ok(Math.abs(now - last) < .01, `${act}: ${now} after ${last}`);
      else assert.ok(now * last < -.001, `${act}: ${now} after ${last}`);
      last = now;
    }
  }
});
