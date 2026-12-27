/* Whoever lives in the far country is a few plain faces without paint and without a black line. That is right from afar and nowhere else, so nobody of them comes near a place where the player can
   stand: not within 38 m on the open water, where nothing hides him, and not within 15 m in the fields. Here everybody walks and rows for as long as his way takes, and is looked at every three seconds. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { land } from './kit/land.js';
import { inBay } from '../src/courses/k25/land/country.js';
import { glide } from '../src/people/steer.js';
const { before } = await import('../src/courses/k25/plain/play.js');
const P = ['k25/plain', 'k25/town', 'k25/wheel', 'k25/coast'], CELL = 2, WIDE = 500, FIELD = 15, BAY = 38;

test('nobody without paint comes near a place where one can stand', async () => {
  const l = await land({ at: P[0], mem: { [P[0]]: before('leave') }, places: P });
  for (const name of P) {
    const { place } = l.rooms[name], o = place.scene.userData.offset, w = place.world, s = typeof place.spawn === 'function' ? place.spawn('k25/coast') : place.spawn, key = (x, z, y) => `${Math.round(x)},${Math.round(z)},${Math.round(y / 2)}`;
    /* everywhere he gets to on foot, a metre at a time, in the metres of the country */
    const seen = new Set(), todo = [[s.x, s.z, s.y ?? 1]], stood = new Set(); seen.add(key(...todo[0]));
    while (todo.length && seen.size < 60000) { const [x, z, y] = todo.pop(); stood.add(Math.floor((x + o.x) / CELL) * 4096 + Math.floor((z + o.z) / CELL)); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const e = glide(w, x, z, x + dx, z + dz, .3, y, 1.2); if (e !== e) continue; const k = key(x + dx, z + dz, e); if (!seen.has(k)) { seen.add(k); todo.push([x + dx, z + dz, e]); } } }
    assert.ok(stood.size > 400, `${name}: he hardly gets anywhere in it (${stood.size})`);
    const N = 2 * WIDE / CELL, ring = metres => { const n = Math.ceil(metres / CELL), at = []; for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) if (Math.hypot(i, j) * CELL <= metres) at.push([i, j]); const g = new Uint8Array(N * N); for (const k of stood) { const j = (k % 4096 + 4096) % 4096, v = j > 2048 ? j - 4096 : j, u = (k - v) / 4096; for (const [a, b] of at) { const x = u + a + N / 2, z = v + b + N / 2; if (x >= 0 && z >= 0 && x < N && z < N) g[x * N + z] = 1; } } return (x, z) => g[(Math.floor(x / CELL) + N / 2) * N + Math.floor(z / CELL) + N / 2]; };
    const field = ring(FIELD), bay = ring(BAY), folk = []; place.scene.getObjectByName('country').traverse(m => { if (/^far people/.test(m.name)) folk.push(m); });
    assert.ok(name === 'k25/wheel' ? !folk.length : folk.length > 1, `${name}: ${folk.length} crowds`);   /* from the high channel nobody is drawn at all */
    const near = new Map();
    for (let t = 0; t <= 135; t += 3) { place.scene.userData.country.tick(t); for (const m of folk) { const a = m.geometry.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = a[i], z = a[i + 2]; if (Math.abs(x) >= WIDE - 1 || Math.abs(z) >= WIDE - 1) continue; const wet = inBay(x, z); if (wet ? bay(x, z) : field(x, z)) near.set(`${Math.round(x / 6) * 6}, ${Math.round(z / 6) * 6}${wet ? ' on the water' : ''}`, t); } } }
    assert.deepEqual([...near].map(([k, t]) => `${name}: somebody without paint at ${k}, second ${t}`).slice(0, 6), []);
  }
  l.leave();
});
