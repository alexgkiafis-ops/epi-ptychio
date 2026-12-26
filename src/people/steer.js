/* How somebody finds the way across a place: round the desks, through the door, up the stairs, never through a wall and never
   over an edge. No three.js here, so the tests walk it in Node. The ground is the one of src/engine/physics.js, and a way is one
   that a body walks there: up and down ledges of a step (STEP), off a ledge of up to LEDGE, and not a foot further where the
   floor ends deeper than that.
     stand(world, x, z, r, y, h)             → the height of its feet when it comes there from height y. NaN: a wall, or an edge
     free(world, x, z, r, y, h)              can it stand there at all?
     glide(world, ax, az, bx, bz, r, y, h)   → the height it arrives at, walking straight from a (feet at y) to b. NaN: it cannot
     clear(world, ax, az, bx, bz, r, y, h)   is that straight line a way?
     footing(world, x, z, r, y, h)           → the height of the floor to put somebody on who was at height y: the one under it,
                                             and if that is inside something solid, the nearest floor that has room for it
     route(world, from, to, r, o)            → { points: [{ x, y, z }…], whole }. whole: it ends at `to`; otherwise as near as anybody gets
     seek(world, from, to, r, o)             the same route a little at a time, for whoever looks while he walks: a generator, whose last value is what route() returns. A wall may have moved meanwhile
     pace(world, body, dt, gravity)          move() of the physics for somebody who walks: the body goes where the way said it can
   world.dry: nobody goes by himself where the floor is lower than that, because there is water.
   r: radius of the body, h: its height (1.65 if not told), y: 0 if not told.
   to.y: the floor it has to end on, a step more or less, where one is above another. Without it, the one the way comes to.
   o: { y: the feet at the start (from.y if not told), h, cell: size of the squares it thinks in, room: how far round the straight
   line it may look, most: squares }. It is worked out once for each walk, not in every frame. */
import { STEP, body, floorAt, move } from '../engine/physics.js';

/** The deepest ledge somebody steps off without a thought. Anything deeper is an edge. */
export const LEDGE = .5;
/* FOOT: as in move(), a foot is this much narrower than the body. SOLE: what has to be over a floor for a spot to count as one:
   nobody plans to stand on a rim with one side of one foot. FINE: stride of the straight line, RISE: more than this nobody climbs or
   sinks within one square, THIN: a body with no width, to ask what a point is inside of. */
const FOOT = .8, SOLE = .05, TALL = 1.65, FINE = .1, RISE = 1, THIN = .02, SAME = 1e-3, SKY = 1e6;

/* A stair of exactly one STEP is a floor for floorAt() (`<= y + STEP + 1e-6`) and a wall for move() (`<= y + STEP`) whenever the
   sum is rounded down: 1.2 - .2 * 2 is such a stair. So feet are lifted by a hair before each step that move() takes, and it puts
   them down again. Not needed any more once move() allows the same 1e-6. SLICE: the longest step move() takes in one go. */
const HAIR = 1e-6, SLICE = 1 / 120;
export function pace(world, b, dt, gravity) {
  const n = Math.max(1, Math.ceil(dt / SLICE - 1e-6));
  for (let i = 0; i < n; i++) {
    const lift = b.grounded ? HAIR : 0;
    b.y += lift; move(world, b, dt / n, gravity);
    if (!b.grounded) b.y -= lift;
  }
}

const probe = body();
/* What the last stand() ran into cannot be got over by small steps either, from anywhere near. */
let hard = false;
function touch(world, x, z, r, y, h) {
  probe.x = x; probe.z = z; probe.r = r; probe.h = h; probe.y = y + HAIR; probe.ground = y; probe.vx = probe.vy = probe.vz = 0; probe.grounded = true;
  move(world, probe, 0, 0);
  return probe.touching.length;
}

export function stand(world, x, z, r, y = 0, h = TALL) {
  hard = false;
  for (let i = 0; i < 6; i++) {
    if (touch(world, x, z, r, y, h)) { for (const t of probe.touching) if (t.solid.y1 > y + RISE && t.solid.y0 <= y) hard = true; return NaN; }
    const top = probe.ground;
    if (top > y) { y = top; continue; }   /* a step up: and is there room for its head up there? */
    const under = floorAt(world, x, z, SOLE, top);
    if (top < world.dry && y >= world.dry) return NaN;
    if (y - top > LEDGE || top - under > LEDGE) { hard = y - under > LEDGE + RISE; return NaN; }
    return top;
  }
  return NaN;
}

export const free = (world, x, z, r, y, h) => !Number.isNaN(stand(world, x, z, r, y, h));

export function glide(world, ax, az, bx, bz, r, y = 0, h = TALL) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / FINE)), dx = (bx - ax) / n, dz = (bz - az) / n;
  for (let i = 1; i <= n; i++) {
    const to = stand(world, ax + dx * i, az + dz * i, r, y, h);
    if (to === to) { y = to; continue; }
    if (hard) return NaN;
    /* Steep stairs look like a wall to a long stride: the same stretch again, as the feet take it. */
    for (let k = 1; k <= 4 && y === y; k++) y = stand(world, ax + dx * (i - 1 + k / 4), az + dz * (i - 1 + k / 4), r, y, h);
    if (y !== y) return NaN;
  }
  return y;
}

export const clear = (world, ax, az, bx, bz, r, y, h) => !Number.isNaN(glide(world, ax, az, bx, bz, r, y, h));

export function footing(world, x, z, r, y = 0, h = TALL) {
  const foot = r * FOOT, base = world.floor ?? 0;
  if (!touch(world, x, z, THIN, y, h)) return floorAt(world, x, z, foot, y);
  /* inside something: every floor that is there, from the highest down */
  let best = y, gap = Infinity;
  for (let top = floorAt(world, x, z, foot, SKY), i = 0; i < 64; top = floorAt(world, x, z, foot, top - STEP - SAME), i++) {
    if (Math.abs(top - y) < gap && !touch(world, x, z, THIN, top, h)) { best = top; gap = Math.abs(top - y); }
    if (top <= base) break;
  }
  return best;
}

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

export function route(...a) { const way = seek(...a); let r; do r = way.next(); while (!r.done); return r.value; }
export function* seek(world, from, to, r, { y = from.y ?? 0, h = TALL, cell = Math.max(.25, r * .9), room = 6, most = 5000 } = {}) {
  const fits = e => e === e && (to.y === undefined || Math.abs(e - to.y) <= STEP + SAME), straight = glide(world, from.x, from.z, to.x, to.z, r, y, h);
  if (fits(straight)) return { points: [{ x: to.x, y: straight, z: to.z }], whole: true };
  /* squares inside a box round both ends */
  const x0 = Math.min(from.x, to.x) - room, z0 = Math.min(from.z, to.z) - room, W = Math.ceil((Math.abs(to.x - from.x) + 2 * room) / cell) + 1, D = Math.ceil((Math.abs(to.z - from.z) + 2 * room) / cell) + 1;
  const cx = s => x0 + (s % W + .5) * cell, cz = s => z0 + (Math.floor(s / W) + .5) * cell, square = p => Math.floor((p.x - x0) / cell) + Math.floor((p.z - z0) / cell) * W;
  const goal = square(to), gi = goal % W, gk = Math.floor(goal / W);
  const far = s => { const i = Math.abs(s % W - gi), k = Math.abs(Math.floor(s / W) - gk); return (Math.max(i, k) + (Math.SQRT2 - 1) * Math.min(i, k)) * cell; };
  /* A square may be stood on at more than one height, under a bridge and on it. Each is a node of its own. */
  const first = new Int32Array(W * D).fill(-1), at = [], high = [], next = [], cost = [], came = [], shut = [];
  const node = (s, e) => {
    for (let n = first[s]; n >= 0; n = next[n]) if (Math.abs(high[n] - e) < SAME) return n;
    at.push(s); high.push(e); cost.push(Infinity); came.push(-1); shut.push(false); next.push(first[s]);
    return first[s] = at.length - 1;
  };
  /* Where a step from square s, at height e, to the middle of square m ends. On level ground only the middle is asked, and that
     once for the square. Where the floor changes, every stride between the two counts. */
  const asked = new Float64Array(W * D).fill(NaN), got = new Float64Array(W * D), wall = new Uint8Array(W * D);
  const step = (s, m, e) => {
    if (asked[m] !== e) { asked[m] = e; got[m] = stand(world, cx(m), cz(m), r, e, h); wall[m] = +hard; }
    return got[m] === e || wall[m] ? got[m] : glide(world, cx(s), cz(s), cx(m), cz(m), r, e, h);
  };
  const heap = [];
  const push = (n, f) => { let i = heap.length; heap.push([n, f]); while (i) { const up = (i - 1) >> 1; if (heap[up][1] <= f) break; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; const a = i * 2 + 1, b = a + 1; if (a < heap.length && heap[a][1] < heap[m][1]) m = a; if (b < heap.length && heap[b][1] < heap[m][1]) m = b; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
    return top[0];
  };
  const start = node(square(from), y), side = [NaN, NaN, NaN, NaN];
  cost[start] = 0; push(start, far(at[start]));
  let best = start, end = -1, seen = 0;
  while (heap.length && seen < most) {
    const n = pop();
    if (shut[n]) continue;
    yield;
    shut[n] = true; seen++;
    const s = at[n], i = s % W, k = Math.floor(s / W), e = high[n];
    if (far(s) < far(at[best])) best = n;
    if (s === goal && fits(e)) { end = n; break; }
    for (let d = 0; d < 8; d++) {
      const [di, dk, len] = DIRS[d], a = i + di, b = k + dk, inside = a >= 0 && b >= 0 && a < W && b < D;
      /* never out of the box, and never across a corner */
      const up = !inside || d > 3 && (Number.isNaN(side[di > 0 ? 0 : 1]) || Number.isNaN(side[dk > 0 ? 2 : 3])) ? NaN : step(s, a + b * W, e);
      if (d < 4) side[d] = up;
      /* Somebody who is to stand right before a wall: the middle of his square may be too near to it, and the place itself is not. */
      if (up !== up) { if (inside && a + b * W === goal && fits(glide(world, cx(s), cz(s), to.x, to.z, r, e, h))) { end = n; break; } continue; }
      const m = node(a + b * W, up), c = cost[n] + len * cell;
      if (c < cost[m]) { cost[m] = c; came[m] = n; push(m, c + far(at[m])); }
    }
    if (end >= 0) break;
  }
  const cells = [];
  for (let n = end < 0 ? best : end; n !== start; n = came[n]) cells.push({ x: cx(at[n]), y: high[n], z: cz(at[n]) });
  cells.reverse();
  let whole = false;
  if (end >= 0) {
    const last = cells.length ? cells[cells.length - 1] : { x: from.x, y, z: from.z }, e = glide(world, last.x, last.z, to.x, to.z, r, last.y, h);
    if (whole = fits(e)) cells.push({ x: to.x, y: e, z: to.z });
  }
  /* pull the string tight: go straight for the furthest square that can be walked to, and that on its own floor */
  const points = [];
  let here = { x: from.x, y, z: from.z };
  for (let i = 0; i < cells.length;) {
    let j = cells.length - 1;
    while (j > i && !(Math.abs(glide(world, here.x, here.z, cells[j].x, cells[j].z, r, here.y, h) - cells[j].y) < SAME)) { j--; yield; }
    points.push(here = cells[j]); i = j + 1;
  }
  return { points, whole };
}
