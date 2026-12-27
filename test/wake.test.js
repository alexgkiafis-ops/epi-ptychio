/* Awake at his desk. Whoever woke up («Ξύπνα» in the menu) was offered «Κοιμήσου ξανά» first: the key that had closed the professor's line put him to sleep again, he woke up, and went in a
   circle. And whoever has closed the page and goes on in class or on the coast has his bag on his back, as in the yard.
   Leave as the eyes close and while the professor explains the answer. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enter } from './kit/place.js';
import { END, TEXT } from '../src/courses/k25/class/lines.js';

const room = await import('../src/courses/k25/class/index.js');
const walked = { sheet: true, lamp: true, seen: true, at: { text: 'tolls' } }, met = all => ({ places: { 'k25/coast': all ? walked : { seen: true, lamp: true, at: { text: 'light' } } }, saved: { argyris: true, ...all && { arrow: true } } });

for (const [name, all] of [['in the middle of the story', false], ['where the road ends today', true]]) test(`whoever wakes up ${name} gets up with E, and does not fall asleep again by pressing on`, async () => {
  const g = await enter(room, { name: 'k25', mem: { slept: true }, met: met(all), from: 'k25/coast' }), spot = () => g.place.spots.find(s => s.id === 'chair');
  /* he presses E all the time, as somebody does who skips what is said: the line of the professor goes, and what comes first is «Σήκω» */
  let first = null; for (let i = 0; i < 60 && !first; i++) { await g.run(.2); if (g.offered()) first = g.offered(); else g.act(); }
  assert.equal(first, 'chair'); assert.equal(spot().verb(), TEXT.chair.up); assert.match(g.goal.text, /^Σήκω από το θρανίο σου/); assert.ok(g.said.some(([, l]) => l === TEXT.back));
  g.act(); for (let i = 0; i < 5; i++) { await g.run(.2); assert.notEqual(g.offered(), 'chair', `his desk answers at once, press ${i}`); g.act(); }
  assert.ok(!['doze', 'nap', 'seat', 'sat'].includes(g.hero.doing), `he stands: ${g.hero.doing}`);
  if (all) assert.ok(g.goal.at, 'the goal shows who is awake');
  /* a moment later his desk takes him back, where he stands: nobody has to find out that he must go away first */
  assert.ok(await g.until(() => g.offered() === 'chair', 5), 'and his desk takes him back');
  assert.equal(g.offered(), 'chair'); assert.equal(spot().verb(), TEXT.chair.again); g.act(); await g.run(1); assert.ok(['seat', 'sat', 'doze'].includes(g.hero.doing), `sleeping again is still possible: ${g.hero.doing}`);
  g.leave();
});

test('his bag is put on wherever he comes in, and not only in the yard', async () => {
  const main = await readFile(new URL('../src/main.js', import.meta.url), 'utf8'), door = /function enter\(room, at\) \{([\s\S]*?)\n  \}/.exec(main)[1];
  assert.match(door, /\bwear\(game\)/, 'every way into a place goes through enter() of main.js');
});

test('he sleeps only as his eyes close, and only the result outlives a cut', async () => {
  const g = await enter(room, { name: 'k25', from: 'yard' });
  await g.read(); g.place.spots.find(s => s.id === 'chair').do(); await g.run(1); await g.read();
  assert.ok(!g.mem.slept); g.leave(); await g.back({ from: 'yard' });
  assert.equal(g.place.spots.find(s => s.id === 'chair').verb(), TEXT.chair.verb);
  await g.read(); g.place.spots.find(s => s.id === 'chair').do(); await g.run(1); await g.read();
  await g.run(14); assert.ok(g.mem.slept); g.leave();
  await g.back({ from: 'yard', mem: { slept: true, end: true, twelve: true, text: '[]' } });
  assert.ok(g.mem.answered); g.leave(); g.said.length = 0; await g.back({ from: 'yard' }); await g.run(2); await g.read();
  assert.ok(g.mem.answered); assert.deepEqual(g.said, []);
  const prof = g.place.spots.find(s => s.id === 'professor');
  g.stand(prof.x, prof.z + 1, Math.PI); await g.run(.3); await g.act(); await g.read();
  assert.deepEqual(g.said.map(l => l[1]), [END.exam]); g.leave();
});
