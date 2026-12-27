/* What the platforms show on every screen, leaving and coming back to the machines. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { enter, ribbon } from './kit/place.js';

const plain = await import('../src/courses/k25/plain/index.js'), L = await import('../src/courses/k25/plain/lines.js'), { WHOLE, before } = await import('../src/courses/k25/plain/play.js'), { LETTERS, MAST } = await import('../src/courses/k25/plain/train.js');
const words = lines => (Array.isArray(lines) ? lines : [lines]).map(l => Array.isArray(l) ? l.at(-1) : l.text ?? l), has = (g, line) => g.said.some(([, text]) => text === line);

test('the train that goes by: the wagon at the signal, the bright letter and the arrow of the lantern are one, and on every screen all of it is in the picture', async () => {
  for (const size of [[1280, 720], [844, 390], [390, 844]]) {
    const s = await enter(plain, { name: 'k25/plain', mem: { ...before('entry'), entry: { n: 7, text: WHOLE.entry } }, from: 'k25', size }), v = new Vector3(), { camera } = s.game.view;
    const shown = (what, x, y, z) => { v.set(x, y, z).project(camera); assert.ok(v.z < 1 && Math.abs(v.x) < .92 && Math.abs(v.y) < .9, `${size.join(' × ')}: ${what} is not in the picture (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`); };
    for (const [word, ride] of [['bba', async () => { s.stand(14, -9, 0); await s.until(() => !!s.mem.entered, 60); }], ['ab', async () => { const at = s.place.spots.find(q => q.id === 'train'), there = () => s.stand(at.x, at.z + 1, Math.PI, 1.2); there(); await s.run(1); await s.read();
      /* There is silence while the whistle is in the air. Let her finish before he turns back to the door. */
      assert.ok(await s.until(() => s.talking?.text === L.EXIT.whistle[1], 3)); await s.read();
      there(); await s.run(1); await s.act(); for (let i = 0; i < 160 && !s.mem.red; i++) { await s.act(); await s.run(.4); } }]]) {
      if (word === 'ab') { s.leave(); await s.back({ mem: { ...before('exit'), sheets: { lena: true }, unloaded: true } }); }
      const D = s.probe.things.entry, { train, floors } = s.probe.room, { signal } = s.probe.room.points, { roll } = D, steps = []; assert.ok(floors.signalIn);
      D.roll = l => { steps.push({ l, at: s.time, tape: s.panel?.children[0]?.getAttribute('aria-label') }); return roll(l); };
      s.watch = () => {
        const o = steps.at(-1); if (!o || o.car || s.time - o.at < .4) return;   /* it has begun, and the lantern is on its way */
        const off = [1, 2, 3].map(i => Math.abs(train.chain.x[i] - MAST)); o.car = off.indexOf(Math.min(...off)) + 1;
        shown('the letter of the wagon', train.chain.x[o.car], 2.2, 2.4); shown('the signal', signal.x, 6, signal.z - 1.6); for (const q of D.laid) { const { x, y } = D.plan.state(q), w = D.plan.world(x, y); shown(`the circle ${D.words(q)}`, w.x, 1, w.z); }
      };
      await ride(); s.watch = null; D.roll = roll; assert.equal(steps.map(o => o.l).join(''), word);
      steps.forEach((o, i) => { assert.equal(LETTERS[o.car], o.l, 'the wagon'); assert.equal(o.tape, `Λέξη: ${word.slice(0, i + 1)}. Γράμμα ${i + 1}: ${o.l}`, 'the bright letter'); });
    }
    await s.leave();
  }
});

test('at each drawing whoever speaks stands in its picture, on every screen and on whichever side he works', async () => {
  const half = { up: ['p1'], moves: [['p0', 'b', 'p0'], ['p0', 'a', 'p1']], finals: [], names: { p1: L.CIRCLES.cargo } };
  for (const size of [[1280, 720], [844, 390], [390, 844]]) {
    const s = await enter(plain, { name: 'k25/plain', mem: { ...before('entry'), entry: { n: 3, text: JSON.stringify(half) } }, from: 'k25', size }), v = new Vector3(), { camera } = s.game.view;
    for (const [mem, key, who, places] of [[null, 'entry', ['lena', 'granny'], ['p0', 'p5']], [{ ...before('exit'), red: true, copied: true }, 'exit', ['granny'], ['clear', 'mess']], [{ ...before('switch'), atSwitch: true }, 'mountain', ['granny'], ['engine', 'cargo']]]) {
      if (mem) await s.back({ mem }); const D = s.probe.things[key], posts = {};
      for (const q of places) {
        const { x, y } = D.plan.state(q), at = D.plan.world(x, y); s.stand(at.x, at.z, 0); await s.run(2); await s.read(60); await s.run(5); await s.until(() => !who.some(id => s.probe.WHO[id].walking), 50); await s.read(60); await s.run(1);
        for (const id of who) { const a = s.probe.WHO[id];
          posts[id] ??= [a.x, a.z]; assert.deepEqual([a.x, a.z], posts[id], `${key}: ${id} stays put`);
          assert.ok(Math.hypot(a.x - at.x, a.z - at.z) > 1.6, `${id} off ${q}`);
          for (const [side, up] of [[-.3, .1], [.3, .1], [0, a.tall]]) { v.set(a.x + side, a.y + up, a.z).project(camera); assert.ok(v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, `${size.join(' × ')}, ${key} at ${q}: ${id} at ${a.x.toFixed(1)}, ${a.z.toFixed(1)} is at ${v.x.toFixed(2)}, ${v.y.toFixed(2)} of the picture`); } }
      }
    }
    await s.leave();
  }
});

/* A return from class interrupts even a line of praise. The next E belongs to what is still to be done. */
test('early machines answer at the controls and the lever starts from either side', async () => {
  const s = await enter(plain, { mem: { met: true, seen: true } }), { P, things: D } = s.probe;
  for (const [at, text] of [[P.lever, L.LOOKS.plan], [P.telegraph, L.LOOKS.desk], [D.counter.where({ state: '0' }), L.LOOKS.counter]]) {
    if (at !== P.lever && at !== P.telegraph) await s.back({ mem: { ...before('silo'), atStop: true } });
    s.stand(at.x, at.z); await s.run(1.5); await s.act(); assert.ok(text && has(s, text), text); await s.read();
  }
  await s.back({ mem: { ...before('entry'), judged: 1 } }); s.stand(-.47, -.37); await s.run(1); assert.equal(s.probe.S.entry.probe.small?.w, 'ab');
});

test('returning during the last arrow leaves a complete trap, even on an old save', async () => {
  const entry = JSON.parse(WHOLE.entry); entry.moves.length = 4; entry.finals = [];
  const s = await enter(plain, { mem: { ...before('entry'), entry: { n: 4, text: JSON.stringify(entry) } } });
  assert.deepEqual(s.probe.things.entry.missing, []); assert.equal(JSON.parse(s.mem.entry.text).moves.length, 6);
});

test('Lena still has an untouched paper after unloading and knows when the exit is green', async () => {
  const s = await enter(plain, { mem: { ...before('hour'), sheets: {}, unloaded: true }, shared: { plate: 1 } });
  const ask = async () => { const a = s.probe.WHO.lena; s.stand(a.x, a.z + 1, Math.PI); await s.run(1.4); await s.act(); await s.read(); await s.run(1); };
  await ask(); assert.ok(s.sheet); s.sheet.leave(); await s.read();
  await s.back({ mem: before('switch') }); await ask(); assert.ok(has(s, L.EXIT.whistle[1]));
  const door = s.probe.room.train.door(); assert.equal(s.goal.at.z, door.z);
});

test('the telegraph keeps edits typed during a reply and counts a repeated attempt once', async () => {
  const g = await enter(plain, { mem: { ...before('wire'), lena: 2, known: true, board: { n: 1, text: '(ba)*' } } });
  const { P, S } = g.probe, desk = S.wire.probe;
  for (const edit of [false, true]) {
    g.stand(P.telegraph.x, P.telegraph.z); await g.run(1); await g.act(); await g.run(1);
    assert.ok(desk.writing); desk.send(); assert.ok(await g.until(() => g.talking, 20));
    if (edit) { assert.ok(!desk.sending); desk.erase(); desk.type('a'); assert.equal(desk.text, '(ba)a'); }
    await g.read(); await g.run(.5); assert.equal(g.mem.tries, 1);
    if (!edit) { g.leave(); await g.back(); }
  }
  assert.equal(desk.text, '(ba)a'); desk.send();
  assert.ok(await g.until(() => g.talking?.who === g.probe.WHO.lena, 15));
  await g.act(); assert.ok(await g.until(() => g.talking?.who === g.probe.WHO.granny));
  desk.type('b'); assert.equal(desk.text, '(ba)ab'); await g.read(); await g.run(2.5);
  assert.equal(g.goal.text, L.GOALS.wire.fix.text); assert.equal(g.probe.asks.want, L.GOALS.wire.fix.want);
  const start = g.probe.S.wire.probe.five.where({ start: true }); assert.deepEqual([g.goal.at.x, g.goal.at.z], [start.x, start.z]); g.leave();
});

test('finished drawings and desk can be used again without changing the solution', async () => {
  const s = await enter(plain, { mem: { ...before('leave'), gone: true } }), { P, things: D, S } = s.probe;
  const stand = async p => { s.stand(p.x, p.z, 0); await s.run(1.5); };
  const old = [D.entry.text(), D.exit.text(), D.mountain.text(), s.mem.board.text];
  for (const p of [P.lever, D.entry.where({ state: 'p0' }), D.exit.where({ state: 'clear' })]) {
    await stand(p); assert.ok(s.offered()); await s.act(); assert.ok(s.probe.doing); assert.equal(s.offered(), null); assert.ok(await s.until(() => !s.probe.doing, 20));
  }
  await stand(P.telegraph); await s.act(); await s.run(1); const W = S.wire.probe; assert.ok(W.writing); W.erase(); W.send(); await s.run(1); assert.ok(W.sending); await s.until(() => !W.sending, 15);
  assert.deepEqual([D.entry.text(), D.exit.text(), D.mountain.text(), s.mem.board.text], old);
  await s.leave(); await s.back(); assert.equal(W.text, old[3]);
  for (const f of [D.toSilo, D.mountain, D.counter]) {
    await stand(f.where({ state: f === D.counter ? '0' : 'engine' })); assert.ok(f.reading?.ready);
    const [end, wipe, again] = s.panel.querySelectorAll('button'); end.click(); await s.run(1); assert.ok(f.reading.over);
    if (f === D.counter) assert.ok(!again.hidden && !again.disabled);   /* ε too */
    assert.ok(!wipe.disabled); wipe.click(); await s.run(.3); assert.ok(!f.reading.over);
  }
  await s.leave(); await s.back({ mem: { ...before('hour'), sent: false, sheets: {} } }); await stand(P.telegraph); await s.act(); await s.run(1); W.send();
  assert.ok(W.sending && !s.mem.sent); await s.run(2); assert.ok(s.mem.sent);
  await s.leave(); await s.back({ mem: { ...before('exit'), red: true } }); await stand(P.telegraph); await s.act(); await s.run(.5); assert.ok(W.writing && s.panel);
  await s.leave(); await s.back(); const copy = s.place.spots.find(o => o.id === 'copy'); s.stand(copy.x - 5, copy.z + 4); await s.run(.3); await s.act();
  assert.ok(!s.mem.copied && s.probe.doing); await s.run(6); assert.ok(s.mem.copied);
  await s.leave(); await s.back({ mem: { ...before('exit'), red: true, copied: true, exit: { n: 1, text: JSON.stringify({ ...JSON.parse(WHOLE.exit), finals: ['clear', 'cargo'] }) } } });
  await stand(D.exit.where({ state: 'cargo' })); await s.act(); assert.ok(s.mem.out && s.probe.doing);
});

test('the counter waits for the step, keeps an unfinished word and remembers the verdict before the explanation', async () => {
  const s = await enter(plain, { mem: { ...before('silo'), atStop: true, tasos: 1 } }), C = s.probe.things.counter;
  const at = async q => { const p = C.where({ state: q }); s.stand(p.x, p.z); await s.run(2); await s.read(); }, buttons = () => s.panel.querySelectorAll('button');
  await at('0'); await s.run(3); await s.read();
  for (let i = 0; i < 40 && !C.reading.led; i++) await s.push(1, -1, .033);
  assert.ok(C.reading.led && buttons()[0].disabled); await s.run(2); assert.equal(C.word, 'a');
  await s.push(0, 1, 4); await at('0'); assert.equal(C.word, 'a'); await s.leave(); await s.back(); await at('1'); assert.equal(C.word, 'a');
  for (const l of 'aabb') { const p = C.where({ plate: [C.reading.at, l] }); await s.go(p.x, p.z, { near: .42, secs: 1.55 }); await s.run(1); }
  assert.equal(C.word, 'aaabb'); buttons()[0].click(); assert.equal(s.mem.fooled, 1); await s.leave(); await s.back(); await at('3'); assert.equal(s.offered(), 'grow');
  await s.act(); await s.run(3); await s.read(); await at('0'); assert.equal(buttons()[2].hidden, false);
});

test('the lantern has its own example and finishing it counts before the explanation', async () => {
  const s = await enter(plain, { mem: { ...before('silo'), atStop: true, tasos: 1, fooled: 2, upto: 3 } });
  const a = s.probe.WHO.tasos; s.stand(a.x + 1, a.z, -Math.PI / 2); await s.run(1.5); await s.act(); await s.read(); await s.run(5); await s.read(); await s.run(6); await s.read(); await s.run(1);
  assert.ok(has(s, 'Κοίτα πρώτα το φανάρι. Θα ξεγελάσει κι αυτό τη μηχανή.'));
  for (const i of [0, 0, 1]) { s.panel.querySelectorAll('button')[i].click(); await s.run(3); }
  assert.ok(!s.mem.round); assert.ok(await s.until(() => s.mem.round, 8));
  assert.ok(await s.until(() => s.talking)); await s.act(); s.leave(); s.said.length = 0; await s.back(); await s.read();
  assert.ok(!s.said.some(l => words(L.ROUNDS.after(2)).includes(l[1]))); s.leave();
});

test('each pebble counts once even across visits, including the last while Tasos speaks', async () => {
  const s = await enter(plain, { mem: { ...before('leave'), loaded: false } }), { P, S } = s.probe;
  for (let i = 0; i < 10; i++) {
    if ([0, 1, 5, 9].includes(i)) { await s.leave(); await s.back(); s.stand(P.pebbles.x, P.pebbles.z, Math.PI); await s.run(1); await s.read(); }
    assert.ok(await s.until(() => s.offered() === 'pebble', 7), 'pebble ' + i); const f = S.silo.probe.five;
    assert.equal(f.done, i % 5); assert.equal(f.way, i < 5 ? 'put' : 'take'); await s.act();
  }
  assert.ok(s.mem.loaded && s.game.shared.lit.mills); await s.run(2.5); assert.equal(s.goal, null, 'the letter is over, even while Tasos is talking'); await s.leave(); await s.back(); assert.equal(s.probe.station, 'leave');
  s.stand(P.pebbles.x, P.pebbles.z); await s.run(.3); assert.ok(!s.talking && !s.probe.WHO.tasos); assert.ok(!s.mem.owed); s.leave();
});

test('no restart promises to remove only arrows from the desk or the switch', async () => {
  for (const mem of [{ ...before('wire'), board: { n: 1, text: 'a' } }, { ...before('switch'), atSwitch: true, mountain: { n: 1, text: '{"moves":[],"finals":["people"]}' } }]) {
    const s = await enter(plain, { mem }); assert.ok(s.place.begun()); assert.ok(!s.place.begun().sub);
  }
});

test('the light is saved before praise, and Tasos sees the train the moment it stops', async () => {
  const s = await enter(plain, { mem: { ...before('switch'), atSwitch: true, mountain: { n: 1, text: '{"moves":[],"finals":["people"]}' } } });
  const a = s.probe.things.mountain.where({ state: 'engine' }); s.stand(a.x, a.z); await s.run(1); await s.act(); assert.ok(s.mem.lamp);
  await s.read(); await s.run(3); await s.read(); const t = s.probe.WHO.tasos; s.stand(t.x + 1.25, t.z, -Math.PI / 2); await s.run(2); await s.read(); await s.run(1.3);
  assert.ok(await s.until(() => s.mem.atStop, 30)); await s.act(); await s.run(18); await s.read();
  assert.equal(s.said.filter(([,text]) => text === L.SILO.hello.parts.wait[1]).length, 1); assert.ok(!has(s, L.SILO.before)); s.leave();
});

test('after the verdict, a new walk from 0 needs no button', async () => {
  const s = await enter(plain, { mem: { ...before('leave'), gone: true } }), C = s.probe.things.counter;
  for (let i = 0; i < 2; i++) {
    const z = C.where({ state: '0' }), a = C.where({ plate: ['0','a'] });
    s.stand(z.x,z.z); await s.run(1);
    if (!i) { s.panel.querySelector('button').click(); await s.run(2); await s.read(); }   /* ε ends on 0 itself */
    await s.go(a.x,a.z,{ near:.42 }); await s.run(2);
    assert.equal(C.word, 'a'); assert.ok(!C.reading.over); s.panel.querySelector('button').click(); await s.run(3); await s.read();
  }
  s.leave();
});

test('the wall keeps the green answer while the desk clears it for another example', async () => {
  const s = await enter(plain, { mem: before('exit'), shared: { whistle:true, plate:3 } }), { P, S } = s.probe, W = S.wire.probe;
  s.stand(P.telegraph.x, P.telegraph.z); await s.run(2); await s.act(); await s.run(1);
  const tape = s.panel.querySelector('.ribbon'), ink = ribbon(s); assert.ok(tape.textContent && ink.length);
  W.erase(); assert.equal(tape.textContent, ''); assert.deepEqual(ribbon(s), ink); assert.equal(ink.join(' '), L.WIRE.replies.right()[0]);
  W.type('*'); assert.ok(tape.textContent); await s.run(2); assert.deepEqual(ribbon(s), ink); s.leave();
});

test('finished signals release E and the camera as soon as he walks off', async () => {
  const s = await enter(plain, { mem: before('switch') }), { P, things, room } = s.probe;
  for (const p of [P.handle, things.entry.where({ state: 'p0' }), things.exit.where({ state: 'clear' })]) {
    s.stand(p.x, p.z); await s.run(2); await s.read(); await s.act(); assert.ok(s.probe.doing);
    const d = room.train.door(); s.stand(d.x,d.z+.8,Math.PI); await s.run(.3);
    assert.ok(!s.probe.doing && !s.panel); assert.equal(s.offered(), 'train');
  }
  s.leave();
});

test('the train coming to rest does not start a word under his feet', async () => {
  const s = await enter(plain, { mem: { ...before('switch'), atSwitch: true, mountain: { n: 1, text: '{"moves":[],"finals":["people"]}' } } });
  const M = s.probe.things.mountain, p = M.where({ state: 'engine' }); s.stand(p.x,p.z); await s.run(1); await s.act();
  await s.read(); await s.run(3); await s.read(); await s.run(30);
  assert.ok(s.mem.atStop); assert.ok(!M.reading && !s.panel);
  s.stand(-60,8); await s.run(1); s.stand(p.x,p.z); await s.run(1); assert.ok(M.reading?.ready); s.leave();
});

test('the second ring retires the question and the train brings the next goal', async () => {
  const entry = JSON.parse(WHOLE.entry); entry.finals = ['p0'];
  const s = await enter(plain, { mem: { ...before('entry'), judged:5, entry: { n:3, text:JSON.stringify(entry) } } });
  const p = s.probe.things.entry.where({ state:'p1' }); s.stand(p.x,p.z); await s.run(3); await s.read(); await s.act();
  assert.doesNotMatch(s.goal?.text ?? '', /Κάνε διπλό/);
  await s.act(); assert.ok(await s.until(() => s.mem.entered, 40)); await s.run(3); assert.ok(s.talking); assert.equal(s.goal, null); await s.read(); await s.run(2); await s.read(); assert.equal(s.goal?.text, L.GOALS.wire.go.text); s.leave();
});
