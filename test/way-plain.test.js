/* The Κάμπος as one plays it, in the real place and without a browser (test/kit/place.js): what is said, and what the goal says, one after the other. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';

const plain = await import('../src/courses/k25/plain/index.js'), L = await import('../src/courses/k25/plain/lines.js'), { WHOLE, before } = await import('../src/courses/k25/plain/play.js');
const words = lines => (Array.isArray(lines) ? lines : [lines]).map(l => Array.isArray(l) ? l.at(-1) : l.text ?? l), has = (g, line) => g.said.some(([, text]) => text === line);
const g = await enter(plain, { name: 'k25/plain', mem: {}, from: 'coast' });
/** Everything the goal has said from now on, in its order. */
const goals = () => { const all = []; g.watch = () => { const t = g.goal?.text; if (t && all.at(-1) !== t) all.push(t); }; return all; };
/** He walks to somebody of this place, or to the train, looks there and presses E. */
const use = async id => {
  const at = () => g.probe.WHO[id] ?? g.place.spots.find(s => s.id === id), there = () => { g.face(at()); return g.offered() === id; };
  await g.go(at().x, at().z, { near: 1.1 }); await g.read(); assert.ok(await g.until(there, 20), `E is for ${id} there, not for ${g.offered()}: he ${g.hero.x.toFixed(1)}, ${g.hero.z.toFixed(1)}, ${id} ${at().x.toFixed(1)}, ${at().z.toFixed(1)}`); await g.act(); await g.run(.3);
};

test('from the bridge to Lena there is one goal, and nobody sends him anywhere else', async () => {
  const all = goals(); await g.run(1); await g.go(40, 54, { near: 1 }); await g.run(1); await g.read();
  for (const line of words(L.ROAD.bridge)) assert.ok(has(g, line), line);
  await g.go(40, 9, { near: 1 }); await g.run(.5); await g.read(); assert.equal(all.length, 1, all.join(' | '));
  await use('lena'); await g.read(); await g.run(1); assert.equal(g.mem.lena, 1); assert.equal(all.length, 2, all.join(' | '));
});

test('the train has come in: Lena calls him to the telegraph wherever he stands, and then the goal sends him there', async () => {
  for (const [x, z] of [[8.4, -10], [14, -5], [20.4, -2]]) {
    const all = goals(); await g.back({ mem: { ...before('entry'), entry: { n: 7, text: WHOLE.entry } } }); g.stand(x, z, 0);
    assert.ok(await g.until(() => !!g.mem.entered, 40), 'it comes in'); let early = null; const was = g.watch; g.watch = () => { was(); if (!has(g, words(L.WIRE.call)[0]) && /τηλέγραφο/.test(g.goal?.text)) early = g.goal.text; };
    await g.run(1); await g.read(60); await g.run(2); await g.read(20);
    for (const line of words(L.WIRE.call)) assert.ok(has(g, line), `from ${x}, ${z}: «${line}» of ${g.said.map(s => s.join(': ')).join(' | ')}`);
    assert.equal(early, null, `from ${x}, ${z} the goal was there before her`); assert.match(all.at(-1), /τηλέγραφο/);
  }
  await g.leave(); await g.back(); g.said.length = 0; await g.run(3); await g.read(); assert.ok(!has(g, words(L.WIRE.call)[0]), 'she is there already when he comes back'); assert.match(g.goal.text, /τηλέγραφο/);
});

test('the paper of Lena is for whoever wants it: put away it holds up nothing, and it is there again', async () => {
  await g.back({ mem: { ...before('wire'), sent: true } }); await g.run(2); await g.read();
  for (const written of [false, true]) {
    await use('lena'); await g.read(); assert.ok(await g.until(() => !!g.sheet, 20), 'the sheet lies there'); g.sheet[written ? 'done' : 'leave'](); await g.run(1); await g.read(); await g.run(1);
    assert.equal(g.sheet, null); assert.equal(!!g.mem.sheets?.lena, written);
  }
});

test('he gets on the train without a paper, and it brings him to the switch', async () => {
  await g.back({ mem: { ...before('switch'), sheets: {}, unloaded: true } }); await g.run(2); await g.read(); await use('train');
  assert.ok(await g.until(() => !!g.probe.bench.on, 10), `he sits: ${g.said.at(-1)}`); await g.read(); for (let i = 0; i < 200 && !g.mem.atSwitch; i++) { await g.act(); await g.run(.5); }
  assert.ok(g.mem.atSwitch, 'it has got there'); await g.read(); await g.push(0, 1, 1); assert.equal(g.probe.bench.on, null, 'he has got off');
  const { train } = g.probe.room, door = train.door(); assert.equal(train.at, 'switch'); assert.ok(Math.hypot(g.hero.x - door.x, g.hero.z - door.z) < 4, `he stands at its door: he ${g.hero.x.toFixed(1)}, ${g.hero.z.toFixed(1)}, the door ${door.x.toFixed(1)}, ${door.z.toFixed(1)}`);
});
