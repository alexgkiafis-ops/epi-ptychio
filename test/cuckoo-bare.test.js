/* Count the clacks independently of the clock. Then walk on the actual tiles and use the same keys as the player. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { right, arrive, beat, judge, witnessed, chain } from '../src/trials/cuckoo/rules.js';
import { AGAIN, SAY, GO, NAMES, KEYS, PARTS, CORNERS, arrowName, discName } from '../src/trials/cuckoo/words.js';

const repeats = new Map(AGAIN), second = line => repeats.get(line)[0], later = line => repeats.get(line)[1];

test('the script contains every line, including every filling of the three variable lines', () => {
  const script = readFileSync('docs/script-cuckoo.md', 'utf8');
  const said = Object.values(SAY).flat().filter(x => typeof x === 'string');
  said.push(SAY.soon(1), SAY.soon(2), SAY.coal(2), SAY.coal(3));
  for (const k of [1, 2, 3]) for (const [i, name] of NAMES.entries()) {
    const line = SAY.went(k, name.split(' ').at(-1));
    /* On the first clack he may also have come all the way round. Going back to the second disc there is correct. */
    if (i < k || k === 1 && i > 1) said.push(line);
  }
  for (const text of [...said, ...Object.values(GO), ...NAMES, ...Object.values(KEYS), ...PARTS, ...CORNERS]) assert.ok(script.includes(text), text);
  for (const name of [...NAMES.map(t => t.split(' ').at(-1)), ...CORNERS]) {
    assert.ok(script.includes(discName(name)));
    for (const kind of [KEYS.red, KEYS.cut, KEYS.arrow]) assert.ok(script.includes(arrowName(kind, name)));
  }
  assert.equal(repeats.size, 20 + 2 + 2 + 8);
  for (const [first, [next, last]] of repeats) {
    assert.ok(said.includes(first), first);
    assert.ok(script.includes(`- ${first}\n  - Δεύτερη φορά · ${next || '—'}\n  - Από την τρίτη φορά · ${last || '—'}`), first);
  }
  const firsts = script.split('\n').filter(line => line.startsWith('- ')).join('\n');
  for (const pair of [SAY.start, SAY.enter, SAY.why, SAY.wound, SAY.stuck, SAY.circles, SAY.bread, SAY.recipe])
    assert.ok(firsts.includes(pair.join('\n- ')), pair.join(' '));
});

/* Include loops, detached islands, all permutations of the places and all combinations of rings. */
function* drawings(n) {
  for (let k = 1; k <= n + 1; k++) for (let code = 0; code < k ** k; code++) for (let mask = 0; mask < 2 ** k; mask++) {
    const states = right(n).states.slice(0, k);
    yield { start: states[0], states, finals: states.filter((_, i) => mask & 1 << i),
      moves: states.map((id, i) => [id, 'a', states[Math.floor(code / k ** i) % k]]) };
  }
}

/* Do only the move he asks for. When a new disc comes up its arrow still needs laying. */
function repair(m, n) {
  for (let i = 0; i < 16; i++) {
    const f = judge(m, n), { ids, last, to, blank } = chain(m);
    if (!f && to) return;
    if (f && !f.blame.arrow) {
      if (f.type === 'extra') m.finals.splice(m.finals.indexOf(f.target), 1);
      else m.finals.push(f.target);
    } else {
      const dest = ids.length > n ? ids[1] : blank[0] ?? null;
      if (f) { assert.equal(f.target, dest); m.moves = m.moves.filter(([from]) => from !== last); }
      if (!dest) m.states.push('p' + m.states.length);
      m.moves.push([last, 'a', dest ?? m.states.at(-1)]);
    }
  }
  assert.fail(JSON.stringify(m));
}

for (const n of [2, 3]) test('every drawing for ' + n + ' clacks wins exactly when it should, and can be repaired', () => {
  let total = 0, wins = 0;
  for (const m of drawings(n)) {
    const arrows = Object.fromEntries(m.moves.map(([a, , b]) => [a, b]));
    let id = m.start, first, before = null, tray = 0, due = 0, gold = 0, failed = false;
    const visited = [];
    for (let i = 0; i <= 84; i++) {
      if (!visited.includes(id)) visited.push(id);
      const call = m.finals.includes(id);
      assert.equal(beat(i, n), due);
      if (call !== (due === n)) first ??= i;
      const watched = arrive(m, before, due, true, n), step = arrive(m, before, tray, false, n);
      assert.equal(watched.at, id); assert.equal(step.at, id); assert.equal(watched.call, call); assert.equal(step.call, call);
      assert.equal(watched.wrong, call !== (due === n)); assert.equal(watched.take, call || due === n);
      assert.equal(step.take, call || tray > n);
      if (step.take) {
        if (tray !== n) failed = true;
        if (!failed) gold++;
        tray = 0;
      }
      before = id; id = arrows[id]; tray++; due = due === n ? 1 : due + 1;
    }
    const fault = judge(m, n);
    assert.equal(fault?.word.length, first); assert.equal(gold >= 2, !fault);
    total++;
    if (!fault) {
      wins++; assert.equal(visited.length, n + 1);
      assert.deepEqual(m.finals, [visited[n]]); assert.equal(arrows[visited[n]], visited[1]); continue;
    }
    const arrow = first >= visited.length, state = visited[first];
    assert.deepEqual(fault.blame, arrow ? { arrow: [visited.at(-1), 'a'] } : { [m.finals.includes(state) ? 'final' : 'state']: state });
    for (let k = 1; k <= n; k++) assert.equal(witnessed(fault, k, n), !!first && (first - 1) % n + 1 === k);
    repair(m, n); assert.equal(judge(m, n), null); assert.equal(chain(m).ids.length, n + 1);
  }
  assert.deepEqual([total, wins], n === 2 ? [234, 2] : [4330, 6]);
  assert.equal(arrive({ ...right(n), moves: [] }, 'p0', 1, false, n), null);
});

async function visit(beside = false) {
  const { enter } = await import('./kit/place.js'), floor = await import('../src/trials/index.js'), { TRIALS } = await import('../src/trials/list.js');
  let keys;
  const g = await enter({ createPlace(game) {
    game.keys = map => { keys = map; };
    return floor.createPlace(game, { trials: TRIALS.filter(t => t.id === 'cuckoo' || beside && t.id === 'duel') });
  } }, { course: 'campus', name: 'trials', from: 'yard' });
  const tiles = g.probe.all.at(-1), { x, z } = tiles.line;
  assert.ok(await g.until(() => g.probe.all[0].trial, 8)); await g.read();
  g.stand(x, z + 8); assert.ok(await g.until(() => tiles.trial, 8));
  const { trial } = tiles, { probe } = trial, { D } = probe, s = () => probe.state;
  const stand = (a, b) => g.stand(x + a, z + b), key = k => keys['Key' + k]();
  const wait = async (phase, n = 0, t = 0) => {
    assert.ok(await g.until(() => {
      if (s().phase === phase && s().clacks >= n && s().elapsed >= t && !s().talking) return true;
      if (g.talking) g.game.ui.hush();
      return false;
    }, 35), phase + ' after ' + JSON.stringify(s()));
  };
  /* Read at both speeds. E always belongs to the line, even with a chain or a disc within reach. */
  async function hear(words, seconds = .12) {
    for (const line of [words].flat()) {
      assert.ok(await g.until(() => g.talking, 40), JSON.stringify(s()));
      assert.equal(g.talking.who, g.probe.maker); assert.equal(g.talking.text, line);
      const { phase, elapsed, clacks } = s();
      await g.run(seconds);
      assert.deepEqual([s().phase, s().elapsed, s().clacks, s().button], [phase, elapsed, clacks, '']);
      assert.equal(key('E'), false); await g.act(); await g.run(.05);
    }
  }
  async function step(id, arrow) {
    const p = D.where(arrow ? { socket: [id, 'a'] } : { state: id });
    g.stand(p.x, p.z); await g.run(.6); assert.match(g.offered() ?? '', /^cuckoo-/); await g.act(); await g.run(.2);
  }
  async function tool(k) {
    key('V'); await g.run(.05); assert.equal(s().goal, GO.changes); assert.ok(!g.offered());
    key(k); await g.run(.1); assert.equal(s().goal, GO[{ Z: 'arrow', F: 'mark', X: 'unmark' }[k]]);
  }
  const clock = async () => { stand(5, -3); await g.run(.2); await g.act(); await wait('bake', 0, .6); };
  const walkOut = async () => { stand(0, 8); await g.run(.3); stand(0, 4); await g.run(.3); };
  stand(0, 4); await hear(SAY.start, 1);
  return { g, s, key, stand, clock, step, wait, walkOut, trial, hear, D, tool };
}
test('a visit, one bad arrow, a repair and a fresh visit', async () => {
  const { g, s, key, stand, clock, step, wait, walkOut, trial, hear, D, tool } = await visit();
  await wait('bake', 1, 6.9); key('E'); await g.run(.7); assert.equal(s().colour, 1); await hear(SAY.eyes[1]);
  assert.equal(s().eyes, false);
  await wait('bake', 2); key('E'); await hear(SAY.eyes[2]); await hear(SAY.enter); await wait('door');
  for (const [a,b] of [[2.98,-4.47],[5.3,-2.36],[5.97,-2.4]]) {
    stand(a,b); await g.run(.1); assert.match(g.offered(), /^cuckoo-(box|dial)$/);
    await g.push(0,0,.2,true); assert.match(g.offered(), /^cuckoo-(box|dial)$/);
  }
  await clock(); await wait('bake', 1, 7.1); assert.ok(s().left < .11);
  key('E'); await g.run(.7); assert.equal(s().colour, 1); await hear(SAY.ears[1]); assert.equal(s().ears, 0);
  await wait('bake', 2); assert.ok(s().dark); key('E'); await g.push(0,1,.6);
  await hear(SAY.ears[2]); await hear(SAY.box);
  await clock(); await wait('bake', 2); key('E'); key('E');
  await g.run(.2); await g.push(0,1,.6); await hear(SAY.two); assert.equal(s().ears, 2);
  assert.deepEqual(trial.won(), [true, true, false]);
  await hear(SAY.why);
  let sample = 0;
  g.watch = () => {
    if (g.time < sample || s().mode === 'outside') return;
    sample = g.time + .49;
    const { button, phase, goal, won, held } = s();
    if (s().talking) { assert.equal(g.goal, null); return assert.equal(button, ''); }
    assert.ok(goal && g.goal?.text);
    assert.equal(button === 'pull', phase === 'edit' && !held && !s().red && !s().change);
    assert.equal(button === 'again', won);
    if ([GO.three, GO.wind].includes(goal)) assert.equal(button, 'pull');
    if (won) assert.equal(goal, s().n === 2 ? GO.more : GO.over);
  };
  await wait('wind'); assert.equal(s().line, '');
  await hear(SAY.wound, 2); assert.equal(D.lit, 'p0'); await hear(SAY.guard);
  await hear(SAY.stuck);
  await wait('cut', 1, 17); assert.deepEqual(D.laid, ['p0']); await step('p0', true);
  stand(-3.7, -1.1); await g.run(.8); assert.equal(s().goal, GO.lay); assert.ok(!g.offered());
  await step('p1'); await wait('back'); assert.equal(s().line, SAY.first);
  await wait('cut', 2, .6); assert.equal(s().line, second(SAY.stuck[0])); assert.equal(s().colour, 2);
  await step('p1', true); await step('p2'); assert.equal(s().line, '');
  await hear(SAY.silent); await hear(SAY.ring); await wait('ring');
  const edge = D.where({ state: 'p2' });
  for (const [a, b] of [[1.2, 0], [0, -1.2], [-1.2, 0], [0, 1.2]]) {
    g.stand(edge.x + a, edge.z + b); await g.run(.1); assert.equal(g.offered(), 'cuckoo-p2-final');
  }
  await g.act(); await hear(SAY.late); await hear(SAY.nextTray); await wait('bake');
  assert.equal(s().clacks, 0); assert.equal(D.lit, 'p2');
  await wait('cut', 1, .6); assert.equal(s().line, '');
  g.stand(edge.x, edge.z); await g.run(.15); assert.equal(g.offered(), 'cuckoo-p2-take');
  await g.act(); assert.equal(D.held.from, 'p2'); await step('p0'); await g.until(() => g.talking);
  assert.equal(s().colour, 2); assert.equal(s().light, 'p0'); await hear(SAY.went(1, 'κανένα'));
  await wait('edit'); assert.deepEqual(s().red.blame.arrow, ['p2', 'a']);
  const saved = D.text();
  stand(-3.7, -1.1); await g.run(.2);
  const handle = trial.spots.find(spot => spot.id === g.offered());
  assert.equal(handle.title(), arrowName(KEYS.red, 'δύο')); await g.act(); assert.equal(D.held.from, 'p2');
  key('Q'); assert.equal(D.text(), saved);
  await step('p2', true); await walkOut(); assert.equal(D.text(), saved); assert.equal(s().goal, GO.fix);
  await step('p2', true); stand(-3.7, -1.1); await g.run(.65); assert.ok(!g.offered()); key('Q'); await g.run(.1);
  await step('p2', true); await step('p1'); assert.equal(s().goal, GO.wind);
  const good = D.text();
  stand(-3.01, -1.1); await g.run(.3); assert.ok(!g.offered()); await tool('Z'); assert.equal(g.offered(), 'cuckoo-p0-take');
  await g.act(); await g.run(.7); assert.ok(!g.offered()); stand(0, 0); await g.run(.2); await step('p0');
  assert.deepEqual(D.laid, ['p0', 'p1', 'p2']); assert.deepEqual(D.machine.finals, ['p2']);
  assert.equal(D.machine.moves.length, 3); assert.equal(D.words('p1').trim() + D.words('p2').trim(), '');
  await tool('Z'); await step('p0', true); await step('p1'); assert.equal(D.text(), good);
  key('T'); await hear(SAY.draw); await wait('bake'); assert.equal(s().span, 2.6);
  await wait('bake', 1); assert.equal(s().span, 2.6);   /* Its destination just gained a ring. */
  await wait('result', 2); await wait('bake'); assert.equal(s().span, 2.6);
  await wait('bake', 1); assert.equal(s().span, 1.2);
  await hear(SAY.done); assert.deepEqual(trial.won(), [true, true, true]);
  await hear(SAY.circles, 2); await wait('bake');
  stand(4.2, -3.35);
  await wait('roll', 1); assert.ok(!g.offered()); assert.equal(key('T'), false);
  await wait('result', 2);
  await g.run(60, () => {
    assert.ok(s().clacks < 3);
    if (['bake', 'load', 'result'].includes(s().phase)) assert.equal(D.words(D.lit), NAMES[s().clacks || 2]);
  });
  await walkOut(); assert.ok(s().won); assert.equal(D.text(), good);
  const talk = trial.spots.find(a => a.id === 'cuckoo-maker');
  talk.do(); await g.run(.2); assert.equal(s().n, 3); assert.equal(s().goal, GO.three); assert.equal(D.text(), good);
  await hear(SAY.recipe, 2);
  key('T'); await hear(second(SAY.draw)); await hear(SAY.soon(2));
  await wait('edit'); assert.equal(s().goal, GO.extra); assert.equal(key('T'), false);
  await step('p2'); await tool('Z'); await step('p2', true); await step('p3');
  await tool('Z'); await step('p3', true); await step('p1'); await tool('F'); await step('p3');
  assert.deepEqual(D.machine, { alphabet: ['a'], ...right(3) }); key('T'); await hear(SAY.bread);
  await g.run(61); assert.equal(s().goal, GO.over); await walkOut(); assert.equal(s().goal, GO.over);
  g.watch = null; key('R'); assert.equal(s().n, 2); assert.deepEqual(D.laid, ['p0']); assert.equal(s().phase, 'start');
});

test('only an explicit change can make the first arrow loop, and the hint leads back to the old circle', async () => {
  const { g, s, key, clock, step, wait, stand, hear, D, tool } = await visit();
  await wait('bake', 2); key('E'); await wait('door'); await clock();
  for (let i = 0; i < 2; i++) { await wait('bake', 2); key('E'); }
  await wait('cut', 1); await step('p0', true); await step('p1'); await wait('cut', 2);
  const saved = D.text();
  for (let i = 0; i < 3; i++) {
    await tool('Z'); await step('p0', true); stand(0, 0); await g.run(.25); await step('p0');
    assert.equal(s().goal, GO.wind); key('T');
    if (i < 2) await hear(i ? second(SAY.draw) : SAY.draw);
    await hear([SAY.coal(2), second(SAY.coal(2)), later(SAY.coal(2))][i]);
    const went = SAY.went(1, 'κανένα');
    await hear([went, second(went), SAY.together][i]); await wait('edit');
    assert.equal(s().goal, GO.fix); assert.equal(key('T'), false);
  }
  await step('p0', true); assert.equal(s().goal, GO.led);
  stand(-3.7, -1.1); await g.run(.65); assert.ok(!g.offered());
  await step('p1'); assert.equal(D.text(), saved); assert.equal(s().goal, GO.wind);
});

test('coming back remembers the invitation, a silent door opens at once and a restart forgets', async () => {
  const { g, s, key, clock, wait, walkOut, trial, hear } = await visit();
  await wait('bake', 2); key('E'); await wait('door');
  await clock(); await g.push(1, 0, .45); await hear(SAY.box);
  await walkOut(); await hear(second(SAY.box));
  await clock(); await g.push(1, 0, .45);
  assert.deepEqual([s().phase, s().goal, s().talking, s().line], ['door', GO.enter, false, '']);
  assert.match(g.offered(), /^cuckoo-(box|dial)$/);
  await g.act(); assert.equal(s().phase, 'hop');
  trial.leave(); trial.restart(); trial.enter();
  await hear(SAY.start); await wait('bake', 2); key('E'); await hear(SAY.eyes[2]); await hear(SAY.enter);
  await clock(); await g.push(1, 0, .45); await hear(SAY.box);
});

test('the example has no button and even after four burnt trays the player calls on the clack', async () => {
  const { g, s, key, clock, wait, stand, trial, hear } = await visit(true);
  for (const k of [0, 1]) {
    stand(k ? -3.8 : -1.15, -3.9); await wait('bake', k, .6); assert.ok(!g.offered()); key('E');
    await hear(SAY.eyes[k]); assert.equal(s().button, '');
  }
  await wait('bake', 1); assert.equal(s().goal, GO.look); assert.equal(s().button, ''); key('E');
  await wait('result', 2); assert.equal(s().line, SAY.gold);
  await wait('bake', 2); key('E'); await wait('door');
  assert.equal(trial.goal().at.y, 1.55);
  for (const a of [-3.8, -1.15]) {
    stand(a, -3.9); await g.run(.25); assert.ok(!g.offered(), g.offered());
  }
  await clock(); await g.push(1, 0, .45); await hear(SAY.box); await clock();
  const burnt = SAY.ears[3], answers = [burnt, second(burnt), later(burnt), later(burnt)];
  for (let i = 1; i <= answers.length; i++) {
    await hear(answers[i - 1]); assert.equal(s().spoiled, i);
    if (i === 2 || i === 3) { await hear(i === 2 ? SAY.count : SAY.ajar); }
    await wait('bake', 0, .6); assert.equal(s().goal, GO.dark);
  }
  await wait('bake', 2); assert.ok(s().dark); assert.equal(s().button, 'call');
  key('E'); await hear(SAY.ears[2]); assert.equal(s().spoiled, 0);
});

test('the task owns E at the clock, at the maker and at every ring, even on a later visit', async () => {
  const { g, s, key, clock, step, wait, stand, trial, hear, D, tool } = await visit();
  await wait('bake', 2); key('E'); await wait('door'); await clock();
  for (let i = 0; i < 2; i++) { await wait('bake', 2); key('E'); await hear(i ? SAY.two : SAY.ears[2]); }
  const talk = trial.spots.find(a => a.id === 'cuckoo-maker');
  await hear(SAY.why); await hear(SAY.wound); await hear(SAY.guard); await hear(SAY.stuck);
  assert.ok(!talk.when()); await step('p0', true); await step('p1'); await wait('cut', 2);
  await step('p1', true); await step('p2'); await hear(SAY.silent); await hear(SAY.ring);
  await wait('ring'); assert.equal(s().goal, GO.choose); await g.run(20); assert.equal(s().goal, GO.choose);
  await step('p1'); await hear(SAY.elsewhere); await wait('ring'); assert.equal(s().goal, GO.undo);
  stand(-1.2, 3.2); await g.run(.4); assert.ok(!g.offered());
  await step('p1'); await step('p2'); await hear(SAY.late); await hear(SAY.nextTray);
  await wait('cut', 1, .6); assert.equal(s().line, '');
  stand(4.2, -3.32); await g.run(.3); assert.ok(!g.offered()); assert.equal(key('T'), false);
  await step('p2', true); await step('p1'); await wait('compare'); await hear(SAY.draw); await hear(SAY.done); await hear(SAY.circles);
  talk.do(); await hear(SAY.recipe); await tool('Z'); await step('p2', true); await step('p3');
  key('T'); await hear(SAY.soon(2)); await wait('edit'); assert.equal(s().goal, GO.extra);
  await g.run(10); assert.equal(s().phase, 'edit'); assert.equal(s().clacks, 2);
  await step('p2'); await tool('F'); await step('p3'); await tool('X'); await step('p3');
  await tool('F'); await step('p3'); key('T'); await wait('next', 3);
  assert.equal(s().line, second(SAY.timely)); await wait('cut', 1, .75); assert.equal(s().line, '');
  await step('p3', true); await step('p1'); await wait('bake', 1);
  assert.equal(D.lit, 'p1'); assert.equal(s().colour, 1);
  await hear(second(SAY.draw)); await hear(SAY.bread); assert.equal(s().goal, GO.over); assert.ok(trial.goal().at.z > g.hero.z);
  g.watch = null; key('R'); assert.equal(s().phase, 'start'); assert.deepEqual(trial.won(), [false, false, false]);
});
