/* The rails of an expression without a picture (src/courses/k25/land/track.js): they give the words of the expression and no others, every piece has room, a star is a round beside
   the line that comes back to where it began, and whoever walks there writes a word of the expression, whatever he does. The last tests put the real motor on those rails (along.js). */
import assert from 'node:assert/strict';
import test from 'node:test';
import { TRACK, bent, chain, closest, createNet, createWalk, picture, point, room, round, route, spell, within } from '../src/courses/k25/land/track.js';
import { createRunner } from '../src/courses/k25/land/along.js';
import { drive, motor, RUN } from '../src/player/motor.js';
import { accepts, parse, print } from '../src/theory/regex.js';

const all = n => { const out = ['']; for (let i = 0; out.length < 2 ** (n + 1) - 1; i++) out.push(out[i] + 'a', out[i] + 'b'); return out; };
const TEXTS = ['ba', 'a ∪ b', 'a*', '(ba)*', 'b*a*', 'ab*', 'ε', 'a ∪ ε', 'ab ∪ b', '(a ∪ b)*a', 'a ∪ a(a ∪ b)*a', 'b*(a ∪ ε)b*(a ∪ ε)b*', 'b*(a ∪ ab)*', '(a*b*)*', '(b)*(aa* ∪ ε)', '((a ∪ b)(a ∪ b))*', '(b ∪ ba)*', 'b* ∪ a*', '(abab)*'];
const far = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

test('the rails give the words of the expression, and no others', () => {
  for (const t of TEXTS) { const tree = parse(t), net = createNet(tree); for (const w of all(6)) { const r = route(net, w); assert.equal(r.yes, accepts(tree, w), `${t}: ${w || 'ε'}`); if (r.yes) assert.equal(r.edges.map(e => e.letter ?? '').join(''), w); } }
});
test('the expression is written as everywhere', () => { for (const t of TEXTS) { const text = spell(parse(t)).map(o => o.text).join(''); assert.equal(text, t.replace('(b)', 'b')); assert.deepEqual(print(parse(text)), print(parse(t))); } });

test('every piece goes on where the last one ended, in the same direction, but at a disc and at the end of a fork', () => {
  for (const t of TEXTS) {
    const net = createNet(parse(t)), discs = new Set(net.discs.map(d => d.n));
    for (const e of net.edges) {
      const at = i => { const n = net.nodes[i]; return [n.x, n.y]; };
      assert.ok(far(e.pts[0], at(e.from)) < 1e-6 && far(e.pts.at(-1), at(e.to)) < 1e-6, `${t} ${e.key}`);
      for (const o of net.out(e.to)) if (!discs.has(e.to)) { const a = point(e.pts, e.length), b = point(o.pts, 0); assert.ok(a.dx * b.dx + a.dy * b.dy > .96, `${t}: ${e.key} → ${o.key}`); }
      /* on the far side of a round one comes back, and in a round of that round one goes on again */
      if (e.plate) { const p = point(e.pts, e.at), deep = net.discs.filter(d => within(e.path, d.path)).length; assert.ok(p.dx * (deep % 2 ? -1 : 1) > .99 && Math.abs(p.dy) < .05, `${t}: a plate lies on a straight, and one goes over ${e.key} the right way`); }
    }
  }
});

test('a star is a round beside the straight line, on the side of the reader, and back to the same disc', () => {
  for (const [t, discs, plates] of [['a*', 1, 1], ['b*a*', 2, 1], ['(ba)*', 1, 2]]) {
    const net = createNet(parse(t)), line = route(net, '');
    assert.equal(net.discs.length, discs, t);
    /* whoever takes no round goes straight on, past every disc */
    assert.ok(chain(line.edges).pts.every(p => Math.abs(p[1]) < 1e-6), t); for (const d of net.discs) assert.ok(line.edges.some(e => e.to === d.n), t);
    for (const d of net.discs) {
      const r = round(net, d), read = r.stops.filter(s => s.edge);
      assert.equal(read.length, plates); assert.ok(far(r.pts[0], [d.x, d.y]) < 1e-6 && far(r.pts.at(-1), [d.x, d.y]) < 1e-6, 'it ends where it began');
      assert.ok(r.pts.every(p => p[1] > -1e-6), 'all of it lies before the line');
      const long = r.stops.at(-1).s, out = point(r.pts, .4), back = point(r.pts, long - .4); assert.ok(out.x > d.x && out.dx > 0 && back.x < d.x && back.dx > 0, 'he leaves the disc the way he was going, and comes back from behind');
      assert.ok(read.every((s, i) => !i || s.edge.plate.x < read[i - 1].edge.plate.x), 'on the far side he goes from right to left, and meets the letters in their order');
      for (let i = 1; i < r.stops.length; i++) assert.ok(r.stops[i].s - r.stops[i - 1].s < 2.7);
    }
  }
  assert.deepEqual(route(createNet(parse('(ba)*')), 'baba').edges.filter(e => e.letter).map(e => e.letter), ['b', 'a', 'b', 'a']);
});
test('a round on a round leaves its disc the way he is going there, and comes back from behind too', () => {
  for (const t of ['(a*b*)*', 'b*(a ∪ ab)*', '((ab)*b)*']) {
    const net = createNet(parse(t));
    for (const d of net.discs) {
      const deep = net.discs.filter(o => o !== d && within(d.path, o.path)).length, to = deep % 2 ? -1 : 1, first = net.edges.find(e => e.from === d.n && e.ring === d.path), last = net.edges.find(e => e.to === d.n && e.ring === d.path), out = point(first.pts, .4 * net.s), back = point(last.pts, last.length - .4 * net.s);
      assert.ok((out.x - d.x) * to > 0 && out.dx * to > 0 && (back.x - d.x) * to < 0 && back.dx * to > 0, `${t}: ${d.path}`);
    }
  }
});
test('a round with one plate is nearly a circle', () => { const net = createNet(parse('a*')), { pts } = round(net, net.discs[0]), xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), w = Math.max(...xs) - Math.min(...xs), h = Math.max(...ys) - Math.min(...ys); assert.ok(w / h > .9 && w / h < 1.15, `${w} × ${h}`); });

test('two tracks never lie on each other, but where they part and meet', () => {
  for (const t of TEXTS) {
    const net = createNet(parse(t)), ends = e => [net.nodes[e.from], net.nodes[e.to]];
    for (const [i, e] of net.edges.entries()) for (const o of net.edges.slice(i + 1)) {
      const at = ends(e).filter(n => ends(o).some(m => Math.hypot(n.x - m.x, n.y - m.y) < 1));
      for (let s = 0; s <= e.length; s += .2) { const p = point(e.pts, s); if (at.some(n => Math.hypot(n.x - p.x, n.y - p.y) < 2.6 * net.s)) continue; assert.ok(closest(o.pts, p.x, p.y).d > TRACK.wide * net.s, `${t}: ${e.key} and ${o.key}`); }
      if (e.plate && o.plate) assert.ok(Math.hypot(e.plate.x - o.plate.x, e.plate.y - o.plate.y) > 1.4 * net.s, t);
    }
  }
});

test('it says how much room it takes, and gets smaller where there is less', () => {
  for (const t of TEXTS) { const r = room(parse(t)), { box } = createNet(parse(t), { fit: 1e3, tall: 1e3 }); assert.ok(Math.abs(box.y0 + r.up) < .1 && Math.abs(box.y1 - r.down) < .1 && Math.abs(box.x1 - 1.3 - r.long) < .1, t); }
  const small = createNet(parse('(a*b*)*'), { tall: 5 }); assert.ok(small.s < 1 && small.box.y1 - small.box.y0 < 5.01 && small.fits);
  assert.equal(createNet(parse('ab'.repeat(20)), { fit: 40 }).fits, false); assert.equal(createNet(null).gaps.length, 1);
});
test('what is written behind a piece does not move it', () => {
  const key = t => new Set(createNet(parse(t)).edges.filter(e => e.part !== 'out').map(e => e.key));
  for (const [a, b] of [['b', 'ba'], ['b*', 'b*a'], ['b*a', 'b*ab'], ['(ba)*', '(ba)*b']]) for (const k of key(a)) assert.ok(key(b).has(k), `${a} → ${b}: ${k}`);
});
test('a corner is made round and never further than its sides', () => { const p = bent([[0, 0], [4, 0], [4, 4]], 1); assert.deepEqual([p[0], p.at(-1)], [[0, 0], [4, 4]]); assert.ok(p.every(([x, y]) => x < 4.01 && y > -.01)); assert.ok(closest(p, 4, 0).d > .3); assert.ok(bent([[0, 0], [.4, 0], [.4, .4]], 5).every(([x, y]) => x < .41 && y > -.01)); });

/** Somebody who walks: go() straight on foot, turn() round at a disc as rails.js carries him. */
function walker(text, face = Math.PI) {
  const tree = parse(text), net = createNet(tree, { x: 3, z: -5, face }), log = [], on = new Proxy({}, { get: (_, k) => e => log.push([k, e]) }), walk = createWalk(net, { on });
  let at = null;
  const go = (px, py) => { const from = at ?? { x: px, y: py }, n = Math.max(1, Math.ceil(Math.hypot(px - from.x, py - from.y) / .12)); for (let i = 1; i <= n; i++) { const w = net.world(from.x + (px - from.x) * i / n, from.y + (py - from.y) * i / n); walk.feel(w.x, w.z); } at = { x: px, y: py }; };
  return {
    net, walk, log, go, along(e) { for (const [x, y] of e.pts) go(x, y); }, start() { go(0, 0); }, end() { const e = net.nodes[net.end]; go(e.x, e.y); }, disc(i = 0) { go(net.discs[i].x, net.discs[i].y); }, plate(l, i = 0) { const e = net.edges.filter(o => o.letter === l)[i]; go(e.plate.x, e.plate.y); },
    turn(i = 0) { const d = net.discs[i]; if (!walk.may(d)) return false; for (const s of round(net, d).stops) if (s.edge) walk.press(s.edge); at = { x: d.x, y: d.y }; const w = net.world(d.x, d.y); walk.feel(w.x, w.z); return true; },
    next() { const w = net.world(at.x, at.y); return walk.next(w.x, w.z); }, last: k => log.filter(e => e[0] === k).at(-1)?.[1], count: k => log.filter(e => e[0] === k).length
  };
}
test('whoever walks along the rails writes the word they give', () => {
  for (const t of TEXTS) for (const w of all(4)) for (const face of [Math.PI, .7]) {
    const r = route(createNet(parse(t)), w); if (!r.yes) continue;
    const f = walker(t, face); f.start(); for (const { i } of r.edges) f.along(f.net.edges[i]);
    assert.equal(f.last('end')?.word, w, `${t} ${w}`); assert.equal(f.count('wrong'), 0, `${t} ${w}`); assert.equal(f.count('end'), 1); assert.equal(f.count('back'), 0);
  }
});
test('straight on is no round, and every time he turns in is one more', () => {
  for (const n of [0, 1, 2, 7]) {
    const f = walker('a*'); f.start(); f.disc(); for (let i = 0; i < n; i++) assert.ok(f.turn()); f.end();
    assert.equal(f.last('end').word, 'a'.repeat(n)); assert.equal(f.count('step'), n);
  }
  const f = walker('(ba)*'); f.start(); f.disc(); f.turn(); f.turn(); f.end(); assert.equal(f.last('end').word, 'baba');
  const g = walker('b*a*'); g.start(); g.disc(0); g.turn(0); g.turn(0); g.disc(1); g.turn(1); g.end(); assert.equal(g.last('end').word, 'bba');
});
test('it begins at the >, and begins again there', () => {
  const f = walker('ba'); f.go(9, 2); f.plate('a'); f.end(); assert.deepEqual([f.count('ready'), f.count('step'), f.count('end')], [0, 0, 0]); assert.equal(f.next(), f.net.nodes[f.net.start], 'and until then he is sent there');
  f.go(9, 2); f.go(0, 2); f.start(); assert.equal(f.count('ready'), 1); f.plate('b'); f.go(2, 1.5); f.go(0, 1.2); f.start(); assert.equal(f.count('ready'), 2); assert.equal(f.walk.reading.word, '');
  f.plate('b'); f.plate('a'); f.end(); assert.equal(f.last('end').word, 'ba'); f.plate('b'); assert.equal(f.count('step'), 3, 'when it is over nothing is read'); f.start(); assert.equal(f.count('ready'), 3);
});
test('whoever goes away has done with his word: he does not end it when he comes over the end of the line later, from somewhere else', () => {
  for (const t of ['a*', '(ba)*', 'b*a*']) {
    const f = walker(t), { box, nodes, end } = f.net, e = nodes[end]; f.start(); f.go(0, -3); assert.equal(f.walk.reading.ready, false, `${t}: away, on the other side of its train`); f.go(e.x, -3); f.go(e.x, 0); f.go(e.x, 3); assert.equal(f.count('end'), 0, t); assert.equal(f.next(), nodes[f.net.start], 'and he is sent to the beginning');
    f.start(); f.go(1, box.y1 + 1); f.start(); f.end(); assert.equal(f.last('end').word, '', `${t}: a step aside is no way out`);
  }
});
test('nobody is ever stuck, and he is never told to go where he cannot', () => {
  /* past the first plate: the end is not reached, and he is sent back to it */
  const f = walker('ba'); f.start(); f.go(1, -1.2); f.go(6.5, -1.2); f.plate('a'); assert.equal(f.count('step'), 0); assert.equal(f.last('wrong').got, 'a'); f.end(); assert.equal(f.count('end'), 0); assert.deepEqual(f.next(), f.net.edges.find(e => e.letter === 'b').plate);
  f.go(5, 1.3); f.plate('b'); f.plate('a'); f.end(); assert.equal(f.last('end').word, 'ba');
  /* the other branch instead of the first one: one or the other, never both */
  const g = walker('a ∪ b'); g.start(); g.plate('a'); g.go(5, 0); g.plate('b'); assert.deepEqual(g.last('back'), { i: 0, word: '' }); g.end(); assert.equal(g.last('end').word, 'b');
  /* half a round on foot, and then straight on: a pair in brackets belongs together */
  const h = walker('(ba)*'); h.start(); h.plate('b'); const d = h.net.discs[0]; h.go(d.x, d.y); h.end(); assert.equal(h.count('end'), 0); const a = h.net.edges.find(e => e.letter === 'a').plate; assert.deepEqual(h.next(), a); h.plate('a'); h.disc(); h.end(); assert.equal(h.last('end').word, 'ba');
  /* and whoever leaves the round over the b has begun a second time: he is sent to its a */
  const o = walker('(ba)*'); o.start(); o.disc(); o.turn(); o.plate('b'); o.end(); assert.equal(o.count('end'), 0); assert.deepEqual(o.next(), a); o.plate('a'); o.disc(); o.end(); assert.equal(o.last('end').word, 'baba');
  /* he goes back over what he has read: nothing is read twice */
  const k = walker('ba'); k.start(); k.plate('b'); k.plate('a'); k.plate('b'); k.end(); assert.equal(k.last('end').word, 'ba'); assert.equal(k.count('step'), 2);
  /* a disc behind a plate he has not read yet */
  const m = walker('ba*'); m.start(); m.go(0, 1.4); m.go(m.net.discs[0].x, 1.4); m.disc(); assert.equal(m.turn(), false); assert.equal(m.count('step'), 0);
});
test('the picture shows all of a line, as large as the screen allows and clear of what lies on it', () => {
  for (const [w, h] of [[1280, 720], [1024, 768], [844, 390], [390, 844]]) for (const t of ['ba', '(ba)*', 'b*a*']) {
    const net = createNet(parse(t), { x: 24, z: -10 }), { x0, x1, y0, y1 } = net.box, points = [[x0, y0 - 2, 1.5], [x1, y0 - 2, 1.5], [x0, y1, 0], [x1, y1, 0]], free = { x: .9, low: -.4, high: .6 }, v = picture(net, points, { w, h, y: 1, free });
    const half = Math.max(Math.tan(55 * Math.PI / 360), Math.min(1, .62 * h / w)), D = Math.hypot(v.from.x - v.at.x, v.from.y - v.at.y, v.from.z - v.at.z), tilt = Math.asin((v.from.y - v.at.y) / D), c = net.page(v.at.x, v.at.z);
    const at = points.map(([x, y, up]) => { const n = c.y - y, deep = D + n * Math.cos(tilt) - up * Math.sin(tilt); return [(x - c.x) / deep / half / w * h, (n * Math.sin(tilt) + up * Math.cos(tilt)) / deep / half]; });
    for (const [x, y] of at) assert.ok(Math.abs(x) < .901 && y > -.401 && y < .601, `${t} ${w}×${h}: ${x} ${y}`);
    assert.ok(Math.max(...at.map(p => Math.abs(p[0]))) > .82 || Math.max(...at.map(p => p[1])) - Math.min(...at.map(p => p[1])) > .88, `${t} ${w}×${h}: it could be larger`);
  }
});

/* The actual feet, including their grip. A step is one frame, and the reader sees only the ground they reached. */
function feet(text, { x = 0, z = 0, hz = 30, halts, tries, wrong = () => assert.fail('wrong plate'), ...size } = {}) {
  const net = createNet(typeof text === 'string' ? parse(text) : text, size), log = [], walk = createWalk(net, { on: { step: a => log.push(a.letter), wrong, end: a => log.push('>' + a.word) } });
  const runner = createRunner(net, d => log.push('*' + d.path), { plays: () => walk.reading.ready && !walk.reading.over, halts, tries }), m = motor(x, z), b = m.body, dt = 1 / hz;
  let hand;
  const world = { solids: [], beforeDrive: (m, w, dt) => runner.drive(m, w, dt, hand) };
  function step(x = 0, z = 0, { jump, dash, stick } = {}) {
    hand = stick; drive(m, world, { x, z, jump, dash }, dt); walk.feel(b.x, b.z, runner.back);
  }
  const go = (x, z, until = () => walk.reading.over, opts) => {
    for (let i = 0; i < hz * 10; i++) {
      step(x, z, opts);
      assert.ok(b.grounded && !m.flight, 'on his feet');
      if (runner.on && b.x >= 0) assert.ok(Math.min(...net.edges.map(e => closest(e.pts, b.x, b.z).d)) < .3 * net.s, 'between the rails');
      if (until(b)) return;
    }
    assert.fail(`${text} stopped at ${b.x}, ${b.z}: ${log}`);
  };
  return { m, b, net, runner, walk, log, go, step, still: () => runner.waiting, tap(p) { runner.pointed(p.x, p.y).along(m); } };
}

test('holding through a camera turn and changing his mind: the same fingers keep him going, a new push uses the picture now', () => {
  for (const text of ['ba', 'a*', '(ba)*', 'a*b*', '(a ∪ b)*a', '(a*b*)*']) {
    const f = feet(text, { x: -1.6 }), stick = { x: 0, y: -1, yaw: Math.PI / 2 };
    f.go(1, 0, b => b.x > .8, { stick });
    f.go(-1, 0, b => b.x > 2.4, { stick: { x: .1, y: -.995, yaw: -Math.PI / 2 } });
    assert.ok(f.runner.on);
    const x = f.b.x;
    f.step(1, 0, { stick: { x: -1, y: 0, yaw: Math.PI } }); assert.ok(f.b.x < x);
    f.go(1, 0);
    assert.deepEqual(f.log, text === 'ba' ? ['b', 'a', '>ba'] : text === '(a ∪ b)*a' ? ['a', '>a'] : ['>']);
  }
});

test('both ways into a round, at ten, thirty and sixty frames a second. Each plate once, and the held key stays on the disc', () => {
  for (const hz of [10, 30, 60]) for (const text of ['a*', '(ba)*']) {
    const f = feet(text, { hz }), d = f.net.discs[0], word = text === 'a*' ? 'a' : 'ba';
    f.go(1, 0, b => b.x > d.x - .6);
    f.step(0, 1); assert.equal(f.runner.light.part, 'round');
    let ran = 0;
    f.go(0, 1, () => { if (f.m.act === 'run' && f.m.speed > RUN) ran++; return f.still(); });
    assert.ok(ran > hz); assert.equal(f.walk.reading.word, word);
    for (let k = 0; k < hz; k++) f.step(0, 1);
    assert.ok(Math.hypot(f.b.x - d.x, f.b.z) < .04 && Math.sin(f.m.yaw) > .6 && Math.cos(f.m.yaw) > .3);
    f.runner.round(d); f.go(0, 0, f.still); f.go(1, 0);
    assert.deepEqual(f.log, ['*', ...word, '*', ...word, '>' + word + word]);
  }
});

test('two forks wait separately. He sees the branch before going, and can follow a different one back from the join', () => {
  const f = feet('(a ∪ b)(a ∪ b)');
  f.go(1, 0, f.still); const x = f.b.x;
  for (let i = 0; i < 12; i++) f.step(1);
  assert.ok(Math.abs(x - TRACK.lead) < .03 && f.b.x === x);
  f.step(0, -1); assert.equal(f.runner.light.path, '0.0'); assert.equal(f.b.x, x);
  f.go(0, -1, f.still); assert.equal(f.walk.reading.word, 'a');
  f.go(-1, 0, f.still); assert.ok(f.b.x < f.net.nodes[f.net.end].x / 2);
  f.go(0, 1, b => b.z > .85); assert.ok(f.b.x < f.net.nodes[f.net.end].x / 2);
  f.go(1, 0, f.still); f.go(0, 1);
  assert.equal(f.walk.reading.word, 'ab');
});

test('a fork on a round looks along the two branches. The arm behind him does not take the up key', () => {
  const f = feet('(a ∪ b)*a'), d = f.net.discs[0];
  f.go(1, 0, b => b.x > d.x - .3);
  for (const z of [-1, 1]) {
    f.runner.round(d); f.go(0, 0, f.still); assert.ok(f.b.z > 3);
    f.go(0, z, f.still); assert.ok(Math.hypot(f.b.x - d.x, f.b.z) < .04);
  }
  f.go(1, 0); assert.deepEqual(f.log, ['*0', 'a', '*0', 'b', 'a', '>aba']);
});

test('taps go by the points, including a change of branch, the second round and the inner one', () => {
  const loop = feet('(ba)*'); loop.step(); loop.tap({ x: loop.net.discs[0].x, y: 1.6 });
  loop.go(0, 0, loop.still); assert.equal(loop.walk.reading.word, 'ba');
  for (const [text, letters, word] of [['a ∪ b', 'ab', 'b'], ['a*b*', 'b', 'b'], ['(ba)*', 'aa', 'baba'], ['(a ∪ b)*a', 'b', 'ba'], ['(a*b*)*', 'ab', 'ab']]) {
    const f = feet(text, { fit: 17.4, tall: 6.4 }); f.step();
    for (const l of letters) {
      const p = f.net.edges.find(e => e.letter === l).plate; f.tap(p);
      let visited = false; f.go(0, 0, b => { visited ||= Math.hypot(b.x - p.x, b.z - p.y) < .2; return f.still(); });
      assert.ok(visited, text);
    }
    f.tap(f.net.nodes[f.net.end]); f.go(0, 0);
    assert.equal(f.walk.reading.word, word, text);
  }
});

test('a gap has no rail, even with a tap beyond it. One push back leaves it', () => {
  const f = feet(['cat', ['sym', 'a'], null, ['sym', 'b']]);
  f.go(1, 0, f.still); const x = f.b.x; assert.ok(x < f.net.gaps[0].x);
  f.tap(f.net.nodes[f.net.end]); f.step(); assert.equal(f.b.x, x); assert.deepEqual(f.log, ['a']);
  f.step(-1); assert.ok(f.b.x < x);
});

test('jump, end and one sustained push across let him off. Flicks in opposite directions and standing on the plate do not', () => {
  const f = feet('ba', { hz: 60 }); f.go(1, 0, b => b.x > 2.45);
  for (let i = 0; i < 300; i++) { f.step(i % 2 ? 1 : -1); assert.ok(f.runner.on); }
  for (let i = 0; i < 180; i++) f.step(0, i % 2 ? 1 : -1);
  for (let i = 0; i < 120; i++) f.step();
  assert.ok(f.runner.on); assert.deepEqual(f.log, ['b']);
  for (let i = 0; i < 14; i++) f.step(0, 1);
  assert.equal(f.b.z.toFixed(2), '0.00'); assert.ok(f.runner.on);
  f.step(0, 1); assert.ok(!f.runner.on && f.b.vz > 0);
  const a = feet('a*'); a.go(1, 0, b => b.x > 3.6); a.go(0, 1, b => b.z > 1);
  a.step(0, 1, { jump: true }); assert.ok(!a.runner.on && !a.b.grounded && !a.runner.led);
  const g = feet('ba'); g.go(1, 0, () => !g.runner.on); assert.ok(g.walk.reading.over);
});

test('a diagonal crossing never takes even one step', () => {
  for (const z of [-1, 1]) {
    const f = feet('a*', { x: 1, z: 2 * z });
    for (let i = 0; i < 48; i++) { f.step(.8, -.6 * z); assert.equal(f.runner.on, false); }
  }
});

test('whoever only stops on a track goes where he pushes, all eight ways. It holds whoever has come over the >, also after a hop and when he comes back', () => {
  for (const text of ['ba', 'a∪b', 'a*', '(ba)*']) for (const e of createNet(parse(text)).edges) for (const u of [.2, .5, .8]) for (let i = 0; i < 8; i++) {
    const p = point(e.pts, e.length * u), a = i * Math.PI / 4, x = Math.cos(a), z = Math.sin(a); if (p.x < 1.1 && x > .4) continue;   /* so near the > he means the line */
    const f = feet(text, { x: p.x, z: p.y, hz: 60, wrong() {} }); for (let k = 0; k < 20; k++) f.step();
    assert.ok(!f.runner.on || p.x < 1.1); for (let k = 0; k < 36; k++) f.step(x, z);
    assert.ok((f.b.x - p.x) * x + (f.b.z - p.y) * z > 2.4 && Math.abs((f.b.x - p.x) * z - (f.b.z - p.y) * x) < .06, `${text}, ${e.part}, ${i * 45}°`);
  }
  const past = feet('a*', { x: -2, tries: () => false }); for (let k = 0; k < 30; k++) { past.step(1); assert.ok(!past.runner.on, 'he has other business, and only runs over the >'); }
  /* a hop: he comes down on the line, and it still leads him. Off to the side and back: along it he is taken again, and his word goes on */
  const f = feet('(ba)*'), d = f.net.discs[0]; f.go(1, 0, b => b.x > 1.5); f.step(1, 0, { jump: true }); while (!f.b.grounded) f.step(1, 0); f.step(1, 0); assert.ok(f.runner.on);
  f.go(1, 0, b => b.x > d.x - .5); f.go(0, 1, f.still); assert.equal(f.walk.reading.word, 'ba');
  f.go(1, 0, b => b.x > d.x + 1.2); f.go(0, -1, b => !f.runner.on && b.z < -.8); f.step(); f.step(); f.go(0, 1, b => b.z > -.2); f.step(); f.step(); assert.ok(!f.runner.on); f.step(1, 0); assert.ok(f.runner.on); f.go(1, 0); assert.equal(f.log.at(-1), '>ba');
});

test('what he pushes on the way counts at the points: again, on, or the upper branch, without a stop. A round is a sprint, and the second one is no slower', () => {
  const f = feet('a*', { hz: 60 }), d = f.net.discs[0], home = () => { let n = 0, least = 9; f.go(0, 0, () => { n++; if (n > 25 && f.b.z > .6) least = Math.min(least, f.m.speed); return f.still(); }); assert.ok(least > 1.5 * RUN, `he never slows down: ${least}`); return n; };
  f.go(1, 0, b => b.x > d.x - .5); f.step(0, 1); f.step(0, 1); const first = home(); f.step(0, 1); f.step(0, 1); const second = home();
  assert.ok(second <= first + 1 && second < 100, `${first}, ${second} frames`);
  /* the same key a second time while he is still under way: once more, and he does not stand on the disc */
  f.step(0, 1); f.step(0, 1); f.step(); f.go(0, 0, () => f.walk.reading.word === 'aaa'); f.step(0, 1); f.step(0, 1); f.step(); let stood = 0;
  f.go(0, 0, () => { if (f.still()) stood++; return f.walk.reading.word === 'aaaa'; }); assert.equal(stood, 0); f.go(0, 0, f.still); assert.equal(f.walk.reading.word, 'aaaa');
  for (const text of ['a*', '(ba)*', '(aba)*']) for (const at of [2, 3, 4, 5]) {   /* wherever on the round he presses it again */
    const h = feet(text, { hz: 60 }), e = h.net.discs[0]; h.go(1, 0, b => b.x > e.x - .5); h.step(0, 1); h.step(0, 1); let n = 0; h.go(0, 0, () => ++n > at * 14); if (h.still()) continue;
    h.step(0, 1); h.step(0, 1); h.step(); h.go(0, 0, () => { assert.ok(!h.still(), `${text}, ${at}: he stopped`); return h.log.filter(l => l === '*0' || l === '*').length > 1; });
  }
  const two = feet('a*', { hz: 60 }); two.go(1, 0, b => b.x > d.x - .5); for (const z of [1, 1, 0, 0, 1, 1]) two.step(0, z); two.go(0, 0, two.still); assert.equal(two.walk.reading.word, 'a', 'twice at once, as one does to run, is one round');
  /* on: the key to the right, held before he is home */
  f.step(0, 1); f.step(0, 1); f.step(); f.go(0, 0, b => b.x < d.x && b.z < 2.5 && b.z > .3); f.go(1, 0, () => { assert.ok(!f.still()); return f.walk.reading.over; }); assert.equal(f.log.at(-1), '>aaaaa');
  for (const text of ['a*', '(ba)*', '(abab)*']) for (const z of [-.45, -.2, .2, .45]) { const h = feet(text); h.go(1, z); assert.equal(h.log.at(-1), '>', `${text}: a crooked thumb goes on, and not round`); }
  const g = feet('(a ∪ b)(a ∪ b)'); g.go(1, 0, b => b.x > .3); g.go(1, -1, () => { assert.ok(!g.still()); return g.b.x > 4; }); assert.equal(g.walk.reading.word, 'a'); g.go(1, 0, g.still); assert.equal(g.walk.reading.word, 'a', 'and straight ahead is no answer');
});

test('when a round is what he is asked for he stops on the disc, also with the key held. The next push goes on', () => {
  let asked = true; const f = feet('a*', { halts: () => asked }); f.go(1, 0, f.still); assert.ok(Math.abs(f.b.x - f.net.discs[0].x) < .04); for (let i = 0; i < 40; i++) f.step(1); assert.ok(f.still());
  f.step(); f.go(1, 0); assert.equal(f.log.at(-1), '>'); asked = false; const g = feet('a*', { halts: () => asked }); g.go(1, 0); assert.equal(g.log.at(-1), '>');
});

test('the push for a branch does not carry him off at the end, and whoever turns round takes his letter back', () => {
  const f = feet('a ∪ b'); f.go(1, 0, f.still); f.go(0, -1); for (let i = 0; i < 60; i++) f.step(0, -1); assert.ok(Math.abs(f.b.z) < .03, 'he stands at the end'); f.step(); for (let i = 0; i < 20; i++) f.step(0, -1); assert.ok(f.b.z < -1.5, 'and goes where he pushes next');
  const g = feet('(ba)*'), d = g.net.discs[0]; g.go(1, 0, b => b.x > d.x - .5); g.go(0, 1, () => g.walk.reading.word === 'b'); g.go(1, 0, b => b.z < 2.5 && b.x > d.x); assert.equal(g.walk.reading.word, ''); g.step(); g.go(0, -1, g.still);
  g.step(); g.go(1, 0); assert.equal(g.log.at(-1), '>', 'half a round is none');
});

test('somebody who pushes anything: every train he makes is a word of the expression, the letters he ran over, and he always finds to the end', () => {
  const dirs = [[1, 0], [1, 0], [1, -1], [1, 1], [0, -1], [0, 1], [-1, 0], [-1, 1], [0, 0], [0, 0]];
  for (const text of ['ba', 'a∪b', 'a*', '(ba)*', 'b*a*', '(a∪b)*a', '(a*b*)*', 'a(ba)*b', '((ab)*b)*', '(aa∪bb)*', 'a*∪b*∪ab', '((a*)*)*', '(a∪(ba)*)b', 'ab*a∪b', ['star', ['cat', ['sym', 'b'], null]]]) for (const hz of [10, 30, 60]) {
    let r = 11 + hz; const chance = () => (r = (r * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff, of = l => l[Math.floor(chance() * l.length)];
    const f = feet(text, { hz, fit: 17.4, tall: 6.4, least: 0, wrong: () => assert.ok(!f.runner.on || hopped, 'only whoever hops off can come to a plate that is not next') }), { net, walk, runner, b, log } = f; let hopped = false, ends = 0, seen = 0;
    const step = (...a) => { f.step(...a); assert.ok(Number.isFinite(b.x + b.z)); for (; seen < log.length; seen++) if (log[seen][0] === '>') { ends++; assert.ok(route(net, log[seen].slice(1)).yes, `${text}: ${log[seen]}`); } };
    for (let k = 0; k < 160; k++) {
      const c = chance(), [x, z] = of(dirs), l = Math.hypot(x, z) || 1, d = net.discs.find(o => Math.hypot(o.x - b.x, o.y - b.z) < .8 * net.s + .1), n = Math.ceil((.05 + chance() * .6) * hz);
      if (c < .1 && d && walk.may(d)) for (let q = 0; q < 4; q++) { runner.round(d); step(); }
      else if (c < .15 && runner.on) { const p = of(of(net.edges).pts); runner.pointed(...p)?.along(f.m); for (let q = 0; q < 2 * hz; q++) step(); }
      else for (let q = 0; q < n; q++) { const jump = c > .97 && !q; hopped ||= jump; step(x / l, z / l, { jump, dash: c > .8 }); }
      if (!runner.on && chance() < .6) { b.x = -1; b.z = b.vx = b.vz = 0; hopped = false; step(); }
    }
    for (let k = 0; k < 9 && !walk.reading.over && typeof text === 'string'; k++) {
      if (!runner.on) { b.x = -1; b.y = b.z = b.vx = b.vz = 0; for (let i = 0; i < hz; i++) step(); }
      const due = net.edges.filter(e => e.plate && walk.levels.at(-1).reach.has(e.from)), p = k % 2 && due.length ? of(due).plate : net.nodes[net.end]; runner.pointed(p.x, p.y).along(f.m); for (let i = 0; i < 6 * hz && !walk.reading.over; i++) step();
    }
    assert.ok(typeof text !== 'string' || walk.reading.over, `${text}: ${log.slice(-9)}`);
  }
});

test('packed into the strip at the telegraph, even the smallest lines have a step on each plate at ten frames a second', () => {
  const size = { fit: 17.4, tall: 6.4, least: 0, hz: 10 };
  const full = 'ab'.repeat(8), straight = feet(full, size);
  straight.go(1, 0, () => straight.walk.reading.over, { dash: true }); assert.equal(straight.walk.reading.word, full);
  for (const text of ['a*'.repeat(8), 'a*∪b*∪a*∪b*∪a*', '((((a*)*)*)*)*']) {
    const f = feet(text, size); f.step();
    assert.ok(f.net.fits && f.net.s < .5, text);
    const target = f.net.edges.filter(e => e.plate).at(-1);
    f.tap(target.plate); f.go(0, 0, f.still);
    assert.deepEqual(f.log.filter(v => !v.startsWith('*')), [target.letter]);
    f.tap(f.net.nodes[f.net.end]); f.go(0, 0, () => !f.runner.on);
    assert.ok(f.walk.reading.over, text);
  }
});
