/* A cut between success and explanation, from the classroom and hall to the bakery. Read one line, leave with the next on screen,
   come back twice. Read what is owed once, without starting the machine or the next exercise for it. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { enter } from './kit/place.js';
import { named } from '../src/courses/k25/lines.js';
import { createLessons } from '../src/courses/k25/story.js';
import { END } from '../src/courses/k25/class/lines.js';
import { LINES as HALL } from '../src/courses/k25/hall/lines.js';
import { ARROWS, WALK, LANGUAGE, ONWARD, LIGHT as KEEPER, HANDS, SHEET, OVER } from '../src/courses/k25/coast/lines.js';
import { TURNSTILE, LIGHT, TOLLS } from '../src/courses/k25/coast/play.js';
import { ENTRY, EXIT, HOUR, SILO, SWITCH, WIRE } from '../src/courses/k25/plain/lines.js';
import { before, WHOLE } from '../src/courses/k25/plain/play.js';
import { BIRD, PLATE } from '../src/courses/k25/town/lines.js';

const kept = o => ({ n: 1, text: JSON.stringify(o) });
async function check(g, lines, back = {}) {
  const words = lines.map(l => Array.isArray(l) ? l[1] : l);
  assert.ok(await g.until(() => g.talking, 30)); assert.equal(g.talking.text, words[0]);
  if (words.length > 1) { await g.act(); assert.ok(await g.until(() => g.talking, 12)); assert.equal(g.talking.text, words[1]); }
  for (const expected of [words.length > 1 ? words.slice(1) : words, []]) {
    g.leave(); g.said.length = 0; await g.back(back);
    if (g.probe.bird) g.stand(6, 21, Math.PI, 3);
    await g.run(2); await g.read(); await g.run(1);
    assert.deepEqual(g.said.map(l => l[1]).filter(l => words.includes(l)), expected);
    assert.deepEqual(g.mem.owed ?? [], []);
  }
  g.leave();
}
const at = (g, p) => g.stand(p.x, p.z);
test('each place finishes the lesson once, including the names that only come at the end', async () => {
  const room = await import('../src/courses/k25/class/index.js');
  const c = await enter(room, { name: 'k25', from: 'yard', mem: { slept: true, end: true, twelve: true, text: '[]' } });
  await check(c, END.done, { from: 'yard' });

  const hall = await enter(await import('../src/courses/k25/hall/index.js'), { name: 'k25/hall', mem: { met: true } });
  hall.place.spots.find(s => s.id === 'stack-1').do(); await check(hall, HALL.rules);

  const coast = await import('../src/courses/k25/coast/index.js');
  const rails = Object.fromEntries(TURNSTILE.moves.map(([q,l]) => [q + ' ' + l, true]));
  const words = { seen: true, hill: 'told', heard: true, met: true, pier: true, hands: 4, rails, letters: true, at: { n: 1, text: 'turnstile' } };
  const g = await enter(coast, { mem: structuredClone(words) }), { turnstile: T, tolls: B } = g.probe.F;
  const move = async p => { await g.go(p.x, p.z, { near: .16, secs: 5 }); await g.run(.25); };
  for (const w of ['b', 'ba']) {
    if (w === 'ba') await g.back();
    await move(T.where({ state: 'locked' })); await g.read();
    for (const l of w) {
      await move(T.where({ plate: [l === 'b' ? 'locked' : 'open', l] }));
      await move(T.where({ state: l === 'b' ? 'open' : 'locked' }));
    }
    await check(g, WALK[w].after);
  }
  await g.back({ mem: { ...words, walked: 3 } });
  await move(T.where({ state: 'locked' })); await g.read();
  g.panel.querySelector('button').click(); await check(g, WALK.empty.after);
  await g.back({ mem: { ...words, walked: 3, empty: true } });
  await move(T.where({ state: 'locked' })); await g.read();
  await move(T.where({ plate: ['locked', 'b'] })); await move(T.where({ state: 'open' }));
  g.panel.querySelector('button').click(); await check(g, [...WALK.own.after('b'), ...LANGUAGE, ...ONWARD]);

  await g.back({ mem: { ...words, walked: 6, called: true, lamp: true, wish: true, told: true, at: { n: 2, text: 'tolls' },
    toll: kept({ moves: [['locked','a','alarm'], ['alarm','a','alarm']] }) } });
  await move(B.where({ state: 'alarm' })); for (let i = 0; i < 7; i++) { await g.read(); await g.run(1); }
  await move(B.where({ socket: ['alarm','b'] })); await g.act(); await g.run(.25); assert.ok(B.held, g.goal?.text + ' ' + g.offered()); await move(B.where({ state: 'alarm' })); await g.act();
  await check(g, ARROWS['alarm b'].yes);

  const three = { ...rails }; delete three['locked b'];
  await g.back({ mem: { ...words, letters: false, rails: three } });
  g.place.spots.find(s => s.id === 'slot').do();
  await check(g, [HANDS.rails['locked b'], ...HANDS.all]);

  await g.back({ mem: { ...words, walked: 6, called: true, light: kept({ moves: LIGHT.moves }), at: { n: 1, text: 'light' } } });
  const up = g.place.spots.find(s => s.id === 'up');
  g.stand(up.x + .8, up.z); g.face(up); await g.run(.1); await g.act();
  for (const text of [KEEPER.boats, KEEPER.shines]) {
    assert.ok(await g.until(() => g.talking, 24)); assert.equal(g.talking.text, text); await g.act();
  }
  await check(g, KEEPER.road);

  await g.back({ mem: { ...words, walked: 6, called: true, lamp: true, wish: true, told: true, bridge: true, at: { n: 1, text: 'tolls' },
    toll: kept({ moves: TOLLS.moves, start: TOLLS.start, finals: TOLLS.finals }) } });
  const fani = g.probe.fani;
  g.stand(fani.x + 1, fani.z, 0, fani.y); g.face(fani); await g.run(.2); await g.act(); await g.read();
  assert.ok(await g.until(() => g.sheet)); g.sheet.done();
  assert.ok(await g.until(() => g.talking)); assert.equal(g.talking.text, SHEET.thanks); await g.act();
  await check(g, [...SHEET.after, OVER.sheet]);

  const plain = await import('../src/courses/k25/plain/index.js');
  const x = JSON.parse(WHOLE.exit); x.finals = ['clear','cargo'];
  const s = await enter(plain, { name: 'k25/plain', shared: { whistle: true, plate: 3 }, mem: { ...before('exit'), red: true, copied: true, exit: kept(x) } });
  const { exit, mountain, counter } = s.probe.things;
  at(s, exit.where({ state: 'cargo' })); await s.run(3); await s.read(); await s.act();
  await check(s, [EXIT.trial, EXIT.run.two, EXIT.run.a, EXIT.run.yes, EXIT.name, EXIT.green]);
  await s.back({ mem: { ...before('entry'), entry: { n: 1, text: WHOLE.entry } } });
  at(s, s.probe.P.lever);
  for (const [,text] of [ENTRY.comes.parts.green, ENTRY.comes.parts.passenger]) {
    assert.ok(await s.until(() => s.talking, 30)); assert.equal(s.talking.text, text); await s.act();
  }
  await check(s, [ENTRY.comes.parts.complete, ...WIRE.call]);
  for (const i of [0,1,2,3]) {
    await s.back({ mem: { ...before('wire'), lena: 2 } });
    const track = s.probe.S.wire.probe.yard[i];
    const steps = i === 0 ? [{ path: '0' }, { path: '1' }] : i === 1 ? [{ path: '1' }] : [{ disc: '' }];
    for (const point of [{ start: true }, ...steps]) { at(s, track.where(point)); await s.run(.35); }
    if (i === 3) { s.place.spots.find(p => p.id === 'line-3-round-0').do(); await s.until(() => !track.led, 12); }
    at(s, track.where({ end: true }));
    await check(s, [WIRE.signs.ba(), WIRE.signs['a ∪ b'](), [...WIRE.signs['a*'](''), WIRE.round], WIRE.signs['(ba)*']('ba')][i]);
  }
  await s.back({ mem: { ...before('hour'), sent: false, sheets: {} } });
  at(s, s.probe.P.telegraph); await s.run(1.5); await s.act(); await s.run(1); s.probe.S.wire.probe.send();
  await check(s, [WIRE.replies.right()[1], ...WIRE.right]);
  await s.back({ mem: { ...before('switch'), atSwitch: true, mountain: kept({ moves: [], finals: ['people'] }) } });
  at(s, mountain.where({ state: 'engine' })); await s.run(1); await s.act();
  await check(s, [SWITCH.yes.engine, ...SWITCH.done, ...SWITCH.walk]);
  for (const n of [2,3]) {
    await s.back({ mem: { ...before('silo'), atStop: true, tasos: 1, fooled: n - 2, upto: n } });
    at(s, counter.where({ state: '0' })); await s.run(3); await s.read();
    for (const l of 'a'.repeat(n + 1) + 'b'.repeat(n)) {
      const p = counter.where({ plate: [counter.reading.at, l] }); await s.go(p.x, p.z, { near: .42, secs: 1.55 }); await s.run(1);
    }
    s.panel.querySelector('button').click();
    await check(s, [SILO.end.yesLeft, ...n === 2 ? SILO.fooled(3) : SILO.never]);
  }

  const shared = {};
  const hour = await enter(plain, { name: 'k25/plain', shared, mem: before('hour') });
  await check(hour, HOUR.first); assert.equal(shared.plate, 1);
  const town = await import('../src/courses/k25/town/index.js');
  const painter = await enter(town, { name: 'k25/town', shared });
  painter.stand(11.03, -11.35, Math.PI, 14); painter.face(painter.probe.pop.actors.master); await painter.run(.1); await painter.act();
  await check(painter, PLATE.first);

  const t = await enter(town, { name: 'k25/town', met: { places: { 'k25/coast': { bridge: true } } }, mem: { baker: 1 } });
  t.stand(4.65, 20.6, Math.PI, 3); await t.run(1.4); await t.act();
  for (const l of [BIRD.burn.parts.pull, BIRD.burn.parts.second]) {
    assert.ok(await t.until(() => t.talking)); assert.equal(t.talking.text, l); assert.equal(t.mem.baker, 1); await t.act();
  }
  assert.ok(await t.until(() => t.mem.baker === 2)); assert.ok(t.probe.room.oven.state.out >= .9);
  await check(t, [BIRD.burn.parts.burnt, ...BIRD.offer]);
  await t.back({ met: { places: { 'k25/coast': { bridge: true } } }, mem: { baker: 2, called: 5, cuckoo: kept({ up: ['p1','p2'], moves: [['p0','a','p1'],['p1','a','p2'],['p2','a','p1']], finals: ['p2'] }) } });
  t.stand(-2.1, 22.4, Math.PI, 3); await t.run(.6); t.panel.querySelectorAll('button').find(b => b.dataset.key === 'KeyT').click();
  await check(t, BIRD.sings);
  await t.back(); t.stand(8.61, 20.56, Math.PI, 3); await t.run(1.4); await t.act();
  await check(t, BIRD.wrap);
});

test('rewriting, moving and dropping lines between visits never assigns a debt to another line', async () => {
  const mem = {}, heard = [], game = { mem, keep() {} };
  const page = parts => {
    const lesson = createLessons(game, (_, lines, { after }) => { for (const [i, line] of lines.entries()) { heard.push(line); after(i); } });
    lesson.add(null, { route: named(parts) });
    return lesson;
  };
  const before = page(ONWARD.parts);
  await before.resume(); assert.deepEqual(heard, []);   /* an old game */
  before.owe('route');
  const after = page({ go: KEEPER.road.parts.go, new: KEEPER.shines, complete: ONWARD.parts.complete });
  await after.resume(); await after.resume();
  assert.deepEqual(heard, [KEEPER.road.parts.go, ONWARD.parts.complete]);
});
