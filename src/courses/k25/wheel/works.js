/* Oak, iron and stone. The paddles swing on pins. Their bottoms are the moving floors of ride.js.
   Each length of water has just one set of corners, shared with both sides of its channel. */
import * as THREE from 'three';
import { detail } from '../../../engine/pace.js';
import { block, loft, pose } from '../../../engine/shapes.js';
import { batch } from '../../../engine/batch.js';
import { join } from '../../../world/kit.js';
import { bake } from '../plain/look.js';
import { BOARD, DECK, GAP, LEVEL, SLIDE, MOUTH, SPANS, WHEEL, flume, here, mix, sections } from '../land/far/mill.js';
import { TREADS, across, end, lip, run, start, trough } from './ride.js';

const iron = '#3a2932', oak = '#875035', warm = '#c87c44', gold = '#ffc44d';
/* Draw the broad faces first. From the hill one sees the rings and the pans of the buckets,
   but the thickness of a spoke and the little bright nails would be a row of twinkling dots. */
function broad(g, keep) {
  const pos = g.attributes.position, wide = [], fine = [], a = new THREE.Vector3(), b = a.clone(), c = a.clone();
  const index = g.index.array;
  for (let i = 0; i < index.length; i += 3) {
    a.fromBufferAttribute(pos, index[i]); b.fromBufferAttribute(pos, index[i + 1]); c.fromBufferAttribute(pos, index[i + 2]);
    const n = b.sub(a).cross(c.sub(a));
    (keep(n) ? wide : fine).push(index[i], index[i + 1], index[i + 2]);
  }
  index.set(wide); index.set(fine, wide.length);
  return near => g.setDrawRange(0, near ? index.length : wide.length);
}

export function wheel({ scene, mat, b, ride }) {
  const rim = batch(bake), paint = mat.plain.clone(), tray = batch(bake), axle = new THREE.Group();
  scene.add(axle); axle.position.y = WHEEL.y; axle.rotation.order = 'YXZ'; axle.rotation.y = WHEEL.yaw;
  const plank = (s, tint, at) => rim.add(s, paint, { tint, at });
  for (let i = 0; i < WHEEL.count; i++) {
    const a = i * GAP, d = (a + GAP / 2), spoke = pose(0, 0, 0, 0, 1, 0, a);
    for (const sign of [-1, 1]) {
      /* Leave room between the pans and the landing rail. Stop the spokes inside the nave. */
      const v = sign * 1.07;
      plank(block(-.22, .22, -11.55, -1.5, v - .052, v + .052, { skip: 'yY' }), oak, spoke);
      for (const [r, w, tint] of [[11.7, .58, oak], [8.6, .39, warm]]) {
        /* Mitre both ends along the spoke. Square ends lap at every inner corner. */
        const h = Math.tan(GAP / 2) * r, board = block(-h, h, -r, w - r, v - .08, v + .08, { skip: 'xX' });
        for (let j = 0; j < board.pos.length; j += 3) board.pos[j] *= -board.pos[j + 1] / r;
        plank(board, tint, pose(0, 0, 0, 0, 1, 0, d));
      }
      plank(block(-.28, .28, -11.57, -11, v - .1, v + .1, { skip: 'xXyY' }), gold, spoke);
    }
  }
  for (const [r, w, tint] of [[1.82, 1.54, oak], [1.32, 1.72, warm], [.79, 3.64, iron], [.64, 3.83, gold]]) plank(loft([[-w, r], [w, r]], 10, true), tint, pose(0, 0, 0, 0, 1, Math.PI / 2));
  /* It stays solid, however near the lens is: a beam that breaks into dots is worse than one that is in the way («the wheel becomes transparent a bit cause of camera», the user,
     26/12/2026). The lens keeps out of the wood instead (lens.js). */
  const rings = rim.build(); axle.add(rings); rings.children[0].name = 'the wheel';
  const spokes = broad(rings.children[0].geometry, n => Math.abs(n.z) > .45 || n.length() > 5);
  const slat = (s, tint) => tray.add(s, paint, { tint });
  slat(block(-1.5, 1.5, -.28, .02, -.9, .9, { skip: 'xXzZ' }), warm);
  slat(block(-1.4, 1.4, .02, .07, -.76, .76, { skip: 'yxXzZ' }), '#70bdba');
  for (const s of [-1, 1]) {
    const x = s * 1.46;
    slat(block(x - .08, x + .08, 0, .47, -.95, .95, { skip: 'y' }), oak);
    slat(block(-1.52, 1.52, -.24, .17, s * .89 - .065, s * .89 + .065, { skip: 'yYxX' }), iron);
    slat(block(-1.52, 1.52, .17, .24, s * .89 - .075, s * .89 + .075, { skip: 'yxX' }), gold);
  }
  const buckets = new THREE.InstancedMesh(tray.build().children[0].geometry, paint, WHEEL.count);
  const pans = broad(buckets.geometry, n => n.length() > .82);
  buckets.name = 'fifteen buckets'; buckets.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, WHEEL.y, 0), 14); scene.add(buckets);
  const wood = (s, at = pose(0, 0, 0, WHEEL.yaw), tint = '#ffdda3', line = true) => b.add(s, mat.plank, { tint, at, line });
  for (const sign of [-1, 1]) {
    for (const s of [-1, 1]) wood(block(-.42, .42, -7.5, 7.5, -.45 + .02 * s, .45 + .02 * s), pose(...xyz(2.55 * s, 5.85, 3.15 * sign), WHEEL.yaw, 1, 0, s * .39), '#b7a09c');
    wood(block(-4, 4, 4.25, 4.72, 3.16 * sign - .55, 3.16 * sign + .55));
  }
  for (const [v, h] of TREADS) wood(block(BOARD - 1.55, BOARD + 1.55, .4, h, v - .46, v, { skip: 'yz' }), undefined, '#ffefc3', false);
  wood(block(BOARD - 1.55, BOARD + 1.55, 2.27, DECK, 4, 14.4, { skip: 'zZ' }));
  wood(block(-11.5, -3.4, 2.27, DECK, 1.2, 4));
  const rail = [];
  for (const s of [-1, 1]) {
    const u = BOARD + s * 1.5;
    for (const z of [4, 9.2, 14.4]) rail.push(block(u - .14, u + .14, -.4, 3.42, z - .14, z + .14));
    rail.push(block(u - .09, u + .09, 3.16, 3.33, 4, 14.4));
    rail.push(block(s < 0 ? -11.5 : u, s < 0 ? u : -3.4, 3.16, 3.33, 1.24, 1.43));
    for (const x of [u, s < 0 ? -11.4 : -3.5]) rail.push(block(x - .12, x + .12, -.3, 3.42, 1.21, 1.46));
  }
  wood(join(...rail));
  wood(block(1.55, 2.45, -.3, flume(2) - .3, -4.85, -3.95));
  /* And a second one under its upper end, tied to the first: that stretch stuck out over nothing («the slide thing ending mid air there looks off», the user, 26/12/2026). */
  wood(block(-1.95, -1.25, -.3, flume(-1.6) - .6, -4.75, -4.05));
  for (const y of [6.4, 13.6]) wood(block(-1.4, 1.7, y, y + .4, -4.6, -4.2));
  for (const s of [-1, 1]) wood(block(-.15, .15, -2.75, 2.75, -.12, .12), pose(...xyz(.15, 16.7, -4.4 + s * .14), WHEEL.yaw, 1, 0, s * .5));
  /* The board that shuts the upper end of the channel. */
  wood(block(MOUTH - .12, MOUTH + .02, flume(MOUTH) - .68, flume(MOUTH) + .54, -5.79, -3.01));
  function spin() {
    axle.rotation.z = -ride.angle;
    ride.buckets.forEach(({ x, y, z, a }, i) => {
      const tip = Math.max(0, 1 - Math.abs(a - 3.39) / .37);
      buckets.setMatrixAt(i, pose(x, y, z, WHEEL.yaw, 1, -tip * .78));
    });
    buckets.instanceMatrix.needsUpdate = true;
  }
  return { spin, look(eye) {
    /* Even across the valley, looking along a spoke shows both of its edges. */
    const near = eye.whole || Math.hypot(eye.x, eye.z) < 84 * detail.reach;
    spokes(near); pans(near);
  } };
}
function xyz(u, y, v) { const [x, z] = here(u, v); return [x, y, z]; }

export function aqueduct({ b, mat, quad }) {
  const slide = sections(SLIDE);
  for (const path of [trough, slide]) for (let i = 1; i < path.length; i++) {
    const p = path[i - 1], q = path[i], stone = path === slide || i === path.length - 1, width = path === slide ? 1.32 : 1.1;
    const side = (a, h, c, k, m = stone ? 'stone' : 'plank', tint) => quad(p.at(a, h), lip(q, a, h), lip(q, c, k), p.at(c, k), m, tint);
    quad(p.at(width, .09), q.at(width, .09), q.at(-width, .09), p.at(-width, .09), 'water', '#b9ffff');
    const w = width + .25;
    side(-w, -.64, w, -.64);
    for (const s of [-1, 1]) {
      side(s * w, s > 0 ? -.64 : .5, s * w, s > 0 ? .5 : -.64);
      side(s * width, s > 0 ? .5 : .08, s * width, s > 0 ? .08 : .5);
      side(s > 0 ? w : -width, .5, s > 0 ? width : -w, .5, stone ? 'flag' : 'plank');
    }
  }
  const step = run / SPANS, half = 1.2, r = step / 2 - half;
  const point = (t, y, w) => { const [x, z] = across(t, w); return [x, y, z]; };
  /* The arches are level and the channel is not: the wall over them reaches a finger's breadth up into its floor all the way. */
  const under = t => mix(start.y, end.y, t / run) - .58;
  for (let i = 0; i <= SPANS; i++) {
    const t = step * i, [x, z] = across(t), at = pose(x, 0, z, end.yaw);
    b.add(block(-1.1, 1.1, -.6, under(t), -half, half, { size: 2, skip: 'yY' }), mat.stone, { at, line: true });
    b.add(block(-1.29, 1.29, 13.55, 14.13, -1.37, 1.37), mat.flag, { at, line: true });
    if (i === SPANS) break;
    const arch = j => [t + step / 2 - Math.cos(j * Math.PI / 8) * r, 14.1 + Math.sin(j * Math.PI / 8) * r];
    for (let j = 0; j < 8; j++) {
      const [a, h] = arch(j), [c, k] = arch(j + 1);
      for (const s of [-1, 1]) {
        const A = point(a, h, s * 1.1), B = point(c, k, s * 1.1), C = point(c, under(c), s * 1.1), D = point(a, under(a), s * 1.1);
        quad(...(s === 1 ? [A, B, C, D] : [B, A, D, C]), 'stone');
      }
      quad(point(a, h, -1.1), point(c, k, -1.1), point(c, k, 1.1), point(a, h, 1.1), 'stone');
    }
  }
  b.add(block(85, 97, 19.7, LEVEL + .02, -14, -3, { size: 2 }), mat.flag, { line: true });
}
