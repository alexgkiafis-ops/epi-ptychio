/* Near a passage the place behind it is drawn too, itself (src/game/next.js, «beside»; docs/engine.md, «Περάσματα»): how much of it and how far, who is told what, that nobody is in two
   places, and that what stands in for a region in the far land of its neighbour is exactly what that region builds itself. No picture needed: the picture is tools/seam.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { BAND, SEE, SWEEP, WHOLE, createBeside, gap, part, reach, shift } from '../src/game/next.js';
import { createEye, herd, sieve, whole } from '../src/engine/sieve.js';
const blank = () => { const c = { width: 1, height: 1, style: {} }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' || k === 'createImageData' ? (x, y, w = 1, h = 1) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : k in o ? o[k] : () => g, set: (o, k, v) => { o[k] = v; return true; } }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: blank };
const { OFFSET, REGIONS, createCountry, whose } = await import('../src/courses/k25/land/country.js');

const DT = 1 / 60;
/** Two places with a passage each way, 2 m apart, as docs/engine.md asks: `a` south of the line z 0, `b` north of it and 100 m to the west in its own metres. */
function world({ open = true, started = true } = {}) {
  const calls = [], scene = name => { const s = new THREE.Scene(); s.background = new THREE.Color('#123456'); s.userData.offset = name === 'a' ? { x: 0, y: 0, z: 0 } : { x: 100, y: 0, z: 0 }; s.userData.real = (who, m) => calls.push([name, 'real', who, m]); s.userData.aside = (yes, m) => calls.push([name, 'aside', yes, m]); return s; };
  const actor = name => ({ name, model: { root: new THREE.Object3D() }, updates: [], update(dt, time, who) { this.updates.push({ ...who }); } });
  const double = () => { const o = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2)); o.position.set(0, 1, -8); return o; };   /* 8 m behind the line */
  const a = { name: 'a', started, actors: [actor('Γιαγιά'), actor('Φανή')], place: { scene: scene('a'), lives: [], alive(dt, time, who) { this.lives.push({ ...who }); } } };
  const b = { name: 'b', started, actors: [actor('Γιαγιά'), actor('Λένα')], place: { scene: scene('b'), lives: [], dressed: 0, dress() { this.dressed++; }, alive(dt, time, who) { this.lives.push({ ...who }); } } };
  a.twice = double(); a.place.scene.add(a.twice); b.twice = double(); b.twice.position.set(-100, 1, 3); b.place.scene.add(b.twice);
  a.place.passages = [{ x: 0, z: -8, w: 4, d: 14, to: 'b', twice: [a.twice], ...(open === true ? {} : { open: () => open.yes }) }];   /* the line of a is z −1, that of b z +1 */
  b.place.passages = [{ x: -100, z: 4, w: 4, d: 6, to: 'a', twice: [b.twice] }];
  const drawn = [], renderer = { autoClear: true, info: { autoReset: true }, render(s, camera) { drawn.push({ scene: s, at: camera.position.clone(), clear: renderer.autoClear, sky: s.background, count: renderer.info.autoReset }); } };
  const ready = { a: true, b: true }, kept = [], beside = createBeside({ renderer, room: name => ready[name] ? { a, b }[name] : null, keep: name => kept.push(name), sharp: () => 'sharp' });
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 260);
  /** He stands at z of his place, the lens 5 m behind him, and so many frames go by. */
  const run = (z, frames = 1, x = 0) => { for (let i = 0; i < frames; i++) { camera.position.set(x, 3, z + 5); beside.step(DT, i * DT, { x, y: 1, z, yaw: 0 }, camera); } return beside.now; };
  return { a, b, beside, calls, drawn, renderer, camera, ready, kept, run };
}

test('how much of the next place is there: nothing from afar, all of it before the line, and never a jump on the way', () => {
  for (const see of Object.values(SEE)) {
    assert.equal(part(see, see), 0); assert.equal(part(see + 30, see), 0); assert.equal(part(WHOLE, see), 1); assert.equal(part(0, see), 1);
    for (let s = see, last = 0; s >= 0; s -= .25) { const k = part(s, see); assert.ok(k >= last && k - last < .25 / (see - WHOLE) + 1e-9, `${s} m`); last = k; }
  }
  assert.ok(SEE.sharp > SEE.normal && SEE.normal > SEE.low && SEE.low > WHOLE + 6, 'a weak computer has less of it, and nearer, and still a way on which it comes');
  /* from near to far: it begins at the passage itself, and reaches further than the lens sees before all of it is there */
  assert.equal(reach(0, 40, 260), 0); assert.equal(reach(1, 0, 260), Infinity);
  assert.ok(Math.abs(reach(.01, 40, 260) - 40) < .1, 'it begins where the next place begins');
  for (let k = .01, last = 0; k < 1; k += .01) { const r = reach(k, 12, 260); assert.ok(r > last); last = r; }
  assert.ok(reach(.99, 0, 260) * (1 - BAND) < 260 && reach(.999, 0, 260) > 260, 'the last of it comes just before it is whole, and no dot is left to come at the line');
});

test('the two strips of a border lie nearer to each other than the way on which all of the neighbour is there', () => {
  /* coast/room.js and plain/room.js, in the metres of the country */
  const coast = { x: 6, z: -58.8, w: 4.6, d: 14.4 }, plain = { x: 40 + OFFSET['k25/plain'].x, z: 67.4 + OFFSET['k25/plain'].z, w: 4.4, d: 5.8 };
  const between = (plain.z - plain.d / 2) - (coast.z + coast.d / 2);
  assert.ok(between >= 2 && between < WHOLE - 2, `${between} m: whoever has stepped over is still where all of the other place is drawn`);
  assert.ok(Math.abs(gap(coast, 6, -51.6 + 3) - 3) < 1e-9);
  assert.deepEqual(shift({ userData: { offset: OFFSET['k25/coast'] } }, { userData: { offset: OFFSET['k25/plain'] } }), { x: 34, y: 0, z: 114 });
});

test('it comes as he comes nearer, lives there with him and the lens in its own metres, and goes when he goes', () => {
  const w = world(), { a, b, beside } = w;
  beside.enter(a);
  assert.equal(w.run(SEE.sharp + 5, 30), null, 'far away nobody is beside'); assert.equal(b.place.lives.length, 0);
  const half = (SEE.sharp - WHOLE) / 2 + WHOLE - 1;   /* so far from the line of a, which is at z −1 */
  let now = w.run(half, 200); assert.equal(now.room, b); assert.ok(Math.abs(now.k - .5) < .01, `${now.k}`); assert.ok(!beside.whole('b'));
  assert.ok(now.reach > half + 5 && now.reach < 200);
  const he = b.place.lives.at(-1), her = b.actors[1].updates.at(-1); assert.deepEqual([he.x, he.z], [-100, half]); assert.deepEqual(her, he, 'its people get the same frame');
  assert.deepEqual(w.camera.position.toArray(), [0, 3, half + 5], 'and the lens is back where it was');
  assert.equal(a.place.lives.length, 0, 'his own place is not asked twice'); assert.ok(w.kept.includes('b'));
  now = w.run(WHOLE - 2, 200); assert.equal(now.k, 1); assert.equal(now.reach, Infinity); assert.ok(beside.whole('b') && !beside.whole('a'));
  w.run(SEE.sharp + 5, Math.ceil(SWEEP / DT) - 5); assert.ok(beside.now.k > 0 && beside.now.k < .1, 'not gone at once either');
  assert.equal(w.run(SEE.sharp + 5, 10), null);
});

test('whatever changes at once takes its time all the same', () => {
  const w = world(), { a, beside } = w; w.ready.b = false;
  beside.enter(a); assert.equal(w.run(2, 60), null, 'a place that is not ready is not drawn');
  w.ready.b = true;
  for (let i = 1, last = 0; i <= Math.ceil(SWEEP / DT); i++) { const { k } = w.run(2); assert.ok(k - last <= DT / SWEEP + 1e-9); last = k; if (i < SWEEP / DT - 1) assert.ok(!beside.whole('b'), 'he is not taken over before all of it is there'); }
  w.run(2, 2); assert.ok(beside.whole('b'));
  /* but whoever is put somewhere has not walked there: what belongs to that spot is there in the next frame (a tool that stands at a hundred points, the curtain that opens) */
  beside.snap(); assert.equal(w.run(SEE.sharp + 9), null); beside.snap(); assert.equal(w.run(2).k, 1); beside.snap(); assert.ok(Math.abs(w.run((SEE.sharp - WHOLE) / 2 + WHOLE - 1).k - .5) < .01);
  /* and a way that is not open yet (a bridge that is up) shows nothing, however near he stands */
  const shut = { yes: false }, v = world({ open: shut }); v.beside.enter(v.a);
  assert.equal(v.run(2, 60), null); assert.ok(v.beside.blind(v.a.place.passages[0])); shut.yes = true; assert.ok(v.run(2, 2).k > 0);
});

test('the scenes are told once what they are, and the far land how far the real one has come', () => {
  const w = world(), { a, b, beside, calls } = w;
  beside.enter(a); w.run(20, 3);
  assert.deepEqual(calls.filter(c => c[1] === 'aside').map(c => c.slice(0, 3)).filter((c, i, l) => !i || c.join() !== l[i - 1].join()), [['b', 'aside', true]]);
  const real = calls.filter(c => c[1] === 'real').at(-1); assert.deepEqual(real.slice(0, 3), ['a', 'real', 'b']); assert.ok(Math.abs(real[3] - beside.now.reach * (1 - BAND)) < 1e-6, 'what stands in for it goes only where all of it is');
  calls.length = 0; w.run(SEE.sharp + 9, 200);
  assert.deepEqual(calls.at(-1), ['b', 'aside', false, undefined]); assert.ok(calls.some(c => c.join() === 'a,real,b,0'), 'and comes back when it has gone');
});

test('nobody is in two places, and what a place has built of its neighbour goes where the neighbour is', () => {
  const w = world(), { a, b, beside } = w;
  beside.enter(a); w.run(SEE.sharp - 4, 30);
  assert.equal(b.actors[0].model.root.visible, false, 'Γιαγιά is here: the one over there is not drawn'); assert.equal(b.actors[1].model.root.visible, true); assert.equal(a.actors[0].model.root.visible, true);
  assert.equal(a.twice.visible, true, 'the front has not reached it'); assert.equal(b.twice.visible, false, 'and what the neighbour has built of this place is never drawn beside it');
  w.run(3, 200); assert.equal(a.twice.visible, false);
  w.run(SEE.sharp + 9, 200); for (const o of [a.twice, b.twice, b.actors[0].model.root]) assert.equal(o.visible, true, 'all of it is back');
});

test('over the line: what was here is beside him, all of it, and in the same frame', () => {
  const w = world(), { a, b, beside } = w;
  beside.enter(a); w.run(0, 200); assert.ok(beside.whole('b'));
  beside.over(a, b);
  assert.equal(beside.now.room, a); assert.equal(beside.now.k, 1); assert.ok(beside.whole('a'));
  assert.equal(a.actors[0].model.root.visible, true, 'until the next frame says otherwise');
  const now = w.run(-1, 1, -100); assert.equal(now.k, 1, 'two metres behind the line of the other place nothing has gone yet');
  assert.equal(a.actors[0].model.root.visible, false); assert.equal(b.actors[0].model.root.visible, true); assert.equal(a.twice.visible, false); assert.equal(b.twice.visible, false);
  const he = a.place.lives.at(-1); assert.deepEqual([he.x, he.z], [0, -1], 'he is the same point of the country in both');
  /* after a ride nothing was beside, and nothing is */
  const v = world(); v.beside.enter(v.a); v.beside.over(v.a, v.b); assert.equal(v.beside.now, null);
});

test('a place nobody has been in is dressed as its story left it, once, before it is seen', () => {
  const w = world({ started: false }), { a, b, beside } = w;
  beside.enter(a); w.run(20, 5); assert.equal(b.place.dressed, 1); w.run(SEE.sharp + 9, 200); w.run(20, 5); assert.equal(b.place.dressed, 1);
  const v = world(); v.beside.enter(v.a); v.run(20, 5); assert.equal(v.b.place.dressed, 0, 'where he has been, it is as he left it');
});

test('the neighbour is drawn after the place itself, into the same picture, with the lens where it is over there', () => {
  const w = world(), { a, b, beside, drawn, renderer, camera } = w;
  beside.enter(a);
  const hook = a.place.scene.children.find(o => o.name === 'beside'); assert.ok(hook && hook.renderOrder > 1e6 && hook.material.colorWrite === false, 'something that is drawn last of all that is solid');
  w.run(SEE.sharp + 9, 3); camera.updateMatrixWorld(); hook.onAfterRender(renderer, a.place.scene, camera); assert.equal(drawn.length, 0);
  w.run(20, 30); camera.updateMatrixWorld(); hook.onAfterRender(renderer, a.place.scene, camera);
  assert.equal(drawn.length, 2, 'the veil, and behind it the place'); assert.notEqual(drawn[0].scene, b.place.scene); assert.equal(drawn[1].scene, b.place.scene);
  assert.deepEqual(drawn[1].at.toArray(), [-100, 3, 25]); assert.equal(drawn[1].clear, false); assert.equal(drawn[1].sky, null); assert.equal(drawn[1].count, false, 'it wipes nothing, and is counted with the rest');
  assert.ok(b.place.scene.background.isColor && renderer.autoClear && renderer.info.autoReset, 'and afterwards everything is as it was');
  drawn.length = 0; w.run(2, 200); camera.updateMatrixWorld(); hook.onAfterRender(renderer, a.place.scene, camera); assert.deepEqual(drawn.map(d => d.scene), [b.place.scene], 'all of it: no veil');
  /* in the other place the hook is there, and not in this one any more */
  beside.over(a, b); assert.ok(b.place.scene.children.includes(hook) && !a.place.scene.children.includes(hook));
});

test('the sieve leaves out what stands in for somebody who is there himself, as far as he reaches, and what lies further than one draws', () => {
  const g = new THREE.BufferGeometry(), pos = [], of = [];
  for (let i = 0; i < 20; i++) { const z = -10 - i * 10; pos.push(-1, 0, z, 1, 0, z, 0, 2, z); of.push(i % 2 ? whose('plain') : 0); }   /* every second one stands in for the plain */
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(Array.from({ length: pos.length / 3 }, (_, i) => i)); g.userData.of = Uint8Array.from(of);
  const mesh = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), sift = sieve(mesh, { cell: 4 }), eye = createEye();
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 9000); camera.position.set(0, 1, 0); camera.lookAt(0, 1, -100); camera.updateMatrixWorld(true);
  eye.look(camera); assert.equal(sift(eye), 20);
  const drawn = () => { const n = mesh.geometry.drawRange.count, all = mesh.geometry.index.array, p = mesh.geometry.attributes.position.array, out = []; for (let i = 0; i < n; i += 3) out.push(-p[all[i] * 3 + 2]); return out.sort((a, b) => a - b); };
  eye.clear(REGIONS.indexOf('plain'), 95); assert.equal(sift(eye), 16); assert.deepEqual(drawn().filter(z => z < 95), [10, 30, 50, 70, 90], 'the stand-ins nearer than 95 m are gone, and nothing else');
  eye.clear(REGIONS.indexOf('coast'), 500); assert.equal(sift(eye), 16, 'somebody else being there changes nothing');
  eye.clear(REGIONS.indexOf('plain'), 0); assert.equal(sift(eye), 20);
  eye.limit(55); assert.equal(sift(eye), 5); assert.deepEqual(drawn(), [10, 20, 30, 40, 50]); eye.limit(Infinity); assert.equal(sift(eye), 20);
  assert.deepEqual([...mesh.geometry.userData.of].sort(), [...of].sort(), 'whose each triangle is can still be asked');
  /* and of those who move, each by himself */
  const index = new Uint16Array(18), made = herd([0, 1, 2].map(i => ({ from: i * 6, to: i * 6 + 6, box: [-1, 0, -20 - i * 20, 1, 2, -19 - i * 20], of: i === 1 ? whose('plain') : 0 })), index);
  assert.deepEqual([...made.tags], [0, 2, 0]);
});

/** Every triangle and every piece of wire of the far land of a region that stands still and looks at somebody on the bridge, without what stands in for `other`: as a list of words. */
function seenFromTheBridge(name, other) {
  const scene = new THREE.Scene(), far = createCountry(`k25/${name}`, { scene, lit: () => ({}) }), eye = [6, 3, -50.5], out = [], bit = whose(other), r = v => Math.round(v * 20);
  for (const o of far.group.children) {
    if (!/^far/.test(o.material.name ?? '') || o.userData.moves || !o.userData.sift) continue;
    const g = o.geometry, p = g.attributes.position.array, all = whole(g), K = o.isLineSegments ? 2 : 3, of = g.userData.of;
    for (let i = 0; i < all.length; i += K) {
      if (of && of[i / K] & bit) continue;
      const q = Array.from({ length: K }, (_, k) => [0, 1, 2].map(j => p[all[i + k] * 3 + j]));
      if (K === 3) { const [a, b, c] = q, e = b.map((v, j) => v - a[j]), f = c.map((v, j) => v - a[j]), n = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; if (n[0] * (eye[0] - a[0]) + n[1] * (eye[1] - a[1]) + n[2] * (eye[2] - a[2]) <= 1e-6) continue; }   /* it turns its back */
      out.push(q.map(c => c.map(r).join(' ')).sort().join(' | '));
    }
  }
  return out.sort();
}
test('on the bridge both far lands are one: what stands in for the plain in that of the village, and for the village in that of the plain, is all that differs', () => {
  const coast = seenFromTheBridge('coast', 'plain'), plain = seenFromTheBridge('plain', 'coast');
  const only = (a, b) => { const has = new Map(); for (const t of b) has.set(t, (has.get(t) ?? 0) + 1); return a.filter(t => { const n = has.get(t) ?? 0; if (n) has.set(t, n - 1); return !n; }); };
  const here = only(coast, plain), there = only(plain, coast);
  assert.ok(coast.length > 8000, `${coast.length} pieces`);
  assert.deepEqual(here.slice(0, 5), [], `${here.length} pieces are only in the far land of the village: they stand in for something of the plain and do not say so (of, land/country.js)`);
  assert.deepEqual(there.slice(0, 5), [], `${there.length} pieces are only in the far land of the plain`);
  /* and something does stand in for each: the fields and the station, the houses and the hill */
  assert.ok(seenFromTheBridge('coast', '').length - coast.length > 900 && seenFromTheBridge('plain', '').length - plain.length > 600);
});

/** The corners of everything in these objects, in the metres of their scene. */
function corners(objects) {
  const out = [], v = new THREE.Vector3();
  for (const o of objects) { o.updateWorldMatrix(true, true); o.traverse(m => { const p = m.geometry?.attributes.position; if (p) for (let i = 0; i < p.count; i++) out.push(v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld).toArray()); }); }
  return out;
}
test('what stood twice at the bridge is one thing: the bridge is the village\'s, the far bank is the plain\'s, and the water of the canal is nobody\'s', async () => {
  const label = () => { const o = { mesh: new THREE.Object3D(), remove() {} }; for (const k of ['set', 'draw', 'tint', 'fade', 'show']) o[k] = () => o; return o; };
  const actor = o => { const a = { ...o, yaw: 0, model: { root: new THREE.Object3D() }, place() {}, aboard() {}, walk: () => Promise.resolve(true), seat() {}, pose() {}, look() {}, remove() {} }; return a; };
  const game = () => ({ shared: {}, mem: {}, writing: label, label, actor, hero: { x: 0, y: 1, z: 0 }, view: { camera: new THREE.PerspectiveCamera() } });
  const coast = (await import('../src/courses/k25/coast/room.js')).createRoom(game()), plain = (await import('../src/courses/k25/plain/room.js')).createRoom(game()), off = OFFSET['k25/plain'];
  /* The village: what it has built beyond the canal is given to the passage, lies beyond the canal, and a finger behind or below the real thing (the bank of the plain is at z −54, its ground at 1) */
  const [way] = coast.passages; assert.equal(way.to, 'k25/plain'); assert.equal(way.twice.length, 2);
  const over = corners(way.twice); assert.ok(over.length > 300, `${over.length} corners`);
  for (const [x, y, z] of over) assert.ok(z < -54.02 || z <= -54 && y < 1, `${x}, ${y}, ${z} is on the village's side of the far bank, or as high as the plain's own ground`);
  const still = corners(coast.scene.children.filter(o => o.name === 'still')); assert.ok(still.length > 2000 && still.every(([, , z]) => z > -54.6), 'and nothing else of the village lies over there');
  /* The plain: its bridge stands from bank to bank where the village's does, inside it */
  assert.equal(plain.twice.length, 2);
  const bridge = corners([plain.twice[0]]).map(([x, y, z]) => [x + off.x, y, z + off.z]), box = k => [Math.min(...bridge.map(c => c[k])), Math.max(...bridge.map(c => c[k]))];
  assert.ok(box(2)[0] >= -54 && box(2)[1] <= -46, `from bank to bank: ${box(2)}`); assert.ok(box(0)[0] > 3.4 && box(0)[1] < 8.6, `as wide: ${box(0)}`); assert.ok(box(1)[1] > 8.3 && box(1)[1] < 8.6, `with the posts and the beam of the village's, a finger lower: ${box(1)[1]}`);
  const deck = bridge.filter(c => c[1] > .9 && c[1] < 1); assert.ok(deck.length >= 8 && deck.every(c => c[1] <= .99), 'and its planks lie under the real ones, which are at 1');
  /* No water of the plain's own lies in the canal: there is the bay of the country, the same from both sides. Only the ditch falls into it */
  let wet = 0; plain.scene.traverse(m => { if (m.material?.name !== 'plain water') return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) if (p.getZ(i) > 60.2) wet++; });
  assert.equal(wet, 0);
  assert.deepEqual(plain.exit, { x: 40, z: 67.4, w: 4.4, d: 5.8 });
});
