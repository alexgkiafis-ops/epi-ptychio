/* From one region into the next without a curtain: the numbers of the country, the ways of the rides, and what goes to the graphics card. No browser needed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { createStove, gap, parts, shift } from '../src/game/next.js';
import { BAY, LANDMARKS, LINES, OFFSET, POLES, SUN, across, bearing, course, heightAt, inBay, toCountry, toRegion } from '../src/courses/k25/land/country.js';
import { behind, createLens } from '../src/engine/shot.js';
import { follow, reframe, track } from '../src/engine/camera.js';
import { WAYS, journey } from '../src/courses/k25/land/ride.js';

const near = (a, b, e = 1e-6, what = '') => assert.ok(Math.abs(a - b) <= e, `${what} ${a} is not ${b}`);

test('the regions lie where docs/world.md says', () => {
  const text = readFileSync(new URL('../docs/world.md', import.meta.url), 'utf8').replaceAll('−', '-'), names = { Ακτή: 'coast', Κάμπος: 'plain', Βουνό: 'mountain', Οροπέδιο: 'plateau', Πύργος: 'tower' };
  let found = 0;
  for (const [, name, x, z, y] of text.matchAll(/^\| (\S+) \| (-?\d+), (-?\d+), (-?\d+) \|/gm)) { assert.deepEqual(OFFSET[`k25/${names[name]}`], { x: +x, y: +y, z: +z }, name); found++; }
  assert.equal(found, 5);
});

test('a passage is the same spot of the country on both sides of it', () => {
  for (const [from, p, to, q, e] of [
    ['k25/coast', { x: 6, y: 1, z: -54 }, 'k25/plain', { x: 40, y: 1, z: 60 }, 0], ['k25/plain', { x: -80, y: 1, z: 4 }, 'k25/mountain', { x: 406, y: -3, z: 0 }, 0],
    ['k25/mountain', { x: -113, y: 46, z: 0 }, 'k25/plateau', { x: 72, y: 0, z: 0 }, 0], ['k25/plateau', { x: -58, y: 0, z: 0 }, 'k25/tower', { x: 70, y: 4, z: 0 }, 0]
  ]) {
    const there = across(from, to, p); for (const k of ['x', 'y', 'z']) near(there[k], q[k], e, `${from} ${to} ${k}`);
    const d = shift({ userData: { offset: OFFSET[from] } }, { userData: { offset: OFFSET[to] } }); for (const k of ['x', 'y', 'z']) near(p[k] + d[k], there[k]);
    assert.deepEqual(toRegion(from, toCountry(from, p)), p);
  }
  assert.deepEqual(shift({ userData: {} }, { userData: { offset: { x: 1, y: 2, z: 3 } } }), { x: -1, y: -2, z: -3 }, 'a place without an offset stands at 0, 0, 0');
});

test('from the hill one has the bay on the left and the shore on the right, all in one look to the west', () => {
  const hill = { x: 79, y: 18.4, z: 0 }, b = id => bearing(id, hill);
  assert.ok(b('lighthouse') < 275 && b('tower') > b('lighthouse') && b('plateau') > b('tower') && b('peak') > b('quarry') && b('train') > b('peak'), 'from the left to the right');
  for (const id of ['lighthouse', 'tower', 'plateau', 'quarry', 'peak', 'train', 'silo']) assert.ok(b(id) > 255 && b(id) < 340, `${id}: ${b(id)}`);
  /* 346 dots to a metre one metre away, at 360 lines. */
  for (const [id, dots] of [['tower', 40], ['lighthouse', 30], ['peak', 60], ['silo', 18]]) { const m = LANDMARKS[id]; assert.ok(m.h / Math.hypot(m.x - hill.x, m.z - hill.z) * 346 > dots, `${id} is too small to be seen`); }
});

test('the water is one closed bay: land on every side, from wherever one looks, and the sun over land', () => {
  /* from the middle of the water, whichever way one goes, there is land within the kilometre, and beyond the kilometre nothing but land */
  for (const [x, z] of [[-40, 10], [-300, 30], [-600, 20], [-800, -40]]) {
    assert.ok(inBay(x, z) && heightAt(x, z) === 0, `${x}, ${z} is water`);
    for (let a = 0; a < 360; a += 5) { const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180); let d = 0; while (d < 1000 && heightAt(x + s * d, z + c * d) === 0) d += 4; assert.ok(d < 1000, `no shore ${a}° from ${x}, ${z}`); for (let e = 1000; e < 4000; e += 35) assert.ok(heightAt(x + s * e, z + c * e) > 0, `water ${a}° from ${x}, ${z}, at ${e} m`); }
  }
  /* the hills round it are higher than the eyes on the hill of the chapel, so the end of the land is never a flat line */
  for (let a = 150; a <= 300; a += 10) { const s = Math.sin(a * Math.PI / 180), c = -Math.cos(a * Math.PI / 180); let high = 0; for (let d = 100; d < 1900; d += 25) high = Math.max(high, heightAt(79 + s * d, c * d)); assert.ok(high > 30, `${a}° from the hill: ${high}`); }
  /* the tower, the lighthouse and the machines of the quay stand where they stood, the first on land, the pier in the water */
  assert.ok(heightAt(LANDMARKS.tower.x, LANDMARKS.tower.z) > 40 && inBay(-40, 0) && !inBay(0, 0) && !inBay(0, -38) && inBay(6, -50));
  assert.ok(heightAt(SUN.x / 2, SUN.z / 2) > 0 && BAY.every(([x]) => x > -900), 'the sun stands over land, west of all the water');
});

test('no pole stands in the water or in the air', () => {
  assert.ok(POLES.length > 25);
  for (const [x, y, z] of POLES) if (!(Math.abs(x - 6) < 6 && z < -44 && z > -56)) { const h = heightAt(x, z); assert.ok(h > 0, `the pole at ${x}, ${z} stands in the water`); }
});

test('the lines are smooth and never leave their points', () => {
  for (const id of Object.keys(LINES)) {
    const c = course(id), p = LINES[id];
    for (const [d, [x, y, z]] of [[0, p[0]], [c.length, p.at(-1)]]) { const q = c.at(d); near(q.x, x, 1e-6); near(q.y, y, 1e-6); near(q.z, z, 1e-6); }
    let last = c.at(0);
    for (let d = 1; d <= c.length; d++) { const q = c.at(d), turned = Math.abs(Math.atan2(Math.sin(q.yaw - last.yaw), Math.cos(q.yaw - last.yaw))); assert.ok(turned < .12, `${id} turns ${turned} at ${d}`); assert.ok(q.y >= Math.min(...p.map(v => v[1])) - .3 && q.y <= Math.max(...p.map(v => v[1])) + .3); last = q; }
  }
  for (let d = 0; d <= course('crossing').length; d += 5) { const q = course('crossing').at(d); if (d > 5 && d < course('crossing').length - 5) assert.ok(heightAt(q.x, q.z) <= 0, `the boat is on land at ${q.x}, ${q.z}`); }
});

test('a ride takes 15 to 25 seconds, less in a hurry, and longer while the next region is not there', () => {
  for (const [id, w] of Object.entries(WAYS)) {
    assert.ok(OFFSET[w.a] && OFFSET[w.b], id);
    const length = (w.to ?? course(w.line).length) - w.from, run = (haste, late = 0) => { const j = journey({ length, secs: w.secs, ramp: w.ramp }); let t = 0; while (j.s < length - .02 && t < 200) { t += 1 / 60; const v = j.v; j.tick(1 / 60, { open: t >= late, haste: haste && t > 2 }); if (t < late) assert.ok(j.s < length / 2, `${id} went on without it`); assert.ok(Math.abs(j.v - v) * 60 < length / (w.secs - w.ramp) / w.ramp * 12 + .1, `${id} jerks`); } return t; };
    const usual = run(false), quick = run(true), slow = run(false, 40);
    assert.ok(usual > 15 && usual < 27, `${id}: ${usual} s`); assert.ok(quick < usual * .65, `${id}: ${quick} s in a hurry`); assert.ok(slow > 40 && slow < 70, `${id}: ${slow} s`);
  }
});

test('how far it is to a passage', () => {
  near(gap({ x: 0, z: 0, w: 4, d: 2 }, 5, 0), 3); near(gap({ x: 0, z: 0, w: 4, d: 2 }, 1, .5), 0); near(gap({ x: 0, z: 0, r: 2 }, 0, 5), 3);
});

test('what is given back is only what nobody else uses, and what is made ready is made ready in slices', async () => {
  const picture = new THREE.Texture({ width: 1, height: 1 }), both = new THREE.BoxGeometry(), one = new THREE.PlaneGeometry(), gone = [];
  const material = (more = {}) => new THREE.MeshBasicMaterial(more), a = new THREE.Scene(), b = new THREE.Scene(), hidden = new THREE.Group();
  hidden.visible = false; a.add(new THREE.Mesh(both, material({ map: picture })), hidden); hidden.add(new THREE.Mesh(one, new THREE.ShaderMaterial({ uniforms: { map: { value: picture } } }))); b.add(new THREE.Mesh(both, material()));
  for (const [n, x] of Object.entries({ picture, both, one })) x.addEventListener('dispose', () => gone.push(n));
  assert.equal(parts(a).textures.size, 1);
  const drawn = [], sent = []; let frames = 0, clock = 0, target = null;
  const renderer = { info: { programs: [] }, compile() {}, initTexture: t => { sent.push(t); }, getRenderTarget: () => target, setRenderTarget: t => { target = t; }, render(scene, eye) { clock += 3; scene.traverseVisible(o => { if (o.geometry && o.layers.test(eye.layers)) drawn.push(o.geometry); }); } };
  const stove = createStove({ renderer, camera: new THREE.PerspectiveCamera(), breathe: async () => { frames++; }, now: () => clock });
  await stove.heat(a);
  assert.deepEqual(drawn, [both, one], 'also what is hidden'); assert.deepEqual(sent, [picture]); assert.ok(frames >= 2); assert.equal(hidden.visible, false); assert.equal(target, null);
  stove.cool(a, b);
  assert.deepEqual(gone.sort(), ['one', 'picture']);
});

test('the camera goes over with the player, also in the middle of a glide', () => {
  const cam = follow(Math.PI), lens = createLens(), world = { solids: [], floor: 1 }, who = { x: 6, y: 1, z: -50, yaw: 0, moving: true }, to = {}, d = shift({ userData: {} }, { userData: { offset: OFFSET['k25/plain'] } });
  const take = dt => { track(cam, world, who, dt); behind(to, cam); lens.take(to, dt, world); };
  track(cam, world, who, 0, true); reframe(cam, { reach: 12, pitch: .9 }); for (let i = 0; i < 60; i++) take(1 / 60);
  reframe(cam, null); lens.go(.8); take(0);   /* main.js, settle() */
  const was = { ...lens.eye };
  for (const k of ['x', 'y', 'z']) { who[k] += d[k]; cam[k] += d[k]; cam[`t${k}`] += d[k]; }
  take(0);
  for (const k of ['x', 'y', 'z']) near(lens.eye[k], was[k] + d[k], 1e-6, k);
  near(lens.eye.pitch, was.pitch); near(lens.eye.yaw, was.yaw);
});
