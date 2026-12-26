/* Drops from the higher bucket, white threads in the running water, a crown when either rider lands.
   All the moving water is one mesh. Each patch has a fixed envelope for the sieve. */
import * as THREE from 'three';
import { herd, sieve } from '../../../engine/sieve.js';
import { LEVEL, SLIDE, WATER, here, sections } from '../land/far/mill.js';
import { trough } from './ride.js';

const WAKES = 3, DROPS = 30, LIFE = .6;   /* he and two friends, and what each of them throws up */

/** rushing() → [{ x, y, z, yaw, speed }…]: who comes down the first slide now */
export function spray({ scene, ride, rushing = () => [] }) {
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
  function drop(x, y, z, w, h, dx = 0, dz = 0, eye = null) {
    /* The lens passes through the pool. Leave a metre of air even at the tip of a flying drop. */
    if (eye && (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2 < 1.35 ** 2) { vertices.array.fill(0, at, at + 9); at += 9; return; }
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
    patch([Math.min(a.x, b.x) - 2, b.y, Math.min(a.z, b.z) - 2, Math.max(a.x, b.x) + 2, a.y + 1, Math.max(a.z, b.z) + 2], n, () => {
      for (let j = 0; j < n; j++) {
        const f = (time * (course === trough ? 5 : 6) / d + j * .618) % .94, w = Math.sin(j * 7) * .95, k = Math.min(.058, .52 / d);
        drop(a.x + dx * f - w * dz / d, a.y + .116 + (b.y - a.y) * f, a.z + dz * f + w * dx / d, .044, (b.y - a.y) * k, dx * k, dz * k);
      }
    });
  }
  patch([-40, .9, -38, 28, 4, 38], 22, eye => {
    for (let i = 0; i < 22; i++) {
      const a = i * 2.4, k = (time + i * .12) % 1;
      drop(11.6 + Math.sin(a) * k * 1.6, WATER + .12, 10 + Math.cos(a) * k * 1.5, .038, (.19 - k * .1) * Math.sin(k * 3.14), -k * .15, .035, eye);
    }
  });
  /* The crown borrows ten drops from each wake. Height is where a drop flies, only its short tail follows the arc. */
  const count = 60, drops = Array.from({ length: count }, (_, i) => {
    const a = i * 2.4, speed = 2 + Math.sin(17 * i);
    return { x: Math.sin(a) * speed, z: Math.cos(a) * speed, up: 6 + i % 6, w: .025 + i % 4 * .008 };
  });
  patch([-40, .9, -38, 96, LEVEL + 5, 38], count, eye => {
    if (age >= 1) return vertices.array.fill(0, at, at + count * 9);
    const n = hit.size, k = age * n;
    for (const { x, z, up, w } of drops) {
      const v = up * (1 - 2 * age) * n;
      drop(hit.x + x * k, hit.y + up * k * (1 - age) * n, hit.z + z * k, w * n, (.06 + Math.abs(v) * .014) * n, x * .02 * n, z * .02 * n, eye);
    }
  });
  /* Two wings of water beside whoever sits in it and rushes down, the higher the faster he is. They are thrown forward with him and fall back, so they stand beside him in the air and close behind him. */
  patch([-6, LEVEL - 1, -14, 92, LEVEL + 6, 14], WAKES * DROPS, () => {
    const list = rushing();
    for (let i = 0; i < WAKES; i++) {
      const r = list[i], f = r ? Math.min(1.2, r.speed / 10) : 0;
      if (f < .12) { vertices.array.fill(0, at, at + DROPS * 9); at += DROPS * 9; continue; }
      const sin = Math.sin(r.yaw), cos = Math.cos(r.yaw);
      for (let j = 0; j < DROPS; j++) {
        const side = j & 1 ? 1 : -1, age = (time / LIFE + j * .618) % 1 * LIFE, out = (1.1 + j % 5 * .5) * f, up = (2.6 + j % 7 * .5) * (.3 + .7 * f), y = .1 + up * age - 8.6 * age * age;
        const w = side * Math.min(y < .52 ? 1.04 : 9, .42 + out * age), d = .45 - r.speed * age * .34, k = (.055 + .035 * (j % 3)) * (.5 + .5 * f), vy = up - 17.2 * age;
        if (y < .04) { vertices.array.fill(0, at, at + 9); at += 9; continue; }
        drop(r.x + sin * d - cos * w, r.y + y, r.z + cos * d + sin * w, k * (1 - .5 * age / LIFE), .1 + Math.abs(vy) * .05, -cos * side * out * .07 - sin * .1 * f, sin * side * out * .07 - cos * .1 * f);
      }
    }
  });
  const vertices = new THREE.Float32BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute('position', vertices);
  /* Judge each stretch from its own banks. From the wheat one can already see the foam
     under the slide long before the middle of the aqueduct is near. */
  const made = herd(groups, Uint16Array.from({ length: pos.length / 3 }, (_, i) => i));
  made.away = new Float32Array(groups.length).fill(60);
  const visible = sieve(mesh, { made });
  return { splash(p) { age = 0; const high = p.y > LEVEL - 1; hit = { x: p.x, y: (high ? p.y : WATER) + .13, z: p.z, size: high ? .6 : 1 }; }, update(t) {
    age += (t - time) / (hit?.size ?? 1); time = t;
  }, look(eye) {
    for (const p of passes) { at = p.from * 3; p.draw(eye); }
    vertices.needsUpdate = true;
    return visible(eye);
  } };
}
