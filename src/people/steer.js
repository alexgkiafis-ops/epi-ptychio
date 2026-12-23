/* How somebody finds the way across a place: round the desks, through the door, never through a wall.
   No three.js here, so the tests walk it in Node. The ground is the one of src/engine/physics.js.
     free(world, x, z, r, y)        can a body of radius r stand there? Ledges up to a step high are floor, not walls
     route(world, from, to, r, o)   → { points: [{ x, z }…], whole }. whole: it ends at `to`; otherwise as near as anybody can get
   o: { y: height of the feet, cell: size of the squares it thinks in, room: how far round the straight line it may look, most: squares }
   It is worked out once for each walk, not in every frame. */
import { body, move } from '../engine/physics.js';

const probe = body();
export function free(world, x, z, r, y = 0) {
  probe.x = x; probe.y = y; probe.z = z; probe.r = r; probe.vx = probe.vy = probe.vz = 0; probe.grounded = true;
  move(world, probe, 0, 0);
  return probe.touching.length === 0;
}

/** Is the straight line from a to b free all the way? */
export function clear(world, ax, az, bx, bz, r, y = 0, step = .2) {
  const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / step));
  for (let i = 1; i <= n; i++) if (!free(world, ax + (bx - ax) * i / n, az + (bz - az) * i / n, r, y)) return false;
  return true;
}

const DIRS = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]];

export function route(world, from, to, r, { y = 0, cell = Math.max(.25, r * .9), room = 6, most = 5000 } = {}) {
  if (clear(world, from.x, from.z, to.x, to.z, r, y)) return { points: [{ x: to.x, z: to.z }], whole: true };
  /* squares counted from `from`, inside a box round both ends */
  const x0 = Math.min(from.x, to.x) - room, z0 = Math.min(from.z, to.z) - room, W = Math.ceil((Math.abs(to.x - from.x) + 2 * room) / cell) + 1, D = Math.ceil((Math.abs(to.z - from.z) + 2 * room) / cell) + 1;
  const at = (i, k) => ({ x: x0 + (i + .5) * cell, z: z0 + (k + .5) * cell }), sq = p => [Math.floor((p.x - x0) / cell), Math.floor((p.z - z0) / cell)];
  const [si, sk] = sq(from), [gi, gk] = sq(to), start = si + sk * W, goal = gi + gk * W;
  const state = new Int8Array(W * D), cost = new Float32Array(W * D).fill(Infinity), came = new Int32Array(W * D).fill(-1), heap = [];
  const open = n => { if (!state[n]) { const p = at(n % W, Math.floor(n / W)); state[n] = n === start || free(world, p.x, p.z, r, y) ? 1 : 2; } return state[n] === 1; };
  const far = n => { const i = Math.abs(n % W - gi), k = Math.abs(Math.floor(n / W) - gk); return (Math.max(i, k) + (Math.SQRT2 - 1) * Math.min(i, k)) * cell; };
  const push = (n, f) => { let i = heap.length; heap.push([n, f]); while (i) { const up = (i - 1) >> 1; if (heap[up][1] <= f) break; [heap[i], heap[up]] = [heap[up], heap[i]]; i = up; } };
  const pop = () => {
    const top = heap[0], last = heap.pop();
    if (heap.length) { heap[0] = last; for (let i = 0; ;) { let m = i; const a = i * 2 + 1, b = a + 1; if (a < heap.length && heap[a][1] < heap[m][1]) m = a; if (b < heap.length && heap[b][1] < heap[m][1]) m = b; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } }
    return top[0];
  };
  cost[start] = 0; push(start, far(start));
  let best = start, seen = 0;
  while (heap.length && seen++ < most) {
    const n = pop(), i = n % W, k = Math.floor(n / W);
    if (far(n) < far(best)) best = n;
    if (n === goal) break;
    for (const [di, dk, len] of DIRS) {
      const a = i + di, b = k + dk, m = a + b * W;
      if (a < 0 || b < 0 || a >= W || b >= D || !open(m)) continue;
      /* never across a corner */
      if (di && dk && (!open(i + di + k * W) || !open(i + (k + dk) * W))) continue;
      const c = cost[n] + len * cell;
      if (c < cost[m]) { cost[m] = c; came[m] = n; push(m, c + far(m)); }
    }
  }
  const whole = came[goal] >= 0 || goal === start, end = whole ? goal : best, cells = [];
  for (let n = end; n >= 0 && n !== start; n = came[n]) cells.push(at(n % W, Math.floor(n / W)));
  cells.reverse();
  if (whole && free(world, to.x, to.z, r, y)) cells.push({ x: to.x, z: to.z });
  /* pull the string tight: go straight for the furthest square that can be seen */
  const points = [];
  let here = from;
  for (let i = 0; i < cells.length;) {
    let j = cells.length - 1;
    while (j > i && !clear(world, here.x, here.z, cells[j].x, cells[j].z, r, y)) j--;
    points.push(here = cells[j]); i = j + 1;
  }
  return { points, whole: whole && points.length > 0 && points[points.length - 1].x === to.x && points[points.length - 1].z === to.z };
}
