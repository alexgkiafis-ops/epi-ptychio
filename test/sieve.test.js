/* What engine/sieve.js leaves out, asked again for each triangle by itself and slowly: is it really beside the picture, does it really turn its back, does a house really stand before it?
   And does it leave out enough to be worth the trouble? */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { batch } from '../src/engine/batch.js';
import { pixel } from '../src/engine/ink.js';
import { createPace, detail } from '../src/engine/pace.js';
import { block } from '../src/engine/shapes.js';
import { createEye, herd, sieve, whole } from '../src/engine/sieve.js';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const { OFFSET, createCountry } = await import('../src/courses/k25/land/country.js'), { HIDES, ground } = await import('../src/courses/k25/coast/hill.js');

let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function camera([x, y, z], yaw, pitch, { fov = 52, aspect = 16 / 9 } = {}) {
  const c = new THREE.PerspectiveCamera(fov, aspect, .1, 9000), a = yaw * Math.PI / 180, b = pitch * Math.PI / 180;
  c.position.set(x, y, z); c.lookAt(x + Math.sin(a) * Math.cos(b), y - Math.sin(b), z + Math.cos(a) * Math.cos(b)); c.updateMatrixWorld(true); return c;
}
/** What is left of a triangle, or of a line, inside the picture. */
function inside(points, planes) {
  let l = points;
  for (const p of planes) { const out = []; for (let i = 0; i < l.length; i++) { const a = l[i], b = l[(i + 1) % l.length], da = p.distanceToPoint(a), db = p.distanceToPoint(b); if (da >= 0) out.push(a); if (da >= 0 !== db >= 0) out.push(a.clone().lerp(b, da / (da - db))); } l = out; if (!l.length) break; }
  return l;
}
/** Does one of the houses stand between the two? */
const behind = (blocks, e, p) => blocks.some(([x0, x1, z0, z1, top]) => {
  let a = 0, b = 1; for (const [from, to, low, high] of [[e.x, p.x, x0, x1], [e.z, p.z, z0, z1], [e.y, p.y, -1e9, top]]) { const d = to - from; if (Math.abs(d) < 1e-9) { if (from < low || from > high) return false; continue; } const u = (low - from) / d, v = (high - from) / d; a = Math.max(a, Math.min(u, v)); b = Math.min(b, Math.max(u, v)); }
  return b > a;
});
/** Every triangle that one could see and that is not drawn. */
function missing(mesh, cam, blocks = []) {
  const g = mesh.geometry, all = whole(g), p = g.attributes.position, K = mesh.isLineSegments ? 2 : 3, drawn = new Set(), out = [], e = cam.position, side = mesh.material.side, planes = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
  if (mesh.layers.mask) for (let i = 0, n = Math.min(g.drawRange.count, g.index.count); i < n; i += K) drawn.add(Array.from(g.index.array.subarray(i, i + K)).join());
  for (let i = 0; i < all.length; i += K) {
    if (drawn.has(Array.from(all.subarray(i, i + K)).join())) continue;
    const l = Array.from({ length: K }, (_, k) => V().fromBufferAttribute(p, all[i + k]));
    if (K === 3 && side !== THREE.DoubleSide) { const at = V().subVectors(l[1], l[0]).cross(V().subVectors(l[2], l[0])).dot(V().subVectors(e, l[0])); if (side === THREE.BackSide ? at > -1e-6 : at < 1e-6) continue; }
    const q = inside(l, planes); if (!q.length) continue;
    const mid = q.reduce((a, b) => a.add(b), V()).multiplyScalar(1 / q.length);
    if (blocks.length && [mid, ...q.map(a => a.clone().lerp(mid, .02))].every(a => behind(blocks, e, a))) continue;
    out.push(l);
  }
  return out;
}
const count = m => m.layers.mask ? Math.min(m.geometry.drawRange.count, m.geometry.index.count) / 3 : 0;

/** A small town: houses that hide, a floor in squares, and all sorts of small things. */
function town() {
  const parts = [], blocks = [], box = (x0, x1, y0, y1, z0, z1) => parts.push(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0).translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2).toNonIndexed());
  for (let x = -60; x < 60; x += 15) for (let z = -60; z < 60; z += 15) { if (rnd() < .3) continue; const w = rnd(5, 11), d = rnd(5, 11), h = rnd(3, 9); blocks.push([x, x + w, z, z + d, h]); box(x, x + w, 0, h, z, z + d); }
  for (let i = 0; i < 500; i++) { const x = rnd(-65, 65), z = rnd(-65, 65), y = rnd(0, 6), s = rnd(.1, 1.2); box(x, x + s, y, y + s, z, z + s); }
  for (let x = -70; x < 70; x += 5) for (let z = -70; z < 70; z += 5) parts.push(new THREE.PlaneGeometry(5, 5).rotateX(-Math.PI / 2).translate(x + 2.5, 0, z + 2.5).toNonIndexed());
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(parts.flatMap(p => [...p.attributes.position.array])), 3)); return { g, blocks };
}
const free = blocks => { for (;;) { const x = rnd(-60, 60), z = rnd(-60, 60); if (!blocks.some(([a, b, c, d]) => x > a - .4 && x < b + .4 && z > c - .4 && z < d + .4)) return [x, rnd() < .5 ? rnd(1.2, 3) : rnd(3, 22), z]; } };

test('whatever is left out cannot be seen, and most of what cannot be seen is left out', () => {
  const { g, blocks } = town(), eye = createEye(() => blocks), all = g.attributes.position.count / 3;
  for (const side of [THREE.FrontSide, THREE.BackSide, THREE.DoubleSide]) {
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side })), sift = sieve(mesh); let left = 0, n = 0;
    for (let i = 0; i < 60; i++) {
      const cam = camera(free(blocks), rnd(0, 360), rnd(-30, 50), rnd() < .3 ? { aspect: .5, fov: 70 } : {}); eye.look(cam); sift(eye); left += count(mesh) / all; n++;
      const bad = missing(mesh, cam, blocks); assert.equal(bad.length, 0, `side ${side}, picture ${i}: ${JSON.stringify(bad[0])} from ${cam.position.toArray()}`);
    }
    assert.ok(left / n < (side === THREE.DoubleSide ? .2 : .14), `${side}: ${left / n}`);
  }
});
test('lines too, and those that are drawn a few dots beside where they are', () => {
  const { g, blocks } = town(), eye = createEye(() => blocks), lines = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial()), before = lines.geometry.attributes.position, sift = sieve(lines, { rim: .004 });
  assert.equal(lines.geometry.attributes.position, before, 'the corners are not copied');
  for (let i = 0; i < 60; i++) { const cam = camera(free(blocks), rnd(0, 360), rnd(-30, 50)); eye.look(cam); sift(eye); const bad = missing(lines, cam, blocks); assert.equal(bad.length, 0, JSON.stringify(bad[0])); }
});
test('who stands still writes nothing, who looks at the sky draws nothing, and a tool can have all of it', () => {
  const { g, blocks } = town(), eye = createEye(() => blocks), mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), sift = sieve(mesh), order = mesh.geometry.index, all = whole(mesh.geometry).length / 3;
  const cam = camera([0, 12, 0], 40, 20); eye.look(cam); const n = sift(eye), v = order.version; for (let i = 0; i < 3; i++) { eye.look(cam); assert.equal(sift(eye), n); } assert.equal(order.version, v); assert.ok(n > 0 && n < all);
  eye.look(camera([0, 40, 0], 40, -60)); sift(eye); assert.equal(mesh.layers.mask, 0); assert.ok(mesh.visible, 'visible belongs to the place');
  eye.whole = true; eye.look(cam); assert.equal(sift(eye), all); assert.equal(mesh.layers.mask, 1); eye.whole = false; eye.look(cam); assert.equal(sift(eye), n);
  assert.equal(new Set(Array.from({ length: all }, (_, i) => Array.from(whole(mesh.geometry).subarray(i * 3, i * 3 + 3)).join())).size, all, 'each triangle is in it once');
});
test('of the back of a wall only the border is drawn as a black edge, and wherever the rest is left out the wall itself stands before it', () => {
  const was = pixel.value, solid = [[-4, 4, 0, 6, -.2, .2], [6, 16, 0, 7, -5, 4], [-14, -6, 2, 5, 3, 3.5], [-3, 3, 0, 3, 8, 11]], b = batch(() => [1, 1, 1], { whole: true }); for (const q of solid) b.add(block(...q), null, { line: true });
  const mesh = b.build().children[0], before = mesh.geometry.index.count / 3, sift = sieve(mesh, { rim: .01 }), eye = createEye(), dir = V(), point = V(); let borders = 0, wholes = 0, asked = 0, full = 0, less = 0;
  try {
    for (let i = 0; i < 220; i++) {
      const at = [rnd(-26, 26), rnd(.6, 14), rnd(-24, 28)]; if (solid.some(q => at.every((v, k) => v > q[k * 2] - .5 && v < q[k * 2 + 1] + .5))) continue; pixel.value = i % 2 ? .0027 : .00135;
      const cam = camera(at, rnd(0, 360), rnd(-10, 30)), e = cam.position; sift(eye.look(cam)); if (!mesh.layers.mask) continue; const I = mesh.geometry.index.array, P = mesh.geometry.attributes.position, n = Math.min(mesh.geometry.drawRange.count, I.length), list = Array.from({ length: n / 3 }, (_, t) => [0, 1, 2].map(k => V().fromBufferAttribute(P, I[t * 3 + k]))), planes = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).planes;
      for (const q of solid) for (let axis = 0; axis < 3; axis++) for (const out of [-1, 1]) {
        const flat = q[axis * 2 + (out > 0 ? 1 : 0)]; if ((e.getComponent(axis) - flat) * out > 0) continue;   /* its back is what the edge is made of */
        const [u, w] = [0, 1, 2].filter(k => k !== axis), mine = list.filter(t => t.every(p => Math.abs(p.getComponent(axis) - flat) < 1e-4 && p.getComponent(u) >= q[u * 2] - 1e-4 && p.getComponent(u) <= q[u * 2 + 1] + 1e-4 && p.getComponent(w) >= q[w * 2] - 1e-4 && p.getComponent(w) <= q[w * 2 + 1] + 1e-4)); if (mine.length > 2) borders++; else if (mine.length) wholes++;
        for (let a = .02; a < 1; a += .06) for (let c = .02; c < 1; c += .06) {
          point.setComponent(axis, flat); point.setComponent(u, q[u * 2] + (q[u * 2 + 1] - q[u * 2]) * a); point.setComponent(w, q[w * 2] + (q[w * 2 + 1] - q[w * 2]) * c); if (planes.some(p => p.distanceToPoint(point) < 0)) continue; full++;
          if (mine.some(t => { const s = t.map((p, k) => { const r = t[(k + 1) % 3]; return (r.getComponent(u) - p.getComponent(u)) * (point.getComponent(w) - p.getComponent(w)) - (r.getComponent(w) - p.getComponent(w)) * (point.getComponent(u) - p.getComponent(u)); }); return s.every(v => v >= -1e-9) || s.every(v => v <= 1e-9); })) continue;
          less++; const far = Math.max(.0135, 1.2 * point.distanceTo(e) * pixel.value);
          for (const [x, y] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) { dir.copy(point); dir.setComponent(axis, flat + out * far); dir.setComponent(u, dir.getComponent(u) + x * far); dir.setComponent(w, dir.getComponent(w) + y * far); asked++;
            let lo = 0, hi = 1; for (let k = 0; k < 3; k++) { const d = dir.getComponent(k) - e.getComponent(k), m = (q[k * 2] - e.getComponent(k)) / d, o = (q[k * 2 + 1] - e.getComponent(k)) / d; lo = Math.max(lo, Math.min(m, o)); hi = Math.min(hi, Math.max(m, o)); }
            assert.ok(hi > lo, `picture ${i}: of the face ${'xyz'[axis]} = ${flat} one sees ${point.toArray()} from ${at}`); }
        }
      }
    }
  } finally { pixel.value = was; }
  assert.equal(before, 48); assert.ok(borders > 150 && wholes > 20 && asked > 5000, `${borders} borders, ${wholes} whole, ${asked} questions`); assert.ok(less > full * .2, `${less} of ${full}`);
});
test('the black edge of a rail is whole, however far away: of what is thinner than a line one may see the back though its shape does not show it', () => {
  const was = pixel.value, px = pixel.value = 2 * Math.tan(26 * Math.PI / 180) / 360, b = batch(); b.add(block(-6, 6, .9, 1, -.05, .05), null, { line: true });
  const mesh = b.build().children[0], sift = sieve(mesh, { rim: .01 }), eye = createEye(), all = whole(mesh.geometry); let painted = 0;
  try {
    for (let i = 0; i < 160; i++) {
      const far = 4 + i * .6, a = i * .7, cam = camera([Math.sin(a) * far, rnd(1.4, 6), Math.cos(a) * far], a * 180 / Math.PI + 180, 3); sift(eye.look(cam)); const { index, drawRange } = mesh.geometry, drawn = new Set(); if (mesh.layers.mask) for (let k = 0; k < Math.min(drawRange.count, index.count); k += 3) drawn.add(Array.from(index.array.subarray(k, k + 3)).join());
      /* as the shader of ink.js moves the corners */
      const at = k => { const m = V().fromBufferAttribute(mesh.geometry.attributes.position, k).applyMatrix4(cam.matrixWorldInverse), d = -m.z * px, o = V().fromBufferAttribute(mesh.geometry.attributes.normal, k).transformDirection(cam.matrixWorldInverse).multiplyScalar(Math.min(Math.max(.02, d), d * 2.5)), side = Math.max(Math.abs(o.x), Math.abs(o.y)); if (side > d * .12) { const more = Math.max(1, d * 1.04 / side); o.x *= more; o.y *= more; } m.add(o); return m.z > -.6 ? null : (m.applyMatrix4(cam.projectionMatrix), [m.x * 320, m.y * 180]); };
      for (let k = 0; k < all.length; k += 3) { const [p, q, s] = [0, 1, 2].map(c => at(all[k + c])); if (!p || !q || !s || [p, q, s].every(v => Math.abs(v[0]) > 320 || Math.abs(v[1]) > 180)) continue; const dots = -((q[0] - p[0]) * (s[1] - p[1]) - (q[1] - p[1]) * (s[0] - p[0])) / 2; if (dots < 3) continue; painted++; assert.ok(drawn.has(Array.from(all.subarray(k, k + 3)).join()), `${dots.toFixed(1)} dots of it are missing from ${far} m`); }
    }
  } finally { pixel.value = was; }
  assert.ok(painted > 300, String(painted));
});
test('what is there already in bundles is asked by its boxes', () => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(18), 3)); g.setIndex([0, 1, 2, 3, 4, 5]);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), eye = createEye(), sift = sieve(mesh, { made: herd([{ from: 0, to: 3, box: [-1, 0, 9, 1, 2, 11] }, { from: 3, to: 6, box: [-1, 0, -11, 1, 2, -9] }], Uint16Array.from([0, 1, 2, 3, 4, 5])) });
  eye.look(camera([0, 1, 0], 0, 0)); assert.equal(sift(eye), 1); assert.deepEqual([...mesh.geometry.index.array.slice(0, 3)], [0, 1, 2]);
  eye.look(camera([0, 1, 0], 180, 0)); assert.equal(sift(eye), 1); assert.deepEqual([...mesh.geometry.index.array.slice(0, 3)], [3, 4, 5]);
});
test('what is small goes away from as far as it says, lines round it too, and does not come and go where he stands just there', () => {
  const thing = (z, half) => new THREE.BoxGeometry(half * 2, half * 2, half * 2).translate(0, 1, z), shape = [thing(-10, .2), thing(-10, 2.5), thing(-60, 2.5)], pos = shape.flatMap(g => [...g.toNonIndexed().attributes.position.array]), reach = shape.flatMap((g, i) => Array(12).fill([20, 0, 0][i]));
  for (const side of [THREE.FrontSide, THREE.BackSide]) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos), 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).fill(.57), 3)); g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i)); g.userData.reach = reach;
    const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side })), eye = createEye(), sift = sieve(mesh, { rim: side === THREE.BackSide ? .01 : 0 }), small = z => { sift(eye.look(camera([0, 1, z], 180, 0))); const { index, attributes: { position: p }, drawRange } = mesh.geometry; let n = 0; if (mesh.layers.mask) for (let i = 0; i < Math.min(drawRange.count, index.count); i++) if (Math.abs(p.getX(index.array[i])) < .3 && Math.abs(p.getZ(index.array[i]) + 10) < .3) n++; return n / 3; };
    const near = small(5); assert.ok(near > 0, 'from near it is there'); assert.ok(small(13) > 0, 'and four metres further than it says'); assert.equal(small(15), 0); assert.equal(small(13), 0, 'once it is gone he has to come nearer'); assert.ok(small(9) > 0); assert.ok(sift(eye.look(camera([0, 1, 200], 180, 0))) > 0, 'what says nothing is seen from everywhere');
    eye.whole = true; sift(eye.look(camera([0, 1, 60], 180, 0))); assert.equal(small(60), 0, 'and a tool that asks for everything gets what is there');
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(pos), 3)); g.userData.reach = 30; const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), eye = createEye(), sift = sieve(mesh); assert.ok(sift(eye.look(camera([0, 1, 5], 180, 0))) > 0); sift(eye.look(camera([0, 1, 90], 180, 0))); assert.equal(mesh.layers.mask, 0, 'one number for all of it');
});
test('from the village nothing of the far country is missing, and everybody who moves there stays in his box', () => {
  const scene = new THREE.Scene(), far = createCountry('k25/coast', { scene, lit: () => ({}) }), sifted = far.group.children.filter(o => o.userData.sift && o.isMesh), people = sifted.filter(o => /people/.test(o.name)); assert.ok(sifted.length >= 8 && people.length >= 3, sifted.map(o => o.name).join());
  let n = 0, all = 0;
  for (const [i, [from, yaw, pitch, fov]] of [[[80.5, 18.6, 1.5], 270, 2, 52], [[80.5, 18.6, 1.5], 215, 4, 52], [[78.4, 18, -6], 268, 6, 52], [[75.5, 15, 0], 300, 8, 52], [[80.3, 18.6, -4.4], 262, 1, 7], [[80.3, 18.6, -4.4], 287, 1, 5], [[-10, 2.8, 0], 90, 4, 52], [[-52, 2.8, 3], 330, 2, 52], [[6, 3, -46], 10, 2, 52], [[-300, 3, 20], 250, 0, 52], [[20, 3, 0], 200, -5, 60]].entries()) {
    far.tick(i * 7.3); const cam = camera(from, yaw, pitch, { fov }); scene.onBeforeRender(null, scene, cam);
    for (const m of sifted) { if (!m.visible) continue; n += count(m); all += whole(m.geometry).length / 3; const bad = missing(m, cam); assert.equal(bad.length, 0, `${m.name} from ${from}: ${bad.length}, ${JSON.stringify(bad[0])}`); }
  }
  assert.ok(n < all * .22, `${n} of ${all}`);
  /* a sheet that hangs from a train, a boat with its oars: is every corner of them in the box they are asked by, at every moment? */
  for (let t = 100; t < 190; t += .8) { for (const m of people) m.visible = true; far.tick(t); for (const m of people) { const { index, from, first, box, C } = m.userData.made, p = m.geometry.attributes.position.array; for (let k = 0; k < C; k++) for (let i = from[first[k]]; i < from[first[k + 1]]; i++) for (let c = 0; c < 3; c++) { const v = p[index[i] * 3 + c]; if (v < box[k * 6 + c] - 1e-3 || v > box[k * 6 + 3 + c] + 1e-3) assert.fail(`${m.name}, number ${k} at ${t}: ${'xyz'[c]} ${v} out of ${box.slice(k * 6, k * 6 + 6)}`); } } }
});
test('nor from the plain, nor from the train that takes him away from it', () => {
  const scene = new THREE.Scene(), far = createCountry('k25/plain', { scene, lit: () => ({}) }), off = OFFSET['k25/plain'], sifted = far.group.children.filter(o => o.userData.sift && o.isMesh); assert.ok(sifted.length >= 8, sifted.map(o => o.name).join()); let n = 0, all = 0;
  for (const [i, [[x, y, z], yaw, pitch]] of [[[42.6, 3.6, 68], 205, 5], [[36, 3.4, 8], 270, 6], [[22, 3.4, -5], 180, 8], [[25, 3, -20], 20, 4], [[-68, 3.4, 13], 70, 6], [[-90, 5, 3.4], 270, 9], [[-190, 5, 3.4], 80, 4], [[-330, 8, 4], 95, 5], [[-420, 12, 4], 300, 2]].entries()) {
    far.tick(i * 7.3); scene.onBeforeRender(null, scene, camera([x, y, z], yaw, pitch)); const cam = camera([x + off.x, y + off.y, z + off.z], yaw, pitch);   /* their corners are in the metres of the country */
    for (const m of sifted) { if (!m.visible) continue; n += count(m); all += whole(m.geometry).length / 3; const bad = missing(m, cam); assert.equal(bad.length, 0, `${m.name} from ${x}, ${z}: ${bad.length}, ${JSON.stringify(bad[0])}`); }
  }
  assert.ok(n < all * .27, `${n} of ${all}`);
});
test('where the picture is not sharp the finer parts of far people are left out, as soon as they are thinner than a dot, and in a sharp one nothing is', () => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); g.setIndex([0, 1, 2, 2, 1, 0, 0, 2, 1]); const was = [pixel.value, detail.step];
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial()), eye = createEye(), sift = sieve(mesh, { made: herd([{ from: 0, mid: 3, to: 9, wide: .3, box: [-1, 0, -1, 1, 2, 1] }], Uint16Array.from([0, 1, 2, 2, 1, 0, 0, 2, 1])) }), from = z => sift(eye.look(camera([0, 1, z], 180, 0)));
  try {
    pixel.value = .0027; detail.step = 'normal'; assert.equal(from(60), 3); assert.equal(from(108), 3); assert.equal(from(118), 1, 'thinner than a dot from 111 m on'); assert.deepEqual([...mesh.geometry.index.array.slice(0, 3)], [0, 1, 2], 'and the body stays');
    detail.step = 'sharp'; assert.equal(from(118), 3, 'he has not moved, but the picture is another'); pixel.value = .00135; assert.equal(from(900), 3);
    detail.step = 'low'; pixel.value = .004; assert.equal(from(80), 1); assert.equal(from(60), 3); eye.whole = true; assert.equal(from(80), 3);
  } finally { [pixel.value, detail.step] = was; }
});
test('what the hill says it hides is nowhere higher than the hill', () => {
  let n = 0; for (const [x0, x1, z0, z1, top] of HIDES) if (x1 - x0 > 1) for (let i = 0; i <= 12; i++) for (let k = 0; k <= 4; k++) { const x = x0 + (x1 - x0) * (.001 + i / 12 * .998), z = z0 + (z1 - z0) * (.001 + k / 4 * .998), y = ground(x, z); n++; assert.ok(y >= top - 1e-6, `${x}, ${z}: ${y} under ${top}`); }
  assert.ok(n > 600, String(n));
});

test('distance changes with a still lens, including the extra four metres, never through a wall or a border', () => {
  const was = detail.reach, eye = createEye(), cam = camera([0, 0, 0], 180, 0);
  try {
    for (const limit of [20, [20, 0]]) {
      const g = new THREE.PlaneGeometry(1, 1).translate(0, 0, -46); g.userData.reach = limit;
      const sift = sieve(new THREE.Mesh(g, new THREE.MeshBasicMaterial())), always = limit.length ? 1 : 0;
      detail.reach = 1; assert.equal(sift(eye.look(cam)), always);
      detail.reach = 2; assert.equal(sift(eye), always);
      detail.reach = 2.5; assert.equal(sift(eye), 2);
      detail.reach = 2; assert.equal(sift(eye), 2);
      detail.reach = 1.6; assert.equal(sift(eye), always);
      detail.reach = 2.5; assert.equal(sift(eye.limit(40)), 0);
      assert.equal(sift(eye.limit(Infinity)), 2);
      const wall = createEye(() => [[-5, 5, -12, -10, 5]]);
      assert.equal(sift(wall.look(cam)), 0);
    }
  } finally { detail.reach = was; }
});

test('a failed trial does not leave anything in the four extra metres', () => {
  const g = new THREE.PlaneGeometry(1, 1).translate(0, 0, -22); g.userData.reach = 12.5;   /* 20 m as everybody sees, 31 in the trial */
  const sift = sieve(new THREE.Mesh(g, new THREE.MeshBasicMaterial())), eye = createEye();
  let asked = 0; const pace = createPace({ show() {}, cost() { if (asked++ < 1) return 3; assert.equal(sift(eye), 2); return 30; } }); detail.reach = 1.6;
  assert.equal(sift(eye.look(camera([0, 0, 8], 180, 0))), 0);
  assert.equal(sift(eye.look(camera([0, 0, 0], 180, 0))), 0);
  pace.reset('auto'); pace.look(); assert.equal(asked, 3); assert.equal(detail.reach, 1.6); assert.equal(sift(eye), 0); detail.reach = 1;
});
