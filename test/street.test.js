/* The village as it is drawn, without a browser: at every door and along every front of the coast one sees him, whichever way he turns. What hangs over a door
   (a balcony, an awning, a vine) has to be in world.solids for the lens, with `veil: true`, or it stands behind that thing and shows its flat colour. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';

const blank = () => { const c = { width: 1, height: 1, style: {} }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w = 1, h = 1) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : k in o ? o[k] : () => g, set: (o, k, v) => { o[k] = v; return true; } }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: blank };
const { createRoom } = await import('../src/courses/k25/coast/room.js'), { EYE, PITCH, follow, track } = await import('../src/engine/camera.js'), { footing, free } = await import('../src/people/steer.js');

const label = () => { const o = { mesh: new THREE.Object3D(), remove() {} }; for (const k of ['set', 'draw', 'tint', 'fade', 'show']) o[k] = () => o; return o; };
const { scene, world } = createRoom({ shared: {}, mem: {}, writing: label, label, actor: () => ({}), hero: { x: 0, y: 1, z: 0 }, view: { camera: new THREE.PerspectiveCamera() } });

/* Every triangle that stays where it is right before the lens. Poles, leaves and railings go away in squares there, and the far country is far. */
const T = []; scene.updateMatrixWorld(true);
scene.traverse(o => {
  const m = [o.material].flat()[0], name = `${o.parent?.name} ${m?.name}`; let far = false; for (let a = o; a; a = a.parent) far ||= /^far|country/.test(a.name);
  if (!o.isMesh || far || m.isShaderMaterial || m.transparent || m.alphaTest || !o.visible || /thin|veil/.test(name)) return;
  const P = o.geometry.attributes.position, I = o.geometry.index, v = new THREE.Vector3();
  for (let i = 0; i + 2 < (I ?? P).count; i += 3) T.push([0, 1, 2].flatMap(k => v.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(o.matrixWorld).toArray()));
});
const near = (x, z) => T.filter(t => Math.min(t[0], t[3], t[6]) < x + 5.5 && Math.max(t[0], t[3], t[6]) > x - 5.5 && Math.min(t[2], t[5], t[8]) < z + 5.5 && Math.max(t[2], t[5], t[8]) > z - 5.5);
/** Is a front of one of them between a and b? */
function hides(list, a, b) {
  const [dx, dy, dz] = b.map((v, i) => v - a[i]);
  return list.some(([ox, oy, oz, x1, y1, z1, x2, y2, z2]) => {
    const ux = x1 - ox, uy = y1 - oy, uz = z1 - oz, vx = x2 - ox, vy = y2 - oy, vz = z2 - oz, qx = dy * vz - dz * vy, qy = dz * vx - dx * vz, qz = dx * vy - dy * vx, det = ux * qx + uy * qy + uz * qz; if (det < 1e-9) return false;
    const tx = a[0] - ox, ty = a[1] - oy, tz = a[2] - oz, u = (tx * qx + ty * qy + tz * qz) / det; if (u < 0 || u > 1) return false;
    const mx = ty * uz - tz * uy, my = tz * ux - tx * uz, mz = tx * uy - ty * ux, v = (dx * mx + dy * my + dz * mz) / det, t = (vx * mx + vy * my + vz * mz) / det; return v >= 0 && u + v <= 1 && t > .02 && t < 1;
  });
}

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
