/* Walks and jumps in every direction, from every place already reached, until nothing new is found.
   Runs in Node for the yard, and in the page for rooms, whose modules need a browser. */
import { drive, motor } from '../src/player/motor.js';
import * as yard from '../src/world/layout.js';

const CELL = .5, DT = 1 / 60;
const key = b => `${Math.round(b.x / CELL)},${Math.round(b.z / CELL)},${Math.round(b.y * 10)}`;
const DIRS = Array.from({ length: 12 }, (_, i) => [Math.sin(i / 12 * Math.PI * 2), Math.cos(i / 12 * Math.PI * 2)]);

function go(world, from, dx, dz, seconds, jump) {
  const m = motor(from.x, from.z);
  Object.assign(m.body, { x: from.x, y: from.y, z: from.z });
  for (let t = 0; t < seconds; t += DT) drive(m, world, { x: dx, z: dz, jump: jump && t === 0 }, DT);
  for (let i = 0; i < 90 && (!m.body.grounded || m.slipping); i++) drive(m, world, { x: 0, z: 0 }, DT);
  return m.body;
}

/* Past the line of the walls you may only be in the doorway of K25, in the arcade, and in the strip before the stacked desks.
   Anywhere else there is inside a wall. */
const { DOORS, EAST, NORTH, SOUTH, STOA, WEST } = yard, open = DOORS.find(d => d.open);
const outsideYard = p => p.x < WEST || p.x > 21 || p.z > SOUTH || p.y < -.01 || p.y > 2
  || (p.z < NORTH && (p.z < NORTH - 1 || Math.abs(p.x - open.x) > open.w / 2)) || (p.x > EAST && p.z < STOA.z0) || (p.x > EAST + 1 && p.z > STOA.z1);

/** seen: every place, by name. back: from where each was reached. leaks: ways out, which are not followed. */
export function explore({ world = yard.world, spawn = yard.SPAWN, outside = outsideYard } = {}) {
  const seen = new Map(), back = new Map(), leaks = [];
  const b0 = go(world, { y: 0, ...spawn }, 0, 0, .1), start = key(b0), queue = [start];
  seen.set(start, { x: b0.x, y: b0.y, z: b0.z });
  while (queue.length) {
    const k = queue.pop(), p = seen.get(k);
    for (const [dx, dz] of DIRS) for (const [t, j] of [[.16, false], [.5, true]]) {
      const b = go(world, p, dx, dz, t, j), n = key(b);
      if (!back.has(n)) back.set(n, new Set());
      back.get(n).add(k);
      if (seen.has(n)) continue;
      seen.set(n, { x: b.x, y: b.y, z: b.z });
      if (outside(b)) leaks.push([p, b].map(o => [o.x, o.y, o.z].map(v => v.toFixed(1)).join(' ')).join(' → '));
      else queue.push(n);
    }
  }
  return { start, seen, back, leaks, places: [...seen.values()] };
}

/** Some of those places, at least `gap` metres apart, in the order given. */
export function spread(places, gap = 1.4) {
  const some = [];
  for (const p of places) if (some.every(q => Math.hypot(p.x - q.x, p.z - q.z) + Math.abs(p.y - q.y) > gap)) some.push({ x: p.x, y: p.y, z: p.z });
  return some;
}
