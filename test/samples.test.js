/* What the card is asked for, on the very first frame after a turn. A dot halfway along an edge can be painted
   by either triangle, so the test asks only about dots strictly inside. */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { painted, samples, soft } from '../src/engine/samples.js';
import { sieve } from '../src/engine/sieve.js';
import { ink } from '../src/engine/ink.js';
import { cover } from '../src/engine/cover.js';

soft.on = true;   /* as on a computer without a graphics card */

function picture() {
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(90, 1, .1, 160), country = new THREE.Group();
  scene.userData.eye = {}; country.name = 'country'; scene.add(country);
  const r = { size: 360, getCurrentViewport(v) { v.set(0, 0, this.size, this.size); }, getRenderTarget: () => null };
  function draw(o) {
    const g = o.geometry;
    o.onBeforeRender(r, scene, camera, g, o.material);
    const drawn = g.index.array.slice(g.drawRange.start, g.drawRange.start + g.drawRange.count);
    o.onAfterRender(r, scene, camera, g, o.material);
    return drawn;
  }
  return { scene, camera, r, draw };
}

test('even the smallest face that covers a pixel survives, also on the first frame at another resolution', () => {
  const { draw, r, camera } = picture(), p = [], index = [];
  for (let k = 0; k < 1000; k++) {
    const x = Math.sin(k * 23) * 2, y = Math.cos(k * 5) * 2, d = .001 + .002 * (k % 17);
    p.push(x,y,-4, x+d,y,-4, x,y+d,-4); index.push(3*k, 3*k+1, 3*k+2);
  }
  const g = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p,3)).setIndex(index);
  const o = samples(new THREE.Mesh(g, new THREE.MeshBasicMaterial()));
  for (const [size, x] of [[360, 0], [540, 0], [540, .07], [360, .003]]) {
    r.size = size; camera.position.x = x; camera.updateMatrixWorld();
    const seen = new Set(draw(o));
    assert.ok(seen.size > 0 && seen.size < index.length);
    for (let i = 0; i < p.length; i += 9) {
      const u = (p[i] - x) * size / 8 - .5, v = p[i+1] * size / 8 - .5;
      if (Math.ceil(u) - u + Math.ceil(v) - v < (p[i+3] - p[i]) * size / 8) assert.ok(seen.has(i / 3));
    }
    assert.deepEqual([...g.index.array], index);
    assert.equal(g.drawRange.count, Infinity);
  }
});

test('the start of the range can move while the count stays the same, as when he changes what he wears', () => {
  const { draw } = picture(), g = new THREE.PlaneGeometry(1, 1).translate(0, 0, -4);
  const a = [...g.index.array];
  g.setIndex([...a.slice(0, 3), 0, 1, 2, ...a.slice(3)]);
  const mesh = samples(new THREE.Mesh(g, new THREE.MeshBasicMaterial()));
  for (const first of [0, 3, 0]) {
    g.setDrawRange(first, 6);
    assert.deepEqual([...draw(mesh)], a.slice(first, first + 3));
    assert.deepEqual(g.drawRange, { start: first, count: 6 });
  }
});

test('the dot test follows both a single outline and a batch with a different range at each corner', () => {
  const { draw } = picture(), g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0, -4);
  g.setAttribute('gone', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(6), 1));
  const edge = gone => samples(new THREE.Mesh(g, ink({ gone })), { line: true });
  const one = draw(edge(6)); assert.ok(one.length); assert.deepEqual(draw(edge(true)), one);
});

test('the inset borders of a large wall carry the distance of its ink onto every new corner', () => {
  const g = new THREE.BoxGeometry(6, 5, 3), n = g.attributes.position.count;
  g.setIndex([0, 1, 3, 0, 3, 2]);
  g.setAttribute('gone', new THREE.Float32BufferAttribute(new Float32Array(n).fill(54), 1));
  const wall = new THREE.Mesh(g, ink({ gone: true })); sieve(wall, { rim: .01 });
  const { position, gone } = wall.geometry.attributes;
  assert.ok(position.count > n); assert.equal(gone.count, position.count); assert.ok(gone.array.every(d => d === 54));
});

test('a joint or the sieve can change what is in the picture without moving the lens', () => {
  const { draw } = picture(), g = new THREE.PlaneGeometry(1, 1).translate(0, 0, -4);
  g.setAttribute('skinIndex', new THREE.Uint8BufferAttribute(new Uint8Array(16), 4));
  const joint = new THREE.Bone(), skin = samples(new THREE.SkinnedMesh(g, new THREE.MeshBasicMaterial()));
  skin.bind(new THREE.Skeleton([joint]), new THREE.Matrix4());
  for (const x of [0, 9, 0]) {
    joint.position.x = x; joint.updateMatrixWorld(); skin.skeleton.update();
    assert.equal(draw(skin).length, x ? 0 : 6);
  }
  const index = g.index;
  for (let i = 0; i < 2; i++) {
    index.array.reverse(); index.needsUpdate = true;
    assert.equal(draw(skin).length, i ? 6 : 0);
  }
});

test('while a shader is laying the track it gets the entire mesh, even in a still picture', () => {
  const { draw } = picture(), g = new THREE.PlaneGeometry(1, 1).translate(10, 0, -4);
  let laying = false;
  const track = samples(new THREE.Mesh(g, new THREE.MeshBasicMaterial()), { moving: () => laying });
  for (laying of [false, true, true, false]) assert.equal(draw(track).length, laying ? 6 : 0);
});

test('only solid walls mask the sky, and only while they are drawn', () => {
  const { scene, draw } = picture(), still = new THREE.Group();
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(5, 5).translate(0, 3, -4), new THREE.MeshBasicMaterial());
  const window = new THREE.Mesh(wall.geometry, new THREE.MeshBasicMaterial({ alphaTest: .5 }));
  still.add(wall, window); scene.add(still); cover(scene, still);
  const mask = scene.getObjectByName('behind the walls');
  for (const n of [6, 0, 3, 6]) {
    wall.geometry.setDrawRange(0, n); wall.geometry.index.needsUpdate = true;
    assert.equal(draw(mask).length, n);
  }
  wall.visible = false; assert.equal(draw(mask).length, 0);
  wall.visible = true; assert.equal(draw(mask).length, 6);
  scene.userData.eye.whole = true; assert.equal(draw(mask).length, 0);
});

test('with a graphics card nothing is worked out and nothing is left out', () => {
  assert.deepEqual(['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', 'llvmpipe (LLVM 17.0.6, 256 bits)', 'Microsoft Basic Render Driver'].map(painted), [true, true, true]);
  assert.deepEqual(['ANGLE (Intel, Mesa Intel(R) Graphics (RPL-S), OpenGL 4.6)', 'Apple M2', 'Adreno (TM) 640', 'NVIDIA GeForce GTX 1650/PCIe/SSE2', undefined].map(painted), [false, false, false, false, false]);
  const { draw } = picture(), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([500, 0, -9, 501, 0, -9, 500, 1, -9], 3)); g.setIndex([0, 1, 2]); g.setDrawRange(0, 3);
  const o = samples(new THREE.Mesh(g, new THREE.MeshBasicMaterial())); assert.equal(draw(o).length, 0, 'far beside the picture');
  soft.on = false; try { assert.equal(draw(o).length, 3, 'the card is asked as before'); } finally { soft.on = true; }
});
