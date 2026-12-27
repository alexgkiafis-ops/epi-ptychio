/* Whoever sits down anywhere has his shins before the seat and not in it. Every place where E says «Κάθισε» is tried as the player does it: he sits, and what is solid is asked whether it is where his legs hang.
   On the plank over the square he sat half a metre from the edge, with his legs through the wood (the user, 27/12/2026). A horse of the carousel has a leg on either side: test/carousel.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { PIGEON_SCALE } from '../src/config.js';
const KNEE = .4 * PIGEON_SCALE, SHIN = .4, APART = .08;   /* HANG in src/player/moves.js: so far before the middle of him, so far down, and so far to either side. air: the edge of the water is no thing */

const inside = (s, x, y, z) => y > s.y0 + .005 && y < s.y1 - .005 && (s.edges ? s.edges.every(e => (x - e.x) * e.nx + (z - e.z) * e.nz < -.005) : Math.hypot(x - s.x, z - s.z) < s.r - .005);
async function seats(name, file, mem = {}, more = {}) {
  const g = await enter(await import(file), { name, mem, ...more }), { place, game } = g, said = t => typeof t === 'function' ? t() : t, all = place.spots.filter(s => said(s.verb) === 'Κάθισε' && s.id !== 'horse'), bad = [];
  for (const s of all) {
    g.stand(s.x, s.z, 0); game.motor.body.y = s.y ?? game.motor.body.y; s.do(); await g.run(1.2);
    const { body: b, yaw } = game.motor, sin = Math.sin(yaw), cos = Math.cos(yaw), hit = new Set();
    for (const side of [-APART, APART]) for (let d = .04; d <= SHIN; d += .03) { const x = b.x + sin * KNEE + cos * side, z = b.z + cos * KNEE - sin * side, y = b.y - d; for (const q of place.world.solids) if (q.tag !== 'actor' && !q.air && inside(q, x, y, z)) hit.add(`${(q.y0).toFixed(2)}–${(q.y1).toFixed(2)}`); }
    if (hit.size) bad.push(`${name}: whoever sits on ${s.id} (${b.x.toFixed(2)}, ${b.y.toFixed(2)}, ${b.z.toFixed(2)}) has his shins in what stands from ${[...hit].join(' and ')} m`);
    game.board(null); game.hero.freeze(false); game.hero.act(null); await g.run(.2);
  }
  g.leave(); return { n: all.length, bad };
}
test('in the town, on the plain and at the big wheel nobody has his legs in what he sits on', async () => {
  const all = [await seats('k25/town', '../src/courses/k25/town/index.js'), await seats('k25/plain', '../src/courses/k25/plain/index.js'), await seats('k25/wheel', '../src/courses/k25/wheel/index.js')];
  assert.deepEqual(all.flatMap(a => a.bad), []);
  assert.deepEqual(all.map(a => a.n), [17, 10, 1]);
});
