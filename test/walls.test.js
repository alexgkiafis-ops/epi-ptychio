/* The walls of the village (src/courses/k25/coast/walls.js): what is left out of them is what stands in the ground or against a neighbour, and nothing else. */
import test from 'node:test';
import assert from 'node:assert/strict';
const any = new Proxy(function () {}, { get: (_, k) => k === Symbol.toPrimitive ? () => 9 : any, apply: () => any, set: () => true }); globalThis.document ??= { createElement: () => ({ getContext: () => any }) };
const { HOUSES } = await import('../src/courses/k25/coast/town.js'), { LANE, laneY } = await import('../src/courses/k25/coast/room.js'), { createWalls } = await import('../src/courses/k25/coast/walls.js');
const PLAN = HOUSES.slice(0, -2), { RAISED, walls } = createWalls({ LANE, laneY, houses: PLAN }), OUT = { N: [0, -1], S: [0, 1], E: [1, 0], W: [-1, 0] };
const minus = (a, b) => a.map((v, k) => v - b[k]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

test('every wall that one can see is there, every triangle looks out of its house, and the picture on it lies where it lay on the whole wall', () => {
  let area = 0, whole = 0;
  for (const [i, [x0, x1, z0, z1, top]] of PLAN.entries()) {
    const out = i % 2 ? .07 : 0, H = { x0, x1, z0: z0 - out, z1: z1 + out }, base = x0 > 28 && x1 <= 58 && Math.abs(z0 + z1) < 16 ? .9 : (x0 > 58 ? 4.4 : .4), { pos, uv } = walls(H, base, top), list = Array.from({ length: pos.length / 9 }, (_, k) => [0, 3, 6].map(j => pos.slice(k * 9 + j, k * 9 + j + 3)));
    whole += 2 * (top - base) * (x1 - x0 + H.z1 - H.z0);
    list.forEach((v, k) => {
      const n = cross(minus(v[1], v[0]), minus(v[2], v[0])), size = Math.hypot(...n), mid = [0, 1, 2].map(j => (v[0][j] + v[1][j] + v[2][j]) / 3); area += size / 2;
      assert.ok(size > 1e-4, `house ${i}: a triangle without an inside, ${JSON.stringify(v)}`); assert.ok((mid[0] - (x0 + x1) / 2) * n[0] + (mid[2] - (z0 + z1) / 2) * n[2] > 0, `house ${i}: one looks inwards`);
      v.forEach((p, j) => assert.ok(Math.abs(uv[(k * 3 + j) * 2 + 1] - (p[1] - base) / 3.2) < 1e-9));
    });
    for (const [side, [dx, dz]] of Object.entries(OUT)) for (let a = .003; a < 1; a += .0497) for (let y = base + .02; y < top; y += .23) {
      const ew = !!dx, x = ew ? dx > 0 ? x1 : x0 : x0 + a * (x1 - x0), z = ew ? H.z0 + a * (H.z1 - H.z0) : dz > 0 ? H.z1 : H.z0, X = x + dx * .05, Z = z + dz * .05;
      if (PLAN.some(b => X > b[0] && X < b[1] && Z > b[2] && Z < b[3] && y < b[4])) continue;   /* a neighbour stands there */
      if (y < (X > 58 && X < 68.4 && Math.abs(Z) < 6 ? 4.98 : Math.abs(Z) < 3 && X > 28 && X < 58 ? laneY(X) : RAISED.find(r => X > r[0] && X < r[1] && Z > r[2] && Z < r[3])?.[4] ?? .95)) continue;   /* the ground */
      const u = ew ? 2 : 0, w = ew ? 0 : 2, P = [ew ? z : x, y], at = ew ? x : z;
      const there = list.some(v => v.every(p => Math.abs(p[w] - at) < 1e-6) && (s => s.every(q => q >= -1e-9) || s.every(q => q <= 1e-9))(v.map((p, k) => { const q = v[(k + 1) % 3]; return (q[u] - p[u]) * (P[1] - p[1]) - (q[1] - p[1]) * (P[0] - p[u]); })));
      assert.ok(there, `house ${i}, ${side}: a hole at ${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
    }
  }
  assert.ok(area < whole * .8, `${area.toFixed(0)} of ${whole.toFixed(0)} square metres`);
});
