/* The deck of the cable car (src/courses/k25/mountain/deck.js) in its true place, with the real room and the real pigeon, and without a picture: what hangs, what moves, where one may walk.
   Whatever is called twice, too early or in the middle of something else has to end as if it had been called alone, and every promise is kept. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3 } from 'three';
import { enter } from './kit/place.js';
const { createRoom } = await import('../src/courses/k25/mountain/room.js'), { MOST, PLACE, STEP } = await import('../src/courses/k25/mountain/deck.js');

const Y = 24, NORTH = Math.PI, near = (a, b, by = .02) => Math.abs(a - b) <= by, heard = [];
let room;
const g = await enter({ createPlace(game) {
  room = createRoom(game); room.heard = what => heard.push(what);
  return { scene: room.scene, world: room.world, lightAt: room.lightAt, spots: [], spawn: { ...room.points.stand, look: NORTH }, update(dt, time, who) { room.update(dt, time, who); } };
} }), { rope, points: P } = room;

/* What an eye would see: the things that hang, from the farthest to place 1, as [letter, x, height of the foot, z]. A cabin is wider than a weight. */
const box = new Box3(), things = () => room.scene.children.filter(o => o.name.startsWith('rope ') && o.visible).map(o => [o.name.at(-1), +o.position.x.toFixed(2), +o.position.y.toFixed(2), +o.position.z.toFixed(2)]);
const hangs = () => things().filter(t => t[3] === 0).sort((a, b) => a[1] - b[1]), word = () => hangs().map(t => t[0]).join('');
/* The gate of the ladder. The landing at the upper end has one too. */
const shut = () => room.world.solids.some(s => s.barrier === 'cabin' && s.y1 < 30), calm = async () => { await g.until(() => !rope.busy, 60); await g.run(1.5); };
/** The same row put there at once: what is on the rope has to look like it. */
const all = () => JSON.stringify(things().map(t => t.join(' ')).sort()), asPut = async row => { const is = all(); rope.put(row); await g.run(1.5); assert.equal(is, all(), row); };

test('what is hung comes in at place 1 and pushes the others one place on, and what is taken off goes back to its shelf', async () => {
  rope.put('');
  for (const [i, c] of [...'bbaa'].entries()) { const there = rope.hang(c); assert.equal(rope.row, 'bbaa'.slice(0, i + 1), 'the word is this at once'); await g.run(3); assert.equal(await there, true); assert.equal(word(), rope.row); assert.ok(near(hangs().at(-1)[1], PLACE(1)), 'the last letter hangs at place 1'); }
  hangs().forEach((t, i) => assert.ok(near(t[1], PLACE(4 - i)), `the ${i + 1}. letter hangs ${3 - i} places further on`));
  await asPut('bbaa');
  const off = rope.off(); assert.equal(rope.row, 'bba'); await g.run(3); assert.equal(await off, true); assert.equal(word(), 'bba'); await asPut('bba');
  assert.equal(things().filter(t => t[3] !== 0).length, 2, 'on each shelf stands the next one');
});

test('eight hang there and not a ninth, and of an empty rope nothing is taken', async () => {
  rope.put('bbbbaaaa'); assert.equal(MOST, 8); assert.equal(await rope.hang('a'), false); assert.equal(rope.row, 'bbbbaaaa'); rope.put('ba'); rope.leave(1, { now: true }); assert.equal(await rope.hang('a'), false, 'nor when the row has left'); assert.equal(await rope.off(), false);
  rope.put(''); assert.equal(await rope.off(), false); assert.equal(await rope.hang('c'), false); assert.equal(rope.row, '');
});

test('it is the same at once, fast, twice, and in the middle of something else', async () => {
  let seed = 7; const dice = n => (seed = seed * 16807 % 2147483647) % n, kept = [];
  for (let round = 0; round < 60; round++) {
    const what = dice(8), how = [{}, { fast: true }, { now: true }][dice(3)];
    if (what < 4) kept.push(rope.hang(what % 2 ? 'a' : 'b', how)); else if (what < 6) kept.push(rope.off(how)); else if (what === 6) rope.put('bbbaaa'.slice(dice(6))); else kept.push(rope.leave(dice(3) / 2, { secs: 2, ...how }));
    await g.run(dice(12) / 10);
    if (what === 7) { kept.push(rope.leave(0, { now: true })); assert.equal(rope.gone, 0); }
  }
  const { row } = rope; await calm(); assert.equal((await Promise.all(kept)).length, kept.length); assert.equal(rope.row, row); assert.equal(word(), row); await asPut(row);
});

test('all letters of the row stand in one line, and only where it does not balance one sees the rope give way', async () => {
  const low = async row => { rope.put(row); await g.run(2); return hangs().map(([c, , y]) => y + (c === 'a' ? 2.55 : 1.4) - Y); };
  for (const row of ['', 'ba', 'bbbaaa', 'bbbbaaaa']) { const at = await low(row); assert.ok(at.every(y => near(y, .6 + 2.55)), `${row}: level`); assert.equal(rope.balances, true); }
  for (const row of ['b', 'bbb', 'bab', 'aaa', 'bbaab', 'ab']) { const at = await low(row); assert.ok(Math.min(...at) < .6 + 2.55 - .4, `${row}: it hangs low`); assert.equal(rope.balances, false); assert.ok(hangs().every(([c, , y]) => y - Y > (c === 'a' ? .14 : .39)), `${row}: and nothing goes through the planks`); }
  /* where the rope itself is lowest */
  const deepest = () => { const p = room.scene.getObjectByName('rope').geometry.attributes.position; let x = 0, y = 99; for (let i = 0; i < 24 * 24; i++) if (p.getY(i) < y - .001) { y = p.getY(i); x = p.getX(i); } assert.ok(y < Y + 7.2 - 1, 'a good metre'); return x; };
  const deep = async row => { rope.put(row); await g.run(2); return deepest(); };
  assert.ok(await deep('bbbbaa') < PLACE(3), 'with too many weights on their side'); assert.ok(await deep('baaaaa') > PLACE(4), 'with too many cabins on theirs');
});

test('the wheel creaks whenever the row has moved and does not balance', async () => {
  rope.put(''); heard.length = 0; for (const c of 'bbaa') { rope.hang(c); await calm(); } assert.deepEqual(heard.filter(h => h === 'creak' || h === 'taut'), ['creak', 'creak', 'creak', 'taut']); assert.equal(heard.filter(h => h === 'hook').length, 4);
});

test('the gate of the ladder opens only onto a cabin that hangs still at place 3, and stops whoever is too early', async () => {
  const at = PLACE(3); assert.equal(at, P.ladder.x);
  for (const [row, open, may] of [['', true, false], ['aaa', false, false], ['bbaa', true, false], ['bbbaaa', true, true], ['bbbbaaaa', true, true]]) {
    rope.put(row); rope.door(open); g.stand(P.ladder.x, P.ladder.z, NORTH); await g.run(1); assert.equal(shut(), !may, `${row} ${open}`);
    await g.push(0, -1, 1.6); assert.equal(g.hero.z < .7, may, `${row}: is he in it?`); assert.ok(near(g.hero.y, Y + .6, .05), `${row}: he stands on the ladder, or in the cabin, as high`);
  }
  assert.ok(await g.go(P.ladder.x, P.ladder.z + .6, { near: .5, secs: 6 }), 'and he gets out again'); rope.put('bbbaaa'); await g.run(.5); assert.ok(!shut()); rope.hang('a'); await g.run(.4); assert.ok(shut(), 'it shuts as soon as the row moves'); await calm(); rope.door(false);
});

test('nobody is shut into a thing that comes to hang where he stands', async () => {
  rope.put(''); g.stand(PLACE(1), 0, NORTH); rope.hang('a'); await calm(); const { x, z } = g.hero; await g.push(0, 1, 1.5); assert.ok(g.hero.z > z + 1.4, `he walks away from ${x.toFixed(1)}, ${z.toFixed(1)}`); await g.run(.5);
  await g.push(0, -1, 2); assert.ok(g.hero.z > .85, 'and does not get into it again');
});

test('one walks from the stairs to every place of the deck, whatever hangs there', async () => {
  for (const row of ['', 'bbbaaa', 'bbbbaaaa']) for (const [name, p] of Object.entries({ stand: P.stand, rule: P.rule, ladder: P.ladder, stand2: P.stand, bench: { x: P.bench.x + 1.2, z: P.bench.z }, mitsos: P.mitsos.foot, shelfA: P.shelfA, shelfB: P.shelfB, places: P.places, up: P.up, granny: P.granny.deck, 'granny at the board': P.granny.rule, 'granny at the ladder': P.granny.ladder, stairs: P.stairs2Top })) {
    if (name === 'stand') { rope.put(row); g.stand(P.stairs2Top.x, P.stairs2Top.z, P.stairs2Top.yaw); await g.run(.3); }
    assert.ok(await g.go(p.x, p.z, { near: 1.1, secs: 14 }), `${name} with «${row}»: he is at ${g.hero.x.toFixed(1)}, ${g.hero.z.toFixed(1)}`); assert.ok(near(g.hero.y, Y, .5));
  }
});

test('the row goes up with the two seats, comes to the rim of the plateau, and is back at the ladder', async () => {
  rope.put('bbbaaa'); const { seat, seat2, floor } = rope, from = { ...seat }, up = rope.leave(1, { secs: 20 }), ys = []; heard.length = 0;
  assert.ok(near(from.x, PLACE(3) - .7) && near(from.y, Y + .6 + .47) && near(seat2.z, -seat.z), 'they sit side by side at the back of it');
  for (let s = 0; s < 20; s++) { await g.run(1); ys.push(seat.y); }
  assert.equal(await up, true); assert.equal(rope.gone, 1); assert.ok(near(floor.x, -108.6) && near(floor.y, 46), `it stands at ${floor.x.toFixed(2)}, ${floor.y.toFixed(2)}`); assert.ok(ys.every((y, i) => !i || y >= ys[i - 1] - 1e-9), 'it never goes back');
  assert.deepEqual(heard.filter(h => h === 'start' || h === 'arrive'), ['start', 'arrive']); assert.equal(rope.seat, seat, 'it is always the same seat'); const [first] = hangs(); assert.ok(first[1] <= -108.5, 'what was before it has been taken off up there');
  await rope.leave(0, { now: true }); assert.ok(near(seat.x, from.x) && near(seat.y, from.y)); rope.leave(1, { secs: 20 }); await g.run(7); rope.put('bbbaaa'); assert.ok(near(seat.x, from.x), 'put() has the whole of it down here again'); assert.equal(rope.gone, 0);
});

test('the lamps, the bell and the cabin that somebody else drives', async () => {
  for (const name of ['balance', 'stairs']) { assert.equal(room.lamp(name, true), room); assert.equal(room.lamp(name, false), room); } room.lamp('nothing', true);
  rope.put('aaa'); await g.run(.2); const count = () => things().length, ours = count(), v = rope.vehicle(); assert.ok(v.isObject3D); box.setFromObject(v); assert.ok(near(box.min.y, -.14, .05) && near(box.max.y, 6.6, .05), `from ${box.min.y} to ${box.max.y}`); assert.equal(count(), ours, 'none of ours is missing');
  rope.away(true); await g.run(.2); assert.equal(count(), ours - 1); rope.away(false); await g.run(.2); assert.equal(count(), ours); room.bell(); assert.equal(heard.at(-1), 'bell');
});

test('the painted places lie free: no shelf stands between them and the one picture, and everything of it is in the picture', async () => {
  const { from, at } = rope.frame, pitch = Math.atan2(from.y - at.y, from.z - at.z), tan = Math.tan(27.5 * Math.PI / 180), see = (x, y, z) => { const dy = y - from.y, dz = z - from.z, deep = -dz * Math.cos(pitch) - dy * Math.sin(pitch); return [(x - from.x) / deep / tan / (16 / 9), -(dy * Math.cos(pitch) - dz * Math.sin(pitch)) / deep / tan]; };
  for (const [what, ...p] of [['the farthest thing', PLACE(8) - 1.2, 26, 0], ['the lamp', -72, Y + 7.6, -3.7], ['the first drawing', -72.2, Y, 9.6], ['the loop of the second', -74, Y, 14.2], ['his feet', P.stand.x, Y, P.stand.z], ['place 1', PLACE(1) + 1, 26, 0]]) { const [x, y] = see(...p); assert.ok(Math.abs(x) < .97 && y > -.86 && y < .99, `${what} at ${x.toFixed(2)}, ${y.toFixed(2)}`); }
  /* over the top of a weight on its shelf, letter and all, one looks down onto the planks: that far north of it they are hidden */
  const top = Y + .45 + 1.4 + .96, z = 8, hidden = z - (top - Y) / ((from.y - top) / (from.z - z)); assert.ok(hidden > 4, `from z ${hidden.toFixed(2)}`); assert.ok(STEP * 7 < 20);
});
