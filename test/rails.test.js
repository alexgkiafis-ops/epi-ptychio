/* The rails of an expression without a picture (src/courses/k25/land/track.js): they give the words of the expression and no others, every piece has room, a star is a round beside
   the line that comes back to where it began, and the word is always the way behind him. The tests with feet() put the real motor on those rails (along.js). Whoever does anything at any moment: test/anyhow.test.js. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { TRACK, bent, chain, closest, createNet, createWalk, picture, pieces, point, room, round, route, shaded, spell, within } from '../src/courses/k25/land/track.js';
import { createRunner } from '../src/courses/k25/land/along.js';
import { drive, motor, RUN } from '../src/player/motor.js';
import { accepts, parse, print } from '../src/theory/regex.js';
import { half } from '../src/courses/k25/plain/wire-text.js';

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

/** His word alone, without his feet: over(edge, dir, to) along an edge as far as that. */
function walker(text) {
  const net = createNet(parse(text)), log = [], walk = createWalk(net, { on: new Proxy({}, { get: (_, k) => e => log.push([k, e]) }) });
  return {
    net, walk, log, get word() { return walk.reading.word; }, edge: l => net.edges.find(e => (e.letter ?? e.part) === l), last: k => log.findLast(e => e[0] === k)?.[1], count: k => log.filter(e => e[0] === k).length,
    over(e, dir = 1, to = dir > 0 ? e.length : 0) { const from = dir > 0 ? 0 : e.length; walk.go(e, dir); for (let i = 0; i <= 20; i++) walk.on(e, from + (to - from) * i / 20); }
  };
}
test('whoever walks along the rails writes the word they give, and back it is taken off again, letter by letter', () => {
  for (const t of TEXTS) for (const w of all(4)) {
    const f = walker(t), r = route(f.net, w); if (!r.yes) continue;
    f.walk.begin(); let n = 0; for (const e of r.edges) { f.over(e); if (e.letter) n++; assert.equal(f.word, w.slice(0, n), `${t} ${w}`); }
    f.walk.end(); assert.equal(f.last('end').word, w); assert.ok(f.walk.reading.over && f.walk.next(0, 0) === null); assert.equal(f.count('back'), 0);
    f.walk.open(); while (f.walk.trail.length > 1) { const [e] = f.walk.back(f.walk.trail.at(-1).from), letters = f.word; f.over(f.walk.trail.at(-1), -1); f.over(e, -1, e.length); assert.ok(letters.startsWith(f.word), `${t} ${w}: ${letters} → ${f.word}`); assert.ok(r.edges.includes(e), 'he goes back the way he came'); }
    assert.equal(f.word, '');
  }
});
test('bright is what can still come after a letter, dark is what cannot: rails, plates, discs and the signs of the expression', () => {
  /* [as he has written it, which letter, counted from the left, the letters whose plates are dark then, how many discs, what is dark of the text] */
  for (const [text, n, plates, discs, signs] of [
    ['a*b*', 0, '', 0, ''], ['a*b*', 1, 'a', 1, 'a*'], ['a∪b', 0, 'ab', 0, 'a∪b'], ['a∪b', 1, 'ab', 0, 'a∪b'], ['(ba)*', 0, '', 0, ''], ['(ba)*', 1, '', 0, ''], ['ba', 0, 'b', 0, 'b'], ['ba', 1, 'ba', 0, 'ba'],
    ['(a*b*)*', 0, '', 0, ''], ['(a*b*)*', 1, '', 0, ''], ['(a*b)*a', 0, '', 0, ''], ['(a*b)*a', 1, '', 0, ''], ['(a*b)*a', 2, 'aba', 2, '(a*b)*a'], ['a*∪b*', 0, 'b', 1, '∪b*'], ['((a))**b', 1, 'ab', 1, '((a))**b']
  ]) {
    const tree = half(text), net = createNet(tree), letters = net.edges.filter(e => e.letter !== null).sort((a, b) => a.path < b.path ? -1 : 1), { nodes, edges } = net.ahead(letters[n]), off = e => !edges.has(e), at = `${text} after letter ${n}`, list = pieces(text, tree);
    assert.equal(letters.filter(off).map(e => e.letter).join(''), plates, at); assert.equal(net.discs.filter(d => !nodes.has(d.n)).length, discs, at);
    assert.equal(list.map(o => o.text.trim()).join(''), text, 'the board says what he has written'); const dark = shaded(net, list, e => +off(e)); assert.equal(list.filter((_, i) => dark[i]).map(o => o.text.trim()).join(''), signs, at);
    if (!plates) assert.ok(!net.edges.some(off), `${at}: nothing at all is dark, not even the way in`);
    /* what still lies before him is bright, and leads to the end */
    for (let k = letters[n].to; k !== net.end;) { const e = net.out(k).find(e => e.part !== 'round') ?? net.out(k)[0]; assert.ok(!off(e), at); k = e.to; }
  }
  const { edges } = createNet(half('a*b*')), net = createNet(half('a*b*')), b = net.edges.find(e => e.letter === 'b'), off = net.edges.filter(e => !net.ahead(b).edges.has(e)); assert.ok(off.length > 4 && off.length < edges.length && Math.max(...off.flatMap(e => e.pts.map(p => p[0]))) < net.discs[1].x, 'on a*b* all of it lies before the disc of b');
  assert.equal(pieces('a∪', half('a∪')), null, 'what is not finished has no parts yet');
  const f = walker('a*b*'), way = w => { f.walk.begin(); for (const e of route(f.net, w).edges) f.over(e); }; way('aab'); assert.equal(f.walk.ahead(0), null); assert.equal(f.walk.ahead(2), f.net.ahead(f.edge('a'))); assert.equal(f.walk.ahead(3), f.net.ahead(f.edge('b'))); f.walk.drop(); assert.equal(f.walk.ahead(3), null, 'no train, no difference');
});
test('what hangs on the train is not dark: only what he has passed by, and a star that is over', () => {
  for (const [text, word, dark] of [['ba', 'b', ''], ['ba', 'ba', ''], ['a∪b', 'a', 'b'], ['a∪b', 'b', 'a'], ['a*b*', 'a', ''], ['a*b*', 'ab', 'a'], ['a*b*', 'b', 'a'], ['(ba)*', 'ba', ''], ['a(ba)*b', 'ab', 'ba'], ['(a∪b)*a', 'ba', 'ab'], ['(a∪b)*a', 'b', ''], ['ab*a∪b', 'aa', 'bb'], ['(a∪b)b', 'ab', 'b']]) {
    const tree = half(text), f = walker(text); f.walk.begin(); for (const e of route(f.net, word).edges.filter((e, i, l) => i <= l.findLastIndex(o => o.letter !== null))) f.over(e); assert.equal(f.word, word);
    const off = f.net.edges.filter(e => e.letter !== null && f.walk.shut(e, word.length)).sort((a, b) => a.path < b.path ? -1 : 1); assert.equal(off.map(e => e.letter).join(''), dark, `${text} after ${word}`);
    if (text === 'a∪b') assert.deepEqual(shaded(f.net, pieces(text, tree), e => +f.walk.shut(e, 1)), word === 'a' ? [0, 1, 1] : [1, 1, 0], 'on the board too the one he has taken is the bright one');
    assert.ok(f.net.edges.every(e => !f.walk.shut(e, 0))); f.walk.drop(); assert.ok(f.net.edges.every(e => !f.walk.shut(e, word.length)));
  }
});
test('a letter belongs to the word from the near edge of its plate on, whichever way he walks, and whoever turns round on it does not make it flicker', () => {
  const f = walker('ba'), b = f.edge('b'), near = b.at - TRACK.plate / 2; f.walk.begin(); f.over(f.net.edges[0]); f.walk.go(b, 1);
  f.walk.on(b, near - .01); assert.equal(f.word, ''); f.walk.on(b, near + .01); assert.equal(f.word, 'b'); for (const m of [-.05, .05, -.09]) f.walk.on(b, near + m); assert.deepEqual([f.count('step'), f.count('back')], [1, 0]);
  f.walk.on(b, near - .11); assert.equal(f.word, ''); assert.deepEqual(f.last('back'), { i: 0, word: '' }); f.walk.on(b, near - .05); f.walk.on(b, near + .01); assert.equal(f.count('step'), 2);
});
test('back past a disc go all the letters that were won there, also in a star of stars, and at a meeting of branches he goes back by the one he came by', () => {
  const f = walker('(a*b*)*'), { discs } = f.net, way = w => { f.walk.begin(); for (const e of route(f.net, w).edges) f.over(e); return f; }, back = n => { const [e] = f.walk.back(n); f.over(e, -1, e.length); return f.word; };
  way('aabab'); const outer = discs.find(d => d.path === ''); assert.equal(back(outer.n), '', 'all of it was won at the outer one');
  const g = walker('a*b*'); g.walk.begin(); for (const e of route(g.net, 'aabb').edges) g.over(e); const [x, y] = g.net.discs; g.over(g.walk.back(y.n)[0], -1, 0); assert.equal(g.word, 'aa'); g.over(g.walk.back(x.n)[0], -1, 0); assert.equal(g.word, '');
  const h = walker('a* ∪ b*'); h.walk.begin(); for (const e of route(h.net, 'bb').edges) h.over(e); const join = h.net.edges.find(e => e.to === h.net.end).from; assert.deepEqual(h.walk.back(join).map(e => e.path), ['1']);
  h.walk.drop(); h.walk.enter(h.net.edges.find(e => e.to === h.net.end), 1); assert.deepEqual(h.walk.back(join).map(e => e.path), ['0', '1'], 'whoever has come in at the end has come by none');
});
test('where no letter is missing the word begins wherever he comes in. Where one is, there is no train', () => {
  const out = net => net.edges.find(e => e.to === net.end);
  for (const [t, ready] of [['a*', true], ['(ba)*', true], ['a*b*', true], ['ba', false], ['a ∪ b', false], ['ba*', false], ['a ∪ ε', true], ['a* ∪ b*', true]]) {
    const f = walker(t), { net, walk } = f; assert.equal(walk.enter(out(net), .5), ready, t); assert.equal(walk.reading.ready, ready); assert.deepEqual([f.count('ready'), f.count('end')], [+ready, 0]); assert.equal(walk.next(0, 0), ready ? net.nodes[net.end] : net.nodes[net.start]);
    for (const d of net.discs) { walk.drop(); assert.equal(walk.may(d.n), t !== 'ba*', t); assert.equal(walk.meet(d.n), t !== 'ba*'); }
  }
  /* before the letter that is missing it begins, without the > */
  const f = walker('ba'), b = f.edge('b'); f.walk.go(b, -1); f.walk.on(b, b.length); assert.ok(!f.walk.reading.ready); f.walk.on(b, .1); assert.ok(f.walk.reading.ready); f.over(b); assert.equal(f.word, 'b');
  /* he has stepped off and on again: where his trail leads his train waits for him, and where it does not it goes */
  const g = walker('ba*'); g.walk.begin(); g.over(g.net.edges[0]); g.over(g.edge('b')); assert.ok(g.walk.may(g.net.discs[0].n)); assert.ok(g.walk.enter(out(g.net), .5)); assert.equal(g.word, 'b'); assert.ok(g.walk.enter(g.net.edges[0], .5)); assert.equal(g.word, '');
  const h = walker('ba'); h.walk.begin(); h.over(h.net.edges[0]); h.over(h.edge('b')); assert.ok(!h.walk.enter(out(h.net), .5), 'past the a, which nobody has read'); assert.deepEqual([h.word, h.walk.reading.ready, h.count('gone')], ['', false, 1]);
});
test('whoever goes away has done with it', () => { for (const t of ['a*', '(ba)*', 'b*a*']) { const { net, walk } = walker(t), at = (x, y) => { const w = net.world(x, y); return walk.gone(w.x, w.z); }; assert.ok(!at(0, 0) && !at(net.box.x1 + 1.6, 0) && !at(3, net.box.y1 + 1.6)); assert.ok(at(0, net.box.y0 - 1.8) && at(-3.2, 0) && at(3, net.box.y1 + 1.8), t); } });
test('the picture shows all of a line, as large as the screen allows and clear of what lies on it', () => {
  for (const [w, h] of [[1280, 720], [1024, 768], [844, 390], [390, 844]]) for (const t of ['ba', '(ba)*', 'b*a*']) {
    const net = createNet(parse(t), { x: 24, z: -10 }), { x0, x1, y0, y1 } = net.box, points = [[x0, y0 - 2, 1.5], [x1, y0 - 2, 1.5], [x0, y1, 0], [x1, y1, 0]], free = { x: .9, low: -.4, high: .6 }, v = picture(net, points, { w, h, y: 1, free });
    const half = Math.max(Math.tan(55 * Math.PI / 360), Math.min(1, .62 * h / w)), D = Math.hypot(v.from.x - v.at.x, v.from.y - v.at.y, v.from.z - v.at.z), tilt = Math.asin((v.from.y - v.at.y) / D), c = net.page(v.at.x, v.at.z);
    const at = points.map(([x, y, up]) => { const n = c.y - y, deep = D + n * Math.cos(tilt) - up * Math.sin(tilt); return [(x - c.x) / deep / half / w * h, (n * Math.sin(tilt) + up * Math.cos(tilt)) / deep / half]; });
    for (const [x, y] of at) assert.ok(Math.abs(x) < .901 && y > -.401 && y < .601, `${t} ${w}×${h}: ${x} ${y}`);
    assert.ok(Math.max(...at.map(p => Math.abs(p[0]))) > .82 || Math.max(...at.map(p => p[1])) - Math.min(...at.map(p => p[1])) > .88, `${t} ${w}×${h}: it could be larger`);
  }
});

test('whoever turns back knows beforehand which letters go next: the last one, or all of a disc', () => {
  const at = (text, plan) => { const f = feet(text); for (const [x, z, until] of plan) { f.go(x, z, b => until(f, b)); f.step(); f.step(); } return f; }, still = f => f.still(), stop = [1, 0, f => f.runner.ends], near = (n, d) => (f, b) => Math.abs(b.x - f.net.discs[n].x) < d;
  const ba = at('ba', [stop]); assert.equal(ba.runner.keeps, null, 'at the end nothing is lost yet'); ba.step(-1); assert.equal(ba.word, 'ba'); assert.equal(ba.runner.keeps, 1); ba.go(-1, 0, () => ba.word === 'b'); assert.equal(ba.runner.keeps, 0); ba.step(); ba.step(1); assert.equal(ba.runner.keeps, null, 'and going on he loses nothing');
  const s = at('a*b*', [[1, 0, near(0, .5)], [0, 1, still], [0, 1, still], [1, 0, near(1, .5)], [0, 1, still], stop]); assert.equal(s.word, 'aab'); s.go(-1, 0, () => s.still()); assert.ok(near(1, .1)(s, s.b)); assert.equal(s.word, 'aab', 'he stands at the disc of b, and has lost nothing'); assert.equal(s.runner.keeps, 2);
  s.step(); s.go(-1, 0, () => s.word === 'aa'); assert.equal(s.runner.keeps, 0, 'both a at once');
});
test('where he may choose nothing points at one of the branches', () => {
  const to = (text, x) => { const f = feet(text); f.go(1, 0, b => b.x > x || f.still()); return [f.walk.next(), f.net]; };
  for (const t of ['a∪b', 'a*', '(ba)*']) { const [p, net] = to(t, 1); assert.equal(p, net.nodes[net.end], t); } const [p, net] = to('ba', 1); assert.equal(p, net.edges.find(e => e.letter === 'b').plate);
});

/* The actual feet, including their grip. A step is one frame, and the reader sees only the ground they reached. */
function feet(text, { x = 0, z = 0, hz = 30, halts, ...size } = {}) {
  const net = createNet(typeof text === 'string' ? parse(text) : text, size), log = [], says = [], walk = createWalk(net, { on: { step: a => log.push(a.letter), end: a => log.push('>' + a.word) } });
  const runner = createRunner(walk, { halts, on: { turn: d => log.push('*' + d.path), wrong: e => says.push(e?.letter ?? 'end'), knock: () => says.push('disc'), torn: () => says.push('torn'), against: () => says.push('against') } }), m = motor(x, z), b = m.body, dt = 1 / hz;
  let hand;
  const world = { solids: [], beforeDrive: (m, w, dt) => runner.drive(m, w, dt, hand) };
  function step(x = 0, z = 0, { jump, dash, stick } = {}) {
    hand = stick; drive(m, world, { x, z, jump, dash }, dt); runner.feel();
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
  const pass = (n, x, z) => { for (let i = 0; i < n; i++) step(x, z); };
  return { m, b, net, runner, walk, log, says, go, step, pass, still: () => runner.waiting, tap(p) { runner.pointed(p.x, p.y).along(m); }, get word() { return walk.reading.word; }, disc: (i = 0) => net.discs[i], end: net.nodes[net.end] };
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
    f.step(0, 1); assert.equal(f.runner.ring, d, 'he sees which way, or is on it');
    let ran = 0;
    f.go(0, 1, () => { if (f.m.act === 'run' && f.m.speed > RUN) ran++; return f.still(); });
    assert.ok(ran > hz); assert.equal(f.walk.reading.word, word);
    for (let k = 0; k < hz; k++) f.step(0, 1);
    assert.ok(Math.hypot(f.b.x - d.x, f.b.z) < .04 && Math.sin(f.m.yaw) > .6 && Math.cos(f.m.yaw) > .3);
    f.runner.round(d); f.go(0, 0, f.still); f.go(1, 0);
    assert.deepEqual(f.log, ['*', ...word, '*', ...word, '>' + word + word]);
  }
});

test('two forks wait separately. He sees the branch before going, and back he is never asked: it is the one he came by', () => {
  const f = feet('(a ∪ b)(a ∪ b)');
  f.go(1, 0, f.still); const x = f.b.x; f.pass(12, 1);
  assert.ok(Math.abs(x - TRACK.lead) < .03 && f.b.x === x); assert.deepEqual(f.runner.asks.map(e => e.path), ['0.0', '0.1']);
  f.step(); f.step(1); assert.deepEqual(f.says, ['torn'], 'squarely between them is no answer, but it is answered'); assert.equal(f.b.x, x);
  f.step(0, -1); assert.equal(f.runner.light.path, '0.0'); assert.equal(f.b.x, x);
  f.go(0, -1, f.still); assert.equal(f.word, 'a'); let least = 9;
  f.go(-1, 0, b => { least = Math.min(least, b.z); return b.x < x - .3; }); assert.ok(least < -.9, 'over a'); assert.equal(f.word, '');
  f.go(-1, 0, f.still); assert.ok(Math.abs(f.b.x) < .04, 'and to the >'); f.step(); f.go(1, 0, f.still); f.go(0, 1, f.still); f.step(); f.go(0, 1); assert.equal(f.word, 'bb');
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
  for (let i = 0; i < 19; i++) f.step(0, 1);
  assert.equal(f.b.z.toFixed(2), '0.00'); assert.ok(f.runner.on);
  f.step(0, 1); assert.ok(!f.runner.on && f.b.vz > 0);
  const a = feet('a*'); a.go(1, 0, b => b.x > 3.6); a.go(0, 1, b => b.z > 1);
  a.step(0, 1, { jump: true }); assert.ok(!a.runner.on && !a.b.grounded && !a.runner.led, 'a jump also leaves a running round'); a.pass(40, 0, 1); assert.ok(a.b.grounded && !a.runner.on);
  for (const release of [false, true]) for (const sign of [-1, 1]) {
    const r = feet('(ba)*'); r.go(1, 0, b => b.x > r.disc().x - .5); r.go(0, 1, b => b.z > 1); if (release) r.step();
    const e = r.net.edges.find(e => closest(e.pts, r.b.x, r.b.z).d < .1), p = point(e.pts, closest(e.pts, r.b.x, r.b.z).s);
    r.pass(10, -sign * p.dy, sign * p.dx); assert.ok(!r.runner.on, 'one third of a second across a running round');
  }
  const c = feet('a*'); c.go(1, 0, b => b.x > 5); c.step(0, 1, { jump: true }); assert.ok(!c.runner.on && !c.b.grounded, 'and to the side it is a way off');
  const g = feet('ba'); g.go(1, 0, () => !g.runner.on); assert.ok(g.walk.reading.over);
});

test('a diagonal crossing never takes even one step', () => {
  for (const z of [-1, 1]) {
    const f = feet('a*', { x: 1, z: 2 * z });
    for (let i = 0; i < 48; i++) { f.step(.8, -.6 * z); assert.equal(f.runner.on, false); }
  }
});

test('whoever only stops on a track goes where he pushes, all eight ways, but along the straight track, where it leads him if no letter is missing before him. It holds whoever plays, again when he comes back', () => {
  for (const text of ['ba', 'a∪b', 'a*', '(ba)*']) for (const e of createNet(parse(text)).edges) for (const u of [.2, .5, .8]) for (let i = 0; i < 8; i++) {
    const p = point(e.pts, e.length * u), a = i * Math.PI / 4, x = Math.cos(a), z = Math.sin(a), f = feet(text, { x: p.x, z: p.y, hz: 60 }), end = p.x > f.end.x - 1.15; if (p.x < 1.1 && x > .4 || end && Math.abs(x) > .8 || f.net.discs.some(d => Math.hypot(d.x - p.x, d.y - p.y) < 1)) continue;   /* so near the > he means the line */
    const a_ = f.net.nodes[e.from], c = f.net.nodes[e.to], l = Math.hypot(c.x - a_.x, c.y - a_.y), along = Math.abs(p.dx * x + p.dy * z) > .8 || e.part === 'fork' && Math.abs((c.x - a_.x) * x + (c.y - a_.y) * z) > .8 * l, led = e.ring === null && f.walk.fits(e, e.length * u);
    f.pass(20); assert.ok(f.runner.above, `${text}, ${e.part}: he stands on the line, and everybody would say so`); assert.equal(f.walk.reading.ready, led); assert.equal(f.runner.lost || f.runner.strays, !led, 'and there is always a way to the >');
    f.pass(1, x, z); if (led && along && p.x > 1.1) { assert.ok(f.runner.on); continue; } assert.ok(!f.runner.on, `${text}, ${e.part}, ${i * 45}°: it does not hold him`); f.pass(35, x, z); if (f.runner.on || ['in', 'fork'].includes(e.part) && x && z) continue;   /* that is the way of a branch, or back before the letter that is missing, or off a round onto the straight: he runs along it */
    assert.ok((f.b.x - p.x) * x + (f.b.z - p.y) * z > 2.4 && Math.abs((f.b.x - p.x) * z - (f.b.z - p.y) * x) < .06, `${text}, ${e.part}, ${i * 45}°`);
  }
  /* whoever runs along it is on it too, and over the > he is out again, with the same key. Whoever lets go in between is at home there, and stops */
  for (const lets of [false, true]) { const f = feet('a*b*', { x: 7 }); for (let i = 0; i < 9; i++) f.step(-1); assert.ok(!f.runner.on); for (let i = 0; i < 6; i++) f.step(-1); assert.ok(f.runner.on && f.runner.above); if (lets) f.step(); for (let i = 0; i < 90; i++) f.step(-1); assert.equal(f.b.x < -2, !lets); }
  /* A jump releases him even along the line. A new push takes him on again. Off to the side and back: along it he is taken again, and his word goes on */
  const f = feet('(ba)*'), d = f.net.discs[0]; f.go(1, 0, b => b.x > 1.5); f.step(1, 0, { jump: true }); while (!f.b.grounded) f.step(1, 0); f.step(1, 0); assert.ok(!f.runner.on); f.step(); f.step(1, 0); assert.ok(f.runner.on);
  f.go(1, 0, b => b.x > d.x - .5); f.go(0, 1, f.still); assert.equal(f.walk.reading.word, 'ba');
  f.go(1, 0, b => b.x > d.x + 1.2); f.go(0, -1, b => !f.runner.on && b.z < -.8); f.step(); f.step(); f.go(0, 1, b => b.z > -.2); f.step(); f.step(); assert.ok(!f.runner.on); f.step(1, 0); assert.ok(f.runner.on); f.go(1, 0); assert.equal(f.log.at(-1), '>ba');
  /* and at the end: with a new push on he leaves it */
  f.pass(9, 1); assert.ok(f.b.x < f.end.x + .1, 'he stands there until he lets go'); f.step(); f.pass(12, 1); assert.ok(f.b.x > f.end.x + 1 && !f.runner.on);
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

test('in from the end on every line. Where no letter is missing his train is there at once, and otherwise he hears that there is none, and back he comes to the >', () => {
  for (const hz of [10, 30, 60]) for (const [text, train, stops] of [['ba', false, 0], ['a∪b', false, 0], ['a*', true, 1], ['(ba)*', true, 1], ['a*b*', true, 2], ['ba*', false, 0], ['b*a', false, 1]]) {
    const { end } = feet(text), f = feet(text, { x: end.x + .1, z: .1, hz }); f.pass(hz); assert.ok(f.runner.ends && !f.walk.reading.over); assert.equal(f.walk.reading.ready, train); assert.deepEqual([f.log, f.says], [[], train ? [] : ['end']], 'nothing is read, and nothing whistles');
    assert.equal(f.runner.lost, !train); if (!train) { const o = feet(text, { x: end.x + .1, z: .1, hz }); o.pass(hz); o.pass(hz, 1); assert.deepEqual(o.says, ['end', 'end'], 'on he does not come on the rails, and hears it, once'); assert.ok(o.b.x > end.x + 2, 'but nothing holds him there'); }
    let stood = 0; for (let i = 0; i < 6 && f.b.x > .05; i++) { f.go(-1, 0, f.still); f.step(); if (f.b.x > .05) { stood++; assert.ok(f.net.discs.some(d => Math.abs(d.x - f.b.x) < .04)); } }
    assert.equal(stood, stops, `${text}: he stops at each disc where he could go round`); assert.ok(f.walk.reading.ready && !f.word && Math.abs(f.b.x) < .04); f.pass(9, -1); assert.ok(!f.runner.on, 'and with the next push he leaves it');
  }
  /* before the letter that is missing it is a train like any other */
  const f = feet('ba', { x: feet('ba').end.x }), b = f.net.edges.find(e => e.letter === 'b'); f.pass(9); f.go(-1, 0, o => o.x < b.plate.x - .8); assert.ok(f.walk.reading.ready); f.step(); f.go(1, 0); assert.deepEqual(f.log, ['b', 'a', '>ba']);
});

test('from the end he goes back and does more, and that is another train. On the way back he stops at every disc, also with the key held, and the wagons of that disc go when he goes on', () => {
  for (const hz of [10, 30, 60]) {
    const f = feet('a*b*', { hz }), [x, y] = f.net.discs, at = d => assert.ok(f.still() && Math.hypot(f.b.x - d.x, f.b.z - d.y) < .04, `${f.b.x}`), round = d => { f.runner.round(d); f.go(0, 0, () => f.still() && !f.runner.led); };
    f.go(1, 0, b => b.x > y.x - .3); round(y); round(y); assert.equal(f.word, 'bb'); f.go(1, 0); f.pass(hz, 1); assert.ok(f.walk.reading.over && !f.runner.on, 'he stands there until he lets go'); f.step();
    f.go(-1, 0, f.still); at(y); f.pass(hz, -1); at(y); assert.equal(f.word, 'bb'); round(y); f.go(1, 0); f.step();
    /* the user, 26/12/2026: «walking past B and then back to do more Bs make it so Bs no longer work?» */
    f.go(-1, 0, b => b.x < y.x + .9); f.step(-Math.SQRT1_2, Math.SQRT1_2); f.go(0, 0, () => f.word === 'bbbb'); f.go(0, 0, f.still); at(y); f.go(1, 0); f.step();
    f.go(-1, 0, f.still); f.step(); f.go(-1, 0, f.still); at(x); assert.equal(f.word, '', 'past the disc of the b all of them are gone'); f.step(0, 1); f.step(); f.go(0, 0, () => f.still() && f.word === 'a'); at(x); f.go(1, 0);
    assert.deepEqual(f.log.filter(l => l[0] === '>'), ['>bb', '>bbb', '>bbbb', '>a']); f.step(); f.runner.home(); f.go(0, 0, f.still); assert.ok(Math.abs(f.b.x) < .04 && !f.word); f.go(1, 0); assert.equal(f.log.at(-1), '>');
  }
  /* a key in the same moment as E: he stays, and his train is not read once more */
  const e = feet('ba', { hz: 60 }); e.go(1, 0); e.step(); e.runner.home(); e.pass(20, Math.SQRT1_2, -Math.SQRT1_2); assert.equal(e.log.filter(l => l[0] === '>').length, 1);
  /* left and down together, or down alone while he is under way, is the round */
  for (const [x, z] of [[-.7, .7], [0, 1], [.7, .7]]) { const f = feet('a*', { hz: 60 }); f.go(1, 0); f.step(); f.pass(9, -1); f.step(x, z); f.step(x, z); f.go(x && x < 0 ? -1 : 0, 0, () => f.word === 'a'); }
});

test('a tap from the end goes back along the rails, past every disc without a stop, and the > is E home', () => {
  const f = feet('a*b*', { hz: 60 }), [x, y] = f.net.discs, plate = l => f.net.edges.find(e => e.letter === l).plate, on = () => Math.min(...f.net.edges.map(e => closest(e.pts, f.b.x, f.b.z).d)) < .1; f.go(1, 0, b => b.x > y.x - .3); f.runner.round(y); f.go(0, 0, f.still); f.go(1, 0); f.step();
  let stood = 0; f.tap(plate('a')); f.go(0, 0, () => { assert.ok(on()); if (f.still()) stood++; return f.word === 'a'; }); assert.equal(stood, 0, 'the b has gone as he passed'); f.go(0, 0, f.still); assert.ok(Math.hypot(f.b.x - x.x, f.b.z) < .04); f.go(1, 0); f.step();
  f.tap({ x: 0, y: 0 }); f.go(0, 0, b => { assert.ok(on()); return f.still(); }); assert.ok(Math.abs(f.b.x) < .04 && !f.word); f.tap(plate('b')); f.go(0, 0, () => f.word === 'b'); f.step(1); f.pass(9, 1); assert.ok(!f.runner.led && !f.word, 'and a key against it ends it'); assert.deepEqual(f.log.filter(l => l[0] === '>'), ['>b', '>a']);
});

test('on a disc he has stopped on, the first push along one of its tracks takes him. Where there is no train it knocks', () => {
  for (const [text, i, z, word, lit] of [['a*', 0, 0, 'a', true], ['a*b*', 1, .5, 'b', true], ['(ba)*', 0, -.5, 'ba', true], ['ba*', 0, .3, '', false]]) {
    const d = feet(text).disc(i), here = () => { const f = feet(text, { x: d.x + .2, z: d.y + z }); f.pass(9); assert.ok(!f.runner.on && f.walk.may(d.n) === lit && f.walk.reading.ready === lit); return f; };
    const f = here(); f.pass(3, 0, 1); f.pass(12); if (lit) { f.go(0, 0, f.still); assert.equal(f.word, word); } else { assert.deepEqual(f.says, ['disc']); assert.ok(f.runner.on && f.runner.lost); f.pass(3, 1); assert.deepEqual(f.says, ['disc', 'end']); }
    const g = here(); g.pass(9, 0, -1); assert.ok(!g.runner.on && g.b.z < d.y + z - .5, 'any other push is his own');
    if (lit) { const h = here(); h.runner.round(d); h.pass(12); h.go(0, 0, h.still); h.pass(20, 0, -1); assert.ok(!h.runner.on && h.b.z < d.y - .2, 'after a round too'); const e = here(); e.runner.round(d); e.pass(12); e.go(0, 0, () => e.still() && !!e.word); assert.equal(e.word, word, 'E takes everybody'); }
  }
});

test('a round goes one way: from the disc a push into where it comes back is answered, and changes nothing. Coming back with a key held it is one round more', () => {
  for (const hz of [10, 30, 60]) for (const late of [0, 1, 2]) {   /* two keys are never pressed in the very same moment */
    const f = feet('(ba)*', { hz }), d = f.disc(); f.go(1, 0, b => b.x > d.x - .5); f.runner.round(d); f.go(0, 0, f.still); f.pass(3); if (hz > 10) f.pass(late * hz / 30, -1); f.pass(hz >> 1, -Math.SQRT1_2, Math.SQRT1_2);
    assert.ok(f.says.includes('against'), `${hz}, ${late}`); assert.equal(f.word, 'ba'); assert.ok(f.still() && Math.hypot(f.b.x - d.x, f.b.z) < .04); f.step(); f.go(0, 1, f.still); assert.equal(f.word, 'baba', 'straight down is the round');
    f.go(1, 0); f.step(); f.go(-1, 0, f.still); f.pass(3, -1); f.step(-Math.SQRT1_2, Math.SQRT1_2); f.go(0, 0, () => f.word === 'bababa');
  }
});

test('E on the way round is one round more, and only one, wherever he presses it. Whoever has stopped in the middle goes on from there', () => {
  for (const text of ['a*', '(ba)*']) for (const at of [.2, .5, .8, 1.3]) { const f = feet(text, { hz: 60 }), d = f.disc(), one = text === 'a*' ? 'a' : 'ba'; f.go(1, 0, b => b.x > d.x - .5); f.runner.round(d); let n = 0; f.go(0, 0, () => ++n > at * 60); assert.equal(f.runner.ring, d); for (let i = 0; i < 5; i++) f.runner.round(d); f.go(0, 0, f.still); assert.equal(f.word, at < .3 ? one : one + one, `${text} ${at}`); }
  const f = feet('(ba)*'), d = f.disc(); f.go(1, 0, b => b.x > d.x - .5); f.go(0, 1, () => f.word === 'b'); f.step(0, -1); f.pass(3); assert.ok(f.still()); assert.equal(f.runner.ring, d); f.runner.round(d); f.go(0, 0, f.still); assert.equal(f.word, 'ba'); assert.ok(Math.abs(f.b.x - d.x) < .04);
});

test('the push for a branch does not carry him off at the end, and whoever turns round takes his letter back', () => {
  const f = feet('a ∪ b'); f.go(1, 0, f.still); f.go(0, -1); for (let i = 0; i < 60; i++) f.step(0, -1); assert.ok(Math.abs(f.b.z) < .03, 'he stands at the end'); f.step(); for (let i = 0; i < 20; i++) f.step(0, -1); assert.ok(f.b.z < -1.5, 'and goes where he pushes next');
  const g = feet('(ba)*'), d = g.net.discs[0]; g.go(1, 0, b => b.x > d.x - .5); g.go(0, 1, () => g.walk.reading.word === 'b'); g.go(1, 0, b => b.z < 2.5 && b.x > d.x); assert.equal(g.walk.reading.word, ''); g.step(); g.go(0, -1, g.still);
  g.step(); g.go(1, 0); assert.equal(g.log.at(-1), '>', 'half a round is none');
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

test('a held direction to the end is the same at every star, even before he learns it', () => {
  for (const text of ['a*', '(ba)*', 'a*b*']) {
    const f = feet(text, { halts: () => true }); f.pass(120, 1, 0);
    assert.ok(f.walk.reading.over, text);
  }
});

test('the fork lights both offers, a held choice carries through, and pushing across towards the shut one steps off', () => {
  for (const side of [-1, 1]) {
    const f = feet('a ∪ b'); f.go(1, 0, f.still); assert.equal(f.runner.asks.length, 2);
    f.go(0, side, () => !!f.word); const z = f.b.z;
    f.step(0, -side); assert.ok(!f.runner.on && (z - f.b.z) * side > 0);
    const g = feet('a ∪ b'); g.go(1, 0, g.still); g.pass(100, 0, side); assert.ok(g.walk.reading.over);
  }
});

test('E while the next round starts with ba still showing does not order a third', () => {
  for (const n of [65, 66, 67]) {
    const f = feet('(ba)*'), d = f.disc();
    f.go(1, 0, b => b.x >= d.x - .55); f.runner.round(d);
    f.pass(15); f.pass(n - 15, 0, 1); assert.equal(f.word, 'ba');
    f.runner.round(d); f.pass(150); assert.equal(f.word, 'baba');
  }
});
