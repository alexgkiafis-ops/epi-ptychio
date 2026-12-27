/* The Κάμπος as one plays it, in the real place and without a browser (test/kit/place.js): what is said, and what the goal says, one after the other, and how the small lines take his feet.
   Try leaving before the result, during the explanation and while a finished machine is running. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { PITCH } from '../src/engine/camera.js';
import { enter, ribbon } from './kit/place.js';
import { plays, rounds } from './kit/small.js';
import { YARD } from '../src/courses/k25/plain/wire.js';

const { ENDS } = await import('../src/courses/k25/sofar.js'), plain = await import('../src/courses/k25/plain/index.js'), L = await import('../src/courses/k25/plain/lines.js'), { ASKED, TRAINS, WHOLE, before, goes, lets } = await import('../src/courses/k25/plain/play.js'), { LETTERS, MAST } = await import('../src/courses/k25/plain/train.js');
const words = lines => (Array.isArray(lines) ? lines : [lines]).map(l => Array.isArray(l) ? l.at(-1) : l.text ?? l), has = (g, line) => g.said.some(([, text]) => text === line);
const g = await enter(plain, { name: 'k25/plain', mem: {}, from: 'coast' });
/** Everything the goal has said from now on, in its order. */
const goals = () => { const all = []; g.watch = () => { const t = g.goal?.text; if (t && all.at(-1) !== t) all.push(t); }; return all; };
/** He walks to somebody of this place, or to the train, looks there and presses E. */
const use = async id => {
  const at = () => (id !== 'driver' && g.probe.WHO[id]) || g.place.spots.find(s => s.id === id), there = () => { g.face(at()); return g.offered() === id; };
  await g.go(at().x, at().z, { near: 1.1 }); await g.read(); assert.ok(await g.until(there, 20), `E is for ${id} there, not for ${g.offered()}: he ${g.hero.x.toFixed(1)}, ${g.hero.z.toFixed(1)}, ${id} ${at().x.toFixed(1)}, ${at().z.toFixed(1)}`); await g.act(); await g.run(.3);
};

test('from the bridge to Lena: to the station for the train, then he sees it stand there, then he asks. And no goal comes twice', async () => {
  const all = goals(); await g.run(1); await g.go(40, 54, { near: 1 }); await g.run(1); await g.read();
  for (const line of words(L.ROAD.bridge)) assert.ok(has(g, line), line);
  await g.go(40, 9, { near: 1 }); await g.run(.5); assert.ok(g.mem.seen); await g.read(); await g.run(2.4); for (const line of words(L.ROAD.seen)) assert.ok(has(g, line), line); assert.deepEqual(all, [L.GOALS.road.go.text, L.GOALS.road.ask.text]);
  await use('lena'); assert.equal(g.mem.lena, 1); await g.read(); await g.run(2.4); assert.deepEqual(all, [L.GOALS.road.go.text, L.GOALS.road.ask.text, L.GOALS.entry.go.text]);
});

test('from whatever side he comes he sees it before anybody tells him: at the train, at the signal, at the cart', async () => {
  for (const [x, z] of [[-8, 9], [10, 13], [24, 16], [52, 14.6], [8, -5]]) { await g.back({ mem: { met: true } }); g.stand(x, z, 0); await g.run(.6); assert.equal(g.said[0]?.[1], L.ROAD.seen[0][1], `${x}, ${z}`); await g.read(); await g.run(.3); assert.ok(g.mem.seen); }
  await g.back({ mem: { met: true } }); await g.run(.5); assert.ok(!g.mem.seen && !g.said.length, 'whoever comes back before that finds the station before him'); assert.equal(g.goal.text, L.GOALS.road.go.text);
});

test('whoever hears from the driver or from the signal that it is red is sent to ask why it stays red, and no longer why the train does not come in', async () => {
  for (const who of ['driver', 'signal']) {
    await g.back({ mem: { met: true, seen: true } }); g.stand(31, 8.4, 0, 1.2); await g.run(1); assert.equal(g.goal.text, L.GOALS.road.ask.text);
    await use(who); await g.read(); await g.run(2.5); assert.ok(has(g, who === 'driver' ? L.ROAD.early.driver : L.LOOKS.signal)); assert.equal(g.goal.text, L.GOALS.road.red.text, who); assert.ok(g.goal.want && g.goal.why && g.goal.at, 'and the arrow is still over Lena');
    const m = structuredClone(g.mem); await g.leave(); await g.back({ mem: m }); await g.run(.5); assert.equal(g.goal.text, L.GOALS.road.red.text, 'also when he comes back'); await use('lena'); await g.read(); await g.run(1); assert.equal(g.goal.text, L.GOALS.entry.go.text);
  }
});

test('whoever has laid an arrow before there were small trains is not sent to the lever, and what he starts again he does not answer again', async () => {
  const half = { up: [], moves: [['p0', 'b', 'p0']], finals: [], names: {} };
  await g.back({ mem: { ...before('entry'), entry: { n: 3, text: JSON.stringify(half) } } }); g.stand(8, -9, 0); await g.run(1.5); await g.read(); assert.equal(g.mem.judged, 5); assert.match(g.goal.text, /^Πιάσε το βέλος a/);
  for (const [m, t] of [[before('entry'), L.GOALS.entry.go.text], [before('wire'), L.GOALS.wire.go.text]]) { await g.back({ mem: m }); await g.run(.4); if (g.talking) { assert.ok(g.goal?.text); await g.read(); } assert.equal(g.goal?.text, t, 'the goal follows the introduction'); }
  await g.back({ mem: { ...before('entry'), entry: { n: 3, text: JSON.stringify(half) } } });
  g.place.restart(); await g.leave(); await g.back(); g.stand(8, -9, 0); await g.run(1); await g.read(); assert.equal(g.mem.judged, 5); assert.equal(g.goal.text, L.GOALS.entry.stand.text);
});

test('at the signal the question, the goal, the wagon, the button, the arrow in his beak and the answer speak of one letter, wherever he stands and however often he is wrong', async () => {
  await g.back({ mem: { ...before('entry'), judged: 5 } }); const D = g.probe.things.entry, wagons = [], { passes } = D, call = v => typeof v === 'function' ? v() : v, at = q => { const { x, y } = D.plan.state(q); return D.plan.world(x, y); };
  D.passes = l => { wagons.push(l); return passes(l); };
  const id = name => D.find(L.CIRCLES[name]), asks = () => g.panel?.children[0].textContent ?? null, offer = () => { const s = g.here(); return s?.floor ? s : null; }, onto = async q => { const { x, z } = at(q); g.stand(x, z, 0); await g.run(.7); }, button = () => call(offer()?.verb ?? null), live = () => [...new Set(D.spots.filter(s => s.when?.()).map(s => call(s.title)))];   /* live: all that the drawing would answer now, wherever he went */
  await onto('p0'); await g.run(1); await g.read(); await onto('p0'); await g.read(); await g.run(.5); await g.read();
  for (const [from, l] of ASKED) {
    const Q = L.ENTRY.arrows[`${from} ${l}`], q = id(from), right = goes(from, l), fresh = !id(right), { x, z } = at(q); await g.run(1); await g.read();
    /** Whatever he sees and hears at this moment is about this letter. */
    const one = what => { assert.equal(asks(), Q.asks, what); assert.equal(wagons.at(-1), l, `${what}: the wagon`); const { held } = D; if (held) assert.deepEqual(held, { from: q, letter: l }, what); else { assert.match(g.goal.text, new RegExp(`βέλος ${l},`), what); assert.deepEqual(live(), [`Βέλος ${l} · ${L.CIRCLES[from]}`], what); } };
    for (let i = 0; i < 24; i++) {   /* all over the circle, looking everywhere */
      const a = i * 2.4, r = D.plan.r * .93 * Math.sqrt((i + .5) / 24); g.stand(x + Math.sin(a) * r, z + Math.cos(a) * r, a * 1.7); await g.run(.12); const s = offer();
      assert.ok(s, `${from} ${l}: nothing to press at ${(Math.sin(a) * r).toFixed(1)}, ${(Math.cos(a) * r).toFixed(1)} of its middle`); assert.equal(`${call(s.verb)} ${call(s.title)}`, `Πιάσε Βέλος ${l} · ${L.CIRCLES[from]}`); one('before he takes it');
    }
    for (const other of D.laid) if (other !== q) { await onto(other); assert.equal(button(), null, `nothing is taken from ${D.words(other)} while ${from} ${l} is asked for`); }
    /* wrong three times: first the ones that have a sentence of their own, one after the other */
    const no = Object.keys(Q.no); await onto(q); await g.act(); one('he has taken it');
    for (let n = 1; n <= 3; n++) {
      const k = no[(n - 1) % no.length]; await onto(k === 'fresh' ? D.down[0] : id(k)); assert.match(button(), /^Βάλε το/); g.said.length = 0; await g.act(); await g.run(2.4); await g.read(); await g.run(.4);
      assert.deepEqual(g.said.slice(0, 1), [[{ lena: 'Λένα', granny: 'Γιαγιά' }[Q.no[k][0]], Q.no[k][1]]], `the answer is about ${from} ${l}`); one(`wrong ${n}`); assert.ok(D.held, 'and the arrow is in his beak again');
    }
    assert.equal(g.said.at(-1)[1], fresh ? L.ENTRY.fresh : L.ENTRY.together(L.CIRCLES[right])); assert.equal(g.goal.text, L.GOALS.entry.lay('', fresh ? 'fresh' : right).text, 'the goal says it too');
    /* she has said where it goes: there is no button for anywhere else, and the arrow of the goal stands there */
    for (const c of [...D.laid, ...D.down]) { await onto(c); assert.equal(!!button(), fresh ? D.down.includes(c) : c === id(right), `${from} ${l} on ${D.words(c)}`); } const to = at(fresh ? D.down[0] : id(right)); assert.ok(Math.hypot(g.goal.at.x - to.x, g.goal.at.z - to.z) < .1);
    await onto(fresh ? D.down[0] : id(right)); g.said.length = 0; await g.act(); await g.run(2.4); await g.read(); assert.deepEqual(g.said[0], ['Λένα', Q.yes[0][1]]); assert.ok(D.machine.moves.some(m => m[0] === q && m[1] === l && m[2] === id(right)), 'and there it lies');
  }
  D.passes = passes; await g.run(2); await g.read(); assert.equal(D.missing.length, 0); assert.match(g.goal.text, /^Κάνε διπλό/); assert.ok(!live().some(t => t.startsWith('Βέλος')), 'what is right stays');
});

test('while the picture shows the train that stands there he does not run on blindly, also with the key held down, and then he goes on', async () => {
  await g.back({ mem: { met: true } }); g.stand(40, 22, Math.PI); let at = null; await g.push(0, -1, 4); assert.equal(g.talking?.text, L.ROAD.seen[0][1]); at = g.hero.z; assert.ok(at > 14.5, `he stands before the station, at ${at.toFixed(1)}`);
  await g.read(); await g.run(.3); await g.push(0, -1, 1); assert.ok(g.hero.z < at - 2, 'and now he walks again'); assert.ok(g.mem.seen);
});

/** The pictures the small train is made of, from the left, as they stand now. */
const rolling = () => { const all = []; g.place.scene.traverse(o => { if (o.name === 'pass') for (const w of o.children) if (w.visible && w.scale.x > 1) all.push(+w.position.x.toFixed(2)); }); return all.sort((a, b) => a - b); };
test('what Lena says of a small train is seen: it stands clear of the board again before she speaks, also when it was sent back', async () => {
  await g.back({ mem: { ...before('entry') } }); g.stand(8, -9, 0); await g.run(1); await g.read(); const { lever } = g.probe.P, small = () => g.probe.S.entry.probe.small; g.stand(lever.x, lever.z, 0); assert.ok(await g.until(() => { if (g.talking) void g.read(1); return small()?.asking; }, 40)); await g.run(.6);
  const there = rolling(); assert.ok(there.length >= 4); g.said.length = 0; void g.probe.S.entry.probe.answers(false); assert.ok(await g.until(() => has(g, L.ENTRY.judge.wrong.bba), 20)); assert.deepEqual(rolling(), there);
  await g.read(); assert.ok(await g.until(() => small()?.asking, 10), 'and the same one is asked about again');
});

test('whoever leaves by the menu in the middle of something finds it as if it had not begun: nobody goes on with what he did not see, and no train is in the station that stands outside', async () => {
  const lines = [...Object.values(L.ENTRY.judge.wrong), L.ENTRY.judge.letters, L.ENTRY.judge.over, ...words(L.WIRE.call), ...words(L.ENTRY.comes).slice(1)], again = async (what, secs) => { const m = structuredClone(g.mem); await g.leave(); await g.run(.4); g.said.length = 0; await g.back(); await g.run(3); const { room, S } = g.probe; assert.deepEqual(g.mem.judged, m.judged, `${what} ${secs}`); assert.deepEqual(g.said.map(s => s[1]).filter(l => lines.includes(l)), [], `${what}, left after ${secs} s`); assert.equal(!!g.mem.entered, room.train.at === 'platform' && !room.train.moving, `${what}, left after ${secs} s: ${room.train.at}`);   /* all of his drawing lies there, so it comes in once more */
    assert.equal(S.entry.probe.small, null); assert.ok(g.goal?.text); };
  for (const secs of [.3, 3, 6, 9]) { await g.leave(); await g.back({ mem: { ...before('entry'), entry: { n: 7, text: WHOLE.entry } } }); g.stand(8.4, -10, 0); assert.ok(await g.until(() => g.probe.room.train.at === 'platform', 20)); await g.run(secs); assert.ok(!g.mem.entered, 'it is still on its way'); await again('the train comes in', secs); }
  for (const secs of [.2, .9]) for (const wrong of [false, true]) {
    await g.leave(); await g.back({ mem: { ...before('entry'), judged: 1 } }); const { lever } = g.probe.P, probe = g.probe.S.entry.probe; g.stand(lever.x, lever.z, 0); await g.run(secs); assert.ok(probe.small); if (wrong) { assert.ok(await g.until(() => probe.small?.asking, 30)); await g.run(.6); void probe.answers(true); await g.run(secs); } await again(wrong ? 'a wrong answer' : 'a small train comes', secs);
  }
  await g.leave();
});

test('the train has come in: the goal sends him to the telegraph even during the explanation', async () => {
  for (const [x, z] of [[8.4, -10], [14, -5], [20.4, -2]]) {
    const all = goals(); await g.back({ mem: { ...before('entry'), entry: { n: 7, text: WHOLE.entry } } }); g.stand(x, z, 0);
    assert.ok(await g.until(() => !!g.mem.entered, 40), 'it comes in'); await g.run(.5); assert.equal(g.goal?.text, L.GOALS.wire.go.text);
    await g.run(1); await g.read(60); await g.run(2); await g.read(20);
    for (const line of words(L.WIRE.call)) assert.ok(has(g, line), `from ${x}, ${z}: «${line}» of ${g.said.map(s => s.join(': ')).join(' | ')}`);
    assert.match(all.at(-1), /τηλέγραφο/);
  }
  for (const [mem, again] of [[{ ...before('wire') }, true], [{ ...before('wire'), lena: 2 }, false]]) { await g.back({ mem }); await g.run(3); await g.read(); assert.ok(!has(g, words(L.WIRE.call)[0]), 'old visits owe nothing'); await g.run(2); assert.match(g.goal.text, again ? /τηλέγραφο/ : /ταμπέλα a\*/); }
});

test('the four small lines: first the one with a*, which counts when he has gone round and straight, whichever comes first, and what each gives stands under its board', async () => {
  for (const order of [['a', ''], ['', 'aa']]) {
    await g.back({ mem: { ...before('wire'), lena: 2 } }); g.stand(26, -20, 0); await g.run(3); assert.equal(g.goal.text, L.GOALS.wire.star.text); const { yard } = g.probe.S.wire.probe, W = L.WIRE;
    const passes = async (i, w) => { const r = yard[i]; g.said.length = 0; await plays(g, r, '>', ...i > 1 ? rounds(i === 3 ? w.length / 2 : w.length) : i ? ['on', w === 'a' ? 'u' : 'd'] : [], ...i === 1 ? [] : ['on', 'on', 'on'].slice(0, w ? 1 : 2)); assert.ok(r.reading.over); assert.equal(r.reading.word, w); assert.ok(await g.until(() => !!g.talking, 12), `${w}: she says something`); await g.read(); await g.run(2.4); };
    await passes(2, order[0]); assert.ok(!g.mem.signs?.length, 'half of it does not count'); assert.equal(g.said.at(-1)[1], order[0] ? W.straight : W.round); { const p = yard[2].where({ start: true }); g.stand(p.x, p.z, 0); await g.run(2.4); assert.equal(g.goal.text, L.GOALS.wire[order[0] ? 'straight' : 'round'].text); } assert.equal(yard[2].given, null);
    await passes(2, order[1]); assert.deepEqual(g.mem.signs, ['a*']); assert.equal(yard[2].given, W.gives['a*']); assert.equal(g.goal.text, L.GOALS.wire.try(3).text, 'he still stands at its end, and what is asked now is not this one'); g.stand(30, -20, 0); await g.run(2.4); assert.equal(g.goal.text, L.GOALS.wire.try(3).text);
    if (order[0]) { await passes(0, 'ba'); await passes(1, 'b'); g.stand(30, -20, 0); await g.run(2.4); assert.equal(g.goal.text, L.GOALS.wire.try(1).text); await passes(3, ''); assert.equal(g.mem.signs.length, 3); await passes(3, 'baba'); assert.equal(g.mem.signs.length, 4); g.stand(30, -20, 0); await g.run(2.4); assert.equal(g.goal.text, L.GOALS.wire.write.text); const m = structuredClone(g.mem); await g.leave(); await g.back({ mem: m }); assert.deepEqual(yard.map(r => r.given), Object.values(W.gives).toSorted((a, b) => yard.findIndex(r => W.gives[r.words.replace('∪', ' ∪ ').replace(/ +/g, ' ').trim()] === a) - yard.findIndex(r => W.gives[r.words.replace('∪', ' ∪ ').replace(/ +/g, ' ').trim()] === b))); }
  }
});

test('the paper of Lena is for whoever wants it: put away it holds up nothing, and it is there again', async () => {
  await g.back({ mem: { ...before('wire'), sent: true } }); await g.run(2); await g.read();
  for (const written of [false, true]) {
    await use('lena'); await g.read(); assert.ok(await g.until(() => !!g.sheet, 20), 'the sheet lies there'); g.sheet[written ? 'done' : 'leave'](); await g.run(1); await g.read(); await g.run(1);
    assert.equal(g.sheet, null); assert.equal(!!g.mem.sheets?.lena, written);
  }
});

test('he gets on the train without a paper, and it brings him to the switch', async () => {
  await g.back({ mem: { ...before('switch'), sheets: {}, unloaded: true } }); await g.run(2); await g.read(); await use('train');
  assert.ok(await g.until(() => !!g.probe.bench.on, 10), `he sits: ${g.said.at(-1)}`); await g.read(); assert.ok(await g.until(() => g.offered() === 'whistle', 10)); await g.act();
  assert.ok(await g.until(() => g.probe.room.train.at === 'switch' && !g.probe.room.train.moving, 60)); await g.run(.1);
  assert.ok(g.mem.atSwitch); assert.equal(g.talking?.text, L.SWITCH.stops.parts.junction); assert.equal(g.goal, null); await g.read(); await g.push(0, 1, 1); assert.equal(g.probe.bench.on, null, 'he has got off');
  const { train } = g.probe.room, door = train.door(); assert.equal(train.at, 'switch'); assert.ok(Math.hypot(g.hero.x - door.x, g.hero.z - door.z) < 4, `he stands at its door: he ${g.hero.x.toFixed(1)}, ${g.hero.z.toFixed(1)}, the door ${door.x.toFixed(1)}, ${door.z.toFixed(1)}`);
});

/* From here on people have gone home for good, and are not there any more for another test. */
test('on every other drawing of the region E does what the goal asks and nothing else: what he has done right stays', async () => {
  const call = v => typeof v === 'function' ? v() : v, TURN = 'Γύρνα το ανάποδα · Βέλος', ONE = 'Κάνε τον διπλό · Κύκλος', OFF = 'Κάνε τον μονό · Κύκλος', { clear, cargo, mess } = L.CIRCLES, turned = [['clear', 'a', 'cargo'], ['cargo', 'b', 'mess']];
  const entry = finals => ({ ...before('entry'), entry: { n: 7, text: JSON.stringify({ ...JSON.parse(WHOLE.entry), finals }) } }), exit = o => ({ ...before('exit'), red: true, copied: true, exit: { n: 3, text: JSON.stringify(o) } }), lamp = finals => ({ ...before('switch'), atSwitch: true, mountain: { n: 1, text: JSON.stringify({ moves: [], finals }) } });
  const round = { turned, away: ['mess'], begun: true };
  for (const [mem, key, at, goal, offers] of [
    [entry([]), 'entry', [14, -9], /^Κάνε διπλό έναν/, [clear, cargo, mess].map(q => `${ONE} ${q}`)], [entry(['p0']), 'entry', [14, -9], /^Κάνε διπλό και τον άλλον/, [cargo, mess].map(q => `${ONE} ${q}`)],
    [exit({}), 'exit', [6, 19], /^Γύρνα ανάποδα ένα/, [`${TURN} a · ${clear} → ${cargo}`, `${TURN} b · ${cargo} → ${mess}`]], [exit({ turned: turned.slice(0, 1) }), 'exit', [6, 19], /^Γύρνα ανάποδα και το άλλο/, [`${TURN} b · ${cargo} → ${mess}`]],
    [exit({ turned: turned.slice(1) }), 'exit', [6, 19], /^Γύρνα ανάποδα και το άλλο/, [`${TURN} a · ${clear} → ${cargo}`]], [exit({ turned }), 'exit', [6, 19], new RegExp(`^Βγάλε τον κύκλο «${mess}»`), [`Βγάλε τον κύκλο · ${mess}`]],
    [exit({ turned, away: ['mess'] }), 'exit', [6, 19], /^Βάλε έναν καινούργιο κύκλο/, ['Βάλε καινούργιο κύκλο · με το >']], [exit({ ...round, laid: [null, null] }), 'exit', [6, 19], /^Βάλε ένα βέλος ε/, ['Πιάσε · Βέλος ε', 'Πιάσε · Βέλος ε']],
    [exit({ ...round, laid: ['clear', null] }), 'exit', [6, 19], /^Βάλε και το άλλο βέλος ε/, ['Πιάσε · Βέλος ε']], [exit({ ...round, laid: ['clear', 'cargo'] }), 'exit', [6, 19], /^Άφησε διπλό μόνο/, [clear, cargo].map(q => `${OFF} ${q}`)],
    [lamp([]), 'mountain', [-55, 18], /^Κάνε διπλό έναν/, 3], [lamp(['engine']), 'mountain', [-55, 18], /^Κάνε διπλό και τον άλλον/, 2]
  ]) {
    await g.back({ mem }); g.stand(...at, 0); await g.run(2.5); await g.read(60); await g.run(1.5); await g.read(60);
    const D = g.probe.things[key], found = new Set(), title = new Map(); assert.match(g.goal.text, goal);
    for (const { x, z } of D.spots.filter(s => s.floor && !s.ground).map(s => ({ x: s.x, z: s.z }))) { g.stand(x, z, 0); await g.run(.1); for (const s of D.spots) if (s.floor && s.when()) { found.add(s); title.set(s, `${call(s.verb)} · ${call(s.title)}`); } }   /* on each of its places, all that would answer there */
    const says = [...found].map(s => title.get(s)).sort(); if (typeof offers === 'number') { assert.equal(says.length, offers, says.join(' | ')); assert.ok(says.every(s => s.startsWith(ONE)), says.join(' | ')); } else assert.deepEqual(says, [...offers].sort(), g.goal.text);
  }
});

/* From here on each enters a place of its own, on every screen: the sheet of the exam (test/kit/place.js) belongs to whoever has entered last. */
/** Is that box anywhere in the picture as the lens stands now? */
const inside = (s, [x0, x1, y0, y1, z0, z1]) => { const v = new Vector3(), { camera } = s.game.view; for (let i = 0; i <= 12; i++) for (const y of [y0, (y0 + y1) / 2, y1]) for (const z of [z0, z1]) { v.set(x0 + (x1 - x0) * i / 12, y, z).project(camera); if (v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1) return true; } return false; };
const TRAIN = [-2.2, 22.2, 1, 4.4, 2.7, 5.3], GIVES = /κόκκινο|στέκεται|δεν μπαίνει|σήμα/i;

test('what he has written can be walked like the other lines, Lena sees a train that must not come in, and while he writes nobody walks there (the user, 26/12/2026: «the a*b* is not working»)', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), signs = ['ba', 'a ∪ b', 'a*', '(ba)*'], at = async text => { await g.back({ mem: { ...before('wire'), lena: 2, signs, board: { n: text.length, text } } }); await g.run(.6); await g.read(); g.said.length = 0; return g.probe.S.wire.probe.five; };
  const walks = async (five, ...plan) => { await plays(g, five, '>', ...plan, 'on'); await g.run(5); return five.reading.word; };
  const bad = L.WIRE.replies.extra('ab')[1];
  let five = await at('a*b*'); assert.equal(await walks(five, '0', '1', '1'), 'abb'); assert.ok(has(g, bad), 'Lena says what is wrong with it'); await g.read();
  five = await at('a*b*'); assert.equal(await walks(five, '1', '1'), 'bb'); assert.ok(!has(g, bad), 'a train that may come in is no mistake');
  five = await at('b*a*'); assert.equal(await walks(five, '0', '0', '1'), 'bba'); assert.ok(!has(g, bad));
  for (const text of ['', 'a*(b', '*']) { five = await at(text); assert.equal(five.reading, null, `«${text}» cannot be read, and not be walked`); }
});
test('on the small lines nobody walks beside him: grandma stands at the side while he turns round there, also when he only plays with them, and joins him again when he is off (the user, 26/12/2026)', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } });
  for (const mem of [{ ...before('wire'), lena: 2, known: true }, { ...before('hour') }]) {
    await g.back({ mem }); g.stand(30, -7.5, 0); await g.run(3); await g.read(); const { yard } = g.probe.S.wire.probe, granny = g.probe.WHO.granny;
    for (const r of [yard[2], yard[3], yard[1]]) {
      const { x0, x1 } = r.box, z = r.where({ start: true }).z; g.stand(x0 + 1.2, z, Math.PI / 2); await g.run(1.6);
      let least = 9; for (const to of [x1 - 1.6, x0 + 1.2, x1 - 1.6, (x0 + x1) / 2]) { const from = g.hero.x; for (let i = 0; i < 40 && Math.abs(g.hero.x - to) > .3; i++) { await g.push(Math.sign(to - from), 0, .1); least = Math.min(least, Math.hypot(granny.x - g.hero.x, granny.z - g.hero.z)); assert.ok(Math.abs(granny.z - z) > .85 || granny.x < x0 - .3 || granny.x > x1 + .3, `she stands on it, at ${granny.x.toFixed(1)}, ${granny.z.toFixed(1)}`); } }
      assert.ok(least > .7, `she was ${least.toFixed(2)} m from him`);
    }
    g.stand(30, -19.6, 0); await g.run(.5); await g.read(); await g.run(4); assert.ok(Math.hypot(granny.x - g.hero.x, granny.z - g.hero.z) < 3.2, `and then she is with him again: ${granny.x.toFixed(1)}, ${granny.z.toFixed(1)}`);
  }
});

test('before he has got to the station nobody knows that the train has a problem: no goal, no line, no picture (the user, 26/12/2026)', async () => {
  for (const size of [[1280, 720], [844, 390], [390, 844]]) for (const mem of [{}, { met: true }]) {
    const s = await enter(plain, { name: 'k25/plain', mem: structuredClone(mem), from: 'coast', size }), wants = new Set(); s.watch = () => { if (s.goal) for (const t of [s.goal.text, s.goal.want, s.goal.why]) wants.add(t); };
    await s.run(.6); await s.go(40, 54, { near: 1 });
    if (!mem.met) { assert.ok(await s.until(() => !!s.talking, 6), 'she speaks beyond the bridge'); assert.equal(s.talking.text, words(L.ROAD.bridge)[0]); await s.run(2); assert.ok(!inside(s, TRAIN), `${size.join(' × ')}: the train is in the picture of the Mountain`); const { mountain, tower } = s.probe.P, v = new Vector3(), at = p => v.set(p.x, p.y, p.z).project(s.game.view.camera).x, m = at(mountain), t = at(tower); assert.ok(Math.abs(m) < .95 && Math.abs(t) < .95 && t < m, `${size.join(' × ')}: the Mountain at ${m.toFixed(2)}, the Tower at ${t.toFixed(2)}`); }
    await s.read(); await s.go(40, 34, { near: 1 }); await s.run(1.5); { const w = s.probe.WHO.granny; await s.until(() => Math.hypot(w.x - s.hero.x, w.z - s.hero.z) < 1.6, 6); s.place.spots.find(o => o.id === 'granny').do(); await s.read(); assert.ok(has(s, L.IDLE.road)); }
    assert.ok(!s.mem.seen); assert.deepEqual([...wants], [L.GOALS.road.go.text, L.GOALS.road.go.want, L.GOALS.road.go.why]); assert.ok(s.goal.at && Math.hypot(s.goal.at.x - s.probe.WHO.lena.x, s.goal.at.z - s.probe.WHO.lena.z) > 8, 'the arrow is over the platform and over nobody');
    for (const t of [...wants, ...s.said.map(l => l[1])]) assert.ok(!GIVES.test(t), t);
    await s.leave();
  }
});

test('he is the signal himself for five small trains: what he says happens, a wrong answer is said and the same train comes again, and whoever goes away finds it waiting', async () => {
  assert.deepEqual(TRAINS.map(lets), [true, false, true, true, false]); const J = L.ENTRY.judge;
  for (const size of [[1280, 720], [844, 390], [390, 844]]) {
    const s = await enter(plain, { name: 'k25/plain', mem: before('entry'), from: 'k25', size }), D = s.probe.things.entry, P = s.probe.P.lever, { probe } = s.probe.S.entry, v = new Vector3(), { camera } = s.game.view, press = name => s.panel?.children.find(b => b.children?.[1]?.textContent === name || b.lastChild?.innerHTML === name) ?? null;
    const button = name => { const b = press(name); return b && !b.disabled ? b : null; }, seen = (what, x, y, z) => { v.set(x, y, z).project(camera); assert.ok(v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, `${size.join(' × ')}: ${what} is not in the picture (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`); }, asks = async () => { for (let k = 0; k < 90; k++) { if (button(J.yes) || button(J.no)) return true; if (s.talking) await s.read(); await s.run(.3); } return false; };
    s.stand(8, -12.6, 0); await s.run(1.5); await s.read(60); await s.run(1); await s.read(); for (const [, line] of L.ENTRY.hello) assert.ok(has(s, line), line);
    assert.equal(s.goal.text, L.GOALS.entry.lever.text); assert.ok(Math.hypot(s.goal.at.x - P.x, s.goal.at.z - P.z) < .1); s.stand(P.x, P.z, 0);
    for (const [i, w] of TRAINS.entries()) {
      const right = lets(w) ? J.yes : J.no, other = lets(w) ? J.no : J.yes, times = i === 1 || i === 3 ? 3 : i === 4 ? 1 : 0;
      for (let n = 0; n <= times; n++) {
        await s.until(() => probe.small?.i === i, 20); assert.ok(await asks(), `${w || 'ε'}: he is asked`); await s.read(); await s.run(.6); assert.equal(s.goal.text, L.GOALS.entry.judge(i + 1).text); assert.equal(!!press(J.more), i > 2);
        if (!i) { for (const [id, a] of [['Lena', s.probe.WHO.lena], ['the pigeon', s.hero]]) seen(id, a.x, a.y + 1, a.z); await s.until(() => !s.probe.WHO.granny.walking, 20); const a = s.probe.WHO.granny; seen('grandma', a.x, a.y + 1, a.z); for (const x of [13, 7, 1]) seen('a letter of the train that waits', x, 2.2, 2.7); }
        if (i < 3) assert.equal(D.small, w, 'it stands there'); else assert.equal(D.small, null, 'it has gone by');
        if (i === 3 && !n) { button(J.more).click(); await s.run(.3); assert.equal(s.probe.doing.goal.text, L.GOALS.entry.eye.text); assert.ok(await asks()); await s.run(.6); }
        if (i === 1 && !n) { s.stand(P.x, P.z - 5, 0); await s.run(.5); assert.equal(s.panel, null, 'whoever goes away has no buttons'); await s.run(2.2); assert.equal(s.goal.text, L.GOALS.entry.lever.text); assert.equal(D.small, w, 'and the small train waits'); s.stand(P.x, P.z, 0); assert.ok(await asks()); button(other).click(); await s.run(.2); assert.ok(button(J.yes) && !s.probe.doing, 'the E of a moment ago is not his answer'); await s.run(.6); }
        if (n < times) {
          if (n === 2 && times === 3) assert.ok(!has(s, J.together[lets(w) ? 'yes' : 'no'])); s.said.length = 0; button(other).click(); await s.until(() => !!s.talking, 20); assert.equal(D.small, w, 'one sees the train he has decided about'); await s.read();
          assert.deepEqual(s.said.map(l => l[1]), [J.wrong[w], ...n === 1 ? [J.look] : n === 2 ? [J.together[lets(w) ? 'yes' : 'no']] : []]); assert.equal(s.mem.judged ?? 0, i);
        } else { if (times === 3) assert.ok(!button(other), 'the third time only that button is left'); button(right).click(); assert.equal(s.mem.judged ?? 0, i); await s.run(.4); assert.equal(s.mem.judged, i + 1); }
      }
      if (i === 2) { const m = structuredClone(s.mem); await s.leave(); await s.back({ mem: m }); s.stand(P.x, P.z, 0); await s.run(1); assert.ok(!has(s, L.ENTRY.hello[0][1]), 'he goes on with the next one'); }
    }
    assert.ok(await s.until(() => has(s, J.over), 10)); await s.read(); await s.run(2.4); assert.equal(s.goal.text, L.GOALS.entry.stand.text); s.stand(P.x, P.z, 0); await s.run(1); assert.equal(s.panel, null, 'and the lever is done with');
    await s.leave();
  }
});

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

test('the end, as long as nothing comes after it: the train stands there, nobody is told to get on, and the driver says why', async () => {
  await g.back({ mem: { ...before('leave') } }); await g.run(1); await g.read(); const at = () => { const { x, z } = g.place.spots.find(s => s.id === 'train'); g.stand(x, z + 1, Math.PI); }; at(); await g.run(1); await g.read(); await g.run(1.2); assert.equal(g.offered(), 'train', 'once it is loaded he gets on'); assert.match(g.goal.text, /^Μπες στο τρένο/);
  await g.act(); assert.ok(await g.until(() => g.offered() === 'whistle', 10)); await g.act();
  const train = g.probe.room.train;
  assert.ok(await g.until(() => train.moving, 10)); await g.run(.5); assert.ok(!g.mem.gone);
  g.leave(); await g.back(); await g.run(2); await g.read(); at(); await g.run(1.5); assert.equal(g.offered(), 'train');
  await g.act(); assert.ok(await g.until(() => g.offered() === 'whistle', 10)); await g.act();
  assert.ok(await g.until(() => g.mem.gone, 10)); assert.ok(train.moving && train.x < train.STANDS.stop);   /* before she tells him to sleep */
  await g.leave(); await g.back({ mem: structuredClone(g.mem) }); await g.run(1.5); assert.equal(g.goal.text, ENDS['k25/plain'].goal); at(); await g.run(1.5); assert.notEqual(g.offered(), 'train'); assert.equal(g.probe.room.train.at, 'stop');
  await use('driver'); await g.read(); assert.ok(has(g, L.LEAVING.waits)); assert.ok(!has(g, L.LEAVING.ready), 'nor does he call him'); await use('granny'); await g.read(); assert.ok(has(g, ENDS['k25/plain'].granny));
});

/** What the camera has been told, and whether it is the picture of this line. */
function lens(g) {
  const { yard, five } = g.probe.S.wire.probe, all = [...yard, five], shown = [], was = g.game.frame; g.game.frame = (v, secs) => { shown.push(v); return was?.(v, secs); };
  const same = (v, r) => { const o = r.view(innerWidth, innerHeight, YARD[all.indexOf(r)]?.tilt, YARD[all.indexOf(r)]?.deep); return !!v?.through && Math.hypot(v.about.x - o.at.x, v.about.z - o.at.z, v.reach - Math.hypot(o.from.x - o.at.x, o.from.y - o.at.y, o.from.z - o.at.z)) < .01; };
  return { all, shown, clear: () => { shown.length = 0; }, over: r => shown.length > 0 && same(shown.at(-1), r) };
}
/** Is he close to the edge of the picture? */
const slips = (g, k) => { const v = new Vector3(g.hero.x, g.hero.y + .8, g.hero.z).project(g.game.view.camera); return Math.abs(v.x) > k || Math.abs(v.y) > k; };
const ALL = ['ba', 'a ∪ b', 'a*', '(ba)*'], WHEN = [['before Lena has asked', {}], ['while he is asked', { lena: 2 }], ['when everything counts', { lena: 2, signs: ALL }], ['for whoever knows the signs', { lena: 2, known: true }], ['when the answer is sent', { lena: 2, signs: ALL, sent: true }]];
test('whoever only crosses the yard, stops there or leans against something keeps his own picture, before, during and after what is asked of him', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { shown, clear } = lens(g);
  for (const [when, o] of WHEN) {
    await g.back({ mem: { ...before('wire'), board: { text: 'a*b*', n: 4 }, ...o } }); g.stand(53, -20, 0); await g.run(1); await g.read(); await g.run(2);
    for (const [x, z, dx, dz] of [[53, -12, -1, 0], [16, -20, 1, 0], [27.8, 0, 0, -1], [33.6, -30, 0, 1], [47, -29, -1, 1], [21, -7, 1, -1]]) { g.stand(x, z, Math.atan2(dx, dz)); await g.run(1.2); clear(); await g.push(dx, dz, 6); assert.deepEqual(shown.filter(Boolean), [], `${when}: from ${x}, ${z}`); }
    for (const [x, z] of [[30, -20], [33.9, -8], [22, -9], [46.6, -9]]) { g.stand(x, z, 0); await g.run(1.2); clear(); await g.run(1); await g.push(1, 1, .4); await g.run(.6); assert.deepEqual(shown.filter(Boolean), [], `${when}: he stands at ${x}, ${z}, between the lines`); }
  }
});
test('on a line one sees it from above, off it from behind him: one rule before, during and after what is asked, for all five', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { all, shown, clear, over } = lens(g);
  for (const [when, o] of [...WHEN, ['in the turn of another station', { ...before('exit'), red: true }]]) for (const [i, r] of all.entries()) {
    const at = `${when}, line ${i}`; await g.back({ mem: { ...before('wire'), board: { text: 'a*b*', n: 4 }, ...o } }); g.stand(53, -20, 0); await g.run(1); await g.read(); await g.run(2);
    /* one key held, from before the > to the end. At a fork he has to choose, and where he is asked for a round he goes straight on */
    const p = r.where({ start: true }); g.stand(p.x - 2.4, p.z, Math.PI / 2); await g.run(.5); clear(); let taken = 0;
    for (let t = 0; t < 9 && !r.reading?.over; t += 1 / 30) { await g.push(1, r.waiting && r.net.discs.length === 0 ? -1.2 : 0, 1 / 30); if (r.on && !taken) { taken = g.hero.x; assert.ok(taken < p.x + .3, at); } if (taken) assert.ok(over(r), `${at}: the moment the rails take him, at ${g.hero.x.toFixed(1)}`); else assert.deepEqual(shown.filter(Boolean), [], `${at}: not before`); }
    assert.ok(r.reading.over && taken, at); await g.run(1.5); await g.read(); await g.run(2.5); assert.ok(over(r), `${at}: at the end it stays`);
    /* off it: one step from its bed, whichever way, and no clock */
    clear(); let came = 0; g.watch = () => { if (!came && shown.length) { came = r.beside(g.hero.x, g.hero.z); assert.ok(came > .8 && came < 1.05, `${at}: it comes down ${came.toFixed(2)} m from it`); } };
    await g.go(...i === 1 ? [46, 2] : [r.where({ end: true }).x + 3, r.box.z0 - 4.6], { near: .6 }); await g.run(1.5); g.watch = null; assert.ok(came && shown.at(-1) === null, `${at}: behind him again`); assert.equal(shown.filter(v => v?.through).length, 0, at);
  }
});
test('wherever he stands on a line he sees it from above, and there is a way on or back. Where no letter is missing the goal and his next push along it are those of the line (a player who had never seen it, 27/12/2026)', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { all, shown, clear, over } = lens(g);
  for (const [i, dx, fits] of [[0, 1.2, true], [0, 4.4, false], [1, 1, true], [2, 6, true], [3, 1.2, true], [3, 7.5, true], [4, 6, true]]) {
    await g.back({ mem: { ...before('wire'), lena: 2, signs: i === 2 ? [] : ['a*'], board: { text: 'a*b*', n: 4 } } }); await g.run(1); await g.read(); const r = all[i], p = r.where({ start: true }), at = `line ${i}, ${dx} m from the >`; g.stand(30, -19, 0); await g.run(1.5); clear();
    g.stand(p.x + dx, p.z + .5, Math.PI); await g.run(.2); if (dx > 1.1) assert.deepEqual(shown.filter(Boolean), [], at); await g.run(.3); assert.ok(over(r), at); assert.equal(r.reading.ready, fits, at); await g.run(2.4); if (i < 4) assert.equal(g.goal.text, L.GOALS.wire[fits ? 'walk' : 'begin'].text, at);
    if (fits) { await g.push(1, 0, .1); assert.ok(r.on, at); } else { assert.equal(g.offered(), `line-${i}-home`); await g.act(); assert.ok(await g.until(() => r.waiting && r.reading.ready, 5), at); }
  }
  /* «on the left» is said only where it is on the left: from beside the line he is told what he is told in the yard */
  await g.back({ mem: { ...before('wire'), lena: 2, signs: ['a*', 'ba'] } }); const p = all[1].where({ start: true }); g.stand(p.x + 1, p.z + 1.2, 0); await g.run(4); assert.equal(g.goal.text, L.GOALS.wire.try(2).text);
  /* what counts already is not asked for again, also when he goes back on it */
  await plays(g, all[0], '>', 'on'); await g.run(3); await g.read(); await plays(g, all[0], 'back'); await g.run(3); assert.equal(g.goal.text, L.GOALS.wire.try(2).text);
});
test('on a wide screen the board with what he has written is in the picture of its line, E is there a step before the disc, and a wagon that is taken off can be seen going', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, board: { text: 'a*b*', n: 4 } } }), five = g.probe.S.wire.probe.five, { at, w, h } = g.probe.room.boards.five; await g.read(); await plays(g, five, '>'); await g.run(1.5);
  for (const x of [-w / 2, w / 2]) for (const y of [-h / 2, h / 2]) { const v = new Vector3(at.x + x, at.y + y, at.z).project(g.game.view.camera); assert.ok(Math.abs(v.x) < 1 && Math.abs(v.y) < 1, `${v.x.toFixed(2)}, ${v.y.toFixed(2)}`); }
  const d = five.where({ disc: '0' }); while (g.hero.x < d.x - 1.5) await g.push(1, 0, 1 / 30); await g.run(.3); assert.ok(d.x - g.hero.x > .9); assert.equal(g.offered(), 'five-round-0'); await g.act(); assert.ok(await g.until(() => five.waiting && five.reading.word === 'a', 6), 'and he goes there and round');
  await g.push(-1, 0, .3); assert.equal(five.wagons, ''); let secs = 0; await g.run(2, () => { if (five.leaves) secs += 1 / 30; return !five.leaves; }); assert.ok(secs > .5 && secs < 1.4, `for ${secs.toFixed(2)} s`);
});
test('off every line, every way, also while somebody speaks to him: the picture comes down one step from the rails, and there is room for the lens, also between the lines and the train', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { all, shown, clear, over } = lens(g);
  for (const [i, r] of all.entries()) for (const [dx, dz] of [[0, 1], [0, -1], [1, 0], [.7, .7]]) for (const talks of i === 1 ? [false] : [false, true]) {
    const at = `line ${i}, ${dx}, ${dz}${talks ? ', she speaks' : ''}`; await g.back({ mem: { ...before('wire'), lena: 2, signs: talks ? ['ba'] : ALL, board: { text: 'a*b*', n: 4 } } }); g.stand(53, -20, 0); await g.run(1); await g.read();
    if (talks) { await plays(g, r, '>', 'on'); await g.run(1.2); } else { const e = r.where({ end: true }); g.stand(e.x, e.z, 0); await g.run(1.2); } assert.ok(over(r), at); clear();
    let came = 0, up = 0, close = 9; g.watch = () => { const d = r.beside(g.hero.x, g.hero.z), c = g.game.view.camera.position; if (!came && shown.length) came = d; if (!came) up = d; else if (since === Infinity) since = g.time; else if (shown.at(-1) === null && g.time - since > 1.8) { if (g.cam.over) assert.ok(g.cam.tilt <= PITCH.max, at); close = Math.min(close, Math.hypot(c.x - g.hero.x, c.y - g.hero.y - 1.4, c.z - g.hero.z)); if (g.hero.z > -3.4 && g.hero.z < 2.6 && g.hero.x < 52) assert.ok(c.z < 2.2, `${at}: the lens is in the train, at ${c.z.toFixed(2)}`); } }; let since = Infinity;
    await g.push(dx, dz, 1.6); await g.run(2); g.watch = null; assert.ok(up <= .8 && (!came || came < 1.1), `${at}: up to ${up.toFixed(2)} m, down at ${came.toFixed(2)}`); assert.ok(came || dx === 1, at);   /* whoever leans on the buffer stands at the end */ if (i < 2 && dz === 1) assert.ok(close > 2.6, `${at}: ${close.toFixed(1)} m from him`);
  }
});
test('the arrow keys turn the picture over a line, and it comes back upright by itself. Off the line he looks the way he did on it', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), { all, over } = lens(g), off = () => Math.abs(Math.atan2(Math.sin(g.cam.yaw - Math.PI), Math.cos(g.cam.yaw - Math.PI))); await g.read(); await plays(g, all[0], '>'); await g.run(1.2); assert.ok(over(all[0]) && off() < .01);
  g.cam.yaw += .6; await g.run(1); assert.ok(off() > .5, 'he turns it'); await g.run(1.2); assert.ok(off() < .01 && over(all[0]), 'and it is upright again');
  for (const r of all.filter(r => r !== all[1])) { /* south of a ∪ b is the platform */ g.stand(30, -20, 0); await g.run(1.5); await plays(g, r, '>'); await g.run(2); let out = 0; g.watch = () => { if (slips(g, 1)) out++; }; await g.push(0, 1, 1.4); g.watch = null; assert.ok(!over(r), 'he is off it'); assert.ok(off() < .2, `it looks the same way: ${off().toFixed(2)}`); assert.ok(out < 9, `and he was out of it for ${(out / 30).toFixed(2)} s`); }
});
test('whoever pushes on at the end gets past the buffer', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, signs: ['a*'] } }), { yard } = g.probe.S.wire.probe;
  for (const i of [0, 2, 3]) { const r = yard[i], e = r.where({ end: true }); await g.back({ mem: { ...before('wire'), lena: 2, signs: ['a*'] } }); await g.read(); await plays(g, r, '>'); await g.run(6); await plays(g, r, 'on'); await g.run(2); await g.read(); await g.push(1, 0, .9); assert.ok(g.hero.x > e.x + 1.6, `line ${i}: he has come ${(g.hero.x - e.x).toFixed(1)} m`); }
});
test('whoever has run past the buffer comes back onto the line, however far he slid, and stops at the first disc (the user, 26/12/2026: «what happens if I just enter from the end instead of the start?»)', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, signs: ['a*'], board: { text: 'a*b*', n: 1 } } }), { yard, five } = g.probe.S.wire.probe;
  for (const [i, r] of [...yard, five].entries()) for (const past of [.2, .45, .6, .9]) {
    const at = `line ${i}, ${past} s past it`; await g.back({ mem: { ...before('wire'), lena: 2, signs: ['a*'], board: { text: 'a*b*', n: 1 } } }); g.stand(30, -20, 0); await g.run(1.2); await g.read(); await plays(g, r, '>'); await g.run(1.5); await plays(g, r, ...i === 1 ? ['on', 'd'] : ['on']); await g.run(.5);
    await g.push(1, 0, past); await g.run(.3); let on = 0; g.watch = () => { on += r.on; }; await g.push(-1, 0, 2.8); g.watch = null; await g.run(.2); assert.ok(on > 20 && r.on && r.reading.ready && !r.reading.over, `${at}: at ${g.hero.x.toFixed(1)}`);
    const d = r.net.discs.at(-1), p = r.where(d ? { disc: d.path } : { start: true }); assert.ok(Math.hypot(g.hero.x - p.x, g.hero.z - p.z) < .1, `${at}: he stands at ${g.hero.x.toFixed(1)}`); if (d) assert.match(g.offered(), /-round-/);
  }
});
test('E at a disc and the end take him up too, and a disc under his feet when he stops there, and from one line to the one beside it the picture does not swing', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, known: true, board: { text: 'a*b*', n: 4 } } }), { all, shown, clear, over } = lens(g); await g.read();
  for (const i of [2, 3, 4]) { const r = all[i], d = r.where({ disc: r.net.discs[0].path }), e = r.where({ end: true }); g.stand(30, -18, 0); await g.run(1.5); g.stand(d.x, d.z, 0); clear(); await g.run(1); assert.ok(over(r), `line ${i}: he stands there`); await g.act(); await g.run(.1); assert.ok(over(r), `line ${i}: E`); g.stand(30, -18, 0); await g.run(1.5); assert.equal(shown.at(-1), null); g.stand(e.x, e.z, 0); await g.run(.1); assert.ok(over(r), `line ${i}: the end`); }
  for (const [a, b] of [[0, 1], [2, 3]]) { const p = all[b].where({ start: true }); await plays(g, all[a], '>', 'on'); clear(); assert.ok(await g.go(p.x - .3, p.z, { near: .3 })); await g.push(1, 0, .2); assert.ok(all[b].on && over(all[b])); assert.ok(!shown.includes(null), `from line ${a} to ${b}`); await g.read(); }
  /* whoever sits down at the telegraph has the picture of the desk, and his own when he gets up */
  const T = g.probe.P.telegraph; await plays(g, all[4], '>'); g.stand(T.x, T.z, Math.PI); await g.run(.1); g.place.spots.find(s => s.id === 'telegraph').do(); await g.run(.5); assert.ok(g.probe.S.wire.probe.writing && shown.at(-1) && !over(all[4])); g.game.keys = () => {}; g.probe.S.wire.stop(); await g.run(.2); assert.equal(shown.at(-1), null);
});

test('the five lines steer his real feet. E at speed, an arrow held through the fork, a tap on the second round and the next free step', async () => {
  const mem = () => ({ ...before('wire'), lena: 2, board: { text: 'a*b*', n: 4 } });
  const g = await enter(plain, { name: 'k25/plain', mem: mem() }), { yard, five } = g.probe.S.wire.probe, { world } = g.place;
  const start = async r => {
    await g.back({ mem: mem() });
    const p = r.where({ start: true }); g.stand(p.x, p.z, Math.PI); await g.run(1.5);
    assert.ok(r.on && r.reading.ready);
  };
  const branch = yard[1]; await start(branch); await g.push(1, 0, 1);
  assert.ok(branch.waiting); assert.equal(branch.reading.word, '');
  const fork = g.hero.x; await g.push(0, 1, 1 / 30);
  const state = branch.group.children.find(o => o.material?.uniforms?.state).material.uniforms.state.value;
  assert.equal(g.hero.x, fork);
  for (const e of branch.net.out(branch.net.edges[0].to)) assert.equal(state[e.i].z > .3, e.path === '1', 'only b is lit, before he moves');
  await g.push(0, 1, 1.8); assert.ok(branch.reading.over); assert.equal(branch.reading.word, 'b');
  for (const i of [2, 3]) {
    const r = yard[i]; await start(r);
    await g.push(1, 0, (r.where({ disc: '' }).x - g.hero.x) / 4.6);
    assert.equal(g.offered(), 'line-' + i + '-round-0'); assert.equal(g.place.spots.find(s => s.id === g.offered()).verb, 'Κάνε έναν γύρο');
    await g.act(); let steps = 0;
    await g.run(3.4, () => { assert.ok(g.hero.grounded && !g.game.motor.flight); if (g.game.motor.act === 'run') steps++; });
    assert.ok(steps > 40 && r.waiting); assert.equal(r.reading.word, i === 2 ? 'a' : 'ba');
    assert.ok(Math.abs(g.hero.x - r.where({ disc: '' }).x) < .04);
    await g.push(1, 0, 1.6); assert.ok(r.reading.over && !r.on);
  }
  await start(five);
  const ground = g.place.spots.find(s => s.ground?.inside(g.hero.x, g.hero.z, 7)).ground;
  const p = five.where({ path: '1.0' }), tap = ground.pointed(p.x, p.z);
  await g.run(.3); assert.ok(five.waiting, 'the pointer alone does nothing');
  tap.along(g.game.motor); await g.run(5);
  assert.equal(five.reading.word, 'b'); assert.equal(g.offered(), 'five-round-1');
  await g.push(0, -1, .1, true); assert.ok(!five.on && !g.hero.grounded);
  const ba = yard[0]; await start(ba); await g.push(1, 0, .6); await g.push(0, 1, .2); assert.ok(ba.on);
  await g.push(0, 1, .25); assert.ok(!ba.on);
});

test('all eight discs of the longest fifth line have their own E, and relaying the line lets go of his feet', async () => {
  const text = 'a*b*'.repeat(4), g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2, board: { text, n: text.length } } });
  const { five } = g.probe.S.wire.probe, p = five.where({ start: true });
  g.stand(p.x, p.z, Math.PI); await g.run(1.5);
  assert.ok(five.fits && five.net.discs.length === 8);
  const q = five.where({ path: '7.0' });
  five.spots.at(-1).ground.pointed(q.x, q.z).along(g.game.motor);
  await g.run(7); assert.equal(five.reading.word, 'b'); assert.equal(g.offered(), 'five-round-7');
  await g.act(); await g.run(.3); assert.ok(five.led);
  five.set(null, { now: true }); assert.ok(!five.on && !five.led && !five.reading.ready);
});

test('WASD and a thumb on either screen take the same fork. The arrows belong to the camera, on the rails too: they never walk (the user, 27/12/2026)', async t => {
  const { createInput } = await import('../src/engine/input.js');
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } }), r = g.probe.S.wire.probe.yard[1];
  /* Listen where the browser would. The same down and up must still match when he leaves the line in between. */
  const events = {}, listen = (name, f) => (events[name] ??= []).push(f), send = (name, o) => { for (const f of events[name]) f({ target: stage, preventDefault() {}, ...o }); };
  const { innerWidth, innerHeight } = globalThis; t.after(() => Object.assign(globalThis, { innerWidth, innerHeight }));
  t.mock.method(globalThis, 'addEventListener', listen);
  const stage = { addEventListener: listen }, input = g.game.input = createInput(stage, { hands() {}, stick() {} }, () => 'play');
  const key = (code, down) => send(down ? 'keydown' : 'keyup', { code, timeStamp: g.time * 1000 });
  const push = secs => g.push(input.right, -input.ahead, secs), p = r.where({ start: true });
  for (const pair of [['KeyD', 'KeyW'], [844, 390], [390, 844]]) {
    await g.back({ mem: { ...before('wire'), lena: 2 } });
    g.stand(p.x, p.z, Math.PI); await g.run(1.6);
    const phone = typeof pair[0] === 'number', touch = (name, x, y) => send(name, { pointerType: 'touch', pointerId: 1, clientX: x, clientY: pair[1] - y, timeStamp: g.time * 1000 });
    if (phone) {
      [globalThis.innerWidth, globalThis.innerHeight] = pair;
      touch('pointerdown', 70, 80); touch('pointermove', 104, 80);
    } else key(pair[0], true);
    assert.equal(input.right, 1); await push(.8); assert.ok(r.waiting);
    if (!phone) for (const code of ['ArrowLeft', 'ArrowUp']) { const { right, ahead } = input; key(code, true); assert.ok(input.right === right && input.ahead === ahead && (input.lookX || input.lookY), `${code} on the rails`); key(code, false); }
    if (phone) touch('pointermove', 70, 114);
    else { key(pair[0], false); key(pair[1], true); }
    assert.equal(input.ahead, 1); await push(2.1);
    assert.equal(r.reading.word, 'a'); assert.ok(r.reading.over && !r.on);
    if (phone) touch('pointerup', 70, 114); else key(pair[1], false);
    assert.ok(!input.right && !input.ahead);
    key('ArrowRight', true); assert.ok(input.lookX === 1 && !input.right); key('ArrowRight', false);
  }
});

test('grandma never comes over the rails he runs on, nor does Lena. They stand at the end of the line, away from its train', async () => {
  const { closest } = await import('../src/courses/k25/land/track.js');
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } });
  for (const [i, from] of [[2, [26, 1.5]], [2, [25, -26]], [3, [26, 1.5]], [1, [26, 1.5]], [1, [40, -20]], [1, [44, -9]], [0, [25, -26]], [4, [46, -9]], [4, [21.6, -28.6]]]) {
    await g.back({ mem: { ...before('wire'), lena: 2, signs: i === 4 ? ['ba', 'a ∪ b', 'a*', '(ba)*'] : i === 2 ? [] : ['a*'], board: { text: 'a*b*', n: 4 } } });
    const { yard, five } = g.probe.S.wire.probe, r = [...yard, five][i], { granny, lena } = g.probe.WHO, all = i === 4 ? [granny, lena] : [granny], s = r.where({ start: true }), e = r.where({ end: true }); g.stand(...from, 0); await g.run(1.2);
    assert.ok(await g.go(s.x - .5, s.z, { near: .35 })); let on = 0, near = 9, talk = 0;
    g.watch = () => { if (r.on && g.probe.WHO[g.offered()]) talk++; for (const w of all) { const p = r.net.page(w.x, w.z); if (Math.min(...r.net.edges.map(e => closest(e.pts, p.x, p.y).d)) < .6) on++; near = Math.min(near, Math.hypot(w.x - g.hero.x, w.z - g.hero.z)); } };
    await g.run(.4); await g.push(1, 0, .6); if (i === 1) { await g.push(1, 0, .4); await g.push(0, -1, 2); } else await g.push(1, 0, 2.4);
    const over = r.reading.over; const there = w => w.x > e.x + .4 && w.x < e.x + 2.1 && w.z > e.z + 1.5 && w.z < e.z + 4; const come = from[1] < -28 ? [lena] : all; await g.until(() => come.every(there), 14); for (const w of come) assert.ok(there(w), `line ${i}, from ${from}: ${w.name} at ${w.x.toFixed(1)}, ${w.z.toFixed(1)}, the end is at ${e.x.toFixed(1)}, ${e.z.toFixed(1)}`);
    g.watch = null; assert.ok(over, `${i}: he is through`); assert.equal(on, 0, `line ${i}: she stood on it`); assert.equal(talk, 0, `line ${i}: on the rails E is for the round, and for nobody he runs past`); assert.ok(near > 1.1, `line ${i}: ${near.toFixed(2)} m from him`);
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
  assert.equal(g.goal.text, L.GOALS.wire.fix.text); assert.equal(g.probe.asks.want, L.GOALS.wire.fix.want); g.leave();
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
  assert.deepEqual(s.said.map(l => l[1]), words(L.ROUNDS.after(2)).slice(1)); s.leave();
});

test('each pebble counts once even across visits, including the last while Tasos speaks', async () => {
  const s = await enter(plain, { mem: { ...before('leave'), loaded: false } }), { P, S } = s.probe;
  for (let i = 0; i < 10; i++) {
    if ([0, 1, 5, 9].includes(i)) { await s.leave(); await s.back(); s.stand(P.pebbles.x, P.pebbles.z, Math.PI); await s.run(1); await s.read(); }
    assert.ok(await s.until(() => s.offered() === 'pebble', 7), 'pebble ' + i); const f = S.silo.probe.five;
    assert.equal(f.done, i % 5); assert.equal(f.way, i < 5 ? 'put' : 'take'); await s.act();
  }
  assert.ok(s.mem.loaded && s.game.shared.lit.mills); await s.run(2.5); assert.equal(s.goal, null, 'the letter is over, even while Tasos is talking'); await s.leave(); await s.back(); assert.equal(s.probe.station, 'leave');
  s.stand(P.pebbles.x, P.pebbles.z); await s.run(.3); assert.ok(s.talking?.who && s.talking.who === s.probe.WHO.tasos); await s.read(); assert.deepEqual(s.mem.owed, []); s.leave();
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
  await s.act(); assert.ok(await s.until(() => s.mem.entered, 40)); await s.run(3); assert.ok(s.talking); assert.equal(s.goal?.text, L.GOALS.wire.go.text); await s.read(); await s.run(2); await s.read(); assert.equal(s.goal?.text, L.GOALS.wire.go.text); s.leave();
});
