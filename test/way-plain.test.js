/* The Κάμπος as one plays it, in the real place and without a browser (test/kit/place.js): what is said, and what the goal says, one after the other. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { enter } from './kit/place.js';

const { ENDS } = await import('../src/courses/k25/sofar.js'), plain = await import('../src/courses/k25/plain/index.js'), L = await import('../src/courses/k25/plain/lines.js'), { ASKED, WHOLE, before, goes } = await import('../src/courses/k25/plain/play.js'), { LETTERS, MAST } = await import('../src/courses/k25/plain/train.js');
const words = lines => (Array.isArray(lines) ? lines : [lines]).map(l => Array.isArray(l) ? l.at(-1) : l.text ?? l), has = (g, line) => g.said.some(([, text]) => text === line);
const g = await enter(plain, { name: 'k25/plain', mem: {}, from: 'coast' });
/** Everything the goal has said from now on, in its order. */
const goals = () => { const all = []; g.watch = () => { const t = g.goal?.text; if (t && all.at(-1) !== t) all.push(t); }; return all; };
/** He walks to somebody of this place, or to the train, looks there and presses E. */
const use = async id => {
  const at = () => (id !== 'driver' && g.probe.WHO[id]) || g.place.spots.find(s => s.id === id), there = () => { g.face(at()); return g.offered() === id; };
  await g.go(at().x, at().z, { near: 1.1 }); await g.read(); assert.ok(await g.until(there, 20), `E is for ${id} there, not for ${g.offered()}: he ${g.hero.x.toFixed(1)}, ${g.hero.z.toFixed(1)}, ${id} ${at().x.toFixed(1)}, ${at().z.toFixed(1)}`); await g.act(); await g.run(.3);
};

test('from the bridge to Lena there is one goal, and nobody sends him anywhere else', async () => {
  const all = goals(); await g.run(1); await g.go(40, 54, { near: 1 }); await g.run(1); await g.read();
  for (const line of words(L.ROAD.bridge)) assert.ok(has(g, line), line);
  await g.go(40, 9, { near: 1 }); await g.run(.5); await g.read(); assert.equal(all.length, 1, all.join(' | '));
  await use('lena'); await g.read(); await g.run(1); assert.equal(g.mem.lena, 1); assert.equal(all.length, 2, all.join(' | '));
});

test('whoever hears from the driver or from the signal that it is red is sent to ask why it stays red, and no longer why the train stands', async () => {
  for (const who of ['driver', 'signal']) {
    await g.back({ mem: { met: true } }); g.stand(31, 8.4, 0, 1.2); await g.run(1); assert.equal(g.goal.text, L.GOALS.road.stands.text);
    await use(who); await g.read(); await g.run(2.5); assert.ok(has(g, who === 'driver' ? L.ROAD.early.driver : L.LOOKS.signal)); assert.equal(g.goal.text, L.GOALS.road.red.text, who); assert.ok(g.goal.want && g.goal.why && g.goal.at, 'and the arrow is still over Lena');
    const m = structuredClone(g.mem); await g.leave(); await g.back({ mem: m }); await g.run(.5); assert.equal(g.goal.text, L.GOALS.road.red.text, 'also when he comes back'); await use('lena'); await g.read(); await g.run(1); assert.equal(g.goal.text, L.GOALS.entry.go.text);
  }
});

test('at the signal the question, the goal, the wagon, the button, the arrow in his beak and the answer speak of one letter, wherever he stands and however often he is wrong', async () => {
  await g.back({ mem: before('entry') }); const D = g.probe.things.entry, wagons = [], { passes } = D, call = v => typeof v === 'function' ? v() : v, at = q => { const { x, y } = D.plan.state(q); return D.plan.world(x, y); };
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

test('the train has come in: Lena calls him to the telegraph wherever he stands, and then the goal sends him there', async () => {
  for (const [x, z] of [[8.4, -10], [14, -5], [20.4, -2]]) {
    const all = goals(); await g.back({ mem: { ...before('entry'), entry: { n: 7, text: WHOLE.entry } } }); g.stand(x, z, 0);
    assert.ok(await g.until(() => !!g.mem.entered, 40), 'it comes in'); let early = null; const was = g.watch; g.watch = () => { was(); if (!has(g, words(L.WIRE.call)[0]) && /τηλέγραφο/.test(g.goal?.text)) early = g.goal.text; };
    await g.run(1); await g.read(60); await g.run(2); await g.read(20);
    for (const line of words(L.WIRE.call)) assert.ok(has(g, line), `from ${x}, ${z}: «${line}» of ${g.said.map(s => s.join(': ')).join(' | ')}`);
    assert.equal(early, null, `from ${x}, ${z} the goal was there before her`); assert.match(all.at(-1), /τηλέγραφο/);
  }
  await g.leave(); await g.back(); g.said.length = 0; await g.run(3); await g.read(); assert.ok(!has(g, words(L.WIRE.call)[0]), 'she is there already when he comes back'); assert.match(g.goal.text, /τηλέγραφο/);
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
  assert.ok(await g.until(() => !!g.probe.bench.on, 10), `he sits: ${g.said.at(-1)}`); await g.read(); for (let i = 0; i < 200 && !g.mem.atSwitch; i++) { await g.act(); await g.run(.5); }
  assert.ok(g.mem.atSwitch, 'it has got there'); await g.read(); await g.push(0, 1, 1); assert.equal(g.probe.bench.on, null, 'he has got off');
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

test('the train that goes by: the wagon at the signal, the bright letter and the arrow of the lantern are one, and on every screen all of it is in the picture', async () => {
  for (const size of [[1280, 720], [844, 390], [390, 844]]) {
    const s = await enter(plain, { name: 'k25/plain', mem: { ...before('entry'), entry: { n: 7, text: WHOLE.entry } }, from: 'k25', size }), v = new Vector3(), { camera } = s.game.view;
    const shown = (what, x, y, z) => { v.set(x, y, z).project(camera); assert.ok(v.z < 1 && Math.abs(v.x) < .92 && Math.abs(v.y) < .9, `${size.join(' × ')}: ${what} is not in the picture (${v.x.toFixed(2)}, ${v.y.toFixed(2)})`); };
    for (const [word, ride] of [['bba', async () => { s.stand(14, -9, 0); await s.until(() => !!s.mem.entered, 60); }], ['ab', async () => { const at = s.place.spots.find(q => q.id === 'train'), there = () => s.stand(at.x, at.z + 1, Math.PI, 1.2); there(); await s.run(1); await s.read(); there(); await s.run(1); await s.act(); for (let i = 0; i < 160 && !s.mem.red; i++) { await s.act(); await s.run(.4); } }]]) {
      if (word === 'ab') await s.back({ mem: { ...before('exit'), sheets: { lena: true }, unloaded: true } });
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
      if (mem) await s.back({ mem }); const D = s.probe.things[key];
      for (const q of places) {
        const { x, y } = D.plan.state(q), at = D.plan.world(x, y); s.stand(at.x, at.z, 0); await s.run(2); await s.read(60); await s.run(5); await s.until(() => !who.some(id => s.probe.WHO[id].walking), 50); await s.read(60); await s.run(1);
        for (const id of who) { const a = s.probe.WHO[id]; for (const [side, up] of [[-.3, .1], [.3, .1], [0, a.tall]]) { v.set(a.x + side, a.y + up, a.z).project(camera); assert.ok(v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1, `${size.join(' × ')}, ${key} at ${q}: ${id} at ${a.x.toFixed(1)}, ${a.z.toFixed(1)} is at ${v.x.toFixed(2)}, ${v.y.toFixed(2)} of the picture`); } }
      }
    }
    await s.leave();
  }
});

test('the end, as long as nothing comes after it: the train stands there, nobody is told to get on, and the driver says why', async () => {
  await g.back({ mem: { ...before('leave') } }); await g.run(1); await g.read(); const at = () => { const { x, z } = g.place.spots.find(s => s.id === 'train'); g.stand(x, z + 1, Math.PI); }; at(); await g.run(1); await g.read(); await g.run(1.2); assert.equal(g.offered(), 'train', 'once it is loaded he gets on'); assert.match(g.goal.text, /^Μπες στο τρένο/);
  await g.back({ mem: { ...before('leave'), gone: true } }); await g.run(1.5); assert.equal(g.goal.text, ENDS['k25/plain'].goal); at(); await g.run(1.5); assert.notEqual(g.offered(), 'train'); assert.equal(g.probe.room.train.at, 'stop');
  await use('driver'); await g.read(); assert.ok(has(g, L.LEAVING.waits)); assert.ok(!has(g, L.LEAVING.ready), 'nor does he call him'); await use('granny'); await g.read(); assert.ok(has(g, ENDS['k25/plain'].granny));
});

test('whoever only runs past the four lines keeps his own picture, and it goes up as soon as he stops there', async () => {
  const { enter } = await import('./kit/place.js'), { before } = await import('../src/courses/k25/plain/play.js'), g = await enter(await import('../src/courses/k25/plain/index.js'), { name: 'k25/plain', mem: { ...before('wire'), lena: 2 } });
  const shown = [], was = g.game.frame; g.game.frame = (v, secs) => { shown.push(v ? v.from ?? v : null); return was?.(v, secs); };
  const seen = () => shown.filter(Boolean);
  /* straight through the yard, from the road of the town and back to it */
  for (const [z, from, to] of [[-12, 53, 16], [-20, 53, 16], [-20, 16, 53]]) { g.stand(from, z, Math.sign(to - from) * Math.PI / 2); await g.run(1); shown.length = 0; await g.push(Math.sign(to - from), 0, 8); assert.ok(Math.abs(g.hero.x - to) < 3, `he is through: ${g.hero.x}`); assert.deepEqual(seen(), [], 'no picture of the lines on the way'); }
  /* on the way somebody shows him something: he sees that, and when it is over his own picture again, not that of the yard */
  g.stand(53, -12, -Math.PI / 2); await g.run(1); const train = g.place.spots.find(s => s.id === 'train'); shown.length = 0; await g.push(-1, 0, 1); train.do(); await g.push(-1, 0, 1.2); assert.equal(seen().length, 1, 'the driver');
  for (let i = 0; i < 6 && g.probe.talking; i++) { g.game.stage.next(); await g.push(-1, 0, .3); } assert.ok(!g.probe.talking && g.hero.x > 22 && g.hero.x < 48, `it is over, and he is in the yard: ${g.hero.x}`); assert.equal(seen().length, 1, 'and nothing after it'); assert.equal(shown.at(-1), null);
  /* he runs against a buffer at the end of a line, with his finger still on the key: that is no stop */
  g.stand(53, -24, -Math.PI / 2); await g.run(.5); shown.length = 0; g.game.input = { ahead: 1, right: 0 }; await g.push(-1, 0, 6.5); assert.ok(g.hero.x > 28, `it holds him: ${g.hero.x}`); assert.deepEqual(seen(), []);
  g.game.input = { ahead: 0, right: 0 }; await g.run(.6); assert.ok(seen().length > 0, `he has let go at ${g.hero.x.toFixed(1)}, ${g.hero.z.toFixed(1)}, and sees them from above`);
  /* and there it stays while he walks about in it, until he is out */
  shown.length = 0; await g.push(-1, 1, 1.5); assert.ok(!shown.includes(null), 'he walks about, and it stays'); await g.push(0, 1, 6); assert.equal(shown.at(-1), null, `out of the yard: ${g.hero.z.toFixed(1)}`);
});
