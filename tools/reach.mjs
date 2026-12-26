/* Walks and jumps in every direction, from every place already reached, until nothing new is found.
   Runs in Node for the yard, and in the page for rooms, whose modules need a browser. */
import { drive, motor } from '../src/player/motor.js';
import * as yard from '../src/world/layout.js';

const DT = 1 / 60;
/* How finely it looks. room: every half metre. land: a village has a hundred times the ground of a room, so there it takes longer steps. rough: only to stand about, not to find a way out.
   rise: metres in height that make it another place. walk, leap: seconds */
const FINE = { room: { cell: .5, rise: .1, dirs: 12, walk: .16, leap: .5 }, land: { cell: 1.1, rise: 1, dirs: 8, walk: .36, leap: .8 }, rough: { cell: 2.4, rise: 1.5, dirs: 8, walk: .7, leap: 1 } };

function go(world, from, dx, dz, seconds, jump) {
  const m = motor(from.x, from.z);
  Object.assign(m.body, { x: from.x, y: from.y, z: from.z });
  for (let t = 0; t < seconds; t += DT) drive(m, world, { x: dx, z: dz, jump: jump && t === 0 }, DT);
  for (let i = 0; i < 90 && (!m.body.grounded || m.slipping); i++) drive(m, world, { x: 0, z: 0 }, DT);
  return m.body;
}

/** seen: every place, by name. back: from where each was reached. leaks: ways out, which are not followed. Without a world: the yard.
    spawn: where to begin, { x, y, z }, or several of them. fine: 'room', 'land' or 'rough'. taken: where somebody who sets foot there is taken elsewhere: he gets no further, and it is no leak
    most: ground without a wall round it has no end. After so many places it stops, and endless is true */
export function explore({ world = yard.world, spawn = yard.SPAWN, outside = p => yard.outside(p), taken = () => false, fine = 'room', most = Infinity } = {}) {
  const seen = new Map(), back = new Map(), leaks = [], { cell, rise, dirs, walk, leap } = FINE[fine];
  const key = b => `${Math.round(b.x / cell)},${Math.round(b.z / cell)},${Math.round(b.y / rise)}`, WAYS = Array.from({ length: dirs }, (_, i) => [Math.sin(i / dirs * Math.PI * 2), Math.cos(i / dirs * Math.PI * 2)]);
  /* Keep every jump for the escape test. A picture taken later cannot check the floor under
     someone in mid-air, on another actor, or on a raft which has since moved. */
  const fixed = new Set(), record = (k, b) => {
    const p = { x: b.x, y: b.y, z: b.z };
    seen.set(k, p);
    if (b.grounded && b.floor?.tag !== 'actor' && !b.floor?.deck) fixed.add(p);
  };
  const queue = [];
  for (const s of [spawn].flat()) { const b = go(world, { y: 0, ...s }, 0, 0, .1), k = key(b); if (!seen.has(k)) { record(k, b); queue.push(k); } }
  const start = queue[0];
  let at = 0;
  for (; at < queue.length && seen.size < most; at++) {
    const k = queue[at], p = seen.get(k);
    for (const [dx, dz] of WAYS) for (const [t, j] of [[walk, false], [leap, true]]) {
      const b = go(world, p, dx, dz, t, j), n = key(b);
      if (!back.has(n)) back.set(n, new Set());
      back.get(n).add(k);
      if (seen.has(n)) continue;
      record(n, b);
      if (outside(b)) leaks.push([p, b].map(o => [o.x, o.y, o.z].map(v => v.toFixed(1)).join(' ')).join(' → '));
      else if (!taken(b)) queue.push(n);
    }
  }
  return { start, seen, back, leaks, fixed, endless: at < queue.length, places: [...seen.values()].filter(p => !taken(p)) };
}

/** Some of those places, at least `gap` metres apart, in the order given. */
export function spread(places, gap = 1.4) {
  const some = [];
  for (const p of places) if (some.every(q => Math.hypot(p.x - q.x, p.z - q.z) + Math.abs(p.y - q.y) > gap)) some.push({ x: p.x, y: p.y, z: p.z });
  return some;
}
