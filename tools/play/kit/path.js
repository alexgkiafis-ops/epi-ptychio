/* Finds the way a player would walk: around whatever is solid, and over something low only when there is no way around.
   It asks the game's own physics where a body fits and where a jump lands, so what it finds can really be walked.
   No browser needed: the page (page.js) and the tests both use it.

   route(world, from, goal, { avoid, most }) →
     { legs: [{ x, z, y, jump? }], length }        the corners of the way. jump: this corner is reached by jumping from the one
                                                   before it, { secs, dx, dz }: after running so long in that direction
     { legs: null, why, nearest, solids }          why: in words. nearest: the closest place that can be reached
   from: { x, y, z }.  goal: { x, z, y?, near } or { x0, x1, z0, z1, near }: anywhere within `near` metres of that point or rectangle.
   enough: where nobody can get right there, so near will do.
   most: squares it looks at before it gives up.   avoid: circles { x, z, r } or rectangles { x, z, w, d } to keep out of,
   such as the way out of a room. One you stand in, or that you want to go to, does not count. */
import { STEP, body, floorAt, move } from '../../../src/engine/physics.js';
import { HEIGHT, drive, motor } from '../../../src/player/motor.js';

const CELL = .2, FINE = .1, DT = 1 / 60, ARM = .3;
/** Squares it looks at before it gives up. A floor without walls round it has no end, and memory does. The yard has about 70000. */
const MOST = 250000;
/** Nor does anybody go so many metres further round for something that is right before him. Without it he looks at a whole country because one square beside a bench is too narrow. */
const ROUND = 60;
/** The highest thing a jump gets on top of. */
export const JUMP = HEIGHT + STEP;
const WAYS = Array.from({ length: 8 }, (_, i) => [Math.round(Math.sin(i * Math.PI / 4)), Math.round(Math.cos(i * Math.PI / 4))]);

/** Metres from x, z to a point { x, z } or a rectangle { x0, x1, z0, z1 }. */
export const gap = (g, x, z) => g.x0 === undefined ? Math.hypot(x - g.x, z - g.z) : Math.hypot(Math.max(g.x0 - x, 0, x - g.x1), Math.max(g.z0 - z, 0, z - g.z1));

/** Something to keep out of, as gap() likes it, with r: how near is too near. A rectangle ends at its edge. */
const zone = a => a.w === undefined ? a : { x0: a.x - a.w / 2, x1: a.x + a.w / 2, z0: a.z - a.d / 2, z1: a.z + a.d / 2, r: .01 };
/** Metres between two of them. */
function apart(a, b) {
  const [p, q] = [a, b].map(g => g.x0 === undefined ? { x0: g.x, x1: g.x, z0: g.z, z1: g.z } : g);
  return Math.hypot(Math.max(p.x0 - q.x1, 0, q.x0 - p.x1), Math.max(p.z0 - q.z1, 0, q.z0 - p.z1));
}

/** Where there is room to stand, at least `slack` metres clear of things. */
export function feet(world, slack = 0, avoid = []) {
  const b = body(0, 0, 0), wide = b.r + slack;
  return {
    /** The height of the floor for somebody who comes to x, z from height y, or null if something is in the way. */
    floor(x, z, y) {
      b.touching.length = 0;
      if (world.slide?.(x, z) || avoid.some(a => gap(a, x, z) < a.r)) return null;
      b.x = x; b.y = b.ground = y; b.z = z; b.r = wide; b.vx = b.vy = b.vz = 0; b.grounded = true;
      move(world, b, DT / 2, 0);
      return b.touching.length ? null : b.ground;
    },
    /** What the last floor() bumped into. */
    get hit() { return b.touching.map(t => t.solid); },
    /** Can you walk straight from a to c without a jump? */
    clear(a, c) {
      const n = Math.ceil(Math.hypot(c.x - a.x, c.z - a.z) / .08);
      let y = a.y;
      for (let i = 1; i <= n; i++) { y = this.floor(a.x + (c.x - a.x) * i / n, a.z + (c.z - a.z) * i / n, y); if (y === null) return false; }
      return Math.abs(y - c.y) < .05;
    }
  };
}

/** Runs towards dx, dz for `secs`, jumps, and lands. Null if it slips or ends up where it was. */
function leap(world, from, dx, dz, secs) {
  const m = motor(from.x, from.z, Math.atan2(dx, dz)), b = m.body, run = Math.round(secs / DT);
  Object.assign(b, { y: from.y, ground: from.y });
  for (let i = 0; i < run + 75; i++) {
    drive(m, world, { x: dx, z: dz, jump: i === run }, DT);
    if (i > run + 3 && b.grounded) break;
  }
  for (let i = 0; i < 10; i++) drive(m, world, { x: 0, z: 0 }, DT);
  return m.slipping || !b.grounded || Math.hypot(b.x - from.x, b.z - from.z) + Math.abs(b.y - from.y) < .3 ? null : { x: b.x, y: b.y, z: b.z };
}

/* A heap: the smallest f comes out first. */
const heap = () => {
  const a = [], less = (i, j) => a[i].f < a[j].f, swap = (i, j) => { [a[i], a[j]] = [a[j], a[i]]; };
  return {
    get size() { return a.length; },
    push(n) { let i = a.push(n) - 1; while (i && less(i, i - 1 >> 1)) { swap(i, i - 1 >> 1); i = i - 1 >> 1; } },
    pop() {
      const top = a[0], last = a.pop();
      if (!a.length) return top;
      a[0] = last;
      for (let i = 0; ;) {
        let k = i;
        for (const l of [2 * i + 1, 2 * i + 2]) if (l < a.length && less(l, k)) k = l;
        if (k === i) return top;
        swap(i, k); i = k;
      }
    }
  };
};

/* Places are remembered by square and height. All squares are FINE; the first look around uses every other one. */
const cells = v => Math.round(v / FINE), id = (i, k, y) => ((i + 8192) * 16384 + k + 8192) * 512 + Math.round(y * 20) + 40;

/** Could anybody stand anywhere near the goal, at any height? If not, there is no point in looking for a way. */
function room(world, goal, f) {
  const { x0 = goal.x, x1 = goal.x, z0 = goal.z, z1 = goal.z, near } = goal, step = Math.max(.05, near / 4);
  for (let x = x0 - near; x <= x1 + near + 1e-6; x += step) for (let z = z0 - near; z <= z1 + near + 1e-6; z += step) {
    if (gap(goal, x, z) > near) continue;
    for (const y of new Set([0, ...world.solids.filter(s => x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1).map(s => s.y1)])) if (f.floor(x, z, y) !== null) return true;
  }
  return false;
}

export function route(world, from, goal, { avoid = [], most = MOST } = {}) {
  const odd = world.solids.find(s => !s.edges && !Number.isFinite(s.r) || !Number.isFinite(s.y1));
  if (odd) return { legs: null, why: `the solid «${odd.id ?? odd.tag ?? JSON.stringify(odd).slice(0, 80)}» has no shape: make it with box(), turned(), circle() or poly() of src/engine/physics.js`, nearest: null, solids: [odd] };
  goal = { near: .15, ...goal };
  avoid = avoid.map(zone).filter(a => apart(goal, a) > a.r + goal.near && gap(a, from.x, from.z) > a.r);
  const roomy = feet(world, .03, avoid), tight = feet(world, .004, avoid), places = new Map();
  let open = heap(), best = null, f = roomy;
  const direct = gap(goal, from.x, from.z);
  const there = n => gap(goal, n.x, n.z) <= goal.near && (goal.y === undefined || Math.abs(n.y - goal.y) < .25);
  const reach = (i, k, y, cost, back, jump) => {
    if (!Number.isFinite(cost)) return;   /* a body that fell through a hole in the arithmetic */
    const key = id(i, k, y), old = places.get(key);
    if (old && old.cost <= cost + 1e-9) return;
    const x = i * FINE, z = k * FINE, away = gap(goal, x, z);
    if (away + Math.hypot(x - from.x, z - from.z) > direct + ROUND) return;
    const n = { i, k, x, z, y, cost, back, jump, away, f: cost + Math.max(0, away - goal.near), done: false, edge: old?.edge ?? false };
    places.set(key, n); open.push(n);
    if (!best || away < best.away - 1e-6) best = n;
  };
  /** Walk on from every open place. step: squares at a time. */
  const spread = (step, more) => {
    while (open.size && places.size < most) {
      const n = open.pop();
      if (n.done || places.get(id(n.i, n.k, n.y)) !== n) continue;
      n.done = true;
      if (there(n)) return n;
      for (const [a, c] of WAYS) {
        const i = n.i + a * step, k = n.k + c * step;
        if (step === 1 && known(i, k, n.y)) continue;
        const y = f.floor(i * FINE, k * FINE, n.y);
        if (y === null || y < n.y - STEP) n.edge = true;
        if (y !== null) reach(i, k, y, n.cost + Math.hypot(a, c) * step * FINE, n);
      }
      more?.(n);
    }
    return null;
  };
  /** Is this fine square in the middle of large ones that were already walked? */
  const known = (i, k, y) => {
    for (const a of i % 2 ? [i - 1, i + 1] : [i]) for (const c of k % 2 ? [k - 1, k + 1] : [k]) if (!places.has(id(a, c, y))) return false;
    return true;
  };
  /** Jumps worth trying from here: something low or an edge is right ahead, and there is a new place to land. */
  const leaps = n => {
    if (!n.edge) return;
    for (const [a, c] of WAYS) {
      const d = Math.hypot(a, c), dx = a / d, dz = c / d, y = f.floor(n.x + a * CELL, n.z + c * CELL, n.y);
      if (y === null ? !f.hit.length || f.hit.some(s => s.y1 > n.y + JUMP) : y >= n.y - STEP) continue;
      let fresh = false;
      for (let s = .4; s < 2.6 && !fresh; s += .2) { const i = 2 * Math.round((n.x + dx * s) / CELL), k = 2 * Math.round((n.z + dz * s) / CELL), to = f.floor(i * FINE, k * FINE, n.y + HEIGHT); fresh = to !== null && !places.has(id(i, k, to)); }
      if (fresh) for (const secs of [0, .2]) {
        const to = leap(world, n, dx, dz, secs), i = to && 2 * Math.round(to.x / CELL), k = to && 2 * Math.round(to.z / CELL), y = to && f.floor(i * FINE, k * FINE, to.y);
        if (to && y !== null && Math.abs(y - to.y) < .1) reach(i, k, y, n.cost + Math.hypot(to.x - n.x, to.z - n.z) + 3, n, { secs, dx, dz });
      }
    }
  };
  const again = () => { open = heap(); for (const n of places.values()) if (n.edge) { n.done = false; open.push(n); } };

  /* Start from the free squares next to the feet: the body itself may be leaning on something. */
  for (f of [roomy, tight]) for (let ring = 0; ring < 5 && !open.size; ring++) for (let a = -ring; a <= ring; a++) for (let c = -ring; c <= ring; c++) {
    if (Math.max(Math.abs(a), Math.abs(c)) !== ring) continue;
    const i = f === roomy ? 2 * Math.round(from.x / CELL) + 2 * a : cells(from.x) + a, k = f === roomy ? 2 * Math.round(from.z / CELL) + 2 * c : cells(from.z) + c;
    const y = f.floor(i * FINE, k * FINE, from.y), d = Math.hypot(i * FINE - from.x, k * FINE - from.z);
    if (y !== null && Math.abs(y - from.y) < .3 && d < .5) reach(i, k, y, d, null);
  }
  /* First as most people walk, then through the narrow gaps, then with jumps. */
  f = roomy;
  let end = spread(2);
  if (!end && room(world, goal, tight)) {
    f = tight; again();
    end = spread(1);
    if (!end) { again(); end = spread(2, leaps); }
  }
  if (!end && best && best.away <= goal.enough) end = best;
  if (!end && places.size >= most) return { legs: null, why: `looked at ${most} squares without finding a way: is there a wall round this place, or can you walk away for ever?`, nearest: { x: r1(best.x), z: r1(best.z), away: r1(best.away) }, solids: reasons(world, best, goal, tight).solids ?? [] };   /* solids: in an open field too it may be somebody who stands there */
  if (!end) return { legs: null, ...reasons(world, best, goal, tight) };
  const legs = corners(end, f, from, goal);
  let length = 0;
  legs.reduce((a, b) => { length += Math.hypot(b.x - a.x, b.z - a.z); return b; }, from);
  return { legs, length };
}

/** The same, but at arm's length from the way out of the place if that can be: at full speed a corner takes a hand or two to turn.
    out: the exit of the place (docs/engine.md). avoid: circles that did not work before. */
export function away(world, from, goal, out, avoid = []) {
  if (!out) return route(world, from, goal, { avoid });
  const wide = { ...out, ...(out.w === undefined ? { r: out.r + ARM } : { w: out.w + 2 * ARM, d: out.d + 2 * ARM }) }, way = route(world, from, goal, { avoid: [wide, out, ...avoid] });
  return way.legs ? way : route(world, from, goal, { avoid: [out, ...avoid] });
}
/** Does somebody who goes to this point mean to leave the place? */
export const leads = (goal, out) => !!out && apart(goal, zone(out)) <= zone(out).r + (goal.near ?? .15);

/** From a chain of squares to the few corners between them. */
function corners(end, f, from, goal) {
  const chain = [], legs = [];
  for (let n = end; n; n = n.back) chain.unshift(n);
  /* The last step: exactly where they asked, if there is room. */
  if (goal.x0 === undefined) {
    const y = f.floor(goal.x, goal.z, end.y), last = { x: goal.x, z: goal.z, y };
    if (y !== null && f.clear(end, last)) chain.push(last);
  }
  let here = from;
  for (let i = 0; i < chain.length;) {
    let k = i;
    /* As far along the chain as you can see. The corner before a jump is never skipped. */
    if (!chain[i].jump) while (k + 1 < chain.length && !chain[k + 1].jump && f.clear(here, chain[k + 1])) k++;
    const { x, z, y, jump } = here = chain[k];
    legs.push(jump ? { x, z, y, jump } : { x, z, y });
    i = k + 1;
  }
  return legs;
}

const r1 = v => +v.toFixed(1);
/** A solid in words: its tag, where it is and how high. */
export const name = s => `«${s.id ?? s.tag ?? 'something without a tag'}» (x ${r1(s.x0)} to ${r1(s.x1)}, z ${r1(s.z0)} to ${r1(s.z1)}, ${s.y0 > .05 ? `from ${r1(s.y0)} to ` : ''}${r1(s.y1)} m high)`;

/** What stands between the closest place and the goal. */
function reasons(world, best, goal, f) {
  if (!best) return { why: 'there is no room to stand even where it starts', nearest: null, solids: [] };
  const cx = goal.x ?? Math.max(goal.x0, Math.min(goal.x1, best.x)), cz = goal.z ?? Math.max(goal.z0, Math.min(goal.z1, best.z));
  const n = Math.max(1, Math.ceil(Math.hypot(cx - best.x, cz - best.z) / .05)), nearest = { x: r1(best.x), z: r1(best.z), away: r1(best.away) };
  let solids = [], slippery = false;
  for (let i = 1, y = best.y; i <= n && !solids.length && !slippery; i++) {
    const x = best.x + (cx - best.x) * i / n, z = best.z + (cz - best.z) * i / n, to = f.floor(x, z, y);
    if (to === null) { solids = f.hit; slippery = !!world.slide?.(x, z); } else y = to;
  }
  const low = solids.length && solids.every(s => s.y1 <= best.y + JUMP);
  const what = slippery ? 'the floor there is slippery and carries you back' : solids.length ? `${solids.map(name).join(' and ')} ${solids.length > 1 ? 'are' : 'is'} in the way${low ? ', low, but no jump gets over it' : ''}` : 'nothing solid stands on the straight line, so look further around';
  return { why: `the closest place that can be reached is ${nearest.x}, ${nearest.z}, still ${nearest.away} m away: ${what}`, nearest, solids };
}
