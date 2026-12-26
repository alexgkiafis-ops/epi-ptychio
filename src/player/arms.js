/* A board carried in both wings. brace() after the rest of the pose, grip() after strike(), clear() even between poses:
   a step or a turn of the motor might have put a corner through a wall. Distances on the bird are in its own units.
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
export function grip(rig, seat, q, m, l, narrow = false) {
  l.narrow = narrow;
  const { hips, torso, wingL, wingR } = rig.joints, i = l.from?.pose, toss = m.doing?.name === 'throw';
  let y = .555 + Math.min(0, q.lean * .012) + clamp(l.y, -.045, .045);
  let z = .79 + clamp(l.z, -.024, .065) - .027 * l.tight;
  let pitch = -.15 - q.lean * RAD * .55 + clamp(l.z * .65, -.04, .04), take = 1;
  /* As the lower rim comes in he straightens the board, keeping the top clear of his scarf. */
  pitch += Math.max(0, .79 - z) * 2.6;
  if (q.lap) { y = .46; z = .79; pitch = -.15 - q.lean * RAD * .55; }
  else z += Math.max(0, q.lean - 16) * .0028;
  if (narrow) {
    /* In a passage barely as wide as his shoulders hold the board by the two long edges. */
    y = .2 + Math.min(0, q.lean * .0045); z = .805; pitch = -.09;
  } else if (i !== undefined) {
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
  if (narrow) seat.rotateZ(Math.PI / 2);
  const w = narrow ? l.tall : l.w, h = narrow ? l.w : l.tall;
  const swing = Math.atan2(-shoulder.z, shoulder.y) + (i !== undefined || toss ? .21 : .035);
  const reach = swing - pitch + (i !== undefined ? q.lean * RAD : 0);
  l.tips ??= [new THREE.Vector3(), new THREE.Vector3()];
  for (const side of [1, -1]) {
    const angle = flare(shoulder.y, shoulder.z, swing, side, w / (2 * S) - wingL.position.x, h / (2 * S), l.depth / (2 * S));
    const wing = side > 0 ? wingL : wingR, tip = l.tips[side > 0 ? 0 : 1];
    wing.rotation.set(-reach * take, 0, side * angle);
    /* The pointed feather wraps past the edge. Save its reach for the wall as well. */
    tip.set(0, -.98, -.27).applyQuaternion(wing.quaternion).add(wing.position).applyQuaternion(torso.quaternion)
      .add(hips.position).sub(seat.position).multiplyScalar(S);
  }
}

/* Each nearby solid has a tangent facing the player. Keep the whole box this side of it: half the projection
   of each of its three axes on the normal adds up to the distance the furthest corner reaches. This also sees
   a thin post between the corners and people, through whom the camera (cast) can pass. */
const centre = new THREE.Vector3(), turn = new THREE.Matrix4(), board = new THREE.Matrix4();
const left = new THREE.Vector3(), right = new THREE.Vector3();
function fit(root, seat, m, l, dx, dz, outside) {
  const pos = root.position, { w, tall, depth } = l, e = turn.makeRotationFromQuaternion(root.quaternion).elements;
  centre.copy(seat.position).multiplyScalar(S).applyMatrix4(turn);
  left.copy(l.tips[0]).applyMatrix4(turn); right.copy(l.tips[1]).applyMatrix4(turn);
  turn.multiply(board);
  const y = pos.y + centre.y, high = (w * Math.abs(e[1]) + tall * Math.abs(e[5]) + depth * Math.abs(e[9])) / 2;
  /* A second wall may take some of the first one's room. Query the grid again at the corrected centre. */
  for (let n = 0; n < 8; n++) {
    const x = pos.x + centre.x + dx, z = pos.z + centre.z + dz, near = nearby(m.world, x, z);
    let moved = false;
    for (let i = 0; i < near.length + (m.also?.length ?? 0); i++) {
      const s = i < near.length ? near[i] : m.also[i - near.length];
      if (s.y1 <= y - high || s.y0 >= y + high) continue;
      const hit = outside ? overlap(s, x, z, .55) : overlap(s, m.body.x, m.body.z, 1.6);
      if (!hit) continue;
      const { nx, nz } = hit;
      const span = (w * Math.abs(nx * e[0] + nz * e[2]) + tall * Math.abs(nx * e[4] + nz * e[6]) + depth * Math.abs(nx * e[8] + nz * e[10])) / 2;
      const gap = outside ? .55 : 1.6 + nx * (x - m.body.x) + nz * (z - m.body.z);
      /* In a squeeze the board has priority. Otherwise leave room for the last feather too. */
      const room = outside ? span : Math.max(span, -nx * left.x - nz * left.z + .025, -nx * right.x - nz * right.z + .025);
      const by = hit.depth + room - gap + .018;
      if (by > .0001) {
        dx += nx * by; dz += nz * by; moved = true;
        break;
      }
    }
    if (!moved) { l.dx = dx; l.dz = dz; return true; }
  }
  return false;
}

/* A step back from a door jamb must not put him through the other jamb. */
function blocked(m, l) {
  const b = m.body, x = b.x + l.dx, z = b.z + l.dz;
  for (const s of nearby(m.world, x, z)) {
    if (s.y1 > b.y + .2 && s.y0 < b.y + 1.4 && overlap(s, x, z, .29)) return true;
  }
  return false;
}

export function clear(rig, seat, q, m, l, dt) {
  if (!m.world) return;
  const { root } = rig, fade = Math.exp(-dt * 13);
  board.makeRotationFromQuaternion(seat.quaternion);
  /* Give way at once, come forward more gently. */
  root.rotation.y += l.aside * fade;
  const fits = fit(root, seat, m, l, l.dx * fade, l.dz * fade, false);
  if (!fits || Math.hypot(l.dx, l.dz) > .58 || (l.dx || l.dz) && blocked(m, l)) {
    let best = fits ? Math.hypot(l.dx, l.dz) + .6 : Infinity, dx = l.dx, dz = l.dz, angle = root.rotation.y, narrow = l.narrow;
    /* A smaller turn can call for a much longer step. Prefer staying near his feet. On falling under a flight
       of stairs he can already be between the treads. Then start outside them and come back to the nearest edge. */
    function tryTurns(step) {
      for (let i = 0; i < 24; i++) {
        const by = (i % 2 ? i + 1 : -i) * Math.PI / 24;
        const cost = Math.abs(by) * .14 + (l.narrow ? .1 : 0);
        if (cost > best) break;
        root.rotation.y = m.yaw + by;
        if (!fit(root, seat, m, l, step * Math.sin(root.rotation.y), step * Math.cos(root.rotation.y), true)) continue;
        const score = Math.hypot(l.dx, l.dz) + cost + (blocked(m, l) ? .55 : 0);
        if (score < best) { best = score; dx = l.dx; dz = l.dz; angle = root.rotation.y; narrow = l.narrow; }
      }
    }
    tryTurns(0);
    if (best > .54 && !l.narrow && !q.lap && m.doing?.name !== 'throw') {
      grip(rig, seat, q, m, l, true);
      board.makeRotationFromQuaternion(seat.quaternion);
      tryTurns(0);
    }
    for (let step = .6; step < 2 && best === Infinity; step += .6) tryTurns(step);
    if (narrow !== l.narrow) grip(rig, seat, q, m, l, narrow);
    root.rotation.y = angle; l.dx = dx; l.dz = dz;
  }
  l.aside = root.rotation.y - m.yaw;
  l.tight = Math.min(1, Math.hypot(l.dx, l.dz) * 5);
  root.position.x += l.dx; root.position.z += l.dz;
}
