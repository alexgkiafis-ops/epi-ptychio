/* node tools/flicker.mjs [yard class hall coast plain town wheel far] [--gap=.004] [--least=.004]    No arguments: all.
   Two surfaces in one place: the card cannot tell which one lies before the other, and as one walks they come through each other in dots (the user, 26/12/2026, before a pillar of the station: «is glitchy a bit, its a
   phenomenon that happens sometimes and it can make the world look off»). It takes the still meshes of a place, puts together what looks the same way and lies within `gap` metres in one plane, and prints where
   two of them that do not look alike cover each other: how many square metres, how far apart, where, and which lines of the code have made the two. From 100 m away anything nearer than 6 mm flickers, from 200 m 25 mm.
   What is painted onto something on purpose stands further off, or has polygonOffset or a depth of its own, and is not listed. */
import * as T from 'three';
import { pathToFileURL } from 'node:url';
import { collect, room, survey } from './floats.mjs';

const cross = (ax, ay, bx, by) => ax * by - ay * bx;
/** The area that two triangles [[x, y] × 3] have in common, both turning left: one cut by the sides of the other. */
function clip(a, b) {
  let poly = a;
  for (let i = 0; i < 3 && poly.length; i++) {
    const [px, py] = b[i], [qx, qy] = b[(i + 1) % 3], side = ([x, y]) => cross(qx - px, qy - py, x - px, y - py), next = [];
    for (let k = 0; k < poly.length; k++) { const p = poly[k], q = poly[(k + 1) % poly.length], s = side(p), t = side(q); if (s >= 0) next.push(p); if (s > 0 && t < 0 || s < 0 && t > 0) next.push([p[0] + (q[0] - p[0]) * s / (s - t), p[1] + (q[1] - p[1]) * s / (s - t)]); }
    poly = next;
  }
  return poly;
}
function areaOf(poly) {
  let sum = 0; for (let k = 0; k < poly.length; k++) sum += cross(...poly[k], ...poly[(k + 1) % poly.length]); return sum / 2;
}
export const common = (a, b) => areaOf(clip(a, b));
/* The same flat paint cannot fight itself. Compare the baked light as well as the tint.
   On repeating stone, compare the texture coordinates only inside the overlap. Extrapolating UVs across a long thin triangle magnifies rounding errors. */
function alike(a, b, poly) {
  const x = a.f, y = b.f;
  if (!x.mesh || !y.mesh || x.mesh.material !== y.mesh.material || x.tint !== y.tint) return false;
  const read = (f, key) => {
    const attr = f.mesh.geometry.attributes[key];
    return attr && f.ids.map(i => new T.Vector3(attr.getX(i), attr.getY(i), attr.itemSize > 2 ? attr.getZ(i) : 0));
  };
  const same = key => {
    const A = read(x, key), B = read(y, key);
    if (!A || !B) return A === B;
    const sample = (face, values) => {
      const [p, q, r] = face.p.map(([x, y]) => new T.Vector3(x, y, 0));
      return point => T.Triangle.getInterpolation(point, p, q, r, ...values, new T.Vector3());
    };
    const left = sample(a, A), right = sample(b, B);
    return poly.every(([u, v]) => { const p = new T.Vector3(u, v, 0); return left(p).distanceTo(right(p)) < .00001; });
  };
  const m = x.mesh.material;
  return same('color') && (!m.map || same('uv')) && (!m.lightMap || same('uv1'));
}
/* Do not compare the fleet at anchor with the very same boats under sail, or a loose sheet still waiting at the origin. */
export function surfaces(scene, far) {
  return collect(scene, far, (mesh, index, i) => ({ mesh, ids: [0, 1, 2].map(k => index ? index[i + k] : i + k) })).filter(({ mesh }) => {
    if (!mesh.isMesh || mesh.userData.moves || !mesh.material.visible) return false;
    for (let p = mesh; p; p = p.parent) if (!p.visible) return false;
    return true;
  });
}
/** faces: [{ v: [Vector3 × 3], name, tint }] → [{ area, gap, at, a, b }], the largest first. */
export function twins(faces, gap = .004, least = .004) {
  const planes = new Map(), n = new T.Vector3(), u = new T.Vector3(), w = new T.Vector3(), found = new Map();
  for (const f of faces) {
    if (f.v.length !== 3) continue; n.crossVectors(u.subVectors(f.v[1], f.v[0]), w.subVectors(f.v[2], f.v[0])); const l = n.length(); if (l < 1e-5) continue; n.divideScalar(l);
    const key = [n.x, n.y, n.z].map(k => Math.round(k * 200)).join(','); if (!planes.has(key)) planes.set(key, { n: n.clone(), list: [] }); planes.get(key).list.push({ f, d: f.v[0].dot(planes.get(key).n) });
  }
  for (const { n, list } of planes.values()) {
    list.sort((a, b) => a.d - b.d); const x = new T.Vector3(1, 0, 0); if (Math.abs(n.x) > .8) x.set(0, 1, 0); const right = x.cross(n).normalize(), up = n.clone().cross(right);
    for (const e of list) { e.p = e.f.v.map(v => [v.dot(right), v.dot(up)]); e.box = [0, 1].flatMap(k => [Math.min(...e.p.map(q => q[k])), Math.max(...e.p.map(q => q[k]))]); }
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j].d - list[i].d <= gap; j++) {
      const a = list[i], b = list[j]; if (a.box[0] >= b.box[1] || b.box[0] >= a.box[1] || a.box[2] >= b.box[3] || b.box[2] >= a.box[3]) continue;
      const poly = clip(a.p, b.p), area = areaOf(poly); if (area < 1e-5 || alike(a, b, poly)) continue;
      const c = new T.Vector3(); for (const v of a.f.v) c.add(v); c.divideScalar(3); const names = [a.f, b.f].map(f => `${f.name} ${f.tint}`), key = [...names].sort().join('|') + '|' + [c.x, c.y, c.z].map(k => Math.round(k / 3)).join(',');
      const t = found.get(key) ?? { area: 0, gap: b.d - a.d, at: c, look: n, a: names[0], b: names[1] }; t.area += area; found.set(key, t);
    }
  }
  return [...found.values()].filter(t => t.area >= least).sort((a, b) => b.area - a.area);
}
/* A place replaces its own distant model. Inspect both views separately so two pieces that never meet cannot fight. */
export async function inspect(id, gap, least) {
  const scan = async name => twins(surfaces((await room(name)).scene, id === 'far'), gap, least);
  if (id !== 'far') return scan(id);
  const hits = new Map();
  for (const name of ['coast', 'plain']) for (const t of await scan(name)) {
    const key = [t.at.toArray(), t.look.toArray(), t.area, t.a, t.b].join();
    hits.set(key, t);
  }
  return [...hits.values()].sort((a, b) => b.area - a.area);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), opt = Object.fromEntries(args.filter(a => a.startsWith('--')).map(a => a.slice(2).split('='))), ids = args.filter(a => !a.startsWith('--')); survey();
  for (const id of ids.length ? ids : ['yard', 'class', 'hall', 'coast', 'plain', 'town', 'wheel', 'far']) {
    const list = await inspect(id, +(opt.gap ?? .004), +(opt.least ?? .004));
    console.log(`\n${id}: ${list.length} places where two surfaces lie in one, ${list.reduce((s, t) => s + t.area, 0).toFixed(2)} m² together`);
    for (const t of list.slice(0, +(opt.show ?? 40))) console.log(`${t.area.toFixed(3).padStart(8)} m²  ${(t.gap * 1000).toFixed(1).padStart(4)} mm   at ${t.at.toArray().map(k => k.toFixed(1)).join(', ').padEnd(20)} looks ${t.look.toArray().map(k => k.toFixed(1)).join(' ').padEnd(14)}  ${t.a}   ×   ${t.b}`);
  }
}
