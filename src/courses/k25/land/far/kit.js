/* What the far country is built of (docs/country.md): cheap pieces that put themselves into a mesh, on the very ground that is drawn (ground.js).
   A place is a file beside this one with two functions, called by far/index.js:

     export function build(kit, p, { self })             what stands still. It runs once for all regions and is kept: no Math.random, no lit in it.
     export function live(kit, { self, lit, mesh, tick }) what moves, for each region: mesh(name, p => …) → a THREE.Mesh, move it in tick((time, lit) => …)
                                                         and call its updateMatrix(). Nothing but the engine moves until lit says so (docs/country.md)
   All points are metres of the country: x east, z south. face: where a front looks, as everywhere in the game, 0 south, 90 east, 180 north, 270 west (degrees).
   poly: an outline [[x, z]…]. o: { tint, seed, … } with a good answer for what is left out. Colours: kit.K here, kit.C of country.js.

   p: THE HEAP        tri(a, b, c, tint, o)  quad(a, b, c, d, tint, o)  counter-clockwise from the side one sees. o.glow: it shines by itself, at night too
                      o.grain: metres of the fine pattern, for ground   add(SHAPES.x(), x, y, z, turn, size)
     p.part(name)     from here on it is a mesh of its own: one per side one can look to (what is not in the picture is not drawn), each under 60 KB
     p.wire(points, { tint, far })    a line one dot thin, up to far metres from the eye (700)      p.smoke(x, y, z, { size })     rises for ever
     p.lamp(x, y, z, { r, on, tint })  a light one sees from everywhere, never smaller than a dot. on: a word of lit, '!word': until then, or nothing: it always burns
     p.size           triangles so far
   GROUND             ground(x, z)   low(points) the lowest of them   along(points, step) → a way cut in pieces   inPoly(x, z, poly)   rect(x, z, w, d, face) → poly
     drape(p, poly, tint, { grain, lift })               a patch of colour that lies on the hills as they are
     road(p, points, { wide, tint })                     stream(p, points, { wide })       strand(p, points, { wide })
     terraces(p, poly, { every, h, tint })               walls of dry stone along the hillside, one each so many metres up. Exactly level
     fields(p, [a, b, c, d], { cols, rows, tints, hedge })   parcels between four corners, with hedges between them
   GREEN              wood(p, poly, { h, step, tints })  one mass with a ragged edge. step: how wide a crown is. The price is area / step² × 2
     clump(p, x, z, { n, r, h })                         a few round crowns grown together, 30 triangles each: beside a house, near by
     hedge(p, points, { h, wide, tint })                 rows(p, poly, { dir, gap, h, wide, every, tint })   a vineyard. every: metres between two trees: an orchard
   HOUSES             house(p, x, z, { w, d, h, face, roof: 'gable' | 'flat', walls, top, lit, pane })   lit: how many of its windows. pane: how wide one is
     farm(p, x, z, { face })                             house, barn, a few trees, smoke
     town(p, { at: [x, z], wide, deep, face, count, … }) → [{ x, y, z, w, d, h }…]     in rows up the slope, all looking the same way
     chapel, clock(p, x, y, z, { r, face })              the clock of this country, always 7:12
   MACHINES           viaduct(p, [x, z], [x, z], { deck, spans, wide, rise })    pylon(p, x, z, { h, face, solid })  pylons(p, points, { h, every })  with its wires
     tunnel(p, x, y, z, { face })     wagons(n) and trainLights(p, x, y, z, yaw, n)  the long red train     beam(p, a, b, thick, tint)   a bar between two points: scaffolds, cranes, spokes */
import { placed, pose } from '../../../../engine/shapes.js';
import { C, SHAPES, box, drum, gable } from '../country.js';
import { coast, terrain, under } from './ground.js';

const R = Math.PI / 180, TAU = Math.PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
/** Chance that is the same every time. */
export const dice = seed => { let s = (seed * 7919 + 13) % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
const hash = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return v - Math.floor(v); };

/** Colours of the far country: few, and near to each other. What glows is the only thing that is bright. */
export const K = {
  /* the last of the three is its edge */ wood: ['#74883f', '#6a7e3f', '#566a3b'], pine: ['#5b774a', '#527047', '#435d42'], dusk: ['#6f7159', '#696b55', '#5f6150'], olive: '#8d9a56', vine: '#8f9c48', hedge: '#7f8c48',
  fields: ['#c3b45e', '#b4aa58', '#d2b865', '#a3a254', '#bfa25a'], meadow: '#a8ab58', plough: '#b08a5c', road: '#dcbf92', path: '#cbb27e', wall: '#cdb28c', strand: '#e4cf9e', stream: '#8e93bd',
  lime: '#f8e8da', plaster: ['#f8e8da', '#f3dcc8', '#f6e2d0', '#ecd0bf'], tile: ['#bf5f43', '#b5573e', '#c86a49'], flat: '#ddc3a4', stone: '#d8bfa6', stoneDark: '#a88c86', pane: '#b39ba6', glow: '#ffdf8c', iron: '#574f63', train: '#a8342e', trainDark: '#6e2430', smoke: '#fff0e2'
};

/* ---------- Ground ---------- */
export const ground = (x, z) => terrain(x, z) ?? 1;
const EYE = [80, 0], lifted = (x, z) => .22 + Math.hypot(x - EYE[0], z - EYE[1]) / 1100;   /* further away the depth is coarser */
export const low = pts => Math.min(...pts.map(([x, z]) => ground(x, z)));
export const inPoly = (x, z, poly) => { let odd = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [a, b] = poly[i], [c, d] = poly[j]; if (b > z !== d > z && x < a + (c - a) * (z - b) / (d - b)) odd = !odd; } return odd; };
const bounds = poly => { const xs = poly.map(q => q[0]), zs = poly.map(q => q[1]); return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) }; };
const area = poly => poly.reduce((s, [x, z], i) => { const [a, b] = poly[(i + 1) % poly.length]; return s + x * b - a * z; }, 0) / 2;
/** Looking the way of face, right is on the right hand. */
const way = face => { const a = face * R; return { f: [Math.sin(a), Math.cos(a)], r: [-Math.cos(a), Math.sin(a)] }; };
export const rect = (x, z, w, d, face = 0) => { const { f, r } = way(face); return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + r[0] * a * w / 2 + f[0] * b * d / 2, z + r[1] * a * w / 2 + f[1] * b * d / 2]); };
export function along(pts, step = 24) {
  const out = [pts[0]];
  pts.slice(1).forEach(([x, z], i) => { const [a, b] = pts[i], n = Math.max(1, Math.round(Math.hypot(x - a, z - b) / step)); for (let k = 1; k <= n; k++) out.push([lerp(a, x, k / n), lerp(b, z, k / n)]); });
  return out;
}
/** A way without corners through the points. */
export const smooth = (pts, n = 4) => { const at = i => pts[clamp(i, 0, pts.length - 1)], out = []; for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]; out.push([0, 1].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3))); } out.push(pts.at(-1)); return out; };
/** The part of an outline that lies on the left of a line. */
const half = (poly, [ax, az], [bx, bz]) => { const out = [], s = ([x, z]) => (bx - ax) * (z - az) - (bz - az) * (x - ax); for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = s(p), b = s(q); if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) { const t = a / (a - b); out.push([lerp(p[0], q[0], t), lerp(p[1], q[1], t)]); } } return out; };
/** An outline in pieces that have no hollow. */
function pieces(poly) {
  const l = area(poly) < 0 ? [...poly].reverse() : [...poly], turn = (a, b, c) => (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]);
  if (l.every((b, i) => turn(l[(i + l.length - 1) % l.length], b, l[(i + 1) % l.length]) >= -1e-6)) return [l];
  const out = [], q = [...l];
  for (let n = 0; q.length > 3 && n < 200; n++) { const i = q.findIndex((b, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; return turn(a, b, c) > 0 && !q.some(o => o !== a && o !== b && o !== c && turn(a, b, o) >= 0 && turn(b, c, o) >= 0 && turn(c, a, o) >= 0); }); if (i < 0) break; out.push([q[(i + q.length - 1) % q.length], q[i], q[(i + 1) % q.length]]); q.splice(i, 1); }
  return [...out, q];
}
export function drape(p, poly, tint, { grain = 14, lift, layer = 0, glow } = {}) {
  /* Roads cross fields, and a farmyard can lie on both. Space the layers by the depth precision at the far end of the walk. */
  for (const piece of pieces(poly)) under(bounds(piece), (a, b, c) => {
    let q = piece; const t = [[a[0], a[2]], [b[0], b[2]], [c[0], c[2]]]; if (area(t) < 0) t.reverse();
    for (let i = 0; i < 3 && q.length > 2; i++) q = half(q, t[i], t[(i + 1) % 3]);
    if (q.length < 3 || Math.abs(area(q)) < .4) return;
    const e = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
    const v = q.map(([x, z]) => [x, a[1] - (n[0] * (x - a[0]) + n[2] * (z - a[2])) / n[1] + (lift ?? lifted(x, z) + layer * (.035 + (x * x + z * z) * .0000009)), z]);
    for (let i = 1; i + 1 < v.length; i++) p.tri(v[0], v[i + 1], v[i], tint, { grain, glow });
  });
}
/** What of the line from a to b lies in the outline: [from, to] as parts of it. */
const spans = (a, b, poly) => { const t = [0, 1]; for (let i = 0; i < poly.length; i++) { const c = poly[i], d = poly[(i + 1) % poly.length], ex = b[0] - a[0], ez = b[1] - a[1], fx = d[0] - c[0], fz = d[1] - c[1], k = ex * fz - ez * fx; if (Math.abs(k) < 1e-9) continue; const s = ((c[0] - a[0]) * fz - (c[1] - a[1]) * fx) / k, u = ((c[0] - a[0]) * ez - (c[1] - a[1]) * ex) / k; if (s > 0 && s < 1 && u >= 0 && u <= 1) t.push(s); } t.sort((x, y) => x - y); return t.slice(1).map((v, i) => [t[i], v]).filter(([u, v]) => v - u > 1e-6 && inPoly(lerp(a[0], b[0], (u + v) / 2), lerp(a[1], b[1], (u + v) / 2), poly)); };
/** Left and right edge of a band along a way. */
const edges = (pts, wide) => pts.map((q, i) => { const a = pts[i - 1] ?? q, b = pts[i + 1] ?? q, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = (typeof wide === 'function' ? wide(i / (pts.length - 1)) : wide) / 2; return [[q[0] + (b[1] - a[1]) / l * w, q[1] - (b[0] - a[0]) / l * w], [q[0] - (b[1] - a[1]) / l * w, q[1] + (b[0] - a[0]) / l * w]]; });
export function road(p, pts, { wide = 5, tint = K.road, step = 30, curved = true, ...o } = {}) { const e = edges(along(curved && pts.length > 2 ? smooth(pts) : pts, step), wide); for (let i = 0; i + 1 < e.length; i++) drape(p, [e[i][0], e[i + 1][0], e[i + 1][1], e[i][1]], tint, { grain: 9, layer: 1, ...o }); }
export const stream = (p, pts, o = {}) => road(p, pts, { wide: t => 4 + 9 * (1 - t), tint: K.stream, grain: 0, ...o });
export const strand = (p, pts, o = {}) => road(p, pts, { wide: 7, tint: K.strand, ...o });
export function terraces(p, poly, { every = 5, h = 1.5, tint = K.wall, from = 0 } = {}) {
  under(bounds(poly), (a, b, c) => {
    const y0 = Math.min(a[1], b[1], c[1]), y1 = Math.max(a[1], b[1], c[1]);
    for (let y = Math.ceil((y0 - from) / every) * every + from; y < y1; y += every) {
      const cut = []; for (const [u, v] of [[a, b], [b, c], [c, a]]) if (u[1] >= y !== v[1] >= y) { const t = (y - u[1]) / (v[1] - u[1]); cut.push([lerp(u[0], v[0], t), lerp(u[2], v[2], t)]); }
      if (cut.length < 2) continue;
      let [q, r] = cut; const up = [a, b, c].reduce((m, v) => v[1] > m[1] ? v : m); if ((r[0] - q[0]) * (up[2] - q[1]) - (r[1] - q[1]) * (up[0] - q[0]) < 0) [q, r] = [r, q];
      for (const [s, t] of spans(q, r, poly)) { const u = [lerp(q[0], r[0], s), lerp(q[1], r[1], s)], v = [lerp(q[0], r[0], t), lerp(q[1], r[1], t)]; p.quad([u[0], y + h, u[1]], [v[0], y + h, v[1]], [v[0], y - .4, v[1]], [u[0], y - .4, u[1]], tint); }
    }
  });
}

/* ---------- Green ---------- */
export function wood(p, poly, { h = 9, step = 9, tints = K.wood, seed = 1, spire = .38 } = {}) {
  /* Crowns on a slanted net, some high and some low, so that it is leaves and no rock; the first ones outside are pulled in and down to the ground: that is the edge. */
  const { x0, x1, z0, z1 } = bounds(poly), dz = step * .87, node = (i, j) => { const x = x0 + (i + (j & 1) / 2 + (hash(i + seed, j) - .5) * .55) * step, z = z0 + (j + (hash(j, i - seed) - .5) * .55) * dz; return { x, z, in: inPoly(x, z, poly), up: h * (1 - spire * (hash(i * 3 + seed, j * 5) < .42 ? 1 : 0) + .22 * hash(j, i + seed)) }; };
  const nx = Math.ceil((x1 - x0) / step) + 2, nz = Math.ceil((z1 - z0) / dz) + 2, net = Array.from({ length: nz + 1 }, (_, j) => Array.from({ length: nx + 1 }, (_, i) => node(i - 1, j - 1)));
  const around = (i, j) => { const k = (j - 1) & 1 ? 1 : 0; return [[i - 1, j], [i + 1, j], [i - 1 + k, j - 1], [i + k, j - 1], [i - 1 + k, j + 1], [i + k, j + 1]].map(([a, b]) => net[b]?.[a]).filter(Boolean); };
  net.forEach((row, j) => row.forEach((n, i) => { if (!n.in) { const by = around(i, j).filter(o => o.in); if (by.length) { const mx = by.reduce((s, o) => s + o.x, 0) / by.length, mz = by.reduce((s, o) => s + o.z, 0) / by.length; n.p = [lerp(n.x, mx, .55), 0, lerp(n.z, mz, .55)]; n.p[1] = ground(n.p[0], n.p[2]) - .8; } } else n.p = [n.x, ground(n.x, n.z) + n.up, n.z]; }));
  const put = (a, b, c, k) => { if ((a.in || b.in || c.in) && a.p && b.p && c.p) p.tri(a.p, b.p, c.p, a.in && b.in && c.in ? tints[Math.floor(k * (tints.length - 1))] : tints.at(-1)); };
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = net[j][i], b = net[j][i + 1], c = net[j + 1][i], d = net[j + 1][i + 1], k = hash(i + seed, j * 2), l = hash(i, j * 2 + seed); if ((j - 1) & 1) { put(a, d, b, k); put(a, c, d, l); } else { put(a, c, b, k); put(b, c, d, l); } }
}
/** A few round crowns that grow together: beside a house, at a bend of the road. n: how many, r: how wide the largest. */
export function clump(p, x, z, { n = 3, r = 4, h = 7, seed = 1, tints = K.wood } = {}) {
  for (let i = 0; i < n; i++) {
    const k = hash(i, seed), a = i * 2.4 + seed, u = i ? r * 1.15 : 0, cx = x + Math.sin(a) * u, cz = z + Math.cos(a) * u, R1 = r * (i ? .6 + .3 * k : 1), H = h * (i ? .55 + .3 * k : 1), y = ground(cx, cz) - .4, ring = (d, v) => [0, 1, 2, 3, 4, 5].map(j => { const t = j / 6 * TAU + k; return [cx + Math.sin(t) * d, y + v, cz + Math.cos(t) * d]; }), A = ring(R1 * .72, 0), B = ring(R1, H * .5), D = ring(R1 * .55, H * .9), top = [cx, y + H, cz];
    for (let j = 0; j < 6; j++) { const m = (j + 1) % 6; p.quad(A[j], A[m], B[m], B[j], tints.at(-1)).quad(B[j], B[m], D[m], D[j], tints[1]).tri(D[j], D[m], top, tints[0]); }
  }
}
export function hedge(p, pts, { h = 2, wide = 2.6, tint = K.hedge, step = 11, seed = 1 } = {}) {
  const l = along(pts, step), e = edges(l, wide), top = l.map(([x, z], i) => [x, ground(x, z) + h * (.65 + .7 * hash(i + seed, Math.round(x + z))), z]), g = ([x, z]) => [x, ground(x, z) - .3, z];
  for (let i = 0; i + 1 < l.length; i++) { p.quad(top[i], top[i + 1], g(e[i + 1][0]), g(e[i][0]), tint); p.quad(top[i + 1], top[i], g(e[i][1]), g(e[i + 1][1]), tint); }
}
export function rows(p, poly, { dir = 0, gap = 5, h = 1.5, wide = 1.8, every = 0, rooted = false, tint = K.vine, seed = 1 } = {}) {
  const { f, r } = way(dir), dots = poly.map(([x, z]) => [x * f[0] + z * f[1], x * r[0] + z * r[1]]), a0 = Math.min(...dots.map(d => d[0])) - 1, a1 = Math.max(...dots.map(d => d[0])) + 1, b0 = Math.min(...dots.map(d => d[1])), b1 = Math.max(...dots.map(d => d[1])), at = (a, b) => [f[0] * a + r[0] * b, f[1] * a + r[1] * b];
  let n = 0;
  for (let b = b0 + gap / 2; b < b1; b += gap) for (const [s, t] of spans(at(a0, b), at(a1, b), poly)) {
    const from = lerp(a0, a1, s), to = lerp(a0, a1, t);
    if (!every) { hedge(p, [at(from, b), at(to, b)], { h, wide, tint, step: 22, seed: seed + n++ }); continue; }
    for (let a = from + every / 2; a < to; a += every) {
      const k = hash(n++, seed), [x, z] = at(a + (k - .5) * every * .2, b), y = ground(x, z), w = wide / 2 * (.85 + k * .3), u = h * (.85 + k * .3), t = k * 1.5, ring = (r, v) => [0, 1, 2, 3].map(i => [x + Math.cos(t - i * Math.PI / 2) * r, y + v, z + Math.sin(t - i * Math.PI / 2) * r]), low = rooted ? ring(w * .28, -.2) : ring(w * .8, u * .18), mid = ring(w, u * .55), o = [x, y + u, z];
      for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; p.quad(low[i], low[j], mid[j], mid[i], tint).tri(o, mid[i], mid[j], tint); }
    }
  }
}
export function fields(p, [a, b, c, d], { cols = 4, rows: n = 3, tints = K.fields, hedge: green = K.hedge, seed = 1, grain = 7, h = 1.9 } = {}) {
  const r = dice(seed), at = (s, t) => [0, 1].map(k => lerp(lerp(a[k], b[k], s), lerp(d[k], c[k], s), t)), S = Array.from({ length: n + 1 }, () => Array.from({ length: cols + 1 }, (_, i) => clamp((i + (i && i < cols ? (r() - .5) * .5 : 0)) / cols))), T = Array.from({ length: n + 1 }, (_, j) => clamp((j + (j && j < n ? (r() - .5) * .4 : 0)) / n)), q = (i, j) => at(S[j][i], T[j]);
  let last = -1; for (let j = 0; j < n; j++) for (let i = 0; i < cols; i++) { let k = Math.floor(r() * tints.length); if (k === last) k = (k + 1) % tints.length; last = k; drape(p, [q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1)], tints[k], { grain, layer: -1 }); }
  if (green) for (let j = 0; j <= n; j++) for (let i = 0; i <= cols; i++) { if (i < cols && r() < .85) hedge(p, [q(i, j), q(i + 1, j)], { h, tint: green, seed: i + j * 9 }); if (j < n && r() < .7) hedge(p, [q(i, j), q(i, j + 1)], { h, tint: green, seed: i * 5 + j }); }
}

/* ---------- Houses ---------- */
const at = (parts, x, y, z, face = 0, size = 1) => { const m = pose(x, y, z, face * R, size); return parts.map(q => ({ s: placed(q.s, m), tint: q.tint })); };
/** A window in a wall, a hand before it. */
export function pane(p, x, y, z, face, w, h, lit) { const { f, r } = way(face), g = .12, q = (a, b) => [x + r[0] * a + f[0] * g, y + b, z + r[1] * a + f[1] * g]; p.quad(q(-w / 2, 0), q(-w / 2, h), q(w / 2, h), q(w / 2, 0), lit ? K.glow : K.pane, lit ? { glow: true } : {}); }
export function house(p, x, z, { w = 9, d = 7, h = 6.4, face = 0, roof = 'gable', walls = K.lime, top = K.tile[0], lit = 1, pane: wide = 1.5, seed = 1, y = ground(x, z), foot = Math.min(y, low(rect(x, z, w, d, face))) - 1, blind = false } = {}) {
  const parts = [{ s: box(-w / 2, w / 2, foot - y, h, -d / 2, d / 2, 'y' + (roof === 'gable' ? 'Y' : '')), tint: walls }];
  if (roof === 'gable') parts.push({ s: gable(-w / 2 - .4, w / 2 + .4, h, h + d * .3, -d / 2 - .5, d / 2 + .5), tint: top }); else parts.push({ s: box(-w / 2 - .15, w / 2 + .15, h, h + .5, -d / 2 - .15, d / 2 + .15, 'y'), tint: top });
  p.add(at(parts, x, y, z, face));
  if (!blind) { const { f, r } = way(face), floors = Math.max(1, Math.round(h / 3.2)), n = Math.max(1, Math.floor(w / (wide * 2.4))), dark = []; for (let i = 0; i < floors * n; i++) dark.push(i); const k = dice(seed), on = new Set(); for (let i = 0; i < lit && dark.length; i++) on.add(dark.splice(Math.floor(k() * dark.length), 1)[0]); for (let i = 0; i < floors * n; i++) { const a = ((i % n) + .5) / n * w - w / 2; pane(p, x + r[0] * a + f[0] * d / 2, y + Math.floor(i / n) * 3.2 + 1.1, z + r[1] * a + f[1] * d / 2, face, wide, Math.min(1.7, wide * 1.1), on.has(i)); } }
  return { x, y, z, w, d, h };
}
/** A white one with a blue dome; big: how much larger than the one on the hill. */
export const chapel = (p, x, z, { face = 0, size = 1.5 } = {}) => p.add(SHAPES.chapel(), x, ground(x, z), z, (face + 90) * R, size);
export function farm(p, x, z, { face = 0, seed = 1, walls = K.lime, trees = true, smoke = true, pane: wide = 1.6 } = {}) {
  const { f, r } = way(face), q = (a, b) => [x + r[0] * a + f[0] * b, z + r[1] * a + f[1] * b], [bx, bz] = q(12, -2);
  drape(p, rect(...q(5, 3), 30, 20, face), K.path, { grain: 6, layer: 2 });
  house(p, x, z, { w: 11, d: 7.4, h: 6.4, face, walls, seed, lit: 2, pane: wide }); house(p, bx, bz, { w: 7, d: 12, h: 4.4, face, walls: K.stone, top: K.tile[1], seed, blind: true });
  const [cx, cz] = q(3, 0); p.add([{ s: box(-.7, .7, 6, 10, -.7, .7), tint: K.stone }], cx, ground(x, z), cz, face * R); if (smoke) p.smoke(cx, ground(x, z) + 10.4, cz);
  if (trees) wood(p, [q(-10, -14), q(20, -15), q(19, -8), q(4, -7), q(-9, -5)], { h: 8, step: 7, seed });
}
export function town(p, { at: [x, z], wide = 90, deep = 60, face = 0, count = 24, seed = 1, roof = 'gable', walls = K.plaster, tops = roof === 'gable' ? K.tile : [K.flat], lit = .45, pane: panes = 1.7, clear = () => false, floors = [1, 3], row = 13 } = {}) {
  /* Rows along the slope, the lowest first and each a little shorter than the one below it; no two neighbours of the same height. */
  const r = dice(seed), { f, r: side } = way(face), all = [], n = Math.max(1, Math.round(deep / row)); let last = 0;
  for (let j = 0; j < n; j++) {
    const b = deep / 2 - (j + .5) * row, long = wide * Math.sqrt(1 - (j / n * .92) ** 2) * (.88 + r() * .17);
    for (let a = -long / 2 + r() * 6; a < long / 2 && all.length < count;) {
      const w = 7 + r() * 4.5, d = 6.5 + r() * 2, m = a + w / 2, g = b + (r() - .5) * 3; let k = floors[0] + Math.floor(r() * (floors[1] - floors[0] + 1)); if (k === last && floors[1] > floors[0]) k = k === floors[1] ? k - 1 : k + 1; last = k;
      a += w + (r() < .3 ? 2 + r() * 5 : .2);
      const px = x + side[0] * m + f[0] * g, pz = z + side[1] * m + f[1] * g; if (clear(px, pz)) continue;
      all.push(house(p, px, pz, { w, d, h: k * 3.2, face: face + (r() - .5) * 10, roof, walls: walls[Math.floor(r() * walls.length)], top: tops[Math.floor(r() * tops.length)], lit: r() < lit ? 1 + Math.floor(r() * 2) : 0, pane: panes, seed: seed + all.length }));
    }
  }
  return all;
}
/** White, a dark rim, and as late as everywhere: 7:12. x, y, z: its middle, face: where it looks. */
export function clock(p, x, y, z, { r = 8, face = 0, rim = C.ink, light = true } = {}) {
  const { f, r: left } = way(face), side = left.map(v => -v), q = (a, d, g) => [x + side[0] * Math.sin(a) * d + f[0] * g, y + Math.cos(a) * d, z + side[1] * Math.sin(a) * d + f[1] * g], n = 20, o = light ? { glow: true } : {};
  const disc = (d, g, tint, o) => { for (let i = 0; i < n; i++) p.tri(q(0, 0, g), q((i + 1) / n * TAU, d, g), q(i / n * TAU, d, g), tint, o); }, bar = (a, from, to, w, g) => { const v = (d, s) => [x + side[0] * (Math.sin(a) * d + Math.cos(a) * s) + f[0] * g, y + Math.cos(a) * d - Math.sin(a) * s, z + side[1] * (Math.sin(a) * d + Math.cos(a) * s) + f[1] * g]; p.quad(v(from, -w), v(from, w), v(to, w), v(to, -w), rim, { light: false }); };
  disc(r * 1.13, .1, rim, { light: false }); disc(r, .4, '#fff0cf', o);
  for (let i = 0; i < 12; i++) bar(i / 12 * TAU, r * (i % 3 ? .84 : .74), r * .94, r * (i % 3 ? .025 : .05), .7);
  bar((7 + 12 / 60) / 12 * TAU, -r * .12, r * .52, r * .075, .8); bar(12 / 60 * TAU, -r * .14, r * .8, r * .05, .9);
}

/* ---------- Machines ---------- */
/** A bar between two points, three-sided. */
export function beam(p, a, b, thick = .5, tint = K.iron, o) {
  const d = b.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1, u = d.map(v => v / l), s = Math.abs(u[1]) > .9 ? [1, 0, 0] : [0, 1, 0], cross = (m, n) => [m[1] * n[2] - m[2] * n[1], m[2] * n[0] - m[0] * n[2], m[0] * n[1] - m[1] * n[0]], e = cross(u, s), k = Math.hypot(...e), v = e.map(c => c / k), w = cross(u, v), ring = q => [0, 1, 2].map(i => { const t = i / 3 * TAU; return q.map((c, j) => c + (v[j] * Math.cos(t) + w[j] * Math.sin(t)) * thick); }), A = ring(a), B = ring(b);
  for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; p.quad(A[i], A[j], B[j], B[i], tint, o); }
}
/** Arches from bank to bank. deck: how high the rails lie. → at(t): [x, y, z] on the rails, 0 to 1, and its yaw */
export function viaduct(p, a, b, { deck = 30, spans: n = 9, wide = 6, tint = K.stone, shade = K.stoneDark, pier = 3.4, rise = 0 } = {}) {   /* rise: metres that its top is higher at a. The arches stay level */
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], v = (t, s, y) => [a[0] + u[0] * t - u[1] * s, y, a[1] + u[1] * t + u[0] * s], step = l / n, r = (step - pier) / 2, crown = deck - 2, W = wide / 2, top = t => deck + rise * (1 - t / l), face = (s, q, k = tint) => s > 0 ? p.quad(...q, k) : p.quad(...[...q].reverse(), k);
  for (let i = 0; i <= n; i++) {
    const t = i * step, y0 = Math.min(ground(...[0, 2].map(k => v(t, W, 0)[k])), ground(...[0, 2].map(k => v(t, -W, 0)[k]))) - 2, y1 = crown - r, h = pier / 2, g = h * 1.25; if (y0 > y1) continue;
    for (const s of [1, -1]) { face(s, [v(t - g, s * W * 1.1, y0), v(t + g, s * W * 1.1, y0), v(t + h, s * W, y1), v(t - h, s * W, y1)]); face(s, [v(t + s * g, -W * 1.1, y0), v(t + s * g, W * 1.1, y0), v(t + s * h, W, y1), v(t + s * h, -W, y1)].reverse(), shade); }
  }
  for (let i = 0; i < n; i++) { const m = (i + .5) * step, k = 6, q = j => { const c = Math.PI * (1 - j / k); return [m + Math.cos(c) * r, crown - r + Math.sin(c) * r]; }; for (let j = 0; j < k; j++) { const [t0, y0] = q(j), [t1, y1] = q(j + 1); for (const s of [1, -1]) face(s, [v(t0, s * W, y0), v(t1, s * W, y1), v(t1, s * W, top(t1)), v(t0, s * W, top(t0))]); p.quad(v(t0, -W, y0), v(t1, -W, y1), v(t1, W, y1), v(t0, W, y0), shade); } }
  for (const s of [1, -1]) { for (let i = 0; i <= n; i++) { const t = i * step, h = pier / 2; face(s, [v(t - h, s * W, crown - r), v(t + h, s * W, crown - r), v(t + h, s * W, top(t + h)), v(t - h, s * W, top(t - h))]); } const e = h2(pier); face(s, [v(-e, s * (W + .5), top(-e)), v(l + e, s * (W + .5), top(l + e)), v(l + e, s * (W + .5), top(l + e) + 1.2), v(-e, s * (W + .5), top(-e) + 1.2)], K.lime); }
  p.quad(v(-2, W + .5, top(-2) + .2), v(l + 2, W + .5, top(l + 2) + .2), v(l + 2, -W - .5, top(l + 2) + .2), v(-2, -W - .5, top(-2) + .2), shade);
  return { length: l, at: t => { const [x, y, z] = v(l * t, 0, top(l * t) + .2); return { x, y, z, yaw: Math.atan2(u[0], u[1]) }; } };
}
const h2 = v => v / 2;
/** Where the rails go into the hill: a stone front with a dark mouth, at the height y, looking the way of face. Put it where the ground is higher than y + 8. */
export function tunnel(p, x, y, z, { face = 0, w = 9, h = 7.4 } = {}) {
  const { f, r } = way(face), q = (a, b, g) => [x + r[0] * a + f[0] * g, y + b, z + r[1] * a + f[1] * g], n = 6, arch = Array.from({ length: n + 1 }, (_, i) => { const a = Math.PI * i / n; return [Math.cos(a) * 2.8, 3.4 + Math.sin(a) * 2.8]; });
  p.add(at([{ s: box(-w / 2, w / 2, -4, h, -7, 0), tint: K.stone }, { s: box(-w / 2 - .4, w / 2 + .4, h, h + .8, -1.4, .5, ''), tint: K.lime }], x, y, z, face));
  p.quad(q(2.8, 0, .7), q(-2.8, 0, .7), q(-2.8, 3.4, .7), q(2.8, 3.4, .7), K.trainDark, { light: false }); for (let i = 1; i < n; i++) p.tri(q(2.8, 3.4, .7), q(arch[n - i][0] * 1, arch[n - i][1], .7), q(arch[n - i - 1][0], arch[n - i - 1][1], .7), K.trainDark, { light: false });
}
/** The long train, its engine first, at 0, 0, 0 and going to +z: { s, tint } parts for p.add(…, x, y, z, yaw). n: wagons. */
export function wagons(n = 5, { long = 13, h = 4.2, w = 3.2, tint = K.train, dark = K.trainDark } = {}) {
  const out = [{ s: box(-w / 2, w / 2, .8, h * .72, -long * .5, long * .32), tint: dark }, { s: box(-w / 2, w / 2, h * .72, h + .5, -long * .5, -long * .1), tint: dark }, { s: drum(h * .7, h + 1, .5, .7, 6, 0, long * .2), tint: K.iron }];
  for (let i = 1; i <= n; i++) { const m = -i * (long + 1.2) + .6; out.push({ s: box(-w / 2, w / 2, .8, h, m - long / 2, m + long / 2), tint }, { s: box(-w / 2 - .2, w / 2 + .2, h, h + .5, m - long / 2, m + long / 2, ''), tint: dark }); }
  return out;
}
/** Its windows, lit: put them right after p.add(wagons(n), x, y, z, yaw). */
export function trainLights(p, x, y, z, yaw, n = 5, { long = 13, h = 4.2, w = 3.2, each = 4 } = {}) { const f = [Math.sin(yaw), Math.cos(yaw)], r = [-f[1], f[0]], face = yaw / R; for (let i = 1; i <= n; i++) for (let k = 0; k < each; k++) for (const s of [1, -1]) { const m = -i * (long + 1.2) + .6 + ((k + .5) / each - .5) * long * .9; pane(p, x + f[0] * m + r[0] * s * w / 2, y + h * .48, z + f[1] * m + r[1] * s * w / 2, face - s * 90, long / each * .62, h * .3, true); } }
export function pylon(p, x, z, { h = 28, face = 0, solid = false, y = ground(x, z), far = 1500 } = {}) {
  const { f, r } = way(face), w = h * .13, q = (a, b, u) => [x + r[0] * a + f[0] * b, y + u, z + r[1] * a + f[1] * b], arms = [[.7, .2], [.84, .24], [.97, .15]], line = (...pts) => solid ? pts.slice(1).forEach((v, i) => beam(p, pts[i], v, h * .011)) : p.wire(pts, { far });
  for (const a of [-1, 1]) { if (solid) for (const b of [-1, 1]) line(q(a * w, b * w, -1), q(0, 0, h)); else line(q(a * w, 0, -1), q(a * w * .3, 0, h * .66), q(0, 0, h * 1.04)); }
  for (const u of [.18, .38, .56]) { const k = w * (1 - u * .95), l = w * (1 - (u + .19) * .95); line(q(-k, 0, h * u), q(k, 0, h * u), q(-l, 0, h * (u + .19))); }
  for (const [u, a] of arms) line(q(-h * a, 0, h * u), q(h * a, 0, h * u));
  return arms.flatMap(([u, a]) => [-1, 1].map(s => q(s * h * a, 0, h * u - h * .03)));
}
/** A line of them over the hills, one each so many metres, with the wires hanging between. */
export function pylons(p, pts, { h = 28, every = 110, solid = false, ends, far = 1500, wires = 760 } = {}) {
  const l = along(pts, every), feet = l.map(([x, z], i) => { const a = l[i - 1] ?? l[i], b = l[i + 1] ?? l[i]; return pylon(p, x, z, { h, solid, far, face: Math.atan2(b[0] - a[0], b[1] - a[1]) / R }); });
  if (ends) feet.push(ends);
  feet.slice(1).forEach((b, i) => { for (const k of [0, 1, 4]) { const a = feet[i][k], c = b[k] ?? b[0], sag = Math.hypot(c[0] - a[0], c[2] - a[2]) * .045; p.wire([a, ...[.25, .5, .75].map(t => [lerp(a[0], c[0], t), lerp(a[1], c[1], t) - sag * 4 * t * (1 - t), lerp(a[2], c[2], t)]), c], { far: wires }); } });
  return l;
}
/** One of the grids of ground.js as triangles. tint(x, y, z, i, j, k) → a colour. */
export function land(p, patch, tint, { grain = 14, skip = () => false } = {}) {
  for (let i = 0; i + 1 < patch.us.length; i++) for (let j = 0; j + 1 < patch.vs.length; j++) { if (skip(i, j)) continue; const q = (i, j) => { const [x, z] = patch.at(patch.us[i], patch.vs[j]); return [x, patch.H[i][j], z]; }, a = q(i, j), b = q(i, j + 1), c = q(i + 1, j + 1), d = q(i + 1, j); [[a, b, c], [a, c, d]].forEach((t, k) => { const m = [0, 1, 2].map(n => (t[0][n] + t[1][n] + t[2][n]) / 3); p.tri(...t, tint(...m, i, j, k), { grain }); }); }
}
/** A crest far off: [[x, z, height]…], and the slope below it on the side of the point `to`. */
export function range(p, pts, { deep = 260, tint = C.ridge, foot = C.hill2, to = [-300, 0], grain = 40 } = {}) {
  const q = pts.map(([x, z, h], i) => { const l = Math.hypot(to[0] - x, to[1] - z), u = [(to[0] - x) / l, (to[1] - z) / l], k = .3 + .12 * Math.sin(i * 2.7); return [[x, h, z], [x + u[0] * deep * k, h * .52, z + u[1] * deep * k], [x + u[0] * deep, 0, z + u[1] * deep]]; });
  for (let i = 0; i + 1 < q.length; i++) for (let k = 0; k < 2; k++) { const [a, b, c, d] = [q[i][k], q[i][k + 1], q[i + 1][k + 1], q[i + 1][k]], t = k ? foot : tint, o = { grain }, facing = (b[0] - a[0]) * (d[2] - a[2]) - (b[2] - a[2]) * (d[0] - a[0]); if (facing < 0) p.quad(a, b, c, d, t, o); else p.quad(a, d, c, b, t, o); }
}
/* country.js reads this file before its own colours are there: so they are asked for when they are used. */
export const kit = { K, get C() { return C; }, get SHAPES() { return SHAPES; }, get box() { return box; }, get drum() { return drum; }, get gable() { return gable; }, dice, coast, ground, low, along, smooth, inPoly, rect, drape, road, stream, strand, terraces, wood, clump, hedge, rows, fields, pane, house, chapel, farm, town, clock, beam, viaduct, tunnel, wagons, trainLights, pylon, pylons };
