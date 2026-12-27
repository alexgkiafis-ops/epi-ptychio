/* The lesson of the little gate waits. Whoever said that he can read a drawing, or walked past it, finished everything else and was told «Αυτά ήταν για την ώρα», and the only lesson about words,
   ε and the language of a machine was lost for his save: the drawing lay there dead (docs/feedback.md). Now it begins when he comes back to it, whenever that is. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { walked } from './kit/road.js';
import { LIGHT, TOLLS } from '../src/courses/k25/coast/play.js';
import { HANDS, IDLE } from '../src/courses/k25/coast/lines.js';

const coast = await import('../src/courses/k25/coast/index.js');
const text = o => ({ n: 1, text: JSON.stringify(o) }), at = t => ({ at: { n: 1, text: t } });
const past = { seen: true, hill: 'told', heard: true, hands: 3, hailed: true, turn: 'later' }, called = { ...past, called: true }, lit = { ...called, light: text({ moves: LIGHT.moves }), lamp: true };
const end = { ...lit, wish: true, told: true, toll: text({ moves: TOLLS.moves, start: 'locked', finals: TOLLS.finals }), tried: { alarm: true, pass: true }, bridge: true, sheet: true };

const { places: over } = await walked();   /* he has done all there is, also beyond the bridge: before that the goal is the way over it (test/sofar.test.js) */

/** He reads on with E until this is so. */
const until = async (g, is, secs = 25) => { for (let i = 0; i < secs * 2; i++) { if (is()) return true; await g.read(.5); await g.run(.1); } return is(); };
const heard = (g, l, n = 0) => () => g.said.slice(n).some(([, t]) => t === l);

test('the end of the road: he is told that the little gate is still there, he goes, and grandma comes and teaches', async () => {
  const g = await enter(coast, { mem: structuredClone({ ...end, ...at('tolls') }), met: { places: structuredClone(over) } }), { granny, P, F } = g.probe; await g.run(1); await g.read(10);
  assert.match(g.goal.text, /^Πήγαινε στο πορτάκι του μόλου/); assert.ok(Math.hypot(g.goal.at.x - P.bar.x, g.goal.at.z - P.bar.z) < 3, 'its arrow stands at the bar');
  g.stand(1.5, 5, -Math.PI / 2); await g.go(-1.5, 2, { near: .8 }); const n = g.said.length;
  assert.ok(await until(g, heard(g, HANDS.mind.parts.plan, n)), 'she explains the drawing');
  assert.equal(g.mem.hands, 4); assert.equal(g.goal, null, 'the drawing is there before the next task');
  assert.ok(await until(g, () => /κέρμα|σπρώξε/i.test(g.goal?.text)), g.goal?.text);
  const said = g.said.slice(n).map(([, t]) => t); assert.ok(said.includes(HANDS.late) && !said.includes(HANDS.mind.parts.light), 'and does not promise him a lighthouse that shines already');
  assert.ok(Math.hypot(granny.x - g.hero.x, granny.z - g.hero.z) < 13, 'she is there'); assert.doesNotMatch(g.goal.why, /φάρο/);
  await g.read();   /* E closes her hint before he can put in a coin. */
  /* he does what the goal says, and the lantern goes along its arrow */
  g.stand(P.slot.x + 1, P.slot.z); g.face(P.slot); await g.run(.4); assert.equal(g.offered(), 'slot'); g.act(); assert.ok(await until(g, () => F.turnstile.lit === 'open' && g.mem.rails?.['locked b'], 8), 'the lantern goes along the arrow');
  /* he leaves in the middle, and it goes on where it was */
  g.stand(14, 6, 0); assert.ok(await until(g, () => /^Πήγαινε στο πορτάκι του μόλου/.test(g.goal?.text), 12), g.goal?.text); g.stand(-3, 2.6, Math.PI); assert.ok(await until(g, () => /κέρμα|σπρώξε/i.test(g.goal.text), 12), g.goal.text);
  g.leave();
});

test('whoever has said that he can read a drawing is left alone at the gate, until he does something there', async () => {
  const g = await enter(coast, { mem: structuredClone({ ...called, ...at('light') }) }), { P } = g.probe; await g.run(1); await g.read(8);
  g.stand(-3, 3, 0); await g.run(4); assert.ok(!g.said.some(([, t]) => HANDS.mind.includes(t)), 'nobody stops him');
  g.stand(P.slot.x + 1, P.slot.z); g.face(P.slot); await g.run(.4); assert.equal(g.offered(), 'slot'); g.act(); assert.ok(await until(g, heard(g, HANDS.mind.parts.plan), 12), 'he plays with it: she shows him');
  assert.ok(await until(g, () => g.mem.hands === 4)); g.leave();
});

test('grandma says it too, to whoever asks her at the end', async () => {
  const g = await enter(coast, { mem: structuredClone({ ...end, ...at('tolls') }), met: { places: structuredClone(over) } }), { granny } = g.probe; await g.run(1.5); await g.read(8);
  g.stand(granny.x + 1.2, granny.z, 0); g.face(granny); await g.run(1.4); assert.equal(g.offered(), 'granny'); g.act(); await g.run(.5); await g.read(6); assert.ok(g.said.some(([, t]) => t === IDLE.left)); g.leave();
});
