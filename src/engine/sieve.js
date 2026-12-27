/* Of what stands still, only what one can see from here is drawn.

   batch() makes one mesh of everything that has one material: one order for the card, however much it is. But then all of it is drawn as soon as one corner of
   it is in the picture: also what is beside the picture, what turns its back, and what stands behind a house. Without a graphics card every triangle costs, seen or not.
   So the triangles of such a mesh are put into bundles, those that lie near each other and look the same way, and before each picture the bundles that can be
   seen are written one after the other into its index. It stays one order. Nothing that one could see is ever missing: every question is asked so that the answer
   is «perhaps» wherever it is not «no». test/sieve.test.js asks each triangle by itself, and tools/play/gaps.mjs paints every view with and without it.

     createEye(blocks) → eye      what looks. eye.look(camera, off) before each picture. off: where the metres of the camera begin in those of the meshes, { x, y, z }
                                  blocks() → [[x0, x1, z0, z1, top]…]: solid as houses are, from the ground up to top. What lies behind them is hidden. Asked once
         eye.hides(x0, y0, z0, x1, y1, z1)   is this box behind them, all of it?      eye.whole = true   for the tools: everything is drawn, and one sees whether something was missing
         eye.limit(metres)   nothing further away than that is drawn
     sieve(mesh, { cell, rim, slack, made })   its geometry gets an index of its own, the corners stay what they are, so that several meshes may share them. mesh.matrix has to stay as it is: 1.
                                  A mesh or LineSegments
         cell   metres of a cell, or (x, z) → metres      slack   metres that its corners may move (grass in the wind)
         rim    metres more for every metre away, for black edges, which are drawn a few dots outside      made   the bundles, if somebody has cut them already: herd()
         distance(size)   give the reach of a distant face by its largest dimension. Through a telescope that many times further
         mesh.geometry.userData.reach   metres from the lens at reach 1: one number, or one for each triangle. 0: from everywhere. For small things in a place where one sees far
         mesh.geometry.userData.of      whose stand-in each triangle is: a bit for each of up to eight owners, one number for each triangle (land/country.js). Where the owner itself is
                                        drawn, all that lies nearer than it reaches is left out: eye.clear(bit, metres). 0 metres: nothing of his is there
     covered(eye, thing, at)      somebody who walks, a lever, a gull: is all of it behind a house? Asked by the ball round it. at: its matrix in the metres of the eye, else matrixWorld
     herd([{ from, to, box }…], index)   bundles of things that move, each inside its box [x0, y0, z0, x1, y1, z1]: from, to: where its triangles are in the index. of: whose stand-in, as userData.of
                                  { mid, wide } too: from mid on come its finer parts, so many metres wide: they are left out where that is less than a dot, but never in a sharp picture
         → sift(eye) → how many triangles are drawn now. Where there are none the mesh has no layer, so that `visible` goes on belonging to the place
     whole(geometry)              the index with everything in it, for whoever asks what stands there and not what is seen (sight.js, ridge.js) */
import { steps } from './steps.js';
import * as THREE from 'three';
import { pixel, stroke } from './ink.js';
import { detail, trial } from './pace.js';

/* ---------- The eye, and what stands before it ---------- */
/* For every column of the picture: how steeply one has to look up, or down, to see over the roofs, for things that are further away than each of DEEP. A column
   is a direction from left to right as if the lens looked straight ahead: upright edges stay in their column, however far down it looks. */
const COLUMNS = 224, WIDE = 1.75, DEEP = [2, 2.5, 3, 3.6, 4.4, 5.4, 6.6, 8, 10, 12.5, 15, 18, 22, 27, 33, 41, 50, 62, 80, 110, 160];

export function createEye(blocks = () => []) {
  const P = new Float64Array(24), over = new Float32Array(DEEP.length * COLUMNS), into = new Float64Array(COLUMNS + 1), m = new THREE.Matrix4(), t = new THREE.Matrix4(), last = new THREE.Matrix4();
  let weight, list = null, fx = 0, fz = 1, flat = false, open = false;
  const e = {
    x: 0, y: 0, z: 0, planes: P, whole: false, least: 0, turn: 0, gone: null, far: Infinity,   /* turn: another number whenever it has moved. least: how wide a dot is for every metre away, where what is less than that is left out: nowhere in a sharp picture (pace.js) */
    /** The owner with that bit is drawn itself, as far as `reach` metres from here: his stand-ins nearer than that are left out (userData.of). */
    clear(bit, reach) { e.gone ??= new Float32Array(8); if (e.gone[bit] !== reach) { e.gone[bit] = reach; e.turn++; } return e; },
    /** Nothing further than so many metres from here is drawn: whoever looks draws only that far (a region beside another one, as it comes into the picture). Infinity: as far as it goes. */
    limit(metres) { if (e.far !== metres) { e.far = metres; e.turn++; } return e; },
    look(camera, off = null) {
      const w = camera.matrixWorld.elements; e.x = w[12] + (off?.x ?? 0); e.y = w[13] + (off?.y ?? 0); e.z = w[14] + (off?.z ?? 0);
      m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (off) m.multiply(t.makeTranslation(-off.x, -off.y, -off.z));
      const least = detail.step === 'sharp' ? 0 : pixel.value; if (m.equals(last) && open === e.whole && least === e.least && weight === stroke.value) return e;
      last.copy(m); weight = stroke.value; open = e.whole; e.least = least; e.turn++;
      /* left, right, below, above, and behind the lens */
      const q = m.elements; for (let i = 0; i < 5; i++) { const s = i & 1 ? -1 : 1, r = i >> 1, k = i < 4 ? 1 : 0; let l = 0; for (let j = 0; j < 4; j++) { P[i * 4 + j] = q[j * 4 + 3] + k * s * q[j * 4 + r]; if (j < 3) l += P[i * 4 + j] ** 2; } l = Math.sqrt(l) || 1; for (let j = 0; j < 4; j++) P[i * 4 + j] /= l; }
      raise(-w[8], -w[10]);
      return e;
    },
    hides(x0, y0, z0, x1, y1, z1) {
      if (!flat || e.whole) return false;
      const a = (x0 - e.x) * fx, b = (x1 - e.x) * fx, c = (z0 - e.z) * fz, d = (z1 - e.z) * fz, near = Math.min(a, b) + Math.min(c, d); if (near < DEEP[0]) return false;
      const p = (x1 - e.x) * -fz, q = (x0 - e.x) * -fz, r = (z0 - e.z) * fx, s = (z1 - e.z) * fx;   /* how far to the right */
      const u0 = (q + r) / (a + c), u1 = (q + s) / (a + d), u2 = (p + r) / (b + c), u3 = (p + s) / (b + d), from = Math.min(u0, u1, u2, u3), to = Math.max(u0, u1, u2, u3); if (from < -WIDE || to >= WIDE) return false;
      const high = (y1 - e.y) / (y1 > e.y ? near : Math.max(a, b) + Math.max(c, d)) + 1e-4; let k = DEEP.length - 1; while (DEEP[k] > near) k--;
      for (let i = Math.floor((from + WIDE) / (2 * WIDE) * COLUMNS), last = Math.floor((to + WIDE) / (2 * WIDE) * COLUMNS); i <= last; i++) if (over[k * COLUMNS + i] < high) return false;
      return true;
    }
  };
  function raise(x, z) {
    const l = Math.hypot(x, z); list ??= blocks(); flat = l > .3 && list.length > 0; if (!flat) return;
    fx = x / l; fz = z / l; over.fill(-1e9);
    for (const [bx0, bx1, bz0, bz1, top] of list) {
      const x0 = bx0 - e.x, x1 = bx1 - e.x, z0 = bz0 - e.z, z1 = bz1 - e.z, up = top - e.y; if (up > -.2 && x0 < .2 && x1 > -.2 && z0 < .2 && z1 > -.2) continue;   /* the lens is in it, or right at it. Over it is allowed: whoever stands on a hill does not see its foot */
      const far = Math.max(x0 * fx, x1 * fx) + Math.max(z0 * fz, z1 * fz); if (far < .5) continue;
      let k = 0; while (k < DEEP.length && DEEP[k] < far) k++; if (k === DEEP.length) continue;
      /* only the columns where it stands, if all of it is before the lens */
      let first = 0, last = COLUMNS; if (Math.min(x0 * fx, x1 * fx) + Math.min(z0 * fz, z1 * fz) > .1) { const a = (z0 * fx - x0 * fz) / (x0 * fx + z0 * fz), b = (z0 * fx - x1 * fz) / (x1 * fx + z0 * fz), c = (z1 * fx - x0 * fz) / (x0 * fx + z1 * fz), d = (z1 * fx - x1 * fz) / (x1 * fx + z1 * fz); first = Math.max(0, Math.floor((Math.min(a, b, c, d) + WIDE) / (2 * WIDE) * COLUMNS)); last = Math.min(COLUMNS, Math.ceil((Math.max(a, b, c, d) + WIDE) / (2 * WIDE) * COLUMNS)); }
      /* At each border between two columns: where one goes into the block and where out of it. Over the front edge of the roof if it is higher than the eye, over the back edge if not */
      for (let i = first; i <= last; i++) {
        const u = (i / COLUMNS * 2 - 1) * WIDE, dx = fx - u * fz, dz = fz + u * fx; let a = 0, b = 1e9;
        if (Math.abs(dx) > 1e-9) { const p = x0 / dx, q = x1 / dx; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } else if (x0 > 0 || x1 < 0) b = -1;
        if (Math.abs(dz) > 1e-9) { const p = z0 / dz, q = z1 / dz; a = Math.max(a, Math.min(p, q)); b = Math.min(b, Math.max(p, q)); } else if (z0 > 0 || z1 < 0) b = -1;
        into[i] = b > a ? up > 0 ? up / Math.max(a, .05) : up / b : -1e9;
      }
      for (let i = first, o = k * COLUMNS; i < last; i++) { const v = Math.min(into[i], into[i + 1]); if (v > over[o + i]) over[o + i] = v; }
    }
    for (let i = COLUMNS; i < over.length; i++) if (over[i] < over[i - COLUMNS]) over[i] = over[i - COLUMNS];
  }
  return e;
}

export function covered(eye, o, at = o.matrixWorld.elements) {
  const g = o.geometry, ball = o.boundingSphere ?? g.boundingSphere ?? (g.computeBoundingSphere(), g.boundingSphere), { x, y, z } = ball.center, r = ball.radius * Math.sqrt(Math.max(at[0] ** 2 + at[1] ** 2 + at[2] ** 2, at[4] ** 2 + at[5] ** 2 + at[6] ** 2, at[8] ** 2 + at[9] ** 2 + at[10] ** 2)); if (!(r < 9)) return false;
  const X = at[0] * x + at[4] * y + at[8] * z + at[12], Y = at[1] * x + at[5] * y + at[9] * z + at[13], Z = at[2] * x + at[6] * y + at[10] * z + at[14]; return eye.hides(X - r, Y - r, Z - r, X + r, Y + r, Z + r);
}

/* ---------- The bundles ---------- */
const MADE = new WeakMap();   /* the same corners are in several regions: cut once */
/** All that lies in one cell of space is asked once whether it is in the picture and not behind a house, and then each way its triangles look only whether it turns its back. both: they are seen
    from both sides, so the way they look does not matter.
    → index: all the triangles, bundle after bundle, `from`: where each begins. first: the first bundle of each cell, box: 6 numbers for each cell. way: 6 for each bundle: where it looks,
    x y z, the smallest and the largest distance of its corners along that, and how far one of its triangles may look away from it */
function* bundles(geometry, cell, both, K, large, distance) {
  const { kind, like } = geometry.userData.ways ?? {}, { reach = 0, of = null } = geometry.userData, steps = [0], p = geometry.attributes.position.array, all = geometry.index?.array ?? Uint32Array.from({ length: p.length / 3 }, (_, i) => i), N = all.length / K, nor = new Float32Array(N * 3), cells = new Map(), flat = new Uint8Array(N), high = kind ? new Float32Array(N) : null; let G = 0, count = 0;   /* K: 3 corners, or 2 of a line */
  /* What hangs on a wall (batch.js, back: false) looks the way the wall does, however its leaves bend: all its triangles together say which way that is */
  const walls = new Float64Array(N * 3); for (const [from, to] of geometry.userData.front ?? []) { const sum = [0, 0, 0]; for (let i = from; i < to; i++) { const [a, b, c] = [0, 1, 2].map(k => all[i * 3 + k] * 3), e = [0, 1, 2].map(k => p[b + k] - p[a + k]), f = [0, 1, 2].map(k => p[c + k] - p[a + k]); sum[0] += e[1] * f[2] - e[2] * f[1]; sum[1] += e[2] * f[0] - e[0] * f[2]; sum[2] += e[0] * f[1] - e[1] * f[0]; } for (let i = from; i < to; i++) { flat[i] = 1; walls.set(sum, i * 3); } }
  for (let i = 0; i < N; i++) {
    if (!(i % 512)) yield;
    const t = (like ? like[i] : i) * K, a = all[t] * 3, b = all[t + 1] * 3, c = all[t + K - 1] * 3, ax = p[a], ay = p[a + 1], az = p[a + 2], bx = p[b], by = p[b + 1], bz = p[b + 2], cx = p[c], cy = p[c + 1], cz = p[c + 2];
    let nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay), ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az), nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (flat[i]) { nx = walls[i * 3]; ny = walls[i * 3 + 1]; nz = walls[i * 3 + 2]; } const l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1; if (K === 3 && nx === 0 && ny === 0 && nz === 0) continue;   /* a triangle without an inside: nobody ever sees it */
    nor[i * 3] = nx /= l; nor[i * 3 + 1] = ny /= l; nor[i * 3 + 2] = nz /= l; count++; if (high) high[i] = l / Math.max(Math.hypot(bx - ax, by - ay, bz - az), Math.hypot(cx - bx, cy - by, cz - bz), Math.hypot(ax - cx, ay - cy, az - cz));
    const x0 = Math.min(ax, bx, cx), x1 = Math.max(ax, bx, cx), y0 = Math.min(ay, by, cy), y1 = Math.max(ay, by, cy), z0 = Math.min(az, bz, cz), z1 = Math.max(az, bz, cz), x = (x0 + x1) / 2, y = (y0 + y1) / 2, z = (z0 + z1) / 2, long = Math.max(x1 - x0, y1 - y0, z1 - z0);
    /* what is larger than a cell goes with its like, or one floor would make every cell on it as large as itself */
    let w = typeof cell === 'function' ? cell(x, z) : cell; while (w < long) w *= 2;
    /* a face as large as that is a cell by itself: of ten walls that lie in one, one can be seen */
    const other = long > large ? i % 2 ? i - 1 : i + 1 : -1, pair = other >= 0 && other < N && all[other * 3] === all[i * 3] && (all[other * 3 + 1] === all[i * 3 + 2] || all[other * 3 + 2] === all[i * 3 + 1]);
    const upTo = distance ? distance(long) : reach.length ? reach[i] : reach; let step = steps.indexOf(upTo); if (step < 0) step = steps.push(upTo) - 1;   /* what goes away at another distance is another cell */
    const whose = of ? of[i] : 0;   /* and whoever stands in for somebody else is a cell by itself too */
    const key = kind?.[i] ? -like[i] - 1 : long > large ? -(pair ? Math.min(i, other) : i) - 1 : whose * 2 ** 41 + step * 2 ** 35 + ((Math.floor(x / w) + 1024) * 2048 + Math.floor(z / w) + 1024) * 4096 + (Math.floor(y / w) + 8 & 63) * 64 + Math.round(Math.log2(w) * 2), look = both && !flat[i] ? -1 : (Math.round(nx * 2) + 2) * 25 + (Math.round(ny * 2) + 2) * 5 + Math.round(nz * 2) + 2 + (kind ? kind[i] * 125 : 0);
    let c1 = cells.get(key); if (!c1) { cells.set(key, c1 = new Map()); c1.upTo = upTo; c1.of = whose; } const pile = c1.get(look); if (pile) pile.push(i); else { c1.set(look, [i]); G++; }
  }
  const C = cells.size, index = new all.constructor(count * K), from = new Uint32Array(G + 1), way = new Float64Array(G * 6), first = new Uint32Array(C + 1), box = new Float64Array(C * 6), one = kind ? new Uint8Array(G) : null, room = kind ? new Float32Array(G) : null, thin = kind ? new Float32Array(G) : null, away = steps.length > 1 ? new Float32Array(C) : null, tags = of ? new Uint8Array(C) : null;
  let n = 0, g = 0, o = 0;
  for (const piles of cells.values()) {
    if (!(o % 128)) yield;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
    for (const [look, pile] of piles) {
      let sx = 0, sy = 0, sz = 0, lo = Infinity, hi = -Infinity, off = 0; for (const i of pile) { sx += nor[i * 3]; sy += nor[i * 3 + 1]; sz += nor[i * 3 + 2]; } const l = Math.hypot(sx, sy, sz) || 1; sx /= l; sy /= l; sz /= l;
      for (const i of pile) {
        off = Math.max(off, Math.hypot(nor[i * 3] - sx, nor[i * 3 + 1] - sy, nor[i * 3 + 2] - sz));
        for (let k = 0; k < K; k++) { const v = index[n++] = all[i * K + k], x = p[v * 3], y = p[v * 3 + 1], z = p[v * 3 + 2], d = sx * x + sy * y + sz * z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; if (d < lo) lo = d; if (d > hi) hi = d; }
      }
      if (thin) thin[g] = pile.reduce((m, i) => Math.min(m, high[i]), Infinity); way.set([sx, sy, sz, lo, hi, look < 0 ? 1e9 : off < 1e-3 ? 0 : off], g * 6); if (one && look >= 125) { one[g] = look / 125 | 0; room[g] = pile.reduce((m, i) => m + geometry.userData.ways.room[i], 0) / pile.length; }   /* 1e9: it is seen from both sides */ from[++g] = n;
    }
    if (away) away[o] = piles.upTo; if (tags) tags[o] = piles.of; box.set([x0, y0, z0, x1, y1, z1], o * 6); first[++o] = g;
  }
  return { index, from, way, first, box, one, room, thin, away, tags, C, G };
}
/* A black edge is the back of the same shape, a few dots fatter (ink.js): of the back of a wall one sees those few dots round its border, and all the rest is painted behind the wall for nobody.
   So every large one is there in three ways: 1 whole, 2 only a narrow border of it, 3 only a wide one, BANDS metres. Drawn is one of them: a border wherever it hides that it is only that, which it
   does not where one looks along the wall so flatly that the border is thinner than the line, and where it saves more than its six triangles cost. The corners outside are the same three times,
   so the edge is the same dots. kind: which way, for each triangle. like: the first triangle of its face: each face is a cell by itself. room: how many square metres it has. And of every bundle of a black edge bundles() says how thin its thinnest triangle is */
const BANDS = [0, 0, .25, .8], WORTH = 450;
function* bordered(geometry) {
  /* An inset corner must lose its ink with the original corner. Without this attribute
     the entire batch stayed black until the sieve dropped it in a single frame. */
  const gone = geometry.attributes.gone?.array, fade = gone && Array.from(gone);
  const p = geometry.attributes.position.array, q = geometry.attributes.normal.array, all = geometry.index.array, pos = [], nor = [], out = [], kind = [], like = [], room = [], { reach } = geometry.userData, upTo = [], of = i => [p[i * 3], p[i * 3 + 1], p[i * 3 + 2]], less = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  for (let i = 0; i < all.length; i += 3) {
    if (!(i % (3 * 512))) yield;
    const [a, b, c, a2, c2, d] = all.subarray(i, i + 6), first = out.length / 3, put = (k, big, ...l) => { out.push(...l); for (let j = 0; j < l.length; j += 3) { kind.push(k); like.push(first); room.push(big); if (reach?.length) upTo.push(reach[i / 3]); } }; let cut = false;
    if (a === a2 && c === c2) {
      const Q = [a, b, c, d], P = Q.map(of), way = P.map((o, k) => less(P[(k + 1) % 4], o)), long = way.map(w => Math.hypot(...w)), n = cross(way[0], way[1]), m = cross(way[2], way[3]), wide = Math.min(...long), size = (Math.hypot(...n) + Math.hypot(...m)) / 2;
      if (wide > 1.2 && size > 3 && dot(n, m) > .99999 * Math.hypot(...n) * Math.hypot(...m)) {
        const rim = band => P.map((o, k) => { const u = way[k].map(x => x / long[k]), w = way[(k + 3) % 4].map(x => -x / long[(k + 3) % 4]), s = Math.hypot(...cross(u, w)); return o.map((x, j) => x + (u[j] + w[j]) * band / s); });
        const rims = [2, 3].map(k => rim(BANDS[k])).map(v => v.every((o, k) => dot(less(v[(k + 1) % 4], o), way[k]) > .2 * long[k] ** 2) ? v : null);
        if (rims[0]) { cut = true; put(1, size, a, b, c, a, c, d); rims.forEach((v, r) => { if (!v) { put(3, size, a, b, c, a, c, d); return; } const at = (p.length + pos.length) / 3; v.forEach((o, k) => { pos.push(...o); if (gone) fade.push(gone[Q[k]]); nor.push(q[Q[k] * 3], q[Q[k] * 3 + 1], q[Q[k] * 3 + 2]); }); put(r + 2, size, ...Q.flatMap((o, k) => { const j = (k + 1) % 4; return [o, Q[j], at + j, o, at + j, at + k]; })); }); }
      }
    }
    if (cut) i += 3; else put(0, 0, a, b, c);
  }
  const g = new THREE.BufferGeometry(), count = (p.length + pos.length) / 3; g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from([...p, ...pos]), 3)); g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from([...q, ...nor]), 3));
  if (gone) g.setAttribute('gone', new THREE.Float32BufferAttribute(fade, 1));
  g.setIndex(new THREE.BufferAttribute((count < 65536 ? Uint16Array : Uint32Array).from(out), 1)); g.boundingSphere = geometry.boundingSphere; g.userData.ways = { kind, like, room }; g.userData.reach = reach?.length ? upTo : reach; return g;
}
export function herd(list, index) {
  const parts = list.map(o => o.mid > o.from && o.mid < o.to ? 2 : 1), G = parts.reduce((a, b) => a + b, 0), C = list.length, from = new Uint32Array(G + 1), first = new Uint32Array(C + 1), box = new Float64Array(C * 6), fine = new Float32Array(G); let g = 0;
  list.forEach((o, i) => { from[g++] = o.from; if (parts[i] > 1) { fine[g] = o.wide; from[g++] = o.mid; } from[g] = o.to; first[i + 1] = g; box.set(o.box, i * 6); });
  return { index, from, way: new Float64Array(G * 6).map((_, i) => i % 6 === 5 ? 1e9 : 0), first, box, fine, tags: list.some(o => o.of) ? Uint8Array.from(list, o => o.of ?? 0) : null, C, G };
}

export function sieve(mesh, options) { return steps(sift(mesh, options)); }
/** The same work in pieces for landscapes. One material can have tens of thousands
    of triangles. Keep their order, even when building a single mesh takes several frames. */
export function* sift(mesh, { cell = 9, large = Infinity, distance, rim = 0, slack = rim ? .06 : 0, made } = {}) {
  const side = mesh.material.side, K = mesh.isLineSegments ? 2 : 3, back = side === THREE.BackSide, was = back && rim && mesh.geometry.attributes.normal ? yield* bordered(mesh.geometry) : mesh.geometry, both = !!made || K === 2 || side === THREE.DoubleSide, key = `${cell} ${large} ${both} ${distance}`; if (!MADE.has(was)) MADE.set(was, {});
  const { index, from, way, first, box, one, room, thin, fine, away, tags, C, G } = made ?? (MADE.get(was)[key] ??= yield* bundles(was, cell, both, K, large, distance));
  const g = new THREE.BufferGeometry(), out = index.slice(), order = new THREE.BufferAttribute(out, 1).setUsage(THREE.DynamicDrawUsage), on = new Uint8Array(G).fill(1), there = new Uint8Array(C).fill(1);
  for (const [name, a] of Object.entries(was.attributes)) g.setAttribute(name, a);
  g.setIndex(order); g.userData.whole = index; g.boundingSphere = was.boundingSphere; g.boundingBox = was.boundingBox; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();
  if (tags) { const of = g.userData.of = new Uint8Array(index.length / K); for (let i = 0; i < C; i++) for (let j = from[first[i]], end = from[first[i + 1]]; j < end; j += K) of[j / K] = tags[i]; }   /* whose each is, in the order of `whole` */
  /* Past the last corner that can still carry ink the shader discards the whole
     cell. Use its own distance here too, especially on a small screen. */
  const inkRange = g.attributes.gone && mesh.material.uniforms?.seen;
  mesh.geometry = g; let count = index.length, asked = -1, reach = 1, tried = false;
  return eye => {
    const range = distance ? detail.reach * (eye.zoom ?? 1) : inkRange?.value ?? pixel.reach;
    if (asked === eye.turn && (!away || reach === range && tried === trial)) return count / K;   /* he stands still */
    const { x: ex, y: ey, z: ez, planes: P, whole, gone, far } = eye, short = far < 1e9; let same = true; asked = eye.turn; reach = range;
    /* Keep the last real picture for the four metres of play. During and immediately after a trial
       the index may contain things that were absent from that picture. */
    const dot = stroke.value, testing = !!away && trial, skip = !testing && !tried; tried = testing;
    for (let i = 0, k = 0; i < C; i++, k += 6) {
      const x0 = box[k], y0 = box[k + 1], z0 = box[k + 2], x1 = box[k + 3], y1 = box[k + 4], z1 = box[k + 5]; let yes = 1;
      const d = Math.sqrt(Math.max(ex - x0, x1 - ex) ** 2 + Math.max(ey - y0, y1 - ey) ** 2 + Math.max(ez - z0, z1 - ez) ** 2), r = slack + d * rim;
      if (gone && tags?.[i]) for (let b = 0, m = tags[i]; m; b++, m >>= 1) if (m & 1 && gone[b] > d) { yes = 0; break; }   /* the one it stands in for is there himself, all the way to its furthest corner */
      if (!whole) {
        for (let q = 0; q < 20; q += 4) { const a = P[q], b = P[q + 1], c = P[q + 2]; if (a * (a > 0 ? x1 : x0) + b * (b > 0 ? y1 : y0) + c * (c > 0 ? z1 : z0) + P[q + 3] < -r) { yes = 0; break; } }
        if (yes && eye.hides(x0 - r, y0 - r, z0 - r, x1 + r, y1 + r, z1 + r)) yes = 0;
      }
      const near = yes && (fine || short || away?.[i]) ? Math.hypot(Math.max(x0 - ex, 0, ex - x1), Math.max(y0 - ey, 0, ey - y1), Math.max(z0 - ez, 0, ez - z1)) : 0;
      if (near > far) yes = 0;
      if (away?.[i] && near > (away[i] + (there[i] ? 4 : 0)) * reach) yes = 0;   /* four metres more once it is there: whoever stands just where it goes sees it come once */
      if (skip && !yes && !there[i]) continue; if (!testing) there[i] = yes;
      const line = thin ? 1.8 * Math.max(.02, 1.2 * d * dot) : 0;   /* so far a black edge may be from its shape. What is as thin as that may show its back though its shape does not: a pole */
      for (let j = first[i], end = first[i + 1], m = j * 6; j < end; j++, m += 6) {
        let see = yes; if (yes && !whole) { if (fine?.[j] && fine[j] < eye.least * near) { if (on[j]) { on[j] = 0; same = false; } continue; } const at = way[m] * ex + way[m + 1] * ey + way[m + 2] * ez, off = (way[m + 5] + (thin ? 2 * line / thin[j] : 0)) * d; if (back ? at - way[m + 4] - off > r : at - way[m + 3] + off < 0) see = 0; else if (one?.[j]) { const far = way[m + 3] - at, fits = k => far * (BANDS[k] - line) > d * line; if (one[j] !== (far * room[j] < WORTH * d ** 3 * pixel.value ** 2 ? 1 : fits(2) ? 2 : fits(3) ? 3 : 1)) see = 0; } }
        if (on[j] !== see) { on[j] = see; same = false; }
      }
    }
    if (!same) {
      count = 0; for (let i = 0; i < G; i++) if (on[i]) for (let j = from[i], end = from[i + 1]; j < end; j++) out[count++] = index[j];
      g.setDrawRange(0, count); mesh.layers.mask = count ? 1 : 0; if (count) { order.clearUpdateRanges(); order.addUpdateRange(0, count); order.needsUpdate = true; }
    }
    return count / K;
  };
}
export const whole = geometry => geometry.userData.whole ?? geometry.index?.array ?? null;
