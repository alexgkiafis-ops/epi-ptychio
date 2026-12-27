/* Γιαγιά goes with him («grandma stuck on that bridge wont follow me and just seems to be walking there», the user, 26/12/2026): over the bridges into the valley of the wheel and into the town and back, up
   the stairs, and where she cannot go she waits. The real places side by side, as they are drawn (test/kit/land.js), and in every frame of all of it: there is one of her, she is never set down where one
   sees it, she never walks on the spot, and she never glides: when she gets on, her legs go («is following me without walk animation till I stop», out of the town, 27/12/2026). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { land } from './kit/land.js';
const { before } = await import('../src/courses/k25/plain/play.js'), { WHEEL, BOARD, here, WATER } = await import('../src/courses/k25/land/far/mill.js'), { ROAD, HOUSES, bend, street } = await import('../src/courses/k25/town/plan.js'), { GRANNY, HOLD } = await import('../src/courses/k25/wheel/lines.js'), { LINES, BIRD } = await import('../src/courses/k25/town/lines.js'), { floorAt } = await import('../src/engine/physics.js');

const PLAIN = 'k25/plain', VILLAGE = 'k25/coast', WHEEL_ = 'k25/wheel', TOWN = 'k25/town', HER = 'Γιαγιά', DT = 1 / 30;
const l = await land({ at: PLAIN, mem: { [PLAIN]: before('leave') }, places: [PLAIN, TOWN, WHEEL_, VILLAGE] });
Date.now = () => 4000 + l.here.time * 1000;   /* the wheel turns by the clock on the wall: here a minute takes a second */
const her = () => l.drawn(HER)[0] ?? null, off = () => l.here.place.scene.userData.offset, gap = () => { const g = her(), { hero } = l.here, o = off(); return g ? Math.hypot(g.at.x - hero.x - o.x, g.at.z - hero.z - o.z) : Infinity; };
const walks = () => l.here.probe.granny?.walks ?? l.here.probe.walks, seen = p => { const o = off(); return walks().seen({ x: p.x - o.x, y: p.y - o.y, z: p.z - o.z }); };
/* What holds in every frame. last: where she was, null after he has been put somewhere. steps: since when her legs go, and where that was */
let last = null, steps = [], still = false, slides = 0;
l.watch = () => {
  const all = l.drawn(HER), n = `${l.name} at ${l.here.hero.x.toFixed(1)}, ${l.here.hero.z.toFixed(1)}`; assert.ok(all.length < 2, `two of her. ${n}`);
  const g = all[0]; if (!g || still) { last = null; steps = []; return; }
  if (last) { const d = Math.hypot(g.at.x - last.x, g.at.z - last.z); if (d > .4) { assert.ok(!seen(last) && !seen(g.at), `she is set down ${d.toFixed(1)} m further on where one sees it. ${n}`); steps = []; } }
  if (last) { const v = Math.hypot(g.at.x - last.x, g.at.z - last.z) / DT; slides = v > 1 && v < .4 / DT && !['run', 'walk'].includes(g.a.posed) ? slides + 1 : 0; assert.ok(slides < 3, `she glides at ${v.toFixed(1)} m a second and stands like «${g.a.posed}». ${n}`); }
  last = g.at;
  if (['run', 'walk'].includes(g.a.stance().act)) { steps.push(g.at); if (steps.length > 1 / DT) { const p = steps.shift(), way = steps.reduce((m, q) => Math.max(m, Math.hypot(q.x - p.x, q.z - p.z)), 0); assert.ok(way > .3, `a second on the spot at ${g.a.x.toFixed(1)}, ${g.a.z.toFixed(1)} in ${g.place}. ${n}`); } } else steps = [];
};
/** He is somewhere at once, and she is with him after a moment. */
async function put(x, z, yaw, y) { last = null; steps = []; l.here.stand(x, z, yaw, y); assert.ok(await l.run(40, () => gap() < 2.5), `she does not come to ${x}, ${z}`); await l.run(1); await l.here.read(4); last = null; }
/** Out of the menu. */
async function ride(name) { still = true; await l.ride(name); still = false; }
async function way(...points) { for (const [x, z] of points) await l.go(x, z, { secs: 20 }); }
const at = (u, v) => here(u, v), up = WHEEL.yaw + Math.PI;

test('into the valley and back: she crosses with him in the middle of her step, and is beside him over there', async () => {
  await put(58, 36, Math.PI / 2); await l.go(76, 36); assert.equal(l.name, WHEEL_); assert.equal(her()?.place, WHEEL_, 'in the frame of the step itself'); assert.ok(gap() < 2.2, `${gap()}`); assert.equal(her().a.stance().act, 'run', 'and her legs go on');
  await l.go(-78, 21.6); assert.ok(gap() < 4, `ten metres into the valley she is ${gap().toFixed(1)} m from him`); await l.run(1.5); assert.equal(her().a.stance().act, 'idle'); assert.ok(gap() < 2.6);
  assert.ok(l.rooms[WHEEL_].place.probe.room.folk.granny === her().a, 'the wheat gives way to her');
  const w = l.here; w.face(her().a); await w.run(.2); assert.equal(w.offered(), 'granny'); for (const text of GRANNY) { await w.act(); assert.equal(w.talking?.text, text); await w.act(); await w.run(.2); }
  await l.go(-94, 20); assert.equal(l.name, PLAIN); assert.equal(her()?.place, PLAIN); await l.go(58, 36); await l.run(1); assert.ok(gap() < 2.6, `back in the plain she is ${gap().toFixed(1)} m from him`);
});

test('into the town, up the stairs to the square, over to the benches, and all the way back', async () => {
  await put(50, -52, Math.PI); await l.go(50, -68); assert.equal(l.name, TOWN); assert.equal(her()?.place, TOWN); let far = 0;
  await way(...ROAD.slice(1)); assert.ok(gap() < 3);
  await way([0, 22.3]); await l.run(.4); await l.here.read(); assert.deepEqual(l.here.said.slice(-BIRD.first.length).map(([, line]) => line), BIRD.first.map(([, line]) => line));
  await way([0, 8], [0, -6]); assert.ok(Math.abs(l.here.hero.y - 14) < .1); await l.run(1.5); far = gap(); assert.ok(far < 3 && Math.abs(her().a.y - 14) < .1, `on the square: ${far.toFixed(1)} m, her feet at ${her().a.y}`);
  await way([7, 1.5], [17, 2.5]); await l.run(1.5); assert.ok(gap() < 3, 'the lids of the houses below are the edge of the square'); assert.ok(!l.here.probe.granny.waits);
  const t = l.here; for (const text of LINES.granny) { t.face(her().a); await t.run(.2); assert.equal(t.offered(), 'granny'); await t.act(); assert.equal(t.talking?.text, text); await t.act(); await t.run(.2); }
  await way([7, 1.5], [0, -4], [0, 8], [0, 22], ...ROAD.slice(0, -1).reverse()); await l.go(64, 100); assert.equal(l.name, PLAIN); assert.equal(her()?.place, PLAIN); await l.go(50, -50); await l.run(1); assert.ok(gap() < 2.6);
});

test('he runs ahead over the border: she finishes her way on her own feet, also when he turns round meanwhile', async () => {
  for (const back of [false, true]) {
    await put(64, 36, Math.PI / 2); const { granny } = l.here.probe.WHO, lag = () => { l.here.probe.walks.halt(granny); granny.place(48, 36.4, Math.PI / 2, 1); l.here.probe.walks.beside(granny); last = null; }; lag(); await l.go(76, 36); assert.equal(l.name, WHEEL_); assert.equal(her()?.place, PLAIN, 'she is still over there'); assert.ok(gap() > 6);
    if (back) { await l.go(-94, 20); assert.equal(l.name, PLAIN); await l.go(62, 36); } else await l.go(-80, 21);
    assert.ok(await l.run(9, () => gap() < 2.5), `she is ${gap().toFixed(1)} m from him`); assert.equal(her().place, back ? PLAIN : WHEEL_); if (!back) { await l.go(-94, 20); assert.equal(l.name, PLAIN); }
  }
});

/** She is so many steps behind him, this side of the bridge into the valley. */
async function lag(x = 48) { await put(64, 36, Math.PI / 2); const { granny } = l.here.probe.WHO, { walks } = l.here.probe; walks.halt(granny); granny.place(x, 36.4, Math.PI / 2, 1); walks.beside(granny); last = null; await l.go(76, 36); assert.equal(l.name, WHEEL_); }

test('he has been in the valley and then in the village: nobody of hers is left standing in the valley, and one sees her come over the bridge', async () => {
  await ride(WHEEL_); await l.run(1); assert.ok(l.here.probe.granny.here); await ride(VILLAGE); await l.run(.5); assert.ok(l.rooms[WHEEL_].place.probe.granny.who.away, 'the one of the valley is put away');
  await ride(PLAIN); await l.run(1); assert.equal(her()?.place, PLAIN); await lag(); assert.equal(her()?.place, PLAIN, 'she is seen on her way over there'); assert.ok(await l.run(9, () => gap() < 2.5)); assert.equal(her().place, WHEEL_);
  await l.go(-94, 20); assert.equal(l.name, PLAIN);
});

test('he is so far on that her place is not drawn any more, and looks back for her: she comes all the same', async () => {
  await lag(40); const { hero } = l.here; last = null; l.here.stand(-53, 30, Math.atan2(-91.5 + 53, 20 - 30)); assert.ok(await l.run(3, () => !l.beside.on), 'the plain is not drawn'); assert.ok(await l.run(9, () => gap() < 2.6), `she is ${gap().toFixed(1)} m from him at ${hero.x.toFixed(1)}, ${hero.z.toFixed(1)}`); assert.equal(her().place, WHEEL_);
  await l.go(-87, 20); await l.go(-94, 20); assert.equal(l.name, PLAIN);
});

test('he leaves by the menu while she runs, and comes back the same way: she walks with him, and not on the spot', async () => {
  for (const name of [TOWN, WHEEL_]) {
    await ride(name); const { hero } = l.here, to = name === WHEEL_ ? [-28, 16] : [58, 90]; await l.run(.5); await l.here.push(to[0] - hero.x, to[1] - hero.z, 1); assert.equal(her().a.stance().act, 'run', 'she runs'); await ride(name); last = null; steps = [];
    await l.go(...to); await l.run(1.5); assert.ok(gap() < 2.6, `${name}: ${gap().toFixed(1)} m`); assert.equal(her().a.stance().act, 'idle');
  }
  await ride(PLAIN);
});

test('he turns round on the far side and watches: she comes all the way on her feet', async () => {
  await lag(36); const w = l.here, from = her().at; w.stand(-86, 20.4, -Math.PI / 2); let looks = 0, way = 0, p = from; assert.ok(await l.run(9, () => { const g = her(); if (g) { looks += seen(g.at); way += Math.hypot(g.at.x - p.x, g.at.z - p.z); p = g.at; } return gap() < 2.5; }));
  assert.ok(looks > 15, `he has seen her in ${looks} frames`); await l.go(-94, 20); assert.equal(l.name, PLAIN);
});

test('he rides the wheel: she stays at the steps, says so once for every ride, stands and looks after him, and is with him again when he is down', async () => {
  await ride(WHEEL_); assert.ok(gap() < 2.5, 'out of the menu she is beside him too'); const w = l.here, b = w.game.motor.body; l.here.said.length = 0;
  for (const turn of [0, 1]) {
    await l.go(...at(BOARD, 20.4)); await l.go(...at(BOARD, 3)); await w.push(Math.sin(up), Math.cos(up), .8); assert.ok(await l.run(9, () => b.floor?.bucket), 'he is on'); const stood = her().a; await l.run(1); assert.ok(l.here.probe.granny.waits);
    await l.run(3); const p = { x: stood.x, z: stood.z }; let moved = 0; await l.run(3, () => { moved = Math.max(moved, Math.hypot(stood.x - p.x, stood.z - p.z)); assert.equal(stood.stance().act, 'idle'); }); assert.ok(moved < .05, 'she stands'); assert.ok(stood.y > 1 && stood.y < 1.3, `below, at ${stood.y}`);
    assert.ok(Math.cos(stood.yaw - Math.atan2(b.x - stood.x, b.z - stood.z)) > .2, 'turned to him'); assert.equal(w.said.filter(([, t]) => t === HOLD).length, turn + 1, 'once for each ride');
    assert.ok(await l.run(12, () => b.floor?.channel), 'he is in the channel'); assert.ok(l.here.probe.granny.waits); const { ride: mill } = w.probe;
    assert.ok(await l.run(14, () => !mill.rushing && b.grounded && b.x > 84 && b.y > 18), `down the first slide he stands in the cistern: ${b.x}, ${b.y}`); assert.ok(l.here.probe.granny.waits); await w.push(85.7 - b.x, -2.7 - b.z, 2.4); assert.ok(mill.slide, 'and goes down the second one');
    assert.ok(await l.run(12, () => !mill.slide && b.grounded && b.y < 3), `he is down: ${b.y}`);
    await l.go(...at(BOARD - 2, 22), { secs: 30 }); assert.ok(await l.run(9, () => gap() < 2.6), `he is out of the water at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}, and she ${gap().toFixed(1)} m away`); assert.ok(!l.here.probe.granny.waits);
  }
});

test('she keeps out of the water, and out of the shops and off the roofs of the town, and joins him when he comes', async () => {
  let low = 9; const w = l.here; await way(at(BOARD, 21), [-23, 16], [-27, 19]); assert.equal(l.name, WHEEL_); await w.push(-1, 0, 1.2); await l.run(3, () => { low = Math.min(low, her().a.y); }); assert.ok(w.hero.y < WATER && low >= WATER, 'he stands in the stream, and she beside it');
  await w.push(-1, -.1, 3.6); assert.ok(w.hero.x < -39 && w.hero.y > WATER, `he is out on the other side: ${w.hero.x}`); assert.ok(await l.run(40, () => { low = Math.min(low, her()?.a.y ?? 9); return gap() < 2.6; }), `she comes after him, and is ${gap().toFixed(1)} m away`); assert.ok(low >= WATER, `over the bridge, and not through the water: ${low}`);
  await ride(TOWN); const t = l.here, { granny } = t.probe; await put(-9, 21.5, Math.PI); const shop = HOUSES.find(h => h.id === 'weather'); await l.go(shop.x - 1.1, shop.z + 1, { near: .2 }); await t.push(0, -1, .8); assert.ok(t.hero.z < shop.z - .3, `he is in the shop: ${t.hero.x}, ${t.hero.z}, ${shop.x}, ${shop.z}`); await l.run(3); assert.ok(granny.waits && granny.who.z > shop.z, 'she waits before the door'); assert.ok(Math.abs(granny.who.x - shop.x) > 1.5, 'and beside it'); await t.push(0, 1, 1); await l.run(2.5); assert.ok(gap() < 3 && !granny.waits);
  await put(-3, -17, 0, 14); last = null; t.stand(8.4, -18, 0, 24.3); await l.run(4); assert.ok(granny.waits && granny.who.y < 14.6, `he is on the scaffold, and she at ${granny.who.y}`); t.stand(-2, -12, 0, 14); assert.ok(await l.run(9, () => gap() < 2.6)); assert.ok(!granny.waits);
});

test('she stays where the story has something for her to do, and nobody has her who is not that far', async () => {
  const p = l.rooms[PLAIN].g; for (const k of Object.keys(p.mem)) delete p.mem[k]; Object.assign(p.mem, before('switch'), { atSwitch: true });
  await ride(PLAIN); await l.run(1); p.stand(-68, 20.4, -Math.PI / 2); await l.run(4); await p.read(); await l.run(1); await l.run(30, () => !p.probe.WHO.granny.walking); assert.equal(typeof p.probe.post, 'object', 'she has her place beside the drawing'); const { x, z } = p.probe.WHO.granny;
  await ride(WHEEL_); await l.run(1); assert.equal(l.here.probe.granny.here, false, 'she is not in the valley'); assert.equal(l.drawn(HER).filter(g => g.place === WHEEL_).length, 0);
  last = null; l.here.stand(-80, 20.7, -Math.PI / 2); await l.run(3); const g = p.probe.WHO.granny; assert.ok(!g.away && Math.hypot(g.x - x, g.z - z) < .6 && !['run', 'walk'].includes(g.stance().act), `over there she stands where she stood: ${g.x}, ${g.z}, ${x}, ${z} ${g.stance().act}`);
  await l.go(-94, 20); assert.equal(l.name, PLAIN); await l.go(56, 36); assert.ok(await l.run(20, () => gap() < 3), 'and in the plain she comes to him');
  const { save } = await import('../src/game/save.js'), all = save.course('k25').places; all['k25/coast'].bridge = false; for (const name of [WHEEL_, TOWN]) { await ride(PLAIN); await ride(name); await l.run(1); assert.equal(l.here.probe.granny.here, false, `${name}: the bridge of the village is up`); assert.equal(her()?.place ?? null, null, `${name}: nobody has brought her to the other bank either`); }
});

test('the streets of the town are where they are said to be', () => {
  const { world } = l.rooms[TOWN].place, on = (x, z) => { const y = street(x, z), f = floorAt(world, x, z, .05, y + .35); assert.ok(Math.abs(f - y) < .35, `${x}, ${z}: ${f.toFixed(2)}, and not ${y.toFixed(2)}`); };
  for (let i = 1; i < ROAD.length; i++) for (let k = 0; k <= 1; k += .1) on(ROAD[i - 1][0] + (ROAD[i][0] - ROAD[i - 1][0]) * k, ROAD[i - 1][1] + (ROAD[i][1] - ROAD[i - 1][1]) * k);
  for (let z = 26; z > -30; z -= .5) { on(0, z); for (const x of [12.9, 24.9, 36.9, 48.9, -36.9, -48.9]) on(x, z + bend(x) > -30 && z > -20 ? z + bend(x) : -20 + bend(x)); }
  for (const s of [-1, 1]) for (let z = 28; z > -60; z -= .7) on(s * 66, z);
});

async function village(sheet) {
  const v = l.rooms[VILLAGE].g, p = l.rooms[PLAIN].g;
  Object.assign(p.mem, before('leave'));
  Object.assign(v.mem, { seen: true, hill: 'told', heard: true, met: true, pier: true, letters: true, walked: 6, hands: 4, hailed: true, called: true, lamp: true, wish: true, told: true, bridge: true, at: { text: 'tolls' }, sheet });
  await ride(VILLAGE); last = null; return v;
}

test('out of the village with her still at the tolls. She reaches the boards in the old place and stays between the rails', async () => {
  const v = await village(false), p = l.rooms[PLAIN].g;
  await l.run(1); await way([6, -44], [6, -66]);
  assert.equal(l.name, PLAIN); assert.equal(her()?.place, VILLAGE);
  const old = v.probe.granny, speaker = old.company;
  assert.equal(speaker.current.who, old);
  assert.ok(await l.run(16, () => {
    const g = her();
    if (g && g.at.z < -46 && g.at.z > -54) assert.ok(g.at.x > 4 && g.at.x < 8, `outside the rails at ${g.at.x}, ${g.at.z}`);
    return g?.place === PLAIN && gap() < 2;
  }));
  assert.equal(speaker.current.who, p.probe.WHO.granny);
  assert.ok(old.away);
});

test('he takes the book out while she is still coming to him in the village', async () => {
  const v = await village(true); v.stand(6, -38, Math.PI);
  await l.run(3); await l.push(0, -1, 1);
  const a = v.probe.granny, from = a.z;
  assert.ok(a.stride > 0);
  v.game.mode = 'read'; await l.run(3); v.game.mode = 'play';
  assert.ok(Math.abs(from - a.z) > .3 && gap() < 2);
  assert.equal(a.stride, 0);
});

test('if both reach the far end of the road before the fields load she never runs back to the bridge', async () => {
  const v = await village(true), { whole } = l.beside; v.stand(6, -38, Math.PI);
  l.beside.whole = () => false;
  try { await l.run(3); await l.go(6, -73); await l.run(3); }
  finally { l.beside.whole = whole; }
  assert.ok(her().at.z < -68);
  await l.run(.2); assert.equal(l.name, PLAIN); assert.equal(her()?.place, PLAIN);
  await l.run(5, () => { assert.ok(gap() < 4, 'she is already on this side'); });
});
