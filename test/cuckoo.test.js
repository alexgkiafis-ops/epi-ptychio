/* One letter, two trays. Enumerate every reachable drawing, then pull the chain in the real town with and without grandma. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { enter } from './kit/place.js';
import { accepts, differ } from '../src/theory/automata.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { sheetProblems } from '../src/ui/marking.js';
import { ERRANDS } from '../src/courses/k25/town/errands.js';
import { BIRD, CARDS } from '../src/courses/k25/town/lines.js';
import { WORDS, alone, answer, beginTray, chain, judge, phase } from '../src/courses/k25/town/play.js';
import { JUN15_1A as sheet } from '../src/courses/k25/town/papers.js';

const town = await import('../src/courses/k25/town/index.js'), E = ERRANDS[0];
const script = readFileSync(new URL('../docs/script-town.md', import.meta.url), 'utf8');
const machine = (n, to, bits) => {
  const states = ['p0','p1','p2'].slice(0,n);
  return { alphabet: ['a'], start: 'p0', states, moves: states.map((q,i) => [q,'a',states[i+1] ?? states[to]]), finals: states.filter((q,i) => bits & 1 << i) };
};
const drawn = m => ({ baker: 2, called: 5, cuckoo: { n: 1, text: JSON.stringify({ up: m.states.slice(1), moves: m.moves, finals: m.finals }) } });
const good = machine(3,1,4), visit = (mem, bridge = true) => enter(town, { name: 'k25/town', mem, met: { places: { 'k25/coast': { bridge } } } });

test('34 complete drawings, one solution, five words and four reasons to stop', () => {
  const count = { right: 0, same: 0, start: 0, extra: 0, missing: 0 };
  for (let n = 1; n <= 3; n++) for (let to = 0; to < n; to++) for (let bits = 0; bits < 2 ** n; bits++) {
    const m = machine(n,to,bits), d = judge(m);
    if (!d) { count.right++; assert.deepEqual(m,good); continue; }
    count[d.type]++;
    assert.equal(differ(m,E.right).word, d.word); assert.ok(WORDS.includes(d.word));
    assert.ok(script.includes(BIRD.second[d.type]) && script.includes(BIRD.together[d.help]));
    const i = d.word.length;
    if (i >= n) {
      assert.deepEqual(d.blame.arrow, [m.states.at(-1), 'a']);
      assert.equal(d.type, to ? 'same' : 'start'); assert.ok(to === 0 || to === n-1);
      if (d.help === 'fresh') assert.ok(n < 3); else assert.equal(d.target,'p1');
    } else {
      assert.equal(d.target, m.states[i]); assert.equal(d.type, accepts(m,d.word) ? 'extra' : 'missing');
      assert.deepEqual(d.blame, { [d.type === 'extra' ? 'final' : 'state']: d.target });
    }
  }
  assert.deepEqual(count, { right: 1, same: 2, start: 3, extra: 25, missing: 3 });
  assert.deepEqual(E.wrong.map(({m}) => judge(m).word), ['', 'a', 'aaa', 'aaaa']);
});

test('each mistake costs one tray and never a slip that was earned', () => {
  const replies = [false,false,true,false,true], mem = {};
  for (const [i,y] of replies.entries()) {
    const trial = { ...mem };
    for (let n = 1; n <= 3; n++) {
      trial.called = i; assert.ok(!answer(trial,!y)); assert.equal(trial.called,i < 3 ? 0 : 3);
      assert.equal(alone(trial,i),n === 3); assert.ok(!alone(trial,i < 3 ? 3 : 0));
      assert.equal(trial.hung ?? 0,i);
    }
    assert.ok(answer(mem,y)); assert.equal(mem.called,i+1);
  }
  assert.deepEqual([0,1,2,3,4,5].map(beginTray),[0,0,0,3,3,5]);
  assert.equal(phase(mem,true),'drawing');
});

test('the paper around the buns, line by line, and the missing aaaa when n = m', () => {
  assert.deepEqual(sheetProblems(sheet),[]);
  const p = sheet.parts[0];
  const printed = [sheet.given, sheet.formula.map(x=>x[1]).join(''), sheet.asks.map(x=>x[1]).join(''), ...sheet.steps.flatMap(x => x.note), p.tell, p.goal,
    ...p.lines.map(l => l.replace(/\[\w+\]/g,'[…]')), ...Object.values(p.gaps).flatMap(g => [g.ask,g.note,...g.choices.flatMap(c => [c.text,c.why])])];
  for (const l of printed.filter(Boolean)) assert.ok(script.includes(l), l);
  const L = LANGUAGES.oddPlusOdd;
  assert.deepEqual(WORDS.map(w => L.has(w)), [false,false,true,false,true]);
  for (let i=0; i<80; i++) {
    const odd = n => n>0 && n%2===1, answer = L.has('a'.repeat(i));
    assert.equal(answer,odd(i-1)); assert.equal(accepts(good,'a'.repeat(i)),answer);
    if (i === 4) assert.ok(answer && !odd(i/2));
  }
});

test('no grandma, no errand, even with buns waiting or a paper begun', async () => {
  const g = await visit({}, false);
  for (const mem of [{}, {baker:2,called:1}, drawn(good), {...drawn(good), sings:true}, {...drawn(good), sings:true, took:true}]) {
    g.leave(); await g.back({mem}); assert.ok(!g.probe.granny.here);
    g.stand(-2.1,22.4,Math.PI,3); await g.run(.6); assert.equal(phase(g.mem,false),null);
    assert.ok(!g.panel && !g.goal && !g.probe.bird.design.open);
    g.stand(4.62,20.44,Math.PI,3); await g.run(.1); assert.equal(g.offered(),'cuckoo');
    await g.act(); await g.read(); assert.equal(g.said.at(-1)[1],BIRD.alone); assert.ok(!g.probe.bird.task);
  }
  g.leave();
});

test('an edit frees the lost circles and their names, cancelling restores the arrow, leaving starts that tray over', async () => {
  const g = await visit(drawn(good)), { D } = g.probe.bird;
  g.stand(-2.1,22.4,Math.PI,3); await g.run(.6); assert.ok(g.probe.bird.design.open);
  D.take('p0','a'); D.drop(); assert.deepEqual(D.machine,good);
  D.take('p0','a'); D.lay('p2'); assert.deepEqual(chain(D.machine).ids,['p0','p2','p1']); assert.equal(D.words('p1'),CARDS.names[2]);
  assert.equal(D.words('p2'),CARDS.names[1]); await g.run(2);
  D.take('p0','a'); D.lay('p0'); assert.deepEqual(D.laid,['p0']); assert.deepEqual(D.finals,[]);
  for (const i of [1,2,4]) {
    g.mem.called=i; g.mem.hung=5; g.leave(); await g.back(); assert.equal(g.mem.called,beginTray(i)); assert.equal(g.mem.hung,5);
  }
  g.leave();
});

test('the chain may be pulled anywhere in her round. She goes back to gold by herself', async () => {
  const g = await visit({...drawn(good),sings:true,took:true,sheets:{cuckoo:true}});
  const {room:{oven},pop} = g.probe, baker = pop.all.find(a=>a.id==='baker');
  const pull = g.place.spots.find(s=>s.id==='cuckoo').do;
  let previous, gold=0, pale=0, seed=13;
  g.watch = () => {
    assert.ok(!oven.state.smoke && oven.state.mouth!=='black' && baker.carry!==oven.tools.black);
    if (previous !== baker.carry) {
      if (baker.carry === oven.tools.gold) gold++;
      if (baker.carry === oven.tools.pale) pale++;
      previous = baker.carry;
    }
  };
  await g.run(28); assert.ok(gold && !pale);
  for (let i=1;i<=50;i++) {
    await g.run((seed=seed*16807%2147483647)/2147483647*5); pull();
    assert.ok(pale<=i);
  }
  const was=gold; await g.run(66);
  assert.ok(pale>0 && pale<=50 && gold>=was+2); assert.ok(await g.until(()=>!oven.busy,3));
  g.leave();
});
