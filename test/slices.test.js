/* A place is built while he still plays next door. That is half a second of work: in one piece he would see the game stand still on his way to the bridge. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { slices } from '../src/game/next.js';
import { enter } from './kit/place.js';

test('it gives the frame back only when a slice is over, and never without a frame to wait for', async () => {
  let t = 0, frames = 0; const rest = slices(async () => { frames++; }, () => t);
  await rest(); assert.equal(frames, 0); t = 3; await rest(); assert.equal(frames, 0); t = 9; await rest(); assert.equal(frames, 1); t = 11; await rest(); assert.equal(frames, 1); t = 20; await rest(); assert.equal(frames, 2);
  const alone = slices(undefined, () => t); t = 99; await alone();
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
