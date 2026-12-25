/* The village as it is drawn, without a browser: at every door and along every front of the coast one sees him, whichever way he turns. What hangs over a door
   (a balcony, an awning, a vine) has to be in world.solids for the lens, with `veil: true`, or it stands behind that thing and shows its flat colour. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { around, hides, triangles } from './kit/lens.js';

const blank = () => { const c = { width: 1, height: 1, style: {} }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w = 1, h = 1) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : k in o ? o[k] : () => g, set: (o, k, v) => { o[k] = v; return true; } }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: blank };
const { createRoom } = await import('../src/courses/k25/coast/room.js'), { EYE, PITCH, follow, track } = await import('../src/engine/camera.js'), { footing, free } = await import('../src/people/steer.js');

const label = () => { const o = { mesh: new THREE.Object3D(), remove() {} }; for (const k of ['set', 'draw', 'tint', 'fade', 'show']) o[k] = () => o; return o; };
const { scene, world } = await createRoom({ shared: {}, mem: {}, writing: label, label, actor: () => ({}), hero: { x: 0, y: 1, z: 0 }, view: { camera: new THREE.PerspectiveCamera() } });

const T = triangles(scene), near = (x, z) => around(T, x, z);

test('at every door and along every house front one sees him, whichever way he turns', () => {
  const steps = (a, b, by) => Array.from({ length: Math.floor((b - a) / by) + 1 }, (_, i) => a + i * by), lost = []; let n = 0;
  const fronts = [...steps(29, 57, 1.4).flatMap(x => [[x, -2.15], [x, 2.15]]), ...steps(35.4, 43, 1.4).map(x => [x, -4.5]), ...steps(5, 26.6, 1.4).map(x => [x, 11.2]), ...steps(14, 27.6, 1.4).map(x => [x, -11.4]), ...steps(-11, 11, 1.4).map(z => [27.7, z])];
  for (const [x, z] of fronts) {
    const y = footing(world, x, z, .34, 0), list = near(x, z); if (!free(world, x, z, .34, y)) continue;
    for (let k = 0; k < 8; k++) for (const pitch of [PITCH.start, .5]) {
      const c = follow(k / 4 * Math.PI), who = { x, y, z, yaw: c.yaw, moving: false }, eye = () => [c.x, c.y, c.z]; c.pitch = pitch; for (let i = 0; i < 15; i++) track(c, world, who, .1, !i); n++;
      if (Math.hypot(c.x - x, c.y - y - EYE, c.z - z) < .8 || hides(list, eye(), [x, y + 1.25, z]) && hides(list, eye(), [x, y + 1.6, z])) lost.push(`${x.toFixed(1)}, ${z} yaw ${k * 45} pitch ${pitch}, lens ${eye().map(v => v.toFixed(1))}`);
    }
  }
  assert.ok(n > 1000, `${n} views`); assert.equal(lost.length, 0, `${lost.length} of ${n}: ${lost.slice(0, 12).join('; ')}`);
});

test('a boat is black along its rim and nowhere inside, from however low one looks into it', async () => {
  const { createProps } = await import('../src/courses/k25/coast/props.js'), { createLook } = await import('../src/courses/k25/coast/look.js'), T = createProps(createLook().at), O = new THREE.Vector3(), D = new THREE.Vector3(), N = new THREE.Vector3(), ray = new THREE.Raycaster(), eye = new THREE.PerspectiveCamera();
  const mesh = (pos, side) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side })); };
  /* its two sides are one sheet of wood: an edge that goes a hair to the wrong side of it blackens the wall under the rim. As ink.js draws it, at least a dot wide on the screen */
  const inked = s => { const out = [], turn = new THREE.Matrix3().setFromMatrix4(eye.matrixWorldInverse); for (let i = 0; i < s.pos.length; i += 3) {
    D.fromArray(s.pos, i).applyMatrix4(eye.matrixWorldInverse); const px = -D.z * .003; N.fromArray(s.soft, i).applyMatrix3(turn).normalize().multiplyScalar(Math.max(px, Math.min(px * 2.5, .02)));
    const side = Math.max(Math.abs(N.x), Math.abs(N.y)), k = side > px * .12 ? Math.max(1, px * 1.04 / side) : 1; D.x += N.x * k; D.y += N.y * k; D.z += N.z; D.applyMatrix4(eye.matrixWorld); out.push(D.x, D.y, D.z); } return out; };
  for (const rigged of [true, false]) {
    const parts = T.boat('#ffffff', rigged), painted = parts.filter(p => p.m), solid = mesh(painted.flatMap(p => p.s.pos), THREE.FrontSide), wood = painted[1].s.pos; let looked = 0, dark = 0;
    for (const up of [1.6, 2.4, 3.4, 5]) for (let turn = 0; turn < 16; turn++) {
      O.set(Math.cos(turn * Math.PI / 8) * 7, up, Math.sin(turn * Math.PI / 8) * 7); eye.position.copy(O); eye.lookAt(0, .6, 0); eye.updateMatrixWorld(true); const black = mesh(parts.filter(p => p.line).flatMap(p => inked(p.s)), THREE.BackSide);
      for (let i = 0; i < wood.length; i += 9) for (const [a, b] of [[.45, .45], [.45, .1], [.1, .45], [.9, .05], [.05, .9], [.05, .05], [.34, .33]]) {
        D.set(...[0, 1, 2].map(k => wood[i + k] * a + wood[i + 3 + k] * b + wood[i + 6 + k] * (1 - a - b))).sub(O); const far = D.length(); ray.set(O, D.normalize());
        if (Math.abs((ray.intersectObject(solid)[0]?.distance ?? 0) - far) > .01) continue;   /* this bit of the inner wall cannot be seen from there */
        looked++; if ((ray.intersectObject(black)[0]?.distance ?? Infinity) < far) dark++;
      }
    }
    assert.ok(looked > 400 && dark < looked * .04, `${rigged ? 'large' : 'small'}: ${dark} of ${looked} bits of its inner wall are black`);
  }
});
