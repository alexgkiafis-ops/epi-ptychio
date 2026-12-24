/* The west of the far country (far/west.js): it stands on the ground that is drawn, costs what docs/country.md allows, and is still until the tower answers. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const { DRAWN, createCountry, heightAt, inBay } = await import('../src/courses/k25/land/country.js');
const { kit } = await import('../src/courses/k25/land/far/kit.js');
const west = await import('../src/courses/k25/land/far/west.js');

const country = says => createCountry('k25/coast', { scene: new THREE.Scene(), lit: () => says }), first = country({});
/** What build() makes, as lists. */
function built(self) {
  const tris = [], wires = [], lamps = [], p = { part: () => p, tri: (a, b, c) => (tris.push([a, b, c]), p), quad: (a, b, c, d) => p.tri(a, b, c).tri(a, c, d), add(l) { for (const { s } of l) for (let i = 0; i < s.pos.length; i += 9) p.tri(...[0, 3, 6].map(k => Array.from(s.pos.slice(i + k, i + k + 3)))); return p; }, wire: l => (wires.push(l), p), lamp: (x, y, z, o) => (lamps.push([x, y, z, o]), p), smoke: () => p };
  west.build(kit, p, { self }); return { tris, wires, lamps };
}

test('the west costs what the plan allows, and is the same every time', () => {
  const far = built('coast'), near = built('tower');
  assert.ok(far.tris.length <= 1050, `${far.tris.length} from the coast`); assert.ok(near.tris.length <= 2600, `${near.tris.length} from the tower`);
  assert.deepEqual(built('coast').tris, far.tris);
  for (const t of near.tris) assert.ok(t.flat().every(Number.isFinite));
});

test('nothing of it hangs in the air or stands in the water', () => {
  assert.ok(DRAWN.massif.length > 10, 'the mountains as they are drawn');
  const { tris, lamps } = built('tower'), foot = new Map();
  for (const t of tris) for (const [x, y, z] of t) { const k = `${Math.round(x / 26)},${Math.round(z / 26)}`, o = foot.get(k); if (!o || y - heightAt(x, z) < o[0]) foot.set(k, [y - heightAt(x, z), x, z]); }
  for (const [up, x, z] of foot.values()) { assert.ok(up < 9, `${up.toFixed(1)} m over the ground at ${x.toFixed(0)}, ${z.toFixed(0)}`); assert.ok(!inBay(x, z), `in the water at ${x.toFixed(0)}, ${z.toFixed(0)}`); }
  for (const [x, , z] of lamps) assert.ok(!inBay(x, z));
});

test('the wires of both lines end high up at the tower', () => {
  const [tx, ty, tz] = west.TOWER.top, ends = built('coast').wires.filter(l => Math.hypot(l.at(-1)[0] - tx, l.at(-1)[2] - tz) < 1 && Math.abs(l.at(-1)[1] - ty) < 12);
  assert.equal(ends.length, 9);
  for (const [x, z] of [...west.TOWER.south, ...west.TOWER.north]) assert.ok(heightAt(x, z) > 0, `a pylon in the water at ${x}, ${z}`);
});

test('no light runs along the wires before the tower answers', () => {
  const sparks = c => c.group.children.filter(o => /west answer/.test(o.name)), seen = (c, t) => { c.tick(t); return sparks(c).filter(o => o.userData.chunk.on).length; }, lit = country({ tower: true });
  assert.equal(sparks(lit).length, 3);
  for (let t = 0; t < 12; t += .5) assert.equal(seen(first, t), 0);
  let most = 0; for (let t = 0; t < 12; t += .25) most = Math.max(most, seen(lit, t)); assert.ok(most > 0);
});
