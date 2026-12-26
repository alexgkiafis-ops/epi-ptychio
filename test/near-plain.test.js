/* The land of the Κάμπος and its train (src/courses/k25/plain/room.js, train.js) without a picture: the word that goes by at the signal, how heavy it goes, that nothing stands before a
   drawing or before somebody who speaks, that what one sees from the village is what stands there, and that room.js keeps every promise of docs/places/plain.md, 4. */
import test from 'node:test';
import assert from 'node:assert/strict';
const canvas = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : () => g, set: () => true }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: canvas };
const THREE = await import('three'), { body, floorAt, move } = await import('../src/engine/physics.js');
const { LETTERS, SLACK, SPOT, STANDS, createChain, createRun, passing } = await import('../src/courses/k25/plain/train.js');
const { createRoom } = await import('../src/courses/k25/plain/room.js'), { whole } = await import('../src/engine/sieve.js');
const { createPlan } = await import('../src/courses/k25/land/plan.js'), { ENTRY, placed } = await import('../src/courses/k25/land/floor-plain.js'), { LANDMARKS, OFFSET, POLES, STANDS: FAR, toRegion } = await import('../src/courses/k25/land/country.js'), { onward } = await import('../src/courses/k25/land/far/gateway.js'), { OPEN } = await import('../src/game/places.js');

const word = (a, b) => passing(STANDS[a], STANDS[b]).map(o => o.letter).join(''), DT = 1 / 60;
/** The place with nobody to look at it. Whoever stands there only knows where he is. */
async function build(shared = {}) {
  const actors = [], game = { shared, hero: { x: 40, z: 60 }, writing: o => ({ ...o, show() {}, draw() {}, set() {} }), actor(o) { const a = { ...o, yaw: 0, place(x, z, yaw = 0, y = 1) { Object.assign(a, { x, z, yaw, y, on: null }); }, aboard(on) { a.on = on; if (on) Object.assign(a, { x: on.x, y: on.y, z: on.z }); }, walk(x, z, { yaw = 0 } = {}) { a.place(x, z, yaw, 1.2); return Promise.resolve(true); }, seat(h) { a.sits = h; }, pose(p) { a.does = p; }, look() {}, remove() { assert.ok(!a.gone, 'taken away twice'); a.gone = true; } }; actors.push(a); return a; } };
  const room = await createRoom(game); let time = 0; const told = []; room.heard = (what, at) => told.push([what, at, time]);
  /** So many seconds go by, or as many as it takes until something is kept. */
  const run = async (secs, until = null) => { let done = false, value; until?.then(v => { done = true; value = v; }); for (let t = 0; t < secs && !done; t += DT) { time += DT; room.update(DT, time, game.hero); await 0; await 0; } if (until) assert.ok(done, `not kept after ${secs} seconds`); return value; };
  return { room, game, actors, told, run, get time() { return time; } };
}
const P = await build(), { room } = P, people = { lena: Object.values(room.points.lena), granny: Object.values(room.points.granny).flat(), marina: [room.points.marina.platform, room.points.marina.signalOut], tasos: Object.values(room.points.tasos), rest: [room.points.carter] }, everybody = Object.values(people).flat();

test('a train is a word: bba from the north, abb from the south, and at the red light it is read from its end', () => {
  const north = [...LETTERS].filter(Boolean).join(''); assert.equal(north, 'bba'); assert.equal([...north].reverse().join(''), 'abb');
  assert.equal(word('wait', 'platform'), 'bba'); assert.equal(word('platform', 'red'), 'ab', 'the light turns red at the first b'); assert.equal(word('platform', 'switch'), 'abb');
  assert.ok(STANDS.wait + 12 < 25.5 && STANDS.wait + 12 > 21, 'its nose is before the signal'); assert.ok(Math.abs(STANDS.red + SPOT[2] - 25.5) < 2, 'where he sits is beside the signal'); assert.ok(STANDS.red + SPOT[2] + .53 < 25.3, 'and its mast is not before the letter');
  assert.ok(STANDS.platform + SPOT[3] - 2.7 > 28 && STANDS.platform + SPOT[3] + 2.7 < 34, 'the goods are at the ramp'); assert.ok(STANDS.switch - 12 >= -46, 'it stops before the rails part');
});

test('no two floors lie at one height: they flicker into each other, as they did where the bridge lands and in the bends of the siding', () => {
  const D = .25, cells = new Map(), v = [0, 1, 2].map(() => new THREE.Vector3()), twice = {}; room.scene.updateMatrixWorld(true);
  room.scene.traverse(m => {
    const M = m.material; if (!m.isMesh || !/^plain /.test(M?.name ?? '') || M.side === THREE.BackSide || M.depthWrite === false || M.polygonOffset) return;
    const p = m.geometry.attributes.position, ix = m.geometry.index;
    for (let i = 0; i < (ix ? ix.count : p.count); i += 3) {
      v.forEach((q, k) => q.fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)); const [a, b, c] = v; if (v.some(q => q.y < .98 || q.y > 1.1 || Math.abs(q.y - a.y) > 1e-4) || (b.x - a.x) * (c.z - a.z) - (c.x - a.x) * (b.z - a.z) > -1e-4) continue;   /* flat, on the ground, and seen from above */
      const lo = k => Math.floor((Math.max(-130, Math.min(a[k], b[k], c[k])) + 200) / D), hi = k => Math.ceil((Math.min(80, Math.max(a[k], b[k], c[k])) + 200) / D), left = (p, q, x, z) => (q.x - p.x) * (z - p.z) - (q.z - p.z) * (x - p.x) < 0;
      for (let j = lo('z'); j <= hi('z'); j++) for (let h = lo('x'); h <= hi('x'); h++) { const x = h * D - 200 + .037, z = j * D - 200 + .059; if (!left(a, b, x, z) || !left(b, c, x, z) || !left(c, a, x, z)) continue; const key = h + ',' + j; if (!cells.has(key)) cells.set(key, []); cells.get(key).push([a.y, M.name]); }
    }
  });
  assert.ok(cells.size > 1e5, 'the ground has been found');
  for (const [key, l] of cells) { const [a, b] = l.sort((p, q) => q[0] - p[0]); if (b && a[0] - b[0] < .0009 && (a[1] !== b[1] || a[1] !== 'plain stubble')) (twice[`${a[1]} on ${b[1]}`] ??= []).push(key.split(',').map(k => k * D - 200)); }   /* grass on the same grass is one picture */
  assert.deepEqual(Object.entries(twice).map(([k, l]) => `${k}, ${l.length * D * D} m² from ${l[0]}`), []);
});

test('it goes as something heavy goes: steam first, slowly, a long brake, and hard at the red light', () => {
  const ride = (a, b, o, rate = 1) => { const r = createRun(STANDS[a], STANDS[b], o), at = []; let t = 0, last = r.x, top = 0, brakes = null; for (; !r.done && t < 90; t += DT) { r.tick(DT, rate); assert.ok((r.x - last) * r.dir >= -1e-9, 'never back'); assert.ok(Math.abs(r.x - last) < .3, 'never a jump'); last = r.x; top = Math.max(top, Math.abs(r.v)); at.push(Math.abs(r.x - STANDS[a])); if (r.braking) brakes ??= Math.abs(STANDS[b] - r.x); } assert.equal(r.x, STANDS[b]); return { t, top, at, brakes }; };
  const slow = ride('wait', 'platform', { top: 3.1, up: .42, down: .5 }), hard = ride('platform', 'red', { top: 2.7, up: .45, down: 1.35 });
  assert.equal(slow.at[Math.round(.9 / DT)], 0, 'steam before it moves'); assert.ok(slow.at[Math.round(3 / DT)] < 1, 'heavy'); assert.ok(slow.brakes > 7); assert.ok(hard.brakes < 3.4); assert.ok(slow.t < 22 && hard.t < 14);
  assert.ok(ride('wait', 'platform', { top: 3.1, up: .42, down: .5 }, 3).t < slow.t / 2.2, 'and quicker for whoever has seen it');
  /* a step on the drawing for every wagon: there has to be time for it */
  const r = createRun(STANDS.wait, STANDS.platform, { top: 3.1, up: .42, down: .5 }), when = []; for (let t = 0; !r.done; t += DT) for (const w of r.tick(DT)) when.push([w.letter, t]);
  assert.deepEqual(when.map(w => w[0]), ['b', 'b', 'a']); when.slice(1).forEach((w, i) => assert.ok(w[1] - when[i][1] > 1.5));
});

test('the wagons take up their slack one after the other, never further than their couplings, and come to rest where they belong', () => {
  const c = createChain(40), r = createRun(40, STANDS.red, { top: 2.7, up: .45, down: 1.35 }), first = []; let hits = 0;
  for (let t = 0; t < 24; t += DT) { r.tick(DT); for (const h of c.step(DT, r.x, r.done ? 0 : r.v, r.braking ? 1.35 : 0)) { hits++; if (!first.includes(h.car)) first.push(h.car); } for (let i = 1; i < 4; i++) assert.ok(Math.abs(c.x[i] - c.x[i - 1] + 6) <= SLACK + 1e-6); for (const n of c.nod) assert.ok(Math.abs(n) < .12); }
  assert.deepEqual(first, [1, 2, 3]); assert.ok(hits > 3, 'one hears it'); SPOT.forEach((s, i) => assert.ok(Math.abs(c.x[i] - STANDS.red - s) < 2e-3)); assert.ok(c.nod.every(n => Math.abs(n) < 1e-3));
});

/* ---------- What stands there ---------- */
const still = [], wheat = []; room.scene.updateMatrixWorld(true);
room.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.visible && !/^far|^country/.test(o.name) && (!o.material.isShaderMaterial || /field/.test(o.material.name)) && o.parent?.name === 'still') (/field|stalk/.test(o.material.name) ? wheat : still).push(o); });   /* the sheet of the wheat has a shader of its own (look.js) */
/** Rectangles of standing wheat, from its top: half of one, cut from corner to corner, says how large it is. */
const sheets = (() => { const { geometry: g } = wheat.find(o => /field/.test(o.material.name)), p = g.attributes.position, list = []; for (let i = 0; i < g.index.count; i += 3) { const v = [0, 1, 2].map(k => g.index.array[i + k]), x = v.map(k => p.getX(k)), z = v.map(k => p.getZ(k)); list.push([Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]); } return list; })();
const fromWheat = ({ x0, x1, z0, z1 }) => Math.min(...sheets.map(([a, b, c, d]) => Math.hypot(Math.max(0, a - x1, x0 - b), Math.max(0, c - z1, z0 - d)))), spot = ({ x, z }) => ({ x0: x, x1: x, z0: z, z1: z });

test('five drawings have clear ground: nothing solid, no wheat within three metres, and nothing between them and the lens', () => {
  const views = { signalIn: 'signalIn', signalOut: 'signalOut', toSilo: 'switch', toMountain: 'switch', counter: 'counter' }, ray = new THREE.Raycaster(), from = new THREE.Vector3(), to = new THREE.Vector3();
  assert.deepEqual(Object.keys(room.floors), Object.keys(views));
  for (const [id, f] of Object.entries(room.floors)) {
    assert.ok(!room.world.solids.some(s => s.y1 > 1.2 && s.x1 > f.x0 && s.x0 < f.x1 && s.z1 > f.z0 && s.z0 < f.z1), `something stands on ${id}`); assert.ok(fromWheat(f) >= 3, `wheat at ${id}: ${fromWheat(f)}`);
    const v = room.views[views[id]]; assert.equal(Math.sign(v.at.z - v.from.z), f.face ? -1 : 1, `${id} is read from the right side`); from.copy(v.from);
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 4; j++) { to.set(f.x0 + (f.x1 - f.x0) * i / 6, 1.35, f.z0 + (f.z1 - f.z0) * j / 4); const far = from.distanceTo(to); ray.set(from, to.sub(from).normalize()); ray.far = far; const hit = ray.intersectObjects([...still, ...wheat], false)[0]; assert.ok(!hit, `${hit?.object.name} stands before ${id}, at ${hit?.point.toArray().map(n => n.toFixed(1))}`); }
  }
});

/* The crane turns between the platform and the four lines of the yard, for a minute after the train has come. */
test('the crane is never before a line of the yard, nor is any lens inside it, on a wide screen and on both sides of a phone', async () => {
  const { room: R, run } = await build(), { FOUR, YARD } = await import('../src/courses/k25/plain/wire.js'), { createRails } = await import('../src/courses/k25/land/rails.js'), { parse } = await import('../src/theory/regex.js'), { still: place, wide } = await import('../src/engine/shot.js');
  const paper = () => { const w = { mesh: new THREE.Object3D(), show: () => w, tint: () => w, draw: () => w, set: () => w, remove() {} }; return w; }, lines = YARD.map(({ sign, x, z, tilt }) => ({ sign, tilt, r: createRails({ writing: paper }, parse(sign), { x, z, y: 1, sign: true }) })), SCREENS = [[1280, 720], [844, 390], [390, 844]], ray = new THREE.Raycaster(), to = new THREE.Vector3();
  const lens = (v, w, h) => { const fov = 2 * Math.atan(Math.max(Math.tan(55 * Math.PI / 360), Math.min(1, .62 * h / w))) * 180 / Math.PI, o = {}; place(o, v, wide({ fov, aspect: w / h })); return new THREE.Vector3(o.x - Math.sin(o.yaw) * Math.cos(o.pitch) * o.reach, o.y + Math.sin(o.pitch) * o.reach, o.z - Math.cos(o.yaw) * Math.cos(o.pitch) * o.reach); };
  const looks = SCREENS.flatMap(([w, h]) => lines.flatMap(l => [l.r.view(w, h, l.tilt), FOUR(w, h)].map(v => ({ l, from: lens(v, w, h), at: `${l.sign}, ${w} × ${h}` }))));
  await run(30, R.train.go('platform')); let turned = 0;
  for (let t = 0; t < 58; t++) {
    await run(1); R.scene.updateMatrixWorld(true); const crane = []; R.scene.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isInstancedMesh && o.parent?.name !== 'still') { const { x, z } = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); if (Math.abs(x - 31) < 5 && z > -1.5 && z < 6.2 && !o.name) crane.push(o); } }); turned = Math.max(turned, crane.length);
    for (const { l, from, at } of looks) { for (const o of crane) { const b = new THREE.Box3().setFromObject(o); assert.ok(b.distanceToPoint(from) > .5, `the lens of ${at} is in the crane`); } const { x0, x1, z0, z1 } = l.r.box; for (const x of [x0, (x0 + x1) / 2, x1]) for (const z of [z0 - 3, z0, z1]) { to.set(x, 1.2, z); const far = from.distanceTo(to); ray.set(from, to.sub(from).normalize()); ray.far = far; const [hit] = ray.intersectObjects(crane, false); assert.ok(!hit, `${t} s: the crane is before ${at}`); } }
  }
  assert.ok(turned > 5, 'and it was there');
});

test('the word of the train that waits is in the picture of the first drawing on every screen, and the lines of the yard, which are read from the other side, are not', () => {
  const m = placed(ENTRY, room.floors.signalIn), p = createPlan({ ...m, states: m.places.map(q => ({ ...q, name: q.name ?? ' ', wide: 6 })), miss: m.places.flatMap(q => m.alphabet.map(l => [q.id, l])), moves: [], finals: [], finds: true, passes: true, down: m.places.slice(1).map(q => q.id) }, { y: 1 });
  const T = Math.tan(27.5 * Math.PI / 180), flat = { top: -.44, left: { x: -.58, y: .16 }, right: { x: .62, y: -.2 } };
  for (const [what, aspect, tan, thumbs] of [['held upright', 390 / 844, 1, null], ['on its side', 844 / 390, T, flat], ['wide', 16 / 9, T, null]]) {
    const f = p.fit(aspect, tan, null, thumbs), across = (x, z, up) => { const q = p.page(x, z), deep = f.lens.far - (q.y - f.home.y) * Math.cos(f.pitch) - up * Math.sin(f.pitch); return (q.x - f.home.x) / deep / tan / aspect; };
    for (const [i, l] of LETTERS.entries()) if (l) for (const side of [-.6, .6]) assert.ok(Math.abs(across(STANDS.wait + SPOT[i] + side, 2.7, 1.1)) < .97, `${what}: ${l} of wagon ${i} is cut off`);
    assert.ok(across(27.2, -2.7, 0) < -.98, `${what}: a letter of the yard lies in it upside down`);
  }
});

test('whoever speaks stands on firm ground, in nothing, and no wheat hides him', () => {
  for (const p of [...everybody, room.points.driver, room.points.window, room.points.telegraph, room.points.pebbles, room.points.handcar, room.points.millDoor]) {
    const at = `${p.x.toFixed(1)}, ${p.z.toFixed(1)}`, b = body(p.x, p.y, p.z, .3); assert.ok(Math.abs(floorAt(room.world, p.x, p.z, .2, p.y + .1) - p.y) < .02, `${at}: the floor is elsewhere`);
    if (p.seat === undefined) { for (let i = 0; i < 20; i++) move(room.world, b, DT, 0); assert.ok(Math.hypot(b.x - p.x, b.z - p.z) < .1, `${at}: something is there already`); }
  }
  for (const p of everybody) assert.ok(fromWheat(spot(p)) >= 3, `wheat ${fromWheat(spot(p)).toFixed(1)} m from ${p.x}, ${p.z}`);
});

/* Who works in the fields (farm.js) is not one who stands and waits: a mower goes along the edge of the standing wheat, which he cuts. */
test('who mows has the standing wheat on his right, within reach of his blade, and open ground on his left: from there one sees all of him. The boy with the sheaves walks in the open', async () => {
  const { FIELD } = await import('../src/courses/k25/land/far/folk.js'), off = OFFSET['k25/plain'], hands = room.field.hands, firm = (x, z, what) => { const b = body(x, 1, z, .3); assert.ok(Math.abs(floorAt(room.world, x, z, .2, 1.1) - 1) < .02, `${what}: no floor at ${x.toFixed(1)}, ${z.toFixed(1)}`); for (let i = 0; i < 20; i++) move(room.world, b, DT, 0); assert.ok(Math.hypot(b.x - x, b.z - z) < .1, `${what}: something stands at ${x.toFixed(1)}, ${z.toFixed(1)}`); };
  assert.deepEqual(hands.map(w => w.id), ['reaper', 'ewe', 'uncle', 'elder', 'lad']); assert.equal(room.points.reaper, undefined, 'he is no longer one who stands at a point');
  hands.forEach((w, i) => { assert.ok(Math.abs(w.x - FIELD[i].x + off.x) < 1e-9 && Math.abs(w.z - FIELD[i].z + off.z) < 1e-9, `${w.id} is where one sees him from the village`); assert.ok(w.x > 13 && w.x < 36 && w.z > 32 && w.z < 43, `${w.id} is west of the road, in the piece that is cut today`); });
  for (const w of hands.filter(o => o.act === 'work')) for (let d = 0; d <= w.long + 1e-9; d += .4) {
    const x = w.x + Math.sin(w.yaw) * d, z = w.z + Math.cos(w.yaw) * d, side = k => spot({ x: x - Math.cos(w.yaw) * k, z: z + Math.sin(w.yaw) * k });   /* k metres to his right */
    firm(x, z, w.id); const near = fromWheat(spot({ x, z }));
    assert.ok(near > .9 && near < 1.4, `${w.id}: the wheat is ${near.toFixed(2)} m from him`); assert.equal(fromWheat(side(1.5)), 0, `${w.id}: it is not on his right`);
    for (const k of [-1, -2, -3]) assert.ok(fromWheat(side(k)) >= 1, `${w.id}: wheat ${-k} m to his left`);
  }
  const boy = hands.find(o => o.act === 'walk'); for (let d = -2.4; d <= boy.long + 1.2; d += .4) { const x = boy.x + Math.sin(boy.yaw) * d, z = boy.z + Math.cos(boy.yaw) * d; firm(x, z, 'the boy'); assert.ok(fromWheat(spot({ x, z })) >= 2, `wheat ${fromWheat(spot({ x, z })).toFixed(1)} m from his way`); }
  /* and none of them goes through another: a mower's blade goes round from his right to his left, as far as his own scythe reaches (poses.js, wear.js) */
  const { HANDS } = await import('../src/courses/k25/plain/farm.js'), { person } = await import('../src/people/people.js'), { SCYTHE } = await import('../src/people/poses.js'), reach = Object.fromEntries(hands.filter(o => o.act === 'work').map(w => { const t = person(HANDS[w.id].look).tool; return [w.id, t.long * (SCYTHE.reach + SCYTHE.ahead) + t.far + .1]; }));
  assert.ok(Object.values(reach).every(r => r > 1.3 && r < 2.3), JSON.stringify(reach));
  const swath = w => { const out = []; for (let d = 0; d <= w.long; d += .5) for (let a = -1.3; a <= 1.9; a += .2) for (const r of [0, 1, reach[w.id]]) out.push([w.x + Math.sin(w.yaw) * d + Math.sin(w.yaw + a) * r, w.z + Math.cos(w.yaw) * d + Math.cos(w.yaw + a) * r]); return out; }, mowers = hands.filter(o => o.act === 'work');
  for (const a of mowers) for (const b of mowers) if (a !== b) for (const [x, z] of swath(a)) for (let d = 0; d <= b.long; d += .5) assert.ok(Math.hypot(x - b.x - Math.sin(b.yaw) * d, z - b.z - Math.cos(b.yaw) * d) > .5, `the blade of ${a.id} reaches the row of ${b.id}`);
  for (const a of mowers) for (const [x, z] of swath(a)) for (let d = -2.4; d <= boy.long + .8; d += .4) assert.ok(Math.hypot(x - boy.x - Math.sin(boy.yaw) * d, z - boy.z - Math.cos(boy.yaw) * d) > .35, `the blade of ${a.id} reaches the way of the boy at ${x.toFixed(1)}, ${z.toFixed(1)}`);
});

test('a small figure stands for each of them until he is there himself, and the one that walks goes on where the boy left off', async () => {
  const { room: R, run } = await build(), folk = R.scene.getObjectByName('people in the fields'), p = folk.geometry.attributes.position, F = R.field, seen = () => { const at = new Set(); for (let i = 0; i < p.count; i++) at.add(`${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`); return at.size; };
  await run(.3); const all = seen(); F.real('uncle', true); await run(.3); const fewer = seen(); assert.ok(fewer < all - 20, `${all} corners, ${fewer} without him`); F.real('uncle', false); await run(.3); assert.equal(seen(), all);
  for (const [at, back] of [[3, false], [7.4, true], [.5, false], [9, true]]) { F.from(at, back); const w = F.walker(); assert.ok(Math.abs(w.at - at) < .3 && w.back === back, `${at} ${back}: the figure is at ${w.at.toFixed(2)}, ${w.back}`); await run(1); const next = F.walker(); assert.ok(next.back !== back || (next.at - w.at) * (back ? -1 : 1) > .8, 'and goes on'); }
  assert.equal(F.sheaves.n, 6); F.sheaves.put(2, new THREE.Matrix4().makeTranslation(20, 1, 38)); const s = F.sheaves.mesh.geometry.attributes.position, V = s.count / 6; let low = 9, high = -9; for (let i = 2 * V; i < 3 * V; i++) { low = Math.min(low, s.getY(i)); high = Math.max(high, s.getY(i)); assert.ok(Math.hypot(s.getX(i) - 20, s.getZ(i) - 38) < .25); }
  assert.ok(Math.abs(low - 1) < 1e-6 && Math.abs(high - 2) < 1e-6, 'a sheaf of a metre'); assert.ok(s.getY(0) < 0 && s.getY(3 * V) < 0, 'the others are not there yet');
});

test('whoever is not drawn, because he is behind a house or the train, would not have been seen', async () => {
  const { room: R, game, run } = await build(), eye = new THREE.Vector3(), ray = new THREE.Raycaster(), to = new THREE.Vector3(), who = [...Object.values(R.points.lena), R.points.marina.platform, R.points.marina.signalOut, R.points.carter, { x: 40, y: 1.2, z: 8 }, { x: 44, y: 1.2, z: 9 }, { x: 36, y: 1, z: 17 }]; game.view = { camera: { position: eye } };
  let n = 0, k = 7; const luck = (a, b) => a + (b - a) * (k = k * 16807 % 2147483647) / 2147483647;
  for (const at of ['platform', 'red']) {
    R.train.put(at); await run(.1); R.scene.updateMatrixWorld(true); const walls = [...still]; R.train.root.traverse(o => { if (o.isMesh && !o.isInstancedMesh) walls.push(o); });
    for (let i = 0, found = 0; i < 6000 && found < 40; i++) {
      eye.set(luck(20, 62), luck(2, 3.6), luck(-28, 30)); const p = who[i % who.length]; if (!R.hides(p, 2) || R.world.solids.some(q => q.y1 > eye.y - .3 && q.x0 < eye.x + .3 && q.x1 > eye.x - .3 && q.z0 < eye.z + .3 && q.z1 > eye.z - .3)) continue; found++; n++;
      /* from his hips up: under a wagon, between its wheels, there is a gap as high as a boot */
      for (const side of [-.4, .4]) for (const up of [1, 1.9]) { const dx = p.x - eye.x, dz = p.z - eye.z, l = Math.hypot(dx, dz); to.set(p.x - dz / l * side, p.y + up, p.z + dx / l * side); const far = eye.distanceTo(to); ray.set(eye, to.sub(eye).normalize()); ray.far = far; assert.ok(ray.intersectObjects(walls, false).length, `${at}: from ${eye.toArray().map(v => v.toFixed(1))} one sees ${up} m of whoever stands at ${p.x}, ${p.z}`); }
    }
  }
  assert.ok(n > 60, `${n} times somebody was hidden`);
  eye.set(42.3, 2.5, -11.2); assert.ok(!R.hides({ x: 34.6, y: 1.2, z: 7.2 }, 2), 'under the tanks of the engine one sees through');
});

test('what one sees from the village is what stands here', () => {
  const off = OFFSET['k25/plain'], here = p => toRegion('k25/plain', p);
  assert.deepEqual(FAR.map(x => x - off.x), Object.values(STANDS)); room.points.mills.forEach((m, i) => { const l = here(LANDMARKS[`mill${i + 1}`]); assert.ok(Math.hypot(l.x - m.x, l.z - m.z) < .01, `mill ${i + 1}`); });
  const s = here(LANDMARKS.station); assert.ok(s.x > 33 && s.x < 47 && s.z > 10 && s.z < 15); assert.equal(LANDMARKS.station.h, 9);
  /* every pole of the country that is in this place stands here, or it is the mast of the signal */
  for (const [x, y, z] of POLES) { const p = here({ x, y, z }); if (p.x < -99 || p.x > 68 || p.z > 57) continue; assert.ok(room.world.solids.some(q => q.r && Math.hypot(q.x - p.x, q.z - p.z) < .5), `no pole at ${p.x}, ${p.z}`); }
});

test('the two stages the village sees are the two one can walk onto, with their own huts, racks and boats', async () => {
  const { STRAND } = await import('../src/courses/k25/land/far/strand.js'), { createCountry } = await import('../src/courses/k25/land/country.js');
  const scene = new THREE.Scene(), off = OFFSET['k25/plain'];
  createCountry('k25/coast', { scene });
  const views = scene => {
    const far = [];
    scene.traverse(o => { if (o.isMesh && /^far /.test(o.name)) far.push(o.geometry.attributes.position); });
    return far;
  };
  const far = views(scene), here = views(room.scene);
  const has = (p, x, y, z) => {
    for (let i = 0; i < p.count; i++) if (Math.abs(p.getX(i) - x) < .001 && Math.abs(p.getY(i) - y) < .001 && Math.abs(p.getZ(i) - z) < .001) return true;
    return false;
  };
  const distant = (x, y, z) => far.some(p => has(p, x + off.x, y, z + off.z));
  const { homes, width, deck } = STRAND;
  assert.deepEqual(homes.map(h => h.x), [-18, -62]);
  for (const p of far) for (let j = 0; j < p.count; j++) {
    if (Math.abs(p.getX(j) + 198) < 4 && p.getZ(j) > -57 && p.getZ(j) < -43) assert.ok(p.getY(j) <= 0, 'the old second stage has gone');
  }
  for (const [i, { x, end, hut: [a, b], net: [u, v, angle], tied: [bx, bz, yaw] }] of homes.entries()) {
    assert.ok(room.world.solids.some(s => s.surface === 'wood' && s.x0 === x - width / 2 && s.z1 === end && s.y1 === deck));
    for (const s of [-1, 1]) {
      const edge = x + s * width / 2;
      assert.ok(distant(edge, deck, end) && still.some(o => has(o.geometry.attributes.position, edge, deck, end)));
      assert.ok(!here.some(p => has(p, edge + off.x, deck, end + off.z)), 'only one deck in the plain');
    }
    assert.ok(distant(a - 3, 3.7, b + 2) && room.world.solids.some(s => s.x0 === a - 3 && s.z1 === b + 2));
    assert.ok(distant(u + 2.2 * Math.cos(angle) - .04 * Math.sin(angle), 2.93, v - 2.2 * Math.sin(angle) - .04 * Math.cos(angle)));
    assert.ok(distant(bx - 2.7 * Math.cos(yaw), .9, bz + 2.7 * Math.sin(yaw)), 'the bow is beside the deck');
    assert.deepEqual([room.shore.nets[i].x, room.shore.nets[i].z], [u, v]);
    assert.ok(room.scene.children.some(o => o.name === 'moored boat' && o.geometry.boundingSphere.center.distanceTo(new THREE.Vector3(bx, 1, bz)) < .01));
  }
});

test('one can walk through the wicket and to both ends, but even a shove or a jump stops at the water', async () => {
  const { circle } = await import('../src/engine/physics.js'), { homes, deck, width } = (await import('../src/courses/k25/land/far/strand.js')).STRAND;
  const walk = (b, x, z, n = 60) => { for (let i = 0; i < n; i++) { b.vx = x; b.vz = z; move(room.world, b, DT, 24); } return b; };
  assert.ok(walk(body(39, 1, 53.8), -5, 0).x < 35);
  for (const z of [52, 56]) assert.ok(walk(body(39, 1, z), -5, 0).x > 37);
  const stopped = b => assert.ok(b.touching.some(t => t.solid.barrier === 'canal'), 'stopped at ' + [b.x, b.z]);
  for (const { x, end } of homes) {
    const b = walk(body(x - .42, 1, 57), 0, 5, 240);
    stopped(b); assert.equal(b.y, deck); assert.ok(Math.abs(end - b.r - b.z) < .001);
    for (const side of [-1, 1]) {
      const jump = body(x, deck, 65); jump.vy = 9; walk(jump, side * 6, 0, 26);
      stopped(jump); assert.ok(jump.y > 2 && Math.abs(jump.x - x) < width / 2 - .3);
    }
    for (let i = 0; i < 10; i++) move(room.world, b, DT, 24, [circle(b.x, b.z - .39, .34, 1, 3)]);
    stopped(b); assert.ok(b.z <= end - b.r + .001);
  }
  const bank = walk(body(-30, 1, 59), 0, 6);
  stopped(bank); assert.ok(bank.y < .2); walk(bank, 0, -4); assert.equal(bank.y, 1);
});

test('the two friends sit side by side over the bay and can get up by hand or by walking', async () => {
  const { seats } = await import('../src/courses/k25/plain/shore.js');
  let seat, pose, frozen, standing;
  const game = { input: {}, board(s) { seat = s; }, hero: { act(p) { pose = p; }, freeze(f) { frozen = f; }, place(x, z, yaw, y) { standing = { x, z, y }; } } };
  const spots = seats(game); assert.equal(spots.length, 4);
  for (const [i, s] of spots.entries()) {
    if (i % 2) assert.ok(s.x - spots[i - 1].x > .7 && s.z === spots[i - 1].z);
    game.input.ahead = 1; s.do(); assert.ok(seat.tick(), 'the last step onto the stage does not make him get up');
    game.input.ahead = 0; const p = seat.tick(); assert.equal(p.x, s.x); assert.equal(p.y, 1.18); assert.equal(p.yaw, 0);
    assert.equal(pose, 'seat'); assert.equal(frozen, 'calm'); assert.equal(seat.spot.verb, 'Σήκω');
    if (i % 2) seat.spot.do(); else { game.input.ahead = 1; seat.tick(); game.input.ahead = 0; }
    assert.equal(pose, null); assert.equal(frozen, false); assert.equal(seat, null); assert.ok(standing.z < s.z && standing.y === p.y);
  }
});

test('one last fish, in either order of meeting them, and a bite every ten seconds', async () => {
  const { createFishers, bite } = await import('../src/courses/k25/plain/shore.js'), { PEOPLE } = await import('../src/courses/k25/plain/lines.js');
  for (const first of ['captain', 'wife']) {
    const mem = {}, kept = [], game = { mem, keep() { kept.push({ ...mem }); }, actor(o) { return { ...o, seat() {}, look() {}, pose() {}, face() {} }; } };
    const f = createFishers(game, room.shore), other = first === 'wife' ? 'captain' : 'wife';
    for (const [id, n] of [[first, 0], [first, 0], [other, 0], ['wife', 0], ['captain', 1], ['wife', 1]]) {
      f.update(f.who[id]); assert.deepEqual(Object.keys(f.who).filter(k => f.who[k].model.root.visible), ['captain', 'wife'], 'from the one stage one sees who is on the other'); f.update(f.who[id], f.who[id], a => a !== f.who[id]); assert.deepEqual(Object.keys(f.who).filter(k => f.who[k].model.root.visible), [id], 'but not through a house');
      await f.speak(id, (who, line) => { assert.equal(who, id); assert.equal(line, PEOPLE[id][n]); assert.equal(kept.at(-1)[id], n + 1); });
    }
    f.update({ x: 52, z: 8 }); assert.ok(!room.shore.rod.mesh.visible, 'from the platform of the station nobody can make them out');
    assert.equal(kept.length, 4); assert.deepEqual(kept.at(-1), { captain: 2, wife: 2 });
  }
  assert.equal(bite(7.2).dip, 1); assert.ok(bite(7.48).bend > .95);
  assert.ok(bite(8).fly > 0 && bite(8).fly < 1); assert.equal(bite(9).fly, 1); assert.deepEqual(bite(8), bite(18));
});

test('the gate stands open as soon as the plain is on the list, and nothing else decides it', () => { assert.equal(onward(), OPEN.includes('k25/plain')); });

test('one can come nowhere where the land ends', () => {
  const edge = [[-95, 4, -1, 0], [-95, 30, -1, 0], [-95, -40, -1, 0], [0, -55, 0, -1], [60, -55, 0, -1], [64, 20, 1, 0], [0, 57, 0, 1], [60, 57, 0, 1], [-60, 57, 0, 1]];
  for (const [x, z, dx, dz] of edge) { const b = body(x, 1, z, .34); for (let t = 0; t < 6; t += DT) { b.vx = dx * 5; b.vz = dz * 5; move(room.world, b, DT, 24); } const sand = dz > 0 && x < 3;
    assert.ok(b.x > -99.3 && b.x < 68.4 && b.z > -59.9 && (sand ? b.z > 61.6 && b.z < 62 && b.y > .1 && b.y < .21 : b.z < 60.1 && b.y > .9), `from ${x}, ${z} he comes to ${b.x.toFixed(1)}, ${b.y.toFixed(1)}, ${b.z.toFixed(1)}`); }
  const over = body(40, 1, 56, .34); for (let t = 0; t < 4; t += DT) { over.vz = 5; move(room.world, over, DT, 24); } assert.ok(over.z > 66, 'the bridge is open');
});

/* ---------- What it promises ---------- */
test('both wagons with a b have people in them as long as it waits; those on the open benches hop down at the platform and go home through the station, and nobody sits where he will sit', async () => {
  const { room: R, run } = await build(), T = R.train, all = () => { const l = []; R.scene.traverse(o => { if (o.name === 'guest') l.push(o); }); return l; }, there = () => all().filter(o => o.visible), at = o => { o.updateWorldMatrix(true, false); return new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); }, box = new THREE.Box3();
  await run(3); assert.equal(there().length, 4); assert.ok(T.people(6) === 6);
  for (const o of there()) { R.scene.updateMatrixWorld(true); box.setFromObject(o); assert.ok(o.parent === T.cars[2] && Math.abs(at(o).x - T.cars[2].position.x) < 1.9, 'on a bench'); assert.ok(box.max.y - 1.06 - 2.12 > .45, `one sees his head over the side, from the road too: ${box.max.y.toFixed(2)}`); assert.ok(box.min.z > 4 - 1.24 && box.max.z < 4 + 1.24, 'and he is inside it'); }
  assert.ok(there().some(o => at(o).z < 4) && there().some(o => at(o).z > 4), 'on both sides'); let tris = 0; there().forEach(o => o.traverse(m => { if (m.isMesh) tris += (m.geometry.index?.count ?? m.geometry.attributes.position.count) / 3; })); assert.ok(tris < 900, `cheap: ${tris}`);
  await run(30, T.go('platform')); assert.equal(there().filter(o => o.parent === T.cars[2]).length, 4, 'nobody jumps off while it goes');
  const marina = { place() {}, aboard() {}, walk: () => Promise.resolve(true) }, off = T.off(marina), high = new Map(); for (let i = 0; i < 100; i++) { await run(.05); for (const o of there()) if (o.parent !== T.cars[2]) high.set(o, Math.max(high.get(o) ?? 0, at(o).z > 5 && at(o).z < 5.5 ? at(o).y : 0)); }
  assert.equal(high.size, 4); await off; await run(14); assert.equal(there().length, 0); for (const o of all()) assert.ok(at(o).z > 16 && at(o).x < 37, 'gone behind the house, not in the middle of the platform');
  T.put('red'); await run(.2); assert.equal(there().length, 0); T.put('wait'); await run(.2); assert.equal(there().length, 4, 'and for somebody who begins anew they are there again'); T.put('platform'); await T.off(null, { now: true }); assert.equal(there().length, 0);
});

test('the train comes in, they get off, it goes back to the red light and on to the stop, and he sits in it all the while', async () => {
  const { room: R, run, told, actors } = await build(), T = R.train, passed = [], pass = (l, i) => passed.push(l + i);
  assert.equal(T.at, 'wait'); await run(.2); assert.ok(R.points.driver.z > 6); assert.ok(Math.abs(T.driver.x - R.points.driver.x) < .01, 'one speaks to him at his window'); assert.ok(Math.abs(R.points.window.x - T.window.x) < .01);
  assert.equal(await run(30, T.go('platform', { pass })), true); assert.deepEqual(passed.splice(0), ['b0', 'b1', 'a2']); assert.equal(T.at, 'platform'); assert.equal(T.moving, false); assert.equal(T.door().y, 1.2);
  const marina = { place(x, z) { this.x = x; this.z = z; }, aboard() {}, walk(x, z) { this.x = x; this.z = z; return Promise.resolve(true); } }; assert.equal(await run(12, T.off(marina)), true); await run(1);
  const { man, lady } = T.riders; for (const [n, a] of Object.entries({ marina, man, lady })) assert.ok(a.x > 26 && a.x < 54 && a.z > 5.9 && a.z < 10.2, `${n} is on the platform`); assert.ok(Math.hypot(man.x - lady.x, man.z - lady.z) > 1.2); assert.equal(lady.does, 'sit');
  await run(75); assert.equal(told.filter(t => t[0] === 'stone').length, 6, 'the crane has unloaded all of it');
  const seat = T.seat(0), beside = T.seat(1); assert.equal(await run(20, T.go('red', { pass })), true); assert.deepEqual(passed.splice(0), ['a0', 'b1']); assert.equal(seat, T.seat(0), 'the same object: whoever sits there goes with it'); assert.ok(Math.abs(seat.x - 24) < 2.5 && Math.abs(seat.z - 3.44) < .1 && beside.z > seat.z + .8); assert.equal(T.door().y, 1);
  /* others get on meanwhile, once, and whoever has not come yet stays behind */
  assert.equal(await run(40, T.board()), true); assert.equal(actors.filter(a => a.gone).length, 3); assert.equal(await run(1, T.board()), false); assert.equal(told.filter(t => t[0] === 'step').length, 10, 'three out of the door, four from the open benches, three in');
  let last = seat.x; const going = T.go('switch', { fast: () => true }); for (let i = 0; i < 60; i++) { await run(.05); assert.ok(Math.abs(seat.x - last) < 1.2); last = seat.x; } assert.equal(await run(30, going), true); assert.equal(await run(30, T.go('stop')), true); assert.ok(Math.abs(seat.x - (STANDS.stop - 4.2)) < .3); assert.equal(T.door().y, 1.2);
  const names = new Set(told.map(t => t[0])); for (const n of ['steam', 'chuff', 'clank', 'brakes', 'jolt', 'rest', 'doors', 'step', 'crane', 'a', 'b']) assert.ok(names.has(n), `nobody hears «${n}»`);
  /* out into the sun, as long as there is no Mountain */
  const west = T.go('west'); await run(8); assert.ok(seat.x < -84); T.put('stop'); assert.equal(await run(1, west), false, 'somebody was waiting for it'); assert.equal(T.at, 'stop'); T.put('away'); assert.equal(T.root.visible, false); assert.equal(actors.filter(a => !a.gone).length, 3, 'the driver and two who have something to say');
  T.put('stop'); const late = T.board(); await run(3); T.go('west'); await run(12); assert.equal(await run(1, late), true); assert.equal(actors.filter(a => !a.gone).length, 3);
});

test('sacks come down the chute and go into the wagon one by one, and pebbles count them', async () => {
  const { room: R, run, told } = await build(), { ramp } = R; R.train.put('stop'); await run(.1);
  ramp.put(1); assert.equal(ramp.count, 1); assert.equal(await run(3, ramp.load()), true); assert.equal(ramp.count, 0); assert.equal(ramp.wagon(), 1); assert.equal(await run(1, ramp.load()), false, 'there is none');
  assert.equal(await run(8, ramp.down()), true); const more = Promise.all([ramp.down(), ramp.down()]); await run(12, more); assert.equal(ramp.count, 3); assert.deepEqual(['sack-slide', 'sack-drop', 'sack-load'].map(n => told.some(t => t[0] === n)), [true, true, true]);
  for (let n = 0; n < 3; n++) await run(3, ramp.load()); assert.equal(ramp.count, 0); assert.equal(ramp.wagon(), 4);
  ramp.put(20); await ramp.down(); assert.equal(ramp.count, 21); await run(3, ramp.load()); assert.equal(ramp.count, 20); ramp.put(0);
  for (let n = 0; n <= 5; n++) R.pebbles(n); await run(1); R.pebbles(0); await run(1); assert.ok(told.filter(t => t[0] === 'pebble').length >= 6);
  for (const f of [() => R.signal('in', true), () => R.signal('out', false), () => R.lamp('silo', true), () => R.lamp('mountain', false), () => R.lever('switch'), () => R.mills(true), () => R.lantern(0, false), () => R.book('closure', false), () => R.suitcase('platform'), () => R.tape('ΒΟΥΝΟ: Ο ΠΥΡΓΟΣ ΔΕΝ ΑΠΑΝΤΑΕΙ. ΠΟΙΑ ΤΡΕΝΑ ΔΕΧΕΣΤΕ;'), () => R.bell()]) assert.equal(f(), R); await run(3);
  for (const k of ['expressions', 'guessing', 'closure', 'pumping']) assert.ok(R.points[`book${k[0].toUpperCase()}${k.slice(1)}`], k);
});

test('few things to draw, and of each only what one can see from where one stands: a fifth of it, and nowhere half', () => {
  const all = [...still, ...wheat], count = o => o.layers.mask ? Math.min(o.geometry.drawRange.count, o.geometry.index.count) / 3 : 0, cam = new THREE.PerspectiveCamera(52, 16 / 9, .1, 9000), total = all.reduce((n, o) => n + whole(o.geometry).length / 3, 0); let sum = 0, looks = 0;
  assert.ok(all.length <= 18, `${all.length} materials`); assert.ok(total < 25000, `${total} triangles`);
  for (const { x, z } of [room.spawn, room.points.lena.platform, room.points.telegraph, room.points.marina.signalOut, room.points.tasos.ramp].flat()) for (let yaw = 0; yaw < 360; yaw += 45) { const a = yaw * Math.PI / 180; cam.position.set(x - Math.sin(a) * 6, 3.4, z - Math.cos(a) * 6); cam.lookAt(x, 2.4, z); cam.updateMatrixWorld(true); room.scene.onBeforeRender(null, room.scene, cam); const n = all.reduce((n, o) => n + count(o), 0); assert.ok(n < total * .45, `${n} of ${total} from ${x}, ${z}, ${yaw}`); sum += n; looks++; }
  assert.ok(sum / looks < total * .2, `${sum / looks} of ${total}`);
});

test('the underside of every crown is closed, including the poplars shared with town and wheel', async () => {
  const { createProps } = await import('../src/courses/k25/plain/props.js'), T = createProps({ bark: [0, 0, 1, 1] });
  const leaves = [...T.tree(), ...T.poplar()].filter(p => p.m === 'leaves'); assert.equal(leaves.length, 4);
  for (const { s: { pos } } of leaves) {
    const edges = new Set(), point = i => pos.slice(i, i + 3).map(v => Math.round(v * 1000)).join(',');
    for (let i = 0; i < pos.length; i += 9) for (let j = 0; j < 9; j += 3) {
      const a = point(i + j), b = point(i + (j + 3) % 9);
      if (a !== b && !edges.delete(b + '/' + a)) edges.add(a + '/' + b);
    }
    assert.equal(edges.size, 0, 'each edge has leaves on both sides');
  }
});
