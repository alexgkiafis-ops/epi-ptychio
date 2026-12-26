/* Puts the places of the far country (south, west, north, near, folk, strand: docs/country.md) into country.js. What stands still is made once and kept for every
   region; what moves is made for each. One mesh for every p.part(), and one object each for all wires, all lamps and all smoke together.
   Everybody who moves (p.folk, people.js) is one mesh for each side of the hill. */
import * as THREE from 'three';
import { herd, sieve } from '../../../../engine/sieve.js';
import { kit } from './kit.js';
import { gathered } from './people.js';
import * as south from './south.js';
import * as west from './west.js';
import * as north from './north.js';
import * as near from './near.js';
import * as folk from './folk.js';
import * as strand from './strand.js';

const PLACES = { south, west, north, near, folk, strand }, KEPT = new Map();
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255);
const geometry = lists => { const g = new THREE.BufferGeometry(); for (const [n, [list, size]] of Object.entries(lists)) g.setAttribute(n, new THREE.Float32BufferAttribute(list, size)); g.computeBoundingSphere(); return g; };

/** The heap that build() gets: one or more heaps of country.js, and what is no triangle. */
function gather(heap, bake, whose) {
  const parts = [], wires = { pos: [], col: [], far: [] }, lamps = [], smoke = [], folk = [];
  let now;
  const p = {
    part(name, of) { now = parts.find(q => q.name === name)?.heap; if (!now) parts.push({ name, of, heap: now = heap(bake).of(whose(of)) }); return p; },
    get size() { return parts.reduce((n, q) => n + q.heap.size, 0); },
    get sizes() { return Object.fromEntries(parts.map(q => [q.name, q.heap.size])); },
    of(name) { now.of(whose(name)); return p; },
    tri(...a) { now.tri(...a); return p; }, quad(...a) { now.quad(...a); return p; }, add(...a) { now.add(...a); return p; },
    wire(pts, { tint = '#5d5066', far = 700 } = {}) { const c = rgb(tint); for (let i = 1; i < pts.length; i++) { wires.pos.push(...pts[i - 1], ...pts[i]); wires.col.push(...c, ...c); wires.far.push(far * 1.5, far * 1.5); } return p; },
    lamp(x, y, z, { r = .6, on = null, tint = '#ffe39a', of = '' } = {}) { lamps.push({ x, y, z, r, on, tint, of }); return p; },   /* of: the region that has this lamp itself, as in country.js */
    smoke(x, y, z, { size = 1, of = '' } = {}) { smoke.push([x, y, z, size, of]); return p; },
    folk(x, z, o = {}) { folk.push({ x, z, ...o }); return p; }
  };
  return { p, done: () => ({ parts: parts.filter(q => q.heap.size).map(q => ({ name: q.name, of: q.of, size: q.heap.size, shape: q.heap.geometry() })), wires, lamps, smoke, folk }) };
}

export function* raise({ self, heap, bake, put, dress, air, glsl, mesh, gone: { realm, GONE, isReal }, whose }) {
  const one = name => name ? 1 + Math.log2(whose(name)) : 0;   /* a lamp or a smoke has one owner: 1 + its place in REGIONS */
  /* From the high channel the far shore is half a kilometre away. Keep the land and its skyline,
     leave the small holdings, wires and traffic of that shore together. */
  const high = self === 'wheel';
  const visible = Object.entries(PLACES).filter(([name]) => !high || !['west', 'folk'].includes(name));
  const all = [];
  for (const [name, place] of visible) {
    const key = place.own ? `${name} ${self}` : name;
    if (!KEPT.has(key)) { const g = gather(heap, bake, whose); g.p.part(name); const built = place.build(kit, g.p, { self }); if (built?.next) yield* built; KEPT.set(key, g.done()); }
    all.push(KEPT.get(key)); yield;
  }
  for (const { parts } of all) for (const { name, shape, of } of parts) {
    if (of === self) continue;
    if (high && name.startsWith('south ') && !['south river', 'south lias'].includes(name)) continue;
    put(new THREE.Mesh(shape, dress(shape))).name = `far ${name}`;
  }

  const pos = all.flatMap(a => a.wires.pos);
  if (pos.length) {
    const m = new THREE.ShaderMaterial({
      vertexColors: true, uniforms: air,
      vertexShader: `uniform vec3 tint; attribute float reach; varying vec3 c; ${glsl} void main() { vec4 w = modelMatrix * vec4(position, 1.); vec3 a; float h = airy(w.xyz - cameraPosition, a); c = mix(color * tint, a, h); gl_Position = distance(w.xyz, cameraPosition) > reach * range ? vec4(9., 9., 9., 1.) : placedFar(w); }`,
      fragmentShader: 'varying vec3 c; void main() { gl_FragColor = vec4(c, 1.); }'
    });
    const o = put(new THREE.LineSegments(geometry({ position: [pos, 3], color: [all.flatMap(a => a.wires.col), 3], reach: [all.flatMap(a => a.wires.far), 1] }), m)); o.name = 'far lines'; o.userData.sift = sieve(o, { cell: 60 });
  }

  const lamps = all.flatMap(a => a.lamps), words = [...new Set(lamps.map(l => l.on))], burn = { value: words.map(() => 0) }, lines = { value: 360 };
  const sized = o => { o.onBeforeRender = r => { lines.value = r.domElement.height; }; return o; };
  if (lamps.length) {
    const m = new THREE.ShaderMaterial({
      vertexColors: true, depthWrite: false, transparent: false, blending: THREE.CustomBlending, uniforms: { burn, lines, gone: realm },
      vertexShader: `uniform float burn[${words.length}], lines; attribute vec2 more; varying vec3 c; ${GONE} void main() { vec4 w = modelMatrix * vec4(position, 1.), p = projectionMatrix * viewMatrix * w; p.z = p.w - .83; c = color; gl_Position = burn[int(more.y + .5)] > .02 && !${isReal('w.xyz')} ? p : vec4(9., 9., 9., 1.); gl_PointSize = max(lines / 120., more.x * lines * 2.6 / p.w); }`,
      fragmentShader: 'varying vec3 c; void main() { float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(c, d < .5 ? 1. : d < 1. ? .3 : 0.); }'
    });
    sized(put(new THREE.Points(geometry({ position: [lamps.flatMap(l => [l.x, l.y, l.z]), 3], color: [lamps.flatMap(l => rgb(l.tint)), 3], more: [lamps.flatMap(l => [l.r, words.indexOf(l.on)]), 2], whose: [lamps.map(l => one(l.of)), 1] }), m), { cull: false, at: 'late' })).name = 'far lamps';
  }

  /* Smoke goes on rising, whatever else stands still: seven round puffs over each chimney, a step four times a second. It leans with the wind from the
     west, gets thin on the way and goes away dot by dot: what ends in a point is a flame and no smoke. */
  const smoke = all.flatMap(a => a.smoke), now = { value: 0 }, N = 7;
  if (smoke.length) {
    const m = new THREE.ShaderMaterial({
      uniforms: { ...air, lines, now, puff: { value: new THREE.Color(kit.K.smoke) }, gone: realm },
      vertexShader: `uniform float lines, now; uniform vec3 tint, puff; attribute vec3 more; varying vec3 c; varying float old; ${glsl} ${GONE}
        void main() { float t = fract(more.x + now + more.y), s = more.z; vec3 q = position + s * vec3(t * t * 15. + sin(t * 9. + more.y * 40.) * .5 * t, t * 9. + t * (1. - t) * 5., t * 3.); vec4 w = modelMatrix * vec4(q, 1.); vec3 a; float h = airy(w.xyz - cameraPosition, a);
          old = t; c = mix(puff * tint, a, min(.86, h + .1 + t * .75)); gl_Position = ${isReal('(modelMatrix * vec4(position, 1.)).xyz')} ? vec4(9., 9., 9., 1.) : placedFar(w); gl_PointSize = s * (.8 + 1.7 * t) * projectionMatrix[1][1] * lines / gl_Position.w; }`,
      fragmentShader: `varying vec3 c; varying float old; void main() { vec2 p = mod(floor(gl_FragCoord.xy), 2.); if (length(gl_PointCoord - .5) > .5 || old > .5 + .11 * (p.x + 2. * abs(p.x - p.y) + 1.)) discard; gl_FragColor = vec4(c, 1.); }`
    }), list = smoke.flatMap(([x, y, z, size, of], k) => Array.from({ length: N }, (_, i) => ({ q: [x, y, z], more: [i / N, k * .37 % 1, size], of: one(of) })));
    sized(put(new THREE.Points(geometry({ position: [list.flatMap(l => l.q), 3], more: [list.flatMap(l => l.more), 3], whose: [list.map(l => l.of), 1] }), m), { cull: false })).name = 'far chimneys';
  }

  /* Everybody: people.js. One mesh for the west, the south, the east and the north, as one sees them from the hill. */
  /* not in the region that is there itself: its own people stand in it */
  const HERES = { town: f => f.of === 'town', wheel: f => f.of === 'wheel', plain: ({ x, z }) => x > -140 && z < -52 && z > -176 && x < 98 }, HERE = HERES[self], crowds = HERE ? `crowds ${self}` : 'crowds';
  const theirs = f => Object.entries(HERES).reduce((m, [name, has]) => name !== self && has(f) ? m | whose(name) : m, 0);   /* that region has him itself */
  if (!KEPT.has(crowds)) {
    const side = ({ x, z, act }) => { if (act === 'row' || z > -100 && x < (z < 0 ? 40 : 0)) return 3;   /* what one sees with the tower */ const a = (Math.atan2(x - 80, z) / Math.PI * 180 + 405) % 360; return Math.floor(a / 90); }, sides = [[], [], [], []], away = f => self === 'town' ? Math.hypot(Math.max(-120 - f.x, 0, f.x - 32), Math.max(-350 - f.z, 0, f.z + 158)) : self === 'plain' ? Math.hypot(Math.max(-150 - f.x, 0, f.x - 48), Math.max(-178 - f.z, 0, f.z + 38)) : 0;   /* from the plain: whoever is over 100 m away has no legs, and over 230 m he is three dots */
    for (const f of all.flatMap(a => a.folk)) { const d = away(f); if (!high && !HERE?.(f) && (d < 230 || f.act === 'cloth')) sides[side(f)].push(d > 100 && f.small === undefined && !['row', 'goat', 'line', 'cloth'].includes(f.act) ? { ...f, small: true } : f); }
    const made = [];
    for (const [i, l] of sides.entries()) { if (!l.length) { made.push(null); continue; } const c = yield* gathered(l, { bake, ground: kit.ground }), g = new THREE.BufferGeometry(); c.each.forEach((e, k) => { e.of = theirs(l[k]); }); const [a, b, d, e, f, h] = c.box, place = new THREE.BufferAttribute(new Float32Array(c.corners * 3), 3); place.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute('position', place); g.setAttribute('color', new THREE.Float32BufferAttribute(c.color, 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(c.corners * 2).fill(.01), 2)); g.setIndex(c.index); g.boundingBox = new THREE.Box3(new THREE.Vector3(a, d, f), new THREE.Vector3(b, e, h)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere()); made.push({ g, pose: c.pose, made: herd(c.each, g.index.array), name: ['south', 'east', 'north', 'west'][i] }); yield; }
    KEPT.set(crowds, made);
  }
  const people = KEPT.get(crowds).filter(Boolean).map((c, i) => { const m = put(new THREE.Mesh(c.g, dress(c.g))); m.name = `far people ${c.name}`; m.userData.moves = true; m.userData.made = c.made; m.userData.sift = sieve(m, { made: c.made }); return { ...c, m, i, beat: null }; });
  /* Each side has its own moment in the fifth of a second, so that no frame has to pose them all. */
  const live = (time, lit) => { for (const q of people) { const beat = Math.floor(time * 5 + q.i / 4); if (beat === q.beat || q.beat !== null && !q.m.visible) continue; q.beat = beat; q.pose(q.g.attributes.position.array, time, lit); q.g.attributes.position.needsUpdate = true; } };

  const ticks = [];
  for (const [name, place] of visible) place.live?.(kit, { self, mesh: (n, fill, of) => {
    const m = mesh(fill, { name: `${name} ${n}`, of }); m.userData.moves = true; return m; }, tick: fn => ticks.push(fn) });
  /* wake(): nobody has looked for a while (the region was drawn beside another one): everybody is posed anew, seen or not */
  return { wake() { for (const q of people) q.beat = null; }, tick(time, lit) { now.value = Math.floor(time * 4) / 4 / 9; live(time, lit); words.forEach((w, i) => { burn.value[i] = !w || (w[0] === '!' ? !lit[w.slice(1)] : lit[w]) ? 1 : 0; }); for (const fn of ticks) fn(time, lit); } };
}
