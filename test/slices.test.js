/* A place is built while he still plays next door. That is half a second of work: in one piece he would see the game stand still on his way to the bridge. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { createWork, slices } from '../src/game/next.js';
import { enter } from './kit/place.js';

test('it gives the frame back only when a slice is over, and never without a frame to wait for', async () => {
  let t = 0, frames = 0; const rest = slices(async () => { frames++; }, () => t);
  await rest(); assert.equal(frames, 0); t = 3; await rest(); assert.equal(frames, 0); t = 9; await rest(); assert.equal(frames, 1); t = 11; await rest(); assert.equal(frames, 1); t = 20; await rest(); assert.equal(frames, 2);
  const alone = slices(undefined, () => t); t = 99; await alone();
});

test('a nearer crossing gets the next frame and the curtain only releases its own room', async () => {
  let clock = 0;
  const work = createWork(() => clock), order = [];
  const build = async name => {
    const breathe = work.forRoom(name), rest = slices(breathe);
    await breathe();
    for (let i = 0; i < 3; i++) { order.push(name); clock += 2; await rest(); }
  };
  const far = build('far'), near = build('near');
  work.frame('near', 3); await Promise.resolve(); await Promise.resolve();
  assert.deepEqual(order, ['near', 'near']);
  await work.behind('far', far);
  assert.deepEqual(order, ['near', 'near', 'far', 'far', 'far']);
  work.frame('near', 3); await near;
  assert.equal(order.at(-1), 'near');
});

test('the plain gives back the frame between pictures of the landscape and of a costume', async () => {
  const { createLook } = await import('../src/courses/k25/plain/look.js'), { costume } = await import('../src/engine/paint.js'), { person } = await import('../src/people/people.js');
  const create = document.createElement, count = [];
  let reads = 0;
  const rest = () => { count.push(reads); reads = 0; };
  /* Every painted picture comes back to the palette once. Count the reads, not
     milliseconds on a computer that may have another game running beside it. */
  document.createElement = tag => {
    const c = create(tag);
    if (tag === 'canvas') {
      const g = c.getContext('2d'), read = g.getImageData;
      g.getImageData = (...a) => { reads++; return read(...a); };
    }
    return c;
  };
  try {
    await createLook({}, {}, rest); rest();
    assert.ok(count.filter(n => n).length > 20);
    assert.ok(Math.max(...count) <= 2, 'the field also reads its picture back for the wind');
    count.length = 0;
    await costume(rest, () => person({ species: 'fox', top: 'suit' })); rest();
    assert.ok(count.filter(n => n).length > 8);
    assert.equal(Math.max(...count), 1);
  } finally { document.createElement = create; }
});

for (const name of ['k25/plain', 'k25/coast', 'k25/town', 'k25/wheel']) test(`${name} is built in many pieces, and none of them is most of the work`, async () => {
  const module = await import(`../src/courses/${name}/index.js`); let best = null;
  for (let i = 0; i < 3; i++) {   /* the first time everything is new to the machine; and a busy computer now and then holds one piece up */
    const g = await enter(module, { name }), pieces = []; let from = performance.now();
    g.game.breathe = async () => { pieces.push(performance.now() - from); await null; from = performance.now(); };
    await module.createPlace(g.game); pieces.push(performance.now() - from);
    const share = Math.max(...pieces) / pieces.reduce((a, b) => a + b, 0); if (!best || share < best.share) best = { share, n: pieces.length };
  }
  const small = name === 'k25/wheel';   /* a quarter of the work of the others */
  assert.ok(best.n > (small ? 4 : 12), `${best.n} pieces`); assert.ok(best.share < (small ? .5 : .25), `the longest is ${Math.round(best.share * 100)} % of all`);
});
