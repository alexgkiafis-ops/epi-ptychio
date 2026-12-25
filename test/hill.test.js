/* The hill over the village (src/courses/k25/coast/hill.js): one can walk all over it, it meets the balcony without a gap, and it is the hill that the
   rest of the country sees. */
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9, data: [], addColorStop() {} }), set: () => true }) }) };
const { BENCH, CHAPEL, LYING, PATH, PINE, SCOPE, STONE, WAKE, ground, slopeWalk } = await import('../src/courses/k25/coast/hill.js');
import { HILL } from '../src/courses/k25/coast/lines.js';
import { LANDMARKS, VILLAGE, heightAt } from '../src/courses/k25/land/country.js';
import { body, cast, move } from '../src/engine/physics.js';
import { route } from '../src/people/steer.js';
import { box } from '../src/engine/physics.js';

const words = t => t.trim().split(/\s+/).length, world = () => ({ solids: [box(58, 68, -6, 6, -3, 5)], floor: -1, ground });

test('the top is a place to stand on, high over the village, and the slope ends exactly at the balcony', () => {
  for (const p of [WAKE, PINE, CHAPEL, BENCH]) assert.ok(Math.abs(ground(p.x, p.z) - 17) < .25, `${p.x}, ${p.z}: ${ground(p.x, p.z)}`);
  for (let z = -6; z <= 6; z += .5) assert.ok(Math.abs(ground(68, z) - 5) < .06, `at the balcony, z ${z}: ${ground(68, z)}`);
  assert.equal(ground(60, 0), undefined, 'the village stands on its own ground');
  for (const [x, z] of [[104, -40], [104, 0], [104, 40], [90, 50]]) assert.ok(Math.abs(ground(x, z) - heightAt(x, z)) < .5, 'and in the east it goes on into the far hills');
  assert.ok(Math.abs(ground(LANDMARKS.chapel.x, LANDMARKS.chapel.z) - LANDMARKS.chapel.y) < .5);
});

test('whoever goes straight over the edges to the west, or along the ramps, down or up again, is on the ground all the way', () => {
  const walk = (from, to) => {
    const w = world(), b = body(from.x, from.y, from.z);
    for (let i = 0; i < 60 * 40; i++) { const dx = to.x - b.x, dz = to.z - b.z, d = Math.hypot(dx, dz); if (d < .3) return b; b.vx = dx / d * 5; b.vz = dz / d * 5; move(w, b, 1 / 60, 20); const g = ground(b.x, b.z); if (g !== undefined) assert.ok(Math.abs(b.y - g) < .22 || b.y > g, `${b.x.toFixed(1)}, ${b.z.toFixed(1)}: at ${b.y.toFixed(2)}, and the ground is ${g.toFixed(2)}`); assert.ok(b.y > 3, 'fell'); }
    assert.fail(`stuck at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
  };
  /* over the edges he falls from ramp to ramp, and never through one */
  for (const z of [-9, -4, 0, 5, 9]) { const e = walk({ x: 84, y: 17.2, z }, { x: 68.7, z: Math.max(-5, Math.min(5, z)) }); assert.ok(e.y > ground(e.x, e.z) - .05, `z ${z}: ends at ${e.y}`); }
  let at = { x: 80.5, y: 17.2, z: .3 }; const way = slopeWalk.filter(p => p.x > 68.4); for (const p of way) at = walk(at, p); assert.ok(at.y < 6, `down at ${at.y}`);
  for (const p of [...way].reverse()) at = walk(at, p); assert.ok(at.y > 16.8, `and up again at ${at.y}`);
});

test('grandma finds her way down it, and the path is never as steep as a stair', () => {
  let at = { x: slopeWalk[0].x, y: ground(slopeWalk[0].x, slopeWalk[0].z), z: slopeWalk[0].z };
  for (const p of slopeWalk.slice(1, 5)) { const r = route(world(), at, p, .3); assert.ok(r.whole, `${at.x} to ${p.x}`); at = r.points.at(-1); }
  for (let i = 0; i + 1 < PATH.length; i++) { const [a, b] = [PATH[i], PATH[i + 1]]; assert.ok(Math.abs(a[1] - b[1]) / Math.hypot(a[0] - b[0], a[2] - b[2]) < .72); }
});

test('the camera never sees through the ground, and nothing of the hill stands before the first view', () => {
  const t = cast(world(), 76, ground(76, 0) + 1.4, 0, 1, .1, 0, 5.2, .2);
  assert.ok(t < 5, 'uphill the slope is in its way');
  const { from: a, at } = LYING, d = Math.hypot(at.x - a.x, at.y - a.y, at.z - a.z);
  assert.equal(cast(world(), a.x, a.y, a.z, (at.x - a.x) / d, (at.y - a.y) / d, (at.z - a.z) / d, 40, .05), 40);
  assert.ok(Math.hypot(STONE.x - 68, STONE.z) < 5);
});

test('on the ramps, at every bend, round the pine and at the chapel one sees him from the waist up, wherever he looks, and his lens is in no wall', async () => {
  const THREE = await import('three'), { createHill, narrow } = await import('../src/courses/k25/coast/hill.js'), { createProps } = await import('../src/courses/k25/coast/props.js'), { createGreen } = await import('../src/courses/k25/coast/green.js'), { follow, track } = await import('../src/engine/camera.js');
  const at = new Proxy({}, { get: () => [0, 0, 1, 1] }), none = () => {}, mat = new Proxy({}, { get: (o, k) => o[k] ??= new THREE.MeshBasicMaterial() }), solids = [box(58, 68, -6, 6, -3, 5)];
  createHill({ b: { add: none }, thinly: none, put: none, thing: () => ({}), solids, mat, at, T: createProps(at), game: { writing: none }, town: { green: createGreen(at), place: none, M: mat } });
  const hill = { solids, floor: -1, ground, narrow }, drawn = { solids: solids.filter(s => !s.veil && s.cam !== false).map(s => ({ ...s, cam: undefined })) }, half = Math.tan(55 * Math.PI / 360);
  const within = (s, x, y, z, r) => y > s.y0 - r && y < s.y1 + r && (s.edges ? s.edges.every(e => (x - e.x) * e.nx + (z - e.z) * e.nz < r) : Math.hypot(x - s.x, z - s.z) < s.r + r);
  let n = 0; const lost = [], ramps = [69.1, 69.95, 70.8, 71.9, 72.75, 73.6, 74.7, 75.55, 76.4, 78.35].flatMap(x => [-10.4, -9.6, -5, .5, 5, 10.4].map(z => [x, z]));
  for (const [x, z] of [...ramps, [82, 1.9], [80.4, 2.9], [83.6, 6.3], [84.6, 4], [88, -1.6], [84.2, -4.4], [88, -7.4], [92, -4]]) {
    const y = ground(x, z); if (solids.some(s => !s.veil && s.y0 < y + 1.6 && s.y1 > y + .25 && within(s, x, y + 1, z, .33))) continue;   /* there is a wall */
    for (let k = 0; k < 8; k++) for (const pitch of [.07, .4]) {
      const c = follow(k / 4 * Math.PI), who = { x, y, z, yaw: c.yaw, moving: false }; c.pitch = pitch; track(c, hill, who, 0, true); for (let i = 0; i < 14; i++) track(c, hill, who, .1);
      const [dx, dy, dz] = [x - c.x, y + .9 - c.y, z - c.z], d = Math.hypot(dx, dy, dz), deep = Math.hypot(dx, dz) * Math.cos(c.tilt) - dy * Math.sin(c.tilt), low = (dy * Math.cos(c.tilt) + Math.hypot(dx, dz) * Math.sin(c.tilt)) / deep; n++;
      if (Math.abs(low) > half || cast(drawn, c.x, c.y, c.z, dx / d, dy / d, dz / d, d, 0) < d || drawn.solids.some(s => within(s, c.x, c.y, c.z, .02))) lost.push(`${x}, ${z} yaw ${k * 45} pitch ${pitch}`);
    }
  }
  assert.ok(n > 700 && lost.length <= n * .002, `${lost.length} of ${n}: ${lost.slice(0, 8).join('; ')}`);
});

test('the telescope stands at the edge of the top, where one comes past: not in the first picture, not before the tower, and nothing is before what it shows', async () => {
  assert.ok(Math.abs(ground(SCOPE.x, SCOPE.z) - 17) < .05 && ground(SCOPE.x - 1.4, SCOPE.z) < 16.6, 'the ground falls right behind it');
  const [x, , z] = PATH[2], away = Math.hypot(SCOPE.x - x, SCOPE.z - z); assert.ok(away > 2 && away < 4, `${away.toFixed(1)} m from where the way down begins`);
  const turn = a => Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) * 180 / Math.PI, from = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), { from: eye, at } = LYING;
  /* the widest window there is, 32 to 9, shows 62 degrees to each side */
  for (const end of [-.45, 0, .45]) assert.ok(turn(from(eye, { x: SCOPE.x + end, z: SCOPE.z }) - from(eye, at)) > 62, 'in the first picture');
  for (const [a, b] of [[79.9, 2.6], [81.6, 5.6], [82, 2.4], [84, 3], [86, 5]]) assert.ok(turn(from({ x: a, z: b }, SCOPE) - from({ x: a, z: b }, LANDMARKS.tower)) > 25, `before the tower, from ${a}, ${b}`);
  const { HOUSES } = await import('../src/courses/k25/coast/town.js'), roofs = { solids: HOUSES.map(([x0, x1, z0, z1, top]) => box(x0, x1, z0, z1, 0, top)) }, e = { x: SCOPE.x - .5, y: SCOPE.y + 1.42, z: SCOPE.z };
  for (const [what, tx, ty, tz] of [['the foot of the lighthouse', -68, 1.5, 0], ['its lamp', -70.5, 21, 0], ['the bridge', 6, 1.5, -46], ['its far end', 6, 1.5, -54]]) { const d = Math.hypot(tx - e.x, ty - e.y, tz - e.z); assert.ok(cast(roofs, e.x, e.y, e.z, (tx - e.x) / d, (ty - e.y) / d, (tz - e.z) / d, d - 1, .1) >= d - 1.01, `a house stands before ${what}`); }
});

test('grandma on the hill: whole short sentences, and nobody says that it is a dream', () => {
  const text = l => Array.isArray(l) ? l[1] : l, all = [HILL.told, HILL.new, HILL.tower, HILL.go, HILL.come].flat().map(text);
  for (const t of all) { assert.ok(words(t) <= 14, t); assert.doesNotMatch(t, /όνειρ/i); }
  for (const hello of [HILL.told, HILL.new]) assert.ok([...hello, ...HILL.tower, HILL.go].reduce((n, t) => n + words(text(t)), 0) <= 45);
});

test('the village that the country shows from afar is the village one walks through, and the chapel stands where the hill has it', async () => {
  const { HOUSES } = await import('../src/courses/k25/coast/town.js');
  assert.deepEqual(VILLAGE.slice(0, HOUSES.length), HOUSES);
  assert.ok(Math.hypot(LANDMARKS.chapel.x - CHAPEL.x, LANDMARKS.chapel.z - CHAPEL.z) < .1);
  /* rows along streets: no house stands in the main street, in the square or on the road to the tolls */
  for (const [x0, x1, z0, z1] of HOUSES) for (const [a, b, c, d, what] of [[28, 58, -3, 3, 'the main street'], [2.5, 28.4, -10.8, 12.2, 'the square'], [-11.5, 2.5, -46, 30, 'the quay'], [9, 14, -33, -19, 'the road north']]) assert.ok(x1 <= a || x0 >= b || z1 <= c || z0 >= d, `a house stands in ${what}`);
});
