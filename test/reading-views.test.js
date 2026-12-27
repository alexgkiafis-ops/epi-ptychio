/* 27/12/2026. «a view you may like behind the book». Forty places in the real world,
   including the two parapets where he used to turn round to make room for his feet. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { before } from '../src/courses/k25/plain/play.js';
import { level, readingSpot, towards } from '../src/book/lap.js';
import { glide } from '../src/people/steer.js';

test('forty open views survive taking out the book on four screens', async () => {
  let count = 0;
  for (const land of ['town', 'plain', 'wheel', 'coast']) {
    const name = 'k25/' + land;
    const g = await enter(await import('../src/courses/' + name + '/index.js'), { name, mem: land === 'plain' ? before('exit') : { old: true, master: 1 }, shared: { plate: 2 } });
    try {
      const { world, spots } = g.place, m = g.game.motor, b = m.body;
      function view({ x, y, z, yaw }, seated = false, room = world) {
        const label = [land, x, y, z, yaw].join(' ');
        Object.assign(b, { x, y, z, ground: y, grounded: true });
        Object.assign(m, { yaw, act: 'idle', doing: null, frozen: false });
        if (!seated) {
          const p = readingSpot(room, m);
          if (p) {
            assert.ok(p.keep && Math.hypot(x - p.x, z - p.z) <= 1.51, label);
            b.y = glide(room, x, z, p.x, p.z, b.r, y, b.h); b.x = p.x; b.z = p.z;
          }
          assert.ok(level(room, m), label);
        }
        for (const [w, h] of [[1280, 720], [1920, 1080], [390, 844], [844, 390]]) {
          globalThis.innerWidth = w; globalThis.innerHeight = h;
          assert.equal(towards(room, m, seated, { aspect: w / h, fov: w < h ? 70 : 55 }), 0, label);
        }
        count++;
      }
      const bench = id => { for (const p of spots.find(s => s.id === id).places) if (!p.taken) view(p, true); };
      /* 27/12/2026. A pillar at the edge of the strip, two rails and the lip
         of the square. A ray straight ahead missed all three. */
      function blocked(x, y, z, yaw, drop = false) {
        for (const [w, h] of [[1280, 720], [1920, 1080], [390, 844], [844, 390]]) {
          globalThis.innerWidth = w; globalThis.innerHeight = h;
          const camera = { aspect: w / h, fov: w < h ? 90 : 55 };
          Object.assign(b, { x, y, z, ground: y, grounded: true });
          Object.assign(m, { yaw, act: 'idle', doing: null, frozen: false });
          const p = readingSpot(world, m, camera);
          if (p) { b.x = p.x; b.z = p.z; }
          const by = towards(world, m, false, camera);
          assert.ok(p || by, [w, x, z].join(' '));
          if (drop) assert.ok(p && Math.hypot(p.x - x, p.z - z) <= 1.51);
          assert.ok(level(world, { ...m, yaw: yaw + by }));
        }
      }
      if (land === 'town') {
        blocked(3.06, 14, -2.38, .052, true);
        blocked(4.6225, 14, -1.203, 0);
        Object.assign(b, { x: 4.6225, y: 14, z: -2.45 }); m.yaw = 0;
        globalThis.innerWidth = 1920; globalThis.innerHeight = 1080;
        assert.notEqual(towards(world, m, false), 0, 'the brick pillar between two rays above the spread');
        blocked(11.5, 14, 5.2, Math.PI);
        for (const p of spots.find(s => s.id === 'bench-0').places) assert.ok(p.z >= 3.51);
        for (const x of [6, 9, 10, 11, 12, 16]) view({ x, y: 14, z: x === 16 ? 4.7 : 5.26, yaw: 0 });
        for (const x of [-1.4, -.7, 0, .7, 1.4]) view({ x, y: 37, z: -17.5, yaw: 0 });
        for (const i of [0, 1, 4, 7, 10]) bench('roof-' + i);
      } else if (land === 'plain') {
        blocked(38.24, 1, 50, -1.57);
        bench('shore-0-0'); bench('shore-1-0');
        const { train } = g.place.probe.room;
        /* Looking out of the side towards the station. Straight ahead is the end
           of the wagon, where the old test for the horizon missed the low boards. */
        const seat = train.seat(0), room = train.reading();
        view({ ...seat, yaw: seat.yaw - .8 }, true, room);
        m.yaw = seat.yaw; globalThis.innerWidth = 1280; globalThis.innerHeight = 720;
        assert.equal(towards(room, m, true), -.8);
      } else if (land === 'wheel') bench('bench');
      else {
        for (const z of [-8, -6, -2, 0, 2, 6]) view({ x: 80.5, y: 17, z, yaw: -Math.PI / 2 });
        for (const yaw of [0, Math.PI / 2, Math.PI, -Math.PI / 2]) view({ x: -70.5 + 2.64 * Math.sin(yaw), y: 19.6, z: 2.64 * Math.cos(yaw), yaw });
      }
    } finally { g.leave(); }
  }
  assert.equal(count, 40);
});
