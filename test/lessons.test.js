/* Check every entrance with each lesson owed, then watch it through once. Cut at every line in turn, walk back to the same spot and compare the picture,
   and speaker, then read the rest once. The probes follow what was actually sent to the drawings. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { enter, ribbon } from './kit/place.js';
import { plays } from './kit/small.js';
import { named } from '../src/courses/k25/lines.js';
import { createLessons } from '../src/courses/k25/story.js';
import { END } from '../src/courses/k25/class/lines.js';
import { LINES as HALL } from '../src/courses/k25/hall/lines.js';
import { TOLL, ARROWS, WALK, LANGUAGE, ONWARD, LIGHT as KEEPER, HANDS, SHEET, KNOWS } from '../src/courses/k25/coast/lines.js';
import { TURNSTILE, LIGHT, TOLLS } from '../src/courses/k25/coast/play.js';
import { ROAD, ENTRY, EXIT, HOUR, ROUNDS, SILO, LETTER, LENA_SHEET, MARINA_SHEET, BOX_SHEET, PEBBLES_SAID, SWITCH, WIRE } from '../src/courses/k25/plain/lines.js';
import { YARD, rail } from '../src/courses/k25/plain/wire.js';
import { before, WHOLE } from '../src/courses/k25/plain/play.js';
import { BIRD, PLATE } from '../src/courses/k25/town/lines.js';

const kept = o => ({ n: 1, text: JSON.stringify(o) });
const differences = [];
function observe(g) {
  const { F, things } = g.probe, seen = {};
  for (const [name, object, method] of [['sand', F?.turnstile, 'sand'], ['discs', F?.turnstile, 'show'],
    ['gatePost', F?.turnstile, 'light'], ['post', F?.tolls, 'light'], ['counter', things?.counter, 'light'], ['signal', things?.entry, 'light']]) {
    if (!object) continue;
    const draw = object[method];
    object[method] = function (arg, ...rest) {
      seen[name] = method === 'show' ? arg.discs ?? seen[name] : arg;
      return draw.call(this, arg, ...rest);
    };
  }
  const room = g.probe.room;
  if (room?.lamp) {
    const lamp = room.lamp;
    room.lamp = function (id, on) { if (things) seen[id + 'Light'] = !!on; else seen.beacon = id; return lamp.call(this, id, on); };
  }
  g.seen = seen;
}
function picture(g) {
  const { F, things: f, tolls, S } = g.probe, who = g.talking.who, shown = g.probe.shown ?? S?.wire.over();   /* over a small line he sees it from above, whoever speaks */
  const eye = typeof shown === 'function' ? shown(1280, 720) : shown?.frame ?? shown;
  const distance = who && Math.hypot(who.x - g.hero.x, who.z - g.hero.z);
  return structuredClone({ ...g.seen, gate: F?.turnstile.lit, bar: tolls?.up, alarm: tolls?.rings, lamp: tolls?.lit,
    double: f?.entry.finals, lit: f?.entry.lit, exit: f?.exit.lights, mountain: f?.mountain.finals,
    tape: S && ribbon(g), wagons: S?.wire.probe.yard.map(r => r.wagons).join(), ramp: S?.silo.probe.ramp.count, zero: f?.counter.lit, speaker: who?.name,
    near: Number.isFinite(distance) ? distance <= 9 : null, view: typeof shown === 'function' ? shown.name || eye?.from : eye?.from ?? eye?.at });
}
/* Each distinct lesson from each door. On foot the motor enters at the seam, bypassing spawn().
   Compare a quiet entrance with and without the saved conversation. */
const checked = new Set(), failures = [];
async function entrances(g, mem, word) {
  const id = mem.owed[0].split('#')[0], p = g.probe;
  const place = p.F ? 'coast' : p.S ? 'plain' : p.bird ? 'town' : p.her ? 'hall' : 'class';
  const key = place + '/' + id;
  if (checked.has(key)) return;
  checked.add(key);
  const foot = (from, x, z, y = 1) => ({ from: 'k25/' + from, how: { seamless: true }, at: { x, z, y } });
  const doors = {
    plain: [{}, foot('coast', 40, 62), foot('town', 50, -61), foot('wheel', 70, 36)],
    // Before the bridge opens only the dry shore is walkable.
    coast: [{}, { from: 'k25', how: { asleep: true } }, foot('plain', 6, mem.bridge && !mem.owed.includes('lower') ? -52 : -45.5)],
    town: [{}, foot('plain', 64, 95)], hall: [{ from: 'yard' }, { from: 'yard', how: { door: 'down' } }],
    class: [{ from: 'yard' }, { from: 'k25/hall' }, { from: 'k25/coast' }]
  };
  for (const door of doors[place]) {
    const label = key + ' via ' + (door.from ?? 'menu');
    const visit = async saved => {
      await g.back({ ...door, mem: structuredClone(saved), met: { places: { 'k25/coast': { bridge: true } } } });
      await g.run(.15);
      if (!g.talking && !p.film && !p.acting && !p.doing) return [g.goal?.text, g.goal?.at, g.offered()];
    };
    const withTalk = await visit(mem), without = withTalk && await visit({ ...mem, owed: [] });
    if (without && JSON.stringify(without) !== JSON.stringify(withTalk)) failures.push([label, withTalk, without]);
  }
}
async function check(g, lines, back = {}, again) {
  const words = [lines].flat().map(l => Array.isArray(l) ? l[1] : l), cuts = [];
  for (const word of words) {
    if (g.mem.owed?.[0]?.startsWith("onward#")) await g.push(1, 0, .8);
    if (g.mem.owed?.[0]?.startsWith("closure#")) { await g.until(() => g.talking); if (g.talking?.text === SWITCH.done.parts.stop[1]) await g.act(); await g.push(1, 0, .8); }
    assert.ok(await g.until(() => g.talking, 30), word); assert.equal(g.talking.text, word);
    await g.run(.2);
    const { x, y, z, yaw } = g.hero;
    cuts.push({ mem: structuredClone(g.mem), x, y, z, yaw, seen: picture(g) });
    await g.act();
  }
  for (const [i, cut] of cuts.entries()) await entrances(g, cut.mem, words[i]);
  for (const [i, { mem, x, y, z, yaw, seen }] of cuts.entries()) {
    g.leave(); await g.back({ met: { places: { 'k25/coast': { bridge: true } } }, ...back, mem,
      at: again ? undefined : { x, y, z, yaw } });
    if (again) await again();
    if (['call', 'telegram', 'lena', 'sheet-lena'].includes(mem.owed[0].split('#')[0]) && g.probe.WHO?.lena) at(g, g.probe.WHO.lena);
    assert.ok(await g.until(() => g.talking, 30), words[i]); await g.run(.2);
    assert.equal(g.talking.text, words[i]);
    const now = picture(g); assert.notEqual(now.near, false, mem.owed[0]);
    /* The coin and the moving train belong to the live machine. A conversation
       cannot open a closed gate or undo the work at the next stop. */
    const lesson = mem.owed[0].split(/[:#]/)[0];
    const live = ['mountain', 'complement', 'closure'].includes(lesson) ? ['counter', 'ramp', 'zero', 'mountainLight'] :
      ['mind', 'rail', 'letters'].includes(lesson) ? ['gate'] : [];
    for (const key of Object.keys(seen)) if (key !== 'near' && !live.includes(key) && JSON.stringify(seen[key]) !== JSON.stringify(now[key]))
      differences.push([mem.owed[0], key, seen[key], now[key]]);
    for (const word of words.slice(i)) {
      if (['expression', 'simpler'].includes(g.mem.owed?.[0]?.split('#')[0])) at(g, g.probe.P.telegraph);
      if (g.mem.owed?.[0] === 'call#red') at(g, g.probe.WHO.lena);
      assert.ok(await g.until(() => g.talking, 30), word); assert.equal(g.talking.text, word); await g.act();
    }
    await g.run(.3); assert.deepEqual((g.mem.owed ?? []).filter(k => cuts[i].mem.owed?.includes(k)), []); await g.read();
  }
  g.leave(); g.said.length = 0; await g.back(back); await g.run(.8);
  assert.deepEqual(g.said.filter(l => words.includes(l[1])), []); g.leave();
}
/* Where a result admits several examples, start with the machine just as it stands at success.
   Use its actual registry and tell queue for the first performance too. */
async function moments(g, mem, talks) {
  const lessons = g.probe.lessons ?? g.probe.story.lessons;
  for (const [id, lines] of Object.entries(talks)) {
    await g.back({ mem: structuredClone(mem), at: lessons.place(id), start: () => lessons.say(id), met: { places: { 'k25/coast': { bridge: true } } } });
    await check(g, lines);
  }
}
const at = (g, p) => g.stand(p.x, p.z);
test('each quiet entrance keeps its goal and buttons, and each place finishes it once', async () => {
  const room = await import('../src/courses/k25/class/index.js');
  const c = await enter(room, { name: 'k25', from: 'yard', mem: { slept: true, end: true, twelve: true, text: '[]' } });
  await check(c, [END.done.parts.impossible, END.done.parts.unknown], { from: 'yard' });

  const hall = await enter(await import('../src/courses/k25/hall/index.js'), { name: 'k25/hall', mem: { met: true } });
  hall.stand(0, -5, Math.PI); hall.place.spots.find(s => s.id === 'stack-1').do(); await check(hall, HALL.rules);

  await hall.back({ mem: { met: true, rules: true }, at: { x: 0, z: -5 }, start: () => hall.probe.lessons.say('page') });
  await check(hall, HALL.page);

  const coast = await import('../src/courses/k25/coast/index.js');
  const rails = Object.fromEntries(TURNSTILE.moves.map(([q,l]) => [q + ' ' + l, true]));
  const words = { seen: true, hill: 'told', heard: true, met: true, pier: true, hands: 4, rails, letters: true, at: { n: 1, text: 'turnstile' } };
  const g = await enter(coast, { mem: structuredClone(words) }), { turnstile: T, tolls: B } = g.probe.F;
  observe(g);
  await g.back({ mem: { ...words, hands: 0, rails: {}, letters: false } });
  g.place.spots.find(s => s.id === 'slot').do();
  await g.until(() => g.talking); await g.act();
  await check(g, [...HANDS.mind, HANDS.rails['locked b']]);
  await g.back({ mem: structuredClone(words) });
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
  g.panel.querySelector('button').click(); await check(g, [...WALK.own.after('b'), ...LANGUAGE, ONWARD.parts.complete]);

  await g.back({ mem: { ...words, walked: 6, called: true, lamp: true, wish: true, told: true, at: { n: 2, text: 'tolls' },
    toll: kept({ moves: [['locked','a','alarm'], ['alarm','a','alarm']] }) } });
  await move(B.where({ state: 'alarm' })); for (let i = 0; i < 7; i++) { await g.read(); await g.run(1); }
  await move(B.where({ socket: ['alarm','b'] })); await g.act(); await g.run(.25); assert.ok(B.held, g.goal?.text + ' ' + g.offered()); await move(B.where({ state: 'alarm' })); await g.act();
  await check(g, ARROWS['alarm b'].yes);

  const ready = { ...words, walked: 6, called: true, lamp: true, wish: true, told: true, at: { n: 1, text: 'tolls' },
    toll: kept({ moves: TOLLS.moves, start: TOLLS.start, finals: TOLLS.finals }) };
  await moments(g, ready, {
    ...Object.fromEntries(Object.entries(ARROWS).map(([k, a]) => ['arrow:' + k, a.yes])),
    start: TOLL.start.yes, 'final:open': TOLL.finals.yes.open, 'final:locked': TOLL.finals.yes.locked,
    trap: TOLL.finals.trap, rings: TOLL.rings, twice: TOLL.twice
  });
  await entrances(g, { ...ready, bridge: true, owed: ['lower'] });
  await moments(g, { ...ready, bridge: true }, { works: TOLL.works, bridge: TOLL.after });
  await g.back({ mem: { ...ready, owed: ['final:open', 'trap', 'try'] } });
  g.place.restart(); g.leave(); await g.back(); assert.deepEqual(g.mem.owed, []); assert.deepEqual(B.finals, []); g.leave();

  await moments(g, { ...words, walked: 6, called: true, lamp: true }, { knows: KNOWS });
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
  await check(g, [KEEPER.road.parts.complete]);

  await g.back({ mem: { ...words, walked: 6, called: true, lamp: true, wish: true, told: true, bridge: true, at: { n: 1, text: 'tolls' },
    toll: kept({ moves: TOLLS.moves, start: TOLLS.start, finals: TOLLS.finals }) } });
  const fani = g.probe.fani;
  g.stand(fani.x + 1, fani.z, 0, fani.y); g.face(fani); await g.run(.2); await g.act(); await g.read();
  assert.ok(await g.until(() => g.sheet)); g.sheet.done();
  assert.ok(await g.until(() => g.talking)); assert.equal(g.talking.text, SHEET.thanks); await g.act();
  await check(g, SHEET.after);

  const plain = await import('../src/courses/k25/plain/index.js');
  const x = JSON.parse(WHOLE.exit); x.finals = ['clear','cargo'];
  const s = await enter(plain, { name: 'k25/plain', shared: { whistle: true, plate: 3 }, mem: { ...before('exit'), red: true, copied: true, exit: kept(x) } });
  observe(s);
  const { exit, mountain, counter } = s.probe.things;
  at(s, exit.where({ state: 'cargo' })); await s.run(3); await s.read(); await s.act();
  await check(s, [EXIT.trial, EXIT.run.two, EXIT.run.a, EXIT.run.yes, EXIT.name]);
  await s.back({ mem: { ...before('entry'), entry: { n: 1, text: WHOLE.entry } } });
  at(s, s.probe.P.lever);
  for (const [,text] of [ENTRY.comes.parts.green, ENTRY.comes.parts.passenger]) {
    assert.ok(await s.until(() => s.talking, 30)); assert.equal(s.talking.text, text); await s.act();
  }
  await check(s, [ENTRY.comes.parts.complete, WIRE.call.parts.red]);
  for (const [i, steps] of [[0, ['on']], [1, ['on', 'u']], [2, ['on', 'on']], [3, ['0', 'on']], [2, ['0', 'on']], [3, ['on', 'on']]]) {
    await s.back({ mem: { ...before('wire'), lena: 2 } });
    const track = s.probe.S.wire.probe.yard[i];
    await plays(s, track, '>', ...steps); assert.ok(track.reading.over);
    await check(s, WIRE.signs[YARD[i].sign](track.reading.word), {}, () => plays(s, track, '>', ...steps));
  }
  /* The two lines without a star cannot make ε, but the registry knows both forms. */
  for (const { sign } of YARD.slice(0, 2)) {
    const [word] = WIRE.signs[sign]('');
    await entrances(s, { ...before('wire'), lena: 2, owed: [rail(sign, '')] }, word);
  }
  await s.back({ from: 'k25/coast', mem: { ...before('hour'), sheets: {}, owed: ['telegram'] } });
  at(s, s.probe.P.lever); await s.run(.6); assert.equal(s.offered(), 'lever');
  await s.act(); await s.run(.5); assert.ok(s.probe.doing);
  await s.until(() => !s.probe.doing, 20); await s.read(); at(s, s.probe.WHO.lena ?? s.probe.P.telegraph); await s.run(.8); assert.equal(s.talking?.text, WIRE.replies.right()[1]);
  await s.back({ mem: { ...before('hour'), sent: false, sheets: {} } });
  at(s, s.probe.P.telegraph); await s.run(1.5); await s.act(); await s.run(1); s.probe.S.wire.probe.send();
  await check(s, [WIRE.replies.right()[1], ...WIRE.right]);
  await s.back({ mem: { ...before('switch'), atSwitch: true, mountain: kept({ moves: [], finals: ['people'] }) } });
  at(s, mountain.where({ state: 'engine' })); await s.run(1); await s.act();
  await check(s, [SWITCH.yes.engine, SWITCH.done.parts.swap, SWITCH.done.parts.complement, SWITCH.done.parts.total, ...SWITCH.walk]);
  for (const n of [2,3]) {
    await s.back({ mem: { ...before('silo'), atStop: true, tasos: 1, fooled: n - 2, upto: n } });
    at(s, counter.where({ state: '0' })); await s.run(3); await s.read();
    for (const l of 'a'.repeat(n + 1) + 'b'.repeat(n)) {
      const p = counter.where({ plate: [counter.reading.at, l] }); await s.go(p.x, p.z, { near: .42, secs: 1.55 }); await s.run(1);
    }
    s.panel.querySelector('button').click();
    await check(s, [SILO.end.yesLeft, ...n === 2 ? SILO.fooled(3) : SILO.never]);
  }

  /* Finishing a station sends its people home. Start with the full cast for the earlier scenes. */
  const station = await enter(plain, { name: 'k25/plain', shared: { whistle: true, plate: 3 }, mem: before('exit') });
  station.leave(); observe(station);
  await moments(station, before('entry'), { lena: ROAD.lena, arrival: ROAD.seen, crossing: ROAD.bridge, platform: ENTRY.hello });
  await moments(station, { ...before('entry'), judged: 5 }, { judge: ENTRY.judge.over, arrows: ENTRY.first });
  const laid = JSON.parse(WHOLE.entry); laid.finals = [];
  await moments(station, { ...before('entry'), entry: kept(laid) }, {
    ...Object.fromEntries(Object.entries(ENTRY.arrows).map(([k, a]) => ['entry:' + k, a.yes])), trap: ENTRY.trap, doubles: ENTRY.finals.say
  });
  for (const [q, p] of [['clear', 'p0'], ['cargo', 'p1']]) await moments(station, { ...before('entry'), entry: kept({ ...laid, finals: [p] }) }, { ['ring:' + q]: ENTRY.finals.yes[q] });
  await moments(station, { ...before('hour'), sheets: {} }, { simpler: WIRE.simpler, 'sheet-lena': LENA_SHEET.after });
  await moments(station, { ...before('exit'), red: true, copied: true, exit: kept(x) },
    { red: EXIT.red, copy: EXIT.copied, reverse: EXIT.trap, from: EXIT.from, start: EXIT.start, ends: EXIT.ends });
  await moments(station, { ...before('exit'), red: true }, { backwards: EXIT.hello });
  await moments(station, { ...before('switch'), sheets: {} }, { offer: EXIT.offer });
  await moments(station, { ...before('switch'), atSwitch: true, sheets: { marina: true } }, { 'sheet-marina': MARINA_SHEET.after, stops: SWITCH.stops, junction: SWITCH.hello });
  await moments(station, { ...before('switch'), atSwitch: true, mountain: kept({ moves: [], finals: ['people'] }) }, { 'mountain:people': SWITCH.yes.people, more: SWITCH.more });
  station.leave();
  const silo = { ...before('silo'), atStop: true };
  await moments(s, silo, { load: SILO.hello });
  await moments(s, { ...silo, tasos: 1 }, { floor: SILO.floor });
  for (const [n, id] of [[3, 'three'], [4, 'four']]) await moments(s, { ...silo, tasos: 1, upto: n, fooled: 1 }, { [id]: SILO[id] });
  await moments(s, { ...silo, tasos: 2, upto: 3, fooled: 2, round: true }, { 'pump:2': ROUNDS.after(2), 'sheet-letter': LETTER.after });
  await moments(s, { ...silo, tasos: 2, letter: true }, { putStone: PEBBLES_SAID.in, takeStone: PEBBLES_SAID.out });
  await moments(s, before('leave'), { mills: PEBBLES_SAID.done, 'sheet-tasos': BOX_SHEET.after });

  const shared = {};
  const hour = await enter(plain, { name: 'k25/plain', shared, mem: before('hour') });
  await check(hour, HOUR.first); assert.equal(shared.plate, 1);
  const town = await import('../src/courses/k25/town/index.js');
  const painter = await enter(town, { name: 'k25/town', shared });
  painter.stand(11.03, -11.35, Math.PI, 14); painter.face(painter.probe.pop.actors.master); await painter.run(.1); await painter.act();
  await check(painter, PLATE.first);

  await moments(s, { ...before('exit'), hung: true }, { ready: HOUR.ready });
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
  for (const [baker, called, id, lines] of [[1, 0, 'bun', BIRD.first], [2, 1, 'listen', BIRD.listen], [2, 5, 'drawing', BIRD.road], [3, 5, 'sheet-cuckoo', BIRD.solved]]) {
    await t.back({ mem: { baker, called }, at: { x: 4.65, y: 3, z: 20.6 }, start: () => t.probe.story.lessons.say(id) });
    await check(t, lines);
  }
  assert.deepEqual(failures, []); assert.deepEqual(differences, []);
});

test('rewriting, moving and dropping lines between visits never assigns a debt to another line', async () => {
  const mem = {}, heard = [], game = { mem, keep() {} };
  const page = parts => {
    const lesson = createLessons(game, (_, lines, { after }) => { for (const [i, line] of lines.entries()) { heard.push(line); after(i); } });
    lesson.add(null, { route: named(parts) });
    return lesson;
  };
  const before = page(ONWARD.parts);
  await before.update(); assert.deepEqual(heard, []);   /* an old game */
  before.owe('route');
  const after = page({ go: KEEPER.road.parts.go, new: KEEPER.shines, complete: ONWARD.parts.complete });
  await after.update(); await after.update();
  assert.deepEqual(heard, [KEEPER.road.parts.go, ONWARD.parts.complete]);
});
