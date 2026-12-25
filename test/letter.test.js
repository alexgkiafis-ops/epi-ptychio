/* Whoever stands on a letter can take it. At the tolls a player stood on the a of «Μπάρα κάτω», the goal said to take it, and no E came: the patch that answered ended a hand's breadth before him, his own
   body hid the letter on the picture, and while grandma acted out the question the goal named already what nothing answered yet. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { LIGHT, ORDER, goes } from '../src/courses/k25/coast/play.js';

const coast = await import('../src/courses/k25/coast/index.js');
const text = o => ({ n: 1, text: JSON.stringify(o) }), base = { seen: true, hill: 'told', heard: true, met: true, pier: true, hands: 4, rails: { 'locked a': 1, 'locked b': 1, 'open a': 1, 'open b': 1 }, letters: true, walked: 6, called: true };
const lit = { ...base, light: text({ moves: LIGHT.moves }), lamp: true, wish: true, at: { n: 1, text: 'tolls' } };

/** From everywhere on the letter and a step before it, whichever way he looks. face: where the reader stands, as [x, z] from the letter. */
async function answers(g, F, id, [from, letter], [fx, fz]) {
  const tile = F.where({ socket: [from, letter] }), missed = [], wrong = [];
  for (const [dx, dz] of [[0, 0], [.4, 0], [-.4, 0], [0, .4], [0, -.4], [fx * 1.1, fz * 1.1], [fx * .7 + fz * .5, fz * .7 + fx * .5], [fx * .7 - fz * .5, fz * .7 - fx * .5]]) for (let k = 0; k < 8; k++) {
    g.stand(tile.x + dx, tile.z + dz, k * Math.PI / 4); await g.run(.04); const o = g.offered(); if (o === `${id}-${from}-${letter}`) continue; missed.push(`${dx.toFixed(1)} ${dz.toFixed(1)} ${k}`); if (new RegExp(`^${id}-[a-z]+-[ab]$`).test(o)) wrong.push(o);
  }
  assert.deepEqual(missed, [], `${id} ${from} ${letter}: no E at these places, instead ${wrong.join(' ') || 'nothing'}`);
}

test('at the tolls each letter that is asked for answers whoever stands on it, and the goal names it only then', async () => {
  const g = await enter(coast, { mem: structuredClone(lit) }), F = g.probe.F.tolls; g.stand(2, -37, Math.PI);
  g.watch = () => { if (/^Πιάσε το βέλος/.test(g.goal?.text ?? '') && g.probe.acting) early += 1 / 30; }; let early = 0;
  for (const [from, letter] of ORDER) {
    const spot = g.place.spots.find(s => s.id === `tolls-${from}-${letter}`), due = () => !g.probe.acting && !g.probe.talking && spot.when();
    for (let i = 0; i < 80 && !due(); i++) { await g.run(.5); if (g.game.ui.saying) g.act(); } assert.ok(due(), `${from} ${letter} is asked`);
    await answers(g, F, 'tolls', [from, letter], [0, 1]); assert.ok(g.goal.text.startsWith(`Πιάσε το βέλος ${letter}`), g.goal.text);
    F.take(from, letter); await g.run(.2); F.lay(goes(from, letter)); await g.run(.3);
  }
  assert.ok(early < 2.5, `${early.toFixed(1)} s in all the goal said «Πιάσε» while nothing could be taken`);   /* a line stands for two seconds at least (steady) */
  g.leave();
});

test('at the lighthouse the one letter answers whoever stands on it', async () => {
  const g = await enter(coast, { mem: structuredClone({ ...base, at: { n: 1, text: 'light' } }) }), F = g.probe.F.light; g.stand(-58, 0, -Math.PI / 2);
  for (let i = 0; i < 60 && !F.told; i++) { await g.run(.5); if (g.game.ui.saying) g.act(); } assert.ok(F.told); await g.run(1);
  await answers(g, F, 'light', ['low', 'a'], [1, 0]); g.leave();
});
