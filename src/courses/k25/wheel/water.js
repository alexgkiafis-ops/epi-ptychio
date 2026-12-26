/* Drops from the higher bucket, white threads in the running water, a crown when either rider lands.
   All the moving water is one mesh. Each patch has a fixed envelope for the sieve. */
import * as THREE from 'three';
import { herd, sieve } from '../../../engine/sieve.js';
import { detail } from '../../../engine/pace.js';
import { LEVEL, SLIDE, WATER, here, sections } from '../land/far/mill.js';
import { trough } from './ride.js';

export function spray({ scene, ride }) {
  const pos = [], groups = [], passes = [], geometry = new THREE.BufferGeometry();
  const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color: '#ceffed', side: THREE.DoubleSide }));
  mesh.name = 'running water'; mesh.frustumCulled = false; scene.add(mesh);
  function patch(box, count, draw) {
    const from = pos.length / 3;
    groups.push({ box, from, to: from + count * 3 });
    for (let i = 0; i < count * 9; i++) pos.push(0);
    passes.push({ from, draw });
  }
  let at, age = 2, hit, time = 0;
  function drop(x, y, z, w, h, dx = 0, dz = 0) {
    for (const n of [x - w, y, z - w, x + w, y, z + w, x + dx, y + h, z + dz]) vertices.array[at++] = n;
  }
  patch([-13, 0, -13, 15, 24, 13], 75, () => {
    for (const q of ride.buckets) for (let j = 0; j < 5; j++) {
      const t = (time * 1.7 + .29 * j) % 1, pour = q.a > 3.03 && q.a < 3.67;
      const [x, z] = here(q.u + .5 - .27 * j - (pour ? .82 : 0) * t, pour ? -1 - 4.1 * t : 1 + .26 * t);
      const h = q.y - t * t * 2.45;
      if (q.a > 3.7 || h < WATER) { vertices.array.fill(0, at, at + 9); at += 9; }
      else drop(x, h, z, pour ? .15 : .052, -.13 - t * .47, pour ? .48 : 0, pour ? -.25 : 0);
    }
  });
  for (const course of [trough, sections(SLIDE)]) for (let i = 1; i < course.length; i++) {
    const a = course[i - 1], b = course[i], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.ceil(d * .95);
    patch([Math.min(a.x, b.x) - 2, b.y, Math.min(a.z, b.z) - 2, Math.max(a.x, b.x) + 2, LEVEL + 1, Math.max(a.z, b.z) + 2], n, () => {
      for (let j = 0; j < n; j++) {
        const f = (time * (course === trough ? 1.5 : 6) / d + j * .618) % .94, w = Math.sin(j * 7) * .95, k = Math.min(.058, .52 / d);
        drop(a.x + dx * f - w * dz / d, a.y + .116 + (b.y - a.y) * f, a.z + dz * f + w * dx / d, .044, (b.y - a.y) * k, dx * k, dz * k);
      }
    });
  }
  patch([-40, .9, -38, 28, 4, 38], 52, () => {
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4, k = (time + i * .12) % 1;
      drop(11.6 + Math.sin(a) * k * 1.6, WATER + .12, 10 + Math.cos(a) * k * 1.5, .127, (.75 - k * .5) * Math.sin(k * 3.14), -k, .07);
    }
    for (let i = 0; i < 30; i++) {
      if (age >= 1) { vertices.array.fill(0, at, at + 9); at += 9; continue; }
      const a = i * 2.4, k = age * (2 + Math.sin(17 * i)), x = Math.sin(a), z = Math.cos(a);
      drop(hit.x + x * k, WATER + .13, hit.z + z * k, .18 * (1 - age), (6 + i % 6) * age * (1 - age), x * .58, z * .58);
    }
  });
  const vertices = new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', vertices);
  const sift = sieve(mesh, { made: herd(groups, Uint16Array.from({ length: pos.length / 3 }, (_, i) => i)) });
  return { splash(p) { age = 0; hit = { x: p.x, z: p.z }; }, update(t) {
    age += t - time; time = t;
    for (const p of passes) { at = p.from * 3; p.draw(); }
    vertices.needsUpdate = true;
  }, look(eye, camera) {
    mesh.visible = camera.position.x > -44 * detail.reach && Math.hypot(camera.position.x - 42, camera.position.z) < 60 * detail.reach;
    if (mesh.visible) sift(eye);
  } };
}
