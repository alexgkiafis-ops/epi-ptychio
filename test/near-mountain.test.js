/* The land of the Mountain without a picture (src/courses/k25/mountain/room.js): one can walk the whole way from the train to the cable car and back, the ravine stops whoever has no bridge,
   and nobody falls off an edge, however hard he pushes and jumps. Everybody and everything stands on ground that is there. */
import test from 'node:test';
import assert from 'node:assert/strict';
const canvas = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : () => g, set: () => true }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: canvas };
const { drive, motor } = await import('../src/player/motor.js'), { floorAt } = await import('../src/engine/physics.js');
const { RAVINE, createRoom } = await import('../src/courses/k25/mountain/room.js');

const DT = 1 / 60, S_EDGE = 29.6, WORD = 'aaadddbbbbbcc';
const actor = o => { const a = new Proxy({ ...o, yaw: 0, model: { root: { visible: true, position: {}, rotation: {} }, line: {}, joints: {} } }, { get: (t, k) => k in t ? t[k] : () => a, set: (t, k, v) => { t[k] = v; return true; } }); return a; };
const game = { shared: {}, hero: { x: 60, y: .5, z: -4 }, actor, writing: o => ({ ...o, show() {}, draw() {}, set() {}, place() {} }) }, room = createRoom(game), { world, points } = room;
room.update(DT, DT, game.hero);

const stand = (x, z, y) => { const m = motor(x, z); Object.assign(m.body, { x, z, y }); for (let i = 0; i < 20; i++) drive(m, world, { x: 0, z: 0 }, DT); return m; };
/** Walks from one point to the next as straight as a key held down. → where he ends, and after how many seconds. */
function walk([x, z, y], ...way) {
  const m = stand(x, z, y), b = m.body; let s = 0;
  for (const [tx, tz] of way) for (let still = 0; Math.hypot(tx - b.x, tz - b.z) > .25; s += DT) { const l = Math.hypot(tx - b.x, tz - b.z), px = b.x, pz = b.z; drive(m, world, { x: (tx - b.x) / l, z: (tz - b.z) / l }, DT); still = Math.hypot(b.x - px, b.z - pz) < .002 ? still + 1 : 0; if (still > 60 || s > 200) return { ok: false, s, at: [b.x, b.y, b.z].map(v => +v.toFixed(1)), to: [tx, tz] }; }
  return { ok: true, s, at: [b.x, b.y, b.z].map(v => +v.toFixed(1)) };
}
const UP = [[8.9, 6], [9.1, 11], [-7.2, 11], [-21.7, 11], [-31.5, 11], [-42.4, 11], [-53.3, 11]];

test('from the train one walks down to the road and along it to the ravine, and there it ends', () => {
  room.cart?.put?.('over');
  const r = walk([points.arrive.x, points.arrive.z, points.arrive.y], [61, -4], [58.4, -4], [56.5, 0], [RAVINE.x1 + 1.2, 0]); assert.ok(r.ok, JSON.stringify(r));
  if (room.bridge) return;
  for (const [x, dx] of [[RAVINE.x1 + 1.2, -4], [RAVINE.x0 - 1.2, 4]]) { const r = walk([x, 0, 0], [x + dx, 0]); assert.ok(!r.ok && r.at[1] === 0 && (dx < 0 ? r.at[0] >= RAVINE.x1 - .5 : r.at[0] <= RAVINE.x0 + .5), JSON.stringify(r)); }
  assert.equal(world.solids.filter(s => s.barrier === 'ravine').length, 2);
});
test('with the bridge the way goes on over it to the other bank', { skip: !room.bridge?.put }, () => {
  room.bridge.put(WORD, { now: true }); room.bridge.open?.(true); for (let i = 0; i < 4; i++) room.update(DT, DT * i, game.hero);
  const r = walk([RAVINE.x1 + 1.2, 0, 0], [RAVINE.x0 - 1.2, 0]); assert.ok(r.ok && r.at[1] === 0, JSON.stringify(r));
});
test('round the yard of the station there is no way: north and south of it stand the blocks that wait for the train', () => {
  for (const z of [-22, -19, -14, -9.5, 21, 24.6, 27.4]) { const r = walk([60, z, 0], [39, z]); assert.ok(!r.ok && r.at[0] > 46.5, JSON.stringify(r)); }
  const b = stand(52, 27, 0).body; assert.ok(b.y === 0); for (const z of [S_EDGE, S_EDGE - 2.5]) { const r = walk([60, 27, 0], [60, z + 1.4], [39, z + 1.4]); assert.ok(!r.ok && r.at[2] < 28.8, JSON.stringify(r)); }
});
test('from the far bank two stairs go up to the cable car, over two landings, and down again', () => {
  const up = walk([8.8, 1, 0], ...UP); assert.ok(up.ok && up.at[1] >= 23.8, JSON.stringify(up)); assert.ok(up.s < 60, 'he does not walk for ever: ' + up.s);
  const down = walk([-53.3, 11, up.at[1]], ...UP.slice(0, -1).reverse(), [8.8, 1]); assert.ok(down.ok && down.at[1] === 0, JSON.stringify(down));
  for (const k of ['landing', 'landing2']) { const p = points[k], r = walk([p.x - .4, 11, p.y], [p.x, p.z]); assert.ok(r.ok && r.at[1] === p.y, k + ' ' + JSON.stringify(r)); }
});
test('nobody falls, wherever he pushes and jumps along the edges', () => {
  const falls = [];
  for (const [x, z, y] of [[30.6, 6, 0], [30.8, 14, 0], [30.8, -14, 0], [8.6, 8, 0], [8.4, 14, 0], [8.4, 24, 0], [8.4, -14, 0], [0, 27, 0], [50, 27, 0], [97, 10, 0], [-6.2, 20, 9], [-6.2, -20, 9], [-20, 27, 9], [-32, 17, 14], [-36, 28, 14], [-43, 17, 19], [-46, 28, 19], [-53.4, 22, 23.85], [-53.4, -20, 23.85], [-46.4, 2.6, 9], [-108, 4, 46], [-120, 0, 46]])
    for (let k = 0; k < 12; k++) { const m = stand(x, z, y), a = k * Math.PI / 6; let low = y; for (let i = 0; i < 130; i++) { drive(m, world, { x: Math.cos(a), z: Math.sin(a), jump: i % 40 === 0 }, DT); low = Math.min(low, m.body.y); } if (low < y - 2.5) falls.push(`${x} ${z} ${y} towards ${k * 30}: ${low.toFixed(1)} at ${m.body.x.toFixed(1)} ${m.body.z.toFixed(1)}`); }
  assert.deepEqual(falls, []);
});
test('whoever stands somewhere stands on the ground', () => {
  const off = []; const look = (name, p) => { if (!p || typeof p !== 'object') return; if (!('x' in p)) { for (const [k, q] of Object.entries(p)) look(`${name}.${k}`, q); return; } if (p.yaw === undefined || Math.abs(p.x) > 130) return; const y = floorAt(world, p.x, p.z, .2, p.y + .05); if (!(Math.abs(y - p.y) < .3)) off.push(`${name} ${p.x.toFixed(1)} ${p.z.toFixed(1)} ${p.y}: ${y}`); };
  for (const k of ['arrive', 'lift', 'stairsFoot', 'stairsTop', 'bigLift', 'stairs2Foot', 'stairs2Top', 'landing', 'landing2', 'upper', 'west']) look(k, points[k]); look('granny', { stairs: points.granny.stairs, terrace: points.granny.terrace });
  assert.deepEqual(off, []); assert.equal(room.lanterns.length, 9);
});
