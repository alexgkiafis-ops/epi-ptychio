/* A board carried in both wings. brace() after the rest of the pose, grip() after strike(), clear() even between poses:
   he runs up to a wall between two of them. Distances on the bird are in its own units.
   Take from a flat pile, or throw from the breast. Neither is another word to send to somebody playing with an older page. */
import * as THREE from 'three';
import { PIGEON_SCALE as S, POSES } from '../config.js';
import { nearby, overlap } from '../engine/physics.js';
import { WING } from './pigeon.js';

const clamp = (x, a, b) => Math.max(a, Math.min(b, x)), RAD = Math.PI / 180;
const at = (row, i) => row[Math.min(row.length - 1, i)];

/* The tie lies down under the board, and he keeps his shoulders square even when his feet kick up.
   Stand the board on the thighs as they come up. The blow throws him back, but he curls round what he has. */
export function brace(q, m, l, elapsed) {
  const d = m.doing;
  if (!l) {
    const i = Math.floor(elapsed * POSES);
    q = { ...q, hips: at([1.13, 1.09, 1, .98, 1.04, 1.05], i), lean: at([-13, -17, -15, -12, -9], i),
      headX: at([-26, -41, -52, -55, -54, -50, -47], i), headY: 0, reach: 1.07, bob: 0, squash: 1,
      twist: 0, roll: 0, shift: 0, tie: 7 };
    const f = at([122, 132, 125, 112, 90, 68, 42, 19, 9, 15], i);
    return { ...q, swing: [f, f], flare: [20, 20] };
  }
  if (!l.arms) return q;
  const peck = d?.name === 'peck';
  q = { ...q, squash: 1, lean: clamp(q.lean * (peck ? .56 : .48), -18, 24),
    twist: q.twist * .48 + clamp(l.x * 64, -6, 6), roll: q.roll * .5, headX: clamp(q.headX, -36, peck ? 24 : 18),
    reach: Math.max(1.19, q.reach), bob: Math.min(.09, q.bob), lap: q.hips < .69 };
  if (d?.name === 'seat') {
    /* On a high saddle he sits back from the pole, one leg on either side. */
    const rides = m.body.under !== undefined;
    q.shift = rides ? -.38 : -.045; q.splay = rides ? 32 : 9;
    q.lean = -4; q.twist = q.roll = 0;
    q.feet = q.feet.map(f => ({ ...f, z: f.z + (rides ? -.36 : .08), y: f.y + .22 }));
  }
  if (d?.name === 'hurt' && d.part === 2 && !d.pose) {
    q.lean = -10; q.splay = 49;
    q.feet = q.feet.map(f => ({ ...f, y: f.y - .38 }));
  }
  if (l.from) {
    const i = l.from.pose;
    Object.assign(q, { hips: at([1.04, .99, .94, .94, .98, 1.04, 1.09, 1.04, 1.05], i),
      lean: at([4, 10, 15, 15, 12, 6, -2, 0, 2], i), headX: at([8, 9, 6, 4, 0, -4, -6, 0], i),
      twist: 0, roll: 0, headY: 0, bob: 0, reach: 1.2, lap: 0, shift: 0, side: 0 });
  } else if (d?.name === 'throw') {
    const i = d.pose;
    Object.assign(q, { hips: at([.89, .73, 1.1], i), lean: at([7, 11, -7], i), headX: at([-4, -10, -24], i),
      twist: 0, roll: 0, headY: 0, bob: 0, reach: 1.08, lap: 0, shift: 0 });
  }
  q.tie = 3 - q.lean * .6;
  return q;
}

/* The inner skin of a wing. Its last feather sweeps back .27, so aiming an imaginary straight tip leaves daylight or
   pushes the feathers through the board. Swing towards the edge, then close the wing until the skin just touches it.
   The triangles on opposite sides have opposite diagonals, so solve for each shoulder independently. */
const rim = new THREE.Box3(), feather = new THREE.Triangle();
function flare(y, z, swing, side, w, h, d) {
  rim.min.set(-2, -h, -d); rim.max.set(w, h, d);
  const c = Math.cos(swing), s = Math.sin(swing), p = WING.pos;
  let low = w < 0 ? -.38 : 0, high = .76;
  for (let i = 0; i < 11; i++) {
    const a = (low + high) / 2, u = Math.cos(a), v = Math.sin(a);
    let touches = false;
    for (let j = 0; j < p.length; j += 9) {
      const t = feather.a, r = feather.b, b = feather.c;
      for (let k = j; k < j + 9; k += 3) {
        const x = p[k] * side, f = x * v + p[k + 1] * u;
        (k === j ? t : k === j + 3 ? r : b).set(x * u - p[k + 1] * v, y + c * f + s * p[k + 2], z - s * f + c * p[k + 2]);
      }
      if (t.x > w && r.x > w && b.x > w || t.z < -d && r.z < -d && b.z < -d || t.z > d && r.z > d && b.z > d) continue;
      if (rim.intersectsTriangle(feather)) { touches = true; break; }
    }
    if (touches) low = a; else high = a;
  }
  return low;
}

const axis = new THREE.Vector3(1, 0, 0), relative = new THREE.Quaternion(), shoulder = new THREE.Vector3();
export function grip(rig, seat, q, m, l) {
  const { hips, torso, wingL, wingR } = rig.joints, i = l.from?.pose, toss = m.doing?.name === 'throw';
  let y = .555 + Math.min(0, q.lean * .012) + clamp(l.y, -.045, .045);
  let z = .79 + clamp(l.z, -.024, .065);
  let pitch = -.15 - q.lean * RAD * .55 + clamp(l.z * .65, -.04, .04), take = 1;
  /* As the lower rim comes in he straightens the board, keeping the top clear of his scarf. */
  pitch += Math.max(0, .79 - z) * 2.6;
  if (q.lap) { y = .46; z = .79; pitch = -.15 - q.lean * RAD * .55; }
  else z += Math.max(0, q.lean - 16) * .0028;
  if (i !== undefined) {
    take = at([.2, .65, 1], i);
    /* From the pile in the world to the breast, clearing the pile before it turns upright. */
    y = at([l.from.y, l.from.y, l.from.y, l.from.y, 1.82, 1.78, 1.68, 1.58, 1.60], i) - q.hips;
    z = at([l.from.z, l.from.z, l.from.z, l.from.z, 1.27, 1.09, .93, .8], i);
    pitch = i < 4 ? -Math.PI / 2 : at([0, 0, 0, 0, -1.49, -1.13, -.57, -.17], i);
  } else if (m.doing?.name === 'seat') {
    y = .245; z = .7; pitch = .015;
  } else if (toss) {
    const j = m.doing.pose;
    y = at([.27, .16, .45], j); z = at([.79, .84, .93], j); pitch = at([-.18, -.28, .04], j);
  }
  /* The seat is at the centre, square to the shoulders. Measure the shoulder in the board's own axes. */
  relative.setFromAxisAngle(axis, pitch);
  if (i !== undefined) {
    relative.setFromAxisAngle(axis, pitch - q.lean * RAD);
    seat.position.set(0, y, z).add(hips.position);
  } else seat.position.set(0, y, z).applyQuaternion(torso.quaternion).add(hips.position);
  seat.quaternion.multiplyQuaternions(torso.quaternion, relative);
  shoulder.copy(wingL.position).applyQuaternion(torso.quaternion).add(hips.position).sub(seat.position).applyQuaternion(relative.copy(seat.quaternion).invert());
  const swing = Math.atan2(-shoulder.z, shoulder.y) + (i !== undefined || toss ? .21 : .035);
  const reach = swing - pitch + (i !== undefined ? q.lean * RAD : 0);
  for (const side of [1, -1]) {
    const angle = flare(shoulder.y, shoulder.z, swing, side, l.w / (2 * S) - wingL.position.x, l.tall / (2 * S), l.depth / (2 * S));
    (side > 0 ? wingL : wingR).rotation.set(-reach * take, 0, side * angle);
  }
}

/* Room for the board. He never turns away from where he goes: before a wall he only hangs back a little, along one he keeps a
   hand's breadth more between them. What a step or a turn asks for may change from one frame to the next, what one sees of it may not:
   it starts before he touches (SOFT), and moves no faster than EASE, slower still on its way back. So a corner may be in a wall
   for a tenth of a second. That is nothing, and a bird that twitches is something.
     board: from his middle to HALF on either side and FRONT ahead, LOW to HIGH over his feet, whatever the legs are doing */
const HALF = .47, FRONT = .715, BACK = .1, LOW = .8, HIGH = 1.24, SOFT = .2, EASE = 2.9, HOME = .8, STILL = .025, MOST = .5, BODY = .3;
const asks = Array.from({ length: 24 }, () => ({ x: 0, z: 0, by: 0 }));

/* The shortest way out of one solid, on his own side of it: { x, z, by } in `out`. Its own edges are tried, and the board's. */
function way(s, bx, bz, sin, cos, out) {
  const mid = (FRONT + BACK) / 2, deep = (FRONT - BACK) / 2, x = bx + sin * mid, z = bz + cos * mid;
  const need = (nx, nz, gap) => {
    const by = HALF * Math.abs(nx * cos - nz * sin) + deep * Math.abs(nx * sin + nz * cos) - gap;
    if (by < out.by) { out.x = nx; out.z = nz; out.by = by; }
  };
  out.by = Infinity;
  let ahead = Infinity, left = Infinity, right = Infinity;
  if (s.edges === undefined) {
    const dx = bx - s.x, dz = bz - s.z, d = Math.hypot(dx, dz) || 1, f = -dx * sin - dz * cos, w = -dx * cos + dz * sin;
    need(dx / d, dz / d, ((x - s.x) * dx + (z - s.z) * dz) / d - s.r);
    ahead = f - s.r; left = w - s.r; right = -w - s.r;
  } else for (const e of s.edges) {
    if ((bx - e.x) * e.nx + (bz - e.z) * e.nz > 0) need(e.nx, e.nz, (x - e.x) * e.nx + (z - e.z) * e.nz);
    const dx = e.x - bx, dz = e.z - bz, f = dx * sin + dz * cos, w = dx * cos - dz * sin;
    ahead = Math.min(ahead, f); left = Math.min(left, w); right = Math.min(right, -w);
  }
  if (out.by === Infinity) return false;   /* he is inside it, as on a stair he falls past: no way is the right one */
  need(-sin, -cos, ahead - mid); need(-cos, sin, left); need(cos, -sin, right);
  return out.by > -SOFT;
}

const free = { x: 0, z: 0 };
function room(m) {
  const b = m.body, sin = Math.sin(m.yaw), cos = Math.cos(m.yaw), y = b.y + m.soft.y;
  let n = 0;
  free.x = free.z = 0;
  const ask = s => {
    const over = Math.min(s.y1 - y - LOW, y + HIGH - s.y0);
    if (over <= 0 || s.air || n === asks.length || !way(s, b.x, b.z, sin, cos, asks[n])) return;
    const { by } = asks[n];
    asks[n++].by = (by < SOFT ? (by + SOFT) ** 2 / (4 * SOFT) : by) * Math.min(1, over * 4);
  };
  for (const s of nearby(m.world, b.x + sin * .4, b.z + cos * .4)) ask(s);
  if (m.also) for (const s of m.also) ask(s);
  /* All of them at once, so that it does not matter which one is first. Between two walls that both push he ends up in the middle. */
  for (let i = 0; i < 9 && n; i++) {
    let x = 0, z = 0, k = 0;
    for (let j = 0; j < n; j++) {
      const a = asks[j], by = a.by - a.x * free.x - a.z * free.z;
      if (by > .001) { x += a.x * by; z += a.z * by; k++; }
    }
    if (!k) break;
    free.x += x / k; free.z += z / k;
  }
  const far = Math.hypot(free.x, free.z);
  if (far > MOST) { free.x *= MOST / far; free.z *= MOST / far; }
  /* But his own back does not go into anything for it. */
  for (let i = 0; i < 2 && n; i++) for (const s of nearby(m.world, b.x + free.x, b.z + free.z)) {
    if (s.y1 <= y + .6 || s.y0 >= y + 1.4) continue;   /* his feet find their own way among the treads */
    const hit = overlap(s, b.x + free.x, b.z + free.z, BODY);
    if (hit) { free.x += hit.nx * hit.depth; free.z += hit.nz * hit.depth; }
  }
}

/** by: { x, z } how far he stands from where his motor is. Every frame, also when the board has just left him: he comes back as gently. */
export function clear(root, m, l, by, dt) {
  const b = m.body, cut = Math.hypot(b.x - by.wasX, b.z - by.wasZ) > .8;
  by.wasX = b.x; by.wasZ = b.z;
  if (l?.arms && !l.from && m.world && m.doing?.name !== 'seat') room(m); else free.x = free.z = 0;
  const dx = free.x - by.x, dz = free.z - by.z, l2 = free.x * free.x + free.z * free.z, home = l2 < by.x * by.x + by.z * by.z;
  const d = Math.hypot(dx, dz), go = Math.max(0, d - (l2 ? STILL : 0));   /* so little is not worth a move: he would tremble on every tread of a stair */
  const k = cut ? 1 : d < .001 ? 0 : Math.min(go * (1 - Math.exp(-dt * (home ? 6 : 24))), (home ? HOME : EASE) * dt) / d;
  by.x += dx * k; by.z += dz * k;
  root.position.x += by.x; root.position.z += by.z;
}
