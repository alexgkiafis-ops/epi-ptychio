/* The north of the far country (src/courses/k25/land/far/north.js): what it costs, that nothing floats or stands in the way, and what moves when. No browser needed. */
import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const THREE = await import('three');
const { createCountry, heightAt, inBay } = await import('../src/courses/k25/land/country.js');
const { CLOCK, STRAW, minutes } = await import('../src/courses/k25/land/far/north.js');

const lit = {}, far = createCountry('k25/coast', { scene: new THREE.Scene(), lit: () => lit });
const all = far.group.children.filter(o => o.isMesh && o.name.startsWith('far north ') && !/hills/.test(o.name)), find = n => far.group.children.find(o => o.name === `far north ${n}`), still = all.filter(o => !/straw|hand/.test(o.name));
const corners = function* (o) { const { attributes: { position: a }, index } = o.geometry; for (let k = 0; k < (index ?? a).count; k++) { const i = index ? index.getX(k) : k; yield [a.getX(i), a.getY(i), a.getZ(i)]; } };

test('it keeps to its share: triangles, parts, and what goes to the card', () => {
  const size = o => (o.geometry.index?.count ?? o.geometry.attributes.position.count) / 3;
  assert.ok(all.reduce((n, o) => n + size(o), 0) <= 4500, `${all.reduce((n, o) => n + size(o), 0)} triangles`);
  assert.ok(still.length <= 5, still.map(o => o.name).join());
  for (const o of still) { const kb = Object.values(o.geometry.attributes).reduce((n, a) => n + a.array.byteLength, o.geometry.index?.array.byteLength ?? 0) / 1024; assert.ok(kb < 76, `${o.name}: ${kb.toFixed()} KB`); }
});

test('nothing stands in the water, on the rails, in the plain where one walks, or deep in the ground', () => {
  for (const o of still) for (const [x, y, z] of corners(o)) {
    const g = heightAt(x, z), where = `${o.name} at ${x.toFixed(0)}, ${y.toFixed(1)}, ${z.toFixed(0)}`;
    assert.ok(!inBay(x, z), `${where}: in the water`); assert.ok(y > g - 9, `${where}: ${(g - y).toFixed(1)} m deep`);
    assert.ok(!(x > -448 && x < 40 && Math.abs(z + 110) < 2.4), `${where}: on the rails`);
  }
});

test('every thing reaches down to the ground: each piece that hangs together has a foot', () => {
  for (const o of still) {
    /* corners at the same spot belong together, and so do pieces whose boxes touch */
    const key = p => p.map(v => v.toFixed(2)).join(), up = new Map(), root = k => { while (up.get(k) !== k) k = up.get(k); return k; }, list = [...corners(o)].map(p => ({ p, k: key(p) }));
    for (const { k } of list) up.set(k, k);
    for (let i = 0; i < list.length; i += 3) for (const j of [1, 2]) up.set(root(list[i].k), root(list[i + j].k));
    const boxes = new Map(); for (const { p, k } of list) { const r = root(k), b = boxes.get(r) ?? boxes.set(r, { lo: [...p], hi: [...p], foot: 1e9 }).get(r); p.forEach((v, n) => { b.lo[n] = Math.min(b.lo[n], v); b.hi[n] = Math.max(b.hi[n], v); }); b.foot = Math.min(b.foot, p[1] - heightAt(p[0], p[2])); }
    const all = [...boxes.values()], firm = all.filter(b => b.foot < 1.6), loose = new Set(all.filter(b => b.foot >= 1.6)), touch = (a, b) => [0, 1, 2].every(i => a.lo[i] <= b.hi[i] + .45 && b.lo[i] <= a.hi[i] + .45);
    for (let q = firm; q.length;) { const next = [...loose].filter(b => q.some(a => touch(a, b))); next.forEach(b => loose.delete(b)); q = next; }
    assert.equal(loose.size, 0, `${o.name}: something floats at ${[...loose].slice(0, 3).map(b => b.lo.map(v => v.toFixed(1))).join(' and ')}`);
  }
});

test('the clock stands against the sky from where one wakes, and shows 7:12 until the tower answers', () => {
  const eye = [80.5, 18.9, 1.5], top = heightAt(CLOCK.x, CLOCK.z) + CLOCK.up, d = Math.hypot(CLOCK.x - eye[0], CLOCK.z - eye[2]), slope = (top - CLOCK.r - eye[1]) / d;
  for (let k = d + 20; k < 640; k += 10) { const h = heightAt(eye[0] + (CLOCK.x - eye[0]) / d * k, eye[2] + (CLOCK.z - eye[2]) / d * k); assert.ok((h - eye[1]) / k < slope, `a hill behind it, ${k} m away`); }
  assert.ok(CLOCK.r * 2 / d * 346 > 13, 'large enough to be read');
  const hand = find('minute hand'), at = () => Math.round(((-hand.rotation.z / Math.PI * 30) % 60 + 60) % 60);
  far.tick(1); far.tick(400); assert.equal(at(), 12);
  lit.tower = true; far.tick(400.5); assert.equal(at(), 13); for (let t = 401; t < 465; t++) far.tick(t); assert.equal(at(), 14); lit.tower = false; far.tick(466); assert.equal(at(), 12);
  assert.equal(minutes(47 * 60), 0);
});

test('the straw lies on the belt until the mills turn, and never leaves it', () => {
  const straw = find('straw'), run = STRAW.to.map((v, i) => v - STRAW.from[i]);
  far.tick(500); far.tick(507.3); assert.equal(straw.position.length(), 0);
  lit.mills = true; const seen = new Set();
  for (let t = 508; t < 520; t += .1) { far.tick(t); const k = straw.position.x / run[0]; assert.ok(k >= 0 && k < 1 / 3 + 1e-9, `${k}`); seen.add(k.toFixed(3)); }
  assert.ok(seen.size > 10, 'it moves');
});

test('both sides of the clock ladder carry the rungs even from the hill at 360 lines', async () => {
  const { pixels } = await import('../tools/floats.mjs'), { x, z, front } = CLOCK;
  const bottom = heightAt(x, z) + 9, distance = Math.hypot(x - 80.5, front - 1.5), bars = new Set();
  for (const o of far.group.children) if (o.isMesh && o.geometry.attributes.position) {
    const points = [...corners(o)];
    for (let i = 0; i < points.length; i += 3) {
      const t = points.slice(i, i + 3);
      if (!t.every(([a, , b]) => Math.abs(a - x - 4.4) < 2 && b > front && b < front + 1)) continue;
      const xs = t.map(p => p[0]), ys = t.map(p => p[1]);
      if (Math.min(...ys) > bottom + .1 || Math.max(...ys) < bottom + 16) continue;
      if (pixels(Math.max(...xs) - Math.min(...xs), distance, 360) >= 1) bars.add(Math.min(...xs) < x + 4.4 ? 'left' : 'right');
    }
  }
  assert.equal(bars.size, 2);
});
