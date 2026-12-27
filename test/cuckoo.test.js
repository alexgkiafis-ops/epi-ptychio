/* One letter, two trays. Enumerate every reachable drawing, then pull the chain in the real town with and without grandma.
   Leave before and after the cuckoo, the trays and the parcel appear. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { enter } from './kit/place.js';
import { accepts, differ } from '../src/theory/automata.js';
import { LANGUAGES } from '../src/theory/languages.js';
import { sheetProblems } from '../src/ui/marking.js';
import { ERRANDS } from '../src/courses/k25/town/errands.js';
import { BIRD, CARDS, ORDER } from '../src/courses/k25/town/lines.js';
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
    assert.ok(!g.panel && g.goal?.at?.x === 64 && !g.probe.bird.design.open);
    g.stand(4.62,20.44,Math.PI,3); await g.run(.1); assert.equal(g.offered(),'cuckoo');
    await g.act(); await g.read(); assert.equal(g.said.at(-1)[1],BIRD.alone); assert.ok(!g.probe.bird.task);
  }
  g.leave();
});

test('an edit frees the lost circles and their names, cancelling restores the arrow, leaving starts that tray over', async () => {
  const g = await visit(drawn(good)), { D } = g.probe.bird;
  g.stand(-2.1,22.4,Math.PI,3); await g.run(.6); assert.ok(g.probe.bird.design.open);
  assert.equal(g.goal.text, ORDER.try.text);
  g.stand(4.65,20.6,Math.PI,3); await g.run(.5);
  assert.equal(g.goal.text, ORDER.start.text); assert.equal(g.goal.why, ORDER.try.why); assert.equal(g.goal.at.x, -2.1);
  g.stand(-2.1,22.4,Math.PI,3); await g.run(.6);
  D.take('p0','a'); D.drop(); assert.deepEqual(D.machine,good);
  D.take('p0','a'); D.lay('p2'); assert.deepEqual(chain(D.machine).ids,['p0','p2','p1']); assert.equal(D.words('p1'),CARDS.names[2]);
  assert.equal(D.words('p2'),CARDS.names[1]); await g.run(2);
  D.take('p0','a'); D.lay('p0'); assert.deepEqual(D.laid,['p0']); assert.deepEqual(D.finals,[]);
  for (const i of [1,2,4]) {
    g.mem.called=i; g.mem.hung=5; g.leave(); await g.back(); assert.equal(g.mem.called,beginTray(i)); assert.equal(g.mem.hung,5);
  }
  g.stand(4.35,20.6,Math.PI,3); assert.ok(await g.until(() => g.talking?.text === BIRD.listen, 8));
  assert.ok(g.mem.listened); g.leave();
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

/* ---------- What a stranger ran into (26/12/2026) ---------- */
const SITS = ['sit', 'sleep', 'knit', 'give', 'puff'];
const press = (g, key) => { const b = g.panel?.querySelectorAll('button').find(b => b.dataset.key === key); assert.ok(b, 'no button ' + key); b.click(); };
const met = { places: { 'k25/coast': { bridge: true } } };
const BASKET = { x: 10.15, z: 20.6 }, off = (a, p) => Math.hypot(a.x - p.x, a.z - p.z);
/** Reads whatever is said at once, until the task is over. → the seconds in which there was only something to watch */
async function watch(g, each = () => {}) {
  const { bird } = g.probe; let only = 0;
  assert.ok(await g.until(() => bird.task && !(g.panel && bird.asking !== null), 3));
  for (let i = 0; i < 4000 && (bird.task || g.probe.talking); i++) {
    await g.run(1 / 30); each();
    if (g.talking) { await g.act(); } else if (!g.probe.talking) only += 1 / 30;
  }
  assert.ok(!bird.task, 'it does not end'); return only;
}

test('a bake with his cuckoo is over in about twenty seconds, what he has seen once in fifteen, and the wrong tray is held out before anybody speaks', async () => {
  const g = await visit(drawn(good)), { bird, granny } = g.probe, baker = g.probe.pop.all.find(q => q.id === 'baker');
  const bake = async () => { g.stand(-2.1, 22.4, Math.PI, 3); await g.run(.6); press(g, 'KeyT'); };
  g.watch = () => { for (const q of g.probe.pop.all) assert.ok(!SITS.includes(q.p.pose) || q.p.seat !== undefined, `${q.id} sits on the ground`); };
  await bake(); const first = await watch(g); assert.ok(g.mem.sings); assert.ok(first < 24, `${first.toFixed(1)} s of watching`);
  assert.ok(g.said.some(([, s]) => s === 'Βγήκε! Και τα δύο ταψιά χρυσά.'));
  g.leave(); await g.back({ met, mem: { ...drawn(good), fails: { same: 1 } } }); await bake();
  const again = await watch(g); assert.ok(again < 17 && again < first * .8, `${again.toFixed(1)} s the second time`);
  for (const [m, tool] of [[machine(3, 2, 4), 'pale'], [machine(3, 1, 0), 'black'], [machine(3, 1, 5), null]]) {
    g.leave(); await g.back({ met, mem: drawn(m) }); await bake(); g.said.length = 0; let shown = 0;
    const { tools } = g.probe.room.oven;
    await watch(g, () => {
      if (!bird.showingTray) return;
      shown += 1 / 30; assert.equal(g.said.length, 0, 'she speaks before one has seen it'); assert.equal(baker.p.pose, tool ? 'hold' : 'think');
      if (shown > .1) assert.equal(baker.carry ?? null, tool && tools[tool]);
      /* whoever is within 2.4 m of the lens dissolves, and grandma is left of this picture */
      const { from, at } = bird.view, turn = Math.atan2(granny.who.x - from.x, granny.who.z - from.z) - Math.atan2(at.x - from.x, at.z - from.z);
      assert.ok(Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) > 1, 'grandma stands in the picture of the tray');
    });
    assert.ok(shown > 1 && shown < 3, `${tool}: shown for ${shown.toFixed(1)} s`); assert.ok(g.mem.red);
  }
  g.leave();
});

test('grandma is at her place when the picture of the oven is there, and never crosses it', async () => {
  const g = await visit({ baker: 1 }), { bird, granny } = g.probe;
  g.stand(4.32, 20.52, Math.PI, 3); await g.run(.3); assert.equal(g.offered(), 'cuckoo'); await g.act();
  await watch(g, () => { if (bird.task === 'burn') assert.ok(off(granny.who, BASKET) < .5, `she is at ${granny.who.x}, ${granny.who.z}`); });
  g.leave();
});

test('the key he came with moves nobody while the lens is away, one pushed anew takes him out, and who comes back only has to stand there', async () => {
  const g = await visit({ baker: 2, called: 0 }), { bird } = g.probe;
  g.stand(3, 20.6, Math.PI / 2, 3); await g.run(.2); assert.equal(g.goal.text.includes('Στάσου'), true);
  g.stand(4.35, 20.6, Math.PI, 3); assert.ok(await g.until(() => bird.asking === 0, 8), 'the goal says stand there, and nothing happens');
  const { x, z } = g.hero; await g.push(-1, 0, .2); await g.run(.2); assert.equal(bird.asking, 0, 'a tap is no farewell'); assert.ok(off(g.hero, { x, z }) < .05);
  await g.push(-1, 0, 1); assert.ok(!bird.task && g.hero.x < x - 1, 'he cannot leave'); assert.ok(!g.game.motor.frozen);
  await g.go(4.35, 20.6, { near: .3 }); assert.ok(await g.until(() => bird.asking === 0, 8), 'nor come back');
  g.leave(); await g.back({ met, mem: { baker: 1 } });
  g.stand(4.32, 20.52, Math.PI, 3); await g.run(.3); g.place.spots.find(s => s.id === 'cuckoo').do(); await g.push(1, 0, 2);
  assert.equal(g.mem.baker, 1); assert.equal(bird.task, 'burn'); assert.ok(off(g.hero, { x: 4.32, z: 20.52 }) < .3, 'he runs on, and does not see where');
  g.leave();
});

test('she shows the stamp as a whole: the lens stands further from it than people begin to dissolve', async () => {
  const g = await visit({ ...drawn(good), sings: true }), { bird, granny } = g.probe; let seen = 0;
  g.stand(8.8, 20.9, Math.PI, 3); assert.ok(await g.until(() => off(granny.who, BASKET) < .4, 12), 'she goes there with him, and he does not wait for her');
  g.place.spots.find(s => s.id === 'buns').do();
  await watch(g, () => { const v = g.probe.shown; if (typeof v !== 'function' || !g.said.at(-1)?.[1].includes('Τα τύλιξε')) return; const { from, at } = v(1280, 720); seen++; assert.ok(Math.hypot(from.x - at.x, from.z - at.z) > 2.5); });
  assert.ok(seen && g.mem.took); assert.ok(bird.goal()); g.leave();
});

test('nothing of the street stands before the board, and what the letter means lies clear of every arrow, large enough to be read', async () => {
  const { FLOOR, SIGN, VIEW } = await import('../src/courses/k25/town/drawing.js'), { createPlan } = await import('../src/courses/k25/land/plan.js');
  const g = await visit(drawn(good)), { plan } = g.probe.bird.D, post = FLOOR.post, f = plan.fit(16 / 9, Math.tan(27.5 * Math.PI / 180)), { pitch } = f, { far } = f.lens;
  /* The question stands below the circles there, and the lens comes as near as the clock lets it. */
  assert.ok(far < 13.6, `the lens stands ${far.toFixed(1)} m away`); assert.ok(VIEW.length > 3 && createPlan);
  const above = { x: f.home.x, y: 3 + far * Math.sin(pitch), z: f.home.y + far * Math.cos(pitch) }, road = { x: 0, y: 5, z: 38 };
  const lamps = g.place.world.solids.filter(s => s.r === .13 && s.y0 === 3); assert.ok(lamps.length);
  for (const eye of [above, road]) for (const u of [-2, -1, 0, 1, 2]) for (const up of [.7, 1.5, 2.4]) for (const l of lamps) for (let k = .02; k < 1; k += .005) {
    const x = eye.x + (post.x + u - eye.x) * k, y = eye.y + (3 + up - eye.y) * k, z = eye.z + (post.z - eye.z) * k;
    assert.ok(y > 6.6 || Math.hypot(x - l.x, z - l.z) > .5, `a lamp at ${l.x}, ${l.z} stands before the board`);
  }
  for (const [x, z] of plan.marks) assert.ok(Math.abs(x - SIGN.x) > SIGN.w / 2 || Math.abs(z - SIGN.z) > SIGN.h / 2, `an arrow over the sign at ${x}, ${z}`);
  assert.ok(g.written.some(w => w.same === CARDS.sign && w.ground));
  /* Whoever jumps down on the board from a roof stands on it: it is as high as his ankles in front, and as high as he is at the back. Once he stood in the air over its lower edge. */
  for (const [z, low, high] of [[22.6, 3, 4.3], [22, 3.9, 4.9], [21.3, 4.8, 5.7]]) { g.stand(post.x, z, Math.PI, 7); await g.run(1.5); assert.ok(g.hero.y > low && g.hero.y < high, `at ${z} he is ${g.hero.y.toFixed(2)} high`); }
  g.leave();
});

test('the same arrow and an interrupted retry keep the correction, turning away cancels an unseen bake', async () => {
  const g = await visit(drawn(machine(3,2,4))), { bird } = g.probe, { D } = bird;
  const bake = async () => { g.stand(-2.1,22.4,Math.PI,3); await g.run(.6); press(g,'KeyT'); await g.run(.1); };
  await bake(); await watch(g); await g.run(1.2);
  D.take('p2','a'); D.lay('p2'); assert.deepEqual(D.blamed, { arrow: ['p2','a'] });
  await g.run(2); await bake(); await g.push(0,1,.62);
  assert.deepEqual(D.blamed, g.mem.red.blame);
  g.leave(); await g.back({ met, mem: drawn(good) }); await bake(); await g.push(0,1,.62);
  assert.ok(!g.mem.sings && !g.game.shared.buns); await bake(); g.leave(); await g.back(); assert.ok(!g.mem.sings);
  await bake(); await watch(g); assert.ok(g.mem.sings); assert.equal(g.game.shared.buns,'good'); g.leave();
});

test('the parcel and the chalk survive leaving during either thank you', async () => {
  const g = await visit({ ...drawn(good), sings: true }), { bird, granny } = g.probe;
  g.stand(8.61,20.56,Math.PI,3); await g.run(.6); await g.act();
  assert.ok(!g.mem.took); g.leave(); await g.back();
  g.stand(8.61,20.56,Math.PI,3); await g.run(.6); await g.act();
  assert.ok(await g.until(() => !!g.talking, 10)); await g.push(0,1,.8); await g.read();
  assert.ok(g.mem.took); assert.equal(bird.goal().text, ORDER.paper.text);
  g.leave(); await g.back(); g.stand(6,23.2,Math.PI,3); await g.run(5);
  g.stand(granny.who.x+1,granny.who.z,Math.PI,3); g.face(granny.who); await g.act();
  assert.ok(await g.until(() => !!g.sheet, 3));
  let chalk; bird.D.sign = text => { chalk = text; }; g.sheet.done();
  assert.ok(await g.until(() => !!g.talking, 3)); g.leave(); await g.back();
  assert.equal(chalk, CARDS.language + '\n' + CARDS.chalk); g.leave();
});

test('the first pull alone never starts the questions', async () => {
  const g = await visit({ baker: 1 });
  for (const cut of [false, true]) {
    g.stand(4.65, 20.6, Math.PI, 3); await g.run(1.4); await g.act(); await g.run(.6);
    if (cut) { g.leave(); await g.back(); } else await g.push(0, 1, .6);
    assert.equal(g.mem.baker, 1); await g.read();
  }
  g.leave();
});
