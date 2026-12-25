/* Who works in the fields of the Κάμπος (src/courses/k25/plain/farm.js), without a picture: the real land, real people on real feet, and a clock that is stepped by hand. A small
   figure for whoever is far, each at his own work when one is near, no foot that skates, sheaves that are carried and not lost, and whoever is spoken to stops and goes on afterwards. */
import test from 'node:test';
import assert from 'node:assert/strict';
const canvas = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : () => g, set: () => true }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: canvas };
const THREE = await import('three'), { createRoom } = await import('../src/courses/k25/plain/room.js'), { HANDS, createFarm } = await import('../src/courses/k25/plain/farm.js'), { createActor } = await import('../src/people/actor.js');
const { PEOPLE } = await import('../src/courses/k25/plain/lines.js'), { RATE } = await import('../src/people/poses.js');

const DT = 1 / 30, IDS = ['reaper', 'ewe', 'uncle', 'elder', 'lad'];
/** The land, the five, and somebody who looks: at(x, z) puts him there, with the lens two metres behind and above him, looking north-west. */
async function build() {
  const hero = { x: -60, y: 1, z: 0 }, camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 400), actors = [], cast = new THREE.Group(); let room = null, said = null, time = 0;
  const game = { shared: {}, hero, view: { camera }, writing: o => ({ ...o, show() {}, draw() {}, set() {} }), actor(o) { const a = room ? createActor({ scene: cast, world: room.world, shadow: false, ...o }) : { ...o, yaw: 0, place() {}, aboard() {}, walk: () => Promise.resolve(true), seat() {}, pose() {}, look() {}, remove() {} }; if (room) actors.push(a); return a; } };
  room = await createRoom(game); room.scene.add(cast);
  const farm = createFarm({ game, room, speaks: () => said }), at = (x, z, to = [20, 38]) => { hero.x = x; hero.z = z; camera.position.set(x + (x - to[0]) * .15, 3.2, z + (z - to[1]) * .15); camera.lookAt(to[0], 1.5, to[1]); camera.updateMatrixWorld(true); camera.matrixWorldInverse.copy(camera.matrixWorld).invert(); };
  /** So many seconds go by. each(): after every step */
  const run = async (secs, each = null) => { for (let t = 0; t < secs - 1e-9; t += DT) { time += DT; room.update(DT, time, hero); farm.update(DT); for (const a of actors) a.update(DT, time, hero); cast.updateMatrixWorld(true); each?.(); await 0; await 0; } };
  return { room, farm, hero, at, run, say(id) { said = id; }, get time() { return time; }, w: id => farm.hands.find(o => o.id === id) };
}

test('five work there, each somebody of his own: an animal in clothes for the sun, a line of his own, and no more than any other costs', async () => {
  const { farm } = await build(), seen = new Set();
  assert.deepEqual(Object.keys(farm.who), IDS); assert.deepEqual(Object.keys(HANDS), IDS);
  for (const id of IDS) {
    const { name, voice, look } = HANDS[id], m = farm.who[id].model, line = PEOPLE[id];
    assert.ok(name && voice && farm.who[id].name === name, id); assert.ok(m.triangles <= 700, `${id}: ${m.triangles} triangles`); assert.equal(m.root.children.filter(o => o.isMesh).length, 2, `${id}: body and outline`);
    assert.ok(look.extras.includes('straw'), `${id} has no hat for the sun`); assert.equal(!!m.tool, id !== 'lad', `${id} and the scythe`);
    assert.equal(line.length, 1); assert.ok(line[0].split(/\s+/).length <= 14, `${id}: ${line[0].split(/\s+/).length} words`); assert.ok(!/όνειρ|ύπν|ξύπν|τάξη/.test(line[0]), 'nobody there knows that he dreams');
    seen.add(look.species); seen.add(name); seen.add(line[0]); seen.add(JSON.stringify(look.build ?? 'student'));
  }
  assert.equal(seen.size, 20, 'no two of them are the same animal, of the same build, with the same name or the same words');
  const tall = IDS.map(id => farm.who[id].model.tall); assert.ok(Math.max(...tall) - Math.min(...tall) > .5, 'one tells them apart by their size as well');
});

test('from far a small figure stands for each, near by he is there himself, where it stood, and it is gone', async () => {
  const { room, farm, at, run, w } = await build(), figures = () => { const p = room.scene.getObjectByName('people in the fields').geometry.attributes.position, set = new Set(); for (let i = 0; i < p.count; i++) set.add(`${p.getX(i).toFixed(2)},${p.getY(i).toFixed(2)},${p.getZ(i).toFixed(2)}`); return set.size; };
  at(-60, 0); await run(.5); const all = figures();
  for (const id of IDS) { assert.equal(w(id).here, false); assert.equal(farm.who[id].model.root.visible, false, `${id} is drawn from 90 m`); }
  const strikes = IDS.map(id => { const m = farm.who[id].model, strike = m.strike; let n = 0; m.strike = (...a) => { n++; return strike(...a); }; return () => n; });
  await run(2); assert.ok(strikes.every(n => n() === 0), 'and nobody who is not there is asked for a pose');
  /* he comes along the line, from the west: the nearest is real first, and each begins where his figure stands */
  at(-32, 8); await run(.2); assert.deepEqual(IDS.filter(id => w(id).here), [], 'at 60 m all are figures');
  at(-28, 30); await run(.2); assert.deepEqual(IDS.filter(id => w(id).here), ['elder'], 'whoever is within 46 m of him, and nobody else');
  const e = farm.who.elder, h = w('elder').hand; assert.ok(Math.hypot(e.x - h.x, e.z - h.z) < .1 && e.model.root.visible); assert.ok(figures() < all - 20, 'his figure is gone');
  at(39, 38); await run(.2); assert.deepEqual(IDS.filter(id => w(id).here), IDS); assert.ok(figures() <= 5, `${figures()} corners of figures are left`);
  /* and away again: the boy at once, since his figure goes on from where he is, a mower when he is back where his stands, or out of the picture */
  await run(20); const lad = farm.who.lad, was = (lad.x - w('lad').hand.x), mid = IDS.filter(id => id !== 'lad' && !w(id).job.atHome); assert.ok(mid.length >= 3, 'they are along their rows by now');
  at(-25, 10, [20, 38]); await run(.2); assert.equal(w('lad').here, false); assert.ok(Math.abs(room.field.walker().at - was) < .5, `the figure of the boy is ${room.field.walker().at.toFixed(1)} m along, he was ${was.toFixed(1)}`);
  for (const id of mid) assert.equal(w(id).here, true, `${id} is in the picture and not where his figure stands: he stays`);
  at(-40, 10, [-80, 0]); await run(.2); for (const id of IDS) { assert.equal(w(id).here, false, `${id} is out of the picture`); const a = farm.who[id], hd = w(id).hand; if (id !== 'lad') assert.ok(Math.hypot(a.x - hd.x, a.z - hd.z) < .1, 'and waits where his figure stands'); }
  assert.equal(figures(), all, 'all five figures stand there again');
});

test('a mower goes along his row as fast as his stroke takes him, comes back with the scythe on his shoulder, wipes his brow, and begins again', async () => {
  const { farm, at, run, w } = await build(), log = Object.fromEntries(IDS.map(id => [id, []])), mowers = IDS.filter(id => id !== 'lad'), last = {};
  at(39, 38); await run(.2);
  await run(150, () => { for (const id of mowers) {
    const { job, hand, dx, dz, a } = w(id), s = job.state, along = (a.x - hand.x) * dx + (a.z - hand.z) * dz, off = Math.abs((a.x - hand.x) * dz - (a.z - hand.z) * dx), l = last[id];
    if (log[id].at(-1) !== s) log[id].push(s);
    assert.ok(along > -.3 && along < hand.long + .3 && off < .3, `${id} is ${along.toFixed(2)} m along his row and ${off.toFixed(2)} beside it`);
    if (s === 'mow' && l?.s === 'mow') assert.ok(Math.abs(along - l.along - a.model.gait.speed.mow * DT) < 1e-6, `${id} goes on by ${(along - l.along).toFixed(4)} m in a step: his feet skate`);
    last[id] = { s, along };
  } });
  for (const id of mowers) { const text = log[id].join(' '); assert.ok(/mow up back rest turn mow/.test(text), `${id}: ${text}`); }
  /* the old one is the slowest of them, and all of them slow: a scythe is no machine */
  const speed = id => farm.who[id].model.gait.speed.mow; assert.ok(mowers.every(id => speed(id) > .04 && speed(id) < .15)); assert.equal(Math.min(...mowers.map(speed)), speed('elder'));
});

test('the boy takes the sheaves over one by one, stands them up against the others, and none is ever lost or in two places', async () => {
  const { room, farm, at, run, w } = await build(), job = w('lad').job, log = [], count = () => ['lies', 'hands', 'stands'].map(k => job.sheaves.filter(s => s.where === k).length), P = room.field.sheaves.mesh.geometry.attributes.position, V = P.count / 6;
  at(39, 38); await run(.2); let most = 0;
  await run(170, () => {
    const [lies, hands, stands] = count(), s = job.state; if (log.at(-1) !== s) log.push(s);
    assert.equal(lies + hands + stands, 6); assert.ok(hands <= 1); assert.equal(hands === 1, farm.who.lad.model.hold.children.length === 1, `${s}: what is in his hands is what he carries`); most = Math.max(most, stands);
    for (const sheaf of job.sheaves) { let low = 9, far = 0; for (let i = sheaf.i * V; i < (sheaf.i + 1) * V; i++) { low = Math.min(low, P.getY(i)); far = Math.max(far, Math.hypot(P.getX(i) - farm.who.lad.x, P.getZ(i) - farm.who.lad.z)); } assert.ok(low > .85, `a sheaf is ${(1 - low).toFixed(2)} m in the ground`); if (sheaf.where === 'hands' && sheaf.since > .4) assert.ok(far < 1.1, `the one he carries is ${far.toFixed(2)} m from him`); }
  });
  const text = log.join(' '); assert.ok(/fetch lift bring lay/.test(text) && /lay breath/.test(text) && text.endsWith('done'), text); assert.equal(most, 6); assert.deepEqual(count(), [0, 0, 6]);
  /* he rests as long as one looks. As soon as nobody sees the two heaps, all is as it was */
  await run(8); assert.equal(job.state, 'done'); at(39, 38, [60, 38]); await run(.3); assert.deepEqual(count().slice(0, 1), [4].slice(0, job.state === 'lift' ? 0 : 1)); assert.notEqual(job.state, 'done');
});

test('whoever is spoken to stops, answers, and goes on with his work afterwards: the mower where he left his row, the boy with what he carries', async () => {
  const { farm, at, run, say, w } = await build(); at(39, 38); await run(12);
  for (const id of IDS) {
    const { a, job, hand, dx, dz } = w(id), where = () => (a.x - hand.x) * dx + (a.z - hand.z) * dz, load = a.model.hold.children.length;
    while (!['mow', 'fetch', 'bring'].includes(job.state)) await run(.5);
    const s = job.state, before = where(); say(id); farm.asked(id); a.talk(true); await run(3);
    assert.equal(job.state, 'attend', `${id} goes on with ${job.state} while he is spoken to`); assert.ok(Math.abs(where() - before) < .5, `${id} went ${Math.abs(where() - before).toFixed(2)} m on meanwhile`); assert.equal(a.model.hold.children.length, load, 'and has what he had');
    say(null); a.talk(false); await run(1.5); assert.equal(job.state, 'attend', 'a moment more, for whoever has not gone yet'); await run(4);
    assert.ok([s, 'turn', 'again', 'lift', 'lay'].includes(job.state), `${id} was at ${s} and is at ${job.state} now`); if (s === 'mow') { while (job.state !== 'mow') await run(.25); assert.ok(Math.abs(where() - before) < .6, `${id} begins ${Math.abs(where() - before).toFixed(2)} m from where he stopped`); }
  }
});

test('whoever stands where a blade goes makes the mower wait, and he goes on when the way is free', async () => {
  const { farm, hero, at, run, w } = await build(), { a, job, dx, dz } = w('uncle'); at(39, 38); await run(6); assert.equal(job.state, 'mow');
  hero.x = a.x + dx * 1.5; hero.z = a.z + dz * 1.5; await run(1); assert.equal(job.state, 'wait'); const x = a.x; await run(3); assert.equal(job.state, 'wait'); assert.ok(Math.abs(a.x - x) < .05, 'he stands');
  hero.x = 39; hero.z = 38; await run(4); assert.equal(job.state, 'mow');
  assert.equal(RATE, 16);
});
