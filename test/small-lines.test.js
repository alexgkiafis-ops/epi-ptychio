/* What the five small lines answer (land/rails.js, plain/wire.js), with real feet in the real place: the three ways in which the user found them dead on 26/12/2026, what is seen and heard of a train at the end,
   and what grandma and Lena say to it, once each. That nothing at all can bring them into a wrong state: test/anyhow.test.js. The rails without a picture: test/rails.test.js. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { enter } from './kit/place.js';
import { plays, rounds } from './kit/small.js';
import { createRails, guide } from '../src/courses/k25/land/rails.js';
import { drive, motor } from '../src/player/motor.js';
import { half, sees, tells } from '../src/courses/k25/plain/wire-text.js';

const plain = await import('../src/courses/k25/plain/index.js'), L = await import('../src/courses/k25/plain/lines.js'), { before } = await import('../src/courses/k25/plain/play.js'), W = L.WIRE;
const mem = (o = {}) => ({ ...before('wire'), lena: 2, signs: [], board: { text: 'a*b*', n: 4 }, ...o }), g = await enter(plain, { name: 'k25/plain', mem: mem() });
const line = i => { const { yard, five } = g.probe.S.wire.probe; return [...yard, five][i]; }, comes = async o => { await g.back({ mem: mem(o) }); g.stand(30, -20, 0); await g.run(1); await g.read(); g.said.length = 0; }, said = () => g.said.splice(0).map(l => l.at(-1));
/** He comes to the > with her beside him, and she has had time to get to the end. */
const begins = async r => { const p = r.where({ start: true }); g.stand(p.x - 1.6, p.z + 5, Math.PI); await g.run(5); await plays(g, r, '>'); await g.run(7); }, quiet = () => g.run(3.2), answers = r => { const n = r.answers; return () => r.answers - n; };

/* ---------- The three ways of the user ---------- */
test('«walking past B and then back to do more Bs make it so Bs no longer work?»: on a*b* a b, to the end, back, one more, to the end', async () => {
  await comes(); const r = line(4), n = answers(r); await plays(g, r, '>', '1', 'on'); assert.deepEqual([r.reading.word, r.reading.over, n(), r.wagons], ['b', true, 1, 'b']); await g.run(2.5); assert.deepEqual(said(), [W.lets.first('b')]);
  await plays(g, r, 'back'); assert.ok(!r.reading.over && r.wagons === 'b' && g.offered() === 'five-round-1', 'one push back, and he stands at the disc of the b with his train'); await plays(g, r, '1', 'on'); assert.deepEqual([r.reading.word, r.reading.over, n(), r.wagons], ['bb', true, 2, 'bb']);
  await g.run(2.5); assert.deepEqual(said(), [W.lets.second('bb')]);
});
test('«if I walk past A and do Bs and go straight to the point nothing happens?»: the train answers, and so does Lena', async () => {
  await comes(); const r = line(4), n = answers(r); await plays(g, r, '>', '1', '1', 'on'); assert.equal(r.reading.word, 'bb'); assert.equal(n(), 1); await g.run(2.5); assert.deepEqual(said(), [W.lets.first('bb')]);
});
test('«what happens if I just enter from the end instead of the start?»: on every line he is led in, and where a letter is missing he is told', async () => {
  for (const [i, train] of [[0, false], [1, false], [2, true], [3, true], [4, true]]) {
    await comes(); const r = line(i), n = answers(r), id = ['line-0', 'line-1', 'line-2', 'line-3', 'five'][i]; await plays(g, r, 'in'); await g.run(.6);
    assert.deepEqual([r.reading.ready, r.reading.over, n() > 0], [train, false, !train], `${id}: ${train ? 'his train is there, and nothing whistles' : 'the buffer rattles'}`); assert.equal(g.offered(), `${id}-home`); assert.deepEqual(said(), []);
    if (train) { await plays(g, r, 'back'); assert.equal(g.offered(), `${id}-round-${i === 4 ? 1 : 0}`); await plays(g, r, i === 4 ? '1' : '0', 'on'); assert.equal(r.reading.word, ['', '', 'a', 'ba', 'b'][i]); assert.ok(r.reading.over && n() === 1); }
    else { await g.act(); assert.ok(await g.until(() => r.waiting && r.reading.ready, 5), 'and E runs him to the >'); const p = r.where({ start: true }); assert.ok(Math.hypot(g.hero.x - p.x, g.hero.z - p.z) < .05); await plays(g, r, 'on', ...i ? ['u'] : []); assert.ok(r.reading.over); assert.equal(r.reading.word, i ? 'a' : 'ba'); }
  }
});
test('a game left at its end starts again: E runs him back, the wagons go one after the other, and one press too many does not send him off', async () => {
  await comes({ signs: ['a*'], star: 'round' }); const r = line(3); await begins(r); await plays(g, r, '0', '0', '0', 'on'); assert.equal(r.wagons, 'bababa');
  const calls = []; for (let t = 0; t < 8 && !g.offered()?.endsWith('-home'); t += .1) { if (g.talking) { assert.ok(!g.offered()?.endsWith('-home'), 'nobody is sent home while she speaks'); calls.push(g.talking.text); await g.act(); } await g.run(.1); }
  assert.deepEqual([...new Set(calls)], W.signs['(ba)*']('ba')); assert.ok(r.reading.over && r.wagons === 'bababa', 'he still stands there'); assert.equal(g.offered(), 'line-3-home');
  let most = 0, last = 6; await g.act(); await g.until(() => { const n = r.wagons.length; assert.ok(n <= last); most = Math.max(most, last - n); last = n; return r.waiting; }, 5); assert.equal(r.wagons, ''); assert.deepEqual([r.reading.word, r.reading.ready, r.reading.over], ['', true, false]); await plays(g, r, '0', 'on'); assert.equal(r.reading.word, 'ba');
  /* and whoever walks off leaves nothing behind */
  await quiet(); await g.read(); g.stand(41, -20, 0); await g.run(1.5); assert.deepEqual([r.reading.ready, r.wagons, r.reading.word], [false, '', '']); await plays(g, r, '>', '0'); g.stand(41, -20, 0); await g.run(.4); assert.equal(r.wagons, '', 'nor in the middle of it');
});

/* ---------- What one sees and hears of it ---------- */
test('the train is read wagon by wagon from the engine on, in at most a second and a half. His own is read by the rule of the station, up to the first wagon that must not be there', () => {
  const rule = w => { const i = w.indexOf('ab'); return i < 0 ? -1 : i + 1; }, dt = 1 / 100;
  for (const [word, judged, last, whole] of [['', 0, 0, .5], ['', 1, .55, 1.05], ['a', 0, .1, .52], ['a', 1, .55, 1.05], ['aa', 0, .22, .64], ['aa', 1, .55, 1.05], ['aaaaa', 0, .58, 1], ['aaaaa', 1, .73, 1.23], ['a'.repeat(16), 0, .9, 1.32], ['a'.repeat(16), 1, 1.05, 1.55], ['ab', 1, .22, .82], ['aabb', 1, .34, .94]]) {
    const heard = [], tints = new Map(), m = motor(0, 0), b = m.body; let now = 0, n = 0;
    const game = { hero: b, sound: (what, o) => heard.push([now, what, o.gain ?? 1]), writing: ({ same }) => { const id = `${same} ${n++}`; return { remove() {}, draw() {}, tint: c => { if (/^placard/.test(id)) tints.set(id, [...tints.get(id) ?? [], c]); } }; } }, r = createRails(game, half(word || 'a*'), { judge: judged ? rule : undefined, fit: 90 }), world = { solids: [] }; guide(world, [r]); r.walk();
    const step = x => { drive(m, world, { x, z: 0 }, dt); now += dt; r.update(dt, now, { x: b.x, y: 0, z: b.z, moving: false }); }, end = r.net.nodes[r.net.end].x;
    while (b.x < end - 1.4) step(1); for (let i = 0; i < 100; i++) step(0); assert.equal(r.wagons, word); heard.length = 0; tints.clear(); while (!r.reads) step(1); const from = now; for (let i = 0; i < (whole + .03) * 100; i++) { assert.ok(r.reads || now - from > whole - .03, `«${word}» is still after ${now - from}, not ${whole}`); step(1); } assert.ok(!r.reads, `«${word}» is still after ${whole}`);
    const got = heard.filter(e => e[1] !== 'tile').map(([t, ...o]) => [t - from, ...o]), bad = judged ? rule(word) : -1, colours = [...tints.values()].map(l => l.join()), of = c => colours.filter(l => l === c).length; assert.deepEqual(got[0].slice(1), ['whistle', .5]);
    assert.equal(got.filter(e => /^[ab]$/.test(e[1])).map(e => e[1]).join(''), bad < 0 ? word : word.slice(0, bad)); assert.equal(got.some(e => e[1] === 'yes'), !!judged && bad < 0); assert.equal(got.some(e => e[1] === 'blame'), bad >= 0); assert.ok(Math.abs(got.at(-1)[0] - last) < .025, `«${word}»: ${got.at(-1)}`);
    if (!judged) assert.equal(of('#ffd21f,#ffffff'), word.length || 1, 'a yellow wave that leaves nothing'); else assert.deepEqual([of('#3fae58'), of('#f0412a')], [bad < 0 ? word.length || 1 : bad, +(bad >= 0)], 'green stays, and so does red. The train without wagons carries the ε, and that is read');
    /* he goes back: it is plain again, at once, but for the last one, which blinks, for it is the next to go. And whatever was still due is not heard */
    const all = heard.length; step(0); while (r.reading.over) step(-1); assert.ok([...tints.values()].every(l => ['#ffffff', '#ffd21f'].includes(l.at(-1)))); if (word) { const last = new Set(); for (let i = 0; i < 25; i++) { step(0); if (r.wagons === word) last.add([...tints.values()].filter(l => l.at(-1) === '#ffd21f').length); } assert.deepEqual([...last].sort(), [0, 1], `«${word}»: ${[...last]}`); } assert.ok(!r.reads); assert.ok(heard.slice(all).every(e => e[1] === 'tile'));
  }
});

test('on a*b* the a goes dark as the first b couples, in a third of a second and with the sound of a switch, and back past the disc of b it is bright again', async () => {
  await comes(); const r = line(4), heard = [], was = g.game.sound, near = (a, b) => Math.abs(a - b) < .04; g.game.sound = n => heard.push([g.time, n]); const of = n => heard.filter(e => e[1] === n), dark = () => [r.dark({ path: '0.0' }), r.dark({ disc: '0' }), r.dark({ path: '1.0' }), r.dark({ disc: '1' })];
  try {
    await plays(g, r, '>', '0', '0'); await g.run(1); assert.deepEqual([r.wagons, dark(), r.shades], ['aa', [0, 0, 0, 0], [0, 0, 0, 0]]); await plays(g, r, 'on'); if (!r.reading.over) await plays(g, r, 'on'); await plays(g, r, 'back'); assert.deepEqual(dark(), [0, 0, 0, 0], 'it goes by the word, not by his feet');
    heard.length = 0; await g.act(); let full = 0; await g.run(4, () => { const [a, d, b, e] = dark(), hit = of('couple').length; if (!hit) assert.equal(a, 0, 'not before the wagon is there'); assert.ok(a === d && !b && !e); if (a === 1) full ||= g.time; return !!full && !r.led; });
    assert.equal(of('couple').length, 1); assert.ok(near(full - of('couple')[0][0], .3), `${full - of('couple')[0][0]} s`); assert.deepEqual(of('junction').length, 1); assert.ok(near(of('junction')[0][0], of('couple')[0][0])); assert.deepEqual(r.shades, [3, 3, 0, 0]);
    await plays(g, r, '1'); assert.equal(of('junction').length, 1, 'only once'); await g.push(-1, 0, .2); assert.equal(r.reading.word, 'aa'); await g.run(.4); assert.deepEqual([dark(), r.shades], [[0, 0, 0, 0], [0, 0, 0, 0]]);
    await plays(g, r, 'on'); await plays(g, r, '1'); await g.run(.6); assert.equal(dark()[0], 1); g.stand(30, -18, 0); await g.run(1.4); assert.deepEqual(dark(), [0, 0, 0, 0], 'he has left: no train, no difference');
    /* on the others */
    const p = line(3); await plays(g, p, '>', '0', '0', 'on'); assert.deepEqual([p.reading.word, p.shades.some(Boolean)], ['baba', false], 'on (ba)* nothing ever goes dark'); heard.length = 0; const f = line(1); await plays(g, f, '>', 'on', 'u'); await g.run(.6); assert.deepEqual([f.dark({ path: '1' }), f.shades], [1, [0, 3, 3]], 'the one he has taken is not the one that is lost'); assert.equal(f.dark({ path: '0' }), 0); assert.equal(of('junction').length, 1);
    heard.length = 0; const s = line(0); await plays(g, s, '>', 'on'); await g.run(.6); assert.deepEqual([s.shades, of('junction').length], [[0, 0], 0], 'what hangs on the train is not lost');
  } finally { g.game.sound = was; }
});

/* ---------- What is said to it ---------- */
/** All that she says to these words, one after the other: every line is shown, and closed. */
const talks = (sign, words, owes = () => null) => { const ended = new Set(), done = new Set(); return words.map((w, i) => { const list = tells(sign, w, { ended: new Set(ended), said: done, owes: owes(i) }); ended.add(w); for (const l of list) done.add(l.key); return list.map(l => l.text); }); };
test('grandma says each sentence once: what the sign does, what is still to be done, and what is new', () => {
  const s = W.signs; assert.deepEqual(talks('ba', ['ba', 'ba', 'ba', 'ba']), [s.ba(), [W.twice], [], []]);
  assert.deepEqual(talks('a ∪ b', ['a', 'b', 'a', 'b']), [s['a ∪ b'](), [W.other('b')], [], []]); assert.deepEqual(talks('a ∪ b', ['b', 'b', 'b', 'a', 'a']), [s['a ∪ b'](), [W.same('b', 'a')], [], [W.other('a')], []]);
  const due = k => i => i < k ? 'straight' : null; assert.deepEqual(talks('a*', ['a', 'a', 'aa', '', 'aaa', 'a', 'aaaa', 'aaaaa'], due(3)), [[...s['a*']('a'), W.straight], [W.full], [], s['a*'](''), [W.more('aaa', 'a*')], [], [W.ever], []]);
  assert.deepEqual(talks('(ba)*', ['', '', '', 'ba', 'baba', 'baba', 'bababa'], i => i < 3 ? 'round' : null), [[...s['(ba)*'](''), W.round], [W.none], [], s['(ba)*']('ba'), [W.more('baba', '(ba)*')], [], [W.ever]]);
  /* what has not been said, because he was off again before she had begun, is said the next time */
  assert.deepEqual(tells('ba', 'ba', { ended: new Set(['ba']), said: new Set() }).map(l => l.text), s.ba()); assert.deepEqual(tells('a*', 'a', { ended: new Set(['a']), said: new Set(['with']), owes: 'straight' }).map(l => l.text), [W.straight]);
});
test('Lena names the train and never says «σωστά»: the first, the second, and the bba she waits for. One that must not come in, once', () => {
  const all = words => { const seen = { let: new Set(), not: new Set() }; return words.map(w => { const t = sees(w, seen); seen[/ab/.test(w) ? 'not' : 'let'].add(w); return t; }); }, bad = W.replies.extra('ab')[1], { first, second, also } = W.lets;
  assert.deepEqual(all(['', 'b', 'bb', 'a', 'ab', 'ab', 'aab', 'aa', '']), [first(''), second('b'), null, null, bad, null, bad, null, null]); assert.deepEqual(all(['b', '', 'bba', 'bba']), [first('b'), second(''), also('bba'), null]);
  assert.deepEqual(all(['bba', 'b', 'bb']), [first('bba'), also('b'), null]); assert.deepEqual(all(['ab', 'bb', 'bba']), [bad, first('bb'), also('bba')]);
  for (const w of ['', 'b', 'bba']) for (const f of [first, second, also]) assert.ok(!/σωστ|βγαίν/i.test(f(w)));
});
test('in the yard even the first explanation belongs to the train that just arrived', async () => {
  await comes({ signs: ['a*'] }); const r = line(0), n = answers(r); await begins(r); await plays(g, r, 'on'); assert.ok(await g.until(() => !!g.talking, 4)); assert.ok(!r.reads, 'first the train is read'); const text = g.talking.text; assert.equal(text, W.signs.ba()[0]); assert.deepEqual(g.mem.signs, ['a*', 'ba'], 'what he has done counted before');
  await plays(g, r, 'back'); await plays(g, r, 'on'); assert.equal(n(), 2);
  await g.run(1.2); assert.equal(g.talking?.text, text, 'the first explanation stays until it has been read'); await g.act(); assert.ok(await g.until(() => g.talking?.text === W.twice, 3)); await g.read();
  await comes({ signs: ['a*'] }); await begins(r); await plays(g, r, 'on'); assert.ok(await g.until(() => g.talking, 4));
  g.stand(30, -20, 0); assert.ok(await g.until(() => !g.talking, 20), 'far away it goes once there was time to read it');
  await begins(r); await plays(g, r, 'on'); assert.ok(await g.until(() => g.talking, 4)); assert.equal(g.talking.text, W.twice); await g.read();
  /* off with it before she has begun: nothing is said, and the next time it is */
  await comes({ signs: ['a*'] }); const f = line(1); await begins(f); await plays(g, f, 'on', 'u'); await plays(g, f, 'back'); await quiet(); assert.deepEqual(said(), []); await plays(g, f, 'on', 'd'); await quiet(); await g.read(); assert.deepEqual(said(), W.signs['a ∪ b']());
});
test('what is asked on the line of a* names the start, and its arrow stands there as long as there is a wagon. The round is asked at its disc', async () => {
  const over = o => { const p = line(2).where(o), { at } = g.goal; return !!at && Math.hypot(at.x - p.x, at.z - p.z) < .1; }, G = L.GOALS.wire, goal = () => g.run(2.4).then(() => g.goal.text);
  await comes(); const r = line(2); await begins(r); await plays(g, r, '0', 'on'); await quiet(); await g.read(); assert.equal(await goal(), G.straight.text); assert.ok(over({ start: true })); await plays(g, r, 'back'); assert.equal(await goal(), G.straight.text); assert.ok(over({ start: true }), 'open again, and still full'); await plays(g, r, 'on'); await quiet(); assert.ok(said().includes(W.full)); await g.read(); assert.ok(!g.mem.signs.length);
  await plays(g, r, 'home'); assert.equal(await goal(), G.straight.text); assert.ok(over({ end: true }), 'empty: to the end'); await plays(g, r, 'on'); assert.deepEqual(g.mem.signs, ['a*']);
  await comes(); await begins(r); await plays(g, r, 'on'); await quiet(); await g.read(); assert.equal(await goal(), G.round.text); assert.ok(over({ disc: '' })); await plays(g, r, 'on'); await g.read(); await plays(g, r, 'back'); assert.equal(await goal(), G.round.text); await plays(g, r, '0', 'on'); assert.deepEqual(g.mem.signs, ['a*']);
  /* whoever knows the signs is asked for nothing, and the line works for him too */
  await comes({ known: true }); await begins(r); await plays(g, r, '0', 'on'); await quiet(); assert.deepEqual(said(), W.signs['a*']('a')); await g.read(); assert.equal(await goal(), G.write.text); assert.ok(r.holds, 'the picture stays with the line'); await plays(g, r, 'back'); assert.equal(g.offered(), 'line-2-round-0');
});

/* ---------- Who stands where, and the telegraph ---------- */
test('while he sits at the telegraph nothing of his train is left, a sign more begins anew, and what cannot be read lies there dull', async () => {
  await comes({ signs: ['ba', 'a ∪ b', 'a*', '(ba)*'] }); const r = line(4), T = g.probe.P.telegraph, dull = () => { const { value } = r.group.children.find(o => o.material?.uniforms?.state).material.uniforms.state; return Math.max(...r.net.edges.map(e => value[e.i].x)); }; await plays(g, r, '>', '0'); assert.equal(r.wagons, 'a');
  g.stand(T.x, T.z, Math.PI); await g.run(.3); g.place.spots.find(s => s.id === 'telegraph').do(); await g.run(.4); const { probe } = g.probe.S.wire; assert.ok(probe.writing); assert.equal(r.reading, null); assert.equal(r.wagons, '');
  for (const s of 'xx') { void s; probe.erase(); } probe.type('∪'); await g.run(.3); assert.equal(dull(), 0, 'as long as he writes it is only not finished'); g.game.keys = () => {}; g.probe.S.wire.stop(); await g.run(1.5); assert.equal(r.reading, null); assert.ok(dull() > .6); g.stand(...(p => [p.x, p.z])(r.where({ start: true })), 0); await g.run(1); assert.ok(!r.on && !g.offered()?.startsWith('five'), 'and there is no E'); await g.read();
});
test('whoever watches stands beside the end, away from the train, and Lena has room at the telegraph however many branches he writes', async () => {
  const { closest } = await import('../src/courses/k25/land/track.js'), { free } = await import('../src/people/steer.js');
  const ground = () => ({ ...g.place.world, solids: g.place.world.solids.filter(s => s.tag !== 'actor'), grid: null });
  for (const text of ['a', 'a∪b', 'a∪b∪a', 'a∪b∪a∪b', 'a∪b∪a∪b∪a', 'a∪b∪a∪b∪a∪b∪a∪b', 'a*∪b*∪a*∪b*', 'a*b*']) {
    await g.back({ mem: mem({ signs: ['ba', 'a ∪ b', 'a*', '(ba)*'], board: { text, n: text.length } }) }); const r = line(4), T = g.probe.P.telegraph, { lena, granny } = g.probe.WHO; g.stand(T.x, T.z, Math.PI); r.train('ab'); await g.run(2); await g.read(); await g.run(3);
    for (const who of [lena, granny]) { assert.ok(free(ground(), who.x, who.z, who.r, 1, who.tall), `${text}: ${who.name} stands in something at ${who.x.toFixed(1)}, ${who.z.toFixed(1)}`); assert.ok(Math.hypot(who.x - T.x, who.z - T.z) > .9); } assert.ok(Math.hypot(lena.x - g.probe.P.lena.wire.x, lena.z - g.probe.P.lena.wire.z) < .2);
    r.walk(); await plays(g, r, '>'); await g.run(9); const e = r.where({ end: true }), p = r.net.page(lena.x, lena.z), q = r.net.page(e.x, e.z); assert.ok(p.x > q.x && p.y > q.y + .8, `${text}: she stands at ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, the end is at ${q.x.toFixed(1)}`); assert.ok(Math.min(...r.net.edges.map(k => closest(k.pts, p.x, p.y).d)) > .9); assert.ok(free(ground(), lena.x, lena.z, lena.r, 1, lena.tall)); assert.ok(Math.hypot(lena.x - granny.x, lena.z - granny.z) > .8);
  }
});

test('the goal keeps the missing round through the approach and the return to the start', async () => {
  await comes({ star: 'straight' }); const r = line(2); await begins(r);
  await plays(g, r, 'on'); await g.run(1); await g.read();
  assert.ok(await g.until(() => g.offered()?.endsWith('-home'), 12)); await g.act();
  await g.run(.4); assert.ok(r.led); assert.equal(g.probe.S.wire.goal({}).text, L.GOALS.wire.round.text);
});

test('seven rounds fit on the toy track with the engine and all fourteen wagons', async () => {
  await comes(); const r = line(3); await begins(r);
  await plays(g, r, ...rounds(7)); await g.run(1);
  assert.equal(r.wagons, 'ba'.repeat(7));
  const train = r.group.children[0].children.filter(o => o.isGroup && o.position.z < -1 && o.position.y > .1 && o.position.y < .2);
  assert.equal(train.filter(o => o.visible && o.position.x >= -.1 && o.position.x <= r.net.box.x1 + 1).length, 15);
});

test('the speaker fits in the shot with the train at the end of ba', async () => {
  const { Vector3 } = await import('three');
  await comes(); const r = line(0); await begins(r); await plays(g, r, 'on');
  const e = r.where({ end: true }); g.probe.WHO.granny.place(e.x + 3.8, e.z + 3.8, 0, 1); g.stand(g.hero.x, g.hero.z, Math.PI);
  assert.ok(await g.until(() => !!g.talking, 4));
  const a = g.probe.WHO.granny;
  for (const y of [0, a.tall]) {
    const v = new Vector3(a.x, a.y + y, a.z).project(g.game.view.camera);
    assert.ok(Math.max(Math.abs(v.x), Math.abs(v.y)) < .95, [v.x, v.y]);
  }
});
