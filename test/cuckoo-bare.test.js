/* Every drawing one can make with three places, counted independently of what the maker would like to see. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { RIGHT, arrive, caught, judge, witnessed } from '../src/trials/cuckoo/rules.js';

function* drawings() {
  for (let n = 1; n <= 3; n++) for (let back = 0; back < n; back++) for (let mask = 0; mask < 2 ** n; mask++) {
    const states = RIGHT.states.slice(0, n);
    yield { start: states[0], states, finals: states.filter((_, i) => mask & 1 << i), moves: states.map((id, i) => [id, 'a', states[i + 1] ?? states[back]]) };
  }
}

/** Even a missed call runs the real clock up to the smoke. Pull immediately before any one turn, leaving the buns as they were. */
function bake(m, pull = -1) {
  let clacks = 0, step = arrive(m, null, 0);
  const out = [], calls = [];
  if (step.call) return { out: [0], calls: [0] };
  for (let i = 1; i <= 102; i++) {
    if (i === pull) step = arrive(m, null, clacks);
    step = arrive(m, step.at, ++clacks);
    if (step.call) calls.push(i);
    if (step.take) { out.push(clacks); clacks = 0; }
  }
  return { out, calls };
}
test('without winding between trays, and with one pull anywhere', () => {
  const { out, calls } = bake(RIGHT);
  assert.deepEqual(calls.slice(0, 4), [2, 4, 6, 8]);
  assert.deepEqual(out, Array(51).fill(2));
  for (let i = 1; i <= 100; i++) {
    const trays = Array(50).fill(2);
    if (!(i % 2)) trays[i / 2 - 1] = 3;
    assert.deepEqual(bake(RIGHT, i).out.slice(0, 50), trays);
  }
  for (const n of [0, 1, 2]) assert.deepEqual([.51, .5, 0].map(t => caught(n, t)), [n, Math.min(n + 1, 2), Math.min(n + 1, 2)]);
  assert.equal(arrive({ ...RIGHT, moves: [] }, 'p0', 1), null);
});
test('all 34 paths, when to point, and the tray he actually takes out', () => {
  const lengths = [0, 0, 0, 0, 0, 0], trays = [0, 0, 0, 0];
  for (const m of drawings()) {
    const fault = judge(m), { out, calls } = bake(m), first = out.find(n => n !== 2);
    trays[first ?? 2]++;
    const wrong = Array.from({ length: 10 }, (_, n) => n).find(n => calls.includes(n) !== (n > 0 && n % 2 === 0));
    assert.equal(fault?.word.length, wrong);
    lengths[wrong ?? 5]++;
    if (!fault) { assert.deepEqual(m, RIGHT); continue; }
    assert.equal(first, wrong === 0 ? 0 : wrong % 2 ? 1 : 3);
    const last = m.states.at(-1), arrow = wrong >= m.states.length;
    assert.deepEqual(fault.blame, arrow ? { arrow: [last, 'a'] } : { [first === 3 ? 'state' : 'final']: m.states[wrong] });
    assert.equal(witnessed(fault, 1), first === 1);
    assert.equal(witnessed(fault, 2), first === 3);
    let at = m.start;
    for (const n of [1, 2, 1, 2]) {
      const turn = arrive(m, at, n, true);
      assert.equal(turn.take, n === 2);
      assert.equal(turn.call, m.finals.includes(turn.at)); at = turn.at;
    }
  }
  assert.deepEqual(lengths, [17, 8, 6, 1, 1, 1]);
  assert.deepEqual(trays, [17, 9, 1, 7]);
});

/* The actual floor and its moving lantern. A cut waits as long as needed, and a call in the lantern's circle works before the path closes. */
test('a visit, one bad arrow, a repair and a fresh visit', async () => {
  const { enter } = await import('./kit/place.js'), floor = await import('../src/trials/index.js'), { TRIALS } = await import('../src/trials/list.js');
  let keys;
  const g = await enter({ createPlace(game) {
    game.keys = map => { keys = map; };
    return floor.createPlace(game, { trials: TRIALS.filter(t => t.id === 'cuckoo') });
  } }, { course: 'campus', name: 'trials', from: 'yard' });
  assert.ok(await g.until(() => g.probe.all[0].trial, 8)); await g.read();
  const { line: { x, z }, trial } = g.probe.all[0], { probe } = trial, { D } = probe;
  const wait = async (phase, n = 0, t = 0) => {
    assert.ok(await g.until(() => { const s = probe.state; return s.phase === phase && s.clacks >= n && s.elapsed >= t; }, 30), phase + ' after ' + probe.state.phase);
  };
  async function step(id, arrow) {
    const p = D.where(arrow ? { socket: [id, 'a'] } : { state: id });
    g.stand(p.x, p.z); await g.run(.6); assert.match(g.offered(), /^cuckoo-/); await g.act(); await g.run(.2);
  }
  g.stand(x, z + 4); await wait('bake', 1, 9.6); keys.Enter();
  assert.equal(probe.state.clacks, 1); await wait('result', 2); assert.equal(probe.state.colour, 2); await wait('door');
  g.stand(x + 5, z - 3); await g.run(.2); await g.act();
  for (const n of [2, 1, 2]) {
    await wait('bake', n); assert.ok(probe.state.dark); keys.KeyE(); keys.KeyE(); await wait('result', n); assert.equal(probe.state.colour, n);
  }
  assert.deepEqual(trial.won(), [true, true, false]);
  await wait('stand'); g.stand(x - 2.1, z - .4); await wait('cut', 1, 17); await step('p0', true); await step('p1');
  await wait('cut', 2, .6); await step('p1', true); await step('p2'); await wait('ring'); await step('p2');
  await wait('cut', 1, .6); await step('p2', true); await step('p0'); await wait('wrong');
  assert.equal(probe.state.colour, 2); assert.equal(probe.state.light, 'p1'); assert.equal(probe.state.red, null);
  await wait('edit'); assert.deepEqual(probe.state.red.blame.arrow, ['p2', 'a']);
  await step('p2', true); keys.KeyQ(); assert.equal(judge(D.machine).word, 'aaaa');
  await step('p2', true); await step('p1'); keys.KeyT(); await wait('win'); assert.deepEqual(trial.won(), [true, true, true]);
  g.stand(x + 4.2, z - 3.35); await wait('roll', 1); assert.equal(g.offered(), 'cuckoo-chain'); await g.act();
  await wait('bake', 1); assert.equal(D.lit, 'p0');
  await wait('result', 3); assert.equal(probe.state.colour, 3);
  await wait('bake'); await wait('result', 2); assert.equal(probe.state.colour, 2);
  g.stand(x, z + 8); await g.run(.2); assert.equal(keys, null);
  g.stand(x, z + 4); await g.run(.2); assert.deepEqual(trial.won(), [false, false, false]); assert.deepEqual(D.laid, ['p0']);
});
