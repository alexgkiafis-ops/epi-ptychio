/* node tools/floats.mjs [yard class hall coast plain town wheel far]    No arguments: all. Metres, x y z in each place (far: country coordinates).
   Takes the still meshes before a camera has thrown anything out. Joins faces within 3 cm, across materials and objects too; prints the islands without
   a foot. Also estimates the width of far faces in pixels at 540 and 360 lines, from the nearest walk reached in any open region.
   A list for looking, not errors: paint stands off walls, trees have loose leaves, and a narrow face may be the edge of a broad roof.
   Uses Node's synchronous module hooks to remember builder locations without shipping any instrumentation with the game.
   A wire is a hairline even at arm's length. Check it in the picture too. */
import * as T from 'three';
import { registerHooks } from 'node:module';
import { pathToFileURL } from 'node:url';
import { LENS } from '../src/engine/camera.js';

function root(f) {
  while (f.link) { if (f.link.link) f.link = f.link.link; f = f.link; }
  return f;
}
const ray = new T.Ray(), hit = new T.Vector3(), point = new T.Vector3();
/* A beam may go through the middle of a wall. Boxes alone also join everything inside a room to the ceiling. */
function near(a, b, d) {
  for (const [f, g] of [[a, b], [b, a]]) for (let i = 0; i < f.v.length; i++) {
    const p = f.v[i], q = f.v[(i + 1) % f.v.length];
    if (g.tri && g.tri.closestPointToPoint(p, point).distanceToSquared(p) <= d * d) return true;
    ray.origin.copy(p); ray.direction.subVectors(q, p).normalize();
    const length = p.distanceToSquared(q);
    if (g.tri && ray.intersectTriangle(...g.v, false, hit) && p.distanceToSquared(hit) <= length) return true;
    for (let j = 0; j < g.v.length; j++) if (ray.distanceSqToSegment(g.v[j], g.v[(j + 1) % g.v.length], hit) <= d * d && p.distanceToSquared(hit) <= length) return true;
  }
  return false;
}

/** faces: [{ v: two or three Vector3, name }]. ground(x,z) is the bare earth, not the top of whatever stands there. */
export function floating(faces, ground, gap = .03) {
  const earth = {}, corners = new Map(), active = [];
  for (const f of faces) f.link = null;
  for (const f of faces) {
    f.box = new T.Box3().setFromPoints(f.v); f.tri = f.v.length === 3 ? new T.Triangle(...f.v) : null;
    f.link = f.v.some(p => p.y <= ground(p.x, p.z) + gap) ? earth : null;
    for (const p of f.v) {
      const key = p.x + ',' + p.y + ',' + p.z, other = corners.get(key);
      if (other) join(f, other); else corners.set(key, f);
    }
  }
  function join(f, g) { const a = root(f), b = root(g); if (a !== b) { if (a === earth) b.link = a; else a.link = b; } }
  for (const f of faces.sort((a, b) => a.box.min.x - b.box.min.x)) {
    const { min, max } = f.box;
    let n = 0;
    for (const g of active) {
      const { min: l, max: h } = g.box;
      if (h.x + gap < min.x) continue;
      active[n++] = g;
      if (h.y + gap < min.y || h.z + gap < min.z || l.y > max.y + gap || l.z > max.z + gap || root(f) === root(g)) continue;
      if (near(f, g, gap)) join(f, g);
    }
    active.length = n; active.push(f);
  }
  const loose = new Map();
  for (const f of faces) {
    const r = root(f); if (r === earth) continue;
    if (!loose.has(r)) loose.set(r, { box: new T.Box3(), names: new Set() });
    const island = loose.get(r); island.box.union(f.box); island.names.add(f.name);
  }
  return [...loose.values()];
}

export const pixels = (width, distance, lines) => width * lines / (2 * Math.tan(LENS.fov * Math.PI / 360) * distance);
export const vec = v => v.toArray().map(n => +n.toFixed(3)).join(','), describe = box => vec(box.getCenter(new T.Vector3())) + ' size ' + vec(box.getSize(new T.Vector3()));

/* Only in this process: remember the call sites before the builder mixes thousands of shapes into one mesh and the sieve sorts its faces. */
const records = new WeakMap();
export function survey() {
  globalThis.matchMedia = () => ({ matches: false }); globalThis.addEventListener = () => {}; globalThis.document = { createElement: canvas, addEventListener() {} };
  globalThis.recordTags = (attr, tags) => { if (records.has(attr)) records.get(attr).tags = tags; };
  globalThis.recordLines = (attribute, sources) => records.set(attribute, { sources });
  globalThis.recordShape = (pos, n, tint) => {
    const lines = new Error().stack.split('\n').filter(l => l.includes('/src/') && !/engine\/batch|plain\/built|far\/index/.test(l)).map(l => l.split('/src/').pop().replace(/:\d+\)?$/, '').replace('courses/k25/', ''));
    const name = [...new Set(lines.filter(l => !/^land\/country\.js:/.test(l)).concat(lines))].slice(0, 3).join(' ');
    if (!records.has(pos)) records.set(pos, []);
    const list = records.get(pos); for (let i = 0; i < n; i += 9) list.push({ name, tint });
  };
  globalThis.rememberShapes = (g, pos) => { if (records.has(pos)) records.set(g.attributes.position, { sources: records.get(pos), index: g.index.array.slice() }); };
  registerHooks({ load(url, context, next) {
    const result = next(url, context);
    if (!/\/(engine\/(batch|share)|plain\/built|land\/(country|far\/index))\.js$/.test(url)) return result;
    let source = String(result.source);
    if (url.endsWith('/share.js')) source = source.replace('return g;', 'rememberShapes(g, attributes.position[0]); return g;');
    if (url.endsWith('/batch.js')) source = source.replace('const p = piles.get(material);', '$& if (p) recordShape(p.pos, s.pos.length, tint);');
    if (url.endsWith('/built.js')) source = source.replace('colour.set(tint);', '$& recordShape(p.pos, n, tint);');
    /* Keep the names of the pieces which thrift would otherwise merge. */
    if (url.endsWith('/far/index.js')) source = source.replace('far: []', 'far: [], sources: []')
      .replace('wires.pos.push', 'wires.sources.push({ tint, name: new Error().stack.split("\\n").find(l => l.includes("/far/") && !l.includes("/far/index")).split("/src/").pop() }); wires.pos.push')
      .replace("o.name = 'far lines';", "$& recordLines(o.geometry.attributes.position, all.flatMap(a => a.wires.sources));");
    if (url.endsWith('/country.js')) source = source.replace('if (bay) for (const [m, name]', 'if (false) for (const [m, name]')
      .replace('return g; }', 'recordTags(g.attributes.position, tags); return g; }')
      .replace('tags.push(tag);', '$& recordShape(pos, 9, tint);')
      .replace('const t = rgb(tint); for (let i', 'recordShape(pos, s.pos.length, tint); const t = rgb(tint); for (let i');
    return { ...result, source };
  } });
}
function canvas() {
  const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (_, k) => k === 'canvas' ? c : k === 'measureText' ? () => ({ width: 9 }) : k === 'getImageData' ? (x,y,w,h) => ({ data: new Uint8ClampedArray(w*h*4) }) : () => g });
  c.getContext = () => g; return c;
}
export async function room(id) {
  const game = { sound() {}, shared: { lit: {} }, actor: o => ({ ...o, place() {}, aboard() {}, pose() {}, seat() {}, look() {} }), hero: { x: 40, z: 60 }, writing: o => ({ ...o, mesh: new T.Group(), show() {}, draw() {}, set() {}, remove() {} }) };
  if (id === 'yard') return (await import('../src/world/yard.js')).createYard();
  if (id === 'class') return (await import('../src/courses/k25/class/index.js')).createPlace();
  const r = await (await import('../src/courses/k25/' + id + '/room.js')).createRoom(game);
  if (id === 'coast') { r.bridge(1); r.gate(true); r.tollBar(true); r.turnstile({ solid: false }); }
  if (id === 'wheel') { const { here } = await import('../src/courses/k25/land/far/mill.js'), [x, z] = here(-6.5, 20); r.spawn = { x, z, y: 1.15 }; }
  return r;
}
export function collect(scene, far, faceData) {
  const faces = [], country = scene.getObjectByName('country');
  scene.updateMatrixWorld(true);
  scene.traverse(o => {
    if (!o.isMesh && !o.isLineSegments || o.isSkinnedMesh || o.isInstancedMesh || o.material.side === T.BackSide || o.material.depthWrite === false) return;
    let inCountry = false;
    for (let k = o; k; k = k.parent) {
      if (k === country) inCountry = true;
      if (/^(plain train|train|steam|smoke|people in the fields|gull|far people|far folk|far train)/.test(k.name)) return;
    }
    const label = o.name || o.material.name || o.parent.name;
    if (inCountry !== far || /sky|hills|outlines|wheat|stubble|shadow|mirror|^far (ground|water|surface|end|sun|path|beam)/i.test(label) || o.userData.moves && !/wheel/.test(label)) return;
    const g = o.geometry, p = g.attributes.position, saved = records.get(p), index = saved?.index ?? g.userData.whole ?? g.index?.array, step = o.isMesh ? 3 : 2;
    const points = Array.from({ length: p.count }, (_, i) => new T.Vector3().fromBufferAttribute(p, i).applyMatrix4(far ? o.matrix : o.matrixWorld));
    for (let i = 0; i < (index?.length ?? p.count); i += step) {
      const source = saved?.sources[i / step], colour = g.attributes.color;
      const v = Array.from({ length: step }, (_, k) => points[index ? index[i + k] : i + k]), name = [label, source?.name || (label === 'far wires' ? 'land/country.js' : '')].filter(Boolean).join(' ') || o.material.type;
      if (/coast\/life\.js|plain\/farm\.js/.test(name)) continue;
      const paint = source?.tint ?? (colour ? new T.Color().fromBufferAttribute(colour, index ? index[i] : i) : o.material.color);
      const tint = paint?.isColor ? '#' + paint.getHexString() : typeof paint === 'string' ? paint : 'unpainted';
      faces.push({ v, name, label, tint, ...faceData?.(o, index, i), of: o.userData.chunk?.of || (saved?.tags ?? g.userData.of)?.[i / step] || 0 });
    }
  });
  return faces;
}
async function main(ids) {
  survey();
  const rooms = {}, get = id => rooms[id] ??= room(id);
  for (const id of ids) {
    const far = id === 'far', { scene, world } = await get(far ? 'coast' : id), faces = collect(scene, far);
    if (far) faces.push(...collect((await get('plain')).scene, true).filter(f => f.of & 1));
    const { heightAt } = await import('../src/courses/k25/land/country.js');
    /* The apron on which the station stands is at 1, the fields beneath it at .95. The quay and water also carry things. */
    const ground = far ? (x, z) => x > -134 && x < 36 && z < -54 && z > -175 ? 1 : heightAt(x, z)
      : (x, z) => world.ground?.(x, z) ?? (id === 'coast' ? heightAt(x, z) : world.floor ?? 0);
    const loose = floating(faces, ground);
    console.log(id, faces.length, 'faces,', loose.length, 'loose');
    for (const { box, names } of loose) console.log(id, describe(box), [...names].join(' + '));
    if (far) {
      const { explore } = await import('./reach.mjs'), walks = [];
      const { REGIONS } = await import('../src/courses/k25/land/country.js');
      for (const name of ['coast', 'plain', 'town', 'wheel']) {
        const { spawn, world, scene } = await get(name);
        const { places } = explore({ world, spawn, outside: () => false, fine: 'rough', most: 6000 });
        for (const p of places) walks.push({ eye: new T.Vector3(p.x, p.y + 1.5, p.z).add(scene.userData.offset), bit: 1 << REGIONS.indexOf(name) });
      }
      thin(faces, walks);
    }
  }
}
function thin(faces, walks) {
  const seen = new Set();
  for (const { box, tri, v, name, of } of faces) {
    const c = box.getCenter(new T.Vector3()), key = name + vec(c);
    if (seen.has(key)) continue;
    seen.add(key);
    const length = Math.max(...v.map((p, i) => p.distanceTo(v[(i + 1) % v.length]))), w = tri ? 2 * tri.getArea() / length : 0;
    if (!length) continue;
    let d = Infinity, at;
    for (const { eye, bit } of walks) if (!(of & bit)) { const l = eye.distanceToSquared(c); if (l < d) { d = l; at = eye; } }
    d = Math.sqrt(d);
    if (at && pixels(w, d, 360) < 1) console.log('thin', describe(box), tri ? [540, 360].map(h => pixels(w, d, h).toFixed(2)).join('/') + 'px' : 'hairline', 'from', vec(at), name);
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.length > 2 ? process.argv.slice(2) : ['yard', 'class', 'hall', 'coast', 'plain', 'town', 'wheel', 'far']);
