/* Near a passage the place behind it is drawn too, itself (src/game/next.js, «beside»; docs/engine.md, «Περάσματα»): how much of it and how far, who is told what, that nobody is in two
   places, and that what stands in for a region in the far land of its neighbour is exactly what that region builds itself. No picture needed: the picture is tools/seam.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { detail } from '../src/engine/pace.js';
import { BAND, PLAY, SEE, SWEEP, WHOLE, createBeside, gap, part, reach, shift } from '../src/game/next.js';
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
  a.place.passages = [{ x: 0, z: -8, w: 4, d: 14, to: 'b', beside: true, twice: [a.twice], ...(open === true ? {} : { open: () => open.yes }) }];   /* the line of a is z −1, that of b z +1 */
  b.place.passages = [{ x: -100, z: 4, w: 4, d: 6, to: 'a', beside: true, twice: [b.twice] }];
  const drawn = [], renderer = { autoClear: true, info: { autoReset: true }, render(s, camera) { drawn.push({ scene: s, at: camera.position.clone(), clear: renderer.autoClear, sky: s.background, count: renderer.info.autoReset }); } };
  const ready = { a: true, b: true }, kept = [], beside = createBeside({ renderer, room: name => ready[name] ? { a, b }[name] : null, keep: name => kept.push(name), sharp: () => 'sharp' });
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 260);
  /** He stands at z of his place, the lens 5 m behind him, and so many frames go by. */
  const run = (z, frames = 1, x = 0) => { for (let i = 0; i < frames; i++) { camera.position.set(x, 3, z + 5); beside.step(DT, i * DT, { x, y: 1, z, yaw: 0 }, camera); } return beside.now; };
  return { a, b, beside, calls, drawn, renderer, camera, ready, kept, run };
}

test('the next place is there or it is not, and nobody stands where it comes and goes', () => {
  for (const see of Object.values(SEE)) {
    assert.deepEqual([see + 30, see, see - .1, WHOLE, 0].map(s => part(s, see)), [0, 0, 1, 1, 1]);
    assert.deepEqual([see + PLAY + .1, see + PLAY - .1, 0].map(s => part(s, see, true)), [0, 1, 1], 'once it is there it stays a little longer');
  }
  assert.ok(SEE.sharp > SEE.normal && SEE.normal > SEE.low && SEE.low > WHOLE + 6, 'where the picture is coarse it comes later, and early enough before the line'); assert.ok((SEE.low - WHOLE) / 7.8 > SWEEP, 'also for whoever sprints');
  /* from near to far: it begins at the passage itself, and reaches further than the lens sees before all of it is there */
  assert.equal(reach(0, 40, 260), 0); assert.equal(reach(1, 0, 260), Infinity);
  assert.ok(Math.abs(reach(.01, 40, 260) - 40) < .1, 'it begins where the next place begins');
  for (let k = .01, last = 0; k < 1; k += .01) { const r = reach(k, 12, 260); assert.ok(r > last); last = r; }
  assert.ok(reach(.99, 0, 260) * (1 - BAND) < 260 && reach(.999, 0, 260) > 260, 'the last of it comes just before it is whole, and no dot is left to come at the line');
});

test('the two strips of a border lie nearer to each other than the way on which all of the neighbour is there', () => {
  /* coast/room.js and plain/room.js, in the metres of the country */
  const coast = { x: 6, z: -62.8, w: 4.6, d: 22.4 }, plain = { x: 40 + OFFSET['k25/plain'].x, z: 67.4 + OFFSET['k25/plain'].z, w: 4.4, d: 5.8 };
  const between = (plain.z - plain.d / 2) - (coast.z + coast.d / 2);
  assert.ok(between >= 2 && between < WHOLE - 2, `${between} m: whoever has stepped over is still where all of the other place is drawn`);
  assert.ok(Math.abs(gap(coast, 6, -51.6 + 3) - 3) < 1e-9);
  assert.deepEqual(shift({ userData: { offset: OFFSET['k25/coast'] } }, { userData: { offset: OFFSET['k25/plain'] } }), { x: 34, y: 0, z: 114 });
});

test('it comes as he comes nearer, lives there with him and the lens in its own metres, and goes when he goes', () => {
  const w = world(), { a, b, beside } = w;
  beside.enter(a);
  assert.equal(w.run(SEE.sharp + 5, 30), null, 'far away nobody is beside'); assert.equal(b.place.lives.length, 0);
  const half = SEE.sharp - 6;   /* so far from the line of a, which is at z −1 */
  let now = w.run(half, Math.round(SWEEP / DT / 2)); assert.equal(now.room, b); assert.ok(Math.abs(now.k - .5) < .02, `${now.k}`); assert.ok(!beside.whole('b')); assert.ok(now.reach > half + 5 && now.reach < 200);
  now = w.run(half, 200); assert.equal(now.k, 1, 'whoever stands still there has all of it before him, and no dots'); assert.equal(now.reach, Infinity);
  const he = b.place.lives.at(-1), her = b.actors[1].updates.at(-1); assert.deepEqual([he.x, he.z], [-100, half]); assert.deepEqual(her, he, 'its people get the same frame');
  assert.deepEqual(w.camera.position.toArray(), [0, 3, half + 5], 'and the lens is back where it was');
  assert.equal(a.place.lives.length, 0, 'his own place is not asked twice'); assert.ok(w.kept.includes('b'));
  now = w.run(WHOLE - 2, 200); assert.equal(now.k, 1); assert.equal(now.reach, Infinity); assert.ok(beside.whole('b') && !beside.whole('a'));
  assert.equal(w.run(SEE.sharp + 5, 200).k, 1, 'a few steps back and it is still there');
  w.run(SEE.sharp + 9, Math.ceil(SWEEP / DT) - 5); assert.ok(beside.now.k > 0 && beside.now.k < .1, 'not gone at once either');
  assert.equal(w.run(SEE.sharp + 9, 10), null);
});

test('whatever changes at once takes its time all the same', () => {
  const w = world(), { a, beside } = w; w.ready.b = false;
  beside.enter(a); assert.equal(w.run(2, 60), null, 'a place that is not ready is not drawn');
  w.ready.b = true;
  for (let i = 1, last = 0; i <= Math.ceil(SWEEP / DT); i++) { const { k } = w.run(2); assert.ok(k - last <= DT / SWEEP + 1e-9); last = k; if (i < SWEEP / DT - 1) assert.ok(!beside.whole('b'), 'he is not taken over before all of it is there'); }
  w.run(2, 2); assert.ok(beside.whole('b'));
  /* but whoever is put somewhere has not walked there: what belongs to that spot is there in the next frame (a tool that stands at a hundred points, the curtain that opens) */
  beside.snap(); assert.equal(w.run(SEE.sharp + 9), null); beside.snap(); assert.equal(w.run(2).k, 1); beside.snap(); assert.equal(w.run(SEE.sharp - 6).k, 1);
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
  beside.enter(a); w.run(SEE.sharp - 4, 6);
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
  const late = a.place.scene.children.find(o => o.name === 'beside'), hook = late?.children[0]; assert.ok(late?.isGroup && late.renderOrder > 1e6 && hook.renderOrder > 1e6 && hook.material.colorWrite === false, 'something that is drawn last, after every group of the place too: else houses are gone that have not been drawn yet (town.js gives its groups an order)');
  w.run(SEE.sharp + 9, 3); camera.updateMatrixWorld(); hook.onAfterRender(renderer, a.place.scene, camera); assert.equal(drawn.length, 0);
  w.run(20, 30); camera.updateMatrixWorld(); hook.onAfterRender(renderer, a.place.scene, camera);
  assert.equal(drawn.length, 2, 'the veil, and behind it the place'); assert.notEqual(drawn[0].scene, b.place.scene); assert.equal(drawn[1].scene, b.place.scene);
  assert.deepEqual(drawn[1].at.toArray(), [-100, 3, 25]); assert.equal(drawn[1].clear, false); assert.equal(drawn[1].sky, null); assert.equal(drawn[1].count, false, 'it wipes nothing, and is counted with the rest');
  assert.ok(b.place.scene.background.isColor && renderer.autoClear && renderer.info.autoReset, 'and afterwards everything is as it was');
  assert.equal(hook.material.transparent, true, 'and after what is see-through here: the veil would hide it');
  drawn.length = 0; w.run(2, 200); assert.equal(hook.material.transparent, false, 'and before it, as soon as there is no veil'); camera.updateMatrixWorld(); hook.onAfterRender(renderer, a.place.scene, camera); assert.deepEqual(drawn.map(d => d.scene), [b.place.scene], 'all of it: no veil');
  /* in the other place the hook is there, and not in this one any more */
  beside.over(a, b); assert.ok(b.place.scene.children.includes(late) && !a.place.scene.children.includes(late));
});

test('a border that has not been made for it stays as it was: nothing of the neighbour is drawn there', () => {
  const w = world(), { a, b, beside } = w; for (const p of [...a.place.passages, ...b.place.passages]) delete p.beside; beside.enter(a); for (const z of [SEE.sharp - 4, 10, 1]) assert.equal(w.run(z, 200), null); assert.equal(b.place.lives.length, 0);
});

test('whoever goes on in the plain sees the drawings of the tolls over there from the first moment, and not only once he is in the village', async () => {
  const { enter } = await import('./kit/place.js'), coast = await import('../src/courses/k25/coast/index.js'), { TOLLS } = await import('../src/courses/k25/coast/play.js');
  const mem = { seen: true, hill: 'told', heard: true, met: true, pier: true, letters: true, walked: 6, hands: 4, hailed: true, called: true, lamp: true, wish: true, told: true, bridge: true, sheet: true, toll: { n: 1, text: JSON.stringify({ moves: TOLLS.moves, start: 'locked', finals: TOLLS.finals }) } };
  /** Each thing of the drawing: is it to be seen, how large, and at which height does it lie. */
  const all = f => { const l = []; f.group.updateMatrixWorld(true); f.group.traverse(o => { if (!o.isMesh) return; let seen = true; for (let p = o; p; p = p.parent) seen &&= p.visible; l.push(`${seen ? 'seen' : 'not seen'}, ${o.matrixWorld.getMaxScaleOnAxis().toFixed(2)} at ${o.matrixWorld.elements[13].toFixed(2)}`); }); return l; };
  const g = await enter(coast, { mem }); g.stand(6, -51, 0); await g.run(3); const there = all(g.probe.F.tolls); g.leave(); assert.ok(there.filter(l => l.startsWith('seen')).length > 6);
  const fresh = await coast.createPlace(g.game); fresh.dress(); assert.deepEqual(all(fresh.probe.F.tolls), there, 'as when he has just gone over the bridge');
  const crossing = fresh.passages.find(p => p.to === 'k25/plain');
  assert.equal(gap(crossing, 6, -73.66), 0, 'a runner at the end of the road while the plain loads still crosses');
  assert.ok(gap(crossing, 6, -51.5) > 0, 'the first step onto the crossing stays put');
});

test('the approach grows with the picture and the actual crossing stays put', () => {
  const w = world(); w.beside.enter(w.a);
  try {
    assert.equal(w.run(80), null);
    detail.reach = 2.5;
    assert.equal(w.run(115), null);
    assert.equal(w.run(112, 120).k, 1, 'all of it, from as far as that');
    assert.equal(w.run(5, 120).k, 1);
  } finally { detail.reach = 1; }
});
