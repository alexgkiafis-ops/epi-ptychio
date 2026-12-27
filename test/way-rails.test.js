/* On and off all five lines with real feet, camera, keys and thumb. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { PITCH } from '../src/engine/camera.js';
import { enter } from './kit/place.js';
import { plays } from './kit/small.js';
import { YARD } from '../src/courses/k25/plain/wire.js';

const plain = await import('../src/courses/k25/plain/index.js'), L = await import('../src/courses/k25/plain/lines.js'), { before } = await import('../src/courses/k25/plain/play.js');
/** What the camera has been told, and whether it is the picture of this line. */
function lens(g) {
  const { yard, five } = g.probe.S.wire.probe, all = [...yard, five], shown = [], was = g.game.frame; g.game.frame = (v, secs) => { shown.push(v); return was?.(v, secs); };
  const same = (v, r) => { const o = r.view(innerWidth, innerHeight, YARD[all.indexOf(r)]?.tilt, YARD[all.indexOf(r)]?.deep); return !!v?.through && Math.hypot(v.about.x - o.at.x, v.about.z - o.at.z, v.reach - Math.hypot(o.from.x - o.at.x, o.from.y - o.at.y, o.from.z - o.at.z)) < .01; };
  return { all, shown, clear: () => { shown.length = 0; }, over: r => shown.length > 0 && same(shown.at(-1), r) };
}
/** Is he close to the edge of the picture? */
const slips = (g, k) => { const v = new Vector3(g.hero.x, g.hero.y + .8, g.hero.z).project(g.game.view.camera); return Math.abs(v.x) > k || Math.abs(v.y) > k; };
const ALL = ['ba', 'a ∪ b', 'a*', '(ba)*'], WHEN = [['before Lena has asked', {}], ['while he is asked', { lena: 2 }], ['when everything counts', { lena: 2, signs: ALL }], ['for whoever knows the signs', { lena: 2, known: true }], ['when the answer is sent', { lena: 2, signs: ALL, sent: true }]];
test('whoever only crosses the yard, stops there or leans against something keeps his own picture, before, during and after what is asked of him', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { shown, clear } = lens(g);
  for (const [when, o] of WHEN) {
    await g.back({ mem: { ...before('wire'), board: { text: 'a*b*', n: 4 }, ...o } }); g.stand(53, -20, 0); await g.read();
    for (const [x, z, dx, dz] of [[53, -12, -1, 0], [16, -20, 1, 0], [27.8, 0, 0, -1], [33.6, -30, 0, 1], [47, -29, -1, 1], [21, -7, 1, -1]]) { g.stand(x, z, Math.atan2(dx, dz)); await g.run(1.2); clear(); await g.push(dx, dz, 6); assert.deepEqual(shown.filter(Boolean), [], `${when}: from ${x}, ${z}`); }
    for (const [x, z] of [[30, -20], [33.9, -8], [22, -9], [46.6, -9]]) { g.stand(x, z, 0); await g.run(1.2); clear(); await g.run(1); await g.push(1, 1, .4); await g.run(.6); assert.deepEqual(shown.filter(Boolean), [], `${when}: he stands at ${x}, ${z}, between the lines`); }
  }
});
test('on a line one sees it from above, off it from behind him: one rule before, during and after what is asked, for all five', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { all, shown, clear, over } = lens(g);
  for (const [when, o] of [...WHEN, ['in the turn of another station', { ...before('exit'), red: true }]]) for (const [i, r] of all.entries()) {
    const at = `${when}, line ${i}`; await g.back({ mem: { ...before('wire'), board: { text: 'a*b*', n: 4 }, ...o } }); g.stand(53, -20, 0); await g.read();
    /* one key held, from before the > to the end. At a fork he has to choose, and where he is asked for a round he goes straight on */
    const p = r.where({ start: true }); g.stand(p.x - 2.4, p.z, Math.PI / 2); await g.run(.5); clear(); let taken = 0;
    for (let t = 0; t < 9 && !r.reading?.over; t += 1 / 30) { await g.push(1, r.waiting && r.net.discs.length === 0 ? -1.2 : 0, 1 / 30); if (r.on && !taken) { taken = g.hero.x; assert.ok(taken < p.x + .3, at); } if (taken) assert.ok(over(r), `${at}: the moment the rails take him, at ${g.hero.x.toFixed(1)}`); else assert.deepEqual(shown.filter(Boolean), [], `${at}: not before`); }
    assert.ok(r.reading.over && taken, at); await g.read(); await g.run(2.5); assert.ok(over(r), `${at}: at the end it stays`);
    /* off it: one step from its bed, whichever way, and no clock */
    clear(); let came = 0; g.watch = () => { if (!came && shown.length) { came = r.beside(g.hero.x, g.hero.z); assert.ok(came > .8 && came < 1.05, `${at}: it comes down ${came.toFixed(2)} m from it`); } };
    await g.go(...i === 1 ? [46, 2] : [r.where({ end: true }).x + 3, r.box.z0 - 4.6], { near: .6 }); await g.run(1.5); g.watch = null; assert.ok(came && shown.at(-1) === null, `${at}: behind him again`); assert.equal(shown.filter(v => v?.through).length, 0, at);
  }
});
test('wherever he stands on a line he sees it from above, and there is a way on or back. Where no letter is missing the goal and his next push along it are those of the line (a player who had never seen it, 27/12/2026)', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { all, shown, clear, over } = lens(g);
  for (const [i, dx, fits] of [[0, 1.2, true], [0, 4.4, false], [1, 1, true], [2, 6, true], [3, 1.2, true], [3, 7.5, true], [4, 6, true]]) {
    await g.back({ mem: { ...before('wire'), lena: 2, signs: i === 2 ? [] : ['a*'], board: { text: 'a*b*', n: 4 } } }); await g.run(1); await g.read(); const r = all[i], p = r.where({ start: true }), at = `line ${i}, ${dx} m from the >`; g.stand(30, -19, 0); await g.run(1.5); clear();
    g.stand(p.x + dx, p.z + .5, Math.PI); await g.run(.2); if (dx > 1.1) assert.deepEqual(shown.filter(Boolean), [], at); await g.run(.3); assert.ok(over(r), at); assert.equal(r.reading.ready, fits, at); await g.run(2.4); if (i < 4) assert.equal(g.goal.text, L.GOALS.wire[fits ? 'walk' : 'begin'].text, at);
    if (fits) { await g.push(1, 0, .1); assert.ok(r.on, at); } else { assert.equal(g.offered(), `line-${i}-home`); await g.act(); assert.ok(await g.until(() => r.waiting && r.reading.ready, 5), at); }
  }
  /* «on the left» is said only where it is on the left: from beside the line he is told what he is told in the yard */
  await g.back({ mem: { ...before('wire'), lena: 2, signs: ['a*', 'ba'] } }); const p = all[1].where({ start: true }); g.stand(p.x + 1, p.z + 1.2, 0); await g.run(4); assert.equal(g.goal.text, L.GOALS.wire.try(2).text);
  /* what counts already is not asked for again, also when he goes back on it */
  await plays(g, all[0], '>', 'on'); await g.run(3); await g.read(); await plays(g, all[0], 'back'); await g.run(3); assert.equal(g.goal.text, L.GOALS.wire.try(2).text);
});
test('on a wide screen the board with what he has written is in the picture of its line, E is there a step before the disc, and a wagon that is taken off can be seen going', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, board: { text: 'a*b*', n: 4 } } }), five = g.probe.S.wire.probe.five, { at, w, h } = g.probe.room.boards.five; await g.read(); await plays(g, five, '>'); await g.run(1.5);
  for (const x of [-w / 2, w / 2]) for (const y of [-h / 2, h / 2]) { const v = new Vector3(at.x + x, at.y + y, at.z).project(g.game.view.camera); assert.ok(Math.abs(v.x) < 1 && Math.abs(v.y) < 1, `${v.x.toFixed(2)}, ${v.y.toFixed(2)}`); }
  const d = five.where({ disc: '0' }); while (g.hero.x < d.x - 1.5) await g.push(1, 0, 1 / 30); await g.run(.3); assert.ok(d.x - g.hero.x > .9); assert.equal(g.offered(), 'five-round-0'); await g.act(); assert.ok(await g.until(() => five.waiting && five.reading.word === 'a', 6), 'and he goes there and round');
  await g.push(-1, 0, .3); assert.equal(five.wagons, ''); let secs = 0; await g.run(2, () => { if (five.leaves) secs += 1 / 30; return !five.leaves; }); assert.ok(secs > .5 && secs < 1.4, `for ${secs.toFixed(2)} s`);
});
test('off every line, every way, also while somebody speaks to him: the picture comes down one step from the rails, and there is room for the lens, also between the lines and the train', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { all, shown, clear, over } = lens(g);
  for (const [i, r] of all.entries()) for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [.7, .7]]) for (const talks of i === 1 ? [false] : [false, true]) {
    const at = `line ${i}, ${dx}, ${dz}${talks ? ', she speaks' : ''}`; await g.back({ mem: { ...before('wire'), lena: 2, signs: talks ? ['ba'] : ALL, board: { text: 'a*b*', n: 4 } } }); g.stand(53, -20, 0); await g.run(1); await g.read();
    if (talks) { await plays(g, r, '>', 'on'); await g.run(1.2); } else { const e = r.where({ end: true }); g.stand(e.x, e.z, 0); await g.run(1.2); } assert.ok(over(r), at); clear();
    let came = 0, up = 0, close = 9; g.watch = () => { const d = r.beside(g.hero.x, g.hero.z), c = g.game.view.camera.position; if (!came && shown.length) came = d; if (!came) up = d; else if (since === Infinity) since = g.time; else if (shown.at(-1) === null && g.time - since > 1.8) { if (g.cam.over) assert.ok(g.cam.tilt <= PITCH.max, at); close = Math.min(close, Math.hypot(c.x - g.hero.x, c.y - g.hero.y - 1.4, c.z - g.hero.z)); if (g.hero.z > -3.4 && g.hero.z < 2.6 && g.hero.x < 52) assert.ok(c.z < 2.2, `${at}: the lens is in the train, at ${c.z.toFixed(2)}`); } }; let since = Infinity;
    await g.push(dx, dz, 1.6); await g.run(2); g.watch = null; assert.ok(up <= .8 && (!came || came < 1.1), `${at}: up to ${up.toFixed(2)} m, down at ${came.toFixed(2)}`); assert.ok(came || dx === 1, at);   /* whoever leans on the buffer stands at the end */ if (i < 2 && dz === 1) assert.ok(close > 2.6, `${at}: ${close.toFixed(1)} m from him`);
  }
});
test('the arrow keys turn the picture over a line, and it comes back upright by itself. Off the line he looks the way he did on it', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { all, over } = lens(g), off = () => Math.abs(Math.atan2(Math.sin(g.cam.yaw - Math.PI), Math.cos(g.cam.yaw - Math.PI))); await g.read(); await plays(g, all[0], '>'); await g.run(1.2); assert.ok(over(all[0]) && off() < .01);
  g.cam.yaw += .6; await g.run(1); assert.ok(off() > .5, 'he turns it'); await g.run(1.2); assert.ok(off() < .01 && over(all[0]), 'and it is upright again');
  for (const r of all.filter(r => r !== all[1])) { /* south of a ∪ b is the platform */ g.stand(30, -20, 0); await g.run(1.5); await plays(g, r, '>'); await g.run(2); let out = 0; g.watch = () => { if (slips(g, 1)) out++; }; await g.push(0, 1, 1.4); g.watch = null; assert.ok(!over(r), 'he is off it'); assert.ok(off() < .2, `it looks the same way: ${off().toFixed(2)}`); assert.ok(out < 9, `and he was out of it for ${(out / 30).toFixed(2)} s`); }
});
test('whoever pushes on at the end gets past the buffer', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, signs: ['a*'] } }), { yard } = g.probe.S.wire.probe;
  for (const i of [0, 2, 3]) { const r = yard[i], e = r.where({ end: true }); await g.back({ mem: { ...before('wire'), lena: 2, signs: ['a*'] } }); await g.read(); await plays(g, r, '>'); await g.run(6); await plays(g, r, 'on'); await g.run(2); await g.read(); await g.push(1, 0, .9); assert.ok(g.hero.x > e.x + 1.6, `line ${i}: he has come ${(g.hero.x - e.x).toFixed(1)} m`); }
});
test('whoever has run past the buffer comes back onto the line, however far he slid, and stops at the first disc (the user, 26/12/2026: «what happens if I just enter from the end instead of the start?»)', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, signs: ['a*'], board: { text: 'a*b*', n: 1 } } }), { yard, five } = g.probe.S.wire.probe;
  for (const [i, r] of [...yard, five].entries()) for (const past of [.2, .45, .6, .9]) {
    const at = `line ${i}, ${past} s past it`; await g.back({ mem: { ...before('wire'), lena: 2, signs: ['a*'], board: { text: 'a*b*', n: 1 } } }); g.stand(30, -20, 0); await g.run(1.2); await g.read(); await plays(g, r, '>'); await g.run(1.5); await plays(g, r, ...i === 1 ? ['on', 'd'] : ['on']); await g.run(.5);
    await g.push(1, 0, past); await g.run(.3); let on = 0; g.watch = () => { on += r.on; }; await g.push(-1, 0, 2.8); g.watch = null; await g.run(.2); assert.ok(on > 20 && r.on && r.reading.ready && !r.reading.over, `${at}: at ${g.hero.x.toFixed(1)}`);
    const d = r.net.discs.at(-1), p = r.where(d ? { disc: d.path } : { start: true }); assert.ok(Math.hypot(g.hero.x - p.x, g.hero.z - p.z) < .1, `${at}: he stands at ${g.hero.x.toFixed(1)}`); if (d) assert.match(g.offered(), /-round-/);
  }
});
test('E at a disc and the end take him up too, and a disc under his feet when he stops there, and from one line to the one beside it the picture does not swing', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, known: true, board: { text: 'a*b*', n: 4 } } }), { all, shown, clear, over } = lens(g); await g.read();
  for (const i of [2, 3, 4]) { const r = all[i], d = r.where({ disc: r.net.discs[0].path }), e = r.where({ end: true }); g.stand(30, -18, 0); await g.run(1.5); g.stand(d.x, d.z, 0); clear(); await g.run(1); assert.ok(over(r), `line ${i}: he stands there`); await g.act(); await g.run(.1); assert.ok(over(r), `line ${i}: E`); g.stand(30, -18, 0); await g.run(1.5); assert.equal(shown.at(-1), null); g.stand(e.x, e.z, 0); await g.run(.1); assert.ok(over(r), `line ${i}: the end`); }
  for (const [a, b] of [[0, 1], [2, 3]]) { const p = all[b].where({ start: true }); await plays(g, all[a], '>', 'on'); clear(); assert.ok(await g.go(p.x - .3, p.z, { near: .3 })); await g.push(1, 0, .2); assert.ok(all[b].on && over(all[b])); assert.ok(!shown.includes(null), `from line ${a} to ${b}`); await g.read(); }
  /* whoever sits down at the telegraph has the picture of the desk, and his own when he gets up */
  const T = g.probe.P.telegraph; await plays(g, all[4], '>'); g.stand(T.x, T.z, Math.PI); await g.run(.1); g.place.spots.find(s => s.id === 'telegraph').do(); await g.run(.5); assert.ok(g.probe.S.wire.probe.writing && shown.at(-1) && !over(all[4])); g.game.keys = () => {}; g.probe.S.wire.stop(); await g.run(.2); assert.equal(shown.at(-1), null);
});

test('the five lines steer his real feet. E at speed, an arrow held through the fork, a tap on the second round and the next free step', async () => {
  const mem = () => ({ ...before('wire'), lena: 2, board: { text: 'a*b*', n: 4 } });
  const g = await enter(plain, { name: 'k25/plain', mem: mem() }), { yard, five } = g.probe.S.wire.probe, { world } = g.place;
  const start = async r => {
    await g.back({ mem: mem() });
    const p = r.where({ start: true }); g.stand(p.x, p.z, Math.PI); await g.run(1.5);
    assert.ok(r.on && r.reading.ready);
  };
  const branch = yard[1]; await start(branch); await g.push(1, 0, 1);
  assert.ok(branch.waiting); assert.equal(branch.reading.word, '');
  const fork = g.hero.x; await g.push(0, 1, 1 / 30);
  const state = branch.group.children.find(o => o.material?.uniforms?.state).material.uniforms.state.value;
  assert.equal(g.hero.x, fork);
  for (const e of branch.net.out(branch.net.edges[0].to)) assert.equal(state[e.i].z > .3, e.path === '1', 'only b is lit, before he moves');
  await g.push(0, 1, 1.8); assert.ok(branch.reading.over); assert.equal(branch.reading.word, 'b');
  for (const i of [2, 3]) {
    const r = yard[i]; await start(r);
    await g.push(1, 0, (r.where({ disc: '' }).x - g.hero.x) / 4.6);
    assert.equal(g.offered(), 'line-' + i + '-round-0'); assert.equal(g.place.spots.find(s => s.id === g.offered()).verb, 'Κάνε έναν γύρο');
    await g.act(); let steps = 0;
    await g.run(3.4, () => { assert.ok(g.hero.grounded && !g.game.motor.flight); if (g.game.motor.act === 'run') steps++; });
    assert.ok(steps > 40 && r.waiting); assert.equal(r.reading.word, i === 2 ? 'a' : 'ba');
    assert.ok(Math.abs(g.hero.x - r.where({ disc: '' }).x) < .04);
    await g.push(1, 0, 1.6); assert.ok(r.reading.over && !r.on);
  }
  await start(five);
  const ground = g.place.spots.find(s => s.ground?.inside(g.hero.x, g.hero.z, 7)).ground;
  const p = five.where({ path: '1.0' }), tap = ground.pointed(p.x, p.z);
  await g.run(.3); assert.ok(five.waiting, 'the pointer alone does nothing');
  tap.along(g.game.motor); await g.run(5);
  assert.equal(five.reading.word, 'b'); assert.equal(g.offered(), 'five-round-1');
  await g.push(0, -1, .1, true); assert.ok(!five.on && !g.hero.grounded);
  const ba = yard[0]; await start(ba); await g.push(1, 0, .6); await g.push(0, 1, .2); assert.ok(ba.on);
  await g.push(0, 1, .25); assert.ok(!ba.on);
});

test('all eight discs of the longest fifth line have their own E, and relaying the line lets go of his feet', async () => {
  const text = 'a*b*'.repeat(4), g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, board: { text, n: text.length } } });
  const { five } = g.probe.S.wire.probe, p = five.where({ start: true });
  g.stand(p.x, p.z, Math.PI); await g.run(1.5);
  assert.ok(five.fits && five.net.discs.length === 8);
  const q = five.where({ path: '7.0' });
  five.spots.at(-1).ground.pointed(q.x, q.z).along(g.game.motor);
  await g.run(7); assert.equal(five.reading.word, 'b'); assert.equal(g.offered(), 'five-round-7');
  await g.act(); await g.run(.3); assert.ok(five.led);
  five.set(null, { now: true }); assert.ok(!five.on && !five.led && !five.reading.ready);
});

test('WASD and a thumb on either screen take the same fork. The arrows belong to the camera, on the rails too: they never walk (the user, 27/12/2026)', async t => {
  const { createInput } = await import('../src/engine/input.js');
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), r = g.probe.S.wire.probe.yard[1];
  /* Listen where the browser would. The same down and up must still match when he leaves the line in between. */
  const events = {}, listen = (name, f) => (events[name] ??= []).push(f), send = (name, o) => { for (const f of events[name]) f({ target: stage, preventDefault() {}, ...o }); };
  const { innerWidth, innerHeight } = globalThis; t.after(() => Object.assign(globalThis, { innerWidth, innerHeight }));
  t.mock.method(globalThis, 'addEventListener', listen);
  const stage = { addEventListener: listen }, input = g.game.input = createInput(stage, { hands() {}, stick() {} }, () => 'play');
  const key = (code, down) => send(down ? 'keydown' : 'keyup', { code, timeStamp: g.time * 1000 });
  const push = secs => g.push(input.right, -input.ahead, secs), p = r.where({ start: true });
  for (const pair of [['KeyD', 'KeyW'], [844, 390], [390, 844]]) {
    await g.back({ mem: { ...before('wire'), lena: 2 } });
    g.stand(p.x, p.z, Math.PI); await g.run(1.6);
    const phone = typeof pair[0] === 'number', touch = (name, x, y) => send(name, { pointerType: 'touch', pointerId: 1, clientX: x, clientY: pair[1] - y, timeStamp: g.time * 1000 });
    if (phone) {
      [globalThis.innerWidth, globalThis.innerHeight] = pair;
      touch('pointerdown', 70, 80); touch('pointermove', 104, 80);
    } else key(pair[0], true);
    assert.equal(input.right, 1); await push(.8); assert.ok(r.waiting);
    if (!phone) for (const code of ['ArrowLeft', 'ArrowUp']) { const { right, ahead } = input; key(code, true); assert.ok(input.right === right && input.ahead === ahead && (input.lookX || input.lookY), `${code} on the rails`); key(code, false); }
    if (phone) touch('pointermove', 70, 114);
    else { key(pair[0], false); key(pair[1], true); }
    assert.equal(input.ahead, 1); await push(2.1);
    assert.equal(r.reading.word, 'a'); assert.ok(r.reading.over && !r.on);
    if (phone) touch('pointerup', 70, 114); else key(pair[1], false);
    assert.ok(!input.right && !input.ahead);
    key('ArrowRight', true); assert.ok(input.lookX === 1 && !input.right); key('ArrowRight', false);
  }
});

test('grandma never comes over the rails he runs on, nor does Lena. They stand at the end of the line, away from its train', async () => {
  const { closest } = await import('../src/courses/k25/land/track.js');
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } });
  for (const [i, from] of [[2, [26, 1.5]], [2, [25, -26]], [3, [26, 1.5]], [1, [26, 1.5]], [1, [40, -20]], [1, [44, -9]], [0, [25, -26]], [4, [46, -9]], [4, [21.6, -28.6]]]) {
    await g.back({ mem: { ...before('wire'), lena: 2, signs: i === 4 ? ['ba', 'a ∪ b', 'a*', '(ba)*'] : i === 2 ? [] : ['a*'], board: { text: 'a*b*', n: 4 } } });
    const { yard, five } = g.probe.S.wire.probe, r = [...yard, five][i], { granny, lena } = g.probe.WHO, all = i === 4 ? [granny, lena] : [granny], s = r.where({ start: true }), e = r.where({ end: true }); g.stand(...from, 0); await g.run(1.2);
    assert.ok(await g.go(s.x - .5, s.z, { near: .35 })); let on = 0, near = 9, talk = 0;
    g.watch = () => { if (r.on && g.probe.WHO[g.offered()]) talk++; for (const w of all) { const p = r.net.page(w.x, w.z); if (Math.min(...r.net.edges.map(e => closest(e.pts, p.x, p.y).d)) < .6) on++; near = Math.min(near, Math.hypot(w.x - g.hero.x, w.z - g.hero.z)); } };
    await g.run(.4); await g.push(1, 0, .6); if (i === 1) { await g.push(1, 0, .4); await g.push(0, -1, 2); } else await g.push(1, 0, 2.4);
    const over = r.reading.over; const there = w => w.x > e.x + .4 && w.x < e.x + 2.1 && w.z > e.z + 1.5 && w.z < e.z + 4; const come = from[1] < -28 ? [lena] : all; await g.until(() => come.every(there), 14); for (const w of come) assert.ok(there(w), `line ${i}, from ${from}: ${w.name} at ${w.x.toFixed(1)}, ${w.z.toFixed(1)}, the end is at ${e.x.toFixed(1)}, ${e.z.toFixed(1)}`);
    g.watch = null; assert.ok(over, `${i}: he is through`); assert.equal(on, 0, `line ${i}: she stood on it`); assert.equal(talk, 0, `line ${i}: on the rails E is for the round, and for nobody he runs past`); assert.ok(near > 1.1, `line ${i}: ${near.toFixed(2)} m from him`);
  }
});
