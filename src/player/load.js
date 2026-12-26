/* What the pigeon carries on its head or between its wings: a weight on a spring. No three.js here, so the tests can shake it.
   It takes up only part of each change in the pigeon's speed at once, so it stays behind when the pigeon starts, goes on
   when it stops, and comes down on the neck a moment after the pigeon has landed.

     burden(w, tall, d, { weight, hold, sink, arms }) → a load, for something w × tall × d metres
     sway(load, m, dt)   once per pose. Afterwards load.x, y, z say where it is, in metres from its resting place
                         (x to the pigeon's left, z ahead), and press and nod what moves.js should do to the neck */
import { PIGEON_SCALE } from '../config.js';

const SPRING = 150, CALM = 11, BEHIND = .3;
/** Radians that a metre of lag tips it over. */
export const TIP = 2.6;

export function burden(w, tall, d, { weight, hold, sink = 0, arms = false } = {}) {
  /* A letter is .15, a stack of plates .4, a desk 1. */
  weight ??= Math.max(.1, Math.min(1, Math.cbrt(w * tall * d) / .8));
  /* The wings are .98 long and start .41 from the middle, in the pigeon's own units: this is how far up they go to reach its sides. */
  const flare = 176 - Math.asin(Math.max(0, Math.min(1, (w / 2 / PIGEON_SCALE - .41) / .98))) * 180 / Math.PI;
  /* It comes down on the head from a hand's width above. */
  return { arms, w, depth: d, weight, hold: hold ?? weight > .3, flare, tall, sink, x: 0, y: arms ? 0 : .12, z: 0, vx: 0, vy: arms ? 0 : -1.2, vz: 0, fx: 0, fy: 0, fz: 0, seen: false, press: 0, nod: 0 };
}

export function sway(l, m, dt) {
  const b = m.body, sin = Math.sin(m.yaw), cos = Math.cos(m.yaw);
  const fx = b.vx * cos - b.vz * sin, fy = b.grounded ? 0 : b.vy, fz = b.vx * sin + b.vz * cos;
  if (l.seen) { l.vx -= (fx - l.fx) * BEHIND; l.vy -= (fy - l.fy) * BEHIND; l.vz -= (fz - l.fz) * BEHIND; }
  /* The board has a lever arm even when he turns on the spot. A restored one starts at rest. */
  if (l.arms) { if (l.seen) l.vx -= .9 * Math.sin(m.yaw - l.yaw); l.yaw = m.yaw; }
  l.fx = fx; l.fy = fy; l.fz = fz; l.seen = true;
  /* Small steps, and no more of them than a quarter of a second needs: a slow computer must not shake it off. */
  const n = Math.max(1, Math.min(16, Math.ceil(dt / .016))), h = Math.min(.25, dt) / n;
  for (let i = 0; i < n; i++) {
    l.vx += (-SPRING * l.x - CALM * l.vx) * h; l.x += l.vx * h;
    l.vy += (-SPRING * l.y - CALM * l.vy) * h; l.y += l.vy * h;
    l.vz += (-SPRING * l.z - CALM * l.vz) * h; l.z += l.vz * h;
  }
  /* Below its place there is only the neck, which gives. The head tips the way the thing has slid. */
  l.press = Math.min(.14, Math.max(0, -l.y) / PIGEON_SCALE);
  l.nod = l.z * 120;
}
