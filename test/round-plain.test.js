/* The Κάμπος as it is drawn, without a browser: beside every house one sees him, whichever way he turns, and not a roof from above. What hangs over his head (the roof of the platform, the crown of a tree) has to
   be in world.solids for the lens, with `veil: true`. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { around, hides, triangles } from './kit/lens.js';
const canvas = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : () => g, set: () => true }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: canvas };
const { createRoom } = await import('../src/courses/k25/plain/room.js'), { EYE, PITCH, follow, track } = await import('../src/engine/camera.js'), { footing, free } = await import('../src/people/steer.js');

const actor = o => ({ ...o, place() {}, aboard() {}, seat() {}, pose() {}, look() {}, remove() {}, walk: () => Promise.resolve(true) });
const room = await createRoom({ shared: {}, hero: { x: 40, z: 60 }, writing: o => ({ ...o, show() {}, draw() {}, set() {} }), actor }), { world, scene } = room;

test('beside every house of the plain one sees him, whichever way he turns, and no roof from above', () => {
  const steps = (a, b, by = 1.5) => Array.from({ length: Math.floor((b - a) / by) + 1 }, (_, i) => a + i * by), ring = (x, z, r, n = 8) => Array.from({ length: n }, (_, i) => [x + Math.sin(i / n * Math.PI * 2) * r, z + Math.cos(i / n * Math.PI * 2) * r]);
  const spots = { 'the platform': steps(27, 53).flatMap(x => [[x, 8.8], [x, 7.2]]), 'before the station': steps(33.4, 47).flatMap(x => [[x, 15.8], [x, 17.4]]), 'its ends': [12, 13.6].flatMap(z => [[48.2, z], [31.9, z]]), 'its way': [9.6, 11, 12.4, 14].map(z => [40, z]), 'the telegraph': steps(20.4, 43).map(x => [x, -30]),
    'the engines': [...steps(-21, -5, 2).map(z => [50.6, z]), ...steps(52, 61, 2).map(x => [x, -3.4])], 'the hut': [[-44, 10.2], [-46.6, 12.4], [-41.4, 12.4], [-44.6, 15.8]], 'the silo': ring(-80, -34, 6.6), 'the mills': [[0, -36], [-12, -22], [-24, 24]].flatMap(([x, z]) => ring(x, z, 3.7)), 'the shelter': [[-86.3, 8.9], [-84, 8.6], [-86.3, 10.8]], 'the tank': ring(64.4, -1, 3), 'the trees': [[54, 17.6], [-38.4, 18], [-27.6, 26.8]].flatMap(([x, z]) => ring(x, z, 1.4, 4)) };
  const T = triangles(scene), lost = {}; let n = 0;
  for (const [name, list] of Object.entries(spots)) for (const [x, z] of list) {
    const y = footing(world, x, z, .34, 1); if (!free(world, x, z, .34, y)) continue; const near = around(T, x, z);
    for (let k = 0; k < 8; k++) for (const pitch of [PITCH.start, .5]) {
      const c = follow(k / 4 * Math.PI), who = { x, y, z, yaw: c.yaw, moving: false }, eye = () => [c.x, c.y, c.z]; c.pitch = pitch; for (let i = 0; i < 15; i++) track(c, world, who, .1, !i); n++;
      const sx = Math.cos(c.yaw) * .17, sz = -Math.sin(c.yaw) * .17;   /* a post that is thinner than he is hides nobody */
      if (Math.hypot(c.x - x, c.y - y - EYE, c.z - z) < .8 || c.tilt > 1.2 || [1.25, 1.6].every(up => [-1, 1].every(s => hides(near, eye(), [x + sx * s, y + up, z + sz * s])))) (lost[name] ??= []).push(`${x.toFixed(1)}, ${z.toFixed(1)} yaw ${k * 45} pitch ${pitch}, lens ${eye().map(v => v.toFixed(1))}`);
    }
  }
  const all = Object.entries(lost); assert.ok(n > 1500, `${n} views`); assert.equal(all.length, 0, `${all.reduce((s, [, l]) => s + l.length, 0)} of ${n}: ${all.map(([k, l]) => `${k} (${l.length}): ${l.slice(0, 5).join('; ')}`).join(' | ')}`);
});

test('a running jump from the sand, the ends of the decks or either bridge stays on this side of the water barriers', async () => {
  const { motor, drive } = await import('../src/player/motor.js'), { rooms, wade, dry } = (await import('../tools/play/escape.mjs')).IN['k25/plain'];
  for (const [x, z] of [[-98.5, 61], [2, 61], [-50, 61], [-18, 72], [-62, 73], [70, 36], [50, -61]]) {
    for (let i = 0; i < 8; i++) {
      const m = motor(x, z), b = m.body, on = ([a, c, d, e]) => b.x >= a && b.x <= c && b.z >= d && b.z <= e;
      b.y = footing(world, x, z, b.r, 1);
      const yaw = i * Math.PI / 4;
      for (let j = 0; j < 80; j++) {
        drive(m, world, { x: Math.sin(yaw), z: Math.cos(yaw), dash: true, jump: j === 5 }, 1 / 60);
        assert.ok(rooms.some(on) && (b.y >= dry || on(wade)), [x, z, i, b.x, b.y, b.z].join(' '));
      }
    }
  }
});
