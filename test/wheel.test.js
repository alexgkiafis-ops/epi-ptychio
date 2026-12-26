/* Nobody waits for a bucket. Use the same drive, moving floors and country as the browser, with a
   repeatable clock so that a missed step at the very end of a lap can be tried again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enter } from './kit/place.js';
import * as THREE from 'three';
import { motor, drive } from '../src/player/motor.js';
import { createRide, end, across, run } from '../src/courses/k25/wheel/ride.js';
import { here, local, phase, WHEEL, LEVEL, WATER, WAY, CHANNEL, SPANS } from '../src/courses/k25/land/far/mill.js';
import { ground } from '../src/courses/k25/wheel/ground.js';
import { WATERMAN, LITTLE, COOK, GRANNY, HOLD } from '../src/courses/k25/wheel/lines.js';
import { createRoom } from '../src/courses/k25/wheel/room.js';
import { createPlace } from '../src/courses/k25/wheel/index.js';
import { OFFSET, REGIONS } from '../src/courses/k25/land/country.js';

const board = WHEEL.yaw + Math.PI, still = { x: 0, z: 0 };
function trial(n, [x, z] = here(-6.5, 20), y = ground(x, z)) {
  const dt = 1 / [20, 30, 60, 24][n % 4], m = motor(x, z, board, y), b = m.body, sounds = [];
  let ms = Math.abs(Math.sin(21.28 * n + 4.1) * 1e7), time = 0;
  const ride = createRide({ clock: () => phase(ms), sound: name => sounds.push(name) });
  function go(until, direction = () => null, seconds = 45) {
    for (let limit = time + seconds; time < limit; time += dt) {
      ms += dt * 1000;
      const a = direction();
      drive(m, ride.world, typeof a === 'number' ? { x: Math.sin(a), z: Math.cos(a), dash: n % 3 === 1 } : a ?? still, dt);
      ride.after(m);
      assert.ok(b.y >= -.26 && Number.isFinite(b.x + b.y + b.z), 'below the bed');
      if (until()) return time;
    }
    assert.fail('stuck on lap ' + n + ' at ' + [b.x, b.y, b.z].map(v => v.toFixed(2)));
  }
  return { m, b, ride, go, sounds };
}

test('a hundred starts by either way down, from a walk or at a run, including twenty frames a second', () => {
  for (let n = 0; n < 100; n++) for (const dive of [true, false]) {
    const { go, b, ride, sounds } = trial(n);
    const up = go(() => b.floor?.bucket, () => board, 6);
    const top = go(() => b.floor?.channel, () => board, 11);
    assert.ok(top - up > 7 && top - up < 10);
    if (dive) {
      let jump = true;
      go(() => b.grounded && b.y < WATER, () => {
        const [x, z] = here(0, -1), want = { x, z, jump }; jump = false; return want;
      }, 3);
      assert.ok(sounds.includes('dive'));
    } else {
      go(() => b.x > 89, () => end.yaw, 18);
      const slide = go(() => ride.slide, () => Math.atan2(85.7 - b.x, -2.7 - b.z), 4);
      const back = go(() => b.grounded && b.y < WATER, undefined, 11);
      assert.ok(back - slide >= 9 && back - slide < 10);
    }
    assert.ok(sounds.includes('splash'));
  }
});

test('one jump at the tip sends the same rider under the axle and round again', () => {
  for (let n = 0; n < 12; n++) {
    const { go, b } = trial(n);
    go(() => b.floor?.bucket, () => board);
    const seat = b.floor;
    go(() => seat.a > 3.08);
    go(() => !b.grounded, () => ({ ...still, jump: true }), .15);
    go(() => b.grounded, undefined, 1);
    assert.equal(b.floor, seat);
    go(() => b.y < WATER, undefined, 11);
    go(() => b.y > 20, undefined, 10);
    assert.equal(b.floor, seat);
  }
});

test('the current carries a resting rider around the bend and into the cistern', () => {
  const { go, b } = trial(4);
  go(() => b.floor?.bucket, () => board);
  go(() => b.x > 87, undefined, 76);
  assert.equal(b.y, LEVEL);
});

test('a way back from either side of every arch, from the wheel and from the steps', () => {
  const points = [];
  for (let i = 0; i <= 2 * SPANS; i++) for (const s of [-1, 1]) points.push(across(run * i / (2 * SPANS), 2 * s));
  for (let i = -11; i <= 11; i++) for (const s of [-1, 1]) points.push(here(i, s * 2.4));
  for (const [i, p] of points.entries()) {
    const { go, b, m } = trial(i, p, 24);
    b.grounded = false;
    go(() => b.grounded, undefined, 3);
    const y = b.y;
    assert.ok(y >= ground(b.x, b.z) - .001);
    go(() => !m.doing && b.grounded, undefined, 2.5);
    assert.ok(Math.hypot(b.x, b.z) < 120);
  }
});

test('a running fall cannot get out behind the hedges, across the ditch or over the garden wall', () => {
  for (let i = 0; i < 32; i++) {
    const x = -86 + i * 6.3, z = -46 + i * 3.1;
    for (const [a, c, yaw] of [[x, -47, Math.PI], [x, 51, 0], [-87, z, -Math.PI / 2], [113, z, Math.PI / 2]]) {
      const { b, go } = trial(3 * i + 1, [a, c], ground(a, c) + 22);
      b.grounded = false;
      go(() => b.grounded, () => yaw, 3);
      assert.ok(b.x >= -92 && b.x <= 114 && b.z >= -48 && b.z <= 52);
    }
  }
});

test('a friend on a delayed connection has both feet on a visible bucket, with room for a neighbour', () => {
  const { ride } = trial(3);
  for (let i = 0; i < 200; i++) {
    ride.turn(phase(i * 103));
    const a = ride.buckets[0], [x, z] = here(a.u + .65, .34), old = { x, y: a.y, z, act: 'idle' };
    ride.turn(phase(i * 103 + 436));
    const now = ride.world.passenger(old);
    assert.ok(now.riding);
    const seat = ride.buckets.find(q => q.y === now.y);
    assert.ok(seat && Math.abs(local(now.x, now.z)[0] - seat.u) <= 1.5);
    assert.equal(ride.world.passenger({ ...old, act: 'jump' }).riding, undefined);
  }
});

test('the two fish and the cook answer with the seven lines in the book, and the bell and the seat work', async t => {
  t.mock.method(Date, 'now', () => 4000);
  const script = await readFile(new URL('../docs/script-wheel.md', import.meta.url), 'utf8');
  const g = await enter({ createPlace }, { name: 'k25/wheel' });
  async function talk(g, id, lines) {
    for (const text of lines) {
      const spot = g.place.spots.find(s => s.id === id);
      assert.ok(spot, id);
      const a = spot.who;
      g.stand(a.x - 1.12, a.z, Math.PI / 2, a.y);
      if (id === 'cook') { await g.run(1); await g.read(); await g.run(1.25); }
      assert.equal(g.here()?.id, id);
      await g.act();
      assert.equal(g.talking?.text, text);
      assert.ok(script.includes(text));
      await g.act(); await g.run(.3);
    }
  }
  await g.run(.12);
  await talk(g, 'waterman', WATERMAN);
  await talk(g, 'little', LITTLE);
  for (const text of [...GRANNY, HOLD]) assert.ok(script.includes(`- ${text}\n`), text);
  let bell = 0;
  g.game.sound = name => { if (name === 'race') bell++; };
  g.stand(90.5, -10.7, Math.PI, LEVEL); await g.act();
  assert.equal(bell, 1);
  g.stand(93, -7.5, Math.PI / 2, LEVEL); await g.act();
  assert.equal(g.here()?.id, 'up');
  await g.act(); assert.equal(g.hero.y, LEVEL); g.leave();
  const plain = await enter(await import('../src/courses/k25/plain/index.js'), { name: 'k25/plain', mem: { entered: true } });
  await plain.read(); await talk(plain, 'cook', COOK); plain.leave();
});

test('late positions go through the ordinary line and still give a solid neighbour both up here and in the watercourse', async () => {
  const { createOthers } = await import('../src/online/others.js'), { pack } = await import('../src/online/line.js');
  const ride = createRide(), remote = motor(0, 0), me = motor(0, 0);
  let t = 0;
  const players = createOthers({ now: () => t });
  players.enter({ world: ride.world, scene: new THREE.Scene() });
  players.hear(['you', 7]); players.hear(['in', 9, 0, 'k25/wheel', 'Α']);
  for (const up of [true, false]) {
    const yaw = up ? WHEEL.yaw + Math.PI / 2 : end.yaw, x = Math.sin(yaw), z = Math.cos(yaw);
    for (let i = 0; i < 80; i++) {
      t += 50;
      ride.turn(phase(t + 3000));
      const q = up ? ride.buckets[0] : { x: 45, y: LEVEL, z: -.55 };
      Object.assign(remote.body, { x: q.x, y: q.y, z: q.z });
      if (!(i % 3)) players.hear([9, ...pack(remote, { free: true }, t)]);
      ride.turn(phase(t + 3250));
      const near = up ? ride.buckets[0] : q, dist = i === 79 ? .65 : 1.2;
      Object.assign(me.body, { x: near.x - dist * x, y: near.y, z: near.z - dist * z });
      players.show(.05, me.body, { eye: { x: near.x, y: near.y + 2, z: near.z + 5 } });
      const friend = players.all.get(9);
      if (i > 12 && up) {
        assert.ok(friend.on);
        assert.ok(ride.buckets.some(a => Math.abs(a.y - friend.s.y) < .001));
      }
      const walls = players.meet(me, { x, z }, .05);
      if (i === 79) assert.equal(walls?.length, 1);
    }
  }
  players.hear([]);
});

test('both bridges and the path between them can be walked all the way to the steps', () => {
  for (const n of [0, 1]) {
    const { go, b } = trial(n, [-91, 20], 1.08);
    for (const [x, z] of WAY) go(() => Math.hypot(b.x - x, b.z - z) < .42, () => Math.atan2(x - b.x, z - b.z), 7);
    assert.ok(b.y > 2.2);
  }
});

test('one wheel on both sides of the ditch, with its pins on the same clock and its far end in the hill', async t => {
  t.mock.method(Date, 'now', () => 8123);
  const scene = new THREE.Scene(), { createCountry } = await import('../src/courses/k25/land/country.js');
  const far = createCountry('k25/plain', { scene, lit: () => ({ tolls: true }) });
  far.tick(1);
  const off = OFFSET['k25/wheel'], plain = OFFSET['k25/plain'], rim = scene.getObjectByName('far near wheel');
  assert.equal(rim.userData.chunk.of, 1 << REGIONS.indexOf('wheel'));
  assert.deepEqual(rim.position.toArray(), [off.x, WHEEL.y, off.z]);
  assert.equal(rim.rotation.y, WHEEL.yaw);
  assert.deepEqual([off.x + WAY[0][0] - plain.x, off.z + WAY[0][1] - plain.z], [72.4, 36]);
  assert.deepEqual(CHANNEL.at(-1), [88, -9]);
  assert.equal(SPANS, 7);
  const room = await createRoom({ view: { camera: new THREE.PerspectiveCamera() } });
  room.update(0, 1);
  assert.equal(room.scene.getObjectByName('far near wheel'), undefined);
  const trays = room.scene.getObjectByName('fifteen buckets');
  assert.equal(trays.count, 15);
  for (const [i, q] of room.ride.buckets.entries()) {
    const m = new THREE.Matrix4(), pin = new THREE.Vector3(0, -WHEEL.radius, 0);
    trays.getMatrixAt(i, m);
    pin.applyAxisAngle(new THREE.Vector3(0, 0, 1), -i * Math.PI * 2 / trays.count).applyMatrix4(rim.matrix);
    pin.sub(new THREE.Vector3(off.x, 0, off.z));
    assert.ok(pin.distanceTo(new THREE.Vector3(q.x, q.y, q.z)) < 1e-5);
    assert.ok(pin.distanceTo(new THREE.Vector3().setFromMatrixPosition(m)) < 1e-5);
  }
});

test('looking around from the rim, arches, slide and orchards stays within the room and country allowance', async () => {
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 1200), frustum = new THREE.Frustum(), matrix = new THREE.Matrix4();
  const r = await createRoom({ shared: { lit: { tolls: true } }, view: { camera } }), { scene } = r;
  r.update(0, 1); scene.updateMatrixWorld(true);
  for (const spot of [[-90, 4, 20], [-87, 4, 21], [-13, 5, 0], [0, 26, 0], [10, 23, 4], [32, 23, 1], [60, 13, 9], [75, 19, 12],
    [88, 23, -14], [97, 24, -6], [99, 26, -18], [108, 27, -37], [114, 29.56, -27], [114, 29, -12], [112, 33, 30]]) {
    const beside = spot[0] < -88;
    scene.userData.aside(beside, 60);
    camera.position.set(...spot);
    for (let a = 0; a < 360; a += 5) for (const pitch of [0, .15, .28, .6]) {
      camera.rotation.set(-pitch, Math.PI + a * Math.PI / 180, 0, 'YXZ'); camera.updateMatrixWorld();
      scene.onBeforeRender({ domElement: { height: 720 } }, scene, camera);
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      let calls = 0, triangles = 0;
      scene.traverseVisible(o => {
        if (!o.geometry || !o.layers.test(camera.layers) || o.frustumCulled && !frustum.intersectsObject(o)) return;
        const g = o.geometry;
        calls++;
        if (o.isMesh) triangles += Math.min(g.index?.count ?? g.attributes.position.count, g.drawRange.count) / 3 * (o.count ?? 1);
      });
      assert.ok(calls <= (beside ? 40 : 120) && triangles <= (beside ? 6000 : 16500), [spot, a, pitch, calls, triangles].join(' '));
    }
  }
});

test('the last wheat before the stream gives way too: it stands on both sides of the path, and not on it', async () => {
  const { WAY, sections } = await import('../src/courses/k25/land/far/mill.js'), room = await createRoom({ shared: { lit: {} }, view: { camera: new THREE.PerspectiveCamera() } }), path = sections(WAY), on = (j, w) => { const [x, , z] = path[j].at(w); return room.stands(x, z); };
  assert.equal(on(1, 0), 0, 'the path'); assert.equal(on(1, 1.9), 1); assert.equal(on(1, -1.9), 1); assert.equal(on(1, 1.7), .8, 'the rows at its edge'); assert.equal(room.stands(-70, -46), 1); assert.equal(room.stands(-70, -48), 0); assert.equal(room.stands(-40, 30), 0, 'it is cut before the stream');
  assert.equal(room.world.surface(null, -70, -40), 'straw'); assert.ok(room.world.surface(null, ...[0, 2].map(k => path[1].at(0)[k])) !== 'straw');
  let said = []; const g = { sound: (n, o) => said.push(n), online: { all: new Map([['a', { id: 'a', on: true, s: { x: -70, y: 1, z: 40, doing: null } }]]) }, hero: {} }, { walkers } = await import('../src/game/walkers.js'), w = walkers(g), list = w.crowd({ x: 1, y: 2, z: 3 }); assert.deepEqual(list.map(o => [o.x, o.z]), [[1, 3], [-70, 40]]); w.brushed({ first: true, speed: 5 }); assert.deepEqual(said, ['brush']);
});
