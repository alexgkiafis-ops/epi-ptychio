/* Yesterday's light, as the Κάμπος has it (plain/look.js): a wall has the light of the side it looks to, worked out once for each of its corners, and no shadow of
   anything is thrown onto a wall. On what lies flat a shadow is one blot of one colour, with an edge of squares of half a metre, long and to the east: the sun
   stands low and due west. The plain lays one picture on one ground. Here the ground is a hill of streets, and each roof is the next street, so the blots are
   cut for every floor by itself, at its own height, from what one can bump into: a house, a wall, a tree, a barrel. Nothing of it is asked again while one plays.

     light(normal, position)   bake() of the plain, and the foot of a wall is darker on whichever street it stands
     shadows(world, floors, { casts, rest }) → { mesh, at(x, y, z) → .62 in the shade, 1 in the sun }
       floors   [[x, y, z]…] the corners of every flat thing that is large enough to carry one (kit.js)      casts   solids that only throw a shadow
       rest     gives the frame back between two floors (game/next.js) */
import * as THREE from 'three';
import { bake } from '../plain/look.js';
import { bend } from './plan.js';

/** How high the street is on which something at (x, z) stands. */
export function level(x, z) {
  if (z >= 39) return 1; if (z > 32) return 1 + (39 - z) * 2 / 7;
  const v = z - bend(x);
  return v > 10.3 ? 3 : v > -3.1 ? 8.5 : z > -23 ? 14 : z > -29.5 ? 14 + (-23 - z) / 5 : 15.3;
}
/** A floor asks a little uphill and a wall a little downhill, so that neither takes the height of the street beside it. On a roof nothing is darker. */
export const light = (n, [x, y, z]) => bake(n, [x, 1 + Math.max(0, y - level(x, z + (n[1] > .5 ? -.1 : .1))), z]);

/* Squares of half a metre, as the shadows of the plain have. A metre of height is LONG metres of shadow, and none is longer than MOST. THIN: what is no wider throws none (a post, a lamp, a chimney).
   A tree throws that of its leaves (crown), not of its trunk.
   COVER: what hangs so far over a floor at most has it in the shade: an awning, a balcony, a lintel, the leaves of a tree. */
const PX = 2, LONG = 2.1, MOST = 26, THIN = .6, COVER = 6, X0 = -80, Z0 = -90, W = 330, H = 380;
/* LIFT: so far over its floor a blot lies, over whatever is painted on that floor too: a road, a path, a lawn, a field are MAT at most over the ground, and have no blot of their own. */
const LIFT = .05, MAT = .12;
export async function shadows(world, floors, { casts = [], rest = async () => {} } = {}) {
  const north = new Map(), south = new Map(), hangs = new Map(), key = (i, j) => j * W + i, note = (map, k, a, b) => { const l = map.get(k); if (l) l.push(a, b); else map.set(k, [a, b]); };
  /* Round things have eight sides here: a blot of a tree is three or four pieces then, and from the square one sees forty of them. */
  const inside = (s, x, z) => { if (s.edges) return s.edges.every(e => (x - e.x) * e.nx + (z - e.z) * e.nz <= 1e-6); const r = Math.max(s.r, .3), u = Math.abs(x - s.x), v = Math.abs(z - s.z); return u <= r && v <= r && u + v <= 1.42 * r; };
  const base = k => { const x = X0 + (k % W + .5) / PX, z = Z0 + (Math.floor(k / W) + .5) / PX; return Math.max(world.floor ?? 0, world.ground?.(x, z) ?? 0); };
  for (const s of [...world.solids, ...casts]) {
    const wide = s.x1 - s.x0, deep = s.z1 - s.z0; if (s.air || s.carousel || s.sun === false || Math.max(wide, deep) < 1 && Math.min(wide, deep) < THIN) continue;
    /* The leaves of a tree are a round thing over one's head, and throw their shadow as if they stood on the ground. */
    const crown = !s.edges && s.veil || s.crown, mid = (s.x0 + s.x1) / 2, half = Math.max(.25, wide / 2), low = crown ? -1e3 : s.y0;
    for (let j = Math.floor((s.z0 - Z0) * PX) - 1; j <= (s.z1 - Z0) * PX; j++) for (let i = Math.floor((s.x0 - X0) * PX) - 1; i <= (s.x1 - X0) * PX; i++) {
      if (i < 0 || j < 0 || i >= W || j >= H) continue;
      const x = X0 + (i + .5) / PX, z = Z0 + (j + .5) / PX, u = wide < 1 / PX ? mid : x; if (Math.abs(x - mid) > half) continue;
      /* A wall throws its shadow from the squares it fills from north to south, alone or with its neighbours as the steps of a stair do: one that it only touches would
         lay a dark line along its own foot. So each square is asked at its two ends. */
      if (!s.edges) { if (inside(s, x, crown ? Z0 + (j - j % 2 + 1) / PX : z)) { note(north, key(i, j), low, s.y1); note(south, key(i, j), low, s.y1); } }   /* leaves in rows of a metre: half the pieces for a blot that is round anyway */ else { if (inside(s, u, z - .24)) note(north, key(i, j), low, s.y1); if (inside(s, u, z + .24)) note(south, key(i, j), low, s.y1); }
      if (!crown && inside(s, x, z)) note(hangs, key(i, j), s.y0, s.y1);
    }
  }
  await rest();
  /* For every square: how high what stands there reaches, and how low what hangs over it begins. What stands on something that stands, stands. */
  const top = new Float32Array(W * H).fill(-1e3), roof = new Float32Array(W * H).fill(1e3), chain = (l, from) => { let y = from, more = true; while (more) { more = false; for (let k = 0; k < l.length; k += 2) if (l[k] <= y + .6 && l[k + 1] > y) { y = l[k + 1]; more = true; } } return y; };
  for (const [k, l] of north) if (south.has(k)) top[k] = Math.min(chain(l, base(k)), chain(south.get(k), base(k)));
  for (const [k, l] of hangs) { const y = chain(l, base(k)); let low = 1e3; for (let i = 0; i < l.length; i += 2) if (l[i] > y + .6) low = Math.min(low, l[i]); roof[k] = low; }
  const dark = (x, y, z) => {
    const i = Math.floor((x - X0) * PX), j = Math.floor((z - Z0) * PX); if (i < 0 || j < 0 || i >= W || j >= H) return false;
    const k = key(i, j); if (roof[k] > y + .5 && roof[k] < y + COVER) return true;
    for (let n = 1, far = Math.min(i, MOST * PX); n <= far; n++) if (top[k - n] > y + n / PX / LONG + .12) return true;
    return false;
  };
  await rest();
  const pos = [], cut = (p, k, at, way) => p.flatMap((q, n) => { const r = p[(n + 1) % p.length], a = (q[k] - at) * way, b = (r[k] - at) * way, c = a >= 0 !== b >= 0 ? [q.map((v, m) => v + (r[m] - v) * a / (a - b))] : []; return a >= 0 ? [q, ...c] : c; });
  /* Where each floor lies: its plane gives every square its height, also on a slope. */
  const planes = floors.map(f => {
    const [a, b, c] = f, e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], g = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], nx = e[1] * g[2] - e[2] * g[1], ny = e[2] * g[0] - e[0] * g[2], nz = e[0] * g[1] - e[1] * g[0];
    const mid = [0, 2].map(k => f.reduce((s, p) => s + p[k], 0) / f.length), high = (x, z) => a[1] - ((x - a[0]) * nx + (z - a[2]) * nz) / ny;
    const way = Math.sign(f.reduce((s, p, i) => { const q = f[(i + 1) % f.length]; return s + p[0] * q[2] - q[0] * p[2]; }, 0));
    const holds = (x, z) => f.every((p, i) => { const q = f[(i + 1) % f.length]; return way * ((q[0] - p[0]) * (z - p[2]) - (q[2] - p[2]) * (x - p[0])) >= -.3 * Math.hypot(q[0] - p[0], q[2] - p[2]); });
    return { f, high, holds, mid, y: high(...mid) };
  });
  for (const [n, { f, high, mid, y }] of planes.entries()) {
    if (n % 40 === 39) await rest();
    if (planes.some(o => o.f !== f && y - o.high(...mid) > 1e-3 && y - o.high(...mid) < MAT && o.holds(...mid))) continue;
    const xs = f.map(p => p[0]), zs = f.map(p => p[2]);
    const i0 = Math.floor((Math.min(...xs) - X0) * PX), i1 = Math.ceil((Math.max(...xs) - X0) * PX), j0 = Math.floor((Math.min(...zs) - Z0) * PX), j1 = Math.ceil((Math.max(...zs) - Z0) * PX), w = i1 - i0, rows = [];
    for (let j = j0; j < j1; j++) { const row = new Uint8Array(w); for (let i = i0; i < i1; i++) { const x = X0 + (i + .5) / PX, z = Z0 + (j + .5) / PX; row[i - i0] = dark(x, high(x, z), z) ? 1 : 0; } rows.push(row); }
    /* No square alone: a blot is at least two of them, and a hole in one too. */
    for (const want of [1, 0]) for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) if (rows[j][i] === want && !(rows[j][i - 1] === want || rows[j][i + 1] === want || rows[j - 1]?.[i] === want || rows[j + 1]?.[i] === want)) rows[j][i] = 1 - want;
    /* Runs of dark squares from west to east, and those that lie the same in the next row are one rectangle with them. */
    let open = [];
    for (let j = 0; j <= rows.length; j++) {
      const runs = []; if (j < rows.length) for (let i = 0; i < w; i++) if (rows[j][i]) { const from = i; while (i < w && rows[j][i]) i++; runs.push([from, i]); }
      const next = [];
      for (const o of open) { const same = runs.find(r => r[0] === o[0] && r[1] === o[1]); if (same) { same.done = true; next.push(o); } else {
        const p = cut(cut(cut(cut(f, 0, X0 + (i0 + o[0]) / PX, 1), 0, X0 + (i0 + o[1]) / PX, -1), 2, Z0 + (j0 + o[2]) / PX, 1), 2, Z0 + (j0 + j) / PX, -1);
        for (let m = 1; m + 1 < p.length; m++) if (Math.abs((p[m][0] - p[0][0]) * (p[m + 1][2] - p[0][2]) - (p[m][2] - p[0][2]) * (p[m + 1][0] - p[0][0])) > 1e-3) for (const q of [p[0], p[m], p[m + 1]]) pos.push(q[0], high(q[0], q[2]) + LIFT, q[2]);   /* a cut can leave a piece without any area */
      } }
      for (const r of runs) if (!r.done) next.push([r[0], r[1], j]);
      open = next;
    }
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.userData.reach = 0;
  /* The colour of the plain's shadows (createShade): what they lie on, × .64 + .07, .06, .17. */
  const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: '#33287c', transparent: true, opacity: .36, depthWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 }));
  mesh.name = 'town shade'; mesh.matrixAutoUpdate = false; mesh.renderOrder = 1;
  return { mesh, at: (x, y, z) => dark(x, y + .05, z) ? .62 : 1 };
}
