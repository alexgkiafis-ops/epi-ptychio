/* A small collision world. Every solid is a convex footprint on the ground (polygon or circle)
   stretched from y0 up to y1. Characters are upright cylinders.
   x → east, z → south, y → up, metres. nearby and overlap also give a carried board room to turn (player/arms.js). */

/** Ledges up to this height are walked over instead of bumped into. */
export const STEP = .2;
/** So much a slope may rise within one small step of the feet (a hundredth of a second). What rises more is a wall of earth. */
const CLIMB = .5;

/* A world: { solids, grid, floor, rafts }. floor: how high the ground is where nothing stands, 0 if it does not say. Far below, it is a pit.
   ground(x, z): how high a slope is there, or undefined where there is none. One walks on it whatever its angle, and the camera stays over it. It is
   full below: what rises under the feet lifts them, also in the middle of a jump, and earth that is higher than CLIMB stops them like a wall. */

/* ---------- Building solids ---------- */

/** Convex polygon from [x, z] points in any winding. `extra` may carry tag, barrier, surface, and
    cam: false   the camera passes through
    cam: 'foot'  only the camera of somebody who stands at the foot of it, in a narrow way, stops there (lid of cast)
    cam: 'out'   the other way round: only that of somebody who is in no narrow way
    keep: .05    the camera stays this much further away than usual, for ledges the feet do not care about
    veil: true   the other way round: stops the camera but not the feet, and lets go of whoever stands inside it
    air: true    nobody sees it, as the edge of the water: it stops the feet and hides nobody (free() in shot.js) */
export function poly(points, y0, y1, extra = {}) {
  let area = 0;
  points.forEach(([x, z], i) => { const [a, b] = points[(i + 1) % points.length]; area += x * b - a * z; });
  const p = area < 0 ? [...points].reverse() : points;
  const edges = p.map(([x, z], i) => {
    const [a, b] = p[(i + 1) % p.length], l = Math.hypot(a - x, b - z);
    return { x, z, dx: (a - x) / l, dz: (b - z) / l, l, nx: (b - z) / l, nz: -(a - x) / l };
  });
  const xs = p.map(q => q[0]), zs = p.map(q => q[1]);
  return { edges, points: p, y0, y1, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), ...extra };
}

export const box = (x0, x1, z0, z1, y0, y1, extra) => poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y0, y1, extra);

/** Box of size w × d around (x, z). `angle` turns it the way three.js turns rotation.y. */
export function turned(x, z, w, d, angle, y0, y1, extra) {
  const c = Math.cos(angle), s = Math.sin(angle);
  return poly([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => {
    const a = i * w / 2, b = j * d / 2;
    return [x + a * c + b * s, z - a * s + b * c];
  }), y0, y1, extra);
}

export const circle = (x, z, r, y0, y1, extra = {}) => ({ x, z, r, y0, y1, x0: x - r, x1: x + r, z0: z - r, z1: z + r, ...extra });

/** A moving top, in world.rafts only. Call to() once per frame before moving any bodies (also when it stops).
    Its footprint stays centred on zero, so all riders can query the same sweep. flow is extra m/s along the top,
    for water or a belt whose ends stay put. */
export function raft(x, y, z, w, d, angle = 0) {
  return { x, y, z, dx: 0, dy: 0, dz: 0, flowX: 0, flowZ: 0, deck: turned(0, 0, w, d, angle, 0, 0),
    to(x, y, z) {
      this.dx = x - this.x; this.dy = y - this.y; this.dz = z - this.z;
      this.x = x; this.y = y; this.z = z;
    }
  };
}

/* ---------- Queries ---------- */

/* Result of the last successful overlap(): direction out of the solid, and how far to go. */
const out = { nx: 0, nz: 0, depth: 0 };

/** Does a disc at (x, z) touch the footprint? Returns the shared `out` if it does. Read it before the next query. */
export function overlap(s, x, z, r) {
  if (x + r <= s.x0 || x - r >= s.x1 || z + r <= s.z0 || z - r >= s.z1) return false;
  if (s.edges === undefined) {
    const dx = x - s.x, dz = z - s.z, d = Math.hypot(dx, dz);
    if (d >= s.r + r) return false;
    out.nx = d > 1e-9 ? dx / d : 1; out.nz = d > 1e-9 ? dz / d : 0; out.depth = s.r + r - d;
    return out;
  }
  let near = null, far = -Infinity;
  for (const e of s.edges) {
    const d = (x - e.x) * e.nx + (z - e.z) * e.nz;
    if (d >= r) return false;
    if (d > far) { far = d; near = e; }
  }
  if (far > 0) {
    /* Outside: the nearest point may be a corner. */
    let best = Infinity, bx = 0, bz = 0;
    for (const e of s.edges) {
      const t = Math.max(0, Math.min(e.l, (x - e.x) * e.dx + (z - e.z) * e.dz));
      const dx = x - e.x - e.dx * t, dz = z - e.z - e.dz * t, d = Math.hypot(dx, dz);
      if (d < best) { best = d; bx = dx; bz = dz; }
    }
    if (best >= r) return false;
    if (best > 1e-9) { out.nx = bx / best; out.nz = bz / best; out.depth = r - best; return out; }
  }
  out.nx = near.nx; out.nz = near.nz; out.depth = r - far;
  return out;
}

/* Solids near a point, remembered per 2 m square, so a crowded map costs no more than an empty one.
   A world whose solids change must set world.grid = null. */
const CELL = 2, REACH = .7;
export function nearby(world, x, z) {
  const grid = world.grid ??= new Map(), i = Math.floor(x / CELL), k = Math.floor(z / CELL), id = i * 65536 + k;
  let list = grid.get(id);
  if (list === undefined) grid.set(id, list = world.solids.filter(s => !s.veil &&
    s.x1 > i * CELL - REACH && s.x0 < (i + 1) * CELL + REACH && s.z1 > k * CELL - REACH && s.z0 < (k + 1) * CELL + REACH));
  return list;
}

/** Height of the floor under a disc, counting only tops the character could step onto from `y`. */
export function fixedFloorAt(world, x, z, r, y) {
  let top = world.floor ?? 0, solid = null;
  const slope = world.ground?.(x, z);
  if (slope > top && slope <= y + STEP + 1e-6) top = slope;
  for (const s of nearby(world, x, z))
    if (s.y1 > top && s.y1 <= y + STEP + 1e-6 && overlap(s, x, z, r)) { top = s.y1; solid = s; }
  floorAt.solid = solid;
  return top;
}

/** All floors under the feet. A lens asks fixedFloorAt instead: a passing bucket never lifts the eye. */
export function floorAt(world, x, z, r, y, left = 0, step = 0) {
  let top = fixedFloorAt(world, x, z, r, y), solid = floorAt.solid;
  /* Fractions of this frame left after this substep, and spent in it. Test feet against the OLD height too:
     an ascending floor can overtake them by more than STEP. */
  if (world.rafts) for (const s of world.rafts) {
    const h = s.y - left * s.dy;
    if (h >= top && h - step * s.dy <= y + STEP + 1e-6 && overlap(s.deck, x - s.x + left * s.dx, z - s.z + left * s.dz, r)) { top = h; solid = s; }
  }
  floorAt.solid = solid;
  return top;
}

/** Distance along a ray (unit direction) to the first solid grown by `margin`, or `max`. Skips solids with cam: false.
    lid: whatever is higher than this goes on up to the sky: a wall that nobody looks over from its foot. */
export function cast(world, x, y, z, dx, dy, dz, max, margin, lid = Infinity) {
  let hit = max;
  if (world.ground) for (let t = 0; t < hit; t += .3) if (world.ground(x + dx * t, z + dz * t) > y + dy * t - margin) { hit = Math.max(0, t - .15); break; }
  for (const s of world.solids) {
    const tall = s.y1 > lid && !s.veil;
    if (s.cam === false || s.cam === 'foot' && !tall || s.cam === 'out' && lid < Infinity) continue;
    const side = margin + (s.keep ?? 0);
    let a = 0, b = hit;
    const clip = (dist, slope) => {
      /* Keep the part of the ray where dist + slope * t <= 0. */
      if (Math.abs(slope) < 1e-9) return dist <= 0;
      const t = -dist / slope;
      if (slope < 0) { if (t > a) a = t; } else if (t < b) b = t;
      return a < b;
    };
    if (!clip(s.y0 - margin - y, -dy) || !tall && !clip(y - s.y1 - margin, dy)) continue;
    if (s.edges === undefined) {
      const ox = x - s.x, oz = z - s.z, R = s.r + margin, A = dx * dx + dz * dz, B = ox * dx + oz * dz, C = ox * ox + oz * oz - R * R;
      if (A < 1e-9) { if (C > 0) continue; } else {
        const D = B * B - A * C;
        if (D <= 0) continue;
        a = Math.max(a, (-B - Math.sqrt(D)) / A); b = Math.min(b, (-B + Math.sqrt(D)) / A);
        if (a >= b) continue;
      }
    } else if (!s.edges.every(e => clip((x - e.x) * e.nx + (z - e.z) * e.nz - side, dx * e.nx + dz * e.nz))) continue;
    if (a > 0 || !s.veil) hit = Math.min(hit, a);
  }
  return hit;
}

/* ---------- Moving a character ---------- */

export const body = (x = 0, y = 0, z = 0, r = .34, h = 1.65) =>
  ({ x, y, z, r, h, vx: 0, vy: 0, vz: 0, grounded: true, ground: y, floor: null, touching: [] });

const MAX_STEP = 1 / 120;

/** Nobody gets under a slope. from: where his feet were a moment ago. He slides along a wall of earth as along any other. Whoever is
    inside already, wherever he came from, is put on top. */
function earth(world, b, fromX, fromZ) {
  const over = (x, z) => (world.ground(x, z) ?? -Infinity) - b.y;
  let up = over(b.x, b.z);
  if (up <= 1e-6) return;
  if (up > CLIMB && over(fromX, fromZ) <= CLIMB) {
    if (over(b.x, fromZ) <= CLIMB) { b.z = fromZ; b.vz = 0; } else if (over(fromX, b.z) <= CLIMB) { b.x = fromX; b.vx = 0; } else { b.x = fromX; b.z = fromZ; b.vx = b.vz = 0; }
    up = over(b.x, b.z);
    if (up <= 1e-6) return;
  }
  b.y += up;
}

/** Is this solid in the way of his feet? Then it pushes him out sideways. */
function stops(b, s) {
  /* Something you can stand under is a ceiling, handled in move(), and never pushes sideways. */
  if (s.y1 <= b.y + STEP + 1e-6 || s.y0 >= b.y + b.h || s.y0 >= b.ground + b.h || !overlap(s, b.x, b.z, b.r)) return false;
  const { nx, nz, depth } = out;
  b.x += nx * depth; b.z += nz * depth;
  const into = b.vx * nx + b.vz * nz;
  if (into < 0) { b.vx -= nx * into; b.vz -= nz * into; }
  if (!b.touching.some(t => t.solid === s)) b.touching.push({ solid: s, nx, nz });
  return true;
}

/** Move for dt seconds: slide along walls, climb small ledges, fall, land.
    Afterwards b.touching lists the solids pushed against, as { solid, nx, nz }.
    also: more solids, or null, that stand in the way of this one only and are no part of the world: the others who play (src/online/others.js). A wall has the last word. */
export function move(world, b, dt, gravity, also = null) {
  const n = Math.max(1, Math.ceil(dt / MAX_STEP - 1e-6)), h = dt / n;
  b.touching.length = 0;
  let ride = b.floor?.deck && world.rafts?.includes(b.floor) ? b.floor : null;
  if (ride && !b.grounded && dt > 0) {
    b.vx += ride.dx / dt + ride.flowX; b.vz += ride.dz / dt + ride.flowZ; b.vy += ride.dy / dt;
    ride = b.floor = null;
  }
  if (world.rafts && !ride && b.grounded) {
    const top = floorAt(world, b.x, b.z, b.r * .8, b.y, 1);
    if (floorAt.solid?.deck && Math.abs(top - b.y) < 1e-6) ride = floorAt.solid;
  }
  for (let i = 0; i < n; i++) {
    const fromX = b.x, fromZ = b.z;
    const feet = b.y;
    if (ride && dt > 0) {
      b.x += ride.dx / n + ride.flowX * h; b.z += ride.dz / n + ride.flowZ * h;
      b.y += ride.dy / n;
    }
    b.x += b.vx * h; b.z += b.vz * h;
    for (let pass = 0; pass < 4; pass++) {
      let clear = true;
      if (also !== null) for (const s of also) if (stops(b, s)) clear = false;
      for (const s of nearby(world, b.x, b.z)) if (stops(b, s)) clear = false;
      if (clear) break;
    }
    if (world.ground) earth(world, b, fromX, fromZ);
    const before = b.y;
    b.vy -= gravity * h;
    b.y += b.vy * h;
    if (b.vy > 0) for (const s of nearby(world, b.x, b.z))
      if (s.y0 >= b.ground + b.h && before + b.h <= s.y0 + 1e-6 && b.y + b.h > s.y0 && overlap(s, b.x, b.z, b.r)) { b.y = s.y0 - b.h; b.vy = 0; }
    /* A foot is narrower than the body, so you drop off an edge when you visibly leave it. */
    const top = b.ground = floorAt(world, b.x, b.z, b.r * .8, ride ? Math.max(before, feet) : before, (n - i - 1) / n, 1 / n);
    if (b.vy <= 0 && (b.y <= top || (b.grounded && b.y - top <= STEP + 1e-6))) {
      b.y = top; b.vy = 0; b.grounded = true; b.floor = floorAt.solid;
    } else { b.grounded = false; if (ride) b.floor = null; }
    ride = world.rafts && b.grounded && b.floor?.deck ? b.floor : null;
  }
}
